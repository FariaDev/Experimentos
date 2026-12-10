//! A janela integrada: chat com fórmula (lib do protótipo anterior,
//! reusada sem mudança), painel da regra do Bend da busca e painel do
//! GeoGebra no webview nativo. Sem leitor de PDF — é de outro agente.

#[cfg(feature = "geogebra")]
use std::{
    sync::{
        Arc,
        atomic::{AtomicBool, Ordering},
    },
    time::{Duration, Instant, SystemTime, UNIX_EPOCH},
};

use gpui_kit::{
    App, AppContext as _, ClickEvent, Context, Entity, IntoElement,
    ParentElement, Styled,
    Task, Window, div, px,
};
use gpui_kit::component::{
    ActiveTheme as _, h_flex,
    button::{Button, ButtonVariants as _},
    v_flex,
};
use summa_gpui_chat::chat::ChatView;

#[cfg(feature = "geogebra")]
use gpui_webview::WebView;

use crate::{
    bend_find::{
        PaginaComOcorrencias, alvo_find, contador_com_ativa, ocorrencia_em, texto_contador,
    },
};
#[cfg(feature = "geogebra")]
use crate::geogebra_html::{criar_webview_geogebra, tema_da_pagina};

/// As ocorrências sintéticas da fatia, em páginas impressas: `quaterniao`
/// aparece só nelas (ver `summa-nativo/comum/gerar_pdf.py`).
const PAGINAS_BUSCA: [PaginaComOcorrencias; 3] = [
    PaginaComOcorrencias { pagina: 3, quantidade: 1 },
    PaginaComOcorrencias { pagina: 350, quantidade: 1 },
    PaginaComOcorrencias { pagina: 700, quantidade: 1 },
];

pub struct VistaIntegrada {
    chat: Entity<ChatView>,
    #[cfg(feature = "geogebra")]
    webview: Option<Entity<WebView>>,
    // Dono do sinal do applet; quem lê é a tarefa que o vigia (clone).
    #[cfg(feature = "geogebra")]
    #[allow(dead_code)]
    sinal_geogebra: Option<Arc<AtomicBool>>,
    estado_geogebra: String,
    pagina_atual: u64,
    ativa: u64,
    _tarefa_sinal: Option<Task<()>>,
}

impl VistaIntegrada {
    /// Monta a janela: cria o chat (que começa o streaming sozinho) e o
    /// webview do GeoGebra, e vigia o sinal de applet carregado.
    pub fn novo(window: &mut Window, cx: &mut App) -> Entity<Self> {
        let chat = cx.new(|cx| ChatView::novo(window, cx));
        #[cfg(feature = "geogebra")]
        let inicio_geogebra = Instant::now();

        #[cfg(feature = "geogebra")]
        let (webview, sinal_geogebra, estado_geogebra) =
            match criar_webview_geogebra(window, cx) {
                Ok((entidade, sinal)) => {
                    let escuro = std::env::var("SUMMA_NATIVO_TEMA").as_deref() == Ok("escuro");
                    let _ = entidade.update(cx, |vista, _cx| {
                        let _ = vista.set_theme(tema_da_pagina(escuro));
                    });
                    (
                        Some(entidade),
                        Some(sinal),
                        "carregando… (deployggb.js da web; precisa de internet)".to_string(),
                    )
                }
                Err(erro) => (
                    None,
                    None,
                    format!("falha ao criar o webview: {erro} (esperado WKWebView via wry)"),
                ),
            };
        #[cfg(not(feature = "geogebra"))]
        let estado_geogebra =
            "webview desligado nesta build (--no-default-features)".to_string();

        cx.new(|_cx| {
            #[cfg(feature = "geogebra")]
            let _tarefa_sinal = match &sinal_geogebra {
                Some(sinal) => Some(vigiar_sinal_geogebra(sinal.clone(), inicio_geogebra, _cx)),
                None => None,
            };
            #[cfg(not(feature = "geogebra"))]
            let _tarefa_sinal: Option<Task<()>> = None;
            Self {
                chat,
                #[cfg(feature = "geogebra")]
                webview,
                #[cfg(feature = "geogebra")]
                sinal_geogebra,
                estado_geogebra,
                pagina_atual: 3,
                ativa: 1,
                _tarefa_sinal,
            }
        })
    }

    /// Um passo da busca pela regra do Bend: o alvo sai de `findTarget`
    /// (ciclando=mesmo termo) e a página atual acompanha a ocorrência.
    fn avancar_busca(&mut self, para_frente: bool) {
        self.ativa = alvo_find(true, para_frente, &PAGINAS_BUSCA, self.pagina_atual, self.ativa);
        if let Some(ocorrencia) = ocorrencia_em(&PAGINAS_BUSCA, self.ativa) {
            self.pagina_atual = ocorrencia.pagina;
        }
    }

    /// Termo novo: entra pela primeira ocorrência (a última, recuando).
    fn reiniciar_busca(&mut self) {
        self.ativa = alvo_find(false, true, &PAGINAS_BUSCA, self.pagina_atual, 0);
        if let Some(ocorrencia) = ocorrencia_em(&PAGINAS_BUSCA, self.ativa) {
            self.pagina_atual = ocorrencia.pagina;
        }
    }

    fn texto_proximo(&self) -> String {
        let alvo = alvo_find(true, true, &PAGINAS_BUSCA, self.pagina_atual, self.ativa);
        match ocorrencia_em(&PAGINAS_BUSCA, alvo) {
            Some(ocorrencia) => format!(
                "próximo: ocorrência {alvo} na página impressa {}",
                ocorrencia.pagina
            ),
            None => "próximo: nenhuma".to_string(),
        }
    }

    /// O applet avisou o load: registra o tempo ate carregar e emite o
    /// evento de medição extra `geogebra_pronto`.
    #[cfg(feature = "geogebra")]
    fn marcar_geogebra_pronto(&mut self, ate_carregar: Duration) {
        self.estado_geogebra =
            format!("carregado (applet pronto em {} ms apos criar o webview)", ate_carregar.as_millis());
        eprintln!(
            "[integracao] geogebra pronto {} ms apos criar o webview",
            ate_carregar.as_millis()
        );
        if std::env::var("SUMMA_NATIVO_MEDIR").is_ok() {
            let epoch_ms = SystemTime::now()
                .duration_since(UNIX_EPOCH)
                .map(|d| d.as_millis() as u64)
                .unwrap_or_default();
            println!("{{\"evento\":\"geogebra_pronto\",\"epoch_ms\":{epoch_ms}}}");
        }
    }

    #[cfg(feature = "geogebra")]
    fn marcar_geogebra_sem_sinal(&mut self) {
        self.estado_geogebra =
            "sem sinal do applet em 60 s (ver README: bloqueio registrado)".to_string();
    }
}

/// Vigia o sinal IPC do applet: a cada 150 ms por até 60 s; ao aparecer,
/// marca na vista o tempo até carregar. A janela segue viva sem o GeoGebra.
#[cfg(feature = "geogebra")]
fn vigiar_sinal_geogebra(
    sinal: Arc<AtomicBool>,
    inicio: Instant,
    cx: &mut Context<VistaIntegrada>,
) -> Task<()> {
    cx.spawn(async move |weak, cx| {
        for _ in 0..400 {
            let timer = cx.background_executor().timer(Duration::from_millis(150));
            timer.await;
            if sinal.load(Ordering::SeqCst) {
                let ate_carregar = inicio.elapsed();
                let _ = weak.update(cx, |vista, _cx| vista.marcar_geogebra_pronto(ate_carregar));
                return;
            }
        }
        let _ = weak.update(cx, |vista, _cx| vista.marcar_geogebra_sem_sinal());
    })
}

impl gpui_kit::Render for VistaIntegrada {
    fn render(&mut self, _window: &mut Window, cx: &mut Context<Self>) -> impl IntoElement {
        let contagem = contador_com_ativa(&PAGINAS_BUSCA, self.pagina_atual, self.ativa);
        let texto = texto_contador(&contagem);
        let texto_contador_painel = if texto.is_empty() { "—".to_string() } else { texto };

        v_flex()
            .size_full()
            .bg(cx.theme().background)
            .child(
                h_flex()
                    .w_full()
                    .items_center()
                    .gap_2()
                    .px_3()
                    .pt(px(30.0))
                    .pb_2()
                    .child(
                        div()
                            .text_sm()
                            .text_color(cx.theme().muted_foreground)
                            .child("Summa nativo — integração GPUI: chat + regra do Bend + GeoGebra"),
                    ),
            )
            .child(
                h_flex()
                    .flex_1()
                    .min_h_0()
                    .w_full()
                    .child(
                        div()
                            .flex_1()
                            .min_w_0()
                            .h_full()
                            .border_r_1()
                            .border_color(cx.theme().border)
                            .child(self.chat.clone()),
                    )
                    .child(
                        v_flex()
                            .w(px(500.0))
                            .h_full()
                            .gap_2()
                            .p_2()
                            .child(self.painel_busca(cx, &texto_contador_painel))
                            .child(self.painel_geogebra(cx)),
                    ),
            )
    }
}

impl VistaIntegrada {
    /// O painel do Bend: contador "1 de 3" e os botões próximo/anterior de
    /// verdade — cada clique recalcula pela regra em `bend_find.rs`.
    fn painel_busca(
        &self,
        cx: &mut Context<Self>,
        texto_contador_painel: &str,
    ) -> gpui_kit::AnyElement {
        v_flex()
            .gap_1()
            .rounded_md()
            .border_1()
            .border_color(cx.theme().border)
            .p_3()
            .child(
                div()
                    .text_sm()
                    .text_color(cx.theme().muted_foreground)
                    .child("Buscar neste PDF… quaterniao (regra Bend find em Rust)"),
            )
            .child(div().text_xl().child(texto_contador_painel.to_string()))
            .child(
                div()
                    .text_sm()
                    .text_color(cx.theme().muted_foreground)
                    .child(format!(
                        "página impressa atual {} · ocorrência ativa {} · {}",
                        self.pagina_atual,
                        self.ativa,
                        self.texto_proximo()
                    )),
            )
            .child(
                div()
                    .text_sm()
                    .text_color(cx.theme().muted_foreground)
                    .child("ocorrências nas páginas impressas 3, 350 e 700"),
            )
            .child(
                h_flex()
                    .gap_2()
                    .pt_1()
                    .child(
                        Button::new("busca-anterior")
                            .label("Anterior")
                            .on_click(cx.listener(|this, _evento: &ClickEvent, _window, cx| {
                                this.avancar_busca(false);
                                cx.notify();
                            })),
                    )
                    .child(
                        Button::new("busca-proximo")
                            .primary()
                            .label("Próximo")
                            .on_click(cx.listener(|this, _evento: &ClickEvent, _window, cx| {
                                this.avancar_busca(true);
                                cx.notify();
                            })),
                    )
                    .child(
                        Button::new("busca-nova")
                            .ghost()
                            .label("Nova busca")
                            .on_click(cx.listener(|this, _evento: &ClickEvent, _window, cx| {
                                this.reiniciar_busca();
                                cx.notify();
                            })),
                    ),
            )
            .into_any_element()
    }

    /// O painel do GeoGebra: cabeçalho com o estado do applet e, abaixo, o
    /// webview nativo ocupando o resto do painel (sem GPUI por cima dele —
    /// no gpui-pre a view nativa cobre o conteúdo nos seus limites).
    fn painel_geogebra(&self, cx: &mut Context<Self>) -> gpui_kit::AnyElement {
        let mut painel = v_flex()
            .flex_1()
            .min_h_0()
            .gap_2()
            .child(
                h_flex()
                    .gap_2()
                    .items_center()
                    .child(div().text_sm().child("GeoGebra"))
                    .child(
                        div()
                            .text_sm()
                            .text_color(cx.theme().muted_foreground)
                            .child(self.estado_geogebra.clone()),
                    ),
            );
        #[cfg(feature = "geogebra")]
        {
            let corpo: gpui_kit::AnyElement = match &self.webview {
                Some(webview) => div()
                    .flex_1()
                    .min_h_0()
                    .border_1()
                    .border_color(cx.theme().border)
                    .child(webview.clone())
                    .into_any_element(),
                None => div()
                    .flex_1()
                    .min_h_0()
                    .border_1()
                    .border_color(cx.theme().border)
                    .p_3()
                    .child("Webview nao criado — ver o estado acima.")
                    .into_any_element(),
            };
            painel = painel.child(corpo);
        }
        #[cfg(not(feature = "geogebra"))]
        {
            painel = painel.child(
                div()
                    .flex_1()
                    .min_h_0()
                    .border_1()
                    .border_color(cx.theme().border)
                    .p_3()
                    .child("GeoGebra desligado nesta build (mede o binario sem o webview).")
                    .into_any_element(),
            );
        }
        painel.into_any_element()
    }
}
