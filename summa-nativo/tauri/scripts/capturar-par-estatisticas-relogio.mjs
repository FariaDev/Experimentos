// @ts-check
/* Par fiel×porte do diálogo de Estatísticas com o relógio congelado
   igual dos dois lados (harness-relogio): mesma semente sintética
   (`study-stats.json` byte a byte, `semente-estatisticas-congelada`),
   mesmo instante em todos os relógios que calculam o resumo —
   fiel: `Date.now` do processo principal via inspector do Node
   (`--inspect`, patch e resume) e do renderer via CDP; porte: env
   `SUMMA_NATIVO_RELOGIO_PROVA` (costura inerte no Rust/shim). Nada
   força texto no despejo: os dois apps leem a semente e calculam.
   Uso: node scripts/capturar-par-estatisticas-relogio.mjs <claro|escuro>
   Saída em `capturas-prova-estatisticas-relogio/` (PNG fiel/porte,
   despejos JSON, renorm do porte e `<tema>-estrutural.txt` do
   `estrutural-comparar.mjs` escopado no diálogo). Sai 1 se os textos
   de tempo divergirem (par inválido) mesmo com o relatório gravado. */
import {execFile} from 'node:child_process';
import {createRequire} from 'node:module';
import {existsSync, mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {createServer} from 'node:net';
import path from 'node:path';
import {promisify} from 'node:util';
import {fileURLToPath} from 'node:url';

import {ClienteCdp, derrubarArvore} from './captura-cdp.mjs';
import {expandirDespejo, extrairFonteDespejo, filtrarEscopo} from './estrutural.mjs';
import {
  ambienteIsolado, argumentosElectronIsolados, conferirSementeSintetica,
  criarBaseIsolada, exigirMateriaSintetica, lancarAppIsolado,
} from './isolamento-captura.mjs';
import {escreverSementeRevisao, sementeRevisao} from './semente-b11f3.mjs';
import {
  CURSO_ID_CONGELADO, INSTANTE_CONGELADO_MS, diaCongelado, extrairTextosDeTempo,
  textoStoreStatsCongelado,
} from './semente-estatisticas-congelada.mjs';

const execFileP = promisify(execFile);
const temaBruto = process.argv[2];
if (temaBruto !== 'claro' && temaBruto !== 'escuro') {
  throw new Error(`uso: capturar-par-estatisticas-relogio.mjs <claro|escuro>; recebido ${JSON.stringify(temaBruto)}`);
}
const tema = temaBruto;
const RAIZ_SCRIPTS = path.dirname(fileURLToPath(import.meta.url));
const RAIZ_TAURI = path.join(RAIZ_SCRIPTS, '..');
const SAIDA = path.join(RAIZ_TAURI, 'capturas-prova-estatisticas-relogio');
const REF_DESK = process.env.SUMMA153_REF_DESK
  || '/Volumes/Hd 1tb/summa-slices/f1-ref153-base/ref153';
const BIN_FIEL = path.join(REF_DESK, 'node_modules/electron/dist/Electron.app/Contents/MacOS/Electron');
const FAKE_OPENCODE = process.env.SUMMA_NATIVO_FAKE_OPENCODE
  || path.join(RAIZ_SCRIPTS, '..', 'testes-fakes', 'fake-opencode.mjs');
const MARCADOR = 'Estudo (B.1)';
const CAMINHO_FIEL = path.join(SAIDA, `estatisticas-${tema}-fiel.json`);
const CAMINHO_PORTE = path.join(SAIDA, `estatisticas-${tema}-porte.json`);
const CAMINHO_RENORM = path.join(SAIDA, `estatisticas-${tema}-porte-renorm.json`);
const CAMINHO_RELATORIO = path.join(SAIDA, `estatisticas-${tema}-estrutural.txt`);

/** Binário do porte: env do harness ou a cópia de prova no cache. */
function binarioPorte() {
  const candidatos = [
    process.env.SUMMA_PORTE_BIN,
    path.join(process.env.HOME || '', 'Library/Caches/summa-nativo/casca-relogio-prova/Summa Nativo Tauri.app/Contents/MacOS/summa-nativo-tauri'),
    path.join(process.env.HOME || '', 'Library/Caches/summa-nativo/target-tauri/release/bundle/macos/Summa Nativo Tauri.app/Contents/MacOS/summa-nativo-tauri'),
  ].filter(Boolean);
  const achado = candidatos.find((c) => existsSync(c));
  if (!achado) {
    throw new Error(`binário do porte não achado (recebido: ausente; esperado um de: ${candidatos.join(', ')} — build pela trava e copie o .app para o cache de prova)`);
  }
  return achado;
}

/** Porta livre para o inspector do main da fiel. */
function portaLivre() {
  return new Promise((resolve, reject) => {
    const servidor = createServer();
    servidor.once('error', reject);
    servidor.listen(0, '127.0.0.1', () => {
      const porta = servidor.address().port;
      servidor.close(() => resolve(porta));
    });
  });
}

/** Espera `ms` de relógio real do harness (nunca o congelado). */
function aguardar(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/** Plano sintético ancorado no instante congelado (exame em +3 dias). */
function planoCongelado() {
  const d = new Date(INSTANTE_CONGELADO_MS + 3 * 24 * 60 * 60 * 1000);
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return {
    tasks: [
      {id: 'tarefa-b7-1', text: 'Ler o capítulo 1 do livro sintético', done: true, pdf: '', page: 1},
      {id: 'tarefa-b7-2', text: 'Fazer o exercício 1.2 (f(3))', done: false, pdf: '', page: 3},
      {id: 'tarefa-b7-3', text: 'Revisar limites e continuidade', done: false, pdf: '', page: 2},
    ],
    notes: 'Plano sintético da prova B.7.',
    exams: [{id: 'prova-b7-1', date: `${d.getFullYear()}-${mm}-${dd}`, name: 'Simulado sintético B.7'}],
    examDismissedOn: '',
  };
}

/** Grava um JSON com quebra final (o formato das lojas dos dois lados). */
function gravarJson(dir, nome, valor) {
  writeFileSync(path.join(dir, nome), `${JSON.stringify(valor, null, 2)}\n`);
}

/** Sementes comuns às duas lojas: revisão, notas vazias e stats congelado. */
function semearLojas(dirDasLojas) {
  mkdirSync(dirDasLojas, {recursive: true});
  escreverSementeRevisao(dirDasLojas, sementeRevisao());
  writeFileSync(path.join(dirDasLojas, 'pdf-notes.json'), '{}\n');
  writeFileSync(path.join(dirDasLojas, 'study-stats.json'), textoStoreStatsCongelado());
}

/** Runtime sintético da fiel (mesma matéria/bounds do par da altura-linha). */
function semearFiel(iso) {
  const runtime = iso.runtimeDir;
  const plano = planoCongelado();
  const pastaCurso = path.join(runtime, MARCADOR);
  mkdirSync(path.join(runtime, 'config'), {recursive: true});
  mkdirSync(path.join(pastaCurso, 'Notas'), {recursive: true});
  mkdirSync(path.join(runtime, 'home'), {recursive: true});
  mkdirSync(path.join(runtime, 'tmp'), {recursive: true});
  semearLojas(runtime);
  gravarJson(runtime, 'config.json', {
    vaultPath: runtime,
    courses: [{
      id: CURSO_ID_CONGELADO, name: MARCADOR, path: pastaCurso, folder: pastaCurso,
      workspaceId: CURSO_ID_CONGELADO,
      live: {structure: [{id: 'leitura-1', label: 'Enunciado', type: 'pdf'}]},
    }],
    desk: {panels: {[CURSO_ID_CONGELADO]: [{label: 'Enunciado', toggle: 'Formulário'}]}},
  });
  const conversations = createRequire(path.join(REF_DESK, 'package.json'))('./src/agents/conversations.cjs');
  const sessao = conversations.createNativeConversation({runtime, courseId: CURSO_ID_CONGELADO, engine: 'opencode'});
  const desk = {
    courseId: CURSO_ID_CONGELADO, session: sessao, studyPlan: plano,
    courseStates: {[CURSO_ID_CONGELADO]: {session: sessao, sessions: [{path: sessao}], studyPlan: plano, state: {studyPlan: plano}}},
    theme: tema === 'escuro' ? 'dark' : 'light',
    uiLanguage: 'pt-BR',
    bounds: {x: 40, y: 50, width: 1100, height: 700},
    releaseNotesSeen: '1.5.3',
    pdfs: [],
  };
  gravarJson(runtime, 'desk.json', desk);
  gravarJson(runtime, 'estado.json', {theme: desk.theme, uiLanguage: 'pt-BR', bounds: desk.bounds, releaseNotesSeen: '1.5.3'});
  conferirSementeSintetica(runtime, MARCADOR);
  return runtime;
}

/** Pasta da casca do porte (config/estado/limites do par da altura-linha). */
function semearPorte(iso) {
  const casca = iso.runtimeDir;
  mkdirSync(path.join(casca, CURSO_ID_CONGELADO), {recursive: true});
  mkdirSync(path.join(casca, 'dados'), {recursive: true});
  semearLojas(path.join(casca, 'estudo'));
  gravarJson(casca, 'config.json', {
    vaultPath: '', runtimePath: casca, piPath: '', claudePath: '', xournalPath: '', opencodePath: '',
    courses: [{id: CURSO_ID_CONGELADO, name: MARCADOR, path: path.join(casca, CURSO_ID_CONGELADO), color: '#graphite'}],
    hiddenCourses: [],
  });
  gravarJson(casca, 'estado.json', {
    theme: tema === 'escuro' ? 'dark' : 'light', chatWidth: 390, pdfSplit: 0.5,
    releaseNotesSeen: '1.5.3', uiLanguage: 'pt-BR', studyPlan: planoCongelado(),
  });
  gravarJson(casca, 'janela-limites.json', {x: 40, y: 50, width: 1100, height: 700});
  conferirSementeSintetica(casca, MARCADOR);
  return casca;
}

/** Pós-conferência: a loja gravada pelo app não pode ter somado tempo vivo. */
function conferirStatsIntocado(caminhoStats, rotulo) {
  const loja = JSON.parse(readFileSync(caminhoStats, 'utf8'));
  const hoje = String(diaCongelado());
  const segHoje = loja.activity?.[hoje]?.[CURSO_ID_CONGELADO]?.seconds;
  if (loja.meta?.timer?.seconds !== 120 || segHoje !== 1800) {
    throw new Error(`ERRO_RELOGIO_${rotulo}: recebidos timer.seconds=${loja.meta?.timer?.seconds} e hoje=${segHoje}; esperado timer=120 e hoje=1800 (o relógio não congelou igual; par inválido)`);
  }
  console.log(`pós-conferência ${rotulo}: timer.seconds=120, hoje=${segHoje} (sem tempo vivo somado)`);
}

/** Fotografa a janela do pid (mesmo caminho dos pares existentes). */
async function janelaPng(pid, destino) {
  const saida = await execFileP('swift', [path.join(RAIZ_SCRIPTS, 'janela.swift'), String(pid)]);
  const wid = String(saida.stdout).trim().split(/\s+/)[0];
  if (!wid) throw new Error(`janela.swift não achou janela do pid ${pid} (recebido: saída vazia)`);
  await execFileP('screencapture', ['-x', '-o', '-l', wid, destino]);
  console.log(`captura salva: ${destino} (estatísticas ${tema})`);
}

/** Gestos HID reais do porte (frações da janela, como nas provas B.7). */
async function gestos(pid, ...operacoes) {
  await execFileP('swift', [path.join(RAIZ_SCRIPTS, 'gestos.swift'), String(pid), ...operacoes]);
}

/** Ponto do viewport sobre o título do diálogo (sem `title`): o elemento
 *  sob o ponteiro perde o `title` no despejo e ganha o tooltip nativo do
 *  motor (texto e caixa divergentes entre Chromium e WebKit), então os
 *  dois lados estacionam o ponteiro aqui antes da foto e do despejo —
 *  o par da altura-linha despejou com ponteiros diferentes (barra × ×). */
const PONTO_SEM_TITULO = {x: 300, y: 58};

/** Retângulo da maior janela do pid ("<wid> <x>,<y>,<largura>,<altura>"). */
async function retanguloJanela(pid) {
  const saida = await execFileP('swift', [path.join(RAIZ_SCRIPTS, 'janela.swift'), String(pid)]);
  const achado = /(-?\d+),(-?\d+),(\d+),(\d+)/.exec(String(saida.stdout));
  if (!achado) {
    throw new Error(`janela.swift não deu o retângulo do pid ${pid} (recebido: ${JSON.stringify(String(saida.stdout).trim())}; esperado: "<wid> <x>,<y>,<largura>,<altura>")`);
  }
  return {x: Number(achado[1]), y: Number(achado[2]), largura: Number(achado[3]), altura: Number(achado[4])};
}

/** Estaciona o ponteiro real no ponto sem título e espera o tooltip fechar. */
async function moverPonteiroSemTitulo(pid) {
  const ret = await retanguloJanela(pid);
  const telaX = ret.x + PONTO_SEM_TITULO.x;
  const telaY = ret.y + PONTO_SEM_TITULO.y;
  await gestos(pid, 'moveabs', String(telaX), String(telaY), 'wait', '1600');
  console.log(`ponteiro estacionado em (${telaX},${telaY}) de tela, sobre o título do diálogo`);
}

/** Congela o `Date.now` do processo principal da fiel via inspector. */
async function congelarMainFiel(portaInspector) {
  const baseHttp = `http://127.0.0.1:${portaInspector}`;
  let wsUrl = '';
  const limite = Date.now() + 45000;
  for (;;) {
    const lista = await fetch(`${baseHttp}/json/list`).then((r) => r.json()).catch(() => []);
    const alvo = lista.find((t) => t.type === 'node' && t.webSocketDebuggerUrl);
    if (alvo) { wsUrl = alvo.webSocketDebuggerUrl; break; }
    if (Date.now() > limite) {
      throw new Error(`inspector da fiel não respondeu em ${baseHttp}/json/list (recebido: sem alvo node; esperado: inspector vivo para congelar o main)`);
    }
    await aguardar(300);
  }
  const cliente = new ClienteCdp(wsUrl);
  cliente.ws.addEventListener('error', () => {});
  await cliente.conectar();
  /* O inspector pausa o main ao conectar, mas a corrida com o boot
     da fiel faz enable/resume/evaluate variarem de estado (rodando
     ou pausado): cada passo tolera a recusa do outro estado e o
     patch é tentado de novo depois de retomar. */
  const tolerar = async (rotulo, fn) => {
    try { return await fn(); } catch (erro) {
      console.log(`inspector: ${rotulo} recusado (${erro.message}); seguindo`);
      return null;
    }
  };
  await tolerar('enable', () => cliente.enviar('Debugger.enable'));
  let valor = await tolerar('patch', () => cliente.avaliar(`Date.now = () => ${INSTANTE_CONGELADO_MS}; Date.now()`));
  if (valor !== INSTANTE_CONGELADO_MS) {
    await tolerar('resume', () => cliente.enviar('Debugger.resume'));
    valor = await cliente.avaliar(`Date.now = () => ${INSTANTE_CONGELADO_MS}; Date.now()`);
  }
  if (valor !== INSTANTE_CONGELADO_MS) {
    throw new Error(`congelamento do main da fiel falhou (recebido: Date.now()=${valor}; esperado: ${INSTANTE_CONGELADO_MS})`);
  }
  await tolerar('resume final', () => cliente.enviar('Debugger.resume'));
  cliente.ws.close();
  console.log(`main da fiel congelado em ${INSTANTE_CONGELADO_MS} via inspector :${portaInspector}`);
}

/** Clica no elemento visível cujo texto casa (fluxo da fiel via CDP). */
async function clicarTextoFiel(cdp, texto) {
  const clicou = await cdp.avaliar(`(() => {
    const visivel = (el) => !!(el.offsetWidth || el.offsetHeight);
    const alvos = [...document.querySelectorAll('button, [role="tab"], a')]
      .filter((el) => visivel(el) && (el.textContent || '').trim().includes(${JSON.stringify(texto)}));
    const alvo = alvos.find((el) => (el.textContent || '').trim() === ${JSON.stringify(texto)}) || alvos[0];
    if (!alvo) return false;
    alvo.click();
    return true;
  })()`);
  console.log(`fiel: clique "${texto}": ${clicou}`);
  return clicou;
}

/** Lado fiel: lança isolado, congela main+renderer, abre Estatísticas, despeja e fotografa. */
async function capturarFiel() {
  if (!existsSync(BIN_FIEL)) {
    throw new Error(`Electron da fiel 1.5.3 não achado em ${BIN_FIEL} (recebido: ausente; esperado: fonte ref153 com node_modules)`);
  }
  const iso = criarBaseIsolada('capturar-par-estatisticas-fiel');
  const runtime = semearFiel(iso);
  const portaInspector = await portaLivre();
  const ambiente = ambienteIsolado(iso, {
    LEARNING_DESK_RUNTIME: runtime,
    LEARNING_DESK_DIR: REF_DESK,
    SUMMA_DESK_SUPPRESS_FIRST_RUN: '1',
    LANG: 'pt_BR.UTF-8',
    LC_ALL: 'pt_BR.UTF-8',
    LEARNING_DESK_OPENCODE: FAKE_OPENCODE,
    LEARNING_DESK_OPENCODE_BASE: 'http://127.0.0.1:9',
  });
  const filho = lancarAppIsolado(iso, BIN_FIEL, [
    REF_DESK, ...argumentosElectronIsolados(iso), '--remote-debugging-port=0', '--lang=pt-BR',
    `--inspect=${portaInspector}`,
  ], {cwd: REF_DESK, env: ambiente, detached: process.platform !== 'win32', stdio: ['ignore', 'pipe', 'pipe']});
  let saidaDevtools = '';
  const acumular = (pedaco) => { saidaDevtools += String(pedaco); };
  filho.stderr.on('data', acumular);
  filho.stdout.on('data', acumular);
  try {
    await congelarMainFiel(portaInspector);
    const wsDevtools = await new Promise((resolve, reject) => {
      const limite = Date.now() + 45000;
      const sondar = setInterval(() => {
        const achado = /DevTools listening on (ws:\/\/\S+)/.exec(saidaDevtools);
        if (achado) { clearInterval(sondar); resolve(achado[1]); return; }
        if (Date.now() > limite) {
          clearInterval(sondar);
          reject(new Error(`CDP da fiel não anunciou a porta; saída: ${saidaDevtools.slice(-400)}`));
        }
      }, 300);
    });
    const baseHttp = wsDevtools.replace(/^ws/, 'http').replace(/\/devtools\/.*$/, '');
    const alvoPrincipal = await (async () => {
      const limite = Date.now() + 45000;
      for (;;) {
        const lista = await fetch(`${baseHttp}/json/list`).then((r) => r.json()).catch(() => []);
        const achado = lista.find((t) => t.type === 'page' && /Summa/.test(t.title || ''));
        if (achado) return achado;
        if (Date.now() > limite) throw new Error('CDP: página principal da fiel não apareceu');
        await aguardar(500);
      }
    })();
    const cdp = new ClienteCdp(alvoPrincipal.webSocketDebuggerUrl);
    cdp.ws.addEventListener('error', () => {});
    await cdp.conectar();
    await cdp.enviar('Page.enable');
    /* Foco de verdade para o ⌘K da paleta (mesmo gesto da fiel B.7):
       sem bringToFront/emulação de foco o dispatch de tecla se perde. */
    await cdp.enviar('Page.bringToFront').catch(() => null);
    await cdp.enviar('Emulation.setFocusEmulationEnabled', {enabled: true}).catch(() => null);
    await cdp.avaliar(`Date.now = () => ${INSTANTE_CONGELADO_MS}; Date.now()`);
    await cdp.esperar('matéria sintética da semente', `document.body && document.body.textContent.includes(${JSON.stringify(MARCADOR)})`, 45000).catch(() => null);
    exigirMateriaSintetica(String(await cdp.avaliar(`document.body ? document.body.textContent : ''`).catch(() => '') ?? ''), MARCADOR);
    await cdp.esperar('botão de fechar das Novidades', `!!document.querySelector('#release-close')`, 8000).catch(() => null);
    await cdp.avaliar(`(() => {
      const fechar = document.querySelector('#release-close');
      if (fechar) { fechar.click(); return true; }
      const entendi = [...document.querySelectorAll('button')].find((el) => (el.textContent || '').trim() === 'Entendi');
      if (entendi) entendi.click();
      return !!entendi;
    })()`).catch(() => false);
    await aguardar(1200);
    await clicarTextoFiel(cdp, 'Caderno');
    await cdp.esperar('caderno aberto', `document.body.innerText.includes('Caderno de revisão')`, 30000);
    await clicarTextoFiel(cdp, 'Plano');
    await cdp.esperar('plano aberto', `document.body.innerText.includes('Plano de estudo')`, 20000);
    /* Paleta pelo botão real "Buscar… ⌘K" do cabeçalho (o mesmo
       comando do atalho); o dispatch de tecla via CDP não acorda o
       handler sem a janela como janela-chave do SO. */
    if (!await clicarTextoFiel(cdp, 'Buscar')) {
      await cdp.enviar('Input.dispatchKeyEvent', {type: 'keyDown', key: 'k', code: 'KeyK', windowsVirtualKeyCode: 75, modifiers: 4});
      await cdp.enviar('Input.dispatchKeyEvent', {type: 'keyUp', key: 'k', code: 'KeyK', windowsVirtualKeyCode: 75, modifiers: 4});
    }
    await aguardar(1200);
    await cdp.enviar('Input.insertText', {text: 'Estatísticas'});
    await aguardar(1200);
    /* O item da paleta não é button/link: clica o elemento de texto
       exato visível (ou o ancestral clicável dele); sem item, Enter
       abre o comando destacado da paleta. */
    const clicouItem = await cdp.avaliar(`(() => {
      const folhas = [...document.querySelectorAll('*')]
        .filter((el) => el.children.length === 0 && (el.textContent || '').trim() === 'Estatísticas' && el.offsetParent !== null);
      if (!folhas.length) return false;
      const alvo = folhas[0].closest('[role="option"], button, [role="tab"], a, li, [role="menuitem"]') || folhas[0];
      alvo.click();
      return true;
    })()`).catch(() => false);
    console.log(`fiel: item Estatísticas da paleta: ${clicouItem}`);
    if (!clicouItem) {
      await cdp.enviar('Input.dispatchKeyEvent', {type: 'keyDown', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13});
      await cdp.enviar('Input.dispatchKeyEvent', {type: 'keyUp', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13});
    }
    try {
      await cdp.esperar('diálogo de Estatísticas aberto',
        `(() => [...document.querySelectorAll('dialog')].some((d) => d.open && d.textContent.includes('de estudo')))()`, 30000);
    } catch (erro) {
      const diag = await cdp.avaliar(`({
        texto: (document.body?.innerText || '').slice(0, 800),
        dialogs: [...document.querySelectorAll('dialog')].map((d) => ({open: d.open, texto: (d.textContent || '').slice(0, 120)})),
      })`).catch((e) => `avaliar falhou: ${e.message}`);
      await janelaPng(filho.pid, path.join(SAIDA, `estatisticas-${tema}-fiel-diagnostico.png`)).catch(() => null);
      throw new Error(`${erro.message}; diagnóstico: ${JSON.stringify(diag)}`);
    }
    await aguardar(1600);
    /* Mesmo estado dos dois lados: ponteiro sobre o título (sem
       `title`) e foco fora do ×. O elemento sob o ponteiro perde o
       `title` no despejo e a div do tooltip nasce com texto/caixa do
       hover (barra × ×); com o ponteiro estacionado o tooltip do ×
       continuou aberto nos dois lados — o `showModal` deixa o foco no
       primeiro focável (o ×) e o tooltip nativo acompanha o foco
       quando não há hover com título. Sonda antes/depois no log. */
    const sondarTooltip = (rotulo) => cdp.avaliar(`(() => {
      const dialogos = [...document.querySelectorAll('dialog')].filter((d) => d.open);
      const alvo = dialogos.find((d) => d.textContent.includes('de estudo')) || dialogos[0];
      const divTooltip = alvo ? [...alvo.children].find((el) => el.tagName === 'DIV' && !el.className) : null;
      return {
        ativo: document.activeElement ? (document.activeElement.className || document.activeElement.tagName) : null,
        hover: [...document.querySelectorAll(':hover')].slice(-3).map((el) => el.className || el.tagName),
        tooltip: divTooltip ? (divTooltip.textContent || '').trim() : null,
      };
    })()`).then((v) => console.log(`fiel: ${rotulo}: ${JSON.stringify(v)}`)).catch(() => null);
    await sondarTooltip('antes de estacionar');
    await moverPonteiroSemTitulo(filho.pid);
    await cdp.enviar('Input.dispatchMouseEvent', {type: 'mouseMoved', x: PONTO_SEM_TITULO.x, y: PONTO_SEM_TITULO.y}).catch(() => null);
    await cdp.avaliar(`document.activeElement && document.activeElement.blur ? document.activeElement.blur() : null`).catch(() => null);
    await aguardar(1200);
    await sondarTooltip('depois de estacionar e tirar o foco');
    const marcador = await cdp.avaliar(`(() => {
      const ponto = document.querySelector('.study-stats-dot');
      if (!ponto) return null;
      const estilo = getComputedStyle(ponto);
      return {raio: estilo.borderTopLeftRadius, token: estilo.getPropertyValue('--r-round').trim()};
    })()`).catch(() => null);
    console.log(`fiel: marcador com borderTopLeftRadius=${marcador?.raio} e --r-round=${marcador?.token}`);
    const fonteShim = readFileSync(path.join(RAIZ_TAURI, 'casca-real', 'shim-boot.mjs'), 'utf8');
    const despejo = await cdp.avaliar(`(${extrairFonteDespejo(fonteShim)})()`);
    if (!String(despejo?.locale || '').startsWith('pt')) {
      throw new Error(`locale da fiel ≠ pt-BR (recebido: ${JSON.stringify(despejo?.locale)}; esperado: pt*; despejo recusado)`);
    }
    mkdirSync(SAIDA, {recursive: true});
    writeFileSync(CAMINHO_FIEL, `${JSON.stringify(despejo, null, 2)}\n`);
    console.log(`estrutura fiel salva: ${CAMINHO_FIEL} (${despejo?.linhas?.length} linhas, locale ${despejo?.locale})`);
    await janelaPng(filho.pid, path.join(SAIDA, `estatisticas-${tema}-fiel.png`));
  } finally {
    await derrubarArvore(filho).catch(() => null);
  }
  conferirStatsIntocado(path.join(runtime, 'study-stats.json'), 'FIEL');
  return {iso, runtime};
}

/** Conta os fins da sonda estrutura no desk.log da casca. */
function contarFinsEstrutura(casca) {
  try {
    return (readFileSync(path.join(casca, 'desk.log'), 'utf8').match(/desk\.estrutura \\"fim\\"/g) || []).length;
  } catch { return 0; }
}

/** Espera o fim novo da sonda estrutura (o despejo sai com o DOM quieto). */
async function esperarEstruturaFim(casca, minimo) {
  const limite = Date.now() + 120000;
  while (Date.now() < limite) {
    if (contarFinsEstrutura(casca) >= minimo) return true;
    await aguardar(500);
  }
  return false;
}

/** Lado porte: lança isolado com o relógio congelado, gestos até o diálogo, foto e despejo. */
async function capturarPorte() {
  const binario = binarioPorte();
  const iso = criarBaseIsolada('capturar-par-estatisticas-porte');
  const casca = semearPorte(iso);
  const finsAntes = contarFinsEstrutura(casca);
  const filho = lancarAppIsolado(iso, binario, ['-AppleLanguages', '(pt-BR)'], {
    env: ambienteIsolado(iso, {
      SUMMA_NATIVO_CASCA: '1',
      SUMMA_NATIVO_CASCA_DIR: casca,
      SUMMA_NATIVO_TEMA: tema,
      SUMMA_NATIVO_TUTOR_FAKE: '1',
      SUMMA_NATIVO_LADO_PROVA: 'estrutura',
      SUMMA_NATIVO_RELOGIO_PROVA: String(INSTANTE_CONGELADO_MS),
      LANG: 'pt_BR.UTF-8',
      LC_ALL: 'pt_BR.UTF-8',
    }),
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  filho.stderr.on('data', (pedaco) => process.stderr.write(`[casca] ${pedaco}`));
  if (!filho.pid) throw new Error(`binário do porte sem pid: ${binario}`);
  try {
    const limiteJanela = Date.now() + 45000;
    for (;;) {
      const geo = await execFileP('swift', [path.join(RAIZ_SCRIPTS, 'janela.swift'), String(filho.pid)])
        .then((r) => String(r.stdout).trim()).catch(() => '');
      if (geo) break;
      if (Date.now() > limiteJanela) throw new Error('janela do porte não apareceu em 45 s');
      await aguardar(500);
    }
    await aguardar(3500);
    /* Fluxo da sonda `estrutura` (provar-tauri-b7 `estatisticas`):
       alternar Livros↔Caderno mantém a sonda acordada até a paleta
       abrir o diálogo; no fim, Plano como fundo e ⌘K → Estatísticas. */
    const ops = ['click', '0.243', '0.075', 'wait', '2500'];
    for (let ciclo = 0; ciclo < 8; ciclo++) {
      ops.push('activate', 'click', '0.459', '0.075', 'wait', '900', 'click', '0.243', '0.075', 'wait', '900');
    }
    ops.push('activate', 'click', '0.560', '0.075', 'wait', '1500');
    await gestos(filho.pid, ...ops);
    /* Clique no título principal do diálogo após o Enter (300,153 do
       viewport = fração 0,273×0,218 da janela 1100×700, sobre o h3
       "3 h 30 min de estudo…", sem title e bem dentro do diálogo —
       ponto na borda caía no backdrop e fechava): tira o foco do ×
       (primeiro focável do showModal, dono do tooltip que persistia
       sem hover) e estaciona o ponteiro sem título, antes que a
       sonda despeje no DOM quieto. A espera de 1,5 s deixa o diálogo
       abrir (clique imediato caía na paleta e o diálogo não abria);
       o clique limpa o foco antes dos 2,5 s de quietude da sonda.
       Substitui o moveabs fixo (800,500), que nem movia o foco nem
       vencia a sonda. */
    await gestos(filho.pid, 'cmd', '40', 'wait', '1500', 'typekey', 'Estat', 'wait', '1200',
      'key', 'return', 'wait', '1500', 'click', '0.273', '0.218', 'wait', '3000');
    mkdirSync(SAIDA, {recursive: true});
    await janelaPng(filho.pid, path.join(SAIDA, `estatisticas-${tema}-porte.png`));
    const fim = await esperarEstruturaFim(casca, finsAntes + 1);
    console.log(`sonda estrutura do porte: ${fim ? 'fim' : 'NAO concluída em 120 s'}`);
    if (!fim) throw new Error('sonda estrutura do porte não terminou (despejo ausente; par sem evidência)');
  } finally {
    try { filho.kill('SIGKILL'); } catch { /* já saiu */ }
    await aguardar(400);
  }
  const kept = path.join(casca, 'ggb-kept', 'sonda-estrutura.kept.json');
  const origem = existsSync(kept) ? kept : path.join(casca, 'desk.log');
  await execFileP('node', [path.join(RAIZ_SCRIPTS, 'estrutural-do-log.mjs'), origem, CAMINHO_PORTE]);
  conferirStatsIntocado(path.join(casca, 'estudo', 'study-stats.json'), 'PORTE');
  return {iso, casca};
}

/** O caminho do diálogo de Estatísticas num despejo (subárvore com o resumo). */
function caminhoDoDialogo(linhas) {
  for (const linha of linhas) {
    if (linha.tag !== 'dialog') continue;
    const prefixo = linha.caminho;
    if (linhas.some((l) => l.caminho.startsWith(`${prefixo}>`) && /de estudo/.test(l.texto || ''))) {
      return prefixo;
    }
  }
  throw new Error('diálogo de Estatísticas não achado no despejo (recebido: nenhum <dialog> com "de estudo"; esperado: diálogo aberto)');
}

/** Renorm do porte: o `dialog:nth-of-type` dele vira o da fiel (como na altura-linha). */
function escreverRenormPorte(fiel, porte) {
  const prefixoFiel = caminhoDoDialogo(fiel.linhas);
  const prefixoPorte = caminhoDoDialogo(porte.linhas);
  const segmentoFiel = /^body>(dialog:nth-of-type\(\d+\))$/.exec(prefixoFiel)?.[1];
  if (!segmentoFiel || !prefixoFiel.startsWith('body>dialog:')) {
    throw new Error(`prefixo do diálogo da fiel inesperado: ${prefixoFiel}; esperado body>dialog:nth-of-type(N)`);
  }
  const renorm = {
    locale: porte.locale,
    linhas: porte.linhas.map((linha) => ({
      ...linha,
      caminho: String(linha.caminho).startsWith(prefixoPorte)
        ? prefixoFiel + String(linha.caminho).slice(prefixoPorte.length)
        : linha.caminho,
    })),
  };
  writeFileSync(CAMINHO_RENORM, `${JSON.stringify(renorm, null, 2)}\n`);
  console.log(`renorm do porte salva: ${CAMINHO_RENORM} (diálogo ${prefixoPorte} -> ${prefixoFiel})`);
  return prefixoFiel;
}

/** Compara escopado no diálogo e confere os textos de tempo dos dois lados. */
async function compararPar(temaAtual, baseFiel, basePorte) {
  const fiel = expandirDespejo(JSON.parse(readFileSync(CAMINHO_FIEL, 'utf8')));
  const porte = expandirDespejo(JSON.parse(readFileSync(CAMINHO_RENORM, 'utf8')));
  const escopo = caminhoDoDialogo(fiel.linhas);
  let saidaComparador = '';
  let codigoComparador = 0;
  try {
    const r = await execFileP('node', [
      path.join(RAIZ_SCRIPTS, 'estrutural-comparar.mjs'),
      CAMINHO_FIEL, CAMINHO_RENORM, CAMINHO_RELATORIO, baseFiel, basePorte,
    ], {env: {...process.env, ESTRUTURA_ESCOPO: escopo}});
    saidaComparador = `${r.stdout}\n${r.stderr}`;
  } catch (erro) {
    codigoComparador = erro.code ?? 1;
    saidaComparador = `${erro.stdout || ''}\n${erro.stderr || ''}`;
  }
  console.log(`comparador (${temaAtual}): ${saidaComparador.trim()} (código ${codigoComparador})`);
  const textosFiel = extrairTextosDeTempo(filtrarEscopo(fiel.linhas, escopo)).sort();
  const textosPorte = extrairTextosDeTempo(filtrarEscopo(porte.linhas, escopo)).sort();
  const iguais = JSON.stringify(textosFiel) === JSON.stringify(textosPorte);
  console.log(`textos de tempo ${temaAtual}: ${iguais ? 'IGUAIS' : 'DIFERENTES'}`);
  if (!iguais) {
    console.log(`  fiel:  ${JSON.stringify(textosFiel)}`);
    console.log(`  porte: ${JSON.stringify(textosPorte)}`);
  }
  return {iguais, codigoComparador};
}

mkdirSync(SAIDA, {recursive: true});
const ladoFiel = await capturarFiel();
const ladoPorte = await capturarPorte();
const despejoFiel = expandirDespejo(JSON.parse(readFileSync(CAMINHO_FIEL, 'utf8')));
const despejoPorte = expandirDespejo(JSON.parse(readFileSync(CAMINHO_PORTE, 'utf8')));
escreverRenormPorte(despejoFiel, despejoPorte);
const {iguais} = await compararPar(tema, ladoFiel.runtime, ladoPorte.casca);
if (!iguais) {
  throw new Error(`PAR INVÁLIDO (${tema}): textos de tempo divergem entre fiel e porte congelados — ver ${CAMINHO_RELATORIO}`);
}
console.log(`par válido (estatísticas ${tema}): textos de tempo iguais; relatório em ${CAMINHO_RELATORIO}`);
// Limpeza explícita das bases não é feita aqui: o gancho de saída do
// isolamento encerra serves e apaga o armazenamento webview das bases.
