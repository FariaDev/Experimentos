// @ts-check
/* Regressões de salvar e reabrir achadas pelo modelo `tear-reabrir.tear.ts`, cada
   uma no menor caso. Diferenças para a 1.5.3, que não tinha nenhuma delas. */
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {criarMesaSimulada, criarTela} from './apoio-mesa-simulada.mjs';

async function abrir(mesa = criarMesaSimulada()) {
  for (const velha of [...mesa.janelas]) velha.matar();
  const janela = await mesa.abrirJanela();
  const tela = criarTela(mesa, janela);
  await mesa.esperar(tela.abrir());
  const {desk} = janela.g;
  return {mesa, tela, S: tela.S, desk, reabrir: () => abrir(mesa)};
}

test('cada conversa da matéria guarda o seu rascunho e o seu exercício', async () => {
  const {mesa, tela, S, desk, reabrir} = await abrir();
  const primeira = S.conversa;
  await mesa.esperar(desk.save({draft: 'texto pela metade', study: {title: 'Questão 3', xopp: ''}, pdfs: []}));
  await mesa.esperar(tela.nova());
  assert.equal(S.rascunho, '', 'a nova começa vazia');
  assert.equal((await reabrir()).S.rascunho, '', 'e continua vazia ao reabrir');
  const outra = await reabrir();
  const dados = await mesa.esperar(outra.desk.openSession(primeira));
  assert.equal(dados.state.draft, 'texto pela metade');
  assert.equal(dados.state.study.title, 'Questão 3');
  assert.equal((await reabrir()).S.rascunho, 'texto pela metade');
});
