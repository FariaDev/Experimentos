// @ts-check
/* Paleta ⌘K: `.palette-list` reserva 9px para a barra no Chromium e 11px no
   WKWebView. O shim tira 2px do respiro só enquanto a lista transborda. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const shim = readFileSync(new URL('../casca-real/shim-boot.mjs', import.meta.url), 'utf8');
const casca = readFileSync(new URL('../casca.html', import.meta.url), 'utf8');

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

test('casca.html regenerado carrega o ajuste da paleta', () => {
  assert.ok(casca.includes('ajustarLarguraListaPaleta'), 'o ajuste de largura está no bloco gerado');
});
