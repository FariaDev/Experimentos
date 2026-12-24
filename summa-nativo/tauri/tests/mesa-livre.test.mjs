// @ts-check
/* A conversa Livre que vira matéria, no caminho inteiro do porte. */
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {LIVRE, criarMesaSimulada, criarTela, desenhoDoB64} from './apoio-mesa-simulada.mjs';

async function naLivre() {
  const mesa = criarMesaSimulada();
  /** @type {any} */ const m = {mesa, pasta: '/iso/novas'};
  mesa.extras.casca_escolher = () => (m.pasta ? {caminho: m.pasta} : null);
  m.abrir = async () => {
    const janela = await mesa.abrirJanela();
    m.desk = () => janela.g.desk;
    m.tela = criarTela(mesa, janela);
    m.janela = janela;
    await mesa.esperar(m.tela.abrir());
  };
  m.salvar = (/** @type {string} */ draft) => mesa.esperar(m.desk().save({draft, theme: 'light', study: {}, pdfs: []}));
  m.promover = () => mesa.esperar(m.tela.trocarPor(async () => (await m.desk().freePromote({name: 'Óptica'})).data));
  await m.abrir();
  await mesa.esperar(m.tela.trocarCurso(LIVRE));
  return m;
}

test('cancelar a pasta da matéria nova não renomeia a conversa', async () => {
  const m = await naLivre();
  await m.mesa.esperar(m.desk().freeRename('Meu nome'));
  m.pasta = '';
  await m.mesa.esperar(m.desk().freePromote({name: 'Óptica'}));
  const {workspaces} = JSON.parse(m.mesa.disco.estadoJson).free;
  assert.deepEqual(Object.values(workspaces).map((/** @type {any} */ w) => w.title), ['Meu nome']);
});
