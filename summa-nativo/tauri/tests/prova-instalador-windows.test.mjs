// @ts-check
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import {resolverTestesAppNsis, rodarTestesAppNsis} from '../scripts/prova-instalador-windows.mjs';

/** Cria raiz Tauri temporária com testes fictícios. */
function criarRaizTauriTemp() {
  const raiz = fs.mkdtempSync(path.join(os.tmpdir(), 'prova-inst-win-'));
  fs.mkdirSync(path.join(raiz, 'tests'), {recursive: true});
  const testePresente = path.join(raiz, 'tests', 'presente.test.mjs');
  fs.writeFileSync(testePresente, '// fake\n', 'utf8');
  return {raiz, testePresente};
}

test('resolverTestesAppNsis separa existentes e ausentes e bloqueia escape de pasta', () => {
  const {raiz, testePresente} = criarRaizTauriTemp();
  try {
    const res = resolverTestesAppNsis('tests/presente.test.mjs, tests/ausente.test.mjs', raiz);
    assert.deepEqual(res.existentes, [testePresente]);
    assert.deepEqual(res.ausentes, ['tests/ausente.test.mjs']);
    assert.throws(() => resolverTestesAppNsis('../fora.test.mjs', raiz), /escapa/);
    assert.throws(() => resolverTestesAppNsis(path.join(raiz, 'tests', 'presente.test.mjs'), raiz), /absoluto/);
  } finally {
    fs.rmSync(raiz, {recursive: true, force: true});
  }
});

test('rodarTestesAppNsis pula com status 0 quando nenhum teste existe no HEAD', () => {
  const {raiz} = criarRaizTauriTemp();
  let chamado = false;
  const executorFake = () => {
    chamado = true;
    return {status: 1, stdout: '', stderr: ''};
  };
  try {
    const res = rodarTestesAppNsis('C:\\Summa\\summa-nativo-tauri.exe', 'tests/curso-pasta-windows.test.mjs', {
      raizTauri: raiz,
      executar: executorFake,
    });
    assert.equal(res.ok, true);
    assert.equal(res.status, 0);
    assert.equal(chamado, false);
    assert.deepEqual(res.ausentes, ['tests/curso-pasta-windows.test.mjs']);
  } finally {
    fs.rmSync(raiz, {recursive: true, force: true});
  }
});

test('rodarTestesAppNsis injeta SUMMA_TESTE_BIN do NSIS e propaga falha do teste', () => {
  const {raiz, testePresente} = criarRaizTauriTemp();
  /** @type {{comando: string, args: string[], env: NodeJS.ProcessEnv}[]} */
  const chamadas = [];
  /** @param {string} comando @param {string[]} args @param {{cwd: string, env: NodeJS.ProcessEnv}} opcoes */
  const executorFake = (comando, args, opcoes) => {
    chamadas.push({comando, args, env: opcoes.env});
    return {status: 1, stdout: 'falha simulada', stderr: ''};
  };
  try {
    const exeNsis = 'C:\\Users\\runner\\AppData\\Local\\Summa\\summa-nativo-tauri.exe';
    const res = rodarTestesAppNsis(exeNsis, 'tests/presente.test.mjs', {
      raizTauri: raiz,
      envBase: {PATH: 'C:\\Windows'},
      executar: executorFake,
    });
    assert.equal(res.ok, false);
    assert.equal(res.status, 1);
    assert.equal(chamadas.length, 1);
    assert.equal(chamadas[0].comando, process.execPath);
    assert.deepEqual(chamadas[0].args, ['--test', testePresente]);
    assert.equal(chamadas[0].env.SUMMA_TESTE_BIN, exeNsis);
  } finally {
    fs.rmSync(raiz, {recursive: true, force: true});
  }
});
