// @ts-check
/* Regressão do achado Rust A1, atualizada pela fatia capturar-Windows:
   com o PrintWindow nativo portado, a disponibilidade volta a valer
   nos dois sistemas com captura (macOS e Windows, como o
   `windowCaptureAvailable` fiel) e o texto de plataforma é o do
   catálogo fiel nos dois idiomas. A prova comportamental por
   plataforma roda no cargo (disponivel_no_macos_e_no_windows, cfg
   por SO, incl. CI windows); aqui a fonte é conferida porque neste
   Mac os dois cfg valem o mesmo. */
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {test} from 'node:test';
import {fileURLToPath} from 'node:url';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..');
const fonte = readFileSync(join(RAIZ, 'src-tauri/src/conferir.rs'), 'utf8');

test('capturar-Windows: capturar_disponivel vale em macOS e Windows', () => {
  assert.match(fonte, /cfg!\(any\(target_os = "macos", target_os = "windows"\)\)/);
  assert.doesNotMatch(fonte, /pub fn capturar_disponivel\(\) -> bool \{\s+cfg!\(target_os = "macos"\)/);
});

test('capturar-Windows: o texto de plataforma é o fiel nos dois idiomas', () => {
  assert.match(fonte, /ERRO_PLATAFORMA: &str = "Conferir está disponível no macOS e no Windows\."/);
  assert.match(fonte, /ERRO_PLATAFORMA_EN: &str = "Check is available on macOS and Windows\."/);
});
