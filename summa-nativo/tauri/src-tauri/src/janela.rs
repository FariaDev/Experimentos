//! Gestos de janela do shim B.6: título sincronizado com a matéria (o
//! `document.title` do renderer não vira título nativo no WKWebView como
//! virava no Electron), zoom da acessibilidade, selo do Dock, abertura de
//! link externo validado e o diálogo nativo de arquivo do "Abrir PDF…"
//! (plugin de diálogo do Tauri, fechando a DECISÃO B.2 nº 1).

use serde::Serialize;
use std::path::Path;
use tauri::{AppHandle, Manager};

/// Escalas que a acessibilidade aceita (`applyAccessibility` da 1.5.3:
/// 90/100/110/125/150%).
pub const ESCALAS: [f64; 5] = [0.9, 1.0, 1.1, 1.25, 1.5];

/// A janela da casca: a rotulada `principal` ou a primeira que existir.
fn janela_principal(app: &AppHandle) -> Result<tauri::WebviewWindow, String> {
    if let Some(janela) = app.get_webview_window("principal") {
        return Ok(janela);
    }
    app.webview_windows()
        .into_values()
        .next()
        .ok_or_else(|| "casca_janela: nenhuma janela aberta; esperado a janela principal.".to_string())
}

/// Título nativo da janela (o texto que o Dock e `Cmd+Tab` mostram).
#[tauri::command]
pub fn casca_titulo(app: AppHandle, titulo: String) -> Result<(), String> {
    let limpo = titulo.trim();
    if limpo.is_empty() || limpo.len() > 200 {
        return Err(format!(
            "casca_titulo: recebido título de {} caracteres; esperado texto de 1 a 200 caracteres.",
            limpo.len()
        ));
    }
    janela_principal(&app)?
        .set_title(limpo)
        .map_err(|e| format!("casca_titulo: recebido título {limpo:?}; esperado janela aceitando: {e}"))
}

/// Valida a escala pedida (uma das cinco da acessibilidade).
pub fn escala_valida(escala: f64) -> Result<f64, String> {
    if ESCALAS.iter().any(|e| (e - escala).abs() < f64::EPSILON) {
        Ok(escala)
    } else {
        Err(format!(
            "casca_zoom: recebido escala {escala}; esperado uma de {ESCALAS:?}."
        ))
    }
}

#[tauri::command]
pub fn casca_zoom(app: AppHandle, escala: f64) -> Result<f64, String> {
    let escala = escala_valida(escala)?;
    janela_principal(&app)?
        .set_zoom(escala)
        .map_err(|e| format!("casca_zoom: recebido escala {escala}; esperado webview aceitando: {e}"))?;
    Ok(escala)
}

#[tauri::command]
pub fn casca_badge(app: AppHandle, n: i64) -> Result<(), String> {
    if n < 0 {
        return Err(format!(
            "casca_badge: recebido contagem {n}; esperado inteiro maior ou igual a zero."
        ));
    }
    let contagem = if n == 0 { None } else { Some(n) };
    janela_principal(&app)?
        .set_badge_count(contagem)
        .map_err(|e| format!("casca_badge: recebido contagem {n}; esperado janela aceitando: {e}"))
}

/// Esquemas que o `openExternal` fiel aceita aqui: web e correio.
fn esquema_permitido(url: &str) -> bool {
    let minuscula = url.to_ascii_lowercase();
    minuscula.starts_with("https://") || minuscula.starts_with("http://") || minuscula.starts_with("mailto:")
}

#[tauri::command]
pub fn casca_abrir_externo(url: String) -> Result<(), String> {
    if url.len() > 2048 || !esquema_permitido(&url) {
        return Err(format!(
            "casca_abrir_externo: recebido url {url:?}; esperado url http(s) ou mailto de até 2048 caracteres."
        ));
    }
    std::process::Command::new("/usr/bin/open")
        .arg(&url)
        .spawn()
        .map_err(|e| format!("casca_abrir_externo: recebido url {url:?}; esperado `open` aceitando: {e}"))?;
    Ok(())
}

/// O resultado de um diálogo de arquivo: o caminho escolhido (ou `null` ao
/// cancelar) e se ele veio do painel nativo ou da costura de prova
/// (`SUMMA_NATIVO_CASCA_ESCOLHA`, o caminho configurado dos harnesses).
#[derive(Debug, Serialize)]
pub struct Escolha {
    pub caminho: Option<String>,
    pub nativo: bool,
}

/// Valida a costura de prova para o tipo pedido: mesmo arquivo que o
/// diálogo devolveria, sem abrir painel (só nos harnesses, por ambiente).
fn escolha_da_costura(tipo: &str) -> Option<Option<String>> {
    let bruto = std::env::var("SUMMA_NATIVO_CASCA_ESCOLHA")
        .ok()
        .filter(|v| !v.trim().is_empty())?;
    let caminho = Path::new(&bruto);
    let ext = caminho.extension().and_then(|x| x.to_str()).unwrap_or("");
    let valido = match tipo {
        "pdf" => caminho.is_file() && ext.eq_ignore_ascii_case("pdf"),
        "xopp" => caminho.is_file() && ext.eq_ignore_ascii_case("xopp"),
        "pasta" => caminho.is_dir(),
        "executavel" => caminho.is_file(),
        _ => false,
    };
    eprintln!("[casca-dialogo] tipo={tipo} via=costura caminho={bruto} valido={valido}");
    Some(if valido { Some(bruto) } else { None })
}

/// Abre o painel nativo do tipo pedido e devolve o caminho (ou `null`).
fn escolher_nativo(app: &AppHandle, tipo: &str, titulo: Option<&str>) -> Result<Option<String>, String> {
    use tauri_plugin_dialog::DialogExt;
    let dialogo = app.dialog().file();
    let dialogo = match titulo.filter(|t| !t.trim().is_empty()) {
        Some(t) => dialogo.set_title(t),
        None => dialogo,
    };
    let escolhido = match tipo {
        "pdf" => dialogo.add_filter("PDF", &["pdf"]).blocking_pick_file(),
        "xopp" => dialogo.add_filter("Xournal++", &["xopp"]).blocking_pick_file(),
        "pasta" => dialogo.blocking_pick_folder(),
        "executavel" => dialogo.blocking_pick_file(),
        _ => {
            return Err(format!(
                "casca_escolher: recebido tipo {tipo:?}; esperado \"pdf\", \"xopp\", \"pasta\" ou \"executavel\"."
            ))
        }
    };
    Ok(escolhido.map(|p| match p {
        tauri_plugin_dialog::FilePath::Path(caminho) => caminho.to_string_lossy().into_owned(),
        tauri_plugin_dialog::FilePath::Url(url) => url.to_string(),
    }))
}

#[tauri::command]
pub async fn casca_escolher(
    app: AppHandle,
    tipo: String,
    titulo: Option<String>,
) -> Result<Escolha, String> {
    if let Some(caminho) = escolha_da_costura(&tipo) {
        return Ok(Escolha { caminho, nativo: false });
    }
    let caminho = escolher_nativo(&app, &tipo, titulo.as_deref())?;
    eprintln!("[casca-dialogo] tipo={tipo} via=nativo caminho={}", caminho.as_deref().unwrap_or("<cancelado>"));
    Ok(Escolha { caminho, nativo: true })
}

/// Confirmação destrutiva nativa (o `confirmDestructive` do host fiel):
/// os dois botões do aviso do plugin de diálogo. A costura de prova
/// (`SUMMA_NATIVO_CASCA_CONFIRMAR=sim|nao`) responde sem painel, só nos
/// harnesses — o padrão sem a variável é sempre o painel de verdade.
#[tauri::command]
pub async fn casca_confirmar(
    app: AppHandle,
    titulo: String,
    mensagem: String,
    confirmar: String,
    cancelar: Option<String>,
) -> Result<bool, String> {
    if let Ok(resposta) = std::env::var("SUMMA_NATIVO_CASCA_CONFIRMAR") {
        let resposta = resposta.trim().to_ascii_lowercase();
        if resposta == "sim" || resposta == "nao" {
            eprintln!("[casca-confirmar] via=costura resposta={resposta}");
            return Ok(resposta == "sim");
        }
    }
    use tauri_plugin_dialog::{DialogExt, MessageDialogButtons, MessageDialogKind};
    let botoes = MessageDialogButtons::OkCancelCustom(confirmar, cancelar.unwrap_or_else(|| "Cancelar".to_string()));
    let clicado = app
        .dialog()
        .message(mensagem)
        .title(titulo)
        .kind(MessageDialogKind::Warning)
        .buttons(botoes)
        .blocking_show();
    eprintln!("[casca-confirmar] via=nativo confirmado={clicado}");
    Ok(clicado)
}

#[cfg(test)]
mod testes_janela {
    use super::*;

    #[test]
    fn escala_so_aceita_as_cinco_da_acessibilidade() {
        for escala in ESCALAS {
            assert_eq!(escala_valida(escala), Ok(escala));
        }
        assert!(escala_valida(1.2).unwrap_err().contains("1.2"));
        assert!(escala_valida(0.0).is_err());
    }

    #[test]
    fn externo_so_aceita_web_e_correio() {
        assert!(esquema_permitido("https://opencode.ai/auth"));
        assert!(esquema_permitido("mailto:a@b.c"));
        assert!(!esquema_permitido("file:///etc/passwd"));
        assert!(!esquema_permitido("javascript:alert(1)"));
    }
}
