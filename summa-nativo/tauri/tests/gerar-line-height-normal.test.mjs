// @ts-check
/* Gerador de `line-height: normal` por fonte × tamanho (fatia
   line-height-normal-fiel, 17/12): lê as folhas fiéis e a tabela medida
   (`capturas-line-height-normal/fiel.json` × `porte-webkit.json`) e emite
   só as regras cuja cascata fiel deixa `normal` e cuja altura fiel difere
   do WebKit. Os testes cobrem o comportamento puro (tamanhos da escala,
   famílias, exclusões, erro fora da tabela) e falham se o módulo
   versionado ou a casca.html ficarem desatualizados ("shim inalterado"). */
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

import {
  calcularModuloLineHeightNormalDaArvore, gerarLineHeightNormal, lerRegrasCss,
  lerTokensFieis, montarModuloLineHeightNormal, montarTabelaMedida,
} from '../scripts/gerar-line-height-normal.mjs';
import {CSS_LINE_HEIGHT_NORMAL} from '../casca-real/line-height-normal-gerado.mjs';

const RAIZ = new URL('../', import.meta.url);
const TOKENS = lerTokensFieis(readFileSync(new URL('casca-real/style.css', RAIZ), 'utf8'));
const TABELA = montarTabelaMedida(
  JSON.parse(readFileSync(new URL('capturas-line-height-normal/fiel.json', RAIZ), 'utf8')),
  JSON.parse(readFileSync(new URL('capturas-line-height-normal/porte-webkit.json', RAIZ), 'utf8')),
);
const MODULO_VERSIONADO = readFileSync(new URL('casca-real/line-height-normal-gerado.mjs', RAIZ), 'utf8');
const CASCA = readFileSync(new URL('casca.html', RAIZ), 'utf8');

/** @param {string} css @param {string} [arquivo] @returns {string} */
function gerar(css, arquivo = 'casca-real/src/teste.css') {
  return gerarLineHeightNormal([{arquivo, css}], TOKENS, TABELA).css;
}

test('tabela medida: 12px Plex difere (16×15), 13px Plex empata, 13px STIX difere', () => {
  assert.deepEqual(TABELA.porFamilia.sans['12'], {fiel: 16, webkit: 15});
  assert.deepEqual(TABELA.porFamilia.sans['11'], {fiel: 14.5, webkit: 14});
  assert.deepEqual(TABELA.porFamilia.sans['13'], {fiel: 17, webkit: 17});
  assert.deepEqual(TABELA.porFamilia.serif['13'], {fiel: 16.5, webkit: 16});
  assert.deepEqual(TABELA.porFamilia.mono['12'], {fiel: 16, webkit: 15});
  assert.ok(TABELA.tamanhos.includes(11) && TABELA.tamanhos.includes(32), 'grade da sonda presente');
});

test('gera line-height da tabela só onde fiel ≠ WebKit, resolvendo tokens --fs-* e literais', () => {
  const css = gerar('.sm{font-size:var(--fs-sm)}.xs{font-size:var(--fs-xs)}'
    + '.md{font-size:var(--fs-md)}.lg{font-size:14px}.imp{font-size:var(--fs-sm)!important}');
  assert.equal(css, '.sm{line-height:16px}.xs{line-height:14.5px}.lg{line-height:18.5px}.imp{line-height:16px}');
});

test('escolhe a família da regra (sans, mono e serif) e preserva contexto @media/@container', () => {
  const css = gerar('@media (max-width:10px){.m{font-family:var(--font-mono);font-size:var(--fs-xl)}'
    + '.s{font-family:var(--serif);font-size:var(--fs-md)}.n{font-size:var(--fs-md)}}');
  assert.equal(css, '@media (max-width:10px){.m{line-height:19.5px}}@media (max-width:10px){.s{line-height:16.5px}}');
});

test('fica fora line-height explícito (propriedade ou font com /), KaTeX e herança de ancestral', () => {
  const css = gerar('.a{font-size:12px;line-height:1.5}.b{font:500 12px/1.2 sans-serif}'
    + '.sh{font:500 12px sans-serif}.pai{line-height:1.6}.pai .filho{font-size:12px}'
    + '.livros-exercicio{line-height:1.5}.livros-exercicio-head span{font-size:12px}'
    + '.katex{font-size:12px}.katex-display{font-size:12px}.ok{font-size:12px}');
  assert.equal(css, '.sh{line-height:16px}.ok{line-height:16px}');
});

test('arquivo com line-height em body/:root fica fora e soma de fontes relativas não quebra', () => {
  const css = gerar('body{font-size:16px;line-height:1.45}.a{font-size:12px}.b{font-size:1.1em}'
    + '.c{font-size:clamp(13px,3.1cqw,16px)}.d{font-size:9pt}.e{font-size:var(--reading-size)}');
  assert.equal(css, '');
});

test('tamanho fora da tabela erra com o valor recebido e os tamanhos esperados', () => {
  assert.throws(
    () => gerar('.x{font-size:12.3px}'),
    (erro) => {
      assert.match(String(erro.message), /12\.3px/);
      assert.match(String(erro.message), /esperados: 6, 7, 8, 9, 10, 11/);
      return true;
    },
  );
  assert.throws(
    () => gerar('.x{font-size:var(--fs-inexistente)}'),
    (erro) => {
      assert.match(String(erro.message), /--fs-inexistente/);
      assert.match(String(erro.message), /esperados: --fs-2xl/);
      return true;
    },
  );
});

test('régua de cascata rejeita seletor ancestral e mantém o que é normal', () => {
  const regras = lerRegrasCss('.a{font-size:12px}.b{line-height:1.5}.b .c{font-size:12px}', 'x.css');
  assert.equal(regras.length, 3);
  assert.equal(gerar('.b{line-height:1.5}.b .c{font-size:12px}.sem{font-size:12px}'), '.sem{line-height:16px}');
});

test('saída versionada e casca.html atualizadas — padrão "shim inalterado"', () => {
  const esperado = calcularModuloLineHeightNormalDaArvore();
  assert.equal(
    MODULO_VERSIONADO,
    esperado.modulo,
    'casca-real/line-height-normal-gerado.mjs desatualizado; rode node scripts/gerar-line-height-normal.mjs (padrão "shim inalterado")',
  );
  assert.equal(esperado.css, CSS_LINE_HEIGHT_NORMAL, 'CSS exportado difere do calculado das folhas fiéis');
  assert.ok(
    CASCA.includes(`const CSS_LINE_HEIGHT_NORMAL = ${JSON.stringify(esperado.css)};`),
    'casca.html desatualizado: rode node scripts/gerar-shim-casca.mjs (shim inalterado = CSS embutido igual ao módulo)',
  );
  assert.equal(esperado.regras.length > 250, true, `esperado o conjunto geral de regras; recebido ${esperado.regras.length}`);
  assert.ok(esperado.porArquivo['casca-real/src/settings/settings.css'] >= 15, 'regras das Configurações geradas');
  assert.ok(esperado.porArquivo['casca-real/src/review-notebook.css'] >= 10, 'regras do Caderno geradas');
  assert.ok(esperado.porArquivo['casca-real/src/help-about.css'] >= 16, 'regras do Sobre geradas');
  assert.ok(!CSS_LINE_HEIGHT_NORMAL.includes('.katex{'), 'KaTeX fora do CSS gerado');
  assert.ok(!CSS_LINE_HEIGHT_NORMAL.includes('.about-name{'), 'regra com font shorthand /1.2 fica fora');
});

test('grupo 1: CSS embutido em .mjs gera regras (Estatísticas, Busca, Notas, Backup e chip inline)', () => {
  const css = CSS_LINE_HEIGHT_NORMAL;
  for (const regra of [
    '.study-stats-head h2{line-height:19.5px}',
    '.study-stats-support{line-height:16px}',
    '.study-stats-timer p{line-height:16px}',
    '.study-stats-courses th{line-height:14.5px}',
    '.study-stats-courses td:first-child{line-height:16px}',
    '.study-stats-courses td{line-height:16.5px}',
    '.study-stats-usage summary{line-height:16px}',
    '.study-stats-usage p{line-height:16px}',
    '.study-stats-review-legend{line-height:16px}',
    '.study-stats-attempts h3{line-height:14.5px}',
    '.study-stats-attempts ol{line-height:16px}',
    '.study-search-result .study-search-meta{line-height:16px}',
    '.study-search-dialog .study-search-filter-label{line-height:16px}',
    '.study-search-reset{line-height:16px}',
    '.study-note-card .study-note-meta{line-height:16px}',
    '.study-note-actions button{line-height:16px}',
    '.study-notes-target{line-height:16px}',
    '.study-notes-dialog .study-notes-ref{line-height:16px}',
    '.study-notes-dialog .study-notes-bar label{line-height:16px}',
    '.mesa-bkp .mesa-bkp-head h2{line-height:19.5px}',
    '.mesa-bkp .mesa-bkp-field{line-height:16px}',
    '.mesa-bkp .mesa-bkp-status strong{line-height:16px}',
    '.mesa-bkp .mesa-bkp-status span{line-height:14.5px}',
    '.mesa-bkp .mesa-bkp-preview code{line-height:14.5px}',
    '#cfg-layout-preview-toggle{line-height:14.5px}',
  ]) {
    assert.ok(css.includes(regra), `regra do CSS dentro de .mjs ausente: esperado ${regra}`);
  }
  const esperado = calcularModuloLineHeightNormalDaArvore();
  for (const arquivo of [
    'casca-real/src/study/study-stats.mjs', 'casca-real/src/study/study-search.mjs',
    'casca-real/src/pdf/pdf-notes.mjs', 'casca-real/src/backup-panel-style.mjs',
    'casca-real/src/settings/layout-settings.mjs', 'casca-real/src/study/study-stats-attempts.mjs',
    'casca-real/src/study/study-stats-review.mjs',
  ]) {
    assert.ok((esperado.porArquivo[arquivo] || 0) > 0, `folha embutida sem regra gerada: ${arquivo}`);
  }
});

test('grupo 1: não vaza para elemento com line-height explícito ou herdado', () => {
  const css = CSS_LINE_HEIGHT_NORMAL;
  assert.ok(css.includes('.study-stats-head h2{line-height:19.5px}'), 'controle: regras das folhas .mjs carregadas');
  for (const proibido of [
    '.study-stats-headline{', '.study-stats-close{', '.study-stats-value{', '.study-stats-foot p{',
    '.study-search-filter-summary p{', '.study-search-result .study-search-snippet{',
    '.study-note-card .study-note-quote{', '.study-note-body{',
    '.study-notes-dialog #study-note-quote{',
    '.mesa-bkp p{', '.mesa-bkp .mesa-bkp-check{', '.mesa-bkp .mesa-bkp-import p{', '.mesa-bkp .mesa-bkp-transcript-text{',
    '.phone-address code{',
  ]) {
    assert.ok(!css.includes(proibido), `regra nova mudaria elemento com line-height explícito/efetivo: ${proibido}`);
  }
  assert.ok(
    !css.includes('.study-notes-dialog #study-note-quote{'),
    'textarea #study-note-quote herda line-height:1.5 de textarea (composer.css:173-178) e o override de 16.5px encolhia a caixa de 63px para 54px',
  );
});

test('grupo 2: resolve tamanhos relativos determináveis e lista o resto com motivo', () => {
  const css = gerar(
    '.escopo{--tam:12px}.escopo .x{font-size:var(--tam)}'
    + '.soma{font-size:calc(10px + 2px)}'
    + '.pto{font-size:9pt}'
    + '.em{font-size:1.2em}'
    + '.clamp{font-size:clamp(13px,3.1cqw,16px)}'
    + '.leitura{font-size:var(--reading-size)}',
  );
  assert.equal(css, '.escopo .x{line-height:16px}.soma{line-height:16px}.pto{line-height:16px}');
  const arvore = calcularModuloLineHeightNormalDaArvore();
  assert.ok(Array.isArray(arvore.lacunas) && arvore.lacunas.length > 0, 'lacunas dos tamanhos relativos listadas');
  const acha = (seletor) => arvore.lacunas.find((l) => l.seletor === seletor);
  const calc = acha('.guide-next-name');
  assert.ok(calc, 'declaração calc de .guide-next-name listada');
  assert.equal(calc.resolvidoPx, 20, 'calc(var(--fs-2xl) + var(--space-0)) = 20px');
  assert.match(calc.motivo, /line-height explícito/i);
  const clamp = acha('.reader-sheet');
  assert.ok(clamp, 'clamp de .reader-sheet listado');
  assert.match(clamp.motivo, /cqw|contêiner|clamp/i);
  const qr = acha('.qr-read');
  assert.ok(qr, 'var(--qr-text-small) listado');
  assert.equal(qr.resolvidoPx, 11, '--qr-text-small definido uma vez no .qr = 11px');
  assert.match(qr.motivo, /HOST_CSS|1\.5/);
});

test('grupo 2: não vaza para line-height explícito e mantém a poda por especificidade', () => {
  const css = gerar(
    '.pai{line-height:1.5}.pai .filho{font-size:var(--fs-sm)}'
    + '.base{font-size:12px}.base.alt{font-size:calc(13px + 0px)}'
    + '.travado{font-size:calc(10px + 2px);line-height:1.2}',
  );
  assert.equal(css, '');
});

test('grupo 3: regra dirigida para #tutor-state e herança em DOM montado por JS', () => {
  const css = CSS_LINE_HEIGHT_NORMAL;
  assert.ok(css.includes('#tutor-state .chat-empty{line-height:16px}'), 'p.chat-empty de #tutor-state com 16px');
  assert.ok(css.includes('.livros-marcas-ir q{line-height:16.5px}'), 'q do botão de marcas (STIX 13px normal) com 16,5px');
  assert.ok(css.includes('.livros-marcas-form q{line-height:16.5px}'), 'q do formulário de marcas (STIX 13px normal) com 16,5px');
  assert.ok(css.includes('.mascote .tr-z1{line-height:32.5px}'), 'tr-z1 herda serif de .mascote :is(.tr-z): 32,5px');
  assert.ok(css.includes('.mascote .tr-z2{line-height:22.5px}'), 'tr-z2 herda serif de .mascote :is(.tr-z): 22,5px');
  assert.ok(!css.includes('.mascote .tr-z1{line-height:33.5px}'), 'tr-z1 não usa a tabela sans por engano');
  assert.ok(!css.includes('.mascote .tr-z2{line-height:23.5px}'), 'tr-z2 não usa a tabela sans por engano');
});

test('grupo 3: não vaza para herança de line-height explícito em DOM montado por JS', () => {
  const css = CSS_LINE_HEIGHT_NORMAL;
  assert.ok(css.includes('#tutor-state .chat-empty{line-height:16px}'), 'controle: regra dirigida carregada');
  assert.ok(!css.includes('.study-search-filter-summary p{'), 'p herda line-height:1.5 de .study-dialog p');
  assert.ok(!css.includes('.study-note-card .study-note-quote{'), 'p.study-note-quote herda line-height:1.5 de .study-dialog p');
  assert.ok(!css.includes('.study-note-body{'), 'p.study-note-body herda line-height:1.5 de .study-dialog p');
  assert.ok(!css.includes('.ts-actions button{'), '13px Plex empata na tabela (17×17), sem regra');
});

test('fiel 1.5.3: .code-lang herda line-height:1.6 de .message e fica fora do gerador', () => {
  /* desk/src/tutor/tutor-chat.css:146 (.message{line-height:1.6}) e :230
     (.code-lang só fixa font-size:var(--fs-2xs)=11px); o rótulo vive em
     .codeblock>.code-head dentro de .message.body (markdown.mjs:277-281;
     talkview.core.js:424-428). O override de 11px substituía a herança. */
  assert.equal(gerar('.code-lang{font-size:var(--fs-2xs)}'), '', '.code-lang não emite override de line-height');
  const css = CSS_LINE_HEIGHT_NORMAL;
  assert.ok(!css.includes('.code-lang{'), '.code-lang fora do CSS gerado (herda 1.6 de .message)');
  assert.ok(css.includes('#ctx-meter{line-height:14.5px}'), 'controle: regra vizinha de 11px sans preservada');
  assert.ok(css.includes('.step-output-retry{line-height:16px}'), 'controle: regra vizinha preservada');
  assert.ok(css.includes('.chat-head .session-title{line-height:18.5px}'), 'controle: título da sessão preservado');
  const arvore = calcularModuloLineHeightNormalDaArvore();
  assert.ok(!arvore.regras.some((r) => r.seletor === '.code-lang'), 'árvore de regras sem .code-lang');
  assert.ok(arvore.regras.some((r) => r.seletor === '.step-output-retry'), 'árvore mantém as demais regras aceitas');
});

test('auditoria 24-lh: as 21 regras excluídas ficam fora do gerado', () => {
  const css = CSS_LINE_HEIGHT_NORMAL;
  const arvore = calcularModuloLineHeightNormalDaArvore();
  for (const seletor of [
    '.img-wrap .img-copy',
    '.note-heading',
    '.quiz-sent',
    '.quiz-pending',
    '.quiz-dismissed',
    '.quiz-note',
    '.quiz-explain',
    '.quiz-details',
    '.quiz-question-block .cq-header',
    '.history-media-note',
    '.history-media-retry',
    '#free-pdf-content',
    '.guide-topic code',
    '#composer-foot>#context-line',
    '.livros-resolver',
    '.release-badge',
    '.release-signup',
    '.release-login-body p',
    '.release-command code',
    '.release-login-foot',
    '.pdf-panel>.pdf-title :is(strong,.pdf-select,.page-number)',
  ]) {
    assert.ok(!css.includes(`${seletor}{`), `seletor excluído ainda no CSS gerado: ${seletor}`);
    assert.ok(!arvore.regras.some((r) => r.seletor === seletor), `seletor excluído ainda na árvore de regras: ${seletor}`);
  }
});
