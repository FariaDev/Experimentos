// @ts-check
/* As animações de polimento: tocam uma vez, na hora do fato, e nunca de novo. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {instalarDeskFake, instalarDomRenderer, registrarGanchoNodeModules} from './ajuda-renderer-prova-dom.mjs';

registrarGanchoNodeModules();
const doc = instalarDomRenderer();
instalarDeskFake({});
const {cardElement} = await import('../casca-real/src/cards-view.mjs');
const {penCheck, CHECK_MS} = await import('../casca-real/src/hand-drawn.mjs');
const {landPhoto, LAND_MS, SERIES_MS} = await import('../casca-real/src/chat/photo-land.mjs');

const assentar = async () => { for (let i = 0; i < 10; i++) await new Promise((ok) => setImmediate(ok)); };
const correndo = (/** @type {any} */ no) => no.querySelectorAll('.pen-check').map((/** @type {any} */ v) => v.classList.contains('drawing'));
const QUIZ = {id: 'q', kind: 'quiz', question: 'Quanto dá?', options: [{label: '2'}, {label: '3'}]};
const respondido = (/** @type {number} */ marcada) => ({...QUIZ, answered: true, correct: marcada === 1, correctIndices: [1], answer: {selected: [marcada]}});
const api = {answer: async (/** @type {string} */ _id, /** @type {any} */ {selected}) => respondido(selected[0]), draft() {}, dismiss() {}, conclude: async () => ({...respondido(1), sendState: 'sent'})};
const clicar = async (/** @type {any} */ no) => { no.dispatchEvent({type: 'click'}); await assentar(); };

test('o visto se desenha para quem acabou de acertar, e o acerto que volta na conversa já vem pronto', async () => {
  const cartao = /** @type {any} */ (cardElement(QUIZ, api));
  await clicar(cartao.querySelectorAll('.quiz-option')[0]);
  assert.deepEqual(correndo(cartao), [true]);
  assert.equal(cartao.querySelector('.quiz-mark').textContent, '✓', 'o leitor de tela ainda ouve o visto');
  await new Promise((ok) => setTimeout(ok, CHECK_MS));
  await clicar(cartao.querySelector('.quiz-conclude'));
  assert.deepEqual(correndo(cartao), [false], 'concluir não repete');
  assert.deepEqual(correndo(cardElement(respondido(1), api)), [false]);
});

test('quem errou vê a certa marcada, sem festa', async () => {
  const cartao = /** @type {any} */ (cardElement(QUIZ, api));
  await clicar(cartao.querySelectorAll('.quiz-option')[1]);
  assert.deepEqual(correndo(cartao), [false]);
  assert.deepEqual(cartao.querySelectorAll('.quiz-mark').map((/** @type {any} */ m) => m.textContent), ['✓', '✗']);
});

test('redesenhada no meio, a tela segue o traço de onde estava; com movimento reduzido ele vem pronto', () => {
  const de = (/** @type {any} */ v) => parseInt(v.style.getPropertyValue?.('--from') ?? v.style['--from'], 10);
  const meio = de(penCheck({since: Date.now() - 100}));
  assert.ok(meio <= -100 && meio > -CHECK_MS, String(meio));
  doc.documentElement.dataset.motion = 'reduce';
  try { assert.equal(penCheck({since: Date.now()}).classList.contains('drawing'), false); } finally { delete doc.documentElement.dataset.motion; }
});

/** Uma bandeja com a miniatura `foto`. */
function bandeja({topo = 700, reduzido = false} = {}) {
  const voos = /** @type {any[]} */ ([]);
  const slot = {style: {}, getBoundingClientRect: () => ({left: 40, right: 94, top: topo, bottom: topo + 54, width: 54}),
    animate(/** @type {any} */ quadros, /** @type {any} */ opcoes) { voos.push({quadros, opcoes}); return {}; }};
  const imagem = {src: 'foto', closest: () => slot};
  const pagina = {documentElement: {dataset: reduzido ? {motion: 'reduce'} : {}}, defaultView: {innerWidth: 1000, innerHeight: 800}, querySelector: () => ({querySelectorAll: () => [imagem]})};
  return {voos, pousar: (/** @type {number} */ now, src = 'foto') => landPhoto({tray: '#attachments', src, now, doc: /** @type {any} */ (pagina)})};
}

test('de várias fotos seguidas do celular só a primeira pousa', () => {
  const {voos, pousar} = bandeja();
  const deUmaVez = [0, 4000, 9000, 9000 + SERIES_MS].map((agora) => pousar(1e6 + agora));
  assert.deepEqual([deUmaVez, voos.length], [[true, true, true, true], 1]);
  assert.ok(LAND_MS <= 300 && voos[0].opcoes.duration === LAND_MS);
  pousar(1e6 + 9001 + 2 * SERIES_MS);
  assert.equal(voos.length, 2, 'outra sequência, outro pouso');
});

test('foto fora da vista pede o aviso escrito; com movimento reduzido só aparece', () => {
  assert.equal(bandeja({topo: 900}).pousar(2e6), false);
  assert.equal(bandeja().pousar(3e6, 'outra'), false);
  const parada = bandeja({reduzido: true});
  assert.deepEqual([parada.pousar(4e6), parada.voos.length], [true, 0]);
});
