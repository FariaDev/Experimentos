//! Guarda de remetente dos comandos sensíveis de IPC/ACL (F1/M2, F2/A3+M3 e
//! F3/A1, equivalente Rust do `trustedMainSender` da 1.5.3, `desk/main.cjs:105`).
//!
//! O Tauri 2.13 não expõe `senderFrame` para comandos de app; o que dá para
//! conferir sem confiar em payload do renderer é o rótulo da webview
//! (`Webview::label()`) e a URL atual do frame principal (`Webview::url()`).
//! Fail-closed: só a janela `principal` na origem local do app passa.
//! `mesa-activity://`, `mesa-ggb://`, `mesa-print://`, outros http(s), URL
//! vazia, URL inválida ou erro de leitura da URL são recusados.
//!
//! Um iframe `srcdoc` same-origin herda a URL e passa por esta guarda; o
//! limite é conhecido e coberto pelo contrato curado (c)+(d) de cada comando.

/// Origens locais aceitas da janela `principal`: o protocolo do app nos três
/// SOs e a `devUrl` do `tauri.conf.json` (`http://127.0.0.1:1420`).
fn origem_local_app(url: &tauri::Url) -> bool {
    let sem_credenciais = url.username().is_empty() && url.password().is_none();
    if !sem_credenciais {
        return false;
    }
    matches!(
        (url.scheme(), url.host_str(), url.port()),
        ("tauri", Some("localhost"), None)
            | ("http" | "https", Some("tauri.localhost"), None)
            | ("http", Some("127.0.0.1"), Some(1420))
    )
}

/// Regra pura, fail-closed: `rotulo == "principal"` e URL atual na origem
/// local do app (`tauri://localhost`, `http(s)://tauri.localhost` ou a
/// `devUrl` `http://127.0.0.1:1420`). Qualquer outra combinação falha fechado.
pub(crate) fn remetente_permitido(
    rotulo: &str,
    url_atual: &str,
    comando: &str,
) -> Result<(), String> {
    if rotulo != "principal" {
        return Err(format!(
            "{comando}: remetente recusado: rótulo {rotulo:?}; esperado \"principal\"."
        ));
    }
    if url_atual.trim().is_empty() {
        return Err(format!(
            "{comando}: remetente recusado: URL vazia (rótulo {rotulo:?}, URL atual {url_atual:?}); esperado a origem local do app."
        ));
    }
    let url = tauri::Url::parse(url_atual).map_err(|erro| {
        format!(
            "{comando}: remetente recusado: URL inválida (rótulo {rotulo:?}, URL atual {url_atual:?}: {erro}); esperado a origem local do app."
        )
    })?;
    if !origem_local_app(&url) {
        return Err(format!(
            "{comando}: remetente recusado: URL atual {url_atual:?} fora da origem local do app (rótulo {rotulo:?})."
        ));
    }
    Ok(())
}

/// Lê rótulo e URL da webview que invocou o comando e aplica
/// `remetente_permitido`. Erro ao consultar a URL recusa o comando.
pub(crate) fn garantir_remetente(
    webview: &tauri::Webview<tauri::Wry>,
    comando: &str,
) -> Result<(), String> {
    let rotulo = webview.label();
    let url = webview.url().map_err(|erro| {
        format!(
            "{comando}: remetente recusado: URL atual indisponível para o rótulo {rotulo:?} ({erro}); esperado a origem local do app."
        )
    })?;
    remetente_permitido(rotulo, url.as_str(), comando)
}

#[cfg(test)]
mod testes {
    use super::*;

    const COMANDO: &str = "casca_curso_material_gravar";

    #[test]
    fn aceita_principal_nas_origens_locais_do_app() {
        for url in [
            "tauri://localhost",
            "tauri://localhost/",
            "tauri://localhost/casca.html?tema=claro#inicio",
            "tauri://localhost/index.html#/livre",
            "http://tauri.localhost/",
            "http://tauri.localhost/casca.html",
            "http://tauri.localhost/index.html",
            "https://tauri.localhost/",
            "https://tauri.localhost/casca.html",
            "http://127.0.0.1:1420/",
            "http://127.0.0.1:1420/casca.html?x=1",
            "http://127.0.0.1:1420/index.html?x=1#y",
        ] {
            assert!(
                remetente_permitido("principal", url, "casca_primeira_preparar").is_ok(),
                "origem local do app deve passar: {url:?}"
            );
            assert!(
                remetente_permitido("principal", url, COMANDO).is_ok(),
                "origem {url:?} devia ser aceita"
            );
        }
    }

    #[test]
    fn recusa_rotulo_diferente_de_principal() {
        for rotulo in [
            "",
            "Principal",
            "principal ",
            "mesa-sidechat",
            "summa-mesa-impressao",
            "summa-material-impressao",
            "main",
        ] {
            let erro = remetente_permitido(
                rotulo,
                "tauri://localhost/casca.html",
                "casca_primeira_preparar",
            )
            .unwrap_err();
            assert!(erro.contains("casca_primeira_preparar"), "{erro}");
            assert!(erro.contains("remetente recusado"), "{erro}");
            assert!(erro.contains("principal"), "{erro}");
        }
    }

    #[test]
    fn recusa_outra_janela_mesmo_na_origem_do_app() {
        for rotulo in [
            "mesa-sidechat",
            "",
            "principal ",
            "main",
            "summa-material-impressao",
        ] {
            let erro = remetente_permitido(rotulo, "tauri://localhost/", COMANDO).unwrap_err();
            assert!(erro.contains(COMANDO), "{erro}");
            assert!(erro.contains("remetente recusado"), "{erro}");
            assert!(erro.contains("principal"), "{erro}");
        }
    }

    #[test]
    fn recusa_origens_fora_do_app_fail_closed() {
        for url in [
            "",
            "   ",
            "nao-e-url",
            "about:blank",
            "file:///etc/passwd",
            "tauri://evil.localhost/",
            "tauri://localhost.evil.com/",
            "tauri://localhost:1420/",
            "tauri://localhost.evil.com/casca.html",
            "http://localhost:1420/",
            "http://127.0.0.1/",
            "http://127.0.0.1:1421/",
            "https://127.0.0.1:1420/",
            "http://tauri.localhost:8080/",
            "http://tauri.localhost.evil.com/",
            "https://evil.com/http://tauri.localhost/",
            "http://tauri.localhost@evil.com/",
            "http://user@tauri.localhost/",
            "mesa-activity://abc/index.html",
            "mesa-ggb://abc/index.html",
            "mesa-print://doc/index.html",
        ] {
            let erro =
                remetente_permitido("principal", url, "casca_primeira_preparar").unwrap_err();
            assert!(erro.contains("remetente recusado"), "url {url:?}: {erro}");
            assert!(
                erro.contains("casca_primeira_preparar"),
                "url {url:?}: {erro}"
            );
        }
    }

    #[test]
    fn recusa_schemes_custom_hosts_e_portas_estranhas() {
        for url in [
            "mesa-activity://localhost/",
            "mesa-ggb://localhost/x",
            "mesa-print://localhost/",
            "file:///Users/exemplo/index.html",
            "https://localhost/",
            "http://localhost:1420/",
            "http://127.0.0.1:1421/",
            "http://127.0.0.1/",
            "http://tauri.localhost:8080/",
            "https://tauri.localhost:444/",
            "http://tauri.localhost.exemplo.com/",
            "http://exemplo.com/",
            "https://exemplo.com/",
            "tauri://localhost:80/",
            "tauri://exemplo.com/",
            "about:blank",
            "data:text/html,oi",
        ] {
            let erro = remetente_permitido("principal", url, COMANDO).unwrap_err();
            assert!(erro.contains("remetente recusado"), "{url:?}: {erro}");
            assert!(erro.contains("origem local do app"), "{url:?}: {erro}");
        }
    }

    #[test]
    fn recusa_url_vazia_invalida_e_com_credenciais() {
        let vazia = remetente_permitido("principal", "   ", COMANDO).unwrap_err();
        assert!(vazia.contains("URL vazia"), "{vazia}");
        let invalida = remetente_permitido("principal", "nao e url", COMANDO).unwrap_err();
        assert!(invalida.contains("URL inválida"), "{invalida}");
        for url in [
            "http://usuario@tauri.localhost/",
            "http://usuario:senha@tauri.localhost/",
            "http://usuario@127.0.0.1:1420/",
        ] {
            let erro = remetente_permitido("principal", url, COMANDO).unwrap_err();
            assert!(erro.contains("remetente recusado"), "{url:?}: {erro}");
        }
    }

    #[test]
    fn casca_primeira_preparar_aplica_garantir_remetente_antes_de_preparar() {
        let fonte = include_str!("config.rs");
        let inicio = fonte
            .find("pub fn casca_primeira_preparar(")
            .expect("comando casca_primeira_preparar presente em config.rs");
        let corpo = &fonte[inicio..];
        let fim = corpo.find("\n}").expect("fim da função");
        let corpo = &corpo[..fim];
        let pos_guarda = corpo
            .find("garantir_remetente(&webview, \"casca_primeira_preparar\")")
            .unwrap_or_else(|| panic!("guarda de remetente ausente: {corpo}"));
        let pos_preparar = corpo
            .find("preparar_pasta(")
            .expect("chamada a preparar_pasta presente");
        assert!(
            pos_guarda < pos_preparar,
            "a guarda deve ser a primeira instrução antes de validar/criar: {corpo}"
        );
    }

    #[test]
    fn comandos_da_f2_chamam_guarda_e_nao_recebem_caminho_livre() {
        let livre = include_str!("livre.rs");
        let promocao = include_str!("promocao.rs");
        for (fonte, comando) in [
            (livre, "casca_curso_material_gravar"),
            (livre, "casca_curso_material_apagar"),
            (promocao, "casca_livre_material_copiar"),
        ] {
            let inicio = fonte
                .find(&format!("pub fn {comando}("))
                .unwrap_or_else(|| panic!("comando {comando} ausente"));
            let assinatura_fim = fonte[inicio..]
                .find('{')
                .map(|i| inicio + i)
                .unwrap_or(fonte.len());
            let assinatura = &fonte[inicio..assinatura_fim];
            assert!(
                !assinatura.contains("dir_casca") && !assinatura.contains("dir_curso"),
                "{comando}: assinatura ainda aceita caminho livre: {assinatura}"
            );
            assert!(
                assinatura.contains("webview"),
                "{comando}: assinatura sem a webview injetada: {assinatura}"
            );
            assert!(
                assinatura.contains("curso_id"),
                "{comando}: assinatura sem curso_id: {assinatura}"
            );
            let corpo_fim = fonte[inicio..]
                .find('}')
                .map(|i| inicio + i)
                .unwrap_or(fonte.len());
            let corpo = &fonte[inicio..corpo_fim];
            assert!(
                corpo.contains("garantir_remetente(&webview, comando)"),
                "{comando}: não chama garantir_remetente como primeira guarda"
            );
        }
    }

    #[test]
    fn comandos_da_f3_diario_chamam_guarda_e_nao_recebem_caminho_livre() {
        let diario = include_str!("promocao_diario.rs");
        let promocao = include_str!("promocao.rs");
        for comando in [
            "casca_livre_diario_abrir",
            "casca_livre_diario_marcar",
            "casca_livre_diario_restaurar",
            "casca_livre_diario_concluir",
            "casca_livre_diarios_listar",
        ] {
            let inicio = diario
                .find(&format!("pub fn {comando}("))
                .unwrap_or_else(|| panic!("comando {comando} ausente em promocao_diario.rs"));
            let assinatura_fim = diario[inicio..]
                .find('{')
                .map(|i| inicio + i)
                .unwrap_or(diario.len());
            let assinatura = &diario[inicio..assinatura_fim];
            for proibido in ["dir_casca", "dirCasca", "caminho", "ArquivoDiario", "plano"] {
                assert!(
                    !assinatura.contains(proibido),
                    "{comando}: assinatura ainda aceita {proibido}: {assinatura}"
                );
            }
            for obrigatorio in ["estado: tauri::State", "webview: tauri::Webview"] {
                assert!(
                    assinatura.contains(obrigatorio),
                    "{comando}: assinatura sem {obrigatorio}: {assinatura}"
                );
            }
            if comando == "casca_livre_diario_abrir" {
                assert!(
                    assinatura.contains("token: String") && assinatura.contains("arquivos: Vec<RotuloDiario>"),
                    "{comando}: esperado token e Vec<RotuloDiario>: {assinatura}"
                );
            } else if comando == "casca_livre_diarios_listar" {
                assert!(
                    !assinatura.contains("token"),
                    "{comando}: listar não recebe token: {assinatura}"
                );
            } else {
                assert!(
                    assinatura.contains("token: String"),
                    "{comando}: assinatura sem token: {assinatura}"
                );
            }
            let corpo_fim = diario[inicio..]
                .find("\n}\n")
                .map(|i| inicio + i)
                .unwrap_or(diario.len());
            let corpo = &diario[inicio..corpo_fim];
            let pos_guarda = corpo
                .find("garantir_remetente(&webview, comando)")
                .unwrap_or_else(|| panic!("{comando}: não chama garantir_remetente: {corpo}"));
            let pos_estado = corpo
                .find("casca_dir_do_estado(&estado, comando)")
                .unwrap_or_else(|| panic!("{comando}: não lê o diretório do estado do host: {corpo}"));
            assert!(
                pos_guarda < pos_estado,
                "{comando}: a guarda de remetente deve vir antes do estado/leitura de disco: {corpo}"
            );
        }
        let inicio = promocao
            .find("pub struct RotuloDiario")
            .expect("RotuloDiario presente em promocao.rs");
        let fim = promocao[inicio..].find('}').map(|i| inicio + i).unwrap_or(promocao.len());
        let campos = &promocao[inicio..fim];
        assert!(campos.contains("pub rotulo: String"), "{campos}");
        assert!(!campos.contains("caminho"), "RotuloDiario não pode carregar caminho: {campos}");
        assert!(!promocao.contains("ArquivoDiario"), "ArquivoDiario antigo deveria ter saído");
    }

    /// Recorta só a lista de parâmetros da assinatura do comando, entre o
    /// parêntese de abertura e o de fechamento correspondente.
    fn parametros_do_comando<'a>(fonte: &'a str, comando: &str) -> &'a str {
        let inicio = fonte
            .find(&format!("pub fn {comando}("))
            .unwrap_or_else(|| panic!("comando {comando} ausente"));
        let abre = fonte[inicio..]
            .find('(')
            .map(|i| inicio + i)
            .unwrap_or_else(|| panic!("comando {comando} sem parêntese de abertura"));
        let mut profundidade = 0usize;
        let mut fim = None;
        for (deslocamento, caractere) in fonte[abre..].char_indices() {
            match caractere {
                '(' => profundidade += 1,
                ')' => {
                    profundidade -= 1;
                    if profundidade == 0 {
                        fim = Some(abre + deslocamento);
                        break;
                    }
                }
                _ => {}
            }
        }
        let fim = fim.unwrap_or_else(|| panic!("comando {comando} sem parêntese de fechamento"));
        &fonte[abre + 1..fim]
    }

    #[test]
    fn comandos_da_f4_chamam_guarda_e_nao_recebem_campos_livres_antigos() {
        let pacote = include_str!("pacote.rs");
        for (comando, proibidos, esperados) in [
            (
                "casca_pacote_preparar",
                vec!["runtime", "materiais_dir", "estudo_dir", "curso_nome"],
                vec!["estado", "concessoes", "arquivo", "pasta_destino", "nome"],
            ),
            (
                "casca_pacote_importar",
                vec!["runtime", "materiais_dir", "estudo_dir", "curso_nome"],
                vec!["estado", "concessoes", "estado_pacote", "arquivo", "pasta_destino", "nome"],
            ),
            (
                "casca_pacote_exportar",
                vec!["runtime", "materiais_dir", "estudo_dir", "curso_nome"],
                vec!["estado", "concessoes", "pasta_destino", "nome_arquivo", "curso_id", "incluir_conversas"],
            ),
        ] {
            let inicio = pacote
                .find(&format!("pub fn {comando}("))
                .unwrap_or_else(|| panic!("comando {comando} ausente em pacote.rs"));
            let assinatura_fim = pacote[inicio..]
                .find('{')
                .map(|i| inicio + i)
                .unwrap_or(pacote.len());
            let assinatura = &pacote[inicio..assinatura_fim];
            assert!(assinatura.contains("webview"), "{comando}: sem webview: {assinatura}");
            for campo in &proibidos {
                assert!(
                    !assinatura.contains(*campo),
                    "{comando}: assinatura ainda aceita campo livre {campo}: {assinatura}"
                );
            }
            for campo in &esperados {
                assert!(
                    assinatura.contains(&format!("{campo}:")),
                    "{comando}: assinatura sem {campo}: {assinatura}"
                );
            }
            let corpo_fim = pacote[inicio..]
                .find('}')
                .map(|i| inicio + i)
                .unwrap_or(pacote.len());
            let corpo = &pacote[inicio..corpo_fim];
            assert!(
                corpo.contains(&format!("garantir_remetente(&webview, \"{comando}\")")),
                "{comando}: não chama garantir_remetente como primeira guarda"
            );
        }
        let copia = include_str!("copia.rs");
        let inicio = copia
            .find("pub fn casca_copia_config_gravar(")
            .expect("comando casca_copia_config_gravar presente em copia.rs");
        let assinatura_fim = copia[inicio..]
            .find('{')
            .map(|i| inicio + i)
            .unwrap_or(copia.len());
        let assinatura = &copia[inicio..assinatura_fim];
        assert!(assinatura.contains("webview") && assinatura.contains("concessoes"));
        assert!(assinatura.contains("runtime") && assinatura.contains("texto"));
        let corpo_fim = copia[inicio..]
            .find('}')
            .map(|i| inicio + i)
            .unwrap_or(copia.len());
        let corpo = &copia[inicio..corpo_fim];
        assert!(
            corpo.contains("garantir_remetente(&webview, \"casca_copia_config_gravar\")"),
            "casca_copia_config_gravar sem guarda de remetente"
        );
    }

    #[test]
    fn comandos_da_f5_chamam_guarda_como_primeira_instrucao_e_nao_recebem_destino_livre() {
        let adocao = include_str!("adocao.rs");
        for (comando, campo_extra) in [
            ("casca_adocao_ler_loja_pacote", "nome"),
            ("casca_adocao_conversa_dentro", "arquivo"),
            ("casca_adocao_ler_conversa_pacote", "arquivo"),
        ] {
            let inicio = adocao
                .find(&format!("pub fn {comando}("))
                .unwrap_or_else(|| panic!("comando {comando} ausente em adocao.rs"));
            let assinatura_fim = adocao[inicio..]
                .find('{')
                .map(|i| inicio + i)
                .unwrap_or(adocao.len());
            let assinatura = &adocao[inicio..assinatura_fim];
            assert!(
                assinatura.contains("estado_pacote: tauri::State<'_, EstadoPacote>"),
                "{comando}: sem EstadoPacote do host: {assinatura}"
            );
            assert!(assinatura.contains("webview"), "{comando}: sem webview: {assinatura}");
            assert!(assinatura.contains("import_id: String"), "{comando}: sem import_id: {assinatura}");
            assert!(
                assinatura.contains(&format!("{campo_extra}: String")),
                "{comando}: sem {campo_extra}: {assinatura}"
            );
            assert!(
                !assinatura.contains("destino"),
                "{comando}: assinatura ainda aceita destino livre: {assinatura}"
            );
            let abre = inicio
                + adocao[inicio..]
                    .find('{')
                    .expect("corpo do comando sem chave");
            let guarda = format!("crate::remetente::garantir_remetente(&webview, \"{comando}\")?;");
            let pos_guarda = adocao[abre + 1..]
                .find(&guarda)
                .map(|i| abre + 1 + i)
                .unwrap_or_else(|| panic!("{comando}: sem {guarda}"));
            let antes_da_guarda = &adocao[abre + 1..pos_guarda];
            assert!(
                antes_da_guarda.trim().is_empty(),
                "{comando}: a guarda de remetente deve ser a primeira instrução; veio antes: {antes_da_guarda:?}"
            );
        }
        for (funcao, esperados) in [
            ("ler_loja_pacote", vec!["estado_pacote: &EstadoPacote", "import_id: &str", "nome: &str"]),
            ("conversa_dentro", vec!["estado_pacote: &EstadoPacote", "import_id: &str", "arquivo: &str"]),
            ("ler_conversa_pacote", vec!["estado_pacote: &EstadoPacote", "import_id: &str", "arquivo: &str"]),
        ] {
            let inicio = adocao
                .find(&format!("pub(crate) fn {funcao}("))
                .unwrap_or_else(|| panic!("núcleo {funcao} ausente em adocao.rs"));
            let assinatura_fim = adocao[inicio..]
                .find('{')
                .map(|i| inicio + i)
                .unwrap_or(adocao.len());
            let assinatura = &adocao[inicio..assinatura_fim];
            assert!(
                !assinatura.contains("destino: &str"),
                "{funcao}: núcleo ainda aceita destino livre: {assinatura}"
            );
            for esperado in esperados {
                assert!(
                    assinatura.contains(esperado),
                    "{funcao}: assinatura sem {esperado}: {assinatura}"
                );
            }
        }
    }

    #[test]
    fn comandos_da_f6a_promocao_chamam_guarda_primeiro_e_nao_recebem_plano_ou_caminho_livre() {
        let promocao = include_str!("promocao.rs");
        let alvos = include_str!("promocao_alvos.rs");
        let lib = include_str!("lib.rs");
        let comandos = [
            (promocao, "promocao.rs", "casca_livre_promover_preparar", "preparar_em"),
            (promocao, "promocao.rs", "casca_livre_promover_plano", "plano_em"),
            (promocao, "promocao.rs", "casca_livre_promover_commit", "commit_em"),
            (promocao, "promocao.rs", "casca_livre_promover_desfazer", "desfazer_em"),
            (promocao, "promocao.rs", "casca_livre_promover_esquecer", "esquecer_em"),
            (promocao, "promocao.rs", "casca_livre_promover_legado", "legado_em"),
            (alvos, "promocao_alvos.rs", "casca_livre_promover_conferir", "conferir_em"),
            (alvos, "promocao_alvos.rs", "casca_livre_promover_devolver", "devolver_em"),
        ];
        for (fonte, arquivo, comando, nucleo) in comandos {
            let inicio = fonte
                .find(&format!("pub fn {comando}("))
                .unwrap_or_else(|| panic!("{arquivo}: comando {comando} ausente"));
            let corpo_inicio = fonte[inicio..]
                .find('{')
                .map(|i| inicio + i)
                .unwrap_or_else(|| panic!("{arquivo}: {comando} sem corpo"));
            let assinatura = &fonte[inicio..corpo_inicio];
            let parametros = parametros_do_comando(fonte, comando);
            assert!(
                !parametros.contains(&format!("pub fn {comando}")),
                "{comando}: recorte de parâmetros inclui o nome da função: {parametros}"
            );
            for obrigatorio in [
                "estado: tauri::State<'_, crate::EstadoConfig>",
                "webview: tauri::Webview",
                "token: String",
            ] {
                if comando == "casca_livre_promover_preparar" {
                    continue;
                }
                assert!(
                    parametros.contains(obrigatorio),
                    "{comando}: assinatura sem {obrigatorio}: {assinatura}"
                );
            }
            if comando == "casca_livre_promover_preparar" {
                for obrigatorio in [
                    "estado: tauri::State<'_, crate::EstadoConfig>",
                    "concessoes: tauri::State<'_, crate::concessoes::EstadoConcessoes>",
                    "webview: tauri::Webview",
                    "sessao_id: String",
                    "parent_dir: String",
                    "nome_pasta_base: String",
                    "materiais: Vec<MaterialPlano>",
                ] {
                    assert!(
                        parametros.contains(obrigatorio),
                        "{comando}: assinatura sem {obrigatorio}: {assinatura}"
                    );
                }
                for proibido in [
                    "dir_casca",
                    "dirCasca",
                    "dir_curso",
                    "caminho",
                    "token",
                    "plano",
                    "staging_path",
                    "materiais_dir",
                    "estudo_dir",
                ] {
                    assert!(
                        !parametros.contains(proibido),
                        "{comando}: assinatura aceita {proibido}: {parametros}"
                    );
                }
            } else {
                for proibido in [
                    "dir_casca",
                    "dirCasca",
                    "dir_curso",
                    "caminho",
                    "plano",
                    "parent_dir",
                    "parentDir",
                    "sessao_id",
                    "sessaoId",
                    "staging",
                    "materiais",
                    "folder",
                    "materiais_dir",
                    "estudo_dir",
                ] {
                    assert!(
                        !parametros.contains(proibido),
                        "{comando}: assinatura aceita {proibido}: {parametros}"
                    );
                }
            }
            let pos_guarda = fonte[corpo_inicio..]
                .find("crate::remetente::garantir_remetente(&webview, comando)?;")
                .map(|i| corpo_inicio + i)
                .unwrap_or_else(|| panic!("{comando}: não chama garantir_remetente"));
            let prefixo = fonte[corpo_inicio + 1..pos_guarda].trim();
            assert_eq!(
                prefixo,
                format!("let comando = \"{comando}\";"),
                "{comando}: a guarda de remetente deve ser a primeira instrução depois de `let comando`"
            );
            let pos_estado = fonte[corpo_inicio..]
                .find("crate::casca_dir_do_estado(&estado, comando)?;")
                .map(|i| corpo_inicio + i)
                .unwrap_or_else(|| panic!("{comando}: não lê o diretório do estado do host"));
            assert!(
                pos_guarda < pos_estado,
                "{comando}: a guarda deve vir antes do estado/leitura de disco"
            );
            let pos_nucleo = fonte[corpo_inicio..]
                .find(&format!("{nucleo}("))
                .map(|i| corpo_inicio + i)
                .unwrap_or_else(|| panic!("{comando}: não chama o núcleo {nucleo}"));
            assert!(
                pos_estado < pos_nucleo,
                "{comando}: núcleo {nucleo} deve receber o diretório derivado do estado"
            );
        }
        // O recorte por parênteses olha só os parâmetros: o nome da função
        // `casca_livre_promover_plano` não reprova, mas um parâmetro `plano`
        // real continua sendo pego.
        let sintetica = "pub fn casca_livre_promover_plano(\
            estado: tauri::State<'_, crate::EstadoConfig>, \
            webview: tauri::Webview, token: String) -> Result<(), String>";
        let params_sinteticos = parametros_do_comando(sintetica, "casca_livre_promover_plano");
        assert_eq!(
            params_sinteticos,
            "estado: tauri::State<'_, crate::EstadoConfig>, webview: tauri::Webview, token: String"
        );
        assert!(
            !params_sinteticos.contains("plano"),
            "nome da função não pode contaminar os parâmetros: {params_sinteticos}"
        );
        let com_proibido = "pub fn casca_livre_promover_plano(\
            estado: tauri::State<'_, crate::EstadoConfig>, plano: String) -> Result<(), String>";
        assert!(
            parametros_do_comando(com_proibido, "casca_livre_promover_plano").contains("plano"),
            "parâmetro plano real deve ser detectado"
        );
        for registro in [
            "promocao::casca_livre_promover_preparar,",
            "promocao::casca_livre_promover_plano,",
            "promocao::casca_livre_promover_commit,",
            "promocao::casca_livre_promover_desfazer,",
            "promocao::casca_livre_promover_esquecer,",
            "promocao::casca_livre_promover_legado,",
            "promocao_alvos::casca_livre_promover_conferir,",
            "promocao_alvos::casca_livre_promover_devolver,",
        ] {
            assert!(lib.contains(registro), "lib.rs sem {registro}");
        }
    }

    #[test]
    fn comando_f6b_listar_planos_chama_guarda_primeiro_e_nao_recebe_caminho_livre() {
        let promocao = include_str!("promocao.rs");
        let lib = include_str!("lib.rs");
        let comando = "casca_livre_promover_listar";
        let inicio = promocao
            .find(&format!("pub fn {comando}("))
            .unwrap_or_else(|| panic!("comando {comando} ausente em promocao.rs"));
        let corpo_inicio = promocao[inicio..]
            .find('{')
            .map(|i| inicio + i)
            .unwrap_or_else(|| panic!("{comando} sem corpo"));
        let assinatura = &promocao[inicio..corpo_inicio];
        for obrigatorio in [
            "estado: tauri::State<'_, crate::EstadoConfig>",
            "webview: tauri::Webview",
        ] {
            assert!(
                assinatura.contains(obrigatorio),
                "{comando}: assinatura sem {obrigatorio}: {assinatura}"
            );
        }
        for proibido in [
            "dir_casca",
            "dirCasca",
            "token",
            "plano",
            "caminho",
            "parent_dir",
            "sessao_id",
            "staging",
        ] {
            assert!(
                !assinatura.contains(proibido),
                "{comando}: assinatura aceita {proibido}: {assinatura}"
            );
        }
        let pos_guarda = promocao[corpo_inicio..]
            .find("crate::remetente::garantir_remetente(&webview, comando)?;")
            .map(|i| corpo_inicio + i)
            .unwrap_or_else(|| panic!("{comando}: não chama garantir_remetente"));
        let prefixo = promocao[corpo_inicio + 1..pos_guarda].trim();
        assert_eq!(
            prefixo,
            format!("let comando = \"{comando}\";"),
            "{comando}: a guarda de remetente deve ser a primeira instrução depois de `let comando`"
        );
        let pos_estado = promocao[corpo_inicio..]
            .find("crate::casca_dir_do_estado(&estado, comando)?;")
            .map(|i| corpo_inicio + i)
            .unwrap_or_else(|| panic!("{comando}: não lê o diretório do estado do host"));
        assert!(
            pos_guarda < pos_estado,
            "{comando}: a guarda deve vir antes do estado/leitura de disco"
        );
        let pos_nucleo = promocao[corpo_inicio..]
            .find("listar_planos_em(Path::new(&dir_host))")
            .map(|i| corpo_inicio + i)
            .unwrap_or_else(|| panic!("{comando}: não chama o núcleo listar_planos_em"));
        assert!(
            pos_estado < pos_nucleo,
            "{comando}: núcleo listar_planos_em deve receber o diretório derivado do estado"
        );
        assert!(
            lib.contains("promocao::casca_livre_promover_listar,"),
            "lib.rs sem promocao::casca_livre_promover_listar,"
        );
    }
}
