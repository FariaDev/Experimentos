//! Vista do app: cabeçalho, abas e os três painéis da fatia.
//! Separado do `main.rs` só para manter cada arquivo abaixo de 500
//! linhas (REGRAS.md); o estado e as tarefas moram no `main`.

use rune::tok::{self, type_};
use rune::{Color, Cx, El, ScrollSpec, Tx, col, el, row, spacer, text, text_input};
use rune_kit::Kit;

use crate::chat;
use crate::{Aba, Estado, config, iniciar_busca, ir_para_impressa, passo_busca};

/// Botão simples da fatia: rótulo centrado, destaque quando ativo.
fn botao(rotulo: &str, ativo: bool, cor_destaque: Color, fundo: Color, borda: Color, texto_cor: Color, acao: impl Fn(&mut Estado) + 'static) -> El {
    el()
        .px(10.0)
        .py(6.0)
        .radius(8.0)
        .fill(if ativo { cor_destaque } else { fundo })
        .border(1.0, borda)
        .on_press(acao)
        .child(text(rotulo.to_string()).font(type_::LABEL).color(if ativo { Color::WHITE } else { texto_cor }))
}

fn texto_erro(s: &Estado) -> String {
    s.erro_pdf.clone().unwrap_or_default()
}

fn vista_leitor(s: &Estado, t: &tok::Theme, escuro: bool) -> El {
    let destaque = tok::accent(0, escuro);
    let campo_ir = text_input(&s.ir_edit, type_::BODY.lh(24.0))
        .key("ir")
        .label("Página impressa")
        .single_line()
        .w(110.0)
        .px(8.0)
        .py(4.0)
        .radius(6.0)
        .fill(t.control_track)
        .color(t.text)
        .placeholder("700", t.text_secondary)
        .on_edit(|estado: &mut Estado| &mut estado.ir_edit)
        .on_submit(|estado: &mut Estado, _tx: &mut Tx| ir_para_impressa(estado));
    let campo_busca = text_input(&s.termo_edit, type_::BODY.lh(24.0))
        .key("busca")
        .label("Buscar neste PDF")
        .single_line()
        .w(170.0)
        .px(8.0)
        .py(4.0)
        .radius(6.0)
        .fill(t.control_track)
        .color(t.text)
        .placeholder("quaterniao", t.text_secondary)
        .on_edit(|estado: &mut Estado| &mut estado.termo_edit)
        .on_submit(|estado: &mut Estado, _tx: &mut Tx| iniciar_busca(estado));
    let barra = row()
        .w_full()
        .px(12.0)
        .py(8.0)
        .gap(8.0)
        .center_y()
        .fill(t.card)
        .border(1.0, t.card_border)
        .child(campo_ir)
        .child(botao("Ir", false, destaque, t.card, t.card_border, t.text, ir_para_impressa))
        .child(text(format!("Página {} — física {} de {}", s.rotulo_atual(), s.pagina_atual, s.total_paginas())).font(type_::LABEL).color(t.text_secondary))
        .child(campo_busca)
        .child(botao("Buscar", false, destaque, t.card, t.card_border, t.text, iniciar_busca))
        .child(text(s.texto_contador()).key("contador").font(type_::LABEL).color(t.text))
        .child(botao("Próximo", false, destaque, t.card, t.card_border, t.text, |estado: &mut Estado| passo_busca(estado, true)))
        .child(botao("Anterior", false, destaque, t.card, t.card_border, t.text, |estado: &mut Estado| passo_busca(estado, false)));
    let (largura_px, altura_px) = s.pagina_tamanho;
    let pagina = if largura_px > 0 && altura_px > 0 {
        let largura = 640.0f32;
        let altura = largura * altura_px as f32 / largura_px.max(1) as f32;
        el().key("pagina").size(largura, altura).radius(4.0).clip_rounded(4.0).pixels(&s.pagina_pixels)
    } else {
        let aviso = match &s.erro_pdf {
            Some(erro) => erro.clone(),
            None => "Abrindo o PDF…".to_string(),
        };
        el().key("pagina-aviso").padding(24.0).child(text(aviso).font(type_::BODY).color(t.text_secondary))
    };
    col()
        .w_full()
        .grow(1.0)
        .child(barra)
        .child(
            col()
                .w_full()
                .grow(1.0)
                .items_center()
                .scroll(ScrollSpec { stick_bottom: false })
                .child(pagina),
        )
}

fn vista_chat(s: &Estado, kit: &Kit, t: &tok::Theme) -> El {
    col()
        .w_full()
        .grow(1.0)
        .scroll(ScrollSpec { stick_bottom: true })
        .child(
            col()
                .w_full()
                .padding(20.0)
                .gap(8.0)
                .child(chat::vista(kit, s.chat_pos))
                .child(text("Streaming fixo: pedaços de ~20 caracteres a cada 30 ms, pelo Markdown do rune-kit com RaTeX (wasmi).").font(type_::LABEL).color(t.text_secondary)),
        )
}

fn vista_geogebra(s: &Estado, t: &tok::Theme) -> El {
    let quadro = match s.geo.slot() {
        Some(slot) => el().key("geo-quadro").w_full().grow(1.0).fill(t.card).border(1.0, t.card_border).native_view(slot),
        None => el().key("geo-sem-slot").w_full().grow(1.0).fill(t.card).child(text("Slot nativo do GeoGebra indisponível.").font(type_::BODY).color(t.text_secondary)),
    };
    let mut raiz = col().w_full().grow(1.0).padding(12.0).gap(8.0).child(quadro);
    if let Some(erro) = s.geo.erro() {
        raiz = raiz.child(text(format!("GeoGebra: {erro}")).font(type_::LABEL).color(t.text_secondary));
    } else if !s.geo.anexado() {
        raiz = raiz.child(text("Anexando a WKWebView do GeoGebra…").font(type_::LABEL).color(t.text_secondary));
    }
    raiz
}

/// Vista raiz: cabeçalho, abas e o painel da aba ativa.
pub(crate) fn vista(s: &Estado, cx: &mut Cx<Estado>) -> El {
    let escuro = config().tema_escuro.unwrap_or_else(|| cx.system_dark());
    let t = tok::theme(escuro);
    let kit = Kit::neutral(escuro);
    let destaque = tok::accent(0, escuro);
    let titulo_status = if s.erro_pdf.is_some() {
        texto_erro(s)
    } else if s.pagina_atual > 0 {
        format!("Página impressa {} · física {} de {}", s.rotulo_atual(), s.pagina_atual, s.total_paginas())
    } else {
        "Summa Nativo — Rune".to_string()
    };
    let cabecalho = row()
        .w_full()
        .px(12.0)
        .py(10.0)
        .gap(12.0)
        .center_y()
        .fill(t.bg)
        .child(text("Summa Nativo — Rune").font(type_::TITLE).color(t.text))
        .child(spacer())
        .child(text(titulo_status).font(type_::LABEL).color(t.text_secondary));
    let abas = row()
        .w_full()
        .px(12.0)
        .pb(8.0)
        .gap(8.0)
        .fill(t.bg)
        .child(botao("Leitor", s.aba == Aba::Leitor, destaque, t.card, t.card_border, t.text, |estado: &mut Estado| estado.aba = Aba::Leitor))
        .child(botao("Chat", s.aba == Aba::Chat, destaque, t.card, t.card_border, t.text, |estado: &mut Estado| estado.aba = Aba::Chat))
        .child(botao("GeoGebra", s.aba == Aba::GeoGebra, destaque, t.card, t.card_border, t.text, |estado: &mut Estado| estado.aba = Aba::GeoGebra));
    let conteudo = match s.aba {
        Aba::Leitor => vista_leitor(s, &t, escuro),
        Aba::Chat => vista_chat(s, &kit, &t),
        Aba::GeoGebra => vista_geogebra(s, &t),
    };
    col().w_full().h_full().fill(t.bg).child(cabecalho).child(abas).child(conteudo)
}
