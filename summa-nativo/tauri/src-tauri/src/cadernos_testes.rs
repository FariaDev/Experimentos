use super::*;
#[cfg(unix)]
use std::os::unix::fs::symlink;

fn hash(texto: &str) -> String {
    crate::zipmin::sha256_hex(texto.as_bytes())
}

fn preparar_runtime(runtime: &Path) {
    fs::create_dir_all(runtime.join("notebook-ink")).unwrap();
    fs::write(runtime.join("notebook-ink/index.json"), "{\"version\":2}\n").unwrap();
    fs::write(runtime.join("ink-convert-bridge.json"), "{\"port\":1}\n").unwrap();
    fs::create_dir_all(runtime.join("opencode-workspaces/notebook-ink")).unwrap();
    fs::write(runtime.join("opencode-workspaces/notebook-ink/sessao.jsonl"), "{}\n").unwrap();
    fs::create_dir_all(runtime.join("notebook-ink-outra")).unwrap();
    fs::write(runtime.join("notebook-ink-outra/index.json"), "vizinho\n").unwrap();
    fs::create_dir_all(runtime.join("opencode-workspaces/outra")).unwrap();
    fs::write(runtime.join("opencode-workspaces/outra/keep.txt"), "vizinho\n").unwrap();
    fs::write(runtime.join("materia.xopp"), "xopp\n").unwrap();
    fs::write(runtime.join("material.pdf"), "pdf\n").unwrap();
}

fn escrever_plugin(dir: &Path, mutar: Option<&str>, extra: Option<&str>, manifesto: Option<&str>) {
    fs::create_dir_all(dir).unwrap();
    let arquivos = [("plugin.ini", "enabled=true\n"), ("main.lua", "-- mesa\n")];
    for (nome, texto) in arquivos {
        fs::write(dir.join(nome), texto).unwrap();
    }
    if let Some(nome) = mutar {
        fs::write(dir.join(nome), "alterado depois do manifesto\n").unwrap();
    }
    if let Some(nome) = extra {
        fs::write(dir.join(nome), "-- arquivo extra\n").unwrap();
    }
    let conteudo = match manifesto {
        Some("invalid") => "{isto não é json".to_string(),
        Some(_) => serde_json::json!({
            "version": "1.1.0",
            "files": {
                "plugin.ini": hash("enabled=true\n"),
                "main.lua": hash("-- mesa\n"),
            },
        }).to_string(),
        None => return,
    };
    fs::write(dir.join(MANIFEST_NAME), conteudo).unwrap();
}

fn plugins_em(home: &Path) -> PathBuf {
    home.join(".config/xournalpp/plugins")
}

#[test]
fn apaga_indice_ponte_e_workspace_e_grava_marcador() {
    let tmp = tempfile::tempdir().unwrap();
    let runtime = tmp.path().join("runtime");
    let plugins = plugins_em(tmp.path());
    preparar_runtime(&runtime);
    escrever_plugin(&plugins.join(PLUGIN_NAME), None, None, Some("ok"));
    let mut logs = Vec::new();
    let resultado = limpar_sobras_cadernos(&runtime, &[plugins.clone()], &mut |linha| logs.push(linha.to_string()));
    assert!(resultado.ran);
    let mut removed = resultado.removed.clone();
    removed.sort();
    assert_eq!(removed, vec![
        "MesaPagina em plugins", "ink-convert-bridge.json", "notebook-ink", "opencode-workspaces/notebook-ink",
    ]);
    assert!(!runtime.join("notebook-ink").exists());
    assert!(!runtime.join("ink-convert-bridge.json").exists());
    assert!(!runtime.join("opencode-workspaces/notebook-ink").exists());
    assert!(!plugins.join(PLUGIN_NAME).exists());
    assert!(runtime.join("opencode-workspaces/outra").exists());
    assert!(runtime.join("materia.xopp").exists());
    assert!(runtime.join("material.pdf").exists());
    assert!(runtime.join("notebook-ink-outra/index.json").exists());
    assert!(runtime.join(MARKER_NAME).exists());
    assert!(logs.iter().any(|l| l.contains("notebook-ink") && l.contains("apagado")));
    assert!(logs.iter().any(|l| l.contains("MesaPagina em plugins") && l.contains("apagado")));
    assert!(logs.iter().all(|l| !l.contains(tmp.path().to_str().unwrap())));
}

#[test]
fn marcador_impede_segunda_execucao() {
    let tmp = tempfile::tempdir().unwrap();
    let runtime = tmp.path().join("runtime");
    preparar_runtime(&runtime);
    let primeiro = limpar_sobras_cadernos(&runtime, &[], &mut |_| {});
    assert!(primeiro.ran);
    fs::create_dir_all(runtime.join("notebook-ink")).unwrap();
    fs::write(runtime.join("notebook-ink/index.json"), "de novo\n").unwrap();
    let segundo = limpar_sobras_cadernos(&runtime, &[], &mut |_| {});
    assert_eq!(segundo, ResultadoLimpeza { ran: false, removed: vec![], kept: vec![] });
    assert_eq!(fs::read_to_string(runtime.join("notebook-ink/index.json")).unwrap(), "de novo\n");
}

#[test]
fn plugin_modificado_extra_sem_manifesto_ou_invalido_fica() {
    let tmp = tempfile::tempdir().unwrap();
    let runtime = tmp.path().join("runtime");
    let plugins = plugins_em(tmp.path());
    let modificado = plugins.join("A");
    escrever_plugin(&modificado.join(PLUGIN_NAME), Some("main.lua"), None, Some("ok"));
    let extra = plugins.join("B");
    escrever_plugin(&extra.join(PLUGIN_NAME), None, Some("extra.lua"), Some("ok"));
    let sem_manifesto = plugins.join("C");
    escrever_plugin(&sem_manifesto.join(PLUGIN_NAME), None, None, None);
    let invalido = plugins.join("D");
    escrever_plugin(&invalido.join(PLUGIN_NAME), None, None, Some("invalid"));
    let resultado = limpar_sobras_cadernos(
        &runtime,
        &[modificado.clone(), extra.clone(), sem_manifesto.clone(), invalido.clone()],
        &mut |_| {},
    );
    assert!(resultado.removed.is_empty());
    assert_eq!(resultado.kept.len(), 4);
    assert_eq!(fs::read_to_string(modificado.join(PLUGIN_NAME).join("main.lua")).unwrap(), "alterado depois do manifesto\n");
    assert!(extra.join(PLUGIN_NAME).join("extra.lua").exists());
    assert!(sem_manifesto.join(PLUGIN_NAME).join("main.lua").exists());
    assert!(invalido.join(PLUGIN_NAME).join("main.lua").exists());
}

#[cfg(unix)]
#[test]
fn plugin_que_e_symlink_fica_e_o_alvo_fica_intacto() {
    let tmp = tempfile::tempdir().unwrap();
    let runtime = tmp.path().join("runtime");
    let plugins = plugins_em(tmp.path());
    let real = tmp.path().join("plugin-real");
    escrever_plugin(&real, None, None, Some("ok"));
    let link_dir = plugins.join("E");
    fs::create_dir_all(&link_dir).unwrap();
    symlink(&real, link_dir.join(PLUGIN_NAME)).unwrap();
    let resultado = limpar_sobras_cadernos(&runtime, &[link_dir.clone()], &mut |_| {});
    assert!(resultado.removed.is_empty());
    assert_eq!(resultado.kept.len(), 1);
    assert!(fs::symlink_metadata(link_dir.join(PLUGIN_NAME)).unwrap().file_type().is_symlink());
    assert!(real.join("main.lua").exists());
}

#[test]
fn apaga_area_temporaria_e_nao_segue_symlink_nela() {
    let tmp = tempfile::tempdir().unwrap();
    let runtime = tmp.path().join("runtime");
    let plugins = plugins_em(tmp.path());
    let staging = plugins.parent().unwrap().join(STAGING_AREA_NAME);
    fs::create_dir_all(staging.join("reserva-1")).unwrap();
    fs::write(staging.join("reserva-1/main.lua"), "-- mesa\n").unwrap();
    fs::write(plugins.parent().unwrap().join("settings.xml"), "do usuário\n").unwrap();
    let resultado = limpar_sobras_cadernos(&runtime, &[plugins.clone()], &mut |_| {});
    assert!(resultado.removed.iter().any(|r| r.contains(STAGING_AREA_NAME)));
    assert!(!staging.exists());
    assert!(plugins.parent().unwrap().join("settings.xml").exists());

    #[cfg(unix)]
    {
        let outro = tempfile::tempdir().unwrap();
        let runtime2 = outro.path().join("runtime");
        let plugins2 = plugins_em(outro.path());
        let alvo = outro.path().join("alvo");
        fs::create_dir_all(&alvo).unwrap();
        fs::write(alvo.join("keep.txt"), "alheio\n").unwrap();
        fs::create_dir_all(plugins2.parent().unwrap()).unwrap();
        symlink(&alvo, plugins2.parent().unwrap().join(STAGING_AREA_NAME)).unwrap();
        let resultado2 = limpar_sobras_cadernos(&runtime2, &[plugins2], &mut |_| {});
        assert!(resultado2.kept.iter().any(|k| k.contains(STAGING_AREA_NAME)));
        assert_eq!(fs::read_to_string(alvo.join("keep.txt")).unwrap(), "alheio\n");
    }
}

#[cfg(unix)]
#[test]
fn symlink_no_caminho_da_sobra_e_mantido_sem_tocar_no_alvo() {
    let tmp = tempfile::tempdir().unwrap();
    let runtime = tmp.path().join("runtime");
    let fora = tmp.path().join("fora");
    fs::create_dir_all(fora.join("notebook-ink")).unwrap();
    fs::write(fora.join("notebook-ink/sessao.jsonl"), "alheio\n").unwrap();
    fs::create_dir_all(&runtime).unwrap();
    symlink(&fora, runtime.join("opencode-workspaces")).unwrap();
    fs::create_dir_all(runtime.join("notebook-ink")).unwrap();
    fs::write(runtime.join("notebook-ink/index.json"), "x\n").unwrap();
    let resultado = limpar_sobras_cadernos(&runtime, &[], &mut |_| {});
    assert!(resultado.removed.contains(&"notebook-ink".to_string()));
    assert!(resultado.kept.contains(&"opencode-workspaces/notebook-ink".to_string()));
    assert_eq!(fs::read_to_string(fora.join("notebook-ink/sessao.jsonl")).unwrap(), "alheio\n");
    assert!(runtime.join(MARKER_NAME).exists());
}

#[test]
fn pastas_de_plugins_do_xournal_por_so() {
    assert_eq!(
        xournal_plugin_dirs_de("linux", None, None, Some(OsStr::new("/home/u"))),
        vec![PathBuf::from("/home/u/.config/xournalpp/plugins")]
    );
    assert_eq!(
        xournal_plugin_dirs_de("darwin", Some(OsStr::new("/xdg")), None, Some(OsStr::new("/Users/u"))),
        vec![PathBuf::from("/xdg/xournalpp/plugins")]
    );
    assert_eq!(
        xournal_plugin_dirs_de("linux", Some(OsStr::new("relativo")), None, Some(OsStr::new("/home/u"))),
        vec![PathBuf::from("/home/u/.config/xournalpp/plugins")]
    );
    assert!(xournal_plugin_dirs_de("win32", None, None, Some(OsStr::new("C:/u"))).is_empty());
    assert_eq!(
        xournal_plugin_dirs_de("win32", None, Some(OsStr::new("C:/u/AppData/Local")), Some(OsStr::new("C:/u"))).len(),
        1
    );
}
