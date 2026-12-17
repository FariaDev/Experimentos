// @ts-check
/* Conversão rect do DOM → ponto de tela do test:janela (janela-gestos-rects):
   clica no centro do rect em CSS px usando a origem e a escala reais da
   janela; rect ausente/vazio falha com seletor e valor recebido. */
import test from 'node:test';
import assert from 'node:assert/strict';

import {centroDoRectNaTela, quadroDaJanela} from '../testes-janela/rect-tela.mjs';

test('janela 1x: centro do rect soma origem, deslocamento da barra e centro CSS', () => {
  const janela = {x: 69, y: 49, w: 1191, h: 763};
  const viewport = {innerW: 1191, innerH: 731};
  const quadro = quadroDaJanela(janela, viewport);
  assert.deepEqual(quadro, {origemX: 69, origemY: 81, escala: 1});
  assert.deepEqual(centroDoRectNaTela({x: 100, y: 50, w: 40, h: 20}, quadro, '#alvo'),
    {x: 189, y: 141});
});

test('janela 2x: centro CSS multiplica pela escala real e a barra fica em pontos de tela', () => {
  const janela = {x: 100, y: 50, w: 2000, h: 700};
  const viewport = {innerW: 1000, innerH: 334};
  const quadro = quadroDaJanela(janela, viewport);
  assert.deepEqual(quadro, {origemX: 100, origemY: 82, escala: 2});
  assert.deepEqual(centroDoRectNaTela({x: 10, y: 20, w: 40, h: 20}, quadro, '#alvo'),
    {x: 160, y: 142});
});

test('origem deslocada (inclusive negativa) entra direto no ponto de tela', () => {
  const ponto = centroDoRectNaTela({x: 0, y: 0, w: 100, h: 40},
    {origemX: -420, origemY: 29, escala: 1}, '#alvo');
  assert.deepEqual(ponto, {x: -370, y: 49});
});

test('rect ausente ou vazio falha com seletor e rect recebido, sem ponto de tela', () => {
  const quadro = {origemX: 10, origemY: 20, escala: 1};
  const casos = [{x: 5, y: 6, w: 0, h: 30}, {x: 5, y: 6, w: 40, h: 0}, null];
  for (const rect of casos) {
    assert.throws(() => centroDoRectNaTela(rect, quadro, '#setup-next'), (erro) => {
      assert.ok(erro instanceof Error);
      assert.match(erro.message, /#setup-next/);
      assert.ok(erro.message.includes(JSON.stringify(rect)),
        `mensagem ${JSON.stringify(erro.message)} deveria citar rect recebido ${JSON.stringify(rect)}`);
      return true;
    });
  }
});

test('janela sem largura ou viewport nulo falham com o valor recebido', () => {
  assert.throws(() => quadroDaJanela({x: 0, y: 0, w: 0, h: 100}, {innerW: 100, innerH: 100}),
    /recebida \{"x":0,"y":0,"w":0,"h":100\}/);
  assert.throws(() => quadroDaJanela({x: 0, y: 0, w: 100, h: 100}, null),
    /recebido null/);
});
