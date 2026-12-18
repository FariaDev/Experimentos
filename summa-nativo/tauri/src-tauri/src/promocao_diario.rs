//! Diário da promoção Livre (B.11 D3): o disco de
//! `desk/free-promotion.cjs` da 1.5.3 morando em
//! `<casca>/free-promotions/<token>/` — `journal.json` atômico com a fase
//! e os backups byte a byte dos arquivos de config/desk/descritor, para a
//! recuperação pós-crash restaurar ou concluir como no fiel. A decisão de
//! fase e o recibo moram no registro da sessão (shim JS); aqui ficam só o
//! backup, a marcação, a restauração e a listagem fechada a erros.

use serde_json::Value;
use std::path::{Path, PathBuf};

use crate::promocao::{token_valido, ArquivoDiario};

/// Pasta dos diários dentro da casca isolada.
const PASTA_DIARIO: &str = "free-promotions";
/// Fases que o diário aceita marcar (as do `markTransaction` fiel).
const FASES: [&str; 4] = ["prepared", "applying", "committing", "committed"];

/// Diretório do diário de um token, conferido.
fn dir_diario(dir_casca: &str, token: &str, comando: &str) -> Result<PathBuf, String> {
    if !token_valido(token) {
        return Err(format!(
            "{comando}: recebido token {token:?}; esperado hex minúsculo de 16 a 64 caracteres."
        ));
    }
    if dir_casca.trim().is_empty() {
        return Err(format!(
            "{comando}: recebido dirCasca vazio; esperado a pasta isolada da casca."
        ));
    }
    Ok(Path::new(dir_casca).join(PASTA_DIARIO).join(token))
}

/// Rótulo de arquivo do diário: curto e seguro como nome de arquivo.
fn rotulo_valido(rotulo: &str) -> bool {
    !rotulo.is_empty()
        && rotulo.len() <= 32
        && rotulo
            .chars()
            .all(|c| c.is_ascii_lowercase() || c.is_ascii_digit() || c == '-')
}

/// Grava o arquivo do diário pelo caminho atômico único do projeto.
fn gravar_atomico(caminho: &Path, bytes: &[u8], comando: &str) -> Result<(), String> {
    crate::config::gravar_atomico(caminho, bytes)
        .map_err(|e| format!("{comando}: {e}"))
}

/// Lê e confere o `journal.json` de um token (o `validJournal` fiel em
/// `free-promotion.cjs:86-97`: versão, token do diretório, fase conhecida e
/// arquivos presentes; falha de leitura ou parse também é inválido). Sessão,
/// matéria e pasta moram em `registro`: sem elas, restaurar os arquivos
/// mexeria no estado do aluno por um diário que ninguém consegue resolver.
fn ler_journal(dir: &Path, comando: &str) -> Result<Value, String> {
    let caminho = dir.join("journal.json");
    let token = dir.file_name().and_then(|n| n.to_str()).unwrap_or("");
    let texto = crate::config::ler_texto_com_retry(&caminho).map_err(|e| {
        format!("{comando}: journal {} não lê: {e}", caminho.display())
    })?;
    let valor: Value = serde_json::from_str(&texto).map_err(|e| {
        format!("{comando}: journal {} é inválido ({e}).", caminho.display())
    })?;
    let versao_ok = valor.get("versao").and_then(Value::as_u64) == Some(1);
    let token_ok = valor.get("token").and_then(Value::as_str) == Some(token);
    let fase_ok = valor
        .get("fase")
        .and_then(Value::as_str)
        .is_some_and(|fase| FASES.contains(&fase));
    let arquivos_ok = valor
        .get("arquivos")
        .and_then(Value::as_array)
        .is_some_and(|a| !a.is_empty());
    let texto_em = |ponteiro: &str| valor.pointer(ponteiro).and_then(Value::as_str).unwrap_or("");
    let registro_ok = !texto_em("/registro/sessaoId").is_empty()
        && !texto_em("/registro/courseId").is_empty()
        && Path::new(texto_em("/registro/plano/folderPath")).is_absolute();
    if !valor.is_object() || !versao_ok || !token_ok || !fase_ok || !arquivos_ok || !registro_ok {
        return Err(format!(
            "{comando}: journal {} é inválido; esperado versão 1, token do diretório, fase conhecida, arquivos e registro com sessão, matéria e pasta absoluta.",
            caminho.display()
        ));
    }
    Ok(valor)
}

/// Grava o journal atomicamente como pretty JSON.
fn gravar_journal(dir: &Path, journal: &Value, comando: &str) -> Result<(), String> {
    let texto = serde_json::to_string_pretty(journal)
        .map_err(|e| format!("{comando}: serializar o journal falhou: {e}"))?;
    gravar_atomico(&dir.join("journal.json"), texto.as_bytes(), comando)
}

/// Abre o diário: backup de cada arquivo protegido e journal `prepared`
/// (o `beginTransaction` fiel). Diário existente recusa.
#[tauri::command]
pub fn casca_livre_diario_abrir(
    dir_casca: String,
    token: String,
    arquivos: Vec<ArquivoDiario>,
    registro: Value,
) -> Result<(), String> {
    let comando = "casca_livre_diario_abrir";
    let dir = dir_diario(&dir_casca, &token, comando)?;
    if dir.symlink_metadata().is_ok() {
        return Err(format!(
            "{comando}: diário {} já existe; esperado token de promoção novo.",
            dir.display()
        ));
    }
    if arquivos.is_empty() || arquivos.len() > 8 {
        return Err(format!(
            "{comando}: recebido {} arquivos; esperado 1..=8 arquivos protegidos.",
            arquivos.len()
        ));
    }
    let mut rotulos: Vec<&str> = Vec::new();
    for arquivo in &arquivos {
        if !rotulo_valido(&arquivo.rotulo) || rotulos.contains(&arquivo.rotulo.as_str()) {
            return Err(format!(
                "{comando}: recebido rotulo {:?}; esperado rótulo curto [a-z0-9-] único.",
                arquivo.rotulo
            ));
        }
        if !Path::new(&arquivo.caminho).is_absolute() {
            return Err(format!(
                "{comando}: recebido caminho {:?}; esperado caminho absoluto.",
                arquivo.caminho
            ));
        }
        rotulos.push(&arquivo.rotulo);
    }
    let backups = dir.join("backups");
    std::fs::create_dir_all(&backups).map_err(|e| {
        format!("{comando}: criar {} falhou: {e}", backups.display())
    })?;
    let mut entradas = Vec::new();
    for arquivo in &arquivos {
        let alvo = Path::new(&arquivo.caminho);
        let meta = std::fs::symlink_metadata(alvo);
        let (existed, backup) = match meta {
            Ok(meta) if meta.is_file() && !meta.file_type().is_symlink() => {
                let bytes = std::fs::read(alvo).map_err(|e| {
                    format!("{comando}: ler {} para backup falhou: {e}", alvo.display())
                })?;
                let destino = backups.join(&arquivo.rotulo);
                gravar_atomico(&destino, &bytes, comando)?;
                (true, Some(format!("backups/{}", arquivo.rotulo)))
            }
            Ok(_) => {
                let _ = std::fs::remove_dir_all(&dir);
                return Err(format!(
                    "{comando}: recebido caminho {}; esperado arquivo comum ou ausente.",
                    alvo.display()
                ));
            }
            Err(_) => (false, None),
        };
        entradas.push(serde_json::json!({
            "rotulo": arquivo.rotulo,
            "caminho": arquivo.caminho,
            "existed": existed,
            "backup": backup,
        }));
    }
    let journal = serde_json::json!({
        "versao": 1,
        "token": token,
        "fase": "prepared",
        "arquivos": entradas,
        "registro": registro,
    });
    if let Err(erro) = gravar_journal(&dir, &journal, comando) {
        let _ = std::fs::remove_dir_all(&dir);
        return Err(erro);
    }
    Ok(())
}

/// Avança a fase do journal (prepared → applying → committing → committed).
#[tauri::command]
pub fn casca_livre_diario_marcar(dir_casca: String, token: String, fase: String) -> Result<(), String> {
    let comando = "casca_livre_diario_marcar";
    if !FASES.contains(&fase.as_str()) {
        return Err(format!(
            "{comando}: recebido fase {fase:?}; esperado uma de {FASES:?}."
        ));
    }
    let dir = dir_diario(&dir_casca, &token, comando)?;
    let mut journal = ler_journal(&dir, comando)?;
    journal["fase"] = Value::String(fase);
    gravar_journal(&dir, &journal, comando)
}

/// O backup do estado com os registros Livre de agora. Na 1.5.3 cada registro
/// fica em `workspace.json`, fora do diário; no porte ele mora no
/// `estado.json`. Voltar o registro a `prepared` faria uma queda logo depois
/// desligar a pasta já renomeada da promoção que a criou.
fn estado_com_registros_atuais(backup: Vec<u8>, atual: &Path) -> Vec<u8> {
    let ler = |bytes: &[u8]| serde_json::from_slice::<Value>(bytes).ok();
    let Some(mut estado) = ler(&backup) else { return backup };
    let registros = std::fs::read(atual)
        .ok()
        .and_then(|bytes| ler(&bytes))
        .and_then(|valor| valor.pointer("/free/workspaces").cloned());
    let (Some(registros), Some(alvo)) = (registros, estado.pointer_mut("/free/workspaces")) else {
        return backup;
    };
    if *alvo == registros {
        return backup;
    }
    *alvo = registros;
    serde_json::to_vec(&estado).unwrap_or(backup)
}

/// Restaura os bytes do backup (ou apaga o que não existia), mantendo o
/// journal para a recuperação concluir por cima (o `rollbackJournal` fiel).
#[tauri::command]
pub fn casca_livre_diario_restaurar(dir_casca: String, token: String) -> Result<(), String> {
    let comando = "casca_livre_diario_restaurar";
    let dir = dir_diario(&dir_casca, &token, comando)?;
    let journal = ler_journal(&dir, comando)?;
    let arquivos = journal
        .get("arquivos")
        .and_then(Value::as_array)
        .cloned()
        .unwrap_or_default();
    for arquivo in &arquivos {
        let rotulo = arquivo.get("rotulo").and_then(Value::as_str).unwrap_or("?");
        let caminho_txt = arquivo.get("caminho").and_then(Value::as_str).unwrap_or("");
        let caminho = Path::new(caminho_txt);
        if !caminho.is_absolute() {
            return Err(format!(
                "{comando}: arquivo {rotulo} com caminho {caminho_txt:?}; esperado caminho absoluto."
            ));
        }
        let pai = caminho.parent().ok_or_else(|| {
            format!("{comando}: caminho {caminho_txt:?} sem pasta pai.")
        })?;
        std::fs::create_dir_all(pai).map_err(|e| {
            format!("{comando}: criar pasta pai de {rotulo} ({}) falhou: {e}", pai.display())
        })?;
        if arquivo.get("existed").and_then(Value::as_bool) == Some(true) {
            let backup_rel = arquivo
                .get("backup")
                .and_then(Value::as_str)
                .unwrap_or_default();
            let backup = dir.join(backup_rel);
            let meta_backup = std::fs::symlink_metadata(&backup).ok();
            if !meta_backup.as_ref().is_some_and(|m| m.is_file()) {
                let nome_arquivo = caminho
                    .file_name()
                    .map(|n| n.to_string_lossy().into_owned())
                    .unwrap_or_default();
                let nome_backup = if backup_rel.is_empty() {
                    "—".to_string()
                } else {
                    Path::new(backup_rel)
                        .file_name()
                        .map(|n| n.to_string_lossy().into_owned())
                        .unwrap_or_else(|| "—".to_string())
                };
                return Err(format!(
                    "backup ausente de {nome_arquivo}: esperado arquivo em {nome_backup}"
                ));
            }
            let bytes = std::fs::read(&backup)
                .map_err(|_| format!("backup ausente de {rotulo}: não foi possível ler"))?;
            let bytes = if rotulo == "desk" { estado_com_registros_atuais(bytes, caminho) } else { bytes };
            crate::config::gravar_atomico(caminho, &bytes)
                .map_err(|e| format!("{comando}: gravar {} falhou: {e}", caminho.display()))?;
        } else if let Ok(meta) = caminho.symlink_metadata() {
            if meta.is_dir() {
                return Err(format!(
                    "apagar {} (criado na transação) falhou: é uma pasta",
                    caminho.display()
                ));
            }
            std::fs::remove_file(caminho).map_err(|e| {
                format!("{comando}: apagar {} (criado na transação) falhou: {e}", caminho.display())
            })?;
        }
    }
    Ok(())
}

/// Apaga o diário inteiro após a transação concluir ou ser desfeita.
#[tauri::command]
pub fn casca_livre_diario_concluir(dir_casca: String, token: String) -> Result<(), String> {
    let comando = "casca_livre_diario_concluir";
    let dir = dir_diario(&dir_casca, &token, comando)?;
    let _ = ler_journal(&dir, comando)?;
    std::fs::remove_dir_all(&dir)
        .map_err(|e| format!("{comando}: apagar {} falhou: {e}", dir.display()))
}

/// Lista os diários abertos com o journal lido (a varredura do `recover`
/// fiel); journal inválido recusa em vez de ser ignorado.
#[tauri::command]
pub fn casca_livre_diarios_listar(dir_casca: String) -> Result<Value, String> {
    let comando = "casca_livre_diarios_listar";
    if dir_casca.trim().is_empty() {
        return Err(format!(
            "{comando}: recebido dirCasca vazio; esperado a pasta isolada da casca."
        ));
    }
    let raiz = Path::new(&dir_casca).join(PASTA_DIARIO);
    if raiz.symlink_metadata().is_err() {
        return Ok(Value::Array(vec![]));
    }
    let mut tokens: Vec<String> = Vec::new();
    for entrada in std::fs::read_dir(&raiz)
        .map_err(|e| format!("{comando}: listar {} falhou: {e}", raiz.display()))?
    {
        let entrada = entrada.map_err(|e| format!("{comando}: listar {} falhou: {e}", raiz.display()))?;
        let nome = entrada.file_name().to_string_lossy().into_owned();
        if token_valido(&nome) {
            tokens.push(nome);
        }
    }
    tokens.sort();
    let mut diarios = Vec::new();
    for token in tokens {
        let dir = raiz.join(&token);
        match ler_journal(&dir, comando) {
            Ok(journal) => diarios.push(serde_json::json!({"token": token, "journal": journal})),
            Err(_erro) => {
                /* free-promotion.cjs:302-312: diário inválido é preservado e o
                   próximo token segue; o JS loga a linha :311 no lugar e ordem. */
                diarios.push(serde_json::json!({"token": token, "invalido": true}));
            }
        }
    }
    Ok(Value::Array(diarios))
}

#[cfg(test)]
mod testes {
    use super::*;

    fn dir_temporario(rotulo: &str) -> PathBuf {
        let dir = std::env::temp_dir().join(format!(
            "summa-diario-{rotulo}-{}-{}",
            std::process::id(),
            std::time::SystemTime::now()
                .duration_since(std::time::UNIX_EPOCH)
                .map(|d| d.as_nanos())
                .unwrap_or(0)
        ));
        std::fs::create_dir_all(&dir).unwrap();
        dir
    }

    fn registro_sintetico() -> Value {
        let pasta = std::env::temp_dir().join("Fisica");
        serde_json::json!({"sessaoId": "s1", "courseId": "curso-1", "plano": {"folderPath": pasta}})
    }

    #[test]
    fn diario_sem_sessao_materia_ou_pasta_nao_restaura_nada() {
        for (campo, valor) in [("/sessaoId", ""), ("/courseId", ""), ("/plano/folderPath", "relativa")] {
            let casca = tempfile::tempdir().unwrap();
            let dir = casca.path().to_string_lossy().into_owned();
            let config = casca.path().join("config.json");
            std::fs::write(&config, b"antigo").unwrap();
            let token = "0123456789abcdef".to_string();
            let mut registro = registro_sintetico();
            *registro.pointer_mut(campo).unwrap() = valor.into();
            let arquivo = ArquivoDiario { rotulo: "config".into(), caminho: config.to_string_lossy().into_owned() };
            casca_livre_diario_abrir(dir.clone(), token.clone(), vec![arquivo], registro).unwrap();
            std::fs::write(&config, b"atual do aluno").unwrap();
            let lista = casca_livre_diarios_listar(dir.clone()).unwrap();
            assert_eq!(lista[0]["invalido"], true, "{campo}");
            assert!(casca_livre_diario_restaurar(dir, token.clone()).is_err(), "{campo}");
            assert_eq!(std::fs::read(&config).unwrap(), b"atual do aluno", "{campo}");
            assert!(casca.path().join(PASTA_DIARIO).join(token).join("journal.json").is_file());
        }
    }

    #[test]
    fn restaurar_o_estado_mantem_os_registros_livre_atuais() {
        let casca = tempfile::tempdir().unwrap();
        let dir = casca.path().to_string_lossy().into_owned();
        let estado = casca.path().join("estado.json");
        let texto = |curso: &str, status: &str| {
            format!(r#"{{"courseId":"{curso}","free":{{"activeId":"s1","workspaces":{{"s1":{{"promotion":{{"status":"{status}"}}}}}}}},"zoom":1.5}}"#)
        };
        std::fs::write(&estado, texto("mesa-free", "prepared")).unwrap();
        let token = "0123456789abcdef".to_string();
        let arquivo = ArquivoDiario { rotulo: "desk".into(), caminho: estado.to_string_lossy().into_owned() };
        casca_livre_diario_abrir(dir.clone(), token.clone(), vec![arquivo], registro_sintetico()).unwrap();
        std::fs::write(&estado, texto("curso-1", "committing")).unwrap();
        casca_livre_diario_restaurar(dir.clone(), token.clone()).unwrap();
        assert_eq!(std::fs::read_to_string(&estado).unwrap(), texto("mesa-free", "committing"));
        std::fs::write(&estado, b"{ilegivel").unwrap();
        casca_livre_diario_restaurar(dir, token).unwrap();
        assert_eq!(std::fs::read_to_string(&estado).unwrap(), texto("mesa-free", "prepared"), "sem estado atual, vale o backup");
    }

    #[test]
    fn diario_abre_marca_restaura_e_conclui() {
        let casca = dir_temporario("ciclo");
        let config = casca.join("config.json");
        std::fs::write(&config, b"{\"original\":true}").unwrap();
        let desk = casca.join("estado.json");
        let token = "0123456789abcdef0123456789abcdef".to_string();
        casca_livre_diario_abrir(
            casca.to_string_lossy().into_owned(),
            token.clone(),
            vec![
                ArquivoDiario { rotulo: "config".into(), caminho: config.to_string_lossy().into_owned() },
                ArquivoDiario { rotulo: "desk".into(), caminho: desk.to_string_lossy().into_owned() },
            ],
            registro_sintetico(),
        )
        .unwrap();
        // A transação mexe nos arquivos; a restauração volta os bytes.
        std::fs::write(&config, b"{\"mudou\":true}").unwrap();
        std::fs::write(&desk, b"{\"criado\":true}").unwrap();
        casca_livre_diario_marcar(
            casca.to_string_lossy().into_owned(),
            token.clone(),
            "applying".to_string(),
        )
        .unwrap();
        casca_livre_diario_restaurar(casca.to_string_lossy().into_owned(), token.clone()).unwrap();
        assert_eq!(std::fs::read(&config).unwrap(), b"{\"original\":true}");
        assert!(!desk.exists());
        let lista = casca_livre_diarios_listar(casca.to_string_lossy().into_owned()).unwrap();
        assert_eq!(lista.as_array().unwrap().len(), 1);
        assert_eq!(lista[0]["journal"]["fase"], "applying");
        casca_livre_diario_concluir(casca.to_string_lossy().into_owned(), token.clone()).unwrap();
        let lista = casca_livre_diarios_listar(casca.to_string_lossy().into_owned()).unwrap();
        assert_eq!(lista.as_array().unwrap().len(), 0);
        std::fs::remove_dir_all(&casca).ok();
    }

    #[test]
    fn diario_recusa_token_invalido_e_fase_desconhecida() {
        let casca = dir_temporario("recusa");
        let erro = casca_livre_diario_marcar(
            casca.to_string_lossy().into_owned(),
            "../fora".to_string(),
            "applying".to_string(),
        )
        .unwrap_err();
        assert!(erro.contains("token"), "{erro}");
        let erro = casca_livre_diario_marcar(
            casca.to_string_lossy().into_owned(),
            "0123456789abcdef".to_string(),
            "voando".to_string(),
        )
        .unwrap_err();
        assert!(erro.contains("fase"), "{erro}");
        std::fs::remove_dir_all(&casca).ok();
    }

    #[test]
    fn diario_invalido_fica_preservado_e_e_listado_como_invalido() {
        let casca = dir_temporario("invalido-log");
        let token = "0123456789abcdef0123456789abcdef";
        let dir_diario = casca.join(PASTA_DIARIO).join(token);
        std::fs::create_dir_all(&dir_diario).unwrap();
        let journal = dir_diario.join("journal.json");
        std::fs::write(&journal, "{quebrado").unwrap();
        let lista = casca_livre_diarios_listar(casca.to_string_lossy().into_owned()).unwrap();
        let itens = lista.as_array().unwrap();
        assert_eq!(itens.len(), 1);
        assert_eq!(itens[0]["token"], token);
        assert_eq!(itens[0]["invalido"], true);
        assert!(itens[0].get("journal").is_none());
        assert!(journal.is_file(), "o diário inválido fica preservado");
        assert!(!casca.join("desk.log").exists(), "a linha de inválido é do JS da recuperação");
        std::fs::remove_dir_all(&casca).ok();
    }

    #[test]
    fn listar_diario_valido_nao_marca_invalido_e_nao_loga() {
        let casca = dir_temporario("valido-sem-log");
        if let Ok(mut tamanho) = crate::desklog::TAMANHO_LOG.lock() {
            *tamanho = u64::MAX;
        }
        let token = "abcdef0123456789abcdef0123456789";
        let dir_diario = casca.join(PASTA_DIARIO).join(token);
        std::fs::create_dir_all(&dir_diario).unwrap();
        std::fs::write(
            dir_diario.join("journal.json"),
            serde_json::json!({
                "versao": 1, "token": token, "fase": "prepared", "registro": registro_sintetico(),
                "arquivos": [{"rotulo": "config", "caminho": "/sintetico/config.json", "existed": false, "backup": null}],
            }).to_string(),
        )
        .unwrap();
        let lista = casca_livre_diarios_listar(casca.to_string_lossy().into_owned()).unwrap();
        let itens = lista.as_array().unwrap();
        assert_eq!(itens.len(), 1);
        assert_eq!(itens[0]["token"], token);
        assert!(itens[0]["invalido"].is_null());
        assert_eq!(itens[0]["journal"]["fase"], "prepared");
        assert!(!casca.join("desk.log").exists(), "diário válido não grava linha");
        std::fs::remove_dir_all(&casca).ok();
    }

    #[test]
    fn listar_devolve_tokens_em_ordem_com_invalidos_marcados() {
        let casca = dir_temporario("ordem-mistos");
        let token_a = "11111111111111111111111111111111";
        let token_b = "22222222222222222222222222222222";
        let token_c = "33333333333333333333333333333333";
        let dir_a = casca.join(PASTA_DIARIO).join(token_a);
        let dir_b = casca.join(PASTA_DIARIO).join(token_b);
        let dir_c = casca.join(PASTA_DIARIO).join(token_c);
        for dir in [&dir_a, &dir_b, &dir_c] {
            std::fs::create_dir_all(dir).unwrap();
        }
        std::fs::write(dir_a.join("journal.json"), "{quebrado").unwrap();
        std::fs::write(
            dir_b.join("journal.json"),
            serde_json::json!({
                "versao": 1, "token": token_b, "fase": "applying", "registro": registro_sintetico(),
                "arquivos": [{"rotulo": "desk", "caminho": "/sintetico/estado.json", "existed": false, "backup": null}],
            }).to_string(),
        )
        .unwrap();
        std::fs::write(dir_c.join("journal.json"), serde_json::json!({"versao": 1, "token": token_c}).to_string()).unwrap();
        let lista = casca_livre_diarios_listar(casca.to_string_lossy().into_owned()).unwrap();
        let itens = lista.as_array().unwrap();
        assert_eq!(itens.len(), 3);
        assert_eq!(itens[0]["token"], token_a);
        assert_eq!(itens[0]["invalido"], true);
        assert_eq!(itens[1]["token"], token_b);
        assert_eq!(itens[1]["journal"]["fase"], "applying");
        assert_eq!(itens[2]["token"], token_c);
        assert_eq!(itens[2]["invalido"], true);
        assert!(dir_a.join("journal.json").is_file() && dir_c.join("journal.json").is_file());
        std::fs::remove_dir_all(&casca).ok();
    }

    #[test]
    fn falha_no_rename_do_journal_preserva_destino_e_limpa_temporario() {
        let dir = dir_temporario("journal-falha");
        std::fs::create_dir(dir.join("journal.json")).unwrap();
        let erro = gravar_journal(
            &dir,
            &serde_json::json!({"arquivos": [{"rotulo": "config"}]}),
            "teste",
        )
        .unwrap_err();
        assert!(dir.join("journal.json").is_dir(), "destino preservado");
        assert!(erro.contains("recebido") && erro.contains("esperado"), "{erro}");
        let sobras: Vec<String> = std::fs::read_dir(&dir)
            .unwrap()
            .flatten()
            .map(|e| e.file_name().to_string_lossy().into_owned())
            .filter(|nome| nome.contains(".tmp"))
            .collect();
        assert!(sobras.is_empty(), "temporários sobrando: {sobras:?}");
        std::fs::remove_dir_all(&dir).ok();
    }
}

