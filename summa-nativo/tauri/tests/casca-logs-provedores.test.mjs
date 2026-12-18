// @ts-check
/* Logs fiéis da 1.5.3 que faltavam no porte — chave do OpenCode:
   - opencode-host.cjs:203: `chave não guardada: ${error.message}` (opencode/info);
   - opencode-host.cjs:242: `auth.json do OpenCode não lido: ${error.code || 'ilegível'}`
     (opencode/info). */
import test from 'node:test';
import assert from 'node:assert/strict';

import {criarMetodosProvedores} from '../casca-real/provedores-shim.mjs';

const CHAVE = 'sk-teste-sintetico-0123456789abcdef';

/**
 * @param {{gravarErro?: any, authUso?: any, authRejeita?: boolean, confirmar?: boolean}} [opcoes]
 */
function montarProvedores(opcoes = {}) {
  /** @type {Array<{area: string, level: string, msg: string}>} */
  const logs = [];
  let estado = {opencodeModel: ''};
  const deps = {
    invoke: async (/** @type {string} */ comando) => {
      if (comando === 'casca_cofre_testar') return {outcome: 'ok', masked: 'sk-••••cdef'};
      if (comando === 'casca_cofre_gravar') {
        if (opcoes.gravarErro !== undefined) throw opcoes.gravarErro;
        return 'sk-••••cdef';
      }
      if (comando === 'casca_cofre_status') return {saved: true, readable: true, masked: 'sk-••••cdef'};
      if (comando === 'casca_auth_info') return {exists: true, display: '~/.local/share/opencode/auth.json'};
      if (comando === 'casca_auth_usar') {
        if (opcoes.authRejeita) throw new Error('falha de leitura sintética');
        return opcoes.authUso ?? {ok: true, outcome: 'ok', message: 'freeModels.test.ok', masked: 'sk-••••cdef'};
      }
      if (comando === 'casca_opencode_detectado') return '';
      return undefined;
    },
    registrarReal: () => {},
    registrarChamada: () => {},
    registrarLogFiel: (/** @type {string} */ area, /** @type {string} */ level, /** @type {string} */ msg) => {
      logs.push({area, level, msg});
    },
    tutorLigado: () => false,
    tutorHttp: async () => ({status: 200, payload: {data: []}}),
    tutorBinario: () => '',
    lerEstado: () => estado,
    aplicarEstado: async (/** @type {Record<string, any>} */ patch) => { estado = {...estado, ...patch}; },
    relinkTutor: async () => ({relinked: true}),
    confirmar: async () => opcoes.confirmar !== false,
    binarioConfigurado: () => '',
    idioma: () => 'pt-BR',
  };
  return {metodos: criarMetodosProvedores(/** @type {any} */ (deps)), logs, estadoDe: () => estado};
}

test('logs 1.5.3 opencode: cofre recusa guardar a chave e grava opencode/info com a mensagem', async () => {
  const cena = montarProvedores({gravarErro: new Error('cofre bloqueado')});
  const resultado = await cena.metodos.opencodeKeySave(CHAVE);
  assert.equal(resultado.ok, false);
  assert.equal(resultado.outcome, 'vault');
  assert.deepEqual(cena.logs, [
    {area: 'opencode', level: 'info', msg: 'chave não guardada: cofre bloqueado'},
  ]);
});

test('logs 1.5.3 opencode: chave guardada com sucesso não grava a linha de falha', async () => {
  const cena = montarProvedores();
  const resultado = await cena.metodos.opencodeKeySave(CHAVE);
  assert.equal(resultado.ok, true);
  assert.deepEqual(cena.logs, []);
});

test('logs 1.5.3 opencode: auth.json ilegível grava opencode/info com o código do erro', async () => {
  const cena = montarProvedores({
    authUso: {ok: false, outcome: 'authFile', message: 'freeModels.authFile.unreadable', code: 'ENOENT', masked: ''},
  });
  const resultado = await cena.metodos.opencodeAuthFileUse();
  assert.equal(resultado.ok, false);
  assert.equal(resultado.outcome, 'authFile');
  assert.deepEqual(cena.logs, [
    {area: 'opencode', level: 'info', msg: 'auth.json do OpenCode não lido: ENOENT'},
  ]);
});

test('logs 1.5.3 opencode: auth.json sem código cai em "ilegível"', async () => {
  const cena = montarProvedores({
    authUso: {ok: false, outcome: 'authFile', message: 'freeModels.authFile.unreadable', masked: ''},
  });
  await cena.metodos.opencodeAuthFileUse();
  assert.deepEqual(cena.logs, [
    {area: 'opencode', level: 'info', msg: 'auth.json do OpenCode não lido: ilegível'},
  ]);
});

test('logs 1.5.3 opencode: auth.json sem chave ou uso aceito não grava a linha de leitura', async () => {
  const semChave = montarProvedores({
    authUso: {ok: false, outcome: 'noKey', message: 'freeModels.authFile.noKey', masked: ''},
  });
  await semChave.metodos.opencodeAuthFileUse();
  assert.deepEqual(semChave.logs, []);

  const aceito = montarProvedores();
  const resultado = await aceito.metodos.opencodeAuthFileUse();
  assert.equal(resultado.ok, true);
  assert.deepEqual(aceito.logs, []);
});
