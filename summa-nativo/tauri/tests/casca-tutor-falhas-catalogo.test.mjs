// @ts-check
/* Frases antigas do tutor como mensagens marcadas do catálogo fiel
   (`opencode.event.*`/`opencode.controls.*`) e época de entrega antes do POST
   (`deliverPrompt` de `opencode-adapter.cjs`): recusa antes do aceite invalida
   a recuperação em voo, inclusive com `settings` concorrente pelo shim-boot. */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

import {ajudantes, nucleos} from '../casca-real/nucleos-casca.mjs';
import {createI18n, parseMessage} from '../casca-real/src/i18n.mjs';
import {
  MSG_CONTA_SEM_PROVEDOR, MSG_MODELO_ESCOLHA, MSG_MODELO_INDISPONIVEL, MSG_MODELO_TROCADO,
  MSG_PROVEDOR_FALHOU, MSG_TURNO_FALHOU, cargaDeErroDoTurno, mensagemRecusaConta,
} from '../casca-real/tutor-falhas.mjs';
import {MODEL_NOT_FOUND_400} from '../testes-fakes/fake-opencode.mjs';

const catalogo = (/** @type {string} */ idioma) => JSON.parse(
  fs.readFileSync(new URL(`../casca-real/src/locales/${idioma}.json`, import.meta.url), 'utf8'),
);
const i18n = createI18n({catalogs: {'pt-BR': catalogo('pt-BR'), en: catalogo('en')}});
const texto = (/** @type {'pt-BR' | 'en'} */ idioma, /** @type {string} */ mensagem) => {
  i18n.setLanguage(idioma);
  return i18n.text(mensagem);
};

test('falhas: frases antigas são marcadas do catálogo fiel e traduzem em pt-BR e en', () => {
  assert.equal(MSG_PROVEDOR_FALHOU, '\uE000opencode.event.providerFailed');
  assert.equal(MSG_TURNO_FALHOU, '\uE000opencode.event.turnFailed');
  assert.equal(MSG_CONTA_SEM_PROVEDOR, '\uE000opencode.event.providerAuthNoProvider');
  assert.equal(MSG_MODELO_INDISPONIVEL, '\uE000opencode.controls.turnUnavailable');
  assert.equal(MSG_MODELO_TROCADO, '\uE000opencode.controls.savedUnavailableRetry');
  assert.equal(MSG_MODELO_ESCOLHA, '\uE000opencode.controls.savedUnavailablePick');
  assert.equal(cargaDeErroDoTurno({status: 401}).mensagem, MSG_CONTA_SEM_PROVEDOR);
  assert.deepEqual(parseMessage(mensagemRecusaConta('xai/grok-4.7')), {
    key: 'opencode.event.providerAuth', args: {provider: '\uE000opencodeProviders.grok'},
  });
  const casos = [
    [MSG_PROVEDOR_FALHOU, 'O OpenCode não respondeu neste turno. Envie de novo; se falhar outra vez, escolha outro modelo.', 'OpenCode did not answer on this turn. Send again; if it fails again, pick another model.'],
    [MSG_TURNO_FALHOU, 'O OpenCode falhou neste turno.', 'OpenCode failed on this turn.'],
    [MSG_CONTA_SEM_PROVEDOR, 'Reconecte a conta em Configurações → Pastas e programas e envie de novo.', 'Reconnect the account in Settings → Folders and programs, then send again.'],
    [mensagemRecusaConta('xai/grok-4.7'), 'Reconecte o Grok em Configurações → Pastas e programas e envie de novo.', 'Reconnect Grok in Settings → Folders and programs, then send again.'],
    [mensagemRecusaConta('openai/gpt-6.2-astra'), 'Reconecte o ChatGPT em Configurações → Pastas e programas e envie de novo.', 'Reconnect ChatGPT in Settings → Folders and programs, then send again.'],
    [MSG_MODELO_INDISPONIVEL, 'Modelo indisponível.', 'Model unavailable.'],
    [MSG_MODELO_TROCADO, 'Modelo indisponível; troquei para o padrão. Envie de novo.', 'Model unavailable; I switched to the default. Send again.'],
    [MSG_MODELO_ESCOLHA, 'Modelo indisponível; escolha outro.', 'Model unavailable; choose another.'],
  ];
  for (const [mensagem, pt, en] of casos) {
    assert.equal(texto('pt-BR', mensagem), pt);
    assert.equal(texto('en', mensagem), en);
  }
});

globalThis.window = globalThis;
globalThis.__summaB7 = {ajudantes, nucleos};
globalThis.location = {search: '?tema=claro', href: 'tauri://localhost/casca.html?tema=claro'};
const MODELOS = {data: [
  {id: 'gpt-6.2-astra', providerID: 'openai', name: 'GPT 6.2 Astra', capabilities: {input: ['text']}, variants: [], cost: [{input: 1, output: 1}], limit: {context: 200000}},
  {id: 'grok-4.7', providerID: 'xai', name: 'Grok 4.7', capabilities: {input: ['text']}, variants: [], cost: [{input: 1, output: 1}], limit: {context: 200000}},
  {id: 'deepseek-v4.1-flash-free', providerID: 'opencode', name: 'DeepSeek', capabilities: {input: ['text']}, variants: [], cost: [{input: 0, output: 0}], limit: {context: 200000}},
]};

function adiar() {
  let resolver = (/** @type {any} */ _valor) => {};
  const promessa = new Promise((res) => { resolver = res; });
  return {promessa, resolver};
}

/** @type {{estudo: Map<string, string>, eventos: Map<string, (carga: any) => void>, http: any[], promptStatus: number, pendentePadrao: ReturnType<typeof adiar> | null}} */
let cena;

globalThis.__TAURI_INTERNALS__ = {
  invoke: async (/** @type {string} */ comando, /** @type {any} */ args) => {
    if (comando === 'casca_config') {
      return {dir: '/tmp/casca-teste-falhas-catalogo', estadoJson: null, pdf: null, medir: false, tutorFake: true, tutorBinario: '/fake/opencode'};
    }
    if (comando === 'casca_tutor_subir') return 'http://127.0.0.1:54321';
    if (comando === 'casca_tutor_sse_abrir') return null;
    if (comando === 'casca_mesa_registro') return {cwd: '/mesa', command: ['mesa'], environment: {}};
    if (comando === 'casca_estudo_ler') return cena.estudo.get(args.nome) ?? null;
    if (comando === 'casca_estudo_gravar') { cena.estudo.set(args.nome, args.texto); return null; }
    if (comando === 'casca_tutor_http') {
      const {metodo, rota} = args;
      cena.http.push(args);
      if (metodo === 'POST' && rota === '/api/session') return {status: 200, payload: {data: {id: 'ses_falhas'}}};
      if (metodo === 'GET' && rota === '/api/model') return {status: 200, payload: MODELOS};
      if (metodo === 'GET' && rota === '/api/model/default') {
        const dado = cena.pendentePadrao ? await cena.pendentePadrao.promessa : {providerID: 'opencode', id: 'deepseek-v4.1-flash-free'};
        return {status: 200, payload: {data: dado}};
      }
      if (metodo === 'POST' && rota.endsWith('/model')) return {status: 204, payload: null};
      if (metodo === 'POST' && rota.endsWith('/prompt')) {
        if (cena.promptStatus !== 200) return {status: cena.promptStatus, payload: null};
        const corpo = JSON.parse(args.corpo || '{}');
        return {status: 200, payload: {data: {type: 'user', id: corpo.id || 'msg_x'}}};
      }
      if (metodo === 'GET' && rota.includes('/message?')) return {status: 200, payload: {data: []}};
      if (metodo === 'GET' && rota.startsWith('/api/mcp')) return {status: 200, payload: {data: [{name: 'mesa', status: 'connected'}]}};
      if (metodo === 'PUT' && rota.startsWith('/api/experimental/')) return {status: 204, payload: null};
      return {status: 404, payload: null};
    }
    return undefined;
  },
};

/** @param {string} sufixo */
async function carregarApp(sufixo) {
  cena = {estudo: new Map(), eventos: new Map(), http: [], promptStatus: 200, pendentePadrao: null};
  globalThis.__TAURI__ = {event: {listen: async (/** @type {string} */ canal, /** @type {(carga: any) => void} */ fn) => { cena.eventos.set(canal, fn); }}};
  await import(`../casca-real/shim-boot.mjs?falhas-catalogo-${sufixo}`);
}

function emitirSse(/** @type {string} */ tipo, /** @type {Record<string, unknown>} */ dados) {
  cena.eventos.get('casca-tutor-sse')?.({payload: {type: tipo, data: dados}});
}

test('envio recusado antes do aceite invalida a recuperação de modelo em voo', async () => {
  await carregarApp('recusa');
  const desk = globalThis.window.desk;
  const avisos = [];
  desk.onEvent((/** @type {any} */ e) => avisos.push(e));
  await desk.init();
  await desk.connect('id-recusa');
  await desk.settings({model: {provider: 'openai', id: 'gpt-6.2-astra'}});
  await desk.prompt({text: 'pergunta', attemptId: 'run-recusa'});
  cena.pendentePadrao = adiar();
  emitirSse('session.execution.failed', {sessionID: 'ses_falhas', error: MODEL_NOT_FOUND_400});
  cena.promptStatus = 503;
  const recusado = await desk.prompt({text: 'outra', attemptId: 'run-recusado'});
  assert.equal(recusado.sent, false);
  cena.pendentePadrao.resolver({providerID: 'opencode', id: 'deepseek-v4.1-flash-free'});
  await new Promise((resolve) => setTimeout(resolve, 20));
  assert.equal(avisos.some((e) => e.code === 'OPENCODE_MODEL_UNAVAILABLE'), false);
  const estado = await desk.connect('id-recusa-depois');
  assert.equal(estado.state.model.id, 'gpt-6.2-astra');
});

test('settings concorrente pelo shim-boot: escolha do aluno vence a recuperação em voo', async () => {
  await carregarApp('settings');
  const desk = globalThis.window.desk;
  const avisos = [];
  desk.onEvent((/** @type {any} */ e) => avisos.push(e));
  await desk.init();
  await desk.connect('id-settings');
  await desk.settings({model: {provider: 'openai', id: 'gpt-6.2-astra'}});
  await desk.prompt({text: 'pergunta', attemptId: 'run-settings'});
  cena.pendentePadrao = adiar();
  emitirSse('session.execution.failed', {sessionID: 'ses_falhas', error: MODEL_NOT_FOUND_400});
  let escolhaResolvida = false;
  const escolha = desk.settings({model: {provider: 'xai', id: 'grok-4.7'}}).then((/** @type {any} */ r) => { escolhaResolvida = true; return r; });
  await new Promise((resolve) => setTimeout(resolve, 20));
  assert.equal(escolhaResolvida, false, 'settings espera a recuperação em voo antes de aplicar a escolha');
  cena.pendentePadrao.resolver({providerID: 'opencode', id: 'deepseek-v4.1-flash-free'});
  const resultado = await escolha;
  assert.equal(resultado.state.model.id, 'grok-4.7');
  assert.equal(avisos.some((e) => e.code === 'OPENCODE_MODEL_UNAVAILABLE'), false);
  const postsModelo = cena.http.filter((a) => a.metodo === 'POST' && a.rota.endsWith('/model')).map((a) => JSON.parse(a.corpo).model.id);
  assert.deepEqual(postsModelo, ['gpt-6.2-astra', 'grok-4.7']);
});
