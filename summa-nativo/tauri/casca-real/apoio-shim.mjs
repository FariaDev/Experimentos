// @ts-check
/* Apoio do shim da casca, embutido por `scripts/gerar-shim-casca.mjs`:
   a ponte do contrato de medição (B.2), a reescrita dos caminhos do pdf.js
   (B.2) e os métodos `desk.*` do tutor fake (B.3), fora do `shim-boot.mjs`
   para ele caber no teto de linhas. Funções de fiação: quem chama entra
   por parâmetro. */
import {providerView} from './src/opencode-providers-state.mjs';
import {DESCRITOR_TUTOR, SESSAO_TUTOR} from './tutor-fake.mjs';

/**
 * Ponte do contrato de medição: as marcas `summa:*` do renderer real
 * (`startup-marks.mjs`) viram `primeira_pintura` / `primeira_pagina_pdf`
 * via `emitir_evento` quando `SUMMA_NATIVO_MEDIR=1`. O observador acumula
 * sempre; só emite depois de `ligar()`.
 * @param {(comando: string, args?: Record<string, unknown>) => Promise<any>} invoke o IPC do Tauri
 * @returns {{ligar: () => void, despachar: () => void}} a ponte já observando
 */
export function criarPonteDeMedicao(invoke) {
  /** @type {{nome: string, epochMs: number}[]} */
  const marcasObservadas = [];
  /** @type {Set<string>} */
  const eventosEmitidos = new Set();
  /** @type {Record<string, string>} marca do renderer -> evento do contrato */
  const MARCA_PARA_EVENTO = {
    'summa:first-paint': 'primeira_pintura',
    'summa:pdf-page-rendered': 'primeira_pagina_pdf',
  };
  let ligado = false;

  function despachar() {
    if (!ligado) return;
    for (const marca of marcasObservadas) {
      const evento = MARCA_PARA_EVENTO[marca.nome];
      if (!evento || eventosEmitidos.has(evento)) continue;
      eventosEmitidos.add(evento);
      void invoke('emitir_evento', {evento, epochMs: marca.epochMs}).catch(() => {});
    }
  }

  try {
    if (typeof PerformanceObserver !== 'undefined' && typeof performance !== 'undefined') {
      const observador = new PerformanceObserver((lista) => {
        for (const entrada of lista.getEntries()) {
          marcasObservadas.push({nome: entrada.name, epochMs: Math.round(performance.timeOrigin + entrada.startTime)});
        }
        despachar();
      });
      observador.observe({type: 'mark', buffered: true});
    }
  } catch {
    /* sem timeline (Node antigo): a medição fica sem eventos, o leitor segue */
  }

  return {
    ligar() { ligado = true; despachar(); },
    despachar,
  };
}

/**
 * Caminhos do pdf.js na casca (B.2): o loader real aponta worker e pastas de
 * dados para `node_modules/pdfjs-dist/...` (`pdfjs-loader.mjs`), mas o Tauri
 * recusa a pasta `node_modules/` no `frontendDist` (erro de build medido).
 * O build entrega o worker em `pdfjs-worker/` e os dados em `pdfjs-dist/`
 * (`scripts/copiar-pdfjs.mjs`); aqui só se reescrevem essas URLs, com log,
 * sem tocar o renderer copiado.
 * @param {(nome: string, detalhe: unknown) => void} registrarReal o log REAL do shim
 */
export function instalarReescritaPdfjs(registrarReal) {
  const SEGMENTO_NODE_MODULES = '/node_modules/pdfjs-dist/';
  /** @param {string} url @returns {string} */
  function reescreverCaminhoPdfjs(url) {
    return url.includes(SEGMENTO_NODE_MODULES) ? url.replace(SEGMENTO_NODE_MODULES, '/pdfjs-dist/') : url;
  }
  if (typeof Worker !== 'undefined') {
    const WorkerOriginal = Worker;
    window.Worker = class WorkerDaCasca extends WorkerOriginal {
      /** @param {string | URL} url @param {WorkerOptions} [opcoes] */
      constructor(url, opcoes) {
        const alvo = String(url);
        const ehWorkerPdfjs = alvo.includes('node_modules/pdfjs-dist/build/pdf.worker.mjs');
        if (ehWorkerPdfjs) registrarReal('pdfjsWorker', 'worker para pdfjs-worker/pdf.worker.mjs (Tauri recusa node_modules no frontendDist)');
        super(ehWorkerPdfjs ? 'pdfjs-worker/pdf.worker.mjs' : url, opcoes);
      }
    };
  }
  if (typeof fetch === 'function') {
    const fetchOriginal = fetch;
    window.fetch = (/** @type {RequestInfo | URL} */ entrada, /** @type {RequestInit} [opcoes] */ opcoes) => {
      if (typeof entrada === 'string') {
        const reescrita = reescreverCaminhoPdfjs(entrada);
        if (reescrita !== entrada) registrarReal('pdfjsDados', entrada);
        return fetchOriginal(reescrita, opcoes);
      }
      if (typeof Request !== 'undefined' && entrada instanceof Request) {
        const reescrita = reescreverCaminhoPdfjs(entrada.url);
        if (reescrita !== entrada.url) registrarReal('pdfjsDados', entrada.url);
        return fetchOriginal(new Request(reescrita, entrada), opcoes);
      }
      return fetchOriginal(entrada, opcoes);
    };
  }
}

/**
 * Métodos `desk.*` do tutor fake (B.3) para espalhar no objeto do shim:
 * cada um só é real com o fake ligado; desligado, devolve o stub nomeado
 * do caminho B.1/B.2. O estado e o transporte moram no shim (dependências
 * por parâmetro); aqui ficam só os contratos com o renderer.
 * @param {{tutorLigado: () => boolean, registrarReal: (n: string, d: unknown) => void,
 *   registrarChamada: (n: string, d: unknown) => void, stubNomeado: (n: string) => any,
 *   garantirTutor: () => Promise<void>, tutorHttp: (m: string, r: string, c?: unknown) => Promise<any>,
 *   lerCatalogoTutor: () => Promise<Array<Record<string, any>>>,
 *   selecaoCorrenteTutor: (m: Array<Record<string, any>>) => Promise<any>,
 *   niveisTutor: (m: Array<Record<string, any>>) => string[],
 *   estadoTutor: (m: Array<Record<string, any>>) => Record<string, unknown>,
 *   usoTutor: () => Promise<any>, metaTutor: (m: Array<Record<string, any>>) => Record<string, unknown>,
 *   sessaoDoTutor: () => Record<string, unknown>, tradutorTutor: any,
 *   tutorBinario: () => string, dirCasca: () => string}} deps a fiação do shim
 * @returns {Record<string, any>} métodos para o `deskReal`
 */
export function criarMetodosTutor(deps) {
  const {tutorLigado, registrarReal, registrarChamada, stubNomeado, garantirTutor, tutorHttp,
    lerCatalogoTutor, selecaoCorrenteTutor, niveisTutor, estadoTutor, usoTutor, metaTutor,
    sessaoDoTutor, tradutorTutor} = deps;
  return {
    connect: async () => {
      if (!tutorLigado()) return stubNomeado('connect')();
      registrarReal('connect', 'fake local B.3 (sessão/modelos/medidor pelo HTTP do fake)');
      await garantirTutor();
      registrarReal('onEvent', 'ouvintes do turno sobre o SSE do fake');
      const sessao = await tutorHttp('POST', '/api/session', {
        id: SESSAO_TUTOR, location: {directory: deps.dirCasca()},
      });
      if (sessao.status !== 200) throw Error(`A sessão do tutor foi recusada (HTTP ${sessao.status}).`);
      const modelos = await lerCatalogoTutor();
      await selecaoCorrenteTutor(modelos);
      return {
        state: estadoTutor(modelos), models: modelos, levels: niveisTutor(modelos),
        session: DESCRITOR_TUTOR, sessions: [sessaoDoTutor()],
        messages: [], cards: [], captureAvailable: false,
        contextUsage: await usoTutor(), ...metaTutor(modelos),
      };
    },
    connectCancel: async () => {
      if (!tutorLigado()) return stubNomeado('connectCancel')();
      registrarReal('connectCancel', 'sem subida em voo para cancelar no fake B.3');
      return true;
    },
    prompt: async (/** @type {any} */ payload) => {
      if (!tutorLigado()) return stubNomeado('prompt')(payload);
      const texto = typeof payload?.text === 'string' ? payload.text : '';
      registrarReal('prompt', texto.slice(0, 80));
      if (Array.isArray(payload?.images) && payload.images.length) {
        registrarChamada('prompt.imagens', 'stub B.3: imagens não encaminhadas ao fake');
      }
      if (Array.isArray(payload?.refs) && payload.refs.length) {
        registrarChamada('prompt.refs', 'stub B.3: contexto de PDF não montado no envio');
      }
      if (Array.isArray(payload?.pdfs) && payload.pdfs.length) {
        registrarChamada('prompt.pdfs', 'stub B.3: PDFs anexados não encaminhados');
      }
      await garantirTutor();
      tradutorTutor.aguardarAceite();
      /** @type {Record<string, unknown>} */
      const corpo = {
        id: typeof payload?.attemptId === 'string' && payload.attemptId
          ? payload.attemptId
          : (globalThis.crypto?.randomUUID?.() || `msg-${Date.now()}`),
        text: texto, resume: true,
        ...(payload?.steer === true ? {delivery: 'steer'} : {}),
      };
      const resposta = await tutorHttp('POST', `/api/session/${SESSAO_TUTOR}/prompt`, corpo);
      const item = resposta.payload?.data ?? resposta.payload;
      const aceito = resposta.status === 200 && item && (item.type === 'user' || item.role === 'user');
      if (!aceito) {
        tradutorTutor.recusar();
        return {sent: false, retryable: true, error: `O tutor recusou a mensagem (HTTP ${resposta.status}).`};
      }
      tradutorTutor.abrirTurno(String(item.id || corpo.id));
      return {streaming: true};
    },
    health: async () => {
      if (!tutorLigado()) return stubNomeado('health')();
      const ocupado = tradutorTutor.ocupado();
      registrarReal('health', `isStreaming=${ocupado}`);
      return {
        ok: true, isRunning: ocupado, isStreaming: ocupado, isCompacting: false,
        pendingMessageCount: 0, contextUsage: ocupado ? null : await usoTutor(),
        ...metaTutor(await lerCatalogoTutor().catch(() => [])),
      };
    },
    opencodeStatus: async () => {
      if (!tutorLigado()) return stubNomeado('opencodeStatus')();
      registrarReal('opencodeStatus', 'sem chave guardada no isolamento B.3');
      const modelos = await lerCatalogoTutor().catch(() => []);
      const atual = await selecaoCorrenteTutor(modelos).catch(() => null);
      return {
        saved: false, masked: '',
        authFile: {exists: false, display: '~/.local/share/opencode/auth.json'},
        model: atual?.id || '', paidConfirmed: false, consoleUrl: 'https://opencode.ai/auth',
      };
    },
    opencodeProviders: async () => {
      if (!tutorLigado()) return stubNomeado('opencodeProviders')();
      registrarReal('opencodeProviders', 'GET /api/integration do fake');
      const binario = deps.tutorBinario();
      try {
        const resposta = await tutorHttp('GET', '/api/integration');
        if (resposta.status !== 200) throw Error(`HTTP ${resposta.status}`);
        return {state: 'ready', ...providerView(resposta.payload), binary: binario, platform: 'darwin'};
      } catch {
        return {state: 'unreachable', providers: [], others: [], binary: binario, platform: 'darwin'};
      }
    },
    tutorWarm: async () => {
      if (!tutorLigado()) return stubNomeado('tutorWarm')();
      registrarReal('tutorWarm', 'aquecimento de PDF fora do recorte B.3');
      return {warmed: true};
    },
    abort: async (/** @type {any} */ _attemptId) => {
      if (!tutorLigado()) return stubNomeado('abort')();
      registrarReal('abort', 'POST interrupt do fake');
      await garantirTutor().catch(() => {});
      await tutorHttp('POST', `/api/session/${SESSAO_TUTOR}/interrupt`, {}).catch(() => null);
      return undefined;
    },
    commands: async () => {
      if (!tutorLigado()) return stubNomeado('commands')();
      registrarReal('commands', 'GET /api/command do fake');
      try {
        const resposta = await tutorHttp('GET', '/api/command');
        const lista = Array.isArray(resposta.payload?.data) ? resposta.payload.data : [];
        return lista.slice(0, 100).map((c) => ({
          name: String(c?.name || '').slice(0, 60),
          description: String(c?.description || '').slice(0, 200),
          argumentHint: String(c?.argumentHint || c?.argument_hint || '').slice(0, 60),
        })).filter((c) => c.name);
      } catch {
        return [];
      }
    },
    compact: async (/** @type {any} */ _instrucoes) => {
      if (!tutorLigado()) return stubNomeado('compact')();
      registrarReal('compact', 'POST compact do fake (resumo SSE fora do subconjunto)');
      await garantirTutor();
      await tutorHttp('POST', `/api/session/${SESSAO_TUTOR}/compact`, {
        id: globalThis.crypto?.randomUUID?.() || `msg-c-${Date.now()}`,
      });
      return {summary: '', tokensBefore: 0};
    },
    respond: async (/** @type {any} */ pedido) => {
      if (!tutorLigado()) return stubNomeado('respond')(pedido);
      registrarChamada('respond', 'stub B.3: diálogos do tutor não abertos');
      return undefined;
    },
    retryLastTurn: async () => {
      if (!tutorLigado()) return stubNomeado('retryLastTurn')();
      registrarChamada('retryLastTurn', 'stub B.3: revert fora do recorte');
      return {refused: true, code: 'B3_SEM_REVERT'};
    },
  };
}

/**
 * Transporte SSE do tutor fake (B.3): sobe o servidor falso pelo Rust,
 * escuta os quadros via eventos do Tauri (internals) e abre o fluxo. Sem
 * internals de eventos (teste Node), segue sem escutar — o tradutor é
 * exercitado direto nos testes.
 * @param {{invoke: (c: string, a?: Record<string, unknown>) => Promise<any>,
 *   tradutorTutor: any, registrarChamada: (n: string, d: unknown) => void}} deps a fiação
 * @returns {{garantirTutor: () => Promise<void>}} o transporte já montado
 */
export function criarTransporteTutor({invoke, tradutorTutor, registrarChamada}) {
  let escutando = false;

  /** Escuta os dois canais de evento uma única vez. */
  function escutarEventosSse() {
    if (escutando) return;
    escutando = true;
    const internos = /** @type {any} */ (globalThis).__TAURI_INTERNALS__;
    if (typeof internos?.transformCallback !== 'function') {
      registrarChamada('eventosSse', 'stub: sem transformCallback dos internals nesta sessão');
      return;
    }
    /** @param {string} canal @param {(quadro: any) => void} tratar */
    const escutar = (canal, tratar) => {
      const handler = internos.transformCallback((/** @type {any} */ resposta) => {
        tratar(resposta?.payload ?? resposta);
      });
      void invoke('plugin:event|listen', {event: canal, target: {kind: 'Any'}, handler})
        .catch((erro) => registrarChamada('eventosSse', `falha ao escutar ${canal}: ${erro}`));
    };
    escutar('casca-tutor-sse', (quadro) => {
      if (quadro && typeof quadro.type === 'string') {
        tradutorTutor.receberSse(quadro.type, quadro.data && typeof quadro.data === 'object' ? quadro.data : {});
      }
    });
    escutar('casca-tutor-sse-fim', () => tradutorTutor.fecharSse());
  }

  return {
    /** Sobe o fake (idempotente no Rust), escuta o SSE e abre o fluxo. */
    async garantirTutor() {
      await invoke('casca_tutor_subir');
      escutarEventosSse();
      await invoke('casca_tutor_sse_abrir');
    },
  };
}
