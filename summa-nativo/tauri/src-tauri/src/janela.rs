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
/// (B.11 fatia 14) e da peça publicada (B.11 fatia 12): o valor de
/// `SUMMA_NATIVO_LADO_PROVA` (`lado`, `detach`, `passividade`, `prova`,
/// `passividade2`, `rodada`, `ggb` ou `peca12`), ou vazio fora de
/// prova. O shim clica os botões reais da casca nesse modo.
#[tauri::command]
pub fn casca_lado_prova() -> String {
    lado_prova_de(std::env::var("SUMMA_NATIVO_LADO_PROVA").ok())
}

/// O modo de prova de um valor já lido da env: só os modos conhecidos
/// passam (lateral, passividade, rodada, GeoGebra, peças e o executor
/// da fatia 11); ausente ou qualquer outro valor vale vazio (fora de
/// prova, produção). Pura para o teste de costura inerte.
pub fn lado_prova_de(valor: Option<String>) -> String {
    match valor.unwrap_or_default().trim() {
        valor @ ("lado" | "detach" | "passividade" | "prova" | "passividade2" | "rodada" | "ggb" | "peca12" | "figura11" | "revisao11") => {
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
