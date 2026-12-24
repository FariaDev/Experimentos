// @ts-check
/* Passeio pelas telas do redesenho no Linux (WebKitGTK) e no Windows (WebView2),
   para olhar o desenho onde não há janela local. Material inventado, base isolada,
   sem rede e tutor de mentira. A tela que falha fica registrada e não para as outras.

   node summa-redesenho/telas/capturar.mjs <binário> <pasta de saída> <claro|escuro> [primeiro|escala]
   `primeiro` abre sem dados (a configuração inicial); `escala` repete o essencial
   com a tela ampliada: 125% no Windows, 200% no Linux. */
import {spawnSync} from 'node:child_process';
import {existsSync, mkdirSync, readFileSync, renameSync, writeFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {ambienteIsolado, conferirSementeSintetica, criarBaseIsolada, lancarAppIsolado} from '../../summa-nativo/tauri/scripts/isolamento-captura.mjs';
import {localizarTauriDriver} from '../../summa-nativo/tauri/scripts/capturar-tauri-webdriver.mjs';
import {semearAbrirRedesenho} from '../../summa-nativo/tauri/scripts/semente-estado-travado.mjs';
import {TELAS} from '../../summa-nativo/tauri/scripts/par-telas/index.mjs';

const RAIZ_TAURI = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'summa-nativo', 'tauri');
const PORTA = 4444;
/* Opcional: `AXE=<caminho do axe.min.js>` confere a acessibilidade de cada tela. */
const AXE = process.env.AXE ? readFileSync(process.env.AXE, 'utf8') : '';
const esperar = (/** @type {number} */ ms) => new Promise((ok) => setTimeout(ok, ms));

/* No Windows, nem o msedgedriver nem a porta de depuração alcançam o app. O roteiro
   fala com a página pelo canal de medição (`medicao.rs`, só em build de prova), e a
   foto sai pelo `PrintWindow`. */
const WINDOWS = process.platform === 'win32';
const JANELA_PS1 = path.join(path.dirname(fileURLToPath(import.meta.url)), 'janela.ps1');
let canal = '';
let pedidos = 0;
/** @param {string} script corpo de função @returns {Promise<any>} */
async function pedir(script) {
  const numero = ++pedidos;
  const codigo = `(() => { try { return JSON.stringify({v: (() => { ${script} })() ?? null}); } catch (e) { return JSON.stringify({erro: String(e)}); } })()`;
  writeFileSync(`${canal}.novo`, `${numero}\n${codigo}`);
  /* O app lê o pedido a cada 60 ms, e o Windows recusa trocar um arquivo aberto. */
  for (let i = 0; ; i++) {
    try { renameSync(`${canal}.novo`, `${canal}.pedido`); break; } catch (erro) { if (i > 40) throw erro; await esperar(25); }
  }
  for (const fim = Date.now() + 15_000; !existsSync(`${canal}.${numero}`);) {
    if (Date.now() > fim) throw new Error('a página não respondeu em 15 s');
    await esperar(40);
  }
  const {v, erro} = JSON.parse(JSON.parse(readFileSync(`${canal}.${numero}`, 'utf8')));
  if (erro) throw new Error(erro);
  return v;
}
/** @param {number} pid @param {string[]} resto @returns {void} */
function janela(pid, ...resto) {
  const r = spawnSync('powershell', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', JANELA_PS1, String(pid), ...resto], {encoding: 'utf8'});
  if (r.status !== 0) throw new Error(`janela.ps1: ${(r.stderr || r.stdout).slice(0, 400)}`);
}

/** @param {string} metodo @param {string} caminho @param {unknown} [corpo] @returns {Promise<any>} */
async function driver(metodo, caminho, corpo) {
  const r = await fetch(`http://127.0.0.1:${PORTA}${caminho}`, {
    method: metodo, headers: {'Content-Type': 'application/json'}, body: corpo === undefined ? undefined : JSON.stringify(corpo),
  });
  const texto = await r.text();
  if (!r.ok) throw new Error(`${metodo} ${caminho}: HTTP ${r.status} ${texto.slice(0, 300)}`);
  return JSON.parse(texto).value;
}

/* Medidas que a foto não diz: o motor, a fonte que valeu e o que vaza da janela. */
const MEDIR = `
  const nome = (e) => e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + (typeof e.className === 'string' && e.className ? '.' + e.className.trim().split(/\\s+/).slice(0, 2).join('.') : '');
  const visiveis = [...document.querySelectorAll('body *')].filter((e) => e.checkVisibility && e.checkVisibility());
  const cortados = visiveis.filter((e) => e.children.length === 0 && e.textContent.trim() && e.scrollWidth > e.clientWidth + 1 && e.clientWidth > 0 && getComputedStyle(e).overflowX !== 'visible' && getComputedStyle(e).textOverflow !== 'ellipsis').slice(0, 12).map((e) => nome(e) + ': ' + e.textContent.trim().slice(0, 40));
  const fora = visiveis.filter((e) => { const r = e.getBoundingClientRect(); return e.matches('button,input,textarea,[role=tab]') && r.width > 0 && (r.right > innerWidth + 1 || r.left < -1); }).slice(0, 12).map(nome);
  const textos = visiveis.flatMap((e) => [...e.childNodes].filter((n) => n.nodeType === 3).map((n) => n.data).concat(['title', 'aria-label', 'placeholder'].map((a) => e.getAttribute(a) || '')).map((t) => [nome(e), t.trim()]));
  const deMac = textos.filter(([, t]) => /[⌘⌥⌃⇧⏎]|\\bMac\\b|macOS|Finder|Ajustes do Sistema|\\bCmd\\b/.test(t)).slice(0, 20).map(([n, t]) => n + ': ' + t.slice(0, 70));
  const barras = visiveis.filter((e) => e.offsetWidth - e.clientWidth > 8 && /auto|scroll/.test(getComputedStyle(e).overflowY) && e.scrollHeight > e.clientHeight + 1).slice(0, 12).map((e) => nome(e) + ': ' + (e.offsetWidth - e.clientWidth) + 'px');
  const pequenos = visiveis.filter((e) => { const r = e.getBoundingClientRect(); return e.matches('button,[role=tab],[role=menuitem]') && r.width > 0 && (r.width < 22 || r.height < 22); }).slice(0, 12).map((e) => { const r = e.getBoundingClientRect(); return nome(e) + ': ' + Math.round(r.width) + 'x' + Math.round(r.height); });
  return {deMac, barras, pequenos, janela: [innerWidth, innerHeight, devicePixelRatio], motor: navigator.userAgent, fonte: getComputedStyle(document.body).fontFamily,
    fontes: [...document.fonts].filter((f) => f.status !== 'loaded' && f.status !== 'unloaded').map((f) => f.family), cortados, fora};`;

/* Desalinhos que o olho perde: ícone fora do centro do botão, vizinhos de linha
   com centros diferentes e listas com o começo do texto torto. Em px, com 1 casa. */
const ALINHAMENTO = `
  const nome = (e) => e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + (typeof e.className === 'string' && e.className ? '.' + e.className.trim().split(/\\s+/).slice(0, 2).join('.') : '');
  const f1 = (n) => Math.round(n * 10) / 10;
  const vis = (e) => { if (!e.checkVisibility || !e.checkVisibility({opacityProperty: true, visibilityProperty: true})) return false; const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && r.right > 0 && r.bottom > 0 && r.left < innerWidth && r.top < innerHeight; };
  const texto = (e) => { const g = document.createRange(); g.selectNodeContents(e); return g.getBoundingClientRect(); };
  const icones = [], linhas = [], colunas = [], alturas = [];
  for (const b of document.querySelectorAll('button,[role=tab],[role=menuitem],a.button,summary')) {
    if (!vis(b)) continue;
    const svg = b.querySelector('svg'), r = b.getBoundingClientRect();
    if (!svg || !vis(svg)) continue;
    const i = svg.getBoundingClientRect(), so = !b.textContent.trim();
    const dy = f1((i.top + i.bottom - r.top - r.bottom) / 2), dx = f1((i.left + i.right - r.left - r.right) / 2);
    if (Math.abs(dy) >= 1 || (so && Math.abs(dx) >= 1)) icones.push(nome(b) + ' dx ' + (so ? dx : '-') + ' dy ' + dy + ' (' + f1(r.width) + 'x' + f1(r.height) + ')');
  }
  for (const p of document.querySelectorAll('body *')) {
    if (!vis(p)) continue;
    const c = getComputedStyle(p), filhos = [...p.children].filter((e) => vis(e) && !['absolute', 'fixed'].includes(getComputedStyle(e).position));
    if (filhos.length < 2) continue;
    const flex = c.display.includes('flex') && !c.flexDirection.startsWith('column');
    if (flex && c.flexWrap === 'nowrap' && filhos.length < 12) {
      const pontos = filhos.map((e) => { const r = e.getBoundingClientRect(); return {e, m: (r.top + r.bottom) / 2, h: r.height}; });
      const baixos = pontos.filter((x) => x.h < 60);
      if (baixos.length > 1) { const ms = baixos.map((x) => x.m), d = Math.max(...ms) - Math.min(...ms); if (d >= 1 && d < 14) linhas.push(nome(p) + ' desvio ' + f1(d) + ': ' + baixos.map((x) => nome(x.e) + '@' + f1(x.m)).join(' ').slice(0, 220)); }
      const bs = pontos.filter((x) => x.e.matches('button,input,select') && x.h < 60).map((x) => f1(x.h));
      if (new Set(bs).size > 1 && Math.max(...bs) - Math.min(...bs) < 10) alturas.push(nome(p) + ': ' + pontos.filter((x) => x.e.matches('button,input,select')).map((x) => nome(x.e) + '=' + f1(x.h)).join(' ').slice(0, 220));
    }
    if ((c.display === 'block' || c.display.includes('grid') || c.flexDirection.startsWith('column')) && filhos.length > 2) {
      const xs = filhos.filter((e) => e.textContent.trim() && getComputedStyle(e).textAlign !== 'center').map((e) => ({e, x: f1(texto(e).left)}));
      const conta = {}; for (const {x} of xs) conta[x] = (conta[x] || 0) + 1;
      const [certo, n] = Object.entries(conta).sort((a, b) => b[1] - a[1])[0] || [];
      if (n > 1) for (const {e, x} of xs) { const d = Math.abs(x - Number(certo)); if (d >= 1 && d <= 9) colunas.push(nome(p) + ' > ' + nome(e) + ' começa ' + f1(x - Number(certo)) + 'px: ' + e.textContent.trim().slice(0, 30)); }
    }
  }
  const conta = (lista) => Object.fromEntries(Object.entries(lista.reduce((o, v) => { o[v] = (o[v] || 0) + 1; return o; }, {})).sort((a, b) => b[1] - a[1]).slice(0, 14));
  const todos = [...document.querySelectorAll('body *')].filter(vis);
  const comTexto = todos.filter((e) => [...e.childNodes].some((n) => n.nodeType === 3 && n.data.trim()) && !e.closest('.katex,.textLayer,.pdf-viewport'));
  return {icones: icones.slice(0, 30), linhas: linhas.slice(0, 30), colunas: colunas.slice(0, 30), alturas: alturas.slice(0, 20),
    letras: conta(comTexto.map((e) => getComputedStyle(e).fontSize + '/' + getComputedStyle(e).fontWeight)), cantos: conta(todos.filter((e) => e.matches('button,input,[role=tab],[role=menu],dialog,section')).map((e) => getComputedStyle(e).borderTopLeftRadius)),
    svg: conta(todos.filter((e) => e.tagName === 'svg').map((e) => { const r = e.getBoundingClientRect(); return f1(r.width) + 'x' + f1(r.height); }))};`;

/* Só as regras que o axe consegue julgar sozinho; o que ele marca como dúvida fica de fora. */
const ACESSIVEL = `const pronto = arguments[arguments.length - 1];
  axe.run(document, {runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa', 'best-practice'], resultTypes: ['violations']})
    .then((r) => pronto(r.violations.map((v) => ({regra: v.id, impacto: v.impact, ajuda: v.help, onde: v.nodes.slice(0, 4).map((n) => n.target.join(' ') + ' | ' + n.html.slice(0, 120)), total: v.nodes.length}))), (e) => pronto({erro: String(e)}));`;

/* Cada passo é código de página que devolve true quando a tela está pronta para a foto. */
const CLICAR = (/** @type {string} */ s) => `const e = document.querySelector(${JSON.stringify(s)}); if (!e) throw Error('sem ' + ${JSON.stringify(s)}); e.click(); return true;`;
const FECHAR = "for (let i = 0; i < 3; i++) document.activeElement?.dispatchEvent(new KeyboardEvent('keydown', {key: 'Escape', bubbles: true})); return true;";

async function principal() {
  const [informado = '', saida = '', tema = '', modo = ''] = process.argv.slice(2);
  if (!existsSync(informado) || !saida || !['claro', 'escuro'].includes(tema) || !['', 'primeiro', 'escala'].includes(modo)) {
    console.error(`capturar: recebido ${JSON.stringify(process.argv.slice(2))}; esperado <binário que exista> <pasta> <claro|escuro> [primeiro|escala]`);
    process.exit(2);
  }
  mkdirSync(saida, {recursive: true});
  const iso = criarBaseIsolada('telas-redesenho');
  const primeiro = modo === 'primeiro', prefixo = modo ? `${modo}-${tema}` : tema;
  const materia = primeiro ? '' : semearAbrirRedesenho(iso, /** @type {any} */ (TELAS)['tutor-sessao'], /** @type {'claro'|'escuro'} */ (tema), 'pt');
  if (!primeiro) conferirSementeSintetica(iso.runtimeDir, materia);
  canal = path.join(iso.base, 'canal');
  const roteiro = path.join(iso.base, 'roteiro.js');
  writeFileSync(roteiro, '/* sem roteiro: o passeio pede passo a passo */');
  const filho = /** @type {import('node:child_process').ChildProcess} */ (lancarAppIsolado(iso, WINDOWS ? path.resolve(informado) : localizarTauriDriver(null), WINDOWS ? [] : ['--port', String(PORTA)], {
    env: ambienteIsolado(iso, {
      SUMMA_NATIVO_CASCA: '1', SUMMA_NATIVO_CASCA_DIR: iso.runtimeDir, SUMMA_NATIVO_TEMA: tema,
      SUMMA_NATIVO_TUTOR_FAKE: '1', SUMMA_NATIVO_FAKE_OPENCODE: path.join(RAIZ_TAURI, 'testes-fakes', 'fake-opencode.mjs'),
      ...(WINDOWS ? {SUMMA_NATIVO_MEDIR_ROTEIRO: roteiro, SUMMA_NATIVO_MEDIR_SAIDA: canal, SUMMA_NATIVO_MEDIR_PEDIDOS: '1'} : {}),
      ...(modo === 'escala' ? {WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS: '--force-device-scale-factor=1.25', GDK_SCALE: '2'} : {}),
      SUMMA_NATIVO_DEBUG: '0', LANG: 'pt_BR.UTF-8', LC_ALL: 'pt_BR.UTF-8',
    }),
    stdio: ['ignore', 'inherit', 'inherit'],
  }));
  /** @type {Record<string, unknown>} */
  const relatorio = {tema, sistema: process.platform};
  let sessao = '';
  const rodar = (/** @type {string} */ script) => WINDOWS ? pedir(script) : driver('POST', `/session/${sessao}/execute/sync`, {script, args: []});
  const tamanho = async (/** @type {number} */ width, /** @type {number} */ height) => WINDOWS
    ? janela(Number(filho.pid), 'tamanho', String(width), String(height)) : driver('POST', `/session/${sessao}/window/rect`, {x: 0, y: 0, width, height});
  const foto = async (/** @type {string} */ nome) => {
    const arquivo = path.resolve(saida, `${prefixo}-${nome}.png`);
    if (WINDOWS) janela(Number(filho.pid), 'foto', arquivo);
    else writeFileSync(arquivo, Buffer.from(await driver('GET', `/session/${sessao}/screenshot`), 'base64'));
    relatorio[nome] = await rodar(MEDIR);
    relatorio[`${nome}:alinhamento`] = await rodar(ALINHAMENTO);
    if (AXE) {
      await rodar(`if (!window.axe) { ${AXE}\n; window.axe = window.axe || axe; } return true;`);
      if (WINDOWS) {
        await rodar(`window.__axe = null; (function () { ${ACESSIVEL} })((r) => { window.__axe = r; }); return true;`);
        await ate('window.__axe');
        relatorio[`${nome}:acessibilidade`] = await rodar('return window.__axe;');
      } else relatorio[`${nome}:acessibilidade`] = await driver('POST', `/session/${sessao}/execute/async`, {script: ACESSIVEL, args: []});
    }
  };
  /** Espera a página cumprir a condição, para não clicar no meio de uma troca. */
  const ate = async (/** @type {string} */ condicao, limite = 20_000) => {
    for (const fim = Date.now() + limite; ;) {
      if (await rodar(`return Boolean(${condicao})`)) return;
      if (Date.now() > fim) throw new Error(`não aconteceu em ${limite / 1000} s: ${condicao}`);
      await esperar(250);
    }
  };
  const LIVRE_PARA_TROCAR = "document.querySelector('#course-tabs [data-id^=\"curso\"]') && !document.querySelector('#course-tabs [data-id^=\"curso\"]').disabled && document.querySelector('#course-tabs [data-id^=\"curso\"]').getAttribute('aria-disabled') !== 'true'";
  const materiaAberta = async () => {
    await ate(LIVRE_PARA_TROCAR);
    await rodar("document.querySelector('#course-tabs [data-id^=\"curso\"]').click(); return true;");
    await ate("document.querySelector('#messages .katex')");
    await ate(LIVRE_PARA_TROCAR);
    await esperar(1500);
  };
  let falhas = 0;
  const tela = async (/** @type {string} */ nome, /** @type {string[]} */ passos, espera = 1200) => {
    try {
      for (const passo of passos) { await rodar(passo); await esperar(espera); }
      await foto(nome);
      console.log(`ok ${prefixo}-${nome}`);
    } catch (erro) {
      falhas += 1;
      relatorio[nome] = {erro: String(erro)};
      console.log(`FALHOU ${prefixo}-${nome}: ${erro}`);
      await foto(`${nome}-falhou`).catch(() => {});
    }
  };
  try {
    for (let i = 0; ; i++) {
      try { await (WINDOWS ? pedir('return 1') : driver('GET', '/status')); break; } catch (erro) { if (i > 60 || filho.exitCode !== null) throw erro; await esperar(400); }
    }
    if (!WINDOWS) sessao = (await driver('POST', '/session', {capabilities: {alwaysMatch: {'tauri:options': {application: path.resolve(informado)}}}})).sessionId;
    await tamanho(1440, 900);
    if (primeiro) {
      await ate("document.querySelector('#setup-next')?.checkVisibility()", 40_000);
      await esperar(1500);
      await tela('inicio', []);
      await tela('materia', [CLICAR('#setup-next'), "const e = document.querySelector('#first-run-name'); if (!e) throw Error('sem o campo do nome'); e.value = 'Cálculo I'; e.dispatchEvent(new Event('input', {bubbles: true})); return true;"]);
      await tela('pasta', [CLICAR('#setup-next')]);
      await tamanho(1024, 700);
      await tela('pasta-estreita', []);
      return falhas;
    }
    for (let i = 0; ; i++) {
      if (await rodar(`return document.body.innerText.includes(${JSON.stringify(materia)}) && document.querySelectorAll('#messages .message').length > 1 && !!document.querySelector('#messages .katex')`).catch(() => false)) break;
      if (i > 80) { await foto('abertura-falhou').catch(() => {}); throw new Error('a conversa inventada não apareceu em 40 s'); }
      await esperar(500);
    }
    await esperar(2000);
    relatorio.abas = await rodar("return [...document.querySelectorAll('#course-tabs [data-id], #tabs-list button, #tabs-list [role=tab]')].map((e) => (e.dataset.id || '') + '|' + e.textContent.trim().slice(0, 40))");
    relatorio.botoes = await rodar("return [...document.querySelectorAll('button')].filter((e) => e.checkVisibility()).map((e) => (e.id || e.className) + '|' + (e.getAttribute('aria-label') || e.textContent.trim()).slice(0, 40))");
    await tela('mesa', []);
    if (modo === 'escala') {
      await tela('config', ["window.dispatchEvent(new KeyboardEvent('keydown', {key: ',', ctrlKey: true, bubbles: true})); return true;"], 2000);
      await rodar(FECHAR);
      await tela('estreita', ["const e = document.querySelector('#tabs-list .tab-open'); if (!e) throw Error('sem aba de PDF'); e.click(); return true;"], 2000);
      await tela('minimal', ["document.querySelector('#side-toggle, .side-toggle').click(); return true;"], 1500);
      return falhas;
    }
    await tela('modelos', [CLICAR('#model-indicator')]);
    await tela('sessoes', [FECHAR, CLICAR('#session-title')]);
    await tela('lateral-chat', [FECHAR, "window.dispatchEvent(new CustomEvent('desk-sidechat-open', {detail: {}})); return true;"], 2000);
    await tela('livros', [FECHAR, CLICAR('#course-tabs [data-id="/livros"]')], 2000);
    await tela('livre', ["const e = [...document.querySelectorAll('#course-tabs [data-id]')].find((x) => /livre/i.test(x.dataset.id + x.textContent)); if (!e) throw Error('sem Livre'); e.click(); return true;"], 2000);
    await materiaAberta().catch((erro) => { falhas += 1; relatorio.volta = String(erro); console.log(`FALHOU ${prefixo}-volta: ${erro}`); });
    await tela('mesa-volta', []);
    for (const [nome, texto] of [['caderno', '^Caderno'], ['plano', '^Plano']]) {
      await tela(nome, [`const e = [...document.querySelectorAll('button,[role=tab]')].find((x) => x.checkVisibility() && new RegExp(${JSON.stringify(texto)}).test(x.textContent.trim())); if (!e) throw Error('sem ' + ${JSON.stringify(nome)}); e.click(); return true;`], 2000);
    }
    await tela('config', ["window.dispatchEvent(new KeyboardEvent('keydown', {key: ',', ctrlKey: true, bubbles: true})); return true;"], 2000);
    for (const secao of ['aparencia', 'tutor', 'atalhos', 'sobre']) await tela(`config-${secao}`, [CLICAR(`#settings-tabs [data-sec="${secao}"]`)]);
    for (const secao of ['materias', 'pdfs', 'escrita', 'leitura', 'dados']) await tela(`config-${secao}`, [CLICAR(`#settings-tabs [data-sec="${secao}"]`)]);
    await tela('guia', [FECHAR, CLICAR('#side-help')], 1500);
    await tela('busca', [FECHAR, CLICAR('#palette-field')]);
    await tela('menu-abas', [FECHAR, CLICAR('#tabs-add')]);
    await tela('menu-tutor', [FECHAR, CLICAR('#chat-more')]);
    await tela('menu-anexar', [FECHAR, CLICAR('#attach')]);
    await tela('calculadora', [FECHAR, CLICAR('#calc-toggle')]);
    await tela('foco', [CLICAR('#calc-toggle'), "document.querySelector('#check').focus({focusVisible: true}); return true;"]);
    await rodar(FECHAR);
    await tamanho(1024, 700);
    await esperar(1500);
    await tela('estreita-config', []);
    await tela('estreita', ["const e = document.querySelector('#tabs-list .tab-open'); if (!e) throw Error('sem aba de PDF'); e.click(); return true;"], 2000);
    await tamanho(1440, 900);
    await tela('minimal', ["document.querySelector('#side-toggle, .side-toggle').click(); return true;"], 1500);
  } catch (erro) {
    falhas += 1;
    relatorio.erro = String(erro);
    console.error(`capturar: ${erro}`);
  } finally {
    writeFileSync(path.join(saida, `${prefixo}.json`), JSON.stringify(relatorio, null, 1));
    if (sessao) await driver('DELETE', `/session/${sessao}`).catch(() => {});
    filho.kill('SIGTERM');
    await esperar(800);
    if (filho.exitCode === null && filho.signalCode === null) filho.kill('SIGKILL');
  }
  return falhas;
}

process.exit(await principal() ? 1 : 0);
