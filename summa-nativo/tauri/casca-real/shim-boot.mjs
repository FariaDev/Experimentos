// @ts-check
/* Shim mínimo de boot (Etapa B.1) + leitor real (Etapa B.2): cobre o boot
   da casca e o subconjunto desk.* que o leitor de PDF exercita no caminho
   feliz (readPDF, openPDF, pdfPageLabelsGet/Save, courseLibrary) sobre o
   renderer real 1.5.3 copiado. O resto vira stub nomeado e logado (nunca
   silêncio): toda chamada entra em window.__deskChamadasBoot e no stderr
   via registrar_log (prefixo REAL ou STUB). Config isolada em
   ~/Library/Caches/summa-nativo/casca-b1 (comandos casca_* no Rust); o PDF
   de partida vem de SUMMA_NATIVO_CASCA_PDF ou --pdf na config do Rust. */
import {invoke} from '@tauri-apps/api/core';

const parametros = new URLSearchParams(location.search);
const idioma = parametros.get('lang') === 'en' ? 'en' : 'pt-BR';
const temaParam = parametros.get('tema');
const temaEstado = temaParam === 'escuro' ? 'dark' : temaParam === 'claro' ? 'light' : 'auto';

/** @type {string[]} */
const chamadas = [];
/** @type {Record<string, ((dado: any) => void)[]>} */
const ouvintes = {};

/** @param {string} nome @param {unknown} detalhe */
function registrarChamada(nome, detalhe) {
  const linha = `STUB desk.${nome} ${detalhe === undefined ? '' : JSON.stringify(detalhe)?.slice(0, 120) ?? ''}`;
  if (!chamadas.includes(linha)) chamadas.push(linha);
  console.info(`[casca-b1] ${linha}`);
  void invoke('registrar_log', {mensagem: `SUMMA_CASCA ${linha}`}).catch(() => {});
}

/** Chamada real do B.2: mesmo destino do stub, prefixo REAL para o log separar. @param {string} nome @param {unknown} detalhe */
function registrarReal(nome, detalhe) {
  const linha = `REAL desk.${nome} ${detalhe === undefined ? '' : JSON.stringify(detalhe)?.slice(0, 160) ?? ''}`;
  if (!chamadas.includes(linha)) chamadas.push(linha);
  console.info(`[casca-b2] ${linha}`);
  void invoke('registrar_log', {mensagem: `SUMMA_CASCA ${linha}`}).catch(() => {});
}

/** @param {string} caminho @returns {string} */
function nomeDoPdf(caminho) {
  return caminho.split(/[/\\]/).at(-1) || caminho;
}

/* Config da casca lida uma vez (B.2): pasta isolada, estado salvo, PDF de
   partida e o `medir` do contrato. `init`/`getConfig` e as chamadas do
   leitor leem deste cache; sem config (teste Node), trate como vazia. */
/** @type {{dir: string, estadoJson: string | null, pdf: string | null, medir: boolean} | null} */
let configCasca = null;
/** @type {Promise<any> | null} */
let promessaConfigCasca = null;

/** @returns {Promise<any>} config da casca (uma leitura só por sessão) */
function lerConfigCasca() {
  promessaConfigCasca ??= invoke('casca_config')
    .then((lido) => {
      configCasca = lido;
      if (lido?.medir) {
        deskReal.tempoEnabled = true;
        despacharMedicao();
      }
      return lido;
    })
    .catch(() => {
      configCasca = {dir: '', estadoJson: null, pdf: null, medir: false};
      return configCasca;
    });
  return promessaConfigCasca;
}

/* Ponte do contrato de medição (B.2): as marcas `summa:*` do renderer real
   (startup-marks.mjs) viram eventos `primeira_pintura` /
   `primeira_pagina_pdf` via emitir_evento quando SUMMA_NATIVO_MEDIR=1.
   O observador roda sempre e acumula; só emite com o contrato ligado. */
/** @type {{nome: string, epochMs: number}[]} */
const marcasObservadas = [];
/** @type {Set<string>} */
const eventosMedicaoEmitidos = new Set();
/** @type {Record<string, string>} marca do renderer -> evento do contrato */
const MARCA_PARA_EVENTO = {
  'summa:first-paint': 'primeira_pintura',
  'summa:pdf-page-rendered': 'primeira_pagina_pdf',
};

function despacharMedicao() {
  if (!configCasca?.medir) return;
  for (const marca of marcasObservadas) {
    const evento = MARCA_PARA_EVENTO[marca.nome];
    if (!evento || eventosMedicaoEmitidos.has(evento)) continue;
    eventosMedicaoEmitidos.add(evento);
    void invoke('emitir_evento', {evento, epochMs: marca.epochMs}).catch(() => {});
  }
}

try {
  if (typeof PerformanceObserver !== 'undefined' && typeof performance !== 'undefined') {
    const observador = new PerformanceObserver((lista) => {
      for (const entrada of lista.getEntries()) {
        marcasObservadas.push({nome: entrada.name, epochMs: Math.round(performance.timeOrigin + entrada.startTime)});
      }
      despacharMedicao();
    });
    observador.observe({type: 'mark', buffered: true});
  }
} catch {
  /* sem timeline (Node antigo): a medição fica sem eventos, o leitor segue */
}

/** @param {string} canal */
function registrarOuvinte(canal) {
  return (/** @type {(dado: any) => void} */ fn) => {
    registrarChamada(canal, 'ouvindo (nunca dispara no B.1)');
    if (typeof fn === 'function') (ouvintes[canal] ??= []).push(fn);
    return () => {};
  };
}

/** @param {string} nome @returns {any} */
function stubNomeado(nome) {
  return (...args) => {
    registrarChamada(nome, args[0]);
    /* Resposta vazia resolvida: o boot tolera (settings({}) etc.); quem
       precisava de valor real fica com o stub logado como prova. */
    return Promise.resolve(undefined);
  };
}

/** @returns {Record<string, unknown>} estado inicial da matéria sintética */
function estadoSintetico() {
  return {
    pdfs: [], session: '', study: {}, draft: '', theme: temaEstado, accent: 'graphite',
    chatWidth: 390, calcHeight: 220, referenceVisible: true, pdfSplit: 50,
    passivityNotice: true, webSearch: false, composerPins: [], composerAlong: true,
    pdfRotations: {}, materialFolders: {}, conferirApp: null, conferirGlobal: false,
    uiLanguage: '', tutorLanguage: 'follow', modelRecents: {}, modelFavorites: {},
    modelDefault: {}, modelLast: {}, sidechatDetached: false, sidechatAlwaysOnTop: true,
    miniAlwaysOnTop: true, inkReading: false, opencodeModel: '', opencodePaidOk: false,
    pdfModels: {}, quadro: null, free: {}, viewLayout: null, layoutPresets: null,
    ggbBase64: '', a11y: null, readingSize: 'normal', readingWidth: 'normal', codeSize: 'normal',
    pdfDark: 'invert', studyPlan: null, releaseNotesSeen: '1.5.3', bookmarksVisible: true,
  };
}

/**
 * Formato do `initialData()` da Summa (course-state-host.cjs) com o curso
 * sintético. B.2: com PDF de partida, `library`/`preferred` apontam para ele
 * (o `loadCourse` do renderer abre o painel 0 por `preferred[0]`), e o
 * `state.pdfs[0]` é semeado quando o salvo não tem material — página 1,
 * como uma matéria recém-aberta na 1.5.3.
 * @param {Record<string, unknown> | null} estadoSalvo
 * @param {string | null} pdfPartida
 */
function dadosIniciais(estadoSalvo, pdfPartida = null) {
  const curso = {kind: 'course', id: 'curso-b1', name: 'Estudo (B.1)', path: '', color: '#graphite'};
  const config = {
    vaultPath: '', courses: [curso],
    desk: {
      title: 'Summa', calculator: true, conferir: true, refsToggle: true,
      endDay: true, studyContext: true,
      panels: [{label: 'Enunciado'}, {label: 'Formulário & apoio', toggle: 'Formulário'}],
    },
    platform: 'darwin',
  };
  const estado = estadoSalvo ?? estadoSintetico();
  const pdfsSalvos = /** @type {any[]} */ (Array.isArray(estado.pdfs) ? estado.pdfs : []);
  if (pdfPartida && !pdfsSalvos[0]?.path) {
    estado.pdfs = [
      {path: pdfPartida, page: 1, zoom: 1, rotation: 0, scrollX: 0, scrollY: 0, invert: false, minimized: false},
      ...pdfsSalvos.slice(1),
    ];
  }
  return {
    library: pdfPartida ? [{name: nomeDoPdf(pdfPartida), path: pdfPartida, folder: ''}] : [],
    state: estado,
    course: curso.name, courseId: curso.id, courses: [curso],
    workspace: {kind: 'course', id: curso.id},
    pdfDraft: null, pdfModel: null, session: '', sessions: [],
    engine: 'opencode', capabilities: null, conversationStatus: null,
    detectedOpenCode: '', detectedOpenCodeOldVersion: '', visibleEngines: null,
    messages: [], cards: [], pending: null, resume: null, bookmarks: [], review: [],
    config, preferred: pdfPartida ? [pdfPartida, null] : [null, null], needsSetup: false,
    captureAvailable: false, windowCaptureAvailable: false, ambitusLinked: false,
    platform: 'darwin', language: {ui: idioma, tutor: idioma, chosen: false},
    deskVersion: '1.5.3 (casca B.1)', releaseVersion: '1.5.3', usesSystemNode: true,
  };
}

/** @type {Record<string, unknown>} */
let estadoEmMemoria = estadoSintetico();

/** @type {any} */
const deskReal = {
  initialLanguage: idioma,
  tempoEnabled: false,
  init: async () => {
    registrarChamada('init', 'real: dados iniciais sintéticos');
    try {
      const lido = await lerConfigCasca();
      if (lido.estadoJson) {
        const salvo = JSON.parse(lido.estadoJson);
        if (salvo && typeof salvo === 'object') estadoEmMemoria = {...estadoSintetico(), ...salvo};
        /* O tema da URL (captura claro/escuro) vence o estado salvo. */
        if (temaParam === 'claro' || temaParam === 'escuro') estadoEmMemoria.theme = temaEstado;
      }
      const dados = dadosIniciais(estadoEmMemoria, lido.pdf ?? null);
      dados.config.vaultPath = lido.dir;
      (/** @type {any} */ (dados.courses[0])).path = lido.dir;
      dados.course = 'Estudo (B.1)';
      return dados;
    } catch (erro) {
      registrarChamada('init', `falha casca_config: ${erro}`);
      return dadosIniciais(estadoEmMemoria);
    }
  },
  /* Leitor real (B.2): bytes do PDF via ler_pdf (base64 do Rust) decodificados
     aqui — o pdf.js recebe Uint8Array, o mesmo tipo que o IPC da Summa entrega. */
  readPDF: async (/** @type {string} */ caminho) => {
    registrarReal('readPDF', caminho);
    const base64 = /** @type {string} */ (await invoke('ler_pdf', {caminho}));
    const binario = atob(base64);
    const bytes = new Uint8Array(binario.length);
    for (let i = 0; i < binario.length; i++) bytes[i] = binario.charCodeAt(i);
    return bytes;
  },
  /* Sem diálogo nativo no porte: devolve o sintético configurado (ou null,
     que o renderer lê como cancelado). O log nomeia a diferença. */
  openPDF: async () => {
    registrarReal('openPDF', 'sem diálogo nativo no porte B.2: sintético configurado ou null');
    try {
      return await invoke('casca_abrir_pdf');
    } catch (erro) {
      registrarChamada('openPDF', `falha casca_abrir_pdf: ${erro}`);
      return null;
    }
  },
  pdfPageLabelsGet: async (/** @type {string} */ caminho) => {
    registrarReal('pdfPageLabelsGet', caminho);
    return await invoke('casca_rotulos_get', {caminho});
  },
  pdfPageLabelsSave: async (/** @type {{path: string, offset: number | null}} */ pedido) => {
    registrarReal('pdfPageLabelsSave', pedido);
    return await invoke('casca_rotulos_save', {caminho: pedido.path, offset: pedido.offset ?? null});
  },
  courseLibrary: async () => {
    const pdf = configCasca?.pdf ?? null;
    registrarReal('courseLibrary', pdf ?? 'sem pdf configurado');
    return {
      courseId: 'curso-b1',
      library: pdf ? [{name: nomeDoPdf(pdf), path: pdf, folder: ''}] : [],
      preferred: pdf ? [pdf, null] : [null, null],
    };
  },
  revealCourseFolder: async () => {
    registrarChamada('revealCourseFolder', 'stub: gerenciador de arquivos fora do B.2');
    return {ok: true};
  },
  getConfig: async () => {
    const dados = await deskReal.init();
    return {
      config: dados.config, visibleCourses: dados.courses, captureAvailable: false,
      windowCaptureAvailable: false, ambitusLinked: false, platform: 'darwin',
      needsSetup: false, deskVersion: dados.deskVersion, usesSystemNode: true,
      engine: 'opencode', detectedOpenCode: '', session: '', sessions: [],
    };
  },
  settings: async () => ({}),
  save: async (/** @type {any} */ estado) => {
    estadoEmMemoria = {...estadoEmMemoria, ...estado};
    void invoke('casca_gravar_estado', {estadoJson: JSON.stringify(estadoEmMemoria)}).catch(() => {});
    return undefined;
  },
  saveConfig: async () => dadosIniciais(estadoEmMemoria),
  switchCourse: async () => dadosIniciais(estadoEmMemoria),
  languageGet: async () => ({ui: idioma, tutor: idioma, chosen: false}),
  languageSet: async (/** @type {any} */ pedido) => ({ui: pedido?.ui ?? idioma, tutor: idioma}),
  languageRelink: async () => ({relinked: false}),
  layoutPresetsGet: async () => ({presets: []}),
  layoutPresetsSave: async () => ({presets: []}),
  firstRunDefaults: async () => stubPrimeiraAbertura(),
  testMode: async () => false,
  logError: async (/** @type {any} */ linha) => {
    void invoke('registrar_log', {mensagem: `SUMMA_CASCA_ERRO ${String(linha).slice(0, 300)}`}).catch(() => {});
  },
  notify: async () => stubNomeado('notify')(),
  ambitusInkStatus: async () => ({enabled: false}),
  ambitusInkSet: async () => ({enabled: false}),
  tutorContract: async () => [],
  components: async () => ({}),
  updateStatus: async () => stubNomeado('updateStatus')(),
};

/** @returns {any} */
function stubPrimeiraAbertura() {
  registrarChamada('firstRunDefaults', 'stub: setup de primeira abertura fora do B.1');
  return {name: '', folder: '', tools: {}};
}

/* Ouvintes on*: registrar e nunca disparar (o host Tauri do B.1 não tem
   produtor de eventos de menu/tutor/GeoGebra). Cada um fica logado. */
for (const canal of [
  'onAmbitusPage', 'onAmbitusPageThumb', 'onCaptureAvailability', 'onGgbOpen',
  'onGgbBoard', 'onGgbReady', 'onGgbLoading', 'onMenuCheck', 'onMenuGeogebra',
  'onMenuStop', 'onMenuChatToggle', 'onMenuHelp', 'onMenuPalette', 'onMenuSettings',
  'onMenuAbout', 'onUpdateAvailable', 'onUpdateProgress', 'onOpenCodeInstallProgress',
  'onPhoneEvent', 'onTutorMaterial', 'onCard', 'onActivity', 'onSidechatEvent',
  'onLinkConfirm', 'onLivrosProgresso', 'onLivrosTutor', 'onEvent',
]) {
  deskReal[canal] = registrarOuvinte(canal);
}

/* Qualquer outra propriedade vira stub nomeado — inclusive chamadas feitas
   durante a avaliação dos módulos importados, antes do primeiro await. */
const deskComStub = new Proxy(deskReal, {
  get(alvo, propriedade) {
    if (typeof propriedade === 'symbol') return undefined;
    if (propriedade in alvo) return alvo[propriedade];
    return stubNomeado(String(propriedade));
  },
});

registrarChamada('endereco', `${location.href} tema=${temaParam} temaEstado=${temaEstado}`);
window.desk = deskComStub;
window.__deskChamadasBoot = chamadas;
window.__deskOuvintesBoot = ouvintes;
console.info('[casca-b1] shim window.desk instalado (mínimo de boot)');

/* Caminhos do pdf.js na casca (B.2): o loader real aponta worker e pastas
   de dados para node_modules/pdfjs-dist/... (pdfjs-loader.mjs), mas o
   Tauri recusa a pasta node_modules/ no frontendDist (erro de build
   medido). O build entrega o worker em pdfjs-worker/ e os dados em
   pdfjs-dist/ (scripts/copiar-pdfjs.mjs); o shim reescreve só essas URLs,
   com log, sem tocar o renderer copiado. */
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
