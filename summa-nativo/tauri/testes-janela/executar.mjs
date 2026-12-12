// @ts-check
/* Harness de janela do app Tauri empacotado (Etapa A.2): sobe o .app
   release por processo, dirige por env (contrato de REGRAS.md +
   SUMMA_NATIVO_DEBUG=1 para o espelho de estado), lê eventos do stdout e
   retratos de estado do stderr, e prova a pintura com capturas da janela
   e estatísticas de pixel. Sem driver no macOS — ver TENTATIVA-DRIVER.md
   e README.md desta pasta. Um comando: npm run test:janela (a partir de
   summa-nativo/tauri/). Sai 0 só se todos os casos passarem. */

import {spawn, execFile} from 'node:child_process';
import {existsSync, mkdirSync, rmSync, writeFileSync} from 'node:fs';
import {homedir} from 'node:os';
import {dirname, join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

import {ambienteIsolado, conferirSementeSintetica, criarBaseIsolada} from '../scripts/isolamento-captura.mjs';

const DIR_TESTES = dirname(fileURLToPath(import.meta.url));
const DIR_TAURI = resolve(DIR_TESTES, '..');
const SAIDA = process.env.SUMMA_TESTE_SAIDA ?? join(DIR_TESTES, 'saida');
const iso = criarBaseIsolada('testes-janela');
const BIN = process.env.SUMMA_TESTE_BIN ??
  join(homedir(), 'Library/Caches/summa-nativo/target-tauri/release/bundle/macos/Summa Nativo Tauri.app/Contents/MacOS/summa-nativo-tauri');
const PDF = process.env.SUMMA_TESTE_PDF ?? '/tmp/summa-nativo-1000.pdf';
const JANELA_SWIFT = join(DIR_TAURI, 'scripts', 'janela.swift');
const ATIVAR_SWIFT = join(DIR_TAURI, 'scripts', 'ativar-app.swift');
const PIXEL_SWIFT = join(DIR_TESTES, 'pixel.swift');

/* Regiões da captura da janela (frações da imagem) para o pixel.swift:
   a barra do app fica logo abaixo da titlebar e vale para o tema
   (calibrado nas capturas: media 254 no claro × 32 no escuro);
   página/chat/geogebra são as grandes áreas da fatia. */
const REGIOES = {
  barra: 'barra:0.30,0.045,0.40,0.055',
  pagina: 'pagina:0.05,0.18,0.50,0.65',
  chat: 'chat:0.70,0.16,0.27,0.65',
  geogebra: 'geogebra:0.69,0.14,0.28,0.70',
  /* B.11 fatia 19: centro da mesa da casca (leitores vazios/área do
     material); calibrada na primeira rodada verde (desvio observado
     registrado no retorno do caso). */
  livre: 'livre:0.35,0.20,0.30,0.55',
};

/** Semeia o runtime isolado de um caso casca (padrão das provas das
    fatias B.11: config.json + estado.json do tema). Os bounds são forçados
    em 1191×763 lógicos (2382×1526 px em retina) — o padrão de abertura dos
    dois lados — porque a semente antiga de 1600×1020 nascia cortada pela
    área útil desta tela (1600×803) e quebrava a comparabilidade do par
    (fatias seguintes, Nº3).
    @param {string} dir @param {string} temaEnv */
function semearCascaJanela(dir, temaEnv) {
  rmSync(dir, {recursive: true, force: true});
  mkdirSync(join(dir, 'curso-b1', 'material'), {recursive: true});
  mkdirSync(join(dir, 'estudo'), {recursive: true});
  writeFileSync(join(dir, 'config.json'), `${JSON.stringify({
    vaultPath: '', runtimePath: dir, piPath: '', claudePath: '', xournalPath: '',
    opencodePath: '', courses: [{id: 'curso-b1', name: 'Cálculo ILucas', path: join(dir, 'curso-b1'), color: '#graphite'}],
    hiddenCourses: [],
  })}\n`);
  writeFileSync(join(dir, 'estado.json'), `${JSON.stringify({
    theme: temaEnv === 'escuro' ? 'dark' : 'light',
    chatWidth: 390, pdfSplit: 0.5, releaseNotesSeen: '1.5.3',
    bounds: {x: 69, y: 49, width: 1191, height: 763},
  })}\n`);
  conferirSementeSintetica(dir, 'Cálculo ILucas');
}

class FalhaCaso extends Error {}

/**
 * Afirma com mensagem legível: o que veio e o que se esperava.
 * @param {boolean} condicao
 * @param {unknown} recebido
 * @param {unknown} esperado
 */
function afirmar(condicao, recebido, esperado) {
  if (!condicao) {
    throw new FalhaCaso(`recebido ${JSON.stringify(recebido)}; esperado ${JSON.stringify(esperado)}`);
  }
}

/** @returns {Promise<void>} */
const dormir = (ms) => new Promise((r) => setTimeout(r, ms));

/**
 * @param {string} cmd @param {string[]} args @param {number} timeoutMs
 * @returns {Promise<{stdout: string, stderr: string}>}
 */
function rodarComando(cmd, args, timeoutMs) {
  return new Promise((resolvePromise, reject) => {
    const filho = execFile(cmd, args, {timeout: timeoutMs}, (erro, stdout, stderr) => {
      if (erro) reject(new Error(`${cmd} ${args.join(' ')}: ${erro.message}; stdout=${JSON.stringify(stdout.slice(0, 300))}`));
      else resolvePromise({stdout, stderr});
    });
    filho.on('error', reject);
  });
}

/**
 * Uma subida do app empacotado: processo destacado (grupo próprio para o
 * kill), stdout de eventos do contrato, stderr com o espelho de estado.
 */
class SessaoApp {
  /** @param {Record<string, string>} envExtra @param {string[]} [args] */
  constructor(envExtra, args = ['--pdf', PDF]) {
    this.inicioMs = Date.now();
    this.eventos = [];
    /* B.11 fatia 19: linhas SUMMA_CASCA do stderr (o registrar_log do
       shim da casca) — o espelho SUMMA_TESTE_ESTADO só existe na fatia,
       então o boot da casca se prova por esta linha + pixel. */
    this.casacaLinhas = [];
    /** @type {{estado?: string, pagina?: string, contador?: string, tema?: string, chatFormulas?: number, chatTrechoFinal?: boolean, ggbPronto?: boolean|null}|null} */
    this.retrato = null;
    this.nRetratos = 0;
    this.bufferStdout = '';
    this.bufferStderr = '';
    this.morto = false;

    if (envExtra.SUMMA_NATIVO_CASCA_DIR) {
      semearCascaJanela(envExtra.SUMMA_NATIVO_CASCA_DIR, envExtra.SUMMA_NATIVO_TEMA ?? '');
    }
    /* R16: a casca real é o default do binário; os casos da fatia (calço)
       pedem o opt-out `=0` e uma pasta tmp, nunca a pasta de produção.
       União com a guarda de isolamento: ambienteIsolado por baixo. */
    const env = ambienteIsolado(iso, {
      SUMMA_NATIVO_MEDIR: '1',
      SUMMA_NATIVO_DEBUG: '1',
      SUMMA_NATIVO_CASCA: '0',
      SUMMA_NATIVO_CASCA_DIR: join(SAIDA, 'fatia-run'),
      ...envExtra,
    });
    this.filho = spawn(BIN, args, {env, detached: true, stdio: ['ignore', 'pipe', 'pipe']});
    this.pid = this.filho.pid;
    this.filho.stdout.setEncoding('utf8');
    this.filho.stderr.setEncoding('utf8');
    this.filho.stdout.on('data', (chunk) => {
      this.bufferStdout += chunk;
      let i;
      while ((i = this.bufferStdout.indexOf('\n')) >= 0) {
        const linha = this.bufferStdout.slice(0, i).trim();
        this.bufferStdout = this.bufferStdout.slice(i + 1);
        if (!linha) continue;
        try {
          const ev = JSON.parse(linha);
          if (ev && typeof ev.evento === 'string') this.eventos.push(ev);
        } catch { /* linha que não é do contrato: ignora */ }
      }
    });
    this.filho.stderr.on('data', (chunk) => {
      this.bufferStderr += chunk;
      let i;
      while ((i = this.bufferStderr.indexOf('\n')) >= 0) {
        const linha = this.bufferStderr.slice(0, i);
        this.bufferStderr = this.bufferStderr.slice(i + 1);
        if (linha.includes('SUMMA_CASCA ')) this.casacaLinhas.push(linha.trim());
        const marca = 'SUMMA_TESTE_ESTADO ';
        const pos = linha.indexOf(marca);
        if (pos < 0) continue;
        try {
          this.retrato = JSON.parse(linha.slice(pos + marca.length));
          this.nRetratos += 1;
        } catch { /* retrato truncado no meio: o próximo publicar vem */ }
      }
    });
    this.filho.on('exit', () => { this.morto = true; });
  }

  /** @param {string} nome @returns {boolean} */
  temEvento(nome) { return this.eventos.some((e) => e.evento === nome); }

  /** @param {string} trecho @returns {boolean} */
  temLinhaCasca(trecho) { return this.casacaLinhas.some((l) => l.includes(trecho)); }

  /** @param {string} nome @returns {number|undefined} */
  epochEvento(nome) {
    const ev = this.eventos.find((e) => e.evento === nome);
    return ev ? Number(ev.epoch_ms) : undefined;
  }

  /**
   * Espera, sondando o observável, até o predicado valer ou o prazo cair.
   * A falha carrega o último retrato e os eventos recebidos.
   * @template T
   * @param {(s: SessaoApp) => T} pred @param {number} timeoutMs @param {string} esperado
   * @returns {Promise<T>}
   */
  async aguardar(pred, timeoutMs, esperado) {
    const fim = Date.now() + timeoutMs;
    for (;;) {
      const valor = pred(this);
      if (valor) return valor;
      if (this.morto) {
        throw new FalhaCaso(`processo morreu (pid ${this.pid}) antes de ${esperado}; eventos=${JSON.stringify(this.eventos)} retrato=${JSON.stringify(this.retrato)}`);
      }
      if (Date.now() > fim) {
        throw new FalhaCaso(`após ${(timeoutMs / 1000).toFixed(0)} s sem ${esperado}; eventos=${JSON.stringify(this.eventos)} retrato=${JSON.stringify(this.retrato)} (retratos recebidos: ${this.nRetratos})`);
      }
      await dormir(250);
    }
  }

  /** Captura só a janela do pid (mesmo caminho de scripts/capturar.sh). */
  async fotografar(nomeCaso) {
    await dormir(800); // assenta o último quadro antes da foto
    const caminho = join(SAIDA, `${nomeCaso}.png`);
    let ultimoErro = '';
    for (let tentativa = 1; tentativa <= 4; tentativa++) {
      try {
        /* Fatia curta: ativa o app antes da foto — com a janela oculta o
           WKWebView não pinta e o screencapture sai preto. */
        await rodarComando('swift', [ATIVAR_SWIFT, String(this.pid)], 30000).catch(() => null);
        await dormir(500);
        const {stdout} = await rodarComando('swift', [JANELA_SWIFT, String(this.pid)], 30000);
        const linha = stdout.trim().split('\n')[0] ?? '';
        const wid = linha.split(' ')[0];
        afirmar(/^\d+$/.test(wid), linha, 'janela.swift devolve "<window id> x,y,w,h" para o pid');
        await rodarComando('screencapture', ['-x', '-o', '-l', wid, caminho], 30000);
        afirmar(existsSync(caminho), caminho, 'arquivo PNG da captura existe');
        return caminho;
      } catch (erro) {
        ultimoErro = erro instanceof Error ? erro.message : String(erro);
        await dormir(1000);
      }
    }
    throw new FalhaCaso(`sem captura após 4 tentativas: ${ultimoErro}; esperado janela do pid ${this.pid} capturável`);
  }

  /** Estatísticas de pixel das regiões pedidas na captura. @param {string} caminho @param {string[]} nomes */
  async pixels(caminho, nomes) {
    const spec = nomes.map((n) => REGIOES[n]).join(';');
    afirmar(spec.length > 0, nomes, 'regiões conhecidas do harness');
    const {stdout} = await rodarComando('swift', [PIXEL_SWIFT, caminho, spec], 30000);
    /** @type {Map<string, {media: number, desvio: number}>} */
    const mapa = new Map();
    for (const linha of stdout.trim().split('\n')) {
      if (!linha) continue;
      const r = JSON.parse(linha);
      mapa.set(r.nome, {media: r.media, desvio: r.desvio});
    }
    return mapa;
  }

  async matar() {
    if (!this.pid || this.morto) return;
    try { process.kill(-this.pid, 'SIGTERM'); } catch { try { this.filho.kill('SIGTERM'); } catch { /* já foi */ } }
    await dormir(1500);
    try { process.kill(-this.pid, 'SIGKILL'); } catch { /* já foi */ }
    await dormir(400);
  }
}

/** @typedef {{nome: string, env: Record<string, string>, args?: string[], correr: (s: SessaoApp) => Promise<string>}} Caso */

/** @type {Caso[]} */
const CASOS = [
  {
    nome: 'boot-eventos',
    env: {},
    correr: async (s) => {
      await s.aguardar((x) => x.temEvento('primeira_pintura') && x.temEvento('primeira_pagina_pdf'), 30000, 'eventos primeira_pintura e primeira_pagina_pdf no stdout');
      const pintura = s.epochEvento('primeira_pintura');
      const pagina = s.epochEvento('primeira_pagina_pdf');
      afirmar(pintura !== undefined && pagina !== undefined && pintura <= pagina, {primeira_pintura: pintura, primeira_pagina_pdf: pagina}, 'primeira_pintura ≤ primeira_pagina_pdf (epoch_ms)');
      const foto = await s.fotografar('boot-eventos');
      const px = await s.pixels(foto, ['pagina']);
      const p = px.get('pagina');
      afirmar(p !== undefined && p.media > 180, p, 'região da página clara (media > 180)');
      afirmar(p !== undefined && p.desvio > 8, p, 'página com texto desenhado (desvio > 8; casca vazia é uniforme)');
      return `pintura→página ${pagina - pintura} ms; página media=${p.media} desvio=${p.desvio}`;
    },
  },
  {
    nome: 'primeira-pagina',
    env: {},
    correr: async (s) => {
      await s.aguardar((x) => x.temEvento('primeira_pagina_pdf'), 30000, 'evento primeira_pagina_pdf (PDF de 1000 pp. aberto)');
      const r = await s.aguardar((x) => (x.retrato?.pagina ?? '').includes('física 1 de 1000') ? x.retrato : null, 15000, 'retrato com pagina "física 1 de 1000"');
      afirmar((r?.pagina ?? '').includes('impressa i'), r?.pagina, 'página física 1 com impressa "i" (prefácio i–x)');
      return `pagina=${JSON.stringify(r?.pagina)}`;
    },
  },
  {
    nome: 'salto-impressa-700',
    env: {SUMMA_NATIVO_IR_IMPRESSA: '700'},
    correr: async (s) => {
      const r = await s.aguardar((x) => (x.retrato?.pagina ?? '').includes('física 710 de 1000') ? x.retrato : null, 30000, 'retrato com pagina "física 710 de 1000" após SUMMA_NATIVO_IR_IMPRESSA=700');
      afirmar((r?.pagina ?? '').includes('impressa 700'), r?.pagina, 'impressa 700 exibida junto da física 710');
      const foto = await s.fotografar('salto-impressa-700');
      const px = await s.pixels(foto, ['pagina']);
      const p = px.get('pagina');
      afirmar(p !== undefined && p.desvio > 8, p, 'página 710 pintada na tela (desvio > 8)');
      return `pagina=${JSON.stringify(r?.pagina)} pagina_px desvio=${p.desvio}`;
    },
  },
  {
    nome: 'busca-contador',
    env: {SUMMA_NATIVO_BUSCAR: 'quaterniao'},
    correr: async (s) => {
      const r = await s.aguardar((x) => (x.retrato?.contador === '1 de 3') ? x.retrato : null, 60000, 'contador "1 de 3" para o termo quaterniao (3 ocorrências no PDF sintético)');
      afirmar(r?.contador === '1 de 3', r?.contador, '"1 de 3" exato');
      const foto = await s.fotografar('busca-contador');
      const px = await s.pixels(foto, ['pagina']);
      const p = px.get('pagina');
      afirmar(p !== undefined && p.desvio > 8, p, 'página da ocorrência pintada com destaque (desvio > 8)');
      return `contador=${JSON.stringify(r?.contador)} pagina=${JSON.stringify(r?.pagina)}`;
    },
  },
  {
    nome: 'chat-formulas',
    env: {},
    correr: async (s) => {
      const r = await s.aguardar((x) => (x.retrato?.chatTrechoFinal && (x.retrato?.chatFormulas ?? 0) >= 5) ? x.retrato : null, 30000, 'streaming do chat completo (trecho final presente) com ≥ 5 fórmulas KaTeX renderizadas');
      const foto = await s.fotografar('chat-formulas');
      const px = await s.pixels(foto, ['chat']);
      const c = px.get('chat');
      afirmar(c !== undefined && c.desvio > 4, c, 'painel do chat com texto e fórmulas pintados (desvio > 4)');
      return `fórmulas KaTeX=${r?.chatFormulas} chat_px media=${c.media} desvio=${c.desvio}`;
    },
  },
  {
    nome: 'geogebra-carregado',
    env: {SUMMA_NATIVO_CAPTURA_ABA: 'geogebra'},
    correr: async (s) => {
      const r = await s.aguardar((x) => x.retrato?.ggbPronto === true ? x.retrato : null, 45000, 'ggbPronto=true (appletOnLoad do ggb.html, precisa de rede na 1ª abertura)');
      afirmar(r?.ggbPronto === true, r?.ggbPronto, 'true');
      const foto = await s.fotografar('geogebra-carregado');
      const px = await s.pixels(foto, ['geogebra']);
      const g = px.get('geogebra');
      afirmar(g !== undefined && g.desvio > 6 && g.media > 180, g, 'applet desenhado na aba lateral (desvio > 6 e media > 180; carregamento é quase uniforme)');
      return `ggbPronto=${r?.ggbPronto} geogebra_px media=${g.media} desvio=${g.desvio}`;
    },
  },
  {
    nome: 'tema-claro',
    env: {SUMMA_NATIVO_TEMA: 'claro'},
    correr: async (s) => {
      const r = await s.aguardar((x) => (x.retrato?.tema === 'claro' && x.temEvento('primeira_pagina_pdf')) ? x.retrato : null, 30000, 'retrato tema=claro com o PDF aberto');
      afirmar(r?.tema === 'claro', r?.tema, '"claro"');
      const foto = await s.fotografar('tema-claro');
      const px = await s.pixels(foto, ['barra']);
      const b = px.get('barra');
      afirmar(b !== undefined && b.media > 150, b, 'barra do app clara (media > 150; --superficie claro = 255)');
      return `tema=${r?.tema} barra media=${b.media}`;
    },
  },
  {
    /* B.11 fatia 19: boot da casca direto na aba Livre
       (SUMMA_NATIVO_CASCA_LIVRE=1, DECISÃO D1 da fatia). Sem --pdf:
       a casca parte da loja livre, não de um material de partida.
       Prova: linha REAL do boot livre no stderr + mesa pintada. */
    nome: 'casca-livre',
    env: {
      SUMMA_NATIVO_CASCA: '1', SUMMA_NATIVO_CASCA_LIVRE: '1',
      SUMMA_NATIVO_CASCA_DIR: join(SAIDA, 'casca-livre-run'),
      SUMMA_NATIVO_TEMA: 'claro', SUMMA_NATIVO_TUTOR_FAKE: '1',
    },
    args: [],
    correr: async (s) => {
      await s.aguardar((x) => x.temLinhaCasca('REAL desk.livre.boot') ? x.casacaLinhas : null, 60000, 'linha SUMMA_CASCA REAL desk.livre.boot no stderr (boot da aba Livre)');
      const linha = s.casacaLinhas.find((l) => l.includes('REAL desk.livre.boot')) ?? '';
      const foto = await s.fotografar('casca-livre');
      const px = await s.pixels(foto, ['livre', 'barra']);
      const m = px.get('livre');
      const b = px.get('barra');
      afirmar(m !== undefined && m.desvio > 3, m, 'mesa da aba Livre pintada (desvio > 3; casca vazia é uniforme)');
      afirmar(b !== undefined && b.media > 150, b, 'barra do app clara (media > 150)');
      return `${linha.trim()} livre_px media=${m.media} desvio=${m.desvio} barra media=${b.media}`;
    },
  },
  {
    /* Contraste do boot em curso (mesma semente, sem a env livre):
       nenhuma linha livre.boot pode aparecer. */
    nome: 'casca-curso',
    env: {
      SUMMA_NATIVO_CASCA: '1',
      SUMMA_NATIVO_CASCA_DIR: join(SAIDA, 'casca-curso-run'),
      SUMMA_NATIVO_TEMA: 'claro', SUMMA_NATIVO_TUTOR_FAKE: '1',
    },
    args: [],
    correr: async (s) => {
      await s.aguardar((x) => x.casacaLinhas.some((l) => /REAL desk\./.test(l)) ? x.casacaLinhas : null, 60000, 'alguma linha SUMMA_CASCA REAL desk.* no stderr (boot da casca em curso)');
      afirmar(!s.temLinhaCasca('livre.boot'), s.casacaLinhas.filter((l) => l.includes('livre')).length, 'sem boot livre no modo curso (0 linhas livre.boot)');
      const foto = await s.fotografar('casca-curso');
      const px = await s.pixels(foto, ['livre', 'barra']);
      const m = px.get('livre');
      const b = px.get('barra');
      afirmar(m !== undefined && m.desvio > 3, m, 'mesa do curso pintada (desvio > 3)');
      afirmar(b !== undefined && b.media > 150, b, 'barra do app clara (media > 150)');
      return `linhas casca=${s.casacaLinhas.length} livre_px media=${m.media} desvio=${m.desvio} barra media=${b.media}`;
    },
  },
  {
    nome: 'tema-escuro',
    env: {SUMMA_NATIVO_TEMA: 'escuro'},
    correr: async (s) => {
      const r = await s.aguardar((x) => (x.retrato?.tema === 'escuro' && x.temEvento('primeira_pagina_pdf')) ? x.retrato : null, 30000, 'retrato tema=escuro com o PDF aberto');
      afirmar(r?.tema === 'escuro', r?.tema, '"escuro"');
      const foto = await s.fotografar('tema-escuro');
      const px = await s.pixels(foto, ['barra']);
      const b = px.get('barra');
      afirmar(b !== undefined && b.media < 110, b, 'barra do app escura (media < 110; --superficie escuro ≈ 34)');
      return `tema=${r?.tema} barra media=${b.media}`;
    },
  },
];

async function garantirPdf() {
  if (existsSync(PDF)) return;
  const gerador = join(DIR_TAURI, '..', 'comum', 'gerar_pdf.py');
  console.log(`PDF ausente em ${PDF}; gerando com ${gerador}…`);
  await rodarComando('python3', ['-I', gerador, PDF], 30000);
}

async function principal() {
  mkdirSync(SAIDA, {recursive: true});
  console.log(`binário: ${BIN}`);
  console.log(`pdf:     ${PDF}`);
  console.log(`saída:   ${SAIDA}`);
  const carga = process.env.SUMMA_TESTE_CARGA ?? '';
  if (carga) console.log(`carga:   ${carga}`);

  if (!existsSync(BIN)) {
    console.log('\nFALHA preflight: binário release não encontrado.');
    console.log('Build pela trava (a partir de summa-nativo/tauri/):');
    console.log('  export CARGO_TARGET_DIR=$HOME/Library/Caches/summa-nativo/target-tauri');
    console.log('  ../comum/pesado.sh npm run tauri build');
    console.log('ou aponte SUMMA_TESTE_BIN para o binário do .app.');
    process.exit(1);
  }
  await garantirPdf();

  const soCasos = (process.env.SUMMA_TESTE_SO ?? '').split(',').map((x) => x.trim()).filter(Boolean);
  const casos = soCasos.length ? CASOS.filter((c) => soCasos.includes(c.nome)) : CASOS;
  afirmar(casos.length > 0, soCasos, 'nomes de caso conhecidos: ' + CASOS.map((c) => c.nome).join(', '));

  let passaram = 0;
  const falhas = [];
  const inicioTotal = Date.now();
  for (const caso of CASOS) {
    if (!casos.includes(caso)) continue;
    const inicio = Date.now();
    const sessao = new SessaoApp(caso.env, caso.args);
    let detalhe = '';
    try {
      afirmar(sessao.pid !== undefined, sessao.pid, 'pid do app empacotado');
      detalhe = await caso.correr(sessao);
      passaram += 1;
      console.log(`✓ ${caso.nome} (${((Date.now() - inicio) / 1000).toFixed(1)} s) ${detalhe}`);
    } catch (erro) {
      const msg = erro instanceof Error ? erro.message : String(erro);
      falhas.push(`${caso.nome}: ${msg}`);
      console.log(`✗ ${caso.nome} (${((Date.now() - inicio) / 1000).toFixed(1)} s): ${msg}`);
    } finally {
      await sessao.matar();
      await dormir(400);
    }
  }

  console.log(`\n${passaram}/${casos.length} casos passaram em ${((Date.now() - inicioTotal) / 1000).toFixed(1)} s; fotos em ${SAIDA}`);
  if (falhas.length) {
    console.log('FALHAS:');
    for (const f of falhas) console.log(`  - ${f}`);
    process.exit(1);
  }
}

principal().catch((erro) => {
  console.log(`FALHA do harness: ${erro instanceof Error ? erro.message : String(erro)}`);
  process.exit(1);
});
