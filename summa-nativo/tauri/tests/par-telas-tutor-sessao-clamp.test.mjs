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
const HASH_TUTOR_SESSAO = '545e25406921dd75f3d2f1801c68704df7f60caa8e1d23d222551486de32457a';
const BASE_CHAT = 'body>main>section#chat';
const DIA_MS = 24 * 60 * 60 * 1000;

function linha(caminho, tag, texto, attrs = {}) {
  return {caminho, tag, texto, attrs};
}

function rotuloSessaoDe(ms) {
  const formatador = new Intl.DateTimeFormat('pt-BR', {day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit'});
  return `Sessão de ${formatador.format(new Date(ms))}`;
}

function linhasMesaClamp() {
  const msgs = `${BASE_CHAT}>div#messages`;
  return [
    linha(BASE_CHAT, 'section', '', {id: 'chat'}),
    linha(`${BASE_CHAT}>div:nth-of-type(1)>button:nth-of-type(1)`, 'button', 'Sessão', {
      id: 'session-title', 'aria-label': 'Sessão: Sessão atual. Abrir a lista de sessões da matéria',
    }),
    linha(msgs, 'div', '', {id: 'messages'}),
    linha(`${msgs}>article:nth-of-type(1)>div:nth-of-type(1)`, 'div', 'Você', {}),
    linha(`${msgs}>article:nth-of-type(1)>div:nth-of-type(2)>p:nth-of-type(1)`, 'p', 'o que é limite?', {}),
    linha(`${msgs}>article:nth-of-type(2)>div:nth-of-type(1)`, 'div', 'Tutor', {}),
    linha(`${msgs}>article:nth-of-type(2)>div:nth-of-type(2)>h2:nth-of-type(1)`, 'h2', 'Limite de uma função', {}),
    linha(`${msgs}>article:nth-of-type(2)>div:nth-of-type(2)>p:nth-of-type(1)`, 'p', 'Para conferir:', {}),
    linha(`${msgs}>article:nth-of-type(2)>div:nth-of-type(2)>p:nth-of-type(2)>math:nth-of-type(1)`, 'math', 'f(x) = x^2', {}),
    linha(`${msgs}>article:nth-of-type(2)>div:nth-of-type(2)>p:nth-of-type(3)>code:nth-of-type(1)`, 'code', 'quadrado(2)', {}),
    linha(`${msgs}>article:nth-of-type(2)>div:nth-of-type(2)>pre:nth-of-type(1)>code:nth-of-type(1)>span:nth-of-type(1)`, 'span', 'const', {}),
    linha(`${msgs}>article:nth-of-type(2)>div:nth-of-type(2)>pre:nth-of-type(1)>code:nth-of-type(1)>span:nth-of-type(2)`, 'span', '// 4', {}),
    linha(`${BASE_CHAT}>div:nth-of-type(3)>textarea:nth-of-type(1)`, 'textarea', '', {
      id: 'composer-field', placeholder: 'Pergunte…', 'aria-label': 'Mensagem para o tutor',
    }),
    linha(`${BASE_CHAT}>div:nth-of-type(3)>button:nth-of-type(1)`, 'button', 'GPT', {
      id: 'model-indicator', 'aria-label': 'Tutor ligado: GPT. Modelo e esforço.',
    }),
    linha(`${BASE_CHAT}>div:nth-of-type(3)>button:nth-of-type(2)`, 'button', '', {
      id: 'send', 'aria-label': 'Enviar mensagem',
    }),
  ];
}

function linhasSessaoClamp(previewAnterior) {
  const pop = `${BASE_CHAT}>div:nth-of-type(1)>div:nth-of-type(4)`;
  const lista = `${pop}>div:nth-of-type(3)`;
  const atual = rotuloSessaoDe(INSTANTE_CONGELADO_MS);
  const tituloAnterior = String(previewAnterior || '').slice(0, 40) || rotuloSessaoDe(INSTANTE_CONGELADO_MS - DIA_MS);
  return [
    ...linhasMesaClamp(),
    linha(pop, 'div', '', {id: 'conversations-pop', role: 'dialog', 'aria-label': 'Sessões da matéria'}),
    linha(`${pop}>div:nth-of-type(1)>strong:nth-of-type(1)`, 'strong', 'Sessões da matéria', {}),
    linha(`${pop}>div:nth-of-type(1)>button:nth-of-type(1)`, 'button', '×', {id: 'conv-close', 'aria-label': 'Fechar'}),
    linha(`${pop}>input:nth-of-type(1)`, 'input', '', {
      id: 'conv-search', role: 'combobox', placeholder: 'Buscar sessões', 'aria-label': 'Buscar sessões',
    }),
    linha(lista, 'div', '', {id: 'conv-list', role: 'listbox', 'aria-label': 'Sessões da matéria'}),
    linha(`${lista}>button:nth-of-type(1)`, 'button', '', {}),
    linha(`${lista}>button:nth-of-type(1)>span:nth-of-type(1)>span:nth-of-type(1)`, 'span', atual, {}),
    linha(`${lista}>button:nth-of-type(1)>span:nth-of-type(1)>span:nth-of-type(2)`, 'span', 'atual', {}),
    linha(`${lista}>button:nth-of-type(2)`, 'button', '', {}),
    linha(`${lista}>button:nth-of-type(2)>span:nth-of-type(1)>span:nth-of-type(1)`, 'span', tituloAnterior, {}),
    linha(`${lista}>button:nth-of-type(2)>span:nth-of-type(2)`, 'span', previewAnterior, {}),
    linha(`${pop}>div:nth-of-type(4)>button:nth-of-type(1)`, 'button', 'Organizar sessões…', {id: 'conv-library'}),
    linha(`${pop}>div:nth-of-type(4)>p:nth-of-type(1)`, 'p', 'Trocar mantém rascunho, fila e anexos.', {}),
  ];
}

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

test('registro: tutor-sessao-clamp existe no índice com id, estado, escopo e validarSessaoClamp próprio', () => {
  assert.ok(NOMES_TELAS.includes(NOME), `${NOME}: ausente em scripts/par-telas/index.mjs; esperado a tela registrada`);
  assert.ok(DEF, `${NOME}: sem definição no índice; esperado a tela registrada`);
  assert.equal(DEF.id, NOME, `${NOME}: id`);
  assert.equal(DEF.estado, 'mesa-limpa', `${NOME}: estado sem semente B.7, como tutor-sessao`);
  assert.equal(DEF.escopo?.descricao, '#chat', `${NOME}: escopo (a lista abre sobre o #chat)`);
  assert.equal(typeof DEF.fiel, 'function', `${NOME}: fluxo fiel`);
  assert.ok(Array.isArray(DEF.porte?.ops), `${NOME}: porte.ops deve ser array`);
  assert.equal(typeof DEF.validar, 'function', `${NOME}: validar`);
  assert.notEqual(DEF.validar, BASE.validar, `${NOME}: deve usar validarSessaoClamp próprio (não validarSessao)`);
  assert.equal(DEF.validar.name, 'validarSessaoClamp', `${NOME}: nome do validador`);
  assert.throws(() => DEF.validar([], {lado: 'fiel'}), (erro) => {
    assert.match(erro.message, /recebido/);
    assert.match(erro.message, /esperado/);
    return true;
  }, `${NOME}: validarSessaoClamp recusa despejo vazio nomeando recebido/esperado`);
  const preview = DEF.opcoesEstado.historico.anterior.preview;
  DEF.validar(linhasSessaoClamp(preview), {lado: 'fiel'});
  DEF.validar(linhasSessaoClamp(preview.slice(0, 200)), {lado: 'porte'});
  assert.throws(() => DEF.validar(linhasSessaoClamp('Nenhuma mensagem ainda'), {lado: 'fiel'}), (erro) => {
    assert.match(erro.message, /recebido/);
    assert.match(erro.message, /esperado/);
    assert.match(erro.message, /preview/i);
    return true;
  }, `${NOME}: validarSessaoClamp recusa despejo com "Nenhuma mensagem ainda" no lugar do preview longo`);
});

test('opções: pergunta e preview anterior com >=260 caracteres e sem quebra manual; resposta curta e turno atual de tutor-sessao', () => {
  const opcoes = DEF.opcoesEstado;
  assert.ok(opcoes && typeof opcoes === 'object', `${NOME}: opcoesEstado deve ser objeto; recebido ${JSON.stringify(opcoes)}`);
  assert.equal(opcoes.pastaCurso, 'curso-tutor-sessao-clamp', `${NOME}: pasta própria do curso`);
  const anterior = opcoes.historico?.anterior;
  assert.ok(anterior && typeof anterior === 'object', `${NOME}: historico.anterior ausente; esperado {pergunta, resposta, preview}`);
  assert.equal(typeof anterior.pergunta, 'string', `${NOME}: pergunta anterior deve ser texto`);
  assert.ok(anterior.pergunta.length >= PERGUNTA_MINIMA,
    `${NOME}: pergunta anterior com ${anterior.pergunta.length} caracteres; esperado >= ${PERGUNTA_MINIMA} para 3+ linhas no clamp de 2`);
  assert.equal(anterior.pergunta.includes('\n'), false, `${NOME}: pergunta anterior tem quebra manual \\n; esperado uma linha só (o clamp quebra)`);
  assert.equal(anterior.pergunta.includes('\r'), false, `${NOME}: pergunta anterior tem retorno de carro; esperado uma linha só`);
  assert.equal(anterior.preview, anterior.pergunta, `${NOME}: preview anterior deve ser igual à pergunta longa`);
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

test('semente: preview longo vai para o descritor anterior e sessions nos dois lados com hash igual', () => {
  comBase((base) => {
    const fiel = montarEstadoTravado(DEF.estado, {
      ...DEF.opcoesEstado, lado: 'fiel', raiz: path.join(base, 'fiel'), tema: 'claro', instanteMs: INSTANTE_CONGELADO_MS,
    });
    const porte = montarEstadoTravado(DEF.estado, {
      ...DEF.opcoesEstado, lado: 'porte', raiz: path.join(base, 'porte'), tema: 'claro', instanteMs: INSTANTE_CONGELADO_MS,
    });
    assert.match(fiel.hash, /^[0-9a-f]{64}$/, `${NOME}: hash fiel`);
    assert.equal(fiel.hash, porte.hash, `${NOME}: hash fiel x porte`);
    const previewEsperado = DEF.opcoesEstado.historico.anterior.preview;
    for (const [lado, montado] of [['fiel', fiel], ['porte', porte]]) {
      const conferencia = conferirEstadoTravado({nome: DEF.estado, lado, raiz: montado.raiz, hashDeclarado: montado.hash});
      assert.equal(conferencia.ok, true, `${NOME} (${lado}): confere (${conferencia.divergencias.join('; ')})`);
      const inicioAnterior = INSTANTE_CONGELADO_MS - DIA_MS;
      const anteriorCaminho = path.join(montado.raiz, 'conversations', `opencode-${ID_SESSAO_ANTERIOR}.json`);
      const anterior = lerJson(anteriorCaminho);
      assert.equal(anterior.started, inicioAnterior, `${lado}: started da sessão anterior (−24 h)`);
      assert.equal(anterior.preview, previewEsperado, `${lado}: preview longo no descritor da sessão anterior`);
      assert.deepEqual(anterior.messages, [
        {role: 'user', content: [{type: 'text', text: DEF.opcoesEstado.historico.anterior.pergunta}], timestamp: inicioAnterior + 1000},
        {role: 'assistant', content: [{type: 'text', text: DEF.opcoesEstado.historico.anterior.resposta}], timestamp: inicioAnterior + 2000},
      ], `${lado}: turno anterior com a pergunta longa e a resposta curta no descritor`);
      const estado = lerJson(lado === 'fiel' ? path.join(montado.raiz, 'desk.json') : path.join(montado.raiz, 'estado.json'));
      const sessoes = estado.courseStates?.['curso-b1']?.sessions;
      assert.equal(Array.isArray(sessoes) && sessoes.length, 2, `${lado}: duas sessões na lista do curso (atual + anterior)`);
      assert.equal(sessoes[0].preview, '', `${lado}: sessão atual mantém preview vazio`);
      assert.equal(sessoes[1].preview, previewEsperado, `${lado}: entrada anterior em sessions leva o preview longo`);
    }
    assert.throws(() => montarEstadoTravado(DEF.estado, {
      ...DEF.opcoesEstado,
      lado: 'fiel',
      raiz: path.join(base, 'invalido'),
      tema: 'claro',
      instanteMs: INSTANTE_CONGELADO_MS,
      historico: {
        ...DEF.opcoesEstado.historico,
        anterior: {...DEF.opcoesEstado.historico.anterior, preview: 123},
      },
    }), /historico\.anterior\.preview=123; esperado string/, 'recusa historico.anterior.preview não-string');
  });
});

test('sem regressão: tutor-sessao original continua com preview vazio e hash intacto', () => {
  comBase((base) => {
    const fiel = montarEstadoTravado(BASE.estado, {
      ...BASE.opcoesEstado, lado: 'fiel', raiz: path.join(base, 'fiel'), tema: 'claro', instanteMs: INSTANTE_CONGELADO_MS,
    });
    const porte = montarEstadoTravado(BASE.estado, {
      ...BASE.opcoesEstado, lado: 'porte', raiz: path.join(base, 'porte'), tema: 'claro', instanteMs: INSTANTE_CONGELADO_MS,
    });
    assert.equal(fiel.hash, HASH_TUTOR_SESSAO, 'tutor-sessao (fiel): hash intacto');
    assert.equal(porte.hash, HASH_TUTOR_SESSAO, 'tutor-sessao (porte): hash intacto');
    for (const [lado, montado] of [['fiel', fiel], ['porte', porte]]) {
      const anterior = lerJson(path.join(montado.raiz, 'conversations', `opencode-${ID_SESSAO_ANTERIOR}.json`));
      assert.equal(anterior.preview, '', `${lado}: descritor anterior de tutor-sessao mantém preview vazio`);
      const estado = lerJson(lado === 'fiel' ? path.join(montado.raiz, 'desk.json') : path.join(montado.raiz, 'estado.json'));
      const sessoes = estado.courseStates?.['curso-b1']?.sessions;
      assert.equal(sessoes[0].preview, '', `${lado}: sessions[0].preview de tutor-sessao vazio`);
      assert.equal(sessoes[1].preview, '', `${lado}: sessions[1].preview de tutor-sessao vazio`);
    }
  });
});
