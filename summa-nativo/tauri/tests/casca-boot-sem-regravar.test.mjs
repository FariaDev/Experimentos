// @ts-check
/* Boot não regrava as lojas (Duet 17/12 04:25, item 4): com o estado
   `plano-congelado` do harness, o boot da fiel normaliza em memória mas não
   regrava `review-schedule.json` (nenhum campo do checklist mudou) e grava
   `study-stats.json` no `show` da janela com `meta.frozen:false`, mantendo
   `version:1`, os campos e a ordem do arquivo. O porte faz o mesmo: o
   caminho de boot (`studyReviewToday` + ciclo `show` + batimento) é
   comparado em bytes com a fiel (módulos vendorizados `casca-real/src/
   study-data/{statistics,review-schedule}.cjs`, só leitura), sem app. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash, randomUUID} from 'node:crypto';
import {mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {tmpdir} from 'node:os';
import path from 'node:path';

import {ajudantes, nucleos} from '../casca-real/nucleos-casca.mjs';
import {criarMetodosEstudo} from '../casca-real/estudo-shim.mjs';
import reviewschedule from '../casca-real/src/generated/reviewschedule.core.js';
import {
  INSTANTE_CONGELADO_MS, diaCongelado, textoStoreStatsCongelado,
} from '../scripts/semente-estatisticas-congelada.mjs';

const require = createRequire(import.meta.url);
const estatisticasFiel = require('../casca-real/src/study-data/statistics.cjs');
const agendaFiel = require('../casca-real/src/study-data/review-schedule.cjs');

const CURSO_ID = 'curso-b1';
const AGORA = INSTANTE_CONGELADO_MS;
const CURSO = {id: CURSO_ID, name: 'Estudo (B.1)', pastaCurso: ''};

/** Mínimo do preset `plano-congelado` (semente-estado-travado.mjs): as três lojas do boot. */
function textosPlanoCongelado() {
  const hoje = diaCongelado();
  const defs = [
    {question: 'O que o teorema garante?', due: hoje - 1},
    {question: 'Qual é a derivada de x^2?', due: hoje},
    {question: 'Quando uma matriz é diagonalizável?', due: hoje + 1},
    {question: 'O que é uma série convergente?', due: hoje + 3},
  ];
  const itensReview = defs.map((d) => ({
    question: d.question, attempt: '', difficulty: '',
    ref: {name: 'sintetico.pdf', page: 2, path: ''},
  }));
  const itensAgenda = defs.map((d, i) => ({
    ...itensReview[i],
    id: createHash('sha1')
      .update(String(reviewschedule.keySource(d.question, 'sintetico.pdf', 2, '', '')))
      .digest('hex').slice(0, 16),
    active: true, createdAt: 0, due: d.due, interval: 1, reps: 1, lapses: 0,
    lastResult: null, history: [],
  }));
  return {
    'review.json': `${JSON.stringify({[CURSO_ID]: itensReview}, null, 1)}\n`,
    'review-schedule.json': `${JSON.stringify({version: 1, courses: {[CURSO_ID]: {items: itensAgenda}}}, null, 1)}\n`,
    'study-stats.json': textoStoreStatsCongelado(),
  };
}

/** Lado fiel: módulos vendorizados, só leitura, sobre runtime temporário. */
function ladoFiel(textos) {
  const dir = mkdtempSync(path.join(tmpdir(), 'boot-sem-regravar-fiel-'));
  for (const [nome, texto] of Object.entries(textos)) writeFileSync(path.join(dir, nome), texto);
  const ler = (nome) => readFileSync(path.join(dir, nome), 'utf8');
  return {
    dir,
    ler,
    limpar: () => rmSync(dir, {recursive: true, force: true}),
    /* services.cjs:58 (`syncReview`) no boot do Caderno. */
    sync() {
      agendaFiel.sync(dir, {
        courseId: CURSO_ID, today: agendaFiel.localDay(AGORA),
        exists: () => false, allowed: () => true,
        items: JSON.parse(ler('review.json'))[CURSO_ID] || [],
      });
    },
    /* main.cjs:195 (`win.on('show')` → services.lifecycle('show')) → statistics.cjs:483. */
    show() {
      estatisticasFiel.recordLifecycle(dir, {id: randomUUID(), at: AGORA, kind: 'show'});
    },
    lifecycle(kind) {
      estatisticasFiel.recordLifecycle(dir, {id: randomUUID(), at: AGORA, kind});
    },
    /* main.cjs:301 → services.beat(true) → statistics.cjs:345. */
    beat() {
      estatisticasFiel.recordActivity(dir, {
        id: randomUUID(), at: AGORA, now: AGORA, courseId: CURSO_ID, running: true, visible: true,
      });
    },
  };
}

/** Lado porte: shim do estudo sobre a loja em memória (invoke fake). */
function ladoPorte(textos) {
  const loja = new Map(Object.entries(textos));
  const invoke = async (/** @type {string} */ comando, /** @type {any} */ args = {}) => {
    if (comando === 'casca_estudo_ler') return loja.get(args.nome) ?? null;
    if (comando === 'casca_estudo_gravar') { loja.set(args.nome, args.texto); return null; }
    if (comando === 'casca_estudo_quarentenar') return null;
    if (comando === 'casca_livros_listar') return [];
    throw new Error(`invoke fake sem dono: ${comando} ${JSON.stringify(args)}`);
  };
  const estudo = criarMetodosEstudo({
    invoke, nucleos, ajudantes,
    agora: () => AGORA,
    sementeDeProva: () => false,
    cursoAtual: () => CURSO,
    sessaoAtual: () => ({sessionId: 'sessao-boot', conversationId: 'sessao-boot'}),
    planoAtual: () => ({tasks: [], notes: '', exams: [], examDismissedOn: ''}),
    pdfPartida: () => '',
    coletarTutor: async () => '{}',
    caminhosAutorizados: () => [],
    livrosIds: async () => [],
    lerIndiceLivroTexto: async () => [],
  });
  return {
    async boot() { await estudo.metodos.studyReviewToday(); },
    async show() { await estudo.metodos.studyStatsEvent({kind: 'show'}); },
    async ciclo(kind) { await estudo.metodos.studyStatsEvent({kind}); },
    async beat(visible = true) { await estudo.metodos.studyStatsEvent({kind: 'activity', visible}); },
    ler(nome) {
      const texto = loja.get(nome);
      if (texto === undefined) throw new Error(`loja ausente no porte: ${nome}`);
      return texto;
    },
  };
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

/** Zera só os voláteis de cada boot (ids/timestamps aleatórios), preservando ordem, tamanho de `seen` e bytes do resto. */
function mascararVolateis(texto) {
  const store = JSON.parse(texto);
  store.meta.boot = {id: '<boot>', at: 0};
  store.meta.seen = Array.isArray(store.meta.seen) ? store.meta.seen.map(() => '<seen>') : [];
  store.meta.beats = Object.fromEntries(Object.keys(store.meta.beats || {}).map((chave) => [chave, 0]));
  if (store.meta.lifecycle) store.meta.lifecycle = {...store.meta.lifecycle, at: 0};
  return `${JSON.stringify(store, null, 1)}\n`;
}

test('boot plano-congelado: porte não regrava review-schedule e grava study-stats como a fiel', async () => {
  const textos = textosPlanoCongelado();
  const antes = {...textos};
  const fiel = ladoFiel(textos);
  const porte = ladoPorte(textos);
  try {
    /* 1. Leitura do Caderno no boot (`studyReviewToday`): a fiel normaliza em
       memória e não grava (nenhum campo do checklist mudou); o porte idem. */
    fiel.sync();
    await porte.boot();
    assert.equal(fiel.ler('review-schedule.json'), antes['review-schedule.json'], 'fiel não regrava review-schedule no boot');
    assert.equal(porte.ler('review-schedule.json'), antes['review-schedule.json'], 'porte não regrava review-schedule no boot');
    assert.equal(fiel.ler('study-stats.json'), antes['study-stats.json'], 'leitura do Caderno não toca study-stats');
    assert.equal(porte.ler('study-stats.json'), antes['study-stats.json'], 'leitura do Caderno não toca study-stats no porte');

    /* 2. `show` da janela no boot: a fiel grava `meta.frozen:false` mantendo
       version/campos/ordem; o porte tem de produzir os mesmos bytes (a menos
       dos voláteis de boot). */
    fiel.show();
    await porte.show();
    assert.equal(fiel.ler('review-schedule.json'), antes['review-schedule.json'], 'fiel não regrava review-schedule no show');
    assert.equal(porte.ler('review-schedule.json'), antes['review-schedule.json'], 'porte não regrava review-schedule no show');
    const statsFiel = fiel.ler('study-stats.json');
    const statsPorte = porte.ler('study-stats.json');
    assert.notEqual(statsFiel, antes['study-stats.json'], 'fiel grava study-stats no show');
    assert.notEqual(statsPorte, antes['study-stats.json'], 'porte grava study-stats no show');
    const porteDepoisShow = JSON.parse(statsPorte);
    const fielDepoisShow = JSON.parse(statsFiel);
    const base = JSON.parse(antes['study-stats.json']);
    assert.equal(porteDepoisShow.version, 1, 'porte preserva version:1 (nunca version null)');
    assert.equal(fielDepoisShow.version, 1);
    assert.equal(porteDepoisShow.meta.frozen, false, 'porte grava meta.frozen:false no show como a fiel');
    assert.equal(fielDepoisShow.meta.frozen, false);
    assert.deepEqual(porteDepoisShow.prompts, base.prompts, 'porte preserva prompts sem campos padrão de revisão');
    assert.deepEqual(fielDepoisShow.prompts, base.prompts);
    assert.deepEqual(porteDepoisShow.meta.timer, base.meta.timer);
    assert.deepEqual(porteDepoisShow.activity, base.activity);
    assert.equal(
      mascararVolateis(statsPorte), mascararVolateis(statsFiel),
      'bytes do study-stats do porte iguais aos da fiel depois do show (menos voláteis de boot)',
    );

    /* 3. Primeiro batimento (15 s): com o cronômetro rodando, os dois gravam
       de novo; version, prompts e frozen continuam os da fiel. */
    fiel.beat();
    await porte.beat();
    assert.equal(fiel.ler('review-schedule.json'), antes['review-schedule.json'], 'fiel não regrava review-schedule no batimento');
    assert.equal(porte.ler('review-schedule.json'), antes['review-schedule.json'], 'porte não regrava review-schedule no batimento');
    const statsFielBatida = fiel.ler('study-stats.json');
    const statsPorteBatida = porte.ler('study-stats.json');
    const porteBatida = JSON.parse(statsPorteBatida);
    assert.equal(porteBatida.version, 1);
    assert.equal(porteBatida.meta.frozen, false);
    assert.deepEqual(porteBatida.prompts, base.prompts);
    assert.equal(
      mascararVolateis(statsPorteBatida), mascararVolateis(statsFielBatida),
      'bytes do study-stats do porte iguais aos da fiel depois do batimento (menos voláteis)',
    );
  } finally {
    fiel.limpar();
  }
});

test('batimento sem sessão rodando e janela escondida não regrava study-stats (como a fiel)', async () => {
  const textos = textosPlanoCongelado();
  const store = JSON.parse(textos['study-stats.json']);
  store.meta.timer.running = false;
  store.meta.timer.held = true;
  const textosParado = {...textos, 'study-stats.json': `${JSON.stringify(store, null, 1)}\n`};
  const porte = ladoPorte(textosParado);
  await porte.boot();
  await porte.beat(false);
  assert.equal(porte.ler('study-stats.json'), textosParado['study-stats.json'], 'sem sessão rodando o batimento não regrava a loja');
});

test('meta.seen: show do boot e batimento acrescentam UUID no teto de 4000 (como a fiel)', async () => {
  const textos = textosPlanoCongelado();
  const base = JSON.parse(textos['study-stats.json']);
  base.meta.seen = Array.from({length: 4000}, (_, i) => `visto-${i}`);
  const textosCheios = {...textos, 'study-stats.json': `${JSON.stringify(base, null, 1)}\n`};
  const fiel = ladoFiel(textosCheios);
  const porte = ladoPorte(textosCheios);
  try {
    fiel.show();
    await porte.show();
    const fielShow = JSON.parse(fiel.ler('study-stats.json'));
    const porteShow = JSON.parse(porte.ler('study-stats.json'));
    assert.equal(porteShow.meta.seen.length, 4000, 'show mantém o teto de 4000 ids em seen');
    assert.equal(fielShow.meta.seen.length, 4000);
    assert.equal(porteShow.meta.seen[0], 'visto-1', 'o id mais antigo saiu pelo teto');
    assert.deepEqual(porteShow.meta.seen.slice(0, -1), fielShow.meta.seen.slice(0, -1));
    assert.match(porteShow.meta.seen.at(-1), UUID, 'o id novo é UUID como randomUUID do host fiel');
    assert.match(fielShow.meta.seen.at(-1), UUID);

    fiel.beat();
    await porte.beat();
    const fielBeat = JSON.parse(fiel.ler('study-stats.json'));
    const porteBeat = JSON.parse(porte.ler('study-stats.json'));
    assert.equal(porteBeat.meta.seen.length, 4000);
    assert.deepEqual(porteBeat.meta.seen.slice(0, -2), fielBeat.meta.seen.slice(0, -2));
    assert.match(porteBeat.meta.seen.at(-2), UUID, 'o show anterior ficou em seen');
    assert.match(porteBeat.meta.seen.at(-1), UUID, 'o batimento acrescenta outro UUID em seen');
    assert.notEqual(porteBeat.meta.seen.at(-1), porteBeat.meta.seen.at(-2), 'cada evento usa id novo');
    assert.equal(mascararVolateis(porte.ler('study-stats.json')), mascararVolateis(fiel.ler('study-stats.json')));
  } finally {
    fiel.limpar();
  }
});

test('ciclo de vida: show/hide/suspend/resume/freeze gravam bytes iguais aos da fiel', async () => {
  const textos = textosPlanoCongelado();
  const fiel = ladoFiel(textos);
  const porte = ladoPorte(textos);
  try {
    for (const kind of ['show', 'hide', 'show', 'suspend', 'resume', 'freeze']) {
      fiel.lifecycle(kind);
      await porte.ciclo(kind);
      const textoFiel = fiel.ler('study-stats.json');
      const textoPorte = porte.ler('study-stats.json');
      const sFiel = JSON.parse(textoFiel);
      const sPorte = JSON.parse(textoPorte);
      assert.equal(sPorte.meta.lifecycle.kind, kind, `lifecycle.kind=${kind} no porte`);
      assert.equal(sFiel.meta.lifecycle.kind, kind);
      assert.equal(sPorte.meta.lifecycle.at, sFiel.meta.lifecycle.at, `lifecycle.at igual em ${kind}`);
      assert.equal(sPorte.meta.frozen, sFiel.meta.frozen, `frozen igual em ${kind}`);
      assert.match(sPorte.meta.seen.at(-1), UUID, `seen ganha UUID em ${kind}`);
      assert.equal(sPorte.meta.seen.length, sFiel.meta.seen.length, `seen cresce um por ciclo em ${kind}`);
      assert.equal(mascararVolateis(textoPorte), mascararVolateis(textoFiel), `bytes iguais aos da fiel em ${kind}`);
    }
  } finally {
    fiel.limpar();
  }
});

test('shim-boot: visibilitychange, eventos Tauri de janela/suspensão e freeze no fechar gravam study-stats', async () => {
  const loja = new Map([['study-stats.json', textosPlanoCongelado()['study-stats.json']]]);
  /** @type {Record<string, (evento: any) => void>} */
  const escutas = {};
  /** @type {Record<string, Array<() => void>>} */
  const ouvintesDoc = {};
  const documento = {
    visibilityState: 'visible', hidden: false,
    addEventListener: (/** @type {string} */ tipo, /** @type {() => void} */ fn) => { (ouvintesDoc[tipo] ??= []).push(fn); },
    removeEventListener: () => {},
    querySelector: () => null, querySelectorAll: () => [], getElementById: () => null,
    documentElement: {style: {setProperty: () => {}}, classList: {add: () => {}, remove: () => {}}},
    body: {classList: {add: () => {}, remove: () => {}}, appendChild: () => {}, innerText: ''},
    createElement: () => ({style: {}, classList: {add: () => {}, remove: () => {}}, setAttribute: () => {}, appendChild: () => {}}),
    head: {appendChild: () => {}},
  };
  const comandos = [];
  Object.assign(globalThis, {window: globalThis, document: documento});
  globalThis.location = {search: '?tema=claro', href: 'tauri://localhost/casca.html?tema=claro'};
  globalThis.__TAURI__ = {event: {listen: async (/** @type {string} */ canal, /** @type {(evento: any) => void} */ fn) => {
    escutas[canal] = fn;
    return () => {};
  }}};
  globalThis.__TAURI_INTERNALS__ = {invoke: async (/** @type {string} */ comando, /** @type {any} */ args = {}) => {
    comandos.push(comando);
    if (comando === 'casca_config') return {dir: '/tmp/casca-boot-batimento-fiel', estadoJson: null};
    if (comando === 'casca_estudo_ler') return loja.get(args.nome) ?? null;
    if (comando === 'casca_estudo_gravar') { loja.set(args.nome, args.texto); return null; }
    if (comando === 'casca_estudo_quarentenar' || comando === 'casca_livros_listar') return null;
    return undefined;
  }};
  const esperar = async (/** @type {() => boolean} */ condicao, /** @type {string} */ rotulo) => {
    const limite = Date.now() + 1500;
    while (!condicao()) {
      if (Date.now() > limite) throw new Error(`tempo esgotado esperando ${rotulo}`);
      await new Promise((resolve) => setTimeout(resolve, 5));
    }
  };
  await import('../casca-real/shim-boot.mjs?boot-batimento-fiel');
  const estado = () => JSON.parse(String(loja.get('study-stats.json')));
  const viu = () => estado().meta.seen.length;
  await esperar(() => estado().meta.lifecycle?.kind === 'show', 'show do boot');
  assert.equal(viu(), 1);
  assert.match(estado().meta.seen.at(-1), UUID);

  documento.hidden = true; documento.visibilityState = 'hidden';
  for (const fn of ouvintesDoc.visibilitychange || []) fn();
  await esperar(() => estado().meta.lifecycle?.kind === 'hide', 'hide por visibilitychange');
  assert.equal(estado().meta.frozen, false, 'hide não congela como a fiel');
  documento.hidden = false; documento.visibilityState = 'visible';
  for (const fn of ouvintesDoc.visibilitychange || []) fn();
  await esperar(() => estado().meta.lifecycle?.kind === 'show' && viu() === 3, 'show por visibilitychange');

  assert.equal(typeof escutas['casca-estudo-ciclo'], 'function', 'Rust emite o ciclo de janela pelo canal Tauri');
  escutas['casca-estudo-ciclo']({payload: {kind: 'hide'}});
  await esperar(() => estado().meta.lifecycle?.kind === 'hide' && viu() === 4, 'hide pelo evento Tauri de minimizada');
  escutas['casca-estudo-ciclo']({payload: {kind: 'show'}});
  await esperar(() => estado().meta.lifecycle?.kind === 'show' && viu() === 5, 'show pelo evento Tauri de restaurada');
  escutas['tauri://suspended']({payload: null});
  await esperar(() => estado().meta.lifecycle?.kind === 'suspend' && viu() === 6, 'suspend pelo evento Tauri');
  assert.equal(estado().meta.frozen, true);
  escutas['tauri://resumed']({payload: null});
  await esperar(() => estado().meta.lifecycle?.kind === 'resume' && viu() === 7, 'resume pelo evento Tauri');
  assert.equal(estado().meta.frozen, false);

  const antesFechar = comandos.length;
  escutas['casca-save-flush']({payload: undefined});
  await esperar(() => comandos.slice(antesFechar).includes('casca_fechar_janela'), 'freeze antes de fechar');
  assert.equal(estado().meta.lifecycle?.kind, 'freeze', 'freeze do before-quit gravado antes de fechar');
  assert.equal(estado().meta.frozen, true);
  assert.equal(viu(), 8);
  assert.ok(comandos.lastIndexOf('casca_estudo_gravar') < comandos.lastIndexOf('casca_fechar_janela'),
    'freeze gravou study-stats antes de casca_fechar_janela');
});
