// @ts-check
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import path from 'node:path';
import {test} from 'node:test';
import {fileURLToPath} from 'node:url';

import {
  LARGURA_LINHA_FIEL, PADDING_HORIZONTAL_LISTA, decodificarKeptRolagem,
  larguraDaBarra, lerArgumentosRolagemLinux, resumirLargurasRolagem,
} from '../scripts/provar-tauri-opencode-rolagem-linux.mjs';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const RAIZ_REPO = path.resolve(RAIZ, '..', '..');
const ler = (/** @type {string} */ relativo) => readFileSync(path.join(RAIZ, relativo), 'utf8').replace(/\r\n/g, '\n');
const workflow = readFileSync(path.join(RAIZ_REPO, '.github/workflows/summa-nativo-tauri-builds.yml'), 'utf8').replace(/\r\n/g, '\n');

test('harness rolamento Linux: argumentos, kept e resumo largura da barra (puro)', () => {
  const opcoes = lerArgumentosRolagemLinux(['--binario', '/tmp/porte', '--tema', 'escuro', '--saida', 'saida-x']);
  assert.equal(opcoes.binario, path.resolve('/tmp/porte'));
  assert.equal(opcoes.tema, 'escuro');
  assert.equal(opcoes.saida, path.resolve('saida-x'));
  assert.equal(opcoes.timeoutMs, 240000);
  assert.equal(lerArgumentosRolagemLinux(['--binario', '/tmp/porte']).tema, 'claro', 'tema padrão claro');
  assert.throws(() => lerArgumentosRolagemLinux([]), /--binario=null; esperado o binário do porte/);
  assert.throws(() => lerArgumentosRolagemLinux(['--binario', '/tmp/porte', '--tema', 'azul']), /--tema="azul"; esperado claro\|escuro/);
  assert.throws(() => lerArgumentosRolagemLinux(['--binario', '/tmp/porte', '--timeout-ms', '0']), /--timeout-ms="0"; esperado número de ms > 0/);

  const despejo = {linhas: [{caminho: 'body', attrs: {role: 'listbox'}, rect: [773, 133, 314, 321]}]};
  const metricas = {listRect: [773, 133, 314, 321], textoLinhas: {caixaLista: [773, 133, 314, 321], linhas: []}};
  const b64 = (/** @type {unknown} */ valor) => Buffer.from(JSON.stringify(valor)).toString('base64');
  assert.deepEqual(
    decodificarKeptRolagem(JSON.stringify([{b64: b64(despejo)}, {b64: b64(metricas)}]), 'topo'),
    {despejo, metricas},
  );
  assert.throws(() => decodificarKeptRolagem('[]', 'topo'), /topo: item 0 sem b64/);
  assert.throws(() => decodificarKeptRolagem(JSON.stringify([{b64: b64(despejo)}]), 'topo'), /topo: item 1 sem b64/);
  assert.throws(() => decodificarKeptRolagem(JSON.stringify([{b64: b64(despejo)}, {b64: Buffer.from('nope').toString('base64')}]), 'topo'),
    /topo: item 1 b64 não decodifica em JSON/);
  assert.throws(() => decodificarKeptRolagem(JSON.stringify([{b64: b64(despejo)}, {b64: b64([1])}]), 'topo'),
    /topo: item 1 recebido \[1\]; esperado objeto de métricas/);

  assert.equal(PADDING_HORIZONTAL_LISTA, 10, 'padding horizontal do .model-list (4 + 6 px)');
  assert.equal(LARGURA_LINHA_FIEL, 293, 'linha da fiel medida no par (314 − 10 − 11)');
  assert.equal(larguraDaBarra(314, 293), 11, 'Chromium: 314 − 10 − 293 = 11');
  assert.equal(larguraDaBarra(314, 291), 13, 'WebKit/macOS: 314 − 10 − 291 = 13');
  assert.equal(larguraDaBarra(314, 289), 15, 'WebKitGTK hipotético: 314 − 10 − 289 = 15');

  const comLinha = (/** @type {number} */ largura) => ({
    listRect: [773, 133, 314, 321],
    textoLinhas: {
      caixaLista: [773, 133, 314, 321],
      linhas: [{rect: [777, 137, largura, 48]}, {rect: [777, 201, largura, 64]}],
    },
  });
  const mac = resumirLargurasRolagem(comLinha(291));
  assert.equal(mac.larguraLista, 314);
  assert.equal(mac.larguraLinha, 291);
  assert.equal(mac.larguraBarra, 13, 'largura da barra pela conta 314 − 10 − linha');
  assert.equal(mac.linhaComPaddingRight4, 293, 'padding-right 4px (padding total 8) devolve os 293px da fiel');
  assert.equal(mac.linhasVisiveis, 2);
  assert.deepEqual(mac.largurasLinhas, [291]);
  const chromium = resumirLargurasRolagem(comLinha(293));
  assert.equal(chromium.larguraBarra, 11);
  assert.equal(chromium.linhaComPaddingRight4, 295, 'sem barra sobrando, o padding extra tiraria 2px');
  const gtkFino = resumirLargurasRolagem(comLinha(289));
  assert.equal(gtkFino.larguraBarra, 15);
  assert.equal(gtkFino.linhaComPaddingRight4, 291);
  assert.throws(() => resumirLargurasRolagem({listRect: [773, 133, 314, 321], textoLinhas: {linhas: []}}),
    /esperado ao menos uma \.model-row visível/);
  assert.throws(() => resumirLargurasRolagem({}), /esperado caixa da lista com largura > 0/);
});

test('harness rolamento Linux: usa a sonda modelosrolagem, semente travada, X11 e fake (sem kill por nome)', () => {
  const fonte = ler('scripts/provar-tauri-opencode-rolagem-linux.mjs');
  assert.match(fonte, /montarEstadoTravado\('opencode-host'/, 'semente vem do módulo travado (guarda-sementes)');
  assert.match(fonte, /SUMMA_NATIVO_LADO_PROVA: 'modelosrolagem'/, 'reusa a sonda modelosrolagem (janela.rs + shim-boot)');
  assert.match(fonte, /SUMMA_NATIVO_TUTOR_FAKE: '1'/, 'tutor fake mora no próprio harness');
  assert.match(fonte, /FAKE_OPENCODE_MANY_MODELS: MODELOS_FAKE/, 'catálogo fake com linhas suficientes para rolar');
  assert.match(fonte, /criarBaseIsolada\(/, 'base isolada comum');
  assert.match(fonte, /lancarAppIsolado\(/, 'lançamento pela função única');
  assert.match(fonte, /'xdotool'/, 'clique/geometria por xdotool (Xvfb)');
  assert.match(fonte, /process\.platform !== 'linux'/, 'recusa fora do Linux');
  assert.match(fonte, /process\.env\.DISPLAY/, 'exige DISPLAY do Xvfb');
  assert.ok(!/\bpkill\b|\bkillall\b|pgrep\s+-f/.test(fonte), 'sem kill por nome/pattern');
  assert.ok(!fonte.includes('prova-zen'), 'não usa a feature prova-zen (build debug do job)');
  assert.ok(!/writeFileSync\([^)]*tutor-sessoes\.json/.test(fonte), 'harness não escreve estado de estudo no próprio roteiro');
  const janelaRs = ler('src-tauri/src/janela.rs');
  const shim = ler('casca-real/shim-boot.mjs');
  assert.match(janelaRs, /"modelosrolagem"/, 'allowlist do Rust aceita modelosrolagem');
  assert.match(shim, /modo === 'modelosrolagem'\) await sondarProvaRolagem\(\)/, 'despacho do shim chama a sonda');
});

test('workflow: medição da barra fina só no dispatch manual, sem afrouxar o job existente', () => {
  assert.match(workflow, /medir_rolagem_linux:\n\s+description:[\s\S]*?default: false/,
    'entrada do dispatch nasce desligada (push não paga)');
  const gate = /if: \$\{\{ (?:(?:success|always)\(\) && )?github\.event_name == 'workflow_dispatch' && inputs\.medir_rolagem_linux == true \}\}/g;
  assert.equal((workflow.match(gate) || []).length, 2, 'medição e artefato no gate manual');
  assert.match(workflow, /node scripts\/provar-tauri-opencode-rolagem-linux\.mjs --binario "\$BIN" --tema "\$tema" --saida provas-rolagem-linux/,
    'passo chama o harness Linux');
  assert.match(workflow, /Xvfb :97/, 'Xvfb próprio da medição');
  assert.match(workflow, /for tema in claro escuro/, 'dois temas');
  assert.match(workflow, /name: rolagem-linux-webkitgtk/, 'artefato com a medição');
  assert.match(workflow, /path: summa-nativo\/tauri\/provas-rolagem-linux\//, 'artefato da pasta da prova');
  assert.match(workflow, /node scripts\/prova-dois-monitores-linux\.mjs/, 'prova existente dos dois monitores intacta');
  assert.match(workflow, /medir_tutor_linux:\n\s+description:[\s\S]*?default: false/, 'entrada do tutor intacta');
  const inicio = workflow.indexOf('Medir barra fina do popover de modelos Linux/WebKitGTK (Xvfb)');
  assert.ok(inicio > workflow.indexOf('dois-monitores-linux:'), 'passo mora no job dois-monitores-linux');
  const fimPasso = workflow.indexOf('\n      - name:', inicio);
  const bloco = workflow.slice(inicio, fimPasso > inicio ? fimPasso : undefined);
  assert.ok(!bloco.includes('continue-on-error'), 'hard-fail: medição ausente não é mascarada');
  assert.match(bloco, /cat provas-rolagem-linux\/resumo-\*\.json/, 'resumo vai para o sumário do runner');
});
