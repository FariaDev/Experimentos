// @ts-check
/* Regressão #1148: o contrato `relink: {relinked, busy?}` de
   `provedores-shim.mjs` precisa disparar `reconnectAfterBridgeStop()` no
   renderer fiel `casca-real/src/study/free-models.mjs` ao salvar, colar,
   importar `auth.json` ou remover a chave pela UI. */
import test from 'node:test';
import assert from 'node:assert/strict';

import {instalarDeskFake, instalarDomRenderer, registrarGanchoNodeModules} from './ajuda-renderer-prova-dom.mjs';
import {criarMetodosProvedores} from '../casca-real/provedores-shim.mjs';

const CHAVE = 'sk-teste-sintetico-0123456789abcdef';
const IDS_DOM = [
  'free-models-dialog',
  'free-models-status',
  'free-models-title',
  'free-models-open-site',
  'free-models-have-key',
  'free-models-authfile',
  'free-models-clip',
  'free-models-clip-yes',
  'free-models-clip-no',
  'free-models-masked',
  'free-models-start',
  'free-models-key-use',
  'free-models-key',
  'cfg-opencode-key',
  'cfg-opencode-status',
  'cfg-opencode-save',
  'cfg-opencode-usefile',
  'cfg-opencode-usefile-note',
  'cfg-opencode-test',
  'cfg-opencode-remove',
  'cfg-opencode-create',
];

registrarGanchoNodeModules();
const doc = instalarDomRenderer();
for (const id of IDS_DOM) {
  const el = doc.createElement(id.endsWith('dialog') ? 'dialog' : id.endsWith('key') ? 'input' : 'button');
  el.id = id;
  if (id === 'free-models-dialog') {
    el.close = () => { el.open = false; };
    el.showModal = () => { el.open = true; };
  }
  doc.body.appendChild(el);
}

function criarCenario(relinkTutor) {
  const registro = {connect: 0, relinkTutor};
  let estado = {opencodeModel: ''};
  const metodos = criarMetodosProvedores(/** @type {any} */ ({
    invoke: async (/** @type {string} */ comando) => {
      if (comando === 'casca_cofre_testar') return {outcome: 'ok', masked: 'sk-••••cdef'};
      if (comando === 'casca_cofre_gravar') return {outcome: 'ok', masked: 'sk-••••cdef'};
      if (comando === 'casca_cofre_status') return {saved: true, readable: true, masked: 'sk-••••cdef'};
      if (comando === 'casca_cofre_apagar') return true;
      if (comando === 'casca_auth_info') return {exists: true, display: '~/.local/share/opencode/auth.json'};
      if (comando === 'casca_auth_usar') return {ok: true, outcome: 'ok', message: 'freeModels.test.ok', masked: 'sk-••••cdef'};
      return undefined;
    },
    registrarReal: () => {},
    registrarChamada: () => {},
    registrarLogFiel: () => {},
    tutorLigado: () => true,
    tutorHttp: async () => ({status: 200, payload: {data: []}}),
    tutorOAuthIniciar: async () => ({status: 200, payload: {data: {}}}),
    tutorBinario: () => 'opencode-fake',
    lerEstado: () => estado,
    aplicarEstado: async (/** @type {Record<string, any>} */ patch) => { estado = {...estado, ...patch}; },
    relinkTutor: () => registro.relinkTutor(),
    confirmar: async () => true,
    binarioConfigurado: () => '',
    idioma: () => 'pt-BR',
  }));
  const desk = instalarDeskFake({
    ...metodos,
    connect: async () => {
      registro.connect += 1;
      return {engine: 'opencode', models: [], session: '/sessao.jsonl'};
    },
  });
  return {metodos, desk, registro};
}

instalarDeskFake({});
const {S} = await import('../casca-real/src/state.mjs');
const {startWithKey} = await import('../casca-real/src/study/free-models.mjs');

const tick = (ms = 15) => new Promise((resolve) => setTimeout(resolve, ms));

function prepararEstadoConectado() {
  S.busy = false;
  S.switching = false;
  S.connected = true;
  S.connectCancelled = false;
  S.currentSession = '/sessao.jsonl';
  S.engine = 'opencode';
  S.link = {state: 'online', label: '', reason: ''};
  S.connecting = null;
  S.connectingSession = null;
}

test('#1148 free-models.mjs: salvar, importar auth.json e remover via UI disparam reconnect quando relink.relinked é true', async () => {
  const {registro} = criarCenario(async () => ({relinked: true}));
  const campo = doc.querySelector('#cfg-opencode-key');
  const salvar = doc.querySelector('#cfg-opencode-save');
  const usarArquivo = doc.querySelector('#cfg-opencode-usefile');
  const remover = doc.querySelector('#cfg-opencode-remove');

  prepararEstadoConectado();
  campo.value = CHAVE;
  await salvar.onclick();
  await tick();
  assert.equal(registro.connect, 1, 'salvar chave pela UI dispara reconnectAfterBridgeStop');

  prepararEstadoConectado();
  await usarArquivo.onclick();
  await tick();
  assert.equal(registro.connect, 2, 'importar auth.json pela UI dispara reconnectAfterBridgeStop');

  prepararEstadoConectado();
  await remover.onclick();
  await tick();
  assert.equal(registro.connect, 3, 'remover chave pela UI dispara reconnectAfterBridgeStop');
});

test('#1148 free-models.mjs: colar chave (startWithKey) dispara reconnect apenas com relink.relinked true', async () => {
  const descritor = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
  Object.defineProperty(globalThis, 'navigator', {
    value: {...globalThis.navigator, clipboard: {readText: async () => CHAVE}},
    configurable: true,
  });
  try {
    const ativo = criarCenario(async () => ({relinked: true}));
    prepararEstadoConectado();
    assert.deepEqual(await ativo.metodos.opencodeClipboardPeek(), {found: true, masked: 'sk-••••cdef'});
    await startWithKey(await ativo.metodos.opencodeClipboardAccept());
    await tick();
    assert.equal(ativo.registro.connect, 1, 'clipboard com relink.relinked=true religa');

    const ocupado = criarCenario(async () => ({relinked: false, busy: true}));
    prepararEstadoConectado();
    doc.querySelector('#cfg-opencode-key').value = CHAVE;
    await doc.querySelector('#cfg-opencode-save').onclick();
    await tick();
    assert.equal(ocupado.registro.connect, 0, 'salvar com busy=true não religa');

    prepararEstadoConectado();
    await doc.querySelector('#cfg-opencode-remove').onclick();
    await tick();
    assert.equal(ocupado.registro.connect, 0, 'remover com busy=true não religa');

    prepararEstadoConectado();
    await doc.querySelector('#cfg-opencode-usefile').onclick();
    await tick();
    assert.equal(ocupado.registro.connect, 0, 'importar auth.json com busy=true não religa');

    prepararEstadoConectado();
    assert.deepEqual(await ocupado.metodos.opencodeClipboardPeek(), {found: true, masked: 'sk-••••cdef'});
    await startWithKey(await ocupado.metodos.opencodeClipboardAccept());
    await tick();
    assert.equal(ocupado.registro.connect, 0, 'clipboard com busy=true não religa');
  } finally {
    if (descritor) Object.defineProperty(globalThis, 'navigator', descritor);
    else delete /** @type {any} */ (globalThis).navigator;
  }
});
