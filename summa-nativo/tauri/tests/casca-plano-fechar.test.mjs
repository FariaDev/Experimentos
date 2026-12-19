// @ts-check
/* Fatia plano-fechar (19/12): lacunas de código do Plano de estudo (item 7 do
   plano-14-abertos). Cobre o que ainda faltava no shim/preset do porte, com a
   evidência de 1.5.3 / branch plano-lacunas:
   - checkbox do Backup 13px medida na fiel 1.5.3 (caixa 26x26 dev, raios
     2,5/2,0px CSS, interior #3B3B3B, marca de 6 vértices escalada 13/14;
     o L rotacionado/`--raised`/#262626 antigos reprovam);
   - estados :focus-visible (anel quadrado `::before` com `--ring`/2px,
     `outline:none`), :hover e :disabled das checkboxes do Plano e do Backup
     com os valores medidos nos dois temas (mesma lógica compartilhada);
   - gate de motor `plataformaUsaCorrecoesWebKit`: win32/WebView2 (Chromium,
     o motor da fiel) fica sem override; darwin/linux injetam e são idempotentes;
   - estado vazio puro: o preset `plano-congelado-vazio` do estado travado
     nasce sem tarefas e sem notas (a nota sintética era workaround do
     semeio B.7, removido em 60ffc58b/opencode-catalogo; DECISÃO B.7 nº 8).
   Os testes executam as funções reais do shim com DOM falso e interpretam o
   CSS injetado; falham sobre o shim/preset antigos. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, mkdtempSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {plataformaUsaCorrecoesWebKit} from '../casca-real/pre-mono-shim.mjs';
import {INSTANTE_CONGELADO_MS, montarEstadoTravado} from '../scripts/semente-estado-travado.mjs';

const RAIZ = new URL('../', import.meta.url);
const ler = (/** @type {string} */ rel) => readFileSync(new URL(rel, RAIZ), 'utf8');
const shim = ler('casca-real/shim-boot.mjs');
const casca = ler('casca.html');

const DSF = 2;
/* Medidas da fiel 1.5.3 para a checkbox do Backup (13px CSS = 26 dev a 2×;
   par travado claro/escuro da branch plano-lacunas, RESULTADO-PLANO-LACUNAS):
   caixa 26×26, contorno externo raio 5,0 dev (2,5px CSS), preenchimento
   marcado raio 3,9 dev (2,0px CSS), marca branca/#3B3B3B com bbox local
   [3,4,23,21] dev, centróide (13,20;13,01), área 100,3 dev² e espessura
   4,04 dev (o check de 13px é o polígono de 6 vértices da fiel escalado de
   14 para 13px). */
const FIEL_BACKUP = {
  caixaDev: 26,
  raioDesmarcadaDev: 5.0,
  raioMarcadaDev: 3.9,
  marcaBboxDev: [3, 4, 23, 21],
  marcaCentroideDev: [13.2, 13.01],
  marcaAreaDev2: 100.3,
  marcaEspessuraDev: 4.52 * 13 / 14,
};

/** Extrai uma função declarada no topo do shim (fim em coluna 0). */
function extrairFuncao(/** @type {string} */ nome) {
  const achado = new RegExp(`function ${nome}\\([^)]*\\) \\{[\\s\\S]*?\\n\\}`).exec(shim);
  return achado ? achado[0] : '';
}

/**
 * Roda o aplicador real do shim (`aplicarEstiloCheckboxPlano` ou
 * `aplicarEstiloCheckboxBackup`) com DOM falso, plataforma e helper CSS
 * compartilhado (quando existir). Devolve CSS injetado, retorno e eventos.
 * @param {'aplicarEstiloCheckboxPlano' | 'aplicarEstiloCheckboxBackup'} nome
 * @param {string} plataforma
 */
function executarAplicador(nome, plataforma) {
  const constantes = [...shim.matchAll(/^const (?:SEL_CHECKBOX_\w+|CAIXA_CHECKBOX_BACKUP|MARCA_CHECKBOX_\w+) = .*;$/gm)].map((m) => m[0]).join('\n');
  const partes = [constantes, extrairFuncao('regrasCheckboxMedida'), extrairFuncao(nome)].filter(Boolean);
  assert.ok(extrairFuncao(nome), `função ${nome} localizada no shim`);
  /** @type {Array<{id: string, textContent: string, tagName: string}>} */
  const estilos = [];
  const head = {
    /** @param {{id: string, textContent: string, tagName: string}} el */
    appendChild(el) { estilos.push(el); },
  };
  const document = {
    /** @param {string} id */
    getElementById(id) { return estilos.find((el) => el.id === id) || null; },
    /** @param {string} tagName */
    createElement(tagName) { return {tagName, id: '', textContent: ''}; },
    head,
  };
  const eventos = /** @type {string[]} */ ([]);
  const executar = new Function(
    'document', 'registrarReal', 'plataformaUsaCorrecoesWebKit',
    `${partes.join('\n')}\nreturn ${nome};`,
  );
  const aplicar = executar(document, (/** @type {string} */ metodo) => eventos.push(metodo), plataformaUsaCorrecoesWebKit);
  aplicar(plataforma);
  aplicar(plataforma);
  return {estilos, eventos};
}

/**
 * Parser mínimo de regras CSS do bloco injetado.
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
 * fora do formato.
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
 * Polígono da marca em px CSS relativo ao canto externo da caixa: aceita
 * `clip-path: polygon(...)` (check medido) ou a borda direita/inferior
 * rotacionada do L antigo, para que o teste reprove o formato errado por
 * geometria, não por nome de propriedade.
 * @param {Record<string, string>} base @param {Record<string, string>} after
 * @returns {number[][]}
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
    if (!achado) throw new Error(`clip-path da marca: recebido ${JSON.stringify(clip)}; esperado polygon(<x>px <y>px, ...)`);
    return achado[1].split(',').map((par, indice) => {
      const coords = par.trim().split(/\s+/);
      if (coords.length !== 2) throw new Error(`clip-path ponto ${indice}: recebido ${JSON.stringify(par)}; esperado "<x>px <y>px"`);
      return [borda + left + px(coords[0], 'clip-path x'), borda + top + px(coords[1], 'clip-path y')];
    });
  }
  const br = px((after['border-right'] ?? '0px').split(/\s+/)[0], '::after border-right');
  const bb = px((after['border-bottom'] ?? '0px').split(/\s+/)[0], '::after border-bottom');
  if (!br || !bb) throw new Error(`marca sem clip-path nem border-right/bottom: recebido ${JSON.stringify(after)}; esperado polygon ou L rotacionado`);
  const giro = /^rotate\((-?\d+(?:\.\d+)?)deg\)$/.exec(String(after.transform || '').trim());
  if (!giro) throw new Error(`transform da marca: recebido ${JSON.stringify(after.transform)}; esperado rotate(<graus>deg)`);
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
    return [borda + left + cx + dx * cos - dy * sin, borda + top + cy + dx * sin + dy * cos];
  });
}

/**
 * Medidas geométricas de um polígono simples (bbox, área, centróide).
 * @param {number[][]} pontos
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
function distanciaReta(/** @type {number[]} */ p, /** @type {number[]} */ a, /** @type {number[]} */ b) {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  return Math.abs((p[0] - a[0]) * dy - (p[1] - a[1]) * dx) / Math.hypot(dx, dy);
}

const SEL_PLANO = '.study-plan-row>input[type=checkbox]';
const SEL_BACKUP = '#mesa-backup-panel .mesa-bkp-check>input[type=checkbox]';

test('gate de motor: win32 não injeta os overrides das checkboxes; darwin/linux injetam e são idempotentes', () => {
  for (const nome of ['aplicarEstiloCheckboxPlano', 'aplicarEstiloCheckboxBackup']) {
    const win = executarAplicador(nome, 'win32');
    assert.equal(win.estilos.length, 0, `${nome} em win32: recebido ${win.estilos.length} <style>; esperado 0 (nada muda em relação à fiel, WebView2/Chromium)`);
    assert.deepEqual(win.eventos, [], `${nome} em win32 não registra aplicação`);
    for (const plataforma of ['darwin', 'linux']) {
      const alvo = executarAplicador(nome, plataforma);
      assert.equal(alvo.estilos.length, 1, `${nome} em ${plataforma}: recebido ${alvo.estilos.length} <style>; esperado 1 (idempotente em duas chamadas)`);
      assert.equal(alvo.eventos.length, 1, `${nome} em ${plataforma} registra a aplicação uma vez`);
    }
  }
});

test('checkbox do Backup: caixa 13px, raios 2,5/2,0px, interior #3B3B3B e marca poligonal medida (não o L antigo)', () => {
  const {estilos} = executarAplicador('aplicarEstiloCheckboxBackup', 'darwin');
  assert.equal(estilos.length, 1, 'um <style> injetado');
  assert.equal(estilos[0].id, 'shim-checkbox-backup', 'id do bloco de estilo do Backup');
  const regras = parseCss(estilos[0].textContent);
  const base = declsDe(regras, SEL_BACKUP);
  const checked = declsDe(regras, `${SEL_BACKUP}:checked`);
  const after = declsDe(regras, `${SEL_BACKUP}:checked::after`);
  const largura = px(base.width, 'width da checkbox do Backup');
  const altura = px(base.height, 'height da checkbox do Backup');
  assert.equal(largura * DSF, FIEL_BACKUP.caixaDev, `largura do Backup em dev px (recebido: ${largura * DSF}; esperado: ${FIEL_BACKUP.caixaDev})`);
  assert.equal(altura * DSF, FIEL_BACKUP.caixaDev, `altura do Backup em dev px (recebido: ${altura * DSF}; esperado: ${FIEL_BACKUP.caixaDev})`);
  assert.match(base.appearance || '', /none/, 'appearance:none escopado no painel de Backup');
  assert.equal(base.background, 'light-dark(rgb(255,255,255),rgb(59,59,59))', 'interior desmarcado com branco/#3B3B3B medidos (não o --raised #393939)');
  assert.equal(checked.background, 'var(--accent-fill)', 'marcada usa --accent-fill (equivale ao accent-color --primary do autor)');
  assert.equal(checked['border-color'], 'transparent', 'marcada sem costura de borda (o fundo pinta o retângulo arredondado)');
  const raioDesmarcadaDev = px(base['border-radius'], 'border-radius base do Backup') * DSF;
  const raioMarcadaDev = px(checked['border-radius'], 'border-radius marcado do Backup') * DSF;
  assert.ok(Math.abs(raioDesmarcadaDev - FIEL_BACKUP.raioDesmarcadaDev) <= 0.3,
    `raio do contorno desmarcado do Backup: recebido ${raioDesmarcadaDev} dev px; esperado ${FIEL_BACKUP.raioDesmarcadaDev} dev px (2,5px CSS)`);
  assert.ok(Math.abs(raioMarcadaDev - FIEL_BACKUP.raioMarcadaDev) <= 0.4,
    `raio do preenchimento marcado do Backup: recebido ${raioMarcadaDev} dev px; esperado ≈${FIEL_BACKUP.raioMarcadaDev} dev px (2,0px CSS)`);
  assert.ok(px(after.width, '::after width do Backup') * DSF >= FIEL_BACKUP.caixaDev, 'marca cobre a caixa de 13px');
  assert.match(after.background || '', /light-dark\(rgb\(255,255,255\),rgb\(59,59,59\)\)/, 'marca branca/#3B3B3B medida (não #262626)');
  const poligonoDev = poligonoMarcaCss(base, after).map(([x, y]) => [x * DSF, y * DSF]);
  const medidas = medirPoligono(poligonoDev);
  for (let i = 0; i < 4; i++) {
    const diferenca = Math.abs(medidas.bbox[i] - FIEL_BACKUP.marcaBboxDev[i]);
    assert.ok(diferenca <= 1,
      `bbox da marca do Backup[${i}]: recebido ${medidas.bbox[i].toFixed(2)} dev px; esperado ${FIEL_BACKUP.marcaBboxDev[i]} (±1 px; polígono ${JSON.stringify(poligonoDev.map((p) => p.map((v) => Number(v.toFixed(2)))))})`);
  }
  for (let i = 0; i < 2; i++) {
    const diferenca = Math.abs(medidas.centroide[i] - FIEL_BACKUP.marcaCentroideDev[i]);
    assert.ok(diferenca <= 1,
      `centróide da marca do Backup[${i}]: recebido ${medidas.centroide[i].toFixed(3)} dev px; esperado ${FIEL_BACKUP.marcaCentroideDev[i]} (±1 px; o L antigo ficava fora do centro)`);
  }
  const erroArea = Math.abs(medidas.area - FIEL_BACKUP.marcaAreaDev2) / FIEL_BACKUP.marcaAreaDev2;
  assert.ok(erroArea <= 0.06,
    `área da marca do Backup: recebido ${medidas.area.toFixed(2)} dev px²; esperado ${FIEL_BACKUP.marcaAreaDev2} (±6%)`);
  const xs = poligonoDev.map((p) => p[0]);
  const indiceDireita = xs.indexOf(Math.max(...xs));
  const baseOuter = poligonoDev[(indiceDireita + poligonoDev.length - 1) % poligonoDev.length];
  const pontaDireita = poligonoDev[indiceDireita];
  const pontaInner = poligonoDev[(indiceDireita + 1) % poligonoDev.length];
  const espessura = distanciaReta(pontaInner, pontaDireita, baseOuter);
  assert.ok(Math.abs(espessura - FIEL_BACKUP.marcaEspessuraDev) <= 0.45,
    `espessura perpendicular do braço da marca do Backup: recebido ${espessura.toFixed(2)} dev px; esperado ${FIEL_BACKUP.marcaEspessuraDev.toFixed(2)} dev px`);
  assert.ok(casca.includes('shim-checkbox-backup'), 'casca.html regenerado carrega o override do Backup');
  assert.ok(casca.includes('polygon('), 'casca.html regenerado carrega o polígono medido da marca');
});

test('estados :focus-visible/:hover/:disabled das checkboxes do Plano e do Backup com os valores medidos', () => {
  const aplicados = /** @type {Record<string, Record<string, Record<string, string>>>} */ ({});
  const caixasCss = {SEL_PLANO: 14, SEL_BACKUP: 13};
  for (const [nome, sel] of [['aplicarEstiloCheckboxPlano', SEL_PLANO], ['aplicarEstiloCheckboxBackup', SEL_BACKUP]]) {
    const {estilos} = executarAplicador(nome, 'darwin');
    assert.equal(estilos.length, 1, `${nome} aplica em darwin com um <style>`);
    const regras = parseCss(estilos[0].textContent);
    const estado = {
      base: declsDe(regras, sel),
      focus: declsDe(regras, `${sel}:focus-visible`),
      focusAnel: declsDe(regras, `${sel}:focus-visible::before`),
      hover: declsDe(regras, `${sel}:hover:not(:checked):not(:disabled)`),
      hoverMarcada: declsDe(regras, `${sel}:checked:hover:not(:disabled)`),
      disabled: declsDe(regras, `${sel}:disabled:not(:checked)`),
      disabledMarcada: declsDe(regras, `${sel}:disabled:checked`),
      marcaDisabled: declsDe(regras, `${sel}:disabled:checked::after`),
    };
    aplicados[nome] = estado;
    const caixaPx = caixasCss[/** @type {'SEL_PLANO' | 'SEL_BACKUP'} */ (sel === SEL_PLANO ? 'SEL_PLANO' : 'SEL_BACKUP')];
    assert.equal(estado.focus.outline, 'none', `${nome}: sem outline arredondado do WebKit; o anel quadrado é desenhado no ::before`);
    assert.equal(estado.focusAnel.border, '2px solid var(--ring)', `${nome}: anel do :focus-visible com o --ring/2px do anel global da fiel`);
    assert.equal(px(estado.focusAnel.width, 'anel ::before width') - caixaPx, 6, `${nome}: anel expande 3px CSS por lado (outline 2px + offset 1px), como a fiel`);
    assert.equal(px(estado.focusAnel.height, 'anel ::before height') - caixaPx, 6, `${nome}: anel quadrado da mesma medida nos dois eixos`);
    assert.equal(estado.focusAnel['border-radius'], '0', `${nome}: anel quadrado (a fiel não arredonda o foco da checkbox)`);
    assert.equal(estado.hover['border-color'], 'light-dark(rgb(79,79,79),rgb(172,172,172))', `${nome}: hover desmarcado escurece a borda no claro (79) e clareia no escuro (172), como a fiel`);
    assert.equal(estado.hover.background, undefined, `${nome}: hover desmarcado não troca o interior`);
    assert.equal(estado.hoverMarcada.background, 'light-dark(rgb(20,20,20),rgb(255,255,255))', `${nome}: hover marcado escurece o preenchimento no claro (20) e clareia no escuro (255), como a fiel`);
    assert.equal(estado.disabled['border-color'], 'light-dark(rgba(191,191,191,0.7),rgb(98,98,98))', `${nome}: desmarcado desabilitado com a borda medida (191 a 70% ≈209/205 no claro; 98 no escuro)`);
    assert.equal(estado.disabled.background, 'light-dark(rgba(245,245,245,0.7),rgb(59,59,59))', `${nome}: desmarcado desabilitado com o interior medido (245 a 70% ≈248/245 no claro; #3B3B3B no escuro)`);
    assert.equal(estado.disabledMarcada.background, 'light-dark(rgb(209,209,209),rgb(117,117,117))', `${nome}: marcado desabilitado com o preenchimento medido (209/117)`);
    assert.equal(estado.disabledMarcada['border-color'], 'transparent', `${nome}: marcado desabilitado sem borda (retângulo preenchido arredondado)`);
    assert.equal(estado.marcaDisabled.background, 'light-dark(rgb(237,237,237),rgb(59,59,59))', `${nome}: marca do marcado desabilitado com a cor medida (237/#3B3B3B)`);
  }
  const plano = aplicados.aplicarEstiloCheckboxPlano;
  const backup = aplicados.aplicarEstiloCheckboxBackup;
  for (const estado of ['focus', 'hover', 'hoverMarcada', 'disabled', 'disabledMarcada', 'marcaDisabled']) {
    assert.equal(
      plano[estado].outline ?? plano[estado]['border-color'] ?? plano[estado].background,
      backup[estado].outline ?? backup[estado]['border-color'] ?? backup[estado].background,
      `regra de estado "${estado}" compartilhada entre Plano e Backup (sem lógica duplicada)`,
    );
  }
  for (const estado of ['focusAnel', 'hover', 'hoverMarcada', 'disabled', 'disabledMarcada', 'marcaDisabled']) {
    for (const prop of ['border', 'border-color', 'background']) {
      if (plano[estado][prop] === undefined) continue;
      assert.equal(plano[estado][prop], backup[estado][prop], `regra "${estado}" ${prop} igual nas duas checkboxes`);
    }
  }
});

test('estado vazio puro: preset plano-congelado-vazio nasce sem tarefas e sem notas (sem a nota de workaround da semente B.7)', () => {
  const base = mkdtempSync(path.join(tmpdir(), 'plano-fechar-vazio-'));
  try {
    for (const lado of /** @type {const} */ (['fiel', 'porte'])) {
      const montado = montarEstadoTravado('plano-congelado-vazio', {lado, raiz: path.join(base, lado), instanteMs: INSTANTE_CONGELADO_MS});
      assert.deepEqual(
        montado.estado.studyPlan,
        {tasks: [], notes: '', exams: [], examDismissedOn: ''},
        `${lado}: plano vazio puro (o porte não repõe o plano sintético, opencode-catalogo 60ffc58b; DECISÃO B.7 nº 8)`,
      );
    }
    const fiel = montarEstadoTravado('plano-congelado-vazio', {lado: 'fiel', raiz: path.join(base, 'hash-fiel'), instanteMs: INSTANTE_CONGELADO_MS});
    const porte = montarEstadoTravado('plano-congelado-vazio', {lado: 'porte', raiz: path.join(base, 'hash-porte'), instanteMs: INSTANTE_CONGELADO_MS});
    assert.equal(fiel.hash, porte.hash, 'preset plano-congelado-vazio: mesmo hash nos dois lados');
  } finally {
    rmSync(base, {recursive: true, force: true});
  }
});
