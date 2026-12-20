// @ts-check
/* Followup R12 + S1 (tutor desligado): sem SUMMA_NATIVO_TUTOR_FAKE a config
   não liga o tutor; cada método do S1 responde/refusa com o texto catalogado
   fiel (1.5.3), e os stubs sem dono do inventário R12 viram comportamento
   real pequeno ou stub nomeado logado — nunca silêncio nem TypeError cru.
   O invoke do Tauri é fakeado pelo __TAURI_INTERNALS__ (harness do casca-shim). */
import test from 'node:test';
import assert from 'node:assert/strict';
import zlib from 'node:zlib';

const XML_CADERNO = [
  '<xournal><metadata/><page width="600" height="800">',
  '<background type="solid" color="#ffffffff" style="plain"/>',
  '<layer><text x="10" y="20" size="12">Ola&apos;caderno</text></layer></page>',
  '<page width="600" height="800"><background type="solid" color="#ffffffff" style="plain"/>',
  '<layer><text x="10" y="20" size="12">segunda</text></layer></page></xournal>',
].join('');
const GZ_CADERNO = zlib.gzipSync(Buffer.from(XML_CADERNO, 'utf8'));

/** @type {string[][]} */
const comandos = [];
let abrirCaminhoFalha = false;
/* Estado + descritor servidos pelo fake (null = sem estado, como nos demais
   testes); o teste do boot desligado liga e desliga. */
let estadoSrv = null;
/** @type {Map<string, string>} */
const conversasSrv = new Map();
/* Forma inválida (sem `config`/`existe`): os testes de boot deste arquivo
   ficam no modo legado; o teste do openXournal define a ConfigLida real. */
let configLer = {};

globalThis.window = globalThis;
globalThis.location = {search: '', href: 'tauri://localhost/casca.html'};
globalThis.__TAURI_INTERNALS__ = {
  invoke: async (/** @type {string} */ comando, /** @type {any} */ args) => {
    comandos.push([comando, args]);
    switch (comando) {
      case 'casca_config': return {dir: '/tmp/casca-r12f', estadoJson: estadoSrv, platform: 'darwin', capturarDisponivel: true};
      case 'casca_gravar_estado': estadoSrv = String(args?.estadoJson ?? '{}'); return undefined;
      case 'casca_conversa_ler': return conversasSrv.get(String(args?.nome || '')) ?? null;
      case 'casca_conversa_gravar':
        conversasSrv.set(String(args?.nome || ''), String(args?.texto || ''));
        return `/tmp/casca-r12f/conversations/${String(args?.nome || '')}`;
      case 'casca_conversa_turno_ler': return null;
      case 'casca_conversa_turno_remover': return false;
      case 'casca_config_ler': return configLer;
      case 'casca_abrir_caminho':
        if (abrirCaminhoFalha) throw new Error('open: caminho recusado pelo sistema');
        return undefined;
      case 'casca_xopp_canonico':
      case 'casca_caminho_real': return args?.caminho;
      case 'casca_escolher': return {caminho: '/tmp/caderno.xopp', nativo: true};
      case 'casca_stat_simples': return {tamanho: GZ_CADERNO.length, mtimeMs: 0, ehArquivo: true};
      case 'ler_xopp': return GZ_CADERNO.toString('base64');
      case 'casca_caderno_exportar': return 'UE5HLUZPEFRVUkE=';
      case 'casca_pdf_resolver': return null;
      case 'casca_estudo_ler': return null;
      /* D23 real: o fake devolve os snapshots fiéis desligado/erro do host. */
      case 'casca_phone_start': return {state: 'error', count: 0, seen: false, url: '', address: '', candidates: [], qr: null};
      case 'casca_phone_stop':
      case 'casca_phone_status': return {state: 'off', count: 0, seen: false, url: '', address: '', candidates: [], qr: null};
      default: return undefined;
    }
  },
};

await import('../casca-real/shim-boot.mjs');
const desk = globalThis.window.desk;

/** @param {string} trecho @returns {boolean} */
const logTem = (trecho) => globalThis.window.__deskChamadasBoot.some((/** @type {string} */ l) => l.includes(trecho));

/* Textos fiéis (pt-BR.json 1.5.3): err.opencode.notFound / recordMissing. */
const MSG_SEM_OPENCODE = 'O OpenCode não está instalado.';
const MSG_SEM_RECORD = 'O registro desta sessão está indisponível. O arquivo foi preservado; comece outra sessão.';

test('S1: connect rejeita com o texto fiel (foco, Ligar, enviar e troca voam connect)', async () => {
  await assert.rejects(() => desk.connect(), (erro) => {
    assert.equal(erro.message, MSG_SEM_OPENCODE);
    assert.ok(!/Cannot read properties/.test(erro.message), 'nada de TypeError cru de result.models');
    return true;
  });
  assert.ok(logTem('STUB desk.connect'), 'recusa nomeada no log, nunca silêncio');
});

test('S1: newSession e openSession recusam com o mesmo texto fiel (toast nomeado, sem TypeError)', async () => {
  await assert.rejects(() => desk.newSession({}), (e) => e.message === MSG_SEM_OPENCODE);
  await assert.rejects(() => desk.openSession('/tmp/sessao-sintetica.jsonl'), (e) => e.message === MSG_SEM_OPENCODE);
});

test('S1: settings rejeita com o texto fiel (troca de modelo toasta; o refresh segue silencioso no chamador)', async () => {
  await assert.rejects(() => desk.settings({model: 'opencode/gpt-5'}), (e) => e.message === MSG_SEM_OPENCODE);
});

test('S1: prompt respondido {sent:false} fiel mesmo inalcançável (envio conecta antes)', async () => {
  const r = await desk.prompt({text: 'olá', refs: []});
  assert.deepEqual(r, {sent: false, retryable: true, error: MSG_SEM_OPENCODE});
});

test('S1: conversations devolve a lista local fiel (vazia sem loja)', async () => {
  assert.deepEqual(await desk.conversations(), []);
});

test('S1: exportChat rejeita com o recordMissing fiel em vez de silêncio', async () => {
  await assert.rejects(() => desk.exportChat(), (/** @type {Error} */ e) => {
    assert.equal(e.message, MSG_SEM_RECORD);
    return true;
  });
});

test('S1: sidechatPrompt recusa {sent:false,error} fiel; sidechatOpen abre painel vazio logado', async () => {
  const r = await desk.sidechatPrompt({id: 'sc-1', text: 'olá'});
  assert.equal(r.sent, false);
  assert.equal(r.error, MSG_SEM_OPENCODE);
  assert.deepEqual(await desk.sidechatOpen({refs: []}), {});
});

test('S1: connectCancel desligado devolve false fiel (sem tentativa em voo)', async () => {
  assert.equal(await desk.connectCancel(), false);
});

test('readNotebookPage: payload inválido rejeita no formato fiel antes de ler disco', async () => {
  await assert.rejects(
    () => desk.readNotebookPage({caminho: '', pagina: 0}),
    /notebook-page-read: recebido .*esperado \{caminho: string, pagina: número inteiro ≥ 1\}/,
  );
});

test('readNotebookPage: página real do caderno autorizado devolve {image}', async () => {
  await desk.init();
  assert.equal(await desk.pickXopp(), '/tmp/caderno.xopp');
  const r = await desk.readNotebookPage({caminho: '/tmp/caderno.xopp', pagina: 2});
  assert.equal(r.image, 'UE5HLUZPEFRVUkE=');
  assert.ok(logTem('REAL desk.readNotebookPage'));
  await assert.rejects(
    () => desk.readNotebookPage({caminho: '/tmp/caderno.xopp', pagina: 9}),
    /page does not exist: received 9; expected between 1 and 2/,
  );
});

test('phone: start/stop/status devolvem o snapshot fiel desligado/erro, logados', async () => {
  /* Rebase D23: o stub virou o host real da Foto do celular
     (`phone-shim.mjs` sobre `casca_phone_*`) — snapshot fiel, log REAL. */
  const base = {count: 0, seen: false, url: '', address: '', candidates: [], qr: null};
  assert.deepEqual(await desk.phoneStart({}), {...base, state: 'error'});
  assert.deepEqual(await desk.phoneStop(), {...base, state: 'off'});
  assert.deepEqual(await desk.phoneStatus(), {...base, state: 'off'});
  assert.ok(logTem('REAL desk.phoneStart'));
  assert.ok(logTem('REAL desk.phoneStop'));
});

test('openXournal: abre o alvo resolvido via comando Rust; falha vira launchFailed fiel', async () => {
  await desk.openXournal();
  assert.ok(comandos.some(([c, a]) => c === 'casca_abrir_caminho' && a?.caminho === '/Applications/Xournal++.app'));
  assert.ok(logTem('REAL desk.openXournal'));
  abrirCaminhoFalha = true;
  try {
    await assert.rejects(() => desk.openXournal(), /Não foi possível abrir o Xournal\+\+ \(.*\)\. O caminho nas Configurações deve apontar para o executável do Xournal\+\+; recebido \/Applications\/Xournal\+\+\.app\./);
  } finally { abrirCaminhoFalha = false; }
  configLer = {existe: true, config: {xournalPath: '/opt/Xournal++.app'}, vault_existe: false};
  await desk.openXournal();
  assert.ok(comandos.some(([c, a]) => c === 'casca_abrir_caminho' && a?.caminho === '/opt/Xournal++.app'));
  configLer = {};
});

test('ambitusInk: status desligado fiel, set recusa nomeada sem ponte e valida payload', async () => {
  /* Rebase-prep B.11 Ambitus GUI sobre a mainline: o stub D27 foi
     substituído pela ponte real (ambitus-shim); sem transporte ligado no
     harness, o status segue desligado fiel e o set recusa `no-model`,
     agora logados como REAL (nunca STUB). */
  assert.deepEqual(await desk.ambitusInkStatus(), {enabled: false, reason: null});
  assert.ok(logTem('REAL desk.ambitusInkStatus'));
  assert.deepEqual(await desk.ambitusInkSet({on: true}), {ok: false, reason: 'no-model'});
  assert.deepEqual(await desk.ambitusInkSet({on: false}), {ok: true});
  await assert.rejects(() => desk.ambitusInkSet({}), /ambitus-ink-set: recebido .*esperado \{on: boolean\}/);
});

test('components (D29 real): produtor do Sobre devolve as linhas do bundle, nunca o stub', async () => {
  /* Rebase reprep2 sobre a mainline d6a2642: o stub {rows:[]} do followup
     R12 foi substituído pelo produtor real da fatia D29
     (atualizador-componentes-shim + comandos casca_* de sobre.rs) — nunca
     o stub. Com o invoke fakeado sem os comandos do atualizador, as linhas
     degradam para desconhecido nomeado, como na fiel sem fato. */
  const r = await desk.components({manual: false});
  assert.deepEqual(r.rows.map((/** @type {any} */ l) => l.id), ['opencode', 'xournal']);
  for (const linha of r.rows) {
    assert.deepEqual(Object.keys(linha).sort(), ['canUpdate', 'hint', 'id', 'label', 'latest', 'link', 'linkLabel', 'note', 'state', 'version']);
    assert.equal(linha.canUpdate, false);
    assert.equal(linha.state, 'unknown');
  }
  assert.ok(logTem('REAL desk.components'));
});

test('linkConfirmRespond (R7 real): id desconhecido ou ausente devolve o stale fiel', async () => {
  /* Rebase S1 sobre a mainline: o stub D25 foi substituído pelo host real
     da R7 (link-confirm-shim); sem pedido pendente, desconhecido e sem id
     são ambos `stale`, sem lançar. */
  assert.deepEqual(await desk.linkConfirmRespond({id: 'l-1', ok: true}), {ok: false, stale: true});
  assert.deepEqual(await desk.linkConfirmRespond({ok: true}), {ok: false, stale: true});
  assert.ok(logTem('REAL desk.linkConfirmRespond'));
});

test('quadroOpenFromCourse (R9 real): id inválido rejeita no texto fiel; peça ausente rejeita nomeado', async () => {
  /* Rebase S1 sobre a mainline: o stub D26 foi substituído pela
     implementação real da R9 (quadro-abrir-shim) — nunca o stub. */
  await assert.rejects(() => desk.quadroOpenFromCourse('peça-1'), /Peça inválida: recebi .*esperado act-…/);
  await assert.rejects(
    () => desk.quadroOpenFromCourse('act-1a2b3c'),
    (/** @type {Error} */ e) => /não está nesta sessão|Abrir no quadro só vale/.test(e.message),
  );
});

test('boot desligado: sessões vêm da loja e Conferir nasce disponível (fiel 1.5.3)', async () => {
  /* Sem o fake o tutor está desligado: o cabeçalho fiel mostra a sessão
     guardada com data (loja de conversas), não o "Sessão" vazio; e o
     Conferir nasce disponível pela captura do SO mesmo com o tutor
     desligado — `captureAvailable() = windowCaptureAvailable() ||
     ambitusLinked()` (`desk/src/boot-host.mts:239,244`; initialData
     `desk/course-state-host.cjs:267`), com `capturarDisponivel=true`
     neste fake. */
  const U = 'cdcdcdcd-cdcd-4dcd-8dcd-cdcdcdcdcdcd';
  const caminho = `/tmp/casca-r12f/conversations/opencode-${U}.json`;
  const started = 1797346800000;
  estadoSrv = JSON.stringify({
    courseId: 'curso-b1', activeCourseId: 'curso-b1', session: caminho,
    courseStates: {'curso-b1': {session: caminho, sessions: [{path: caminho, started, preview: ''}]}},
  });
  conversasSrv.set(`opencode-${U}.json`, JSON.stringify({
    schemaVersion: 1, engine: 'opencode', id: U, nativeSessionId: 'ses_local_1',
    nativeEstablished: true, courseId: 'curso-b1', started, preview: '', messages: [],
  }));
  const deskAnterior = globalThis.window.desk;
  const chamadasAnteriores = globalThis.window.__deskChamadasBoot;
  try {
    await import('../casca-real/shim-boot.mjs?boot-desligado');
    const deskNovo = globalThis.window.desk;
    const antes = (globalThis.window.__deskChamadasBoot || []).length;
    /** @type {Array<any>} */
    const capturas = [];
    deskNovo.onCaptureAvailability((/** @type {any} */ dado) => capturas.push(dado));
    const dados = await deskNovo.init();
    assert.equal(dados.session, caminho);
    assert.equal(dados.sessions.length, 1);
    assert.equal(dados.sessions[0].started, started);
    assert.equal(dados.captureAvailable, true);
    assert.equal(dados.windowCaptureAvailable, true);
    assert.equal(dados.ambitusLinked, false);
    assert.ok(capturas.some((d) => d.captureAvailable === true && d.windowCaptureAvailable === true && d.ambitusLinked === false),
      'onCaptureAvailability do boot desligado leva captureAvailable=true da captura do SO');
    const novas = (globalThis.window.__deskChamadasBoot || []).slice(antes);
    assert.ok(novas.some((linha) => typeof linha === 'string' && linha.includes('desk.onCaptureAvailability "captureAvailable=true ambitusLinked=false"')),
      'log REAL do boot desligado registra captureAvailable=true');
    const config = await deskNovo.getConfig();
    assert.equal(config.captureAvailable, true);
  } finally {
    globalThis.window.desk = deskAnterior;
    globalThis.window.__deskChamadasBoot = chamadasAnteriores;
    estadoSrv = null;
    conversasSrv.clear();
  }
});

test('ouvintes sem produtor: registrar loga STUB nomeado em cada canal (nunca silêncio)', () => {
  /* `onLinkConfirm` saiu da lista no rebase: é REAL desde a R7 (dispara no
     clique do applet), não mais um ouvinte sem produtor. Pelo mesmo
     motivo saem `onAmbitusPage`/`onAmbitusPageThumb` no rebase-prep B.11
     Ambitus GUI: a ponte real escuta os dois canais (emitem pela lista
     viva do boot), não são mais ouvintes sem produtor. `onPhoneEvent`
     saiu no rebase D23: é REAL (canal `phone-event` do host do celular). */
  for (const canal of ['onTutorMaterial']) {
    const antes = globalThis.window.__deskChamadasBoot.length;
    const cancelar = desk[canal](() => {});
    const novas = globalThis.window.__deskChamadasBoot.slice(antes).join('\n');
    assert.ok(novas.includes(`STUB desk.${canal}`), `${canal} logado: ${novas}`);
    assert.equal(typeof cancelar, 'function');
  }
});
