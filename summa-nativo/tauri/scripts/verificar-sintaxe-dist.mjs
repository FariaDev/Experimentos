// @ts-check
/* Sintaxe do dist do app contra o piso do WebKit do macOS 13 (Safari 16.0).
   Analisa todo JS do `dist` fora do pdf.js — os chunks copiados de
   public/pdfjs-dist e public/pdfjs-worker, e o chunk que o Vite empacota de
   node_modules/pdfjs-dist (marcado por `WorkerMessageHandler`) — e todos os
   scripts inline dos HTML, inclusive o shim clássico embutido em casca.html
   (gerado de casca-real/shim-boot.mjs por scripts/gerar-shim-casca.mjs).

   O parser é o Oxc que já vem em node_modules (rolldown/parseAst, dependência
   do vite): não há install extra. A lista de recursos abaixo cobre toda a
   sintaxe JavaScript que o BCD (mdn/browser-compat-data) registra com Safari
   posterior a 16.0; cada item cita a chave do BCD e a página MDN.

   Roda como passo próprio, DEPOIS do build (`npm run build`):
       npm run test:sintaxe-dist
   ou por caminho de dist alternativo:
       node scripts/verificar-sintaxe-dist.mjs <dir-dist>
   `npm test` não roda o build; o teste com fake em
   tests/sintaxe-dist.test.mjs prova a detecção de cada item e roda no npm test. */
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {parseAst} from 'rolldown/parseAst';

const RAIZ = path.dirname(path.dirname(fileURLToPath(import.meta.url)));

/**
 * Catálogo de sintaxe posterior ao Safari 16.0, com a versão de Safari em que
 * o BCD (main) diz `version_added` e a fonte de cada item.
 * @type {ReadonlyArray<{id: string, nome: string, safari: string, fonte: string}>}
 */
export const RECURSOS = Object.freeze([
  {
    id: 'bloco-estatico-classe',
    nome: 'bloco estático de classe (`static { ... }`)',
    safari: '16.4',
    fonte: 'BCD javascript.classes.static.initialization_blocks; MDN Classes/Static_initialization_blocks',
  },
  {
    id: 'regex-lookbehind',
    nome: 'lookbehind em RegExp (`(?<=...)` / `(?<!...)`)',
    safari: '16.4',
    fonte: 'BCD javascript.regular_expressions.lookbehind_assertion; MDN Regular_expressions/Lookbehind_assertion',
  },
  {
    id: 'regex-grupo-nomeado-duplicado',
    nome: 'grupo de captura nomeado duplicado (`(?<nome>...)` repetido)',
    safari: '17',
    fonte: 'BCD javascript.regular_expressions.named_capturing_group.duplicate_named_capturing_groups; MDN Regular_expressions/Named_capturing_group',
  },
  {
    id: 'regex-flag-v',
    nome: 'flag `v` (unicodeSets) em RegExp',
    safari: '17',
    fonte: 'BCD javascript.builtins.RegExp.unicodeSets; MDN Global_Objects/RegExp/unicodeSets',
  },
  {
    id: 'import-attributes',
    nome: 'atributos de importação (`import/export ... with { ... }`; `assert` nunca foi suportado)',
    safari: '17.2',
    fonte: 'BCD javascript.statements.import.import_attributes (17.2) e import_assertions (false); MDN Statements/import/with',
  },
  {
    id: 'regex-modifiers',
    nome: 'modificador inline de RegExp (`(?i:...)`, `(?-i:...)`)',
    safari: '26',
    fonte: 'BCD javascript.regular_expressions.modifier; MDN Regular_expressions/Modifier',
  },
  {
    id: 'using',
    nome: 'declaração `using` / `await using`',
    safari: '27.3',
    fonte: 'BCD javascript.statements.using e javascript.statements.await_using; MDN Statements/using',
  },
  {
    id: 'import-defer',
    nome: '`import defer` / `import source`',
    safari: '27.3',
    fonte: 'BCD javascript.statements.import.defer (27.3) e import_source (false); MDN Statements/import/defer',
  },
  {
    id: 'decorators',
    nome: 'decorador (`@...`)',
    safari: 'sem suporte',
    fonte: 'fora do BCD (proposta TC39 estágio 3; não suportada pelo Safari)',
  },
]);

/** @param {string} id @returns {{id: string, nome: string, safari: string, fonte: string}} */
function recurso(id) {
  const achado = RECURSOS.find((r) => r.id === id);
  if (!achado) throw new Error(`recurso desconhecido: ${id}`);
  return achado;
}

/**
 * Varre um padrão de RegExp (já sem as barras delimitadoras) e devolve os ids
 * de recursos pós-Safari 16.0 encontrados. Respeita escapes e classes `[...]`.
 * @param {string} padrao
 * @param {string} flags
 * @returns {string[]}
 */
export function recursosNoRegex(padrao, flags) {
  const ids = [];
  const nomes = new Set();
  let dentroClasse = false;
  let repetido = false;
  for (let i = 0; i < padrao.length; i += 1) {
    const c = padrao[i];
    if (c === '\\') {
      i += 1;
      continue;
    }
    if (dentroClasse) {
      if (c === ']') dentroClasse = false;
      continue;
    }
    if (c === '[') {
      dentroClasse = true;
      continue;
    }
    if (c !== '(' || padrao[i + 1] !== '?') continue;
    if (padrao.startsWith('(?<=', i) || padrao.startsWith('(?<!', i)) {
      ids.push('regex-lookbehind');
      continue;
    }
    if (padrao[i + 2] === '<') {
      const fechamento = padrao.indexOf('>', i + 3);
      if (fechamento > i + 3) {
        const nome = padrao.slice(i + 3, fechamento);
        if (/^[A-Za-z_$][A-Za-z0-9_$]*$/.test(nome)) {
          if (nomes.has(nome)) repetido = true;
          nomes.add(nome);
        }
      }
      continue;
    }
    if (/[ims-]/.test(padrao[i + 2] ?? '')) {
      let j = i + 2;
      let antes = '';
      let depois = '';
      let viuHifen = false;
      while (j < padrao.length && /[ims-]/.test(padrao[j] ?? '')) {
        if (padrao[j] === '-') viuHifen = true;
        else if (viuHifen) depois += padrao[j];
        else antes += padrao[j];
        j += 1;
      }
      if (padrao[j] === ':' && antes.length + depois.length > 0 && !(antes === '' && depois === '')) {
        ids.push('regex-modifiers');
      }
    }
  }
  if (repetido) ids.push('regex-grupo-nomeado-duplicado');
  if (flags.includes('v')) ids.push('regex-flag-v');
  return [...new Set(ids)];
}

/**
 * Texto estático de uma expressão usada como padrão/flags de RegExp:
 * literal string, template literal sem expressões, ou concatenação `+` em que
 * TODOS os lados são estáticos. Expressão com parte dinâmica devolve null: o
 * texto montado em runtime não é analisável (ex.: a detecção de suporte a
 * lookbehind do `marked`, `new RegExp("(?<=1)(?<!1)" + l)` dentro de try).
 * @param {any} no
 * @returns {string | null}
 */
function textoEstatico(no) {
  if (!no || typeof no !== 'object') return null;
  if (no.type === 'Literal' && typeof no.value === 'string') return no.value;
  if (no.type === 'TemplateLiteral') {
    if ((no.expressions ?? []).length > 0) return null;
    return (no.quasis ?? []).map((q) => (q.value?.cooked ?? q.value?.raw ?? '')).join('');
  }
  if (no.type === 'BinaryExpression' && no.operator === '+') {
    const esquerda = textoEstatico(no.left);
    const direita = textoEstatico(no.right);
    if (esquerda !== null && direita !== null) return esquerda + direita;
  }
  return null;
}

/** @param {any} no @returns {string[]} */
function textosEstaticos(no) {
  const texto = textoEstatico(no);
  return texto === null ? [] : [texto];
}

/** @param {any} node @returns {boolean} */
function ehStringRaw(node) {
  const tag = node?.tag;
  if (!tag) return false;
  if (tag.type === 'Identifier' && tag.name === 'String') return false;
  if (tag.type === 'MemberExpression' && tag.object?.type === 'Identifier' && tag.object.name === 'String' && !tag.computed && tag.property?.name === 'raw') return true;
  return false;
}

/** @param {number} offset @param {number[]} iniciosLinhas @returns {{linha: number, coluna: number}} */
function posicao(offset, iniciosLinhas) {
  let baixo = 0;
  let alto = iniciosLinhas.length - 1;
  while (baixo < alto) {
    const meio = (baixo + alto + 1) >> 1;
    if (iniciosLinhas[meio] <= offset) baixo = meio;
    else alto = meio - 1;
  }
  return {linha: baixo + 1, coluna: offset - iniciosLinhas[baixo] + 1};
}

/** @param {string} texto @returns {number[]} offsets de início de cada linha */
function iniciosDeLinha(texto) {
  const inicios = [0];
  for (let i = 0; i < texto.length; i += 1) if (texto.charCodeAt(i) === 10) inicios.push(i + 1);
  return inicios;
}

/**
 * Analisa um trecho de JS e devolve as ocorrências de sintaxe pós-Safari 16.0.
 * @param {string} codigo
 * @param {{arquivo: string, html?: string, inicioConteudo?: number}} origem
 * @returns {{falhas: Array<{arquivo: string, linha: number, coluna: number, id: string, nome: string, safari: string, fonte: string}>, errosParse: Array<{arquivo: string, mensagem: string}>}}
 */
export function analisarCodigo(codigo, origem) {
  const textoBase = origem.html ?? codigo;
  const base = origem.inicioConteudo ?? 0;
  const inicios = iniciosDeLinha(textoBase);
  /** @type {Map<string, {arquivo: string, linha: number, coluna: number, id: string, nome: string, safari: string, fonte: string}>} */
  const achados = new Map();
  /** @param {number} inicioLocal @param {string} id */
  const registrar = (inicioLocal, id) => {
    const r = recurso(id);
    const {linha, coluna} = posicao(base + inicioLocal, inicios);
    const chave = `${linha}:${coluna}:${id}`;
    if (!achados.has(chave)) achados.set(chave, {arquivo: origem.arquivo, linha, coluna, ...r});
  };
  let ast;
  try {
    ast = parseAst(codigo, {lang: 'js', sourceType: 'unambiguous', preserveParens: false}, origem.arquivo);
  } catch (erro) {
    return {falhas: [], errosParse: [{arquivo: origem.arquivo, mensagem: String(erro?.message ?? erro)}]};
  }
  const pilha = [ast];
  while (pilha.length) {
    const no = pilha.pop();
    if (!no || typeof no !== 'object') continue;
    if (Array.isArray(no)) {
      for (const item of no) if (item && typeof item === 'object') pilha.push(item);
      continue;
    }
    if (typeof no.type !== 'string') {
      for (const valor of Object.values(no)) if (valor && typeof valor === 'object') pilha.push(valor);
      continue;
    }
    const inicio = typeof no.start === 'number' ? no.start : 0;
    switch (no.type) {
      case 'StaticBlock':
        registrar(inicio, 'bloco-estatico-classe');
        break;
      case 'Decorator':
        registrar(inicio, 'decorators');
        break;
      case 'ImportDeclaration':
        if (no.phase && no.phase !== 'evaluation') registrar(inicio, 'import-defer');
        if (Array.isArray(no.attributes) && no.attributes.length > 0) registrar(inicio, 'import-attributes');
        break;
      case 'ExportNamedDeclaration':
      case 'ExportAllDeclaration':
        if (Array.isArray(no.attributes) && no.attributes.length > 0) registrar(inicio, 'import-attributes');
        break;
      case 'ImportExpression':
        if (no.options) registrar(inicio, 'import-attributes');
        break;
      case 'VariableDeclaration':
        if (no.kind === 'using' || no.kind === 'await using') registrar(inicio, 'using');
        break;
      case 'Literal':
        if (no.regex && typeof no.regex.pattern === 'string') {
          for (const id of recursosNoRegex(no.regex.pattern, no.regex.flags ?? '')) registrar(inicio, id);
        }
        break;
      case 'CallExpression':
      case 'NewExpression': {
        const callee = no.callee;
        if (callee?.type === 'Identifier' && callee.name === 'RegExp') {
          const args = no.arguments ?? [];
          const padroes = textosEstaticos(args[0]);
          const flags = textosEstaticos(args[1]).join('');
          for (const padrao of padroes) {
            for (const id of recursosNoRegex(padrao, flags)) registrar(inicio, id);
          }
        }
        break;
      }
      case 'TaggedTemplateExpression':
        if (ehStringRaw(no)) {
          const template = no.quasi;
          const quasis = template?.quasis ?? [];
          for (const quasi of quasis) {
            const padrao = quasi.value?.raw ?? quasi.value?.cooked ?? '';
            for (const id of recursosNoRegex(padrao, '')) registrar(inicio, id);
          }
        }
        break;
      default:
        break;
    }
    for (const [chave, valor] of Object.entries(no)) {
      if (chave === 'start' || chave === 'end' || chave === 'range' || chave === 'loc') continue;
      if (valor && typeof valor === 'object') pilha.push(valor);
    }
  }
  const falhas = [...achados.values()].sort((a, b) => a.linha - b.linha || a.coluna - b.coluna || a.id.localeCompare(b.id));
  return {falhas, errosParse: []};
}

/** @param {string} arquivo @returns {string[]} */
function listarArquivos(arquivo) {
  /** @type {string[]} */
  const encontrados = [];
  for (const entrada of fs.readdirSync(arquivo, {withFileTypes: true})) {
    const abs = path.join(arquivo, entrada.name);
    if (entrada.isDirectory()) encontrados.push(...listarArquivos(abs));
    else if (entrada.isFile()) encontrados.push(abs);
  }
  return encontrados.sort();
}

const EXTENSOES_JS = /\.(?:js|mjs|cjs)$/i;
const TIPOS_SCRIPT_JS = new Set(['', 'module', 'text/javascript', 'application/javascript', 'text/ecmascript', 'application/ecmascript']);

/**
 * Analisa um diretório dist inteiro.
 * @param {string} raizDist
 * @returns {{falhas: Array<{arquivo: string, linha: number, coluna: number, id: string, nome: string, safari: string, fonte: string}>, errosParse: Array<{arquivo: string, mensagem: string}>, arquivosAnalisados: number, arquivosPdfjsIgnorados: number}}
 */
export function analisarDist(raizDist) {
  const falhas = [];
  const errosParse = [];
  let arquivosAnalisados = 0;
  let arquivosPdfjsIgnorados = 0;
  for (const abs of listarArquivos(raizDist)) {
    const rel = path.relative(raizDist, abs).split(path.sep).join('/');
    const conteudo = fs.readFileSync(abs, 'utf8');
    if (EXTENSOES_JS.test(abs)) {
      if (rel.startsWith('pdfjs-dist/') || rel.startsWith('pdfjs-worker/') || conteudo.includes('WorkerMessageHandler')) {
        arquivosPdfjsIgnorados += 1;
        continue;
      }
      arquivosAnalisados += 1;
      const r = analisarCodigo(conteudo, {arquivo: rel});
      falhas.push(...r.falhas);
      errosParse.push(...r.errosParse);
      continue;
    }
    if (!/\.html?$/i.test(abs)) continue;
    const regexScript = /<script\b([^>]*)>([\s\S]*?)<\/script>/gi;
    let m;
    while ((m = regexScript.exec(conteudo))) {
      const attrs = m[1];
      if (/\bsrc\s*=/i.test(attrs)) continue;
      const tipo = attrs.match(/\btype\s*=\s*["']?([^"'\s>]+)/i)?.[1]?.toLowerCase() ?? '';
      if (!TIPOS_SCRIPT_JS.has(tipo)) continue;
      const codigo = m[2];
      if (!codigo.trim()) continue;
      arquivosAnalisados += 1;
      const inicioConteudo = m.index + m[0].indexOf('>') + 1;
      const r = analisarCodigo(codigo, {arquivo: `${rel} (script inline)`, html: conteudo, inicioConteudo});
      falhas.push(...r.falhas);
      errosParse.push(...r.errosParse);
    }
  }
  return {falhas, errosParse, arquivosAnalisados, arquivosPdfjsIgnorados};
}

/** @returns {void} */
function principal() {
  const alvo = process.argv[2] ? path.resolve(process.argv[2]) : path.join(RAIZ, 'dist');
  if (!fs.existsSync(alvo)) {
    console.error(`test:sintaxe-dist: ${alvo} não existe; rode \`npm run build\` antes (ou passe o caminho do dist).`);
    process.exit(2);
  }
  const r = analisarDist(alvo);
  for (const f of r.falhas) {
    console.error(`${f.arquivo}:${f.linha}:${f.coluna}: [${f.id}] ${f.nome} — Safari ${f.safari}+ (${f.fonte})`);
  }
  for (const e of r.errosParse) console.error(`${e.arquivo}: erro de parse — ${e.mensagem}`);
  if (r.falhas.length || r.errosParse.length) {
    console.error(`test:sintaxe-dist: ${r.falhas.length} ocorrência(s) de sintaxe posterior ao Safari 16.0 e ${r.errosParse.length} erro(s) de parse em ${r.arquivosAnalisados} script(s); ${r.arquivosPdfjsIgnorados} arquivo(s) de pdf.js ignorados.`);
    process.exit(1);
  }
  console.log(`test:sintaxe-dist: ok — ${r.arquivosAnalisados} script(s) do app fora do pdf.js, inclusive o shim de casca.html (${r.arquivosPdfjsIgnorados} arquivo(s) de pdf.js ignorados), só com sintaxe até Safari 16.0.`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  principal();
}
