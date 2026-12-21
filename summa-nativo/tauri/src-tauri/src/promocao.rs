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

use crate::promocao_alvos::lstat_ou_ausente;

use crate::livre::{
    caminho_material, dir_materiais_do_curso, nome_material_valido, pasta_do_curso_pelo_id,
    publicar_pdf, sessao_id_valido, MAX_MATERIAL_BYTES,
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

/// Rótulo de arquivo protegido pelo diário: só `desk` (estado.json) e
/// `config` (config.json), derivados do diretório do host. Não carrega caminho.
#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct RotuloDiario {
    pub rotulo: String,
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
pub(crate) fn conferir_alvos(plano: &PlanoPromocao, comando: &str) -> Result<(PathBuf, PathBuf), String> {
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

/// Compara o pai lexicalmente e, se preciso, pelos caminhos canônicos.
fn mesmo_pai(pai_do_alvo: &Path, parent_dir: &Path) -> bool {
    if pai_do_alvo == parent_dir {
        return true;
    }
    if !pai_do_alvo.is_absolute() || !parent_dir.is_absolute() {
        return false;
    }
    match (
        crate::caminho::canonico(pai_do_alvo),
        crate::caminho::canonico(parent_dir),
    ) {
        (Ok(a), Ok(b)) => a == b,
        _ => false,
    }
}

/// Confere a pasta de destino do plano (filha direta com o nome do plano).
fn conferir_pasta_do_plano(plano: &PlanoPromocao) -> Result<PathBuf, String> {
    let pasta = Path::new(&plano.folder_path);
    let pai = Path::new(&plano.parent_dir);
    let nome = pasta.file_name().and_then(|n| n.to_str()).unwrap_or("");
    let pai_ok = pasta.parent().is_some_and(|p| mesmo_pai(p, pai));
    let nome_ok = !plano.folder_name.is_empty() && nome == plano.folder_name;
    if !pai_ok || !nome_ok {
        return Err("pasta de destino fora da pasta autorizada; nada foi apagado".to_string());
    }
    Ok(pasta.to_path_buf())
}

/// O `verifyPromotedFolder` fiel (`free-workspace-promotion.cjs:216-232`):
/// a pasta promovida só pode ter `materials/` com exatamente os arquivos do
/// plano e os mesmos sha256; qualquer divergência recusa sem apagar nada.
fn verificar_pasta_promovida(pasta: &Path, materiais: &[MaterialPlano]) -> Result<(), String> {
    let meta = std::fs::symlink_metadata(pasta).ok();
    if !meta
        .as_ref()
        .is_some_and(|m| m.is_dir() && !m.file_type().is_symlink())
    {
        return Err("pasta promovida não confere; nada foi apagado".to_string());
    }
    let mut entradas: Vec<String> = Vec::new();
    for entrada in std::fs::read_dir(pasta)
        .map_err(|_| "a pasta de destino tem conteúdo inesperado; nada foi apagado".to_string())?
    {
        let entrada = entrada
            .map_err(|_| "a pasta de destino tem conteúdo inesperado; nada foi apagado".to_string())?;
        entradas.push(entrada.file_name().to_string_lossy().into_owned());
    }
    entradas.sort();
    if entradas.len() != 1 || entradas[0] != "materials" {
        return Err("a pasta de destino tem conteúdo inesperado; nada foi apagado".to_string());
    }
    let materiais_dir = pasta.join("materials");
    let mut nomes: Vec<String> = Vec::new();
    for entrada in std::fs::read_dir(&materiais_dir)
        .map_err(|_| "a pasta de destino tem conteúdo inesperado; nada foi apagado".to_string())?
    {
        let entrada = entrada
            .map_err(|_| "a pasta de destino tem conteúdo inesperado; nada foi apagado".to_string())?;
        nomes.push(entrada.file_name().to_string_lossy().into_owned());
    }
    nomes.sort();
    let mut esperados: Vec<String> = materiais.iter().map(|m| m.name.clone()).collect();
    esperados.sort();
    if nomes != esperados {
        return Err("a pasta de destino tem arquivos inesperados; nada foi apagado".to_string());
    }
    for material in materiais {
        let arquivo = materiais_dir.join(&material.name);
        let meta_arquivo = std::fs::symlink_metadata(&arquivo).ok();
        if !meta_arquivo
            .as_ref()
            .is_some_and(|m| m.is_file() && !m.file_type().is_symlink())
        {
            return Err("arquivo promovido não confere; nada foi apagado".to_string());
        }
        let sha = crate::estudo::sha256_hex(&std::fs::read(&arquivo).map_err(|_| {
            "arquivo promovido não confere; nada foi apagado".to_string()
        })?)?;
        if sha != material.sha256.to_ascii_lowercase() {
            return Err("arquivo promovido mudou; nada foi apagado".to_string());
        }
    }
    Ok(())
}

/// O `isGuardedStaging` fiel: palco filho direto do pai, com o prefixo de staging.
pub(crate) fn palco_guardado(plano: &PlanoPromocao) -> bool {
    let palco = Path::new(&plano.staging_path);
    let nome = palco.file_name().and_then(|n| n.to_str()).unwrap_or("");
    palco.parent().is_some_and(|pai| mesmo_pai(pai, Path::new(&plano.parent_dir)))
        && nome.len() > PREFIXO_PALCO.len()
        && nome.starts_with(PREFIXO_PALCO)
}

/// O `removeStagingGuarded` fiel (`free-workspace-promotion.cjs:39-53`): só
/// remove palco guardado; link sai sem tocar no destino dele.
fn remover_palco_guardado(plano: &PlanoPromocao) -> Result<(), String> {
    if !palco_guardado(plano) {
        return Err("staging fora da pasta autorizada; nada foi apagado".to_string());
    }
    let palco = Path::new(&plano.staging_path);
    let Some(meta) = lstat_ou_ausente(palco)? else {
        return Ok(());
    };
    let removido = if meta.file_type().is_symlink() {
        std::fs::remove_file(palco)
    } else if meta.is_dir() {
        std::fs::remove_dir_all(palco)
    } else {
        return Err("staging não é pasta; nada foi apagado".to_string());
    };
    removido.map_err(|erro| format!("apagar {} falhou: {erro}", palco.display()))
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
/// renomeada sem palco volta conferida. O rename vem antes da conferência
/// do conteúdo, como na 1.5.3 (`free-workspace-promotion.cjs:178-198`).
#[tauri::command]
pub fn casca_livre_promover_commit(
    _dir_casca: String,
    _sessao_id: String,
    plano: PlanoPromocao,
) -> Result<PlanoPromocao, String> {
    let comando = "casca_livre_promover_commit";
    let (palco, pasta) = conferir_alvos(&plano, comando)?;
    let palco_existe = lstat_ou_ausente(&palco)?.is_some();
    let pasta_existe = lstat_ou_ausente(&pasta)?.is_some();
    if palco_existe && pasta_existe {
        return Err(
            "staging e pasta de destino existem ao mesmo tempo; resolva antes de confirmar"
                .to_string(),
        );
    }
    if !palco_existe && !pasta_existe {
        return Err(if plano.status == "prepared" {
            "staging da promoção sumiu; desfaça e prepare de novo".to_string()
        } else {
            "transação de promoção sem staging nem destino; desfaça e prepare de novo".to_string()
        });
    }
    if palco_existe {
        let meta = std::fs::symlink_metadata(&palco)
            .map_err(|erro| format!("conferir palco falhou: {erro}"))?;
        if !meta.is_dir() || meta.file_type().is_symlink() {
            return Err("staging da promoção sumiu; desfaça e prepare de novo".to_string());
        }
        crate::config::renomear_com_retry(&palco, &pasta).map_err(|erro| {
            format!("não foi possível publicar a pasta da matéria: {erro}")
        })?;
    }
    verificar_pasta_promovida(&pasta, &plano.materiais)?;
    Ok(plano)
}

/// Remove palco e/ou pasta nova conferidos (o `rollbackPromotion` fiel,
/// `free-workspace-promotion.cjs:233-250`): em `prepared` só o staging é
/// removido (a pasta de destino nunca é apagada); em `promoted`/`committing`
/// a pasta verificada sai antes e o staging guardado depois.
#[tauri::command]
pub fn casca_livre_promover_desfazer(
    _dir_casca: String,
    _sessao_id: String,
    plano: PlanoPromocao,
) -> Result<bool, String> {
    if plano.status == "promoted" || plano.status == "committing" {
        if !plano.folder_path.is_empty() {
            let pasta = Path::new(&plano.folder_path);
            if lstat_ou_ausente(pasta)?.is_some() {
                let conferida = conferir_pasta_do_plano(&plano)?;
                verificar_pasta_promovida(&conferida, &plano.materiais)?;
                std::fs::remove_dir_all(&conferida).map_err(|erro| {
                    format!("apagar {} falhou: {erro}", conferida.display())
                })?;
            }
        }
        if !plano.staging_path.is_empty() {
            remover_palco_guardado(&plano)?;
        }
        return Ok(true);
    }
    remover_palco_guardado(&plano)?;
    Ok(true)
}

/// Copia um material livre para `<curso>/Materiais da Mesa/` com nome
/// candidato exclusivo e a cópia relida (o `addToCourse` fiel).
pub(crate) fn copiar_material_livre_em(
    dir_host: &Path,
    sessao_id: &str,
    nome_origem: &str,
    curso_id: &str,
) -> Result<MaterialCopiado, String> {
    let comando = "casca_livre_material_copiar";
    if !nome_material_valido(nome_origem) {
        return Err(format!(
            "{comando}: recebido nomeOrigem {nome_origem:?}; esperado nome de arquivo .pdf simples."
        ));
    }
    let origem = caminho_material(dir_host, sessao_id, nome_origem)?;
    let dir_curso = pasta_do_curso_pelo_id(dir_host, curso_id)
        .ok_or_else(|| "\u{E000}err.free.targetNotFound".to_string())?;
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

/// Copia um material da sessão Livre para a matéria resolvida pelo `curso_id`
/// na config/descoberta do host; `dirCasca`/`dirCurso` do renderer não existem.
#[tauri::command]
pub fn casca_livre_material_copiar(
    estado: tauri::State<'_, crate::EstadoConfig>,
    webview: tauri::Webview,
    sessao_id: String,
    nome_origem: String,
    curso_id: String,
) -> Result<MaterialCopiado, String> {
    let comando = "casca_livre_material_copiar";
    crate::remetente::garantir_remetente(&webview, comando)?;
    let dir_host = crate::casca_dir_do_estado(&estado, comando)?;
    copiar_material_livre_em(Path::new(&dir_host), &sessao_id, &nome_origem, &curso_id)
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
        crate::caminho::canonico(&dir).unwrap()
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

    fn escrever_config(casca: &Path, valor: serde_json::Value) {
        std::fs::write(casca.join("config.json"), valor.to_string()).unwrap();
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
        // Desfazer a promoção confirmada (recibo promoted, sem staging) remove a pasta conferida.
        let mut promovido = plano;
        promovido.status = "promoted".to_string();
        promovido.staging_path = String::new();
        casca_livre_promover_desfazer(
            casca.to_string_lossy().into_owned(),
            "sessao-1".to_string(),
            promovido,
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
        escrever_config(
            &casca,
            serde_json::json!({
                "courses": [{"id": "curso-teste", "name": "Curso teste", "path": curso.to_string_lossy()}]
            }),
        );
        let copia = copiar_material_livre_em(&casca, "sessao-1", "Aula.pdf", "curso-teste").unwrap();
        assert_eq!(copia.name, "Aula.pdf");
        assert_eq!(copia.relativo, "Materiais da Mesa/Aula.pdf");
        assert!(Path::new(&copia.path).starts_with(&curso), "{}", copia.path);
        let copia2 = copiar_material_livre_em(&casca, "sessao-1", "Aula.pdf", "curso-teste").unwrap();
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
        escrever_config(
            &casca,
            serde_json::json!({
                "courses": [{"id": "curso", "name": "Curso", "path": curso.to_string_lossy()}]
            }),
        );
        let copiar = |casca: &Path| copiar_material_livre_em(casca, "sessao-1", "Aula.pdf", "curso");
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
        let copia = copiar(&casca).unwrap();
        assert_eq!(copia.name, "Aula-251.pdf");
        ocupar(250, 500);
        let erro = copiar(&casca).unwrap_err();
        assert!(erro.contains("após 500 tentativas"), "{erro}");
        std::fs::remove_dir_all(&casca).ok();
    }

    #[test]
    fn copia_para_curso_do_config_e_para_curso_descoberto_no_cofre() {
        let casca = dir_temporario("copia-cursos");
        let configurado = casca.join("cursos").join("Calc");
        std::fs::create_dir_all(&configurado).unwrap();
        let vault = casca.join("vault");
        let descoberto = vault.join("Courses").join("Geometria");
        std::fs::create_dir_all(&descoberto).unwrap();
        std::fs::write(descoberto.join("_state.md"), "x").unwrap();
        material(&casca, "sessao-1", "Aula.pdf", b"%PDF-1.7 um");
        escrever_config(
            &casca,
            serde_json::json!({
                "vaultPath": vault.to_string_lossy(),
                "courses": [{"id": "calc", "name": "Cálculo", "path": configurado.to_string_lossy()}]
            }),
        );
        let a = copiar_material_livre_em(&casca, "sessao-1", "Aula.pdf", "calc").unwrap();
        assert!(Path::new(&a.path).is_file());
        assert!(Path::new(&a.path).starts_with(&configurado));
        let b = copiar_material_livre_em(&casca, "sessao-1", "Aula.pdf", "Geometria").unwrap();
        assert!(Path::new(&b.path).is_file());
        assert!(Path::new(&b.path).starts_with(&descoberto));
        assert_eq!(
            std::fs::read(&b.path).unwrap(),
            std::fs::read(caminho_material(&casca, "sessao-1", "Aula.pdf").unwrap()).unwrap()
        );
        std::fs::remove_dir_all(&casca).ok();
    }

    #[test]
    fn copia_recusa_curso_desconhecido_oculto_mesa_free_e_vazio_sem_tocar_disco() {
        let casca = dir_temporario("copia-neg");
        let configurado = casca.join("cursos").join("Calc");
        std::fs::create_dir_all(&configurado).unwrap();
        let vault = casca.join("vault");
        let oculto = vault.join("Courses").join("Oculta");
        std::fs::create_dir_all(&oculto).unwrap();
        std::fs::write(oculto.join("_state.md"), "x").unwrap();
        let livre_cfg = casca.join("mesa-free-na-config");
        std::fs::create_dir_all(&livre_cfg).unwrap();
        material(&casca, "sessao-1", "Aula.pdf", b"%PDF-1.7 um");
        escrever_config(
            &casca,
            serde_json::json!({
                "vaultPath": vault.to_string_lossy(),
                "courses": [
                    {"id": "calc", "name": "Cálculo", "path": configurado.to_string_lossy()},
                    {"id": "mesa-free", "name": "Livre", "path": livre_cfg.to_string_lossy()}
                ],
                "hiddenCourses": [{"id": "Oculta", "path": ""}]
            }),
        );
        for id in ["", "   ", "mesa-free", "Oculta", "desconhecido", "../calc"] {
            let erro = copiar_material_livre_em(&casca, "sessao-1", "Aula.pdf", id).unwrap_err();
            assert!(erro.contains("err.free.targetNotFound"), "id {id:?}: {erro}");
        }
        assert!(!configurado.join("Materiais da Mesa").exists(), "curso válido não foi tocado");
        assert!(!livre_cfg.join("Materiais da Mesa").exists(), "mesa-free não pode criar pasta");
        assert!(!oculto.join("Materiais da Mesa").exists(), "oculta não pode criar pasta");
        std::fs::remove_file(casca.join("config.json")).unwrap();
        let erro = copiar_material_livre_em(&casca, "sessao-1", "Aula.pdf", "calc").unwrap_err();
        assert!(erro.contains("err.free.targetNotFound"), "sem config: {erro}");
        std::fs::remove_dir_all(&casca).ok();
    }

    #[test]
    fn copia_recusa_sessao_nome_origem_e_material_fora_do_molde_sem_tocar_disco() {
        let casca = dir_temporario("copia-molde");
        let curso = casca.join("curso");
        std::fs::create_dir_all(&curso).unwrap();
        material(&casca, "sessao-1", "Aula.pdf", b"%PDF-1.7 um");
        escrever_config(
            &casca,
            serde_json::json!({
                "courses": [{"id": "calc", "name": "Cálculo", "path": curso.to_string_lossy()}]
            }),
        );
        for sessao in ["../fora", "a/b", "..", ""] {
            let erro = copiar_material_livre_em(&casca, sessao, "Aula.pdf", "calc").unwrap_err();
            assert!(erro.contains("sessaoId"), "sessao {sessao:?}: {erro}");
        }
        for nome in ["../Aula.pdf", "pasta/Aula.pdf", "Aula.txt", ".pdf"] {
            let erro = copiar_material_livre_em(&casca, "sessao-1", nome, "calc").unwrap_err();
            assert!(erro.contains("nome"), "nome {nome:?}: {erro}");
        }
        let origem = caminho_material(&casca, "sessao-1", "Aula.pdf").unwrap();
        std::fs::write(&origem, b"nao e pdf").unwrap();
        let erro = copiar_material_livre_em(&casca, "sessao-1", "Aula.pdf", "calc").unwrap_err();
        assert!(erro.contains("%PDF-"), "{erro}");
        std::fs::write(&origem, b"").unwrap();
        let erro = copiar_material_livre_em(&casca, "sessao-1", "Aula.pdf", "calc").unwrap_err();
        assert!(erro.contains("1..="), "{erro}");
        assert!(!curso.join("Materiais da Mesa").exists(), "recusa não cria pasta no curso");
        std::fs::remove_dir_all(&casca).ok();
    }
    #[test]
    fn desfazer_preparada_remove_so_o_palco_e_preserva_a_pasta() {
        let casca = dir_temporario("desfazer-prep");
        let pai = casca.join("pai");
        std::fs::create_dir_all(&pai).unwrap();
        let plano = preparar(
            &casca,
            &pai,
            vec![material(&casca, "sessao-1", "Aula.pdf", b"%PDF-1.7 um")],
        );
        let pasta = Path::new(&plano.folder_path).to_path_buf();
        std::fs::create_dir_all(pasta.join("materials")).unwrap();
        std::fs::write(pasta.join("materials").join("Aula.pdf"), b"%PDF-1.7 um").unwrap();
        casca_livre_promover_desfazer(
            casca.to_string_lossy().into_owned(),
            "sessao-1".to_string(),
            plano.clone(),
        )
        .unwrap();
        assert!(!Path::new(&plano.staging_path).exists(), "staging preparado sai");
        assert!(pasta.exists(), "rollback de prepared não apaga a pasta de destino");
        assert!(pasta.join("materials").join("Aula.pdf").is_file());
        std::fs::remove_dir_all(&casca).ok();
    }

    #[cfg(unix)]
    #[test]
    fn desfazer_com_permissao_negada_recusa_em_vez_de_dar_por_ausente() {
        use std::os::unix::fs::PermissionsExt;
        let casca = dir_temporario("desfazer-permissao");
        let pai = casca.join("pai");
        std::fs::create_dir_all(&pai).unwrap();
        let mut plano = preparar(&casca, &pai, vec![material(&casca, "sessao-1", "Aula.pdf", b"%PDF-1.7 um")]);
        plano.status = "committing".to_string();
        std::fs::rename(&plano.staging_path, &plano.folder_path).unwrap();
        std::fs::set_permissions(&pai, std::fs::Permissions::from_mode(0o000)).unwrap();
        let desfeito = casca_livre_promover_desfazer(String::new(), String::new(), plano.clone());
        std::fs::set_permissions(&pai, std::fs::Permissions::from_mode(0o755)).unwrap();
        assert!(desfeito.unwrap_err().contains("falhou"));
        assert!(Path::new(&plano.folder_path).join("materials").join("Aula.pdf").is_file());
        std::fs::remove_dir_all(&casca).ok();
    }

    #[test]
    fn desfazer_promovida_com_staging_vazio_remove_pasta_valida() {
        let casca = dir_temporario("desfazer-promovida");
        let pai = casca.join("pai");
        std::fs::create_dir_all(&pai).unwrap();
        let plano = preparar(
            &casca,
            &pai,
            vec![material(&casca, "sessao-1", "Aula.pdf", b"%PDF-1.7 um")],
        );
        casca_livre_promover_commit(
            casca.to_string_lossy().into_owned(),
            "sessao-1".to_string(),
            plano.clone(),
        )
        .unwrap();
        let mut promovido = plano.clone();
        promovido.status = "promoted".to_string();
        promovido.staging_path = String::new();
        casca_livre_promover_desfazer(
            casca.to_string_lossy().into_owned(),
            "sessao-1".to_string(),
            promovido,
        )
        .unwrap();
        assert!(!Path::new(&plano.folder_path).exists());
        std::fs::remove_dir_all(&casca).ok();
    }

    #[test]
    fn desfazer_committing_preserva_pasta_com_conteudo_estranho() {
        let casca = dir_temporario("desfazer-estranho");
        let pai = casca.join("pai");
        std::fs::create_dir_all(&pai).unwrap();
        let plano = preparar(
            &casca,
            &pai,
            vec![material(&casca, "sessao-1", "Aula.pdf", b"%PDF-1.7 um")],
        );
        casca_livre_promover_commit(
            casca.to_string_lossy().into_owned(),
            "sessao-1".to_string(),
            plano.clone(),
        )
        .unwrap();
        let pasta = Path::new(&plano.folder_path).to_path_buf();
        std::fs::write(pasta.join("nao-e-nosso.txt"), b"conteudo do aluno").unwrap();
        let mut committing = plano.clone();
        committing.status = "committing".to_string();
        let erro = casca_livre_promover_desfazer(
            casca.to_string_lossy().into_owned(),
            "sessao-1".to_string(),
            committing,
        )
        .unwrap_err();
        assert_eq!(erro, "a pasta de destino tem conteúdo inesperado; nada foi apagado");
        assert!(pasta.exists());
        assert!(pasta.join("nao-e-nosso.txt").is_file());
        assert!(pasta.join("materials").join("Aula.pdf").is_file());
        std::fs::remove_dir_all(&casca).ok();
    }

    #[test]
    fn commit_recusa_palco_e_pasta_coexistentes_com_mensagem_fiel() {
        let casca = dir_temporario("commit-coexistem");
        let pai = casca.join("pai");
        std::fs::create_dir_all(&pai).unwrap();
        let plano = preparar(
            &casca,
            &pai,
            vec![material(&casca, "sessao-1", "Aula.pdf", b"%PDF-1.7 um")],
        );
        std::fs::create_dir_all(&plano.folder_path).unwrap();
        let erro = casca_livre_promover_commit(
            casca.to_string_lossy().into_owned(),
            "sessao-1".to_string(),
            plano.clone(),
        )
        .unwrap_err();
        assert_eq!(erro, "staging e pasta de destino existem ao mesmo tempo; resolva antes de confirmar");
        assert!(Path::new(&plano.staging_path).is_dir());
        assert!(Path::new(&plano.folder_path).is_dir());
        std::fs::remove_dir_all(&casca).ok();
    }

    #[test]
    fn commit_move_palco_com_conteudo_estranho_e_recusa_pela_pasta() {
        let casca = dir_temporario("commit-estranho");
        let pai = casca.join("pai");
        std::fs::create_dir_all(&pai).unwrap();
        let plano = preparar(
            &casca,
            &pai,
            vec![material(&casca, "sessao-1", "Aula.pdf", b"%PDF-1.7 um")],
        );
        std::fs::write(Path::new(&plano.staging_path).join("extra.txt"), b"estranho").unwrap();
        let erro = casca_livre_promover_commit(
            casca.to_string_lossy().into_owned(),
            "sessao-1".to_string(),
            plano.clone(),
        )
        .unwrap_err();
        assert_eq!(erro, "a pasta de destino tem conteúdo inesperado; nada foi apagado");
        assert!(!Path::new(&plano.staging_path).exists(), "o palco foi renomeado antes de conferir");
        assert!(Path::new(&plano.folder_path).join("extra.txt").is_file(), "nada é apagado");
        std::fs::remove_dir_all(&casca).ok();
    }

}
