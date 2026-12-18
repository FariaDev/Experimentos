//! O `desk.log` da casca (B.9): uma linha JSON por entrada com rotação em
//! 256 KB, como o `desk-log.cjs` fiel, mais a versão legível que o "Ver o
//! log" do Sobre abre no editor (o `open-log` fiel do `update-host.cjs`).

use serde::Serialize;
use std::sync::Mutex;

const ROTATE_BYTES: u64 = 262_144;

static TAMANHO_LOG: Mutex<u64> = Mutex::new(u64::MAX);

/// `SUMMA_NATIVO_DEBUG=1`: a mesma flag que liga `config.debug` e
/// `window.__SUMMA_DEBUG__` no renderer (`src/main.js:41`). Fonte única do
/// gate de diagnóstico (stderr e `desk.log`).
pub fn debug_ligado() -> bool {
    std::env::var("SUMMA_NATIVO_DEBUG").as_deref() == Ok("1")
}

fn caminho_log(dir: &str) -> String {
    format!("{dir}/desk.log")
}

fn tamanho_inicial(dir: &str) -> u64 {
    std::fs::metadata(caminho_log(dir)).map(|m| m.len()).unwrap_or(0)
}

/// Grava uma linha JSON no `desk.log` com área/nível dados; nunca lança
/// (como o gravador fiel). O instante é epoch em milissegundos, próximo do
/// `ts` do formato fiel.
pub fn anexar_entrada(dir: &str, area: &str, level: &str, mensagem: &str) {
    let mensagem = mensagem.trim_end();
    if mensagem.is_empty() {
        return;
    }
    let agora_ms = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map(|d| d.as_millis() as u64)
        .unwrap_or(0);
    let entrada = serde_json::json!({
        "ts": agora_ms,
        "level": level,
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

/// Grava uma linha JSON no `desk.log`; nunca lança (como o gravador fiel).
pub fn anexar(dir: &str, area: &str, mensagem: &str) {
    anexar_entrada(dir, area, "info", mensagem);
}

/// Entrada do `registrar_log` já classificada para o `desk.log`.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct EntradaRegistro {
    pub area: &'static str,
    pub level: &'static str,
    pub mensagem: String,
}

/// Contrapartida 1.5.3: o renderer (`window.desk.logError`) chega ao main
/// pelo canal `desk-log` e vira `appendLog('renderer', line, {level:'error'})`
/// (`desk/src/boot-ipc-host.mts:89`), sem gate de debug. O resto que chega
/// pelo `registrar_log` é diagnóstico do porte (`SUMMA_CASCA REAL/STUB`,
/// `SUMMA_TESTE_ESTADO`, `SUMMA_ATUALIZADOR`) e só grava com
/// `SUMMA_NATIVO_DEBUG=1`.
pub fn entrada_do_registro(mensagem: &str, debug: bool) -> Option<EntradaRegistro> {
    if let Some(resto) = mensagem.strip_prefix("SUMMA_CASCA_ERRO ") {
        return Some(EntradaRegistro {
            area: "renderer",
            level: "error",
            mensagem: resto.to_string(),
        });
    }
    if !mensagem.starts_with("SUMMA_") {
        return Some(EntradaRegistro {
            area: "renderer",
            level: "error",
            mensagem: mensagem.to_string(),
        });
    }
    debug.then(|| EntradaRegistro {
        area: "casca",
        level: "info",
        mensagem: mensagem.to_string(),
    })
}

/// Gate único do `registrar_log`: stderr de diagnóstico e escrita no
/// `desk.log`. O `stderr` é injetado para o teste usar um fake nomeado.
pub fn registrar_mensagem(
    dir: &str,
    mensagem: &str,
    debug: bool,
    casca_real: bool,
    mut escrever_stderr: impl FnMut(&str),
) {
    if debug {
        escrever_stderr(&format!(
            "[summa-nativo-tauri] {}",
            mensagem.chars().take(500).collect::<String>()
        ));
    }
    if let Some(entrada) = entrada_do_registro(mensagem, debug) {
        if casca_real {
            anexar_entrada(dir, entrada.area, entrada.level, &entrada.mensagem);
        }
    }
}

fn ler_se_existe(caminho: &str) -> String {
    std::fs::read_to_string(caminho).unwrap_or_default()
}

/// O `appendLog` da 1.5.3 para os eventos que já existem no porte: grava
/// área, nível e frase no `desk.log` da casca, sem gate de debug (a 1.5.3
/// grava sempre). Nunca lança.
#[tauri::command]
pub fn casca_desk_log(area: String, level: String, mensagem: String) {
    anexar_entrada(&crate::dir_casca(), &area, &level, &mensagem);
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
    let junta = format!(
        "{}{}",
        ler_se_existe(&format!("{dir_casca}/desk.log.1")),
        ler_se_existe(&caminho_log(&dir_casca))
    );
    let legivel = format!("{dir_casca}/desk-legivel.log");
    std::fs::write(&legivel, texto_legivel(&junta))
        .map_err(|e| format!("casca_abrir_log: recebido log em {dir_casca:?}; esperado escrita em {legivel:?}: {e}"))?;
    if std::env::var("SUMMA_NATIVO_CASCA_LOG_SEM_ABRIR").as_deref() == Ok("1") {
        diag!("[casca-log] legivel gravado sem abrir caminho={legivel}");
        return Ok(ResultadoLog { ok: true, caminho: legivel });
    }
    crate::abrir_so::abrir_caminho(std::path::Path::new(&legivel)).map_err(|e| {
        format!("casca_abrir_log: recebido caminho {legivel:?}; esperado abertura no editor padrão: {e}")
    })?;
    diag!("[casca-log] legivel aberto caminho={legivel}");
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
    fn anexar_entrada_grava_area_e_nivel_fieis() {
        let dir = dir_do_teste("warn-ggb");
        anexar_entrada(
            &dir,
            "ggb",
            "warn",
            "construção não salva: 400001 caracteres passam do teto de 400000",
        );
        let lido = ler_se_existe(&caminho_log(&dir));
        assert!(lido.contains("\"area\":\"ggb\""), "lido: {lido}");
        assert!(lido.contains("\"level\":\"warn\""), "lido: {lido}");
        assert!(
            lido.contains("\"msg\":\"construção não salva: 400001 caracteres passam do teto de 400000\""),
            "lido: {lido}"
        );
        let _ = std::fs::remove_dir_all(&dir);
    }

    /// Fake nomeado do stderr do `registrar_log` nos testes do gate.
    struct StderrFake {
        linhas: Vec<String>,
    }

    impl StderrFake {
        fn novo() -> Self {
            Self { linhas: Vec::new() }
        }

        fn escrever(&mut self, linha: &str) {
            self.linhas.push(linha.to_string());
        }
    }

    fn dir_do_teste(nome: &str) -> String {
        let dir = std::env::temp_dir().join(format!("summa-desklog-{}-{nome}", std::process::id()));
        let _ = std::fs::remove_dir_all(&dir);
        let _ = std::fs::create_dir_all(&dir);
        *TAMANHO_LOG.lock().unwrap() = u64::MAX;
        dir.to_string_lossy().into_owned()
    }

    #[test]
    fn sem_debug_registrar_real_sem_contrapartida_nao_grava_desk_log_nem_stderr() {
        let dir = dir_do_teste("real-sem-debug");
        let mut stderr = StderrFake::novo();
        registrar_mensagem(
            &dir,
            "SUMMA_CASCA REAL desk.openSession sessao=ses_123",
            false,
            true,
            |linha| stderr.escrever(linha),
        );
        assert!(!std::path::Path::new(&caminho_log(&dir)).exists(), "sem debug não cria desk.log");
        assert!(stderr.linhas.is_empty(), "sem debug não escreve stderr: {:?}", stderr.linhas);
        let _ = std::fs::remove_dir_all(&dir);
    }

    #[test]
    fn com_debug_registrar_real_grava_desk_log_e_stderr() {
        let dir = dir_do_teste("real-com-debug");
        let mut stderr = StderrFake::novo();
        registrar_mensagem(
            &dir,
            "SUMMA_CASCA REAL desk.openSession sessao=ses_123",
            true,
            true,
            |linha| stderr.escrever(linha),
        );
        let lido = ler_se_existe(&caminho_log(&dir));
        assert!(lido.contains("\"area\":\"casca\""), "lido: {lido}");
        assert!(lido.contains("\"level\":\"info\""), "lido: {lido}");
        assert!(lido.contains("\"msg\":\"SUMMA_CASCA REAL desk.openSession sessao=ses_123\""), "lido: {lido}");
        assert_eq!(
            stderr.linhas,
            vec!["[summa-nativo-tauri] SUMMA_CASCA REAL desk.openSession sessao=ses_123".to_string()]
        );
        let _ = std::fs::remove_dir_all(&dir);
    }

    #[test]
    fn linha_do_renderer_da_153_continua_sem_debug_com_area_e_nivel_fieis() {
        let dir = dir_do_teste("renderer-sem-debug");
        let mut stderr = StderrFake::novo();
        registrar_mensagem(
            &dir,
            "SUMMA_CASCA_ERRO PDF não abriu: falha sintética",
            false,
            true,
            |linha| stderr.escrever(linha),
        );
        let lido = ler_se_existe(&caminho_log(&dir));
        assert!(lido.contains("\"area\":\"renderer\""), "lido: {lido}");
        assert!(lido.contains("\"level\":\"error\""), "lido: {lido}");
        assert!(lido.contains("\"msg\":\"PDF não abriu: falha sintética\""), "lido: {lido}");
        assert!(stderr.linhas.is_empty(), "renderer não espelha stderr do porte: {:?}", stderr.linhas);
        let _ = std::fs::remove_dir_all(&dir);
    }

    #[test]
    fn diagnostico_do_porte_sem_prefixo_tambem_so_sai_com_debug() {
        assert_eq!(entrada_do_registro("SUMMA_TESTE_ESTADO {}", false), None);
        assert_eq!(entrada_do_registro("SUMMA_ATUALIZADOR verificando", false), None);
        assert_eq_area_renderer(entrada_do_registro("erro cru do renderer", false));
    }

    fn assert_eq_area_renderer(entrada: Option<EntradaRegistro>) {
        let entrada = entrada.expect("erro cru do renderer tem contrapartida 1.5.3");
        assert_eq!(entrada.area, "renderer");
        assert_eq!(entrada.level, "error");
        assert_eq!(entrada.mensagem, "erro cru do renderer");
    }

    #[test]
    fn abrir_caminho_vazio_recusa_nomeado() {
        let erro = casca_abrir_caminho(String::new()).unwrap_err();
        assert!(erro.contains("esperado caminho não vazio"), "erro: {erro}");
        let erro_espacos = casca_abrir_caminho("   ".to_string()).unwrap_err();
        assert!(erro_espacos.contains("esperado caminho não vazio"), "erro: {erro_espacos}");
    }
}
