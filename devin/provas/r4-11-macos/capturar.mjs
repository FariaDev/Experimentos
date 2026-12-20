import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {existsSync, mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {once} from 'node:events';

import {criarBaseIsolada, ambienteIsolado, argumentosElectronIsolados,
  conferirSementeSintetica, exigirMateriaSintetica, lancarAppIsolado} from '../../../summa-nativo/tauri/scripts/isolamento-captura.mjs';
import {CURSO_ID, UUID_SESSAO_SINTETICA, INSTANTE_CONGELADO_MS,
  montarEstadoTravado} from '../../../summa-nativo/tauri/scripts/semente-estado-travado.mjs';
import {gerarPdfSintetico} from '../../../summa-nativo/tauri/scripts/gerar-pdf-sintetico.mjs';
import {aguardar, execFileP, gestos, infoJanela, janelaPng,
  moverPonteiroFora} from '../../../summa-nativo/tauri/scripts/par-estrutural.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const [lado, tema, cenario = 'leitores'] = process.argv.slice(2);
assert(['fiel', 'porte'].includes(lado) && ['claro', 'escuro'].includes(tema));
assert(['leitores', 'variavel', 'historico'].includes(cenario));
const fiel = lado === 'fiel';
const historico = cenario === 'historico';
const bin = fiel ? process.env.SUMMA153_BIN : process.env.SUMMA_PORTE_BIN;
assert(bin && existsSync(bin), 'Defina SUMMA153_BIN e SUMMA_PORTE_BIN.');
const out = path.resolve(process.env.R4_OUT || here);
mkdirSync(out, {recursive: true});
const marcador = 'Curso Sintético Orion';
const fake = path.resolve(here, '../../../summa-nativo/tauri/testes-fakes/fake-opencode.mjs');
const iso = criarBaseIsolada(`r4-11-${lado}-${tema}-${cenario}`);
const raiz = iso.runtimeDir;
const stateFile = fiel ? 'desk.json' : 'estado.json';
const ler = nome => JSON.parse(readFileSync(path.join(raiz, nome), 'utf8'));
const gravar = (nome, valor) => writeFileSync(path.join(raiz, nome), JSON.stringify(valor));
const bounds = {x: 40, y: 50, width: 1100, height: 700};

montarEstadoTravado('caderno-vazio', {
  lado, tema, raiz, bounds, nomeCurso: marcador, pastaCurso: CURSO_ID,
  opencodePath: historico ? fake : '',
  ...(historico ? {
    historico: {
      pergunta: 'Pergunta Orion da conversa principal',
      resposta: 'Resposta Orion da conversa principal',
      anterior: {pergunta: 'Pergunta Orion anterior', resposta: 'Resposta Orion anterior', preview: 'Conversa Orion anterior'},
    },
    lateral: {pergunta: 'Pergunta Orion lateral', resposta: 'Resposta Orion lateral'},
    extrasDesk: {referenceVisible: true}, extrasEstado: {referenceVisible: true},
  } : {}),
});

if (!historico) {
  const config = ler('config.json');
  const pasta = config.courses[0].path;
  const pdf = gerarPdfSintetico();
  const variavel = cenario === 'variavel';
  const apoio = variavel
    ? Buffer.from(pdf.toString('latin1').replace('[0 0 612 792]', '[0 0 460 760]'), 'latin1')
    : pdf;
  const arquivos = [path.join(pasta, 'Enunciado Orion.pdf'), path.join(pasta, 'Formulario Orion.pdf')];
  writeFileSync(arquivos[0], pdf);
  writeFileSync(arquivos[1], apoio);
  config.desk = {panels: {[CURSO_ID]: [{label: 'Enunciado'}, {label: 'Formulário & apoio', toggle: 'Formulário'}]}};
  gravar('config.json', config);
  const estado = ler(stateFile);
  Object.assign(estado, {courseId: CURSO_ID, referenceVisible: true, pdfSplit: 0.5, chatWidth: 390,
    pdfs: arquivos.map(path => ({path, page: 1, zoom: 1, rotation: 0, scrollX: 0, scrollY: 0}))});
  const curso = estado.courseStates?.[CURSO_ID];
  if (curso) Object.assign(curso, {pdfs: estado.pdfs, state: {...curso.state, pdfs: estado.pdfs, referenceVisible: true}});
  gravar(stateFile, estado);
}

if (historico) {
  const require = createRequire(import.meta.url);
  const {createActivityStore} = require(path.resolve(process.env.SUMMA153_REF_DESK, 'activity-store.cjs'));
  const conversa = `conversations/opencode-${UUID_SESSAO_SINTETICA}.json`;
  const transcript = ler(conversa);
  transcript.messages[1].content.push({type: 'toolCall', id: 'orion-atividade',
    name: 'mesa_criar_atividade', arguments: {titulo: 'Atividade Orion legada'}});
  gravar(conversa, transcript);
  const criado = await createActivityStore({runtime: raiz}).publish({
    conversationId: path.join(raiz, conversa),
    generation: 1, toolCallId: 'orion-atividade', callRef: 'orion-ref',
    spec: {title: 'Atividade Orion legada', objective: 'Revisar Orion',
      alternativeMarkdown: 'Use apenas dados sintéticos.', html: '<p>Atividade sintética Orion</p>', css: '', js: ''},
    createdAt: INSTANTE_CONGELADO_MS + 2500, heights: [[320, 400], [720, 380]],
  });
  console.log('Atividade legada:', criado.id);
}

conferirSementeSintetica(raiz, marcador);
const env = ambienteIsolado(iso, {
  LEARNING_DESK_RUNTIME: raiz, LEARNING_DESK_DIR: raiz, SUMMA_NATIVO_CASCA_DIR: raiz,
  SUMMA_NATIVO_CASCA: '1', SUMMA_NATIVO_TEMA: tema,
  SUMMA_DESK_SUPPRESS_FIRST_RUN: '1', LANG: 'pt_BR.UTF-8', LC_ALL: 'pt_BR.UTF-8',
  SUMMA_NATIVO_RELOGIO_PROVA: String(INSTANTE_CONGELADO_MS),
  ...(historico ? {SUMMA_NATIVO_TUTOR_FAKE: '1', SUMMA_NATIVO_FAKE_OPENCODE: fake,
    LEARNING_DESK_OPENCODE: fake, LEARNING_DESK_OPENCODE_BASE: 'http://127.0.0.1:9',
    FAKE_OPENCODE_SEED: path.join(raiz, 'fake-seed.json')} : {}),
}, {ambienteBase: {PATH: process.env.PATH, USER: process.env.USER}});
const args = ['-AppleLanguages', '(pt-BR)', '-AppleShowScrollBars', 'WhenScrolling'];
if (fiel) args.unshift(...argumentosElectronIsolados(iso), '--force-renderer-accessibility', '--lang=pt-BR');
const app = lancarAppIsolado(iso, bin, args, {env, stdio: ['ignore', 'ignore', 'pipe']});
let log = '';
app.stderr.on('data', chunk => { log = (log + chunk).slice(-12000); });
console.log(`Isolamento confirmado; PID ${app.pid}`);

async function arvore() {
  const {stdout} = await execFileP('swift', [path.join(here, 'ax.swift'), String(app.pid)], {maxBuffer: 2 ** 20});
  return stdout;
}

async function clicar(rotulo, minX = 0) {
  const linha = (await arvore()).split('\n').find(l => {
    const [caixa, , titulo, descricao, valor] = l.split('\t');
    const [x, , w, h] = caixa.split(',').map(Number);
    return x >= minX && w > 0 && h > 0 && [titulo, descricao, valor].some(t => rotulo.test(t || ''));
  });
  assert(linha, `Controle AX não encontrado: ${rotulo}`);
  const [x, y, w, h] = linha.split('\t')[0].split(',').map(Number);
  const janela = await infoJanela(app.pid);
  await gestos(app.pid, 'click', String((x + w / 2 - janela.x) / janela.largura),
    String((y + h / 2 - janela.y) / janela.altura), 'wait', '900');
}

async function esperar(fn) {
  for (let i = 0; i < 20; i++) {
    if (app.exitCode !== null || app.signalCode !== null) throw new Error(`app encerrou: ${app.exitCode ?? app.signalCode}\n${log}`);
    const valor = await fn().catch(() => null);
    if (valor) return valor;
    await aguardar(500);
  }
  throw new Error(`janela ou marcador AX não encontrado\n${log}`);
}

async function foto(nome, validar) {
  await moverPonteiroFora(app.pid);
  const ax = await arvore();
  exigirMateriaSintetica(ax, marcador);
  const prefixo = path.join(out, `${nome}-${tema}-${lado}`);
  if (process.env.R4_AX_OUT) writeFileSync(path.join(process.env.R4_AX_OUT, path.basename(prefixo) + '.txt'), ax);
  validar(ax);
  await janelaPng(app.pid, prefixo + '.png', nome, {largura: 1100, altura: 700});
}

try {
  await esperar(() => infoJanela(app.pid));
  await gestos(app.pid, 'activate', 'wait', '1000');
  await esperar(async () => (await arvore()).includes(marcador));
  if (historico) {
    await esperar(async () => (await arvore()).includes('Resposta Orion da conversa principal'));
    await foto('historico-principal', ax => {
      assert.match(ax, /Resposta Orion da conversa principal/);
      assert.match(ax, /Atividade: Atividade Orion legada/);
    });
    const janela = await infoJanela(app.pid);
    await clicar(/^Abrir$/, janela.x + janela.largura - 390);
    const desfecho = /Atividade sintética Orion|A atividade demorou demais para carregar/;
    await esperar(async () => desfecho.test(await arvore()));
    await foto('historico-atividade', ax => {
      const resultado = ax.match(desfecho);
      assert(resultado, 'Sem desfecho da atividade legada');
      console.log('Atividade aberta:', resultado[0]);
    });
    await clicar(/^Chat lateral$/);
    await foto('historico-lateral', ax => assert.match(ax, /Resposta Orion lateral/));
    await clicar(/^Fechar o chat lateral$/);
    await clicar(/^Sessão:.*Abrir a lista de sessões/);
    await foto('historico-lista', ax => assert.match(ax, /Conversa Orion anterior/));
    await clicar(/^Conversa Orion anterior/);
    await esperar(async () => (await arvore()).includes('Resposta Orion anterior'));
    await foto('historico-anterior', ax => assert.match(ax, /Resposta Orion anterior/));
  } else {
    if ((await arvore()).includes('Mostrar Formulário & apoio')) await clicar(/^Mostrar Formulário & apoio$/);
    await esperar(async () => (await arvore()).split('Capitulo Um Fundamentos').length >= 3);
    await foto(cenario, ax => {
      assert.match(ax, /Documento de Enunciado[^\n]*Enunciado Orion/);
      assert.match(ax, /Documento de Formulário[^\n]*Formulario Orion/);
      assert.equal(ax.split('Capitulo Um Fundamentos').length - 1, 2);
      console.log(ax.split('\n').filter(l => /Capitulo Um Fundamentos|Documento de/.test(l)).join('\n'));
    });
  }
} finally {
  if (process.env.R4_DEBUG === '1') console.error(log.slice(-5000));
  const encerrado = once(app, 'exit');
  if (app.kill()) await encerrado;
}
