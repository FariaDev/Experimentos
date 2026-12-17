// @ts-check
/* Estado travado compartilhado dos pares fiel 1.5.3 × porte Tauri.
   Único lugar que grava sementes de estado de par no harness. Cada preset
   recebe o instante por parâmetro (nunca Date.now aqui) e grava o MESMO
   estado de dados dos dois lados; o hash é o sha256 do JSON canônico da
   projeção de dados (sem tema/bounds/voláteis). */
import {createHash} from 'node:crypto';
import {cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync} from 'node:fs';
import path from 'node:path';

import reviewschedule from '../casca-real/src/generated/reviewschedule.core.js';
import studystats from '../casca-real/src/generated/studystats.core.js';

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
