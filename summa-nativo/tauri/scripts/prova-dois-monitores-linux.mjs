// @ts-check
/* Prova de CI (Linux/X11 com Xvfb e dois monitores RandR) da posição da
   janela principal do porte: para cada cenário cria uma base isolada
   (isolamento-captura.mjs) com curso sintético e bounds em estado.json,
   abre o binário do porte, lê a posição real via xdotool/xwininfo e
   compara, com tolerância 0 px, com a regra pura do `placeWindow` da 1.5.3
   (geometria-dois-monitores.mjs, desk/lib.cjs:64-77). Sem WM no Xvfb a
   medição é exata; a moldura do WM, se houver, entra no relatório.
   Uso: node scripts/prova-dois-monitores-linux.mjs --binario <binário> */

import {execFileSync} from 'node:child_process';
import {existsSync, mkdirSync, writeFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

import {
  ambienteIsolado, conferirSementeSintetica, criarBaseIsolada, lancarAppIsolado,
} from './isolamento-captura.mjs';
import {
  CENARIOS_DOIS_MONITORES, interpretarListaXrandr, placeWindow,
} from './geometria-dois-monitores.mjs';

const MARCADOR_SINTETICO = 'Curso sintético dois monitores';
const CURSO_ID = 'dois-monitores';
const FAKE_OPENCODE = fileURLToPath(new URL('../testes-fakes/fake-opencode.mjs', import.meta.url));
const LAYOUT_ESPERADO = '2 monitores RandR com primário 1920x1080 em (0,0) e segundo 1280x800 em (1920,0)';

/** @typedef {{x: number, y: number, width: number, height: number}} Retangulo */
/** @typedef {{nome: string, primario: boolean, area: Retangulo}} MonitorLido */
/** @typedef {{x: number, y: number, width: number, height: number, mapState: string}} GeometriaJanela */

/** @param {number} ms @returns {Promise<void>} */
const esperar = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** @param {string[]} argv @returns {{binario: string}} */
function lerArgumentos(argv) {
  const indice = argv.indexOf('--binario');
  const valor = indice >= 0 ? argv[indice + 1] : undefined;
  if (!valor || valor.startsWith('--')) {
    throw new Error(`prova-dois-monitores-linux: recebido --binario=${JSON.stringify(valor ?? null)} (argv ${JSON.stringify(argv)}); esperado --binario <caminho do binário do porte>.`);
  }
  const binario = path.resolve(valor);
  if (!existsSync(binario)) {
    throw new Error(`prova-dois-monitores-linux: recebido binário ${JSON.stringify(binario)}; esperado arquivo existente do porte compilado.`);
  }
  return {binario};
}

/**
 * Curso sintético mínimo + bounds do cenário no estado.json do porte.
 * @param {string} runtime
 * @param {Retangulo} bounds
 * @returns {void}
 */
function prepararBaseDaProva(runtime, bounds) {
  const pastaCurso = path.join(runtime, CURSO_ID);
  mkdirSync(pastaCurso, {recursive: true});
  const estado = {
    courseId: CURSO_ID, activeCourseId: CURSO_ID, bounds,
    theme: 'light', uiLanguage: 'pt-BR', releaseNotesSeen: '1.5.3', passivityNotice: true,
  };
  writeFileSync(path.join(runtime, 'config.json'), JSON.stringify({
    vaultPath: runtime, runtimePath: runtime, opencodePath: FAKE_OPENCODE,
    courses: [{id: CURSO_ID, name: MARCADOR_SINTETICO, path: pastaCurso, color: '#4a4a4a'}],
  }));
  writeFileSync(path.join(runtime, 'estado.json'), JSON.stringify(estado));
  writeFileSync(path.join(runtime, 'desk.json'), JSON.stringify(estado));
  conferirSementeSintetica(runtime, MARCADOR_SINTETICO);
}

/** @returns {MonitorLido[]} */
function lerMonitoresDoDisplay() {
  const bruto = execFileSync('xrandr', ['--listmonitors'], {encoding: 'utf8'});
  const monitores = interpretarListaXrandr(bruto);
  const primario = monitores.find((m) => m.primario);
  const segundo = monitores.find((m) => !m.primario);
  const layoutOk = monitores.length === 2 && primario && segundo
    && primario.area.x === 0 && primario.area.y === 0
    && primario.area.width === 1920 && primario.area.height === 1080
    && segundo.area.x === 1920 && segundo.area.y === 0
    && segundo.area.width === 1280 && segundo.area.height === 800;
  if (!layoutOk) {
    throw new Error(`prova-dois-monitores-linux: xrandr --listmonitors recebido ${JSON.stringify(monitores)} (bruto ${JSON.stringify(bruto)}); esperado ${LAYOUT_ESPERADO}.`);
  }
  return monitores;
}

/**
 * @param {MonitorLido[]} monitores
 * @returns {{id: string, workArea: Retangulo}[]}
 */
function telasParaPlaceWindow(monitores) {
  return monitores.map((monitor) => ({id: monitor.nome, workArea: monitor.area}));
}

/**
 * @param {string} id
 * @returns {GeometriaJanela}
 */
function lerGeometriaDaJanela(id) {
  const texto = execFileSync('xwininfo', ['-id', id], {encoding: 'utf8'});
  /** @param {RegExp} re @param {string} campo @returns {number} */
  const numero = (re, campo) => {
    const achado = re.exec(texto);
    if (!achado) {
      throw new Error(`prova-dois-monitores-linux: xwininfo -id ${id} recebido sem ${campo} (${JSON.stringify(texto.slice(0, 200))}); esperado saída completa do xwininfo.`);
    }
    return Number(achado[1]);
  };
  return {
    x: numero(/Absolute upper-left X:\s+(-?\d+)/, 'Absolute upper-left X'),
    y: numero(/Absolute upper-left Y:\s+(-?\d+)/, 'Absolute upper-left Y'),
    width: numero(/^\s*Width:\s+(\d+)/m, 'Width'),
    height: numero(/^\s*Height:\s+(\d+)/m, 'Height'),
    mapState: /Map State:\s+(\S+)/.exec(texto)?.[1] ?? 'desconhecido',
  };
}

/**
 * @param {number} pid
 * @returns {string | null}
 */
function procurarJanelaVisivel(pid) {
  let saida = '';
  try {
    saida = execFileSync('xdotool', ['search', '--onlyvisible', '--pid', String(pid)], {
      encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'],
    });
  } catch {
    return null;
  }
  const ids = saida.split(/\s+/).filter(Boolean);
  if (ids.length <= 1) return ids[0] ?? null;
  let melhor = ids[0];
  let areaMelhor = -1;
  for (const id of ids) {
    try {
      const geometria = lerGeometriaDaJanela(id);
      const area = geometria.width * geometria.height;
      if (geometria.mapState === 'IsViewable' && area > areaMelhor) {
        areaMelhor = area;
        melhor = id;
      }
    } catch {
      /* janela auxiliar sem geometria completa: ignora */
    }
  }
  return areaMelhor >= 0 ? melhor : ids[0];
}

/** @returns {{presente: boolean, nome: string | null}} */
function lerGerenciadorDeJanelas() {
  try {
    const check = execFileSync('xprop', ['-root', '_NET_SUPPORTING_WM_CHECK'], {encoding: 'utf8'});
    const id = /window id # (0x[0-9a-f]+)/i.exec(check)?.[1];
    if (!id) return {presente: false, nome: null};
    const nome = execFileSync('xprop', ['-id', id, '_NET_WM_NAME'], {encoding: 'utf8'}).trim();
    return {presente: true, nome};
  } catch {
    return {presente: false, nome: null};
  }
}

/** @param {string} wid @returns {{esquerda: number, direita: number, topo: number, base: number} | null} */
function lerMolduraDoWm(wid) {
  try {
    const texto = execFileSync('xprop', ['-id', wid, '_NET_FRAME_EXTENTS'], {encoding: 'utf8'});
    const achado = /=\s*(\d+),\s*(\d+),\s*(\d+),\s*(\d+)/.exec(texto);
    if (!achado) return null;
    return {
      esquerda: Number(achado[1]), direita: Number(achado[2]),
      topo: Number(achado[3]), base: Number(achado[4]),
    };
  } catch {
    return null;
  }
}

/**
 * @param {import('node:child_process').ChildProcess} filho
 * @param {() => string} lerLog
 * @param {() => Error | null} lerErroSpawn
 * @returns {Promise<string>}
 */
async function aguardarColocada(filho, lerLog, lerErroSpawn) {
  const limite = Date.now() + 45000;
  while (Date.now() < limite) {
    const erro = lerErroSpawn();
    if (erro) throw erro;
    const log = lerLog();
    const linha = /\[casca-janela\] colocada x=-?\d+ y=-?\d+[^\n]*/.exec(log)?.[0];
    if (linha) return linha;
    if (filho.exitCode !== null) {
      throw new Error(`prova-dois-monitores-linux: app saiu com código=${filho.exitCode} antes de [casca-janela] colocada; recebido log ${JSON.stringify(log.slice(-1200))}; esperado log de colocação da janela.`);
    }
    await esperar(150);
  }
  throw new Error(`prova-dois-monitores-linux: [casca-janela] colocada não saiu em 45 s; recebido log ${JSON.stringify(lerLog().slice(-1200))}; esperado log de colocação da janela.`);
}

/**
 * @param {number} pid
 * @returns {Promise<{id: string, geometria: GeometriaJanela}>}
 */
async function aguardarPosicaoEstavel(pid) {
  const limite = Date.now() + 20000;
  /** @type {{id: string, geometria: GeometriaJanela} | null} */
  let ultima = null;
  let repeticoes = 0;
  while (Date.now() < limite) {
    const id = procurarJanelaVisivel(pid);
    if (id) {
      const geometria = lerGeometriaDaJanela(id);
      const igual = ultima && ultima.id === id && ultima.geometria.x === geometria.x
        && ultima.geometria.y === geometria.y && ultima.geometria.width === geometria.width
        && ultima.geometria.height === geometria.height;
      repeticoes = igual ? repeticoes + 1 : 0;
      ultima = {id, geometria};
      if (repeticoes >= 2) return ultima;
    }
    await esperar(200);
  }
  throw new Error(`prova-dois-monitores-linux: posição estável da janela do pid ${pid} não lida em 20 s; recebido última=${JSON.stringify(ultima)}; esperado janela visível e estável no Xvfb.`);
}

/** @param {import('node:child_process').ChildProcess} filho @returns {Promise<void>} */
async function encerrarFilho(filho) {
  if (filho.exitCode !== null) return;
  filho.kill('SIGTERM');
  await new Promise((resolve) => {
    const relogio = setTimeout(() => {
      try { filho.kill('SIGKILL'); } catch { /* já saiu */ }
      resolve(undefined);
    }, 3000);
    filho.once('exit', () => { clearTimeout(relogio); resolve(undefined); });
  });
}

/**
 * @param {string} binario
 * @param {import('./geometria-dois-monitores.mjs').CenarioDoisMonitores} cenario
 * @param {MonitorLido[]} monitores
 * @returns {Promise<Record<string, unknown>>}
 */
async function medirCenario(binario, cenario, monitores) {
  const iso = criarBaseIsolada(`dois-monitores-${cenario.nome}`);
  const runtime = iso.runtimeDir;
  prepararBaseDaProva(runtime, cenario.bounds);
  /** @type {Record<string, string | undefined>} */
  const ambienteBase = Object.fromEntries(Object.entries(process.env)
    .filter(([nome]) => !/^(LEARNING_DESK_|SUMMA_|WEBVIEW2_|DESK_TEST$|GDK_SCALE$|GDK_DPI_SCALE$)/i.test(nome)));
  const ambiente = ambienteIsolado(iso, {
    LEARNING_DESK_RUNTIME: runtime,
    LEARNING_DESK_OPENCODE: FAKE_OPENCODE,
    LEARNING_DESK_LOCALE: 'pt-BR',
    SUMMA_NO_REDIRECT: '1',
    SUMMA_NATIVO_CASCA: '1',
    SUMMA_NATIVO_CASCA_DIR: runtime,
    SUMMA_NATIVO_TEMA: 'claro',
    SUMMA_NATIVO_TUTOR_FAKE: '1',
    SUMMA_NATIVO_FAKE_OPENCODE: FAKE_OPENCODE,
    FAKE_OPENCODE_LOG: path.join(runtime, 'fake-serve.jsonl'),
    XDG_RUNTIME_DIR: iso.tmpDir,
    GDK_BACKEND: 'x11',
  }, {ambienteBase});
  const filho = lancarAppIsolado(iso, binario, [], {env: ambiente, stdio: ['ignore', 'pipe', 'pipe']});
  let log = '';
  /** @type {Error | null} */
  let erroSpawn = null;
  filho.on('error', (erro) => { erroSpawn = erro; });
  if (filho.stdout) filho.stdout.on('data', (pedaco) => { log += String(pedaco); });
  if (filho.stderr) filho.stderr.on('data', (pedaco) => { log += String(pedaco); });
  try {
    const linhaColocada = await aguardarColocada(filho, () => log, () => erroSpawn);
    const {id: janela, geometria} = await aguardarPosicaoEstavel(/** @type {number} */ (filho.pid));
    const gerenciador = lerGerenciadorDeJanelas();
    const moldura = lerMolduraDoWm(janela);
    const displays = telasParaPlaceWindow(monitores);
    const primarioId = monitores.find((m) => m.primario)?.nome ?? null;
    const esperado = placeWindow(displays, primarioId, cenario.bounds);
    if (typeof esperado.x !== 'number' || typeof esperado.y !== 'number') {
      throw new Error(`prova-dois-monitores-linux: cenário ${cenario.nome} recebido esperado sem posição ${JSON.stringify(esperado)}; esperado {x,y} do placeWindow com workArea.`);
    }
    const diferenca = {x: geometria.x - esperado.x, y: geometria.y - esperado.y};
    const registro = {
      cenario: cenario.nome, descricao: cenario.descricao, bounds: cenario.bounds,
      esperado, recebido: {x: geometria.x, y: geometria.y, width: geometria.width, height: geometria.height},
      diferencaPx: diferenca, janela, gerenciadorDeJanelas: gerenciador, molduraDoWm: moldura,
      logDaColocacao: linhaColocada,
    };
    if (Math.abs(diferenca.x) > 0 || Math.abs(diferenca.y) > 0) {
      throw new Error(`prova-dois-monitores-linux: cenário ${cenario.nome} recebido posição x=${geometria.x} y=${geometria.y} (janela ${janela}, WM=${JSON.stringify(gerenciador)}, moldura=${JSON.stringify(moldura)}, app=${JSON.stringify(linhaColocada)}); esperado x=${esperado.x} y=${esperado.y} (placeWindow, tolerância 0 px; diferença x=${diferenca.x} y=${diferenca.y}).`);
    }
    console.log(`[dois-monitores-linux] cenário=${cenario.nome} bounds=${JSON.stringify(cenario.bounds)} esperado=${JSON.stringify({x: esperado.x, y: esperado.y})} recebido=${JSON.stringify({x: geometria.x, y: geometria.y})} tamanho=${geometria.width}x${geometria.height} janela=${janela} WM=${gerenciador.presente ? gerenciador.nome : 'ausente'} moldura=${JSON.stringify(moldura)} app=${JSON.stringify(linhaColocada)}`);
    return registro;
  } finally {
    await encerrarFilho(filho);
  }
}

async function principal() {
  if (process.platform !== 'linux') {
    throw new Error(`prova-dois-monitores-linux: recebido plataforma=${JSON.stringify(process.platform)}; esperado linux com X11/Xvfb (esta prova roda no CI Linux).`);
  }
  if (!process.env.DISPLAY) {
    throw new Error('prova-dois-monitores-linux: recebido DISPLAY ausente; esperado DISPLAY do Xvfb com os dois monitores RandR.');
  }
  const {binario} = lerArgumentos(process.argv.slice(2));
  const monitores = lerMonitoresDoDisplay();
  /** @type {Record<string, unknown>[]} */
  const registros = [];
  for (const cenario of CENARIOS_DOIS_MONITORES) {
    registros.push(await medirCenario(binario, cenario, monitores));
  }
  console.log(`[dois-monitores-linux] OK: ${registros.length} cenário(s) com posição exata (tolerância 0 px).`);
}

principal().catch((erro) => {
  console.error(`prova-dois-monitores-linux ERRO ${erro instanceof Error ? erro.message : String(erro)}`);
  process.exit(1);
});
