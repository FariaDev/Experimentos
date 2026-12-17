// @ts-check
/* Polyfills com detecção carregados antes do pdf.js no contexto principal
   (WebKit do macOS 13 / Safari 16.x não tem Promise.withResolvers,
   AbortSignal.any nem ArrayBuffer.prototype.transferToFixedLength). */
import './polyfill-webkit-antigo.mjs';

/* O pdf.js é o maior módulo do renderer (~860 KiB) e só é necessário quando um
   material abre. O import estático no `pdf.mjs` fazia o navegador avaliar tudo
   isso antes do primeiro desenho da janela, para uma tela que ainda não tinha
   página nenhuma. O carregador guarda UMA promessa: dois leitores abrindo
   juntos não avaliam o módulo duas vezes (#desempenho). */

/* Protótipo Tauri: no browser o worker é o wrapper de public/pdfjs-worker/
   pdf.worker.mjs (gerado por scripts/copiar-pdfjs.mjs: importa o polyfill
   antes do worker legacy); no Node (testes) vale o worker legacy direto,
   pois o pdf.js roda no mesmo processo que já importou o polyfill. A URL só é
   resolvida quando o pdf.js carrega (nunca na avaliação do módulo), para o
   Node conseguir importar este arquivo nos testes dos módulos que o importam.
   As pastas de dados seguem relativas à base (ver pdfjsDataUrls), copiadas
   para o build pelo vite.config.js. */
/* O caminho fica numa constante e entra no new URL por variável de propósito:
   com o literal inline o Vite emitiria o worker legacy cru como asset do
   bundle (com blocos estáticos, sem o wrapper do polyfill), mesmo sem uso no
   browser. No Node o caminho continua sendo o worker legacy direto. */
const WORKER_LEGACY_RELATIVO = '../../node_modules/pdfjs-dist/legacy/build/pdf.worker.mjs';
const WORKER_URL_FALLBACK = new URL(WORKER_LEGACY_RELATIVO, import.meta.url).href;

/**
 * URL do worker wrapper (polyfill + worker legacy) relativo à base da página.
 * @param {string} base URL base do documento (document.baseURI)
 * @returns {string}
 * @example pdfjsWorkerUrl('http://localhost:5173/') // 'http://localhost:5173/pdfjs-worker/pdf.worker.mjs'
 */
export function pdfjsWorkerUrl(base) {
  return new URL('pdfjs-worker/pdf.worker.mjs', base).href;
}

/* pdf.js 6.5.438 sempre no build `legacy/` (main + worker), em todas as
   plataformas: o build moderno usa built-ins ausentes no WebKit antigo
   (Map/WeakMap.getOrInsertComputed, Math.sumPrecise, Promise.try,
   Uint8Array.fromBase64/toBase64/toHex, Set.prototype.intersection, helpers
   de Iterator, URL.parse, Promise.withResolvers); o `legacy/` traz os
   polyfills core-js do próprio pdf.js (menos Promise.withResolvers, que o
   6.5.438 assume nativo da base Safari 18+) e é o mesmo renderizador. Sem
   troca por SUMMA_TESTE_CI: o app empacotado, local ou CI, carrega o mesmo
   build. */

/** URL do worker do pdf.js: wrapper público no app, caminho do fonte no Node. @returns {Promise<string>} */
async function resolverWorkerUrl() {
  if (typeof document !== 'undefined' && document.baseURI) return pdfjsWorkerUrl(document.baseURI);
  return WORKER_URL_FALLBACK;
}

/**
 * URLs dos dados de pdf.js relativos à página que os carrega.
 * @param {string} base URL base do documento (document.baseURI)
 * @returns {{standardFontDataUrl: string, cMapUrl: string, wasmUrl: string}}
 * @example pdfjsDataUrls('http://localhost:5173/') // URLs sob /node_modules/pdfjs-dist/
 */
export function pdfjsDataUrls(base) {
  /* Protótipo Tauri: o Tauri recusa `node_modules/` dentro do frontendDist,
     então as pastas vão para `pdfjs-dist/` na raiz (scripts/copiar-pdfjs.mjs
     as copia de node_modules para public/); no Electron era
     `node_modules/pdfjs-dist/`, servido do fonte. */
  const dir = (name) => new URL(`pdfjs-dist/${name}/`, base).href;
  return {standardFontDataUrl: dir('standard_fonts'), cMapUrl: dir('cmaps'), wasmUrl: dir('wasm')};
}

/**
 * Cria um carregador de pdf.js com import injetável (teste) e uma promessa só.
 * `loadPdfjs()` devolve o mesmo módulo nas chamadas seguintes; uma falha libera
 * a próxima tentativa.
 * @param {{load?: () => Promise<any>}} [options]
 * @returns {() => Promise<any>}
 * @example const loadPdfjs = createPdfjsLoader();
 * const pdfjs = await loadPdfjs();
 */
export function createPdfjsLoader({load = () => import('pdfjs-dist/legacy/build/pdf.mjs')} = {}) {
  /** @type {Promise<any> | null} */
  let pending = null;
  return function loadPdfjs() {
    if (pending) return pending;
    pending = Promise.resolve()
      .then(load)
      .then(async (pdfjs) => {
        pdfjs.GlobalWorkerOptions.workerSrc = await resolverWorkerUrl();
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
