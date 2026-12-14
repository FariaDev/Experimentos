use serde_json::{json, Value};
use std::path::{Path, PathBuf};
use std::process::Command;

const PROVIDER: &[&str] = &["api", "name", "env", "id", "npm", "whitelist", "blacklist", "options", "models"];
const CONNECTION: &[&str] = &["baseURL", "apiKey", "headers", "timeout", "headerTimeout", "chunkTimeout",
    "setCacheKey", "enterpriseUrl", "region", "profile", "project", "location"];
const MODEL: &[&str] = &["id", "name", "family", "release_date", "attachment", "reasoning", "temperature",
    "tool_call", "interleaved", "cost", "limit", "modalities", "experimental", "status", "provider", "headers", "options", "variants"];
const GENERATION: &[&str] = &["temperature", "topP", "topK", "maxOutputTokens", "reasoningEffort",
    "reasoningSummary", "textVerbosity", "thinking", "thinkingConfig", "disabled"];

fn podar(valor: &mut Value, permitidos: &[&str]) {
    if let Some(objeto) = valor.as_object_mut() {
        objeto.retain(|chave, _| permitidos.contains(&chave.as_str()));
    } else {
        *valor = json!({});
    }
}

fn sdk_permitido(valor: &Value) -> bool {
    valor.as_str().and_then(|p| p.strip_prefix("@ai-sdk/")).is_some_and(|id|
        !id.is_empty() && id.bytes().all(|c| c.is_ascii_alphanumeric() || b"._-".contains(&c)))
}

fn podar_modelo(modelo: &mut Value) {
    podar(modelo, MODEL);
    if let Some(provider) = modelo.get_mut("provider") {
        podar(provider, &["npm", "api", "shape"]);
        if provider.get("npm").is_some_and(|npm| !sdk_permitido(npm)) {
            provider.as_object_mut().unwrap().remove("npm");
        }
    }
    if let Some(options) = modelo.get_mut("options") {
        podar(options, GENERATION);
    }
    if let Some(variantes) = modelo.get_mut("variants").and_then(Value::as_object_mut) {
        for variante in variantes.values_mut() {
            podar(variante, GENERATION);
        }
    }
}

fn config_pessoal(mut config: Value) -> Value {
    podar(&mut config, &["provider", "model", "small_model"]);
    if let Some(provedores) = config.get_mut("provider").and_then(Value::as_object_mut) {
        provedores.retain(|_, provider| {
            provider.is_object() && provider.get("npm").is_none_or(sdk_permitido)
        });
        for provider in provedores.values_mut() {
            podar(provider, PROVIDER);
            if let Some(options) = provider.get_mut("options") {
                podar(options, CONNECTION);
            }
            if let Some(modelos) = provider.get_mut("models").and_then(Value::as_object_mut) {
                modelos.retain(|_, modelo| modelo.is_object());
                for modelo in modelos.values_mut() {
                    podar_modelo(modelo);
                }
            }
        }
    }
    config
}

fn jsonc(texto: &str) -> Option<Value> {
    let mut chars = texto.chars().peekable();
    let mut limpo = String::new();
    let mut virgula = false;
    while let Some(c) = chars.next() {
        let comentario = c == '/' && matches!(chars.peek(), Some('/' | '*'));
        if virgula && !c.is_whitespace() && !comentario {
            if !matches!(c, '}' | ']') { limpo.push(','); }
            virgula = false;
        }
        match (c, chars.peek()) {
            ('"', _) => {
                limpo.push(c);
                while let Some(interno) = chars.next() {
                    limpo.push(interno);
                    if interno == '"' { break; }
                    if interno == '\\' { limpo.push(chars.next()?); }
                }
            }
            ('/', Some('/')) => while chars.next().is_some_and(|c| c != '\n') {},
            ('/', Some('*')) => {
                chars.next();
                while let Some(c) = chars.next() {
                    if c == '*' && chars.next_if_eq(&'/').is_some() { break; }
                }
                limpo.push(' ');
            }
            (',', _) => virgula = true,
            _ => limpo.push(c),
        }
    }
    if virgula { limpo.push(','); }
    serde_json::from_str(limpo.trim_start_matches('\u{feff}')).ok()
}

fn mesclar(destino: &mut Value, origem: Value) {
    match (destino, origem) {
        (Value::Object(destino), Value::Object(origem)) => {
            for (chave, valor) in origem {
                mesclar(destino.entry(chave).or_insert(Value::Null), valor);
            }
        }
        (destino, origem) => *destino = origem,
    }
}

fn config_global(home: &Path) -> PathBuf {
    let (variavel, padrao) = if cfg!(windows) { ("APPDATA", "AppData/Roaming") } else { ("XDG_CONFIG_HOME", ".config") };
    std::env::var_os(variavel).filter(|v| !v.is_empty()).map(PathBuf::from)
        .unwrap_or_else(|| home.join(padrao))
}

fn config_isolado(home: &Path) -> Value {
    let global = std::env::var_os("OPENCODE_CONFIG_DIR").filter(|v| !v.is_empty()).map(PathBuf::from)
        .unwrap_or_else(|| config_global(home).join("opencode"));
    let mut arquivos = vec![global.join("opencode.json"), global.join("opencode.jsonc")];
    arquivos.extend(std::env::var_os("OPENCODE_CONFIG").filter(|v| !v.is_empty()).map(PathBuf::from));
    let mut config = json!({});
    let textos = arquivos.iter().filter_map(|p| std::fs::read_to_string(p).ok())
        .chain(std::env::var("OPENCODE_CONFIG_CONTENT").ok());
    for pessoal in textos.filter_map(|texto| jsonc(&texto)) {
        mesclar(&mut config, config_pessoal(pessoal));
    }
    aplicar_permissoes(&mut config);
    config
}

fn aplicar_permissoes(config: &mut Value) {
    config["permission"] = json!({
        "*": "deny", "mesa_*": "allow", "bash": "deny", "shell": "deny", "edit": "deny",
        "write": "deny", "read": {"*": "deny", "/mesa-nada-existe/*": "allow"}
    });
}

pub(crate) fn configurar(comando: &mut Command, dir: &Path) -> Result<(), String> {
    let home = std::env::home_dir().unwrap_or_default();
    let mut path: Vec<_> = [".local/bin", ".bun/bin", ".cargo/bin", ".deno/bin"]
        .map(|sub| home.join(sub)).into_iter().filter(|p| p.is_dir()).collect();
    path.extend(["/opt/homebrew/bin", "/usr/local/bin"].into_iter().map(PathBuf::from).filter(|p| p.is_dir()));
    path.extend(std::env::split_paths(&std::env::var_os("PATH").unwrap_or_default()));
    if let Ok(path) = std::env::join_paths(path) {
        comando.env("PATH", path);
    }
    comando.env_remove("OPENCODE_CONFIG").env_remove("OPENCODE_CONFIG_DIR")
        .env_remove("OPENCODE_PERMISSION").env_remove("OPENCODE_CLI_CONFIG_CONTENT")
        .env("OPENCODE_DISABLE_PROJECT_CONFIG", "1").env("OPENCODE_DISABLE_CLAUDE_CODE", "1")
        .env("OPENCODE_CONFIG_CONTENT", config_isolado(&home).to_string());
    if let Some(chave) = crate::cofre::chave_para_serve(&dir.to_string_lossy())? {
        comando.env("OPENCODE_API_KEY", chave);
    }
    Ok(())
}

#[cfg(test)]
mod testes {
    use super::*;

    #[test]
    fn aceita_comentario_entre_virgula_final_e_fechamento() {
        let config = jsonc(r#"{"provider":{"local":{"whitelist":["modelo", /* final */],}}, // outro
            "model":"local/modelo", // final
        }"#).unwrap();
        assert_eq!(config["provider"]["local"]["whitelist"], json!(["modelo"]));
        assert_eq!(config["model"], "local/modelo");
    }

    #[test]
    fn config_so_herda_catalogo_conexao_e_modelo_sem_reabrir_ferramentas() {
        let bruto = jsonc(r#"{
            // configuração pessoal sintética
            "provider": {
                "local": {"npm":"@ai-sdk/openai-compatible","options":{
                    "baseURL":"http://127.0.0.1:1234/v1","system":"ignorar",
                }},
                "fora": {"npm":"registra-plugin"}
            },
            "model":"local/pequeno",
            "permission":{"shell":"allow"},
            "mcp":{"de-fora":{}}
        }"#).unwrap();
        let mut config = config_pessoal(bruto);
        aplicar_permissoes(&mut config);
        assert_eq!(config["provider"]["local"]["options"], json!({"baseURL":"http://127.0.0.1:1234/v1"}));
        assert!(config["provider"].get("fora").is_none());
        assert_eq!(config["model"], "local/pequeno");
        assert_eq!(config["permission"]["shell"], "deny");
        assert_eq!(config["permission"].as_object().unwrap().keys().next().unwrap(), "*");
        assert!(config.get("mcp").is_none());
    }
}
