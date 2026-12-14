// @ts-check
/* Ponta a ponta da migração para a pasta própria com o binário de
   verdade: semente sintética da 1.5.3 sob HOME temporário (sem
   SUMMA_NATIVO_CASCA_DIR), 1ª abertura copia para `Summa Nativo`,
   os shims reais do porte leem revisão/notas/livros da cópia, a
   origem fica igual por MD5 e a 2ª abertura não recopia. No CI roda
   depois do build nos 3 sistemas (E2E_MIGRACAO_EXIGIR=1);
   local sem binário construído, pula declarando o motivo. */
import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

import {ajudantes, nucleos} from '../casca-real/nucleos-casca.mjs';
import {criarMetodosEstudo} from '../casca-real/estudo-shim.mjs';
import {criarMetodosLivros} from '../casca-real/livros-shim.mjs';
import {caminhosDeDadosReais} from '../scripts/encerrar-captura.mjs';
import {ambienteIsolado, criarBaseIsolada, lancarAppIsolado} from '../scripts/isolamento-captura.mjs';

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const RAIZ_TAURI = path.join(AQUI, '..');
const ID_LIVRO = 'a'.repeat(64);
const EXE = process.platform === 'win32' ? '.exe' : '';

/** Binário construído pelo build de release/debug nos caminhos usuais. */
function acharBinario() {
  if (process.env.SUMMA_NATIVO_BINARIO_E2E) return process.env.SUMMA_NATIVO_BINARIO_E2E;
  const nome = `summa-nativo-tauri${EXE}`;
  const candidatos = [
    path.join(RAIZ_TAURI, 'src-tauri/target/release', nome),
    path.join(RAIZ_TAURI, 'src-tauri/target/release/bundle/macos/Summa Nativo Tauri.app/Contents/MacOS', nome),
    path.join(RAIZ_TAURI, 'src-tauri/target/debug', nome),
    path.join(RAIZ_TAURI, 'src-tauri/target/debug/bundle/macos/Summa Nativo Tauri.app/Contents/MacOS', nome),
  ];
  const extra = process.env.CARGO_TARGET_DIR;
  if (extra) {
    candidatos.push(path.join(extra, 'release', nome), path.join(extra, 'debug', nome));
  }
  return candidatos.find((c) => fs.existsSync(c)) ?? null;
}

/** @param {string} caminho @returns {string} */
function md5Arquivo(caminho) {
  return crypto.createHash('md5').update(fs.readFileSync(caminho)).digest('hex');
}

/**
 * Inventário MD5 de toda a árvore (links pelo alvo, sem seguir).
 * @param {string} raiz @returns {Record<string, string>}
 */
function inventarioMd5(raiz) {
  /** @type {Record<string, string>} */
  const mapa = {};
  /** @param {string} dir */
  const andar = (dir) => {
    for (const nome of fs.readdirSync(dir)) {
      const caminho = path.join(dir, nome);
      const rel = path.relative(raiz, caminho);
      const st = fs.lstatSync(caminho);
      if (st.isSymbolicLink()) mapa[rel] = `link:${fs.readlinkSync(caminho)}`;
      else if (st.isDirectory()) andar(caminho);
      else if (st.isFile()) mapa[rel] = md5Arquivo(caminho);
    }
  };
  andar(raiz);
  return mapa;
}

/**
 * Semeia a 1.5.3 sintética sob a casa falsa; devolve os caminhos.
 * @param {string} casaFalsa
 */
function semear153(casaFalsa) {
  const mesa = caminhosDeDadosReais({casaReal: casaFalsa, plataforma: process.platform})
    .find((p) => p.endsWith(`Mesa de Estudos`));
  assert.ok(mesa, 'pasta Mesa de Estudos da casa falsa localizada');
  const runtime = path.join(mesa, 'runtime');
  /** @param {string} rel @param {unknown} conteudo */
  const gravar = (rel, conteudo) => {
    const alvo = path.join(runtime, rel);
    fs.mkdirSync(path.dirname(alvo), {recursive: true});
    fs.writeFileSync(alvo, typeof conteudo === 'string' ? conteudo : JSON.stringify(conteudo));
  };
  fs.mkdirSync(mesa, {recursive: true});
  fs.writeFileSync(path.join(mesa, 'config.json'), JSON.stringify({
    vaultPath: '',
    runtimePath: '',
    courses: [{id: 'calc-sintetico', name: 'Calculo Sintetico',
      path: path.join(runtime, 'learning/Courses/calc-sintetico')}],
  }));
  gravar('desk.json', {theme: 'dark', uiLanguage: 'pt-BR', courseId: 'calc-sintetico',
    bounds: {x: 80, y: 60, width: 1100, height: 700}});
  gravar('pdf-notes.json', {'calc-sintetico': [{
    id: 'nota-1', quote: 'Seja f continua.', note: 'Limite sintetico', kind: 'note',
    createdAt: 1734134400000, updatedAt: 1734134400000,
    ref: {name: 'aula1.pdf', page: 3, path: '', rel: 'aula1.pdf'}}]});
  gravar('review.json', {'calc-sintetico': [{
    question: 'Derivada de x^2', attempt: '2x', difficulty: 'medium',
    ref: {name: 'aula1.pdf', page: 3, path: ''}}]});
  gravar(`livros/${ID_LIVRO}/livro.pdf`, '%PDF-1.4\n%livro sintetico E2E\n');
  const blocos = [];
  for (let pagina = 1; pagina <= 12; pagina++) {
    blocos.push({pagina, passo: 1, tipo: 'texto', texto: `Paragrafo ${pagina}`, caixa: [56, 652, 480, 64]});
    blocos.push({pagina, passo: 2, tipo: 'texto', texto: `Segundo passo ${pagina}`, caixa: [56, 560, 480, 40]});
    if (pagina === 8) blocos.push({pagina, passo: 3, tipo: 'texto', texto: 'Terceiro passo da pagina 8', caixa: [56, 480, 480, 40]});
  }
  gravar(`livros/${ID_LIVRO}/indice.json`, {
    versao: ajudantes.VERSAO_INDICE, titulo: 'Livro Sintetico E2E', paginas: 12,
    capitulos: 1, origemSumario: 'titulos', operacoes: [], semTexto: [], paginasRespostas: [],
    secoes: [{titulo: 'Capitulo 1', pagina: 1, nivel: 1}],
    blocos,
  });
  gravar(`livros/${ID_LIVRO}/leitura.json`, {pagina: 8, leuAte: {pagina: 8, passo: 3},
    inverter: false, largura: false, zoom: 1, texto: false, ativa: true});
  gravar(`livros/${ID_LIVRO}/marcas.json`, {paginas: [{pagina: 5}],
    trechos: [{id: '11111111-1111-4111-8111-111111111111', pagina: 5, passo: 1,
      texto: 'Trecho sintetico', nota: 'Rever antes da prova'}]});
  gravar('free/livre-sintetico/workspace.json',
    {version: 1, id: 'livre-sintetico', title: 'Sessao livre sintetica'});
  gravar('learning/Courses/calc-sintetico/nota.md', '# Nota sintetica\n');
  gravar('learning/Courses/calc-sintetico/Cargo.lock', '# lock do aluno\n');
  gravar('opencode/9.9/bin/opencode', 'nao copiar\n');
  gravar('update.lock', 'trava do app\n');
  fs.mkdirSync(path.join(runtime, 'electron/perfil'), {recursive: true});
  fs.writeFileSync(path.join(runtime, 'electron/perfil/x.log'), 'nao copiar\n');
  // Link de matéria para fora do runtime (best-effort no Windows).
  const fontes = path.join(casaFalsa, 'fontes-externas');
  fs.mkdirSync(fontes, {recursive: true});
  try {
    fs.symlinkSync(fontes, path.join(runtime, 'learning/Courses/calc-sintetico/Sources'),
      process.platform === 'win32' ? 'junction' : 'dir');
  } catch { /* sem permissão de link nesta máquina: o resto da prova vale */ }
  const destino = caminhosDeDadosReais({casaReal: casaFalsa, plataforma: process.platform})
    .find((p) => p.endsWith('Summa Nativo'));
  assert.ok(destino, 'pasta Summa Nativo da casa falsa localizada');
  return {mesa, runtime, destino};
}

/**
 * Invoke em disco real sobre a cópia migrada (mesmo contrato do Rust).
 * @param {string} dir
 */
function criarInvokeDisco(dir) {
  return async (/** @type {string} */ comando, /** @type {any} */ args = {}) => {
    if (comando === 'casca_estudo_ler') {
      try { return await fs.promises.readFile(path.join(dir, 'estudo', args.nome), 'utf8'); }
      catch { return null; }
    }
    if (comando === 'casca_estudo_gravar') {
      const alvo = path.join(dir, 'estudo', args.nome);
      await fs.promises.mkdir(path.dirname(alvo), {recursive: true});
      await fs.promises.writeFile(alvo, args.conteudo, 'utf8');
      return null;
    }
    if (comando === 'casca_livros_listar') {
      const raiz = path.join(dir, 'livros');
      const itens = await fs.promises.readdir(raiz, {withFileTypes: true}).catch(() => []);
      return itens.filter((e) => e.isDirectory()).map((e) => e.name).sort();
    }
    if (comando === 'casca_livro_ler') {
      try {
        const bytes = await fs.promises.readFile(path.join(dir, 'livros', args.id, args.nome));
        return bytes.toString('base64');
      } catch { return null; }
    }
    if (comando === 'casca_livro_gravar') {
      const alvo = path.join(dir, 'livros', args.id, args.nome);
      await fs.promises.mkdir(path.dirname(alvo), {recursive: true});
      await fs.promises.writeFile(alvo, Buffer.from(args.base64, 'base64'));
      return null;
    }
    throw new Error(`comando inesperado no invoke de disco do E2E: ${comando}`);
  };
}

/**
 * @param {() => boolean} condicao @param {number} timeoutMs
 */
async function esperar(condicao, timeoutMs) {
  const fim = Date.now() + timeoutMs;
  while (Date.now() < fim) {
    if (condicao()) return true;
    await new Promise((r) => setTimeout(r, 250));
  }
  return condicao();
}

/**
 * Abre o binário isolado sem SUMMA_NATIVO_CASCA_DIR, espera a cópia e fecha.
 * @param {ReturnType<typeof criarBaseIsolada>} iso @param {string} binario
 * @param {string} destino
 */
async function abrirEEsperarCopia(iso, binario, destino) {
  const log = fs.openSync(path.join(iso.base, 'filho.log'), 'w');
  const filho = lancarAppIsolado(iso, binario, [], {
    exigirCascaDir: false,
    env: ambienteIsolado(iso, {}, {semCascaDir: true}),
    stdio: ['ignore', log, log],
  });
  filho.on('error', () => {});
  let saidaCodigo = 'vivo';
  filho.once('exit', (c, s) => { saidaCodigo = `code=${c} signal=${s}`; });
  const copiou = await esperar(() => fs.existsSync(path.join(destino, 'estado.json')), 60_000);
  if (!copiou) {
    const saida = fs.readFileSync(path.join(iso.base, 'filho.log'), 'utf8');
    const linhas = saida.split('\n').filter((l) => /migr|Summa Nativo:|panic|erro|Exception|reason:|Thread|Crashed/i.test(l)).slice(0, 12);
    const irmaos = fs.existsSync(path.dirname(destino)) ? fs.readdirSync(path.dirname(destino)) : [];
    assert.fail(`cópia não aconteceu em 60s (filho ${saidaCodigo}; irmãos: ${irmaos.join(', ')}); log:\n${linhas.join('\n') || saida.slice(-1500)}`);
  }
  filho.kill('SIGTERM');
  await new Promise((r) => {
    const t = setTimeout(() => { filho.kill('SIGKILL'); r(undefined); }, 5_000);
    filho.once('exit', () => { clearTimeout(t); r(undefined); });
  });
  return copiou;
}

test('E2E: binário copia a 1.5.3 sintética para Summa Nativo e os shims leem da cópia', async (t) => {
  const binario = acharBinario();
  if (!binario) {
    if (process.env.E2E_MIGRACAO_EXIGIR === '1') {
      assert.fail('binário do porte não encontrado nos caminhos usuais (build antes?)');
    }
    t.skip('binário do porte não construído localmente; o CI roda depois do build');
    return;
  }
  const iso = criarBaseIsolada('migracao-pasta-e2e');
  t.after(() => fs.rmSync(iso.base, {recursive: true, force: true}));
  const {mesa, destino} = semear153(iso.homeIso);
  const md5Antes = inventarioMd5(mesa);

  assert.equal(await abrirEEsperarCopia(iso, binario, destino), true,
    'primeira abertura copiou para Summa Nativo');
  assert.deepEqual(inventarioMd5(mesa), md5Antes, 'origem 1.5.3 intacta por MD5');
  assert.equal(fs.existsSync(path.join(destino, 'electron')), false, 'electron/ não copiado');
  assert.equal(fs.existsSync(path.join(destino, 'opencode')), false, 'opencode/ não copiado');
  assert.equal(fs.existsSync(path.join(destino, 'update.lock')), false, 'trava do app não copiada');
  assert.equal(
    fs.existsSync(path.join(destino, 'learning/Courses/calc-sintetico/Cargo.lock')), true,
    '.lock do aluno copiado');

  const invoke = criarInvokeDisco(destino);
  const estudo = criarMetodosEstudo({
    invoke, nucleos,
    cursoAtual: () => ({id: 'calc-sintetico', name: 'Calculo Sintetico'}),
    sessaoAtual: () => ({}),
    agora: () => Date.parse('2026-12-14T12:00:00Z'),
    sementeDeProva: () => false,
  });
  const notas = await estudo.metodos.studyNotesRead();
  assert.equal(notas.items[0].note, 'Limite sintetico');
  const revisao = await estudo.lerItensReview('calc-sintetico');
  assert.equal(revisao[0].question, 'Derivada de x^2');
  const livros = criarMetodosLivros({invoke, nucleos, ajudantes, sementeDeProva: () => false});
  const {livros: lista} = await livros.metodos.livrosListar();
  assert.equal(lista[0].titulo, 'Livro Sintetico E2E');
  const aberto = await livros.metodos.livrosAbrir(ID_LIVRO);
  assert.deepEqual(aberto.leitura.leuAte, {pagina: 8, passo: 3});

  // Segunda abertura não recopia nem sobrescreve o que o porte gravou.
  fs.writeFileSync(path.join(destino, 'estudo/review.json'), '{"marcado":"pelo porte"}');
  await abrirEEsperarCopia(iso, binario, destino);
  assert.equal(fs.readFileSync(path.join(destino, 'estudo/review.json'), 'utf8'),
    '{"marcado":"pelo porte"}');
  assert.deepEqual(inventarioMd5(mesa), md5Antes, 'origem segue intacta após a segunda abertura');
});
