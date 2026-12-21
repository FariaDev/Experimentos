//! Documentos efêmeros da impressão nativa servidos pelo esquema interno
//! `mesa-print`. A página embrulho nasce só no comando `casca_mesa_imprimir`,
//! fica endereçada por token aleatório de 128 bits e sai do registro ao fim da
//! captura; isto substitui a navegação `data:` sem ligar `webview-data-url`
//! para nenhuma webview do aplicativo.

use std::collections::HashMap;
use std::sync::{Arc, Mutex};

/// Páginas embrulho da impressão em memória, endereçadas por token de
/// 128 bits e servidas só pelo esquema interno `mesa-print`.
#[derive(Clone, Default)]
pub(crate) struct DocumentosImpressao {
    paginas: Arc<Mutex<HashMap<String, String>>>,
}

impl DocumentosImpressao {
    pub fn novo() -> Self {
        Self::default()
    }

    /// Guarda a página e devolve o host aleatório do documento. O token
    /// mantém o documento inatingível pela janela principal, que não tem
    /// comando para criar nem enumerar estes hosts.
    pub fn guardar(&self, pagina: String) -> Result<String, String> {
        let mut bytes = [0u8; 16];
        getrandom::fill(&mut bytes).map_err(|_| {
            "casca_mesa_imprimir: não foi possível gerar o token da página.".to_string()
        })?;
        let token: String = bytes.iter().map(|byte| format!("{byte:02x}")).collect();
        let mut paginas = self.paginas.lock().map_err(|_| {
            "casca_mesa_imprimir: trava envenenada; esperado registro íntegro.".to_string()
        })?;
        paginas.insert(token.clone(), pagina);
        Ok(token)
    }

    fn ler(&self, token: &str) -> Option<String> {
        self.paginas.lock().ok()?.get(token).cloned()
    }

    pub(crate) fn remover(&self, token: &str) {
        if let Ok(mut paginas) = self.paginas.lock() {
            paginas.remove(token);
        }
    }
}

fn token_impressao_valido(token: &str) -> bool {
    token.len() == 32
        && token
            .bytes()
            .all(|byte| byte.is_ascii_hexdigit() && !byte.is_ascii_uppercase())
}

pub(crate) fn url_documento_impressao(token: &str) -> String {
    format!("mesa-print://{token}/index.html")
}

/// O manipulador do esquema `mesa-print`: serve uma página embrulho já
/// validada pelo comando da impressão. Diferente de ligar `webview-data-url`,
/// isto não autoriza navegação `data:` em nenhuma webview; o CSP fecha o
/// documento para script, rede, objetos e formulários.
pub(crate) fn responder_impressao(
    documentos: &DocumentosImpressao,
    pedido: tauri::http::Request<Vec<u8>>,
) -> tauri::http::Response<Vec<u8>> {
    let uri = pedido.uri();
    let host = uri.host().unwrap_or("");
    let pagina = if token_impressao_valido(host)
        && (uri.path() == "/index.html" || uri.path() == "/")
    {
        documentos.ler(host)
    } else {
        None
    };
    let (status, corpo) = match pagina {
        Some(html) => (tauri::http::StatusCode::OK, html.into_bytes()),
        None => (
            tauri::http::StatusCode::NOT_FOUND,
            "não encontrado".as_bytes().to_vec(),
        ),
    };
    tauri::http::Response::builder()
        .status(status)
        .header(tauri::http::header::CONTENT_TYPE, "text/html; charset=utf-8")
        .header(
            tauri::http::header::CONTENT_SECURITY_POLICY,
            "default-src 'none'; img-src data:; style-src 'unsafe-inline'; \
             script-src 'none'; connect-src 'none'; object-src 'none'; \
             base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
        )
        .body(corpo)
        .expect("resposta vazia do protocolo mesa-print")
}

#[cfg(test)]
mod test_impressao_documentos {
    use super::{responder_impressao, url_documento_impressao, DocumentosImpressao};

    #[test]
    fn url_da_impressao_usa_protocolo_interno_nunca_data_url() {
        let token = "0123456789abcdef0123456789abcdef";
        let url = url_documento_impressao(token);
        assert_eq!(url, "mesa-print://0123456789abcdef0123456789abcdef/index.html");
        assert!(!url.starts_with("data:"), "regressão R4-12: sem data URL: {url}");
        let url_parseada: tauri::Url = url.parse().expect("URL de protocolo customizado válida");
        assert_eq!(url_parseada.scheme(), "mesa-print");
        assert_eq!(url_parseada.host_str(), Some(token));
    }

    #[test]
    fn protocolo_impressao_serve_so_o_token_guardado_e_com_csp_fechado() {
        let documentos = DocumentosImpressao::novo();
        let token = documentos
            .guardar("<html>embrulho</html>".to_string())
            .expect("token aleatório do sistema");
        assert_eq!(token.len(), 32);
        assert!(token.bytes().all(|b| b.is_ascii_hexdigit() && !b.is_ascii_uppercase()));

        let pedido = tauri::http::Request::builder()
            .uri(url_documento_impressao(&token))
            .body(Vec::new())
            .expect("pedido do protocolo");
        let resposta = responder_impressao(&documentos, pedido);
        assert_eq!(resposta.status(), tauri::http::StatusCode::OK);
        assert_eq!(resposta.body().as_slice(), b"<html>embrulho</html>");
        let csp = resposta
            .headers()
            .get(tauri::http::header::CONTENT_SECURITY_POLICY)
            .and_then(|valor| valor.to_str().ok())
            .expect("CSP da página de impressão");
        assert!(csp.contains("default-src 'none'"), "{csp}");
        assert!(csp.contains("img-src data:"), "{csp}");
        assert!(csp.contains("script-src 'none'"), "{csp}");

        documentos.remover(&token);
        let pedido = tauri::http::Request::builder()
            .uri(url_documento_impressao(&token))
            .body(Vec::new())
            .expect("pedido depois da remoção");
        assert_eq!(
            responder_impressao(&documentos, pedido).status(),
            tauri::http::StatusCode::NOT_FOUND,
            "documento efêmero sai do registro depois da captura"
        );
    }

    #[test]
    fn protocolo_impressao_recusa_host_desconhecido_malformado_e_caminho_fora_do_indice() {
        let documentos = DocumentosImpressao::novo();
        for uri in [
            "mesa-print://00000000000000000000000000000000/index.html",
            "mesa-print://0123456789abcdef0123456789abcde/index.html",
            "mesa-print://0123456789abcdef0123456789abcdef/outra.html",
        ] {
            let pedido = tauri::http::Request::builder()
                .uri(uri)
                .body(Vec::new())
                .expect("pedido de recusa");
            assert_eq!(
                responder_impressao(&documentos, pedido).status(),
                tauri::http::StatusCode::NOT_FOUND,
                "{uri}"
            );
        }
    }
}
