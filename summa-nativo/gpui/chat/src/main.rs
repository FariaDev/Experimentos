use gpui_kit::{
    App, AppContext as _, Bounds, TaskExt as _, TitlebarOptions, WindowBounds, WindowOptions, px,
    size,
};
use gpui_kit::component::theme::ThemeMode;
use summa_gpui_chat::chat::ChatView;

fn tema_do_ambiente() -> ThemeMode {
    match std::env::var("SUMMA_NATIVO_TEMA").as_deref() {
        Ok("escuro") => ThemeMode::Dark,
        _ => ThemeMode::Light,
    }
}

fn main() {
    let app = gpui_kit::application().with_assets(gpui_kit::assets::Assets);
    app.run(move |cx: &mut App| {
        gpui_kit::init(cx);
        cx.activate(true);
        gpui_kit::component::Theme::change(tema_do_ambiente(), None, cx);
        let bounds = Bounds::centered(None, size(px(760.0), px(880.0)), cx);
        let options = WindowOptions {
            window_bounds: Some(WindowBounds::Windowed(bounds)),
            // Sem faixa de título própria: o fundo do tema vai até o topo,
            // senão o escuro ganha uma faixa branca do chrome do macOS.
            titlebar: Some(TitlebarOptions {
                title: None,
                appears_transparent: true,
                traffic_light_position: None,
            }),
            ..Default::default()
        };
        gpui_kit::open_window(options, cx, |window, cx| {
            cx.new(|cx| ChatView::novo(window, cx))
        })
        .detach_and_log_err(cx);
    });
}
