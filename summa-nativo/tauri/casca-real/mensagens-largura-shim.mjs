// @ts-check
/* Largura útil das listas de mensagens do tutor (#messages e
   #sidechat-messages) sob a barra clássica `thin`: mesma causa e mesmo padrão
   de `ajustarLarguraCorpoConfig`/`ajustarLarguraCorpoBackup` (shim-boot.mjs).
   Na fiel 1.5.3 (Chromium), `:where(*){scrollbar-width:thin}` (desk/style.css:225-226;
   casca-real/style.css:225-226) reserva 11px nas listas que rolam: #messages
   390 -> artigo 355 (padding `var(--space-4) var(--space-5)` em
   desk/src/tutor/tutor-chat.css:110 e artigo em :150, `--space-5` em
   desk/style.css:138) e #sidechat-messages 399 -> artigo 364 (padding
   `var(--pad)` em desk/src/support-sidechat.css:55, `--pad` em
   desk/style.css:175). A WKWebView reserva 13px e o texto fica 2px mais
   estreito (355x353 e 364x362). Só o WebKit recebe o ajuste
   (`plataformaUsaCorrecoesWebKit` de pre-mono-shim.mjs); em win32 (WebView2,
   Chromium igual à fiel) nada é ligado e nenhuma leitura é feita.

   O módulo não fixa o padding da folha: lê o padding-direito pelo estilo
   computado com o inline do próprio shim removido (para não acumular desconto
   em chamadas repetidas) e só age quando o rolador real transborda e a barra
   medida excede a referência da fiel. Em `body.chat-scroll` e
   `@media(max-height:700px)` quem rola é `#chat` e `#messages` fica
   `overflow:visible` (desk/src/conversations-dividers.css:94-95,123-124;
   desk/src/state.mjs:156-175), então o rolador medido é o real; em
   `body.chat-full` a calha é `scrollbar-gutter:stable both-edges`
   (desk/src/readers.css:439) e nada é aplicado. Custo: sem observar `subtree`
   das mensagens (o streaming muda o DOM muitas vezes por segundo);
   ResizeObserver (na lista, no rolador `#chat` e nos filhos diretos, inclusive
   o da resposta que cresce) e MutationObserver só de classe/filhos diretos,
   coalescidos em no máximo uma leitura por quadro via requestAnimationFrame. */
import {plataformaUsaCorrecoesWebKit} from './pre-mono-shim.mjs';

/** Largura que a barra clássica `thin` reserva nas listas de mensagens na fiel
 *  1.5.3 (Chromium): 11px medidos em #messages (390 - padding 24 - artigo 355;
 *  desk/src/tutor/tutor-chat.css:110,150) e em #sidechat-messages (399 -
 *  padding 24 - artigo 364; desk/src/support-sidechat.css:55). A WKWebView
 *  reserva 13px; o excesso acima desta referência é devolvido ao
 *  padding-direito da lista. */
export const RESERVA_BARRA_FIEL_153 = 11;

/**
 * Calcula o padding-direito final a partir das medidas já lidas do rolador e
 * do padding-direito da folha. Não lê o DOM.
 * @param {{transborda: boolean, larguraBarraPx: number, paddingFolhaPx: number}} medidas
 *   `larguraBarraPx` = `offsetWidth - clientWidth - bordas` (barra medida em px);
 *   `paddingFolhaPx` = padding-direito da folha, sem o inline do shim.
 * @returns {string} valor inline desejado (`'10px'`, `'0px'`) ou `''` quando
 *   não há transbordo, a barra é sobreposta (0) ou não excede a referência
 * @example calcularPaddingLarguraMensagens({transborda: true, larguraBarraPx: 13, paddingFolhaPx: 16}) // '14px'
 */
export function calcularPaddingLarguraMensagens(medidas) {
  const transborda = Boolean(medidas && medidas.transborda);
  const larguraBarraPx = Number(medidas && medidas.larguraBarraPx);
  const paddingFolhaPx = Number(medidas && medidas.paddingFolhaPx);
  const excesso = larguraBarraPx - RESERVA_BARRA_FIEL_153;
  if (!transborda || !(excesso > 0) || !Number.isFinite(paddingFolhaPx)) return '';
  return `${Math.max(0, paddingFolhaPx - excesso)}px`;
}

/**
 * Mede o rolador real de uma lista de mensagens e devolve ao padding-direito
 * da lista o excesso de barra acima da referência da fiel 1.5.3. Lê o
 * padding-direito da folha pelo estilo computado com o inline do shim
 * removido (chamadas repetidas não acumulam desconto). Em `body.chat-full`
 * limpa o inline e não age; em `body.chat-scroll`/janela baixa
 * (`overflow-y:visible` em #messages) mede `#chat`. Barra sobreposta (0),
 * barra <= referência ou sem transbordo deixam o inline vazio.
 * @param {any} lista elemento `#messages` ou `#sidechat-messages`
 * @param {string} plataforma resultado de `plataformaAtual()` (`darwin`, `linux`, `win32`)
 * @param {any} [documento] documento da lista (padrão: `ownerDocument`/global)
 * @returns {string} inline aplicado (`''` quando limpo ou fora do WebKit)
 */
export function ajustarLarguraMensagens(
  lista,
  plataforma,
  documento = lista?.ownerDocument || (typeof document !== 'undefined' ? document : null),
) {
  if (!lista || !lista.style || !plataformaUsaCorrecoesWebKit(plataforma)) return '';
  const doc = documento || lista.ownerDocument || (typeof document !== 'undefined' ? document : null);
  const janela = doc?.defaultView || (typeof window !== 'undefined' ? window : null);
  if (!doc || !janela || typeof janela.getComputedStyle !== 'function') return '';
  const corpo = doc.body || null;
  const ehChatFull = Boolean(corpo && corpo.classList && typeof corpo.classList.contains === 'function'
    && corpo.classList.contains('chat-full'));
  if (ehChatFull) {
    if (lista.style.paddingRight !== '') lista.style.paddingRight = '';
    return '';
  }
  if (lista.style.paddingRight !== '') lista.style.paddingRight = '';
  const estiloLista = janela.getComputedStyle(lista);
  const overflowY = String(estiloLista?.overflowY || '');
  const ehMessages = lista.id === 'messages'
    || (typeof lista.matches === 'function' && lista.matches('#messages'));
  const corpoChatScroll = Boolean(corpo && corpo.classList && typeof corpo.classList.contains === 'function'
    && corpo.classList.contains('chat-scroll'));
  const modoChatScroll = overflowY === 'visible' || (corpoChatScroll && ehMessages);
  const chat = modoChatScroll
    ? (typeof lista.closest === 'function' ? lista.closest('#chat') : null)
      || (ehMessages && typeof doc.querySelector === 'function' ? doc.querySelector('#chat') : null)
    : null;
  const rolador = chat && chat !== lista ? chat : lista;
  const estiloRolador = rolador === lista ? estiloLista : janela.getComputedStyle(rolador);
  const bordas = (Number.parseFloat(estiloRolador?.borderLeftWidth) || 0)
    + (Number.parseFloat(estiloRolador?.borderRightWidth) || 0);
  const paddingFolhaPx = Number.parseFloat(estiloLista?.paddingRight);
  const transborda = rolador.scrollHeight > rolador.clientHeight;
  const larguraBarraPx = rolador.offsetWidth - rolador.clientWidth - bordas;
  const desejado = calcularPaddingLarguraMensagens({transborda, larguraBarraPx, paddingFolhaPx});
  if (lista.style.paddingRight !== desejado) lista.style.paddingRight = desejado;
  return desejado;
}

/**
 * Liga (uma vez por documento) o ajuste de largura das listas de mensagens:
 * observa classes do body (`chat-scroll`/`chat-full`), filhos diretos e
 * classe das listas, a cadeia de montagem do chat lateral (#pdf-grid >
 * #support-slot > #support-body, sem subtree) e o tamanho via ResizeObserver
 * (listas, `#chat` e filhos diretos das listas, que crescem no streaming).
 * Todos os gatilhos são coalescidos em no máximo uma leitura por quadro
 * (requestAnimationFrame). Em win32 nada é ligado; idempotente.
 * @param {any} documento
 * @param {string} plataforma resultado de `plataformaAtual()`
 * @param {(metodo: string, detalhe?: unknown) => void} [registrarReal]
 * @returns {boolean} `false` em win32/documento ausente; `true` quando ligado
 */
export function aplicarAjusteLarguraMensagens(documento, plataforma, registrarReal = () => {}) {
  if (!plataformaUsaCorrecoesWebKit(plataforma)) return false;
  if (!documento || !documento.body) return false;
  if (documento.__shimLarguraMensagensCiclo) return true;
  const janela = documento.defaultView || (typeof window !== 'undefined' ? window : null);
  if (!janela) return false;
  const ObservadorMutacoes = janela.MutationObserver || globalThis.MutationObserver;
  const ObservadorTamanho = janela.ResizeObserver || globalThis.ResizeObserver;

  /** @type {any[]} */
  const observadores = [];
  const listasLigadas = new Set();
  const containersCadeia = new Map();
  const filhosObservados = new Map();
  const tamanhosObservados = new Set();
  let observadorTamanho = null;
  let agendado = false;
  /** @type {any} */
  let quadro = null;

  const observarTamanho = (/** @type {any} */ alvo) => {
    if (!alvo || tamanhosObservados.has(alvo) || typeof ObservadorTamanho !== 'function') return;
    if (!observadorTamanho) observadorTamanho = new ObservadorTamanho(() => agendar());
    tamanhosObservados.add(alvo);
    observadorTamanho.observe(alvo);
  };
  const desobservarTamanho = (/** @type {any} */ alvo) => {
    if (!alvo || !tamanhosObservados.has(alvo)) return;
    tamanhosObservados.delete(alvo);
    if (observadorTamanho && typeof observadorTamanho.unobserve === 'function') observadorTamanho.unobserve(alvo);
  };
  const sincronizarFilhos = (/** @type {any} */ lista) => {
    if (!lista) return;
    let conjunto = filhosObservados.get(lista);
    if (!conjunto) {
      conjunto = new Set();
      filhosObservados.set(lista, conjunto);
    }
    const atuais = new Set(Array.from(lista.children || []));
    for (const filho of atuais) {
      if (!conjunto.has(filho)) {
        conjunto.add(filho);
        observarTamanho(filho);
      }
    }
    for (const filho of [...conjunto]) {
      if (!atuais.has(filho)) {
        conjunto.delete(filho);
        desobservarTamanho(filho);
      }
    }
  };
  const agendar = () => {
    if (agendado) return;
    agendado = true;
    if (typeof janela.requestAnimationFrame === 'function') quadro = janela.requestAnimationFrame(rodar);
    else rodar();
  };
  function rodar() {
    agendado = false;
    quadro = null;
    executar();
  }
  const ligarLista = (/** @type {any} */ lista) => {
    if (!lista || listasLigadas.has(lista)) return;
    listasLigadas.add(lista);
    if (typeof ObservadorMutacoes === 'function') {
      const obs = new ObservadorMutacoes(() => {
        sincronizarFilhos(lista);
        agendar();
      });
      obs.observe(lista, {childList: true, attributes: true, attributeFilter: ['class']});
      observadores.push(obs);
    }
    observarTamanho(lista);
    sincronizarFilhos(lista);
  };
  const procurarListas = () => {
    if (typeof documento.querySelector !== 'function') return;
    for (const seletor of ['#messages', '#sidechat-messages']) {
      const lista = documento.querySelector(seletor);
      if (lista) ligarLista(lista);
    }
    const chat = documento.querySelector('#chat');
    if (chat) observarTamanho(chat);
  };
  const sincronizarCadeia = () => {
    for (const [alvo, obs] of [...containersCadeia]) {
      if (alvo.isConnected === false) {
        if (obs && typeof obs.disconnect === 'function') obs.disconnect();
        containersCadeia.delete(alvo);
        const indice = observadores.indexOf(obs);
        if (indice >= 0) observadores.splice(indice, 1);
      }
    }
    if (typeof ObservadorMutacoes !== 'function' || typeof documento.querySelector !== 'function') return;
    for (const seletor of ['#pdf-grid', '#support-slot', '#support-body']) {
      const alvo = documento.querySelector(seletor);
      if (!alvo || containersCadeia.has(alvo)) continue;
      const obs = new ObservadorMutacoes(() => {
        sincronizarCadeia();
        procurarListas();
        agendar();
      });
      obs.observe(alvo, {childList: true});
      containersCadeia.set(alvo, obs);
      observadores.push(obs);
    }
  };
  const executar = () => {
    sincronizarCadeia();
    procurarListas();
    const listas = typeof documento.querySelector === 'function'
      ? ['#messages', '#sidechat-messages']
        .map((seletor) => documento.querySelector(seletor))
        .filter(Boolean)
      : [...listasLigadas];
    for (const lista of listas) ajustarLarguraMensagens(lista, plataforma, documento);
  };
  const desconectar = () => {
    for (const obs of observadores) {
      if (obs && typeof obs.disconnect === 'function') obs.disconnect();
    }
    observadores.length = 0;
    if (observadorTamanho && typeof observadorTamanho.disconnect === 'function') observadorTamanho.disconnect();
    observadorTamanho = null;
    if (quadro !== null && typeof janela.cancelAnimationFrame === 'function') janela.cancelAnimationFrame(quadro);
    quadro = null;
    agendado = false;
    listasLigadas.clear();
    containersCadeia.clear();
    filhosObservados.clear();
    tamanhosObservados.clear();
    documento.__shimLarguraMensagensCiclo = null;
  };

  if (typeof ObservadorMutacoes === 'function') {
    const obsCorpo = new ObservadorMutacoes(() => {
      sincronizarCadeia();
      procurarListas();
      agendar();
    });
    obsCorpo.observe(documento.body, {
      attributes: true, attributeFilter: ['class'], childList: true,
    });
    observadores.push(obsCorpo);
  }
  documento.__shimLarguraMensagensCiclo = {executar, desconectar};
  executar();
  registrarReal(
    'mensagensLargura',
    'ajuste de largura das listas de mensagens ligado (respiro clássico 11px da fiel; excesso acima de 11 devolvido ao padding-direito)',
  );
  return true;
}
