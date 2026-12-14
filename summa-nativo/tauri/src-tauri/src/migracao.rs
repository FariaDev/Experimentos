//! Migração da pasta de dados (`userData`) da Summa 1.5.3 para o porte Tauri
//! (item A, `DEVIN.md` §7.6).
//!
//! O porte usa a mesma pasta `Mesa de Estudos` da 1.5.3 nos três sistemas
//! (`dir_casca_de` em `lib.rs`). Arquivos que já moram no mesmo caminho
//! (`config.json`, `bookmarks.json`, `resume.json`, `pending.json`,
//! `livros/<sha256>/*`, `free/<id>/*`) são lidos direto; os que mudaram de
//! caminho no porte (`desk.json` → `estado.json` e as lojas de estudo da raiz
//! → `estudo/<nome>`) são **copiados** na primeira abertura, nunca movidos nem
//! apagados, preservando a origem 1.5.3 intacta e sendo idempotentes quando o
//! destino já existe.

use std::path::Path;

/// Lojas JSON de estudo que na 1.5.3 ficam na raiz do `userData` e no porte
/// moram em `estudo/<nome>` (`estudo.rs`).
pub const ARQUIVOS_ESTUDO_LEGADOS: &[&str] = &[
    "pdf-notes.json",
    "review.json",
    "review-schedule.json",
    "study-stats.json",
    "chat-library.json",
];

/// Teto por arquivo copiado na migração (o mesmo teto de `estudo.rs`, 8 MiB).
pub const MAX_BYTES_MIGRACAO: u64 = crate::estudo::MAX_ESTUDO_BYTES as u64;

#[derive(Debug, Default, PartialEq, Eq)]
pub struct ResultadoMigracao {
    pub copiados: Vec<String>,
    pub ja_existiam: Vec<String>,
    pub ignorados: Vec<String>,
}

fn copiar_se_ausente(
    origem: &Path,
    destino: &Path,
    rotulo: &str,
    resultado: &mut ResultadoMigracao,
) {
    if std::fs::symlink_metadata(destino).is_ok() {
        resultado.ja_existiam.push(rotulo.to_string());
        return;
    }
    let Ok(meta) = std::fs::symlink_metadata(origem) else {
        return;
    };
    if !meta.file_type().is_file() || meta.len() > MAX_BYTES_MIGRACAO {
        resultado.ignorados.push(rotulo.to_string());
        return;
    }
    let Ok(bytes) = std::fs::read(origem) else {
        resultado.ignorados.push(rotulo.to_string());
        return;
    };
    match crate::config::gravar_atomico_privado(destino, &bytes) {
        Ok(()) => resultado.copiados.push(rotulo.to_string()),
        Err(_) => resultado.ignorados.push(rotulo.to_string()),
    }
}

/// Copia, se ainda não existirem no destino do porte, os arquivos da 1.5.3 que
/// mudaram de nome/subpasta dentro de `Mesa de Estudos`. Nunca move, renomeia
/// nem apaga a origem; nunca sobrescreve destino já existente.
pub fn migrar_userdata_153(dir: &Path) -> ResultadoMigracao {
    let mut resultado = ResultadoMigracao::default();
    copiar_se_ausente(
        &dir.join("desk.json"),
        &dir.join("estado.json"),
        "estado.json",
        &mut resultado,
    );
    let pasta_estudo = dir.join("estudo");
    for &nome in ARQUIVOS_ESTUDO_LEGADOS {
        copiar_se_ausente(
            &dir.join(nome),
            &pasta_estudo.join(nome),
            &format!("estudo/{nome}"),
            &mut resultado,
        );
    }
    resultado
}

#[cfg(test)]
mod testes {
    use super::*;
    use sha2::{Digest, Sha256};
    use std::collections::BTreeMap;
    use std::path::PathBuf;

    fn sha256_arquivo(caminho: &Path) -> String {
        let bytes = std::fs::read(caminho).expect("leitura do arquivo para sha256");
        let digest = Sha256::digest(&bytes);
        digest.iter().map(|b| format!("{b:02x}")).collect()
    }

    fn inventario_hashes(raiz: &Path, caminhos_rel: &[&str]) -> BTreeMap<String, String> {
        caminhos_rel
            .iter()
            .map(|&rel| (rel.to_string(), sha256_arquivo(&raiz.join(rel))))
            .collect()
    }

    fn gravar(raiz: &Path, rel: &str, bytes: &[u8]) {
        let alvo = raiz.join(rel);
        if let Some(pai) = alvo.parent() {
            std::fs::create_dir_all(pai).unwrap();
        }
        std::fs::write(&alvo, bytes).unwrap();
    }

    /// Semeia uma pasta `Mesa de Estudos` sintética com o layout real da 1.5.3
    /// e devolve a lista de arquivos de origem para conferência de integridade.
    fn semear_userdata_153_sintetico(dir: &Path) -> (String, Vec<String>) {
        let id_livro = "a".repeat(64);
        let arquivos: Vec<(String, Vec<u8>)> = vec![
            (
                "config.json".into(),
                br#"{"vaultPath":"","courses":[{"id":"calc-sintetico","name":"Calculo Sintetico","path":"/tmp/calc-sintetico"}]}"#.to_vec(),
            ),
            (
                "desk.json".into(),
                br#"{"theme":"dark","uiLanguage":"pt-BR","courseId":"calc-sintetico","bounds":{"x":80,"y":60,"width":1100,"height":700}}"#.to_vec(),
            ),
            (
                "bookmarks.json".into(),
                br#"[{"id":"bm-1","title":"Referencia Sintetica","url":"https://example.invalid/calc"}]"#.to_vec(),
            ),
            (
                "resume.json".into(),
                br#"{"version":1,"courses":{"calc-sintetico":{"courseId":"calc-sintetico","sessionId":"sess-1","updatedAt":"2026-12-14T00:00:00Z"}}}"#.to_vec(),
            ),
            (
                "pending.json".into(),
                br#"{"version":1,"queue":[],"tray":[]}"#.to_vec(),
            ),
            (
                "pdf-notes.json".into(),
                br#"{"version":1,"items":[{"id":"nota-1","courseId":"calc-sintetico","pdf":"aula1.pdf","page":3,"text":"Limite sintetico"}]}"#.to_vec(),
            ),
            (
                "review.json".into(),
                br#"{"version":1,"items":[{"id":"rev-1","courseId":"calc-sintetico","question":"Derivada de x^2","answer":"2x"}]}"#.to_vec(),
            ),
            (
                "review-schedule.json".into(),
                br#"{"version":1,"items":{"rev-1":{"due":"2026-12-20","interval":6,"ease":2.5}}}"#.to_vec(),
            ),
            (
                "study-stats.json".into(),
                br#"{"version":1,"days":{"2026-12-14":{"minutes":42,"questions":5}}}"#.to_vec(),
            ),
            (
                "chat-library.json".into(),
                br#"{"version":1,"items":[{"id":"chat-1","title":"Revisao sintetica","courseId":"calc-sintetico"}]}"#.to_vec(),
            ),
            (format!("livros/{id_livro}/livro.pdf"), b"%PDF-1.4\n%sintetico\n".to_vec()),
            (format!("livros/{id_livro}/capa.png"), b"\x89PNG\r\n\x1a\nsintetico".to_vec()),
            (
                format!("livros/{id_livro}/indice.json"),
                br#"{"versao":7,"titulo":"Livro Sintetico 153","paginas":12,"capitulos":1,"origemSumario":"titulos","operacoes":[],"semTexto":[],"paginasRespostas":[],"secoes":[{"titulo":"Cap 1","pagina":1,"nivel":1}],"blocos":[{"pagina":1,"passo":1,"tipo":"texto","texto":"Introducao","caixa":[56,652,480,64]}]}"#.to_vec(),
            ),
            (
                format!("livros/{id_livro}/leitura.json"),
                br#"{"pagina":8,"leuAte":{"pagina":8,"passo":3},"inverter":false,"largura":false,"zoom":1,"texto":false,"ativa":true}"#.to_vec(),
            ),
            (
                format!("livros/{id_livro}/marcas.json"),
                br#"{"paginas":[{"pagina":5}],"trechos":[{"id":"11111111-1111-4111-8111-111111111111","pagina":5,"passo":1,"texto":"Trecho sintetico","nota":"Rever"}]}"#.to_vec(),
            ),
            (
                "free/livre-sintetico/workspace.json".into(),
                br#"{"version":1,"id":"livre-sintetico","title":"Sessao livre sintetica"}"#.to_vec(),
            ),
        ];
        let mut nomes = Vec::with_capacity(arquivos.len());
        for (rel, bytes) in arquivos {
            gravar(dir, &rel, &bytes);
            nomes.push(rel);
        }
        (id_livro, nomes)
    }

    #[test]
    fn migra_userdata_153_copiando_sem_tocar_origem() {
        let tmp = tempfile::tempdir().unwrap();
        let dir = tmp.path();
        let (id_livro, nomes_origem) = semear_userdata_153_sintetico(dir);
        let refs: Vec<&str> = nomes_origem.iter().map(String::as_str).collect();
        let antes = inventario_hashes(dir, &refs);

        let res = migrar_userdata_153(dir);

        assert_eq!(res.copiados.len(), 6, "desk.json + 5 lojas de estudo: {:?}", res.copiados);
        assert!(res.ignorados.is_empty(), "nenhum arquivo valido ignorado: {:?}", res.ignorados);

        // Origem 100% intacta (copiada, nunca movida nem apagada).
        let depois = inventario_hashes(dir, &refs);
        assert_eq!(antes, depois, "todos os arquivos de origem 1.5.3 devem permanecer intactos");

        // Destinos do porte batem byte a byte com a origem 1.5.3.
        assert_eq!(
            std::fs::read(dir.join("estado.json")).unwrap(),
            std::fs::read(dir.join("desk.json")).unwrap(),
            "estado.json deve ser copia fiel de desk.json"
        );
        for &nome in ARQUIVOS_ESTUDO_LEGADOS {
            assert_eq!(
                std::fs::read(dir.join("estudo").join(nome)).unwrap(),
                std::fs::read(dir.join(nome)).unwrap(),
                "estudo/{nome} deve ser copia fiel da raiz 1.5.3"
            );
            let lido = crate::estudo::ler_estudo(dir, nome)
                .expect("ler_estudo deve ler o arquivo migrado")
                .expect("arquivo migrado deve existir");
            assert_eq!(lido, std::fs::read_to_string(dir.join(nome)).unwrap());
        }

        // Leitores reais do porte leem geometria/estado e livros migrados.
        let bounds = crate::geometria::ler_guardados_do_estado(&dir.to_string_lossy())
            .expect("bounds de desk.json devem aparecer em estado.json");
        assert_eq!((bounds.x, bounds.y, bounds.width, bounds.height), (80.0, 60.0, 1100.0, 700.0));
        assert_eq!(crate::estudo::listar_livros(dir), vec![id_livro.clone()]);
        assert!(
            crate::estudo::ler_livro(dir, &id_livro, "leitura.json")
                .unwrap()
                .is_some(),
            "leitura.json do livro 1.5.3 segue legivel no porte"
        );
    }

    #[test]
    fn migracao_e_idempotente_e_nao_sobrescreve_destino() {
        let tmp = tempfile::tempdir().unwrap();
        let dir = tmp.path();
        let (_, nomes_origem) = semear_userdata_153_sintetico(dir);
        let refs: Vec<&str> = nomes_origem.iter().map(String::as_str).collect();
        let antes = inventario_hashes(dir, &refs);

        let primeira = migrar_userdata_153(dir);
        assert_eq!(primeira.copiados.len(), 6);

        // Usuario edita estado e caderno no porte.
        let estado_porte = r#"{"theme":"light","uiLanguage":"en","courseId":"calc-sintetico"}"#;
        let review_porte = r#"{"version":1,"items":[{"id":"rev-2","question":"Integral"}]}"#;
        std::fs::write(dir.join("estado.json"), estado_porte).unwrap();
        std::fs::write(dir.join("estudo").join("review.json"), review_porte).unwrap();

        let segunda = migrar_userdata_153(dir);
        assert!(segunda.copiados.is_empty(), "segunda abertura nao recopia");
        assert_eq!(segunda.ja_existiam.len(), 6);
        assert_eq!(std::fs::read_to_string(dir.join("estado.json")).unwrap(), estado_porte);
        assert_eq!(
            std::fs::read_to_string(dir.join("estudo").join("review.json")).unwrap(),
            review_porte
        );
        assert_eq!(antes, inventario_hashes(dir, &refs), "origem 1.5.3 segue intacta");
    }

    #[test]
    fn dir_casca_resolve_pasta_153_nos_tres_sos_e_migra_na_pasta_real_do_so() {
        let tmp = tempfile::tempdir().unwrap();
        let base = tmp.path();

        // Verifica resolucao dos 3 SOs sem tocar ambiente global.
        let win = crate::dir_casca_de(
            None,
            Some("C:\\Users\\sintetico".into()),
            Some("C:\\Users\\sintetico\\AppData\\Roaming".into()),
            None,
            "windows",
        );
        assert!(win.ends_with("Mesa de Estudos"), "windows: {win}");
        assert!(win.contains("AppData"), "windows: {win}");

        let linux = crate::dir_casca_de(
            None,
            Some("/home/sintetico".into()),
            None,
            Some("/tmp/xdg-sintetico".into()),
            "linux",
        );
        assert_eq!(
            PathBuf::from(&linux),
            PathBuf::from("/tmp/xdg-sintetico").join("Mesa de Estudos")
        );

        let mac = crate::dir_casca_de(
            None,
            Some("/Users/sintetico".into()),
            None,
            None,
            "macos",
        );
        assert_eq!(
            PathBuf::from(&mac),
            PathBuf::from("/Users/sintetico")
                .join("Library/Application Support")
                .join("Mesa de Estudos")
        );

        // Monta o caminho real do SO atual dentro do tempdir e roda a migracao.
        let base_str = base.to_string_lossy().into_owned();
        let resolvido = PathBuf::from(crate::dir_casca_de(
            None,
            Some(base_str.clone()),
            Some(base_str.clone()),
            Some(base_str),
            std::env::consts::OS,
        ));
        std::fs::create_dir_all(&resolvido).unwrap();
        let (_, nomes_origem) = semear_userdata_153_sintetico(&resolvido);
        let refs: Vec<&str> = nomes_origem.iter().map(String::as_str).collect();
        let antes = inventario_hashes(&resolvido, &refs);

        let res = migrar_userdata_153(&resolvido);
        assert_eq!(res.copiados.len(), 6);
        assert_eq!(antes, inventario_hashes(&resolvido, &refs));
        assert!(resolvido.join("config.json").is_file());
        assert!(resolvido.join("estado.json").is_file());
        assert!(resolvido.join("estudo").join("review.json").is_file());
    }

    #[cfg(unix)]
    #[test]
    fn migracao_ignora_links_simbolicos_na_origem() {
        let tmp = tempfile::tempdir().unwrap();
        let dir = tmp.path();
        let segredo = tmp.path().join("fora.json");
        std::fs::write(&segredo, br#"{"segredo":true}"#).unwrap();
        std::os::unix::fs::symlink(&segredo, dir.join("desk.json")).unwrap();
        std::os::unix::fs::symlink(&segredo, dir.join("pdf-notes.json")).unwrap();

        let res = migrar_userdata_153(dir);
        assert!(res.copiados.is_empty(), "nenhum symlink pode ser copiado");
        assert!(res.ignorados.contains(&"estado.json".to_string()));
        assert!(res.ignorados.contains(&"estudo/pdf-notes.json".to_string()));
        assert!(!dir.join("estado.json").exists());
        assert!(!dir.join("estudo").join("pdf-notes.json").exists());
    }
}
