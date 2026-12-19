// @ts-check
/* Altura de linha (varredura de paridade, fatia altura-linha): sem
   `line-height` declarado, o `normal` mede menos no WebKit que no
   Chromium da fiel — 12px: 16×15, 11px: ~14,6×~14, 14px: ~18,5×~18,
   15px: 20×19 (despejos estruturais travados da galeria) — e cada
   linha 1px mais baixa empilha dy/dh nas telas Próximos (mesa/curso),
   Leitor (estante) e Estatísticas. Os overrides fixam os valores
   medidos na fiel, escopados às classes de cada componente, só no
   shim; o CSS vendorizado da fiel fica intocado. Sem a correção
   este teste falha. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

import {CSS_LINE_HEIGHT_NORMAL} from '../casca-real/line-height-normal-gerado.mjs';

const shim = readFileSync(new URL('../casca-real/shim-boot.mjs', import.meta.url), 'utf8');
const casca = readFileSync(new URL('../casca.html', import.meta.url), 'utf8');
const cssReview = readFileSync(new URL('../casca-real/src/review-notebook.css', import.meta.url), 'utf8');
const cssEstante = readFileSync(new URL('../casca-real/src/livros-estante.css', import.meta.url), 'utf8');
const statsJs = readFileSync(new URL('../casca-real/src/study/study-stats.mjs', import.meta.url), 'utf8');

const REGRA_PROXIMOS = '.review-group-title{line-height:16px}.review-row-meta{line-height:16px}';
const REGRA_LEITOR = '.livros-card h2{line-height:18.5px}.livros-meta{line-height:16px}.livros-achados{line-height:14.6px}.livros-card-rodape{line-height:16px}.livros-arxiv label{line-height:16px}';
const REGRA_ESTATISTICAS = '.study-stats-dialog .study-stats-dot{border-radius:2px}';
const REGRAS_ESTATISTICAS_GERADOR = [
  '.study-stats-head h2{line-height:19.5px}',
  '.study-stats-support{line-height:16px}',
  '.study-stats-timer p{line-height:16px}',
  '.study-stats-courses th:first-child{line-height:16px}',
  '.study-stats-courses td:first-child{line-height:16px}',
  '.study-stats-usage summary{line-height:16px}',
  '.study-stats-usage p{line-height:16px}',
];

test('override de Próximos existe no shim com escopo exato e é chamado no boot', () => {
  assert.ok(shim.includes("document.getElementById('shim-proximos-line-height')"), 'guarda de idempotência presente');
  assert.ok(shim.includes(REGRA_PROXIMOS), 'regra dos títulos e do vencimento com line-height:16px presente');
  assert.ok(shim.includes('function aplicarEstiloProximosLineHeight()'), 'função do override definida');
  assert.ok(shim.includes('aplicarEstiloProximosLineHeight();'), 'override chamado no boot');
});

test('override do Leitor existe no shim com escopo exato e é chamado no boot', () => {
  assert.ok(shim.includes("document.getElementById('shim-leitor-line-height')"), 'guarda de idempotência presente');
  assert.ok(shim.includes(REGRA_LEITOR), 'regra h2/meta/achados/rodapé/rótulo arXiv com os valores medidos presente');
  assert.ok(shim.includes('function aplicarEstiloLeitorLineHeight()'), 'função do override definida');
  assert.ok(shim.includes('aplicarEstiloLeitorLineHeight();'), 'override chamado no boot');
});

test('Estatísticas: line-height agora vem do gerador (study-stats*.mjs) e o override guarda só o raio do marcador', () => {
  assert.ok(shim.includes("document.getElementById('shim-estatisticas-line-height')"), 'guarda de idempotência presente');
  assert.ok(shim.includes(REGRA_ESTATISTICAS), 'regra do raio do marcador com o valor medido presente');
  assert.ok(shim.includes('function aplicarEstiloEstatisticasLineHeight()'), 'função do override definida');
  assert.ok(shim.includes('aplicarEstiloEstatisticasLineHeight();'), 'override chamado no boot');
  assert.ok(!shim.includes('.study-stats-head h2{line-height:20px}'), 'override manual de line-height das Estatísticas removido do shim');
  for (const regra of REGRAS_ESTATISTICAS_GERADOR) {
    assert.ok(CSS_LINE_HEIGHT_NORMAL.includes(regra), `gerador cobre Estatísticas com ${regra}`);
  }
});

test('casca.html regenerado carrega os três overrides de altura de linha', () => {
  for (const [marcador, regra] of [
    ['shim-proximos-line-height', REGRA_PROXIMOS],
    ['shim-leitor-line-height', REGRA_LEITOR],
    ['shim-estatisticas-line-height', REGRA_ESTATISTICAS],
  ]) {
    assert.ok(casca.includes(marcador), `o bloco embutido da casca.html tem ${marcador}`);
    assert.ok(casca.includes(regra), `a regra de ${marcador} está no bloco gerado`);
  }
});

test('CSS vendorizado da fiel segue sem line-height nas regras medidas', () => {
  assert.ok(!/\.review-group-title\{[^}]*line-height/.test(cssReview), 'review-notebook.css sem line-height no título do grupo');
  assert.ok(!/\.review-row-meta\{[^}]*line-height/.test(cssReview), 'review-notebook.css sem line-height no vencimento');
  assert.ok(!/\.livros-card h2\{[^}]*line-height/.test(cssEstante), 'livros-estante.css sem line-height no h2 do cartão');
  assert.ok(!/\.livros-meta,/.test(cssEstante) || !/\.livros-meta[^{]*\{[^}]*line-height/.test(cssEstante), 'livros-estante.css sem line-height na meta');
  assert.ok(!/\.livros-achados\{[^}]*line-height/.test(cssEstante), 'livros-estante.css sem line-height nos achados');
  assert.ok(!/\.livros-card-rodape\{[^}]*line-height/.test(cssEstante), 'livros-estante.css sem line-height no rodapé do cartão');
  assert.ok(!/\.livros-arxiv label\{[^}]*line-height/.test(cssEstante), 'livros-estante.css sem line-height no rótulo do arXiv');
  assert.ok(!/\.study-stats-head h2\{[^}]*line-height/.test(statsJs), 'study-stats.mjs sem line-height no h2 do diálogo');
  assert.ok(!/\.study-stats-support\{[^}]*line-height/.test(statsJs), 'study-stats.mjs sem line-height no apoio');
  assert.ok(!/\.study-stats-courses th\{[^}]*line-height/.test(statsJs), 'study-stats.mjs sem line-height no cabeçalho da tabela');
  assert.ok(!/\.study-stats-usage summary\{[^}]*line-height/.test(statsJs), 'study-stats.mjs sem line-height no uso do tutor');
});
