// @ts-check
import assert from 'node:assert/strict';
import test from 'node:test';

import {ativarAppNoInicio, motivoPuloNoCi} from '../testes-janela/ci.mjs';

test('motivoPuloNoCi: local nunca pula; CI pula só caso marcado com Acessibilidade', () => {
  const comAcesso = {exigeAcessibilidade: 'usa gestos.swift (CGEvent) e exige permissão de Acessibilidade do macOS'};
  const semAcesso = {};
  assert.equal(motivoPuloNoCi(comAcesso, false), null);
  assert.equal(motivoPuloNoCi(semAcesso, true), null);
  assert.equal(motivoPuloNoCi({exigeAcessibilidade: '  '}, true), null);
  const motivo = motivoPuloNoCi(comAcesso, true);
  assert.match(motivo ?? '', /SUMMA_TESTE_CI=1/);
  assert.match(motivo ?? '', /Acessibilidade/);
});

test('ativarAppNoInicio: local não chama o ativador; CI repete até "ativado"', async () => {
  const chamadas = [];
  const dormidas = [];
  const rodarLocal = async (pid) => { chamadas.push(pid); return {stdout: 'ativado dev.faria pid=1'}; };
  assert.equal(await ativarAppNoInicio(1, {ci: false, rodar: rodarLocal, dormir: async (ms) => dormidas.push(ms)}), false);
  assert.deepEqual(chamadas, []);
  assert.deepEqual(dormidas, []);

  const saidas = [{stdout: ''}, {stdout: 'ativado dev.faria pid=42\n'}];
  const ci = await ativarAppNoInicio(42, {
    ci: true,
    rodar: async (pid) => { chamadas.push(pid); return saidas.shift() ?? {stdout: ''}; },
    dormir: async (ms) => dormidas.push(ms),
    tentativas: 3,
    esperaMs: 7,
  });
  assert.equal(ci, true);
  assert.deepEqual(chamadas, [42, 42]);
  assert.deepEqual(dormidas, [7]);

  const falhas = [];
  const semAtivar = await ativarAppNoInicio(7, {
    ci: true,
    rodar: async () => { falhas.push(1); throw new Error('não registrado'); },
    dormir: async () => {},
    tentativas: 2,
    esperaMs: 1,
  });
  assert.equal(semAtivar, false);
  assert.equal(falhas.length, 2);
});
