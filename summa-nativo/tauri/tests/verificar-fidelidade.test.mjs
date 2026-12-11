// @ts-check
/* Regressão da fatia 17 (B.11): o verificador de fidelidade do renderer
   aprova a árvore idêntica ao manifesto e reprova byte trocado, arquivo
   sumido e arquivo extra — cada caso numa árvore temporária mínima,
   pelo caminho público (processo node do script). */
import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {mkdirSync, mkdtempSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const RAIZ = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const VERIFICADOR = path.join(RAIZ, 'scripts', 'verificar-fidelidade-renderer.mjs');

/** @param {Record<string, string>} conteudos @returns {{alvo: string, manifesto: string}} */
function cenario(conteudos) {
  const alvo = mkdtempSync(path.join(tmpdir(), 'fidelidade-alvo-'));
  const arquivos = {};
  for (const [relativo, texto] of Object.entries(conteudos)) {
    const abs = path.join(alvo, ...relativo.split('/'));
    mkdirSync(path.dirname(abs), {recursive: true});
    writeFileSync(abs, texto);
    arquivos[relativo] = {sha256: createHash('sha256').update(texto).digest('hex'), bytes: Buffer.byteLength(texto)};
  }
  const manifesto = path.join(mkdtempSync(path.join(tmpdir(), 'fidelidade-manifesto-')), 'manifesto.json');
  writeFileSync(manifesto, JSON.stringify({arquivos}));
  return {alvo, manifesto};
}

/** @param {{alvo: string, manifesto: string}} c */
function rodar(c) {
  return spawnSync(process.execPath, [VERIFICADOR, c.alvo, c.manifesto], {encoding: 'utf8'});
}

test('fidelidade: árvore igual ao manifesto sai 0', () => {
  const r = rodar(cenario({'a.mjs': 'export const x = 1;\n', 'sub/b.css': 'corpo {}\n'}));
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /verify:fidelidade: ok/);
});

test('fidelidade: um byte trocado sai 1 e nomeia o arquivo', () => {
  const c = cenario({'a.mjs': 'export const x = 1;\n'});
  writeFileSync(path.join(c.alvo, 'a.mjs'), 'export const x = 2;\n');
  const r = rodar(c);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /a\.mjs: sha256 .* != esperado/);
});

test('fidelidade: arquivo sumido e arquivo extra saem 1 nomeando ambos', () => {
  const c = cenario({'a.mjs': 'um\n', 'b.mjs': 'dois\n'});
  rmSync(path.join(c.alvo, 'b.mjs'));
  writeFileSync(path.join(c.alvo, 'extra.mjs'), 'sobra\n');
  const r = rodar(c);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /b\.mjs: sumiu/);
  assert.match(r.stderr, /extra\.mjs: arquivo extra/);
});
