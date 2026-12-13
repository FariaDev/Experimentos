// @ts-check
/* Regressão do achado Rust A1: a disponibilidade do Conferir só vale
   onde há captura de verdade (hoje só macOS) e o texto de plataforma
   não promete Windows. A prova comportamental por plataforma roda no
   cargo (disponivel_so_no_macos, cfg por SO, incl. CI windows); aqui a
   fonte é conferida porque neste Mac os dois cfg valem o mesmo. */
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {test} from 'node:test';
import {fileURLToPath} from 'node:url';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..');
const fonte = readFileSync(join(RAIZ, 'src-tauri/src/conferir.rs'), 'utf8');

test('A1: capturar_disponivel é só macOS até existir o helper Windows', () => {
  assert.match(fonte, /pub fn capturar_disponivel\(\) -> bool \{\s+cfg!\(target_os = "macos"\)/);
  assert.doesNotMatch(fonte, /cfg!\(any\(target_os = "macos", target_os = "windows"\)\)/);
});

test('A1: o texto de plataforma não promete Windows nos dois idiomas', () => {
  assert.match(fonte, /ERRO_PLATAFORMA: &str = "Conferir está disponível no macOS\."/);
  assert.match(fonte, /ERRO_PLATAFORMA_EN: &str = "Check is available on macOS\."/);
  assert.doesNotMatch(fonte, /disponível no macOS e no Windows|available on macOS and Windows/);
});
