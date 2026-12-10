//! A casca do motor de PDF: a trait `MotorPdf` é o ponto de troca entre
//! motores (hoje hayro, Rust puro). Nada da interface GPUI conhece o hayro;
//! trocar de motor é trocar a implementação desta trait.
//!
//! Duas operações: rasterizar uma página (bits BGRA já compostos sobre
//! branco, prontos para `gpui::RenderImage`) e extrair o texto da página
//! com a posição de cada glifo (para busca e destaque, sem rasterizar).

use std::sync::Arc;

use hayro::hayro_interpret::font::{Glyph, GlyphRun};
use hayro::hayro_interpret::hayro_cmap::BfString;
use hayro::hayro_interpret::{
    BlendMode, ClipPath, Context, Device, DrawMode, DrawProps, Image, ImageDrawProps,
    InterpreterCache, InterpreterSettings, SoftMask, TransformExt, interpret_page,
};
use hayro::hayro_syntax::object::{Array, Dict, Name, Number};
use hayro::hayro_syntax::Pdf;
use hayro::kurbo::{Affine, BezPath, Point, Rect, Shape};

use crate::rotulos::{EstiloRotulo, FaixaRotulo, Rotulos};

/// Retângulo em coordenadas normalizadas da página (0..1), origem no
/// canto superior esquerdo — independente de zoom e de DPI.
#[derive(Debug, Clone, Copy, PartialEq)]
pub struct RetanguloNormalizado {
    pub x: f32,
    pub y: f32,
    pub largura: f32,
    pub altura: f32,
}

/// Um glifo (ou aglomerado) de texto extraído, com sua posição na página.
#[derive(Debug, Clone, PartialEq)]
pub struct GlifoTexto {
    pub texto: String,
    pub retangulo: RetanguloNormalizado,
}

/// O texto de uma página: os glifos na ordem em que o PDF os desenha.
#[derive(Debug, Clone, Default)]
pub struct TextoPagina {
    pub glifos: Vec<GlifoTexto>,
}

impl TextoPagina {
    /// Texto corrido da página (para conferência e testes).
    pub fn texto_corrido(&self) -> String {
        self.glifos
            .iter()
            .map(|glifo| glifo.texto.as_str())
            .collect::<Vec<_>>()
            .join("")
    }
}

/// Uma página rasterizada: pixels BGRA opacos, compostos sobre branco
/// (a página do PDF fica branca nos dois temas).
#[derive(Debug, Clone)]
pub struct PaginaRasterizada {
    pub largura_px: u32,
    pub altura_px: u32,
    pub bgra: Vec<u8>,
}

/// O contrato mínimo que o leitor precisa de um motor de PDF.
pub trait MotorPdf: Send + Sync {
    /// Quantidade de páginas do documento.
    fn total_paginas(&self) -> usize;
    /// Dimensões (largura, altura) de cada página, em pontos PDF.
    fn dimensoes_pontos(&self) -> Vec<(f32, f32)>;
    /// Os rótulos impressos (`/PageLabels`) do documento.
    fn rotulos(&self) -> Rotulos;
    /// Rasteriza a página `indice` (0-based) na `escala` dada
    /// (1.0 = um pixel por ponto).
    fn rasterizar(&self, indice: usize, escala: f32) -> Result<PaginaRasterizada, String>;
    /// Extrai o texto com posição da página `indice` (0-based), sem
    /// rasterizar — é a camada que a busca percorre.
    fn texto_da_pagina(&self, indice: usize) -> Result<TextoPagina, String>;
}

/// Motor hayro: Rust puro (MIT/Apache-2.0), sem biblioteca dinâmica.
pub struct MotorHayro {
    pdf: Arc<Pdf>,
    /// Serializa raster e extração: os dois interpretam o mesmo PDF em
    /// threads de fundo diferentes, e o hayro compartilha estado interno
    /// (xref) entre elas. Uma página por vez é rápida o bastante
    /// (~2 ms) e elimina qualquer contenção.
    trava: std::sync::Mutex<()>,
    dimensoes: Vec<(f32, f32)>,
    rotulos: Rotulos,
}

impl MotorHayro {
    /// Analisa os bytes de um PDF. O erro traz o motivo do hayro; quem
    /// chama acrescenta o caminho que recebeu.
    pub fn abrir(bytes: Vec<u8>) -> Result<Self, String> {
        let pdf = Pdf::new(bytes).map_err(|erro| erro.to_string())?;
        let dimensoes = pdf
            .pages()
            .iter()
            .map(|pagina| pagina.render_dimensions())
            .collect::<Vec<_>>();
        let rotulos = extrair_rotulos(&pdf);
        Ok(Self {
            pdf: Arc::new(pdf),
            trava: std::sync::Mutex::new(()),
            dimensoes,
            rotulos,
        })
    }

    /// Acesso ao documento hayro (extração de texto roda sobre ele).
    pub fn documento(&self) -> &Pdf {
        &self.pdf
    }

    fn travar(&self) -> std::sync::MutexGuard<'_, ()> {
        self.trava
            .lock()
            .unwrap_or_else(|venenada| venenada.into_inner())
    }
}

impl MotorPdf for MotorHayro {
    fn total_paginas(&self) -> usize {
        self.dimensoes.len()
    }

    fn dimensoes_pontos(&self) -> Vec<(f32, f32)> {
        self.dimensoes.clone()
    }

    fn rotulos(&self) -> Rotulos {
        self.rotulos.clone()
    }

    fn rasterizar(&self, indice: usize, escala: f32) -> Result<PaginaRasterizada, String> {
        let _trava = self.travar();
        let total = self.total_paginas();
        if indice >= total {
            return Err(format!(
                "página física {indice} fora do documento; esperado: índice entre 0 e {}",
                total.saturating_sub(1)
            ));
        }
        let pixmaps = hayro::render_pdf(
            &self.pdf,
            escala,
            InterpreterSettings::default(),
            &hayro::RenderSettings::default(),
            Some(indice..=indice),
        )
        .ok_or_else(|| format!("hayro não rasterizou a página física {indice}"))?;
        let pixmap = pixmaps
            .into_iter()
            .next()
            .ok_or_else(|| format!("hayro não devolveu a página física {indice}"))?;
        Ok(PaginaRasterizada {
            largura_px: u32::from(pixmap.width()),
            altura_px: u32::from(pixmap.height()),
            bgra: compor_sobre_branco_bgra(pixmap.data_as_u8_slice()),
        })
    }

    fn texto_da_pagina(&self, indice: usize) -> Result<TextoPagina, String> {
        let _trava = self.travar();
        let pagina = self
            .pdf
            .pages()
            .get(indice)
            .ok_or_else(|| {
                format!(
                    "página física {indice} fora do documento; esperado: índice entre 0 e {}",
                    self.total_paginas().saturating_sub(1)
                )
            })?;
        let (largura, altura) = pagina.render_dimensions();
        let inicial = pagina.initial_transform(true).to_kurbo();
        let cache = InterpreterCache::new();
        let mut contexto = Context::new(
            inicial,
            Rect::new(0.0, 0.0, f64::from(largura), f64::from(altura)),
            &cache,
            pagina.xref(),
            InterpreterSettings::default(),
        );
        let mut coletor = ColetorDeTexto {
            glifos: Vec::new(),
            largura_pontos: largura,
            altura_pontos: altura,
        };
        interpret_page(pagina, &mut contexto, &mut coletor);
        Ok(TextoPagina {
            glifos: coletor.glifos,
        })
    }
}

/// Converte o pixmap premultiplicado RGBA do hayro para BGRA opaco sobre
/// branco (o formato que o `RenderImage` do GPUI espera).
fn compor_sobre_branco_bgra(rgba_premultiplicado: &[u8]) -> Vec<u8> {
    let mut bgra = vec![0u8; rgba_premultiplicado.len()];
    for (destino, origem) in bgra
        .as_chunks_mut::<4>()
        .0
        .iter_mut()
        .zip(rgba_premultiplicado.as_chunks::<4>().0)
    {
        let fundo = 255u8.saturating_sub(origem[3]);
        destino[0] = origem[2].saturating_add(fundo); // B
        destino[1] = origem[1].saturating_add(fundo); // G
        destino[2] = origem[0].saturating_add(fundo); // R
        destino[3] = 255;
    }
    bgra
}

/// Lê o `/PageLabels` do catálogo (árvore `/Nums`, com `/Kids` se houver).
fn extrair_rotulos(pdf: &Pdf) -> Rotulos {
    let Some(catalogo) = pdf.xref().get::<Dict>(pdf.xref().root_id()) else {
        return Rotulos::default();
    };
    let Some(no_de_rotulos) = catalogo.get::<Dict>(b"PageLabels") else {
        return Rotulos::default();
    };
    let mut faixas = Vec::new();
    coletar_faixas_de_rotulos(&no_de_rotulos, &mut faixas);
    Rotulos::novo(faixas)
}

fn coletar_faixas_de_rotulos(no: &Dict, faixas: &mut Vec<FaixaRotulo>) {
    if let Some(nums) = no.get::<Array>(b"Nums") {
        let itens: Vec<hayro::hayro_syntax::object::Object> = nums.iter().collect();
        for par in itens.chunks(2) {
            if par.len() == 2 {
                if let Some(faixa) = faixa_de_par_nums(&par[0], &par[1]) {
                    faixas.push(faixa);
                }
            }
        }
    }
    if let Some(filhos) = no.get::<Array>(b"Kids") {
        for filho in filhos.filter_iter::<Dict>() {
            coletar_faixas_de_rotulos(&filho, faixas);
        }
    }
}

fn faixa_de_par_nums(
    indice_objeto: &hayro::hayro_syntax::object::Object,
    dict_objeto: &hayro::hayro_syntax::object::Object,
) -> Option<FaixaRotulo> {
    let hayro::hayro_syntax::object::Object::Number(numero) = indice_objeto else {
        return None;
    };
    let inicio_fisico = usize::try_from(numero.as_i64().max(0)).ok()?;
    let hayro::hayro_syntax::object::Object::Dict(dict) = dict_objeto else {
        return None;
    };
    Some(FaixaRotulo {
        inicio_fisico,
        estilo: estilo_de_dict(dict),
        inicio: dict.get::<Number>(b"St").map_or(1, |n| n.as_i64().max(1) as u32),
        prefixo: dict
            .get::<hayro::hayro_syntax::object::String>(b"P")
            .map(|texto| String::from_utf8_lossy(texto.as_bytes()).into_owned())
            .unwrap_or_default(),
    })
}

fn estilo_de_dict(dict: &Dict) -> EstiloRotulo {
    match dict.get::<Name>(b"S") {
        Some(nome) => match nome.as_ref() {
            b"r" => EstiloRotulo::RomanoMinusculo,
            b"R" => EstiloRotulo::RomanoMaiusculo,
            b"a" => EstiloRotulo::LetrasMinusculas,
            b"A" => EstiloRotulo::LetrasMaiusculas,
            _ => EstiloRotulo::Decimal,
        },
        None => EstiloRotulo::Decimal,
    }
}

/// `Device` do hayro que só enxerga texto: registra cada glifo com o
/// retângulo normalizado dele na página, sem rasterizar nada.
struct ColetorDeTexto {
    glifos: Vec<GlifoTexto>,
    largura_pontos: f32,
    altura_pontos: f32,
}

impl ColetorDeTexto {
    fn registrar_glifo(&mut self, glifo: &Glyph, transformacao: Affine) {
        let texto = match glifo.as_unicode() {
            Some(BfString::Char(caractere)) => caractere.to_string(),
            Some(BfString::String(texto)) => texto,
            None => return,
        };
        if self.largura_pontos <= 0.0 || self.altura_pontos <= 0.0 {
            return;
        }
        let caixa = caixa_do_glifo(glifo, transformacao);
        self.glifos.push(GlifoTexto {
            texto,
            retangulo: RetanguloNormalizado {
                x: (caixa.x0 as f32 / self.largura_pontos).clamp(0.0, 1.0),
                y: (caixa.y0 as f32 / self.altura_pontos).clamp(0.0, 1.0),
                largura: ((caixa.x1 - caixa.x0) as f32 / self.largura_pontos).clamp(0.0, 1.0),
                altura: ((caixa.y1 - caixa.y0) as f32 / self.altura_pontos).clamp(0.0, 1.0),
            },
        });
    }
}

fn caixa_do_glifo(glifo: &Glyph, transformacao: Affine) -> Rect {
    if let Glyph::Outline(glifo_outline) = glifo {
        let caixa = glifo_outline.outline().bounding_box();
        let cantos = [
            transformacao * Point::new(caixa.x0, caixa.y0),
            transformacao * Point::new(caixa.x1, caixa.y0),
            transformacao * Point::new(caixa.x1, caixa.y1),
            transformacao * Point::new(caixa.x0, caixa.y1),
        ];
        let mut minima = cantos[0];
        let mut maxima = cantos[0];
        for canto in &cantos[1..] {
            minima.x = minima.x.min(canto.x);
            minima.y = minima.y.min(canto.y);
            maxima.x = maxima.x.max(canto.x);
            maxima.y = maxima.y.max(canto.y);
        }
        Rect::new(minima.x, minima.y, maxima.x, maxima.y)
    } else {
        // Type3 (procedural) e espaços: caixa fina na origem da caneta.
        let origem = transformacao.translation();
        Rect::new(origem.x, origem.y - 1.0, origem.x + 1.0, origem.y)
    }
}

impl<'a> Device<'a> for ColetorDeTexto {
    fn draw_path(&mut self, _: &BezPath, _: DrawProps<'a>, _: &DrawMode) {}

    fn push_clip_path(&mut self, _: &ClipPath) {}

    fn push_transparency_group(
        &mut self,
        _: f32,
        _: Option<SoftMask<'a>>,
        _: BlendMode,
        _: bool,
        _: bool,
    ) {
    }

    fn draw_glyph_run(
        &mut self,
        execucao: &GlyphRun<'_, 'a>,
        propriedades: DrawProps<'a>,
        _modo: &DrawMode,
    ) {
        for glifo in execucao.glyphs() {
            self.registrar_glifo(glifo, propriedades.transform * glifo.transform());
        }
    }

    fn draw_image(&mut self, _: Image<'a, '_>, _: ImageDrawProps<'a>) {}

    fn pop_clip(&mut self) {}

    fn pop_transparency_group(&mut self) {}
}

#[cfg(test)]
mod testes {
    use super::{MotorHayro, MotorPdf};

    /// Um PDF mínimo montado em memória, no mesmo espírito do gerador
    /// sintético: `paginas` páginas A4, com `quaterniao` nas físicas 13,
    /// 360 e 710 (impressas 3, 350 e 700) e `/PageLabels` i–x + decimal.
    fn pdf_sintetico_em_memoria(paginas: usize) -> Vec<u8> {
        fn romano(n: usize) -> String {
            const TABELA: [(usize, &str); 5] = [(10, "x"), (9, "ix"), (5, "v"), (4, "iv"), (1, "i")];
            let mut resto = n;
            let mut saida = String::new();
            for (valor, simbolo) in TABELA {
                while resto >= valor {
                    saida.push_str(simbolo);
                    resto -= valor;
                }
            }
            saida
        }
        let com_termo = [13usize, 360, 710];
        // Objetos: 1=catálogo, 2=árvore de páginas, 3=fonte (1 e 2 com
        // corpo vazio por enquanto, preenchidos no fim como no gerador).
        let mut todos: Vec<Vec<u8>> = vec![
            Vec::new(),
            Vec::new(),
            b"<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>"
                .to_vec(),
        ];
        let fonte = 3;
        let mut filhos: Vec<String> = Vec::new();
        for fisica in 1..=paginas {
            let rotulo = if fisica <= 10 {
                romano(fisica)
            } else {
                (fisica - 10).to_string()
            };
            let linha = if com_termo.contains(&fisica) {
                "Aqui aparece o quaterniao de Hamilton."
            } else {
                "Uma sequencia limitada e monotona converge."
            };
            let conteudo = format!(
                "BT /F1 16 Tf 56 790 Td ({linha}) Tj ET BT /F1 10 Tf 290 30 Td ({rotulo}) Tj ET"
            );
            let fluxo = format!(
                "<< /Length {} >>\nstream\n{conteudo}\nendstream",
                conteudo.len()
            );
            let numero_fluxo = todos.len() + 1;
            todos.push(fluxo.into_bytes());
            let numero_pagina = todos.len() + 1;
            todos.push(
                format!(
                    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 {fonte} 0 R >> >> /Contents {numero_fluxo} 0 R >>"
                )
                .into_bytes(),
            );
            filhos.push(format!("{numero_pagina} 0 R"));
        }
        todos[1] = format!(
            "<< /Type /Pages /Kids [{}] /Count {paginas} >>",
            filhos.join(" ")
        )
        .into_bytes();
        todos[0] =
            b"<< /Type /Catalog /Pages 2 0 R /PageLabels << /Nums [0 << /S /r >> 10 << /S /D /St 1 >>] >> >>"
                .to_vec();
        let mut saida = b"%PDF-1.7\n%\xe2\xe3\xcf\xd3\n".to_vec();
        let mut deslocamentos = Vec::new();
        for (numero, corpo) in todos.iter().enumerate() {
            deslocamentos.push(saida.len());
            saida.extend_from_slice(format!("{} 0 obj\n", numero + 1).as_bytes());
            saida.extend_from_slice(corpo);
            saida.extend_from_slice(b"\nendobj\n");
        }
        let xref = saida.len();
        saida.extend_from_slice(format!("xref\n0 {}\n0000000000 65535 f \n", todos.len() + 1).as_bytes());
        for deslocamento in &deslocamentos {
            saida.extend_from_slice(format!("{deslocamento:010} 00000 n \n").as_bytes());
        }
        saida.extend_from_slice(
            format!(
                "trailer\n<< /Size {} /Root 1 0 R >>\nstartxref\n{xref}\n%%%%EOF\n",
                todos.len() + 1
            )
            .as_bytes(),
        );
        saida
    }

    #[test]
    fn rotulos_vem_do_page_labels_do_documento() {
        let motor = MotorHayro::abrir(pdf_sintetico_em_memoria(1000))
            .expect("PDF sintético em memória precisa abrir");
        let rotulos = motor.rotulos();
        assert_eq!(rotulos.rotulo_de(2), "iii");
        assert_eq!(rotulos.rotulo_de(12), "3");
        assert_eq!(rotulos.rotulo_de(709), "700");
        assert_eq!(rotulos.indice_de_impressa("700", 1000), Some(709));
    }

    #[test]
    fn texto_extraido_tem_o_termo_nas_paginas_certas() {
        let motor = MotorHayro::abrir(pdf_sintetico_em_memoria(1000))
            .expect("PDF sintético em memória precisa abrir");
        for indice in [12usize, 359, 709] {
            let pagina = motor
                .texto_da_pagina(indice)
                .expect("extração precisa funcionar");
            assert!(
                pagina.texto_corrido().contains("quaterniao"),
                "física {} sem o termo: {}",
                indice + 1,
                pagina.texto_corrido()
            );
            assert!(
                pagina
                    .glifos
                    .iter()
                    .any(|glifo| glifo.texto.contains("quaterniao") || glifo.retangulo.largura > 0.0),
                "física {} sem glifos posicionados",
                indice + 1
            );
        }
        let sem_termo = motor.texto_da_pagina(0).expect("extração precisa funcionar");
        assert!(!sem_termo.texto_corrido().contains("quaterniao"));
    }

    #[test]
    fn rasterizar_fora_do_documento_e_erro_claro() {
        let motor = MotorHayro::abrir(pdf_sintetico_em_memoria(20))
            .expect("PDF sintético em memória precisa abrir");
        let erro = motor.rasterizar(25, 1.0).expect_err("página ausente precisa falhar");
        assert!(erro.contains("25"), "erro sem o índice recebido: {erro}");
        assert!(erro.contains("0 e 19"), "erro sem a faixa esperada: {erro}");
    }
}
