// @ts-check
/* Guardas do redimensionamento transitório da mesa no Linux/WebKitGTK
   (pedido tutor-linux-escuro-r3): se a leitura da janela vier fora do
   tamanho esperado (ex.: 3200×2040 do default 1600×1020 em DPR 2 antes
   de o app aplicar 1190×731), o harness pede de novo o mesmo tamanho via
   xdotool na janela do pid lançado, relê no máximo 5 tentativas em até
   10 s e só mede/fotografa com o tamanho exato e estável em duas leituras
   seguidas. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

import {FakeXdotoolMesa} from '../testes-fakes/fake-xdotool-mesa.mjs';
import {
  LIMITES_FIEL_CONTEUDO, MAX_TENTATIVAS_TAMANHO, PRAZO_TAMANHO_MS,
  argumentosPedirTamanho, garantirTamanhoDaJanela,
} from '../scripts/provar-tauri-tutormesa-linux.mjs';

const ESPERADA = Object.freeze({
  width: LIMITES_FIEL_CONTEUDO.width * 2,
  height: LIMITES_FIEL_CONTEUDO.height * 2,
});
const CERTA = {x: 80, y: 100, width: 2380, height: 1462};
const TRANSITORIA = {x: 80, y: 100, width: 3200, height: 2040};
const fonteHarness = readFileSync(new URL('../scripts/provar-tauri-tutormesa-linux.mjs', import.meta.url), 'utf8');

/**
 * @param {FakeXdotoolMesa} fake
 * @returns {{lerGeometria: () => {x: number, y: number, width: number, height: number},
 *            pedirTamanho: (width: number, height: number) => void,
 *            esperar: (ms: number) => Promise<void>, agora: () => number}}
 */
function depsDoFake(fake) {
  return {
    lerGeometria: () => fake.lerGeometria(),
    pedirTamanho: (width, height) => fake.pedirTamanho(width, height),
    esperar: (ms) => fake.esperar(ms),
    agora: () => fake.agora(),
  };
}

test('redimensionamento: acerta na 2ª tentativa — um pedido e duas leituras certas seguidas', async () => {
  assert.equal(MAX_TENTATIVAS_TAMANHO, 5);
  assert.equal(PRAZO_TAMANHO_MS, 10000);
  assert.deepEqual(ESPERADA, {width: 2380, height: 1462});
  const fake = new FakeXdotoolMesa({leituras: [TRANSITORIA, CERTA, CERTA]});
  const resultado = await garantirTamanhoDaJanela(depsDoFake(fake), ESPERADA);
  assert.equal(resultado.tentativas, 2, 'registra 2 tentativas');
  assert.deepEqual(resultado.geometria, CERTA);
  assert.deepEqual(fake.pedidos, [{janela: fake.janela, width: 2380, height: 1462}],
    'pede de novo o mesmo tamanho, uma vez, só na janela do pid');
  assert.equal(fake.leiturasFeitas, 3, '2ª tentativa relê o tamanho e confirma a estabilidade');
});

test('redimensionamento: acerta de primeira — nenhum pedido extra e uma tentativa', async () => {
  const fake = new FakeXdotoolMesa({leituras: [CERTA, CERTA]});
  const resultado = await garantirTamanhoDaJanela(depsDoFake(fake), ESPERADA);
  assert.equal(resultado.tentativas, 1);
  assert.deepEqual(resultado.geometria, CERTA);
  assert.deepEqual(fake.pedidos, [], 'sem pedido xdotool quando a janela já nasce no tamanho exato');
});

test('redimensionamento: nunca acerta — erro nomeado recebido × esperado × tentativas', async () => {
  const fake = new FakeXdotoolMesa({leituras: [TRANSITORIA]});
  await assert.rejects(garantirTamanhoDaJanela(depsDoFake(fake), ESPERADA), (erro) => {
    assert.match(erro.message, /^provar-tauri-tutormesa-linux: redimensionamento/);
    assert.match(erro.message, /recebido 3200×2040/);
    assert.match(erro.message, /esperado 2380×1462/);
    assert.match(erro.message, /tentativas 5/);
    return true;
  });
  assert.equal(fake.leiturasFeitas, 5, 'máximo de 5 tentativas');
  assert.equal(fake.pedidos.length, 4, 'pede antes de cada releitura, sem pedir depois da última');
});

test('redimensionamento: tamanho certo que muda na 2ª leitura não é estável — pede e relê', async () => {
  const fake = new FakeXdotoolMesa({leituras: [CERTA, TRANSITORIA, CERTA, CERTA]});
  const resultado = await garantirTamanhoDaJanela(depsDoFake(fake), ESPERADA);
  assert.equal(resultado.tentativas, 2);
  assert.deepEqual(resultado.geometria, CERTA);
  assert.equal(fake.pedidos.length, 1);
  assert.equal(fake.leiturasFeitas, 4, 'duas leituras por tentativa até a estabilidade');
});

test('redimensionamento: prazo de 10 s interrompe antes das 5 tentativas', async () => {
  const fake = new FakeXdotoolMesa({leituras: [TRANSITORIA]});
  await assert.rejects(
    garantirTamanhoDaJanela(depsDoFake(fake), ESPERADA, {prazoMs: 100}),
    /recebido 3200×2040.*esperado 2380×1462.*tentativas 2/,
  );
  assert.equal(fake.pedidos.length, 1);
  assert.ok(fake.agora() <= 100, 'não passa do prazo');
});

test('redimensionamento: xdotool windowsize usa a janela do pid, não busca por nome', () => {
  assert.deepEqual(argumentosPedirTamanho('4194561', 2380, 1462),
    ['windowsize', '4194561', '2380', '1462']);
  assert.match(fonteHarness, /function pedirTamanhoDaJanela\(janela, width, height\)/,
    'pedido preso ao id da janela encontrada para o pid');
  assert.match(fonteHarness, /pedirTamanho: \(width, height\) => pedirTamanhoDaJanela\(janela, width, height\)/,
    'o controle só pede tamanho na janela do pid lançado');
  assert.match(fonteHarness, /console\.log\(`\[tutor-linux\] tema=\$\{tema\} janela=[^`]*tentativas=\$\{tentativas\}/,
    'registra no log quantas tentativas houve');
});
