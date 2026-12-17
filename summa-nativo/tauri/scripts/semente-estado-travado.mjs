// @ts-check
/* Estado travado compartilhado dos pares fiel 1.5.3 × porte Tauri.
   Único lugar que grava sementes de estado de par no harness. Cada preset
   recebe o instante por parâmetro (nunca Date.now aqui) e grava o MESMO
   estado de dados dos dois lados; o hash é o sha256 do JSON canônico da
   projeção de dados (sem tema/bounds/voláteis). */
import {createHash} from 'node:crypto';
import {cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, symlinkSync, writeFileSync} from 'node:fs';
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
  const reviewItens = defs.map((d) => ({
    question: d.question, attempt: '', difficulty: '',
    ref: {name: 'sintetico.pdf', page: 2, path: ''},
  }));
  const agendaItens = defs.map((d, i) => ({
    ...reviewItens[i],
    id: createHash('sha1')
      .update(String(reviewschedule.keySource(d.question, 'sintetico.pdf', 2, '', '')))
      .digest('hex').slice(0, 16),
    active: true, createdAt: 0, due: d.due, interval: 1, reps: 1, lapses: 0,
    lastResult: null, history: [],
  }));
  return {reviewStore: {[CURSO_ID]: reviewItens}, scheduleStore: {version: 1, courses: {[CURSO_ID]: {items: agendaItens}}}};
}

/** Semente B7a: 4 itens com due -1/0/+1/+3 no dia local do instante dado. */
export function sementeRevisao(instanteMs = INSTANTE_CONGELADO_MS) {
  const hoje = diaLocalDe(Math.floor(instanteMs / 1000));
  const defs = [
    {question: 'O que o teorema garante?', due: hoje - 1},
    {question: 'Qual é a derivada de x^2?', due: hoje},
    {question: 'Quando uma matriz é diagonalizável?', due: hoje + 1},
    {question: 'O que é uma série convergente?', due: hoje + 3},
  ];
  return {...montarSementeRevisao(defs), vencendoHoje: 2, hoje};
}

/** Mesa limpa: um item vencendo só daqui a `diasFuturos` dias. */
export function sementeRevisaoFutura(diasFuturos = 30, instanteMs = INSTANTE_CONGELADO_MS) {
  const hoje = diaLocalDe(Math.floor(instanteMs / 1000));
  const due = hoje + diasFuturos;
  return {
    ...montarSementeRevisao([{question: 'O que o teorema garante?', due}]),
    vencendoHoje: 0, hoje, due,
  };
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
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${mm}-${dd}`;
}

/** Plano congelado normal ou vazio, com a prova em +3 dias do instante. */
export function planoCongelado(cena = 'normal', instanteMs = INSTANTE_CONGELADO_MS) {
  if (cena === 'vazio') {
    return {tasks: [], notes: 'Notas sintéticas do plano vazio.', exams: [], examDismissedOn: ''};
  }
  return {
    tasks: [
      {id: 'tarefa-b7-1', text: 'Ler o capítulo 1 do livro sintético', done: true, pdf: '', page: 1},
      {id: 'tarefa-b7-2', text: 'Fazer o exercício 1.2 (f(3))', done: false, pdf: '', page: 3},
      {id: 'tarefa-b7-3', text: 'Revisar limites e continuidade', done: false, pdf: '', page: 2},
    ],
    notes: 'Plano sintético da prova B.7.',
    exams: [{id: 'prova-b7-1', date: dataLocalDe(instanteMs + 3 * 24 * 60 * 60 * 1000), name: 'Simulado sintético B.7'}],
    examDismissedOn: '',
  };
}

function planoComProvaB11f6(instanteMs) {
  return {
    tasks: [{id: 'tarefa-b11f6', text: 'Revisar derivadas', done: false, pdf: '', page: 0}], notes: '',
    exams: [{id: 'prova-b11f6', date: dataLocalDe(instanteMs + 3 * 24 * 60 * 60 * 1000), name: 'Simulado B.11f6'}], examDismissedOn: '',
  };
}

/** A loja `study-stats.json` congelada (objeto novo a cada chamada). */
export function montarStoreStatsCongelado(instanteMs = INSTANTE_CONGELADO_MS) {
  const hoje = diaDoInstante(instanteMs);
  const activity = {};
  const segundosPorDia = [1800, 2700, 1200, 3600, 900, 2400];
  for (let i = 0; i < 6; i++) {
    activity[String(hoje - i)] = {[CURSO_ID_CONGELADO]: {seconds: segundosPorDia[i], sessions: 1 + (i % 3)}};
  }
  const prompts = Array.from({length: 4}, (_, i) => ({
    id: `semente-b7-${i}`, day: hoje - i, courseId: CURSO_ID_CONGELADO,
    engine: 'opencode', model: 'fake-opencode', attempt: 1,
  }));
  const timer = {
    running: true, idle: false, held: false, courseId: CURSO_ID_CONGELADO,
    startedAt: instanteMs - SEGUNDOS_TIMER * 1000, seconds: SEGUNDOS_TIMER, lastSession: null,
  };
  return {
    version: 1, activity, prompts, usage: {},
    meta: {
      createdAt: Math.floor((instanteMs - 6 * 24 * 60 * 60 * 1000) / 1000),
      activeAt: Math.floor(instanteMs / 1000), resetAt: 0, frozen: true,
      beats: {[CURSO_ID_CONGELADO]: 0}, timer,
      boot: {id: '', at: 0}, seen: [], seenStable: [],
    },
  };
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
  if (Array.isArray(valor)) {
    return `[${valor.map((item) => canonizar(item === undefined ? null : item)).join(',')}]`;
  }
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
  try {
    return JSON.parse(readFileSync(caminho, 'utf8'));
  } catch {
    return {__ilegivel: true};
  }
}

function normalizarPlano(plano) {
  if (!plano || typeof plano !== 'object' || Array.isArray(plano)) return null;
  const tasks = Array.isArray(plano.tasks) ? plano.tasks.map((t) => ({
    id: String(t?.id ?? ''), text: String(t?.text ?? ''), done: !!t?.done, pdf: String(t?.pdf ?? ''), page: Number(t?.page ?? 0),
  })) : [];
  const exams = Array.isArray(plano.exams) ? plano.exams.map((e) => ({
    id: String(e?.id ?? ''), date: String(e?.date ?? ''), name: String(e?.name ?? ''),
  })) : [];
  return {tasks, notes: String(plano.notes ?? ''), exams, examDismissedOn: String(plano.examDismissedOn ?? '')};
}

function normalizarStats(stats) {
  if (!stats || typeof stats !== 'object' || Array.isArray(stats)) return null;
  const meta = stats.meta && typeof stats.meta === 'object' ? stats.meta : {};
  const t = meta.timer && typeof meta.timer === 'object' ? meta.timer : {};
  const timer = {
    running: t.running ?? null, idle: t.idle ?? null, held: t.held ?? null,
    courseId: t.courseId ?? null, startedAt: t.startedAt ?? null, seconds: t.seconds ?? null, lastSession: t.lastSession ?? null,
  };
  return {
    version: stats.version ?? null, activity: stats.activity ?? {}, prompts: stats.prompts ?? [], usage: stats.usage ?? {},
    meta: {createdAt: meta.createdAt ?? null, resetAt: meta.resetAt ?? null, frozen: meta.frozen ?? null, timer},
  };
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
  const arquivos = arquivosSob(raiz).map((rel) => ({
    caminho: rel, sha256: sha256Texto(readFileSync(path.join(raiz, ...rel.split('/'))).toString('base64')),
  }));
  /* Lista de arquivos, não projeção: hashEstadoDados recusa array (achado na captura real 17/12, livros/ do porte). */
  return createHash('sha256').update(canonizar(arquivos), 'utf8').digest('hex');
}

function lerNotas(pastaCurso) {
  const dir = pastaCurso ? path.join(pastaCurso, 'Notas') : '';
  if (!dir || !existsSync(dir)) return [];
  return arquivosSob(dir)
    .filter((rel) => rel.endsWith('.md'))
    .map((rel) => ({caminho: rel, sha256: sha256Texto(readFileSync(path.join(dir, ...rel.split('/')), 'utf8'))}));
}

function normalizarSessoes(sessoes) {
  if (!Array.isArray(sessoes) || sessoes.length === 0) return null;
  return sessoes.map((s) => ({engine: String(s?.engine ?? ''), started: Number(s?.started ?? 0), preview: String(s?.preview ?? '')}));
}

function sessoesDoFiel(raiz, desk) {
  const caminhoSessao = typeof desk?.session === 'string' ? desk.session : '';
  if (!caminhoSessao) return null;
  const descriptor = lerJson(caminhoSessao);
  if (!descriptor || typeof descriptor !== 'object') return null;
  return normalizarSessoes([descriptor]);
}

function sessoesDoPorte(raiz) {
  const loja = lerJson(path.join(raiz, 'estudo', 'tutor-sessoes.json'));
  if (!loja || typeof loja !== 'object') return null;
  return normalizarSessoes(loja.sessions);
}

function projetarFiel(raiz) {
  const desk = lerJson(path.join(raiz, 'desk.json')) || {};
  const config = lerJson(path.join(raiz, 'config.json')) || {};
  const cursoId = String(desk.courseId ?? config.courses?.[0]?.id ?? CURSO_ID);
  const plano = desk.studyPlan ?? desk.courseStates?.[cursoId]?.studyPlan
    ?? desk.courseStates?.[cursoId]?.state?.studyPlan ?? null;
  const pastaCurso = config.courses?.[0]?.path ? String(config.courses[0].path) : '';
  return {
    versao: 1, cursoId, studyPlan: normalizarPlano(plano),
    review: lerJson(path.join(raiz, 'review.json')), reviewSchedule: lerJson(path.join(raiz, 'review-schedule.json')),
    pdfNotes: lerJson(path.join(raiz, 'pdf-notes.json')), studyStats: normalizarStats(lerJson(path.join(raiz, 'study-stats.json'))),
    cards: lerJson(path.join(raiz, 'cards.json')), tutorSessoes: sessoesDoFiel(raiz, desk),
    notas: lerNotas(pastaCurso), livrosDigest: digestPasta(path.join(raiz, 'livros')),
  };
}

function projetarPorte(raiz) {
  const estado = lerJson(path.join(raiz, 'estado.json')) || {};
  const config = lerJson(path.join(raiz, 'config.json')) || {};
  const cursoId = String(estado.courseId ?? config.courses?.[0]?.id ?? CURSO_ID);
  const estudo = path.join(raiz, 'estudo');
  const pastaCurso = config.courses?.[0]?.path ? String(config.courses[0].path) : '';
  return {
    versao: 1, cursoId, studyPlan: normalizarPlano(estado.studyPlan),
    review: lerJson(path.join(estudo, 'review.json')), reviewSchedule: lerJson(path.join(estudo, 'review-schedule.json')),
    pdfNotes: lerJson(path.join(estudo, 'pdf-notes.json')), studyStats: normalizarStats(lerJson(path.join(estudo, 'study-stats.json'))),
    cards: lerJson(path.join(estudo, 'cards.json')), tutorSessoes: sessoesDoPorte(raiz),
    notas: lerNotas(pastaCurso), livrosDigest: digestPasta(path.join(raiz, 'livros')),
  };
}

function projetarEstado(lado, raiz) {
  return lado === 'fiel' ? projetarFiel(raiz) : projetarPorte(raiz);
}

function exigirOpcao(condicao, mensagem) {
  if (!condicao) throw new Error(mensagem);
}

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
  if (nome === 'mesa-limpa') {
    return {instanteMs, plano: planoLimpo(), review: sementeRevisaoFutura(30, instanteMs), stats: false};
  }
  if (nome === 'plano-congelado' || nome === 'plano-congelado-vazio') {
    const cena = nome === 'plano-congelado-vazio' ? 'vazio' : (opcoes.cena || 'normal');
    return {instanteMs, plano: planoCongelado(cena, instanteMs), review: sementeRevisao(instanteMs), stats: true};
  }
  if (nome === 'revisao-b7a') {
    return {instanteMs, plano: planoLimpo(), review: sementeRevisao(instanteMs), stats: false};
  }
  if (nome === 'plano-com-prova-b11f6') {
    return {instanteMs, plano: planoComProvaB11f6(instanteMs), review: null, stats: false};
  }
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
  gravarJson(path.join(raiz, 'config.json'), {
    vaultPath: ctx.vaultPath ?? raiz,
    courses: [{
      id: ctx.cursoId, name: ctx.nomeCurso, path: pastaCurso, folder: pastaCurso, workspaceId: ctx.cursoId,
      live: {structure: [{id: 'leitura-1', label: 'Enunciado', type: 'pdf'}]},
    }],
    desk: {panels: {[ctx.cursoId]: [{label: 'Enunciado', toggle: 'Formulário'}]}},
  });
  return pastaCurso;
}

function escreverConfigPorte(raiz, ctx) {
  const pastaCurso = path.resolve(raiz, ctx.pastaCurso);
  mkdirSync(pastaCurso, {recursive: true});
  gravarJson(path.join(raiz, 'config.json'), {
    vaultPath: '', runtimePath: raiz, piPath: '', claudePath: '', xournalPath: '', opencodePath: ctx.opencodePath ?? '',
    courses: [{id: ctx.cursoId, name: ctx.nomeCurso, path: pastaCurso, color: '#graphite'}], hiddenCourses: [],
  });
  return pastaCurso;
}

function criarSessaoFiel(raiz, ctx) {
  if (typeof ctx.criarSessao === 'function') {
    return ctx.criarSessao({runtime: raiz, courseId: ctx.cursoId, engine: 'opencode'});
  }
  if (typeof ctx.sessao === 'string' && ctx.sessao) return ctx.sessao;
  const dir = path.join(raiz, 'conversations');
  mkdirSync(dir, {recursive: true});
  const arquivo = path.join(dir, `opencode-${UUID_SESSAO_SINTETICA}.json`);
  gravarJson(arquivo, {
    schemaVersion: 1, engine: 'opencode', id: UUID_SESSAO_SINTETICA, nativeSessionId: null, nativeEstablished: false,
    courseId: ctx.cursoId, started: ctx.instanteMs, preview: '',
  });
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
  const desk = {
    courseId: ctx.cursoId, session: sessao, studyPlan: ctx.plano,
    courseStates: {[ctx.cursoId]: {session: sessao, sessions: [{path: sessao}], studyPlan: ctx.plano, state: {studyPlan: ctx.plano}}},
    theme: ctx.tema === 'escuro' ? 'dark' : 'light', uiLanguage: ctx.uiLanguage, bounds: ctx.bounds,
    releaseNotesSeen: ctx.releaseNotesSeen, pdfs: [], ...ctx.extrasDesk,
  };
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
    gravarJson(path.join(estudo, 'tutor-sessoes.json'), {
      counter: 1, current: 'ses_local_1', selecao: null, resumos: {},
      sessions: [{
        id: 'ses_local_1', path: 'tutor/ses_local_1', label: rotuloDe(ctx.instanteMs), preview: '',
        started: ctx.instanteMs, engine: 'opencode', origin: 'mesa', model: '', instruida: false,
      }],
    });
  }
  const pastaCurso = escreverConfigPorte(raiz, ctx);
  gravarJson(path.join(raiz, 'estado.json'), {
    theme: ctx.tema === 'escuro' ? 'dark' : 'light', chatWidth: 390, pdfSplit: 0.5,
    releaseNotesSeen: ctx.releaseNotesSeen, uiLanguage: ctx.uiLanguage, studyPlan: ctx.plano, ...ctx.extrasEstado,
  });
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
  const ctx = {
    ...preset, tema, cursoId, nomeCurso,
    pastaCurso: opcoes.pastaCurso ?? (opcoes.lado === 'fiel' ? nomeCurso : cursoId),
    vaultPath: opcoes.vaultPath, opencodePath: opcoes.opencodePath,
    sessao: opcoes.sessao, criarSessao: opcoes.criarSessao,
    bounds: opcoes.bounds ?? BOUNDS_PADRAO, uiLanguage: opcoes.uiLanguage ?? 'pt-BR',
    releaseNotesSeen: opcoes.releaseNotesSeen ?? '1.5.3',
    extrasDesk: opcoes.extrasDesk ?? {}, extrasEstado: opcoes.extrasEstado ?? {},
    pdfNotes: opcoes.pdfNotes ?? TEXTO_PDF_NOTES_VAZIO, tutorSessoes: opcoes.tutorSessoes ?? true,
  };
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
  for (const nomeArquivo of arquivosObrigatorios) {
    if (!existsSync(path.join(raiz, nomeArquivo))) divergencias.push(`arquivo ausente: ${nomeArquivo}`);
  }
  const projecao = projetarEstado(lado, raiz);
  const hash = hashEstadoDados(projecao);
  if (typeof hashDeclarado !== 'string' || hashDeclarado === '') {
    divergencias.push(`hashDeclarado=${JSON.stringify(hashDeclarado)}; esperado sha256 hex de 64 caracteres`);
  } else if (hash !== hashDeclarado) {
    divergencias.push(`hash ${hash} != declarado ${hashDeclarado} (estado ${nome}, lado ${lado})`);
  }
  return {hash, ok: divergencias.length === 0, hashDeclarado, divergencias};
}

/**
 * Metadado do par que o comparador exige: o hash declarado (o do estado
 * montado) e o hash conferido no disco de cada lado no momento da foto.
 * `valido` só é true se os dois lados conferiram com o declarado.
 * @param {string} estado
 * @param {{hashDeclarado: string, conferencia?: {hash: string, ok: boolean} | null}} ladoFiel
 * @param {{conferencia?: {hash: string, ok: boolean} | null}} ladoPorte
 */
export function metadadoDoPar(estado, ladoFiel, ladoPorte) {
  return {
    estado,
    hashDeclarado: ladoFiel.hashDeclarado,
    hashFiel: ladoFiel.conferencia?.hash ?? null,
    hashPorte: ladoPorte.conferencia?.hash ?? null,
    valido: !!(ladoFiel.conferencia?.ok && ladoPorte.conferencia?.ok),
  };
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
