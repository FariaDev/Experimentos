// @ts-check
/* Guardas do dossiê scrollbar-classica-linux (Duet 19/12 19:2x, item 3):
   `GTK_OVERLAY_SCROLLING=0` só no ambiente do processo filho dos harnesses
   Linux (Tutor e Host OpenCode); nenhum código de app tocado. O dispatch
   manual `medir_scrollbar_classica_linux` roda no job dois-monitores-linux
   com a fiel 1.5.3 Linux real no mesmo run, os dois temas, comparações e
   artefato próprios; push nenhum paga os passos. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import path from 'node:path';

import {
  acharPreEPai, compararTema, formatarTexto, resumirRolagem,
} from '../scripts/comparar-fiel-porte-linux.mjs';
import {
  ambienteComGtkOverlayScrolling as ambienteGtkTutor,
  lerArgumentosTutorLinux,
} from '../scripts/provar-tauri-tutormesa-linux.mjs';
import {
  LARGURA_LINHA_FIEL, PADDING_HORIZONTAL_LISTA,
  ambienteComGtkOverlayScrolling as ambienteGtkRolagem,
  decodificarKeptRolagem, larguraDaBarra, lerArgumentosRolagemLinux, resumirLargurasRolagem,
} from '../scripts/provar-tauri-opencode-rolagem-linux.mjs';

const RAIZ = new URL('..', import.meta.url);
const RAIZ_REPO = new URL('../../../', import.meta.url);
const ler = (/** @type {string} */ relativo) => readFileSync(new URL(relativo, RAIZ), 'utf8').replace(/\r\n/g, '\n');
const fonteTutor = ler('scripts/provar-tauri-tutormesa-linux.mjs');
const fonteRolagem = ler('scripts/provar-tauri-opencode-rolagem-linux.mjs');
const workflow = readFileSync(new URL('.github/workflows/summa-nativo-tauri-builds.yml', RAIZ_REPO), 'utf8').replace(/\r\n/g, '\n');

/**
 * Compila uma árvore {tag, texto?, attrs?, rect, filhos?} no despejo
 * compacto do `despejarEstrutura` (pais, nth-of-type por tag, estilos).
 * @param {any} raiz
 * @param {{locale?: string}} [opcoes]
 */
function compilar(raiz, opcoes = {}) {
  const tags = [];
  const linhas = [];
  /** @param {any} no @param {number} pai @param {any[]} irmaos */
  const visitar = (no, pai, irmaos) => {
    const tag = no.tag || 'div';
    let ti = tags.indexOf(tag);
    if (ti < 0) { tags.push(tag); ti = tags.length - 1; }
    const nth = irmaos.filter((s) => (s.tag || 'div') === tag).length + 1;
    irmaos.push(no);
    const indice = linhas.length;
    linhas.push([pai, ti, nth, no.texto || '', no.attrs || {}, no.rect, 0]);
    const irmaosDosFilhos = [];
    for (const filho of no.filhos || []) visitar(filho, indice, irmaosDosFilhos);
    return indice;
  };
  visitar(raiz, -1, []);
  return {
    locale: opcoes.locale ?? 'pt-BR',
    propriedades: ['color'],
    estilos: [['rgb(0, 0, 0)']],
    tags,
    linhas,
  };
}

/** @param {any[]} filhos */
const corpo = (filhos) => ({tag: 'body', rect: [0, 0, 1190, 731], filhos});

/**
 * Mesa do tutor mínima para a rolagem: #messages (390 px) > article >
 * div > div.codeblock > pre; larguras do par c30c013d (fiel 356/354,
 * porte 366/364).
 * @param {{larguraArtigo: number, larguraCodeblock: number, larguraPre: number}} larguras
 */
function arvoreTutor({larguraArtigo, larguraCodeblock, larguraPre}) {
  return corpo([
    {tag: 'main', rect: [0, 44, 1190, 687], filhos: [
      {tag: 'aside', rect: [800, 44, 390, 687], filhos: [
        {tag: 'div', attrs: {id: 'messages'}, rect: [800, 84, 390, 403], filhos: [
          {tag: 'article', rect: [812, 1, larguraArtigo, 460], filhos: [
            {tag: 'div', rect: [812, 1, larguraArtigo, 428], filhos: [
              {tag: 'div', rect: [812, 326, larguraCodeblock, 104], filhos: [
                {tag: 'pre', rect: [813, 356, larguraPre, 73]},
              ]},
            ]},
          ]},
        ]},
      ]},
    ]},
  ]);
}

/**
 * Medição mínima do `medirPreMono` com o wrapper `.katex` de índice 4
 * (`b4`, largura de coluna 356 × 366).
 * @param {number} larguraB4
 */
function medicaoRolagem(larguraB4) {
  return {
    dom: {
      pre: {rect: [813, 356, 354, 73], lineHeight: '23.25px', padding: ['12px', '12px', '12px', '12px']},
      codePre: {rect: [825, 369.75, 270, 43], lineHeight: '23.25px'},
      constSpan: {rect: [825, 369.75, 45, 19]},
      preTexto: [[825, 369.75, 45, 19], [825, 393.75, 153, 19]],
    },
    katex: [{}, {}, {}, {}, {rect: [812, 120, larguraB4, 29]}, {}, {}],
  };
}

test('harness Tutor Linux: --gtk-overlay-scrolling vai só no ambiente do filho', () => {
  assert.equal(lerArgumentosTutorLinux(['--binario', '/tmp/porte']).gtkOverlayScrolling, null,
    'sem a opção, o regime overlay de sempre');
  const classica = lerArgumentosTutorLinux(['--binario', '/tmp/porte', '--tema', 'claro', '--gtk-overlay-scrolling', '0']);
  assert.equal(classica.gtkOverlayScrolling, '0');
  assert.throws(() => lerArgumentosTutorLinux(['--binario', '/tmp/porte', '--gtk-overlay-scrolling', '2']),
    /--gtk-overlay-scrolling="2"; esperado 0\|1/);
  assert.throws(() => lerArgumentosTutorLinux(['--binario', '/tmp/porte', '--gtk-overlay-scrolling']),
    /--gtk-overlay-scrolling=null; esperado 0\|1/);

  const base = {HOME: '/tmp/home', PATH: '/usr/bin'};
  const congelado = JSON.stringify(base);
  assert.equal(ambienteGtkTutor(base, null), base, 'sem pedido: mesmo objeto, nada de env nova');
  const comClassica = ambienteGtkTutor(base, '0');
  assert.deepEqual(comClassica, {...base, GTK_OVERLAY_SCROLLING: '0'});
  assert.equal(JSON.stringify(base), congelado, 'não muta o ambiente base (processo pai intacto)');
  assert.equal('GTK_OVERLAY_SCROLLING' in base, false);
  assert.throws(() => ambienteGtkTutor(base, /** @type {any} */ ('2')), /esperado '0'\|'1'\|null/);

  assert.match(fonteTutor, /GTK_OVERLAY_SCROLLING: valor/, 'env entra pelo objeto novo do filho');
  assert.match(fonteTutor, /ambienteComGtkOverlayScrolling\(ambienteIsolado\(iso,/, 'o env do filho passa pela base isolada');
  assert.ok(!/process\.env\.GTK_OVERLAY_SCROLLING\s*=/.test(fonteTutor), 'o harness não altera o próprio process.env');
  assert.match(fonteTutor, /lancarAppIsolado\(iso, binario, \[\], \{env: ambiente/, 'filho recebe o ambiente montado');
});

test('harness OpenCode Linux: argumentos, kept, largura da barra e env do filho', () => {
  const opcoes = lerArgumentosRolagemLinux(['--binario', '/tmp/porte', '--tema', 'escuro', '--saida', 'saida-x']);
  assert.equal(opcoes.binario, path.resolve('/tmp/porte'));
  assert.equal(opcoes.tema, 'escuro');
  assert.equal(opcoes.saida, path.resolve('saida-x'));
  assert.equal(opcoes.timeoutMs, 240000);
  assert.equal(opcoes.gtkOverlayScrolling, null);
  assert.equal(lerArgumentosRolagemLinux(['--binario', '/tmp/porte']).tema, 'claro', 'tema padrão claro');
  assert.equal(lerArgumentosRolagemLinux(['--binario', '/tmp/porte', '--gtk-overlay-scrolling', '0']).gtkOverlayScrolling, '0');
  assert.throws(() => lerArgumentosRolagemLinux([]), /--binario=null; esperado o binário do porte/);
  assert.throws(() => lerArgumentosRolagemLinux(['--binario', '/tmp/porte', '--tema', 'azul']), /--tema="azul"; esperado claro\|escuro/);
  assert.throws(() => lerArgumentosRolagemLinux(['--binario', '/tmp/porte', '--timeout-ms', '0']), /--timeout-ms="0"; esperado número de ms > 0/);
  assert.throws(() => lerArgumentosRolagemLinux(['--binario', '/tmp/porte', '--gtk-overlay-scrolling', '2']),
    /--gtk-overlay-scrolling="2"; esperado 0\|1/);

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
  assert.equal(larguraDaBarra(314, 289), 15, 'WebKitGTK clássico hipotético: 314 − 10 − 289 = 15');

  const comLinha = (/** @type {number} */ largura) => ({
    listRect: [773, 133, 314, 321],
    textoLinhas: {
      caixaLista: [773, 133, 314, 321],
      linhas: [{rect: [777, 137, largura, 48]}, {rect: [777, 201, largura, 64]}],
    },
  });
  const overlay = resumirLargurasRolagem(comLinha(304));
  assert.equal(overlay.larguraLista, 314);
  assert.equal(overlay.larguraLinha, 304);
  assert.equal(overlay.larguraBarra, 0, 'WebKitGTK overlay atual: 314 − 10 − 304 = 0 (run 50544683337)');
  const chromium = resumirLargurasRolagem(comLinha(293));
  assert.equal(chromium.larguraLinha, LARGURA_LINHA_FIEL);
  assert.equal(chromium.larguraBarra, 11);
  assert.equal(chromium.linhaComPaddingRight4, 295, 'com barra de 11 px, padding-right 4px tiraria 2 px');
  assert.throws(() => resumirLargurasRolagem({listRect: [773, 133, 314, 321], textoLinhas: {linhas: []}}),
    /esperado ao menos uma \.model-row visível/);

  const base = {HOME: '/tmp/home', PATH: '/usr/bin'};
  const congelado = JSON.stringify(base);
  assert.equal(ambienteGtkRolagem(base, null), base, 'sem pedido: mesmo objeto');
  assert.deepEqual(ambienteGtkRolagem(base, '0'), {...base, GTK_OVERLAY_SCROLLING: '0'});
  assert.equal(JSON.stringify(base), congelado, 'não muta o ambiente base');
  assert.throws(() => ambienteGtkRolagem(base, /** @type {any} */ ('2')), /esperado '0'\|'1'\|null/);
  assert.match(fonteRolagem, /GTK_OVERLAY_SCROLLING: valor/);
  assert.match(fonteRolagem, /ambienteComGtkOverlayScrolling\(ambienteIsolado\(iso,/, 'env do filho pela base isolada');
  assert.ok(!/process\.env\.GTK_OVERLAY_SCROLLING\s*=/.test(fonteRolagem), 'não altera o process.env do harness');

  assert.match(fonteRolagem, /montarEstadoTravado\('opencode-host'/, 'semente vem do módulo travado (guarda-sementes)');
  assert.match(fonteRolagem, /SUMMA_NATIVO_LADO_PROVA: 'modelosrolagem'/, 'reusa a sonda modelosrolagem (janela.rs + shim-boot)');
  assert.match(fonteRolagem, /SUMMA_NATIVO_TUTOR_FAKE: '1'/);
  assert.match(fonteRolagem, /FAKE_OPENCODE_MANY_MODELS: MODELOS_FAKE/);
  assert.match(fonteRolagem, /criarBaseIsolada\(/);
  assert.match(fonteRolagem, /lancarAppIsolado\(/);
  assert.match(fonteRolagem, /'xdotool'/);
  assert.match(fonteRolagem, /process\.platform !== 'linux'/);
  assert.match(fonteRolagem, /process\.env\.DISPLAY/);
  assert.ok(!/\bpkill\b|\bkillall\b|pgrep\s+-f/.test(fonteRolagem), 'sem kill por nome/pattern');
  assert.ok(!fonteRolagem.includes('prova-zen'));
  assert.ok(!/writeFileSync\([^)]*tutor-sessoes\.json/.test(fonteRolagem));
  const janelaRs = ler('src-tauri/src/janela.rs');
  const shim = ler('casca-real/shim-boot.mjs');
  assert.match(janelaRs, /"modelosrolagem"/, 'allowlist do Rust aceita modelosrolagem');
  assert.match(shim, /modo === 'modelosrolagem'\) await sondarProvaRolagem\(\)/, 'despacho do shim chama a sonda');
});

test('comparador: resumo de rolagem (#messages, barra derivada, codeblock, pre, b4)', () => {
  const fiel = compilar(arvoreTutor({larguraArtigo: 356, larguraCodeblock: 356, larguraPre: 354}));
  const porte = compilar(arvoreTutor({larguraArtigo: 366, larguraCodeblock: 366, larguraPre: 364}), {locale: 'C'});
  const r = compararTema(fiel, porte, {
    medicaoFiel: medicaoRolagem(356),
    medicaoPorte: medicaoRolagem(366),
  });
  assert.deepEqual(r.rolagem.fiel.mensagens, [800, 84, 390, 403]);
  assert.deepEqual(r.rolagem.porte.mensagens, [800, 84, 390, 403]);
  assert.equal(r.rolagem.fiel.paddingH, 12, 'offset esquerdo do artigo = padding horizontal (--space-5)');
  assert.equal(r.rolagem.porte.paddingH, 12);
  assert.equal(r.rolagem.fiel.barra, 10, 'fiel Linux/Chromium: 390 − 24 − 356 = 10');
  assert.equal(r.rolagem.porte.barra, 0, 'porte WebKitGTK overlay: 390 − 24 − 366 = 0');
  assert.equal(r.rolagem.delta.barra, 10);
  assert.equal(r.rolagem.fiel.codeblock?.[2], 356);
  assert.equal(r.rolagem.porte.codeblock?.[2], 366);
  assert.equal(r.rolagem.fiel.pre?.[2], 354);
  assert.equal(r.rolagem.porte.pre?.[2], 364);
  assert.equal(r.rolagem.fiel.b4?.[2], 356, 'b4 = katex[4] (wrapper de largura de coluna)');
  assert.equal(r.rolagem.porte.b4?.[2], 366);
  assert.deepEqual([r.rolagem.delta.codeblock, r.rolagem.delta.pre, r.rolagem.delta.b4], [10, 10, 10]);

  const texto = formatarTexto({claro: r});
  assert.match(texto, /rolagem \(#messages\): fiel=\[800,84,390,403\] porte=\[800,84,390,403\] paddingH fiel=12 porte=12 barra fiel=10 porte=0 delta=10/);
  assert.match(texto, /larguras: codeblock fiel=356 porte=366 delta=10; pre fiel=354 porte=364 delta=10; b4 \(katex\[4\]\) fiel=356 porte=366 delta=10/);

  const expandido = {locale: 'pt-BR', linhas: []};
  const resumoSem = resumirRolagem(expandido, expandido, {}, {});
  assert.equal(resumoSem.fiel.barra, null, 'sem #messages não inventa barra');
  assert.equal(resumoSem.fiel.b4, null, 'sem katex[4] não inventa b4');
  assert.equal(acharPreEPai(expandido).pre, null);
});

test('workflow: gate manual separado medir_scrollbar_classica_linux, sem custo no push', () => {
  assert.match(workflow, /medir_scrollbar_classica_linux:\n\s+description:[\s\S]*?default: false/,
    'entrada do dispatch nasce desligada (push não paga)');
  const gateNovo = /if: \$\{\{ (?:(?:success|always)\(\) && )?github\.event_name == 'workflow_dispatch' && inputs\.medir_scrollbar_classica_linux == true \}\}/g;
  assert.equal((workflow.match(gateNovo) || []).length, 3, 'Tutor clássico, Host OpenCode e artefato no gate manual');
  const gateFiel = /if: \$\{\{ github\.event_name == 'workflow_dispatch' && \(inputs\.medir_tutor_linux == true \|\| inputs\.medir_scrollbar_classica_linux == true\) \}\}/g;
  assert.equal((workflow.match(gateFiel) || []).length, 3, 'checkout/preparo/medição da fiel 1.5.3 no mesmo dispatch');
  assert.equal((workflow.match(/--gtk-overlay-scrolling 0/g) || []).length, 2, 'opção só nos 2 harnesses do experimento');
  assert.ok(!workflow.includes('medir_rolagem_linux'), 'não ressuscita o gate antigo da barra fina');
  assert.match(workflow, /node scripts\/provar-tauri-tutormesa-linux\.mjs --binario "\$BIN" --tema "\$tema" --saida "\$D" --gtk-overlay-scrolling 0/);
  assert.match(workflow, /node scripts\/provar-tauri-opencode-rolagem-linux\.mjs --binario "\$BIN" --tema "\$tema" --saida provas-scrollbar-classica-opencode --gtk-overlay-scrolling 0/);
  assert.match(workflow, /analisar-tutormesa-katex-codigo\.mjs --dir "\$D" --json > "\$D\/analise-katex-codigo\.json"/);
  assert.match(workflow, /comparar-fiel-porte-linux\.mjs --dir "\$D" --json > "\$D\/comparacao-fiel-linux\.json"/);
  assert.match(workflow, /Xvfb :96 -screen 0 2600x1800x24/);
  assert.match(workflow, /Xvfb :95 -screen 0 1600x1000x24 -dpi 96/);
  assert.match(workflow, /name: scrollbar-classica-linux-webkitgtk/);
  assert.match(workflow, /provas-scrollbar-classica\/\n\s+summa-nativo\/tauri\/provas-scrollbar-classica-opencode\//);
  assert.match(workflow, /node scripts\/prova-dois-monitores-linux\.mjs/, 'prova existente dos dois monitores intacta');

  const inicioJob = workflow.indexOf('dois-monitores-linux:');
  for (const nome of [
    'Medir Tutor Linux com barra clássica (GTK_OVERLAY_SCROLLING=0 no filho)',
    'Medir Host OpenCode Linux com barra clássica (GTK_OVERLAY_SCROLLING=0 no filho)',
    'Artefato dossiê scrollbar clássica Linux (WebKitGTK)',
  ]) {
    const pos = workflow.indexOf(nome);
    assert.ok(pos > inicioJob, `${nome}: mora no job dois-monitores-linux`);
  }
  const bloco = (/** @type {string} */ nome) => {
    const i = workflow.indexOf(nome);
    assert.ok(i > 0, `${nome} presente`);
    const fim = workflow.indexOf('\n      - name:', i + nome.length);
    return workflow.slice(i, fim > i ? fim : undefined);
  };
  for (const nome of [
    'Medir Tutor Linux com barra clássica',
    'Medir Host OpenCode Linux com barra clássica',
  ]) {
    const trecho = bloco(nome);
    assert.ok(!trecho.includes('continue-on-error'), `${nome}: hard-fail`);
    assert.match(trecho, /for tema in claro escuro/, `${nome}: dois temas`);
  }
});
