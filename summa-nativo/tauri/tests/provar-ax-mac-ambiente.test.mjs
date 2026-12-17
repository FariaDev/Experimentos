// @ts-check
/* Prova pedida pelo Duet (17/12 15:00, item 6) para o rename
   `semente` → `ambienteSintetico` em `scripts/provar-ax-mac.mjs` (18d2b1d5):
   o objeto só carrega o que `montarEstadoTravado` montou (pasta, marcador,
   caminho do fake e hash do módulo travado) e o script não grava nada de
   estado próprio dentro dessa pasta. Se alguém voltar a semear inline, este
   teste fica vermelho mesmo que o nome escape da guarda-sementes. */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const FONTE = readFileSync(path.join(RAIZ, 'scripts', 'provar-ax-mac.mjs'), 'utf8');

/** @param {RegExp} padrao @returns {RegExpMatchArray[]} */
function ocorrencias(padrao) {
  return [...FONTE.matchAll(padrao)];
}

test('provar-ax-mac: ambienteSintetico só referencia o que montarEstadoTravado montou', () => {
  const declaracoes = ocorrencias(/const ambienteSintetico = \{([^}]*)\};/g);
  assert.equal(declaracoes.length, 1, `esperava 1 declaração de ambienteSintetico; recebeu ${declaracoes.length}`);
  const campos = declaracoes[0][1].split(',').map((campo) => campo.trim()).filter(Boolean);
  assert.deepEqual(campos, ['runtime', 'marcador', 'fake: FAKE', 'hash: estadoMontado.hash'],
    `campos recebidos ${JSON.stringify(campos)}; esperado só pasta, marcador, fake e hash do módulo travado`);

  const montagens = ocorrencias(/const estadoMontado = montarEstadoTravado\('mesa-limpa', \{[^}]*\braiz: runtime\b/g);
  assert.equal(montagens.length, 1, 'estadoMontado tem de vir de montarEstadoTravado com raiz: runtime');
  assert.match(FONTE, /import \{[^}]*\bmontarEstadoTravado\b[^}]*\} from '\.\/semente-estado-travado\.mjs';/,
    'montarEstadoTravado tem de vir do módulo travado');
});

test('provar-ax-mac: nada grava estado próprio dentro da pasta montada pelo módulo travado', () => {
  const gravacoes = ocorrencias(/(?:writeFileSync|cpSync|appendFileSync)\(([^,]+),/g).map((m) => m[1].trim());
  const naPasta = gravacoes.filter((alvo) => /\bruntime\b|ambienteSintetico/.test(alvo));
  assert.deepEqual(naPasta, [], `gravações recebidas dentro da pasta do estado travado: ${JSON.stringify(naPasta)}`);
  const pastasCriadas = ocorrencias(/mkdirSync\(path\.join\(runtime, ([^)]*)\)/g).map((m) => m[1]);
  assert.deepEqual(pastasCriadas, ["'curso-b9', 'material'"],
    `mkdir dentro da pasta: ${JSON.stringify(pastasCriadas)}; esperado só a pasta vazia de material do curso`);
});
