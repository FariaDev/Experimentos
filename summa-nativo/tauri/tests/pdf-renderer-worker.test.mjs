// @ts-check
/* Etapa A1: desenho do pdf.js em worker (`pdf.renderer.min.mjs`), com
   reescrita de URL no shim, cópia para public/pdfjs-worker/, guarda de
   suporte para WKWebView/WebKitGTK sem OffscreenCanvas 2D, CSP `worker-src`
   e `page.render({canvas})` sem `canvasContext` (obrigatório no pdf.js 6.5
   para o `RendererWorker` assumir o desenho). */
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {fileURLToPath} from 'node:url';

import {createPdfjsLoader, supportsWorkerRenderer} from '../casca-real/src/pdf/pdfjs-loader.mjs';
import {exportPageCanvas, useHardwareCanvas} from '../casca-real/src/pdf/page-canvas.mjs';
import {renderPeekPage} from '../casca-real/src/pdf/cite-peek.mjs';
import {instalarReescritaPdfjs} from '../casca-real/apoio-shim.mjs';

const RAIZ = path.dirname(path.dirname(fileURLToPath(import.meta.url)));

function ambienteCompleto() {
  class FakeOffscreen {
    constructor(w, h) { this.width = w; this.height = h; }
    getContext(tipo) { return tipo === '2d' ? {} : null; }
    transferToImageBitmap() { return {}; }
  }
  return {
    Worker: function Worker() {},
    OffscreenCanvas: FakeOffscreen,
    createImageBitmap: () => {},
    FontFace: function FontFace() {},
    document: {fonts: {}},
  };
}

test('supportsWorkerRenderer aprova ambiente completo e recusa falta de OffscreenCanvas/2D/bitmap/fonts', () => {
  assert.equal(supportsWorkerRenderer(ambienteCompleto()), true);

  const semOffscreen = ambienteCompleto();
  delete semOffscreen.OffscreenCanvas;
  assert.equal(supportsWorkerRenderer(semOffscreen), false, 'sem OffscreenCanvas cai na thread principal');

  const semCtx2d = ambienteCompleto();
  semCtx2d.OffscreenCanvas = class {
    constructor(w, h) { this.width = w; this.height = h; }
    getContext() { return null; }
    transferToImageBitmap() { return {}; }
  };
  assert.equal(supportsWorkerRenderer(semCtx2d), false, 'OffscreenCanvas sem contexto 2D cai na thread principal');

  const ctxQuebra = ambienteCompleto();
  ctxQuebra.OffscreenCanvas = class {
    getContext() { throw new Error('sem 2d'); }
    transferToImageBitmap() { return {}; }
  };
  assert.equal(supportsWorkerRenderer(ctxQuebra), false, 'exceção no probe de OffscreenCanvas cai na thread principal');

  const semBitmap = ambienteCompleto();
  semBitmap.OffscreenCanvas = class {
    getContext() { return {}; }
  };
  assert.equal(supportsWorkerRenderer(semBitmap), false, 'sem transferToImageBitmap cai na thread principal');

  const semFontes = ambienteCompleto();
  semFontes.document = {};
  assert.equal(supportsWorkerRenderer(semFontes), false, 'sem document.fonts cai na thread principal');
});

test('supportsWorkerRenderer desliga no Linux (data-platform) e mantém ligado no Mac e Windows', async () => {
  const comPlataforma = (platform) => ({
    ...ambienteCompleto(),
    document: {fonts: {}, documentElement: {dataset: platform ? {platform} : {}}},
  });
  assert.equal(supportsWorkerRenderer(comPlataforma('linux')), false, 'Linux não usa RendererWorker');
  assert.equal(supportsWorkerRenderer(comPlataforma('darwin')), true, 'Mac mantém RendererWorker');
  assert.equal(supportsWorkerRenderer(comPlataforma('win32')), true, 'Windows mantém RendererWorker');
  assert.equal(supportsWorkerRenderer(comPlataforma('')), true, 'sem data-platform mantém RendererWorker');

  const fakeLinux = {GlobalWorkerOptions: {workerSrc: '', rendererSrc: 'antigo'}};
  const loaderLinux = createPdfjsLoader({
    load: async () => fakeLinux,
    workerRenderer: () => supportsWorkerRenderer(comPlataforma('linux')),
  });
  await loaderLinux();
  assert.equal(fakeLinux.GlobalWorkerOptions.rendererSrc, '', 'no Linux rendererSrc fica vazio');
});

test('createPdfjsLoader aponta GlobalWorkerOptions.rendererSrc quando suportado e limpa no fallback', async () => {
  const fakeCom = {GlobalWorkerOptions: {workerSrc: '', rendererSrc: ''}};
  const loaderCom = createPdfjsLoader({load: async () => fakeCom, workerRenderer: () => true});
  await loaderCom();
  assert.match(fakeCom.GlobalWorkerOptions.workerSrc, /node_modules\/pdfjs-dist\/build\/pdf\.worker\.mjs$/);
  assert.match(fakeCom.GlobalWorkerOptions.rendererSrc, /node_modules\/pdfjs-dist\/build\/pdf\.renderer\.mjs$/);

  const fakeSem = {GlobalWorkerOptions: {workerSrc: '', rendererSrc: 'antigo'}};
  const loaderSem = createPdfjsLoader({load: async () => fakeSem, workerRenderer: () => false});
  await loaderSem();
  assert.equal(fakeSem.GlobalWorkerOptions.rendererSrc, '', 'sem suporte a OffscreenCanvas, rendererSrc fica vazio');
});

test('instalarReescritaPdfjs reescreve pdf.worker.mjs e pdf.renderer.mjs para public/pdfjs-worker/', () => {
  const prevWindow = globalThis.window;
  const prevWorker = globalThis.Worker;
  const prevFetch = globalThis.fetch;
  /** @type {Array<{url: any, opcoes: any}>} */
  const criados = [];
  /** @type {Array<[string, unknown]>} */
  const logs = [];
  class BaseWorker {
    constructor(url, opcoes) { criados.push({url, opcoes}); }
  }
  try {
    /** @type {any} */ (globalThis).window = globalThis;
    /** @type {any} */ (globalThis).Worker = BaseWorker;
    instalarReescritaPdfjs((nome, detalhe) => logs.push([nome, detalhe]));
    new globalThis.window.Worker('tauri://localhost/node_modules/pdfjs-dist/build/pdf.worker.mjs', {type: 'module'});
    new globalThis.window.Worker('tauri://localhost/node_modules/pdfjs-dist/build/pdf.renderer.mjs', {type: 'module'});
    new globalThis.window.Worker('blob:tauri://localhost/outro', {type: 'module'});
    assert.deepEqual(criados.map((c) => c.url), [
      'pdfjs-worker/pdf.worker.mjs',
      'pdfjs-worker/pdf.renderer.mjs',
      'blob:tauri://localhost/outro',
    ]);
    assert.ok(logs.some(([n]) => n === 'pdfjsWorker'));
    assert.ok(logs.some(([n]) => n === 'pdfjsRenderer'));
  } finally {
    globalThis.window = prevWindow;
    globalThis.Worker = prevWorker;
    globalThis.fetch = prevFetch;
  }
});

test('useHardwareCanvas desliga HWA só no Linux e export/peek passam canvas sem canvasContext', async () => {
  assert.equal(useHardwareCanvas({documentElement: {dataset: {platform: 'linux'}}}), false);
  assert.equal(useHardwareCanvas({documentElement: {dataset: {platform: 'darwin'}}}), true);
  assert.equal(useHardwareCanvas({documentElement: {dataset: {platform: 'win32'}}}), true);
  assert.equal(useHardwareCanvas({}), true);

  const prevDoc = globalThis.document;
  try {
    /** @type {any} */ (globalThis).document = {
      createElement: () => ({width: 0, height: 0, style: {}, getContext: () => ({})}),
    };
    /** @type {any[]} */
    const chamadas = [];
    const fakePage = {
      rotate: 0,
      getViewport: ({scale}) => ({width: 600 * scale, height: 800 * scale, scale}),
      render: (opts) => { chamadas.push(opts); return {promise: Promise.resolve()}; },
      cleanup: () => {},
    };
    await exportPageCanvas(fakePage, {width: 600, height: 800}, 1);
    await renderPeekPage({numPages: 1, getPage: async () => fakePage}, 1, 0, 1);
    assert.equal(chamadas.length, 2);
    for (const opts of chamadas) {
      assert.ok(opts.canvas, 'passa canvas para o RendererWorker poder atuar');
      assert.equal('canvasContext' in opts, false, 'não passa canvasContext (que desliga o RendererWorker no pdf.js 6.5)');
    }
  } finally {
    globalThis.document = prevDoc;
  }
});

test('copiar-pdfjs entrega pdf.renderer.mjs em public/pdfjs-worker/ e a CSP de casca.html libera worker-src self', () => {
  /* No CI o teste roda antes do build: a cópia é feita aqui, pelo script de verdade. */
  execFileSync(process.execPath, [path.join(RAIZ, 'scripts', 'copiar-pdfjs.mjs')], {cwd: RAIZ});
  const origem = path.join(RAIZ, 'node_modules', 'pdfjs-dist', 'build', 'pdf.renderer.min.mjs');
  const copiado = path.join(RAIZ, 'public', 'pdfjs-worker', 'pdf.renderer.mjs');
  assert.ok(fs.existsSync(copiado), `faltou ${copiado}; esperado copiar-pdfjs antes`);
  assert.equal(fs.readFileSync(copiado).equals(fs.readFileSync(origem)), true, 'pdf.renderer.mjs precisa bater com pdf.renderer.min.mjs');
  const html = fs.readFileSync(path.join(RAIZ, 'casca.html'), 'utf8');
  const csp = /http-equiv="Content-Security-Policy"\s+content="([^"]+)"/.exec(html)?.[1] || '';
  assert.match(csp, /worker-src[^;]*'self'/, 'CSP de casca.html precisa permitir worker-src self para pdfjs-worker/pdf.renderer.mjs');
});
