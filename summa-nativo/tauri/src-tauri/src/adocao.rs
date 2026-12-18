//! Adoção de pacote importado (`desk/src/study-data/adopt-package.cjs` e
//! `desk/main.cjs:280-285` da 1.5.3): o I/O confinado da adoção mora aqui.
//! O módulo JS (`casca-real/adocao-pacote.mjs`) decide a mescla por matéria
//! (review, bookmarks, resume, pdf-notes), o recorte de `resume.xopp` e as
//! conversas; o Rust guarda os backups em memória, grava atômico (0600),
//! cria as conversas nativas em `<casca>/conversations/` e, em falha (inclusive
//! a gravação da config, que é o último passo), devolve os bytes de antes e
//! apaga as conversas criadas. Os caminhos de escrita são resolvidos pelo
//! host a partir de `dir_casca` e de uma lista fechada de nomes; nunca vêm da
//! webview.
//!
//! Layout atual do porte: `review.json` e `pdf-notes.json` moram em
//! `estudo/` (o caminho fechado de `casca_estudo_*`); `bookmarks.json` e
//! `resume.json` ficam na raiz do runtime; as conversas nativas continuam em
//! `conversations/(claude|opencode)-<uuid>.json`.

use serde::Serialize;
use serde_json::Value;
use std::fs;
use std::path::{Component, Path, PathBuf};
use std::sync::Mutex;

pub const LOJAS: [&str; 4] = ["review.json", "bookmarks.json", "resume.json", "pdf-notes.json"];
pub const MAX_LOJA_BYTES: usize = 8 * 1024 * 1024;

#[derive(Debug, PartialEq, Serialize)]
pub struct LeituraLocal {
    pub tipo: &'static str,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub texto: Option<String>,
}

#[derive(Debug, PartialEq, Serialize)]
pub struct LeituraPacote {
    pub existe: bool,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub texto: Option<String>,
}

#[derive(Debug, PartialEq, Serialize)]
pub struct CaminhoCriado {
    pub caminho: String,
}

/// Estado da transação de adoção: bytes originais das lojas (na ordem em que
/// foram escritas, como o `Map` fiel) e nomes das conversas criadas.
#[derive(Default)]
pub(crate) struct EstadoAdocao {
    pub(crate) ativa: bool,
    pub(crate) backups: Vec<(String, Option<Vec<u8>>)>,
    pub(crate) criadas: Vec<String>,
}

static ADOCAO: Mutex<EstadoAdocao> = Mutex::new(EstadoAdocao {
    ativa: false,
    backups: Vec::new(),
    criadas: Vec::new(),
});

fn trava() -> Result<std::sync::MutexGuard<'static, EstadoAdocao>, String> {
    ADOCAO
        .lock()
        .map_err(|_| "casca_adocao: trava envenenada; esperado estado íntegro.".to_string())
}

fn nome_valido(nome: &str) -> bool {
    LOJAS.contains(&nome)
}

fn caminho_loja(dir: &Path, nome: &str) -> Result<PathBuf, String> {
    if !nome_valido(nome) {
        return Err(format!(
            "casca_adocao: recebido nome {nome:?}; esperado um de {LOJAS:?}."
        ));
    }
    Ok(match nome {
        "review.json" | "pdf-notes.json" => dir.join("estudo").join(nome),
        _ => dir.join(nome),
    })
}

/// `readLocal` fiel: `lstat` sem seguir link; link simbólico, arquivo que não
/// é objeto e JSON ilegível são decididos pelo JS a partir deste resultado.
pub(crate) fn ler_local(dir: &Path, nome: &str) -> Result<LeituraLocal, String> {
    let caminho = caminho_loja(dir, nome)?;
    let meta = match fs::symlink_metadata(&caminho) {
        Ok(meta) => meta,
        Err(_) => {
            return Ok(LeituraLocal {
                tipo: "ausente",
                texto: None,
            })
        }
    };
    if meta.file_type().is_symlink() {
        return Ok(LeituraLocal {
            tipo: "link",
            texto: None,
        });
    }
    if !meta.is_file() {
        return Ok(LeituraLocal {
            tipo: "nao_arquivo",
            texto: None,
        });
    }
    if meta.len() as usize > MAX_LOJA_BYTES {
        return Ok(LeituraLocal {
            tipo: "ilegivel",
            texto: None,
        });
    }
    match fs::read(&caminho) {
        Ok(bytes) => Ok(LeituraLocal {
            tipo: "texto",
            texto: Some(String::from_utf8_lossy(&bytes).into_owned()),
        }),
        Err(_) => Ok(LeituraLocal {
            tipo: "ilegivel",
            texto: None,
        }),
    }
}

pub(crate) fn iniciar(estado: &mut EstadoAdocao) {
    estado.ativa = true;
    estado.backups.clear();
    estado.criadas.clear();
}

fn garantir_ativa(estado: &mut EstadoAdocao) {
    if !estado.ativa {
        iniciar(estado);
    }
}

/// `put` fiel: guarda os bytes originais uma vez por loja e grava atômico.
pub(crate) fn gravar_loja(
    dir: &Path,
    estado: &mut EstadoAdocao,
    nome: &str,
    texto: &str,
) -> Result<(), String> {
    let caminho = caminho_loja(dir, nome)?;
    if texto.len() > MAX_LOJA_BYTES {
        return Err(format!(
            "casca_adocao_gravar_loja: recebido {} bytes em {nome:?}; esperado no máximo {MAX_LOJA_BYTES} bytes.",
            texto.len()
        ));
    }
    serde_json::from_str::<Value>(texto).map_err(|e| {
        format!(
            "casca_adocao_gravar_loja: recebido JSON inválido ({e}) em {nome:?}; esperado JSON válido."
        )
    })?;
    garantir_ativa(estado);
    if !estado.backups.iter().any(|(item, _)| item == nome) {
        let backup = match fs::symlink_metadata(&caminho) {
            Ok(meta) if meta.file_type().is_symlink() => {
                return Err(format!(
                    "casca_adocao_gravar_loja: recebido {nome:?} como link simbólico; esperado arquivo regular."
                ))
            }
            Ok(meta) if meta.is_file() => Some(fs::read(&caminho).map_err(|e| {
                format!("casca_adocao_gravar_loja: leitura de {nome:?} falhou: {e}.")
            })?),
            Ok(_) => {
                return Err(format!(
                    "casca_adocao_gravar_loja: recebido {nome:?} ocupado por algo que não é arquivo."
                ))
            }
            Err(e) if e.kind() == std::io::ErrorKind::NotFound => None,
            Err(e) => {
                return Err(format!(
                    "casca_adocao_gravar_loja: metadados de {nome:?} falharam: {e}."
                ))
            }
        };
        estado.backups.push((nome.to_string(), backup));
    }
    crate::config::gravar_atomico_privado(&caminho, texto.as_bytes())
}

/// Rollback fiel: devolve cada loja aos bytes de antes (ou remove se não
/// existia) e apaga só as conversas criadas nesta adoção. Falhas de cada
/// arquivo são engolidas como no `catch {}` da 1.5.3.
pub(crate) fn desfazer(dir: &Path, estado: &mut EstadoAdocao) {
    for (nome, backup) in &estado.backups {
        if let Ok(caminho) = caminho_loja(dir, nome) {
            match backup {
                None => {
                    let _ = fs::remove_file(&caminho);
                }
                Some(bytes) => {
                    let _ = fs::write(&caminho, bytes);
                }
            }
        }
    }
    for nome in &estado.criadas {
        let _ = crate::anexos_conversa::remover_conversa(dir, nome);
    }
    estado.ativa = false;
    estado.backups.clear();
    estado.criadas.clear();
}

pub(crate) fn confirmar(estado: &mut EstadoAdocao) {
    estado.ativa = false;
    estado.backups.clear();
    estado.criadas.clear();
}

/// Cria o descritor nativo da conversa em `<runtime>/conversations/` a partir
/// do JSON validado pelo JS; o nome do arquivo sai do próprio descritor
/// (`<engine>-<id>.json`), nunca da webview.
pub(crate) fn criar_conversa(
    dir: &Path,
    estado: &mut EstadoAdocao,
    texto: &str,
) -> Result<CaminhoCriado, String> {
    let valor: Value = serde_json::from_str(texto).map_err(|e| {
        format!("casca_adocao_criar_conversa: recebido JSON inválido ({e}); esperado descritor JSON válido.")
    })?;
    let obj = valor.as_object().ok_or_else(|| {
        "casca_adocao_criar_conversa: recebido descritor que não é objeto; esperado descritor JSON válido."
            .to_string()
    })?;
    let engine = obj.get("engine").and_then(Value::as_str).unwrap_or("");
    if engine != "claude" && engine != "opencode" {
        return Err(format!(
            "casca_adocao_criar_conversa: recebido engine {engine:?}; esperado \"claude\" ou \"opencode\"."
        ));
    }
    let id = obj.get("id").and_then(Value::as_str).unwrap_or("");
    if !crate::conversas::uuid_valido(id) {
        return Err(format!(
            "casca_adocao_criar_conversa: recebido id {id:?}; esperado uuid minúsculo."
        ));
    }
    let nome = format!("{engine}-{id}.json");
    let caminho = dir.join("conversations").join(&nome);
    if fs::symlink_metadata(&caminho).is_ok() {
        return Err(format!(
            "casca_adocao_criar_conversa: recebido {nome:?}; esperado arquivo livre (já existe)."
        ));
    }
    let caminho = crate::conversas::gravar_conversa(dir, &nome, texto)?;
    garantir_ativa(estado);
    estado.criadas.push(nome);
    Ok(CaminhoCriado {
        caminho: caminho.to_string_lossy().into_owned(),
    })
}

/// Lê uma loja do pacote importado em `<destino>/mesa/<nome>` (a partição do
/// import); ausente é `existe: false`, como o `existsSync` fiel.
pub(crate) fn ler_loja_pacote(destino: &str, nome: &str) -> Result<LeituraPacote, String> {
    if !nome_valido(nome) {
        return Err(format!(
            "casca_adocao_ler_loja_pacote: recebido nome {nome:?}; esperado um de {LOJAS:?}."
        ));
    }
    let base = crate::copia::caminho_absoluto_texto(destino, "destino do pacote")?;
    let origem = base.join("mesa").join(nome);
    match fs::metadata(&origem) {
        Err(_) => Ok(LeituraPacote {
            existe: false,
            texto: None,
        }),
        Ok(meta) => {
            if !meta.is_file() {
                return Err(format!(
                    "casca_adocao_ler_loja_pacote: recebido {nome:?}; esperado arquivo regular em mesa/."
                ));
            }
            let bytes = fs::read(&origem).map_err(|e| {
                format!("casca_adocao_ler_loja_pacote: leitura de {nome:?} falhou: {e}.")
            })?;
            Ok(LeituraPacote {
                existe: true,
                texto: Some(String::from_utf8_lossy(&bytes).into_owned()),
            })
        }
    }
}

fn normalizar_lexico(caminho: &Path) -> PathBuf {
    let mut saida = PathBuf::new();
    for componente in caminho.components() {
        match componente {
            Component::CurDir => {}
            Component::ParentDir => {
                saida.pop();
            }
            outro => saida.push(outro.as_os_str()),
        }
    }
    saida
}

fn absolutizar(caminho: &Path) -> PathBuf {
    if caminho.is_absolute() {
        caminho.to_path_buf()
    } else {
        std::env::current_dir()
            .unwrap_or_default()
            .join(caminho)
    }
}

/// `path.resolve` fiel: resolve relativo contra `base` (ou o cwd) e normaliza
/// `.`/`..` sem tocar no disco.
pub(crate) fn resolver_node(base: &str, rel: &str) -> PathBuf {
    let alvo = Path::new(rel);
    let base_abs = absolutizar(Path::new(base));
    let resolvido = if rel.is_empty() {
        base_abs
    } else if alvo.is_absolute() {
        alvo.to_path_buf()
    } else {
        base_abs.join(alvo)
    };
    normalizar_lexico(&resolvido)
}

pub(crate) fn resolver_caminho(base: &str, caminho: &str) -> String {
    resolver_node(base, caminho)
        .to_string_lossy()
        .into_owned()
}

/// `path.isAbsolute` fiel (no Windows, `\x`, `/x` e `C:\x` são absolutos;
/// `C:x` não, como no Node).
pub(crate) fn eh_absoluto_node(caminho: &str) -> bool {
    let bytes = caminho.as_bytes();
    if bytes.is_empty() {
        return false;
    }
    if bytes[0] == b'/' || bytes[0] == b'\\' {
        return true;
    }
    if cfg!(windows) {
        return bytes.len() > 2
            && bytes[0].is_ascii_alphabetic()
            && bytes[1] == b':'
            && (bytes[2] == b'/' || bytes[2] == b'\\');
    }
    false
}

/// `insideRoots` fiel: `path.resolve(file)` igual a uma raiz ou começando por
/// `raiz + path.sep` (as raízes também resolvidas).
pub(crate) fn dentro_raizes(caminho: &str, raizes: &[String]) -> bool {
    let valor = resolver_node("", caminho).to_string_lossy().into_owned();
    let sep = if cfg!(windows) { '\\' } else { '/' };
    raizes.iter().any(|raiz| {
        let base = resolver_node("", raiz).to_string_lossy().into_owned();
        valor == base || valor.starts_with(&format!("{base}{sep}"))
    })
}

/// `path.resolve(result.destination, entry.file)` dentro de
/// `path.resolve(result.conversationsDir) + path.sep`.
pub(crate) fn conversa_dentro(destino: &str, arquivo: &str) -> Result<bool, String> {
    let base = crate::copia::caminho_absoluto_texto(destino, "destino do pacote")?;
    let base_texto = base.to_string_lossy().into_owned();
    let fonte = resolver_node(&base_texto, arquivo);
    let conversas = resolver_node(&base_texto, "conversas");
    Ok(fonte != conversas && fonte.starts_with(&conversas))
}

pub(crate) fn ler_conversa_pacote(destino: &str, arquivo: &str) -> Result<String, String> {
    let base = crate::copia::caminho_absoluto_texto(destino, "destino do pacote")?;
    if !conversa_dentro(destino, arquivo)? {
        return Err(
            "casca_adocao_ler_conversa_pacote: conversa fora da pasta do pacote (conversas/)."
                .to_string(),
        );
    }
    let fonte = resolver_node(&base.to_string_lossy(), arquivo);
    let bytes = fs::read(&fonte).map_err(|e| {
        format!(
            "casca_adocao_ler_conversa_pacote: leitura de {:?} falhou: {e}.",
            fonte.display()
        )
    })?;
    Ok(String::from_utf8_lossy(&bytes).into_owned())
}

fn dir_casca() -> PathBuf {
    PathBuf::from(crate::dir_casca())
}

#[tauri::command]
pub fn casca_adocao_iniciar() -> Result<(), String> {
    let mut estado = trava()?;
    iniciar(&mut estado);
    Ok(())
}

#[tauri::command]
pub fn casca_adocao_ler_local(nome: String) -> Result<LeituraLocal, String> {
    ler_local(&dir_casca(), &nome)
}

#[tauri::command]
pub fn casca_adocao_gravar_loja(nome: String, texto: String) -> Result<(), String> {
    let mut estado = trava()?;
    gravar_loja(&dir_casca(), &mut estado, &nome, &texto)
}

#[tauri::command]
pub fn casca_adocao_confirmar() -> Result<(), String> {
    let mut estado = trava()?;
    confirmar(&mut estado);
    Ok(())
}

#[tauri::command]
pub fn casca_adocao_desfazer() -> Result<(), String> {
    let mut estado = trava()?;
    desfazer(&dir_casca(), &mut estado);
    Ok(())
}

#[tauri::command]
pub fn casca_adocao_ler_loja_pacote(destino: String, nome: String) -> Result<LeituraPacote, String> {
    ler_loja_pacote(&destino, &nome)
}

#[tauri::command]
pub fn casca_adocao_conversa_dentro(destino: String, arquivo: String) -> Result<bool, String> {
    conversa_dentro(&destino, &arquivo)
}

#[tauri::command]
pub fn casca_adocao_ler_conversa_pacote(destino: String, arquivo: String) -> Result<String, String> {
    ler_conversa_pacote(&destino, &arquivo)
}

#[tauri::command]
pub fn casca_adocao_criar_conversa(texto: String) -> Result<CaminhoCriado, String> {
    let mut estado = trava()?;
    criar_conversa(&dir_casca(), &mut estado, &texto)
}

#[tauri::command]
pub fn casca_adocao_resolver_caminho(base: String, caminho: String) -> Result<String, String> {
    Ok(resolver_caminho(&base, &caminho))
}

#[tauri::command]
pub fn casca_adocao_eh_absoluto(caminho: String) -> bool {
    eh_absoluto_node(&caminho)
}

#[tauri::command]
pub fn casca_adocao_dentro_raizes(caminho: String, raizes: Vec<String>) -> bool {
    dentro_raizes(&caminho, &raizes)
}

#[cfg(test)]
#[path = "adocao_testes.rs"]
mod testes_adocao;
