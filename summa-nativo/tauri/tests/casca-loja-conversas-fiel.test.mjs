// @ts-check
/* Loja do chat lateral em disco como a fiel 1.5.3: um descritor por arquivo
   em `sidechats/sc-<uuid>.json` + `sidechats/index.json` (`{version:1,mapping}`),
   nunca mais `estudo/sidechats.json`. Dados do porte antigo migram uma vez,
   idempotentes, sem perder conversa; arquivo corrompido é pulado; o lateral
   legado da fiel continua abrindo. */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import {criarLateral} from '../casca-real/sidechat-shim.mjs';

const RAIZ_TESTE = fs.mkdtempSync(path.join(os.tmpdir(), 'casca-loja-lateral-fiel-'));
function baseDe(rotulo) {
  const dirBase = path.join(RAIZ_TESTE, rotulo);
  fs.mkdirSync(dirBase, {recursive: true});
  return {
    dirBase,
    PASTA_LATERAIS: path.join(dirBase, 'sidechats'),
    PASTA_CONVERSAS: path.join(dirBase, 'conversations'),
    PASTA_ESTUDO: path.join(dirBase, 'estudo'),
    RAIZ_WORKSPACES: path.join(dirBase, 'runtime', 'opencode-workspaces'),
  };
}
const T = (s) => 1700000000000 + s * 1000;
const CAMPOS_LATERAL = ['schemaVersion', 'id', 'engine', 'courseId', 'mainSession', 'createdAt', 'updatedAt',
  'draft', 'messages', 'delivery', 'context', 'contextDeliveredKey', 'session', 'claude'];
const CAMPOS_NATIVO = ['schemaVersion', 'engine', 'id', 'nativeSessionId', 'nativeEstablished', 'courseId', 'started', 'preview'];

const MODELOS_HTTP = {data: [
  {id: 'deepseek-v4.1-flash-free', providerID: 'opencode', name: 'DeepSeek V4.1 Flash Free', capabilities: {input: ['text']}, variants: [{id: 'low'}], cost: [{input: 0, output: 0}], limit: {context: 200000}},
]};

function tutorHttpFake(metodo, rota, corpoTexto, chamadas, servidorSessoes, contador) {
  /** @type {any} */
  let corpo = null;
  try { corpo = corpoTexto ? JSON.parse(corpoTexto) : null; } catch { corpo = null; }
  chamadas.push({metodo, rota, corpo});
  if (metodo === 'PUT' && rota.startsWith('/api/experimental/mcp/mesa')) return {status: 200, payload: {data: {}}};
  if (metodo === 'DELETE' && rota.startsWith('/api/experimental/mcp/mesa')) return {status: 204, payload: null};
  if (metodo === 'GET' && rota.startsWith('/api/mcp')) return {status: 200, payload: {data: [{name: 'mesa', status: 'connected'}]}};
  if (metodo === 'PUT' && rota.includes('/instructions/entries/')) return {status: 204, payload: null};
  if (metodo === 'POST' && rota === '/api/session') {
    const id = typeof corpo?.id === 'string' && corpo.id ? corpo.id : `ses_servidor_${++contador.n}`;
    if (!servidorSessoes.has(id)) servidorSessoes.set(id, {id, messages: []});
    return {status: 200, payload: {data: {id}}};
  }
  if (metodo === 'GET' && rota === '/api/model') return {status: 200, payload: MODELOS_HTTP};
  if (metodo === 'GET' && rota === '/api/model/default') return {status: 200, payload: {data: {id: 'deepseek-v4.1-flash-free', providerID: 'opencode'}}};
  if (metodo === 'GET' && (rota.startsWith('/api/integration') || rota.startsWith('/api/command'))) return {status: 200, payload: {data: []}};
  const casa = /^\/api\/session\/([^/]+)(\/.*)?$/.exec(rota.split('?')[0]);
  if (casa) {
    const id = decodeURIComponent(casa[1]);
    const cauda = casa[2] || '';
    const sessao = servidorSessoes.get(id);
    if (!sessao) return {status: 404, payload: {_tag: 'SessionNotFound'}};
    if (metodo === 'GET' && cauda === '') return {status: 200, payload: {data: {id}}};
    if (metodo === 'GET' && cauda === '/message') return {status: 200, payload: {data: sessao.messages}};
    if (metodo === 'POST' && cauda === '/prompt') {
      const idMensagem = String(corpo?.id || `msg_${Date.now()}`);
      sessao.messages.push({id: idMensagem, type: 'user', text: String(corpo?.text || ''), time: {created: Date.now()}});
      return {status: 200, payload: {data: {type: 'user', id: idMensagem, sessionID: id}}};
    }
    if (metodo === 'POST' && cauda === '/model') return {status: 204, payload: null};
    if (metodo === 'POST' && cauda.startsWith('/interrupt')) return {status: 200, payload: {data: {interrupted: false}}};
    return {status: 404, payload: null};
  }
  return {status: 404, payload: null};
}

function criarAmbiente(base, {legado = {mapping: {}, descriptors: {}}, modelo = 'opencode/fake-1', sessaoPath = 'tutor/ses_local_1'} = {}) {
  const {PASTA_LATERAIS, PASTA_CONVERSAS, PASTA_ESTUDO, RAIZ_WORKSPACES} = base;
  const chamadas = [];
  const servidor = new Map();
  const contador = {n: 0};
  const contadorIds = {n: 0};
  const invoke = async (/** @type {string} */ comando, /** @type {any} */ args = {}) => {
    if (comando === 'casca_estudo_ler') {
      const arquivo = path.join(PASTA_ESTUDO, String(args.nome || ''));
      return fs.existsSync(arquivo) ? fs.readFileSync(arquivo, 'utf8') : null;
    }
    if (comando === 'casca_estudo_gravar') {
      fs.mkdirSync(PASTA_ESTUDO, {recursive: true});
      fs.writeFileSync(path.join(PASTA_ESTUDO, String(args.nome || '')), String(args.texto));
      return null;
    }
    if (comando === 'casca_conversa_ler') {
      const arquivo = path.join(PASTA_CONVERSAS, String(args.nome || ''));
      return fs.existsSync(arquivo) ? fs.readFileSync(arquivo, 'utf8') : null;
    }
    if (comando === 'casca_conversa_gravar') {
      const nome = String(args.nome || '');
      if (!/^(opencode|claude)-[0-9a-f-]{36}\.json$/.test(nome)) throw Error(`nome inválido: ${nome}`);
      fs.mkdirSync(PASTA_CONVERSAS, {recursive: true});
      const arquivo = path.join(PASTA_CONVERSAS, nome);
      fs.writeFileSync(arquivo, String(args.texto));
      return arquivo;
    }
    if (comando === 'casca_lateral_listar') {
      if (!fs.existsSync(PASTA_LATERAIS)) return [];
      return fs.readdirSync(PASTA_LATERAIS).filter((nome) => fs.statSync(path.join(PASTA_LATERAIS, nome)).isFile()).sort();
    }
    if (comando === 'casca_lateral_ler') {
      const arquivo = path.join(PASTA_LATERAIS, String(args.nome || ''));
      return fs.existsSync(arquivo) ? fs.readFileSync(arquivo, 'utf8') : null;
    }
    if (comando === 'casca_lateral_gravar') {
      const nome = String(args.nome || '');
      if (!/^(index|sc-[0-9a-f-]{36})\.json$/.test(nome)) throw Error(`nome lateral inválido: ${nome}`);
      fs.mkdirSync(PASTA_LATERAIS, {recursive: true});
      const arquivo = path.join(PASTA_LATERAIS, nome);
      fs.writeFileSync(arquivo, String(args.texto));
      return arquivo;
    }
    if (comando === 'casca_lateral_antiga_ler') {
      const arquivo = path.join(PASTA_ESTUDO, 'sidechats.json');
      return fs.existsSync(arquivo) ? fs.readFileSync(arquivo, 'utf8') : null;
    }
    if (comando === 'casca_lateral_antiga_remover') {
      const arquivo = path.join(PASTA_ESTUDO, 'sidechats.json');
      if (!fs.existsSync(arquivo)) return false;
      fs.unlinkSync(arquivo);
      return true;
    }
    if (comando === 'casca_tutor_pasta_conversa') return path.join(RAIZ_WORKSPACES, String(args.id));
    if (comando === 'casca_mesa_registro') return {command: ['mesa'], environment: {}};
    if (comando === 'casca_legado_listar') return [];
    if (comando === 'casca_legado_ler' || comando === 'casca_legado_ler_base64') return null;
    return null;
  };
  const tutorHttp = async (/** @type {string} */ metodo, /** @type {string} */ rota, /** @type {any} */ corpo) => {
    return tutorHttpFake(metodo, rota, corpo === undefined ? null : JSON.stringify(corpo), chamadas, servidor, contador);
  };
  const lateral = criarLateral({
    invoke, tutorHttp,
    garantirTutor: async () => {},
    tutorLigado: () => true,
    registrarReal: () => {},
    registrarChamada: () => {},
    stubNomeado: () => async () => ({}),
    sessaoPrincipal: () => ({id: sessaoPath === 'tutor/ses_local_1' ? 'ses_local_1' : sessaoPath, path: sessaoPath, courseId: 'curso-b1'}),
    historicoPrincipal: async () => [],
    estudoAtual: () => ({title: '', xopp: ''}),
    estudoDesligado: () => true,
    nomeCurso: () => '',
    caminhosAutorizados: () => [],
    xoppPermitido: () => false,
    idioma: () => 'pt-BR',
    modeloPrincipal: () => modelo,
    tradutorPrincipalOcupado: () => false,
    cartao: () => ({metodos: {cardList: async () => []}}),
    definirSessaoCartaoForcada: () => {},
    uuid: () => `00000000-0000-4000-8000-${String(++contadorIds.n).padStart(12, '0')}`,
    lerLateralLegado: async () => legado,
  });
  return {lateral, chamadas, servidor};
}

const lerJson = (/** @type {string} */ caminho) => JSON.parse(fs.readFileSync(caminho, 'utf8'));

test.after(() => fs.rmSync(RAIZ_TESTE, {recursive: true, force: true}));

test('lateral novo grava um arquivo por chat em sidechats/ e o índice como a fiel', async () => {
  const base = baseDe('novo');
  const {PASTA_LATERAIS, PASTA_CONVERSAS, PASTA_ESTUDO} = base;
  const {lateral} = criarAmbiente(base);
  const aberto = await lateral.metodos.sidechatOpen({refs: []});
  const id = String(aberto.id);
  assert.match(id, /^sc-[0-9a-f-]{36}$/);
  const arquivo = path.join(PASTA_LATERAIS, `${id}.json`);
  assert.ok(fs.existsSync(arquivo), `descritor lateral em sidechats/: ${arquivo}`);
  const texto = fs.readFileSync(arquivo, 'utf8');
  assert.equal(texto.endsWith('\n'), false, 'JSON.stringify fiel, sem newline final');
  const descritor = JSON.parse(texto);
  assert.deepEqual(Object.keys(descritor), CAMPOS_LATERAL, 'campos e ordem do descritor lateral fiel');
  assert.equal(descritor.id, id);
  assert.equal(descritor.mainSession, 'tutor/ses_local_1');
  assert.match(String(descritor.claude), new RegExp(`^${PASTA_CONVERSAS.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}/opencode-[0-9a-f-]{36}\\.json$`));
  const indice = path.join(PASTA_LATERAIS, 'index.json');
  assert.ok(fs.existsSync(indice), 'índice em sidechats/index.json');
  const textoIndice = fs.readFileSync(indice, 'utf8');
  assert.equal(textoIndice.endsWith('\n'), false);
  assert.deepEqual(JSON.parse(textoIndice), {version: 1, mapping: {'tutor/ses_local_1': id}});
  assert.equal(fs.existsSync(path.join(PASTA_ESTUDO, 'sidechats.json')), false, 'loja antiga não nasce mais');
  assert.deepEqual(await lateral.metodos.sidechatWarm({id}), {warmed: true});
  const nativo = lerJson(String(descritor.claude));
  assert.match(String(nativo.nativeSessionId), /^ses_servidor_\d+$/, 'ses_ cunhado pelo servidor no POST sem id');
  assert.deepEqual(Object.keys(nativo).slice(0, CAMPOS_NATIVO.length), CAMPOS_NATIVO);
  const envio = await lateral.metodos.sidechatPrompt({id, text: 'fala nova no lateral'});
  assert.equal(envio.sent, true, JSON.stringify(envio));
  const nativoDepois = lerJson(String(descritor.claude));
  assert.ok(nativoDepois.messages.some((/** @type {any} */ m) => JSON.stringify(m).includes('fala nova no lateral')));
  await lateral.metodos.sidechatSave({id, draft: 'rascunho fiel'});
  assert.equal(lerJson(arquivo).draft, 'rascunho fiel');
  assert.equal(fs.readFileSync(indice, 'utf8'), textoIndice, 'salvar descritor não reescreve o índice');
});

test('porte antigo (estudo/sidechats.json) migra uma vez, idempotente, sem perder a conversa', async () => {
  const base = baseDe('migracao');
  const {PASTA_LATERAIS, PASTA_CONVERSAS, PASTA_ESTUDO} = base;
  const SC_ANTIGO = 'sc-77777777-7777-4777-8777-777777777777';
  const U_ANTIGO = '88888888-8888-4888-8888-888888888888';
  fs.mkdirSync(PASTA_ESTUDO, {recursive: true});
  fs.writeFileSync(path.join(PASTA_ESTUDO, 'sidechats.json'), JSON.stringify({
    mapping: {'tutor/ses_local_1': SC_ANTIGO},
    descriptors: {[SC_ANTIGO]: {
      schemaVersion: 1, id: SC_ANTIGO, engine: 'opencode', courseId: 'curso-b1',
      mainSession: 'tutor/ses_local_1', createdAt: T(3), updatedAt: T(3), draft: 'rascunho antigo', delivery: null,
      messages: [
        {role: 'user', content: [{type: 'text', text: 'fala antiga do lateral'}]},
        {role: 'assistant', content: [{type: 'text', text: 'resposta antiga'}]},
      ],
      context: {mainSession: 'tutor/ses_local_1', refs: [], study: {title: '', xopp: ''}, at: T(3), digest: 'd', key: 'k'},
      contextDeliveredKey: '', serverId: 'ses_side_antigo', nativeId: U_ANTIGO, nativeSessionId: 'ses_side_antigo', model: 'opencode/modelo-antigo',
    }},
    counter: 1,
  }));
  const primeira = criarAmbiente(base);
  const lido = await primeira.lateral.metodos.sidechatRead({id: SC_ANTIGO});
  assert.deepEqual(lido.messages.map((m) => m.content[0].text), ['fala antiga do lateral', 'resposta antiga'], 'conversa preservada');
  assert.equal(lido.model, 'opencode/modelo-antigo');
  assert.equal(lido.draft, 'rascunho antigo');
  const arquivoLateral = path.join(PASTA_LATERAIS, `${SC_ANTIGO}.json`);
  assert.ok(fs.existsSync(arquivoLateral), 'descritor migrado vira arquivo próprio em sidechats/');
  const textoLateral = fs.readFileSync(arquivoLateral, 'utf8');
  const entrada = JSON.parse(textoLateral);
  assert.deepEqual(Object.keys(entrada), CAMPOS_LATERAL);
  assert.equal(entrada.claude, path.join(PASTA_CONVERSAS, `opencode-${U_ANTIGO}.json`));
  const indice = path.join(PASTA_LATERAIS, 'index.json');
  assert.deepEqual(JSON.parse(fs.readFileSync(indice, 'utf8')), {version: 1, mapping: {'tutor/ses_local_1': SC_ANTIGO}});
  assert.equal(fs.existsSync(path.join(PASTA_ESTUDO, 'sidechats.json')), false, 'loja antiga removida após migrar');
  const nativo = lerJson(path.join(PASTA_CONVERSAS, `opencode-${U_ANTIGO}.json`));
  assert.equal(nativo.id, U_ANTIGO);
  assert.equal(nativo.nativeSessionId, 'ses_side_antigo');
  assert.equal(nativo.model, 'opencode/modelo-antigo');
  assert.equal(nativo.preview, 'fala antiga do lateral');
  const textoIndice = fs.readFileSync(indice, 'utf8');
  const textoNativo = fs.readFileSync(path.join(PASTA_CONVERSAS, `opencode-${U_ANTIGO}.json`), 'utf8');
  const segunda = criarAmbiente(base);
  const reaberto = await segunda.lateral.metodos.sidechatRead({id: SC_ANTIGO});
  assert.deepEqual(reaberto.messages.map((m) => m.content[0].text), ['fala antiga do lateral', 'resposta antiga']);
  assert.equal(fs.readFileSync(arquivoLateral, 'utf8'), textoLateral, 'segunda leitura não reescreve o descritor');
  assert.equal(fs.readFileSync(indice, 'utf8'), textoIndice, 'segunda leitura não reescreve o índice');
  assert.equal(fs.readFileSync(path.join(PASTA_CONVERSAS, `opencode-${U_ANTIGO}.json`), 'utf8'), textoNativo, 'segunda leitura não reescreve o nativo');
});

test('lateral legado da fiel segue abrindo e adota arquivo próprio em sidechats/ sem tocar o legado', async () => {
  const base = baseDe('legado');
  const {PASTA_LATERAIS, PASTA_CONVERSAS} = base;
  const U_SL = '55555555-5555-4555-8555-555555555555';
  const SC = `sc-${U_SL}`;
  const BASE = '/pasta-antiga-da-1.5.3';
  const nativoLegado = {
    schemaVersion: 1, engine: 'opencode', id: U_SL, nativeSessionId: 'ses_lateral_legado1',
    nativeEstablished: true, courseId: 'curso-b1', started: T(2), preview: '', model: 'opencode/modelo-lateral',
    messages: [{role: 'user', content: [{type: 'text', text: 'Me ajude com fração'}]}],
  };
  const legado = {
    mapping: {'legado:conversations/opencode-22222222-2222-4222-8222-222222222222.json': SC},
    descriptors: {[SC]: {
      schemaVersion: 1, id: SC, engine: 'opencode', mainSession: 'legado:conversations/opencode-22222222-2222-4222-8222-222222222222.json',
      courseId: 'curso-b1', createdAt: T(2), updatedAt: T(3), draft: '', delivery: null,
      messages: [{role: 'user', content: [{type: 'text', text: 'Me ajude com fração'}]}],
      context: {mainSession: 'legado:conversations/opencode-22222222-2222-4222-8222-222222222222.json', refs: [], study: {title: '', xopp: ''}, at: T(2), digest: 'd', key: 'k'},
      contextDeliveredKey: '', nativePath: `${BASE}/conversations/opencode-${U_SL}.json`, legado: true,
      retomadaLegada: {nativeSessionId: 'ses_lateral_legado1', model: 'opencode/modelo-lateral', token: `legado:conversations/opencode-${U_SL}.json`,
        nativeId: U_SL, nativeEstablished: true, started: T(2), preview: ''},
    }},
  };
  const copiaLegado = JSON.stringify(legado);
  const sessaoLegada = 'legado:conversations/opencode-22222222-2222-4222-8222-222222222222.json';
  const {lateral} = criarAmbiente(base, {legado, sessaoPath: sessaoLegada});
  const aberta = await lateral.metodos.sidechatOpen({});
  assert.equal(aberta.id, SC);
  assert.equal(aberta.model, 'opencode/modelo-lateral');
  assert.deepEqual(aberta.messages.map((m) => m.content[0].text), ['Me ajude com fração']);
  const arquivo = path.join(PASTA_LATERAIS, `${SC}.json`);
  assert.ok(fs.existsSync(arquivo), 'adotado ganha descritor lateral próprio em sidechats/');
  const entrada = lerJson(arquivo);
  assert.deepEqual(Object.keys(entrada), CAMPOS_LATERAL);
  assert.equal(entrada.legado, undefined);
  assert.equal(entrada.claude, path.join(PASTA_CONVERSAS, `opencode-${U_SL}.json`));
  const nativo = lerJson(entrada.claude);
  assert.equal(nativo.id, U_SL);
  assert.equal(nativo.nativeSessionId, 'ses_lateral_legado1');
  assert.equal(nativo.model, 'opencode/modelo-lateral');
  assert.equal(JSON.stringify(legado), copiaLegado, 'fonte legada virtual intacta');
  const envio = await lateral.metodos.sidechatPrompt({id: SC, text: 'continua'});
  assert.equal(envio.sent, true, JSON.stringify(envio));
});

test('arquivo lateral corrompido é pulado e índice tolera entradas inválidas', async () => {
  const base = baseDe('corrompido');
  const {PASTA_LATERAIS, PASTA_CONVERSAS} = base;
  const U_BOM = '99999999-9999-4999-8999-999999999999';
  const SC_BOM = `sc-${U_BOM}`;
  const U_RUIM = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
  const SC_RUIM = `sc-${U_RUIM}`;
  fs.mkdirSync(PASTA_LATERAIS, {recursive: true});
  fs.mkdirSync(PASTA_CONVERSAS, {recursive: true});
  const U_NAT = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
  const caminhoNat = path.join(PASTA_CONVERSAS, `opencode-${U_NAT}.json`);
  fs.writeFileSync(caminhoNat, JSON.stringify({schemaVersion: 1, engine: 'opencode', id: U_NAT, nativeSessionId: 'ses_x1',
    nativeEstablished: true, courseId: 'curso-b1', started: T(1), preview: '', messages: []}));
  const bom = {schemaVersion: 1, id: SC_BOM, engine: 'opencode', courseId: 'curso-b1', mainSession: 'tutor/ses_local_1',
    createdAt: T(1), updatedAt: T(1), draft: '', delivery: null,
    messages: [{role: 'assistant', content: [{type: 'text', text: 'boa'}]}],
    context: {mainSession: 'tutor/ses_local_1', refs: [], study: {title: '', xopp: ''}, at: T(1), digest: '', key: ''},
    contextDeliveredKey: '', claude: caminhoNat};
  fs.writeFileSync(path.join(PASTA_LATERAIS, `${SC_BOM}.json`), JSON.stringify(bom));
  fs.writeFileSync(path.join(PASTA_LATERAIS, `${SC_RUIM}.json`), '{"schemaVersion":99}');
  fs.writeFileSync(path.join(PASTA_LATERAIS, 'index.json'), JSON.stringify({version: 1, mapping: {
    'tutor/ses_local_1': SC_BOM, 'tutor/outro': 'nao-e-lateral',
  }}));
  const {lateral} = criarAmbiente(base);
  const lida = await lateral.metodos.sidechatRead({id: SC_BOM});
  assert.deepEqual(lida.messages.map((m) => m.content[0].text), ['boa']);
  await assert.rejects(lateral.metodos.sidechatRead({id: SC_RUIM}), /não encontrado|Chat lateral/i);
});
