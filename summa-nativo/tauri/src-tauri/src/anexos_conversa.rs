//! Anexos da conversa em arquivo próprio, como a fiel 1.5.3
//! (`src/agents/conversation-attachments.cjs`): cada imagem externalizada
//! vira `<casca>/conversations/attachments/<opencode|claude>-<uuid>/<sha256>.<ext>`,
//! endereçada por conteúdo e gravada só quando ainda não existe. Nome fora do
//! padrão, base64 inválido, hash divergente do nome e link para fora da pasta
//! são recusados com o recebido e o esperado; a escrita é atômica.

use std::path::{Path, PathBuf};

use crate::conversas::uuid_valido;

/// Teto de uma imagem do descritor (`MAX_IMAGE_BYTES` fiel: 8 MiB).
pub const MAX_ANEXO_BYTES: usize = 8 * 1024 * 1024;
const PASTA_CONVERSAS: &str = "conversations";
const PASTA_ANEXOS: &str = "attachments";

/// `opencode-<uuid>` / `claude-<uuid>` a partir do nome do descritor
/// (`<engine>-<uuid>.json`), recusando `.turn` e qualquer outro nome.
fn id_conversa_do_nome(nome: &str) -> Option<&str> {
    let base = nome.strip_suffix(".json")?;
    let uuid = base
        .strip_prefix("opencode-")
        .or_else(|| base.strip_prefix("claude-"))?;
    if uuid_valido(uuid) {
        Some(base)
    } else {
        None
    }
}

/// Nome endereçado por conteúdo: 64 hex minúsculos + `.` + 1..8 alfanuméricos
/// minúsculos (`ATTACHMENT_NAME_RE` fiel).
fn anexo_valido(anexo: &str) -> bool {
    let Some((hash, extensao)) = anexo.split_once('.') else {
        return false;
    };
    hash.len() == 64
        && hash
            .bytes()
            .all(|byte| byte.is_ascii_digit() || (b'a'..=b'f').contains(&byte))
        && (1..=8).contains(&extensao.len())
        && extensao
            .bytes()
            .all(|byte| byte.is_ascii_lowercase() || byte.is_ascii_digit())
}

fn pasta_anexos_da_conversa(dir: &Path, nome: &str, anexo: &str) -> Result<PathBuf, String> {
    let id = id_conversa_do_nome(nome).ok_or_else(|| {
        format!(
            "casca_conversa_anexo_gravar: recebido nome {nome:?}; esperado (opencode|claude)-<uuid>.json."
        )
    })?;
    if !anexo_valido(anexo) {
        return Err(format!(
            "casca_conversa_anexo_gravar: recebido anexo {anexo:?}; esperado <sha256 64 hex>.<ext 1..8 [a-z0-9]>."
        ));
    }
    let pai = dir.join(PASTA_CONVERSAS).join(PASTA_ANEXOS);
    let pasta = pai.join(id);
    std::fs::create_dir_all(&pasta).map_err(|e| {
        format!(
            "casca_conversa_anexo_gravar: criar pasta {:?} falhou: {e}; esperado pasta de anexos dentro de {PASTA_CONVERSAS}/{PASTA_ANEXOS}/.",
            pasta.display()
        )
    })?;
    let dir_real = crate::caminho::canonico(dir).map_err(|e| {
        format!("casca_conversa_anexo_gravar: raiz {:?} inacessível: {e}.", dir.display())
    })?;
    let pasta_real = crate::caminho::canonico(&pasta).map_err(|e| {
        format!("casca_conversa_anexo_gravar: pasta {:?} inacessível: {e}.", pasta.display())
    })?;
    let dentro = dir_real.join(PASTA_CONVERSAS).join(PASTA_ANEXOS);
    if !pasta_real.starts_with(&dentro) || pasta_real == dentro {
        return Err(format!(
            "casca_conversa_anexo_gravar: recebido nome {nome:?}; esperado anexo dentro de {PASTA_CONVERSAS}/{PASTA_ANEXOS}/ (link para fora recusado)."
        ));
    }
    Ok(pasta)
}

/// Grava o anexo em `dir/conversations/attachments/<id>/<anexo>` (atômico,
/// só se ainda não existe). Confere o sha256 do conteúdo contra o nome.
pub fn gravar_anexo(dir: &Path, nome: &str, anexo: &str, base64_texto: &str) -> Result<PathBuf, String> {
    let pasta = pasta_anexos_da_conversa(dir, nome, anexo)?;
    let bytes = crate::estudo::base64_decodificar(base64_texto).map_err(|e| {
        format!(
            "casca_conversa_anexo_gravar: recebido base64 inválido ({e}) para {anexo:?}; esperado base64 dos bytes da imagem."
        )
    })?;
    if bytes.is_empty() || bytes.len() > MAX_ANEXO_BYTES {
        return Err(format!(
            "casca_conversa_anexo_gravar: recebido {} bytes em {anexo:?}; esperado 1..={MAX_ANEXO_BYTES} bytes.",
            bytes.len()
        ));
    }
    let hash = crate::zipmin::sha256_hex(&bytes);
    let hash_do_nome = anexo.split_once('.').map(|(parte, _)| parte).unwrap_or("");
    if hash_do_nome != hash {
        return Err(format!(
            "casca_conversa_anexo_gravar: recebido anexo {anexo:?}; esperado {hash}.<ext> (nome endereçado por conteúdo)."
        ));
    }
    let alvo = pasta.join(anexo);
    if alvo.exists() {
        return Ok(alvo);
    }
    crate::config::gravar_atomico(&alvo, &bytes)?;
    Ok(alvo)
}

/// Grava um anexo da conversa em `<casca>/conversations/attachments/...` e
/// devolve o caminho absoluto.
#[tauri::command]
pub fn casca_conversa_anexo_gravar(nome: String, anexo: String, base64: String) -> Result<String, String> {
    let dir = PathBuf::from(crate::dir_casca());
    let caminho = gravar_anexo(&dir, &nome, &anexo, &base64)?;
    Ok(caminho.to_string_lossy().into_owned())
}

#[cfg(test)]
mod testes {
    use super::*;
    use std::fs;
    use std::sync::atomic::{AtomicU64, Ordering};

    static CONTADOR: AtomicU64 = AtomicU64::new(0);
    const NOME: &str = "opencode-0123abcd-1234-4234-8234-1234567890ab.json";

    fn raiz_temporaria(rotulo: &str) -> PathBuf {
        let n = CONTADOR.fetch_add(1, Ordering::SeqCst);
        let dir = std::env::temp_dir().join(format!(
            "summa-anexos-conversa-{}-{rotulo}-{n}",
            std::process::id()
        ));
        let _ = fs::remove_dir_all(&dir);
        fs::create_dir_all(dir.join("conversations")).unwrap();
        dir
    }

    #[test]
    fn grava_no_caminho_da_fiel_e_nao_sobrescreve_o_mesmo_conteudo() {
        let dir = raiz_temporaria("ida-volta");
        let bytes = b"PNG-SINTETICO";
        let hash = crate::zipmin::sha256_hex(bytes);
        let anexo = format!("{hash}.png");
        let base64_texto = crate::base64_codificar(bytes);
        let caminho = gravar_anexo(&dir, NOME, &anexo, &base64_texto).unwrap();
        assert_eq!(
            caminho,
            dir.join("conversations/attachments/opencode-0123abcd-1234-4234-8234-1234567890ab").join(&anexo)
        );
        assert_eq!(fs::read(&caminho).unwrap(), bytes);
        let sobras: Vec<_> = fs::read_dir(caminho.parent().unwrap())
            .unwrap()
            .flatten()
            .map(|e| e.file_name().to_string_lossy().into_owned())
            .filter(|nome| nome.contains(".tmp-"))
            .collect();
        assert!(sobras.is_empty(), "gravação atômica não deixa temporário: {sobras:?}");
        fs::write(&caminho, b"SENTINELA").unwrap();
        let de_novo = gravar_anexo(&dir, NOME, &anexo, &base64_texto).unwrap();
        assert_eq!(de_novo, caminho);
        assert_eq!(fs::read(&caminho).unwrap(), b"SENTINELA", "dedupe não reescreve arquivo existente");
        let _ = fs::remove_dir_all(&dir);
    }

    #[test]
    fn recusa_nome_anexo_base64_hash_e_tamanho_com_o_valor() {
        let dir = raiz_temporaria("recusa");
        let hash = crate::zipmin::sha256_hex(b"imagem");
        let anexo = format!("{hash}.png");
        let base64_texto = crate::base64_codificar(b"imagem");
        for nome in ["../estado.json", "opencode-x.json", "opencode-0123ABCD-1234-4234-8234-1234567890ab.json", "opencode-0123abcd-1234-4234-8234-1234567890ab.json.turn", ""] {
            let erro = gravar_anexo(&dir, nome, &anexo, &base64_texto).unwrap_err();
            assert!(erro.contains("esperado (opencode|claude)-<uuid>.json"), "{nome}: {erro}");
        }
        let errado = format!("{}.png", "a".repeat(64));
        for anexo_ruim in [
            "../../escape.png".to_string(),
            format!("{hash}.extensao9"),
            format!("{hash}.PNG"),
            hash.clone(),
            String::new(),
        ] {
            let erro = gravar_anexo(&dir, NOME, &anexo_ruim, &base64_texto).unwrap_err();
            assert!(erro.contains("esperado <sha256 64 hex>"), "{anexo_ruim}: {erro}");
        }
        let erro = gravar_anexo(&dir, NOME, &anexo, "@@@").unwrap_err();
        assert!(erro.contains("base64 inválido") && erro.contains(anexo.as_str()), "{erro}");
        let erro = gravar_anexo(&dir, NOME, &anexo, "").unwrap_err();
        assert!(erro.contains("recebido 0 bytes") && erro.contains(anexo.as_str()), "{erro}");
        let erro = gravar_anexo(&dir, NOME, &errado, &base64_texto).unwrap_err();
        assert!(erro.contains("endereçado por conteúdo") && erro.contains(hash.as_str()), "{erro}");
        let _ = fs::remove_dir_all(&dir);
    }

    #[cfg(unix)]
    #[test]
    fn recusa_link_para_fora_da_pasta_de_anexos() {
        let dir = raiz_temporaria("link");
        let fora = dir.join("fora");
        fs::create_dir_all(&fora).unwrap();
        std::os::unix::fs::symlink(&fora, dir.join("conversations/attachments")).unwrap();
        let hash = crate::zipmin::sha256_hex(b"imagem");
        let erro = gravar_anexo(&dir, NOME, &format!("{hash}.png"), &crate::base64_codificar(b"imagem")).unwrap_err();
        assert!(erro.contains("link para fora recusado"), "{erro}");
        assert!(!fora.join(format!("{hash}.png")).exists());
        let _ = fs::remove_dir_all(&dir);
    }
}
