// @ts-check
/* Fake nomeado do worker do pdf.js num WebKit antigo: roda numa thread
   separada (worker_threads), apaga os built-ins modernos antes de importar o
   worker legacy e devolve quais o próprio worker repôs. */
import {parentPort} from 'node:worker_threads';

import {BUILTINS_DO_WORKER, apagarBuiltinsModernos, faltando} from './fake-webkit-antigo.mjs';

apagarBuiltinsModernos();
const worker = await import('pdfjs-dist/legacy/build/pdf.worker.mjs');
parentPort?.postMessage({
  faltando: faltando(BUILTINS_DO_WORKER),
  temWorkerMessageHandler: typeof worker.WorkerMessageHandler?.setup === 'function',
});
