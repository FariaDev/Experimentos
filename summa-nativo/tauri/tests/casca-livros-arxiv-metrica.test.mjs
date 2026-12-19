// @ts-check
/* Placeholder do arXiv — métrica do campo (fatia livros-placeholder-arxiv,
   18/12): a causa medida do último dígito cortado no WebKit é o padding
   horizontal de UA do <input> (6px por lado no WebKit × 2px no Chromium,
   mesma caixa de 198px CSS e mesmo border de 2px nos dois despejos). Com
   a caixa flex:1 da fiel, o conteúdo cai de 190px (Chromium) para 182px
   (WebKit): a string "Link ou número, como 1706.03762" tem avanço moldado
   de 189,75px em IBM Plex Sans Regular 12px — IBMPlexSans-Regular.woff2
   versionado, kern/liga ligados, medido com hb-shape (tinta 187,83px; sem
   kern 190,12px; até o '6', 30 glifos, 182,55px) — e o '2' final começa
   em 191,38px, além da borda de conteúdo em 190px. O override do shim
   devolve ao campo o padding horizontal do Chromium fiel (2px por lado),
   sem letter-spacing, sem tocar texto/caixa/fonte. Sem a correção este
   teste falha. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const shim = readFileSync(new URL('../casca-real/shim-boot.mjs', import.meta.url), 'utf8');
const casca = readFileSync(new URL('../casca.html', import.meta.url), 'utf8');
const cssFiel = readFileSync(new URL('../casca-real/src/livros-estante.css', import.meta.url), 'utf8');
const locale = JSON.parse(readFileSync(new URL('../casca-real/src/locales/pt-BR.json', import.meta.url), 'utf8'));
const PLACEHOLDER = locale['livros.arxiv.exemplo'];

/* Medidas travadas nas fotos B.7 2200×1400 e no despejo estrutural
   1100×700 dos dois lados (`capturas-aba-livros/`): caixa
   [562,397,198,30] na fiel × [562,398,198,29] no porte; border-top-width
   2px inset nos dois despejos; IBM Plex Sans 12px peso 400 nos dois. */
const CAIXA_PX = 198;
const BORDA_PX = 2;
const PADDING_UA_CHROMIUM_PX = 2;
const PADDING_UA_WEBKIT_PX = 6;
const LSB_L_PX = 1.116;
const LSB_2_PX = 0.828;
const AVANCO_PLACEHOLDER_PX = 189.75;
const TINTA_PLACEHOLDER_PX = 187.83;
const AVANCO_ATE_6_PX = 182.55;

/** Valor em px de uma declaração CSS simples, ou null. @param {string|undefined} valor @returns {number|null} */
function px(valor) {
  const m = /^(-?(?:\d+\.?\d*|\.\d+))px$/.exec((valor || '').trim());
  return m ? Number(m[1]) : null;
}

/** Lê as declarações da regra `.livros-arxiv input{...}` dentro da função do shim. @returns {Record<string,string>} */
function declaracoesDoOverride() {
  const inicio = shim.indexOf('function aplicarEstiloPlaceholderArxiv()');
  assert.ok(inicio >= 0, 'função aplicarEstiloPlaceholderArxiv ausente no shim');
  const corpo = shim.slice(inicio);
  const estilo = corpo.match(/estilo\.textContent\s*=\s*'([^']+)'/);
  assert.ok(estilo, 'função do override sem estilo.textContent');
  const regra = /** @type {RegExpMatchArray} */ (estilo)[1];
  const seletor = regra.match(/^\.livros-arxiv input\{([^}]*)\}/);
  assert.ok(seletor, `regra do override fora do escopo .livros-arxiv input: ${regra}`);
  /** @type {Record<string,string>} */
  const decls = {};
  for (const parte of /** @type {RegExpMatchArray} */ (seletor)[1].split(';')) {
    if (!parte.trim()) continue;
    const i = parte.indexOf(':');
    assert.ok(i > 0, `declaração inválida na regra do override: ${parte}`);
    decls[parte.slice(0, i).trim()] = parte.slice(i + 1).trim();
  }
  return decls;
}

/** Padding horizontal efetivo (px), aplicando `padding-left/right` ou o atalho `padding` sobre o UA do motor. @param {Record<string,string>} decls @param {number} uaPx @returns {{left:number|null,right:number|null}} */
function paddingHorizontal(decls, uaPx) {
  let left = uaPx;
  let right = uaPx;
  if (decls.padding !== undefined) {
    const partes = decls.padding.split(/\s+/);
    const mapa = partes.length === 1 ? [partes[0], partes[0], partes[0], partes[0]]
      : partes.length === 2 ? [partes[0], partes[1], partes[0], partes[1]]
      : partes.length === 3 ? [partes[0], partes[1], partes[2], partes[1]]
      : [partes[0], partes[1], partes[2], partes[3]];
    right = px(mapa[1]);
    left = px(mapa[3]);
  }
  if (decls['padding-left'] !== undefined) left = px(decls['padding-left']);
  if (decls['padding-right'] !== undefined) right = px(decls['padding-right']);
  return {left, right};
}

test('placeholder do arXiv cabe inteiro com a geometria fiel (padding horizontal 2px, sem compressão)', () => {
  assert.equal(PLACEHOLDER, 'Link ou número, como 1706.03762');
  const decls = declaracoesDoOverride();
  assert.equal(decls['letter-spacing'], undefined, 'override não comprime o texto com letter-spacing');
  assert.equal(decls['font-size'], undefined, 'override não muda a fonte');
  assert.equal(decls['font-family'], undefined, 'override não muda a fonte');
  assert.equal(decls['width'], undefined, 'override não muda a caixa');
  assert.equal(decls.height, undefined, 'override não muda a caixa');
  const {left, right} = paddingHorizontal(decls, PADDING_UA_WEBKIT_PX);
  assert.equal(left, PADDING_UA_CHROMIUM_PX, 'padding-left devolve o UA do Chromium fiel (2px)');
  assert.equal(right, PADDING_UA_CHROMIUM_PX, 'padding-right devolve o UA do Chromium fiel (2px)');
  const conteudo = CAIXA_PX - 2 * BORDA_PX - /** @type {number} */ (left) - /** @type {number} */ (right);
  assert.equal(conteudo, 190, 'caixa de conteúdo igual à fiel (190px)');
  assert.ok(AVANCO_PLACEHOLDER_PX <= conteudo, `avanço ${AVANCO_PLACEHOLDER_PX}px cabe no conteúdo ${conteudo}px`);
  const tintaInicio = BORDA_PX + /** @type {number} */ (left) + LSB_L_PX;
  assert.ok(Math.abs(tintaInicio - (BORDA_PX + PADDING_UA_CHROMIUM_PX + LSB_L_PX)) < 1e-9, 'tinta começa onde a fiel (5,12px da borda externa)');
  const tintaFim = BORDA_PX + /** @type {number} */ (left) + TINTA_PLACEHOLDER_PX;
  assert.ok(tintaFim < CAIXA_PX - BORDA_PX - /** @type {number} */ (right), `tinta do '2' final (${tintaFim.toFixed(2)}px) dentro da borda de conteúdo (${CAIXA_PX - BORDA_PX - /** @type {number} */ (right)}px)`);
});

test('sem o override o padding de UA do WebKit corta o último dígito (causa medida)', () => {
  const conteudo = CAIXA_PX - 2 * BORDA_PX - 2 * PADDING_UA_WEBKIT_PX;
  assert.equal(conteudo, 182, 'conteúdo WebKit sem override: 182px');
  assert.ok(AVANCO_PLACEHOLDER_PX > conteudo, 'a string inteira não cabe');
  const bordaConteudoDireita = CAIXA_PX - BORDA_PX - PADDING_UA_WEBKIT_PX;
  assert.equal(bordaConteudoDireita, 190);
  const tintaDo6Fim = BORDA_PX + PADDING_UA_WEBKIT_PX + AVANCO_ATE_6_PX - 0.804;
  const tintaDo2Inicio = BORDA_PX + PADDING_UA_WEBKIT_PX + AVANCO_ATE_6_PX + LSB_2_PX;
  assert.ok(tintaDo6Fim <= bordaConteudoDireita, "o '6' ainda aparece inteiro");
  assert.ok(tintaDo2Inicio > bordaConteudoDireita, "o '2' começa depois da borda de conteúdo e some");
});

test('override escopado, casca.html regenerado e CSS da fiel intocado', () => {
  const decls = declaracoesDoOverride();
  assert.deepEqual(Object.keys(decls).sort(), ['padding-left', 'padding-right'], 'só padding horizontal na regra do campo arXiv');
  const regra = '.livros-arxiv input{padding-left:2px;padding-right:2px}';
  assert.ok(shim.includes(regra), 'regra do override presente no shim');
  assert.ok(casca.includes(regra), 'casca.html regenerado carrega a regra');
  assert.ok(!casca.includes('.livros-arxiv input{padding-left:4px;letter-spacing:-0.25px}'), 'casca.html sem o override antigo de letter-spacing');
  assert.ok(cssFiel.includes('.livros-arxiv input{flex:1;min-width:0}'), 'regra fiel do campo intacta');
  assert.ok(!/\.livros-arxiv input\{[^}]*padding/.test(cssFiel), 'livros-estante.css sem padding no campo');
  assert.ok(!/\.livros-arxiv input\{[^}]*letter-spacing/.test(cssFiel), 'livros-estante.css sem letter-spacing no campo');
});
