//! Captura nativa da impressão do executor (B.11 fatia 11, DECISÃO nº 6):
//! o rasterizador em canvas do WebKit contamina o canvas com qualquer SVG
//! que tenha `foreignObject` (medido na sonda do porte: retângulo sem
//! foreignObject extrai limpo; o mínimo e o documento real com
//! foreignObject lançam "The operation is insecure") — então o SVG
//! serializado pelo impressor JS vai a uma WKWebView escondida e volta
//! como PNG de `takeSnapshot`, em base64 sem prefixo, como o
//! `screenshot.data` do host fiel. O tamanho em CSS px quem garante é o
//! JS, que redesenha o PNG se a tela for Retina (snapshot em 2x).

use std::time::{Duration, Instant};

/// Teto do SVG aceito: o documento serializado com estilos embutidos e
/// bitmaps de canvas em `data:` pode ser grande, mas não é um arquivo.
const SVG_MAX_BYTES: usize = 8 * 1024 * 1024;
/// Lado máximo da janela escondida (figura/prévia fiel é de centenas de
/// CSS px; 4096 é folga de sobra e trava acidente).
const LADO_MAX: u32 = 4096;
/// Rótulo da janela escondida de impressão (uma por captura, fechada ao fim).
pub(crate) const ROTULO_JANELA: &str = "summa-mesa-impressao";

/// Valida o pedido da impressão; o erro nomeia o recebido e o esperado.
fn validar(svg: &str, largura: u32, altura: u32) -> Result<(), String> {
    let recortado = svg.trim_start();
    if !(recortado.starts_with("<?xml") || recortado.starts_with("<svg")) {
        let prefixo: String = recortado.chars().take(40).collect();
        return Err(format!(
            "casca_mesa_imprimir: recebido '{prefixo}'; esperado o documento SVG \
             começando com <?xml ou <svg."
        ));
    }
    if largura == 0 || largura > LADO_MAX || altura == 0 || altura > LADO_MAX {
        return Err(format!(
            "casca_mesa_imprimir: recebido {largura}x{altura}; \
             esperado largura e altura entre 1 e {LADO_MAX}."
        ));
    }
    if svg.len() > SVG_MAX_BYTES {
        return Err(format!(
            "casca_mesa_imprimir: recebido SVG de {} bytes; \
             esperado no máximo {SVG_MAX_BYTES} bytes.",
            svg.len()
        ));
    }
    Ok(())
}

/// Página embrulho: o SVG como `<img>` em `data:` (o snapshot fotografa a
/// página; o SVG como documento ganharia margem de corpo e fundo próprios).
fn pagina_para_snapshot(svg: &str, largura: u32, altura: u32) -> String {
    format!(
        "<!doctype html><html><head><meta charset=\"utf-8\">\
         <style>html,body{{margin:0;padding:0;width:{largura}px;height:{altura}px;overflow:hidden;background:transparent}}\
         img{{display:block;width:{largura}px;height:{altura}px}}</style></head>\
         <body><img src=\"data:image/svg+xml;base64,{}\"></body></html>",
        crate::base64_codificar(svg.as_bytes())
    )
}

/// Imprime o SVG serializado (prévia da atividade ou figura) em PNG
/// base64 sem o prefixo `data:`, no tamanho CSS pedido.
#[tauri::command]
pub async fn casca_mesa_imprimir(
    app: tauri::AppHandle,
    svg: String,
    largura: u32,
    altura: u32,
) -> Result<String, String> {
    validar(&svg, largura, altura)?;
    #[cfg(target_os = "macos")]
    return capturar(app, &svg, largura, altura).await;
    #[cfg(not(target_os = "macos"))]
    return capturar_wl(app, &svg, largura, altura).await;
}

/// A página embrulho virando URL `data:` (o caminho Windows/Linux carrega
/// a página pela URL da janela; percent-encode conservador: só o
/// não-reservado fica literal, o resto vira %XX sobre os bytes UTF-8).
#[cfg(any(not(target_os = "macos"), test))]
fn url_da_pagina(pagina: &str) -> String {
    let mut url = String::with_capacity(pagina.len() * 2 + 32);
    url.push_str("data:text/html;charset=utf-8,");
    for byte in pagina.bytes() {
        match byte {
            b'A'..=b'Z' | b'a'..=b'z' | b'0'..=b'9' | b'-' | b'_' | b'.' | b'~' => {
                url.push(byte as char)
            }
            _ => url.push_str(&format!("%{byte:02X}")),
        }
    }
    url
}

/// Valida o PNG e devolve o base64 sem prefixo (o `screenshot.data` fiel).
fn png_para_base64(bytes: &[u8]) -> Result<String, String> {
    crate::conferir::validar_png(bytes, "a impressão não produziu um PNG válido.")?;
    Ok(crate::base64_codificar(bytes))
}

/// Abre a janela escondida do tamanho do alvo com a URL dada (neutro:
/// o macOS carrega a página depois via WKWebView; Windows/Linux já
/// nascem na página `data:`).
async fn abrir_janela_escondida(
    app: tauri::AppHandle,
    largura: u32,
    altura: u32,
    url: tauri::WebviewUrl,
) -> Result<tauri::WebviewWindow, String> {
    use std::sync::mpsc;
    use tauri::WebviewWindowBuilder;

    let (tx_janela, rx_janela) =
        mpsc::channel::<Result<tauri::WebviewWindow, String>>();
    let app_para_janela = app.clone();
    app.run_on_main_thread(move || {
        /* Mesmo perfil da principal na base isolada (fix-isolamento). */
        let construtor = crate::isolamento_webview::aplicar(
            WebviewWindowBuilder::new(&app_para_janela, ROTULO_JANELA, url)
                .title("Impressão da mesa")
                .inner_size(largura as f64, altura as f64)
                .decorations(false)
                .resizable(false)
                .visible(false)
                .shadow(false),
        );
        let resultado = construtor
        .build()
        .map_err(|erro| {
            format!("casca_mesa_imprimir: a janela escondida não abriu ({erro}).")
        });
        let _ = tx_janela.send(resultado);
    })
    .map_err(|erro| {
        format!("casca_mesa_imprimir: a main thread recusou criar a janela ({erro}).")
    })?;
    rx_janela
        .recv_timeout(Duration::from_secs(15))
        .map_err(|_| {
            "casca_mesa_imprimir: a janela escondida não abriu em 15 s.".to_string()
        })?
}

/// Abre a janela escondida, fotografia e fecha (macOS).
#[cfg(target_os = "macos")]
async fn capturar(
    app: tauri::AppHandle,
    svg: &str,
    largura: u32,
    altura: u32,
) -> Result<String, String> {
    let janela = abrir_janela_escondida(
        app,
        largura,
        altura,
        tauri::WebviewUrl::App("about:blank".into()),
    )
    .await?;
    // A janela fecha em qualquer saída daqui em diante.
    let resultado = capturar_com_janela(&janela, svg, largura, altura).await;
    let _ = janela.close();
    resultado
}

/// O mesmo caminho fora do macOS (achado Rust A5): a página vai como URL
/// `data:` e o snapshot reusa o da vista do GeoGebra (`capturePage` fiel:
/// CapturePreview no Windows, WebKitGTK no Linux) em vez de erro.
#[cfg(not(target_os = "macos"))]
async fn capturar_wl(
    app: tauri::AppHandle,
    svg: &str,
    largura: u32,
    altura: u32,
) -> Result<String, String> {
    let pagina = pagina_para_snapshot(svg, largura, altura);
    let url: tauri::Url = url_da_pagina(&pagina).parse().map_err(|e| {
        format!("casca_mesa_imprimir: a página da impressão não virou URL ({e}).")
    })?;
    let janela =
        abrir_janela_escondida(app, largura, altura, tauri::WebviewUrl::External(url)).await?;
    let resultado = capturar_com_janela_wl(&janela).await;
    let _ = janela.close();
    resultado
}

/// Espera a pintura da página local e tira o snapshot da plataforma.
#[cfg(not(target_os = "macos"))]
async fn capturar_com_janela_wl(
    janela: &tauri::WebviewWindow,
) -> Result<String, String> {
    /* Sem `isLoading` portável: a página é `data:` local (sem rede), então
       a espera de pintura é fixa com folga — a decodificação do SVG em
       `<img>` é o único trabalho assíncrono. O sleep bloqueia o executor
       em fatias, custo já aceito no caminho macOS desta captura rara. */
    std::thread::sleep(Duration::from_millis(800));
    #[cfg(windows)]
    let bytes = crate::vista::capturar_snapshot_windows(janela).await?;
    #[cfg(target_os = "linux")]
    let bytes = crate::vista::capturar_snapshot_linux(janela)?;
    png_para_base64(&bytes)
}

/// Carrega a página embrulho, espera pintar e tira o snapshot.
#[cfg(target_os = "macos")]
async fn capturar_com_janela(
    janela: &tauri::WebviewWindow,
    svg: &str,
    largura: u32,
    altura: u32,
) -> Result<String, String> {
    use std::sync::mpsc;

    let pagina = pagina_para_snapshot(svg, largura, altura);
    janela
        .with_webview(move |pv| {
            let webview: &objc2_web_kit::WKWebView =
                unsafe { &*pv.inner().cast::<objc2_web_kit::WKWebView>() };
            unsafe {
                webview.loadHTMLString_baseURL(
                    &objc2_foundation::NSString::from_str(&pagina),
                    None,
                );
            };
        })
        .map_err(|erro| {
            format!("casca_mesa_imprimir: a página da impressão não carregou ({erro}).")
        })?;
    // Espera a navegação terminar (com folga para o loading ligar). O sleep
    // bloqueia a thread do executor por fatias curtas: é o custo aceito
    // para não depender de delegado de navegação nesta captura rara.
    let inicio = Instant::now();
    loop {
        let (tx_carga, rx_carga) = mpsc::channel::<bool>();
        janela
            .with_webview(move |pv| {
                let webview: &objc2_web_kit::WKWebView =
                    unsafe { &*pv.inner().cast::<objc2_web_kit::WKWebView>() };
                let carregando = unsafe { webview.isLoading() };
                let _ = tx_carga.send(carregando);
            })
            .map_err(|erro| {
                format!("casca_mesa_imprimir: a carga da página falhou ({erro}).")
            })?;
        let carregando = rx_carga.recv_timeout(Duration::from_secs(5)).unwrap_or(true);
        let decorrido = inicio.elapsed();
        if !carregando && decorrido >= Duration::from_millis(120) {
            break;
        }
        if decorrido > Duration::from_secs(10) {
            return Err(
                "casca_mesa_imprimir: a página da impressão não terminou de \
                 carregar em 10 s."
                    .to_string(),
            );
        }
        std::thread::sleep(Duration::from_millis(50));
    }

    let (tx_foto, rx_foto) = mpsc::channel::<Result<Vec<u8>, String>>();
    janela
        .with_webview(move |pv| {
            let webview: &objc2_web_kit::WKWebView =
                unsafe { &*pv.inner().cast::<objc2_web_kit::WKWebView>() };
            let mtm = objc2::MainThreadMarker::new()
                .expect("casca_mesa_imprimir: o snapshot roda fora da main thread.");
            let configuracao = unsafe { objc2_web_kit::WKSnapshotConfiguration::new(mtm) };
            unsafe { configuracao.setAfterScreenUpdates(true) };
            let bloco = block2::RcBlock::new(
                move |imagem: *mut objc2_app_kit::NSImage,
                      erro: *mut objc2_foundation::NSError| {
                    let _ = tx_foto.send(imagem_para_png_bytes(imagem, erro, "casca_mesa_imprimir"));
                },
            );
            unsafe {
                webview.takeSnapshotWithConfiguration_completionHandler(
                    Some(&configuracao),
                    &bloco,
                )
            };
        })
        .map_err(|erro| {
            format!("casca_mesa_imprimir: o snapshot não iniciou ({erro}).")
        })?;
    let bytes = rx_foto
        .recv_timeout(Duration::from_secs(15))
        .map_err(|_| {
            "casca_mesa_imprimir: o snapshot não voltou em 15 s.".to_string()
        })??;
    png_para_base64(&bytes)
}

/// Converte a imagem do snapshot (e o erro, quando há) em bytes de PNG;
/// `rotulo` nomeia o chamador nos erros (impressão ou vista do GeoGebra).
#[cfg(target_os = "macos")]
pub(crate) fn imagem_para_png_bytes(
    imagem: *mut objc2_app_kit::NSImage,
    erro: *mut objc2_foundation::NSError,
    rotulo: &str,
) -> Result<Vec<u8>, String> {
    use objc2::rc::Retained;
    use objc2_app_kit::{NSBitmapImageFileType, NSBitmapImageRep};
    use objc2_foundation::NSDictionary;

    if !erro.is_null() {
        let erro_ref: &objc2_foundation::NSError = unsafe { &*erro };
        return Err(format!(
            "{rotulo}: o snapshot falhou ({}).",
            erro_ref.localizedDescription()
        ));
    }
    if imagem.is_null() {
        return Err(format!(
            "{rotulo}: o snapshot voltou sem imagem nem erro."
        ));
    }
    // O bloco recebe a imagem com posse ambígua; retenho a minha cópia.
    let retida: Retained<objc2_app_kit::NSImage> = unsafe {
        let ponteiro: *mut objc2_app_kit::NSImage = objc2::msg_send![imagem, retain];
        Retained::from_raw(ponteiro)
    }
    .ok_or_else(|| format!("{rotulo}: o snapshot devolveu imagem nula ao reter."))?;
    let tiff = retida.TIFFRepresentation().ok_or_else(|| {
        format!("{rotulo}: o snapshot não virou TIFF para conversão.")
    })?;
    let rep = NSBitmapImageRep::imageRepWithData(&tiff).ok_or_else(|| {
        format!("{rotulo}: o TIFF do snapshot não abriu como bitmap.")
    })?;
    let propriedades =
        NSDictionary::<objc2_app_kit::NSBitmapImageRepPropertyKey, objc2::runtime::AnyObject>::new();
    let dados = unsafe {
        rep.representationUsingType_properties(NSBitmapImageFileType::PNG, &propriedades)
    }
    .ok_or_else(|| format!("{rotulo}: o snapshot não virou PNG."))?;
    let tamanho = dados.length();
    let ponteiro: *const u8 = unsafe { objc2::msg_send![&*dados, bytes] };
    Ok(unsafe { std::slice::from_raw_parts(ponteiro, tamanho) }.to_vec())
}

#[cfg(test)]
mod test_impressao {
    use super::{pagina_para_snapshot, url_da_pagina, validar};

    #[test]
    fn validar_aceita_os_dois_começos_e_rejeita_o_resto() {
        assert!(validar("<?xml version=\"1.0\"?><svg></svg>", 560, 400).is_ok());
        assert!(validar("<svg xmlns=\"http://www.w3.org/2000/svg\"></svg>", 1, 1).is_ok());
        assert!(validar("  <svg></svg>", 560, 400).is_ok());
        let erro = validar("isto não é svg", 560, 400).unwrap_err();
        assert!(erro.contains("isto não é svg"), "erro nomeia o recebido: {erro}");
        assert!(validar("<svg></svg>", 0, 400).is_err());
        assert!(validar("<svg></svg>", 560, 4097).is_err());
        assert!(validar("<svg></svg>", 4096, 4096).is_ok());
    }

    #[test]
    fn url_da_pagina_escapa_o_que_quebraria_a_url() {
        let url = url_da_pagina("<svg a='#ç'><rect/></svg>");
        assert!(url.starts_with("data:text/html;charset=utf-8,"), "{url}");
        assert!(url.contains("%3Csv"), "o < vira %3C: {url}");
        assert!(url.contains("%23"), "o # vira %23 (não vira fragmento): {url}");
        assert!(url.contains("%C3%A7"), "o ç (UTF-8) vira %C3%A7: {url}");
        assert!(!url.contains('<') && !url.contains('#'), "nada de literal perigoso: {url}");
        assert!(url.contains("svg"), "texto comum fica legível: {url}");
    }

    #[test]
    fn pagina_embala_o_svg_em_data_url_base64() {
        let pagina = pagina_para_snapshot("<svg x=\"1\"></svg>", 560, 400);
        assert!(pagina.starts_with("<!doctype html><html>"), "{pagina}");
        assert!(pagina.contains("width:560px;height:400px"), "{pagina}");
        assert!(
            pagina.contains("data:image/svg+xml;base64,"),
            "o snapshot lê o svg da data url: {pagina}"
        );
        assert!(pagina.contains("PHN2ZyB4PSIxIj48L3N2Zz4="), "{pagina}");
    }
}
