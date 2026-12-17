// @ts-check
/* Regressão da fatia 17 (B.11): o syntax check do porte aprova .mjs/.cjs
   limpos (com o embrulho de `return` no topo do .cjs, como o fiel) e
   reprova erro de parse nomeando o arquivo — em árvore temporária
   mínima, pelo caminho público (processo node do script). */
import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdirSync, writeFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {criarDiretorioTemporario} from '../scripts/diretorio-temporario.mjs';

const RAIZ = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const VERIFICADOR = path.join(RAIZ, 'scripts', 'verificar-sintaxe.mjs');

/** @param {import('node:test').TestContext} t @param {Record<string, string>} conteudos relativos à raiz temporária @returns {string} a raiz */
function cenario(t, conteudos) {
  const raiz = criarDiretorioTemporario('sintaxe-cenario-', {t});
  for (const [relativo, texto] of Object.entries(conteudos)) {
    const abs = path.join(raiz, ...relativo.split('/'));
    mkdirSync(path.dirname(abs), {recursive: true});
    writeFileSync(abs, texto);
  }
  return raiz;
}

/** @param {string} raiz */
function rodar(raiz) {
  return spawnSync(process.execPath, [VERIFICADOR, raiz], {encoding: 'utf8'});
}

test('sintaxe: .mjs limpo e .cjs com return no topo saem 0', (t) => {
  const r = rodar(cenario(t, {
    'scripts/bom.mjs': 'export const x = 1;\n',
    'scripts/legado.cjs': 'return 1;\n',
  }));
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /check: sintaxe ok em 2 arquivos\./);
});

test('sintaxe: erro de parse sai 1 e nomeia o arquivo', (t) => {
  const r = rodar(cenario(t, {
    'scripts/bom.mjs': 'export const x = 1;\n',
    'tests/ruim.test.mjs': 'const = ;\n',
  }));
  assert.equal(r.status, 1);
  assert.match(r.stderr, /tests[/\\]ruim\.test\.mjs:/);
  assert.match(r.stderr, /check: 1 arquivo\(s\) com erro de sintaxe\./);
});
