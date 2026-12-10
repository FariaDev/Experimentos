//! Casca do motor de fórmulas: LaTeX -> imagem rasterizada com métricas.
//!
//! É o ponto de troca do protótipo. Hoje o motor é o RaTeX puro (ver
//! README.md). A vista GPUI fala só com [`CacheDeFormulas`] e
//! [`FormulaRenderizada`], então trocar o motor (ex.: mitex+typst) não toca
//! no chat.

use std::{
    collections::HashMap,
    fmt,
    sync::{Arc, Mutex},
};

use gpui_kit::RenderImage;
use image::{Frame, RgbaImage};
use ratex_layout::{LayoutOptions, layout, to_display_list, validate_layout};
use ratex_parser::parse;
use ratex_render::{RenderOptions, render_to_png};
use ratex_types::math_style::MathStyle;

/// Margem lógica (px) em volta da fórmula dentro da imagem.
const MARGEM_PX: f32 = 6.0;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash)]
pub enum ModoFormula {
    /// `$...$` no meio do texto: estilo Text, baseline importa.
    Inline,
    /// `$$...$$` em bloco próprio: estilo Display, centrado pela vista.
    Bloco,
}

/// Um erro de renderização sempre carregando o LaTeX recebido.
#[derive(Debug, Clone)]
pub struct ErroFormula {
    pub latex: String,
    pub detalhe: String,
}

impl ErroFormula {
    fn novo(latex: &str, detalhe: impl Into<String>) -> Self {
        Self {
            latex: latex.into(),
            detalhe: detalhe.into(),
        }
    }
}

impl fmt::Display for ErroFormula {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        write!(
            f,
            "nao consegui renderizar a formula `{}`: {} \
             (esperado LaTeX matematico valido, ex.: \\frac{{a}}{{b}})",
            self.latex, self.detalhe
        )
    }
}

impl std::error::Error for ErroFormula {}

/// Resultado de uma fórmula: imagem pronta para `gpui::img` + métricas lógicas.
#[derive(Debug)]
pub struct FormulaRenderizada {
    pub imagem: Arc<RenderImage>,
    /// Largura lógica (px, antes do DPR) da caixa da imagem.
    pub largura_logica: f32,
    /// Altura lógica (px, antes do DPR) da caixa da imagem.
    pub altura_logica: f32,
    /// Distância da borda superior da caixa à linha de base alfabética.
    /// É o valor que `InlineElement::with_baseline` espera.
    pub baseline_logica: f32,
}

type CorRgb = [u8; 3];

/// O motor por trás da casca. Implementações devem ser `Send + Sync`.
pub trait MotorFormula: Send + Sync {
    fn renderizar(
        &self,
        latex: &str,
        modo: ModoFormula,
        cor: CorRgb,
        tamanho_px: f32,
        dpr: f32,
    ) -> Result<FormulaRenderizada, ErroFormula>;
}

/// Motor atual: RaTeX (parse -> layout -> display list -> PNG -> BGRA).
pub struct MotorRaTeX;

impl MotorFormula for MotorRaTeX {
    fn renderizar(
        &self,
        latex: &str,
        modo: ModoFormula,
        cor: CorRgb,
        tamanho_px: f32,
        dpr: f32,
    ) -> Result<FormulaRenderizada, ErroFormula> {
        let erro = |detalhe: String| ErroFormula::novo(latex, detalhe);
        let nodes = parse(latex).map_err(|e| erro(e.to_string()))?;
        let estilo = match modo {
            ModoFormula::Inline => MathStyle::Text,
            ModoFormula::Bloco => MathStyle::Display,
        };
        let opcoes = LayoutOptions {
            style: estilo,
            ..LayoutOptions::default()
        };
        let caixa = layout(&nodes, &opcoes);
        validate_layout(&caixa).map_err(erro)?;
        let lista = to_display_list(&caixa);
        let png = render_to_png(
            &lista,
            &RenderOptions {
                font_size: tamanho_px,
                padding: MARGEM_PX,
                device_pixel_ratio: dpr.clamp(0.25, 8.0),
                ..RenderOptions::default()
            },
        )
        .map_err(erro)?;
        let (largura_px, altura_px, bgra) = png_preta_para_bgra_colorida(&png, cor)
            .ok_or_else(|| erro("o PNG gerado nao decodificou como imagem RGBA".into()))?;
        let (w, h, d) = (lista.width as f32, lista.height as f32, lista.depth as f32);
        Ok(FormulaRenderizada {
            imagem: Arc::new(RenderImage::new(vec![Frame::new(
                RgbaImage::from_raw(largura_px, altura_px, bgra).ok_or_else(|| {
                    erro("dimensoes do PNG nao batem com os pixels decodificados".into())
                })?,
            )])),
            largura_logica: w * tamanho_px + 2.0 * MARGEM_PX,
            altura_logica: (h + d) * tamanho_px + 2.0 * MARGEM_PX,
            baseline_logica: MARGEM_PX + h * tamanho_px,
        })
    }
}

/// Atalho sem cache sobre o motor RaTeX, para quem só precisa de uma fórmula.
pub fn renderizar_formula(
    latex: &str,
    modo: ModoFormula,
    cor: CorRgb,
    tamanho_px: f32,
    dpr: f32,
) -> Result<FormulaRenderizada, ErroFormula> {
    MotorRaTeX.renderizar(latex, modo, cor, tamanho_px, dpr)
}

/// O RaTeX rasteriza glifos pretos sobre fundo branco opaco. Recolorimos pelo
/// luminoso: branco vira transparente, preto vira a cor do tema com alpha
/// cheio, e os meios-tons viram alpha parcial (antialiasing preservado).
/// Devolve (largura, altura, bytes BGRA com alpha não premultiplicado).
fn png_preta_para_bgra_colorida(png: &[u8], cor: CorRgb) -> Option<(u32, u32, Vec<u8>)> {
    let rgba = image::load_from_memory(png).ok()?.into_rgba8();
    let (largura, altura) = rgba.dimensions();
    let mut bytes = rgba.into_raw();
    let [r, g, b] = cor;
    for pixel in bytes.as_chunks_mut::<4>().0 {
        let alpha = 255 - pixel[0]; // raster em tons de cinza: canal R = luminoso
        pixel[0] = b;
        pixel[1] = g;
        pixel[2] = r;
        pixel[3] = alpha;
    }
    Some((largura, altura, bytes))
}

type ChaveCache = (String, ModoFormula, CorRgb, u32, u32);
type ResultadoCacheado = Result<Arc<FormulaRenderizada>, ErroFormula>;

/// Cache por (latex, modo, cor, tamanho, dpr). Durante o streaming a mesma
/// fórmula é pedida a cada repaint; sem cache ela seria re-renderizada toda vez.
pub struct CacheDeFormulas {
    motor: Arc<dyn MotorFormula>,
    cache: Mutex<HashMap<ChaveCache, ResultadoCacheado>>,
    renderizacoes: Mutex<usize>,
}

impl CacheDeFormulas {
    pub fn novo() -> Self {
        Self::com_motor(Arc::new(MotorRaTeX))
    }

    pub fn com_motor(motor: Arc<dyn MotorFormula>) -> Self {
        Self {
            motor,
            cache: Mutex::new(HashMap::new()),
            renderizacoes: Mutex::new(0),
        }
    }

    pub fn obter(
        &self,
        latex: &str,
        modo: ModoFormula,
        cor: CorRgb,
        tamanho_px: f32,
        dpr: f32,
    ) -> Result<Arc<FormulaRenderizada>, ErroFormula> {
        let chave: ChaveCache = (
            latex.into(),
            modo,
            cor,
            tamanho_px.to_bits(),
            dpr.to_bits(),
        );
        let mut cache = self.cache.lock().expect("lock do cache de formulas");
        if let Some(resultado) = cache.get(&chave) {
            return resultado.clone();
        }
        *self.renderizacoes.lock().expect("lock do contador") += 1;
        let resultado = self
            .motor
            .renderizar(latex, modo, cor, tamanho_px, dpr)
            .map(Arc::new);
        cache.insert(chave, resultado.clone());
        resultado
    }

    /// Quantas vezes o motor foi chamado de verdade (cache miss, erro incluso).
    pub fn quantas_renderizacoes(&self) -> usize {
        *self.renderizacoes.lock().expect("lock do contador")
    }
}

impl Default for CacheDeFormulas {
    fn default() -> Self {
        Self::novo()
    }
}

#[cfg(test)]
mod testes {
    use super::*;

    const PRETO: CorRgb = [20, 20, 20];
    const BRANCO: CorRgb = [240, 240, 240];

    #[test]
    fn fracao_inline_renderiza_com_metricas_e_baseline_coerentes() {
        let cache = CacheDeFormulas::novo();
        let formula = cache
            .obter(r"\frac{a}{b}", ModoFormula::Inline, PRETO, 16.0, 2.0)
            .expect("fracao valida deve renderizar");
        assert!(formula.largura_logica > 12.0, "largura: {}", formula.largura_logica);
        assert!(formula.altura_logica > 12.0, "altura: {}", formula.altura_logica);
        // A baseline fica dentro da caixa: nem no topo nem embaixo da imagem.
        assert!(formula.baseline_logica > MARGEM_PX, "baseline: {}", formula.baseline_logica);
        assert!(
            formula.baseline_logica < formula.altura_logica - 1.0,
            "baseline {} deve ficar acima do fundo {}",
            formula.baseline_logica,
            formula.altura_logica
        );
    }

    #[test]
    fn latex_invalido_devolve_erro_com_o_texto_recebido() {
        let cache = CacheDeFormulas::novo();
        let erro = cache
            .obter(r"\frac{a}{", ModoFormula::Bloco, PRETO, 20.0, 2.0)
            .expect_err("latex truncado deve dar erro");
        assert_eq!(erro.latex, r"\frac{a}{");
        let mensagem = erro.to_string();
        assert!(mensagem.contains(r"\frac{a}{"), "mensagem: {mensagem}");
        assert!(mensagem.contains("esperado LaTeX"), "mensagem: {mensagem}");
    }

    #[test]
    fn segunda_pedida_da_mesma_formula_nao_chama_o_motor_de_novo() {
        let cache = CacheDeFormulas::novo();
        let primeira = cache
            .obter(r"e^{i\pi} + 1 = 0", ModoFormula::Inline, PRETO, 16.0, 2.0)
            .expect("deve renderizar");
        let segunda = cache
            .obter(r"e^{i\pi} + 1 = 0", ModoFormula::Inline, PRETO, 16.0, 2.0)
            .expect("deve vir do cache");
        assert!(Arc::ptr_eq(&primeira, &segunda));
        assert_eq!(cache.quantas_renderizacoes(), 1);
    }

    #[test]
    fn cor_modo_e_tamanho_diferentes_geram_chaves_diferentes() {
        let cache = CacheDeFormulas::novo();
        cache.obter("x^2", ModoFormula::Inline, PRETO, 16.0, 2.0).unwrap();
        cache.obter("x^2", ModoFormula::Inline, BRANCO, 16.0, 2.0).unwrap();
        cache.obter("x^2", ModoFormula::Bloco, PRETO, 16.0, 2.0).unwrap();
        cache.obter("x^2", ModoFormula::Inline, PRETO, 20.0, 2.0).unwrap();
        assert_eq!(cache.quantas_renderizacoes(), 4);
        // Repetir a primeira nao renderiza de novo.
        cache.obter("x^2", ModoFormula::Inline, PRETO, 16.0, 2.0).unwrap();
        assert_eq!(cache.quantas_renderizacoes(), 4);
    }

    #[test]
    fn matriz_e_soma_com_limites_renderizam_em_bloco() {
        let cache = CacheDeFormulas::novo();
        let matriz = cache
            .obter(
                r"\begin{pmatrix} a & b \\ c & d \end{pmatrix}",
                ModoFormula::Bloco,
                PRETO,
                20.0,
                2.0,
            )
            .expect("matriz deve renderizar");
        assert!(matriz.altura_logica > matriz.largura_logica * 0.5);
        cache
            .obter(r"\sum_{k=1}^{n} k = \frac{n(n+1)}{2}", ModoFormula::Bloco, PRETO, 20.0, 2.0)
            .expect("soma deve renderizar");
        cache
            .obter(r"\int_0^1 x^2\,dx = \frac{1}{3}", ModoFormula::Bloco, PRETO, 20.0, 2.0)
            .expect("integral deve renderizar");
    }
}
