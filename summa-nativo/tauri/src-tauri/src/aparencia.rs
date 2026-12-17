//! Cor de fundo da janela e ícone do app no boot e ao salvar o estado, como
//! a fiel 1.5.3 (`desk/desk-state-host.cjs:49-50`; boot em
//! `desk/main.cjs:175-181,196-203`).
//!
//! A cor vem só do tema: `#191919` quando `theme === 'dark'` e `#f7f7f7`
//! nos demais (`light`, `auto`, ausente; `desk-state-host.cjs:41,49`). O
//! ícone segue tema + acento + tema do sistema (`desk/app-icon-host.cjs:67-70`):
//! no macOS o Dock recebe `integral-<variante>-dock.png`, exceto a variante
//! do pacote `dark-graphite` e o modo tingido/transparente do sistema, que
//! ficam/restauram o ícone do pacote (`:95-113`); no Windows a janela recebe
//! `integral-<variante>-256.png` (`:114-115`); no Linux o `apply` fiel não tem
//! efeito e aqui também não (`:108-117`). No boot a fiel ainda cria a
//! `BrowserWindow` com `icon: startupWindowIcon(...)` (`main.cjs:181`;
//! `app-icon-host.cjs:23-30`) e reaplica o ícone no `nativeTheme.on('updated')`
//! (`main.cjs:177`); `nativeTheme.themeSource` não é tocado na fiel.

use std::io::Cursor;
use std::sync::Mutex;
use tauri::Manager;

/// Ícones do pacote fiel usados por `startupWindowIcon`/`appIconPaths`
/// (`desk/assets/mesa.ico` e `mesa-1024.png`, copiados da 1.5.3).
const MESA_ICO: &[u8] = include_bytes!("../../casca-real/assets/mesa.ico");
const MESA_1024_PNG: &[u8] = include_bytes!("../../casca-real/assets/mesa-1024.png");

/// Fundo escuro (`#191919`) e claro (`#f7f7f7`) da fiel (`desk-state-host.cjs:49`).
pub const COR_FUNDO_ESCURA: (u8, u8, u8) = (0x19, 0x19, 0x19);
pub const COR_FUNDO_CLARA: (u8, u8, u8) = (0xf7, 0xf7, 0xf7);
/// O `applied` do `createAppIcon` fiel (`app-icon-host.cjs:96`): vazio,
/// `package` ou o id da variante aplicada.
const ICONE_VAZIO: &str = "";
const ICONE_PACOTE: &str = "package";
static ICONE_APLICADO: Mutex<String> = Mutex::new(String::new());
/// O `state.accent`/`state.theme` que o `nativeTheme.on('updated')` fiel lê
/// (`desk/main.cjs:177`): o último par aplicado no boot ou no save.
static APARENCIA_ATUAL: Mutex<Option<(String, String)>> = Mutex::new(None);

/// As quatro variantes do ícone integral (`app-icon-host.cjs:78-82`).
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum VarianteIcone {
    LightGraphite,
    DarkGraphite,
    LightViolet,
    DarkViolet,
}

impl VarianteIcone {
    /// O sufixo do arquivo (`integral-<id>-dock.png` / `-256.png`).
    pub fn id(self) -> &'static str {
        match self {
            VarianteIcone::LightGraphite => "light-graphite",
            VarianteIcone::DarkGraphite => "dark-graphite",
            VarianteIcone::LightViolet => "light-violet",
            VarianteIcone::DarkViolet => "dark-violet",
        }
    }
}

/// O que o `appIcon.apply` fiel faz numa chamada (`app-icon-host.cjs:98-116`).
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum AcaoIcone {
    Nenhuma,
    AplicarNoDock(VarianteIcone),
    RestaurarPacoteNoDock,
    AplicarNaJanela(VarianteIcone),
}

/// O ícone da janela na criação (`startupWindowIcon` fiel,
/// `app-icon-host.cjs:23-30`).
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum IconeInicial {
    MesaIco,
    IntegralDarkGraphite256,
    Mesa1024,
}

/// O `startupWindowIcon` fiel (`app-icon-host.cjs:23-30`): Windows usa
/// `mesa.ico`; Linux usa a variante compacta `integral-dark-graphite-256.png`
/// quando existe; sem ela e nas demais plataformas, `mesa-1024.png`.
pub fn startup_icone(plataforma: &str, compacto_existe: bool) -> IconeInicial {
    if matches!(plataforma, "win32" | "windows") {
        return IconeInicial::MesaIco;
    }
    if plataforma == "linux" && compacto_existe {
        return IconeInicial::IntegralDarkGraphite256;
    }
    IconeInicial::Mesa1024
}

/// Tema e acento efetivos do estado salvo no boot (`desk/src/boot-host.mts:113-121`,
/// `desk/state-adapter.cjs:92-96`), com o tema forçado do harness por cima.
pub fn tema_e_acento_do_boot(estado_json: Option<&str>, tema_forcado: Option<&str>) -> (String, String) {
    let valor: serde_json::Value = estado_json
        .and_then(|texto| serde_json::from_str::<serde_json::Value>(texto).ok())
        .unwrap_or(serde_json::Value::Null);
    let tema_salvo = valor.get("theme").and_then(|v| v.as_str()).unwrap_or("");
    let tema = match tema_salvo {
        "light" | "dark" | "auto" => tema_salvo,
        _ => "auto",
    };
    let acento = if valor.get("accent").and_then(|v| v.as_str()) == Some("violet") {
        "violet"
    } else {
        "graphite"
    };
    let tema = match tema_forcado {
        Some("claro") => "light",
        Some("escuro") => "dark",
        _ => tema,
    };
    (tema.to_string(), acento.to_string())
}

/// O `setBackgroundColor` fiel (`desk-state-host.cjs:49`): só `'dark'` é escuro.
pub fn cor_de_fundo(theme: &str) -> (u8, u8, u8) {
    if theme == "dark" {
        COR_FUNDO_ESCURA
    } else {
        COR_FUNDO_CLARA
    }
}

/// O `iconVariant` fiel (`app-icon-host.cjs:67-70`): `'auto'`/`'system'`
/// seguem o tema do sistema; `'violet'` é a única tinta violeta (o resto
/// cai em grafite) e qualquer tema que não seja `'dark'` é claro.
pub fn variante_icone(theme: &str, accent: &str, system_dark: bool) -> VarianteIcone {
    let dark = theme == "dark" || ((theme == "auto" || theme == "system") && system_dark);
    match (dark, accent == "violet") {
        (true, true) => VarianteIcone::DarkViolet,
        (true, false) => VarianteIcone::DarkGraphite,
        (false, true) => VarianteIcone::LightViolet,
        (false, false) => VarianteIcone::LightGraphite,
    }
}

/// O `tintedIconMode` fiel (`app-icon-host.cjs:54-57`).
pub fn modo_tingido_icones(icon_theme: &str) -> bool {
    icon_theme.starts_with("Tinted") || icon_theme.starts_with("Clear")
}

/// A decisão pura do `appIcon.apply` fiel (`app-icon-host.cjs:98-116`):
/// `aplicado` é o estado guardado entre chamadas (vazio, `package` ou o id
/// da última variante aplicada). Devolve a ação e o novo estado.
pub fn decisao_icone(
    plataforma: &str,
    theme: &str,
    accent: &str,
    system_dark: bool,
    icon_theme: &str,
    aplicado: &str,
    janela_viva: bool,
) -> (AcaoIcone, String) {
    let macos = matches!(plataforma, "macos" | "darwin");
    let windows = matches!(plataforma, "windows" | "win32");
    let variante = variante_icone(theme, accent, system_dark);
    /* `:103-107`: no macOS o pacote (`dark-graphite`) e o modo tingido ou
       transparente do sistema ficam no ícone do bundle; vindo de uma
       variante própria, a imagem vazia restaura o pacote. */
    if macos && (modo_tingido_icones(icon_theme) || variante == VarianteIcone::DarkGraphite) {
        if aplicado == ICONE_PACOTE {
            return (AcaoIcone::Nenhuma, aplicado.to_string());
        }
        let acao = if aplicado.is_empty() {
            AcaoIcone::Nenhuma
        } else {
            AcaoIcone::RestaurarPacoteNoDock
        };
        return (acao, ICONE_PACOTE.to_string());
    }
    let id = variante.id();
    if aplicado == id {
        return (AcaoIcone::Nenhuma, aplicado.to_string());
    }
    if macos {
        return (AcaoIcone::AplicarNoDock(variante), id.to_string());
    }
    if !windows || !janela_viva {
        return (AcaoIcone::Nenhuma, aplicado.to_string());
    }
    (AcaoIcone::AplicarNaJanela(variante), id.to_string())
}

fn hex_cor((r, g, b): (u8, u8, u8)) -> String {
    format!("{r:02x}{g:02x}{b:02x}")
}

struct ImagemRgba {
    largura: u32,
    altura: u32,
    rgba: Vec<u8>,
}

fn decodificar_png(bytes: &[u8]) -> Result<ImagemRgba, String> {
    let imagem = ico::IconImage::read_png(Cursor::new(bytes))
        .map_err(|erro| format!("casca_aparencia_janela: PNG inválido: {erro}"))?;
    let largura = imagem.width();
    let altura = imagem.height();
    Ok(ImagemRgba { largura, altura, rgba: imagem.into_rgba_data() })
}

/// Decodifica a maior entrada do ICO fiel (`mesa.ico`, 16..256) para o
/// `tauri::image::Image` RGBA que `Window::set_icon` recebe (`startupWindowIcon`,
/// `app-icon-host.cjs:24`). A entrada de 256 é o mesmo PNG da variante
/// `integral-dark-graphite-256.png` (`app-icon-host.cjs:26`).
fn decodificar_ico(bytes: &[u8]) -> Result<ImagemRgba, String> {
    let diretorio = ico::IconDir::read(Cursor::new(bytes))
        .map_err(|erro| format!("startupWindowIcon: ICO inválido: {erro}"))?;
    let entrada = diretorio
        .entries()
        .iter()
        .max_by_key(|entrada| (entrada.width(), entrada.height()))
        .ok_or_else(|| "startupWindowIcon: ICO sem imagens; esperado ao menos 16x16.".to_string())?;
    let imagem = entrada.decode().map_err(|erro| {
        format!(
            "startupWindowIcon: ICO {}x{} ilegível: {erro}",
            entrada.width(),
            entrada.height()
        )
    })?;
    Ok(ImagemRgba { largura: imagem.width(), altura: imagem.height(), rgba: imagem.into_rgba_data() })
}

#[cfg(any(target_os = "macos", test))]
fn bytes_dock(variante: VarianteIcone) -> &'static [u8] {
    match variante {
        VarianteIcone::LightGraphite => include_bytes!("../../casca-real/assets/app-icon/integral-light-graphite-dock.png"),
        VarianteIcone::DarkGraphite => include_bytes!("../../casca-real/assets/app-icon/integral-dark-graphite-dock.png"),
        VarianteIcone::LightViolet => include_bytes!("../../casca-real/assets/app-icon/integral-light-violet-dock.png"),
        VarianteIcone::DarkViolet => include_bytes!("../../casca-real/assets/app-icon/integral-dark-violet-dock.png"),
    }
}

fn bytes_janela(variante: VarianteIcone) -> &'static [u8] {
    match variante {
        VarianteIcone::LightGraphite => include_bytes!("../../casca-real/assets/app-icon/integral-light-graphite-256.png"),
        VarianteIcone::DarkGraphite => include_bytes!("../../casca-real/assets/app-icon/integral-dark-graphite-256.png"),
        VarianteIcone::LightViolet => include_bytes!("../../casca-real/assets/app-icon/integral-light-violet-256.png"),
        VarianteIcone::DarkViolet => include_bytes!("../../casca-real/assets/app-icon/integral-dark-violet-256.png"),
    }
}

fn imagem_do_icone_inicial(escolha: IconeInicial) -> Result<ImagemRgba, String> {
    match escolha {
        IconeInicial::MesaIco => decodificar_ico(MESA_ICO),
        IconeInicial::IntegralDarkGraphite256 => decodificar_png(bytes_janela(VarianteIcone::DarkGraphite)),
        IconeInicial::Mesa1024 => decodificar_png(MESA_1024_PNG),
    }
}

/// O `icon: startupWindowIcon(...)` da `BrowserWindow` fiel (`main.cjs:181`;
/// `app-icon-host.cjs:23-30`). No macOS o Electron ignora o `icon` da janela
/// (o Dock é o `appIcon.apply`); no Windows/Linux o ícone inicial entra na
/// janela principal antes da primeira pintura.
fn aplicar_icone_inicial(
    janela: &tauri::WebviewWindow,
    plataforma: &str,
    compacto_existe: bool,
) -> Result<(), String> {
    if matches!(plataforma, "macos" | "darwin") {
        return Ok(());
    }
    let escolha = startup_icone(plataforma, compacto_existe);
    let imagem = imagem_do_icone_inicial(escolha)?;
    let icone = tauri::image::Image::new_owned(imagem.rgba, imagem.largura, imagem.altura);
    janela.set_icon(icone).map_err(|erro| {
        format!("startupWindowIcon: ícone inicial {escolha:?} recusado em {plataforma}: {erro}")
    })?;
    eprintln!("[casca-aparencia] startupWindowIcon={escolha:?} plataforma={plataforma}");
    Ok(())
}

#[cfg(target_os = "macos")]
fn tema_icones_do_sistema() -> String {
    use objc2_foundation::{ns_string, NSUserDefaults};
    NSUserDefaults::standardUserDefaults()
        .stringForKey(ns_string!("AppleIconAppearanceTheme"))
        .map(|valor| valor.to_string())
        .unwrap_or_default()
}

#[cfg(not(target_os = "macos"))]
fn tema_icones_do_sistema() -> String {
    String::new()
}

fn aplicar_cor_de_fundo(janela: &tauri::WebviewWindow, theme: &str) -> Result<(), String> {
    let (r, g, b) = cor_de_fundo(theme);
    let cor = tauri::window::Color(r, g, b, 255);
    /* No macOS a NSWindow pinta a faixa de título escura fixa da fiel
       (`barra_titulo.rs`: `COR_BARRA_MACOS_ESCURA` com
       `titlebarAppearsTransparent`); o fundo do tema vai só para a camada da
       webview, como o conteúdo atrás do webContents no Electron. Nas demais
       plataformas vale o `WebviewWindow::set_background_color` inteiro. */
    #[cfg(target_os = "macos")]
    let resultado = {
        let webview: &tauri::Webview<tauri::Wry> = janela.as_ref();
        webview.set_background_color(Some(cor))
    };
    #[cfg(not(target_os = "macos"))]
    let resultado = janela.set_background_color(Some(cor));
    resultado.map_err(|erro| {
        format!(
            "casca_aparencia_janela: fundo #{} recusado para tema {theme:?}: {erro}",
            hex_cor((r, g, b))
        )
    })
}

#[cfg(target_os = "macos")]
fn aplicar_dock(variante: Option<VarianteIcone>) -> Result<(), String> {
    use objc2::{AllocAnyThread, MainThreadMarker};
    use objc2_app_kit::{NSApplication, NSImage};
    use objc2_foundation::NSData;
    let Some(mtm) = MainThreadMarker::new() else {
        return Err("casca_aparencia_janela: ícone do Dock exige a thread principal.".to_string());
    };
    let app = NSApplication::sharedApplication(mtm);
    let Some(variante) = variante else {
        /* Imagem vazia/nil do fiel (`app-icon-host.cjs:32-37`): o bundle volta. */
        unsafe { app.setApplicationIconImage(None) };
        return Ok(());
    };
    let data = NSData::with_bytes(bytes_dock(variante));
    let imagem = NSImage::initWithData(NSImage::alloc(), &data)
        .ok_or_else(|| format!("casca_aparencia_janela: NSImage não decodificou a variante {}", variante.id()))?;
    unsafe { app.setApplicationIconImage(Some(&imagem)) };
    Ok(())
}

#[cfg(not(target_os = "macos"))]
fn aplicar_dock(_variante: Option<VarianteIcone>) -> Result<(), String> {
    Ok(())
}

fn aplicar_icone(janela: &tauri::WebviewWindow, theme: &str, accent: &str) -> Result<(), String> {
    let sistema_escuro = janela.theme().map(|tema| tema == tauri::Theme::Dark).unwrap_or(false);
    let tema_icones = tema_icones_do_sistema();
    let aplicado = ICONE_APLICADO
        .lock()
        .map(|guardado| guardado.clone())
        .unwrap_or_else(|_| ICONE_VAZIO.to_string());
    let (acao, novo) = decisao_icone(
        std::env::consts::OS,
        theme,
        accent,
        sistema_escuro,
        &tema_icones,
        &aplicado,
        true,
    );
    match acao {
        AcaoIcone::Nenhuma => {}
        AcaoIcone::AplicarNoDock(variante) => aplicar_dock(Some(variante))?,
        AcaoIcone::RestaurarPacoteNoDock => aplicar_dock(None)?,
        AcaoIcone::AplicarNaJanela(variante) => {
            let imagem = decodificar_png(bytes_janela(variante))?;
            let icone = tauri::image::Image::new_owned(imagem.rgba, imagem.largura, imagem.altura);
            janela.set_icon(icone).map_err(|erro| {
                format!(
                    "casca_aparencia_janela: ícone da janela {} recusado: {erro}",
                    variante.id()
                )
            })?;
        }
    }
    if let Ok(mut guardado) = ICONE_APLICADO.lock() {
        *guardado = novo;
    }
    Ok(())
}

fn guardar_aparencia_atual(theme: &str, accent: &str) {
    if let Ok(mut atual) = APARENCIA_ATUAL.lock() {
        *atual = Some((theme.to_string(), accent.to_string()));
    }
}

fn aplicar_aparencia(janela: &tauri::WebviewWindow, theme: &str, accent: &str) -> Result<(), String> {
    let (r, g, b) = cor_de_fundo(theme);
    if let Err(erro) = aplicar_cor_de_fundo(janela, theme) {
        eprintln!("{erro}");
    }
    aplicar_icone(janela, theme, accent)?;
    eprintln!(
        "[casca-aparencia] fundo=#{} tema={theme:?} acento={accent:?}",
        hex_cor((r, g, b))
    );
    Ok(())
}

/// O `backgroundColor` da `BrowserWindow` fiel na criação (`desk/main.cjs:181`):
/// o tema salvo (com o override do harness) escolhe a cor antes de a janela
/// nascer, sem tocar no `nativeTheme.themeSource` (a fiel não o define).
pub fn configurar_fundo_inicial(contexto: &mut tauri::Context<tauri::Wry>) {
    let dir = crate::dir_casca_sem_criar();
    let estado = crate::config::ler_texto_com_retry(std::path::Path::new(&format!("{dir}/estado.json"))).ok();
    let tema_forcado = std::env::var("SUMMA_NATIVO_TEMA").ok();
    let (theme, _) = tema_e_acento_do_boot(estado.as_deref(), tema_forcado.as_deref());
    let (r, g, b) = cor_de_fundo(&theme);
    let cor = tauri::utils::config::Color(r, g, b, 255);
    for janela in contexto.config_mut().app.windows.iter_mut() {
        if janela.label == "principal" {
            janela.background_color = Some(cor);
        }
    }
    eprintln!(
        "[casca-aparencia] boot fundo inicial=#{} tema={theme:?}",
        hex_cor((r, g, b))
    );
}

/// O boot fiel (`desk/main.cjs:175-181,196-203`): cor do estado salvo, icone
/// inicial de `startupWindowIcon` na janela e `appIcon.apply` com o tema e o
/// acento saneados. No macOS a cor vai so a camada da webview; a `NSWindow`
/// continua com a faixa escura 45,45,45 de `barra_titulo.rs`.
pub fn aplicar_no_boot(app: &tauri::AppHandle) {
    let dir = crate::dir_casca_sem_criar();
    let estado = crate::config::ler_texto_com_retry(std::path::Path::new(&format!("{dir}/estado.json"))).ok();
    let tema_forcado = std::env::var("SUMMA_NATIVO_TEMA").ok();
    let (theme, accent) = tema_e_acento_do_boot(estado.as_deref(), tema_forcado.as_deref());
    guardar_aparencia_atual(&theme, &accent);
    let Some(janela) = app.get_webview_window("principal") else {
        eprintln!("[casca-aparencia] boot sem janela principal; tema={theme:?} acento={accent:?}");
        return;
    };
    if let Err(erro) = aplicar_icone_inicial(&janela, std::env::consts::OS, true) {
        eprintln!("[casca-aparencia] boot: {erro}");
    }
    if let Err(erro) = aplicar_aparencia(&janela, &theme, &accent) {
        eprintln!("[casca-aparencia] boot: {erro}");
    }
}

/// O `nativeTheme.on('updated', () => appIcon?.apply(win, state.accent, state.theme))`
/// fiel (`desk/main.cjs:177`): reaplica o ícone com o último tema e acento
/// aplicados quando o tema do sistema muda (afeta `auto`/`system`); o fundo
/// e o `themeSource` não mudam (a fiel não define `themeSource`).
pub fn reaplicar_icone_no_tema_do_sistema(app: &tauri::AppHandle) {
    let Some(janela) = app.get_webview_window("principal") else { return };
    let par = APARENCIA_ATUAL.lock().ok().and_then(|guardado| guardado.clone());
    let Some((theme, accent)) = par else { return };
    match aplicar_icone(&janela, &theme, &accent) {
        Ok(()) => eprintln!(
            "[casca-aparencia] nativeTheme updated: ícone reaplicado tema={theme:?} acento={accent:?}"
        ),
        Err(erro) => eprintln!("[casca-aparencia] nativeTheme updated: {erro}"),
    }
}

/// Aplicação do `save-state` fiel (`desk-state-host.cjs:49-50`): cor de fundo
/// pelo tema e ícone pelo tema + acento (com o sistema no `auto`), antes do
/// `persist()`; não altera o estado persistido. É também o comando único que
/// o boot do shim chama com o estado saneado (`desk/main.cjs:175-181,196-203`).
#[tauri::command]
pub fn casca_aparencia_janela(
    app: tauri::AppHandle,
    theme: String,
    accent: String,
) -> Result<(), String> {
    guardar_aparencia_atual(&theme, &accent);
    let Some(janela) = app.get_webview_window("principal") else {
        eprintln!("[casca-aparencia] sem janela principal; tema={theme:?} acento={accent:?}");
        return Ok(());
    };
    aplicar_aparencia(&janela, &theme, &accent)
}

#[cfg(test)]
#[path = "aparencia_testes.rs"]
mod testes_aparencia;
