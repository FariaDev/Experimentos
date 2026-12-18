// @ts-check
/* Lacunas 3 — fusão com o legado (1.5.3 `desk/activity-store.cjs:427-446,533-568`;
   `desk/activity-host.cjs:75-85,105-136,167-181`): a loja em disco é uma só
   para a 1.5.3; o porte lê o legado `activities/<24hex>/...` via
   `lerAtividadesLegadas` e a loja viva em `activities/<hash(id:legado:…)>/`.
   A fusão tem de devolver a mesma ordem/forma do `store.list`/`read`/
   `stateGet`/`stateSave`/`publish` fiéis (createdAt desc, metadados do
   índice, hash estrito no estado, gravação do estado/revisão sem tocar no
   legado nem em `activities.json`), sem perder itens legíveis quando há
   conflito de id ou arquivo ilegível. */
import test from 'node:test';
import assert from 'node:assert/strict';

import {ajudantes, nucleos} from '../casca-real/nucleos-casca.mjs';
import {criarMetodosCartaoAtividades, normalizarSpecAtividade, sha256HexTexto} from '../casca-real/cartao-atividades-shim.mjs';
import {montarAtividadesLegadas} from '../casca-real/leitor-legado.mjs';
import {criarLojaAtividadesFake, caminhoDoc, caminhoIndice, caminhoEstado, pastaDaConversa} from './apoio-loja-atividades-fake.mjs';

const SPEC_A = {
  title: 'Contador legado', objective: 'Revisar o contador', alternativeMarkdown: 'some',
  html: '<p>legado A</p>', css: '', js: '',
};
const SPEC_B = {
  title: 'Segunda legada', objective: 'Ir do segundo ao primeiro', alternativeMarkdown: 'outra',
  html: '<p>legado B</p>', css: '', js: '',
};
const SPEC_CONFLITO_LEGADO = {
  title: 'Conflito legado', objective: 'Versão legada', alternativeMarkdown: 'legado',
  html: '<p>legado conflito</p>', css: '', js: '',
};
const SPEC_CONFLITO_LOJA = {
  title: 'Conflito loja', objective: 'Versão da loja', alternativeMarkdown: 'loja',
  html: '<p>loja conflito</p>', css: '', js: '',
};

const hashDe = (spec) => 'sha256:' + sha256HexTexto(JSON.stringify(normalizarSpecAtividade(spec)));
const REL_CONVERSA = 'conversations/claude-11111111-1111-4111-8111-111111111111.json';
const CONVERSA = `legado:${REL_CONVERSA}`;
const CONVERSA_ABS = `/pasta-antiga-da-1.5.3/${REL_CONVERSA}`;
const PASTA_LEGADA = 'b'.repeat(24);
const PASTA_CORROMPIDA = 'c'.repeat(24);

/** Loja legada sintética no layout da 1.5.3 (arquivos relativos -> texto). */
function legadoSintetico() {
  const specA = normalizarSpecAtividade(SPEC_A);
  const specB = normalizarSpecAtividade(SPEC_B);
  const specConflito = normalizarSpecAtividade(SPEC_CONFLITO_LEGADO);
  const hashA = hashDe(SPEC_A);
  const hashB = hashDe(SPEC_B);
  const hashConflito = hashDe(SPEC_CONFLITO_LEGADO);
  const itemA = {
    id: 'act-legado1', version: 1, hash: hashA, conversationId: CONVERSA_ABS,
    generation: 1, toolCallId: 'call-legado1', callRef: 'ref-legado1', kind: 'activity',
    title: SPEC_A.title, objective: SPEC_A.objective, createdAt: 200, bytes: 77, katex: false,
    heights: [[320, 400], [720, 380]],
  };
  const itemB = {
    id: 'act-legado2', version: 1, hash: hashB, conversationId: CONVERSA_ABS,
    generation: 1, toolCallId: 'call-legado2', callRef: 'ref-legado2', kind: 'activity',
    title: SPEC_B.title, objective: SPEC_B.objective, createdAt: 100, bytes: 55, katex: false,
  };
  const itemConflito = {
    id: 'act-conflito1', version: 1, hash: hashConflito, conversationId: CONVERSA_ABS,
    generation: 1, toolCallId: 'call-conflito', callRef: 'ref-conflito', kind: 'activity',
    title: SPEC_CONFLITO_LEGADO.title, objective: SPEC_CONFLITO_LEGADO.objective,
    createdAt: 150, bytes: 88, katex: false,
  };
  const itemQuebrado = {
    id: 'act-quebrado1', version: 1, hash: 'sha256:' + 'e'.repeat(64), conversationId: CONVERSA_ABS,
    generation: 1, toolCallId: 'call-quebrado', callRef: '', kind: 'activity',
    title: 'Sem doc', objective: 'Arquivo ilegível', createdAt: 50, bytes: 10, katex: false,
  };
  const mapa = new Map([
    [`activities/${PASTA_LEGADA}/index.json`, JSON.stringify({
      schema: 1, conversationId: CONVERSA_ABS, portableId: `rel:${REL_CONVERSA}`,
      items: [itemB, itemA, itemConflito, itemQuebrado],
    })],
    [`activities/${PASTA_LEGADA}/docs/act-legado1-v1.json`, JSON.stringify({schema: 1, hash: hashA, spec: specA})],
    [`activities/${PASTA_LEGADA}/docs/act-legado2-v1.json`, JSON.stringify({schema: 1, hash: hashB, spec: specB})],
    [`activities/${PASTA_LEGADA}/docs/act-conflito1-v1.json`, JSON.stringify({schema: 1, hash: hashConflito, spec: specConflito})],
    [`activities/${PASTA_LEGADA}/docs/act-quebrado1-v1.json`, '{isto não é json'],
    [`activities/${PASTA_LEGADA}/state.json`, JSON.stringify({schema: 1, items: {
      [`act-legado1@1@${hashA}`]: {state: {values: {passo: 2}, attempt: null}, updatedAt: 222},
      [`act-legado2@1@${hashB}`]: {state: {values: {passo: 7}, attempt: null}, updatedAt: 111},
    }})],
    [`activities/${PASTA_CORROMPIDA}/index.json`, '{índice ilegível'],
  ]);
  return {mapa, hashes: {a: hashA, b: hashB, conflito: hashConflito}};
}

function criarMundoLegado({idioma = 'pt-BR', loja = criarLojaAtividadesFake(), legado = legadoSintetico()} = {}) {
  const estudo = new Map();
  const documentos = new Map();
  const escritos = [];
  const invoke = async (/** @type {string} */ comando, /** @type {any} */ args = {}) => {
    if (comando === 'casca_estudo_ler') return estudo.get(args.nome) ?? null;
    if (comando === 'casca_estudo_gravar') {
      escritos.push({comando, nome: args.nome});
      estudo.set(args.nome, args.texto);
      return null;
    }
    if (comando === 'casca_atividade_doc_gravar') {
      documentos.set(`${args.id}-v${args.versao}`, args.html);
      return null;
    }
    if (comando && comando.startsWith('casca_atividade_loja_')) {
      if (comando.startsWith('casca_atividade_loja_gravar_')) escritos.push({comando, pasta: args.pasta});
      return loja.invoke(comando, args);
    }
    return null;
  };
  const cartao = criarMetodosCartaoAtividades({
    invoke, nucleos, ajudantes,
    sessaoAtual: () => ({sessionId: CONVERSA, conversationId: CONVERSA}),
    cursoAtual: () => ({id: 'curso-b1'}),
    temaAtual: () => 'light',
    idiomaAtividade: () => idioma,
    montarCorpoPeca: (/** @type {any} */ definicao) => `<div id="mesa-activity-root">${definicao.titulo}</div>`,
    cssRoteiroPeca: () => '',
    agora: () => 1000,
    lerAtividadesLegadas: async () => montarAtividadesLegadas(legado.mapa),
  });
  return {
    cartao, loja, legado, estudo, documentos, escritos, invoke,
    escopo: () => cartao.capturarEscopoAtividade(),
    reiniciar: () => criarMundoLegado({idioma, loja, legado}),
  };
}

test('legado: montarAtividadesLegadas pula arquivo ilegível sem perder os itens legíveis', () => {
  const legado = legadoSintetico();
  const antes = new Map(legado.mapa);
  const {items, states} = montarAtividadesLegadas(legado.mapa);
  assert.deepEqual(items.map((item) => item.id).sort(), ['act-conflito1', 'act-legado1', 'act-legado2'],
    'índice corrompido e doc ilegível ficam no disco, fora da lista; os demais itens seguem');
  assert.deepEqual(legado.mapa, antes, 'nenhum arquivo legado foi alterado pela leitura');
  assert.deepEqual(states[`act-legado1@1@${legado.hashes.a}`].state, {values: {passo: 2}, attempt: null});
  assert.equal(states[`act-legado1@1@${legado.hashes.a}`].updatedAt, 222);
  assert.equal(states[`act-legado1@1@${legado.hashes.a}`].values.passo, 2);
  const itemA = items.find((item) => item.id === 'act-legado1');
  assert.deepEqual(itemA.heights, [[320, 400], [720, 380]], 'heights do índice preservados');
  assert.equal(itemA.callRef, 'ref-legado1', 'callRef do índice preservado');
});

test('legado: lista fundida ordena por createdAt desc e preserva os metadados do item 1.5.3', async () => {
  const legado = legadoSintetico();
  const hashLoja = hashDe({...SPEC_CONFLITO_LOJA, title: 'Loja nova'});
  const loja = criarLojaAtividadesFake();
  loja.semear(CONVERSA, {
    items: [{
      id: 'act-novo1', version: 1, hash: hashLoja, conversationId: CONVERSA, generation: 1,
      toolCallId: 'call-novo', callRef: 'ref-novo', kind: 'activity', title: 'Loja nova',
      objective: 'Criada no porte', createdAt: 300, bytes: 44, katex: false,
    }],
    docs: true,
  });
  /* `semear` só escreve doc quando o item traz spec inline; a loja viva do
     porte guarda o spec em docs/nome. */
  loja.arquivos.set(caminhoDoc(CONVERSA, 'act-novo1', 1), JSON.stringify({
    schema: 1, hash: hashLoja, spec: normalizarSpecAtividade({...SPEC_CONFLITO_LOJA, title: 'Loja nova'}),
  }));
  const mundo = criarMundoLegado({loja, legado});
  const lista = await mundo.cartao.metodos.activityList();
  assert.deepEqual(lista.items.map((/** @type {any} */ item) => item.id),
    ['act-novo1', 'act-legado1', 'act-conflito1', 'act-legado2'],
    'store.list 1.5.3 ordena por createdAt desc mesmo fundindo loja viva + legado (activity-store.cjs:427-433)');
  const itemA = lista.items.find((/** @type {any} */ item) => item.id === 'act-legado1');
  assert.deepEqual(itemA.heights, [[320, 400], [720, 380]], 'heights preservados na lista (activity-frame.mjs:355)');
  assert.equal(itemA.callRef, 'ref-legado1', 'callRef preservado como no índice da 1.5.3');
  assert.equal(itemA.conversationId, CONVERSA, 'conversa é o token legado do porte');
  assert.equal('spec' in itemA, false, 'item de lista não carrega spec (activity-store.cjs:427-433)');
  assert.equal('courseId' in itemA, false, 'item da 1.5.3 não tem courseId');
  assert.equal(itemA.scopeRef, lista.items[0].scopeRef, 'scopeRef é do host em todos os itens');

  const escopo = await mundo.escopo();
  const lida = await mundo.cartao.metodos.activityRead({id: 'act-legado1', version: 1, scopeRef: escopo.scopeRef});
  assert.equal(lida.item.conversationId, CONVERSA);
  assert.equal(lida.item.callRef, 'ref-legado1');
  assert.deepEqual(lida.item.heights, [[320, 400], [720, 380]]);
  assert.deepEqual(lida.spec, normalizarSpecAtividade(SPEC_A));

  const estado = await mundo.cartao.metodos.activityStateGet({
    id: 'act-legado1', version: 1, hash: legado.hashes.a, scopeRef: escopo.scopeRef,
  });
  assert.deepEqual(estado.state, {values: {passo: 2}, attempt: null});
  assert.equal(estado.updatedAt, 222);
  assert.equal('courseId' in estado.item, false, 'store.stateGet 1.5.3 devolve item do índice sem courseId');
  assert.equal('scopeRef' in estado.item, false, 'store.stateGet 1.5.3 não põe scopeRef no item');
});

test('legado: stateGet exige hash string igual ao item (STALE) como o store fiel', async () => {
  const mundo = criarMundoLegado();
  const escopo = await mundo.escopo();
  const stale = 'versão da atividade mudou; reabra antes de salvar.';
  await assert.rejects(
    mundo.cartao.metodos.activityStateGet({id: 'act-legado1', version: 1, scopeRef: escopo.scopeRef}),
    (/** @type {any} */ erro) => erro instanceof Error && erro.code === 'STALE' && erro.message === stale,
    'hash ausente é STALE (activity-store.cjs:533-535)',
  );
  await assert.rejects(
    mundo.cartao.metodos.activityStateGet({
      id: 'act-legado1', version: 1, hash: 'sha256:' + '0'.repeat(64), scopeRef: escopo.scopeRef,
    }),
    (/** @type {any} */ erro) => erro instanceof Error && erro.code === 'STALE' && erro.message === stale,
    'hash diferente é STALE (activity-store.cjs:533-535)',
  );
});

test('legado: stateSave grava na loja viva, preserva o legado byte a byte e não grava activities.json', async () => {
  const legado = legadoSintetico();
  const antes = new Map(legado.mapa);
  const loja = criarLojaAtividadesFake();
  const mundo = criarMundoLegado({loja, legado});
  const escopo = await mundo.escopo();
  const salvo = await mundo.cartao.metodos.activityStateSave({
    id: 'act-legado1', version: 1, hash: legado.hashes.a, scopeRef: escopo.scopeRef,
    state: {values: {passo: 9, entradas: {alvo: '40'}}, attempt: null},
  });
  assert.deepEqual(salvo, {saved: true, updatedAt: 1000},
    'stateSave da 1.5.3 grava state.json e devolve {saved:true, updatedAt} (activity-store.cjs:546-568)');
  assert.deepEqual(mundo.legado.mapa, antes, 'pasta legada intacta (inclusive arquivos ilegíveis)');
  assert.equal(mundo.escritos.some((escrito) => escrito.nome === 'activities.json'), false,
    'nenhuma gravação em activities.json');
  assert.equal(mundo.estudo.has('activities.json'), false);
  const pastaViva = pastaDaConversa(CONVERSA);
  assert.ok(loja.arquivos.has(`activities/${pastaViva}/index.json`), 'item legado é adotado na loja viva do porte');
  assert.ok(loja.arquivos.has(`activities/${pastaViva}/docs/act-legado1-v1.json`));
  const arquivoEstado = JSON.parse(String(loja.arquivos.get(caminhoEstado(CONVERSA))));
  assert.deepEqual(arquivoEstado.items[`act-legado1@1@${legado.hashes.a}`], {
    state: {values: {passo: 9, entradas: {alvo: '40'}}, attempt: null}, updatedAt: 1000,
  });

  const lido = await mundo.cartao.metodos.activityStateGet({
    id: 'act-legado1', version: 1, hash: legado.hashes.a, scopeRef: escopo.scopeRef,
  });
  assert.deepEqual(lido.state, {values: {passo: 9, entradas: {alvo: '40'}}, attempt: null});
  assert.equal(lido.updatedAt, 1000);

  const reaberto = mundo.reiniciar();
  const lista = await reaberto.cartao.metodos.activityList();
  assert.deepEqual(lista.items.map((/** @type {any} */ item) => item.id), ['act-legado1', 'act-conflito1', 'act-legado2'],
    'item adotado não duplica o legado (loja viva vence por id+versão)');
  const escopoReaberto = await reaberto.escopo();
  const estadoReaberto = await reaberto.cartao.metodos.activityStateGet({
    id: 'act-legado1', version: 1, hash: legado.hashes.a, scopeRef: escopoReaberto.scopeRef,
  });
  assert.deepEqual(estadoReaberto.state, {values: {passo: 9, entradas: {alvo: '40'}}, attempt: null},
    'estado adotado persiste no disco da loja viva');
});

test('legado: conflito de id e arquivo ilegível não perdem dados nem sobrescrevem o legado', async () => {
  const legado = legadoSintetico();
  const antes = new Map(legado.mapa);
  const hashLojaConflito = hashDe(SPEC_CONFLITO_LOJA);
  const loja = criarLojaAtividadesFake();
  loja.semear(CONVERSA, {
    items: [{
      id: 'act-conflito1', version: 1, hash: hashLojaConflito, conversationId: CONVERSA,
      generation: 1, toolCallId: 'call-conflito-loja', callRef: 'ref-conflito-loja', kind: 'activity',
      title: SPEC_CONFLITO_LOJA.title, objective: SPEC_CONFLITO_LOJA.objective,
      createdAt: 150, bytes: 99, katex: false, spec: SPEC_CONFLITO_LOJA,
    }],
    docs: true,
  });
  const mundo = criarMundoLegado({loja, legado});
  const escopo = await mundo.escopo();
  const lista = await mundo.cartao.metodos.activityList();
  assert.deepEqual(lista.items.map((/** @type {any} */ item) => item.id), ['act-legado1', 'act-conflito1', 'act-legado2'],
    'conflito por id+versão fica uma vez (loja viva vence), os outros itens legíveis permanecem');
  const conflito = lista.items.find((/** @type {any} */ item) => item.id === 'act-conflito1');
  assert.equal(conflito.hash, hashLojaConflito, 'item da loja viva prevalece no conflito de id+versão');
  assert.equal(conflito.title, SPEC_CONFLITO_LOJA.title);
  assert.equal(lista.items.some((/** @type {any} */ item) => item.id === 'act-quebrado1'), false,
    'doc ilegível continua fora da lista (o arquivo fica preservado no legado)');

  const lida = await mundo.cartao.metodos.activityRead({id: 'act-conflito1', version: 1, scopeRef: escopo.scopeRef});
  assert.equal(lida.spec.title, SPEC_CONFLITO_LOJA.title, 'leitura do conflito não troca a versão da loja viva');
  const legadoAntes = String(legado.mapa.get(`activities/${PASTA_LEGADA}/docs/act-conflito1-v1.json`));
  await assert.rejects(
    mundo.cartao.metodos.activityStateSave({
      id: 'act-conflito1', version: 1, hash: legado.hashes.conflito, scopeRef: escopo.scopeRef,
      state: {values: {passo: 1}, attempt: null},
    }),
    (/** @type {any} */ erro) => erro instanceof Error && erro.code === 'STALE',
    'gravar estado com hash legado no item em conflito é STALE (activity-store.cjs:556-558)',
  );
  assert.equal(String(legado.mapa.get(`activities/${PASTA_LEGADA}/docs/act-conflito1-v1.json`)), legadoAntes,
    'documento legado em conflito preservado');
  assert.deepEqual(legado.mapa, antes, 'nenhum arquivo legado (incluindo os ilegíveis) foi alterado');
  assert.ok(legado.mapa.get(`activities/${PASTA_CORROMPIDA}/index.json`) === '{índice ilegível');
  assert.ok(legado.mapa.get(`activities/${PASTA_LEGADA}/docs/act-quebrado1-v1.json`) === '{isto não é json');
});

test('legado: revisão por activityId adota as versões legadas na loja viva e publica a nova versão', async () => {
  const legado = legadoSintetico();
  const antes = new Map(legado.mapa);
  const loja = criarLojaAtividadesFake();
  const mundo = criarMundoLegado({loja, legado});
  const escopo = await mundo.escopo();
  const revisada = await mundo.cartao.publicarAtividadeDaPonte({
    scopeRef: escopo.scopeRef,
    spec: {...SPEC_A, title: 'Contador revisado', activityId: 'act-legado1'},
    toolCallId: 'call-revisao-legado',
  });
  assert.equal(revisada.id, 'act-legado1');
  assert.equal(revisada.version, 2, 'revisão da 1.5.3 cria v2 no mesmo id (activity-store.cjs:476-498)');
  assert.equal(revisada.title, 'Contador revisado');
  assert.deepEqual(mundo.legado.mapa, antes, 'revisão não altera a pasta legada');
  const docV2 = loja.doc(CONVERSA, 'act-legado1', 2);
  assert.equal(docV2.spec.title, 'Contador revisado');
  const lista = await mundo.cartao.metodos.activityList();
  assert.deepEqual(lista.items.map((/** @type {any} */ item) => `${item.id}@v${item.version}`),
    ['act-legado1@v2', 'act-legado1@v1', 'act-conflito1@v1', 'act-legado2@v1'],
    'lista fundida mantém v2 e v1 uma vez cada, ordenada por createdAt desc');

  const estadoV1 = await mundo.cartao.metodos.activityStateGet({
    id: 'act-legado1', version: 1, hash: legado.hashes.a, scopeRef: escopo.scopeRef,
  });
  assert.deepEqual(estadoV1.state, {values: {passo: 2}, attempt: null},
    'estado legado da v1 preservado na adoção (activity-store.cjs:541-542)');
});
