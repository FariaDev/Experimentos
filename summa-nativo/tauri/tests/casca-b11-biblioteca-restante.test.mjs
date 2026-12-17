// @ts-check
/* B.11 biblioteca restante (revisão da área de biblioteca/arquivos,
   achados P1-3, P1-7, P2-8, P2-9 e P2-11): soltar PDF na mesa Livre
   importa o material em vez de virar avulso; `conversations()` e
   `openSession` respeitam o escopo da mesa; `newSession` recusa motor
   invisível nomeando o valor; a prévia e o quadro aberto da sessão
   livre voltam no índice/payload. Fábrica primeiro, depois o boot
   inteiro sobre invoke fake (padrão R1/R2). */
import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {join} from 'node:path';

import {criarSessoesLivres} from '../casca-real/livre-metodos.mjs';
import {criarMateriaisLivres} from '../casca-real/livre-materiais.mjs';

/** Relógio falso crescente, como no teste da fatia 19. */
function relogioFalsoBib() {
  let segundo = 0;
  return () => new Date(Date.UTC(2026, 0, 1, 12, 0, segundo++)).toISOString();
}

/** Registro bruto válido no molde do `workspace.json` fiel. */
function registroBrutoBib(id, patch = {}) {
  return {
    version: 2, id, title: 'Sessão livre', draft: '', nativePath: `tutor/ses_local_${id}`,
    materials: [], promotion: null, rev: 1,
    createdAt: '2026-01-01T12:00:00.000Z', updatedAt: '2026-01-01T12:00:00.000Z',
    ...patch,
  };
}

/** Deps de sessão falsos com a escrita do estado observável. */
function depsSessoesFalsasBib(sobrescrever = {}) {
  let sequenciaId = 0;
  /** @type {any[]} */
  const chamadas = [];
  const deps = {
    gravarEstado: async (/** @type {any} */ bruto) => { chamadas.push(bruto); },
    agoraIso: relogioFalsoBib(),
    novoId: () => `sessao-bib-${++sequenciaId}`,
    novoCaminhoNativo: async (_engine, sessionId) => `free-session:${sessionId}`,
    enginePadrao: () => 'opencode',
    enginesVisiveis: () => ['opencode'],
    registrarReal: () => {},
    registrarChamada: () => {},
    ...sobrescrever,
  };
  return {deps, chamadas};
}

/** A loja de materiais falsa: gravação exclusiva em memória, como o Rust. */
function lojaMateriaisFalsaBib() {
  const arquivos = new Map();
  const gravarMaterial = async (/** @type {any} */ {sessaoId, nome, base64}) => {
    const caminho = `/casca-bib/free/${sessaoId}/materials/${nome}`;
    if (arquivos.has(caminho)) {
      throw new Error(`casca_free_material_gravar: material já existe: ${nome}; esperado nome livre.`);
    }
    const bytes = Buffer.from(base64, 'base64');
    arquivos.set(caminho, bytes);
    return {path: caminho, bytes: bytes.length};
  };
  return {arquivos, gravarMaterial, apagarMaterial: async (/** @type {string} */ caminho) => arquivos.delete(caminho)};
}

test('BIB-P2-11 (fábrica): persistir guarda prévia e quadro aberto; sem texto novo, o anterior fica', async () => {
  const {deps, chamadas} = depsSessoesFalsasBib();
  const sessoes = criarSessoesLivres(deps);
  sessoes.restaurar({activeId: 's1', sessions: {}, workspaces: {s1: registroBrutoBib('s1')}});
  await sessoes.garantirAtivo();
  await sessoes.persistirSessao({
    draft: '', nativePath: 'tutor/ses_local_s1', preview: 'Como somo frações?',
    quadroOpen: 'peca-do-quadro', pdfs: [], pdfRotations: {}, study: {},
  });
  assert.equal(sessoes.indice()[0].preview, 'Como somo frações?', 'a prévia do índice não é mais vazia fixa');
  assert.equal(sessoes.payloadAtivo().quadroOpen, 'peca-do-quadro', 'o workspace lembra a peça aberta');
  assert.equal(chamadas.at(-1).sessions.s1.preview, 'Como somo frações?', 'a prévia foi ao estado gravado');
  await sessoes.persistirSessao({draft: 'rascunho', nativePath: 'tutor/ses_local_s1', pdfs: []});
  assert.equal(sessoes.indice()[0].preview, 'Como somo frações?', 'persistir sem prévia nova não apaga a anterior');
  assert.equal(sessoes.payloadAtivo().quadroOpen, 'peca-do-quadro');
});

test('BIB-P1-3 (fábrica): importarPdfSoltado importa sem diálogo; caminho inválido recusa nomeando o valor', async () => {
  const {deps} = depsSessoesFalsasBib();
  const sessoes = criarSessoesLivres(deps);
  sessoes.restaurar({activeId: 's1', sessions: {}, workspaces: {s1: registroBrutoBib('s1')}});
  await sessoes.garantirAtivo();
  const loja = lojaMateriaisFalsaBib();
  const materiais = criarMateriaisLivres(sessoes, {
    escolherPdf: async () => { throw new Error('o soltar não abre diálogo'); },
    lerBytesPdf: async () => new TextEncoder().encode('%PDF-1.7 conteúdo sintético do soltar'),
    codificarB64: (/** @type {Uint8Array} */ bytes) => Buffer.from(bytes).toString('base64'),
    gravarMaterial: loja.gravarMaterial,
    apagarMaterial: loja.apagarMaterial,
    sha256Hex: async (/** @type {Uint8Array} */ bytes) => createHash('sha256').update(bytes).digest('hex'),
    novoId: () => 'abcdef0123456789',
    agoraIso: relogioFalsoBib(),
    registrarReal: () => {},
    registrarChamada: () => {},
  });
  const importado = await materiais.importarPdfSoltado('/origem/Aula 1.pdf');
  assert.equal(importado.name, 'Aula 1.pdf');
  assert.match(importado.path, /\/free\/s1\/materials\/Aula 1\.pdf$/);
  assert.equal(importado.workspace.materials.length, 1, 'o solto virou material da sessão');
  assert.equal(importado.workspace.materials[0].path, importado.path);
  await assert.rejects(materiais.importarPdfSoltado(''), /recebido ""/);
  await assert.rejects(materiais.importarPdfSoltado(42), /recebido 42/);
});

/* ---- Fiação no shim-boot (window.desk real, invoke fake) ---- */

/** @type {Array<[string, any]>} */
const comandosBib = [];
/** @type {Map<string, string>} */
const estudoBib = new Map();
/** @type {Map<string, number>} */
const materiaisGravadosBib = new Map();
const PDF_SINTETICO_BIB_B64 = Buffer.from('%PDF-1.4 conteúdo sintético do teste BIB').toString('base64');

function nomeBaseBib(/** @type {string} */ caminho) {
  return caminho.split(/[/\\]/).at(-1) || caminho;
}

globalThis.window = globalThis;
Object.defineProperty(globalThis, 'navigator', {value: {language: 'pt-BR', languages: ['pt-BR']}, configurable: true});
globalThis.location = {search: '?tema=claro', href: 'tauri://localhost/casca.html?tema=claro'};
globalThis.__TAURI_INTERNALS__ = {
  invoke: async (/** @type {string} */ comando, /** @type {any} */ args) => {
    comandosBib.push([comando, args]);
    if (comando === 'casca_config') {
      return {
        dir: '/tmp/casca-teste-bib', estadoJson: null, pdf: null, medir: false,
        tutorFake: true, tutorBinario: '', capturarDisponivel: true,
      };
    }
    if (comando === 'casca_pending_ler') return {items: [], attachments: [], pdfs: [], held: false, live: false};
    if (comando === 'casca_retomada_ler') return null;
    if (comando === 'casca_estudo_ler') return estudoBib.get(args.nome) ?? null;
    if (comando === 'casca_estudo_gravar') { estudoBib.set(args.nome, args.texto); return null; }
    if (comando === 'casca_tutor_pasta_conversa') return `/tmp/casca-teste-bib/runtime/opencode-workspaces/${args.id}`;
    if (comando === 'casca_tutor_http') {
      if (args?.metodo === 'POST' && args?.rota === '/api/session') {
        let pedido = {};
        try { pedido = args.corpo ? JSON.parse(args.corpo) : {}; } catch { pedido = {}; }
        return {status: 200, payload: {data: {id: pedido.id || 'ses_bib_1'}}};
      }
      return {status: 200, payload: {data: {}}};
    }
    if (comando === 'casca_pdf_soltado_validar') return {name: nomeBaseBib(args.caminho), path: args.caminho};
    if (comando === 'ler_pdf') return PDF_SINTETICO_BIB_B64;
    if (comando === 'casca_chat_pdf_concedidos') return [];
    if (comando === 'casca_free_material_gravar') {
      const caminho = join('/tmp/casca-teste-bib', 'free', args.sessaoId, 'materials', args.nome);
      if (materiaisGravadosBib.has(caminho)) {
        throw new Error(`casca_free_material_gravar: material já existe: ${args.nome}; esperado nome livre.`);
      }
      const bytes = Buffer.from(args.base64, 'base64').length;
      materiaisGravadosBib.set(caminho, bytes);
      return {path: caminho, bytes};
    }
    if (comando === 'casca_free_material_apagar') { materiaisGravadosBib.delete(args.caminho); return null; }
    if (comando === 'casca_stat_simples') {
      const bytes = materiaisGravadosBib.get(args.caminho);
      return typeof bytes === 'number' ? {tamanho: bytes, mtimeMs: 0, ehArquivo: true} : null;
    }
    return undefined;
  },
};

await import('../casca-real/shim-boot.mjs');
const desk = globalThis.window.desk;

test('BIB-P2-9/P1-7: na matéria, motor invisível recusa nomeando o valor e a lista é só da matéria', async () => {
  const dados = await desk.init();
  assert.equal(dados?.courseId, 'curso-b1');
  await assert.rejects(desk.newSession({engine: 'pi'}), /new-session: recebido engine "pi"; esperado "opencode" ou null\./);
  const criada = await desk.newSession({engine: 'opencode'});
  assert.ok(criada?.session, 'motor visível segue criando conversa');
  const lista = await desk.conversations();
  const caminhos = lista.map((/** @type {any} */ item) => item.path);
  const loja = JSON.parse(estudoBib.get('tutor-sessoes.json') || '{}');
  const caminhoCriado = loja.sessions?.[0]?.path;
  assert.ok(caminhoCriado && caminhos.includes(caminhoCriado), `a sessão de partida está na lista: ${caminhos}`);
  assert.ok(caminhos.includes(criada.session), 'a conversa nova da matéria está na lista');
});

test('BIB-P1-7/P2-11: na Livre, a lista é o índice livre com a prévia da loja do tutor', async () => {
  await desk.switchCourse('mesa-free');
  const listaLivre = await desk.conversations();
  assert.equal(listaLivre.length, 1, `só a conversa livre aloca aqui: ${JSON.stringify(listaLivre)}`);
  assert.equal(listaLivre[0].title, 'Sessão livre');
  /* A primeira fala da conversa livre mora no descritor da loja do
     tutor (o `previewFile` fiel lê o arquivo da sessão): semeia direto
     na loja fake e relista. */
  const loja = JSON.parse(estudoBib.get('tutor-sessoes.json') || '{}');
  for (const descricao of loja.sessions || []) {
    if (descricao.path === listaLivre[0].path) descricao.preview = 'Como somo frações?';
  }
  estudoBib.set('tutor-sessoes.json', JSON.stringify(loja));
  const comPrevia = await desk.conversations();
  assert.equal(comPrevia[0].preview, 'Como somo frações?', 'a prévia não é mais a string vazia fixa');
  assert.equal(comPrevia[0].id, comPrevia[0].path, 'id no formato do conversationList fiel');
});

test('BIB-P1-3: soltar PDF na mesa Livre importa, foca no painel pedido e devolve os dados; painel inválido recusa', async () => {
  await assert.rejects(
    desk.openDroppedPDF({name: 'Aula Solta.pdf', caminhoTauri: '/origem/Aula Solta.pdf'}, 7),
    /Leitor inválido\./,
  );
  await assert.rejects(
    desk.openDroppedPDF({name: 'Aula Solta.pdf', caminhoTauri: '/origem/Aula Solta.pdf'}, 1.5),
    /Leitor inválido\./,
  );
  const solto = await desk.openDroppedPDF({name: 'Aula Solta.pdf', caminhoTauri: '/origem/Aula Solta.pdf'}, 1);
  assert.match(solto.path, /[\\/]free[\\/][^\\/]+[\\/]materials[\\/]Aula Solta\.pdf$/, 'a cópia gerenciada, não o original');
  assert.equal(solto.name, 'Aula Solta.pdf');
  assert.ok(solto.data, 'o ramo Livre devolve o initialData, como o host fiel');
  assert.equal(solto.data.workspace.materials.length, 1, 'o solto entrou nos materiais da sessão');
  assert.equal(solto.data.workspace.materials[0].path, solto.path);
  assert.equal(solto.data.state.pdfs[1].path, solto.path, 'o painel pedido foca a cópia importada');
  assert.ok(comandosBib.some(([c]) => c === 'casca_free_material_gravar'), 'a cópia foi gravada pelo comando Rust');
  assert.ok(!comandosBib.some(([c, a]) => c === 'casca_chat_pdf_conceder'), 'soltar no leitor não concede no chat');
});

test('BIB-P2-8/P1-7: conversa livre não abre na matéria (e a lista da matéria a exclui); a da matéria abre', async () => {
  await desk.switchCourse('curso-b1');
  const listaLivre = JSON.parse(estudoBib.get('tutor-sessoes.json') || '{}');
  const caminhoLivre = (listaLivre.sessions || []).find((/** @type {any} */ s) => s.preview === 'Como somo frações?')?.path;
  assert.ok(caminhoLivre, 'a conversa livre alocada está na loja do tutor');
  await assert.rejects(desk.openSession(caminhoLivre), /Conversa não encontrada\./);
  const sessaoMateria = (listaLivre.sessions || []).find((/** @type {any} */ s) => s.path !== caminhoLivre);
  assert.ok(sessaoMateria?.path, 'sessão da matéria presente na loja');
  const aberta = await desk.openSession(sessaoMateria.path);
  assert.equal(aberta?.session, sessaoMateria.path, 'a sessão da matéria abre normalmente');
  const listaMateria = await desk.conversations();
  assert.ok(!listaMateria.some((/** @type {any} */ item) => item.path === caminhoLivre),
    'a conversa alocada pela Livre não vaza para o seletor da matéria');
});
