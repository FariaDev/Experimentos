// @ts-check
/* Foco no botão de envio sob o WKWebView do macOS (fatia b11sel-send-focus):
   na fiel 1.5.3 (Chromium), o `mousedown` do botão principal num `<button>`
   foca o botão; quando o envio desabilita o botão (`state.mjs:328` no
   `#send`, `sidechat.mjs:731` no `#sidechat-send`), o foco cai para
   `document.body` (somem o caret e o anel `:focus-within::after` de
   `readers.css:128`). No WKWebView do macOS
   `HTMLFormControlElement::isMouseFocusable()` devolve `false` para
   controles de formulário, então o botão não recebe foco no mousedown e o
   `#prompt` (ou `#sidechat-prompt`) continua focado. O shim repõe só esse
   passo: no `mousedown` com botão 0 sobre um botão de envio habilitado e
   ainda não focado, chama `focus({preventScroll: true})`; o `click`, o
   `Enter` no composer e o `preventDefault` do próprio evento ficam intactos.
   O `focus` no mousedown basta para o `disabled = true` seguinte no WebKit
   atual: a regra de focus fixup limpa o foco de elemento que deixou de ser
   focável (WebKit 260067@main, bugs 309544/309371, `Page::updateRendering`).
   O gate é só `darwin`: no `linux` (WebKitGTK) `isMouseFocusable()` já segue
   `HTMLElement::isMouseFocusable()` (igual ao Chromium/GTK) e no `win32`
   (WebView2) o motor é Chromium; nesses é no-op. Os testes de Node cobrem o
   contrato do listener e o gate; a prova de foco no WKWebView real vem da
   recaptura. */
import {plataformaUsaCorrecoesWebKit} from './pre-mono-shim.mjs';

/** Documentos que já receberam o ouvinte (idempotência). */
const DOCUMENTOS_COM_OUVINTE = new WeakSet();

/** Seletores dos botões de envio do composer principal e do lateral. */
export const SELETOR_BOTOES_ENVIO = '#send, #sidechat-send';

/**
 * Diz se a plataforma precisa da correção: só o WKWebView do macOS
 * (`darwin`); `win32` e `linux` ficam de fora. A validação de plataforma é a
 * mesma dos outros shims WebKit (`plataformaUsaCorrecoesWebKit`).
 * @param {string} plataforma resultado de `plataformaAtual()`
 * @returns {boolean}
 */
export function plataformaUsaFocoEnvioWebKit(plataforma) {
  return plataformaUsaCorrecoesWebKit(plataforma) && plataforma === 'darwin';
}

/**
 * Foca o botão de envio no `mousedown` principal, como o Chromium faz.
 * Não chama `preventDefault`/`stopPropagation` (o `click` e o envio por
 * `Enter` seguem intocados) e respeita um `preventDefault` já chamado antes.
 * @param {Document} documento
 * @param {any} evento
 * @returns {boolean} `true` se focou o botão
 */
function focarBotaoEnvioNoMousedown(documento, evento) {
  if (!evento || evento.button !== 0 || evento.defaultPrevented) return false;
  const alvo = evento.target;
  if (!alvo || typeof alvo.closest !== 'function') return false;
  const botao = alvo.closest(SELETOR_BOTOES_ENVIO);
  if (!botao || botao.disabled) return false;
  if (documento && documento.activeElement === botao) return false;
  if (typeof botao.focus !== 'function') return false;
  botao.focus({preventScroll: true});
  return true;
}

/**
 * Instala a correção de foco dos botões de envio no documento, uma vez, só
 * em `darwin`; nas demais plataformas (e sem documento) é no-op.
 * @param {Document | null} documento
 * @param {string} plataforma resultado de `plataformaAtual()`
 * @param {(metodo: string, detalhe?: unknown) => void} registrarReal
 * @returns {boolean} `true` se instalou; `false` quando pulado
 */
export function aplicarCorrecaoFocoEnvioWebKit(documento, plataforma, registrarReal = () => {}) {
  if (!plataformaUsaFocoEnvioWebKit(plataforma)) return false;
  if (!documento || typeof documento.addEventListener !== 'function') return false;
  if (DOCUMENTOS_COM_OUVINTE.has(documento)) return false;
  DOCUMENTOS_COM_OUVINTE.add(documento);
  documento.addEventListener('mousedown', (evento) => {
    focarBotaoEnvioNoMousedown(documento, evento);
  });
  registrarReal('focoEnvio', 'mousedown em #send/#sidechat-send foca o botão (WKWebView macOS)');
  return true;
}
