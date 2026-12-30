// @ts-check
/* O pdf.js é o maior módulo do renderer (~860 KiB) e só é necessário quando um
   material abre. O import estático no `pdf.mjs` fazia o navegador avaliar tudo
   isso antes do primeiro desenho da janela, para uma tela que ainda não tinha
   página nenhuma. O carregador guarda UMA promessa: dois leitores abrindo
   juntos não avaliam o módulo duas vezes (#desempenho). */

import {useHardwareCanvas} from './page-canvas.mjs';

const WORKER_URL = new URL('../../node_modules/pdfjs-dist/build/pdf.worker.mjs', import.meta.url).href;
const RENDERER_URL = new URL('../../node_modules/pdfjs-dist/build/pdf.renderer.mjs', import.meta.url).href;

/* No Linux (WebKitGTK 2.52), o RendererWorker (`pdf.renderer.mjs`) abre um
   segundo worker JSC e duplica fontes/bitmaps entre workers, piorando memória e
   desenho (PSS mediana com compositor desligado, n=3–4): mml 539→454 MB
   (1ª página 3691→2999 ms), mil 352→322 MB (3418→3013 ms), escaneado 468→447 MB
   (quadros >50 ms na rolagem: 8–13→0), capa 585→579 MB. Por isso fica desligado
   no Linux pelo mesmo sinal de `useHardwareCanvas` (`data-platform`). Mac e
   Windows mantêm o worker de desenho. */
/**
 * Confere se o motor atual suporta desenhar o PDF em worker (`pdf.renderer.mjs`).
 * Desliga no Linux (WebKitGTK) e cai para a thread principal sem `OffscreenCanvas`
 * 2D, `transferToImageBitmap`, `createImageBitmap` ou `FontFace`/`document.fonts`.
 * @param {any} [env]
 * @returns {boolean}
 * @example supportsWorkerRenderer(globalThis)
 */
export function supportsWorkerRenderer(env = globalThis) {
  if (!useHardwareCanvas(env?.document ?? null)) return false;
  if (typeof env?.Worker !== 'function') return false;
  if (typeof env?.OffscreenCanvas !== 'function') return false;
  if (typeof env.OffscreenCanvas.prototype?.transferToImageBitmap !== 'function') return false;
  if (typeof env?.createImageBitmap !== 'function') return false;
  if (typeof env?.FontFace !== 'function' || !env?.document?.fonts) return false;
  try {
    const probe = new env.OffscreenCanvas(1, 1);
    const ctx = probe.getContext('2d', {alpha: false});
    probe.width = 0;
    probe.height = 0;
    return !!ctx;
  } catch {
    return false;
  }
}

/**
 * URLs dos dados de pdf.js relativos à página que os carrega.
 * @param {string} base URL base do documento (document.baseURI)
 * @returns {{standardFontDataUrl: string, cMapUrl: string, wasmUrl: string}}
 * @example pdfjsDataUrls('http://localhost:5173/') // URLs sob /node_modules/pdfjs-dist/
 */
export function pdfjsDataUrls(base) {
  const dir = (name) => new URL(`node_modules/pdfjs-dist/${name}/`, base).href;
  return {standardFontDataUrl: dir('standard_fonts'), cMapUrl: dir('cmaps'), wasmUrl: dir('wasm')};
}

/**
 * Cria um carregador de pdf.js com import injetável (teste) e uma promessa só.
 * `loadPdfjs()` devolve o mesmo módulo nas chamadas seguintes; uma falha libera
 * a próxima tentativa.
 * @param {{load?: () => Promise<any>, workerRenderer?: () => boolean}} [options]
 * @returns {() => Promise<any>}
 * @example const loadPdfjs = createPdfjsLoader();
 * const pdfjs = await loadPdfjs();
 */
export function createPdfjsLoader({load = () => import('../../node_modules/pdfjs-dist/build/pdf.mjs'), workerRenderer = supportsWorkerRenderer} = {}) {
  /** @type {Promise<any> | null} */
  let pending = null;
  return function loadPdfjs() {
    if (pending) return pending;
    pending = Promise.resolve()
      .then(load)
      .then((pdfjs) => {
        pdfjs.GlobalWorkerOptions.workerSrc = WORKER_URL;
        pdfjs.GlobalWorkerOptions.rendererSrc = workerRenderer() ? RENDERER_URL : '';
        return pdfjs;
      })
      .catch((error) => {
        pending = null;
        throw error;
      });
    return pending;
  };
}

/** O carregador da janela: um pdf.js por renderer, avaliado no primeiro PDF. */
export const loadPdfjs = createPdfjsLoader();

/** @type {any} */
let sharedWorker = null;

/**
 * O worker do pdf.js que todos os documentos da janela dividem (#252). Sem ele,
 * cada `getDocument` sobe um worker próprio dentro do processo da página. Passado
 * como `worker`, o pdf.js não o destrói junto com o documento (o `workerPort`
 * global seria destruído e derrubaria os outros documentos).
 * @param {{PDFWorker: new (options?: object) => {destroyed: boolean}}} pdfjs o módulo de `loadPdfjs()`
 * @returns {any} o `PDFWorker` da janela
 * @example pdfjs.getDocument({data, worker: sharedPdfWorker(pdfjs)})
 */
export function sharedPdfWorker(pdfjs) {
  if (!sharedWorker || sharedWorker.destroyed) sharedWorker = new pdfjs.PDFWorker({name: 'mesa-pdf'});
  return sharedWorker;
}
