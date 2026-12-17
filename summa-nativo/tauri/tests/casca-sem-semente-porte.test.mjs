// @ts-check
/* Prova sem semente (16/12): a fiel 1.5.3 não injeta prévia de atividade,
   nota sintética, estatísticas de exemplo nem livro sintético num perfil
   virgem. O porte nasce vazio nos quatro casos (mesmo com a costura de
   prova ligada) e continua lendo o que o aluno salvou. */
import test from 'node:test';
import assert from 'node:assert/strict';

import {ajudantes, nucleos} from '../casca-real/nucleos-casca.mjs';
import {criarMetodosCartaoAtividades} from '../casca-real/cartao-atividades-shim.mjs';
import {criarMetodosEstudo} from '../casca-real/estudo-shim.mjs';
import {criarMetodosLivros} from '../casca-real/livros-shim.mjs';
import {criarLojaAtividadesFake} from './apoio-loja-atividades-fake.mjs';

const AGORA = Date.parse('2026-12-16T12:00:00-03:00');
const b64 = (texto) => Buffer.from(texto, 'utf8').toString('base64');
const CURSO = {id: 'curso-b1', name: 'Estudo (B.1)', pastaCurso: ''};

function criarMundoPorte() {
  const estudo = new Map();
  const livros = new Map();
  const documentos = new Map();
  const lojaAtividades = criarLojaAtividadesFake();
  const invoke = async (/** @type {string} */ comando, /** @type {any} */ args = {}) => {
    if (comando && comando.startsWith('casca_atividade_loja_')) return lojaAtividades.invoke(comando, args);
    switch (comando) {
      case 'casca_estudo_ler': return estudo.get(args.nome) ?? null;
      case 'casca_estudo_gravar': estudo.set(args.nome, args.texto); return null;
      case 'casca_estudo_quarentenar': return null;
      case 'casca_livros_listar': return [...new Set([...livros.keys()].map((chave) => chave.split('/')[0]))];
      case 'casca_livro_ler': return livros.get(`${args.id}/${args.nome}`) ?? null;
      case 'casca_livro_gravar': livros.set(`${args.id}/${args.nome}`, args.base64); return null;
      case 'casca_atividade_doc_gravar': documentos.set(`${args.id}-v${args.versao}`, args.html); return null;
      case 'ler_pdf': return b64('%PDF-do-aluno');
      default: throw new Error(`invoke fake sem dono: ${comando} ${JSON.stringify(args)}`);
    }
  };
  return {estudo, livros, documentos, invoke};
}

function depsEstudo(mundo, agora = () => AGORA) {
  return {
    invoke: mundo.invoke, nucleos, ajudantes,
    sementeDeProva: () => true,
    agora,
    cursoAtual: () => CURSO,
    sessaoAtual: () => ({sessionId: 'sessao-virgem', conversationId: 'sessao-virgem'}),
    planoAtual: () => ({tasks: [], notes: '', exams: [], examDismissedOn: ''}),
    pdfPartida: () => '/iso/prova.pdf',
    coletarTutor: async () => '{}',
    caminhosAutorizados: () => ['/iso/prova.pdf'],
    livrosIds: async () => [],
    lerIndiceLivroTexto: async () => [],
  };
}

function depsLivros(mundo, extras = {}) {
  return {
    invoke: mundo.invoke, nucleos, ajudantes,
    sementeDeProva: () => true,
    coletarTutor: async () => '{}',
    enviarTextoTutor: async () => 'ok',
    pararTutor: async () => null,
    emitirTutorLivro: () => null,
    escolherPdf: async () => ({name: 'material-do-aluno.pdf', path: '/iso/material-do-aluno.pdf'}),
    indexar: async () => ({
      indice: {
        versao: ajudantes.VERSAO_INDICE, titulo: 'material-do-aluno', paginas: 1, secoes: [],
        capitulos: 0, blocos: [{pagina: 1, passo: 1, tipo: 'texto', texto: 'conteudo salvo pelo aluno',
          caixa: [56, 652, 480, 64], linhas: [{texto: 'conteudo salvo pelo aluno', caixa: [56, 652, 480, 12]}]}],
        semTexto: [], paginasRespostas: [], origemSumario: null, operacoes: [], respostas: {},
      },
      capa: b64('capa-do-aluno'),
    }),
    emitirProgressoLivros: () => {},
    lerItensLivro: async () => [],
    ...extras,
  };
}

function depsCartao(mundo) {
  return {
    invoke: mundo.invoke, nucleos, ajudantes,
    agora: () => AGORA,
    sessaoAtual: () => ({sessionId: 'sessao-virgem', conversationId: 'sessao-virgem'}),
    cursoAtual: () => CURSO,
    temaAtual: () => 'light',
  };
}

test('perfil virgem com costura de prova não injeta prévia, nota, estatística nem livro sintéticos', async (t) => {
  await t.test('atividade: lista vazia sem gravar activities.json e prévia sintética não existe', async () => {
    const mundo = criarMundoPorte();
    const cartao = criarMetodosCartaoAtividades(depsCartao(mundo));
    assert.deepEqual(await cartao.metodos.activityList(), {items: []});
    assert.equal(mundo.estudo.has('activities.json'), false, 'a leitura da lista não grava prévia sintética');
    const escopo = await cartao.metodos.activityScope();
    await assert.rejects(
      cartao.metodos.activityPublishPreview({scopeRef: escopo.scopeRef, previaId: 'prv-b7sint01'}),
      /não existe mais/,
      'a prévia sintética não existe no perfil virgem',
    );
    assert.equal(mundo.estudo.has('activities.json'), false, 'publicar prévia desconhecida não grava a loja');
  });

  await t.test('notas: leitura virgem vazia sem gravar pdf-notes.json', async () => {
    const mundo = criarMundoPorte();
    const estudo = criarMetodosEstudo(depsEstudo(mundo));
    const lido = await estudo.metodos.studyNotesRead({});
    assert.deepEqual(lido.items, []);
    assert.equal(mundo.estudo.has('pdf-notes.json'), false, 'a leitura virgem não semeia anotação');
  });

  await t.test('estatísticas: resumo virgem zerado sem gravar study-stats.json', async () => {
    const mundo = criarMundoPorte();
    const estudo = criarMetodosEstudo(depsEstudo(mundo));
    const {totals} = await estudo.metodos.studyStatsSummary({period: '7'});
    assert.deepEqual([totals.seconds, totals.sessions, totals.attempts], [0, 0, 0]);
    assert.equal(mundo.estudo.has('study-stats.json'), false, 'o resumo virgem não semeia estatísticas');
  });

  await t.test('livros: estante vazia sem gravar livro sintético', async () => {
    const mundo = criarMundoPorte();
    const livros = criarMetodosLivros(depsLivros(mundo));
    assert.deepEqual(await livros.metodos.livrosListar(), {livros: [], pendente: null});
    assert.equal(mundo.livros.size, 0, 'a primeira listagem não cria livro sintético');
  });
});

test('dado salvo pelo usuário continua sendo lido nos quatro casos', async (t) => {
  await t.test('atividade publicada pelo aluno aparece na lista e na leitura', async () => {
    const mundo = criarMundoPorte();
    const cartao = criarMetodosCartaoAtividades(depsCartao(mundo));
    const escopo = await cartao.metodos.activityScope();
    const spec = {
      title: 'Resumo do aluno', objective: 'Conferir a atividade salva',
      alternativeMarkdown: 'Resumo em texto.', html: '<p>conteúdo do aluno</p>', css: '', js: '', katex: false,
    };
    /* A prévia nasce da medição real e fica no mapa em memória da conversa
       (`desk/activity-preview-drafts.cjs:24-45,70-120`); o canal publica só
       `{scopeRef, previaId}` (`desk/preload.cjs:51-56`; `desk/activity-host.cjs:141-148`). */
    cartao.registrarPreviaMedida(escopo, 'prv-aluno0001', spec);
    const publicado = await cartao.metodos.activityPublishPreview({
      scopeRef: escopo.scopeRef, previaId: 'prv-aluno0001',
    });
    const reaberto = criarMetodosCartaoAtividades(depsCartao(mundo));
    const lista = await reaberto.metodos.activityList();
    assert.equal(lista.items.length, 1);
    assert.equal(lista.items[0].id, publicado.id);
    const lida = await reaberto.metodos.activityRead({id: publicado.id, version: publicado.version});
    assert.equal(lida.spec.title, 'Resumo do aluno');
    assert.equal(mundo.documentos.get(`${publicado.id}-v1`).includes('conteúdo do aluno'), true);
  });

  await t.test('nota salva pelo aluno continua na leitura', async () => {
    const mundo = criarMundoPorte();
    const estudo = criarMetodosEstudo(depsEstudo(mundo));
    await estudo.metodos.studyNotesRead({});
    const salvo = await estudo.metodos.studyNotesSave({
      mode: 'add',
      item: {
        kind: 'note', quote: 'trecho salvo', note: 'anotação do aluno',
        ref: {name: 'prova.pdf', rel: '', path: '/iso/prova.pdf', page: 2},
      },
    });
    assert.equal(salvo.items.length, 1);
    const reaberto = criarMetodosEstudo(depsEstudo(mundo));
    const lido = await reaberto.metodos.studyNotesRead({});
    assert.deepEqual(lido.items.map((item) => item.note), ['anotação do aluno']);
  });

  await t.test('estatísticas registradas pelo aluno continuam no resumo', async () => {
    const mundo = criarMundoPorte();
    let relogio = AGORA;
    const estudo = criarMetodosEstudo(depsEstudo(mundo, () => relogio));
    await estudo.metodos.studyStatsControl({action: 'start'});
    await estudo.metodos.studyStatsEvent({kind: 'activity'});
    relogio += 60000;
    await estudo.metodos.studyStatsEvent({kind: 'activity'});
    const reaberto = criarMetodosEstudo(depsEstudo(mundo, () => relogio));
    const resumo = await reaberto.metodos.studyStatsSummary({period: '7'});
    assert.equal(resumo.totals.seconds, 60);
    assert.equal(mundo.estudo.has('study-stats.json'), true);
  });

  await t.test('livro importado pelo aluno continua na estante e abre', async () => {
    const mundo = criarMundoPorte();
    const livros = criarMetodosLivros(depsLivros(mundo));
    const importado = await livros.metodos.livrosImportar();
    assert.equal(importado.estado, 'concluido');
    const reaberto = criarMetodosLivros(depsLivros(mundo));
    const {livros: lista} = await reaberto.metodos.livrosListar();
    assert.equal(lista.length, 1);
    assert.equal(lista[0].titulo, 'material-do-aluno');
    const aberto = await reaberto.metodos.livrosAbrir(lista[0].id);
    assert.equal(aberto.indice.blocos[0].texto, 'conteudo salvo pelo aluno');
  });
});
