//! Summa Nativo — protótipo Rune da fatia (fase 0).
//!
//! Mesma fatia dos outros protótipos (`summa-nativo/REGRAS.md`): leitor de
//! PDF com busca pelo Bend, chat com LaTeX em streaming e GeoGebra
//! embutido, aqui em Rune (Rust, GPU, `wgpu`) com pin em
//! `REGRAS-RUNE.md`. Contrato de medição aceito como o dos outros:
//! `--pdf <caminho>`, `SUMMA_NATIVO_MEDIR=1` (linhas JSON
//! `primeira_pintura`/`primeira_pagina_pdf`/`rolagem_fim` no stdout),
//! `SUMMA_NATIVO_ROLAR=1`, `SUMMA_NATIVO_TEMA=claro|escuro`. Apoios de
//! captura (como no Tauri): `SUMMA_NATIVO_CAPTURA_ABA`,
//! `SUMMA_NATIVO_IR_IMPRESSA`, `SUMMA_NATIVO_BUSCAR` e as cenas
//! `leitor-700`, `busca`, `chat-meio`, `chat-fim`, `geogebra` do
//! `--snap` headless de depuração do Rune.
//!
//! Onde cada evento sai (o ponto é a pintura de verdade, ver README):
//! `primeira_pintura` no primeiro quadro `on_frame_presented`;
//! `primeira_pagina_pdf` no primeiro quadro apresentado depois que a
//! página 1 foi rasterizada e aplicada ao `Pixels` da vista;
//! `rolagem_fim` idem para a última página da rolagem automática.

#![allow(unsafe_code)]

mod busca;
mod chat;
mod geogebra;
mod leitor;
mod vista;

use std::path::PathBuf;
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::{Arc, OnceLock};
use std::time::{Duration, SystemTime, UNIX_EPOCH};

use rune::{App, AppHandle, AppSpec, ColorScheme, Pixels, TextEdit, Tx, Waker};
use rune_kit::math;

use busca::PageHits;
use geogebra::QuadroGeoGebra;
use leitor::DocumentoPdf;

/// Aba visível da fatia.
#[derive(Clone, Copy, PartialEq, Eq)]
pub(crate) enum Aba {
    Leitor,
    Chat,
    GeoGebra,
}

/// Configuração de partida: argumentos e ambiente lidos uma vez no `main`.
struct ConfigPartida {
    pdf: Option<PathBuf>,
    tema_escuro: Option<bool>,
    medir: bool,
    rolar: bool,
    aba_inicial: Aba,
    ir_impressa: Option<String>,
    buscar: Option<String>,
}

static CONFIG: OnceLock<ConfigPartida> = OnceLock::new();
static PAGINA1_PRONTA: AtomicBool = AtomicBool::new(false);
static ROLAGEM_PRONTA: AtomicBool = AtomicBool::new(false);
static PINTURA_EMITIDA: AtomicBool = AtomicBool::new(false);
static PAGINA_EMITIDA: AtomicBool = AtomicBool::new(false);
static ROLAGEM_EMITIDA: AtomicBool = AtomicBool::new(false);

fn config() -> &'static ConfigPartida {
    CONFIG.get().expect("CONFIG inicializada no main antes de run")
}

fn ler_config_partida() -> ConfigPartida {
    let mut pdf = None;
    let mut args = std::env::args().skip(1).peekable();
    while let Some(arg) = args.next() {
        if arg == "--pdf" {
            pdf = args.next().map(PathBuf::from);
        } else if let Some(valor) = arg.strip_prefix("--pdf=") {
            pdf = Some(PathBuf::from(valor));
        }
    }
    let aba_inicial = match std::env::var("SUMMA_NATIVO_CAPTURA_ABA").ok().as_deref() {
        Some("geogebra") => Aba::GeoGebra,
        Some("chat") => Aba::Chat,
        _ => Aba::Leitor,
    };
    ConfigPartida {
        pdf,
        tema_escuro: match std::env::var("SUMMA_NATIVO_TEMA").ok().as_deref() {
            Some("escuro") => Some(true),
            Some("claro") => Some(false),
            _ => None,
        },
        medir: std::env::var("SUMMA_NATIVO_MEDIR").as_deref() == Ok("1"),
        rolar: std::env::var("SUMMA_NATIVO_ROLAR").as_deref() == Ok("1"),
        aba_inicial,
        ir_impressa: std::env::var("SUMMA_NATIVO_IR_IMPRESSA").ok().filter(|v| !v.is_empty()),
        buscar: std::env::var("SUMMA_NATIVO_BUSCAR").ok().filter(|v| !v.is_empty()),
    }
}

fn agora_ms() -> u64 {
    SystemTime::now().duration_since(UNIX_EPOCH).map(|d| d.as_millis() as u64).unwrap_or(0)
}

/// Uma linha do contrato de medição no stdout (só com `MEDIR=1`).
fn emitir_evento(nome: &str) {
    if config().medir {
        println!("{{\"evento\":\"{nome}\",\"epoch_ms\":{}}}", agora_ms());
    }
}

/// Gancho de quadro apresentado: é a pintura de verdade (Metal confirmou
/// o drawable na tela), não só a submissão do quadro.
fn ao_apresentar_quadro() {
    if PINTURA_EMITIDA.swap(true, Ordering::SeqCst) == false {
        emitir_evento("primeira_pintura");
    }
    if PAGINA1_PRONTA.load(Ordering::SeqCst) && PAGINA_EMITIDA.swap(true, Ordering::SeqCst) == false {
        emitir_evento("primeira_pagina_pdf");
    }
    if ROLAGEM_PRONTA.load(Ordering::SeqCst) && ROLAGEM_EMITIDA.swap(true, Ordering::SeqCst) == false {
        emitir_evento("rolagem_fim");
    }
}

/// Estado do app. Os campos de texto usam o `TextEdit` do Rune; o slot do
/// GeoGebra e a `WKWebView` moram em `QuadroGeoGebra`.
pub(crate) struct Estado {
    pub(crate) aba: Aba,
    pub(crate) math: math::Client,
    pub(crate) handle: Option<AppHandle<Estado>>,
    pub(crate) geo: QuadroGeoGebra,
    pub(crate) chat_pos: usize,
    pub(crate) chat_fixa: Option<usize>,
    pub(crate) doc: Option<Arc<DocumentoPdf>>,
    pub(crate) erro_pdf: Option<String>,
    pub(crate) pagina_atual: usize,
    pub(crate) pagina_pixels: Pixels,
    pub(crate) pagina_tamanho: (u32, u32),
    pub(crate) raster_pendente: bool,
    pub(crate) buscando: bool,
    pub(crate) rolando: bool,
    pub(crate) ir_edit: TextEdit,
    pub(crate) termo_edit: TextEdit,
    pub(crate) termo_buscado: String,
    pub(crate) hits: Vec<PageHits>,
    pub(crate) ativo: u32,
    pub(crate) pedir_busca_ao_abrir: bool,
}

impl Estado {
    fn novo(handle: Option<AppHandle<Estado>>) -> Self {
        Self {
            aba: config().aba_inicial,
            math: math::Client::default(),
            handle,
            geo: QuadroGeoGebra::novo(),
            chat_pos: 0,
            chat_fixa: None,
            doc: None,
            erro_pdf: None,
            pagina_atual: 0,
            pagina_pixels: Pixels::new(),
            pagina_tamanho: (0, 0),
            raster_pendente: false,
            buscando: false,
            rolando: config().rolar,
            ir_edit: TextEdit::new(""),
            termo_edit: TextEdit::new(""),
            termo_buscado: String::new(),
            hits: Vec::new(),
            ativo: 0,
            pedir_busca_ao_abrir: config().buscar.is_some(),
        }
    }

    pub(crate) fn total_paginas(&self) -> usize {
        self.doc.as_ref().map_or(0, |doc| doc.total_paginas)
    }

    pub(crate) fn rotulo_atual(&self) -> String {
        match &self.doc {
            Some(doc) if self.pagina_atual > 0 => doc.rotulo(self.pagina_atual),
            _ => "—".to_string(),
        }
    }

    pub(crate) fn texto_contador(&self) -> String {
        if self.buscando {
            return "buscando…".to_string();
        }
        busca::active_count(&self.hits, self.pagina_atual as u32, self.ativo).texto()
    }
}

fn estado_sem_handle() -> Estado {
    Estado::novo(None)
}

/// Startup na UI thread: liga o despertador da matemática, cria o slot do
/// GeoGebra, aplica os apoios de captura e abre o PDF fora da UI thread.
fn setup(s: &mut Estado, wake: Waker) {
    s.math.set_waker(wake);
    s.geo.criar_slot();
    if let Some(impressa) = &config().ir_impressa {
        s.ir_edit = TextEdit::new(impressa.clone());
    }
    if let Some(termo) = &config().buscar {
        s.termo_edit = TextEdit::new(termo.clone());
    }
    abrir_pdf(s);
}

/// A cada quadro: matemática pronta, passo do streaming do chat (com
/// despertar agendado), anexo tardio da `WKWebView` e o resto do poll.
fn poll(s: &mut Estado, t: f64, tx: &mut Tx) -> bool {
    let mut mudou = s.math.changed();
    let nova_pos = s.chat_fixa.unwrap_or_else(|| chat::posicao_em(t));
    if nova_pos != s.chat_pos {
        s.chat_pos = nova_pos;
        mudou = true;
    }
    if s.chat_fixa.is_none() && s.chat_pos < chat::TEXTO_CHAT.len() {
        tx.wake_after(Duration::from_millis(30));
    }
    if s.geo.anexar_se_pronto() {
        mudou = true;
    }
    if s.pedir_busca_ao_abrir && s.doc.is_some() && !s.buscando && s.busca_captura_pendente() {
        iniciar_busca(s);
    }
    mudou
}

impl Estado {
    /// A captura `SUMMA_NATIVO_BUSCAR` pede a busca assim que o PDF abre.
    fn busca_captura_pendente(&self) -> bool {
        !self.termo_edit.text.is_empty() && self.termo_buscado.is_empty()
    }

    fn com_handle(&self, tarefa: &str) -> Option<AppHandle<Estado>> {
        let handle = self.handle.clone();
        if handle.is_none() {
            eprintln!("[summa-nativo-rune] {tarefa}: sem AppHandle; esperado handle do App antes do run.");
        }
        handle
    }
}

/// Lê e abre o PDF numa tarefa; ao voltar, pede a primeira rasterização
/// (a página pedida pela captura/cena, senão a física 1).
fn abrir_pdf(s: &mut Estado) {
    let Some(caminho) = config().pdf.clone() else {
        s.erro_pdf = Some("Nenhum PDF: esperado --pdf <caminho>.".to_string());
        return;
    };
    let Some(handle) = s.com_handle("abrir pdf") else { return };
    let _ = rune::task::spawn("abrir pdf", move || {
        let resultado = std::fs::read(&caminho)
            .map(Arc::<[u8]>::from)
            .map_err(|erro| format!("abrir pdf: recebido {caminho:?} ({erro}); esperado arquivo legível."))
            .and_then(|bytes| DocumentoPdf::abrir(bytes).map(Arc::new));
        let _ = handle.update(move |estado, _tx| match resultado {
            Ok(doc) => {
                estado.doc = Some(doc);
                let pedido = estado.ir_edit.text.trim().to_string();
                let alvo = if pedido.is_empty() {
                    1
                } else {
                    estado.doc.as_ref().and_then(|d| d.fisica_da_impressa(&pedido)).unwrap_or(1)
                };
                pedir_raster(estado, alvo);
            }
            Err(mensagem) => {
                eprintln!("[summa-nativo-rune] {mensagem}");
                estado.erro_pdf = Some(mensagem);
            }
        });
    });
}

/// Rasteriza a página física numa tarefa e aplica os pixels ao voltar.
/// Durante a rolagem automática, o fim de uma página pede a próxima.
fn pedir_raster(s: &mut Estado, fisica: usize) {
    if s.raster_pendente {
        return;
    }
    let (Some(doc), Some(handle)) = (s.doc.clone(), s.com_handle("rasterizar página")) else { return };
    s.raster_pendente = true;
    let _ = rune::task::spawn("rasterizar página", move || {
        let resultado = doc.rasterizar(fisica);
        let _ = handle.update(move |estado, _tx| {
            estado.raster_pendente = false;
            match resultado {
                Ok(imagem) => aplicar_pagina(estado, fisica, imagem.width, imagem.height, imagem.rgba),
                Err(mensagem) => {
                    eprintln!("[summa-nativo-rune] {mensagem}");
                    estado.erro_pdf = Some(mensagem);
                }
            }
        });
    });
}

/// Aplica os pixels rasterizados: é o ponto em que a página entra na
/// vista (o evento sai no próximo quadro apresentado, ver README).
fn aplicar_pagina(s: &mut Estado, fisica: usize, largura: u32, altura: u32, rgba: Vec<u8>) {
    s.pagina_pixels.set(largura, altura, rgba);
    s.pagina_tamanho = (largura, altura);
    s.pagina_atual = fisica;
    if fisica == 1 {
        PAGINA1_PRONTA.store(true, Ordering::SeqCst);
    }
    if !s.rolando {
        return;
    }
    if fisica < s.total_paginas() {
        pedir_raster(s, fisica + 1);
    } else {
        ROLAGEM_PRONTA.store(true, Ordering::SeqCst);
    }
}

/// Busca o termo do campo numa tarefa (varredura dos textos fora da UI).
/// Termo novo entra pela primeira ocorrência; o mesmo termo cicla —
/// quem decide é o `findTarget` do Bend (`busca.rs`).
fn iniciar_busca(s: &mut Estado) {
    let (Some(doc), Some(handle)) = (s.doc.clone(), s.com_handle("buscar no pdf")) else { return };
    let termo = s.termo_edit.text.clone();
    if termo.trim().is_empty() {
        s.erro_pdf = Some("Buscar: recebido termo vazio; esperado texto como \"quaterniao\".".to_string());
        return;
    }
    s.pedir_busca_ao_abrir = false;
    let ciclo = termo == s.termo_buscado && !s.termo_buscado.is_empty();
    let ativa_antes = s.ativo;
    let pagina_antes = s.pagina_atual as u32;
    s.buscando = true;
    let _ = rune::task::spawn("buscar no pdf", move || {
        let hits = doc.buscar(&termo);
        let _ = handle.update(move |estado, _tx| {
            estado.buscando = false;
            estado.termo_buscado = termo.clone();
            estado.hits = hits;
            if estado.hits.is_empty() {
                estado.ativo = 0;
                return;
            }
            estado.ativo = busca::find_target(ciclo, true, &estado.hits, pagina_antes, ativa_antes);
            if let Some(alvo) = busca::page_of_occurrence(&estado.hits, estado.ativo) {
                pedir_raster(estado, alvo as usize);
            }
        });
    });
}

/// Botões "Próximo"/"Anterior": um passo do ciclo do Bend a partir da
/// ocorrência ativa, e a vista vai para a página dela.
fn passo_busca(s: &mut Estado, para_frente: bool) {
    if s.hits.is_empty() {
        return;
    }
    let novo = busca::find_target(true, para_frente, &s.hits, s.pagina_atual as u32, s.ativo);
    s.ativo = novo;
    if let Some(alvo) = busca::page_of_occurrence(&s.hits, novo) {
        pedir_raster(s, alvo as usize);
    }
}

/// Botão "Ir": converte a impressa do campo na física (`/PageLabels`).
fn ir_para_impressa(s: &mut Estado) {
    let pedido = s.ir_edit.text.trim().to_string();
    let Some(doc) = s.doc.clone() else { return };
    match doc.fisica_da_impressa(&pedido) {
        Some(fisica) => {
            s.erro_pdf = None;
            pedir_raster(s, fisica);
        }
        None => {
            s.erro_pdf = Some(format!(
                "Ir para a página: recebido \"{pedido}\"; esperado um rótulo impresso de 1 a {} (como \"700\").",
                doc.rotulo(doc.total_paginas)
            ));
        }
    }
}

/// Cenas do `--snap` headless para as capturas (cena = estado nomeado).
const CENAS: &[(&str, fn(&mut Estado))] = &[
    ("leitor-700", |s| s.ir_edit = TextEdit::new("700")),
    (
        "busca",
        |s| {
            s.termo_edit = TextEdit::new("quaterniao");
            s.pedir_busca_ao_abrir = true;
        },
    ),
    (
        "chat-meio",
        |s| {
            s.chat_fixa = Some(chat::posicao_meio_do_stream());
            s.aba = Aba::Chat;
        },
    ),
    (
        "chat-fim",
        |s| {
            s.chat_fixa = Some(chat::TEXTO_CHAT.len());
            s.aba = Aba::Chat;
        },
    ),
    ("geogebra", |s| s.aba = Aba::GeoGebra),
];

fn main() {
    let cfg = ler_config_partida();
    let esquema = match cfg.tema_escuro {
        Some(true) => ColorScheme::Dark,
        Some(false) => ColorScheme::Light,
        None => ColorScheme::System,
    };
    let _ = CONFIG.set(cfg);
    rune::set_app_id("dev.summa.nativo-rune");
    let spec = AppSpec {
        scenes: CENAS,
        setup: Some(setup),
        poll: Some(poll),
        ..AppSpec::new("Summa Nativo — Rune", (1180.0, 800.0), estado_sem_handle, vista::vista)
    };
    let app = App::new(spec)
        .color_scheme(esquema)
        .on_frame_presented(|_quadro| ao_apresentar_quadro());
    let handle = app.handle();
    app.init(move || Estado::novo(Some(handle.clone()))).run();
}
