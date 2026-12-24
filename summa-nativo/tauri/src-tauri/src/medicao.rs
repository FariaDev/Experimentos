//! Canal de medição de desempenho (`feature = "prova-medicao"`, desligada por
//! padrão). Um roteiro roda dentro da página da janela principal e o que ele
//! deixa em `window.__medida` vai para um arquivo. Sem a feature nada disto é
//! compilado; `scripts/verificar-release-sem-harness.mjs` procura os nomes.

#[cfg(feature = "prova-medicao")]
pub(crate) fn ligar(app: &tauri::AppHandle) {
    use std::sync::mpsc;
    use std::time::Duration;
    use tauri::Manager;

    let (Ok(roteiro), Ok(saida)) = (std::env::var("SUMMA_NATIVO_MEDIR_ROTEIRO"), std::env::var("SUMMA_NATIVO_MEDIR_SAIDA")) else {
        return;
    };
    let Ok(roteiro) = std::fs::read_to_string(&roteiro) else { return };
    let app = app.clone();
    std::thread::spawn(move || {
        let avaliar = |codigo: String| -> Option<String> {
            let (enviar, receber) = mpsc::channel();
            app.get_webview_window("principal")?
                .eval_with_callback(codigo, move |valor| {
                    let _ = enviar.send(valor);
                })
                .ok()?;
            receber.recv_timeout(Duration::from_secs(2)).ok()
        };
        /* Instala assim que a página existe, para pegar a abertura. */
        let instalar = format!("(()=>{{if(!document.documentElement||!/casca/.test(document.documentElement.outerHTML))return 0;if(!window.__medirLigado){{window.__medirLigado=1;{roteiro}\n}}return 1}})()");
        while avaliar(instalar.clone()).as_deref() != Some("1") {
            std::thread::sleep(Duration::from_millis(15));
        }
        /* Só na branch das fotos: pedidos em `<saida>.pedido` (`<número>\n<código>`),
           respondidos em `<saida>.<número>`, para o passeio pelas telas no Windows. */
        if std::env::var("SUMMA_NATIVO_MEDIR_PEDIDOS").is_ok() {
            let mut feito = String::new();
            loop {
                std::thread::sleep(Duration::from_millis(60));
                let Ok(pedido) = std::fs::read_to_string(format!("{saida}.pedido")) else { continue };
                let Some((numero, codigo)) = pedido.split_once('\n') else { continue };
                if numero == feito {
                    continue;
                }
                let resposta = avaliar(codigo.to_string()).unwrap_or_else(|| "\"{\\\"erro\\\":\\\"sem resposta\\\"}\"".into());
                let _ = std::fs::write(format!("{saida}.parcial"), resposta);
                let _ = std::fs::rename(format!("{saida}.parcial"), format!("{saida}.{numero}"));
                feito = numero.to_string();
            }
        }
        loop {
            std::thread::sleep(Duration::from_millis(500));
            let Some(valor) = avaliar("window.__medida?JSON.stringify(window.__medida):''".into()) else { continue };
            let texto = serde_json::from_str::<String>(&valor).unwrap_or_default();
            if !texto.is_empty() {
                let _ = std::fs::write(&saida, texto);
                return;
            }
        }
    });
}

#[cfg(not(feature = "prova-medicao"))]
pub(crate) fn ligar(_app: &tauri::AppHandle) {}
