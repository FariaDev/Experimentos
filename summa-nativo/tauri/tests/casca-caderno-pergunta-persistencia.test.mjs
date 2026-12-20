// @ts-check
/* Regressão (fix-caderno-pergunta): quando DOMContentLoaded ou o evento
   Tauri `casca-estudo-ciclo` dispara antes de `nucleos-casca.mjs` publicar
   `globalThis.__summaB7`, `obterEstudoB7()` não pode cachear permanentemente
   os núcleos vazios. Depois da publicação de `__summaB7`, `reviewSave` deve
   gravar `estudo/review.json` e a pergunta salva deve reaparecer no Caderno
   (`init().review` e `studyReviewToday()`) ao reabrir. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';

import {ajudantes, nucleos} from '../casca-real/nucleos-casca.mjs';

function montarAmbienteShim(raiz, courseId) {
  const estudoDir = path.join(raiz, 'estudo');
  mkdirSync(estudoDir, {recursive: true});
  const estado = {
    courseId,
    theme: 'light',
    courses: [{id: courseId, name: 'Curso Sintetico Orion', path: raiz}],
    pdfs: [],
  };
  writeFileSync(path.join(raiz, 'estado.json'), JSON.stringify(estado, null, 2));
  /** @type {Map<string, Function[]>} */
  const ouvintesDoc = new Map();
  /** @type {Map<string, Function[]>} */
  const ouvintesTauri = new Map();
  globalThis.window = globalThis;
  delete globalThis.__summaB7;
  globalThis.location = /** @type {any} */ ({
    search: '?tema=claro',
    href: 'tauri://localhost/casca.html?tema=claro',
  });
  globalThis.document = /** @type {any} */ ({
    visibilityState: 'visible',
    hidden: false,
    readyState: 'loading',
    addEventListener(/** @type {string} */ tipo, /** @type {Function} */ fn) {
      const lista = ouvintesDoc.get(tipo) || [];
      lista.push(fn);
      ouvintesDoc.set(tipo, lista);
    },
  });
  globalThis.__TAURI__ = /** @type {any} */ ({
    event: {
      listen: async (/** @type {string} */ canal, /** @type {Function} */ fn) => {
        const lista = ouvintesTauri.get(canal) || [];
        lista.push(fn);
        ouvintesTauri.set(canal, lista);
        return () => {};
      },
    },
  });
  globalThis.__TAURI_INTERNALS__ = /** @type {any} */ ({
    metadata: {currentWindow: {label: 'principal'}},
    invoke: async (/** @type {string} */ comando, /** @type {any} */ args = {}) => {
      if (comando === 'casca_estudo_ler') {
        try { return readFileSync(path.join(estudoDir, args.nome), 'utf8'); } catch { return null; }
      }
      if (comando === 'casca_estudo_gravar') {
        writeFileSync(path.join(estudoDir, args.nome), args.texto);
        return null;
      }
      if (comando === 'casca_livros_listar') return [];
      if (comando === 'casca_config') {
        return {
          dir: raiz,
          configJson: JSON.stringify({courses: [{id: courseId, name: 'Curso Sintetico Orion', path: raiz}]}),
          estadoJson: readFileSync(path.join(raiz, 'estado.json'), 'utf8'),
          pdf: null,
          medir: false,
          tutorFake: false,
          tutorReal: false,
          tutorBinario: '',
        };
      }
      if (comando === 'casca_barra_modo') return 'system';
      return undefined;
    },
  });
  return {estudoDir, ouvintesDoc, ouvintesTauri};
}

test('DOMContentLoaded antes de __summaB7: reviewSave grava em disco e pergunta reaparece ao reabrir', async () => {
  const raiz = mkdtempSync(path.join(tmpdir(), 'caderno-pergunta-dcl-'));
  const courseId = 'curso-b1';
  const question = 'Questao sintetica: quanto e 2 + 2?';
  try {
    // Boot 1: DOMContentLoaded dispara ANTES de __summaB7 ser publicado
    const boot1 = montarAmbienteShim(raiz, courseId);
    await import(`../casca-real/shim-boot.mjs?caderno-dcl-boot1-${Date.now()}`);
    assert.equal(globalThis.__summaB7, undefined);
    for (const fn of boot1.ouvintesDoc.get('DOMContentLoaded') || []) fn();
    await new Promise((r) => setTimeout(r, 0));

    // Renderer publica __summaB7 depois e chama init()
    globalThis.__summaB7 = {nucleos, ajudantes};
    await globalThis.window.desk.init();

    const salvos = await globalThis.window.desk.reviewSave({
      courseId,
      mode: 'add',
      item: {question, attempt: '4', difficulty: 'media', errorKind: ''},
    });
    assert.equal(salvos.length, 1, 'reviewSave deve devolver 1 item salvo');
    assert.equal(salvos[0].question, question);

    const disco = JSON.parse(readFileSync(path.join(boot1.estudoDir, 'review.json'), 'utf8'));
    assert.equal(disco[courseId]?.length, 1, 'estudo/review.json deve persistir o item');
    assert.equal(disco[courseId][0].question, question);

    const hoje1 = await globalThis.window.desk.studyReviewToday();
    assert.equal(hoje1.all.length, 1, 'studyReviewToday deve enxergar o item salvo no boot 1');

    // Boot 2 (reabrir): mesmo cenário de corrida no boot, item deve reaparecer
    const boot2 = montarAmbienteShim(raiz, courseId);
    await import(`../casca-real/shim-boot.mjs?caderno-dcl-boot2-${Date.now()}`);
    for (const fn of boot2.ouvintesDoc.get('DOMContentLoaded') || []) fn();
    await new Promise((r) => setTimeout(r, 0));

    globalThis.__summaB7 = {nucleos, ajudantes};

    const init2 = await globalThis.window.desk.init();
    assert.equal(init2.review?.length, 1, 'init().review deve recarregar a pergunta salva');
    assert.equal(init2.review[0].question, question);

    const hoje2 = await globalThis.window.desk.studyReviewToday();
    assert.equal(hoje2.all.length, 1, 'studyReviewToday deve recarregar a pergunta salva ao reabrir');
    assert.equal(hoje2.all[0].question, question);
  } finally {
    rmSync(raiz, {recursive: true, force: true});
  }
});

test('casca-estudo-ciclo antes de __summaB7: nao envenena estudoB7 e reviewSave persiste', async () => {
  const raiz = mkdtempSync(path.join(tmpdir(), 'caderno-pergunta-ciclo-'));
  const courseId = 'curso-sintetico';
  const question = 'Questao sintetica: qual a derivada de x^2?';
  try {
    const {estudoDir, ouvintesTauri} = montarAmbienteShim(raiz, courseId);
    await import(`../casca-real/shim-boot.mjs?caderno-ciclo-${Date.now()}`);
    await new Promise((r) => setTimeout(r, 0));
    assert.equal(globalThis.__summaB7, undefined);
    for (const fn of ouvintesTauri.get('casca-estudo-ciclo') || []) fn({payload: {kind: 'show'}});
    await new Promise((r) => setTimeout(r, 0));

    globalThis.__summaB7 = {nucleos, ajudantes};

    const salvos = await globalThis.window.desk.reviewSave({
      courseId,
      mode: 'add',
      item: {question, attempt: '2x', difficulty: 'facil', errorKind: ''},
    });
    assert.equal(salvos.length, 1);
    assert.equal(salvos[0].question, question);

    const disco = JSON.parse(readFileSync(path.join(estudoDir, 'review.json'), 'utf8'));
    assert.equal(disco[courseId]?.[0]?.question, question);
  } finally {
    rmSync(raiz, {recursive: true, force: true});
  }
});
