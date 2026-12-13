// @ts-check
/* B.11 N36: a barra do menu nasce escondida no Windows/Linux e alterna
   com Alt, como o `autoHideMenuBar` da 1.5.3 (`desk-menu.cjs:122`,
   `main.cjs:181`). O Tauri não entrega teclado ao Rust, então o shim
   escuta o `keydown` e chama `casca_menu_alternar`; a decisão pura
   (nasce escondido, Alt mostra/esconde, outras teclas não, macOS nunca
   esconde) mora no Rust e é provada em `cargo test`
   (`menu_alt_alterna_so_com_alt_e_o_macos_nunca_esconde`). Aqui, sem
   GUI: o recorte do evento no shim (Alt sem repetição chama o comando
   uma vez; repetição e outras teclas não chamam; alvo sem
   addEventListener vira stub nomeado) e o bloco embutido no
   casca.html ligando o mesmo caminho. */
import test from 'node:test';
import assert from 'node:assert/strict';

import {ehAltSemRepetir, instalarMenuAlt} from '../casca-real/menu-alt-shim.mjs';

/** Flush das microtarefas do listener (invoke falso assíncrono). */
async function descarregarMicrotarefas() {
  await new Promise((resolve) => setImmediate(resolve));
}

/* ---- Fakes nomeados: o alvo do teclado e o invoke do comando ---- */

/** A janela-alvo falsa: guarda os ouvintes por tipo e dispara eventos. */
function criarAlvoTecladoFalso() {
  /** @type {Map<string, Array<(evento: any) => void>>} */
  const ouvintes = new Map();
  return {
    /** @param {string} tipo @param {(evento: any) => void} fn */
    addEventListener(tipo, fn) {
      const lista = ouvintes.get(tipo) ?? [];
      lista.push(fn);
      ouvintes.set(tipo, lista);
    },
    /** @param {any} evento */
    dispararKeydown(evento) {
      for (const fn of ouvintes.get('keydown') ?? []) fn(evento);
    },
    get totalKeydown() {
      return (ouvintes.get('keydown') ?? []).length;
    },
  };
}

/** O invoke falso do comando: registra as chamadas e devolve visível. */
function criarInvocadorMenuAltFalso() {
  /** @type {Array<[string, any]>} */
  const comandos = [];
  return {
    comandos,
    /** @param {string} comando @param {any} args */
    async invocar(comando, args) {
      comandos.push([comando, args]);
      return true;
    },
  };
}

test('N36: ehAltSemRepetir só aceita o Alt solto, sem repetição', () => {
  assert.equal(ehAltSemRepetir({key: 'Alt', repeat: false}), true);
  assert.equal(ehAltSemRepetir({key: 'Alt'}), true);
  assert.equal(ehAltSemRepetir({key: 'Alt', repeat: true}), false, 'segurar o Alt não alterna de novo');
  assert.equal(ehAltSemRepetir({key: 'a', repeat: false}), false);
  assert.equal(ehAltSemRepetir({key: 'AltGraph', repeat: false}), false);
  assert.equal(ehAltSemRepetir({key: 'Escape', repeat: false}), false);
  assert.equal(ehAltSemRepetir(null), false);
  assert.equal(ehAltSemRepetir(undefined), false);
  assert.equal(ehAltSemRepetir('Alt'), false);
});

test('N36: keydown de Alt chama casca_menu_alternar uma vez com {tecla:"Alt"}', async () => {
  const alvo = criarAlvoTecladoFalso();
  const invocador = criarInvocadorMenuAltFalso();
  /** @type {Array<[string, unknown]>} */
  const reais = [];
  const ligada = instalarMenuAlt({
    invocar: invocador.invocar,
    alvo,
    registrarReal: (nome, detalhe) => reais.push([nome, detalhe]),
  });
  assert.equal(ligada, true);
  assert.equal(alvo.totalKeydown, 1, 'uma escuta de keydown registrada');

  alvo.dispararKeydown({key: 'Alt', repeat: false});
  await descarregarMicrotarefas();
  assert.deepEqual(invocador.comandos, [['casca_menu_alternar', {tecla: 'Alt'}]]);
  assert.deepEqual(reais, [['menuAlt', 'visivel=true']]);
});

test('N36: repetição do Alt e outras teclas não chamam o comando', async () => {
  const alvo = criarAlvoTecladoFalso();
  const invocador = criarInvocadorMenuAltFalso();
  instalarMenuAlt({invocar: invocador.invocar, alvo});

  alvo.dispararKeydown({key: 'Alt', repeat: true});
  alvo.dispararKeydown({key: 'a', repeat: false});
  alvo.dispararKeydown({key: 'Escape', repeat: false});
  alvo.dispararKeydown({key: 'F5', repeat: false});
  await descarregarMicrotarefas();
  assert.deepEqual(invocador.comandos, [], 'nenhuma alternância fora do Alt solto');
});

test('N36: alvo sem addEventListener vira stub nomeado, sem lançar no boot', () => {
  /** @type {Array<[string, unknown]>} */
  const stubs = [];
  const ligada = instalarMenuAlt({
    invocar: async () => true,
    alvo: {},
    registrarChamada: (nome, detalhe) => stubs.push([nome, detalhe]),
  });
  assert.equal(ligada, false);
  assert.equal(stubs.length, 1);
  assert.equal(stubs[0][0], 'menuAlt');
  assert.match(String(stubs[0][1]), /STUB sem addEventListener/);
});

test('N36: o Rust registra o comando e a decisão pura mora no menu.rs', async () => {
  const {readFileSync} = await import('node:fs');
  const {dirname, join} = await import('node:path');
  const {fileURLToPath} = await import('node:url');
  const raizPort = dirname(dirname(fileURLToPath(import.meta.url)));
  const lib = readFileSync(join(raizPort, 'src-tauri/src/lib.rs'), 'utf8');
  assert.match(lib, /menu::casca_menu_alternar,/, 'invoke_handler registra casca_menu_alternar');
  const menuRs = readFileSync(join(raizPort, 'src-tauri/src/menu.rs'), 'utf8');
  assert.match(menuRs, /pub fn proximo_menu_visivel\(/, 'a alternância é a função pura do Rust');
  assert.match(menuRs, /pub fn menu_nasce_escondido\(/, 'o nascimento escondido é decidido no Rust');
  assert.match(menuRs, /\.hide_menu\(\)/, 'esconder aplica hide_menu na janela');
  assert.match(menuRs, /\.show_menu\(\)/, 'mostrar aplica show_menu na janela');
});

/* ---- O bloco clássico EMBUTIDO no casca.html (o que o WKWebView roda) ---- */

test('N36: bloco embutido do casca.html liga o Alt ao casca_menu_alternar', async () => {
  const {readFileSync} = await import('node:fs');
  const {dirname, join} = await import('node:path');
  const {fileURLToPath} = await import('node:url');
  const vm = await import('node:vm');
  const raizPort = dirname(dirname(fileURLToPath(import.meta.url)));
  const html = readFileSync(join(raizPort, 'casca.html'), 'utf8').replace(/\r\n/g, '\n');
  const inicio = html.indexOf('<script>\n/* Shim');
  const corpo = html.slice(inicio, html.indexOf('\n</script>', inicio));
  const bloco = corpo.slice(corpo.indexOf('>') + 1);
  /** @type {Array<[string, any]>} */
  const comandosBloco = [];
  /** @type {Map<string, Array<(evento: any) => void>>} */
  const ouvintesBloco = new Map();
  const contexto = {
    console, setTimeout, clearTimeout, setInterval, clearInterval,
    TextEncoder, URL, URLSearchParams, crypto: globalThis.crypto,
    navigator: {platform: 'Win32', userAgent: 'teste-n36'},
    location: {href: 'tauri://localhost/casca.html?tema=claro', search: '?tema=claro'},
    /** @param {string} tipo @param {(evento: any) => void} fn */
    addEventListener(tipo, fn) {
      const lista = ouvintesBloco.get(tipo) ?? [];
      lista.push(fn);
      ouvintesBloco.set(tipo, lista);
    },
  };
  contexto.window = contexto;
  contexto.globalThis = contexto;
  contexto.__TAURI_INTERNALS__ = {
    invoke: async (/** @type {string} */ comando, /** @type {any} */ args) => {
      comandosBloco.push([comando, args]);
      if (comando === 'casca_config') return {dir: '/tmp/casca-teste-n36', estadoJson: null, pdf: null, medir: false, tutorFake: false, tutorBinario: '', capturarDisponivel: true};
      if (comando === 'casca_pending_ler') return {items: [], attachments: [], pdfs: [], held: false, live: false};
      if (comando === 'casca_retomada_ler') return null;
      if (comando === 'casca_menu_alternar') return true;
      return undefined;
    },
  };
  vm.createContext(contexto);
  vm.runInContext(bloco, contexto, {filename: 'bloco-n36.js', timeout: 20000});

  const keydowns = ouvintesBloco.get('keydown') ?? [];
  assert.ok(keydowns.length >= 1, 'o bloco registrou a escuta de keydown do Alt');
  for (const fn of keydowns) fn({key: 'Alt', repeat: false});
  await descarregarMicrotarefas();
  assert.ok(
    comandosBloco.some(([comando, args]) => comando === 'casca_menu_alternar' && args?.tecla === 'Alt'),
    'o Alt no bloco embutido chamou casca_menu_alternar com {tecla:"Alt"}',
  );
});
