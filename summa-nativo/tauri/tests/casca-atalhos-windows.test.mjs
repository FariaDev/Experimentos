import test from 'node:test';
import assert from 'node:assert/strict';
import {bloquearBuscaWebviewNoDialogo, criarMetodosAtalhos} from '../casca-real/atalhos-shim.mjs';
import {mountPalette} from '../casca-real/src/palette-boot.mjs';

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

test('Windows: o boot reaplica Ctrl+Shift+K salvo e o WebView abre a paleta sem clique nativo', async (t) => {
  class Tecla extends Event {
    constructor(tipo, {bubbles, cancelable, ...teclas}) {
      super(tipo, {bubbles, cancelable});
      Object.assign(this, teclas);
    }
  }
  const win = new EventTarget();
  const doc = {
    readyState: 'complete', getElementById: () => null, querySelector: () => null,
    documentElement: {querySelectorAll: () => [], hasAttribute: () => false}, dispatchEvent: () => {},
    createTreeWalker: () => ({nextNode: () => null}),
  };
  function global(nome, valor) {
    const anterior = Object.getOwnPropertyDescriptor(globalThis, nome);
    Object.defineProperty(globalThis, nome, {configurable: true, value: valor});
    t.after(() => anterior ? Object.defineProperty(globalThis, nome, anterior) : delete globalThis[nome]);
  }
  global('window', win);
  global('document', doc);
  global('NodeFilter', {SHOW_TEXT: 4});
  global('KeyboardEvent', Tecla);
  global('navigator', {userAgent: 'Windows', platform: 'Win32'});
  global('localStorage', {getItem: (key) => key === 'mesa.keys'
    ? JSON.stringify({v: 1, overrides: {'command-palette': 'Mod+Shift+K'}}) : null});

  let menu;
  let aberturas = 0;
  win.desk = criarMetodosAtalhos({
    registrarReal() {}, registrarChamada() {}, plataforma: () => 'win32',
    aoMudarMenu: (mapa) => { menu = mapa; },
  });
  await import('../casca-real/src/keys.mjs');
  mountPalette({window: win, document: doc, toast: assert.fail,
    loader: {open: async () => { aberturas++; return true; }, current: () => null, close: () => false}});

  const apertar = (shiftKey) => win.dispatchEvent(new Tecla('keydown', {
    key: shiftKey ? 'K' : 'k', code: 'KeyK', ctrlKey: true, shiftKey, cancelable: true,
  }));
  assert.equal(menu['command-palette'], 'CmdOrCtrl+Shift+K', 'o menu recebe o mapa restaurado');
  apertar(true);
  assert.equal(aberturas, 1, 'o transdutor reenvia Ctrl+K ao handler da paleta');
  apertar(false);
  assert.equal(aberturas, 1, 'o padrão antigo fica desativado');
  await win.desk.setKeymap({menu: {}, keys: []});
  apertar(true);
  assert.equal(aberturas, 1, 'sem mapa, Ctrl+Shift+K não ativa a paleta');
});
