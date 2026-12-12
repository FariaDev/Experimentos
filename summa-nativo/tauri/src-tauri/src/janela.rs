//! Gestos de janela do shim B.6: título sincronizado com a matéria (o
//! `document.title` do renderer não vira título nativo no WKWebView como
//! virava no Electron), zoom da acessibilidade, selo do Dock, abertura de
//! link externo validado e o diálogo nativo de arquivo do "Abrir PDF…"
//! (plugin de diálogo do Tauri, fechando a DECISÃO B.2 nº 1).

use crate::geometria;
use serde::Serialize;
use std::path::Path;
use tauri::{AppHandle, Manager};

/// Escalas que a acessibilidade aceita (`applyAccessibility` da 1.5.3:
/// 90/100/110/125/150%).
pub const ESCALAS: [f64; 5] = [0.9, 1.0, 1.1, 1.25, 1.5];

/// A sonda de prova do chat lateral (B.11 fatia 5), da rodada da
/// prova (B.11 fatia 6), da passividade com mtime (B.11 fatia 10), da
/// recusa de rodada (B.11 fatia 10), do atalho/menu do GeoGebra
/// (B.11 fatia 14), da peça publicada (B.11 fatia 12), do executor
/// (B.11 fatia 11), dos gestos do leitor (B.11 fatia 15) e da auditoria
/// de acessibilidade (B.11 fatia 16): o valor de
/// `SUMMA_NATIVO_LADO_PROVA` (`lado`, `detach`, `passividade`, `prova`,
/// `passividade2`, `rodada`, `ggb`, `peca12`, `figura11`, `revisao11`,
/// `leitor`, `leitor-sel` ou `acess16`), ou vazio fora de prova. O shim clica os
/// botões reais da casca nesse modo.
#[tauri::command]
pub fn casca_lado_prova() -> String {
    lado_prova_de(std::env::var("SUMMA_NATIVO_LADO_PROVA").ok())
}

/// O modo de prova de um valor já lido da env: só os modos conhecidos
/// passam (lateral, passividade, rodada, GeoGebra, peças, o executor
/// da fatia 11 e os gestos do leitor da fatia 15); ausente ou qualquer
/// outro valor vale vazio (fora de prova, produção). Pura para o teste
/// de costura inerte.
pub fn lado_prova_de(valor: Option<String>) -> String {
    match valor.unwrap_or_default().trim() {
        valor @ ("lado" | "detach" | "passividade" | "prova" | "passividade2" | "rodada" | "ggb" | "peca12" | "figura11" | "revisao11" | "leitor" | "leitor-sel" | "acess16") => {
            valor.to_string()
        }
        _ => String::new(),
    }
}

/// O `mtime` (ms desde a época, como o `mtimeMs` do host fiel) de um
/// arquivo `.xopp`: espelho do `notebookMtime` de `passivity-host.cjs`
/// (extensão `.xopp` e arquivo regular; qualquer falha vale `null`).
/// Só lê metadados: nunca escreve, nunca cria e nunca erra para o
/// renderer — ausente ou ilegível devolve `None`. A autorização do
/// caminho mora no shim (o estado restaurado, como no host fiel).
pub fn mtime_de_arquivo(caminho: &str) -> Option<f64> {
    let caminho = caminho.trim();
    if caminho.is_empty()
        || !Path::new(caminho)
            .extension()
            .is_some_and(|ext| ext.eq_ignore_ascii_case("xopp"))
    {
        return None;
    }
    let meta = std::fs::metadata(caminho).ok()?;
    if !meta.is_file() {
        return None;
    }
    let modificado = meta.modified().ok()?;
    match modificado.duration_since(std::time::UNIX_EPOCH) {
        Ok(duracao) => Some(duracao.as_secs_f64() * 1000.0),
        Err(antes) => Some(-(antes.duration().as_secs_f64() * 1000.0)),
    }
}

/// Stat de leitura do caderno para os fatos de passividade (DECISÃO
/// B.11 nº 27): devolve o `mtime` em ms ou `null`.
#[tauri::command]
pub fn casca_xopp_mtime(caminho: String) -> Option<f64> {
    mtime_de_arquivo(&caminho)
}

/// O caminho canônico (`realpath`) de um arquivo `.xopp` existente:
/// espelho do `fs.realpathSync.native` do `authorizeXopp` fiel
/// (`desk/xopp-authorization.cjs`). Aparar, extensão `.xopp` sem
/// distinguir caixa, arquivo regular; qualquer falha vale `None` e o
/// shim não autoriza nada. A admissão completa (cru + canônico no
/// conjunto) mora no JS, que decide quando chamar.
pub fn canonico_de_xopp(caminho: &str) -> Option<String> {
    let caminho = caminho.trim();
    if caminho.is_empty()
        || !Path::new(caminho)
            .extension()
            .is_some_and(|ext| ext.eq_ignore_ascii_case("xopp"))
    {
        return None;
    }
    let canonico = std::fs::canonicalize(caminho).ok()?;
    if !canonico.is_file() {
        return None;
    }
    Some(canonico.to_string_lossy().into_owned())
}

/// Canonicalização do caderno para a autorização no shim (B.11 fatia 13,
/// plano §B3): devolve o caminho canônico ou `null`.
#[tauri::command]
pub fn casca_xopp_canonico(caminho: String) -> Option<String> {
    canonico_de_xopp(&caminho)
}

/// O sempre-no-topo do chat lateral desanexado (B.11 fatia 5): vale para a
/// janela `mesa-sidechat` quando ela existe; devolve se achou alguma janela
/// lateral para aplicar (ainda não aberta = false, sem erro).
#[tauri::command]
pub fn casca_sidechat_sempre_topo(app: AppHandle, ligado: bool) -> Result<bool, String> {
    let lateral = app
        .get_webview_window("mesa-sidechat")
        .or_else(|| {
            app.webview_windows()
                .into_iter()
                .find(|(rotulo, _)| rotulo != "principal")
                .map(|(_, janela)| janela)
        });
    match lateral {
        Some(janela) => {
            janela.set_always_on_top(ligado).map_err(|e| {
                format!("casca_sidechat_sempre_topo: recebido ligado={ligado}; esperado janela aceitando: {e}")
            })?;
            Ok(true)
        }
        None => Ok(false),
    }
}

/// Rótulo da janela desanexada do chat lateral (o nome fixo fiel).
pub const ROTULO_LATERAL: &str = "mesa-sidechat";

/// Solta o chat lateral numa janela Tauri própria (B.11 fatia 5): o
/// `window.open` fiel não cria janela no WKWebView do Tauri (medido na
/// prova da fatia: o clique de soltar não abria nada), então o shim abre
/// esta janela com a própria casca e, nela, esconde tudo menos o painel
/// lateral. Idempotente: janela viva é mostrada e focada.
#[tauri::command]
pub fn casca_sidechat_soltar(
    app: AppHandle,
    largura: Option<f64>,
    altura: Option<f64>,
    x: Option<f64>,
    y: Option<f64>,
) -> Result<bool, String> {
    if let Some(janela) = app.get_webview_window(ROTULO_LATERAL) {
        let _ = janela.show();
        let _ = janela.set_focus();
        return Ok(true);
    }
    /* Tamanho e posição fiéis (B.11 fatia 13, plano §7): espelho do
       `resolveSidechatPlacement` da 1.5.3 — salvo visível limitado,
       fora da tela encosta à direita do primário, sem salvo encosta à
       direita da tela da janela principal. Os bounds do JS só valem
       completos e finitos (o `asBounds` fiel). */
    let areas: Vec<geometria::AreaUtil> = app
        .available_monitors()
        .map(|monitores| monitores.iter().map(crate::area_util).collect())
        .unwrap_or_default();
    let indice_de = |alvo: Option<geometria::AreaUtil>| {
        alvo.and_then(|area| areas.iter().position(|util| *util == area))
    };
    let primario = indice_de(
        app.primary_monitor()
            .ok()
            .flatten()
            .map(|monitor| crate::area_util(&monitor)),
    );
    let preferida = indice_de(
        app.get_webview_window("principal")
            .and_then(|janela| janela.current_monitor().ok().flatten())
            .map(|monitor| crate::area_util(&monitor)),
    );
    let guardados = match (largura, altura, x, y) {
        (Some(largura), Some(altura), Some(pos_x), Some(pos_y))
            if largura.is_finite()
                && altura.is_finite()
                && pos_x.is_finite()
                && pos_y.is_finite()
                && largura > 0.0
                && altura > 0.0 =>
        {
            Some(geometria::Limites { x: pos_x, y: pos_y, width: largura, height: altura })
        }
        _ => None,
    };
    let colocada = geometria::resolver_lateral(&areas, primario, preferida, guardados);
    let largura = colocada.width;
    let altura = colocada.height;
    let mut construtor = tauri::webview::WebviewWindowBuilder::new(
        &app,
        ROTULO_LATERAL,
        tauri::WebviewUrl::App("casca.html".into()),
    )
    .title("Chat lateral")
    .inner_size(largura, altura)
    .min_inner_size(240.0, 240.0);
    if let (Some(pos_x), Some(pos_y)) = (colocada.x, colocada.y) {
        construtor = construtor.position(pos_x, pos_y);
    }
    let janela_solta = construtor.build().map_err(|e| {
        format!(
            "casca_sidechat_soltar: recebido largura={largura} altura={altura}; esperado janela lateral nova: {e}"
        )
    })?;
    /* O frame é o que a foto mede (e o `dockRight` fiel entrega): o
       conteúdo pedido vira janela maior pela barra de título — mede a
       diferença já criada e encolhe o conteúdo para o frame bater. */
    if let Ok(escala) = janela_solta.scale_factor() {
        if escala > 0.0 {
            if let Ok(externa) = janela_solta.outer_size() {
                let delta = externa.height as f64 / escala - altura;
                if delta > 0.0 && altura > delta {
                    let _ = janela_solta.set_size(tauri::LogicalSize::new(largura, altura - delta));
                }
            }
        }
    }
    Ok(true)
}

/// Fecha a janela lateral desanexada, se houver (o "Trazer de volta").
#[tauri::command]
pub fn casca_sidechat_fechar(app: AppHandle) -> Result<bool, String> {
    match app.get_webview_window(ROTULO_LATERAL) {
        Some(janela) => {
            janela.close().map_err(|e| {
                format!("casca_sidechat_fechar: recebido pedido de fechar; esperado janela fechando: {e}")
            })?;
            Ok(true)
        }
        None => Ok(false),
    }
}

/// Rótulo da janela principal da casca.
pub const ROTULO_PRINCIPAL: &str = "principal";

/// A janela que um comando de casca deve afetar, dado o rótulo de quem
/// chamou (B.11 fatia 16): o título e o zoom são por janela, como o
/// `webFrame.setZoomFactor` e o título da página são por webContents
/// na 1.5.3 — a lateral solta é a única outra janela viva, e comando
/// dela não pode pintar na principal. Qualquer outro chamador vale a
/// principal (o comportamento anterior a esta fatia).
pub fn rotulo_para_comando(rotulo_chamador: &str) -> &'static str {
    if rotulo_chamador == ROTULO_LATERAL {
        ROTULO_LATERAL
    } else {
        ROTULO_PRINCIPAL
    }
}

/// A janela afetada pelo comando: a do chamador quando ela é a lateral
/// solta; senão a principal (com o fallback de `janela_principal`).
fn janela_do_comando(
    app: &AppHandle,
    rotulo_chamador: &str,
) -> Result<tauri::WebviewWindow, String> {
    if let Some(janela) = app.get_webview_window(rotulo_para_comando(rotulo_chamador)) {
        return Ok(janela);
    }
    janela_principal(app)
}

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
/// Vale para a janela que chamou (B.11 fatia 16): a lateral solta
/// recebe o título do painel dela, a principal o "Summa — matéria".
#[tauri::command]
pub fn casca_titulo(app: AppHandle, janela: tauri::Window, titulo: String) -> Result<(), String> {
    let limpo = titulo.trim();
    if limpo.is_empty() || limpo.len() > 200 {
        return Err(format!(
            "casca_titulo: recebido título de {} caracteres; esperado texto de 1 a 200 caracteres.",
            limpo.len()
        ));
    }
    janela_do_comando(&app, janela.label())?
        .set_title(limpo)
        .map_err(|e| format!("casca_titulo: recebido título {limpo:?}; esperado janela aceitando: {e}"))
}

/// Rasteriza o recorte CSS da janela principal como PNG (data URL):
/// o `capturePage` da vista do applet no host fiel, que entregava a
/// página inteira do quadro GeoGebra (painel Álgebra incluído). No
/// macOS usa o ScreenCaptureKit do Conferir (a própria janela, sem
/// moldura nem cursor); fora dele, erro nomeado — o chamador cai no
/// canvas do applet. Retângulo inválido é recusado com o recebido e
/// o esperado.
#[tauri::command]
pub async fn casca_ggb_capturar_vista(
    app: AppHandle,
    x: f64,
    y: f64,
    width: f64,
    height: f64,
    viewport_height: f64,
) -> Result<String, String> {
    let (x, y, width, height) = retangulo_da_vista_valido(x, y, width, height)?;
    if !viewport_height.is_finite() || viewport_height <= 0.0 {
        return Err(format!(
            "casca_ggb_capturar_vista: recebido viewportHeight={viewport_height}; esperado número finito maior que zero (window.innerHeight do renderer)."
        ));
    }
    let janela = janela_principal(&app)?;
    let escala = janela.scale_factor().unwrap_or(1.0);
    if !escala.is_finite() || escala <= 0.0 {
        return Err(format!(
            "casca_ggb_capturar_vista: recebido fator de escala {escala}; esperado número finito maior que zero."
        ));
    }
    let tamanho = janela
        .outer_size()
        .map_err(|erro| format!("casca_ggb_capturar_vista: tamanho da janela falhou: {erro}"))?;
    let conteudo = janela
        .inner_size()
        .map_err(|erro| format!("casca_ggb_capturar_vista: tamanho do conteúdo falhou: {erro}"))?;
    let largura_logica = tamanho.width as f64 / escala;
    let altura_logica = tamanho.height as f64 / escala;
    // O retângulo CSS nasce no topo do viewport; a imagem capturada é
    // a superfície do frame (com a barra de título do sistema no
    // topo). O deslocamento entre os dois espaços é a altura da barra
    // — e quem a mede, na captura, é a diferença entre a altura lógica
    // da imagem e a do viewport que o renderer mandou (`innerHeight`):
    // medida na prova, são 32 pt; as geometrias do Tauri e do AppKit
    // não enxergam o inset (moldura, conteúdo e webview iguais).
    let recorte = (x, y, width, height);
    eprintln!("[ggb-vista] rect-css={x:.0},{y:.0} {width:.0}x{height:.0} viewport={viewport_height:.0} outer={} inner={} escala={escala:.2}", tamanho.height, conteudo.height);
    let bytes = tauri::async_runtime::spawn_blocking(move || {
        capturar_recorte_da_vista(escala, largura_logica, altura_logica, viewport_height, recorte)
    })
    .await
    .map_err(|erro| format!("casca_ggb_capturar_vista: a tarefa de captura falhou: {erro}"))??;
    crate::conferir::validar_png(&bytes, "casca_ggb_capturar_vista: a captura não virou PNG válido")?;
    Ok(format!("data:image/png;base64,{}", crate::base64_codificar(&bytes)))
}

/// O retângulo CSS da vista (x/y/width/height) como o chamador mandou,
/// ou o erro com o recebido e o esperado (NaN, infinito e tamanho
/// zerado/negativo não rasterizam nada).
pub fn retangulo_da_vista_valido(
    x: f64,
    y: f64,
    width: f64,
    height: f64,
) -> Result<(f64, f64, f64, f64), String> {
    if x.is_finite() && y.is_finite() && width.is_finite() && height.is_finite() && width > 0.0 && height > 0.0 {
        Ok((x, y, width, height))
    } else {
        Err(format!(
            "casca_ggb_capturar_vista: recebido x={x} y={y} width={width} height={height}; esperado retângulo CSS finito com width/height > 0 (o retângulo do quadro do applet)."
        ))
    }
}

#[cfg(target_os = "macos")]
fn capturar_recorte_da_vista(
    escala: f64,
    largura_logica: f64,
    altura_logica: f64,
    altura_viewport_logica: f64,
    recorte: (f64, f64, f64, f64),
) -> Result<Vec<u8>, String> {
    crate::conferir::mundo::capturar_recorte_proprio(
        escala,
        largura_logica,
        altura_logica,
        altura_viewport_logica,
        recorte,
    )
}

#[cfg(not(target_os = "macos"))]
fn capturar_recorte_da_vista(
    _escala: f64,
    _largura_logica: f64,
    _altura_logica: f64,
    _altura_viewport_logica: f64,
    _recorte: (f64, f64, f64, f64),
) -> Result<Vec<u8>, String> {
    Err("casca_ggb_capturar_vista: captura da vista inteira só implementada no macOS; esperado o canvas do applet como reserva.".to_string())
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
pub fn casca_zoom(app: AppHandle, janela: tauri::Window, escala: f64) -> Result<f64, String> {
    let escala = escala_valida(escala)?;
    janela_do_comando(&app, janela.label())?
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
        // Salvar: o alvo ainda não existe (é o arquivo a gravar); vale o
        // caminho absoluto `.md` que o `casca_exportar_chat` gravaria.
        "salvar" => caminho.is_absolute() && ext.eq_ignore_ascii_case("md"),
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
        "salvar" => dialogo.add_filter("Markdown", &["md"]).blocking_save_file(),
        _ => {
            return Err(format!(
                "casca_escolher: recebido tipo {tipo:?}; esperado \"pdf\", \"xopp\", \"pasta\", \"executavel\" ou \"salvar\"."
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

/// O desfecho da exportação da conversa, no contrato que o renderer fiel
/// consome (`desk/src/main.mjs:294`): `{saved:true,file}` ao gravar,
/// `{saved:false}` quando a pessoa cancela o diálogo de salvar.
#[derive(Debug, Serialize)]
pub struct ResultadoExportacao {
    pub saved: bool,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub file: Option<String>,
}

/// Revela o arquivo salvo no gerenciador, como o `shell.showItemInFolder`
/// fiel. No macOS é o `open -R`; nas outras plataformas fica sem revelação
/// (o retorno ao renderer segue o mesmo) — limite registrado no
/// RESULTADO-B11-EXPORTCHAT.md.
fn revelar_exportacao(caminho: &Path) {
    #[cfg(target_os = "macos")]
    {
        match std::process::Command::new("/usr/bin/open")
            .arg("-R")
            .arg(caminho)
            .spawn()
        {
            Ok(_) => eprintln!("[casca-exportar] revelado no Finder: {}", caminho.display()),
            Err(e) => eprintln!("[casca-exportar] revelar {} falhou: {e}", caminho.display()),
        }
    }
    #[cfg(not(target_os = "macos"))]
    {
        let _ = caminho;
    }
}

/// Exportação da conversa ativa (P0 da revisão da biblioteca): o espelho
/// do host fiel (`desk/chat-export-host.cjs:69-80`) no porte — sugere
/// `<casca_dir>/exported/<nome>` (o `runtime/exported` fiel; o
/// `<vaultPath>/Summa` é da transferência para produção), abre o diálogo
/// nativo de salvar com esse nome, cancela sem gravar nada e, ao salvar,
/// grava atômico via `estudo::gravar_exportacao` e revela o arquivo.
/// A costura `SUMMA_NATIVO_CASCA_ESCOLHA` (nos harnesses) vale como o
/// runtime de teste fiel: grava direto no caminho configurado, sem
/// diálogo nem revelação; costura presente mas inválida é erro nomeado.
#[tauri::command]
pub async fn casca_exportar_chat(
    app: AppHandle,
    nome: String,
    texto: String,
) -> Result<ResultadoExportacao, String> {
    if !crate::estudo::nome_exportacao_valido(&nome) {
        return Err(format!(
            "casca_exportar_chat: recebido nome {nome:?}; esperado nome de arquivo .md puro (sem caminho), como `Mesa — <curso> — <data> <hora.mm>.md`."
        ));
    }
    if let Some(alvo) = escolha_da_costura("salvar") {
        let Some(bruto) = alvo else {
            return Err(format!(
                "casca_exportar_chat: recebido SUMMA_NATIVO_CASCA_ESCOLHA inválido; esperado caminho absoluto de arquivo .md."
            ));
        };
        let caminho = Path::new(&bruto).to_path_buf();
        crate::estudo::gravar_exportacao(&caminho, &texto)?;
        eprintln!("[casca-exportar] via=costura caminho={bruto}");
        return Ok(ResultadoExportacao {
            saved: true,
            file: Some(bruto),
        });
    }
    let dir_sugerido = Path::new(&crate::dir_casca()).join("exported");
    std::fs::create_dir_all(&dir_sugerido).map_err(|e| {
        format!(
            "casca_exportar_chat: criar {} falhou: {e}",
            dir_sugerido.display()
        )
    })?;
    use tauri_plugin_dialog::DialogExt;
    let escolhido = app
        .dialog()
        .file()
        .add_filter("Markdown", &["md"])
        .set_directory(&dir_sugerido)
        .set_file_name(&nome)
        .blocking_save_file();
    let Some(escolhido) = escolhido else {
        eprintln!("[casca-exportar] via=nativo cancelado");
        return Ok(ResultadoExportacao {
            saved: false,
            file: None,
        });
    };
    let caminho = match escolhido {
        tauri_plugin_dialog::FilePath::Path(caminho) => caminho,
        tauri_plugin_dialog::FilePath::Url(url) => url
            .to_file_path()
            .map_err(|_| format!("casca_exportar_chat: recebido caminho {url:?}; esperado caminho de arquivo."))?,
    };
    crate::estudo::gravar_exportacao(&caminho, &texto)?;
    let arquivo = caminho.to_string_lossy().into_owned();
    eprintln!("[casca-exportar] via=nativo caminho={arquivo}");
    revelar_exportacao(&caminho);
    Ok(ResultadoExportacao {
        saved: true,
        file: Some(arquivo),
    })
}

/// Resultado da validação de um PDF solto na janela (B.9): o mesmo
/// `{name, path}` que o `open-dropped-pdf` fiel devolve fora do Livre.
#[derive(Debug, Serialize)]
pub struct SoltoValidado {
    pub name: String,
    pub path: String,
}

/// Valida o caminho solto como o `validateDroppedPdf` fiel: absoluto, `.pdf`,
/// arquivo (não pasta) e cabeçalho `%PDF-x.y` nos primeiros 1024 bytes.
/// Os textos são os do catálogo pt-BR da 1.5.3 (`err.drop.*`).
pub fn validar_pdf_solto(caminho: &str) -> Result<SoltoValidado, String> {
    let formato = "caminho absoluto de arquivo .pdf existente (string de até 4096 caracteres)";
    if caminho.trim().is_empty()
        || caminho.len() > 4096
        || !Path::new(caminho).is_absolute()
        || !caminho.to_ascii_lowercase().ends_with(".pdf")
    {
        return Err(format!(
            "Solte um arquivo PDF local neste leitor. (casca_pdf_soltado_validar: recebido {caminho:?}; esperado {formato}.)"
        ));
    }
    let meta = std::fs::metadata(caminho)
        .map_err(|e| format!("Solte um arquivo PDF local neste leitor. (recebido {caminho:?}: {e}; esperado {formato}.)"))?;
    if !meta.is_file() {
        return Err("Solte um arquivo PDF, não uma pasta.".to_string());
    }
    let mut cabeca = [0u8; 1024];
    let lidos = {
        use std::io::Read;
        let mut arq = std::fs::File::open(caminho)
            .map_err(|e| format!("O arquivo não contém um cabeçalho PDF válido. (recebido {caminho:?}: {e}; esperado arquivo legível.)"))?;
        arq.read(&mut cabeca)
            .map_err(|e| format!("O arquivo não contém um cabeçalho PDF válido. (recebido {caminho:?}: {e}; esperado arquivo legível.)"))?
    };
    let texto = String::from_utf8_lossy(&cabeca[..lidos]);
    let m = texto.find("%PDF-");
    let assinatura_ok = m.is_some_and(|i| {
        let resto = &texto[i + 5..];
        resto.len() >= 3
            && resto.as_bytes()[0].is_ascii_digit()
            && resto.as_bytes()[1] == b'.'
            && resto.as_bytes()[2].is_ascii_digit()
    });
    if !assinatura_ok {
        return Err("O arquivo não contém um cabeçalho PDF válido.".to_string());
    }
    let nome = Path::new(caminho)
        .file_name()
        .map(|n| n.to_string_lossy().into_owned())
        .unwrap_or_else(|| caminho.to_string());
    Ok(SoltoValidado { name: nome, path: caminho.to_string() })
}

#[tauri::command]
pub fn casca_pdf_soltado_validar(caminho: String) -> Result<SoltoValidado, String> {
    validar_pdf_solto(&caminho)
}

#[cfg(test)]
mod testes_janela {
    use super::*;

    #[test]
    fn comando_de_titulo_e_zoom_respeita_a_janela_chamadora() {
        /* B.11 fatia 16: título/zoom são por janela (como na 1.5.3);
           só a lateral solta desvia da principal. */
        assert_eq!(rotulo_para_comando(ROTULO_LATERAL), ROTULO_LATERAL);
        assert_eq!(rotulo_para_comando(ROTULO_PRINCIPAL), ROTULO_PRINCIPAL);
        assert_eq!(rotulo_para_comando("outra-janela"), ROTULO_PRINCIPAL);
        assert_eq!(rotulo_para_comando(""), ROTULO_PRINCIPAL);
    }

    #[test]
    fn retangulo_da_vista_exige_finito_e_tamanho_positivo() {
        assert_eq!(
            retangulo_da_vista_valido(600.0, 120.0, 1192.0, 763.0),
            Ok((600.0, 120.0, 1192.0, 763.0))
        );
        for (x, y, w, h) in [
            (0.0, 0.0, 0.0, 763.0),
            (0.0, 0.0, 1192.0, -1.0),
            (f64::NAN, 0.0, 1192.0, 763.0),
            (0.0, f64::INFINITY, 1192.0, 763.0),
        ] {
            let erro = retangulo_da_vista_valido(x, y, w, h).unwrap_err();
            assert!(erro.contains("esperado retângulo CSS finito"), "erro nomeia o esperado: {erro}");
            assert!(erro.contains("width="), "erro nomeia o recebido: {erro}");
        }
    }

    #[test]
    fn escala_so_aceita_as_cinco_da_acessibilidade() {
        for escala in ESCALAS {
            assert_eq!(escala_valida(escala), Ok(escala));
        }
        assert!(escala_valida(1.2).unwrap_err().contains("1.2"));
        assert!(escala_valida(0.0).is_err());
    }

    #[test]
    fn pdf_solto_exige_cabeca_e_rejeita_pasta_e_texto() {
        let dir = std::env::temp_dir().join(format!("summa-solto-{}", std::process::id()));
        let _ = std::fs::create_dir_all(&dir);
        let bom = dir.join("sintetico.pdf");
        std::fs::write(&bom, b"%PDF-1.7\nconteudo").unwrap();
        let ok = validar_pdf_solto(&bom.to_string_lossy()).unwrap();
        assert_eq!(ok.name, "sintetico.pdf");
        let falso = dir.join("falso.pdf");
        std::fs::write(&falso, b"isto nao eh pdf").unwrap();
        assert!(validar_pdf_solto(&falso.to_string_lossy())
            .unwrap_err()
            .contains("cabeçalho PDF"));
        assert!(validar_pdf_solto(&dir.to_string_lossy())
            .unwrap_err()
            .contains("Solte um arquivo PDF local"));
        assert!(validar_pdf_solto("relativo.pdf").is_err());
    }

    #[test]
    fn mtime_de_xopp_presente_e_somente_leitura() {
        let dir = std::env::temp_dir().join(format!("summa-mtime-{}", std::process::id()));
        let _ = std::fs::create_dir_all(&dir);
        let arq = dir.join("caderno-teste.xopp");
        std::fs::write(&arq, b"conteudo-sintetico").unwrap();
        let caminho = arq.to_string_lossy().into_owned();
        let antes = mtime_de_arquivo(&caminho).expect("arquivo presente devolve mtime");
        assert!(antes > 0.0, "mtime positivo esperado, recebido {antes}");
        /* O stat é somente leitura: conteúdo e mtime ficam intactos. */
        assert_eq!(std::fs::read(&arq).unwrap(), b"conteudo-sintetico");
        let depois = mtime_de_arquivo(&caminho).unwrap();
        assert_eq!(depois, antes);
        /* Extensão maiúscula também vale, como no host fiel. */
        let maiusculo = dir.join("outro.XOPP");
        std::fs::write(&maiusculo, b"x").unwrap();
        assert!(mtime_de_arquivo(&maiusculo.to_string_lossy()).is_some());
        let _ = std::fs::remove_dir_all(&dir);
    }

    #[test]
    fn mtime_ausente_ou_errado_devolve_none() {
        let dir = std::env::temp_dir().join(format!("summa-mtime2-{}", std::process::id()));
        let _ = std::fs::create_dir_all(&dir);
        let ausente = dir.join("nao-existe.xopp");
        assert_eq!(mtime_de_arquivo(&ausente.to_string_lossy()), None);
        let pdf = dir.join("material.pdf");
        std::fs::write(&pdf, b"%PDF-1.7").unwrap();
        assert_eq!(mtime_de_arquivo(&pdf.to_string_lossy()), None);
        assert_eq!(mtime_de_arquivo(&dir.to_string_lossy()), None);
        assert_eq!(mtime_de_arquivo(""), None);
        assert_eq!(mtime_de_arquivo("  "), None);
        let _ = std::fs::remove_dir_all(&dir);
    }

    #[test]
    fn canonico_de_xopp_exige_arquivo_xopp_existente() {
        let dir = std::env::temp_dir().join(format!("summa-canonico-{}", std::process::id()));
        let _ = std::fs::create_dir_all(&dir);
        let arq = dir.join("caderno-teste.xopp");
        std::fs::write(&arq, b"conteudo-sintetico").unwrap();
        /* Presente: o canônico é o `canonicalize` do SO, como o
           `realpath` fiel; espaços ao redor são aparados. */
        let esperado = std::fs::canonicalize(&arq).unwrap().to_string_lossy().into_owned();
        assert_eq!(canonico_de_xopp(&format!("  {}  ", arq.to_string_lossy())), Some(esperado.clone()));
        /* Ausente, extensão errada e diretório `.xopp` (o ramo
           `!is_file` do irmão `mtime_de_arquivo` também): `None`. */
        assert_eq!(canonico_de_xopp(&dir.join("nao-existe.xopp").to_string_lossy()), None);
        let pdf = dir.join("material.pdf");
        std::fs::write(&pdf, b"%PDF-1.7").unwrap();
        assert_eq!(canonico_de_xopp(&pdf.to_string_lossy()), None);
        let pasta_xopp = dir.join("pasta.xopp");
        std::fs::create_dir_all(&pasta_xopp).unwrap();
        assert_eq!(canonico_de_xopp(&pasta_xopp.to_string_lossy()), None);
        assert_eq!(mtime_de_arquivo(&pasta_xopp.to_string_lossy()), None);
        assert_eq!(canonico_de_xopp(""), None);
        #[cfg(unix)]
        {
            /* Link para o arquivo: o canônico é o do alvo. */
            let link = dir.join("atalho.xopp");
            std::os::unix::fs::symlink(&arq, &link).unwrap();
            assert_eq!(canonico_de_xopp(&link.to_string_lossy()), Some(esperado));
        }
        let _ = std::fs::remove_dir_all(&dir);
    }

    #[test]
    fn externo_so_aceita_web_e_correio() {
        assert!(esquema_permitido("https://opencode.ai/auth"));
        assert!(esquema_permitido("mailto:a@b.c"));
        assert!(!esquema_permitido("file:///etc/passwd"));
        assert!(!esquema_permitido("javascript:alert(1)"));
    }
}
