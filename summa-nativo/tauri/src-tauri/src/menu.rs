//! Menu nativo do SO (B.9), porte do `desk/desk-menu.cjs` da 1.5.3: os
//! mesmos itens, na mesma ordem, com os accelerators remapeados pelo editor
//! de atalhos (o mapa `menu` do `setKeymap` do renderer). Cada item custom
//! emite o mesmo evento que o `webContents.send` fiel emitia, e o shim liga
//! esses eventos aos `onMenu*` que o renderer copiado escuta.
//!
//! B.11 N36: no Windows e no Linux a barra do menu nasce escondida e a tecla
//! Alt alterna mostrar/esconder, como o `autoHideMenuBar` do Electron
//! (`mainWindowMenuBar` fiel em `desk-menu.cjs:122`). O Tauri não entrega
//! teclado ao Rust (`WindowEvent` sem variante de tecla), então o shim
//! escuta o `keydown` no webview e chama `casca_menu_alternar`; a decisão é
//! a função pura [`proximo_menu_visivel`] e a aplicação é
//! `hide_menu`/`show_menu` da janela chamadora. No macOS o menu fica sempre
//! visível (e as três funções do Tauri são no-op lá).

use serde::Deserialize;
use std::collections::HashMap;
use std::sync::Mutex;

/// Padrões dos accelerators que existem no menu nativo (o `MENU_ACCEL` fiel).
pub const ACCEL_PADRAO: [(&str, Option<&str>); 7] = [
    ("command-palette", Some("CmdOrCtrl+K")),
    ("check", Some("CmdOrCtrl+Shift+C")),
    ("ggb-check", Some("CmdOrCtrl+Shift+G")),
    ("chat-toggle", Some("CmdOrCtrl+\\")),
    ("help", Some("CmdOrCtrl+/")),
    ("settings", Some("CmdOrCtrl+,")),
    ("stop", None),
];

const MODS_ACCEL: [&str; 11] = [
    "CmdOrCtrl", "Cmd", "Command", "Ctrl", "Control", "Alt", "Option", "AltGr", "Shift", "Super", "Meta",
];

/// Diz se um accelerator do Electron é aceitável (o `validAccelerator` fiel):
/// até 3 modificadores conhecidos, sem repetir, e uma tecla válida.
pub fn accelerator_valido(valor: &str) -> bool {
    /* O comprimento fiel conta caracteres (o `length` JS), não bytes: um
       accelerator com tecla multibyte como `CmdOrCtrl+ç` vale (P2-8). */
    if valor.is_empty() || valor.chars().count() > 40 {
        return false;
    }
    let partes: Vec<&str> = valor.split('+').collect();
    let Some(tecla) = partes.last() else { return false };
    if !tecla_valida(tecla) {
        return false;
    }
    let mods = &partes[..partes.len() - 1];
    if mods.len() > 3 {
        return false;
    }
    let mut vistos: Vec<&str> = Vec::new();
    mods.iter().all(|m| MODS_ACCEL.contains(m) && {
        if vistos.contains(m) {
            false
        } else {
            vistos.push(m);
            true
        }
    })
}

fn tecla_valida(tecla: &str) -> bool {
    /* Um caractere, não um byte (P2-8): a regex fiel aceita qualquer
       caractere não-espaço que não seja `+` (`desk-menu.cjs:19`). */
    if tecla.chars().count() == 1 {
        return !tecla.chars().next().is_some_and(|c| c.is_whitespace()) && tecla != "+";
    }
    match tecla {
        "Plus" | "Space" | "Enter" | "Return" | "Escape" | "Esc" | "Tab" | "Backspace" | "Delete" | "Up"
        | "Down" | "Left" | "Right" | "Home" | "End" | "PageUp" | "PageDown" => true,
        _ => {
            // F1..F24
            tecla
                .strip_prefix('F')
                .and_then(|n| n.parse::<u32>().ok())
                .is_some_and(|n| (1..=24).contains(&n) && n.to_string() == tecla[1..])
        }
    }
}

/// Limpa o mapa vindo do renderer (o `normalizeKeymap` fiel): só ids do menu,
/// accelerator válido ou `null` (sem atalho), até 40 chaves. O mapa chega
/// como objeto JSON com a ordem de envio do shim (feature `preserve_order`
/// do serde_json): o corte em 40 segue a ordem de inserção, como o
/// `Object.entries` fiel (P2-9) — antes era `HashMap`, cuja ordem de hash
/// escolhia quais chaves caíam na borda.
pub fn normalizar_mapa_menu(
    bruto: &serde_json::Map<String, serde_json::Value>,
) -> HashMap<String, Option<String>> {
    let mut limpo = HashMap::new();
    for (id, valor) in bruto.iter().take(40) {
        if !ACCEL_PADRAO.iter().any(|(padrao, _)| padrao == id) {
            continue;
        }
        match valor {
            serde_json::Value::Null => {
                limpo.insert(id.clone(), None);
            }
            serde_json::Value::String(texto) if accelerator_valido(texto) => {
                limpo.insert(id.clone(), Some(texto.clone()));
            }
            _ => {}
        }
    }
    limpo
}

/// Diz se o menu nasce escondido nesta plataforma (o
/// `mainWindowMenuBar` fiel, `desk-menu.cjs:122`: `autoHideMenuBar` fora
/// do macOS). Aceita os nomes do `process.platform` fiel (`win32`,
/// `linux`, `darwin`) e os do `std::env::consts::OS` do Tauri
/// (`windows`, `linux`, `macos`).
pub fn menu_nasce_escondido(plataforma: &str) -> bool {
    !matches!(plataforma, "macos" | "darwin")
}

/// O próximo estado visível do menu (B.11 N36), pura: no macOS o menu é
/// sempre visível; fora dele, só a tecla `Alt` alterna — qualquer outra
/// tecla mantém o estado atual.
pub fn proximo_menu_visivel(visivel_atual: bool, tecla: &str, plataforma: &str) -> bool {
    if !menu_nasce_escondido(plataforma) {
        return true;
    }
    if tecla == "Alt" {
        !visivel_atual
    } else {
        visivel_atual
    }
}

/// A visibilidade desejada do menu por janela (o estado que o
/// `autoHideMenuBar` guardava no SO no Electron). Janela sem registro
/// vale o nascimento da plataforma: escondida no Windows/Linux, visível
/// no macOS.
static MENU_VISIVEL: Mutex<Option<HashMap<String, bool>>> = Mutex::new(None);

fn visivel_guardado(rotulo: &str) -> bool {
    let mapa = MENU_VISIVEL.lock().unwrap_or_else(|e| e.into_inner());
    mapa.as_ref()
        .and_then(|m| m.get(rotulo))
        .copied()
        .unwrap_or_else(|| !menu_nasce_escondido(std::env::consts::OS))
}

fn guardar_visivel(rotulo: &str, visivel: bool) {
    let mut mapa = MENU_VISIVEL.lock().unwrap_or_else(|e| e.into_inner());
    mapa.get_or_insert_with(HashMap::new)
        .insert(rotulo.to_string(), visivel);
}

/// Aplica a visibilidade guardada à janela (esconder no Windows/Linux
/// quando ela nasce ou foi escondida pelo Alt; no macOS é no-op do
/// Tauri e a guarda já devolve visível). Chamado ao instalar o menu
/// para a barra renascer escondida a cada remontagem.
fn aplicar_visibilidade_guardada(janela: &tauri::WebviewWindow) {
    if visivel_guardado(janela.label()) {
        return;
    }
    match janela.hide_menu() {
        Ok(()) => eprintln!("[casca-menu] barra escondida janela={}", janela.label()),
        Err(erro) => eprintln!(
            "[casca-menu] esconder a barra recusado janela={}: {erro}",
            janela.label()
        ),
    }
}

/// Alterna a barra do menu com a tecla Alt (chamado pelo shim a cada
/// `keydown` de Alt sem repetição). Devolve a visibilidade resultante;
/// tecla que não alterna devolve o estado atual sem tocar a janela.
#[tauri::command]
pub fn casca_menu_alternar(
    janela: tauri::WebviewWindow,
    tecla: String,
) -> Result<bool, String> {
    if tecla.trim().is_empty() {
        return Err(format!(
            "casca_menu_alternar: recebido tecla {tecla:?}; esperado nome de tecla não vazio (ex.: \"Alt\")."
        ));
    }
    let rotulo = janela.label().to_string();
    let atual = visivel_guardado(&rotulo);
    if crate::barra_titulo::menu_popup_aberto() {
        return Ok(atual);
    }
    let proximo = proximo_menu_visivel(atual, &tecla, std::env::consts::OS);
    if proximo == atual {
        return Ok(atual);
    }
    let aplicada = if proximo {
        janela.show_menu()
    } else {
        janela.hide_menu()
    };
    aplicada.map_err(|erro| {
        format!(
            "casca_menu_alternar: recebido tecla {tecla:?} na janela {rotulo}; esperado menu {}: {erro}",
            if proximo { "visível" } else { "escondido" }
        )
    })?;
    guardar_visivel(&rotulo, proximo);
    eprintln!("[casca-menu] alternado tecla={tecla} janela={rotulo} visivel={proximo}");
    Ok(proximo)
}

/// O pedido do shim ao montar o menu: mapa de accelerators, rótulos já no
/// idioma da tela (catálogo do renderer, via shim) e a flag do Conferir.
#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PedidoMenu {
    /* Objeto JSON na ordem de envio (ver `normalizar_mapa_menu`, P2-9). */
    pub mapa: serde_json::Map<String, serde_json::Value>,
    pub rotulos: HashMap<String, String>,
    pub conferir: bool,
    pub capturar_disponivel: bool,
    pub conferir_app: Option<String>,
}

fn rotulo<'a>(pedido: &'a PedidoMenu, chave: &str, padrao: &'a str) -> &'a str {
    pedido.rotulos.get(chave).map(|s| s.as_str()).unwrap_or(padrao)
}

/// Accelerator do Recarregar (P2-2): o papel `reload` do Electron nasce com
/// `CmdOrCtrl+R` e não é remapeável (fora do `MENU_ACCEL` fiel), então é
/// fixo como na 1.5.3 — antes o item custom nascia sem accelerator nenhum.
pub const ACCEL_RECARREGAR: &str = "CmdOrCtrl+R";

/* Rótulos do menu inicial nos dois idiomas (P2-4): o menu nasce já no
   idioma resolvido em vez dos fallbacks PT, como o `buildMenu` fiel no
   boot. As tabelas espelham `ROTULOS_MENU_PT/EN` do shim e são conferidas
   contra os catálogos em `testes_menu::rotulos_iniciais_iguam_os_catalogos`. */
pub const ROTULOS_MENU_PT_RUST: [(&str, &str); 23] = [
    ("menu.aboutApp", "Sobre a Summa"),
    ("menu.settingsItem", "Configurações…"),
    ("menu.role.quit", "Sair da Summa"),
    ("menu.edit", "Editar"),
    ("menu.role.undo", "Desfazer"),
    ("menu.role.redo", "Refazer"),
    ("menu.role.cut", "Recortar"),
    ("menu.role.copy", "Copiar"),
    ("menu.role.paste", "Colar"),
    ("menu.role.selectAll", "Selecionar tudo"),
    ("chrome.study", "Estudar"),
    ("menu.check", "Conferir {app}"),
    ("menu.checkGeogebra", "Conferir GeoGebra"),
    ("menu.toggleTutor", "Alternar tutor"),
    ("menu.stop", "Parar"),
    ("menu.view", "Visualizar"),
    ("menu.palette", "Buscar ações…"),
    ("menu.role.reload", "Recarregar"),
    ("menu.role.togglefullscreen", "Tela cheia"),
    ("menu.window", "Janela"),
    ("menu.help", "Ajuda"),
    ("menu.guide", "Guia da Summa"),
    ("menu.about", "Sobre"),
];

pub const ROTULOS_MENU_EN_RUST: [(&str, &str); 23] = [
    ("menu.aboutApp", "About Summa"),
    ("menu.settingsItem", "Settings…"),
    ("menu.role.quit", "Quit Summa"),
    ("menu.edit", "Edit"),
    ("menu.role.undo", "Undo"),
    ("menu.role.redo", "Redo"),
    ("menu.role.cut", "Cut"),
    ("menu.role.copy", "Copy"),
    ("menu.role.paste", "Paste"),
    ("menu.role.selectAll", "Select All"),
    ("chrome.study", "Study"),
    ("menu.check", "Check {app}"),
    ("menu.checkGeogebra", "Check GeoGebra"),
    ("menu.toggleTutor", "Toggle tutor"),
    ("menu.stop", "Stop"),
    ("menu.view", "View"),
    ("menu.palette", "Search actions…"),
    ("menu.role.reload", "Reload"),
    ("menu.role.togglefullscreen", "Toggle Full Screen"),
    ("menu.window", "Window"),
    ("menu.help", "Help"),
    ("menu.guide", "Summa guide"),
    ("menu.about", "About"),
];

/// Os rótulos do menu inicial no idioma resolvido (`en` escolhe o EN; o
/// resto fica no PT, a mesma regra dos textos do Conferir).
pub fn rotulos_do_idioma(idioma: &str) -> HashMap<String, String> {
    let tabela: &[(&str, &str); 23] = if idioma == "en" {
        &ROTULOS_MENU_EN_RUST
    } else {
        &ROTULOS_MENU_PT_RUST
    };
    tabela.iter().map(|(chave, texto)| ((*chave).to_string(), (*texto).to_string())).collect()
}

/// Accelerator efetivo de um id: o remapeado quando presente, senão o padrão.
fn accel_de(mapa: &HashMap<String, Option<String>>, id: &str) -> Option<String> {
    if id == "reload" {
        return Some(ACCEL_RECARREGAR.to_string());
    }
    if let Some(remap) = mapa.get(id) {
        return remap.clone();
    }
    ACCEL_PADRAO
        .iter()
        .find(|(padrao, _)| *padrao == id)
        .and_then(|(_, accel)| *accel)
        .map(|s| s.to_string())
}

/// Monta o menu nativo completo no padrão fiel e o instala no app.
/// Devolve o número de accelerators aplicados (para o log de prova).
pub fn instalar_menu(app: &tauri::AppHandle, pedido: &PedidoMenu) -> Result<usize, String> {
    instalar_menu_interno(app, pedido).map_err(|e| format!("casca_menu: montar/instalar o menu falhou: {e}"))
}

fn instalar_menu_interno(
    app: &tauri::AppHandle,
    pedido: &PedidoMenu,
) -> Result<usize, tauri::Error> {
    use tauri::menu::{Menu, MenuItemBuilder, PredefinedMenuItem, SubmenuBuilder};

    let mapa = normalizar_mapa_menu(&pedido.mapa);
    let mut aplicados = 0usize;
    let mut item = |id: &str, texto: &str, ligado: bool| {
        let mut builder = MenuItemBuilder::new(texto).id(id).enabled(ligado);
        if let Some(accel) = accel_de(&mapa, id.split(':').nth(1).unwrap_or(id)) {
            builder = builder.accelerator(accel);
            aplicados += 1;
        }
        builder.build(app)
    };

    let conferir_rotulo = rotulo(pedido, "menu.check", "Conferir {app}")
        .replace("{app}", pedido.conferir_app.as_deref().unwrap_or("Xournal++"));
    let mut estudar = SubmenuBuilder::new(app, rotulo(pedido, "chrome.study", "Estudar"));
    if pedido.conferir {
        estudar = estudar.item(&item("menu:check", &conferir_rotulo, pedido.capturar_disponivel)?);
    }
    estudar = estudar
        .item(&item("menu:ggb-check", rotulo(pedido, "menu.checkGeogebra", "Conferir GeoGebra"), true)?)
        .item(&item("menu:chat-toggle", rotulo(pedido, "menu.toggleTutor", "Alternar tutor"), true)?)
        .item(&item("menu:stop", rotulo(pedido, "menu.stop", "Parar"), true)?);

    let eh_mac = cfg!(target_os = "macos");

    let mut app_menu = SubmenuBuilder::new(app, "Summa")
        .item(&item("menu:about-app", rotulo(pedido, "menu.aboutApp", "Sobre a Summa"), true)?)
        .item(&item("menu:settings", rotulo(pedido, "menu.settingsItem", "Configurações…"), true)?)
        .item(&PredefinedMenuItem::separator(app)?);
    if eh_mac {
        app_menu = app_menu
            .item(&PredefinedMenuItem::hide(app, None)?)
            .item(&PredefinedMenuItem::hide_others(app, None)?)
            .item(&PredefinedMenuItem::show_all(app, None)?)
            .item(&PredefinedMenuItem::separator(app)?);
    }
    app_menu = app_menu.item(&PredefinedMenuItem::quit(
        app,
        Some(rotulo(pedido, "menu.role.quit", "Sair da Summa")),
    )?);

    let separador = PredefinedMenuItem::separator(app)?;
    let editar = SubmenuBuilder::new(app, rotulo(pedido, "menu.edit", "Editar"))
        .item(&PredefinedMenuItem::undo(app, Some(rotulo(pedido, "menu.role.undo", "Desfazer")))?)
        .item(&PredefinedMenuItem::redo(app, Some(rotulo(pedido, "menu.role.redo", "Refazer")))?)
        .item(&separador)
        /* Ordem fiel do Editar: Recortar, Copiar, Colar (P2-1). */
        .item(&PredefinedMenuItem::cut(app, Some(rotulo(pedido, "menu.role.cut", "Recortar")))?)
        .item(&PredefinedMenuItem::copy(app, Some(rotulo(pedido, "menu.role.copy", "Copiar")))?)
        .item(&PredefinedMenuItem::paste(app, Some(rotulo(pedido, "menu.role.paste", "Colar")))?)
        .item(&PredefinedMenuItem::select_all(
            app,
            Some(rotulo(pedido, "menu.role.selectAll", "Selecionar tudo")),
        )?);

    let mut visual = SubmenuBuilder::new(app, rotulo(pedido, "menu.view", "Visualizar"))
        .item(&item("menu:command-palette", rotulo(pedido, "menu.palette", "Buscar ações…"), true)?)
        .item(&PredefinedMenuItem::separator(app)?)
        .item(&item("menu:reload", rotulo(pedido, "menu.role.reload", "Recarregar"), true)?)
        .item(&PredefinedMenuItem::fullscreen(
            app,
            Some(rotulo(pedido, "menu.role.togglefullscreen", "Tela cheia")),
        )?);
    if cfg!(target_os = "macos") {
        /* F5: no macOS a fiel mostra DOIS "Tela cheia" (o 🌐F do papel e
           o ⌃⌘F) — medido na captura do menu 1.5.3. O segundo é item
           custom com o accelerator fixo do papel; o clique alterna a
           tela cheia em tratar_clique. Fora do macOS a fiel tem um só. */
        let tela_cheia = MenuItemBuilder::new(rotulo(pedido, "menu.role.togglefullscreen", "Tela cheia"))
            .id("menu:fullscreen")
            .accelerator("Ctrl+Cmd+F")
            .enabled(true)
            .build(app)?;
        visual = visual.item(&tela_cheia);
    }

    let app_menu = app_menu.build()?;
    let editar = editar.build()?;
    let estudar = estudar.build()?;
    let visual = visual.build()?;
    let ajuda = SubmenuBuilder::new(app, rotulo(pedido, "menu.help", "Ajuda"))
        .item(&item("menu:help", rotulo(pedido, "menu.guide", "Guia da Summa"), true)?)
        .item(&item("menu:about", rotulo(pedido, "menu.about", "Sobre"), true)?)
        .build()?;

    let janela_menu = if eh_mac {
        Some(
            SubmenuBuilder::new(app, rotulo(pedido, "menu.window", "Janela"))
                .item(&PredefinedMenuItem::minimize(app, None)?)
                .item(&PredefinedMenuItem::zoom(app, None)?)
                .item(&PredefinedMenuItem::separator(app)?)
                .item(&PredefinedMenuItem::close_window(app, None)?)
                .item(&PredefinedMenuItem::separator(app)?)
                .item(&PredefinedMenuItem::bring_all_to_front(app, None)?)
                .build()?,
        )
    } else {
        None
    };

    // Os submenus na ordem fiel; with_items toma referências a eles.
    let mut itens_menu: Vec<&dyn tauri::menu::IsMenuItem<_>> =
        vec![&app_menu, &editar, &estudar, &visual];
    if let Some(janela) = &janela_menu {
        itens_menu.push(janela);
    }
    itens_menu.push(&ajuda);

    let menu = Menu::with_items(app, &itens_menu)?;
    app.set_menu(menu)?;
    /* B.11 N36: remontar o menu pode repintar a barra; a janela
       principal renasce com a visibilidade guardada (escondida no
       Windows/Linux até o Alt mostrar). */
    use tauri::Manager;
    if let Some(principal) = app.get_webview_window("principal") {
        aplicar_visibilidade_guardada(&principal);
    }
    Ok(aplicados)
}

/// O evento Tauri de um id de menu custom (o `menu-<nome>` que o send fiel
/// emitia com outro canal); `None` para papéis predefinidos do sistema.
pub fn evento_de(id: &str) -> Option<&'static str> {
    match id {
        "menu:check" => Some("casca-menu-check"),
        "menu:ggb-check" => Some("casca-menu-geogebra"),
        "menu:chat-toggle" => Some("casca-menu-chat-toggle"),
        "menu:stop" => Some("casca-menu-stop"),
        "menu:command-palette" => Some("casca-menu-palette"),
        "menu:help" => Some("casca-menu-help"),
        "menu:about" | "menu:about-app" => Some("casca-menu-about"),
        "menu:settings" => Some("casca-menu-settings"),
        _ => None,
    }
}

/// Trata o clique de um item custom no `on_menu_event` do Builder: emite o
/// evento à janela principal (o shim liga ao `onMenu*` fiel). O recarregar
/// é ação da janela, como o papel `reload` do Electron.
pub fn tratar_clique(app: &tauri::AppHandle, id: &str) {
    use tauri::Emitter;
    use tauri::Manager;
    if id == "menu:reload" {
        if let Some(janela) = app.get_webview_window("principal") {
            let _ = janela.eval("location.reload()");
            eprintln!("[casca-menu] recarregar via=eval");
        }
        return;
    }
    if id == "menu:fullscreen" {
        if let Some(janela) = app.get_webview_window("principal") {
            let atual = janela.is_fullscreen().unwrap_or(false);
            let _ = janela.set_fullscreen(!atual);
            eprintln!("[casca-menu] tela cheia alternada para {}", !atual);
        }
        return;
    }
    let Some(evento) = evento_de(id) else { return };
    eprintln!("[casca-menu] clique id={id} evento={evento}");
    let _ = app.emit_to("principal", evento, ());
}

/// Pedido de `casca_menu_atualizar` adiado enquanto `casca_barra_menu`
/// mantém o popup aberto (no Linux, `app.set_menu` chamaria
/// `remove_for_gtk_window` no `muda::Menu` ainda emprestado pelo popup).
static ATUALIZACAO_PENDENTE: Mutex<Option<PedidoMenu>> = Mutex::new(None);

fn guardar_atualizacao_pendente_em(fila: &Mutex<Option<PedidoMenu>>, pedido: PedidoMenu) {
    if let Ok(mut guardado) = fila.lock() {
        *guardado = Some(pedido);
    }
}

fn tomar_atualizacao_pendente_em(fila: &Mutex<Option<PedidoMenu>>) -> Option<PedidoMenu> {
    fila.lock().ok().and_then(|mut guardado| guardado.take())
}

/// Instala o último `PedidoMenu` adiado durante um popup, se houver.
pub fn aplicar_atualizacao_pendente(app: &tauri::AppHandle) {
    let Some(pedido) = tomar_atualizacao_pendente_em(&ATUALIZACAO_PENDENTE) else {
        return;
    };
    match instalar_menu(app, &pedido) {
        Ok(aplicados) => eprintln!(
            "[casca-menu] atualização pendente aplicada accelerators={aplicados} conferir={}",
            pedido.conferir
        ),
        Err(erro) => eprintln!("[casca-menu] atualização pendente falhou: {erro}"),
    }
}

/// Atualiza o menu nativo (chamado pelo shim no boot, a cada `setKeymap`,
/// save de config e troca de idioma — R5, o `onChange: buildMenu` fiel):
/// mapa remapeado + rótulos do idioma corrente.
#[tauri::command]
pub fn casca_menu_atualizar(app: tauri::AppHandle, pedido: PedidoMenu) -> Result<usize, String> {
    if crate::barra_titulo::menu_popup_aberto() {
        guardar_atualizacao_pendente_em(&ATUALIZACAO_PENDENTE, pedido);
        eprintln!("[casca-menu] atualização adiada enquanto o popup do menu está aberto");
        return Ok(0);
    }
    let aplicados = instalar_menu(&app, &pedido)?;
    eprintln!("[casca-menu] atualizado accelerators={aplicados} conferir={}", pedido.conferir);
    Ok(aplicados)
}

#[cfg(test)]
mod testes_menu {
    use super::*;

    fn mapa(de: &[(&str, Option<&str>)]) -> serde_json::Map<String, serde_json::Value> {
        de.iter()
            .map(|(k, v)| {
                (
                    k.to_string(),
                    match v {
                        Some(texto) => serde_json::Value::String(texto.to_string()),
                        None => serde_json::Value::Null,
                    },
                )
            })
            .collect()
    }

    #[test]
    fn validacao_espelha_o_fiel() {
        assert!(accelerator_valido("CmdOrCtrl+K"));
        assert!(accelerator_valido("CmdOrCtrl+Shift+C"));
        assert!(accelerator_valido("CmdOrCtrl+\\"));
        assert!(accelerator_valido("CmdOrCtrl+/"));
        assert!(accelerator_valido("CmdOrCtrl+,"));
        assert!(accelerator_valido("F5"));
        assert!(accelerator_valido("K"), "sem modificador também vale no fiel");
        assert!(!accelerator_valido("CmdOrCtrl+CmdOrCtrl+K"));
        assert!(!accelerator_valido("CmdOrCtrl+A+B+C+D"));
        assert!(!accelerator_valido("Inventado+K"));
        assert!(!accelerator_valido(""));
        assert!(!accelerator_valido("CmdOrCtrl+"));
    }

    #[test]
    fn mapa_limpa_ids_desconhecidos_e_invalidos() {
        let limpo = normalizar_mapa_menu(&mapa(&[
            ("help", Some("F1")),
            ("inventado", Some("F2")),
            ("check", Some("lixo")),
            ("stop", None),
        ]));
        assert_eq!(limpo.get("help").cloned().flatten().as_deref(), Some("F1"));
        assert!(!limpo.contains_key("inventado"));
        assert!(!limpo.contains_key("check"));
        assert_eq!(limpo.get("stop"), Some(&None));
    }

    #[test]
    fn remapeado_manda_e_null_tira() {
        let mapa = normalizar_mapa_menu(&mapa(&[("check", Some("CmdOrCtrl+J")), ("stop", None)]));
        assert_eq!(accel_de(&mapa, "check").as_deref(), Some("CmdOrCtrl+J"));
        assert_eq!(accel_de(&mapa, "stop"), None);
        assert_eq!(accel_de(&mapa, "help").as_deref(), Some("CmdOrCtrl+/"));
    }

    #[test]
    fn todo_padrao_do_menu_eh_valido() {
        for (id, accel) in ACCEL_PADRAO {
            if let Some(a) = accel {
                assert!(accelerator_valido(a), "{id}: {a}");
            }
        }
    }

    #[test]
    fn tecla_multibyte_conta_caractere_nao_byte() {
        /* P2-8: a regex fiel aceita um caractere não-ASCII como tecla. */
        assert!(accelerator_valido("CmdOrCtrl+ç"), "ç vale");
        assert!(accelerator_valido("CmdOrCtrl+€"), "€ vale");
        assert!(accelerator_valido("CmdOrCtrl+α"), "α vale");
        assert!(accelerator_valido("ç"), "tecla sozinha multibyte vale");
        assert!(!accelerator_valido("CmdOrCtrl+ "), "espaço não vale");
    }

    #[test]
    fn teto_de_quarenta_segue_a_ordem_de_envio() {
        /* P2-9: o corte em 40 segue a ordem do objeto, como o
           `Object.entries` fiel — não a ordem de hash. */
        let texto_atras = {
            let mut partes: Vec<String> = (0..40).map(|n| format!("\"k{n:02}\":\"F1\"")).collect();
            partes.push("\"help\":\"F2\"".to_string());
            format!("{{{}}}", partes.join(","))
        };
        let atras: serde_json::Map<String, serde_json::Value> =
            serde_json::from_str(&texto_atras).unwrap();
        assert!(normalizar_mapa_menu(&atras).is_empty(), "a 41ª chave cai fora do teto");
        let texto_frente = {
            let mut partes = vec!["\"help\":\"F2\"".to_string()];
            partes.extend((0..44).map(|n| format!("\"k{n:02}\":\"F1\"")));
            format!("{{{}}}", partes.join(","))
        };
        let frente: serde_json::Map<String, serde_json::Value> =
            serde_json::from_str(&texto_frente).unwrap();
        let limpo = normalizar_mapa_menu(&frente);
        assert_eq!(limpo.get("help").cloned().flatten().as_deref(), Some("F2"));
    }

    #[test]
    fn recarregar_tem_accelerator_fixo_do_papel() {
        /* P2-2: `reload` fora do mapa remapeável, `CmdOrCtrl+R` fixo. */
        assert_eq!(accel_de(&HashMap::new(), "reload").as_deref(), Some("CmdOrCtrl+R"));
        let limpo = normalizar_mapa_menu(&mapa(&[("reload", Some("F5"))]));
        assert!(!limpo.contains_key("reload"), "reload não é remapeável, como na fiel");
        assert_eq!(accel_de(&limpo, "reload").as_deref(), Some("CmdOrCtrl+R"));
    }

    #[test]
    fn rotulos_iniciais_iguam_os_catalogos() {
        /* P2-4: as tabelas do menu inicial são os textos do catálogo 1.5.3. */
        for (idioma, arquivo, tabela) in [
            ("pt-BR", "pt-BR.json", &ROTULOS_MENU_PT_RUST),
            ("en", "en.json", &ROTULOS_MENU_EN_RUST),
        ] {
            let caminho = concat!(env!("CARGO_MANIFEST_DIR"), "/../casca-real/src/locales/");
            let texto = std::fs::read_to_string(format!("{caminho}{arquivo}"))
                .unwrap_or_else(|e| panic!("ler {arquivo}: {e}"));
            let catalogo: serde_json::Value = serde_json::from_str(&texto).unwrap();
            for (chave, esperado) in tabela.iter() {
                assert_eq!(catalogo.get(*chave).and_then(|v| v.as_str()), Some(*esperado), "{idioma}:{chave}");
            }
        }
        assert_eq!(rotulos_do_idioma("en").get("menu.edit").map(|s| s.as_str()), Some("Edit"));
        assert_eq!(rotulos_do_idioma("pt-BR").get("menu.edit").map(|s| s.as_str()), Some("Editar"));
        assert_eq!(rotulos_do_idioma("fr").get("menu.edit").map(|s| s.as_str()), Some("Editar"));
    }

    #[test]
    fn menu_editar_recorta_antes_de_copiar() {
        /* P2-1: a ordem Recortar/Copiar do Editar fiel (cut,copy,paste). */
        let fonte = include_str!("menu.rs");
        let recortar = fonte.find("PredefinedMenuItem::cut").expect("item cut presente");
        let copiar = fonte.find("PredefinedMenuItem::copy").expect("item copy presente");
        assert!(recortar < copiar, "cut antes de copy no menu Editar");
    }

    #[test]
    fn menu_alt_nasce_escondido_no_windows_e_linux_e_visivel_no_macos() {
        // Espelho do `mainWindowMenuBar` fiel (`desk-menu.test.mjs:94`).
        assert!(menu_nasce_escondido("win32"));
        assert!(menu_nasce_escondido("windows"));
        assert!(menu_nasce_escondido("linux"));
        assert!(!menu_nasce_escondido("darwin"));
        assert!(!menu_nasce_escondido("macos"));
        for plataforma in ["win32", "windows", "linux"] {
            let nasce = !menu_nasce_escondido(plataforma);
            assert!(!nasce, "{plataforma}: o menu nasce escondido");
        }
    }

    #[test]
    fn menu_alt_alterna_so_com_alt_e_o_macos_nunca_esconde() {
        for plataforma in ["win32", "windows", "linux"] {
            // Nasce escondido; Alt mostra; Alt de novo esconde.
            let mut visivel = !menu_nasce_escondido(plataforma);
            assert!(!visivel, "{plataforma}: nasce escondido");
            visivel = proximo_menu_visivel(visivel, "Alt", plataforma);
            assert!(visivel, "{plataforma}: Alt mostra");
            visivel = proximo_menu_visivel(visivel, "Alt", plataforma);
            assert!(!visivel, "{plataforma}: Alt de novo esconde");
            // Outras teclas não alternam, nos dois estados.
            for tecla in ["a", "F5", "Escape", "Enter", "alt", "AltGraph"] {
                assert_eq!(
                    proximo_menu_visivel(true, tecla, plataforma),
                    true,
                    "{plataforma}: {tecla} não esconde quem está visível"
                );
                assert_eq!(
                    proximo_menu_visivel(false, tecla, plataforma),
                    false,
                    "{plataforma}: {tecla} não mostra quem está escondido"
                );
            }
        }
        // macOS: sempre visível, com Alt ou sem ele, de qualquer estado.
        for plataforma in ["darwin", "macos"] {
            assert!(proximo_menu_visivel(true, "Alt", plataforma), "{plataforma}");
            assert!(proximo_menu_visivel(false, "Alt", plataforma), "{plataforma}: Alt não esconde no macOS");
            assert!(proximo_menu_visivel(false, "a", plataforma), "{plataforma}");
        }
    }

    #[test]
    fn eventos_cobrem_os_itens_custom() {
        for id in [
            "menu:check",
            "menu:ggb-check",
            "menu:chat-toggle",
            "menu:stop",
            "menu:command-palette",
            "menu:help",
            "menu:about",
            "menu:settings",
        ] {
            assert!(evento_de(id).is_some(), "{id}");
        }
        assert_eq!(evento_de("menu:reload"), None);
        assert_eq!(evento_de("menu:fullscreen"), None);
    }

    #[test]
    fn visualizar_tem_dois_tela_cheia_no_macos() {
        /* F5: a fiel no macOS mostra dois "Tela cheia" no Visualizar
           (🌐F do papel + ⌃⌘F); o segundo é o item custom
           menu:fullscreen DEPOIS do PredefinedMenuItem::fullscreen. */
        let fonte = include_str!("menu.rs");
        let papel = fonte
            .find("PredefinedMenuItem::fullscreen")
            .expect("item de papel fullscreen presente");
        let custom = fonte
            .find("\"menu:fullscreen\"")
            .expect("item custom menu:fullscreen presente");
        assert!(papel < custom, "fullscreen custom depois do papel");
    }

    #[test]
    fn atualizacao_pendente_guarda_o_ultimo_pedido_e_drena_uma_vez() {
        let fila: Mutex<Option<PedidoMenu>> = Mutex::new(None);
        assert!(tomar_atualizacao_pendente_em(&fila).is_none());
        guardar_atualizacao_pendente_em(
            &fila,
            PedidoMenu {
                mapa: serde_json::Map::new(),
                rotulos: HashMap::new(),
                conferir: false,
                capturar_disponivel: false,
                conferir_app: None,
            },
        );
        guardar_atualizacao_pendente_em(
            &fila,
            PedidoMenu {
                mapa: serde_json::Map::new(),
                rotulos: HashMap::new(),
                conferir: true,
                capturar_disponivel: true,
                conferir_app: Some("Xournal++".to_string()),
            },
        );
        let drenado = tomar_atualizacao_pendente_em(&fila).expect("pedido pendente");
        assert!(drenado.conferir);
        assert_eq!(drenado.conferir_app.as_deref(), Some("Xournal++"));
        assert!(tomar_atualizacao_pendente_em(&fila).is_none());
    }
}
