// @ts-check
/* Publicar com `previaId` + `spec` (o formato que o shim entrega depois de
   `specDaPrevia`, `casca-real/shim-boot.mjs:3787`) não pode gravar a chave
   `previews` em `activities.json`: a 1.5.3 guarda a prévia só em memória
   (`desk/activity-preview-drafts.cjs`) e o `sem-semente-porte` (b7b893fa)
   tirou esse campo do store do porte. */
import test from 'node:test';
import assert from 'node:assert/strict';

import {ajudantes, nucleos} from '../casca-real/nucleos-casca.mjs';
import {criarMetodosCartaoAtividades} from '../casca-real/cartao-atividades-shim.mjs';

const SPEC_COMUM = {
  title: 'Contador', objective: 'Contar', alternativeMarkdown: 'some', html: '<p>1</p>', css: '', js: '',
};

function criarMundo() {
  const estudo = new Map();
  const documentos = new Map();
  const invoke = async (comando, args = {}) => {
    if (comando === 'casca_estudo_ler') return estudo.get(args.nome) ?? null;
    if (comando === 'casca_estudo_gravar') { estudo.set(args.nome, args.texto); return null; }
    if (comando === 'casca_atividade_doc_gravar') { documentos.set(`${args.id}-v${args.versao}`, args.html); return null; }
    return null;
  };
  const cartao = criarMetodosCartaoAtividades({
    invoke, nucleos, ajudantes,
    sessaoAtual: () => ({sessionId: 'sess-1', conversationId: 'sess-1'}),
    cursoAtual: () => ({id: 'curso-b1'}),
    temaAtual: () => 'light',
    idiomaAtividade: () => 'pt-BR',
    montarCorpoPeca: () => '',
    cssRoteiroPeca: () => '',
    emNavegacao: () => false,
    agora: () => 1000,
    comMutacao: async (_rotulo, fn) => fn(),
  });
  return {cartao, estudo, documentos};
}

test('publicar com previaId + spec não grava a chave previews em activities.json', async () => {
  const mundo = criarMundo();
  const escopo = await mundo.cartao.capturarEscopoAtividade();
  const publicado = await mundo.cartao.metodos.activityPublishPreview({
    scopeRef: escopo.scopeRef,
    previaId: 'prv-sem-previews',
    spec: {...SPEC_COMUM, previaId: 'prv-sem-previews'},
  });
  assert.ok(publicado && publicado.id, 'atividade publicada');
  assert.equal(publicado.toolCallId, 'previa:prv-sem-previews');
  const bruto = String(mundo.estudo.get('activities.json') || '');
  const loja = JSON.parse(bruto);
  assert.equal(loja.items.length, 1);
  assert.equal(Object.hasOwn(loja, 'previews'), false,
    'activities.json não pode ganhar a chave previews (a prévia fica só em memória na 1.5.3)');
  assert.equal(bruto.includes('"previews"'), false);
});
