// @ts-check
/* Ponte de requestAnimationFrame para o CI (`SUMMA_TESTE_CI=1`): no runner
   o WKWebView não entrega quadros depois do boot e o `page.render` do pdf.js
   6 (intent display) agenda cada passo por `window.requestAnimationFrame`
   (`useRequestAnimationFrame: !intentPrint`, pdf.mjs). Sem quadro, o render
   fica pendente para sempre: o canvas não recebe a página, `_pintada` não
   vira true e `primeira_pagina_pdf` nunca sai. Aqui o callback nativo
   continua tendo preferência; se ele não vier em `atrasoMs`, um timer
   assume. Fora do CI (`testeCi=false`) nada é instalado. */

const ATRASO_NATIVO_MS = 50;

/**
 * Troca `requestAnimationFrame`/`cancelAnimationFrame` do alvo por uma ponte
 * que usa o quadro nativo quando ele chega e cai para timer quando não chega.
 * @param {any} alvo janela/global com requestAnimationFrame
 * @param {{atrasoMs?: number}} [opcoes]
 * @returns {boolean} true quando trocou as funções; false sem alvo ou sem rAF nativo
 */
export function instalarQuadroCi(alvo, {atrasoMs = ATRASO_NATIVO_MS} = {}) {
  if (!alvo || typeof alvo.requestAnimationFrame !== 'function') return false;
  const nativoRaf = alvo.requestAnimationFrame.bind(alvo);
  const nativoCancel = typeof alvo.cancelAnimationFrame === 'function'
    ? alvo.cancelAnimationFrame.bind(alvo)
    : () => {};
  const agendarTimer = typeof alvo.setTimeout === 'function'
    ? alvo.setTimeout.bind(alvo)
    : (fn, ms) => setTimeout(fn, ms);
  const cancelarTimer = typeof alvo.clearTimeout === 'function'
    ? alvo.clearTimeout.bind(alvo)
    : (id) => clearTimeout(id);
  const agora = () => (alvo.performance && typeof alvo.performance.now === 'function')
    ? alvo.performance.now()
    : Date.now();
  /** @type {Map<number, {idNativo: number | null, timer: any, cancelado: boolean}>} */
  const pendentes = new Map();
  let proximoId = 1;
  alvo.requestAnimationFrame = (/** @type {(ts: number) => void} */ callback) => {
    const id = proximoId++;
    const entrada = {idNativo: null, timer: null, cancelado: false};
    pendentes.set(id, entrada);
    const entregar = (/** @type {number} */ timestamp) => {
      if (entrada.cancelado) return;
      entrada.cancelado = true;
      pendentes.delete(id);
      if (entrada.timer !== null) cancelarTimer(entrada.timer);
      callback(timestamp);
    };
    entrada.timer = agendarTimer(() => {
      if (entrada.cancelado) return;
      if (entrada.idNativo !== null) nativoCancel(entrada.idNativo);
      entregar(agora());
    }, atrasoMs);
    entrada.idNativo = nativoRaf((/** @type {number} */ timestamp) => entregar(timestamp));
    return id;
  };
  alvo.cancelAnimationFrame = (/** @type {number} */ id) => {
    const entrada = pendentes.get(id);
    if (!entrada || entrada.cancelado) return;
    entrada.cancelado = true;
    pendentes.delete(id);
    if (entrada.timer !== null) cancelarTimer(entrada.timer);
    if (entrada.idNativo !== null) nativoCancel(entrada.idNativo);
  };
  return true;
}
