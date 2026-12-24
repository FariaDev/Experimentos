// @ts-check
/* Passeio pelas telas do redesenho no Linux (WebKitGTK) e no Windows (WebView2),
   para olhar o desenho onde não há janela local. Material inventado, base isolada,
   sem rede e tutor de mentira. A tela que falha fica registrada e não para as outras.

   node summa-redesenho/telas/capturar.mjs <binário> <pasta de saída> <claro|escuro> */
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
  return {janela: [innerWidth, innerHeight, devicePixelRatio], motor: navigator.userAgent, fonte: getComputedStyle(document.body).fontFamily,
    fontes: [...document.fonts].filter((f) => f.status !== 'loaded' && f.status !== 'unloaded').map((f) => f.family), cortados, fora};`;

/* Só as regras que o axe consegue julgar sozinho; o que ele marca como dúvida fica de fora. */
const ACESSIVEL = `const pronto = arguments[arguments.length - 1];
  axe.run(document, {runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa', 'best-practice'], resultTypes: ['violations']})
    .then((r) => pronto(r.violations.map((v) => ({regra: v.id, impacto: v.impact, ajuda: v.help, onde: v.nodes.slice(0, 4).map((n) => n.target.join(' ') + ' | ' + n.html.slice(0, 120)), total: v.nodes.length}))), (e) => pronto({erro: String(e)}));`;

/* Cada passo é código de página que devolve true quando a tela está pronta para a foto. */
const CLICAR = (/** @type {string} */ s) => `const e = document.querySelector(${JSON.stringify(s)}); if (!e) throw Error('sem ' + ${JSON.stringify(s)}); e.click(); return true;`;
const FECHAR = "for (let i = 0; i < 3; i++) document.activeElement?.dispatchEvent(new KeyboardEvent('keydown', {key: 'Escape', bubbles: true})); return true;";

async function principal() {
  const [informado = '', saida = '', tema = ''] = process.argv.slice(2);
  if (!existsSync(informado) || !saida || !['claro', 'escuro'].includes(tema)) {
    console.error(`capturar: recebido ${JSON.stringify(process.argv.slice(2))}; esperado <binário que exista> <pasta> <claro|escuro>`);
    process.exit(2);
  }
  mkdirSync(saida, {recursive: true});
  const iso = criarBaseIsolada('telas-redesenho');
  const materia = semearAbrirRedesenho(iso, /** @type {any} */ (TELAS)['tutor-sessao'], /** @type {'claro'|'escuro'} */ (tema), 'pt');
  conferirSementeSintetica(iso.runtimeDir, materia);
  canal = path.join(iso.base, 'canal');
  const roteiro = path.join(iso.base, 'roteiro.js');
  writeFileSync(roteiro, '/* sem roteiro: o passeio pede passo a passo */');
  const filho = /** @type {import('node:child_process').ChildProcess} */ (lancarAppIsolado(iso, WINDOWS ? path.resolve(informado) : localizarTauriDriver(null), WINDOWS ? [] : ['--port', String(PORTA)], {
    env: ambienteIsolado(iso, {
      SUMMA_NATIVO_CASCA: '1', SUMMA_NATIVO_CASCA_DIR: iso.runtimeDir, SUMMA_NATIVO_TEMA: tema,
      SUMMA_NATIVO_TUTOR_FAKE: '1', SUMMA_NATIVO_FAKE_OPENCODE: path.join(RAIZ_TAURI, 'testes-fakes', 'fake-opencode.mjs'),
      ...(WINDOWS ? {SUMMA_NATIVO_MEDIR_ROTEIRO: roteiro, SUMMA_NATIVO_MEDIR_SAIDA: canal, SUMMA_NATIVO_MEDIR_PEDIDOS: '1'} : {}),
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
    const arquivo = path.resolve(saida, `${tema}-${nome}.png`);
    if (WINDOWS) janela(Number(filho.pid), 'foto', arquivo);
    else writeFileSync(arquivo, Buffer.from(await driver('GET', `/session/${sessao}/screenshot`), 'base64'));
    relatorio[nome] = await rodar(MEDIR);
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
      console.log(`ok ${tema}-${nome}`);
    } catch (erro) {
      falhas += 1;
      relatorio[nome] = {erro: String(erro)};
      console.log(`FALHOU ${tema}-${nome}: ${erro}`);
      await foto(`${nome}-falhou`).catch(() => {});
    }
  };
  try {
    for (let i = 0; ; i++) {
      try { await (WINDOWS ? pedir('return 1') : driver('GET', '/status')); break; } catch (erro) { if (i > 60 || filho.exitCode !== null) throw erro; await esperar(400); }
    }
    if (!WINDOWS) sessao = (await driver('POST', '/session', {capabilities: {alwaysMatch: {'tauri:options': {application: path.resolve(informado)}}}})).sessionId;
    await tamanho(1440, 900);
    for (let i = 0; ; i++) {
      if (await rodar(`return document.body.innerText.includes(${JSON.stringify(materia)}) && document.querySelectorAll('#messages .message').length > 1 && !!document.querySelector('#messages .katex')`).catch(() => false)) break;
      if (i > 80) { await foto('abertura-falhou').catch(() => {}); throw new Error('a conversa inventada não apareceu em 40 s'); }
      await esperar(500);
    }
    await esperar(2000);
    relatorio.abas = await rodar("return [...document.querySelectorAll('#course-tabs [data-id], #tabs-list button, #tabs-list [role=tab]')].map((e) => (e.dataset.id || '') + '|' + e.textContent.trim().slice(0, 40))");
    relatorio.botoes = await rodar("return [...document.querySelectorAll('button')].filter((e) => e.checkVisibility()).map((e) => (e.id || e.className) + '|' + (e.getAttribute('aria-label') || e.textContent.trim()).slice(0, 40))");
    await tela('mesa', []);
    await tela('modelos', [CLICAR('#model-indicator')]);
    await tela('sessoes', [FECHAR, CLICAR('#session-title')]);
    await tela('lateral-chat', [FECHAR, "window.dispatchEvent(new CustomEvent('desk-sidechat-open', {detail: {}})); return true;"], 2000);
    await tela('livros', [FECHAR, CLICAR('#course-tabs [data-id="/livros"]')], 2000);
    await tela('livre', ["const e = [...document.querySelectorAll('#course-tabs [data-id]')].find((x) => /livre/i.test(x.dataset.id + x.textContent)); if (!e) throw Error('sem Livre'); e.click(); return true;"], 2000);
    await materiaAberta().catch((erro) => { falhas += 1; relatorio.volta = String(erro); console.log(`FALHOU ${tema}-volta: ${erro}`); });
    await tela('mesa-volta', []);
    for (const [nome, texto] of [['caderno', '^Caderno'], ['plano', '^Plano']]) {
      await tela(nome, [`const e = [...document.querySelectorAll('button,[role=tab]')].find((x) => x.checkVisibility() && new RegExp(${JSON.stringify(texto)}).test(x.textContent.trim())); if (!e) throw Error('sem ' + ${JSON.stringify(nome)}); e.click(); return true;`], 2000);
    }
    await tela('config', ["window.dispatchEvent(new KeyboardEvent('keydown', {key: ',', ctrlKey: true, bubbles: true})); return true;"], 2000);
    for (const secao of ['aparencia', 'tutor', 'atalhos', 'sobre']) await tela(`config-${secao}`, [CLICAR(`#settings-tabs [data-sec="${secao}"]`)]);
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
    writeFileSync(path.join(saida, `${tema}.json`), JSON.stringify(relatorio, null, 1));
    if (sessao) await driver('DELETE', `/session/${sessao}`).catch(() => {});
    filho.kill('SIGTERM');
    await esperar(800);
    if (filho.exitCode === null && filho.signalCode === null) filho.kill('SIGKILL');
  }
  process.exit(falhas ? 1 : 0);
}

await principal();
