// @ts-check
/* Acertos de alinhamento que têm lógica: a aba que não cabe some por inteiro, e os
   sinais do Sobre viram ícones do app. O resto se confere nas capturas. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {markCut} from '../casca-real/src/tabs-model.mjs';

/** @param {string[]} iniciais */
function classes(iniciais = []) {
  const tem = new Set(iniciais);
  return {tem, contains: (/** @type {string} */ c) => tem.has(c), toggle: (/** @type {string} */ c, /** @type {boolean} */ v) => { if (v) tem.add(c); else tem.delete(c); return v; }};
}
/** @param {number} rolagem @param {[number, number, string?][]} abas */
function tira(rolagem, abas) {
  const filhos = abas.map(([de, ate, on]) => ({classList: classes(on ? ['on'] : []), getBoundingClientRect: () => ({left: de - rolagem, right: ate - rolagem})}));
  const lista = {scrollLeft: rolagem, clientWidth: 200, scrollWidth: abas.at(-1)?.[1] ?? 0, classList: classes(), children: filhos, getBoundingClientRect: () => ({left: 0, right: 200})};
  markCut(/** @type {any} */ (lista));
  return {lista, cortadas: filhos.map((f) => f.classList.tem.has('cut'))};
}

test('sem rolagem, nenhuma aba some', () => {
  assert.deepEqual(tira(0, [[0, 90], [90, 180, 'on']]).cortadas, [false, false]);
});
test('a aba cortada na borda some por inteiro, e a borda guarda o sinal', () => {
  const {lista, cortadas} = tira(60, [[0, 90], [90, 180], [180, 238, 'on'], [238, 330]]);
  assert.deepEqual(cortadas, [true, false, false, true]);
  assert.ok(lista.classList.tem.has('cut-start') && lista.classList.tem.has('cut-end'));
});
test('a aba que cai embaixo do sinal também some', () => {
  assert.deepEqual(tira(10, [[0, 8], [15, 100], [100, 210, 'on']]).cortadas, [true, true, false]);
});
test('a aberta nunca some, mesmo larga demais', () => {
  assert.deepEqual(tira(30, [[0, 260, 'on'], [260, 300]]).cortadas, [false, true]);
});
