// @ts-check
/* URLs e origens dos protocolos customizados da Mesa. O wry expõe o mesmo
   documento como `<esquema>://<host>` no macOS/Linux e como
   `http://<esquema>.<host>` no Windows (a forma `https` existe quando o
   webview é configurado assim; o porte usa o default `http`). Centralizar
   aqui evita validar `postMessage` ou montar iframe com a literal de um só
   sistema. */

const PADRAO_ESQUEMA = /^[a-z][a-z0-9+.-]*$/;
const PADRAO_HOST_CUSTOM = /^[a-z0-9][a-z0-9.-]*$/;

/** @param {string} nome @param {unknown} valor @param {string} esperado @returns {Error} */
function erroProtocolo(nome, valor, esperado) {
  return new Error(`protocolo custom: ${nome} recebeu ${JSON.stringify(valor)}; esperado ${esperado}.`);
}

/** @param {string} valor @returns {boolean} userAgent do WebView2/Chromium no Windows */
export function ehWindowsWebView(valor = '') {
  const ua = valor || (typeof navigator !== 'undefined' ? navigator.userAgent : '');
  return /windows nt/i.test(ua);
}

/** @param {string} esquema @param {string} host @param {string} caminho */
function validarPedaco(esquema, host, caminho) {
  if (!PADRAO_ESQUEMA.test(esquema)) throw erroProtocolo('esquema', esquema, 'scheme minúsculo de URL');
  if (!PADRAO_HOST_CUSTOM.test(host) || host.includes('..')) throw erroProtocolo('host', host, 'host interno minúsculo, sem userinfo nem porta');
  if (!/^\/[^\s#]*$/.test(caminho)) throw erroProtocolo('caminho', caminho, 'caminho absoluto sem hash');
}

/**
 * URL real do documento customizado na plataforma corrente.
 * @param {string} esquema @param {string} host @param {string} caminho
 * @param {{windows?: boolean, https?: boolean}} [opcoes] testes podem fixar a plataforma
 * @returns {string}
 */
export function urlProtocoloCustom(esquema, host, caminho, opcoes = {}) {
  validarPedaco(esquema, host, caminho);
  const windows = typeof opcoes.windows === 'boolean' ? opcoes.windows : ehWindowsWebView();
  if (!windows) return `${esquema}://${host}${caminho}`;
  const externo = opcoes.https === true ? 'https' : 'http';
  return `${externo}://${esquema}.${host}${caminho}`;
}

/**
 * Origem real do documento customizado na plataforma corrente (sem `/`).
 * @param {string} esquema @param {string} host @param {{windows?: boolean, https?: boolean}} [opcoes]
 * @returns {string}
 */
export function origemProtocoloCustom(esquema, host, opcoes = {}) {
  return urlProtocoloCustom(esquema, host, '/', opcoes).slice(0, -1);
}

/** @param {string} caminho @param {{windows?: boolean, https?: boolean}} [opcoes] @returns {string} */
export function urlMesaGgb(caminho, opcoes = {}) {
  return urlProtocoloCustom('mesa-ggb', 'app', caminho, opcoes);
}

/** @param {{windows?: boolean, https?: boolean}} [opcoes] @returns {string} */
export function origemMesaGgb(opcoes = {}) {
  return origemProtocoloCustom('mesa-ggb', 'app', opcoes);
}

/**
 * @param {string} id @param {number|string} versao @param {string} caminho
 * @param {{windows?: boolean, https?: boolean}} [opcoes] @returns {string}
 */
export function urlMesaActivity(id, versao, caminho = '/index.html', opcoes = {}) {
  return urlProtocoloCustom('mesa-activity', `${String(id)}--v${String(versao)}`, caminho, opcoes);
}

/**
 * Forma carregável no Windows de uma URL canônica `mesa-*`. Fora do Windows
 * o texto volta intacto; no Windows o wry publica `<esquema>://<host>` como
 * `http(s)://<esquema>.<host>` e o handler reverte essa forma antes do Rust.
 * @param {string} texto URL canônica ou qualquer outra URL de iframe
 * @param {{windows?: boolean, https?: boolean}} [opcoes] testes podem fixar a plataforma
 * @returns {string}
 */
export function urlMesaCarregavel(texto, opcoes = {}) {
  const windows = typeof opcoes.windows === 'boolean' ? opcoes.windows : ehWindowsWebView();
  const bruta = String(texto);
  if (!windows) return bruta;
  const externo = opcoes.https === true ? 'https' : 'http';
  for (const esquema of ['mesa-ggb', 'mesa-activity']) {
    const prefixo = `${esquema}://`;
    if (bruta.startsWith(prefixo)) return `${externo}://${esquema}.${bruta.slice(prefixo.length)}`;
  }
  return bruta;
}

/**
 * Adaptação do renderer fiel sem tocar `casca-real/src`: o arquivo vendorizado
 * monta `mesa-activity://` em string literal, mas no WebView2 essa navegação de
 * iframe precisa chegar já na forma workaround. A reescrita fica restrita a
 * `src` de iframes e só aos dois esquemas internos; não é fronteira de
 * segurança (o parent é confiável), é compatibilidade de plataforma.
 * @param {{windows?: boolean, https?: boolean}} [opcoes] testes podem fixar a plataforma
 * @returns {boolean} true quando ao menos um ponto de escrita foi adaptado
 */
export function instalarReescritaIframesMesa(opcoes = {}) {
  const windows = typeof opcoes.windows === 'boolean' ? opcoes.windows : ehWindowsWebView();
  if (!windows || typeof window === 'undefined') return false;
  const construtor = window.HTMLIFrameElement;
  const proto = construtor && construtor.prototype;
  if (!proto) return false;
  let instalado = false;
  const descricaoSrc = Object.getOwnPropertyDescriptor(proto, 'src');
  if (descricaoSrc && descricaoSrc.configurable && typeof descricaoSrc.set === 'function') {
    const setterNativo = descricaoSrc.set;
    Object.defineProperty(proto, 'src', {
      ...descricaoSrc,
      /** @this {HTMLIFrameElement} @param {string} valor */
      set(valor) {
        setterNativo.call(this, urlMesaCarregavel(valor, opcoes));
      },
    });
    instalado = true;
  }
  const setAttributeNativo = proto.setAttribute;
  if (typeof setAttributeNativo === 'function') {
    Object.defineProperty(proto, 'setAttribute', {
      configurable: true,
      writable: true,
      /** @this {HTMLIFrameElement} @param {string} nome @param {string} valor */
      value(nome, valor) {
        const final = String(nome).toLowerCase() === 'src' ? urlMesaCarregavel(valor, opcoes) : valor;
        return setAttributeNativo.call(this, nome, final);
      },
    });
    instalado = true;
  }
  return instalado;
}

/**
 * Serializa origem mesmo quando `URL.origin` devolve `null` para esquema não
   especial; os hostnames dos protocolos da Mesa são ASCII internos.
 * @param {string} texto @returns {string} origem ou string vazia
 */
export function origemDeUrlTexto(texto) {
  try {
    const url = new URL(String(texto));
    if (url.origin && url.origin !== 'null') return url.origin;
    const achado = /^([a-z][a-z0-9+.-]*):\/\/([^\/?#]+)/i.exec(url.href);
    return achado ? `${achado[1].toLowerCase()}://${achado[2].toLowerCase()}` : '';
  } catch {
    return '';
  }
}

/**
 * Aceita só a origem exata da plataforma. O quadro GGB mantém
 * `allow-same-origin` justamente para a origem ser endereçável; `null` ou
 * origem ausente não é evidência de identidade e não entra.
 * @param {unknown} origem @param {string} esperada @returns {boolean}
 */
export function origemPostMessageAceita(origem, esperada) {
  return String(origem || '') === esperada;
}

/**
 * Origem de um iframe `sandbox` sem `allow-same-origin`: o documento fica
 * opaco (`null`); alguns Chromium entregam vazio. Qualquer origem nominada é
 * incompatível com esse sandbox e não entra. Isto não distingue navegação
 * posterior dentro do mesmo frame opaco — a fonte (`event.source`) e o CSP de
 * frame continuam sendo a fronteira até a child webview.
 * @param {unknown} origem @returns {boolean}
 */
export function origemSandboxPostMessageAceita(origem) {
  const valor = String(origem || '');
  return valor === '' || valor === 'null';
}
