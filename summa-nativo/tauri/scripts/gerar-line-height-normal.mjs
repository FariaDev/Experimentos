// @ts-check
/* Gerador do `line-height: normal` fiel no porte (fatias line-height-normal-fiel e line-height-lacunas, 17–18/12): lê `casca-real/src/** \/*.css` e o CSS embutido em `.mjs` de `casca-real/src` (constantes `CSS`/`*_CSS`, `style.textContent` e estilos inline com id/classe), os tokens px de `casca-real/style.css` e a tabela medida (`capturas-line-height-normal/fiel.json` × `porte-webkit.json`), e emite `line-height: <px da tabela>` por regra com `font-size` determinável cuja cascata fiel é `normal`, só onde fiel ≠ WebKit. Resolve px, `--fs-*` (inclusive com fallback), `pt`, `calc/min/max/clamp` de constantes e `var(...)` com definição única; `em`, `clamp` com cqw/vw, variáveis de múltiplos contextos dinâmicos e shorthands herdados ficam na lista `lacunas` com motivo. Regras dirigidas para DOM montado em JS/`#tutor-state` só entram com prova de `normal` na 1.5.3. Fora: `line-height`/`font` com `/` no bloco, herança/cascata de line-height explícito (prefixo, família `x`/`x-filho`, ancestral de módulo `.mjs`, `body`/`:root` do arquivo), KaTeX e a folha do iframe de atividades; tamanho literal/`--fs-*` fora da tabela é ERRO com recebido e esperados. Puro nas funções exportadas; a CLI grava o módulo versionado `casca-real/line-height-normal-gerado.mjs`. Uso: `node scripts/gerar-line-height-normal.mjs`. */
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
const ARQUIVOS_LINE_HEIGHT_IFRAME = new Set(['casca-real/src/quadro/kit-roteiro/roteiro.css']);
/* Regras dirigidas para DOM montado por JS / herança que a heurística estática
   não alcança: cada uma tem prova de `line-height: normal` na 1.5.3 (fonte +
   captura quando existe) e valor da tabela medida. O seletor é específico. */
const REGRAS_DIRIGIDAS_PROVADAS = [
  {
    seletor: '#tutor-state .chat-empty',
    arquivo: 'casca-real/src/support-sidechat.css',
    contexto: [],
    familia: 'sans',
    tamanhoPx: 12,
    prova: 'tutor-state.mjs:85-90 insere p.chat-empty em #tutor-state; support-sidechat.css:75 font-size:var(--fs-sm) sem line-height; capturas-opencode-popover-rolagem/fiel-claro-rolagem-fim.json mostra p 12px com altura 16 (normal) em #tutor-state',
  },
  {
    seletor: '.livros-marcas-ir q',
    arquivo: 'casca-real/src/livros/leitor.css',
    contexto: [],
    familia: 'serif',
    tamanhoPx: 13,
    prova: 'marcas-view.mjs:70 monta <q> em button.livros-marcas-ir; leitor.css:60 só declara font-family:var(--serif) sem font-size/line-height; :root style.css:175-179 tem font-size:var(--fs-md)=13px; nenhum ancestral declara line-height',
  },
  {
    seletor: '.livros-marcas-form q',
    arquivo: 'casca-real/src/livros/leitor.css',
    contexto: [],
    familia: 'serif',
    tamanhoPx: 13,
    prova: 'marcas-view.mjs:110 monta <q> em form.livros-marcas-form; leitor.css:60 só declara font-family:var(--serif) sem font-size/line-height; :root style.css:175-179 tem font-size:var(--fs-md)=13px; nenhum ancestral declara line-height',
  },
];
/* Elementos de DOM montado por JS que já herdam/casam line-height explícito de
   outro seletor fora do alcance do prefixo estático: não emitir regra nova. */
const SELETORES_NAO_EMITIR_PROVADOS = new Map([
  ['.mesa-bkp .mesa-bkp-check', 'herda line-height:1.5 de #mesa-backup-panel .mesa-bkp-check (study-tools.css:51; diálogo #mesa-backup-panel em backup-panel.mjs:43)'],
  ['.code-lang', 'herda line-height:1.6 de .message (desk/src/tutor/tutor-chat.css:146; .code-lang :230 só fixa font-size:var(--fs-2xs)=11px; .codeblock>.code-head dentro de .message.body em markdown.mjs:277-281/talkview.core.js:424-428)'],
  ['.study-notes-dialog #study-note-quote', 'é <textarea> (pdf-notes.mjs:388) e casa textarea{line-height:1.5} de composer/composer.css:173-178; o id sem tag não conflita na heurística e o override de 16.5px encolhia a caixa de 63px para 54px (e causava 74,9% / 73.158 pm de tinta-dialogo em b11sel)'],
  ['.phone-address code', 'herda line-height:1.45 (15,95px em 11px) de .phone-pop p (composer.css:303) porque p.phone-address (index.html:217) é o p casado; o override gerado de 14.5px vencia a herança e fazia a URL de 2 linhas medir 29px em vez de 32px (42 CAIXA da Onda 1 phonepar)'],
  ['.img-wrap .img-copy', 'herda line-height:1.6 de .message (tutor-chat.css:146); .img-wrap .img-copy (tutor-chat.css:272-275) só fixa font-size:var(--fs-xs)=11px → 17,6px; o override de 14.5px errava (auditoria 24-lh)'],
  ['.note-heading', 'herda line-height:1.6 de .message (tutor-chat.css:146); .note-heading (tutor-chat.css:367) fixa font-size:var(--fs-sm)=12px → 19,2px; o override de 16px errava (auditoria 24-lh)'],
  ['.quiz-sent', 'herda line-height:1.6 de .message (tutor-chat.css:146); .quiz-pending,.quiz-sent,.quiz-dismissed (tutor-chat.css:358) fixam font-size:var(--fs-sm)=12px → 19,2px; o override de 16px errava (auditoria 24-lh)'],
  ['.quiz-pending', 'herda line-height:1.6 de .message (tutor-chat.css:146); .quiz-pending,.quiz-sent,.quiz-dismissed (tutor-chat.css:358) fixam font-size:var(--fs-sm)=12px → 19,2px; o override de 16px errava (auditoria 24-lh)'],
  ['.quiz-dismissed', 'herda line-height:1.6 de .message (tutor-chat.css:146); .quiz-pending,.quiz-sent,.quiz-dismissed (tutor-chat.css:358) fixam font-size:var(--fs-sm)=12px → 19,2px; o override de 16px errava (auditoria 24-lh)'],
  ['.quiz-note', 'herda line-height:1.6 de .message (tutor-chat.css:146); .quiz-note (tutor-chat.css:361) fixa font-size:var(--fs-sm)=12px → 19,2px; o override de 16px errava (auditoria 24-lh)'],
  ['.quiz-explain', 'herda line-height:1.6 de .message (tutor-chat.css:146); .quiz-explain (tutor-chat.css:362) fixa font-size:var(--fs-sm)=12px → 19,2px; o override de 16px errava (auditoria 24-lh)'],
  ['.quiz-details', 'herda line-height:1.6 de .message (tutor-chat.css:146); .quiz-details (tutor-chat.css:312) fixa font-size:var(--fs-xs)=11px → 17,6px; o override de 14.5px errava (auditoria 24-lh)'],
  ['.quiz-question-block .cq-header', 'é <h3> (cards-view.mjs:166) e casa .message :is(h1,h2,h3,h4){line-height:1.35} (tutor-chat.css:202); .quiz-question-block .cq-header (tutor-chat.css:342) fixa font-size:var(--fs-sm)=12px → 16,2px; o override de 16px errava (auditoria 24-lh)'],
  ['.history-media-note', 'herda line-height:1.6 de .message (tutor-chat.css:146); .history-media-note (tutor-chat.css:285) fixa font-size:var(--fs-sm)=12px → 19,2px; o override de 16px errava (auditoria 24-lh)'],
  ['.history-media-retry', 'herda line-height:1.6 de .message (tutor-chat.css:146); .history-media-retry (tutor-chat.css:288) fixa font-size:var(--fs-sm)=12px → 19,2px; o override de 16px errava (auditoria 24-lh)'],
  ['#free-pdf-content', 'é <textarea> (casca.html:739) e casa textarea{line-height:1.5} de composer/composer.css:173-178; #free-pdf-content (free-study.css:163) fixa font-size:var(--fs-sm)=12px → 18px; o override de 16px errava (auditoria 24-lh)'],
  ['.guide-topic code', 'fica em .guide-topic p{line-height:1.6} (help-about.css:71); .guide-topic code (help-about.css:74) fixa font-size:var(--fs-sm)=12px → 19,2px; o override de 16px errava (auditoria 24-lh)'],
  ['#composer-foot>#context-line', 'casa #context-line{line-height:1.3} (style.css:293-297); #composer-foot>#context-line (composer.css:490) fixa font-size:var(--fs-sm)=12px → 15,6px; o override de 16px errava (auditoria 24-lh)'],
  ['.livros-resolver', 'no modo texto o botão .livros-resolver.livros-texto-resolver (leitura-texto.mjs:80) fica em .livros-texto{line-height:1.6} (leitor.css:101) com .livros-texto-resolver (leitor.css:118) e .livros-resolver (leitor.css:168) em font-size:var(--fs-sm)=12px → 19,2px; o override de 16px errava no modo texto (modo página segue 16; auditoria 24-lh)'],
  ['.release-badge', 'herda line-height:1.5 de .release-steps (release-notes.css:18); .release-badge (release-notes.css:34) fixa font-size:var(--fs-xs)=11px → 16,5px; o override de 14.5px errava (auditoria 24-lh)'],
  ['.release-signup', 'herda line-height:1.5 de .release-steps (release-notes.css:18); .release-signup (release-notes.css:35) fixa font-size:var(--fs-sm)=12px → 18px; o override de 16px errava (auditoria 24-lh)'],
  ['.release-login-body p', 'herda line-height:1.5 de .release-steps (release-notes.css:18); .release-login-body p (release-notes.css:38) fixa font-size:var(--fs-sm)=12px → 18px; o override de 16px errava (auditoria 24-lh)'],
  ['.release-command code', 'herda line-height:1.5 de .release-steps (release-notes.css:18); .release-command code (release-notes.css:40) fixa font-size:var(--fs-sm)=12px → 18px; o override de 16px errava (auditoria 24-lh)'],
  ['.release-login-foot', 'herda line-height:1.5 de .release-steps (release-notes.css:18); .release-login-foot (release-notes.css:45) fixa font-size:var(--fs-sm)=12px → 18px; o override de 16px errava (auditoria 24-lh)'],
  ['.pdf-panel>.pdf-title :is(strong,.pdf-select,.page-number)', 'emitida sob @container reader-bar (max-width:330px) (readers.css:172-173); o :is(...) casa strong, que tem line-height:var(--ctl)=28px explícito em .pdf-panel>.pdf-title strong (readers.css:146), e a especificidade do :is vence — o override de 16px sobrescreveria os 28px (auditoria 24-lh)'],
]);
/* Família provada por herança de regra separada no DOM de JS (o <g class="tr-z">
   recebe serif em trio.css:27 e os <text class="tr-z1/tr-z2"> filhos a herdam,
   com o tamanho de trio.css:28-29). */
const FAMILIA_PROVADA_POR_SELETOR = new Map([
  ['.mascote .tr-z1', 'serif'],
  ['.mascote .tr-z2', 'serif'],
]);
const MOTIVOS_VARIAVEL = {
  '--reading-size': 'varia com :root[data-reading-size] (14/15/16/17px; style.css:156,190-192)',
  '--reading-h1-size': 'calc(var(--reading-size) + 2px) sobre variável que muda por data-reading-size',
  '--reading-h2-size': 'calc(var(--reading-size) + 1px) sobre variável que muda por data-reading-size',
  '--reading-code-size': 'varia com data-reading-size/data-code-size (style.css:166,197-198)',
  '--reading-math-size': '1.09em/1.21em/1.33em e KaTeX com line-height:1.2 explícito',
  '--reading-table-size': 'calc(var(--reading-size) - 3px) sobre variável que muda por data-reading-size',
  '--livros-zoom': 'definida inline por leitor.mjs (zoom variável)',
  '--fit': 'definida inline por template-page.mjs (escala variável)',
  '--text-scale-factor': 'calculada por --total-scale-factor/--min-font-size da camada do PDF.js em runtime',
  '--font-height': 'definida inline pela camada de texto do PDF.js em runtime',
  '--fs-speech': 'definida só em body[data-first-run] #setup (style.css:186; first-run.css excluída pelo line-height global)',
};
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
/** @typedef {{arquivo: string, seletor: string, prop: string, valor: string, resolvidoPx?: number, motivo: string}} LacunaGerador */
/** @typedef {{css: string, regras: RegraGerada[], porArquivo: Record<string, number>, lacunas: LacunaGerador[]}} SaidaGerador */
/** @typedef {{status: 'ok', px: number, relativo: boolean, motivo?: string} | {status: 'indeterminado', motivo: string} | {status: 'token-desconhecido', valor: string}} ResolucaoTamanho */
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
/** Tokens numéricos em px do `:root` de style.css (a escala `--fs-*` e os `--space-*`/medidas usados em `calc()`). @param {string} cssStyle @returns {Record<string, number>} */
export function lerTokensFieis(cssStyle) {
  const limpo = removerComentariosCss(cssStyle).replace(/\r\n/g, '\n');
  const bloco = /:root\s*\{([^}]*)\}/.exec(limpo);
  if (!bloco) {
    throw new Error(`lerTokensFieis: recebido style.css sem bloco :root; esperado os tokens --fs-* da escala`);
  }
  const tokens = {};
  for (const decl of lerDeclaracoes(bloco[1])) {
    const achado = /^(--[a-z0-9-]+)$/.exec(decl.prop);
    const px = /^(-?[0-9]*\.?[0-9]+)px$/.exec(decl.valor);
    if (achado && px) tokens[achado[1]] = Number(px[1]);
  }
  if (!Object.keys(tokens).some((k) => k.startsWith('--fs-'))) {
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
/** @param {number} n @returns {number} */
function arredondarPx(n) {
  return Math.round(n * 1e6) / 1e6;
}
/** @param {string} texto @returns {{nome: string, fallback: string | null} | null} */
function lerChamadaVar(texto) {
  const t = texto.trim();
  if (!/^var\(/i.test(t) || !t.endsWith(')')) return null;
  let profundidade = 0;
  let aspas = '';
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (aspas) {
      if (c === '\\') { i += 1; continue; }
      if (c === aspas) aspas = '';
      continue;
    }
    if (c === '"' || c === "'") { aspas = c; continue; }
    if (c === '(') profundidade += 1;
    else if (c === ')') {
      profundidade -= 1;
      if (profundidade === 0 && i !== t.length - 1) return null;
    }
  }
  if (profundidade !== 0) return null;
  const partes = dividirTopo(t.slice(4, -1), ',').map((p) => p.trim());
  if (!partes.length || !/^--[a-z0-9-]+$/i.test(partes[0])) return null;
  return {nome: partes[0], fallback: partes.length > 1 ? partes.slice(1).join(',').trim() : null};
}
/** @param {string} texto @param {string} funcao @returns {string | null} */
function interiorDeFuncao(texto, funcao) {
  const t = texto.trim();
  if (!new RegExp(`^${funcao}\\(`, 'i').test(t) || !t.endsWith(')')) return null;
  let profundidade = 0;
  let aspas = '';
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (aspas) {
      if (c === '\\') { i += 1; continue; }
      if (c === aspas) aspas = '';
      continue;
    }
    if (c === '"' || c === "'") { aspas = c; continue; }
    if (c === '(') profundidade += 1;
    else if (c === ')') {
      profundidade -= 1;
      if (profundidade === 0 && i !== t.length - 1) return null;
    }
  }
  return profundidade === 0 ? t.slice(t.indexOf('(') + 1, -1).trim() : null;
}
/** @param {string} nome @param {string | null} fallback @param {Record<string, number>} tokens @param {Map<string, Set<string>>} defs @param {Set<string>} vistos @returns {ResolucaoTamanho} */
function resolverVariavel(nome, fallback, tokens, defs, vistos) {
  if (tokens[nome] !== undefined) return {status: 'ok', px: tokens[nome], relativo: !nome.startsWith('--fs-')};
  if (vistos.has(nome)) return {status: 'indeterminado', motivo: `ciclo em var(${nome})`};
  if (defs.has(nome)) {
    const valores = [...defs.get(nome)].sort();
    if (valores.length > 1) {
      return {status: 'indeterminado', motivo: `variável ${nome} tem ${valores.length} valores/contextos (${valores.slice(0, 4).join(', ')})`};
    }
    const resolvido = avaliarExpressaoCss(valores[0], tokens, defs, new Set([...vistos, nome]));
    if (resolvido.status === 'ok') return {status: 'ok', px: resolvido.px, relativo: resolvido.relativo || !nome.startsWith('--fs-')};
    if (resolvido.status === 'indeterminado') return {status: 'indeterminado', motivo: `variável ${nome}: ${resolvido.motivo}`};
    return resolvido;
  }
  if (MOTIVOS_VARIAVEL[/** @type {keyof typeof MOTIVOS_VARIAVEL} */ (nome)]) {
    return {status: 'indeterminado', motivo: MOTIVOS_VARIAVEL[/** @type {keyof typeof MOTIVOS_VARIAVEL} */ (nome)]};
  }
  if (nome.startsWith('--fs-')) return {status: 'token-desconhecido', valor: `var(${nome})`};
  return {status: 'indeterminado', motivo: fallback !== null
    ? `variável ${nome} sem definição única nas folhas (o fallback ${fallback} não prova o contexto de runtime)`
    : `variável ${nome} sem definição única nas folhas`};
}
/** @param {string} texto @param {Record<string, number>} tokens @param {Map<string, Set<string>>} defs @param {Set<string>} vistos @returns {ResolucaoTamanho} */
function avaliarCalc(texto, tokens, defs, vistos) {
  let expressao = '';
  for (let i = 0; i < texto.length;) {
    if (/^var\(/i.test(texto.slice(i, i + 4))) {
      let profundidade = 0;
      let j = i;
      for (; j < texto.length; j++) {
        if (texto[j] === '(') profundidade += 1;
        else if (texto[j] === ')') {
          profundidade -= 1;
          if (profundidade === 0) break;
        }
      }
      if (j >= texto.length) return {status: 'indeterminado', motivo: 'var() sem fechamento em calc()'};
      const chamada = lerChamadaVar(texto.slice(i, j + 1));
      if (!chamada) return {status: 'indeterminado', motivo: 'var() inválido em calc()'};
      const resolvida = resolverVariavel(chamada.nome, chamada.fallback, tokens, defs, vistos);
      if (resolvida.status !== 'ok') return resolvida;
      expressao += `(${resolvida.px})`;
      i = j + 1;
    } else {
      expressao += texto[i];
      i += 1;
    }
  }
  let pos = 0;
  const pular = () => { while (pos < expressao.length && /\s/.test(expressao[pos])) pos += 1; };
  /** @param {string} motivo @returns {never} */
  const indeterminar = (motivo) => { throw new Error(`IND:${motivo}`); };
  /** @returns {number} */
  const fator = () => {
    pular();
    if (expressao[pos] === '+') { pos += 1; return fator(); }
    if (expressao[pos] === '-') { pos += 1; return -fator(); }
    if (expressao[pos] === '(') {
      pos += 1; const valor = expr(); pular();
      if (expressao[pos] !== ')') indeterminar('parêntese sem fechamento em calc()');
      pos += 1; return valor;
    }
    const numero = /^[0-9]*\.?[0-9]+/.exec(expressao.slice(pos));
    if (!numero) indeterminar(`expressão calc() não numérica: ${expressao.slice(pos, pos + 20)}`);
    pos += numero[0].length;
    const unidade = /^[a-zA-Z%]+/.exec(expressao.slice(pos))?.[0]?.toLowerCase() || '';
    pos += unidade.length;
    const valor = Number(numero[0]);
    if (!unidade || unidade === 'px') return valor;
    if (unidade === 'pt') return valor * 96 / 72;
    if (['em', 'rem', 'ch', 'ex'].includes(unidade)) indeterminar(`${unidade} depende do font-size/contexto (contexto não único)`);
    if (['%', 'vw', 'vh', 'cqw', 'cqh'].includes(unidade)) indeterminar(`${unidade} depende do contêiner/viewport (contexto não único)`);
    indeterminar(`unidade ${unidade} não determinável em calc()`);
  };
  /** @returns {number} */
  const termo = () => {
    let valor = fator();
    for (;;) {
      pular();
      const op = expressao[pos];
      if (op !== '*' && op !== '/') return valor;
      pos += 1;
      const outro = fator();
      if (op === '/' && outro === 0) indeterminar('divisão por zero em calc()');
      valor = op === '*' ? valor * outro : valor / outro;
    }
  };
  /** @returns {number} */
  const expr = () => {
    let valor = termo();
    for (;;) {
      pular();
      const op = expressao[pos];
      if (op !== '+' && op !== '-') return valor;
      pos += 1;
      const outro = termo();
      valor = op === '+' ? valor + outro : valor - outro;
    }
  };
  try {
    const valor = expr();
    pular();
    if (pos !== expressao.length) indeterminar(`sobra em calc(): ${expressao.slice(pos)}`);
    return {status: 'ok', px: arredondarPx(valor), relativo: true};
  } catch (erro) {
    const mensagem = erro instanceof Error ? erro.message : String(erro);
    if (mensagem.startsWith('IND:')) return {status: 'indeterminado', motivo: mensagem.slice(4)};
    throw erro;
  }
}
/** @param {string} texto @param {Record<string, number>} tokens @param {Map<string, Set<string>>} defs @param {Set<string>} [vistos] @returns {ResolucaoTamanho} */
function avaliarExpressaoCss(texto, tokens, defs, vistos = new Set()) {
  const valor = String(texto).replace(/\s*!important\s*$/i, '').trim();
  if (!valor) return {status: 'indeterminado', motivo: 'valor de tamanho vazio'};
  const chamadaVar = lerChamadaVar(valor);
  if (chamadaVar) return resolverVariavel(chamadaVar.nome, chamadaVar.fallback, tokens, defs, vistos);
  for (const funcao of ['calc', 'clamp', 'min', 'max']) {
    const interior = interiorDeFuncao(valor, funcao);
    if (interior === null) continue;
    if (funcao === 'calc') return avaliarCalc(interior, tokens, defs, vistos);
    const partes = dividirTopo(interior, ',').map((p) => p.trim());
    if (!partes.length || partes.some((p) => !p)) return {status: 'indeterminado', motivo: `${funcao}() sem argumentos completos`};
    const valores = [];
    for (const parte of partes) {
      const item = avaliarExpressaoCss(parte, tokens, defs, vistos);
      if (item.status !== 'ok') return item;
      valores.push(item.px);
    }
    const resultado = funcao === 'clamp'
      ? Math.max(valores[0], Math.min(valores[1], valores[2]))
      : funcao === 'min' ? Math.min(...valores) : Math.max(...valores);
    return {status: 'ok', px: arredondarPx(resultado), relativo: true};
  }
  const px = /^(-?[0-9]*\.?[0-9]+)px$/i.exec(valor);
  if (px) return {status: 'ok', px: Number(px[1]), relativo: false};
  const pt = /^([0-9]*\.?[0-9]+)pt$/i.exec(valor);
  if (pt) return {status: 'ok', px: arredondarPx(Number(pt[1]) * 96 / 72), relativo: true};
  const em = /^([0-9]*\.?[0-9]+)(em|rem)$/i.exec(valor);
  if (em) return {status: 'indeterminado', motivo: `${em[1]}${em[2]} depende do font-size do pai/raiz (contexto não único)`};
  if (/\b(?:cqw|cqh)\b/i.test(valor)) return {status: 'indeterminado', motivo: `clamp()/unidade cqw|cqh depende da largura do contêiner (contexto não único)`};
  if (/\b(?:vw|vh)\b/i.test(valor)) return {status: 'indeterminado', motivo: 'unidade vw/vh depende do viewport (contexto não único)'};
  if (/^(?:inherit|initial|unset|revert|revert-layer)$/i.test(valor)) {
    return {status: 'indeterminado', motivo: 'herda/valor global de fonte (contexto não único)'};
  }
  if (/cqw|cqh/i.test(valor)) return {status: 'indeterminado', motivo: `clamp()/unidade cqw|cqh depende da largura do contêiner (contexto não único): ${valor}`};
  if (/vw|vh/i.test(valor)) return {status: 'indeterminado', motivo: `unidade vw/vh depende do viewport (contexto não único): ${valor}`};
  if (valor === '0') return {status: 'ok', px: 0, relativo: true, motivo: 'font-size:0 (fora da tabela medida)'};
  return {status: 'indeterminado', motivo: `valor de tamanho não determinável sem adivinhar: ${valor}`};
}
/** @param {string} valor @returns {{prop: 'font-size' | 'font', valor: string} | null} */
function declaracaoDeTamanho(declaracoes) {
  const literais = declaracoes.filter((d) => d.prop === 'font-size');
  if (literais.length) return {prop: 'font-size', valor: literais[literais.length - 1].valor.replace(/\s*!important\s*$/i, '').trim()};
  const atalhos = declaracoes.filter((d) => d.prop === 'font');
  if (atalhos.length) return {prop: 'font', valor: atalhos[atalhos.length - 1].valor.replace(/\s*!important\s*$/i, '').trim()};
  return null;
}
/** @param {string} valor @returns {string | null} */
function tokenDeTamanhoEmFont(valor) {
  const antes = dividirTopo(valor.replace(/\s*!important\s*$/i, '').trim(), '/')[0];
  for (const pedaco of dividirTopo(antes, ' ').map((p) => p.trim()).filter(Boolean)) {
    if (/^(?:var\(|calc\(|clamp\(|min\(|max\(|[0-9]*\.?[0-9]+(?:px|pt|em|rem|%|vw|vh|cqw|cqh|ch|ex)$)/i.test(pedaco)) return pedaco;
  }
  return null;
}
/** @param {{prop: 'font-size' | 'font', valor: string}} decl @returns {boolean} */
function declaracaoRelativa(decl) {
  if (decl.prop === 'font-size') {
    if (/^var\(\s*--fs-[a-z0-9-]+(?:\s*,[^)]+)?\s*\)$/i.test(decl.valor)) return false;
    return !/^-?[0-9]*\.?[0-9]+px$/i.test(decl.valor);
  }
  if (/^(?:inherit|initial|unset|revert|revert-layer)$/i.test(decl.valor)) return true;
  const pedacos = dividirTopo(decl.valor, ' ').map((p) => p.trim()).filter(Boolean);
  if (pedacos.some((p) => /^(?:inherit|initial|unset|revert|revert-layer)$/i.test(p))) return true;
  const tamanho = tokenDeTamanhoEmFont(decl.valor);
  if (!tamanho) return true;
  if (/^-?[0-9]*\.?[0-9]+px$/i.test(tamanho)) return false;
  if (/^var\(\s*--fs-[a-z0-9-]+(?:\s*,[^)]+)?\s*\)$/i.test(tamanho)) return false;
  return true;
}
/** @param {Declaracao[]} declaracoes @param {Record<string, number>} tokens @param {Map<string, Set<string>>} defs @returns {ResolucaoTamanho} */
function resolverTamanhoDeclaracao(declaracoes, tokens, defs) {
  const decl = declaracaoDeTamanho(declaracoes);
  if (!decl) return {status: 'indeterminado', motivo: 'sem declaração de tamanho'};
  if (decl.prop === 'font-size') return avaliarExpressaoCss(decl.valor, tokens, defs);
  const valor = decl.valor;
  if (/^(?:inherit|initial|unset|revert|revert-layer)$/i.test(valor)) {
    return {status: 'indeterminado', motivo: 'herda a fonte do elemento pai (contexto não único)'};
  }
  const pedacos = dividirTopo(valor, ' ').map((p) => p.trim()).filter(Boolean);
  if (pedacos.some((p) => /^(?:inherit|initial|unset|revert|revert-layer)$/i.test(p))) {
    return {status: 'indeterminado', motivo: 'font shorthand inválido (CSS-wide keyword misturado com tamanho/família)'};
  }
  if (valor.includes('/')) {
    return {status: 'indeterminado', motivo: 'font shorthand com line-height explícito (/)'};
  }
  const tamanho = tokenDeTamanhoEmFont(valor);
  if (!tamanho) return {status: 'indeterminado', motivo: 'font shorthand sem tamanho determinável'};
  return avaliarExpressaoCss(tamanho, tokens, defs);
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
  /** @type {Map<string, Set<string>>} */
  const defs = new Map();
  for (const regra of regras) {
    for (const d of regra.declaracoes) {
      if (!/^--[a-z0-9-]+$/i.test(d.prop)) continue;
      const valor = d.valor.replace(/\s*!important\s*$/i, '').trim();
      if (!defs.has(d.prop)) defs.set(d.prop, new Set());
      defs.get(d.prop)?.add(valor);
    }
  }
  /** @type {Array<{item: {regra: RegraCss, seletor: string, ordem: number, spec: [number, number, number], tamanho: {px: number, relativo: boolean} | null, protegido: boolean, emite: boolean, familia: string, tamanhoPx: number, valorPx: number}, regra: RegraCss, decl: {prop: 'font-size' | 'font', valor: string}, resolucao: ResolucaoTamanho, protegido: boolean, conflita: boolean, conflito: {arquivo: string, seletor: string} | null, katex: boolean, iframe: boolean}>} */
  const relativas = [];
  /** @type {Array<{regra: RegraCss, seletor: string, ordem: number, spec: [number, number, number], tamanho: {px: number, relativo: boolean} | null, protegido: boolean, emite: boolean, familia: string, tamanhoPx: number, valorPx: number}>} */
  const itens = [];
  let ordem = 0;
  for (const regra of regras) {
    if (!regra.declaracoes.some((d) => d.prop === 'font-size' || d.prop === 'font')) continue;
    const decl = /** @type {{prop: 'font-size' | 'font', valor: string}} */ (declaracaoDeTamanho(regra.declaracoes));
    const relativa = declaracaoRelativa(decl);
    const protegido = temLineHeightExplicito(regra);
    const resolucao = (relativa || !protegido) ? resolverTamanhoDeclaracao(regra.declaracoes, tokens, defs) : null;
    if (resolucao?.status === 'token-desconhecido' && !protegido) {
      const valor = decl.valor;
      const esperados = Object.keys(tokens).filter((k) => k.startsWith('--fs-')).sort().join(', ');
      throw new Error(`gerar-line-height-normal: ${regra.arquivo} ${regra.seletor}: token desconhecido em ${JSON.stringify(valor)}; esperados: ${esperados}`);
    }
    const tamanho = !protegido && resolucao?.status === 'ok' ? {px: resolucao.px, relativo: resolucao.relativo} : null;
    const familiaBase = familiaDaRegra(regra.declaracoes);
    const classesAncora = classesPorArquivo.get(regra.arquivo) || new Set();
    const permitirTagDesconhecida = !regra.arquivo.endsWith('.mjs');
    for (const sel of dividirSeletores(regra.seletor)) {
      const familia = FAMILIA_PROVADA_POR_SELETOR.get(sel) || familiaBase;
      const conflito = conflitos.find((c) => seletorConflita(sel, c.seletor, permitirTagDesconhecida) || conflitaComAncora(sel, c.seletor, classesAncora)) || null;
      const conflita = Boolean(conflito);
      const bloqueioProvado = SELETORES_NAO_EMITIR_PROVADOS.get(sel) || null;
      const item = {
        regra, seletor: sel, ordem: ordem += 1, spec: especificidade(sel), tamanho,
        protegido: protegido || conflita || Boolean(bloqueioProvado), emite: false, familia, tamanhoPx: tamanho?.px ?? 0, valorPx: 0,
      };
      itens.push(item);
      const katex = /\.katex(?:\b|-)/i.test(sel);
      const iframe = ARQUIVOS_LINE_HEIGHT_IFRAME.has(regra.arquivo);
      if (relativa && resolucao) {
        relativas.push({item, regra, decl, resolucao, protegido, conflita, conflito, katex, iframe});
      }
      if (protegido || conflita || bloqueioProvado || arquivosGlobais.has(regra.arquivo) || katex || iframe) continue;
      if (!tamanho) continue;
      const medidas = tabela.porFamilia[familia];
      const medida = medidas?.[String(tamanho.px)];
      if (!medida) {
        if (tamanho.relativo) continue;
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
  /** @type {LacunaGerador[]} */
  const lacunas = [];
  for (const rel of relativas) {
    if (rel.item.emite) continue;
    const motivos = [];
    if (rel.resolucao.status === 'ok') {
      /* valor resolvido; motivo vem do contexto ou da tabela */
    } else if (rel.resolucao.status === 'indeterminado') {
      motivos.push(rel.resolucao.motivo);
    } else {
      motivos.push(`token desconhecido em ${JSON.stringify(rel.decl.valor)}`);
    }
    if (rel.protegido) motivos.push('line-height explícito no bloco (font/line-height)');
    if (rel.conflita && rel.conflito && !(rel.protegido && rel.conflito.seletor === rel.item.seletor)) {
      motivos.push(`line-height explícito herdado/casado de ${rel.conflito.seletor}`);
    }
    if (arquivosGlobais.has(rel.regra.arquivo)) motivos.push('arquivo declara line-height em body/html/:root (todos herdam)');
    if (rel.katex) motivos.push('KaTeX com line-height explícito (1.2)');
    if (rel.iframe) motivos.push('folha do iframe de atividades: HOST_CSS html{font:13px/1.5} dá line-height explícito (não é normal)');
    if (rel.resolucao.status === 'ok' && !rel.protegido && !rel.conflita && !arquivosGlobais.has(rel.regra.arquivo) && !rel.katex && !rel.iframe) {
      const medidas = tabela.porFamilia[rel.item.familia];
      const medida = medidas?.[String(rel.resolucao.px)];
      if (!medida) {
        motivos.push(`tamanho resolvido ${rel.resolucao.px}px (${rel.item.familia}) fora da tabela medida (medir no app)`);
      } else if (medida.fiel === medida.webkit) {
        motivos.push(`normal empata nos dois motores (${medida.fiel}px×${medida.webkit}px)`);
      } else {
        motivos.push('regra podada por vazamento de cascata (regra mais específica não emite)');
      }
    }
    if (!motivos.length) motivos.push('não emite (fora da tabela/empata)');
    /** @type {LacunaGerador} */
    const lacuna = {
      arquivo: rel.regra.arquivo, seletor: rel.item.seletor, prop: rel.decl.prop, valor: rel.decl.valor,
      motivo: motivos.join('; '),
    };
    if (rel.resolucao.status === 'ok') lacuna.resolvidoPx = rel.resolucao.px;
    lacunas.push(lacuna);
  }
  for (const regra of REGRAS_DIRIGIDAS_PROVADAS) {
    if (!arquivos.some((a) => a.arquivo === regra.arquivo)) continue;
    const medidas = tabela.porFamilia[regra.familia];
    const medida = medidas?.[String(regra.tamanhoPx)];
    if (!medida) {
      throw new Error(`gerar-line-height-normal: ${regra.arquivo} ${regra.seletor}: regra dirigida com tamanho fora da tabela medida: recebido ${regra.tamanhoPx}px (${regra.familia}); esperados: ${tabela.tamanhos.join(', ')} px`);
    }
    if (medida.fiel === medida.webkit) continue;
    if (saida.some((r) => r.seletor === regra.seletor)) continue;
    saida.push({
      arquivo: regra.arquivo, seletor: regra.seletor, contexto: regra.contexto,
      familia: regra.familia, tamanhoPx: regra.tamanhoPx, valorPx: medida.fiel,
    });
    porArquivo[regra.arquivo] = (porArquivo[regra.arquivo] || 0) + 1;
  }
  const css = saida.map((r) => {
    const corpo = `${r.seletor}{line-height:${r.valorPx}px}`;
    return r.contexto.length ? r.contexto.reduceRight((acc, ctx) => `${ctx}{${acc}}`, corpo) : corpo;
  }).join('');
  return {css, regras: saida, porArquivo, lacunas};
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
