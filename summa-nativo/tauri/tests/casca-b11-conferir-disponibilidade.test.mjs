// @ts-check
/* Regressão do achado Rust A1, atualizada pela fatia capturar-Windows e
   pela xournal-disponivel-fiel: a disponibilidade segue a regra da fiel
   (`boot-host.mts:236,239`) — Windows sempre pode; macOS só com o helper
   `visual-check/windows` na árvore (o caso da árvore isolada sem helper
   fica indisponível como a fiel); o resto não. A prova comportamental por
   ambiente fake roda no cargo (`decisao_pura_segue_a_regra_da_fiel`); aqui
   só se confere a fiação da fonte e o texto de plataforma. */
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {test} from 'node:test';
import {fileURLToPath} from 'node:url';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..');
const fonte = readFileSync(join(RAIZ, 'src-tauri/src/conferir.rs'), 'utf8');

test('xournal-disponivel-fiel: disponibilidade segue a regra da fiel por plataforma e helper', () => {
  assert.match(fonte, /"windows" => true,\s*"macos" => helper_macos,/);
  assert.match(fonte, /helper_visual_check_em\(&raizes_helper_visual_check\(\)\)/);
  assert.match(fonte, /join\("visual-check"\)\.join\("windows"\)/);
  assert.doesNotMatch(fonte, /cfg!\(any\(target_os = "macos", target_os = "windows"\)\)/);
});

test('capturar-Windows: o texto de plataforma é o fiel nos dois idiomas', () => {
  assert.match(fonte, /ERRO_PLATAFORMA: &str = "Conferir está disponível no macOS e no Windows\."/);
  assert.match(fonte, /ERRO_PLATAFORMA_EN: &str = "Check is available on macOS and Windows\."/);
});
