// @ts-check
/* Prova GUI da fatia 11 (executor: figura impressa + diálogo de revisão):
   cópia isolada do bundle sob ~/Library/Caches/summa-nativo/casca-b11f11-prova/,
   SUMMA_NATIVO_LADO_PROVA=figura11|revisao11, tema por SUMMA_NATIVO_TEMA,
   marcos `sondaF11` no desk.log, janela fotografada por pid. A sonda
   `revisao11` abre o diálogo pelo executor de verdade e clica Aprovar
   (botão real) segundos depois da foto — o `revisao-ok` do log e o item em
   review.json nos dados isolados fecham a prova. Uso:
   node scripts/provar-tauri-b11f11.mjs <figura11|revisao11> <claro|escuro> */
import {spawn} from 'node:child_process';
import {cpSync, existsSync, mkdirSync, readFileSync, unlinkSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const RAIZ_TAURI = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const RAIZ_SCRIPTS = path.dirname(fileURLToPath(import.meta.url));
const CACHE = path.join(process.env.HOME || '', 'Library/Caches/summa-nativo');
const BUNDLE_COPIA = path.join(CACHE, 'casca-b11f11-prova/app/Summa Nativo Tauri.app');
const BUNDLE = existsSync(path.join(BUNDLE_COPIA, 'Contents/MacOS/summa-nativo-tauri'))
  ? BUNDLE_COPIA
  : path.join(CACHE, 'target-tauri/release/bundle/macos/Summa Nativo Tauri.app');
const BIN = path.join(BUNDLE, 'Contents/MacOS/summa-nativo-tauri');
const BASE = path.join(CACHE, 'casca-b11f11-prova');
const CAPTURAS = path.join(RAIZ_TAURI, 'capturas');
const modo = process.argv[2] === 'revisao11' ? 'revisao11' : 'figura11';
const tema = process.argv[3] === 'escuro' ? 'escuro' : 'claro';

if (!existsSync(BIN)) {
  console.error(`bundle da fatia 11 não encontrado: ${BIN} (rode o build assinado antes)`);
  process.exit(2);
}
mkdirSync(path.join(BASE, 'dados-isolados'), {recursive: true});
mkdirSync(CAPTURAS, {recursive: true});
const perfil = path.join(BASE, 'perfil');
const runtime = path.join(BASE, 'runtime');
mkdirSync(perfil, {recursive: true});
mkdirSync(runtime, {recursive: true});
const ambiente = {
  ...process.env,
  HOME: perfil,
  TMPDIR: path.join(BASE, 'tmp'),
  SUMMA_NATIVO_DIR: path.join(BASE, 'dados-isolados'),
  SUMMA_NATIVO_CASCA: '1',
  SUMMA_NATIVO_CASCA_DIR: runtime,
  SUMMA_NATIVO_TUTOR_FAKE: '1',
  SUMMA_NATIVO_MODO_VISUAL: '1',
  SUMMA_NATIVO_LADO_PROVA: modo,
  SUMMA_NATIVO_TEMA: tema,
  SUMMA_NATIVO_MEDIR: '1',
  SUMMA_NATIVO_FAKE_OPENCODE: process.env.SUMMA_NATIVO_FAKE_OPENCODE ||
    path.join(RAIZ_TAURI, 'testes-fakes', 'fake-opencode.mjs'),
};
mkdirSync(ambiente.TMPDIR, {recursive: true});

/** @param {number} ms @returns {Promise<void>} */
const esperar = (ms) => new Promise((resolver) => setTimeout(resolver, ms));

/** @param {number} pid @param {string} destino */
/* O6: `screencapture -l` quer o id da JANELA, não o pid — o helper
   `janela.swift` das fatias anteriores resolve pid → window id. */
async function fotografarJanela(pid, destino) {
  const {execFileSync} = await import('node:child_process');
  mkdirSync(path.dirname(destino), {recursive: true});
  const saida = execFileSync('swift', [path.join(RAIZ_SCRIPTS, 'janela.swift'), String(pid)], {encoding: 'utf8'});
  const wid = String(saida).trim().split(/\s+/)[0];
  if (!wid) throw new Error(`janela.swift não achou janela do pid ${pid}`);
  execFileSync('/usr/sbin/screencapture', ['-x', '-o', '-l', wid, destino], {encoding: 'utf8'});
  console.log(`foto-janela: ${destino}`);
}

/** @param {string} trecho @param {number} limiteMs @returns {Promise<boolean>} */
async function esperarMarco(trecho, limiteMs = 240000) {
  const caminhoLog = path.join(runtime, 'desk.log');
  const fim = Date.now() + limiteMs;
  while (Date.now() < fim) {
    try {
      if (readFileSync(caminhoLog, 'utf8').includes(trecho)) return true;
    } catch { /* desk.log ainda não existe */ }
    await esperar(400);
  }
  return false;
}

const caminhoLog = path.join(runtime, 'desk.log');
/* Log limpo por corrida: o marco é da sonda DESTA subida, não de uma manual. */
try { unlinkSync(caminhoLog); } catch { /* ainda não existe */ }
const filho = spawn(BIN, [], {env: ambiente, stdio: ['ignore', 'pipe', 'pipe']});
const logStdout = [];
filho.stderr.on('data', (pedaco) => logStdout.push(String(pedaco)));
filho.stdout.on('data', (pedaco) => logStdout.push(String(pedaco)));

/** @returns {Promise<void>} */
async function derrubar() {
  try { filho.kill('SIGTERM'); } catch { /* já saiu */ }
  await esperar(900);
  if (filho.exitCode === null && filho.signalCode === null) {
    try { filho.kill('SIGKILL'); } catch { /* já saiu */ }
    await esperar(400);
  }
}

try {
  console.log(`subiu pid=${filho.pid} modo=${modo} tema=${tema}`);
  if (modo === 'figura11') {
    const ok = await esperarMarco('figura-ok');
    console.log('marco figura-ok:', ok);
    await esperar(600);
    if (ok) await fotografarJanela(filho.pid, path.join(CAPTURAS, `casca-b11f11-figura-${tema}.png`));
  } else {
    const aberta = await esperarMarco('revisao-aberta');
    console.log('marco revisao-aberta:', aberta);
    await esperar(600);
    if (aberta) await fotografarJanela(filho.pid, path.join(CAPTURAS, `casca-b11f11-revisao-${tema}.png`));
    const fim = await esperarMarco('revisao-ok', 60000);
    console.log('marco revisao-ok:', fim);
    await esperar(700);
    if (fim) await fotografarJanela(filho.pid, path.join(CAPTURAS, `casca-b11f11-revisao-aprovada-${tema}.png`));
  }
  console.log('--- desk.log (sondaF11) ---');
  try {
    for (const l of readFileSync(caminhoLog, 'utf8').split('\n')) {
      if (l.includes('sondaF11')) console.log(l.slice(0, 300));
    }
  } catch { /* sem log */ }
} finally {
  await derrubar();
}
console.log('processo encerrado; runtime preservado em', runtime);
