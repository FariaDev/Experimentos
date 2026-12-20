import assert from 'node:assert/strict';
import test from 'node:test';
import {nucleos, ajudantes} from '../casca-real/nucleos-casca.mjs';

test('Anotações do material na primeira leitura após o evento inicial de janela', async () => {
  const eventos = new Map();
  const loja = new Map();
  const nota = 'Anotação sintética';
  globalThis.window = globalThis;
  delete globalThis.__summaB7;
  globalThis.location = {search: '', href: 'tauri://localhost/casca.html'};
  globalThis.__TAURI__ = {event: {listen: async (canal, callback) => {
    eventos.set(canal, callback);
    return () => eventos.delete(canal);
  }}};
  globalThis.__TAURI_INTERNALS__ = {
    metadata: {currentWindow: {label: 'principal'}},
    invoke: async (comando, args) => {
      if (comando === 'casca_estudo_ler') return loja.get(args.nome) ?? null;
      if (comando === 'casca_estudo_gravar') loja.set(args.nome, args.texto);
    },
  };
  await import('../casca-real/shim-boot.mjs');
  assert.equal(globalThis.__summaB7, undefined);
  assert.equal(typeof eventos.get('casca-estudo-ciclo'), 'function');
  eventos.get('casca-estudo-ciclo')({payload: {kind: 'show'}});
  globalThis.__summaB7 = {nucleos, ajudantes};

  const desk = globalThis.desk;
  const leitura = await desk.studyNotesRead({});
  assert.deepEqual(leitura.items, []);
  const salvo = await desk.studyNotesSave({mode: 'add', item: {kind: 'note', note: nota}});
  assert.equal(salvo.items[0]?.note, nota);
  assert.deepEqual((await desk.studyNotesRead({})).items, salvo.items);
  assert.equal(JSON.parse(loja.get('pdf-notes.json'))[leitura.scope][0].note, nota);
});
