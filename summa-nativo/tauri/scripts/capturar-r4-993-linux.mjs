import {execFileSync} from 'node:child_process';
import {mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import path from 'node:path';
import {setTimeout as esperar} from 'node:timers/promises';
import {ClienteCdp, caminhoBinarioElectron} from './captura-cdp.mjs';
import {encerrarArvoreDoFilho} from './encerrar-arvore.mjs';
import {
  ambienteIsolado, argumentosElectronIsolados, conferirSementeSintetica,
  criarBaseIsolada, exigirMateriaSintetica, lancarAppIsolado,
} from './isolamento-captura.mjs';
import {INSTANTE_CONGELADO_MS, montarEstadoTravado} from './semente-estado-travado.mjs';
import {opcoesEstadoDosCartoes} from './capturar-par-cartoes.mjs';

const [tema, desk, binario, saida] = process.argv.slice(2);
if (!['claro', 'escuro'].includes(tema) || !desk || !binario || !saida) {
  throw new Error('Uso: capturar-r4-993-linux.mjs claro|escuro <desk 1.5.3> <binário Tauri> <saída>');
}
const fake = new URL('../testes-fakes/fake-opencode.mjs', import.meta.url).pathname;
const marcador = 'Estudo (B.1)';
const width = 1190;
const height = 731;
const medidas = {};
const processos = [];
const opcoes = opcoesEstadoDosCartoes();
const [nota, quiz, , dispensar] = opcoes.cartoes;
for (const card of [quiz, dispensar]) {
  card.state = {$: 'Card', answered: false, correct: false, dismissed: false, send: {$: 'SendState.NotSent'}, choice: ''};
  card.answer = {};
}
const peca = {
  kit: 'roteiro', titulo: 'Busca linear', arquivo: 'busca.js', linguagem: 'JavaScript',
  codigo: ['const vetor = [3, 1, 5];', 'const alvo = 5;'],
  entradas: {alvo: {valor: '5', rotulo: 'alvo'}},
  roteiro: '(k, e) => { const v = k.vetor("v", [3, 1, 5]); v.marcar(0, "atual"); k.linha(1, "Inicio"); v.marcar(2, "achado"); k.linha(2, "Encontrado"); }',
};
const chamadas = [
  {name: 'criar_atividade', input: {kind: 'atividade', title: 'Soma de teste', objective: 'Somar dois termos',
    alternativeMarkdown: 'Dois mais três resultam em cinco.',
    html: '<h2>Soma de teste</h2><p>2 + 3 = 5</p>', css: 'body{padding:16px}'}},
  {name: 'criar_peca', input: {...peca, alternativeMarkdown: 'Busca linear passo a passo.'}},
  {name: 'ver_peca', input: {peca, entradas: {alvo: '5'}, tema, largura: 800}},
];

async function aguardar(rotulo, fn, limite = 30000) {
  const inicio = Date.now();
  let ultimo;
  do {
    try {
      const valor = await fn();
      if (valor) return valor;
    } catch (erro) {
      ultimo = erro;
    }
    await esperar(70);
  } while (Date.now() - inicio < limite);
  throw new Error(rotulo, {cause: ultimo});
}

function preparar(lado, x) {
  const iso = criarBaseIsolada(`r4993-${lado}`);
  montarEstadoTravado('mesa-limpa', {
    ...opcoes, cartoes: [nota, quiz, dispensar], lado, raiz: iso.runtimeDir, tema, cursoId: 'curso-b1', nomeCurso: marcador,
    pastaCurso: 'curso-b1', opencodePath: fake, bounds: {x, y: 30, width, height},
    rotuloSessao: '15/12, 12:00', instanteMs: INSTANTE_CONGELADO_MS,
    estudo: {title: 'Lista de teste — limites', xopp: ''},
    sidechat: {passivityNotice: true, chatWidth: 390, pdfSplit: 0.5},
    extrasEstado: {passivityNotice: true},
  });
  conferirSementeSintetica(iso.runtimeDir, marcador);
  const ambienteBase = Object.fromEntries(Object.entries(process.env)
    .filter(([k]) => !/^(LEARNING_DESK_|SUMMA_|FAKE_OPENCODE_|DESK_TEST$|GDK_SCALE$|GDK_DPI_SCALE$)/.test(k)));
  const env = ambienteIsolado(iso, {
    LANG: 'pt_BR.UTF-8', LANGUAGE: 'pt_BR', GDK_BACKEND: 'x11',
    GDK_SCALE: '1', GDK_DPI_SCALE: '1', XDG_RUNTIME_DIR: iso.tmpDir,
    LEARNING_DESK_RUNTIME: iso.runtimeDir, LEARNING_DESK_OPENCODE: fake,
    FAKE_OPENCODE_LOG: path.join(iso.runtimeDir, 'fake.jsonl'),
    FAKE_OPENCODE_MCP_CALLS: JSON.stringify(chamadas),
    FAKE_OPENCODE_MCP_LOG: path.join(iso.runtimeDir, 'mcp.jsonl'),
    ...(lado === 'fiel' ? {LEARNING_DESK_OPENCODE_BASE: 'http://127.0.0.1:9'} : {
      LEARNING_DESK_LOCALE: 'pt-BR', SUMMA_NO_REDIRECT: '1',
      SUMMA_NATIVO_CASCA: '1', SUMMA_NATIVO_CASCA_DIR: iso.runtimeDir,
      SUMMA_NATIVO_TEMA: tema, SUMMA_NATIVO_TUTOR_FAKE: '1', SUMMA_NATIVO_FAKE_OPENCODE: fake,
    }),
  }, {ambienteBase});
  return {iso, env};
}

function lancar(lado, base, comando, args) {
  const filho = lancarAppIsolado(base.iso, comando, args, {env: base.env, stdio: ['ignore', 'pipe', 'pipe']});
  const registro = {filho, lado, log: ''};
  processos.push(registro);
  for (const canal of [filho.stdout, filho.stderr]) canal.on('data', (b) => { registro.log += b; });
  filho.on('error', (erro) => { registro.log += String(erro); });
  return registro;
}

async function abrirFiel() {
  const base = preparar('fiel', 20);
  const app = lancar('fiel', base, caminhoBinarioElectron(desk),
    [desk, ...argumentosElectronIsolados(base.iso), '--remote-debugging-port=0', '--lang=pt-BR', '--noerrdialogs']);
  const ws = await aguardar('porta CDP', () => app.log.match(/DevTools listening on (ws:\/\/\S+)/)?.[1]);
  const url = new URL(ws);
  const alvo = await aguardar('alvo CDP', async () =>
    (await fetch(`http://${url.host}/json/list`).then((r) => r.json())).find((p) => p.type === 'page'));
  const cdp = new ClienteCdp(alvo.webSocketDebuggerUrl);
  await cdp.conectar();
  return {lado: 'fiel', js: (expr) => cdp.avaliar(expr), pid: app.filho.pid, runtime: base.iso.runtimeDir, fechar: () => cdp.ws.close()};
}

async function abrirPorte() {
  const base = preparar('porte', 1240);
  const porta = 4481 + (tema === 'escuro' ? 4 : 0);
  lancar('porte', base, 'tauri-driver', ['--port', String(porta), '--native-port', String(porta + 1)]);
  async function chamar(method, rota, corpo) {
    const r = await fetch(`http://127.0.0.1:${porta}${rota}`, {
      method, headers: {'Content-Type': 'application/json'},
      body: corpo === undefined ? undefined : JSON.stringify(corpo),
    });
    const json = await r.json();
    if (!r.ok) throw new Error(JSON.stringify(json));
    return json.value;
  }
  await aguardar('WebDriver', () => chamar('GET', '/status'));
  const {sessionId} = await chamar('POST', '/session', {capabilities: {alwaysMatch: {'tauri:options': {application: binario}}}});
  const rota = `/session/${sessionId}`;
  return {lado: 'porte', runtime: base.iso.runtimeDir, js: (expr) => chamar('POST', `${rota}/execute/sync`, {script: `return (${expr});`, args: []}),
    fechar: () => chamar('DELETE', rota)};
}

const x11 = (cmd, ...args) => execFileSync(cmd, args, {encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe']});

function janela(id) {
  const info = x11('xwininfo', '-id', id);
  const valor = (rotulo) => Number(info.match(new RegExp(`${rotulo}:\\s*(-?\\d+)`))?.[1]);
  return {id, mapeada: info.includes('IsViewable'), x: valor('Absolute upper-left X'), y: valor('Absolute upper-left Y'),
    width: valor('Width'), height: valor('Height')};
}

async function posicionar(app, x) {
  const id = await aguardar(`janela mapeada ${app.lado}`, () => {
    const ids = x11('xdotool', 'search', '--onlyvisible', '--class', app.lado === 'fiel' ? 'summa' : 'summa-nativo-tauri').trim().split('\n');
    return ids.find((id) => {
      const j = janela(id);
      if (!j.mapeada || j.width < 900 || j.height < 650) return false;
      if (!app.pid) return true;
      return x11('xdotool', 'getwindowpid', id).trim() === String(app.pid);
    });
  });
  x11('xdotool', 'windowsize', '--sync', id, String(width), String(height));
  x11('xdotool', 'windowmove', id, String(x), '30');
  await aguardar(`geometria ${app.lado}`, async () =>
    JSON.stringify(await app.js('[innerWidth, innerHeight, devicePixelRatio]')) === JSON.stringify([width, height, 1]));
  return id;
}

function fotografar(etapa, apps, dados) {
  const janelas = apps.map((app) => janela(app.id));
  if (janelas.some((j) => !j.mapeada || j.width !== width || j.height !== height)
    || janelas[0].x + width > janelas[1].x || dados.some((d) => d.visibilidade !== 'visible')) {
    throw new Error(`Janelas inválidas: ${JSON.stringify(janelas)}`);
  }
  const raiz = path.join(saida, `${tema}-${etapa}-x11.png`);
  x11('import', '-window', 'root', raiz);
  for (const [i, app] of apps.entries()) {
    const j = janelas[i];
    x11('convert', raiz, '-crop', `${width}x${height}+${j.x}+${j.y}`, '+repage',
      path.join(saida, `${tema}-${etapa}-${app.lado}.png`));
  }
  medidas[etapa] = Object.fromEntries(apps.map((app, i) => [app.lado, {...dados[i], janela: janelas[i]}]));
  console.log(tema, etapa, JSON.stringify(janelas));
}

const q = JSON.stringify;
const cardSelector = (card) => `[data-tool="${card.id}"]`;
async function focar(app, seletor) {
  await aguardar(`${app.lado}: ${seletor}`, () => app.js(`!!document.querySelector(${q(seletor)})?.getClientRects().length`), 15000);
  await app.js(`document.querySelector(${q(seletor)}).scrollIntoView({block:'center'})`);
}
async function clicar(app, seletor) {
  await focar(app, seletor);
  x11('xdotool', 'windowfocus', '--sync', app.id);
  const ponto = await app.js(`(() => {
    const el = document.querySelector(${q(seletor)});
    const r = el.getBoundingClientRect();
    const x = Math.round(r.x + r.width / 2), y = Math.round(r.y + r.height / 2);
    if (!el.contains(document.elementFromPoint(x,y))) return {x,y,hit:document.elementFromPoint(x,y)?.outerHTML.slice(0,160)};
    return [x,y];
  })()`);
  if (!Array.isArray(ponto)) throw new Error(`${app.lado}: clique encoberto (${seletor}): ${JSON.stringify(ponto)}`);
  const [x,y] = ponto;
  x11('xdotool', 'mousemove', '--window', app.id, String(x), String(y), 'click', '1');
}
async function retratar(etapa, alvo) {
  const seletor = (app) => typeof alvo === 'string' ? alvo : alvo[app.lado];
  await Promise.all(apps.map((app) => focar(app, seletor(app))));
  x11('xdotool', 'mousemove', '1225', '15');
  await esperar(400);
  const dados = await Promise.all(apps.map((app) => app.js(`(() => {
    const caixa = (el) => {
      const r = el.getBoundingClientRect();
      return {classe: el.className, rect: [r.x,r.y,r.width,r.height].map((v) => +v.toFixed(2)),
        texto: el.innerText?.trim().slice(0,400), aria: el.getAttribute('aria-label'),
        estado: el.dataset.state, src: el.getAttribute('src')?.split(/[?#]/)[0]?.replace(/^data:.*/, 'data:'),
        natural: el instanceof HTMLImageElement ? [el.naturalWidth, el.naturalHeight] : undefined};
    };
    const root = document.querySelector(${q(seletor(app))});
    return {viewport:[innerWidth, innerHeight, devicePixelRatio], visibilidade:document.visibilityState,
      tema:document.documentElement.dataset.theme, scroll:document.querySelector('#messages')?.scrollTop,
      alvo: caixa(root), elementos: Array.from(root.querySelectorAll('button, iframe, .quiz-card, .activity-card, .activity-stage, .activity-status, .activity-error, img'))
        .filter((el) => el.getClientRects().length).map(caixa)};
  })()`)));
  fotografar(etapa, apps, dados);
}

async function mcp(app, indice, pedido) {
  await aguardar(`Tutor pronto ${app.lado}`, () => app.js(`!!document.querySelector('#send:not([disabled])')`));
  await clicar(app, '#composer-field');
  x11('xdotool', 'type', '--clearmodifiers', '--delay', '0', pedido);
  await clicar(app, '#send');
  const registro = await aguardar(`MCP ${chamadas[indice].name} ${app.lado}`, () => {
    const linhas = readFileSync(path.join(app.runtime, 'mcp.jsonl'), 'utf8').trim().split('\n');
    return linhas[indice] && JSON.parse(linhas[indice]);
  }, 60000);
  if (registro.name !== chamadas[indice].name) throw new Error(JSON.stringify(registro));
  return registro;
}
async function gesto(etapa, card, acao, resultado) {
  const s = cardSelector(card);
  await retratar(`${etapa}-antes`, s);
  for (const app of apps) await clicar(app, `${s} ${acao}`);
  await Promise.all(apps.map((app) => aguardar(`${etapa} ${app.lado}`, () =>
    app.js(`!!document.querySelector(${q(`${s} ${resultado}`)})`), 18000)));
  await retratar(`${etapa}-depois`, s);
}

async function quadro(nome, titulo) {
  const base = `[data-par993="${nome}"]`;
  const alvos = {};
  for (const app of apps) {
    const achou = await aguardar(`cartão ${nome} ${app.lado}`, () => app.js(`(() => {
      const card = [...document.querySelectorAll('#messages .activity-card')].find(
        (el) => el.querySelector('.activity-title')?.textContent.includes(${q(titulo)}));
      if (!card) return false;
      card.dataset.par993 = ${q(nome)};
      return true;
    })()`), 6000).catch(() => false);
    alvos[app.lado] = achou ? base : '#messages';
    if (!achou) {
      console.error(`Cartão ${nome} ausente no chat (${app.lado})`);
      await app.js("document.querySelector('#messages').scrollTop = document.querySelector('#messages').scrollHeight");
      continue;
    }
  }
  const etapa = nome === 'criar_atividade' ? 'atividade' : 'peca';
  await retratar(`${etapa}-chat`, alvos);
  for (const app of apps.filter((app) => alvos[app.lado] === base)) {
    const abrir = base + ' button[data-act="open"]:not([hidden])';
    if (await app.js(`!!document.querySelector(${q(abrir)})?.getClientRects().length`)) await clicar(app, abrir);
    await aguardar(`iframe ${nome} ${app.lado}`, () => app.js(`document.querySelector(${q(base)})?.dataset.state === 'ready'`), 8000).catch((erro) => console.error(erro.message));
  }
  await retratar(`${etapa}-aberta`, alvos);
  for (const app of apps) {
    if (!await app.js("!!document.querySelector('.activity-fullscreen')")) continue;
    x11('xdotool', 'windowfocus', '--sync', app.id);
    x11('xdotool', 'key', 'Escape');
    await aguardar(`fechar quadro ${app.lado}`, () => app.js("!document.querySelector('.activity-fullscreen')"), 5000);
  }
}

async function iframePeca() {
  for (const app of apps) {
    await app.js(`(async () => {
      const {items} = await window.desk.activityList();
      const item = items.find((a) => a.title === 'Busca linear');
      if (!item) throw Error('Peça publicada não consta na loja');
      await window.desk.activityRead({id:item.id, version:item.version, scopeRef:item.scopeRef});
      const frame = document.createElement('iframe');
      frame.id = 'par993-peca';
      frame.setAttribute('sandbox', 'allow-scripts');
      frame.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;border:0;z-index:2147483647';
      frame.src = 'mesa-activity://' + item.id + '--v' + item.version + '/index.html?theme=' + document.documentElement.dataset.theme;
      document.body.append(frame);
      return true;
    })()`);
  }
  await esperar(1400);
  await retratar('peca-iframe', '#par993-peca');
  for (const app of apps) await app.js("!!document.querySelector('#par993-peca')?.remove()");
}

mkdirSync(saida, {recursive: true});
const apps = [];
const retornos = {};
try {
  apps.push(await abrirFiel(), await abrirPorte());
  for (const [i, app] of apps.entries()) {
    app.id = await posicionar(app, i === 0 ? 20 : 1240);
    await aguardar(`Mesa ${app.lado}`, () => app.js(`document.body?.innerText.includes(${q(marcador)})`));
    exigirMateriaSintetica(await app.js('document.body.innerText'), marcador);
    await app.js(`[...document.querySelectorAll('button')].find((b) => b.innerText.trim() === 'Entendi' && b.offsetParent)?.click()`);
  }
  const falhas = [];
  async function etapa(fn) {
    try { await fn(); } catch (erro) { falhas.push(erro); console.error(erro.message); }
  }
  await etapa(() => gesto('responder', quiz, '[data-card-key="option-2"]', '.quiz-verdict'));
  await etapa(() => gesto('dispensar', dispensar, '.quiz-skip', '.quiz-dismissed'));
  await etapa(() => gesto('guardar-nota', nota, '.note-save', '.note-status.quiz-sent'));
  for (let i = 0; i < chamadas.length; i++) {
    const nome = chamadas[i].name;
    retornos[nome] = {};
    for (const app of apps) await etapa(async () => {
      const {result, images} = await mcp(app, i, ['Mostre uma soma.', 'Mostre a busca.', 'Inspecione a busca.'][i]);
      retornos[nome][app.lado] = {result, imagens: images?.length || 0};
      console.log(nome, app.lado, result);
      if (images?.[0]?.mimeType === 'image/png') {
        writeFileSync(path.join(saida, `${tema}-folha-${app.lado}.png`), Buffer.from(images[0].data, 'base64'));
        app.folha = images[0].data;
      }
    });
    if (i < 2) await etapa(() => quadro(nome, i === 0 ? 'Soma de teste' : 'Busca linear'));
  }
  await etapa(() => gesto('concluir', quiz, '.quiz-conclude', '.quiz-sent'));
  await etapa(iframePeca);
  if (apps.some((app) => app.folha)) {
    for (const app of apps.filter((app) => app.folha)) await app.js(`(() => {
      const capa = document.createElement('div');
      capa.id = 'par993-folha';
      capa.style.cssText = 'position:fixed;inset:0;z-index:2147483647;background:#808080;overflow:auto';
      const img = document.createElement('img');
      img.style.cssText = 'display:block;width:auto;height:auto';
      img.src = 'data:image/png;base64,${app.folha}';
      capa.append(img);
      document.body.append(capa);
    })()`);
    await retratar('piece-inspect', Object.fromEntries(apps.map((app) => [app.lado, app.folha ? '#par993-folha' : '#messages'])));
  }
  if (falhas.length || !apps.every((app) => app.folha)) process.exitCode = 1;
} finally {
  writeFileSync(path.join(saida, `${tema}-medidas.json`), JSON.stringify(medidas, null, 2) + '\n');
  writeFileSync(path.join(saida, `${tema}-mcp.json`), JSON.stringify(retornos, null, 2) + '\n');
  await Promise.allSettled(apps.map((app) => app.fechar()));
  for (const {filho, lado, log} of processos) {
    writeFileSync(path.join(saida, `${tema}-${lado}.log`), log);
    await encerrarArvoreDoFilho(filho);
  }
}
