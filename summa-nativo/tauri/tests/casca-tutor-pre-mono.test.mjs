// @ts-check
/* Bloco pre/código/KaTeX da mesa do tutor (fatia tutor-pre-mono): overrides
   no shim com os valores medidos no par travado (fiel 1.5.3 × porte, claro
   e escuro) e a medição autônoma que sustenta a prova:
   - avanço do token `const` (IBM Plex Mono 15px/600): 45px na fiel ×
     47,083px no WebKit por negrito sintético; declarar a face 600 com a
     Medium já carregada devolve os 45px (sem letter-spacing mágico);
   - `pre`/código: line-height usado 23,75px na fiel (caixa do `pre` 71,5px)
     contra 23,682px no WebKit com o `monospace` padrão;
   - KaTeX: base inline-block misto mede 23,2734px na fiel (excede a linha
     de 24px em 0,2734px) e 22,99px no WebKit; display do `lim` 37,5078px
     contra 37,6094px.
   Sem a correção este teste falha (funções/regras ausentes no shim e na
   casca); o CSS vendorizado da fiel segue intocado. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

import * as apoioShim from '../casca-real/apoio-shim.mjs';
import * as estrutural from '../scripts/estrutural.mjs';

const {absolutizarUrlsFonte} = apoioShim;
const {extrairFonteMedicaoPreMono} = estrutural;

const shim = readFileSync(new URL('../casca-real/shim-boot.mjs', import.meta.url), 'utf8');
const casca = readFileSync(new URL('../casca.html', import.meta.url), 'utf8');
const cssChat = readFileSync(new URL('../casca-real/src/tutor/tutor-chat.css', import.meta.url), 'utf8');
const fontsCss = readFileSync(new URL('../casca-real/src/fonts.css', import.meta.url), 'utf8');
const capturaFiel = readFileSync(new URL('../scripts/capturar-153-tutormesa.mjs', import.meta.url), 'utf8');
const capturaPorte = readFileSync(new URL('../scripts/provar-tauri-tutormesa.mjs', import.meta.url), 'utf8');

const REGRA_PRE = '.message pre,.message .codeblock pre{font-family:var(--font-mono);line-height:23.75px}';
const REGRA_BASE = '.message .katex-html .katex-base{padding-bottom:0.296875px}';
const REGRA_BASE_DISPLAY = '.message .katex-display .katex-base{padding-bottom:0}';
const REGRA_DISPLAY = '.message .katex-display{padding-bottom:calc(var(--space-1) - 0.1015625px)}';
const REGRAS_PRE_MONO = [REGRA_PRE, REGRA_BASE, REGRA_BASE_DISPLAY, REGRA_DISPLAY];

test('absolutizarUrlsFonte resolve url relativa contra a folha e preserva data/absolutas', () => {
  const href = 'tauri://localhost/assets/casca-abc.css';
  assert.equal(
    absolutizarUrlsFonte('url(./IBMPlexMono-Medium-CiYsa3y2.woff2)format("woff2")', href),
    'url("tauri://localhost/assets/IBMPlexMono-Medium-CiYsa3y2.woff2")format("woff2")',
    'url relativa vira absoluta contra a URL da folha de estilo',
  );
  assert.equal(
    absolutizarUrlsFonte('url("fonts/IBMPlexMono-Medium.woff2") format("woff2"), url(fonts/IBMPlexMono-Medium.woff) format("woff")', 'http://127.0.0.1:1420/casca-real/src/fonts.css'),
    'url("http://127.0.0.1:1420/casca-real/src/fonts/IBMPlexMono-Medium.woff2") format("woff2"), url("http://127.0.0.1:1420/casca-real/src/fonts/IBMPlexMono-Medium.woff") format("woff")',
    'múltiplos sources relativos são todos resolvidos',
  );
  const data = 'url(data:font/woff2;base64,d09GMgABAAAA) format("woff2")';
  assert.equal(absolutizarUrlsFonte(data, href), data, 'data URL fica intacta');
  const absoluta = 'url("https://exemplo.test/fonte.woff2") format("woff2")';
  assert.equal(absolutizarUrlsFonte(absoluta, href), absoluta, 'URL absoluta fica intacta');
  assert.equal(absolutizarUrlsFonte(data, ''), data, 'sem href mantém a declaração como veio');
  assert.throws(() => absolutizarUrlsFonte('  ', href), /src=.*esperado o descritor src de @font-face não vazio/, 'src vazio recusa nomeado');
});

test('shim declara a face 600 do IBM Plex Mono a partir da Medium e é chamado no boot', () => {
  assert.ok(shim.includes('function aplicarFonteMonoPeso600()'), 'função da face 600 definida');
  assert.ok(shim.includes("document.getElementById('shim-fonte-mono-600')"), 'guarda de idempotência presente');
  assert.ok(shim.includes("String(item.style.getPropertyValue('font-weight')).trim() !== '500'"), 'usa a face 500 (Medium) da fiel como fonte');
  assert.ok(shim.includes('absolutizarUrlsFonte(item.style.getPropertyValue(\'src\'), String(folha.href || \'\'))'), 'resolve o src contra a folha de estilo');
  assert.ok(shim.includes('aplicarFonteMonoPeso600();'), 'face 600 chamada no boot');
  assert.ok(!shim.includes('letter-spacing:-0.4px'), 'sem letter-spacing mágico no token');
});

test('shim aplica os overrides de pre/código/KaTeX com os valores medidos e é chamado no boot', () => {
  assert.ok(shim.includes('function aplicarEstiloPreMono()'), 'função do override definida');
  assert.ok(shim.includes("document.getElementById('shim-pre-mono')"), 'guarda de idempotência presente');
  for (const regra of REGRAS_PRE_MONO) assert.ok(shim.includes(regra), `regra com o valor medido presente: ${regra}`);
  assert.ok(shim.includes('aplicarEstiloPreMono();'), 'override chamado no boot');
  assert.ok(!shim.includes('.message .katex-base{padding-bottom:0.296875px}.message .katex-display'), 'display não herda o padding do base inline');
});

test('casca.html regenerado carrega os overrides e a medição pré-mono', () => {
  assert.ok(casca.includes('shim-fonte-mono-600'), 'bloco embutido tem a face 600');
  assert.ok(casca.includes('shim-pre-mono'), 'bloco embutido tem o override de pre/código/KaTeX');
  for (const regra of REGRAS_PRE_MONO) assert.ok(casca.includes(regra), `regra de pre/código/KaTeX presente no bloco gerado: ${regra}`);
  assert.ok(casca.includes('function medirPreMono()'), 'função de medição presente no bloco gerado');
  assert.ok(casca.includes('gravarMetricasPreMono'), 'sonda mesacorrecao grava a medição');
});

test('medição pré-mono é extraível do shim e fiada nos dois harnesses', () => {
  const fonte = extrairFonteMedicaoPreMono(shim);
  assert.ok(fonte.includes('async function medirPreMono()'), 'extração devolve a função autônoma');
  assert.ok(fonte.includes('document.fonts'), 'mede as fontes carregadas');
  assert.ok(fonte.includes('preTexto'), 'mede os retângulos de linha do pre');
  assert.ok(fonte.includes('htmlEstrutura'), 'mede a estrutura interna do KaTeX');
  assert.throws(() => extrairFonteMedicaoPreMono('sem marcadores'), /marcadores da medição pré-mono ausentes/, 'marcadores ausentes recusam nomeado');
  assert.ok(capturaFiel.includes('MEDICAO_SAIDA'), 'harness fiel aceita MEDICAO_SAIDA');
  assert.ok(capturaFiel.includes('medirPreMonoSePedido'), 'harness fiel chama a medição');
  assert.ok(capturaPorte.includes('MEDICAO_SAIDA'), 'harness porte aceita MEDICAO_SAIDA');
  assert.ok(capturaPorte.includes('sonda-pre-mono.kept.json'), 'harness porte decodifica a medição gravada pela sonda');
});

test('CSS vendorizado da fiel segue intocado (sem line-height 23,75px e Plex Mono só 400/500)', () => {
  assert.ok(!cssChat.includes('line-height:23.75px'), 'tutor-chat.css não ganhou o override');
  assert.ok(!/font-family:"IBM Plex Mono"[^}]*font-weight:600/.test(fontsCss), 'fonts.css segue só com as faces 400/500 do Plex Mono');
  assert.ok(!/font-weight:600[^}]*font-family:"IBM Plex Mono"/.test(fontsCss), 'nenhuma face 600 do Plex Mono no fonts.css');
  assert.ok(fontsCss.includes('font-family:"IBM Plex Mono";src:url("fonts/IBMPlexMono-Medium.woff2") format("woff2");font-weight:500'), 'face Medium 500 da fiel intacta');
});
