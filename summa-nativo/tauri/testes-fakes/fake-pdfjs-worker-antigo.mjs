// @ts-check
/* Fake nomeado do worker do pdf.js num WebKit antigo: roda numa thread
   separada (worker_threads), apaga os built-ins modernos, importa o polyfill
   do projeto NA ORDEM do wrapper real (polyfill antes do worker legacy) e
   devolve quais o polyfill + worker repuseram. */
import {parentPort} from 'node:worker_threads';

import {BUILTINS_DO_POLYFILL, BUILTINS_DO_WORKER, apagarBuiltinsModernos, faltando} from './fake-webkit-antigo.mjs';

apagarBuiltinsModernos();
const antes = faltando();
await import('../src/pdf/polyfill-webkit-antigo.mjs');
const faltandoDepoisDoPolyfill = faltando(BUILTINS_DO_POLYFILL);
const worker = await import('pdfjs-dist/legacy/build/pdf.worker.mjs');
parentPort?.postMessage({
  antes,
  faltandoDepoisDoPolyfill,
  faltando: faltando(BUILTINS_DO_WORKER),
  temWorkerMessageHandler: typeof worker.WorkerMessageHandler?.setup === 'function',
});
