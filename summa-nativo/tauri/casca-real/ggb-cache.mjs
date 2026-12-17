// @ts-check
/* Cache em disco do applet do GeoGebra por matéria (`<casca>/ggb/<id>.b64`),
   porte de `desk/ggb-cache.cjs` da 1.5.3 sobre os comandos Rust confinados
   `casca_ggb_cache_ler/gravar/apagar`: `written` lembra o último valor
   gravado para não regravar o mesmo base64 a cada persistência; `clear()`
   limpa só a memória e o disco continua legível por `read(id)`. O id é
   conferido aqui e de novo no Rust (formato sem `..` nem separador). */
const FORMATO_ID_CACHE_GGB = 'id [A-Za-z0-9][A-Za-z0-9._-]{0,127} sem ".."';
const REGEX_ID_CACHE_GGB = /^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/;

/** @param {unknown} id @returns {boolean} o id seguro do cache (`ggb/<id>.b64`) */
function idCacheGgbSeguro(id) {
  return typeof id === 'string' && REGEX_ID_CACHE_GGB.test(id) && !id.includes('..');
}

/**
 * Cria o cache do applet sobre o transporte `invoke` do Rust.
 * @param {{invoke: (comando: string, args?: Record<string, unknown>) => Promise<unknown>,
 *   log?: (linha: string) => void}} deps
 * @returns {{persist: (id: string, value: string) => Promise<void>,
 *   read: (id: string) => Promise<string>,
 *   remember: (id: string, value: string) => void,
 *   clear: () => void}}
 */
export function criarCacheGgb({invoke, log = () => {}}) {
  /** @type {Map<string, string>} */
  const written = new Map();
  /** @param {string} id @param {string} value @returns {Promise<void>} */
  async function persist(id, value) {
    if (!id) return;
    if (!value) {
      if (written.has(id)) {
        if (idCacheGgbSeguro(id)) {
          try { await invoke('casca_ggb_cache_apagar', {id}); } catch { /* disco: ficar para trás é inofensivo */ }
        }
        written.delete(id);
      }
      return;
    }
    if (!idCacheGgbSeguro(id)) {
      log(`cache do applet não gravado: recebido id ${JSON.stringify(id)}; esperado ${FORMATO_ID_CACHE_GGB}.`);
      return;
    }
    if (written.get(id) === value) return;
    try {
      await invoke('casca_ggb_cache_gravar', {id, valor: value});
      written.set(id, value);
    } catch (error) {
      log(`cache do applet não gravado: ${error instanceof Error ? error.message : String(error)}`);
    }
  }
  /** @param {string} id @returns {Promise<string>} */
  async function read(id) {
    if (!id || !idCacheGgbSeguro(id)) return '';
    try {
      const text = await invoke('casca_ggb_cache_ler', {id});
      return typeof text === 'string' ? text : '';
    } catch {
      return '';
    }
  }
  return {
    persist,
    read,
    remember: (id, value) => { written.set(id, value); },
    clear: () => { written.clear(); },
  };
}
