// Medidor do PDF do material (fatia pdf-escala): o comportamento é o
// que se lê do PDF de verdade — quebra por folha, título sozinho no
// pé, largura útil e passo por classe de linhas. Entradas são o XML
// do pdftotext -bbox-layout sobre texto sintético conhecido.
import assert from 'node:assert/strict';
import {test} from 'node:test';

import {analisarBbox, analisarMedicao, conferirContraReferencia} from '../scripts/medir-pdf-material.mjs';

/** @param {string} texto @param {number} x @param {number} y @param {number} largura @param {number} [altura] @returns {string} */
function palavra(texto, x, y, largura, altura = 10) {
  return `<word xMin="${x}" yMin="${y}" xMax="${x + largura}" yMax="${y + altura}">${texto}</word>`;
}

/** Linha sintética de palavras curtas a partir de x=45. @param {string[]} textos @param {number} y @returns {string} */
function linha(textos, y) {
  return textos.map((texto, i) => palavra(texto, 45 + i * 52, y, 40)).join('');
}

function bloco(inner) {
  return `<flow><block xMin="45" yMin="0" xMax="550" yMax="800">${inner}</block></flow>`;
}

function pagina(inner) {
  return `<page width="594.96" height="841.92">${bloco(inner)}</page>`;
}

/** XML com: folha 1 = (1) de 1 linha, (2) de 2 linhas e "Parte 2" sozinho no pé; folha 2 = (3) de 3 linhas. */
function xmlSintetico(comTituloNoPe = true) {
  const folha1 = [
    `<line xMin="45" yMin="20" xMax="345" yMax="44">${palavra('Aula', 45, 20, 50, 24)}${palavra('de', 100, 20, 25, 24)}${palavra('prova:', 130, 20, 55, 24)}${palavra('óptica', 190, 20, 60, 24)}${palavra('geométrica', 255, 20, 90, 24)}</line>`,
    `<line xMin="45" yMin="50" xMax="550" yMax="60">${linha(['ótima', '(1)'], 50)}</line>`,
    `<line xMin="45" yMin="66" xMax="500" yMax="76">${linha(['ótima'], 66)}</line>`,
    `<line xMin="45" yMin="83" xMax="200" yMax="93">${linha(['(2)'], 83)}</line>`,
    ...(comTituloNoPe
      ? [`<line xMin="45" yMin="760" xMax="150" yMax="775">${palavra('Parte', 45, 760, 40)}${palavra('2', 90, 760, 12)}</line>`]
      : []),
  ].join('');
  const folha2 = [
    `<line xMin="45" yMin="50" xMax="500" yMax="60">${linha(['ótima'], 50)}</line>`,
    `<line xMin="45" yMin="67" xMax="500" yMax="77">${linha(['ótima'], 67)}</line>`,
    `<line xMin="45" yMin="84" xMax="200" yMax="94">${linha(['(3)'], 84)}</line>`,
  ].join('');
  return `<?xml version="1.0" encoding="UTF-8"?><doc>${pagina(folha1)}${pagina(folha2)}</doc>`;
}

test('medidor: ultimo por folha, título sozinho no pé e faltando/duplicado', () => {
  const medicao = analisarMedicao(analisarBbox(xmlSintetico()), [1, 2, 3, 4]);
  assert.equal(medicao.folhas, 2);
  assert.deepEqual(medicao.ultimoPorFolha, [2, 3]);
  assert.deepEqual(medicao.quebrasDos60, [2, 3]);
  assert.deepEqual(medicao.titulosSozinhosNoPe, [{folha: 1, titulo: 'Parte 2'}]);
  assert.deepEqual(medicao.faltando, [4]);
  assert.deepEqual(medicao.duplicados, []);
});

test('medidor: passo por classe e pitch interno por classe', () => {
  const medicao = analisarMedicao(analisarBbox(xmlSintetico()), [1, 2, 3]);
  assert.equal(medicao.passosPorLinhasPt['1'], 16);
  assert.equal(medicao.pitchInternoPorLinhasPt['2'], 17);
  assert.equal(medicao.inicioXMedianoPt, 45);
});

test('medidor: conferir reprova quebra diferente, título sozinho e escala fora', () => {
  const medicao = analisarMedicao(analisarBbox(xmlSintetico()), [1, 2, 3, 4]);
  const referencia = {
    ultimoPorFolha: [2, 9],
    quebrasDos60: [2, 9],
    toleranciaPassoRelativa: 0.01,
    toleranciaLarguraPt: 5,
    toleranciaInicioXPt: 5,
    passosPorLinhasPt: {'1': 20},
    pitchInternoPorLinhasPt: {'2': 17},
    larguraUtilPt: 505,
    inicioXMedianoPt: 45,
  };
  const violacoes = conferirContraReferencia(medicao, referencia);
  assert.ok(violacoes.some((v) => v.includes('quebra folha 2')), violacoes.join(';'));
  assert.ok(violacoes.some((v) => v.includes('quebras dos 60 paragrafos')), violacoes.join(';'));
  assert.ok(violacoes.some((v) => v.includes('titulo sozinho')), violacoes.join(';'));
  assert.ok(violacoes.some((v) => v.includes('passo 1 linhas')), violacoes.join(';'));
  assert.ok(violacoes.some((v) => v.includes('marcadores faltando')), violacoes.join(';'));
});

test('medidor: mede as caixas dos títulos h1 e h2Parte', () => {
  const medicao = analisarMedicao(analisarBbox(xmlSintetico()), [1, 2, 3]);
  assert.deepEqual(medicao.titulosMedidos, {
    h1: {ocorrencias: 1, larguraPt: 300, alturaPt: 24},
    h2Parte: {ocorrencias: 1, larguraPt: 57, alturaPt: 10},
  });
  assert.deepEqual(medicao.titulosOcorrencias.map((t) => t.texto), [
    'Aula de prova: óptica geométrica',
    'Parte 2',
  ]);
});

test('medidor: conferir reprova título fora da referência e aprova dentro', () => {
  const medicao = analisarMedicao(analisarBbox(xmlSintetico()), [1, 2, 3]);
  const base = {
    ultimoPorFolha: medicao.ultimoPorFolha,
    toleranciaPassoRelativa: 0.02,
    toleranciaLarguraPt: 1000,
    toleranciaInicioXPt: 1000,
    passosPorLinhasPt: {},
    pitchInternoPorLinhasPt: {},
    larguraUtilPt: medicao.larguraUtilPt,
    inicioXMedianoPt: medicao.inicioXMedianoPt,
    titulosSozinhosNoPe: [],
  };
  const fora = conferirContraReferencia(medicao, {
    ...base,
    titulosPt: {h1: {larguraPt: 280, alturaPt: 24}, h2Parte: {larguraPt: 57, alturaPt: 9}},
  });
  assert.ok(fora.some((v) => v.includes('titulo h1 largura')), fora.join(';'));
  assert.ok(fora.some((v) => v.includes('titulo h2Parte altura')), fora.join(';'));
  const dentro = conferirContraReferencia(medicao, {
    ...base,
    titulosPt: {h1: {larguraPt: 300, alturaPt: 24}, h2Parte: {larguraPt: 57, alturaPt: 10}},
  });
  assert.deepEqual(dentro.filter((v) => v.includes('titulo h')), []);
});

test('medidor: conferir aprova medição dentro da referência', () => {
  const medicao = analisarMedicao(analisarBbox(xmlSintetico(false)), [1, 2, 3]);
  const referencia = {
    ultimoPorFolha: [2, 3],
    toleranciaPassoRelativa: 0.01,
    toleranciaLarguraPt: 1000,
    toleranciaInicioXPt: 1000,
    passosPorLinhasPt: {'1': medicao.passosPorLinhasPt['1']},
    pitchInternoPorLinhasPt: {'2': medicao.pitchInternoPorLinhasPt['2']},
    larguraUtilPt: medicao.larguraUtilPt,
    inicioXMedianoPt: medicao.inicioXMedianoPt,
  };
  assert.deepEqual(conferirContraReferencia(medicao, referencia), []);
});
