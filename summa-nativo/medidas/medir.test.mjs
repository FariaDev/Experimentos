// @ts-check
/* Testes da parte pura de medir.mjs/medir-nucleo.mjs/medir-summa.mjs:
   estatística, linhas JSON do contrato, árvore de processos (tabela falsa,
   com nome) e mapeamento das marcas summa:*. Rode: node --test medir.test.mjs */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import {
  arvoreDeProcessos, deltaCpuNaJanela, ehProcessoWebKit, executavelDoApp, interpretarFootprintKB,
  lerArgumentosMedicao, montarResumoRodadas,
  novaRodadaBase, parsearLinhasEventos, parsearTabelaProcessos,
  resumoEstatistico, somarProcessos, tempoPsParaSegundos,
} from './medir.mjs';
import {
  interpretarMarcasJsonl, mapearMarcasParaEventos, mesclarSnapshotMarcas, prepararRuntimeSumma,
} from './medir-summa.mjs';

test('resumoEstatistico: mediana e quartis por interpolação linear', () => {
  assert.deepEqual(resumoEstatistico([]), null);
  assert.deepEqual(resumoEstatistico([5]), {n: 1, mediana: 5, media: 5, min: 5, max: 5, p25: 5, p75: 5});
  const r = resumoEstatistico([40, 10, 30, 20]);
  assert.ok(r);
  assert.equal(r.mediana, 25);
  assert.equal(r.p25, 17.5);
  assert.equal(r.p75, 32.5);
  assert.equal(r.min, 10);
  assert.equal(r.max, 40);
});

test('parsearLinhasEventos: só JSON de contrato entra', () => {
  const eventos = parsearLinhasEventos([
    '{"evento":"primeira_pintura","epoch_ms":100}',
    'log qualquer do app',
    '[INFO] {"não é evento"}',
    '{"evento":"sem_epoch"}',
    '{"evento":"","epoch_ms":3}',
    '{"evento":"rolagem_fim","epoch_ms":"tarde"}',
    '{"evento":"primeira_pagina_pdf","epoch_ms":250}',
  ]);
  assert.deepEqual(eventos, [
    {evento: 'primeira_pintura', epoch_ms: 100},
    {evento: 'primeira_pagina_pdf', epoch_ms: 250},
  ]);
});

test('tempoPsParaSegundos e parsearTabelaProcessos com comando espaçado', () => {
  assert.equal(tempoPsParaSegundos('0:01.50'), 1.5);
  assert.equal(tempoPsParaSegundos('1:02:03.50'), 3723.5);
  assert.equal(tempoPsParaSegundos('lixo'), 0);
  const tabela = parsearTabelaProcessos([
    '    1     0  21744  78:11.31 /sbin/launchd',
    '  101   100 524288   0:02.00 Summa Helper (Renderer) --type=renderer',
    '',
    'linha quebrada',
  ].join('\n'));
  assert.equal(tabela.length, 2);
  assert.equal(tabela[1].pid, 101);
  assert.equal(tabela[1].comando, 'Summa Helper (Renderer) --type=renderer');
  assert.equal(tabela[1].cpuS, 2);
});

test('arvoreDeProcessos: descendentes + XPC WebKit atribuído, fora exclui', () => {
  const tabela = [
    {pid: 100, ppid: 1, rssKB: 10, cpuS: 1, comando: 'Summa'},
    {pid: 101, ppid: 100, rssKB: 20, cpuS: 2, comando: 'Summa Helper (Renderer)'},
    {pid: 102, ppid: 101, rssKB: 30, cpuS: 3, comando: 'Summa Helper (GPU)'},
    {pid: 200, ppid: 1, rssKB: 99, cpuS: 9, comando: 'OutroApp'},
    {pid: 300, ppid: 1, rssKB: 40, cpuS: 4, comando: '/System/Library/Frameworks/WebKit.framework/com.apple.WebKit.WebContent'},
    {pid: 301, ppid: 1, rssKB: 50, cpuS: 5, comando: '/System/Library/Frameworks/WebKit.framework/com.apple.WebKit.GPU'},
  ];
  const arvore = arvoreDeProcessos(tabela, 100, new Set([300]));
  assert.deepEqual([...arvore].sort((a, b) => a - b), [100, 101, 102, 300]);
  // WebKit da baseline (301) não entra sem atribuição; raiz morta só traz extras presentes
  assert.equal(arvore.has(301), false);
  assert.deepEqual([...arvoreDeProcessos(tabela, 999, new Set([300, 999]))], [300]);
  assert.equal(ehProcessoWebKit(tabela[4].comando), true);
  assert.equal(ehProcessoWebKit(tabela[0].comando), false);
  const soma = somarProcessos(tabela, arvore);
  assert.equal(soma.rssKB, 10 + 20 + 30 + 40);
  assert.equal(soma.cpuS, 1 + 2 + 3 + 4);
});

test('deltaCpuNaJanela: baseline antes da janela e PID que nasce dentro', () => {
  /** @type {Parameters<typeof deltaCpuNaJanela>[0]} */
  const amostras = [
    {t: 0, rssKB: 0, cpuS: 0, presentes: [10], rssPorPid: {}, cpuPorPid: {10: 10}},
    {t: 1000, rssKB: 0, cpuS: 0, presentes: [10, 11], rssPorPid: {}, cpuPorPid: {10: 12, 11: 0.5}},
    {t: 2000, rssKB: 0, cpuS: 0, presentes: [10, 11], rssPorPid: {}, cpuPorPid: {10: 15, 11: 2.5}},
  ];
  const delta = deltaCpuNaJanela(amostras, 0, 2000);
  assert.equal(delta.cpuS, 7); // PID10: 15−10; PID11 (nasceu dentro): 2.5−0.5
  assert.equal(delta.janelaS, 2);
  assert.deepEqual(deltaCpuNaJanela([], 0, 1000), {cpuS: 0, janelaS: 1});
});

test('interpretarFootprintKB: unidades do cabeçalho e lixo', () => {
  assert.equal(interpretarFootprintKB('app [123]: 64-bit    Footprint: 117 MB (16384 bytes per page)'), 117 * 1024);
  assert.equal(interpretarFootprintKB('Footprint: 512 KB'), 512);
  assert.equal(interpretarFootprintKB('Footprint: 1.5 GB'), 1.5 * 1024 * 1024);
  assert.equal(interpretarFootprintKB('Footprint: 2048 B'), 2);
  assert.equal(interpretarFootprintKB('sem cabeçalho'), null);
});

test('montarResumoRodadas: vazio não inventa métrica; duas rodadas resumem', () => {
  assert.deepEqual(montarResumoRodadas([]), {});
  const r1 = novaRodadaBase(1, 'medida', 0, [0, 0, 0], []);
  r1.valida = true;
  r1.duracaoAtePrimeiraPaginaMs = 100;
  r1.memoriaParado = {rssKB: 1000, footprintKB: 900, footprintPorPid: {}, pids: []};
  const r2 = novaRodadaBase(2, 'medida', 0, [0, 0, 0], []);
  r2.valida = true;
  r2.duracaoAtePrimeiraPaginaMs = 300;
  const resumo = montarResumoRodadas([r1, r2]);
  assert.equal(resumo['ate_primeira_pagina_ms']?.mediana, 200);
  assert.equal(resumo['memoria_parado_footprint_kb']?.mediana, 900);
  assert.equal('rolagem_ms' in resumo, false);
});

test('lerArgumentosMedicao: padrões, --runs e erro com valor/formato esperado', () => {
  const padrao = lerArgumentosMedicao(['--alvo', 'gpui', '--exe', '/bin/x']);
  assert.equal(padrao.runs, 7);
  assert.equal(padrao.rolar, true);
  const custom = lerArgumentosMedicao(['--alvo=tauri', '--exe=/bin/x', '--runs', '3', '--sem-rolar']);
  assert.equal(custom.alvo, 'tauri');
  assert.equal(custom.runs, 3);
  assert.equal(custom.rolar, false);
  assert.throws(
    () => lerArgumentosMedicao(['--alvo', 'blink', '--exe', '/bin/x']),
    /--alvo: recebi "blink"; esperado gpui, tauri ou summa/,
  );
  assert.throws(
    () => lerArgumentosMedicao(['--exe', '/bin/x']),
    /--alvo: recebi ausente; esperado um valor após --alvo/,
  );
});

test('marcas summa: jsonl do main, merge com evicção e mapeamento p/ contrato', () => {
  const doMain = interpretarMarcasJsonl('{"proc":"main","name":"summa:main-boot","epochMs":100}\n{"proc":"main","name":"summa:app-ready","epochMs":200}\nlinha cortada');
  assert.deepEqual(doMain, [
    {name: 'summa:main-boot', epochMs: 100},
    {name: 'summa:app-ready', epochMs: 200},
  ]);
  const snap1 = mesclarSnapshotMarcas(new Map(), [
    {name: 'summa:first-paint', epochMs: 500},
    {name: 'summa:pdf-page-rendered', epochMs: 900},
    {name: 'summa:pdf-page-rendered', epochMs: 950},
  ]);
  // Snapshot tardio (buffer já virou): first-paint sumiu, rendered continua
  const snap2 = mesclarSnapshotMarcas(snap1, [
    {name: 'summa:pdf-page-rendered', epochMs: 900},
    {name: 'summa:pdf-page-rendered', epochMs: 950},
    {name: 'summa:pdf-page-rendered', epochMs: 1200},
    {name: 'summa:pdf-page-rendered', epochMs: 1300},
    {name: 'summa:pdf-page-rendered', epochMs: 1400},
  ]);
  assert.equal(snap2.get('summa:first-paint')?.primeiraEpochMs, 500);
  assert.equal(snap2.get('summa:pdf-page-rendered')?.primeiraEpochMs, 900);
  assert.equal(snap2.get('summa:pdf-page-rendered')?.contagem, 5);
  // Buffer cheio de marcas repetidas: contagem satura, ultimaEpochMs continua
  const cheio1 = mesclarSnapshotMarcas(new Map(), Array.from({length: 150}, (_, i) => ({name: 'summa:pdf-page-rendered', epochMs: 1000 + i})));
  const cheio2 = mesclarSnapshotMarcas(cheio1, Array.from({length: 150}, (_, i) => ({name: 'summa:pdf-page-rendered', epochMs: 1150 + i})));
  assert.equal(cheio2.get('summa:pdf-page-rendered')?.contagem, 150);
  assert.equal(cheio2.get('summa:pdf-page-rendered')?.ultimaEpochMs, 1299);
  assert.equal(snap1.get('summa:pdf-page-rendered')?.contagem, 2); // entrada não foi mutada

  const mapeado = mapearMarcasParaEventos([
    ...doMain,
    {name: 'summa:ready-to-show', epochMs: 450},
    {name: 'summa:first-paint', epochMs: 500},
    {name: 'summa:pdf-page-rendered', epochMs: 900},
  ]);
  assert.deepEqual(mapeado.primeiraPintura, {epochMs: 500, marca: 'summa:first-paint'});
  assert.equal(mapeado.primeiraPaginaPdfEpochMs, 900);
  assert.equal(mapeado.mainBootEpochMs, 100);
  const fallback = mapearMarcasParaEventos([{name: 'summa:ready-to-show', epochMs: 450}]);
  assert.deepEqual(fallback.primeiraPintura, {epochMs: 450, marca: 'summa:ready-to-show'});
});

test('prepararRuntimeSumma: config/desk sintéticos apontam p/ cópia do PDF', () => {
  const pdfFalso = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'medir-test-pdf-')), 'falso.pdf');
  fs.writeFileSync(pdfFalso, 'conteudo-pdf-falso');
  const runtime = prepararRuntimeSumma(pdfFalso);
  try {
    const config = JSON.parse(fs.readFileSync(path.join(runtime.runtimeDir, 'config.json'), 'utf8'));
    const desk = JSON.parse(fs.readFileSync(path.join(runtime.runtimeDir, 'desk.json'), 'utf8'));
    assert.equal(config.vaultPath, path.join(runtime.runtimeDir, 'learning'));
    assert.equal(desk.courseId, 'MedidaA');
    assert.equal(desk.pdfs[0].path, runtime.pdfCopiado);
    assert.equal(fs.readFileSync(runtime.pdfCopiado, 'utf8'), 'conteudo-pdf-falso');
    assert.ok(runtimeMarksCorrigido(runtime));
  } finally {
    fs.rmSync(runtime.raiz, {recursive: true, force: true});
    fs.rmSync(path.dirname(pdfFalso), {recursive: true, force: true});
  }
});

test('executavelDoApp: CFBundleExecutable Electron, não nome presumido do pacote', async () => {
  const raiz = fs.mkdtempSync(path.join(os.tmpdir(), 'medir-test-app-'));
  try {
    const app = path.join(raiz, 'Summa.app');
    const macos = path.join(app, 'Contents', 'MacOS');
    fs.mkdirSync(macos, {recursive: true});
    fs.writeFileSync(path.join(macos, 'Electron'), 'stub');
    fs.writeFileSync(path.join(app, 'Contents', 'Info.plist'),
      '<?xml version="1.0" encoding="UTF-8"?><plist version="1.0"><dict><key>CFBundleExecutable</key><string>Electron</string></dict></plist>');
    assert.equal(await executavelDoApp(app), path.join(macos, 'Electron'));
  } finally {
    fs.rmSync(raiz, {recursive: true, force: true});
  }
});

/**
 * @param {{marksFile: string, runtimeDir: string}} runtime
 * @returns {boolean} marksFile dentro da raiz temporária e runtime criado
 */
function runtimeMarksCorrigido(runtime) {
  return runtime.marksFile.endsWith('marks.jsonl') && fs.existsSync(runtime.runtimeDir);
}
