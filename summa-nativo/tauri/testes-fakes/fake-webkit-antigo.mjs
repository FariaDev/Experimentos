// @ts-check
/* Fake nomeado do WebKit antigo (macOS 11–15) para o teste do pdf.js legado:
   apaga os built-ins modernos que o pdf.js 6.5.438 usa e que o WebKit antigo
   não tem, para provar que o build `legacy/` (main + worker) os repõe via
   core-js. `Promise.withResolvers` fica de fora de propósito: o pdf.js 6.5.438
   (legacy incluso) declara Safari 18+ como base e não o polyfilla. */

/** Recursos modernos usados pelo pdf.js 6.5.438 e polyfillados pelo legacy. */
export const BUILTINS_POLIFILLADOS = [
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

/** Apaga os built-ins modernos do processo atual. @returns {string[]} nomes apagados */
export function apagarBuiltinsModernos() {
  for (const [nome] of BUILTINS_POLIFILLADOS) apagarPropriedade(nome);
  return BUILTINS_POLIFILLADOS.map(([nome]) => nome);
}

/** @param {Array<[string, () => unknown]>} [lista] @returns {string[]} built-ins que continuam ausentes */
export function faltando(lista = BUILTINS_POLIFILLADOS) {
  return lista.filter(([, ler]) => typeof ler() !== 'function').map(([nome]) => nome);
}

/** O worker do pdf.js 6.5.438 não usa (nem polyfilla) take/drop de Iterator. */
export const BUILTINS_DO_WORKER = BUILTINS_POLIFILLADOS.filter(([nome]) => nome !== 'Iterator.prototype.take' && nome !== 'Iterator.prototype.drop');
