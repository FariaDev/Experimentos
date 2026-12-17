// @ts-check
/* Fake nomeado para o teste de detecção do polyfill do WebKit antigo:
   sentinelas nativas com nome (funções exportadas, nunca stubs inline) que
   simulam os built-ins presentes no WebKit novo. O polyfill não pode
   substituí-las; se alguma for chamada por engano, lança com nome próprio. */

/** Sentinela nativa de Promise.withResolvers. */
export function withResolversNativo() {
  throw new Error('sentinela nativa: Promise.withResolvers não deveria ser chamado');
}

/** Sentinela nativa de AbortSignal.any. */
export function anyNativo() {
  throw new Error('sentinela nativa: AbortSignal.any não deveria ser chamado');
}

/** Sentinela nativa de ArrayBuffer.prototype.transferToFixedLength. */
export function transferToFixedLengthNativo() {
  throw new Error('sentinela nativa: ArrayBuffer.prototype.transferToFixedLength não deveria ser chamado');
}

/** Built-ins nativos falsos: [nome, sentinela, alvo, chave]. */
export const BUILTINS_NATIVOS = [
  ['Promise.withResolvers', withResolversNativo, Promise, 'withResolvers'],
  ['AbortSignal.any', anyNativo, AbortSignal, 'any'],
  ['ArrayBuffer.prototype.transferToFixedLength', transferToFixedLengthNativo, ArrayBuffer.prototype, 'transferToFixedLength'],
];

/** Instala as três sentinelas com descritor de built-in nativo. @returns {Record<string, Function>} sentinelas instaladas por nome */
export function instalarBuiltinsNativos() {
  /** @type {Record<string, Function>} */
  const instaladas = {};
  for (const [nome, sentinela, alvo, chave] of BUILTINS_NATIVOS) {
    Object.defineProperty(alvo, chave, {value: sentinela, writable: true, configurable: true, enumerable: false});
    instaladas[nome] = sentinela;
  }
  return instaladas;
}
