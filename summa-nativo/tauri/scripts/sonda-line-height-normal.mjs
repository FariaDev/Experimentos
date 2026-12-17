// @ts-check
/* Sonda de `line-height: normal` resolvido por motor (fatia
   line-height-normal, investigação do Sobre r2): a mesma grade de
   famílias × pesos × tamanhos é medida nos dois motores — fiel 1.5.3
   (Electron/Chromium) e WebKit do porte (WKWebView do macOS) — com a
   mesma página de sonda (as `@font-face` de `src/fonts.css` da fiel,
   apontando para os mesmos woff2) e a mesma função de medição (fonte
   única abaixo, injetada por CDP na fiel e por `callAsyncJavaScript`
   no WKWebView). Cada célula devolve a altura da caixa de linha com
   `normal` (elemento de bloco de uma linha, sem padding/borda/margem),
   o `line-height` computado (o WebKit devolve o valor usado em px; o
   Chromium devolve "normal") e as métricas `fontBoundingBoxAscent/
   Descent` do canvas. Uso: ver capturar-153-sonda-lineheight.mjs e
   medir-webkit-sonda-lineheight.mjs. */
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';

/** Famílias da grade: as três pilhas tipográficas da fiel, com os
 *  pesos que o CSS pede (600 do Sans/Mono vem da face 500/600 com
 *  síntese — medir o comportamento real, não a face). */
export const FAMILIAS_SONDA = Object.freeze([
  {
    id: 'sans',
    familia: '"IBM Plex Sans",system-ui,-apple-system,sans-serif',
    pesos: [400, 500, 600],
  },
  {
    id: 'mono',
    familia: '"IBM Plex Mono",ui-monospace,SFMono-Regular,Menlo,"Cascadia Mono",Consolas,"Liberation Mono",monospace',
    pesos: [400, 500, 600],
  },
  {
    id: 'serif',
    familia: '"STIX Two Text","Iowan Old Style",Charter,Georgia,"Times New Roman",serif',
    pesos: [400, 500],
    italica: true,
  },
]);

/** Tamanhos medidos: a escala da fiel (11–30) e meios passos em volta,
 *  para o modelo de arredondamento por métrica ficar visível. */
export const TAMANHOS_SONDA = Object.freeze(
  [6, 7, 8, 9, 10, 11, 11.5, 12, 12.5, 13, 13.5, 14, 14.5, 15, 15.5, 16, 17, 18, 19, 20, 21, 22, 24, 26, 28, 30, 32],
);

/** Faces da página de sonda: as mesmas declarações de
 *  `~/…/ref153/src/fonts.css:9-15` (fiel 1.5.3), com o arquivo woff2. */
export const FACES_FONTE_SONDA = Object.freeze([
  {family: 'IBM Plex Sans', weight: 400, style: 'normal', arquivo: 'IBMPlexSans-Regular.woff2'},
  {family: 'IBM Plex Sans', weight: 500, style: 'normal', arquivo: 'IBMPlexSans-Medium.woff2'},
  {family: 'IBM Plex Sans', weight: 600, style: 'normal', arquivo: 'IBMPlexSans-SemiBold.woff2'},
  {family: 'IBM Plex Mono', weight: 400, style: 'normal', arquivo: 'IBMPlexMono-Regular.woff2'},
  {family: 'IBM Plex Mono', weight: 500, style: 'normal', arquivo: 'IBMPlexMono-Medium.woff2'},
  {family: 'STIX Two Text', weight: '400 700', style: 'normal', arquivo: 'STIXTwoText.woff2'},
  {family: 'STIX Two Text', weight: '400 700', style: 'italic', arquivo: 'STIXTwoText-Italic.woff2'},
]);

/**
 * Monta a página de sonda mínima: as `@font-face` da fiel com a URL
 * base dos woff2 (relativa à página, ex.: "fonts") e um corpo vazio
 * onde a sonda pendura os elementos. Relativa de propósito: a fiel
 * carrega por HTTP loopback (file:// bloqueia fonte por CORS) e o
 * WKWebView por loadFileURL com a pasta da sonda liberada.
 * @param {string} [baseFontes] prefixo de URL da pasta de woff2
 * @returns {string} HTML da página
 */
export function montarPaginaSondaLineHeight(baseFontes = 'fonts', overridePorFamilia = {}) {
  if (typeof baseFontes !== 'string' || baseFontes.trim() === '' || baseFontes.includes('"')) {
    throw new Error(`baseFontes=${JSON.stringify(baseFontes)}; esperado prefixo de URL não vazio sem aspas (ex.: "fonts")`);
  }
  const regras = FACES_FONTE_SONDA.map((face) => {
    const override = overridePorFamilia[face.family];
    const extras = override
      ? `;ascent-override:${override.ascent};descent-override:${override.descent};line-gap-override:${override.lineGap}`
      : '';
    return `@font-face{font-family:"${face.family}";src:url("${baseFontes}/${face.arquivo}") format("woff2");font-weight:${face.weight};font-style:${face.style};font-display:block${extras}}`;
  }).join('\n');
  return `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<title>sonda line-height normal</title>
<style>
${regras}
html,body{margin:0;padding:0;background:#fff}
#sonda-lineheight-normal{position:fixed;left:-99999px;top:0;visibility:hidden;pointer-events:none}
</style>
</head>
<body>
<div id="sonda-lineheight-normal"></div>
</body>
</html>
`;
}

/** A função de medição, como fonte: a mesma string roda nos dois
 *  motores (CDP na fiel, callAsyncJavaScript no WKWebView). A grade
 *  entra embutida para a função ser autônoma. */
export function fonteSondaLineHeight() {
  const grade = JSON.stringify({
    familias: FAMILIAS_SONDA.map((f) => ({id: f.id, familia: f.familia, pesos: f.pesos, italica: Boolean(f.italica)})),
    tamanhos: TAMANHOS_SONDA,
  });
  return `(async () => {
  const grade = ${grade};
  const arredondar = (n) => Math.round(n * 10000) / 10000;
  if (document.fonts && document.fonts.ready) {
    try { await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 6000))]); } catch (e) {}
  }
  /* As faces só carregam quando algum texto as pede: força o carregamento
     de todas as faces da grade ANTES da primeira medição, senão a primeira
     passada mede a fonte de reserva. */
  for (const familia of grade.familias) {
    const curta = familia.familia.split(',')[0];
    for (const peso of familia.pesos) {
      for (const italica of (familia.italica ? [false, true] : [false])) {
        const consulta = (italica ? 'italic ' : '') + peso + ' 16px ' + curta;
        try { await Promise.race([document.fonts.load(consulta), new Promise((r) => setTimeout(r, 4000))]); } catch (e) {}
      }
    }
  }
  if (document.fonts && document.fonts.ready) {
    try { await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 6000))]); } catch (e) {}
  }
  const raiz = document.getElementById('sonda-lineheight-normal') || document.body;
  const tela = document.createElement('canvas');
  const ctx = tela.getContext('2d');
  const celulas = [];
  for (const familia of grade.familias) {
    for (const peso of familia.pesos) {
      for (const italica of (familia.italica ? [false, true] : [false])) {
        for (const tamanhoPx of grade.tamanhos) {
          const el = document.createElement('div');
          el.style.cssText = 'display:block;margin:0;padding:0;border:0;box-sizing:content-box;'
            + 'width:max-content;white-space:nowrap;line-height:normal;'
            + 'font-family:' + familia.familia + ';font-weight:' + peso + ';'
            + 'font-style:' + (italica ? 'italic' : 'normal') + ';'
            + 'font-size:' + tamanhoPx + 'px;';
          el.textContent = 'Summa ág Hxg çÇ 012';
          raiz.appendChild(el);
          const caixa = el.getBoundingClientRect();
          const cs = getComputedStyle(el);
          let canvas = null;
          try {
            ctx.font = (italica ? 'italic ' : '') + peso + ' ' + tamanhoPx + 'px ' + familia.familia.split(',')[0];
            const m = ctx.measureText('Hxg');
            canvas = {
              largura: arredondar(m.width),
              subida: typeof m.fontBoundingBoxAscent === 'number' ? arredondar(m.fontBoundingBoxAscent) : null,
              descida: typeof m.fontBoundingBoxDescent === 'number' ? arredondar(m.fontBoundingBoxDescent) : null,
            };
          } catch (e) { canvas = {erro: String(e)}; }
          celulas.push({
            familia: familia.id,
            peso,
            italica,
            tamanhoPx,
            caixaAltura: arredondar(caixa.height),
            caixaLargura: arredondar(caixa.width),
            computedLineHeight: cs.lineHeight,
            computedFontSize: cs.fontSize,
            computedFontFamily: cs.fontFamily,
            canvas,
          });
          el.remove();
        }
      }
    }
  }
  const carregadas = [];
  if (document.fonts && document.fonts.forEach) {
    document.fonts.forEach((f) => carregadas.push(f.family + '|' + f.weight + '|' + f.style + '|' + f.status));
  }
  return {
    titulo: document.title,
    userAgent: navigator.userAgent,
    devicePixelRatio: window.devicePixelRatio,
    locale: navigator.language || '',
    fontesStatus: document.fonts ? document.fonts.status : '',
    fontesCarregadas: carregadas,
    celulas,
  };
})()`;
}

/** SHA-256 de cada woff2 da sonda nos dois lados (fiel ref153 × porte
 *  casca-real), para o relatório provar que a página mede os mesmos
 *  bytes nos dois motores.
 *  @param {string} dirFiel pasta woff2 da fiel
 *  @param {string} dirPorte pasta woff2 do porte
 *  @returns {Array<{arquivo: string, fiel: string, porte: string, iguais: boolean}>}
 */
export function hashesDasFontes(dirFiel, dirPorte) {
  return FACES_FONTE_SONDA
    .map((face) => face.arquivo)
    .filter((arquivo, i, lista) => lista.indexOf(arquivo) === i)
    .map((arquivo) => {
      const hash = (dir) => {
        try {
          return createHash('sha256').update(readFileSync(`${dir}/${arquivo}`)).digest('hex');
        } catch {
          return 'AUSENTE';
        }
      };
      const fiel = hash(dirFiel);
      const porte = hash(dirPorte);
      return {arquivo, fiel, porte, iguais: fiel === porte && fiel !== 'AUSENTE'};
    });
}
