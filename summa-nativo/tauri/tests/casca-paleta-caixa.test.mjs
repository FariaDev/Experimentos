// @ts-check
/* Paleta ⌘K — largura e altura das linhas (recaptura isolada, 15/12):
   nos despejos travados fiel × porte, viewport igual (1191×731),
   diálogo igual (560px) e lista igual (558px), restavam 109 CAIXA
   por tema em duas famílias medidas:
   - dy −1/−2 acumulado: sem `line-height` declarado, o `normal`
     de 11px mede 15px no Chromium e 14px no WebKit (seção
     8+15+4=27 × 8+14+4=26, kbd 17×16, `.palette-when` 15×14) e o
     de 14px mede 19×18 (input 39×38);
   - largura 535×533 das linhas: `.palette-list{overflow:auto;
     scrollbar-width:thin}` reserva 9px de respiro da barra no
     Chromium e 11px na WKWebView, e as linhas preenchem a caixa
     de conteúdo (558 − borda 2 − padding 12 − respiro).
   Os overrides fixam os valores medidos na fiel, escopados às
   classes `.palette-*`, só no shim; o CSS vendorizado fica
   intocado. Sem a correção este teste falha: a guarda some, o
   comportamento do ajuste de largura some ou o vendorizado ganha
   a regra. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const shim = readFileSync(new URL('../casca-real/shim-boot.mjs', import.meta.url), 'utf8');
const casca = readFileSync(new URL('../casca.html', import.meta.url), 'utf8');
const cssQol = readFileSync(new URL('../casca-real/src/summa-qol.css', import.meta.url), 'utf8');

const REGRA_PALETA = '.palette-section{line-height:15px}.palette-item kbd{line-height:15px}.palette-when{line-height:15px}.palette-hint{line-height:15px}.palette-input{line-height:19px}';

test('override de altura de linha da paleta existe no shim com escopo exato e é chamado no boot', () => {
  assert.ok(shim.includes("document.getElementById('shim-paleta-line-height')"), 'guarda de idempotência presente');
  assert.ok(shim.includes(REGRA_PALETA), 'regras 15px (11px) e 19px (14px) medidas na fiel presentes');
  assert.ok(shim.includes('function aplicarEstiloPaletaLineHeight()'), 'função do override definida');
  assert.ok(shim.includes('aplicarEstiloPaletaLineHeight();'), 'override chamado no boot');
});

test('ajuste de largura da lista da paleta existe no shim e é chamado no boot', () => {
  assert.ok(shim.includes('function ajustarLarguraListaPaleta(lista)'), 'ajuste definido');
  assert.ok(shim.includes('lista.scrollHeight > lista.clientHeight'), 'compensação só enquanto a lista transborda');
  assert.ok(shim.includes('function aplicarAjusteLarguraPaleta()'), 'ligação dos observadores definida');
  assert.ok(shim.includes('aplicarAjusteLarguraPaleta();'), 'ajuste chamado no boot');
});

test('ajuste de largura compensa 2px só com overflow, sem tocar a lista curta nem repetir escrita', () => {
  const casamento = shim.match(/function ajustarLarguraListaPaleta\(lista\) \{[\s\S]*?\n\}/);
  assert.ok(casamento, 'fonte do ajuste localizada no shim');
  const ajustar = new Function(`${casamento[0]}; return ajustarLarguraListaPaleta;`)();

  const listaTransbordante = {scrollHeight: 1400, clientHeight: 462, style: {paddingRight: ''}};
  ajustar(listaTransbordante);
  assert.equal(listaTransbordante.style.paddingRight, '4px', 'transbordando: padding direito 6px→4px repõe os 2px do respiro');

  const listaCurta = {scrollHeight: 200, clientHeight: 462, style: {paddingRight: '4px'}};
  ajustar(listaCurta);
  assert.equal(listaCurta.style.paddingRight, '', 'sem transbordar: volta ao padding do produto (6px)');

  let escritas = 0;
  const estiloContado = {};
  Object.defineProperty(estiloContado, 'paddingRight', {
    get() { return '4px'; },
    set() { escritas++; },
  });
  ajustar({scrollHeight: 1400, clientHeight: 462, style: estiloContado});
  assert.equal(escritas, 0, 'valor já aplicado não é reescrito (sem laço com os observadores)');

  assert.doesNotThrow(() => ajustar(null), 'sem lista na página: retorno silencioso');
});

test('casca.html regenerado carrega o override da paleta', () => {
  assert.ok(casca.includes('shim-paleta-line-height'), 'o bloco embutido da casca.html tem o marcador');
  assert.ok(casca.includes(REGRA_PALETA), 'a regra está no bloco gerado');
  assert.ok(casca.includes('ajustarLarguraListaPaleta'), 'o ajuste de largura está no bloco gerado');
});

test('CSS vendorizado da fiel segue sem line-height nem respiro nas regras da paleta', () => {
  assert.ok(!/\.palette-section\{[^}]*line-height/.test(cssQol), 'summa-qol.css sem line-height na seção');
  assert.ok(!/\.palette-item kbd\{[^}]*line-height/.test(cssQol), 'summa-qol.css sem line-height no kbd');
  assert.ok(!/\.palette-when\{[^}]*line-height/.test(cssQol), 'summa-qol.css sem line-height no when');
  assert.ok(!/\.palette-hint\{[^}]*line-height/.test(cssQol), 'summa-qol.css sem line-height no hint');
  assert.ok(!/\.palette-input\{[^}]*line-height/.test(cssQol), 'summa-qol.css sem line-height no input');
  assert.ok(!/scrollbar-gutter/.test(cssQol), 'summa-qol.css sem scrollbar-gutter');
});
