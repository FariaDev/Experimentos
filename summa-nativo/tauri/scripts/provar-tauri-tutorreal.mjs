// @ts-check
/* Porte Tauri para a tela inteira do tutor (tutor-real-tela-inteira):
   bundle .app próprio (SUMMA_TUTORREAL_APP ou cópia fresca do bundle
   de release, nunca /Applications), HOME/casca isolados, semente do
   virgem B.7 com bounds travados (1190×763, como a fiel) e SEM
   SUMMA_NATIVO_CASCA_PDF — nenhum material aberto, como a semente da
   fiel (`pdfs: []`); o rodapé `leitura-teste.pdf p. 1` da G3 era essa
   divergência de semente. Cenários: `lado`/`mesa` rodam um turno real
   e despejam na mesma execução (sondas combinadas do shim);
   `desligado` boota sem SUMMA_NATIVO_TUTOR_FAKE, com PATH sem opencode
   e despeja o estado desligado. A foto sai depois do despejo, com o
   turno liquidado. Uso:
   node scripts/provar-tauri-tutorreal.mjs <lado|mesa|desligado> <claro|escuro> */
import {execFile} from 'node:child_process';
import {cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {promisify} from 'node:util';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {montarEstadoTravado} from './semente-estado-travado.mjs';
import {gravarEstadoLado} from './estado-par-captura.mjs';
import {lancarAppIsolado, ambienteIsolado, conferirSementeSintetica, criarBaseIsolada} from './isolamento-captura.mjs';

const execFileP = promisify(execFile);
const cenario = process.argv[2];
const tema = process.argv[3] === 'escuro' ? 'escuro' : 'claro';
if (cenario !== 'lado' && cenario !== 'mesa' && cenario !== 'desligado') {
  throw new Error(`uso: provar-tauri-tutorreal.mjs <lado|mesa|desligado> <claro|escuro>; recebido ${cenario}`);
}
const RAIZ = path.dirname(fileURLToPath(import.meta.url));
const RAIZ_PORT = path.dirname(RAIZ);
const BASE = path.join(process.env.HOME || '', 'Library/Caches/summa-nativo/casca-tutorreal-prova');
const APP_NOVO = path.join(BASE, 'SummaTauriTutorReal.app');
const BUNDLE = path.join(
  process.env.HOME || '', 'Library/Caches/summa-nativo/target-tauri/release/bundle/macos',
  'Summa.app',
);
const APP_PRONTA = process.env.SUMMA_TUTORREAL_APP || '';
const BIN = path.join(APP_PRONTA || APP_NOVO, 'Contents/MacOS/summa-nativo-tauri');
const LADO_PROVA = {lado: 'ladoestrutura', mesa: 'mesaestrutura', desligado: 'estrutura'}[cenario];
const PATH_SEM_OPENCODE = '/usr/bin:/bin:/opt/homebrew/bin:/usr/local/bin';

/** @param {number} ms @returns {Promise<void>} */
const esperar = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** @param {number} pid @returns {Promise<string>} */
function geometriaJanela(pid) {
  return new Promise((resolve, reject) => {
    execFile('swift', [path.join(RAIZ, 'janela.swift'), String(pid)], (erro, saida) => {
      if (erro) return reject(erro);
      const texto = String(saida).trim();
      if (!texto) return reject(new Error(`janela.swift: nenhuma janela do pid ${pid}`));
      resolve(texto);
    });
  });
}

/** @param {number} pid @param {string} destino @returns {Promise<void>} */
async function fotografarJanela(pid, destino) {
  mkdirSync(path.dirname(destino), {recursive: true});
  const [wid] = (await geometriaJanela(pid)).split(/\s+/);
  await execFileP('screencapture', ['-x', '-o', '-l', wid, destino]);
  console.log(`foto-janela: ${destino}`);
}

if (!existsSync(BUNDLE)) throw new Error(`bundle ausente: ${BUNDLE} (build pela trava antes)`);
if (APP_PRONTA) {
  if (!existsSync(path.join(APP_PRONTA, 'Contents/MacOS/summa-nativo-tauri'))) {
    throw new Error(`SUMMA_TUTORREAL_APP sem o binário esperado: ${APP_PRONTA}`);
  }
} else {
  rmSync(APP_NOVO, {recursive: true, force: true});
  cpSync(BUNDLE, APP_NOVO, {recursive: true});
}
mkdirSync(BASE, {recursive: true});

const runtime = path.join(BASE, `casca-${cenario}-${tema}`);
const CAMINHO_ESTADO = path.join(BASE, `estado-${cenario}-${tema}.json`);
const iso = criarBaseIsolada('provar-tauri-tutorreal');
let estadoMontado = null;
rmSync(runtime, {recursive: true, force: true});
const instanteMs = Number(process.env.SUMMA_INSTANTE_ESTADO_MS) || 1797346800000;
estadoMontado = montarEstadoTravado('mesa-limpa', {
  lado: 'porte', raiz: runtime, tema, instanteMs,
  cursoId: 'curso-b1', nomeCurso: 'Estudo (B.1)', pastaCurso: 'curso-b1',
  bounds: {x: 40, y: 50, width: 1190, height: 763},
  rotuloSessao: '15/12, 12:00',
  extrasEstado: {
    study: {title: cenario === 'desligado' ? '' : 'Lista de teste — limites', xopp: ''}, passivityNotice: true,
  },
});
console.log(`estado travado tutorreal: hash=${estadoMontado.hash}`);

/* A cópia do virgem traz desk.log e kept de provas antigas — sem
   limpar, a espera do marco "fim" casa com o log velho e fotografa
   antes do turno (medido na primeira corrida desta fatia). */
writeFileSync(path.join(runtime, 'desk.log'), '');
rmSync(path.join(runtime, 'ggb-kept', 'sonda-estrutura.kept.json'), {force: true});

const desligado = cenario === 'desligado';
const homeIso = path.join(BASE, `home-${cenario}-${tema}`);
const ambiente = ambienteIsolado(iso, {
  SUMMA_NATIVO_CASCA: '1',
  SUMMA_NATIVO_CASCA_DIR: runtime,
  SUMMA_NATIVO_TEMA: tema,
  SUMMA_NATIVO_LADO_PROVA: LADO_PROVA,
  LANG: 'pt_BR.UTF-8',
  LC_ALL: 'pt_BR.UTF-8',
  ...(desligado
    ? {PATH: PATH_SEM_OPENCODE, LEARNING_DESK_OPENCODE: ''}
    : {
        SUMMA_NATIVO_TUTOR_FAKE: '1',
        SUMMA_NATIVO_FAKE_OPENCODE: process.env.SUMMA_NATIVO_FAKE_OPENCODE || path.join(RAIZ_PORT, 'testes-fakes', 'fake-opencode.mjs'),
      }),
  FAKE_OPENCODE_LOG: path.join(runtime, 'fake-serve.jsonl'),
});
mkdirSync(homeIso, {recursive: true});
mkdirSync(ambiente.TMPDIR, {recursive: true});
conferirSementeSintetica(runtime, 'Estudo (B.1)');
console.log(`env sonda=${ambiente.SUMMA_NATIVO_LADO_PROVA} tema=${ambiente.SUMMA_NATIVO_TEMA} bin=${BIN}`);
const filho = lancarAppIsolado(iso, BIN, ['-AppleLanguages', '(pt-BR)'], {env: ambiente, stdio: ['ignore', 'pipe', 'pipe']});
const log = [];
filho.stderr.on('data', (pedaco) => log.push(String(pedaco)));
filho.stdout.on('data', (pedaco) => log.push(String(pedaco)));

/** @returns {Promise<void>} */
async function derrubar() {
  try { filho.kill('SIGTERM'); } catch { /* já saiu */ }
  await esperar(900);
  if (filho.exitCode === null && filho.signalCode === null) {
    try { filho.kill('SIGKILL'); } catch { /* já saiu */ }
    await esperar(400);
  }
}

/** O desk.log do runtime isolado (linhas SUMMA_CASCA do shim). */
function lerDeskLog() {
  try {
    return readFileSync(path.join(runtime, 'desk.log'), 'utf8');
  } catch {
    return '';
  }
}

try {
  const limiteJanela = Date.now() + 45000;
  let geo = '';
  for (;;) {
    geo = await geometriaJanela(filho.pid).catch(() => '');
    if (geo) break;
    if (Date.now() > limiteJanela) throw new Error(`janela não apareceu; log: ${log.join('').slice(-600)}`);
    await esperar(500);
  }
  console.log(`janela: ${geo} (modo ${LADO_PROVA})`);
  /* A sonda combinada despeja ao fim do turno; esperar o marco de fim
     no desk.log (a foto sai com o turno liquidado, como na fiel). */
  const limiteFim = Date.now() + 240000;
  let fim = false;
  while (Date.now() < limiteFim && !fim) {
    try { fim = /desk\.estrutura \\?"fim\\?"/.test(readFileSync(path.join(runtime, 'desk.log'), 'utf8')); } catch { /* log ainda não existe */ }
    if (!fim) await esperar(500);
  }
  console.log(`sonda estrutura no desk.log: ${fim ? 'fim' : 'NAO concluída em 240 s'}`);
  await esperar(1200);
  const destinoPng = process.env.TUTORREAL_PNG || path.join(BASE, `porte-tutorreal-${cenario}-${tema}.png`);
  await fotografarJanela(filho.pid, destinoPng);
  console.log(`runtime porte: ${runtime}`);
  gravarEstadoLado({estado: 'mesa-limpa', lado: 'porte', raiz: runtime, hashDeclarado: estadoMontado.hash, caminhoPar: CAMINHO_ESTADO});
} finally {
  await derrubar();
  const linhas = `${lerDeskLog()}\n${log.join('')}`.split('\n')
    .filter((l) => /sondaLado|sondaMesa|estrutura|sidechat|passivity/i.test(l));
  console.log(`--- log filtrado (${linhas.length} linhas) ---`);
  for (const linha of linhas.slice(-40)) console.log(linha);
}
