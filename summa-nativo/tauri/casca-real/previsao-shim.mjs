// @ts-check
/* Medição de prévia de atividade na janela (B.8, o `publishPreview` do host
   real): o documento montado roda num iframe oculto por `srcdoc`, os
   `notifications/message` de erro/exceção e o aviso de pronto do runtime
   (`activity-page-script.mjs`) viram `{height, errors}` para a ferramenta
   `previsualizar_atividade` do MCP mesa. Sem janela (teste Node), a medição
   devolve o erro nomeado em vez de fingir altura. */

/**
 * @param {{montarDocumento: (spec: any) => string,
 *   registrarReal: (nome: string, detalhe: unknown) => void,
 *   prazoMs?: number}} deps a fiação do shim
 * @returns {{medir: (spec: any) => Promise<{previaId: string, height: number, errors: string[]}>,
 *   specDaPrevia: (previaId: string) => any}} o medidor já montado
 */
export function criarMedidorDePrevia({montarDocumento, registrarReal, prazoMs = 6000}) {
  /** @type {Map<string, any>} spec medido por previaId (a publicação relê daqui) */
  const previas = new Map();
  let contador = 0;

  /**
   * Monta o documento de medição, escuta o runtime até o pronto + uma folga
   * de registro e devolve altura e erros de console/exceção.
   * @param {any} spec o spec cru da ferramenta
   */
  async function medir(spec) {
    contador += 1;
    const previaId = `prv-${Date.now().toString(36)}-${contador}`;
    previas.set(previaId, spec);
    if (typeof document === 'undefined' || typeof window === 'undefined') {
      return {previaId, height: 0, errors: ['medição de prévia indisponível sem janela (ambiente de teste)']};
    }
    const documento = montarDocumento(spec);
    const quadro = document.createElement('iframe');
    quadro.style.cssText = 'position:fixed;left:-10000px;top:0;width:760px;height:900px;visibility:hidden;border:0';
    quadro.title = 'Prévia de atividade';
    /** @type {string[]} */
    const erros = [];
    let altura = 0;
    let pronto = false;
    /** @param {MessageEvent} evento */
    const aoReceber = (evento) => {
      if (evento.source !== quadro.contentWindow) return;
      const dados = evento.data;
      if (!dados || typeof dados !== 'object') return;
      if (dados.v === 1 && dados.type === 'ready' && dados.payload && typeof dados.payload.height === 'number') {
        altura = dados.payload.height;
        pronto = true;
      } else if (dados.v === 1 && dados.type === 'error') {
        const mensagem = String(dados.payload?.message || 'erro no artefato').slice(0, 400);
        if (!erros.includes(mensagem)) erros.push(mensagem);
      } else if (dados.jsonrpc === '2.0' && dados.method === 'notifications/message') {
        const nivel = String(dados.params?.level || '');
        if ((nivel === 'error' || nivel === 'warning') && !pronto) {
          const mensagem = String(dados.params?.data || '').slice(0, 400);
          if (mensagem && !erros.includes(mensagem)) erros.push(mensagem);
        }
      } else if (dados.jsonrpc === '2.0' && dados.method === 'ui/notifications/size-changed' && typeof dados.params?.height === 'number') {
        altura = dados.params.height;
      }
    };
    window.addEventListener('message', aoReceber);
    (document.body || document.documentElement).appendChild(quadro);
    quadro.srcdoc = documento;
    const inicio = Date.now();
    /* Espera o pronto e mais uma folga curta para os erros tardios do load
       entrarem na lista, como o settle do host Electron. */
    while (!pronto && Date.now() - inicio < prazoMs) {
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
    if (pronto) await new Promise((resolve) => setTimeout(resolve, 350));
    else erros.push(`a prévia não ficou pronta em ${prazoMs} ms`);
    window.removeEventListener('message', aoReceber);
    quadro.remove();
    registrarReal('atividadePrevia', `previaId=${previaId} altura=${altura} erros=${erros.length}`);
    return {previaId, height: Math.round(altura), errors: erros.slice(0, 12)};
  }

  return {
    medir,
    /** @param {string} previaId @returns {any} o spec medido (ou null) */
    specDaPrevia: (previaId) => previas.get(previaId) || null,
  };
}
