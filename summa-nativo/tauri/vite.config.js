// @ts-check
/* Vite do protótipo Tauri. Espelha um trecho do electron.vite.config.mjs
   da Summa: tirar o atributo `with {type: 'json'}` dos imports de catálogo
   (o locale-loader.mjs copiado usa a forma que o Node aceita e o servidor
   de dev/barra por MIME). As pastas de dados do pdf.js vão por
   scripts/copiar-pdfjs.mjs para public/ (ver abaixo). */
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {defineConfig, transformWithOxc} from 'vite';
import {aplicarTrocasLookbehind, arquivoTemTrocaLookbehind} from './scripts/lookbehind-porte.mjs';

const TAURI_DIR = path.dirname(fileURLToPath(import.meta.url));
const JSON_ATTRIBUTE = /,\s*\{\s*with:\s*\{\s*type:\s*'json'\s*\}\s*\}/g;
const PDFJS_DIST = /[\\/]pdfjs-dist[\\/]/;
const ALVO_WEBKIT_PDFJS = 'safari16.0';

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

/* B.1: o renderer real importa dependências por caminho relativo
   (`../../node_modules/...` a partir de casca-real/src/). Na árvore
   original isso caía no node_modules do desk; aqui cai no do tauri/. */
/** @returns {import('vite').Plugin} */
function cascaNodeModules() {
  return {
    name: 'summa-nativo-casca-node-modules',
    resolveId(id, importer) {
      if (!importer?.includes('casca-real') || !id.includes('node_modules/')) return null;
      const relativo = id.slice(id.indexOf('node_modules/'));
      /* pdf.js sempre legacy (main + worker) também na casca real: a cópia
         fiel 1.5.3 importa o build moderno, que usa built-ins ausentes no
         WebKit antigo; o legacy é o mesmo renderizador com os polyfills. */
      const legado = relativo.replace('node_modules/pdfjs-dist/build/pdf.mjs', 'node_modules/pdfjs-dist/legacy/build/pdf.mjs');
      return path.join(TAURI_DIR, legado);
    },
  };
}

/* Lookbehind em RegExp só existe no Safari 16.4; o piso do macOS 13 é o
   WebKit do Safari 16.0. As fontes fiéis (casca-real/src) e as cópias do
   porte ficam intocadas: a lista única de trocas de scripts/lookbehind-porte.mjs
   reescreve os módulos no transform (o gerador do shim usa a mesma lista). */
/** @returns {import('vite').Plugin} */
function lookbehindWebKit16() {
  return {
    name: 'summa-nativo-lookbehind-webkit16',
    enforce: 'pre',
    transform(code, id) {
      const arquivo = id.split('?')[0];
      if (!arquivoTemTrocaLookbehind(arquivo)) return null;
      return {code: aplicarTrocasLookbehind(code, arquivo), map: null};
    },
  };
}

/* Só os módulos de pdfjs-dist (o pdf.mjs legacy que o Vite empacota no
   chunk do pdf.js) são rebaixados para o WebKit do macOS 13 (Safari 16.0):
   o restante do bundle segue no alvo da fase-1 (`es2022`). As cópias de
   public/ já passam pelo mesmo rebaixamento em scripts/copiar-pdfjs.mjs. */
/** @returns {import('vite').Plugin} */
function pdfjsWebKit16() {
  return {
    name: 'summa-nativo-pdfjs-webkit16',
    enforce: 'pre',
    async transform(code, id) {
      const arquivo = id.split('?')[0];
      if (!PDFJS_DIST.test(arquivo)) return null;
      const resultado = await transformWithOxc(code, arquivo, {lang: 'js', target: ALVO_WEBKIT_PDFJS});
      return {code: resultado.code, map: resultado.map ?? null};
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
    /* B.1: duas entradas — a fatia (index.html) e a casca real (casca.html). */
    rollupOptions: {
      input: {
        principal: path.join(TAURI_DIR, 'index.html'),
        casca: path.join(TAURI_DIR, 'casca.html'),
        /* B.11 D2: página de impressão do material na janela escondida. */
        materialPrint: path.join(TAURI_DIR, 'material-print.html'),
      },
    },
  },
  plugins: [lookbehindWebKit16(), pdfjsWebKit16(), semAtributoJson(), cascaNodeModules()],
});
