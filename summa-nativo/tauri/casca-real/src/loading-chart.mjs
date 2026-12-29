// @ts-check
/* O carregamento longo em miniatura: as barras da marca, uma de cada vez e só
   para cima. O desenho grande é o da primeira abertura (`setup/setup-scene.mjs`). */

import {FLOOR, TOPS} from './setup/setup-art.mjs';

const HEIGHTS = TOPS[2].map((top) => (FLOOR - top) / (FLOOR - TOPS[2][TOPS[2].length - 1]));

/** Quanto cada barra subiu; `percent` abaixo de 0 é "não se sabe", e nenhuma sobe.
 * @param {number} percent @returns {number[]} @example chartFills(50).filter((fill) => fill === 1).length // 12 */
export function chartFills(percent) {
  const done = (Math.max(0, Math.min(100, percent)) / 100) * HEIGHTS.length;
  return HEIGHTS.map((_, i) => Math.max(0, Math.min(1, done - i)));
}

/** @param {string} [label] com nome, o gráfico é a barra de progresso da tela; sem ele, só desenho
 * @returns {HTMLElement} @example box.append(loadingChart(t('livros.montando'))) */
export function loadingChart(label = '') {
  const chart = document.createElement('div');
  chart.className = 'loading-chart';
  if (label) {
    for (const [key, value] of Object.entries({role: 'progressbar', 'aria-label': label, 'aria-valuemin': '0', 'aria-valuemax': '100'})) chart.setAttribute(key, value);
  } else chart.setAttribute('aria-hidden', 'true');
  for (const height of HEIGHTS) {
    const bar = document.createElement('i');
    bar.style.height = `${(height * 100).toFixed(1)}%`;
    bar.append(document.createElement('b'));
    chart.append(bar);
  }
  return chart;
}

/** @param {Element|null|undefined} chart @param {number} percent @example paintChart(chart, 42) */
export function paintChart(chart, percent) {
  if (!chart) return;
  const fills = chartFills(percent);
  [...chart.children].forEach((bar, i) => { /** @type {HTMLElement} */ (bar.firstElementChild).style.transform = `scaleY(${fills[i].toFixed(3)})`; });
  if (!chart.hasAttribute('role')) return;
  if (percent >= 0) chart.setAttribute('aria-valuenow', String(Math.round(percent)));
  else chart.removeAttribute('aria-valuenow');
}
