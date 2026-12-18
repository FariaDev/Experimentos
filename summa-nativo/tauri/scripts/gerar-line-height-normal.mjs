// @ts-check
/* Gerador do `line-height: normal` fiel no porte (fatia line-height-normal-fiel,
   17/12): lê `casca-real/src/** \/*.css` (cópia fiel 1.5.3), os tokens `--fs-*` de `casca-real/style.css` e a tabela medida (`capturas-line-height-normal/ fiel.json` × `porte-webkit.json`) e emite `line-height: <px da tabela>` por regra com `font-size` literal/`--fs-*` cuja cascata fiel é `normal`, só onde fiel ≠ WebKit. Heurística e lacunas: seção "Gerador 17/12" do RESULTADO-LINE-HEIGHT-NORMAL-FIEL.md; fora: `line-height`/`font` com `/` no bloco, herança/cascata de line-height explícito (prefixo, família `x`/`x-filho`, `body`/`:root` do arquivo), KaTeX, tamanhos relativos (`em`, `pt`, `calc`, `clamp`, `var(--reading-*)`, `var(--qr-*)`) e folhas inline em `.mjs`; tamanho fora da tabela é ERRO com recebido e esperados. Puro nas funções exportadas; a CLI grava o módulo versionado `casca-real/line-height-normal-gerado.mjs`. Uso: `node scripts/gerar-line-height-normal.mjs`. */
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const RAIZ = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const ARQ_ESTILO = path.join(RAIZ, 'casca-real', 'style.css');
const DIR_CSS = path.join(RAIZ, 'casca-real', 'src');
const DIR_MEDICAO = path.join(RAIZ, 'capturas-line-height-normal');
const DESTINO = path.join(RAIZ, 'casca-real', 'line-height-normal-gerado.mjs');
const FAMILIAS = ['sans', 'mono', 'serif'];
const TAGS_HTML = ['label', 'button', 'input', 'select', 'textarea', 'summary', 'table', 'dialog', 'form', 'img', 'svg', 'header', 'footer', 'nav', 'main', 'aside', 'section', 'article', 'span', 'div', 'p', 'ul', 'ol', 'li', 'pre', 'code'];
const REGEX_CSS_MJS = /\b(?:export\s+)?(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*`([\s\S]*?)`;/g;
const REGEX_STYLE_TEXT_MJS = /\bstyle\.textContent\s*=\s*`([\s\S]*?)`;/g;
const REGEX_INLINE_STYLE_MJS = /([A-Za-z_$][\w$]*)\.setAttribute\(\s*['"]style['"]\s*,\s*(['"`])([\s\S]*?)\2\s*\)/g;
/** @param {string} texto @returns {string} */
function escaparRegex(texto) {
  return texto.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
/** Extrai o CSS embutido em um arquivo `.mjs` de `casca-real/src` (constantes `CSS`/`*_CSS`, `style.textContent = \`...\`` e estilos inline com seletor id/classe no próprio elemento). @param {string} fonte @returns {string} */
export function extrairCssDeMjs(fonte) {
  /** @type {Array<{indice: number, css: string}>} */
  const achados = [];
  for (const m of fonte.matchAll(REGEX_CSS_MJS)) {
    const nome = m[1];
    if (!/(?:^|_)CSS(?:_|$)/.test(nome) && !/^CSS_/.test(nome)) continue;
    achados.push({indice: m.index ?? 0, css: m[2]});
  }
  for (const m of fonte.matchAll(REGEX_STYLE_TEXT_MJS)) {
    achados.push({indice: m.index ?? 0, css: m[1]});
  }
  for (const m of fonte.matchAll(REGEX_INLINE_STYLE_MJS)) {
    const declaracoes = m[3];
    if (!/(?:^|;)\s*(?:font-size|font)\s*:/i.test(declaracoes)) continue;
    const nomeVar = m[1];
    const antes = fonte.slice(0, m.index ?? 0);
    const criacao = [...antes.matchAll(new RegExp(`\\b(?:const|let|var)\\s+${escaparRegex(nomeVar)}\\s*=\\s*(?:make|el|element)\\([^;]*?\\{([^}]*)\\}`, 'g'))].pop();
    if (!criacao) continue;
    const attrs = criacao[1];
    const id = /\bid\s*:\s*['"]([^'"]+)['"]/.exec(attrs)?.[1];
    const classe = /\bclass(?:Name)?\s*:\s*['"]([^'"]+)['"]/.exec(attrs)?.[1]?.split(/\s+/).filter(Boolean)[0];
    const seletor = id ? `#${id}` : classe ? `.${classe}` : '';
    if (seletor) achados.push({indice: m.index ?? 0, css: `${seletor}{${declaracoes}}`});
  }
  achados.sort((a, b) => a.indice - b.indice);
  return achados.map((a) => a.css).join('\n');
}
/** Classes de contêiner montadas pelo JS do módulo (diálogo `study-dialog` etc.), para herança de `line-height` explícito de ancestral em DOM montado em JS. @param {string} fonte @returns {Set<string>} */
export function extrairClassesDeMjs(fonte) {
  const classes = new Set();
  for (const m of fonte.matchAll(/(?:element|el|make|node)\(\s*['"](dialog|form)['"]\s*,\s*\{[^}]*\bclass(?:Name)?\s*:\s*['"]([^'"]+)['"]/g)) {
    for (const nome of m[2].split(/\s+/)) {
      if (/^[A-Za-z_][\w-]*$/.test(nome)) classes.add(`.${nome}`);
    }
  }
  return classes;
}
/** @typedef {{prop: string, valor: string}} Declaracao */
/** @typedef {{arquivo: string, contexto: string[], seletor: string, declaracoes: Declaracao[]}} RegraCss */
/** @typedef {{familia: string, peso: number, italica: boolean, tamanhoPx: number, caixaAltura: number}} CelulaMedida */
/** @typedef {{fiel: number, webkit: number}} ParMedido */
/** @typedef {{porFamilia: Record<string, Record<string, ParMedido>>, tamanhos: number[]}} TabelaMedida */
/** @typedef {{arquivo: string, seletor: string, contexto: string[], familia: string, tamanhoPx: number, valorPx: number}} RegraGerada */
/** @typedef {{css: string, regras: RegraGerada[], porArquivo: Record<string, number>}} SaidaGerador */
/** Remove comentários CSS (troca por vazio; seletores/valores não têm `/*`). @param {string} css @returns {string} */
export function removerComentariosCss(css) {
  return css.replace(/\/\*[\s\S]*?\*\//g, '');
}
/** Divide um texto por um separador de topo, respeitando aspas, parênteses e colchetes. @param {string} texto @param {string} separador @returns {string[]} */
function dividirTopo(texto, separador) {
  const partes = [];
  let inicio = 0;
  let parenteses = 0;
  let colchetes = 0;
  let aspas = '';
  for (let i = 0; i < texto.length; i++) {
    const c = texto[i];
    if (aspas) {
      if (c === '\\') { i += 1; continue; }
      if (c === aspas) aspas = '';
      continue;
    }
    if (c === '"' || c === "'") { aspas = c; continue; }
    if (c === '(') parenteses += 1;
    else if (c === ')') parenteses -= 1;
    else if (c === '[') colchetes += 1;
    else if (c === ']') colchetes -= 1;
    else if (c === separador && parenteses === 0 && colchetes === 0) {
      partes.push(texto.slice(inicio, i));
      inicio = i + 1;
    }
  }
  partes.push(texto.slice(inicio));
  return partes;
}
/** Declarações de um bloco CSS, na ordem do texto. @param {string} corpo @returns {Declaracao[]} */
function lerDeclaracoes(corpo) {
  const declaracoes = [];
  for (const bruta of dividirTopo(corpo, ';')) {
    const texto = bruta.trim();
    if (!texto) continue;
    const corte = texto.indexOf(':');
    if (corte < 0) continue;
    declaracoes.push({prop: texto.slice(0, corte).trim().toLowerCase(), valor: texto.slice(corte + 1).trim()});
  }
  return declaracoes;
}
/** Regras de estilo de um CSS (recursivo em @media/@container/@supports/@layer/@starting-style/@scope; @font-face/@keyframes/@page ignorados). @param {string} css @param {string} arquivo @returns {RegraCss[]} */
export function lerRegrasCss(css, arquivo) {
  const regras = [];
  const analisar = (/** @type {string} */ texto, /** @type {string[]} */ contexto) => {
    const limpo = removerComentariosCss(texto).replace(/\r\n/g, '\n');
    let i = 0;
    while (i < limpo.length) {
      while (i < limpo.length && /[\s;]/.test(limpo[i])) i += 1;
      if (i >= limpo.length) break;
      let j = i;
      let parenteses = 0;
      let colchetes = 0;
      let aspas = '';
      while (j < limpo.length) {
        const c = limpo[j];
        if (aspas) {
          if (c === '\\') { j += 2; continue; }
          if (c === aspas) aspas = '';
          j += 1;
          continue;
        }
        if (c === '"' || c === "'") aspas = c;
        else if (c === '(') parenteses += 1;
        else if (c === ')') parenteses -= 1;
        else if (c === '[') colchetes += 1;
        else if (c === ']') colchetes -= 1;
        else if ((c === '{' || c === ';') && parenteses === 0 && colchetes === 0) break;
        j += 1;
      }
      if (j >= limpo.length) break;
      const preludio = limpo.slice(i, j).trim();
      if (limpo[j] === ';') { i = j + 1; continue; }
      let k = j + 1;
      let profundidade = 1;
      let aspasCorpo = '';
      while (k < limpo.length && profundidade > 0) {
        const c = limpo[k];
        if (aspasCorpo) {
          if (c === '\\') { k += 2; continue; }
          if (c === aspasCorpo) aspasCorpo = '';
        } else if (c === '"' || c === "'") aspasCorpo = c;
        else if (c === '{') profundidade += 1;
        else if (c === '}') profundidade -= 1;
        k += 1;
      }
      const corpo = limpo.slice(j + 1, k - 1);
      if (preludio.startsWith('@')) {
        const at = /^@([a-zA-Z-]+)/.exec(preludio)?.[1]?.toLowerCase() || '';
        const aninhaveis = ['media', 'supports', 'container', 'layer', 'starting-style', 'scope'];
        if (aninhaveis.includes(at)) analisar(corpo, [...contexto, preludio]);
      } else if (preludio) {
        regras.push({arquivo, contexto, seletor: preludio, declaracoes: lerDeclaracoes(corpo)});
      }
      i = k;
    }
  };
  analisar(css, []);
  return regras;
}
/** Tokens `--fs-*` do `:root` de style.css (a escala do app). @param {string} cssStyle @returns {Record<string, number>} */
export function lerTokensFieis(cssStyle) {
  const limpo = removerComentariosCss(cssStyle).replace(/\r\n/g, '\n');
  const bloco = /:root\s*\{([^}]*)\}/.exec(limpo);
  if (!bloco) {
    throw new Error(`lerTokensFieis: recebido style.css sem bloco :root; esperado os tokens --fs-* da escala`);
  }
  const tokens = {};
  for (const decl of lerDeclaracoes(bloco[1])) {
    const achado = /^(--fs-[a-z0-9-]+)$/.exec(decl.prop);
    const px = /^([0-9]*\.?[0-9]+)px$/.exec(decl.valor);
    if (achado && px) tokens[achado[1]] = Number(px[1]);
  }
  if (!Object.keys(tokens).length) {
    throw new Error(`lerTokensFieis: recebido ${JSON.stringify(bloco[1].slice(0, 80))}; esperado tokens --fs-* em px no :root`);
  }
  return tokens;
}
/** Tabela medida (fiel Chromium × WebKit) por família × tamanho; só peso 400 não itálico (os três pesos medidos têm métricas idênticas). @param {{celulas?: CelulaMedida[]}} fielJson @param {{celulas?: CelulaMedida[]}} webkitJson @returns {TabelaMedida} */
export function montarTabelaMedida(fielJson, webkitJson) {
  const celulasFiel = fielJson?.celulas;
  const celulasWebkit = webkitJson?.celulas;
  if (!Array.isArray(celulasFiel) || !Array.isArray(celulasWebkit)) {
    throw new Error(`montarTabelaMedida: recebido fiel=${JSON.stringify(Object.keys(fielJson || {}))} webkit=${JSON.stringify(Object.keys(webkitJson || {}))}; esperado {celulas: [...]} da sonda`);
  }
  /** @param {CelulaMedida[]} celulas @returns {Map<string, number>} */
  const indexar = (celulas) => {
    const mapa = new Map();
    for (const c of celulas) {
      if (c.italica || c.peso !== 400) continue;
      mapa.set(`${c.familia}|${c.tamanhoPx}`, c.caixaAltura);
    }
    return mapa;
  };
  const fiel = indexar(celulasFiel);
  const webkit = indexar(celulasWebkit);
  /** @type {Record<string, Record<string, ParMedido>>} */
  const porFamilia = {};
  const tamanhos = new Set();
  for (const familia of FAMILIAS) {
    porFamilia[familia] = {};
    for (const [chave, valorFiel] of fiel) {
      const [familiaCelula, tamanhoTexto] = chave.split('|');
      if (familiaCelula !== familia) continue;
      const valorWebkit = webkit.get(chave);
      if (typeof valorWebkit !== 'number') {
        throw new Error(`montarTabelaMedida: recebido ${chave} só na fiel; esperado célula WebKit para ${chave}`);
      }
      const tamanho = Number(tamanhoTexto);
      porFamilia[familia][String(tamanho)] = {fiel: valorFiel, webkit: valorWebkit};
      tamanhos.add(tamanho);
    }
  }
  return {porFamilia, tamanhos: [...tamanhos].sort((a, b) => a - b)};
}
/** Divide a lista de seletores de uma regra (vírgulas de topo). @param {string} seletor @returns {string[]} */
function dividirSeletores(seletor) {
  return dividirTopo(seletor, ',').map((s) => s.trim()).filter(Boolean);
}
/** Compostos de um seletor complexo (separados por espaço/`>`/`+`/`~` de topo). @param {string} seletor @returns {string[]} */
function dividirCompostos(seletor) {
  const compostos = [];
  let atual = '';
  let parenteses = 0;
  let colchetes = 0;
  let aspas = '';
  const empurrar = () => { if (atual.trim()) compostos.push(atual.trim()); atual = ''; };
  for (let i = 0; i < seletor.length; i++) {
    const c = seletor[i];
    if (aspas) {
      atual += c;
      if (c === '\\' && i + 1 < seletor.length) { i += 1; atual += seletor[i]; continue; }
      if (c === aspas) aspas = '';
      continue;
    }
    if (c === '"' || c === "'") { aspas = c; atual += c; continue; }
    if (c === '(') { parenteses += 1; atual += c; continue; }
    if (c === ')') { parenteses -= 1; atual += c; continue; }
    if (c === '[') { colchetes += 1; atual += c; continue; }
    if (c === ']') { colchetes -= 1; atual += c; continue; }
    if (parenteses === 0 && colchetes === 0 && (/\s/.test(c) || c === '>' || c === '+' || c === '~')) {
      empurrar();
      continue;
    }
    atual += c;
  }
  empurrar();
  return compostos;
}
/** Tokens tipados de um composto: `.classe`, `#id` e `tag:nome`. @param {string} composto @returns {Set<string>} */
function tokensDoComposto(composto) {
  const tokens = new Set();
  const semAtributos = composto.replace(/\[[^\]]*\]/g, '');
  for (const m of semAtributos.matchAll(/#([a-zA-Z_][\w-]*)/g)) tokens.add(`#${m[1]}`);
  for (const m of semAtributos.matchAll(/\.([a-zA-Z_][\w-]*)/g)) tokens.add(`.${m[1]}`);
  let resto = semAtributos.replace(/#[a-zA-Z_][\w-]*/g, '').replace(/\.[a-zA-Z_][\w-]*/g, '');
  let anterior = '';
  while (anterior !== resto) {
    anterior = resto;
    resto = resto.replace(/::?[a-zA-Z-]+\([^()]*\)/g, '');
  }
  resto = resto.replace(/::?[a-zA-Z-]+/g, '').replace(/\([^)]*\)/g, '');
  const tag = /^([a-zA-Z][a-zA-Z0-9-]*)/.exec(resto);
  if (tag) tokens.add(`tag:${tag[1].toLowerCase()}`);
  return tokens;
}
/** Um composto da regra com line-height pode casar com o composto candidato? @param {Set<string>} lh @param {Set<string>} cand @param {boolean} tagSozinhaPodeCasar @returns {boolean} */
function compostoCombina(lh, cand, tagSozinhaPodeCasar) {
  if (!lh.size) return false;
  const tagsCand = [...cand].filter((t) => t.startsWith('tag:'));
  const tagsSufixo = new Set();
  for (const token of cand) {
    if (!token.startsWith('.')) continue;
    for (const tag of TAGS_HTML) if (token.slice(1).endsWith(`-${tag}`)) tagsSufixo.add(`tag:${tag}`);
  }
  const tags = tagsCand.length ? tagsCand : [...tagsSufixo];
  for (const token of lh) {
    if (token.startsWith('tag:')) {
      if (tags.length) { if (!tags.includes(token)) return false; continue; }
      if (lh.size === 1 && !tagSozinhaPodeCasar) return false;
      continue;
    }
    if (cand.has(token)) continue;
    const prefixo = token.slice(1) + '-';
    const estende = [...cand].some((c) => c[0] === token[0] && c.slice(1).startsWith(prefixo));
    if (!estende) return false;
  }
  return true;
}
/** O seletor candidato herda/casa line-height explícito de outro seletor? @param {string} candSel @param {string} lhSel @param {boolean} [permitirTagDesconhecida] @returns {boolean} */
function seletorConflita(candSel, lhSel, permitirTagDesconhecida = true) {
  const compostosCand = dividirCompostos(candSel).map(tokensDoComposto);
  const compostosLh = dividirCompostos(lhSel).map(tokensDoComposto);
  if (!compostosCand.length || !compostosLh.length) return false;
  for (let inicio = 0; inicio + compostosLh.length <= compostosCand.length; inicio++) {
    let casa = true;
    for (let k = 0; k < compostosLh.length; k++) {
      const ultimo = k === compostosLh.length - 1;
      if (!compostoCombina(compostosLh[k], compostosCand[inicio + k], permitirTagDesconhecida && ultimo && compostosLh.length > 1)) {
        casa = false;
        break;
      }
    }
    if (casa) return true;
  }
  return false;
}
/** Herança de `line-height` explícito por ancestral de classe montada em JS: o seletor candidato não repete a classe do ancestral (ex.: `.study-search-filter-summary p` dentro de `dialog.study-dialog`), então a prova de que o módulo monta o ancestral vem das classes do próprio `.mjs`. @param {string} candSel @param {string} lhSel @param {Set<string>} classesAncora @returns {boolean} */
function conflitaComAncora(candSel, lhSel, classesAncora) {
  if (!classesAncora.size) return false;
  const cc = dividirCompostos(candSel).map(tokensDoComposto);
  const cl = dividirCompostos(lhSel).map(tokensDoComposto);
  if (cl.length < 2 || !cc.length) return false;
  const lastCand = cc[cc.length - 1];
  const lastLh = cl[cl.length - 1];
  if (![...lastCand].some((t) => t.startsWith('tag:'))) return false;
  if (!compostoCombina(lastLh, lastCand, true)) return false;
  for (let k = 0; k < cl.length - 1; k++) {
    if (![...cl[k]].some((t) => t.startsWith('.') && classesAncora.has(t))) return false;
  }
  return true;
}
/** @param {RegraCss} regra @returns {boolean} */
function temLineHeightExplicito(regra) {
  return regra.declaracoes.some((d) => d.prop === 'line-height' || (d.prop === 'font' && d.valor.includes('/')));
}
/** @param {Declaracao[]} declaracoes @param {Record<string, number>} tokens @returns {{px: number, valor: string} | null | 'token-desconhecido'} */
function resolverTamanhoLiteral(declaracoes, tokens) {
  const literais = declaracoes.filter((d) => d.prop === 'font-size');
  if (literais.length) {
    const valor = literais[literais.length - 1].valor.replace(/\s*!important\s*$/i, '').trim();
    const token = /^var\(\s*(--fs-[a-z0-9-]+)(?:\s*,[^)]+)?\s*\)$/i.exec(valor);
    if (token) {
      if (tokens[token[1]] === undefined) return 'token-desconhecido';
      return {px: tokens[token[1]], valor};
    }
    const px = /^([0-9]*\.?[0-9]+)px$/i.exec(valor);
    if (px) return {px: Number(px[1]), valor};
    return null;
  }
  const atalhos = declaracoes.filter((d) => d.prop === 'font');
  if (!atalhos.length) return null;
  const valor = atalhos[atalhos.length - 1].valor.trim();
  if (valor.includes('/')) return null;
  const pedacos = valor.split(/\s+/);
  if (pedacos.some((p) => /^(?:inherit|initial|unset|revert|revert-layer)$/i.test(p))) return null;
  for (const pedaco of pedacos) {
    const token = /^var\(\s*(--fs-[a-z0-9-]+)(?:\s*,[^)]+)?\s*\)$/i.exec(pedaco);
    if (token) {
      if (tokens[token[1]] === undefined) return 'token-desconhecido';
      return {px: tokens[token[1]], valor: pedaco};
    }
    if (/^[0-9]*\.?[0-9]+px$/i.test(pedaco)) return {px: Number.parseFloat(pedaco), valor: pedaco};
    if (/^var\(/i.test(pedaco) || /^[0-9]*\.?[0-9]+(?:em|pt|rem|%|vw|vh)$/i.test(pedaco) || /^(?:calc|clamp|min|max)\(/i.test(pedaco)) return null;
  }
  return null;
}
/** @param {Declaracao[]} declaracoes @returns {string} */
function familiaDaRegra(declaracoes) {
  const texto = declaracoes.filter((d) => d.prop === 'font-family' || d.prop === 'font').map((d) => d.valor).join(' ');
  if (/font-mono|IBM Plex Mono|monospace/i.test(texto)) return 'mono';
  if (/--serif|STIX Two Text|Georgia|Times New Roman/i.test(texto)) return 'serif';
  return 'sans';
}
/** Arquivos cujas regras top-level de body/html/:root declaram line-height: todos os descendentes herdam o valor explícito, então o arquivo fica fora. @param {RegraCss[]} regras @returns {Set<string>} */
function arquivosComLineHeightGlobal(regras) {
  const arquivos = new Set();
  for (const regra of regras) {
    if (!regra.declaracoes.some((d) => d.prop === 'line-height')) continue;
    for (const sel of dividirSeletores(regra.seletor)) {
      if (/^(?:body|html|:root)(?:\s|$|\[)/i.test(sel.trim())) {
        arquivos.add(regra.arquivo);
        break;
      }
    }
  }
  return arquivos;
}
/** @param {string} sel @returns {[number, number, number]} */
function especificidade(sel) {
  const s = [0, 0, 0];
  for (const comp of dividirCompostos(sel)) {
    for (const t of tokensDoComposto(comp)) {
      if (t.startsWith('#')) s[0] += 1;
      else if (t.startsWith('.')) s[1] += 1;
      else s[2] += 1;
    }
  }
  return /** @type {[number, number, number]} */ (s);
}
/** @param {[number, number, number]} a @param {[number, number, number]} b @returns {number} */
function compararEspec(a, b) {
  return a[0] - b[0] || a[1] - b[1] || a[2] - b[2];
}
/** O seletor mais específico `t` casa só um subconjunto dos elementos de `s`? Compara compostos exatos (tag igual ou ausente em t; classes/ids de s presentes em t), casando o sujeito no fim. @param {string} t @param {string} s @returns {boolean} */
function refinaSeletor(t, s) {
  const ct = dividirCompostos(t).map(tokensDoComposto);
  const cs = dividirCompostos(s).map(tokensDoComposto);
  if (!ct.length || !cs.length) return false;
  const compRefina = (/** @type {Set<string>} */ alvo, /** @type {Set<string>} */ amplo) => {
    for (const token of alvo) {
      if (token.startsWith('tag:')) {
        const tagsAmplo = [...amplo].filter((x) => x.startsWith('tag:'));
        if (tagsAmplo.length && !amplo.has(token)) return false;
      } else if (!amplo.has(token)) return false;
    }
    return true;
  };
  if (!compRefina(cs[cs.length - 1], ct[ct.length - 1])) return false;
  let i = 0;
  for (let k = 0; k < cs.length - 1; k++) {
    let achou = false;
    for (; i < ct.length - 1; i++) {
      if (compRefina(cs[k], ct[i])) { achou = true; i += 1; break; }
    }
    if (!achou) return false;
  }
  return true;
}
/** Gera as regras de line-height e o CSS compacto a partir das folhas fiéis, tokens e tabela. @param {Array<{arquivo: string, css: string, classesAncora?: Set<string>}>} arquivos @param {Record<string, number>} tokens @param {TabelaMedida} tabela @returns {SaidaGerador} */
export function gerarLineHeightNormal(arquivos, tokens, tabela) {
  const regras = [];
  /** @type {Map<string, Set<string>>} */
  const classesPorArquivo = new Map();
  for (const arquivo of arquivos) {
    regras.push(...lerRegrasCss(arquivo.css, arquivo.arquivo));
    if (arquivo.classesAncora?.size) classesPorArquivo.set(arquivo.arquivo, arquivo.classesAncora);
  }
  const conflitos = [];
  for (const regra of regras) {
    if (!temLineHeightExplicito(regra)) continue;
    for (const sel of dividirSeletores(regra.seletor)) conflitos.push({arquivo: regra.arquivo, seletor: sel});
  }
  const arquivosGlobais = arquivosComLineHeightGlobal(regras);
  /** @type {Array<{regra: RegraCss, seletor: string, ordem: number, spec: [number, number, number], tamanho: {px: number} | null, protegido: boolean, emite: boolean, familia: string, tamanhoPx: number, valorPx: number}>} */
  const itens = [];
  let ordem = 0;
  for (const regra of regras) {
    if (!regra.declaracoes.some((d) => d.prop === 'font-size' || d.prop === 'font')) continue;
    const protegido = temLineHeightExplicito(regra);
    const tamanhoBruto = protegido ? null : resolverTamanhoLiteral(regra.declaracoes, tokens);
    if (tamanhoBruto === 'token-desconhecido') {
      const valor = regra.declaracoes.find((d) => d.prop === 'font-size')?.valor ?? '';
      throw new Error(`gerar-line-height-normal: ${regra.arquivo} ${regra.seletor}: token desconhecido em ${JSON.stringify(valor)}; esperados: ${Object.keys(tokens).sort().join(', ')}`);
    }
    const tamanho = tamanhoBruto && typeof tamanhoBruto === 'object' ? {px: tamanhoBruto.px} : null;
    const familia = familiaDaRegra(regra.declaracoes);
    const classesAncora = classesPorArquivo.get(regra.arquivo) || new Set();
    const permitirTagDesconhecida = !regra.arquivo.endsWith('.mjs');
    for (const sel of dividirSeletores(regra.seletor)) {
      const conflita = conflitos.some((c) => seletorConflita(sel, c.seletor, permitirTagDesconhecida) || conflitaComAncora(sel, c.seletor, classesAncora));
      const item = {
        regra, seletor: sel, ordem: ordem += 1, spec: especificidade(sel), tamanho,
        protegido: protegido || conflita, emite: false, familia, tamanhoPx: tamanho?.px ?? 0, valorPx: 0,
      };
      itens.push(item);
      if (protegido || conflita || arquivosGlobais.has(regra.arquivo) || /\.katex(?:\b|-)/i.test(sel)) continue;
      if (!tamanho) continue;
      const medidas = tabela.porFamilia[familia];
      const medida = medidas?.[String(tamanho.px)];
      if (!medida) {
        throw new Error(`gerar-line-height-normal: ${regra.arquivo} ${regra.seletor}: font-size fora da tabela medida: recebido ${tamanho.px}px (${familia}); esperados: ${tabela.tamanhos.join(', ')} px`);
      }
      if (medida.fiel === medida.webkit) continue;
      item.emite = true;
      item.valorPx = medida.fiel;
    }
  }
  /* Regra menos específica não pode vazar line-height para elemento cujo
     font-size vem de regra mais específica que não emite (13px empatado,
     em/pt/calc, ancestral com line-height): enquanto houver vazamento, tira
     a regra de baixo da cascata. */
  let mudou = true;
  while (mudou) {
    mudou = false;
    for (const s of itens) {
      if (!s.emite) continue;
      for (const t of itens) {
        if (t === s) continue;
        if (t.tamanho && s.tamanho && t.tamanho.px === s.tamanho.px) continue;
        if (!refinaSeletor(t.seletor, s.seletor)) continue;
        const cmp = compararEspec(t.spec, s.spec);
        const vence = cmp > 0 || (cmp === 0 && t.ordem > s.ordem);
        if (!vence) continue;
        if (t.emite || (t.protegido && cmp > 0)) continue;
        s.emite = false;
        mudou = true;
        break;
      }
    }
  }
  const saida = [];
  const porArquivo = {};
  for (const s of itens) {
    if (!s.emite) continue;
    saida.push({
      arquivo: s.regra.arquivo, seletor: s.seletor, contexto: s.regra.contexto,
      familia: s.familia, tamanhoPx: s.tamanhoPx, valorPx: s.valorPx,
    });
    porArquivo[s.regra.arquivo] = (porArquivo[s.regra.arquivo] || 0) + 1;
  }
  const css = saida.map((r) => {
    const corpo = `${r.seletor}{line-height:${r.valorPx}px}`;
    return r.contexto.length ? r.contexto.reduceRight((acc, ctx) => `${ctx}{${acc}}`, corpo) : corpo;
  }).join('');
  return {css, regras: saida, porArquivo};
}
/** Fonte do módulo versionado com o CSS gerado. @param {string} css @returns {string} */
export function montarModuloLineHeightNormal(css) {
  return '// @ts-check\n'
    + '/* GERADO por scripts/gerar-line-height-normal.mjs — não editar à mão.\n'
    + '   CSS de line-height normal medido (fiel × WebKit) para as folhas fiéis de\n'
    + '   casca-real/src; o shim aplica em #shim-line-height-normal. */\n'
    + `export const CSS_LINE_HEIGHT_NORMAL = ${JSON.stringify(css)};\n`;
}
/** @param {string} dir @returns {string[]} */
function listarFontes(dir) {
  const saida = [];
  for (const entrada of fs.readdirSync(dir, {withFileTypes: true}).sort((a, b) => a.name.localeCompare(b.name))) {
    const abs = path.join(dir, entrada.name);
    if (entrada.isDirectory()) saida.push(...listarFontes(abs));
    else if (entrada.name.endsWith('.css') || entrada.name.endsWith('.mjs')) saida.push(abs);
  }
  return saida;
}
/** Casca pura da árvore: lê a árvore fiel e a tabela e devolve o módulo esperado, sem gravar. @returns {{caminho: string, modulo: string, css: string, regras: RegraGerada[], porArquivo: Record<string, number>}} */
export function calcularModuloLineHeightNormalDaArvore() {
  const tokens = lerTokensFieis(fs.readFileSync(ARQ_ESTILO, 'utf8'));
  const arquivos = [];
  for (const abs of listarFontes(DIR_CSS)) {
    const arquivo = path.relative(RAIZ, abs).split(path.sep).join('/');
    if (abs.endsWith('.css')) {
      arquivos.push({arquivo, css: fs.readFileSync(abs, 'utf8')});
    } else {
      const fonte = fs.readFileSync(abs, 'utf8');
      const css = extrairCssDeMjs(fonte);
      if (!css.trim()) continue;
      arquivos.push({arquivo, css, classesAncora: extrairClassesDeMjs(fonte)});
    }
  }
  const fiel = JSON.parse(fs.readFileSync(path.join(DIR_MEDICAO, 'fiel.json'), 'utf8'));
  const webkit = JSON.parse(fs.readFileSync(path.join(DIR_MEDICAO, 'porte-webkit.json'), 'utf8'));
  const tabela = montarTabelaMedida(fiel, webkit);
  const gerado = gerarLineHeightNormal(arquivos, tokens, tabela);
  return {caminho: DESTINO, modulo: montarModuloLineHeightNormal(gerado.css), ...gerado};
}
/** Casca CLI: lê a árvore fiel e a tabela, grava o módulo versionado. @returns {{caminho: string, alterado: boolean, css: string, regras: RegraGerada[], porArquivo: Record<string, number>}} */
export function gerarLineHeightNormalDaArvore() {
  const calculado = calcularModuloLineHeightNormalDaArvore();
  const anterior = fs.existsSync(DESTINO) ? fs.readFileSync(DESTINO, 'utf8') : '';
  const alterado = anterior !== calculado.modulo;
  if (alterado) fs.writeFileSync(DESTINO, calculado.modulo);
  const {modulo: _modulo, ...resultado} = calculado;
  return {alterado, ...resultado};
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const resultado = gerarLineHeightNormalDaArvore();
  const arquivos = Object.keys(resultado.porArquivo).length;
  console.log(`gerar-line-height-normal: ${resultado.alterado ? 'regenerado' : 'inalterado'} (${resultado.regras.length} regras em ${arquivos} arquivos) -> ${resultado.caminho}`);
}
