// @ts-check
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import {
  analisarLogSuite,
  analisarRangeDiff,
  avaliarRunCi,
  checarMerge,
  lerArgumentosChecarMerge,
} from '../scripts/checar-merge.mjs';

/** Executa git num repo temporário com identidade local fixa. @param {string} cwd @param {string[]} args */
function gitTemp(cwd, args) {
  return execFileSync('git', ['-c', 'user.name=Teste', '-c', 'user.email=teste@local', ...args], {
    cwd,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  }).trim();
}

/** Cria repo git temporário com branch base e branch candidata. */
function criarRepoTemp() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'checar-merge-'));
  gitTemp(dir, ['init', '-b', 'base']);
  fs.writeFileSync(path.join(dir, 'app.txt'), 'linha 1\nlinha 2\n', 'utf8');
  fs.writeFileSync(path.join(dir, 'casca.html'), '<html>v1</html>\n', 'utf8');
  gitTemp(dir, ['add', '.']);
  gitTemp(dir, ['commit', '-m', 'base inicial']);
  const baseInicial = gitTemp(dir, ['rev-parse', 'HEAD']);
  return {dir, baseInicial};
}

/** Fake nomeado de CI com jobs no SHA indicado. @param {string} headSha @param {number} total */
function criarRunCiFake(headSha, total) {
  const jobsBase = [
    'confirmar SHA já verificado em t3/*',
    'testes (macos)',
    'testes (windows)',
    'testes (linux)',
    'dois-monitores-linux',
    'resumo final',
  ];
  const extras = total > 6 ? ['checagem rápida (macos)', 'checagem rápida (windows)', 'checagem rápida (linux)'] : [];
  const jobs = [...jobsBase, ...extras].slice(0, total).map((name) => ({name, status: 'completed', conclusion: 'success'}));
  return {headSha, status: 'completed', conclusion: 'success', jobs};
}

test('lerArgumentosChecarMerge valida SHA único e par range-base/range-tip', () => {
  const op = lerArgumentosChecarMerge(['abc123', '--base', 'main', '--exigir-jobs', '6', '--json']);
  assert.equal(op.sha, 'abc123');
  assert.equal(op.base, 'main');
  assert.equal(op.exigirJobs, '6');
  assert.equal(op.json, true);
  assert.throws(() => lerArgumentosChecarMerge([]), /SHA ausente/);
  assert.throws(() => lerArgumentosChecarMerge(['abc', '--range-base', 'r1']), /juntos/);
});

test('checarMerge passa em merge limpo com log de suíte e CI 6/6 ou 9/9 via fake', () => {
  const {dir} = criarRepoTemp();
  try {
    gitTemp(dir, ['checkout', '-b', 'feat']);
    fs.writeFileSync(path.join(dir, 'novo.txt'), 'conteudo limpo\n', 'utf8');
    gitTemp(dir, ['add', 'novo.txt']);
    gitTemp(dir, ['commit', '-m', 'feat limpa']);
    const sha = gitTemp(dir, ['rev-parse', 'HEAD']);
    const logPath = path.join(dir, 'suite.log');
    fs.writeFileSync(logPath, '10/10 casos passaram em 42.0 s\nRESULTADO: 4/4 PASS\n### SUITE OK\n', 'utf8');
    const ciPath = path.join(dir, 'ci.json');
    fs.writeFileSync(ciPath, JSON.stringify(criarRunCiFake(sha, 6)), 'utf8');
    gitTemp(dir, ['checkout', 'base']);

    const rel6 = checarMerge({
      sha, base: 'base', cwd: dir, rangeBase: null, rangeTip: null,
      logSuite: logPath, ciJson: ciPath, consultarCi: false, exigirJobs: '6', json: false,
    });
    assert.equal(rel6.ok, true);
    assert.equal(rel6.mergeTree.status, 'limpo');
    assert.equal(rel6.diffCrlf.ok, true);
    assert.equal(rel6.logSuite?.ok, true);
    assert.equal(rel6.ci?.ok, true);

    const rel9 = avaliarRunCi(sha, criarRunCiFake(sha, 9), '9');
    assert.equal(rel9.ok, true);
    assert.equal(rel9.totalJobs, 9);
  } finally {
    fs.rmSync(dir, {recursive: true, force: true});
  }
});

test('checarMerge separa conflito exclusivo de casca.html de conflito real', () => {
  const {dir} = criarRepoTemp();
  try {
    gitTemp(dir, ['checkout', '-b', 'so-casca']);
    fs.writeFileSync(path.join(dir, 'casca.html'), '<html>branch</html>\n', 'utf8');
    gitTemp(dir, ['add', 'casca.html']);
    gitTemp(dir, ['commit', '-m', 'altera casca']);
    const shaCasca = gitTemp(dir, ['rev-parse', 'HEAD']);

    gitTemp(dir, ['checkout', '-b', 'conflito-real', 'base']);
    fs.writeFileSync(path.join(dir, 'app.txt'), 'linha 1 branch\nlinha 2\n', 'utf8');
    gitTemp(dir, ['add', 'app.txt']);
    gitTemp(dir, ['commit', '-m', 'altera app']);
    const shaReal = gitTemp(dir, ['rev-parse', 'HEAD']);

    gitTemp(dir, ['checkout', 'base']);
    fs.writeFileSync(path.join(dir, 'casca.html'), '<html>base nova</html>\n', 'utf8');
    fs.writeFileSync(path.join(dir, 'app.txt'), 'linha 1 base nova\nlinha 2\n', 'utf8');
    gitTemp(dir, ['add', '.']);
    gitTemp(dir, ['commit', '-m', 'base avanca']);

    const relCasca = checarMerge({
      sha: shaCasca, base: 'base', cwd: dir, rangeBase: null, rangeTip: null,
      logSuite: null, ciJson: null, consultarCi: false, exigirJobs: null, json: false,
    });
    assert.equal(relCasca.mergeTree.status, 'apenas-casca');
    assert.equal(relCasca.mergeTree.ok, true);
    assert.deepEqual(relCasca.mergeTree.conflitosCasca, ['casca.html']);

    const relReal = checarMerge({
      sha: shaReal, base: 'base', cwd: dir, rangeBase: null, rangeTip: null,
      logSuite: null, ciJson: null, consultarCi: false, exigirJobs: null, json: false,
    });
    assert.equal(relReal.mergeTree.status, 'conflito-real');
    assert.equal(relReal.ok, false);
    assert.deepEqual(relReal.mergeTree.conflitosReais, ['app.txt']);
  } finally {
    fs.rmSync(dir, {recursive: true, force: true});
  }
});

test('checarMerge detecta CRLF nos arquivos tocados e ignora binário com byte zero', () => {
  const {dir} = criarRepoTemp();
  try {
    gitTemp(dir, ['checkout', '-b', 'com-crlf']);
    fs.writeFileSync(path.join(dir, 'crlf.txt'), 'um\r\ndois\r\n', 'utf8');
    fs.writeFileSync(path.join(dir, 'img.bin'), Buffer.from([0x89, 0x00, 0x0d, 0x0a]));
    gitTemp(dir, ['add', '.']);
    gitTemp(dir, ['commit', '-m', 'adiciona crlf e binario']);
    const sha = gitTemp(dir, ['rev-parse', 'HEAD']);
    gitTemp(dir, ['checkout', 'base']);

    const rel = checarMerge({
      sha, base: 'base', cwd: dir, rangeBase: null, rangeTip: null,
      logSuite: null, ciJson: null, consultarCi: false, exigirJobs: null, json: false,
    });
    assert.equal(rel.ok, false);
    assert.deepEqual(rel.diffCrlf.arquivosComCrlf, ['crlf.txt']);
  } finally {
    fs.rmSync(dir, {recursive: true, force: true});
  }
});

test('analisarRangeDiff e checarMerge distinguem diferença apenas em casca.html', () => {
  const {dir, baseInicial} = criarRepoTemp();
  try {
    gitTemp(dir, ['checkout', '-b', 'orig', baseInicial]);
    fs.writeFileSync(path.join(dir, 'app.txt'), 'linha 1\nlinha 2\nfeat\n', 'utf8');
    fs.writeFileSync(path.join(dir, 'casca.html'), '<html>orig</html>\n', 'utf8');
    gitTemp(dir, ['add', '.']);
    gitTemp(dir, ['commit', '-m', 'feat']);
    const origTip = gitTemp(dir, ['rev-parse', 'HEAD']);

    gitTemp(dir, ['checkout', '-b', 'rebased', baseInicial]);
    fs.writeFileSync(path.join(dir, 'app.txt'), 'linha 1\nlinha 2\nfeat\n', 'utf8');
    fs.writeFileSync(path.join(dir, 'casca.html'), '<html>rebased</html>\n', 'utf8');
    gitTemp(dir, ['add', '.']);
    gitTemp(dir, ['commit', '-m', 'feat']);
    const rebasedTip = gitTemp(dir, ['rev-parse', 'HEAD']);

    const rel = checarMerge({
      sha: rebasedTip, base: 'base', cwd: dir, rangeBase: baseInicial, rangeTip: origTip,
      logSuite: null, ciJson: null, consultarCi: false, exigirJobs: null, json: false,
    });
    assert.equal(rel.rangeDiff?.ok, true, JSON.stringify(rel.rangeDiff));
    assert.equal(rel.rangeDiff?.apenasCasca, true);
    assert.deepEqual(rel.rangeDiff?.diferencasCasca, ['casca.html']);

    const diffOutro = analisarRangeDiff([
      '1:  1111111 ! 1:  2222222 muda outro',
      '    @@ src/outro.js',
      '    -+velho',
      '    ++novo',
    ].join('\n'));
    assert.equal(diffOutro.ok, false);
    assert.deepEqual(diffOutro.diferencasReais, ['src/outro.js']);

    const diffSecaoNova = analisarRangeDiff([
      '1:  1111111 ! 1:  2222222 arquivo extra',
      '    + ## src/extra.js (new) ##',
      '    ++linha',
    ].join('\n'));
    assert.equal(diffSecaoNova.ok, false);
    assert.deepEqual(diffSecaoNova.diferencasReais, ['src/extra.js']);
  } finally {
    fs.rmSync(dir, {recursive: true, force: true});
  }
});

test('analisarLogSuite e avaliarRunCi reprovam falha, SHA divergente e job ausente', () => {
  const okLog = analisarLogSuite('10/10 casos passaram\nRESULTADO: 4/4 PASS\n### SUITE OK\n');
  assert.equal(okLog.ok, true);
  assert.equal(analisarLogSuite('9/10 casos passaram\n### SUITE OK\n').ok, false);
  assert.equal(analisarLogSuite('10/10 casos passaram\n### SUITE FALHOU: janela=1\n').ok, false);
  assert.equal(analisarLogSuite('### SUITE OK\n').ok, false);

  const sha = 'a'.repeat(40);
  const shaOutro = 'b'.repeat(40);
  assert.equal(avaliarRunCi(sha, criarRunCiFake(shaOutro, 6), null).ok, false);
  const comFalha = criarRunCiFake(sha, 6);
  comFalha.jobs[1].conclusion = 'failure';
  assert.equal(avaliarRunCi(sha, comFalha, null).ok, false);
  assert.equal(avaliarRunCi(sha, criarRunCiFake(sha, 6), '9').ok, false);
});
