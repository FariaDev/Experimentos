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
 * @param {{gravarErro?: any, authUso?: any, authRejeita?: boolean, confirmar?: boolean,
 *   cofreTestar?: any, cofreStatus?: any, apagarErro?: any, tutorLigado?: boolean,
 *   tutorHttp?: (metodo: string, rota: string, corpo?: unknown) => Promise<{status: number, payload: any}>,
 *   relinkTutor?: () => Promise<{relinked: boolean}>, detectado?: string}} [opcoes]
 */
function montarProvedores(opcoes = {}) {
  /** @type {Array<{area: string, level: string, msg: string}>} */
  const logs = [];
  let estado = {opencodeModel: ''};
  const deps = {
    invoke: async (/** @type {string} */ comando) => {
      if (comando === 'casca_cofre_testar') return opcoes.cofreTestar ?? {outcome: 'ok', masked: 'sk-••••cdef'};
      if (comando === 'casca_cofre_gravar') {
        if (opcoes.gravarErro !== undefined) throw opcoes.gravarErro;
        return 'sk-••••cdef';
      }
      if (comando === 'casca_cofre_status') return opcoes.cofreStatus ?? {saved: true, readable: true, masked: 'sk-••••cdef'};
      if (comando === 'casca_cofre_apagar') {
        if (opcoes.apagarErro !== undefined) throw opcoes.apagarErro;
        return true;
      }
      if (comando === 'casca_auth_info') return {exists: true, display: '~/.local/share/opencode/auth.json'};
      if (comando === 'casca_auth_usar') {
        if (opcoes.authRejeita) throw new Error('falha de leitura sintética');
        return opcoes.authUso ?? {ok: true, outcome: 'ok', message: 'freeModels.test.ok', masked: 'sk-••••cdef'};
      }
      if (comando === 'casca_abrir_externo') return undefined;
      if (comando === 'casca_opencode_detectado') return opcoes.detectado ?? '';
      return undefined;
    },
    registrarReal: () => {},
    registrarChamada: () => {},
    registrarLogFiel: (/** @type {string} */ area, /** @type {string} */ level, /** @type {string} */ msg) => {
      logs.push({area, level, msg});
    },
    tutorLigado: () => opcoes.tutorLigado === true,
    tutorHttp: opcoes_tutorHttp(opcoes),
    tutorBinario: () => 'opencode-fake',
    lerEstado: () => estado,
    aplicarEstado: async (/** @type {Record<string, any>} */ patch) => { estado = {...estado, ...patch}; },
    relinkTutor: opcoes.relinkTutor ?? (async () => ({relinked: true})),
    confirmar: async () => opcoes.confirmar !== false,
    binarioConfigurado: () => '',
    idioma: () => 'pt-BR',
  };
  return {metodos: criarMetodosProvedores(/** @type {any} */ (deps)), logs, estadoDe: () => estado};
}

/** @param {{tutorHttp?: (metodo: string, rota: string, corpo?: unknown) => Promise<{status: number, payload: any}>}} opcoes */
function opcoes_tutorHttp(opcoes) {
  return opcoes.tutorHttp ?? (async () => ({status: 200, payload: {data: []}}));
}

test('logs 1.5.3 opencode: cofre recusa guardar a chave e grava opencode/info com a mensagem', async () => {
  const cena = montarProvedores({gravarErro: new Error('cofre bloqueado')});
  const resultado = await cena.metodos.opencodeKeySave(CHAVE);
  assert.equal(resultado.ok, false);
  assert.equal(resultado.outcome, 'vault');
  assert.deepEqual(cena.logs, [
    {area: 'opencode', level: 'info', msg: 'teste da chave: ok'},
    {area: 'opencode', level: 'info', msg: 'chave não guardada: cofre bloqueado'},
  ]);
});

test('logs 1.5.3 opencode: chave guardada com sucesso grava teste e chave guardada (campo)', async () => {
  const cena = montarProvedores();
  const resultado = await cena.metodos.opencodeKeySave(CHAVE);
  assert.equal(resultado.ok, true);
  assert.deepEqual(cena.logs, [
    {area: 'opencode', level: 'info', msg: 'teste da chave: ok'},
    {area: 'opencode', level: 'info', msg: 'chave guardada (campo)'},
  ]);
});

test('logs 1.5.3 opencode: teste da chave registra o desfecho e a forma inválida vira shape', async () => {
  const valida = montarProvedores({cofreTestar: {outcome: 'invalid', masked: 'sk-••••cdef'}});
  const resultado = await valida.metodos.opencodeKeyTest(CHAVE);
  assert.equal(resultado.outcome, 'invalid');
  assert.deepEqual(valida.logs, [
    {area: 'opencode', level: 'info', msg: 'teste da chave: invalid'},
  ]);
  const invalida = montarProvedores();
  const forma = await invalida.metodos.opencodeKeyTest('curta');
  assert.equal(forma.outcome, 'shape');
  assert.deepEqual(invalida.logs, [
    {area: 'opencode', level: 'info', msg: 'teste da chave: shape'},
  ]);
  const salvarInvalida = montarProvedores();
  const salvo = await salvarInvalida.metodos.opencodeKeySave('curta');
  assert.equal(salvo.outcome, 'shape');
  assert.deepEqual(salvarInvalida.logs, [
    {area: 'opencode', level: 'info', msg: 'teste da chave: shape'},
  ]);
});

test('logs 1.5.3 opencode: chave guardada ilegível devolve unreadable sem logar teste da chave (opencode-host.cjs:186-187)', async () => {
  const cena = montarProvedores({cofreTestar: {outcome: 'unreadable', masked: '••••'}});
  const resultado = await cena.metodos.opencodeKeyTest();
  assert.deepEqual(resultado, {ok: false, outcome: 'unreadable', message: 'err.opencode.keyUnreadable'});
  assert.deepEqual(cena.logs, [], 'a linha ilegível/não lida sai no Rust; 1.5.3 retorna antes do teste da chave (:193)');
});

test('logs 1.5.3 opencode: cofre indisponível sem marcador vira shape com teste da chave: shape (opencode-host.cjs:191-194)', async () => {
  const cena = montarProvedores({cofreTestar: {outcome: 'shape', masked: '••••'}});
  const resultado = await cena.metodos.opencodeKeyTest();
  assert.deepEqual(resultado, {ok: false, outcome: 'shape', message: 'freeModels.test.shape', masked: '••••'});
  assert.deepEqual(cena.logs, [
    {area: 'opencode', level: 'info', msg: 'teste da chave: shape'},
  ]);
});

test('logs 1.5.3 opencode: chave removida grava opencode/info e recusa/cancelamento não', async () => {
  const cena = montarProvedores();
  const removida = await cena.metodos.opencodeKeyRemove();
  assert.equal(removida.ok, true);
  assert.deepEqual(cena.logs, [
    {area: 'opencode', level: 'info', msg: 'chave removida'},
  ]);
  const recusada = montarProvedores({apagarErro: new Error('cofre bloqueado')});
  await recusada.metodos.opencodeKeyRemove();
  assert.deepEqual(recusada.logs, []);
  const cancelada = montarProvedores({confirmar: false});
  await cancelada.metodos.opencodeKeyRemove();
  assert.deepEqual(cancelada.logs, []);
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

test('logs 1.5.3 opencode: auth.json sem chave não grava; uso aceito grava teste e chave guardada', async () => {
  const semChave = montarProvedores({
    authUso: {ok: false, outcome: 'noKey', message: 'freeModels.authFile.noKey', masked: ''},
  });
  await semChave.metodos.opencodeAuthFileUse();
  assert.deepEqual(semChave.logs, []);

  const aceito = montarProvedores();
  const resultado = await aceito.metodos.opencodeAuthFileUse();
  assert.equal(resultado.ok, true);
  assert.deepEqual(aceito.logs, [
    {area: 'opencode', level: 'info', msg: 'teste da chave: ok'},
    {area: 'opencode', level: 'info', msg: 'chave guardada (auth.json do OpenCode)'},
  ]);
});

test('logs 1.5.3 opencode: auth.json com chave recusada no teste grava o desfecho', async () => {
  const cena = montarProvedores({
    authUso: {ok: false, outcome: 'invalid', message: 'freeModels.test.invalid', masked: 'sk-••••cdef'},
  });
  await cena.metodos.opencodeAuthFileUse();
  assert.deepEqual(cena.logs, [
    {area: 'opencode', level: 'info', msg: 'teste da chave: invalid'},
  ]);
});


/* ---- opencode-providers-host.cjs:54 (host de provedores) ---- */

const TENTATIVA_OAUTH = {
  data: {attemptID: 'con_1', url: 'https://exemplo.test/auth?code=segredo-sintetico', instructions: 'Entre no navegador', mode: 'auto', time: {created: 1000, expires: 601000}},
};

test('logs 1.5.3 provedores: lista não lida por HTTP grava opencode/info com status e motivo', async () => {
  const cena = montarProvedores({tutorLigado: true, tutorHttp: async () => ({status: 401, payload: null})});
  const lista = await cena.metodos.opencodeProviders();
  assert.equal(lista.state, 'server');
  assert.deepEqual(cena.logs, [
    {area: 'opencode', level: 'info', msg: 'provedores não lidos: server HTTP 401'},
  ]);
});

test('logs 1.5.3 provedores: falha de transporte ao listar grava outcome e safeReason', async () => {
  const cena = montarProvedores({
    tutorLigado: true,
    tutorHttp: async () => {
      throw Object.assign(new Error('falha sintética de rede'), {code: 'ECONNREFUSED'});
    },
  });
  const lista = await cena.metodos.opencodeProviders();
  assert.equal(lista.state, 'unreachable');
  assert.deepEqual(cena.logs, [
    {area: 'opencode', level: 'info', msg: 'provedores não lidos: port falha sintética de rede'},
  ]);
  const tempo = montarProvedores({
    tutorLigado: true,
    tutorHttp: async () => {
      throw Object.assign(new Error('demorou'), {code: 'timeout'});
    },
  });
  await tempo.metodos.opencodeProviders();
  assert.deepEqual(tempo.logs, [
    {area: 'opencode', level: 'info', msg: 'provedores não lidos: timeout demorou'},
  ]);
});

test('logs 1.5.3 provedores: login OAuth aberto grava opencode/info sem URL nem token', async () => {
  const cena = montarProvedores({
    tutorLigado: true,
    tutorHttp: async (metodo, rota) => {
      if (metodo === 'POST' && rota === '/api/integration/openai/connect/oauth') return {status: 200, payload: TENTATIVA_OAUTH};
      return {status: 200, payload: {data: []}};
    },
  });
  const resultado = await cena.metodos.opencodeProviderLoginStart({integrationID: 'openai', methodID: 'device'});
  assert.equal(resultado.ok, true);
  assert.equal(resultado.kind, 'oauth');
  assert.deepEqual(cena.logs, [
    {area: 'opencode', level: 'info', msg: 'login openai por device: tentativa aberta'},
  ]);
  assert.ok(!JSON.stringify(cena.logs).includes('segredo-sintetico'), 'URL de autorização não entra no log');
});

test('logs 1.5.3 provedores: login por chave completo grava opencode/info', async () => {
  const ok = montarProvedores({
    tutorLigado: true,
    tutorHttp: async (metodo, rota) => {
      if (metodo === 'POST' && rota === '/api/integration/openai/connect/key') return {status: 204, payload: null};
      return {status: 200, payload: {data: []}};
    },
  });
  const resultado = await ok.metodos.opencodeProviderLoginStart({integrationID: 'openai', key: 'sk-nao-pode-ir-ao-log-123456'});
  assert.equal(resultado.ok, true);
  assert.deepEqual(ok.logs, [
    {area: 'opencode', level: 'info', msg: 'login openai por chave: completo'},
  ]);
  assert.ok(!JSON.stringify(ok.logs).includes('sk-nao-pode-ir-ao-log-123456'), 'chave não entra no log');
});

test('logs 1.5.3 provedores: falha ao religar depois do login grava opencode/info', async () => {
  const cena = montarProvedores({
    tutorLigado: true,
    relinkTutor: async () => { throw new Error('ponte ocupada'); },
    tutorHttp: async (metodo, rota) => {
      if (metodo === 'POST' && rota === '/api/integration/openai/connect/key') return {status: 204, payload: null};
      return {status: 200, payload: {data: []}};
    },
  });
  const resultado = await cena.metodos.opencodeProviderLoginStart({integrationID: 'openai', key: 'sk-teste-sintetico-0123456789abcdef'});
  assert.equal(resultado.ok, true);
  assert.equal(resultado.relinked, false);
  assert.deepEqual(cena.logs, [
    {area: 'opencode', level: 'info', msg: 'login openai por chave: completo'},
    {area: 'opencode', level: 'info', msg: 'religação depois do login falhou: ponte ocupada'},
  ]);
});

test('logs 1.5.3 provedores: login OAuth completo no status grava opencode/info', async () => {
  const cena = montarProvedores({
    tutorLigado: true,
    tutorHttp: async (metodo, rota) => {
      if (metodo === 'POST' && rota === '/api/integration/openai/connect/oauth') return {status: 200, payload: TENTATIVA_OAUTH};
      if (metodo === 'GET' && rota === '/api/integration/openai/connect/oauth/con_1') return {status: 200, payload: {data: {status: 'complete'}}};
      return {status: 200, payload: {data: []}};
    },
  });
  await cena.metodos.opencodeProviderLoginStart({integrationID: 'openai', methodID: 'device'});
  cena.logs.length = 0;
  const status = await cena.metodos.opencodeProviderLoginStatus({attemptID: 'con_1'});
  assert.equal(status.status, 'complete');
  assert.deepEqual(cena.logs, [
    {area: 'opencode', level: 'info', msg: 'login openai: completo'},
  ]);
});

test('logs 1.5.3 provedores: estado do login não lido grava outcome e safeReason', async () => {
  let falhar = false;
  const cena = montarProvedores({
    tutorLigado: true,
    tutorHttp: async (metodo, rota) => {
      if (metodo === 'POST' && rota === '/api/integration/openai/connect/oauth') return {status: 200, payload: TENTATIVA_OAUTH};
      if (metodo === 'GET' && falhar) throw Object.assign(new Error('recusou'), {code: 'ECONNREFUSED'});
      return {status: 200, payload: {data: []}};
    },
  });
  await cena.metodos.opencodeProviderLoginStart({integrationID: 'openai', methodID: 'device'});
  cena.logs.length = 0;
  falhar = true;
  const status = await cena.metodos.opencodeProviderLoginStatus({attemptID: 'con_1'});
  assert.equal(status.status, 'failed');
  assert.deepEqual(cena.logs, [
    {area: 'opencode', level: 'info', msg: 'estado do login openai não lido: port recusou'},
  ]);
});

test('logs 1.5.3 provedores: código OAuth concluído grava opencode/info', async () => {
  const cena = montarProvedores({
    tutorLigado: true,
    tutorHttp: async (metodo, rota) => {
      if (metodo === 'POST' && rota === '/api/integration/openai/connect/oauth') return {status: 200, payload: TENTATIVA_OAUTH};
      if (metodo === 'POST' && rota === '/api/integration/openai/connect/oauth/con_1/complete') return {status: 200, payload: {}};
      return {status: 200, payload: {data: []}};
    },
  });
  await cena.metodos.opencodeProviderLoginStart({integrationID: 'openai', methodID: 'device'});
  cena.logs.length = 0;
  const completo = await cena.metodos.opencodeProviderLoginComplete({attemptID: 'con_1', code: 'codigo-sintetico'});
  assert.equal(completo.ok, true);
  assert.deepEqual(cena.logs, [
    {area: 'opencode', level: 'info', msg: 'login openai: código concluído'},
  ]);
  assert.ok(!JSON.stringify(cena.logs).includes('codigo-sintetico'), 'código não entra no log');
});

test('logs 1.5.3 provedores: cancelamento confirmado e sem resposta gravam opencode/info', async () => {
  const ok = montarProvedores({
    tutorLigado: true,
    tutorHttp: async (metodo, rota) => {
      if (metodo === 'POST' && rota === '/api/integration/openai/connect/oauth') return {status: 200, payload: TENTATIVA_OAUTH};
      if (metodo === 'DELETE') return {status: 200, payload: null};
      return {status: 200, payload: {data: []}};
    },
  });
  await ok.metodos.opencodeProviderLoginStart({integrationID: 'openai', methodID: 'device'});
  ok.logs.length = 0;
  await ok.metodos.opencodeProviderLoginCancel({attemptID: 'con_1'});
  assert.deepEqual(ok.logs, [
    {area: 'opencode', level: 'info', msg: 'login openai: cancelado'},
  ]);
  const semResposta = montarProvedores({
    tutorLigado: true,
    tutorHttp: async (metodo, rota) => {
      if (metodo === 'POST' && rota === '/api/integration/openai/connect/oauth') return {status: 200, payload: TENTATIVA_OAUTH};
      if (metodo === 'DELETE') throw Object.assign(new Error('sem resposta'), {code: 'timeout'});
      return {status: 200, payload: {data: []}};
    },
  });
  await semResposta.metodos.opencodeProviderLoginStart({integrationID: 'openai', methodID: 'device'});
  semResposta.logs.length = 0;
  await semResposta.metodos.opencodeProviderLoginCancel({attemptID: 'con_1'});
  assert.deepEqual(semResposta.logs, [
    {area: 'opencode', level: 'info', msg: 'login openai: cancelamento sem resposta (timeout)'},
  ]);
});

test('logs 1.5.3 provedores: falha ao começar o login grava outcome e safeReason', async () => {
  const cena = montarProvedores({
    tutorLigado: true,
    tutorHttp: async () => {
      throw Object.assign(new Error('porta fechada'), {code: 'ECONNREFUSED'});
    },
  });
  const resultado = await cena.metodos.opencodeProviderLoginStart({integrationID: 'openai', methodID: 'device'});
  assert.equal(resultado.ok, false);
  assert.deepEqual(cena.logs, [
    {area: 'opencode', level: 'info', msg: 'login openai falhou: port porta fechada'},
  ]);
});
