// @ts-check
/* Travas estruturais da fatia independente S1-E/F: instaladores/release
   nunca recebem feature nem shim de harness; o `.app` local de prova tem
   um ponto único que fixa prova-harness; a publicação do updater recusa o
   shim antes do build e só copia artefatos depois do scanner da §6. */
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {fileURLToPath} from 'node:url';

const DAQUI = path.dirname(fileURLToPath(import.meta.url));
const RAIZ_TAURI = path.resolve(DAQUI, '..');
const BUILD_MACOS = path.join(RAIZ_TAURI, 'scripts', 'build-macos-assinado.sh');
const CONSTRUIR_HARNESS = path.join(RAIZ_TAURI, 'scripts', 'construir-prova-harness.sh');
const PUBLICAR = path.join(RAIZ_TAURI, 'scripts', 'publicar-atualizador.mjs');
const SO_WIN32 = process.platform === 'win32' ? 'requer /bin/sh POSIX' : false;

/** @param {string} caminho @returns {string} */
function ler(caminho) {
  return fs.readFileSync(caminho, 'utf8').replace(/\r?\n/g, '\n');
}

test('build-macos-assinado.sh rejeita feature e shim em instalador release antes de qualquer build', () => {
  const texto = ler(BUILD_MACOS);
  assert.match(texto, /if \[ "\$\{SUMMA_INSTALLADOR_RELEASE:-\}" = "1" \] && \[ -n "\$\{SUMMA_TAURI_FEATURES:-\}" \]; then\n  echo "erro: instalador release recebeu SUMMA_TAURI_FEATURES; esperado vazio" >&2\n  exit 1\nfi/);
  assert.match(texto, /if \[ "\$\{SUMMA_INSTALLADOR_RELEASE:-\}" = "1" \] && \[ "\$\{SUMMA_SHIM_PROVA:-0\}" = "1" \]; then\n  echo "erro: instalador release recebeu SUMMA_SHIM_PROVA=1; esperado 0\/ausente" >&2\n  exit 1\nfi/);
  assert.ok(texto.indexOf('SUMMA_INSTALLADOR_RELEASE') < texto.indexOf('pesado.sh ./node_modules/.bin/tauri build'));
});

test('build-macos-assinado.sh exporta shim de prova por padrão só quando prova-harness está na lista e o operador não escolheu valor', () => {
  const texto = ler(BUILD_MACOS);
  assert.match(texto, /features_normalizadas=\$\(printf '%s' "\$\{SUMMA_TAURI_FEATURES:-\}" \| tr -d '\[:space:\]'\)/);
  assert.match(texto, /case ",\$features_normalizadas," in\n  \*,prova-harness,\*\)/);
  assert.match(texto, /if \[ -z "\$\{SUMMA_SHIM_PROVA\+x\}" \]; then\n      export SUMMA_SHIM_PROVA=1\n    fi/);
  assert.ok(texto.indexOf('export SUMMA_SHIM_PROVA=1') < texto.indexOf('extra_features='));
});

test('guardas de instalador release saem antes do disco/assinatura/build quando violadas', {skip: SO_WIN32}, () => {
  const casos = [
    [{SUMMA_INSTALLADOR_RELEASE: '1', SUMMA_TAURI_FEATURES: 'prova-harness'}, /SUMMA_TAURI_FEATURES; esperado vazio/],
    [{SUMMA_INSTALLADOR_RELEASE: '1', SUMMA_SHIM_PROVA: '1'}, /SUMMA_SHIM_PROVA=1; esperado 0\/ausente/],
  ];
  for (const [extras, padrao] of casos) {
    const res = spawnSync('sh', [BUILD_MACOS], {
      env: {...process.env, ...extras},
      encoding: 'utf8',
    });
    assert.equal(res.status, 1, res.stderr);
    assert.match(res.stderr, padrao);
    assert.ok(!res.stdout.includes('disco:'), 'a guarda precisa sair antes das etapas pesadas');
  }
});

test('construir-prova-harness.sh é o ponto único executável do .app local com harness', () => {
  const texto = ler(CONSTRUIR_HARNESS);
  assert.ok(fs.statSync(CONSTRUIR_HARNESS).mode & 0o111, 'script precisa ser executável');
  assert.match(texto, /export SUMMA_TAURI_FEATURES=prova-harness/);
  assert.match(texto, /export SUMMA_SHIM_PROVA=1/);
  assert.match(texto, /export SUMMA_MAC_BUNDLES="\$\{SUMMA_MAC_BUNDLES:-app\}"/);
  assert.match(texto, /exec "\$DIR_SCRIPTS\/build-macos-assinado\.sh" "\$@"/);
  assert.ok(texto.indexOf('SUMMA_TAURI_FEATURES=prova-harness') < texto.indexOf('exec "$DIR_SCRIPTS/build-macos-assinado.sh"'));
});

test('publicar-atualizador.mjs nunca contém prova-harness e recusa shim antes de chamar tauri build', () => {
  const texto = ler(PUBLICAR);
  assert.ok(!texto.includes('prova-harness'), 'publicação de produção não pode nomear nem repassar prova-harness');
  assert.match(texto, /'--features', 'atualizador'/);
  const guarda = texto.indexOf("ambiente.SUMMA_SHIM_PROVA === '1'");
  const build = texto.indexOf("'./node_modules/.bin/tauri', 'build'");
  assert.ok(guarda >= 0, 'guarda SUMMA_SHIM_PROVA ausente');
  assert.ok(build > guarda, 'guarda precisa preceder o tauri build');
  assert.match(texto, /SUMMA_SHIM_PROVA recebido "1"; esperado "0" ou ausente/);
});

test('publicar-atualizador.mjs roda o scanner no executável do .app e no dist depois do build e antes das cópias', () => {
  const texto = ler(PUBLICAR);
  const build = texto.indexOf("'./node_modules/.bin/tauri', 'build'");
  const scanner = texto.indexOf('verificar-release-sem-harness.mjs');
  const executavel = texto.indexOf("join(pastaBundle, 'Summa.app', 'Contents', 'MacOS', 'summa-nativo-tauri')");
  const dist = texto.indexOf("join(RAIZ_TAURI, 'dist')");
  const copiaLatest = texto.indexOf("writeFileSync(join(destinoDir, 'latest.json')");
  const copiaTar = texto.indexOf('cpSync(caminhoTar');
  assert.ok(build >= 0 && scanner > build, 'scanner precisa ficar depois do build');
  assert.ok(executavel > build && executavel < copiaLatest, 'executável do Summa.app precisa ser escaneado antes das cópias');
  assert.ok(dist > build && dist < copiaLatest, 'dist precisa ser escaneado antes das cópias');
  assert.ok(scanner < copiaLatest && scanner < copiaTar, 'scanner precisa preceder latest.json e .app.tar.gz');
  assert.match(texto, /scanner release reprovou o artefato/);
});
