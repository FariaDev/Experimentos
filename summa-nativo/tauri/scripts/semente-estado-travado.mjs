// @ts-check
/* Estado travado compartilhado dos pares fiel 1.5.3 × porte Tauri e presets
   legados dos roteiros migrados. Único lugar que grava sementes de estado de
   par no harness. Cada função recebe o instante por parâmetro (nunca Date.now
   aqui) e grava o MESMO estado de dados dos dois lados; o hash é o sha256 do
   JSON canônico da projeção de dados (sem tema/bounds/voláteis). */
import {createHash} from 'node:crypto';
import {copyFileSync, cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, symlinkSync, writeFileSync} from 'node:fs';
import path from 'node:path';
import reviewschedule from '../casca-real/src/generated/reviewschedule.core.js';
import studystats from '../casca-real/src/generated/studystats.core.js';
import {DESCRITOR_TUTOR, SESSAO_TUTOR} from '../casca-real/tutor-fake.mjs';
export const NOMES_ESTADO_TRAVADO = Object.freeze(['mesa-limpa', 'plano-congelado', 'plano-congelado-vazio', 'revisao-b7a', 'plano-com-prova-b11f6']);
export const INSTANTE_CONGELADO_MS = Date.parse('2026-12-14T15:00:00.000Z');
export const CURSO_ID = 'curso-b1';
export const CURSO_ID_CONGELADO = 'curso-b1';
/** Único formato de `pdf-notes.json` vazio nos dois lados. */
export const TEXTO_PDF_NOTES_VAZIO = '{}\n';
const SEGUNDOS_TIMER = 120;
const UUID_SESSAO_SINTETICA = '00000000-0000-4000-8000-000000000001';
const MARCADOR_PADRAO = 'Estudo (B.1)';
const BOUNDS_PADRAO = Object.freeze({x: 40, y: 50, width: 1100, height: 700});
/** O dia local como os dois motores calculam (`localDay` fiel). */
export function diaLocalDe(segundos) {
  const off = new Date(segundos * 1000).getTimezoneOffset();
  return Number(studystats.dayNumber(Math.floor(segundos), Math.abs(off), off > 0));
}
function diaDoInstante(ms) {
  const desloc = new Date(ms).getTimezoneOffset();
  return Number(studystats.dayNumber(Math.floor(ms / 1000), Math.abs(desloc), desloc > 0));
}
/** O dia local do instante congelado (chave de hoje na loja). */
export function diaCongelado(instanteMs = INSTANTE_CONGELADO_MS) {
  return diaDoInstante(instanteMs);
}
function montarSementeRevisao(defs) {
  const reviewItens = defs.map((d) => ({question: d.question, attempt: '', difficulty: '', ref: {name: 'sintetico.pdf', page: 2, path: ''}}));
  const agendaItens = defs.map((d, i) => ({...reviewItens[i], id: createHash('sha1').update(String(reviewschedule.keySource(d.question, 'sintetico.pdf', 2, '', ''))).digest('hex').slice(0, 16),
    active: true, createdAt: 0, due: d.due, interval: 1, reps: 1, lapses: 0, lastResult: null, history: []}));
  return {reviewStore: {[CURSO_ID]: reviewItens}, scheduleStore: {version: 1, courses: {[CURSO_ID]: {items: agendaItens}}}};
}
/** Semente B7a: 4 itens com due -1/0/+1/+3 no dia local do instante dado. */
export function sementeRevisao(instanteMs = INSTANTE_CONGELADO_MS) {
  const hoje = diaLocalDe(Math.floor(instanteMs / 1000));
  const defs = [{question: 'O que o teorema garante?', due: hoje - 1}, {question: 'Qual é a derivada de x^2?', due: hoje},
    {question: 'Quando uma matriz é diagonalizável?', due: hoje + 1}, {question: 'O que é uma série convergente?', due: hoje + 3}];
  return {...montarSementeRevisao(defs), vencendoHoje: 2, hoje};
}
/** Mesa limpa: um item vencendo só daqui a `diasFuturos` dias. */
export function sementeRevisaoFutura(diasFuturos = 30, instanteMs = INSTANTE_CONGELADO_MS) {
  const hoje = diaLocalDe(Math.floor(instanteMs / 1000));
  const due = hoje + diasFuturos;
  return {...montarSementeRevisao([{question: 'O que o teorema garante?', due}]), vencendoHoje: 0, hoje, due};
}
/** Grava review.json/review-schedule.json em `dir` (cria a pasta). */
export function escreverSementeRevisao(dir, semente) {
  mkdirSync(dir, {recursive: true});
  writeFileSync(path.join(dir, 'review.json'), `${JSON.stringify(semente.reviewStore, null, 1)}\n`);
  writeFileSync(path.join(dir, 'review-schedule.json'), `${JSON.stringify(semente.scheduleStore, null, 1)}\n`);
}
/** O `studyPlan` limpo: uma tarefa só, marcada e sem texto. */
export function planoLimpo() {
  return {tasks: [{id: 'tarefa-mesa-limpa', text: '', done: true, pdf: '', page: 0}], notes: '', exams: [], examDismissedOn: ''};
}
/** Grava a revisão de mesa limpa em `dirEstudo` e devolve o plano limpo. */
export function escreverSementeMesaLimpa(dirEstudo, instanteMs = INSTANTE_CONGELADO_MS) {
  const semente = sementeRevisaoFutura(30, instanteMs);
  escreverSementeRevisao(dirEstudo, semente);
  return {plano: planoLimpo(), hoje: semente.hoje, due: semente.due};
}
function dataLocalDe(ms) {
  const d = new Date(ms);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
/** Plano congelado normal ou vazio, com a prova em +3 dias do instante. */
export function planoCongelado(cena = 'normal', instanteMs = INSTANTE_CONGELADO_MS) {
  if (cena === 'vazio') return {tasks: [], notes: 'Notas sintéticas do plano vazio.', exams: [], examDismissedOn: ''};
  return {tasks: [
    {id: 'tarefa-b7-1', text: 'Ler o capítulo 1 do livro sintético', done: true, pdf: '', page: 1},
    {id: 'tarefa-b7-2', text: 'Fazer o exercício 1.2 (f(3))', done: false, pdf: '', page: 3},
    {id: 'tarefa-b7-3', text: 'Revisar limites e continuidade', done: false, pdf: '', page: 2},
  ], notes: 'Plano sintético da prova B.7.', exams: [{id: 'prova-b7-1', date: dataLocalDe(instanteMs + 3 * 24 * 60 * 60 * 1000), name: 'Simulado sintético B.7'}], examDismissedOn: ''};
}
function planoComProvaB11f6(instanteMs) {
  return {tasks: [{id: 'tarefa-b11f6', text: 'Revisar derivadas', done: false, pdf: '', page: 0}], notes: '',
    exams: [{id: 'prova-b11f6', date: dataLocalDe(instanteMs + 3 * 24 * 60 * 60 * 1000), name: 'Simulado B.11f6'}], examDismissedOn: ''};
}
/** A loja `study-stats.json` congelada (objeto novo a cada chamada). */
export function montarStoreStatsCongelado(instanteMs = INSTANTE_CONGELADO_MS) {
  const hoje = diaDoInstante(instanteMs);
  const activity = {};
  const segundosPorDia = [1800, 2700, 1200, 3600, 900, 2400];
  for (let i = 0; i < 6; i++) activity[String(hoje - i)] = {[CURSO_ID_CONGELADO]: {seconds: segundosPorDia[i], sessions: 1 + (i % 3)}};
  const prompts = Array.from({length: 4}, (_, i) => ({id: `semente-b7-${i}`, day: hoje - i, courseId: CURSO_ID_CONGELADO,
    engine: 'opencode', model: 'fake-opencode', attempt: 1}));
  const timer = {running: true, idle: false, held: false, courseId: CURSO_ID_CONGELADO,
    startedAt: instanteMs - SEGUNDOS_TIMER * 1000, seconds: SEGUNDOS_TIMER, lastSession: null};
  return {version: 1, activity, prompts, usage: {}, meta: {
    createdAt: Math.floor((instanteMs - 6 * 24 * 60 * 60 * 1000) / 1000), activeAt: Math.floor(instanteMs / 1000),
    resetAt: 0, frozen: true, beats: {[CURSO_ID_CONGELADO]: 0}, timer, boot: {id: '', at: 0}, seen: [], seenStable: [],
  }};
}
export function textoStoreStatsCongelado(instanteMs = INSTANTE_CONGELADO_MS) {
  return `${JSON.stringify(montarStoreStatsCongelado(instanteMs), null, 1)}\n`;
}
function canonizar(valor) {
  if (valor === null || typeof valor !== 'object') {
    if (valor === undefined) return 'null';
    if (typeof valor === 'number' && !Number.isFinite(valor)) return 'null';
    return JSON.stringify(valor);
  }
  if (Array.isArray(valor)) return `[${valor.map((item) => canonizar(item === undefined ? null : item)).join(',')}]`;
  const chaves = Object.keys(valor).filter((chave) => valor[chave] !== undefined).sort();
  return `{${chaves.map((chave) => `${JSON.stringify(chave)}:${canonizar(valor[chave])}`).join(',')}}`;
}
/** sha256 hex do JSON canônico (chaves ordenadas, sem espaços, UTF-8). */
export function hashEstadoDados(projecao) {
  if (!projecao || typeof projecao !== 'object' || Array.isArray(projecao)) {
    throw new Error(`hashEstadoDados: recebido ${JSON.stringify(projecao)}; esperado objeto de projeção do estado de dados`);
  }
  return createHash('sha256').update(canonizar(projecao), 'utf8').digest('hex');
}
function lerJson(caminho) {
  if (!existsSync(caminho)) return null;
  try { return JSON.parse(readFileSync(caminho, 'utf8')); } catch { return {__ilegivel: true}; }
}
function normalizarPlano(plano) {
  if (!plano || typeof plano !== 'object' || Array.isArray(plano)) return null;
  const tasks = Array.isArray(plano.tasks) ? plano.tasks.map((t) => ({id: String(t?.id ?? ''), text: String(t?.text ?? ''),
    done: !!t?.done, pdf: String(t?.pdf ?? ''), page: Number(t?.page ?? 0)})) : [];
  const exams = Array.isArray(plano.exams) ? plano.exams.map((e) => ({id: String(e?.id ?? ''), date: String(e?.date ?? ''), name: String(e?.name ?? '')})) : [];
  return {tasks, notes: String(plano.notes ?? ''), exams, examDismissedOn: String(plano.examDismissedOn ?? '')};
}
function normalizarStats(stats) {
  if (!stats || typeof stats !== 'object' || Array.isArray(stats)) return null;
  const meta = stats.meta && typeof stats.meta === 'object' ? stats.meta : {};
  const t = meta.timer && typeof meta.timer === 'object' ? meta.timer : {};
  const timer = {running: t.running ?? null, idle: t.idle ?? null, held: t.held ?? null,
    courseId: t.courseId ?? null, startedAt: t.startedAt ?? null, seconds: t.seconds ?? null, lastSession: t.lastSession ?? null};
  return {version: stats.version ?? null, activity: stats.activity ?? {}, prompts: stats.prompts ?? [], usage: stats.usage ?? {},
    meta: {createdAt: meta.createdAt ?? null, resetAt: meta.resetAt ?? null, frozen: meta.frozen ?? null, timer}};
}
function sha256Texto(texto) {
  return createHash('sha256').update(texto).digest('hex');
}
function arquivosSob(raiz) {
  if (!existsSync(raiz)) return [];
  const encontrados = [];
  const pilha = [raiz];
  while (pilha.length) {
    const atual = pilha.pop();
    for (const entrada of readdirSync(atual, {withFileTypes: true}).sort((a, b) => a.name.localeCompare(b.name))) {
      const abs = path.join(atual, entrada.name);
      if (entrada.isDirectory()) pilha.push(abs);
      else if (entrada.isFile()) encontrados.push(path.relative(raiz, abs).split(path.sep).join('/'));
    }
  }
  return encontrados.sort();
}
function digestPasta(raiz) {
  if (!existsSync(raiz) || !statSync(raiz).isDirectory()) return null;
  const arquivos = arquivosSob(raiz).map((rel) => ({caminho: rel,
    sha256: sha256Texto(readFileSync(path.join(raiz, ...rel.split('/'))).toString('base64'))}));
  /* Lista de arquivos, não projeção: hashEstadoDados recusa array (achado na captura real 17/12, livros/ do porte). */
  return createHash('sha256').update(canonizar(arquivos), 'utf8').digest('hex');
}
function lerNotas(pastaCurso) {
  const dir = pastaCurso ? path.join(pastaCurso, 'Notas') : '';
  if (!dir || !existsSync(dir)) return [];
  return arquivosSob(dir).filter((rel) => rel.endsWith('.md')).map((rel) => ({
    caminho: rel, sha256: sha256Texto(readFileSync(path.join(dir, ...rel.split('/')), 'utf8'))}));
}
function normalizarSessoes(sessoes) {
  if (!Array.isArray(sessoes) || sessoes.length === 0) return null;
  return sessoes.map((s) => ({engine: String(s?.engine ?? ''), started: Number(s?.started ?? 0), preview: String(s?.preview ?? '')}));
}
function sessoesDoFiel(raiz, desk) {
  const caminhoSessao = typeof desk?.session === 'string' ? desk.session : '';
  if (!caminhoSessao) return null;
  const descriptor = lerJson(caminhoSessao);
  return descriptor && typeof descriptor === 'object' ? normalizarSessoes([descriptor]) : null;
}
function sessoesDoPorte(raiz) {
  const loja = lerJson(path.join(raiz, 'estudo', 'tutor-sessoes.json'));
  return loja && typeof loja === 'object' ? normalizarSessoes(loja.sessions) : null;
}
function projetarFiel(raiz) {
  const desk = lerJson(path.join(raiz, 'desk.json')) || {};
  const config = lerJson(path.join(raiz, 'config.json')) || {};
  const cursoId = String(desk.courseId ?? config.courses?.[0]?.id ?? CURSO_ID);
  const plano = desk.studyPlan ?? desk.courseStates?.[cursoId]?.studyPlan ?? desk.courseStates?.[cursoId]?.state?.studyPlan ?? null;
  const pastaCurso = config.courses?.[0]?.path ? String(config.courses[0].path) : '';
  return {versao: 1, cursoId, studyPlan: normalizarPlano(plano),
    review: lerJson(path.join(raiz, 'review.json')), reviewSchedule: lerJson(path.join(raiz, 'review-schedule.json')),
    pdfNotes: lerJson(path.join(raiz, 'pdf-notes.json')), studyStats: normalizarStats(lerJson(path.join(raiz, 'study-stats.json'))),
    cards: lerJson(path.join(raiz, 'cards.json')), tutorSessoes: sessoesDoFiel(raiz, desk),
    notas: lerNotas(pastaCurso), livrosDigest: digestPasta(path.join(raiz, 'livros'))};
}
function projetarPorte(raiz) {
  const estado = lerJson(path.join(raiz, 'estado.json')) || {};
  const config = lerJson(path.join(raiz, 'config.json')) || {};
  const cursoId = String(estado.courseId ?? config.courses?.[0]?.id ?? CURSO_ID);
  const estudo = path.join(raiz, 'estudo');
  const pastaCurso = config.courses?.[0]?.path ? String(config.courses[0].path) : '';
  return {versao: 1, cursoId, studyPlan: normalizarPlano(estado.studyPlan),
    review: lerJson(path.join(estudo, 'review.json')), reviewSchedule: lerJson(path.join(estudo, 'review-schedule.json')),
    pdfNotes: lerJson(path.join(estudo, 'pdf-notes.json')), studyStats: normalizarStats(lerJson(path.join(estudo, 'study-stats.json'))),
    cards: lerJson(path.join(estudo, 'cards.json')), tutorSessoes: sessoesDoPorte(raiz),
    notas: lerNotas(pastaCurso), livrosDigest: digestPasta(path.join(raiz, 'livros'))};
}
function projetarEstado(lado, raiz) {
  return lado === 'fiel' ? projetarFiel(raiz) : projetarPorte(raiz);
}
function exigirOpcao(condicao, mensagem) { if (!condicao) throw new Error(mensagem); }
function rotuloDe(ms) {
  const d = new Date(ms);
  const pad2 = (n) => String(n).padStart(2, '0');
  return `${pad2(d.getDate())}/${pad2(d.getMonth() + 1)}, ${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}
function gravarJson(caminho, valor, espacos = 2) {
  mkdirSync(path.dirname(caminho), {recursive: true});
  writeFileSync(caminho, `${JSON.stringify(valor, null, espacos)}\n`);
}
function prepararPreset(nome, opcoes) {
  const instanteMs = Number.isFinite(opcoes.instanteMs) ? Number(opcoes.instanteMs) : INSTANTE_CONGELADO_MS;
  if (nome === 'mesa-limpa') return {instanteMs, plano: planoLimpo(), review: sementeRevisaoFutura(30, instanteMs), stats: false};
  if (nome === 'plano-congelado' || nome === 'plano-congelado-vazio') {
    const cena = nome === 'plano-congelado-vazio' ? 'vazio' : (opcoes.cena || 'normal');
    return {instanteMs, plano: planoCongelado(cena, instanteMs), review: sementeRevisao(instanteMs), stats: true};
  }
  if (nome === 'revisao-b7a') return {instanteMs, plano: planoLimpo(), review: sementeRevisao(instanteMs), stats: false};
  if (nome === 'plano-com-prova-b11f6') return {instanteMs, plano: planoComProvaB11f6(instanteMs), review: null, stats: false};
  throw new Error(`montarEstadoTravado: nome=${JSON.stringify(nome)}; esperado um de ${NOMES_ESTADO_TRAVADO.join(', ')}`);
}
function copiarFixtureLivros(raiz, fixture) {
  const origem = fixture && typeof fixture.livros === 'string' ? fixture.livros : '';
  if (!origem || !existsSync(origem)) return;
  const destino = path.join(raiz, 'livros');
  rmSync(destino, {recursive: true, force: true});
  cpSync(origem, destino, {recursive: true});
}
function escreverConfigFiel(raiz, ctx) {
  const pastaCurso = path.resolve(raiz, ctx.pastaCurso);
  mkdirSync(path.join(pastaCurso, 'Notas'), {recursive: true});
  const curso = {id: ctx.cursoId, name: ctx.nomeCurso, path: pastaCurso, folder: pastaCurso, workspaceId: ctx.cursoId,
    live: {structure: [{id: 'leitura-1', label: 'Enunciado', type: 'pdf'}]}};
  gravarJson(path.join(raiz, 'config.json'), {vaultPath: ctx.vaultPath ?? raiz, courses: [curso],
    desk: {panels: {[ctx.cursoId]: [{label: 'Enunciado', toggle: 'Formulário'}]}}});
  return pastaCurso;
}
function escreverConfigPorte(raiz, ctx) {
  const pastaCurso = path.resolve(raiz, ctx.pastaCurso);
  mkdirSync(pastaCurso, {recursive: true});
  gravarJson(path.join(raiz, 'config.json'), {vaultPath: '', runtimePath: raiz, piPath: '', claudePath: '', xournalPath: '',
    opencodePath: ctx.opencodePath ?? '', courses: [{id: ctx.cursoId, name: ctx.nomeCurso, path: pastaCurso, color: '#graphite'}], hiddenCourses: []});
  return pastaCurso;
}
function criarSessaoFiel(raiz, ctx) {
  if (typeof ctx.criarSessao === 'function') return ctx.criarSessao({runtime: raiz, courseId: ctx.cursoId, engine: 'opencode'});
  if (typeof ctx.sessao === 'string' && ctx.sessao) return ctx.sessao;
  const dir = path.join(raiz, 'conversations');
  mkdirSync(dir, {recursive: true});
  const arquivo = path.join(dir, `opencode-${UUID_SESSAO_SINTETICA}.json`);
  gravarJson(arquivo, {schemaVersion: 1, engine: 'opencode', id: UUID_SESSAO_SINTETICA, nativeSessionId: null,
    nativeEstablished: false, courseId: ctx.cursoId, started: ctx.instanteMs, preview: ''});
  return arquivo;
}
function escreverLojas(dir, ctx) {
  mkdirSync(dir, {recursive: true});
  if (ctx.review) escreverSementeRevisao(dir, ctx.review);
  if (ctx.pdfNotes) writeFileSync(path.join(dir, 'pdf-notes.json'), ctx.pdfNotes);
  if (ctx.stats) writeFileSync(path.join(dir, 'study-stats.json'), textoStoreStatsCongelado(ctx.instanteMs));
}
function montarLadoFiel(raiz, ctx) {
  mkdirSync(path.join(raiz, 'config'), {recursive: true});
  mkdirSync(path.join(raiz, 'home'), {recursive: true});
  mkdirSync(path.join(raiz, 'tmp'), {recursive: true});
  escreverLojas(raiz, ctx);
  const pastaCurso = escreverConfigFiel(raiz, ctx);
  const sessao = criarSessaoFiel(raiz, ctx);
  const desk = {courseId: ctx.cursoId, session: sessao, studyPlan: ctx.plano,
    courseStates: {[ctx.cursoId]: {session: sessao, sessions: [{path: sessao}], studyPlan: ctx.plano, state: {studyPlan: ctx.plano}}},
    theme: ctx.tema === 'escuro' ? 'dark' : 'light', uiLanguage: ctx.uiLanguage, bounds: ctx.bounds,
    releaseNotesSeen: ctx.releaseNotesSeen, pdfs: [], ...ctx.extrasDesk};
  gravarJson(path.join(raiz, 'desk.json'), desk);
  gravarJson(path.join(raiz, 'estado.json'), {theme: desk.theme, uiLanguage: ctx.uiLanguage, bounds: ctx.bounds, releaseNotesSeen: ctx.releaseNotesSeen, ...ctx.extrasEstado});
  return pastaCurso;
}
function montarLadoPorte(raiz, ctx) {
  mkdirSync(path.join(raiz, ctx.cursoId), {recursive: true});
  mkdirSync(path.join(raiz, 'dados'), {recursive: true});
  const estudo = path.join(raiz, 'estudo');
  escreverLojas(estudo, ctx);
  if (ctx.tutorSessoes) {
    gravarJson(path.join(estudo, 'tutor-sessoes.json'), {counter: 1, current: 'ses_local_1', selecao: null, resumos: {},
      sessions: [{id: 'ses_local_1', path: 'tutor/ses_local_1', label: rotuloDe(ctx.instanteMs), preview: '',
        started: ctx.instanteMs, engine: 'opencode', origin: 'mesa', model: '', instruida: false}]});
  }
  const pastaCurso = escreverConfigPorte(raiz, ctx);
  gravarJson(path.join(raiz, 'estado.json'), {theme: ctx.tema === 'escuro' ? 'dark' : 'light', chatWidth: 390, pdfSplit: 0.5,
    releaseNotesSeen: ctx.releaseNotesSeen, uiLanguage: ctx.uiLanguage, studyPlan: ctx.plano, ...ctx.extrasEstado});
  gravarJson(path.join(raiz, 'janela-limites.json'), ctx.bounds);
  return pastaCurso;
}
/** Monta o estado travado no lado pedido e devolve o hash lido do disco. @param {string} nome @param {Record<string, any>} opcoes */
export function montarEstadoTravado(nome, opcoes = {}) {
  exigirOpcao(NOMES_ESTADO_TRAVADO.includes(nome), `montarEstadoTravado: nome=${JSON.stringify(nome)}; esperado um de ${NOMES_ESTADO_TRAVADO.join(', ')}`);
  exigirOpcao(opcoes.lado === 'fiel' || opcoes.lado === 'porte', `montarEstadoTravado: lado=${JSON.stringify(opcoes.lado)}; esperado 'fiel' ou 'porte'`);
  exigirOpcao(typeof opcoes.raiz === 'string' && opcoes.raiz !== '', `montarEstadoTravado: raiz=${JSON.stringify(opcoes.raiz)}; esperado caminho não vazio`);
  const preset = prepararPreset(nome, opcoes);
  const tema = opcoes.tema === 'escuro' ? 'escuro' : 'claro';
  const cursoId = opcoes.cursoId ?? CURSO_ID;
  const nomeCurso = opcoes.nomeCurso ?? MARCADOR_PADRAO;
  const ctx = {...preset, tema, cursoId, nomeCurso, vaultPath: opcoes.vaultPath, opencodePath: opcoes.opencodePath,
    pastaCurso: opcoes.pastaCurso ?? (opcoes.lado === 'fiel' ? nomeCurso : cursoId),
    sessao: opcoes.sessao, criarSessao: opcoes.criarSessao, bounds: opcoes.bounds ?? BOUNDS_PADRAO,
    uiLanguage: opcoes.uiLanguage ?? 'pt-BR', releaseNotesSeen: opcoes.releaseNotesSeen ?? '1.5.3',
    extrasDesk: opcoes.extrasDesk ?? {}, extrasEstado: opcoes.extrasEstado ?? {},
    pdfNotes: opcoes.pdfNotes ?? TEXTO_PDF_NOTES_VAZIO, tutorSessoes: opcoes.tutorSessoes ?? true};
  const raiz = path.resolve(opcoes.raiz);
  mkdirSync(raiz, {recursive: true});
  copiarFixtureLivros(raiz, opcoes.fixture);
  if (opcoes.lado === 'fiel') montarLadoFiel(raiz, ctx);
  else montarLadoPorte(raiz, ctx);
  const projecao = projetarEstado(opcoes.lado, raiz);
  return {nome, lado: opcoes.lado, raiz, hash: hashEstadoDados(projecao), arquivos: arquivosSob(raiz), estado: projecao};
}
/** Lê o disco depois do boot e confere o hash contra o declarado. @param {{nome: string, lado: string, raiz: string, hashDeclarado: string}} opcoes */
export function conferirEstadoTravado({nome, lado, raiz, hashDeclarado}) {
  exigirOpcao(NOMES_ESTADO_TRAVADO.includes(nome), `conferirEstadoTravado: nome=${JSON.stringify(nome)}; esperado um de ${NOMES_ESTADO_TRAVADO.join(', ')}`);
  exigirOpcao(lado === 'fiel' || lado === 'porte', `conferirEstadoTravado: lado=${JSON.stringify(lado)}; esperado 'fiel' ou 'porte'`);
  exigirOpcao(typeof raiz === 'string' && raiz !== '', `conferirEstadoTravado: raiz=${JSON.stringify(raiz)}; esperado caminho não vazio`);
  const divergencias = [];
  const arquivosObrigatorios = lado === 'fiel' ? ['desk.json', 'config.json'] : ['estado.json', 'config.json'];
  for (const nomeArquivo of arquivosObrigatorios) if (!existsSync(path.join(raiz, nomeArquivo))) divergencias.push(`arquivo ausente: ${nomeArquivo}`);
  const projecao = projetarEstado(lado, raiz);
  const hash = hashEstadoDados(projecao);
  if (typeof hashDeclarado !== 'string' || hashDeclarado === '') {
    divergencias.push(`hashDeclarado=${JSON.stringify(hashDeclarado)}; esperado sha256 hex de 64 caracteres`);
  } else if (hash !== hashDeclarado) {
    divergencias.push(`hash ${hash} != declarado ${hashDeclarado} (estado ${nome}, lado ${lado})`);
  }
  return {hash, ok: divergencias.length === 0, hashDeclarado, divergencias};
}
/** Metadado do par: hash declarado + hashes conferidos no disco dos dois lados; `valido` exige os dois conferindo. */
export function metadadoDoPar(estado, ladoFiel, ladoPorte) {
  return {estado, hashDeclarado: ladoFiel.hashDeclarado, hashFiel: ladoFiel.conferencia?.hash ?? null,
    hashPorte: ladoPorte.conferencia?.hash ?? null, valido: !!(ladoFiel.conferencia?.ok && ladoPorte.conferencia?.ok)};
}
/* Presets legados dos roteiros B.3/B.4/B.5/B.6/B.9/G4 e dos portes B.6/B.8/G4:
   preservam byte a byte o runtime de antes da migração. A sessão nativa vem de
   `criarSessao` (módulo de conversas copiado); sem callback cai no descritor
   determinístico com `instanteMs`. */
const CURSO_ESTUDO_B1 = 'curso-estudo-b1';
const MARCADOR_ESTUDO_B1 = 'Estudo (B.1)';
function criarSessaoLegada(raiz, cursoId, instanteMs, criarSessao) {
  if (typeof criarSessao === 'function') return criarSessao({runtime: raiz, courseId: cursoId, engine: 'opencode'});
  const dir = path.join(raiz, 'conversations');
  mkdirSync(dir, {recursive: true});
  const arquivo = path.join(dir, `opencode-${UUID_SESSAO_SINTETICA}.json`);
  const started = Number.isFinite(instanteMs) ? instanteMs : INSTANTE_CONGELADO_MS;
  writeFileSync(arquivo, JSON.stringify({schemaVersion: 1, engine: 'opencode', id: UUID_SESSAO_SINTETICA,
    nativeSessionId: null, nativeEstablished: false, courseId: cursoId, started, preview: ''}));
  return arquivo;
}
function configCursoB1(raiz, pastaCurso, estrutura, paineis) {
  const curso = {id: CURSO_ESTUDO_B1, name: MARCADOR_ESTUDO_B1, path: pastaCurso, folder: pastaCurso,
    workspaceId: CURSO_ESTUDO_B1, live: {structure: estrutura}};
  return {vaultPath: raiz, courses: [curso], desk: {panels: {[CURSO_ESTUDO_B1]: paineis}}};
}
function deskEstudoB1(sessao, tema, uiLanguage, pdfs, extras = {}) {
  const curso = {session: sessao, sessions: [{path: sessao}]};
  return {courseId: CURSO_ESTUDO_B1, session: sessao, courseStates: {[CURSO_ESTUDO_B1]: curso}, theme: tema === 'escuro' ? 'dark' : 'light', uiLanguage, ...extras, pdfs};
}
/** Runtime fiel da matéria Estudo (B.1) com PDF sintético (B.3/B.4/B.6/G4). */
export function montarRuntimeEstudoB1(opcoes = {}) {
  const {raiz, tema = 'claro', idioma = 'pt', pdfOrigem, pdfObrigatorio = false,
    releaseNotesSeen, limparRaiz = false, instanteMs = INSTANTE_CONGELADO_MS, criarSessao} = opcoes;
  if (typeof raiz !== 'string' || raiz === '') throw new Error(`montarRuntimeEstudoB1: raiz=${JSON.stringify(raiz)}; esperado caminho não vazio`);
  if (limparRaiz === true) rmSync(raiz, {recursive: true, force: true});
  const pastaCurso = path.join(raiz, MARCADOR_ESTUDO_B1);
  for (const dir of ['config', MARCADOR_ESTUDO_B1, 'home', 'tmp']) mkdirSync(path.join(raiz, dir), {recursive: true});
  const pdfCopiado = path.join(pastaCurso, 'sintetico-1000.pdf');
  if (!existsSync(pdfCopiado) && (pdfObrigatorio || existsSync(pdfOrigem))) copyFileSync(pdfOrigem, pdfCopiado);
  const estrutura = [{id: 'leitura-1', label: 'Enunciado', type: 'pdf'}];
  const paineis = [{label: 'Enunciado', document: 'sintetico-1000.pdf', page: 1}, {label: 'Formulário & apoio', toggle: 'Formulário'}];
  gravarJson(path.join(raiz, 'config.json'), configCursoB1(raiz, pastaCurso, estrutura, paineis), 2);
  const sessao = criarSessaoLegada(raiz, CURSO_ESTUDO_B1, instanteMs, criarSessao);
  const extras = releaseNotesSeen === undefined ? {} : {releaseNotesSeen};
  const desk = deskEstudoB1(sessao, tema, idioma === 'en' ? 'en' : 'pt-BR', [{path: pdfCopiado, page: 1}], extras);
  gravarJson(path.join(raiz, 'desk.json'), desk, 2);
  return desk;
}
/** Runtime fiel da B.5: painel vazio, matéria com aba de chat, sem PDF. */
export function montarRuntimeEstudoB1Chat(opcoes = {}) {
  const {raiz, tema = 'claro', instanteMs = INSTANTE_CONGELADO_MS, criarSessao} = opcoes;
  if (typeof raiz !== 'string' || raiz === '') throw new Error(`montarRuntimeEstudoB1Chat: raiz=${JSON.stringify(raiz)}; esperado caminho não vazio`);
  if (existsSync(path.join(raiz, 'desk.json'))) return {montado: false, desk: null};
  const pastaCurso = path.join(raiz, MARCADOR_ESTUDO_B1);
  for (const dir of ['config', MARCADOR_ESTUDO_B1, 'home', 'tmp']) mkdirSync(path.join(raiz, dir), {recursive: true});
  const estrutura = [{id: 'chat', label: 'Sessão', type: 'chat'}];
  const paineis = [{label: 'Enunciado', empty: true}, {label: 'Formulário & apoio', toggle: 'Formulário'}];
  gravarJson(path.join(raiz, 'config.json'), configCursoB1(raiz, pastaCurso, estrutura, paineis), 2);
  const sessao = criarSessaoLegada(raiz, CURSO_ESTUDO_B1, instanteMs, criarSessao);
  const desk = deskEstudoB1(sessao, tema, 'pt-BR', []);
  gravarJson(path.join(raiz, 'desk.json'), desk, 2);
  return {montado: true, desk};
}
function textoPdfMinimoB9() {
  const objetos = ['<< /Type /Catalog /Pages 2 0 R >>', '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>',
    '<< /Length 44 >>\nstream\nBT /F1 24 Tf 72 720 Td (B9) Tj ET\nendstream', '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>'];
  let pdf = '%PDF-1.4\n';
  const desloc = [];
  objetos.forEach((corpo, i) => { desloc.push(pdf.length); pdf += `${i + 1} 0 obj\n${corpo}\nendobj\n`; });
  const xref = pdf.length;
  pdf += `xref\n0 ${objetos.length + 1}\n0000000000 65535 f \n`;
  for (const d of desloc) pdf += `${String(d).padStart(10, '0')} 00000 n \n`;
  pdf += `trailer\n<< /Size ${objetos.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return pdf;
}
/** Runtime fiel da B.9: curso-b9, PDF mínimo sintético e releaseNotesSeen/cena. */
export function montarRuntimeEstudoB9(opcoes = {}) {
  const {raiz, base, tema = 'claro', cenario = 'novidades', instanteMs = INSTANTE_CONGELADO_MS, criarSessao} = opcoes;
  if (typeof raiz !== 'string' || raiz === '' || typeof base !== 'string' || base === '') {
    throw new Error(`montarRuntimeEstudoB9: raiz=${JSON.stringify(raiz)} base=${JSON.stringify(base)}; esperado caminhos não vazios`);
  }
  const cursoId = 'curso-b9';
  const cursoPasta = path.join(raiz, cursoId);
  mkdirSync(cursoPasta, {recursive: true});
  const pdf = path.join(cursoPasta, 'sintetico-b9.pdf');
  const textoPdf = textoPdfMinimoB9();
  writeFileSync(pdf, textoPdf);
  writeFileSync(path.join(base, 'soltado-b9.pdf'), textoPdf);
  const curso = {id: cursoId, name: 'Estudo (B.9)', path: cursoPasta, folder: cursoPasta, workspaceId: cursoId,
    live: {structure: [{id: 'leitura-1', label: 'Enunciado', type: 'pdf'}]}};
  gravarJson(path.join(raiz, 'config.json'), {vaultPath: raiz, courses: [curso],
    desk: {panels: {[cursoId]: [{label: 'Enunciado', document: 'sintetico-b9.pdf', page: 1}]}}}, 2);
  const sessao = criarSessaoLegada(raiz, cursoId, instanteMs, criarSessao);
  const desk = {
    courseId: cursoId, session: sessao, courseStates: {[cursoId]: {session: sessao, sessions: [{path: sessao}]}},
    theme: tema === 'escuro' ? 'dark' : 'light', uiLanguage: 'pt-BR', pdfs: [{path: pdf, page: 1}],
    releaseNotesSeen: cenario === 'novidades' ? '1.4.0' : '1.5.3',
    ...(cenario === 'janela' ? {bounds: {x: 240, y: 120, width: 1300, height: 860}} : {}),
  };
  gravarJson(path.join(raiz, 'desk.json'), desk, 2);
  return desk;
}
/** Porte B.6: copia o PDF sintético para `<raiz>/dados` quando a origem existe. */
export function prepararPdfPorteB6({raiz, pdfOrigem}) {
  mkdirSync(path.join(raiz, 'dados'), {recursive: true});
  const pdfNaPasta = path.join(raiz, 'dados', 'sintetico-1000.pdf');
  if (!existsSync(pdfNaPasta) && existsSync(pdfOrigem)) copyFileSync(pdfOrigem, pdfNaPasta);
}
/** Porte B.6 cenário virgem: limites da janela e idioma pt-BR (JSON compacto). */
export function montarRuntimeVirgemPorteB6({raiz, largura = 1200}) {
  gravarJson(path.join(raiz, 'janela-limites.json'), {x: 40, y: 50, width: largura, height: 700}, 0);
  gravarJson(path.join(raiz, 'estado.json'), {uiLanguage: 'pt-BR'}, 0);
}
/** Porte B.6 cenário config: espelha desk.json da origem em estado.json ou grava config mínimo. */
export function montarRuntimeConfigPorteB6({raiz, tema = 'claro', origem = '', marcador = MARCADOR_ESTUDO_B1}) {
  if (origem) {
    cpSync(origem, raiz, {recursive: true});
    const caminhoDesk = path.join(raiz, 'desk.json');
    if (!existsSync(caminhoDesk)) return null;
    const desk = JSON.parse(readFileSync(caminhoDesk, 'utf8'));
    gravarJson(path.join(raiz, 'estado.json'), {...desk,
      theme: typeof desk.theme === 'string' ? desk.theme : (tema === 'escuro' ? 'dark' : 'light'),
      uiLanguage: typeof desk.uiLanguage === 'string' ? desk.uiLanguage : 'pt-BR'}, 0);
    return null;
  }
  const pastaCurso = path.join(raiz, 'curso-b6');
  mkdirSync(pastaCurso, {recursive: true});
  gravarJson(path.join(raiz, 'config.json'), {vaultPath: '', runtimePath: raiz, piPath: '', claudePath: '',
    xournalPath: '', opencodePath: '', courses: [{id: 'curso-b6', name: marcador, path: pastaCurso, color: '#graphite'}], hiddenCourses: []}, 0);
  gravarJson(path.join(raiz, 'estado.json'), {theme: tema === 'escuro' ? 'dark' : 'light', chatWidth: 390, pdfSplit: 0.5,
    releaseNotesSeen: '1.5.3', uiLanguage: 'pt-BR'}, 0);
  return null;
}
/** Porte B.8: copia o runtime B.7 (ou repõe do zero) para a pasta da semente. */
export function prepararRuntimeB7Porte({origem, destino, forcar = false}) {
  if (forcar === true) {
    rmSync(destino, {recursive: true, force: true});
    cpSync(origem, destino, {recursive: true});
    return {resetou: true, copiou: false};
  }
  if (existsSync(path.join(destino, 'config.json'))) return {resetou: false, copiou: false};
  if (!existsSync(origem)) throw new Error(`semente B.7 não achada em ${JSON.stringify(origem)}; esperado runtime semeado em casca-b7-prova/virgem`);
  cpSync(origem, destino, {recursive: true});
  return {resetou: false, copiou: true};
}
/** Porte G4: copia o runtime fiel e espelha desk.json em estado.json (tema/idioma/novidades). */
export function montarEspelhoPorteG4({origem, destino, tema = 'claro', cenario = 'paleta'}) {
  cpSync(origem, destino, {recursive: true});
  const caminhoDesk = path.join(destino, 'desk.json');
  const desk = existsSync(caminhoDesk) ? JSON.parse(readFileSync(caminhoDesk, 'utf8')) : {};
  const estado = {...desk, theme: tema === 'escuro' ? 'dark' : 'light', uiLanguage: 'pt-BR', releaseNotesSeen: cenario === 'novidades' ? '1.4.0' : '1.5.3'};
  gravarJson(path.join(destino, 'estado.json'), estado, 2);
  return estado;
}

/* ---- Lote B (divida-sementes-b): presets legados dos pares B.11 ----
   Migrados byte a byte dos roteiros sem mudar o estado gravado; o
   instante entra por parâmetro e os presets de porte reutilizam
   escreverSementeMesaLimpa (mesa-limpa). Nada acima foi alterado. */
const NOME_MATERIAL_R3PAR = 'Aula-sintetica.pdf';

function exigirOpcoesLegadas(nomeFuncao, opcoes, campos) {
  if (!opcoes || typeof opcoes !== 'object') {
    throw new Error(`${nomeFuncao}: opções=${JSON.stringify(opcoes)}; esperado objeto com ${campos.join(', ')}`);
  }
  for (const campo of campos) {
    const valor = opcoes[campo];
    const valido = typeof valor === 'string' ? valor !== '' : typeof valor === 'number' && Number.isFinite(valor);
    if (!valido) {
      throw new Error(`${nomeFuncao}: ${campo}=${JSON.stringify(valor)}; esperado texto não vazio ou número finito`);
    }
  }
}

function caminhoSessaoFielLegada(runtime, inicioSessao) {
  return path.join(runtime, `pi-${inicioSessao}.jsonl`);
}

function gravarConfigFielLegado({userDataDir, runtime, vault, pastaCurso, opencodePath}) {
  mkdirSync(userDataDir, {recursive: true});
  writeFileSync(path.join(userDataDir, 'config.json'), JSON.stringify({
    vaultPath: vault, runtimePath: runtime, opencodePath,
    courses: [{id: CURSO_ID, name: MARCADOR_PADRAO, path: pastaCurso}],
  }, null, 1));
}

function deskFielLegado(runtime, inicioSessao, tema, bounds, extras = {}) {
  const sessao = caminhoSessaoFielLegada(runtime, inicioSessao);
  return {
    courseStates: {[CURSO_ID]: {session: sessao, sessions: [{path: sessao, started: inicioSessao, preview: 'sessão'}]}},
    theme: tema === 'escuro' ? 'dark' : 'light',
    bounds, uiLanguage: 'pt-BR', releaseNotesSeen: '1.5.3', ...extras,
  };
}

function gravarDeskFielLegado(runtime, inicioSessao, tema, bounds, extras = {}) {
  writeFileSync(path.join(runtime, 'desk.json'), JSON.stringify(deskFielLegado(runtime, inicioSessao, tema, bounds, extras)));
}

function bytesPdfR3parLegado() {
  const objeto = (n, corpo) => `${n} 0 obj\n${corpo}\nendobj\n`;
  const paginas = objeto(3, '<< /Type /Pages /Kids [4 0 R] /Count 1 >>');
  const pagina = objeto(4, '<< /Type /Page /Parent 3 0 R /MediaBox [0 0 200 200] /Contents 5 0 R /Resources << /Font << /F1 6 0 R >> >> >>');
  const conteudo = 'BT /F1 12 Tf 20 180 Td (Sintetico B11 R3) Tj ET';
  const fluxo = objeto(5, `<< /Length ${conteudo.length} >>\nstream\n${conteudo}\nendstream`);
  const fonte = objeto(6, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>');
  const catalogo = objeto(1, '<< /Type /Catalog /Pages 3 0 R >>');
  const corpos = `${objeto(2, '<< /Producer (sintetico-b11-r3par) >>')}${catalogo}${paginas}${pagina}${fluxo}${fonte}`;
  return Buffer.from(`%PDF-1.4\n${corpos}trailer\n<< /Size 7 /Root 1 0 R >>\n%%EOF\n`, 'utf8');
}

function escreverMesaBackupLegado(runtime, destino) {
  writeFileSync(path.join(runtime, 'mesa-backup.json'), `${JSON.stringify({destination: destino}, null, 1)}\n`);
}

function presetMesaPorteLegado({base, runtimeDir, inicioSessao, opencodePath, bounds, instanteMs = INSTANTE_CONGELADO_MS}) {
  const runtime = runtimeDir;
  const vault = path.join(base, 'vault-sintetico');
  const pastaCurso = path.join(base, 'curso-sintetico');
  mkdirSync(path.join(vault, 'Summa'), {recursive: true});
  mkdirSync(path.join(pastaCurso, 'material'), {recursive: true});
  mkdirSync(path.join(runtime, 'estudo'), {recursive: true});
  writeFileSync(path.join(runtime, 'config.json'), JSON.stringify({
    vaultPath: vault, runtimePath: runtime, opencodePath, uiLanguage: 'pt-BR',
    courses: [{id: CURSO_ID, name: MARCADOR_PADRAO, path: pastaCurso}],
  }, null, 1));
  const mesaLimpa = escreverSementeMesaLimpa(path.join(runtime, 'estudo'), instanteMs);
  writeFileSync(path.join(runtime, 'estado.json'), JSON.stringify({
    theme: 'light', uiLanguage: 'pt-BR', chatWidth: 390,
    bounds, studyPlan: mesaLimpa.plano, releaseNotesSeen: '1.5.3',
  }));
  writeFileSync(path.join(runtime, 'estudo', 'tutor-sessoes.json'), JSON.stringify({
    counter: 2, current: 'ses_local_1',
    sessions: [{
      id: 'ses_local_1', path: 'tutor/ses_local_1',
      started: inicioSessao, label: rotuloDe(inicioSessao), preview: '', engine: 'opencode', origin: 'mesa', model: '',
    }],
  }));
  return {runtime, vault, pastaCurso, mesaLimpa};
}

/** @param {{base: string, userDataDir: string, runtimeDir: string, opencodePath: string, inicioSessao: number, nomeAnexo: string}} opcoes */
export function presetB11attachFiel(opcoes) {
  exigirOpcoesLegadas('presetB11attachFiel', opcoes, ['base', 'userDataDir', 'runtimeDir', 'opencodePath', 'inicioSessao', 'nomeAnexo']);
  const {base, userDataDir, runtimeDir, opencodePath, inicioSessao, nomeAnexo} = opcoes;
  const vault = path.join(base, 'vault-sintetico');
  const pastaCurso = path.join(base, 'curso-sintetico');
  mkdirSync(path.join(vault, 'Summa'), {recursive: true});
  mkdirSync(pastaCurso, {recursive: true});
  writeFileSync(caminhoSessaoFielLegada(runtimeDir, inicioSessao), '');
  gravarConfigFielLegado({userDataDir, runtime: runtimeDir, vault, pastaCurso, opencodePath});
  mkdirSync(path.join(runtimeDir, 'anexo-sintetico'), {recursive: true});
  return {runtime: runtimeDir, caminhoAnexo: path.join(runtimeDir, 'anexo-sintetico', nomeAnexo)};
}

/** @param {{runtimeDir: string, inicioSessao: number, tema: string}} opcoes */
export function definirTemaB11attachFiel(opcoes) {
  exigirOpcoesLegadas('definirTemaB11attachFiel', opcoes, ['runtimeDir', 'inicioSessao', 'tema']);
  gravarDeskFielLegado(opcoes.runtimeDir, opcoes.inicioSessao, opcoes.tema,
    {x: 69, y: 49, width: 1191, height: 763}, {chatWidth: 390, pdfSplit: 0.5});
}

/** @param {{base: string, runtimeDir: string, inicioSessao: number, opencodePath: string, nomeAnexo: string, instanteMs?: number}} opcoes */
export function presetB11attachPorte(opcoes) {
  exigirOpcoesLegadas('presetB11attachPorte', opcoes, ['base', 'runtimeDir', 'inicioSessao', 'opencodePath', 'nomeAnexo']);
  const basePaths = presetMesaPorteLegado({...opcoes, bounds: {x: 69, y: 49, width: 1191, height: 763}});
  mkdirSync(path.join(opcoes.runtimeDir, 'anexo-sintetico'), {recursive: true});
  return {runtime: basePaths.runtime, caminhoAnexo: path.join(opcoes.runtimeDir, 'anexo-sintetico', opcoes.nomeAnexo)};
}

/** @param {{runtimeDir: string, tema: string}} opcoes */
export function definirTemaB11attachPorte(opcoes) {
  exigirOpcoesLegadas('definirTemaB11attachPorte', opcoes, ['runtimeDir', 'tema']);
  const caminho = path.join(opcoes.runtimeDir, 'estado.json');
  const estado = JSON.parse(readFileSync(caminho, 'utf8'));
  estado.theme = opcoes.tema === 'escuro' ? 'dark' : 'light';
  writeFileSync(caminho, JSON.stringify(estado, null, 1));
}

/** @param {{base: string, userDataDir: string, runtimeDir: string, opencodePath: string, inicioSessao: number}} opcoes */
export function presetExportwhereFiel(opcoes) {
  exigirOpcoesLegadas('presetExportwhereFiel', opcoes, ['base', 'userDataDir', 'runtimeDir', 'opencodePath', 'inicioSessao']);
  const {base, userDataDir, runtimeDir, opencodePath, inicioSessao} = opcoes;
  const vault = path.join(base, 'vault-sintetico');
  const pastaCurso = path.join(base, 'curso-sintetico');
  mkdirSync(vault, {recursive: true});
  mkdirSync(path.join(vault, 'Summa'), {recursive: true});
  mkdirSync(pastaCurso, {recursive: true});
  const sessao = caminhoSessaoFielLegada(runtimeDir, inicioSessao);
  writeFileSync(sessao, '');
  gravarDeskFielLegado(runtimeDir, inicioSessao, 'claro', {x: 0, y: 0, width: 1191, height: 763});
  writeFileSync(path.join(runtimeDir, 'desk-ui.json'), JSON.stringify({sidebarWidth: 392}));
  gravarConfigFielLegado({userDataDir, runtime: runtimeDir, vault, pastaCurso, opencodePath});
  return {runtime: runtimeDir, vault, pastaCurso, fake: opencodePath, sessao};
}

/** @param {{runtimeDir: string, inicioSessao: number, tema: string}} opcoes */
export function definirTemaExportwhereFiel(opcoes) {
  exigirOpcoesLegadas('definirTemaExportwhereFiel', opcoes, ['runtimeDir', 'inicioSessao', 'tema']);
  gravarDeskFielLegado(opcoes.runtimeDir, opcoes.inicioSessao, opcoes.tema, {x: 0, y: 0, width: 1191, height: 763});
}

/** @param {{base: string, runtimeDir: string, inicioSessao: number, opencodePath: string, instanteMs?: number}} opcoes */
export function presetExportwherePorte(opcoes) {
  exigirOpcoesLegadas('presetExportwherePorte', opcoes, ['base', 'runtimeDir', 'inicioSessao', 'opencodePath']);
  return presetMesaPorteLegado({...opcoes, bounds: {x: 20, y: 40, width: 1191, height: 763}});
}

/** @param {{base: string, userDataDir: string, runtimeDir: string, opencodePath: string, inicioSessao: number}} opcoes */
export function presetOpenimageFiel(opcoes) {
  exigirOpcoesLegadas('presetOpenimageFiel', opcoes, ['base', 'userDataDir', 'runtimeDir', 'opencodePath', 'inicioSessao']);
  const {base, userDataDir, runtimeDir, opencodePath, inicioSessao} = opcoes;
  const vault = path.join(base, 'vault-sintetico');
  const pastaCurso = path.join(base, 'curso-sintetico');
  mkdirSync(path.join(vault, 'Summa'), {recursive: true});
  mkdirSync(pastaCurso, {recursive: true});
  mkdirSync(runtimeDir, {recursive: true});
  writeFileSync(caminhoSessaoFielLegada(runtimeDir, inicioSessao), '');
  writeFileSync(path.join(runtimeDir, 'desk-ui.json'), JSON.stringify({sidebarWidth: 392}));
  gravarConfigFielLegado({userDataDir, runtime: runtimeDir, vault, pastaCurso, opencodePath});
  const pastaPng = path.join(runtimeDir, 'learning', 'saida');
  mkdirSync(pastaPng, {recursive: true});
  return {runtime: runtimeDir, vault, caminhoPng: path.join(pastaPng, 'figura-openimage.png')};
}

/** @param {{runtimeDir: string, inicioSessao: number, tema: string}} opcoes */
export function definirTemaOpenimageFiel(opcoes) {
  exigirOpcoesLegadas('definirTemaOpenimageFiel', opcoes, ['runtimeDir', 'inicioSessao', 'tema']);
  gravarDeskFielLegado(opcoes.runtimeDir, opcoes.inicioSessao, opcoes.tema, {x: 0, y: 0, width: 1191, height: 763});
}

/** @param {{base: string, runtimeDir: string, inicioSessao: number, opencodePath: string, instanteMs?: number}} opcoes */
export function presetOpenimagePorte(opcoes) {
  exigirOpcoesLegadas('presetOpenimagePorte', opcoes, ['base', 'runtimeDir', 'inicioSessao', 'opencodePath']);
  const basePaths = presetMesaPorteLegado({...opcoes, bounds: {x: 20, y: 40, width: 1190, height: 763}});
  const pastaPng = path.join(opcoes.runtimeDir, 'saida');
  mkdirSync(pastaPng, {recursive: true});
  return {runtime: basePaths.runtime, caminhoPng: path.join(pastaPng, 'figura-openimage.png')};
}

/** @param {{base: string, userDataDir: string, runtimeDir: string, opencodePath: string, inicioSessao: number, areaDestino: string}} opcoes */
export function presetR3parFiel(opcoes) {
  exigirOpcoesLegadas('presetR3parFiel', opcoes, ['base', 'userDataDir', 'runtimeDir', 'opencodePath', 'inicioSessao', 'areaDestino']);
  const {base, userDataDir, runtimeDir, opencodePath, inicioSessao, areaDestino} = opcoes;
  const vault = path.join(base, 'vault-sintetico');
  const pastaCurso = path.join(base, 'curso-sintetico');
  const destino = path.join(areaDestino, 'backup-destino');
  mkdirSync(path.join(vault, 'Summa'), {recursive: true});
  mkdirSync(path.join(pastaCurso, 'material'), {recursive: true});
  mkdirSync(destino, {recursive: true});
  mkdirSync(path.join(runtimeDir, 'learning', 'Courses', CURSO_ID), {recursive: true});
  writeFileSync(path.join(pastaCurso, NOME_MATERIAL_R3PAR), bytesPdfR3parLegado());
  writeFileSync(caminhoSessaoFielLegada(runtimeDir, inicioSessao), '');
  writeFileSync(path.join(runtimeDir, 'desk-ui.json'), JSON.stringify({sidebarWidth: 392}));
  gravarConfigFielLegado({userDataDir, runtime: runtimeDir, vault, pastaCurso, opencodePath});
  escreverMesaBackupLegado(runtimeDir, destino);
  return {runtime: runtimeDir, vault, pastaCurso, destino};
}

/** @param {{runtimeDir: string, destino: string, importada: string, inicioSessao: number, tema: string}} opcoes */
export function prepararTemaR3parFiel(opcoes) {
  exigirOpcoesLegadas('prepararTemaR3parFiel', opcoes, ['runtimeDir', 'destino', 'importada', 'inicioSessao', 'tema']);
  const {runtimeDir, destino, importada, inicioSessao, tema} = opcoes;
  rmSync(destino, {recursive: true, force: true});
  mkdirSync(destino, {recursive: true});
  escreverMesaBackupLegado(runtimeDir, destino);
  rmSync(importada, {recursive: true, force: true});
  mkdirSync(importada, {recursive: true});
  gravarDeskFielLegado(runtimeDir, inicioSessao, tema, {x: 69, y: 49, width: 1191, height: 763});
}

/** @param {{base: string, runtimeDir: string, inicioSessao: number, opencodePath: string, areaDestino: string, instanteMs?: number}} opcoes */
export function presetR3parPorte(opcoes) {
  exigirOpcoesLegadas('presetR3parPorte', opcoes, ['base', 'runtimeDir', 'inicioSessao', 'opencodePath', 'areaDestino']);
  const destino = path.join(opcoes.areaDestino, 'backup-destino');
  const basePaths = presetMesaPorteLegado({...opcoes, bounds: {x: 69, y: 49, width: 1191, height: 763}});
  mkdirSync(destino, {recursive: true});
  writeFileSync(path.join(basePaths.pastaCurso, NOME_MATERIAL_R3PAR), bytesPdfR3parLegado());
  escreverMesaBackupLegado(opcoes.runtimeDir, destino);
  return {runtime: opcoes.runtimeDir, vault: basePaths.vault, pastaCurso: basePaths.pastaCurso, destino};
}

/** @param {{runtimeDir: string, destino: string, importada: string}} opcoes */
export function prepararTemaR3parPorte(opcoes) {
  exigirOpcoesLegadas('prepararTemaR3parPorte', opcoes, ['runtimeDir', 'destino', 'importada']);
  const {runtimeDir, destino, importada} = opcoes;
  rmSync(destino, {recursive: true, force: true});
  mkdirSync(destino, {recursive: true});
  escreverMesaBackupLegado(runtimeDir, destino);
  rmSync(importada, {recursive: true, force: true});
  mkdirSync(importada, {recursive: true});
}

/** @param {{runtime: string, homeIso: string, opencodePath: string, tema: string, agoraIso: string, criarSessao: (opcoes: {runtime: string, courseId: string, engine: string}) => string}} opcoes */
export function presetB11d2d3Fiel(opcoes) {
  exigirOpcoesLegadas('presetB11d2d3Fiel', opcoes, ['runtime', 'homeIso', 'opencodePath', 'tema', 'agoraIso']);
  if (typeof opcoes.criarSessao !== 'function') {
    throw new Error(`presetB11d2d3Fiel: criarSessao=${JSON.stringify(typeof opcoes.criarSessao)}; esperado função que crie a conversa nativa`);
  }
  const {runtime, homeIso, opencodePath, tema, agoraIso, criarSessao} = opcoes;
  rmSync(runtime, {recursive: true, force: true});
  rmSync(homeIso, {recursive: true, force: true});
  const pastaCurso = path.join(runtime, 'curso-sintetico');
  mkdirSync(path.join(runtime, 'config'), {recursive: true});
  mkdirSync(pastaCurso, {recursive: true});
  writeFileSync(path.join(runtime, 'config.json'), `${JSON.stringify({
    vaultPath: runtime, runtimePath: runtime, opencodePath,
    courses: [{id: 'curso-sintetico', name: 'Cálculo ILucas', path: pastaCurso}],
  }, null, 2)}\n`);
  const sessao = criarSessao({runtime, courseId: 'curso-sintetico', engine: 'opencode'});
  if (typeof sessao !== 'string' || sessao === '') {
    throw new Error(`presetB11d2d3Fiel: criarSessao devolveu ${JSON.stringify(sessao)}; esperado caminho da conversa nativa`);
  }
  writeFileSync(path.join(runtime, 'desk.json'), `${JSON.stringify({
    courseId: 'curso-sintetico', session: sessao,
    courseStates: {'curso-sintetico': {session: sessao, sessions: [{path: sessao}]}},
    theme: tema === 'escuro' ? 'dark' : 'light',
    uiLanguage: 'pt-BR',
    chatWidth: 390, pdfSplit: 0.5,
    bounds: {x: 69, y: 49, width: 1191, height: 763},
    releaseNotesSeen: '1.5.3',
    pdfs: [],
  }, null, 2)}\n`);
  const dirLivre = path.join(runtime, 'free', 'sessao-prova-d2d3', 'materials');
  mkdirSync(dirLivre, {recursive: true});
  const bytesAula = Buffer.from('%PDF-1.7 aula-base sintética da prova D2D3\n');
  writeFileSync(path.join(dirLivre, 'Aula-base.pdf'), bytesAula);
  writeFileSync(path.join(runtime, 'free', 'sessao-prova-d2d3', 'workspace.json'), `${JSON.stringify({
    version: 2, id: 'sessao-prova-d2d3', title: 'Sessão livre', draft: '',
    nativePath: '',
    materials: [{
      id: 'materials/Aula-base.pdf', name: 'Aula-base.pdf',
      path: path.join(dirLivre, 'Aula-base.pdf'), kind: 'generated',
      bytes: bytesAula.length,
      sha256: createHash('sha256').update(bytesAula).digest('hex'),
      addedAt: agoraIso,
    }],
    promotion: null, rev: 1, createdAt: agoraIso, updatedAt: agoraIso,
  }, null, 2)}\n`);
  return {runtime, sessao};
}

/** @param {{base: string, runtimeDir: string, inicioSessao: number, opencodePath: string, instanteMs?: number}} opcoes */
export function presetB11d23phonePorte(opcoes) {
  exigirOpcoesLegadas('presetB11d23phonePorte', opcoes, ['base', 'runtimeDir', 'inicioSessao', 'opencodePath']);
  return presetMesaPorteLegado({...opcoes, bounds: {x: 20, y: 40, width: 1191, height: 763}});
}

/* ---- Lote C (divida-sementes-c): presets legados dos roteiros B.11 ----
   Migrados byte a byte dos roteiros sem mudar o estado gravado; o
   instante entra por parâmetro e nenhuma declaração acima foi alterada. */
const B11C_SES_ID_FOLLOW_FIEL = 'ses_b11follow01';
const B11C_SES_ID_PORTE = 'ses_local_1';
const B11C_SES_PATH_FOLLOW_PORTE = 'summa-nativo-b3';
const B11C_PREVIEW_FRACAO = 'Como faço fração?';
const B11C_PREVIEW_EQUACOES = 'Treino de equações';
const B11C_BOUNDS_PAR = {x: 69, y: 49, width: 1191, height: 763};

function exigirOpcoesB11C(nomeFuncao, opcoes, campos) {
  if (!opcoes || typeof opcoes !== 'object') {
    throw new Error(`${nomeFuncao}: opções=${JSON.stringify(opcoes)}; esperado objeto com ${campos.join(', ')}`);
  }
  for (const campo of campos) {
    const valor = opcoes[campo];
    const valido = typeof valor === 'string' ? valor !== '' : typeof valor === 'number' && Number.isFinite(valor);
    if (!valido) {
      throw new Error(`${nomeFuncao}: ${campo}=${JSON.stringify(valor)}; esperado texto não vazio ou número finito`);
    }
  }
}

function exigirCriarSessaoB11C(nomeFuncao, criarSessao) {
  if (typeof criarSessao !== 'function') {
    throw new Error(`${nomeFuncao}: criarSessao=${JSON.stringify(typeof criarSessao)}; esperado função que devolva o caminho da sessão nativa`);
  }
}

function gravarRuntimeEstudoB11C({runtime, homeIso, tema, opencodePath, bounds, criarSessao, pack938}) {
  rmSync(runtime, {recursive: true, force: true});
  rmSync(homeIso, {recursive: true, force: true});
  const pastaCurso = path.join(runtime, 'curso-sintetico');
  mkdirSync(path.join(runtime, 'config'), {recursive: true});
  mkdirSync(pastaCurso, {recursive: true});
  if (pack938) {
    mkdirSync(path.join(runtime, 'geogebra'), {recursive: true});
    cpSync(pack938, path.join(runtime, 'geogebra'), {recursive: true});
  }
  const config = {
    vaultPath: runtime, runtimePath: runtime, opencodePath,
    courses: [{id: 'curso-sintetico', name: 'Cálculo ILucas', path: pastaCurso}],
  };
  writeFileSync(path.join(runtime, 'config.json'), `${JSON.stringify(config, null, 2)}\n`);
  const sessao = criarSessao({runtime, courseId: 'curso-sintetico', engine: 'opencode'});
  if (typeof sessao !== 'string' || sessao === '') {
    throw new Error(`preset fiel B.11 lote C: criarSessao devolveu ${JSON.stringify(sessao)}; esperado caminho da sessão`);
  }
  const desk = {
    courseId: 'curso-sintetico', session: sessao,
    courseStates: {'curso-sintetico': {session: sessao, sessions: [{path: sessao}]}},
    theme: tema === 'escuro' ? 'dark' : 'light',
    uiLanguage: 'pt-BR',
    chatWidth: 390, pdfSplit: 0.5,
    bounds,
    releaseNotesSeen: '1.5.3',
    pdfs: [],
  };
  writeFileSync(path.join(runtime, 'desk.json'), `${JSON.stringify(desk, null, 2)}\n`);
  return {sessao, pastaCurso};
}

/** Estado da captura b11f14 (fiel): runtime com pack offline em `geogebra/`. @param {Record<string, any>} opcoes */
export function presetB11f14Fiel(opcoes) {
  exigirOpcoesB11C('presetB11f14Fiel', opcoes, ['runtime', 'homeIso', 'tema', 'opencodePath', 'pack938']);
  exigirCriarSessaoB11C('presetB11f14Fiel', opcoes.criarSessao);
  return gravarRuntimeEstudoB11C({...opcoes, bounds: {width: 1600, height: 1020}});
}

/** Estado da captura b11f15 (fiel): o mesmo objeto em desk.json e estado.json. @param {Record<string, any>} opcoes */
export function presetB11f15Fiel(opcoes) {
  exigirOpcoesB11C('presetB11f15Fiel', opcoes, ['runtime', 'tema', 'pdfPath']);
  const sementeLeitor = {
    theme: opcoes.tema === 'escuro' ? 'dark' : 'light',
    chatWidth: 390, pdfSplit: 0.5,
    passivityNotice: true,
    bounds: {x: 40, y: 50, width: 1100, height: 700},
    pdfs: [{
      path: opcoes.pdfPath, page: 1, zoom: 1, rotation: 0, scrollX: 0, scrollY: 0, invert: false,
      cursoId: 'curso-b1',
    }],
    releaseNotesSeen: '1.5.3',
  };
  mkdirSync(opcoes.runtime, {recursive: true});
  writeFileSync(path.join(opcoes.runtime, 'estado.json'), `${JSON.stringify(sementeLeitor)}\n`);
  writeFileSync(path.join(opcoes.runtime, 'desk.json'), `${JSON.stringify(sementeLeitor)}\n`);
  return sementeLeitor;
}

/** Estado da auditoria b11f16 (fiel): runtime mínimo sem pack. @param {Record<string, any>} opcoes */
export function presetB11f16Fiel(opcoes) {
  exigirOpcoesB11C('presetB11f16Fiel', opcoes, ['runtime', 'homeIso', 'tema', 'opencodePath']);
  exigirCriarSessaoB11C('presetB11f16Fiel', opcoes.criarSessao);
  return gravarRuntimeEstudoB11C({...opcoes, bounds: {width: 1600, height: 1020}});
}

/** Estado da captura b11f19 (fiel): runtime mínimo com bounds completos. @param {Record<string, any>} opcoes */
export function presetB11f19Fiel(opcoes) {
  exigirOpcoesB11C('presetB11f19Fiel', opcoes, ['runtime', 'homeIso', 'tema', 'opencodePath']);
  exigirCriarSessaoB11C('presetB11f19Fiel', opcoes.criarSessao);
  return gravarRuntimeEstudoB11C({...opcoes, bounds: {...B11C_BOUNDS_PAR}});
}

function mensagensHistoricoB11follow(instanteMs, pngBase64) {
  const callId = 'call_b11follow1';
  return [
    {role: 'user', uuid: 'msg_b11follow_u1', timestamp: instanteMs, content: [{type: 'text', text: 'Mostra a página marcada do guia, por favor.'}]},
    {role: 'assistant', uuid: 'msg_b11follow_a1', timestamp: instanteMs + 1000, content: [
      {type: 'text', text: 'Aqui está a página 1 marcada do guia sintético:'},
      {type: 'toolCall', id: callId, name: 'mesa_ler_pdf', arguments: {caminho: 'guia-sintetico.pdf', pagina: 1, marcas: [{x: 0.1, y: 0.2}]}, result: 'página 1'},
    ]},
    {role: 'toolResult', toolCallId: callId, toolName: 'mesa_ler_pdf', timestamp: instanteMs + 2000, content: [{type: 'text', text: 'página 1'}]},
    {role: 'assistant', uuid: `msg_b11follow_a1#marcadas-${callId}`, toolCallId: callId, timestamp: instanteMs + 2000, content: [
      {type: 'image', data: pngBase64, mimeType: 'image/png', source: `mesa-pdf-mark:1:guia-sintetico.pdf#call=${callId}`},
    ]},
  ];
}

function mensagensServidorB11follow(instanteMs, pngBase64) {
  const callId = 'call_b11follow1';
  return [
    {id: 'msg_b11follow_u1', type: 'user', text: 'Mostra a página marcada do guia, por favor.', time: {created: instanteMs}},
    {id: 'msg_b11follow_a1', type: 'assistant', time: {created: instanteMs + 1000}, tokens: {input: 900, output: 120, reasoning: 0, cache: {read: 0, write: 0}}, model: {id: 'gpt-5-mini', providerID: 'opencode'}, content: [
      {type: 'text', text: 'Aqui está a página 1 marcada do guia sintético:'},
      {type: 'tool', id: callId, name: 'mesa_ler_pdf', state: {status: 'completed', input: {caminho: 'guia-sintetico.pdf', pagina: 1, marcas: [{x: 0.1, y: 0.2}]}, content: [{type: 'text', text: 'página 1'}, {type: 'image', data: pngBase64, mimeType: 'image/png', page: 1, file: 'guia-sintetico.pdf'}]}, time: {created: instanteMs + 1000, completed: instanteMs + 2000}},
    ]},
  ];
}

function cartaoNotaB11follow(sessao, instanteMs) {
  return {
    schemaVersion: 1, id: 'card-11111111-2222-4333-8444-555555555555', kind: 'note',
    session: sessao, createdAt: instanteMs + 5000, state: {$: 'NoteStatus.Pending'}, answer: {},
    title: 'Nota sintética da captura', content: 'Resumo sintético para o par visual do cartão Guardar.',
  };
}

/** Semente do fake server do b11follow (fio opencode), sem newline. @param {string} caminho @param {Record<string, any>} opcoes */
export function escreverSementeServidorB11follow(caminho, opcoes) {
  exigirOpcoesB11C('escreverSementeServidorB11follow', opcoes, ['sessaoId', 'instanteMs']);
  if (typeof opcoes.pngBase64 !== 'string') {
    throw new Error(`escreverSementeServidorB11follow: pngBase64=${JSON.stringify(opcoes.pngBase64)}; esperado base64`);
  }
  mkdirSync(path.dirname(caminho), {recursive: true});
  writeFileSync(caminho, JSON.stringify({sessions: {[opcoes.sessaoId]: {messages: mensagensServidorB11follow(opcoes.instanteMs, opcoes.pngBase64)}}}));
}

/** Estado da captura b11follow (fiel). @param {Record<string, any>} opcoes */
export function presetB11followFiel(opcoes) {
  exigirOpcoesB11C('presetB11followFiel', opcoes, ['runtime', 'homeIso', 'tema', 'opencodePath', 'fluxo', 'instanteMs']);
  exigirCriarSessaoB11C('presetB11followFiel', opcoes.criarSessao);
  if (typeof opcoes.pngBase64 !== 'string') {
    throw new Error(`presetB11followFiel: pngBase64=${JSON.stringify(opcoes.pngBase64)}; esperado base64`);
  }
  const {runtime, homeIso, tema, opencodePath, fluxo, instanteMs, pngBase64, criarSessao} = opcoes;
  rmSync(runtime, {recursive: true, force: true});
  rmSync(homeIso, {recursive: true, force: true});
  const pastaCurso = path.join(runtime, 'curso-sintetico');
  mkdirSync(path.join(runtime, 'config'), {recursive: true});
  mkdirSync(pastaCurso, {recursive: true});
  writeFileSync(path.join(runtime, 'config.json'), `${JSON.stringify({
    vaultPath: runtime, runtimePath: runtime, opencodePath,
    courses: [{id: 'curso-b1', name: MARCADOR_PADRAO, path: pastaCurso}],
  }, null, 2)}\n`);
  const sessao = criarSessao({runtime, courseId: 'curso-b1', engine: 'opencode'});
  if (typeof sessao !== 'string' || sessao === '') {
    throw new Error(`presetB11followFiel: criarSessao devolveu ${JSON.stringify(sessao)}; esperado caminho da sessão`);
  }
  const valor = JSON.parse(readFileSync(sessao, 'utf8'));
  valor.nativeSessionId = B11C_SES_ID_FOLLOW_FIEL;
  valor.nativeEstablished = true;
  valor.preview = 'Página marcada do guia';
  valor.started = instanteMs;
  if (fluxo === 'historico') valor.messages = mensagensHistoricoB11follow(instanteMs, pngBase64);
  writeFileSync(sessao, `${JSON.stringify(valor, null, 2)}\n`);
  if (fluxo === 'nota') {
    const chave = createHash('sha256').update(sessao).digest('hex').slice(0, 40);
    mkdirSync(path.join(runtime, 'cards'), {recursive: true});
    writeFileSync(path.join(runtime, 'cards', `${chave}.json`), `${JSON.stringify({schemaVersion: 1, session: sessao, cards: [cartaoNotaB11follow(sessao, instanteMs)]}, null, 2)}\n`);
  }
  const desk = {
    courseId: 'curso-b1', session: sessao,
    courseStates: {'curso-b1': {session: sessao, sessions: [{path: sessao, started: instanteMs, preview: 'Página marcada do guia'}]}},
    theme: tema === 'escuro' ? 'dark' : 'light',
    uiLanguage: 'pt-BR', chatWidth: 390, pdfSplit: 0.5,
    bounds: {...B11C_BOUNDS_PAR},
    releaseNotesSeen: '1.5.3', pdfs: [],
  };
  writeFileSync(path.join(runtime, 'desk.json'), `${JSON.stringify(desk, null, 2)}\n`);
  return {sessao, pastaCurso};
}

/** Estado do par b11follow (porte). @param {Record<string, any>} opcoes */
export function presetB11followPorte(opcoes) {
  exigirOpcoesB11C('presetB11followPorte', opcoes, ['base', 'runtime', 'tema', 'opencodePath', 'modo', 'instanteMs']);
  if (typeof opcoes.pngBase64 !== 'string') {
    throw new Error(`presetB11followPorte: pngBase64=${JSON.stringify(opcoes.pngBase64)}; esperado base64`);
  }
  const {base, runtime, tema, opencodePath, modo, instanteMs, pngBase64} = opcoes;
  rmSync(runtime, {recursive: true, force: true});
  mkdirSync(path.join(runtime, 'estudo'), {recursive: true});
  const pastaCurso = path.join(runtime, 'curso-b1');
  mkdirSync(path.join(pastaCurso, 'material'), {recursive: true});
  writeFileSync(path.join(runtime, 'config.json'), `${JSON.stringify({
    vaultPath: '', runtimePath: runtime, piPath: '', claudePath: '', xournalPath: '',
    opencodePath,
    courses: [{id: 'curso-b1', name: MARCADOR_PADRAO, path: pastaCurso, color: '#graphite'}],
    hiddenCourses: [],
  })}\n`);
  writeFileSync(path.join(runtime, 'estado.json'), `${JSON.stringify({
    theme: tema === 'escuro' ? 'dark' : 'light', uiLanguage: 'pt-BR',
    chatWidth: 390, pdfSplit: 0.5, releaseNotesSeen: '1.5.3',
    bounds: {...B11C_BOUNDS_PAR},
  })}\n`);
  writeFileSync(path.join(runtime, 'estudo', 'tutor-sessoes.json'), `${JSON.stringify({
    counter: 1, current: B11C_SES_ID_PORTE,
    sessions: [{
      id: B11C_SES_ID_PORTE, path: B11C_SES_PATH_FOLLOW_PORTE, label: 'Conversa sintética da captura',
      preview: 'Página marcada do guia', started: instanteMs, engine: 'opencode',
      origin: 'mesa', model: '', instruida: false,
    }],
    selecao: null, resumos: {},
  })}\n`);
  if (modo === 'notapar' || modo === 'notaguard') {
    const chave = createHash('sha256').update(B11C_SES_PATH_FOLLOW_PORTE).digest('hex').slice(0, 40);
    writeFileSync(path.join(runtime, 'estudo', 'cards.json'), `${JSON.stringify({
      sessions: {[chave]: {session: B11C_SES_PATH_FOLLOW_PORTE, cards: [cartaoNotaB11follow(B11C_SES_PATH_FOLLOW_PORTE, instanteMs)]}},
    }, null, 2)}\n`);
  }
  let caminhoSeed = '';
  if (modo === 'histpar') {
    caminhoSeed = path.join(base, 'fake-seed.json');
    escreverSementeServidorB11follow(caminhoSeed, {sessaoId: B11C_SES_ID_PORTE, instanteMs, pngBase64});
  }
  return {runtime, pastaCurso, caminhoSeed};
}

/** Estado do b11pend (fiel), com config no userData quando `dialogo`. @param {Record<string, any>} opcoes */
export function presetB11pendFiel(opcoes) {
  exigirOpcoesB11C('presetB11pendFiel', opcoes, ['runtime', 'homeIso', 'vault', 'base', 'tema', 'opencodePath', 'instanteMs']);
  exigirCriarSessaoB11C('presetB11pendFiel', opcoes.criarSessao);
  if (typeof opcoes.dialogo !== 'boolean') {
    throw new Error(`presetB11pendFiel: dialogo=${JSON.stringify(opcoes.dialogo)}; esperado boolean`);
  }
  const {runtime, homeIso, vault, base, tema, opencodePath, dialogo, criarSessao, instanteMs} = opcoes;
  rmSync(runtime, {recursive: true, force: true});
  rmSync(homeIso, {recursive: true, force: true});
  rmSync(vault, {recursive: true, force: true});
  const pastaCurso = path.join(runtime, 'curso-sintetico');
  mkdirSync(pastaCurso, {recursive: true});
  mkdirSync(path.join(runtime, 'config'), {recursive: true});
  mkdirSync(path.join(runtime, 'home'), {recursive: true});
  mkdirSync(path.join(runtime, 'tmp'), {recursive: true});
  mkdirSync(path.join(vault, 'Summa'), {recursive: true});
  const sessao = criarSessao({runtime, courseId: 'curso-b1', engine: 'opencode'});
  if (typeof sessao !== 'string' || sessao === '') {
    throw new Error(`presetB11pendFiel: criarSessao devolveu ${JSON.stringify(sessao)}; esperado caminho da sessão`);
  }
  const desk = {
    courseId: 'curso-b1', session: sessao,
    courseStates: {'curso-b1': {session: sessao, sessions: [{path: sessao, started: instanteMs, preview: B11C_PREVIEW_FRACAO}]}},
    theme: tema === 'escuro' ? 'dark' : 'light',
    uiLanguage: 'pt-BR', chatWidth: 390, pdfSplit: 0.5,
    bounds: {...B11C_BOUNDS_PAR},
    releaseNotesSeen: '1.5.3', pdfs: [],
  };
  writeFileSync(path.join(runtime, 'desk.json'), `${JSON.stringify(desk, null, 2)}\n`);
  const config = {
    vaultPath: dialogo ? vault : runtime, runtimePath: runtime, opencodePath,
    uiLanguage: 'pt-BR',
    courses: [{id: 'curso-b1', name: MARCADOR_PADRAO, path: pastaCurso}],
  };
  if (dialogo) {
    const dirConfig = path.join(base, 'userdata');
    rmSync(dirConfig, {recursive: true, force: true});
    mkdirSync(dirConfig, {recursive: true});
    writeFileSync(path.join(dirConfig, 'config.json'), `${JSON.stringify(config, null, 2)}\n`);
  } else {
    writeFileSync(path.join(runtime, 'config.json'), `${JSON.stringify(config, null, 2)}\n`);
  }
  return {sessao, pastaCurso};
}

function escreverTutorSessoesDuasB11C(dirEstudo, instanteMs, instante2Ms) {
  mkdirSync(dirEstudo, {recursive: true});
  writeFileSync(path.join(dirEstudo, 'tutor-sessoes.json'), `${JSON.stringify({
    counter: 2, current: B11C_SES_ID_PORTE,
    sessions: [
      {id: 'ses_local_1', path: 'tutor/ses_local_1', label: 'Conversa 1', preview: B11C_PREVIEW_FRACAO, started: instanteMs, engine: 'opencode', origin: 'mesa', model: ''},
      {id: 'ses_local_2', path: 'tutor/ses_local_2', label: 'Conversa 2', preview: B11C_PREVIEW_EQUACOES, started: instante2Ms, engine: 'opencode', origin: 'mesa', model: ''},
    ],
    selecao: null, resumos: {},
  })}\n`);
}

/** Estado do b11pend (porte). @param {Record<string, any>} opcoes */
export function presetB11pendPorte(opcoes) {
  exigirOpcoesB11C('presetB11pendPorte', opcoes, ['runtime', 'tema', 'opencodePath', 'instanteMs', 'instante2Ms']);
  const {runtime, tema, opencodePath, instanteMs, instante2Ms} = opcoes;
  rmSync(runtime, {recursive: true, force: true});
  mkdirSync(path.join(runtime, 'estudo'), {recursive: true});
  const pastaCurso = path.join(runtime, 'curso-b1');
  mkdirSync(path.join(pastaCurso, 'material'), {recursive: true});
  writeFileSync(path.join(runtime, 'config.json'), `${JSON.stringify({
    vaultPath: '', runtimePath: runtime, piPath: '', claudePath: '', xournalPath: '',
    opencodePath,
    courses: [{id: 'curso-b1', name: MARCADOR_PADRAO, path: pastaCurso, color: '#graphite'}],
    hiddenCourses: [],
  })}\n`);
  writeFileSync(path.join(runtime, 'estado.json'), `${JSON.stringify({
    theme: tema === 'escuro' ? 'dark' : 'light',
    chatWidth: 390, pdfSplit: 0.5, releaseNotesSeen: '1.5.3',
    bounds: {...B11C_BOUNDS_PAR},
  })}\n`);
  escreverTutorSessoesDuasB11C(path.join(runtime, 'estudo'), instanteMs, instante2Ms);
  return {runtime, pastaCurso};
}

/** Estado do b11r2 (fiel), duas sessões nativas e o rótulo da biblioteca. @param {Record<string, any>} opcoes */
export function presetB11r2Fiel(opcoes) {
  exigirOpcoesB11C('presetB11r2Fiel', opcoes, ['runtime', 'homeIso', 'tema', 'opencodePath', 'instanteMs', 'instante2Ms']);
  exigirCriarSessaoB11C('presetB11r2Fiel', opcoes.criarSessao);
  const {runtime, homeIso, tema, opencodePath, criarSessao, instanteMs, instante2Ms} = opcoes;
  rmSync(runtime, {recursive: true, force: true});
  rmSync(homeIso, {recursive: true, force: true});
  const pastaCurso = path.join(runtime, 'curso-sintetico');
  mkdirSync(path.join(runtime, 'config'), {recursive: true});
  mkdirSync(pastaCurso, {recursive: true});
  const config = {
    vaultPath: runtime, runtimePath: runtime, opencodePath,
    courses: [{id: 'curso-b1', name: MARCADOR_PADRAO, path: pastaCurso}],
  };
  writeFileSync(path.join(runtime, 'config.json'), `${JSON.stringify(config, null, 2)}\n`);
  const s1 = criarSessao({runtime, courseId: 'curso-b1', engine: 'opencode'});
  const s2 = criarSessao({runtime, courseId: 'curso-b1', engine: 'opencode'});
  if (typeof s1 !== 'string' || s1 === '' || typeof s2 !== 'string' || s2 === '') {
    throw new Error(`presetB11r2Fiel: criarSessao devolveu ${JSON.stringify([s1, s2])}; esperado dois caminhos de sessão`);
  }
  const ajustar = (arquivo, preview, started) => {
    const valor = JSON.parse(readFileSync(arquivo, 'utf8'));
    valor.preview = preview;
    valor.started = started;
    writeFileSync(arquivo, `${JSON.stringify(valor, null, 2)}\n`);
  };
  ajustar(s1, B11C_PREVIEW_FRACAO, instanteMs);
  ajustar(s2, B11C_PREVIEW_EQUACOES, instante2Ms);
  const rel2 = path.relative(runtime, s2);
  const chave2 = JSON.stringify(['curso-b1', rel2]);
  const rotulos = {version: 1, items: {[chave2]: {title: 'Equações — treino', topic: 'Equação', favorite: true}}};
  writeFileSync(path.join(runtime, 'chat-library.json'), `${JSON.stringify(rotulos, null, 2)}\n`);
  const desk = {
    courseId: 'curso-b1', session: s1,
    courseStates: {'curso-b1': {session: s1, sessions: [
      {path: s1, started: instanteMs, preview: B11C_PREVIEW_FRACAO},
      {path: s2, started: instante2Ms, preview: B11C_PREVIEW_EQUACOES},
    ]}},
    theme: tema === 'escuro' ? 'dark' : 'light',
    uiLanguage: 'pt-BR',
    chatWidth: 390, pdfSplit: 0.5,
    bounds: {...B11C_BOUNDS_PAR},
    releaseNotesSeen: '1.5.3',
    pdfs: [],
  };
  writeFileSync(path.join(runtime, 'desk.json'), `${JSON.stringify(desk, null, 2)}\n`);
  return {s1, s2};
}

/** Estado do b11r2 (porte): duas sessões e o rótulo em chat-library.json. @param {Record<string, any>} opcoes */
export function presetB11r2Porte(opcoes) {
  exigirOpcoesB11C('presetB11r2Porte', opcoes, ['runtime', 'tema', 'opencodePath', 'instanteMs', 'instante2Ms']);
  const {runtime, tema, opencodePath, instanteMs, instante2Ms} = opcoes;
  rmSync(runtime, {recursive: true, force: true});
  const estudo = path.join(runtime, 'estudo');
  mkdirSync(estudo, {recursive: true});
  const pastaCurso = path.join(runtime, 'curso-b1');
  mkdirSync(path.join(pastaCurso, 'material'), {recursive: true});
  writeFileSync(path.join(runtime, 'config.json'), `${JSON.stringify({
    vaultPath: '', runtimePath: runtime, piPath: '', claudePath: '', xournalPath: '',
    opencodePath,
    courses: [{id: 'curso-b1', name: MARCADOR_PADRAO, path: pastaCurso, color: '#graphite'}],
    hiddenCourses: [],
  })}\n`);
  writeFileSync(path.join(runtime, 'estado.json'), `${JSON.stringify({
    theme: tema === 'escuro' ? 'dark' : 'light',
    chatWidth: 390, pdfSplit: 0.5, releaseNotesSeen: '1.5.3',
    bounds: {...B11C_BOUNDS_PAR},
  })}\n`);
  escreverTutorSessoesDuasB11C(estudo, instanteMs, instante2Ms);
  const chaveRotulo = JSON.stringify(['curso-b1', 'tutor/ses_local_2']);
  writeFileSync(path.join(estudo, 'chat-library.json'), `${JSON.stringify({
    version: 1, items: {[chaveRotulo]: {title: 'Equações — treino', topic: 'Equação', favorite: true}},
  })}\n`);
  return {runtime, pastaCurso};
}

/* ---- Lote D (divida-sementes-d): sementes migradas dos roteiros.
   Cada função grava os mesmos bytes que o corpo inline do roteiro gravava;
   instante sempre por parâmetro (nunca Date.now aqui). ---- */

const LIMITES_B11_PAR = Object.freeze({x: 69, y: 49, width: 1191, height: 763});
const TEXTO_XOPP_AMBITUS_GUI = 'xopp sintético da prova B.11 Ambitus GUI — só a existência importa\n';
export const NOTA_MARKDOWN_SEMENTE = Object.freeze({
  marcador: 'Curso Sintético Notas',
  titulo: 'Aula 1 — nota da matéria',
  texto: 'Funções contínuas, limites e o teorema do valor intermediário.',
  tituloNovo: 'Nota nova: síntese',
  conteudoNovo: '# Nova nota sintética\n\nResumo para a prova de janela.\n',
  cartao: 'card-11111111-2222-4333-8444-555555555555',
});

/** Par B.11 editor (fiel/porte): mesmo estado lógico, formato de cada lado. */
export function semearRuntimeB11Editor({lado, raiz, tema, opencodePath, homeProva = null, pdfAula}) {
  exigirOpcao(lado === 'fiel' || lado === 'porte', `semearRuntimeB11Editor: lado=${JSON.stringify(lado)}; esperado 'fiel' ou 'porte'`);
  exigirOpcao(typeof raiz === 'string' && raiz !== '', `semearRuntimeB11Editor: raiz=${JSON.stringify(raiz)}; esperado caminho não vazio`);
  exigirOpcao(pdfAula !== undefined, `semearRuntimeB11Editor: pdfAula=${JSON.stringify(pdfAula)}; esperado Buffer ou texto do PDF sintético`);
  rmSync(raiz, {recursive: true, force: true});
  if (homeProva) rmSync(homeProva, {recursive: true, force: true});
  const curso = path.join(raiz, 'curso-b1');
  const temaNome = tema === 'escuro' ? 'dark' : 'light';
  mkdirSync(path.join(curso, 'material'), {recursive: true});
  mkdirSync(path.join(raiz, 'avulso'), {recursive: true});
  if (homeProva) mkdirSync(homeProva, {recursive: true});
  writeFileSync(path.join(raiz, 'avulso/livro-outline.pdf'), pdfAula);
  if (lado === 'fiel') {
    writeFileSync(path.join(raiz, 'config.json'), `${JSON.stringify({
      vaultPath: '', runtimePath: raiz, piPath: '', claudePath: '', xournalPath: '',
      opencodePath, courses: [{id: 'curso-b1', name: 'Curso B11 Sel', path: curso, color: '#graphite'}],
      hiddenCourses: [],
    }, null, 1)}\n`);
    writeFileSync(path.join(raiz, 'desk.json'), `${JSON.stringify({
      theme: temaNome, chatWidth: 390, pdfSplit: 0.5, passivityNotice: true, releaseNotesSeen: '1.5.3',
      bounds: {...LIMITES_B11_PAR},
    }, null, 1)}\n`);
    writeFileSync(path.join(raiz, 'estado.json'), `${JSON.stringify({
      theme: temaNome, chatWidth: 390, pdfSplit: 0.5, passivityNotice: true, pdfs: [], releaseNotesSeen: '1.5.3',
    }, null, 1)}\n`);
    writeFileSync(path.join(raiz, 'pdf-notes.json'), '{"curso-b1": []}\n');
    return;
  }
  mkdirSync(path.join(raiz, 'estudo'), {recursive: true});
  writeFileSync(path.join(raiz, 'config.json'), `${JSON.stringify({
    language: 'pt-BR',
    vaultPath: '', runtimePath: raiz, piPath: '', claudePath: '', xournalPath: '',
    opencodePath, courses: [{id: 'curso-b1', name: 'Curso B11 Sel', path: curso, color: '#graphite'}],
    hiddenCourses: [],
  }, null, 1)}\n`);
  writeFileSync(path.join(raiz, 'estado.json'), `${JSON.stringify({
    uiLanguage: 'pt-BR', theme: temaNome, releaseNotesSeen: '1.5.3', pdfSplit: 0.5, chatWidth: 390,
    passivityNotice: true, bounds: {...LIMITES_B11_PAR},
  }, null, 1)}\n`);
  writeFileSync(path.join(raiz, 'estudo/pdf-notes.json'), '{"curso-b1": []}\n');
}

/** Runtime B.11 porte: config/estado minificados e duas sessões de tutor. */
export function semearRuntimeB11Porte({raiz, tema, opencodePath, rotulo1, rotulo2, instante1Ms, instante2Ms}) {
  exigirOpcao(typeof raiz === 'string' && raiz !== '', `semearRuntimeB11Porte: raiz=${JSON.stringify(raiz)}; esperado caminho não vazio`);
  const temaNome = tema === 'escuro' ? 'dark' : 'light';
  rmSync(raiz, {recursive: true, force: true});
  mkdirSync(path.join(raiz, 'estudo'), {recursive: true});
  const pastaCurso = path.join(raiz, 'curso-b1');
  mkdirSync(path.join(pastaCurso, 'material'), {recursive: true});
  writeFileSync(path.join(raiz, 'config.json'), `${JSON.stringify({
    vaultPath: '', runtimePath: raiz, piPath: '', claudePath: '', xournalPath: '',
    opencodePath, uiLanguage: 'pt-BR',
    courses: [{id: 'curso-b1', name: 'Estudo (B.1)', path: pastaCurso, color: '#graphite'}],
    hiddenCourses: [],
  })}\n`);
  writeFileSync(path.join(raiz, 'estado.json'), `${JSON.stringify({
    theme: temaNome, uiLanguage: 'pt-BR',
    chatWidth: 390, pdfSplit: 0.5, releaseNotesSeen: '1.5.3',
    bounds: {...LIMITES_B11_PAR},
  })}\n`);
  writeFileSync(path.join(raiz, 'estudo', 'tutor-sessoes.json'), `${JSON.stringify({
    counter: 2, current: 'ses_local_1',
    sessions: [
      {id: 'ses_local_1', path: 'tutor/ses_local_1', label: rotulo1, preview: 'Como faço fração?', started: instante1Ms, engine: 'opencode', origin: 'mesa', model: ''},
      {id: 'ses_local_2', path: 'tutor/ses_local_2', label: rotulo2, preview: 'Treino de equações', started: instante2Ms, engine: 'opencode', origin: 'mesa', model: ''},
    ],
    selecao: null, resumos: {},
  })}\n`);
  return pastaCurso;
}

/** Runtime B.11 Ambitus GUI (porte): config/estado/desk com tinta e o .xopp sintético. */
export function semearRuntimeB11AmbitusGui({raiz, tema, marcador, opencodePath}) {
  exigirOpcao(typeof raiz === 'string' && raiz !== '', `semearRuntimeB11AmbitusGui: raiz=${JSON.stringify(raiz)}; esperado caminho não vazio`);
  const pastaCurso = path.join(raiz, 'curso-b1');
  mkdirSync(pastaCurso, {recursive: true});
  const temaNome = tema === 'escuro' ? 'dark' : 'light';
  writeFileSync(path.join(raiz, 'config.json'), `${JSON.stringify({
    vaultPath: '', runtimePath: raiz, piPath: '', claudePath: '', xournalPath: '',
    opencodePath,
    courses: [{id: 'curso-b1', name: marcador, path: pastaCurso, color: '#graphite'}],
    hiddenCourses: [],
  }, null, 2)}\n`);
  writeFileSync(path.join(raiz, 'estado.json'), `${JSON.stringify({
    uiLanguage: 'pt-BR',
    theme: temaNome,
    chatWidth: 390, pdfSplit: 0.5, passivityNotice: true,
    releaseNotesSeen: '1.5.3',
    courseId: 'curso-b1', activeCourseId: 'curso-b1',
    inkReading: true,
    modelDefault: {provider: 'opencode', id: 'gpt-5.5'},
    bounds: {...LIMITES_B11_PAR},
    study: {title: marcador, xopp: ''},
  }, null, 2)}\n`);
  writeFileSync(path.join(raiz, 'desk.json'), `${JSON.stringify({
    uiLanguage: 'pt-BR',
    theme: temaNome,
    chatWidth: 390, pdfSplit: 0.5, passivityNotice: true, releaseNotesSeen: '1.5.3',
  }, null, 2)}\n`);
  const xopp = path.join(raiz, 'caderno-sintetico-ambitus.xopp');
  writeFileSync(xopp, TEXTO_XOPP_AMBITUS_GUI);
  return xopp;
}

/** Cópia da semente B.7 para o cenário B.11 (com ou sem limpar o destino antes). */
export function copiarSementeDeOrigem({origem, destino, limparDestino = false}) {
  exigirOpcao(typeof origem === 'string' && origem !== '', `copiarSementeDeOrigem: origem=${JSON.stringify(origem)}; esperado caminho não vazio`);
  exigirOpcao(typeof destino === 'string' && destino !== '', `copiarSementeDeOrigem: destino=${JSON.stringify(destino)}; esperado caminho não vazio`);
  if (limparDestino) rmSync(destino, {recursive: true, force: true});
  cpSync(origem, destino, {recursive: true});
}

/** Runtime da captura 1.5.3 por CDP (fiel): config/desk/estado com o tema forçado. */
export function semearRuntimeCapturar153Cdp({raiz, tema, opencodePath}) {
  exigirOpcao(typeof raiz === 'string' && raiz !== '', `semearRuntimeCapturar153Cdp: raiz=${JSON.stringify(raiz)}; esperado caminho não vazio`);
  const pastaCurso = path.join(raiz, 'curso-b1');
  mkdirSync(pastaCurso, {recursive: true});
  writeFileSync(path.join(raiz, 'config.json'), `${JSON.stringify({
    vaultPath: '', runtimePath: raiz, piPath: '', claudePath: '', xournalPath: '',
    opencodePath: existsSync(opencodePath) ? opencodePath : '',
    courses: [{id: 'curso-b1', name: 'Cálculo ILucas', path: pastaCurso, color: '#graphite'}],
    hiddenCourses: [],
  }, null, 2)}\n`);
  const temaNome = tema === 'escuro' ? 'dark' : 'light';
  writeFileSync(path.join(raiz, 'desk.json'), `${JSON.stringify({
    theme: temaNome, chatWidth: 390, pdfSplit: 0.5, passivityNotice: true,
    releaseNotesSeen: '1.5.3',
  }, null, 2)}\n`);
  writeFileSync(path.join(raiz, 'estado.json'), `${JSON.stringify({
    theme: temaNome,
    chatWidth: 390, pdfSplit: 0.5, passivityNotice: true, pdfs: [], releaseNotesSeen: '1.5.3',
  }, null, 2)}\n`);
  return pastaCurso;
}

/** Runtime da fatia janela (fiel): config, link do pack e desk com sessão nativa. */
export function semearRuntimeFatiaJanela153({raiz, tema, opencodePath, pack938, homeIso, criarSessao}) {
  exigirOpcao(typeof raiz === 'string' && raiz !== '', `semearRuntimeFatiaJanela153: raiz=${JSON.stringify(raiz)}; esperado caminho não vazio`);
  exigirOpcao(typeof criarSessao === 'function', `semearRuntimeFatiaJanela153: criarSessao=${JSON.stringify(criarSessao)}; esperado função que cria a conversa nativa`);
  rmSync(raiz, {recursive: true, force: true});
  if (homeIso) rmSync(homeIso, {recursive: true, force: true});
  const pastaCurso = path.join(raiz, 'curso-sintetico');
  mkdirSync(path.join(raiz, 'config'), {recursive: true});
  mkdirSync(pastaCurso, {recursive: true});
  symlinkSync(pack938, path.join(raiz, 'geogebra'), 'dir');
  writeFileSync(path.join(raiz, 'config.json'), `${JSON.stringify({
    vaultPath: raiz, runtimePath: raiz, opencodePath,
    courses: [{id: 'curso-sintetico', name: 'Cálculo ILucas', path: pastaCurso}],
  }, null, 2)}\n`);
  const sessao = criarSessao({runtime: raiz, courseId: 'curso-sintetico', engine: 'opencode'});
  writeFileSync(path.join(raiz, 'desk.json'), `${JSON.stringify({
    courseId: 'curso-sintetico', session: sessao,
    courseStates: {'curso-sintetico': {session: sessao, sessions: [{path: sessao}]}},
    theme: tema === 'escuro' ? 'dark' : 'light',
    uiLanguage: 'pt-BR',
    chatWidth: 390, pdfSplit: 0.5,
    bounds: {x: 40, y: 50, width: 1100, height: 700},
    releaseNotesSeen: '1.5.3',
    pdfs: [],
  }, null, 2)}\n`);
}

/** Runtime da prova da nota Markdown (porte): nota, config/estado, sessão e cartão. */
export function semearRuntimeNotaMarkdown({raiz, tema, instanteMs = INSTANTE_CONGELADO_MS}) {
  exigirOpcao(typeof raiz === 'string' && raiz !== '', `semearRuntimeNotaMarkdown: raiz=${JSON.stringify(raiz)}; esperado caminho não vazio`);
  const dados = NOTA_MARKDOWN_SEMENTE;
  const pastaCurso = path.join(raiz, 'curso-notas');
  const pastaNotas = path.join(pastaCurso, 'Notas');
  mkdirSync(pastaNotas, {recursive: true});
  const nota = path.join(pastaNotas, `${dados.titulo}.md`);
  writeFileSync(nota, `# ${dados.titulo}\n\n${dados.texto}\n`);
  writeFileSync(path.join(raiz, 'config.json'), `${JSON.stringify({
    vaultPath: '', runtimePath: raiz, piPath: '', claudePath: '', xournalPath: '', opencodePath: '',
    courses: [{id: 'curso-notas', name: dados.marcador, path: pastaCurso, color: '#graphite'}], hiddenCourses: [],
  })}\n`);
  writeFileSync(path.join(raiz, 'estado.json'), `${JSON.stringify({
    theme: tema === 'escuro' ? 'dark' : 'light', chatWidth: 390, pdfSplit: 0.5, releaseNotesSeen: '1.5.3',
  })}\n`);
  const estudo = path.join(raiz, 'estudo');
  mkdirSync(estudo, {recursive: true});
  const sessao = {id: SESSAO_TUTOR, path: DESCRITOR_TUTOR, label: 'Conversa sintética de notas', engine: 'opencode', started: instanteMs};
  writeFileSync(path.join(estudo, 'tutor-sessoes.json'), JSON.stringify({
    counter: 1, current: sessao.id, sessions: [sessao], selecao: null, resumos: {},
  }));
  const cartao = {
    schemaVersion: 1, id: dados.cartao, kind: 'note', session: sessao.path, createdAt: sessao.started,
    state: {$: 'NoteStatus.Pending'}, title: dados.tituloNovo, content: dados.conteudoNovo,
  };
  const chave = createHash('sha256').update(sessao.path).digest('hex').slice(0, 40);
  writeFileSync(path.join(estudo, 'cards.json'), JSON.stringify({
    sessions: {[chave]: {session: sessao.path, cards: [cartao]}},
  }));
  return nota;
}

function escreverRuntimeLivrePdf(runtime, {textoAulaBase, sha256Real, comUiLanguage, comMaterial, instanteMs}) {
  const pastaCurso = path.join(runtime, 'curso-b1');
  const dirMateriais = path.join(runtime, 'free', 's1', 'materials');
  if (comMaterial) mkdirSync(path.join(pastaCurso, 'material'), {recursive: true});
  else mkdirSync(pastaCurso, {recursive: true});
  mkdirSync(dirMateriais, {recursive: true});
  const bytesBase = Buffer.from(textoAulaBase);
  writeFileSync(path.join(dirMateriais, 'Aula-base.pdf'), bytesBase);
  const shaAulaBase = sha256Real ? createHash('sha256').update(bytesBase).digest('hex') : '0'.repeat(64);
  writeFileSync(path.join(runtime, 'config.json'), `${JSON.stringify({
    vaultPath: '', runtimePath: runtime, piPath: '', claudePath: '', xournalPath: '',
    opencodePath: '', courses: [{id: 'curso-b1', name: 'Cálculo ILucas', path: pastaCurso, color: '#graphite'}],
    hiddenCourses: [],
  })}\n`);
  const agora = new Date(instanteMs).toISOString();
  writeFileSync(path.join(runtime, 'estado.json'), `${JSON.stringify({
    theme: 'light', ...(comUiLanguage ? {uiLanguage: 'pt-BR'} : {}), chatWidth: 390, pdfSplit: 0.5, releaseNotesSeen: '1.5.3',
    bounds: {...LIMITES_B11_PAR},
    courseId: 'mesa-free', activeCourseId: 'mesa-free', activeSession: 'tutor/ses_local_s1',
    courseStates: {'mesa-free': {}}, pdfs: [],
    free: {
      activeId: 's1', sessions: {},
      workspaces: {
        s1: {
          version: 2, id: 's1', title: 'Sessão livre', draft: '', nativePath: 'tutor/ses_local_s1',
          materials: [{
            id: 'materials/Aula-base.pdf', name: 'Aula-base.pdf',
            path: path.join(dirMateriais, 'Aula-base.pdf'), kind: 'generated',
            bytes: bytesBase.length, sha256: shaAulaBase, addedAt: agora,
          }],
          promotion: null, rev: 1, createdAt: agora, updatedAt: agora,
        },
      },
    },
  })}\n`);
  return dirMateriais;
}

/** Runtime mínimo da prova pdf-escala (porte), com sha256 real do material base. */
export function semearRuntimePdfEscala(runtime, instanteMs = INSTANTE_CONGELADO_MS) {
  exigirOpcao(typeof runtime === 'string' && runtime !== '', `semearRuntimePdfEscala: runtime=${JSON.stringify(runtime)}; esperado caminho não vazio`);
  return escreverRuntimeLivrePdf(runtime, {
    textoAulaBase: '%PDF-1.7 aula-base sintética da prova pdf-escala\n',
    sha256Real: true, comUiLanguage: true, comMaterial: true, instanteMs,
  });
}

/** Runtime mínimo da prova MediaBox n.37 (porte), com sha256 zerado do material base. */
export function semearRuntimeMediaboxN37(runtime, instanteMs = INSTANTE_CONGELADO_MS) {
  exigirOpcao(typeof runtime === 'string' && runtime !== '', `semearRuntimeMediaboxN37: runtime=${JSON.stringify(runtime)}; esperado caminho não vazio`);
  rmSync(runtime, {recursive: true, force: true});
  return escreverRuntimeLivrePdf(runtime, {
    textoAulaBase: '%PDF-1.7 aula-base sintética da prova n37\n',
    sha256Real: false, comUiLanguage: false, comMaterial: false, instanteMs,
  });
}
