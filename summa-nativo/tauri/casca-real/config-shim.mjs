// @ts-check
/* Configurações, idioma, matéria e primeira abertura (B.6): o lugar dos
   hosts fiéis `desk/config.cjs` (get/save config), `desk/language-host.cjs`
   (idiomas), `desk/desk-state-host.cjs` (preferências finas),
   `desk/layout-presets.cjs` (presets pessoais), `desk/bookmarks.cjs`
   (favoritos), `desk/first-run.cjs` (primeira abertura) e
   `desk/executable-host.cjs` (escolher executável) na casca Tauri. O disco
   é o Rust isolado (`config.rs`/`janela.rs`): `config.json`,
   `bookmarks.json` e o `estado.json` da pasta `SUMMA_NATIVO_CASCA_DIR` —
   a config real do usuário nunca é tocada. Sem config gravada e sem a
   costura virgem, o comportamento das provas B.1–B.5 (curso sintético)
   segue intacto pelo caminho legado injetado. */

/**
 * @typedef {{
 *   invoke: (comando: string, args?: Record<string, unknown>) => Promise<unknown>,
 *   registrarReal: (metodo: string, detalhe?: unknown) => void,
 *   registrarChamada: (metodo: string, detalhe?: unknown) => void,
 *   lerConfigCasca: () => Promise<any>,
 *   lerEstado: () => Record<string, any>,
 *   aplicarEstado: (patch: Record<string, unknown>) => Promise<Record<string, any>>,
 *   idiomaAtual: () => string,
 *   definirIdioma: (novo: string) => void,
 *   idiomaSistema?: () => string,
 *   aoTrocarIdioma?: (resolvido: {ui: string, tutor: string}) => void,
 *   aoSalvarConfig?: (config: any, mudouOpenCode: boolean) => void | Promise<void>,
 *   tutorLigado: () => boolean,
 *   relinkTutor: () => Promise<{relinked: boolean, busy?: boolean}>,
 *   dadosLegados: (estado: Record<string, any>) => Promise<any>,
 *   comMetaTutor: (dados: any) => Promise<any>,
 *   fatosTutor: () => {ligado: boolean, binario: string, versaoAntiga?: string},
 *   capturarAtiva: () => boolean,
 *   ambitusLigado?: () => boolean,
 *   plataforma?: () => string,
 *   dirCasca: () => string,
 *   restaurarEstudoXopp?: (estudo: any) => Promise<any>,
 *   aoEscolherXopp?: (caminho: string) => Promise<unknown>,
 *   lerResume?: (dados: any) => Promise<any>,
 * }} DepsConfig
 */

/* R5 (menu i18n + idioma virgem): espelho puro do núcleo fiel
   `core/language.bend` (desk/src/generated/language.core.js): o salvo só
   vale como "pt-BR"/"en" exatos; sem salvo, o locale do sistema decide —
   português (pt/PT/Pt/pT) vira pt-BR, qualquer outro locale (inclusive o
   vazio) vira en. A ordem é salvo > sistema, como no `resolveUi` fiel. */

/**
 * Resolve a plataforma no formato `process.platform` do Electron/Node
 * (`darwin`, `win32`, `linux`), priorizando `casca_config().platform` do Rust
 * com fallback para `navigator.platform` quando ausente.
 * @param {unknown} doRust
 * @param {unknown} [doNavigator]
 * @returns {string}
 */
export function resolverPlataforma(doRust, doNavigator = '') {
  const rust = typeof doRust === 'string' ? doRust.trim() : '';
  if (rust) {
    if (rust === 'macos') return 'darwin';
    if (rust === 'windows') return 'win32';
    return rust;
  }
  const nav = typeof doNavigator === 'string' ? doNavigator : '';
  if (/win/i.test(nav)) return 'win32';
  if (/linux/i.test(nav)) return 'linux';
  if (/mac/i.test(nav)) return 'darwin';
  return 'darwin';
}

/** @param {unknown} valor @returns {'' | 'pt-BR' | 'en'} o `storedUi` fiel */
export function idiomaSalvoNormalizado(valor) {
  return valor === 'pt-BR' ? 'pt-BR' : valor === 'en' ? 'en' : '';
}

/** @param {unknown} locale @returns {boolean} o `isPortugueseLocale` fiel */
export function localeEhPortugues(locale) {
  return typeof locale === 'string'
    && (locale.startsWith('pt') || locale.startsWith('PT') || locale.startsWith('Pt') || locale.startsWith('pT'));
}

/** @param {unknown} locale @returns {'pt-BR' | 'en'} o `fromSystem` fiel */
export function idiomaDoLocaleSistema(locale) {
  return localeEhPortugues(locale) ? 'pt-BR' : 'en';
}

/**
 * O `resolveUi` fiel: salvo normalizado manda; sem ele, o sistema decide.
 * @param {unknown} salvo @param {unknown} localeSistema @returns {'pt-BR' | 'en'}
 */
export function resolverIdiomaUi(salvo, localeSistema) {
  const normalizado = idiomaSalvoNormalizado(salvo);
  return normalizado || idiomaDoLocaleSistema(localeSistema);
}

/** @param {unknown} valor @returns {'follow' | 'pt-BR' | 'en'} o `tutor` fiel */
export function normalizarIdiomaTutor(valor) {
  return valor === 'pt-BR' ? 'pt-BR' : valor === 'en' ? 'en' : 'follow';
}

/** O `defaultDesk` do núcleo fiel (`config.cjs`), valor por valor. */
export const DESK_PADRAO_CONFIG = Object.freeze({
  title: 'Summa', calculator: true, xournal: true, conferir: true, refsToggle: true,
  endDay: true, studyContext: true, notebookTab: true, geogebraTab: true,
  booksTab: true, freeTab: true, planTab: true,
  panels: Object.freeze([
    Object.freeze({label: 'Enunciado', prefer: Object.freeze(['Limites']), toggle: ''}),
    Object.freeze({label: 'Formulário & apoio', prefer: Object.freeze(['Formul']), toggle: 'Formulário'}),
  ]),
});
const CAMPOS_EXECUTAVEIS_CONFIG = ['xournalPath', 'opencodePath', 'claudePath'];
const ID_LIVRE_CONFIG = 'mesa-free';
const MAX_PRESETS_CONFIG = 24;
const MAX_NOME_PRESET_CONFIG = 60;
const MAX_FAVORITOS_CONFIG = 200;
const TEXTOS_PRESET_CONFIG = {
  'pt-BR': {
    invalid: 'Layout inválido: confira o nome e os campos da view.',
    limit: 'Limite de {max} layouts pessoais atingido.',
    invalidPersonal: 'Layout pessoal inválido.',
    notFound: 'Layout não encontrado.',
    noName: 'Dê um nome ao layout.',
    badAction: 'Ação de layout desconhecida.',
  },
  en: {
    invalid: 'Invalid layout: check the name and the view fields.',
    limit: 'Limit of {max} personal layouts reached.',
    invalidPersonal: 'Invalid personal layout.',
    notFound: 'Layout not found.',
    noName: 'Give the layout a name.',
    badAction: 'Unknown layout action.',
  },
};

/**
 * Texto cortado (o `trimmed`/`slice` do host fiel).
 * @param {unknown} valor
 * @param {number} maximo
 * @returns {string}
 */
function cortarTextoConfig(valor, maximo) {
  return typeof valor === 'string' ? valor.trim().slice(0, maximo) : '';
}

/**
 * O miolo `desk` normalizado (espelho enxuto do `normalize` fiel): textos
 * cortados, interruptores booleanos e painéis com rótulo/preferência/toggle.
 * @param {unknown} bruto
 * @returns {Record<string, any>}
 */
export function normalizarDeskConfig(bruto) {
  const fonte = bruto && typeof bruto === 'object' ? /** @type {Record<string, unknown>} */ (bruto) : {};
  const padrao = DESK_PADRAO_CONFIG;
  const interruptor = (/** @type {string} */ campo, /** @type {boolean} */ padraoCampo) =>
    (typeof fonte[campo] === 'boolean' ? fonte[campo] : padraoCampo);
  const paineisBrutos = Array.isArray(fonte.panels) ? fonte.panels.slice(0, 2) : [];
  const paineis = [0, 1].map((indice) => {
    const padraoPainel = padrao.panels[indice];
    const brutoPainel = paineisBrutos[indice];
    const registro = brutoPainel && typeof brutoPainel === 'object' && !Array.isArray(brutoPainel)
      ? /** @type {Record<string, unknown>} */ (brutoPainel)
      : {};
    const preferBruta = Array.isArray(registro.prefer) ? registro.prefer : [];
    const prefer = preferBruta
      .map((token) => (typeof token === 'string' ? token.trim().slice(0, 80) : ''))
      .filter(Boolean)
      .slice(0, 4);
    return {
      label: cortarTextoConfig(registro.label, 40) || padraoPainel.label,
      prefer: prefer.length ? prefer : [...padraoPainel.prefer],
      toggle: typeof registro.toggle === 'string' ? registro.toggle.slice(0, 40) : padraoPainel.toggle,
    };
  });
  return {
    title: cortarTextoConfig(fonte.title, 60) || padrao.title,
    calculator: interruptor('calculator', padrao.calculator),
    xournal: interruptor('xournal', padrao.xournal),
    conferir: interruptor('conferir', padrao.conferir),
    refsToggle: interruptor('refsToggle', padrao.refsToggle),
    endDay: interruptor('endDay', padrao.endDay),
    studyContext: interruptor('studyContext', padrao.studyContext),
    notebookTab: interruptor('notebookTab', padrao.notebookTab),
    geogebraTab: interruptor('geogebraTab', padrao.geogebraTab),
    booksTab: interruptor('booksTab', padrao.booksTab),
    freeTab: interruptor('freeTab', padrao.freeTab),
    planTab: interruptor('planTab', padrao.planTab),
    panels: paineis,
  };
}

/**
 * Uma matéria normalizada (o núcleo fiel filtra id/caminho vazios).
 * @param {unknown} bruto
 * @returns {{id: string, name: string, path: string, color?: string} | null}
 */
export function normalizarMateriaConfig(bruto) {
  if (!bruto || typeof bruto !== 'object' || Array.isArray(bruto)) return null;
  const registro = /** @type {Record<string, unknown>} */ (bruto);
  const path = typeof registro.path === 'string' ? registro.path.trim().slice(0, 4096) : '';
  if (!path) return null;
  const nome = typeof registro.name === 'string' && registro.name.trim() ? registro.name.trim().slice(0, 200) : '';
  const idInformado = typeof registro.id === 'string' ? registro.id.trim().slice(0, 200) : '';
  const baseDoCaminho = path.split('/').pop() || '';
  const slug = baseDoCaminho.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  const id = idInformado || slug || 'curso';
  const cor = typeof registro.color === 'string' && registro.color.trim() ? registro.color.trim().slice(0, 40) : '';
  const materia = {id, name: nome || id, path};
  return cor ? {...materia, color: cor} : materia;
}

/**
 * O `config.json` inteiro normalizado, com a regra `keepSaved` dos
 * executáveis fiéis: vazio, o guardado, ou o que a sessão entregou num
 * diálogo/pick; o resto volta ao guardado (nunca um caminho digitado solto
 * vira executável sem passar pelo seletor).
 * @param {unknown} bruto
 * @param {{guardada?: Record<string, any> | null, entregues?: Map<string, Set<string>> | Set<string>, aoIgnorarExecutavel?: (campo: string) => void}} [opcoes]
 * @returns {Record<string, any>}
 */
export function normalizarConfig(bruto, opcoes = {}) {
  const fonte = bruto && typeof bruto === 'object' && !Array.isArray(bruto)
    ? /** @type {Record<string, any>} */ (bruto)
    : {};
  const guardada = opcoes.guardada || null;
  const entregues = opcoes.entregues || new Map();
  const cursos = (Array.isArray(fonte.courses) ? fonte.courses : [])
    .map(normalizarMateriaConfig)
    .filter(Boolean)
    .filter((curso, indice, lista) => lista.findIndex((outro) => outro.id === curso.id) === indice);
  const ocultas = (Array.isArray(fonte.hiddenCourses) ? fonte.hiddenCourses : [])
    .filter((id) => typeof id === 'string' && id)
    .slice(0, 500);
  /** @type {Record<string, any>} */
  const config = {
    vaultPath: typeof fonte.vaultPath === 'string' ? fonte.vaultPath.trim().slice(0, 4096) : '',
    runtimePath: typeof fonte.runtimePath === 'string' ? fonte.runtimePath.trim().slice(0, 4096) : '',
    piPath: typeof fonte.piPath === 'string' ? fonte.piPath.trim().slice(0, 4096) : '',
    claudePath: typeof fonte.claudePath === 'string' ? fonte.claudePath.trim().slice(0, 4096) : '',
    xournalPath: typeof fonte.xournalPath === 'string' ? fonte.xournalPath.trim().slice(0, 4096) : '',
    opencodePath: typeof fonte.opencodePath === 'string' ? fonte.opencodePath.trim().slice(0, 4096) : '',
    courses: cursos,
    hiddenCourses: ocultas,
    desk: normalizarDeskConfig(fonte.desk),
  };
  for (const campo of CAMPOS_EXECUTAVEIS_CONFIG) {
    const guardado = guardada && typeof guardada[campo] === 'string' ? guardada[campo] : '';
    const pedido = config[campo];
    const entreguesDoCampo = entregues instanceof Map
      ? (entregues.get(campo) || new Set())
      : entregues;
    const aceito = pedido === '' || pedido === guardado || entreguesDoCampo.has(pedido);
    if (!aceito && typeof opcoes.aoIgnorarExecutavel === 'function') opcoes.aoIgnorarExecutavel(campo);
    config[campo] = aceito ? pedido : guardado;
  }
  return config;
}

/**
 * A semente `(config.json)` de uma pasta nova: sem matérias, o `needsSetup`
 * nasce verdadeiro como na 1.5.3 virgem.
 * @param {string} runtimePath
 * @returns {Record<string, any>}
 */
export function sementeConfig(runtimePath) {
  return {
    vaultPath: '', runtimePath, piPath: '', claudePath: '', xournalPath: '', opencodePath: '',
    courses: [], hiddenCourses: [], desk: normalizarDeskConfig(null),
  };
}

/**
 * As matérias visíveis (as não ocultadas), já com o `kind` do payload.
 * @param {Record<string, any>} config
 * @returns {any[]}
 */
export function cursosVisiveisConfig(config) {
  const ocultas = new Set(Array.isArray(config.hiddenCourses) ? config.hiddenCourses : []);
  return (Array.isArray(config.courses) ? config.courses : [])
    .filter((curso) => curso && !ocultas.has(curso.id))
    .map((curso) => ({kind: 'course', id: curso.id, name: curso.name || curso.id, path: curso.path || '', color: curso.color || '#graphite'}));
}

/**
 * O `needsSetup` fiel (`$needsSetup`: NOT usable AND courses empty): sem
 * pasta de dados utilizável E sem nenhuma matéria, a primeira abertura tem vez.
 * @param {Record<string, any>} config
 * @param {boolean} vaultExiste
 * @returns {boolean}
 */
export function precisaDeSetupConfig(config, vaultExiste) {
  return vaultExiste !== true && (Array.isArray(config.courses) ? config.courses : []).length === 0;
}

/**
 * O inteiro natural do favorito (o `wholeNat` fiel, com piso 1 na validação).
 * @param {unknown} valor
 * @returns {number}
 */
function inteiroFavoritoConfig(valor) {
  const numero = typeof valor === 'number' ? valor : Number(valor);
  return Number.isFinite(numero) ? Math.floor(numero) : 0;
}

/**
 * Um favorito normalizado, ou `null` quando falta nome, caminho ou página.
 * @param {unknown} bruto
 * @returns {{name: string, path: string, page: number} | null}
 */
export function normalizarFavoritoConfig(bruto) {
  if (!bruto || typeof bruto !== 'object' || Array.isArray(bruto)) return null;
  const registro = /** @type {Record<string, unknown>} */ (bruto);
  const favorito = {
    name: typeof registro.name === 'string' ? registro.name.trim().slice(0, 60) : '',
    path: typeof registro.path === 'string' ? registro.path.trim().slice(0, 1024) : '',
    page: inteiroFavoritoConfig(registro.page),
  };
  return favorito.name && favorito.path && favorito.page >= 1 ? favorito : null;
}

/**
 * Aplica `add`/`remove` (o `modify` fiel dos favoritos, teto 200).
 * @param {unknown} listaBruta
 * @param {{mode?: unknown, item?: unknown}} pedido
 * @returns {any[]}
 */
export function modificarFavoritosConfig(listaBruta, pedido) {
  const lista = (Array.isArray(listaBruta) ? listaBruta : [])
    .map(normalizarFavoritoConfig)
    .filter(Boolean)
    .slice(0, MAX_FAVORITOS_CONFIG);
  const alvo = normalizarFavoritoConfig(pedido?.item);
  if (!alvo) return lista;
  const semAlvo = lista.filter((item) => !(item.name === alvo.name && item.path === alvo.path));
  if (pedido?.mode === 'remove') return semAlvo;
  return [alvo, ...semAlvo].slice(0, MAX_FAVORITOS_CONFIG);
}

/**
 * O número do layout (o `numberOrNull` fiel: número ou texto numérico).
 * @param {unknown} valor
 * @returns {number | null}
 */
function numeroLayoutConfig(valor) {
  if (typeof valor !== 'number' && (typeof valor !== 'string' || !valor.trim())) return null;
  const numero = Number(valor);
  return Number.isFinite(numero) ? numero : null;
}

/** @param {number} valor @returns {number} */
function arredondarNatConfig(valor) {
  return Math.max(0, Math.round(valor));
}

/**
 * O nome do preset (o `name` do núcleo `mesaqollayout`: `String_trim` só
 * tira espaço/controle ASCII e o corte é por pontos de código).
 * @param {unknown} bruto
 * @returns {string}
 */
export function nomePresetConfig(bruto) {
  if (typeof bruto !== 'string') return '';
  return [...bruto.replace(/^[\t\n\v\f\r ]+|[\t\n\v\f\r ]+$/g, '')].slice(0, MAX_NOME_PRESET_CONFIG).join('');
}

/**
 * Um `layout` completo do preset (a forma fiel, sem segmentos): números
 * aparados nos limites do núcleo (chat 300–700, calculadora 72–900,
 * divisão 200–800 em milésimos), booleanos de verdade e no máximo 2
 * recolhidos; qualquer campo torto devolve `null`.
 * @param {unknown} bruto
 * @returns {Record<string, any> | null}
 */
export function normalizarLayoutPresetConfig(bruto) {
  if (!bruto || typeof bruto !== 'object' || Array.isArray(bruto)) return null;
  const registro = /** @type {Record<string, unknown>} */ (bruto);
  const chat = numeroLayoutConfig(registro.chatWidth);
  const calc = numeroLayoutConfig(registro.calcHeight);
  const divisao = numeroLayoutConfig(registro.pdfSplit);
  if (chat == null || calc == null || divisao == null) return null;
  if (typeof registro.chatCollapsed !== 'boolean'
    || typeof registro.calculatorCollapsed !== 'boolean'
    || typeof registro.referenceVisible !== 'boolean') return null;
  if (!Array.isArray(registro.minimized) || registro.minimized.length > 2) return null;
  if (!registro.minimized.every((flag) => typeof flag === 'boolean')) return null;
  const limitada = Math.min(0.8, Math.max(0.2, divisao));
  return {
    chatWidth: Math.min(700, Math.max(300, arredondarNatConfig(chat))),
    calcHeight: Math.min(900, Math.max(72, arredondarNatConfig(calc))),
    pdfSplit: arredondarNatConfig(limitada * 1000) / 1000,
    chatCollapsed: registro.chatCollapsed,
    calculatorCollapsed: registro.calculatorCollapsed,
    referenceVisible: registro.referenceVisible,
    minimized: [...registro.minimized],
  };
}

const ID_PRESET_CONFIG = /^[a-z][a-z0-9-]{2,39}$/;
const IDS_EMBUTIDOS_PRESET_CONFIG = ['mesa-leitura', 'mesa-exercicios', 'mesa-comparar'];

/**
 * Um preset pessoal (o `normalizePreset` fiel): id opcional com forma
 * pessoal, nome não vazio e layout completo; `builtin` nunca vem do usuário.
 * @param {unknown} bruto
 * @returns {{id: string, name: string, layout: Record<string, any>, builtin: false} | null}
 */
export function normalizarPresetConfig(bruto) {
  if (!bruto || typeof bruto !== 'object' || Array.isArray(bruto)) return null;
  const registro = /** @type {Record<string, unknown>} */ (bruto);
  const id = registro.id === undefined || registro.id === null || registro.id === ''
    ? ''
    : String(registro.id);
  if (id && (!ID_PRESET_CONFIG.test(id) || IDS_EMBUTIDOS_PRESET_CONFIG.includes(id))) return null;
  const name = nomePresetConfig(registro.name);
  if (!name) return null;
  const layout = normalizarLayoutPresetConfig(registro.layout);
  if (!layout) return null;
  return {id, name, layout, builtin: false};
}

/**
 * A loja sanitizada (a leitura fiel): descarta lixo, exige id, deduplica e
 * para no teto de 24.
 * @param {unknown} bruto
 * @returns {{version: number, presets: any[]}}
 */
export function sanitizarLojaPresetsConfig(bruto) {
  const fonte = Array.isArray(bruto)
    ? {presets: bruto}
    : bruto && typeof bruto === 'object' ? /** @type {Record<string, unknown>} */ (bruto) : {};
  const lista = Array.isArray(fonte.presets) ? fonte.presets : [];
  /** @type {any[]} */
  const presets = [];
  const vistos = new Set();
  for (const item of lista) {
    const preset = normalizarPresetConfig(item);
    if (!preset?.id || vistos.has(preset.id)) continue;
    vistos.add(preset.id);
    presets.push(preset);
    if (presets.length >= MAX_PRESETS_CONFIG) break;
  }
  return {version: 1, presets};
}

/** @param {DepsConfig} deps @returns {'pt-BR' | 'en'} */
function idiomaTextosPresetConfig(deps) {
  return deps.idiomaAtual() === 'en' ? 'en' : 'pt-BR';
}

/**
 * Gera um id pessoal novo (o `newId` fiel).
 * @returns {string}
 */
function novoIdPresetConfig() {
  const carimbo = Date.now().toString(36);
  const aleatorio = Math.floor(Math.random() * 0x10000).toString(36).padStart(3, '0');
  return `p-${carimbo}-${aleatorio}`;
}

/**
 * Aplica um comando à loja (o `modify` fiel): devolve `{ok, store, preset?}`
 * ou `{ok: false, error}` com o texto do catálogo (`err.layout.*`) já no
 * idioma corrente — o handler fiel rejeitava o invoke com esse texto.
 * @param {DepsConfig} deps
 * @param {unknown} lojaBruta
 * @param {unknown} pedido
 * @returns {{ok: boolean, store: any, preset?: any, error?: string}}
 */
export function modificarLojaPresetsConfig(deps, lojaBruta, pedido) {
  const textos = TEXTOS_PRESET_CONFIG[idiomaTextosPresetConfig(deps)];
  const falha = (/** @type {string} */ mensagem) => ({ok: false, store: sanitizarLojaPresetsConfig(lojaBruta), error: mensagem});
  const loja = sanitizarLojaPresetsConfig(lojaBruta);
  const comando = pedido && typeof pedido === 'object' && !Array.isArray(pedido)
    ? /** @type {Record<string, any>} */ (pedido)
    : {};
  if (comando.action === 'upsert') {
    const preset = normalizarPresetConfig(comando.preset);
    if (!preset) return {...falha(textos.invalid), ok: false, error: textos.invalid};
    const id = preset.id || novoIdPresetConfig();
    const indice = loja.presets.findIndex((item) => item.id === id);
    if (indice >= 0) {
      const presets = loja.presets.slice();
      presets[indice] = {...preset, id};
      return {ok: true, store: {version: 1, presets}, preset: presets[indice]};
    }
    if (loja.presets.length >= MAX_PRESETS_CONFIG) {
      return {...falha(textos.limit), ok: false, error: textos.limit.replace('{max}', String(MAX_PRESETS_CONFIG))};
    }
    const salvo = {...preset, id};
    return {ok: true, store: {version: 1, presets: [...loja.presets, salvo]}, preset: salvo};
  }
  if (comando.action === 'rename') {
    const id = comando.id;
    if (typeof id !== 'string' || !ID_PRESET_CONFIG.test(id) || IDS_EMBUTIDOS_PRESET_CONFIG.includes(id)) {
      return {...falha(textos.invalidPersonal), ok: false, error: textos.invalidPersonal};
    }
    const indice = loja.presets.findIndex((item) => item.id === id);
    if (indice < 0) return {...falha(textos.notFound), ok: false, error: textos.notFound};
    const name = nomePresetConfig(comando.name);
    if (!name) return {...falha(textos.noName), ok: false, error: textos.noName};
    const presets = loja.presets.slice();
    presets[indice] = {...presets[indice], name};
    return {ok: true, store: {version: 1, presets}, preset: presets[indice]};
  }
  if (comando.action === 'delete') {
    const id = comando.id;
    if (typeof id !== 'string' || !ID_PRESET_CONFIG.test(id) || IDS_EMBUTIDOS_PRESET_CONFIG.includes(id)) {
      return {...falha(textos.invalidPersonal), ok: false, error: textos.invalidPersonal};
    }
    const indice = loja.presets.findIndex((item) => item.id === id);
    if (indice < 0) return {...falha(textos.notFound), ok: false, error: textos.notFound};
    const presets = loja.presets.slice();
    presets.splice(indice, 1);
    return {ok: true, store: {version: 1, presets}};
  }
  return {...falha(textos.badAction), ok: false, error: textos.badAction};
}
