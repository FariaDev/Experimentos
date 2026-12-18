// @ts-check
/* Fiação do ciclo de estudo no shim real (`shim-boot.mjs`): eventos Tauri do
   Rust (`casca-estudo-ciclo`) e `visibilitychange` chegam ao mesmo decidor,
   evento repetido por dois caminhos grava uma vez, e `casca-save-flush`
   grava `freeze` uma única vez antes de `casca_fechar_janela`. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {nucleos, ajudantes} from '../casca-real/nucleos-casca.mjs';

/** Elemento mínimo para o shim real rodar em Node. */
class ElementoFalsoShim {
  constructor() {
    this.style = {};
    this.dataset = {};
    this.classList = {add() {}, remove() {}, contains() { return false; }};
    this.hidden = false;
    this.textContent = '';
    this.innerHTML = '';
    this.children = [];
  }
  setAttribute() {}
  getAttribute() { return null; }
  hasAttribute() { return false; }
  addEventListener() {}
  removeEventListener() {}
  appendChild() {}
  querySelector() { return null; }
  querySelectorAll() { return []; }
  closest() { return null; }
  focus() {}
  click() {}
}

test('shim-boot: ciclo do Rust, visibilitychange e freeze no fechar gravam uma vez', async () => {
  assert.ok(globalThis.__summaB7?.nucleos, 'núcleos publicados para o shim real');
  const globais = ['window', 'document', 'location', '__TAURI__', '__TAURI_INTERNALS__', 'Element', 'HTMLElement', 'HTMLButtonElement'];
  const salvos = Object.fromEntries(globais.map((nome) => [nome, Object.getOwnPropertyDescriptor(globalThis, nome)]));
  const setIntervalReal = globalThis.setInterval;
  const setTimeoutReal = globalThis.setTimeout;
  const clearTimeoutReal = globalThis.clearTimeout;
  const timers = [];
  const loja = new Map();
  const comandos = [];
  /** @type {Record<string, (evento: any) => void>} */
  const escutasTauri = {};
  /** @type {Record<string, Array<() => void>>} */
  const ouvintesDoc = {};
  const lerTexto = (nome) => loja.get(nome) ?? null;

  const body = new ElementoFalsoShim();
  body.innerText = '';
  const documento = {
    visibilityState: 'visible', hidden: false, readyState: 'complete',
    addEventListener(/** @type {string} */ tipo, /** @type {() => void} */ fn) {
      (ouvintesDoc[tipo] ??= []).push(fn);
    },
    removeEventListener() {},
    querySelector() { return null; }, querySelectorAll() { return []; }, getElementById() { return null; },
    documentElement: new ElementoFalsoShim(), body, head: new ElementoFalsoShim(),
    createElement: () => new ElementoFalsoShim(), execCommand() { return false; },
  };

  try {
    Object.assign(globalThis, {
      window: globalThis, document: documento,
      location: {search: '?tema=claro&lang=pt-BR', href: 'tauri://localhost/casca.html?tema=claro'},
      __TAURI__: {
        event: {
          listen: async (/** @type {string} */ canal, /** @type {(evento: any) => void} */ tratar) => {
            escutasTauri[canal] = tratar;
            return () => {};
          },
        },
      },
      Element: ElementoFalsoShim, HTMLElement: ElementoFalsoShim, HTMLButtonElement: ElementoFalsoShim,
    });
    globalThis.setInterval = () => ({unref() {}});
    globalThis.setTimeout = (/** @type {() => void} */ fn, /** @type {number} */ atraso, ...args) => {
      const id = setTimeoutReal(fn, atraso, ...args);
      timers.push(id);
      return id;
    };
    globalThis.__TAURI_INTERNALS__ = {
      invoke: async (/** @type {string} */ comando, /** @type {any} */ args = {}) => {
        comandos.push(comando);
        if (comando === 'casca_config') {
          return {dir: '/tmp/estudo-ciclo-shim', estado_json: null, estadoJson: null, platform: 'darwin', pdf: null, medir: false, debug: false};
        }
        if (comando === 'casca_relogio_prova') return Date.parse('2026-12-18T12:00:00-03:00');
        if (comando === 'config_inicial') return {debug: false, cascaReal: true};
        if (comando === 'casca_estudo_ler') return lerTexto(args.nome);
        if (comando === 'casca_estudo_gravar') { loja.set(args.nome, args.texto); return null; }
        if (comando === 'casca_estudo_quarentenar' || comando === 'casca_livros_listar' || comando === 'registrar_log') return null;
        if (comando === 'casca_estudo_ocioso') return 0;
        if (comando === 'casca_listar_pdfs') return [];
        if (comando === 'casca_fechar_janela') return null;
        return undefined;
      },
    };
    const esperar = async (/** @type {() => boolean} */ condicao, /** @type {string} */ rotulo, limite = 3000) => {
      const fim = Date.now() + limite;
      while (!condicao()) {
        if (Date.now() > fim) throw new Error(`tempo esgotado esperando ${rotulo}`);
        await new Promise((resolver) => setTimeoutReal(resolver, 10));
      }
    };
    await import('../casca-real/shim-boot.mjs?estudo-ciclo-shim');
    const lerStats = () => JSON.parse(String(loja.get('study-stats.json')));
    const lifecycle = () => lerStats().meta.lifecycle?.kind;
    const vistos = () => lerStats().meta.seen.length;
    const dispararCiclo = (/** @type {string} */ kind) => {
      assert.equal(typeof escutasTauri['casca-estudo-ciclo'], 'function',
        'Rust emite o ciclo pelo canal Tauri casca-estudo-ciclo');
      escutasTauri['casca-estudo-ciclo']({payload: {kind}});
    };
    const visibilidade = (/** @type {boolean} */ hidden) => {
      documento.hidden = hidden;
      documento.visibilityState = hidden ? 'hidden' : 'visible';
      for (const fn of ouvintesDoc.visibilitychange || []) fn();
    };

    await esperar(() => lifecycle() === 'show', 'show do boot');
    assert.equal(vistos(), 1);

    dispararCiclo('minimize');
    await esperar(() => lifecycle() === 'hide', 'hide por minimizar do Rust');
    assert.equal(vistos(), 2);
    dispararCiclo('hide');
    visibilidade(true); // mesmo gesto pelo WebView
    await new Promise((resolver) => setTimeoutReal(resolver, 30));
    assert.equal(lifecycle(), 'hide');
    assert.equal(vistos(), 2, 'minimizar não grava hide duas vezes por dois caminhos');

    visibilidade(false); // WebView volta visível, mas o Rust ainda não restaurou
    await new Promise((resolver) => setTimeoutReal(resolver, 30));
    assert.equal(lifecycle(), 'hide');
    assert.equal(vistos(), 2);
    dispararCiclo('restore');
    await esperar(() => lifecycle() === 'show', 'show por restaurar do Rust');
    assert.equal(vistos(), 3);
    visibilidade(false);
    dispararCiclo('restore');
    await new Promise((resolver) => setTimeoutReal(resolver, 30));
    assert.equal(vistos(), 3, 'restaurar não grava show duas vezes');

    dispararCiclo('hide'); // esconder pelo Rust (Cmd+H) -> hide
    await esperar(() => lifecycle() === 'hide', 'hide do Rust');
    assert.equal(vistos(), 4);
    visibilidade(false); // mostrar pelo WebView -> show
    await esperar(() => lifecycle() === 'show', 'show por visibilitychange');
    assert.equal(vistos(), 5);

    dispararCiclo('suspend');
    await esperar(() => lifecycle() === 'suspend', 'suspend do Rust');
    assert.equal(lerStats().meta.frozen, true);
    assert.equal(vistos(), 6);
    dispararCiclo('suspend');
    await new Promise((resolver) => setTimeoutReal(resolver, 30));
    assert.equal(vistos(), 6, 'suspend repetido é idempotente');

    dispararCiclo('resume');
    await esperar(() => lifecycle() === 'resume', 'resume do Rust');
    assert.equal(lerStats().meta.frozen, false);
    assert.equal(vistos(), 7);

    dispararCiclo('freeze');
    await esperar(() => lifecycle() === 'freeze', 'freeze do Rust no fechamento');
    assert.equal(lerStats().meta.frozen, true);
    assert.equal(vistos(), 8);
    assert.equal(typeof escutasTauri['casca-save-flush'], 'function');
    const antesFechar = comandos.length;
    escutasTauri['casca-save-flush']({payload: undefined});
    escutasTauri['casca-save-flush']({payload: undefined});
    await esperar(() => comandos.slice(antesFechar).includes('casca_fechar_janela'), 'casca_fechar_janela depois do freeze');
    assert.equal(lifecycle(), 'freeze');
    assert.equal(vistos(), 8, 'freeze grava uma vez mesmo com evento Rust + casca-save-flush repetido');
    assert.equal(comandos.slice(antesFechar).filter((comando) => comando === 'casca_fechar_janela').length, 1);
    assert.ok(comandos.lastIndexOf('casca_estudo_gravar') < comandos.lastIndexOf('casca_fechar_janela'),
      'freeze gravou study-stats antes de casca_fechar_janela');
  } finally {
    for (const id of timers) clearTimeoutReal(id);
    globalThis.setInterval = setIntervalReal;
    globalThis.setTimeout = setTimeoutReal;
    for (const nome of globais) {
      const descritor = salvos[nome];
      if (descritor) Object.defineProperty(globalThis, nome, descritor);
      else delete globalThis[nome];
    }
  }
});
