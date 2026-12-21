//! Guarda de remetente dos comandos sensíveis (F1/M2, equivalente Rust do
//! `trustedMainSender` da 1.5.3, `desk/main.cjs:105`).
//!
//! O Tauri 2.13 não expõe `senderFrame` para comandos de app; o que dá para
//! conferir sem confiar em payload do renderer é o rótulo da webview e a URL
//! atual dela (`Webview::label()`/`Webview::url()`). Fail-closed: só a janela
//! `principal` com origem local do app passa. `mesa-activity://`, `mesa-ggb://`,
//! `mesa-print://`, outros http(s), URL vazia ou erro de leitura são recusados.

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

/// Regra pura: `rotulo == "principal"` e URL atual na origem local do app
/// (`tauri://localhost`, `http(s)://tauri.localhost` ou a `devUrl`
/// `http://127.0.0.1:1420`). Qualquer outra combinação falha fechado.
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
    let url = tauri::Url::parse(url_atual).map_err(|erro| {
        format!("{comando}: remetente recusado: URL atual {url_atual:?} inválida ({erro}).")
    })?;
    if !origem_local_app(&url) {
        return Err(format!(
            "{comando}: remetente recusado: URL atual {url_atual:?} fora da origem local do app."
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
            "{comando}: remetente recusado: URL atual indisponível para o rótulo {rotulo:?} ({erro})."
        )
    })?;
    remetente_permitido(rotulo, url.as_str(), comando)
}

#[cfg(test)]
mod testes {
    use super::*;

    #[test]
    fn aceita_principal_nas_origens_locais_do_app() {
        for url in [
            "tauri://localhost",
            "tauri://localhost/",
            "tauri://localhost/casca.html?tema=claro#inicio",
            "http://tauri.localhost/casca.html",
            "https://tauri.localhost/casca.html",
            "http://127.0.0.1:1420/",
            "http://127.0.0.1:1420/casca.html?x=1",
        ] {
            assert!(
                remetente_permitido("principal", url, "casca_primeira_preparar").is_ok(),
                "origem local do app deve passar: {url:?}"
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
}
