//! Barra de título própria no Windows/Linux (B.11, B9#3), porte do
//! `desk/title-bar-host.cjs` fiel: a moldura do sistema some
//! (`decorations` desligadas) e os botões minimizar/maximizar/fechar
//! ficam sobre a faixa das abas, com a cor e a altura que o renderer
//! manda (o `titleBarOverlay` fiel); o botão ≡ abre o menu do app na
//! posição (`titleBarMenu` fiel). No macOS e com
//! `SUMMA_SYSTEM_TITLEBAR=1` vale a barra do sistema, como no fiel.
//!
//! Diferença de mecanismo, nomeada na DECISÃO B.11 nº 19: o Electron
//! desenha os botões do sistema sobre o conteúdo (`titleBarOverlay`);
//! o Tauri não tem essa API, então os três botões são DOM do shim
//! (desenhados com a cor/altura do overlay) e a janela perde as
//! decorações do SO — o arrasto é o `data-tauri-drag-region` na faixa.
//!
//! No macOS a faixa é a do sistema nos dois lados e, como na fiel
//! 1.5.3 (`title-bar-host.cjs:21-24,33-36` + `main.cjs:181`, sem
//! `nativeTheme.themeSource`), segue a aparência efetiva do SO
//! (Light Mode → clara; Dark Mode → escura). O `setup` remove
//! `FullSizeContentView`, desliga `titlebarAppearsTransparent`,
//! mantém `NSWindow.appearance = nil` para herdar o `NSApp` e
//! devolve `titlebarSeparatorStyle = Automatic` (o `wry` grava
//! `None`; o Electron padrão deixa o AppKit desenhar a linha de 1 px
//! no pé da faixa), sem tocar o tema do conteúdo.

use serde::Serialize;
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::Mutex;
use tauri::Manager;

/// As cores e a altura dos botões, como o `TITLE_BAR_DEFAULTS` fiel
/// (`title-bar-host.cjs:11`): a faixa do tema claro até o renderer
/// mandar a do tema em uso.
#[derive(Debug, Clone, PartialEq)]
pub struct OverlayTitulo {
    pub color: String,
    pub symbol_color: String,
    pub height: i64,
}

pub fn overlay_padrao() -> OverlayTitulo {
    OverlayTitulo {
        color: "#f7f7f7".to_string(),
        symbol_color: "#1f1f1f".to_string(),
        height: 44,
    }
}

/// O overlay corrente mandado pelo renderer (o estado que o
/// `setTitleBarOverlay` fiel guardava no SO). Começa no padrão fiel.
static OVERLAY_ATUAL: Mutex<Option<OverlayTitulo>> = Mutex::new(None);

/// O último overlay aceito (ou o padrão fiel, antes do primeiro).
pub fn overlay_atual() -> OverlayTitulo {
    OVERLAY_ATUAL
        .lock()
        .ok()
        .and_then(|guardado| guardado.clone())
        .unwrap_or_else(overlay_padrao)
}

/// Diz se a janela principal usa a barra própria (o
/// `usesOverlayTitleBar` fiel, `title-bar-host.cjs:21`): nunca no
/// macOS; `sistema` é o `SUMMA_SYSTEM_TITLEBAR=1` do ambiente.
pub fn usa_overlay(plataforma: &str, sistema: bool) -> bool {
    if matches!(plataforma, "macos" | "darwin") {
        return false;
    }
    !sistema
}

/// Configuração da faixa nativa de título no macOS: como na fiel 1.5.3
/// (`title-bar-host.cjs:21-24,33-36` + `main.cjs:181`, sem
/// `nativeTheme.themeSource`), a barra é a opaca padrão do AppKit e
/// herda a aparência efetiva do `NSApp` (Light Mode → clara;
/// Dark Mode → escura), sem fixar `DarkAqua` nem cor RGB na `NSWindow`.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct ConfigBarraMac {
    pub titlebar_transparente: bool,
    pub aparencia_fixa: Option<&'static str>,
    pub cor_fundo_forcada: Option<(u8, u8, u8)>,
}

/// Devolve a configuração da faixa de título no macOS para o tema do SO:
/// tanto no claro quanto no escuro, mantém a faixa opaca do AppKit e
/// herda a aparência efetiva do `NSApp` (sem forçar aparência nem cor),
/// deixando o próprio SO pintar claro no Light Mode e escuro no Dark Mode.
pub fn config_barra_mac(_sistema_escuro: bool) -> ConfigBarraMac {
    ConfigBarraMac {
        titlebar_transparente: false,
        aparencia_fixa: None,
        cor_fundo_forcada: None,
    }
}

/// Diz se a faixa do sistema é separada (opaca acima do conteúdo) nesta
/// plataforma: só no macOS, onde a janela principal usa a moldura do SO
/// (nunca o overlay) e `FullSizeContentView` é removido no `setup`. A
/// aparência da faixa segue o SO (`config_barra_mac`); o nome legado é
/// mantido para os chamadores de `delta_da_moldura` e geometria.
pub fn barra_escura_fixa(plataforma: &str) -> bool {
    matches!(plataforma, "macos" | "darwin")
}

/// A altura que a moldura soma ao conteúdo, em pixels físicos
/// (externa − interna, nunca negativa): com a faixa opaca do macOS
/// a moldura cresce esta altura sobre o conteúdo, e quem recebe
/// bounds de moldura mas chama `set_size` (conteúdo) desconta a
/// delta para a janela cair no tamanho da moldura pedida.
pub fn altura_extra_da_moldura(externa: u32, interna: u32) -> u32 {
    externa.saturating_sub(interna)
}

/// A decisão pela plataforma e pelo ambiente correntes.
pub fn usa_overlay_agora() -> bool {
    let sistema = std::env::var("SUMMA_SYSTEM_TITLEBAR").as_deref() == Ok("1");
    usa_overlay(std::env::consts::OS, sistema)
}

/// O modo como o renderer o lê (`titleBarMode` do preload fiel):
/// `"overlay"` ou `"system"`.
pub fn modo_agora() -> &'static str {
    if usa_overlay_agora() {
        "overlay"
    } else {
        "system"
    }
}

fn cor_valida(cor: &str) -> bool {
    cor.len() == 7
        && cor.starts_with('#')
        && cor[1..].chars().all(|c| c.is_ascii_hexdigit())
}

/// Confere cor, cor dos botões e altura que o renderer manda (o
/// `titleBarOverlayFrom` fiel, `title-bar-host.cjs:44`): `#rrggbb` e
/// inteiro de 24 a 80. Erro diz o recebido e o esperado, como o fiel.
pub fn overlay_de(color: &str, symbol_color: &str, height: i64) -> Result<OverlayTitulo, String> {
    if !cor_valida(color) {
        return Err(format!(
            "Barra de título: cor inválida (recebido {color:?}; esperado #rrggbb)"
        ));
    }
    if !cor_valida(symbol_color) {
        return Err(format!(
            "Barra de título: cor dos botões inválida (recebido {symbol_color:?}; esperado #rrggbb)"
        ));
    }
    if !(24..=80).contains(&height) {
        return Err(format!(
            "Barra de título: altura inválida (recebido {height}; esperado inteiro de 24 a 80)"
        ));
    }
    Ok(OverlayTitulo {
        color: color.to_string(),
        symbol_color: symbol_color.to_string(),
        height,
    })
}

/// A resposta `{ok}` dos handlers fiéis da barra (`registerTitleBar`).
#[derive(Debug, Serialize)]
pub struct ValorBarra {
    pub ok: bool,
}

fn janela_principal(app: &tauri::AppHandle) -> Option<tauri::WebviewWindow> {
    app.get_webview_window("principal")
}

/// Deixa a faixa da janela principal no macOS seguindo a aparência
/// efetiva do SO, como a fiel 1.5.3 (`titleBarOptions` devolve `{}` e
/// `nativeTheme.themeSource` não é tocado): tira `FullSizeContentView`
/// (o conteúdo deixa de ficar sob a faixa, preservando a delta da
/// moldura), desliga `titlebarAppearsTransparent` e zera `appearance`
/// (`None`) para herdar do `NSApp`. O tema do conteúdo web não muda.
/// Fora do macOS, nada acontece.
#[cfg(target_os = "macos")]
fn aplicar_barra_sistema_mac(app: &tauri::AppHandle) {
    let Some(janela) = janela_principal(app) else {
        diag!("[casca-barra] mac sem janela principal; faixa do sistema nao aplicada");
        return;
    };
    /* Síncrono no `setup` (main thread), ANTES do `colocar_janela`:
       tirar o `FullSizeContentView` na hora faz a delta da moldura
       já existir quando a colocação desconta a faixa do tamanho —
       pelo caminho assíncrono do runtime a moldura crescia 32 pt
       depois da colocação (medido na fatia). */
    let sistema_escuro = janela
        .theme()
        .map(|tema| tema == tauri::Theme::Dark)
        .unwrap_or(false);
    let config = config_barra_mac(sistema_escuro);
    configurar_barra_sistema_mac(&janela, config);
    if let Some((vermelho, verde, azul)) = config.cor_fundo_forcada {
        let fundo = tauri::window::Color(vermelho, verde, azul, 255);
        if let Err(erro) = janela.set_background_color(Some(fundo)) {
            diag!("[casca-barra] mac fundo da janela recusado: {erro}");
        }
    }
    diag!(
        "[casca-barra] mac faixa do sistema seguindo aparencia do SO (sistema_escuro={sistema_escuro})"
    );
}

/// Fora do macOS não há faixa do sistema para configurar (o overlay
/// próprio é quem vale), então é um no-op.
#[cfg(not(target_os = "macos"))]
fn aplicar_barra_sistema_mac(_app: &tauri::AppHandle) {}

/// O estilo do separador da faixa no macOS: `Automatic` é o padrão
/// do AppKit que o Electron deixa intocado (o `wry` força `None` ao
/// criar a webview, suprimindo a linha de 1 px do pé da faixa).
#[cfg(target_os = "macos")]
fn estilo_separador_titlebar_mac() -> objc2_app_kit::NSTitlebarSeparatorStyle {
    objc2_app_kit::NSTitlebarSeparatorStyle::Automatic
}

/// Mantém a faixa nativa opaca e herdando a aparência efetiva do `NSApp`
/// na `NSWindow` principal: sai o `FullSizeContentView` (o conteúdo
/// deixa de ficar sob a faixa, como na janela padrão do Electron),
/// `titlebarAppearsTransparent` fica desligado, `appearance` em `None`
/// (o AppKit atualiza a barra sozinho ao alternar Light/Dark no SO,
/// sem precisar de observador de `AppleInterfaceThemeChangedNotification`
/// ) e `titlebarSeparatorStyle = Automatic` devolve a linha separadora
/// de 1 px que o `wry` suprime com `None`.
#[cfg(target_os = "macos")]
fn configurar_barra_sistema_mac(janela: &tauri::WebviewWindow, config: ConfigBarraMac) {
    use objc2_app_kit::NSAppearanceCustomization;
    let Ok(ponteiro) = janela.ns_window() else {
        diag!("[casca-barra] mac sem NSWindow para configurar a faixa do sistema");
        return;
    };
    let ns_window: &objc2_app_kit::NSWindow =
        unsafe { &*ponteiro.cast::<objc2_app_kit::NSWindow>() };
    let mut mascara = ns_window.styleMask();
    mascara &= !objc2_app_kit::NSWindowStyleMask::FullSizeContentView;
    ns_window.setStyleMask(mascara);
    ns_window.setTitlebarAppearsTransparent(config.titlebar_transparente);
    ns_window.setAppearance(None);
    ns_window.setTitlebarSeparatorStyle(estilo_separador_titlebar_mac());
}

/// Desliga as decorações do SO quando a barra própria vale (o
/// `titleBarStyle: 'hidden'` fiel); no macOS mantém a faixa opaca do
/// sistema seguindo a aparência do SO e com `SUMMA_SYSTEM_TITLEBAR=1`
/// fora dele nada muda. Chamado no `setup` da casca real, antes da
/// primeira pintura.
pub fn aplicar_decoracoes(app: &tauri::AppHandle) {
    if barra_escura_fixa(std::env::consts::OS) {
        aplicar_barra_sistema_mac(app);
        return;
    }
    if !usa_overlay_agora() {
        diag!("[casca-barra] modo=system (barra do SO mantida)");
        return;
    }
    match janela_principal(app) {
        Some(janela) => match janela.set_decorations(false) {
            Ok(()) => diag!("[casca-barra] modo=overlay decoracoes=off"),
            Err(erro) => diag!("[casca-barra] decoracoes=off recusado: {erro}"),
        },
        None => diag!("[casca-barra] modo=overlay sem janela principal"),
    }
}

/// O modo da barra para o shim (`--mesa-titlebar=` do preload fiel):
/// o shim o lê antes de o renderer ligar a faixa própria.
#[tauri::command]
pub fn casca_barra_modo() -> &'static str {
    modo_agora()
}

/// `title-bar-overlay` fiel: confere e guarda a cor/altura dos botões.
/// Com a barra do sistema ou sem janela, devolve `{ok:false}` sem
/// conferir (o `enabled` do handler fiel); inválido, o erro fiel.
#[tauri::command]
pub fn casca_barra_overlay(
    app: tauri::AppHandle,
    color: String,
    symbol_color: String,
    height: i64,
) -> Result<ValorBarra, String> {
    if !usa_overlay_agora() || janela_principal(&app).is_none() {
        return Ok(ValorBarra { ok: false });
    }
    let overlay = overlay_de(&color, &symbol_color, height)?;
    diag!(
        "[casca-barra] overlay cor={} simbolos={} altura={}",
        overlay.color, overlay.symbol_color, overlay.height
    );
    if let Ok(mut guardado) = OVERLAY_ATUAL.lock() {
        *guardado = Some(overlay);
    }
    Ok(ValorBarra { ok: true })
}

/// Impede reentrada no `popup_menu_at` enquanto um popup já está aberto:
/// no Linux, `muda::Menu::show_context_menu_for_gtk_window` segura
/// `RefCell<PlatformMenu>::borrow_mut()` durante o loop
/// `gtk::main_iteration()`, então qualquer segunda entrada no mesmo
/// `Menu` (outro clique no ≡, tecla Alt ou `app.set_menu`) dispara
/// panic `RefCell already borrowed` no trampoline FFI do WebKitGTK e
/// aborta o processo.
static MENU_POPUP_ABERTO: AtomicBool = AtomicBool::new(false);

struct GuardaMenuPopup {
    flag: &'static AtomicBool,
}

impl GuardaMenuPopup {
    fn tentar_entrar() -> Option<Self> {
        Self::tentar_entrar_em(&MENU_POPUP_ABERTO)
    }

    fn tentar_entrar_em(flag: &'static AtomicBool) -> Option<Self> {
        flag.compare_exchange(false, true, Ordering::AcqRel, Ordering::Acquire)
            .ok()
            .map(|_| Self { flag })
    }
}

impl Drop for GuardaMenuPopup {
    fn drop(&mut self) {
        self.flag.store(false, Ordering::Release);
    }
}

/// Diz se `casca_barra_menu` está dentro do loop modal de popup.
pub fn menu_popup_aberto() -> bool {
    MENU_POPUP_ABERTO.load(Ordering::Acquire)
}

#[cfg(target_os = "linux")]
fn menus_do_popup(menu: gtk::Menu) -> Vec<gtk::Menu> {
    use gtk::prelude::*;
    let mut menus = vec![menu];
    let mut indice = 0;
    while let Some(menu) = menus.get(indice) {
        let submenus = menu.children().into_iter().filter_map(|item| {
            item.downcast::<gtk::MenuItem>().ok()?.submenu()?.downcast::<gtk::Menu>().ok()
        });
        menus.extend(submenus);
        indice += 1;
    }
    menus
}

#[cfg(target_os = "linux")]
fn popup_gtk(
    janela: &tauri::WebviewWindow,
    menu: &tauri::menu::Menu<tauri::Wry>,
    posicao: tauri::Position,
) -> (tauri::Result<()>, bool) {
    use gtk::prelude::*;
    use std::{cell::{Cell, RefCell}, rc::Rc};

    let recarregar = Rc::new(Cell::new(false));
    let conexoes = Rc::new(RefCell::new(Vec::new()));
    if let Ok(gtk) = janela.gtk_window() {
        let conexoes = Rc::downgrade(&conexoes);
        let recarregar = Rc::clone(&recarregar);
        // O muda anexa o GtkMenu à janela antes de entrar no loop modal.
        gtk::glib::idle_add_local_once(move || {
            let Some(conexoes) = conexoes.upgrade() else { return };
            let Some(raiz) = gtk::Menu::for_attach_widget(&gtk).into_iter()
                .filter_map(|widget| widget.downcast::<gtk::Menu>().ok())
                .find(|menu| menu.is_mapped()) else { return };
            for menu in menus_do_popup(raiz.clone()) {
                let raiz = raiz.downgrade();
                let recarregar = Rc::clone(&recarregar);
                let id = menu.connect_key_press_event(move |_, tecla| {
                    use gtk::glib::Propagation;
                    if crate::menu::acao_do_evento_gtk(tecla) != Some("menu:reload") {
                        return Propagation::Proceed;
                    }
                    let Some(raiz) = raiz.upgrade() else { return Propagation::Proceed };
                    recarregar.set(true);
                    raiz.cancel();
                    Propagation::Stop
                });
                conexoes.borrow_mut().push((menu, id));
            }
        });
    }
    let resultado = janela.popup_menu_at(menu, posicao);
    for (menu, id) in conexoes.take() {
        menu.disconnect(id);
    }
    (resultado, recarregar.get())
}

/// `title-bar-menu` fiel: abre o menu do app na posição do ≡ (CSS px
/// da viewport, relativos ao canto da janela). Sem menu, sem janela ou
/// com outro popup já aberto, `{ok:false}`; as coordenadas são
/// arredondadas e presas em zero, como o `popup` fiel
/// (`title-bar-host.cjs:71`).
#[tauri::command]
pub fn casca_barra_menu(app: tauri::AppHandle, x: f64, y: f64) -> Result<ValorBarra, String> {
    let Some(guarda) = GuardaMenuPopup::tentar_entrar() else {
        diag!("[casca-barra] menu já aberto; abertura reentrante ignorada");
        return Ok(ValorBarra { ok: false });
    };
    let Some(janela) = janela_principal(&app) else {
        return Ok(ValorBarra { ok: false });
    };
    let Some(menu) = app.menu() else {
        return Ok(ValorBarra { ok: false });
    };
    let posicao = tauri::Position::Logical(tauri::LogicalPosition::new(
        x.round().max(0.0),
        y.round().max(0.0),
    ));
    #[cfg(target_os = "linux")]
    let (resultado, recarregar) = popup_gtk(&janela, &menu, posicao);
    #[cfg(not(target_os = "linux"))]
    let resultado = janela.popup_menu_at(&menu, posicao);
    drop(guarda);
    crate::menu::aplicar_atualizacao_pendente(&app);
    resultado.map_err(|erro| format!("casca_barra_menu: o menu recusou abrir em ({x}, {y}): {erro}"))?;
    diag!("[casca-barra] menu aberto em x={} y={}", x.round(), y.round());
    #[cfg(target_os = "linux")]
    if recarregar {
        crate::menu::tratar_clique(&app, "menu:reload");
    }
    Ok(ValorBarra { ok: true })
}

/// Os três botões da barra própria (o SO os desenhava no overlay
/// fiel). `fechar` pede o fechamento normal — o `CloseRequested`
/// dispara o flush da UI antes, como o botão do SO.
#[tauri::command]
pub fn casca_janela_controle(app: tauri::AppHandle, acao: String) -> Result<(), String> {
    let janela = janela_principal(&app)
        .ok_or_else(|| "casca_janela_controle: nenhuma janela principal; esperado a janela aberta.".to_string())?;
    match acao.as_str() {
        "minimizar" => janela
            .minimize()
            .map_err(|erro| format!("casca_janela_controle: minimizar recusado: {erro}")),
        "maximizar" => {
            let maximizada = janela
                .is_maximized()
                .map_err(|erro| format!("casca_janela_controle: ler maximizada recusado: {erro}"))?;
            let resultado = if maximizada {
                janela.unmaximize()
            } else {
                janela.maximize()
            };
            resultado.map_err(|erro| format!("casca_janela_controle: maximizar recusado: {erro}"))
        }
        "fechar" => janela
            .close()
            .map_err(|erro| format!("casca_janela_controle: fechar recusado: {erro}")),
        outra => Err(format!(
            "casca_janela_controle: recebido ação {outra:?}; esperado \"minimizar\", \"maximizar\" ou \"fechar\"."
        )),
    }
}

#[cfg(test)]
mod testes_barra_titulo {
    use super::*;

    #[test]
    fn overlay_no_windows_e_linux_sistema_no_mac_e_no_escape() {
        // Espelho de `title-bar-host.test.mjs` da 1.5.3.
        assert!(usa_overlay("win32", false));
        assert!(usa_overlay("windows", false));
        assert!(usa_overlay("linux", false));
        assert!(!usa_overlay("darwin", false));
        assert!(!usa_overlay("macos", false));
        assert!(!usa_overlay("linux", true));
        assert!(!usa_overlay("windows", true));
    }

    #[test]
    fn faixa_opaca_do_sistema_so_no_macos() {
        // No macOS a janela usa a moldura opaca do SO (sem FullSizeContentView).
        assert!(barra_escura_fixa("macos"));
        assert!(barra_escura_fixa("darwin"));
        assert!(!barra_escura_fixa("windows"));
        assert!(!barra_escura_fixa("win32"));
        assert!(!barra_escura_fixa("linux"));
    }

    #[test]
    fn config_barra_mac_segue_aparencia_do_so_no_claro_e_no_escuro() {
        // Fiel 1.5.3 (`title-bar-host.cjs:21-24,33-36` + `main.cjs:181`):
        // sem `nativeTheme.themeSource`, sem forçar DarkAqua nem cor RGB fixa.
        let claro = config_barra_mac(false);
        let escuro = config_barra_mac(true);
        let esperado = ConfigBarraMac {
            titlebar_transparente: false,
            aparencia_fixa: None,
            cor_fundo_forcada: None,
        };
        assert_eq!(claro, esperado);
        assert_eq!(escuro, esperado);
    }

    #[test]
    fn barra_titulo_nao_pina_dark_aqua_incondicionalmente() {
        let fonte = include_str!("barra_titulo.rs");
        let codigo = fonte.split("#[cfg(test)]").next().unwrap_or(fonte);
        let corpo = codigo
            .lines()
            .filter(|linha| {
                let trim = linha.trim_start();
                !trim.starts_with("//") && !trim.starts_with('*') && !trim.starts_with("/*")
            })
            .collect::<Vec<_>>()
            .join("\n");
        let nome_proibido = concat!("NSAppearanceName", "DarkAqua");
        assert!(
            !corpo.contains(nome_proibido),
            "barra_titulo.rs não pode pinar {nome_proibido} no código de produção"
        );
        assert!(
            !corpo.contains("COR_BARRA_MACOS_ESCURA"),
            "barra_titulo.rs não pode forçar COR_BARRA_MACOS_ESCURA"
        );
        assert!(
            corpo.contains("setTitlebarAppearsTransparent(config.titlebar_transparente)"),
            "barra_titulo.rs deve aplicar titlebar_transparente da config (false)"
        );
        assert!(
            corpo.contains("setAppearance(None)"),
            "barra_titulo.rs deve herdar a aparência efetiva do NSApp"
        );
        assert!(
            corpo.contains("setTitlebarSeparatorStyle(estilo_separador_titlebar_mac())"),
            "barra_titulo.rs deve restaurar o separador da titlebar suprimido pelo wry"
        );
    }

    #[cfg(target_os = "macos")]
    #[test]
    fn separador_da_titlebar_volta_ao_padrao_do_appkit() {
        // O wry grava `NSTitlebarSeparatorStyle::None`; o Electron padrão
        // deixa o AppKit desenhar a linha de 1 px (Automatic).
        assert_eq!(
            estilo_separador_titlebar_mac(),
            objc2_app_kit::NSTitlebarSeparatorStyle::Automatic
        );
    }

    #[test]
    fn altura_extra_da_moldura_e_a_diferenca_sem_negativo() {
        // 795pt de moldura × 763pt de conteúdo a 2× = 64 px de faixa.
        assert_eq!(altura_extra_da_moldura(1590, 1526), 64);
        assert_eq!(altura_extra_da_moldura(1526, 1526), 0);
        assert_eq!(altura_extra_da_moldura(1526, 1590), 0);
    }

    #[test]
    fn modo_agora_reflete_a_plataforma() {
        let esperado = if cfg!(target_os = "macos") { "system" } else { "overlay" };
        assert_eq!(modo_agora(), esperado);
    }

    #[test]
    fn overlay_valido_passa_e_borda_tambem() {
        assert_eq!(
            overlay_de("#191919", "#EEEEEE", 43).unwrap(),
            OverlayTitulo {
                color: "#191919".to_string(),
                symbol_color: "#EEEEEE".to_string(),
                height: 43,
            }
        );
        assert!(overlay_de("#abcdef", "#ABCDEF", 24).is_ok());
        assert!(overlay_de("#abcdef", "#ABCDEF", 80).is_ok());
    }

    #[test]
    fn overlay_invalido_recusa_com_o_recebido_e_o_esperado() {
        let erro = overlay_de("red", "#000000", 43).unwrap_err();
        assert!(erro.contains("cor inválida") && erro.contains("\"red\""), "erro: {erro}");
        let erro = overlay_de("#000000", "#000", 43).unwrap_err();
        assert!(erro.contains("cor dos botões inválida"), "erro: {erro}");
        let erro = overlay_de("#000000", "#000000", 400).unwrap_err();
        assert!(erro.contains("altura inválida") && erro.contains("400"), "erro: {erro}");
        assert!(overlay_de("#000000", "#000000", 23).is_err());
        assert!(overlay_de("#000000", "#000000", 81).is_err());
        assert!(overlay_de("", "#000000", 43).is_err());
        assert!(overlay_de("#00000g", "#000000", 43).is_err());
    }

    #[test]
    fn padrao_fiel_ate_o_renderer_mandar() {
        let padrao = overlay_padrao();
        assert_eq!((padrao.color.as_str(), padrao.symbol_color.as_str(), padrao.height), ("#f7f7f7", "#1f1f1f", 44));
        assert_eq!(overlay_atual(), padrao);
    }

    #[test]
    fn guarda_popup_bloqueia_reentrada_e_libera_ao_sair() {
        static FLAG: AtomicBool = AtomicBool::new(false);
        let primeira = GuardaMenuPopup::tentar_entrar_em(&FLAG);
        assert!(primeira.is_some());
        assert!(FLAG.load(Ordering::Acquire));
        assert!(GuardaMenuPopup::tentar_entrar_em(&FLAG).is_none());
        drop(primeira);
        assert!(!FLAG.load(Ordering::Acquire));
        assert!(GuardaMenuPopup::tentar_entrar_em(&FLAG).is_some());
        assert!(!FLAG.load(Ordering::Acquire));
    }

    #[test]
    fn guarda_popup_libera_mesmo_em_unwind() {
        static FLAG: AtomicBool = AtomicBool::new(false);
        let res = std::panic::catch_unwind(|| {
            let _guarda = GuardaMenuPopup::tentar_entrar_em(&FLAG).unwrap();
            assert!(FLAG.load(Ordering::Acquire));
            panic!("falha simulada dentro do popup");
        });
        assert!(res.is_err());
        assert!(!FLAG.load(Ordering::Acquire));
        assert!(GuardaMenuPopup::tentar_entrar_em(&FLAG).is_some());
    }
}
