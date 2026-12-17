// @ts-check
/* Converte o centro de um rect lido no DOM (CSS px, relativo ao viewport)
   para o ponto de tela global usado pelo CGEvent (gestos.swift clickabs).
   A origem e a escala saem da janela real (janela.swift) e do viewport real
   publicado pelo espelho da casca, nunca de frações calibradas. */

/**
 * @typedef {{x: number, y: number, w: number, h: number}} Rect
 * @typedef {{x: number, y: number, w: number, h: number}} Janela
 * @typedef {{innerW: number, innerH: number, dpr?: number}} Viewport
 * @typedef {{origemX: number, origemY: number, escala: number}} Quadro
 */

/** @param {unknown} valor @returns {boolean} */
function numeroFinito(valor) {
  return typeof valor === 'number' && Number.isFinite(valor);
}

/** @param {unknown} valor @returns {string} */
function mostrar(valor) {
  return JSON.stringify(valor) ?? String(valor);
}

/**
 * Origem do viewport na tela e escala da janela: `escala` é a razão entre a
 * largura real da janela (pontos de tela) e a largura do viewport em CSS px
 * (`janela.w / innerW`; 1× no uso normal, 2× se a geometria vier em pixels
 * físicos ou com zoom 2). O topo do viewport fica abaixo da barra de título
 * do sistema: `janela.y + (janela.h - innerH * escala)`.
 * @param {Janela} janela bounds de janela.swift (x,y,w,h em pontos de tela)
 * @param {Viewport} viewport janela.innerW/innerH do espelho de DOM
 * @returns {Quadro}
 */
export function quadroDaJanela(janela, viewport) {
  const j = /** @type {Janela | null | undefined} */ (janela);
  if (!j || !numeroFinito(j.x) || !numeroFinito(j.y) || !numeroFinito(j.w) || !numeroFinito(j.h) || j.w <= 0 || j.h <= 0) {
    throw new Error(`quadroDaJanela: janela inválida recebida ${mostrar(janela)}; esperado {x,y,w,h} finitos com w>0 e h>0.`);
  }
  const v = /** @type {Viewport | null | undefined} */ (viewport);
  if (!v || !numeroFinito(v.innerW) || !numeroFinito(v.innerH) || v.innerW <= 0 || v.innerH <= 0) {
    throw new Error(`quadroDaJanela: viewport inválido recebido ${mostrar(viewport)}; esperado {innerW,innerH} finitos maiores que zero.`);
  }
  const escala = j.w / v.innerW;
  return {
    origemX: j.x,
    origemY: j.y + (j.h - v.innerH * escala),
    escala,
  };
}

/**
 * Centro do rect em coordenadas de tela. Falha com seletor e rect recebido
 * quando o alvo está ausente ou o rect é vazio, sem inventar ponto de clique.
 * @param {Rect | null | undefined} rect rect CSS relativo ao viewport
 * @param {Quadro} quadro origem e escala reais da janela
 * @param {string} [seletor] seletor do alvo para a mensagem de erro
 * @returns {{x: number, y: number}}
 */
export function centroDoRectNaTela(rect, quadro, seletor = 'alvo') {
  const r = /** @type {Rect | null | undefined} */ (rect);
  if (!r) {
    throw new Error(`alvo sem rect no espelho: seletor ${seletor}; rect recebido ${mostrar(rect)}; esperado {x,y,w,h} com w>0 e h>0.`);
  }
  if (!numeroFinito(r.x) || !numeroFinito(r.y) || !numeroFinito(r.w) || !numeroFinito(r.h) || r.w <= 0 || r.h <= 0) {
    throw new Error(`alvo com rect vazio ou inválido: seletor ${seletor}; rect recebido ${mostrar(rect)}; esperado {x,y,w,h} finitos com w>0 e h>0.`);
  }
  const q = /** @type {Quadro | null | undefined} */ (quadro);
  if (!q || !numeroFinito(q.origemX) || !numeroFinito(q.origemY) || !numeroFinito(q.escala) || q.escala <= 0) {
    throw new Error(`centroDoRectNaTela: quadro inválido recebido ${mostrar(quadro)}; esperado {origemX,origemY,escala} finitos com escala>0.`);
  }
  const x = q.origemX + (r.x + r.w / 2) * q.escala;
  const y = q.origemY + (r.y + r.h / 2) * q.escala;
  return {x: Number(x.toFixed(2)), y: Number(y.toFixed(2))};
}
