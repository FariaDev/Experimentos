// @ts-check
/* Semente congelada de Estatísticas para o par fiel×porte: o MESMO
   `study-stats.json` (bytes idênticos) e o MESMO instante nos dois
   lados, para os dois apps CALCULAREM o mesmo texto de tempo em vez
   de acumularem tempo vivo de relógio de parede durante a captura
   (recaptura da altura-linha inválida: "2 min" × "menos de 1 min").
   Os valores são a semente congelada do harness (6 dias, prompts com
   `attempt: 1`), ancorados no instante congelado em vez de hoje; o mesmo
   arquivo é escrito nos dois lados.

   O instante é meio-dia local de 14/12/2026 em UTC-03 (`15:00Z`):
   segunda-feira, a mesma data do par inválido da altura-linha. Os
   dias saem do núcleo Bend (`dayNumber`) com o deslocamento do fuso
   do instante — a mesma conta dos dois lados na mesma máquina. */
import studystats from '../casca-real/src/generated/studystats.core.js';

export const INSTANTE_CONGELADO_MS = Date.parse('2026-12-14T15:00:00.000Z');
export const CURSO_ID_CONGELADO = 'curso-b1';
const SEGUNDOS_TIMER = 120;

/** Dia local do núcleo para um instante em ms. */
function diaDoInstante(ms) {
  const desloc = new Date(ms).getTimezoneOffset();
  return Number(studystats.dayNumber(
    Math.floor(ms / 1000), Math.abs(desloc), desloc > 0));
}

/** O dia local do instante congelado (chave de hoje na loja). */
export function diaCongelado() {
  return diaDoInstante(INSTANTE_CONGELADO_MS);
}

/** A loja `study-stats.json` congelada (objeto novo a cada chamada). */
export function montarStoreStatsCongelado() {
  const hoje = diaDoInstante(INSTANTE_CONGELADO_MS);
  const activity = {};
  /* Uso do tutor vazio, como no par da altura-linha: os leitores dos
     dois lados divergem no formato do balde de uso (número no porte,
     `{available, count}` na fiel) — divergência prévia fora desta
     fatia; com vazio os dois mostram "não informou" iguais. */
  const usage = {};
  const segundosPorDia = [1800, 2700, 1200, 3600, 900, 2400];
  for (let i = 0; i < 6; i++) {
    const dia = String(hoje - i);
    activity[dia] = {[CURSO_ID_CONGELADO]: {seconds: segundosPorDia[i], sessions: 1 + (i % 3)}};
  }
  const prompts = [];
  for (let i = 0; i < 4; i++) {
    prompts.push({
      id: `semente-b7-${i}`, day: hoje - i, courseId: CURSO_ID_CONGELADO,
      engine: 'opencode', model: 'fake-opencode', attempt: 1,
    });
  }
  return {
    version: 1,
    activity,
    prompts,
    usage,
    meta: {
      createdAt: Math.floor((INSTANTE_CONGELADO_MS - 6 * 24 * 60 * 60 * 1000) / 1000),
      activeAt: Math.floor(INSTANTE_CONGELADO_MS / 1000),
      resetAt: 0,
      frozen: true,
      /* Régua zerada: o primeiro batimento conta 0 dos dois lados
         (a fiel exige régua > 0; o porte idem) mesmo se disparar
         antes de o relógio congelar — o estado exibido não depende
         da corrida entre boot e congelamento. */
      beats: {[CURSO_ID_CONGELADO]: 0},
      timer: {
        running: true, idle: false, held: false, courseId: CURSO_ID_CONGELADO,
        startedAt: INSTANTE_CONGELADO_MS - SEGUNDOS_TIMER * 1000,
        seconds: SEGUNDOS_TIMER, lastSession: null,
      },
      boot: {id: '', at: 0},
      seen: [],
      seenStable: [],
    },
  };
}

//** O texto exato do arquivo (o formato que a fiel grava/lê). */
export function textoStoreStatsCongelado() {
  return `${JSON.stringify(montarStoreStatsCongelado(), null, 1)}\n`;
}

/* Textos de tempo/duração que o diálogo de Estatísticas exibe: a
   guarda de paridade do harness compara estes textos dos dois
   despejos — divergência aqui é relógio divergente, não estilo. */
const RE_TEMPO = /de estudo|neste bloco|melhor dia|minutos|menos de 1 min|\b\d{1,2}\s*min\b|\b\d+\s*h\b/i;

/**
 * Recolhe, em ordem e sem repetir, os textos/atributos de tempo de
 * um despejo estrutural (`linhas` de `despejarEstrutura`).
 * @param {Array<{texto?: string, attrs?: Record<string, string>}>} linhas
 * @returns {string[]}
 */
export function extrairTextosDeTempo(linhas) {
  const vistos = new Set();
  const textos = [];
  const recolher = (valor) => {
    const texto = String(valor || '').replace(/\s+/g, ' ').trim();
    if (!texto || vistos.has(texto)) return;
    if (RE_TEMPO.test(texto) || texto === '<1') {
      vistos.add(texto);
      textos.push(texto);
    }
  };
  for (const linha of linhas || []) {
    recolher(linha.texto);
    for (const valor of Object.values(linha.attrs || {})) recolher(valor);
  }
  return textos;
}
