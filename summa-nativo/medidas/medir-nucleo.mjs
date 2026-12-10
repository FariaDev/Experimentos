// @ts-check
/* Ferramenta comum de medição da fase 0 (ver METODO.md): sobe o app com
   `--pdf <sintético>`, lê as linhas JSON do contrato (REGRAS.md) no stdout,
   amostra RSS/CPU de TODOS os processos do app (descendentes + XPC WebKit),
   mede footprint nos checkpoints parado/pós-rolagem e grava amostras +
   mediana/dispersão. Para a Summa publicada (que não emite o contrato),
   `medir-summa.mjs` importa as funções daqui e dirige o app por CDP.

   Uso (sempre pela trava, uma sessão de medição por vez):
     summa-nativo/comum/pesado.sh node summa-nativo/medidas/medir.mjs \
       --alvo gpui|tauri|summa --exe <binário ou .app> --runs 7 --saida <json> */
import {spawn, execFile} from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {promisify} from 'node:util';
import {pathToFileURL} from 'node:url';

const execFileAsync = promisify(execFile);

/**
 * @typedef {{pid: number, ppid: number, rssKB: number, cpuS: number, comando: string}} LinhaProcesso
 * @typedef {{evento: string, epoch_ms: number}} EventoContrato
 * @typedef {{t: number, rssKB: number, cpuS: number, presentes: number[], rssPorPid: Record<string, number>, cpuPorPid: Record<string, number>}} AmostraProcessos
 * @typedef {{n: number, mediana: number, media: number, min: number, max: number, p25: number, p75: number}} ResumoEstatistico
 * @typedef {{rssKB: number | null, footprintKB: number | null, footprintPorPid: Record<string, number | null>, pids: number[]}} CheckpointMemoria
 * @typedef {{indice: number, papel: string, valida: boolean, erro: string | null, cargaAlta: boolean, tSpawn: number, eventos: Record<string, {epoch_ms: number, atrasoDeteccaoMs: number}>, duracaoAtePrimeiraPinturaMs: number | null, duracaoAtePrimeiraPaginaMs: number | null, duracaoInternaAtePrimeiraPaginaMs: number | null, duracaoRolagemMs: number | null, memoriaParado: CheckpointMemoria | null, memoriaPosRolagem: CheckpointMemoria | null, cpuRolagem: {cpuS: number, janelaS: number, pctMedia: number} | null, cargaInicio: number[], cargaFim: number[], topCpuForaDoAlvo: string[], amostras: AmostraProcessos[], processosRestantes: number[], stderrTrecho: string}} RodadaResultado
 */

/* ------------------------------------------------------------------ */
/* Parte pura (testada em medir.test.mjs)                              */
/* ------------------------------------------------------------------ */

/**
 * `TIME` do ps (`mm:ss.cc`, `hh:mm:ss.cc`, com dias opcionais) para segundos.
 * @param {string} texto valor recebido
 * @returns {number} segundos; valor fora do formato vira 0 (chamador registra a linha)
 * @example tempoPsParaSegundos('1:02:03.50') // 3723.5
 */
export function tempoPsParaSegundos(texto) {
  const m = /^(?:(\d+)-)?(?:(\d+):)?(\d+):(\d+(?:\.\d+)?)$/.exec(texto.trim());
  if (!m) return 0;
  const dias = Number(m[1] ?? 0), horas = Number(m[2] ?? 0), minutos = Number(m[3]), segundos = Number(m[4]);
  return ((dias * 24 + horas) * 60 + minutos) * 60 + segundos;
}

/**
 * Saída de `ps -eo pid=,ppid=,rss=,time=,command=` para linhas tipadas.
 * O comando pode conter espaços: só os 4 primeiros campos são cortados.
 * @param {string} texto saída completa do ps
 * @returns {LinhaProcesso[]}
 * @example parsearTabelaProcessos(' 123 1 4096 0:01.50 /bin/app --pdf x.pdf\n').length // 1
 */
export function parsearTabelaProcessos(texto) {
  /** @type {LinhaProcesso[]} */
  const linhas = [];
  for (const linha of texto.split('\n')) {
    const m = /^\s*(\d+)\s+(\d+)\s+(\d+)\s+(\S+)\s+(.*)$/.exec(linha);
    if (!m) continue;
    linhas.push({pid: Number(m[1]), ppid: Number(m[2]), rssKB: Number(m[3]), cpuS: tempoPsParaSegundos(m[4]), comando: m[5].trim()});
  }
  return linhas;
}

/**
 * PIDs da árvore do alvo: raiz + descendentes por ppid + extras atribuídos
 * (os XPC WebKit, que a launchd sobe e que não são filhos do app).
 * @param {LinhaProcesso[]} tabela tabela viva de processos (falsa nos testes)
 * @param {number} pidRaiz processo principal do spawn
 * @param {ReadonlySet<number>} pidsExtras PIDs atribuídos por fora (WebKit novo)
 * @returns {Set<number>} PIDs presentes na tabela
 * @example arvoreDeProcessos([{pid: 10, ppid: 1, rssKB: 1, cpuS: 0, comando: 'app'}], 10, new Set()).has(10) // true
 */
export function arvoreDeProcessos(tabela, pidRaiz, pidsExtras) {
  const filhosPorPai = new Map();
  for (const linha of tabela) {
    const lista = filhosPorPai.get(linha.ppid) ?? [];
    lista.push(linha.pid);
    filhosPorPai.set(linha.ppid, lista);
  }
  const presentes = new Set(tabela.map(linha => linha.pid));
  const arvore = new Set();
  const fila = [pidRaiz];
  while (fila.length) {
    const pid = fila.pop();
    if (pid === undefined || arvore.has(pid)) continue;
    if (!presentes.has(pid)) continue;
    arvore.add(pid);
    fila.push(...(filhosPorPai.get(pid) ?? []));
  }
  for (const pid of pidsExtras) if (presentes.has(pid)) arvore.add(pid);
  return arvore;
}

/**
 * Soma RSS e tempo de CPU dos PIDs pedidos, com o recorte por processo.
 * @param {LinhaProcesso[]} tabela tabela viva
 * @param {ReadonlySet<number>} pids PIDs do alvo
 * @returns {{rssKB: number, cpuS: number, rssPorPid: Record<string, number>, cpuPorPid: Record<string, number>, presentes: number[]}}
 * @example somarProcessos([], new Set()).rssKB // 0
 */
export function somarProcessos(tabela, pids) {
  /** @type {Record<string, number>} */
  const rssPorPid = {};
  /** @type {Record<string, number>} */
  const cpuPorPid = {};
  let rssKB = 0, cpuS = 0;
  for (const linha of tabela) {
    if (!pids.has(linha.pid)) continue;
    rssKB += linha.rssKB; cpuS += linha.cpuS;
    rssPorPid[String(linha.pid)] = linha.rssKB;
    cpuPorPid[String(linha.pid)] = linha.cpuS;
  }
  return {rssKB, cpuS, rssPorPid, cpuPorPid, presentes: Object.keys(rssPorPid).map(Number)};
}

/**
 * @param {number[]} ordenados valores já ordenados, não vazio
 * @param {number} q quantil 0..1
 * @returns {number} interpolação linear (tipo 7: posição (n−1)·q)
 */
function quantilLinear(ordenados, q) {
  const pos = q * (ordenados.length - 1);
  const baixo = Math.floor(pos), cima = Math.ceil(pos);
  if (baixo === cima) return ordenados[baixo] ?? 0;
  const fracao = pos - baixo;
  return (ordenados[baixo] ?? 0) * (1 - fracao) + (ordenados[cima] ?? 0) * fracao;
}

/**
 * Mediana e dispersão de uma série de rodadas. Vazia vira `null` (sem invenção).
 * @param {number[]} valores amostras válidas
 * @returns {ResumoEstatistico | null}
 * @example resumoEstatistico([10, 20, 30])?.mediana // 20
 */
export function resumoEstatistico(valores) {
  if (!valores.length) return null;
  const ord = [...valores].sort((a, b) => a - b);
  const soma = ord.reduce((acc, v) => acc + v, 0);
  return {
    n: ord.length,
    mediana: quantilLinear(ord, 0.5),
    media: soma / ord.length,
    min: ord[0] ?? 0,
    max: ord[ord.length - 1] ?? 0,
    p25: quantilLinear(ord, 0.25),
    p75: quantilLinear(ord, 0.75),
  };
}

/**
 * Linhas de stdout do app para eventos do contrato: só JSON com
 * `{evento: string não vazia, epoch_ms: número finito}` entra; o resto do
 * stdout (logs do app) é ignorado, não é erro.
 * @param {string[]} linhas uma linha por item, sem o `\n`
 * @returns {EventoContrato[]}
 * @example parsearLinhasEventos(['{"evento":"primeira_pintura","epoch_ms":5}', 'log qualquer']).length // 1
 */
export function parsearLinhasEventos(linhas) {
  /** @type {EventoContrato[]} */
  const eventos = [];
  for (const linha of linhas) {
    const texto = linha.trim();
    if (!texto.startsWith('{')) continue;
    try {
      const bruto = JSON.parse(texto);
      if (typeof bruto?.evento === 'string' && bruto.evento && Number.isFinite(bruto.epoch_ms)) {
        eventos.push({evento: bruto.evento, epoch_ms: Number(bruto.epoch_ms)});
      }
    } catch { /* linha de log que só parece JSON: ignorar */ }
  }
  return eventos;
}

/**
 * Tempo de CPU somado na janela [inicioMs, fimMs] a partir das amostras:
 * por PID, último `TIME` ≤ fim menos o baseline (último ≤ início; se o PID
 * nasceu dentro da janela, o `TIME` da primeira amostra dele).
 * @param {AmostraProcessos[]} amostras ordenadas por `t`
 * @param {number} inicioMs epoch do começo da janela (ex.: primeira página)
 * @param {number} fimMs epoch do fim da janela (ex.: rolagem_fim)
 * @returns {{cpuS: number, janelaS: number}}
 * @example deltaCpuNaJanela([], 0, 1000) // {cpuS: 0, janelaS: 1}
 */
export function deltaCpuNaJanela(amostras, inicioMs, fimMs) {
  /** @type {Map<string, {antes: number | null, dentro: number[]}>} */
  const porPid = new Map();
  for (const amostra of amostras) {
    for (const [pid, cpuS] of Object.entries(amostra.cpuPorPid)) {
      const reg = porPid.get(pid) ?? {antes: null, dentro: []};
      if (amostra.t <= inicioMs) reg.antes = cpuS;
      else if (amostra.t <= fimMs) reg.dentro.push(cpuS);
      porPid.set(pid, reg);
    }
  }
  let cpuS = 0;
  for (const reg of porPid.values()) {
    if (!reg.dentro.length) continue;
    const base = reg.antes ?? reg.dentro[0] ?? 0;
    const fim = reg.dentro[reg.dentro.length - 1] ?? base;
    cpuS += Math.max(0, fim - base);
  }
  return {cpuS, janelaS: Math.max(0, (fimMs - inicioMs) / 1000)};
}

/**
 * Cabeçalho do `footprint <pid>` (`Footprint: 117 MB`) para KB.
 * @param {string} texto saída do footprint
 * @returns {number | null} KB, ou `null` sem cabeçalho reconhecível
 * @example interpretarFootprintKB('Footprint: 117 MB (16384 bytes per page)') // 119808
 */
export function interpretarFootprintKB(texto) {
  const m = /Footprint:\s*([\d.]+)\s*(KB|MB|GB|B)\b/.exec(texto);
  if (!m) return null;
  const valor = Number(m[1]);
  if (m[2] === 'GB') return valor * 1024 * 1024;
  if (m[2] === 'MB') return valor * 1024;
  if (m[2] === 'B') return valor / 1024;
  return valor;
}

/**
 * O comando é um serviço XPC do WebKit (WKWebView/Tauri sobe esses por fora)?
 * @param {string} comando linha de comando completa do processo
 * @returns {boolean}
 * @example ehProcessoWebKit('/System/Library/.../com.apple.WebKit.WebContent') // true
 */
export function ehProcessoWebKit(comando) {
  return comando.includes('com.apple.WebKit.');
}

/**
 * Resumo das rodadas válidas: uma entrada do `resumoEstatistico` por métrica
 * presente; métrica sem nenhuma rodada válida fica fora (nada inventado).
 * @param {RodadaResultado[]} rodadas só as válidas e sem carga alta
 * @returns {Record<string, ResumoEstatistico>}
 * @example Object.keys(montarResumoRodadas([])).length // 0
 */
export function montarResumoRodadas(rodadas) {
  /**
   * @param {(r: RodadaResultado) => number | null} extrair
   * @returns {ResumoEstatistico | null}
   */
  const resumir = extrair => resumoEstatistico(rodadas.flatMap(r => {
    const v = extrair(r);
    return v != null && Number.isFinite(v) ? [v] : [];
  }));
  /** @type {Record<string, ResumoEstatistico | null>} */
  const candidatos = {
    ate_primeira_pintura_ms: resumir(r => r.duracaoAtePrimeiraPinturaMs),
    ate_primeira_pagina_ms: resumir(r => r.duracaoAtePrimeiraPaginaMs),
    interna_ate_primeira_pagina_ms: resumir(r => r.duracaoInternaAtePrimeiraPaginaMs),
    rolagem_ms: resumir(r => r.duracaoRolagemMs),
    memoria_parado_rss_kb: resumir(r => r.memoriaParado?.rssKB ?? null),
    memoria_parado_footprint_kb: resumir(r => r.memoriaParado?.footprintKB ?? null),
    memoria_pos_rolagem_rss_kb: resumir(r => r.memoriaPosRolagem?.rssKB ?? null),
    memoria_pos_rolagem_footprint_kb: resumir(r => r.memoriaPosRolagem?.footprintKB ?? null),
    cpu_rolagem_s: resumir(r => r.cpuRolagem?.cpuS ?? null),
    cpu_rolagem_pct_media: resumir(r => r.cpuRolagem?.pctMedia ?? null),
  };
  return /** @type {Record<string, ResumoEstatistico>} */ (
    Object.fromEntries(Object.entries(candidatos).filter(([, v]) => v != null))
  );
}

/* ------------------------------------------------------------------ */
/* Amostragem viva (ps/footprint) — daqui para baixo tem efeito        */
/* ------------------------------------------------------------------ */

/**
 * Tabela viva de processos via `ps`.
 * @returns {Promise<LinhaProcesso[]>}
 * @example (await amostrarTabela()).length > 0 // true
 */
export async function amostrarTabela() {
  const {stdout} = await execFileAsync('ps', ['-eo', 'pid=,ppid=,rss=,time=,command='], {maxBuffer: 16 * 1024 * 1024});
  return parsearTabelaProcessos(stdout);
}

/**
 * PIDs WebKit já vivos antes do spawn (baseline da atribuição por novidade).
 * @param {LinhaProcesso[]} tabela
 * @returns {Set<number>}
 * @example pidsWebKitExistentes([]).size // 0
 */
export function pidsWebKitExistentes(tabela) {
  return new Set(tabela.filter(linha => ehProcessoWebKit(linha.comando)).map(linha => linha.pid));
}

/**
 * CP de footprint somado de um PID (o valor do Monitor de Atividade).
 * @param {number} pid processo no checkpoint
 * @returns {Promise<number | null>} KB, ou `null` se o processo sumiu/sem leitura
 * @example await footprintDePid(-1) // null
 */
export async function footprintDePid(pid) {
  if (!Number.isInteger(pid) || pid <= 0) return null;
  try {
    const {stdout} = await execFileAsync('footprint', [String(pid)], {maxBuffer: 4 * 1024 * 1024});
    return interpretarFootprintKB(stdout);
  } catch { return null; }
}

/**
 * Footprint de cada PID, um por vez (o comando é pesado; checkpoint não é série).
 * @param {number[]} pids PIDs da árvore no checkpoint
 * @returns {Promise<{footprintKB: number | null, footprintPorPid: Record<string, number | null>}>}
 * @example (await footprintSomado([])).footprintKB // null
 */
export async function footprintSomado(pids) {
  /** @type {Record<string, number | null>} */
  const footprintPorPid = {};
  let total = 0, algum = false;
  for (const pid of pids) {
    const kb = await footprintDePid(pid);
    footprintPorPid[String(pid)] = kb;
    if (kb != null) { total += kb; algum = true; }
  }
  return {footprintKB: algum ? total : null, footprintPorPid};
}

/**
 * Uma amostra RSS/CPU da árvore inteira do alvo num instante.
 * @param {LinhaProcesso[]} tabela tabela viva do instante
 * @param {number} pidRaiz raiz do spawn
 * @param {ReadonlySet<number>} pidsWebKitBaseline WebKit que já existiam antes
 * @returns {AmostraProcessos & {pidsWebKitAtribuidos: number[]}}
 * @example montarAmostra([], 1, new Set()).rssKB // 0
 */
export function montarAmostra(tabela, pidRaiz, pidsWebKitBaseline) {
  const webkitNovos = tabela
    .filter(linha => ehProcessoWebKit(linha.comando) && !pidsWebKitBaseline.has(linha.pid))
    .map(linha => linha.pid);
  const soma = somarProcessos(tabela, arvoreDeProcessos(tabela, pidRaiz, new Set(webkitNovos)));
  return {t: Date.now(), ...soma, pidsWebKitAtribuidos: webkitNovos};
}

/**
 * Uma amostra viva: ps + árvore + soma.
 * @param {number} pidRaiz raiz do spawn
 * @param {ReadonlySet<number>} pidsWebKitBaseline baseline pré-spawn
 * @returns {Promise<AmostraProcessos & {pidsWebKitAtribuidos: number[]}>}
 * @example (await amostrasViva(1, new Set())).t > 0 // true
 */
export async function amostrasViva(pidRaiz, pidsWebKitBaseline) {
  return montarAmostra(await amostrarTabela(), pidRaiz, pidsWebKitBaseline);
}

/**
 * Polling simples até a condição ou o prazo (esperas de evento nunca travam a sessão).
 * @param {() => boolean} condicao
 * @param {number} prazoMs
 * @returns {Promise<boolean>} true se satisfezou dentro do prazo
 * @example await esperarAte(() => true, 100) // true
 */
export async function esperarAte(condicao, prazoMs) {
  const fim = Date.now() + prazoMs;
  while (Date.now() < fim) {
    if (condicao()) return true;
    await new Promise(resolve => setTimeout(resolve, 50));
  }
  return condicao();
}

/**
 * @param {number} ms
 * @returns {Promise<void>}
 * @example await dormir(1)
 */
export function dormir(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Encerra a árvore inteira: TERM na raiz e nos conhecidos, espera, KILL nos
 * sobreviventes (inclui XPC WebKit atribuídos, que são órfãos da launchd).
 * @param {number} pidRaiz raiz do spawn
 * @param {ReadonlySet<number>} pidsConhecidos solicitados durante a rodada
 * @returns {Promise<number[]>} PIDs conhecidos ainda vivos ao fim
 * @example await encerrarArvore(-1, new Set()) // []
 */
export async function encerrarArvore(pidRaiz, pidsConhecidos) {
  /**
   * @param {ReadonlySet<number>} alvos
   * @param {NodeJS.Signals} sinal
   */
  const sinalizar = (alvos, sinal) => {
    for (const pid of alvos) {
      if (pid > 0) { try { process.kill(pid, sinal); } catch { /* já morreu */ } }
    }
  };
  const vivos = async () => {
    const tabela = await amostrarTabela().catch(() => []);
    const arvore = arvoreDeProcessos(tabela, pidRaiz, pidsConhecidos);
    return new Set([...pidsConhecidos].filter(pid => tabela.some(linha => linha.pid === pid)).concat([...arvore]));
  };
  sinalizar(new Set([pidRaiz, ...pidsConhecidos]), 'SIGTERM');
  await dormir(3000);
  const aposTerm = await vivos().catch(() => new Set());
  if (aposTerm.size) {
    sinalizar(aposTerm, 'SIGKILL');
    await dormir(800);
  }
  const restantes = await vivos().catch(() => new Set());
  return [...restantes].filter(pid => pid === pidRaiz || pidsConhecidos.has(pid));
}

/**
 * Top 3 de %CPU fora do alvo, no instante (foto do ruído de fundo).
 * @returns {Promise<string[]>}
 * @example (await topCpuForaDoAlvo()).length <= 3 // true
 */
export async function topCpuForaDoAlvo() {
  try {
    const {stdout} = await execFileAsync('ps', ['-eo', '%cpu=,pid=,comm=', '-r'], {maxBuffer: 2 * 1024 * 1024});
    return stdout.split('\n').map(linha => linha.trim()).filter(Boolean).slice(0, 3);
  } catch { return []; }
}

/**
 * Esqueleto de rodada: os adaptadores (genérico e Summa) preenchem o resto,
 * para os dois produzirem exatamente o mesmo formato de JSON.
 * @param {number} indice 0 = aquecimento; 1.. = rodadas medidas (tentativas)
 * @param {string} papel 'aquecimento' ou 'medida'
 * @param {number} tSpawn epoch_ms imediatamente antes do spawn
 * @param {number[]} cargaInicio os.loadavg() no spawn
 * @param {string[]} topCpuForaDoAlvo foto pré-spawn
 * @returns {RodadaResultado}
 * @example novaRodadaBase(1, 'medida', Date.now(), [0, 0, 0], []).indice // 1
 */
export function novaRodadaBase(indice, papel, tSpawn, cargaInicio, topCpuForaDoAlvo) {
  return {
    indice, papel, valida: false, erro: null, cargaAlta: cargaInicio[0] >= 7,
    tSpawn, eventos: {},
    duracaoAtePrimeiraPinturaMs: null, duracaoAtePrimeiraPaginaMs: null,
    duracaoInternaAtePrimeiraPaginaMs: null, duracaoRolagemMs: null,
    memoriaParado: null, memoriaPosRolagem: null, cpuRolagem: null,
    cargaInicio, cargaFim: [...cargaInicio], topCpuForaDoAlvo,
    amostras: [], processosRestantes: [], stderrTrecho: '',
  };
}

/**
 * Coletor contínuo de amostras RSS/CPU da árvore durante a rodada.
 * Intervalo menor que o ps demora vira amostra pulada, nunca fila acumulada.
 * @param {number} pidRaiz
 * @param {ReadonlySet<number>} pidsWebKitBaseline
 * @param {number} intervaloMs
 * @returns {{iniciar: () => void, parar: () => Promise<AmostraProcessos[]>, conhecidos: () => Set<number>, ultima: () => (AmostraProcessos & {pidsWebKitAtribuidos: number[]}) | null}}
 * @example criarColetorAmostras(1, new Set(), 250).ultima() // null
 */
export function criarColetorAmostras(pidRaiz, pidsWebKitBaseline, intervaloMs) {
  /** @type {AmostraProcessos[]} */
  const amostras = [];
  /** @type {Set<number>} */
  const conhecidos = new Set([pidRaiz]);
  /** @type {(AmostraProcessos & {pidsWebKitAtribuidos: number[]}) | null} */
  let ultimaAmostra = null;
  let amostrando = false;
  /** @type {NodeJS.Timeout | null} */
  let timer = null;
  const tick = async () => {
    if (amostrando) return;
    amostrando = true;
    try {
      ultimaAmostra = await amostrasViva(pidRaiz, pidsWebKitBaseline);
      const {pidsWebKitAtribuidos, ...limpa} = ultimaAmostra;
      amostras.push(limpa);
      for (const pid of [...limpa.presentes, ...pidsWebKitAtribuidos]) conhecidos.add(pid);
    } catch { /* ps falhou neste instante: a série segue sem esta amostra */ }
    amostrando = false;
  };
  return {
    iniciar() { timer = setInterval(() => { void tick(); }, intervaloMs); },
    async parar() {
      if (timer) clearInterval(timer);
      timer = null;
      return amostras;
    },
    conhecidos: () => new Set(conhecidos),
    ultima: () => ultimaAmostra,
  };
}

/**
 * Checkpoint de memória: RSS da amostra fresca + footprint somado dos PIDs presentes.
 * @param {number} pidRaiz
 * @param {ReadonlySet<number>} pidsWebKitBaseline
 * @returns {Promise<CheckpointMemoria>}
 * @example typeof (await checkpointMemoria(1, new Set())).pids // 'object'
 */
export async function checkpointMemoria(pidRaiz, pidsWebKitBaseline) {
  const amostra = await amostrasViva(pidRaiz, pidsWebKitBaseline);
  const {footprintKB, footprintPorPid} = await footprintSomado(amostra.presentes);
  return {rssKB: amostra.rssKB, footprintKB, footprintPorPid, pids: amostra.presentes};
}
