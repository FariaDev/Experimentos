// @ts-check
/* Harness anti-loopback (G1/AT1): a parte executável aqui prova o listener
   TCP/HTTP real em 127.0.0.1:0 e a política estática. A parte WebView2/
   WebKitGTK/WKWebView roda o mesmo script contra o binário empacotado no
   CI — os comandos estão no cabeçalho de scripts/provar-anti-loopback.mjs. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {execFile} from 'node:child_process';
import {readFileSync} from 'node:fs';
import net from 'node:net';
import {dirname, join} from 'node:path';
import {promisify} from 'node:util';
import {fileURLToPath} from 'node:url';

import {
  alvosAntiLoopback,
  analisarArgumentosProbe,
  exigirResultadosSondaAntiLoopback,
  sanearListenerLoopback,
  subirListenerLoopback,
  validarEstaticoAntiLoopback,
} from '../scripts/provar-anti-loopback.mjs';
import {
  executarProvaAntiLoopback,
  portaAntiLoopbackModo,
} from '../casca-real/antiloopback-prova.mjs';

const executar = promisify(execFile);
const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..');

test('anti-loopback estático: rewrite não vira loopback e CSP ficou estreita', () => {
  const prova = validarEstaticoAntiLoopback();
  assert.equal(prova.reescritaWindows, 'http://mesa-activity.act-abc12345--v1.mesa-activity.localhost/index.html');
  assert.equal(prova.frameSrc, 'frame-src mesa-ggb: mesa-activity: http://mesa-ggb.app/ggb.html http://*.mesa-activity.localhost/index.html');
});

test('anti-loopback listener: conta conexão real em 127.0.0.1 e zera para o probe', async () => {
  const listener = await subirListenerLoopback();
  try {
    assert.equal(listener.conexoes(), 0);
    await sanearListenerLoopback(listener);
    assert.equal(listener.conexoes(), 0, 'sonda de sanidade zerada antes do probe');
    const soquete = await new Promise((resolve, reject) => {
      const conexao = net.connect({host: '127.0.0.1', port: listener.porta});
      conexao.once('connect', () => resolve(conexao));
      conexao.once('error', reject);
    });
    soquete.write('x');
    await new Promise((resolve) => setTimeout(resolve, 20));
    soquete.destroy();
    assert.equal(listener.conexoes(), 1, 'conexão TCP crua é contada mesmo sem HTTP');
    if (listener.ipv6) {
      const soquete6 = await new Promise((resolve, reject) => {
        const conexao = net.connect({host: '::1', port: listener.porta});
        conexao.once('connect', () => resolve(conexao));
        conexao.once('error', reject);
      });
      await new Promise((resolve) => setTimeout(resolve, 20));
      soquete6.destroy();
      assert.equal(listener.conexoes(), 2, '::1 na mesma porta também é contado quando o sistema tem IPv6');
    }
  } finally {
    await listener.fechar();
  }
});

test('anti-loopback alvos: cobre válido, evil e subdomínio com/sem porta efêmera', () => {
  const nomes = alvosAntiLoopback(49152).map((alvo) => `${alvo.nome} ${alvo.url}`);
  const texto = nomes.join('\n');
  for (const pedaco of [
    'mesa-activity://act-abc12345--v1/index.html',
    'http://mesa-activity.act-abc12345--v1.mesa-activity.localhost/index.html',
    'http://evil.mesa-activity.localhost/index.html',
    'http://evil.mesa-activity.localhost:49152/index.html',
    'http://evil.mesa-activity.localhost:49152/',
    'http://mesa-activity.evil.mesa-activity.localhost/index.html',
    'http://mesa-activity.evil.mesa-activity.localhost:49152/index.html',
  ]) {
    assert.ok(texto.includes(pedaco), pedaco);
  }
});

test('anti-loopback CLI: modo estático sai 0 e modo real exige --binario', async () => {
  const {stdout} = await executar(process.execPath, [join(RAIZ, 'scripts/provar-anti-loopback.mjs'), '--estatico']);
  const saida = JSON.parse(stdout);
  assert.equal(saida.ok, true);
  assert.equal(saida.conexoes, 0);
  assert.deepEqual(analisarArgumentosProbe([]).estatico, true);
  assert.throws(() => analisarArgumentosProbe(['--binario']), /sem valor/);
});

test('anti-loopback CI: script documenta o mesmo acionamento do app empacotado nos três sistemas', () => {
  const fonte = readFileSync(join(RAIZ, 'scripts/provar-anti-loopback.mjs'), 'utf8');
  for (const pedaco of [
    'Linux: `xvfb-run -a node scripts/provar-anti-loopback.mjs',
    'Windows: `node scripts/provar-anti-loopback.mjs',
    'macOS: `node scripts/provar-anti-loopback.mjs',
    'SUMMA_NATIVO_LADO_PROVA=antiloopback-<porta>',
    'desk.antiLoopback fim',
    'conexoes !== 0',
  ]) {
    assert.ok(fonte.includes(pedaco), pedaco);
  }
});


test('anti-loopback modo dinâmico: porta 1..65535 canônica, o resto não roda', () => {
  assert.equal(portaAntiLoopbackModo('antiloopback-1'), 1);
  assert.equal(portaAntiLoopbackModo('antiloopback-65535'), 65535);
  for (const modo of ['', 'antiloopback-', 'antiloopback-0', 'antiloopback-0001', 'antiloopback-65536', 'antiloopback-12x']) {
    assert.equal(portaAntiLoopbackModo(modo), null, modo);
  }
});

function documentoFakeLoopback() {
  const ouvintesJanela = {};
  const janelaFake = {
    addEventListener(nome, ouvinte) { ouvintesJanela[nome] = ouvinte; },
    despacharMensagem(evento) { ouvintesJanela.message?.(evento); },
  };
  class QuadroFake {
    constructor() {
      this.ouvintes = {};
      this.atributos = {};
      this.style = {};
      this.contentWindow = {};
      this.removido = false;
      this.endereco = '';
    }
    setAttribute(nome, valor) { this.atributos[nome] = String(valor); }
    addEventListener(nome, ouvinte) { this.ouvintes[nome] = ouvinte; }
    remove() { this.removido = true; }
    get src() { return this.endereco; }
    set src(valor) {
      this.endereco = String(valor);
      const url = new URL(this.endereco);
      const hostValido = url.hostname === 'act-abc12345--v1' || url.hostname === 'mesa-activity.act-abc12345--v1.mesa-activity.localhost';
      const semPortaExplicita = url.port === '';
      queueMicrotask(() => {
        if (hostValido && semPortaExplicita) {
          janelaFake.despacharMensagem({data: {mesaAntiLoopback: 'carregou'}, source: this.contentWindow});
          this.ouvintes.load?.();
        } else {
          this.ouvintes.error?.();
        }
      });
    }
  }
  const filhos = [];
  return {
    filhos,
    defaultView: janelaFake,
    createElement: () => new QuadroFake(),
    body: {appendChild: (filho) => filhos.push(filho)},
  };
}

test('anti-loopback sonda da casca: navega e faz fetch de todos os alvos, com início e fim observáveis', async () => {
  const documento = documentoFakeLoopback();
  const registros = [];
  const buscas = [];
  const rodou = await executarProvaAntiLoopback({
    modo: 'antiloopback-49152',
    documento,
    buscar: async (url) => {
      buscas.push(url);
      return {type: 'basic'};
    },
    registrar: (nome, detalhe) => registros.push(`${nome} ${detalhe}`),
  });
  assert.equal(rodou, true);
  assert.equal(documento.filhos.length, 9, 'um iframe por alvo');
  assert.equal(buscas.length, 9, 'um fetch por alvo');
  assert.ok(registros[0].includes('antiLoopback inicio porta=49152 alvos=9'));
  assert.ok(registros.some((linha) => linha.includes('valido-canonico iframe=load msg=1')), 'documento válido publica o marcador observável');
  assert.ok(registros.some((linha) => linha.includes('valido-windows-publicado iframe=load msg=1')), 'forma publicada do Windows também publica o marcador');
  assert.ok(registros.some((linha) => linha.includes('evil-com-porta iframe=error msg=0')), 'host evil nem carrega no documento fake');
  assert.ok(registros.at(-1).includes('antiLoopback fim porta=49152 alvos=9'));
  assert.ok(buscas.includes('http://evil.mesa-activity.localhost:49152/index.html'));
  assert.ok(buscas.includes('http://mesa-activity.evil.mesa-activity.localhost:49152/index.html'));
  const semModo = await executarProvaAntiLoopback({
    modo: '', documento, buscar: async () => ({type: 'basic'}), registrar: () => assert.fail('não registra sem modo'),
  });
  assert.equal(semModo, false);
});


test('anti-loopback costura: Rust valida porta no modo e o shim embutido tem o ramo da sonda', () => {
  const janela = readFileSync(join(RAIZ, 'src-tauri/src/janela.rs'), 'utf8');
  const lib = readFileSync(join(RAIZ, 'src-tauri/src/lib.rs'), 'utf8');
  const shim = readFileSync(join(RAIZ, 'casca-real/shim-boot.mjs'), 'utf8');
  const shell = readFileSync(join(RAIZ, 'casca.html'), 'utf8');
  const workflow = readFileSync(join(RAIZ, '..', '..', '.github/workflows/summa-nativo-tauri-builds.yml'), 'utf8');
  assert.ok(janela.includes('strip_prefix("antiloopback-")'), 'lado_prova_de reconhece o modo dinâmico');
  assert.ok(janela.includes('parse::<u16>()'), 'porta limitada a u16');
  assert.ok(lib.includes('"antiloopback-0001"') && lib.includes('"antiloopback-65536"'), 'teste Rust cobre porta não canônica/fora do intervalo');
  assert.ok(shim.includes("modo.startsWith('antiloopback-')"), 'dispatcher do shim chama a sonda');
  assert.ok(shim.includes("import {executarProvaAntiLoopback} from './antiloopback-prova.mjs';"), 'import explícito da sonda');
  assert.ok(shell.includes('executarProvaAntiLoopback') && shell.includes('PADRAO_MODO_LOOPBACK'), 'sonda embutida no casca.html regenerado');
  assert.ok(workflow.includes('Probe anti-loopback mesa-activity (WebView real)'), 'passo permanente no build dos três SOs');
  assert.ok(workflow.includes('node scripts/provar-anti-loopback.mjs --binario "$BIN" --timeout-ms 60000'), 'workflow executa a sonda contra o binário construído');
});


test('anti-loopback veredito: exige load do válido e, no Windows, da forma reescrita', () => {
  const alvos = alvosAntiLoopback(49152);
  const linhas = alvos.map((alvo) => `${alvo.nome} iframe=timeout-1200ms msg=0 fetch=erro:TypeError`).join('\n');
  assert.throws(
    () => exigirResultadosSondaAntiLoopback(linhas, alvos, 'linux'),
    /iframe canônico válido não carregou/,
  );
  const comCanonico = linhas.replace('valido-canonico iframe=timeout-1200ms msg=0', 'valido-canonico iframe=load msg=1');
  exigirResultadosSondaAntiLoopback(comCanonico, alvos, 'linux');
  assert.throws(
    () => exigirResultadosSondaAntiLoopback(comCanonico, alvos, 'win32'),
    /não carregou no Windows/,
  );
  const comWindows = comCanonico.replace('valido-windows-publicado iframe=timeout-1200ms msg=0', 'valido-windows-publicado iframe=load msg=1');
  exigirResultadosSondaAntiLoopback(comWindows, alvos, 'win32');
});
