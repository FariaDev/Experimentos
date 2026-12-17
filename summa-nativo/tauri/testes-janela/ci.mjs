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

/**
 * Ativa a janela do app no início do caso no CI. O runner não deixa a janela
 * em primeiro plano e o WKWebView suspende requestAnimationFrame; sem ativar
 * (o mesmo `ativar-app.swift` que `fotografar` já chama), `primeira_pagina_pdf`
 * — que sai depois de dois rAF — nunca chega. Repete até o app do pid
 * aparecer no NSRunningApplication e o script confirmar ("ativado ...").
 * Localmente (ci=false) não executa nada: os casos locais continuam iguais.
 * @param {number|undefined} pid
 * @param {{ci: boolean, rodar: (pid: number) => Promise<{stdout: string}>, dormir: (ms: number) => Promise<void>, tentativas?: number, esperaMs?: number}} opcoes
 * @returns {Promise<boolean>}
 */
export async function ativarAppNoInicio(pid, {ci, rodar, dormir, tentativas = 10, esperaMs = 200}) {
  if (!ci || typeof pid !== 'number') return false;
  for (let tentativa = 0; tentativa < tentativas; tentativa++) {
    try {
      const {stdout} = await rodar(pid);
      if (String(stdout ?? '').includes('ativado')) return true;
    } catch { /* app ainda não registrado no LaunchServices: tenta de novo */ }
    if (tentativa + 1 < tentativas) await dormir(esperaMs);
  }
  return false;
}
