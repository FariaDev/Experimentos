// @ts-check
/* Onde ficam as matérias (redesenho, fatia 5): na lateral ou, no Minimal, na
   barra das abas. Estado de interface deste computador, como a densidade; não
   entra no `estado.json`. Sem DOM. */
const KEY = 'mesa.nav';

/** @typedef {{layout: 'side'|'minimal', all: boolean}} NavState */

/** @param {unknown} raw texto salvo @returns {NavState}
 * @example navStateOf('{"layout":"minimal"}') // {layout: 'minimal', all: false} */
export function navStateOf(raw) {
  let saved = null;
  try {
    saved = JSON.parse(String(raw || 'null'));
  } catch { /* valor torto = padrão */ }
  return {layout: saved?.layout === 'minimal' ? 'minimal' : 'side', all: saved?.all === true};
}

/** @returns {NavState} */
export function readNavState() {
  try {
    return navStateOf(localStorage.getItem(KEY));
  } catch {
    return navStateOf('');
  }
}

/** @param {Partial<NavState>} patch @returns {NavState} o estado que ficou */
export function writeNavState(patch) {
  const next = {...readNavState(), ...patch};
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch { /* sem armazenamento, vale só nesta execução */ }
  return next;
}
