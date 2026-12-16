// @ts-check
/* Guarda da escolha AO VIVO do modelo grátis (regra do projeto de
   16/12: nada do mundo externo fixo no script — o
   `opencode/muse-ember-1.1-free` deixou de ser grátis e travou
   capturas por horas). Tudo com /api/model fake: escolhe o custo-zero
   certo em ordem determinística, ignora pago e o que tem custo de
   cache, falha nomeada sem grátis com o valor recebido e o formato
   esperado, mesma escolha para a mesma entrada, o caminho ao vivo
   inteiro (serve fake que anuncia a porta como o `opencode serve`) e a
   varredura dos scripts de captura sem nenhum id de modelo fixo. */
import assert from 'node:assert/strict';
import {chmodSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import test from 'node:test';
import {fileURLToPath} from 'node:url';

import {
  ErroSemModeloGratis, escolherModeloGratis, modeloGratisDaCopia, modelosCustoZeroDoCatalogo,
} from '../scripts/modelo-gratis-ao-vivo.mjs';

const DAQUI = path.dirname(fileURLToPath(import.meta.url));

/* Catálogo fake no formato do /api/model: um pago (input/output > 0),
   um custo-zero do Zen com cache 0, um custo-zero com cost em array de
   faixas (formato que o serve também devolve) e um com custo só no
   cache (input/output 0, cache de escrita > 0). */
const CATALOGO_FAKE = {data: [
  {providerID: 'openai', id: 'gpt-falso', name: 'GPT Falso',
    cost: {input: 1.25, output: 5, cache: {read: 0.1, write: 1.25}}},
  {providerID: 'opencode', id: 'muse-ember-1.1-free', name: 'Muse Ember 1.1 Free',
    cost: {input: 0, output: 0, cache: {read: 0, write: 0}}},
  {providerID: 'opencode-go', id: 'subq-savant-1.4-free', name: 'Subq Savant 1.4 Free',
    cost: [{input: 0, output: 0, cache: {read: 0, write: 0}}]},
  {providerID: 'opencode', id: 'caro-cache-free', name: 'Caro de Cache',
    cost: {input: 0, output: 0, cache: {read: 0, write: 0.25}}},
]};

test('escolhe o modelo custo-zero (input/output/cache = 0) entre pagos, em ordem determinística', () => {
  const escolhido = escolherModeloGratis(CATALOGO_FAKE);
  assert.equal(escolhido.idCompleto, 'opencode-go/subq-savant-1.4-free');
  assert.equal(escolhido.provider, 'opencode-go');
  assert.equal(escolhido.id, 'subq-savant-1.4-free');
  assert.equal(escolhido.name, 'Subq Savant 1.4 Free');
});

test('ignora o pago e o que tem custo de cache; cost em array de faixas conta como o objeto', () => {
  const ids = modelosCustoZeroDoCatalogo(CATALOGO_FAKE).map((m) => m.idCompleto);
  assert.deepEqual(ids, ['opencode-go/subq-savant-1.4-free', 'opencode/muse-ember-1.1-free']);
});

test('mesma escolha para a mesma entrada, mesmo com a ordem crua do serve diferente', () => {
  const primeira = escolherModeloGratis(CATALOGO_FAKE);
  assert.deepEqual(escolherModeloGratis(CATALOGO_FAKE), primeira);
  const embaralhado = {data: [...CATALOGO_FAKE.data].reverse()};
  assert.deepEqual(escolherModeloGratis(embaralhado), primeira);
});

test('sem custo zero: falha nomeada com o valor recebido e o formato esperado', () => {
  const soPago = {data: [
    {providerID: 'openai', id: 'gpt-falso', name: 'GPT Falso',
      cost: {input: 1.25, output: 5, cache: {read: 0.1, write: 1.25}}},
    {providerID: 'opencode', id: 'caro-cache-free', name: 'Caro de Cache',
      cost: {input: 0, output: 0, cache: {read: 0, write: 0.25}}},
  ]};
  assert.throws(() => escolherModeloGratis(soPago),
    (erro) => erro instanceof ErroSemModeloGratis
      && erro.codigo === 'ERRO_SEM_MODELO_GRATIS'
      && erro.message.includes('recebido: 2 modelos')
      && erro.message.includes('openai/gpt-falso(input=1.25')
      && erro.message.includes('opencode/caro-cache-free')
      && erro.message.includes('cacheEscrita=0.25')
      && erro.message.includes('esperado: ao menos um modelo com cost'));
});

test('catálogo fora do formato falha com o valor recebido e o formato esperado', () => {
  assert.throws(() => escolherModeloGratis({models: []}),
    (erro) => /ERRO_CATALOGO_MODELO/.test(erro.message)
      && erro.message.includes('"models":[]')
      && erro.message.includes('esperado JSON {data:'));
});

/* O serve fake é um script com shebang, que o Windows não executa
   (CI 49910092310: spawn ... opencode-falso ENOENT). O caminho ao vivo só
   roda nas capturas, que são só macOS (WKWebView × Electron da fiel). */
const SEM_SHEBANG = process.platform === 'win32' ? 'Windows não executa o serve fake com shebang; capturas são só macOS' : false;

/**
 * Serve fake do /api/model: binário node que anuncia a porta no stdout
 * no mesmo formato do `opencode serve` e devolve o catálogo dado; a
 * "cópia" é uma pasta com xdg-data/xdg-config vazios.
 * @param {unknown} catalogo @returns {{pasta: string, binario: string}}
 */
function montarServeFake(catalogo) {
  const pasta = mkdtempSync(path.join(tmpdir(), 'modelo-gratis-serve-fake-'));
  mkdirSync(path.join(pasta, 'xdg-data'), {recursive: true});
  mkdirSync(path.join(pasta, 'xdg-config'), {recursive: true});
  const binario = path.join(pasta, 'opencode-falso');
  writeFileSync(binario, `#!/usr/bin/env node
import http from 'node:http';
const catalogo = ${JSON.stringify(catalogo)};
const server = http.createServer((req, res) => {
  if (req.url === '/api/model') {
    res.writeHead(200, {'content-type': 'application/json'});
    res.end(JSON.stringify(catalogo));
    return;
  }
  res.writeHead(404, {'content-type': 'text/plain'});
  res.end('nao achado');
});
server.listen(0, '127.0.0.1', () => {
  process.stdout.write('listening on http://127.0.0.1:' + server.address().port + '\\n');
});
`);
  chmodSync(binario, 0o755);
  return {pasta, binario};
}

test('caminho ao vivo com serve fake: escolhe o grátis do /api/model da cópia e devolve os candidatos', {skip: SEM_SHEBANG}, async () => {
  const {pasta, binario} = montarServeFake(CATALOGO_FAKE);
  try {
    const {modelo, candidatos} = await modeloGratisDaCopia(pasta, {binario});
    assert.equal(modelo.idCompleto, 'opencode-go/subq-savant-1.4-free');
    assert.deepEqual(candidatos.map((c) => c.idCompleto),
      ['opencode-go/subq-savant-1.4-free', 'opencode/muse-ember-1.1-free']);
  } finally {
    rmSync(pasta, {recursive: true, force: true});
  }
});

test('caminho ao vivo com serve fake sem grátis: falha nomeada com o valor recebido', {skip: SEM_SHEBANG}, async () => {
  const {pasta, binario} = montarServeFake({data: [
    {providerID: 'openai', id: 'gpt-falso', name: 'GPT Falso',
      cost: {input: 1.25, output: 5, cache: {read: 0.1, write: 1.25}}},
  ]});
  try {
    await assert.rejects(() => modeloGratisDaCopia(pasta, {binario}),
      (erro) => erro instanceof ErroSemModeloGratis
        && erro.message.includes('openai/gpt-falso(input=1.25'));
  } finally {
    rmSync(pasta, {recursive: true, force: true});
  }
});

/* ---------- varredura real dos scripts de captura ---------- */

const SCRIPTS_CAPTURA = [
  'scripts/capturar-153-opencode-estrutural.mjs',
  'scripts/provar-tauri-opencode-estrutural.mjs',
  'scripts/provar-fiel-opencode-real-copia.mjs',
  'scripts/provar-opencode-real-copia.mjs',
];

test('varredura real: os scripts de captura do opencode escolhem o modelo ao vivo; nenhum id fixo sobra', () => {
  for (const relativo of SCRIPTS_CAPTURA) {
    const texto = readFileSync(path.join(DAQUI, '..', relativo), 'utf8');
    assert.ok(texto.includes("from './modelo-gratis-ao-vivo.mjs'"),
      `${relativo}: escolhe o modelo pelo módulo ao vivo`);
    assert.ok(!/muse-ember/.test(texto), `${relativo}: ainda cita o id fixo do incidente`);
    assert.ok(!/['"][a-z0-9][a-z0-9-]*\/[a-z0-9][a-z0-9._-]*-free['"]/.test(texto),
      `${relativo}: id de modelo grátis fixo no script`);
  }
});
