//! Transporte do tutor da casca (B.3): sobe o `opencode serve` falso local
//! (o mesmo `fake-opencode.mjs` dos testes da Summa) e fala o protocolo do
//! host real — HTTP Basic + SSE `/api/event` — por TCP loopback, sem rede
//! externa nem dependência nova. A tradução SSE→renderer mora no shim
//! (`tutor-fake.mjs`, DECISÃO B.8 nº 1: o transporte e a reconexão ficaram
//! aqui; a tradução de quadros segue em JS isolado e testável em Node).
//! Senha só a do fake isolado, nunca lida de config.

use std::io::{BufRead, BufReader, Read, Write};
use std::net::{TcpStream, ToSocketAddrs};
use std::process::{Child, Command, Stdio};
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::{Arc, Mutex};
use std::time::Duration;
use tauri::{AppHandle, Emitter, State};

/// Evento Tauri com cada quadro SSE já decodificado (`{type, data}`).
pub const EVENTO_SSE: &str = "casca-tutor-sse";
/// Evento Tauri único quando o fluxo SSE termina de vez (fechamento pedido).
pub const EVENTO_SSE_FIM: &str = "casca-tutor-sse-fim";
/// Evento Tauri quando UMA conexão SSE cai e o laço vai reconectar (B.8).
pub const EVENTO_SSE_QUEDA: &str = "casca-tutor-sse-queda";
/// Senha do fake isolado (nunca a do usuário; o fake só existe local).
const SENHA_FAKE: &str = "summa-nativo-b3";

/// O tutor falso só liga com `SUMMA_NATIVO_TUTOR_FAKE=1` — sem ela, a casca
/// segue exatamente como B.1/B.2 (tutor desligado, nada sobe).
pub fn tutor_fake_ligado() -> bool {
    std::env::var("SUMMA_NATIVO_TUTOR_FAKE").as_deref() == Ok("1")
}

/// Caminho do executável falso: `SUMMA_NATIVO_FAKE_OPENCODE` ou o fake
/// compartilhado da medição em `~/Library/Caches/summa-nativo/fakes/`.
pub fn caminho_fake() -> String {
    std::env::var("SUMMA_NATIVO_FAKE_OPENCODE")
        .ok()
        .filter(|v| !v.trim().is_empty())
        .unwrap_or_else(|| {
            let casa = std::env::var("HOME").unwrap_or_else(|_| "/tmp".to_string());
            format!("{casa}/Library/Caches/summa-nativo/fakes/fake-opencode.mjs")
        })
}

/// O que o boot/connect anunciam como binário achado (o `detectedOpenCode`):
/// o caminho do fake quando ligado; vazio desligado (o caminho B.1/B.2).
pub fn binario_detectado() -> String {
    if tutor_fake_ligado() {
        caminho_fake()
    } else {
        String::new()
    }
}

struct InternoTutor {
    filho: Option<Child>,
    base_url: Option<String>,
    sse_parar: Arc<AtomicBool>,
    sse_handle: Option<std::thread::JoinHandle<()>>,
}

/// Estado do fake: processo, base loopback e o fluxo SSE corrente.
pub struct EstadoTutorFake(pub Mutex<InternoTutor>);

impl EstadoTutorFake {
    pub fn novo() -> Self {
        EstadoTutorFake(Mutex::new(InternoTutor {
            filho: None,
            base_url: None,
            sse_parar: Arc::new(AtomicBool::new(false)),
            sse_handle: None,
        }))
    }

    fn travar(&self) -> Result<std::sync::MutexGuard<'_, InternoTutor>, String> {
        self.0
            .lock()
            .map_err(|_| "casca_tutor: trava envenenada; esperado estado íntegro.".to_string())
    }

    /// Base loopback corrente, sem segurar a trava durante o I/O.
    fn base_e_senha(&self) -> Result<(String, String), String> {
        let interno = self.travar()?;
        interno.base_url.clone()
            .ok_or_else(|| "casca_tutor_http: recebido pedido sem servidor; esperado `casca_tutor_subir` concluído antes (SUMMA_NATIVO_TUTOR_FAKE=1).".to_string())
            .map(|url| (url, SENHA_FAKE.to_string()))
    }
}

/// Sobe o fake (uma vez) e devolve a base loopback. O anúncio de subida é a
/// linha `server listening on http://127.0.0.1:<porta>` do modo executável —
/// o mesmo sinal que o dono do serve real espera do binário. O processo é
/// filho do app e o fake se encerra sozinho quando o pai morre (vigia de
/// ppid do próprio fake); `casca_tutor_parar` derruba na hora.
#[tauri::command]
pub fn casca_tutor_subir(estado: State<'_, EstadoTutorFake>) -> Result<String, String> {
    if !tutor_fake_ligado() {
        return Err(
            "casca_tutor_subir: recebido pedido com o fake desligado; esperado \
             SUMMA_NATIVO_TUTOR_FAKE=1 no ambiente."
                .to_string(),
        );
    }
    {
        let mut interno = estado.travar()?;
        let url_atual = interno.base_url.clone();
        if let Some(url) = url_atual {
            let vivo = interno
                .filho
                .as_mut()
                .map(|f| f.try_wait().map(|s| s.is_none()).unwrap_or(false))
                .unwrap_or(false);
            if vivo {
                return Ok(url);
            }
            interno.base_url = None;
            interno.filho = None;
        }
    }
    let caminho = caminho_fake();
    let mut comando = Command::new("node");
    comando
        .arg(&caminho)
        .args(["serve", "--hostname", "127.0.0.1", "--port", "0"])
        .env("OPENCODE_PASSWORD", SENHA_FAKE);
    /* B.8: os modos determinísticos do fake (`FAKE_OPENCODE_*`: roteiro de
       ferramentas, chamada MCP, chaos, compactação manual) são os MESMOS
       dos dois lados da comparação; o processo herda o ambiente do dono da
       prova e os repassa ao filho. Nada além do prefixo do fake vaza. */
    for (chave, valor) in std::env::vars() {
        if chave.starts_with("FAKE_OPENCODE_") {
            comando.env(&chave, &valor);
        }
    }
    let mut filho = comando
        .stdout(Stdio::piped())
        .stderr(Stdio::inherit())
        .spawn()
        .map_err(|e| {
            format!(
                "casca_tutor_subir: recebido caminho {caminho:?} e `node` no PATH ({e}); \
                 esperado o fake-opencode.mjs executável com Node disponível."
            )
        })?;
    let stdout = filho.stdout.take().expect("stdout piped do fake");
    let (tx, rx) = std::sync::mpsc::channel::<String>();
    std::thread::spawn(move || {
        let leitor = BufReader::new(stdout);
        for linha in leitor.lines() {
            if tx.send(linha.unwrap_or_default()).is_err() {
                break;
            }
        }
    });
    let mut achada = String::new();
    let limite = std::time::Instant::now() + Duration::from_secs(20);
    while std::time::Instant::now() < limite {
        match rx.recv_timeout(Duration::from_millis(500)) {
            Ok(linha) => {
                if let Some(at) = linha.find("http://127.0.0.1:") {
                    achada = linha[at..].split_whitespace().next().unwrap_or("").to_string();
                    break;
                }
            }
            Err(_) => {
                if let Ok(Some(_)) = filho.try_wait() {
                    break;
                }
            }
        }
    }
    if achada.is_empty() {
        let _ = filho.kill();
        return Err(format!(
            "casca_tutor_subir: recebido nenhum anúncio de subida do fake {caminho:?} em 20 s; \
             esperado a linha `server listening on http://127.0.0.1:<porta>`."
        ));
    }
    let mut interno = estado.travar()?;
    interno.filho = Some(filho);
    interno.base_url = Some(achada.clone());
    Ok(achada)
}

/// Derruba o fake e o fluxo SSE (provas e limpeza; o app também encerra o
/// filho ao sair, pela vigia de ppid do fake).
#[tauri::command]
pub fn casca_tutor_parar(estado: State<'_, EstadoTutorFake>) -> Result<(), String> {
    let (handle, parar) = {
        let mut interno = estado.travar()?;
        interno.sse_parar.store(true, Ordering::SeqCst);
        (interno.sse_handle.take(), interno.sse_parar.clone())
    };
    let _ = parar;
    if let Some(h) = handle {
        let _ = h.join();
    }
    let mut interno = estado.travar()?;
    interno.base_url = None;
    if let Some(mut filho) = interno.filho.take() {
        let _ = filho.kill();
        let _ = filho.wait();
    }
    Ok(())
}

/// Base loopback `http://127.0.0.1:<porta>` (ou `localhost`) → `(host, porta)`.
/// Qualquer outra base é recusada dizendo o que veio e o que se esperava:
/// o transporte do B.3 nunca fala fora do loopback.
fn analisar_base_loopback(base: &str) -> Result<(String, u16), String> {
    let formato = "base http://127.0.0.1:<porta> (loopback)";
    let resto = base.strip_prefix("http://").ok_or_else(|| format!("casca_tutor: recebido {base:?}; esperado {formato}."))?;
    let (host, porta) = resto.rsplit_once(':').ok_or_else(|| format!("casca_tutor: recebido {base:?}; esperado {formato} com porta."))?;
    if host != "127.0.0.1" && host != "localhost" {
        return Err(format!("casca_tutor: recebido {base:?}; esperado {formato}."));
    }
    let porta: u16 = porta.parse().map_err(|_| format!("casca_tutor: recebido {base:?}; esperado {formato} com porta numérica."))?;
    Ok((host.to_string(), porta))
}

fn autorizacao_basica(senha: &str) -> String {
    format!("Basic {}", crate::base64_codificar(format!("opencode:{senha}").as_bytes()))
}

/// Decodifica o prefixo completo dos chunks `chunked` de `(buffer)`: devolve
/// os bytes decodificados e quantos bytes da entrada foram consumidos. Chunk
/// incompleto no fim fica para a próxima leitura (devolve o que completou).
fn decodificar_prefixo_chunked(buffer: &[u8]) -> Result<(Vec<u8>, usize), String> {
    let mut saida = Vec::new();
    let mut at = 0usize;
    loop {
        let fim_linha = match buffer[at..].iter().position(|b| *b == b'\n') {
            Some(p) => at + p + 1,
            None => break,
        };
        let linha = String::from_utf8_lossy(&buffer[at..fim_linha]);
        let tamanho_txt = linha.trim().split(';').next().unwrap_or("").trim();
        let tamanho = usize::from_str_radix(tamanho_txt, 16).map_err(|_| {
            format!(
                "casca_tutor: recebido tamanho de chunk {tamanho_txt:?}; esperado inteiro hexadecimal."
            )
        })?;
        if tamanho == 0 {
            at = fim_linha;
            break;
        }
        let inicio_dados = fim_linha;
        let fim_dados = inicio_dados + tamanho;
        if buffer.len() < fim_dados + 1 {
            break;
        }
        saida.extend_from_slice(&buffer[inicio_dados..fim_dados]);
        at = fim_dados + if buffer.get(fim_dados) == Some(&b'\r') { 2 } else { 1 };
        if at > buffer.len() {
            at = buffer.len();
        }
    }
    Ok((saida, at))
}

/// Um bloco SSE → `{type, data}`; heartbeat, lixo ou bloco sem tipo viram
/// `None` (o mesmo corte de `parseSseBlock` do host real).
fn parsear_bloque_sse(bloco: &str) -> Option<serde_json::Value> {
    let bruto = bloco
        .lines()
        .filter(|l| l.starts_with("data:"))
        .map(|l| l[5..].trim())
        .collect::<Vec<_>>()
        .join("\n");
    if bruto.is_empty() {
        return None;
    }
    let parsed: serde_json::Value = serde_json::from_str(&bruto).ok()?;
    let objeto = parsed.as_object()?;
    let tipo = objeto.get("type")?.as_str()?;
    if tipo.is_empty() {
        return None;
    }
    let dados = objeto
        .get("data")
        .filter(|d| d.is_object())
        .cloned()
        .unwrap_or_else(|| serde_json::json!({}));
    Some(serde_json::json!({"type": tipo, "data": dados}))
}

struct RespostaHttp {
    status: u16,
    texto: String,
}

/// Um pedido HTTP loopback (o `request` do `opencode-http.cjs`, mínimo):
/// Basic auth, `Connection: close`, corpo lido até o fim e chunked
/// decodificado. Falha de rede vira erro com o que veio e o que se esperava.
fn pedido_http(
    base: &str,
    senha: &str,
    metodo: &str,
    rota: &str,
    corpo: Option<&str>,
) -> Result<RespostaHttp, String> {
    let (host, porta) = analisar_base_loopback(base)?;
    if !rota.starts_with('/') || rota.contains("://") {
        return Err(format!("casca_tutor_http: recebido rota {rota:?}; esperado caminho começando com `/` (ex.: `/api/model`), sem esquema."));
    }
    let endereco = (host.as_str(), porta).to_socket_addrs()
        .map_err(|e| format!("casca_tutor_http: recebido {base:?} ({e}); esperado host loopback resolvível."))?
        .next()
        .ok_or_else(|| format!("casca_tutor_http: recebido {base:?}; esperado host loopback resolvível."))?;
    let mut fluxo = TcpStream::connect_timeout(&endereco, Duration::from_secs(10)).map_err(|e| {
        format!("casca_tutor_http: recebido {metodo} {rota} ({e}); esperado o fake respondendo em {base}.")
    })?;
    fluxo.set_read_timeout(Some(Duration::from_secs(30))).ok();
    fluxo.set_write_timeout(Some(Duration::from_secs(10))).ok();
    let mut pedido = format!(
        "{metodo} {rota} HTTP/1.1\r\nHost: {host}:{porta}\r\nAuthorization: {}\r\nAccept: application/json\r\nConnection: close\r\n",
        autorizacao_basica(senha)
    );
    if let Some(corpo) = corpo {
        pedido.push_str(&format!(
            "Content-Type: application/json\r\nContent-Length: {}\r\n",
            corpo.len()
        ));
    }
    pedido.push_str("\r\n");
    if let Some(corpo) = corpo {
        pedido.push_str(corpo);
    }
    fluxo.write_all(pedido.as_bytes()).map_err(|e| format!("casca_tutor_http: recebido {metodo} {rota} ({e}); esperado escrita no loopback aceita."))?;
    let mut cru = Vec::new();
    fluxo.read_to_end(&mut cru).map_err(|e| format!("casca_tutor_http: recebido {metodo} {rota} ({e}); esperado resposta completa do fake."))?;
    let texto = String::from_utf8_lossy(&cru).into_owned();
    let (cabeca, corpo_txt) = match texto.split_once("\r\n\r\n") {
        Some((c, b)) => (c, b),
        None => match texto.split_once("\n\n") {
            Some((c, b)) => (c, b),
            None => (texto.as_str(), ""),
        },
    };
    let status: u16 = cabeca
        .lines()
        .next()
        .and_then(|l| l.split_whitespace().nth(1))
        .and_then(|n| n.parse().ok())
        .ok_or_else(|| format!("casca_tutor_http: recebido resposta {texto:?}; esperado linha de status HTTP."))?;
    let corpo_final = if cabeca.to_lowercase().contains("transfer-encoding: chunked") {
        let (decodificado, _) = decodificar_prefixo_chunked(corpo_txt.as_bytes())?;
        String::from_utf8_lossy(&decodificado).into_owned()
    } else {
        corpo_txt.to_string()
    };
    Ok(RespostaHttp { status, texto: corpo_final })
}

/// Resposta do comando `casca_tutor_http` para o shim: status + payload JSON
/// (ou `null` quando o corpo não é JSON, como o cliente do host real).
#[derive(Debug, serde::Serialize)]
pub struct RespostaTutorHttp {
    pub status: u16,
    pub payload: Option<serde_json::Value>,
}

#[tauri::command]
pub fn casca_tutor_http(
    estado: State<'_, EstadoTutorFake>,
    metodo: String,
    rota: String,
    corpo: Option<String>,
) -> Result<RespostaTutorHttp, String> {
    if !["GET", "POST", "PUT", "PATCH", "DELETE"].contains(&metodo.as_str()) {
        return Err(format!("casca_tutor_http: recebido método {metodo:?}; esperado um de GET, POST, PUT, PATCH, DELETE."));
    }
    let (base, senha) = estado.base_e_senha()?;
    let resposta = pedido_http(&base, &senha, &metodo, &rota, corpo.as_deref())?;
    let payload = if resposta.texto.trim().is_empty() {
        None
    } else {
        serde_json::from_str(&resposta.texto).ok()
    };
    Ok(RespostaTutorHttp { status: resposta.status, payload })
}

/// Abre o fluxo SSE (`GET /api/event`) numa thread e emite cada quadro como
/// evento Tauri. Na B.8 o fluxo RECONECTA sozinho quando cai no meio do
/// turno (o `ensureEvents` do leitor real): avisa a queda pelo evento de
/// queda, espera com recuo crescente e reabre; o evento de fim só sai no
/// fechamento pedido.
#[tauri::command]
pub fn casca_tutor_sse_abrir(app: AppHandle, estado: State<'_, EstadoTutorFake>) -> Result<(), String> {
    {
        let mut interno = estado.travar()?;
        if let Some(h) = &interno.sse_handle {
            if !h.is_finished() {
                return Ok(());
            }
            interno.sse_handle = None;
        }
        interno.sse_parar.store(false, Ordering::SeqCst);
    }
    let (base, senha) = estado.base_e_senha()?;
    let parar = { estado.travar()?.sse_parar.clone() };
    let handle = std::thread::spawn(move || rodar_sse(app, base, senha, parar));
    estado.travar()?.sse_handle = Some(handle);
    Ok(())
}

#[tauri::command]
pub fn casca_tutor_sse_fechar(estado: State<'_, EstadoTutorFake>) -> Result<(), String> {
    let (handle, parar) = {
        let mut interno = estado.travar()?;
        interno.sse_parar.store(true, Ordering::SeqCst);
        (interno.sse_handle.take(), interno.sse_parar.clone())
    };
    let _ = parar;
    if let Some(h) = handle {
        let _ = h.join();
    }
    Ok(())
}

/// Uma conexão SSE até cair ou ser parada. Devolve `true` quando a conexão
/// chegou a ler a cabeça da resposta (o recuo da reconexão zera então).
fn rodar_uma_conexao_sse(
    base: &str,
    senha: &str,
    parar: &AtomicBool,
    emitir: &mut dyn FnMut(serde_json::Value),
) -> bool {
    let (host, porta) = match analisar_base_loopback(base) {
        Ok(v) => v,
        Err(_) => return false,
    };
    let endereco = match (host.as_str(), porta).to_socket_addrs().ok().and_then(|mut i| i.next()) {
        Some(e) => e,
        None => return false,
    };
    let mut fluxo = match TcpStream::connect_timeout(&endereco, Duration::from_secs(10)) {
        Ok(f) => f,
        Err(_) => return false,
    };
    fluxo.set_read_timeout(Some(Duration::from_millis(250))).ok();
    let pedido = format!(
        "GET /api/event HTTP/1.1\r\nHost: {host}:{porta}\r\nAuthorization: {}\r\nAccept: text/event-stream\r\n\r\n",
        autorizacao_basica(senha)
    );
    if fluxo.write_all(pedido.as_bytes()).is_err() {
        return false;
    }
    let mut cru: Vec<u8> = Vec::new();
    let mut texto: String = String::new();
    let mut cabeca_lida = false;
    let mut buf = [0u8; 8192];
    while !parar.load(Ordering::SeqCst) {
        match fluxo.read(&mut buf) {
            Ok(0) => break,
            Ok(n) => cru.extend_from_slice(&buf[..n]),
            Err(e) if e.kind() == std::io::ErrorKind::WouldBlock || e.kind() == std::io::ErrorKind::TimedOut => continue,
            Err(_) => break,
        }
        if !cabeca_lida {
            let txt = String::from_utf8_lossy(&cru).into_owned();
            if let Some(at) = txt.find("\r\n\r\n") {
                cru = txt[at + 4..].to_string().into_bytes();
                cabeca_lida = true;
            } else { continue; }
        }
        let (decodificado, consumido) = match decodificar_prefixo_chunked(&cru) {
            Ok(v) => v,
            Err(_) => break,
        };
        if consumido > 0 {
            cru.drain(..consumido.min(cru.len()));
        }
        if decodificado.is_empty() {
            continue;
        }
        texto.push_str(&String::from_utf8_lossy(&decodificado).replace("\r\n", "\n"));
        while let Some(at) = texto.find("\n\n") {
            let bloco = texto[..at].to_string();
            texto.drain(..at + 2);
            if let Some(quadro) = parsear_bloque_sse(&bloco) {
                emitir(quadro);
            }
        }
    }
    cabeca_lida
}

/// Recuo da reconexão: 250 ms dobrando até 2 s (o `reconnectDelay` do leitor).
fn recuo_reconexao(tentativa: u32) -> Duration {
    let ms = 250u64.saturating_mul(1u64 << tentativa.min(3));
    Duration::from_millis(ms.min(2_000))
}

fn rodar_sse(app: AppHandle, base: String, senha: String, parar: Arc<AtomicBool>) {
    let mut tentativa: u32 = 0;
    while !parar.load(Ordering::SeqCst) {
        let app_quadro = app.clone();
        let conectou = {
            let mut emitir = move |quadro: serde_json::Value| {
                let _ = app_quadro.emit(EVENTO_SSE, quadro);
            };
            rodar_uma_conexao_sse(&base, &senha, &parar, &mut emitir)
        };
        if parar.load(Ordering::SeqCst) {
            break;
        }
        if conectou {
            tentativa = 0;
        }
        let _ = app.emit(EVENTO_SSE_QUEDA, serde_json::json!({"tentativa": tentativa + 1}));
        /* Espera interrompível pelo fechamento, em fatias curtas. */
        let espera = recuo_reconexao(tentativa);
        tentativa = tentativa.saturating_add(1);
        let mut decorrido = Duration::ZERO;
        while decorrido < espera && !parar.load(Ordering::SeqCst) {
            std::thread::sleep(Duration::from_millis(50));
            decorrido += Duration::from_millis(50);
        }
    }
    let _ = app.emit(EVENTO_SSE_FIM, serde_json::json!({}));
}

/* Perfil de estudo das instruções (B.11, B8#4): espelho de
   `resolveTutorContract` (tutor-contract.cjs da 1.5.3) — para cada arquivo
   (TUTOR.md, LEARNER.md), vale o primeiro que existe entre a pasta da
   matéria, o vault e os templates embutidos (cópias byte a byte em
   `templates/`); acima de 64 KiB o arquivo é pulado sem cair para o
   próximo candidato. Na aba Livre (`mesa-free`) não há contrato. */
const ARQUIVOS_DO_CONTRATO: [&str; 2] = ["TUTOR.md", "LEARNER.md"];
const MAX_BYTES_CONTRATO: u64 = 65536;
const TEMPLATE_TUTOR: &str = include_str!("../templates/TUTOR.md");
const TEMPLATE_LEARNER: &str = include_str!("../templates/LEARNER.md");

/// Um arquivo do perfil resolvido, no formato que o shim compõe.
#[derive(serde::Serialize)]
pub struct ArquivoPerfil {
    pub name: String,
    pub text: String,
}

/// Resolve o perfil: `curso_dir` e `vault` vazios são ignorados, como no fiel.
pub fn resolver_perfil_tutor(course_id: &str, curso_dir: &str, vault: &str) -> Vec<ArquivoPerfil> {
    if course_id == "mesa-free" {
        return Vec::new();
    }
    let mut perfil = Vec::new();
    for nome in ARQUIVOS_DO_CONTRATO {
        let template = if nome == "TUTOR.md" { TEMPLATE_TUTOR } else { TEMPLATE_LEARNER };
        let mut escolhido: Option<Option<String>> = None;
        for dir in [curso_dir, vault] {
            if dir.is_empty() {
                continue;
            }
            let caminho = std::path::Path::new(dir).join(nome);
            if caminho.is_file() {
                let tamanho = std::fs::metadata(&caminho).map(|m| m.len()).unwrap_or(u64::MAX);
                escolhido = Some(if tamanho > MAX_BYTES_CONTRATO {
                    None
                } else {
                    std::fs::read_to_string(&caminho).ok()
                });
                break;
            }
        }
        let texto = match escolhido {
            Some(texto) => texto,
            None => Some(template.to_string()),
        };
        if let Some(texto) = texto {
            perfil.push(ArquivoPerfil { name: nome.to_string(), text: texto });
        }
    }
    perfil
}

/// Perfil de estudo (TUTOR.md/LEARNER.md) para as instruções da sessão:
/// o shim recebe só `{name, text}`, como o `studyProfile()` fiel.
#[tauri::command]
pub fn casca_tutor_perfil(course_id: String, course_dir: String, vault_path: String) -> Vec<ArquivoPerfil> {
    resolver_perfil_tutor(&course_id, &course_dir, &vault_path)
}

#[cfg(test)]
mod test_tutor {
    use super::*;

    #[test]
    fn chunked_decodifica_varios_e_guarda_incompleto() {
        let (saida, consumido) = decodificar_prefixo_chunked(b"3\r\nola\r\n5\r\n mun").unwrap();
        assert_eq!(String::from_utf8_lossy(&saida), "ola"); assert_eq!(consumido, 8);
        let (saida, _) = decodificar_prefixo_chunked(b"3\r\nabc\r\n0\r\n\r\n").unwrap();
        assert_eq!(String::from_utf8_lossy(&saida), "abc");
        let (saida, consumido) = decodificar_prefixo_chunked(b"a\r\n0123456789\r\n").unwrap();
        assert_eq!(saida.len(), 10); assert_eq!(consumido, 15);
    }

    #[test]
    fn bloque_sse_espelha_o_corte_do_host_real() {
        let q = parsear_bloque_sse("data: {\"type\":\"session.text.delta\",\"data\":{\"delta\":\"oi\"}}").unwrap();
        assert_eq!(q["type"], "session.text.delta"); assert_eq!(q["data"]["delta"], "oi");
        assert!(parsear_bloque_sse(": heartbeat").is_none()); assert!(parsear_bloque_sse("data: não-json").is_none());
        assert!(parsear_bloque_sse("data: {\"data\":{}}").is_none());
    }

    #[test]
    fn base_fora_do_loopback_eh_recusada_com_o_recebido() {
        assert!(analisar_base_loopback("http://127.0.0.1:54321").is_ok());
        let erro = analisar_base_loopback("https://opencode.ai").unwrap_err();
        assert!(erro.contains("opencode.ai") && erro.contains("127.0.0.1"), "erro: {erro}");
        assert!(analisar_base_loopback("http://0.0.0.0:80").is_err());
    }

    #[test]
    fn autorizacao_eh_basica_do_usuario_fixo() {
        assert_eq!(autorizacao_basica("segredo"), format!("Basic {}", crate::base64_codificar(b"opencode:segredo")));
    }

    #[test]
    fn perfil_sem_pasta_cai_para_os_templates_e_livre_nao_tem_contrato() {
        let perfil = resolver_perfil_tutor("curso-b1", "", "");
        assert_eq!(perfil.len(), 2);
        assert_eq!(perfil[0].name, "TUTOR.md");
        assert!(perfil[0].text.starts_with("# Contrato"));
        assert_eq!(perfil[1].name, "LEARNER.md");
        assert!(resolver_perfil_tutor("mesa-free", "", "").is_empty());
    }

    #[test]
    fn recuo_dobra_e_teta() {
        assert_eq!(recuo_reconexao(0), Duration::from_millis(250));
        assert_eq!(recuo_reconexao(1), Duration::from_millis(500));
        assert_eq!(recuo_reconexao(2), Duration::from_millis(1_000));
        assert_eq!(recuo_reconexao(9), Duration::from_millis(2_000));
    }

    #[test]
    fn reconexao_reatravessa_a_queda_e_entrega_o_quadro_seguinte() {
        use std::io::Write as _;
        use std::net::TcpListener;
        let ouvinte = TcpListener::bind("127.0.0.1:0").unwrap();
        let porta = ouvinte.local_addr().unwrap().port();
        let quadro = |delta: &str| {
            let corpo = format!("data: {{\"type\":\"session.text.delta\",\"data\":{{\"delta\":\"{delta}\"}}}}\n\n");
            format!("{:x}\r\n{}\r\n0\r\n\r\n", corpo.len(), corpo)
        };
        let servidor = std::thread::spawn(move || {
            for delta in ["um", "dois"] {
                let (mut fluxo, _) = ouvinte.accept().unwrap();
                let mut pedido = [0u8; 1024];
                let _ = fluxo.read(&mut pedido);
                let _ = fluxo.write_all(format!("HTTP/1.1 200 OK\r\nTransfer-Encoding: chunked\r\n\r\n{}", quadro(delta)).as_bytes());
            }
        });
        let base = format!("http://127.0.0.1:{porta}");
        let parar = AtomicBool::new(false);
        let mut recebidos: Vec<serde_json::Value> = Vec::new();
        for _ in 0..2 {
            let mut emitir = |q: serde_json::Value| recebidos.push(q);
            assert!(rodar_uma_conexao_sse(&base, "x", &parar, &mut emitir));
        }
        servidor.join().unwrap();
        assert_eq!(recebidos.len(), 2, "quadros: {recebidos:?}");
        assert_eq!(recebidos[0]["data"]["delta"], "um");
        assert_eq!(recebidos[1]["data"]["delta"], "dois");
    }
}
