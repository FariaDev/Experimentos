// @ts-check
/* Encerra SÓ o processo lançado pelo próprio roteiro (o ChildProcess
   devolvido por lancarAppIsolado) e os descendentes dele — nunca por
   nome ou linha de comando (pkill/killall/taskkill /IM ficam de fora).
   No POSIX a árvore vem de `ps`, partindo só do pid lançado; antes de
   cada sinal a hora de início do pid tem de bater com a da leitura que
   o pôs na árvore (pid reciclado não recebe sinal). Pid <= 1 e o próprio
   processo deste módulo nunca recebem sinal. No Windows a árvore é do
   `taskkill /PID <pid> /T /F`, também só pelo pid lançado. */

import {spawnSync} from 'node:child_process';

/**
 * @typedef {{pid: number, ppid: number, estado?: string, inicio: string}} Processo
 * @typedef {{pid?: unknown, exitCode?: unknown, signalCode?: unknown}} FilhoLancado
 * @typedef {{
 *   listarProcessos?: () => Processo[] | null,
 *   matar?: (pid: number, sinal: string) => void,
 *   tetoMs?: number,
 *   esperaFimMs?: number,
 *   pausaMs?: number,
 * }} OpcoesEncerrarArvore
 * @typedef {{alvos: number[], sobreviventes: number[], metodo: string, erro?: string}} ResultadoEncerrarArvore
 */

/** @param {number} ms @returns {Promise<void>} */
function pausar(ms) {
  return new Promise((resolve) => { setTimeout(resolve, ms); });
}

/** @param {number} pid @returns {boolean} */
function pidVivo(pid) {
  try {
    process.kill(pid, 0);
    return true;
  } catch (erro) {
    return /** @type {NodeJS.ErrnoException} */ (erro)?.code === 'EPERM';
  }
}

/** @param {FilhoLancado|null|undefined} filho @returns {boolean} */
function filhoJaSaiu(filho) {
  if (!filho || typeof filho !== 'object') return false;
  if (!('exitCode' in filho) && !('signalCode' in filho)) return false;
  return (filho.exitCode !== undefined && filho.exitCode !== null)
    || (filho.signalCode !== undefined && filho.signalCode !== null);
}

/** @returns {Processo[] | null} */
function lerProcessosComPs() {
  const saida = spawnSync('ps', ['-eo', 'pid=,ppid=,stat=,lstart='], {
    encoding: 'utf8', timeout: 15000, maxBuffer: 16 * 1024 * 1024,
    env: {...process.env, LC_ALL: 'C', LANG: 'C', LANGUAGE: 'C'},
  });
  if (saida.error || saida.status !== 0) return null;
  /** @type {Processo[]} */
  const processos = [];
  for (const linha of String(saida.stdout ?? '').split('\n')) {
    const achado = /^\s*(\d+)\s+(\d+)\s+(\S+)\s+(.+?)\s*$/.exec(linha);
    if (!achado) continue;
    const pid = Number(achado[1]);
    const ppid = Number(achado[2]);
    const inicio = achado[4].replace(/\s+/g, ' ');
    if (Number.isInteger(pid) && Number.isInteger(ppid) && inicio !== '') {
      processos.push({pid, ppid, estado: achado[3], inicio});
    }
  }
  return processos;
}

/**
 * Árvore em pós-ordem (descendentes antes do pai), partindo só do pid
 * lançado e descendo por ppid; pid <= 1 e este processo ficam de fora.
 * @param {number} raizPid @param {Processo[]} processos @returns {Processo[]}
 */
function coletarArvore(raizPid, processos) {
  /** @type {Map<number, Processo>} */
  const porPid = new Map();
  for (const processo of processos) {
    if (processo.pid <= 1 || processo.pid === process.pid) continue;
    porPid.set(processo.pid, processo);
  }
  const raiz = porPid.get(raizPid);
  if (!raiz) return [];
  /** @type {Map<number, Processo[]>} */
  const filhos = new Map();
  for (const processo of porPid.values()) {
    if (processo.ppid === processo.pid) continue;
    const lista = filhos.get(processo.ppid);
    if (lista) lista.push(processo);
    else filhos.set(processo.ppid, [processo]);
  }
  /** @type {Processo[]} */
  const ordem = [];
  /** @type {Set<number>} */
  const visitados = new Set();
  /** @param {Processo} processo */
  const visitar = (processo) => {
    if (visitados.has(processo.pid)) return;
    visitados.add(processo.pid);
    for (const filho of filhos.get(processo.pid) ?? []) visitar(filho);
    ordem.push(processo);
  };
  visitar(raiz);
  return ordem;
}

/**
 * @param {number} raizPid @param {OpcoesEncerrarArvore} opcoes
 * @returns {Promise<ResultadoEncerrarArvore>}
 */
async function encerrarNoWindows(raizPid, opcoes) {
  const esperaFimMs = opcoes.esperaFimMs ?? 1000;
  try {
    spawnSync('taskkill', ['/PID', String(raizPid), '/T', '/F'], {
      stdio: 'ignore', timeout: 15000, windowsHide: true,
    });
  } catch { /* taskkill ausente ou processo já saiu */ }
  const fim = Date.now() + esperaFimMs;
  while (pidVivo(raizPid) && Date.now() < fim) await pausar(20);
  return {
    alvos: [raizPid],
    sobreviventes: pidVivo(raizPid) ? [raizPid] : [],
    metodo: 'taskkill',
  };
}

/**
 * @param {number} raizPid @param {OpcoesEncerrarArvore} opcoes
 * @returns {Promise<ResultadoEncerrarArvore>}
 */
async function encerrarPorArvore(raizPid, opcoes) {
  const listar = opcoes.listarProcessos ?? lerProcessosComPs;
  const matar = opcoes.matar ?? ((/** @type {number} */ pid, /** @type {string} */ sinal) => {
    process.kill(pid, /** @type {NodeJS.Signals} */ (sinal));
  });
  const tetoMs = opcoes.tetoMs ?? 2000;
  const esperaFimMs = opcoes.esperaFimMs ?? 1000;
  const pausaMs = Math.max(10, opcoes.pausaMs ?? 50);

  const primeiraLeitura = listar();
  if (primeiraLeitura === null) {
    return {alvos: [], sobreviventes: [], metodo: 'ps', erro: 'ps indisponível'};
  }
  const arvore = coletarArvore(raizPid, primeiraLeitura);
  if (arvore.length === 0) return {alvos: [], sobreviventes: [], metodo: 'ps'};

  /** @param {string} sinal @returns {number[]} */
  const sinalizar = (sinal) => {
    const leitura = listar();
    if (leitura === null) return [];
    /** @type {Map<number, Processo>} */
    const agora = new Map();
    for (const processo of leitura) agora.set(processo.pid, processo);
    /** @type {number[]} */
    const enviados = [];
    for (const alvo of arvore) {
      if (alvo.pid <= 1 || alvo.pid === process.pid) continue;
      const atual = agora.get(alvo.pid);
      if (!atual || atual.inicio !== alvo.inicio) continue;
      try {
        matar(alvo.pid, sinal);
        enviados.push(alvo.pid);
      } catch { /* já saiu ou não é mais o mesmo processo */ }
    }
    return enviados;
  };

  /** @returns {Processo[]} */
  const restantes = () => {
    const leitura = listar();
    if (leitura === null) return [...arvore];
    /** @type {Map<number, Processo>} */
    const agora = new Map();
    for (const processo of leitura) agora.set(processo.pid, processo);
    return arvore.filter((alvo) => {
      const atual = agora.get(alvo.pid);
      if (!atual || atual.inicio !== alvo.inicio) return false;
      return !String(atual.estado ?? '').startsWith('Z');
    });
  };

  sinalizar('SIGTERM');
  let sobrando = restantes();
  const ateTermo = Date.now() + tetoMs;
  while (sobrando.length > 0 && Date.now() < ateTermo) {
    await pausar(pausaMs);
    sobrando = restantes();
  }
  if (sobrando.length > 0) {
    sinalizar('SIGKILL');
    sobrando = restantes();
    const ateKill = Date.now() + esperaFimMs;
    while (sobrando.length > 0 && Date.now() < ateKill) {
      await pausar(pausaMs);
      sobrando = restantes();
    }
  }
  return {alvos: arvore.map((processo) => processo.pid), sobreviventes: sobrando.map((processo) => processo.pid), metodo: 'ps'};
}

/**
 * Encerra o filho lançado (e os descendentes dele) sem tocar em nenhum
 * outro processo. Devolve os pids da árvore e os que resistiram.
 * @param {FilhoLancado|null|undefined} filho
 * @param {OpcoesEncerrarArvore} [opcoes]
 * @returns {Promise<ResultadoEncerrarArvore>}
 */
export async function encerrarArvoreDoFilho(filho, opcoes = {}) {
  if (filhoJaSaiu(filho)) return {alvos: [], sobreviventes: [], metodo: 'nenhum'};
  const bruto = filho && typeof filho === 'object' ? filho.pid : undefined;
  const raizPid = typeof bruto === 'number' ? bruto : NaN;
  if (!Number.isInteger(raizPid) || raizPid <= 1 || raizPid === process.pid) {
    return {alvos: [], sobreviventes: [], metodo: 'nenhum'};
  }
  if (process.platform === 'win32' && !opcoes.listarProcessos && !opcoes.matar) {
    return encerrarNoWindows(raizPid, opcoes);
  }
  return encerrarPorArvore(raizPid, opcoes);
}
