// @ts-check
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import test from 'node:test';

import {
  configurarPdfjsLegado,
  moduloPdfjsPara,
  pdfjsLegadoAtivo,
  workerPdfjsPara,
} from '../src/pdf/pdfjs-loader.mjs';

test('pdfjs legado: desligado por padrão; CI escolhe módulo e worker legacy/', () => {
  configurarPdfjsLegado(false);
  assert.equal(pdfjsLegadoAtivo(), false);
  assert.equal(moduloPdfjsPara(false), 'pdfjs-dist/build/pdf.mjs');
  assert.equal(workerPdfjsPara(false), 'pdfjs-dist/build/pdf.worker.mjs');
  configurarPdfjsLegado(true);
  assert.equal(pdfjsLegadoAtivo(), true);
  assert.equal(moduloPdfjsPara(true), 'pdfjs-dist/legacy/build/pdf.mjs');
  assert.equal(workerPdfjsPara(true), 'pdfjs-dist/legacy/build/pdf.worker.mjs');
  configurarPdfjsLegado(false);
});

test('pdfjs legado: polyfills do build legacy repõem getOrInsertComputed, sumPrecise e Promise.try', () => {
  /* Simula o WebKit do runner sem os builtins novos: o build legacy do
     pdf.js precisa repô-los ao carregar (era o TypeError síncrono em
     getOptionalContentConfig que deixava a página sem pintura no CI). */
  const script = `
    delete Map.prototype.getOrInsertComputed;
    delete Math.sumPrecise;
    delete Promise.try;
    const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
    const faltando = [
      ['Map.getOrInsertComputed', typeof Map.prototype.getOrInsertComputed],
      ['Math.sumPrecise', typeof Math.sumPrecise],
      ['Promise.try', typeof Promise.try],
    ].filter(([, tipo]) => tipo !== 'function');
    if (faltando.length) {
      console.error(JSON.stringify(faltando));
      process.exit(1);
    }
    console.log(pdfjs.version);
  `;
  const saida = execFileSync(process.execPath, ['--input-type=module', '-e', script], {
    cwd: new URL('..', import.meta.url),
    encoding: 'utf8',
    timeout: 30000,
  });
  assert.match(saida, /^6\.\d+\.\d+/);
});
