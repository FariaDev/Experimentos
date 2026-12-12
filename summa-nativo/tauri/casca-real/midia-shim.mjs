// @ts-check
/* Mídia local do histórico/conversa (R8 da revisão geral B.11): os dois
   métodos reais do preload fiel sobre os comandos `casca_midia_*` —
   `readImage` (asset sob a raiz isolada → `{name, dataUrl}` ou `null`,
   nunca lança, como o canal `read-image` de `desk/pdf-host.cjs`) e
   `historyMediaRead` (id opaco `hm-<32 hex>` → entrada do registro,
   recusando malformado antes do invoke, como o preload fiel faz em
   `desk/preload.cjs`). A validação de disco mora no Rust (`midia.rs`);
   aqui ficam só a forma do id e o log REAL, no padrão dos irmãos. */

const HISTORY_MEDIA_ID = /^hm-[0-9a-f]{32}$/;
const MAX_ID_CHARS = 80;

/**
 * Valida o id opaco do marcador; lança com o recebido e o esperado.
 * @param {unknown} id
 * @returns {string}
 * @example validarIdMidiaHistorico('hm-0123456789abcdef0123456789abcdef')
 */
export function validarIdMidiaHistorico(id) {
  if (typeof id !== 'string' || id.length > MAX_ID_CHARS || !HISTORY_MEDIA_ID.test(id)) {
    throw new Error(`mídia do histórico inválida: recebido ${JSON.stringify(id)}; esperado "hm-<32 hex>".`);
  }
  return id;
}

/**
 * Métodos `desk.readImage`/`desk.historyMediaRead` do porte.
 * @param {{invoke: (comando: string, args: any) => Promise<any>,
 *   registrarReal: (nome: string, detalhe: any) => void,
 *   dirCasca: () => string}} deps
 * @returns {{readImage: (caminho: any) => Promise<any>,
 *   historyMediaRead: (id: any) => Promise<any>}}
 * @example const midia = criarMetodosMidia({invoke, registrarReal, dirCasca})
 */
export function criarMetodosMidia({invoke, registrarReal, dirCasca}) {
  return {
    readImage: async (caminho) => {
      if (typeof caminho !== 'string') return null;
      registrarReal('readImage', caminho);
      return await invoke('casca_midia_imagem_ler', {dirCasca: dirCasca(), caminho});
    },
    historyMediaRead: async (id) => {
      const validado = validarIdMidiaHistorico(id);
      registrarReal('historyMediaRead', validado);
      return await invoke('casca_midia_historico_ler', {dirCasca: dirCasca(), id: validado});
    },
  };
}
