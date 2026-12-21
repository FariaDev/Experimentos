// @ts-check
/* Helper compartilhado dos protocolos customizados (G1/AT1): a mesma URL
   canônica vira `mesa-*://host` no macOS/Linux e `http(s)://mesa-*.host` no
   workaround do wry no Windows. O teste fixa a plataforma por opção para a
   matriz não depender do sistema que roda o Node. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';

import {
  ehWindowsWebView,
  origemDeUrlTexto,
  origemMesaGgb,
  origemPostMessageAceita,
  origemProtocoloCustom,
  origemSandboxPostMessageAceita,
  instalarReescritaIframesMesa,
  urlMesaActivity,
  urlMesaCarregavel,
  urlMesaGgb,
  urlProtocoloCustom,
} from '../casca-real/protocolo-custom.mjs';

test('protocolo custom: macOS/Linux usa a forma canônica e Windows a do wry', () => {
  assert.equal(urlMesaGgb('/ggb.html', {windows: false}), 'mesa-ggb://app/ggb.html');
  assert.equal(origemMesaGgb({windows: false}), 'mesa-ggb://app');
  assert.equal(urlMesaGgb('/ggb.html', {windows: true}), 'http://mesa-ggb.app/ggb.html');
  assert.equal(origemMesaGgb({windows: true}), 'http://mesa-ggb.app');
  assert.equal(urlMesaGgb('/ggb.html', {windows: true, https: true}), 'https://mesa-ggb.app/ggb.html');
  assert.equal(
    urlMesaActivity('act-abc123', 2, '/index.html', {windows: false}),
    'mesa-activity://act-abc123--v2/index.html',
  );
  assert.equal(
    urlMesaActivity('act-abc123', 2, '/index.html', {windows: true}),
    'http://mesa-activity.act-abc123--v2/index.html',
  );
  assert.equal(urlProtocoloCustom('mesa-activity', 'pv-a1--v3', '/index.html', {windows: true}), 'http://mesa-activity.pv-a1--v3/index.html');
});

test('protocolo custom: pedaços fora da forma interna recusam com valor e esperado', () => {
  for (const [esquema, host, caminho] of [
    ['MESA-GGB', 'app', '/ggb.html'],
    ['mesa-ggb', 'APP', '/ggb.html'],
    ['mesa-ggb', 'user@app', '/ggb.html'],
    ['mesa-ggb', 'app:443', '/ggb.html'],
    ['mesa-ggb', '..', '/ggb.html'],
    ['mesa-ggb', 'app', 'ggb.html'],
    ['mesa-ggb', 'app', '/ggb.html#x'],
  ]) {
    assert.throws(
      () => urlProtocoloCustom(esquema, host, caminho, {windows: false}),
      /protocolo custom: .* esperado/,
      `${esquema}://${host}${caminho}`,
    );
  }
});

test('protocolo custom: origem serializada cobre o `null` de URL.origin e postMessage é estrito', () => {
  assert.equal(new URL('mesa-ggb://app/ggb.html').origin, 'null', 'premissa do URL JS para esquema não especial');
  assert.equal(origemDeUrlTexto('mesa-ggb://app/ggb.html'), 'mesa-ggb://app');
  assert.equal(origemDeUrlTexto('http://mesa-ggb.app/ggb.html'), 'http://mesa-ggb.app');
  assert.equal(origemDeUrlTexto('não é url'), '');
  assert.equal(origemPostMessageAceita('mesa-ggb://app', 'mesa-ggb://app'), true);
  assert.equal(origemPostMessageAceita('null', 'mesa-ggb://app'), false, 'origem opaca não prova identidade');
  assert.equal(origemPostMessageAceita('', 'mesa-ggb://app'), false, 'origem ausente não prova identidade');
  assert.equal(origemPostMessageAceita('http://mesa-ggb.app', 'mesa-ggb://app'), false);
  assert.equal(origemPostMessageAceita('https://evil.example', 'mesa-ggb://app'), false);
  assert.equal(origemSandboxPostMessageAceita('null'), true, 'sandbox sem allow-same-origin é opaco');
  assert.equal(origemSandboxPostMessageAceita(''), true, 'Chromium que omite a origem opaca ainda entra');
  assert.equal(origemSandboxPostMessageAceita('mesa-activity://act-abc--v1'), false, 'origem nominada não combina com o sandbox opaco');
});

test('protocolo custom: detecção do WebView2 não depende do sistema do teste', () => {
  assert.equal(ehWindowsWebView('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Edg/120'), true);
  assert.equal(ehWindowsWebView('Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0) AppleWebKit/605.1.15'), false);
  assert.equal(origemProtocoloCustom('mesa-ggb', 'app', {windows: false}), 'mesa-ggb://app');
});


test('protocolo custom: URL canônica vira workaround só no Windows e o iframe fiel é adaptado sem editar src/', () => {
  const canonica = 'mesa-activity://act-abc123--v2/index.html?theme=dark&accent=violet';
  assert.equal(urlMesaCarregavel(canonica, {windows: false}), canonica);
  assert.equal(
    urlMesaCarregavel(canonica, {windows: true}),
    'http://mesa-activity.act-abc123--v2/index.html?theme=dark&accent=violet',
  );
  assert.equal(
    urlMesaCarregavel('mesa-ggb://app/ggb.html', {windows: true, https: true}),
    'https://mesa-ggb.app/ggb.html',
  );
  assert.equal(urlMesaCarregavel('https://evil.example/index.html', {windows: true}), 'https://evil.example/index.html');

  class IframeFake {}
  let nativo = '';
  Object.defineProperty(IframeFake.prototype, 'src', {
    configurable: true,
    get() { return nativo; },
    /** @param {string} valor */
    set(valor) { nativo = String(valor); },
  });
  IframeFake.prototype.setAttribute = function setAttribute(/** @type {string} */ nome, /** @type {string} */ valor) {
    if (nome === 'src') nativo = String(valor);
  };
  const anterior = globalThis.window;
  globalThis.window = {HTMLIFrameElement: IframeFake};
  try {
    assert.equal(instalarReescritaIframesMesa({windows: true}), true);
    const quadro = new IframeFake();
    quadro.src = canonica;
    assert.equal(nativo, 'http://mesa-activity.act-abc123--v2/index.html?theme=dark&accent=violet', 'setter de src reescreve');
    quadro.setAttribute('src', 'mesa-ggb://app/ggb.html');
    assert.equal(nativo, 'http://mesa-ggb.app/ggb.html', 'setAttribute(src) reescreve');
    quadro.setAttribute('src', 'https://evil.example/index.html');
    assert.equal(nativo, 'https://evil.example/index.html', 'URL externa não ganha prefixo interno');
  } finally {
    if (anterior === undefined) delete globalThis.window;
    else globalThis.window = anterior;
  }
});


test('CSP_ATIVIDADE do Rust é byte a byte a mesma montada pelo shim JS', () => {
  const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');
  const rust = readFileSync(join(raiz, 'src-tauri/src/estudo.rs'), 'utf8');
  const textoRust = /pub const CSP_ATIVIDADE: &str = "([^"]+)";/.exec(rust)?.[1];
  assert.ok(textoRust, 'CSP_ATIVIDADE existe no Rust');
  const js = readFileSync(join(raiz, 'casca-real/cartao-atividades-shim.mjs'), 'utf8');
  const bloco = /const CSP_ATIVIDADE = \[([\s\S]*?)\]\.join\('; '\);/.exec(js)?.[1];
  assert.ok(bloco, 'lista CSP_ATIVIDADE existe no shim');
  const partes = [...bloco.matchAll(/"([^"]*)"|'([^']*)'/g)].map((m) => m[1] ?? m[2]);
  assert.equal(partes.join('; '), textoRust, 'sem drift entre envelope do host e documento fiel');
  assert.equal(textoRust.includes('ipc:') || textoRust.includes('ipc.localhost'), false);
});
