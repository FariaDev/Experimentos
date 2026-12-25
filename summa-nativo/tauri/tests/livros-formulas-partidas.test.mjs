// @ts-check
// Fórmula em destaque que o PDF entrega em pedaços vira um bloco e um trecho só;
// sem pedir, o índice sai com a numeração de sempre (os livros já na estante
// guardam marcas, tentativas e conversas pelo número do trecho).
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {extrairLinhas} from '../casca-real/src/livros/indice-linhas.mjs';
import {agruparParagrafos} from '../casca-real/src/livros/indice-paragrafos.mjs';
import {atribuirPassos} from '../casca-real/src/livros/indice-passos.mjs';
import {montarIndice} from '../casca-real/src/livros/indice-livro.mjs';
import {pareceFormula} from '../casca-real/src/livros/leitura-texto.mjs';

const viewport = {height: 800, width: 480, scale: 1, convertToViewportPoint: (/** @type {number} */ x, /** @type {number} */ y) => [x, 800 - y]};
/** Trecho do pdf.js: texto, x, distância da base ao topo da página, corpo. */
const t = (/** @type {string} */ str, /** @type {number} */ x, /** @type {number} */ base, corpo = 11, larg = corpo * 0.45) =>
  ({str, width: [...str].length * larg, fontName: 'f', transform: [corpo, 0, 0, corpo, x, 800 - base]});
/** @param {any[]} items */
const blocosDe = (items, formulas = true) => atribuirPassos(
  /** @type {any} */ (agruparParagrafos(extrairLinhas({items, styles: {}}, /** @type {any} */ (viewport)).linhas, {formulas})), 1);

const prosa = (/** @type {number} */ base, texto = 'Quando o número de retângulos cresce, a soma se aproxima da área', x = 60) => t(texto, x, base);
/** S_n = Σ_{i=1}^n f(x_i)(b−a)/n, com a soma na base dada e nas medidas do Typst. */
const riemann = (/** @type {number} */ base, x = 192) => [
  t('n', x + 32, base - 13, 8),
  t('b − a', x + 71, base - 8), t('n', x + 80, base + 7),
  t('S', x, base), t('n', x + 6, base + 2, 8), t('=', x + 14, base), t('∑', x + 28, base), t('f(x', x + 44, base), t('i', x + 60, base + 2, 8), t(')', x + 64, base),
  t('i=1', x + 28, base + 13, 8),
];
/** @param {any} fora @param {number[]} dentro */
const cobre = ([x, y, w, h], [a, b, c, d]) => a >= x - .01 && b >= y - .01 && a + c <= x + w + .01 && b + d <= y + h + .01;

test('a soma de Riemann com fração é um bloco e um trecho só, com a caixa de todos os pedaços', () => {
  const itens = [prosa(150), ...riemann(200), prosa(250)];
  assert.ok(blocosDe(itens, false).length > 4, 'o defeito: sem reunir, a fórmula vira vários trechos');
  const blocos = blocosDe(itens);
  assert.deepEqual(blocos.map((b) => b.passo), [1, 2, 3]);
  const formula = /** @type {any} */ (blocos[1]);
  assert.equal(formula.tipo, 'texto');
  assert.equal(formula.formula, true);
  assert.equal(formula.incerta, true);
  assert.match(formula.texto, /^S_n = ∑/, 'começa pela igualdade, não pelo limite de cima');
  assert.ok(pareceFormula(formula.texto), 'no modo texto sai como recorte');
  const pedacos = extrairLinhas({items: riemann(200), styles: {}}, /** @type {any} */ (viewport)).linhas;
  for (const pedaco of pedacos) assert.ok(cobre(formula.caixa, pedaco.caixa), `a caixa cobre "${pedaco.texto}"`);
});

test('integral como limite: tudo na mesma fórmula', () => {
  const x = 160, base = 200;
  const blocos = blocosDe([prosa(150),
    t('b', x + 11, base - 13, 8), t('∫', x, base), t('f(x) dx = lim', x + 16, base), t('∑', x + 96, base), t('f(x', x + 108, base), t('i', x + 124, base + 2, 8), t(')', x + 128, base),
    t('a', x + 6, base + 13, 8), t('n→∞', x + 67, base + 9, 8), t('i=1', x + 92, base + 13, 8), t('n', x + 96, base - 13, 8),
    t('b − a', x + 135, base - 8), t('n', x + 144, base + 7), prosa(250)]);
  assert.equal(blocos.length, 3);
  assert.match(blocos[1].texto, /^∫ f\(x\) dx = lim/);
});

test('duas fórmulas com um parágrafo no meio continuam separadas', () => {
  const blocos = blocosDe([prosa(150), ...riemann(200), prosa(235, 'Um parágrafo curto separa.'), ...riemann(270), prosa(310)]);
  assert.deepEqual(blocos.map((b) => Boolean(/** @type {any} */ (b).formula)), [false, true, false, true, false]);
});

test('duas fórmulas simples, uma embaixo da outra e com espaço, não se juntam', () => {
  const blocos = blocosDe([prosa(150), t('x = 1', 227, 180), t('y = 2', 227, 201), prosa(230)]);
  assert.deepEqual(blocos.map((b) => b.texto).slice(1, 3), ['x = 1', 'y = 2']);
});

test('nota de rodapé, legenda e número de página ficam de fora', () => {
  const blocos = blocosDe([prosa(150), ...riemann(200), t('Figura 1: Área sob a curva.', 190, 232), prosa(260),
    ...riemann(660), t('1 Ver a página 3 do livro.', 69, 690, 8), t('12', 238, 710)]);
  assert.equal(blocos.filter((b) => /** @type {any} */ (b).formula).length, 2);
  for (const solto of ['Figura 1: Área sob a curva.', '1 Ver a página 3 do livro.', '12']) {
    assert.ok(blocos.some((b) => b.texto === solto), `"${solto}" continua um bloco próprio`);
  }
});

test('conta no meio do parágrafo, lista e tabela saem como antes', () => {
  const casos = [
    [prosa(150), prosa(164, 'e a soma de todos os termos da lista ∑ i também'), t('n', 246, 152, 8), t('i=1', 242, 176, 8), prosa(179, 'segue no texto')],
    [prosa(150, 'o valor procurado para a soma das partes do intervalo é'), t('x = 2 + 3.', 60, 164), prosa(200)],
    [t('a) x = 4', 60, 150), t('b) x = 9', 60, 166), t('1. x + 1 = 2', 60, 200), t('2. y + 1 = 3', 60, 214)],
    [t('x', 65, 150), t('1', 105, 150), t('2', 145, 150), t('f(x)', 65, 167), t('4', 105, 167), t('5', 145, 167)],
  ];
  for (const itens of casos) assert.deepEqual(blocosDe(itens), blocosDe(itens, false));
});

test('o número da equação, na margem, entra na fórmula dele', () => {
  const blocos = blocosDe([prosa(150), ...riemann(200), t('(3.2)', 400, 200), prosa(250)]);
  assert.equal(blocos.length, 3);
  assert.match(blocos[1].texto, /\(3\.2\)$/);
});

test('em duas colunas, fórmulas na mesma altura não atravessam o corredor', () => {
  const coluna = (/** @type {number} */ x) => [120, 134, 148, 240, 254].map((base) => prosa(base, 'texto corrido desta coluna do artigo', x));
  const blocos = blocosDe([...coluna(40), ...coluna(260), ...riemann(200, 142), t('x = y + 1', 262, 200)]);
  const formulas = blocos.filter((b) => /** @type {any} */ (b).formula);
  assert.equal(formulas.length, 1);
  assert.ok(formulas[0].caixa[0] + formulas[0].caixa[2] < 250);
});

/** Documento de uma página: a fórmula e o traço da fração desenhado. */
function documento() {
  const items = [prosa(150), ...riemann(200), prosa(250), t('Fim.', 60, 300)];
  const page = {getViewport: () => viewport, getTextContent: async () => ({items, styles: {}}), cleanup() {}};
  const doc = {numPages: 1, getPage: async () => page, getOutline: async () => null};
  const width = 360, height = 600, data = new Uint8ClampedArray(width * height * 4).fill(255);
  const y = Math.round(195 * .75);
  for (let x = Math.round(262 * .75); x < Math.round(288 * .75); x++) data.fill(0, (y * width + x) * 4, (y * width + x) * 4 + 3);
  for (let l = 400; l < 440; l++) for (let x = 100; x < 160; x++) data.fill(0, (l * width + x) * 4, (l * width + x) * 4 + 3);
  return {doc: /** @type {any} */ (doc), rasterizar: async () => ({imagem: {width, height, data}, capa: ''})};
}

test('no índice, o traço da fração não vira trecho; a figura de verdade fica', async () => {
  const {doc, rasterizar} = documento();
  const {indice} = await montarIndice(doc, {rasterizar, formulas: true});
  assert.equal(indice.blocos.filter((b) => /** @type {any} */ (b).formula).length, 1);
  assert.equal(indice.figuras, 1);
  assert.deepEqual(indice.blocos.map((b) => b.passo), [1, 2, 3, 4, 5]);
  assert.equal(/** @type {any} */ (indice).formulas, true, 'o índice lembra como foi numerado');
});

test('sem pedir, a numeração é a dos livros que já estão na estante', async () => {
  const {doc, rasterizar} = documento();
  const {indice} = await montarIndice(doc, {rasterizar});
  assert.equal('formulas' in indice, false);
  assert.ok(indice.blocos.every((b) => !('formula' in b)));
  assert.ok(indice.blocos.some((b) => b.tipo === 'nota' && b.texto === 'n'));
});
