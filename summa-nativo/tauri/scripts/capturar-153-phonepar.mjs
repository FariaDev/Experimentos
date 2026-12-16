// @ts-check
/* Phone par estrutural — lado FIEL 1.5.3: par travado do popover com QR
   (estado waiting) e da página do telefone nos dois temas. Estende
   capturar-153-b11d23phone.mjs (mesma semente sintética "Estudo (B.1)",
   mesmo boot real, mesma fase página em 127.0.0.1) despejando a
   estrutura via CDP (`despejarEstrutura` do shim, pela fonte entre
   marcadores) no popover aberto e na página servida no viewer Electron
   isolado (janela 1191×763, CDP, fontes carregadas). A fiel sobe de
   f1-ref153-base (só leitura; user-data/HOME/TMPDIR isolados; cópia
   local opcional via SUMMA153_REF_DESK). Saída:
   capturas-phone-par-estrutural/fiel-{tema}-{popover,pagina}.{json,png}
   Uso: node scripts/capturar-153-phonepar.mjs [claro|escuro|ambos] */
import {execFile} from 'node:child_process';
import {existsSync, mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {networkInterfaces} from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {promisify} from 'node:util';
import {lancarAppIsolado, ambienteIsolado, argumentosElectronIsolados,
  conferirSementeSintetica, criarBaseIsolada, exigirMateriaSintetica} from './isolamento-captura.mjs';
import {extrairFonteDespejo} from './estrutural.mjs';

const execFileP = promisify(execFile);
const RAIZ_SCRIPTS = path.dirname(fileURLToPath(import.meta.url));
const RAIZ = path.dirname(RAIZ_SCRIPTS);
const REF = process.env.SUMMA153_REF_DESK || '/Volumes/Hd 1tb/summa-slices/f1-ref153-base/ref153';
const ELECTRON = path.join(REF, 'node_modules/electron/dist/Electron.app/Contents/MacOS/Electron');
const SAIDA = path.join(RAIZ, 'capturas-phone-par-estrutural');
const GESTOS = path.join(RAIZ_SCRIPTS, 'gestos.swift');
const VIEWER = path.join(RAIZ_SCRIPTS, 'phonepar-pagina-viewer.cjs');
const argTema = process.argv[2] || 'ambos';
const TEMAS = argTema === 'ambos' ? ['claro', 'escuro']
  : (argTema === 'claro' || argTema === 'escuro') ? [argTema] : [];
if (!TEMAS.length) { console.error(`tema=${JSON.stringify(argTema)}; esperado claro|escuro|ambos`); process.exit(2); }
const CURSO_ID = 'curso-b1';
const NOME_CURSO = 'Estudo (B.1)';
const inicioSessao = (() => { const d = new Date(); d.setHours(5, 57, 0, 0); return d.getTime(); })();
const fonteDespejo = extrairFonteDespejo(readFileSync(path.join(RAIZ, 'casca-real/shim-boot.mjs'), 'utf8'));

/** @returns {string} endereço IPv4 LAN da máquina (en0 preferido). */
function enderecoLan() {
  const ifaces = networkInterfaces();
  for (const preferido of ['en0', 'en1']) {
    for (const e of ifaces[preferido] || []) {
      if ((e.family === 'IPv4' || e.family === 4) && !e.internal) return e.address;
    }
  }
  throw new Error(`endereço LAN não achado em ${JSON.stringify(Object.keys(ifaces))}; esperado um IPv4 não-interno (en0)`);
}
const ENDERECO_LAN = enderecoLan();
/** @param {number} ms @returns {Promise<void>} */
const dormir = (ms) => new Promise((r) => setTimeout(r, ms));

/** @param {number} pid @returns {Promise<{id: number, x: number, y: number, w: number, h: number}>} */
async function janelaDoPid(pid) {
  let ultimoErro = null;
  for (let tentativa = 0; tentativa < 20; tentativa++) {
    try {
      const {stdout} = await execFileP('/usr/bin/swift', [GESTOS, String(pid), 'janela'], {timeout: 30000});
      const [id, x, y, w, h] = stdout.trim().split(/\s+/).map(Number);
      if (id > 0) return {id, x, y, w, h};
    } catch (erroJanela) { ultimoErro = erroJanela; }
    await dormir(700);
  }
  throw new Error(`janela do pid ${pid} não apareceu em 14s: ${ultimoErro instanceof Error ? ultimoErro.message : String(ultimoErro)}`);
}

/** @param {number} pid @param {string} destino @returns {Promise<object>} */
async function fotoJanela(pid, destino) {
  const janela = await janelaDoPid(pid);
  console.log(`[foto] janela pid=${pid} ${JSON.stringify(janela)}`);
  await execFileP('/usr/sbin/screencapture', ['-l', String(janela.id), '-o', '-x', destino], {timeout: 30000});
  const {stdout} = await execFileP('/usr/bin/sips', ['-g', 'pixelWidth', '-g', 'pixelHeight', destino], {timeout: 15000});
  console.log(`[foto] ${destino} :: ${stdout.trim().split('\n').slice(1).join(' ')}`);
  return janela;
}

/** Cliente CDP mínimo (Runtime.evaluate) sobre o WebSocket do alvo. */
function clienteCdp(wsUrl) {
  const ws = new WebSocket(wsUrl);
  let seq = 0;
  /** @type {Map<number, {res: (v: unknown) => void, rej: (e: Error) => void}>} */
  const pendentes = new Map();
  ws.addEventListener('message', (ev) => {
    const msg = JSON.parse(String(ev.data));
    const p = pendentes.get(msg.id);
    if (p) {
      pendentes.delete(msg.id);
      if (msg.error) p.rej(new Error(JSON.stringify(msg.error))); else p.res(msg.result);
    }
  });
  const aberto = new Promise((res, rej) => {
    ws.addEventListener('open', () => res(undefined), {once: true});
    ws.addEventListener('error', () => rej(new Error('WebSocket CDP falhou ao abrir')), {once: true});
  });
  /** @type {(p: Promise<unknown>, rotulo: string) => Promise<unknown>} */
  const teto = (promessa, rotulo) => Promise.race([promessa, dormir(20000).then(() => { throw new Error(`CDP ${rotulo} estourou 20s`); })]);
  return {
    /** @param {string} expr @returns {Promise<unknown>} */
    ev: async (expr) => {
      await teto(aberto, 'não abriu o WebSocket');
      const id = ++seq;
      const promessa = teto(new Promise((res, rej) => pendentes.set(id, {res, rej})), `não respondeu a ${expr.slice(0, 60)}`);
      ws.send(JSON.stringify({id, method: 'Runtime.evaluate', params: {expression: expr, returnByValue: true, awaitPromise: true}}));
      const r = /** @type {{result?: {value?: unknown}, exceptionDetails?: unknown}} */ (await promessa);
      if (r.exceptionDetails) throw new Error(`evaluate falhou: ${JSON.stringify(r.exceptionDetails).slice(0, 300)}`);
      return r.result?.value;
    },
    fechar: () => { try { ws.close(); } catch { /* já fechado */ } },
  };
}

/** @param {number} porta @param {(t: {title?: string, type?: string, webSocketDebuggerUrl?: string}) => boolean} achar @returns {Promise<string>} */
async function alvoCdp(porta, achar) {
  const fim = Date.now() + 180000;
  while (Date.now() < fim) {
    try {
      const lista = await (await fetch(`http://127.0.0.1:${porta}/json/list`, {signal: AbortSignal.timeout(5000)})).json();
      const alvo = lista.find((/** @type {{title?: string, type?: string, webSocketDebuggerUrl?: string}} */ a) => achar(a) && a.webSocketDebuggerUrl);
      if (alvo?.webSocketDebuggerUrl) return alvo.webSocketDebuggerUrl;
    } catch { /* CDP ainda não de pé */ }
    await dormir(400);
  }
  throw new Error(`CDP não apresentou o alvo em 180s (porta ${porta})`);
}

/**
 * Abre a página servida no viewer Electron isolado (1191×763), espera
 * fontes carregadas, despeja a estrutura via CDP e fotografa a janela
 * — o equivalente ao par Helium headless do B.11 (ausente nesta
 * máquina), mesmo método dos dois lados.
 * @param {{base: string, runtimeDir: string, homeIso: string, tmpDir: string, userDataDir: string}} iso
 * @param {string} url @param {string} perfilDir
 * @param {string} destinoPng @returns {Promise<object>}
 */
async function despejarEFotografarPagina(iso, url, perfilDir, destinoPng) {
  mkdirSync(perfilDir, {recursive: true});
  const porta = 20000 + Math.floor(Math.random() * 20000);
  /* O viewer roda também pelo lançamento isolado (HOME/TMPDIR e
     --user-data-dir sob a base; nunca o ambiente real do shell). */
  const envViewer = ambienteIsolado(iso, {PHONEPAR_URL: url, PATH: process.env.PATH || '/usr/bin:/bin:/usr/local/bin'});
  const filho = lancarAppIsolado(iso, ELECTRON, [VIEWER, `--remote-debugging-port=${porta}`, `--user-data-dir=${perfilDir}`],
    {env: envViewer, stdio: 'ignore', detached: true});
  try {
    const wsUrl = await alvoCdp(porta, (a) => a.type === 'page');
    const cliente = clienteCdp(wsUrl);
    let despejo;
    try {
      const fim = Date.now() + 120000;
      let pronto = false;
      while (Date.now() < fim && !pronto) {
        try {
          pronto = Boolean(await cliente.ev(
            `document.readyState === 'complete' && !!document.querySelector('h1') && document.fonts.status === 'loaded' && document.fonts.check('600 18px "IBM Plex Sans"') && document.fonts.check('400 21px "STIX Two Text"')`));
        } catch { /* subindo */ }
        if (!pronto) await dormir(350);
      }
      if (!pronto) throw new Error('página do telefone não completou o carregamento no viewer em 120s');
      /* Retry: o alvo page pode aparecer antes da navegação (body ainda
         nulo) — o despejo lê document.body direto e lançaria. */
      let erroDespejo = null;
      for (let tentativa = 0; tentativa < 20 && !despejo; tentativa++) {
        try {
          /** @type {{locale?: string, linhas?: unknown[]}} */
          despejo = /** @type {{locale?: string, linhas?: unknown[]}} */ (await cliente.ev(`(${fonteDespejo})()`));
        } catch (erroAvaliar) { erroDespejo = erroAvaliar; await dormir(500); }
      }
      if (!despejo) throw new Error(`despejo da página falhou após 20 tentativas: ${erroDespejo instanceof Error ? erroDespejo.message : String(erroDespejo)}`);
      if (!Array.isArray(despejo.linhas) || !despejo.linhas.length) throw new Error(`despejo da página vazio: recebido ${despejo.linhas?.length ?? 'sem linhas'}; esperado linhas não-vazio`);
    } finally { cliente.fechar(); }
    /* A foto sai com o viewer ainda no ar, pela janela do pid (como o
       popover): screencapture -l no Retina dá 2382×1526. */
    const pid = filho.pid;
    if (!pid) throw new Error('viewer sem pid para a foto da página');
    await fotoJanela(pid, destinoPng);
    return despejo;
  } finally {
    if (filho.pid) { try { process.kill(-filho.pid, 'SIGKILL'); } catch { /* já morto */ } }
    await dormir(500);
  }
}

/** @param {{base: string, userDataDir: string, runtimeDir: string}} iso */
function semear(iso) {
  const runtime = iso.runtimeDir;
  const vault = path.join(iso.base, 'vault-sintetico');
  const pastaCurso = path.join(iso.base, 'curso-sintetico');
  const fake = path.join(RAIZ, 'testes-fakes/fake-opencode.mjs');
  mkdirSync(vault, {recursive: true});
  mkdirSync(pastaCurso, {recursive: true});
  const sessao = path.join(runtime, `pi-${inicioSessao}.jsonl`);
  writeFileSync(sessao, '');
  writeFileSync(path.join(runtime, 'desk-ui.json'), JSON.stringify({sidebarWidth: 392}));
  writeFileSync(path.join(iso.userDataDir, 'config.json'), JSON.stringify({
    vaultPath: vault, runtimePath: runtime, opencodePath: fake,
    courses: [{id: CURSO_ID, name: NOME_CURSO, path: pastaCurso}],
  }, null, 1));
  return {runtime, sessao};
}

/** @param {{runtime: string, sessao: string}} paths @param {string} tema */
function escreverDeskTema(paths, tema) {
  writeFileSync(path.join(paths.runtime, 'desk.json'), JSON.stringify({
    courseStates: {[CURSO_ID]: {session: paths.sessao, sessions: [{path: paths.sessao, started: inicioSessao, preview: 'sessão'}]}},
    theme: tema === 'escuro' ? 'dark' : 'light',
    /* Dentro da área útil (Dock à esquerda encolhe o `workArea`): com
       x/y em 0 o `placeWindow` da fiel descarta os bounds e cai no
       tamanho adaptado (1190×763 com a Dock à esquerda); em 20/40 a
       janela mantém 1191×763, o mesmo viewport do porte. */
    bounds: {x: 20, y: 40, width: 1191, height: 763},
    uiLanguage: 'pt-BR', releaseNotesSeen: '1.5.3',
  }));
}

/**
 * Uma fase de um tema: popover (boot real, dump CDP + foto da janela) ou
 * página (boot DESK_TEST em 127.0.0.1, dump Helium + foto Helium).
 * @param {string} tema @param {'popover'|'pagina'} fase
 * @param {{base: string, userDataDir: string, runtimeDir: string}} iso
 * @param {{runtime: string, sessao: string}} paths
 * @returns {Promise<{url: string}>}
 */
async function fotografarTema(tema, fase, iso, paths) {
  escreverDeskTema(paths, tema);
  const porta = 20000 + Math.floor(Math.random() * 20000);
  const titulo = `Summa — ${NOME_CURSO}`;
  const env = ambienteIsolado(iso, {
    SUMMA_NATIVO_TEMA: tema,
    LANG: 'pt_BR.UTF-8', LC_ALL: 'pt_BR.UTF-8',
    PATH: process.env.PATH || '/usr/bin:/bin:/usr/local/bin',
    ...(fase === 'pagina' ? {DESK_TEST: '1', LEARNING_DESK_PHONE_HOST: '127.0.0.1'} : {}),
  });
  delete env.LEARNING_DESK_RUNTIME;
  const filho = lancarAppIsolado(iso, ELECTRON, [REF, ...argumentosElectronIsolados(iso), `--remote-debugging-port=${porta}`, '--lang=pt-BR'],
    {env, stdio: ['ignore', 'pipe', 'pipe']});
  let logErr = '';
  filho.stderr.on('data', (/** @type {Buffer} */ c) => { logErr += String(c); });
  filho.stdout.on('data', (/** @type {Buffer} */ c) => { logErr += String(c); });
  const saidaPopPng = path.join(SAIDA, `fiel-${tema}-popover.png`);
  const saidaPagPng = path.join(SAIDA, `fiel-${tema}-pagina.png`);
  let cliente = null;
  try {
    let wsUrl;
    try {
      wsUrl = await alvoCdp(porta, (a) => a.title === titulo);
    } catch (erroCdp) {
      throw new Error(`${erroCdp instanceof Error ? erroCdp.message : String(erroCdp)}; exit=${filho.exitCode}; logErr=${logErr.slice(-1500)}`);
    }
    cliente = clienteCdp(wsUrl);
    const esperar = async (/** @type {string} */ expr, /** @type {string} */ rotulo) => {
      const fim = Date.now() + 60000;
      while (Date.now() < fim) {
        if (filho.exitCode !== null) throw new Error(`Electron morreu (exit=${filho.exitCode}) esperando ${rotulo}; logErr=${logErr.slice(-800)}`);
        if (await cliente.ev(expr)) return true;
        await dormir(350);
      }
      throw new Error(`timeout esperando ${rotulo}; logErr=${logErr.slice(-500)}`);
    };
    await esperar(`!!document.querySelector('#phone-photo') && !document.querySelector('#phone-photo').hidden`, 'botão #phone-photo visível');
    exigirMateriaSintetica(String(await cliente.ev(`document.body.innerText`) || ''), NOME_CURSO);
    console.log(`[153-${tema}] guarda sintética OK (DOM isolado)`);
    await cliente.ev(`document.querySelector('#phone-photo').click()`);
    await esperar(`!!document.querySelector('#phone-qr svg')`, 'QR pintado no popover');
    const estado = String(await cliente.ev(`document.querySelector('#phone-state')?.textContent||''`) || '').trim();
    const status = /** @type {{url?: string, state?: string}} */ (await cliente.ev(`window.desk.phoneStatus()`));
    const url = String(status?.url || await cliente.ev(`document.querySelector('#phone-address')?.textContent||''`) || '').trim();
    console.log(`[153-${tema}] popover estado=${JSON.stringify(estado)} state=${status?.state} url=${url}`);
    if (!/^http:\/\//.test(url)) throw new Error(`URL do QR inválida: recebido ${JSON.stringify(url)}; esperado http://<endereço>:<porta>/<token>`);
    if (fase === 'popover') {
      /* Assentar a transição de entrada (@starting-style opacity 0 +
         transform) antes do despejo — mesmo repouso da sonda do porte. */
      await esperar(`(() => { const pop = document.querySelector('#phone-pop'); const e = pop ? getComputedStyle(pop) : null; return e && e.opacity === '1' && e.transform === 'none'; })()`, 'popover assentado (opacity 1, sem transform)');
      /** @type {{locale?: string, linhas?: unknown[]}} */
      const despejo = /** @type {{locale?: string, linhas?: unknown[]}} */ (await cliente.ev(`(${fonteDespejo})()`));
      if (!String(despejo.locale || '').startsWith('pt')) throw new Error(`locale da fiel ≠ pt-BR em ${tema}/${fase} (recebido: ${JSON.stringify(despejo.locale)}; despejo recusado)`);
      const destinoJson = path.join(SAIDA, `fiel-${tema}-popover.json`);
      writeFileSync(destinoJson, `${JSON.stringify(despejo, null, 2)}\n`);
      console.log(`[153-${tema}] estrutura popover: ${destinoJson} (${despejo.linhas?.length} linhas)`);
      const pid = filho.pid;
      if (!pid) throw new Error('processo Electron sem pid para os gestos');
      await fotoJanela(pid, saidaPopPng);
    } else {
      if (!url.startsWith('http://127.0.0.1:')) throw new Error(`URL da fase página fora do loopback: recebido ${JSON.stringify(url)}; esperado http://127.0.0.1:<porta>/<token>`);
      const despejoPag = await despejarEFotografarPagina(iso, url, path.join(iso.base, `viewer-${tema}`), saidaPagPng);
      writeFileSync(path.join(SAIDA, `fiel-${tema}-pagina.json`), `${JSON.stringify(despejoPag, null, 2)}\n`);
      console.log(`[153-${tema}] estrutura pagina (viewer): ${despejoPag.linhas?.length} linhas`);
    }
    return {url};
  } finally {
    cliente?.fechar();
    try { filho.kill('SIGKILL'); } catch { /* já morto */ }
    await dormir(500);
  }
}

async function principal() {
  if (!existsSync(path.join(REF, 'package.json'))) throw new Error(`cópia da fiel ausente: ${REF}/package.json esperado; recebido: sem o arquivo`);
  if (!existsSync(ELECTRON)) throw new Error(`Electron da fiel ausente: ${ELECTRON} esperado; recebido: sem o binário`);
  if (!existsSync(ELECTRON)) throw new Error(`Electron do viewer ausente: ${ELECTRON} esperado; recebido: sem o binário`);
  const iso = criarBaseIsolada('capturar-153-phonepar');
  const paths = semear(iso);
  escreverDeskTema(paths, 'claro');
  conferirSementeSintetica(iso.userDataDir, NOME_CURSO);
  console.log(`[isolamento] base=${iso.base} lan=${ENDERECO_LAN} (temporários, apagados no fim)`);
  mkdirSync(SAIDA, {recursive: true});
  try {
    for (const tema of TEMAS) {
      await fotografarTema(tema, 'popover', iso, paths);
      const {url} = await fotografarTema(tema, 'pagina', iso, paths);
      console.log(`[153-${tema}] página aberta de ${url}`);
    }
  } finally {
    const {rm} = await import('node:fs/promises');
    await rm(iso.base, {recursive: true, force: true});
    console.log('[isolamento] bases apagadas');
  }
}

principal().catch((erro) => {
  console.error(`ERRO capturar-153-phonepar: ${erro instanceof Error ? erro.message : String(erro)}`);
  process.exit(1);
});
