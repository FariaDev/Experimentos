// @ts-check
/* Regressão: `PdfPanel.render()` não pode disparar a varredura `fillPdfLayout`
   das demais páginas antes de a página visível terminar de desenhar; em PDFs
   longos (ex.: 1000 páginas), os lotes de `doc.getPage` disputam o único
   worker do pdf.js com o raster da primeira página. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {instalarDeskFake, instalarDomRenderer, lerParagrafosDoHtml, registrarGanchoNodeModules} from './ajuda-renderer-prova-dom.mjs';

registrarGanchoNodeModules();
const documento = /** @type {any} */ (instalarDomRenderer());
lerParagrafosDoHtml();
instalarDeskFake();

const g = /** @type {any} */ (globalThis);
g.window.devicePixelRatio = 1;
g.getComputedStyle = () => ({paddingLeft: '0px', paddingRight: '0px', paddingTop: '0px', rowGap: '8px'});

const {PdfPanel} = await import('../casca-real/src/pdf/pdf.mjs');

test('PdfPanel.render espera a página visível desenhar antes de iniciar fillPdfLayout das páginas restantes', async () => {
  const prevRaf = g.requestAnimationFrame;
  const prevCancel = g.cancelAnimationFrame;
  g.requestAnimationFrame = (/** @type {Function} */ fn) => { fn(); return 1; };
  g.cancelAnimationFrame = () => {};

  try {
    /** @type {number[]} */
    const getPageCalls = [];
    /** @type {Map<number, () => void>} */
    const renderGates = new Map();
    const makeVp = (w, h, scale = 1, rotation = 0) => ({
      width: w * scale, height: h * scale, scale, rotation,
      clone({scale: s = scale, rotation: r = rotation} = {}) { return makeVp(w, h, s, r); },
    });
    const doc = {
      numPages: 20,
      getPage: async (/** @type {number} */ n) => {
        getPageCalls.push(n);
        return {
          rotate: 0,
          getViewport: ({scale = 1, rotation = 0} = {}) => makeVp(600, 800, scale, rotation),
          getTextContent: async () => ({items: []}),
          render: () => {
            const promise = new Promise((ok) => { renderGates.set(n, ok); });
            return {promise, cancel() { renderGates.get(n)?.(); }};
          },
          cleanup() {},
        };
      },
    };

    const panelEl = documento.createElement('section');
    panelEl.offsetWidth = 600;
    const box = documento.createElement('div');
    box.className = 'pdf-viewport';
    box.clientWidth = 600;
    box.clientHeight = 800;
    box.offsetWidth = 600;
    box.scrollTop = 0;
    box.scrollLeft = 0;
    panelEl.append(box);
    documento.body.append(panelEl);

    /* `querySelectorAll('.pdf-page')` recebe geometria sintética para `pagesInBand`/`orderBandPages`. */
    const origQsa = box.querySelectorAll.bind(box);
    box.querySelectorAll = (/** @type {string} */ sel) => {
      const list = origQsa(sel);
      if (sel === '.pdf-page') {
        list.forEach((/** @type {any} */ el, /** @type {number} */ idx) => {
          el.offsetTop = idx * 808;
          el.offsetHeight = 800;
        });
      }
      return list;
    };

    /** @type {any} */
    const panel = Object.create(PdfPanel.prototype);
    Object.assign(panel, {
      doc, version: 1, _renderSeq: 0, page: 1, zoom: 1, rotation: 0,
      scrollX: 0, scrollY: 0, _pageH: [], _pageGap: 8, _pageHead: 0,
      renderTasks: new Map(), drawnPages: new Map(), inked: new Set(),
      pageEls: [], findTerm: '', findPages: [], findOcc: null,
      el: panelEl,
      q: (/** @type {string} */ sel) => (sel === '.pdf-viewport' ? box : null),
      updatePageUI() {},
      updateCurrentPage() {},
      paintViewport() { throw new Error('render falhou inesperadamente'); },
    });

    await panel.render();
    for (let i = 0; i < 6; i++) await new Promise((r) => setTimeout(r, 5));

    /* Enquanto a página 1 ainda não concluiu o raster, nenhuma página além do
       lote inicial (1..5) pode ser pedida ao worker pelo fillPdfLayout. */
    assert.ok(renderGates.has(1), 'página 1 iniciou o raster');
    const extrasAntes = getPageCalls.filter((n) => n > 5);
    assert.deepEqual(
      extrasAntes,
      [],
      `fillPdfLayout não deve medir páginas 6..20 antes da página 1 pintar; pediu ${JSON.stringify(extrasAntes)}`,
    );

    /* Conclui a página 1 -> agora o fillPdfLayout roda e mede até a página 20. */
    renderGates.get(1)?.();
    for (let i = 0; i < 25; i++) {
      for (const [n, ok] of renderGates) if (n !== 1) ok();
      await new Promise((r) => setTimeout(r, 5));
      if (getPageCalls.includes(20)) break;
    }
    assert.ok(getPageCalls.includes(20), 'fillPdfLayout completa o documento depois da página 1 pintar');

    /* Caso de borda: painel sem altura visível (buffer vazio e nenhuma página
       visível) ainda dispara fillPdfLayout sem travar. */
    getPageCalls.length = 0;
    box.clientHeight = 0;
    const docCurto = {
      numPages: 8,
      getPage: async (/** @type {number} */ n) => {
        getPageCalls.push(n);
        return {
          rotate: 0,
          getViewport: ({scale = 1, rotation = 0} = {}) => makeVp(600, 800, scale, rotation),
          getTextContent: async () => ({items: []}),
          render: () => ({promise: Promise.resolve(), cancel() {}}),
          cleanup() {},
        };
      },
    };
    panel.doc = docCurto;
    await panel.render();
    for (let i = 0; i < 20; i++) {
      await new Promise((r) => setTimeout(r, 5));
      if (getPageCalls.includes(8)) break;
    }
    assert.ok(getPageCalls.includes(8), 'painel escondido (buffer vazio) ainda completa fillPdfLayout');
  } finally {
    g.requestAnimationFrame = prevRaf;
    g.cancelAnimationFrame = prevCancel;
  }
});
