// @ts-check
/* O desenho grande da primeira abertura: a integral e as barras presas às bordas da
   janela, medidas em pixels a cada tamanho. As barras afinam a cada passo e, na
   instalação, são o andamento: só sobem. */

import {reducedMotion} from '../settings/accessibility-preferences.mjs';
import {FLOOR, GAPS, GRAIN, INTEGRAL, LEFT, TOPS, WIDTH, svg} from './setup-art.mjs';

/** Duas composições à escolha: `a`, as barras vão de um lado ao outro; `b`, a integral
 * sai do pé da janela e só há barras do lado direito dela.
 * @typedef {'a'|'b'} Variant */
/** @typedef {{unit: number, x: number, floor: number, low: number, strip: boolean}} Layout */
/** @typedef {{x: number, width: number, height: number, fill: number}} Bar */

const CEILING = -35.3;
/** Onde a rampa da esquerda encosta na integral, e a altura dela na borda. */
const RAMP = 38.9, RAMP_END = 49;
/** O que a integral ocupa à esquerda da origem, em unidades do desenho. */
const REACH = {a: 48, b: 20};
const RIGHT = 43;
const FLOORS = {a: FLOOR, b: 20.5};

/**
 * Onde o desenho fica numa janela de `width` por `height`, com o texto acabando em `text`.
 * Sem largura ao lado do texto, vira uma faixa no pé da janela.
 * @param {Variant} variant @param {number} width @param {number} height @param {number} text
 * @returns {Layout}
 * @example sceneLayout('a', 1440, 900, 600).strip // false
 */
export function sceneLayout(variant, width, height, text) {
  const side = (width - text) / (REACH[variant] + RIGHT);
  const strip = side < 3.2;
  const floor = strip ? FLOOR : FLOORS[variant];
  const tall = floor - CEILING + 5;
  if (strip) {
    const unit = (height * (height < 560 ? 0.16 : 0.24)) / tall;
    return {unit, x: width - (RIGHT + 6) * unit, floor, low: tall * unit, strip};
  }
  const unit = Math.min(side, (height * 0.84) / tall);
  const x = Math.max(text + REACH[variant] * unit, width * (variant === 'a' ? 0.68 : 0.6));
  if (variant === 'b') return {unit, x, floor, low: 0, strip};
  /* Em janela baixa a rampa encolhe, para os botões do passo caberem acima dela. */
  const low = Math.min((floor - RAMP) * unit, height * (height < 620 ? 0.08 : 1));
  return {unit, x, floor: RAMP + low / unit, low, strip};
}

/**
 * As barras do passo, da borda esquerda à direita. `percent` abaixo de 0 é "não se sabe": nenhuma sobe.
 * @param {Variant} variant @param {Layout} layout @param {number} width @param {number} step @param {number} [percent]
 * @returns {Bar[]}
 * @example sceneBars('a', sceneLayout('a', 1440, 900, 600), 1440, 3, 50).filter((bar) => bar.fill === 1).length
 */
export function sceneBars(variant, layout, width, step, percent = 100) {
  const {unit, x, floor, strip} = layout;
  const grain = GRAIN[Math.max(0, Math.min(GRAIN.length - 1, step))];
  const tops = TOPS[grain], size = grain * WIDTH * unit, origin = x + LEFT * unit;
  const whole = variant === 'a' || strip;
  const first = whole ? -Math.ceil(origin / size) : 0, last = Math.ceil((width - origin) / size);
  const done = Math.max(0, Math.min(100, percent)) / 100;
  return Array.from({length: last - first}, (_, n) => {
    const k = n + first, left = origin + k * size;
    const top = k < 0 ? RAMP + Math.min(RAMP_END - RAMP, (floor - RAMP) * 0.6) * Math.min(1, -(k + 0.5) * size / origin) : tops[k] ?? CEILING;
    /* De ponta a ponta, cada barra espera a vez dela; na outra, todas sobem juntas. */
    const fill = whole ? Math.max(0, Math.min(1, done * (last - first) - n)) : done;
    return {x: left, width: size, height: Math.max(0, floor - top) * unit, fill};
  });
}

/** O vão entre as barras, em pixels. @param {Layout} layout @param {number} step */
export const sceneGap = (layout, step) => (GAPS[GRAIN[Math.max(0, Math.min(GRAIN.length - 1, step))]] ?? (step < 5 ? 0.8 : 0)) * layout.unit;

/** O que cada desenho mostrava por último. @type {WeakMap<Element, {width: number, height: number, bars: Bar[]}>} */
const last = new WeakMap();

/** Cada barra parte da altura que havia no lugar dela; na primeira vez, do chão.
 * @param {SVGElement[]} rects @param {Bar[]} bars @param {Bar[]} before */
function grow(rects, bars, before) {
  rects.forEach((rect, i) => {
    const middle = bars[i].x + bars[i].width / 2;
    const old = before.find((bar) => middle < bar.x + bar.width);
    const from = old && bars[i].height ? (old.height * old.fill) / bars[i].height : 0;
    if (from !== 1) rect.animate?.([{transform: `scaleY(${from.toFixed(4)})`}, {transform: 'scaleY(1)'}], {duration: 300, easing: 'cubic-bezier(.2,0,.1,1)'});
  });
}

/** @returns {SVGElement} @example root.prepend(buildScene()) */
export function buildScene() {
  const scene = svg('svg', {class: 'setup-scene', id: 'setup-scene', 'aria-hidden': 'true'});
  scene.append(svg('g', {class: 'setup-scene-bars'}), svg('path', {class: 'setup-integral', d: INTEGRAL}));
  return scene;
}

/**
 * Desenha o passo. As barras são colunas de altura cheia, encolhidas: subir é só `transform`.
 * @param {SVGElement} scene @param {Variant} variant
 * @param {{width: number, height: number, text: number, step: number, percent?: number}} now
 * @returns {Layout}
 */
export function paintScene(scene, variant, {width, height, text, step, percent}) {
  const layout = sceneLayout(variant, width, height, text);
  const loading = percent !== undefined;
  const bars = sceneBars(variant, layout, width, step, percent), gap = sceneGap(layout, step);
  const group = /** @type {SVGGElement} */ (scene.firstElementChild);
  const key = [variant, width, height, step, loading].join();
  if (scene.dataset.key !== key) {
    const before = last.get(scene), resized = !!before && (before.width !== width || before.height !== height);
    scene.dataset.key = key;
    scene.toggleAttribute('data-loading', loading);
    group.replaceChildren(...bars.flatMap((bar) => ['missing', 'filled'].filter((kind) => loading || kind === 'filled').map((kind) => {
      const rect = svg('rect', {class: `setup-scene-${kind}`, 'shape-rendering': 'crispEdges', x: (bar.x + gap / 2).toFixed(2), y: (height - bar.height).toFixed(2), width: (bar.width - gap + (gap ? 0 : 0.6)).toFixed(2), height: bar.height.toFixed(2)});
      rect.style.transformOrigin = `0 ${height}px`;
      return rect;
    })));
    if (!loading && !resized && !reducedMotion()) grow(/** @type {SVGElement[]} */ ([...group.children]), bars, before?.bars ?? []);
    scene.lastElementChild?.setAttribute('transform', `translate(${layout.x.toFixed(2)} ${(height - layout.floor * layout.unit).toFixed(2)}) scale(${layout.unit.toFixed(4)}) translate(-5.5 0) scale(.93)`);
  }
  if (loading) [...group.querySelectorAll('.setup-scene-filled')].forEach((rect, i) => { /** @type {SVGElement} */ (rect).style.transform = `scaleY(${bars[i].fill.toFixed(4)})`; });
  last.set(scene, {width, height, bars});
  return layout;
}
