import {appendFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, writeFileSync} from 'node:fs';
import {join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {setTimeout as pausa} from 'node:timers/promises';
import {
  ambienteIsolado, argumentosElectronIsolados, conferirSementeSintetica, criarBaseIsolada,
  exigirMateriaSintetica, lancarAppIsolado,
} from '../../summa-nativo/tauri/scripts/isolamento-captura.mjs';
import {NOTA_MARKDOWN_SEMENTE, semearRuntimeNotaMarkdown} from '../../summa-nativo/tauri/scripts/semente-estado-travado.mjs';
import {cache, fecharJanela, memoria, processos, raizDoApp} from './linux.mjs';
import {lerBoot, medirPasso, passos} from './telas.mjs';

const launcher = fileURLToPath(new URL('./lancar.sh', import.meta.url));
const opencode = fileURLToPath(new URL('../../summa-nativo/tauri/testes-fakes/fake-opencode.mjs', import.meta.url));
const marcador = NOTA_MARKDOWN_SEMENTE.marcador;
const bounds = {x: 40, y: 30, width: 1600, height: 1020};
const porta = Number(process.env.BENCH_PORT || 29170);

async function aguardar(fn, objetivo, tempo = 30000) {
  const fim = Date.now() + tempo;
  do {
    const resultado = await fn();
    if (resultado) return resultado;
    await pausa(45);
  } while (Date.now() < fim);
  throw new Error(`Prazo excedido: ${objetivo}`);
}

function prepararPerfil(pasta, nome) {
  const iso = criarBaseIsolada(`benchmark-${nome}`, mkdtempSync(join(pasta, nome + '-')));
  semearRuntimeNotaMarkdown({raiz: iso.runtimeDir, tema: 'claro'});
  const configPath = join(iso.runtimeDir, 'config.json');
  const config = JSON.parse(readFileSync(configPath, 'utf8'));
  config.courses[0].color = '#666666';
  writeFileSync(configPath, JSON.stringify(config));
  mkdirSync(join(iso.base, 'xdg-runtime'), {mode: 0o700});
  const arquivo = join(iso.runtimeDir, 'estado.json');
  const estado = {...JSON.parse(readFileSync(arquivo, 'utf8')), bounds, uiLanguage: 'pt-BR',
    courseId: 'curso-notas', activeCourseId: 'curso-notas'};
  for (const nome of ['estado.json', 'desk.json']) {
    writeFileSync(join(iso.runtimeDir, nome), JSON.stringify(estado));
  }
  writeFileSync(join(iso.runtimeDir, 'janela-limites.json'), JSON.stringify(bounds));
  conferirSementeSintetica(iso.runtimeDir, marcador);
  return iso;
}

async function wd(rota, metodo = 'GET', corpo) {
  const resposta = await fetch(`http://127.0.0.1:${porta + 1}${rota}`, {
    method: metodo, signal: AbortSignal.timeout(20000),
    headers: {'Content-Type': 'application/json'},
    body: corpo ? JSON.stringify(corpo) : undefined,
  });
  const {value} = await resposta.json();
  if (!resposta.ok) throw new Error(`WebDriver ${rota}: ${value?.message}`);
  return value;
}

async function abrirWebDriver() {
  await aguardar(() => wd('/status').catch(() => null), 'tauri-driver');
  const {sessionId} = await wd('/session', 'POST', {
    capabilities: {alwaysMatch: {'tauri:options': {application: launcher}}},
  });
  return {
    eval: (expressao) => wd(`/session/${sessionId}/execute/async`, 'POST', {
      args: [], script: `const done=arguments[arguments.length-1];
        Promise.resolve().then(() => (${expressao})).then(value => done({value}), error => done({erro:String(error)}));`,
    }).then(({value, erro}) => {
      if (erro) throw new Error(erro);
      return value;
    }),
    close: () => wd(`/session/${sessionId}`, 'DELETE').catch(() => {}),
  };
}

async function abrirCDP() {
  const url = await aguardar(async () => {
    try {
      const lista = await (await fetch(`http://127.0.0.1:${porta}/json/list`, {signal: AbortSignal.timeout(500)})).json();
      return lista.find((alvo) => alvo.type === 'page' && /index\.html/.test(alvo.url))?.webSocketDebuggerUrl;
    } catch { return null; }
  }, 'página Summa no CDP');
  const ws = new WebSocket(url);
  await new Promise((ok, erro) => {
    ws.addEventListener('open', ok, {once: true});
    ws.addEventListener('error', erro, {once: true});
  });
  let ultimo = 0;
  const avaliar = (expression) => new Promise((ok, erro) => {
    const id = ++ultimo;
    const timer = setTimeout(() => { limpar(); erro(new Error('CDP sem resposta')); }, 12000);
    const limpar = () => { clearTimeout(timer); ws.removeEventListener('message', receber); };
    const receber = ({data}) => {
      const msg = JSON.parse(data);
      if (msg.id !== id) return;
      limpar();
      const falha = msg.error?.message ?? msg.result?.exceptionDetails?.exception?.description;
      if (falha) erro(new Error(falha));
      else ok(msg.result?.result?.value);
    };
    ws.addEventListener('message', receber);
    ws.send(JSON.stringify({id, method: 'Runtime.evaluate', params: {expression, returnByValue: true, awaitPromise: true}}));
  });
  return {eval: avaliar, close: () => ws.close()};
}

function lancar(iso, app, stamp, log) {
  const extra = {
    BENCH_STAMP: stamp, BENCH_APP: app.executavel, LANG: 'C.UTF-8', LANGUAGE: 'pt_BR',
    LEARNING_DESK_RUNTIME: iso.runtimeDir, LEARNING_DESK_OPENCODE: opencode,
    SUMMA_NATIVO_FAKE_OPENCODE: opencode, SUMMA_NATIVO_TUTOR_FAKE: '1', SUMMA_NATIVO_DEBUG: '0',
    XDG_CACHE_HOME: join(iso.base, 'cache'), XDG_RUNTIME_DIR: join(iso.base, 'xdg-runtime'),
  };
  const env = ambienteIsolado(iso, extra, {ambienteBase: Object.fromEntries(
    ['DISPLAY', 'XAUTHORITY', 'PATH', 'DBUS_SESSION_BUS_ADDRESS'].map((nome) => [nome, process.env[nome]]),
  )});
  const ehElectron = app.nome === 'electron';
  const args = ehElectron
    ? [...argumentosElectronIsolados(iso), `--remote-debugging-port=${porta}`, '--lang=pt-BR']
    : ['--port', String(porta + 1), '--native-port', String(porta + 2)];
  const child = lancarAppIsolado(iso, ehElectron ? launcher : 'tauri-driver', args,
    {env, detached: true, stdio: ['ignore', 'pipe', 'pipe'], exigirUserDataDir: ehElectron});
  for (const stream of [child.stdout, child.stderr]) stream.on('data', (dados) => appendFileSync(log, dados));
  return child;
}

async function sessao(app, iso, condicao, medirTelas) {
  const stamp = join(iso.base, 'inicio-' + condicao);
  const log = join(iso.base, condicao + '.log');
  let child, navegador;
  try {
    const paginas = cache(app.artefato, condicao === 'frio');
    child = lancar(iso, app, stamp, log);
    navegador = await (app.nome === 'electron' ? abrirCDP() : abrirWebDriver());
    const raiz = await aguardar(() => raizDoApp(child.pid, app.binario), 'processo do app');
    const boot = await aguardar(async () => {
      const amostra = await navegador.eval(`(${lerBoot})()`);
      return amostra?.interativo && amostra?.pintura && amostra?.curso ? amostra : null;
    }, 'marcas de startup da Mesa');
    exigirMateriaSintetica(boot.curso, marcador);
    const {largura, altura, escala, compositor} = boot;
    if (!compositor || escala !== 1) throw new Error('Mesa sem compositor ou escala diferente de 1');
    const inicio = Number(BigInt(readFileSync(stamp, 'utf8')) / 1000n) / 1000;
    const interativoMs = Math.round((boot.interativo - inicio) * 10) / 10;
    const pinturaMs = Math.round((boot.pintura - inicio) * 10) / 10;
    if (!(interativoMs > 0 && pinturaMs >= interativoMs)) throw new Error('Marcas de tempo inválidas');
    const amostra = {app: app.nome, condicao, paginas, largura, altura, escala, interativoMs, pinturaMs};
    if (medirTelas) {
      await pausa(Math.max(0, boot.pintura + 5000 - Date.now()));
      amostra.memoriaMesa = memoria(raiz, iso.base);
      amostra.passos = [];
      for (const passo of passos) {
        const ms = await navegador.eval(`(${medirPasso})(...${JSON.stringify(passo)})`);
        amostra.passos.push({origem: passo[0], destino: passo[1], ms});
        await pausa(200);
      }
      await pausa(4800);
      amostra.memoriaAposVisitas = memoria(raiz, iso.base);
    }
    fecharJanela(raiz);
    await aguardar(() => !raizDoApp(child.pid, app.binario), 'fechamento normal da janela', 5000);
    return amostra;
  } catch (erro) {
    console.error(`${app.nome} ${condicao}: ${erro.message}; log em ${log}`);
    throw erro;
  } finally {
    await navegador?.close();
    if (child?.pid) {
      const vivos = processos().filter(({sessao}) => sessao === child.pid);
      for (const {pid} of vivos) {
        try { process.kill(pid, 'SIGTERM'); } catch (erro) { if (erro.code !== 'ESRCH') throw erro; }
      }
      await aguardar(() => !processos().some(({sessao}) => sessao === child.pid), 'encerramento da sessão', 5000);
    }
  }
}

const [appRun, binarioTauri, pasta, contagem = '10'] = process.argv.slice(2);
if (!appRun || !binarioTauri || !pasta || !process.env.DISPLAY || !/^\d+$/.test(contagem) || Number(contagem) < 1) {
  throw new Error('Uso: node medir.mjs <squashfs-root/AppRun> <tauri-release> <pasta-saída-existente> [pares=10]');
}
const apps = [
  ...(appRun === '-' ? [] : [{nome: 'electron', executavel: realpathSync(appRun),
    binario: realpathSync(resolve(appRun, '../electron')), artefato: realpathSync(resolve(appRun, '..'))}]),
  ...(binarioTauri === '-' ? [] : [{nome: 'tauri', executavel: realpathSync(binarioTauri),
    binario: realpathSync(binarioTauri), artefato: realpathSync(binarioTauri)}]),
];
const destino = join(resolve(pasta), 'amostras.jsonl');
if (existsSync(destino) || !apps.length) throw new Error('Use uma pasta de saída nova e pelo menos um binário');
let geometria;
for (let rodada = 1; rodada <= Number(contagem); rodada++) {
  const ordem = rodada % 2 ? apps : [...apps].reverse();
  for (const app of ordem) {
    const iso = prepararPerfil(resolve(pasta), app.nome);
    for (const condicao of ['frio', 'morno']) {
      const amostra = await sessao(app, iso, condicao, condicao === 'morno');
      const atual = `${amostra.largura}x${amostra.altura}`;
      geometria ??= atual;
      if (atual !== geometria) throw new Error(`Dimensões diferentes: ${geometria} / ${atual}`);
      appendFileSync(destino, JSON.stringify({rodada, ...amostra}) + '\n');
      console.log(`${rodada} ${app.nome} ${condicao} ${atual}: ${amostra.interativoMs} ms`);
    }
  }
}
