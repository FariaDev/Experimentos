//! Palco e pasta da promoção Livre em disco: ler o alvo sem confundir erro com
//! ausência, a guarda do `commitPromotion` e a volta da pasta ao palco
//! (`desk/free-workspace-promotion.cjs` da 1.5.3).

use serde::Serialize;
use std::fs::Metadata;
use std::io::ErrorKind;
use std::path::Path;

use crate::promocao::{conferir_alvos, palco_guardado, PlanoPromocao};

/// O `lstatSync(caminho, {throwIfNoEntry: false})` do Node: só "não existe"
/// vira ausência. Tratar permissão negada como ausência apagaria o vínculo da
/// promoção com uma pasta que está lá.
pub(crate) fn lstat_ou_ausente(caminho: &Path) -> Result<Option<Metadata>, String> {
    match std::fs::symlink_metadata(caminho) {
        Ok(meta) => Ok(Some(meta)),
        Err(erro) if matches!(erro.kind(), ErrorKind::NotFound | ErrorKind::NotADirectory) => Ok(None),
        Err(erro) => Err(format!("ler {} falhou: {erro}", caminho.display())),
    }
}

/// O que há no caminho: `pasta` só para pasta comum, sem link.
#[derive(Debug, PartialEq, Serialize)]
pub struct AlvoPromocao {
    pub existe: bool,
    pub pasta: bool,
}

#[tauri::command]
pub fn casca_livre_promover_alvo(caminho: String) -> Result<AlvoPromocao, String> {
    let alvo = Path::new(&caminho);
    if !alvo.is_absolute() {
        return Err(format!("casca_livre_promover_alvo: recebido {caminho:?}; esperado caminho absoluto."));
    }
    let meta = lstat_ou_ausente(alvo)?;
    Ok(AlvoPromocao { existe: meta.is_some(), pasta: meta.is_some_and(|m| m.is_dir()) })
}

/// A guarda do `commitPromotion` antes de qualquer gravação
/// (`free-workspace-promotion.cjs:150-151`).
#[tauri::command]
pub fn casca_livre_promover_conferir(plano: PlanoPromocao) -> Result<(), String> {
    if !palco_guardado(&plano) {
        return Err("staging fora da pasta autorizada".to_string());
    }
    if Path::new(&plano.folder_path).parent() != Some(Path::new(&plano.parent_dir)) {
        return Err("caminho escapa da pasta autorizada".to_string());
    }
    Ok(())
}

/// Devolve a pasta já renomeada ao palco quando o recibo não grava
/// (`free-workspace-promotion.cjs:198-206`). Nunca escreve por cima.
#[tauri::command]
pub fn casca_livre_promover_devolver(plano: PlanoPromocao) -> Result<(), String> {
    let (palco, pasta) = conferir_alvos(&plano, "casca_livre_promover_devolver")?;
    if lstat_ou_ausente(&palco)?.is_some() {
        return Err(format!("{} já existe; esperado palco livre", palco.display()));
    }
    crate::config::renomear_com_retry(&pasta, &palco).map_err(|erro| erro.to_string())
}

#[cfg(test)]
mod testes {
    use super::*;

    fn plano_em(pai: &Path) -> PlanoPromocao {
        let token = "0123456789abcdef0123456789abcdef";
        serde_json::from_value(serde_json::json!({
            "status": "committing", "token": token, "parentDir": pai, "folderName": "Calculo",
            "folderPath": pai.join("Calculo"),
            "stagingPath": pai.join(format!(".mesa-free-staging-{token}")), "materials": [],
        }))
        .unwrap()
    }

    fn pai_canonico(dir: &tempfile::TempDir) -> std::path::PathBuf {
        crate::caminho::canonico(dir.path()).unwrap()
    }

    #[test]
    fn alvo_distingue_pasta_arquivo_e_ausencia() {
        let dir = tempfile::tempdir().unwrap();
        let arquivo = dir.path().join("a.txt");
        std::fs::write(&arquivo, b"x").unwrap();
        let ler = |c: &Path| casca_livre_promover_alvo(c.to_string_lossy().into_owned()).unwrap();
        assert_eq!(ler(dir.path()), AlvoPromocao { existe: true, pasta: true });
        assert_eq!(ler(&arquivo), AlvoPromocao { existe: true, pasta: false });
        assert_eq!(ler(&dir.path().join("nada")), AlvoPromocao { existe: false, pasta: false });
        assert!(casca_livre_promover_alvo("relativo".into()).unwrap_err().contains("absoluto"));
    }

    #[cfg(unix)]
    #[test]
    fn link_quebrado_existe_e_permissao_negada_e_erro() {
        use std::os::unix::fs::{symlink, PermissionsExt};
        let dir = tempfile::tempdir().unwrap();
        let link = dir.path().join("link");
        symlink(dir.path().join("sumiu"), &link).unwrap();
        let lido = casca_livre_promover_alvo(link.to_string_lossy().into_owned()).unwrap();
        assert_eq!(lido, AlvoPromocao { existe: true, pasta: false });
        let fechada = dir.path().join("fechada");
        std::fs::create_dir_all(fechada.join("Calculo")).unwrap();
        std::fs::set_permissions(&fechada, std::fs::Permissions::from_mode(0o000)).unwrap();
        let lido = casca_livre_promover_alvo(fechada.join("Calculo").to_string_lossy().into_owned());
        std::fs::set_permissions(&fechada, std::fs::Permissions::from_mode(0o755)).unwrap();
        assert!(lido.unwrap_err().contains("falhou"), "permissão negada não é ausência");
    }

    #[test]
    fn conferir_recusa_palco_e_pasta_fora_do_pai() {
        let dir = tempfile::tempdir().unwrap();
        let pai = pai_canonico(&dir);
        assert_eq!(casca_livre_promover_conferir(plano_em(&pai)), Ok(()));
        let mut palco_fora = plano_em(&pai);
        palco_fora.staging_path = pai.join("outra").join(".mesa-free-staging-x").to_string_lossy().into_owned();
        assert_eq!(casca_livre_promover_conferir(palco_fora), Err("staging fora da pasta autorizada".into()));
        let mut pasta_fora = plano_em(&pai);
        pasta_fora.folder_path = pai.join("..").join("Calculo").to_string_lossy().into_owned();
        assert_eq!(casca_livre_promover_conferir(pasta_fora), Err("caminho escapa da pasta autorizada".into()));
    }

    #[test]
    fn devolver_renomeia_a_pasta_e_nunca_escreve_por_cima() {
        let dir = tempfile::tempdir().unwrap();
        let pai = pai_canonico(&dir);
        let plano = plano_em(&pai);
        std::fs::create_dir_all(&plano.folder_path).unwrap();
        std::fs::write(Path::new(&plano.folder_path).join("a.pdf"), b"pdf").unwrap();
        casca_livre_promover_devolver(plano.clone()).unwrap();
        assert!(Path::new(&plano.staging_path).join("a.pdf").is_file());
        assert!(!Path::new(&plano.folder_path).exists());
        std::fs::create_dir_all(&plano.folder_path).unwrap();
        assert!(casca_livre_promover_devolver(plano.clone()).unwrap_err().contains("já existe"));
        assert!(Path::new(&plano.staging_path).join("a.pdf").is_file());
    }
}
