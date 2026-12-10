use gpui_kit::{
    App, Bounds, TaskExt as _, TitlebarOptions, WindowBounds, WindowOptions, px, size,
};
use gpui_kit::component::theme::ThemeMode;
use summa_gpui_integracao::vista_integrada::VistaIntegrada;

fn tema_do_ambiente() -> ThemeMode {
    match std::env::var("SUMMA_NATIVO_TEMA").as_deref() {
        Ok("escuro") => ThemeMode::Dark,
        _ => ThemeMode::Light,
    }
}

/// O contrato da fase 0 pede `--pdf <caminho>` nos dois protótipos, mas o
/// leitor de PDF é de outro agente e não entra nesta crate: o argumento é
/// aceito (com aviso no stderr) para o harness de medição não tropeçar.
fn avisar_pdf_e_ajuda() -> bool {
    let mut args = std::env::args().skip(1);
    let mut mostrar_ajuda = false;
    while let Some(argumento) = args.next() {
        match argumento.as_str() {
            "--help" | "-h" => mostrar_ajuda = true,
            "--pdf" => {
                let caminho = args.next().unwrap_or_default();
                eprintln!(
                    "[integracao] --pdf {caminho:?} recebido e ignorado: o leitor de PDF \
                     nao faz parte desta crate (agente do leitor); a janela e \
                     chat + Bend + GeoGebra"
                );
            }
            outro => eprintln!(
                "[integracao] argumento desconhecido {outro:?} ignorado \
                 (esperado: --pdf <caminho>)"
            ),
        }
    }
    if mostrar_ajuda {
        println!(
            "uso: integracao-demo [--pdf <caminho>]  (o --pdf e aceito e ignorado aqui)\n\
             env: SUMMA_NATIVO_TEMA=claro|escuro, SUMMA_NATIVO_MEDIR=1 \
             (emite primeira_pintura do chat e geogebra_pronto), \
             SUMMA_NATIVO_STREAM_LIMITE=N (do chat)"
        );
    }
    mostrar_ajuda
}

fn main() {
    if avisar_pdf_e_ajuda() {
        return;
    }
    let app = gpui_kit::application().with_assets(gpui_kit::assets::Assets);
    app.run(move |cx: &mut App| {
        gpui_kit::init(cx);
        cx.activate(true);
        gpui_kit::component::Theme::change(tema_do_ambiente(), None, cx);
        let bounds = Bounds::centered(None, size(px(1360.0), px(900.0)), cx);
        let options = WindowOptions {
            window_bounds: Some(WindowBounds::Windowed(bounds)),
            // Sem faixa de título própria, como no chat: o fundo do tema
            // vai até o topo e a vista respira com padding superior.
            titlebar: Some(TitlebarOptions {
                title: None,
                appears_transparent: true,
                traffic_light_position: None,
            }),
            ..Default::default()
        };
        gpui_kit::open_window(options, cx, |window, cx| VistaIntegrada::novo(window, cx))
            .detach_and_log_err(cx);
    });
}
