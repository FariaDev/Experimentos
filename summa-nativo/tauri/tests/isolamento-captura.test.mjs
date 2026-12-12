// @ts-check
/* Guarda de isolamento de captura (incidente de 12/12, 05:55 BRT):
   a base temporária, a flag do Electron, o ambiente do filho e a
   exigência da matéria sintética — sem tocar HOME/cache reais. */
import assert from 'node:assert/strict';
import {existsSync, mkdtempSync, mkdirSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import test from 'node:test';

import {
  ErroIsolamentoCaptura, ambienteIsolado, argumentosElectronIsolados,
  conferirSementeSintetica, criarBaseIsolada, exigirMateriaSintetica,
} from '../scripts/isolamento-captura.mjs';

test('criarBaseIsolada cria user-data/home/tmp/runtime na base informada', () => {
  const base = mkdtempSync(path.join(tmpdir(), 'summa-iso-teste-'));
  try {
    const iso = criarBaseIsolada('rotulo-teste', base);
    assert.equal(iso.base, path.resolve(base));
    for (const dir of [iso.userDataDir, iso.homeIso, iso.tmpDir, iso.runtimeDir]) {
      assert.ok(existsSync(dir), `diretório isolado criado: ${dir}`);
    }
    assert.equal(path.basename(iso.userDataDir), 'user-data');
    assert.equal(path.basename(iso.homeIso), 'home');
    assert.equal(path.basename(iso.tmpDir), 'tmp');
    assert.equal(path.basename(iso.runtimeDir), 'runtime');
  } finally {
    rmSync(base, {recursive: true, force: true});
  }
});

test('criarBaseIsolada rejeita rótulo vazio com valor e formato esperado', () => {
  assert.throws(
    () => criarBaseIsolada(''),
    (erro) => erro instanceof ErroIsolamentoCaptura
      && erro.message.includes('rótulo=""')
      && erro.message.includes('esperado texto curto não vazio'),
  );
});

test('argumentosElectronIsolados devolve a flag com o userData temporário', () => {
  const iso = {
    base: '/tmp/base', userDataDir: '/tmp/base/user-data',
    homeIso: '/tmp/base/home', tmpDir: '/tmp/base/tmp', runtimeDir: '/tmp/base/runtime',
  };
  assert.deepEqual(argumentosElectronIsolados(iso), ['--user-data-dir=/tmp/base/user-data']);
  assert.throws(() => argumentosElectronIsolados(/** @type {any} */ (null)), /base isolada inválida/);
  assert.throws(
    () => argumentosElectronIsolados(/** @type {any} */ ({userDataDir: ''})),
    /base isolada inválida/,
  );
});

test('ambienteIsolado força HOME/TMPDIR, tira RUN_AS_NODE e dá CASCA_DIR padrão', () => {
  const iso = {
    base: '/tmp/base', userDataDir: '/tmp/base/user-data',
    homeIso: '/tmp/base/home', tmpDir: '/tmp/base/tmp', runtimeDir: '/tmp/base/runtime',
  };
  const ambiente = ambienteIsolado(iso, {
    HOME: '/home/real', TMPDIR: '/tmp/real', SUMMA_NATIVO_TEMA: 'claro',
  }, {
    plataforma: 'linux',
    ambienteBase: {PATH: '/usr/bin', HOME: '/home/real', ELECTRON_RUN_AS_NODE: '1'},
  });
  assert.equal(ambiente.HOME, '/tmp/base/home');
  assert.equal(ambiente.TMPDIR, '/tmp/base/tmp');
  assert.equal(ambiente.TEMP, '/tmp/base/tmp');
  assert.equal(ambiente.PATH, '/usr/bin');
  assert.equal(ambiente.SUMMA_NATIVO_TEMA, 'claro');
  assert.equal(ambiente.SUMMA_NATIVO_CASCA_DIR, '/tmp/base/runtime');
  assert.ok(!('ELECTRON_RUN_AS_NODE' in ambiente));
  assert.ok(!('APPDATA' in ambiente));

  const comCascaPropria = ambienteIsolado(iso, {SUMMA_NATIVO_CASCA_DIR: '/tmp/semente'}, {
    ambienteBase: {PATH: '/usr/bin'},
  });
  assert.equal(comCascaPropria.SUMMA_NATIVO_CASCA_DIR, '/tmp/semente');

  const win = ambienteIsolado(iso, {}, {plataforma: 'win32', ambienteBase: {PATH: 'C:\\bin'}});
  assert.equal(win.APPDATA, path.join('/tmp/base', 'roaming'));
  assert.equal(win.LOCALAPPDATA, path.join('/tmp/base', 'local'));
  assert.equal(win.USERPROFILE, '/tmp/base/home');
});

test('ambienteIsolado preserva o pack GeoGebra compartilhado só-leitura', () => {
  const casaPai = mkdtempSync(path.join(tmpdir(), 'summa-iso-pack-'));
  try {
    const pack = path.join(casaPai, 'Library/Caches/summa-nativo/ggb-pack-b4');
    mkdirSync(pack, {recursive: true});
    writeFileSync(path.join(pack, 'pack.json'), '{}\n');
    const iso = {
      base: '/tmp/base', userDataDir: '/tmp/base/user-data',
      homeIso: '/tmp/base/home', tmpDir: '/tmp/base/tmp', runtimeDir: '/tmp/base/runtime',
    };
    const ambiente = ambienteIsolado(iso, {}, {
      plataforma: 'darwin', ambienteBase: {PATH: '/usr/bin', HOME: casaPai},
    });
    assert.equal(ambiente.SUMMA_NATIVO_GGB_PACK, pack);
    const explicito = ambienteIsolado(iso, {SUMMA_NATIVO_GGB_PACK: '/tmp/outro-pack'}, {
      plataforma: 'darwin', ambienteBase: {PATH: '/usr/bin', HOME: casaPai},
    });
    assert.equal(explicito.SUMMA_NATIVO_GGB_PACK, '/tmp/outro-pack');
  } finally {
    rmSync(casaPai, {recursive: true, force: true});
  }
});

test('exigirMateriaSintetica aceita o marcador e aborta sem ele (antes da captura)', () => {
  assert.equal(exigirMateriaSintetica('... Cálculo ILucas ...', 'Cálculo ILucas'), true);
  assert.throws(
    () => exigirMateriaSintetica('matéria real qualquer', 'Cálculo ILucas'),
    (erro) => erro instanceof ErroIsolamentoCaptura
      && erro.codigo === 'ERRO_ISOLAMENTO_MATERIA_REAL'
      && erro.message.includes('"Cálculo ILucas"')
      && erro.message.includes('matéria real qualquer'),
  );
  assert.throws(() => exigirMateriaSintetica(null, 'Cálculo ILucas'), /ausente no texto lido \(0 caracteres/);
  assert.throws(() => exigirMateriaSintetica('texto', ''), /marcador=""/);
});

test('conferirSementeSintetica lê config/estado da pasta semeada', () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'summa-iso-semente-'));
  try {
    writeFileSync(path.join(dir, 'config.json'), '{"courses":[{"name":"Cálculo ILucas"}]}\n');
    assert.equal(conferirSementeSintetica(dir, 'Cálculo ILucas'), true);
    assert.throws(() => conferirSementeSintetica(dir, 'Curso Real'), /ERRO_ISOLAMENTO_MATERIA_REAL/);
    rmSync(dir, {recursive: true, force: true});
    assert.throws(() => conferirSementeSintetica(dir, 'Cálculo ILucas'), /ERRO_ISOLAMENTO_MATERIA_REAL/);
  } finally {
    rmSync(dir, {recursive: true, force: true});
  }
});
