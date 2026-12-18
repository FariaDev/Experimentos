// @ts-check
/* Teste do verificador de sintaxe do dist (scripts/verificar-sintaxe-dist.mjs)
   com dists falsos: prova que cada recurso pós-Safari 16.0 do catálogo é
   detectado num chunk de `assets/`, que JS até Safari 16.0 passa, que o
   pdf.js fica fora do escopo e que o shim embutido em casca.html e os demais
   scripts inline de HTML entram na análise. Roda no `npm test` sem build; a
   varredura do dist real é o passo próprio `npm run test:sintaxe-dist`. */
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import {fileURLToPath} from 'node:url';

import {RECURSOS} from '../scripts/verificar-sintaxe-dist.mjs';
import {AMOSTRAS_POR_RECURSO, AMOSTRA_LIMPA} from '../testes-fakes/fake-sintaxe-safari16.mjs';

const RAIZ = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const VERIFICADOR = path.join(RAIZ, 'scripts', 'verificar-sintaxe-dist.mjs');

/**
 * Cria um dist falso em tmp e roda o verificador por CLI.
 * @param {Record<string, string>} arquivos relativos ao dist
 * @returns {{status: number | null, saida: string, remover: () => void}}
 */
function rodarFake(arquivos) {
  const raiz = fs.mkdtempSync(path.join(os.tmpdir(), 'summa-sintaxe-dist-'));
  for (const [relativo, texto] of Object.entries(arquivos)) {
    const abs = path.join(raiz, ...relativo.split('/'));
    fs.mkdirSync(path.dirname(abs), {recursive: true});
    fs.writeFileSync(abs, texto);
  }
  const r = spawnSync(process.execPath, [VERIFICADOR, raiz], {cwd: RAIZ, encoding: 'utf8', timeout: 30000});
  return {status: r.status, saida: `${r.stdout}\n${r.stderr}`, remover: () => fs.rmSync(raiz, {recursive: true, force: true})};
}

test('sintaxe-dist: o catálogo e as amostras falsas cobrem os mesmos recursos', () => {
  const idsCatalogo = RECURSOS.map((r) => r.id).sort();
  const idsAmostras = Object.keys(AMOSTRAS_POR_RECURSO).sort();
  assert.deepEqual(idsAmostras, idsCatalogo);
  for (const id of idsCatalogo) assert.ok(AMOSTRAS_POR_RECURSO[id].length > 0, `sem amostra fake para ${id}`);
});

test('sintaxe-dist: fake de cada recurso pós-Safari 16.0 reprova nomeando recurso e arquivo', () => {
  for (const [id, amostras] of Object.entries(AMOSTRAS_POR_RECURSO)) {
    for (const [indice, codigo] of amostras.entries()) {
      const relativo = `assets/app-${id}-${indice}.js`;
      const r = rodarFake({[relativo]: codigo});
      try {
        assert.equal(r.status, 1, `${id}#${indice} deveria reprovar; saída:\n${r.saida}`);
        assert.match(r.saida, new RegExp(`\\[${id}\\]`), `${id}#${indice} não nomeou o recurso:\n${r.saida}`);
        assert.match(r.saida, new RegExp(`${relativo.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}:\\d+:`), `${id}#${indice} não apontou arquivo:linha:\n${r.saida}`);
      } finally {
        r.remover();
      }
    }
  }
});

test('sintaxe-dist: dist falso só com sintaxe até Safari 16.0 sai 0', () => {
  const r = rodarFake({
    'assets/app.js': AMOSTRA_LIMPA,
    'index.html': '<script type="module" src="./assets/app.js"></script>',
  });
  try {
    assert.equal(r.status, 0, r.saida);
    assert.match(r.saida, /test:sintaxe-dist: ok/);
  } finally {
    r.remover();
  }
});

test('sintaxe-dist: pdf.js fica fora do escopo e shim de casca.html com sintaxe válida passa', () => {
  const moderno = 'class Pdf {\n  static {\n    globalThis.pdf = 1;\n  }\n}\nconst r = /(?<=a)b/;\n';
  const r = rodarFake({
    'assets/app.js': AMOSTRA_LIMPA,
    'assets/pdf-chunk.js': `${moderno}export const WorkerMessageHandler = 1;\n`,
    'pdfjs-dist/build/pdf.mjs': moderno,
    'pdfjs-worker/pdf.worker.legacy.mjs': moderno,
    'casca.html': [
      '<html><body>',
      '<script>(function(){var l=location.search;})();</script>',
      '<script>',
      '/* Shim da casca embutido (gerado de casca-real/shim-boot.mjs): clássico. */',
      '(() => {',
      '  class Shim { campo = 1; }',
      '})();',
      '</script>',
      '</body></html>',
    ].join('\n'),
  });
  try {
    assert.equal(r.status, 0, r.saida);
    assert.match(r.saida, /test:sintaxe-dist: ok/);
  } finally {
    r.remover();
  }
});

test('sintaxe-dist: shim de casca.html também é conferido contra bloco estático de classe', () => {
  const r = rodarFake({
    'casca.html': [
      '<html><body>',
      '<script>',
      '/* Shim da casca embutido (gerado de casca-real/shim-boot.mjs): clássico. */',
      '(() => {',
      '  class Shim { static { globalThis.shim = 1; } }',
      '})();',
      '</script>',
      '</body></html>',
    ].join('\n'),
  });
  try {
    assert.equal(r.status, 1, r.saida);
    assert.match(r.saida, /casca\.html \(script inline\):5:/, r.saida);
    assert.match(r.saida, /\[bloco-estatico-classe\]/, r.saida);
  } finally {
    r.remover();
  }
});

test('sintaxe-dist: lookbehind plantado no shim de casca.html é pego', () => {
  for (const plantado of ['const r = /(?<=a)b/;', 'const r = new RegExp("(?<!a)b");']) {
    const r = rodarFake({
      'casca.html': [
        '<html><body>',
        '<script>',
        '/* Shim da casca embutido (gerado de casca-real/shim-boot.mjs): clássico. */',
        '(() => {',
        `  ${plantado}`,
        '})();',
        '</script>',
        '</body></html>',
      ].join('\n'),
    });
    try {
      assert.equal(r.status, 1, `lookbehind no shim não foi pego (${plantado}):\n${r.saida}`);
      assert.match(r.saida, /casca\.html \(script inline\):5:/, r.saida);
      assert.match(r.saida, /\[regex-lookbehind\]/, r.saida);
    } finally {
      r.remover();
    }
  }
});

test('sintaxe-dist: lookbehind em new RegExp com parte dinâmica não é falso positivo', () => {
  const r = rodarFake({
    'assets/app.js': 'export const suporta = (() => {\n  try {\n    return !!new RegExp("(?<=1)(?<!1)" + navigator.userAgent);\n  } catch {\n    return false;\n  }\n})();\n',
  });
  try {
    assert.equal(r.status, 0, r.saida);
    assert.match(r.saida, /test:sintaxe-dist: ok/);
  } finally {
    r.remover();
  }
});

test('sintaxe-dist: script inline de HTML fora do shim entra na análise', () => {
  const r = rodarFake({
    'ggb.html': '<html><body>\n<script>\nconst r = /(?<=a)b/;\n</script>\n</body></html>\n',
  });
  try {
    assert.equal(r.status, 1, r.saida);
    assert.match(r.saida, /ggb\.html \(script inline\):3:/);
    assert.match(r.saida, /\[regex-lookbehind\]/);
  } finally {
    r.remover();
  }
});
