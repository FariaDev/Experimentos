// @ts-check
/* Vite do protótipo Tauri. Espelha um trecho do electron.vite.config.mjs
   da Summa: tirar o atributo `with {type: 'json'}` dos imports de catálogo
   (o locale-loader.mjs copiado usa a forma que o Node aceita e o servidor
   de dev/barra por MIME). As pastas de dados do pdf.js vão por
   scripts/copiar-pdfjs.mjs para public/ (ver abaixo). */
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {defineConfig} from 'vite';

const TAURI_DIR = path.dirname(fileURLToPath(import.meta.url));
const JSON_ATTRIBUTE = /,\s*\{\s*with:\s*\{\s*type:\s*'json'\s*\}\s*\}/g;

/** @returns {import('vite').Plugin} */
function semAtributoJson() {
  return {
    name: 'summa-nativo-sem-atributo-json',
    transform(code, id) {
      if (!id.endsWith('.mjs') || !code.includes("type: 'json'")) return null;
      return {code: code.replace(JSON_ATTRIBUTE, ''), map: null};
    },
  };
}

/* As pastas de dados do pdf.js (cmaps/fontes/wasm) são copiadas para
   public/pdfjs-dist/ por scripts/copiar-pdfjs.mjs (predev/prebuild): o
   publicDir as serve no dev e as leva ao build, e o Tauri recusa a pasta
   node_modules/ dentro do frontendDist. */

export default defineConfig({
  root: TAURI_DIR,
  base: './',
  publicDir: 'public',
  clearScreen: false,
  server: {
    host: '127.0.0.1',
    port: 1420,
    strictPort: true,
  },
  build: {
    target: 'es2022',
    outDir: path.join(TAURI_DIR, 'dist'),
    emptyOutDir: true,
    modulePreload: {polyfill: false},
  },
  plugins: [semAtributoJson()],
});
