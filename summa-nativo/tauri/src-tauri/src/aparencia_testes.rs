use super::*;

fn hex((r, g, b): (u8, u8, u8)) -> String {
    format!("#{:02x}{:02x}{:02x}", r, g, b)
}

#[test]
fn fundo_e_escuro_so_no_tema_dark_e_claro_nos_demais_como_a_fiel() {
    /* `desk-state-host.cjs:49`: theme === 'dark' ? '#191919' : '#f7f7f7'. */
    assert_eq!(hex(cor_de_fundo("dark")), "#191919");
    assert_eq!(hex(cor_de_fundo("light")), "#f7f7f7");
    assert_eq!(hex(cor_de_fundo("auto")), "#f7f7f7", "auto cai no claro como o literal fiel");
    assert_eq!(hex(cor_de_fundo("system")), "#f7f7f7");
    assert_eq!(hex(cor_de_fundo("roxo")), "#f7f7f7");
    assert_eq!(hex(cor_de_fundo("")), "#f7f7f7");
}

#[test]
fn variante_segue_tema_acento_e_o_sistema_no_auto_como_icon_variant() {
    /* `app-icon-host.cjs:67-70`. */
    assert_eq!(variante_icone("light", "graphite", true), VarianteIcone::LightGraphite);
    assert_eq!(variante_icone("light", "violet", true), VarianteIcone::LightViolet);
    assert_eq!(variante_icone("dark", "graphite", false), VarianteIcone::DarkGraphite);
    assert_eq!(variante_icone("dark", "violet", false), VarianteIcone::DarkViolet);
    assert_eq!(variante_icone("auto", "violet", true), VarianteIcone::DarkViolet);
    assert_eq!(variante_icone("auto", "violet", false), VarianteIcone::LightViolet);
    assert_eq!(variante_icone("system", "graphite", true), VarianteIcone::DarkGraphite);
    assert_eq!(variante_icone("system", "graphite", false), VarianteIcone::LightGraphite);
    for accent in ["graphite", "roxo", "", "Violet", "../violet"] {
        assert_eq!(
            variante_icone("light", accent, false),
            VarianteIcone::LightGraphite,
            "qualquer acento que não seja violet usa grafite: {accent:?}"
        );
    }
    assert_eq!(variante_icone("roxo", "violet", true), VarianteIcone::LightViolet);
}

#[test]
fn modo_tingido_ou_transparente_do_macos_e_os_dois_prefixos_da_fiel() {
    /* `app-icon-host.cjs:54-57`. */
    assert!(modo_tingido_icones("TintedLight"));
    assert!(modo_tingido_icones("TintedDark"));
    assert!(modo_tingido_icones("ClearLight"));
    assert!(modo_tingido_icones("ClearDark"));
    assert!(!modo_tingido_icones("Regular"));
    assert!(!modo_tingido_icones(""));
    assert!(!modo_tingido_icones("tintedLight"));
}

#[test]
fn no_macos_o_dock_troca_so_quando_a_variante_muda_e_o_pacote_restaura_o_bundle() {
    /* `app-icon-host.cjs:95-113`; espelha `tests/app-icon-host.test.mjs:70-96`. */
    let mac = "darwin";
    let (acao, estado) = decisao_icone(mac, "light", "graphite", false, "Regular", "", true);
    assert_eq!(acao, AcaoIcone::AplicarNoDock(VarianteIcone::LightGraphite));
    assert_eq!(estado, "light-graphite");
    let (acao, estado) = decisao_icone(mac, "light", "graphite", false, "Regular", &estado, true);
    assert_eq!((acao, estado.as_str()), (AcaoIcone::Nenhuma, "light-graphite"), "mesma variante não repete");
    let (acao, estado) = decisao_icone(mac, "light", "violet", false, "Regular", &estado, true);
    assert_eq!((acao, estado.as_str()), (AcaoIcone::AplicarNoDock(VarianteIcone::LightViolet), "light-violet"));
    let (acao, estado) = decisao_icone(mac, "dark", "graphite", false, "Regular", &estado, true);
    assert_eq!((acao, estado.as_str()), (AcaoIcone::RestaurarPacoteNoDock, "package"),
        "dark-graphite é a variante do pacote: o Dock volta ao ícone do bundle");
    let (acao, estado) = decisao_icone(mac, "dark", "graphite", false, "Regular", &estado, true);
    assert_eq!((acao, estado.as_str()), (AcaoIcone::Nenhuma, "package"));
    let (acao, estado) = decisao_icone(mac, "dark", "violet", false, "Regular", &estado, true);
    assert_eq!((acao, estado.as_str()), (AcaoIcone::AplicarNoDock(VarianteIcone::DarkViolet), "dark-violet"));
    let (acao, estado) = decisao_icone(mac, "dark", "graphite", false, "Regular", &estado, true);
    assert_eq!((acao, estado.as_str()), (AcaoIcone::RestaurarPacoteNoDock, "package"));
}

#[test]
fn no_macos_comecar_no_pacote_nao_chama_o_dock_e_tingido_restaura_depois_de_png() {
    /* `app-icon-host.cjs:98-107`; espelha `tests/app-icon-host.test.mjs:84-121`. */
    let mac = "macos";
    let (acao, estado) = decisao_icone(mac, "dark", "graphite", false, "Regular", "", true);
    assert_eq!((acao, estado.as_str()), (AcaoIcone::Nenhuma, "package"),
        "começar no pacote não chama setIcon e marca package");
    let (acao, estado) = decisao_icone(mac, "dark", "violet", false, "Regular", &estado, true);
    assert_eq!((acao, estado.as_str()), (AcaoIcone::AplicarNoDock(VarianteIcone::DarkViolet), "dark-violet"));
    let (acao, estado) = decisao_icone(mac, "light", "violet", false, "TintedLight", &estado, true);
    assert_eq!((acao, estado.as_str()), (AcaoIcone::RestaurarPacoteNoDock, "package"),
        "modo tingido depois de um PNG volta ao pacote");
    let (acao, estado) = decisao_icone(mac, "light", "violet", false, "ClearDark", &estado, true);
    assert_eq!((acao, estado.as_str()), (AcaoIcone::Nenhuma, "package"));
    let (acao, estado) = decisao_icone(mac, "light", "violet", false, "Regular", &estado, true);
    assert_eq!((acao, estado.as_str()), (AcaoIcone::AplicarNoDock(VarianteIcone::LightViolet), "light-violet"),
        "Regular com um PNG volta a aplicar o PNG");
    let (acao, estado) = decisao_icone(mac, "light", "violet", false, "TintedLight", "", true);
    assert_eq!((acao, estado.as_str()), (AcaoIcone::Nenhuma, "package"),
        "começar já tingido não chama o Dock");
}

#[test]
fn no_windows_a_janela_recebe_o_png_256_ate_a_variante_do_pacote_e_o_tema_do_macos_nao_conta() {
    /* `app-icon-host.cjs:108-115`: o ramo do pacote/tingido é só darwin. */
    let win = "win32";
    let (acao, estado) = decisao_icone(win, "light", "violet", false, "TintedLight", "", true);
    assert_eq!((acao, estado.as_str()), (AcaoIcone::AplicarNaJanela(VarianteIcone::LightViolet), "light-violet"));
    let (acao, estado) = decisao_icone(win, "light", "violet", false, "TintedLight", &estado, true);
    assert_eq!((acao, estado.as_str()), (AcaoIcone::Nenhuma, "light-violet"), "mesma variante não repete no Windows");
    let (acao, estado) = decisao_icone(win, "dark", "graphite", false, "Regular", &estado, true);
    assert_eq!((acao, estado.as_str()), (AcaoIcone::AplicarNaJanela(VarianteIcone::DarkGraphite), "dark-graphite"),
        "no Windows dark-graphite aplica o PNG 256, não restaura pacote");
    let (acao, estado) = decisao_icone(win, "auto", "violet", true, "Regular", &estado, true);
    assert_eq!((acao, estado.as_str()), (AcaoIcone::AplicarNaJanela(VarianteIcone::DarkViolet), "dark-violet"));
    let (acao, estado) = decisao_icone(win, "auto", "violet", true, "Regular", &estado, true);
    assert_eq!((acao, estado.as_str()), (AcaoIcone::Nenhuma, "dark-violet"));
    let (acao, estado) = decisao_icone(win, "light", "graphite", false, "Regular", "", false);
    assert_eq!((acao, estado.as_str()), (AcaoIcone::Nenhuma, ""),
        "sem janela viva não aplica nem marca como aplicado, como o win falso da fiel");
}

#[test]
fn no_linux_o_save_nao_tem_efeito_como_o_apply_da_fiel() {
    for plataforma in ["linux", "freebsd", ""] {
        let (acao, estado) = decisao_icone(plataforma, "dark", "violet", false, "Regular", "", true);
        assert_eq!((acao, estado.as_str()), (AcaoIcone::Nenhuma, ""), "plataforma {plataforma:?}");
    }
}

#[test]
fn icone_inicial_espelha_startup_window_icon_da_fiel() {
    /* `desk/app-icon-host.cjs:23-30`: win32 -> mesa.ico; linux com a
       variante compacta presente -> integral-dark-graphite-256.png;
       linux sem ela e as demais plataformas -> mesa-1024.png. */
    assert_eq!(startup_icone("win32", true), IconeInicial::MesaIco);
    assert_eq!(startup_icone("win32", false), IconeInicial::MesaIco);
    assert_eq!(startup_icone("windows", true), IconeInicial::MesaIco);
    assert_eq!(startup_icone("linux", true), IconeInicial::IntegralDarkGraphite256);
    assert_eq!(startup_icone("linux", false), IconeInicial::Mesa1024);
    assert_eq!(startup_icone("darwin", true), IconeInicial::Mesa1024);
    assert_eq!(startup_icone("macos", true), IconeInicial::Mesa1024);
    assert_eq!(startup_icone("freebsd", true), IconeInicial::Mesa1024);
}

#[test]
fn tema_e_acento_do_boot_segue_a_carga_saneada_e_o_tema_forcado() {
    /* `desk/src/boot-host.mts:113-121` + `desk/state-adapter.cjs:92-96`:
       `sanitizeState` + `deskLayout` (tema inválido/ausente -> auto;
       acento fora de violet -> graphite); `desk/main.cjs:181` usa o
       `state.theme` já carregado. O `?tema=` do harness vence o salvo. */
    assert_eq!(tema_e_acento_do_boot(None, None), ("auto".to_string(), "graphite".to_string()));
    assert_eq!(
        tema_e_acento_do_boot(Some("{lixo"), None),
        ("auto".to_string(), "graphite".to_string())
    );
    assert_eq!(
        tema_e_acento_do_boot(Some(r#"{"theme":"dark","accent":"violet"}"#), None),
        ("dark".to_string(), "violet".to_string())
    );
    assert_eq!(
        tema_e_acento_do_boot(Some(r#"{"theme":"light","accent":"graphite"}"#), None),
        ("light".to_string(), "graphite".to_string())
    );
    assert_eq!(
        tema_e_acento_do_boot(Some(r#"{"theme":"roxo","accent":"roxo"}"#), None),
        ("auto".to_string(), "graphite".to_string())
    );
    assert_eq!(
        tema_e_acento_do_boot(Some(r#"{"theme":"dark","accent":"violet"}"#), Some("claro")),
        ("light".to_string(), "violet".to_string())
    );
    assert_eq!(
        tema_e_acento_do_boot(Some(r#"{"theme":"light","accent":"violet"}"#), Some("escuro")),
        ("dark".to_string(), "violet".to_string())
    );
    assert_eq!(
        tema_e_acento_do_boot(Some(r#"{"theme":"light"}"#), Some("roxo")),
        ("light".to_string(), "graphite".to_string())
    );
}

#[test]
fn auto_reaplica_o_icone_quando_o_tema_do_sistema_muda_como_o_updated_da_fiel() {
    /* `desk/main.cjs:175-177`: `systemDark` lê `nativeTheme.shouldUseDarkColors`
       e `nativeTheme.on('updated')` chama `appIcon.apply(win, state.accent, state.theme)`. */
    let (acao, estado) = decisao_icone("darwin", "auto", "violet", false, "Regular", "", true);
    assert_eq!(
        (acao, estado.as_str()),
        (AcaoIcone::AplicarNoDock(VarianteIcone::LightViolet), "light-violet")
    );
    let (acao, depois) = decisao_icone("darwin", "auto", "violet", true, "Regular", &estado, true);
    assert_eq!(
        (acao, depois.as_str()),
        (AcaoIcone::AplicarNoDock(VarianteIcone::DarkViolet), "dark-violet")
    );
    let (acao, fixo) = decisao_icone("darwin", "light", "violet", true, "Regular", "light-violet", true);
    assert_eq!(
        (acao, fixo.as_str()),
        (AcaoIcone::Nenhuma, "light-violet"),
        "tema fixo não muda com o tema do sistema"
    );
}

#[test]
fn icones_do_pacote_embutidos_decodificam_como_startup_window_icon() {
    /* `desk/app-icon-host.cjs:23-30,83`: `mesa.ico` (Windows), a variante
       compacta `integral-dark-graphite-256.png` (Linux) e `mesa-1024.png`
       (fallback) são os três arquivos do `startupWindowIcon`. */
    let ico = decodificar_ico(MESA_ICO).expect("mesa.ico");
    assert_eq!((ico.largura, ico.altura), (256, 256), "maior entrada do mesa.ico");
    assert_eq!(ico.rgba.len(), 256 * 256 * 4);
    let compacto = decodificar_png(bytes_janela(VarianteIcone::DarkGraphite)).expect("compacto");
    assert_eq!((compacto.largura, compacto.altura), (256, 256));
    assert_eq!(ico.rgba, compacto.rgba, "a entrada 256 do mesa.ico é o PNG compacto da variante");
    let grande = decodificar_png(MESA_1024_PNG).expect("mesa-1024.png");
    assert_eq!((grande.largura, grande.altura), (1024, 1024));
    assert_eq!(grande.rgba.len(), 1024 * 1024 * 4);
}

#[test]
fn os_oito_pngs_embutidos_decodificam_nas_dimensoes_das_variantes() {
    let todas = [
        VarianteIcone::LightGraphite,
        VarianteIcone::DarkGraphite,
        VarianteIcone::LightViolet,
        VarianteIcone::DarkViolet,
    ];
    for variante in todas {
        let dock = decodificar_png(bytes_dock(variante)).expect("dock png");
        assert_eq!((dock.largura, dock.altura), (512, 512), "dock {}", variante.id());
        assert_eq!(dock.rgba.len(), 512 * 512 * 4);
        let janela = decodificar_png(bytes_janela(variante)).expect("256 png");
        assert_eq!((janela.largura, janela.altura), (256, 256), "janela {}", variante.id());
        assert_eq!(janela.rgba.len(), 256 * 256 * 4);
    }
}

#[test]
fn diagnostico_de_aparencia_so_sai_pelo_diag_gate_de_debug() {
    /* A 1.5.3 não tem log nesses pontos (ver RESULTADO-LOGS-DEBUG.md §2):
       todo diagnóstico de `aparencia.rs` passa pelo `diag!` de `lib.rs`, que
       só imprime com `SUMMA_NATIVO_DEBUG=1`. Sem a troca (eprintln! direto)
       este teste fica vermelho. */
    let fonte = include_str!("aparencia.rs");
    assert!(!fonte.contains("eprintln!"), "aparencia.rs não pode chamar eprintln! direto; use diag!");
    let diagnosticos = fonte.matches("diag!(").count();
    assert_eq!(diagnosticos, 10, "todos os diagnósticos de aparencia.rs passam por diag! ({diagnosticos})");
    assert!(include_str!("lib.rs").contains("macro_rules! diag"), "diag! é o gate único em lib.rs");
}
