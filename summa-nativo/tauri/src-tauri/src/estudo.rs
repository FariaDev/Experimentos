//! Estudo isolado da casca (Etapa B.7): Livros, plano/revisão, estatísticas,
//! cartões, atividades, anotações de página e notas do Caderno — tudo dentro
//! da pasta isolada da casca (`casca_dir`), nunca no vault nem na config do
//! usuário. As regras de forma ficam no shim JS (`livros-shim.mjs` /
//! `estudo-shim.mjs`, fiéis aos hosts da 1.5.3); aqui mora só o I/O: arquivo
//! nomeado da lista fechada, livro por sha256, nota Markdown validada e o
//! documento da atividade servido pelo protocolo `mesa-activity://`.
//!
//! O PDF do livro sintético é gerado aqui (12 páginas, determinístico) — o
//! mesmo arquivo que a prova copia para o lado 1.5.3, com o mesmo sha256.

use std::path::{Path, PathBuf};
use std::time::UNIX_EPOCH;

use serde::{Deserialize, Serialize};
use serde_json::Value;

use crate::config::gravar_atomico;

/// Arquivos JSON do estudo (pasta `estudo/` da pasta isolada). Lista fechada:
/// nome fora daqui é recusado com o valor recebido e o esperado.
pub const NOMES_ESTUDO: &[&str] = &[
    "pdf-notes.json",
    "review.json",
    "review-schedule.json",
    "study-stats.json",
    "cards.json",
    "activities.json",
    "tutor-sessoes.json",
    "activity-state.json",
    "exam-rounds.json",
    "sidechats.json",
];

/// Arquivos por livro (pasta `livros/<sha256>/`). Lista fechada, mesmo regime.
pub const NOMES_LIVRO: &[&str] = &[
    "livro.pdf",
    "capa.png",
    "indice.json",
    "leitura.json",
    "marcas.json",
    "exercicios.json",
    "quiz-secoes.json",
    "provas-capitulos.json",
    "tutor.json",
];

/// Teto de um arquivo JSON de estudo (a 1.5.3 lê anotações até 4 MiB).
pub const MAX_ESTUDO_BYTES: usize = 8 * 1024 * 1024;
/// Teto de um arquivo de livro decodificado (o sintético tem ~30 KiB).
pub const MAX_LIVRO_BYTES: usize = 64 * 1024 * 1024;
/// Teto do conteúdo de uma nota do Caderno (o núcleo `tutornotes` da 1.5.3).
pub const MAX_NOTA_CHARS: usize = 100_000;

fn caminho_estudo(dir: &Path, nome: &str) -> Result<PathBuf, String> {
    if !NOMES_ESTUDO.contains(&nome) {
        return Err(format!(
            "casca_estudo: recebido nome {nome:?}; esperado um de {NOMES_ESTUDO:?}."
        ));
    }
    Ok(dir.join("estudo").join(nome))
}

fn id_valido(id: &str) -> bool {
    id.len() == 64 && id.bytes().all(|b| b.is_ascii_hexdigit() && !b.is_ascii_uppercase())
}

fn caminho_livro(dir: &Path, id: &str, nome: &str) -> Result<PathBuf, String> {
    if !id_valido(id) {
        return Err(format!(
            "casca_livro: recebido id {id:?}; esperado sha256 hex minúsculo de 64 caracteres."
        ));
    }
    if !NOMES_LIVRO.contains(&nome) {
        return Err(format!(
            "casca_livro: recebido nome {nome:?}; esperado um de {NOMES_LIVRO:?}."
        ));
    }
    Ok(dir.join("livros").join(id).join(nome))
}

fn dir_casca() -> PathBuf {
    PathBuf::from(crate::dir_casca())
}

/// Lê um arquivo JSON do estudo; ausente vira `None` (a semente do shim decide).
pub fn ler_estudo(dir: &Path, nome: &str) -> Result<Option<String>, String> {
    let caminho = caminho_estudo(dir, nome)?;
    match std::fs::read(&caminho) {
        Ok(bytes) => {
            if bytes.len() > MAX_ESTUDO_BYTES {
                return Err(format!(
                    "casca_estudo_ler: recebido {} bytes em {nome}; esperado no máximo {MAX_ESTUDO_BYTES}.",
                    bytes.len()
                ));
            }
            String::from_utf8(bytes).map(Some).map_err(|_| {
                format!("casca_estudo_ler: {nome} não é UTF-8; esperado JSON em texto.")
            })
        }
        Err(e) if e.kind() == std::io::ErrorKind::NotFound => Ok(None),
        Err(e) => Err(format!("casca_estudo_ler: leitura de {nome} falhou: {e}")),
    }
}

/// Grava um arquivo JSON do estudo (atômico). Valida JSON parseável.
pub fn gravar_estudo(dir: &Path, nome: &str, texto: &str) -> Result<(), String> {
    let caminho = caminho_estudo(dir, nome)?;
    if texto.len() > MAX_ESTUDO_BYTES {
        return Err(format!(
            "casca_estudo_gravar: recebido {} bytes; esperado JSON de até {MAX_ESTUDO_BYTES} bytes.",
            texto.len()
        ));
    }
    serde_json::from_str::<Value>(texto).map_err(|e| {
        format!("casca_estudo_gravar: recebido JSON inválido ({e}); esperado JSON válido.")
    })?;
    if let Some(pai) = caminho.parent() {
        std::fs::create_dir_all(pai)
            .map_err(|e| format!("casca_estudo_gravar: criar {} falhou: {e}", pai.display()))?;
    }
    gravar_atomico(&caminho, texto.as_bytes())
        .map_err(|e| format!("casca_estudo_gravar: escrita de {nome} falhou: {e}"))
}

#[tauri::command]
pub fn casca_estudo_ler(nome: String) -> Result<Option<String>, String> {
    ler_estudo(&dir_casca(), &nome)
}

#[tauri::command]
pub fn casca_estudo_gravar(nome: String, texto: String) -> Result<(), String> {
    gravar_estudo(&dir_casca(), &nome, &texto)
}

/* ---- Livros: arquivo por sha256 ---- */

/// Bytes em base64 de um arquivo do livro; ausente vira `None`.
pub fn ler_livro(dir: &Path, id: &str, nome: &str) -> Result<Option<String>, String> {
    let caminho = caminho_livro(dir, id, nome)?;
    match std::fs::read(&caminho) {
        Ok(bytes) => {
            if bytes.len() > MAX_LIVRO_BYTES {
                return Err(format!(
                    "casca_livro_ler: recebido {} bytes em {nome}; esperado no máximo {MAX_LIVRO_BYTES}.",
                    bytes.len()
                ));
            }
            Ok(Some(crate::base64_codificar(&bytes)))
        }
        Err(e) if e.kind() == std::io::ErrorKind::NotFound => Ok(None),
        Err(e) => Err(format!("casca_livro_ler: leitura de {nome} falhou: {e}")),
    }
}

/// Grava um arquivo do livro a partir de base64 (atômico). JSON é conferido.
pub fn gravar_livro(dir: &Path, id: &str, nome: &str, base64: &str) -> Result<(), String> {
    let caminho = caminho_livro(dir, id, nome)?;
    let bytes = base64_decodificar(base64).map_err(|e| {
        format!("casca_livro_gravar: recebido base64 inválido ({e}); esperado base64 dos bytes de {nome}.")
    })?;
    if bytes.len() > MAX_LIVRO_BYTES {
        return Err(format!(
            "casca_livro_gravar: recebido {} bytes; esperado no máximo {MAX_LIVRO_BYTES} bytes.",
            bytes.len()
        ));
    }
    if nome.ends_with(".json") {
        let texto = String::from_utf8(bytes).map_err(|_| {
            format!("casca_livro_gravar: {nome} não é UTF-8; esperado JSON em texto.")
        })?;
        serde_json::from_str::<Value>(&texto).map_err(|e| {
            format!("casca_livro_gravar: recebido JSON inválido em {nome} ({e}); esperado JSON válido.")
        })?;
        if let Some(pai) = caminho.parent() {
            std::fs::create_dir_all(pai)
                .map_err(|e| format!("casca_livro_gravar: criar {} falhou: {e}", pai.display()))?;
        }
        return gravar_atomico(&caminho, texto.as_bytes())
            .map_err(|e| format!("casca_livro_gravar: escrita de {nome} falhou: {e}"));
    }
    if let Some(pai) = caminho.parent() {
        std::fs::create_dir_all(pai)
            .map_err(|e| format!("casca_livro_gravar: criar {} falhou: {e}", pai.display()))?;
    }
    gravar_atomico(&caminho, &bytes)
        .map_err(|e| format!("casca_livro_gravar: escrita de {nome} falhou: {e}"))
}

/// Adendo B7b (#519 fiel): o arquivo corrompido do livro sai do caminho e
/// vira `<nome>.bak` (um `.bak` anterior é substituído), preservando o
/// conteúdo para inspeção; a leitura seguinte recomeça do vazio. Sem
/// arquivo, nada acontece. Mesma fronteira de id/nome do `ler_livro`.
pub fn renomear_livro_bak(dir: &Path, id: &str, nome: &str) -> Result<bool, String> {
    let caminho = caminho_livro(dir, id, nome)?;
    if !caminho.is_file() {
        return Ok(false);
    }
    let bak = caminho.with_file_name(format!("{nome}.bak"));
    match std::fs::remove_file(&bak) {
        Ok(()) => {}
        Err(e) if e.kind() == std::io::ErrorKind::NotFound => {}
        Err(e) => {
            return Err(format!(
                "casca_livro_bak: remover {} falhou: {e}; esperado poder substituí-lo.",
                bak.display()
            ))
        }
    }
    std::fs::rename(&caminho, &bak).map_err(|e| {
        format!(
            "casca_livro_bak: renomear {} para {} falhou: {e}; esperado preservar o conteúdo no .bak.",
            caminho.display(),
            bak.display()
        )
    })?;
    eprintln!(
        "[casca-b7b] {} renomeado para .bak (conteúdo preservado)",
        caminho.display()
    );
    Ok(true)
}

/// Ids dos livros com `indice.json` na pasta isolada (a estante).
pub fn listar_livros(dir: &Path) -> Vec<String> {
    let raiz = dir.join("livros");
    let Ok(entradas) = std::fs::read_dir(&raiz) else {
        return Vec::new();
    };
    let mut ids: Vec<String> = entradas
        .flatten()
        .filter_map(|entrada| {
            let nome = entrada.file_name().to_string_lossy().into_owned();
            if id_valido(&nome) && raiz.join(&nome).join("indice.json").is_file() {
                Some(nome)
            } else {
                None
            }
        })
        .collect();
    ids.sort();
    ids
}

#[tauri::command]
pub fn casca_livro_ler(id: String, nome: String) -> Result<Option<String>, String> {
    ler_livro(&dir_casca(), &id, &nome)
}

#[tauri::command]
pub fn casca_livro_gravar(id: String, nome: String, base64: String) -> Result<(), String> {
    gravar_livro(&dir_casca(), &id, &nome, &base64)
}

#[tauri::command]
pub fn casca_livro_bak(id: String, nome: String) -> Result<bool, String> {
    renomear_livro_bak(&dir_casca(), &id, &nome)
}

#[tauri::command]
pub fn casca_livros_listar() -> Vec<String> {
    listar_livros(&dir_casca())
}

/* ---- base64 (sem crate: alfabeto padrão, com padding) ---- */

pub fn base64_decodificar(texto: &str) -> Result<Vec<u8>, String> {
    let limpo: Vec<u8> = texto.bytes().filter(|b| !b.is_ascii_whitespace()).collect();
    if limpo.len() % 4 != 0 {
        return Err(format!("comprimento {} não é múltiplo de 4", limpo.len()));
    }
    let valor = |b: u8| -> Result<u32, String> {
        match b {
            b'A'..=b'Z' => Ok((b - b'A') as u32),
            b'a'..=b'z' => Ok((b - b'a' + 26) as u32),
            b'0'..=b'9' => Ok((b - b'0' + 52) as u32),
            b'+' => Ok(62),
            b'/' => Ok(63),
            b'=' => Ok(0),
            _ => Err(format!("caractere {:?} fora do alfabeto", b as char)),
        }
    };
    let mut saida = Vec::with_capacity(limpo.len() / 4 * 3);
    for bloco in limpo.chunks(4) {
        let pad = bloco.iter().filter(|&&b| b == b'=').count();
        let n = (valor(bloco[0])? << 18)
            | (valor(bloco[1])? << 12)
            | (valor(bloco[2])? << 6)
            | valor(bloco[3])?;
        saida.push((n >> 16) as u8);
        if pad < 2 {
            saida.push((n >> 8) as u8);
        }
        if pad < 1 {
            saida.push(n as u8);
        }
    }
    Ok(saida)
}

/* ---- PDF do livro sintético (12 páginas, determinístico) ---- */

/// Linhas por página do livro sintético (ASCII, como no `gerar_pdf.py` da
/// fase 0). O índice semeado pelo shim (`livros-shim.mjs`) usa as MESMAS
/// frases nos blocos de texto, para a folha e o índice dizerem o mesmo.
pub const FRASES_LIVRO_SINTETICO: &[&str] = &[
    "Seja f uma funcao continua no intervalo fechado [a, b].",
    "O teorema garante a existencia de um ponto c tal que f(c) = 0.",
    "Considere a serie de potencias centrada na origem.",
    "A matriz A e diagonalizavel se possui n autovetores independentes.",
    "Pela regra da cadeia, a derivada da composta e o produto das derivadas.",
    "O fluxo do campo atraves da superficie fechada e igual ao divergente integrado.",
    "Uma sequencia limitada e monotona converge.",
    "O determinante muda de sinal ao trocar duas linhas.",
    "A integral definida acumula a area sob a curva.",
    "O limite da sequencia eh o numero para o qual ela converge.",
    "Uma tabela organiza os proximos elementos um a um.",
    "A soma dos angulos internos do triangulo eh pi radianos.",
];

fn escapar_pdf(texto: &str) -> String {
    texto.replace('\\', "\\\\").replace('(', "\\(").replace(')', "\\)")
}

/// Gera os bytes do PDF sintético de 12 páginas (sem compressão: o pdf.js do
/// leitor aceita e o sha256 fica estável entre execuções).
pub fn pdf_livro_sintetico() -> Vec<u8> {
    let paginas = 12usize;
    let mut objetos: Vec<Vec<u8>> = Vec::new();
    let mut novo = |corpo: Vec<u8>| -> usize {
        objetos.push(corpo);
        objetos.len()
    };
    // Reservas: 1 catálogo, 2 árvore, 3 fonte; páginas e fluxos vêm depois.
    let _catalogo = novo(Vec::new());
    let _arvore = novo(Vec::new());
    let _fonte = novo(b"<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>".to_vec());
    let mut filhos: Vec<usize> = Vec::new();
    for fisica in 1..=paginas {
        let linhas: Vec<String> = (0..4)
            .map(|i| FRASES_LIVRO_SINTETICO[(fisica * 3 + i * 5) % FRASES_LIVRO_SINTETICO.len()].to_string())
            .collect();
        let mut ops = String::from("BT\n/F1 16 Tf\n56 790 Td\n");
        ops.push_str(&format!("({}) Tj\n", escapar_pdf(&format!("Livro sintetico B.7 - pagina {fisica}"))));
        ops.push_str("/F1 11 Tf\n0 -28 Td\n");
        for (i, linha) in linhas.iter().enumerate() {
            ops.push_str(&format!("({}) Tj\n", escapar_pdf(linha)));
            if i < 3 {
                ops.push_str("0 -16 Td\n");
            }
        }
        ops.push_str("ET\n");
        ops.push_str(&format!(
            "0.2 0.4 0.8 RG 1.5 w\n120 {} 200 90 re S\n56 50 m 540 50 l S\n",
            120 + (fisica % 5) * 30
        ));
        let fluxo_num = novo(format!("<< /Length {} >>\nstream\n{ops}endstream", ops.len()).into_bytes());
        let pagina_num = novo(format!(
            "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents {fluxo_num} 0 R /Resources << /Font << /F1 3 0 R >> >> >>"
        ).into_bytes());
        filhos.push(pagina_num);
    }
    objetos[0] = b"<< /Type /Catalog /Pages 2 0 R >>".to_vec();
    let kids = filhos.iter().map(|n| format!("{n} 0 R")).collect::<Vec<_>>().join(" ");
    objetos[1] = format!("<< /Type /Pages /Kids [{kids}] /Count {paginas} >>").into_bytes();

    let mut saida: Vec<u8> = b"%PDF-1.4\n".to_vec();
    let mut deslocamentos: Vec<usize> = Vec::new();
    for (i, corpo) in objetos.iter().enumerate() {
        deslocamentos.push(saida.len());
        saida.extend_from_slice(format!("{} 0 obj\n", i + 1).as_bytes());
        saida.extend_from_slice(corpo);
        saida.extend_from_slice(b"\nendobj\n");
    }
    let xref = saida.len();
    saida.extend_from_slice(format!("xref\n0 {}\n", objetos.len() + 1).as_bytes());
    saida.extend_from_slice(b"0000000000 65535 f \n");
    for desloc in &deslocamentos {
        saida.extend_from_slice(format!("{desloc:010} 00000 n \n").as_bytes());
    }
    saida.extend_from_slice(
        format!(
            "trailer\n<< /Size {} /Root 1 0 R >>\nstartxref\n{xref}\n%%EOF\n",
            objetos.len() + 1
        )
        .as_bytes(),
    );
    saida
}

#[tauri::command]
pub fn casca_livro_pdf_sintetico() -> String {
    crate::base64_codificar(&pdf_livro_sintetico())
}

/* ---- Notas do Caderno (Markdown em `Notas/` da pasta isolada) ---- */

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct NotaCurso {
    pub rel: String,
    pub title: String,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub content: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub path: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub display_path: Option<String>,
    pub mtime: f64,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub revision: Option<String>,
}

fn sha256_hex(bytes: &[u8]) -> Result<String, String> {
    // SHA-256 mínimo (FIPS 180-4) — a semente de revisão das notas precisa do
    // hex; sem crate nova no grafo (o protocolo de atividades/ Confeir já
    // evita dependência só para isto).
    const K: [u32; 64] = [
        0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
        0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
        0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
        0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
        0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
        0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
        0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
        0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
    ];
    let mut h: [u32; 8] = [
        0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19,
    ];
    let bitlen = (bytes.len() as u64) * 8;
    let mut msg = bytes.to_vec();
    msg.push(0x80);
    while msg.len() % 64 != 56 {
        msg.push(0);
    }
    msg.extend_from_slice(&bitlen.to_be_bytes());
    for janela in msg.chunks_exact(64) {
        let mut w = [0u32; 64];
        for i in 0..16 {
            w[i] = u32::from_be_bytes([
                janela[i * 4],
                janela[i * 4 + 1],
                janela[i * 4 + 2],
                janela[i * 4 + 3],
            ]);
        }
        for i in 16..64 {
            let s0 = w[i - 15].rotate_right(7) ^ w[i - 15].rotate_right(18) ^ (w[i - 15] >> 3);
            let s1 = w[i - 2].rotate_right(17) ^ w[i - 2].rotate_right(19) ^ (w[i - 2] >> 10);
            w[i] = w[i - 16]
                .wrapping_add(s0)
                .wrapping_add(w[i - 7])
                .wrapping_add(s1);
        }
        let (mut a, mut b, mut c, mut d, mut e, mut f, mut g, mut hh) =
            (h[0], h[1], h[2], h[3], h[4], h[5], h[6], h[7]);
        for i in 0..64 {
            let s1 = e.rotate_right(6) ^ e.rotate_right(11) ^ e.rotate_right(25);
            let ch = (e & f) ^ ((!e) & g);
            let t1 = hh
                .wrapping_add(s1)
                .wrapping_add(ch)
                .wrapping_add(K[i])
                .wrapping_add(w[i]);
            let s0 = a.rotate_right(2) ^ a.rotate_right(13) ^ a.rotate_right(22);
            let maj = (a & b) ^ (a & c) ^ (b & c);
            let t2 = s0.wrapping_add(maj);
            hh = g;
            g = f;
            f = e;
            e = d.wrapping_add(t1);
            d = c;
            c = b;
            b = a;
            a = t1.wrapping_add(t2);
        }
        h[0] = h[0].wrapping_add(a);
        h[1] = h[1].wrapping_add(b);
        h[2] = h[2].wrapping_add(c);
        h[3] = h[3].wrapping_add(d);
        h[4] = h[4].wrapping_add(e);
        h[5] = h[5].wrapping_add(f);
        h[6] = h[6].wrapping_add(g);
        h[7] = h[7].wrapping_add(hh);
    }
    Ok(h.iter().map(|x| format!("{x:08x}")).collect())
}

fn mtime_ms(meta: &std::fs::Metadata) -> f64 {
    meta.modified()
        .ok()
        .and_then(|t| t.duration_since(UNIX_EPOCH).ok())
        .map(|d| d.as_secs_f64() * 1000.0)
        .unwrap_or(0.0)
}

/// Valida `rel` do Caderno: sempre `Notas/<nome>.md` direto, sem link.
fn caminho_nota(dir: &Path, rel: &str) -> Result<PathBuf, String> {
    let erro = || {
        format!(
            "NOTA_CAMINHO: recebido rel {rel:?}; esperado \"Notas/<nome>.md\" sem \"..\", sem subpasta e sem link."
        )
    };
    let Some(nome) = rel.strip_prefix("Notas/") else {
        return Err(erro());
    };
    if nome.is_empty()
        || nome.contains('/')
        || nome.contains('\\')
        || nome.contains("..")
        || !nome.ends_with(".md")
        || nome.chars().any(|c| c.is_control())
    {
        return Err(erro());
    }
    let pasta = dir.join("Notas");
    if let Ok(meta) = std::fs::symlink_metadata(&pasta) {
        if meta.file_type().is_symlink() {
            return Err(erro());
        }
    }
    let arquivo = pasta.join(nome);
    if let Ok(meta) = std::fs::symlink_metadata(&arquivo) {
        if meta.file_type().is_symlink() || !meta.is_file() {
            return Err(erro());
        }
    }
    Ok(arquivo)
}

pub fn listar_notas(dir: &Path) -> Vec<NotaCurso> {
    let pasta = dir.join("Notas");
    let Ok(entradas) = std::fs::read_dir(&pasta) else {
        return Vec::new();
    };
    let mut notas: Vec<NotaCurso> = entradas
        .flatten()
        .filter_map(|entrada| {
            let nome = entrada.file_name().to_string_lossy().into_owned();
            if !nome.ends_with(".md") || nome.starts_with('.') {
                return None;
            }
            let meta = std::fs::symlink_metadata(entrada.path()).ok()?;
            if meta.file_type().is_symlink() || !meta.is_file() || meta.len() > (MAX_NOTA_CHARS * 4) as u64 {
                return None;
            }
            let titulo = nome.trim_end_matches(".md").to_string();
            Some(NotaCurso {
                rel: format!("Notas/{nome}"),
                title: titulo,
                content: None,
                path: None,
                display_path: None,
                mtime: mtime_ms(&meta),
                revision: None,
            })
        })
        .collect();
    notas.sort_by(|a, b| a.rel.cmp(&b.rel));
    notas
}

pub fn ler_nota(dir: &Path, rel: &str) -> Result<NotaCurso, String> {
    let caminho = caminho_nota(dir, rel)?;
    let bytes = std::fs::read(&caminho)
        .map_err(|e| format!("NOTA_CAMINHO: leitura de {rel:?} falhou: {e}"))?;
    let content = String::from_utf8(bytes.clone())
        .map_err(|_| format!("NOTA_CAMINHO: {rel:?} não é UTF-8; esperado Markdown em texto."))?;
    if content.chars().count() > MAX_NOTA_CHARS {
        return Err(format!(
            "NOTA_CONTEUDO: recebido {} caracteres; esperado no máximo {MAX_NOTA_CHARS}.",
            content.chars().count()
        ));
    }
    let meta = std::fs::metadata(&caminho)
        .map_err(|e| format!("NOTA_CAMINHO: leitura de {rel:?} falhou: {e}"))?;
    let nome = rel.strip_prefix("Notas/").unwrap_or(rel);
    Ok(NotaCurso {
        rel: rel.to_string(),
        title: nome.trim_end_matches(".md").to_string(),
        content: Some(content),
        path: Some(caminho.to_string_lossy().into_owned()),
        display_path: Some(rel.to_string()),
        mtime: mtime_ms(&meta),
        revision: Some(sha256_hex(&bytes)?),
    })
}

/// Regrava nota existente conferindo revisão (ou mtime, sem revisão).
pub fn gravar_nota(
    dir: &Path,
    rel: &str,
    conteudo: &str,
    mtime_esperado: Option<f64>,
    revisao: Option<String>,
) -> Result<NotaCurso, String> {
    if conteudo.trim().is_empty() || conteudo.chars().count() > MAX_NOTA_CHARS {
        return Err(format!(
            "NOTA_CONTEUDO: recebido texto de {} caracteres; esperado texto não vazio de até {MAX_NOTA_CHARS} caracteres.",
            conteudo.chars().count()
        ));
    }
    let caminho = caminho_nota(dir, rel)?;
    let antes = ler_nota(dir, rel)?;
    let confere = match &revisao {
        Some(r) => antes.revision.as_deref() == Some(r.as_str()),
        None => mtime_esperado.map(|m| (m - antes.mtime).abs() < 0.001).unwrap_or(false),
    };
    if !confere {
        return Err(format!(
            "NOTA_MUDOU: {rel:?} mudou desde a leitura; esperado reler antes de gravar."
        ));
    }
    gravar_atomico(&caminho, conteudo.as_bytes())
        .map_err(|e| format!("NOTA_CAMINHO: escrita de {rel:?} falhou: {e}"))?;
    let meta = std::fs::metadata(&caminho)
        .map_err(|e| format!("NOTA_CAMINHO: leitura de {rel:?} falhou: {e}"))?;
    Ok(NotaCurso {
        rel: rel.to_string(),
        title: antes.title,
        content: None,
        path: None,
        display_path: None,
        mtime: mtime_ms(&meta),
        revision: Some(sha256_hex(conteudo.as_bytes())?),
    })
}

#[tauri::command]
pub fn casca_curso_notas_listar() -> Vec<NotaCurso> {
    listar_notas(&dir_casca())
}

#[tauri::command]
pub fn casca_curso_notas_ler(rel: String) -> Result<NotaCurso, String> {
    ler_nota(&dir_casca(), &rel)
}

#[tauri::command]
pub fn casca_curso_notas_gravar(
    rel: String,
    conteudo: String,
    mtime: Option<f64>,
    revisao: Option<String>,
) -> Result<NotaCurso, String> {
    gravar_nota(&dir_casca(), &rel, &conteudo, mtime, revisao)
}

/// Revela a nota no Finder (`open -R`): o gesto real do botão de caminho.
#[tauri::command]
pub fn casca_curso_revelar(rel: String) -> Result<(), String> {
    let caminho = caminho_nota(&dir_casca(), &rel)?;
    std::process::Command::new("/usr/bin/open")
        .arg("-R")
        .arg(&caminho)
        .status()
        .map_err(|e| format!("casca_curso_revelar: abrir o Finder falhou: {e}"))?;
    Ok(())
}

#[tauri::command]
pub fn casca_curso_obsidian() -> bool {
    let casa = std::env::var("HOME").unwrap_or_default();
    Path::new("/Applications/Obsidian.app").exists()
        || Path::new(&format!("{casa}/Applications/Obsidian.app")).exists()
}

/// Abre a nota no Obsidian pelo protocolo (`obsidian://open?path=…`), como o
/// host da 1.5.3.
#[tauri::command]
pub fn casca_curso_abrir_obsidian(rel: String) -> Result<(), String> {
    if !casca_curso_obsidian() {
        return Err("obsidian ausente: recebido pedido de abertura; esperado o app Obsidian instalado.".to_string());
    }
    let caminho = caminho_nota(&dir_casca(), &rel)?;
    let url = format!(
        "obsidian://open?path={}",
        url_codar(&caminho.to_string_lossy())
    );
    std::process::Command::new("/usr/bin/open")
        .arg(&url)
        .status()
        .map_err(|e| format!("casca_curso_abrir_obsidian: abrir o Obsidian falhou: {e}"))?;
    Ok(())
}

/// Cria nota nova sem sobrescrever (o `createCourseNote` da 1.5.3): nome
/// tomado vira `NOTA_EXISTE` e o shim avança o sufixo `-2`, `-3`…
pub fn criar_nota(dir: &Path, rel: &str, conteudo: &str) -> Result<NotaCurso, String> {
    if conteudo.trim().is_empty() || conteudo.chars().count() > MAX_NOTA_CHARS {
        return Err(format!(
            "NOTA_CONTEUDO: recebido texto de {} caracteres; esperado texto não vazio de até {MAX_NOTA_CHARS} caracteres.",
            conteudo.chars().count()
        ));
    }
    let caminho = caminho_nota(dir, rel)?;
    if caminho.exists() {
        return Err(format!("NOTA_EXISTE: {rel:?} já existe; esperado nome livre."));
    }
    if let Some(pai) = caminho.parent() {
        std::fs::create_dir_all(pai)
            .map_err(|e| format!("NOTA_CAMINHO: criar {} falhou: {e}", pai.display()))?;
    }
    let mut opts = std::fs::OpenOptions::new();
    opts.write(true).create_new(true);
    #[cfg(unix)]
    {
        use std::os::unix::fs::OpenOptionsExt;
        opts.mode(0o600);
    }
    let mut arq = opts
        .open(&caminho)
        .map_err(|e| format!("NOTA_CAMINHO: criar {rel:?} falhou: {e}"))?;
    use std::io::Write;
    arq.write_all(conteudo.as_bytes())
        .map_err(|e| format!("NOTA_CAMINHO: escrita de {rel:?} falhou: {e}"))?;
    drop(arq);
    let meta = std::fs::metadata(&caminho)
        .map_err(|e| format!("NOTA_CAMINHO: leitura de {rel:?} falhou: {e}"))?;
    let nome = rel.strip_prefix("Notas/").unwrap_or(rel);
    Ok(NotaCurso {
        rel: rel.to_string(),
        title: nome.trim_end_matches(".md").to_string(),
        content: None,
        path: None,
        display_path: None,
        mtime: mtime_ms(&meta),
        revision: Some(sha256_hex(conteudo.as_bytes())?),
    })
}

#[tauri::command]
pub fn casca_curso_notas_criar(rel: String, conteudo: String) -> Result<NotaCurso, String> {
    criar_nota(&dir_casca(), &rel, &conteudo)
}

/* ---- Documento da atividade (`mesa-activity://`) ---- */

fn id_atividade_valido(id: &str) -> bool {
    // `act-<hex>` do store (o shim gera assim); aceita também o hex puro.
    let resto = id.strip_prefix("act-").unwrap_or(id);
    !resto.is_empty()
        && resto.len() <= 64
        && resto.bytes().all(|b| b.is_ascii_alphanumeric() || b == b'-')
}

fn caminho_doc_atividade(dir: &Path, id: &str, versao: u64) -> Result<PathBuf, String> {
    if !id_atividade_valido(id) {
        return Err(format!(
            "casca_atividade_doc: recebido id {id:?}; esperado id de atividade opaco (act-<id>)."
        ));
    }
    if versao == 0 || versao > 1_000_000 {
        return Err(format!(
            "casca_atividade_doc: recebido versão {versao}; esperado inteiro de 1 a 1000000."
        ));
    }
    Ok(dir.join("activity-docs").join(format!("{id}-v{versao}.html")))
}

pub fn gravar_doc_atividade(dir: &Path, id: &str, versao: u64, html: &str) -> Result<(), String> {
    let caminho = caminho_doc_atividade(dir, id, versao)?;
    if html.len() > 512 * 1024 {
        return Err(format!(
            "casca_atividade_doc_gravar: recebido {} bytes; esperado documento de até 524288 bytes.",
            html.len()
        ));
    }
    if let Some(pai) = caminho.parent() {
        std::fs::create_dir_all(pai)
            .map_err(|e| format!("casca_atividade_doc_gravar: criar {} falhou: {e}", pai.display()))?;
    }
    gravar_atomico(&caminho, html.as_bytes())
        .map_err(|e| format!("casca_atividade_doc_gravar: escrita falhou: {e}"))
}

#[tauri::command]
pub fn casca_atividade_doc_gravar(id: String, versao: u64, html: String) -> Result<(), String> {
    gravar_doc_atividade(&dir_casca(), &id, versao, &html)
}

/// O manipulador do esquema `mesa-activity`: serve o documento gravado pelo
/// shim para `<id>--v<versão>/index.html` (um site por revisão, como na 1.5.3).
pub fn responder_atividade(
    dir: &Path,
    pedido: tauri::http::Request<Vec<u8>>,
) -> tauri::http::Response<Vec<u8>> {
    let uri = pedido.uri();
    let host = uri.host().unwrap_or("");
    let caminho = uri.path();
    let corpo: Vec<u8>;
    let mut tipo = "text/plain; charset=utf-8";
    let mut status = tauri::http::StatusCode::OK;
    let resolvido = (|| -> Option<(String, u64)> {
        let (id, versao) = host.rsplit_once("--v")?;
        let versao: u64 = versao.parse().ok()?;
        Some((id.to_string(), versao))
    })();
    match resolvido {
        Some((id, versao)) if caminho.ends_with("index.html") || caminho == "/" => {
            match caminho_doc_atividade(dir, &id, versao) {
                Ok(arquivo) => match std::fs::read(&arquivo) {
                    Ok(bytes) => {
                        corpo = bytes;
                        tipo = "text/html; charset=utf-8";
                    }
                    Err(_) => {
                        status = tauri::http::StatusCode::NOT_FOUND;
                        corpo = "não encontrado".as_bytes().to_vec();
                    }
                },
                Err(_) => {
                    status = tauri::http::StatusCode::NOT_FOUND;
                    corpo = "não encontrado".as_bytes().to_vec();
                }
            }
        }
        _ => {
            status = tauri::http::StatusCode::NOT_FOUND;
            corpo = "não encontrado".as_bytes().to_vec();
        }
    }
    tauri::http::Response::builder()
        .status(status)
        .header(tauri::http::header::CONTENT_TYPE, tipo)
        .body(corpo)
        .expect("resposta vazia do protocolo mesa-activity")
}

fn url_codar(texto: &str) -> String {
    let mut saida = String::new();
    for b in texto.bytes() {
        match b {
            b'A'..=b'Z' | b'a'..=b'z' | b'0'..=b'9' | b'-' | b'_' | b'.' | b'~' | b'/' => {
                saida.push(b as char)
            }
            _ => saida.push_str(&format!("%{b:02X}")),
        }
    }
    saida
}

#[cfg(test)]
mod testes {
    use super::*;

    fn dir_teste(rotulo: &str) -> PathBuf {
        let dir = std::env::temp_dir().join(format!(
            "summa-estudo-{rotulo}-{}-{}",
            std::process::id(),
            std::time::SystemTime::now()
                .duration_since(UNIX_EPOCH)
                .map(|d| d.as_nanos())
                .unwrap_or(0)
        ));
        let _ = std::fs::remove_dir_all(&dir);
        std::fs::create_dir_all(&dir).unwrap();
        dir
    }

    #[test]
    fn estudo_ler_gravar_e_recusas() {
        let dir = dir_teste("lergravar");
        assert_eq!(ler_estudo(&dir, "pdf-notes.json"), Ok(None));
        gravar_estudo(&dir, "pdf-notes.json", "{\"curso-b1\":[]}").unwrap();
        assert_eq!(
            ler_estudo(&dir, "pdf-notes.json").unwrap(),
            Some("{\"curso-b1\":[]}".to_string())
        );
        let fora = gravar_estudo(&dir, "../config.json", "{}").unwrap_err();
        assert!(fora.contains("esperado um de"), "{fora}");
        let invalido = gravar_estudo(&dir, "review.json", "{quebrado").unwrap_err();
        assert!(invalido.contains("JSON inválido"), "{invalido}");
        let _ = std::fs::remove_dir_all(&dir);
    }

    #[test]
    fn livro_roundtrip_e_lista() {
        let dir = dir_teste("livro");
        let id = "a".repeat(64);
        assert!(listar_livros(&dir).is_empty());
        gravar_livro(&dir, &id, "indice.json", &crate::base64_codificar(b"{\"titulo\":\"T\"}")).unwrap();
        gravar_livro(&dir, &id, "livro.pdf", &crate::base64_codificar(b"%PDF-falso")).unwrap();
        assert_eq!(listar_livros(&dir), vec![id.clone()]);
        let lido = ler_livro(&dir, &id, "livro.pdf").unwrap().unwrap();
        assert_eq!(base64_decodificar(&lido).unwrap(), b"%PDF-falso".to_vec());
        let ruim = gravar_livro(&dir, "curto", "livro.pdf", "Zm9v").unwrap_err();
        assert!(ruim.contains("sha256"), "{ruim}");
        let _ = std::fs::remove_dir_all(&dir);
    }

    #[test]
    fn pdf_sintetico_deterministico() {
        let a = pdf_livro_sintetico();
        let b = pdf_livro_sintetico();
        assert_eq!(a, b);
        let texto = String::from_utf8_lossy(&a);
        assert!(texto.starts_with("%PDF-1.4"), "cabeçalho");
        assert_eq!(texto.matches("/Type /Page ").count(), 12, "12 páginas");
        assert!(texto.contains("Livro sintetico B.7 - pagina 12"));
        assert!(texto.contains(FRASES_LIVRO_SINTETICO[0]));
    }

    #[test]
    fn nota_cria_le_e_regrava_com_revisao() {
        let dir = dir_teste("nota");
        let criada = criar_nota(&dir, "Notas/Aula 1.md", "# Aula 1\n\nTexto.\n").unwrap();
        assert_eq!(criada.title, "Aula 1");
        let existe = criar_nota(&dir, "Notas/Aula 1.md", "# Outra\n").unwrap_err();
        assert!(existe.contains("NOTA_EXISTE"), "{existe}");
        let lida = ler_nota(&dir, "Notas/Aula 1.md").unwrap();
        assert_eq!(lida.content.as_deref(), Some("# Aula 1\n\nTexto.\n"));
        let revisao = lida.revision.clone().unwrap();
        gravar_nota(&dir, "Notas/Aula 1.md", "# Aula 1 editada\n", None, Some(revisao.clone())).unwrap();
        let conflito = gravar_nota(&dir, "Notas/Aula 1.md", "# Terceira\n", None, Some(revisao)).unwrap_err();
        assert!(conflito.contains("NOTA_MUDOU"), "{conflito}");
        assert_eq!(listar_notas(&dir).len(), 1);
        let travessia = ler_nota(&dir, "Notas/../config.json").unwrap_err();
        assert!(travessia.contains("NOTA_CAMINHO"), "{travessia}");
        let _ = std::fs::remove_dir_all(&dir);
    }

    #[test]
    fn doc_atividade_grava_e_recusa_id_ruim() {
        let dir = dir_teste("doc");
        gravar_doc_atividade(&dir, "act-abc123", 1, "<html>ok</html>").unwrap();
        let caminho = caminho_doc_atividade(&dir, "act-abc123", 1).unwrap();
        assert!(caminho.is_file());
        let ruim = gravar_doc_atividade(&dir, "../fora", 1, "x").unwrap_err();
        assert!(ruim.contains("id de atividade"), "{ruim}");
        let _ = std::fs::remove_dir_all(&dir);
    }

    #[test]
    fn base64_ida_e_volta() {
        for bytes in [&b""[..], b"f", b"fo", b"foo", b"foobar", &[0u8, 255, 128][..]] {
            let cod = crate::base64_codificar(bytes);
            assert_eq!(base64_decodificar(&cod).unwrap(), bytes.to_vec(), "{bytes:?}");
        }
        assert!(base64_decodificar("@@@").is_err());
    }

    #[test]
    fn bak_quiz_preserva_conteudo_e_recomeca_vazio() {
        // Adendo B7b (#519 fiel): arquivo corrompido vira .bak com o
        // conteúdo inteiro; um .bak anterior é substituído; sem arquivo,
        // nada acontece; a leitura seguinte não vê mais o arquivo.
        let dir = dir_teste("bak");
        let id = "a".repeat(64);
        let caminho = dir.join("livros").join(&id).join("quiz-secoes.json");
        let bak = dir.join("livros").join(&id).join("quiz-secoes.json.bak");
        std::fs::create_dir_all(caminho.parent().unwrap()).unwrap();
        std::fs::write(&bak, b"bak anterior").unwrap();
        std::fs::write(&caminho, b"{corrompido").unwrap();

        assert_eq!(
            renomear_livro_bak(&dir, &id, "quiz-secoes.json").unwrap(),
            true
        );
        assert!(!caminho.exists(), "o corrompido saiu do caminho");
        assert_eq!(
            std::fs::read(&bak).unwrap(),
            b"{corrompido".to_vec(),
            ".bak preserva o conteúdo e substitui o anterior"
        );
        assert_eq!(ler_livro(&dir, &id, "quiz-secoes.json").unwrap(), None);

        assert_eq!(
            renomear_livro_bak(&dir, &id, "quiz-secoes.json").unwrap(),
            false,
            "sem arquivo, nada a renomear"
        );
        assert!(renomear_livro_bak(&dir, "id-invalido", "quiz-secoes.json").is_err());
        let _ = std::fs::remove_dir_all(&dir);
    }

    #[test]
    fn sha256_conhecido() {
        assert_eq!(
            sha256_hex(b"").unwrap(),
            "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855"
        );
        assert_eq!(
            sha256_hex(b"abc").unwrap(),
            "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad"
        );
    }
}
