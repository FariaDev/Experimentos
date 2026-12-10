//! A view GPUI do leitor: barra (página impressa/física, ir para, busca),
//! coluna rolável virtualizada e cache limitado de páginas rasterizadas.
//!
//! Virtualização em duas camadas: o layout monta só esqueleto de página
//! (tamanho certo, fundo branco) para as `total` páginas, e o raster de
//! verdade só é pedido para a faixa visível ± `MARGEM_PEDIDO_PAGINAS`,
//! fora da thread de interface. O cache guarda no máximo
//! `LIMITE_PAGINAS_RASTERIZADAS` imagens: o visível mais vizinhos próximos
//! (rolagem rápida não pisca porque a página vizinha já está no cache).

use std::collections::{HashMap, HashSet};
use std::path::PathBuf;
use std::sync::Arc;

use gpui::*;
use gpui_kit::component::input::{InputEvent, InputState};
use image::{Frame, RgbaImage};

use crate::busca::ResultadoBusca;
use crate::motor_pdf::{MotorHayro, MotorPdf, TextoPagina};
use crate::rotulos::Rotulos;

/// Teto do cache de imagens rasterizadas (CPU + textura GPU somados).
/// A página visível ocupa a maior parte da janela; ±2 vizinhas cobrem a
/// rolagem comum sem repintar, e a folga até 8 absorve o salto de busca
/// sem despejar a página de onde se saltou. Cada imagem aqui tem
/// ~1700×2400 px BGRA ≈ 16 MB no pior caso (retina, largura máxima).
pub const LIMITE_PAGINAS_RASTERIZADAS: usize = 8;

/// Páginas pedidas além da faixa visível (cima e baixo).
pub(crate) const MARGEM_PEDIDO_PAGINAS: usize = 2;
/// Folga mantida no cache antes de despejar (em volta do visível).
pub(crate) const MARGEM_MANTER_PAGINAS: usize = 3;
/// Espaço entre páginas na coluna, em pontos.
pub(crate) const ESPACAMENTO_ENTRE_PAGINAS: f32 = 16.0;
/// Respiro no topo da coluna, em pontos.
pub(crate) const RESPIRO_DO_TOPO: f32 = 16.0;

/// Opções vindas do binário: medição e ganchos de captura (documentados
/// no README como ajuda para as capturas da fase 0).
#[derive(Debug, Clone, Default)]
pub struct OpcoesLeitor {
    /// `SUMMA_NATIVO_MEDIR=1`: emitir os eventos JSON do contrato.
    pub medindo: bool,
    /// `SUMMA_NATIVO_ROLAR=1`: rolar o documento inteiro ao abrir.
    pub rolar_auto: bool,
    /// `SUMMA_LEITOR_IR_PARA`: página impressa para onde pular na abertura.
    pub ir_para_impressa_inicial: Option<String>,
    /// `SUMMA_LEITOR_BUSCAR`: termo a buscar na abertura (com destaque).
    pub buscar_inicial: Option<String>,
}

pub struct LeitorPdf {
    pub(crate) opcoes: OpcoesLeitor,
    pub(crate) motor: Option<Arc<dyn MotorPdf>>,
    pub(crate) erro: Option<String>,
    pub(crate) rotulos: Rotulos,
    pub(crate) dimensoes: Vec<(f32, f32)>,
    pub(crate) textos: Option<Arc<Vec<TextoPagina>>>,
    pub(crate) paginas_imagem: HashMap<usize, Arc<RenderImage>>,
    pub(crate) solicitadas: HashSet<usize>,
    pub(crate) paginas_com_falha: HashSet<usize>,
    pub(crate) escala_cacheada: f32,
    pub(crate) largura_slot: Pixels,
    pub(crate) altura_area_rolavel: f32,
    pub(crate) ultima_faixa_visivel: (usize, usize),
    pub(crate) scroll: ScrollHandle,
    pub(crate) campo_ir_para: Entity<InputState>,
    pub(crate) campo_busca: Entity<InputState>,
    pub(crate) resultados: Vec<ResultadoBusca>,
    pub(crate) resultado_atual: Option<usize>,
    pub(crate) status: String,
    pub(crate) primeira_pintura_emitida: bool,
    pub(crate) primeira_pagina_emitida: bool,
    pub(crate) rolando_auto: bool,
    pub(crate) ir_para_inicial_pendente: Option<String>,
    pub(crate) busca_inicial_pendente: Option<String>,
    pub(crate) _assinaturas: Vec<Subscription>,
}

impl LeitorPdf {
    pub fn new(
        caminho: PathBuf,
        bytes: Vec<u8>,
        opcoes: OpcoesLeitor,
        window: &mut Window,
        cx: &mut Context<Self>,
    ) -> Self {
        let campo_ir_para = cx.new(|cx| {
            InputState::new(window, cx).placeholder("página impressa (ex.: 700)")
        });
        let campo_busca = cx.new(|cx| {
            InputState::new(window, cx).placeholder("buscar (ex.: quaterniao)")
        });

        let campo_ir_para_copia = campo_ir_para.clone();
        let assinatura_ir_para = cx.subscribe_in(
            &campo_ir_para,
            window,
            move |este, _campo, evento: &InputEvent, _window, cx| {
                if matches!(evento, InputEvent::PressEnter { .. }) {
                    let digitado = campo_ir_para_copia.read(cx).value().to_string();
                    este.ir_para_impressa(&digitado, cx);
                }
            },
        );
        let campo_busca_copia = campo_busca.clone();
        let assinatura_busca = cx.subscribe_in(
            &campo_busca,
            window,
            move |este, _campo, evento: &InputEvent, _window, cx| match evento {
                InputEvent::Change => {
                    let digitado = campo_busca_copia.read(cx).value().to_string();
                    este.buscar_digitado(&digitado, cx);
                }
                InputEvent::PressEnter { .. } => este.navegar_resultado(1, cx),
                _ => {}
            },
        );

        let leitor = Self {
            opcoes: opcoes.clone(),
            motor: None,
            erro: None,
            rotulos: Rotulos::default(),
            dimensoes: Vec::new(),
            textos: None,
            paginas_imagem: HashMap::new(),
            solicitadas: HashSet::new(),
            paginas_com_falha: HashSet::new(),
            escala_cacheada: 2.0,
            largura_slot: px(820.0),
            altura_area_rolavel: 600.0,
            ultima_faixa_visivel: (0, 0),
            scroll: ScrollHandle::new(),
            campo_ir_para,
            campo_busca,
            resultados: Vec::new(),
            resultado_atual: None,
            status: "abrindo o PDF…".to_string(),
            primeira_pintura_emitida: false,
            primeira_pagina_emitida: false,
            rolando_auto: false,
            ir_para_inicial_pendente: opcoes.ir_para_impressa_inicial.clone(),
            busca_inicial_pendente: opcoes.buscar_inicial.clone(),
            _assinaturas: vec![assinatura_ir_para, assinatura_busca],
        };

        // Análise do PDF fora da thread de interface; o quadro inicial
        // mostra o estado de abertura sem bloquear a pintura.
        let fraca = cx.weak_entity();
        let caminho_abertura = caminho.clone();
        cx.spawn(async move |_esta, cx| {
            let tarefa = cx
                .background_executor()
                .spawn(async move { MotorHayro::abrir(bytes) });
            let resultado = tarefa.await;
            let _ = fraca.update(cx, |este, cx| {
                este.registrar_abertura(resultado, &caminho_abertura, cx);
            });
        })
        .detach();
        leitor
    }

    pub(crate) fn registrar_abertura(
        &mut self,
        resultado: Result<MotorHayro, String>,
        caminho: &PathBuf,
        cx: &mut Context<Self>,
    ) {
        match resultado {
            Ok(motor_hayro) => {
                self.rotulos = motor_hayro.rotulos();
                self.dimensoes = motor_hayro.dimensoes_pontos();
                let total = motor_hayro.total_paginas();
                self.motor = Some(Arc::new(motor_hayro));
                self.status = format!("{total} páginas");
                self.iniciar_extracao_de_textos(cx);
            }
            Err(erro) => {
                self.erro = Some(format!(
                    "não consegui abrir o PDF em '{}': {erro}; esperado: arquivo PDF válido",
                    caminho.display()
                ));
                self.status = "erro ao abrir".to_string();
            }
        }
        cx.notify();
    }

    pub(crate) fn total_paginas(&self) -> usize {
        self.dimensoes.len()
    }

    /// Extrai o texto de todas as páginas em segundo plano (a camada da
    /// busca), uma vez só, logo após a abertura.
    pub(crate) fn iniciar_extracao_de_textos(&mut self, cx: &mut Context<Self>) {
        let Some(motor) = self.motor.clone() else {
            return;
        };
        let total = self.total_paginas();
        let fraca = cx.weak_entity();
        cx.spawn(async move |_esta, cx| {
            let tarefa = cx.background_executor().spawn(async move {
                (0..total)
                    .map(|indice| motor.texto_da_pagina(indice).unwrap_or_default())
                    .collect::<Vec<_>>()
            });
            let textos = tarefa.await;
            let _ = fraca.update(cx, |este, cx| {
                este.textos = Some(Arc::new(textos));
                este.status = "texto indexado para busca".to_string();
                cx.notify();
            });
        })
        .detach();
    }

    pub(crate) fn altura_slot(&self, indice: usize) -> f32 {
        let (largura_pontos, altura_pontos) = self.dimensoes[indice];
        if largura_pontos <= 0.0 {
            return f32::from(self.largura_slot);
        }
        f32::from(self.largura_slot) * altura_pontos / largura_pontos
    }

    /// Distância do topo da coluna até o topo do slot da página.
    pub(crate) fn topo_do_slot(&self, indice: usize) -> f32 {
        let mut topo = RESPIRO_DO_TOPO;
        for anterior in 0..indice {
            topo += self.altura_slot(anterior) + ESPACAMENTO_ENTRE_PAGINAS;
        }
        topo
    }

    pub(crate) fn altura_total_da_coluna(&self) -> f32 {
        let ultima = self.total_paginas().saturating_sub(1);
        self.topo_do_slot(ultima) + self.altura_slot(ultima) + RESPIRO_DO_TOPO
    }

    /// Páginas que se cruzam com a janela `[topo_rolagem, topo_rolagem +
    /// altura]` da área rolável (cálculo próprio, sem depender do estado
    /// interno do ScrollHandle).
    pub(crate) fn faixa_na_janela(&self, topo: f32, altura: f32) -> (usize, usize) {
        let total = self.total_paginas();
        if total == 0 {
            return (0, 0);
        }
        let fim = topo + altura;
        let mut inicio = total - 1;
        let mut topo_acumulado = RESPIRO_DO_TOPO;
        for indice in 0..total {
            let topo_pagina = topo_acumulado;
            topo_acumulado += self.altura_slot(indice) + ESPACAMENTO_ENTRE_PAGINAS;
            if topo_pagina + self.altura_slot(indice) > topo && indice < inicio {
                inicio = indice;
            }
            if topo_pagina >= fim {
                return (inicio, indice.saturating_sub(1).max(inicio));
            }
            let _ = fim;
        }
        (inicio, total - 1)
    }

    pub(crate) fn faixa_visivel(&self) -> (usize, usize) {
        // Pelo offset de rolagem (não pelo top_item do handle, cujos
        // limites são do quadro anterior): determinístico no quadro atual.
        let topo = -f32::from(self.scroll.offset().y);
        self.faixa_na_janela(topo, self.altura_area_rolavel.max(1.0))
    }

    pub(crate) fn expandir_faixa(&self, faixa: (usize, usize), margem: usize) -> (usize, usize) {
        let total = self.total_paginas();
        if total == 0 {
            return (0, 0);
        }
        (
            faixa.0.saturating_sub(margem),
            (faixa.1 + margem).min(total - 1),
        )
    }

    /// Pede o raster das páginas da faixa que ainda faltam. Nunca bloqueia:
    /// o trabalho roda no executor de fundo e volta por `registrar_raster`.
    pub(crate) fn solicitar_paginas_da_faixa(&mut self, faixa: (usize, usize), cx: &mut Context<Self>) {
        let Some(motor) = self.motor.clone() else {
            return;
        };
        let (inicio, fim) = self.expandir_faixa(faixa, MARGEM_PEDIDO_PAGINAS);
        for indice in inicio..=fim {
            if self.paginas_imagem.contains_key(&indice)
                || self.solicitadas.contains(&indice)
                || self.paginas_com_falha.contains(&indice)
            {
                continue;
            }
            self.solicitadas.insert(indice);
            let escala = self.escala_cacheada;
            let fraca = cx.weak_entity();
            let motor_da_tarefa = motor.clone();
            cx.spawn(async move |_esta, cx| {
                let tarefa = cx
                    .background_executor()
                    .spawn(async move { motor_da_tarefa.rasterizar(indice, escala) });
                let resultado = tarefa.await;
                let _ = fraca.update(cx, |este, cx| {
                    este.solicitadas.remove(&indice);
                    este.registrar_raster(indice, resultado, cx);
                });
            })
            .detach();
        }
    }

    pub(crate) fn registrar_raster(
        &mut self,
        indice: usize,
        resultado: Result<crate::motor_pdf::PaginaRasterizada, String>,
        cx: &mut Context<Self>,
    ) {
        match resultado {
            Ok(raster) => {
                if let Some(buffer) = RgbaImage::from_raw(raster.largura_px, raster.altura_px, raster.bgra) {
                    let imagem = Arc::new(RenderImage::new(vec![Frame::new(buffer)]));
                    self.paginas_imagem.insert(indice, imagem);
                    self.despejar_cache_distante(self.ultima_faixa_visivel);
                }
            }
            Err(erro) => {
                self.paginas_com_falha.insert(indice);
                self.status = erro;
            }
        }
        if indice == 0 && self.opcoes.rolar_auto {
            self.iniciar_rolagem_automatica(cx);
        }
        cx.notify();
    }

    /// Mantém só o visível ± folga, até o teto do cache: despeja primeiro
    /// a página rasterizada mais distante do centro visível.
    pub(crate) fn despejar_cache_distante(&mut self, faixa_visivel: (usize, usize)) {
        let centro = (faixa_visivel.0 + faixa_visivel.1) as f64 / 2.0;
        while self.paginas_imagem.len() > LIMITE_PAGINAS_RASTERIZADAS {
            let mais_distante = self
                .paginas_imagem
                .keys()
                .max_by(|a, b| {
                    let distancia_a = (**a as f64 - centro).abs();
                    let distancia_b = (**b as f64 - centro).abs();
                    distancia_a.partial_cmp(&distancia_b).unwrap_or(std::cmp::Ordering::Equal)
                })
                .copied();
            match mais_distante {
                Some(indice) => {
                    self.paginas_imagem.remove(&indice);
                }
                None => break,
            }
        }
    }

    /// Ajusta largura/escala do slot ao tamanho da janela; se a escala
    /// mudar muito (janela nova/removida), o cache é refeito.
    pub(crate) fn atualizar_escala_e_largura(&mut self, viewport: Size<Pixels>, fator_escala: f32) {
        let nova_largura = (viewport.width - px(64.0)).clamp(px(300.0), px(860.0));
        let pagina_referencia = self.dimensoes.first().copied().unwrap_or((595.0, 842.0));
        let nova_escala = ((f32::from(nova_largura) * fator_escala) / pagina_referencia.0)
            .clamp(1.0, 3.0);
        let mudou = (nova_escala - self.escala_cacheada).abs() > self.escala_cacheada * 0.2;
        self.largura_slot = nova_largura;
        if mudou {
            self.escala_cacheada = nova_escala;
            self.paginas_imagem.clear();
            self.paginas_com_falha.clear();
        }
        let altura_bounds = f32::from(self.scroll.bounds().size.height);
        if altura_bounds > 0.0 {
            self.altura_area_rolavel = altura_bounds;
        }
    }

    pub(crate) fn aplicar_ganchos_iniciais(&mut self, window: &mut Window, cx: &mut Context<Self>) {
        // Os ganchos rodam no próximo quadro, fora do render: chamar
        // notify/update de dentro do render quebra o registro de
        // invalidação da janela e congela os quadros seguintes.
        let ir_para = self
            .motor
            .is_some()
            .then(|| self.ir_para_inicial_pendente.take())
            .flatten();
        let buscar = self
            .textos
            .is_some()
            .then(|| self.busca_inicial_pendente.take())
            .flatten();
        if ir_para.is_none() && buscar.is_none() {
            return;
        }
        let entidade = cx.entity();
        window.on_next_frame(move |window, cx| {
            entidade.update(cx, |este, cx| {
                if let Some(digitado) = ir_para {
                    este.ir_para_impressa(&digitado, cx);
                }
                if let Some(termo) = buscar {
                    let campo = este.campo_busca.clone();
                    campo.update(cx, |estado, cx_estado| {
                        estado.set_value(termo.clone(), window, cx_estado);
                    });
                    este.executar_busca(&termo, cx);
                }
            });
        });
    }

    /// Evento `primeira_pintura`: registrado no primeiro `render` e
    /// disparado pelo `on_next_frame` do GPUI, que roda diretamente
    /// depois que o quadro é renderizado (semantics in window.rs).
    pub(crate) fn emitir_primeira_pintura(&mut self, window: &mut Window) {
        if self.primeira_pintura_emitida {
            return;
        }
        self.primeira_pintura_emitida = true;
        let medindo = self.opcoes.medindo;
        window.on_next_frame(move |_, _| {
            crate::emitir_evento_medicao("primeira_pintura", medindo);
        });
    }

    /// Evento `primeira_pagina_pdf`: emitido no próximo quadro depois
    /// daquele em que a página 1 rasterizada entrou na faixa visível —
    /// isto é, depois que ela foi de fato pintada.
    pub(crate) fn emitir_primeira_pagina(&mut self, window: &mut Window, faixa: (usize, usize)) {
        if self.primeira_pagina_emitida
            || faixa.0 > 0
            || !self.paginas_imagem.contains_key(&0)
        {
            return;
        }
        self.primeira_pagina_emitida = true;
        let medindo = self.opcoes.medindo;
        window.on_next_frame(move |_, _| {
            crate::emitir_evento_medicao("primeira_pagina_pdf", medindo);
        });
    }
}
