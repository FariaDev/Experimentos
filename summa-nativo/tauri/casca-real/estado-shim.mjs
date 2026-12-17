// @ts-check
/* Normalização do estado persistido do porte: o layout (`saveState`/
   `deskLayout` de `desk/state-adapter.cjs` sobre o núcleo `core/state.bend`)
   e os demais campos do `save-state` fiel (`desk/desk-state-host.cjs:33-52`),
   usando os saneadores fiéis de `casca-real/src` quando existem. O restante
   do estado do porte (snapshot inteiro, desenho B.1) persiste cru. */
import {normalizeRecents, normalizeFavorites} from './src/model-picker.mjs';
import {normalizeMaterialFolders} from './src/material-picker.mjs';
import {normalizeModelDefault} from './src/model-default.mjs';
import {savedComposerPins} from './src/composer/composer-pins.mjs';
import {normalizeAccessibility} from './src/settings/accessibility-preferences.mjs';
import {normalizeDisplayChoices} from './src/settings/display-preferences.mjs';
import {ACCENT_IDS} from './src/accent-picker.mjs';
import {sanitizeStudyPlan} from './src/study/study-plan.mjs';

/** @typedef {{draft: string, theme: string, referenceVisible: boolean, chatWidth: number, calcHeight: number, pdfSplit: number}} LayoutNormalizadoEstado */

const TEMAS_DE_LAYOUT = ['auto', 'light', 'dark'];
const TETO_RASCUNHO_ESTADO = 100000;
const NAT_MAX_ESTADO = 2 ** 48 - 1;
const MAX_MINIMIZED_VIEW = 2;

/** @param {number} valor @param {number} minimo @param {number} maximo @returns {number} */
function limitarFaixaLayout(valor, minimo, maximo) {
  return Math.max(minimo, Math.min(maximo, valor));
}

/* Os literais F32 do núcleo (.2/.8) voltam ao decimal canônico, como o
   `splitValue` fiel; valor legítimo dentro da faixa passa intacto. */
/** @param {number} valor @returns {number} */
function splitCanonico(valor) {
  if (valor === Math.fround(.2)) return .2;
  if (valor === Math.fround(.8)) return .8;
  return valor;
}

/** @param {unknown} bruto @returns {Record<string, unknown>} */
function registroDeEstado(bruto) {
  return bruto && typeof bruto === 'object' ? /** @type {Record<string, unknown>} */ (bruto) : {};
}

/**
 * O layout ao carregar (o `deskLayout` fiel): defaults do núcleo para
 * ausente/tipo errado, refs default true, números coagidos e encostados
 * nas faixas — inclusive o `chatWidth` a 1000 ou o rascunho acima do
 * teto de um arquivo editado à mão (bloco CANONICAL do oráculo).
 * @param {unknown} salvoBruto o estado vindo do disco
 * @returns {LayoutNormalizadoEstado}
 */
export function normalizarLayoutCarregado(salvoBruto) {
  const salvo = registroDeEstado(salvoBruto);
  return {
    draft: typeof salvo.draft === 'string' ? salvo.draft.slice(0, TETO_RASCUNHO_ESTADO) : '',
    theme: TEMAS_DE_LAYOUT.includes(/** @type {string} */ (salvo.theme)) ? /** @type {string} */ (salvo.theme) : 'auto',
    referenceVisible: typeof salvo.referenceVisible === 'boolean' ? salvo.referenceVisible : true,
    chatWidth: limitarFaixaLayout(Number(salvo.chatWidth) || 390, 300, 700),
    calcHeight: limitarFaixaLayout(Number(salvo.calcHeight) || 220, 72, 900),
    pdfSplit: splitCanonico(limitarFaixaLayout(Number(salvo.pdfSplit) || .5, .2, .8)),
  };
}

/**
 * O layout ao gravar (`saveState` fiel de `desk/state-adapter.cjs:101-112`,
 * fallbacks do JS antigo por campo): draft fora de string (inclusive ausente)
 * cai em '', tema fora da whitelist cai no corrente, refs sempre coagidas com
 * `!!` (ausente é false), chatWidth ausente em 390 e calcHeight/pdfSplit
 * ausentes no corrente (já normalizado).
 * @param {unknown} atualBruto o estado em memória antes do save
 * @param {unknown} recebidoBruto o snapshot recebido no save
 * @returns {LayoutNormalizadoEstado}
 */
export function normalizarLayoutAoGravar(atualBruto, recebidoBruto) {
  const atual = normalizarLayoutCarregado(atualBruto);
  const recebido = registroDeEstado(recebidoBruto);
  const rascunho = recebido.draft;
  const tema = recebido.theme;
  return {
    draft: typeof rascunho === 'string' ? rascunho.slice(0, TETO_RASCUNHO_ESTADO) : '',
    theme: TEMAS_DE_LAYOUT.includes(/** @type {string} */ (tema)) ? /** @type {string} */ (tema) : atual.theme,
    referenceVisible: !!recebido.referenceVisible,
    chatWidth: limitarFaixaLayout(Number(recebido.chatWidth) || 390, 300, 700),
    calcHeight: limitarFaixaLayout(Number(recebido.calcHeight) || atual.calcHeight || 220, 72, 900),
    pdfSplit: splitCanonico(limitarFaixaLayout(Number(recebido.pdfSplit) || atual.pdfSplit || .5, .2, .8)),
  };
}

/** Giro do leitor: só o que `rotationNormalize` do núcleo aceita (0/90/180/270). @param {unknown} valor @returns {number} */
export function sanitizarRotacaoLeitor(valor) {
  if (typeof valor !== 'number' || !Number.isInteger(valor) || valor < 0 || valor > 270) return 0;
  return [0, 90, 180, 270].includes(valor) ? valor : 0;
}

/** Mapa por caminho do `sanitizePdfRotations` fiel. @param {unknown} valor @returns {Record<string, number>} */
export function sanitizarRotacoesPdf(valor) {
  /** @type {Record<string, number>} */
  const saidas = {};
  if (!valor || typeof valor !== 'object' || Array.isArray(valor)) return saidas;
  for (const [chave, rotacao] of Object.entries(valor)) {
    if (!chave || chave === '__proto__') continue;
    const giro = sanitizarRotacaoLeitor(rotacao);
    if (giro) saidas[chave] = giro;
  }
  return saidas;
}

/** @param {unknown} valor @returns {number} */
function arredondarNatEstado(valor) {
  const inteiro = Math.trunc(Math.round(Number(valor)));
  if (!Number.isFinite(inteiro)) return 0;
  return Math.min(NAT_MAX_ESTADO, Math.max(0, inteiro));
}

/** @param {unknown} valor @returns {number | null} */
function numeroOuNulo(valor) {
  if (typeof valor !== 'number' && (typeof valor !== 'string' || !valor.trim())) return null;
  const numero = Number(valor);
  return Number.isFinite(numero) ? numero : null;
}

/** @param {number} valor @returns {number} */
function splitNatEstado(valor) {
  const limitado = Math.max(200 / 1000, Math.min(800 / 1000, valor));
  return arredondarNatEstado(limitado * 1000);
}

/**
 * O `layoutPolicy.normalizeViewLayout` fiel (`desk/layout-presets.cjs:165-181`):
 * parcial, apara as faixas do núcleo e devolve null quando não sobra campo.
 * @param {unknown} bruto
 * @returns {Record<string, unknown> | null}
 */
export function normalizarViewLayout(bruto) {
  if (!bruto || typeof bruto !== 'object' || Array.isArray(bruto)) return null;
  const brutoRegistro = /** @type {Record<string, unknown>} */ (bruto);
  /** @type {Record<string, unknown>} */
  const saida = {};
  const chatWidth = numeroOuNulo(brutoRegistro.chatWidth);
  if (chatWidth !== null) saida.chatWidth = limitarFaixaLayout(arredondarNatEstado(chatWidth), 300, 700);
  const calcHeight = numeroOuNulo(brutoRegistro.calcHeight);
  if (calcHeight !== null) saida.calcHeight = limitarFaixaLayout(arredondarNatEstado(calcHeight), 72, 900);
  const pdfSplit = numeroOuNulo(brutoRegistro.pdfSplit);
  if (pdfSplit !== null) saida.pdfSplit = limitarFaixaLayout(splitNatEstado(pdfSplit), 200, 800) / 1000;
  for (const chave of ['chatCollapsed', 'calculatorCollapsed', 'referenceVisible']) {
    if (typeof brutoRegistro[chave] === 'boolean') saida[chave] = brutoRegistro[chave];
  }
  const minimizado = brutoRegistro.minimized;
  if (Array.isArray(minimizado) && minimizado.length <= MAX_MINIMIZED_VIEW && minimizado.every((flag) => typeof flag === 'boolean')) {
    saida.minimized = minimizado.slice();
  }
  return Object.keys(saida).length ? saida : null;
}

/** O `asComposerHeight` fiel (`desk/desk-state-sanitize.cjs:31-34`). @param {unknown} valor @returns {number | undefined} */
function comoAlturaComposer(valor) {
  const numero = Number(valor);
  return Number.isFinite(numero) && numero > 0 ? Math.round(numero) : undefined;
}

/** @param {unknown} pdfs @param {Set<string>} permitidos @returns {Record<string, unknown>[]} */
function normalizarPdfsAoGravar(pdfs, permitidos) {
  return (/** @type {any[]} */ (pdfs) || []).slice(0, 2)
    .filter((p) => !p?.path || permitidos.has(p.path))
    .map((p) => ({
      path: p.path, page: p.page, zoom: p.zoom, rotation: sanitizarRotacaoLeitor(p.rotation),
      scrollX: Number(p.scrollX) || 0, scrollY: Number(p.scrollY) || 0,
      invert: !!p.invert, minimized: !!p.minimized,
    }));
}

/**
 * Os campos do `save-state` fiel (`desk/desk-state-host.cjs:34-42`): o estado
 * antigo é a base dos campos ausentes/inválidos; o recebido é o snapshot do
 * renderer; `allowed` é o conjunto exato do leitor (pdfGrants + estado).
 * @param {unknown} atualBruto
 * @param {unknown} recebidoBruto
 * @param {{allowed?: Set<string>}} [opcoes]
 * @returns {Record<string, unknown>}
 */
export function normalizarEstadoAoGravar(atualBruto, recebidoBruto, {allowed} = {}) {
  const atual = registroDeEstado(atualBruto);
  const recebido = registroDeEstado(recebidoBruto);
  const permitidos = allowed instanceof Set ? allowed : new Set();
  const acentoAtual = ACCENT_IDS.includes(/** @type {any} */ (atual.accent)) ? atual.accent : 'graphite';
  const accent = ACCENT_IDS.includes(/** @type {any} */ (recebido.accent)) ? recebido.accent : acentoAtual;
  return {
    ...normalizarLayoutAoGravar(atualBruto, recebidoBruto),
    accent,
    ...normalizeDisplayChoices(recebido, atual),
    pdfs: normalizarPdfsAoGravar(recebido.pdfs, permitidos),
    pdfRotations: sanitizarRotacoesPdf(recebido.pdfRotations),
    viewLayout: normalizarViewLayout(recebido.viewLayout) ?? atual.viewLayout ?? null,
    composerHeight: comoAlturaComposer(recebido.composerHeight) ?? atual.composerHeight,
    modelRecents: recebido.modelRecents === undefined ? atual.modelRecents : normalizeRecents(recebido.modelRecents),
    modelFavorites: recebido.modelFavorites === undefined ? atual.modelFavorites : normalizeFavorites(recebido.modelFavorites),
    modelDefault: recebido.modelDefault === undefined ? atual.modelDefault : normalizeModelDefault(recebido.modelDefault),
    modelLast: recebido.modelLast === undefined ? atual.modelLast : normalizeModelDefault(recebido.modelLast),
    composerPins: savedComposerPins(atual.composerPins, recebido.composerPins),
    composerAlong: typeof recebido.composerAlong === 'boolean' ? recebido.composerAlong : atual.composerAlong !== false,
    a11y: recebido.a11y === undefined ? atual.a11y : normalizeAccessibility(recebido.a11y, atual.a11y),
    studyPlan: recebido.studyPlan === undefined ? atual.studyPlan : sanitizeStudyPlan(recebido.studyPlan, {allowed: permitidos}),
    materialFolders: recebido.materialFolders === undefined ? atual.materialFolders : normalizeMaterialFolders(recebido.materialFolders),
    releaseNotesSeen: typeof recebido.releaseNotesSeen === 'string' ? recebido.releaseNotesSeen.slice(0, 24) : atual.releaseNotesSeen,
  };
}
