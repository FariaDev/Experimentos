//! O ouvinte da ponte Ambitus (B.11 D27/D28): o transporte HTTP que um
//! WebView não consegue escutar. Porta efêmera em 127.0.0.1, descoberta em
//! `runtime/ambitus-bridge.json` (0600, `{version:1,port,token,pid}`) como
//! o `ambitus-bridge-host.cjs` da 1.5.3.
//!
//! O ouvinte só transporta: lê o pedido HTTP (cabeçalhos e corpo com teto),
//! entrega-o ao WebView como evento `casca-ambitus-request` e escreve de
//! volta a resposta que o shim produzir pelo comando
//! `casca_ambitus_responder`. Auth, rotas, broker, tinta e Conferir moram
//! no shim (`ambitus-rotas.mjs`/`ambitus-shim.mjs`), 1:1 com a fiel — o
//! long-poll de `/pedido-pagina` fica segurado aqui até o broker do shim
//! terminar, e a queda do cliente vira `casca-ambitus-abort`.
#![cfg_attr(not(unix), allow(dead_code))]

use serde::Serialize;
use serde_json::Value;
use std::collections::HashMap;
use std::io::{BufRead, BufReader, Read, Write};
use std::net::{TcpListener, TcpStream};
use std::path::{Path, PathBuf};
use std::sync::mpsc::{channel, Receiver, Sender};
use std::sync::{Arc, Condvar, Mutex};
use std::time::{Duration, Instant};

/// Nome do arquivo de descoberta (o `BRIDGE_NAME` fiel).
pub const NOME_ARQUIVO_PONTE: &str = "ambitus-bridge.json";
const VERSAO_PONTE: u32 = 1;
/// Teto de leitura do corpo cru: o `ANSWER_CAP` fiel (pior caso; `/ler-tinta`
/// confere o teto menor dela no shim, sobre o corpo já materializado).
const TETO_CORPO: usize = ((8 * 1024 * 1024) as f64 * 4.0 / 3.0) as usize + 16 * 1024;
const TETO_CABECALHOS: usize = 64 * 1024;
const ESPERA_PRONTO: Duration = Duration::from_secs(30);
const PRAZO_POLL: Duration = Duration::from_secs(35);
const PRAZO_GERAL: Duration = Duration::from_secs(150);

/// A resposta que o shim devolve para um pedido entregue.
struct RespostaAmbitus {
    status: u16,
    corpo_json: Option<Value>,
}

/// Um pedido HTTP entregue ao WebView pelo evento `casca-ambitus-request`.
#[derive(Clone, Serialize)]
pub struct PedidoEventoAmbitus {
    pub id: String,
    pub metodo: String,
    pub caminho: String,
    pub host: String,
    pub token: String,
    #[serde(rename = "contentType")]
    pub content_type: String,
    #[serde(rename = "corpoBase64")]
    pub corpo_base64: String,
}

/// A identidade da ponte (token/porta/arquivo), preenchida na partida.
#[derive(Clone)]
struct IdentidadeAmbitus {
    token: String,
    porta: u16,
    arquivo: PathBuf,
}

/// O miolo compartilhado entre o ouvinte, os comandos e as threads.
struct InternoAmbitus {
    pendentes: Mutex<HashMap<String, Sender<RespostaAmbitus>>>,
    pronto: Mutex<bool>,
    condicao_pronto: Condvar,
    identidade: Mutex<IdentidadeAmbitus>,
}

/// O estado Tauri do transporte Ambitus: nasce inerte e o `setup` o liga
/// quando a casca real está ligada (o shim só foi ao ar nesse modo).
pub struct TransporteAmbitus {
    interno: Arc<InternoAmbitus>,
}

impl TransporteAmbitus {
    /// Estado inerte: sem ouvinte, identidade vazia, ninguém pronto.
    pub fn novo() -> Self {
        TransporteAmbitus {
            interno: Arc::new(InternoAmbitus {
                pendentes: Mutex::new(HashMap::new()),
                pronto: Mutex::new(false),
                condicao_pronto: Condvar::new(),
                identidade: Mutex::new(IdentidadeAmbitus {
                    token: String::new(),
                    porta: 0,
                    arquivo: PathBuf::new(),
                }),
            }),
        }
    }
}

/// Emissor de eventos ao WebView (produção: `AppHandle::emit`; teste: canal).
type EmissorAmbitus = Arc<dyn Fn(PedidoEventoAmbitus) + Send + Sync>;
type EmissorAbortAmbitus = Arc<dyn Fn(&str) + Send + Sync>;

/// Aleatórios de `/dev/urandom` (a fonte do `crypto.randomBytes` fiel).
fn aleatorios(n: usize) -> Result<Vec<u8>, String> {
    let mut buf = vec![0u8; n];
    let mut arq = std::fs::File::open("/dev/urandom")
        .map_err(|e| format!("ambitus: /dev/urandom indisponível: {e}"))?;
    arq.read_exact(&mut buf)
        .map_err(|e| format!("ambitus: leitura de /dev/urandom falhou: {e}"))?;
    Ok(buf)
}

/// Base64 (padrão ou url-safe, com ou sem padding) sem dependência nova.
fn base64_codificar(bytes: &[u8], url_safe: bool, sem_padding: bool) -> String {
    const STD: &[u8; 64] = b"ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
    const URL: &[u8; 64] = b"ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
    let tabela = if url_safe { URL } else { STD };
    let mut saida = String::with_capacity(bytes.len() * 4 / 3 + 4);
    for grupo in bytes.chunks(3) {
        let b0 = grupo[0] as u32;
        let b1 = *grupo.get(1).unwrap_or(&0) as u32;
        let b2 = *grupo.get(2).unwrap_or(&0) as u32;
        let n = (b0 << 16) | (b1 << 8) | b2;
        saida.push(tabela[(n >> 18) as usize & 63] as char);
        saida.push(tabela[(n >> 12) as usize & 63] as char);
        if grupo.len() > 1 {
            saida.push(tabela[(n >> 6) as usize & 63] as char);
        } else if !sem_padding {
            saida.push('=');
        }
        if grupo.len() > 2 {
            saida.push(tabela[n as usize & 63] as char);
        } else if !sem_padding {
            saida.push('=');
        }
    }
    saida
}

/// Hex minúsculo dos bytes (ids de pedido/temporários).
fn hex_de(bytes: &[u8]) -> String {
    bytes.iter().map(|b| format!("{b:02x}")).collect()
}

/// Grava o arquivo de descoberta como a fiel: tempórário `wx` 0600 + rename
/// atômico + 0600 garantido, JSON compacto `{version,port,token,pid}`.
fn escrever_arquivo_ponte(arquivo: &Path, porta: u16, token: &str) -> Result<(), String> {
    let dir = arquivo.parent().ok_or("ambitus: arquivo sem pasta")?;
    std::fs::create_dir_all(dir)
        .map_err(|e| format!("ambitus: pasta da ponte indisponível: {e}"))?;
    #[cfg(unix)]
    {
        use std::os::unix::fs::DirBuilderExt;
        let _ = std::fs::DirBuilder::new().mode(0o700).create(dir);
    }
    let temporario = dir.join(format!(
        ".{}.{}.tmp-{}",
        NOME_ARQUIVO_PONTE,
        std::process::id(),
        hex_de(&aleatorios(6)?)
    ));
    let resultado = (|| -> Result<(), String> {
        let mut opcoes = std::fs::OpenOptions::new();
        opcoes.write(true).create_new(true);
        #[cfg(unix)]
        {
            use std::os::unix::fs::OpenOptionsExt;
            opcoes.mode(0o600);
        }
        let mut arq = opcoes
            .open(&temporario)
            .map_err(|e| format!("ambitus: temporário da ponte indisponível: {e}"))?;
        let conteudo = serde_json::json!({
            "version": VERSAO_PONTE,
            "port": porta,
            "token": token,
            "pid": std::process::id(),
        })
        .to_string();
        arq.write_all(conteudo.as_bytes())
            .map_err(|e| format!("ambitus: escrita da ponte falhou: {e}"))?;
        drop(arq);
        std::fs::rename(&temporario, arquivo)
            .map_err(|e| format!("ambitus: renomear a ponte falhou: {e}"))?;
        #[cfg(unix)]
        {
            use std::os::unix::fs::PermissionsExt;
            let _ = std::fs::set_permissions(arquivo, std::fs::Permissions::from_mode(0o600));
        }
        Ok(())
    })();
    if resultado.is_err() {
        let _ = std::fs::remove_file(&temporario);
    }
    resultado
}

/// O `removeOwnedBridge` fiel: apaga o arquivo só se ele ainda é desta ponte.
fn remover_arquivo_se_nosso(identidade: &IdentidadeAmbitus) {
    if identidade.arquivo.as_os_str().is_empty() {
        return;
    }
    let Ok(texto) = std::fs::read_to_string(&identidade.arquivo) else {
        return;
    };
    let Ok(valor) = serde_json::from_str::<Value>(&texto) else {
        return;
    };
    if valor.get("token").and_then(Value::as_str) == Some(identidade.token.as_str())
        && valor.get("port").and_then(Value::as_u64) == Some(identidade.porta as u64)
    {
        let _ = std::fs::remove_file(&identidade.arquivo);
    }
}

/// Liga o ouvinte sobre um miolo dado: porta efêmera, identidade gravada e
/// thread de aceite. Devolve a porta. O erro de arquivo não derruba a ponte
/// (a fiel sobe muda e loga; aqui quem chamou loga).
fn iniciar_com_emissores(
    interno: Arc<InternoAmbitus>,
    dir_casca: &Path,
    emissor: EmissorAmbitus,
    emissor_abort: EmissorAbortAmbitus,
) -> Result<u16, String> {
    let ouvinte = TcpListener::bind("127.0.0.1:0")
        .map_err(|e| format!("ambitus: escutar em 127.0.0.1 falhou: {e}"))?;
    let porta = ouvinte
        .local_addr()
        .map_err(|e| format!("ambitus: porta local indisponível: {e}"))?
        .port();
    let token = base64_codificar(&aleatorios(32)?, true, true);
    let arquivo = dir_casca.join("runtime").join(NOME_ARQUIVO_PONTE);
    {
        let mut identidade = interno
            .identidade
            .lock()
            .map_err(|_| "ambitus: identidade envenenada".to_string())?;
        *identidade = IdentidadeAmbitus {
            token: token.clone(),
            porta,
            arquivo: arquivo.clone(),
        };
    }
    if let Err(erro) = escrever_arquivo_ponte(&arquivo, porta, &token) {
        eprintln!("[casca-ambitus] ponte no ar na porta {porta} sem arquivo de descoberta: {erro}");
    }
    std::thread::spawn(move || {
        for fluxo in ouvinte.incoming() {
            match fluxo {
                Ok(fluxo) => {
                    let interno2 = interno.clone();
                    let emissor2 = emissor.clone();
                    let abort2 = emissor_abort.clone();
                    std::thread::spawn(move || atender_fluxo(fluxo, interno2, emissor2, abort2));
                }
                Err(_) => continue,
            }
        }
    });
    Ok(porta)
}

/// Liga a ponte de produção: emissores pelo `AppHandle` (evento ao WebView).
pub fn iniciar(
    transporte: &TransporteAmbitus,
    app: &tauri::AppHandle,
    dir_casca: &str,
) -> Result<u16, String> {
    use tauri::Emitter;
    let app_pedido = app.clone();
    let emissor: EmissorAmbitus = Arc::new(move |pedido| {
        let _ = app_pedido.emit("casca-ambitus-request", pedido);
    });
    let app_abort = app.clone();
    let emissor_abort: EmissorAbortAmbitus = Arc::new(move |id| {
        let _ = app_abort.emit("casca-ambitus-abort", serde_json::json!({"id": id}));
    });
    iniciar_com_emissores(
        transporte.interno.clone(),
        Path::new(dir_casca),
        emissor,
        emissor_abort,
    )
}

/// Na saída, o arquivo desta ponte some (o `close` fiel); o processo leva o resto.
pub fn encerrar(transporte: &TransporteAmbitus) {
    if let Ok(identidade) = transporte.interno.identidade.lock() {
        remover_arquivo_se_nosso(&identidade);
    }
}

/// Completa um pedido pendente com a resposta do shim. `false` quando o
/// pedido já caiu (abortado/expirado) — o shim ignora e segue.
fn responder_pendente(interno: &InternoAmbitus, id: &str, resposta: RespostaAmbitus) -> bool {
    let remetente = interno
        .pendentes
        .lock()
        .ok()
        .and_then(|mut mapa| mapa.remove(id));
    match remetente {
        Some(remetente) => remetente.send(resposta).is_ok(),
        None => false,
    }
}

/// O WebView avisa que está escutando (ouvintes registrados e identidade
/// retirada): os pedidos segurados na fila podem ser entregues.
fn marcar_pronto(interno: &InternoAmbitus) {
    if let Ok(mut pronto) = interno.pronto.lock() {
        *pronto = true;
    }
    interno.condicao_pronto.notify_all();
}

/// Espera o aviso de pronto até `ESPERA_PRONTO`; `false` se o WebView não veio.
fn esperar_pronto(interno: &InternoAmbitus) -> bool {
    let Ok(mut pronto) = interno.pronto.lock() else {
        return false;
    };
    let inicio = Instant::now();
    while !*pronto {
        let restante = ESPERA_PRONTO.checked_sub(inicio.elapsed());
        match restante {
            Some(restante) if !restante.is_zero() => {
                pronto = match interno.condicao_pronto.wait_timeout(pronto, restante) {
                    Ok((guard, _)) => guard,
                    Err(veneno) => veneno.into_inner().0,
                };
            }
            _ => return *pronto,
        }
    }
    true
}

/// A identidade corrente para o shim conferir Host/token como a fiel.
fn identidade_corrente(interno: &InternoAmbitus) -> (String, u16) {
    match interno.identidade.lock() {
        Ok(identidade) => (identidade.token.clone(), identidade.porta),
        Err(_) => (String::new(), 0),
    }
}

/// O shim responde um pedido entregue pelo transporte.
#[tauri::command]
pub fn casca_ambitus_responder(
    transporte: tauri::State<'_, TransporteAmbitus>,
    id: String,
    status: u16,
    corpo_json: Option<Value>,
) -> bool {
    responder_pendente(
        &transporte.interno,
        &id,
        RespostaAmbitus {
            status,
            corpo_json,
        },
    )
}

/// A identidade (token/porta) que o ouvinte sorteou nesta partida.
#[tauri::command]
pub fn casca_ambitus_identidade(
    transporte: tauri::State<'_, TransporteAmbitus>,
) -> Value {
    let (token, porta) = identidade_corrente(&transporte.interno);
    serde_json::json!({"token": token, "port": porta})
}

/// O shim está escutando: libera os pedidos segurados desde a partida.
#[tauri::command]
pub fn casca_ambitus_pronto(transporte: tauri::State<'_, TransporteAmbitus>) {
    marcar_pronto(&transporte.interno);
}

/// Um pedido HTTP já lido do fluxo, pronto para virar evento.
struct PedidoHttpAmbitus {
    metodo: String,
    caminho: String,
    host: String,
    token: String,
    content_type: String,
    corpo: Vec<u8>,
}

/// O desfecho da espera pela resposta do shim.
enum DesfechoEsperaAmbitus {
    Resposta(RespostaAmbitus),
    ClienteCaiu,
    PrazoEsgotado,
}

/// Frase padrão de cada status que o shim pode devolver.
fn frase_status(status: u16) -> &'static str {
    match status {
        200 => "OK",
        204 => "No Content",
        400 => "Bad Request",
        403 => "Forbidden",
        404 => "Not Found",
        409 => "Conflict",
        413 => "Payload Too Large",
        500 => "Internal Server Error",
        503 => "Service Unavailable",
        504 => "Gateway Timeout",
        _ => "Status",
    }
}

/// Escreve a resposta HTTP (sempre `connection: close`, um pedido por fluxo).
fn escrever_resposta(fluxo: &TcpStream, status: u16, corpo_json: &Option<Value>) {
    let corpo = corpo_json
        .as_ref()
        .map(|valor| valor.to_string())
        .unwrap_or_default();
    let mut escrita = fluxo;
    let _ = write!(
        escrita,
        "HTTP/1.1 {status} {}\r\ncontent-length: {}\r\nconnection: close\r\n",
        frase_status(status),
        corpo.len()
    );
    if !corpo.is_empty() {
        let _ = write!(escrita, "content-type: application/json\r\n");
    }
    let _ = write!(escrita, "\r\n{corpo}");
    let _ = escrita.flush();
}

/// Lê o corpo inteiro sob o teto: `content-length` ou chunks, o que vier.
/// Devolve `None` quando o corpo passa do teto com o prefixo lido — o shim
/// recebe o prefixo (maior que cada teto de rota) e responde 413 como a fiel.
fn ler_corpo(
    leitor: &mut BufReader<TcpStream>,
    cabecalhos: &HashMap<String, String>,
) -> Option<Vec<u8>> {
    if cabecalhos
        .get("transfer-encoding")
        .is_some_and(|v| v.to_ascii_lowercase().contains("chunked"))
    {
        return ler_corpo_chunked(leitor);
    }
    let declarado: usize = cabecalhos
        .get("content-length")
        .and_then(|v| v.trim().parse().ok())
        .unwrap_or(0);
    let mut corpo = vec![0u8; declarado.min(TETO_CORPO + 1)];
    leitor.read_exact(&mut corpo).ok()?;
    Some(corpo)
}

/// Lê um corpo `chunked` até o fim ou o teto (prefixo maior que o teto volta).
fn ler_corpo_chunked(leitor: &mut BufReader<TcpStream>) -> Option<Vec<u8>> {
    let mut corpo: Vec<u8> = Vec::new();
    loop {
        let mut linha = String::new();
        leitor.read_line(&mut linha).ok()?;
        let tamanho =
            usize::from_str_radix(linha.trim().split(';').next()?.trim(), 16).ok()?;
        if tamanho == 0 {
            return Some(corpo);
        }
        let fim = (corpo.len() + tamanho).min(TETO_CORPO + 1);
        let antes = corpo.len();
        corpo.resize(fim, 0);
        leitor.read_exact(&mut corpo[antes..]).ok()?;
        if corpo.len() > TETO_CORPO {
            return Some(corpo);
        }
        let mut crlf = [0u8; 2];
        leitor.read_exact(&mut crlf).ok()?;
    }
}

/// Lê um pedido HTTP do fluxo. `None` é fluxo morto ou cabeçalho ilegível.
fn ler_pedido_http(fluxo: &TcpStream) -> Option<PedidoHttpAmbitus> {
    let _ = fluxo.set_read_timeout(Some(Duration::from_secs(30)));
    let mut leitor = BufReader::new(fluxo.try_clone().ok()?);
    let mut linha_inicial = String::new();
    leitor.read_line(&mut linha_inicial).ok()?;
    let mut partes = linha_inicial.split_whitespace();
    let metodo = partes.next()?.to_string();
    let caminho = partes.next()?.to_string();
    let mut cabecalhos: HashMap<String, String> = HashMap::new();
    let mut total = linha_inicial.len();
    loop {
        let mut linha = String::new();
        let lidos = leitor.read_line(&mut linha).ok()?;
        total += lidos;
        if lidos == 0 || total > TETO_CABECALHOS {
            return None;
        }
        if linha == "\r\n" || linha == "\n" {
            break;
        }
        if let Some((nome, valor)) = linha.split_once(':') {
            cabecalhos.insert(
                nome.trim().to_ascii_lowercase(),
                valor.trim().to_string(),
            );
        }
    }
    if cabecalhos
        .get("expect")
        .is_some_and(|v| v.to_ascii_lowercase().contains("100-continue"))
    {
        let mut escrita = fluxo;
        let _ = write!(escrita, "HTTP/1.1 100 Continue\r\n\r\n");
        let _ = escrita.flush();
    }
    let corpo = ler_corpo(&mut leitor, &cabecalhos)?;
    Some(PedidoHttpAmbitus {
        metodo,
        caminho,
        host: cabecalhos.get("host").cloned().unwrap_or_default(),
        token: cabecalhos
            .get("x-summa-token")
            .cloned()
            .unwrap_or_default(),
        content_type: cabecalhos
            .get("content-type")
            .cloned()
            .unwrap_or_default(),
        corpo,
    })
}

/// O cliente ainda está do outro lado? EOF ou erro no `peek` é queda.
fn cliente_caiu(fluxo: &TcpStream) -> bool {
    let mut byte = [0u8; 1];
    match fluxo.peek(&mut byte) {
        Ok(0) => true,
        Ok(_) => false,
        Err(erro) if erro.kind() == std::io::ErrorKind::WouldBlock => false,
        Err(_) => true,
    }
}

/// Espera a resposta do shim sondando a queda do cliente (o `onClose` fiel).
fn esperar_resposta(
    fluxo: &TcpStream,
    receptor: Receiver<RespostaAmbitus>,
    prazo: Duration,
) -> DesfechoEsperaAmbitus {
    let _ = fluxo.set_nonblocking(true);
    let inicio = Instant::now();
    let desfecho = loop {
        match receptor.recv_timeout(Duration::from_millis(100)) {
            Ok(resposta) => break DesfechoEsperaAmbitus::Resposta(resposta),
            Err(std::sync::mpsc::RecvTimeoutError::Timeout) => {
                if cliente_caiu(fluxo) {
                    break DesfechoEsperaAmbitus::ClienteCaiu;
                }
                if inicio.elapsed() >= prazo {
                    break DesfechoEsperaAmbitus::PrazoEsgotado;
                }
            }
            Err(std::sync::mpsc::RecvTimeoutError::Disconnected) => {
                break DesfechoEsperaAmbitus::ClienteCaiu;
            }
        }
    };
    let _ = fluxo.set_nonblocking(false);
    desfecho
}

/// Atende um fluxo: lê, entrega ao shim, espera e escreve a resposta.
fn atender_fluxo(
    fluxo: TcpStream,
    interno: Arc<InternoAmbitus>,
    emissor: EmissorAmbitus,
    emissor_abort: EmissorAbortAmbitus,
) {
    let Some(pedido) = ler_pedido_http(&fluxo) else {
        return;
    };
    let id = hex_de(&aleatorios(16).unwrap_or_default());
    let (remetente, receptor) = channel();
    if let Ok(mut pendentes) = interno.pendentes.lock() {
        pendentes.insert(id.clone(), remetente);
    }
    if !esperar_pronto(&interno) {
        if let Ok(mut pendentes) = interno.pendentes.lock() {
            pendentes.remove(&id);
        }
        escrever_resposta(
            &fluxo,
            503,
            &Some(serde_json::json!({"reason": "closed"})),
        );
        return;
    }
    emissor(PedidoEventoAmbitus {
        corpo_base64: base64_codificar(&pedido.corpo, false, false),
        id: id.clone(),
        metodo: pedido.metodo.clone(),
        caminho: pedido.caminho.clone(),
        host: pedido.host.clone(),
        token: pedido.token.clone(),
        content_type: pedido.content_type.clone(),
    });
    let prazo = if pedido.metodo == "GET" && pedido.caminho.starts_with("/pedido-pagina") {
        PRAZO_POLL
    } else {
        PRAZO_GERAL
    };
    match esperar_resposta(&fluxo, receptor, prazo) {
        DesfechoEsperaAmbitus::Resposta(resposta) => {
            escrever_resposta(&fluxo, resposta.status, &resposta.corpo_json);
        }
        DesfechoEsperaAmbitus::ClienteCaiu => {
            if let Ok(mut pendentes) = interno.pendentes.lock() {
                pendentes.remove(&id);
            }
            emissor_abort(&id);
        }
        DesfechoEsperaAmbitus::PrazoEsgotado => {
            if let Ok(mut pendentes) = interno.pendentes.lock() {
                pendentes.remove(&id);
            }
            if prazo == PRAZO_POLL {
                escrever_resposta(&fluxo, 204, &None);
            } else {
                escrever_resposta(
                    &fluxo,
                    504,
                    &Some(serde_json::json!({"reason": "timeout"})),
                );
            }
        }
    }
}

#[cfg(test)]
#[path = "ambitus_testes.rs"]
mod testes;
