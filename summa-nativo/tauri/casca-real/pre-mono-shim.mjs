// @ts-check
/* Correções do bloco pre/código/KaTeX da mesa do tutor (fatia
   tutor-pre-mono) que só valem no WebKit (WKWebView no macOS, WebKitGTK no
   Linux): no Windows o porte roda em WebView2 (Chromium, o mesmo motor da
   fiel) e os overrides não podem entrar. O gate é pela plataforma resolvida
   (`plataformaAtual()` de shim-boot.mjs → `resolverPlataforma`). */
import {absolutizarUrlsFonte} from './apoio-shim.mjs';

/**
 * Diz se a plataforma usa o motor WebKit que precisa dos overrides de
 * pré/código/KaTeX: `win32` fica fora (WebView2/Chromium).
 * @param {string} plataforma resultado de `plataformaAtual()` (`darwin`, `linux` ou `win32`)
 * @returns {boolean} `true` em darwin/linux; `false` em win32
 */
export function plataformaUsaCorrecoesWebKit(plataforma) {
  if (typeof plataforma !== 'string' || plataforma.trim() === '') {
    throw new Error(`plataforma=${JSON.stringify(plataforma)}; esperado 'darwin', 'linux' ou 'win32'`);
  }
  return plataforma !== 'win32';
}

/**
 * Face 600 do IBM Plex Mono: o fonts.css da fiel declara 400 Regular e 500
 * Medium; `[data-hl=kw]` pede 600. No Chromium da fiel o 600 usa a Medium
 * com negrito sintético sem mudar o avanço (45px em `const`); no WebKit o
 * negrito sintético alarga o avanço para 47,083px. Declarar a face 600 com
 * a mesma Medium remove a síntese e o avanço volta aos 45px medidos na
 * fiel; a espessura do traço é ajustada em `aplicarEstiloPreMono`.
 * @param {Document} documento
 * @param {(metodo: string, detalhe?: unknown) => void} registrarReal
 */
export function aplicarFonteMonoPeso600(documento, registrarReal = () => {}) {
  if (!documento || !documento.head) return;
  if (documento.getElementById('shim-fonte-mono-600')) return;
  let regra = '';
  for (const folha of Array.from(documento.styleSheets || [])) {
    let regras = [];
    try { regras = Array.from(folha.cssRules || []); } catch { continue; }
    for (const item of regras) {
      if (typeof CSSFontFaceRule === 'undefined' || !(item instanceof CSSFontFaceRule)) continue;
      const familia = String(item.style.getPropertyValue('font-family')).replace(/["']/g, '').trim();
      if (familia.toLowerCase() !== 'ibm plex mono') continue;
      if (String(item.style.getPropertyValue('font-weight')).trim() !== '500') continue;
      const src = absolutizarUrlsFonte(item.style.getPropertyValue('src'), String(folha.href || ''));
      regra = `@font-face{font-family:"IBM Plex Mono";src:${src};font-weight:600;font-style:normal;font-display:swap}`;
      break;
    }
    if (regra) break;
  }
  if (!regra) {
    registrarReal('fonteMono600', 'face 500 do IBM Plex Mono não achada nas folhas; nada aplicado');
    return;
  }
  const estilo = documento.createElement('style');
  estilo.id = 'shim-fonte-mono-600';
  estilo.textContent = regra;
  documento.head.appendChild(estilo);
  registrarReal('fonteMono600', 'face 600 do IBM Plex Mono declarada com a fonte Medium');
}

/**
 * Overrides do bloco pre/código/KaTeX medidos no par travado (fiel 1.5.3 ×
 * porte, claro e escuro):
 *  - `pre`: a fiel deixa o `pre` com o `monospace` padrão do Chromium
 *    (Menlo no macOS) como strut e o `code` filho com a IBM Plex Mono,
 *    ambos com line-height 1.55 (23,25px computado); a linha usada mede
 *    23,75px porque as métricas do strut Menlo e da caixa Plex Mono se
 *    somam no line box do Blink. No WebKit o `monospace` padrão é Courier
 *    New e a linha usada é 23,682px (medido; fixar `Menlo, monospace`
 *    sozinho não muda o usado — 23,682px). Fixar a família Plex Mono no
 *    `pre` iguala strut e `code` e o line-height 23,75px medido reproduz
 *    a caixa de 71,5px da fiel (a família não é a causa raiz sozinha; o
 *    usado 23,75px é o valor medido que o WebKit precisa declarar).
 *  - token `[data-hl=kw]`: a face 600 com a Medium (sem negrito sintético)
 *    devolve o avanço de 45px, mas fica mais fina que a fiel (o Chromium
 *    sintetiza negrito sobre a Medium). `-webkit-text-stroke:0.5px`
 *    (medido em área de tinta e largura média do traço: 758,7px²/4,43px
 *    contra 757px²/4,37px da fiel em WKWebView) devolve a espessura sem
 *    mudar o avanço.
 *  - KaTeX: os paddings fracionários de 0,296875px/0,1015625px foram
 *    removidos na rodada 2; sem eles o resíduo máximo do KaTeX é 0,2734px
 *    e a cascata até o bloco de código é 0,4453px (≤ 1px), dentro do
 *    critério de 2px do Duet.
 * @param {Document} documento
 * @param {(metodo: string, detalhe?: unknown) => void} registrarReal
 */
export function aplicarEstiloPreMono(documento, registrarReal = () => {}) {
  if (!documento || !documento.head) return;
  if (documento.getElementById('shim-pre-mono')) return;
  const estilo = documento.createElement('style');
  estilo.id = 'shim-pre-mono';
  estilo.textContent = '.message pre,.message .codeblock pre{font-family:var(--font-mono);line-height:23.75px}'
    + '.message [data-hl="kw"]{-webkit-text-stroke:0.5px currentColor}';
  documento.head.appendChild(estilo);
  registrarReal('preMono', 'override de pre/código aplicado (pre Plex Mono/23,75px; kw text-stroke 0,5px; sem paddings KaTeX)');
}

/**
 * Aplica as correções de pré/código/KaTeX só quando a plataforma pede WebKit:
 * em `win32` (WebView2/Chromium) nenhum `<style>` é inserido.
 * @param {Document} documento
 * @param {string} plataforma resultado de `plataformaAtual()`
 * @param {(metodo: string, detalhe?: unknown) => void} registrarReal
 * @returns {boolean} `true` se aplicou; `false` quando pulado pela plataforma
 */
export function aplicarCorrecoesPreMonoWebKit(documento, plataforma, registrarReal = () => {}) {
  if (!plataformaUsaCorrecoesWebKit(plataforma)) return false;
  aplicarFonteMonoPeso600(documento, registrarReal);
  aplicarEstiloPreMono(documento, registrarReal);
  return true;
}
