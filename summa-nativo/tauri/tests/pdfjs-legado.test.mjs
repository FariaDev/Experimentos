// @ts-check
/* pdf.js 6.5.438 sempre no build legacy (main + worker), em todas as
   plataformas. O teste apaga os built-ins modernos que o WebKit antigo não
   tem (fake nomeado `testes-fakes/fake-webkit-antigo.mjs`) e exige a página
   pintada de verdade no canvas (pixels não brancos), cobrindo o módulo
   principal e o worker; o worker também é provado isolado numa thread. */
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import test from 'node:test';
import {Worker} from 'node:worker_threads';

const RAIZ = new URL('..', import.meta.url);

test('pdfjs legado: loader padrão usa legacy/ no main e no worker', () => {
  const script = `
    import {createPdfjsLoader} from './src/pdf/pdfjs-loader.mjs';
    const pdfjs = await createPdfjsLoader()();
    const workerSrc = pdfjs.GlobalWorkerOptions.workerSrc;
    if (!/^6\\.\\d+\\.\\d+/.test(pdfjs.version)) throw new Error('versão ' + pdfjs.version);
    if (!workerSrc.includes('/pdfjs-dist/legacy/build/pdf.worker.mjs')) throw new Error('worker ' + workerSrc);
    console.log(JSON.stringify({version: pdfjs.version, workerSrc}));
  `;
  const saida = execFileSync(process.execPath, ['--input-type=module', '-e', script], {
    cwd: RAIZ, encoding: 'utf8', timeout: 30000,
  });
  const {version, workerSrc} = JSON.parse(saida.trim());
  assert.match(version, /^6\.\d+\.\d+/);
  assert.match(workerSrc, /\/pdfjs-dist\/legacy\/build\/pdf\.worker\.mjs$/);
});

test('pdfjs legado: built-ins apagados, main + worker renderizam página pintada (canvas não vazio)', () => {
  const script = `
    import {apagarBuiltinsModernos, faltando} from './testes-fakes/fake-webkit-antigo.mjs';
    apagarBuiltinsModernos();
    const antes = faltando();
    if (antes.length !== 30) throw new Error('esperado 30 built-ins apagados; faltando=' + JSON.stringify(antes));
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
    cwd: RAIZ, encoding: 'utf8', timeout: 60000,
  });
  const r = JSON.parse(saida.trim().split('\n').at(-1));
  assert.match(r.version, /^6\.\d+\.\d+/);
  assert.match(r.workerSrc, /\/pdfjs-dist\/legacy\/build\/pdf\.worker\.mjs$/);
  assert.ok(r.largura > 100 && r.altura > 100, `canvas ${r.largura}x${r.altura}`);
  assert.ok(r.naoBrancos > 1000, `pixels não brancos=${r.naoBrancos}; esperado página com glifos desenhados`);
  assert.deepEqual(r.depois, [], `built-ins não repostos pelo legacy: ${r.depois.join(', ')}`);
});

test('pdfjs legado: worker em thread separada repõe os built-ins ao carregar', async () => {
  const worker = new Worker(new URL('../testes-fakes/fake-pdfjs-worker-antigo.mjs', import.meta.url));
  const resultado = await new Promise((resolve, reject) => {
    worker.once('message', resolve);
    worker.once('error', reject);
    worker.once('exit', (codigo) => {
      if (codigo !== 0) reject(new Error(`worker saiu com código ${codigo}`));
    });
  });
  await worker.terminate();
  assert.equal(resultado.temWorkerMessageHandler, true);
  assert.deepEqual(resultado.faltando, [], `built-ins não repostos no worker: ${resultado.faltando.join(', ')}`);
});
