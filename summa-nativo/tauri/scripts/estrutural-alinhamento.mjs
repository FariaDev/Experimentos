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

/** @typedef {{caminho: string, rect: number[], rectF?: number[]}} NoAlinhamento */
/** @typedef {{fiel: NoAlinhamento, porte: NoAlinhamento}} ParNoAlinhamento */
/** @typedef {{esquerda: number, direita: number, topo: number, base: number}} Folgas */
/** @typedef {'esquerda'|'direita'|'topo'|'base'} Borda */

/** @type {Borda[]} */
const BORDAS = ['esquerda', 'direita', 'topo', 'base'];

/**
 * @param {unknown} rect @returns {boolean}
 */
function rectValido(rect) {
  return Array.isArray(rect) && rect.length === 4
    && rect.every((n) => typeof n === 'number' && Number.isFinite(n));
}

/**
 * Arredonda para centésimos (2 casas) e normaliza -0 em 0: o `rectF` do
 * despejo já vem com 2 casas, mas somas/subtrações binárias podem deixar
 * resíduo (ex.: 9.999999999999998) que atrapalharia a igualdade exata.
 * @param {number} n @returns {number}
 */
function centesimo(n) {
  const arredondado = Math.round(n * 100) / 100;
  return arredondado === 0 ? 0 : arredondado;
}

/**
 * @param {NoAlinhamento} no @returns {boolean}
 */
function temRectF(no) {
  return rectValido(no.rectF);
}

/**
 * @param {NoAlinhamento} no @param {boolean} usarFloat @returns {number[]}
 */
function retanguloDoNo(no, usarFloat) {
  return usarFloat && temRectF(no) ? /** @type {number[]} */ (no.rectF) : no.rect;
}

/**
 * @param {number} valor @param {boolean} usarFloat @returns {string}
 */
function formatarValor(valor, usarFloat) {
  return usarFloat ? valor.toFixed(2) : String(valor);
}

/**
 * Diferença medida em px entre a assimetria/desalinhamento do porte e o da
 * fiel: | |porteA - porteB| - |fielA - fielB| |. Só entra no texto quando os
 * dois lados têm `rectF`; sem `rectF` a mensagem continua a inteira antiga.
 * @param {number[]} parFiel @param {number[]} parPorte @returns {number}
 */
function deltaMedido(parFiel, parPorte) {
  return centesimo(Math.abs(
    Math.abs(parPorte[0] - parPorte[1]) - Math.abs(parFiel[0] - parFiel[1]),
  ));
}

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
    if (!rectValido(rect)) {
      throw new Error(`${rotulo}: nó ${no.caminho} rect recebido ${JSON.stringify(rect)}; esperado [x, y, largura, altura] com 4 números finitos`);
    }
    const rectF = /** @type {{rectF?: unknown}} */ (item).rectF;
    if (rectF !== undefined && !rectValido(rectF)) {
      throw new Error(`${rotulo}: nó ${no.caminho} rectF recebido ${JSON.stringify(rectF)}; esperado [x, y, largura, altura] com 4 números finitos`);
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
 * @param {NoAlinhamento} filho @param {NoAlinhamento} pai @param {boolean} usarFloat @returns {Folgas}
 */
function folgasDoFilho(filho, pai, usarFloat) {
  const [fx, fy, fw, fh] = retanguloDoNo(filho, usarFloat);
  const [px, py, pw, ph] = retanguloDoNo(pai, usarFloat);
  /** @type {(n: number) => number} */
  const ajustar = usarFloat ? centesimo : (n) => n;
  return {
    esquerda: ajustar(fx - px),
    direita: ajustar(px + pw - (fx + fw)),
    topo: ajustar(fy - py),
    base: ajustar(py + ph - (fy + fh)),
  };
}

/**
 * @param {NoAlinhamento} no @param {boolean} usarFloat @returns {Record<Borda, number>}
 */
function bordasDoNo(no, usarFloat) {
  const [x, y, w, h] = retanguloDoNo(no, usarFloat);
  /** @type {(n: number) => number} */
  const ajustar = usarFloat ? centesimo : (n) => n;
  return {esquerda: ajustar(x), direita: ajustar(x + w), topo: ajustar(y), base: ajustar(y + h)};
}

/**
 * @param {NoAlinhamento} filhoFiel @param {NoAlinhamento} filhoPorte
 * @param {NoAlinhamento} paiFiel @param {NoAlinhamento} paiPorte
 * @returns {string[]}
 */
function falhasDeFolga(filhoFiel, filhoPorte, paiFiel, paiPorte) {
  const usarFloat = temRectF(filhoFiel) && temRectF(filhoPorte)
    && temRectF(paiFiel) && temRectF(paiPorte);
  const fiel = folgasDoFilho(filhoFiel, paiFiel, usarFloat);
  const porte = folgasDoFilho(filhoPorte, paiPorte, usarFloat);
  /** @type {string[]} */
  const falhas = [];
  const fmt = (/** @type {number} */ valor) => formatarValor(valor, usarFloat);
  const delta = (/** @type {number[]} */ parFiel, /** @type {number[]} */ parPorte) => (
    usarFloat ? `; delta=${formatarValor(deltaMedido(parFiel, parPorte), true)}` : ''
  );
  if (fiel.esquerda === fiel.direita && porte.esquerda !== porte.direita) {
    falhas.push(`ALINHAMENTO SIMETRIA-H ${filhoFiel.caminho} (contêiner ${paiFiel.caminho}): `
      + `fiel esquerda=${fmt(fiel.esquerda)} direita=${fmt(fiel.direita)}; `
      + `porte esquerda=${fmt(porte.esquerda)} direita=${fmt(porte.direita)}`
      + delta([fiel.esquerda, fiel.direita], [porte.esquerda, porte.direita]));
  }
  if (fiel.topo === fiel.base && porte.topo !== porte.base) {
    falhas.push(`ALINHAMENTO SIMETRIA-V ${filhoFiel.caminho} (contêiner ${paiFiel.caminho}): `
      + `fiel topo=${fmt(fiel.topo)} base=${fmt(fiel.base)}; `
      + `porte topo=${fmt(porte.topo)} base=${fmt(porte.base)}`
      + delta([fiel.topo, fiel.base], [porte.topo, porte.base]));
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
  const usarFloat = temRectF(aFiel) && temRectF(bFiel) && temRectF(aPorte) && temRectF(bPorte);
  const bordasAFiel = bordasDoNo(aFiel, usarFloat);
  const bordasBFiel = bordasDoNo(bFiel, usarFloat);
  const bordasAPorte = bordasDoNo(aPorte, usarFloat);
  const bordasBPorte = bordasDoNo(bPorte, usarFloat);
  /** @type {string[]} */
  const falhas = [];
  const fmt = (/** @type {number} */ valor) => formatarValor(valor, usarFloat);
  for (const borda of BORDAS) {
    if (bordasAFiel[borda] !== bordasBFiel[borda]) continue;
    if (bordasAPorte[borda] === bordasBPorte[borda]) continue;
    const delta = usarFloat
      ? `; delta=${formatarValor(deltaMedido(
        [bordasAFiel[borda], bordasBFiel[borda]],
        [bordasAPorte[borda], bordasBPorte[borda]],
      ), true)}`
      : '';
    falhas.push(`ALINHAMENTO BORDA-${borda.toUpperCase()} ${aFiel.caminho} x ${bFiel.caminho} `
      + `(contêiner ${caminhoContainer}): fiel=${fmt(bordasAFiel[borda])},${fmt(bordasBFiel[borda])}; `
      + `porte=${fmt(bordasAPorte[borda])},${fmt(bordasBPorte[borda])}${delta}`);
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
    const usarFloat = temRectF(par.fiel) && temRectF(filhoFiel);
    const rectPai = retanguloDoNo(par.fiel, usarFloat);
    const rectFilho = retanguloDoNo(filhoFiel, usarFloat);
    if (rectContem(rectPai, rectFilho)) candidatos.push(indice);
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
