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
   para cá (ver shim-boot.mjs) — as pastas de dados já estão em pdfjs-dist/.

   macOS 13 / Safari 16.x: o build legacy do pdf.js ainda usa blocos
   estáticos de classe (`static { ... }`, Safari 16.4+) e os built-ins
   Promise.withResolvers, AbortSignal.any e
   ArrayBuffer.prototype.transferToFixedLength (Safari 17.4+). O arquivo do
   pdf.js NÃO é editado: as cópias públicas passam por transformWithOxc
   com target safari16.0 (só sintaxe; o arquivo em node_modules fica
   intacto), o polyfill do projeto vai ao lado do worker e o worker é um
   wrapper que importa o polyfill ANTES do worker legacy. */
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {transformWithOxc} from 'vite';

const RAIZ = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const ALVO_WEBKIT = 'safari16.0';

/**
 * Abaixa a sintaxe para o WebKit do macOS 13 (Safari 16.0+) sem tocar no
 * arquivo original de node_modules. Remove o sourceMappingURL (o .map não
 * é copiado para public/).
 * @param {string} codigo
 * @param {string} arquivo
 * @returns {Promise<string>}
 */
export async function abaixarParaWebKit16(codigo, arquivo) {
  const resultado = await transformWithOxc(codigo, arquivo, {lang: 'js', target: ALVO_WEBKIT});
  return resultado.code.replace(/\n?\/\/# sourceMappingURL=.*\s*$/, '\n');
}

/**
 * Escreve o polyfill e o wrapper do worker em `dir` (public/pdfjs-worker).
 * O import do polyfill fica ANTES do worker legacy; os imports estáticos de
 * um módulo são avaliados na ordem em que aparecem, então o polyfill já
 * instalou os built-ins quando o legado avalia (o worker não herda o
 * globalThis da página). O worker legacy transformado fica em
 * pdf.worker.legacy.mjs.
 * @param {string} dir
 * @returns {void}
 */
export function escreverWorkerPublico(dir) {
  fs.mkdirSync(dir, {recursive: true});
  fs.copyFileSync(
    path.join(RAIZ, 'src', 'pdf', 'polyfill-webkit-antigo.mjs'),
    path.join(dir, 'polyfill-webkit-antigo.mjs'),
  );
  fs.writeFileSync(
    path.join(dir, 'pdf.worker.mjs'),
    `// Gerado por scripts/copiar-pdfjs.mjs: polyfill do WebKit antigo antes do worker legacy do pdf.js.\nimport './polyfill-webkit-antigo.mjs';\nexport * from './pdf.worker.legacy.mjs';\n`,
  );
}

/** @returns {Promise<void>} */
async function principal() {
  for (const dir of ['cmaps', 'standard_fonts', 'wasm']) {
    const origem = path.join(RAIZ, 'node_modules', 'pdfjs-dist', dir);
    if (!fs.existsSync(origem)) {
      throw new Error(`copiar-pdfjs: ${dir} não existe em node_modules/pdfjs-dist (${origem}); esperado npm install antes.`);
    }
    fs.cpSync(origem, path.join(RAIZ, 'public', 'pdfjs-dist', dir), {recursive: true});
  }
  const worker = path.join(RAIZ, 'node_modules', 'pdfjs-dist', 'legacy', 'build', 'pdf.worker.mjs');
  if (!fs.existsSync(worker)) {
    throw new Error(`copiar-pdfjs: worker não existe (${worker}); esperado npm install antes.`);
  }
  const publicWorker = path.join(RAIZ, 'public', 'pdfjs-worker');
  escreverWorkerPublico(publicWorker);
  fs.writeFileSync(
    path.join(publicWorker, 'pdf.worker.legacy.mjs'),
    await abaixarParaWebKit16(fs.readFileSync(worker, 'utf8'), 'pdf.worker.mjs'),
  );
  /* O executor da mesa (shim clássico) carrega o pdf.js por import dinâmico:
     o build vai para public/pdfjs-dist/build/pdf.mjs (fatia 12, nº 10).
     Sempre o build legacy (main + worker), o mesmo do loader da fatia: o
     moderno usa built-ins ausentes no WebKit antigo (ver
     src/pdf/pdfjs-loader.mjs e RESULTADO-SUITE-MAC-CI.md, Rodada 4). */
  const moduloPdfjs = path.join(RAIZ, 'node_modules', 'pdfjs-dist', 'legacy', 'build', 'pdf.mjs');
  if (!fs.existsSync(moduloPdfjs)) {
    throw new Error(`copiar-pdfjs: pdf.mjs não existe (${moduloPdfjs}); esperado npm install antes.`);
  }
  fs.mkdirSync(path.join(RAIZ, 'public', 'pdfjs-dist', 'build'), {recursive: true});
  fs.writeFileSync(
    path.join(RAIZ, 'public', 'pdfjs-dist', 'build', 'pdf.mjs'),
    await abaixarParaWebKit16(fs.readFileSync(moduloPdfjs, 'utf8'), 'pdf.mjs'),
  );
  /* F4: o ícone da marca da barra do assistente (setup-markup: assets/
     app-icon/...) só existe sob casca-real/assets/; sem esta cópia o
     publicDir não o leva ao dist e ele quebra no bundle (medido: `?`
     azul no lugar do ƒ na captura virgem do porte). */
  const iconeOrigem = path.join(RAIZ, 'casca-real', 'assets', 'app-icon');
  if (!fs.existsSync(iconeOrigem)) {
    throw new Error(`copiar-pdfjs: app-icon não existe em casca-real/assets/app-icon (${iconeOrigem}); esperado o asset versionado da casca.`);
  }
  fs.cpSync(iconeOrigem, path.join(RAIZ, 'public', 'assets', 'app-icon'), {recursive: true});
  console.log('copiar-pdfjs: cmaps, standard_fonts e wasm em public/pdfjs-dist/; worker wrapper + polyfill + legacy em public/pdfjs-worker/; pdf.mjs legacy em public/pdfjs-dist/build/; app-icon em public/assets/app-icon/');
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await principal();
}
