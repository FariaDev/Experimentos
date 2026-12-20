import {execFile, execFileSync, spawn} from 'node:child_process';
import {appendFileSync, mkdirSync, mkdtempSync, writeFileSync} from 'node:fs';
import {createServer} from 'node:net';
import path from 'node:path';
import {createInterface} from 'node:readline';
import {setTimeout as esperar} from 'node:timers/promises';
import {fileURLToPath} from 'node:url';
import {promisify} from 'node:util';
import {
  ambienteIsolado, argumentosElectronIsolados, conferirSementeSintetica,
  criarBaseIsolada, exigirMateriaSintetica, lancarAppIsolado,
} from '../../summa-nativo/tauri/scripts/isolamento-captura.mjs';

const executar = promisify(execFile);
const materia = 'Curso sintetico Fase 2';
const cursoId = 'bench-fase2';
const fake = fileURLToPath(new URL('../../summa-nativo/tauri/testes-fakes/fake-opencode.mjs', import.meta.url));
const fakeElectron = fileURLToPath(new URL('./fake-opencode.cmd', import.meta.url));
const bounds = {x: 80, y: 80, width: 1280, height: 800};
const nativo = process.env.BENCH_NATIVE_ONLY === '1';
const visual = process.env.BENCH_VISUAL === '1';
const semLivre = process.env.BENCH_VISUAL_SEM_LIVRE === '1';
const cascaComRaiz = process.env.BENCH_TAURI_CASCA_COM_RAIZ === '1';
const sondaVisual = fileURLToPath(new URL('./visual.ps1', import.meta.url));

function semear(iso, opencode) {
  const runtime = iso.runtimeDir;
  const curso = path.join(runtime, cursoId);
  mkdirSync(curso, {recursive: true});
  const estado = {
    courseId: cursoId, activeCourseId: cursoId, bounds, theme: 'light',
    uiLanguage: 'pt-BR', releaseNotesSeen: '1.5.3', passivityNotice: true,
  };
  const gravar = (nome, valor) => writeFileSync(path.join(runtime, nome + '.json'), JSON.stringify(valor));
  gravar('config', {
    vaultPath: runtime, runtimePath: runtime, opencodePath: opencode,
    desk: {notebookTab: true, booksTab: true, freeTab: true, geogebraTab: false},
    courses: [{id: cursoId, name: materia, path: curso, color: '#4a4a4a'}],
  });
  gravar('desk', estado);
  gravar('estado', estado);
  gravar('janela-limites', bounds);
  conferirSementeSintetica(runtime, materia);
}

async function portaLivre() {
  const server = createServer();
  await new Promise((resolve, reject) => server.once('error', reject).listen(0, '127.0.0.1', resolve));
  const {port} = server.address();
  await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
  return port;
}

function raizCasca(lado, binario, runtime) {
  if (!cascaComRaiz || lado !== 'tauri') return runtime;
  const root = path.parse(runtime).root;
  const alias = '/' + runtime.slice(root.length).split(path.sep).join('/');
  if (!/^[a-z]:\\$/i.test(root) || path.resolve(process.cwd(), alias) !== runtime ||
      path.resolve(path.dirname(binario), alias) !== runtime) {
    throw new Error('Drive-rooted casca path must resolve to the same isolated runtime');
  }
  return alias;
}

function lancar(lado, binario, iso, porta) {
  const flags = porta ? `--remote-debugging-port=${porta} --remote-debugging-address=127.0.0.1`
    : visual ? '--force-renderer-accessibility' : undefined;
  const ambienteBase = Object.fromEntries(Object.entries(process.env).filter(
    ([nome]) => !/^(LEARNING_DESK_|SUMMA_|WEBVIEW2_|DESK_TEST$)/i.test(nome),
  ));
  const env = ambienteIsolado(iso, {
    LEARNING_DESK_RUNTIME: iso.runtimeDir,
    LEARNING_DESK_OPENCODE: fakeElectron,
    LEARNING_DESK_LOCALE: 'pt-BR',
    SUMMA_NO_REDIRECT: '1',
    SUMMA_NATIVO_CASCA: '1',
    SUMMA_NATIVO_CASCA_DIR: raizCasca(lado, binario, iso.runtimeDir),
    SUMMA_NATIVO_TEMA: 'claro',
    SUMMA_NATIVO_DEBUG: '0',
    SUMMA_NATIVO_TUTOR_FAKE: '1',
    SUMMA_NATIVO_FAKE_OPENCODE: fake,
    WEBVIEW2_USER_DATA_FOLDER: iso.userDataDir,
    WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS: lado === 'tauri' ? flags : undefined,
    WEBVIEW2_BROWSER_EXECUTABLE_FOLDER: lado === 'tauri' && !visual
      ? process.env.WEBVIEW2_BROWSER_EXECUTABLE_FOLDER : undefined,
  }, {ambienteBase});
  const args = lado === 'electron' ? [...argumentosElectronIsolados(iso), ...(flags?.split(' ') ?? [])] : [];
  if (visual && porta && lado === 'electron') {
    args.push('--disable-features=CalculateNativeWinOcclusion', '--disable-backgrounding-occluded-windows');
  }
  return lancarAppIsolado(iso, binario, args, {
    cwd: path.dirname(binario), env, exigirUserDataDir: lado === 'electron', stdio: 'ignore',
  });
}

async function conectar(porta, processo) {
  let alvo;
  for (let i = 0; i < 180 && !alvo; i++) {
    if (processo.exitCode !== null) throw new Error(`app exited (${processo.exitCode}) before CDP`);
    const resp = await fetch(`http://127.0.0.1:${porta}/json/list`, {signal: AbortSignal.timeout(200)}).catch(() => null);
    if (resp?.ok) alvo = (await resp.json()).find(p => p.type === 'page' && /^((file|tauri):|https?:\/\/tauri\.localhost)/.test(p.url));
    if (!alvo) await esperar(100);
  }
  if (!alvo) throw new Error('no application page over loopback CDP');
  const ws = new WebSocket(alvo.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    ws.addEventListener('open', resolve, {once: true});
    ws.addEventListener('error', reject, {once: true});
  });
  let seq = 0;
  function cdp(method, params) {
    const id = ++seq;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        ws.removeEventListener('message', onMessage);
        reject(new Error(`CDP ${method} timed out`));
      }, 8000);
      function onMessage(e) {
        const r = JSON.parse(e.data);
        if (r.id !== id) return;
        ws.removeEventListener('message', onMessage);
        clearTimeout(timer);
        if (r.error) reject(new Error(r.error.message));
        else resolve(r.result);
      }
      ws.addEventListener('message', onMessage);
      ws.send(JSON.stringify({id, method, params}));
    });
  }
  return {
    fechar: () => ws.close(), cdp,
    avaliar: async (fn, ...args) => {
      const r = await cdp('Runtime.evaluate', {
        expression: `(${fn})(...${JSON.stringify(args)})`, awaitPromise: true, returnByValue: true,
      });
      if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
      return r.result.value;
    },
  };
}

async function primeiraPintura(pagina) {
  let estado;
  for (let i = 0; i < 600; i++) {
    const r = await pagina.avaliar((curso) => {
      const tab = document.querySelector(`#course-tabs button[data-id="${curso}"][aria-selected="true"]`);
      const paint = performance.getEntriesByName('summa:first-paint', 'mark')[0];
      if (!tab || !paint || document.visibilityState !== 'visible') return {
        visibility: document.visibilityState,
        abas: document.querySelector('#course-tabs')?.childElementCount ?? 0,
        curso: !!document.querySelector(`#course-tabs button[data-id="${curso}"]`),
        marks: performance.getEntriesByType('mark').filter(mark => mark.name.startsWith('summa:')).map(mark => mark.name),
        dialogos: [...document.querySelectorAll('dialog[open]')].map(dialog => dialog.id),
      };
      return {
        epoch: performance.timeOrigin + paint.startTime,
        visivel: tab.textContent,
        width: innerWidth, height: innerHeight, dpr: devicePixelRatio,
      };
    }, cursoId);
    if (r.epoch) {
      exigirMateriaSintetica(r.visivel, materia);
      return r;
    }
    estado = r;
    await esperar(20);
  }
  throw new Error('visible startup course marker absent: ' + JSON.stringify(estado));
}

async function memoria(pid) {
  const comando = `
$ErrorActionPreference='Stop'
$all = Get-CimInstance Win32_Process -Property ProcessId,ParentProcessId,Name,ExecutablePath,CreationDate
$ids = [System.Collections.Generic.HashSet[uint32]]::new()
[void]$ids.Add(${pid})
$byId = @{}
foreach ($p in $all) { $byId[[uint32]$p.ProcessId] = $p }
if (!$byId.ContainsKey([uint32]${pid})) { throw 'Root process absent from snapshot' }
do {
  $antes = $ids.Count
  foreach ($p in $all) {
    if ($ids.Contains($p.ParentProcessId) -and $p.CreationDate -ge $byId[[uint32]$p.ParentProcessId].CreationDate) {
      [void]$ids.Add($p.ProcessId)
    }
  }
} while ($ids.Count -ne $antes)
$amostras = @(Get-CimInstance Win32_PerfRawData_PerfProc_Process | Where-Object { $ids.Contains($_.IDProcess) })
if ($amostras.Count -ne $ids.Count) { throw 'Incomplete private working set counters' }
$webviews = @($all | Where-Object { $ids.Contains($_.ProcessId) -and $_.Name -eq 'msedgewebview2.exe' })
$versions = @($webviews | ForEach-Object { (Get-Item -LiteralPath $_.ExecutablePath).VersionInfo.ProductVersion } | Sort-Object -Unique)
[pscustomobject]@{
  bytes = ($amostras | Measure-Object WorkingSetPrivate -Sum).Sum
  processos = $amostras.Count
  webviews = $webviews.Count
  runtime = ($versions -join ';')
} | ConvertTo-Json -Compress
`;
  const {stdout} = await executar('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', comando], {windowsHide: true});
  return JSON.parse(stdout);
}

async function monitorNativo() {
  const script = `
$ErrorActionPreference = 'Stop'
Add-Type -TypeDefinition @'
using System;
using System.Runtime.InteropServices;
public static class SummaProbe {
  [StructLayout(LayoutKind.Sequential)]
  public struct Rect { public int Left, Top, Right, Bottom; }
  [DllImport("user32.dll")]
  public static extern bool IsWindowVisible(IntPtr hwnd);
  [DllImport("user32.dll")]
  public static extern bool IsIconic(IntPtr hwnd);
  [DllImport("user32.dll")]
  public static extern bool GetClientRect(IntPtr hwnd, out Rect rect);
  [DllImport("user32.dll")]
  public static extern uint GetDpiForWindow(IntPtr hwnd);
}
'@
[Console]::WriteLine('ready')
$appId = [int][Console]::ReadLine()
$deadline = [DateTimeOffset]::UtcNow.AddSeconds(15)
do {
  $p = Get-Process -Id $appId -ErrorAction SilentlyContinue
  if (-not $p) { throw 'Process exited before native startup marker' }
  $hwnd = $p.MainWindowHandle
  if ($hwnd -ne [IntPtr]::Zero -and [SummaProbe]::IsWindowVisible($hwnd) -and
      -not [SummaProbe]::IsIconic($hwnd) -and $p.MainWindowTitle.Contains('${materia}')) {
    $epoch = [DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds()
    $r = New-Object 'SummaProbe+Rect'
    if (-not [SummaProbe]::GetClientRect($hwnd, [ref]$r)) { throw 'Failed to read window client rect' }
    $dpr = [SummaProbe]::GetDpiForWindow($hwnd) / 96.0
    if ($dpr -le 0) { throw 'Failed to read window DPI' }
    [Console]::WriteLine(([pscustomobject]@{epoch=$epoch; width=($r.Right-$r.Left)/$dpr;
      height=($r.Bottom-$r.Top)/$dpr; dpr=$dpr} | ConvertTo-Json -Compress))
    exit 0
  }
  Start-Sleep -Milliseconds 15
} while ([DateTimeOffset]::UtcNow -lt $deadline)
throw 'Visible native window title with synthetic marker was not observed'
`;
  const encoded = Buffer.from(script, 'utf16le').toString('base64');
  const obs = spawn('powershell.exe', ['-NoProfile', '-NonInteractive', '-EncodedCommand', encoded],
    {windowsHide: true, stdio: ['pipe', 'pipe', 'ignore']});
  const linhas = createInterface({input: obs.stdout})[Symbol.asyncIterator]();
  if ((await linhas.next()).value !== 'ready') throw new Error('native title monitor failed to initialize');
  return {
    observar: async pid => {
      obs.stdin.end(String(pid) + '\r\n');
      const linha = (await linhas.next()).value;
      if (!linha) throw new Error('visible native window title with synthetic marker was not observed');
      return JSON.parse(linha);
    },
    fechar: () => obs.kill(),
  };
}

function navegar(tela, curso, anterior) {
  const q = s => document.querySelector(s);
  const visivel = el => el && el.getClientRects().length > 0 && getComputedStyle(el).visibility === 'visible';
  const frame = () => new Promise(resolve => requestAnimationFrame(resolve));
  const opcao = id => `button[data-id="${id}"]`;
  const ativo = id => q(`#course-tabs ${opcao(id)}[aria-selected="true"]`);
  const popAberto = id => q(`[aria-controls="${id}"]`)?.getAttribute('aria-expanded') === 'true';
  async function esperarRender(predicado) {
    const limite = performance.now() + 5000;
    while (!predicado()) {
      if (performance.now() > limite) throw new Error('render marker absent: ' + tela);
      await frame();
    }
    await frame();
    await frame();
  }
  async function aba(id) {
    const direto = q(`#course-tabs ${opcao(id)}`);
    if (visivel(direto)) return direto;
    const menu = q('#course-menu > button');
    if (!popAberto('course-pop')) menu?.click();
    const item = q(`#course-pop ${opcao(id)}`);
    if (visivel(item)) return item;
    throw new Error('missing tab: ' + id);
  }
  return (async () => {
    let botao, pronto;
    if (tela === 'plano') {
      botao = q('.study-plan-trigger');
      pronto = () => popAberto('study-plan-pop') && visivel(q('#study-plan-pop'));
    } else if (tela === 'ajustes') {
      q('#settings-trigger')?.click();
      botao = q('#settings-pop #settings') ?? [...q('#settings-pop').querySelectorAll('button')]
        .find(el => el.textContent.trim() === 'Configurações');
      pronto = () => visivel(q('#settings-dialog[open]'));
    } else {
      const id = {mesa: curso, livros: '/livros', caderno: 'review', livre: 'mesa-free'}[tela];
      botao = await aba(id);
      pronto = {
        mesa: () => !!ativo(curso) && !['#livros-shelf', '#review-view', '#free-bar'].some(s => visivel(q(s))),
        livros: () => visivel(q('#livros-shelf')),
        caderno: () => visivel(q('#review-view')),
        livre: () => !!ativo(id) && (visivel(q('#free-bar')) || visivel(q('#free-empty'))),
      }[tela];
    }
    if (!visivel(botao)) throw new Error('button not visible: ' + tela);
    if (botao.disabled) throw new Error('button unavailable: ' + tela);
    if (pronto()) throw new Error('destination already visible: ' + tela);
    const t0 = performance.now();
    botao.click();
    await esperarRender(pronto);
    const duracao = performance.now() - t0;
    if (tela === 'plano') botao.click();
    if (tela === 'ajustes') q('#settings-dialog[open]').close();
    return {duracao, anterior};
  })();
}

function controleVisual(acao, tela, curso) {
  const q = s => document.querySelector(s);
  const ids = {mesa: curso, livros: '/livros', caderno: 'review', livre: 'mesa-free'};
  const seletores = {plano: '.study-plan-trigger', ajustes: '#settings-pop #settings', menu: '#settings-trigger'};
  const seletor = seletores[tela] ?? `#course-tabs button[data-id="${ids[tela]}"]`;
  const el = q(seletor);
  const visivel = el => !!el?.getClientRects().length && getComputedStyle(el).visibility === 'visible';
  if (acao === 'verificar') {
    if (tela === 'plano') return visivel(q('#study-plan-pop'));
    if (tela === 'ajustes') return visivel(q('#settings-dialog[open]'));
    if (tela === 'mesa' && !visivel(el)) return false;
    return el?.getAttribute('aria-selected') === 'true';
  }
  if (!visivel(el) || el.disabled) throw new Error('visible enabled visual control absent: ' + tela);
  if (acao === 'clicar') el.click();
  return true;
}

async function sondaVisualCdp(args, pagina) {
  const sonda = spawn('powershell.exe', [...args, '-Cdp'], {windowsHide: true, stdio: ['pipe', 'pipe', 'pipe']});
  const termino = new Promise(resolve => {
    sonda.once('error', error => resolve({error}));
    sonda.once('close', code => resolve({code}));
  });
  let stderr = '';
  sonda.stderr.setEncoding('utf8').on('data', bloco => { stderr = (stderr + bloco).slice(-4000); });
  sonda.stdin.on('error', () => {});
  const timeout = setTimeout(() => sonda.kill(), 90000);
  let resultado;
  try {
    for await (const linha of createInterface({input: sonda.stdout})) {
      const msg = JSON.parse(linha);
      if (Array.isArray(msg)) resultado = msg;
      else {
        try {
          const r = await pagina.avaliar(controleVisual, msg.acao, msg.tela, cursoId);
          sonda.stdin.write(r ? 'ok\n' : 'estado diferente\n');
        } catch (erro) {
          console.error(erro.message);
          sonda.stdin.write('controle indisponivel\n');
        }
      }
    }
    const {code, error} = await termino;
    if (error) throw error;
    if (code !== 0 || !resultado) {
      const estado = await pagina.avaliar(() => ({
        visibility: document.visibilityState, focus: document.hasFocus(),
        selected: document.querySelector('#course-tabs button[aria-selected="true"]')?.dataset.id,
      })).catch(error => ({error: error.message}));
      console.error('Electron CDP after visual failure:', JSON.stringify(estado));
      throw new Error(stderr.trim() || 'visual CDP probe did not complete');
    }
    return resultado;
  } finally {
    clearTimeout(timeout);
    sonda.stdin.end();
    if (sonda.exitCode === null) sonda.kill();
  }
}

async function rodada(lado, binario, raiz, salvar, capturar) {
  const base = mkdtempSync(path.join(raiz, lado + '-'));
  const iso = criarBaseIsolada('fase2-' + lado, base);
  semear(iso, lado === 'electron' ? fakeElectron : fake);
  const porta = visual ? (lado === 'electron' ? await portaLivre() : null)
    : nativo ? null : await portaLivre();
  const observador = nativo || visual ? await monitorNativo() : null;
  const inicio = Date.now();
  const processo = lancar(lado, binario, iso, porta);
  let pagina;
  try {
    let paint;
    if (observador) paint = await observador.observar(processo.pid);
    else {
      pagina = await conectar(porta, processo);
      await esperar(1200);
      paint = await primeiraPintura(pagina);
    }
    if (paint.epoch < inicio) throw new Error('startup mark precedes launch');
    if (!visual) salvar(nativo ? 'abertura_titulo_nativo' : 'abertura', paint.epoch - inicio, 'ms', paint);
    await esperar(10000);
    if (visual) {
      if (paint.width !== bounds.width || paint.height !== bounds.height || paint.dpr !== 1) {
        throw new Error('unexpected client geometry: ' + JSON.stringify(paint));
      }
      const args = ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File', sondaVisual,
        '-AppId', String(processo.pid), '-Evidence', base];
      const inspecionar = process.env.BENCH_VISUAL_INSPECT === '1';
      if (inspecionar) args.push('-Inspect');
      let resultados;
      if (porta && !inspecionar) {
        pagina = await conectar(porta, processo);
        await pagina.cdp('Page.bringToFront', {});
        console.log('Electron renderer:', JSON.stringify(await pagina.avaliar(() => ({
          visibility: document.visibilityState, focus: document.hasFocus(),
        }))));
        resultados = await sondaVisualCdp(args, pagina);
      } else {
        const {stdout} = await executar('powershell.exe', args, {windowsHide: true, timeout: 90000});
        if (inspecionar) return console.log(stdout);
        resultados = JSON.parse(stdout);
      }
      await esperar(10000);
      const final = await memoria(processo.pid);
      if (lado === 'tauri' && !/^\d+\.\d+\.\d+\.\d+$/.test(final.runtime)) {
        throw new Error('expected one running WebView2 version');
      }
      for (const r of resultados) {
        salvar(r.metrica, r.duracao, 'ms', {...paint, runtime: final.runtime, ...r});
      }
      salvar(semLivre ? 'memoria_pos_telas_sem_livre' : 'memoria_pos_telas', final.bytes / 1048576, 'MiB', final);
      return;
    }
    const idle = await memoria(processo.pid);
    if (lado === 'tauri' && !idle.webviews) throw new Error('WebView2 absent from process tree');
    salvar('memoria_inicial', idle.bytes / 1048576, 'MiB', idle);
    if (nativo) return;
    for (const [tela, anterior] of [
      ['livros', 'mesa'], ['caderno', 'livros'], ['livre', 'caderno'],
      ['mesa', 'livre'], ['plano', 'mesa'], ['ajustes', 'mesa'],
    ]) {
      const r = await pagina.avaliar(navegar, tela, cursoId, anterior);
      salvar('troca_' + tela, r.duracao, 'ms', r);
      await esperar(750);
    }
    await esperar(10000);
    const final = await memoria(processo.pid);
    if (lado === 'tauri' && !final.webviews) throw new Error('WebView2 absent from process tree');
    salvar('memoria_pos_telas', final.bytes / 1048576, 'MiB', final);
    if (capturar) {
      const {data} = await pagina.cdp('Page.captureScreenshot', {format: 'png'});
      writeFileSync(path.join(raiz, lado + '.png'), Buffer.from(data, 'base64'));
    }
  } finally {
    observador?.fechar();
    pagina?.fechar();
    if (processo.pid && processo.exitCode === null) {
      execFileSync('taskkill.exe', ['/PID', String(processo.pid), '/T', '/F'], {stdio: 'ignore', windowsHide: true});
    }
  }
}

const [electron, tauri, destino, repeticoes = '10'] = process.argv.slice(2);
if (process.platform !== 'win32' || !electron || !tauri || (electron === '-' && tauri === '-') ||
    !destino || !/^\d+$/.test(repeticoes)) {
  throw new Error('Uso no Windows: node medir.mjs <electron.exe|-> <tauri.exe|-> <pasta nova> [repeticoes]');
}
if (semLivre && (!visual || electron !== '-')) throw new Error('BENCH_VISUAL_SEM_LIVRE is for Tauri-only visual runs');
if (cascaComRaiz && (!visual || semLivre || tauri === '-')) {
  throw new Error('BENCH_TAURI_CASCA_COM_RAIZ requires a Tauri visual run with Livre');
}
const alvos = Object.entries({electron, tauri}).filter(([, binario]) => binario !== '-');
const raiz = path.resolve(destino);
mkdirSync(raiz);
const csv = path.join(raiz, 'amostras.csv');
writeFileSync(csv, 'alvo,rodada,metrica,valor,unidade,processos,webviews,largura_css,altura_css,dpr,webview2,primeira_mudanca_ms,maior_intervalo_ms,capturas,fracao_pixels_alterados\n');
let falhou = false;
for (let i = 0; i <= Number(repeticoes); i++) {
  for (const [lado, binario] of (i % 2 === 0 ? alvos : [...alvos].reverse())) {
    try {
      await rodada(lado, path.resolve(binario), raiz, (metrica, valor, unidade, extra) => {
        appendFileSync(csv, [lado, i, metrica, valor.toFixed(3), unidade, extra.processos ?? '',
          extra.webviews ?? '', extra.width ?? '', extra.height ?? '', extra.dpr ?? '', extra.runtime ?? '',
          extra.primeira?.toFixed(3) ?? '', extra.intervalo?.toFixed(3) ?? '', extra.capturas ?? '',
          extra.diferenca?.toFixed(5) ?? ''].join(',') + '\n');
        console.log(lado, i, metrica, valor.toFixed(3), unidade);
      }, i === 1);
    } catch (erro) {
      console.error(lado, i, erro.stderr?.trim() || erro.message);
      appendFileSync(csv, [lado, i, 'incompleta', ...Array(12).fill('')].join(',') + '\n');
      falhou = true;
      break;
    }
    await esperar(1500);
  }
  if (falhou) break;
}
if (falhou) process.exitCode = 1;
