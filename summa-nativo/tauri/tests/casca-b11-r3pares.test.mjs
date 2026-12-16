// @ts-check
/* B.11 par visual R3 (backup/share): a sonda `backuppar` do porte e os
   roteiros fiel×porte do par 2382×1526. O comportamento dos 16 métodos
   desk.* já está coberto em casca-b11-r3-backup.test.mjs; aqui só a
   fiação de prova da fatia de capturas (modo na allowlist Rust,
   dispatch no shim, artefato embutido e guarda de isolamento nos dois
   roteiros). */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';

test('sonda backuppar: Rust aceita o modo, shim despacha e o artefato carrega a sonda', () => {
  const janelaRs = fs.readFileSync(new URL('../src-tauri/src/janela.rs', import.meta.url), 'utf8');
  assert.match(janelaRs, /\| "backuppar"( \| "minipend")?( \| "quadropend")?( \| "phonepop")?( \| "estrutura")?( \| "pdfescala")?( \| "ladoestrutura")?( \| "mesaestrutura")?( \| "mesacorrecao")?/, 'lado_prova_de aceita backuppar');
  const shim = fs.readFileSync(new URL('../casca-real/shim-boot.mjs', import.meta.url), 'utf8');
  assert.match(shim, /modo === 'backuppar'/, 'o dispatch chama a sonda');
  assert.match(shim, /sondarProvaBackupPar/, 'a sonda existe no shim');
  assert.match(shim, /guarda sintetica visivel=/, 'a sonda guarda a matéria sintética antes de clicar');
  const cascaHtml = fs.readFileSync(new URL('../casca.html', import.meta.url), 'utf8');
  assert.match(cascaHtml, /sondaBackupPar/, 'bloco embutido carrega a sonda');
});

test('roteiros do par R3: os dois passam pela guarda de isolamento com o mesmo rótulo', () => {
  for (const nome of ['capturar-153-r3par.mjs', 'provar-tauri-r3par.mjs']) {
    const fonte = fs.readFileSync(new URL(`../scripts/${nome}`, import.meta.url), 'utf8');
    assert.match(fonte, /criarBaseIsolada\('r3par'\)/, `${nome} cria a base isolada com o rótulo do par`);
    assert.match(fonte, /exigirMateriaSintetica/, `${nome} exige matéria sintética antes de fotografar`);
    assert.match(fonte, /2382×1526|1191, height: 763|width: 1191/, `${nome} semeia a janela do par (1191×763)`);
  }
});

test('sonda backuppar não roda fora de prova: o dispatch só chama com o modo exato', () => {
  const shim = fs.readFileSync(new URL('../casca-real/shim-boot.mjs', import.meta.url), 'utf8');
  assert.match(shim, /else if \(modo === 'backuppar'\) await sondarProvaBackupPar\(\);/, 'dispatch por modo exato');
});
