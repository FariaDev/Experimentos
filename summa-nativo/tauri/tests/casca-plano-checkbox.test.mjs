// @ts-check
/* Checkbox do Plano (fatia plano-checkbox, 16/12): o override do shim
   tem de pintar a caixa e a marca com a GEOMETRIA medida na fiel 1.5.3
   no par travado (claro/escuro, 2× device):
   - caixa 14×14 px CSS (28×28 dev) com raio do contorno desmarcado
     2,5 px CSS (5,0 dev; arco de borda de 1 px centrada: raio interno
     1,5 px) e raio do preenchimento marcado 2,0 px CSS (≈3,9 dev);
   - marca marcada numa área 10×9,5 px CSS (bbox dev [4,4,24,23]
     relativa à caixa), centróide medido (14,159; 14,086) dev px,
     área 117,8 dev px² (traço perpendicular ≈2,26 px CSS), braços a
     ≈45° e ≈51,5° (polígono de 6 vértices; NÃO o L de 90° rotacionado
     a 45° que ficava deslocado para baixo/direita).
   O teste NÃO procura texto no CSS: executa a função real do shim com
   um DOM falso para obter a regra injetada, interpreta as declarações
   de estilo (caixa, raio, ::after/clip-path ou borda+rotação) e calcula
   a geometria pintada (retângulo arredondado e polígono da marca:
   bbox, centróide, área e espessura). Falha sobre o shim antigo
   (raio 2 px e L 4×8/2 px rotacionado 45°) e passa só com a geometria
   da fiel; qualquer mudança de raio/posição/forma da marca reprova
   mesmo sem mudar nomes de propriedades. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {plataformaUsaCorrecoesWebKit} from '../casca-real/pre-mono-shim.mjs';

const RAIZ = new URL('../', import.meta.url);
const ler = (/** @type {string} */ rel) => readFileSync(new URL(rel, RAIZ), 'utf8');
const shim = ler('casca-real/shim-boot.mjs');
const casca = ler('casca.html');
const cssAutor = ler('casca-real/src/study/study-plan.css');

const DSF = 2;
/* Medidas da fiel 1.5.3 no par travado (device px a 2×; ver
   capturas-plano-checkbox/ e RESULTADO-PLANO-CHECKBOX.md). */
const FIEL = {
  caixaDev: 28,
  raioDesmarcadaDev: 5.0,
  raioMarcadaDev: 3.9,
  marcaBboxDev: [4, 4, 24, 23],
  marcaCentroideDev: [14.159, 14.086],
  marcaAreaDev2: 117.8,
  marcaEspessuraDev: 4.52,
};

/**
 * Roda a função real `aplicarEstiloCheckboxPlano` com um DOM falso e
 * devolve o CSS efetivamente injetado (e a contagem de appends).
 * @returns {{css: string, appends: number, id: string}}
 */
function cssInjetado() {
  const fontes = [...shim.matchAll(/^const (?:SEL_CHECKBOX_\w+|CAIXA_CHECKBOX_BACKUP|MARCA_CHECKBOX_\w+) = .*;$/gm)].map((m) => m[0]);
  for (const nome of ['regrasCheckboxMedida', 'aplicarEstiloCheckboxPlano']) {
    const casamento = new RegExp(`function ${nome}\\([^)]*\\) \\{[\\s\\S]*?\\n\\}`).exec(shim);
    assert.ok(casamento, `função ${nome} localizada no shim`);
    fontes.push(/** @type {RegExpExecArray} */ (casamento)[0]);
  }
  /** @type {{id: string, textContent: string, tagName: string} | null} */
  let anexado = null;
  let appends = 0;
  const head = {
    /** @param {{id: string, textContent: string, tagName: string}} el */
    appendChild(el) { anexado = el; appends += 1; },
  };
  const document = {
    /** @param {string} id */
    getElementById(id) { return anexado && anexado.id === id ? anexado : null; },
    /** @param {string} tagName */
    createElement(tagName) { return {tagName, id: '', textContent: ''}; },
    head,
  };
  const executar = new Function('document', 'registrarReal', 'plataformaUsaCorrecoesWebKit', `${fontes.join('\n')}\nreturn aplicarEstiloCheckboxPlano;`);
  const aplicar = executar(document, () => {}, plataformaUsaCorrecoesWebKit);
  aplicar('darwin');
  aplicar('darwin');
  assert.ok(anexado, 'função injeta o <style> no head');
  return {css: /** @type {typeof anexado} */ (anexado).textContent, appends, id: /** @type {typeof anexado} */ (anexado).id};
}

/**
 * Parser mínimo de regras CSS do bloco injetado (sem @media):
 * devolve seletores normalizados (espaços colapsados) e declarações.
 * @param {string} css
 * @returns {Array<{seletor: string, decls: Record<string, string>}>}
 */
function parseCss(css) {
  /** @type {Array<{seletor: string, decls: Record<string, string>}>} */
  const regras = [];
  for (const bloco of css.split('}')) {
    const abre = bloco.indexOf('{');
    if (abre < 0) continue;
    const seletores = bloco.slice(0, abre).split(',');
    const corpo = bloco.slice(abre + 1);
    /** @type {Record<string, string>} */
    const decls = {};
    for (const item of corpo.split(';')) {
      const doisPontos = item.indexOf(':');
      if (doisPontos < 0) continue;
      const prop = item.slice(0, doisPontos).trim().toLowerCase();
      const valor = item.slice(doisPontos + 1).trim();
      if (prop) decls[prop] = valor;
    }
    for (const seletor of seletores) {
      const limpo = seletor.replace(/\s+/g, ' ').trim();
      if (limpo) regras.push({seletor: limpo, decls});
    }
  }
  return regras;
}

/**
 * Declarações efetivas para um seletor exato (soma na ordem do arquivo).
 * @param {Array<{seletor: string, decls: Record<string, string>}>} regras
 * @param {string} seletor
 * @returns {Record<string, string>}
 */
function declsDe(regras, seletor) {
  /** @type {Record<string, string>} */
  const saida = {};
  for (const regra of regras) {
    if (regra.seletor === seletor) Object.assign(saida, regra.decls);
  }
  return saida;
}

/**
 * Converte um comprimento px simples ("2.5px") em número; erro nomeado
 * com valor recebido e formato esperado fora disso.
 * @param {string | undefined} valor @param {string} contexto @returns {number}
 */
function px(valor, contexto) {
  const achado = /^(-?\d+(?:\.\d+)?)px$/.exec(String(valor || '').trim());
  if (!achado) {
    throw new Error(`${contexto}: recebido ${JSON.stringify(valor)}; esperado comprimento em px (ex.: "2.5px")`);
  }
  return Number(achado[1]);
}

/**
 * Raio da caixa para um estado (regra base + override do :checked).
 * @param {Record<string, string>} base @param {Record<string, string>} estado
 * @returns {number} px CSS
 */
function raioCss(base, estado) {
  const valor = estado['border-radius'] ?? base['border-radius'];
  return px(valor, 'border-radius da checkbox');
}

/**
 * Polígono da marca em px CSS relativo ao canto externo da caixa, a
 * partir das declarações do ::after (suporta clip-path: polygon(...)
 * ou a caixa com border-right/bottom rotacionada por transform).
 * @param {Record<string, string>} base
 * @param {Record<string, string>} after
 * @returns {number[][]} vértices [x,y] em px CSS na ordem do contorno
 */
function poligonoMarcaCss(base, after) {
  const borda = px((base.border ?? '1px').split(/\s+/)[0], 'border da caixa');
  const left = px(after.left ?? '0px', '::after left');
  const top = px(after.top ?? '0px', '::after top');
  const largura = px(after.width, '::after width');
  const altura = px(after.height, '::after height');
  const clip = after['clip-path'] ?? after['-webkit-clip-path'];
  if (clip) {
    const achado = /^polygon\(([^)]+)\)$/.exec(clip.trim());
    if (!achado) {
      throw new Error(`clip-path da marca: recebido ${JSON.stringify(clip)}; esperado polygon(<x>px <y>px, ...)`);
    }
    const pontos = achado[1].split(',').map((par, indice) => {
      const coords = par.trim().split(/\s+/);
      if (coords.length !== 2) {
        throw new Error(`clip-path ponto ${indice}: recebido ${JSON.stringify(par)}; esperado "<x>px <y>px"`);
      }
      return [px(coords[0], 'clip-path x'), px(coords[1], 'clip-path y')];
    });
    return pontos.map(([x, y]) => [borda + left + x, borda + top + y]);
  }
  const br = px((after['border-right'] ?? '0px').split(/\s+/)[0], '::after border-right');
  const bb = px((after['border-bottom'] ?? '0px').split(/\s+/)[0], '::after border-bottom');
  if (!br || !bb) {
    throw new Error(`marca sem clip-path nem border-right/bottom: recebido ${JSON.stringify(after)}; esperado clip-path polygon ou borda do L rotacionado`);
  }
  const giro = /^rotate\((-?\d+(?:\.\d+)?)deg\)$/.exec(String(after.transform || '').trim());
  if (!giro) {
    throw new Error(`transform da marca: recebido ${JSON.stringify(after.transform)}; esperado rotate(<graus>deg)`);
  }
  const rad = (Number(giro[1]) * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const larguraTotal = largura + br;
  const alturaTotal = altura + bb;
  const cx = larguraTotal / 2;
  const cy = alturaTotal / 2;
  const locais = [
    [largura, 0], [larguraTotal, 0], [larguraTotal, alturaTotal],
    [0, alturaTotal], [0, altura], [largura, altura],
  ];
  return locais.map(([x, y]) => {
    const dx = x - cx;
    const dy = y - cy;
    return [
      borda + left + cx + dx * cos - dy * sin,
      borda + top + cy + dx * sin + dy * cos,
    ];
  });
}

/**
 * Medidas geométricas de um polígono simples (bbox, área, centróide e
 * largura perpendicular do braço direito estimada pelos dois lados
 * paralelos mais próximos do polígono).
 * @param {number[][]} pontos
 * @returns {{bbox: number[], area: number, centroide: number[]}}
 */
function medirPoligono(pontos) {
  let areaAssinada = 0;
  let cx = 0;
  let cy = 0;
  for (let i = 0; i < pontos.length; i++) {
    const p = pontos[i];
    const q = pontos[(i + 1) % pontos.length];
    const cruz = p[0] * q[1] - q[0] * p[1];
    areaAssinada += cruz;
    cx += (p[0] + q[0]) * cruz;
    cy += (p[1] + q[1]) * cruz;
  }
  const area = Math.abs(areaAssinada / 2);
  const sinal = areaAssinada >= 0 ? 1 : -1;
  cx /= 6 * area * sinal;
  cy /= 6 * area * sinal;
  const xs = pontos.map((p) => p[0]);
  const ys = pontos.map((p) => p[1]);
  return {
    bbox: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)],
    area,
    centroide: [cx, cy],
  };
}

/** Distância ponto-reta (para a espessura entre lados paralelos). */
function distanciaReta(p, a, b) {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  return Math.abs((p[0] - a[0]) * dy - (p[1] - a[1]) * dx) / Math.hypot(dx, dy);
}

test('override da checkbox do Plano: escopo, idempotência e casca regenerada', () => {
  const {css, appends, id} = cssInjetado();
  assert.equal(appends, 1, `duas chamadas do boot injetam um <style> só (recebido: ${appends}; esperado: 1)`);
  assert.equal(id, 'shim-checkbox-plano', 'id do bloco de estilo do override');
  const regras = parseCss(css);
  const base = declsDe(regras, '.study-plan-row>input[type=checkbox]');
  assert.match(base['appearance'] || '', /none/, 'appearance:none escopado na linha do Plano');
  assert.equal(base['background'], 'light-dark(rgb(255,255,255),rgb(59,59,59))', 'interior desmarcado com o branco/#3B3B3B medidos na fiel (o --raised do app é #393939 no escuro)');
  const checked = declsDe(regras, '.study-plan-row>input[type=checkbox]:checked');
  assert.equal(checked['background'], 'var(--accent-fill)', 'marcada usa o token --accent-fill do app');
  const after = declsDe(regras, '.study-plan-row>input[type=checkbox]:checked::after');
  assert.match(after['background'] || '', /light-dark\(rgb\(255,255,255\),rgb\(59,59,59\)\)/, 'marca com o branco/#3B3B3B medidos (não #262626)');
  assert.ok(casca.includes('shim-checkbox-plano'), 'casca.html regenerado carrega o override');
  assert.ok(casca.includes('polygon(2.03px 7.83px'), 'casca.html regenerado carrega o polígono medido da marca');
});

test('geometria da caixa: 14×14 px da fiel e raios medidos (desmarcada 2,5 px; marcada 2,0 px)', () => {
  const autor = /\.study-plan-row>input\[type="checkbox"\]\{([^}]*)\}/.exec(cssAutor);
  assert.ok(autor, 'regra do autor da checkbox do Plano presente no study-plan.css');
  const largura = px(/width:([^;]+)/.exec(autor[1])?.[1], 'width do autor');
  const altura = px(/height:([^;]+)/.exec(autor[1])?.[1], 'height do autor');
  assert.equal(largura * DSF, FIEL.caixaDev, `largura da caixa em dev px (recebido: ${largura * DSF}; esperado: ${FIEL.caixaDev})`);
  assert.equal(altura * DSF, FIEL.caixaDev, `altura da caixa em dev px (recebido: ${altura * DSF}; esperado: ${FIEL.caixaDev})`);

  const {css} = cssInjetado();
  const regras = parseCss(css);
  const base = declsDe(regras, '.study-plan-row>input[type=checkbox]');
  const checked = declsDe(regras, '.study-plan-row>input[type=checkbox]:checked');
  const raioDesmarcadaDev = raioCss(base, {}) * DSF;
  const raioMarcadaDev = raioCss(base, checked) * DSF;
  assert.ok(
    Math.abs(raioDesmarcadaDev - FIEL.raioDesmarcadaDev) <= 0.3,
    `raio do contorno desmarcado: recebido ${raioDesmarcadaDev} dev px; esperado ${FIEL.raioDesmarcadaDev} dev px (2,5 px CSS, medido na fiel; o L/raio 2px/.squircle antigo reprova)`,
  );
  assert.ok(
    Math.abs(raioMarcadaDev - FIEL.raioMarcadaDev) <= 0.4,
    `raio do preenchimento marcado: recebido ${raioMarcadaDev} dev px; esperado ≈${FIEL.raioMarcadaDev} dev px (2,0 px CSS medidos na fiel)`,
  );
});

test('geometria da marca: bbox, centróide, área e espessura da fiel (não o L rotacionado antigo)', () => {
  const {css} = cssInjetado();
  const regras = parseCss(css);
  const base = declsDe(regras, '.study-plan-row>input[type=checkbox]');
  const checked = declsDe(regras, '.study-plan-row>input[type=checkbox]:checked');
  const after = declsDe(regras, '.study-plan-row>input[type=checkbox]:checked::after');
  assert.ok(after.content !== undefined, 'marca desenhada em ::after com content declarado');
  const poligonoCss = poligonoMarcaCss(base, after);
  const poligonoDev = poligonoCss.map(([x, y]) => [x * DSF, y * DSF]);
  const medidas = medirPoligono(poligonoDev);

  for (let i = 0; i < 4; i++) {
    const diferenca = Math.abs(medidas.bbox[i] - FIEL.marcaBboxDev[i]);
    assert.ok(
      diferenca <= 1,
      `bbox da marca[${i}]: recebido ${medidas.bbox[i].toFixed(2)} dev px; esperado ${FIEL.marcaBboxDev[i]} (±1 px; polígono ${JSON.stringify(poligonoDev.map((p) => p.map((v) => Number(v.toFixed(2)))))})`,
    );
  }
  for (let i = 0; i < 2; i++) {
    const diferenca = Math.abs(medidas.centroide[i] - FIEL.marcaCentroideDev[i]);
    assert.ok(
      diferenca <= 1,
      `centróide da marca[${i}]: recebido ${medidas.centroide[i].toFixed(3)} dev px; esperado ${FIEL.marcaCentroideDev[i]} (±1 px; o L antigo ficava ≈${i === 0 ? '15,8' : '17,4'} dev)`,
    );
  }
  const erroArea = Math.abs(medidas.area - FIEL.marcaAreaDev2) / FIEL.marcaAreaDev2;
  assert.ok(
    erroArea <= 0.06,
    `área da marca: recebido ${medidas.area.toFixed(2)} dev px²; esperado ${FIEL.marcaAreaDev2} (±6% ≈ espessura ${FIEL.marcaEspessuraDev} dev px)`,
  );
  /* Espessura perpendicular do braço: distância entre a aresta externa
     do braço direito (vértice inferior→ponta direita) e a interna
     paralela, quando o contorno tem o par de lados paralelos; senão
     reprova (o L antigo tem braços de 2 px = 4 dev e área menor). */
  const larguras = poligonoDev.map((p) => p[0]);
  const indiceDireita = larguras.indexOf(Math.max(...larguras));
  const baseOuter = poligonoDev[(indiceDireita + poligonoDev.length - 1) % poligonoDev.length];
  const pontaDireita = poligonoDev[indiceDireita];
  const pontaInner = poligonoDev[(indiceDireita + 1) % poligonoDev.length];
  const espessura = distanciaReta(pontaInner, pontaDireita, baseOuter);
  assert.ok(
    Math.abs(espessura - FIEL.marcaEspessuraDev) <= 0.35,
    `espessura perpendicular do braço: recebido ${espessura.toFixed(2)} dev px; esperado ${FIEL.marcaEspessuraDev} dev px (±0,35; traço ≈2,26 px CSS)`,
  );
});
