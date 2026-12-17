// @ts-check
import assert from 'node:assert/strict';
import test from 'node:test';

import {motivoPuloNoCi} from '../testes-janela/ci.mjs';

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
