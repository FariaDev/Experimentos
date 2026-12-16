//! O `desk.log` da casca (B.9): uma linha JSON por entrada com rotação em
//! 256 KB, como o `desk-log.cjs` fiel, mais a versão legível que o "Ver o
//! log" do Sobre abre no editor (o `open-log` fiel do `update-host.cjs`).

use serde::Serialize;
use std::sync::mpsc::{self, Sender};
use std::sync::{Mutex, OnceLock};

const ROTATE_BYTES: u64 = 262_144;

static TAMANHO_LOG: Mutex<u64> = Mutex::new(u64::MAX);

enum PedidoDesklog {
    Anexar { dir: String, area: String, mensagem: String, agora_ms: u64 },
    Sincronizar(Sender<()>),
}

static FILA_DESKLOG: OnceLock<Sender<PedidoDesklog>> = OnceLock::new();

fn caminho_log(dir: &str) -> String {
    format!("{dir}/desk.log")
}

fn tamanho_inicial(dir: &str) -> u64 {
    std::fs::metadata(caminho_log(dir)).map(|m| m.len()).unwrap_or(0)
}

fn agora_ms() -> u64 {
    std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map(|d| d.as_millis() as u64)
        .unwrap_or(0)
}

/// Gravador único em segundo plano: a escrita no disco sai do thread principal
/// do Tauri e preserva a ordem de chegada das linhas. Um `desk.log` em volume
/// lento (Hd externo sob contenção) não segura os invokes do boot.
fn remetente_desklog() -> &'static Sender<PedidoDesklog> {
    FILA_DESKLOG.get_or_init(|| {
        let (remetente, destinatario) = mpsc::channel::<PedidoDesklog>();
        let _ = std::thread::Builder::new()
            .name("summa-desklog".to_string())
            .spawn(move || {
                for pedido in destinatario {
                    match pedido {
                        PedidoDesklog::Anexar { dir, area, mensagem, agora_ms } => {
                            gravar_linha(&dir, &area, &mensagem, agora_ms)
                        }
                        PedidoDesklog::Sincronizar(aviso) => {
                            let _ = aviso.send(());
                        }
                    }
                }
            });
        remetente
    })
}

/// Enfileira a linha no gravador em segundo plano e volta sem tocar o disco.
pub fn enfileirar(dir: &str, area: &str, mensagem: &str) {
    let pedido = PedidoDesklog::Anexar {
        dir: dir.to_string(),
        area: area.to_string(),
        mensagem: mensagem.to_string(),
        agora_ms: agora_ms(),
    };
    let _ = remetente_desklog().send(pedido);
}

/// Espera a fila ser gravada (usado antes de ler o `desk.log` no "Ver o log").
pub fn sincronizar() {
    let (aviso, espera) = mpsc::channel::<()>();
    if remetente_desklog().send(PedidoDesklog::Sincronizar(aviso)).is_ok() {
        let _ = espera.recv();
    }
}

/// Grava uma linha JSON no `desk.log`; nunca lança (como o gravador fiel).
/// O instante é epoch em milissegundos, próximo do `ts` do formato fiel.
pub fn anexar(dir: &str, area: &str, mensagem: &str) {
    gravar_linha(dir, area, mensagem, agora_ms());
}

fn gravar_linha(dir: &str, area: &str, mensagem: &str, agora_ms: u64) {
    let _ = std::fs::create_dir_all(dir);
    let entrada = serde_json::json!({
        "ts": agora_ms,
        "level": "info",
        "area": area,
        "msg": mensagem,
    })
    .to_string();
    let mut tamanho = TAMANHO_LOG.lock().unwrap_or_else(|e| e.into_inner());
    if *tamanho == u64::MAX {
        *tamanho = tamanho_inicial(dir);
    }
    if *tamanho > ROTATE_BYTES {
        let _ = std::fs::rename(caminho_log(dir), format!("{}/desk.log.1", dir));
        *tamanho = 0;
    }
    use std::io::Write;
    if let Ok(mut arquivo) = std::fs::OpenOptions::new()
        .create(true)
        .append(true)
        .open(caminho_log(dir))
    {
        if arquivo.write_all(format!("{entrada}\n").as_bytes()).is_ok() {
            *tamanho += entrada.len() as u64 + 1;
        }
    }
}

fn ler_se_existe(caminho: &str) -> String {
    std::fs::read_to_string(caminho).unwrap_or_default()
}

/// O texto legível do log (o `readableLog` fiel): cada linha JSON vira
/// `ts level area msg`; linha que não é JSON passa como veio.
pub fn texto_legivel(junta: &str) -> String {
    let mut linhas: Vec<String> = Vec::new();
    for linha in junta.lines() {
        if linha.trim().is_empty() {
            continue;
        }
        match serde_json::from_str::<serde_json::Value>(linha) {
            Ok(valor) => {
                let ts = valor.get("ts").and_then(|v| v.as_u64()).unwrap_or(0);
                let level = valor.get("level").and_then(|v| v.as_str()).unwrap_or("info");
                let area = valor.get("area").and_then(|v| v.as_str()).unwrap_or("");
                let msg = valor.get("msg").and_then(|v| v.as_str()).unwrap_or("");
                linhas.push(format!("{ts} {level} {area} {msg}").trim().to_string());
            }
            Err(_) => linhas.push(linha.to_string()),
        }
    }
    if linhas.is_empty() {
        "(log vazio)\n".to_string()
    } else {
        format!("{}\n", linhas.join("\n"))
    }
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ResultadoLog {
    pub ok: bool,
    pub caminho: String,
}

/// O `open-log` fiel: junta `desk.log.1` + `desk.log` na versão legível ao
/// lado e abre no editor padrão do SO, como o `shell.openPath`.
/// `SUMMA_NATIVO_CASCA_LOG_SEM_ABRIR=1` só grava (costura das provas).
#[tauri::command]
pub fn casca_abrir_log(dir_casca: String) -> Result<ResultadoLog, String> {
    sincronizar();
    let junta = format!(
        "{}{}",
        ler_se_existe(&format!("{dir_casca}/desk.log.1")),
        ler_se_existe(&caminho_log(&dir_casca))
    );
    let legivel = format!("{dir_casca}/desk-legivel.log");
    std::fs::write(&legivel, texto_legivel(&junta))
        .map_err(|e| format!("casca_abrir_log: recebido log em {dir_casca:?}; esperado escrita em {legivel:?}: {e}"))?;
    if std::env::var("SUMMA_NATIVO_CASCA_LOG_SEM_ABRIR").as_deref() == Ok("1") {
        eprintln!("[casca-log] legivel gravado sem abrir caminho={legivel}");
        return Ok(ResultadoLog { ok: true, caminho: legivel });
    }
    crate::abrir_so::abrir_caminho(std::path::Path::new(&legivel)).map_err(|e| {
        format!("casca_abrir_log: recebido caminho {legivel:?}; esperado abertura no editor padrão: {e}")
    })?;
    eprintln!("[casca-log] legivel aberto caminho={legivel}");
    Ok(ResultadoLog { ok: true, caminho: legivel })
}

/// O `open-xournal` fiel (`shell.openPath` fora do Linux; `spawn` do binário
/// no Linux) como comando genérico: abre o caminho no aplicativo padrão do
/// SO. Vazio é recusa nomeada no formato do porte; o chamador traduz a falha
/// no texto catalogado `err.xournal.launchFailed`.
#[tauri::command]
pub fn casca_abrir_caminho(caminho: String) -> Result<(), String> {
    if caminho.trim().is_empty() {
        return Err(format!(
            "casca_abrir_caminho: recebido {caminho:?}; esperado caminho não vazio para abrir"
        ));
    }
    #[cfg(target_os = "linux")]
    let resultado = std::process::Command::new(&caminho)
        .spawn()
        .map(|_| ())
        .map_err(|e| e.to_string());
    #[cfg(not(target_os = "linux"))]
    let resultado = crate::abrir_so::abrir_caminho(std::path::Path::new(&caminho));
    resultado.map_err(|e| {
        format!("casca_abrir_caminho: recebido caminho {caminho:?}; esperado abertura aceita pelo sistema: {e}")
    })
}

#[cfg(test)]
mod testes_desklog {
    use super::*;

    #[test]
    fn json_vira_linha_legivel_e_torto_passa() {
        let junta = "{\"ts\":7,\"level\":\"warn\",\"area\":\"casca\",\"msg\":\"oi\"}\nlinha solta\n";
        let texto = texto_legivel(junta);
        assert!(texto.contains("7 warn casca oi"), "texto: {texto}");
        assert!(texto.contains("linha solta"));
        assert_eq!(texto_legivel(""), "(log vazio)\n");
    }

    #[test]
    fn anexa_e_rele_pelo_arquivo() {
        let dir = std::env::temp_dir().join(format!("summa-desklog-{}", std::process::id()));
        let _ = std::fs::create_dir_all(&dir);
        let dir = dir.to_string_lossy().into_owned();
        *TAMANHO_LOG.lock().unwrap() = u64::MAX;
        anexar(&dir, "casca", "mensagem de teste");
        let lido = ler_se_existe(&caminho_log(&dir));
        assert!(lido.contains("\"msg\":\"mensagem de teste\""), "lido: {lido}");
        assert!(texto_legivel(&lido).contains("mensagem de teste"));
    }

    #[test]
    fn fila_grava_em_ordem_e_sincroniza() {
        let dir = std::env::temp_dir().join(format!("summa-desklog-fila-{}", std::process::id()));
        let _ = std::fs::remove_dir_all(&dir);
        let _ = std::fs::create_dir_all(&dir);
        let dir = dir.to_string_lossy().into_owned();
        for indice in 0..5 {
            enfileirar(&dir, "casca", &format!("linha {indice}"));
        }
        sincronizar();
        let lido = ler_se_existe(&caminho_log(&dir));
        let posicoes: Vec<usize> = (0..5)
            .map(|indice| {
                lido.find(&format!("\"msg\":\"linha {indice}\""))
                    .unwrap_or_else(|| panic!("faltou a linha {indice} em {lido}"))
            })
            .collect();
        assert!(posicoes.windows(2).all(|par| par[0] < par[1]), "ordem preservada: {lido}");
        let _ = std::fs::remove_dir_all(&dir);
    }

    #[test]
    fn abrir_caminho_vazio_recusa_nomeado() {
        let erro = casca_abrir_caminho(String::new()).unwrap_err();
        assert!(erro.contains("esperado caminho não vazio"), "erro: {erro}");
        let erro_espacos = casca_abrir_caminho("   ".to_string()).unwrap_err();
        assert!(erro_espacos.contains("esperado caminho não vazio"), "erro: {erro_espacos}");
    }
}
