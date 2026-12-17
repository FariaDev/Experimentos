// @ts-check
/* Sonda de `line-height: normal` — lado FIEL 1.5.3 (Electron/Chromium).
   Lança o Electron da cópia de consulta ref153 isolado (base temporária
   por `isolamento-captura.mjs`, sem dados reais, sem rede externa),
   serve a página de sonda mínima (scripts/sonda-line-height-normal.mjs)
   com os woff2 copiados para a base num servidor HTTP de loopback
   (file:// bloqueia @font-face por CORS no Chromium) e avalia por CDP a
   mesma função de medição do WKWebView. Grava
   capturas-line-height-normal/fiel.json.
   Uso: node scripts/capturar-153-sonda-lineheight.mjs */
import {cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createServer} from 'node:http';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

import {ClienteCdp, derrubarArvore} from './captura-cdp.mjs';
import {
  ambienteIsolado, argumentosElectronIsolados, criarBaseIsolada, lancarAppIsolado,
} from './isolamento-captura.mjs';
import {
  FACES_FONTE_SONDA, FAMILIAS_SONDA, TAMANHOS_SONDA, fonteSondaLineHeight,
  hashesDasFontes, montarPaginaSondaLineHeight,
} from './sonda-line-height-normal.mjs';

const RAIZ_SCRIPTS = path.dirname(fileURLToPath(import.meta.url));
const RAIZ_TAURI = path.join(RAIZ_SCRIPTS, '..');
const REF = process.env.SUMMA153_REF_DESK
  || path.join(process.env.HOME || '', 'Library/Caches/summa-nativo/ref153');
const ELECTRON = path.join(REF, 'node_modules/electron/dist/Electron.app/Contents/MacOS/Electron');
const SAIDA = path.join(RAIZ_TAURI, 'capturas-line-height-normal');

/** @param {number} ms @returns {Promise<void>} */
const dormir = (ms) => new Promise((r) => setTimeout(r, ms));

/** Confere que há exatamente uma tela no Mac antes de lançar o app. */
function conferirUmaTela() {
  const saida = execFileSync('swift', ['-e', 'import AppKit; print(NSScreen.screens.count)'], {encoding: 'utf8'}).trim();
  if (saida !== '1') {
    throw new Error(`NSScreen.screens.count=${JSON.stringify(saida)}; esperado 1 tela para lançar a sonda (pare se ≠ 1)`);
  }
  console.log('[tela] NSScreen.screens.count = 1');
}

/** @returns {number} total de células esperadas da grade */
function totalDeCelulas() {
  let total = 0;
  for (const familia of FAMILIAS_SONDA) {
    total += familia.pesos.length * (familia.italica ? 2 : 1) * TAMANHOS_SONDA.length;
  }
  return total;
}

/** @param {unknown} medicao @param {number} esperadas */
function validarMedicao(medicao, esperadas) {
  if (!medicao || typeof medicao !== 'object') {
    throw new Error(`sonda vazia na fiel: recebido ${JSON.stringify(medicao)}; esperado objeto {celulas}`);
  }
  const celulas = /** @type {{celulas?: Array<{caixaAltura?: number}>}} */ (medicao).celulas;
  if (!Array.isArray(celulas) || celulas.length !== esperadas) {
    throw new Error(`sonda da fiel com ${Array.isArray(celulas) ? celulas.length : JSON.stringify(celulas)} células; esperado ${esperadas}`);
  }
  const ruins = celulas.filter((c) => !(Number(c.caixaAltura) > 0));
  if (ruins.length) {
    throw new Error(`sonda da fiel com ${ruins.length} células sem altura; primeira: ${JSON.stringify(ruins[0])}`);
  }
}

/** Servidor de loopback que serve a pasta da sonda (só 127.0.0.1). */
function servirSonda(dirSonda) {
  const arquivos = new Map();
  arquivos.set('/probe.html', {tipo: 'text/html; charset=utf-8', corpo: Buffer.from(montarPaginaSondaLineHeight('fonts'))});
  for (const face of FACES_FONTE_SONDA) {
    const chave = `/fonts/${face.arquivo}`;
    if (!arquivos.has(chave)) arquivos.set(chave, {tipo: 'font/woff2', corpo: readFileSync(path.join(dirSonda, 'fonts', face.arquivo))});
  }
  const servidor = createServer((req, res) => {
    const item = arquivos.get(String(req.url || '').split('?')[0]);
    if (!item) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, {'Content-Type': item.tipo});
    res.end(item.corpo);
  });
  return new Promise((resolve, reject) => {
    servidor.once('error', reject);
    servidor.listen(0, '127.0.0.1', () => resolve(servidor));
  });
}

/** @param {string} dirSonda */
async function medirFiel(dirSonda) {
  const iso = criarBaseIsolada('capturar-153-sonda-lineheight');
  const pasta = path.join(iso.base, 'sonda');
  mkdirSync(path.join(pasta, 'fonts'), {recursive: true});
  cpSync(path.join(REF, 'src/fonts'), path.join(pasta, 'fonts'), {recursive: true});
  const servidor = await servirSonda(pasta);
  const portaHttp = /** @type {import('node:net').AddressInfo} */ (servidor.address()).port;
  const urlSonda = `http://127.0.0.1:${portaHttp}/probe.html`;
  const env = ambienteIsolado(iso, {
    LANG: 'pt_BR.UTF-8', LC_ALL: 'pt_BR.UTF-8',
    PATH: process.env.PATH || '/usr/bin:/bin:/usr/local/bin',
  });
  delete env.LEARNING_DESK_RUNTIME;
  let filho = null;
  let saidaDevtools = '';
  let cdp = null;
  try {
    filho = lancarAppIsolado(iso, ELECTRON, [
      urlSonda, ...argumentosElectronIsolados(iso), '--remote-debugging-port=0', '--lang=pt-BR',
    ], {env, cwd: pasta, detached: process.platform !== 'win32', stdio: ['ignore', 'pipe', 'pipe']});
    const acumular = (/** @type {Buffer|string} */ pedaco) => { saidaDevtools += String(pedaco); };
    filho.stderr.on('data', acumular);
    filho.stdout.on('data', acumular);
    const wsUrl = await new Promise((resolve, reject) => {
      const limite = Date.now() + 45000;
      const sondar = setInterval(() => {
        const achado = /DevTools listening on (ws:\/\/\S+)/.exec(saidaDevtools);
        if (achado) { clearInterval(sondar); resolve(achado[1]); return; }
        if (Date.now() > limite) {
          clearInterval(sondar);
          reject(new Error(`CDP da fiel não anunciou a porta; saída: ${saidaDevtools.slice(-400)}`));
        }
      }, 250);
    });
    const baseHttp = wsUrl.replace(/^ws/, 'http').replace(/\/devtools\/.*$/, '');
    const alvo = await (async () => {
      const limite = Date.now() + 45000;
      for (;;) {
        const lista = await fetch(`${baseHttp}/json/list`).then((r) => r.json()).catch(() => []);
        const achado = lista.find((/** @type {{type?: string, title?: string, url?: string, webSocketDebuggerUrl?: string}} */ t) => t.type === 'page' && /probe\.html/.test(t.url || '') && t.webSocketDebuggerUrl);
        if (achado) return achado;
        if (Date.now() > limite) throw new Error(`CDP: página de sonda não apareceu; alvos=${JSON.stringify(lista)}`);
        await dormir(250);
      }
    })();
    cdp = new ClienteCdp(alvo.webSocketDebuggerUrl);
    cdp.ws.addEventListener('error', () => {});
    await cdp.conectar();
    await cdp.esperar('página de sonda completa', `document.readyState === 'complete' && document.title === 'sonda line-height normal'`, 30000);
    const electron = await cdp.avaliar(`process.versions.electron + '|' + process.versions.chrome`).catch(() => '');
    const medicao = await cdp.avaliar(fonteSondaLineHeight());
    validarMedicao(medicao, totalDeCelulas());
    return {
      ...medicao,
      electron: String(electron || ''),
      hashesFontes: hashesDasFontes(path.join(REF, 'src/fonts'), path.join(RAIZ_TAURI, 'casca-real/src/fonts')),
    };
  } finally {
    cdp?.ws?.close();
    if (filho) await derrubarArvore(filho).catch(() => null);
    await new Promise((resolve) => servidor.close(resolve));
    await dormir(300);
    rmSync(iso.base, {recursive: true, force: true});
  }
}

async function principal() {
  if (!existsSync(ELECTRON)) throw new Error(`Electron da fiel ausente: ${ELECTRON}; esperado ref153 com node_modules`);
  if (!existsSync(path.join(REF, 'src/fonts/IBMPlexSans-Regular.woff2'))) {
    throw new Error(`woff2 da fiel ausente em ${REF}/src/fonts; esperado a cópia de consulta ref153`);
  }
  conferirUmaTela();
  const medicao = await medirFiel(REF);
  mkdirSync(SAIDA, {recursive: true});
  const destino = path.join(SAIDA, 'fiel.json');
  writeFileSync(destino, `${JSON.stringify(medicao, null, 2)}\n`);
  const celulas = /** @type {Array<{familia: string, peso: number, italica: boolean, tamanhoPx: number, caixaAltura: number, computedLineHeight: string}>} */ (medicao.celulas);
  const exemplo = celulas.find((c) => c.familia === 'sans' && c.peso === 400 && !c.italica && c.tamanhoPx === 12);
  console.log(`[fiel] ${celulas.length} células; exemplo sans 400 12px: caixa=${exemplo?.caixaAltura} computed=${JSON.stringify(exemplo?.computedLineHeight)} UA=${medicao.userAgent}`);
  console.log(`[fiel] gravado em ${destino}`);
}

principal().catch((erro) => {
  console.error(`ERRO capturar-153-sonda-lineheight: ${erro instanceof Error ? erro.message : String(erro)}`);
  process.exitCode = 1;
});
