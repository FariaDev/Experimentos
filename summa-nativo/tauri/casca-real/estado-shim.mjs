// @ts-check
/* Normalização do layout persistido do porte (B.11 fatia 13, bug
   ESTADO-CRU): espelho em JS puro do `saveState`/`deskLayout` fiéis
   (`desk/state-adapter.cjs` sobre o núcleo `core/state.bend`), nos seis
   campos do oráculo `oldSave`/`oldLoad` de `desk/tests/state-parity.mjs`:
   faixas chatWidth 300–700 (default 390), calcHeight 72–900 (220) e
   pdfSplit .2–.8 (.5), coerção numérica `Number(v) || fallback` (string
   numérica vale; 0, NaN, '' e false são ausência; ±Infinity encosta no
   limite), tema na whitelist auto/light/dark, rascunho string cortado
   em 100000 e refs sempre booleanas. O restante do estado do porte
   (snapshot inteiro, desenho B.1) persiste cru, como persistia: aqui só
   o layout que o diferencial da fatia 18 provou divergir. */

/** @typedef {{draft: string, theme: string, referenceVisible: boolean, chatWidth: number, calcHeight: number, pdfSplit: number}} LayoutNormalizadoEstado */

const TEMAS_DE_LAYOUT = ['auto', 'light', 'dark'];
const TETO_RASCUNHO_ESTADO = 100000;

/**
 * A densidade canonizada do valor cru do `localStorage` (o `densityValue`
 * fiel): só "compacta" explícita aperta o espaçamento; qualquer outro
 * valor — inclusive ausência — é o default "padrao" da fiel.
 * @param {unknown} valor o cru lido da chave `mesa.density`
 * @returns {'padrao' | 'compacta'}
 */
export function normalizarDensidadeSalva(valor) {
  return valor === 'compacta' ? 'compacta' : 'padrao';
}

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
 * O layout ao gravar (o `saveState` fiel, fallbacks por campo do JS
 * antigo): draft fora de string cai em '', tema fora da whitelist cai
 * no corrente, refs sempre coagidas com `!!`, chatWidth ausente em 390
 * e calcHeight/pdfSplit ausentes no corrente (já normalizado). Campo
 * omitido do recebido não apaga o corrente; campo presente com
 * `undefined` segue a fórmula fiel (`!!undefined` é false, `Number`
 * cai no fallback) — o snapshot do renderer sempre traz os seis.
 * @param {unknown} atualBruto o estado em memória antes do save
 * @param {unknown} recebidoBruto o snapshot recebido no save
 * @returns {LayoutNormalizadoEstado}
 */
export function normalizarLayoutAoGravar(atualBruto, recebidoBruto) {
  const atual = normalizarLayoutCarregado(atualBruto);
  const recebido = registroDeEstado(recebidoBruto);
  /** @param {string} campo @returns {unknown} */
  const efetivo = (campo) =>
    Object.prototype.hasOwnProperty.call(recebido, campo) ? recebido[campo] : atual[/** @type {keyof LayoutNormalizadoEstado} */ (campo)];
  const rascunho = efetivo('draft');
  const tema = efetivo('theme');
  return {
    draft: typeof rascunho === 'string' ? rascunho.slice(0, TETO_RASCUNHO_ESTADO) : '',
    theme: TEMAS_DE_LAYOUT.includes(/** @type {string} */ (tema)) ? /** @type {string} */ (tema) : atual.theme,
    referenceVisible: !!efetivo('referenceVisible'),
    chatWidth: limitarFaixaLayout(Number(efetivo('chatWidth')) || 390, 300, 700),
    calcHeight: limitarFaixaLayout(Number(efetivo('calcHeight')) || atual.calcHeight || 220, 72, 900),
    pdfSplit: splitCanonico(limitarFaixaLayout(Number(efetivo('pdfSplit')) || atual.pdfSplit || .5, .2, .8)),
  };
}
