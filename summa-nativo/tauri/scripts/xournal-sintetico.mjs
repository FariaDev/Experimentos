// @ts-check
/* Xournal++ sintético das provas xournal-e2e: gera um `.xopp` mínimo
   (XML compactado em gzip, formato 4 do Xournal++) com o texto-token
   da prova e lança o Xournal++ REAL instalado com HOME/XDG/TMPDIR
   temporários próprios (perfil vazio, nunca os dados reais do Lucas).
   Só as provas locais (fora do CI) usam este ajudante. */
import {execFile, spawn} from 'node:child_process';
import {randomBytes} from 'node:crypto';
import {existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync} from 'node:fs';
import {homedir} from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {gzipSync} from 'node:zlib';

import {
  ambienteIsolado, criarBaseIsolada, lancarAppIsolado, registrarRaizDaProva,
} from './isolamento-captura.mjs';

/** Binário do Xournal++ instalado nesta máquina (prova local). */
export const BINARIO_XOURNAL = '/Applications/Xournal++.app/Contents/MacOS/xournalpp';
/** Texto-token sintético: só existe dentro da janela capturada. */
export const TEXTO_XOURNAL_SINTETICO = 'QUATERNIAO 7429';
/* fileURLToPath (não .pathname): a worktree tem espaço no caminho
   ("Hd 1tb") e o pathname percent-encoded quebrava o swift das sondas. */
const RAIZ_SCRIPTS = path.dirname(fileURLToPath(import.meta.url));

/**
 * Gera o `.xopp` sintético da prova (página A4 em branco com o
 * texto-token em fonte grande) e devolve o caminho.
 * @param {string} caminho destino `.xopp`
 * @param {string} [texto] texto visível da página
 * @returns {string}
 */
export function gerarXoppSintetico(caminho, texto = TEXTO_XOURNAL_SINTETICO) {
  const xml = `<?xml version="1.0" standalone="no"?>
<xournal creator="Summa xournal-e2e" fileversion="4">
<page width="595.276" height="841.890">
<background type="solid" color="#ffffff" style="plain"/>
<layer>
<text font="Sans" size="30" x="70" y="130" color="#000000">${texto}</text>
</layer>
</page>
</xournal>
`;
  mkdirSync(path.dirname(caminho), {recursive: true});
  writeFileSync(caminho, gzipSync(Buffer.from(xml, 'utf8')));
  return caminho;
}

/**
 * Base temporária própria do Xournal++ da prova (filha da base
 * isolada do roteiro): perfil GTK vazio sob ela.
 * @param {ReturnType<typeof criarBaseIsolada>} iso base do roteiro
 * @returns {{homeIso: string, xdgConfig: string, xdgData: string, tmpDir: string}}
 */
export function baseXournalDaProva(iso) {
  const raiz = path.join(iso.base, 'xournal-iso');
  const dirs = {
    homeIso: path.join(raiz, 'home'),
    xdgConfig: path.join(raiz, 'xdg-config'),
    xdgData: path.join(raiz, 'xdg-data'),
    tmpDir: path.join(raiz, 'tmp'),
  };
  for (const dir of Object.values(dirs)) mkdirSync(dir, {recursive: true});
  return dirs;
}

/**
 * Lança o Xournal++ real com o `.xopp` sintético, com ambiente 100%
 * temporário construído por `ambienteIsolado` sobre a base do
 * roteiro (HOME/TMPDIR/XDG sob a base; o perfil nasce vazio).
 * @param {ReturnType<typeof criarBaseIsolada>} iso base do roteiro
 * @param {string} arquivoXopp `.xopp` sintético gerado
 * @returns {import('node:child_process').ChildProcess}
 */
export function lancarXournalIsolado(iso, arquivoXopp) {
  if (!existsSync(BINARIO_XOURNAL)) {
    throw new Error(`Xournal++ real não achado em ${BINARIO_XOURNAL}; esperado o app instalado em /Applications`);
  }
  const perfil = baseXournalDaProva(iso);
  const env = ambienteIsolado(iso, {
    LANG: 'pt_BR.UTF-8', LC_ALL: 'pt_BR.UTF-8', OPENCODE_DISABLE_AUTOUPDATE: '1',
  });
  env.HOME = perfil.homeIso;
  env.XDG_CONFIG_HOME = perfil.xdgConfig;
  env.XDG_DATA_HOME = perfil.xdgData;
  env.TMPDIR = perfil.tmpDir;
  env.TEMP = perfil.tmpDir;
  env.TMP = perfil.tmpDir;
  delete env.LEARNING_DESK_RUNTIME;
  delete env.SUMMA_NATIVO_CASCA_DIR;
  return spawn(BINARIO_XOURNAL, [arquivoXopp], {env, stdio: ['ignore', 'pipe', 'pipe']});
}

/**
 * Encerra SÓ o Xournal++ iniciado pela prova (SIGTERM com espera,
 * SIGKILL se insistir). Nunca mata outro processo.
 * @param {import('node:child_process').ChildProcess} filho
 * @returns {Promise<void>}
 */
export async function encerrarXournalDaProva(filho) {
  if (filho.exitCode !== null) return;
  try { filho.kill('SIGTERM'); } catch { /* já saiu */ }
  for (let tentativa = 0; tentativa < 30 && filho.exitCode === null; tentativa++) {
    await new Promise((r) => setTimeout(r, 100));
  }
  if (filho.exitCode !== null) return;
  try { filho.kill('SIGKILL'); } catch { /* já saiu */ }
  for (let tentativa = 0; tentativa < 20 && filho.exitCode === null; tentativa++) {
    await new Promise((r) => setTimeout(r, 100));
  }
}

/**
 * Geometria da janela do pid (`"wid x,y,w,h"`, janela.swift).
 * @param {number} pid @returns {Promise<string>}
 */
export function geometriaJanela(pid) {
  return new Promise((resolve, reject) => {
    execFile('swift', [path.join(RAIZ_SCRIPTS, 'janela.swift'), String(pid)],
      (erro, texto) => (erro || !String(texto).trim()
        ? reject(new Error('janela.swift: nenhuma janela do pid'))
        : resolve(String(texto).trim())));
  });
}

/**
 * Ativa o app do pid e fotografa só a janela dele (screencapture -l).
 * @param {number} pid @param {string} destino PNG @returns {Promise<void>}
 */
export async function fotografarJanela(pid, destino) {
  const [wid] = (await esperarJanela(pid)).split(/\s+/);
  await new Promise((resolve) => {
    execFile('swift', [path.join(RAIZ_SCRIPTS, 'ativar-app.swift'), String(pid)], () => resolve(undefined));
  });
  await new Promise((resolve, reject) => {
    execFile('screencapture', ['-x', '-o', '-l', wid, destino], (erro) => (erro ? reject(erro) : resolve(undefined)));
  });
  console.log(`foto: ${destino}`);
}

/**
 * Espera a janela do pid aparecer (o app sob contenção demora).
 * @param {number} pid @param {number} [limiteMs] @returns {Promise<string>} geometria
 */
export async function esperarJanela(pid, limiteMs = 120_000) {
  const limite = Date.now() + limiteMs;
  for (;;) {
    try { return await geometriaJanela(pid); } catch { /* ainda abrindo */ }
    if (Date.now() > limite) throw new Error(`janela do pid ${pid} não apareceu em ${limiteMs} ms`);
    await new Promise((r) => setTimeout(r, 500));
  }
}

/**
 * Prova de custo zero + imagem NA CÓPIA: sobe um `opencode serve`
 * efêmero com XDG_* da cópia (senha aleatória só no ambiente do
 * filho, nunca impressa), lê `GET /api/model` com retentativa e
 * devolve os modelos com custo {0,0} e `image` nas capacidades.
 * Nenhum prompt é enviado aqui — é o portão antes de qualquer envio.
 * @param {string} copia pasta com xdg-data/xdg-config da cópia
 * @returns {Promise<Array<{idCompleto: string, custo: {input: number, output: number}}>>}
 */
export async function modelosGratisComImagemDaCopia(copia) {
  const binario = path.join(homedir(), '.opencode/bin/opencode');
  if (!existsSync(binario)) throw new Error(`opencode real não achado em ${binario}`);
  /* Base isolada própria (sob a cópia temporária) e lançamento pela
     função única que valida o ambiente: HOME/TMPDIR da base, XDG_* na
     cópia do login (raiz registrada na limpeza de saída). Nada dos
     dados reais é aberto pelo serve. */
  const baseModelos = mkdtempSync(path.join(copia, 'iso-modelos-'));
  const iso = criarBaseIsolada('xournal-e2e-modelos-serve', baseModelos);
  registrarRaizDaProva(iso, copia);
  const workspace = path.join(iso.base, 'workspace');
  mkdirSync(workspace, {recursive: true});
  const senha = randomBytes(32).toString('base64url');
  const env = ambienteIsolado(iso, {OPENCODE_DISABLE_AUTOUPDATE: '1'});
  env.XDG_DATA_HOME = path.join(copia, 'xdg-data');
  env.XDG_CONFIG_HOME = path.join(copia, 'xdg-config');
  for (const k of Object.keys(env)) {
    if (/^(OPENAI_API_KEY|OPENCODE_(API_KEY|CONFIG|CONFIG_DIR|CONFIG_CONTENT|MODELS_PATH|MODELS_URL|SERVER_PASSWORD)|SUMMA_NATIVO_FAKE_OPENCODE|LEARNING_DESK_(OPENCODE|RUNTIME))$/i.test(k)) delete env[k];
  }
  env.OPENCODE_PASSWORD = senha;
  const filho = lancarAppIsolado(iso, binario, ['serve', '--hostname', '127.0.0.1', '--port', '0'],
    {cwd: workspace, env, stdio: ['ignore', 'pipe', 'pipe']});
  let saida = '';
  const basePromessa = new Promise((resolve, rejeitar) => {
    const limite = setTimeout(() => rejeitar(new Error(`serve da cópia não anunciou a porta; saída=${saida.slice(-300)}`)), 45000);
    filho.stdout?.on('data', (pedaco) => {
      saida += String(pedaco);
      const achado = /listening on (http:\/\/127\.0\.0\.1:\d+)/.exec(saida);
      if (achado) { clearTimeout(limite); resolve(achado[1]); }
    });
  });
  try {
    const base = /** @type {string} */ (await basePromessa);
    const cred = Buffer.from(`opencode:${senha}`).toString('base64');
    /** @type {any[]} */
    let dados = [];
    for (let tentativa = 0; tentativa < 30 && dados.length === 0; tentativa++) {
      const resp = await fetch(`${base}/api/model`, {headers: {Authorization: `Basic ${cred}`}});
      const corpo = await resp.json().catch(() => null);
      dados = Array.isArray(corpo?.data) ? corpo.data : [];
      if (dados.length === 0) await new Promise((r) => setTimeout(r, 2000));
    }
    /** @type {Array<{idCompleto: string, custo: {input: number, output: number}}>} */
    const provados = [];
    for (const bruto of dados) {
      const provedor = String(bruto?.providerID || '');
      const id = String(bruto?.id || bruto?.modelID || '');
      const faixa = Array.isArray(bruto?.cost) ? bruto.cost[0] : bruto?.cost;
      const caps = Array.isArray(bruto?.capabilities?.input) ? bruto.capabilities.input : [];
      if (provedor && id && faixa?.input === 0 && faixa?.output === 0 && caps.includes('image')) {
        provados.push({idCompleto: `${provedor}/${id}`, custo: {input: 0, output: 0}});
      }
    }
    return provados;
  } finally {
    try { filho.kill('SIGTERM'); } catch { /* já saiu */ }
    await new Promise((r) => setTimeout(r, 1500));
    if (filho.exitCode === null) { try { filho.kill('SIGKILL'); } catch { /* já saiu */ } }
    await new Promise((r) => setTimeout(r, 500));
    rmSync(iso.base, {recursive: true, force: true});
  }
}

/**
 * Sanitiza texto de prova para o repo: a casa real vira `~`
 * (nenhum caminho do Lucas em log/despjo commitado).
 * @param {string} texto @returns {string}
 */
export function sanitizarTextoProva(texto) {
  const casa = process.env.HOME || '';
  return casa ? texto.split(casa).join('~') : texto;
}
