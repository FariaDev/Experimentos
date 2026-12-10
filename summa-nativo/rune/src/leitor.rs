//! Motor do leitor de PDF da fatia, atrás desta casca única (o ponto de
//! troca é aqui, como manda `REGRAS.md`).
//!
//! - **Renderização:** `PdfPreview` do `rune-image` (feature
//!   `pdf-preview`, ligada por padrão no `rune`): rasteriza a página via
//!   CoreGraphics (`CGPDFDocument`/`CGBitmapContext`) fora da UI thread,
//!   sem crates extras. Não extrai texto nem lê `/PageLabels`.
//! - **Texto e rótulos:** extrator próprio dos content streams (infla os
//!   fluxos `FlateDecode` com `miniz_oxide`, colhe as strings literais) e
//!   parser mínimo de `/PageLabels`. Suficiente para o PDF sintético da
//!   fase 0; um PDF real com fontes codificadas/`ToUnicode` pediria
//!   `lopdf` ou PDFKit — limitação declarada no README, não escondida.
//!
//! Tudo aqui é bloqueante de propósito: quem chama roda em
//! `rune::task::spawn` e volta pela `AppHandle`.

use std::collections::BTreeMap;
use std::sync::Arc;

use rune::{PageImage, PdfPreview};

use crate::busca::PageHits;

/// Borda maior (px) da rasterização de uma página na tela.
pub const BORDA_RASTER: u32 = 1600;

/// Documento aberto: prévia para rasterizar + bytes para o texto.
pub struct DocumentoPdf {
    pub previa: Arc<PdfPreview>,
    pub bytes: Arc<[u8]>,
    pub total_paginas: usize,
    faixas: Vec<FaixaRotulo>,
}

/// Faixa de `/PageLabels`: a partir da física `inicio` (0-based), o
/// rótulo impresso é `primeiro` no estilo dado, subindo de um em um.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct FaixaRotulo {
    pub inicio: usize,
    pub estilo: EstiloRotulo,
    pub primeiro: u32,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum EstiloRotulo {
    RomanoMinusculo,
    RomanoMaiusculo,
    Decimal,
}

/// Formata `n` em algarismos romanos minúsculos (i, iv, ix, x…).
pub fn romano_minusculo(mut n: u32) -> String {
    if n == 0 {
        return String::new();
    }
    let tabela = [
        (1000, "m"), (900, "cm"), (500, "d"), (400, "cd"), (100, "c"),
        (90, "xc"), (50, "l"), (40, "xl"), (10, "x"), (9, "ix"),
        (5, "v"), (4, "iv"), (1, "i"),
    ];
    let mut saida = String::new();
    for (valor, simbolo) in tabela {
        while n >= valor {
            saida.push_str(simbolo);
            n -= valor;
        }
    }
    saida
}

impl DocumentoPdf {
    /// Abre os bytes como PDF. Bloqueante: chamar fora da UI thread.
    pub fn abrir(bytes: Arc<[u8]>) -> Result<Self, String> {
        let formato = "bytes de um PDF válido (começando com %PDF-)";
        let previa = PdfPreview::open(Arc::clone(&bytes))
            .map_err(|erro| format!("abrir: recebido PDF rejeitado ({erro}); esperado {formato}."))?;
        if !PdfPreview::is_supported() {
            return Err(format!("abrir: recebido macOS sem pdf-preview; esperado {formato} com rasterização."));
        }
        let total_paginas = previa.page_count();
        let faixas = faixas_de_rotulo(&bytes);
        Ok(Self { previa: Arc::new(previa), bytes, total_paginas, faixas })
    }

    /// Rasteriza a página física (1-based). Bloqueante.
    pub fn rasterizar(&self, fisica: usize) -> Result<PageImage, String> {
        if fisica == 0 || fisica > self.total_paginas {
            return Err(format!(
                "rasterizar: recebida página física {fisica}; esperado inteiro em 1..={}.",
                self.total_paginas
            ));
        }
        self.previa.rasterize(fisica - 1, BORDA_RASTER).map_err(|erro| {
            format!("rasterizar: recebida página física {fisica} ({erro}); esperado raster CoreGraphics.")
        })
    }

    /// Rótulo impresso da página física (1-based), pelo `/PageLabels`.
    pub fn rotulo(&self, fisica: usize) -> String {
        rotulo_nas_faixas(&self.faixas, fisica)
    }

    /// Página física do rótulo impresso pedido ("700" → 710 no sintético).
    pub fn fisica_da_impressa(&self, impressa: &str) -> Option<usize> {
        let alvo = impressa.trim();
        (1..=self.total_paginas).find(|&fisica| rotulo_nas_faixas(&self.faixas, fisica).eq_ignore_ascii_case(alvo))
    }

    /// Páginas com ocorrências do termo (físicas 1-based, ordem crescente).
    /// Bloqueante: varre os content streams — chamar fora da UI thread.
    pub fn buscar(&self, termo: &str) -> Vec<PageHits> {
        if termo.is_empty() {
            return Vec::new();
        }
        let inicio = std::time::Instant::now();
        let textos = extrair_textos(&self.bytes);
        eprintln!(
            "[summa-nativo-rune] buscar \"{termo}\": {} páginas extraídas em {:?}",
            textos.len(),
            inicio.elapsed()
        );
        let mut hits = Vec::new();
        for (indice, texto) in textos.iter().enumerate() {
            let count = texto.matches(termo).count();
            if count > 0 {
                hits.push(PageHits { page: (indice + 1) as u32, count: count as u32 });
            }
        }
        hits
    }
}

fn rotulo_nas_faixas(faixas: &[FaixaRotulo], fisica: usize) -> String {
    if fisica == 0 {
        return String::new();
    }
    let indice = fisica - 1;
    let faixa = faixas.iter().rev().find(|f| f.inicio <= indice).copied();
    let Some(faixa) = faixa else {
        return fisica.to_string();
    };
    let valor = faixa.primeiro.saturating_add((indice - faixa.inicio) as u32);
    match faixa.estilo {
        EstiloRotulo::Decimal => valor.to_string(),
        EstiloRotulo::RomanoMinusculo => romano_minusculo(valor),
        EstiloRotulo::RomanoMaiusculo => romano_minusculo(valor).to_uppercase(),
    }
}

/// Lê as faixas de `/Nums` do `/PageLabels`. Sem a chave, a física é a
/// impressa (faixa decimal única começando em 1).
pub fn faixas_de_rotulo(bytes: &[u8]) -> Vec<FaixaRotulo> {
    let texto = String::from_utf8_lossy(bytes);
    let padrao = [
        FaixaRotulo { inicio: 0, estilo: EstiloRotulo::Decimal, primeiro: 1 },
    ];
    let Some(pos_nums) = numero_apos(&texto, "/Nums") else {
        return padrao.to_vec();
    };
    let Some(abertura) = texto[pos_nums..].find('[') else {
        return padrao.to_vec();
    };
    let inicio_array = pos_nums + abertura + 1;
    let Some(fechamento) = texto[inicio_array..].find(']') else {
        return padrao.to_vec();
    };
    let corpo = &texto[inicio_array..inicio_array + fechamento];
    let faixas = parsear_faixas(declaracoes(corpo));
    if faixas.is_empty() { padrao.to_vec() } else { faixas }
}

/// Índices logo depois da palavra `chave`, se presente.
fn numero_apos(texto: &str, chave: &str) -> Option<usize> {
    texto.find(chave).map(|pos| pos + chave.len())
}

/// Quebra o interior de `/Nums […]` em declarações `inicio << … >>`.
fn declaracoes(corpo: &str) -> Vec<(usize, String)> {
    let mut saida = Vec::new();
    let mut resto = corpo;
    loop {
        let resto_l = resto.trim_start();
        let digitos: usize = resto_l.chars().take_while(|c| c.is_ascii_digit()).count();
        if digitos == 0 {
            break;
        }
        let Ok(inicio) = resto_l[..digitos].parse::<usize>() else { break };
        let depois = &resto_l[digitos..];
        let Some(fim_dict) = depois.find(">>") else { break };
        saida.push((inicio, depois[..fim_dict + 2].to_string()));
        resto = &depois[fim_dict + 2..];
    }
    saida
}

fn parsear_faixas(declaracoes: Vec<(usize, String)>) -> Vec<FaixaRotulo> {
    declaracoes
        .into_iter()
        .map(|(inicio, dict)| {
            let estilo = if dict.contains("/S /r") || dict.contains("/S/r") {
                EstiloRotulo::RomanoMinusculo
            } else if dict.contains("/S /R") || dict.contains("/S/R") {
                EstiloRotulo::RomanoMaiusculo
            } else {
                EstiloRotulo::Decimal
            };
            let primeiro = numero_apos(&dict, "/St")
                .and_then(|pos| {
                    let trecho = dict[pos..].trim_start();
                    let digitos: usize = trecho.chars().take_while(|c| c.is_ascii_digit()).count();
                    trecho[..digitos].parse::<u32>().ok()
                })
                .unwrap_or(1);
            FaixaRotulo { inicio, estilo, primeiro }
        })
        .collect()
}

/// Um objeto indireto localizado nos bytes: número e intervalo do corpo.
struct ObjetoPdf {
    numero: usize,
    corpo: std::ops::Range<usize>,
}

fn objetos_de(bytes: &[u8]) -> Vec<ObjetoPdf> {
    let mut objetos = Vec::new();
    let mut cursor = 0usize;
    while let Some(rel) = achar(&bytes[cursor..], b" obj") {
        let pos_obj = cursor + rel;
        let inicio_numero = bytes[..pos_obj]
            .iter()
            .rposition(|b| *b == b'\n' || *b == b'\r')
            .map(|fim_linha| fim_linha + 1)
            .unwrap_or(0);
        // O cabeçalho é "N 0 obj": o número é o primeiro token da linha.
        let numero_txt = String::from_utf8_lossy(&bytes[inicio_numero..pos_obj]).trim().to_string();
        let Some(fim_corpo_rel) = achar(&bytes[pos_obj..], b"endobj") else { break };
        if let Ok(numero) = numero_txt.split_whitespace().next().unwrap_or("").parse::<usize>() {
            objetos.push(ObjetoPdf { numero, corpo: pos_obj + 4..pos_obj + fim_corpo_rel });
        }
        cursor = pos_obj + fim_corpo_rel + 6;
    }
    objetos
}

fn achar(bytes: &[u8], padrao: &[u8]) -> Option<usize> {
    bytes.windows(padrao.len()).position(|janela| janela == padrao)
}

/// Inteiro logo após a palavra `chave` nos bytes (referências `N 0 R`).
/// Trabalha sobre bytes crus: converter o documento inteiro com lossy
/// mudaria os deslocamentos e quebraria os intervalos dos objetos.
fn inteiro_apos_bytes(bytes: &[u8], chave: &[u8]) -> Option<usize> {
    let mut pos = achar(bytes, chave)? + chave.len();
    while pos < bytes.len() && bytes[pos].is_ascii_whitespace() {
        pos += 1;
    }
    let inicio = pos;
    while pos < bytes.len() && bytes[pos].is_ascii_digit() {
        pos += 1;
    }
    if inicio == pos {
        return None;
    }
    std::str::from_utf8(&bytes[inicio..pos]).ok()?.parse::<usize>().ok()
}

/// Bytes crus (inflados quando `FlateDecode`) do único fluxo de `corpo`.
fn fluxo_inflado(bytes: &[u8], corpo: std::ops::Range<usize>) -> Option<Vec<u8>> {
    let corpo_bytes = &bytes[corpo.clone()];
    let inicio_rel = achar(corpo_bytes, b"\nstream\n").map(|p| p + 8).or_else(|| achar(corpo_bytes, b"stream\n").map(|p| p + 7))?;
    let fim_rel = achar(&corpo_bytes[inicio_rel..], b"\nendstream")?;
    let crus = &corpo_bytes[inicio_rel..inicio_rel + fim_rel];
    let cabeca = String::from_utf8_lossy(&bytes[corpo.start..corpo.start + inicio_rel]);
    if cabeca.contains("FlateDecode") {
        miniz_oxide::inflate::decompress_to_vec_zlib(crus).ok()
    } else {
        Some(crus.to_vec())
    }
}

/// Strings literais `(…)` de um content stream, desescapadas e em ordem.
/// Cobre `Tj`, `'`, `"` e os trechos dos arrays `TJ`; ignora a codificação
/// de fonte (suficiente para o sintético — ver a nota do módulo).
fn strings_de_conteudo(conteudo: &[u8]) -> Vec<String> {
    let mut textos = Vec::new();
    let mut i = 0usize;
    while i < conteudo.len() {
        if conteudo[i] != b'(' {
            i += 1;
            continue;
        }
        i += 1;
        let mut atual: Vec<u8> = Vec::new();
        let mut profundidade = 1usize;
        while i < conteudo.len() && profundidade > 0 {
            match conteudo[i] {
                b'\\' => {
                    i += 1;
                    if i < conteudo.len() {
                        let escapado = conteudo[i];
                        atual.push(match escapado {
                            b'n' => b'\n',
                            b'r' => b'\r',
                            b't' => b'\t',
                            b'b' => 8,
                            b'f' => 12,
                            outro => outro,
                        });
                        i += 1;
                    }
                }
                b'(' => {
                    profundidade += 1;
                    atual.push(b'(');
                    i += 1;
                }
                b')' => {
                    profundidade -= 1;
                    if profundidade > 0 {
                        atual.push(b')');
                    }
                    i += 1;
                }
                outro => {
                    atual.push(outro);
                    i += 1;
                }
            }
        }
        textos.push(String::from_utf8_lossy(&atual).into_owned());
    }
    textos
}

/// Texto por página física (índice 0 = página 1), na ordem do `/Kids`.
/// Tudo sobre bytes crus (nada de offsets de String convertida).
pub fn extrair_textos(bytes: &[u8]) -> Vec<String> {
    let objetos = objetos_de(bytes);
    let por_numero: BTreeMap<usize, &ObjetoPdf> = objetos.iter().map(|obj| (obj.numero, obj)).collect();
    // A raiz das páginas nasce no catálogo; sem ele, vale a 1ª ocorrência.
    let desde_catalogo = achar(bytes, b"/Catalog").map_or(bytes, |pos| &bytes[pos..]);
    let Some(num_raiz) = inteiro_apos_bytes(desde_catalogo, b"/Pages").or_else(|| inteiro_apos_bytes(bytes, b"/Pages")) else {
        return Vec::new();
    };
    let Some(raiz) = por_numero.get(&num_raiz).copied() else { return Vec::new() };
    let corpo_raiz = &bytes[raiz.corpo.clone()];
    let Some(pos_kids) = achar(corpo_raiz, b"/Kids") else { return Vec::new() };
    let Some(inicio_lista) = achar(&corpo_raiz[pos_kids..], b"[") else { return Vec::new() };
    let Some(fim_lista) = achar(&corpo_raiz[pos_kids + inicio_lista..], b"]") else { return Vec::new() };
    let lista = &corpo_raiz[pos_kids + inicio_lista + 1..pos_kids + inicio_lista + fim_lista];
    // A lista é estrutural (ASCII): converter só ela é seguro.
    let lista_texto = String::from_utf8_lossy(lista).into_owned();
    let mut textos = Vec::new();
    let mut resto = lista_texto.as_str();
    while let Some(pos_r) = resto.find(" 0 R") {
        let numeros: Vec<&str> = resto[..pos_r].split_whitespace().collect();
        let Some(ultimo) = numeros.last() else { break };
        let Ok(num_pagina) = ultimo.trim_start_matches('[').parse::<usize>() else {
            resto = &resto[pos_r + 4..];
            continue;
        };
        let texto_pagina = por_numero
            .get(&num_pagina)
            .and_then(|pagina| {
                let num_conteudo = inteiro_apos_bytes(&bytes[pagina.corpo.clone()], b"/Contents")?;
                let conteudo_obj = por_numero.get(&num_conteudo)?;
                let inflado = fluxo_inflado(bytes, conteudo_obj.corpo.clone())?;
                Some(strings_de_conteudo(&inflado).join("\n"))
            })
            .unwrap_or_default();
        textos.push(texto_pagina);
        resto = &resto[pos_r + 4..];
    }
    textos
}

#[cfg(test)]
mod test_leitor {
    use super::*;

    #[test]
    fn romano_cobre_o_prefacio_e_os_casos_comuns() {
        assert_eq!(romano_minusculo(1), "i");
        assert_eq!(romano_minusculo(3), "iii");
        assert_eq!(romano_minusculo(4), "iv");
        assert_eq!(romano_minusculo(9), "ix");
        assert_eq!(romano_minusculo(10), "x");
        assert_eq!(romano_minusculo(14), "xiv");
        assert_eq!(romano_minusculo(0), "");
    }

    #[test]
    fn faixas_do_sintetico_mapeiam_impressa_700_para_fisica_710() {
        // O /PageLabels que gerar_pdf.py escreve: 10 romanizados, depois
        // decimais a partir de 1 — a impressa 700 é a física 710.
        let pdf = b"%PDF-1.7\n<< /Type /Catalog /PageLabels << /Nums [0 << /S /r >> 10 << /S /D /St 1 >>] >> >>";
        let faixas = faixas_de_rotulo(pdf);
        assert_eq!(rotulo_nas_faixas(&faixas, 1), "i");
        assert_eq!(rotulo_nas_faixas(&faixas, 10), "x");
        assert_eq!(rotulo_nas_faixas(&faixas, 11), "1");
        assert_eq!(rotulo_nas_faixas(&faixas, 13), "3");
        assert_eq!(rotulo_nas_faixas(&faixas, 710), "700");
        assert_eq!(rotulo_nas_faixas(&faixas, 360), "350");
    }

    #[test]
    fn extrai_texto_das_paginas_do_sintetico_minimo() {
        // Miniatura no mesmo formato de gerar_pdf.py (objetos "N 0 obj",
        // streams sem compressão): duas páginas, o termo só na primeira.
        let pdf = b"%PDF-1.7\n%\xe2\xe3\xcf\xd3\n\
1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n\
2 0 obj\n<< /Type /Pages /Kids [3 0 R 4 0 R] /Count 2 >>\nendobj\n\
3 0 obj\n<< /Type /Page /Contents 5 0 R >>\nendobj\n\
4 0 obj\n<< /Type /Page /Contents 6 0 R >>\nendobj\n\
5 0 obj\n<< /Length 30 >>\nstream\nBT (aqui quaterniao aparece) Tj ET\nendstream\nendobj\n\
6 0 obj\n<< /Length 20 >>\nstream\nBT (nada aqui) Tj ET\nendstream\nendobj\n";
        let textos = extrair_textos(pdf);
        assert_eq!(textos.len(), 2, "textos: {textos:?}");
        assert!(textos[0].contains("quaterniao"), "página 1 sem o termo: {:?}", textos[0]);
        assert!(!textos[1].contains("quaterniao"), "página 2 com o termo indevido");
    }

    #[test]
    fn sem_page_labels_a_fisica_eh_a_impressa() {
        let faixas = faixas_de_rotulo(b"%PDF-1.7\n<< /Type /Catalog >>");
        assert_eq!(rotulo_nas_faixas(&faixas, 700), "700");
    }
}
