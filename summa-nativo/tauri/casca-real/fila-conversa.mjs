// @ts-check
/* Uma atualização por vez em cada conversa (descritor + `.turn`): ler, mudar e
   gravar é síncrono na fiel (`src/agents/conversations.cjs:281`); aqui o I/O é
   assíncrono e, sem fila, a última gravação apagava a anterior. */

/** @type {Map<string, Promise<unknown>>} nome do descritor → última tarefa */
const filasPorConversa = new Map();

/**
 * Roda a tarefa depois das anteriores da mesma conversa, mesmo se falharam.
 * A tarefa não pode pedir a fila da própria conversa: esperaria por si mesma.
 * @template T
 * @param {string} nome nome do descritor (`opencode-<uuid>.json`)
 * @param {() => Promise<T>} tarefa
 * @returns {Promise<T>}
 */
export function naFilaDaConversa(nome, tarefa) {
  const anterior = filasPorConversa.get(nome) || Promise.resolve();
  const vez = anterior.then(tarefa, tarefa);
  filasPorConversa.set(nome, vez);
  const soltar = () => { if (filasPorConversa.get(nome) === vez) filasPorConversa.delete(nome); };
  vez.then(soltar, soltar);
  return vez;
}
