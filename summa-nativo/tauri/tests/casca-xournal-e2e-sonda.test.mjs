// @ts-check
/* xournal-e2e: a sonda `xournale2e` prova o fluxo Conferir ponta a
   ponta no app real (botão #check → captura Rust → bandeja → envio ao
   provedor real). Aqui só a fiação (allowlist Rust + dispatch + guarda
   de custo zero/imagem antes do envio + artefato); o gesto em janela é
   provado pelas capturas de `capturas-xournal-e2e/` e pelo
   RESULTADO-XOURNAL-E2E.md. */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

import {criarMetodosTutor} from '../casca-real/apoio-shim.mjs';
import {modoDeProvaAceito} from './apoio-modos-prova.mjs';

test('sonda xournale2e: Rust aceita o modo, shim despacha e o artefato carrega a sonda', () => {
  assert.ok(modoDeProvaAceito('xournale2e'), 'lado_prova_de aceita xournale2e');
  const shim = fs.readFileSync(new URL('../casca-real/shim-boot.mjs', import.meta.url), 'utf8');
  assert.match(shim, /modo === 'xournale2e'/, 'o dispatch chama a sonda xournale2e');
  assert.match(shim, /sondarProvaXournalE2e/, 'a sonda existe no shim');
  assert.match(shim, /querySelector\('#check'\)/, 'a sonda clica o botão real do Conferir');
  assert.match(shim, /guarda sintetica visivel=/, 'a sonda guarda a matéria sintética antes de entregar');
  assert.match(shim, /custoZero/, 'a sonda exige custo zero provado antes de enviar');
  assert.match(shim, /lerCatalogoTutor\(true, \{forcar: true\}\)/, 'a sonda lê o catálogo completo do seletor (refresh forçado como abrir o popover)');
  assert.match(shim, /xournal\.png/, 'a sonda confere o chip da captura do Xournal++');
  assert.match(shim, /capturarDisponivel: \(\) => configCasca\?\.capturarDisponivel === true \|\| ponteAmbitus\.linked\(\)/, 'o shim passa a disponibilidade real de captura ao tutor');
  assert.match(shim, /article\.message\.assistant \.body/, 'a sonda exige o token na bolha final do assistente (não no raciocínio)');
  assert.match(shim, /!turnoOcupado\(\) && \/7429\/\.test/, 'a sonda espera o turno liquidar (#stop oculto) antes de declarar resposta');
  const fiel = fs.readFileSync(new URL('../scripts/provar-fiel-xournal-e2e.mjs', import.meta.url), 'utf8');
  assert.match(fiel, /article\.message\.assistant \.body/, 'a fiel também espera a bolha final do assistente');
  assert.match(fiel, /parar && !parar\.hidden/, 'a fiel espera o turno liquidar (#stop oculto)');
  const cascaHtml = fs.readFileSync(new URL('../casca.html', import.meta.url), 'utf8');
  assert.match(cascaHtml, /sondaXournalE2e/, 'bloco embutido carrega a sonda xournale2e');
});

/**
 * Tutor real mínimo com a loja em memória e a disponibilidade injetada.
 * @param {boolean} disponivel @returns {ReturnType<typeof criarMetodosTutor>}
 */
function tutorComCaptura(disponivel) {
  /** @type {string | null} */
  let lojaJson = JSON.stringify({
    counter: 1, current: 'ses_1', selecao: null, resumos: {},
    sessions: [{id: 'ses_1', path: 'tutor/ses_1', label: 'Conversa 1', preview: '', started: 1, engine: 'opencode', origin: 'mesa', model: '', instruida: true}],
  });
  return criarMetodosTutor({
    tutorLigado: () => true,
    registrarReal: () => {},
    registrarChamada: () => {},
    stubNomeado: () => async () => undefined,
    garantirTutor: async () => {},
    tutorHttp: async (/** @type {string} */ metodo, /** @type {string} */ rota, /** @type {any} */ corpo) => {
      if (metodo === 'GET' && rota.includes('/message')) return {status: 200, payload: {data: []}};
      if (metodo === 'POST' && rota === '/api/session') return {status: 200, payload: {data: {id: corpo?.id || 'ses_1'}}};
      return {status: 200, payload: {data: {id: 'ses_1'}}};
    },
    lerCatalogoTutor: async () => [],
    selecaoCorrenteTutor: async () => null,
    definirSelecaoTutor: async () => {},
    niveisTutor: () => [],
    estadoTutor: () => ({}),
    usoTutor: async () => null,
    metaTutor: () => ({}),
    tradutorTutor: {},
    emitirParaRenderer: () => {},
    invoke: async (/** @type {string} */ comando, /** @type {any} */ args) => {
      if (comando === 'casca_estudo_ler') return lojaJson;
      if (comando === 'casca_estudo_gravar') { lojaJson = args.texto; return undefined; }
      if (comando === 'casca_tutor_pasta_conversa') return `/tmp/casca-teste-xournal-e2e/runtime/opencode-workspaces/${args.id}`;
      return undefined;
    },
    tutorBinario: () => '',
    dirCasca: () => '/tmp/casca-teste-xournal-e2e',
    sessaoAtualTutor: async () => null,
    trocarSessaoAtual: () => {},
    capasDeSessao: () => [],
    capturarDisponivel: () => disponivel,
  });
}

test('connect/openSession/newSession devolvem captureAvailable real (nunca false fixo que desliga o Conferir)', async () => {
  for (const disponivel of [true, false]) {
    const metodos = tutorComCaptura(disponivel);
    assert.equal((await metodos.connect()).captureAvailable, disponivel, `connect com disponível=${disponivel}`);
    assert.equal((await metodos.openSession('tutor/ses_1')).captureAvailable, disponivel, `openSession com disponível=${disponivel}`);
    assert.equal((await metodos.newSession({})).captureAvailable, disponivel, `newSession com disponível=${disponivel}`);
  }
});

test('connect simultâneo compartilha o voo: uma sessão só, mesmo conversationId para os eventos', async () => {
  let lojaJson = JSON.stringify({counter: 0, current: '', sessions: [], selecao: null, resumos: {}});
  /** @type {string[]} */
  const criadas = [];
  /** @type {string[]} */
  const trocas = [];
  const metodos = criarMetodosTutor({
    tutorLigado: () => true,
    tutorReal: () => true,
    registrarReal: () => {},
    registrarChamada: () => {},
    stubNomeado: () => async () => undefined,
    garantirTutor: async () => { await new Promise((r) => setTimeout(r, 20)); },
    tutorHttp: async (/** @type {string} */ metodo, /** @type {string} */ rota) => {
      if (metodo === 'POST' && rota === '/api/session') {
        await new Promise((r) => setTimeout(r, 60));
        const id = `ses_conc_${criadas.length + 1}`;
        criadas.push(id);
        return {status: 200, payload: {data: {id}}};
      }
      if (metodo === 'GET' && rota.includes('/message')) return {status: 200, payload: {data: []}};
      return {status: 200, payload: {}};
    },
    lerCatalogoTutor: async () => [],
    selecaoCorrenteTutor: async () => null,
    definirSelecaoTutor: async () => {},
    niveisTutor: () => [],
    estadoTutor: () => ({}),
    usoTutor: async () => null,
    metaTutor: () => ({}),
    tradutorTutor: {},
    emitirParaRenderer: () => {},
    invoke: async (/** @type {string} */ comando, /** @type {any} */ args) => {
      if (comando === 'casca_estudo_ler') return lojaJson;
      if (comando === 'casca_estudo_gravar') { lojaJson = args.texto; return undefined; }
      if (comando === 'casca_tutor_pasta_conversa') return `/tmp/casca-teste-concorrente/runtime/opencode-workspaces/${args.id}`;
      return undefined;
    },
    tutorBinario: () => '',
    dirCasca: () => '/tmp/casca-teste-concorrente',
    sessaoAtualTutor: async () => null,
    trocarSessaoAtual: (/** @type {any} */ descritor) => { trocas.push(String(descritor?.id || '')); },
    capasDeSessao: () => [],
  });
  const [um, dois] = await Promise.all([metodos.connect(), metodos.connect()]);
  assert.equal(criadas.length, 1, 'dois connects simultâneos fazem um único POST /api/session');
  assert.equal(um.session, dois.session, 'os dois callers recebem a mesma sessão');
  const sessaoId = um.session.slice('tutor/'.length);
  assert.match(sessaoId, /^[0-9a-f-]{36}$/, 'sessão = tutor/<UUID do descritor>');
  assert.deepEqual(trocas, [sessaoId], 'a sessão corrente dos eventos é a mesma do renderer');
  const lojaFinal = JSON.parse(lojaJson);
  assert.equal(lojaFinal.sessions.length, 1, 'a loja guarda uma sessão só');
  assert.equal(lojaFinal.sessions[0].nativeSessionId, 'ses_conc_1', 'o ses_ do servidor fica em nativeSessionId');
});
