// @ts-check
/* O que vai ao tutor junto da fala do aluno: a peça do "Perguntar aqui"
   (`piece-ask-host.cjs`), o contexto de estudo e a captura (`studycontext.cjs`). */
import test from 'node:test';
import assert from 'node:assert/strict';
import * as P from './apoio-tutor-ferramentas.mjs';

const {desk} = await P.abrirApp();
test.after(P.encerrar);
const PECA = {pecaId: 'act-1', rotulo: 'Roteiro · linha 2 · passo 3 de 9', linhas: [['Linha', '2: x = 1'], ['Estado', 'x vale 1']], passo: 3, ramo: false};

test('"Perguntar aqui" leva a peça, o passo e as linhas que o aluno viu', async () => {
  const texto = await P.perguntar(desk, {text: 'por que aqui?', pieceAsk: PECA});
  assert.ok(texto.startsWith('por que aqui?\n\n[Peça na Mesa: act-1 · passo 3]\nLinha: 2: x = 1\nEstado: x vale 1'), texto);
});

test('sem chip não vai bloco, e chip fora do formato é recusado sem enviar', async () => {
  assert.doesNotMatch(await P.perguntar(desk, {text: 'oi'}), /Peça/);
  const antes = P.envios().length;
  for (const torto of [{...PECA, passo: 0}, {...PECA, pecaId: 'a\nb'}, {...PECA, linhas: []}, {...PECA, linhas: [['Linha', 'x'.repeat(601)]]}]) {
    await assert.rejects(desk.prompt({text: 'oi', attemptId: 'torto', pieceAsk: torto}), /Pergunta da peça inválida/);
  }
  assert.equal(P.envios().length, antes);
  assert.match(await P.perguntar(desk, {text: 'e agora?', pieceAsk: PECA}), /passo 3/, 'a recusa não trava o próximo envio');
});
