// @ts-check
/* Copia as pastas de dados do pdf.js (cmaps, standard_fonts, wasm) de
   node_modules para public/pdfjs-dist/, de onde o publicDir do Vite as
   serve no dev e as leva ao build — o caminho que `pdfjsDataUrls(base)`
   monta sobre document.baseURI. Espelha o RUNTIME_COPIES do
   electron.vite.config.mjs da Summa, sem a pasta node_modules/ (que o
   Tauri recusa dentro do frontendDist). Roda nos scripts predev/prebuild. */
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
console.log('copiar-pdfjs: cmaps, standard_fonts e wasm em public/pdfjs-dist/');
