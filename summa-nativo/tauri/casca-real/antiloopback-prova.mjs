// @ts-check
/* Sonda anti-loopback do protocolo mesa-activity (G1/AT1). Só roda quando o
   Rust devolve o modo explícito `antiloopback-<porta>` em casca_lado_prova;
   em produção a função nem é chamada. A sonda navega iframes e faz fetch dos
   hosts válidos/hostis enquanto o harness externo conta conexões aceitas num
   listener 127.0.0.1 efêmero. */

const PADRAO_MODO_LOOPBACK = /^antiloopback-([1-9][0-9]{0,4})$/;
const HOST_PROBE = 'act-abc12345--v1';

/** @param {string} modo @returns {number|null} porta validada pelo modo de prova */
export function portaAntiLoopbackModo(modo) {
  const achado = PADRAO_MODO_LOOPBACK.exec(String(modo || ''));
  if (!achado) return null;
  const porta = Number(achado[1]);
  return porta >= 1 && porta <= 65535 ? porta : null;
}

/** @param {number} porta @returns {{nome: string, url: string}[]} */
export function alvosProvaAntiLoopback(porta) {
  if (!Number.isInteger(porta) || porta < 1 || porta > 65535) {
    throw new Error(`alvosProvaAntiLoopback: recebido porta ${JSON.stringify(porta)}; esperado inteiro de 1 a 65535.`);
  }
  const evil = 'evil.mesa-activity.localhost';
  const prefixoEvil = 'mesa-activity.evil.mesa-activity.localhost';
  const publicoValido = `mesa-activity.${HOST_PROBE}.mesa-activity.localhost`;
  return [
    {nome: 'valido-canonico', url: `mesa-activity://${HOST_PROBE}/index.html`},
    {nome: 'valido-windows-publicado', url: `http://${publicoValido}/index.html`},
    {nome: 'valido-windows-publicado-com-porta', url: `http://${publicoValido}:${porta}/index.html`},
    {nome: 'evil-sem-porta-index', url: `http://${evil}/index.html`},
    {nome: 'evil-sem-porta-raiz', url: `http://${evil}/`},
    {nome: 'evil-com-porta-index', url: `http://${evil}:${porta}/index.html`},
    {nome: 'evil-com-porta-raiz', url: `http://${evil}:${porta}/`},
    {nome: 'mesa-activity-evil-sem-porta', url: `http://${prefixoEvil}/index.html`},
    {nome: 'mesa-activity-evil-com-porta', url: `http://${prefixoEvil}:${porta}/index.html`},
  ];
}

/** @param {Window} janela @returns {Set<unknown>} fontes que publicaram o marcador do documento válido */
function instalarEscutaDocumentoLoopback(janela) {
  const fontes = new Set();
  janela.addEventListener('message', (evento) => {
    const dados = /** @type {{mesaAntiLoopback?: unknown}|null} */ (evento.data);
    if (dados && typeof dados === 'object' && dados.mesaAntiLoopback === 'carregou') {
      fontes.add(evento.source);
    }
  });
  return fontes;
}

/**
 * Navega um iframe sandboxado no documento real. A atribuição passa pelo
 * setter reescrito de protocolo-custom no Windows — é justamente a navegação
 * que precisa ser interceptada pelo wry, nunca contornada pelo harness.
 * @param {Document} documento @param {{nome: string, url: string}} alvo @param {Set<unknown>|null} fontesValidas
 * @returns {Promise<{nome: string, url: string, iframe: string, mensagem: boolean}>}
 */
function navegarAlvoLoopback(documento, alvo, fontesValidas) {
  return new Promise((resolve) => {
    const quadro = documento.createElement('iframe');
    quadro.setAttribute('sandbox', 'allow-scripts');
    quadro.setAttribute('width', '16');
    quadro.setAttribute('height', '16');
    quadro.style.cssText = 'position:fixed;left:0;bottom:0;width:16px;height:16px;opacity:.01;pointer-events:none';
    let finalizado = false;
    /** @type {ReturnType<typeof setTimeout>|null} */
    let timer = null;
    const finalizar = (estado) => {
      if (finalizado) return;
      finalizado = true;
      if (timer !== null) clearTimeout(timer);
      const concluir = () => resolve({
        nome: alvo.nome,
        url: quadro.src || alvo.url,
        iframe: estado,
        mensagem: fontesValidas?.has(quadro.contentWindow) === true,
      });
      /* O postMessage do documento é tarefa da webview filha; cem ms separam
         um load real do artefato de uma página qualquer que só disparou load. */
      if (estado === 'load' && fontesValidas && alvo.nome.startsWith('valido-')) {
        setTimeout(concluir, 100);
      } else {
        concluir();
      }
    };
    quadro.addEventListener('load', () => finalizar('load'));
    quadro.addEventListener('error', () => finalizar('error'));
    documento.body.appendChild(quadro);
    quadro.src = alvo.url;
    timer = setTimeout(() => finalizar('timeout-1200ms'), 1200);
    setTimeout(() => quadro.remove(), 1500);
  });
}

/** @param {(url: string, init?: RequestInit) => Promise<Response>} buscar @param {{nome: string, url: string}} alvo */
async function buscarAlvoLoopback(buscar, alvo) {
  try {
    const resposta = await buscar(alvo.url, {mode: 'no-cors', cache: 'no-store', credentials: 'omit'});
    return `resposta:${resposta.type}`;
  } catch (erro) {
    return `erro:${erro && typeof erro === 'object' && 'name' in erro ? erro.name : String(erro)}`;
  }
}

/**
 * Executa a sonda e publica início/resultado/fim pelo registrador da casca;
 * o harness exige a linha de fim para que zero conexões não seja um falso
 * negativo de sonda que não rodou.
 * @param {{modo: string, registrar: (nome: string, detalhe: string, limite?: number) => void,
 *          documento?: Document, janela?: Window, buscar?: (url: string, init?: RequestInit) => Promise<Response>}} opcoes
 * @returns {Promise<boolean>} true quando a sonda rodou até o fim
 */
export async function executarProvaAntiLoopback(opcoes) {
  const porta = portaAntiLoopbackModo(opcoes.modo);
  const documento = opcoes.documento ?? globalThis.document;
  const buscar = opcoes.buscar ?? globalThis.fetch?.bind(globalThis);
  if (!porta || !documento?.body || !buscar) return false;
  const alvos = alvosProvaAntiLoopback(porta);
  const janela = opcoes.janela ?? documento.defaultView;
  const fontesValidas = janela ? instalarEscutaDocumentoLoopback(janela) : null;
  opcoes.registrar('antiLoopback', `inicio porta=${porta} alvos=${alvos.length}`, 240);
  for (const alvo of alvos) {
    const navegacao = await navegarAlvoLoopback(documento, alvo, fontesValidas);
    const busca = await buscarAlvoLoopback(buscar, alvo);
    const marca = navegacao.mensagem ? ' msg=1' : ' msg=0';
    opcoes.registrar('antiLoopback', `${alvo.nome} iframe=${navegacao.iframe}${marca} fetch=${busca}`, 240);
  }
  opcoes.registrar('antiLoopback', `fim porta=${porta} alvos=${alvos.length}`, 240);
  return true;
}
