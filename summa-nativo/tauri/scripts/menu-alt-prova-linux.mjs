// @ts-check
/* Módulo puro da prova ao vivo do menu Alt (B.11 N36) no CI Linux/Xvfb:
   interpreta a saída do `xwininfo` e decide, pela geometria observável do
   filho de conteúdo (WebKit abaixo da barra), se a barra nasceu oculta,
   mostrou no Alt isolado, escondeu de novo, não mostrou em Alt+X e
   escondeu no clique no conteúdo ou na perda de foco. Espelha o
   `autoHideMenuBar` da 1.5.3 (`desk-menu.cjs:122`, `main.cjs:181`,
   `sidechat-window-host.cjs:121,198`). Não lança o app nem toca em disco:
   a prova usa estes predicados e um teste Node fixa o cálculo. */

/** Tolerância em px da medida (as allocations do GTK são inteiras; 1 px
 * cobre arredondamento de cliente/servidor entre leituras). */
export const TOLERANCIA_PX = 1;

/** Altura mínima da barra visível que a geometria do conteúdo precisa
 * acusar (a barra GTK mede ~24–32 px; 8 px separa oculta de visível sem
 * depender do tema do runner). */
export const ALTURA_MINIMA_BARRA = 8;

/** Razão mínima entre a largura/altura do conteúdo e a da janela para
 * escolher o filho WebKit entre janelas auxiliares do X11. */
export const LARGURA_MINIMA_CONTEUDO = 0.6;
export const ALTURA_MINIMA_CONTEUDO = 0.35;

/** Os seis passos exigidos do `autoHideMenuBar` na janela provada. */
export const PASSOS_MENU_ALT = Object.freeze([
  'barra oculta ao nascer',
  'Alt solto mostra',
  'Alt de novo esconde',
  'Alt+outra tecla não mostra',
  'com a barra visível, clique no conteúdo esconde',
  'com a barra visível, perda de foco esconde',
]);

/** @typedef {{x: number, y: number, width: number, height: number}} Retangulo */
/** @typedef {{id?: string, x: number, y: number, width: number, height: number, mapState?: string}} GeometriaX */
/** @typedef {{id: string, x: number, y: number, width: number, height: number, topoRelativo: number, altura: number, largura: number, area: number}} MedidaConteudo */
/** @typedef {{deltaAltura: number, deltaTopo: number, alturaBarra: number}} DiferencaBarra */

/**
 * Normaliza um id X11 (hex `0x...` ou decimal do xdotool) para o mesmo
 * formato canônico `0x...` minúsculo, para comparar saídas das duas ferramentas.
 * @param {unknown} valor
 * @returns {string}
 */
export function normalizarIdX11(valor) {
  const texto = String(valor ?? '').trim().toLowerCase();
  if (!/^(0x[0-9a-f]+|\d+)$/.test(texto)) return texto;
  return `0x${BigInt(texto).toString(16)}`;
}

/**
 * Lê a saída de `xwininfo -id <janela>` (Absolute upper-left X/Y, Width,
 * Height e Map State), com erro nomeado recebido × esperado.
 * @param {string} texto
 * @param {string} [id]
 * @returns {{x: number, y: number, width: number, height: number, mapState: string}}
 */
export function interpretarGeometriaXwininfo(texto, id = '?') {
  const bruto = String(texto ?? '');
  /** @param {RegExp} re @param {string} campo @returns {number} */
  const numero = (re, campo) => {
    const achado = re.exec(bruto);
    if (!achado) {
      throw new Error(`prova-dois-monitores-linux: xwininfo -id ${id} recebido sem ${campo} (${JSON.stringify(bruto.slice(0, 200))}); esperado saída completa do xwininfo.`);
    }
    return Number(achado[1]);
  };
  return {
    x: numero(/Absolute upper-left X:\s+(-?\d+)/, 'Absolute upper-left X'),
    y: numero(/Absolute upper-left Y:\s+(-?\d+)/, 'Absolute upper-left Y'),
    width: numero(/^\s*Width:\s+(\d+)/m, 'Width'),
    height: numero(/^\s*Height:\s+(\d+)/m, 'Height'),
    mapState: /Map State:\s+(\S+)/.exec(bruto)?.[1] ?? 'desconhecido',
  };
}

/**
 * Extrai os ids dos descendentes listados por `xwininfo -tree -id <raiz>`
 * (linhas `0x... (has no name): ...`), sem repetir nem incluir a raiz.
 * @param {string} texto
 * @param {string} idRaiz
 * @returns {string[]}
 */
export function interpretarIdsXwininfoTree(texto, idRaiz) {
  const raiz = normalizarIdX11(idRaiz);
  /** @type {string[]} */
  const ids = [];
  for (const linha of String(texto ?? '').split('\n')) {
    const achado = /^\s*(0x[0-9a-f]+)\s+/i.exec(linha);
    if (!achado) continue;
    const id = normalizarIdX11(achado[1]);
    if (id === raiz || ids.includes(id)) continue;
    ids.push(id);
  }
  return ids;
}

/**
 * Escolhe, entre as janelas filhas lidas, a janela de conteúdo (WebKit):
 * visível, com largura ao menos 60% e altura ao menos 35% da toplevel, e
 * de maior área. A geometria vem em coordenadas absolutas do X; a medida
 * devolve o topo do conteúdo relativo à toplevel e a altura observável.
 * @param {GeometriaX & {id: string}} janela
 * @param {Array<GeometriaX & {id: string}>} candidatos
 * @returns {MedidaConteudo}
 */
export function escolherConteudo(janela, candidatos) {
  const visiveis = (candidatos || []).filter((candidato) => candidato
    && normalizarIdX11(candidato.id) !== normalizarIdX11(janela.id)
    && candidato.mapState === 'IsViewable'
    && candidato.width >= janela.width * LARGURA_MINIMA_CONTEUDO
    && candidato.height >= janela.height * ALTURA_MINIMA_CONTEUDO);
  if (!visiveis.length) {
    const recebidos = (candidatos || []).map((c) => ({
      id: c?.id, width: c?.width, height: c?.height, x: c?.x, y: c?.y, mapState: c?.mapState,
    }));
    throw new Error(`prova-dois-monitores-linux: menu Alt: xwininfo -tree da janela ${janela.id} recebido ${JSON.stringify(recebidos)}; esperado um filho de conteúdo visível com largura >= ${Math.round(janela.width * LARGURA_MINIMA_CONTEUDO)} px e altura >= ${Math.round(janela.height * ALTURA_MINIMA_CONTEUDO)} px.`);
  }
  const melhor = visiveis.reduce((maior, atual) =>
    atual.width * atual.height > maior.width * maior.height ? atual : maior);
  return {
    id: normalizarIdX11(melhor.id),
    x: melhor.x,
    y: melhor.y,
    width: melhor.width,
    height: melhor.height,
    topoRelativo: melhor.y - janela.y,
    altura: melhor.height,
    largura: melhor.width,
    area: melhor.width * melhor.height,
  };
}

/**
 * Diz se a medida atual é a mesma geometria de conteúdo da referência
 * (topo relativo, altura e largura dentro da tolerância).
 * @param {{topoRelativo: number, altura: number, largura: number}} referencia
 * @param {{topoRelativo: number, altura: number, largura: number}} atual
 * @param {number} [tolerancia]
 * @returns {boolean}
 */
export function mesmaGeometria(referencia, atual, tolerancia = TOLERANCIA_PX) {
  return Math.abs(referencia.topoRelativo - atual.topoRelativo) <= tolerancia
    && Math.abs(referencia.altura - atual.altura) <= tolerancia
    && Math.abs(referencia.largura - atual.largura) <= tolerancia;
}

/**
 * Valida a geometria observável da barra visível contra a linha de base
 * oculta: o conteúdo encolhe pela altura da barra, desce o mesmo tanto e
 * mantém a base no mesmo lugar. Reprova nomeando recebido × esperado.
 * @param {{topoRelativo: number, altura: number, largura: number}} oculta
 * @param {{topoRelativo: number, altura: number, largura: number}} visivel
 * @param {string} [passo]
 * @param {number} [tolerancia]
 * @returns {DiferencaBarra}
 */
export function validarBarraVisivel(oculta, visivel, passo = 'Alt solto mostra', tolerancia = TOLERANCIA_PX) {
  const deltaAltura = oculta.altura - visivel.altura;
  const deltaTopo = visivel.topoRelativo - oculta.topoRelativo;
  const baseOculta = oculta.topoRelativo + oculta.altura;
  const baseVisivel = visivel.topoRelativo + visivel.altura;
  /** @type {string[]} */
  const problemas = [];
  if (deltaAltura < ALTURA_MINIMA_BARRA) {
    problemas.push(`o conteúdo encolheu ${deltaAltura} px (esperado >= ${ALTURA_MINIMA_BARRA} px de barra)`);
  }
  if (deltaTopo < ALTURA_MINIMA_BARRA) {
    problemas.push(`o conteúdo desceu ${deltaTopo} px (esperado >= ${ALTURA_MINIMA_BARRA} px)`);
  }
  if (Math.abs(deltaAltura - deltaTopo) > tolerancia) {
    problemas.push(`o deslocamento ${deltaTopo} px difere do encolhimento ${deltaAltura} px (esperado a barra ocupar o topo do conteúdo, tolerância ${tolerancia} px)`);
  }
  if (Math.abs(baseVisivel - baseOculta) > tolerancia) {
    problemas.push(`a base do conteúdo mudou de ${baseOculta} px para ${baseVisivel} px (esperado mesma base, tolerância ${tolerancia} px)`);
  }
  if (problemas.length) {
    throw new Error(`prova-dois-monitores-linux: menu Alt (${passo}) oculta=${JSON.stringify({topo: oculta.topoRelativo, altura: oculta.altura})} visivel=${JSON.stringify({topo: visivel.topoRelativo, altura: visivel.altura})}: ${problemas.join('; ')}; esperado o conteúdo encolher e descer pela barra do menu.`);
  }
  return {deltaAltura, deltaTopo, alturaBarra: deltaAltura};
}

/**
 * Ponto de clique no meio do conteúdo visível, em coordenadas relativas
 * à toplevel (as que o `xdotool mousemove --window` usa), sempre dentro
 * do conteúdo e abaixo da barra.
 * @param {Retangulo} janela
 * @param {{x: number, y: number, width: number, height: number}} conteudo
 * @returns {{x: number, y: number}}
 */
export function coordenadaCliqueConteudo(janela, conteudo) {
  const xRelativo = conteudo.x - janela.x;
  const yRelativo = conteudo.y - janela.y;
  const x = Math.round(xRelativo + conteudo.width / 2);
  const y = Math.round(yRelativo + conteudo.height / 2);
  const dentro = x >= 0 && y >= 0 && x < janela.width && y < janela.height
    && x >= xRelativo && x < xRelativo + conteudo.width
    && y >= yRelativo && y < yRelativo + conteudo.height;
  if (!dentro) {
    throw new Error(`prova-dois-monitores-linux: menu Alt: clique no conteúdo recebido janela=${JSON.stringify(janela)} conteúdo=${JSON.stringify(conteudo)} ponto=(${x},${y}); esperado ponto dentro do conteúdo visível e da janela.`);
  }
  return {x, y};
}

/**
 * Descreve uma medida de conteúdo em uma linha de log da prova.
 * @param {MedidaConteudo} medida
 * @returns {string}
 */
export function descreverMedida(medida) {
  return `topo=${medida.topoRelativo} altura=${medida.altura} largura=${medida.largura} janelaConteudo=${medida.id}`;
}
