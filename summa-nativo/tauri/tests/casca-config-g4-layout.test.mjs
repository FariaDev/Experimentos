// @ts-check
/* Configurações G4 (fatia config-g4-layout): nos despejos travados da
   varredura G4/recaptura, sem `line-height` declarado o normal do
   WebKit mede 1px menos por linha que o Chromium da fiel — h3 das
   seções (18px: 23,5×23), títulos de linha (14px: 18,5×18), rótulos
   de grupo e `.fine` (12px: 16×15), chip da prévia de Leitores (11px:
   14,5×14 no conteúdo) — e o `legend` display:block do WebKit ocupa a
   largura toda do fieldset (720px) contra o rect ao texto da fiel.
   A deriva de ~8px/linha de Abas/Recursos/Aparência era outra causa:
   a varredura G4 (14/12) foi capturada ANTES do fix-isolamento; o
   store persistente da WKWebView tinha `compacta` de sessão anterior
   e a regra `body.dense ... label{margin-bottom:8px}` espaçava cada
   linha. O harness atual isola o perfil por base (SUMMA_NATIVO_CASCA_DIR
   -> profile_identifier + limpeza no fim) e o porte nasce em Padrão
   com a chave ausente, como a fiel (densityValue('') = 'padrao'); o
   shim NÃO grava `mesa.density` no boot (produto fiel não grava).
   Os overrides fixam só os valores medidos na fiel, escopados às
   seções do diálogo. Fatia config-h3-lineheight: o h3 (24px do rect
   arredondado) e o `.op-sub`/`.op-status` (14.6px) saíram do shim
   porque o gerador já traz os valores exatos (23.5px/14.5px) e as
   regras escopadas com id venciam a regra gerada; `.provider-mono`
   não tem regra gerada e ficou com o valor da tabela (14.5px). */
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

import {CSS_LINE_HEIGHT_NORMAL} from '../casca-real/line-height-normal-gerado.mjs';

const shim = readFileSync(new URL('../casca-real/shim-boot.mjs', import.meta.url), 'utf8');
const casca = readFileSync(new URL('../casca.html', import.meta.url), 'utf8');
const cssSettings = readFileSync(new URL('../casca-real/src/settings/settings.css', import.meta.url), 'utf8');

const REGRA_CONFIG_G4 =
  '#settings-sec-abas .set-text>span:first-child,#settings-sec-mesa .set-text>span:first-child,#settings-sec-avisos .set-text>span:first-child,#settings-sec-pastas .set-text>span:first-child{line-height:18.5px}' +
  '#settings-sec-pastas .cfg-conferir-label{line-height:18.5px}' +
  '#settings-sec-pastas .set-text{line-height:18.5px}' +
  '#settings-sec-abas .set-group-label,#settings-sec-mesa .set-group-label,#settings-sec-avisos .set-group-label,#settings-sec-pastas .set-group-label{line-height:16px}' +
  '#settings-sec-avisos #accent-mode>.set-group-label{line-height:18.5px}' +
  '#settings-sec-mesa .fine:not(.set-desc),#settings-sec-pastas .fine:not(.set-desc){line-height:16px}' +
  '#settings-sec-pastas .op-others summary{line-height:16px}' +
  '#settings-sec-pastas .op-name{line-height:17px}' +
  '#settings-sec-pastas .provider-mono{line-height:14.5px}' +
  '#cfg-layout .set-sec>legend{line-height:16px;width:fit-content}' +
  '#cfg-layout .cfg-layout-panel>label,#cfg-layout .cfg-layout-prefer-title{line-height:16px}' +
  '#cfg-layout .fine{line-height:16px}' +
  '#settings-dialog .settings-hint{line-height:16px}';

test('shim não grava mesa.density no boot (produto igual à fiel: default Padrão vem do density.mjs)', () => {
  assert.ok(!shim.includes('CHAVE_DENSIDADE_BOOT'), 'shim não semeia chave de densidade no boot');
  assert.ok(!/localStorage\.setItem\([^\n]*mesa\.density/.test(shim), 'shim não grava mesa.density no localStorage');
  const density = readFileSync(new URL('../casca-real/src/settings/density.mjs', import.meta.url), 'utf8');
  assert.ok(density.includes("localStorage.getItem(KEY)||''"), 'density.mjs fiel lê a chave crua (ausente vira default do núcleo)');
  const densityCore = readFileSync(new URL('../casca-real/src/generated/auxview.core.js', import.meta.url), 'utf8');
  assert.ok(densityCore.includes('"densityValue.if"'), 'núcleo fiel canoniza densidade (compacta explícita; resto Padrão)');
});

test('override de layout das Configurações existe no shim com escopo exato e é chamado no boot', () => {
  assert.ok(shim.includes("document.getElementById('shim-config-line-height')"), 'guarda de idempotência presente');
  assert.ok(shim.includes(REGRA_CONFIG_G4), 'regras por seção com os valores medidos presentes');
  assert.ok(shim.includes('function aplicarEstiloConfigLineHeight()'), 'função do override definida');
  assert.ok(shim.includes('aplicarEstiloConfigLineHeight();'), 'override chamado no boot');
  /* Fatia config-h3-lineheight: o que o gerador já cobre não pode ficar
     no shim com valor arredondado, porque o id vence a regra gerada. */
  assert.ok(!shim.includes('#settings-sec-abas .set-head h3'), 'o h3 de 24px saiu do shim (gerador: 23.5px)');
  assert.ok(!shim.includes('#settings-sec-pastas .op-sub'), 'o op-sub de 14.6px saiu do shim (gerador: 14.5px)');
  assert.ok(!shim.includes('#settings-sec-pastas .op-status'), 'o op-status de 14.6px saiu do shim (gerador: 14.5px)');
  assert.ok(CSS_LINE_HEIGHT_NORMAL.includes('.set-head h3{line-height:23.5px}'), 'gerador cobre o h3 com o valor medido (23.5px)');
  assert.ok(CSS_LINE_HEIGHT_NORMAL.includes('.op-sub{line-height:14.5px}'), 'gerador cobre o op-sub com o valor medido (14.5px)');
  assert.ok(CSS_LINE_HEIGHT_NORMAL.includes('.op-status{line-height:14.5px}'), 'gerador cobre o op-status com o valor medido (14.5px)');
  assert.ok(!CSS_LINE_HEIGHT_NORMAL.includes('.provider-mono'), 'provider-mono segue fora do gerador (folha fiel declara line-height:1)');
  assert.ok(shim.includes('#settings-sec-pastas .provider-mono{line-height:14.5px}'), 'provider-mono fica com o valor da tabela para 11px');
  assert.ok(!shim.includes('#cfg-layout .cfg-layout-preview-toggle{line-height:14.6px}'), 'override manual do chip de prévia removido do shim');
  assert.ok(CSS_LINE_HEIGHT_NORMAL.includes('#cfg-layout-preview-toggle{line-height:14.5px}'),
    'gerador cobre o chip de prévia (font-size inline em layout-settings.mjs) com o valor da tabela');
});

test('casca.html regenerado carrega o override e não tem seed de densidade', () => {
  assert.ok(casca.includes('shim-config-line-height'), 'bloco embutido da casca.html tem o override');
  assert.ok(casca.includes(REGRA_CONFIG_G4), 'a regra do override está no bloco gerado');
  assert.ok(!casca.includes('#settings-sec-abas .set-head h3'), 'a casca não tem o h3 de 24px no shim');
  assert.ok(!casca.includes('#settings-sec-pastas .op-sub'), 'a casca não tem o op-sub de 14.6px no shim');
  assert.ok(!casca.includes('CHAVE_DENSIDADE_BOOT'), 'sem seed de densidade no bloco gerado');
});

test('CSS vendorizado da fiel segue sem as declarações medidas', () => {
  assert.ok(!cssSettings.includes('18.5px'), 'settings.css vendorizado sem 18.5px');
  assert.ok(!/#cfg-layout \.set-sec>legend\{[^}]*width/.test(cssSettings), 'legend vendorizado sem width');
  assert.ok(!/\.set-group-label\{[^}]*line-height/.test(cssSettings), 'rótulo de grupo vendorizado sem line-height');
  assert.ok(!/\.set-text > span:first-child\{[^}]*line-height/.test(cssSettings), 'título de linha vendorizado sem line-height');
});
