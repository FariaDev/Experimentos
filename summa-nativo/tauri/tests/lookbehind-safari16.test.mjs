// @ts-check
/* Equivalência das trocas de lookbehind do build (scripts/lookbehind-porte.mjs)
   contra as regex originais, rodando no Node (que suporta lookbehind):
   - stream-blocks (matemática e código inline);
   - error-detail (ABSOLUTE_PATH);
   - template-tokens (crase exata montada em new RegExp).
   Exige os mesmos casamentos, índices, grupos, lastIndex e substituições no
   corpus de borda + textos com semente fixa, e a mesma saída das funções
   públicas que usam essas regex. Também prova que fonte alterada falha com
   recebido/esperado e mede textos de 200 mil caracteres. */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {performance} from 'node:perf_hooks';
import {fileURLToPath, pathToFileURL} from 'node:url';

import {TROCAS, aplicarTrocasLookbehind} from '../scripts/lookbehind-porte.mjs';

const RAIZ = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const LOOKBEHIND = /\(\?<[=!]/;

/** @param {string} codigo @returns {Promise<any>} */
function importarDados(codigo) {
  return import('data:text/javascript;base64,' + Buffer.from(codigo).toString('base64'));
}

/** Reescreve imports relativos/Node para URLs absolutas (o módulo vira data: URL). @param {string} codigo @param {string} origem @returns {string} */
function reescreverImports(codigo, origem) {
  return codigo.replace(/from '([^']+)'/g, (todo, spec) => {
    if (spec.includes('node_modules/')) {
      const rel = spec.slice(spec.indexOf('node_modules/'));
      return `from '${pathToFileURL(path.join(RAIZ, ...rel.split('/'))).href}'`;
    }
    if (spec.startsWith('.')) return `from '${pathToFileURL(path.resolve(path.dirname(origem), spec)).href}'`;
    return todo;
  });
}

/**
 * Importa uma fonte como módulo data:, reescrevendo imports e exportando nomes
 * internos extras para a prova de equivalência.
 * @param {string} origem arquivo de onde o código veio
 * @param {string} codigo
 * @param {string[]} [extras]
 * @returns {Promise<any>}
 */
function importarFonte(origem, codigo, extras = []) {
  const corpo = reescreverImports(codigo, origem) + (extras.length ? `\nexport { ${extras.join(', ')} };\n` : '');
  return importarDados(corpo);
}

const STREAM_ORIGEM = path.join(RAIZ, 'src', 'chat', 'stream-blocks.mjs');
const streamOriginal = fs.readFileSync(STREAM_ORIGEM, 'utf8');
const streamTrocado = aplicarTrocasLookbehind(streamOriginal, STREAM_ORIGEM);
const STREAM_ORIG = await importarFonte(STREAM_ORIGEM, streamOriginal, ['DOLLAR', 'SINGLE_DOLLAR', 'MATH_SOURCE', 'BLOCK_MATH_OPENER', 'INLINE_CODE']);
const STREAM_TROCA = await importarFonte(STREAM_ORIGEM, streamTrocado, ['criarMatcherDollar', 'criarMatcherMatematica', 'criarMatcherBlocoMatematica', 'criarMatcherAberturaSingle', 'INLINE_CODE']);

const ERRO_ORIGEM = path.join(RAIZ, 'src', 'error-detail.mjs');
const erroOriginal = fs.readFileSync(ERRO_ORIGEM, 'utf8');
const erroTrocado = aplicarTrocasLookbehind(erroOriginal, ERRO_ORIGEM);
const ERRO_ORIG = await importarFonte(ERRO_ORIGEM, erroOriginal, ['ABSOLUTE_PATH']);
const ERRO_TROCA = await importarFonte(ERRO_ORIGEM, erroTrocado, ['ABSOLUTE_PATH', 'correspondenciasCaminhosAbsolutos', 'substituirCaminhosAbsolutos']);

const TEMPLATE_ORIGEM = path.join(RAIZ, 'casca-real', 'src', 'materials', 'template-tokens.mjs');
const PROTECT_ORIGEM = path.join(RAIZ, 'casca-real', 'src', 'materials', 'template-protect.mjs');
const protectUrl = 'data:text/javascript;base64,' + Buffer.from(reescreverImports(fs.readFileSync(PROTECT_ORIGEM, 'utf8'), PROTECT_ORIGEM)).toString('base64');
const templateOriginal = fs.readFileSync(TEMPLATE_ORIGEM, 'utf8');
const templateTrocado = aplicarTrocasLookbehind(templateOriginal, TEMPLATE_ORIGEM);
function importarTemplate(codigo, extras) {
  const protectFileUrl = pathToFileURL(PROTECT_ORIGEM).href;
  const corpo = reescreverImports(codigo, TEMPLATE_ORIGEM).replace(`from '${protectFileUrl}'`, `from '${protectUrl}'`) + (extras.length ? `\nexport { ${extras.join(', ')} };\n` : '');
  return importarDados(corpo);
}
const TEMPLATE_ORIG = await importarTemplate(templateOriginal, []);
const TEMPLATE_TROCA = await importarTemplate(templateTrocado, ['criarMatcherCraseExata']);

/** @param {number} semente @returns {() => number} */
function sorteioComSemente(semente) {
  let estado = semente >>> 0;
  return () => {
    estado = (Math.imul(estado, 1664525) + 1013904223) >>> 0;
    return estado / 4294967296;
  };
}

/** @param {() => number} sorteio @param {string[]} alfabeto @param {number} quantidade @param {number} tamanhoMax @returns {string[]} */
function textosGerados(sorteio, alfabeto, quantidade, tamanhoMax) {
  const textos = [];
  for (let n = 0; n < quantidade; n += 1) {
    const tamanho = Math.floor(sorteio() * (tamanhoMax + 1));
    let texto = '';
    for (let i = 0; i < tamanho; i += 1) texto += alfabeto[Math.floor(sorteio() * alfabeto.length)];
    textos.push(texto);
  }
  return textos;
}

const BORDAS = [
  '', ' ', '\n', '\n\n', '\r\n\r\n', 'a', 'á', 'çãõ', '😀', '👩‍👩‍👧', 'a\u0301',
  '$', '$$', '$$$', '$$$$', '$$$$$', '$x$', '$x$$y$', '$x$5', '$x$5$', '$x$ y', '$ x$', '$x $',
  '$$x$$', '$$x$$y$$', '$$a$$$$b$$', 'a $x$ b', 'custa $5 e $6', 'R$5,00', '\\$x$', '\\\\$x$', '\\\\\\$x$',
  '\\$', '\\\\$', '\\\\\\$', '$x\\$', '$x\\\\$', '\\\\(', '\\\\)', '\\[', '\\]', '\\[x\\]', '\\(x\\)',
  '\\[a\\(b\\)c\\]', '\\[a\\]\\[b\\]', '\\(a\\)\\(b\\)', '\\[a\\]\\(b\\)', '\\\\[a\\\\]', '$$ \\n $$',
  '$$a\nb$$', '$a\nb$', '$a\n\nb$', '$a $', '$ a$', '$a$b', '$a$😀', '😀$a$😀', 'é $x$ ç',
  '`a`', '``a``', '```a```', '````a````', '`````a`````', '`a` `b`', '`a``b`', '``a`b``', '`a``b``',
  '`a\n\nb`', '`a\n \nb`', '`a\n\t \nb`', '`a\r\n\r\nb`', '`a\r\n\t\r\nb`', '`a\n\nb', '`a', '`', '``',
  '```', '`a``', '``a`', '\\`a`', '\\\\`a`', '\\\\\\`a`', '`\\`a`', 'x `echo $HOME` y', '$x$ `y` $$z$$',
  '```js\nconst x = `$a$`;\n```\n', '```\n$x$\n```\n\nfim', 'a\n\nb\n', 'a\n\nb', '- a\n\n- b\n',
  'a\n\n<b>x</b>\n', '[x]: /url\n\n[x]\n', '> a\n\n> b\n', '    code\n\npar\n',
  '/Users/ana/x.pdf', "EACCES: permission denied, open '/Users/ana/a.pdf'", '~/a/b', '~x/a/b',
  'C:\\Users\\a\\b', '\\\\server\\share\\x', 'desk/package.json', '/a/b', '/a/', '//a/', '///a/b',
  'x/a/b', '.a/b', '-a/b', '_a/b', '!a/b', '(/a/b)', '[/c/d]', '(/a/b)(/c/d)', 'x/a!/b/', '/a/ /b/',
  'C:\\a\\b:C:\\c\\d', 'a\n/b/c', '/a/b? /c/d', '😀/a/b', 'é/a/b', '`/a/b`', '"/a/b"', "'C:\\a\\b'",
];

const GERAL = ['$', '\\', '`', '\n', '\r', ' ', '\t', '[', ']', '(', ')', '{', '}', 'a', 'b', 'x', '1', '5', 'é', 'ç', '😀', '#', '*', '~', '/', '.', '_', '-', ':', 'C', 'R', '\n\n', '$$'];
const CAMINHOS = ['/', '\\', '~', 'C', ':', 'a', 'b', '!', '.', '-', '_', ' ', '(', ')', '\'', '"', '`', '\n', 'é', '😀', '\\\\', '\\/', 'x', '1', ':', '?'];
const CORPUS_STREAM = [...BORDAS, ...textosGerados(sorteioComSemente(20261217), GERAL, 700, 42)];
const CORPUS_CAMINHOS = [...BORDAS, ...textosGerados(sorteioComSemente(20261218), CAMINHOS, 500, 46)];
const CORPUS_TEMPLATE = [...BORDAS, ...textosGerados(sorteioComSemente(20261219), GERAL, 700, 46)];

/** @param {any} match */
function fotoDoMatch(match) {
  return {index: match.index, itens: Array.from(match), groups: match.groups ?? null, input: match.input};
}

/**
 * Roda um regex/matcher global do início até falhar, devolvendo todas as fotos
 * e o lastIndex final (0 após falha, como manda o exec global).
 * @param {any} matcher
 * @param {string} texto
 * @param {number} [inicio]
 */
function coletarExecucoes(matcher, texto, inicio = 0) {
  matcher.lastIndex = inicio;
  const saida = [];
  let match;
  let passos = 0;
  while ((match = matcher.exec(texto))) {
    saida.push({...fotoDoMatch(match), lastIndexDepois: matcher.lastIndex});
    passos += 1;
    if (passos > 20000) throw new Error('exec não terminou (loop)');
  }
  return {saida, lastIndexFinal: matcher.lastIndex};
}

test('lookbehind-porte: todas as cópias do porte trocam sem sobrar lookbehind', () => {
  const alvos = [
    'src/chat/stream-blocks.mjs',
    'casca-real/src/chat/stream-blocks.mjs',
    'src/error-detail.mjs',
    'casca-real/src/error-detail.mjs',
    'casca-real/src/materials/template-tokens.mjs',
  ];
  for (const relativo of alvos) {
    const abs = path.join(RAIZ, ...relativo.split('/'));
    const original = fs.readFileSync(abs, 'utf8');
    assert.match(original, LOOKBEHIND, `${relativo} deveria ter lookbehind na fonte original`);
    const trocado = aplicarTrocasLookbehind(original, abs);
    assert.doesNotMatch(trocado, LOOKBEHIND, `${relativo} ainda tem lookbehind depois da troca`);
  }
  const outro = path.join(RAIZ, 'src', 'markdown.mjs');
  const codigo = fs.readFileSync(outro, 'utf8');
  assert.equal(aplicarTrocasLookbehind(codigo, outro), codigo, 'módulo fora da lista não pode mudar');
});

test('lookbehind-porte: fonte alterada falha dizendo o recebido e o esperado', () => {
  const arquivos = {
    '/src/chat/stream-blocks.mjs': path.join(RAIZ, 'casca-real', 'src', 'chat', 'stream-blocks.mjs'),
    '/src/error-detail.mjs': path.join(RAIZ, 'casca-real', 'src', 'error-detail.mjs'),
    '/src/materials/template-tokens.mjs': path.join(RAIZ, 'casca-real', 'src', 'materials', 'template-tokens.mjs'),
  };
  for (const troca of TROCAS) {
    const caminho = arquivos[troca.sufixo];
    const original = fs.readFileSync(caminho, 'utf8').replace(/\r\n/g, '\n');
    for (const parte of troca.partes) {
      const quebrado = parte.de.slice(0, 8) + '/*alterado*/' + parte.de.slice(8);
      const alterado = original.replace(parte.de, () => quebrado);
      assert.notEqual(alterado, original);
      assert.throws(
        () => aplicarTrocasLookbehind(alterado, caminho),
        (erro) => {
          assert.match(String(erro.message), /lookbehind-porte/);
          assert.match(String(erro.message), /recebido:/);
          assert.match(String(erro.message), /esperado:/);
          assert.ok(String(erro.message).includes(parte.de), 'mensagem deve mostrar o trecho esperado');
          return true;
        },
        `${troca.id} deveria falhar quando o trecho muda`,
      );
    }
  }
});

test('lookbehind-safari16: stream-blocks mantém casamentos, índices, grupos e funções públicas', () => {
  const comparacoes = [
    ['MATH_SOURCE', new RegExp(STREAM_ORIG.MATH_SOURCE, 'g'), STREAM_TROCA.criarMatcherMatematica()],
    ['SINGLE_DOLLAR+lookahead', new RegExp(STREAM_ORIG.SINGLE_DOLLAR + String.raw`(?=[A-Za-z\\({])`, 'g'), STREAM_TROCA.criarMatcherAberturaSingle()],
    ['BLOCK_MATH_OPENER', new RegExp(STREAM_ORIG.BLOCK_MATH_OPENER, 'g'), STREAM_TROCA.criarMatcherBlocoMatematica()],
    ['INLINE_CODE', STREAM_ORIG.INLINE_CODE, STREAM_TROCA.INLINE_CODE],
  ];
  for (const texto of CORPUS_STREAM) {
    for (const [nome, original, troca] of comparacoes) {
      assert.deepEqual(coletarExecucoes(troca, texto), coletarExecucoes(original, texto), `${nome} divergiu em ${JSON.stringify(texto)}`);
      const inicios = [0, 1, Math.floor(texto.length / 2), texto.length, texto.length + 1];
      for (const inicio of inicios) {
        const a = coletarExecucoes(original, texto, inicio).saida[0] ?? null;
        const b = coletarExecucoes(troca, texto, inicio).saida[0] ?? null;
        assert.deepEqual(b, a, `${nome} divergiu com lastIndex=${inicio} em ${JSON.stringify(texto)}`);
      }
    }
    const dollarOriginal = new RegExp(STREAM_ORIG.DOLLAR);
    const dollarTroca = STREAM_TROCA.criarMatcherDollar();
    assert.equal(dollarTroca.test(texto), dollarOriginal.test(texto), `DOLLAR.test divergiu em ${JSON.stringify(texto)}`);
    for (const linha of texto.split('\n')) assert.equal(dollarTroca.test(linha), dollarOriginal.test(linha));

    assert.deepEqual(STREAM_TROCA.codeRanges(texto), STREAM_ORIG.codeRanges(texto), `codeRanges divergiu em ${JSON.stringify(texto)}`);
    assert.deepEqual([...STREAM_TROCA.mathMatches(texto)].map(fotoDoMatch), [...STREAM_ORIG.mathMatches(texto)].map(fotoDoMatch), `mathMatches divergiu em ${JSON.stringify(texto)}`);
    assert.deepEqual(STREAM_TROCA.mathSpans(texto), STREAM_ORIG.mathSpans(texto), `mathSpans divergiu em ${JSON.stringify(texto)}`);
    assert.deepEqual(STREAM_TROCA.openMathRange(texto), STREAM_ORIG.openMathRange(texto), `openMathRange divergiu em ${JSON.stringify(texto)}`);
    assert.deepEqual(STREAM_TROCA.splitStreamBlocks(texto), STREAM_ORIG.splitStreamBlocks(texto), `splitStreamBlocks divergiu em ${JSON.stringify(texto)}`);
  }
});

test('lookbehind-safari16: error-detail mantém casamentos, substituições e funções públicas', () => {
  for (const texto of CORPUS_CAMINHOS) {
    const originais = coletarExecucoes(ERRO_ORIG.ABSOLUTE_PATH, texto).saida;
    const trocadas = [...ERRO_TROCA.correspondenciasCaminhosAbsolutos(texto)].map((m) => ({...fotoDoMatch(m), lastIndexDepois: m.index + m[0].length}));
    assert.deepEqual(trocadas, originais, `ABSOLUTE_PATH divergiu em ${JSON.stringify(texto)}`);
    assert.equal(
      ERRO_TROCA.substituirCaminhosAbsolutos(texto, '…/'),
      texto.replace(ERRO_ORIG.ABSOLUTE_PATH, '…/'),
      `substituição divergiu em ${JSON.stringify(texto)}`,
    );
    assert.equal(ERRO_TROCA.causeText(texto), ERRO_ORIG.causeText(texto), `causeText(divergiu) em ${JSON.stringify(texto)}`);
    assert.equal(ERRO_TROCA.causeText(new Error(texto)), ERRO_ORIG.causeText(new Error(texto)), `causeText(Error) divergiu em ${JSON.stringify(texto)}`);
    assert.equal(ERRO_TROCA.causeArg(new Error(texto)), ERRO_ORIG.causeArg(new Error(texto)), `causeArg divergiu em ${JSON.stringify(texto)}`);
  }
});

test('lookbehind-safari16: template-tokens mantém casamentos e tokenização', () => {
  for (const tamanho of [1, 2, 3, 4, 5, 6]) {
    const original = new RegExp('(?<!`)`{' + tamanho + '}(?!`)', 'g');
    const troca = TEMPLATE_TROCA.criarMatcherCraseExata(tamanho);
    for (const texto of CORPUS_TEMPLATE) {
      assert.deepEqual(coletarExecucoes(troca, texto), coletarExecucoes(original, texto), `crase ${tamanho} divergiu em ${JSON.stringify(texto)}`);
      const inicios = [0, 1, Math.floor(texto.length / 2), texto.length, texto.length + 1];
      for (const inicio of inicios) {
        original.lastIndex = inicio;
        troca.lastIndex = inicio;
        const a = original.exec(texto);
        const b = troca.exec(texto);
        assert.deepEqual(
          b ? {index: b.index, itens: Array.from(b), lastIndex: troca.lastIndex} : {index: null, lastIndex: troca.lastIndex},
          a ? {index: a.index, itens: Array.from(a), lastIndex: original.lastIndex} : {index: null, lastIndex: original.lastIndex},
          `crase ${tamanho} divergiu com lastIndex=${inicio} em ${JSON.stringify(texto)}`,
        );
      }
    }
  }
  for (const texto of CORPUS_TEMPLATE) {
    assert.deepEqual(TEMPLATE_TROCA.segmentMaterial(texto, []), TEMPLATE_ORIG.segmentMaterial(texto, []), `segmentMaterial divergiu em ${JSON.stringify(texto)}`);
    const faixas = [[0, Math.min(1, texto.length)], [Math.min(2, texto.length), texto.length]];
    assert.deepEqual(TEMPLATE_TROCA.segmentMaterial(texto, faixas), TEMPLATE_ORIG.segmentMaterial(texto, faixas), `segmentMaterial(faixas) divergiu em ${JSON.stringify(texto)}`);
    assert.deepEqual(TEMPLATE_TROCA.tokenizeMaterial(texto), TEMPLATE_ORIG.tokenizeMaterial(texto), `tokenizeMaterial divergiu em ${JSON.stringify(texto)}`);
  }
});

test('lookbehind-safari16: 200 mil caracteres sem tempo quadrático', () => {
  const tamanho = 200000;
  /** @param {string} unidade @param {number} total @returns {string} */
  const repetirAte = (unidade, total) => unidade.repeat(Math.ceil(total / unidade.length)).slice(0, total);
  const textoStream = repetirAte('palavra comum. '.repeat(8) + '$x$ `y` \\$ $$z$$\n\n', tamanho);
  const textoColchetes = '\\['.repeat(tamanho / 2);
  const textoBackticks = repetirAte('`a` ``b`` ```c``` ', tamanho);
  const textoCaminhos = repetirAte('texto /Users/ana/arquivo.pdf e ~/a/b e C:\\Users\\ana\\x e x/a!/b/ ', tamanho);
  const textoCrases = repetirAte('texto `a` e ``b`` e `$x$` ', tamanho);
  for (const texto of [textoStream, textoColchetes, textoBackticks, textoCaminhos, textoCrases]) assert.equal(texto.length, tamanho);
  /**
   * @param {() => any} funcao
   * @returns {{ms: number, valor: any}}
   */
  const medir = (funcao) => {
    const inicio = performance.now();
    const valor = funcao();
    return {ms: performance.now() - inicio, valor};
  };

  const streamOrig = medir(() => STREAM_ORIG.splitStreamBlocks(textoStream));
  const streamTroca = medir(() => STREAM_TROCA.splitStreamBlocks(textoStream));
  assert.deepEqual(streamTroca.valor, streamOrig.valor);
  assert.ok(streamTroca.ms < Math.max(streamOrig.ms * 4, 10000), `stream 200k lento: original ${streamOrig.ms.toFixed(1)}ms, troca ${streamTroca.ms.toFixed(1)}ms`);

  const colchetesTroca = medir(() => STREAM_TROCA.mathSpans(textoColchetes));
  assert.deepEqual(colchetesTroca.valor, []);
  assert.ok(colchetesTroca.ms < 1500, `mathSpans com \\[ repetido ficou lento: ${colchetesTroca.ms.toFixed(1)}ms`);

  const codeTroca = medir(() => STREAM_TROCA.codeRanges(textoBackticks));
  const codeOrig = medir(() => STREAM_ORIG.codeRanges(textoBackticks));
  assert.deepEqual(codeTroca.valor, codeOrig.valor);
  assert.ok(codeTroca.ms < 2000, `codeRanges 200k lento: ${codeTroca.ms.toFixed(1)}ms`);

  const causaOrig = medir(() => ERRO_ORIG.causeText(textoCaminhos));
  const causaTroca = medir(() => ERRO_TROCA.causeText(textoCaminhos));
  assert.equal(causaTroca.valor, causaOrig.valor);
  assert.ok(causaTroca.ms < 1500, `causeText 200k lento: ${causaTroca.ms.toFixed(1)}ms`);

  const crasesOrig = medir(() => TEMPLATE_ORIG.tokenizeMaterial(textoCrases));
  const crasesTroca = medir(() => TEMPLATE_TROCA.tokenizeMaterial(textoCrases));
  assert.deepEqual(crasesTroca.valor, crasesOrig.valor);
  assert.ok(crasesTroca.ms < 2500, `tokenizeMaterial 200k lento: ${crasesTroca.ms.toFixed(1)}ms`);
});
