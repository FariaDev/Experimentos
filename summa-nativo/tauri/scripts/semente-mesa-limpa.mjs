// @ts-check
/* Semente de mesa limpa para capturas (B.11 export-where): o par fiel×porte
   do diálogo de exportar tem de nascer dos dois lados com a mesa limpa
   equivalente à fiel — chip `Plano` seco e Caderno sem selo.
   A fiel nasce assim de uma loja vazia (sem studyPlan, sem revisão: o
   renderer pinta o vazio). O porte, com a loja vazia, semeia o plano
   sintético B.7 e a revisão sintética no boot do shim
   (`semearPlanoSeVazio` em shim-boot.mjs, `semearRevisao` em
   estudo-shim.mjs), e as fotos ganhavam o chip `Plano · agora: Fazer o
   exercício 1.2 (f(3))` e o selo `Caderno 1` (DECISÃO nº 1 das capturas).
   Aqui as lojas nascem ocupadas do jeito que renderiza limpo: plano só
   com tarefa marcada (nenhum "agora", `currentTaskId` vazio) e revisão
   com vencimento futuro (due 0 hoje). É semente de harness, não produto:
   o shim segue semeando B.7 para as provas da fatia própria. */
import {escreverSementeRevisao, sementeRevisaoFutura} from './semente-b11f3.mjs';

/**
 * O `studyPlan` limpo: uma tarefa só, marcada e sem texto — o
 * `semearPlanoSeVazio` não troca plano com tarefas, e com tudo marcado o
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
