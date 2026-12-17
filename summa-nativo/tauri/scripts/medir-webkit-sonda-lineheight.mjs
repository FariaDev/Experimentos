// @ts-check
/* Sonda de `line-height: normal` — lado WebKit (porte). O mecanismo de
   sonda do porte sem editar `casca-real/` (modo de prova + kept JSON)
   não carrega página arbitrária; esta sonda roda o WKWebView de sistema
   do macOS (o mesmo framework que o porte liga em runtime) com a MESMA
   página mínima e a MESMA função de medição da fiel
   (scripts/sonda-line-height-normal.mjs), com os woff2 do porte
   (`casca-real/src/fonts`, hash comparado com a fiel). A âncora ao
   porte real é conferida no analisar-line-height-normal.mjs contra as
   alturas versionadas dos despejos `capturas-*`. Grava
   capturas-line-height-normal/porte-webkit.json.
   Uso: node scripts/medir-webkit-sonda-lineheight.mjs */
import {cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

import {
  FAMILIAS_SONDA, TAMANHOS_SONDA, fonteSondaLineHeight, hashesDasFontes,
  montarPaginaSondaLineHeight,
} from './sonda-line-height-normal.mjs';

const RAIZ_SCRIPTS = path.dirname(fileURLToPath(import.meta.url));
const RAIZ_TAURI = path.join(RAIZ_SCRIPTS, '..');
const REF = process.env.SUMMA153_REF_DESK
  || path.join(process.env.HOME || '', 'Library/Caches/summa-nativo/ref153');
const SAIDA = path.join(RAIZ_TAURI, 'capturas-line-height-normal');

/** @returns {number} total de células esperadas da grade */
function totalDeCelulas() {
  let total = 0;
  for (const familia of FAMILIAS_SONDA) {
    total += familia.pesos.length * (familia.italica ? 2 : 1) * TAMANHOS_SONDA.length;
  }
  return total;
}

/** @param {unknown} medicao @param {number} esperadas */
function validarMedicao(medicao, esperadas) {
  if (!medicao || typeof medicao !== 'object') {
    throw new Error(`sonda WebKit vazia: recebido ${JSON.stringify(medicao)}; esperado objeto {celulas}`);
  }
  const celulas = /** @type {{celulas?: Array<{caixaAltura?: number}>}} */ (medicao).celulas;
  if (!Array.isArray(celulas) || celulas.length !== esperadas) {
    throw new Error(`sonda WebKit com ${Array.isArray(celulas) ? celulas.length : JSON.stringify(celulas)} células; esperado ${esperadas}`);
  }
  const ruins = celulas.filter((c) => !(Number(c.caixaAltura) > 0));
  if (ruins.length) {
    throw new Error(`sonda WebKit com ${ruins.length} células sem altura; primeira: ${JSON.stringify(ruins[0])}`);
  }
}

async function principal() {
  const dirPorteFontes = path.join(RAIZ_TAURI, 'casca-real/src/fonts');
  if (!existsSync(path.join(dirPorteFontes, 'IBMPlexSans-Regular.woff2'))) {
    throw new Error(`woff2 do porte ausente em ${dirPorteFontes}; esperado casca-real/src/fonts`);
  }
  const tmp = mkdtempSync(path.join(tmpdir(), 'sonda-webkit-lineheight-'));
  try {
    mkdirSync(path.join(tmp, 'fonts'), {recursive: true});
    cpSync(dirPorteFontes, path.join(tmp, 'fonts'), {recursive: true});
    const pagina = path.join(tmp, 'probe.html');
    const sonda = path.join(tmp, 'sonda.js');
    const saida = path.join(tmp, 'medicao.json');
    const binSonda = path.join(tmp, 'sonda-webkit-lineheight-bin');
    writeFileSync(pagina, montarPaginaSondaLineHeight('fonts'));
    writeFileSync(sonda, fonteSondaLineHeight());
    execFileSync('swiftc', ['-parse-as-library', '-o', binSonda, path.join(RAIZ_SCRIPTS, 'sonda-webkit-lineheight.swift')], {
      encoding: 'utf8', timeout: 120000, stdio: ['ignore', 'pipe', 'pipe'],
    });
    execFileSync(binSonda, [pagina, sonda, saida], {
      encoding: 'utf8', timeout: 120000, stdio: ['ignore', 'pipe', 'pipe'],
    });
    const medicao = JSON.parse(readFileSync(saida, 'utf8'));
    validarMedicao(medicao, totalDeCelulas());
    const macos = execFileSync('sw_vers', ['-productVersion'], {encoding: 'utf8'}).trim();
    const webkit = execFileSync('/usr/libexec/PlistBuddy', [
      '-c', 'Print :CFBundleVersion', '/System/Library/Frameworks/WebKit.framework/Resources/Info.plist',
    ], {encoding: 'utf8'}).trim();
    const final = {
      ...medicao,
      macos,
      webkitBundleVersion: webkit,
      hashesFontes: hashesDasFontes(path.join(REF, 'src/fonts'), dirPorteFontes),
    };
    mkdirSync(SAIDA, {recursive: true});
    const destino = path.join(SAIDA, 'porte-webkit.json');
    writeFileSync(destino, `${JSON.stringify(final, null, 2)}\n`);
    const celulas = /** @type {Array<{familia: string, peso: number, italica: boolean, tamanhoPx: number, caixaAltura: number, computedLineHeight: string}>} */ (final.celulas);
    const exemplo = celulas.find((c) => c.familia === 'sans' && c.peso === 400 && !c.italica && c.tamanhoPx === 12);
    console.log(`[webkit] ${celulas.length} células; exemplo sans 400 12px: caixa=${exemplo?.caixaAltura} computed=${JSON.stringify(exemplo?.computedLineHeight)} UA=${final.userAgent}`);
    console.log(`[webkit] macOS=${macos} WebKit=${webkit}; gravado em ${destino}`);
  } finally {
    rmSync(tmp, {recursive: true, force: true});
  }
}

principal().catch((erro) => {
  console.error(`ERRO medir-webkit-sonda-lineheight: ${erro instanceof Error ? erro.message : String(erro)}`);
  process.exitCode = 1;
});
