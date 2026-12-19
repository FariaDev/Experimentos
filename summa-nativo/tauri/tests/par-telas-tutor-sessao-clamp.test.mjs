// @ts-check
/* Tela isolada `tutor-sessao-clamp` (prova do clamp de 2 linhas + reticências
   no `.conv-preview` da lista de sessões): a tela fica registrada no índice,
   o histórico anterior leva uma pergunta longa determinística sem quebra
   manual, e a semente/base/gesto de `tutor-sessao` continuam intactos. Não
   abre o app nem roda captura: monta a semente nos dois layouts e confere o
   descritor sintético. */
import assert from 'node:assert/strict';
import {mkdtempSync, readFileSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import test from 'node:test';
import {fileURLToPath} from 'node:url';

import {NOMES_TELAS, TELAS} from '../scripts/par-telas/index.mjs';
import {OPCOES_TUTOR_SESSAO} from '../scripts/par-telas/tutor-apoio.mjs';
import {
  ID_SESSAO_ANTERIOR, INSTANTE_CONGELADO_MS, conferirEstadoTravado, montarEstadoTravado,
} from '../scripts/semente-estado-travado.mjs';

const RAIZ_TAURI = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const NOME = 'tutor-sessao-clamp';
const PERGUNTA_MINIMA = 260;
const DEF = TELAS[NOME];
const BASE = TELAS['tutor-sessao'];

function comBase(usar) {
  const base = mkdtempSync(path.join(tmpdir(), 'tutor-sessao-clamp-'));
  try {
    return usar(base);
  } finally {
    rmSync(base, {recursive: true, force: true});
  }
}

function lerJson(caminho) {
  return JSON.parse(readFileSync(caminho, 'utf8'));
}

function semPastaEHistorico(opcoes) {
  const {pastaCurso, historico, ...resto} = opcoes;
  return resto;
}

test('registro: tutor-sessao-clamp existe no índice com id, estado, escopo e validar de tutor-sessao', () => {
  assert.ok(NOMES_TELAS.includes(NOME), `${NOME}: ausente em scripts/par-telas/index.mjs; esperado a tela registrada`);
  assert.ok(DEF, `${NOME}: sem definição no índice; esperado a tela registrada`);
  assert.equal(DEF.id, NOME, `${NOME}: id`);
  assert.equal(DEF.estado, 'mesa-limpa', `${NOME}: estado sem semente B.7, como tutor-sessao`);
  assert.equal(DEF.escopo?.descricao, '#chat', `${NOME}: escopo (a lista abre sobre o #chat)`);
  assert.equal(typeof DEF.fiel, 'function', `${NOME}: fluxo fiel`);
  assert.ok(Array.isArray(DEF.porte?.ops), `${NOME}: porte.ops deve ser array`);
  assert.equal(typeof DEF.validar, 'function', `${NOME}: validar (reusa validarSessao)`);
  assert.throws(() => DEF.validar([], {lado: 'fiel'}), (erro) => {
    assert.match(erro.message, /recebido/);
    assert.match(erro.message, /esperado/);
    return true;
  }, `${NOME}: validar recusa despejo vazio nomeando recebido/esperado`);
});

test('opções: pergunta anterior com >=260 caracteres e sem quebra manual; resposta curta e turno atual de tutor-sessao', () => {
  const opcoes = DEF.opcoesEstado;
  assert.ok(opcoes && typeof opcoes === 'object', `${NOME}: opcoesEstado deve ser objeto; recebido ${JSON.stringify(opcoes)}`);
  assert.equal(opcoes.pastaCurso, 'curso-tutor-sessao-clamp', `${NOME}: pasta própria do curso`);
  const anterior = opcoes.historico?.anterior;
  assert.ok(anterior && typeof anterior === 'object', `${NOME}: historico.anterior ausente; esperado {pergunta, resposta}`);
  assert.equal(typeof anterior.pergunta, 'string', `${NOME}: pergunta anterior deve ser texto`);
  assert.ok(anterior.pergunta.length >= PERGUNTA_MINIMA,
    `${NOME}: pergunta anterior com ${anterior.pergunta.length} caracteres; esperado >= ${PERGUNTA_MINIMA} para 3+ linhas no clamp de 2`);
  assert.equal(anterior.pergunta.includes('\n'), false, `${NOME}: pergunta anterior tem quebra manual \\n; esperado uma linha só (o clamp quebra)`);
  assert.equal(anterior.pergunta.includes('\r'), false, `${NOME}: pergunta anterior tem retorno de carro; esperado uma linha só`);
  assert.notEqual(anterior.pergunta, OPCOES_TUTOR_SESSAO.historico.anterior.pergunta,
    `${NOME}: pergunta anterior igual à de tutor-sessao; esperado texto próprio da prova do clamp`);
  assert.equal(typeof anterior.resposta, 'string', `${NOME}: resposta anterior deve ser texto`);
  assert.ok(anterior.resposta.trim() !== '', `${NOME}: resposta anterior vazia; esperado resposta curta`);
  assert.ok(anterior.resposta.length < anterior.pergunta.length / 2,
    `${NOME}: resposta anterior com ${anterior.resposta.length} caracteres; esperado curta (menos da metade da pergunta)`);
  assert.equal(opcoes.historico.pergunta, OPCOES_TUTOR_SESSAO.historico.pergunta, `${NOME}: turno atual mantém a pergunta de tutor-sessao`);
  assert.equal(opcoes.historico.resposta, OPCOES_TUTOR_SESSAO.historico.resposta, `${NOME}: turno atual mantém a resposta de tutor-sessao`);
});

test('intactos: OPCOES_TUTOR_SESSAO e tutor-sessao.mjs seguem como estavam', () => {
  assert.equal(Object.isFrozen(OPCOES_TUTOR_SESSAO), true, 'OPCOES_TUTOR_SESSAO congelado');
  assert.equal(OPCOES_TUTOR_SESSAO.pastaCurso, 'curso-tutor-sessao', 'OPCOES_TUTOR_SESSAO.pastaCurso intacto');
  assert.equal(OPCOES_TUTOR_SESSAO.historico.anterior.pergunta, 'O que é uma derivada?',
    'OPCOES_TUTOR_SESSAO.historico.anterior.pergunta intacta');
  assert.equal(OPCOES_TUTOR_SESSAO.historico.anterior.resposta, 'A derivada mede a taxa de variação instantânea de uma função.',
    'OPCOES_TUTOR_SESSAO.historico.anterior.resposta intacta');
  assert.ok(BASE, 'tela tutor-sessao ausente');
  assert.equal(BASE.opcoesEstado, OPCOES_TUTOR_SESSAO, 'tutor-sessao usa OPCOES_TUTOR_SESSAO sem cópia');
  const fonte = readFileSync(path.join(RAIZ_TAURI, 'scripts', 'par-telas', 'tutor-sessao.mjs'), 'utf8');
  assert.match(fonte, /id: 'tutor-sessao'/, 'tutor-sessao.mjs mantém o id');
  assert.match(fonte, /opcoesEstado: OPCOES_TUTOR_SESSAO,/, 'tutor-sessao.mjs mantém OPCOES_TUTOR_SESSAO');
  assert.doesNotMatch(fonte, /tutor-sessao-clamp/, 'tutor-sessao.mjs não referencia a tela do clamp');
});

test('mesma semente/bounds/gesto: base de tutor-sessao, janela 1190x763 e o mesmo clique em #session-title', () => {
  assert.equal(DEF.estado, BASE.estado, `${NOME}: mesma semente (estado) de tutor-sessao`);
  assert.equal(DEF.escopo?.descricao, BASE.escopo?.descricao, `${NOME}: mesmo escopo de tutor-sessao`);
  assert.deepEqual(semPastaEHistorico(DEF.opcoesEstado), semPastaEHistorico(OPCOES_TUTOR_SESSAO),
    `${NOME}: base (semRevisao/estudo/sidechat/bounds/kindCurso) igual à de tutor-sessao`);
  assert.deepEqual(DEF.opcoesEstado.bounds, {x: 40, y: 50, width: 1190, height: 763}, `${NOME}: bounds de tutor-sessao`);
  assert.deepEqual(DEF.porte.ops, BASE.porte.ops, `${NOME}: mesmo lançamento de gestos de tutor-sessao`);
  assert.deepEqual(DEF.porte.ops, ['activate', 'click', '0.7975', '0.1258', 'wait', '1500'],
    `${NOME}: clique em #session-title no centro (949, 96) da viewport 1190x731`);
  assert.equal(DEF.porte.ops.includes('moveabs'), false, `${NOME}: o runner move o ponteiro no fim`);
});

test('semente: pergunta longa vai para o descritor da sessão anterior nos dois lados e o hash fecha', () => {
  comBase((base) => {
    const fiel = montarEstadoTravado(DEF.estado, {
      ...DEF.opcoesEstado, lado: 'fiel', raiz: path.join(base, 'fiel'), tema: 'claro', instanteMs: INSTANTE_CONGELADO_MS,
    });
    const porte = montarEstadoTravado(DEF.estado, {
      ...DEF.opcoesEstado, lado: 'porte', raiz: path.join(base, 'porte'), tema: 'claro', instanteMs: INSTANTE_CONGELADO_MS,
    });
    assert.match(fiel.hash, /^[0-9a-f]{64}$/, `${NOME}: hash fiel`);
    assert.equal(fiel.hash, porte.hash, `${NOME}: hash fiel x porte`);
    for (const [lado, montado] of [['fiel', fiel], ['porte', porte]]) {
      const conferencia = conferirEstadoTravado({nome: DEF.estado, lado, raiz: montado.raiz, hashDeclarado: montado.hash});
      assert.equal(conferencia.ok, true, `${NOME} (${lado}): confere (${conferencia.divergencias.join('; ')})`);
      const inicioAnterior = INSTANTE_CONGELADO_MS - 24 * 60 * 60 * 1000;
      const anterior = lerJson(path.join(montado.raiz, 'conversations', `opencode-${ID_SESSAO_ANTERIOR}.json`));
      assert.equal(anterior.started, inicioAnterior, `${lado}: started da sessão anterior (−24 h)`);
      assert.deepEqual(anterior.messages, [
        {role: 'user', content: [{type: 'text', text: DEF.opcoesEstado.historico.anterior.pergunta}], timestamp: inicioAnterior + 1000},
        {role: 'assistant', content: [{type: 'text', text: DEF.opcoesEstado.historico.anterior.resposta}], timestamp: inicioAnterior + 2000},
      ], `${lado}: turno anterior com a pergunta longa e a resposta curta no descritor`);
      const estado = lerJson(lado === 'fiel' ? path.join(montado.raiz, 'desk.json') : path.join(montado.raiz, 'estado.json'));
      const sessoes = estado.courseStates?.['curso-b1']?.sessions;
      assert.equal(Array.isArray(sessoes) && sessoes.length, 2, `${lado}: duas sessões na lista do curso (atual + anterior)`);
    }
  });
});
