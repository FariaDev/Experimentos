// @ts-check
/* Tutor da casca (Etapa B.3): tradução pura dos quadros SSE do
   `opencode serve` para o vocabulário Pi que o renderer real consome —
   o subconjunto de `opencode-events.cjs` (leitor) + `agent-service-events`
   (tradução) + `opencode-delivery.cjs` (abertura do turno) que um turno de
   texto exercita, contra o fake local do mesmo protocolo. Sem I/O e sem
   Tauri: o transporte é do Rust (`src-tauri/src/tutor.rs`) e a fiação
   `desk.*` mora no `shim-boot.mjs`; este módulo é testável em Node contra
   o fake servindo de verdade.

   Fora do subconjunto (DECISÃO no RESULTADO-B3): ferramentas e o diário
   delas, permissões/diálogos, compactação por SSE, `message.part.*` de
   versões antigas e a recusa de modelo por `session.error` detalhada —
   tipo fora daqui é ignorado e contado para o shim logar nomeado. */

/** Descritor local da conversa B.3 (o papel do arquivo da conversa). */
export const DESCRITOR_TUTOR = 'summa-nativo-b3';
/** Id da sessão no servidor falso (fixo: o fake é idempotente pelo id). */
export const SESSAO_TUTOR = 'ses_sumnativo-b3';

/**
 * Capacidades do OpenCode com catálogo lido (`agentcaps.core`:
 * `opencodeControlCaps(true, esforço)`), menos o `retryLastTurn` do
 * transporte — o revert dele é maquinaria do host, fora da B.3.
 * @param {boolean} esforco se o modelo escolhido tem variantes de esforço
 * @returns {Record<string, boolean>} capacidades para `connect`/`getConfig`
 */
export function capacidadesTutor(esforco) {
  return {
    images: true, permissions: true, steer: true, compact: true,
    autoCompaction: false, modelSelection: true, effort: esforco === true,
    reviewDraft: true, commands: true, geogebra: true, quiz: true,
    contextUsage: true, retryLastTurn: false,
  };
}

/** @type {(v: unknown) => v is Record<string, unknown>} */
const ehObjeto = (v) => !!v && typeof v === 'object' && !Array.isArray(v);

/** @param {unknown} v @returns {boolean} preço provado zero (entrada e saída) */
function custoZeroProvado(v) {
  return ehObjeto(v) && v.input === 0 && v.output === 0;
}

/**
 * O `catalogModels` do host real sobre o payload de `GET /api/model`:
 * `{id, providerID, name, variants, cost, limit, capabilities}` do fio para
 * `{provider, id, name, variants, cost?, contextWindow?, input?, reasoning?}`
 * que o seletor consome — mesmos tetos (200 modelos, variante ≤ 24).
 * @param {unknown} payload resposta do servidor (envelope `{data}` ou lista)
 * @returns {Array<Record<string, unknown>>} catálogo limpo, sem duplicar chave
 */
export function catalogoDoServe(payload) {
  const lista = Array.isArray(payload)
    ? payload
    : ehObjeto(payload) && Array.isArray(payload.data) ? payload.data : [];
  const vistos = new Set();
  const saida = [];
  for (const bruto of lista.slice(0, 200)) {
    if (!ehObjeto(bruto)) continue;
    const provider = typeof bruto.providerID === 'string' ? bruto.providerID.trim() : '';
    const id = typeof bruto.id === 'string' && bruto.id.trim()
      ? bruto.id.trim()
      : typeof bruto.modelID === 'string' ? bruto.modelID.trim() : '';
    if (!provider || provider.length > 100 || !id || id.length > 200) continue;
    const chave = `${provider}/${id}`;
    if (vistos.has(chave)) continue;
    vistos.add(chave);
    const name = typeof bruto.name === 'string' && bruto.name.trim()
      ? bruto.name.trim().slice(0, 200) : id;
    const variantes = [];
    for (const item of Array.isArray(bruto.variants) ? bruto.variants : []) {
      const vid = ehObjeto(item) && typeof item.id === 'string' ? item.id.trim()
        : typeof item === 'string' ? item.trim() : '';
      if (!vid || vid.length > 24 || variantes.includes(vid)) continue;
      variantes.push(vid);
      if (variantes.length >= 32) break;
    }
    /** @type {Record<string, unknown>} */
    const modelo = {provider, id, name, variants: variantes};
    const faixa = Array.isArray(bruto.cost) ? bruto.cost[0] : bruto.cost;
    if (ehObjeto(faixa) && typeof faixa.input === 'number' && typeof faixa.output === 'number') {
      modelo.cost = {input: faixa.input, output: faixa.output};
    }
    const limite = ehObjeto(bruto.limit) ? bruto.limit.context : null;
    if (typeof limite === 'number' && Number.isFinite(limite) && limite > 0) {
      modelo.contextWindow = limite;
    }
    const caps = ehObjeto(bruto.capabilities) ? bruto.capabilities.input : null;
    if (Array.isArray(caps)) {
      const kinds = caps.filter((k) => typeof k === 'string' && k).slice(0, 8);
      if (kinds.length) modelo.input = kinds;
    }
    if (variantes.length) modelo.reasoning = true;
    saida.push(modelo);
  }
  return saida;
}

/**
 * A marca de grátis do `annotate` do host real, no subconjunto do fake: o
 * Zen (`opencode`) com custo zero provado é grátis; o OpenRouter vale pelo
 * custo zero e o sufixo `:free`. A política e a cauda de frases vêm da
 * tabela do Zen no host completo — aqui ficam vazias (DECISÃO B.3).
 * @param {Array<Record<string, unknown>>} modelos catálogo limpo
 * @returns {Array<Record<string, unknown>>} catálogo com `free` onde cabe
 */
export function anotarModelos(modelos) {
  return modelos.map((modelo) => {
    const zerado = custoZeroProvado(modelo.cost);
    if (modelo.provider === 'opencode') {
      return {...modelo, free: {is: zerado, policy: '', tail: []}};
    }
    if (modelo.provider === 'openrouter' && zerado && String(modelo.id).endsWith(':free')) {
      return {...modelo, free: {is: true, policy: '', tail: []}};
    }
    return modelo;
  });
}

/**
 * O modelo do fio (`{providerID, id}` ou `"provider/id"`) nos campos que o
 * `message_end` carrega — o `modelFields` do histórico do host real.
 * @param {unknown} bruto modelo como o servidor o manda
 * @returns {{model: string, modelName: string} | null}
 */
function camposModelo(bruto) {
  let completo = '';
  if (typeof bruto === 'string') completo = bruto.trim();
  else if (ehObjeto(bruto)) {
    const provedor = String(bruto.providerID || bruto.provider || '').trim();
    const id = String(bruto.id || bruto.modelID || '').trim();
    completo = provedor && id ? `${provedor}/${id}` : id;
  }
  if (!completo) return null;
  completo = completo.slice(0, 400);
  const corte = completo.indexOf('/');
  const modelName = corte > 0 && corte < completo.length - 1 ? completo.slice(corte + 1) : completo;
  return {model: completo, modelName};
}

/**
 * O medidor de contexto (`opencode-usage.cjs`): tokens da última mensagem
 * do assistente com `tokens` na página nova-primeiro (input + output +
 * reasoning + cache), contra o `limit.context` do modelo dela no catálogo.
 * Compactação concluída antes dela desqualifica o trecho. Sem número real,
 * `null` — o medidor some em vez de inventar.
 * @param {unknown} mensagensPayload `GET /api/session/:id/message?order=desc`
 * @param {unknown} catalogoPayload `GET /api/model` cru do fio
 * @returns {{tokens: number, contextWindow: number, percent: number} | null}
 */
export function usoDeContexto(mensagensPayload, catalogoPayload) {
  const lista = Array.isArray(mensagensPayload)
    ? mensagensPayload
    : ehObjeto(mensagensPayload) && Array.isArray(mensagensPayload.data)
      ? mensagensPayload.data : [];
  /** @type {Record<string, unknown> | null} */
  let alvo = null;
  for (const msg of lista) {
    if (!ehObjeto(msg)) continue;
    if (msg.type === 'compaction' && msg.status === 'completed') return null;
    if (msg.type === 'assistant' && msg.tokens !== undefined) { alvo = msg; break; }
  }
  if (!alvo || !ehObjeto(alvo.model) || !ehObjeto(alvo.tokens) || !ehObjeto(alvo.tokens.cache)) return null;
  const partes = [alvo.tokens.input, alvo.tokens.output, alvo.tokens.reasoning, alvo.tokens.cache.read, alvo.tokens.cache.write];
  if (!partes.every((p) => typeof p === 'number' && Number.isFinite(p))) return null;
  const tokens = partes.reduce((soma, p) => soma + /** @type {number} */ (p), 0);
  if (tokens <= 0) return null;
  const catalogo = Array.isArray(catalogoPayload)
    ? catalogoPayload
    : ehObjeto(catalogoPayload) && Array.isArray(catalogoPayload.data) ? catalogoPayload.data : [];
  const modelo = catalogo.find((m) => ehObjeto(m)
    && m.providerID === alvo.model.providerID && m.id === alvo.model.id);
  const teto = ehObjeto(modelo) && ehObjeto(modelo.limit) ? modelo.limit.context : null;
  if (typeof teto !== 'number' || !Number.isFinite(teto) || teto <= 0) return null;
  return {tokens, contextWindow: teto, percent: Math.round(tokens / teto * 100)};
}

/**
 * Cria o tradutor de UM turno de texto: recebe os quadros SSE crus do
 * servidor e emite os eventos Pi da janela, na ordem do host real —
 * `agent_start` na abertura (aceite do prompt), deltas de texto como
 * `message_update`, `message_end` no fecho do passo e `agent_settled` no
 * desfecho da execução. Quadro que chegar antes do aceite fica na fila e
 * sai depois do `agent_start`, como a entrega sincroniza no host real.
 * @param {{emitir: (evento: Record<string, unknown>) => void, conversationId: string,
 *   agora?: () => number, aoIgnorar?: (tipo: string) => void}} deps a saída de eventos
 * @returns {{aguardarAceite: () => void, abrirTurno: (runId: string) => void,
 *   recusar: () => void, receberSse: (tipo: string, dados: Record<string, unknown>) => void,
 *   fecharSse: () => void, ocupado: () => boolean}}
 */
export function criarTradutorTutor({emitir, conversationId, agora = () => Date.now(), aoIgnorar = () => {}}) {
  /** @type {Map<string, {text: string, thinking: string, startedAt: number}>} */
  const partes = new Map();
  /** @type {Set<string>} */
  const iniciadas = new Set();
  /** @type {Map<string, {model: string, modelName: string}>} */
  const modelos = new Map();
  /** @type {Array<[string, Record<string, unknown>]>} */
  const fila = [];
  let bloqueado = false;
  let aberto = false;
  let runId = '';
  let mensagemCorrente = '';

  /** @param {string} id @returns {{text: string, thinking: string, startedAt: number}} */
  function entradaDe(id) {
    let entrada = partes.get(id);
    if (!entrada) {
      entrada = {text: '', thinking: '', startedAt: agora()};
      partes.set(id, entrada);
    }
    return entrada;
  }

  /** @param {Record<string, unknown>} payload o evento Pi já montado */
  function emitirPi(payload) {
    emitir({conversationId, runId, ...payload});
  }

  function fecharPartes() {
    for (const [id, entrada] of partes) {
      partes.delete(id);
      iniciadas.delete(id);
      const modelo = modelos.get(id);
      modelos.delete(id);
      if (!entrada.text.trim() && !entrada.thinking.trim()) continue;
      /** @type {Array<Record<string, unknown>>} */
      const conteudo = [];
      if (entrada.thinking) conteudo.push({type: 'thinking', thinking: entrada.thinking});
      if (entrada.text) conteudo.push({type: 'text', text: entrada.text});
      const indexes = conteudo.map((parte, at) => parte.type === 'text' ? 0 : at);
      emitirPi({
        type: 'message_end',
        message: {
          role: 'assistant', id, uuid: id, content: conteudo, contentIndexes: indexes,
          timestamp: entrada.startedAt, ...(modelo || {}),
        },
      });
    }
  }

  /** @param {{cancelled?: boolean, isError?: boolean, uncertain?: boolean}} fim */
  function liquidar(fim) {
    if (!aberto) return;
    fecharPartes();
    aberto = false;
    emitirPi({type: 'agent_settled', cancelled: fim.cancelled === true, isError: fim.isError === true, uncertain: fim.uncertain === true});
  }

  /** @param {Record<string, unknown>} dados o miolo do quadro SSE */
  function lembrarModelo(dados) {
    const id = String(dados.assistantMessageID || mensagemCorrente || '');
    const campos = camposModelo(dados.model);
    if (!id || !campos) return;
    if (modelos.size >= 64) modelos.delete(/** @type {string} */ (modelos.keys().next().value));
    modelos.set(id, campos);
  }

  /**
   * Um delta de texto/pensamento: abre a mensagem na primeira linha (fechando
   * a anterior, como o leitor real) e repassa como `message_update`.
   * @param {Record<string, unknown>} dados @param {'text' | 'thinking'} tipo
   */
  function deltaDe(dados, tipo) {
    const delta = typeof dados.delta === 'string' ? dados.delta : '';
    if (!delta) return;
    const id = String(dados.assistantMessageID || '');
    if (id) mensagemCorrente = id;
    if (id && !iniciadas.has(id)) {
      fecharPartes();
      iniciadas.add(id);
      emitirPi({type: 'message_start', message: {role: 'assistant', id}});
    }
    const entrada = entradaDe(id);
    if (tipo === 'text') entrada.text += delta;
    else entrada.thinking += delta;
    emitirPi({
      type: 'message_update',
      assistantMessageEvent: {
        type: tipo === 'text' ? 'text_delta' : 'thinking_delta', delta,
        ...(id ? {messageId: id} : {}), ...(tipo === 'text' ? {contentIndex: 0} : {}),
      },
    });
  }

  /**
   * O `ended` traz o texto inteiro: se os deltas já formam o prefixo, só o
   * sufixo segue; texto divergente substitui em silêncio (o fecho entrega).
   * @param {Record<string, unknown>} dados @param {'text' | 'thinking'} tipo
   */
  function fimDeTexto(dados, tipo) {
    const completo = typeof dados.text === 'string' ? dados.text : '';
    if (!completo) return;
    const id = String(dados.assistantMessageID || '');
    if (id) mensagemCorrente = id;
    const entrada = entradaDe(id);
    const atual = tipo === 'text' ? entrada.text : entrada.thinking;
    if (completo === atual) return;
    if (!atual || completo.startsWith(atual)) {
      deltaDe({...dados, delta: completo.slice(atual.length)}, tipo);
      return;
    }
    if (tipo === 'text') entrada.text = completo;
    else entrada.thinking = completo;
  }

  /** @param {string} tipo @param {Record<string, unknown>} dados */
  function tratar(tipo, dados) {
    if (tipo === 'session.step.started') { lembrarModelo(dados); return; }
    if (tipo === 'session.text.delta') return deltaDe(dados, 'text');
    if (tipo === 'session.reasoning.delta') return deltaDe(dados, 'thinking');
    if (tipo === 'session.text.ended') return fimDeTexto(dados, 'text');
    if (tipo === 'session.reasoning.ended') return fimDeTexto(dados, 'thinking');
    if (tipo === 'session.step.ended') return fecharPartes();
    if (tipo === 'session.execution.succeeded') return liquidar({});
    if (tipo === 'session.execution.interrupted') return liquidar({cancelled: true});
    if (tipo === 'session.execution.failed' || tipo === 'session.error') {
      if (aberto) {
        emitirPi({type: 'desk_error', message: 'O tutor não conseguiu concluir a resposta.', fatal: false});
      }
      return liquidar({isError: true});
    }
    if (tipo === 'session.idle') return liquidar({});
    if (tipo === 'message.updated') {
      const info = ehObjeto(dados.info) ? dados.info : dados;
      const campos = camposModelo(info.model);
      const id = String(info.id || '');
      if (id && campos) modelos.set(id, campos);
      return;
    }
    aoIgnorar(tipo);
  }

  return {
    aguardarAceite() { bloqueado = true; },
    /** @param {string} novoRunId o id da fala do aluno no servidor (o runId) */
    abrirTurno(novoRunId) {
      runId = String(novoRunId || '');
      aberto = true;
      bloqueado = false;
      emitirPi({type: 'agent_start'});
      while (fila.length) {
        const [tipo, dados] = /** @type {[string, Record<string, unknown>]} */ (fila.shift());
        tratar(tipo, dados);
      }
    },
    /** O POST foi recusado: solta a fila sem abrir turno nenhum. */
    recusar() {
      bloqueado = false;
      fila.length = 0;
    },
    /** @param {string} tipo @param {Record<string, unknown>} dados */
    receberSse(tipo, dados) {
      if (bloqueado) { fila.push([tipo, dados]); return; }
      tratar(tipo, dados);
    },
    fecharSse() {
      fila.length = 0;
      bloqueado = false;
      liquidar({uncertain: true});
    },
    ocupado() { return aberto; },
  };
}

