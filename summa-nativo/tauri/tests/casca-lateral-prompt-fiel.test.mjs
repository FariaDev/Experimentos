// @ts-check
/* Prompt de sistema/base do chat lateral OpenCode como a fiel 1.5.3: a fiel
   usa o MESMO `openCodePrompt` da principal com `sidechat:true`
   (`desk/src/agents/desk-prompts.cjs:182-186`, chamado por
   `tutor-engine-host.cjs:257-260`), publica no canal de instruções da sessão
   depois do MCP e do admit (`opencode-adapter.cjs:171-189,233-239`) e aplica
   `mcpUnavailableNote` no `tutorPrompt` (`:222-229`), com republicação quando
   o MCP muda de disponibilidade (`opencode-mcp-recovery.cjs:25-38`). Aqui o
   shim-boot real roda contra o serve fake em memória por rota. */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import {ajudantes, nucleos} from '../casca-real/nucleos-casca.mjs';
import {instrucoesCompletasTutor, montarInstrucoesTutor} from '../casca-real/instrucoes-tutor.mjs';

const PROMPT_LATERAL_FIEL = 'Este chat lateral só lê e busca nos PDFs, lista materiais, calcula e mostra quiz/perguntas com mesa_quiz/mesa_perguntar: não mostra quadro nem figura.';
const ABERTURA_PROMPT = 'Você é o tutor da Summa:';
const MOTOR_OPENCODE = 'Quando a resposta depender de uma página de PDF, use mesa_ler_pdf. Para achar um exercício, uma definição, um tema ou uma página, use mesa_buscar_material antes de varrer a aula com mesa_ler_pdf.';
const PERFIL_FIEL = [{name: 'TUTOR.md', text: 'Você é um tutor atento às fontes.'}];
const NOTA_PT = JSON.parse(fs.readFileSync(new URL('../casca-real/src/locales/pt-BR.json', import.meta.url), 'utf8'))['opencode.mcp.unavailableTutor'];
const NOTA_EN = JSON.parse(fs.readFileSync(new URL('../casca-real/src/locales/en.json', import.meta.url), 'utf8'))['opencode.mcp.unavailableTutor'];

test('instruções do lateral: mesmo montador openCodePrompt com sidechat:true (só base + motor + sessão lateral + perfil)', async () => {
  const texto = instrucoesCompletasTutor({
    profile: PERFIL_FIEL, sidechat: true, tutorLanguage: 'en', writingApp: 'Xournal++', web: true, review: false,
  });
  assert.ok(texto.startsWith(`${ABERTURA_PROMPT} o aluno estuda com os PDFs do curso e resolve à mão no Xournal++, ao lado.`),
    'base do desk com o programa do Conferir');
  assert.ok(texto.includes('Responda em inglês, a língua que o aluno escolheu para o tutor, mesmo que ele escreva ou estude em outra.'));
  assert.ok(texto.includes('Gráfico de função, pontos ou retas vai na cerca `plot`'), 'regra da figura da base');
  assert.ok(texto.includes(`${MOTOR_OPENCODE}\n\n${PROMPT_LATERAL_FIEL}`), 'motor + texto lateral exato da fiel');
  assert.ok(texto.endsWith(`\n\nTUTOR.md\n${PERFIL_FIEL[0].text}`), 'perfil depois da sessão, como withProfile');
  assert.equal(texto.includes('Cite um PDF como'), false, 'sem citação/ofertas da sessão principal');
  assert.equal(texto.includes('Além do texto, você pode oferecer:'), false);
  assert.equal(texto.includes('A busca na web está ligada'), false, 'regra da web só na principal (desk-prompts.cjs:184)');

  /** @type {Array<[string, any]>} */
  const chamadas = [];
  const montado = await montarInstrucoesTutor({
    sidechat: true, tutorLanguage: 'follow', writingApp: '', courseId: 'curso-b1', courseDir: '', vaultPath: '',
    invoke: async (comando, args) => { chamadas.push([comando, args]); return PERFIL_FIEL; },
  });
  assert.deepEqual(chamadas[0], ['casca_tutor_perfil', {courseId: 'curso-b1', courseDir: '', vaultPath: ''}]);
  assert.ok(montado.includes(`\n\n${PROMPT_LATERAL_FIEL}\n\nTUTOR.md\n${PERFIL_FIEL[0].text}`));
  assert.equal(montado.includes('Além do texto, você pode oferecer:'), false);
});

const dirBase = fs.mkdtempSync(path.join(os.tmpdir(), 'casca-lateral-prompt-'));
const RAIZ_WORKSPACES = path.join(dirBase, 'runtime', 'opencode-workspaces');
const MODELOS_HTTP = {data: [
  {id: 'visao', providerID: 'pago', name: 'Visão Paga', capabilities: {input: ['text']}, cost: [{input: 1, output: 2}], variants: [{id: 'high'}]},
]};

/** @type {Array<{metodo: string, rota: string, corpo: any}>} */
const chamadasTutor = [];
/** @type {Array<{sessao: string, chave: string, valor: string}>} */
const instrucoesPublicadas = [];
/** @type {Map<string, string>} */
const estudo = new Map();
/** @type {Map<string, {config: any, status: string}>} */
const mcpPorPasta = new Map();
/** @type {Set<string>} pastas cujo MCP nunca conecta */
const mcpSempreFalhoPorPasta = new Set();
let falharInstrucoes = false;
let contadorServe = 0;

/** @param {string} rota @returns {{caminho: string, pasta: string}} */
function partesDaRota(rota) {
  const [caminho, consulta = ''] = String(rota || '').split('?');
  return {caminho, pasta: new URLSearchParams(consulta).get('location[directory]') || ''};
}

/** @param {string} metodo @param {string} rota @param {string | null} corpoTexto */
function tutorHttpFake(metodo, rota, corpoTexto) {
  /** @type {any} */
  let corpo = null;
  try { corpo = corpoTexto ? JSON.parse(corpoTexto) : null; } catch { corpo = null; }
  const {caminho, pasta} = partesDaRota(rota);
  chamadasTutor.push({metodo, rota, corpo});
  if (metodo === 'PUT' && caminho === '/api/experimental/mcp/mesa') {
    mcpPorPasta.set(pasta, {config: corpo?.config || null, status: 'connected'});
    return {status: 200, payload: {data: {}}};
  }
  if (metodo === 'DELETE' && caminho === '/api/experimental/mcp/mesa') {
    mcpPorPasta.delete(pasta);
    return {status: 204, payload: null};
  }
  if (metodo === 'GET' && caminho === '/api/mcp') {
    const status = mcpSempreFalhoPorPasta.has(pasta) ? 'failed' : (mcpPorPasta.get(pasta)?.status || '');
    return {status: 200, payload: {data: status ? [{name: 'mesa', status: {status}}] : []}};
  }
  const instrucao = /^\/api\/experimental\/session\/([^/]+)\/instructions\/entries\/([^/]+)$/.exec(caminho);
  if (metodo === 'PUT' && instrucao) {
    if (falharInstrucoes) return {status: 404, payload: null};
    instrucoesPublicadas.push({
      sessao: decodeURIComponent(instrucao[1]), chave: decodeURIComponent(instrucao[2]),
      valor: String(corpo?.value?.text ?? corpo?.value ?? ''),
    });
    return {status: 204, payload: null};
  }
  if (metodo === 'POST' && caminho === '/api/session') {
    const id = typeof corpo?.id === 'string' && corpo.id ? corpo.id : `ses_servidor_${++contadorServe}`;
    return {status: 200, payload: {data: {id}}};
  }
  const casa = /^\/api\/session\/([^/]+)(\/.*)?$/.exec(caminho);
  if (casa) {
    const id = decodeURIComponent(casa[1]);
    const cauda = casa[2] || '';
    if (metodo === 'GET' && cauda === '') return {status: 200, payload: {data: {id}}};
    if (metodo === 'GET' && cauda === '/message') return {status: 200, payload: {data: []}};
    if (metodo === 'POST' && cauda === '/prompt') {
      return {status: 200, payload: {data: {type: 'user', id: String(corpo?.id || 'msg_u1'), sessionID: id}}};
    }
    if (metodo === 'POST' && cauda === '/model') return {status: 204, payload: null};
    if (metodo === 'POST' && cauda === '/interrupt') return {status: 200, payload: {}};
    return {status: 404, payload: null};
  }
  if (metodo === 'GET' && caminho === '/api/model') return {status: 200, payload: MODELOS_HTTP};
  if (metodo === 'GET' && caminho === '/api/model/default') return {status: 200, payload: {data: {id: 'visao', providerID: 'pago'}}};
  if (metodo === 'GET' && caminho === '/api/integration') return {status: 200, payload: {data: []}};
  if (metodo === 'GET' && caminho === '/api/command') return {status: 200, payload: {data: []}};
  return {status: 404, payload: null};
}

/** @param {string} comando @param {any} args */
async function invokeFake(comando, args = {}) {
  if (comando === 'casca_config') {
    return {dir: dirBase, estadoJson: JSON.stringify({
      theme: 'light', courseId: 'curso-b1', activeCourseId: 'curso-b1',
      uiLanguage: 'pt-BR', tutorLanguage: 'follow',
      modelDefault: {provider: 'pago', id: 'visao', effort: 'high'},
    }), pdf: null, medir: false,
      tutorFake: false, tutorReal: true, tutorBinario: '/fake/opencode', capturarDisponivel: true};
  }
  if (comando === 'casca_config_ler') {
    return {existe: true, vault_existe: false, config: {
      vaultPath: '', runtimePath: '', piPath: '', claudePath: '', xournalPath: '', opencodePath: '',
      courses: [{id: 'curso-b1', name: 'Cálculo', path: path.join(dirBase, 'curso-b1')}],
      hiddenCourses: [], desk: {panels: {}},
    }};
  }
  if (comando === 'casca_pending_ler') return {items: [], attachments: [], pdfs: [], held: false, live: false};
  if (comando === 'casca_tutor_subir') return 'http://127.0.0.1:54321';
  if (comando === 'casca_tutor_sse_abrir') return undefined;
  if (comando === 'casca_tutor_pasta_conversa') {
    const id = String(args?.id ?? '');
    const valido = id.length > 0 && id.length <= 100 && !id.includes('..') && id !== 'notebook-ink'
      && /^[A-Za-z0-9._-]+$/.test(id);
    if (!valido) throw Error(`casca_tutor_pasta_conversa: recebido id ${JSON.stringify(id)}; esperado segmento seguro.`);
    const pasta = path.join(RAIZ_WORKSPACES, id);
    fs.mkdirSync(pasta, {recursive: true});
    return pasta;
  }
  if (comando === 'casca_tutor_perfil') return PERFIL_FIEL;
  if (comando === 'casca_mesa_registro') {
    return {command: ['node', path.join(dirBase, 'mesa-mcp.mjs')], environment: {SUMMA_MESA_BRIDGE: path.join(dirBase, 'mesa-ponte.json')}};
  }
  if (comando === 'casca_cadernos_limpar') return {ran: true, removed: [], kept: []};
  if (comando === 'casca_tutor_http') return tutorHttpFake(String(args.metodo || ''), String(args.rota || ''), args.corpo ?? null);
  if (comando === 'casca_estudo_ler') return estudo.get(args.nome) ?? null;
  if (comando === 'casca_estudo_gravar') { estudo.set(args.nome, args.texto); return undefined; }
  if (comando === 'casca_legado_listar') return [];
  if (comando === 'casca_ambitus_identidade') return {token: 'tok-teste', port: 43210};
  if (comando === 'casca_ambitus_pronto') return undefined;
  if (comando === 'casca_gravar_estado') return undefined;
  if (comando === 'registrar_log') return undefined;
  return undefined;
}

globalThis.window = globalThis;
globalThis.__summaB7 = {ajudantes, nucleos};
Object.defineProperty(globalThis, 'navigator', {value: {language: 'pt-BR', languages: ['pt-BR']}, configurable: true});
globalThis.location = {search: '?tema=claro', href: 'tauri://localhost/casca.html?tema=claro'};
/** @type {Map<string, (evento: any) => void>} */
const ouvintesTauri = new Map();
globalThis.__TAURI__ = {event: {listen: async (canal, tratar) => {
  ouvintesTauri.set(canal, tratar);
  return () => ouvintesTauri.delete(canal);
}}};
globalThis.__TAURI_INTERNALS__ = {invoke: invokeFake};

await import('../casca-real/shim-boot.mjs');
const desk = globalThis.window.desk;
await desk.init();

test.after(() => fs.rmSync(dirBase, {recursive: true, force: true}));

/** Assenta o turno lateral pelo mesmo SSE roteado do boot (`sessionID` do fake). */
async function liquidarLateral(/** @type {string} */ sessao) {
  const sse = (/** @type {string} */ type, /** @type {any} */ data) => ouvintesTauri.get('casca-tutor-sse')?.({payload: {type, data}});
  sse('session.step.started', {sessionID: sessao, assistantMessageID: 'msg_a_lateral'});
  sse('session.text.ended', {sessionID: sessao, assistantMessageID: 'msg_a_lateral', text: 'resposta sintética'});
  sse('session.execution.succeeded', {sessionID: sessao});
  await new Promise((resolve) => setTimeout(resolve, 0));
}

/** @param {string} id @returns {any} */
const descritorLateral = (id) => JSON.parse(estudo.get('sidechats.json') || '{}').descriptors?.[id];
/** @param {string} sessao @returns {string} texto atual das entradas `mesa`, `mesa.1`… em ordem */
function promptPublicado(sessao) {
  const porChave = new Map();
  for (const item of instrucoesPublicadas) if (item.sessao === sessao) porChave.set(item.chave, item.valor);
  return [...porChave.entries()]
    .sort(([a], [b]) => (a === 'mesa' ? 0 : Number(a.slice(5))) - (b === 'mesa' ? 0 : Number(b.slice(5))))
    .map(([, valor]) => valor).join('');
}
/** @param {number} desde @param {string} metodo @param {string} caminho */
const indiceChamada = (desde, metodo, caminho) => chamadasTutor.findIndex((c, i) => i >= desde
  && c.metodo === metodo && partesDaRota(c.rota).caminho === caminho);

test('canal do lateral publica base + sessão lateral no instructions/entries depois do POST /api/session e antes do prompt', async () => {
  await desk.connect('canal-lateral-prompt');
  const lateral = await desk.sidechatOpen({fresh: true});
  const id = String(lateral.id);
  const descAntes = descritorLateral(id);
  const pasta = path.join(RAIZ_WORKSPACES, descAntes.nativeId);
  const marco = chamadasTutor.length;
  assert.deepEqual(await desk.sidechatWarm({id}), {warmed: true});
  const desc = descritorLateral(id);
  const ses = String(desc.nativeSessionId);
  assert.match(ses, /^ses_servidor_\d+$/);
  const publicado = promptPublicado(ses);
  assert.ok(publicado.startsWith(`${ABERTURA_PROMPT}`), 'abertura da base do desk no canal de instruções');
  assert.ok(publicado.includes(MOTOR_OPENCODE), 'prompt do motor OpenCode');
  assert.ok(publicado.includes(PROMPT_LATERAL_FIEL), 'texto exato do chat lateral (desk-prompts.cjs:141)');
  assert.ok(publicado.endsWith(`\n\nTUTOR.md\n${PERFIL_FIEL[0].text}`), 'perfil do estudo depois da sessão');
  assert.equal(publicado.includes('Cite um PDF como'), false, 'sem a parte da sessão principal');
  assert.equal(publicado.includes('Além do texto, você pode oferecer:'), false);
  assert.equal(publicado.includes(NOTA_PT), false, 'MCP conectado não leva a nota');
  const indicePostSessao = indiceChamada(marco, 'POST', '/api/session');
  const indicePutInstrucoes = indiceChamada(marco, 'PUT', `/api/experimental/session/${ses}/instructions/entries/mesa`);
  assert.ok(indicePostSessao >= 0 && indicePutInstrucoes > indicePostSessao,
    'publica depois do POST /api/session (openSession fiel:181-186)');
  const indicePutMcp = indiceChamada(marco, 'PUT', '/api/experimental/mcp/mesa');
  assert.ok(indicePutMcp >= 0 && indicePostSessao > indicePutMcp, 'MCP registrado antes do admit');

  const envio = await desk.sidechatPrompt({id, text: 'oi lateral'});
  assert.equal(envio.sent, true);
  const indicePrompt = chamadasTutor.findIndex((c, i) => i > indicePutInstrucoes && c.metodo === 'POST'
    && partesDaRota(c.rota).caminho === `/api/session/${ses}/prompt`);
  assert.ok(indicePrompt > indicePutInstrucoes, 'prompt da sessão depois das instruções');
  const corpo = chamadasTutor[indicePrompt].corpo;
  assert.ok(String(corpo?.text || '').endsWith('oi lateral'));
  assert.equal(String(corpo?.text || '').includes(ABERTURA_PROMPT), false,
    'com o canal disponível, o prompt não vai colado na fala');
  await liquidarLateral(ses);
});

test('MCP indisponível no lateral: nota fiel no prompt publicado; ao voltar, republica sem nota antes do envio', async () => {
  const lateral = await desk.sidechatOpen({fresh: true});
  const id = String(lateral.id);
  const desc0 = descritorLateral(id);
  const pasta = path.join(RAIZ_WORKSPACES, desc0.nativeId);
  mcpSempreFalhoPorPasta.add(pasta);
  try {
    const envioFalha = await desk.sidechatPrompt({id, text: 'oi com mcp falho'});
    assert.equal(envioFalha.sent, true);
    const ses = String(descritorLateral(id).nativeSessionId);
    const comNota = promptPublicado(ses);
    assert.ok(comNota.includes(PROMPT_LATERAL_FIEL));
    assert.ok(comNota.endsWith(`\n\n${NOTA_PT}`), 'nota exata de pt-BR no fim do prompt lateral');
    const chamadasComNota = chamadasTutor.slice();
    assert.equal(chamadasComNota.some((c) => c.metodo === 'POST' && partesDaRota(c.rota).caminho === `/api/session/${ses}/prompt`
      && String(c.corpo?.text || '').includes(NOTA_PT)), false, 'com canal disponível a nota não vai no corpo da fala');
    await liquidarLateral(ses);

    mcpSempreFalhoPorPasta.delete(pasta);
    const marcoRecuperado = chamadasTutor.length;
    const envioOk = await desk.sidechatPrompt({id, text: 'oi com mcp de volta'});
    assert.equal(envioOk.sent, true);
    const republicado = promptPublicado(ses);
    assert.equal(republicado.includes(NOTA_PT), false, 'ensureMesaMcp limpa e republica sem a nota ao reconectar');
    assert.ok(republicado.endsWith(`\n\nTUTOR.md\n${PERFIL_FIEL[0].text}`), 'prompt republicado segue completo');
    const putInstrucoes = indiceChamada(marcoRecuperado, 'PUT', `/api/experimental/session/${ses}/instructions/entries/mesa`);
    const postPrompt = indiceChamada(marcoRecuperado, 'POST', `/api/session/${ses}/prompt`);
    assert.ok(putInstrucoes >= 0 && postPrompt > putInstrucoes, 'republica antes do envio (opencode-mcp-recovery.cjs:28-37)');
    await liquidarLateral(ses);

    mcpSempreFalhoPorPasta.add(pasta);
    const marcoCaiu = chamadasTutor.length;
    const envioCaiu = await desk.sidechatPrompt({id, text: 'mcp caiu de novo'});
    assert.equal(envioCaiu.sent, true);
    const comNotaDeNovo = promptPublicado(ses);
    assert.ok(comNotaDeNovo.endsWith(`\n\n${NOTA_PT}`), 'MCP que cai depois de conectado volta com a nota');
    const putCaiu = indiceChamada(marcoCaiu, 'PUT', `/api/experimental/session/${ses}/instructions/entries/mesa`);
    const promptCaiu = indiceChamada(marcoCaiu, 'POST', `/api/session/${ses}/prompt`);
    assert.ok(putCaiu >= 0 && promptCaiu > putCaiu, 'republica com a nota antes do envio');
    await liquidarLateral(ses);
  } finally {
    mcpSempreFalhoPorPasta.delete(pasta);
  }
});

test('canal de instruções ausente no lateral: o prefixo do envio leva prompt + nota fiéis; a bolha fica limpa', async () => {
  const lateral = await desk.sidechatOpen({fresh: true});
  const id = String(lateral.id);
  const desc0 = descritorLateral(id);
  const pasta = path.join(RAIZ_WORKSPACES, desc0.nativeId);
  mcpSempreFalhoPorPasta.add(pasta);
  falharInstrucoes = true;
  try {
    const envio = await desk.sidechatPrompt({id, text: 'oi sem canal'});
    assert.equal(envio.sent, true);
    const ses = String(descritorLateral(id).nativeSessionId);
    const corpo = chamadasTutor.find((c) => c.metodo === 'POST'
      && partesDaRota(c.rota).caminho === `/api/session/${ses}/prompt`)?.corpo;
    const texto = String(corpo?.text || '');
    assert.ok(texto.startsWith(ABERTURA_PROMPT), 'sem canal, o prefixo abre com a base do tutor');
    assert.ok(texto.includes(PROMPT_LATERAL_FIEL), 'prefixo leva o texto lateral exato');
    assert.ok(texto.includes(NOTA_PT), 'prefixo leva a nota fiel de MCP indisponível');
    assert.ok(texto.includes('[Contexto do chat lateral]'), 'envelope do lateral depois do prefixo');
    assert.ok(texto.endsWith('oi sem canal'), 'fala do aluno fecha a mensagem');
    assert.equal(instrucoesPublicadas.some((i) => i.sessao === ses), false, 'canal recusou: nada publicado');

    const lida = await desk.sidechatRead({id});
    const ultima = lida.messages.filter((m) => m.role === 'user').at(-1);
    assert.equal(ultima?.content?.[0]?.text, 'oi sem canal', 'a bolha não mostra o prompt/nota do prefixo');
    await liquidarLateral(ses);

    const marco = chamadasTutor.length;
    const envio2 = await desk.sidechatPrompt({id, text: 'outro sem canal'});
    assert.equal(envio2.sent, true);
    const texto2 = String(chamadasTutor.slice(marco).find((c) => c.metodo === 'POST'
      && partesDaRota(c.rota).caminho === `/api/session/${ses}/prompt`)?.corpo?.text || '');
    assert.equal(texto2.includes(ABERTURA_PROMPT), false,
      'prefixArmed fiel (opencode-adapter.cjs:393-394): o prefixo vai uma vez por bind');
    assert.equal(texto2, 'outro sem canal');
    await liquidarLateral(ses);
  } finally {
    falharInstrucoes = false;
    mcpSempreFalhoPorPasta.delete(pasta);
  }
});

test('idioma do tutor en: sessão lateral em inglês na base e nota exata do catálogo en', async () => {
  await desk.languageSet({tutor: 'en'});
  const lateral = await desk.sidechatOpen({fresh: true});
  const id = String(lateral.id);
  const desc0 = descritorLateral(id);
  const pasta = path.join(RAIZ_WORKSPACES, desc0.nativeId);
  mcpSempreFalhoPorPasta.add(pasta);
  try {
    const envio = await desk.sidechatPrompt({id, text: 'hi sidechat'});
    assert.equal(envio.sent, true);
    const ses = String(descritorLateral(id).nativeSessionId);
    const texto = promptPublicado(ses);
    assert.ok(texto.includes('Responda em inglês, a língua que o aluno escolheu para o tutor, mesmo que ele escreva ou estude em outra.'));
    assert.ok(texto.endsWith(`\n\n${NOTA_EN}`), 'nota no idioma do tutor (language-host.cjs:45-46, desenho 156/199)');
    assert.equal(texto.includes(NOTA_PT), false);
    await liquidarLateral(ses);
  } finally {
    mcpSempreFalhoPorPasta.delete(pasta);
    await desk.languageSet({tutor: 'follow'});
  }
});
