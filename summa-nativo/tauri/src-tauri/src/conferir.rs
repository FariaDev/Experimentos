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
/* Divergência deliberada do catálogo fiel (achado Rust A1): o texto fiel
   promete Windows, mas o porte ainda não captura no Windows — a mensagem
   não pode prometer a plataforma em que ela mesma aparece. */
pub const ERRO_PLATAFORMA: &str = "Conferir está disponível no macOS.";
pub const ERRO_JANELA_SUMIU: &str = "Essa janela não está mais aberta. Atualize a lista e escolha de novo.";
/// Adendo B5#7: os mesmos textos no catálogo EN fiel (`en.json`,
/// `err.capture.*`/`err.conferir.*`) — com a interface em inglês, o erro
/// do Conferir sai em inglês, como na 1.5.3.
pub const ERRO_PERMISSAO_EN: &str = "Allow Screen Recording for Summa in System Settings > Privacy & Security > Screen Recording. Then reopen the app.";
pub const ERRO_NAO_PNG_EN: &str = "The capture did not produce a valid PNG image.";
pub const ERRO_LISTA_EN: &str = "Could not list the open windows.";
pub const ERRO_PLATAFORMA_EN: &str = "Check is available on macOS.";
pub const ERRO_JANELA_SUMIU_EN: &str = "That window is no longer open. Refresh the list and pick again.";
pub const ACELERADOR_GLOBAL: &str = "CommandOrControl+Shift+C";

/// Os textos de erro do Conferir no idioma da interface guardada
/// (`uiLanguage` do estado isolado; `en` escolhe o catálogo EN, o resto
/// fica no PT da 1.5.3 — a mesma regra do `idioma_salvo_do_estado`).
#[derive(Debug, Clone, Copy, PartialEq)]
pub struct TextosConferir {
    pub permissao: &'static str,
    pub nao_png: &'static str,
    pub lista: &'static str,
    pub plataforma: &'static str,
    pub janela_sumiu: &'static str,
}

impl TextosConferir {
    pub fn do_idioma(idioma: Option<&str>) -> Self {
        if idioma == Some("en") {
            TextosConferir {
                permissao: ERRO_PERMISSAO_EN,
                nao_png: ERRO_NAO_PNG_EN,
                lista: ERRO_LISTA_EN,
                plataforma: ERRO_PLATAFORMA_EN,
                janela_sumiu: ERRO_JANELA_SUMIU_EN,
            }
        } else {
            TextosConferir {
                permissao: ERRO_PERMISSAO,
                nao_png: ERRO_NAO_PNG,
                lista: ERRO_LISTA,
                plataforma: ERRO_PLATAFORMA,
                janela_sumiu: ERRO_JANELA_SUMIU,
            }
        }
    }
}

/// Os textos no idioma guardado no estado isolado (lido na hora: a
/// troca de idioma na casca vale já para a próxima captura).
pub fn textos_salvos() -> TextosConferir {
    /* P2-6: o idioma resolvido (salvo > sistema), como o `ui()` do host
       fiel — antes só o salvo, e o virgem em sistema `en` lia os erros
       do Conferir em PT. */
    TextosConferir::do_idioma(Some(crate::idioma_resolvido_do_processo()))
}

/// A captura de janela existe nesta plataforma. No macOS o porte tem o
/// mundo próprio abaixo (ScreenCaptureKit). No Windows AINDA NÃO há
/// captura (falta o helper GDI como o `capture-win.cjs` fiel — lacuna
/// registrada no item [~] Conferir da PARIDADE, fatia futura): até lá a
/// disponibilidade é só macOS, para menu e atalho global sumirem juntos
/// em vez de habilitarem um caminho que sempre erra (achado Rust A1;
/// na fiel disponibilidade e captura andam juntas, `boot-host.mts:238`).
pub fn capturar_disponivel() -> bool {
    cfg!(target_os = "macos")
}

/// O registro do atalho global só vale com os três simultâneos: a chave
/// ligada pelo usuário, a captura disponível e a flag `desk.conferir`
/// ligada (o interruptor único do `desk-menu.cjs:75-78` fiel).
pub fn deve_registrar_global(enabled: bool, disponivel: bool, desk_conferir: bool) -> bool {
    enabled && disponivel && desk_conferir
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
pub fn validar_png(bytes: &[u8], nao_png: &str) -> Result<(), String> {
    const ASSINATURA: [u8; 4] = [0x89, b'P', b'N', b'G'];
    if bytes.len() < 100 || bytes[..4] != ASSINATURA {
        return Err(format!(
            "casca_capturar_janela: recebido PNG de {} bytes sem a assinatura PNG; \
             esperado PNG válido com 100+ bytes ({nao_png})",
            bytes.len()
        ));
    }
    Ok(())
}

/// Lista as janelas visíveis (camada 0), pedindo Gravação de Tela antes —
/// o `listWindowsMac` fiel, com o pedido feito pelo processo do app.
#[tauri::command]
pub fn casca_capturar_listar() -> Result<ListaMundo, String> {
    let textos = textos_salvos();
    #[cfg(target_os = "macos")]
    {
        mundo::listar(&textos)
    }
    #[cfg(not(target_os = "macos"))]
    {
        Err(textos.plataforma.to_string())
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
        let textos = textos_salvos();
        let escala = escala_da_janela(&app);
        let bytes = tauri::async_runtime::spawn_blocking(move || mundo::capturar(id, escala, textos))
        .await
        .map_err(|erro| format!("casca_capturar_janela: a captura foi cancelada: {erro}"))??;
        validar_png(&bytes, textos.nao_png)?;
        Ok(format!(
            "data:image/png;base64,{}",
            crate::base64_codificar(&bytes)
        ))
    }
    #[cfg(not(target_os = "macos"))]
    {
        let _ = (app, id);
        Err(textos_salvos().plataforma.to_string())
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

    /// Trava o interno sem derrubar quem chama (S2): se um panic anterior
    /// envenenou o mutex, recupera o interior em vez de `expect` — o mesmo
    /// espírito de `desklog.rs`/`pending.rs` (`unwrap_or_else(into_inner)`),
    /// porque estas funções devolvem `StatusGlobal`, não `Result` como o
    /// `mesa.rs` que nomeia a trava envenenada. Um atalho quebrado não pode
    /// matar a thread do Carbon nem a do comando.
    fn travar(&self) -> std::sync::MutexGuard<'_, InternoGlobal> {
        self.0.lock().unwrap_or_else(|erro| erro.into_inner())
    }

    /// Aplica `enabled` como o `apply` fiel: sem captura, com a flag
    /// `desk.conferir` desligada ou desligado, solta o registro; com os
    /// três ligados, registra uma vez (Carbon no macOS, plugin no Windows).
    pub fn aplicar(
        &self,
        app: &tauri::AppHandle,
        enabled: bool,
        desk_conferir: bool,
    ) -> StatusGlobal {
        let mut interno = self.travar();
        interno.enabled = enabled;
        let deve = deve_registrar_global(enabled, capturar_disponivel(), desk_conferir);
        #[cfg(target_os = "macos")]
        {
            if !deve {
                let _ = mundo::soltar_atalho(&mut interno);
            } else if !interno.registered {
                interno.registered = mundo::registrar_atalho(app, &mut interno);
            }
        }
        #[cfg(target_os = "windows")]
        {
            if !deve {
                let _ = atalho_win::soltar_atalho(app, &mut interno);
            } else if !interno.registered {
                interno.registered = atalho_win::registrar_atalho(app);
            }
        }
        #[cfg(not(any(target_os = "macos", target_os = "windows")))]
        let _ = app;
        Self::montar_status(&interno)
    }

    /// O `current` do host fiel (`conferir-global-get`).
    pub fn status(&self) -> StatusGlobal {
        let interno = self.travar();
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
    desk_conferir: bool,
) -> StatusGlobal {
    estado.aplicar(&app, enabled, desk_conferir)
}

/// O handle que o tratador Carbon do atalho usa para acordar o renderer:
/// o fiel mandava `menu-check` e mostrava a janela; aqui o evento Tauri
/// `casca-menu-check` faz o mesmo pelo shim.
#[cfg(target_os = "macos")]
static APP_DO_ATALHO: OnceLock<tauri::AppHandle> = OnceLock::new();

/// Acorda o renderer quando o ⌘⇧C global dispara: o evento vai SÓ à
/// janela principal (`main.cjs:403` fiel) — a lateral solta carrega a
/// mesma casca e escuta o mesmo canal, então broadcast a rodaria duas
/// vezes. Depois mostra/foca a principal, como o `onTrigger` fiel.
#[cfg(any(target_os = "macos", target_os = "windows", test))]
fn disparar_se_ligado(app: &tauri::AppHandle) {
    use tauri::{Emitter, Manager};
    let Some(estado) = app.try_state::<EstadoConferirGlobal>() else { return };
    let interno = estado.travar();
    if !(interno.enabled && interno.registered) {
        return;
    }
    drop(interno);
    let _ = app.emit_to("principal", "casca-menu-check", ());
    if let Some(janela) = app.get_webview_window("principal") {
        let _ = janela.unminimize();
        let _ = janela.show();
        let _ = janela.set_focus();
    }
}

#[cfg(target_os = "macos")]
fn disparar_atalho_global() {
    let Some(app) = APP_DO_ATALHO.get() else { return };
    disparar_se_ligado(app);
}

#[cfg(target_os = "macos")]
pub(crate) mod mundo;
#[cfg(any(target_os = "windows", test))]
#[allow(dead_code)]
pub(crate) mod atalho_win;
#[cfg(test)]
mod test_conferir {
    use super::{
        capturar_disponivel, deve_registrar_global, validar_png, EstadoConferirGlobal, ERRO_PLATAFORMA_EN,
        StatusGlobal, TextosConferir, ACELERADOR_GLOBAL, ERRO_NAO_PNG, ERRO_NAO_PNG_EN,
        ERRO_PERMISSAO_EN,
    };

    /// A disponibilidade só vale onde há captura de verdade (achado
    /// Rust A1): hoje só macOS. No Windows o item de menu nasce
    /// desabilitado e o global não registra até a fatia capturar-Windows.
    #[test]
    fn disponivel_so_no_macos() {
        assert_eq!(capturar_disponivel(), cfg!(target_os = "macos"));
    }

    /// P1-1: o global só registra com chave ligada, captura e flag
    /// `desk.conferir` — qualquer um dos três desligado solta o registro.
    #[test]
    fn global_registra_so_com_os_tres_ligados() {
        assert!(deve_registrar_global(true, true, true));
        assert!(!deve_registrar_global(false, true, true));
        assert!(!deve_registrar_global(true, false, true));
        assert!(!deve_registrar_global(true, true, false));
        assert!(!deve_registrar_global(false, false, false));
    }

    /// P0-1: a combinação do Windows é Ctrl+Shift+C, estável entre chamadas.
    #[cfg(any(target_os = "windows", test))]
    #[test]
    fn atalho_windows_eh_ctrl_shift_c() {
        use super::atalho_win::atalho;
        use tauri_plugin_global_shortcut::{Code, Modifiers, Shortcut};
        assert_eq!(atalho(), atalho());
        assert_ne!(atalho(), Shortcut::new(Some(Modifiers::CONTROL), Code::KeyC));
        assert_ne!(atalho(), Shortcut::new(Some(Modifiers::SHIFT), Code::KeyC));
    }

    #[test]
    fn validar_png_exige_assinatura_e_tamanho_minimo() {
        let mut bom = vec![0u8; 120];
        bom[..4].copy_from_slice(&[0x89, b'P', b'N', b'G']);
        assert!(validar_png(&bom, ERRO_NAO_PNG).is_ok());
        let curto = bom[..40].to_vec();
        assert!(validar_png(&curto, ERRO_NAO_PNG).is_err());
        let mut sem_assinatura = vec![0u8; 120];
        sem_assinatura[0] = 0x89;
        assert!(validar_png(&sem_assinatura, ERRO_NAO_PNG).is_err());
        assert!(validar_png(&[], ERRO_NAO_PNG).is_err());
        /* B5#7: o erro carrega o texto do idioma pedido. */
        let erro_en = validar_png(&[], ERRO_NAO_PNG_EN).unwrap_err();
        assert!(erro_en.contains(ERRO_NAO_PNG_EN), "{erro_en}");
    }

    #[test]
    fn textos_do_conferir_seguem_o_idioma_guardado() {
        let en = TextosConferir::do_idioma(Some("en"));
        assert_eq!(en.permissao, ERRO_PERMISSAO_EN);
        assert_eq!(en.nao_png, ERRO_NAO_PNG_EN);
        assert!(en.janela_sumiu.contains("no longer open"), "{}", en.janela_sumiu);
        /* A1: o texto não promete Windows enquanto o porte não captura lá. */
        assert_eq!(en.plataforma, ERRO_PLATAFORMA_EN);
        assert!(!en.plataforma.contains("Windows"), "{}", en.plataforma);
        let pt = TextosConferir::do_idioma(Some("pt-BR"));
        assert!(pt.permissao.contains("Gravação de Tela"), "{}", pt.permissao);
        assert_eq!(TextosConferir::do_idioma(None), pt);
        assert_eq!(TextosConferir::do_idioma(Some("es")), pt);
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

    /// S2: trava envenenada (panic segurando o mutex) não vira panic de
    /// novo — `status` lê e `travar` recupera o interior para escrita.
    /// (`aplicar`/`disparar_atalho_global` usam o mesmo `travar`; sem um
    /// `AppHandle` real aqui, a prova é a recuperação compartilhada.)
    #[test]
    fn trava_envenenada_recupera_sem_panic() {
        use std::sync::Arc;
        let estado = Arc::new(EstadoConferirGlobal::novo());
        let venenoso = Arc::clone(&estado);
        let resultado = std::thread::spawn(move || {
            let _guard = venenoso.0.lock().unwrap();
            panic!("envenena de mentira (S2)");
        })
        .join();
        assert!(resultado.is_err());
        let status = estado.status();
        assert!(!status.enabled);
        assert!(!status.registered);
        estado.travar().enabled = true;
        assert!(estado.status().enabled);
    }
}

