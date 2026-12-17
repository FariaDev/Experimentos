// @ts-check
import assert from 'node:assert/strict';
import test from 'node:test';

import {instalarQuadroCi} from '../src/quadro-ci.mjs';

test('instalarQuadroCi: sem requestAnimationFrame devolve false sem mexer no alvo', () => {
  const alvo = {};
  assert.equal(instalarQuadroCi(alvo), false);
  assert.equal(alvo.requestAnimationFrame, undefined);
});

test('instalarQuadroCi: usa o rAF nativo quando o quadro chega', async () => {
  const nativos = [];
  let cancelados = 0;
  let recebido = null;
  const alvo = {
    performance: {now: () => 123},
    requestAnimationFrame(cb) { nativos.push(cb); return 7; },
    cancelAnimationFrame(id) { cancelados += id; },
  };
  assert.equal(instalarQuadroCi(alvo, {atrasoMs: 1000}), true);
  alvo.requestAnimationFrame((ts) => { recebido = ts; });
  assert.equal(nativos.length, 1);
  nativos[0](77.5);
  assert.equal(recebido, 77.5);
  await new Promise((resolve) => setTimeout(resolve, 20));
  assert.equal(recebido, 77.5);
  assert.equal(cancelados, 0);
});

test('instalarQuadroCi: cai para timer quando o rAF nativo não chega (runner do CI)', async () => {
  const alvo = {
    performance: {now: () => 456},
    requestAnimationFrame() { return 99; },
    cancelAnimationFrame() {},
  };
  assert.equal(instalarQuadroCi(alvo, {atrasoMs: 5}), true);
  const tempos = [];
  await new Promise((resolve) => {
    alvo.requestAnimationFrame(() => {
      alvo.requestAnimationFrame((ts) => {
        tempos.push(ts);
        resolve(undefined);
      });
    });
  });
  assert.deepEqual(tempos, [456]);
});

test('instalarQuadroCi: cancelAnimationFrame cancela timer e callback nativo atrasado', async () => {
  let callbackNativo = null;
  let canceladoNativo = 0;
  const alvo = {
    performance: {now: () => 1},
    requestAnimationFrame(cb) { callbackNativo = cb; return 11; },
    cancelAnimationFrame(id) { canceladoNativo = id; },
  };
  assert.equal(instalarQuadroCi(alvo, {atrasoMs: 10}), true);
  let chamou = false;
  const id = alvo.requestAnimationFrame(() => { chamou = true; });
  alvo.cancelAnimationFrame(id);
  assert.equal(canceladoNativo, 11);
  callbackNativo(2);
  await new Promise((resolve) => setTimeout(resolve, 25));
  assert.equal(chamou, false);
});
