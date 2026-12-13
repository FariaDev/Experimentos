// @ts-check
/* Fatia Livros (13/12): o override de métrica do campo arXiv vive só
   no shim do porte (padding-left/letter-spacing), com o CSS
   vendorizado da fiel intocado. Teste estático: a prova visual
   (par nos dois temas com a string inteira) fica para a fila de
   rebuild do ESTADO — sem bundle ele não roda aqui. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const shim = readFileSync(new URL('../casca-real/shim-boot.mjs', import.meta.url), 'utf8');
const cssFiel = readFileSync(new URL('../casca-real/src/livros-estante.css', import.meta.url), 'utf8');

test('override do placeholder arXiv existe no shim com escopo exato', () => {
  assert.ok(shim.includes("document.getElementById('shim-livros-arxiv')"), 'guarda de idempotência presente');
  assert.ok(
    shim.includes('.livros-arxiv input{padding-left:4px;letter-spacing:-0.25px}'),
    'regra com padding-left:4px e letter-spacing:-0.25px presente no shim',
  );
  assert.ok(shim.includes('function aplicarEstiloPlaceholderArxiv()'), 'função do override definida');
  assert.ok(shim.includes('aplicarEstiloPlaceholderArxiv();'), 'override chamado no boot');
});

test('CSS vendorizado da fiel segue sem override do campo arXiv', () => {
  assert.ok(!cssFiel.includes('letter-spacing'), 'livros-estante.css sem letter-spacing');
  assert.ok(cssFiel.includes('.livros-arxiv input{flex:1;min-width:0}'), 'regra fiel do campo intacta');
  assert.ok(!/\.livros-arxiv input\{[^}]*padding/.test(cssFiel), 'sem padding no campo fiel');
});
