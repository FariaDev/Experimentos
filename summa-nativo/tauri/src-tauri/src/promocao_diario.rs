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

/// Lê e confere o `journal.json` de um token.
fn ler_journal(dir: &Path, comando: &str) -> Result<Value, String> {
    let caminho = dir.join("journal.json");
    let texto = crate::config::ler_texto_com_retry(&caminho).map_err(|e| {
        format!("{comando}: journal {} não lê: {e}", caminho.display())
    })?;
    let valor: Value = serde_json::from_str(&texto).map_err(|e| {
        format!("{comando}: journal {} é inválido ({e}).", caminho.display())
    })?;
    if !valor.is_object()
        || !valor.get("arquivos").and_then(Value::as_array).is_some_and(|a| !a.is_empty())
    {
        return Err(format!(
            "{comando}: journal {} sem a lista de arquivos; esperado o formato do diário.",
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
        if !pai.is_dir() {
            return Err(format!(
                "{comando}: pasta pai de {rotulo} ({}) não é uma pasta existente.",
                pai.display()
            ));
        }
        if arquivo.get("existed").and_then(Value::as_bool) == Some(true) {
            let backup_rel = arquivo
                .get("backup")
                .and_then(Value::as_str)
                .unwrap_or_default();
            let bytes = std::fs::read(dir.join(backup_rel)).map_err(|e| {
                format!("{comando}: backup de {rotulo} não lê: {e}")
            })?;
            gravar_atomico(caminho, &bytes, comando)?;
        } else if caminho.symlink_metadata().is_ok_and(|m| m.is_file()) {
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
            Err(erro) => {
                /* free-promotion.cjs:311: diário inválido fica preservado e vai ao log fiel. */
                crate::desklog::anexar_entrada(
                    &dir_casca,
                    "free",
                    "info",
                    &format!("diário {token} inválido; preservado"),
                );
                return Err(erro);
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
            serde_json::json!({"cursoId": "novo"}),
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
    fn diario_invalido_preservado_grava_linha_fiel_e_recusa_lista() {
        let casca = dir_temporario("invalido-log");
        if let Ok(mut tamanho) = crate::desklog::TAMANHO_LOG.lock() {
            *tamanho = u64::MAX;
        }
        let token = "0123456789abcdef0123456789abcdef";
        let dir_diario = casca.join(PASTA_DIARIO).join(token);
        std::fs::create_dir_all(&dir_diario).unwrap();
        let journal = dir_diario.join("journal.json");
        std::fs::write(&journal, "{quebrado").unwrap();
        let erro = casca_livre_diarios_listar(casca.to_string_lossy().into_owned()).unwrap_err();
        assert!(erro.contains("inválido"), "{erro}");
        let log = std::fs::read_to_string(casca.join("desk.log")).expect("desk.log do diário inválido");
        let linha: Value = serde_json::from_str(log.lines().next().expect("linha do log")).unwrap();
        assert_eq!(linha["area"], "free");
        assert_eq!(linha["level"], "info");
        assert_eq!(linha["msg"], format!("diário {token} inválido; preservado"));
        assert!(journal.is_file(), "o diário inválido fica preservado");
        std::fs::remove_dir_all(&casca).ok();
    }

    #[test]
    fn listar_diario_valido_nao_grava_linha_de_invalido() {
        let casca = dir_temporario("valido-sem-log");
        if let Ok(mut tamanho) = crate::desklog::TAMANHO_LOG.lock() {
            *tamanho = u64::MAX;
        }
        let token = "abcdef0123456789abcdef0123456789";
        let dir_diario = casca.join(PASTA_DIARIO).join(token);
        std::fs::create_dir_all(&dir_diario).unwrap();
        std::fs::write(
            dir_diario.join("journal.json"),
            serde_json::json!({"arquivos": [{"rotulo": "config", "caminho": "/sintetico/config.json"}]}).to_string(),
        )
        .unwrap();
        let lista = casca_livre_diarios_listar(casca.to_string_lossy().into_owned()).unwrap();
        assert_eq!(lista.as_array().unwrap().len(), 1);
        assert!(!casca.join("desk.log").exists(), "diário válido não grava a linha de inválido");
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

