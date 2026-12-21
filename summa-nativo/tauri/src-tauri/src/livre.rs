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
pub(crate) fn sessao_id_valido(id: &str) -> bool {
    let id = id.trim();
    !id.is_empty()
        && id.len() <= 128
        && id.chars().next().is_some_and(|c| c.is_ascii_alphanumeric())
        && id.chars().all(|c| c.is_ascii_alphanumeric() || matches!(c, '.' | '_' | '-'))
        && !id.contains("..")
}

/// Nome de material: basename simples `.pdf` (sem separador, sem `..`).
pub(crate) fn nome_material_valido(nome: &str) -> bool {
    !nome.is_empty()
        && nome.len() <= 4096
        && !nome.contains('/')
        && !nome.contains('\\')
        && !nome.contains("..")
        && nome.to_lowercase().ends_with(".pdf")
        && nome.len() > 4
}

/// `<casca>/free/<sessao>/materials/<nome>` conferido.
pub(crate) fn caminho_material(dir: &Path, sessao_id: &str, nome: &str) -> Result<PathBuf, String> {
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

/// Devolve o caminho canônico se `alvo` for um arquivo `.pdf` regular dentro
/// de `<dir>/free/<sessao>/materials/<nome>.pdf` (sem atravessar symlink).
pub(crate) fn dentro_area_livre(dir: &Path, alvo: &Path) -> Option<PathBuf> {
    let raiz_canonica = crate::caminho::canonico(dir.join("free")).ok()?;
    let canonico = crate::caminho::canonico(alvo).ok()?;
    let pai = canonico.parent()?;
    let sessao = pai
        .parent()
        .and_then(|p| p.file_name())
        .map(|n| n.to_string_lossy().into_owned())
        .unwrap_or_default();
    let nome = canonico
        .file_name()
        .map(|n| n.to_string_lossy().into_owned())
        .unwrap_or_default();
    let regular = std::fs::symlink_metadata(&canonico).is_ok_and(|m| m.file_type().is_file());
    let dentro = pai.file_name().is_some_and(|n| n == "materials")
        && sessao_id_valido(&sessao)
        && pai.parent().is_some_and(|p| p.parent() == Some(raiz_canonica.as_path()))
        && regular
        && nome_material_valido(&nome);
    dentro.then_some(canonico)
}

pub(crate) fn gravar_material_com_concessao(
    dir_host: &Path,
    dir_renderer: &Path,
    sessao_id: &str,
    nome: &str,
    base64: &str,
    concessoes: &crate::concessoes::EstadoConcessoes,
) -> Result<MaterialGravado, String> {
    /* Compatibilidade de IPC: `dir_renderer` chega do renderer e nunca decide
       o disco; a gravação e a concessão ficam confinadas ao `dir_host`. */
    let _ = dir_renderer;
    let gravado = gravar_material(dir_host, sessao_id, nome, base64)?;
    if let Some(confinado) = dentro_area_livre(dir_host, Path::new(&gravado.path)) {
        concessoes.conceder_biblioteca_pdf(confinado);
    }
    Ok(gravado)
}

/// Grava o material PDF da sessão livre sem sobrescrever (ver o módulo).
#[tauri::command]
pub fn casca_free_material_gravar(
    estado: tauri::State<'_, crate::EstadoConfig>,
    concessoes: tauri::State<'_, crate::concessoes::EstadoConcessoes>,
    dir_casca: String,
    sessao_id: String,
    nome: String,
    base64: String,
) -> Result<MaterialGravado, String> {
    let dir_host = crate::casca_dir_do_estado(&estado, "casca_free_material_gravar")?;
    gravar_material_com_concessao(
        Path::new(&dir_host),
        Path::new(&dir_casca),
        &sessao_id,
        &nome,
        &base64,
        &concessoes,
    )
}

fn apagar_material(dir: &Path, caminho: &str) -> Result<bool, String> {
    let canonico = dentro_area_livre(dir, Path::new(caminho)).ok_or_else(|| {
        format!(
            "casca_free_material_apagar: recebido caminho {caminho:?}; esperado arquivo dentro de <casca>/free/<sessao>/materials/."
        )
    })?;
    std::fs::remove_file(&canonico).map_err(|e| {
        format!("casca_free_material_apagar: apagar {} falhou: {e}", canonico.display())
    })?;
    Ok(true)
}

fn apagar_material_no_dir_host(dir_host: &Path, dir_renderer: &Path, caminho: &str) -> Result<bool, String> {
    let _ = dir_renderer;
    apagar_material(dir_host, caminho)
}

/// Apaga um material só dentro da área gerenciada `<casca>/free/<sessao>/materials/`.
#[tauri::command]
pub fn casca_free_material_apagar(
    estado: tauri::State<'_, crate::EstadoConfig>,
    dir_casca: String,
    caminho: String,
) -> Result<bool, String> {
    let dir_host = crate::casca_dir_do_estado(&estado, "casca_free_material_apagar")?;
    apagar_material_no_dir_host(Path::new(&dir_host), Path::new(&dir_casca), &caminho)
}

/// Pasta `Materiais da Mesa` do curso (o `materialDirectory` fiel):
/// canônica, criada só quando ausente e nunca através de symlink.
pub(crate) fn dir_materiais_do_curso(dir_curso: &str) -> Result<PathBuf, String> {
    let raiz = Path::new(dir_curso.trim());
    if !raiz.is_absolute() {
        return Err(format!(
            "casca_curso_material: recebido dirCurso {dir_curso:?}; esperado caminho absoluto da pasta do curso."
        ));
    }
    let curso = crate::caminho::canonico(raiz).map_err(|e| {
        format!("casca_curso_material: recebido dirCurso {dir_curso:?}; esperado pasta de curso existente: {e}")
    })?;
    if !curso.is_dir() {
        return Err(format!(
            "casca_curso_material: recebido dirCurso {dir_curso:?}; esperado uma pasta de curso."
        ));
    }
    let materiais = curso.join("Materiais da Mesa");
    match std::fs::symlink_metadata(&materiais) {
        Ok(meta) if meta.file_type().is_symlink() || !meta.is_dir() => Err(format!(
            "casca_curso_material: recebido {} que não é pasta comum; esperado <curso>/Materiais da Mesa como pasta.",
            materiais.display()
        )),
        Ok(_) => Ok(crate::caminho::canonico(&materiais).map_err(|e| {
            format!("casca_curso_material: Materiais da Mesa não resolve: {e}")
        })?),
        Err(_) => {
            std::fs::create_dir(&materiais).map_err(|e| {
                format!("casca_curso_material: criar {} falhou: {e}", materiais.display())
            })?;
            Ok(materiais)
        }
    }
}

/// Publica `bytes` como `<dir>/<nome>` sem sobrescrever e com fsync.
pub(crate) fn publicar_pdf(dir: &Path, nome: &str, bytes: &[u8], comando: &str) -> Result<PathBuf, String> {
    let caminho = dir.join(nome);
    let mut arquivo = std::fs::OpenOptions::new()
        .write(true)
        .create_new(true)
        .open(&caminho)
        .map_err(|e| {
            if e.kind() == std::io::ErrorKind::AlreadyExists {
                format!("{comando}: material já existe: {nome}; esperado nome livre (o shim tenta o próximo candidato).")
            } else {
                format!("{comando}: criar {} falhou: {e}", caminho.display())
            }
        })?;
    arquivo
        .write_all(bytes)
        .map_err(|e| format!("{comando}: gravar {} falhou: {e}", caminho.display()))?;
    arquivo
        .sync_all()
        .map_err(|e| format!("{comando}: sincronizar {} falhou: {e}", caminho.display()))?;
    Ok(caminho)
}

/// Entrada gravada na pasta de materiais de um curso (D2/D3).
#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct MaterialCursoGravado {
    pub nome: String,
    pub caminho: String,
    pub bytes: usize,
    pub sha256: String,
}

fn bytes_pdf_validos(bytes: &[u8], comando: &str, nome: &str) -> Result<(), String> {
    if bytes.is_empty() || bytes.len() > MAX_MATERIAL_BYTES {
        return Err(format!(
            "{comando}: recebido {} bytes; esperado 1..={MAX_MATERIAL_BYTES} bytes.",
            bytes.len()
        ));
    }
    if !bytes[..bytes.len().min(1024)].windows(5).any(|janela| janela == b"%PDF-") {
        return Err(format!(
            "{comando}: recebido nome {nome:?} sem assinatura %PDF- nos primeiros KB; esperado um PDF."
        ));
    }
    Ok(())
}

/// Grava o PDF gerado (D2) em `<curso>/Materiais da Mesa/<nome>` sem
/// sobrescrever, como o `writeUniquePdf` fiel do curso.
#[tauri::command]
pub fn casca_curso_material_gravar(
    dir_curso: String,
    nome: String,
    conteudo_base64: String,
) -> Result<MaterialCursoGravado, String> {
    if !nome_material_valido(&nome) {
        return Err(format!(
            "casca_curso_material_gravar: recebido nome {nome:?}; esperado nome de arquivo .pdf simples (sem /, sem \"..\")."
        ));
    }
    let bytes = base64_decodificar(&conteudo_base64).map_err(|e| {
        format!("casca_curso_material_gravar: recebido base64 inválido ({e}); esperado base64 dos bytes de {nome}.")
    })?;
    bytes_pdf_validos(&bytes, "casca_curso_material_gravar", &nome)?;
    let dir = dir_materiais_do_curso(&dir_curso)?;
    let caminho = publicar_pdf(&dir, &nome, &bytes, "casca_curso_material_gravar")?;
    let sha256 = crate::estudo::sha256_hex(&bytes)?;
    Ok(MaterialCursoGravado {
        nome,
        caminho: caminho.to_string_lossy().into_owned(),
        bytes: bytes.len(),
        sha256,
    })
}

/// Apaga um PDF só de `<curso>/Materiais da Mesa/` (rollback do D2).
#[tauri::command]
pub fn casca_curso_material_apagar(dir_curso: String, caminho: String) -> Result<bool, String> {
    let dir = dir_materiais_do_curso(&dir_curso)?;
    let canonico = crate::caminho::canonico(Path::new(&caminho)).map_err(|e| {
        format!("casca_curso_material_apagar: recebido caminho {caminho:?}; esperado arquivo existente em {} ({e}).", dir.display())
    })?;
    let dentro = canonico.parent() == Some(dir.as_path())
        && canonico.is_file()
        && nome_material_valido(&canonico.file_name().map(|n| n.to_string_lossy().into_owned()).unwrap_or_default());
    if !dentro {
        return Err(format!(
            "casca_curso_material_apagar: recebido caminho {caminho:?}; esperado arquivo dentro de <curso>/Materiais da Mesa/."
        ));
    }
    std::fs::remove_file(&canonico).map_err(|e| {
        format!("casca_curso_material_apagar: apagar {} falhou: {e}", canonico.display())
    })?;
    Ok(true)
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
    fn grava_material_de_curso_em_materiais_da_mesa_e_apaga_so_la() {
        let casca = dir_temporario("curso-gravar");
        let curso = casca.join("curso-teste");
        std::fs::create_dir_all(&curso).unwrap();
        let dir_curso = curso.to_string_lossy().into_owned();
        let pdf = b"%PDF-1.7 aula de prova";
        let gravado = casca_curso_material_gravar(
            dir_curso.clone(),
            "Aula.pdf".to_string(),
            b64(pdf),
        )
        .unwrap();
        assert!(Path::new(&gravado.caminho).ends_with("Materiais da Mesa/Aula.pdf"), "{}", gravado.caminho);
        assert_eq!(gravado.bytes, pdf.len());
        assert_eq!(gravado.sha256, crate::estudo::sha256_hex(pdf).unwrap());
        // Mesmo nome recusa; apagar fora da pasta do curso também.
        assert!(casca_curso_material_gravar(dir_curso.clone(), "Aula.pdf".to_string(), b64(pdf)).is_err());
        let fora = curso.join("fora.pdf");
        std::fs::write(&fora, pdf).unwrap();
        assert!(casca_curso_material_apagar(dir_curso.clone(), fora.to_string_lossy().into_owned()).is_err());
        assert!(fora.is_file());
        assert!(casca_curso_material_apagar(dir_curso, gravado.caminho.clone()).unwrap());
        assert!(!Path::new(&gravado.caminho).exists());
        std::fs::remove_dir_all(&casca).ok();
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

    #[test]
    fn dir_renderer_fora_da_casca_eh_ignorado_na_gravacao_e_no_apagar() {
        let raiz = dir_temporario("host-isolado");
        let host = raiz.join("host");
        let fora = raiz.join("fora");
        std::fs::create_dir_all(&host).unwrap();
        std::fs::create_dir_all(&fora).unwrap();
        let concessoes = crate::concessoes::EstadoConcessoes::novo();
        let pdf = b"%PDF-1.7 texto de prova";

        let gravado = gravar_material_com_concessao(
            &host,
            &fora,
            "sessao-1",
            "Aula.pdf",
            &b64(pdf),
            &concessoes,
        )
        .unwrap();
        assert!(Path::new(&gravado.path).starts_with(&host), "{}", gravado.path);
        assert!(Path::new(&gravado.path).is_file());
        assert!(!fora.join("free").exists(), "o dirCasca do renderer não pode receber escrita");
        assert!(concessoes.autorizado_leitor(&crate::caminho::canonico(&gravado.path).unwrap()));

        let externo = fora.join("free/sessao-1/materials/Externo.pdf");
        std::fs::create_dir_all(externo.parent().unwrap()).unwrap();
        std::fs::write(&externo, pdf).unwrap();
        assert!(apagar_material_no_dir_host(&host, &fora, &externo.to_string_lossy()).is_err());
        assert!(externo.is_file(), "apagar nunca alcança arquivo fora do dir_host");
        assert!(apagar_material_no_dir_host(&host, &fora, &gravado.path).unwrap());
        assert!(!Path::new(&gravado.path).exists());
        std::fs::remove_dir_all(&raiz).ok();
    }
}
