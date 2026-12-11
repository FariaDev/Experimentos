//! Aba Livre isolada da casca (B.11 fatia 19): os bytes dos materiais PDF
//! das sessões livres, espelho do I/O de `free-workspace-materials.cjs` da
//! 1.5.3. A regra (nomes candidatos, sha256, tetos, sequência) mora no shim
//! JS (`livre-shim.mjs`, sobre o núcleo Bend `freeworkspaces`); aqui fica só
//! o disco: criar `<casca>/free/<sessao>/materials/<nome>` SEM sobrescrever
//! (o shim tenta o próximo candidato quando o nome já existe, como o
//! `linkSync` fiel) e apagar um arquivo só dentro dessa área gerenciada
//! (o rollback quando o metadata falha depois da cópia).
//!
//! Nada aqui sai da pasta da casca: `sessao_id` e `nome` são validados como
//! o `normalizeSessionId`/`sanitizeStem` fiéis e o apagar confere o caminho
//! canônico dentro de `<casca>/free/<sessao>/materials/`.

use std::io::Write;
use std::path::{Path, PathBuf};

use serde::Serialize;

use crate::estudo::base64_decodificar;

/// Teto por PDF de material livre (o `MAX_MATERIAL_BYTES` fiel: 64 MiB).
pub const MAX_MATERIAL_BYTES: usize = 64 * 1024 * 1024;

/// Id de sessão livre: o mesmo molde do `normalizeSessionId` fiel —
/// começa alfanumérico e segue com `[A-Za-z0-9._-]` até 128 chars, sem `..`.
fn sessao_id_valido(id: &str) -> bool {
    let id = id.trim();
    !id.is_empty()
        && id.len() <= 128
        && id.chars().next().is_some_and(|c| c.is_ascii_alphanumeric())
        && id.chars().all(|c| c.is_ascii_alphanumeric() || matches!(c, '.' | '_' | '-'))
        && !id.contains("..")
}

/// Nome de material: basename simples `.pdf` (sem separador, sem `..`).
fn nome_material_valido(nome: &str) -> bool {
    !nome.is_empty()
        && nome.len() <= 4096
        && !nome.contains('/')
        && !nome.contains('\\')
        && !nome.contains("..")
        && nome.to_lowercase().ends_with(".pdf")
        && nome.len() > 4
}

/// `<casca>/free/<sessao>/materials/<nome>` conferido.
fn caminho_material(dir: &Path, sessao_id: &str, nome: &str) -> Result<PathBuf, String> {
    let formato_id = "id [A-Za-z0-9][A-Za-z0-9._-]{0,127} sem \"..\"";
    if !sessao_id_valido(sessao_id) {
        return Err(format!(
            "casca_free_material: recebido sessaoId {sessao_id:?}; esperado {formato_id}."
        ));
    }
    if !nome_material_valido(nome) {
        return Err(format!(
            "casca_free_material: recebido nome {nome:?}; esperado nome de arquivo .pdf simples (sem /, sem \"..\")."
        ));
    }
    Ok(dir
        .join("free")
        .join(sessao_id.trim())
        .join("materials")
        .join(nome))
}

/// Resultado da gravação exclusiva: caminho gerenciado e bytes gravados.
#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct MaterialGravado {
    pub path: String,
    pub bytes: usize,
}

fn gravar_material(dir: &Path, sessao_id: &str, nome: &str, base64: &str) -> Result<MaterialGravado, String> {
    let caminho = caminho_material(dir, sessao_id, nome)?;
    let bytes = base64_decodificar(base64).map_err(|e| {
        format!("casca_free_material_gravar: recebido base64 inválido ({e}); esperado base64 dos bytes de {nome}.")
    })?;
    if bytes.is_empty() || bytes.len() > MAX_MATERIAL_BYTES {
        return Err(format!(
            "casca_free_material_gravar: recebido {} bytes; esperado 1..={MAX_MATERIAL_BYTES} bytes.",
            bytes.len()
        ));
    }
    if !bytes[..bytes.len().min(1024)].windows(5).any(|janela| janela == b"%PDF-") {
        return Err(format!(
            "casca_free_material_gravar: recebido nome {nome:?} sem assinatura %PDF- nos primeiros KB; esperado um PDF."
        ));
    }
    if let Some(pai) = caminho.parent() {
        std::fs::create_dir_all(pai).map_err(|e| {
            format!("casca_free_material_gravar: criar {} falhou: {e}", pai.display())
        })?;
    }
    let mut arquivo = std::fs::OpenOptions::new()
        .write(true)
        .create_new(true)
        .open(&caminho)
        .map_err(|e| {
            if e.kind() == std::io::ErrorKind::AlreadyExists {
                format!(
                    "casca_free_material_gravar: material já existe: {nome}; esperado nome livre (o shim tenta o próximo candidato)."
                )
            } else {
                format!("casca_free_material_gravar: criar {} falhou: {e}", caminho.display())
            }
        })?;
    arquivo
        .write_all(&bytes)
        .map_err(|e| format!("casca_free_material_gravar: gravar {} falhou: {e}", caminho.display()))?;
    arquivo
        .sync_all()
        .map_err(|e| format!("casca_free_material_gravar: sincronizar {} falhou: {e}", caminho.display()))?;
    Ok(MaterialGravado {
        path: caminho.to_string_lossy().into_owned(),
        bytes: bytes.len(),
    })
}

/// Grava o material PDF da sessão livre sem sobrescrever (ver o módulo).
#[tauri::command]
pub fn casca_free_material_gravar(
    dir_casca: String,
    sessao_id: String,
    nome: String,
    base64: String,
) -> Result<MaterialGravado, String> {
    if dir_casca.trim().is_empty() {
        return Err("casca_free_material_gravar: recebido dirCasca vazio; esperado a pasta isolada da casca.".to_string());
    }
    gravar_material(Path::new(&dir_casca), &sessao_id, &nome, &base64)
}

fn apagar_material(dir: &Path, caminho: &str) -> Result<bool, String> {
    let raiz_livre = dir.join("free");
    let raiz_canonica = std::fs::canonicalize(&raiz_livre).map_err(|e| {
        format!("casca_free_material_apagar: recebido caminho {caminho:?}; esperado material dentro de {} ({e}).", raiz_livre.display())
    })?;
    let alvo = Path::new(caminho);
    let canonico = std::fs::canonicalize(alvo).map_err(|e| {
        format!("casca_free_material_apagar: recebido caminho {caminho:?}; esperado arquivo existente na área livre ({e}).")
    })?;
    let pai = canonico.parent().ok_or_else(|| {
        format!("casca_free_material_apagar: recebido caminho {caminho:?}; esperado <sessao>/materials/<nome>.pdf.")
    })?;
    let sessao = pai.parent().and_then(|p| p.file_name()).map(|n| n.to_string_lossy().into_owned()).unwrap_or_default();
    let dentro = pai.file_name().is_some_and(|n| n == "materials")
        && sessao_id_valido(&sessao)
        && pai.parent().is_some_and(|p| p.parent() == Some(raiz_canonica.as_path()))
        && canonico.is_file()
        && nome_material_valido(&canonico.file_name().map(|n| n.to_string_lossy().into_owned()).unwrap_or_default());
    if !dentro {
        return Err(format!(
            "casca_free_material_apagar: recebido caminho {caminho:?}; esperado arquivo dentro de <casca>/free/<sessao>/materials/."
        ));
    }
    std::fs::remove_file(&canonico).map_err(|e| {
        format!("casca_free_material_apagar: apagar {} falhou: {e}", canonico.display())
    })?;
    Ok(true)
}

/// Apaga um material só dentro da área gerenciada `<casca>/free/<sessao>/materials/`.
#[tauri::command]
pub fn casca_free_material_apagar(dir_casca: String, caminho: String) -> Result<bool, String> {
    if dir_casca.trim().is_empty() {
        return Err("casca_free_material_apagar: recebido dirCasca vazio; esperado a pasta isolada da casca.".to_string());
    }
    apagar_material(Path::new(&dir_casca), &caminho)
}

#[cfg(test)]
mod testes {
    use super::*;

    fn dir_temporario(rotulo: &str) -> PathBuf {
        let dir = std::env::temp_dir().join(format!(
            "summa-livre-{rotulo}-{}-{}",
            std::process::id(),
            std::time::SystemTime::now()
                .duration_since(std::time::UNIX_EPOCH)
                .map(|d| d.as_nanos())
                .unwrap_or(0)
        ));
        std::fs::create_dir_all(&dir).unwrap();
        dir
    }

    fn b64(bytes: &[u8]) -> String {
        crate::base64_codificar(bytes)
    }

    #[test]
    fn grava_material_e_recusa_o_mesmo_nome() {
        let dir = dir_temporario("gravar");
        let pdf = b"%PDF-1.7 texto de prova";
        let gravado = gravar_material(&dir, "sessao-1", "Aula.pdf", &b64(pdf)).unwrap();
        assert_eq!(gravado.bytes, pdf.len());
        assert!(Path::new(&gravado.path).is_file());
        let repetido = gravar_material(&dir, "sessao-1", "Aula.pdf", &b64(pdf)).unwrap_err();
        assert!(repetido.contains("já existe"), "erro inesperado: {repetido}");
        let proximo = gravar_material(&dir, "sessao-1", "Aula-2.pdf", &b64(pdf)).unwrap();
        assert!(proximo.path.ends_with("Aula-2.pdf"));
        std::fs::remove_dir_all(&dir).ok();
    }

    #[test]
    fn recusa_id_e_nome_fora_do_molde() {
        let dir = dir_temporario("molde");
        let pdf = b64(b"%PDF-1.7");
        for id in ["../fora", "a/b", "..", ""] {
            let erro = gravar_material(&dir, id, "Aula.pdf", &pdf).unwrap_err();
            assert!(erro.contains("sessaoId"), "id {id:?}: {erro}");
        }
        for nome in ["../Aula.pdf", "pasta/Aula.pdf", "Aula.txt", ".pdf"] {
            let erro = gravar_material(&dir, "sessao-1", nome, &pdf).unwrap_err();
            assert!(erro.contains("nome"), "nome {nome:?}: {erro}");
        }
        let sem_pdf = gravar_material(&dir, "sessao-1", "Aula.pdf", &b64(b"nao e pdf")).unwrap_err();
        assert!(sem_pdf.contains("%PDF-"), "{sem_pdf}");
        std::fs::remove_dir_all(&dir).ok();
    }

    #[test]
    fn apagar_so_dentro_da_area_gerenciada() {
        let dir = dir_temporario("apagar");
        let pdf = b"%PDF-1.7 texto de prova";
        let gravado = gravar_material(&dir, "sessao-1", "Aula.pdf", &b64(pdf)).unwrap();
        assert!(apagar_material(&dir, &gravado.path).unwrap());
        assert!(!Path::new(&gravado.path).exists());
        // Fora da área livre: o erro nomeia o esperado e nada é apagado.
        let fora = dir.join("fora.pdf");
        std::fs::write(&fora, pdf).unwrap();
        let erro = apagar_material(&dir, &fora.to_string_lossy()).unwrap_err();
        assert!(erro.contains("free/<sessao>/materials"), "{erro}");
        assert!(fora.is_file());
        std::fs::remove_dir_all(&dir).ok();
    }
}
