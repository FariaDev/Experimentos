//! Ponte MCP `mesa` da casca (B.8): o servidor MCP embutido
//! (`mesa-mcp.mjs`, escrito na pasta da casca ao registrar) fala HTTP
//! loopback com token, como o cliente real; este módulo aceita o pedido,
//! emite `casca-mesa-pedido` para a janela executar (GeoGebra, cartão,
//! prévia/publicação de atividade) e devolve a resposta da casca ao MCP.
//! O arquivo da ponte (`{port, token}`) é o mesmo formato do host real.

use std::collections::HashMap;
use std::ffi::OsStr;
use std::io::{Read, Write};
use std::net::TcpListener;
use std::sync::mpsc::{channel, Receiver, Sender};
use std::sync::{Arc, Mutex};
use std::time::Duration;
use tauri::{AppHandle, Emitter, State};

/// Evento Tauri com cada pedido do tutor via MCP (`{id, kind, ...}`).
pub const EVENTO_MESA_PEDIDO: &str = "casca-mesa-pedido";

/// Prazo de uma resposta da casca (o fake desiste da chamada MCP em 20 s).
const PRAZO_RESPOSTA: Duration = Duration::from_secs(15);

/// Prazo da prévia/figura (B9): medir (até 6 s + settle 3 s) e imprimir
/// (até 10 s) cabem folgados em 35 s, mas o cliente MCP espera 30 s —
/// com 15 s a ponte devolvia 504 antes de a janela terminar, e o tutor
/// nunca via o PNG que a 1.5.3 devolve.
const PRAZO_IMAGEM: Duration = Duration::from_secs(35);

/// Prazo da proposta de revisão (B.11 fatia 11, DECISÃO nº 9): o diálogo
/// espera o aluno por até 120 s no host fiel (`review-proposal-host.cjs`)
/// e o cliente MCP espera 135 s — a ponte precisa esperar mais que o
/// prazo do diálogo, senão o `pending`/`timeout` fiel virava 504 aqui.
const PRAZO_REVISAO: Duration = Duration::from_secs(130);

/// Prazo do material do tutor (reabertura 20/12, D30/fix 473): o
/// `criar_pdf` da 1.5.3 espera até 65 s (`tutor-materials.cjs:94`
/// requestTimeout e o cliente `tutor-pdf/client.mjs`); a ponte não pode
/// devolver 504 antes do cliente MCP.
const PRAZO_MATERIAL: Duration = Duration::from_secs(65);

/// Fatia da espera ocupada em sondar o socket do cliente (B10): a cada
/// fatia, um `peek` diz se o cliente MCP desceu no meio do pedido.
const FATIA_ESPERA: Duration = Duration::from_millis(250);

/// O prazo de espera de um pedido desta rota (`review-proposal` é o
/// diálogo; prévia/figura/peça medem e imprimem; o resto é execução rápida).
fn prazo_do_pedido(kind: &str) -> Duration {
    match kind {
        "review-proposal" => PRAZO_REVISAO,
        "pdf-create" => PRAZO_MATERIAL,
        "activity-preview" | "figure-inspect" | "piece-inspect" => PRAZO_IMAGEM,
        _ => PRAZO_RESPOSTA,
    }
}

/// Evento Tauri quando o cliente MCP cai com um pedido em voo (`{id}`):
/// a janela aborta o pedido (revisão e material do tutor têm caminho de
/// cancelamento; o resto segue até o prazo).
pub const EVENTO_MESA_CANCELAR: &str = "casca-mesa-cancelar";

/// O que o shim precisa para registrar o MCP `mesa` no envio ao fake
/// (o `registerMesaMcp` do host real, subset).
#[derive(Debug, serde::Serialize)]
pub struct RegistroMesa {
    pub command: Vec<String>,
    pub environment: std::collections::BTreeMap<String, String>,
}

struct InternoMesa {
    pendentes: HashMap<String, Sender<serde_json::Value>>,
    token: String,
    iniciado: bool,
    contador: u64,
}

/// Estado da ponte: pedidos esperando a resposta da janela (compartilhado
/// entre o comando e a thread do ouvinte loopback).
pub struct EstadoMesa(pub Arc<Mutex<InternoMesa>>);

impl EstadoMesa {
    pub fn novo() -> Self {
        EstadoMesa(Arc::new(Mutex::new(InternoMesa {
            pendentes: HashMap::new(),
            token: String::new(),
            iniciado: false,
            contador: 0,
        })))
    }

    fn travar(&self) -> Result<std::sync::MutexGuard<'_, InternoMesa>, String> {
        self.0.lock().map_err(|_| "casca_mesa: trava envenenada; esperado estado íntegro.".to_string())
    }
}

/// Token da ponte: 16 bytes aleatórios do sistema em hex.
fn token_da_ponte() -> Result<String, getrandom::Error> {
    let mut bytes = [0u8; 16];
    getrandom::fill(&mut bytes)?;
    Ok(bytes.iter().map(|b| format!("{b:02x}")).collect())
}

/// O `node` do PATH (o comando que sobe o MCP no registro); `None` sem Node.
fn encontrar_node() -> Option<String> {
    encontrar_node_no_path(&std::env::var_os("PATH")?)
}

fn encontrar_node_no_path(caminho: &OsStr) -> Option<String> {
    let executavel = if cfg!(windows) { "node.exe" } else { "node" };
    std::env::split_paths(caminho).find_map(|dir| {
        if dir.as_os_str().is_empty() {
            return None;
        }
        let candidato = dir.join(executavel);
        let meta = std::fs::metadata(&candidato).ok()?;
        if !meta.is_file() {
            return None;
        }
        #[cfg(unix)]
        {
            use std::os::unix::fs::PermissionsExt;
            if meta.permissions().mode() & 0o111 == 0 {
                return None;
            }
        }
        candidato.into_os_string().into_string().ok()
    })
}

/// Registra o pedido e devolve o receptor da resposta da janela.
fn registrar_pedido(
    interno: &mut InternoMesa,
    kind: &str,
) -> (String, Receiver<serde_json::Value>) {
    let (tx, rx) = channel();
    interno.contador += 1;
    let id = format!("mesa-{}-{kind}", interno.contador);
    interno.pendentes.insert(id.clone(), tx);
    (id, rx)
}

/// Entrega a resposta da casca ao pedido `id`; `true` quando havia espera.
fn entregar_resposta(estado: &EstadoMesa, id: &str, resultado: serde_json::Value) -> bool {
    let remetente = match estado.travar() {
        Ok(mut interno) => interno.pendentes.remove(id),
        Err(_) => None,
    };
    match remetente {
        Some(tx) => tx.send(resultado).is_ok(),
        None => false,
    }
}

/// Responde um pedido que a janela executou (`casca_mesa_responder`).
#[tauri::command]
pub fn casca_mesa_responder(
    estado: State<'_, EstadoMesa>,
    id: String,
    resultado: serde_json::Value,
) -> bool {
    entregar_resposta(&estado, &id, resultado)
}

/// O caminho HTTP → o tipo de pedido à janela (rotas fiéis da 1.5.3; os
/// aliases da B.8 ficam para os clientes antigos da casca).
fn kind_do_caminho(caminho: &str) -> Option<&'static str> {
    match caminho {
        "/run" => Some("geogebra-run"),
        "/state" => Some("geogebra-state"),
        "/screenshot" => Some("geogebra-shot"),
        "/card" => Some("card"),
        "/activity" | "/activity/publish" => Some("activity-publish"),
        "/preview" | "/activity/preview" => Some("activity-preview"),
        "/peca" => Some("piece-publish"),
        "/ver-peca" | "/piece" => Some("piece-inspect"),
        "/figure" => Some("figure-inspect"),
        "/review-proposal" => Some("review-proposal"),
        "/pdf-page" => Some("pdf-page"),
        "/search" => Some("material-search"),
        "/materials" => Some("materials-list"),
        "/progress" => Some("progress-view"),
        "/notebook-page" => Some("notebook-page"),
        "/book-page" => Some("book-page"),
        "/pdf" => Some("pdf-create"),
        "/notes" => Some("note-suggest"),
        _ => None,
    }
}

/// Um pedido HTTP cru → `(caminho, token, corpo)`; formato fora do esperado
/// vira `None` (a conexão fecha sem resposta, como um servidor mínimo).
fn analisar_pedido_http(texto: &[u8]) -> Option<(String, String, serde_json::Value)> {
    let txt = String::from_utf8_lossy(texto).into_owned();
    let (cabeca, corpo_txt) = txt.split_once("\r\n\r\n")?;
    let mut linhas = cabeca.lines();
    let linha_pedido = linhas.next()?;
    let caminho = linha_pedido.split_whitespace().nth(1)?.to_string();
    let mut token = String::new();
    for linha in linhas {
        if let Some((nome, valor)) = linha.split_once(':') {
            if nome.trim().eq_ignore_ascii_case("x-summa-token") {
                token = valor.trim().to_string();
            }
        }
    }
    let corpo: serde_json::Value = if corpo_txt.trim().is_empty() {
        serde_json::json!({})
    } else {
        serde_json::from_str(corpo_txt).ok()?
    };
    Some((caminho, token, corpo))
}

fn responder_http(fluxo: &mut std::net::TcpStream, status: u16, corpo: &serde_json::Value) {
    /* R1 (revisão final da fatia 11): a espera do pedido põe o socket em
       não-bloqueante para sondar o cancelamento (`set_nonblocking(true)`
       em `atender_pedido`) e nunca restaura — um `write_all` aqui voltaria
       na hora com WouldBlock e truncaria em silêncio payloads grandes
       (PNG base64 de prévia/figura). Restaurar o bloqueante com teto de
       escrita e girar até escoar tudo ou o cliente cair de vez. */
    let _ = fluxo.set_nonblocking(false);
    let _ = fluxo.set_write_timeout(Some(Duration::from_secs(30)));
    let texto = corpo.to_string();
    let resposta = format!(
        "HTTP/1.1 {status} Resposta\r\nContent-Type: application/json\r\nContent-Length: {}\r\nConnection: close\r\n\r\n{texto}",
        texto.len()
    );
    let mut resto = resposta.as_bytes();
    while !resto.is_empty() {
        match fluxo.write(resto) {
            Ok(0) => break,
            Ok(n) => resto = &resto[n..],
            Err(ref erro) if erro.kind() == std::io::ErrorKind::Interrupted => continue,
            Err(_) => break,
        }
    }
}

/// Lê um pedido HTTP inteiro (cabeça + corpo por `Content-Length`).
fn ler_pedido_http(fluxo: &mut std::net::TcpStream) -> Option<(String, String, serde_json::Value)> {
    fluxo.set_read_timeout(Some(Duration::from_secs(10))).ok();
    let mut cru: Vec<u8> = Vec::new();
    let mut buf = [0u8; 8192];
    loop {
        match fluxo.read(&mut buf) {
            Ok(0) => break,
            Ok(n) => cru.extend_from_slice(&buf[..n]),
            Err(_) => return None,
        }
        let txt = String::from_utf8_lossy(&cru).into_owned();
        let Some((cabeca, corpo_txt)) = txt.split_once("\r\n\r\n") else { continue };
        let mut tamanho = 0usize;
        for linha in cabeca.lines() {
            if let Some((nome, valor)) = linha.split_once(':') {
                if nome.trim().eq_ignore_ascii_case("content-length") {
                    tamanho = valor.trim().parse().unwrap_or(0);
                }
            }
        }
        if corpo_txt.len() >= tamanho {
            return analisar_pedido_http(&cru);
        }
    }
    analisar_pedido_http(&cru)
}

/// Um pedido da ponte: confere o token, emite à janela e espera a resposta.
fn atender_pedido(fluxo: &mut std::net::TcpStream, app: &AppHandle, estado: &EstadoMesa) {
    let Some((caminho, token, corpo)) = ler_pedido_http(fluxo) else { return };
    let Some(kind) = kind_do_caminho(&caminho) else {
        responder_http(fluxo, 404, &serde_json::json!({"error": format!("caminho {caminho} fora da ponte mesa")}));
        return;
    };
    let (id, rx) = {
        let mut interno = match estado.travar() {
            Ok(v) => v,
            Err(_) => return,
        };
        if token.is_empty() || token != interno.token {
            responder_http(fluxo, 401, &serde_json::json!({"error": "token da ponte mesa recusado"}));
            return;
        }
        registrar_pedido(&mut interno, kind)
    };
    let mut pedido = serde_json::json!({"id": id, "kind": kind});
    if let Some(objeto) = corpo.as_object() {
        for (chave, valor) in objeto {
            pedido[chave] = valor.clone();
        }
    }
    /* O corpo pode trazer o seu próprio `kind` (o sub-tipo do cartão:
       quiz/perguntar/note) — ele desce como `cardKind` para o executor. */
    if let Some(sub) = pedido.get("kind").filter(|v| v.as_str() != Some(kind)).cloned() {
        pedido["cardKind"] = sub;
    }
    pedido["id"] = serde_json::json!(id);
    pedido["kind"] = serde_json::json!(kind);
    let _ = app.emit(EVENTO_MESA_PEDIDO, pedido);
    /* B10: a espera vota em fatias e sonda o socket — se o cliente MCP
       cair no meio (o `res.on('close')` fiel), avisa a janela para abortar
       o pedido em vez de deixar a proposta órfã até o prazo. */
    let _ = fluxo.set_nonblocking(true);
    let limite = std::time::Instant::now() + prazo_do_pedido(kind);
    let mut buf = [0u8; 1];
    loop {
        match rx.recv_timeout(FATIA_ESPERA) {
            Ok(resultado) => {
                responder_http(fluxo, 200, &resultado);
                return;
            }
            Err(std::sync::mpsc::RecvTimeoutError::Disconnected) => {
                let _ = estado.travar().map(|mut interno| { interno.pendentes.remove(&id); });
                return;
            }
            Err(std::sync::mpsc::RecvTimeoutError::Timeout) => {
                if std::time::Instant::now() >= limite {
                    let _ = estado.travar().map(|mut interno| { interno.pendentes.remove(&id); });
                    responder_http(fluxo, 504, &serde_json::json!({"error": "a casca não respondeu à ponte mesa a tempo"}));
                    return;
                }
                match fluxo.peek(&mut buf) {
                    Ok(0) => {
                        /* EOF: o cliente desceu. Não há para quem responder. */
                        let _ = estado.travar().map(|mut interno| { interno.pendentes.remove(&id); });
                        let _ = app.emit(EVENTO_MESA_CANCELAR, serde_json::json!({"id": id}));
                        return;
                    }
                    Ok(_) => { /* dado novo do cliente: o pedido não o lê */ }
                    Err(ref erro) if erro.kind() == std::io::ErrorKind::WouldBlock => {}
                    Err(_) => {
                        let _ = estado.travar().map(|mut interno| { interno.pendentes.remove(&id); });
                        let _ = app.emit(EVENTO_MESA_CANCELAR, serde_json::json!({"id": id}));
                        return;
                    }
                }
            }
        }
    }
}

/// Sobe o ouvinte da ponte uma vez e escreve o arquivo da ponte + o script
/// do MCP; devolve o registro que o shim manda ao fake no envio, sem `cwd`
/// como o `mesaMcpConfig` fiel (a pasta da conversa vai só em
/// `location[directory]`). Valida a pasta recebida antes de subir a ponte.
#[tauri::command]
pub fn casca_mesa_registro(
    app: AppHandle,
    estado: State<'_, EstadoMesa>,
    pasta: String,
) -> Result<RegistroMesa, String> {
    let dir = crate::dir_casca();
    let runtime = crate::opencode_processo::raiz_runtime(
        std::path::Path::new(&dir),
        &crate::opencode_processo::arquivo_config(std::path::Path::new(&dir)),
    );
    crate::opencode_processo::pasta_conversa_de_caminho(&runtime, &pasta)?;
    let node = encontrar_node().ok_or_else(|| {
        "casca_mesa_registro: recebido pedido sem `node` no PATH; esperado Node para subir o servidor MCP mesa.".to_string()
    })?;
    let ponte = format!("{dir}/mesa-ponte.json");
    let script = format!("{dir}/mesa-mcp.mjs");
    {
        let mut interno = estado.travar()?;
        if !interno.iniciado {
            let token = token_da_ponte().map_err(|e| {
                format!("casca_mesa_registro: falha ao gerar token da ponte ({e}); esperado acesso à fonte aleatória do sistema.")
            })?;
            let ouvinte = TcpListener::bind("127.0.0.1:0").map_err(|e| {
                format!("casca_mesa_registro: recebido pedido de ponte loopback ({e}); esperado porta livre em 127.0.0.1.")
            })?;
            let porta = ouvinte.local_addr().map_err(|e| format!("casca_mesa_registro: porta da ponte ilegível ({e})."))?.port();
            crate::config::gravar_atomico(
                std::path::Path::new(&ponte),
                serde_json::json!({"port": porta, "token": token}).to_string().as_bytes(),
            )
                .map_err(|e| format!("casca_mesa_registro: recebido arquivo da ponte {ponte:?} ({e}); esperado escrita na pasta da casca."))?;
            interno.token = token;
            interno.iniciado = true;
            let compartilhado = EstadoMesa(estado.0.clone());
            std::thread::spawn(move || loop {
                let Ok((mut fluxo, _)) = ouvinte.accept() else { continue };
                let app2 = app.clone();
                let estado2 = EstadoMesa(compartilhado.0.clone());
                std::thread::spawn(move || atender_pedido(&mut fluxo, &app2, &estado2));
            });
        }
    }
    crate::config::gravar_atomico(std::path::Path::new(&script), include_str!("mesa-mcp.mjs").as_bytes())
        .map_err(|e| format!("casca_mesa_registro: recebido script do MCP {script:?} ({e}); esperado escrita na pasta da casca."))?;
    let guias = format!("{dir}/mesa-guias.mjs");
    crate::config::gravar_atomico(std::path::Path::new(&guias), include_str!("mesa-guias.mjs").as_bytes())
        .map_err(|e| format!("casca_mesa_registro: recebido guias do MCP {guias:?} ({e}); esperado escrita na pasta da casca."))?;
    let token_ponte = estado.travar()?.token.clone();
    let porta_ponte = std::fs::read_to_string(&ponte)
        .ok()
        .and_then(|texto| serde_json::from_str::<serde_json::Value>(&texto).ok())
        .and_then(|valor| valor.get("port").and_then(|p| p.as_u64()))
        .ok_or_else(|| "casca_mesa_registro: recebido arquivo da ponte sem porta; esperado {port, token} na pasta da casca.".to_string())?;
    let concessao = |sufixo: &str| {
        serde_json::json!({"url": format!("http://127.0.0.1:{porta_ponte}{sufixo}"), "token": token_ponte}).to_string()
    };
    let mut environment = std::collections::BTreeMap::new();
    environment.insert("SUMMA_MESA_BRIDGE".to_string(), ponte.clone());
    environment.insert("LEARNING_DESK_GGB_BRIDGE".to_string(), ponte);
    environment.insert("LEARNING_DESK_ACTIVITY_BRIDGE".to_string(), concessao("/activity"));
    environment.insert("LEARNING_DESK_MATERIAL_BRIDGE".to_string(), concessao("/pdf"));
    environment.insert("LEARNING_DESK_CARD_BRIDGE".to_string(), concessao("/activity"));
    environment.insert("LEARNING_DESK_TUTOR_LANGUAGE".to_string(), "pt-BR".to_string());
    Ok(RegistroMesa {command: vec![node, script], environment})
}

#[cfg(test)]
mod test_mesa {
    use super::*;

    #[test]
    fn caminhos_mapeiam_para_os_tipos_da_janela() {
        assert_eq!(kind_do_caminho("/run"), Some("geogebra-run"));
        assert_eq!(kind_do_caminho("/activity/preview"), Some("activity-preview"));
        assert_eq!(kind_do_caminho("/preview"), Some("activity-preview"));
        assert_eq!(kind_do_caminho("/activity"), Some("activity-publish"));
        assert_eq!(kind_do_caminho("/peca"), Some("piece-publish"));
        assert_eq!(kind_do_caminho("/ver-peca"), Some("piece-inspect"));
        assert_eq!(kind_do_caminho("/figure"), Some("figure-inspect"));
        assert_eq!(kind_do_caminho("/review-proposal"), Some("review-proposal"));
        assert_eq!(kind_do_caminho("/pdf-page"), Some("pdf-page"));
        assert_eq!(kind_do_caminho("/search"), Some("material-search"));
        assert_eq!(kind_do_caminho("/materials"), Some("materials-list"));
        assert_eq!(kind_do_caminho("/progress"), Some("progress-view"));
        assert_eq!(kind_do_caminho("/notebook-page"), Some("notebook-page"));
        assert_eq!(kind_do_caminho("/book-page"), Some("book-page"));
        assert_eq!(kind_do_caminho("/pdf"), Some("pdf-create"));
        assert_eq!(kind_do_caminho("/notes"), Some("note-suggest"));
        assert_eq!(kind_do_caminho("/outra"), None);
    }

    #[test]
    fn prazo_da_revisao_espera_o_dialogo_e_o_resto_espera_a_janela() {
        /* Fatia 11 (#9): o diálogo dura até 120 s no host fiel. B9: prévia e
           figura medem e imprimem — 35 s, mais que os 30 s do cliente MCP;
           a peça agora também mede e imprime a folha; o resto segue no
           prazo curto de sempre. */
        assert_eq!(prazo_do_pedido("review-proposal"), Duration::from_secs(130));
        assert_eq!(prazo_do_pedido("pdf-create"), Duration::from_secs(65));
        assert_eq!(prazo_do_pedido("figure-inspect"), Duration::from_secs(35));
        assert_eq!(prazo_do_pedido("activity-preview"), Duration::from_secs(35));
        assert_eq!(prazo_do_pedido("piece-inspect"), Duration::from_secs(35));
        assert_eq!(prazo_do_pedido("card"), Duration::from_secs(15));
    }

    #[test]
    fn resposta_grande_nao_trunca_com_socket_nao_bloqueante_r1() {
        /* R1: socket em não-bloqueante (como a espera do pedido deixa) e
           payload maior que o buffer do socket — sem restaurar o modo
           bloqueante, a escrita voltava WouldBlock e truncava o corpo. */
        let ouvinte = std::net::TcpListener::bind("127.0.0.1:0").unwrap();
        let endereco = ouvinte.local_addr().unwrap();
        let mut cliente = std::net::TcpStream::connect(endereco).unwrap();
        let (mut servidor, _) = ouvinte.accept().unwrap();
        servidor.set_nonblocking(true).unwrap();
        let corpo = serde_json::json!({"data": "x".repeat(4 * 1024 * 1024)});
        /* Escrita em thread própria: o payload excede o buffer do socket,
           então o leitor precisa drenar em paralelo (como o cliente MCP
           real), senão a escrita bloqueia até o teto e trunca. */
        let escritor = std::thread::spawn(move || {
            responder_http(&mut servidor, 200, &corpo);
            servidor.shutdown(std::net::Shutdown::Write).unwrap();
        });
        cliente.set_read_timeout(Some(Duration::from_secs(10))).unwrap();
        let mut lido: Vec<u8> = Vec::new();
        let mut buf = [0u8; 65536];
        loop {
            match cliente.read(&mut buf) {
                Ok(0) => break,
                Ok(n) => lido.extend_from_slice(&buf[..n]),
                Err(_) => break,
            }
        }
        escritor.join().unwrap();
        let texto = String::from_utf8(lido).unwrap();
        let (cabeca, corpo_txt) = texto.split_once("\r\n\r\n").unwrap();
        let tamanho: usize = cabeca
            .lines()
            .find_map(|l| l.to_ascii_lowercase().strip_prefix("content-length:").map(|v| v.trim().to_string()))
            .unwrap()
            .parse()
            .unwrap();
        assert_eq!(corpo_txt.len(), tamanho);
        assert_eq!(
            serde_json::from_str::<serde_json::Value>(corpo_txt).unwrap()["data"].as_str().unwrap().len(),
            4 * 1024 * 1024
        );
    }

    #[test]
    fn pedido_http_separa_caminho_token_e_corpo() {
        let (caminho, token, corpo) = analisar_pedido_http(
            b"POST /run HTTP/1.1\r\nx-summa-token: abc\r\nContent-Length: 7\r\n\r\n{\"a\":1}",
        ).unwrap();
        assert_eq!(caminho, "/run");
        assert_eq!(token, "abc");
        assert_eq!(corpo["a"], 1);
    }

    #[test]
    fn resposta_chega_quem_esperava() {
        let estado = EstadoMesa::novo();
        let (id, rx) = {
            let mut interno = estado.travar().unwrap();
            registrar_pedido(&mut interno, "card")
        };
        assert!(entregar_resposta(&estado, &id, serde_json::json!({"ok": true})));
        assert!(!entregar_resposta(&estado, "mesa-999-card", serde_json::json!({})));
        assert_eq!(rx.recv_timeout(Duration::from_secs(1)).unwrap()["ok"], true);
    }

    #[test]
    fn encontra_node_no_path_com_varias_entradas() {
        let pasta = tempfile::tempdir().unwrap();
        let ausente = pasta.path().join("sem executável");
        let com_node = pasta.path().join("com executável");
        std::fs::create_dir(&com_node).unwrap();
        let node = com_node.join(if cfg!(windows) { "node.exe" } else { "node" });
        std::fs::write(&node, []).unwrap();
        #[cfg(unix)]
        let caminho = {
            use std::os::unix::{ffi::OsStrExt, fs::PermissionsExt};
            std::fs::set_permissions(&node, std::fs::Permissions::from_mode(0o755)).unwrap();
            let nao_utf8 = std::path::Path::new(std::ffi::OsStr::from_bytes(b"sem-\xff"));
            std::env::join_paths([nao_utf8, &ausente, &com_node]).unwrap()
        };
        #[cfg(not(unix))]
        let caminho = std::env::join_paths([&ausente, &com_node]).unwrap();

        assert_eq!(
            encontrar_node_no_path(&caminho).as_deref(),
            Some(node.to_str().unwrap())
        );
    }

    #[test]
    fn token_tem_32_hex_e_node_existe_nesta_maquina() {
        let token = token_da_ponte().unwrap();
        assert_eq!(token.len(), 32);
        assert!(token.chars().all(|c| c.is_ascii_hexdigit()));
        assert!(encontrar_node().is_some(), "PATH sem node; esperado Node para o MCP");
    }
}
