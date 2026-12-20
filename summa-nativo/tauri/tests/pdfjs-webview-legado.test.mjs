// @ts-check
/* Regressão do WebView2 sem Uint8Array.prototype.toHex (Chromium < 140,
   medido no WebView2 131.0.2903.86 no Windows): soltar um PDF na janela
   validava o arquivo no Rust, chamava openDroppedPDF e falhava dentro do
   pdf.js com `hashOriginal.toHex is not a function`.
   O build legado do pdfjs-dist traz os polyfills tanto no módulo principal
   quanto no worker (escopo isolado no WebView). */
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {fileURLToPath, pathToFileURL} from 'node:url';
import viteConfig from '../vite.config.js';

const RAIZ_TAURI = path.dirname(path.dirname(fileURLToPath(import.meta.url)));

const PDF_MINIMO = [
  '%PDF-1.4',
  '1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj',
  '2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj',
  '3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]>>endobj',
  'trailer<</Root 1 0 R>>',
].join('\n');

/**
 * Roda um trecho JS em processo Node limpo sem os métodos ES2025 que faltam
 * no WebView2 131 (Uint8Array.prototype.toHex/toBase64/fromBase64/fromHex e
 * Map.prototype.getOrInsertComputed).
 * @param {string} codigo
 * @param {Record<string, string>} [envExtra]
 * @returns {string}
 */
function rodarSemToHex(codigo, envExtra = {}) {
  const preambulo = [
    'delete Uint8Array.prototype.toHex;',
    'delete Uint8Array.prototype.toBase64;',
    'delete Uint8Array.fromBase64;',
    'delete Uint8Array.fromHex;',
    'delete Map.prototype.getOrInsertComputed;',
  ].join('\n');
  return execFileSync(process.execPath, ['--input-type=module', '-e', `${preambulo}\n${codigo}`], {
    cwd: RAIZ_TAURI,
    encoding: 'utf8',
    env: {...process.env, ...envExtra},
  }).trim();
}

test('casca-real/pdfjs-porte.mjs abre PDF sintético sem Uint8Array.prototype.toHex', () => {
  execFileSync(process.execPath, [path.join(RAIZ_TAURI, 'scripts', 'copiar-pdfjs.mjs')], {
    cwd: RAIZ_TAURI,
    encoding: 'utf8',
  });
  const moduloUrl = pathToFileURL(path.join(RAIZ_TAURI, 'casca-real', 'pdfjs-porte.mjs')).href;
  const workerUrl = pathToFileURL(path.join(RAIZ_TAURI, 'public', 'pdfjs-worker', 'pdf.worker.mjs')).href;
  const saida = rodarSemToHex(`
    const pdfjs = await import(${JSON.stringify(moduloUrl)});
    pdfjs.GlobalWorkerOptions.workerSrc = ${JSON.stringify(workerUrl)};
    const dados = new TextEncoder().encode(${JSON.stringify(PDF_MINIMO)});
    const tarefa = pdfjs.getDocument({data: dados, verbosity: 0});
    const doc = await tarefa.promise;
    const resultado = {paginas: doc.numPages, fingerprint: doc.fingerprints[0]};
    await tarefa.destroy();
    console.log(JSON.stringify(resultado));
  `);
  const {paginas, fingerprint} = JSON.parse(saida);
  assert.equal(paginas, 1);
  assert.match(fingerprint, /^[0-9a-f]{32}$/);
});

test('public/pdfjs-worker/pdf.worker.mjs traz polyfill de toHex em escopo isolado de worker', () => {
  execFileSync(process.execPath, [path.join(RAIZ_TAURI, 'scripts', 'copiar-pdfjs.mjs')], {
    cwd: RAIZ_TAURI,
    encoding: 'utf8',
  });
  const workerUrl = pathToFileURL(path.join(RAIZ_TAURI, 'public', 'pdfjs-worker', 'pdf.worker.mjs')).href;
  const saida = rodarSemToHex(`
    await import(${JSON.stringify(workerUrl)});
    const tem = typeof Uint8Array.prototype.toHex === 'function';
    const hex = tem ? new Uint8Array([0x0a, 0xff]).toHex() : null;
    console.log(JSON.stringify({tem, hex}));
  `);
  const {tem, hex} = JSON.parse(saida);
  assert.equal(tem, true, 'o worker copiado para public/pdfjs-worker/pdf.worker.mjs precisa do build legado com polyfill de toHex');
  assert.equal(hex, '0aff');
});

test('public/pdfjs-dist/build/pdf.mjs copiado pelo build abre PDF sintético sem toHex', () => {
  execFileSync(process.execPath, [path.join(RAIZ_TAURI, 'scripts', 'copiar-pdfjs.mjs')], {
    cwd: RAIZ_TAURI,
    encoding: 'utf8',
  });
  const moduloUrl = pathToFileURL(path.join(RAIZ_TAURI, 'public', 'pdfjs-dist', 'build', 'pdf.mjs')).href;
  const workerUrl = pathToFileURL(path.join(RAIZ_TAURI, 'public', 'pdfjs-worker', 'pdf.worker.mjs')).href;
  const saida = rodarSemToHex(`
    const pdfjs = await import(${JSON.stringify(moduloUrl)});
    pdfjs.GlobalWorkerOptions.workerSrc = ${JSON.stringify(workerUrl)};
    const dados = new TextEncoder().encode(${JSON.stringify(PDF_MINIMO)});
    const tarefa = pdfjs.getDocument({data: dados, verbosity: 0});
    const doc = await tarefa.promise;
    const resultado = {paginas: doc.numPages, fingerprint: doc.fingerprints[0]};
    await tarefa.destroy();
    console.log(JSON.stringify(resultado));
  `);
  const {paginas, fingerprint} = JSON.parse(saida);
  assert.equal(paginas, 1);
  assert.match(fingerprint, /^[0-9a-f]{32}$/);
});

test('src/pdf/pdfjs-loader.mjs usa o build legado e abre PDF sintético sem toHex', () => {
  const loaderUrl = pathToFileURL(path.join(RAIZ_TAURI, 'src', 'pdf', 'pdfjs-loader.mjs')).href;
  const saida = rodarSemToHex(`
    const {createPdfjsLoader} = await import(${JSON.stringify(loaderUrl)});
    const pdfjs = await createPdfjsLoader()();
    const dados = new TextEncoder().encode(${JSON.stringify(PDF_MINIMO)});
    const tarefa = pdfjs.getDocument({data: dados, verbosity: 0});
    const doc = await tarefa.promise;
    const resultado = {paginas: doc.numPages, fingerprint: doc.fingerprints[0], workerSrc: pdfjs.GlobalWorkerOptions.workerSrc};
    await tarefa.destroy();
    console.log(JSON.stringify(resultado));
  `);
  const {paginas, fingerprint, workerSrc} = JSON.parse(saida);
  assert.equal(paginas, 1);
  assert.match(fingerprint, /^[0-9a-f]{32}$/);
  assert.match(workerSrc, /pdfjs-dist\/legacy\/build\/pdf\.worker\.mjs/);
});

test('vite resolve imports diretos de pdfjs-dist/build/pdf.mjs em casca-real para o build legado', () => {
  const plugins = /** @type {any[]} */ (viteConfig.plugins).flat();
  const cascaNodeModules = plugins.find((p) => p.name === 'summa-nativo-casca-node-modules');
  assert.ok(cascaNodeModules, 'plugin summa-nativo-casca-node-modules presente');
  const resolvido = cascaNodeModules.resolveId(
    '../../node_modules/pdfjs-dist/build/pdf.mjs',
    '/x/casca-real/src/study/free-study-pdf.mjs',
  );
  assert.ok(typeof resolvido === 'string' && fs.existsSync(resolvido), `esperado caminho existente, veio ${resolvido}`);
  assert.ok(
    resolvido.replace(/\\/g, '/').endsWith('node_modules/pdfjs-dist/legacy/build/pdf.mjs'),
    `esperado build legado do pdf.js, veio ${resolvido}`,
  );
});
