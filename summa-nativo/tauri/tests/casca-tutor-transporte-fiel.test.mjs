// @ts-check
/* Transporte fiel do tutor: rejeição estruturada do `casca_tutor_http`
   (`opencode-http.cjs:60-69`), compactação automática ocupando o `/compact`
   (`opencode-compaction.cjs:66-79,131`) e delta do resumo acumulando
   (`opencode-compaction.cjs:74`). */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

import {ajudantes, nucleos} from '../casca-real/nucleos-casca.mjs';
import {createI18n, message, parseMessage} from '../casca-real/src/i18n.mjs';

const catalogo = (/** @type {string} */ idioma) => JSON.parse(
  fs.readFileSync(new URL(`../casca-real/src/locales/${idioma}.json`, import.meta.url), 'utf8'),
);
const i18n = createI18n({catalogs: {'pt-BR': catalogo('pt-BR'), en: catalogo('en')}});
const texto = (/** @type {'pt-BR' | 'en'} */ idioma, /** @type {string} */ mensagem) => {
  i18n.setLanguage(idioma);
  return i18n.text(mensagem);
};

const OCUPADA = message('opencode.compact.busy');
const INALCANCAVEL = message('err.opencode.unreachable');
const ACEITA = {status: 200, payload: {data: {type: 'compaction', id: 'msg_c', sessionID: 'ses_compact'}}};

globalThis.window = globalThis;
globalThis.__summaB7 = {ajudantes, nucleos};
globalThis.location = {search: '?tema=claro', href: 'tauri://localhost/casca.html?tema=claro'};

/** @type {{estudo: Map<string, string>, eventos: Map<string, (carga: any) => void>, http: any[], logs: string[], compactar: () => any, mensagens: any[], erroTransporteCompact: unknown}} */
let cena;

globalThis.__TAURI_INTERNALS__ = {
  invoke: async (/** @type {string} */ comando, /** @type {any} */ args) => {
    if (comando === 'casca_config') {
      return {dir: '/tmp/casca-teste-transporte-fiel', estadoJson: null, pdf: null, medir: false, tutorFake: true, tutorBinario: '/fake/opencode'};
    }
    if (comando === 'casca_tutor_subir') return 'http://127.0.0.1:54321';
    if (comando === 'casca_tutor_sse_abrir') return null;
    if (comando === 'casca_tutor_parar') return null;
    if (comando === 'casca_mesa_registro') return {cwd: '/mesa', command: ['mesa'], environment: {}};
    if (comando === 'casca_estudo_ler') return cena.estudo.get(args.nome) ?? null;
    if (comando === 'casca_estudo_gravar') { cena.estudo.set(args.nome, args.texto); return null; }
    if (comando === 'registrar_log') { cena.logs.push(String(args?.mensagem ?? '')); return null; }
    if (comando === 'casca_zen_ao_vivo') return [];
    if (comando === 'casca_tutor_http') {
      const {metodo, rota} = args;
      cena.http.push(args);
      if (metodo === 'POST' && rota === '/api/session') return {status: 200, payload: {data: {id: 'ses_compact'}}};
      if (metodo === 'GET' && rota === '/api/model') {
        return {status: 200, payload: {data: [{id: 'deepseek-v4.1-flash-free', providerID: 'opencode', name: 'DeepSeek', capabilities: {input: ['text']}, variants: [], cost: [{input: 0, output: 0}], limit: {context: 200000}}]}};
      }
      if (metodo === 'GET' && rota.includes('/message')) return {status: 200, payload: {data: cena.mensagens}};
      if (metodo === 'POST' && rota.endsWith('/compact')) {
        if (cena.erroTransporteCompact !== null) throw cena.erroTransporteCompact;
        return cena.compactar();
      }
      if (metodo === 'GET' && rota.startsWith('/api/mcp')) return {status: 200, payload: {data: []}};
      return {status: 404, payload: null};
    }
    return undefined;
  },
};

/** @param {string} sufixo */
async function carregarApp(sufixo) {
  cena = {estudo: new Map(), eventos: new Map(), http: [], logs: [], compactar: () => ACEITA, mensagens: [], erroTransporteCompact: null};
  globalThis.__TAURI__ = {event: {listen: async (/** @type {string} */ canal, /** @type {(carga: any) => void} */ fn) => { cena.eventos.set(canal, fn); }}};
  await import(`../casca-real/shim-boot.mjs?transporte-fiel-${sufixo}`);
  const desk = globalThis.window.desk;
  await desk.init();
  return {desk};
}

function emitirSse(/** @type {string} */ tipo, /** @type {Record<string, unknown>} */ dados) {
  cena.eventos.get('casca-tutor-sse')?.({payload: {type: tipo, data: dados}});
}

/** @param {number} [voltas] */
async function microtarefas(voltas = 1) {
  for (let i = 0; i < voltas; i += 1) await new Promise((resolver) => setImmediate(resolver));
}

const postsCompact = () => cena.http.filter((a) => a.metodo === 'POST' && String(a.rota).endsWith('/compact'));

/** Relógio fake só para `setTimeout`: o timer de 240 s nunca segura o teste. */
function relogioFake(/** @type {any} */ t) {
  t.mock.timers.enable({apis: ['setTimeout']});
  t.after(() => t.mock.timers.reset());
}

/** Um compact manual completo só para registrar os ouvintes de SSE. */
async function aquecer(/** @type {any} */ desk) {
  const promessa = desk.compact('');
  await microtarefas(2);
  emitirSse('session.compaction.ended', {sessionID: 'ses_compact', reason: 'manual', text: 'Aquecimento.'});
  assert.deepEqual(await promessa, {summary: 'Aquecimento.', tokensBefore: 0});
}

test('transporte: erro estruturado de timeout vira code timeout e timeout true sem casar texto', async (t) => {
  const {desk} = await carregarApp('timeout');
  relogioFake(t);
  cena.erroTransporteCompact = {
    code: 'timeout',
    timeout: true,
    status: null,
    message: 'casca_tutor_http: recebido POST /api/session/ses_local_1/compact (Resource temporarily unavailable (os error 35)); esperado resposta completa do OpenCode.',
  };
  await assert.rejects(() => desk.compact(''), (/** @type {any} */ erro) => {
    assert.equal(erro.message, INALCANCAVEL);
    assert.deepEqual(parseMessage(erro.message), {key: 'err.opencode.unreachable', args: {}});
    assert.equal(erro.uncertain, true);
    assert.equal(erro.notSent, false);
    assert.equal(erro.timeout, true);
    assert.equal(erro.code, 'timeout');
    assert.equal(String(erro.message).includes('casca_tutor_http'), false, 'o erro cru do invoke não vaza');
    return true;
  });
  assert.equal(postsCompact().length, 1, 'falha de transporte não reenvia sozinha');
});

test('transporte: campos decidem a classe, não o texto da mensagem recebida', async (t) => {
  const {desk} = await carregarApp('texto');
  relogioFake(t);
  cena.erroTransporteCompact = {
    code: 'ECONNREFUSED',
    timeout: false,
    status: null,
    message: 'casca_tutor_http: recebido POST /api/session/ses_local_1/compact (Connection refused; timeout no texto não decide); esperado o OpenCode respondendo em http://127.0.0.1:54321.',
  };
  await assert.rejects(() => desk.compact(''), (/** @type {any} */ erro) => {
    assert.equal(erro.message, INALCANCAVEL);
    assert.equal(erro.uncertain, true);
    assert.equal(erro.notSent, false);
    assert.equal(erro.timeout, false);
    assert.equal(erro.code, 'ECONNREFUSED');
    return true;
  });
  assert.equal(texto('pt-BR', INALCANCAVEL), 'Não deu para falar com o programa do tutor agora. Pode ter chegado; nada será reenviado sozinho.');
  assert.equal(texto('en', INALCANCAVEL), 'Could not reach the tutor program right now. It may have arrived; nothing will be resent automatically.');
});

test('compact: compactação automática em curso recusa com opencode.compact.busy; fim e falha liberam', async (t) => {
  const {desk} = await carregarApp('automatica');
  relogioFake(t);
  await aquecer(desk);
  const postsAntes = postsCompact().length;

  emitirSse('session.compaction.started', {sessionID: 'ses_compact', reason: 'threshold'});
  /** @type {any} */
  let erro = null;
  void desk.compact('').catch((/** @type {any} */ e) => { erro = e; });
  await microtarefas(4);
  assert.equal(postsCompact().length, postsAntes, 'a compactação automática em curso não faz POST');
  assert.ok(erro, 'deve recusar com opencode.compact.busy');
  assert.equal(erro.message, OCUPADA);
  assert.deepEqual(parseMessage(erro.message), {key: 'opencode.compact.busy', args: {}});
  assert.equal(erro.notSent, true);
  assert.equal(erro.uncertain, undefined);
  assert.equal(erro.status, undefined);
  assert.equal(texto('pt-BR', OCUPADA), 'O OpenCode já está compactando esta sessão.');
  assert.equal(texto('en', OCUPADA), 'OpenCode is already compacting this session.');

  emitirSse('session.compaction.ended', {sessionID: 'ses_compact', reason: 'threshold', text: 'Resumo automático.'});
  const depoisDoFim = desk.compact('');
  await microtarefas(2);
  assert.equal(postsCompact().length, postsAntes + 1, 'o fim da automática libera o compact');
  emitirSse('session.compaction.ended', {sessionID: 'ses_compact', reason: 'manual', text: 'Resumo depois da automática.'});
  assert.deepEqual(await depoisDoFim, {summary: 'Resumo depois da automática.', tokensBefore: 0});

  emitirSse('session.compaction.started', {sessionID: 'ses_compact', reason: 'threshold'});
  erro = null;
  void desk.compact('').catch((/** @type {any} */ e) => { erro = e; });
  await microtarefas(4);
  assert.equal(postsCompact().length, postsAntes + 1, 'de novo ocupada não faz POST');
  assert.equal(erro?.message, OCUPADA);

  emitirSse('session.compaction.failed', {sessionID: 'ses_compact', reason: 'threshold', error: {message: 'falhou'}});
  const depoisDaFalha = desk.compact('');
  await microtarefas(2);
  assert.equal(postsCompact().length, postsAntes + 2, 'a falha da automática libera o compact');
  emitirSse('session.compaction.ended', {sessionID: 'ses_compact', reason: 'manual', text: 'Resumo depois da falha.'});
  assert.deepEqual(await depoisDaFalha, {summary: 'Resumo depois da falha.', tokensBefore: 0});
});

test('compact: session.compaction.delta acumula o resumo no tradutor como a fiel', async (t) => {
  const {desk} = await carregarApp('delta');
  relogioFake(t);
  const promessa = desk.compact('');
  await microtarefas(2);
  emitirSse('session.compaction.started', {sessionID: 'ses_compact', reason: 'manual'});
  emitirSse('session.compaction.delta', {sessionID: 'ses_compact', text: 'Resumo '});
  emitirSse('session.compaction.delta', {sessionID: 'ses_compact', text: 'em partes.'});
  emitirSse('session.compaction.ended', {sessionID: 'ses_compact', reason: 'manual', text: ''});
  assert.deepEqual(await promessa, {summary: 'Resumo em partes.', tokensBefore: 0});
});
