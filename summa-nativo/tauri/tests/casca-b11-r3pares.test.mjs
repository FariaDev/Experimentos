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
import {modoDeProvaAceito} from './apoio-modos-prova.mjs';
import {analisarJanelasAlerta, selecionarJanelaNova} from '../scripts/provar-tauri-r3par.mjs';

test('sonda backuppar: Rust aceita o modo, shim despacha e o artefato carrega a sonda', () => {
  assert.ok(modoDeProvaAceito('backuppar'), 'lado_prova_de aceita backuppar');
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

test('janelas.swift --alerta: lista a UserNotificationCenter e o parser ignora área 0', () => {
  const fonte = fs.readFileSync(new URL('../scripts/janelas.swift', import.meta.url), 'utf8');
  assert.match(fonte, /CommandLine\.arguments\[1\] == "--alerta"/, 'o modo --alerta existe');
  assert.match(fonte, /NSRunningApplication\.runningApplications\(withBundleIdentifier:\s*"com\.apple\.UserNotificationCenter"\)/,
    'seleciona as janelas de com.apple.UserNotificationCenter');
  assert.match(fonte, /kCGWindowOwnerPID/, 'o modo <pid> segue filtrando pelo dono');
  assert.match(fonte, /Int32\(CommandLine\.arguments\[1\]\)/, 'o modo <pid> segue aceitando o pid numérico');
  assert.deepEqual(
    analisarJanelasAlerta([
      '101 500 10,20,300,200',
      '102 500 0,0,0,0',
      '103 501 40,50,0,120',
      'lixo 502 1,2,3,4',
      '',
    ].join('\n')),
    [{id: 101, pidDono: 500, x: 10, y: 20, w: 300, h: 200}],
    'formato "<numero> <pidDono> x,y,w,h" com janela de área 0 fora',
  );
});

test('esperarJanelaNova: aceita janela nova do app ou da UserNotificationCenter com pidDono', () => {
  const app = {id: 11, x: 1, y: 2, w: 100, h: 80};
  const alerta = {id: 22, pidDono: 999, x: 10, y: 20, w: 300, h: 200};
  assert.deepEqual(
    selecionarJanelaNova({pid: 77, idsAntes: new Set([1]), janelasApp: [app]}),
    {...app, pidDono: 77},
    'janela nova do app volta com o pid do app em pidDono',
  );
  assert.deepEqual(
    selecionarJanelaNova({pid: 77, idsAntes: new Set([1]), idsAlertaAntes: new Set([20]), janelasAlerta: [alerta]}),
    alerta,
    'janela nova da UserNotificationCenter volta com o pidDono dela',
  );
  assert.equal(
    selecionarJanelaNova({pid: 77, idsAntes: new Set([11]), idsAlertaAntes: new Set([22]), janelasApp: [app], janelasAlerta: [alerta]}),
    null,
    'janelas já vistas (app ou alerta) não contam',
  );
  assert.equal(
    selecionarJanelaNova({
      pid: 77, idsAntes: new Set(),
      janelasApp: [{id: 12, x: 0, y: 0, w: 0, h: 50}],
      janelasAlerta: [{id: 23, pidDono: 999, x: 0, y: 0, w: 50, h: 0}],
    }),
    null,
    'área 0 nunca é escolhida',
  );
});

test('provar-tauri-r3par: alerta dirigido pelo pidDono, CONFIRMAR_FRACAO e pasta importada definidos', () => {
  const fonte = fs.readFileSync(new URL('../scripts/provar-tauri-r3par.mjs', import.meta.url), 'utf8');
  assert.match(fonte, /fotografarEtapa\('previa', 'previa'\);\r?\n\s*const idsAlertaAntes = new Set\(\(await janelasDoAlerta\(\)/,
    'snapshot idsAlertaAntes logo após fotografar a prévia');
  assert.match(fonte, /fotoJanelaId\(dialogoConfirmar\.pidDono, dialogoConfirmar\.id/,
    'foto do diálogo ativa o pid dono (UserNotificationCenter), não o app');
  assert.match(fonte, /gestosPid\(dialogoConfirmar\.pidDono, 'key'/,
    'Enter/Esc vai para o pid dono do alerta');
  assert.match(fonte, /gestosPid\(dialogoConfirmar\.pidDono, 'clickabs'/,
    'clique no confirmar não rouba o foco para o app principal');
  assert.doesNotMatch(fonte, /CONFIRMAR_FRACAO_JANELA/, 'sem o identificador inexistente');
  assert.match(fonte, /dialogoConfirmar\.x \+ CONFIRMAR_FRACAO\.x \* dialogoConfirmar\.w/,
    'fração calibrada dentro do retângulo do diálogo nativo');
  assert.doesNotMatch(fonte, /\bpastaImportada\b/, 'sem variável indefinida');
  assert.match(fonte, /dirigirPicker\(pid, paths\.importada\)/, '2º picker aponta para a pasta sintética');
});
