// @ts-check
/* Matérias 2px (varredura de paridade, configuração nos dois temas):
   o `line-height` normal do título (18px) e dos rótulos (12px) mede
   24/16px no Chromium da fiel e 23/15px no WebKit do porte, então as
   linhas da seção descem 1px e 1px mais acima no porte (7 CAIXA).
   O override fixa os dois line-height nos valores medidos na fiel,
   só no shim e só na seção Matérias; o CSS vendorizado da fiel fica
   intocado (verify:fidelidade). Sem a correção este teste falha. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const shim = readFileSync(new URL('../casca-real/shim-boot.mjs', import.meta.url), 'utf8');
const casca = readFileSync(new URL('../casca.html', import.meta.url), 'utf8');
const cssFiel = readFileSync(new URL('../casca-real/src/settings/settings.css', import.meta.url), 'utf8');

const REGRA_MATERIAS = '#settings-sec-materias .set-head h3{line-height:24px}#settings-sec-materias .cfg-course-head{line-height:16px}';

test('override de line-height das Matérias existe no shim com escopo exato', () => {
  assert.ok(shim.includes("document.getElementById('shim-materias-line-height')"), 'guarda de idempotência presente');
  assert.ok(shim.includes(REGRA_MATERIAS), 'regra escopada à seção Matérias com line-height 24px/16px presente no shim');
  /* Fatia config-g4-layout: o mesmo 24px medido (normal de 18px)
     passou a valer também nos h3 das outras seções de
     Configurações, cada um com seu escopo; nas Matérias conta a
     regra completa, uma vez só. */
  assert.equal(shim.split(REGRA_MATERIAS).length - 1, 1, 'a regra completa das Matérias aparece uma vez só');
  /* Fatia altura-linha: o mesmo 16px medido (normal de 12px) passou a
     valer também em Próximos, Leitor e Estatísticas, cada um com seu
     escopo; nas Matérias conta a regra completa, uma vez só. */
  assert.equal(shim.split('#settings-sec-materias .cfg-course-head{line-height:16px}').length - 1, 1, 'a regra de 16px das Matérias aparece uma vez só');
  assert.ok(shim.includes('function aplicarEstiloMateriasLineHeight()'), 'função do override definida');
  assert.ok(shim.includes('aplicarEstiloMateriasLineHeight();'), 'override chamado no boot');
  assert.ok(!/line-height:(24|16)px[^}]*border-radius/.test(REGRA_MATERIAS), 'a regra não toca border-radius');
  assert.ok(!/appearance/.test(REGRA_MATERIAS), 'a regra não toca appearance');
});

test('casca.html regenerado carrega o override das Matérias', () => {
  assert.ok(casca.includes('shim-materias-line-height'), 'o bloco embutido da casca.html tem o override');
  assert.ok(casca.includes(REGRA_MATERIAS), 'a regra das Matérias está no bloco gerado');
});

test('CSS vendorizado da fiel segue sem line-height nas duas regras', () => {
  assert.ok(cssFiel.includes('.set-head{margin:0 0 var(--space-6)}'), 'margem fiel do cabeçalho intacta (16px)');
  assert.ok(!/\.set-head h3\{[^}]*line-height/.test(cssFiel), 'settings.css sem line-height no h3 da fiel');
  assert.ok(cssFiel.includes('.cfg-course-head{margin:0 0 var(--space-3);font-size:var(--fs-sm);color:var(--faint)}'), 'regra fiel dos rótulos intacta');
  assert.ok(!/\.cfg-course-head\{margin[^}]*line-height/.test(cssFiel), 'settings.css sem line-height nos rótulos da fiel');
});
