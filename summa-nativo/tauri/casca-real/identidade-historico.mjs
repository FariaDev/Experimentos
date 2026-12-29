// @ts-check
/* Porte de `src/history-identity.cjs` (1.5.3, #115). Ao abrir uma conversa, a
   tela mostra a cópia do disco; logo depois o `connect` entrega o histórico do
   tutor. Com a mesma identidade nas duas, o `showHistory` não remonta a lista.
   Só entra o que a tela mostra: `id`/`uuid` ficam de fora. */

/** Chaves em outra ordem dão o mesmo texto. */
const emOrdem = (/** @type {string} */ _chave, /** @type {any} */ valor) => (valor && typeof valor === 'object' && !Array.isArray(valor)
  ? Object.fromEntries(Object.entries(valor).sort(([a], [b]) => (a < b ? -1 : 1))) : valor);

/** Epoch em `timestamp`, senão data textual, como o `historyTurns` lê. */
function instante(/** @type {any} */ mensagem) {
  const numero = Number(mensagem?.timestamp);
  if (Number.isFinite(numero) && numero > 0) return numero;
  return Math.max(0, Date.parse(mensagem?.createdAt || mensagem?.created_at || '') || 0);
}

const textoDaParte = (/** @type {any} */ valor) => (Array.isArray(valor)
  ? valor.map((item) => (typeof item === 'string' ? item : String(item?.text || ''))).filter(Boolean).join('\n')
  : String(valor ?? ''));

/** @param {any} parte @returns {unknown[]} */
function parteVisivel(parte) {
  if (typeof parte === 'string') return ['text', parte];
  if (!parte || typeof parte !== 'object') return ['', String(parte ?? '')];
  const tipo = String(parte.type || '');
  if (tipo === 'text') return [tipo, String(parte.text ?? '')];
  if (tipo === 'thinking') return [tipo, String(parte.thinking ?? parte.text ?? '')];
  if (tipo === 'toolCall') {
    return [tipo, String(parte.id || ''), String(parte.name || ''), parte.argumentsTruncated === true, parte.arguments ?? {},
      parte.result === undefined ? null : String(parte.result ?? ''), parte.isError === true, Number(parte.endedAt) || 0];
  }
  if (tipo === 'toolResult') return [tipo, String(parte.toolCallId || ''), textoDaParte(parte.text ?? parte.content), parte.isError === true];
  return [tipo, parte];
}

/**
 * Mesma sessão, mesmas mensagens de exibição e mesmos cartões devolvem a mesma
 * chave; qualquer diferença de conteúdo devolve outra.
 * @param {{session?: string, messages?: any[], cards?: any[]}} historico @returns {Promise<string>}
 * @example await identidadeHistorico({session: 'a', messages: []}) === await identidadeHistorico({session: 'b', messages: []}) // false
 */
export async function identidadeHistorico({session = '', messages = [], cards = []}) {
  const cartoes = cards.filter((cartao) => typeof cartao?.id === 'string' && Number.isFinite(Number(cartao.createdAt)))
    .sort((a, b) => Number(a.createdAt) - Number(b.createdAt));
  const visiveis = messages.map((mensagem) => [String(mensagem?.role || ''), instante(mensagem), String(mensagem?.toolCallId || ''), mensagem?.isError === true,
    (Array.isArray(mensagem?.content) ? mensagem.content : [mensagem?.content ?? '']).map(parteVisivel), mensagem?.details ?? null]);
  const bytes = new TextEncoder().encode(JSON.stringify([session, visiveis, cartoes], emOrdem));
  return [...new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}
