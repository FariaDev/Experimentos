// @ts-check
/* Ciclo do turno da conversa principal no sidecar `<descritor>.turn` e no
   descritor, como a fiel 1.5.3: aceite grava `pendingMessages`,
   `delivery`/`nativeEstablished` e `nativeTurns`; conclusão grava a fase
   terminal e dobra `messages` no descritor, limpando o sidecar
   (`native-persistence.cjs:52-54,57-59,78-86`; `service.cjs:248,465`;
   `conversations.cjs:368-373`). */
import {atualizarConversaNativa} from './loja-conversa.mjs';
import {anexarMensagemPendenteTurno, escreverMetadadosTurno} from './turno-sidecar.mjs';

const TURNO_REFUSAO_HTTP = new Set([400, 401, 404, 409]);

/** @param {unknown} status @returns {'refused' | 'uncertain'} */
export function entregaPorStatusHttp(status) {
  return TURNO_REFUSAO_HTTP.has(Number(status)) ? 'refused' : 'uncertain';
}

/**
 * @param {{invoke: (comando: string, args?: Record<string, unknown>) => Promise<any>}} deps
 */
export function criarTurnoPrincipal({invoke}) {
  /** @type {{nomeConversa: string, id: string, fala: Record<string, any>, base: Record<string, any>[], respostas: Record<string, any>[]} | null} */
  let turno = null;
  /** @type {Promise<void>} */
  let cadeia = Promise.resolve();

  /** @param {() => Promise<void>} tarefa @returns {Promise<void>} */
  function enfileirar(tarefa) {
    const vez = cadeia.then(tarefa, tarefa);
    cadeia = vez.catch(() => {});
    return vez;
  }

  return {
    /** Aguarda as gravações do turno já enfileiradas. */
    aguardar: () => cadeia,

    /**
     * Aceite do envio: fala pendente, entrega aceita com estabelecimento
     * nativo e lista de turnos do motor no sidecar.
     * @param {{nomeConversa: string, id: string, fala: Record<string, any>,
     *   turnos: Array<{user: string, messageId: string}>, base?: Record<string, any>[]}} entrada
     * @returns {Promise<void>}
     */
    aceitar(entrada) {
      turno = {
        nomeConversa: entrada.nomeConversa,
        id: entrada.id,
        fala: entrada.fala,
        base: Array.isArray(entrada.base) ? entrada.base : [],
        respostas: [],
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
     * Eventos do turno: `message_end` do assistente entra nas mensagens;
     * `agent_settled` grava a fase terminal e dobra as mensagens no descritor
     * (o `turn_end` -> `flush` -> `onMessages` fiel), limpando o sidecar.
     * @param {Record<string, any>} evento
     * @returns {Promise<void> | null}
     */
    aoEvento(evento) {
      if (!turno) return null;
      if (evento?.type === 'message_end' && evento.message?.role === 'assistant') {
        turno.respostas.push(evento.message);
        return null;
      }
      if (evento?.type !== 'agent_settled') return null;
      const concluindo = turno;
      turno = null;
      const status = evento.uncertain === true ? 'uncertain' : 'settled';
      const messages = [...concluindo.base, concluindo.fala, ...concluindo.respostas];
      return enfileirar(async () => {
        await escreverMetadadosTurno(invoke, concluindo.nomeConversa, {delivery: {id: concluindo.id, status}});
        await atualizarConversaNativa(invoke, concluindo.nomeConversa, {messages});
      });
    },
  };
}
