// @ts-check
/* Pulo explícito de casos de janela no CI (fatia suite-mac-ci): só casos
   marcados com `exigeAcessibilidade` ficam de fora quando SUMMA_TESTE_CI=1;
   localmente nada é pulado e os critérios dos casos não mudam. */

/**
 * Motivo para pular o caso no CI, ou null quando ele deve rodar.
 * @param {{exigeAcessibilidade?: string}} caso
 * @param {boolean} ci
 * @returns {string|null}
 */
export function motivoPuloNoCi(caso, ci) {
  if (!ci) return null;
  const motivo = caso.exigeAcessibilidade?.trim();
  if (!motivo) return null;
  return `pulado no CI (SUMMA_TESTE_CI=1): ${motivo}`;
}
