// @ts-check
/* Fatia line-height-normal (investigação do Sobre r2): a página de
   sonda mínima (faces da fiel, override opcional), a fonte da função
   de medição autônoma e a classificação de caixas de linha `normal`
   nos despejos versionados (contagem por tela). O teste falha se a
   página não declarar as faces, se a sonda não medir `normal`, se a
   classificação não separar caixa normal de caixa com line-height
   explícito ou se a contagem por tela vier vazia. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {mkdtempSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import test from 'node:test';
import {fileURLToPath} from 'node:url';

import {
  FAMILIAS_SONDA, FACES_FONTE_SONDA, TAMANHOS_SONDA, fonteSondaLineHeight,
  hashesDasFontes, montarPaginaSondaLineHeight,
} from '../scripts/sonda-line-height-normal.mjs';
import {
  alturaNormalPrevista, analisarParDespejos, classificarCaixaNormal,
  familiaDaFonte, indexarTabela, pesoMedido, pesosDasTabelas,
} from '../scripts/analisar-line-height-normal.mjs';

const RAIZ = path.dirname(path.dirname(fileURLToPath(import.meta.url)));

/** Tabelas medidas reais das duas sondas (fiel.json e porte-webkit.json
 *  existem após rodar os roteiros; o teste de classificação usa valores
 *  sintéticos abaixo para não depender de medição ao vivo). */
const TABELAS = {
  fiel: indexarTabela([
    {familia: 'sans', peso: 400, italica: false, tamanhoPx: 12, caixaAltura: 16},
    {familia: 'sans', peso: 400, italica: false, tamanhoPx: 13, caixaAltura: 17},
  ]),
  webkit: indexarTabela([
    {familia: 'sans', peso: 400, italica: false, tamanhoPx: 12, caixaAltura: 15},
    {familia: 'sans', peso: 400, italica: false, tamanhoPx: 13, caixaAltura: 17},
  ]),
  pesos: {sans: [400], mono: [400], serif: [400]},
};

/** Despejo compacto mínimo com um elemento por linha (todos filhos do body). */
function despejoDe(linhas) {
  const propriedades = ['font-family', 'font-size', 'font-weight'];
  const tags = [...new Set(linhas.map((l) => l.tag))];
  const contagem = new Map();
  return {
    locale: 'pt-BR', propriedades, tags,
    estilos: linhas.map((l) => propriedades.map((p) => l.estilo[p] ?? '')),
    linhas: linhas.map((l, i) => {
      const nth = (contagem.get(l.tag) || 0) + 1;
      contagem.set(l.tag, nth);
      return [i === 0 ? -1 : 0, tags.indexOf(l.tag), nth, l.texto, {}, l.rect, i];
    }),
  };
}

test('montarPaginaSondaLineHeight declara todas as faces da fiel e rejeita base vazia', () => {
  const html = montarPaginaSondaLineHeight('fonts');
  for (const face of FACES_FONTE_SONDA) {
    assert.ok(html.includes(`font-family:"${face.family}"`), `face ${face.family} ausente na página`);
    assert.ok(html.includes(face.arquivo), `woff2 ${face.arquivo} ausente na página`);
  }
  assert.throws(() => montarPaginaSondaLineHeight(''), /baseFontes/);
  assert.throws(() => montarPaginaSondaLineHeight('a"b'), /baseFontes/);
});

test('montarPaginaSondaLineHeight acrescenta os overrides de métrica quando pedidos', () => {
  const html = montarPaginaSondaLineHeight('fonts', {
    'IBM Plex Sans': {ascent: '104.7%', descent: '26.4%', lineGap: '0%'},
  });
  assert.ok(/ascent-override:104\.7%/.test(html), 'ascent-override ausente');
  assert.ok(/descent-override:26\.4%/.test(html), 'descent-override ausente');
  assert.ok(!/ascent-override/.test(html.split('STIX Two Text')[1] || ''), 'override vazou para a face STIX');
});

test('fonteSondaLineHeight mede line-height normal nas famílias e tamanhos da grade', () => {
  const fonte = fonteSondaLineHeight();
  assert.ok(fonte.includes('line-height:normal'), 'a sonda não mede com line-height normal');
  for (const familia of FAMILIAS_SONDA) {
    assert.ok(fonte.includes(JSON.stringify(familia.familia)), `pilha ${familia.id} ausente na sonda`);
  }
  assert.ok(fonte.includes(`"tamanhos":${JSON.stringify(TAMANHOS_SONDA)}`), 'grade de tamanhos ausente na sonda');
  assert.ok(fonte.includes('fontBoundingBoxAscent'), 'a sonda não lê ascent/descent do canvas');
  assert.ok(fonte.includes('document.fonts.load'), 'a sonda não força o carregamento das faces antes de medir');
});

test('familiaDaFonte reconhece as três pilhas e recusa as demais', () => {
  assert.equal(familiaDaFonte('"IBM Plex Sans", system-ui, -apple-system, sans-serif'), 'sans');
  assert.equal(familiaDaFonte('IBM Plex Sans, system-ui, sans-serif'), 'sans');
  assert.equal(familiaDaFonte('"IBM Plex Mono", ui-monospace, Menlo, monospace'), 'mono');
  assert.equal(familiaDaFonte('"STIX Two Text", "Iowan Old Style", serif'), 'serif');
  assert.equal(familiaDaFonte('KaTeX_Main, math, serif'), null);
  assert.equal(familiaDaFonte(''), null);
});

test('classificarCaixaNormal separa caixa normal (com e sem dh) de caixa com line-height explícito', () => {
  const linha = (rect, estilo) => ({caminho: 'body>p:nth-of-type(1)', tag: 'p', texto: 'Versão 1.5.3', rect, estilo});
  const sans12 = {'font-family': '"IBM Plex Sans", sans-serif', 'font-size': '12px', 'font-weight': '400'};
  const normalDh = classificarCaixaNormal(
    linha([331, 203, 398, 16], sans12), linha([331, 205, 398, 15], sans12), TABELAS,
  );
  assert.equal(normalDh?.dh, -1, '12px: esperado dh -1 (fiel 16, porte 15)');
  const normalIgual = classificarCaixaNormal(
    linha([10, 10, 30, 17], {'font-family': '"IBM Plex Sans", sans-serif', 'font-size': '13px', 'font-weight': '400'}),
    linha([10, 10, 30, 17], {'font-family': '"IBM Plex Sans", sans-serif', 'font-size': '13px', 'font-weight': '400'}), TABELAS,
  );
  assert.equal(normalIgual?.dh, 0, '13px: esperado dh 0 (17 nos dois motores)');
  const explicita = classificarCaixaNormal(
    linha([10, 10, 30, 18], sans12), linha([10, 10, 30, 18], sans12), TABELAS,
  );
  assert.equal(explicita, null, 'altura 18 a 12px não é caixa normal (line-height explícito)');
  const vazia = classificarCaixaNormal({...linha([10, 10, 30, 16], sans12), texto: '  '}, linha([10, 10, 30, 15], sans12), TABELAS);
  assert.equal(vazia, null, 'elemento sem texto próprio não é contado');
  const multi = classificarCaixaNormal(
    linha([10, 10, 30, 32], sans12), linha([10, 10, 30, 30], sans12), TABELAS,
  );
  assert.equal(multi?.n, 2, 'duas linhas: 2 × 16 = 32 no fiel e 2 × 15 = 30 no porte');
});

test('analisarParDespejos conta por tela as caixas normal com dh e as iguais', () => {
  const sans12 = {'font-family': '"IBM Plex Sans", sans-serif', 'font-size': '12px', 'font-weight': '400'};
  const sans13 = {'font-family': '"IBM Plex Sans", sans-serif', 'font-size': '13px', 'font-weight': '400'};
  const sans125 = {'font-family': '"IBM Plex Sans", sans-serif', 'font-size': '12.5px', 'font-weight': '400'};
  const katex = {'font-family': 'KaTeX_Main, math, serif', 'font-size': '18px', 'font-weight': '400'};
  const fiel = despejoDe([
    {tag: 'p', texto: 'a', rect: [0, 0, 10, 16], estilo: sans12},
    {tag: 'p', texto: 'b', rect: [0, 20, 10, 17], estilo: sans13},
    {tag: 'span', texto: 'c', rect: [0, 40, 10, 18], estilo: sans12},
    {tag: 'span', texto: 'd', rect: [0, 60, 10, 16], estilo: sans125},
    {tag: 'span', texto: 'e', rect: [0, 80, 10, 21], estilo: katex},
  ]);
  const porte = despejoDe([
    {tag: 'p', texto: 'a', rect: [0, 0, 10, 15], estilo: sans12},
    {tag: 'p', texto: 'b', rect: [0, 20, 10, 17], estilo: sans13},
    {tag: 'span', texto: 'c', rect: [0, 40, 10, 18], estilo: sans12},
    {tag: 'span', texto: 'd', rect: [0, 60, 10, 15], estilo: sans125},
    {tag: 'span', texto: 'e', rect: [0, 80, 10, 21], estilo: katex},
  ]);
  const resumo = analisarParDespejos(fiel, porte, TABELAS);
  assert.equal(resumo.totalPareadas, 5);
  assert.equal(resumo.classificadasNormal, 2, 'esperado só as caixas normal puras');
  assert.equal(resumo.normalComDh, 1);
  assert.equal(resumo.normalSemDh, 1);
  assert.equal(resumo.foraDaGrade, 1, 'sans 12.5px está fora da grade (KaTeX nem entra na grade)');
  assert.equal(resumo.porDh['-1'], 1);
  assert.ok(resumo.amostraComDh.length === 1 && resumo.amostraComDh[0].tag === 'p');
});

test('pesoMedido e alturaNormalPrevista mapeiam peso e recusam tamanho fora da grade', () => {
  assert.equal(pesoMedido(700, TABELAS.pesos), 400);
  assert.equal(pesoMedido(400, TABELAS.pesos), 400);
  const prevista = alturaNormalPrevista(TABELAS.fiel, TABELAS.webkit, 'sans', 400, 12, TABELAS.pesos);
  assert.deepEqual(prevista, {fiel: 16, webkit: 15});
  assert.equal(alturaNormalPrevista(TABELAS.fiel, TABELAS.webkit, 'sans', 400, 12.5, TABELAS.pesos), null);
});

test('hashesDasFontes compara fiel e porte e marca ausente', () => {
  const tmpA = mkdtempSync(path.join(tmpdir(), 'sonda-fontes-a-'));
  const tmpB = mkdtempSync(path.join(tmpdir(), 'sonda-fontes-b-'));
  try {
    writeFileSync(path.join(tmpA, 'IBMPlexSans-Regular.woff2'), 'bytes-a');
    writeFileSync(path.join(tmpB, 'IBMPlexSans-Regular.woff2'), 'bytes-a');
    writeFileSync(path.join(tmpB, 'IBMPlexSans-Medium.woff2'), 'bytes-b');
    const hashes = hashesDasFontes(tmpA, tmpB);
    const regular = hashes.find((h) => h.arquivo === 'IBMPlexSans-Regular.woff2');
    const medium = hashes.find((h) => h.arquivo === 'IBMPlexSans-Medium.woff2');
    const italic = hashes.find((h) => h.arquivo === 'STIXTwoText-Italic.woff2');
    assert.equal(regular?.iguais, true, 'bytes iguais devem marcar iguais');
    assert.equal(medium?.iguais, false, 'bytes diferentes devem marcar diferentes');
    assert.equal(italic?.fiel, 'AUSENTE', 'arquivo inexistente deve marcar AUSENTE');
    assert.ok(hashes.length >= 7);
  } finally {
    rmSync(tmpA, {recursive: true, force: true});
    rmSync(tmpB, {recursive: true, force: true});
  }
});

test('sondas medidas existem e a grade dos dois motores cobre todos os tamanhos', () => {
  const arquivos = ['capturas-line-height-normal/fiel.json', 'capturas-line-height-normal/porte-webkit.json'];
  for (const relativo of arquivos) {
    const dados = JSON.parse(fs.readFileSync(path.join(RAIZ, relativo), 'utf8'));
    assert.ok(Array.isArray(dados.celulas) && dados.celulas.length >= 270, `${relativo} sem células medidas`);
    for (const familia of FAMILIAS_SONDA) {
      const medidos = new Set(dados.celulas.filter((c) => c.familia === familia.id).map((c) => c.tamanhoPx));
      for (const tamanho of TAMANHOS_SONDA) {
        assert.ok(medidos.has(tamanho), `${relativo}: ${familia.id}@${tamanho}px sem medição`);
      }
    }
    assert.ok(dados.fontesStatus === 'loaded', `${relativo}: fontes não carregaram (${dados.fontesStatus})`);
  }
});
