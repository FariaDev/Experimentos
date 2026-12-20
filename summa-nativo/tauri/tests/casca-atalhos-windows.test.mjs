import test from 'node:test';
import assert from 'node:assert/strict';
import {bloquearBuscaWebviewNoDialogo} from '../casca-real/atalhos-shim.mjs';

function tecla(overrides = {}) {
  return {key: 'f', ctrlKey: true, defaultPrevented: false,
    preventDefault() { this.defaultPrevented = true; }, ...overrides};
}

test('Ctrl+F não abre a busca do WebView2 quando um diálogo está aberto', () => {
  const evento = tecla({key: 'F'});
  bloquearBuscaWebviewNoDialogo(evento, true);
  assert.equal(evento.defaultPrevented, true);
});

test('sem diálogo ou com outra combinação, a busca do WebView2 não é interceptada', () => {
  for (const [evento, aberto] of [
    [tecla(), false], [tecla({ctrlKey: false}), true], [tecla({shiftKey: true}), true],
    [tecla({altKey: true}), true], [tecla({metaKey: true}), true], [tecla({key: 'g'}), true],
  ]) {
    bloquearBuscaWebviewNoDialogo(evento, aberto);
    assert.equal(evento.defaultPrevented, false);
  }
});

test('Ctrl+F já consumido pelo app não é interceptado de novo', () => {
  const evento = tecla({defaultPrevented: true, preventDefault() { assert.fail('já consumido'); }});
  bloquearBuscaWebviewNoDialogo(evento, true);
});
