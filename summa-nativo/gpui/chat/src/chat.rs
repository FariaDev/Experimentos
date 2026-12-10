//! A vista do chat: um `TextView` do gpui-component recebendo o texto do
//! tutor em streaming, com dois plugins que trocam os nós de matemática do
//! parser markdown por imagens da casca [`crate::formula`].

use std::{
    sync::Arc,
    time::{Duration, SystemTime, UNIX_EPOCH},
};

use gpui_kit::{
    App, AppContext as _, Context, Entity, Hsla, InteractiveElement as _, IntoElement,
    ParentElement, Render, Rgba, ScrollHandle, StatefulInteractiveElement as _, Styled, Task,
    Window, div, img, px,
};
use gpui_kit::component::{
    ActiveTheme as _,
    h_flex,
    text::{
        InlineElement, InlineRenderContext, MarkdownExtensions, MarkdownNode,
        MarkdownParseContext, MarkdownPlugin, TextView, TextViewState, markdown_ast,
    },
    v_flex,
};

use crate::formula::{CacheDeFormulas, ModoFormula};

/// A resposta fixa do tutor. Chega em pedaços de ~20 caracteres a cada 30 ms.
pub const TEXTO_DO_TUTOR: &str = r#"Claro! Vamos resolver juntos, passo a passo.

Primeiro, o que é uma **identidade de Euler**? Ela liga os números mais famosos da matemática:

$e^{i\pi} + 1 = 0$

Repare que o $e$ aparece elevado a $i\pi$. Uma fração simples como $\frac{a}{b}$ já mostra a ideia de divisão que vamos usar.

O plano é este:

- Escrever a integral $\int_0^1 x^2\,dx$ e justificar cada passo
- Conferir o resultado com a soma $\sum_{k=1}^{n} k$
- Guardar o truque no seu resumo com `anotar("euler")`

## A integral

Para começar, a integral de $x^2$ de $0$ a $1$ vale um terço. Veja a conta completa:

$$\int_0^1 x^2\,dx = \frac{1}{3}$$

O expoente desce e vira denominador: quem tinha $x^2$ ganha um $\frac{1}{3}$.

## A soma dos primeiros números

Somar $1 + 2 + \cdots + n$ tem fórmula fechada:

$$\sum_{k=1}^{n} k = \frac{n(n+1)}{2}$$

## E matrizes?

Uma matriz $2 \times 2$ qualquer se escreve assim, com o determinante à mão:

$$\begin{pmatrix} a & b \\ c & d \end{pmatrix}$$

Se $ad - bc$ for zero, a matriz é **singular** e não tem inversa. Tente lembrar: o que acontece com $\frac{1}{0}$?
"#;

/// Divide `texto` em pedaços de ~`por` caracteres (respeitando chars UTF-8).
/// Com `limite`, só os primeiros `limite` caracteres entram (captura no meio).
pub fn pedacos_streaming(texto: &str, por: usize, limite: Option<usize>) -> Vec<String> {
    let total = limite.unwrap_or(usize::MAX).min(texto.chars().count());
    let mut pedacos = Vec::new();
    let mut atual = String::new();
    for (i, ch) in texto.chars().enumerate() {
        if i >= total {
            break;
        }
        atual.push(ch);
        if atual.chars().count() >= por {
            pedacos.push(std::mem::take(&mut atual));
        }
    }
    if !atual.is_empty() {
        pedacos.push(atual);
    }
    pedacos
}

/// `true` se o texto tem um `$$` aberto e ainda não fechado — o meio de uma
/// fórmula em bloco durante o streaming.
pub fn dolar_bloco_aberto(texto: &str) -> bool {
    let mut aberto = false;
    let mut resto = texto;
    while let Some(pos) = resto.find("$$") {
        aberto = !aberto;
        resto = &resto[pos + 2..];
    }
    aberto
}

fn cor_rgb(cor: Hsla) -> [u8; 3] {
    let rgba: Rgba = cor.into();
    [
        (rgba.r * 255.0).round() as u8,
        (rgba.g * 255.0).round() as u8,
        (rgba.b * 255.0).round() as u8,
    ]
}

fn no_formula(nome: &'static str, latex: String, inline: bool, fonte: String) -> MarkdownNode {
    let delimitado = if inline {
        format!("${latex}$")
    } else {
        format!("$${latex}$$")
    };
    MarkdownNode::new(nome, latex.clone())
        .text(delimitado)
        .markdown(fonte)
        .accessibility_label(format!("Formula: {latex}"))
}

/// Plugin inline: reivindica `InlineMath` (`$...$`) e devolve um objeto inline
/// alinhado pela baseline. Se o motor falhar, devolve `None` e o TextView
/// mostra o texto cru (`$...$`) como fallback atômico.
struct PluginFormulaInline {
    cache: Arc<CacheDeFormulas>,
}

impl MarkdownPlugin for PluginFormulaInline {
    fn name(&self) -> &str {
        "formula-inline"
    }

    fn parse(
        &self,
        node: &markdown_ast::Node,
        cx: &MarkdownParseContext<'_>,
    ) -> Option<MarkdownNode> {
        let markdown_ast::Node::InlineMath(math) = node else {
            return None;
        };
        let fonte = cx
            .node_source(node)
            .map(str::to_string)
            .unwrap_or_else(|| format!("${}$", math.value));
        Some(no_formula("formula-inline", math.value.clone(), true, fonte))
    }

    fn render_inline(
        &self,
        node: &MarkdownNode,
        context: &InlineRenderContext,
        window: &mut Window,
        _cx: &mut App,
    ) -> Option<InlineElement> {
        let latex = node.data::<String>()?;
        let cor = cor_rgb(context.text_style().color);
        let tamanho: f32 = context.font_size().into();
        let formula = self.cache.obter(
            latex,
            ModoFormula::Inline,
            cor,
            tamanho,
            window.scale_factor(),
        );
        let formula = formula.ok()?;
        Some(
            InlineElement::new(
                img(formula.imagem.clone())
                    .w(px(formula.largura_logica))
                    .h(px(formula.altura_logica)),
            )
            .with_baseline(px(formula.baseline_logica)),
        )
    }
}

/// Plugin de bloco: reivindica `Math` (`$$...$$`) e o desenha centrado.
/// Em caso de erro, mostra o LaTeX cru em vez de quebrar a tela.
struct PluginFormulaBloco {
    cache: Arc<CacheDeFormulas>,
}

impl PluginFormulaBloco {
    fn imagem_ou_texto(&self, latex: &str, window: &mut Window, cx: &mut App) -> gpui_kit::AnyElement {
        let cor = cor_rgb(cx.theme().foreground);
        let tamanho = 21.0f32;
        match self
            .cache
            .obter(latex, ModoFormula::Bloco, cor, tamanho, window.scale_factor())
        {
            Ok(formula) => img(formula.imagem.clone())
                .w(px(formula.largura_logica))
                .h(px(formula.altura_logica))
                .into_any_element(),
            Err(_) => div()
                .text_color(cx.theme().muted_foreground)
                .child(format!("$${latex}$$"))
                .into_any_element(),
        }
    }
}

impl MarkdownPlugin for PluginFormulaBloco {
    fn is_block(&self) -> bool {
        true
    }

    fn name(&self) -> &str {
        "formula-bloco"
    }

    fn parse(
        &self,
        node: &markdown_ast::Node,
        cx: &MarkdownParseContext<'_>,
    ) -> Option<MarkdownNode> {
        if let markdown_ast::Node::Math(math) = node {
            let fonte = cx
                .node_source(node)
                .map(str::to_string)
                .unwrap_or_else(|| format!("$${}$$", math.value));
            return Some(no_formula("formula-bloco", math.value.clone(), false, fonte));
        }
        // `$$x$$` de uma linha só pode chegar como parágrafo com o delimitador.
        let markdown_ast::Node::Paragraph(_) = node else {
            return None;
        };
        let fonte = cx.node_source(node)?.trim();
        let corpo = fonte.strip_prefix("$$")?.strip_suffix("$$")?.trim();
        if corpo.is_empty() {
            return None;
        }
        Some(no_formula("formula-bloco", corpo.to_string(), false, fonte.to_string()))
    }

    fn render(&self, node: &MarkdownNode, window: &mut Window, cx: &mut App) -> impl IntoElement {
        let latex = node
            .data::<String>()
            .expect("no de formula-bloco sempre carrega o latex");
        let imagem = self.imagem_ou_texto(latex, window, cx);
        div()
            .w_full()
            .flex()
            .justify_center()
            .py_2()
            .child(imagem)
    }
}

pub struct ChatView {
    markdown_state: Entity<TextViewState>,
    scroll_handle: ScrollHandle,
    cache: Arc<CacheDeFormulas>,
    avisei_primeira_pintura: bool,
    _tarefa_stream: Task<()>,
}

impl ChatView {
    pub fn novo(_window: &mut Window, cx: &mut Context<Self>) -> Self {
        let markdown_state = cx.new(|cx| TextViewState::markdown("", cx));
        let scroll_handle = ScrollHandle::new();
        let cache = Arc::new(CacheDeFormulas::novo());
        let limite = std::env::var("SUMMA_NATIVO_STREAM_LIMITE")
            .ok()
            .and_then(|v| v.parse::<usize>().ok());
        let congelar = std::env::var("SUMMA_NATIVO_CONGELAR_NO_DOLAR_ABERTO").is_ok();
        let depurar = std::env::var("SUMMA_NATIVO_STREAM_DEBUG").is_ok();
        let pedacos = pedacos_streaming(TEXTO_DO_TUTOR, 20, limite);
        let tarefa_stream = cx.spawn(async move |weak, cx| {
            let mut acumulado = String::new();
            for (indice, pedaco) in pedacos.into_iter().enumerate() {
                let timer = cx.background_executor().timer(Duration::from_millis(30));
                timer.await;
                acumulado.push_str(&pedaco);
                if depurar {
                    eprintln!("[stream] pedaco {indice}: {pedaco:?}");
                }
                let vivo = weak
                    .update(cx, |view, cx| {
                        view.markdown_state
                            .update(cx, |state, cx| state.push_str(&pedaco, cx));
                        view.scroll_handle.scroll_to_bottom();
                    })
                    .is_ok();
                if !vivo || (congelar && dolar_bloco_aberto(&acumulado)) {
                    break;
                }
            }
            if depurar {
                eprintln!("[stream] fim, {} chars", acumulado.chars().count());
            }
        });
        Self {
            markdown_state,
            scroll_handle,
            cache,
            avisei_primeira_pintura: false,
            _tarefa_stream: tarefa_stream,
        }
    }

    fn extensoes_markdown(&self) -> MarkdownExtensions {
        MarkdownExtensions::default()
            .plugin(PluginFormulaInline {
                cache: self.cache.clone(),
            })
            .plugin(PluginFormulaBloco {
                cache: self.cache.clone(),
            })
            .parser_revision(1)
    }

    fn avisar_primeira_pintura(&mut self) {
        if self.avisei_primeira_pintura {
            return;
        }
        self.avisei_primeira_pintura = true;
        if std::env::var("SUMMA_NATIVO_MEDIR").is_ok() {
            let epoch_ms = SystemTime::now()
                .duration_since(UNIX_EPOCH)
                .map(|d| d.as_millis() as u64)
                .unwrap_or_default();
            println!("{{\"evento\":\"primeira_pintura\",\"epoch_ms\":{epoch_ms}}}");
        }
    }
}

impl Render for ChatView {
    fn render(&mut self, _window: &mut Window, cx: &mut Context<Self>) -> impl IntoElement {
        self.avisar_primeira_pintura();
        v_flex()
            .id("chat")
            .size_full()
            .bg(cx.theme().background)
            .p_5()
            .pt(px(34.0))
            .gap_3()
            .child(
                h_flex()
                    .gap_2()
                    .items_center()
                    .child(
                        div()
                            .text_sm()
                            .text_color(cx.theme().muted_foreground)
                            .child("Tutor — resposta em streaming (protótipo GPUI)"),
                    ),
            )
            .child(
                div()
                    .id("chat-scroll")
                    .flex_1()
                    .w_full()
                    .track_scroll(&self.scroll_handle)
                    .overflow_y_scroll()
                    .child(
                        div()
                            .w(px(680.0))
                            .mx_auto()
                            .text_size(px(16.0))
                            .child(
                                TextView::new(&self.markdown_state)
                                    .selectable(true)
                                    .stream_fade(false)
                                    .markdown_extensions(self.extensoes_markdown()),
                            ),
                    ),
            )
    }
}

#[cfg(test)]
mod testes {
    use super::*;

    #[test]
    fn pedacos_juntos_reconstroem_o_texto() {
        let pedacos = pedacos_streaming(TEXTO_DO_TUTOR, 20, None);
        assert_eq!(pedacos.concat(), TEXTO_DO_TUTOR);
        assert!(pedacos.len() > 10);
        assert!(pedacos.iter().all(|p| p.chars().count() <= 20));
    }

    #[test]
    fn limite_encurta_o_streaming() {
        let pedacos = pedacos_streaming(TEXTO_DO_TUTOR, 20, Some(50));
        assert_eq!(pedacos.concat().chars().count(), 50);
    }

    #[test]
    fn dolar_bloco_sem_fechar_e_detectado() {
        assert!(dolar_bloco_aberto("antes $$\n\\int_0^1 x^2"));
        assert!(!dolar_bloco_aberto("antes $$\nx\n$$ depois"));
        assert!(!dolar_bloco_aberto("sem formula nenhuma"));
        // O meio do texto fixo, logo depois do `$$` da integral em bloco
        // (a primeira `\int` do texto é a inline, na lista), está aberto.
        let abertura = TEXTO_DO_TUTOR.find(r"$$\int_0^1").unwrap();
        let meio = &TEXTO_DO_TUTOR[..abertura + 2 + r"\int_0^1 x^2".len()];
        assert!(dolar_bloco_aberto(meio));
    }
}
