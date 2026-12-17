// @ts-check
/* Fake nomeado do WebKit do macOS 13 sem Safari atualizado (Safari 16.0–16.6)
   para o teste do pdf.js legado: apaga os built-ins modernos que o pdf.js
   6.5.438 usa e que o WebKit antigo não tem. `BUILTINS_DO_LEGACY` são os que
   o próprio build `legacy/` repõe via core-js; `BUILTINS_DO_POLYFILL` são os
   três que o core-js do legacy NÃO cobre (Safari 17.4+) e que o módulo do
   projeto `src/pdf/polyfill-webkit-antigo.mjs` repõe com detecção. */

/** Recursos modernos polyfillados pelo core-js embutido no pdf.js legacy. */
export const BUILTINS_DO_LEGACY = [
  ['Map.prototype.getOrInsertComputed', () => Map.prototype.getOrInsertComputed],
  ['Map.prototype.getOrInsert', () => Map.prototype.getOrInsert],
  ['WeakMap.prototype.getOrInsertComputed', () => WeakMap.prototype.getOrInsertComputed],
  ['WeakMap.prototype.getOrInsert', () => WeakMap.prototype.getOrInsert],
  ['Math.sumPrecise', () => Math.sumPrecise],
  ['Promise.try', () => Promise.try],
  ['Uint8Array.fromBase64', () => Uint8Array.fromBase64],
  ['Uint8Array.prototype.toBase64', () => Uint8Array.prototype.toBase64],
  ['Uint8Array.prototype.toHex', () => Uint8Array.prototype.toHex],
  ['Uint8Array.prototype.setFromBase64', () => Uint8Array.prototype.setFromBase64],
  ['Uint8Array.prototype.setFromHex', () => Uint8Array.prototype.setFromHex],
  ['Uint8Array.prototype.with', () => Uint8Array.prototype.with],
  ['Set.prototype.intersection', () => Set.prototype.intersection],
  ['Set.prototype.union', () => Set.prototype.union],
  ['Set.prototype.difference', () => Set.prototype.difference],
  ['Set.prototype.symmetricDifference', () => Set.prototype.symmetricDifference],
  ['Set.prototype.isSubsetOf', () => Set.prototype.isSubsetOf],
  ['Set.prototype.isSupersetOf', () => Set.prototype.isSupersetOf],
  ['Set.prototype.isDisjointFrom', () => Set.prototype.isDisjointFrom],
  ['Iterator.prototype.some', () => Iterator.prototype.some],
  ['Iterator.prototype.every', () => Iterator.prototype.every],
  ['Iterator.prototype.find', () => Iterator.prototype.find],
  ['Iterator.prototype.filter', () => Iterator.prototype.filter],
  ['Iterator.prototype.map', () => Iterator.prototype.map],
  ['Iterator.prototype.flatMap', () => Iterator.prototype.flatMap],
  ['Iterator.prototype.forEach', () => Iterator.prototype.forEach],
  ['Iterator.prototype.take', () => Iterator.prototype.take],
  ['Iterator.prototype.drop', () => Iterator.prototype.drop],
  ['Iterator.prototype.toArray', () => Iterator.prototype.toArray],
  ['URL.parse', () => URL.parse],
];

/** Recursos que o core-js do legacy não cobre: repostos por src/pdf/polyfill-webkit-antigo.mjs. */
export const BUILTINS_DO_POLYFILL = [
  ['Promise.withResolvers', () => Promise.withResolvers],
  ['AbortSignal.any', () => AbortSignal.any],
  ['ArrayBuffer.prototype.transferToFixedLength', () => ArrayBuffer.prototype.transferToFixedLength],
];

/** Recursos modernos apagados no fake (legacy + polyfill do projeto). */
export const BUILTINS_POLIFILLADOS = [...BUILTINS_DO_LEGACY, ...BUILTINS_DO_POLYFILL];

/** @param {string} nome @returns {boolean} apaga a propriedade onde ela mora (própria ou herdada) */
function apagarPropriedade(nome) {
  const partes = nome.split('.');
  let alvo = globalThis;
  for (const parte of partes.slice(0, -1)) alvo = alvo?.[parte];
  const chave = partes.at(-1);
  if (!alvo || typeof alvo[chave] !== 'function') return false;
  for (let obj = alvo; obj && obj !== Object.prototype; obj = Object.getPrototypeOf(obj)) {
    if (Object.prototype.hasOwnProperty.call(obj, chave)) {
      delete obj[chave];
      return true;
    }
  }
  return false;
}

/** Apaga um built-in pelo nome (`Promise.withResolvers`, etc.). @param {string} nome @returns {boolean} */
export function apagarBuiltin(nome) {
  return apagarPropriedade(nome);
}

/** Apaga os built-ins de uma lista (padrão: todos os modernos). @param {Array<[string, () => unknown]>} [lista] @returns {string[]} nomes apagados */
export function apagarBuiltins(lista = BUILTINS_POLIFILLADOS) {
  for (const [nome] of lista) apagarPropriedade(nome);
  return lista.map(([nome]) => nome);
}

/** Apaga os built-ins modernos do processo atual. @returns {string[]} nomes apagados */
export function apagarBuiltinsModernos() {
  return apagarBuiltins(BUILTINS_POLIFILLADOS);
}

/** @param {Array<[string, () => unknown]>} [lista] @returns {string[]} built-ins que continuam ausentes */
export function faltando(lista = BUILTINS_POLIFILLADOS) {
  return lista.filter(([, ler]) => typeof ler() !== 'function').map(([nome]) => nome);
}

/** O worker do pdf.js 6.5.438 não usa (nem polyfilla) take/drop de Iterator. */
export const BUILTINS_DO_WORKER = BUILTINS_POLIFILLADOS.filter(([nome]) => nome !== 'Iterator.prototype.take' && nome !== 'Iterator.prototype.drop');
