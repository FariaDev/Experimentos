// @ts-check
/* Comportamento do check da CI contra semente fora do módulo travado
   (`scripts/guarda-sementes.mjs`, ligado no `npm run check`): arquivo
   temporário com semente fora do módulo falha nomeando arquivo:linha,
   símbolo e a saída (mover ao módulo travado ou justificar na allowlist);
   a mesma função no módulo travado ou na allowlist passa; árvore atual
   passa com a allowlist. Fixtures em pasta temporária: nada toca dado real. */
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdirSync, mkdtempSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import test from 'node:test';
import {fileURLToPath} from 'node:url';

const RAIZ = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const GUARDA = path.join(RAIZ, 'scripts', 'guarda-sementes.mjs');

/** @param {Record<string, string>} conteudos relativos à raiz temporária @returns {string} */
function cenario(conteudos) {
  const raiz = mkdtempSync(path.join(tmpdir(), 'guarda-sementes-'));
  for (const [relativo, texto] of Object.entries(conteudos)) {
    const abs = path.join(raiz, ...relativo.split('/'));
    mkdirSync(path.dirname(abs), {recursive: true});
    writeFileSync(abs, texto);
  }
  return raiz;
}

/** @param {string} raiz */
function rodar(raiz) {
  return spawnSync(process.execPath, [GUARDA, raiz], {encoding: 'utf8'});
}

/** @param {string} raiz @param {(r: import('node:child_process').SpawnSyncReturns<string>) => void} conferir */
function comCenario(raiz, conferir) {
  try {
    conferir(rodar(raiz));
  } finally {
    rmSync(raiz, {recursive: true, force: true});
  }
}

const PLANTAR = [
  "import {writeFileSync} from 'node:fs';",
  'export function plantarEstado(dir) {',
  "  writeFileSync(`${dir}/review.json`, '{}\\n');",
  '}',
  '',
].join('\n');

const ALLOWLIST = JSON.stringify({versao: 1, entradas: [
  {caminho: 'scripts/plantar.mjs', simbolo: 'plantarEstado', motivo: 'teste de allowlist', dono: 'harness'},
]});

test('guarda-sementes: escrita de review.json fora do módulo falha nomeando arquivo:linha, símbolo e a saída', () => {
  const raiz = cenario({'scripts/plantar.mjs': PLANTAR});
  comCenario(raiz, (r) => {
    assert.equal(r.status, 1);
    assert.match(r.stderr, /scripts[/\\]plantar\.mjs:2: plantarEstado é semente \(escrita de review\.json\)/);
    assert.match(r.stderr, /mova ao módulo travado ou justifique em scripts\/guarda-sementes-allowlist\.json/);
  });
});

test('guarda-sementes: nome de semente sem escrita e escrita com studyPlan em desk.json também falham', () => {
  const raiz = cenario({
    'scripts/nome.mjs': 'export function semearMesa() { return 1; }\n',
    'scripts/plano.mjs': [
      "import {writeFileSync} from 'node:fs';",
      'export function montar(dir) {',
      "  const desk = {studyPlan: {tasks: [], notes: '', exams: [], examDismissedOn: ''}};",
      "  writeFileSync(`${dir}/desk.json`, JSON.stringify(desk));",
      '}',
      '',
    ].join('\n'),
  });
  comCenario(raiz, (r) => {
    assert.equal(r.status, 1);
    assert.match(r.stderr, /scripts[/\\]nome\.mjs:1: semearMesa é semente \(nome de semente\)/);
    assert.match(r.stderr, /scripts[/\\]plano\.mjs:2: montar é semente \(escrita de desk\/estado com studyPlan\)/);
  });
});

test('guarda-sementes: mesma semente dentro de scripts/semente-estado-travado.mjs passa', () => {
  const raiz = cenario({'scripts/semente-estado-travado.mjs': PLANTAR});
  comCenario(raiz, (r) => {
    assert.equal(r.status, 0, r.stderr);
    assert.match(r.stdout, /guarda-sementes: ok/);
  });
});

test('guarda-sementes: mesma semente fora do módulo com entrada completa na allowlist passa', () => {
  const raiz = cenario({
    'scripts/plantar.mjs': PLANTAR,
    'scripts/guarda-sementes-allowlist.json': ALLOWLIST,
  });
  comCenario(raiz, (r) => {
    assert.equal(r.status, 0, r.stderr);
    assert.match(r.stdout, /1 entrada\(s\) na allowlist conferem/);
  });
});

test('guarda-sementes: allowlist com campo vazio e entrada órfã falham nomeando o problema', () => {
  const semDono = JSON.stringify({versao: 1, entradas: [
    {caminho: 'scripts/plantar.mjs', simbolo: 'plantarEstado', motivo: 'x', dono: ''},
  ]});
  comCenario(cenario({'scripts/plantar.mjs': PLANTAR, 'scripts/guarda-sementes-allowlist.json': semDono}), (r) => {
    assert.equal(r.status, 1);
    assert.match(r.stderr, /entradas\[0\]: campo\(s\) vazio\(s\) ou ausente\(s\): dono/);
  });
  comCenario(cenario({'scripts/guarda-sementes-allowlist.json': ALLOWLIST}), (r) => {
    assert.equal(r.status, 1);
    assert.match(r.stderr, /entrada órfã scripts\/plantar\.mjs plantarEstado/);
  });
});

test('guarda-sementes: bloco inline no nível do módulo e fn de semente no Rust falham', () => {
  const raiz = cenario({
    'scripts/inline.mjs': [
      "import {writeFileSync} from 'node:fs';",
      "writeFileSync('/tmp/x/study-stats.json', '{}');",
      '',
    ].join('\n'),
    'src-tauri/src/seed.rs': 'pub fn semear_estado() { let _ = 1; }\n',
  });
  comCenario(raiz, (r) => {
    assert.equal(r.status, 1);
    assert.match(r.stderr, /scripts[/\\]inline\.mjs:2: \(nível do módulo\) é semente \(escrita de study-stats\.json\)/);
    assert.match(r.stderr, /src-tauri[/\\]src[/\\]seed\.rs:1: semear_estado é semente \(nome de semente\)/);
  });
});

test('guarda-sementes: árvore atual passa com a allowlist versionada', () => {
  const r = spawnSync(process.execPath, [GUARDA], {encoding: 'utf8'});
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /guarda-sementes: ok — nenhuma semente fora de scripts\/semente-estado-travado\.mjs/);
});
