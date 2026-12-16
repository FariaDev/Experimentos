// @ts-check
/* Correções do popover de modelos (fatia opencode-popover-rolagem) que só
   valem em WebKit (WKWebView no macOS, WebKitGTK no Linux): em `win32`
   (WebView2/Chromium, o mesmo motor da fiel) nada é inserido e as linhas
   mantêm `content-visibility:auto;contain-intrinsic-size:auto 36px` como
   na fiel. O gate é o mesmo de `pre-mono-shim.mjs`. */
import {plataformaUsaCorrecoesWebKit} from './pre-mono-shim.mjs';

/** Métricas hhea/OS/2 da IBM Plex Sans (Regular/Medium/SemiBold, os três
 *  woff2 da fiel): unitsPerEm 1000, ascent 1025, descent -275, lineGap 0. */
export const METRICAS_FONTE_IBM_PLEX_SANS = Object.freeze({
  unidadesPorEm: 1000,
  ascendente: 1025,
  descendente: 275,
  lineGap: 0,
});

/** Mistura de proximidade do `content-visibility:auto` do Chromium
 *  (`DisplayLockDocumentState::kViewportMarginPercentage = 150`): a margem
 *  é 150% do viewport raiz aplicada ao retângulo da linha antes do recorte
 *  do contêiner de rolagem (o `.model-list`). */
export const FATOR_PROXIMIDADE_MODELOS = 1.5;

/** Altura reservada da linha bloqueada (conteúdo 36px + padding 6+6 do
 *  `.model-row`/`contain-intrinsic-size:auto 36px` em model-picker.css). */
export const ALTURA_RESERVA_LINHA_MODELOS = 48;

export const CLASSE_LINHA_MATERIALIZADA = 'shim-modelo-materializado';

/** Chromium/Skia arredonda ascent e descent da fonte para o meio px mais
 *  próximo antes de somar o `line-height:normal` (medido na fiel a 11px:
 *  asc 11.2749→11.5, desc 3.0249→3.0, total 14.5; a 12/14/16/100px dá
 *  16/18.5/21/130, batendo com o arredondamento de cada métrica). */
export function alturaLinhaTituloGrupoModelos(
  tamanhoFontePx,
  metricas = METRICAS_FONTE_IBM_PLEX_SANS,
) {
  if (!(Number(tamanhoFontePx) > 0)) {
    throw new Error(`tamanhoFontePx=${JSON.stringify(tamanhoFontePx)}; esperado número > 0 em px`);
  }
  const arredondarMeioPx = (valor) => Math.round(valor * 2) / 2;
  const escala = Number(tamanhoFontePx) / metricas.unidadesPorEm;
  const subida = arredondarMeioPx(metricas.ascendente * escala);
  const descida = arredondarMeioPx(Math.abs(metricas.descendente) * escala);
  const entrelinha = arredondarMeioPx(Math.abs(metricas.lineGap) * escala);
  return subida + descida + entrelinha;
}

/** Lê o tamanho resolvido do título de grupo (token `--fs-xs`) no próprio
 *  motor; sem o token, mede um elemento real com a classe da fiel. */
export function tamanhoFonteTituloGrupoModelos(documento) {
  const janela = documento?.defaultView || globalThis;
  const lerComputed = janela.getComputedStyle.bind(janela);
  const raiz = documento?.documentElement;
  if (raiz) {
    const bruto = String(lerComputed(raiz).getPropertyValue('--fs-xs') || '').trim();
    const px = Number.parseFloat(bruto);
    if (px > 0) return px;
  }
  if (documento?.createElement && documento.body) {
    const sonda = documento.createElement('div');
    sonda.className = 'model-group-title';
    sonda.style.visibility = 'hidden';
    sonda.textContent = 'x';
    documento.body.appendChild(sonda);
    const px = Number.parseFloat(lerComputed(sonda).fontSize);
    sonda.remove();
    if (px > 0) return px;
  }
  throw new Error(`--fs-xs=${JSON.stringify(raiz ? lerComputed(raiz).getPropertyValue('--fs-xs') : null)}; esperado tamanho de fonte em px`);
}

/** Calcula, em lote sobre o layout ATUAL (antes de materializar), quais
 *  linhas o Chromium materializaria nesta posição. Corrige o deslocamento
 *  quando o WebKit já desbloqueou sozinho alguma linha visível (altura real
 *  > reserva sem a nossa classe): no estado pré-lote da fiel ela ainda teria
 *  48px, então as linhas seguintes sobem `altura - reserva` na conta. */
export function calcularMaterializacaoModelos(
  linhas,
  caixaLista,
  caixaViewport,
  fator = FATOR_PROXIMIDADE_MODELOS,
) {
  if (!Array.isArray(linhas) || linhas.length === 0) return [];
  const larguraViewport = Math.max(0, Number(caixaViewport?.largura) || 0);
  const alturaViewport = Math.max(0, Number(caixaViewport?.altura) || 0);
  if (!(larguraViewport > 0) || !(alturaViewport > 0)) return [];
  const recorteEsq = Math.max(Number(caixaLista.esq), 0);
  const recorteDir = Math.min(Number(caixaLista.esq) + Number(caixaLista.largura), larguraViewport);
  const recorteTopo = Math.max(Number(caixaLista.topo), 0);
  const recorteBase = Math.min(Number(caixaLista.topo) + Number(caixaLista.altura), alturaViewport);
  if (!(recorteDir > recorteEsq) || !(recorteBase > recorteTopo)) return [];
  const margemX = fator * larguraViewport;
  const margemY = fator * alturaViewport;
  let deslocamento = 0;
  /** @type {number[]} */
  const pendentes = [];
  linhas.forEach((linha, indice) => {
    const materializada = Boolean(linha.materializada);
    const alturaReal = Math.max(0, Number(linha.altura) || 0);
    const autoDesbloqueada = !materializada && alturaReal > ALTURA_RESERVA_LINHA_MODELOS + 0.01;
    const topo = Number(linha.topo) - deslocamento;
    const alturaFielPreLote = materializada ? alturaReal : ALTURA_RESERVA_LINHA_MODELOS;
    const base = topo + alturaFielPreLote;
    const esq = Number(linha.esq);
    const dir = esq + Math.max(0, Number(linha.largura) || 0);
    const cruza = esq - margemX < recorteDir && dir + margemX > recorteEsq
      && topo - margemY < recorteBase && base + margemY > recorteTopo;
    if (cruza && !materializada) pendentes.push(indice);
    if (autoDesbloqueada) deslocamento += alturaReal - ALTURA_RESERVA_LINHA_MODELOS;
  });
  return pendentes;
}

/** Aplica as classes de materialização no DOM real do popover. */
export function materializarLinhasProximasModelos(documento, janela = documento?.defaultView || globalThis) {
  const lista = documento?.querySelector ? documento.querySelector('#model-pop .model-list') : null;
  if (!lista || typeof lista.getBoundingClientRect !== 'function') return 0;
  const caixa = lista.getBoundingClientRect();
  if (!(caixa.width > 0) || !(caixa.height > 0)) return 0;
  const elementos = Array.from(lista.querySelectorAll('.model-row[data-row]'));
  if (elementos.length === 0) return 0;
  const linhas = elementos.map((elemento, indice) => {
    const r = elemento.getBoundingClientRect();
    return {
      indice,
      esq: r.left,
      topo: r.top,
      largura: r.width,
      altura: r.height,
      materializada: elemento.classList.contains(CLASSE_LINHA_MATERIALIZADA),
    };
  });
  const larguraViewport = Number(janela?.innerWidth) || Number(documento.documentElement?.clientWidth) || 0;
  const alturaViewport = Number(janela?.innerHeight) || Number(documento.documentElement?.clientHeight) || 0;
  const pendentes = calcularMaterializacaoModelos(
    linhas,
    {esq: caixa.left, topo: caixa.top, largura: caixa.width, altura: caixa.height},
    {largura: larguraViewport, altura: alturaViewport},
  );
  for (const indice of pendentes) elementos[indice].classList.add(CLASSE_LINHA_MATERIALIZADA);
  return pendentes.length;
}

/** Instala, uma vez por documento, os gatilhos de recálculo (rolagem,
 *  resize e mutações do DOM do popover). */
function instalarMaterializacaoModelos(documento) {
  if (!documento || typeof documento.addEventListener !== 'function') return;
  if (documento.__shimModelosRolagemInstalado) return;
  documento.__shimModelosRolagemInstalado = true;
  const janela = documento.defaultView || globalThis;
  const executar = () => {
    try { materializarLinhasProximasModelos(documento, janela); } catch { /* boot sem lista ainda */ }
  };
  documento.addEventListener('scroll', executar, true);
  if (typeof janela.addEventListener === 'function') janela.addEventListener('resize', executar);
  const Observador = janela.MutationObserver || globalThis.MutationObserver;
  if (typeof Observador === 'function' && documento.body) {
    let agendado = false;
    const observador = new Observador(() => {
      if (agendado) return;
      agendado = true;
      const rodar = () => { agendado = false; executar(); };
      if (typeof janela.requestAnimationFrame === 'function') janela.requestAnimationFrame(rodar);
      else rodar();
    });
    observador.observe(documento.body, {
      childList: true, subtree: true, attributes: true, attributeFilter: ['hidden', 'style', 'class'],
    });
  }
  executar();
}

/** Aplica as correções do popover de modelos só onde o motor é WebKit:
 *  em `win32` não insere `<style>` nem instala materialização. Idempotente. */
export function aplicarCorrecoesModelosRolagem(documento, plataforma, registrarReal = () => {}) {
  if (!plataformaUsaCorrecoesWebKit(plataforma)) return false;
  if (!documento || !documento.head) return false;
  if (!documento.getElementById('shim-modelos-rolagem')) {
    const alturaLinha = alturaLinhaTituloGrupoModelos(tamanhoFonteTituloGrupoModelos(documento));
    const estilo = documento.createElement('style');
    estilo.id = 'shim-modelos-rolagem';
    /* A barra thin do `.model-list` ocupa 13px no WebKit contra 11px no
       Chromium (medido; o conteúdo de 314px com padding 4/6 resulta em
       293px de linha na fiel). O padding direito 4px escopado devolve os
       293px da linha no WebKit sem mexer na folha vendorizada. */
    estilo.textContent = `.model-row[data-row].${CLASSE_LINHA_MATERIALIZADA}{content-visibility:visible;contain-intrinsic-size:none}`
      + '.model-pop .model-list{padding-right:4px}'
      + `.model-pop .model-group-title{line-height:${alturaLinha}px}`;
    documento.head.appendChild(estilo);
    registrarReal('modelosRolagemEstilo',
      `materialização por proximidade (150% do viewport) e line-height ${alturaLinha}px do título derivado das métricas da IBM Plex Sans`);
  }
  instalarMaterializacaoModelos(documento);
  return true;
}
