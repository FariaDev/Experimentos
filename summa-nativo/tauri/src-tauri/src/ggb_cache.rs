//! Cache em disco do applet GeoGebra por matéria (`<casca>/ggb/<id>.b64`),
//! porte de `desk/ggb-cache.cjs` da 1.5.3: `ler` apara e só aceita base64
//! de até 400000 caracteres; `gravar` cria a pasta e escreve o valor cru;
//! `apagar` remove o arquivo (ausente vale sucesso, como o
//! `rmSync({force:true})` fiel). O id é validado (sem `..`, sem separador)
//! para o caminho ficar confinado à pasta da casca; erro diz o recebido e
//! o esperado.

use std::path::{Path, PathBuf};

/// Teto do snapshot em base64 (`MAX_GGB_CHARS` do `ggb-cache.cjs`).
pub const MAX_GGB_CHARS: usize = 400_000;
const FORMATO_ID: &str = "id [A-Za-z0-9][A-Za-z0-9._-]{0,127} sem \"..\"";

/// Id seguro do cache: um único componente iniciado por alfanumérico,
/// apenas `[A-Za-z0-9._-]` até 128 bytes e sem `..`.
fn id_valido(id: &str) -> bool {
    let mut bytes = id.bytes();
    let Some(primeiro) = bytes.next() else {
        return false;
    };
    id.len() <= 128
        && primeiro.is_ascii_alphanumeric()
        && id.bytes().all(|b| b.is_ascii_alphanumeric() || matches!(b, b'.' | b'_' | b'-'))
        && !id.contains("..")
}

fn caminho_cache(dir: &Path, id: &str, comando: &str) -> Result<PathBuf, String> {
    if !id_valido(id) {
        return Err(format!(
            "{comando}: recebido id {id:?}; esperado {FORMATO_ID}."
        ));
    }
    Ok(dir.join("ggb").join(format!("{id}.b64")))
}

/// Lê o cache da matéria como o `read(id)` fiel: ausente, ilegível ou fora do
/// formato (trim vazio, mais de 400000 caracteres, caractere fora de
/// `[A-Za-z0-9+/=\r\n]`) vale string vazia; id inseguro é recusado.
pub fn ler_cache(dir: &Path, id: &str) -> Result<String, String> {
    let caminho = caminho_cache(dir, id, "casca_ggb_cache_ler")?;
    let Ok(texto) = std::fs::read_to_string(&caminho) else {
        return Ok(String::new());
    };
    let aparado = texto.trim();
    let valido = !aparado.is_empty()
        && aparado.len() <= MAX_GGB_CHARS
        && aparado
            .bytes()
            .all(|b| b.is_ascii_alphanumeric() || matches!(b, b'+' | b'/' | b'=' | b'\r' | b'\n'));
    Ok(if valido { aparado.to_string() } else { String::new() })
}

/// Grava o valor cru em `<casca>/ggb/<id>.b64`, criando a pasta se faltar.
pub fn gravar_cache(dir: &Path, id: &str, valor: &str) -> Result<(), String> {
    let caminho = caminho_cache(dir, id, "casca_ggb_cache_gravar")?;
    if let Some(pai) = caminho.parent() {
        std::fs::create_dir_all(pai)
            .map_err(|erro| format!("casca_ggb_cache_gravar: criar {} falhou: {erro}", pai.display()))?;
    }
    std::fs::write(&caminho, valor.as_bytes())
        .map_err(|erro| format!("casca_ggb_cache_gravar: escrita de {} falhou: {erro}", caminho.display()))
}

/// Apaga o cache da matéria; arquivo ausente vale sucesso.
pub fn apagar_cache(dir: &Path, id: &str) -> Result<(), String> {
    let caminho = caminho_cache(dir, id, "casca_ggb_cache_apagar")?;
    match std::fs::remove_file(&caminho) {
        Ok(()) => Ok(()),
        Err(erro) if erro.kind() == std::io::ErrorKind::NotFound => Ok(()),
        Err(erro) => Err(format!(
            "casca_ggb_cache_apagar: remover {} falhou: {erro}",
            caminho.display()
        )),
    }
}

#[tauri::command]
pub fn casca_ggb_cache_ler(id: String) -> Result<String, String> {
    let dir = crate::dir_casca();
    ler_cache(Path::new(&dir), &id)
}

#[tauri::command]
pub fn casca_ggb_cache_gravar(id: String, valor: String) -> Result<(), String> {
    let dir = crate::dir_casca();
    gravar_cache(Path::new(&dir), &id, &valor)
}

#[tauri::command]
pub fn casca_ggb_cache_apagar(id: String) -> Result<(), String> {
    let dir = crate::dir_casca();
    apagar_cache(Path::new(&dir), &id)
}

#[cfg(test)]
#[path = "ggb_cache_testes.rs"]
mod testes_ggb_cache;
