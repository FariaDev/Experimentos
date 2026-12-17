// @ts-check
/* Nota Markdown do Caderno (TASK-253): o renderer herdado da 1.5.3 chama
   `courseNotesRead({courseId, rel})`, `courseNotesWrite({...pedido, content,
   mtime, revision})`, `courseNotesReveal(pedido)` e
   `openExternal({kind: 'course-note', ...pedido})` — o preload fiel repassa o
   pedido inteiro. O Rust (`estudo.rs`) recebe `rel: String`; mandar o objeto
   dava "invalid args `rel` for command `casca_curso_notas_ler`: invalid type:
   map, expected a string" e o editor ficava vazio. O fake abaixo confere os
   argumentos pela assinatura lida do próprio `estudo.rs`, com o texto de erro
   do Tauri. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

import {nucleos, ajudantes} from '../casca-real/nucleos-casca.mjs';

const RAIZ = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const COURSE_ID = 'curso-sintetico';

/** Parâmetros `String` de cada `#[tauri::command] fn casca_curso_*` do `estudo.rs`.
    @returns {Map<string, string[]>} */
function paramsTextoDoRust() {
  const fonte = readFileSync(path.join(RAIZ, 'src-tauri/src/estudo.rs'), 'utf8');
  /** @type {Map<string, string[]>} */
  const assinaturas = new Map();
  for (const m of fonte.matchAll(/#\[tauri::command\]\s*pub fn (casca_curso_\w+)\s*\(([^)]*)\)/g)) {
    const textos = [...m[2].matchAll(/(\w+)\s*:\s*String\b/g)].map((p) => p[1]);
    assinaturas.set(m[1], textos);
  }
  return assinaturas;
}

const ASSINATURAS = paramsTextoDoRust();
/** @type {Array<[string, any]>} */
const comandos = [];
/** @type {Map<string, {conteudo: string, rev: number}>} */
const notas = new Map();
let configNoDisco = {
  vaultPath: '/tmp/casca-notas-args',
  courses: [{id: COURSE_ID, name: 'Matéria existente', path: '/tmp/casca-notas-args/existente'}],
};

/** Fake nomeado do lado Rust das notas do curso (`ler_nota`/`gravar_nota`/`criar_nota`).
    @param {string} comando @param {any} args */
function notaRust(comando, args) {
  for (const nome of ASSINATURAS.get(comando) || []) {
    const chave = nome.replace(/_([a-z])/g, (_, letra) => letra.toUpperCase());
    if (typeof args[chave] !== 'string') {
      const tipo = args[chave] && typeof args[chave] === 'object' ? 'map' : typeof args[chave];
      throw new Error(`invalid args \`${nome}\` for command \`${comando}\`: invalid type: ${tipo}, expected a string`);
    }
  }
  const nota = notas.get(args.rel);
  const saida = (/** @type {string} */ rel) => ({
    rel, title: rel.split('/').pop()?.replace(/\.md$/, ''), path: `/isolado/${rel}`, displayPath: rel,
    content: notas.get(rel)?.conteudo, mtime: 1, revision: String(notas.get(rel)?.rev),
  });
  switch (comando) {
    case 'casca_curso_notas_listar': return [...notas.keys()].map((rel) => ({rel, title: rel, mtime: 1}));
    case 'casca_curso_notas_criar': notas.set(args.rel, {conteudo: args.conteudo, rev: 1}); return saida(args.rel);
    case 'casca_curso_notas_ler': if (!nota) throw new Error(`NOTA_CAMINHO ${args.rel}`); return saida(args.rel);
    case 'casca_curso_notas_gravar':
      if (!nota) throw new Error(`NOTA_CAMINHO ${args.rel}`);
      if (args.revisao !== String(nota.rev)) throw new Error('NOTA_MUDOU');
      notas.set(args.rel, {conteudo: args.conteudo, rev: nota.rev + 1});
      return saida(args.rel);
    default: return undefined;
  }
}

globalThis.__summaB7 = {nucleos, ajudantes};
globalThis.window = globalThis;
globalThis.location = /** @type {any} */ ({search: '?tema=claro', href: 'tauri://localhost/casca.html?tema=claro'});
globalThis.__TAURI__ = {event: {listen: async () => () => {}}};
globalThis.__TAURI_INTERNALS__ = {
  invoke: async (/** @type {string} */ comando, /** @type {any} */ args = {}) => {
    comandos.push([comando, args]);
    if (comando === 'casca_config') {
      return {
        dir: '/tmp/casca-notas-args', medir: false, tutorFake: true, tutorBinario: '',
        capturarDisponivel: true, pdf: '/iso/prova.pdf',
        estadoJson: JSON.stringify({pdfs: [], courseId: COURSE_ID, activeCourseId: COURSE_ID, session: 'sessao-notas-args'}),
      };
    }
    if (comando === 'casca_config_ler') return {existe: true, config: configNoDisco, vault_existe: true};
    if (comando === 'casca_config_gravar') {
      configNoDisco = JSON.parse(args.configJson);
      return {ok: true};
    }
    if (comando === 'casca_escolher') return {caminho: '/tmp/casca-notas-args'};
    if (comando === 'casca_livre_promover_preparar') {
      return {
        status: 'prepared', token: args.token, at: '', materiais: [],
        folderName: 'nova', folderPath: '/tmp/casca-notas-args/nova',
        parentDir: args.parentDir, stagingPath: '/tmp/casca-notas-args/palco',
      };
    }
    if (comando.startsWith('casca_curso_') && ASSINATURAS.has(comando)) return notaRust(comando, args);
    if (comando === 'casca_livros_listar') return ['a'.repeat(64)];
    if (comando === 'casca_livro_ler' && args.nome === 'indice.json') return btoa(JSON.stringify({blocos: []}));
    if (comando === 'casca_pending_ler') return {items: [], attachments: [], pdfs: [], held: false, live: false};
    if (comando === 'casca_retomada_ler') return null;
    if (comando === 'casca_estudo_ler') return null;
    if (comando === 'casca_tutor_pasta_conversa') return `/tmp/casca-notas-args/runtime/opencode-workspaces/${args.id}`;
    if (comando === 'casca_tutor_http') {
      if (args?.metodo === 'POST' && args?.rota === '/api/session') {
        let pedido = {};
        try { pedido = args.corpo ? JSON.parse(args.corpo) : {}; } catch { pedido = {}; }
        return {status: 200, payload: {data: {id: pedido.id || 'ses_notas_1'}}};
      }
      return {status: 200, payload: {data: {}}};
    }
    if (comando === 'casca_chat_pdf_concedidos') return [];
    return undefined;
  },
};

await import('../casca-real/shim-boot.mjs');
const desk = /** @type {any} */ (globalThis.window).desk;

/** Os argumentos do último `comando` invocado. @param {string} comando */
const ultimo = (comando) => comandos.filter(([c]) => c === comando).at(-1)?.[1];

test('a assinatura lida do estudo.rs tem `rel: String` nos comandos das notas', () => {
  for (const comando of ['casca_curso_notas_ler', 'casca_curso_notas_gravar', 'casca_curso_revelar', 'casca_curso_abrir_obsidian']) {
    assert.ok(ASSINATURAS.get(comando)?.includes('rel'), `${comando} sem rel: String no estudo.rs`);
  }
});

test('lista vazia com tutor fake não cria notas no disco e passa o id da matéria', async () => {
  await desk.init();
  assert.deepEqual(await desk.courseNotesList(COURSE_ID), []);
  assert.deepEqual(ultimo('casca_curso_notas_listar'), {courseId: COURSE_ID});
  assert.equal(ultimo('casca_curso_notas_criar'), undefined);
});

test('nota existente abre pelo pedido fiel {courseId, rel} com o texto', async () => {
  notas.set('Notas/Aula 1 — funções.md', {conteudo: 'Funções contínuas, limites e o teorema do valor intermediário.', rev: 1});
  notas.set('Notas/Aula 2 — derivadas.md', {conteudo: 'Regra da cadeia e derivada de x^2.', rev: 1});
  const lista = await desk.courseNotesList(COURSE_ID);
  assert.deepEqual(lista.map((/** @type {any} */ n) => n.rel), ['Notas/Aula 1 — funções.md', 'Notas/Aula 2 — derivadas.md']);
  const nota = await desk.courseNotesRead({courseId: COURSE_ID, rel: lista[0].rel});
  assert.match(nota.content, /Funções contínuas, limites e o teorema do valor intermediário/);
  assert.equal(nota.displayPath, lista[0].rel);
  assert.deepEqual(ultimo('casca_curso_notas_ler'), {courseId: COURSE_ID, rel: lista[0].rel});
});

test('Salvar grava pelo pedido fiel e o conflito continua nomeado', async () => {
  const pedido = {courseId: COURSE_ID, rel: 'Notas/Aula 2 — derivadas.md'};
  const lida = await desk.courseNotesRead(pedido);
  const salva = await desk.courseNotesWrite({...pedido, content: `${lida.content}\nRevisar a regra da cadeia.\n`, mtime: lida.mtime, revision: lida.revision});
  assert.equal(ultimo('casca_curso_notas_gravar').courseId, COURSE_ID);
  assert.equal(salva.rel, pedido.rel);
  assert.match((await desk.courseNotesRead(pedido)).content, /Revisar a regra da cadeia\./);
  await assert.rejects(desk.courseNotesWrite({...pedido, content: 'velha', mtime: lida.mtime, revision: lida.revision}), /note\.error\.changed/);
});

test('revelar e "Abrir" no Obsidian mandam o rel em texto e o id ao Rust', async () => {
  const pedido = {courseId: COURSE_ID, rel: 'Notas/Aula 1 — funções.md'};
  await desk.courseNotesReveal(pedido);
  assert.deepEqual(ultimo('casca_curso_revelar'), pedido);
  await desk.openExternal({kind: 'course-note', ...pedido});
  assert.deepEqual(ultimo('casca_curso_abrir_obsidian'), pedido);
});

test('pedido sem rel falha com o valor recebido e o formato esperado', async () => {
  await assert.rejects(desk.courseNotesRead({courseId: COURSE_ID}), /esperado \{courseId, rel: string\}/);
});

test('pedidos de outra matéria ou da Livre não chegam ao disco', async () => {
  const antes = comandos.length;
  await assert.rejects(desk.courseNotesList('mesa-free'), /note\.error\.badPath/);
  await assert.rejects(desk.courseNotesRead({courseId: 'outra', rel: 'Notas/Aula 1 — funções.md'}), /note\.error\.badPath/);
  assert.ok(comandos.slice(antes).every(([c]) => !c.startsWith('casca_curso_notas_')));
});

/* Mesma família de incompatibilidade (auditoria TASK-253): o renderer fiel
   manda o booleano cru e o host da 1.5.3 grava `enabled !== false` /
   `enabled === true`; o shim lia `payload.notice`/`payload.enabled` e
   gravava sempre `false`. */
test('preferências de passividade e busca na web recebem o booleano do renderer fiel', async () => {
  const estadoGravado = () => JSON.parse(ultimo('casca_gravar_estado').estadoJson);
  await desk.passivityPreference(true);
  assert.equal(estadoGravado().passivityNotice, true);
  await desk.passivityPreference(false);
  assert.equal(estadoGravado().passivityNotice, false);
  await desk.webSearchPreference(true);
  assert.equal(estadoGravado().webSearch, true);
  await desk.webSearchPreference(false);
  assert.equal(estadoGravado().webSearch, false);
});

test('Abrir resultado Markdown retorna dados da matéria e abre a nota no Caderno', async () => {
  const rel = 'Notas/Topologia.md';
  notas.set(rel, {conteudo: 'Uma esfera topológica sintética.', rev: 1});
  const eventos = [];
  const despacho = globalThis.dispatchEvent;
  globalThis.dispatchEvent = (evento) => { eventos.push(evento); return true; };
  try {
    const {hits} = await desk.studySearch({query: 'esfera topológica'});
    const hit = hits.find((/** @type {any} */ item) => item.id.startsWith('nc:'));
    assert.ok(hit);
    const {destination, data} = await desk.studySearchOpen({id: hit.id});
    assert.equal(data.courseId, COURSE_ID);
    assert.equal(destination.rel, rel);
    await new Promise((resolve) => setTimeout(resolve, 0));
    assert.equal(eventos.find((evento) => evento.type === 'desk-open-notebook-note')?.detail, rel);
  } finally {
    globalThis.dispatchEvent = despacho;
    notas.delete(rel);
  }
});

test('depois de promover Livre, escopo das notas é a matéria nova, não a matéria em cache', async () => {
  await desk.switchCourse('mesa-free');
  const resultado = await desk.freePromote({name: 'Matéria nova'});
  assert.equal(resultado.created, true);
  const id = resultado.course.id;
  assert.notEqual(id, COURSE_ID);
  assert.ok(configNoDisco.courses.some((curso) => curso.id === id));
  assert.equal(resultado.data.courseId, id);
  await desk.courseNotesList(id);
  assert.deepEqual(ultimo('casca_curso_notas_listar'), {courseId: id});
});

test('Abrir resultado Markdown recusa enquanto a aba Caderno estiver oculta', async () => {
  const salvo = configNoDisco;
  const {ui} = await desk.languageGet();
  const rel = 'Notas/Topologia.md';
  const eventos = [];
  const despacho = globalThis.dispatchEvent;
  globalThis.dispatchEvent = (evento) => { eventos.push(evento); return true; };
  notas.set(rel, {conteudo: 'Uma esfera topológica sintética.', rev: 1});
  try {
    await desk.languageSet({ui: 'pt-BR'});
    await desk.saveConfig({...salvo, desk: {...salvo.desk, notebookTab: false}});
    const {hits} = await desk.studySearch({query: 'esfera topológica'});
    const hit = hits.find((/** @type {any} */ item) => item.id.startsWith('nc:'));
    assert.ok(hit);
    await assert.rejects(desk.studySearchOpen({id: hit.id}), /aba Caderno está oculta/);
    await desk.languageSet({ui: 'en'});
    await assert.rejects(desk.studySearchOpen({id: hit.id}), /The Notebook tab is hidden/);
  } finally {
    await new Promise((resolve) => setTimeout(resolve, 0));
    globalThis.dispatchEvent = despacho;
    notas.delete(rel);
    await desk.saveConfig(salvo);
    await desk.languageSet({ui});
  }
  assert.ok(eventos.every((evento) => evento.type !== 'desk-open-notebook-note'));
});
