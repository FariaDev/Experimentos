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

/// No Windows o Tao exige foco na janela principal, que pode estar em
/// primeiro plano mesmo com o foco no WebView2.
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

/// AppUserModelID da fiel 1.5.3 (`WINDOWS_APP_ID` em
/// `windows-shortcut.cjs:9`), o mesmo do processo (`main.cjs:73`, chamada
/// na abertura em `main.cjs:172`): é a identidade que o Iniciar, a barra
/// de tarefas e as notificações associam à Summa.
pub const AUMID_FIEL: &str = "br.com.fariadev.mesa-de-estudos";

/// Campos do atalho do Iniciar tal como a fiel os compara
/// (`SHORTCUT_KEYS` em `windows-shortcut.cjs:12`, sem `args`: o porte
/// empacotado não tem caminho de app separado do exe).
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct DetalhesAtalho {
    pub alvo: std::path::PathBuf,
    pub pasta_trabalho: std::path::PathBuf,
    pub icone: std::path::PathBuf,
    pub indice_icone: i32,
    pub aumid: String,
    pub descricao: String,
}

/// `%APPDATA%\Microsoft\Windows\Start Menu\Programs\Summa.lnk`, o
/// `shortcutFile` fiel (`windows-shortcut.cjs:35`).
pub fn caminho_atalho_iniciar(appdata: &std::path::Path) -> std::path::PathBuf {
    appdata
        .join("Microsoft")
        .join("Windows")
        .join("Start Menu")
        .join("Programs")
        .join("Summa.lnk")
}

/// O atalho que abre este exe instalado: alvo e ícone do próprio exe,
/// pasta de trabalho a do exe, AUMID da fiel, descrição "Summa"
/// (o `shortcutDetails` fiel com `defaultApp=false`).
pub fn detalhes_esperados(exe: &std::path::Path) -> DetalhesAtalho {
    DetalhesAtalho {
        alvo: exe.to_path_buf(),
        pasta_trabalho: exe.parent().map(std::path::Path::to_path_buf).unwrap_or_default(),
        icone: exe.to_path_buf(),
        indice_icone: 0,
        aumid: AUMID_FIEL.to_string(),
        descricao: "Summa".to_string(),
    }
}

/// O atalho fiel só é reescrito quando algum campo muda
/// (`sameShortcut` em `windows-shortcut.cjs:40`).
pub fn mesmo_atalho(atual: &DetalhesAtalho, esperado: &DetalhesAtalho) -> bool {
    atual == esperado
}

/// Exe de desenvolvimento (`target/debug` ou `target/release`): o
/// atalho do Iniciar só faz sentido instalado — em dev ele poluiria o
/// Iniciar com o binário de teste (o plugin de notificação pula o
/// `app_id` no mesmo caso).
pub fn exe_em_desenvolvimento(exe: &std::path::Path) -> bool {
    let Some(pasta) = exe.parent() else { return false };
    let Some(nome) = pasta.file_name().and_then(|n| n.to_str()) else { return false };
    (nome == "debug" || nome == "release")
        && pasta.parent().and_then(|p| p.file_name()).and_then(|n| n.to_str()) == Some("target")
}

/// Garante o atalho do Iniciar com o AUMID da fiel na abertura —
/// equivalente ao `ensureStartMenuShortcut` fiel (`windows-shortcut.cjs:59`,
/// chamado em `main.cjs:172`): relê o atalho, reescreve só se algum
/// campo divergir, e qualquer falha vira log sem derrubar a abertura.
/// No-op fora do Windows. É o que faz o app instalado via MSI (cujo
/// instalador grava o bundle identifier no atalho) mostrar a mesma
/// identidade da fiel a partir do primeiro lançamento.
pub fn garantir_atalho_iniciar() {
    #[cfg(not(target_os = "windows"))]
    {
        // Sem atalho de Iniciar fora do Windows.
    }
    #[cfg(target_os = "windows")]
    garantir_atalho_iniciar_windows();
}

#[cfg(target_os = "windows")]
fn garantir_atalho_iniciar_windows() {
    let Ok(exe) = std::env::current_exe() else {
        eprintln!("[casca-notify] atalho Iniciar: exe atual indisponível; pulando");
        return;
    };
    if exe_em_desenvolvimento(&exe) {
        eprintln!("[casca-notify] atalho Iniciar: exe de desenvolvimento; pulando");
        return;
    }
    let Some(appdata) = std::env::var_os("APPDATA").filter(|v| !v.is_empty()) else {
        eprintln!("[casca-notify] atalho Iniciar: APPDATA ausente (esperado o caminho de %APPDATA%); pulando");
        return;
    };
    let esperado = detalhes_esperados(&exe);
    // O atalho do usuário (o da fiel) é garantido sempre; os comuns
    // existentes (o MSI grava em %ProgramData%\...\Programs\Summa\Summa.lnk)
    // são atualizados no lugar quando dá para gravar.
    let caminho_usuario = caminho_atalho_iniciar(std::path::Path::new(&appdata));
    garantir_um_atalho(&caminho_usuario, &esperado);
    let Some(programdata) = std::env::var_os("ProgramData").filter(|v| !v.is_empty()) else {
        return;
    };
    let raiz_comum = std::path::Path::new(&programdata)
        .join("Microsoft")
        .join("Windows")
        .join("Start Menu")
        .join("Programs");
    for caminho in achar_summa_lnk(&raiz_comum, 3) {
        if caminho != caminho_usuario {
            garantir_um_atalho(&caminho, &esperado);
        }
    }
}

/// Acha `Summa.lnk` sob `raiz` até `profundidade` níveis (o NSIS põe em
/// `Programs\Summa.lnk`; o MSI, em `Programs\Summa\Summa.lnk`).
pub fn achar_summa_lnk(raiz: &std::path::Path, profundidade: u32) -> Vec<std::path::PathBuf> {
    let mut achados = Vec::new();
    let Ok(entradas) = std::fs::read_dir(raiz) else { return achados };
    for entrada in entradas.flatten() {
        let caminho = entrada.path();
        if caminho.is_dir() {
            if profundidade > 0 {
                achados.extend(achar_summa_lnk(&caminho, profundidade - 1));
            }
        } else if caminho.file_name().is_some_and(|n| n == std::ffi::OsStr::new("Summa.lnk")) {
            achados.push(caminho);
        }
    }
    achados.sort();
    achados
}

#[cfg(target_os = "windows")]
fn garantir_um_atalho(caminho: &std::path::Path, esperado: &DetalhesAtalho) {
    if let Some(pai) = caminho.parent() {
        if let Err(erro) = std::fs::create_dir_all(pai) {
            eprintln!("[casca-notify] atalho Iniciar: pasta {} não criada: {erro}", pai.display());
            return;
        }
    }
    if let Some(atual) = ler_detalhes_atalho(caminho) {
        if mesmo_atalho(&atual, esperado) {
            eprintln!("[casca-notify] atalho Iniciar já confere: {}", caminho.display());
            return;
        }
    }
    match gravar_atalho(caminho, esperado) {
        Ok(()) => eprintln!("[casca-notify] atalho Iniciar garantido: {} AUMID={AUMID_FIEL}", caminho.display()),
        Err(erro) => eprintln!("[casca-notify] atalho Iniciar não atualizado: {}: {erro}", caminho.display()),
    }
}

#[cfg(target_os = "windows")]
fn texto_de_buffer(buffer: &[u16]) -> String {
    unsafe { windows::core::PWSTR(buffer.as_ptr() as *mut u16).to_string() }.unwrap_or_default()
}

#[cfg(target_os = "windows")]
fn wide_de(texto: &str) -> Vec<u16> {
    let mut wide: Vec<u16> = texto.encode_utf16().collect();
    wide.push(0);
    wide
}

/// `System.AppUserModel.ID` montada à mão (a constante pronta vive em
/// `Win32::Storage::EnhancedStorage`, fora das features do porte).
#[cfg(target_os = "windows")]
fn chave_aumid() -> windows::Win32::Foundation::PROPERTYKEY {
    windows::Win32::Foundation::PROPERTYKEY {
        fmtid: windows::core::GUID::from_u128(0x9f4c2855_9f79_4b39_a8d0_e1d42de1d5f3),
        pid: 5,
    }
}

#[cfg(target_os = "windows")]
fn ler_detalhes_atalho(caminho: &std::path::Path) -> Option<DetalhesAtalho> {
    use windows::core::Interface;
    use windows::Win32::System::Com::{CLSCTX_INPROC_SERVER, IPersistFile, STGM_READWRITE};
    use windows::Win32::UI::Shell::{IShellLinkW, ShellLink};
    let caminho_wide = wide_de(&caminho.to_string_lossy());
    let link: IShellLinkW = unsafe {
        windows::Win32::System::Com::CoCreateInstance(&ShellLink, None, CLSCTX_INPROC_SERVER)
    }
    .ok()?;
    let arquivo: IPersistFile = link.cast().ok()?;
    unsafe { arquivo.Load(windows::core::PCWSTR(caminho_wide.as_ptr()), STGM_READWRITE) }.ok()?;
    let mut buffer_alvo = vec![0u16; 1024];
    unsafe { link.GetPath(&mut buffer_alvo, std::ptr::null_mut(), 0) }.ok()?;
    let mut buffer_pasta = vec![0u16; 1024];
    unsafe { link.GetWorkingDirectory(&mut buffer_pasta) }.ok()?;
    let mut buffer_icone = vec![0u16; 1024];
    let mut indice_icone: i32 = 0;
    unsafe { link.GetIconLocation(&mut buffer_icone, &mut indice_icone) }.ok()?;
    let mut buffer_descricao = vec![0u16; 512];
    unsafe { link.GetDescription(&mut buffer_descricao) }.ok()?;
    let loja: windows::Win32::UI::Shell::PropertiesSystem::IPropertyStore = link.cast().ok()?;
    let chave = chave_aumid();
    let mut valor = unsafe { loja.GetValue(&chave) }.ok()?;
    let aumid = unsafe {
        let interno = &valor.Anonymous.Anonymous;
        if interno.vt == windows::Win32::System::Variant::VT_LPWSTR {
            interno.Anonymous.pwszVal.to_string().unwrap_or_default()
        } else if interno.vt == windows::Win32::System::Variant::VT_BSTR {
            interno.Anonymous.bstrVal.to_string()
        } else {
            String::new()
        }
    };
    let _ = unsafe {
        windows::Win32::System::Com::StructuredStorage::PropVariantClear(&mut valor)
    };
    Some(DetalhesAtalho {
        alvo: std::path::PathBuf::from(texto_de_buffer(&buffer_alvo)),
        pasta_trabalho: std::path::PathBuf::from(texto_de_buffer(&buffer_pasta)),
        icone: std::path::PathBuf::from(texto_de_buffer(&buffer_icone)),
        indice_icone,
        aumid,
        descricao: texto_de_buffer(&buffer_descricao),
    })
}

#[cfg(target_os = "windows")]
fn gravar_atalho(caminho: &std::path::Path, detalhes: &DetalhesAtalho) -> Result<(), String> {
    use windows::core::{Interface, PCWSTR};
    use windows::Win32::System::Com::StructuredStorage::PROPVARIANT;
    use windows::Win32::System::Com::{CLSCTX_INPROC_SERVER, CoTaskMemAlloc, CoTaskMemFree, IPersistFile};
    use windows::Win32::UI::Shell::{IShellLinkW, ShellLink};
    let link: IShellLinkW = unsafe {
        windows::Win32::System::Com::CoCreateInstance(&ShellLink, None, CLSCTX_INPROC_SERVER)
    }
    .map_err(|e| format!("criar IShellLinkW: {e}"))?;
    let alvo_wide = wide_de(&detalhes.alvo.to_string_lossy());
    let pasta_wide = wide_de(&detalhes.pasta_trabalho.to_string_lossy());
    let icone_wide = wide_de(&detalhes.icone.to_string_lossy());
    let descricao_wide = wide_de(&detalhes.descricao);
    unsafe { link.SetPath(PCWSTR(alvo_wide.as_ptr())) }.map_err(|e| format!("SetPath: {e}"))?;
    unsafe { link.SetWorkingDirectory(PCWSTR(pasta_wide.as_ptr())) }
        .map_err(|e| format!("SetWorkingDirectory: {e}"))?;
    unsafe { link.SetIconLocation(PCWSTR(icone_wide.as_ptr()), detalhes.indice_icone) }
        .map_err(|e| format!("SetIconLocation: {e}"))?;
    unsafe { link.SetDescription(PCWSTR(descricao_wide.as_ptr())) }
        .map_err(|e| format!("SetDescription: {e}"))?;
    let loja: windows::Win32::UI::Shell::PropertiesSystem::IPropertyStore =
        link.cast().map_err(|e| format!("IPropertyStore: {e}"))?;
    let aumid_wide = wide_de(&detalhes.aumid);
    let copia = unsafe { CoTaskMemAlloc(aumid_wide.len() * 2) };
    if copia.is_null() {
        return Err("CoTaskMemAlloc devolveu nulo para o AUMID".to_string());
    }
    unsafe { std::ptr::copy_nonoverlapping(aumid_wide.as_ptr(), copia as *mut u16, aumid_wide.len()) };
    let mut valor = PROPVARIANT::default();
    unsafe {
        (*valor.Anonymous.Anonymous).vt = windows::Win32::System::Variant::VT_LPWSTR;
        (*valor.Anonymous.Anonymous).Anonymous.pwszVal = windows::core::PWSTR(copia as *mut u16);
    }
    let chave = chave_aumid();
    let resultado = unsafe { loja.SetValue(&chave, &valor) }
        .and_then(|_| unsafe { loja.Commit() });
    unsafe { CoTaskMemFree(Some(copia)) };
    resultado.map_err(|e| format!("IPropertyStore.SetValue/Commit: {e}"))?;
    let arquivo: IPersistFile = link.cast().map_err(|e| format!("IPersistFile: {e}"))?;
    let caminho_wide = wide_de(&caminho.to_string_lossy());
    unsafe { arquivo.Save(PCWSTR(caminho_wide.as_ptr()), true) }
        .map_err(|e| format!("IPersistFile.Save: {e}"))?;
    Ok(())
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
    garantir_atalho_iniciar();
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
    fn caminho_do_atalho_eh_o_do_iniciar_com_o_nome_da_fiel() {
        let base = std::path::PathBuf::from("roaming");
        let caminho = caminho_atalho_iniciar(&base);
        let esperado = base
            .join("Microsoft")
            .join("Windows")
            .join("Start Menu")
            .join("Programs")
            .join("Summa.lnk");
        assert_eq!(caminho, esperado);
    }

    #[test]
    fn detalhes_esperados_apontam_para_o_exe_com_o_aumid_da_fiel() {
        let exe = std::path::PathBuf::from("apps").join("summa-nativo-tauri.exe");
        let detalhes = detalhes_esperados(&exe);
        assert_eq!(detalhes.aumid, "br.com.fariadev.mesa-de-estudos");
        assert_eq!(detalhes.descricao, "Summa");
        assert_eq!(detalhes.indice_icone, 0);
        assert_eq!(detalhes.alvo, exe);
        assert_eq!(detalhes.icone, exe);
        assert_eq!(detalhes.pasta_trabalho, std::path::PathBuf::from("apps"));
    }

    #[test]
    fn mesmo_atalho_so_quando_todos_os_campos_batem() {
        let exe = std::path::PathBuf::from("apps").join("summa-nativo-tauri.exe");
        let esperado = detalhes_esperados(&exe);
        assert!(mesmo_atalho(&esperado, &esperado));
        let mut identificador = esperado.clone();
        identificador.aumid = "dev.fariaexperiments.summa-nativo-tauri".to_string();
        assert!(!mesmo_atalho(&identificador, &esperado));
        let mut outro_exe = esperado.clone();
        outro_exe.alvo = std::path::PathBuf::from("outro").join("summa-nativo-tauri.exe");
        assert!(!mesmo_atalho(&outro_exe, &esperado));
    }

    #[test]
    fn exe_em_desenvolvimento_so_em_target_debug_ou_release() {
        let dev = std::path::PathBuf::from("projeto")
            .join("target")
            .join("release")
            .join("summa-nativo-tauri.exe");
        assert!(exe_em_desenvolvimento(&dev));
        let instalado = std::path::PathBuf::from("Programas")
            .join("Summa")
            .join("summa-nativo-tauri.exe");
        assert!(!exe_em_desenvolvimento(&instalado));
    }

    #[test]
    fn achar_summa_lnk_encontra_na_raiz_e_na_subpasta() {
        let base = std::env::temp_dir().join(format!("summa-teste-atalho-{}", std::process::id()));
        let sub = base.join("Summa");
        std::fs::create_dir_all(&sub).unwrap();
        std::fs::write(base.join("Summa.lnk"), b"").unwrap();
        std::fs::write(sub.join("Summa.lnk"), b"").unwrap();
        std::fs::write(base.join("Outro.lnk"), b"").unwrap();
        let achados = achar_summa_lnk(&base, 3);
        let _ = std::fs::remove_dir_all(&base);
        assert_eq!(achados.len(), 2, "achados: {achados:?}");
        assert!(achados.contains(&base.join("Summa.lnk")));
        assert!(achados.contains(&sub.join("Summa.lnk")));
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
