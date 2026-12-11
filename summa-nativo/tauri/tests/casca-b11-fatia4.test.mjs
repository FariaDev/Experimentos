// B.11 fatia 4 (B9#3): a barra própria no Windows/Linux pelo shim —
// palpite síncrono por plataforma, `titleBarOverlay`/`titleBarMenu`
// fiéis sobre os comandos `casca_barra_*` e o modo confirmado pelo Rust.
import assert from 'node:assert/strict';
import {test} from 'node:test';

import {palpiteModoBarra} from '../casca-real/apoio-shim.mjs';

test('palpite de barra: Mac é system, Windows e Linux são overlay', () => {
  assert.equal(palpiteModoBarra('MacIntel'), 'system');
  assert.equal(palpiteModoBarra('MacPPC'), 'system');
  assert.equal(palpiteModoBarra('Win32'), 'overlay');
  assert.equal(palpiteModoBarra('Linux x86_64'), 'overlay');
  assert.equal(palpiteModoBarra('Linux aarch64'), 'overlay');
  assert.equal(palpiteModoBarra(''), 'system');
  assert.equal(palpiteModoBarra(/** @type {any} */ (undefined)), 'system');
});

test('shim: titleBarMode inicial existe e overlay/menu chamam o Rust fiel', async () => {
  const chamadas = [];
  globalThis.window = globalThis;
  globalThis.location = new URL('http://tauri.localhost/');
  globalThis.__TAURI_INTERNALS__ = {
    invoke: async (comando, args) => {
      chamadas.push([comando, args]);
      if (comando === 'casca_barra_modo') return 'system';
      if (comando === 'casca_barra_overlay') return {ok: true};
      if (comando === 'casca_barra_menu') return {ok: true};
      return undefined;
    },
  };
  await import('../casca-real/shim-boot.mjs?b11fatia4');
  const desk = globalThis.window.desk;
  // Sem navigator.platform o palpite é o system (o Mac), nunca um stub.
  assert.equal(desk.titleBarMode, 'system');
  assert.equal(typeof desk.titleBarOverlay, 'function');
  assert.equal(typeof desk.titleBarMenu, 'function');

  const overlay = await desk.titleBarOverlay({color: '#191919', symbolColor: '#eeeeee', height: 43});
  assert.deepEqual(overlay, {ok: true});
  assert.deepEqual(
    chamadas.find(([comando]) => comando === 'casca_barra_overlay')?.[1],
    {color: '#191919', symbolColor: '#eeeeee', height: 43},
  );

  const menu = await desk.titleBarMenu({x: 12.4, y: 44.6});
  assert.deepEqual(menu, {ok: true});
  assert.deepEqual(
    chamadas.find(([comando]) => comando === 'casca_barra_menu')?.[1],
    {x: 12.4, y: 44.6},
  );

  // A confirmação assíncrona do Rust chegou com o modo da plataforma.
  await new Promise((resolve) => setTimeout(resolve, 0));
  assert.equal(desk.titleBarMode, 'system');
  assert.ok(chamadas.some(([comando]) => comando === 'casca_barra_modo'));
});

test('shim: overlay inválido propaga a recusa do Rust sem pintar', async () => {
  globalThis.__TAURI_INTERNALS__ = {
    invoke: async (comando) => {
      if (comando === 'casca_barra_modo') return 'system';
      if (comando === 'casca_barra_overlay') {
        throw new Error('Barra de título: cor inválida (recebido "red"; esperado #rrggbb)');
      }
      return undefined;
    },
  };
  await import('../casca-real/shim-boot.mjs?b11fatia4-invalido');
  const desk = globalThis.window.desk;
  await assert.rejects(
    desk.titleBarOverlay({color: 'red', symbolColor: '#000000', height: 43}),
    /cor inválida/,
  );
});
