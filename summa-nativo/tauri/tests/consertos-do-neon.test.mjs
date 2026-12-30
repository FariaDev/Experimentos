// @ts-check
/* As sugestões do Neon que viraram conserto. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const ler = (/** @type {string} */ p) => readFileSync(new URL(`../casca-real/src/${p}`, import.meta.url), 'utf8');

test('Conferir GeoGebra manda ao tutor a mesma imagem que a conversa mostra', () => {
  const fonte = ler('chat/chat.mjs');
  const corpo = fonte.slice(fonte.indexOf('export async function conferirGeogebra'));
  assert.match(corpo.slice(0, corpo.indexOf('\n}\n')), /promptWithPassivity\(\{text,refs:refs\(\),images:\[\{dataUrl:shot\.dataUrl\}\]\}/);
});
