// @ts-check
/* Critério de alinhamento (Duet 17/12): além da caixa com tolerância de
   1 px em `estrutural.mjs`, confere relações geométricas que a fiel
   1.5.3 exibe e o porte não pode perder nem por 1 px:
   - simetria das folgas de cada filho até o contêiner (esquerda = direita,
     topo = base);
   - alinhamento de bordas entre irmãos do mesmo contêiner (mesma borda
     esquerda/direita/topo/base já coincidente na fiel tem de continuar
     coincidente no porte).
   Módulo puro: recebe as duas árvores normalizadas (já casadas por
   caminho) e devolve a lista de falhas `ALINHAMENTO ...` com caminho do
   nó, relação e valores dos dois lados. Não altera as entradas. */

import {emparelharCaminhos, rectContem} from './estrutural-caminhos.mjs';

/** @typedef {{caminho: string, rect: number[]}} NoAlinhamento */
/** @typedef {{fiel: NoAlinhamento, porte: NoAlinhamento}} ParNoAlinhamento */
/** @typedef {{esquerda: number, direita: number, topo: number, base: number}} Folgas */
/** @typedef {'esquerda'|'direita'|'topo'|'base'} Borda */

/** @type {Borda[]} */
const BORDAS = ['esquerda', 'direita', 'topo', 'base'];

/**
 * Valida uma árvore recebida na fronteira do módulo.
 * @param {unknown} valor @param {string} rotulo @returns {NoAlinhamento[]}
 */
export function validarArvoreAlinhamento(valor, rotulo) {
  if (!Array.isArray(valor)) {
    throw new Error(`${rotulo}: recebido ${JSON.stringify(valor)}; esperado array de nós {caminho: string, rect: [x, y, w, h]}`);
  }
  for (const item of valor) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) {
      throw new Error(`${rotulo}: recebido ${JSON.stringify(item)}; esperado nó {caminho: string, rect: [x, y, w, h]}`);
    }
    const no = /** @type {{caminho?: unknown, rect?: unknown}} */ (item);
    if (typeof no.caminho !== 'string' || no.caminho.length === 0) {
      throw new Error(`${rotulo}: caminho recebido ${JSON.stringify(no.caminho)}; esperado string não vazia`);
    }
    const rect = no.rect;
    if (!Array.isArray(rect) || rect.length !== 4 || !rect.every((n) => typeof n === 'number' && Number.isFinite(n))) {
      throw new Error(`${rotulo}: nó ${no.caminho} rect recebido ${JSON.stringify(rect)}; esperado [x, y, largura, altura] com 4 números finitos`);
    }
  }
  return /** @type {NoAlinhamento[]} */ (valor);
}

/**
 * @param {string} caminho @returns {string} caminho do contêiner, ou '' na raiz
 */
function caminhoDoPai(caminho) {
  const separador = caminho.lastIndexOf('>');
  return separador < 0 ? '' : caminho.slice(0, separador);
}

/**
 * @param {NoAlinhamento} filho @param {NoAlinhamento} pai @returns {Folgas}
 */
function folgasDoFilho(filho, pai) {
  const [fx, fy, fw, fh] = filho.rect;
  const [px, py, pw, ph] = pai.rect;
  return {
    esquerda: fx - px,
    direita: px + pw - (fx + fw),
    topo: fy - py,
    base: py + ph - (fy + fh),
  };
}

/**
 * @param {NoAlinhamento} no @returns {Record<Borda, number>}
 */
function bordasDoNo(no) {
  const [x, y, w, h] = no.rect;
  return {esquerda: x, direita: x + w, topo: y, base: y + h};
}

/**
 * @param {NoAlinhamento} filhoFiel @param {NoAlinhamento} filhoPorte
 * @param {NoAlinhamento} paiFiel @param {NoAlinhamento} paiPorte
 * @returns {string[]}
 */
function falhasDeFolga(filhoFiel, filhoPorte, paiFiel, paiPorte) {
  const fiel = folgasDoFilho(filhoFiel, paiFiel);
  const porte = folgasDoFilho(filhoPorte, paiPorte);
  /** @type {string[]} */
  const falhas = [];
  if (fiel.esquerda === fiel.direita && porte.esquerda !== porte.direita) {
    falhas.push(`ALINHAMENTO SIMETRIA-H ${filhoFiel.caminho} (contêiner ${paiFiel.caminho}): `
      + `fiel esquerda=${fiel.esquerda} direita=${fiel.direita}; porte esquerda=${porte.esquerda} direita=${porte.direita}`);
  }
  if (fiel.topo === fiel.base && porte.topo !== porte.base) {
    falhas.push(`ALINHAMENTO SIMETRIA-V ${filhoFiel.caminho} (contêiner ${paiFiel.caminho}): `
      + `fiel topo=${fiel.topo} base=${fiel.base}; porte topo=${porte.topo} base=${porte.base}`);
  }
  return falhas;
}

/**
 * @param {NoAlinhamento} aFiel @param {NoAlinhamento} bFiel
 * @param {NoAlinhamento} aPorte @param {NoAlinhamento} bPorte
 * @param {string} caminhoContainer
 * @returns {string[]}
 */
function falhasDeIrmaos(aFiel, bFiel, aPorte, bPorte, caminhoContainer) {
  const bordasAFiel = bordasDoNo(aFiel);
  const bordasBFiel = bordasDoNo(bFiel);
  const bordasAPorte = bordasDoNo(aPorte);
  const bordasBPorte = bordasDoNo(bPorte);
  /** @type {string[]} */
  const falhas = [];
  for (const borda of BORDAS) {
    if (bordasAFiel[borda] !== bordasBFiel[borda]) continue;
    if (bordasAPorte[borda] === bordasBPorte[borda]) continue;
    falhas.push(`ALINHAMENTO BORDA-${borda.toUpperCase()} ${aFiel.caminho} x ${bFiel.caminho} `
      + `(contêiner ${caminhoContainer}): fiel=${bordasAFiel[borda]},${bordasBFiel[borda]}; porte=${bordasAPorte[borda]},${bordasBPorte[borda]}`);
  }
  return falhas;
}

/**
 * Agrupa os filhos diretos (pelo caminho) em ordem da árvore recebida.
 * @param {NoAlinhamento[]} arvore @returns {Map<string, NoAlinhamento[]>}
 */
function agruparFilhos(arvore) {
  /** @type {Map<string, NoAlinhamento[]>} */
  const porPai = new Map();
  for (const no of arvore) {
    const pai = caminhoDoPai(no.caminho);
    if (!pai) continue;
    const lista = porPai.get(pai);
    if (lista) lista.push(no);
    else porPai.set(pai, [no]);
  }
  return porPai;
}

/**
 * Resolve a ocorrência do contêiner que contém o filho quando o caminho do
 * contêiner se repete no despejo: o filho não pode estar em duas ocorrências
 * nem em nenhuma. Contêiner com ocorrência única dispensa a resolução.
 * @param {NoAlinhamento} filhoFiel
 * @param {ParNoAlinhamento[]} paresContainer
 * @returns {number} índice da ocorrência, ou -1 quando ambíguo
 */
function ocorrenciaDoContainer(filhoFiel, paresContainer) {
  if (paresContainer.length === 1) return 0;
  /** @type {number[]} */
  const candidatos = [];
  paresContainer.forEach((par, indice) => {
    if (rectContem(par.fiel.rect, filhoFiel.rect)) candidatos.push(indice);
  });
  return candidatos.length === 1 ? candidatos[0] : -1;
}

/**
 * Compara um contêiner (por ocorrência, quando o caminho se repete): folgas
 * de cada filho casado até a ocorrência que o contém e bordas entre irmãos
 * da mesma ocorrência.
 * @param {string} caminhoContainer @param {NoAlinhamento[]} filhosFiel
 * @param {Map<string, ParNoAlinhamento[]>} pares
 * @param {ParNoAlinhamento[]} paresContainer @param {Set<string>} avisos
 * @returns {string[]}
 */
function compararContainer(caminhoContainer, filhosFiel, pares, paresContainer, avisos) {
  /** @type {string[]} */
  const falhas = [];
  /** @type {ParNoAlinhamento[][]} */
  const porOcorrencia = paresContainer.map(() => []);
  for (const filhoFiel of filhosFiel) {
    const paresFilho = pares.get(filhoFiel.caminho);
    if (!paresFilho) continue;
    const parFilho = paresFilho.find((par) => par.fiel === filhoFiel);
    if (!parFilho) continue;
    const indice = ocorrenciaDoContainer(filhoFiel, paresContainer);
    if (indice < 0) {
      avisos.add(
        `CAMINHO-AMBIGUO ${filhoFiel.caminho}: contêiner ${caminhoContainer} com `
        + `${paresContainer.length} ocorrência(s) não identifica a ocorrência do filho`,
      );
      continue;
    }
    porOcorrencia[indice].push(parFilho);
  }
  paresContainer.forEach((parContainer, indice) => {
    const filhos = porOcorrencia[indice];
    for (const parFilho of filhos) {
      falhas.push(...falhasDeFolga(parFilho.fiel, parFilho.porte, parContainer.fiel, parContainer.porte));
    }
    for (let i = 0; i < filhos.length; i += 1) {
      for (let j = i + 1; j < filhos.length; j += 1) {
        falhas.push(...falhasDeIrmaos(
          filhos[i].fiel, filhos[j].fiel, filhos[i].porte, filhos[j].porte, caminhoContainer,
        ));
      }
    }
  });
  return falhas;
}

/**
 * Compara o alinhamento das duas árvores estruturais normalizadas, com as
 * ocorrências de caminho repetido casadas por `emparelharCaminhos` (ordem do
 * despejo não troca os nós). Avisos `CAMINHO-AMBIGUO` não contam como
 * ALINHAMENTO.
 * @param {unknown} fiel @param {unknown} porte
 * @returns {{falhas: string[], avisos: string[]}}
 */
export function compararAlinhamentoDetalhado(fiel, porte) {
  const arvoreFiel = validarArvoreAlinhamento(fiel, 'fiel');
  const arvorePorte = validarArvoreAlinhamento(porte, 'porte');
  const {pares, avisos} = emparelharCaminhos(arvoreFiel, arvorePorte);
  const avisosVistos = new Set(avisos);
  /** @type {string[]} */
  const falhas = [];
  for (const [caminhoContainer, filhosFiel] of agruparFilhos(arvoreFiel)) {
    const paresContainer = pares.get(caminhoContainer);
    if (!paresContainer) continue;
    falhas.push(...compararContainer(caminhoContainer, filhosFiel, pares, paresContainer, avisosVistos));
  }
  return {falhas, avisos: [...avisosVistos]};
}

/**
 * Compara o alinhamento das duas árvores estruturais normalizadas.
 * @param {unknown} fiel @param {unknown} porte
 * @returns {string[]} falhas `ALINHAMENTO ...`; vazio quando as relações da fiel se mantêm no porte
 */
export function compararAlinhamento(fiel, porte) {
  return compararAlinhamentoDetalhado(fiel, porte).falhas;
}
