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

import {compararAlinhamento, compararAlinhamentoDetalhado} from '../scripts/estrutural-alinhamento.mjs';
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
 * @param {string} caminho @param {number[]} rect @returns {{caminho: string, tag: string, texto: string, attrs: Record<string, string>, rect: number[], estilo: Record<string, string>}}
 */
function copiaNo(caminho, rect) {
  return no(caminho, [...rect]);
}

/**
 * @param {string} caminho @param {number[]} rect @param {number[]} rectF
 */
function noComRectF(caminho, rect, rectF) {
  return {...no(caminho, rect), rectF: [...rectF]};
}

/**
 * @param {string} caminho @param {number[]} rect @param {number[]} rectF
 */
function copiaNoComRectF(caminho, rect, rectF) {
  return {...copiaNo(caminho, rect), rectF: [...rectF]};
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

test('ALINHAMENTO com rectF nos dois lados usa float e registra delta', () => {
  const fiel = [
    noComRectF('body', [0, 0, 200, 100], [0, 0, 200, 100]),
    noComRectF('body>div:nth-of-type(1)', [10, 12, 180, 76], [10, 12, 180, 76]),
  ];
  const porte = [
    copiaNoComRectF('body', [0, 0, 200, 100], [0, 0, 200, 100]),
    copiaNoComRectF('body>div:nth-of-type(1)', [10, 12, 180, 76], [10, 12.5, 180, 76]),
  ];
  const falhas = compararAlinhamento(fiel, porte);
  assert.equal(falhas.length, 1, `falhas: ${falhas.join(' | ')}`);
  assert.equal(
    falhas[0],
    'ALINHAMENTO SIMETRIA-V body>div:nth-of-type(1) (contêiner body): fiel topo=12.00 base=12.00; porte topo=12.50 base=11.50; delta=1.00',
  );
  const horizontal = compararAlinhamento(
    [noComRectF('body', [0, 0, 200, 100], [0, 0, 200, 100]),
      noComRectF('body>div:nth-of-type(1)', [10, 10, 180, 80], [10, 10, 180, 80])],
    [copiaNoComRectF('body', [0, 0, 200, 100], [0, 0, 200, 100]),
      copiaNoComRectF('body>div:nth-of-type(1)', [10, 10, 180, 80], [10.25, 10, 180, 80])],
  );
  assert.equal(horizontal.length, 1, `falhas horizontais: ${horizontal.join(' | ')}`);
  assert.equal(
    horizontal[0],
    'ALINHAMENTO SIMETRIA-H body>div:nth-of-type(1) (contêiner body): fiel esquerda=10.00 direita=10.00; porte esquerda=10.25 direita=9.75; delta=0.50',
    '0,5 px já reprova (nada foi afrouxado)',
  );
  const borda = compararAlinhamento(
    [noComRectF('body', [0, 0, 300, 200], [0, 0, 300, 200]),
      noComRectF('body>div:nth-of-type(1)', [10, 10, 80, 20], [10, 10, 80, 20]),
      noComRectF('body>div:nth-of-type(2)', [10, 45, 70, 20], [10, 45, 70, 20])],
    [copiaNoComRectF('body', [0, 0, 300, 200], [0, 0, 300, 200]),
      copiaNoComRectF('body>div:nth-of-type(1)', [10, 10, 80, 20], [10, 10, 80, 20]),
      copiaNoComRectF('body>div:nth-of-type(2)', [11, 45, 70, 20], [10.5, 45, 70, 20])],
  );
  assert.equal(borda.length, 1, `falhas de borda: ${borda.join(' | ')}`);
  assert.equal(
    borda[0],
    'ALINHAMENTO BORDA-ESQUERDA body>div:nth-of-type(1) x body>div:nth-of-type(2) (contêiner body): fiel=10.00,10.00; porte=10.00,10.50; delta=0.50',
  );
});

test('sem rectF nos dois lados mantém a saída inteira atual (sem delta)', () => {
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
  assert.equal(
    falhas[0],
    'ALINHAMENTO SIMETRIA-H body>div:nth-of-type(1) (contêiner body): fiel esquerda=10 direita=10; porte esquerda=11 direita=9',
  );
  const irmaosFiel = [
    no('body', [0, 0, 300, 200]),
    no('body>div:nth-of-type(1)', [10, 10, 80, 20]),
    no('body>div:nth-of-type(2)', [10, 45, 70, 20]),
  ];
  const irmaosPorte = [
    copiaNo('body', [0, 0, 300, 200]),
    copiaNo('body>div:nth-of-type(1)', [10, 10, 80, 20]),
    copiaNo('body>div:nth-of-type(2)', [11, 45, 70, 20]),
  ];
  assert.equal(
    compararAlinhamento(irmaosFiel, irmaosPorte)[0],
    'ALINHAMENTO BORDA-ESQUERDA body>div:nth-of-type(1) x body>div:nth-of-type(2) (contêiner body): fiel=10,10; porte=10,11',
  );
  const soFielComRectF = fiel.map((registro, i) => (
    i === 1 ? {...registro, rectF: [10, 10, 180, 80]} : registro
  ));
  assert.equal(
    compararAlinhamento(soFielComRectF, porte)[0],
    falhas[0],
    'rectF em um lado só não liga o modo float',
  );
});

test('rectF inválido é recusado na fronteira com recebido e esperado', () => {
  assert.throws(
    () => compararAlinhamento([{caminho: 'body', rect: [0, 0, 10, 10], rectF: [0, 0, 10]}], []),
    /fiel: nó body rectF recebido \[0,0,10\]; esperado \[x, y, largura, altura\] com 4 números finitos/,
  );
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

test('caminho repetido em ordem trocada entre os lados não gera ALINHAMENTO falso', () => {
  const caminho = 'body>div:nth-of-type(1)';
  // Dois nós distintos com o mesmo caminho (o ancestral invisível some do
  // despejo): B assimétrico [10,10,60,20] e A simétrico [20,10,60,20] no
  // contêiner [0,0,100,40]; a ordem no despejo é trocada entre os lados.
  const fiel = [
    no('body', [0, 0, 100, 40]),
    no(caminho, [10, 10, 60, 20]),
    no(caminho, [20, 10, 60, 20]),
  ];
  const porte = [
    copiaNo('body', [0, 0, 100, 40]),
    copiaNo(caminho, [20, 10, 60, 20]),
    copiaNo(caminho, [10, 10, 60, 20]),
  ];
  assert.deepEqual(compararAlinhamento(fiel, porte), []);
});

test('desalinhamento real de 1 px em nó não ambíguo continua reprovando com caminho repetido presente', () => {
  const fiel = [
    no('body', [0, 0, 200, 100]),
    no('body>div:nth-of-type(1)', [20, 10, 160, 80]),
    no('body>span:nth-of-type(1)', [50, 40, 30, 10]),
    no('body>span:nth-of-type(1)', [85, 40, 30, 10]),
  ];
  const porte = [
    copiaNo('body', [0, 0, 200, 100]),
    copiaNo('body>div:nth-of-type(1)', [21, 10, 160, 80]),
    copiaNo('body>span:nth-of-type(1)', [85, 40, 30, 10]),
    copiaNo('body>span:nth-of-type(1)', [50, 40, 30, 10]),
  ];
  const falhas = compararAlinhamento(fiel, porte);
  assert.equal(falhas.length, 1, `falhas: ${falhas.join(' | ')}`);
  assert.match(
    falhas[0],
    /^ALINHAMENTO SIMETRIA-H body>div:nth-of-type\(1\) \(contêiner body\): fiel esquerda=20 direita=20; porte esquerda=21 direita=19$/,
  );
});

test('desalinhamento real de 1 px em caminho repetido continua reprovando após parear por geometria', () => {
  const caminho = 'body>div:nth-of-type(1)';
  const fiel = [
    no('body', [0, 0, 100, 40]),
    no(caminho, [10, 10, 60, 20]),
    no(caminho, [20, 10, 60, 20]),
  ];
  const porte = [
    copiaNo('body', [0, 0, 100, 40]),
    copiaNo(caminho, [10, 10, 60, 20]),
    copiaNo(caminho, [21, 10, 60, 20]),
  ];
  const falhas = compararAlinhamento(fiel, porte);
  assert.equal(falhas.length, 1, `falhas: ${falhas.join(' | ')}`);
  assert.match(
    falhas[0],
    /^ALINHAMENTO SIMETRIA-H body>div:nth-of-type\(1\) \(contêiner body\): fiel esquerda=20 direita=20; porte esquerda=21 direita=19$/,
  );
});

test('contagem diferente de ocorrências vira aviso CAMINHO-AMBIGUO sem contar como ALINHAMENTO', () => {
  const caminho = 'body>div:nth-of-type(1)';
  const fiel = [
    no('body', [0, 0, 100, 40]),
    no(caminho, [10, 10, 60, 20]),
    no(caminho, [20, 10, 60, 20]),
  ];
  const porte = [
    copiaNo('body', [0, 0, 100, 40]),
    copiaNo(caminho, [10, 10, 60, 20]),
  ];
  const detalhado = compararAlinhamentoDetalhado(fiel, porte);
  assert.deepEqual(detalhado.falhas, []);
  assert.equal(detalhado.avisos.length, 1, `avisos: ${detalhado.avisos.join(' | ')}`);
  assert.match(
    detalhado.avisos[0],
    /^CAMINHO-AMBIGUO body>div:nth-of-type\(1\): fiel=2 ocorrência\(s\), porte=1 ocorrência\(s\)/,
  );
  const resultado = compararEstruturas(fiel, porte);
  assert.deepEqual(resultado.falhas, []);
  assert.deepEqual(resultado.alinhamento, []);
  assert.ok(resultado.avisos.some((aviso) => aviso.startsWith('CAMINHO-AMBIGUO ')), 'aviso visível no comparador estrutural');
});

test('contêiner e filho com caminho repetido são pareados por contenção e ordem trocada não troca os nós', () => {
  const container = 'body>div:nth-of-type(1)';
  const filho = `${container}>path:nth-of-type(1)`;
  // Dois contêineres com o mesmo caminho: A simétrico [40,10,20,20] e
  // B assimétrico [10,10,20,20] no body [0,0,100,40]; cada um com seu path.
  const fiel = [
    no('body', [0, 0, 100, 40]),
    no(container, [10, 10, 20, 20]),
    no(filho, [15, 15, 10, 5]),
    no(container, [40, 10, 20, 20]),
    no(filho, [45, 15, 10, 5]),
  ];
  const porte = [
    copiaNo('body', [0, 0, 100, 40]),
    copiaNo(container, [40, 10, 20, 20]),
    copiaNo(filho, [46, 15, 10, 5]),
    copiaNo(container, [10, 10, 20, 20]),
    copiaNo(filho, [15, 15, 10, 5]),
  ];
  const falhas = compararAlinhamento(fiel, porte);
  assert.equal(falhas.length, 1, `falhas: ${falhas.join(' | ')}`);
  assert.match(
    falhas[0],
    /^ALINHAMENTO SIMETRIA-H body>div:nth-of-type\(1\)>path:nth-of-type\(1\) \(contêiner body>div:nth-of-type\(1\)\): fiel esquerda=5 direita=5; porte esquerda=6 direita=4$/,
  );
  assert.deepEqual(compararAlinhamento(fiel, fiel.map((registro) => ({...registro, rect: [...registro.rect]}))), []);
});

test('CAIXA/ESTILO em caminho repetido pareia todas as ocorrências por geometria e ignora a ordem do despejo', () => {
  const caminho = 'body>div:nth-of-type(1)';
  const fiel = [
    no('body', [0, 0, 200, 100]),
    no(caminho, [10, 10, 20, 20]),
    no(caminho, [50, 10, 20, 20]),
  ];
  const porteTrocado = [
    copiaNo('body', [0, 0, 200, 100]),
    copiaNo(caminho, [50, 10, 20, 20]),
    copiaNo(caminho, [10, 10, 20, 20]),
  ];
  assert.deepEqual(compararEstruturas(fiel, porteTrocado).falhas, [], 'ordem trocada não gera CAIXA falso');
  const porteDeslocado = [
    copiaNo('body', [0, 0, 200, 100]),
    copiaNo(caminho, [50, 10, 20, 20]),
    copiaNo(caminho, [12, 10, 20, 20]),
  ];
  const resultado = compararEstruturas(fiel, porteDeslocado);
  assert.equal(resultado.falhas.length, 1, `falhas: ${resultado.falhas.join(' | ')}`);
  assert.match(resultado.falhas[0], /^CAIXA body>div:nth-of-type\(1\): fiel=\[10,10,20,20\] porte=\[12,10,20,20\]$/);
  const porteEstilo = [
    copiaNo('body', [0, 0, 200, 100]),
    copiaNo(caminho, [50, 10, 20, 20]),
    {...copiaNo(caminho, [10, 10, 20, 20]), estilo: {color: 'rgb(1, 1, 1)'}},
  ];
  const resultadoEstilo = compararEstruturas(fiel, porteEstilo);
  assert.ok(
    resultadoEstilo.falhas.some((falha) => falha.startsWith('ESTILO body>div:nth-of-type(1) color:')),
    `falhas: ${resultadoEstilo.falhas.join(' | ')}`,
  );
});
