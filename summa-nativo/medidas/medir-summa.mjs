// @ts-check
/* Adaptador da Summa 1.5.3 publicada para a ferramenta comum: o .app não
   emite o contrato JSON, então lemos as marcas `summa:*` que o app já emite
   — main via arquivo `SUMMA_TEMPO_LOG`, renderer via CDP
   (`performance.getEntriesByType('mark')`) — com a mesma primagem de quadros
   escondidos do script oficial. Mapeamento (METODO.md):
     primeira_pintura    <- summa:first-paint (fallback: summa:ready-to-show)
     primeira_pagina_pdf <- primeiro summa:pdf-page-rendered
   A rolagem (sem SUMMA_NATIVO_ROLAR no publicado) é dirigida por CDP:
   scrollTop do `.pdf-viewport` uma tela por vez, esperando páginas novas. */
import {spawn} from 'node:child_process';
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import {
  amostrarTabela, checkpointMemoria, criarColetorAmostras, deltaCpuNaJanela,
  dormir, encerrarArvore, esperarAte, novaRodadaBase, pidsWebKitExistentes,
  topCpuForaDoAlvo,
} from './medir-nucleo.mjs';
import {executavelDoApp} from './medir-sessao.mjs';
/** @import {RodadaResultado} from './medir-nucleo.mjs' */

/**
 * @typedef {{name: string, epochMs: number}} MarcaSumma
 * @typedef {{primeiraEpochMs: number, ultimaEpochMs: number, contagem: number}} ResumoMarca
 */

/* ------------------------------------------------------------------ */
/* Parte pura (testada)                                                */
/* ------------------------------------------------------------------ */

/**
 * Linhas do `SUMMA_TEMPO_LOG` do main (`{proc,name,epochMs}`) para marcas.
 * @param {string} texto conteúdo do arquivo JSONL
 * @returns {MarcaSumma[]}
 * @example interpretarMarcasJsonl('{"proc":"main","name":"summa:main-boot","epochMs":7}\n').length // 1
 */
export function interpretarMarcasJsonl(texto) {
  /** @type {MarcaSumma[]} */
  const marcas = [];
  for (const linha of texto.split('\n')) {
    const limpa = linha.trim();
    if (!limpa) continue;
    try {
      const bruto = JSON.parse(limpa);
      if (typeof bruto?.name === 'string' && Number.isFinite(bruto.epochMs)) {
        marcas.push({name: bruto.name, epochMs: Number(bruto.epochMs)});
      }
    } catch { /* linha parcial no fim do arquivo: ignora */ }
  }
  return marcas;
}

/**
 * Mescla um snapshot da timeline do renderer no acumulado. A timeline tem
 * buffer pequeno e a rolagem gera ~1 marca por página: snapshot tardio perde
 * as primeiras — por isso acumulamos a cada polling (primeira epoch e maior
 * contagem vistas, monotônicas).
 * @param {ReadonlyMap<string, ResumoMarca>} acumulado de snapshots anteriores
 * @param {MarcaSumma[]} snapshot marcas deste instante (ordem da timeline)
 * @returns {Map<string, ResumoMarca>} novo mapa (não muta a entrada)
 * @example mesclarSnapshotMarcas(new Map(), [{name: 'summa:first-paint', epochMs: 9}]).get('summa:first-paint')?.contagem // 1
 */
export function mesclarSnapshotMarcas(acumulado, snapshot) {
  const novo = new Map([...acumulado].map(([nome, r]) => [nome, {...r}]));
  /** @type {Map<string, number>} */
  const contagemSnapshot = new Map();
  for (const marca of snapshot) {
    const reg = novo.get(marca.name) ?? {primeiraEpochMs: marca.epochMs, ultimaEpochMs: marca.epochMs, contagem: 0};
    reg.primeiraEpochMs = Math.min(reg.primeiraEpochMs, marca.epochMs);
    reg.ultimaEpochMs = Math.max(reg.ultimaEpochMs, marca.epochMs);
    novo.set(marca.name, reg);
    contagemSnapshot.set(marca.name, (contagemSnapshot.get(marca.name) ?? 0) + 1);
  }
  for (const [nome, contagem] of contagemSnapshot) {
    const reg = novo.get(nome);
    if (reg) reg.contagem = Math.max(reg.contagem, contagem);
  }
  return novo;
}

/**
 * Marcas (renderer+main) para os eventos do contrato e os marcos internos.
 * @param {MarcaSumma[]} marcas todas as marcas conhecidas da sessão do app
 * @returns {{primeiraPintura: {epochMs: number, marca: string} | null, primeiraPaginaPdfEpochMs: number | null, mainBootEpochMs: number | null, readyToShowEpochMs: number | null, interactiveEpochMs: number | null, contagens: Record<string, number>}}
 * @example mapearMarcasParaEventos([{name: 'summa:first-paint', epochMs: 5}]).primeiraPintura?.epochMs // 5
 */
export function mapearMarcasParaEventos(marcas) {
  /**
   * @param {string} nome
   * @returns {number | null}
   */
  const primeira = nome => {
    const achadas = marcas.filter(m => m.name === nome);
    return achadas.length ? Math.min(...achadas.map(m => m.epochMs)) : null;
  };
  const firstPaint = primeira('summa:first-paint');
  const readyToShow = primeira('summa:ready-to-show');
  /** @type {Record<string, number>} */
  const contagens = {};
  for (const m of marcas) contagens[m.name] = (contagens[m.name] ?? 0) + 1;
  return {
    primeiraPintura: firstPaint != null
      ? {epochMs: firstPaint, marca: 'summa:first-paint'}
      : (readyToShow != null ? {epochMs: readyToShow, marca: 'summa:ready-to-show'} : null),
    primeiraPaginaPdfEpochMs: primeira('summa:pdf-page-rendered'),
    mainBootEpochMs: primeira('summa:main-boot'),
    readyToShowEpochMs: readyToShow,
    interactiveEpochMs: primeira('summa:interactive'),
    contagens,
  };
}

/**
 * Runtime temporário de uma rodada da Summa publicada: HOME e
 * LEARNING_DESK_RUNTIME próprios, config/desk sintéticos e cópia do PDF —
 * nada toca o config/vault reais (mesma receita do `deskEnv` oficial).
 * @param {string} pdfPath PDF sintético de entrada
 * @returns {{raiz: string, homeDir: string, runtimeDir: string, marksFile: string, pdfCopiado: string}}
 * @example prepararRuntimeSumma('/tmp/summa-nativo-1000.pdf').marksFile.endsWith('marks.jsonl') // true
 */
export function prepararRuntimeSumma(pdfPath) {
  const raiz = fs.mkdtempSync(path.join(os.tmpdir(), 'summa-nativo-run-'));
  const homeDir = path.join(raiz, 'home');
  const runtimeDir = path.join(raiz, 'runtime');
  const learning = path.join(runtimeDir, 'learning');
  const curso = path.join(learning, 'Courses', 'MedidaA');
  fs.mkdirSync(curso, {recursive: true});
  fs.mkdirSync(homeDir, {recursive: true});
  const pdfCopiado = path.join(curso, 'Sintetico1000.pdf');
  fs.copyFileSync(pdfPath, pdfCopiado);
  fs.writeFileSync(path.join(runtimeDir, 'config.json'), JSON.stringify({
    vaultPath: learning,
    courses: [{id: 'MedidaA', name: 'Medida A', path: curso}],
    desk: {pinnedExtensions: false, panels: [{label: 'Leitura', prefer: [pdfCopiado]}]},
  }));
  fs.writeFileSync(path.join(runtimeDir, 'desk.json'), JSON.stringify({
    courseId: 'MedidaA', pdfs: [{path: pdfCopiado, page: 1}],
  }));
  return {raiz, homeDir, runtimeDir, marksFile: path.join(raiz, 'marks.jsonl'), pdfCopiado};
}

/* ------------------------------------------------------------------ */
/* CDP mínimo (só o que a medição usa)                                 */
/* ------------------------------------------------------------------ */

/**
 * @returns {Promise<number>} porta TCP livre em 127.0.0.1
 * @example (await portaLivre()) > 0 // true
 */
async function portaLivre() {
  return new Promise((resolve, reject) => {
    const servidor = net.createServer();
    servidor.once('error', reject);
    servidor.listen(0, '127.0.0.1', () => {
      const endereco = servidor.address();
      const porta = typeof endereco === 'object' && endereco ? endereco.port : 0;
      servidor.close(() => resolve(porta));
    });
  });
}

/**
 * @typedef {{avaliar: (expressao: string, timeoutMs?: number) => Promise<unknown>, iniciarScreencast: () => Promise<void>, fechar: () => void}} ClienteCdp
 */

/**
 * Conecta no debugger do renderer (retry até subir ou o processo morrer).
 * @param {number} porta `--remote-debugging-port`
 * @param {() => boolean} abortado true quando o app já saiu
 * @returns {Promise<ClienteCdp | null>} null se nunca subiu
 * @example await conectarCdp(1, () => true) // null
 */
async function conectarCdp(porta, abortado) {
  /** @type {string} */
  let urlWs = '';
  const ate = Date.now() + 30000;
  while (Date.now() < ate && !abortado()) {
    try {
      const resp = await fetch(`http://127.0.0.1:${porta}/json/list`, {signal: AbortSignal.timeout(2000)});
      const alvos = await resp.json();
      const pagina = (Array.isArray(alvos) ? alvos : []).find(a => a?.type === 'page' && typeof a.webSocketDebuggerUrl === 'string');
      if (pagina?.webSocketDebuggerUrl) { urlWs = pagina.webSocketDebuggerUrl; break; }
    } catch { /* debugger ainda não responde: tenta de novo */ }
    await dormir(250);
  }
  if (!urlWs) return null;
  const ws = new WebSocket(urlWs);
  await /** @type {Promise<void>} */ (new Promise((resolve, reject) => {
    const timerAbertura = setTimeout(() => reject(new Error('websocket do CDP não abriu em 10 s')), 10000);
    ws.addEventListener('open', () => { clearTimeout(timerAbertura); resolve(); }, {once: true});
    ws.addEventListener('error', () => { clearTimeout(timerAbertura); reject(new Error('websocket do CDP falhou ao abrir')); }, {once: true});
  }));
  let proximoId = 0;
  /** @type {Map<number, {resolve: (v: unknown) => void, reject: (e: Error) => void, timer: NodeJS.Timeout}>} */
  const pendentes = new Map();
  /**
   * Toda requisição CDP tem teto: app morto no meio da rolagem não pode
   * deixar a promessa pendurada para sempre (visto na 1ª sessão completa).
   * @param {string} metodo
   * @param {Record<string, unknown>} [params]
   * @param {number} [timeoutMs]
   * @returns {Promise<unknown>}
   */
  const enviar = (metodo, params = {}, timeoutMs = 10000) => new Promise((resolve, reject) => {
    const id = ++proximoId;
    const timer = setTimeout(() => {
      pendentes.delete(id);
      reject(new Error(`CDP ${metodo} sem resposta em ${Math.round(timeoutMs / 1000)} s`));
    }, timeoutMs);
    pendentes.set(id, {resolve, reject, timer});
    try {
      ws.send(JSON.stringify({id, method: metodo, params}));
    } catch (erro) {
      clearTimeout(timer);
      pendentes.delete(id);
      reject(erro instanceof Error ? erro : new Error(String(erro)));
    }
  });
  /** @param {string} motivo */
  const rejeitarPendentes = motivo => {
    for (const [id, slot] of pendentes) {
      clearTimeout(slot.timer);
      slot.reject(new Error(motivo));
      pendentes.delete(id);
    }
  };
  ws.addEventListener('close', () => rejeitarPendentes('websocket do CDP fechou'));
  ws.addEventListener('error', () => rejeitarPendentes('websocket do CDP fechou com erro'));
  ws.addEventListener('message', evento => {
    let msg;
    try { msg = JSON.parse(String(evento.data)); } catch { return; }
    if (typeof msg?.id === 'number' && pendentes.has(msg.id)) {
      const slot = pendentes.get(msg.id);
      pendentes.delete(msg.id);
      if (slot) clearTimeout(slot.timer);
      if (msg.error) slot?.reject(new Error(`CDP ${msg.error.message ?? 'erro sem mensagem'}`));
      else slot?.resolve(msg.result);
      return;
    }
    if (msg?.method === 'Page.screencastFrame' && typeof msg.params?.sessionId === 'string') {
      // Ack imediato mantém os quadros fluindo (janela escondida sem screencast = rAF estrangulado)
      void enviar('Page.screencastFrameAck', {sessionId: msg.params.sessionId}).catch(() => {});
    }
  });
  return {
    async avaliar(expressao, timeoutMs = 10000) {
      const resultado = await enviar('Runtime.evaluate', {expression: expressao, returnByValue: true, awaitPromise: true}, timeoutMs);
      const r = /** @type {{exceptionDetails?: {exception?: {description?: string}, text?: string}}} */ (resultado ?? {});
      if (r.exceptionDetails) {
        throw new Error(`CDP evaluate: ${r.exceptionDetails.exception?.description ?? r.exceptionDetails.text ?? 'exceção sem detalhe'}`);
      }
      return (/** @type {{result?: {value?: unknown}}} */ (resultado ?? {})).result?.value;
    },
    async iniciarScreencast() {
      await enviar('Page.enable');
      await enviar('Page.startScreencast', {format: 'png', maxWidth: 800, maxHeight: 600});
    },
    fechar() { try { ws.close(); } catch { /* já fechado */ } },
  };
}

/**
 * Snapshot das marcas do renderer via CDP.
 * @param {ClienteCdp} cliente
 * @returns {Promise<MarcaSumma[]>}
 * @example (await lerMarcasRenderer({avaliar: async () => ({marks: [{name: 'x', epochMs: 1}]})})).length // 1
 */
async function lerMarcasRenderer(cliente) {
  const valor = await cliente.avaliar(
    "({marks: performance.getEntriesByType('mark').map(e => ({name: e.name, epochMs: Math.round(performance.timeOrigin + e.startTime)}))})",
  );
  const bruto = /** @type {{marks?: unknown}} */ (valor ?? {});
  if (!Array.isArray(bruto.marks)) return [];
  return bruto.marks.flatMap(m => {
    const item = /** @type {{name?: unknown, epochMs?: unknown}} */ (m ?? {});
    return typeof item.name === 'string' && Number.isFinite(item.epochMs)
      ? [{name: item.name, epochMs: Number(item.epochMs)}]
      : [];
  });
}

/**
 * Rolagem dirigida DENTRO do renderer (uma única chamada CDP): uma tela por
 * vez no `.pdf-viewport` a cada 16 ms até o fim, sem esperar cada página —
 * esperar a marca por passo mediu ~14 páginas/min (o app não sustenta o ritmo
 * do contrato dos protótipos com este PDF; ver RESULTADOS). Ao chegar ao fim,
 * espera as renderizações estabilizarem antes de declarar o fim.
 * @param {ClienteCdp} cliente
 * @param {() => Promise<MarcaSumma[]>} snapshot marcas do renderer agora (contagem final)
 * @returns {Promise<{okFim: boolean, passos: number, epochFimMs: number, paginasRenderizadas: number}>}
 * @example (await rolarPdfViaCdp({avaliar: async () => ({ok: true, okFim: true, passos: 1})}, async () => [])).okFim // true
 */
async function rolarPdfViaCdp(cliente, snapshot) {
  const expressao = "(async () => {"
    + " const vp = document.querySelector('.pdf-viewport');"
    + " if (!vp) return {ok: false, erro: 'sem-.pdf-viewport', okFim: false, passos: 0};"
    + " const ultimo = () => performance.getEntriesByType('mark').filter(e => e.name === 'summa:pdf-page-rendered').reduce((m, e) => Math.max(m, e.startTime), 0);"
    + " const dormirPagina = ms => new Promise(r => setTimeout(r, ms));"
    + " const inicioMs = performance.now();"
    + " let passos = 0, okFim = false;"
    + " while (passos < 8000 && !okFim && performance.now() - inicioMs < 240000) {"
    + "   vp.scrollTop = Math.min(vp.scrollTop + vp.clientHeight, vp.scrollHeight);"
    + "   passos++;"
    + "   okFim = vp.scrollTop + vp.clientHeight >= vp.scrollHeight - 2;"
    + "   if (!okFim) await dormirPagina(16);"
    + " }"
    + " let estavel = 0, anterior = -1;"
    + " while (estavel < 5) { const agora = ultimo(); estavel = agora === anterior ? estavel + 1 : 0; anterior = agora; if (estavel < 5) await dormirPagina(100); }"
    + " return {ok: true, okFim, passos};"
    + "})()";
  const valor = await cliente.avaliar(expressao, 900000);
  const estado = /** @type {{ok?: unknown, erro?: string, okFim?: unknown, passos?: number}} */ (valor ?? {});
  if (estado.ok !== true) throw new Error(`rolagem CDP: ${estado.erro ?? 'resposta sem ok'}; esperado .pdf-viewport rolável`);
  const marcas = await snapshot().catch(() => []);
  const paginasRenderizadas = marcas.filter(m => m.name === 'summa:pdf-page-rendered').length;
  return {okFim: estado.okFim === true, passos: estado.passos ?? 0, epochFimMs: Date.now(), paginasRenderizadas};
}

/**
 * Uma rodada da Summa publicada: runtime temporário por rodada, marcas
 * `summa:*` por CDP+log do main, checkpoint parado, rolagem por CDP e o
 * encerramento da árvore — mesmo formato JSON das rodadas do contrato.
 * @param {{indice: number, papel: string, exe: string, pdfPath: string, rolar: boolean, esperaParadoMs: number, intervaloAmostraMs: number, envExtra?: Record<string, string>}} ctx
 * @returns {Promise<RodadaResultado>}
 * @example typeof (await rodarRodadaSummaPublicada({indice: 0, papel: 'aquecimento', exe: '/Applications/Summa.app', pdfPath: '/tmp/summa-nativo-1000.pdf', rolar: false, esperaParadoMs: 1, intervaloAmostraMs: 250})).valida // 'boolean'
 */
export async function rodarRodadaSummaPublicada(ctx) {
  const baselineWebKit = pidsWebKitExistentes(await amostrarTabela().catch(() => []));
  const topCpu = await topCpuForaDoAlvo();
  const runtime = prepararRuntimeSumma(ctx.pdfPath);
  const porta = await portaLivre();
  const binario = fs.statSync(ctx.exe).isDirectory()
    ? await executavelDoApp(ctx.exe)
    : ctx.exe;
  const env = {...process.env, ...(ctx.envExtra ?? {})};
  // Padrão: janela VISÍVEL (sem DESK_TEST/screencast) — a escondida com
  // screencast travou o CDP na rolagem (evaluate sem resposta) nas fumaças;
  // visível é, de quebra, comparável aos protótipos. '0' volta à escondida.
  const visivel = env.SUMMA_NATIVO_SUMMA_VISIVEL !== '0';
  env.HOME = runtime.homeDir;
  env.LEARNING_DESK_RUNTIME = runtime.runtimeDir;
  if (visivel) delete env.DESK_TEST;
  else env.DESK_TEST = '1';
  env.SUMMA_TEMPO = '1';
  env.SUMMA_TEMPO_LOG = runtime.marksFile;
  env.LEARNING_DESK_LOCALE = 'pt-BR';
  env.XDG_CONFIG_HOME = path.join(runtime.homeDir, '.config');
  env.XDG_DATA_HOME = path.join(runtime.homeDir, '.local', 'share');
  env.XDG_STATE_HOME = path.join(runtime.homeDir, '.local', 'state');
  env.XDG_CACHE_HOME = path.join(runtime.homeDir, '.cache');
  env.APPDATA = path.join(runtime.homeDir, 'AppData', 'Roaming');
  if (!env.LEARNING_DESK_OPENCODE && process.env.SUMMA_NATIVO_FAKE_OPENCODE) {
    env.LEARNING_DESK_OPENCODE = process.env.SUMMA_NATIVO_FAKE_OPENCODE;
  }
  for (const nome of ['OPENCODE_CONFIG', 'OPENCODE_CONFIG_CONTENT', 'OPENCODE_CONFIG_DIR', 'OPENCODE_PERMISSION', 'OPENCODE_CLI_CONFIG_CONTENT', 'ELECTRON_RUN_AS_NODE', 'LEARNING_VAULT']) {
    delete env[nome];
  }
  const tSpawn = Date.now();
  const rodada = novaRodadaBase(ctx.indice, ctx.papel, tSpawn, [...os.loadavg()], topCpu);
  const unthrottled = ['--disable-renderer-backgrounding', '--disable-background-timer-throttling', '--disable-backgrounding-occluded-windows'];
  /* --user-data-dir temporário explícito: no macOS o Electron ignora
     o HOME isolado para userData e leria o real (incidente de 12/12). */
  fs.mkdirSync(path.join(runtime.raiz, 'user-data'), {recursive: true});
  const filho = spawn(binario, [`--user-data-dir=${path.join(runtime.raiz, 'user-data')}`, `--remote-debugging-port=${porta}`, ...unthrottled], {env, stdio: ['ignore', 'pipe', 'pipe']});
  let saiu = false;
  filho.once('error', () => { saiu = true; });
  filho.once('exit', () => { saiu = true; });
  let stderr = '';
  filho.stderr.on('data', chunk => { stderr = (stderr + String(chunk)).slice(-4000); });
  const coletor = criarColetorAmostras(filho.pid ?? -1, baselineWebKit, ctx.intervaloAmostraMs);
  coletor.iniciar();
  const erros = [];
  /** @type {ClienteCdp | null} */
  let cliente = null;
  /** @type {Map<string, ResumoMarca>} */
  let acumulado = new Map();
  /**
   * @returns {Promise<MarcaSumma[]>} marcas do main (arquivo) + renderer (CDP), mescladas
   */
  const colherMarcas = async () => {
    if (cliente) {
      try {
        acumulado = mesclarSnapshotMarcas(acumulado, await lerMarcasRenderer(cliente));
      } catch { cliente = null; }
    }
    const doMain = fs.existsSync(runtime.marksFile)
      ? interpretarMarcasJsonl(fs.readFileSync(runtime.marksFile, 'utf8'))
      : [];
    /** @type {MarcaSumma[]} */
    const todas = [...doMain];
    for (const [nome, reg] of acumulado) {
      todas.push({name: nome, epochMs: reg.primeiraEpochMs});
      for (let i = 1; i < reg.contagem; i++) todas.push({name: nome, epochMs: reg.ultimaEpochMs});
    }
    return todas;
  };
  let primeiraPaginaDeteccaoMs = 0;
  try {
    cliente = await conectarCdp(porta, () => saiu);
    if (!cliente) erros.push(saiu ? 'processo-saiu-antes-do-cdp' : 'sem-cdp-em-30s');
    if (cliente && !visivel) await cliente.iniciarScreencast().catch(() => {});
    const teto = Date.now() + 90000;
    while (Date.now() < teto && !saiu) {
      const mapeado = mapearMarcasParaEventos(await colherMarcas());
      if (mapeado.primeiraPaginaPdfEpochMs != null) {
        primeiraPaginaDeteccaoMs = Date.now();
        break;
      }
      await dormir(100);
    }
    if (saiu && primeiraPaginaDeteccaoMs === 0) erros.push('processo-saiu-cedo');
  } catch (erro) {
    erros.push(`cdp: ${erro instanceof Error ? erro.message : String(erro)}`);
  }
  const mapeadoFinal = mapearMarcasParaEventos(await colherMarcas().catch(() => []));
  /**
   * @param {string} chave
   * @param {number} epochMs
   */
  const registrarEvento = (chave, epochMs) => {
    if (rodada.eventos[chave] == null) {
      rodada.eventos[chave] = {epoch_ms: epochMs, atrasoDeteccaoMs: Math.max(0, Date.now() - epochMs)};
    }
  };
  if (mapeadoFinal.primeiraPintura) registrarEvento('primeira_pintura', mapeadoFinal.primeiraPintura.epochMs);
  if (mapeadoFinal.primeiraPaginaPdfEpochMs != null) registrarEvento('primeira_pagina_pdf', mapeadoFinal.primeiraPaginaPdfEpochMs);
  if (mapeadoFinal.mainBootEpochMs != null) registrarEvento('summa_main_boot', mapeadoFinal.mainBootEpochMs);
  if (mapeadoFinal.readyToShowEpochMs != null) registrarEvento('summa_ready_to_show', mapeadoFinal.readyToShowEpochMs);
  if (mapeadoFinal.interactiveEpochMs != null) registrarEvento('summa_interactive', mapeadoFinal.interactiveEpochMs);
  const tPintura = rodada.eventos['primeira_pintura']?.epoch_ms;
  const tPagina = rodada.eventos['primeira_pagina_pdf']?.epoch_ms;
  if (tPintura == null) erros.push('sem-summa-first-paint-nem-ready-to-show');
  if (tPagina == null) erros.push('sem-summa-pdf-page-rendered');
  if (tPintura != null) rodada.duracaoAtePrimeiraPinturaMs = tPintura - tSpawn;
  if (tPagina != null) rodada.duracaoAtePrimeiraPaginaMs = tPagina - tSpawn;
  if (tPagina != null && mapeadoFinal.mainBootEpochMs != null) {
    rodada.duracaoInternaAtePrimeiraPaginaMs = tPagina - mapeadoFinal.mainBootEpochMs;
  }
  if (tPagina != null) {
    const alvoParado = primeiraPaginaDeteccaoMs + ctx.esperaParadoMs;
    await esperarAte(() => Date.now() >= alvoParado || saiu, ctx.esperaParadoMs + 20000);
    rodada.memoriaParado = await checkpointMemoria(filho.pid ?? -1, baselineWebKit).catch(() => null);
  }
  const clienteRolagem = cliente;
  if (ctx.rolar && tPagina != null && clienteRolagem) {
    try {
      const rolagem = await rolarPdfViaCdp(clienteRolagem, () => lerMarcasRenderer(clienteRolagem));
      registrarEvento('rolagem_fim', rolagem.epochFimMs);
      rodada.duracaoRolagemMs = rolagem.epochFimMs - tPagina;
      const amostras = await coletor.parar();
      const delta = deltaCpuNaJanela(amostras, tPagina, rolagem.epochFimMs);
      rodada.cpuRolagem = {...delta, pctMedia: delta.janelaS > 0 ? (delta.cpuS / delta.janelaS) * 100 : 0};
      coletor.iniciar();
      if (!rolagem.okFim) erros.push('rolagem-nao-chegou-ao-fim');
      await dormir(2000);
      rodada.memoriaPosRolagem = await checkpointMemoria(filho.pid ?? -1, baselineWebKit).catch(() => null);
    } catch (erro) {
      erros.push(`rolagem: ${erro instanceof Error ? erro.message : String(erro)}`);
    }
  } else if (ctx.rolar && tPagina != null) {
    erros.push('rolagem-sem-cdp');
  }
  cliente?.fechar();
  rodada.amostras = await coletor.parar();
  rodada.processosRestantes = await encerrarArvore(filho.pid ?? -1, coletor.conhecidos()).catch(() => []);
  rodada.stderrTrecho = stderr;
  rodada.cargaFim = [...os.loadavg()];
  fs.rmSync(runtime.raiz, {recursive: true, force: true});
  const errosUnicos = [...new Set(erros)];
  rodada.erro = errosUnicos.length ? errosUnicos.join(';') : null;
  rodada.valida = !rodada.erro && rodada.memoriaParado != null && (!ctx.rolar || rodada.memoriaPosRolagem != null);
  return rodada;
}
