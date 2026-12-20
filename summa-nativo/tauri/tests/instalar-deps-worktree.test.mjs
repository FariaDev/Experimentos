// @ts-check
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import {
  formatarResultadoInstalarDeps,
  inspecionarWorktreeDeps,
  instalarDepsWorktree,
  lerArgumentosInstalarDeps,
} from '../scripts/instalar-deps-worktree.mjs';

/** Cria diretório temporário com package-lock.json opcional. @param {boolean} comLockfile */
function criarWorktreeTemp(comLockfile = true) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'instalar-deps-wt-'));
  if (comLockfile) fs.writeFileSync(path.join(dir, 'package-lock.json'), '{}\n', 'utf8');
  return dir;
}

/** @typedef {import('../scripts/instalar-deps-worktree.mjs').PedidoComando} PedidoComando */

/** Fake nomeado que apenas registra os comandos sem acessar rede. */
function criarExecutorFake() {
  /** @type {PedidoComando[]} */
  const chamadas = [];
  /** @param {PedidoComando} pedido */
  const executor = (pedido) => {
    chamadas.push(pedido);
    return {status: 0, stdout: 'ok', stderr: ''};
  };
  return {chamadas, executor};
}

test('lerArgumentosInstalarDeps aplica dry-run por padrão e valida flags', () => {
  const op = lerArgumentosInstalarDeps(['--dir', '/tmp/wt', '--cache', '/tmp/cache', '--json']);
  assert.equal(op.executar, false);
  assert.equal(op.json, true);
  assert.equal(op.dir, path.resolve('/tmp/wt'));
  assert.equal(op.cache, path.resolve('/tmp/cache'));
  assert.throws(() => lerArgumentosInstalarDeps(['--cache']), /recebido sem valor/);
  assert.throws(() => lerArgumentosInstalarDeps(['--invalida']), /flag desconhecida/);
});

test('dry-run não executa npm e informa o comando planejado com npm_config_cache', () => {
  const dir = criarWorktreeTemp(true);
  const cache = path.join(dir, '.npm-cache');
  const fake = criarExecutorFake();
  try {
    const res = instalarDepsWorktree({dir, cache, executar: false, json: false}, {executor: fake.executor, plataforma: 'darwin'});
    assert.equal(res.status, 0);
    assert.equal(res.executado, false);
    assert.equal(fake.chamadas.length, 0);
    const texto = formatarResultadoInstalarDeps(res);
    assert.match(texto, /dry-run ok/);
    assert.match(texto, /npm ci --prefer-offline/);
    assert.ok(texto.includes(cache));
  } finally {
    fs.rmSync(dir, {recursive: true, force: true});
  }
});

test('modo --executar chama npm ci --prefer-offline com npm_config_cache no env', () => {
  const dir = criarWorktreeTemp(true);
  const cache = path.join(dir, 'shared-cache');
  const fake = criarExecutorFake();
  try {
    const res = instalarDepsWorktree(
      {dir, cache, executar: true, json: false},
      {executor: fake.executor, envBase: {PATH: '/usr/bin'}, plataforma: 'darwin'},
    );
    assert.equal(res.status, 0);
    assert.equal(res.executado, true);
    assert.equal(fake.chamadas.length, 1);
    assert.equal(fake.chamadas[0].comando, 'npm');
    assert.deepEqual(fake.chamadas[0].args, ['ci', '--prefer-offline']);
    assert.equal(fake.chamadas[0].cwd, path.resolve(dir));
    assert.equal(fake.chamadas[0].env.npm_config_cache, cache);
  } finally {
    fs.rmSync(dir, {recursive: true, force: true});
  }
});

test('recusa rodar sem package-lock.json', () => {
  const dir = criarWorktreeTemp(false);
  const fake = criarExecutorFake();
  try {
    const res = instalarDepsWorktree({dir, cache: null, executar: true, json: false}, {executor: fake.executor});
    assert.equal(res.status, 1);
    assert.equal(res.executado, false);
    assert.equal(fake.chamadas.length, 0);
    assert.ok(res.diagnostico.motivos.some((m) => m.includes('package-lock.json')));
  } finally {
    fs.rmSync(dir, {recursive: true, force: true});
  }
});

test('recusa rodar quando node_modules é symlink e não remove nada', () => {
  const dir = criarWorktreeTemp(true);
  const alvo = criarWorktreeTemp(false);
  const link = path.join(dir, 'node_modules');
  fs.symlinkSync(alvo, link, process.platform === 'win32' ? 'junction' : 'dir');
  const fake = criarExecutorFake();
  try {
    const res = instalarDepsWorktree({dir, cache: null, executar: true, json: false}, {executor: fake.executor});
    assert.equal(res.status, 1);
    assert.equal(res.executado, false);
    assert.equal(fake.chamadas.length, 0);
    assert.ok(fs.lstatSync(link).isSymbolicLink(), 'symlink não deve ser apagado');
    assert.ok(res.diagnostico.motivos.some((m) => m.includes('symlink')));
  } finally {
    fs.rmSync(dir, {recursive: true, force: true});
    fs.rmSync(alvo, {recursive: true, force: true});
  }
});

test('recusa rodar quando node_modules/node_modules existe e não remove nada', () => {
  const dir = criarWorktreeTemp(true);
  const aninhado = path.join(dir, 'node_modules', 'node_modules');
  fs.mkdirSync(aninhado, {recursive: true});
  const fake = criarExecutorFake();
  try {
    const diag = inspecionarWorktreeDeps(dir);
    assert.equal(diag.ok, false);
    assert.ok(diag.motivos.some((m) => m.includes('node_modules/node_modules')));
    const res = instalarDepsWorktree({dir, cache: null, executar: true, json: false}, {executor: fake.executor});
    assert.equal(res.status, 1);
    assert.equal(fake.chamadas.length, 0);
    assert.ok(fs.existsSync(aninhado), 'node_modules/node_modules não deve ser apagado');
  } finally {
    fs.rmSync(dir, {recursive: true, force: true});
  }
});

test('monta invocação npm.cmd via cmd.exe no Windows', () => {
  const dir = criarWorktreeTemp(true);
  const fake = criarExecutorFake();
  try {
    const res = instalarDepsWorktree(
      {dir, cache: null, executar: true, json: false},
      {executor: fake.executor, plataforma: 'win32'},
    );
    assert.equal(res.comando, 'cmd.exe');
    assert.deepEqual(res.args, ['/d', '/s', '/c', 'npm', 'ci', '--prefer-offline']);
  } finally {
    fs.rmSync(dir, {recursive: true, force: true});
  }
});
