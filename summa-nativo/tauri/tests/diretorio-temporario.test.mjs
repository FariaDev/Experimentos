// @ts-check
/* Limpeza-temp: o auxiliar único de diretório temporário apaga no
   sucesso, na falha e no t.after; teste de fumaça roda testes que
   antes vazavam em TMPDIR isolado e exige zero entradas novas; guarda
   impede mkdtemp direto fora do auxiliar. */
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync} from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {fileURLToPath, pathToFileURL} from 'node:url';

import {criarDiretorioTemporario} from '../scripts/diretorio-temporario.mjs';

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const RAIZ_TAURI = path.resolve(AQUI, '..');
const HELPER_URL = pathToFileURL(path.join(RAIZ_TAURI, 'scripts', 'diretorio-temporario.mjs')).href;
const ISOLAMENTO_URL = pathToFileURL(path.join(RAIZ_TAURI, 'scripts', 'isolamento-captura.mjs')).href;

/** @param {string} raiz @param {string[]} [acc] @returns {string[]} */
function arquivosJs(raiz, acc = []) {
  for (const nome of readdirSync(raiz)) {
    const caminho = path.join(raiz, nome);
    if (statSync(caminho).isDirectory()) arquivosJs(caminho, acc);
    else if (/\.(?:mjs|js|cjs)$/.test(nome)) acc.push(caminho);
  }
  return acc;
}

/** Ambiente de filho sem NODE_TEST_CONTEXT (senão node --test aninhado é pulado). @param {Record<string, string>} [extra] */
function ambienteFilho(extra = {}) {
  const env = {...process.env};
  delete env.NODE_TEST_CONTEXT;
  return {...env, ...extra};
}

/** Roda um processo node que cria um diretório do auxiliar e sai com o código pedido. @param {string} raiz @param {string} corpo */
function rodarFilho(raiz, corpo) {
  const script = `import {criarDiretorioTemporario} from ${JSON.stringify(HELPER_URL)};\n${corpo}\n`;
  return spawnSync(process.execPath, ['--input-type=module', '-e', script], {
    encoding: 'utf8',
    env: ambienteFilho({RAIZ_TEMP_TESTE: raiz}),
  });
}

test('auxiliar cria o diretório e apaga no sucesso e na falha do processo', (t) => {
  const raiz = criarDiretorioTemporario('summa-aux-raiz-', {t});
  const sucesso = rodarFilho(raiz, "const d = criarDiretorioTemporario('summa-aux-ok-', {raiz: process.env.RAIZ_TEMP_TESTE}); console.log(d);");
  assert.equal(sucesso.status, 0, sucesso.stderr);
  const dirSucesso = sucesso.stdout.trim();
  assert.ok(dirSucesso.startsWith(raiz + path.sep), `diretório criado sob a raiz do teste: ${dirSucesso}`);
  assert.equal(existsSync(dirSucesso), false, 'sucesso: diretório apagado ao sair');

  const falha = rodarFilho(raiz, "const d = criarDiretorioTemporario('summa-aux-falha-', {raiz: process.env.RAIZ_TEMP_TESTE}); console.log(d); throw new Error('falha proposital');");
  assert.notEqual(falha.status, 0);
  const dirFalha = falha.stdout.trim();
  assert.ok(dirFalha.startsWith(raiz + path.sep), `diretório criado sob a raiz do teste: ${dirFalha}`);
  assert.equal(existsSync(dirFalha), false, 'falha: diretório apagado ao sair');
  assert.deepEqual(readdirSync(raiz), [], 'nenhum resíduo na raiz do teste');
});

test('auxiliar registra t.after e apaga antes do teste seguinte, no sucesso e na falha', (t) => {
  const raiz = criarDiretorioTemporario('summa-aux-after-', {t});
  const dirTeste = path.join(raiz, 'prova');
  mkdirSync(dirTeste);
  const arquivoOk = path.join(dirTeste, 'ok.test.mjs');
  writeFileSync(arquivoOk, [
    "import test from 'node:test';",
    "import assert from 'node:assert/strict';",
    "import {existsSync} from 'node:fs';",
    `import {criarDiretorioTemporario} from ${JSON.stringify(HELPER_URL)};`,
    "let criado = '';",
    "test('cria com t.after', (t) => {",
    `  criado = criarDiretorioTemporario('summa-aux-t-', {raiz: ${JSON.stringify(path.join(raiz, 'saida-ok'))}, t});`,
    '  assert.ok(existsSync(criado));',
    '});',
    "test('o teste seguinte já não vê o diretório', () => {",
    '  assert.equal(existsSync(criado), false);',
    '});',
    '',
  ].join('\n'));
  const ok = spawnSync(process.execPath, ['--test', arquivoOk], {encoding: 'utf8', env: ambienteFilho()});
  assert.equal(ok.status, 0, `${ok.stdout}\n${ok.stderr}`);

  const arquivoFalha = path.join(dirTeste, 'falha.test.mjs');
  writeFileSync(arquivoFalha, [
    "import test from 'node:test';",
    "import assert from 'node:assert/strict';",
    `import {criarDiretorioTemporario} from ${JSON.stringify(HELPER_URL)};`,
    "test('cria e falha com t.after', (t) => {",
    `  criarDiretorioTemporario('summa-aux-t-falha-', {raiz: ${JSON.stringify(path.join(raiz, 'saida-falha'))}, t});`,
    "  assert.fail('falha proposital');",
    '});',
    '',
  ].join('\n'));
  const falha = spawnSync(process.execPath, ['--test', arquivoFalha], {encoding: 'utf8', env: ambienteFilho()});
  assert.notEqual(falha.status, 0);
  assert.deepEqual(readdirSync(path.join(raiz, 'saida-ok')), [], 't.after apagou no sucesso');
  assert.deepEqual(readdirSync(path.join(raiz, 'saida-falha')), [], 't.after apagou na falha');
});

test('base iso-* criada pelo isolamento é apagada no sucesso e na falha; SUMMA_MANTER_ISO=1 mantém', (t) => {
  const raiz = criarDiretorioTemporario('summa-iso-saida-', {t});
  const script = (corpo) => `import {criarBaseIsolada} from ${JSON.stringify(ISOLAMENTO_URL)};\n${corpo}\n`;
  const rodarIso = (corpo, extra = {}) => spawnSync(process.execPath, ['--input-type=module', '-e', script(corpo)], {
    encoding: 'utf8',
    env: ambienteFilho({HOME: raiz, TMPDIR: raiz, TMP: raiz, TEMP: raiz, ...extra}),
  });
  const baseDe = (r) => r.stdout.trim();
  const sucesso = rodarIso("const iso = criarBaseIsolada('saida-ok'); console.log(iso.base);");
  assert.equal(sucesso.status, 0, sucesso.stderr);
  assert.ok(baseDe(sucesso).startsWith(raiz + path.sep), `base sob a raiz do teste: ${baseDe(sucesso)}`);
  assert.equal(existsSync(baseDe(sucesso)), false, 'sucesso: iso-* apagada ao sair');

  const falha = rodarIso("const iso = criarBaseIsolada('saida-falha'); console.log(iso.base); throw new Error('falha proposital');");
  assert.notEqual(falha.status, 0);
  assert.equal(existsSync(baseDe(falha)), false, 'falha: iso-* apagada ao sair');

  const mantida = rodarIso("const iso = criarBaseIsolada('saida-mantida'); console.log(iso.base);", {SUMMA_MANTER_ISO: '1'});
  assert.equal(mantida.status, 0, mantida.stderr);
  assert.equal(existsSync(baseDe(mantida)), true, 'SUMMA_MANTER_ISO=1 mantém a base para inspeção');
});

test('fumaça: testes que antes vazavam não deixam diretório novo em TMPDIR', (t) => {
  const tmpIsolado = criarDiretorioTemporario('summa-fumaca-tmp-', {t});
  const casos = [
    'verificar-sintaxe.test.mjs',
    'verificar-provas.test.mjs',
    'casca-mesa-b11.test.mjs',
    'verificar-fidelidade.test.mjs',
  ];
  for (const arquivo of casos) {
    const r = spawnSync(process.execPath, ['--test', path.join(AQUI, arquivo)], {
      encoding: 'utf8',
      env: ambienteFilho({TMPDIR: tmpIsolado, TMP: tmpIsolado, TEMP: tmpIsolado}),
    });
    assert.equal(r.status, 0, `${arquivo}: ${r.stdout}\n${r.stderr}`);
    assert.deepEqual(readdirSync(tmpIsolado), [], `${arquivo} deixou entradas em TMPDIR`);
  }
});

test('guarda: nenhum arquivo do projeto chama mkdtemp direto fora do auxiliar', () => {
  const proibido = new RegExp('mkd' + 'temp(?:Sync)?\\s*\\(');
  const diretorios = ['tests', 'scripts', 'testes-janela', 'updater-teste'];
  /** @type {string[]} */
  const infratores = [];
  for (const rel of diretorios) {
    for (const arquivo of arquivosJs(path.join(RAIZ_TAURI, rel))) {
      if (path.resolve(arquivo) === path.resolve(RAIZ_TAURI, 'scripts', 'diretorio-temporario.mjs')) continue;
      const texto = readFileSync(arquivo, 'utf8');
      if (proibido.test(texto)) infratores.push(path.relative(RAIZ_TAURI, arquivo));
    }
  }
  assert.deepEqual(infratores.sort(), []);
});

/* Duet 17/12 08:22 item 4: o auxiliar só apaga o que ele mesmo criou
   (realpath dentro da raiz onde criou) e nunca segue link simbólico. */
test('apagarDiretorioTemporario recusa pasta que não criou, link simbólico e link para pasta própria', async (t) => {
  const {apagarDiretorioTemporario} = await import('../scripts/diretorio-temporario.mjs');
  const {symlinkSync, mkdirSync: mk} = await import('node:fs');
  const raiz = criarDiretorioTemporario('limpeza-guarda-', {t});
  const alheia = path.join(raiz, 'alheia');
  mk(alheia);
  writeFileSync(path.join(alheia, 'dado.txt'), 'nao apagar\n');
  assert.throws(() => apagarDiretorioTemporario(alheia), /não foi criado por criarDiretorioTemporario/);
  assert.ok(existsSync(path.join(alheia, 'dado.txt')), 'pasta alheia intacta');

  const propria = criarDiretorioTemporario('propria-', {raiz});
  const linkParaPropria = path.join(raiz, 'link-propria');
  const linkParaAlheia = path.join(raiz, 'link-alheia');
  symlinkSync(propria, linkParaPropria, 'dir');
  symlinkSync(alheia, linkParaAlheia, 'dir');
  assert.throws(() => apagarDiretorioTemporario(linkParaPropria), /link simbólico/);
  assert.throws(() => apagarDiretorioTemporario(linkParaAlheia), /link simbólico/);
  assert.ok(existsSync(propria) && existsSync(path.join(alheia, 'dado.txt')), 'nada apagado através de link');

  apagarDiretorioTemporario(propria);
  assert.equal(existsSync(propria), false, 'pasta própria apagada');
  apagarDiretorioTemporario(propria);
});
