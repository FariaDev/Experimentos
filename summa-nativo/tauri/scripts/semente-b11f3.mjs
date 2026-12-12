// @ts-check
/* Semente B7a da B.11 fatia 3: o MESMO par review.json + review-schedule.json
   dos dois lados (porte e 1.5.3), com ids sha1(keySource(...)) do núcleo
   gerado e dues relativos a HOJE no dia local dos dois motores (mesma
   convenção de `dayNumber`): 2 vencendo (um atrasado, um de hoje), 2 futuros.
   Importado pelos dois scripts de captura para os arquivos serem idênticos. */
import {createHash} from 'node:crypto';
import {mkdirSync, writeFileSync} from 'node:fs';
import path from 'node:path';

import reviewschedule from '../casca-real/src/generated/reviewschedule.core.js';
import studystats from '../casca-real/src/generated/studystats.core.js';

export const CURSO_ID = 'curso-b1';

/** O dia local como os dois motores calculam (`localDay` fiel). */
export function diaLocalDe(segundos) {
  const off = new Date().getTimezoneOffset();
  return Number(studystats.dayNumber(Math.floor(segundos), Math.abs(off), off > 0));
}

/**
 * Monta o par de lojas a partir das definições (pergunta + due em dia local).
 * @param {Array<{question: string, due: number}>} defs
 * @returns {{reviewStore: object, scheduleStore: object}}
 */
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
  return {
    reviewStore: {[CURSO_ID]: reviewItens},
    scheduleStore: {version: 1, courses: {[CURSO_ID]: {items: agendaItens}}},
  };
}

/** @returns {{reviewStore: object, scheduleStore: object, vencendoHoje: number, hoje: number}} */
export function sementeRevisao() {
  const hoje = diaLocalDe(Date.now() / 1000);
  const defs = [
    {question: 'O que o teorema garante?', due: hoje - 1},
    {question: 'Qual é a derivada de x^2?', due: hoje},
    {question: 'Quando uma matriz é diagonalizável?', due: hoje + 1},
    {question: 'O que é uma série convergente?', due: hoje + 3},
  ];
  return {...montarSementeRevisao(defs), vencendoHoje: 2, hoje};
}

/**
 * Semente de mesa limpa (B.11 export-where): um único item vencendo só daqui
 * a `diasFuturos` dias — bloqueia a semente sintética do shim
 * (`semearRevisao` só age com a loja vazia) sem somar nada ao selo do
 * Caderno (`summary.due` conta só o que vence hoje ou antes).
 * @param {number} [diasFuturos]
 * @returns {{reviewStore: object, scheduleStore: object, vencendoHoje: number, hoje: number, due: number}}
 */
export function sementeRevisaoFutura(diasFuturos = 30) {
  const hoje = diaLocalDe(Date.now() / 1000);
  const due = hoje + diasFuturos;
  return {
    ...montarSementeRevisao([{question: 'O que o teorema garante?', due}]),
    vencendoHoje: 0, hoje, due,
  };
}

/** Grava review.json/review-schedule.json em `dir` (cria a pasta). */
export function escreverSementeRevisao(dir, semente) {
  mkdirSync(dir, {recursive: true});
  writeFileSync(path.join(dir, 'review.json'), JSON.stringify(semente.reviewStore, null, 1) + '\n');
  writeFileSync(path.join(dir, 'review-schedule.json'), JSON.stringify(semente.scheduleStore, null, 1) + '\n');
}
