//! Promoção da sessão Livre a matéria nova e cópia de material para um
//! curso (B.11 D3): o disco da transação fiel
//! (`desk/free-workspace-promotion.cjs` + `desk/free-promotion.cjs` +
//! `desk/free-promotion-host.cjs` da 1.5.3), morando nos equivalentes do
//! porte — palco `.mesa-free-staging-<token>` sob o pai escolhido, pasta
//! nova irmã, diário em `<casca>/free-promotions/<token>/` com backup dos
//! arquivos de config/desk/descritor que o shim grava. A ordem das fases
//! e os recibos moram no shim JS (`livre-materiais.mjs`); aqui ficam só as
//! guardas de caminho, a cópia verificada por sha256 e o rename atômico.

use serde::{Deserialize, Serialize};
use std::io::Write;
use std::path::{Path, PathBuf};

use crate::livre::{
    caminho_material, dir_materiais_do_curso, nome_material_valido, publicar_pdf,
    sessao_id_valido, MAX_MATERIAL_BYTES,
};

/// Prefixo do palco da promoção (o `STAGING_PREFIX` fiel).
const PREFIXO_PALCO: &str = ".mesa-free-staging-";
/// Tentativas de nome candidato (o `MAX_ATTEMPTS` fiel:
/// `free-workspace-record.cjs:26` = 500, nos laços da promoção e da cópia).
const MAX_TENTATIVAS: usize = 500;

/// Um material do plano: nome simples, caminho gerenciado, tamanho e hash.
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct MaterialPlano {
    pub name: String,
    pub path: String,
    pub bytes: u64,
    pub sha256: String,
}

/// O plano da promoção guardado no registro da sessão (campo `promotion`).
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PlanoPromocao {
    #[serde(default)]
    pub versao: u32,
    pub status: String,
    pub token: String,
    pub parent_dir: String,
    pub folder_name: String,
    pub folder_path: String,
    pub staging_path: String,
    #[serde(rename = "materials")]
    pub materiais: Vec<MaterialPlano>,
    #[serde(default)]
    pub at: String,
    #[serde(default, skip_serializing_if = "String::is_empty")]
    pub course_id: String,
    #[serde(default, skip_serializing_if = "String::is_empty")]
    pub course_name: String,
}

/// Material copiado para a pasta de um curso (retorno do `addMaterial` fiel).
#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct MaterialCopiado {
    pub name: String,
    pub path: String,
    pub relativo: String,
    pub bytes: usize,
    pub sha256: String,
}

/// Um arquivo protegido pelo diário: rótulo curto e caminho absoluto.
#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ArquivoDiario {
    pub rotulo: String,
    pub caminho: String,
}

/// Token da promoção: hex minúsculo de 16 a 64 (o desenho fiel).
pub(crate) fn token_valido(token: &str) -> bool {
    (16..=64).contains(&token.len())
        && token.chars().all(|c| c.is_ascii_digit() || ('a'..='f').contains(&c))
}

/// Nome de pasta nova: basename simples, sem controles, sem `.`/`..`.
fn nome_pasta_valido(nome: &str) -> bool {
    !nome.is_empty()
        && nome.len() <= 255
        && nome != "."
        && nome != ".."
        && !nome.contains('/')
        && !nome.contains('\\')
        && !nome.chars().any(|c| c.is_control())
        && Path::new(nome).file_name().is_some_and(|n| n == nome)
}

/// Nome candidato da pasta: a sequência do `candidateFolder` fiel
/// (`stem`, `stem-2`, `stem-3`, …).
fn nome_candidato_pasta(base: &str, tentativa: usize) -> String {
    if tentativa == 0 {
        base.to_string()
    } else {
        format!("{base}-{}", tentativa + 1)
    }
}

/// Pai da pasta nova conferido: absoluto e pasta real (o `assertParentDir` fiel).
fn pai_conferido(parent_dir: &str, comando: &str) -> Result<PathBuf, String> {
    let bruto = Path::new(parent_dir.trim());
    if !bruto.is_absolute() {
        return Err(format!(
            "{comando}: recebido parentDir {parent_dir:?}; esperado caminho absoluto de uma pasta existente."
        ));
    }
    let canonico = crate::caminho::canonico(bruto).map_err(|e| {
        format!("{comando}: recebido parentDir {parent_dir:?}; esperado pasta existente: {e}")
    })?;
    if !canonico.is_dir() {
        return Err(format!(
            "{comando}: recebido parentDir {parent_dir:?}; esperado uma pasta existente."
        ));
    }
    Ok(canonico)
}

/// O palco esperado do plano sob o pai canônico.
fn palco_esperado(pai: &Path, token: &str) -> PathBuf {
    pai.join(format!("{PREFIXO_PALCO}{token}"))
}

/// Confere palco e pasta do plano contra o pai: são filhos diretos com os
/// nomes do plano (a guarda `assertPromotionTarget` fiel).
fn conferir_alvos(plano: &PlanoPromocao, comando: &str) -> Result<(PathBuf, PathBuf), String> {
    let pai = pai_conferido(&plano.parent_dir, comando)?;
    let palco = Path::new(&plano.staging_path);
    let pasta = Path::new(&plano.folder_path);
    let palco_ok = palco.parent() == Some(pai.as_path())
        && palco
            .file_name()
            .is_some_and(|n| n.to_string_lossy() == format!("{PREFIXO_PALCO}{}", plano.token));
    let pasta_ok = pasta.parent() == Some(pai.as_path())
        && pasta.file_name().is_some_and(|n| n.to_string_lossy() == plano.folder_name);
    if !palco_ok || !pasta_ok {
        return Err(format!(
            "{comando}: recebido plano com palco {:?} e pasta {:?} fora de {}; \
             esperado filhos diretos do pai escolhido.",
            plano.staging_path, plano.folder_path, pai.display()
        ));
    }
    Ok((palco.to_path_buf(), pasta.to_path_buf()))
}

/// Lê os bytes do material gerenciado conferindo tamanho e sha256 do plano.
fn ler_material_conferido(
    dir_casca: &Path,
    sessao_id: &str,
    material: &MaterialPlano,
    comando: &str,
) -> Result<Vec<u8>, String> {
    if !nome_material_valido(&material.name) {
        return Err(format!(
            "{comando}: recebido nome {:?}; esperado nome de arquivo .pdf simples.",
            material.name
        ));
    }
    let caminho = caminho_material(dir_casca, sessao_id, &material.name)?;
    let canonico = crate::caminho::canonico(&caminho).map_err(|e| {
        format!("{comando}: material {} não lê: {e}", caminho.display())
    })?;
    let esperado_pai = crate::caminho::canonico(
        dir_casca.join("free").join(sessao_id).join("materials"),
    )
    .map_err(|e| format!("{comando}: pasta de materiais não resolve: {e}"))?;
    if canonico.parent() != Some(esperado_pai.as_path()) || !canonico.is_file() {
        return Err(format!(
            "{comando}: recebido material {}; esperado arquivo dentro de <casca>/free/<sessao>/materials/.",
            caminho.display()
        ));
    }
    let bytes = std::fs::read(&canonico)
        .map_err(|e| format!("{comando}: ler {} falhou: {e}", canonico.display()))?;
    if bytes.len() as u64 != material.bytes {
        return Err(format!(
            "{comando}: material {} tem {} bytes; esperado {} bytes do registro.",
            material.name,
            bytes.len(),
            material.bytes
        ));
    }
    let sha = crate::estudo::sha256_hex(&bytes)?;
    if sha != material.sha256.to_ascii_lowercase() {
        return Err(format!(
            "{comando}: material {} diverge do registro (conteúdo alterado).",
            material.name
        ));
    }
    Ok(bytes)
}

/// Publica uma cópia no palco conferindo a cópia relida (tamanho + sha).
fn copiar_para_palco(
    palco_materiais: &Path,
    material: &MaterialPlano,
    bytes: &[u8],
    comando: &str,
) -> Result<(), String> {
    let destino = palco_materiais.join(&material.name);
    let mut arquivo = std::fs::OpenOptions::new()
        .write(true)
        .create_new(true)
        .open(&destino)
        .map_err(|e| format!("{comando}: criar {} no palco falhou: {e}", destino.display()))?;
    arquivo
        .write_all(bytes)
        .map_err(|e| format!("{comando}: gravar {} no palco falhou: {e}", destino.display()))?;
    arquivo
        .sync_all()
        .map_err(|e| format!("{comando}: sincronizar {} no palco falhou: {e}", destino.display()))?;
    drop(arquivo);
    let relido = std::fs::read(&destino)
        .map_err(|e| format!("{comando}: reler {} falhou: {e}", destino.display()))?;
    if relido.len() as u64 != material.bytes
        || crate::estudo::sha256_hex(&relido)? != material.sha256.to_ascii_lowercase()
    {
        return Err(format!(
            "{comando}: cópia de {} no palco diverge do registro.",
            material.name
        ));
    }
    Ok(())
}

/// Confere o conteúdo de uma pasta da promoção: só `materials/`, com
/// exatamente os arquivos do plano e os mesmos hashes.
fn verificar_conteudo(pasta: &Path, materiais: &[MaterialPlano], comando: &str) -> Result<(), String> {
    let materiais_dir = pasta.join("materials");
    let mut entradas: Vec<String> = Vec::new();
    for entrada in std::fs::read_dir(pasta)
        .map_err(|e| format!("{comando}: listar {} falhou: {e}", pasta.display()))?
    {
        let entrada = entrada.map_err(|e| format!("{comando}: listar {} falhou: {e}", pasta.display()))?;
        entradas.push(entrada.file_name().to_string_lossy().into_owned());
    }
    if entradas != ["materials"] || !materiais_dir.is_dir() {
        return Err(format!(
            "{comando}: pasta {} tem conteúdo inesperado; esperado só materials/.",
            pasta.display()
        ));
    }
    let mut nomes: Vec<String> = Vec::new();
    for entrada in std::fs::read_dir(&materiais_dir)
        .map_err(|e| format!("{comando}: listar {} falhou: {e}", materiais_dir.display()))?
    {
        let entrada = entrada
            .map_err(|e| format!("{comando}: listar {} falhou: {e}", materiais_dir.display()))?;
        nomes.push(entrada.file_name().to_string_lossy().into_owned());
    }
    let esperados: Vec<String> = materiais.iter().map(|m| m.name.clone()).collect();
    if nomes.len() != esperados.len() || !nomes.iter().all(|n| esperados.contains(n)) {
        return Err(format!(
            "{comando}: pasta {} tem materiais divergentes dos {} do plano.",
            pasta.display(),
            esperados.len()
        ));
    }
    for material in materiais {
        let bytes = std::fs::read(materiais_dir.join(&material.name)).map_err(|e| {
            format!("{comando}: ler {} falhou: {e}", material.name)
        })?;
        if bytes.len() as u64 != material.bytes
            || crate::estudo::sha256_hex(&bytes)? != material.sha256.to_ascii_lowercase()
        {
            return Err(format!(
                "{comando}: material {} na pasta diverge do plano.",
                material.name
            ));
        }
    }
    Ok(())
}

/// Prepara a promoção: escolhe a pasta nova livre, monta o palco sob o pai
/// e copia cada material conferido (o `preparePromotion` fiel).
#[tauri::command]
pub fn casca_livre_promover_preparar(
    dir_casca: String,
    sessao_id: String,
    parent_dir: String,
    nome_pasta_base: String,
    token: String,
    materiais: Vec<MaterialPlano>,
) -> Result<PlanoPromocao, String> {
    let comando = "casca_livre_promover_preparar";
    if !sessao_id_valido(&sessao_id) {
        return Err(format!(
            "{comando}: recebido sessaoId {sessao_id:?}; esperado id [A-Za-z0-9][A-Za-z0-9._-]{{0,127}} sem \"..\"."
        ));
    }
    if !token_valido(&token) {
        return Err(format!(
            "{comando}: recebido token {token:?}; esperado hex minúsculo de 16 a 64 caracteres."
        ));
    }
    if !nome_pasta_valido(&nome_pasta_base) {
        return Err(format!(
            "{comando}: recebido nomePastaBase {nome_pasta_base:?}; esperado nome de pasta simples (sem separador)."
        ));
    }
    if materiais.is_empty() || materiais.len() > 500 {
        return Err(format!(
            "{comando}: recebido {} materiais; esperado 1..=500.",
            materiais.len()
        ));
    }
    let pai = pai_conferido(&parent_dir, comando)?;
    let palco = palco_esperado(&pai, &token);
    if palco.symlink_metadata().is_ok() {
        return Err(format!(
            "{comando}: palco {} já existe; esperado palco livre (promoção já preparada?).",
            palco.display()
        ));
    }
    let mut nome_pasta = None;
    for tentativa in 0..MAX_TENTATIVAS {
        let candidato = nome_candidato_pasta(&nome_pasta_base, tentativa);
        if pai.join(&candidato).symlink_metadata().is_err() {
            nome_pasta = Some(candidato);
            break;
        }
    }
    let nome_pasta = nome_pasta.ok_or_else(|| {
        format!("{comando}: nenhuma pasta livre para {nome_pasta_base:?} sob {}.", pai.display())
    })?;
    let casca = Path::new(&dir_casca);
    let materiais_dir = palco.join("materials");
    let montagem = (|| -> Result<(), String> {
        std::fs::create_dir_all(&materiais_dir).map_err(|e| {
            format!("{comando}: criar palco {} falhou: {e}", palco.display())
        })?;
        for material in &materiais {
            let bytes = ler_material_conferido(casca, &sessao_id, material, comando)?;
            copiar_para_palco(&materiais_dir, material, &bytes, comando)?;
        }
        Ok(())
    })();
    if let Err(erro) = montagem {
        let _ = std::fs::remove_dir_all(&palco);
        return Err(erro);
    }
    Ok(PlanoPromocao {
        versao: 1,
        status: "prepared".to_string(),
        token,
        parent_dir: pai.to_string_lossy().into_owned(),
        folder_path: pai.join(&nome_pasta).to_string_lossy().into_owned(),
        folder_name: nome_pasta,
        staging_path: palco.to_string_lossy().into_owned(),
        materiais,
        at: String::new(),
        course_id: String::new(),
        course_name: String::new(),
    })
}

/// Renomeia o palco para a pasta nova e confere o resultado (o
/// `commitPromotion` fiel). Idempotente na recuperação: pasta já
/// renomeada sem palco volta conferida.
#[tauri::command]
pub fn casca_livre_promover_commit(
    _dir_casca: String,
    _sessao_id: String,
    plano: PlanoPromocao,
) -> Result<PlanoPromocao, String> {
    let comando = "casca_livre_promover_commit";
    let (palco, pasta) = conferir_alvos(&plano, comando)?;
    let palco_existe = palco.symlink_metadata().is_ok();
    let pasta_existe = pasta.symlink_metadata().is_ok();
    if palco_existe && pasta_existe {
        return Err(format!(
            "{comando}: palco {} e pasta {} coexistem; esperado só um deles.",
            palco.display(),
            pasta.display()
        ));
    }
    if palco_existe {
        verificar_conteudo(&palco, &plano.materiais, comando)?;
        crate::config::renomear_com_retry(&palco, &pasta).map_err(|e| {
            format!("{comando}: renomear {} para {} falhou: {e}", palco.display(), pasta.display())
        })?;
    }
    if !pasta_existe && !palco_existe {
        return Err(format!(
            "{comando}: nem palco {} nem pasta {} existem; esperado o palco preparado.",
            palco.display(),
            pasta.display()
        ));
    }
    verificar_conteudo(&pasta, &plano.materiais, comando)?;
    Ok(plano)
}

/// Remove palco e/ou pasta nova conferidos (o `rollbackPromotion` fiel):
/// qualquer conteúdo divergente recusa e os arquivos ficam.
#[tauri::command]
pub fn casca_livre_promover_desfazer(
    _dir_casca: String,
    _sessao_id: String,
    plano: PlanoPromocao,
) -> Result<bool, String> {
    let comando = "casca_livre_promover_desfazer";
    let (palco, pasta) = conferir_alvos(&plano, comando)?;
    if pasta.symlink_metadata().is_ok() {
        verificar_conteudo(&pasta, &plano.materiais, comando)?;
        std::fs::remove_dir_all(&pasta).map_err(|e| {
            format!("{comando}: apagar {} falhou: {e}", pasta.display())
        })?;
    }
    if palco.symlink_metadata().is_ok() {
        verificar_conteudo(&palco, &plano.materiais, comando)?;
        std::fs::remove_dir_all(&palco).map_err(|e| {
            format!("{comando}: apagar {} falhou: {e}", palco.display())
        })?;
    }
    Ok(true)
}

/// Copia um material livre para `<curso>/Materiais da Mesa/` com nome
/// candidato exclusivo e a cópia relida (o `addToCourse` fiel).
#[tauri::command]
pub fn casca_livre_material_copiar(
    dir_casca: String,
    sessao_id: String,
    nome_origem: String,
    dir_curso: String,
) -> Result<MaterialCopiado, String> {
    let comando = "casca_livre_material_copiar";
    if !nome_material_valido(&nome_origem) {
        return Err(format!(
            "{comando}: recebido nomeOrigem {nome_origem:?}; esperado nome de arquivo .pdf simples."
        ));
    }
    let casca = Path::new(&dir_casca);
    let origem = caminho_material(casca, &sessao_id, &nome_origem)?;
    let bytes = std::fs::read(&origem)
        .map_err(|e| format!("{comando}: ler {} falhou: {e}", origem.display()))?;
    if bytes.is_empty() || bytes.len() > MAX_MATERIAL_BYTES {
        return Err(format!(
            "{comando}: material {} tem {} bytes; esperado 1..={MAX_MATERIAL_BYTES}.",
            nome_origem,
            bytes.len()
        ));
    }
    if !bytes[..bytes.len().min(1024)].windows(5).any(|j| j == b"%PDF-") {
        return Err(format!(
            "{comando}: material {nome_origem:?} sem assinatura %PDF-; esperado um PDF."
        ));
    }
    let sha256 = crate::estudo::sha256_hex(&bytes)?;
    let dir = dir_materiais_do_curso(&dir_curso)?;
    let ponto = nome_origem.rfind('.').unwrap_or(nome_origem.len());
    let (stem, extensao) = nome_origem.split_at(ponto);
    for tentativa in 0..MAX_TENTATIVAS {
        let nome = if tentativa == 0 {
            format!("{stem}{extensao}")
        } else {
            format!("{stem}-{}{extensao}", tentativa + 1)
        };
        match publicar_pdf(&dir, &nome, &bytes, comando) {
            Ok(caminho) => {
                let relido = std::fs::read(&caminho)
                    .map_err(|e| format!("{comando}: reler {} falhou: {e}", caminho.display()))?;
                if crate::estudo::sha256_hex(&relido)? != sha256 {
                    let _ = std::fs::remove_file(&caminho);
                    return Err(format!(
                        "{comando}: cópia {nome} diverge da origem (sha256)."
                    ));
                }
                return Ok(MaterialCopiado {
                    name: nome.clone(),
                    path: caminho.to_string_lossy().into_owned(),
                    relativo: format!("Materiais da Mesa/{nome}"),
                    bytes: bytes.len(),
                    sha256,
                });
            }
            Err(erro) if erro.contains("já existe") => continue,
            Err(erro) => return Err(erro),
        }
    }
    Err(format!(
        "{comando}: sem nome livre para {nome_origem:?} em {} após {MAX_TENTATIVAS} tentativas.",
        dir.display()
    ))
}

#[cfg(test)]
mod testes {
    use super::*;

    fn dir_temporario(rotulo: &str) -> PathBuf {
        let dir = std::env::temp_dir().join(format!(
            "summa-promocao-{rotulo}-{}-{}",
            std::process::id(),
            std::time::SystemTime::now()
                .duration_since(std::time::UNIX_EPOCH)
                .map(|d| d.as_nanos())
                .unwrap_or(0)
        ));
        std::fs::create_dir_all(&dir).unwrap();
        dir
    }

    fn material(casca: &Path, sessao: &str, nome: &str, bytes: &[u8]) -> MaterialPlano {
        let caminho = caminho_material(casca, sessao, nome).unwrap();
        std::fs::create_dir_all(caminho.parent().unwrap()).unwrap();
        std::fs::write(&caminho, bytes).unwrap();
        MaterialPlano {
            name: nome.to_string(),
            path: caminho.to_string_lossy().into_owned(),
            bytes: bytes.len() as u64,
            sha256: crate::estudo::sha256_hex(bytes).unwrap(),
        }
    }

    fn preparar(casca: &Path, pai: &Path, materiais: Vec<MaterialPlano>) -> PlanoPromocao {
        casca_livre_promover_preparar(
            casca.to_string_lossy().into_owned(),
            "sessao-1".to_string(),
            pai.to_string_lossy().into_owned(),
            "Calculo".to_string(),
            "0123456789abcdef0123456789abcdef".to_string(),
            materiais,
        )
        .unwrap()
    }

    #[test]
    fn prepara_confere_commit_e_desfaz() {
        let casca = dir_temporario("ciclo");
        let pai = casca.join("pai");
        std::fs::create_dir_all(&pai).unwrap();
        let materiais = vec![
            material(&casca, "sessao-1", "Aula.pdf", b"%PDF-1.7 um"),
            material(&casca, "sessao-1", "Lista.pdf", b"%PDF-1.7 dois"),
        ];
        let plano = preparar(&casca, &pai, materiais);
        assert_eq!(plano.folder_name, "Calculo");
        assert!(Path::new(&plano.staging_path).is_dir());
        assert!(!Path::new(&plano.folder_path).exists());
        let cometido = casca_livre_promover_commit(
            casca.to_string_lossy().into_owned(),
            "sessao-1".to_string(),
            plano.clone(),
        )
        .unwrap();
        assert!(Path::new(&cometido.folder_path).join("materials/Aula.pdf").is_file());
        assert!(!Path::new(&plano.staging_path).exists());
        // Commit de novo (recuperação): pasta conferida, sem erro.
        casca_livre_promover_commit(
            casca.to_string_lossy().into_owned(),
            "sessao-1".to_string(),
            plano.clone(),
        )
        .unwrap();
        // Desfazer remove a pasta conferida.
        casca_livre_promover_desfazer(
            casca.to_string_lossy().into_owned(),
            "sessao-1".to_string(),
            plano,
        )
        .unwrap();
        assert!(!pai.join("Calculo").exists());
        std::fs::remove_dir_all(&casca).ok();
    }

    #[test]
    fn prepara_recusa_hash_divergente_e_limpa_o_palco() {
        let casca = dir_temporario("hash");
        let pai = casca.join("pai");
        std::fs::create_dir_all(&pai).unwrap();
        let mut material = material(&casca, "sessao-1", "Aula.pdf", b"%PDF-1.7 um");
        material.sha256 = "0".repeat(64);
        let erro = casca_livre_promover_preparar(
            casca.to_string_lossy().into_owned(),
            "sessao-1".to_string(),
            pai.to_string_lossy().into_owned(),
            "Calculo".to_string(),
            "0123456789abcdef0123456789abcdef".to_string(),
            vec![material],
        )
        .unwrap_err();
        assert!(erro.contains("diverge"), "{erro}");
        assert!(pai.read_dir().unwrap().next().is_none(), "palco limpo após a recusa");
        std::fs::remove_dir_all(&casca).ok();
    }

    #[test]
    fn pasta_nova_usa_o_proximo_candidato_e_copia_numera() {
        let casca = dir_temporario("candidato");
        let pai = casca.join("pai");
        std::fs::create_dir_all(pai.join("Calculo")).unwrap();
        material(&casca, "sessao-1", "Aula.pdf", b"%PDF-1.7 um");
        let plano = preparar(
            &casca,
            &pai,
            vec![MaterialPlano {
                name: "Aula.pdf".to_string(),
                path: String::new(),
                bytes: 11,
                sha256: crate::estudo::sha256_hex(b"%PDF-1.7 um").unwrap(),
            }],
        );
        assert_eq!(plano.folder_name, "Calculo-2");
        let curso = casca.join("curso");
        std::fs::create_dir_all(&curso).unwrap();
        let copia = casca_livre_material_copiar(
            casca.to_string_lossy().into_owned(),
            "sessao-1".to_string(),
            "Aula.pdf".to_string(),
            curso.to_string_lossy().into_owned(),
        )
        .unwrap();
        assert_eq!(copia.name, "Aula.pdf");
        assert_eq!(copia.relativo, "Materiais da Mesa/Aula.pdf");
        let copia2 = casca_livre_material_copiar(
            casca.to_string_lossy().into_owned(),
            "sessao-1".to_string(),
            "Aula.pdf".to_string(),
            curso.to_string_lossy().into_owned(),
        )
        .unwrap();
        assert_eq!(copia2.name, "Aula-2.pdf");
        std::fs::remove_dir_all(&casca).ok();
    }

    #[test]
    fn copia_material_tenta_ate_o_teto_fiel_de_500() {
        // Fiel: `MAX_ATTEMPTS = 500` (free-workspace-record.cjs:26) no laço da
        // cópia (free-workspace-materials.cjs:108). O porte desistia na 200ª
        // tentativa (R2-14): com 250 nomes ocupados a cópia publica no 251º;
        // com os 500 ocupados, recusa no teto fiel.
        let casca = dir_temporario("copia500");
        let curso = casca.join("curso");
        let dir_materiais = curso.join("Materiais da Mesa");
        std::fs::create_dir_all(&dir_materiais).unwrap();
        material(&casca, "sessao-1", "Aula.pdf", b"%PDF-1.7 conteudo");
        let copiar = |casca: &Path, curso: &Path| {
            casca_livre_material_copiar(
                casca.to_string_lossy().into_owned(),
                "sessao-1".to_string(),
                "Aula.pdf".to_string(),
                curso.to_string_lossy().into_owned(),
            )
        };
        let ocupar = |de: usize, ate: usize| {
            for tentativa in de..ate {
                let nome = if tentativa == 0 {
                    "Aula.pdf".to_string()
                } else {
                    format!("Aula-{}.pdf", tentativa + 1)
                };
                std::fs::write(dir_materiais.join(nome), b"ocupado").unwrap();
            }
        };
        ocupar(0, 250);
        let copia = copiar(&casca, &curso).unwrap();
        assert_eq!(copia.name, "Aula-251.pdf");
        ocupar(250, 500);
        let erro = copiar(&casca, &curso).unwrap_err();
        assert!(erro.contains("após 500 tentativas"), "{erro}");
        std::fs::remove_dir_all(&casca).ok();
    }
}
