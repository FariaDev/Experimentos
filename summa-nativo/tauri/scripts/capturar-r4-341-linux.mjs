import {execFileSync} from 'node:child_process';
import {mkdirSync, writeFileSync} from 'node:fs';
import path from 'node:path';
import {setTimeout as esperar} from 'node:timers/promises';
import {ClienteCdp, caminhoBinarioElectron} from './captura-cdp.mjs';
import {encerrarArvoreDoFilho} from './encerrar-arvore.mjs';
import {
  ambienteIsolado, argumentosElectronIsolados, conferirSementeSintetica,
  criarBaseIsolada, exigirMateriaSintetica, lancarAppIsolado,
} from './isolamento-captura.mjs';
import {INSTANTE_CONGELADO_MS, montarEstadoTravado} from './semente-estado-travado.mjs';
import {longStreamText} from '../testes-fakes/fake-opencode.mjs';

const [tema, desk, binario, saida, opcao] = process.argv.slice(2);
if (!['claro', 'escuro'].includes(tema) || !desk || !binario || !saida || (opcao && opcao !== '--esforco')) {
  throw new Error('Uso: capturar-r4-341-linux.mjs claro|escuro <desk 1.5.3> <binário Tauri> <saída> [--esforco]');
}
const fake = new URL('../testes-fakes/fake-opencode.mjs', import.meta.url).pathname;
const marcador = 'Estudo (B.1)';
const width = 1190;
const height = 731;
const medidas = {};
const processos = [];
const prompt = 'Mostre um stream longo.';
const fragmento = 'A ideia central é aplicar';
const fim = 'Fim da resposta longa do tutor.';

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
  const iso = criarBaseIsolada(`r4341-${lado}`);
  montarEstadoTravado('plano-congelado', {
    lado, raiz: iso.runtimeDir, tema, cursoId: 'curso-b1', nomeCurso: marcador,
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
    FAKE_OPENCODE_QUEUE_HOLD_MS: '3500', FAKE_OPENCODE_STREAM: 'long',
    FAKE_OPENCODE_STREAM_DELTAS: '24', FAKE_OPENCODE_STREAM_DELTA_MS: '850',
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
  return {lado: 'fiel', js: (expr) => cdp.avaliar(expr), pid: app.filho.pid, fechar: () => cdp.ws.close()};
}

async function abrirPorte() {
  const base = preparar('porte', 1240);
  const porta = (opcao ? 4461 : 4451) + (tema === 'escuro' ? 4 : 0);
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
  return {lado: 'porte', js: (expr) => chamar('POST', `${rota}/execute/sync`, {script: `return (${expr});`, args: []}),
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

const medir = `(() => {
  const caixa = (el) => {
    if (!el) return null;
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height || getComputedStyle(el).visibility === 'hidden') return null;
    return {rect: [r.x,r.y,r.width,r.height].map((n) => +n.toFixed(2)), texto: (el.innerText || '').trim().slice(0, 155),
      aria: el.getAttribute('aria-label'), estado: el.dataset?.state || null, classe: el.className};
  };
  const seletores = {coluna:'#sidebar', sessao:'#session-title', chip:'#model-indicator', modelo:'.mi-model',
    esforco:'.mi-level', conexao:'#status-dot', atividade:'#activity', pensando:'.work-mark[data-lamp="thinking"]', enviar:'#send',
    parar:'#stop', chat:'#messages', markdown:'#messages h2', bloco:'#messages .katex-display',
    inline:'#messages :not(.katex-display) > .katex', lista:'#messages ul', codigo:'#messages pre'};
  return {viewport:[innerWidth,innerHeight,devicePixelRatio], tema:document.documentElement.dataset.theme,
    visibilidade:document.visibilityState, erroModels:document.body.innerText.includes('r.models'),
    textoChat:document.querySelector('#messages')?.innerText, scroll:document.querySelector('#messages')?.scrollTop,
    katexBlocos:document.querySelectorAll('#messages .katex-display').length,
    katexInline:document.querySelectorAll('#messages :not(.katex-display) > .katex').length,
    elementos: Object.fromEntries(Object.entries(seletores).map(([k,s]) => [k,caixa(document.querySelector(s))]))};
})()`;

async function pronto(app) {
  await aguardar(`Mesa de ${app.lado}`, () => app.js(`document.body?.innerText.includes(${JSON.stringify(marcador)})`));
  exigirMateriaSintetica(await app.js('document.body.innerText'), marcador);
  await app.js(`[...document.querySelectorAll('button')].find((b) => b.innerText.trim() === 'Entendi' && b.offsetParent)?.click()`);
  await aguardar(`composer ${app.lado}`, () => app.js(`!!document.querySelector('#send:not([disabled])')`));
}

async function clicar(app, seletor) {
  const [x, y] = await app.js(`(() => {
    const r = document.querySelector(${JSON.stringify(seletor)}).getBoundingClientRect();
    return [Math.round(r.x + r.width / 2), Math.round(r.y + r.height / 2)];
  })()`);
  x11('xdotool', 'mousemove', '--window', app.id, String(x), String(y), 'click', '1');
}

async function escolherEsforco(app) {
  x11('xdotool', 'windowfocus', '--sync', app.id);
  await aguardar(`Tutor online ${app.lado}`, () => app.js("document.querySelector('#model-indicator')?.dataset.state === 'on'"));
  await clicar(app, '#model-indicator');
  const modelo = await aguardar(`modelo DeepSeek ${app.lado}`, () => app.js(`(() => {
    const row = [...document.querySelectorAll('#model-list [role="option"]')].find((el) => /DeepSeek.*Flash/i.test(el.innerText));
    if (!row) return null;
    row.scrollIntoView({block:'nearest'});
    return '#model-list [data-row="' + row.dataset.row + '"]';
  })()`));
  await clicar(app, modelo);
  const nivel = '#effort-strip [data-level="high"]';
  await aguardar(`nível Alto ${app.lado}`, () => app.js(`!!document.querySelector(${JSON.stringify(nivel)})`));
  if (await app.js("document.querySelector('#model-pop').hidden")) await clicar(app, '#model-indicator');
  await clicar(app, nivel);
  await aguardar(`esforço Alto ${app.lado}`, () => app.js("/alto/i.test(document.querySelector('#model-indicator .mi-level')?.innerText || '')"));
  if (!(await app.js("document.querySelector('#model-pop').hidden"))) await clicar(app, '#model-indicator');
}

async function enviar(app) {
  x11('xdotool', 'windowfocus', '--sync', app.id);
  await clicar(app, '#composer-field');
  x11('xdotool', 'type', '--clearmodifiers', '--delay', '0', prompt);
  await clicar(app, '#send');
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

mkdirSync(saida, {recursive: true});
const apps = [];
try {
  apps.push(await abrirFiel(), await abrirPorte());
  for (const [i, app] of apps.entries()) app.id = await posicionar(app, i === 0 ? 20 : 1240);
  await Promise.all(apps.map(pronto));
  if (opcao) for (const app of apps) await escolherEsforco(app);
  for (const app of apps) await enviar(app);
  x11('xdotool', 'mousemove', '1225', '15');
  let ultimo;
  const observar = (rotulo, criterio) => aguardar(rotulo, async () => {
    const dados = await Promise.all(apps.map((app) => app.js(medir)));
    ultimo = dados;
    return dados.every(criterio) && dados;
  }, 45000).catch((erro) => {
    writeFileSync(path.join(saida, `${tema}-diagnostico.json`), JSON.stringify(ultimo, null, 2) + '\n');
    throw erro;
  });
  const ativo = (d) => /Parar/i.test(d.elementos.parar?.texto || d.elementos.enviar?.aria || '');
  fotografar('pensando', apps, await observar('turno ativo nos dois antes do primeiro delta', (d) =>
    ativo(d) && !d.textoChat.includes(fragmento)));
  const tamanhoPrimeiroDelta = Math.ceil(longStreamText().length / 24);
  const prefixo = longStreamText().slice(0, tamanhoPrimeiroDelta).split('\n').filter(Boolean).at(-1).replace(/^- /, '');
  fotografar('streaming', apps, await observar('primeiro delta nos dois', (d) =>
    ativo(d) && d.textoChat.includes(fragmento) && d.textoChat.includes(prefixo) && !d.textoChat.includes('Passo 2')));
  if (opcao) {
    await observar('resposta parcial com fórmulas nos dois', (d) =>
      ativo(d) && d.textoChat.includes('Passo 5') && d.katexBlocos >= 4 && !d.textoChat.includes(fim));
    await esperar(250);
    const dados = await Promise.all(apps.map((app) => app.js(medir)));
    if (!dados.every((d) => ativo(d) && !d.textoChat.includes(fim))) throw new Error('Turno liquidado antes da foto parcial');
    fotografar('streaming-avancado', apps, dados);
  }
  await observar('fim e KaTeX nos dois', (d) => !ativo(d) && d.textoChat.includes(fim) && d.katexBlocos && d.katexInline);
  await Promise.all(apps.map((app) => app.js(`document.querySelector('#messages').scrollTop=0`)));
  await aguardar('topo da resposta', async () => (await Promise.all(apps.map((app) => app.js(medir)))).every((d) => d.scroll === 0));
  fotografar('concluido', apps, await Promise.all(apps.map((app) => app.js(medir))));
} finally {
  writeFileSync(path.join(saida, `${tema}-medidas.json`), JSON.stringify(medidas, null, 2) + '\n');
  await Promise.allSettled(apps.map((app) => app.fechar()));
  for (const {filho, lado, log} of processos) {
    if (process.exitCode || Object.keys(medidas).length !== (opcao ? 4 : 3)) {
      writeFileSync(path.join(saida, `${tema}-${lado}.log`), log);
    }
    await encerrarArvoreDoFilho(filho);
  }
}
