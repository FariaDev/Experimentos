// @ts-check
/* Abrir uma ferramenta numa aba agenda o salvamento: sem isso a aba sumia ao
   reabrir o app se nada mais mudasse depois dela. Roda o trecho real do ouvinte
   de `connectTabs`, com o `save` contado. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {isToolTab} from '../casca-real/src/tabs-model.mjs';

const fonte = readFileSync(new URL('../casca-real/src/tabs.mjs', import.meta.url), 'utf8');

test('aba de ferramenta nova salva uma vez; a que já existe, nenhuma', () => {
  const corpo = /addEventListener\('desk-tab-marked', \(event\) => \{([\s\S]*?)\n {2}\}\);/.exec(fonte)?.[1] ?? '';
  const strip = {order: ['pdf:/a.pdf']};
  let salvos = 0;
  const marcar = new Function('event', 'strip', 'isToolTab', 'save', 'paintTabs', corpo.replace(/\/\*\*[^]*?\*\//g, ''));
  const avisar = (/** @type {string} */ id) => marcar({detail: {id}}, strip, isToolTab, () => { salvos += 1; }, () => {});
  avisar('review');
  assert.deepEqual([strip.order, salvos], [['pdf:/a.pdf', 'review'], 1]);
  avisar('review');
  avisar('curso-1');
  assert.deepEqual([strip.order, salvos], [['pdf:/a.pdf', 'review'], 1]);
});
