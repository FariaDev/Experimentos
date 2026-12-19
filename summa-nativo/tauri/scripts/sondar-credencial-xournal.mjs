// @ts-check
/* Sonda de credencial da fatia xournal-Bp (B'): cria uma cópia temporária
   do login FORA do repo com o mínimo necessário — `auth.json` e os
   configs do provedor — e NUNCA o `opencode.db` real. Sobe um
   `opencode serve` efêmero com HOME/TMPDIR/XDG só da cópia, lê
   `/api/model`, escolhe um modelo grátis custo-zero COM imagem do
   provedor `opencode` (o caminho da decisão B', longe do
   `opencode-go` que recusou credencial em 16/12) e manda um turno
   mínimo com a foto sintética do Xournal++ (token 7429). Veredito:
   `aceito` só com o token na resposta; falha/limite do provedor é
   `recusado` (a fatia para em (A) e o login do Lucas é pedido); sem
   texto e sem falha é `inconclusivo`. Uso:
     node scripts/sondar-credencial-xournal.mjs --saida <dir> \
       [--modelo opencode/<id-free>] [--imagem <png>] [--token 7429] [--tempo 240]
   Código de saída: 0 aceito; 3 recusado/inconclusivo; 1 erro antes do
   veredito. Nada de token/senha/conteúdo de auth.json em log ou saída. */
import {randomBytes, randomUUID} from 'node:crypto';
import {
  chmodSync, copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync,
} from 'node:fs';
import {homedir, tmpdir} from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

import {
  ambienteIsolado, criarBaseIsolada, encerrarOpencodeServeDaBaseSincrono,
  exigirSemServeSobrevivente, lancarAppIsolado, registrarRaizDaProva,
} from './isolamento-captura.mjs';
import {modelosCustoZeroDoCatalogo} from './modelo-gratis-ao-vivo.mjs';

const RAIZ_TAURI = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const USO = 'uso: node scripts/sondar-credencial-xournal.mjs --saida <dir> '
  + '[--modelo opencode/<id-free>] [--imagem <png>] [--token 7429] [--tempo 240]';

/**
 * Sanitiza texto de sonda: nada de Bearer/Basic, chave `sk-`, hex longo
 * (token) ou data URL de imagem vai para log/saída.
 * @param {unknown} texto @returns {string}
 */
export function sanitizarSonda(texto) {
  return String(texto)
    .replace(/Bearer\s+[A-Za-z0-9._~+/=-]+/gi, 'Bearer <redigido>')
    .replace(/Basic\s+[A-Za-z0-9+/=]+/gi, 'Basic <redigido>')
    .replace(/sk-[A-Za-z0-9_-]{8,}/g, 'sk-<redigido>')
    .replace(/\b[A-Fa-f0-9]{32,}\b/g, '<hex-redigido>')
    .replace(/data:image\/[a-z]+;base64,[A-Za-z0-9+/=]+/gi, 'data:image/<redigido>');
}

/**
 * O candidato da sonda: sem `--modelo`, o primeiro grátis+imagem do
 * provedor `opencode` em ordem determinística; com `--modelo`, ele
 * precisa estar entre os grátis+imagem provados e ser do provedor
 * `opencode` (o `opencode-go` é o caminho da credencial recusada).
 * Sem candidato `opencode`, devolve null (a sonda para em (A)).
 * @param {{provider: string, id: string, idCompleto: string}[]} candidatos
 * @param {string} [modeloPedido] @returns {{provider: string, id: string, idCompleto: string} | null}
 */
export function candidatoDaSonda(candidatos, modeloPedido = '') {
  if (modeloPedido) {
    const achado = candidatos.find((c) => c.idCompleto === modeloPedido);
    if (!achado) {
      throw new Error(`modelo ${modeloPedido} não está entre os grátis+imagem provados: `
        + `${candidatos.map((c) => c.idCompleto).join(', ')}`);
    }
    if (achado.provider !== 'opencode') {
      throw new Error(`modelo ${modeloPedido} não é do provedor opencode (a sonda B' usa só o caminho grátis opencode)`);
    }
    return achado;
  }
  return candidatos.find((c) => c.provider === 'opencode') || null;
}

/**
 * Veredito da sonda: o token da imagem na resposta é `aceito`; falha do
 * provedor (credencial/limite) é `recusado`; sem texto e sem falha é
 * `inconclusivo`.
 * @param {{fim: string|null, textoAssistente?: string, erros?: unknown[]}} estado
 * @param {string} [token] @returns {'aceito'|'recusado'|'inconclusivo'}
 */
export function classificarSonda({fim, textoAssistente = '', erros = []}, token = '7429') {
  if (String(textoAssistente).includes(token)) return 'aceito';
  if (fim === 'failed' || fim === 'interrupted') return 'recusado';
  if (fim === 'idle' && erros.length === 0) return 'inconclusivo';
  if (fim === 'succeeded') return 'inconclusivo';
  return erros.length > 0 ? 'recusado' : 'inconclusivo';
}

/** @param {string[]} argv @returns {{saida: string, modelo: string, imagem: string, token: string, tempo: number}} */
function analisarArgumentos(argv) {
  /** @param {string} nome @returns {string} */
  const valor = (nome) => (argv.includes(nome) ? argv[argv.indexOf(nome) + 1] || '' : '');
  const saida = valor('--saida');
  if (!saida) throw new Error(USO);
  const tempo = Number(valor('--tempo') || 240);
  if (!Number.isFinite(tempo) || tempo <= 0) throw new Error(`--tempo inválido; ${USO}`);
  return {
    saida,
    modelo: valor('--modelo'),
    imagem: valor('--imagem') || path.join(RAIZ_TAURI, 'capturas-xournal-b1', 'fiel-claro-xournal.png'),
    token: valor('--token') || '7429',
    tempo,
  };
}

/**
 * Apaga só a cópia que esta sonda criou (prefixo e pasta temporária).
 * @param {string} copia
 */
function apagarCopia(copia) {
  if (!copia) return;
  if (!path.basename(copia).startsWith('xournal-Bp-sonda-')) {
    throw new Error(`recusa apagar pasta fora do padrão da sonda: ${copia}`);
  }
  if (path.resolve(path.dirname(copia)) !== path.resolve(tmpdir())) {
    throw new Error(`recusa apagar pasta fora da temporária do sistema: ${copia}`);
  }
  rmSync(copia, {recursive: true, force: true});
}

/**
 * Define o modelo da sessão pelas formas que o serve aceita, parando na
 * primeira 2xx.
 * @param {(metodo: string, rota: string, corpo?: unknown, timeoutMs?: number) => Promise<{status: number, ok: boolean, payload: any}>} pedir
 * @param {string} idSessao @param {{provider: string, id: string}} escolhido
 * @returns {Promise<{status: number, forma: string}>}
 */
async function definirModelo(pedir, idSessao, escolhido) {
  const variantes = [
    {forma: 'providerID+id', corpo: {model: {providerID: escolhido.provider, id: escolhido.id}}},
    {forma: 'provider+id', corpo: {model: {provider: escolhido.provider, id: escolhido.id}}},
    {forma: 'string', corpo: {model: `${escolhido.provider}/${escolhido.id}`}},
  ];
  let ultimo = {status: 0, forma: 'nenhuma'};
  for (const variante of variantes) {
    const troca = await pedir('POST', `/api/session/${encodeURIComponent(idSessao)}/model`, variante.corpo, 60000);
    ultimo = {status: troca.status, forma: variante.forma};
    if (troca.ok) break;
  }
  return ultimo;
}

/**
 * Executa a sonda e devolve o resultado sanitizado (sem token nem auth).
 * @param {{saida: string, modelo: string, imagem: string, token: string, tempo: number}} opcoes
 * @returns {Promise<Record<string, any>>}
 */
async function executarSonda(opcoes) {
  const casa = process.env.HOME || homedir();
  const AUTH = path.join(casa, '.local/share/opencode/auth.json');
  const pastaConfig = path.join(casa, '.config/opencode');
  const origemConfig = path.join(pastaConfig, 'opencode.json');
  const binario = process.env.OPENCODE_BIN || path.join(casa, '.opencode/bin/opencode');
  if (!existsSync(AUTH)) throw new Error(`auth.json não achado em ${AUTH}; sem login não há sonda`);
  if (!existsSync(binario)) throw new Error(`opencode não achado em ${binario} (OPENCODE_BIN pode apontar outro)`);
  if (!existsSync(opcoes.imagem)) throw new Error(`imagem da sonda não achada em ${opcoes.imagem}`);

  const resultado = {
    data: new Date().toISOString(),
    veredito: 'inconclusivo',
    motivo: '',
    copia: '<copia>',
    semBancoInicial: false,
    bancoDaCopiaBytes: null,
    modelos: [],
    candidatosOpencode: [],
    modelo: null,
    custoZero: true,
    imagem: true,
    criacaoSessao: null,
    trocaModelo: null,
    envio: null,
    eventoFim: null,
    tiposEvento: {},
    erroProvedor: [],
    tokenNaResposta: false,
    textoAssistente: '',
    limpeza: 'não executada',
  };

  const copia = mkdtempSync(path.join(tmpdir(), 'xournal-Bp-sonda-'));
  let iso;
  let filho;
  let abortarSse = null;
  try {
    const xdgData = path.join(copia, 'xdg-data');
    const xdgConfig = path.join(copia, 'xdg-config');
    mkdirSync(path.join(xdgData, 'opencode'), {recursive: true});
    mkdirSync(path.join(xdgConfig, 'opencode'), {recursive: true});
    copyFileSync(AUTH, path.join(xdgData, 'opencode/auth.json'));
    chmodSync(path.join(xdgData, 'opencode/auth.json'), 0o600);
    copyFileSync(origemConfig, path.join(xdgConfig, 'opencode/opencode.json'));
    chmodSync(path.join(xdgConfig, 'opencode/opencode.json'), 0o600);
    const origemJsonc = path.join(pastaConfig, 'opencode.jsonc');
    if (existsSync(origemJsonc)) {
      copyFileSync(origemJsonc, path.join(xdgConfig, 'opencode/opencode.jsonc'));
      chmodSync(path.join(xdgConfig, 'opencode/opencode.jsonc'), 0o600);
    }
    resultado.semBancoInicial = !existsSync(path.join(xdgData, 'opencode/opencode.db'));
    if (!resultado.semBancoInicial) throw new Error('cópia nasceu com opencode.db; esperado só auth+config');

    iso = criarBaseIsolada('xournal-Bp-sonda', path.join(copia, 'base-sonda'));
    registrarRaizDaProva(iso, xdgData);
    registrarRaizDaProva(iso, xdgConfig);
    const workspace = path.join(iso.base, 'workspace');
    mkdirSync(workspace, {recursive: true});

    const senha = randomBytes(32).toString('base64url');
    const env = ambienteIsolado(iso, {OPENCODE_DISABLE_AUTOUPDATE: '1'});
    env.XDG_DATA_HOME = xdgData;
    env.XDG_CONFIG_HOME = xdgConfig;
    for (const k of Object.keys(env)) {
      if (/^(OPENAI_API_KEY|OPENCODE_(API_KEY|CONFIG|CONFIG_DIR|CONFIG_CONTENT|MODELS_PATH|MODELS_URL|SERVER_PASSWORD)|SUMMA_NATIVO_FAKE_OPENCODE|LEARNING_DESK_(OPENCODE|RUNTIME))$/i.test(k)) delete env[k];
    }
    env.OPENCODE_PASSWORD = senha;

    filho = lancarAppIsolado(iso, binario, ['serve', '--hostname', '127.0.0.1', '--port', '0'],
      {cwd: workspace, env, stdio: ['ignore', 'pipe', 'pipe']});
    console.log(sanitizarSonda(`serve lançado pid=${filho.pid} (cópia <copia>)`));
    const base = await new Promise((resolve, reject) => {
      let saidaServe = '';
      const limite = setTimeout(() => reject(new Error(`serve não anunciou a porta; saída=${saidaServe.slice(-400)}`)), 60000);
      const olhar = (/** @type {Buffer} */ pedaco) => {
        saidaServe += String(pedaco);
        const achado = /listening on (http:\/\/127\.0\.0\.1:\d+)/.exec(saidaServe);
        if (achado) { clearTimeout(limite); resolve(achado[1]); }
      };
      filho?.stdout?.on('data', olhar);
      filho?.stderr?.on('data', olhar);
    });
    console.log(sanitizarSonda(`serve em ${base}`));
    const auth = `Basic ${Buffer.from(`opencode:${senha}`).toString('base64')}`;
    /** @param {string} metodo @param {string} rota @param {unknown} [corpo] @param {number} [timeoutMs] */
    const pedir = async (metodo, rota, corpo, timeoutMs = 120000) => {
      const controlador = new AbortController();
      const timer = setTimeout(() => controlador.abort(), timeoutMs);
      try {
        const resp = await fetch(`${base}${rota}`, {
          method: metodo,
          headers: {authorization: auth, accept: 'application/json', ...(corpo !== undefined ? {'content-type': 'application/json'} : {})},
          body: corpo !== undefined ? JSON.stringify(corpo) : undefined,
          signal: controlador.signal,
        });
        const texto = await resp.text().catch(() => '');
        let payload = null;
        try { payload = texto ? JSON.parse(texto) : null; } catch { /* texto puro */ }
        return {status: resp.status, ok: resp.ok, payload};
      } finally { clearTimeout(timer); }
    };

    let catalogo = null;
    for (let tentativa = 0; tentativa < 30 && catalogo === null; tentativa++) {
      const resp = await pedir('GET', '/api/model', undefined, 30000).catch(() => null);
      if (resp?.status === 200 && Array.isArray(resp.payload?.data) && resp.payload.data.length > 0) catalogo = resp.payload;
      else await new Promise((r) => setTimeout(r, 2000));
    }
    if (!catalogo) throw new Error('/api/model da cópia não devolveu modelos em 30 leituras');
    const candidatos = modelosCustoZeroDoCatalogo(catalogo, {imagem: true});
    resultado.modelos = candidatos.map((c) => c.idCompleto);
    resultado.candidatosOpencode = candidatos.filter((c) => c.provider === 'opencode').map((c) => c.idCompleto);
    console.log(sanitizarSonda(`grátis+imagem: ${resultado.modelos.join(', ')}`));
    const escolhido = candidatoDaSonda(candidatos, opcoes.modelo);
    if (!escolhido) {
      resultado.veredito = 'recusado';
      resultado.motivo = 'nenhum modelo grátis+imagem do provedor opencode no /api/model';
      return resultado;
    }
    resultado.modelo = escolhido.idCompleto;

    const criada = await pedir('POST', '/api/session', {title: 'sonda credencial xournal-Bp', location: {directory: workspace}}, 60000);
    const idSessao = criada.payload?.data?.id || criada.payload?.id || criada.payload?.data?.sessionID || '';
    resultado.criacaoSessao = {status: criada.status, idForma: idSessao ? String(idSessao).slice(0, 7) : ''};
    if (!idSessao) throw new Error('POST /api/session não devolveu id de sessão');
    resultado.trocaModelo = await definirModelo(pedir, idSessao, escolhido);
    if (resultado.trocaModelo.status < 200 || resultado.trocaModelo.status >= 300) {
      throw new Error(`POST /model recusou o modelo ${escolhido.idCompleto} (status ${resultado.trocaModelo.status})`);
    }

    const imagem = readFileSync(opcoes.imagem);
    const uri = `data:image/png;base64,${imagem.toString('base64')}`;
    console.log(sanitizarSonda(`imagem ${path.basename(opcoes.imagem)} bytes=${imagem.length}`));

    const assistente = [];
    const finais = [];
    const erros = [];
    let fimTurno = null;
    const tipos = {};
    const controlador = new AbortController();
    abortarSse = () => controlador.abort();
    const respSse = await fetch(`${base}/api/event`, {
      headers: {authorization: auth, accept: 'text/event-stream'}, signal: controlador.signal,
    });
    if (!respSse.ok || !respSse.body) throw new Error(`SSE /api/event status=${respSse.status}`);
    (async () => {
      const decodificador = new TextDecoder();
      let buffer = '';
      try {
        for await (const pedaco of /** @type {AsyncIterable<Uint8Array>} */ (/** @type {unknown} */ (respSse.body))) {
          buffer = (buffer + decodificador.decode(pedaco, {stream: true})).replace(/\r\n/g, '\n');
          let indice;
          while ((indice = buffer.indexOf('\n\n')) !== -1) {
            const bloco = buffer.slice(0, indice);
            buffer = buffer.slice(indice + 2);
            const cru = bloco.split('\n').filter((l) => l.startsWith('data:')).map((l) => l.slice(5).trim()).join('\n');
            if (!cru) continue;
            let evento;
            try { evento = JSON.parse(cru); } catch { continue; }
            const tipo = typeof evento?.type === 'string' ? evento.type : '';
            if (!tipo) continue;
            const dados = evento.data && typeof evento.data === 'object' ? evento.data : {};
            const sid = dados.sessionID || dados.sessionId || dados.session?.id || '';
            if (sid && idSessao && sid !== idSessao) continue;
            tipos[tipo] = (tipos[tipo] || 0) + 1;
            if (tipo === 'session.text.delta' && typeof dados.delta === 'string') assistente.push(dados.delta);
            if (tipo === 'session.text.ended' && typeof dados.text === 'string') finais.push(dados.text);
            if (tipo === 'session.step.failed') erros.push(dados.error ?? dados);
            if (tipo === 'session.execution.failed' || tipo === 'session.error') erros.push(dados.error ?? dados);
            if (tipo === 'session.execution.interrupted') fimTurno = 'interrupted';
            if (tipo === 'session.execution.succeeded') fimTurno = 'succeeded';
            if (tipo === 'session.execution.failed') fimTurno = 'failed';
            if (tipo === 'session.idle' && !fimTurno) fimTurno = 'idle';
          }
        }
      } catch { /* abortado no fim */ }
    })();

    const corpoPrompt = {
      id: `msg_${randomUUID().replace(/-/g, '').slice(0, 24)}`,
      text: 'Transcreva exatamente o texto visível na imagem anexada. Responda só o texto.',
      resume: true,
      files: [{type: 'file', mime: 'image/png', uri}],
    };
    const envio = await pedir('POST', `/api/session/${encodeURIComponent(idSessao)}/prompt`, corpoPrompt, 120000);
    resultado.envio = {status: envio.status, aceito: envio.ok};
    console.log(sanitizarSonda(`prompt status=${envio.status}`));
    if (!envio.ok) {
      resultado.veredito = 'recusado';
      resultado.motivo = `POST /prompt recusou (status ${envio.status})`;
      return resultado;
    }

    const limite = Date.now() + opcoes.tempo * 1000;
    while (!fimTurno && Date.now() < limite) await new Promise((r) => setTimeout(r, 1000));
    resultado.eventoFim = fimTurno || 'timeout';
    resultado.tiposEvento = tipos;

    const historico = await pedir('GET', `/api/session/${encodeURIComponent(idSessao)}/message?limit=50&order=desc`, undefined, 60000).catch(() => null);
    const itens = Array.isArray(historico?.payload?.data) ? historico.payload.data : [];
    const textos = [];
    /** @param {unknown} valor @param {number} [profundidade] */
    const colher = (valor, profundidade = 0) => {
      if (profundidade > 6 || valor === null || valor === undefined) return;
      if (typeof valor === 'string') return;
      if (Array.isArray(valor)) { for (const item of valor) colher(item, profundidade + 1); return; }
      if (typeof valor === 'object') {
        const objeto = /** @type {Record<string, any>} */ (valor);
        if (objeto.role === 'assistant' && typeof objeto.text === 'string') textos.push(objeto.text);
        if (objeto.type === 'text' && typeof objeto.text === 'string') textos.push(objeto.text);
        for (const [chave, item] of Object.entries(objeto)) {
          if (chave === 'files' || chave === 'uri' || chave === 'content') continue;
          colher(item, profundidade + 1);
        }
      }
    };
    colher(itens);
    const textoFinal = [...new Set([
      ...finais,
      ...textos,
      ...(finais.length ? [] : [assistente.join('')]),
    ].map((t) => String(t).trim()).filter(Boolean))].join(' | ');
    resultado.textoAssistente = sanitizarSonda(textoFinal).slice(0, 400);
    resultado.tokenNaResposta = textoFinal.includes(opcoes.token);
    resultado.erroProvedor = erros.slice(0, 2).map((erro) => {
      const objeto = erro && typeof erro === 'object' ? /** @type {Record<string, any>} */ (erro) : {mensagem: String(erro)};
      return {
        nome: typeof objeto.name === 'string' ? objeto.name.slice(0, 80) : null,
        codigo: typeof objeto.code === 'string' ? objeto.code.slice(0, 80) : null,
        mensagem: sanitizarSonda(typeof objeto.message === 'string' ? objeto.message
          : (typeof objeto.data?.message === 'string' ? objeto.data.message : '')).slice(0, 240),
      };
    });
    resultado.veredito = classificarSonda(
      {fim: fimTurno, textoAssistente: textoFinal, erros}, opcoes.token);
    resultado.motivo = resultado.veredito === 'aceito'
      ? `modelo ${escolhido.idCompleto} respondeu com o token da imagem`
      : (resultado.erroProvedor[0]?.mensagem || 'turno terminou sem o token da imagem');
    const tamanhoBanco = existsSync(path.join(xdgData, 'opencode/opencode.db'))
      ? statSync(path.join(xdgData, 'opencode/opencode.db')).size : 0;
    resultado.bancoDaCopiaBytes = tamanhoBanco;
    console.log(sanitizarSonda(`veredito=${resultado.veredito} fim=${resultado.eventoFim} `
      + `token=${resultado.tokenNaResposta} bancoDaCopia=${tamanhoBanco}B`));
    return resultado;
  } finally {
    try { abortarSse?.(); } catch { /* já fechou */ }
    const raizes = [copia, ...(iso ? [iso.base, iso.homeIso, iso.tmpDir] : [])];
    try { encerrarOpencodeServeDaBaseSincrono(raizes); } catch { /* limpeza final */ }
    if (filho) {
      try { filho.kill('SIGTERM'); } catch { /* já saiu */ }
      await new Promise((resolve) => {
        const limite = Date.now() + 10000;
        const sondar = setInterval(() => {
          if (filho.exitCode !== null || Date.now() > limite) { clearInterval(sondar); resolve(undefined); }
        }, 200);
      });
      if (filho.exitCode === null) { try { filho.kill('SIGKILL'); } catch { /* já saiu */ } }
    }
    try {
      encerrarOpencodeServeDaBaseSincrono(raizes);
      exigirSemServeSobrevivente(raizes);
      apagarCopia(copia);
      resultado.limpeza = 'ok';
    } catch (erro) {
      resultado.limpeza = sanitizarSonda(erro instanceof Error ? erro.message : String(erro)).slice(0, 300);
    }
  }
}

/**
 * @param {string[]} argv @returns {Promise<number>}
 */
async function principal(argv) {
  let opcoes;
  try { opcoes = analisarArgumentos(argv); }
  catch (erro) { console.error(sanitizarSonda(erro instanceof Error ? erro.message : String(erro))); return 1; }
  const saida = opcoes.saida;
  mkdirSync(saida, {recursive: true});
  /** @type {Record<string, any>} */
  let resultado;
  try {
    resultado = await executarSonda(opcoes);
  } catch (erro) {
    resultado = {
      data: new Date().toISOString(), veredito: 'erro', limpeza: 'ver erro',
      motivo: sanitizarSonda(erro instanceof Error ? erro.message : String(erro)).slice(0, 400),
    };
  }
  writeFileSync(path.join(saida, 'sonda-credencial.json'), `${sanitizarSonda(JSON.stringify(resultado, null, 2))}\n`);
  writeFileSync(path.join(saida, 'sonda-credencial.txt'), sanitizarSonda(
    `veredito=${resultado.veredito}\nmodelo=${resultado.modelo}\nmodelos=${(resultado.modelos || []).join(',')}\n`
    + `candidatosOpencode=${(resultado.candidatosOpencode || []).join(',')}\n`
    + `envio=${JSON.stringify(resultado.envio)}\nfim=${resultado.eventoFim}\n`
    + `token=${resultado.tokenNaResposta}\nmotivo=${resultado.motivo}\nlimpeza=${resultado.limpeza}\n`
    + `texto=${resultado.textoAssistente || ''}\n`));
  const veredito = resultado.veredito;
  process.exitCode = veredito === 'aceito' ? 0 : 3;
  if (veredito === 'erro' || resultado.limpeza !== 'ok') process.exitCode = 1;
  console.log(sanitizarSonda(`veredito=${veredito} motivo=${resultado.motivo} limpeza=${resultado.limpeza}`));
  return process.exitCode;
}

const caminhoDesteArquivo = fileURLToPath(import.meta.url);
if (process.argv[1] && path.resolve(process.argv[1]) === caminhoDesteArquivo) {
  principal(process.argv.slice(2)).then((codigo) => { process.exitCode = codigo; })
    .catch((erro) => {
      console.error(sanitizarSonda(erro instanceof Error ? erro.message : String(erro)));
      process.exitCode = 1;
    });
}
