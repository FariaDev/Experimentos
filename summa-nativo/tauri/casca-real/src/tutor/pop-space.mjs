// @ts-check
/* Os menus que nascem na caixa do tutor, em janela pequena. Baixa, a coluna do
   tutor rola (`conversations-dividers.css`) e cortaria o começo deles; estreita,
   ela fica embaixo da folha e tem pouca altura. Nos dois casos o menu sai do
   corte da coluna, sobe por cima da folha e rola por dentro se ainda faltar. */
const POPS = ['#attach-pop', '#calculator', '#context-dock', '#model-pop'];
const EDGE = 8;

/**
 * Onde o menu fica, a partir de onde ele nasceu.
 * @param {{left: number, bottom: number, width: number}} born @param {{width: number, height: number}} view
 * @returns {{left: number, bottom: number, width: number, maxHeight: number}} em px da janela
 * @example popPlace({left: 74, bottom: 640, width: 262}, {width: 760, height: 700}) // {left: 74, bottom: 60, width: 262, maxHeight: 632}
 */
export function popPlace(born, view) {
  const width = Math.min(born.width, view.width - 2 * EDGE);
  return {
    left: Math.round(Math.max(EDGE, Math.min(born.left, view.width - width - EDGE))),
    bottom: Math.round(view.height - born.bottom),
    width: Math.ceil(width),
    maxHeight: Math.max(120, Math.floor(born.bottom - EDGE)),
  };
}

const small = () => window.matchMedia('(max-width:900px),(max-height:700px)').matches;

/** @param {HTMLElement} pop */
function lift(pop) {
  if (pop.dataset.lifted) {
    delete pop.dataset.lifted;
    for (const name of ['position', 'left', 'right', 'top', 'bottom', 'width', 'max-height', 'overflow-y']) pop.style.removeProperty(name);
  }
  if (!pop.getClientRects().length || !small() || document.body.classList.contains('mini-mode')) return;
  const style = getComputedStyle(pop), rect = pop.getBoundingClientRect();
  /* A entrada desliza alguns px: o lugar é o do fim dela. */
  const slide = style.transform === 'none' ? 0 : new DOMMatrix(style.transform).m42;
  const at = popPlace({left: rect.left, bottom: rect.bottom - slide, width: rect.width}, {width: window.innerWidth, height: window.innerHeight});
  pop.dataset.lifted = 'true';
  Object.assign(pop.style, {position: 'fixed', right: 'auto', top: 'auto', left: `${at.left}px`, bottom: `${at.bottom}px`, width: `${at.width}px`, maxHeight: `${at.maxHeight}px`, overflowY: 'auto'});
}

/**
 * O que os outros precisam saber dos menus: a coluna sobe quando um deles sobe, e o
 * aviso sai de cima quando há um aberto. São atributos, e não `:has()`, porque o
 * WebKit refaz a busca do `:has()` por todos os descendentes a cada mudança.
 * @param {HTMLElement[]} pops
 */
function tell(pops) {
  document.querySelector('#sidebar')?.toggleAttribute('data-lifted-pop', pops.some((pop) => pop.dataset.lifted));
  document.querySelector('#toast')?.toggleAttribute('data-box-pop', pops.some((pop) => !pop.hidden && !pop.classList.contains('collapsed')));
}

/** Liga uma vez, no boot. @returns {void} @example initPopSpace() */
export function initPopSpace() {
  const pops = /** @type {HTMLElement[]} */ (POPS.map((id) => document.querySelector(id)).filter(Boolean));
  const seen = new MutationObserver((changes) => {
    for (const pop of new Set(changes.map((change) => /** @type {HTMLElement} */ (change.target)))) lift(pop);
    tell(pops);
  });
  for (const pop of pops) seen.observe(pop, {attributes: true, attributeFilter: ['hidden', 'class']});
  window.addEventListener('resize', () => {
    const open = pops.filter((pop) => pop.dataset.lifted || pop.getClientRects().length);
    open.forEach(lift);
    if (open.length) tell(pops);
  });
  tell(pops);
}
