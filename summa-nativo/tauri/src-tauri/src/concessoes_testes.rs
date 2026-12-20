use super::*;
use serde_json::json;

fn dir_temp(rotulo: &str) -> PathBuf {
    let dir = std::env::temp_dir().join(format!(
        "summa-concessoes-{rotulo}-{}-{}",
        std::process::id(),
        std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .map(|d| d.as_nanos())
            .unwrap_or(0)
    ));
    let _ = std::fs::remove_dir_all(&dir);
    std::fs::create_dir_all(&dir).unwrap();
    dir
}

fn escrever_pdf(caminho: &Path) -> PathBuf {
    if let Some(pai) = caminho.parent() {
        std::fs::create_dir_all(pai).unwrap();
    }
    std::fs::write(caminho, b"%PDF-1.7\nconteudo sintetico\n%%EOF\n").unwrap();
    caminho.to_path_buf()
}

#[test]
fn separacao_biblioteca_avulso_e_precedencia() {
    let dir = dir_temp("precedencia");
    let a = escrever_pdf(&dir.join("a.pdf"));
    let b = escrever_pdf(&dir.join("b.pdf"));
    let c = escrever_pdf(&dir.join("c.pdf"));
    let real_a = crate::caminho::canonico(&a).unwrap();
    let real_b = crate::caminho::canonico(&b).unwrap();
    let real_c = crate::caminho::canonico(&c).unwrap();
    let concessoes = EstadoConcessoes::novo();

    concessoes.conceder_avulso_pdf(&a);
    assert_eq!(concessoes.avulsos_pdf(), vec![real_a.clone()]);
    assert!(concessoes.biblioteca_pdf().is_empty());

    concessoes.conceder_biblioteca_pdfs([&a, &b]);
    assert!(concessoes.avulsos_pdf().is_empty(), "biblioteca promove avulso");
    assert!(concessoes.biblioteca_pdf().contains(&real_a));
    assert!(concessoes.biblioteca_pdf().contains(&real_b));

    concessoes.conceder_avulso_pdf(&a);
    assert!(concessoes.avulsos_pdf().is_empty(), "biblioteca não rebaixa para avulso");

    concessoes.conceder_candidato_chat_pdf(&c);
    concessoes.reiniciar_pdf([&b], [&b, &c]);
    assert_eq!(concessoes.biblioteca_pdf(), vec![real_b]);
    assert_eq!(concessoes.avulsos_pdf(), vec![real_c.clone()]);
    assert!(concessoes.eh_candidato_chat_ou_solto(&real_c));

    let _ = std::fs::remove_dir_all(&dir);
}

#[test]
fn ler_pdf_recusa_nao_autorizado_e_finalidade_desconhecida() {
    let dir = dir_temp("recusa");
    let pdf = escrever_pdf(&dir.join("segredo.pdf"));
    let caminho = pdf.to_string_lossy().into_owned();
    let concessoes = EstadoConcessoes::novo();

    for finalidade in [None, Some("leitor"), Some("tutor"), Some("chat-contar")] {
        assert!(
            autorizar_leitura_pdf(&dir, &concessoes, &caminho, Some("s1"), finalidade).is_err(),
            "não autorizado deve recusar em {finalidade:?}"
        );
    }

    concessoes.conceder_biblioteca_pdf(&pdf);
    let erro = autorizar_leitura_pdf(&dir, &concessoes, &caminho, None, Some("outra")).unwrap_err();
    assert!(erro.contains("finalidade"), "erro inesperado: {erro}");

    let _ = std::fs::remove_dir_all(&dir);
}

#[test]
fn biblioteca_vs_avulso_irmaos_no_leitor_e_tutor() {
    let dir = dir_temp("irmaos");
    let bib = escrever_pdf(&dir.join("bib").join("aula.pdf"));
    let irmao_bib = escrever_pdf(&dir.join("bib").join("lista.pdf"));
    let avulso = escrever_pdf(&dir.join("av").join("unico.pdf"));
    let irmao_avulso = escrever_pdf(&dir.join("av").join("extrato.pdf"));
    let concessoes = EstadoConcessoes::novo();

    concessoes.conceder_biblioteca_pdf(&bib);
    crate::janela::registrar_concessao_escolha(&concessoes, "pdf", None, avulso.to_str());

    assert!(autorizar_leitura_pdf(&dir, &concessoes, &bib.to_string_lossy(), None, None).is_ok());
    assert!(autorizar_leitura_pdf(&dir, &concessoes, &irmao_bib.to_string_lossy(), None, None).is_err());
    assert!(autorizar_leitura_pdf(&dir, &concessoes, &irmao_bib.to_string_lossy(), None, Some("tutor")).is_ok());

    assert!(autorizar_leitura_pdf(&dir, &concessoes, &avulso.to_string_lossy(), None, None).is_ok());
    assert!(autorizar_leitura_pdf(&dir, &concessoes, &avulso.to_string_lossy(), None, Some("tutor")).is_ok());
    assert!(autorizar_leitura_pdf(&dir, &concessoes, &irmao_avulso.to_string_lossy(), None, None).is_err());
    assert!(autorizar_leitura_pdf(&dir, &concessoes, &irmao_avulso.to_string_lossy(), None, Some("tutor")).is_err());

    let _ = std::fs::remove_dir_all(&dir);
}

#[test]
fn pdf_so_de_chat_nao_vaza_para_leitor() {
    let dir = dir_temp("chat");
    let escolhido_chat = escrever_pdf(&dir.join("chat").join("anexo.pdf"));
    let irmao_chat = escrever_pdf(&dir.join("chat").join("irmao.pdf"));
    let solto_chat = escrever_pdf(&dir.join("drop").join("solto-chat.pdf"));
    let concessoes = EstadoConcessoes::novo();

    crate::janela::registrar_concessao_escolha(&concessoes, "pdf", Some("chat"), escolhido_chat.to_str());
    let chat_str = escolhido_chat.to_string_lossy().into_owned();
    assert!(autorizar_leitura_pdf(&dir, &concessoes, &chat_str, None, None).is_err());
    assert!(autorizar_leitura_pdf(&dir, &concessoes, &chat_str, None, Some("leitor")).is_err());
    assert!(autorizar_leitura_pdf(&dir, &concessoes, &chat_str, None, Some("chat-contar")).is_ok());
    assert!(crate::janela::validar_pdf_solto_com_concessao(&chat_str, &concessoes).is_err());

    crate::chatpdf::anexar_com_concessao(&dir, "sessao-a", &chat_str, &concessoes).unwrap();
    assert!(autorizar_leitura_pdf(&dir, &concessoes, &chat_str, Some("sessao-a"), None).is_err());
    assert!(autorizar_leitura_pdf(&dir, &concessoes, &chat_str, Some("sessao-a"), Some("tutor")).is_ok());
    assert!(autorizar_leitura_pdf(&dir, &concessoes, &chat_str, Some("sessao-b"), Some("tutor")).is_err());
    assert!(autorizar_leitura_pdf(&dir, &concessoes, &irmao_chat.to_string_lossy(), Some("sessao-a"), Some("tutor")).is_err());

    concessoes.registrar_soltos_reais([&solto_chat]);
    let solto_str = solto_chat.to_string_lossy().into_owned();
    assert!(autorizar_leitura_pdf(&dir, &concessoes, &solto_str, None, None).is_err());
    assert!(autorizar_leitura_pdf(&dir, &concessoes, &solto_str, None, Some("chat-contar")).is_ok());
    crate::chatpdf::anexar_com_concessao(&dir, "sessao-a", &solto_str, &concessoes).unwrap();
    assert!(autorizar_leitura_pdf(&dir, &concessoes, &solto_str, Some("sessao-a"), Some("leitor")).is_err());

    let _ = std::fs::remove_dir_all(&dir);
}

#[test]
fn soltado_e_chat_conceder_exigem_origem_real() {
    let dir = dir_temp("origem-real");
    let sem_drop = escrever_pdf(&dir.join("arbitrario.pdf"));
    let drop_valido = escrever_pdf(&dir.join("drop-ok.pdf"));
    let irmao_drop = escrever_pdf(&dir.join("irmao.pdf"));
    let drop_falso = dir.join("falso.pdf");
    std::fs::write(&drop_falso, b"nao e pdf").unwrap();
    let concessoes = EstadoConcessoes::novo();

    assert!(crate::janela::validar_pdf_solto_com_concessao(&sem_drop.to_string_lossy(), &concessoes).is_err());
    assert!(crate::chatpdf::anexar_com_concessao(&dir, "s1", &sem_drop.to_string_lossy(), &concessoes).is_err());

    concessoes.registrar_soltos_reais([&drop_valido, &drop_falso]);
    assert!(crate::janela::validar_pdf_solto_com_concessao(&drop_falso.to_string_lossy(), &concessoes).is_err());
    assert!(autorizar_leitura_pdf(&dir, &concessoes, &drop_falso.to_string_lossy(), None, None).is_err());

    let validado = crate::janela::validar_pdf_solto_com_concessao(&drop_valido.to_string_lossy(), &concessoes).unwrap();
    assert_eq!(validado.name, "drop-ok.pdf");
    assert!(autorizar_leitura_pdf(&dir, &concessoes, &drop_valido.to_string_lossy(), None, None).is_ok());
    assert!(autorizar_leitura_pdf(&dir, &concessoes, &irmao_drop.to_string_lossy(), None, Some("tutor")).is_err());

    let _ = std::fs::remove_dir_all(&dir);
}

#[test]
fn curso_pdfs_recusa_fora_traversal_prefixo_e_oculta() {
    let dir = dir_temp("cursos");
    let casca = dir.join("casca");
    let vault = dir.join("vault");
    let curso = dir.join("curso");
    let prefixo_falso = dir.join("curso2");
    let fora = dir.join("fora");
    let descoberto = vault.join("Courses").join("Fisica");
    let oculto = vault.join("Courses").join("Oculta");
    let partida = escrever_pdf(&dir.join("partida").join("start.pdf"));

    escrever_pdf(&curso.join("aula.pdf"));
    escrever_pdf(&prefixo_falso.join("segredo.pdf"));
    escrever_pdf(&fora.join("segredo.pdf"));
    escrever_pdf(&descoberto.join("mecanica.pdf"));
    std::fs::write(descoberto.join("_state.md"), "# Fisica").unwrap();
    escrever_pdf(&oculto.join("escondido.pdf"));
    std::fs::write(oculto.join("_state.md"), "# Oculta").unwrap();
    std::fs::create_dir_all(&casca).unwrap();
    std::fs::write(
        casca.join("config.json"),
        json!({
            "vaultPath": vault,
            "courses": [{"id": "c1", "path": curso}],
            "hiddenCourses": ["Oculta"],
        })
        .to_string(),
    )
    .unwrap();

    let casca_str = casca.to_string_lossy();
    let concessoes = EstadoConcessoes::novo();
    assert!(crate::estudo::listar_pdfs_curso_autorizado(&casca_str, None, &fora, &concessoes).is_err());
    assert!(crate::estudo::listar_pdfs_curso_autorizado(&casca_str, None, &prefixo_falso, &concessoes).is_err());
    assert!(crate::estudo::listar_pdfs_curso_autorizado(&casca_str, None, &curso.join("..").join("fora"), &concessoes).is_err());
    assert!(crate::estudo::listar_pdfs_curso_autorizado(&casca_str, None, &oculto, &concessoes).is_err());
    assert!(crate::config::listar_pdfs_autorizados(&casca_str, &fora.to_string_lossy(), &concessoes).is_err());
    assert!(crate::config::listar_pdfs_autorizados(&casca_str, &partida.parent().unwrap().to_string_lossy(), &concessoes).is_err());

    let lista_curso = crate::estudo::listar_pdfs_curso_autorizado(&casca_str, None, &curso, &concessoes).unwrap();
    assert_eq!(lista_curso.len(), 1);
    let lista_desc = crate::estudo::listar_pdfs_curso_autorizado(&casca_str, None, &descoberto, &concessoes).unwrap();
    assert_eq!(lista_desc.len(), 1);
    let lista_part = crate::estudo::listar_pdfs_curso_autorizado(&casca_str, partida.to_str(), partida.parent().unwrap(), &concessoes).unwrap();
    assert_eq!(lista_part.len(), 1);

    let _ = std::fs::remove_dir_all(&dir);
}

#[cfg(unix)]
#[test]
fn symlinks_fora_do_curso_e_livros_nao_sao_concedidos() {
    use std::os::unix::fs::symlink;
    let dir = dir_temp("symlinks");
    let casca = dir.join("casca");
    let curso = dir.join("curso");
    let fora = dir.join("fora");
    let sub_fora = fora.join("sub");
    let dentro = escrever_pdf(&curso.join("aula.pdf"));
    let externo = escrever_pdf(&fora.join("segredo.pdf"));
    escrever_pdf(&sub_fora.join("profundo.pdf"));
    std::fs::create_dir_all(&casca).unwrap();
    std::fs::write(casca.join("config.json"), json!({"courses": [{"id": "c1", "path": curso}]}).to_string()).unwrap();

    symlink(&externo, curso.join("escape.pdf")).unwrap();
    symlink(&sub_fora, curso.join("escape_dir")).unwrap();
    symlink(&fora, curso.join("link_fora")).unwrap();

    let casca_str = casca.to_string_lossy();
    let concessoes = EstadoConcessoes::novo();
    assert!(crate::estudo::listar_pdfs_curso_autorizado(&casca_str, None, &curso.join("link_fora"), &concessoes).is_err());
    let achados = crate::estudo::listar_pdfs_curso_autorizado(&casca_str, None, &curso, &concessoes).unwrap();
    assert_eq!(achados.len(), 1, "links para fora não podem entrar: {achados:?}");
    let achados_cfg = crate::config::listar_pdfs_autorizados(&casca_str, &curso.to_string_lossy(), &concessoes).unwrap();
    assert_eq!(achados_cfg.len(), 1, "config listar_pdfs ignora links para fora: {achados_cfg:?}");
    assert!(concessoes.autorizado_leitor(&crate::caminho::canonico(&dentro).unwrap()));
    assert!(!concessoes.autorizado_leitor(&crate::caminho::canonico(&externo).unwrap()));

    let id_ok = "a".repeat(64);
    let id_link = "b".repeat(64);
    let pasta_ok = casca.join("livros").join(&id_ok);
    escrever_pdf(&pasta_ok.join("livro.pdf"));
    std::fs::write(pasta_ok.join("indice.json"), "{}").unwrap();
    let pasta_link = casca.join("livros").join(&id_link);
    std::fs::create_dir_all(&pasta_link).unwrap();
    symlink(&externo, pasta_link.join("livro.pdf")).unwrap();
    std::fs::write(pasta_link.join("indice.json"), "{}").unwrap();

    crate::estudo::listar_livros_com_concessao(&casca, &concessoes);
    assert!(concessoes.autorizado_leitor(&crate::caminho::canonico(pasta_ok.join("livro.pdf")).unwrap()));
    assert!(!concessoes.autorizado_leitor(&crate::caminho::canonico(&externo).unwrap()));

    let _ = std::fs::remove_dir_all(&dir);
}

#[test]
fn free_material_gravar_exige_confinamento_no_dir_host() {
    let dir = dir_temp("free-confinamento");
    let host = dir.join("host");
    let forjado = dir.join("forjado");
    std::fs::create_dir_all(&host).unwrap();
    std::fs::create_dir_all(&forjado).unwrap();
    let concessoes = EstadoConcessoes::novo();
    let pdf_b64 = crate::base64_codificar(b"%PDF-1.7\nmaterial livre\n");

    let falso = crate::livre::gravar_material_com_concessao(&host, &forjado, "sessao-1", "Falso.pdf", &pdf_b64, &concessoes).unwrap();
    assert!(!concessoes.autorizado_leitor(&crate::caminho::canonico(&falso.path).unwrap()));

    let real = crate::livre::gravar_material_com_concessao(&host, &host, "sessao-1", "Ok.pdf", &pdf_b64, &concessoes).unwrap();
    assert!(concessoes.autorizado_leitor(&crate::caminho::canonico(&real.path).unwrap()));

    let _ = std::fs::remove_dir_all(&dir);
}

#[test]
fn carregar_do_disco_e_filtrar_estado() {
    let dir = dir_temp("estado");
    let casca = dir.join("casca");
    let partida = escrever_pdf(&dir.join("partida").join("start.pdf"));
    let irmao_partida = escrever_pdf(&dir.join("partida").join("vizinho.pdf"));
    let livre_ok = escrever_pdf(&casca.join("free").join("s1").join("materials").join("Mat.pdf"));
    let fora_livre = escrever_pdf(&dir.join("fora-livre.pdf"));
    let painel_antigo = escrever_pdf(&dir.join("painel").join("old.pdf"));
    let irmao_painel = escrever_pdf(&dir.join("painel").join("outro.pdf"));
    let ataque = escrever_pdf(&dir.join("ataque.pdf"));
    let so_chat = escrever_pdf(&dir.join("so-chat.pdf"));
    let so_chat_persistido = escrever_pdf(&dir.join("so-chat-persistido.pdf"));
    let drop_nao_validado = escrever_pdf(&dir.join("drop-nao-validado.pdf"));
    let id_livro = "c".repeat(64);
    let livro_ok = escrever_pdf(&casca.join("livros").join(&id_livro).join("livro.pdf"));
    std::fs::write(casca.join("livros").join(&id_livro).join("indice.json"), "{}").unwrap();

    let estado_disco = json!({
        "pdfs": [{"path": painel_antigo, "page": 2}],
        "free": {
            "sessions": {
                "s1": {"materials": [{"path": livre_ok}, {"path": fora_livre}]}
            }
        }
    });
    std::fs::write(casca.join("estado.json"), estado_disco.to_string()).unwrap();

    let concessoes = EstadoConcessoes::novo();
    carregar_do_disco(&concessoes, &casca, partida.to_str());
    concessoes.conceder_candidato_chat_pdf(&so_chat);
    concessoes.conceder_candidato_chat_pdf(&so_chat_persistido);
    crate::chatpdf::anexar_com_concessao(&casca, "s1", &so_chat_persistido.to_string_lossy(), &concessoes).unwrap();
    concessoes.registrar_soltos_reais([&drop_nao_validado]);

    assert!(autorizar_leitura_pdf(&casca, &concessoes, &partida.to_string_lossy(), None, None).is_ok());
    assert!(autorizar_leitura_pdf(&casca, &concessoes, &irmao_partida.to_string_lossy(), None, Some("tutor")).is_ok());
    assert!(autorizar_leitura_pdf(&casca, &concessoes, &livro_ok.to_string_lossy(), None, None).is_ok());
    assert!(autorizar_leitura_pdf(&casca, &concessoes, &livre_ok.to_string_lossy(), None, None).is_ok());
    assert!(autorizar_leitura_pdf(&casca, &concessoes, &fora_livre.to_string_lossy(), None, None).is_err());
    assert!(autorizar_leitura_pdf(&casca, &concessoes, &painel_antigo.to_string_lossy(), None, None).is_ok());
    assert!(autorizar_leitura_pdf(&casca, &concessoes, &irmao_painel.to_string_lossy(), None, Some("tutor")).is_err());

    let anterior = json!({
        "pdfs": [{"path": "/desaparecido/preservado.pdf", "page": 1}],
        "courseStates": {"c1": {"pdfs": [{"path": "/desaparecido/curso.pdf"}]}},
        "bounds": {"x": 10, "y": 20, "width": 800, "height": 600},
        "miniBounds": {"x": 5, "y": 5, "width": 300, "height": 200},
        "miniAlwaysOnTop": true
    })
    .to_string();
    let entrante = json!({
        "pdfs": [
            null,
            {"path": painel_antigo, "page": 3},
            {"path": "/desaparecido/preservado.pdf", "page": 1},
            {"path": ataque, "page": 1},
            {"path": so_chat, "page": 1},
            {"path": so_chat_persistido, "page": 1},
            {"path": drop_nao_validado, "page": 1},
            {"path": ""}
        ],
        "courseStates": {
            "c1": {"pdfs": [{"path": "/desaparecido/curso.pdf"}, {"path": ataque}]}
        },
        "free": {
            "sessions": {"s1": {"pdfs": [{"path": livre_ok}, {"path": ataque}]}}
        },
        "bounds": {"x": 10, "y": 20, "width": 800, "height": 600}
    })
    .to_string();

    let filtrado_texto = filtrar_pdfs_no_estado(&entrante, &anterior, &concessoes).unwrap();
    let filtrado: Value = serde_json::from_str(&filtrado_texto).unwrap();
    let pdfs = filtrado["pdfs"].as_array().unwrap();
    assert!(pdfs[0].is_null(), "slot nulo preservado");
    assert_eq!(pdfs.len(), 4, "ataque, chat e drop não validado removidos: {pdfs:?}");
    assert_eq!(filtrado["courseStates"]["c1"]["pdfs"].as_array().unwrap().len(), 1);
    assert_eq!(filtrado["free"]["sessions"]["s1"]["pdfs"].as_array().unwrap().len(), 1);
    let (mini_bounds, mini_topo) = crate::geometria::mini_do_estado(&anterior);
    let com_mini = crate::geometria::mesclar_mini_no_estado(&filtrado_texto, mini_bounds, mini_topo).unwrap();
    let final_json: Value = serde_json::from_str(&com_mini).unwrap();
    assert_eq!(final_json["bounds"]["width"], 800);
    assert_eq!(final_json["miniBounds"]["width"].as_f64(), Some(300.0));
    assert_eq!(final_json["miniAlwaysOnTop"], true);

    let _ = std::fs::remove_dir_all(&dir);
}
