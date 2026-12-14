//! Provas da migração para a pasta própria (`Summa Nativo`): semente
//! sintética com o layout real da 1.5.3, nas duas formas de runtime
//! (`config.runtimePath` para fora de Application Support e o padrão
//! `Mesa de Estudos/runtime`). Origem intocada (MD5 de tudo), leitores
//! reais do porte lendo da cópia e escrita do porte tocando só a cópia.

use super::*;
use sha2::{Digest, Sha256};
use std::collections::BTreeMap;
use std::path::{Path, PathBuf};

fn sha256_hex(bytes: &[u8]) -> String {
    Sha256::digest(bytes).iter().map(|b| format!("{b:02x}")).collect()
}

/// Escapa um caminho para entrar num JSON montado à mão (no Windows
/// os caminhos têm `\`, que sem escape vira escape inválido no JSON).
fn json_esc(caminho: &Path) -> String {
    caminho.to_string_lossy().replace('\\', "\\\\").replace('"', "\\\"")
}

fn gravar(raiz: &Path, rel: &str, bytes: &[u8]) {
    let alvo = raiz.join(rel);
    std::fs::create_dir_all(alvo.parent().unwrap()).unwrap();
    std::fs::write(&alvo, bytes).unwrap();
}

/// MD5 de toda a árvore (antes/depois): prova de origem intacta.
fn inventario_md5(raiz: &Path) -> BTreeMap<String, u64> {
    fn andar(dir: &Path, base: &Path, mapa: &mut BTreeMap<String, u64>) {
        for entrada in std::fs::read_dir(dir).unwrap().flatten() {
            let caminho = entrada.path();
            let meta = std::fs::symlink_metadata(&caminho).unwrap();
            let rel = caminho.strip_prefix(base).unwrap().to_string_lossy().into_owned();
            if meta.file_type().is_dir() {
                andar(&caminho, base, mapa);
            } else if meta.file_type().is_file() {
                let bytes = std::fs::read(&caminho).unwrap();
                let mut resto: u64 = 0;
                for b in md5_fake(&bytes) { resto = resto.wrapping_mul(131).wrapping_add(b as u64); }
                mapa.insert(rel, resto.wrapping_add(bytes.len() as u64));
            }
        }
    }
    let mut mapa = BTreeMap::new();
    if raiz.exists() { andar(raiz, raiz, &mut mapa); }
    mapa
}

fn md5_fake(bytes: &[u8]) -> Vec<u8> { Sha256::digest(bytes).to_vec() }

const ID_LIVRO: &str = "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa";

/// Semeia a 1.5.3 sintética. `runtime_fora=true`: `runtimePath` aponta
/// para `<base>/runtime-fora` (fora de Application Support) e não existe
/// `<mesa>/runtime`. Devolve (mesa, runtime, destino).
fn semear(base: &Path, runtime_fora: bool) -> (PathBuf, PathBuf, PathBuf) {
    let mesa = base.join("Mesa de Estudos");
    let runtime = if runtime_fora { base.join("runtime-fora") } else { mesa.join("runtime") };
    let destino = base.join("Summa Nativo");
    let rt = json_esc(&runtime);
    gravar(&mesa, "config.json", format!(
        r#"{{"vaultPath":"{rt}/cofre","runtimePath":"{rp}","courses":[{{"id":"calc-sintetico","name":"Calculo","path":"{rt}/learning/Courses/calc-sintetico"}},{{"id":"externa","name":"Externa","path":"{base}/materia-externa"}}]}}"#,
        rp = if runtime_fora { rt.clone() } else { String::new() },
        base = json_esc(base),
    ).as_bytes());
    gravar(&runtime, "desk.json", br#"{"theme":"dark","bounds":{"x":80,"y":60,"width":1100,"height":700}}"#);
    gravar(&runtime, "review.json", br#"{"version":1,"items":[{"id":"rev-1","courseId":"calc-sintetico","question":"Derivada de x^2"}]}"#);
    gravar(&runtime, "study-stats.json", br#"{"version":1,"days":{"2026-12-14":{"minutes":42}}}"#);
    gravar(&runtime, "pdf-notes.json", format!(
        r#"{{"version":1,"items":[{{"id":"nota-1","pdf":"{rt}/livros/{ID_LIVRO}/livro.pdf","text":"Limite"}}]}}"#
    ).as_bytes());
    gravar(&runtime, "review-schedule.json", br#"{"version":1,"items":{"rev-1":{"due":"2026-12-20"}}}"#);
    gravar(&runtime, "chat-library.json", br#"{"version":1,"items":[{"id":"chat-1","title":"Revisao"}]}"#);
    gravar(&runtime, &format!("livros/{ID_LIVRO}/livro.pdf"), b"%PDF-1.4 sintetica\n");
    gravar(&runtime, &format!("livros/{ID_LIVRO}/indice.json"),
        br#"{"versao":7,"titulo":"Livro Sintetico","paginas":12}"#);
    gravar(&runtime, &format!("livros/{ID_LIVRO}/leitura.json"),
        br#"{"pagina":8,"ativa":true}"#);
    gravar(&runtime, "free/livre-sintetico/workspace.json",
        format!(r#"{{"version":1,"id":"livre-sintetico","raiz":"{rt}/free/livre-sintetico"}}"#).as_bytes());
    gravar(&runtime, "learning/Courses/calc-sintetico/nota.md", b"# Nota sintetica\n");
    gravar(&runtime, "cofre/cofre.txt", b"cofre sintetico\n");
    gravar(&mesa, "compile-cache/cache.bin", b"nao copiar\n");
    gravar(&mesa, "electron/perfil/Local Storage/leveldb.log", b"perfil nao copiar\n");
    #[cfg(unix)]
    std::os::unix::fs::symlink(runtime.join("desk.json"), runtime.join("link-desk.json")).unwrap();
    (mesa, runtime, destino)
}

#[test]
fn duas_formas_copiam_e_leitores_reais_leem_da_copia() {
    for fora in [false, true] {
        let tmp = tempfile::tempdir().unwrap();
        let (mesa, runtime, destino) = semear(tmp.path(), fora);
        let antes_mesa = inventario_md5(&mesa);
        let antes_rt = if runtime != mesa.join("runtime") { inventario_md5(&runtime) } else { BTreeMap::new() };

        let res = migrar_para_pasta_propria(&destino, &mesa).unwrap_or_else(|e| panic!("forma fora={fora}: {e}"));

        assert_eq!(inventario_md5(&mesa), antes_mesa, "raiz de Mesa intocada (fora={fora})");
        if !antes_rt.is_empty() { assert_eq!(inventario_md5(&runtime), antes_rt, "runtime externo intocado"); }
        assert!(!destino.join("compile-cache").exists(), "compile-cache nao copia");
        assert!(!destino.join("electron").exists(), "perfil Chromium nao copia");
        assert!(!destino.join("link-desk.json").exists(), "simbolico nao segue nem copia");

        // runtimePath neutralizado na cópia; caminho externo fica igual.
        let cfg: serde_json::Value = serde_json::from_str(
            &std::fs::read_to_string(destino.join("config.json")).unwrap()).unwrap();
        assert_eq!(cfg["runtimePath"], "", "runtimePath neutralizado (fora={fora})");
        let externo = cfg["courses"][1]["path"].as_str().unwrap();
        assert!(externo.contains("materia-externa"), "curso externo intacto: {externo}");
        let curso_rt = cfg["courses"][0]["path"].as_str().unwrap();
        assert_eq!(curso_rt, destino.join("learning/Courses/calc-sintetico").to_string_lossy(),
            "curso do runtime reescrito para a copia");
        let vault = cfg["vaultPath"].as_str().unwrap();
        assert_eq!(vault, destino.join("cofre").to_string_lossy(), "cofre dentro do runtime reescrito");

        // Leitores reais do porte.
        let bounds = crate::geometria::ler_guardados_do_estado(&destino.to_string_lossy()).unwrap();
        assert_eq!((bounds.x, bounds.y), (80.0, 60.0));
        for nome in ["review.json", "study-stats.json", "pdf-notes.json"] {
            assert!(crate::estudo::ler_estudo(&destino, nome).unwrap().is_some(), "{nome} legivel");
        }
        assert_eq!(crate::estudo::listar_livros(&destino), vec![ID_LIVRO.to_string()]);
        assert!(crate::estudo::ler_livro(&destino, ID_LIVRO, "leitura.json").unwrap().is_some());
        // Caminho absoluto dentro do runtime, dentro de JSON, reescrito.
        let notas = std::fs::read_to_string(destino.join("estudo/pdf-notes.json")).unwrap();
        assert!(notas.contains(&destino.join(&format!("livros/{ID_LIVRO}/livro.pdf")).to_string_lossy().into_owned()),
            "PDF da nota reescrito: {notas}");
        assert!(!res.copiados.is_empty());
        let _ = sha256_hex(b"sintetico");
    }
}

#[test]
fn gravar_pelo_porte_muda_so_a_copia() {
    let tmp = tempfile::tempdir().unwrap();
    let (mesa, _runtime, destino) = semear(tmp.path(), false);
    migrar_para_pasta_propria(&destino, &mesa).unwrap();
    let antes = inventario_md5(&mesa);

    crate::estudo::gravar_estudo(&destino, "review.json", r#"{"version":1,"items":[]}"#).unwrap();
    crate::estudo::gravar_livro(&destino, ID_LIVRO, "leitura.json", "eyJwYWdpbmEiOjJ9").unwrap();
    // Nota em matéria que morava no runtime (curso reescrito no config).
    let pasta = crate::config::pasta_curso_do_dir(&destino.to_string_lossy(), "calc-sintetico").unwrap();
    assert_eq!(pasta, destino.join("learning/Courses/calc-sintetico").to_string_lossy());
    gravar(Path::new(&pasta), "Notas/nota-nova.md", b"antes\n");
    let lida = crate::estudo::ler_nota(Path::new(&pasta), "Notas/nota-nova.md").unwrap();
    crate::estudo::gravar_nota(Path::new(&pasta), "Notas/nota-nova.md", "conteudo novo\n",
        Some(lida.mtime), lida.revision.clone()).unwrap();
    // Sessão livre migrada recebe nota na cópia.
    gravar(&destino.join("free/livre-sintetico"), "Notas/livre.md", b"antes\n");
    let lida_livre = crate::estudo::ler_nota(&destino.join("free/livre-sintetico"), "Notas/livre.md").unwrap();
    crate::estudo::gravar_nota(&destino.join("free/livre-sintetico"), "Notas/livre.md", "livre\n",
        Some(lida_livre.mtime), lida_livre.revision.clone()).unwrap();

    assert_eq!(inventario_md5(&mesa), antes, "origem 1.5.3 intacta apos escritas do porte");
    assert!(destino.join("learning/Courses/calc-sintetico/Notas/nota-nova.md").is_file());
    assert!(destino.join("free/livre-sintetico/Notas/livre.md").is_file());
}

#[test]
fn segunda_abertura_nao_copia_nem_sobrescreve() {
    let tmp = tempfile::tempdir().unwrap();
    let (mesa, _r, destino) = semear(tmp.path(), false);
    migrar_para_pasta_propria(&destino, &mesa).unwrap();
    crate::estudo::gravar_estudo(&destino, "review.json", r#"{"editado":true}"#).unwrap();
    let res = migrar_para_pasta_propria(&destino, &mesa).unwrap();
    assert!(res.copiados.is_empty(), "segunda abertura nao copia: {:?}", res.copiados);
    assert_eq!(std::fs::read_to_string(destino.join("estudo/review.json")).unwrap(), r#"{"editado":true}"#);
}

#[test]
fn queda_no_meio_descarta_temporaria_e_recomeca() {
    let tmp = tempfile::tempdir().unwrap();
    let (mesa, _r, destino) = semear(tmp.path(), true);
    let temporaria = tmp.path().join(".Summa Nativo.migracao-tmp");
    gravar(&temporaria, "lixo-parcial.json", b"{\"incompleto\":");
    migrar_para_pasta_propria(&destino, &mesa).unwrap();
    assert!(!temporaria.exists(), "temporaria descartada");
    assert!(destino.join("estado.json").is_file(), "copia completa apos recomeço");
}

#[test]
fn falhas_nao_criam_a_pasta_do_porte() {
    // runtimePath para pasta ausente.
    let tmp = tempfile::tempdir().unwrap();
    let (mesa, _r, destino) = semear(tmp.path(), true);
    std::fs::remove_dir_all(tmp.path().join("runtime-fora")).unwrap();
    let erro = migrar_para_pasta_propria(&destino, &mesa).unwrap_err();
    assert!(erro.contains("runtime"), "erro claro cita o runtime: {erro}");
    assert!(!destino.exists(), "sem pasta do porte na falha");
    // Sem 1.5.3 instalada: app novo normal, sem erro.
    let vazio = tmp.path().join("nada-aqui");
    let res = migrar_para_pasta_propria(&vazio.join("Summa Nativo"), &vazio.join("Mesa de Estudos")).unwrap();
    assert!(res.copiados.is_empty());
    assert!(!vazio.join("Summa Nativo").exists());
}

#[test]
fn destino_com_dados_nao_copia_nem_sobrescreve() {
    let tmp = tempfile::tempdir().unwrap();
    let (mesa, _r, destino) = semear(tmp.path(), false);
    gravar(&destino, "estado.json", br#"{"proprio":true}"#);
    let res = migrar_para_pasta_propria(&destino, &mesa).unwrap();
    assert!(res.copiados.is_empty());
    assert_eq!(std::fs::read_to_string(destino.join("estado.json")).unwrap(), r#"{"proprio":true}"#);
}

#[test]
fn duas_aberturas_simultaneas_nao_se_atropelam() {
    let tmp = tempfile::tempdir().unwrap();
    let (mesa, _r, destino) = semear(tmp.path(), false);
    let (d1, m1) = (destino.clone(), mesa.clone());
    let h = std::thread::spawn(move || migrar_para_pasta_propria(&d1, &m1));
    let r2 = migrar_para_pasta_propria(&destino, &mesa).unwrap();
    let r1 = h.join().unwrap().unwrap();
    assert_eq!(r1.copiados.len() + r2.copiados.len() > 0, true, "uma das duas copiou");
    assert!(destino.join("estado.json").is_file());
}
