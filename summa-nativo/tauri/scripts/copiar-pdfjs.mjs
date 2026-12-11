// @ts-check
/* Copia as pastas de dados do pdf.js (cmaps, standard_fonts, wasm) de
   node_modules para public/pdfjs-dist/, de onde o publicDir do Vite as
   serve no dev e as leva ao build — o caminho que a fatia monta sobre
   document.baseURI. Espelha o RUNTIME_COPIES do electron.vite.config.mjs
   da Summa. Roda nos scripts predev/prebuild.
   B.2: o loader da casca real monta as URLs sob `node_modules/pdfjs-dist/`
   e resolve o worker por `../../node_modules/...`, mas o Tauri recusa a
   pasta `node_modules/` no frontendDist (erro de build medido). O worker
   vai para public/pdfjs-worker/ e o shim da casca reescreve as duas URLs
   para cá (ver shim-boot.mjs) — as pastas de dados já estão em pdfjs-dist/. */
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const RAIZ = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
for (const dir of ['cmaps', 'standard_fonts', 'wasm']) {
  const origem = path.join(RAIZ, 'node_modules', 'pdfjs-dist', dir);
  if (!fs.existsSync(origem)) {
    throw new Error(`copiar-pdfjs: ${dir} não existe em node_modules/pdfjs-dist (${origem}); esperado npm install antes.`);
  }
  fs.cpSync(origem, path.join(RAIZ, 'public', 'pdfjs-dist', dir), {recursive: true});
}
const worker = path.join(RAIZ, 'node_modules', 'pdfjs-dist', 'build', 'pdf.worker.mjs');
if (!fs.existsSync(worker)) {
  throw new Error(`copiar-pdfjs: worker não existe (${worker}); esperado npm install antes.`);
}
fs.cpSync(worker, path.join(RAIZ, 'public', 'pdfjs-worker', 'pdf.worker.mjs'));
console.log('copiar-pdfjs: cmaps, standard_fonts e wasm em public/pdfjs-dist/; worker em public/pdfjs-worker/');
