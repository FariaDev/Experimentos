// @ts-check
import {readFileSync} from 'node:fs';
import {applyComposerHeight} from '../casca-real/src/composer/composer-resize.mjs';
import {composerHeightLimits} from '../casca-real/src/composer/composer-height.mjs';
import {sceneLayout} from '../casca-real/src/setup/setup-scene.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {previaDaConversaNativa} from '../casca-real/anexos-conversa.mjs';
import {handlePdfZoomKey, rememberPdfReader} from '../casca-real/src/pdf/pdf-zoom.mjs';
import findCore from '../casca-real/src/generated/find.core.js';
import {pageHitsList} from '../casca-real/src/pdf/pdf-find.mjs';
import {toNat} from '../casca-real/src/bend-nat.mjs';

const fala = (/** @type {string} */ text) => [{role: 'user', content: [{type: 'text', text}]}];

test('a sessão ganha o nome da pergunta, não do trecho citado do PDF', () => {
  assert.equal(previaDaConversaNativa(fala('> Seja f contínua.\n> Então\n\nPor que contínua?'), ''), 'Por que contínua?');
  assert.equal(previaDaConversaNativa(fala('Sem citação > aqui'), ''), 'Sem citação > aqui');
  assert.equal(previaDaConversaNativa(fala('> Só o trecho'), ''), 'Só o trecho');
});

test('⌘0 volta o zoom do PDF a 100%', () => {
  let voltou = 0;
  const leitor = /** @type {any} */ ({doc: {}, el: {}, nudgeZoom() {}, resetZoom() { voltou += 1; }});
  rememberPdfReader(leitor);
  assert.equal(handlePdfZoomKey({key: '0', ctrlKey: true}, [leitor]), true);
  assert.equal(handlePdfZoomKey({key: '0'}, [leitor]), false);
  assert.equal(voltou, 1);
  rememberPdfReader(null);
});

test('termo novo na busca do PDF entra na página aberta em diante e dá a volta', () => {
  const paginas = pageHitsList([{page: 1, count: 4}, {page: 3, count: 2}]);
  const alvo = (/** @type {number} */ pagina) => Number(findCore.findTarget(true, true, paginas, toNat(pagina), toNat(0)));
  assert.deepEqual([alvo(1), alvo(2), alvo(3), alvo(4)], [1, 5, 5, 1]);
});

test('na janela mínima, a primeira abertura usa a altura toda e o desenho não encosta no texto', () => {
  const layout = sceneLayout(720, 650, 558);
  assert.equal(layout.low, 0);
  assert.ok(layout.x - 20 * layout.unit >= 558);
});

test('a caixa do tutor nunca engole a conversa numa coluna baixa', () => {
  assert.equal(composerHeightLimits({lineHeight: 24, columnHeight: 300}).max, 40);
  assert.equal(composerHeightLimits({lineHeight: 24, columnHeight: 800}).max, 400);
});

test('a altura de uma linha não vira escolha, e a altura escolhida fica', () => {
  const antes = globalThis.getComputedStyle;
  globalThis.getComputedStyle = /** @type {any} */ (() => ({lineHeight: '25.6px'}));
  try {
    const estilo = {height: '96px', removeProperty(/** @type {string} */ nome) { if (nome === 'height') estilo.height = ''; }};
    const campo = /** @type {any} */ ({style: estilo}), coluna = /** @type {any} */ ({clientHeight: 800});
    applyComposerHeight(campo, coluna, 26);
    assert.equal(estilo.height, '');
    applyComposerHeight(campo, coluna, 96);
    assert.equal(estilo.height, '96px');
  } finally {
    globalThis.getComputedStyle = antes;
  }
});

test('na Livre vazia o tutor recolhido espera, para a janela não ficar sem barra', () => {
  const main = readFileSync(new URL('../casca-real/src/main.mjs', import.meta.url), 'utf8');
  assert.match(main, /const hide=chatCollapsed&&!onlyTutor\(\)/);
  assert.match(main, /addEventListener\('desk-free-blank',paintChatCollapsed\)/);
});

test('a linha "Pensou por…" é texto, sem o contorno de botão', () => {
  const css = readFileSync(new URL('../casca-real/src/tutor/tutor-chat.css', import.meta.url), 'utf8');
  assert.match(css, /\.work \.work-head\{[^}]*width:fit-content[^}]*box-shadow:none/);
});
