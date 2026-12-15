// @ts-check
/* Configurações G4 (fatia config-g4-layout): nos despejos travados da
   varredura G4/recaptura, sem `line-height` declarado o normal do
   WebKit mede 1px menos por linha que o Chromium da fiel — h3 das
   seções (18px: 24×23), títulos de linha (14px: 19×18), rótulos de
   grupo e `.fine` (12px: 16×15), chip da prévia de Leitores (11px:
   15×14 no conteúdo) — e o `legend` display:block do WebKit ocupa a
   largura toda do fieldset (720px) contra o rect ao texto da fiel.
   A deriva de ~8px/linha de Abas/Recursos/Aparência era outra causa:
   o porte nascia denso (`mesa.density` herdada do store persistente
   da WKWebView, que escapa do HOME isolado da captura) e a regra
   `body.dense ... label{margin-bottom:8px}` espaçava cada linha.
   Os overrides fixam só os valores medidos na fiel, escopados às
   seções do diálogo; o boot semeia o default Padrão explícito quando
   não há preferência válida salva (escolha salva fica intacta). */
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {normalizarDensidadeSalva} from '../casca-real/estado-shim.mjs';

const shim = readFileSync(new URL('../casca-real/shim-boot.mjs', import.meta.url), 'utf8');
const casca = readFileSync(new URL('../casca.html', import.meta.url), 'utf8');
const cssSettings = readFileSync(new URL('../casca-real/src/settings/settings.css', import.meta.url), 'utf8');

const REGRA_CONFIG_G4 =
  '#settings-sec-abas .set-head h3,#settings-sec-mesa .set-head h3,#settings-sec-avisos .set-head h3,#settings-sec-pastas .set-head h3,#settings-sec-leitores .set-head h3{line-height:24px}' +
  '#settings-sec-abas .set-text>span:first-child,#settings-sec-mesa .set-text>span:first-child,#settings-sec-avisos .set-text>span:first-child,#settings-sec-pastas .set-text>span:first-child{line-height:18.5px}' +
  '#settings-sec-pastas .cfg-conferir-label{line-height:18.5px}' +
  '#settings-sec-pastas .set-text{line-height:18.5px}' +
  '#settings-sec-abas .set-group-label,#settings-sec-mesa .set-group-label,#settings-sec-avisos .set-group-label,#settings-sec-pastas .set-group-label{line-height:16px}' +
  '#settings-sec-avisos #accent-mode>.set-group-label{line-height:18.5px}' +
  '#settings-sec-mesa .fine:not(.set-desc),#settings-sec-pastas .fine:not(.set-desc){line-height:16px}' +
  '#settings-sec-pastas .op-others summary{line-height:16px}' +
  '#settings-sec-pastas .op-name{line-height:17px}' +
  '#settings-sec-pastas .op-sub,#settings-sec-pastas .op-status,#settings-sec-pastas .provider-mono{line-height:14.6px}' +
  '#cfg-layout .set-sec>legend{line-height:16px;width:fit-content}' +
  '#cfg-layout .cfg-layout-panel>label,#cfg-layout .cfg-layout-prefer-title{line-height:16px}' +
  '#cfg-layout .fine{line-height:16px}' +
  '#cfg-layout .cfg-layout-preview-toggle{line-height:14.6px}' +
  '#settings-dialog .settings-hint{line-height:16px}';

test('densidade salva: só compacta explícita aperta; ausência/inválido nasce Padrão', () => {
  assert.equal(normalizarDensidadeSalva('compacta'), 'compacta');
  assert.equal(normalizarDensidadeSalva('padrao'), 'padrao');
  assert.equal(normalizarDensidadeSalva(null), 'padrao');
  assert.equal(normalizarDensidadeSalva(undefined), 'padrao');
  assert.equal(normalizarDensidadeSalva(''), 'padrao');
  assert.equal(normalizarDensidadeSalva('dense'), 'padrao');
});

test('boot do shim semeia o default de densidade sem tocar preferência válida salva', () => {
  assert.ok(shim.includes("const CHAVE_DENSIDADE_BOOT = 'mesa.density';"), 'chave da densidade declarada no boot');
  assert.ok(shim.includes('normalizarDensidadeSalva'), 'normalização importada de estado-shim');
  assert.ok(shim.includes("densidadeSalvaBoot !== 'padrao' && densidadeSalvaBoot !== 'compacta'"), 'só semeia quando não há preferência válida');
});

test('override de layout das Configurações existe no shim com escopo exato e é chamado no boot', () => {
  assert.ok(shim.includes("document.getElementById('shim-config-line-height')"), 'guarda de idempotência presente');
  assert.ok(shim.includes(REGRA_CONFIG_G4), 'regras por seção com os valores medidos presentes');
  assert.ok(shim.includes('function aplicarEstiloConfigLineHeight()'), 'função do override definida');
  assert.ok(shim.includes('aplicarEstiloConfigLineHeight();'), 'override chamado no boot');
});

test('casca.html regenerado carrega o override e o seed de densidade', () => {
  assert.ok(casca.includes('shim-config-line-height'), 'bloco embutido da casca.html tem o override');
  assert.ok(casca.includes(REGRA_CONFIG_G4), 'a regra do override está no bloco gerado');
  assert.ok(casca.includes("CHAVE_DENSIDADE_BOOT"), 'o seed de densidade está no bloco gerado');
});

test('CSS vendorizado da fiel segue sem as declarações medidas', () => {
  assert.ok(!cssSettings.includes('18.5px'), 'settings.css vendorizado sem 18.5px');
  assert.ok(!/#cfg-layout \.set-sec>legend\{[^}]*width/.test(cssSettings), 'legend vendorizado sem width');
  assert.ok(!/\.set-group-label\{[^}]*line-height/.test(cssSettings), 'rótulo de grupo vendorizado sem line-height');
  assert.ok(!/\.set-text > span:first-child\{[^}]*line-height/.test(cssSettings), 'título de linha vendorizado sem line-height');
});
