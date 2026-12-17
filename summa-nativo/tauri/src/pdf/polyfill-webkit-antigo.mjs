// @ts-check
/* Polyfills de built-ins que o pdf.js 6.5.438 LEGACY (main + worker) usa e
   que o WebKit do macOS 13 (Safari 16.0–16.6) ainda não tem. O build legacy
   já traz os polyfills core-js do próprio pdf.js, mas NÃO cobre estes três:
   - Promise.withResolvers (Safari 17.4)
   - AbortSignal.any (Safari 17.4)
   - ArrayBuffer.prototype.transferToFixedLength (Safari 17.4)
   Cada recurso é definido só quando ausente (`typeof ... !== 'function'`):
   em WebKit novo (ou Node novo) nada é substituído. O módulo é importado
   antes do pdf.js no contexto principal (loader da fatia, renderer da casca)
   e pela primeira linha do worker wrapper gerado por
   scripts/copiar-pdfjs.mjs. */

/**
 * Define uma propriedade não enumerável, como os built-ins nativos.
 * @param {object} alvo
 * @param {string} nome
 * @param {Function} valor
 * @returns {void}
 */
function definirBuiltin(alvo, nome, valor) {
  Object.defineProperty(alvo, nome, {value: valor, writable: true, configurable: true, enumerable: false});
}

/**
 * Polyfill de Promise.withResolvers (ES2024, Safari 17.4+).
 * @this {PromiseConstructor}
 * @returns {{promise: Promise<any>, resolve: (value?: any) => void, reject: (reason?: any) => void}}
 */
export function withResolvers() {
  /** @type {(value?: any) => void} */
  let resolve;
  /** @type {(reason?: any) => void} */
  let reject;
  const promise = new this((/** @type {(value?: any) => void} */ res, /** @type {(reason?: any) => void} */ rej) => {
    resolve = res;
    reject = rej;
  });
  return {promise, resolve, reject};
}

/**
 * Motivo padrão de aborto quando o sinal de origem não expõe `reason`.
 * @returns {any}
 */
function motivoAbortPadrao() {
  const mensagem = 'The operation was aborted.';
  if (typeof DOMException === 'function') return new DOMException(mensagem, 'AbortError');
  const erro = new Error(mensagem);
  erro.name = 'AbortError';
  return erro;
}

/**
 * Polyfill de AbortSignal.any (Safari 17.4+). O sinal composto aborta com o
 * motivo do primeiro sinal de origem já abortado ou que abortar depois.
 * @this {typeof AbortSignal}
 * @param {Iterable<AbortSignal>} signals
 * @returns {AbortSignal}
 */
export function any(signals) {
  const controller = new AbortController();
  const lista = Array.from(signals);
  /** @param {AbortSignal} signal */
  const propagar = (signal) => {
    if (controller.signal.aborted) return;
    const motivo = signal.reason !== undefined ? signal.reason : motivoAbortPadrao();
    controller.abort(motivo);
  };
  for (const signal of lista) {
    if (signal.aborted) {
      propagar(signal);
      return controller.signal;
    }
  }
  const limpar = [];
  for (const signal of lista) {
    const aoAbortar = () => propagar(signal);
    signal.addEventListener('abort', aoAbortar, {once: true});
    limpar.push(() => signal.removeEventListener('abort', aoAbortar));
  }
  controller.signal.addEventListener('abort', () => {
    for (const fn of limpar) fn();
  }, {once: true});
  return controller.signal;
}

/**
 * Converte `newLength` em índice válido de ArrayBuffer (ToIndex).
 * @param {unknown} valor
 * @returns {number}
 */
function paraIndice(valor) {
  const numero = Number(valor);
  if (Number.isNaN(numero)) return 0;
  const inteiro = Math.trunc(numero);
  if (inteiro < 0 || !Number.isFinite(inteiro) || inteiro > Number.MAX_SAFE_INTEGER) {
    throw new RangeError('Invalid ArrayBuffer length');
  }
  return inteiro;
}

/**
 * Polyfill de ArrayBuffer.prototype.transferToFixedLength (Safari 17.4+).
 * Transfere os bytes para um ArrayBuffer novo de comprimento fixo e destaca
 * (`detach`) o original quando `structuredClone` com transfer está disponível
 * (Safari 15.4+ / Node 21+), que é o caso de todo WebKit 16.x.
 * @this {ArrayBuffer}
 * @param {number} [newLength]
 * @returns {ArrayBuffer}
 */
export function transferToFixedLength(newLength) {
  if (!(this instanceof ArrayBuffer)) throw new TypeError('ArrayBuffer method called on incompatible receiver');
  const comprimentoOriginal = this.byteLength;
  const comprimento = newLength === undefined ? comprimentoOriginal : paraIndice(newLength);
  let movido = null;
  if (typeof structuredClone === 'function') {
    try {
      movido = structuredClone(this, {transfer: [this]});
    } catch {
      movido = null;
    }
  }
  const origem = new Uint8Array(movido || this);
  const saida = new ArrayBuffer(comprimento);
  new Uint8Array(saida).set(origem.subarray(0, Math.min(comprimento, origem.length)));
  return saida;
}

if (typeof Promise === 'function' && typeof Promise.withResolvers !== 'function') {
  definirBuiltin(Promise, 'withResolvers', withResolvers);
}
if (
  typeof AbortSignal === 'function' &&
  typeof AbortController === 'function' &&
  typeof AbortSignal.prototype === 'object' &&
  typeof AbortSignal.any !== 'function'
) {
  definirBuiltin(AbortSignal, 'any', any);
}
if (
  typeof ArrayBuffer === 'function' &&
  typeof ArrayBuffer.prototype === 'object' &&
  typeof ArrayBuffer.prototype.transferToFixedLength !== 'function'
) {
  definirBuiltin(ArrayBuffer.prototype, 'transferToFixedLength', transferToFixedLength);
}
