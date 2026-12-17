// @ts-check
/* MCP `mesa` na pasta da conversa e tinta/Ambitus em
   `runtime/opencode-workspaces/notebook-ink` (fiel 1.5.3: o MCP é registrado
   por `location[directory]` da sessão em `opencode-adapter.cjs:250-252` e
   consultado antes de cada envio em `opencode-mcp-recovery.cjs`; a tinta usa
   o workspace compartilhado em `ambitus-bridge-wiring.cjs:150`). O teste sobe
   o shim-boot real com invoke fake (pasta criada de verdade em tmpdir) e um
   `opencode serve` fake que guarda o MCP por pasta, como o servidor real. */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import {ajudantes, nucleos} from '../casca-real/nucleos-casca.mjs';

const dirBase = fs.mkdtempSync(path.join(os.tmpdir(), 'casca-mcp-tinta-'));
const RAIZ_WORKSPACES = path.join(dirBase, 'runtime', 'opencode-workspaces');
const PASTA_TINTA = path.join(RAIZ_WORKSPACES, 'notebook-ink');
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const PNG_1X1_RGB_B64_VALIDO = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';
const CATALOGO_VISAO = {data: [
  {id: 'visao', providerID: 'pago', name: 'Visão Paga', capabilities: {input: ['text', 'image']}, cost: [{input: 1, output: 2}], variants: [{id: 'high'}]},
]};

/** @type {Array<[string, any]>} */
const eventos = [];
/** @type {Array<{metodo: string, rota: string, corpo: any}>} */
const chamadasTutor = [];
/** @type {Array<{pasta: string}>} */
const registrosMcp = [];
/** @type {Array<{id: string, location: any}>} */
const sessoesCriadas = [];
/** @type {Map<string, {config: any, status: string}>} */
const mcpPorPasta = new Map();
/** @type {Map<string, string>} */
const statusForcadoPorPasta = new Map();
/** @type {Map<string, string>} */
const estudo = new Map();
/** @type {Map<string, (carga: any) => void>} */
const ouvintesTauri = new Map();
let contadorServe = 0;
let limpezasChamadas = 0;
let pastasTintaCriadas = 0;
/** @type {Array<{id: string, status: number, corpoJson: any}>} */
const respostasAmbitus = [];

/** @param {string} rota */
function partesDaRota(rota) {
  const [caminho, consulta = ''] = String(rota || '').split('?');
  const query = new URLSearchParams(consulta);
  return {caminho, query, pasta: query.get('location[directory]') || ''};
}

/** @param {string} metodo @param {string} rota @param {string | null} corpoTexto */
function tutorHttpFake(metodo, rota, corpoTexto) {
  /** @type {any} */
  let corpo = null;
  try { corpo = corpoTexto ? JSON.parse(corpoTexto) : null; } catch { corpo = null; }
  const {caminho, pasta} = partesDaRota(rota);
  chamadasTutor.push({metodo, rota, corpo});
  eventos.push([`http:${metodo} ${caminho}`, rota]);
  if (metodo === 'PUT' && caminho === '/api/experimental/mcp/mesa') {
    mcpPorPasta.set(pasta, {config: corpo?.config || null, status: 'connected'});
    eventos.push(['http:PUT mcp', pasta]);
    return {status: 200, payload: {data: {}}};
  }
  if (metodo === 'DELETE' && caminho === '/api/experimental/mcp/mesa') {
    mcpPorPasta.delete(pasta);
    statusForcadoPorPasta.delete(pasta);
    eventos.push(['http:DELETE mcp', pasta]);
    return {status: 204, payload: null};
  }
  if (metodo === 'GET' && caminho === '/api/mcp') {
    const achado = mcpPorPasta.get(pasta);
    const status = statusForcadoPorPasta.get(pasta) || achado?.status || '';
    return {status: 200, payload: {data: achado ? [{name: 'mesa', status: {status}}] : []}};
  }
  if (metodo === 'POST' && caminho === '/api/session') {
    const id = typeof corpo?.id === 'string' && corpo.id ? corpo.id : `ses_servidor_${++contadorServe}`;
    const location = corpo?.location || null;
    sessoesCriadas.push({id, location});
    eventos.push(['http:POST session', location?.directory || '']);
    return {status: 200, payload: {data: {id}}};
  }
  const sessao = /^\/api\/session\/([^/]+)(\/.*)?$/.exec(caminho);
  if (sessao) {
    const id = decodeURIComponent(sessao[1]);
    const cauda = sessao[2] || '';
    if (metodo === 'GET' && cauda === '') return {status: 200, payload: {data: {id}}};
    if (metodo === 'GET' && cauda === '/message') {
      if (id.startsWith('notebook-ink-')) {
        return {status: 200, payload: {data: [
          {id: 'msg_a1', type: 'assistant', role: 'assistant', content: [{type: 'text', text: 'texto manuscrito sintético'}]},
        ]}};
      }
      return {status: 200, payload: {data: []}};
    }
    if (metodo === 'POST' && cauda === '/prompt') {
      return {status: 200, payload: {data: {type: 'user', id: String(corpo?.id || 'msg_u1'), sessionID: id}}};
    }
    if (metodo === 'POST' && cauda === '/model') return {status: 204, payload: null};
    if (metodo === 'DELETE' && cauda === '') return {status: 204, payload: null};
    return {status: 404, payload: null};
  }
  if (metodo === 'GET' && caminho === '/api/model') return {status: 200, payload: CATALOGO_VISAO};
  if (metodo === 'GET' && caminho === '/api/model/default') return {status: 200, payload: {data: {id: 'visao', providerID: 'pago'}}};
  if (metodo === 'GET' && caminho === '/api/integration') return {status: 200, payload: {data: []}};
  if (metodo === 'GET' && caminho === '/api/command') return {status: 200, payload: {data: []}};
  if (caminho.startsWith('/api/experimental/session/')) return {status: 204, payload: null};
  return {status: 404, payload: null};
}

/** @param {string} comando @param {any} args */
async function invokeFake(comando, args = {}) {
  if (comando === 'casca_config') {
    return {dir: dirBase, estadoJson: JSON.stringify({
      theme: 'light', courseId: 'curso-b1', activeCourseId: 'curso-b1',
      inkReading: true, modelDefault: {provider: 'pago', id: 'visao', effort: 'high'},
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
  if (comando === 'casca_tutor_pasta_tinta') {
    pastasTintaCriadas += 1;
    fs.mkdirSync(PASTA_TINTA, {recursive: true});
    eventos.push(['invoke:casca_tutor_pasta_tinta', PASTA_TINTA]);
    return PASTA_TINTA;
  }
  if (comando === 'casca_mesa_registro') {
    const pasta = typeof args?.pasta === 'string' && args.pasta ? args.pasta : '';
    registrosMcp.push({pasta});
    eventos.push(['invoke:casca_mesa_registro', pasta]);
    if (!pasta) return {cwd: dirBase, command: ['node', 'mesa-mcp.mjs'], environment: {SUMMA_MESA_BRIDGE: path.join(dirBase, 'mesa-ponte.json')}};
    return {cwd: pasta, command: ['node', path.join(dirBase, 'mesa-mcp.mjs')], environment: {SUMMA_MESA_BRIDGE: path.join(dirBase, 'mesa-ponte.json')}};
  }
  if (comando === 'casca_cadernos_limpar') {
    limpezasChamadas += 1;
    eventos.push(['invoke:casca_cadernos_limpar', {}]);
    return {ran: true, removed: ['notebook-ink'], kept: []};
  }
  if (comando === 'casca_tutor_http') return tutorHttpFake(String(args.metodo || ''), String(args.rota || ''), args.corpo ?? null);
  if (comando === 'casca_estudo_ler') return estudo.get(args.nome) ?? null;
  if (comando === 'casca_estudo_gravar') { estudo.set(args.nome, args.texto); return undefined; }
  if (comando === 'casca_legado_listar') return [];
  if (comando === 'casca_ambitus_identidade') return {token: 'tok-tinta', port: 43210};
  if (comando === 'casca_ambitus_pronto') return undefined;
  if (comando === 'casca_ambitus_responder') {
    respostasAmbitus.push({id: String(args.id || ''), status: Number(args.status || 0), corpoJson: args.corpoJson ?? null});
    return undefined;
  }
  if (comando === 'casca_gravar_estado') return undefined;
  return undefined;
}

globalThis.window = globalThis;
globalThis.__summaB7 = {ajudantes, nucleos};
Object.defineProperty(globalThis, 'navigator', {value: {language: 'pt-BR', languages: ['pt-BR']}, configurable: true});
globalThis.location = {search: '?tema=claro', href: 'tauri://localhost/casca.html?tema=claro'};
globalThis.__TAURI__ = {event: {
  listen: async (/** @type {string} */ canal, /** @type {(evento: any) => void} */ tratar) => {
    ouvintesTauri.set(canal, tratar);
    return () => { ouvintesTauri.delete(canal); };
  },
}};
globalThis.__TAURI_INTERNALS__ = {invoke: invokeFake};

await import('../casca-real/shim-boot.mjs');
const desk = globalThis.window.desk;
await desk.init();

test.after(() => fs.rmSync(dirBase, {recursive: true, force: true}));

/** @returns {Array<{metodo: string, rota: string, corpo: any}>} */
const postsDeSessao = () => chamadasTutor.filter((c) => c.metodo === 'POST' && partesDaRota(c.rota).caminho === '/api/session');
/** @returns {{counter: number, current: string, sessions: Array<Record<string, any>>}} */
const lojaTutor = () => JSON.parse(estudo.get('tutor-sessoes.json') || '{}');
/** @param {Record<string, any>} registro @returns {string} */
const pastaDoRegistro = (registro) => path.join(RAIZ_WORKSPACES, String(registro.registroId || registro.id));
/** @param {string} pasta @returns {Array<{metodo: string, rota: string, corpo: any}>} */
const putsMcpDaPasta = (pasta) => chamadasTutor.filter((c) => c.metodo === 'PUT'
  && partesDaRota(c.rota).caminho === '/api/experimental/mcp/mesa' && partesDaRota(c.rota).pasta === pasta);
/** @param {string} pasta @returns {Array<{metodo: string, rota: string, corpo: any}>} */
const getsMcpDaPasta = (pasta) => chamadasTutor.filter((c) => c.metodo === 'GET'
  && partesDaRota(c.rota).caminho === '/api/mcp' && partesDaRota(c.rota).pasta === pasta);
/** @param {string} evento @param {unknown} valor */
const indiceEvento = (evento, valor) => eventos.findIndex(([nome, dado]) => nome === evento && dado === valor);
const dormir = (/** @type {number} */ ms) => new Promise((resolve) => setTimeout(resolve, ms));

test('boot chama a limpeza única de sobras de cadernos', async () => {
  await dormir(0);
  assert.ok(limpezasChamadas >= 1, 'o boot chama casca_cadernos_limpar uma vez');
});

test('nova conversa registra o MCP mesa com a pasta da conversa antes do POST /api/session', async () => {
  const carga = await desk.connect('identidade-mcp');
  const loja = lojaTutor();
  assert.equal(loja.sessions.length, 1);
  const registro = loja.sessions[0];
  assert.match(registro.registroId, UUID_RE);
  const pasta = pastaDoRegistro(registro);
  assert.equal(carga.session, `tutor/${registro.id}`);
  assert.ok(registrosMcp.some((r) => r.pasta === pasta), `casca_mesa_registro recebeu a pasta da conversa ${pasta}`);
  const puts = putsMcpDaPasta(pasta);
  assert.equal(puts.length, 1, 'PUT do MCP mesa com location[directory] = pasta da conversa');
  assert.equal(puts[0].corpo?.config?.cwd, pasta, 'config.cwd do MCP é a pasta da conversa, não a da casca');
  assert.equal(puts[0].corpo?.config?.codemode, false, 'codemode false, como o mesaMcpConfig fiel');
  assert.ok(getsMcpDaPasta(pasta).length >= 1, 'consulta GET /api/mcp?location[directory] = pasta da conversa');
  const post = postsDeSessao().find((c) => c.corpo?.location?.directory === pasta);
  assert.ok(post, 'POST /api/session com a pasta da conversa');
  assert.ok(indiceEvento('http:PUT mcp', pasta) >= 0 && indiceEvento('http:POST session', pasta) > indiceEvento('http:PUT mcp', pasta),
    'o MCP é registrado antes do POST /api/session, como o openSession fiel');
  assert.equal(mcpPorPasta.has(pasta), true, 'o fake guardou o MCP na chave da pasta da conversa');
});

test('duas conversas, duas pastas: cada conversa registra e consulta o MCP na própria pasta', async () => {
  const nova = await desk.newSession();
  const loja = lojaTutor();
  assert.equal(loja.sessions.length, 2);
  const primeira = loja.sessions[0];
  const segunda = loja.sessions[1];
  assert.equal(nova.session, `tutor/${segunda.id}`);
  const pasta1 = pastaDoRegistro(primeira);
  const pasta2 = pastaDoRegistro(segunda);
  assert.notEqual(pasta1, pasta2);
  assert.ok(putsMcpDaPasta(pasta2).length >= 1, 'segunda conversa registrou o MCP na pasta2');
  assert.ok(putsMcpDaPasta(pasta2).every((c) => c.corpo?.config?.cwd === pasta2));
  assert.ok(mcpPorPasta.has(pasta1) && mcpPorPasta.has(pasta2), 'dois MCPs, um por pasta');

  /* Retomada da primeira: registra de novo na pasta1 e não toca na pasta2. */
  const putsPasta2Antes = putsMcpDaPasta(pasta2).length;
  const putsPasta1Antes = putsMcpDaPasta(pasta1).length;
  await desk.openSession(`tutor/${primeira.id}`);
  assert.ok(putsMcpDaPasta(pasta1).length > putsPasta1Antes, 'retomada registra o MCP na pasta da conversa retomada');
  assert.equal(putsMcpDaPasta(pasta2).length, putsPasta2Antes, 'retomada não registra MCP na outra conversa');
  assert.equal(postsDeSessao().at(-1)?.corpo?.location?.directory, pasta1);

  /* Envio na conversa corrente: consulta o MCP da pasta1 antes do prompt. */
  const antesPrompt = chamadasTutor.length;
  await desk.prompt({text: 'pergunta na primeira'});
  const consulta = chamadasTutor.slice(antesPrompt).find((c) => c.metodo === 'GET' && partesDaRota(c.rota).caminho === '/api/mcp');
  assert.equal(partesDaRota(consulta?.rota || '').pasta, pasta1, 'o envio consulta o MCP da pasta da conversa corrente');
  assert.ok(chamadasTutor.slice(antesPrompt).some((c) => c.metodo === 'POST' && partesDaRota(c.rota).caminho.endsWith('/prompt')));

  /* Troca para a segunda: o envio consulta o MCP da pasta2. */
  await desk.openSession(`tutor/${segunda.id}`);
  const antesSegundo = chamadasTutor.length;
  await desk.prompt({text: 'pergunta na segunda'});
  const consulta2 = chamadasTutor.slice(antesSegundo).find((c) => c.metodo === 'GET' && partesDaRota(c.rota).caminho === '/api/mcp');
  assert.equal(partesDaRota(consulta2?.rota || '').pasta, pasta2, 'cada conversa consulta o MCP na própria pasta');

  /* MCP caído na pasta2: o envio religa com DELETE + PUT na pasta2. */
  statusForcadoPorPasta.set(pasta2, 'failed');
  const antesReliga = chamadasTutor.length;
  await desk.prompt({text: 'pergunta com mcp caído'});
  const doReliga = chamadasTutor.slice(antesReliga);
  assert.ok(doReliga.some((c) => c.metodo === 'DELETE' && partesDaRota(c.rota).caminho === '/api/experimental/mcp/mesa' && partesDaRota(c.rota).pasta === pasta2),
    'MCP failed: DELETE na pasta2 antes de religar');
  assert.ok(doReliga.some((c) => c.metodo === 'PUT' && partesDaRota(c.rota).caminho === '/api/experimental/mcp/mesa' && partesDaRota(c.rota).pasta === pasta2),
    'MCP failed: PUT de volta na pasta2');
  assert.equal(partesDaRota(doReliga.find((c) => c.metodo === 'PUT' && partesDaRota(c.rota).caminho === '/api/experimental/mcp/mesa')?.rota || '').pasta, pasta2);
});

test('chat lateral registra e consulta o MCP na pasta própria do lateral', async () => {
  await desk.openSession(`tutor/${lojaTutor().sessions[0].id}`);
  const lateral = await desk.sidechatOpen({fresh: true});
  const id = String(lateral.id);
  assert.deepEqual(await desk.sidechatWarm({id}), {warmed: true});
  const pasta = path.join(RAIZ_WORKSPACES, id);
  assert.ok(putsMcpDaPasta(pasta).length >= 1, `lateral registrou o MCP na própria pasta ${pasta}`);
  assert.ok(putsMcpDaPasta(pasta).every((c) => c.corpo?.config?.cwd === pasta));
  assert.equal(mcpPorPasta.has(pasta), true);
  const post = postsDeSessao().find((c) => partesDaRota(c.rota).pasta === '' && c.corpo?.location?.directory === pasta);
  assert.ok(post, 'POST /api/session do lateral com a mesma pasta do MCP');
  const antes = chamadasTutor.length;
  const envio = await desk.sidechatPrompt({id, text: 'oi lateral'});
  assert.equal(envio?.sent, true);
  const consulta = chamadasTutor.slice(antes).find((c) => c.metodo === 'GET' && partesDaRota(c.rota).caminho === '/api/mcp');
  assert.equal(partesDaRota(consulta?.rota || '').pasta, pasta, 'o envio do lateral consulta o MCP da pasta do lateral');
});

test('tinta/Ambitus usa a pasta compartilhada runtime/opencode-workspaces/notebook-ink', async () => {
  assert.equal(ouvintesTauri.has('casca-ambitus-request'), true, 'transporte Ambitus escutou o canal do ouvinte');
  const status = await desk.ambitusInkStatus();
  assert.deepEqual(status, {enabled: true, reason: null}, 'tinta ligada com modelo pago com visão no catálogo fake');
  const antes = chamadasTutor.length;
  const pedido = {
    id: 'ambitus-1', metodo: 'POST', caminho: '/ler-tinta',
    host: '127.0.0.1:43210', token: 'tok-tinta', contentType: 'image/png',
    corpoBase64: PNG_1X1_RGB_B64_VALIDO,
  };
  ouvintesTauri.get('casca-ambitus-request')?.({payload: pedido});
  const fim = Date.now() + 10000;
  while (!respostasAmbitus.some((r) => r.id === 'ambitus-1') && Date.now() < fim) await dormir(20);
  const resposta = respostasAmbitus.find((r) => r.id === 'ambitus-1');
  assert.equal(resposta?.status, 200, `resposta do /ler-tinta: ${JSON.stringify(resposta)}`);
  assert.equal(resposta?.corpoJson?.text, 'texto manuscrito sintético');
  assert.ok(pastasTintaCriadas >= 1, 'casca_tutor_pasta_tinta chamado para criar a pasta compartilhada');
  assert.ok(fs.existsSync(PASTA_TINTA) && fs.statSync(PASTA_TINTA).isDirectory());
  const chamadasDaTinta = chamadasTutor.slice(antes);
  const post = chamadasDaTinta.find((c) => c.metodo === 'POST' && partesDaRota(c.rota).caminho === '/api/session'
    && String(c.corpo?.id || '').startsWith('notebook-ink-'));
  assert.ok(post, 'POST /api/session da tinta');
  assert.equal(post?.corpo?.location?.directory, PASTA_TINTA, 'a tinta manda location.directory = runtime/opencode-workspaces/notebook-ink');
  assert.notEqual(post?.corpo?.location?.directory, dirBase, 'não usa a pasta da casca');
  const del = chamadasDaTinta.find((c) => c.metodo === 'DELETE' && partesDaRota(c.rota).caminho.startsWith('/api/session/notebook-ink-'));
  assert.equal(partesDaRota(del?.rota || '').pasta, PASTA_TINTA, 'o DELETE da sessão descartável leva a pasta da tinta');
  assert.equal(registrosMcp.some((r) => r.pasta === PASTA_TINTA), false, 'a tinta não registra o MCP mesa (mcpConfig null fiel)');
});
