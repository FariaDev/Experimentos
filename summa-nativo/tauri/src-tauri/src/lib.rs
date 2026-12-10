//! Protótipo Tauri 2 da fatia da Summa (fase 0).
//!
//! O Rust deste protótipo só faz a fronteira que o main do Electron fazia
//! para a fatia: ler os bytes do PDF (`ler_pdf`, o `readPDF` do preload),
//! guardar a configuração de partida (`--pdf`, `SUMMA_NATIVO_*`) e imprimir
//! os eventos do contrato de medição no stdout. Todo o renderer é webview.

use serde::Serialize;
use std::io::Write;
use std::sync::Mutex;
use tauri::State;

/// Configuração de partida lida uma vez dos argumentos e do ambiente.
/// Contrato de `summa-nativo/REGRAS.md`: `--pdf <caminho>`,
/// `SUMMA_NATIVO_MEDIR=1`, `SUMMA_NATIVO_ROLAR=1`,
/// `SUMMA_NATIVO_TEMA=claro|escuro`.
#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ConfigInicial {
    pub pdf: Option<String>,
    pub tema: Option<String>,
    pub medir: bool,
    pub rolar: bool,
    /// Apoio de captura (documentado no README): montar estado sem UI.
    pub captura_aba: Option<String>,
    pub ir_impressa: Option<String>,
    pub buscar: Option<String>,
    pub debug: bool,
}

struct EstadoConfig(Mutex<ConfigInicial>);

fn ler_config_inicial() -> ConfigInicial {
    let mut pdf = None;
    let mut args = std::env::args().skip(1).peekable();
    while let Some(arg) = args.next() {
        if arg == "--pdf" {
            pdf = args.next();
        } else if let Some(valor) = arg.strip_prefix("--pdf=") {
            pdf = Some(valor.to_string());
        }
    }
    let tema_bruto = std::env::var("SUMMA_NATIVO_TEMA").ok();
    ConfigInicial {
        pdf,
        tema: tema_bruto.filter(|t| t == "claro" || t == "escuro"),
        medir: std::env::var("SUMMA_NATIVO_MEDIR").as_deref() == Ok("1"),
        rolar: std::env::var("SUMMA_NATIVO_ROLAR").as_deref() == Ok("1"),
        captura_aba: std::env::var("SUMMA_NATIVO_CAPTURA_ABA").ok().filter(|v| !v.is_empty()),
        ir_impressa: std::env::var("SUMMA_NATIVO_IR_IMPRESSA").ok().filter(|v| !v.is_empty()),
        buscar: std::env::var("SUMMA_NATIVO_BUSCAR").ok().filter(|v| !v.is_empty()),
        debug: std::env::var("SUMMA_NATIVO_DEBUG").as_deref() == Ok("1"),
    }
}

#[tauri::command]
fn config_inicial(estado: State<'_, EstadoConfig>) -> Result<ConfigInicial, String> {
    estado
        .0
        .lock()
        .map(|c| c.clone())
        .map_err(|_| "config_inicial: trava envenenada; esperado estado íntegro.".to_string())
}

const ALFABETO_BASE64: &[u8; 64] = b"ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";

/// Codifica em base64 padrão (com preenchimento). O comando `ler_pdf`
/// devolve texto porque o `invoke` serializa a resposta em JSON.
pub fn base64_codificar(bytes: &[u8]) -> String {
    let mut saida = String::with_capacity(bytes.len().div_ceil(3) * 4);
    for bloco in bytes.chunks(3) {
        let b0 = u32::from(bloco[0]);
        let b1 = u32::from(*bloco.get(1).unwrap_or(&0));
        let b2 = u32::from(*bloco.get(2).unwrap_or(&0));
        let triplo = (b0 << 16) | (b1 << 8) | b2;
        saida.push(ALFABETO_BASE64[(triplo >> 18) as usize & 63] as char);
        saida.push(ALFABETO_BASE64[(triplo >> 12) as usize & 63] as char);
        saida.push(if bloco.len() > 1 {
            ALFABETO_BASE64[(triplo >> 6) as usize & 63] as char
        } else {
            '='
        });
        saida.push(if bloco.len() > 2 {
            ALFABETO_BASE64[triplo as usize & 63] as char
        } else {
            '='
        });
    }
    saida
}

/// Bytes de um PDF como base64 — o `readPDF` do preload da Summa, via Rust.
/// Recusa caminho sem `.pdf` e arquivo inexistente dizendo o que veio.
#[tauri::command]
fn ler_pdf(caminho: String) -> Result<String, String> {
    let formato = "caminho de arquivo .pdf existente (string não vazia)";
    if caminho.trim().is_empty() || !caminho.to_lowercase().ends_with(".pdf") {
        return Err(format!(
            "ler_pdf: recebido {caminho:?}; esperado {formato}."
        ));
    }
    let canonico = std::fs::canonicalize(&caminho).map_err(|erro| {
        format!("ler_pdf: recebido {caminho:?} ({erro}); esperado {formato}.")
    })?;
    if !canonico.is_file() {
        return Err(format!(
            "ler_pdf: recebido {caminho:?}; esperado {formato}."
        ));
    }
    let bytes = std::fs::read(&canonico).map_err(|erro| {
        format!("ler_pdf: recebido {caminho:?} ({erro}); esperado arquivo legível.")
    })?;
    Ok(base64_codificar(&bytes))
}

const EVENTOS_MEDICAO: [&str; 3] = ["primeira_pintura", "primeira_pagina_pdf", "rolagem_fim"];

/// Imprime no stdout uma linha JSON do contrato de medição:
/// `{"evento":"<nome>","epoch_ms":<ms>}`. O instante vem do renderer
/// (`Date.now()` no ponto do evento); aqui só se valida e se imprime.
#[tauri::command]
fn emitir_evento(evento: String, epoch_ms: u64) -> Result<(), String> {
    if !EVENTOS_MEDICAO.contains(&evento.as_str()) {
        return Err(format!(
            "emitir_evento: recebido {evento:?}; esperado um de {EVENTOS_MEDICAO:?}."
        ));
    }
    let linha = format!("{{\"evento\":\"{evento}\",\"epoch_ms\":{epoch_ms}}}");
    println!("{linha}");
    let _ = std::io::stdout().flush();
    Ok(())
}

/// Destino do `logError` do calço (stderr do processo, uma linha por aviso).
#[tauri::command]
fn registrar_log(mensagem: String) {
    eprintln!("[summa-nativo-tauri] {}", mensagem.chars().take(500).collect::<String>());
}

pub fn run() {
    tauri::Builder::default()
        .manage(EstadoConfig(Mutex::new(ler_config_inicial())))
        .invoke_handler(tauri::generate_handler![
            config_inicial,
            ler_pdf,
            emitir_evento,
            registrar_log
        ])
        .run(tauri::generate_context!())
        .expect("erro ao rodar o app Tauri");
}

#[cfg(test)]
mod test_base64 {
    use super::base64_codificar;

    #[test]
    fn vetores_conhecidos() {
        assert_eq!(base64_codificar(b""), "");
        assert_eq!(base64_codificar(b"f"), "Zg==");
        assert_eq!(base64_codificar(b"fo"), "Zm8=");
        assert_eq!(base64_codificar(b"foo"), "Zm9v");
        assert_eq!(base64_codificar(b"foob"), "Zm9vYg==");
        assert_eq!(base64_codificar(b"fooba"), "Zm9vYmE=");
        assert_eq!(base64_codificar(b"foobar"), "Zm9vYmFy");
    }

    #[test]
    fn todos_os_bytes_tem_comprimento_esperado() {
        let bytes: Vec<u8> = (0u16..=255).map(|n| n as u8).collect();
        let codificado = base64_codificar(&bytes);
        assert_eq!(codificado.len(), bytes.len().div_ceil(3) * 4);
        assert!(codificado.bytes().all(|b| b.is_ascii_alphanumeric() || b == b'+' || b == b'/' || b == b'='));
    }
}
