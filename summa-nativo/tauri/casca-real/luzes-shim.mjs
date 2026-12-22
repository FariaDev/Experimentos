// @ts-check
/* Onde ficam os três botões da janela no macOS (redesenho, fatia 5). */

/**
 * @typedef {{x: number, y: number, passo?: number}} PontoDasLuzes
 *   `x` do primeiro botão, `y` do centro, em px da janela; `passo` é a
 *   distância entre eles (ausente = a do sistema).
 */

/**
 * O centro da faixa em que os botões caem: sobre a lateral, ou antes da
 * primeira aba no Minimal. Na lateral de 62px os três só cabem mais juntos.
 * @param {{largura: number, primeiraVez?: boolean, mini?: boolean, minimal?: boolean, tutorInteiro?: boolean}} janela
 * @returns {PontoDasLuzes}
 * @example pontoDasLuzes({largura: 1440}) // {x: 20, y: 26}
 */
export function pontoDasLuzes({largura, primeiraVez = false, mini = false, minimal = false, tutorInteiro = false}) {
  if (primeiraVez) return {x: 14, y: 22};
  if (mini) return {x: 14, y: 23};
  if (minimal) return tutorInteiro ? {x: 16, y: 33} : {x: 24, y: 36};
  return largura <= 900 ? {x: 4, y: 22, passo: 20} : {x: 20, y: 26};
}
