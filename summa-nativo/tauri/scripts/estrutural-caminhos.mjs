// @ts-check
/* Emparelhamento determinístico de ocorrências de caminho entre as duas
   árvores normalizadas. O despejo pula ancestrais invisíveis (display:none,
   visibility:hidden, opacity:0) mas continua despejando os filhos, então
   dois nós distintos podem ganhar o mesmo caminho. Aqui as ocorrências
   repetidas são ordenadas pela mesma chave nos dois lados — geometria
   (`rect`) primeiro, depois identidade não geométrica (tag, texto, attrs,
   estilo) — e pareadas índice a índice; a ordenação independe da ordem do
   despejo, então ordem trocada não troca os nós. Quando as contagens de
   ocorrências diferem entre os lados, o caminho fica ambíguo: não é casado
   e vira aviso `CAMINHO-AMBIGUO` (não conta como falha). Módulo puro, sem
   I/O e sem mutar as entradas. */

/** @typedef {{caminho: string, rect: number[], tag?: string, texto?: string, attrs?: Record<string, string>, estilo?: Record<string, string>}} NoCaminho */
/** @typedef {{fiel: NoCaminho, porte: NoCaminho}} ParNoCaminho */

/**
 * Chave canônica do nó: `rect` primeiro, depois identidade não geométrica
 * com chaves de attrs/estilo ordenadas (independente da ordem de inserção).
 * @param {NoCaminho} no @returns {string}
 */
export function chaveDoNo(no) {
  const attrs = Object.entries(no.attrs || {}).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
  const estilo = Object.entries(no.estilo || {}).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
  return JSON.stringify([no.rect, no.tag || '', no.texto || '', attrs, estilo]);
}

/**
 * @param {NoCaminho[]} arvore @returns {Map<string, NoCaminho[]>}
 */
export function agruparOcorrenciasPorCaminho(arvore) {
  /** @type {Map<string, NoCaminho[]>} */
  const porCaminho = new Map();
  for (const no of arvore) {
    const lista = porCaminho.get(no.caminho);
    if (lista) lista.push(no);
    else porCaminho.set(no.caminho, [no]);
  }
  return porCaminho;
}

/**
 * @param {NoCaminho[]} lista @returns {NoCaminho[]}
 */
function ordenarOcorrencias(lista) {
  return [...lista].sort((a, b) => {
    const chaveA = chaveDoNo(a);
    const chaveB = chaveDoNo(b);
    if (chaveA < chaveB) return -1;
    if (chaveA > chaveB) return 1;
    return 0;
  });
}

/**
 * Folga padrão da contenção: a mesma tolerância de 1 px da caixa.
 * @type {number}
 */
const FOLGA_CONTENCAO = 1;

/**
 * Diz se o `rect` do filho está dentro do `rect` do pai (com folga de 1 px,
 * a mesma tolerância da caixa). Serve para identificar a qual ocorrência de
 * um contêiner repetido um filho pertence, quando o caminho não distingue.
 * @param {number[]} pai @param {number[]} filho @returns {boolean}
 */
export function rectContem(pai, filho) {
  const [px, py, pw, ph] = pai;
  const [fx, fy, fw, fh] = filho;
  return fx >= px - FOLGA_CONTENCAO && fy >= py - FOLGA_CONTENCAO
    && fx + fw <= px + pw + FOLGA_CONTENCAO && fy + fh <= py + ph + FOLGA_CONTENCAO;
}

/**
 * Casa as ocorrências de cada caminho entre fiel e porte. Caminho único é
 * casado direto; caminho repetido nos dois lados é ordenado pela chave
 * canônica e casado índice a índice; caminho repetido com contagem
 * diferente entre os lados fica ambíguo (aviso `CAMINHO-AMBIGUO`).
 * @param {unknown[]} arvoreFiel @param {unknown[]} arvorePorte
 * @returns {{pares: Map<string, ParNoCaminho[]>, avisos: string[]}}
 */
export function emparelharCaminhos(arvoreFiel, arvorePorte) {
  const porFiel = agruparOcorrenciasPorCaminho(/** @type {NoCaminho[]} */ (arvoreFiel));
  const porPorte = agruparOcorrenciasPorCaminho(/** @type {NoCaminho[]} */ (arvorePorte));
  /** @type {Map<string, ParNoCaminho[]>} */
  const pares = new Map();
  /** @type {string[]} */
  const avisos = [];
  const caminhos = [...new Set([...porFiel.keys(), ...porPorte.keys()])].sort();
  for (const caminho of caminhos) {
    const ocorrenciasFiel = porFiel.get(caminho) || [];
    const ocorrenciasPorte = porPorte.get(caminho) || [];
    if (!ocorrenciasFiel.length || !ocorrenciasPorte.length) continue;
    const repetido = ocorrenciasFiel.length > 1 || ocorrenciasPorte.length > 1;
    if (repetido && ocorrenciasFiel.length !== ocorrenciasPorte.length) {
      avisos.push(
        `CAMINHO-AMBIGUO ${caminho}: fiel=${ocorrenciasFiel.length} ocorrência(s), `
        + `porte=${ocorrenciasPorte.length} ocorrência(s); caminho repetido não é casado`,
      );
      continue;
    }
    const fielOrdenado = ordenarOcorrencias(ocorrenciasFiel);
    const porteOrdenado = ordenarOcorrencias(ocorrenciasPorte);
    pares.set(caminho, fielOrdenado.map((fiel, i) => ({fiel, porte: porteOrdenado[i]})));
  }
  return {pares, avisos};
}
