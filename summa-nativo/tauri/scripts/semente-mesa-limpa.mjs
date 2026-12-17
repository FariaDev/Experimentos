// @ts-check
/* Semente de mesa limpa para capturas (B.11 export-where): o par fiel×porte
   do diálogo de exportar tem de nascer dos dois lados com a mesa limpa
   equivalente à fiel — chip `Plano` seco e Caderno sem selo.
   A fiel e o porte nascem de loja vazia com o vazio pintado (o shim não
   semeia mais Plano nem Caderno). Aqui as lojas do harness nascem ocupadas
   do jeito que renderiza limpo: plano só com tarefa marcada (nenhum
   "agora", `currentTaskId` vazio) e revisão com vencimento futuro (due 0
   hoje). É semente de harness, não produto. */
import {escreverSementeRevisao, sementeRevisaoFutura} from './semente-b11f3.mjs';

/**
 * O `studyPlan` limpo: uma tarefa só, marcada e sem texto — com tudo marcado o
 * gatilho pinta só `Plano` (study-plan-view.mjs, `paintTrigger`).
 * @returns {{tasks: Array<{id: string, text: string, done: boolean, pdf: string, page: number}>, notes: string, exams: Array<unknown>, examDismissedOn: string}}
 */
export function planoLimpo() {
  return {
    tasks: [{id: 'tarefa-mesa-limpa', text: '', done: true, pdf: '', page: 0}],
    notes: '',
    exams: [],
    examDismissedOn: '',
  };
}

/**
 * Grava a revisão de mesa limpa em `dirEstudo` (review.json +
 * review-schedule.json, um item vencendo em 30 dias) e devolve o plano
 * limpo com os marcos da semente para o log da prova.
 * @param {string} dirEstudo pasta `estudo/` da casca isolada
 * @returns {{plano: ReturnType<typeof planoLimpo>, hoje: number, due: number}}
 */
export function escreverSementeMesaLimpa(dirEstudo) {
  const semente = sementeRevisaoFutura(30);
  escreverSementeRevisao(dirEstudo, semente);
  return {plano: planoLimpo(), hoje: semente.hoje, due: semente.due};
}
