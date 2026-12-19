// @ts-check
/* Controles WebKit restantes (webkit-controls-css, 15/12): duas divergências
   medidas nos dumps/PNGs pareados fiel 1.5.3 × porte, nos dois temas.
   (1) Checkbox das linhas `.mesa-bkp-check` do diálogo de Backup
   (Compartilhar e prévia da restauração): sem regra de appearance no autor
   (só `accent-color`), o Chromium pinta caixa quadrada de 13px (recuo de
   1px na 1ª linha do arco ≈ raio 2px; borda #767676 claro / #858585
   escuro; interior branco/#3B3B3B) e o WebKit pinta squircle (recuo de
   2,5px, borda #3E3E3E claro / cinza claro no escuro) — fotos da prévia
   do r3par dos dois lados. Mesma causa/forma da checkbox do Plano.
   (2) Campo de pasta do Backup (`.mesa-bkp-row input[type=text]`): o
   porte mede 192px contra 180px da fiel nos dois temas (despejo
   estrutural travado; é o `min-width:180px` do autor) — o tamanho
   intrínseco do input no WebKit passa do piso e alarga a
   seção; o teto de 180px (só ≥640px, onde o painel é linha)
   fecha a contribuição no valor da fiel.
   Sem a correção este teste falha. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const shim = readFileSync(new URL('../casca-real/shim-boot.mjs', import.meta.url), 'utf8');
const casca = readFileSync(new URL('../casca.html', import.meta.url), 'utf8');

const CAIXA_BACKUP = "const CAIXA_CHECKBOX_BACKUP = 'width:13px;height:13px;min-width:0;min-height:0;padding:0;box-sizing:border-box;flex:none;margin:0;';";
const REGRA_CAMPO = '@media (min-width:640px){#mesa-backup-panel .mesa-bkp-row input[type=text],#mesa-backup-panel .mesa-bkp-row input[type=url]{max-width:180px}}';

test('checkbox do Backup: override escopado repõe a caixa 13px medida da fiel (mesma lógica do Plano)', () => {
  assert.ok(shim.includes("document.getElementById('shim-checkbox-backup')"), 'guarda de idempotência presente');
  assert.ok(shim.includes(CAIXA_BACKUP), 'caixa 13px com o layout medido, escopo no painel de backup');
  assert.ok(shim.includes("const SEL_CHECKBOX_BACKUP = '#mesa-backup-panel .mesa-bkp-check>input[type=checkbox]';"), 'seletor escopado no painel de backup');
  assert.ok(shim.includes("const MARCA_CHECKBOX_BACKUP = 'polygon(1.88px 7.27px"), 'marca poligonal de 6 vértices medida para 13px (não o L rotacionado antigo)');
  assert.match(shim, /function regrasCheckboxMedida\(seletor, caixa, marca\)/, 'mesmo gerador de regras do Plano (sem duplicar lógica)');
  assert.match(shim, /:checked\{background:var\(--accent-fill\);border-color:transparent;border-radius:2px\}/, 'marcada com o token do acento e sem costura de borda');
  assert.match(shim, /marca\.poligono/, 'clip-path com o polígono medido, não a borda do UA');
  assert.ok(shim.includes('function aplicarEstiloCheckboxBackup(plataforma)'), 'função do override definida com o gate de plataforma');
  assert.ok(shim.includes('aplicarEstiloCheckboxBackup(plataformaAtual());'), 'o boot aplica o override da checkbox do Backup só via gate WebKit');
  assert.ok(!/(^|\n)input\[type=checkbox\]\{[^}]*appearance:none/.test(shim), 'sem regra genérica de checkbox: os escopos são Plano e Backup');
});

test('campo de pasta do Backup: teto de 180px repõe a largura da fiel no layout em linha', () => {
  assert.ok(shim.includes("document.getElementById('shim-campo-pasta-backup')"), 'guarda de idempotência presente');
  assert.ok(shim.includes(REGRA_CAMPO), 'teto de 180px (o min-width do autor) só nas linhas de pasta do Backup e só ≥640px');
  assert.ok(!/mesa-bkp-row input\[type=text\]\{max-width/.test(shim), 'sem teto fora da guarda de layout: abaixo de 640px a seção estica como na fiel');
  assert.ok(shim.includes('function aplicarEstiloCampoPastaBackup()'), 'função do override definida');
  assert.ok(shim.includes('aplicarEstiloCampoPastaBackup();'), 'o boot aplica o override do campo de pasta');
});

test('casca.html regenerado carrega os dois overrides de Backup', () => {
  assert.ok(casca.includes('shim-checkbox-backup'), 'o bloco embutido da casca.html tem a checkbox do Backup');
  assert.ok(casca.includes('SEL_CHECKBOX_BACKUP'), 'o seletor escopado da checkbox está no bloco gerado');
  assert.ok(casca.includes("MARCA_CHECKBOX_BACKUP = 'polygon(1.88px 7.27px"), 'a marca poligonal medida está no bloco gerado');
  assert.ok(casca.includes('shim-campo-pasta-backup'), 'o bloco embutido da casca.html tem o campo de pasta');
  assert.ok(casca.includes(REGRA_CAMPO), 'a regra do campo está no bloco gerado');
});
