// @ts-check
/* B.11 fatia 15: gestos do leitor (zoom ⌘=/Ctrl+roda, página escura,
   girar, sumário/outline). Contratos de fonte da costura de prova:
   o Rust aceita o modo "leitor" em lado_prova_de e o shim despacha a
   sonda sondaLeitor15 publicando os marcos de cada gesto. O gesto real
   se prova no WKWebView e no Electron fiel pelos scripts da fatia
   (provar-tauri-b11f15.mjs, capturar-153-b11f15.mjs). */
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const RAIZ = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const ler = (/** @type {string} */ relativo) => readFileSync(path.join(RAIZ, relativo), 'utf8');

test('sonda de prova leitor: o Rust aceita o modo e o shim despacha a sondaLeitor15', () => {
  const janelaRs = ler('src-tauri/src/janela.rs');
  assert.match(janelaRs, /\| "leitor"( \| "leitor-sel")?( \| "acess16")?( \| "d2d3")?( \| "exportpend")?( \| "fimpar" \| "histpar" \| "notaguard" \| "notapar")?( \| "openimagepar")?( \| "attachpar")?( \| "attachparimg")?( \| "backuppar")?( \| "minipend")?( \| "quadropend")?( \| "phonepop")?( \| "estrutura")?( \| "pdfescala")?( \| "ladoestrutura")?( \| "mesaestrutura")?( \| "mesacorrecao")?/, 'lado_prova_de aceita o modo leitor');
  const shim = ler('casca-real/shim-boot.mjs');
  assert.match(shim, /if \(modo === 'leitor'\)/, 'a sonda despacha o modo leitor');
  assert.ok(shim.includes('sondaLeitor15'), 'a sonda se registra como sondaLeitor15');
  for (const marco of [
    'zoom-tecla-ok', 'zoom-tecla-volta-ok',
    'zoom-roda-ok', 'zoom-roda-volta-ok',
    'escura-ok', 'escura-volta-ok',
    'sumario-ok', 'girar-ok',
  ]) {
    assert.ok(shim.includes(marco), `marco ${marco} presente`);
  }
});

test('sonda do sumário aceita a página 12 e a 2 (salto pelo outline)', () => {
  const shim = ler('casca-real/shim-boot.mjs');
  assert.match(
    shim,
    /paginaDe\(\) === '12' \|\| paginaDe\(\) === '2'/,
    'a espera do salto aceita p.12 ou p.2',
  );
});
