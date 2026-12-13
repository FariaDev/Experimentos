// @ts-check
/* Provas da casca Tauri na Etapa B.6: sobe o bundle copiado com envs de
   prova isoladas, fotografa a janela (janela.swift + screencapture) e
   dirige por gestos reais (gestos.swift, frações da janela).
   Uso: node scripts/provar-tauri-b6.mjs <cenario> [args...]
   Cenários: virgem | virgem-completa | config | dialogo | cofre   */
import {spawn, execFile} from 'node:child_process';
import {mkdirSync, existsSync, copyFileSync, writeFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {ambienteIsolado, conferirSementeSintetica, criarBaseIsolada} from './isolamento-captura.mjs';

const cenario = process.argv[2] || 'virgem';
const RAIZ = path.dirname(fileURLToPath(import.meta.url));
const BASE = path.join(process.env.HOME || '', 'Library/Caches/summa-nativo/casca-b6-prova');
const BINARIO = path.join(BASE, 'SummaTauriB6.app/Contents/MacOS/summa-nativo-tauri');
const SAIDA = BASE;
const iso = criarBaseIsolada('provar-tauri-b6');
/* Runtime SOB a iso desta execução (revisão Testes M5): nada de pasta
   fixa compartilhada acumulando estado entre corridas. */
const DIR_VIRGEM = path.join(iso.runtimeDir, 'virgem');
const MARCADOR_B6 = 'Cálculo ILucas';
const PASTA_DADOS = path.join(DIR_VIRGEM, 'dados');
const PDF_SINTETICO = path.join(process.env.HOME || '', 'Library/Caches/summa-nativo/casca-b2-prova/sintetico-1000.pdf');

mkdirSync(PASTA_DADOS, {recursive: true});
const pdfNaPasta = path.join(PASTA_DADOS, 'sintetico-1000.pdf');
if (!existsSync(pdfNaPasta) && existsSync(PDF_SINTETICO)) copyFileSync(PDF_SINTETICO, pdfNaPasta);

/**
 * @param {number} pid @returns {Promise<string>} "id x,y,w,h"
 */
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

/**
 * @param {number} pid @param {string} destino @returns {Promise<void>}
 */
async function fotografar(pid, destino) {
  const [wid] = (await geometriaJanela(pid)).split(/\s+/);
  await new Promise((resolve, reject) => {
    execFile('screencapture', ['-x', '-o', '-l', wid, destino], (erro) => (erro ? reject(erro) : resolve()));
  });
  console.log(`foto: ${destino}`);
}

/**
 * @param {number} pid @param {string[]} gestos @returns {Promise<void>}
 */
function gestos(pid, ...operacoes) {
  return new Promise((resolve, reject) => {
    execFile('swift', [path.join(RAIZ, 'gestos.swift'), String(pid), ...operacoes], (erro, _saida, stderr) => {
      if (erro) reject(new Error(`gestos falhou: ${stderr}`));
      else resolve();
    });
  });
}

/** @param {number} ms @returns {Promise<void>} */
function esperar(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Sobe a casca com as envs do cenário e espera a janela aparecer.
 * @param {Record<string, string>} extras
 * @returns {Promise<{filho: import('node:child_process').ChildProcess, dir: string}>}
 */
async function subir(extras) {
  const dir = extras.SUMMA_NATIVO_CASCA_DIR || DIR_VIRGEM;
  mkdirSync(dir, {recursive: true});
  const filho = spawn(BINARIO, [], {
    env: ambienteIsolado(iso, {SUMMA_NATIVO_CASCA: '1', SUMMA_NATIVO_CASCA_DIR: dir, ...extras}),
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  filho.stderr.on('data', (pedaco) => process.stderr.write(`[casca] ${pedaco}`));
  if (!filho.pid) throw new Error('binário da casca sem pid');
  const limite = Date.now() + 45000;
  for (;;) {
    try {
      const geo = await geometriaJanela(filho.pid).catch(() => '');
      if (geo) break;
    } catch { /* janela ainda não abriu */ }
    if (Date.now() > limite) throw new Error('janela da casca não apareceu em 45 s');
    await esperar(500);
  }
  await esperar(3500);
  return {filho, dir};
}

/**
 * @param {import('node:child_process').ChildProcess} filho
 * @returns {Promise<void>}
 */
async function derrubar(filho) {
  try { filho.kill('SIGKILL'); } catch { /* já saiu */ }
  await esperar(400);
}

if (cenario === 'virgem') {
  const {filho} = await subir({SUMMA_NATIVO_CASCA_VIRGEM: '1', SUMMA_NATIVO_TEMA: 'claro'});
  try {
    await fotografar(filho.pid, path.join(SAIDA, 'tauri-virgem-inicio.png'));
  } finally { await derrubar(filho); }
} else if (cenario === 'virgem-completa') {
  const {filho} = await subir({
    SUMMA_NATIVO_CASCA_VIRGEM: '1', SUMMA_NATIVO_TEMA: 'claro',
    SUMMA_NATIVO_CASCA_ESCOLHA: PASTA_DADOS,
  });
  try {
    await fotografar(filho.pid, path.join(SAIDA, 'tauri-setup-01-boas-vindas.png'));
    await gestos(filho.pid, 'click', '0.883', '0.870', 'wait', '1800');
    await fotografar(filho.pid, path.join(SAIDA, 'tauri-setup-02-como-funciona.png'));
    await gestos(filho.pid, 'click', '0.883', '0.870', 'wait', '1800');
    await fotografar(filho.pid, path.join(SAIDA, 'tauri-setup-03-nome.png'));
    await gestos(filho.pid, 'click', '0.883', '0.872', 'wait', '1800');
    await fotografar(filho.pid, path.join(SAIDA, 'tauri-setup-04-nome.png'));
    await gestos(filho.pid, 'click', '0.883', '0.872', 'wait', '1800');
    await fotografar(filho.pid, path.join(SAIDA, 'tauri-setup-05-passo-nome.png'));
    await gestos(filho.pid, 'click', '0.494', '0.472', 'wait', '900');
    await fotografar(filho.pid, path.join(SAIDA, 'tauri-setup-06-nome-preenchido.png'));
    await gestos(filho.pid, 'click', '0.883', '0.872', 'wait', '1800');
    await fotografar(filho.pid, path.join(SAIDA, 'tauri-setup-07-pdfs.png'));
    await gestos(filho.pid, 'click', '0.667', '0.435', 'wait', '2200');
    await fotografar(filho.pid, path.join(SAIDA, 'tauri-setup-08-pdfs-escolhidos.png'));
    await gestos(filho.pid, 'click', '0.883', '0.872', 'wait', '1800');
    await fotografar(filho.pid, path.join(SAIDA, 'tauri-setup-09-tutor.png'));
    await gestos(filho.pid, 'click', '0.883', '0.872', 'wait', '1800');
    await fotografar(filho.pid, path.join(SAIDA, 'tauri-setup-10-abas.png'));
    await gestos(filho.pid, 'click', '0.883', '0.872', 'wait', '1800');
    await fotografar(filho.pid, path.join(SAIDA, 'tauri-setup-11-pronto.png'));
    await gestos(filho.pid, 'click', '0.883', '0.872', 'wait', '3000');
    await fotografar(filho.pid, path.join(SAIDA, 'tauri-setup-12-criado.png'));
  } finally { await derrubar(filho); }
} else if (cenario === 'config') {
  const tema = process.argv[3] === 'escuro' ? 'escuro' : 'claro';
  // O cenário pressupõe o setup completo: semeia a config sintética na
  // iso (antes: reaproveitava a pasta fixa completada pelo virgem-completa).
  mkdirSync(path.join(DIR_VIRGEM, 'curso-b6'), {recursive: true});
  writeFileSync(path.join(DIR_VIRGEM, 'config.json'), `${JSON.stringify({
    vaultPath: '', runtimePath: DIR_VIRGEM, piPath: '', claudePath: '', xournalPath: '', opencodePath: '',
    courses: [{id: 'curso-b6', name: MARCADOR_B6, path: path.join(DIR_VIRGEM, 'curso-b6'), color: '#graphite'}],
    hiddenCourses: [],
  })}\n`);
  writeFileSync(path.join(DIR_VIRGEM, 'estado.json'), `${JSON.stringify({
    theme: tema === 'escuro' ? 'dark' : 'light', chatWidth: 390, pdfSplit: 0.5, releaseNotesSeen: '1.5.3',
  })}\n`);
  conferirSementeSintetica(DIR_VIRGEM, MARCADOR_B6);
  console.log(`runtime isolado: ${DIR_VIRGEM}`);
  const {filho} = await subir({SUMMA_NATIVO_TEMA: tema});
  try {
    await fotografar(filho.pid, path.join(SAIDA, `tauri-main-${tema}.png`));
    await gestos(filho.pid, 'cmd', '43', 'wait', '1800');
    await fotografar(filho.pid, path.join(SAIDA, `tauri-config-${tema}.png`));
  } finally { await derrubar(filho); }
} else {
  throw new Error(`cenário desconhecido: ${cenario}`);
}
