// @ts-check
/* Bloco pre/código/KaTeX da mesa do tutor (fatia tutor-pre-mono, rodada 2):
   - gate de motor: em win32 (WebView2/Chromium) nenhum <style> dos overrides
     é inserido; em darwin/linux (WebKit) entram a face 600 do IBM Plex Mono
     e os overrides de pre/kw;
   - overrides medidos: pre com Plex Mono e line-height 23,75px; token kw com
     -webkit-text-stroke de 0,5px (mesmo avanço e traço da fiel); paddings
     fracionários do KaTeX removidos (resíduo máximo 0,2734px, cascata
     0,4453px ≤ 1px);
   - medição autônoma extraível e fiada nos dois harnesses; CSS vendorizado
     da fiel intocado. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

import * as apoioShim from '../casca-real/apoio-shim.mjs';
import {resolverPlataforma} from '../casca-real/config-shim.mjs';
import * as estrutural from '../scripts/estrutural.mjs';

const {absolutizarUrlsFonte} = apoioShim;
const {extrairFonteMedicaoPreMono} = estrutural;

const importacaoPreMono = await import('../casca-real/pre-mono-shim.mjs')
  .then((modulo) => ({modulo, erro: null}))
  .catch((erro) => ({modulo: null, erro}));

/** @returns {any} o módulo real de pre-mono-shim.mjs, ou falha nomeada no vermelho */
function exigirModuloPreMono() {
  assert.ok(importacaoPreMono.modulo, `módulo casca-real/pre-mono-shim.mjs ausente ou inválido: ${importacaoPreMono.erro?.message}`);
  return importacaoPreMono.modulo;
}

class RegraFonteFalsa {
  /** @param {string} familia @param {string} peso @param {string} src */
  constructor(familia, peso, src) {
    this.style = {
      getPropertyValue: (/** @type {string} */ propriedade) => ({
        'font-family': familia,
        'font-weight': peso,
        'src': src,
      }[propriedade] || ''),
    };
  }
}

/** Documento mínimo que registra os <style> inseridos no head. */
function criarDocumentoFalso() {
  /** @type {any[]} */
  const estilos = [];
  const regras = [new RegraFonteFalsa('"IBM Plex Mono"', '500', 'url(fonts/IBMPlexMono-Medium.woff2) format("woff2")')];
  const doc = {
    head: {
      appendChild: (/** @type {any} */ el) => { estilos.push(el); },
    },
    styleSheets: [{href: 'tauri://localhost/assets/casca.css', cssRules: regras}],
    createElement: (/** @type {string} */ tag) => {
      if (tag !== 'style') throw new Error(`tag=${JSON.stringify(tag)}; esperado 'style'`);
      return {tagName: 'STYLE', id: '', textContent: ''};
    },
    getElementById: (/** @type {string} */ id) => estilos.find((el) => el.id === id) || null,
  };
  return {doc, estilos};
}

const shim = readFileSync(new URL('../casca-real/shim-boot.mjs', import.meta.url), 'utf8');
const casca = readFileSync(new URL('../casca.html', import.meta.url), 'utf8');
const cssChat = readFileSync(new URL('../casca-real/src/tutor/tutor-chat.css', import.meta.url), 'utf8');
const fontsCss = readFileSync(new URL('../casca-real/src/fonts.css', import.meta.url), 'utf8');
const capturaFiel = readFileSync(new URL('../scripts/capturar-153-tutormesa.mjs', import.meta.url), 'utf8');
const capturaPorte = readFileSync(new URL('../scripts/provar-tauri-tutormesa.mjs', import.meta.url), 'utf8');

const REGRA_PRE = '.message pre,.message .codeblock pre{font-family:var(--font-mono);line-height:23.75px}';
const REGRA_KW = '.message [data-hl="kw"]{-webkit-text-stroke:0.5px currentColor}';
const REGRAS_PRE_MONO = [REGRA_PRE, REGRA_KW];

test('gate de motor: win32 não insere nenhum <style>; darwin e linux inserem face 600 e overrides', () => {
  const modulo = exigirModuloPreMono();
  const original = globalThis.CSSFontFaceRule;
  globalThis.CSSFontFaceRule = /** @type {any} */ (RegraFonteFalsa);
  try {
    assert.equal(modulo.plataformaUsaCorrecoesWebKit('win32'), false, 'win32 fica fora (WebView2/Chromium)');
    assert.equal(modulo.plataformaUsaCorrecoesWebKit('darwin'), true, 'darwin (WKWebView) recebe overrides');
    assert.equal(modulo.plataformaUsaCorrecoesWebKit('linux'), true, 'linux (WebKitGTK) recebe overrides');
    assert.equal(modulo.plataformaUsaCorrecoesWebKit(resolverPlataforma('windows', 'MacIntel')), false, 'Rust→windows resolve win32 e fica fora');
    assert.equal(modulo.plataformaUsaCorrecoesWebKit(resolverPlataforma(undefined, 'Linux x86_64')), true, 'fallback Linux recebe overrides');

    const win = criarDocumentoFalso();
    const eventosWin = [];
    const aplicouWin = modulo.aplicarCorrecoesPreMonoWebKit(win.doc, 'win32', (/** @type {string} */ m, /** @type {unknown} */ d) => eventosWin.push([m, d]));
    assert.equal(aplicouWin, false, 'win32 não aplica');
    assert.equal(win.estilos.length, 0, 'win32: nenhum dos dois <style> inserido');
    assert.equal(win.doc.getElementById('shim-fonte-mono-600'), null, 'win32: sem style da face 600');
    assert.equal(win.doc.getElementById('shim-pre-mono'), null, 'win32: sem style de pre/kw');
    assert.deepEqual(eventosWin, [], 'win32: não registra aplicação');

    for (const plataforma of ['darwin', 'linux']) {
      const alvo = criarDocumentoFalso();
      const eventos = [];
      const aplicou = modulo.aplicarCorrecoesPreMonoWebKit(alvo.doc, plataforma, (/** @type {string} */ m, /** @type {unknown} */ d) => eventos.push([m, d]));
      assert.equal(aplicou, true, `${plataforma}: aplica`);
      assert.equal(alvo.estilos.length, 2, `${plataforma}: dois <style> inseridos`);
      const fonte = alvo.doc.getElementById('shim-fonte-mono-600');
      const pre = alvo.doc.getElementById('shim-pre-mono');
      assert.ok(fonte, `${plataforma}: style da face 600 presente`);
      assert.ok(pre, `${plataforma}: style de pre/kw presente`);
      assert.equal(
        fonte.textContent,
        '@font-face{font-family:"IBM Plex Mono";src:url("tauri://localhost/assets/fonts/IBMPlexMono-Medium.woff2") format("woff2");font-weight:600;font-style:normal;font-display:swap}',
        `${plataforma}: face 600 usa a Medium resolvida contra a folha`,
      );
      assert.ok(eventos.some(([m]) => m === 'fonteMono600'), `${plataforma}: registra fonteMono600`);
      assert.ok(eventos.some(([m]) => m === 'preMono'), `${plataforma}: registra preMono`);
      modulo.aplicarCorrecoesPreMonoWebKit(alvo.doc, plataforma);
      assert.equal(alvo.estilos.length, 2, `${plataforma}: idempotente (não duplica style)`);
    }
    assert.throws(() => modulo.plataformaUsaCorrecoesWebKit(''), /plataforma=.*esperado 'darwin', 'linux' ou 'win32'/, 'plataforma vazia recusa nomeado');
  } finally {
    if (original === undefined) delete globalThis.CSSFontFaceRule;
    else globalThis.CSSFontFaceRule = original;
  }
});

test('overrides WebKit: pre Plex Mono/23.75px e kw com text-stroke 0.5px, sem paddings fracionários do KaTeX', () => {
  const modulo = exigirModuloPreMono();
  const original = globalThis.CSSFontFaceRule;
  globalThis.CSSFontFaceRule = /** @type {any} */ (RegraFonteFalsa);
  try {
    const alvo = criarDocumentoFalso();
    modulo.aplicarCorrecoesPreMonoWebKit(alvo.doc, 'darwin');
    const pre = alvo.doc.getElementById('shim-pre-mono');
    assert.ok(pre, 'style de pre/kw presente');
    assert.equal(pre.textContent, `${REGRA_PRE}${REGRA_KW}`, 'regras emitidas com os valores medidos');
    assert.ok(!pre.textContent.includes('0.296875px'), 'sem padding fracionário de 0,296875px no KaTeX');
    assert.ok(!pre.textContent.includes('0.1015625px'), 'sem padding fracionário de 0,1015625px no KaTeX display');
    assert.ok(!pre.textContent.includes('padding-bottom'), 'nenhum override de padding do KaTeX');
    assert.ok(!pre.textContent.includes('letter-spacing'), 'sem letter-spacing mágico no token');
  } finally {
    if (original === undefined) delete globalThis.CSSFontFaceRule;
    else globalThis.CSSFontFaceRule = original;
  }
});

test('absolutizarUrlsFonte resolve url relativa contra a folha e preserva data/absolutas', () => {
  const href = 'tauri://localhost/assets/casca-abc.css';
  assert.equal(
    absolutizarUrlsFonte('url(./IBMPlexMono-Medium-CiYsa3y2.woff2)format("woff2")', href),
    'url("tauri://localhost/assets/IBMPlexMono-Medium-CiYsa3y2.woff2")format("woff2")',
    'url relativa vira absoluta contra a URL da folha de estilo',
  );
  assert.equal(
    absolutizarUrlsFonte('url("fonts/IBMPlexMono-Medium.woff2") format("woff2"), url(fonts/IBMPlexMono-Medium.woff) format("woff")', 'http://127.0.0.1:1420/casca-real/src/fonts.css'),
    'url("http://127.0.0.1:1420/casca-real/src/fonts/IBMPlexMono-Medium.woff2") format("woff2"), url("http://127.0.0.1:1420/casca-real/src/fonts/IBMPlexMono-Medium.woff") format("woff")',
    'múltiplos sources relativos são todos resolvidos',
  );
  const data = 'url(data:font/woff2;base64,d09GMgABAAAA) format("woff2")';
  assert.equal(absolutizarUrlsFonte(data, href), data, 'data URL fica intacta');
  const absoluta = 'url("https://exemplo.test/fonte.woff2") format("woff2")';
  assert.equal(absolutizarUrlsFonte(absoluta, href), absoluta, 'URL absoluta fica intacta');
  assert.equal(absolutizarUrlsFonte(data, ''), data, 'sem href mantém a declaração como veio');
  assert.throws(() => absolutizarUrlsFonte('  ', href), /src=.*esperado o descritor src de @font-face não vazio/, 'src vazio recusa nomeado');
});

test('shim chama o módulo com plataformaAtual() no boot e casca.html gerado contém os overrides sem paddings mágicos', () => {
  assert.ok(shim.includes('aplicarCorrecoesPreMonoWebKit(typeof document === \'undefined\' ? null : document, plataformaAtual(), registrarReal)'), 'gate fiado em plataformaAtual() no boot');
  assert.ok(!shim.includes('function aplicarFonteMonoPeso600()'), 'face 600 mora no módulo, não duplicada no shim');
  assert.ok(casca.includes('function aplicarCorrecoesPreMonoWebKit('), 'bloco gerado embute o módulo de gate');
  assert.ok(casca.includes('shim-fonte-mono-600'), 'bloco gerado tem a face 600');
  assert.ok(casca.includes('shim-pre-mono'), 'bloco gerado tem o override de pre/kw');
  for (const regra of REGRAS_PRE_MONO) assert.ok(casca.includes(regra), `regra presente no bloco gerado: ${regra}`);
  assert.ok(!casca.includes('padding-bottom:0.296875px') && !casca.includes('0.1015625px'), 'casca gerada sem os paddings fracionários do KaTeX');
  assert.ok(casca.includes('function medirPreMono()'), 'função de medição presente no bloco gerado');
  assert.ok(casca.includes('gravarMetricasPreMono'), 'sonda mesacorrecao grava a medição');
});

test('medição pré-mono é extraível do shim e fiada nos dois harnesses', () => {
  const fonte = extrairFonteMedicaoPreMono(shim);
  assert.ok(fonte.includes('async function medirPreMono()'), 'extração devolve a função autônoma');
  assert.ok(fonte.includes('document.fonts'), 'mede as fontes carregadas');
  assert.ok(fonte.includes('preTexto'), 'mede os retângulos de linha do pre');
  assert.ok(fonte.includes('htmlEstrutura'), 'mede a estrutura interna do KaTeX');
  assert.throws(() => extrairFonteMedicaoPreMono('sem marcadores'), /marcadores da medição pré-mono ausentes/, 'marcadores ausentes recusam nomeado');
  assert.ok(capturaFiel.includes('MEDICAO_SAIDA'), 'harness fiel aceita MEDICAO_SAIDA');
  assert.ok(capturaFiel.includes('medirPreMonoSePedido'), 'harness fiel chama a medição');
  assert.ok(capturaPorte.includes('MEDICAO_SAIDA'), 'harness porte aceita MEDICAO_SAIDA');
  assert.ok(capturaPorte.includes('sonda-pre-mono.kept.json'), 'harness porte decodifica a medição gravada pela sonda');
});

test('CSS vendorizado da fiel segue intocado (sem line-height 23,75px e Plex Mono só 400/500)', () => {
  assert.ok(!cssChat.includes('line-height:23.75px'), 'tutor-chat.css não ganhou o override');
  assert.ok(!/font-family:"IBM Plex Mono"[^}]*font-weight:600/.test(fontsCss), 'fonts.css segue só com as faces 400/500 do Plex Mono');
  assert.ok(!/font-weight:600[^}]*font-family:"IBM Plex Mono"/.test(fontsCss), 'nenhuma face 600 do Plex Mono no fonts.css');
  assert.ok(fontsCss.includes('font-family:"IBM Plex Mono";src:url("fonts/IBMPlexMono-Medium.woff2") format("woff2");font-weight:500'), 'face Medium 500 da fiel intacta');
});
