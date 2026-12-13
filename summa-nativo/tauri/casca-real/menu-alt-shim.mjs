// @ts-check
/* Barra do menu com Alt no Windows/Linux (B.11 N36), porte do
   `autoHideMenuBar` da 1.5.3 (`desk-menu.cjs:122` + `main.cjs:181`):
   no Electron a barra nascia escondida fora do macOS e o Alt alternava
   mostrar/esconder, com os accelerators valendo com ela escondida. O
   Tauri não entrega teclado ao Rust (`WindowEvent` sem variante de
   tecla), então quem escuta o Alt é este `keydown` do webview e quem
   decide e aplica é o comando `casca_menu_alternar` do Rust (função
   pura `proximo_menu_visivel` em `src-tauri/src/menu.rs`). Aqui só o
   recorte do evento: tecla Alt sem repetição (segurar o Alt não fica
   piscando a barra); qualquer outra tecla nem chega ao comando. */

const TECLA_MENU_ALT = 'Alt';

/**
 * Diz se o evento de teclado é o Alt solto (sem repetição de segurar).
 * @param {unknown} evento o KeyboardEvent (ou falso equivalente)
 * @returns {boolean}
 * @example ehAltSemRepetir({key: 'Alt', repeat: false}) // true
 */
export function ehAltSemRepetir(evento) {
  if (!evento || typeof evento !== 'object') return false;
  const teclado = /** @type {{key?: unknown, repeat?: unknown}} */ (evento);
  return teclado.key === TECLA_MENU_ALT && teclado.repeat !== true;
}

/**
 * Liga o `keydown` do Alt ao comando do Rust. Sem
 * `addEventListener` no alvo (teste Node, contexto mínimo), vira stub
 * nomeado como o resto do shim — nunca silêncio, nunca exceção no boot.
 * @param {{
 *   invocar: (comando: string, args: Record<string, unknown>) => Promise<any>,
 *   alvo: {addEventListener?: unknown} | null | undefined,
 *   registrarReal?: (nome: string, detalhe: unknown) => void,
 *   registrarChamada?: (nome: string, detalhe: unknown) => void,
 * }} deps
 * @returns {boolean} true quando a escuta foi registrada
 * @example instalarMenuAlt({invocar: invoke, alvo: window, registrarReal});
 */
export function instalarMenuAlt(deps) {
  const alvo = deps.alvo;
  if (!alvo || typeof alvo.addEventListener !== 'function') {
    deps.registrarChamada?.('menuAlt', 'STUB sem addEventListener: Alt sem escuta até o boot no webview');
    return false;
  }
  /** @param {{key?: unknown, repeat?: unknown}} evento */
  const tratarKeydownMenuAlt = (evento) => {
    if (!ehAltSemRepetir(evento)) return;
    void deps.invocar('casca_menu_alternar', {tecla: TECLA_MENU_ALT})
      .then((visivel) => deps.registrarReal?.('menuAlt', `visivel=${visivel}`))
      .catch((erro) => deps.registrarChamada?.('menuAlt', `falha ao alternar o menu com Alt: ${erro}`));
  };
  alvo.addEventListener('keydown', tratarKeydownMenuAlt);
  return true;
}
