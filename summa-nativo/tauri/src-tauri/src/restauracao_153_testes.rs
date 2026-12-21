//! Restauração, pelo porte, de um backup gerado pelo código real da 1.5.3.
//! O fixture sai de `scripts/gerar-backup-153.mjs` e traz também a config que
//! a própria 1.5.3 deixa depois de restaurar o mesmo backup.
use super::*;

const PLANO: &str = "plan-1700000000000-abc153";

struct Cenario {
    raiz: PathBuf,
    runtime: PathBuf,
    fixture: Value,
}

impl Cenario {
    fn montar(rotulo: &str, config_atual: &str) -> Self {
        let fixture: Value = serde_json::from_str(include_str!(
            "../../tests/fixtures/materias-ocultas/backup-153.json"
        ))
        .unwrap();
        let nanos = SystemTime::now().duration_since(UNIX_EPOCH).unwrap().as_nanos();
        let raiz = std::env::temp_dir()
            .join(format!("summa-backup-153-{rotulo}-{}-{nanos}", std::process::id()));
        let runtime = raiz.join("runtime");
        fs::create_dir_all(&runtime).unwrap();
        fs::write(runtime.join("config.json"), config_atual).unwrap();
        let cenario = Cenario { raiz, runtime, fixture };
        for (rel, texto) in cenario.fixture["arquivos"].as_object().unwrap() {
            let alvo = cenario.pasta_versao().join(rel);
            fs::create_dir_all(alvo.parent().unwrap()).unwrap();
            fs::write(alvo, texto.as_str().unwrap()).unwrap();
        }
        cenario
    }

    fn texto(&self, chave: &str) -> &str {
        self.fixture[chave].as_str().unwrap()
    }

    fn pasta_versao(&self) -> PathBuf {
        dir_versao(&self.raiz.join("backups"), self.texto("snapshotId")).unwrap()
    }

    /// Os mesmos passos de `casca_copia_preparar` e `casca_copia_aplicar`
    /// depois da trava que exige a pasta isolada do app.
    fn restaurar(&self, com_config: bool) -> Value {
        let dir = self.pasta_versao();
        let relatorio = conferir_versao(&dir);
        assert!(relatorio.okay, "backup da 1.5.3 recusado: {:?}", relatorio.erros);
        let manifesto = ler_manifesto(&dir).unwrap();
        let staging = staging_dir(&self.runtime, PLANO);
        fs::create_dir_all(&staging).unwrap();
        preparar_internos(&self.runtime, &dir, &manifesto, &staging, PLANO, self.texto("snapshotId"))
            .unwrap();
        let (plano, derivado) = ler_plano(&self.runtime, PLANO).unwrap();
        aplicar_internos(&self.runtime, &plano, &derivado, "auto", com_config).unwrap()
    }

    fn config(&self) -> String {
        fs::read_to_string(self.runtime.join("config.json")).unwrap()
    }
}

impl Drop for Cenario {
    fn drop(&mut self) {
        let _ = fs::remove_dir_all(&self.raiz);
    }
}

/// O runtime entra num texto JSON; no Windows as barras precisam de escape.
fn runtime_em_json(runtime: &Path) -> String {
    let citado = serde_json::to_string(&runtime.to_string_lossy()).unwrap();
    citado[1..citado.len() - 1].to_string()
}

#[test]
fn backup_da_153_restaura_com_os_mesmos_bytes_da_153() {
    let antes: Value = serde_json::from_str(include_str!(
        "../../tests/fixtures/materias-ocultas/backup-153.json"
    ))
    .unwrap();
    let cenario = Cenario::montar("bytes", antes["configAntes"].as_str().unwrap());
    let saida = cenario.restaurar(true);
    assert_eq!(saida["restoreWarnings"], json!([]));
    let esperado = cenario
        .texto("configRestaurada")
        .replace("@RUNTIME@", &runtime_em_json(&cenario.runtime));
    assert_eq!(cenario.config(), esperado, "config restaurada difere da 1.5.3");
}

#[test]
fn backup_da_153_sobre_config_antiga_do_porte_grava_so_id_e_path() {
    let cenario = Cenario::montar("antiga", r#"{"courses":[],"hiddenCourses":["Historia Sintetica"]}"#);
    cenario.restaurar(true);
    let config: Value = serde_json::from_str(&cenario.config()).unwrap();
    let ocultas = config["hiddenCourses"].as_array().unwrap();
    assert_eq!(ocultas.len(), 2, "recebido {ocultas:?}; esperado as 2 ocultas do backup");
    for oculta in ocultas {
        let chaves: Vec<&String> = oculta.as_object().expect("oculta em texto").keys().collect();
        assert_eq!(chaves, ["id", "path"], "formato da 1.5.3 é {{id, path}}");
    }
}

#[test]
fn backup_da_153_sem_restaurar_configuracoes_nao_toca_na_config() {
    let atual = r#"{"courses":[],"hiddenCourses":[{"id":"Historia Sintetica","path":"/h"}]}"#;
    let cenario = Cenario::montar("sem-config", atual);
    let saida = cenario.restaurar(false);
    assert_eq!(saida["applied"], json!(true));
    assert_eq!(saida["snapshotId"], json!(cenario.texto("snapshotId")));
    assert_eq!(cenario.config(), atual);
}

/// Queda no meio da restauração: o boot devolve o estado anterior antes de
/// qualquer leitura, e o boot seguinte não mexe no que foi escrito depois.
#[test]
fn boot_desfaz_a_restauracao_interrompida_uma_vez_so() {
    let cenario = Cenario::montar("boot", r#"{"courses":[]}"#);
    let runtime = &cenario.runtime;
    let gravar = |alvo: PathBuf, texto: &str| {
        fs::create_dir_all(alvo.parent().unwrap()).unwrap();
        fs::write(alvo, texto).unwrap();
    };
    gravar(pre_dir(runtime, PLANO).join("estado.json"), r#"{"v":"antes"}"#);
    gravar(runtime.join("estado.json"), r#"{"v":"meia restauração"}"#);
    let diario = json!({"planId": PLANO, "finished": false, "replaced": [{"path": "estado.json"}], "created": []});
    gravar(diario_arquivo(runtime, PLANO), &diario.to_string());

    assert_eq!(recuperar_no_boot(runtime), Ok(1));
    let estado = runtime.join("estado.json");
    assert_eq!(fs::read_to_string(&estado).unwrap(), r#"{"v":"antes"}"#);

    fs::write(&estado, r#"{"v":"depois da queda"}"#).unwrap();
    assert_eq!(recuperar_no_boot(runtime), Ok(0));
    assert_eq!(fs::read_to_string(&estado).unwrap(), r#"{"v":"depois da queda"}"#);
}
