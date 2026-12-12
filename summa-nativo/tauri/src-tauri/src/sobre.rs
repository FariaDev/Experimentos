//! Fatos do painel "Componentes" do Sobre no porte Tauri (DECISÃO D29):
//! espelho dos programas e GETs que o host fiel roda em `desk/components.cjs`
//! (`xournalVersion`, `systemNodeVersion`) e em `desk/src/agents/opencode-version.cjs`
//! (`readOpenCodeVersionSync`), mais o `xournalLatest` de `desk/updater-check.cjs`
//! (página `releases/latest` com redirect manual; API como reserva). O
//! renderer consome só `{rows}`; versão mal lida devolve vazio (desconhecida,
//! nunca inventada) — o estado e os textos são decisão do núcleo fiel e do
//! shim `atualizador-componentes-shim.mjs`.

/// A página pública da última release do Xournal++ (informativa; o app não
/// atualiza o Xournal++). Constante de `desk/updater-core.cjs`.
const XOURNAL_SITE_URL: &str = "https://github.com/xournalpp/xournalpp/releases/latest";
/// A reserva pela API (mesmo espírito do `XOURNAL_RELEASES_URL` fiel).
const XOURNAL_API_URL: &str = "https://api.github.com/repos/xournalpp/xournalpp/releases/latest";

/** Os fatos do OpenCode para a linha do painel: achado no caminho e a versão lida dele. */
#[derive(Debug, Clone, serde::Serialize)]
pub struct FatosOpencodeSobre {
    pub encontrado: bool,
    pub versao: String,
}

/// O `CFBundleShortVersionString` de um `Info.plist` em texto: o `<string>`
/// que segue a chave, aparado; sem a chave (ou sem o par), vazio.
fn extrair_versao_plist(texto: &str) -> String {
    let Some(depois_da_chave) = texto.split("CFBundleShortVersionString").nth(1) else {
        return String::new();
    };
    let Some(depois_da_tag) = depois_da_chave.split("<string>").nth(1) else {
        return String::new();
    };
    depois_da_tag
        .split("</string>")
        .next()
        .map(str::trim)
        .unwrap_or("")
        .to_string()
}

/// O `.app` do alvo no macOS: quem já termina em `.app` fica como está
/// (o `xournalVersion` fiel só anexa quando falta).
fn caminho_alvo_app(alvo: &str) -> String {
    if alvo.ends_with(".app") {
        alvo.to_string()
    } else {
        format!("{alvo}.app")
    }
}

/// Roda um programa de versão com prazo e teto de saída: o texto que saiu
/// até o prazo vale (como no `readOpenCodeVersionSync` fiel); spawn que
/// falha devolve vazio. Saída cortada no teto de bytes (4096 na fiel).
fn rodar_versao_com_prazo(programa: &str, args: &[&str], prazo_ms: u64, teto_bytes: usize) -> String {
    use std::io::Read;
    use std::process::{Command, Stdio};

    let mut filho = match Command::new(programa)
        .args(args)
        .stdin(Stdio::null())
        .stdout(Stdio::piped())
        .stderr(Stdio::null())
        .spawn()
    {
        Ok(filho) => filho,
        Err(_) => return String::new(),
    };
    let mut stdout = filho.stdout.take().expect("stdout capturado acima");
    let leitor = std::thread::spawn(move || {
        let mut bytes = Vec::new();
        let mut bloco = [0u8; 1024];
        loop {
            match stdout.read(&mut bloco) {
                Ok(0) | Err(_) => break,
                Ok(lidos) => {
                    bytes.extend_from_slice(&bloco[..lidos]);
                    if bytes.len() >= teto_bytes {
                        bytes.truncate(teto_bytes);
                        break;
                    }
                }
            }
        }
        bytes
    });
    let prazo = std::time::Instant::now() + std::time::Duration::from_millis(prazo_ms);
    loop {
        match filho.try_wait() {
            Ok(Some(_)) => break,
            Ok(None) if std::time::Instant::now() < prazo => {
                std::thread::sleep(std::time::Duration::from_millis(25));
            }
            _ => {
                let _ = filho.kill();
                let _ = filho.wait();
                break;
            }
        }
    }
    match leitor.join() {
        Ok(bytes) => String::from_utf8_lossy(&bytes).trim().to_string(),
        Err(_) => String::new(),
    }
}

/// A versão instalada do Xournal++ no alvo que o shim resolveu: no macOS,
/// o `CFBundleShortVersionString` do `Info.plist` do `.app`; fora dele, o
/// `<alvo> --version`. Alvo vazio ou ilegível devolve vazio (desconhecida).
#[tauri::command]
pub fn casca_xournal_versao(alvo: String) -> String {
    let alvo = alvo.trim();
    if alvo.is_empty() {
        return String::new();
    }
    #[cfg(target_os = "macos")]
    {
        let plist = std::path::Path::new(&caminho_alvo_app(alvo)).join("Contents/Info.plist");
        return std::fs::read_to_string(plist)
            .map(|texto| extrair_versao_plist(&texto))
            .unwrap_or_default();
    }
    #[cfg(not(target_os = "macos"))]
    {
        if !std::path::Path::new(alvo).exists() {
            return String::new();
        }
        rodar_versao_com_prazo(alvo, &["--version"], 8000, 4096)
    }
}

/// Os fatos do OpenCode do painel: o binário que o porte já detecta no
/// caminho (`opencode_no_caminho`, o mesmo da B.6) e a versão lida dele
/// com `opencode --version` (3 s, como o síncrono fiel). Sem binário,
/// `encontrado: false` e versão vazia — a linha vira "não instalado".
#[tauri::command]
pub async fn casca_opencode_fatos() -> FatosOpencodeSobre {
    tauri::async_runtime::spawn_blocking(|| {
        let binario = crate::config::opencode_no_caminho();
        if binario.is_empty() {
            return FatosOpencodeSobre {
                encontrado: false,
                versao: String::new(),
            };
        }
        FatosOpencodeSobre {
            encontrado: true,
            versao: rodar_versao_com_prazo(&binario, &["--version"], 3000, 4096),
        }
    })
    .await
    .unwrap_or_else(|erro| FatosOpencodeSobre {
        encontrado: false,
        versao: {
            let _ = erro;
            String::new()
        },
    })
}

/// O `Location` do GET manual-redirect em `releases/latest` (o
/// `defaultFetchPage` fiel, 10 s): só o cabeçalho interessa; sem redirect
/// com Location, o erro nomeia o recebido e o esperado.
async fn buscar_localizacao_ultima(url: &str) -> Result<String, String> {
    crate::garantir_provedor_rustls();
    let cliente = reqwest::Client::builder()
        .redirect(reqwest::redirect::Policy::none())
        .timeout(std::time::Duration::from_secs(10))
        .user_agent("summa")
        .build()
        .map_err(|erro| format!("casca_xournal_ultima_pagina: {erro}"))?;
    let resposta = cliente
        .get(url)
        .header(reqwest::header::ACCEPT, "text/html")
        .send()
        .await
        .map_err(|erro| format!("casca_xournal_ultima_pagina: {erro}"))?;
    let status = resposta.status().as_u16();
    let location = resposta
        .headers()
        .get(reqwest::header::LOCATION)
        .and_then(|valor| valor.to_str().ok())
        .unwrap_or("")
        .to_string();
    if (300..400).contains(&status) && !location.is_empty() {
        Ok(location)
    } else {
        Err(format!(
            "casca_xournal_ultima_pagina: recebido HTTP {status} sem Location útil; \
             esperado 301/302 com Location em /xournalpp/xournalpp/releases/tag/vX.Y.Z."
        ))
    }
}

/// O corpo do GET JSON da reserva (o `defaultFetchJson` fiel, 10 s):
/// HTTP de erro recusa nomeado; o `tag_name` quem lê é o shim, como na fiel.
async fn buscar_json_ultimo(url: &str) -> Result<String, String> {
    crate::garantir_provedor_rustls();
    let cliente = reqwest::Client::builder()
        .timeout(std::time::Duration::from_secs(10))
        .user_agent("summa")
        .build()
        .map_err(|erro| format!("casca_xournal_ultima_json: {erro}"))?;
    let resposta = cliente
        .get(url)
        .header(reqwest::header::ACCEPT, "application/json")
        .send()
        .await
        .map_err(|erro| format!("casca_xournal_ultima_json: {erro}"))?;
    if !resposta.status().is_success() {
        return Err(format!(
            "casca_xournal_ultima_json: recebido HTTP {}; esperado 200 com o JSON da release.",
            resposta.status().as_u16()
        ));
    }
    resposta
        .text()
        .await
        .map_err(|erro| format!("casca_xournal_ultima_json: {erro}"))
}

/// A última do Xournal++ pela página: o `Location` cru do redirect
/// (o shim valida origem/repositório/tag, como o `releaseFromRedirect` fiel).
#[tauri::command]
pub async fn casca_xournal_ultima_pagina() -> Result<String, String> {
    buscar_localizacao_ultima(XOURNAL_SITE_URL).await
}

/// A última do Xournal++ pela API: o corpo JSON cru (o shim lê o `tag_name`).
#[tauri::command]
pub async fn casca_xournal_ultima_json() -> Result<String, String> {
    buscar_json_ultimo(XOURNAL_API_URL).await
}

#[cfg(test)]
mod test_sobre {
    use super::{
        buscar_json_ultimo, buscar_localizacao_ultima, caminho_alvo_app, casca_xournal_versao,
        extrair_versao_plist, rodar_versao_com_prazo,
    };
    use std::io::{Read, Write};
    use std::net::TcpListener;

    #[test]
    fn plist_le_a_versao_curta() {
        let plist = "<dict><key>CFBundleShortVersionString</key>\n<string>1.2.5</string></dict>";
        assert_eq!(extrair_versao_plist(plist), "1.2.5");
    }

    #[test]
    fn plist_sem_chave_ou_sem_string_devolve_vazio() {
        assert_eq!(extrair_versao_plist("<dict></dict>"), "");
        assert_eq!(extrair_versao_plist("<key>CFBundleShortVersionString</key>"), "");
        assert_eq!(extrair_versao_plist(""), "");
    }

    #[test]
    fn versao_xournal_sem_alvo_devolve_vazio() {
        assert_eq!(casca_xournal_versao(String::new()), "");
        assert_eq!(casca_xournal_versao("  ".to_string()), "");
    }

    #[test]
    fn rodar_versao_com_prazo_spawn_que_falha_devolve_vazio() {
        assert_eq!(
            rodar_versao_com_prazo("/caminho/que/nao/existe-summa", &["--version"], 500, 4096),
            ""
        );
    }

    #[cfg(unix)]
    #[test]
    fn rodar_versao_com_prazo_le_a_saida_aparada() {
        assert_eq!(
            rodar_versao_com_prazo("/bin/echo", &["--version"], 3000, 4096),
            "--version"
        );
    }

    #[test]
    fn alvo_app_so_anexa_quando_falta() {
        assert_eq!(caminho_alvo_app("/Applications/Xournal++.app"), "/Applications/Xournal++.app");
        assert_eq!(caminho_alvo_app("/opt/Xournal++"), "/opt/Xournal++.app");
    }

    /// Fixture HTTP local (sem rede externa): a página responde o redirect
    /// da tag e a API responde o JSON, como o GitHub real.
    #[test]
    fn ultima_pagina_e_json_da_fixture_local() {
        let listener = TcpListener::bind("127.0.0.1:0").expect("bind da fixture");
        let porta = listener.local_addr().expect("porta da fixture").port();
        let servidor = std::thread::spawn(move || {
            for _ in 0..2 {
                let (mut fluxo, _) = listener.accept().expect("aceitar fixture");
                let mut pedido = [0u8; 4096];
                let lidos = fluxo.read(&mut pedido).expect("ler pedido da fixture");
                let texto = String::from_utf8_lossy(&pedido[..lidos]);
                let corpo = "{\"tag_name\":\"v1.2.7\"}";
                let resposta = if texto.starts_with("GET /api/") {
                    format!("HTTP/1.1 200 OK\r\nContent-Type: application/json\r\nContent-Length: {}\r\nConnection: close\r\n\r\n{corpo}", corpo.len())
                } else {
                    "HTTP/1.1 302 Found\r\nLocation: /xournalpp/xournalpp/releases/tag/v1.2.7\r\nContent-Length: 0\r\nConnection: close\r\n\r\n".to_string()
                };
                fluxo.write_all(resposta.as_bytes()).expect("responder fixture");
            }
        });
        let base = format!("http://127.0.0.1:{porta}");
        let pagina = tauri::async_runtime::block_on(buscar_localizacao_ultima(&format!("{base}/xournalpp/xournalpp/releases/latest")));
        let json = tauri::async_runtime::block_on(buscar_json_ultimo(&format!("{base}/api/releases/latest")));
        servidor.join().expect("fixture terminou");
        assert_eq!(pagina.expect("redirect da fixture"), "/xournalpp/xournalpp/releases/tag/v1.2.7");
        assert_eq!(json.expect("json da fixture"), "{\"tag_name\":\"v1.2.7\"}");
    }
}
