// @ts-check
/* Rolagem do popover de modelos (fatia opencode-popover-rolagem): o shim
   desliga a virtualização `content-visibility:auto` das linhas do seletor
   no WebKit (sem tocar em casca-real/src) para todas as linhas terem a
   altura real 48/64 em vez da reserva de 48px que deixava linhas de duas
   linhas fora da vista diferentes da fiel; a sonda `modelosrolagem` mede as
   mesmas posições da fiel e o recorte visível usa a caixa do listbox. */
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';

import {POSICOES_ROLAGEM, caixaDoListbox, linhasNaCaixa, rectCruza} from '../scripts/modelos-rolagem.mjs';

const ler = (/** @type {string} */ rel) => readFileSync(new URL(rel, import.meta.url), 'utf8');

test('linhas do seletor de modelos: sem content-visibility no shim (altura real de todas as linhas no WebKit)', () => {
  const shim = ler('../casca-real/shim-boot.mjs');
  assert.ok(shim.includes('function aplicarEstiloModelosRolagem()'), 'o shim tem o override da rolagem de modelos');
  assert.ok(shim.includes("document.getElementById('shim-modelos-rolagem')"), 'o override é idempotente por id');
  assert.ok(shim.includes('.model-row[data-row]{content-visibility:visible;contain-intrinsic-size:none}'),
    'as linhas de modelo deixam de reservar 48px (36+12) e usam a altura real (48/64) como a fiel materializada');
  assert.ok(shim.includes('.model-pop .model-group-title{line-height:14.6px}'),
    'o título do grupo usa o line-height 14.6px medido na fiel (WebKit media 26px de altura em vez de 27px)');
  assert.ok(shim.includes('aplicarEstiloModelosRolagem();'), 'o boot aplica o override antes do despejo');
  const casca = ler('../casca.html');
  assert.ok(casca.includes('shim-modelos-rolagem'), 'o casca.html gerado embute o override');
});

test('sonda modelosrolagem: allowlist do Rust, despacho no shim e mesma lista de posições', () => {
  const janelaRs = ler('../src-tauri/src/janela.rs');
  assert.match(janelaRs, /"modelosrolagem"/, 'lado_prova_de aceita modelosrolagem');
  const shim = ler('../casca-real/shim-boot.mjs');
  assert.match(shim, /modo === 'modelosrolagem'\) await sondarProvaRolagem\(\)/, 'o despacho chama a sonda da rolagem');
  assert.match(shim, /async function sondarProvaRolagem\(\)/, 'a sonda da rolagem está definida');
  for (const posicao of POSICOES_ROLAGEM) {
    assert.match(shim, new RegExp(`\\['${posicao.nome}', ${posicao.alvo === null ? -1 : posicao.alvo}\\]`),
      `a sonda usa a posição ${posicao.nome}`);
  }
});

test('recorte visível: só as linhas que cruzam a caixa do listbox entram em cada posição', () => {
  const caixa = [773, 133, 314, 321];
  assert.equal(rectCruza([777, 137, 304, 48], caixa), true, 'linha no topo da lista está visível');
  assert.equal(rectCruza([777, 1009, 304, 48], caixa), false, 'linha abaixo da dobra não está visível');
  assert.equal(rectCruza([777, -100, 304, 48], caixa), false, 'linha acima da vista não está visível');
  const despejo = [
    {caminho: 'body', attrs: {}, rect: [0, 0, 1100, 668]},
    {caminho: 'body>div:nth-of-type(1)', attrs: {role: 'listbox'}, rect: caixa},
    {caminho: 'body>div:nth-of-type(1)>div:nth-of-type(1)', attrs: {role: 'option'}, rect: [777, 137, 304, 48]},
    {caminho: 'body>div:nth-of-type(1)>div:nth-of-type(2)', attrs: {role: 'option'}, rect: [777, 1201, 304, 64]},
  ];
  assert.deepEqual(caixaDoListbox(despejo), caixa);
  const opcoesVisiveis = linhasNaCaixa(despejo, caixa)
    .filter((linha) => linha.attrs?.role === 'option')
    .map((linha) => linha.caminho);
  assert.deepEqual(opcoesVisiveis, ['body>div:nth-of-type(1)>div:nth-of-type(1)']);
});
