// @ts-check
/* Prova empírica da opção de correção por métricas de fonte: mede no
   WKWebView de sistema a grade inteira com `@font-face` acrescentando
   ascent-override/descent-override/line-gap-override às faces IBM Plex
   Sans/Mono (mesmos woff2 do porte) e compara a caixa de linha com a
   tabela medida na fiel (Chromium). Usa a mesma página/função de sonda
   de sonda-line-height-normal.mjs e o mesmo binário Swift de
   medir-webkit-sonda-lineheight.mjs. Grava
   capturas-line-height-normal/override-webkit.json.
   Uso: node scripts/provar-override-metricas-webkit.mjs [ascent% descent%] */
import {cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

import {fonteSondaLineHeight, montarPaginaSondaLineHeight} from './sonda-line-height-normal.mjs';

const RAIZ_SCRIPTS = path.dirname(fileURLToPath(import.meta.url));
const RAIZ_TAURI = path.join(RAIZ_SCRIPTS, '..');
const SAIDA = path.join(RAIZ_TAURI, 'capturas-line-height-normal');

/** @param {string[]} argv @returns {{ascent: string, descent: string}} */
function lerArgumentos(argv) {
  const ascent = argv[2] || '104.7%';
  const descent = argv[3] || '26.4%';
  if (!/^\d+(\.\d+)?%$/.test(ascent) || !/^\d+(\.\d+)?%$/.test(descent)) {
    throw new Error(`argumentos ascent=${JSON.stringify(ascent)} descent=${JSON.stringify(descent)}; esperado percentuais como "104.7%" "26.4%"`);
  }
  return {ascent, descent};
}

async function principal() {
  const override = lerArgumentos(process.argv);
  const tmp = mkdtempSync(path.join(tmpdir(), 'override-webkit-'));
  try {
    mkdirSync(path.join(tmp, 'fonts'), {recursive: true});
    cpSync(path.join(RAIZ_TAURI, 'casca-real/src/fonts'), path.join(tmp, 'fonts'), {recursive: true});
    const pagina = path.join(tmp, 'probe.html');
    const sonda = path.join(tmp, 'sonda.js');
    const saida = path.join(tmp, 'medicao.json');
    const binSonda = path.join(tmp, 'sonda-bin');
    const faces = {ascent: override.ascent, descent: override.descent, lineGap: '0%'};
    writeFileSync(pagina, montarPaginaSondaLineHeight('fonts', {
      'IBM Plex Sans': faces, 'IBM Plex Mono': faces,
    }));
    writeFileSync(sonda, fonteSondaLineHeight());
    execFileSync('swiftc', ['-parse-as-library', '-o', binSonda, path.join(RAIZ_SCRIPTS, 'sonda-webkit-lineheight.swift')], {
      encoding: 'utf8', timeout: 120000, stdio: ['ignore', 'pipe', 'pipe'],
    });
    execFileSync(binSonda, [pagina, sonda, saida], {encoding: 'utf8', timeout: 120000, stdio: ['ignore', 'pipe', 'pipe']});
    const medicao = JSON.parse(readFileSync(saida, 'utf8'));
    const fiel = JSON.parse(readFileSync(path.join(SAIDA, 'fiel.json'), 'utf8'));
    const base = JSON.parse(readFileSync(path.join(SAIDA, 'porte-webkit.json'), 'utf8'));
    const celulasFiel = /** @type {Array<{familia: string, peso: number, italica: boolean, tamanhoPx: number, caixaAltura: number}>} */ (fiel.celulas);
    const celulasOverride = /** @type {Array<{familia: string, peso: number, italica: boolean, tamanhoPx: number, caixaAltura: number}>} */ (medicao.celulas);
    const celulasBase = /** @type {Array<{familia: string, peso: number, italica: boolean, tamanhoPx: number, caixaAltura: number}>} */ (base.celulas);
    const tokens = [11, 12, 13, 14, 15, 16, 18, 20, 22, 30];
    /** @param {string} familia */
    const comparar = (familia) => {
      const porTamanho = [];
      for (const cf of celulasFiel.filter((c) => c.familia === familia && c.peso === 400 && !c.italica)) {
        const co = celulasOverride.find((c) => c.familia === familia && c.peso === 400 && !c.italica && c.tamanhoPx === cf.tamanhoPx);
        const cb = celulasBase.find((c) => c.familia === familia && c.peso === 400 && !c.italica && c.tamanhoPx === cf.tamanhoPx);
        if (!co || !cb) continue;
        porTamanho.push({
          tamanhoPx: cf.tamanhoPx, fiel: cf.caixaAltura, webkitBase: cb.caixaAltura, webkitOverride: co.caixaAltura,
          alvoArredondado: Math.round(cf.caixaAltura), bateBase: cb.caixaAltura === Math.round(cf.caixaAltura),
          bateOverride: co.caixaAltura === Math.round(cf.caixaAltura),
        });
      }
      return {
        total: porTamanho.length,
        baseAcerta: porTamanho.filter((x) => x.bateBase).length,
        overrideAcerta: porTamanho.filter((x) => x.bateOverride).length,
        tokensBaseAcerta: porTamanho.filter((x) => tokens.includes(x.tamanhoPx) && x.bateBase).length,
        tokensOverrideAcerta: porTamanho.filter((x) => tokens.includes(x.tamanhoPx) && x.bateOverride).length,
        tokensFalhamOverride: porTamanho.filter((x) => tokens.includes(x.tamanhoPx) && !x.bateOverride).map((x) => x.tamanhoPx),
        tamanhos: porTamanho,
      };
    };
    const resultado = {
      data: new Date().toISOString(),
      override,
      userAgent: medicao.userAgent,
      sans: comparar('sans'),
      mono: comparar('mono'),
    };
    writeFileSync(path.join(SAIDA, `override-webkit-${override.ascent.replace('%', '')}-${override.descent.replace('%', '')}.json`), `${JSON.stringify(resultado, null, 2)}\n`);
    for (const familia of ['sans', 'mono']) {
      const r = resultado[familia];
      console.log(`[override ${familia}] ${override.ascent}/${override.descent}: base acerta ${r.baseAcerta}/${r.total} (tokens ${r.tokensBaseAcerta}/10); override acerta ${r.overrideAcerta}/${r.total} (tokens ${r.tokensOverrideAcerta}/10, falham [${r.tokensFalhamOverride.join(',')}])`);
    }
  } finally {
    rmSync(tmp, {recursive: true, force: true});
  }
}

principal().catch((erro) => {
  console.error(`ERRO provar-override-metricas-webkit: ${erro instanceof Error ? erro.message : String(erro)}`);
  process.exitCode = 1;
});
