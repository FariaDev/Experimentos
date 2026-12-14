// @ts-check
/* Shim B.1: prova o comportamento do window.desk mínimo — init real com
   curso sintético, tema da URL, stub nomeado logado para o resto. O invoke
   do Tauri é fakeado pelo __TAURI_INTERNALS__ que @tauri-apps/api lê. */
import test from 'node:test';
import assert from 'node:assert/strict';

const comandos = [];
globalThis.window = globalThis;
globalThis.location = {search: '?tema=escuro', href: 'tauri://localhost/casca.html?tema=escuro'};
globalThis.__TAURI_INTERNALS__ = {
  invoke: async (comando, args) => {
    comandos.push([comando, args]);
    if (comando === 'casca_config') return {dir: '/tmp/casca-teste', estadoJson: null};
    return undefined;
  },
};

const shim = await import('../casca-real/shim-boot.mjs');
const desk = globalThis.window.desk;

test('init devolve dados iniciais com curso sintético legível pelo renderer', async () => {
  const dados = await desk.init();
  assert.equal(dados.courseId, 'curso-b1');
  assert.equal(dados.courses[0].kind, 'course');
  assert.equal(dados.needsSetup, false);
  assert.equal(dados.state.theme, 'dark');
  assert.equal(dados.config.vaultPath, '/tmp/casca-teste');
  assert.equal(dados.engine, 'opencode');
  assert.equal(dados.detectedOpenCode, '');
});

test('chamada não implementada vira stub nomeado logado, nunca silêncio', async () => {
  const antes = comandos.length;
  const retorno = await desk.metodoInexistenteDoB1({teste: 1});
  assert.equal(retorno, undefined);
  assert.ok(globalThis.window.__deskChamadasBoot.some((l) => l.includes('desk.metodoInexistenteDoB1')));
  assert.ok(comandos.slice(antes).some(([c]) => c === 'registrar_log'));
});

test('ouvinte on* registra e devolve cancelamento sem disparar', async () => {
  let disparou = false;
  const cancelar = desk.onMenuCheck(() => { disparou = true; });
  assert.equal(typeof cancelar, 'function');
  cancelar();
  assert.equal(disparou, false);
});

test('onSidechatEvent é o ouvinte real da fatia 5, não o stub on* que nunca dispara', async () => {
  const antes = globalThis.window.__deskChamadasBoot.length;
  const cancelar = desk.onSidechatEvent(() => {});
  assert.equal(typeof cancelar, 'function');
  const novas = globalThis.window.__deskChamadasBoot.slice(antes).join('\n');
  assert.ok(novas.includes('REAL desk.onSidechatEvent'), novas);
  assert.ok(!novas.includes('nunca dispara'), novas);
  cancelar();
});

test('save grava o estado na pasta isolada via comando casca', async () => {
  await desk.save({theme: 'light'});
  assert.ok(comandos.some(([c]) => c === 'casca_gravar_estado'));
});

test('a janela principal e a janela lateral solta instalam o batimento de estudo', async (t) => {
  assert.ok(globalThis.window.__deskChamadasBoot.some(linha => linha.startsWith('REAL desk.studyHeartbeat ')));

  const intervalos = t.mock.method(globalThis, 'setInterval', () => ({unref() {}}));
  const internals = globalThis.__TAURI_INTERNALS__;
  globalThis.__TAURI_INTERNALS__ = {...internals, metadata: {currentWindow: {label: 'mesa-sidechat'}}};
  try {
    await import('../casca-real/shim-boot.mjs?janela-lateral');
    assert.ok(intervalos.mock.calls.some(({arguments: [, atraso]}) => atraso === 15000));
  } finally {
    globalThis.__TAURI_INTERNALS__ = internals;
  }
});
