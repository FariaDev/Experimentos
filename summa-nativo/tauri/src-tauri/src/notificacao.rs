//! Notificação do SO (B.9), porte do `desk-notify-host.cjs` fiel: título
//! "Summa", corpo de até 200 caracteres numa linha, silenciosa, e só com a
//! janela fora de foco. No macOS sai pelo `UNUserNotificationCenter` (a
//! crate `objc2-user-notifications`, já no grafo via wry) e o clique nela
//! foca a janela (delegate `didReceive`, B.10 — o `on('click')` fiel).
//! Fora do macOS (B.11, B9#5) sai pelo `tauri-plugin-notification`
//! (toast no Windows, notify-send/dbus no Linux) e o clique no corpo
//! (`tap`) foca a janela pelo `on_action` do plugin — o mesmo `click`
//! fiel (`desk-notify-host.cjs:45`).

#[cfg(target_os = "linux")]
use gtk::prelude::GtkWindowExt;
use tauri::Manager;

/// O corpo como o host fiel o aceita: uma linha, até 200 caracteres, não
/// vazio. Erro diz o recebido e o esperado.
pub fn corpo_valido(bruto: &str) -> Result<String, String> {
    let corpo: String = bruto.split_whitespace().collect::<Vec<_>>().join(" ");
    let cortado: String = corpo.chars().take(200).collect();
    if cortado.is_empty() {
        return Err(format!(
            "notify: recebido corpo {bruto:?}; esperado string não vazia (1..200 caracteres numa linha)."
        ));
    }
    Ok(cortado)
}

/// Mostra a notificação quando a janela está fora de foco (a regra fiel).
/// Devolve `true` quando foi entregue ao centro de notificações. A costura
/// `SUMMA_NATIVO_NOTIFICAR_FORCAR=1` ignora o foco (só nas provas).
pub fn mostrar(app: &tauri::AppHandle, bruto: &str) -> Result<bool, String> {
    let corpo = corpo_valido(bruto)?;
    let janela = app
        .get_webview_window("principal")
        .ok_or_else(|| "notify: nenhuma janela principal; esperado a janela aberta.".to_string())?;
    let forcar = std::env::var("SUMMA_NATIVO_NOTIFICAR_FORCAR").as_deref() == Ok("1");
    if !forcar && janela_em_foco(&janela) {
        eprintln!("[casca-notify] suprimida: janela em foco");
        return Ok(false);
    }
    entregar(app, &corpo)
}

/// No Windows o `is_focused` do Tao (via `GetActiveWindow`) dá falso com a
/// Summa em primeiro plano e o foco no WebView2: lá vale `GetForegroundWindow`.
#[cfg(target_os = "windows")]
fn janela_em_foco(janela: &tauri::WebviewWindow) -> bool {
    janela.hwnd().is_ok_and(em_primeiro_plano)
}

#[cfg(target_os = "windows")]
fn em_primeiro_plano(hwnd: windows::Win32::Foundation::HWND) -> bool {
    hwnd == unsafe { windows::Win32::UI::WindowsAndMessaging::GetForegroundWindow() }
}

#[cfg(not(target_os = "windows"))]
fn janela_em_foco(janela: &tauri::WebviewWindow) -> bool {
    janela.is_focused().unwrap_or(false)
}

/// A via de entrega desta plataforma: a própria no macOS, o plugin
/// nas outras (B.11, B9#5). Só lida pelo teste nesta plataforma.
#[allow(dead_code)]
pub fn via_plugin() -> bool {
    !cfg!(target_os = "macos")
}

#[cfg(target_os = "macos")]
fn entregar(_app: &tauri::AppHandle, corpo: &str) -> Result<bool, String> {
    use objc2_foundation::NSString;
    use objc2_user_notifications::{
        UNAuthorizationOptions, UNMutableNotificationContent, UNNotificationRequest, UNTimeIntervalNotificationTrigger,
        UNUserNotificationCenter,
    };

    let centro = UNUserNotificationCenter::currentNotificationCenter();
    let conclusao = block2::RcBlock::new(
        |concedida: objc2::runtime::Bool, erro: *mut objc2_foundation::NSError| {
            if !concedida.as_bool() || !erro.is_null() {
                eprintln!("[casca-notify] autorização não concedida pelo sistema");
            }
        },
    );
    centro.requestAuthorizationWithOptions_completionHandler(UNAuthorizationOptions::Alert, &conclusao);

    let conteudo = UNMutableNotificationContent::new();
    conteudo.setTitle(&NSString::from_str("Summa"));
    conteudo.setBody(&NSString::from_str(corpo));
    // Silenciosa, como o `silent: true` fiel: sem som atribuído.

    let disparador = UNTimeIntervalNotificationTrigger::triggerWithTimeInterval_repeats(0.5, false);
    let pedido = UNNotificationRequest::requestWithIdentifier_content_trigger(
        &NSString::from_str("summa-notify"),
        &conteudo,
        Some(&disparador),
    );
    let conclusao_add =
        block2::RcBlock::new(|erro: *mut objc2_foundation::NSError| {
            if erro.is_null() {
                eprintln!("[casca-notify] entregue ao centro de notificações");
            } else {
                eprintln!("[casca-notify] entrega recusada pelo sistema");
            }
        });
    centro.addNotificationRequest_withCompletionHandler(&pedido, Some(&conclusao_add));
    Ok(true)
}

/// Entrega pelo plugin de notificação (Windows/Linux): título
/// "Summa" e o corpo já normalizado, sem som atribuído (o
/// `silent: true` fiel é o padrão do toast/notify-send sem som).
/// Compila em todas as plataformas para o `cargo test` do macOS
/// conferir a chamada; só é chamado fora do macOS. Recusa do centro
/// de notificações vira `false` logado, como o `catch` fiel que
/// devolvia `false` (`desk-notify-host.cjs:48`) — nunca erro ao
/// renderer por uma entrega que o SO não aceitou.
#[allow(dead_code)]
fn entregar_plugin(app: &tauri::AppHandle, corpo: &str) -> Result<bool, String> {
    use tauri_plugin_notification::NotificationExt;
    match app.notification().builder().title("Summa").body(corpo).show() {
        Ok(()) => {
            eprintln!("[casca-notify] entregue ao centro de notificações (plugin)");
            Ok(true)
        }
        Err(erro) => {
            eprintln!("[casca-notify] entrega recusada pelo plugin: {erro}");
            Ok(false)
        }
    }
}

#[cfg(not(target_os = "macos"))]
fn entregar(app: &tauri::AppHandle, corpo: &str) -> Result<bool, String> {
    entregar_plugin(app, corpo)
}

/// O clique na notificação foca a janela (o foco que o `Notification`
/// fiel fazia no `click`). Fica no `OnceLock` porque o delegate do centro
/// de notificações chama de volta sem acesso ao `AppHandle`.
static APP_NOTIFICACAO: std::sync::OnceLock<tauri::AppHandle> = std::sync::OnceLock::new();

fn focar_janela_principal() {
    let Some(app) = APP_NOTIFICACAO.get() else { return };
    let Some(janela) = app.get_webview_window("principal") else { return };
    eprintln!("[casca-notify] clique na notificação; focando a janela");

    #[cfg(target_os = "linux")]
    {
        // O Tao ignora set_focus enquanto o GTK ainda informa "minimizada".
        let janela_gtk = janela.clone();
        let resultado = janela.run_on_main_thread(move || match janela_gtk.gtk_window() {
            Ok(gtk) => gtk.present(),
            Err(erro) => eprintln!("[casca-notify] janela GTK indisponível: {erro}"),
        });
        if let Err(erro) = resultado {
            eprintln!("[casca-notify] foco não agendado: {erro}");
        }
    }
    #[cfg(not(target_os = "linux"))]
    {
        let _ = janela.unminimize();
        let _ = janela.show();
        let _ = janela.set_focus();
    }
}

#[cfg(target_os = "macos")]
mod foco {
    use objc2::runtime::NSObject;
    use objc2::define_class;
    use objc2_user_notifications::{
        UNNotificationResponse, UNUserNotificationCenter, UNUserNotificationCenterDelegate,
    };

    define_class!(
        #[unsafe(super(NSObject))]
        pub(super) struct DelegateFoco;

        impl DelegateFoco {
            #[unsafe(method(userNotificationCenter:didReceiveNotificationResponse:withCompletionHandler:))]
            fn did_receive(
                &self,
                _centro: &UNUserNotificationCenter,
                _resposta: &UNNotificationResponse,
                conclusao: &block2::DynBlock<dyn Fn()>,
            ) {
                super::focar_janela_principal();
                conclusao.call(());
            }
        }
    );

    // O método do protocolo mora na classe (dispatch ObjC por seletor); o
    // trait gerado só pede a marca de conformidade (e o `NSObjectProtocol`).
    unsafe impl objc2::runtime::NSObjectProtocol for DelegateFoco {}
    unsafe impl UNUserNotificationCenterDelegate for DelegateFoco {}
}

/// Instala o clique-para-focar no boot da casca. No macOS é o
/// delegate do `UNUserNotificationCenter` (o centro guarda o delegate
/// fraco, então o `Retained` vaza de propósito: vive o processo
/// todo). Fora do macOS é o handler `on_action` do plugin: o clique
/// no corpo (`tap`) foca a janela; registrar o handler é também o
/// que faz o plugin esperar a resposta no Windows/Linux. A sonda de
/// prova `SUMMA_NATIVO_NOTIFICAR_PROVA` agenda uma entrega real pelo
/// `mostrar` (com `SUMMA_NATIVO_NOTIFICAR_FORCAR=1` ela ignora o
/// foco) — costura dos harnesses de foto do banner, como a do FORCAR.
pub fn instalar_foco(app: &tauri::AppHandle) {
    let _ = APP_NOTIFICACAO.set(app.clone());
    #[cfg(target_os = "macos")]
    {
        use objc2::AnyThread;
        use objc2::runtime::ProtocolObject;
        use objc2_user_notifications::UNUserNotificationCenter;
        let centro = UNUserNotificationCenter::currentNotificationCenter();
        let desenhado: objc2::rc::Retained<foco::DelegateFoco> =
            unsafe { objc2::msg_send![foco::DelegateFoco::alloc(), init] };
        centro.setDelegate(Some(ProtocolObject::from_ref(&*desenhado)));
        std::mem::forget(desenhado);
        eprintln!("[casca-notify] delegate de clique instalado");
    }
    #[cfg(not(target_os = "macos"))]
    {
        use tauri::Manager;
        match app.try_state::<tauri_plugin_notification::Notification<tauri::Wry>>() {
            Some(notificacao) => {
                let _ = notificacao.on_action(|feita| {
                    if feita.action_id() == "tap" {
                        focar_janela_principal();
                    }
                });
                eprintln!("[casca-notify] handler de clique do plugin instalado");
            }
            None => eprintln!("[casca-notify] plugin de notificação ausente; clique sem handler"),
        }
    }
    if let Ok(corpo) = std::env::var("SUMMA_NATIVO_NOTIFICAR_PROVA") {
        if !corpo.trim().is_empty() {
            let app_prova = app.clone();
            std::thread::spawn(move || {
                std::thread::sleep(std::time::Duration::from_millis(2500));
                eprintln!("[casca-notify] prova agendada disparando");
                match mostrar(&app_prova, &corpo) {
                    Ok(mostrou) => eprintln!("[casca-notify] prova entregou={mostrou}"),
                    Err(erro) => eprintln!("[casca-notify] prova recusada: {erro}"),
                }
            });
            eprintln!("[casca-notify] prova agendada para daqui a 2,5 s");
        }
    }
}

/// O `notify` do shim: devolve se mostrou (a regra fiel devolve boolean).
#[tauri::command]
pub fn casca_notificar(app: tauri::AppHandle, body: String) -> Result<bool, String> {
    let mostrou = mostrar(&app, &body)?;
    eprintln!("[casca-notify] body={body:?} mostrou={mostrou}");
    Ok(mostrou)
}

#[cfg(test)]
mod testes_notificacao {
    use super::*;

    #[test]
    fn corpo_colapsa_espacos_e_corta_em_200() {
        assert_eq!(corpo_valido("  oi\n\t mundo  ").unwrap(), "oi mundo");
        let longo = "a".repeat(300);
        assert_eq!(corpo_valido(&longo).unwrap().len(), 200);
    }

    #[test]
    fn via_de_entrega_eh_a_do_so() {
        // macOS: UNUserNotificationCenter próprio; resto: plugin.
        assert_eq!(via_plugin(), !cfg!(target_os = "macos"));
    }

    #[cfg(target_os = "windows")]
    #[test]
    fn foco_no_windows_eh_o_primeiro_plano() {
        use windows::core::w;
        use windows::Win32::UI::WindowsAndMessaging::{
            CreateWindowExW, DestroyWindow, GetForegroundWindow, WINDOW_EX_STYLE, WS_OVERLAPPEDWINDOW,
        };
        let frente = unsafe { GetForegroundWindow() };
        if !frente.is_invalid() {
            assert!(em_primeiro_plano(frente));
        }
        let oculta = unsafe {
            CreateWindowExW(
                WINDOW_EX_STYLE(0),
                w!("STATIC"),
                w!("prova-foco"),
                WS_OVERLAPPEDWINDOW,
                0,
                0,
                10,
                10,
                None,
                None,
                None,
                None,
            )
        }
        .expect("janela de teste");
        assert!(!em_primeiro_plano(oculta));
        unsafe { DestroyWindow(oculta) }.expect("destruir janela de teste");
    }

    #[test]
    fn corpo_vazio_ou_so_espacos_eh_erro_com_o_recebido() {
        let erro = corpo_valido("   ").unwrap_err();
        assert!(erro.contains("notify") && erro.contains("esperado"), "erro: {erro}");
        assert!(corpo_valido("").is_err());
    }
}
