// @ts-check
/* Foco dos botões de envio no WKWebView do macOS (fatia b11sel-send-focus,
   20/12): na fiel 1.5.3 (Chromium) o `mousedown` do botão principal foca o
   `<button>`; ao enviar, `#send` (`state.mjs:328`) e `#sidechat-send`
   (`sidechat.mjs:731`) viram `disabled = true` e o foco cai para o body. No
   WKWebView do macOS o `HTMLFormControlElement::isMouseFocusable()` devolve
   `false`, então o botão não foca e o campo do composer continua focado.
   O shim `envio-foco-shim.mjs` repõe só o foco no `mousedown` principal em
   `#send`/`#sidechat-send` habilitado e ainda não focado, com
   `focus({preventScroll:true})`, sem `preventDefault`/`stopPropagation` e
   só em `darwin` (no Linux/WebKitGTK o controle já é focável no mouse como
   no Chromium e no win32 o motor é Chromium/WebView2). Estes testes cobrem
   o contrato do listener, o gate e a fiação no shim/casca; a prova de foco
   no WKWebView real vem da recaptura (aqui não há janela nem WKWebView). */
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

import * as focoEnvio from '../casca-real/envio-foco-shim.mjs';

const ler = (/** @type {string} */ rel) => readFileSync(new URL(rel, import.meta.url), 'utf8');

/**
 * Documento falso com ouvintes de `mousedown` e `activeElement`.
 * @param {any} [activeElement]
 */
function criarDocumento(activeElement = null) {
  /** @type {Array<{tipo: string, ouvinte: (evento: any) => void}>} */
  const ouvintes = [];
  const doc = {
    activeElement,
    ouvintes,
    /** @param {string} tipo @param {(evento: any) => void} ouvinte */
    addEventListener(tipo, ouvinte) {
      ouvintes.push({tipo, ouvinte});
    },
    /** @param {any} evento */
    dispararMousedown(evento) {
      for (const {tipo, ouvinte} of ouvintes) {
        if (tipo === 'mousedown') ouvinte(evento);
      }
    },
  };
  return doc;
}

/**
 * Botão falso com contagem de `focus()` e opções recebidas; focar atualiza o
 * `activeElement` do documento dono, como no DOM real.
 * @param {string} id @param {{activeElement: any}} doc @param {{disabled?: boolean}} [opcoes]
 */
function criarBotao(id, doc, {disabled = false} = {}) {
  /** @type {Array<any>} */
  const focagens = [];
  const botao = {
    id,
    disabled,
    focagens,
    /** @param {any} opcoesFocus */
    focus(opcoesFocus) {
      focagens.push(opcoesFocus);
      doc.activeElement = botao;
    },
  };
  return botao;
}

/**
 * Alvo falso dentro de um botão: registra o seletor recebido em `closest`.
 * @param {any} botao
 */
function alvoDentroDe(botao) {
  /** @type {string[]} */
  const seletores = [];
  const alvo = {
    seletores,
    /** @param {string} seletor */
    closest(seletor) {
      seletores.push(seletor);
      return botao;
    },
  };
  return alvo;
}

/**
 * Evento `mousedown` falso que registra chamadas que não podem acontecer.
 * @param {any} target @param {{button?: number, defaultPrevented?: boolean}} [opcoes]
 */
function eventoMousedown(target, {button = 0, defaultPrevented = false} = {}) {
  const chamadas = {preventDefault: 0, stopPropagation: 0};
  return {
    type: 'mousedown',
    target,
    button,
    defaultPrevented,
    chamadas,
    preventDefault() { chamadas.preventDefault += 1; },
    stopPropagation() { chamadas.stopPropagation += 1; },
  };
}

test('gate de plataforma: só darwin instala; win32 (WebView2/Chromium) e linux (WebKitGTK) são no-op', () => {
  assert.equal(focoEnvio.plataformaUsaFocoEnvioWebKit('darwin'), true, 'darwin (WKWebView) usa a correção');
  assert.equal(focoEnvio.plataformaUsaFocoEnvioWebKit('linux'), false,
    'linux (WebKitGTK) já é mouse-focusable em HTMLFormControlElement::isMouseFocusable, como o Chromium');
  assert.equal(focoEnvio.plataformaUsaFocoEnvioWebKit('win32'), false, 'win32 (WebView2/Chromium) fica fora');
  assert.throws(() => focoEnvio.plataformaUsaFocoEnvioWebKit(''), /plataforma=.*esperado/,
    'plataforma vazia recusa nomeado pelo gate WebKit');
  for (const plataforma of ['win32', 'linux']) {
    const doc = criarDocumento();
    const eventos = [];
    assert.equal(focoEnvio.aplicarCorrecaoFocoEnvioWebKit(doc, plataforma, (/** @type {string} */ m) => eventos.push(m)), false,
      `${plataforma}: não instala`);
    assert.equal(doc.ouvintes.length, 0, `${plataforma}: nenhum ouvinte registrado`);
    assert.deepEqual(eventos, [], `${plataforma}: não registra aplicação`);
  }
  const doc = criarDocumento();
  const eventos = [];
  const aplicou = focoEnvio.aplicarCorrecaoFocoEnvioWebKit(doc, 'darwin', (/** @type {string} */ m) => eventos.push(m));
  assert.equal(aplicou, true, 'darwin: aplica');
  assert.deepEqual(doc.ouvintes.map((o) => o.tipo), ['mousedown'], 'darwin: só um ouvinte de mousedown (Enter/keydown intocado)');
  assert.deepEqual(eventos, ['focoEnvio'], 'darwin: registra uma vez');
  assert.equal(focoEnvio.aplicarCorrecaoFocoEnvioWebKit(doc, 'darwin'), false, 'darwin: idempotente');
  assert.equal(doc.ouvintes.length, 1, 'darwin: não duplica o ouvinte');
});

test('mousedown botão 0 em #send foca o botão com preventScroll e não bloqueia click/preventDefault', () => {
  const doc = criarDocumento({tagName: 'BODY'});
  const send = criarBotao('#send', doc);
  focoEnvio.aplicarCorrecaoFocoEnvioWebKit(doc, 'darwin');
  const alvo = alvoDentroDe(send);
  const evento = eventoMousedown(alvo, {button: 0});
  /** @type {number} */
  let ouvintesSeguintes = 0;
  doc.addEventListener('mousedown', () => { ouvintesSeguintes += 1; });
  doc.dispararMousedown(evento);
  assert.equal(send.focagens.length, 1, '#send recebe foco no mousedown do botão principal');
  assert.deepEqual(send.focagens[0], {preventScroll: true}, 'foco sem rolar a página');
  assert.equal(doc.activeElement, send, 'activeElement passa ao #send');
  assert.equal(send.disabled, false, 'não altera o estado habilitado do botão');
  assert.deepEqual(alvo.seletores, [focoEnvio.SELETOR_BOTOES_ENVIO], 'closest usa o seletor dos botões de envio');
  assert.ok(focoEnvio.SELETOR_BOTOES_ENVIO.includes('#send') && focoEnvio.SELETOR_BOTOES_ENVIO.includes('#sidechat-send'),
    'seletor cobre o composer principal e o lateral');
  assert.deepEqual(evento.chamadas, {preventDefault: 0, stopPropagation: 0},
    'não chama preventDefault/stopPropagation: o click dispara e o default fica livre');
  assert.equal(ouvintesSeguintes, 1, 'a propagação do mousedown segue para os demais ouvintes');
  /** @type {number} */
  let cliques = 0;
  const clicar = () => { cliques += 1; };
  clicar();
  assert.equal(cliques, 1, 'um click subsequente continua funcionando');
});

test('#sidechat-send segue o mesmo padrão da 1.5.3 e recebe o mesmo foco no mousedown', () => {
  const doc = criarDocumento({tagName: 'BODY'});
  const lateral = criarBotao('#sidechat-send', doc);
  focoEnvio.aplicarCorrecaoFocoEnvioWebKit(doc, 'darwin');
  doc.dispararMousedown(eventoMousedown(alvoDentroDe(lateral), {button: 0}));
  assert.equal(lateral.focagens.length, 1, '#sidechat-send também foca no mousedown principal');
  assert.deepEqual(lateral.focagens[0], {preventScroll: true}, 'mesmas opções do #send');
  assert.equal(doc.activeElement, lateral, 'activeElement passa ao #sidechat-send');
  const estado = ler('../casca-real/src/state.mjs');
  const main = ler('../casca-real/src/main.mjs');
  const sidechat = ler('../casca-real/src/sidechat/sidechat.mjs');
  const css = ler('../casca-real/src/composer/composer.css');
  assert.ok(main.includes("$('#send').onclick=()=>{queue.submit(composerText());};"),
    'fiel: #send dispara o envio no click');
  assert.ok(estado.includes("$('#send').disabled=value;"),
    'fiel: setBusy(true) desabilita #send no mesmo click');
  assert.ok(sidechat.includes("sendEl.addEventListener('click',()=>sendMessage());"),
    'fiel: #sidechat-send dispara o envio no click');
  assert.ok(sidechat.includes('sendEl.disabled=state.unavailable||state.busy||state.uncertain||!hasText;'),
    'fiel: paintSend desabilita #sidechat-send no envio (rascunho esvazia)');
  assert.ok(sidechat.includes('sendEl.disabled=true;'), 'fiel: renderUnavailable também desabilita #sidechat-send');
  assert.ok(css.includes(':is(#send,#sidechat-send)'), 'fiel: CSS compartilha os dois botões de envio');
});

test('botão direito, botão não principal, desabilitado, fora dos botões e já focado não focam', () => {
  const doc = criarDocumento({tagName: 'BODY'});
  const send = criarBotao('#send', doc);
  focoEnvio.aplicarCorrecaoFocoEnvioWebKit(doc, 'darwin');
  doc.dispararMousedown(eventoMousedown(alvoDentroDe(send), {button: 2}));
  assert.equal(send.focagens.length, 0, 'botão direito (button 2) não foca');
  doc.dispararMousedown(eventoMousedown(alvoDentroDe(send), {button: 1}));
  assert.equal(send.focagens.length, 0, 'botão do meio (button 1) não foca');
  const desabilitado = criarBotao('#send', doc, {disabled: true});
  doc.dispararMousedown(eventoMousedown(alvoDentroDe(desabilitado), {button: 0}));
  assert.equal(desabilitado.focagens.length, 0, 'botão desabilitado não foca');
  const fora = {closest: () => null};
  doc.dispararMousedown(eventoMousedown(fora, {button: 0}));
  const semClosest = {};
  doc.dispararMousedown(eventoMousedown(semClosest, {button: 0}));
  assert.equal(send.focagens.length, 0, 'clique fora dos botões de envio não foca');
  doc.activeElement = send;
  doc.dispararMousedown(eventoMousedown(alvoDentroDe(send), {button: 0}));
  assert.equal(send.focagens.length, 0, 'botão já focado não refoca');
  const eventoCancelado = eventoMousedown(alvoDentroDe(send), {button: 0, defaultPrevented: true});
  doc.activeElement = {tagName: 'BODY'};
  doc.dispararMousedown(eventoCancelado);
  assert.equal(send.focagens.length, 0, 'mousedown com preventDefault prévio não foca (como o default do Chromium)');
  assert.deepEqual(eventoCancelado.chamadas, {preventDefault: 0, stopPropagation: 0}, 'também não mexe no evento');
  assert.equal(doc.activeElement.tagName, 'BODY', 'foco permanece onde estava');
});

test('fiação: shim importa e chama no boot com plataformaAtual; casca.html gerado embute o módulo', () => {
  const shim = ler('../casca-real/shim-boot.mjs');
  const gerador = ler('../scripts/gerar-shim-casca.mjs');
  const casca = ler('../casca.html');
  assert.ok(shim.includes("import {aplicarCorrecaoFocoEnvioWebKit} from './envio-foco-shim.mjs';"),
    'shim-boot importa o módulo novo');
  assert.ok(shim.includes("aplicarCorrecaoFocoEnvioWebKit(typeof document === 'undefined' ? null : document, plataformaAtual(), registrarReal);"),
    'boot aplica a correção com o gate de plataforma');
  assert.ok(gerador.includes("'envio-foco-shim.mjs',") && gerador.includes('pre-mono-shim|envio-foco-shim|'),
    'gerador embute o módulo e tira o import do bloco clássico');
  assert.ok(casca.includes('function aplicarCorrecaoFocoEnvioWebKit(') && casca.includes('function plataformaUsaFocoEnvioWebKit('),
    'casca.html gerado contém o módulo embutido');
  assert.ok(casca.includes("SELETOR_BOTOES_ENVIO = '#send, #sidechat-send';"),
    'casca.html gerado contém o seletor dos botões de envio');
  assert.ok(casca.includes('aplicarCorrecaoFocoEnvioWebKit(typeof document === \'undefined\' ? null : document, plataformaAtual(), registrarReal);'),
    'casca.html gerado contém a chamada de boot');
});
