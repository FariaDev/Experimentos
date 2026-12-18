use super::*;
use std::fs;
use std::path::Path;

fn arquivo(base: &Path, rel: &str, conteudo: &[u8]) -> PathBuf {
    let caminho = base.join(rel);
    if let Some(pai) = caminho.parent() {
        fs::create_dir_all(pai).unwrap();
    }
    fs::write(&caminho, conteudo).unwrap();
    caminho
}

fn texto(valor: Option<String>) -> Option<String> {
    valor
}

const ID_CLAUDE: &str = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const ID_OPENCODE: &str = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";

fn descritor_claude(id: &str) -> String {
    format!(
        "{{\"schemaVersion\":1,\"engine\":\"claude\",\"id\":\"{id}\",\"nativeSessionId\":\"cccccccc-cccc-4ccc-8ccc-cccccccccccc\",\"nativeEstablished\":false,\"courseId\":\"curso-x\",\"started\":1,\"preview\":\"p\",\"messages\":[]}}"
    )
}

#[test]
fn ler_local_mapeia_layout_do_porte_e_distingue_recusas() {
    let pasta = tempfile::tempdir().unwrap();
    let raiz = pasta.path();
    assert_eq!(
        ler_local(raiz, "review.json").unwrap(),
        LeituraLocal { tipo: "ausente", texto: None }
    );
    let caminho = arquivo(raiz, "estudo/review.json", b"{\"curso\":[]}\n");
    assert_eq!(
        ler_local(raiz, "review.json").unwrap(),
        LeituraLocal { tipo: "texto", texto: texto(Some("{\"curso\":[]}\n".to_string())) }
    );
    assert_eq!(ler_local(raiz, "pdf-notes.json").unwrap().tipo, "ausente");
    fs::create_dir_all(raiz.join("bookmarks.json")).unwrap();
    assert_eq!(ler_local(raiz, "bookmarks.json").unwrap().tipo, "nao_arquivo");
    assert!(ler_local(raiz, "../config.json").is_err());
    assert!(ler_local(raiz, "outro.json").is_err());

    #[cfg(unix)]
    {
        let link = raiz.join("estudo").join("pdf-notes.json");
        std::os::unix::fs::symlink(&caminho, &link).unwrap();
        assert_eq!(ler_local(raiz, "pdf-notes.json").unwrap().tipo, "link");
    }
}

#[test]
fn gravar_loja_preserva_backup_uma_vez_grava_atomico_e_desfazer_restaura_bytes() {
    let pasta = tempfile::tempdir().unwrap();
    let raiz = pasta.path();
    let original = b"{\"antiga\": true, \"espacos\":  1}\n";
    let caminho = arquivo(raiz, "estudo/review.json", original);
    assert!(gravar_loja(raiz, &mut EstadoAdocao::default(), "review.json", "{quebrado").is_err());

    let mut estado = EstadoAdocao::default();
    iniciar(&mut estado);
    gravar_loja(raiz, &mut estado, "review.json", "{\"nova\":[]}\n").unwrap();
    assert_eq!(fs::read(&caminho).unwrap(), b"{\"nova\":[]}\n");
    #[cfg(unix)]
    {
        use std::os::unix::fs::PermissionsExt;
        assert_eq!(fs::metadata(&caminho).unwrap().permissions().mode() & 0o777, 0o600);
    }
    gravar_loja(raiz, &mut estado, "review.json", "{\"outra\":[],\"nova\":[]}\n").unwrap();
    assert_eq!(estado.backups.len(), 1, "o backup é guardado uma vez por loja");
    assert_eq!(estado.backups[0].1.as_deref(), Some(&original[..]));

    gravar_loja(raiz, &mut estado, "bookmarks.json", "{\"curso\":[]}\n").unwrap();
    assert!(raiz.join("bookmarks.json").is_file());
    assert_eq!(estado.backups.len(), 2);
    assert_eq!(estado.backups[1].1, None);
    assert!(gravar_loja(raiz, &mut estado, "resume.json", "não é json").is_err());
    assert!(gravar_loja(raiz, &mut estado, "../config.json", "{}").is_err());

    desfazer(raiz, &mut estado);
    assert_eq!(fs::read(&caminho).unwrap(), original, "bytes de antes voltam inteiros");
    assert!(!raiz.join("bookmarks.json").exists(), "loja que não existia é removida");
    assert!(!estado.ativa && estado.backups.is_empty() && estado.criadas.is_empty());
}

#[test]
fn criar_conversa_deriva_o_nome_do_descritor_e_desfazer_apaga_so_as_criadas() {
    let pasta = tempfile::tempdir().unwrap();
    let raiz = pasta.path();
    let existente = arquivo(
        raiz,
        &format!("conversations/opencode-{ID_OPENCODE}.json"),
        format!("{{\"schemaVersion\":1,\"engine\":\"opencode\",\"id\":\"{ID_OPENCODE}\"}}").as_bytes(),
    );
    let mut estado = EstadoAdocao::default();
    iniciar(&mut estado);
    let texto = descritor_claude(ID_CLAUDE);
    let criada = criar_conversa(raiz, &mut estado, &texto).unwrap();
    let esperado = raiz.join("conversations").join(format!("claude-{ID_CLAUDE}.json"));
    assert_eq!(Path::new(&criada.caminho), esperado);
    assert_eq!(fs::read_to_string(&esperado).unwrap(), texto);
    assert!(criar_conversa(raiz, &mut estado, &texto).is_err(), "mesmo id já existe");
    assert!(criar_conversa(raiz, &mut estado, "{\"engine\":\"pi\",\"id\":\"x\"}").is_err());
    assert!(criar_conversa(raiz, &mut estado, "{\"engine\":\"claude\",\"id\":\"CURTO\"}").is_err());
    assert!(criar_conversa(raiz, &mut estado, "{quebrado").is_err());
    assert_eq!(estado.criadas, vec![format!("claude-{ID_CLAUDE}.json")]);

    desfazer(raiz, &mut estado);
    assert!(!esperado.exists(), "conversa criada é apagada");
    assert!(existente.exists(), "conversa que já existia fica intacta");

    iniciar(&mut estado);
    let outra_id = "dddddddd-dddd-4ddd-8ddd-dddddddddddd";
    let outra = criar_conversa(raiz, &mut estado, &descritor_claude(outra_id)).unwrap();
    confirmar(&mut estado);
    assert!(Path::new(&outra.caminho).exists(), "confirmar não apaga o que foi adotado");
    assert!(estado.backups.is_empty() && estado.criadas.is_empty());
}

#[test]
fn ler_loja_pacote_e_conversa_respeitam_a_particao_do_import() {
    let pasta = tempfile::tempdir().unwrap();
    let raiz = pasta.path();
    let destino = raiz.join("Importada");
    arquivo(&destino, "mesa/review.json", b"[{\"question\":\"q\"}]");
    arquivo(&destino, "conversas/claude/a.json", b"{\"messages\":[]}");
    let base = destino.to_str().unwrap();
    let lida = ler_loja_pacote(base, "review.json").unwrap();
    assert_eq!(lida, LeituraPacote { existe: true, texto: texto(Some("[{\"question\":\"q\"}]".to_string())) });
    assert_eq!(ler_loja_pacote(base, "bookmarks.json").unwrap(), LeituraPacote { existe: false, texto: None });
    assert!(ler_loja_pacote(base, "../review.json").is_err());
    assert!(ler_loja_pacote("relativo", "review.json").is_err());

    assert_eq!(ler_conversa_pacote(base, "conversas/claude/a.json").unwrap(), "{\"messages\":[]}");
    assert_eq!(conversa_dentro(base, "conversas/./claude/../claude/a.json").unwrap(), true);
    assert_eq!(conversa_dentro(base, "../fora.json").unwrap(), false);
    assert_eq!(conversa_dentro(base, "conversas").unwrap(), false);
    assert_eq!(conversa_dentro(base, "/fora/conversas/x.json").unwrap(), false);
    assert!(ler_conversa_pacote(base, "../fora.json").is_err());
}

#[test]
fn resolver_caminho_eh_absoluto_e_dentro_raizes_espelham_o_path_do_node() {
    let pasta = tempfile::tempdir().unwrap();
    let raiz = pasta.path().to_string_lossy().into_owned();
    let aula = PathBuf::from(&raiz).join("materiais").join("aula.pdf");
    let aula_texto = aula.to_string_lossy().into_owned();
    assert_eq!(
        Path::new(&resolver_caminho(&raiz, "materiais/../materiais/aula.pdf")),
        aula.as_path()
    );
    assert_eq!(Path::new(&resolver_caminho(&aula_texto, "")), aula.as_path());
    assert!(eh_absoluto_node(&aula_texto));
    assert!(!eh_absoluto_node("materiais/aula.pdf"));
    assert!(dentro_raizes(&aula_texto, &[PathBuf::from(&raiz).join("materiais").to_string_lossy().into_owned()]));
    assert!(dentro_raizes(&aula_texto, &[raiz.clone(), PathBuf::from(&raiz).join("materiais").to_string_lossy().into_owned()]));
    let irma = PathBuf::from(format!("{raiz}2/materiais/aula.pdf")).to_string_lossy().into_owned();
    assert!(!dentro_raizes(&irma, &[raiz.clone()]));
    let fuga = PathBuf::from(&raiz).join("..").join("outro").join("a.pdf").to_string_lossy().into_owned();
    assert!(!dentro_raizes(&fuga, &[raiz.clone()]));

    #[cfg(windows)]
    {
        assert!(eh_absoluto_node("C:\\x"));
        assert!(eh_absoluto_node("C:/x"));
        assert!(eh_absoluto_node("\\x"));
        assert!(!eh_absoluto_node("C:x"));
        assert_eq!(resolver_caminho("C:\\base", "\\foo"), "C:\\foo");
        assert_eq!(resolver_caminho("C:/base", "b"), "C:\\base\\b");
        assert_eq!(resolver_caminho("C:\\base", "D:\\x"), "D:\\x");
    }
}
