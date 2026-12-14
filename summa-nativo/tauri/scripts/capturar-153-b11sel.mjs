// @ts-check
/* B.11 fatia própria de seleção/tinta — prova na FIEL 1.5.3 isolada
   (cópia descartável da tag em ~/Library/Caches/summa-nativo/b11sel-prova,
   runtime e HOME isolados; LEARNING_DESK_RUNTIME sempre definido, lição
   da fatia 15). Gestos reais de ponteiro (CGEvent do `gestos.swift`:
   arrasto-seleção, clique no Citar, clique no Enviar, ⌘⇧N, digitação e
   Salvar), com o CDP só para ler o DOM (retângulos, rascunho, lista) —
   clique via CDP só como reserva nomeada quando o HID não pega.
   Livro de prova: (1) selecionar → Citar → rascunho com origem → envio;
   (2) anotação digitada salva, SIGKILL, reabertura do MESMO runtime e
   a anotação de novo na lista. Uso: node scripts/capturar-153-b11sel.mjs claro|escuro */
import {spawn, spawnSync} from 'node:child_process';
import {cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {homedir} from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

import {gerarPdfComOutline} from './gerar-pdf-outline-b11f15.mjs';
import {lancarAppIsolado, ambienteIsolado, argumentosElectronIsolados, criarBaseIsolada, exigirMateriaSintetica} from './isolamento-captura.mjs';

const RAIZ_PORT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CAPTURAS = path.join(RAIZ_PORT, 'capturas-prova-b11sel');
const BASE = path.join(homedir(), 'Library/Caches/summa-nativo/b11sel-prova');
const REF_DESK = path.join(BASE, 'ref153');
const FONTE_REF = '/tmp/summa-nativo-ref/desk';
const ELECTRON_BIN = path.join(REF_DESK, 'node_modules/electron/dist/Electron.app/Contents/MacOS/Electron');
const FAKE = path.join(RAIZ_PORT, 'testes-fakes/fake-opencode.mjs');
const GESTOS = path.join(RAIZ_PORT, 'scripts/gestos.bin');
const ATIVAR_APP = path.join(RAIZ_PORT, 'scripts/ativar-app.swift');
const PORTA_CDP = 9345;
const TEMA = process.argv[2] === 'escuro' ? 'escuro' : 'claro';
const TEMA_NOME = TEMA === 'escuro' ? 'dark' : 'light';
const APP_ROOT = path.join(BASE, `app-${TEMA}`);
const RUNTIME = path.join(APP_ROOT, 'runtime');
const HOME_PROVA = path.join(APP_ROOT, 'home');
const iso = criarBaseIsolada('capturar-153-b11sel');
const PDF_AULA = path.join(RUNTIME, 'curso-b1/livro-outline.pdf');
const OBSERVACAO = 'rever o teorema desta pagina';
const ORIGEM = '(livro-outline.pdf, p. 1)';

const esperar = (/** @type {number} */ ms) => new Promise((resolve) => setTimeout(resolve, ms));
const resumo = (/** @type {unknown} */ valor) => JSON.stringify(valor)?.slice(0, 500);

function prepararCopia() {
  if (existsSync(ELECTRON_BIN)) return;
  console.log(`cópia isolada da fiel não está pronta; copiando ${FONTE_REF} → ${REF_DESK} (uma vez)`);
  mkdirSync(BASE, {recursive: true});
  rmSync(REF_DESK, {recursive: true, force: true});
  cpSync(FONTE_REF, REF_DESK, {recursive: true});
  if (!existsSync(path.join(REF_DESK, 'node_modules/electron/dist/Electron.app'))) {
    const r = spawnSync('npm', ['ci', '--no-audit', '--no-fund'], {cwd: REF_DESK, stdio: 'inherit', timeout: 600000});
    if (r.status !== 0) throw new Error(`npm ci da cópia fiel falhou (${r.status})`);
    const install = path.join(REF_DESK, 'node_modules/electron/install.js');
    if (!existsSync(path.join(REF_DESK, 'node_modules/electron/dist/Electron.app')) && existsSync(install)) {
      const r2 = spawnSync(process.execPath, [install], {cwd: REF_DESK, stdio: 'inherit', timeout: 600000});
      if (r2.status !== 0) throw new Error(`electron/install.js da cópia fiel falhou (${r2.status})`);
    }
  }
  if (!existsSync(ELECTRON_BIN)) throw new Error(`Electron da cópia fiel não apareceu em ${ELECTRON_BIN}`);
}

function semearRuntime() {
  rmSync(RUNTIME, {recursive: true, force: true});
  rmSync(HOME_PROVA, {recursive: true, force: true});
  const curso = path.join(RUNTIME, 'curso-b1');
  mkdirSync(path.join(curso, 'material'), {recursive: true});
  mkdirSync(HOME_PROVA, {recursive: true});
  writeFileSync(PDF_AULA, gerarPdfComOutline());
  /* Semente no formato da fiel (o mesmo da fatia 15): o `validPdf` do
     host só aceita caminho da biblioteca varrida a partir do config. */
  writeFileSync(path.join(RUNTIME, 'config.json'), `${JSON.stringify({
    vaultPath: '', runtimePath: RUNTIME, piPath: '', claudePath: '', xournalPath: '',
    opencodePath: FAKE,
    courses: [{id: 'curso-b1', name: 'Curso B11 Sel', path: curso, color: '#graphite'}],
    hiddenCourses: [],
  }, null, 1)}\n`);
  /* A fiel lê desk.json (boot-host.mts): só tema/avisos ali, SEM pdfs —
     com pdfs no desk.json o renderer restaura o painel antes do
     initialData popular o `allowed` e o host recusa (err.pdf.pick,
     medido nas duas tentativas desta fatia). O painel abre pelo PDF
     preferido da biblioteca, como na fatia 15. O espelho em
     estado.json mantém o formato das fatias anteriores. */
  writeFileSync(path.join(RUNTIME, 'desk.json'), `${JSON.stringify({
    theme: TEMA_NOME, chatWidth: 390, pdfSplit: 0.5, passivityNotice: true,
    releaseNotesSeen: '1.5.3',
    /* Recaptura B.11 (padrão da fatia curta): bounds completos iguais aos
       do porte (1191×763 lógicos → 2382×1526 px), senão o par sai em
       tamanhos diferentes e o item não fecha no PARIDADE. */
    bounds: {x: 69, y: 49, width: 1191, height: 763},
  }, null, 1)}\n`);
  writeFileSync(path.join(RUNTIME, 'estado.json'), `${JSON.stringify({
    theme: TEMA_NOME, chatWidth: 390, pdfSplit: 0.5, passivityNotice: true,
    pdfs: [{
      path: PDF_AULA, page: 1, zoom: 1, rotation: 0, scrollX: 0, scrollY: 0, invert: false,
      cursoId: 'curso-b1',
    }],
    releaseNotesSeen: '1.5.3',
  }, null, 1)}\n`);
  /* Escopo virgem alinhado dos dois lados (impede a semente da B.7 no porte). */
  writeFileSync(path.join(RUNTIME, 'pdf-notes.json'), '{"curso-b1": []}\n');
}

/* ---- CDP mínimo (só leitura de DOM + reserva de clique nomeada) ---- */

class Cdp {
  /** @param {string} wsUrl */
  constructor(wsUrl) {
    this.wsUrl = wsUrl; this.id = 0;
    /** @type {Map<number, {res: (v: any) => void, rej: (e: Error) => void}>} */ this.pendentes = new Map();
    this.socket = null;
  }

  async conectar() {
    this.socket = new WebSocket(this.wsUrl);
    await new Promise((resolve, reject) => {
      this.socket.onopen = resolve; this.socket.onerror = reject;
    });
    this.socket.onmessage = (evento) => {
      const msg = JSON.parse(String(evento.data));
      if (!msg.id || !this.pendentes.has(msg.id)) return;
      const pendente = this.pendentes.get(msg.id);
      this.pendentes.delete(msg.id);
      if (msg.error) pendente.rej(new Error(JSON.stringify(msg.error)));
      else pendente.res(msg.result);
    };
  }

  /** @param {string} metodo @param {any} params */
  async enviar(metodo, params = {}) {
    const id = ++this.id;
    return new Promise((resolve, reject) => {
      this.pendentes.set(id, {res: resolve, rej: reject});
      this.socket.send(JSON.stringify({id, method: metodo, params}));
      setTimeout(() => {
        if (this.pendentes.delete(id)) reject(new Error(`CDP ${metodo} sem resposta`));
      }, 30000);
    });
  }

  /** @param {string} expressao */
  async avaliar(expressao) {
    const r = await this.enviar('Runtime.evaluate', {expression: expressao, returnByValue: true, awaitPromise: true});
    if (r?.exceptionDetails) throw new Error(r.exceptionDetails.text || 'exceção no CDP');
    return r?.result?.value;
  }

  fechar() { try { this.socket?.close(); } catch { /* já fechou */ } }
}

async function esperarAlvoCdp(/** @type {number} */ timeoutMs = 90000) {
  const fim = Date.now() + timeoutMs;
  while (Date.now() < fim) {
    try {
      const resposta = await fetch(`http://127.0.0.1:${PORTA_CDP}/json/list`);
      const alvos = await resposta.json();
      const pagina = alvos.find((a) => a.type === 'page' && a.webSocketDebuggerUrl);
      if (pagina) return pagina.webSocketDebuggerUrl;
    } catch { /* porta ainda não abriu */ }
    await esperar(800);
  }
  throw new Error('CDP da fiel isolada não abriu');
}

const EXPRESSAO_ESTADO = `(() => {
  const ret = (el) => { if (!el) return null; const r = el.getBoundingClientRect();
    return r.width > 0 ? {x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2),
      w: Math.round(r.width), h: Math.round(r.height)} : null; };
  const painel = [...document.querySelectorAll('.pdf-panel')]
    .find((p) => p.querySelector('.pdf-select')?.value?.includes('livro-outline.pdf'))
    || document.querySelector('.pdf-panel');
  const spans = [...(painel?.querySelectorAll('.pdf-page .textLayer span') ?? [])]
    .filter((s) => s.getBoundingClientRect().width > 0);
  let linha = null;
  if (spans.length) {
    const r0 = spans[0].getBoundingClientRect();
    const uniao = spans.filter((s) => Math.abs(s.getBoundingClientRect().y - r0.y) < 4)
      .reduce((acc, s) => { const r = s.getBoundingClientRect();
        return {left: Math.min(acc.left, r.left), top: Math.min(acc.top, r.top),
          right: Math.max(acc.right, r.right), bottom: Math.max(acc.bottom, r.bottom)}; },
        {left: r0.left, top: r0.top, right: r0.right, bottom: r0.bottom});
    linha = {x: Math.round((uniao.left + uniao.right) / 2), y: Math.round((uniao.top + uniao.bottom) / 2),
      w: Math.round(uniao.right - uniao.left), h: Math.round(uniao.bottom - uniao.top)};
  }
  const botao = document.querySelector('#quote-btn');
  const dialogo = document.querySelector('#study-notes-dialog');
  return {
    canvas: !!painel?.querySelector('.pdf-page canvas'),
    foco: document.hasFocus() ? (document.activeElement?.tagName || '?') : 'sem-foco-window',
    zoom: painel?.querySelector('.zoom-label')?.textContent?.trim() || '',
    innerW: window.innerWidth, innerH: window.innerHeight, linha,
    botao: botao && !botao.hidden ? ret(botao) : null,
    selecao: String(window.getSelection()?.toString() || '').replace(/\\s+/g, ' ').trim().slice(0, 160),
    draft: document.getElementById('composer-field')?.value || '',
    enviar: ret(document.querySelector('#send')),
    bolhas: [...document.querySelectorAll('#messages .message.user')]
      .map((b) => (b.textContent || '').replace(/\\s+/g, ' ').trim().slice(0, 200)),
    dialogoAberto: !!dialogo?.open,
    dialogoQuote: document.querySelector('#study-note-quote')?.value || '',
    notaValor: document.querySelector('#study-note-note')?.value || '',
    notaRect: ret(document.querySelector('#study-note-note')),
    salvarRect: ret(document.querySelector('#study-note-save')),
    usarRect: ret(document.querySelector('#study-note-use-selection')),
    itens: [...document.querySelectorAll('#study-notes-list .study-note-card')]
      .map((c) => (c.textContent || '').replace(/\\s+/g, ' ').trim().slice(0, 250)),
  };
})()`;

function lancarFiel() {
  const env = ambienteIsolado(iso, {});
  delete env.ELECTRON_RUN_AS_NODE;
  delete env.LEARNING_DESK_RUNTIME;
  env.LEARNING_DESK_RUNTIME = RUNTIME;
  env.LEARNING_DESK_DIR = REF_DESK;
  env.LEARNING_DESK_OPENCODE = FAKE;
  env.SUMMA_NATIVO_RUNTIME = RUNTIME;
  env.SUMMA_NATIVO_FAKE_OPENCODE = FAKE;
  env.SUMMA_NATIVO_TUTOR_FAKE = '1';
  env.FAKE_OPENCODE_LOG = path.join(RUNTIME, 'fake-serve.jsonl');
  env.SUMMA_DESK_SUPPRESS_FIRST_RUN = '1';
  /* Recaptura B.11: o idioma virgem da fiel vem do locale do sistema
     (en nesta máquina) e o do porte é pt-BR por default — o par saía
     com seed de idioma diferente dos dois lados. --lang=pt-BR alinha
     a semente fiel à do porte (só harness; o produto não muda). */
  const filho = lancarAppIsolado(iso, ELECTRON_BIN, [REF_DESK, ...argumentosElectronIsolados(iso), '--lang=pt-BR', `--remote-debugging-port=${PORTA_CDP}`], {
    detached: true, env, stdio: ['ignore', 'pipe', 'pipe'],
  });
  filho.stdout.on('data', (d) => process.stdout.write(`[153] ${d}`));
  filho.stderr.on('data', (d) => process.stdout.write(`[153!] ${d}`));
  filho.on('exit', (codigo, sinal) => console.log(`[153] saiu codigo=${codigo} sinal=${sinal}`));
  return filho;
}

async function derrubar(/** @type {any} */ filho, /** @type {boolean} */ sigkill = false) {
  try { process.kill(-filho.pid, sigkill ? 'SIGKILL' : 'SIGTERM'); }
  catch { try { filho.kill(sigkill ? 'SIGKILL' : 'SIGTERM'); } catch { /* já saiu */ } }
  await esperar(sigkill ? 1200 : 2500);
  const r = spawnSync('/usr/bin/pgrep', ['-P', String(filho.pid)], {encoding: 'utf8'});
  for (const pid of (r.stdout || '').split('\n').map(Number).filter((n) => n > 0)) {
    try { process.kill(pid, 'SIGKILL'); } catch { /* já saiu */ }
  }
  try { filho.kill('SIGKILL'); } catch { /* já saiu */ }
}

/** @param {number} pid @param {any[]} args */
function gestos(pid, args) {
  const r = spawnSync(GESTOS, [String(pid), ...args.map(String)], {encoding: 'utf8', timeout: 20000});
  if (r.status !== 0) throw new Error(`gestos ${args.join(' ')} falhou: ${r.stderr || r.stdout}`);
}

function janelaInfo(/** @type {number} */ pid) {
  /* CGWindowList via gestos (sem AppleEvents: negado ao pai desta prova). */
  const r = spawnSync(GESTOS, [String(pid), 'janela'], {encoding: 'utf8', timeout: 15000});
  const nums = (r.stdout || '').trim().split(/\s+/).map(Number);
  if (r.status !== 0 || nums.length !== 5 || !nums.every(Number.isFinite)) {
    throw new Error(`janela do pid ${pid} falhou: ${r.stdout} ${r.stderr || ''}`);
  }
  return {id: nums[0], x: nums[1], y: nums[2], w: nums[3], h: nums[4]};
}

function janelaGeo(/** @type {number} */ pid) {
  const info = janelaInfo(pid);
  return {x: info.x, y: info.y, w: info.w, h: info.h};
}

function fotografar(/** @type {number} */ pid, /** @type {string} */ nome) {
  /* Fatia curta: ativa o app antes da foto — janela oculta atrás de
     outras sai preta no screencapture (no porte WKWebView nem pinta). */
  try { spawnSync('swift', [ATIVAR_APP, String(pid)], {encoding: 'utf8', timeout: 30000}); } catch { /* helper indisponível */ }
  const info = janelaInfo(pid);
  const destino = path.join(CAPTURAS, nome);
  const r = spawnSync('/usr/sbin/screencapture', [`-l${info.id}`, '-o', destino], {encoding: 'utf8', timeout: 20000});
  if (r.status !== 0 || !existsSync(destino)) throw new Error(`screencapture ${nome} falhou: ${r.stderr || ''}`);
  console.log(`CAPTURA ${nome} (${info.w}x${info.h})`);
  return destino;
}

/** @param {any} ponto @param {number} innerW @param {number} innerH @param {number} pid */
function fracaoDe(ponto, innerW, innerH, pid) {
  const geo = janelaGeo(pid);
  const deslocY = geo.h - innerH;
  return {fx: (geo.x + ponto.x) / geo.w, fy: (geo.y + deslocY + ponto.y) / geo.h};
}

function clicarPonto(/** @type {number} */ pid, /** @type {any} */ ponto, /** @type {number} */ innerW, /** @type {number} */ innerH) {
  const {fx, fy} = fracaoDe(ponto, innerW, innerH, pid);
  gestos(pid, ['activate']);
  gestos(pid, ['drag', fx.toFixed(4), fy.toFixed(4), fx.toFixed(4), fy.toFixed(4), 'wait', '300']);
}

function arrastarSelecao(/** @type {number} */ pid, /** @type {any} */ linha, /** @type {number} */ innerW, /** @type {number} */ innerH) {
  const inicio = fracaoDe({x: linha.x - Math.round(linha.w * 0.48), y: linha.y}, innerW, innerH, pid);
  const fim = fracaoDe({x: linha.x + Math.round(linha.w * 0.48), y: linha.y}, innerW, innerH, pid);
  gestos(pid, ['activate']);
  gestos(pid, ['dragativado', inicio.fx.toFixed(4), inicio.fy.toFixed(4), fim.fx.toFixed(4), fim.fy.toFixed(4)]);
}

const vereditos = {selecao: false, citar: false, envio: false, tinta: false, reaberta: false};

class SessaoFiel {
  constructor(/** @type {any} */ filho) {
    this.filho = filho; this.pid = filho.pid; this.cdp = null;
  }

  async abrir() {
    const wsUrl = await esperarAlvoCdp(120000);
    this.cdp = new Cdp(wsUrl);
    await this.cdp.conectar();
    for (let volta = 0; volta < 120; volta++) {
      const achou = await this.cdp.avaliar(`document.body && document.body.textContent.includes('Curso B11 Sel')`).catch(() => false);
      if (achou) break;
      await esperar(500);
    }
    exigirMateriaSintetica(String(await this.cdp.avaliar(`document.body ? document.body.textContent : ''`).catch(() => '') ?? ''), 'Curso B11 Sel');
    /* O aviso de novidades cobre a janela: fecha por seletor ANTES de
       qualquer gesto/captura (mesma reserva nomeada da fatia 15). */
    for (let i = 0; i < 12; i += 1) {
      const fechou = await this.cdp.avaliar(
        `(() => { const b = document.querySelector('.release-notes-close');
           if (!b) return false; b.click(); return true; })()`);
      if (!fechou) break;
      await esperar(500);
    }
  }

  estado() { return this.cdp.avaliar(EXPRESSAO_ESTADO); }

  /** @param {(s: any) => boolean} predicado @param {number} timeoutMs @param {string} rotulo */
  async esperarCondicao(predicado, timeoutMs, rotulo) {
    const fim = Date.now() + timeoutMs;
    let ultimo = null;
    while (Date.now() < fim) {
      ultimo = await this.estado();
      if (predicado(ultimo)) return ultimo;
      await esperar(500);
    }
    throw new Error(`${rotulo}: condição não satisfeita em ${timeoutMs} ms; último estado: ${resumo(ultimo)}`);
  }

  /** Arrasto de seleção via CDP Input como reserva nomeada: o CGEvent
      HID não registrou seleção no Chromium/Electron (medido aqui);
      o Input do CDP posta down/move/up em coordenadas CSS do viewport. */
  async arrastarSelecaoViaCdp(/** @type {any} */ linha) {
    console.log('RESERVA CDP: arrasto de seleção via Input porque o HID não selecionou');
    const x1 = Math.max(5, Math.round(linha.x - linha.w * 0.48));
    const x2 = Math.round(linha.x + linha.w * 0.48);
    const y = Math.round(linha.y);
    const enviarMouse = (/** @type {string} */ tipo, /** @type {number} */ x, /** @type {number} */ yy, /** @type {number} */ buttons = 0) =>
      this.cdp.enviar('Input.dispatchMouseEvent', {type: tipo, x, y: yy, button: 'left', buttons, clickCount: tipo === 'mousePressed' ? 1 : 0});
    await enviarMouse('mouseMoved', x1, y);
    await enviarMouse('mousePressed', x1, y, 1);
    for (let i = 1; i <= 12; i += 1) {
      await enviarMouse('mouseMoved', Math.round(x1 + (x2 - x1) * (i / 12)), y, 1);
      await esperar(40);
    }
    await enviarMouse('mouseReleased', x2, y, 0);
  }

  /** @param {string} seletor @param {string} rotulo */
  async clicarReservaCdp(seletor, rotulo) {
    console.log(`RESERVA CDP: clique em ${rotulo} (${seletor}) porque o HID não pegou`);
    await this.cdp.avaliar(`document.querySelector(${JSON.stringify(seletor)})?.click(); 'ok'`);
  }

  fechar() { this.cdp?.fechar(); }
}

/** Repete o gesto HID até a condição do DOM valer; reserva CDP no fim. */
async function tentarAteCondicao(/** @type {SessaoFiel} */ sessao, /** @type {string} */ descricao,
  /** @type {(s: any) => boolean} */ predicado, /** @type {() => void} */ gesto,
  /** @type {number} */ timeoutMs = 45000, /** @type {{seletor: string, rotulo: string}|null} */ reserva = null) {
  const fim = Date.now() + timeoutMs;
  let tentativas = 0;
  while (Date.now() < fim) {
    gesto();
    tentativas += 1;
    try { return await sessao.esperarCondicao(predicado, 3000, descricao); }
    catch {
      const parcial = await sessao.estado().catch(() => null);
      console.log(`TENTATIVA ${descricao} #${tentativas}: selecao=${resumo(parcial?.selecao)} botao=${resumo(parcial?.botao)} foco=${resumo(parcial?.foco)}`);
    }
    if (reserva && tentativas >= 4 && Date.now() < fim - 6000) {
      await sessao.clicarReservaCdp(reserva.seletor, reserva.rotulo);
      try { return await sessao.esperarCondicao(predicado, 5000, descricao); }
      catch { /* segue tentando */ }
    }
  }
  try { fotografar(sessao.pid, `153-${TEMA}-diag-${descricao.replace(/\s+/g, '-')}.png`); } catch { /* diagnóstico */ }
  throw new Error(`${descricao}: condição não satisfeita após gestos (${tentativas} tentativas)`);
}

/** Seleciona a linha do título: HID primeiro; reserva CDP se não pegar. */
async function selecionarLinha(/** @type {SessaoFiel} */ sessao, /** @type {any} */ pronta) {
  const valeu = (/** @type {any} */ s) => !!s.botao && s.selecao.includes('Fundamentos');
  for (let rodada = 0; rodada < 3; rodada += 1) {
    arrastarSelecao(sessao.pid, pronta.linha, pronta.innerW, pronta.innerH);
    try { return await sessao.esperarCondicao(valeu, 3000, 'arrastar seleção (HID)'); }
    catch { console.log(`seleção HID rodada ${rodada + 1} sem pegar; tentando reserva CDP`); }
    await sessao.arrastarSelecaoViaCdp(pronta.linha);
    try { return await sessao.esperarCondicao(valeu, 3000, 'arrastar seleção (CDP)'); }
    catch { console.log(`seleção CDP rodada ${rodada + 1} sem pegar`); }
  }
  try { fotografar(sessao.pid, `153-${TEMA}-diag-selecao.png`); } catch { /* diagnóstico */ }
  throw new Error('arrastar seleção: nem HID nem CDP selecionaram a linha do título');
}

/** Clica o Citar relendo o retângulo a cada tentativa: um clique HID que
    erra o botão pequeno cai no texto e apaga a seleção (medido aqui), então
    a reserva refaz o arrasto via CDP e clica com mousePressed/Released do
    Input, que dispara o mousedown que captura a seleção (chat-quote.mjs:213). */
async function citarTexto(/** @type {SessaoFiel} */ sessao, /** @type {any} */ pronta) {
  for (let i = 0; i < 8; i += 1) {
    let atual = await sessao.estado();
    if (!atual.botao || !atual.selecao.includes('Fundamentos')) {
      console.log('RESERVA CDP: seleção perdida antes do Citar; refazendo o arrasto via Input');
      await sessao.arrastarSelecaoViaCdp(pronta.linha);
      atual = await sessao.esperarCondicao((s) => s.botao && s.selecao.includes('Fundamentos'), 8000, 'seleção refeita para o Citar');
    }
    if (i < 2) {
      clicarPonto(sessao.pid, atual.botao, atual.innerW, atual.innerH);
    } else {
      console.log('RESERVA CDP: clique no Citar via Input.dispatchMouseEvent no centro atual do botão');
      const cx = atual.botao.x; // ret() já devolve o centro do elemento
      const cy = atual.botao.y;
      await sessao.cdp.enviar('Input.dispatchMouseEvent', {type: 'mouseMoved', x: cx, y: cy, button: 'left', buttons: 0});
      await sessao.cdp.enviar('Input.dispatchMouseEvent', {type: 'mousePressed', x: cx, y: cy, button: 'left', buttons: 1, clickCount: 1});
      await esperar(120);
      await sessao.cdp.enviar('Input.dispatchMouseEvent', {type: 'mouseReleased', x: cx, y: cy, button: 'left', buttons: 0, clickCount: 1});
    }
    try { return await sessao.esperarCondicao((s) => s.draft.includes(ORIGEM), 3000, 'citar'); }
    catch { console.log(`citar tentativa ${i + 1} sem rascunho`); }
  }
  try { fotografar(sessao.pid, `153-${TEMA}-diag-citar.png`); } catch { /* diagnóstico */ }
  throw new Error('clicar Citar: rascunho não apareceu após refazer seleção e clicar (HID e CDP)');
}

async function abrirDialogoNotas(/** @type {SessaoFiel} */ sessao) {
  for (let i = 0; i < 3; i += 1) {
    gestos(sessao.pid, ['activate']);
    gestos(sessao.pid, ['cmdshift', '45']);
    try { return await sessao.esperarCondicao((s) => s.dialogoAberto, 7000, 'diálogo de anotações'); }
    catch { /* ⌘⇧N pode não ter pegado: tenta de novo (ainda fechado) */ }
  }
  throw new Error('diálogo de anotações não abriu após 3 ⌘⇧N');
}

async function boot1() {
  const filho = lancarFiel();
  const sessao = new SessaoFiel(filho);
  try {
    await sessao.abrir();
    const pronta = await sessao.esperarCondicao((s) => s.canvas && s.linha, 120000, 'leitor pronto');
    console.log(`PRONTA linha=${resumo(pronta.linha)} zoom=${pronta.zoom}`);
    await esperar(600);
    fotografar(sessao.pid, `153-${TEMA}-antes.png`);
    const selecionado = await selecionarLinha(sessao, pronta);
    console.log(`SELECAO botao=${resumo(selecionado.botao)} texto=${resumo(selecionado.selecao)}`);
    vereditos.selecao = true;
    fotografar(sessao.pid, `153-${TEMA}-selecao.png`);
    const citado = await citarTexto(sessao, pronta);
    console.log(`DRAFT ${resumo(citado.draft)}`);
    vereditos.citar = citado.draft.includes('Fundamentos') && citado.draft.includes('> ');
    fotografar(sessao.pid, `153-${TEMA}-citar.png`);
    const enviado = await tentarAteCondicao(sessao, 'clicar Enviar',
      (s) => s.bolhas.some((/** @type {string} */ b) => b.includes('Fundamentos')),
      () => clicarPonto(sessao.pid, citado.enviar || pronta.enviar, pronta.innerW, pronta.innerH), 45000,
      {seletor: '#send', rotulo: 'Enviar'});
    console.log(`ENVIOU bolhas=${resumo(enviado.bolhas)}`);
    vereditos.envio = true;
    await esperar(2000);
    fotografar(sessao.pid, `153-${TEMA}-enviado.png`);
    await selecionarLinha(sessao, pronta).catch(() => arrastarSelecao(sessao.pid, pronta.linha, pronta.innerW, pronta.innerH));
    await esperar(900);
    const dialogo = await abrirDialogoNotas(sessao);
    console.log(`DIALOGO quote=${resumo(dialogo.dialogoQuote)} itens=${resumo(dialogo.itens)}`);
    if (!dialogo.dialogoQuote.includes('Fundamentos') && dialogo.usarRect) {
      clicarPonto(sessao.pid, dialogo.usarRect, pronta.innerW, pronta.innerH);
      await esperar(800);
    }
    fotografar(sessao.pid, `153-${TEMA}-tinta-dialogo.png`);
    const fresco = await sessao.estado();
    const alvoNota = fresco.notaRect || dialogo.notaRect;
    clicarPonto(sessao.pid, alvoNota, pronta.innerW, pronta.innerH);
    gestos(sessao.pid, ['typekey', OBSERVACAO]);
    await esperar(400);
    const aposDigitar = await sessao.estado();
    if (!aposDigitar.notaValor.includes(OBSERVACAO)) {
      console.log('RESERVA CDP: digitar a observação via Input.insertText porque o typekey HID não entrou');
      await sessao.cdp.avaliar(`document.querySelector('#study-note-note')?.focus(); 'ok'`);
      await sessao.cdp.enviar('Input.insertText', {text: OBSERVACAO});
      await sessao.esperarCondicao((s) => s.notaValor.includes(OBSERVACAO), 8000, 'observação digitada (CDP)');
    }
    const alvoSalvar = (await sessao.estado()).salvarRect || dialogo.salvarRect;
    const salvo = await tentarAteCondicao(sessao, 'salvar anotação',
      (s) => s.itens.some((/** @type {string} */ item) => item.includes(OBSERVACAO)),
      () => clicarPonto(sessao.pid, alvoSalvar, pronta.innerW, pronta.innerH), 45000,
      {seletor: '#study-note-save', rotulo: 'Salvar'});
    console.log(`LISTA ${resumo(salvo.itens)}`);
    vereditos.tinta = true;
    fotografar(sessao.pid, `153-${TEMA}-tinta-salva.png`);
    const loja = readFileSync(path.join(RUNTIME, 'pdf-notes.json'), 'utf8');
    console.log(`LOJA ${loja.includes(OBSERVACAO) ? 'contém a anotação' : 'SEM a anotação'}: ${resumo(loja)}`);
    vereditos.tinta = vereditos.tinta && loja.includes(OBSERVACAO);
    sessao.fechar();
    await derrubar(filho, true);
    console.log('MORTO via SIGKILL (persistência posta à prova)');
  } catch (erro) {
    console.log(`BOOT1 FALHOU: ${erro instanceof Error ? erro.message : String(erro)}`);
    sessao.fechar();
    await derrubar(filho);
    throw erro;
  }
}

async function boot2() {
  const filho = lancarFiel();
  const sessao = new SessaoFiel(filho);
  try {
    await sessao.abrir();
    await sessao.esperarCondicao((s) => s.canvas && s.linha, 120000, 'leitor pronto (reabertura)');
    await abrirDialogoNotas(sessao);
    const lista = await sessao.esperarCondicao(
      (s) => s.itens.some((/** @type {string} */ item) => item.includes(OBSERVACAO)),
      60000, 'anotação reaberta');
    console.log(`REABERTA lista=${resumo(lista.itens)}`);
    vereditos.reaberta = true;
    fotografar(sessao.pid, `153-${TEMA}-tinta-reaberta.png`);
    sessao.fechar();
    await derrubar(filho);
  } catch (erro) {
    console.log(`BOOT2 FALHOU: ${erro instanceof Error ? erro.message : String(erro)}`);
    sessao.fechar();
    await derrubar(filho);
    vereditos.reaberta = false;
  }
}

function garantirGestosBin() {
  if (existsSync(GESTOS)) return;
  const fonte = path.join(RAIZ_PORT, 'scripts/gestos.swift');
  console.log('compilando gestos.bin de gestos.swift (uma vez)');
  const r = spawnSync('swiftc', ['-O', fonte, '-o', GESTOS], {encoding: 'utf8', timeout: 300000});
  if (r.status !== 0) throw new Error(`swiftc do gestos falhou: ${r.stderr || r.stdout}`);
}

async function principal() {
  mkdirSync(CAPTURAS, {recursive: true});
  garantirGestosBin();
  prepararCopia();
  semearRuntime();
  await boot1();
  await boot2();
  console.log(`RESULTADO ${TEMA} selecao=${vereditos.selecao ? 'ok' : 'FALHOU'} citar=${vereditos.citar ? 'ok' : 'FALHOU'} envio=${vereditos.envio ? 'ok' : 'FALHOU'} tinta=${vereditos.tinta ? 'ok' : 'FALHOU'} reaberta=${vereditos.reaberta ? 'ok' : 'FALHOU'}`);
  const tudoOk = Object.values(vereditos).every(Boolean);
  console.log(tudoOk ? `PROVA B11SEL 153 ${TEMA} APROVADA` : `PROVA B11SEL 153 ${TEMA} REPROVADA (ver marcos acima)`);
  process.exitCode = tudoOk ? 0 : 1;
}

principal().catch((erro) => { console.error(erro); process.exitCode = 1; });
