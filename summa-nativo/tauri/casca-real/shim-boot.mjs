// @ts-check
/* Shim mínimo de boot (Etapa B.1): cobre só o subconjunto crítico que o
   caminho main.cjs -> renderer-entry.cjs -> index.html -> renderer.mjs ->
   src/main.mjs exercita até a primeira pintura da casca. O resto vira stub
   nomeado e logado (nunca silêncio): toda chamada não implementada entra em
   window.__deskChamadasBoot e no stderr via registrar_log. Config isolada em
   ~/Library/Caches/summa-nativo/casca-b1 (comandos casca_* no Rust). */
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

/** @param {Record<string, unknown> | null} estadoSalvo */
function dadosIniciais(estadoSalvo) {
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
  return {
    library: [], state: estadoSalvo ?? estadoSintetico(),
    course: curso.name, courseId: curso.id, courses: [curso],
    workspace: {kind: 'course', id: curso.id},
    pdfDraft: null, pdfModel: null, session: '', sessions: [],
    engine: 'opencode', capabilities: null, conversationStatus: null,
    detectedOpenCode: '', detectedOpenCodeOldVersion: '', visibleEngines: null,
    messages: [], cards: [], pending: null, resume: null, bookmarks: [], review: [],
    config, preferred: [null, null], needsSetup: false,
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
  init: async () => {
    registrarChamada('init', 'real: dados iniciais sintéticos');
    try {
      const lido = /** @type {{estadoJson: string | null, dir: string}} */ (await invoke('casca_config'));
      if (lido.estadoJson) {
        const salvo = JSON.parse(lido.estadoJson);
        if (salvo && typeof salvo === 'object') estadoEmMemoria = {...estadoSintetico(), ...salvo};
        /* O tema da URL (captura claro/escuro) vence o estado salvo. */
        if (temaParam === 'claro' || temaParam === 'escuro') estadoEmMemoria.theme = temaEstado;
      }
      const dados = dadosIniciais(estadoEmMemoria);
      dados.config.vaultPath = lido.dir;
      (/** @type {any} */ (dados.courses[0])).path = lido.dir;
      dados.course = 'Estudo (B.1)';
      return dados;
    } catch (erro) {
      registrarChamada('init', `falha casca_config: ${erro}`);
      return dadosIniciais(estadoEmMemoria);
    }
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
