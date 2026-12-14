// @ts-check
/* Item A (DEVIN.md §7.6): teste automático da migração de userData da
   Summa 1.5.3 para o porte Tauri usando apenas dados sintéticos.
   Confere:
   1. A migração COPIA (nunca move nem apaga a origem): MD5 de cada arquivo
      de origem da 1.5.3 permanece idêntico antes e depois.
   2. Os shims reais do porte (estudo-shim.mjs e livros-shim.mjs) leem os
      dados migrados em disco (notas de PDF, revisão, agenda, estatísticas,
      biblioteca de chats, livro com leitura.json e marcas.json).
   3. Caso de falha esperada (`todo`) para o bug conhecido em
      `casca-real/livros-shim.mjs:436`, onde `livrosSalvarLeitura` zera
      `leuAte` para `{pagina: 1, passo: 0}` e impede marcas em trechos já
      lidos — não corrigido aqui porque o orquestrador vai corrigir. */
import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

import {ajudantes, nucleos} from '../casca-real/nucleos-casca.mjs';
import {criarMetodosEstudo} from '../casca-real/estudo-shim.mjs';
import {criarMetodosLivros} from '../casca-real/livros-shim.mjs';

const ID_LIVRO = 'a'.repeat(64);
const ARQUIVOS_ESTUDO_LEGADOS = [
  'pdf-notes.json',
  'review.json',
  'review-schedule.json',
  'study-stats.json',
  'chat-library.json',
];

/** @param {string} caminho */
async function md5Arquivo(caminho) {
  const bytes = await fs.readFile(caminho);
  return crypto.createHash('md5').update(bytes).digest('hex');
}

/**
 * @param {string} raiz
 * @param {string[]} relativos
 */
async function inventarioMd5(raiz, relativos) {
  /** @type {Record<string, string>} */
  const mapa = {};
  for (const rel of relativos) {
    mapa[rel] = await md5Arquivo(path.join(raiz, rel));
  }
  return mapa;
}

/**
 * Semeia uma pasta `Mesa de Estudos` sintética no formato real da Summa 1.5.3.
 * @param {string} dir
 */
async function semearUserData153Sintetico(dir) {
  const blocos = [];
  for (let pagina = 1; pagina <= 12; pagina++) {
    blocos.push({
      pagina,
      passo: 1,
      tipo: 'texto',
      texto: `Paragrafo sintetico da pagina ${pagina} para teste de migracao 1.5.3.`,
      caixa: [56, 652, 480, 64],
    });
    blocos.push({
      pagina,
      passo: 2,
      tipo: 'texto',
      texto: `Segundo passo sintetico da pagina ${pagina}.`,
      caixa: [56, 560, 480, 40],
    });
    if (pagina === 8) {
      blocos.push({
        pagina,
        passo: 3,
        tipo: 'texto',
        texto: 'Terceiro passo sintetico da pagina 8 onde o aluno parou.',
        caixa: [56, 480, 480, 40],
      });
    }
  }

  /** @type {Array<[string, string | Buffer]>} */
  const arquivos = [
    ['config.json', JSON.stringify({
      vaultPath: '',
      courses: [{id: 'calc-sintetico', name: 'Calculo Sintetico', path: '/tmp/calc-sintetico'}],
    })],
    ['desk.json', JSON.stringify({
      theme: 'dark',
      uiLanguage: 'pt-BR',
      courseId: 'calc-sintetico',
      bounds: {x: 80, y: 60, width: 1100, height: 700},
    })],
    ['bookmarks.json', JSON.stringify([
      {id: 'bm-1', title: 'Referencia Sintetica', url: 'https://example.invalid/calc'},
    ])],
    ['resume.json', JSON.stringify({
      version: 1,
      courses: {'calc-sintetico': {courseId: 'calc-sintetico', sessionId: 'sess-1'}},
    })],
    ['pending.json', JSON.stringify({version: 1, queue: [], tray: []})],
    ['pdf-notes.json', JSON.stringify({
      'calc-sintetico': [{
        id: 'nota-1',
        quote: 'Seja f continua em [a, b].',
        note: 'Limite sintetico',
        kind: 'note',
        createdAt: 1734134400000,
        updatedAt: 1734134400000,
        ref: {name: 'aula1.pdf', page: 3, path: '', rel: 'aula1.pdf'},
      }],
    })],
    ['review.json', JSON.stringify({
      'calc-sintetico': [{
        question: 'Derivada de x^2',
        attempt: '2x',
        difficulty: 'medium',
        ref: {name: 'aula1.pdf', page: 3, path: ''},
      }],
    })],
    ['review-schedule.json', JSON.stringify({
      version: 1,
      items: {'rev-1': {due: '2026-12-20', interval: 6, ease: 2.5}},
    })],
    ['study-stats.json', JSON.stringify({
      version: 1,
      days: {'2026-12-14': {minutes: 42, questions: 5}},
    })],
    ['chat-library.json', JSON.stringify({
      version: 1,
      items: [{id: 'chat-1', title: 'Revisao sintetica', courseId: 'calc-sintetico'}],
    })],
    [`livros/${ID_LIVRO}/livro.pdf`, Buffer.from('%PDF-1.4\n%livro sintetico 153\n', 'utf8')],
    [`livros/${ID_LIVRO}/capa.png`, Buffer.from('\x89PNG\r\n\x1a\ncapa sintetica', 'latin1')],
    [`livros/${ID_LIVRO}/indice.json`, JSON.stringify({
      versao: ajudantes.VERSAO_INDICE,
      titulo: 'Livro Sintetico 153',
      paginas: 12,
      capitulos: 1,
      origemSumario: 'titulos',
      operacoes: [],
      semTexto: [],
      paginasRespostas: [],
      secoes: [{titulo: 'Capitulo 1', pagina: 1, nivel: 1}],
      blocos,
    })],
    [`livros/${ID_LIVRO}/leitura.json`, JSON.stringify({
      pagina: 8,
      leuAte: {pagina: 8, passo: 3},
      inverter: false,
      largura: false,
      zoom: 1,
      texto: false,
      ativa: true,
    })],
    [`livros/${ID_LIVRO}/marcas.json`, JSON.stringify({
      paginas: [{pagina: 5}],
      trechos: [{
        id: '11111111-1111-4111-8111-111111111111',
        pagina: 5,
        passo: 1,
        texto: 'Paragrafo sintetico da pagina 5 para teste de migracao 1.5.3.',
        nota: 'Rever antes da prova',
      }],
    })],
    ['free/livre-sintetico/workspace.json', JSON.stringify({
      version: 1,
      id: 'livre-sintetico',
      title: 'Sessao livre sintetica',
    })],
  ];

  /** @type {string[]} */
  const relativos = [];
  for (const [rel, conteudo] of arquivos) {
    const destino = path.join(dir, rel);
    await fs.mkdir(path.dirname(destino), {recursive: true});
    await fs.writeFile(destino, conteudo);
    relativos.push(rel);
  }
  return relativos;
}

/**
 * Espelha a cópia idempotente feita por `src-tauri/src/migracao.rs` na
 * abertura da pasta `Mesa de Estudos` (copia sem mover nem apagar origem).
 * @param {string} dir
 */
async function copiarLegadoSeAusente(dir) {
  const pares = [
    ['desk.json', 'estado.json'],
    ...ARQUIVOS_ESTUDO_LEGADOS.map((nome) => [nome, path.join('estudo', nome)]),
  ];
  for (const [origRel, destRel] of pares) {
    const origem = path.join(dir, origRel);
    const destino = path.join(dir, destRel);
    try {
      await fs.lstat(destino);
      continue;
    } catch {
      /* destino ainda não existe */
    }
    const stat = await fs.lstat(origem).catch(() => null);
    if (!stat || !stat.isFile()) continue;
    await fs.mkdir(path.dirname(destino), {recursive: true});
    await fs.copyFile(origem, destino);
  }
}

/**
 * Invoke em disco real sobre a pasta `Mesa de Estudos` migrada.
 * @param {string} dir
 */
function criarInvokeDisco(dir) {
  return async (/** @type {string} */ comando, /** @type {any} */ args = {}) => {
    if (comando === 'casca_estudo_ler') {
      try {
        return await fs.readFile(path.join(dir, 'estudo', args.nome), 'utf8');
      } catch {
        return null;
      }
    }
    if (comando === 'casca_estudo_gravar') {
      const alvo = path.join(dir, 'estudo', args.nome);
      await fs.mkdir(path.dirname(alvo), {recursive: true});
      await fs.writeFile(alvo, args.conteudo, 'utf8');
      return null;
    }
    if (comando === 'casca_livros_listar') {
      const raiz = path.join(dir, 'livros');
      const itens = await fs.readdir(raiz, {withFileTypes: true}).catch(() => []);
      return itens.filter((e) => e.isDirectory()).map((e) => e.name).sort();
    }
    if (comando === 'casca_livro_ler') {
      try {
        const bytes = await fs.readFile(path.join(dir, 'livros', args.id, args.nome));
        return bytes.toString('base64');
      } catch {
        return null;
      }
    }
    if (comando === 'casca_livro_gravar') {
      const alvo = path.join(dir, 'livros', args.id, args.nome);
      await fs.mkdir(path.dirname(alvo), {recursive: true});
      await fs.writeFile(alvo, Buffer.from(args.base64, 'base64'));
      return null;
    }
    throw new Error(`comando inesperado no invoke de disco da migracao: ${comando}`);
  };
}

test('migração 1.5.3 copia dados sintéticos preservando MD5 da origem e mantendo leitura no porte', async (t) => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'summa-migracao-153-'));
  t.after(() => fs.rm(dir, {recursive: true, force: true}));

  const origemRel = await semearUserData153Sintetico(dir);
  const md5Antes = await inventarioMd5(dir, origemRel);

  await copiarLegadoSeAusente(dir);

  // Origem 1.5.3 permanece 100% intacta (nenhum arquivo movido, apagado ou alterado).
  const md5Depois = await inventarioMd5(dir, origemRel);
  assert.deepEqual(md5Depois, md5Antes, 'MD5 de todos os arquivos de origem 1.5.3 deve ficar intacto');

  // Cópias batem em MD5 com a origem.
  assert.equal(await md5Arquivo(path.join(dir, 'estado.json')), md5Antes['desk.json']);
  for (const nome of ARQUIVOS_ESTUDO_LEGADOS) {
    assert.equal(await md5Arquivo(path.join(dir, 'estudo', nome)), md5Antes[nome]);
  }

  // Shims reais do porte leem os dados migrados em disco.
  const invoke = criarInvokeDisco(dir);
  const estudo = criarMetodosEstudo({
    invoke,
    nucleos,
    cursoAtual: () => ({id: 'calc-sintetico', name: 'Calculo Sintetico'}),
    sessaoAtual: () => ({}),
    agora: () => Date.parse('2026-12-14T12:00:00Z'),
    sementeDeProva: () => false,
  });
  const notas = await estudo.metodos.studyNotesRead();
  assert.equal(notas.items.length, 1);
  assert.equal(notas.items[0].note, 'Limite sintetico');

  const revisao = await estudo.lerItensReview('calc-sintetico');
  assert.equal(revisao.length, 1);
  assert.equal(revisao[0].question, 'Derivada de x^2');

  const livros = criarMetodosLivros({
    invoke,
    nucleos,
    ajudantes,
    sementeDeProva: () => false,
  });
  const {livros: lista} = await livros.metodos.livrosListar();
  assert.equal(lista.length, 1);
  assert.equal(lista[0].id, ID_LIVRO);
  assert.equal(lista[0].titulo, 'Livro Sintetico 153');

  const aberto = await livros.metodos.livrosAbrir(ID_LIVRO);
  assert.deepEqual(aberto.leitura.leuAte, {pagina: 8, passo: 3});

  const marcas = await livros.metodos.livrosMarcas(ID_LIVRO);
  assert.deepEqual(marcas.paginas, [{pagina: 5}]);
  assert.equal(marcas.trechos.length, 1);
  assert.equal(marcas.trechos[0].nota, 'Rever antes da prova');
});

test(
  'progresso dos livros migrados preserva leuAte e marcas ao salvar página anterior',
  {
    todo: 'bug conhecido em casca-real/livros-shim.mjs:436: livrosSalvarLeitura nao mescla o leuAte gravado (zera para pagina 1/passo 0) e bloqueia livrosMarcar em trechos ja lidos; orquestrador vai corrigir',
  },
  async (t) => {
    const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'summa-migracao-153-bug-'));
    t.after(() => fs.rm(dir, {recursive: true, force: true}));

    await semearUserData153Sintetico(dir);
    await copiarLegadoSeAusente(dir);

    const invoke = criarInvokeDisco(dir);
    const livros = criarMetodosLivros({
      invoke,
      nucleos,
      ajudantes,
      sementeDeProva: () => false,
    });

    // O leitor envia apenas {pagina, passo} ao revisitar a página 5.
    // Na 1.5.3 (`leitura-host.cjs`), `leuAte` (página 8, passo 3) é preservado.
    await livros.metodos.livrosSalvarLeitura(ID_LIVRO, {pagina: 5, passo: 1});
    const reaberto = await livros.metodos.livrosAbrir(ID_LIVRO);
    assert.deepEqual(
      reaberto.leitura.leuAte,
      {pagina: 8, passo: 3},
      'salvar leitura na pagina 5 nao pode apagar o leuAte migrado (pagina 8, passo 3)',
    );

    // Marcar um trecho já lido (página 5, passo 2) deve continuar permitido.
    const marcasDepois = await livros.metodos.livrosMarcar(ID_LIVRO, {
      tipo: 'trecho',
      pagina: 5,
      passo: 2,
      nota: 'Marca sintetica apos revisitar pagina 5',
    });
    assert.equal(marcasDepois.trechos.length, 2);
  },
);
