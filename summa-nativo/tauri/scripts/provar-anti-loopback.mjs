// @ts-check
/* Probe anti-loopback do protocolo mesa-activity (G1/AT1).

   Dois usos:
   1. `node scripts/provar-anti-loopback.mjs` — prova estática/local: a
      política de rewrite nunca produz 127.0.0.1 nem localhost:<porta>, os
      hosts fora da gramática não são transformados e o listener efêmero de
      127.0.0.1 funciona. Este modo entra no npm test.
   2. `node scripts/provar-anti-loopback.mjs --binario <app> [--timeout-ms N]`
      — probe real na webview empacotada: sobe um listener em 127.0.0.1:0,
      lança o app isolado com `SUMMA_NATIVO_LADO_PROVA=antiloopback-<porta>`,
      a própria casca navega/faz fetch dos hosts válidos e hostis, e o script
      exige a linha `desk.antiLoopback fim` + ZERO conexões no listener.

   Acionamento no CI (depois do build do app, já existente no workflow):
   - Linux: `xvfb-run -a node scripts/provar-anti-loopback.mjs --binario
     src-tauri/target/release/summa-nativo-tauri` (sessão X suficiente para
     WebKitGTK; o workflow já instala as dependências).
   - Windows: `node scripts/provar-anti-loopback.mjs --binario
     src-tauri/target/release/summa-nativo-tauri.exe`.
   - macOS: `node scripts/provar-anti-loopback.mjs --binario
     src-tauri/target/release/bundle/macos/Summa.app/Contents/MacOS/summa-nativo-tauri`.
   O mesmo binário/modo roda nos três sistemas; não há substituto por Safari,
   Chromium ou outro navegador, porque a interceptação é do WebView do app. */
import assert from 'node:assert/strict';
import {existsSync, mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

import {alvosProvaAntiLoopback} from '../casca-real/antiloopback-prova.mjs';
import {
  hostAtividadeComSufixoWindows,
  urlMesaActivity,
  urlMesaCarregavel,
} from '../casca-real/protocolo-custom.mjs';
import {ErroNomeadoCaptura} from './captura-cdp.mjs';
import {
  ambienteIsolado,
  conferirSementeSintetica,
  criarBaseIsolada,
  lancarAppIsolado,
} from './isolamento-captura.mjs';

export {alvosProvaAntiLoopback as alvosAntiLoopback} from '../casca-real/antiloopback-prova.mjs';

const USO = 'uso: provar-anti-loopback.mjs [--estatico] | --binario <app> [--timeout-ms N]';
const MARCADOR_SINTETICO = 'Curso Sintético AntiLoopback';
const ID_PROBE = 'act-abc12345';
const HOST_PROBE = `${ID_PROBE}--v1`;

/** @typedef {{server: http.Server, porta: number, ipv6: boolean, conexoes: () => number, zerar: () => void, fechar: () => Promise<void>}} ListenerLoopback */
/** @typedef {{estatico: boolean, binario: string|null, timeoutMs: number}} ArgumentosProbe */

/** @param {string[]} argv @returns {ArgumentosProbe} */
export function analisarArgumentosProbe(argv) {
  /** @type {ArgumentosProbe} */
  const argumentos = {estatico: false, binario: null, timeoutMs: 45000};
  for (let i = 0; i < argv.length; i++) {
    const flag = argv[i];
    if (flag === '--estatico') {
      argumentos.estatico = true;
      continue;
    }
    const valor = argv[++i];
    if (valor === undefined || valor.startsWith('--')) {
      throw new ErroNomeadoCaptura('ERRO_USO', `${flag} sem valor; ${USO}`);
    }
    if (flag === '--binario') argumentos.binario = valor;
    else if (flag === '--timeout-ms') {
      const numero = Number(valor);
      if (!Number.isInteger(numero) || numero <= 0) {
        throw new ErroNomeadoCaptura('ERRO_USO', `${flag}=${valor}; esperado inteiro positivo`);
      }
      argumentos.timeoutMs = numero;
    } else {
      throw new ErroNomeadoCaptura('ERRO_USO', `flag desconhecida ${flag}; ${USO}`);
    }
  }
  if (argumentos.estatico && argumentos.binario) {
    throw new ErroNomeadoCaptura('ERRO_USO', `--estatico com --binario; ${USO}`);
  }
  if (!argumentos.estatico && !argumentos.binario) argumentos.estatico = true;
  return argumentos;
}

/** @param {() => void} contar @returns {http.Server} */
function criarServidorLoopback(contar) {
  const server = http.createServer((pedido, resposta) => {
    resposta.writeHead(200, {'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store'});
    resposta.end(JSON.stringify({probe: 'anti-loopback', caminho: pedido.url ?? ''}));
  });
  server.on('connection', contar);
  return server;
}

/** @param {http.Server} server @param {number} porta @param {string} host @returns {Promise<boolean>} */
function ouvirServidor(server, porta, host) {
  return new Promise((resolve) => {
    const erro = () => resolve(false);
    server.once('error', erro);
    server.listen(porta, host, () => {
      server.off('error', erro);
      resolve(true);
    });
  });
}

/** @param {http.Server} server @returns {Promise<void>} */
function fecharServidorHttp(server) {
  return new Promise((resolve) => {
    server.close(() => resolve());
    server.closeAllConnections();
  });
}

/**
 * Listener HTTP real em 127.0.0.1:0. Conta conexões TCP aceitas, não só
 * requests bem-formadas: qualquer vazamento de navegação conta antes do HTTP.
 * Um segundo socket tenta ouvir ::1 na mesma porta porque `.localhost` pode
 * resolver primeiro para IPv6; sem IPv6 no sistema, a prova IPv4 continua.
 * @returns {Promise<ListenerLoopback>}
 */
export async function subirListenerLoopback() {
  let total = 0;
  const contar = () => { total += 1; };
  const server = criarServidorLoopback(contar);
  if (!await ouvirServidor(server, 0, '127.0.0.1')) {
    throw new Error('listener anti-loopback não abriu 127.0.0.1:0; esperado endereço TCP efêmero');
  }
  const endereco = server.address();
  if (!endereco || typeof endereco === 'string') {
    throw new Error('listener anti-loopback sem porta; esperado endereço TCP efêmero');
  }
  const server6 = criarServidorLoopback(contar);
  const ipv6 = await ouvirServidor(server6, endereco.port, '::1');
  const servidores = ipv6 ? [server, server6] : [server];
  return {
    server,
    porta: endereco.port,
    ipv6,
    conexoes: () => total,
    zerar: () => { total = 0; },
    fechar: async () => { await Promise.all(servidores.map(fecharServidorHttp)); },
  };
}

/** Prova que o contador do listener está vivo e zera a sonda de sanidade. @param {ListenerLoopback} listener */
export async function sanearListenerLoopback(listener) {
  const resposta = await fetch(`http://127.0.0.1:${listener.porta}/saude`, {cache: 'no-store'});
  assert.equal(resposta.status, 200, 'sonda HTTP do listener anti-loopback');
  assert.equal(listener.conexoes() >= 1, true, 'listener não contou a própria sonda de sanidade');
  listener.zerar();
}

/** Validação estática da política de rewrite e da CSP publicada no shell. @returns {{reescritaWindows: string, frameSrc: string}} */
export function validarEstaticoAntiLoopback() {
  const reescritaWindows = urlMesaActivity(ID_PROBE, 1, '/index.html', {windows: true});
  assert.equal(reescritaWindows, `http://mesa-activity.${HOST_PROBE}.mesa-activity.localhost/index.html`);
  for (const gerada of [
    reescritaWindows,
    urlMesaCarregavel(`mesa-activity://${HOST_PROBE}/index.html`, {windows: true}),
  ]) {
    const urlGerada = new URL(gerada);
    assert.notEqual(urlGerada.hostname, 'localhost', gerada);
    assert.notEqual(urlGerada.hostname, '127.0.0.1', gerada);
    assert.equal(urlGerada.port, '', gerada);
  }
  for (const host of [
    'evil.mesa-activity.localhost',
    'mesa-activity.evil.mesa-activity.localhost',
    `${HOST_PROBE}.extra.mesa-activity.localhost`,
    `user@${HOST_PROBE}`,
    `${HOST_PROBE}:8080`,
    '127.0.0.1',
    'localhost',
    'act-abc12345--v1000001',
  ]) {
    assert.equal(hostAtividadeComSufixoWindows(host), null, host);
    const canonica = `mesa-activity://${host}/index.html`;
    assert.equal(urlMesaCarregavel(canonica, {windows: true}), canonica, 'host inválido não vira workaround');
  }
  const raiz = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
  const shell = readFileSync(path.join(raiz, 'casca.html'), 'utf8');
  const frameSrc = 'frame-src mesa-ggb: mesa-activity: http://mesa-ggb.app/ggb.html http://*.mesa-activity.localhost/index.html';
  assert.equal(shell.includes(frameSrc), true, 'frame-src final presente no casca.html');
  assert.equal(shell.includes('http://*/index.html'), false, 'curinga amplo removido');
  return {reescritaWindows, frameSrc};
}

/** Isolamento mínimo: o probe nunca roda sobre dados reais do usuário. @param {ReturnType<typeof criarBaseIsolada>} iso */
function prepararIsolamentoProbe(iso) {
  const pastaCurso = path.join(iso.runtimeDir, 'curso-antiloopback');
  mkdirSync(pastaCurso, {recursive: true});
  writeFileSync(path.join(iso.runtimeDir, 'config.json'), `${JSON.stringify({
    vaultPath: '', runtimePath: iso.runtimeDir, piPath: '', claudePath: '', xournalPath: '',
    opencodePath: '', courses: [{id: 'curso-antiloopback', name: MARCADOR_SINTETICO, path: pastaCurso, color: '#graphite'}],
    hiddenCourses: [],
  })}\n`);
  writeFileSync(path.join(iso.runtimeDir, 'estado.json'), `${JSON.stringify({
    theme: 'light', chatWidth: 390, pdfSplit: 0.5, releaseNotesSeen: '1.5.3',
  })}\n`);
  const pastaDocs = path.join(iso.runtimeDir, 'activity-docs');
  mkdirSync(pastaDocs, {recursive: true});
  writeFileSync(path.join(pastaDocs, `${ID_PROBE}-v1.html`),
    '<!doctype html><html><head><title>probe</title></head><body>probe anti-loopback</body>'
      + '<script>parent.postMessage({mesaAntiLoopback:"carregou"},"*")</script></html>');
  conferirSementeSintetica(iso.runtimeDir, MARCADOR_SINTETICO);
}

/** @param {import('node:child_process').ChildProcess} filho @returns {Promise<void>} */
async function encerrarFilho(filho) {
  try { filho.kill('SIGTERM'); } catch { /* já saiu */ }
  await new Promise((resolve) => setTimeout(resolve, 500));
  if (filho.exitCode === null && filho.signalCode === null) {
    try { filho.kill('SIGKILL'); } catch { /* já saiu */ }
  }
}

/**
 * Confere os resultados publicados pela sonda. O listener conta vazamentos em
 * portas explícitas; além disso o iframe válido precisa carregar — sem a
 * interceptação do WebView, o host `.localhost` sem porta cairia em 127.0.0.1:80
 * (fora do listener efêmero) e a navegação falharia. No Windows também exigimos
 * a forma já reescrita; em macOS/Linux o alvo decisivo é o esquema canônico.
 * @param {string} saida @param {{nome: string, url: string}[]} alvos @param {NodeJS.Platform} [plataforma]
 */
export function exigirResultadosSondaAntiLoopback(saida, alvos, plataforma = process.platform) {
  for (const alvo of alvos) {
    assert.ok(saida.includes(`${alvo.nome} iframe=`), `resultado ausente para ${alvo.nome}`);
  }
  assert.ok(
    saida.includes('valido-canonico iframe=load msg=1'),
    `o iframe canônico válido não carregou; sem esse load não há prova de interceptação. Saída: ${saida}`,
  );
  if (plataforma === 'win32') {
    assert.ok(
      saida.includes('valido-windows-publicado iframe=load msg=1'),
      'a forma http://mesa-activity.<id>--v<n>.mesa-activity.localhost não carregou no Windows',
    );
  }
}

/** @param {ArgumentosProbe} argumentos @returns {Promise<{conexoes: number, ipv6: boolean, saidaFinal: string, alvos: string[]}>} */
async function probeAppEmpacotado(argumentos) {
  const binario = path.resolve(String(argumentos.binario));
  if (!existsSync(binario)) {
    throw new ErroNomeadoCaptura('ERRO_BINARIO_AUSENTE', `${binario}; esperado binário do porte já compilado`);
  }
  const listener = await subirListenerLoopback();
  await sanearListenerLoopback(listener);
  const iso = criarBaseIsolada('anti-loopback');
  prepararIsolamentoProbe(iso);
  const filho = lancarAppIsolado(iso, binario, [], {
    env: ambienteIsolado(iso, {
      SUMMA_NATIVO_CASCA: '1',
      SUMMA_NATIVO_CASCA_DIR: iso.runtimeDir,
      SUMMA_NATIVO_DEBUG: '1',
      SUMMA_NATIVO_LADO_PROVA: `antiloopback-${listener.porta}`,
    }),
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  let saida = '';
  filho.stdout.on('data', (pedaco) => { saida += String(pedaco); });
  filho.stderr.on('data', (pedaco) => { saida += String(pedaco); });
  try {
    const alvos = alvosProvaAntiLoopback(listener.porta);
    const limite = Date.now() + argumentos.timeoutMs;
    for (;;) {
      if (saida.includes('desk.antiLoopback') && saida.includes('fim porta=')) break;
      if (filho.exitCode !== null || filho.signalCode !== null) {
        throw new ErroNomeadoCaptura('ERRO_APP_MORREU',
          `app saiu antes do fim da sonda (código ${filho.exitCode}, sinal ${filho.signalCode}); saída: ${saida.slice(-1000)}`);
      }
      if (Date.now() > limite) {
        throw new ErroNomeadoCaptura('ERRO_PROBE_SEM_FIM',
          `sonda anti-loopback sem linha de fim em ${argumentos.timeoutMs} ms; saída: ${saida.slice(-1000)}`);
      }
      await new Promise((resolve) => setTimeout(resolve, 250));
    }
    await new Promise((resolve) => setTimeout(resolve, 1200));
    exigirResultadosSondaAntiLoopback(saida, alvos);
    return {
      conexoes: listener.conexoes(),
      ipv6: listener.ipv6,
      saidaFinal: saida.split('\n').filter((linha) => linha.includes('desk.antiLoopback')).join('\n'),
      alvos: alvos.map((alvo) => alvo.nome),
    };
  } finally {
    await encerrarFilho(filho);
    await listener.fechar().catch(() => {});
  }
}

/** @param {string[]} argv @returns {Promise<number>} */
async function principal(argv) {
  const argumentos = analisarArgumentosProbe(argv);
  const estatico = validarEstaticoAntiLoopback();
  if (argumentos.estatico) {
    const listener = await subirListenerLoopback();
    try {
      await sanearListenerLoopback(listener);
      assert.equal(listener.conexoes(), 0, 'modo estático não deve navegar para o listener');
      console.log(JSON.stringify({ok: true, modo: 'estatico', conexoes: 0, ipv6: listener.ipv6, ...estatico}));
      return 0;
    } finally {
      await listener.fechar().catch(() => {});
    }
  }
  const resultado = await probeAppEmpacotado(argumentos);
  if (resultado.conexoes !== 0) {
    console.error(JSON.stringify({ok: false, modo: 'app-empacotado', ...resultado}));
    return 1;
  }
  console.log(JSON.stringify({ok: true, modo: 'app-empacotado', ...resultado}));
  return 0;
}

const caminhoDesteArquivo = fileURLToPath(import.meta.url);
if (process.argv[1] && path.resolve(process.argv[1]) === caminhoDesteArquivo) {
  try {
    process.exitCode = await principal(process.argv.slice(2));
  } catch (erro) {
    if (erro instanceof ErroNomeadoCaptura) console.error(erro.message);
    else console.error(`ERRO_INESPERADO: ${erro instanceof Error ? erro.stack || erro.message : String(erro)}`);
    process.exitCode = 1;
  }
}
