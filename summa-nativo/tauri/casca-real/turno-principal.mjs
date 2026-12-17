// @ts-check
/* Ciclo do turno da conversa principal no sidecar `<descritor>.turn` e no
   descritor, como a fiel 1.5.3: aceite grava `pendingMessages`,
   `delivery`/`nativeEstablished` e `nativeTurns`; conclusão grava a fase
   terminal e dobra `messages` no descritor, limpando o sidecar
   (`native-persistence.cjs:52-54,57-59,78-86`; `service.cjs:248,465`;
   `conversations.cjs:368-373`). `message_end` do assistente funde partes do
   mesmo `uuid` (`_rememberMessage`, service.cjs:37-46,126-140) e a página
   marcada vira mensagem própria do assistente (`_rememberMarkedImages`,
   `_attachPendingMarkedImages`, `_flushPendingMarkedImages`,
   service.cjs:97-107,146-180; marked-pages.mjs:137-145). */
import {atualizarConversaNativa} from './loja-conversa.mjs';
import {previaDaConversaNativa} from './anexos-conversa.mjs';
import {anexarMensagemPendenteTurno, escreverMetadadosTurno} from './turno-sidecar.mjs';

const TURNO_REFUSAO_HTTP = new Set([400, 401, 404, 409]);
const MARCA_PDF_RE = /^mesa-pdf-mark:(\d+):(.*)$/;
const SUFIXO_CHAMADA_MARCA = '#call=';

/** @param {unknown} status @returns {'refused' | 'uncertain'} */
export function entregaPorStatusHttp(status) {
  return TURNO_REFUSAO_HTTP.has(Number(status)) ? 'refused' : 'uncertain';
}

/** @param {any} esquerda @param {any} direita @returns {boolean} */
function mesmaParte(esquerda, direita) {
  if (esquerda === direita) return true;
  if (!esquerda || !direita || typeof esquerda !== 'object' || typeof direita !== 'object' || esquerda.type !== direita.type) return false;
  if (esquerda.type === 'toolCall') return String(esquerda.id || '') === String(direita.id || '');
  if (esquerda.type === 'toolResult') return String(esquerda.toolCallId || '') === String(direita.toolCallId || '');
  if (esquerda.type === 'text') return String(esquerda.text || '') === String(direita.text || '');
  if (esquerda.type === 'thinking') return String(esquerda.thinking ?? esquerda.text ?? '') === String(direita.thinking ?? direita.text ?? '');
  if (esquerda.type === 'image') return String(esquerda.source ?? esquerda.data ?? esquerda.attachment ?? '') === String(direita.source ?? direita.data ?? direita.attachment ?? '');
  return false;
}

/** @param {unknown} source @returns {boolean} */
function ehMarcaPdf(source) {
  return MARCA_PDF_RE.test(String(source || ''));
}

/** @param {any[]} images @param {number} at @param {string} callId */
function mensagemDeImagemMarcada(images, at, callId) {
  const chamada = typeof callId === 'string' ? callId : '';
  return {
    role: 'assistant',
    content: images.map((image) => ({
      type: 'image', data: image.data, mimeType: image.mimeType,
      source: `${String(image.source || '').replace(/#call=[^#]*$/, '')}${chamada ? `#call=${encodeURIComponent(chamada)}` : ''}`,
    })),
    ...(Number.isFinite(at) && at > 0 ? {timestamp: at} : {}),
    ...(chamada ? {toolCallId: chamada} : {}),
  };
}

/** @typedef {{nomeConversa: string, id: string, mensagens: Record<string, any>[],
 *   pendentes: Map<string, any[]>, prefixoImportado: number, previa: string}} TurnoAtivo */

/** @param {any} mensagem @returns {boolean} */
function ehMensagemDeImagemMarcada(mensagem) {
  return mensagem?.role === 'assistant' && Array.isArray(mensagem.content)
    && mensagem.content.some((/** @type {any} */ parte) => parte?.type === 'image' && ehMarcaPdf(parte.source));
}

/** `reinsertMarkedImages` fiel (marked-pages.mjs:187-219). */
export function reinserirPaginasMarcadas(servidor, anteriores) {
  const lista = Array.isArray(servidor) ? servidor.slice() : [];
  const vistas = new Set();
  const marcadas = [];
  for (const mensagem of Array.isArray(anteriores) ? anteriores : []) {
    const fontes = Array.isArray(mensagem?.content) ? mensagem.content.filter((/** @type {any} */ p) => p?.type === 'image' && ehMarcaPdf(p.source)).map((/** @type {any} */ p) => String(p.source)) : [];
    if (!fontes.length) continue;
    let chamada = typeof mensagem.toolCallId === 'string' ? mensagem.toolCallId : '';
    for (const fonte of fontes) {
      const at = fonte.lastIndexOf(SUFIXO_CHAMADA_MARCA);
      if (!chamada && at >= 0) try { chamada = decodeURIComponent(fonte.slice(at + SUFIXO_CHAMADA_MARCA.length)); } catch { chamada = ''; }
    }
    const chave = `${chamada}|${fontes.join(',')}|${chamada ? '' : (mensagem.timestamp ?? '')}`;
    if (vistas.has(chave)) continue;
    vistas.add(chave);
    marcadas.push({mensagem, chamada});
  }
  const cauda = [];
  for (const {mensagem, chamada} of marcadas) {
    const at = chamada ? lista.findLastIndex((item) => Array.isArray(item?.content) && item.content.some((parte) => parte?.type === 'toolCall' && String(parte.id ?? '') === chamada)) : -1;
    if (at < 0) cauda.push(mensagem); else lista.splice(at + 1, 0, mensagem);
  }
  lista.push(...cauda);
  return lista;
}

function inserirImagemMarcada(mensagens, marcadas, images, at, callId) {
  const chave = `${callId}|${images.map((image) => image.source).join(',')}`;
  if (marcadas.has(chave)) return false;
  marcadas.add(chave);
  let indice = Math.max(0, Math.min(at, mensagens.length));
  while (indice < mensagens.length && ehMensagemDeImagemMarcada(mensagens[indice])) indice += 1;
  mensagens.splice(indice, 0, mensagemDeImagemMarcada(images, Date.now(), callId));
  return true;
}

/** @param {TurnoAtivo} turno @param {Record<string, any>} mensagem */
function lembrarMensagem(turno, mensagem) {
  const at = mensagem.uuid ? turno.mensagens.findLastIndex((item) => item.uuid === mensagem.uuid) : -1;
  if (at < 0) { turno.mensagens.push(mensagem); return; }
  const atual = turno.mensagens[at];
  const conteudo = Array.isArray(atual.content) ? atual.content
    : typeof atual.content === 'string' && atual.content ? [{type: 'text', text: atual.content}] : [];
  if (!Array.isArray(mensagem.content)) return;
  let mudou = false;
  for (const parte of mensagem.content) {
    const conhecida = conteudo.find((/** @type {any} */ item) => mesmaParte(item, parte));
    if (!conhecida) { conteudo.push(parte); mudou = true; continue; }
    if (conhecida.type !== 'toolCall') continue;
    for (const chave of ['result', 'isError', 'endedAt']) {
      if (Object.hasOwn(parte, chave) && conhecida[chave] !== parte[chave]) { conhecida[chave] = parte[chave]; mudou = true; }
    }
  }
  if (mudou) atual.content = conteudo;
}

function anexarImagensPendentes(turno, mensagem, inserir) {
  if (!turno.pendentes.size || !Array.isArray(mensagem?.content)) return null;
  const ids = new Set(mensagem.content.filter((/** @type {any} */ parte) => parte?.type === 'toolCall')
    .map((/** @type {any} */ parte) => String(parte.id ?? '')));
  let gravacao = null;
  for (const id of ids) {
    const images = turno.pendentes.get(id);
    if (!images) continue;
    turno.pendentes.delete(id);
    const at = turno.mensagens.findLastIndex((item) => item === mensagem
      || (mensagem.uuid && item.uuid === mensagem.uuid) || (mensagem.id && item.id === mensagem.id));
    const promessa = inserir(images, at >= 0 ? at + 1 : turno.mensagens.length, id);
    if (promessa) gravacao = promessa;
  }
  return gravacao;
}

/**
 * @param {{invoke: (comando: string, args?: Record<string, unknown>) => Promise<any>}} deps
 */
export function criarTurnoPrincipal({invoke}) {
  /** @type {TurnoAtivo | null} */
  let turno = null;
  /** @type {Promise<void>} */
  let cadeia = Promise.resolve();
  let marcadas = new Set();
  let conversaDasMarcadas = '';

  /** @param {() => Promise<void>} tarefa @returns {Promise<void>} */
  function enfileirar(tarefa) {
    const vez = cadeia.then(tarefa, tarefa);
    cadeia = vez.catch(() => {});
    return vez;
  }

  /** Patch de gravação das mensagens com os três campos do `onMessages` fiel (`native-persistence.cjs:55-57`). */
  function patchDeMensagens(ativo, messages) {
    return {
      messages,
      importedPrefixLength: ativo.prefixoImportado,
      preview: previaDaConversaNativa(messages, ativo.previa),
    };
  }

  function inserirEGravar(ativo, images, at, id) {
    if (!inserirImagemMarcada(ativo.mensagens, marcadas, images, at, id)) return null;
    const patch = patchDeMensagens(ativo, ativo.mensagens.slice());
    return enfileirar(async () => { await atualizarConversaNativa(invoke, ativo.nomeConversa, patch); });
  }

  return {
    /** Aguarda as gravações do turno já enfileiradas. */
    aguardar: () => cadeia,

    /**
     * Grava agora as mensagens já recebidas do turno em voo no descritor,
     * como o `service.flush()` fiel (`service.cjs:265-273`): o lateral e a
     * exportação chamam antes de ler o descritor (`sidechat-host.cjs:33`,
     * `chat-export-host.cjs:58`) para a resposta parcial não ficar de fora
     * (#116). Sem turno ativo não toca no disco.
     * @returns {Promise<void>}
     */
    flush() {
      if (!turno) return Promise.resolve();
      const ativo = turno;
      const patch = patchDeMensagens(ativo, ativo.mensagens.slice());
      return enfileirar(async () => {
        await atualizarConversaNativa(invoke, ativo.nomeConversa, patch);
      });
    },

    /** Recria o estado do serviço como o `stopBridge` fiel: o dedupe de imagens marcadas nasce vazio (`service.cjs:77`). */
    reiniciarServico() {
      marcadas = new Set();
      conversaDasMarcadas = '';
    },

    /**
     * Aceite do envio: fala pendente, entrega aceita com estabelecimento
     * nativo e lista de turnos do motor no sidecar.
     * @param {{nomeConversa: string, id: string, fala: Record<string, any>,
     *   turnos: Array<{user: string, messageId: string}>, base?: Record<string, any>[],
     *   importedPrefixLength?: number, preview?: string}} entrada
     * @returns {Promise<void>}
     */
    aceitar(entrada) {
      const base = Array.isArray(entrada.base) ? entrada.base : [];
      if (entrada.nomeConversa !== conversaDasMarcadas) { marcadas = new Set(); conversaDasMarcadas = entrada.nomeConversa; }
      turno = {
        nomeConversa: entrada.nomeConversa,
        id: entrada.id,
        mensagens: [...base, entrada.fala],
        pendentes: new Map(),
        prefixoImportado: Number.isInteger(entrada.importedPrefixLength) && /** @type {number} */ (entrada.importedPrefixLength) >= 0
          ? /** @type {number} */ (entrada.importedPrefixLength) : 0,
        previa: typeof entrada.preview === 'string' ? entrada.preview : '',
      };
      return enfileirar(async () => {
        await anexarMensagemPendenteTurno(invoke, entrada.nomeConversa, entrada.fala);
        await escreverMetadadosTurno(invoke, entrada.nomeConversa, {
          delivery: {id: entrada.id, status: 'accepted'},
          nativeEstablished: true,
        });
        await escreverMetadadosTurno(invoke, entrada.nomeConversa, {nativeTurns: entrada.turnos});
      });
    },

    /**
     * Fase de entrega fora do aceite (recusa/incerteza antes de abrir turno).
     * @param {{nomeConversa: string, id: string, status: string}} entrega
     * @returns {Promise<void>}
     */
    registrarEntrega(entrega) {
      return enfileirar(async () => {
        await escreverMetadadosTurno(invoke, entrega.nomeConversa, {delivery: {id: entrega.id, status: entrega.status}});
      });
    },

    /**
     * Eventos do turno: `message_end` do assistente funde partes do mesmo
     * `uuid` no lugar (`_rememberMessage`), `tool_execution_end` guarda a
     * imagem marcada (`_rememberMarkedImages`) e `agent_settled` grava a fase
     * terminal e dobra as mensagens no descritor (o `turn_end` -> `flush` ->
     * `onMessages` fiel), limpando o sidecar.
     * @param {Record<string, any>} evento
     * @returns {Promise<void> | null}
     */
    aoEvento(evento) {
      if (!turno) return null;
      const ativo = turno;
      if (evento?.type === 'tool_execution_end') {
        const images = Array.isArray(evento.images) ? evento.images : [];
        const id = String(evento.toolCallId ?? evento.id ?? '');
        if (!id || !images.length) return null;
        const at = ativo.mensagens.findLastIndex((mensagem) => Array.isArray(mensagem?.content)
          && mensagem.content.some((/** @type {any} */ parte) => parte?.type === 'toolCall' && String(parte.id ?? '') === id));
        if (at >= 0) return inserirEGravar(ativo, images, at + 1, id);
        ativo.pendentes.set(id, images);
        return null;
      }
      if (evento?.type === 'message_end' && evento.message?.role === 'assistant') {
        lembrarMensagem(ativo, evento.message);
        return anexarImagensPendentes(ativo, evento.message, (images, at, id) => inserirEGravar(ativo, images, at, id));
      }
      if (evento?.type !== 'agent_settled') return null;
      for (const [id, images] of ativo.pendentes) inserirEGravar(ativo, images, ativo.mensagens.length, id);
      ativo.pendentes.clear();
      turno = null;
      const status = evento.uncertain === true ? 'uncertain' : 'settled';
      const patch = patchDeMensagens(ativo, ativo.mensagens);
      return enfileirar(async () => {
        await escreverMetadadosTurno(invoke, ativo.nomeConversa, {delivery: {id: ativo.id, status}});
        await atualizarConversaNativa(invoke, ativo.nomeConversa, patch);
      });
    },
  };
}
