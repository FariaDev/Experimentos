// @ts-check
/* Corpo rolável das Configurações — respiro da barra (fatia
   config-scroll-dx, 15/12): com a seção rolando, a reserva de barra
   difere por motor no regime clássico (medido na fatia
   config-g4-layout: 11px no Chromium da fiel × 13px na WKWebView;
   no regime overlay os dois reservam 0 — recaptura-config-final e
   sonda CDP desta fatia). A seção de 720px é centrada por margem
   automática, então cada px de respiro a mais desloca o centro
   0,5px e os controles ancorados à direita fecham em dx=1–2 quando
   o viewport interno também oscila 1px entre corridas. Sem CSS que
   iguale a largura nativa na WKWebView (`::-webkit-scrollbar`
   escopado ao corpo é inerte — experimento A/B desta fatia), o
   ajuste repõe a largura de conteúdo da fiel só enquanto o corpo
   transborda e há respiro clássico medido no próprio elemento
   (offsetWidth − clientWidth): padding direito 48px − (respiro −
   11px). Mesmo padrão da compensação condicional da paleta. Sem a
   correção este teste falha: a guarda ou o comportamento somem. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const shim = readFileSync(new URL('../casca-real/shim-boot.mjs', import.meta.url), 'utf8');
const casca = readFileSync(new URL('../casca.html', import.meta.url), 'utf8');
const settingsCss = readFileSync(new URL('../casca-real/src/settings/settings.css', import.meta.url), 'utf8');

test('ajuste de largura do corpo de Configurações existe no shim e é chamado no boot', () => {
  assert.ok(shim.includes('function ajustarLarguraCorpoConfig(corpo)'), 'ajuste definido');
  assert.ok(shim.includes('corpo.scrollHeight > corpo.clientHeight'), 'compensação só enquanto o corpo transborda');
  assert.ok(shim.includes('corpo.offsetWidth - corpo.clientWidth'), 'respiro medido no elemento (clássico × overlay)');
  assert.ok(shim.includes('function aplicarAjusteLarguraCorpoConfig()'), 'ligação dos observadores definida');
  assert.ok(shim.includes('aplicarAjusteLarguraCorpoConfig();'), 'ajuste chamado no boot');
});

test('ajuste repõe 11px de respiro só com transbordo clássico, sem tocar overlay nem seção curta', () => {
  const casamento = shim.match(/function ajustarLarguraCorpoConfig\(corpo\) \{[\s\S]*?\n\}/);
  assert.ok(casamento, 'fonte do ajuste localizada no shim');
  const ajustar = new Function(`${casamento[0]}; return ajustarLarguraCorpoConfig;`)();

  // Clássico WebKit (respiro 13px) rolando: 48 − (13 − 11) = 46px.
  const corpoClassico = {scrollHeight: 1063, clientHeight: 667, offsetWidth: 902, clientWidth: 889, style: {paddingRight: ''}};
  ajustar(corpoClassico);
  assert.equal(corpoClassico.style.paddingRight, '46px', 'respiro 13px: padding direito 48px→46px repõe os 2px da fiel');

  // Respiro 12px rolando: compensa só o delta medido (48 − 1 = 47px).
  const corpoRespiro12 = {scrollHeight: 900, clientHeight: 667, offsetWidth: 902, clientWidth: 890, style: {paddingRight: ''}};
  ajustar(corpoRespiro12);
  assert.equal(corpoRespiro12.style.paddingRight, '47px', 'respiro 12px: compensa 1px');

  // Respiro igual ao da fiel (11px): valor de produto, sem delta.
  const corpoRespiro11 = {scrollHeight: 900, clientHeight: 667, offsetWidth: 902, clientWidth: 891, style: {paddingRight: ''}};
  ajustar(corpoRespiro11);
  assert.equal(corpoRespiro11.style.paddingRight, '48px', 'respiro 11px: padding de produto');

  // Overlay (respiro 0 nos dois motores): nenhuma compensação, mesmo rolando.
  const corpoOverlay = {scrollHeight: 1063, clientHeight: 667, offsetWidth: 904, clientWidth: 904, style: {paddingRight: '46px'}};
  ajustar(corpoOverlay);
  assert.equal(corpoOverlay.style.paddingRight, '', 'overlay: volta ao padding do produto');

  // Sem transbordo (seção curta): nenhuma compensação mesmo com respiro.
  const corpoCurto = {scrollHeight: 667, clientHeight: 667, offsetWidth: 902, clientWidth: 889, style: {paddingRight: '46px'}};
  ajustar(corpoCurto);
  assert.equal(corpoCurto.style.paddingRight, '', 'sem transbordar: volta ao padding do produto');

  let escritas = 0;
  const estiloContado = {};
  Object.defineProperty(estiloContado, 'paddingRight', {
    get() { return '46px'; },
    set() { escritas++; },
  });
  ajustar({scrollHeight: 1063, clientHeight: 667, offsetWidth: 902, clientWidth: 889, style: estiloContado});
  assert.equal(escritas, 0, 'valor já aplicado não é reescrito (sem laço com os observadores)');

  assert.doesNotThrow(() => ajustar(null), 'sem corpo na página: retorno silencioso');
});

test('casca.html regenerado carrega o ajuste do corpo de Configurações', () => {
  assert.ok(casca.includes('ajustarLarguraCorpoConfig'), 'o ajuste do corpo está no bloco gerado');
  assert.ok(casca.includes('aplicarAjusteLarguraCorpoConfig'), 'a ligação dos observadores está no bloco gerado');
});

test('CSS vendorizado segue sem gutter nem barra estilizada no corpo das Configurações', () => {
  assert.ok(!settingsCss.includes('scrollbar-gutter'), 'settings.css sem scrollbar-gutter');
  assert.ok(!settingsCss.includes('::-webkit-scrollbar'), 'settings.css sem ::-webkit-scrollbar');
  assert.ok(settingsCss.includes('.settings-body'), 'regra vendorizada do corpo localizada (intocada)');
});
