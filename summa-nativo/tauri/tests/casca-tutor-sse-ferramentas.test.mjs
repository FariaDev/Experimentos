// @ts-check
/* Regressão da identidade das ferramentas do SSE: ids não-string nunca viram
   "[object Object]"; o nome vem de `input.started` ou da parte `tool` da
   1.5.3 (`opencode-events.cjs:271`) para o `tool.called` sem nome casar o
   hash da chamada MCP (`opencode-activity-calls.cjs:39-68`). */
import test from 'node:test';
import assert from 'node:assert/strict';

import {observarFerramentaTutorSse} from '../casca-real/tutor-sse-ferramentas.mjs';

function observadorDeProva() {
  /** @type {Map<string, string>} */
  const nomes = new Map();
  /** @type {Array<{nome: string, entrada: Record<string, unknown>, id: string}>} */
  const chamadas = [];
  return {
    nomes,
    chamadas,
    observar: (/** @type {unknown} */ quadro) => observarFerramentaTutorSse(
      quadro,
      nomes,
      (nome, entrada, id) => chamadas.push({nome, entrada, id}),
    ),
  };
}

test('id não-string de input.started/tool.called é ignorado, nunca stringificado', () => {
  const prova = observadorDeProva();
  const idObjeto = {id: 'call_objeto'};
  prova.observar({type: 'session.tool.input.started', data: {id: idObjeto, name: 'mesa_criar_peca'}});
  prova.observar({type: 'session.tool.called', data: {id: idObjeto, input: {titulo: 'x'}}});
  prova.observar({type: 'session.tool.input.started', data: {id: 0, callID: 'call_nao_vale', name: 'mesa_criar_peca'}});
  assert.equal(prova.nomes.size, 0, 'nenhuma chave "[object Object]" entra no mapa');
  assert.deepEqual(prova.chamadas, [], 'a chamada sem id textual não é observada');
});

test('input.started + tool.called recompõem o nome e consomem a entrada', () => {
  const prova = observadorDeProva();
  prova.observar({type: 'session.tool.input.started', data: {id: 'call_1', name: 'mesa_criar_peca'}});
  assert.equal(prova.nomes.get('call_1'), 'mesa_criar_peca');
  prova.observar({type: 'session.tool.called', data: {id: 'call_1', input: {titulo: 'Busca'}}});
  assert.deepEqual(prova.chamadas, [{nome: 'mesa_criar_peca', entrada: {titulo: 'Busca'}, id: 'call_1'}]);
  assert.equal(prova.nomes.has('call_1'), false, 'o par consumido sai da memória');
});

test('message.part.updated/delta de type tool alimentam a mesma memória da 1.5.3', () => {
  const prova = observadorDeProva();
  prova.observar({type: 'message.part.updated', data: {part: {type: 'tool', id: 'call_2', tool: 'mesa_criar_atividade'}}});
  prova.observar({type: 'session.tool.called', data: {id: 'call_2', input: {title: 'Contador'}}});
  prova.observar({type: 'message.part.delta', data: {type: 'tool', callID: 'call_3', tool: 'mesa_criar_peca'}});
  prova.observar({type: 'session.tool.called', data: {id: 'call_3', input: {titulo: 'Busca'}}});
  prova.observar({type: 'message.part.updated', data: {part: {type: 'text', id: 'call_fora', tool: 'mesa_criar_peca'}}});
  assert.deepEqual(prova.chamadas, [
    {nome: 'mesa_criar_atividade', entrada: {title: 'Contador'}, id: 'call_2'},
    {nome: 'mesa_criar_peca', entrada: {titulo: 'Busca'}, id: 'call_3'},
  ]);
  assert.equal(prova.nomes.has('call_fora'), false, 'parte de texto não entra no mapa de ferramentas');
});
