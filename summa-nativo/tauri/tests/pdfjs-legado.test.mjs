// @ts-check
/* pdf.js 6.5.438 sempre no build legacy (main + worker), em todas as
   plataformas. O teste apaga os built-ins modernos que o WebKit do macOS 13
   sem Safari atualizado (Safari 16.0–16.6) não tem (fake nomeado
   `testes-fakes/fake-webkit-antigo.mjs`) e exige a página pintada de verdade
   no canvas (pixels não brancos), cobrindo o módulo principal e o worker; o
   worker também é provado isolado numa thread (fonte e wrapper público). */
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import {pathToFileURL} from 'node:url';
import {Worker} from 'node:worker_threads';

const RAIZ = new URL('..', import.meta.url);
const TOTAL_BUILTINS = 33;
const BUILTINS_DO_POLYFILL = ['Promise.withResolvers', 'AbortSignal.any', 'ArrayBuffer.prototype.transferToFixedLength'];

/** @param {string} [arquivo] @returns {Promise<any>} resultado do fake worker */
function rodarFakeWorker(arquivo = '../testes-fakes/fake-pdfjs-worker-antigo.mjs') {
  const worker = new Worker(new URL(arquivo, import.meta.url));
  return new Promise((resolve, reject) => {
    worker.once('message', resolve);
    worker.once('error', reject);
    worker.once('exit', (codigo) => {
      if (codigo !== 0) reject(new Error(`worker saiu com código ${codigo}`));
    });
  }).finally(() => worker.terminate());
}

test('pdfjs legado: loader padrão usa legacy/ no main e wrapper público no browser', () => {
  const script = `
    import {createPdfjsLoader, pdfjsWorkerUrl} from './src/pdf/pdfjs-loader.mjs';
    const pdfjs = await createPdfjsLoader()();
    const workerSrc = pdfjs.GlobalWorkerOptions.workerSrc;
    if (!/^6\\.\\d+\\.\\d+/.test(pdfjs.version)) throw new Error('versão ' + pdfjs.version);
    if (!workerSrc.includes('/pdfjs-dist/legacy/build/pdf.worker.mjs')) throw new Error('worker ' + workerSrc);
    const publico = pdfjsWorkerUrl('http://localhost:5173/');
    if (publico !== 'http://localhost:5173/pdfjs-worker/pdf.worker.mjs') throw new Error('worker público ' + publico);
    console.log(JSON.stringify({version: pdfjs.version, workerSrc, publico}));
  `;
  const saida = execFileSync(process.execPath, ['--input-type=module', '-e', script], {
    cwd: RAIZ, encoding: 'utf8', timeout: 120000,
  });
  const {version, workerSrc, publico} = JSON.parse(saida.trim());
  assert.match(version, /^6\.\d+\.\d+/);
  assert.match(workerSrc, /\/pdfjs-dist\/legacy\/build\/pdf\.worker\.mjs$/);
  assert.equal(publico, 'http://localhost:5173/pdfjs-worker/pdf.worker.mjs');
});

test('pdfjs legado: built-ins apagados, main + worker renderizam página pintada (canvas não vazio)', () => {
  const script = `
    import {apagarBuiltinsModernos, faltando} from './testes-fakes/fake-webkit-antigo.mjs';
    apagarBuiltinsModernos();
    const antes = faltando();
    if (antes.length !== ${TOTAL_BUILTINS}) throw new Error('esperado ${TOTAL_BUILTINS} built-ins apagados; faltando=' + JSON.stringify(antes));
    const {createPdfjsLoader} = await import('./src/pdf/pdfjs-loader.mjs');
    const {createCanvas} = await import('@napi-rs/canvas');
    const {gerarPdfSintetico} = await import('./scripts/gerar-pdf-sintetico.mjs');
    const pdfjs = await createPdfjsLoader()();
    const loading = pdfjs.getDocument({
      data: new Uint8Array(gerarPdfSintetico()),
      useSystemFonts: false, disableFontFace: true, isEvalSupported: false, verbosity: 0,
    });
    const doc = await loading.promise;
    const page = await doc.getPage(1);
    const viewport = page.getViewport({scale: 1});
    const canvas = createCanvas(Math.ceil(viewport.width), Math.ceil(viewport.height));
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    await page.render({canvasContext: ctx, viewport, intent: 'display'}).promise;
    const dados = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    let naoBrancos = 0;
    for (let i = 0; i < dados.length; i += 4) {
      if (dados[i] < 240 || dados[i + 1] < 240 || dados[i + 2] < 240) naoBrancos += 1;
    }
    const depois = faltando();
    await loading.destroy();
    console.log(JSON.stringify({version: pdfjs.version, workerSrc: pdfjs.GlobalWorkerOptions.workerSrc, largura: canvas.width, altura: canvas.height, naoBrancos, depois}));
  `;
  const saida = execFileSync(process.execPath, ['--input-type=module', '-e', script], {
    cwd: RAIZ, encoding: 'utf8', timeout: 120000,
  });
  const r = JSON.parse(saida.trim().split('\n').at(-1));
  assert.match(r.version, /^6\.\d+\.\d+/);
  assert.match(r.workerSrc, /\/pdfjs-dist\/legacy\/build\/pdf\.worker\.mjs$/);
  assert.ok(r.largura > 100 && r.altura > 100, `canvas ${r.largura}x${r.altura}`);
  assert.ok(r.naoBrancos > 1000, `pixels não brancos=${r.naoBrancos}; esperado página com glifos desenhados`);
  assert.deepEqual(r.depois, [], `built-ins não repostos: ${r.depois.join(', ')}`);
});

for (const nome of BUILTINS_DO_POLYFILL) {
  test(`polyfill WebKit antigo: só ${nome} apagado, main + worker repõem e o render pinta`, () => {
    const script = `
      import {apagarBuiltin, faltando} from './testes-fakes/fake-webkit-antigo.mjs';
      if (!apagarBuiltin(${JSON.stringify(nome)})) throw new Error('${nome} não existia para apagar');
      const antes = faltando();
      if (!antes.includes(${JSON.stringify(nome)})) throw new Error('${nome} continuou presente; faltando=' + JSON.stringify(antes));
      const {createPdfjsLoader} = await import('./src/pdf/pdfjs-loader.mjs');
      if (typeof ${nome.split('.').reduce((acc, p) => `${acc}.${p}`)} !== 'function') throw new Error('${nome} não reposto');
      const {createCanvas} = await import('@napi-rs/canvas');
      const {gerarPdfSintetico} = await import('./scripts/gerar-pdf-sintetico.mjs');
      const pdfjs = await createPdfjsLoader()();
      const loading = pdfjs.getDocument({
        data: new Uint8Array(gerarPdfSintetico()),
        useSystemFonts: false, disableFontFace: true, isEvalSupported: false, verbosity: 0,
      });
      const doc = await loading.promise;
      const page = await doc.getPage(1);
      const viewport = page.getViewport({scale: 1});
      const canvas = createCanvas(Math.ceil(viewport.width), Math.ceil(viewport.height));
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      await page.render({canvasContext: ctx, viewport, intent: 'display'}).promise;
      const dados = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
      let naoBrancos = 0;
      for (let i = 0; i < dados.length; i += 4) {
        if (dados[i] < 240 || dados[i + 1] < 240 || dados[i + 2] < 240) naoBrancos += 1;
      }
      await loading.destroy();
      console.log(JSON.stringify({naoBrancos, faltando: faltando()}));
    `;
    const saida = execFileSync(process.execPath, ['--input-type=module', '-e', script], {
      cwd: RAIZ, encoding: 'utf8', timeout: 120000,
    });
    const r = JSON.parse(saida.trim().split('\n').at(-1));
    assert.ok(r.naoBrancos > 1000, `${nome}: pixels não brancos=${r.naoBrancos}`);
    assert.deepEqual(r.faltando, [], `${nome}: built-ins ausentes depois do render`);
  });
}

test('pdfjs legado: worker em thread separada repõe os built-ins ao carregar', async () => {
  const resultado = await rodarFakeWorker();
  assert.equal(resultado.antes.length, TOTAL_BUILTINS);
  assert.deepEqual(resultado.faltandoDepoisDoPolyfill, [], `polyfill não repôs no worker: ${resultado.faltandoDepoisDoPolyfill.join(', ')}`);
  assert.equal(resultado.temWorkerMessageHandler, true);
  assert.deepEqual(resultado.faltando, [], `built-ins não repostos no worker: ${resultado.faltando.join(', ')}`);
});

test('polyfill WebKit antigo: built-in nativo presente não é substituído', () => {
  const script = `
    import assert from 'node:assert/strict';
    import {instalarBuiltinsNativos} from './testes-fakes/fake-polyfill-nativo.mjs';
    import {apagarBuiltin} from './testes-fakes/fake-webkit-antigo.mjs';
    const sentinelas = instalarBuiltinsNativos();
    await import('./src/pdf/polyfill-webkit-antigo.mjs?todos-presentes');
    assert.equal(Promise.withResolvers, sentinelas['Promise.withResolvers']);
    assert.equal(AbortSignal.any, sentinelas['AbortSignal.any']);
    assert.equal(ArrayBuffer.prototype.transferToFixedLength, sentinelas['ArrayBuffer.prototype.transferToFixedLength']);
    assert.equal(apagarBuiltin('AbortSignal.any'), true);
    const {transferToFixedLength} = await import('./src/pdf/polyfill-webkit-antigo.mjs?só-any-ausente');
    assert.equal(Promise.withResolvers, sentinelas['Promise.withResolvers']);
    assert.equal(ArrayBuffer.prototype.transferToFixedLength, sentinelas['ArrayBuffer.prototype.transferToFixedLength']);
    assert.notEqual(AbortSignal.any, sentinelas['AbortSignal.any']);
    assert.equal(typeof AbortSignal.any, 'function');
    const ac = new AbortController();
    const composto = AbortSignal.any([ac.signal]);
    ac.abort('motivo-teste');
    assert.equal(composto.aborted, true);
    assert.equal(composto.reason, 'motivo-teste');
    const original = new ArrayBuffer(4);
    new Uint8Array(original).set([1, 2, 3, 4]);
    const transferido = transferToFixedLength.call(original, 2);
    assert.equal(transferido.byteLength, 2);
    assert.deepEqual([...new Uint8Array(transferido)], [1, 2]);
    assert.equal(original.byteLength, 0);
    console.log(JSON.stringify({ok: true}));
  `;
  const saida = execFileSync(process.execPath, ['--input-type=module', '-e', script], {
    cwd: RAIZ, encoding: 'utf8', timeout: 120000,
  });
  assert.deepEqual(JSON.parse(saida.trim()), {ok: true});
});

test('copiar-pdfjs: wrapper importa o polyfill antes do legacy e abaixa os blocos estáticos para WebKit 16', async () => {
  const {abaixarParaWebKit16, escreverWorkerPublico} = await import('../scripts/copiar-pdfjs.mjs');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'summa-pdfjs-polyfill-'));
  try {
    escreverWorkerPublico(dir);
    const wrapper = fs.readFileSync(path.join(dir, 'pdf.worker.mjs'), 'utf8');
    const posPolyfill = wrapper.indexOf("import './polyfill-webkit-antigo.mjs'");
    const posLegacy = wrapper.indexOf("export * from './pdf.worker.legacy.mjs'");
    assert.ok(posPolyfill >= 0 && posLegacy > posPolyfill, `ordem do wrapper inválida:\n${wrapper}`);
    const fontePolyfill = fs.readFileSync(new URL('../src/pdf/polyfill-webkit-antigo.mjs', import.meta.url), 'utf8');
    assert.equal(fs.readFileSync(path.join(dir, 'polyfill-webkit-antigo.mjs'), 'utf8'), fontePolyfill);
    const codigo = `globalThis.__summaBlocoEstatico = 0;\nclass Teste {\n  static {\n    globalThis.__summaBlocoEstatico = 1;\n  }\n}\n`;
    const saida = await abaixarParaWebKit16(codigo, 'teste.mjs');
    assert.doesNotMatch(saida, /^\s*static\s*\{/m, 'bloco estático de classe (Safari 16.4+) sobrou depois do Oxc');
    const arquivo = path.join(dir, 'teste.mjs');
    fs.writeFileSync(arquivo, saida);
    await import(pathToFileURL(arquivo).href);
    assert.equal(globalThis.__summaBlocoEstatico, 1);
    delete globalThis.__summaBlocoEstatico;
  } finally {
    fs.rmSync(dir, {recursive: true, force: true});
  }
});
