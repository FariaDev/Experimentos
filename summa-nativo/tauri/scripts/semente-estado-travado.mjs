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
