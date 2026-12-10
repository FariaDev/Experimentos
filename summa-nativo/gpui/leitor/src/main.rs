//! Binário `leitor-demo`: monta a janela do protótipo GPUI, lê argumentos
//! e variáveis do contrato de medição e abre o PDF pedido.
//!
//! Contrato (ver REGRAS.md): `--pdf <caminho>`, `SUMMA_NATIVO_MEDIR=1`,
//! `SUMMA_NATIVO_ROLAR=1`, `SUMMA_NATIVO_TEMA=claro|escuro`.
//! Ganchos de captura (só para as fotos da fase 0, documentados no
//! README): `SUMMA_LEITOR_IR_PARA`, `SUMMA_LEITOR_BUSCAR`.

use std::path::PathBuf;

use gpui::*;
use gpui_kit::component::theme::{Theme, ThemeMode};
use leitor::leitor::{LeitorPdf, OpcoesLeitor};

fn main() {
    let caminho = match caminho_do_argumento() {
        Ok(caminho) => caminho,
        Err(erro) => {
            eprintln!("erro: {erro}");
            std::process::exit(2);
        }
    };
    let bytes = match leitor::ler_bytes_pdf(&caminho) {
        Ok(bytes) => bytes,
        Err(erro) => {
            eprintln!("erro: {erro}");
            std::process::exit(2);
        }
    };

    let opcoes = OpcoesLeitor {
        medindo: env_igual_a("SUMMA_NATIVO_MEDIR", "1"),
        rolar_auto: env_igual_a("SUMMA_NATIVO_ROLAR", "1"),
        ir_para_impressa_inicial: env_nao_vazia("SUMMA_LEITOR_IR_PARA"),
        buscar_inicial: env_nao_vazia("SUMMA_LEITOR_BUSCAR"),
    };
    let tema_forcado = match std::env::var("SUMMA_NATIVO_TEMA") {
        Ok(valor) if valor == "claro" => Some(ThemeMode::Light),
        Ok(valor) if valor == "escuro" => Some(ThemeMode::Dark),
        Ok(outra) => {
            eprintln!(
                "aviso: SUMMA_NATIVO_TEMA='{outra}'; esperado: claro ou escuro (seguindo o sistema)"
            );
            None
        }
        Err(_) => None,
    };

    gpui_kit::application()
        .with_assets(gpui_kit::assets::Assets)
        .run(move |cx| {
            gpui_kit::init(cx);
            if let Some(modo) = tema_forcado {
                Theme::change(modo, None, cx);
            }
            let caminho_da_janela = caminho.clone();
            let bytes_da_janela = bytes.clone();
            let opcoes_do_corpo = opcoes.clone();
            gpui_kit::open_window(
                WindowOptions {
                    window_bounds: Some(WindowBounds::centered(
                        None,
                        size(px(1100.0), px(850.0)),
                        cx,
                    )),
                    titlebar: Some(TitlebarOptions {
                        title: Some("Summa · leitor PDF (protótipo GPUI)".into()),
                        ..Default::default()
                    }),
                    ..Default::default()
                },
                cx,
                move |window, cx| {
                    cx.new(|cx| {
                        LeitorPdf::new(
                            caminho_da_janela.clone(),
                            bytes_da_janela.clone(),
                            opcoes_do_corpo.clone(),
                            window,
                            cx,
                        )
                    })
                },
            )
            .detach_and_log_err(cx);
        });
}

fn caminho_do_argumento() -> Result<PathBuf, String> {
    let mut argumentos = std::env::args().skip(1);
    let mut caminho: Option<PathBuf> = None;
    while let Some(argumento) = argumentos.next() {
        if argumento == "--pdf" {
            let valor = argumentos
                .next()
                .ok_or_else(|| "--pdf sem caminho; esperado: --pdf <arquivo.pdf>".to_string())?;
            caminho = Some(PathBuf::from(valor));
        } else {
            return Err(format!(
                "argumento '{argumento}' desconhecido; esperado: --pdf <arquivo.pdf>"
            ));
        }
    }
    caminho.ok_or_else(|| "faltou o PDF; esperado: --pdf <arquivo.pdf>".to_string())
}

fn env_igual_a(nome: &str, esperado: &str) -> bool {
    std::env::var(nome).is_ok_and(|valor| valor == esperado)
}

fn env_nao_vazia(nome: &str) -> Option<String> {
    std::env::var(nome).ok().filter(|valor| !valor.trim().is_empty())
}
