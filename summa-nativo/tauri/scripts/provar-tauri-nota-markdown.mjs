// @ts-check
/* Prova de janela da nota Markdown do Caderno (TASK-253) no binário real do
   porte, por tauri-driver (Linux/WebKitGTK ou Windows/WebView2; o macOS não
   tem servidor WebDriver). Runtime, HOME e TMPDIR isolados
   (isolamento-captura.mjs) e só a semente sintética de prova
   (SUMMA_NATIVO_TUTOR_FAKE=1).
   Fluxo, como na 1.5.3: aba Caderno → Notas → nota "Aula 1" → o texto aparece
   na leitura com "Editar" → Editar abre o editor com o texto, "Salvar" e a
   ajuda de atalhos → Salvar grava no arquivo e volta à leitura.
   Fotografa leitura e edição (ou a falha) no tema pedido.
   Uso: node scripts/provar-tauri-nota-markdown.mjs --binario <app> --tema claro|escuro --saida <pasta>
   Linux: xvfb-run -a node scripts/provar-tauri-nota-markdown.mjs ... */

import {spawn} from 'node:child_process';
import {createHash} from 'node:crypto';
import {existsSync, mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

import {ErroNomeadoCaptura, dimensoesPng} from './captura-cdp.mjs';
import {localizarTauriDriver} from './capturar-tauri-webdriver.mjs';
import {lancarAppIsolado, ambienteIsolado, conferirSementeSintetica, criarBaseIsolada} from './isolamento-captura.mjs';
import {DESCRITOR_TUTOR, SESSAO_TUTOR} from '../casca-real/tutor-fake.mjs';

const MARCADOR_SINTETICO = 'Curso Sintético Notas';
const TITULO_DA_SEMENTE = 'Aula 1 — nota da matéria';
const TEXTO_DA_SEMENTE = 'Funções contínuas, limites e o teorema do valor intermediário.';
const LINHA_NOVA = 'Linha nova gravada pela prova de janela.';
const TITULO_NOVO = 'Nota nova: síntese';
const NOME_NOVO = 'Nota nova- síntese.md';
const CONTEUDO_NOVO = '# Nova nota sintética\n\nResumo para a prova de janela.\n';
const CARTAO = 'card-11111111-2222-4333-8444-555555555555';

/** @param {string[]} argv @returns {{binario: string, tema: string, saida: string, porta: number}} */
export function analisarArgumentosNota(argv) {
  const valor = (/** @type {string} */ nome) => {
    const i = argv.indexOf(nome);
    return i >= 0 ? argv[i + 1] : undefined;
  };
  const binario = valor('--binario');
  const tema = valor('--tema') || 'claro';
  const saida = valor('--saida');
  if (!binario || !saida || !['claro', 'escuro'].includes(tema)) {
    throw new ErroNomeadoCaptura('ERRO_USO',
      `recebido ${JSON.stringify(argv)}; esperado --binario <app> --tema claro|escuro --saida <pasta> [--porta 4444]`);
  }
  return {binario: path.resolve(binario), tema, saida: path.resolve(saida), porta: Number(valor('--porta') || 4444)};
}

/** Semeia o runtime isolado com a matéria sintética e o tema. @param {string} dir @param {string} tema */
function semearRuntime(dir, tema) {
  const pastaCurso = path.join(dir, 'curso-notas');
  const pastaNotas = path.join(pastaCurso, 'Notas');
  mkdirSync(pastaNotas, {recursive: true});
  const nota = path.join(pastaNotas, `${TITULO_DA_SEMENTE}.md`);
  writeFileSync(nota, `# ${TITULO_DA_SEMENTE}\n\n${TEXTO_DA_SEMENTE}\n`);
  writeFileSync(path.join(dir, 'config.json'), `${JSON.stringify({
    vaultPath: '', runtimePath: dir, piPath: '', claudePath: '', xournalPath: '', opencodePath: '',
    courses: [{id: 'curso-notas', name: MARCADOR_SINTETICO, path: pastaCurso, color: '#graphite'}], hiddenCourses: [],
  })}\n`);
  writeFileSync(path.join(dir, 'estado.json'), `${JSON.stringify({
    theme: tema === 'escuro' ? 'dark' : 'light', chatWidth: 390, pdfSplit: 0.5, releaseNotesSeen: '1.5.3',
  })}\n`);
  conferirSementeSintetica(dir, MARCADOR_SINTETICO);
  const estudo = path.join(dir, 'estudo');
  mkdirSync(estudo, {recursive: true});
  const sessao = {id: SESSAO_TUTOR, path: DESCRITOR_TUTOR, label: 'Conversa sintética de notas', engine: 'opencode', started: Date.now()};
  writeFileSync(path.join(estudo, 'tutor-sessoes.json'), JSON.stringify({
    counter: 1, current: sessao.id, sessions: [sessao], selecao: null, resumos: {},
  }));
  const cartao = {
    schemaVersion: 1, id: CARTAO, kind: 'note', session: sessao.path, createdAt: sessao.started,
    state: {$: 'NoteStatus.Pending'}, title: TITULO_NOVO, content: CONTEUDO_NOVO,
  };
  const chave = createHash('sha256').update(sessao.path).digest('hex').slice(0, 40);
  writeFileSync(path.join(estudo, 'cards.json'), JSON.stringify({
    sessions: {[chave]: {session: sessao.path, cards: [cartao]}},
  }));
  return nota;
}

/** Cliente WebDriver mínimo (fetch do Node 22). @param {number} porta */
function clienteWebDriver(porta) {
  /** @param {string} metodo @param {string} caminho @param {unknown} [corpo] */
  const chamar = async (metodo, caminho, corpo) => {
    const resposta = await fetch(`http://127.0.0.1:${porta}${caminho}`, {
      method: metodo, headers: {'Content-Type': 'application/json'},
      body: corpo === undefined ? undefined : JSON.stringify(corpo),
    });
    const texto = await resposta.text();
    if (!resposta.ok) throw new ErroNomeadoCaptura('ERRO_WEBDRIVER_HTTP', `${metodo} ${caminho} -> HTTP ${resposta.status}: ${texto.slice(0, 400)}`);
    return JSON.parse(texto)?.value;
  };
  return {chamar};
}

/** Espera `condicao()` ficar verdadeira (sondagem, sem sleep fixo).
    @param {() => Promise<unknown>} condicao @param {string} oQue @param {number} [ms] */
async function esperar(condicao, oQue, ms = 20000) {
  const limite = Date.now() + ms;
  for (;;) {
    const valor = await condicao().catch(() => null);
    if (valor) return valor;
    if (Date.now() > limite) throw new ErroNomeadoCaptura('ERRO_ESPERA', `${oQue} não aconteceu em ${ms / 1000} s`);
    await new Promise((resolve) => setTimeout(resolve, 300));
  }
}

/** @param {string[]} argv @returns {Promise<number>} */
async function principal(argv) {
  const args = analisarArgumentosNota(argv);
  const iso = criarBaseIsolada(`provar-tauri-nota-markdown-${args.tema}`);
  const notaDaMateria = semearRuntime(iso.runtimeDir, args.tema);
  mkdirSync(args.saida, {recursive: true});
  const filho = lancarAppIsolado(iso, localizarTauriDriver(null), ['--port', String(args.porta)], {
    env: ambienteIsolado(iso, {
      SUMMA_NATIVO_CASCA: '1', SUMMA_NATIVO_CASCA_DIR: iso.runtimeDir, SUMMA_NATIVO_TEMA: args.tema,
      SUMMA_NATIVO_TUTOR_FAKE: '1', LANG: 'pt_BR.UTF-8', LANGUAGE: 'pt_BR',
    }),
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  let saidaDriver = '';
  filho.stdout.on('data', (p) => { saidaDriver += String(p); });
  filho.stderr.on('data', (p) => { saidaDriver += String(p); });
  const {chamar} = clienteWebDriver(args.porta);
  /** @type {string|null} */
  let sessao = null;
  /** @param {string} corpo @param {unknown[]} [argumentos] */
  const js = (corpo, argumentos = []) => chamar('POST', `/session/${sessao}/execute/sync`, {script: corpo, args: argumentos});
  /** @param {string} nome */
  const fotografar = async (nome) => {
    const png = Buffer.from(String(await chamar('GET', `/session/${sessao}/screenshot`)), 'base64');
    if (!dimensoesPng(png)) throw new ErroNomeadoCaptura('ERRO_PNG_INVALIDO', `${nome}; esperado PNG do WebDriver`);
    const destino = path.join(args.saida, `${nome}-${args.tema}.png`);
    writeFileSync(destino, png);
    return destino;
  };
  const clicar = (/** @type {string} */ seletor) => js(`const el=document.querySelector(arguments[0]);if(!el)return false;el.click();return true;`, [seletor]);
  const texto = (/** @type {string} */ seletor) => js(`return document.querySelector(arguments[0])?.textContent||'';`, [seletor]);
  const relatorio = {tema: args.tema, ok: false, etapas: /** @type {string[]} */ ([]), capturas: /** @type {string[]} */ ([]), erro: ''};
  try {
    await esperar(() => chamar('GET', '/status'), 'tauri-driver servindo', 20000);
    sessao = (await chamar('POST', '/session', {capabilities: {alwaysMatch: {'tauri:options': {application: args.binario}}}}))?.sessionId;
    await chamar('POST', `/session/${sessao}/window/rect`, {width: 1191, height: 763, x: 0, y: 0}).catch(() => null);
    await esperar(async () => String(await chamar('GET', `/session/${sessao}/source`)).includes(MARCADOR_SINTETICO),
      `marcador sintético ${JSON.stringify(MARCADOR_SINTETICO)} na página (isolamento)`, 30000);
    await esperar(() => js(`const aba=[...document.querySelectorAll('header button, header [role=tab]')]
      .find((el) => el.textContent.trim().startsWith('Caderno'));if(!aba)return false;aba.click();return true;`), 'aba Caderno');
    await esperar(() => clicar('.notebook-segment button:nth-child(2)'), 'segmento Notas');
    await esperar(() => js(`return !!document.querySelector('#notebook-notes:not([hidden]) .notebook-notes-row');`), 'lista de notas montada', 8000).catch(() => null);
    relatorio.capturas.push(await fotografar('lista'));
    await esperar(() => js(`const linha=[...document.querySelectorAll('.notebook-notes-row')]
      .find((el) => el.textContent.includes(arguments[0]));if(!linha)return false;linha.click();return true;`, [TITULO_DA_SEMENTE]), 'nota da matéria na lista', 8000);
    relatorio.etapas.push('nota da matéria selecionada');
    try {
      await esperar(async () => (await texto('.notebook-note-markdown')).includes(TEXTO_DA_SEMENTE), 'texto da nota na leitura', 8000);
    } finally {
      relatorio.capturas.push(await fotografar('leitura'));
    }
    if ((await texto('.notebook-note-edit')) !== 'Editar') throw new ErroNomeadoCaptura('ERRO_EDITAR', `botão: ${JSON.stringify(await texto('.notebook-note-edit'))}; esperado "Editar"`);
    relatorio.etapas.push('leitura com o texto e "Editar"');
    await clicar('.notebook-note-edit');
    const editor = await esperar(() => js(`const f=document.querySelector('.notebook-note-editor');
      return f&&{valor:f.value,ajuda:f.getAttribute('aria-describedby'),dica:document.getElementById('notebook-note-edit-hint')?.textContent,salvar:document.querySelector('.notebook-note-done')?.textContent};`), 'editor aberto');
    if (!editor.valor.includes(TEXTO_DA_SEMENTE)) throw new ErroNomeadoCaptura('ERRO_EDITOR_VAZIO', `editor: ${JSON.stringify(editor.valor.slice(0, 120))}`);
    if (editor.salvar !== 'Salvar') throw new ErroNomeadoCaptura('ERRO_SALVAR', `botão: ${JSON.stringify(editor.salvar)}; esperado "Salvar"`);
    if (editor.ajuda !== 'notebook-note-edit-hint' || editor.dica !== 'Markdown e LaTeX. Ctrl+S ou Esc salva e volta à leitura.') {
      throw new ErroNomeadoCaptura('ERRO_AJUDA', `aria-describedby=${editor.ajuda} dica=${JSON.stringify(editor.dica)}`);
    }
    relatorio.etapas.push('editor com o texto, "Salvar" e a ajuda de atalhos');
    relatorio.capturas.push(await fotografar('edicao'));
    await js(`const f=document.querySelector('.notebook-note-editor');f.value+=arguments[0];f.dispatchEvent(new Event('input',{bubbles:true}));`, [`\n${LINHA_NOVA}\n`]);
    await clicar('.notebook-note-done');
    await esperar(async () => (await texto('.notebook-note-markdown')).includes(LINHA_NOVA), 'leitura com a linha salva');
    if (!readFileSync(notaDaMateria, 'utf8').includes(LINHA_NOVA)) throw new ErroNomeadoCaptura('ERRO_GRAVACAO', `linha nova ausente em ${notaDaMateria}`);
    relatorio.etapas.push(`Salvar gravou ${notaDaMateria} e voltou à leitura`);
    await js(`return window.desk.noteCardSave({id: arguments[0]});`, [CARTAO]);
    const notaNova = path.join(path.dirname(notaDaMateria), NOME_NOVO);
    if (readFileSync(notaNova, 'utf8') !== CONTEUDO_NOVO || existsSync(path.join(iso.runtimeDir, 'Notas'))) {
      throw new ErroNomeadoCaptura('ERRO_CRIACAO', `esperado conteúdo sintético em ${notaNova} e nenhuma pasta Notas no runtime`);
    }
    relatorio.etapas.push(`Guardar no cartão criou ${notaNova}; não criou Notas no runtime`);
    await clicar('.notebook-segment button:first-child');
    await clicar('.notebook-segment button:nth-child(2)');
    await esperar(() => js(`return [...document.querySelectorAll('.notebook-notes-row')]
      .some((el) => el.textContent.includes(arguments[0]));`, [path.parse(NOME_NOVO).name]), 'nota nova na lista');
    relatorio.capturas.push(await fotografar('nova-nota'));
    relatorio.ok = true;
  } catch (erro) {
    relatorio.erro = erro instanceof Error ? erro.message : String(erro);
    if (sessao) relatorio.erro += ` | toast: ${await texto('#toast, .toast').catch(() => '')}`;
  } finally {
    if (sessao) await chamar('DELETE', `/session/${sessao}`).catch(() => null);
    filho.kill('SIGTERM');
  }
  if (!relatorio.ok && !sessao) relatorio.erro += ` | driver: ${saidaDriver.trim().slice(-300)}`;
  console.log(JSON.stringify(relatorio, null, 1));
  return relatorio.ok ? 0 : 1;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    process.exitCode = await principal(process.argv.slice(2));
  } catch (erro) {
    console.error(erro instanceof Error ? erro.message : String(erro));
    process.exitCode = 1;
  }
}
