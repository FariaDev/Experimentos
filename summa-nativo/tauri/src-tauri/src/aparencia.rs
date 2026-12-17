//! Cor de fundo da janela e ícone do app ao salvar o estado, como a fiel
//! 1.5.3 (`desk/desk-state-host.cjs:49-50`).
//!
//! A cor vem só do tema: `#191919` quando `theme === 'dark'` e `#f7f7f7`
//! nos demais (`light`, `auto`, ausente; `desk-state-host.cjs:41,49`). O
//! ícone segue tema + acento + tema do sistema (`desk/app-icon-host.cjs:67-70`):
//! no macOS o Dock recebe `integral-<variante>-dock.png`, exceto a variante
//! do pacote `dark-graphite` e o modo tingido/transparente do sistema, que
//! ficam/restauram o ícone do pacote (`:95-113`); no Windows a janela recebe
//! `integral-<variante>-256.png` (`:114-115`); no Linux o `apply` fiel não tem
//! efeito e aqui também não (`:108-117`).

use std::io::Cursor;
use std::sync::Mutex;
use tauri::Manager;

/// Fundo escuro (`#191919`) e claro (`#f7f7f7`) da fiel (`desk-state-host.cjs:49`).
pub const COR_FUNDO_ESCURA: (u8, u8, u8) = (0x19, 0x19, 0x19);
pub const COR_FUNDO_CLARA: (u8, u8, u8) = (0xf7, 0xf7, 0xf7);
/// O `applied` do `createAppIcon` fiel (`app-icon-host.cjs:96`): vazio,
/// `package` ou o id da variante aplicada.
const ICONE_VAZIO: &str = "";
const ICONE_PACOTE: &str = "package";
static ICONE_APLICADO: Mutex<String> = Mutex::new(String::new());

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

/// Aplicação do `save-state` fiel (`desk-state-host.cjs:49-50`): cor de fundo
/// pelo tema e ícone pelo tema + acento (com o sistema no `auto`), antes do
/// `persist()`; não altera o estado persistido.
#[tauri::command]
pub fn casca_aparencia_janela(
    app: tauri::AppHandle,
    theme: String,
    accent: String,
) -> Result<(), String> {
    let Some(janela) = app.get_webview_window("principal") else {
        eprintln!("[casca-aparencia] sem janela principal; tema={theme:?} acento={accent:?}");
        return Ok(());
    };
    let (r, g, b) = cor_de_fundo(&theme);
    if let Err(erro) = aplicar_cor_de_fundo(&janela, &theme) {
        eprintln!("{erro}");
    }
    aplicar_icone(&janela, &theme, &accent)?;
    eprintln!(
        "[casca-aparencia] fundo=#{} tema={theme:?} acento={accent:?}",
        hex_cor((r, g, b))
    );
    Ok(())
}

#[cfg(test)]
mod testes_aparencia {
    use super::*;

    fn hex((r, g, b): (u8, u8, u8)) -> String {
        format!("#{:02x}{:02x}{:02x}", r, g, b)
    }

    #[test]
    fn fundo_e_escuro_so_no_tema_dark_e_claro_nos_demais_como_a_fiel() {
        /* `desk-state-host.cjs:49`: theme === 'dark' ? '#191919' : '#f7f7f7'. */
        assert_eq!(hex(cor_de_fundo("dark")), "#191919");
        assert_eq!(hex(cor_de_fundo("light")), "#f7f7f7");
        assert_eq!(hex(cor_de_fundo("auto")), "#f7f7f7", "auto cai no claro como o literal fiel");
        assert_eq!(hex(cor_de_fundo("system")), "#f7f7f7");
        assert_eq!(hex(cor_de_fundo("roxo")), "#f7f7f7");
        assert_eq!(hex(cor_de_fundo("")), "#f7f7f7");
    }

    #[test]
    fn variante_segue_tema_acento_e_o_sistema_no_auto_como_icon_variant() {
        /* `app-icon-host.cjs:67-70`. */
        assert_eq!(variante_icone("light", "graphite", true), VarianteIcone::LightGraphite);
        assert_eq!(variante_icone("light", "violet", true), VarianteIcone::LightViolet);
        assert_eq!(variante_icone("dark", "graphite", false), VarianteIcone::DarkGraphite);
        assert_eq!(variante_icone("dark", "violet", false), VarianteIcone::DarkViolet);
        assert_eq!(variante_icone("auto", "violet", true), VarianteIcone::DarkViolet);
        assert_eq!(variante_icone("auto", "violet", false), VarianteIcone::LightViolet);
        assert_eq!(variante_icone("system", "graphite", true), VarianteIcone::DarkGraphite);
        assert_eq!(variante_icone("system", "graphite", false), VarianteIcone::LightGraphite);
        for accent in ["graphite", "roxo", "", "Violet", "../violet"] {
            assert_eq!(
                variante_icone("light", accent, false),
                VarianteIcone::LightGraphite,
                "qualquer acento que não seja violet usa grafite: {accent:?}"
            );
        }
        assert_eq!(variante_icone("roxo", "violet", true), VarianteIcone::LightViolet);
    }

    #[test]
    fn modo_tingido_ou_transparente_do_macos_e_os_dois_prefixos_da_fiel() {
        /* `app-icon-host.cjs:54-57`. */
        assert!(modo_tingido_icones("TintedLight"));
        assert!(modo_tingido_icones("TintedDark"));
        assert!(modo_tingido_icones("ClearLight"));
        assert!(modo_tingido_icones("ClearDark"));
        assert!(!modo_tingido_icones("Regular"));
        assert!(!modo_tingido_icones(""));
        assert!(!modo_tingido_icones("tintedLight"));
    }

    #[test]
    fn no_macos_o_dock_troca_so_quando_a_variante_muda_e_o_pacote_restaura_o_bundle() {
        /* `app-icon-host.cjs:95-113`; espelha `tests/app-icon-host.test.mjs:70-96`. */
        let mac = "darwin";
        let (acao, estado) = decisao_icone(mac, "light", "graphite", false, "Regular", "", true);
        assert_eq!(acao, AcaoIcone::AplicarNoDock(VarianteIcone::LightGraphite));
        assert_eq!(estado, "light-graphite");
        let (acao, estado) = decisao_icone(mac, "light", "graphite", false, "Regular", &estado, true);
        assert_eq!((acao, estado.as_str()), (AcaoIcone::Nenhuma, "light-graphite"), "mesma variante não repete");
        let (acao, estado) = decisao_icone(mac, "light", "violet", false, "Regular", &estado, true);
        assert_eq!((acao, estado.as_str()), (AcaoIcone::AplicarNoDock(VarianteIcone::LightViolet), "light-violet"));
        let (acao, estado) = decisao_icone(mac, "dark", "graphite", false, "Regular", &estado, true);
        assert_eq!((acao, estado.as_str()), (AcaoIcone::RestaurarPacoteNoDock, "package"),
            "dark-graphite é a variante do pacote: o Dock volta ao ícone do bundle");
        let (acao, estado) = decisao_icone(mac, "dark", "graphite", false, "Regular", &estado, true);
        assert_eq!((acao, estado.as_str()), (AcaoIcone::Nenhuma, "package"));
        let (acao, estado) = decisao_icone(mac, "dark", "violet", false, "Regular", &estado, true);
        assert_eq!((acao, estado.as_str()), (AcaoIcone::AplicarNoDock(VarianteIcone::DarkViolet), "dark-violet"));
        let (acao, estado) = decisao_icone(mac, "dark", "graphite", false, "Regular", &estado, true);
        assert_eq!((acao, estado.as_str()), (AcaoIcone::RestaurarPacoteNoDock, "package"));
    }

    #[test]
    fn no_macos_comecar_no_pacote_nao_chama_o_dock_e_tingido_restaura_depois_de_png() {
        /* `app-icon-host.cjs:98-107`; espelha `tests/app-icon-host.test.mjs:84-121`. */
        let mac = "macos";
        let (acao, estado) = decisao_icone(mac, "dark", "graphite", false, "Regular", "", true);
        assert_eq!((acao, estado.as_str()), (AcaoIcone::Nenhuma, "package"),
            "começar no pacote não chama setIcon e marca package");
        let (acao, estado) = decisao_icone(mac, "dark", "violet", false, "Regular", &estado, true);
        assert_eq!((acao, estado.as_str()), (AcaoIcone::AplicarNoDock(VarianteIcone::DarkViolet), "dark-violet"));
        let (acao, estado) = decisao_icone(mac, "light", "violet", false, "TintedLight", &estado, true);
        assert_eq!((acao, estado.as_str()), (AcaoIcone::RestaurarPacoteNoDock, "package"),
            "modo tingido depois de um PNG volta ao pacote");
        let (acao, estado) = decisao_icone(mac, "light", "violet", false, "ClearDark", &estado, true);
        assert_eq!((acao, estado.as_str()), (AcaoIcone::Nenhuma, "package"));
        let (acao, estado) = decisao_icone(mac, "light", "violet", false, "Regular", &estado, true);
        assert_eq!((acao, estado.as_str()), (AcaoIcone::AplicarNoDock(VarianteIcone::LightViolet), "light-violet"),
            "Regular com um PNG volta a aplicar o PNG");
        let (acao, estado) = decisao_icone(mac, "light", "violet", false, "TintedLight", "", true);
        assert_eq!((acao, estado.as_str()), (AcaoIcone::Nenhuma, "package"),
            "começar já tingido não chama o Dock");
    }

    #[test]
    fn no_windows_a_janela_recebe_o_png_256_ate_a_variante_do_pacote_e_o_tema_do_macos_nao_conta() {
        /* `app-icon-host.cjs:108-115`: o ramo do pacote/tingido é só darwin. */
        let win = "win32";
        let (acao, estado) = decisao_icone(win, "light", "violet", false, "TintedLight", "", true);
        assert_eq!((acao, estado.as_str()), (AcaoIcone::AplicarNaJanela(VarianteIcone::LightViolet), "light-violet"));
        let (acao, estado) = decisao_icone(win, "light", "violet", false, "TintedLight", &estado, true);
        assert_eq!((acao, estado.as_str()), (AcaoIcone::Nenhuma, "light-violet"), "mesma variante não repete no Windows");
        let (acao, estado) = decisao_icone(win, "dark", "graphite", false, "Regular", &estado, true);
        assert_eq!((acao, estado.as_str()), (AcaoIcone::AplicarNaJanela(VarianteIcone::DarkGraphite), "dark-graphite"),
            "no Windows dark-graphite aplica o PNG 256, não restaura pacote");
        let (acao, estado) = decisao_icone(win, "auto", "violet", true, "Regular", &estado, true);
        assert_eq!((acao, estado.as_str()), (AcaoIcone::AplicarNaJanela(VarianteIcone::DarkViolet), "dark-violet"));
        let (acao, estado) = decisao_icone(win, "auto", "violet", true, "Regular", &estado, true);
        assert_eq!((acao, estado.as_str()), (AcaoIcone::Nenhuma, "dark-violet"));
        let (acao, estado) = decisao_icone(win, "light", "graphite", false, "Regular", "", false);
        assert_eq!((acao, estado.as_str()), (AcaoIcone::Nenhuma, ""),
            "sem janela viva não aplica nem marca como aplicado, como o win falso da fiel");
    }

    #[test]
    fn no_linux_o_save_nao_tem_efeito_como_o_apply_da_fiel() {
        for plataforma in ["linux", "freebsd", ""] {
            let (acao, estado) = decisao_icone(plataforma, "dark", "violet", false, "Regular", "", true);
            assert_eq!((acao, estado.as_str()), (AcaoIcone::Nenhuma, ""), "plataforma {plataforma:?}");
        }
    }

    #[test]
    fn os_oito_pngs_embutidos_decodificam_nas_dimensoes_das_variantes() {
        let todas = [
            VarianteIcone::LightGraphite,
            VarianteIcone::DarkGraphite,
            VarianteIcone::LightViolet,
            VarianteIcone::DarkViolet,
        ];
        for variante in todas {
            let dock = decodificar_png(bytes_dock(variante)).expect("dock png");
            assert_eq!((dock.largura, dock.altura), (512, 512), "dock {}", variante.id());
            assert_eq!(dock.rgba.len(), 512 * 512 * 4);
            let janela = decodificar_png(bytes_janela(variante)).expect("256 png");
            assert_eq!((janela.largura, janela.altura), (256, 256), "janela {}", variante.id());
            assert_eq!(janela.rgba.len(), 256 * 256 * 4);
        }
    }
}
