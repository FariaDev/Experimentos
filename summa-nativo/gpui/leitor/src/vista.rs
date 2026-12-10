//! A metade visual do leitor: barra de ferramentas, coluna de páginas e
//! o `Render` da view. O estado e a lógica moram em `leitor`; aqui ficam a
//! navegação/busca/rolagem automática e a montagem dos elementos GPUI.

use std::time::Duration;

use gpui::*;
use gpui_kit::component::button::Button;
use gpui_kit::component::input::Input;
use gpui_kit::component::theme::Theme;

use crate::busca::buscar_termo;
use crate::leitor::{ESPACAMENTO_ENTRE_PAGINAS, LeitorPdf, MARGEM_MANTER_PAGINAS};

impl LeitorPdf {
    /// Rola direto para o topo do slot da página. O salto programático
    /// evita o item-ativo do ScrollHandle: com ele, os quadros seguintes
    /// ao salto não eram mais desenhados nesta plataforma (observado).
    pub(crate) fn rolar_para_pagina(&self, indice: usize) {
        let topo = self.topo_do_slot(indice);
        self.scroll.set_offset(point(px(0.0), px(-topo)));
    }

    /// Salta para a página de rótulo impresso digitado ("700" → física 710).
    pub(crate) fn ir_para_impressa(&mut self, digitado: &str, cx: &mut Context<Self>) {
        if self.motor.is_none() {
            self.status = "abrindo o PDF…".to_string();
            return;
        }
        match self
            .rotulos
            .indice_de_impressa(digitado, self.total_paginas())
        {
            Some(indice) => {
                self.rolar_para_pagina(indice);
                let faixa = (indice, indice);
                self.solicitar_paginas_da_faixa(faixa, cx);
                self.status = self.rotulos.descricao_pagina(indice, self.total_paginas());
                cx.notify();
            }
            None => {
                self.status = format!(
                    "página impressa '{digitado}' não existe; esperado: rótulo entre '{}' e '{}'",
                    self.rotulos.rotulo_de(0),
                    self.rotulos.rotulo_de(self.total_paginas().saturating_sub(1))
                );
                cx.notify();
            }
        }
    }

    pub(crate) fn buscar_digitado(&mut self, digitado: &str, cx: &mut Context<Self>) {
        if self.textos.is_none() {
            self.busca_inicial_pendente = (!digitado.trim().is_empty()).then(|| digitado.to_string());
            self.status = "indexando o texto para busca…".to_string();
            cx.notify();
            return;
        }
        self.executar_busca(digitado, cx);
    }

    pub(crate) fn executar_busca(&mut self, termo: &str, cx: &mut Context<Self>) {
        let Some(textos) = self.textos.clone() else {
            return;
        };
        self.resultados = buscar_termo(termo, &textos, &self.rotulos);
        self.resultado_atual = (!self.resultados.is_empty()).then_some(0);
        if let Some(primeiro) = self.resultados.first() {
            self.rolar_para_pagina(primeiro.pagina_fisica);
            self.status = format!(
                "{} resultado(s) para '{}' — página impressa {} (1 de {})",
                self.resultados.len(),
                termo,
                primeiro.rotulo_impresso,
                self.resultados.len()
            );
        } else if termo.trim().is_empty() {
            self.status = "digite um termo para buscar".to_string();
        } else {
            self.status = format!("nenhum resultado para '{termo}' em {} páginas", self.total_paginas());
        }
        cx.notify();
    }

    pub(crate) fn navegar_resultado(&mut self, delta: i64, cx: &mut Context<Self>) {
        if self.resultados.is_empty() {
            return;
        }
        let total = self.resultados.len() as i64;
        let novo = match self.resultado_atual {
            Some(atual) => ((atual as i64 + delta).rem_euclid(total)) as usize,
            None => 0,
        };
        self.resultado_atual = Some(novo);
        let resultado = &self.resultados[novo];
        self.rolar_para_pagina(resultado.pagina_fisica);
        self.status = format!(
            "resultado {} de {} — página impressa {}",
            novo + 1,
            self.resultados.len(),
            resultado.rotulo_impresso
        );
        cx.notify();
    }

    /// Retângulos a destacar sobre a página `indice` (todos os resultados
    /// nela; os da página do resultado corrente ganham a cor forte).
    pub(crate) fn destaques_da_pagina(&self, indice: usize) -> Vec<(crate::motor_pdf::RetanguloNormalizado, bool)> {
        let pagina_corrente = self
            .resultado_atual
            .and_then(|atual| self.resultados.get(atual))
            .map(|r| r.pagina_fisica);
        self.resultados
            .iter()
            .filter(|r| r.pagina_fisica == indice)
            .flat_map(|r| {
                r.retangulos
                    .iter()
                    .map(move |ret| (*ret, pagina_corrente == Some(indice)))
            })
            .collect()
    }

    /// Rolagem automática do contrato (`SUMMA_NATIVO_ROLAR=1`): uma tela
    /// por passo, 16 ms entre passos, esperando cada página aparecer;
    /// ao chegar ao fim, emite `rolagem_fim`.
    pub(crate) fn iniciar_rolagem_automatica(&mut self, cx: &mut Context<Self>) {
        if self.rolando_auto || self.motor.is_none() {
            return;
        }
        self.rolando_auto = true;
        let fraca = cx.weak_entity();
        cx.spawn(async move |_esta, cx| {
            // O contrato manda rolar "depois da primeira página": espera
            // a página 1 rasterizada entrar na faixa visível e ser pintada
            // (o mesmo ponto que emite `primeira_pagina_pdf`) antes do
            // primeiro passo; sem isso a rolagem passa da página 1 antes
            // de ela rasterizar e o evento nunca sai.
            let mut esperas_iniciais = 0;
            loop {
                let pintou = fraca
                    .update(cx, |este, _cx| este.primeira_pagina_emitida)
                    .unwrap_or(true);
                if pintou || esperas_iniciais >= 1800 {
                    break;
                }
                esperas_iniciais += 1;
                cx.background_executor()
                    .timer(Duration::from_millis(16))
                    .await;
            }
            loop {
                let passo = fraca.update(cx, |este, cx| este.avancar_rolagem_um_passo(cx));
                let Ok(Some((faixa, terminou))) = passo else {
                    break;
                };
                let mut esperas = 0;
                loop {
                    cx.background_executor()
                        .timer(Duration::from_millis(16))
                        .await;
                    let prontas = fraca
                        .update(cx, |este, _cx| {
                            (faixa.0..=faixa.1).all(|i| este.paginas_imagem.contains_key(&i))
                        })
                        .unwrap_or(true);
                    if prontas || esperas >= 300 {
                        break;
                    }
                    esperas += 1;
                }
                if terminou {
                    break;
                }
            }
            let _ = fraca.update(cx, |este, cx| {
                este.rolando_auto = false;
                crate::emitir_evento_medicao("rolagem_fim", este.opcoes.medindo);
                cx.notify();
            });
        })
        .detach();
    }

    /// Um passo da rolagem automática: avança uma tela, pede as páginas
    /// da nova faixa e devolve (faixa, chegou_ao_fim).
    pub(crate) fn avancar_rolagem_um_passo(
        &mut self,
        cx: &mut Context<Self>,
    ) -> Option<((usize, usize), bool)> {
        if self.motor.is_none() || self.total_paginas() == 0 {
            return None;
        }
        let altura_tela = if self.altura_area_rolavel > 0.0 {
            self.altura_area_rolavel
        } else {
            600.0
        };
        let topo_maximo = (self.altura_total_da_coluna() - altura_tela).max(0.0);
        let topo_atual = -f32::from(self.scroll.offset().y);
        let novo_topo = (topo_atual + altura_tela).min(topo_maximo);
        self.scroll
            .set_offset(point(px(0.0), px(-novo_topo)));
        let faixa = self.faixa_na_janela(novo_topo, altura_tela);
        self.solicitar_paginas_da_faixa(faixa, cx);
        cx.notify();
        Some((faixa, novo_topo >= topo_maximo - 0.5))
    }

    pub(crate) fn slot_da_pagina(&self, indice: usize, cor_ausente: Hsla, cor_texto_ausente: Hsla) -> AnyElement {
        let largura = self.largura_slot;
        let altura = px(self.altura_slot(indice));
        let mut slot = div()
            .relative()
            .flex_shrink_0()
            .w(largura)
            .h(altura)
            .bg(white())
            .shadow_md()
            .rounded_sm();
        match self.paginas_imagem.get(&indice) {
            Some(imagem) => {
                slot = slot.child(
                    img(ImageSource::Render(imagem.clone()))
                        .w(largura)
                        .h(altura)
                        .object_fit(ObjectFit::Fill),
                );
                for (retangulo, corrente) in self.destaques_da_pagina(indice) {
                    let cor = if corrente {
                        hsla(0.11, 0.95, 0.62, 0.55)
                    } else {
                        hsla(0.13, 0.95, 0.65, 0.32)
                    };
                    slot = slot.child(
                        div()
                            .absolute()
                            .left(px(retangulo.x * f32::from(largura)))
                            .top(px(retangulo.y * f32::from(altura)))
                            .w(px(retangulo.largura * f32::from(largura)))
                            .h(px(retangulo.altura * f32::from(altura)))
                            .bg(cor),
                    );
                }
            }
            None => {
                let rotulo = self.rotulos.rotulo_de(indice);
                slot = slot.child(
                    div()
                        .size_full()
                        .flex()
                        .items_center()
                        .justify_center()
                        .bg(cor_ausente)
                        .child(
                            div()
                                .text_size(px(14.0))
                                .text_color(cor_texto_ausente)
                                .child(format!("página {rotulo} — rasterizando…")),
                        ),
                );
            }
        }
        slot.into_any_element()
    }
}

impl Render for LeitorPdf {
    fn render(&mut self, window: &mut Window, cx: &mut Context<Self>) -> impl IntoElement {
        self.emitir_primeira_pintura(window);
        self.atualizar_escala_e_largura(window.viewport_size(), window.scale_factor());
        self.aplicar_ganchos_iniciais(window, cx);

        let faixa = self.faixa_visivel();
        self.solicitar_paginas_da_faixa(faixa, cx);
        self.despejar_cache_distante(self.expandir_faixa(faixa, MARGEM_MANTER_PAGINAS));
        self.emitir_primeira_pagina(window, faixa);
        if faixa != self.ultima_faixa_visivel {
            // Os limites do ScrollHandle são do quadro anterior; o próximo
            // quadro lê os limites novos e pede o que faltar ali.
            self.ultima_faixa_visivel = faixa;
            let entidade = cx.entity();
            window.on_next_frame(move |_, app| { entidade.update(app, |_, cx| cx.notify()); });
        }

        let cores = Theme::global(cx).colors.clone();
        let total = self.total_paginas();
        let descricao_atual = if total > 0 {
            self.rotulos.descricao_pagina(faixa.0, total)
        } else if let Some(erro) = &self.erro {
            erro.clone()
        } else {
            self.status.clone()
        };
        let contador_busca = match self.resultado_atual {
            Some(atual) if !self.resultados.is_empty() => format!(
                "{}/{} · impressa {}",
                atual + 1,
                self.resultados.len(),
                self.resultados[atual].rotulo_impresso
            ),
            _ => String::new(),
        };
        let entidade = cx.entity();
        let campo_ir_clone = self.campo_ir_para.clone();
        let entidade_anterior = entidade.clone();
        let entidade_proximo = entidade.clone();

        let barra = div()
            .flex()
            .flex_row()
            .items_center()
            .gap_2()
            .px_3()
            .py_2()
            .border_b_1()
            .border_color(cores.border)
            .bg(cores.background)
            .child(
                div()
                    .text_size(px(14.0))
                    .font_weight(FontWeight::BOLD)
                    .text_color(cores.foreground)
                    .child("Summa · leitor PDF"),
            )
            .child(
                div()
                    .flex_1()
                    .text_size(px(13.0))
                    .text_color(cores.muted_foreground)
                    .child(descricao_atual),
            )
            .child(Input::new(&self.campo_ir_para).w(px(170.0)))
            .child(
                Button::new("leitor-ir-para")
                    .label("Ir")
                    .on_click(move |_, _, app| {
                        let digitado = campo_ir_clone.read(app).value().to_string();
                        entidade.update(app, |este, cx| este.ir_para_impressa(&digitado, cx));
                    }),
            )
            .child(Input::new(&self.campo_busca).w(px(190.0)))
            .child(
                Button::new("leitor-busca-anterior")
                    .label("Anterior")
                    .on_click(move |_, _, app| {
                        entidade_anterior.update(app, |este, cx| este.navegar_resultado(-1, cx))
                    }),
            )
            .child(
                Button::new("leitor-busca-proximo")
                    .label("Próximo")
                    .on_click(move |_, _, app| {
                        entidade_proximo.update(app, |este, cx| este.navegar_resultado(1, cx))
                    }),
            )
            .child(
                div()
                    .text_size(px(12.0))
                    .text_color(cores.muted_foreground)
                    .child(contador_busca),
            );

        let status = div()
            .px_3()
            .py_1()
            .border_b_1()
            .border_color(cores.border)
            .bg(cores.background)
            .child(
                div()
                    .text_size(px(12.0))
                    .text_color(cores.muted_foreground)
                    .child(self.status.clone()),
            );

        let corpo: AnyElement = if let Some(erro) = &self.erro {
            div()
                .flex_1()
                .flex()
                .items_center()
                .justify_center()
                .bg(cores.background)
                .child(
                    div()
                        .w(px(520.0))
                        .text_size(px(14.0))
                        .text_color(cores.foreground)
                        .child(erro.clone()),
                )
                .into_any_element()
        } else {
            div()
                .id("leitor-rolagem")
                .track_scroll(&self.scroll)
                .overflow_y_scroll()
                .flex_1()
                .bg(cores.background)
                .flex()
                .flex_col()
                .items_center()
                .gap(px(ESPACAMENTO_ENTRE_PAGINAS))
                .pt(px(16.0))
                .pb(px(16.0))
                .children(
                    (0..total).map(|indice| {
                        self.slot_da_pagina(indice, cores.border, cores.muted_foreground)
                    }),
                )
                .into_any_element()
        };

        div()
            .size_full()
            .flex()
            .flex_col()
            .bg(cores.background)
            .child(barra)
            .child(status)
            .child(corpo)
    }
}
