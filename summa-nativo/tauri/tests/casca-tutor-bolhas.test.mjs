// @ts-check
/* Selo das bolhas do tutor lateral (varredura G3, fatia
   tutor-bolhas-g3): o par travado media o selo OpenCode 66×17 na
   fiel × 68×17 no porte, nos dois temas — mesma IBM Plex Mono
   12px, mesmo padding: o avanço por glifo do WebKit sai ~0,25px
   mais largo (medido, como no placeholder do arXiv), 8 glifos ×
   0,25px = 2px. As 41 CAIXA verticais restantes da G3 (bolha
   h72×64, texto dy=4, ações dy=8, resposta dy=8–14) batem token
   a token com o aperto do modo compacto vendorizado
   (`src/settings/density.css`) que o store persistente da
   WKWebView entregava ao porte na captura da varredura, enquanto
   a fiel partia de user-data temporário em Padrão; recapturado
   hoje com o porte em Padrão, as bolhas coincidem nos dois temas
   sem regra nenhuma — por isso o override só compensa o avanço
   do selo no `#sidechat`, sem mascarar o modo compacto fiel.
   Só no shim; o CSS vendorizado fica intocado. Sem a correção
   este teste falha. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const shim = readFileSync(new URL('../casca-real/shim-boot.mjs', import.meta.url), 'utf8');
const casca = readFileSync(new URL('../casca.html', import.meta.url), 'utf8');
const cssTutor = readFileSync(new URL('../casca-real/src/tutor/tutor-chat.css', import.meta.url), 'utf8');
const cssDensity = readFileSync(new URL('../casca-real/src/settings/density.css', import.meta.url), 'utf8');
const cssSupport = readFileSync(new URL('../casca-real/src/support-sidechat.css', import.meta.url), 'utf8');

const REGRA_SELO = '#sidechat .sidechat-engine{letter-spacing:-0.25px}';

test('override do selo do lateral existe no shim com escopo exato e é chamado no boot', () => {
  assert.ok(shim.includes("document.getElementById('shim-tutor-bolhas')"), 'guarda de idempotência presente');
  assert.ok(shim.includes(REGRA_SELO), 'regra do selo no #sidechat com letter-spacing medido presente');
  assert.ok(shim.includes('function aplicarEstiloTutorBolhas()'), 'função do override definida');
  assert.ok(shim.includes('aplicarEstiloTutorBolhas();'), 'override chamado no boot');
  assert.ok(!shim.includes('#sidechat-messages .message p{margin'), 'sem pin de margem das bolhas: o compacto fiel segue valendo');
  assert.ok(!shim.includes('#sidechat-messages .message.user .body{padding'), 'sem pin de padding da bolha: o compacto fiel segue valendo');
});

test('casca.html regenerado carrega o override do selo', () => {
  assert.ok(casca.includes('shim-tutor-bolhas'), 'o bloco embutido da casca.html tem shim-tutor-bolhas');
  assert.ok(casca.includes(REGRA_SELO), 'a regra de shim-tutor-bolhas está no bloco gerado');
});

test('CSS vendorizado da fiel segue sem a compensação nas regras medidas', () => {
  assert.ok(!/\.sidechat-engine\{[^}]*letter-spacing/.test(cssSupport), 'support-sidechat.css sem letter-spacing no selo');
  assert.ok(!cssDensity.includes('#sidechat-messages'), 'density.css sem regra do painel lateral');
  assert.ok(/\.message\.user \.body\{[^}]*padding:var\(--space-4\) var\(--space-5\)/.test(cssTutor), 'tutor-chat.css mantém o padding Padrão da bolha');
});
