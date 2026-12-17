// @ts-check
/* Critério de alinhamento (Duet 17/12): módulo puro que compara, nas
   duas árvores normalizadas e casadas por caminho, as folgas de cada
   filho até o contêiner (simetria esquerda=direita / topo=base) e as
   bordas coincidentes entre irmãos; relação presente na fiel e perdida
   no porte (mesmo 1 px) vira falha ALINHAMENTO separada de CAIXA.
   Também cobre a ligação no comparador estrutural e a saída --json. */
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import test from 'node:test';
import {fileURLToPath} from 'node:url';

import {compararAlinhamento} from '../scripts/estrutural-alinhamento.mjs';
import {compararEstruturas} from '../scripts/estrutural.mjs';

const RAIZ_TAURI = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const COMPARADOR = path.join(RAIZ_TAURI, 'scripts', 'estrutural-comparar.mjs');

/**
 * @param {string} caminho @param {number[]} rect
 * @returns {{caminho: string, tag: string, texto: string, attrs: Record<string, string>, rect: number[], estilo: Record<string, string>}}
 */
function no(caminho, rect) {
  const ultimo = caminho.slice(caminho.lastIndexOf('>') + 1);
  return {caminho, tag: ultimo.split(':')[0], texto: '', attrs: {}, rect, estilo: {}};
}

/**
 * @param {string} caminho @param {number[]} rect
 * @returns {{caminho: string, tag: string, texto: string, attrs: Record<string, string>, rect: number[], estilo: Record<string, string>}}
 */
function copiaNo(caminho, rect) {
  return no(caminho, [...rect]);
}

function comBase(usar) {
  const base = mkdtempSync(path.join(tmpdir(), 'alinhamento-estrutural-'));
  try {
    return usar(base);
  } finally {
    rmSync(base, {recursive: true, force: true});
  }
}

test('simétrico na fiel e assimétrico por 1 px no porte vira ALINHAMENTO', () => {
  const fiel = [
    no('body', [0, 0, 200, 100]),
    no('body>div:nth-of-type(1)', [10, 10, 180, 80]),
  ];
  const porte = [
    copiaNo('body', [0, 0, 200, 100]),
    copiaNo('body>div:nth-of-type(1)', [11, 10, 180, 80]),
  ];
  const falhas = compararAlinhamento(fiel, porte);
  assert.equal(falhas.length, 1, `falhas: ${falhas.join(' | ')}`);
  assert.match(falhas[0], /^ALINHAMENTO SIMETRIA-H body>div:nth-of-type\(1\) /);
  assert.ok(falhas[0].includes('body'), 'nomeia o contêiner');
  assert.ok(falhas[0].includes('fiel esquerda=10 direita=10'), 'valores da fiel');
  assert.ok(falhas[0].includes('porte esquerda=11 direita=9'), 'valores do porte');
  const vertical = compararAlinhamento(fiel, [
    copiaNo('body', [0, 0, 200, 100]),
    copiaNo('body>div:nth-of-type(1)', [10, 11, 180, 80]),
  ]);
  assert.equal(vertical.length, 1, `falhas verticais: ${vertical.join(' | ')}`);
  assert.match(vertical[0], /^ALINHAMENTO SIMETRIA-V body>div:nth-of-type\(1\) /);
  assert.ok(vertical[0].includes('fiel topo=10 base=10'));
  assert.ok(vertical[0].includes('porte topo=11 base=9'));
});

test('ambos assimétricos iguais passa; assimétrico na fiel e simétrico no porte não é falha nova', () => {
  const fiel = [
    no('body', [0, 0, 200, 100]),
    no('body>div:nth-of-type(1)', [10, 10, 80, 20]),
  ];
  const porteIgual = [
    copiaNo('body', [0, 0, 200, 100]),
    copiaNo('body>div:nth-of-type(1)', [10, 10, 80, 20]),
  ];
  assert.deepEqual(compararAlinhamento(fiel, porteIgual), []);
  const porteSimetrico = [
    copiaNo('body', [0, 0, 200, 100]),
    copiaNo('body>div:nth-of-type(1)', [60, 40, 80, 20]),
  ];
  assert.deepEqual(compararAlinhamento(fiel, porteSimetrico), []);
});

test('irmãos alinhados na fiel e desalinhados no porte vira ALINHAMENTO', () => {
  const fiel = [
    no('body', [0, 0, 300, 200]),
    no('body>div:nth-of-type(1)', [10, 10, 80, 20]),
    no('body>div:nth-of-type(2)', [10, 45, 70, 20]),
  ];
  const porte = [
    copiaNo('body', [0, 0, 300, 200]),
    copiaNo('body>div:nth-of-type(1)', [10, 10, 80, 20]),
    copiaNo('body>div:nth-of-type(2)', [11, 45, 70, 20]),
  ];
  const falhas = compararAlinhamento(fiel, porte);
  assert.equal(falhas.length, 1, `falhas: ${falhas.join(' | ')}`);
  assert.match(falhas[0], /^ALINHAMENTO BORDA-ESQUERDA body>div:nth-of-type\(1\) x body>div:nth-of-type\(2\) /);
  assert.ok(falhas[0].includes('fiel=10,10'), 'bordas da fiel');
  assert.ok(falhas[0].includes('porte=10,11'), 'bordas do porte');
});

test('módulo puro: entrada inválida falha nomeando recebido e esperado', () => {
  assert.throws(
    () => compararAlinhamento(/** @type {unknown} */ ({}), []),
    /fiel: recebido \{\}; esperado array de nós/,
  );
  assert.throws(
    () => compararAlinhamento([{caminho: 'body', rect: [0, 0, 10]}], []),
    /rect recebido \[0,0,10\]; esperado \[x, y, largura, altura\] com 4 números finitos/,
  );
  assert.throws(
    () => compararAlinhamento([], [{caminho: '', rect: [0, 0, 10, 10]}]),
    /caminho recebido ""; esperado string não vazia/,
  );
});

test('resíduo de 2 px em CAIXA sem efeito de alinhamento continua só CAIXA', () => {
  const fiel = [
    no('body', [0, 0, 200, 100]),
    no('body>div:nth-of-type(1)', [10, 10, 80, 20]),
  ];
  const porte = [
    copiaNo('body', [0, 0, 200, 100]),
    copiaNo('body>div:nth-of-type(1)', [10, 10, 80, 22]),
  ];
  const resultado = compararEstruturas(fiel, porte);
  assert.deepEqual(resultado.alinhamento, []);
  assert.equal(resultado.falhas.length, 1, `falhas: ${resultado.falhas.join(' | ')}`);
  assert.match(resultado.falhas[0], /^CAIXA body>div:nth-of-type\(1\): /);
  assert.ok(!resultado.falhas.some((falha) => falha.startsWith('ALINHAMENTO ')));
});

test('estrutural-comparar liga o alinhamento ao relatório e ao veredito; --json traz alinhamento', () => {
  comBase((base) => {
    const fiel = path.join(base, 'fiel.json');
    const porte = path.join(base, 'porte.json');
    const relatorio = path.join(base, 'resultado.txt');
    const estado = path.join(base, 'estado.json');
    const hash = 'd'.repeat(64);
    const dump = (rectFilho) => ({
      locale: 'pt-BR',
      linhas: [
        {caminho: 'body', tag: 'body', texto: '', attrs: {}, rect: [0, 0, 200, 100], estilo: {}},
        {caminho: 'body>div:nth-of-type(1)', tag: 'div', texto: '', attrs: {}, rect: rectFilho, estilo: {}},
      ],
    });
    writeFileSync(estado, JSON.stringify({
      estado: 'plano-congelado', hashDeclarado: hash, hashFiel: hash, hashPorte: hash, valido: true,
    }));
    writeFileSync(fiel, JSON.stringify(dump([10, 10, 180, 80])));
    writeFileSync(porte, JSON.stringify(dump([11, 10, 180, 80])));
    const r = spawnSync(process.execPath, [
      COMPARADOR, fiel, porte, relatorio, '', '', estado, '--json',
    ], {encoding: 'utf8'});
    assert.equal(r.status, 1, `sem falhas de caixa, o alinhamento reprova o par (stdout: ${r.stdout}; stderr: ${r.stderr})`);
    const saida = JSON.parse(r.stdout);
    assert.equal(saida.alinhamento.length, 1, 'saída --json tem alinhamento');
    assert.match(saida.alinhamento[0], /^ALINHAMENTO SIMETRIA-H /);
    assert.ok(saida.falhas.some((falha) => String(falha).startsWith('ALINHAMENTO ')), 'falha conta no veredito');
    const texto = readFileSync(relatorio, 'utf8');
    assert.ok(texto.includes('ALINHAMENTO SIMETRIA-H'), 'relatório textual lista a falha');
    writeFileSync(porte, JSON.stringify(dump([10, 10, 180, 80])));
    const ok = spawnSync(process.execPath, [
      COMPARADOR, fiel, porte, relatorio, '', '', estado, '--json',
    ], {encoding: 'utf8'});
    assert.equal(ok.status, 0, ok.stderr);
    const saidaOk = JSON.parse(ok.stdout);
    assert.deepEqual(saidaOk.alinhamento, []);
    assert.equal(existsSync(relatorio), true);
  });
});
