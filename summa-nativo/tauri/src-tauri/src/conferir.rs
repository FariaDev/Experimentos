//! Conferir (B.5): o mundo da captura de janela no macOS, em Rust próprio.
//!
//! Espelha o host fiel (`desk/conferir-host.cjs` + `desk/capture-mac.cjs` +
//! `visual-check/windows.swift`): listar exige Gravação de Tela (pede e
//! relê), a lista traz só janelas da camada 0 com `id/app/title/bounds`, e
//! capturar devolve PNG validado como data URL. A diferença inevitável é o
//! mecanismo de pixels: o `CGWindowListCreateImage` que o `screencapture -l`
//! usava por baixo foi removido no macOS 15+, então a captura usa o
//! ScreenCaptureKit (`SCScreenshotManager`), que é o caminho suportado.
//! A decisão de qual janela (Bend `core/conferir.bend`) fica no shim JS,
//! como o host fiel fazia sobre o núcleo gerado.

use serde::Serialize;
use std::sync::{Mutex, OnceLock};
use tauri::State;

/// Textos do catálogo pt-BR da 1.5.3 (`desk/src/locales/pt-BR.json`), os
/// mesmos que o host fiel lançava — o toast do renderer mostra a mensagem.
pub const ERRO_PERMISSAO: &str = "Autorize Gravação de Tela para a Summa em Ajustes > Privacidade e Segurança > Gravação de Tela. Depois reabra o aplicativo.";
pub const ERRO_NAO_PNG: &str = "A captura não produziu uma imagem PNG válida.";
pub const ERRO_LISTA: &str = "Não foi possível listar as janelas abertas.";
pub const ERRO_PLATAFORMA: &str = "Conferir está disponível no macOS e no Windows.";
pub const ACELERADOR_GLOBAL: &str = "CommandOrControl+Shift+C";

/// A captura de janela existe nesta plataforma (macOS: mundo abaixo;
/// o helper `visual-check/windows` da 1.5.3 vira este comando Rust).
pub fn capturar_disponivel() -> bool {
    cfg!(target_os = "macos")
}

/// Limites de uma janela crua, com as chaves do helper fiel
/// (`Width`/`Height`/`X`/`Y` do `kCGWindowBounds`).
#[derive(Debug, Clone, Serialize)]
pub struct LimitesJanela {
    #[serde(rename = "X")]
    pub x: f64,
    #[serde(rename = "Y")]
    pub y: f64,
    #[serde(rename = "Width")]
    pub width: f64,
    #[serde(rename = "Height")]
    pub height: f64,
}

/// Uma janela aberta como o helper `visual-check/windows` devolvia.
#[derive(Debug, Clone, Serialize)]
pub struct JanelaBruta {
    pub id: u32,
    pub app: String,
    pub title: String,
    pub bounds: LimitesJanela,
}

/// Resposta do mundo de listagem, no formato do helper fiel:
/// `{permission, windows}` — o shim relê a permissão como o
/// `capture-mac.cjs` relia.
#[derive(Debug, Serialize)]
pub struct ListaMundo {
    pub permission: bool,
    pub windows: Vec<JanelaBruta>,
}

/// PNG de verdade: ao menos 100 bytes e a assinatura `\x89PNG` — a mesma
/// guarda que o host fiel aplicava ao arquivo do `screencapture`.
pub fn validar_png(bytes: &[u8]) -> Result<(), String> {
    const ASSINATURA: [u8; 4] = [0x89, b'P', b'N', b'G'];
    if bytes.len() < 100 || bytes[..4] != ASSINATURA {
        return Err(format!(
            "casca_capturar_janela: recebido PNG de {} bytes sem a assinatura PNG; \
             esperado PNG válido com 100+ bytes ({ERRO_NAO_PNG})",
            bytes.len()
        ));
    }
    Ok(())
}

/// Lista as janelas visíveis (camada 0), pedindo Gravação de Tela antes —
/// o `listWindowsMac` fiel, com o pedido feito pelo processo do app.
#[tauri::command]
pub fn casca_capturar_listar() -> Result<ListaMundo, String> {
    #[cfg(target_os = "macos")]
    {
        mundo::listar()
    }
    #[cfg(not(target_os = "macos"))]
    {
        Err(ERRO_PLATAFORMA.to_string())
    }
}

/// Captura UMA janela (`id` do sistema) e devolve a data URL PNG —
/// o `captureWindow` fiel, sem arquivo temporário de `screencapture`.
/// O erro carrega a mensagem do catálogo, que o renderer mostra em toast.
#[tauri::command]
pub async fn casca_capturar_janela(
    app: tauri::AppHandle,
    id: u32,
) -> Result<String, String> {
    #[cfg(target_os = "macos")]
    {
        let escala = escala_da_janela(&app);
        let bytes = tauri::async_runtime::spawn_blocking(move || mundo::capturar(id, escala))
            .await
            .map_err(|erro| format!("casca_capturar_janela: a captura foi cancelada: {erro}"))??;
        validar_png(&bytes)?;
        Ok(format!(
            "data:image/png;base64,{}",
            crate::base64_codificar(&bytes)
        ))
    }
    #[cfg(not(target_os = "macos"))]
    {
        let _ = (app, id);
        Err(ERRO_PLATAFORMA.to_string())
    }
}

/// Fator de escala da janela principal (Retina = 2.0), para dimensionar a
/// captura do ScreenCaptureKit em pixels, como o `screencapture -l` fazia.
#[cfg(target_os = "macos")]
fn escala_da_janela(app: &tauri::AppHandle) -> f64 {
    use tauri::Manager;
    app.get_webview_window("principal")
        .and_then(|janela| janela.scale_factor().ok())
        .filter(|escala| *escala > 0.0)
        .unwrap_or(2.0)
}

/// Estado do atalho global ⌘⇧C (`desk/conferir-global-shortcut.cjs`):
/// desligado por padrão, vale na hora, e o registro pode falhar quando
/// outro programa já tem a combinação (a chave fica ligada e o renderer
/// avisa com `registered: false`).
#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct StatusGlobal {
    pub enabled: bool,
    pub registered: bool,
    pub capture_available: bool,
    pub accelerator: String,
}

struct InternoGlobal {
    enabled: bool,
    registered: bool,
    ref_hotkey: usize,
    handler_instalado: bool,
}

pub struct EstadoConferirGlobal(pub Mutex<InternoGlobal>);

impl EstadoConferirGlobal {
    pub fn novo() -> Self {
        EstadoConferirGlobal(Mutex::new(InternoGlobal {
            enabled: false,
            registered: false,
            ref_hotkey: 0,
            handler_instalado: false,
        }))
    }

    fn montar_status(interno: &InternoGlobal) -> StatusGlobal {
        StatusGlobal {
            enabled: interno.enabled,
            registered: interno.registered,
            capture_available: capturar_disponivel(),
            accelerator: ACELERADOR_GLOBAL.to_string(),
        }
    }

    /// Aplica `enabled` como o `apply` fiel: sem captura ou desligado,
    /// solta o registro; ligado e disponível, registra uma vez.
    pub fn aplicar(&self, app: &tauri::AppHandle, enabled: bool) -> StatusGlobal {
        let mut interno = self.0.lock().expect("trava do atalho global íntegra");
        interno.enabled = enabled;
        #[cfg(target_os = "macos")]
        {
            if !enabled || !capturar_disponivel() {
                let _ = mundo::soltar_atalho(&mut interno);
            } else if !interno.registered {
                interno.registered = mundo::registrar_atalho(app, &mut interno);
            }
        }
        #[cfg(not(target_os = "macos"))]
        let _ = app;
        Self::montar_status(&interno)
    }

    /// O `current` do host fiel (`conferir-global-get`).
    pub fn status(&self) -> StatusGlobal {
        let interno = self.0.lock().expect("trava do atalho global íntegra");
        Self::montar_status(&interno)
    }
}

#[tauri::command]
pub fn casca_conferir_global_obter(estado: State<'_, EstadoConferirGlobal>) -> StatusGlobal {
    estado.status()
}

#[tauri::command]
pub fn casca_conferir_global_definir(
    app: tauri::AppHandle,
    estado: State<'_, EstadoConferirGlobal>,
    enabled: bool,
) -> StatusGlobal {
    estado.aplicar(&app, enabled)
}

/// O handle que o tratador Carbon do atalho usa para acordar o renderer:
/// o fiel mandava `menu-check` e mostrava a janela; aqui o evento Tauri
/// `casca-menu-check` faz o mesmo pelo shim.
#[cfg(target_os = "macos")]
static APP_DO_ATALHO: OnceLock<tauri::AppHandle> = OnceLock::new();

#[cfg(target_os = "macos")]
fn disparar_atalho_global() {
    use tauri::{Emitter, Manager};
    let Some(app) = APP_DO_ATALHO.get() else { return };
    let Some(estado) = app.try_state::<EstadoConferirGlobal>() else { return };
    let interno = estado.0.lock().expect("trava do atalho global íntegra");
    if !(interno.enabled && interno.registered) {
        return;
    }
    drop(interno);
    let _ = app.emit("casca-menu-check", ());
    if let Some(janela) = app.get_webview_window("principal") {
        let _ = janela.unminimize();
        let _ = janela.show();
        let _ = janela.set_focus();
    }
}

#[cfg(target_os = "macos")]
mod mundo;
#[cfg(test)]
mod test_conferir {
    use super::{validar_png, StatusGlobal, ACELERADOR_GLOBAL};

    #[test]
    fn validar_png_exige_assinatura_e_tamanho_minimo() {
        let mut bom = vec![0u8; 120];
        bom[..4].copy_from_slice(&[0x89, b'P', b'N', b'G']);
        assert!(validar_png(&bom).is_ok());
        let curto = bom[..40].to_vec();
        assert!(validar_png(&curto).is_err());
        let mut sem_assinatura = vec![0u8; 120];
        sem_assinatura[0] = 0x89;
        assert!(validar_png(&sem_assinatura).is_err());
        assert!(validar_png(&[]).is_err());
    }

    #[test]
    fn status_global_serializa_no_formato_do_host() {
        let status = StatusGlobal {
            enabled: true,
            registered: false,
            capture_available: true,
            accelerator: ACELERADOR_GLOBAL.to_string(),
        };
        let texto = serde_json::to_string(&status).unwrap();
        assert!(texto.contains("\"captureAvailable\":true"), "{texto}");
        assert!(texto.contains("\"accelerator\":\"CommandOrControl+Shift+C\""), "{texto}");
    }
}

