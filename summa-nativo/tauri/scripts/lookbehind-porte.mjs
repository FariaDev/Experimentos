// @ts-check
/* Trocas de lookbehind em RegExp para o build do porte no WebKit do macOS 13
   (Safari 16.0): o lookbehind só chegou ao Safari 16.4 e um literal com ele
   derruba a análise do módulo inteiro. As fontes de casca-real/src ficam
   intactas (cópia fiel 1.5.3); a troca acontece no transform do Vite e no
   gerador do shim, usando esta lista única.

   Cada trecho `de` é o texto exato da fonte original; se a fonte mudar e o
   trecho deixar de casar, o build falha dizendo o recebido e o esperado. O
   `para` é um equivalente sem lookbehind que preserva o que o código chama
   usa (exec/lastIndex/index, test, replace, grupos e substituições). */

/** @typedef {{de: string, para: string}} ParteTroca */
/** @typedef {{id: string, sufixo: string, partes: ReadonlyArray<ParteTroca>}} Troca */

const CRASE = '\u0060';

const MATEMATICA_PARA = String.raw`function paridadeBarrasAntes(texto) {
  const paridade = new Uint8Array(texto.length + 1);
  let barras = 0;
  for (let i = 0; i <= texto.length; i += 1) {
    paridade[i] = barras & 1;
    if (i < texto.length) barras = texto[i] === '\\' ? barras + 1 : 0;
  }
  return paridade;
}

function resultadoRegex(texto, indice, grupos, inicio, fim) {
  const saida = [texto.slice(inicio, fim)];
  for (const grupo of grupos) saida.push(grupo);
  saida.index = indice;
  saida.input = texto;
  saida.groups = undefined;
  return saida;
}

function criarMatcherDollar() {
  return {
    test(textoBruto) {
      const texto = String(textoBruto);
      let barras = 0;
      for (let i = 0; i < texto.length; i += 1) {
        const ch = texto[i];
        if (ch === '$' && (barras & 1) === 0) return true;
        barras = ch === '\\' ? barras + 1 : 0;
      }
      return false;
    },
  };
}

function analisarTextoMatematica(texto) {
  const n = texto.length;
  const paridade = paridadeBarrasAntes(texto);
  const proximoDisplay = new Int32Array(n + 2).fill(-1);
  const proximoColchete = new Int32Array(n + 2).fill(-1);
  const proximoParentese = new Int32Array(n + 2).fill(-1);
  for (let i = n - 1; i >= 0; i -= 1) {
    let disp = proximoDisplay[i + 1];
    if (i + 1 < n && texto[i] === '$' && texto[i + 1] === '$' && paridade[i] === 0) disp = i;
    proximoDisplay[i] = disp;
    let col = proximoColchete[i + 1];
    if (i + 1 < n && texto[i] === '\\' && texto[i + 1] === ']') col = i;
    proximoColchete[i] = col;
    let par = proximoParentese[i + 1];
    if (i + 1 < n && texto[i] === '\\' && texto[i + 1] === ')') par = i;
    proximoParentese[i] = par;
  }
  return {paridade, proximoDisplay, proximoColchete, proximoParentese};
}

function criarMatcherMatematica() {
  let lastIndex = 0;
  let cacheTexto = null;
  let cacheAnalise = null;
  function exec(textoBruto) {
    const texto = String(textoBruto);
    const n = texto.length;
    let inicio = Math.trunc(Number(lastIndex));
    if (!Number.isFinite(inicio) || inicio < 0) inicio = 0;
    if (inicio > n) {
      lastIndex = 0;
      return null;
    }
    if (cacheTexto !== texto) {
      cacheTexto = texto;
      cacheAnalise = analisarTextoMatematica(texto);
    }
    const {paridade, proximoDisplay, proximoColchete, proximoParentese} = cacheAnalise;
    for (let i = inicio; i < n; i += 1) {
      const ch = texto[i];
      if (ch === '$') {
        if (paridade[i] !== 0) continue;
        if (texto[i + 1] === '$') {
          const j = i + 2 <= n ? proximoDisplay[i + 2] : -1;
          if (j !== -1) {
            lastIndex = j + 2;
            return resultadoRegex(texto, i, [texto.slice(i + 2, j), undefined, undefined, undefined], i, j + 2);
          }
          continue;
        }
        if (i > 0 && texto[i - 1] === '$') continue;
        if (i + 1 < n && /\s/.test(texto[i + 1])) continue;
        let pos = i + 1;
        while (pos < n) {
          const c = texto[pos];
          if (c === '\\') {
            if (pos + 1 < n && texto[pos + 1] !== '\n') {
              pos += 2;
              continue;
            }
            break;
          }
          if (c === '\n' || c === '$') break;
          pos += 1;
        }
        if (pos < n && texto[pos] === '$') {
          const antes = texto[pos - 1];
          const depois = texto[pos + 1];
          const fecha = !/\s/.test(antes) && paridade[pos] === 0 && depois !== '$' && !(typeof depois === 'string' && depois >= '0' && depois <= '9');
          if (fecha) {
            lastIndex = pos + 1;
            return resultadoRegex(texto, i, [undefined, undefined, undefined, texto.slice(i + 1, pos)], i, pos + 1);
          }
        }
        continue;
      }
      if (ch === '\\') {
        const seguinte = texto[i + 1];
        if (seguinte === '[') {
          const j = i + 2 <= n ? proximoColchete[i + 2] : -1;
          if (j !== -1) {
            lastIndex = j + 2;
            return resultadoRegex(texto, i, [undefined, texto.slice(i + 2, j), undefined, undefined], i, j + 2);
          }
        } else if (seguinte === '(') {
          const j = i + 2 <= n ? proximoParentese[i + 2] : -1;
          if (j !== -1) {
            lastIndex = j + 2;
            return resultadoRegex(texto, i, [undefined, undefined, texto.slice(i + 2, j), undefined], i, j + 2);
          }
        }
        continue;
      }
    }
    lastIndex = 0;
    return null;
  }
  return {
    get lastIndex() {
      return lastIndex;
    },
    set lastIndex(valor) {
      lastIndex = Number(valor);
    },
    exec,
  };
}

function criarMatcherBlocoMatematica() {
  let lastIndex = 0;
  let cacheTexto = null;
  let cacheParidade = null;
  function exec(textoBruto) {
    const texto = String(textoBruto);
    const n = texto.length;
    let inicio = Math.trunc(Number(lastIndex));
    if (!Number.isFinite(inicio) || inicio < 0) inicio = 0;
    if (inicio > n) {
      lastIndex = 0;
      return null;
    }
    if (cacheTexto !== texto) {
      cacheTexto = texto;
      cacheParidade = paridadeBarrasAntes(texto);
    }
    const paridade = cacheParidade;
    for (let i = inicio; i < n; i += 1) {
      const ch = texto[i];
      if (ch === '$') {
        if (paridade[i] === 0 && texto[i + 1] === '$') {
          lastIndex = i + 2;
          const saida = [texto.slice(i, i + 2)];
          saida.index = i;
          saida.input = texto;
          saida.groups = undefined;
          return saida;
        }
      } else if (ch === '\\') {
        const seguinte = texto[i + 1];
        if (seguinte === '[' || seguinte === '(') {
          lastIndex = i + 2;
          const saida = [texto.slice(i, i + 2)];
          saida.index = i;
          saida.input = texto;
          saida.groups = undefined;
          return saida;
        }
      }
    }
    lastIndex = 0;
    return null;
  }
  return {
    get lastIndex() {
      return lastIndex;
    },
    set lastIndex(valor) {
      lastIndex = Number(valor);
    },
    exec,
  };
}

function criarMatcherAberturaSingle() {
  let lastIndex = 0;
  let cacheTexto = null;
  let cacheParidade = null;
  function exec(textoBruto) {
    const texto = String(textoBruto);
    const n = texto.length;
    let inicio = Math.trunc(Number(lastIndex));
    if (!Number.isFinite(inicio) || inicio < 0) inicio = 0;
    if (inicio > n) {
      lastIndex = 0;
      return null;
    }
    if (cacheTexto !== texto) {
      cacheTexto = texto;
      cacheParidade = paridadeBarrasAntes(texto);
    }
    const paridade = cacheParidade;
    for (let i = inicio; i < n; i += 1) {
      if (texto[i] !== '$') continue;
      if (paridade[i] !== 0) continue;
      if (i > 0 && texto[i - 1] === '$') continue;
      if (texto[i + 1] === '$') continue;
      const seguinte = texto[i + 1];
      if (seguinte === undefined || !/[A-Za-z\\({]/.test(seguinte)) continue;
      lastIndex = i + 1;
      const saida = [texto.slice(i, i + 1)];
      saida.index = i;
      saida.input = texto;
      saida.groups = undefined;
      return saida;
    }
    lastIndex = 0;
    return null;
  }
  return {
    get lastIndex() {
      return lastIndex;
    },
    set lastIndex(valor) {
      lastIndex = Number(valor);
    },
    exec,
  };
}`;

const INLINE_CODE_PARA = String.raw`function criarMatcherInlineCode() {
  let lastIndex = 0;
  let cacheTexto = null;
  let cacheAnalise = null;
  function analisar(texto) {
    if (cacheTexto === texto) return cacheAnalise;
    const n = texto.length;
    const paridade = paridadeBarrasAntes(texto);
    const bloqueado = new Uint8Array(n + 1);
    for (let i = 0; i < n; i += 1) {
      let depois = -1;
      if (texto[i] === '\n') depois = i + 1;
      else if (texto[i] === '\r' && texto[i + 1] === '\n') depois = i + 2;
      if (depois < 0) continue;
      let q = depois;
      while (q < n && (texto[q] === ' ' || texto[q] === '\t')) q += 1;
      if (texto[q] === '\n' || (texto[q] === '\r' && texto[q + 1] === '\n')) bloqueado[i] = 1;
    }
    const proximoBloqueado = new Int32Array(n + 2);
    proximoBloqueado[n] = n;
    proximoBloqueado[n + 1] = n;
    for (let i = n - 1; i >= 0; i -= 1) proximoBloqueado[i] = bloqueado[i] ? i : proximoBloqueado[i + 1];
    const runsPorTamanho = new Map();
    for (let i = 0; i < n;) {
      if (texto[i] !== '\u0060') {
        i += 1;
        continue;
      }
      let j = i + 1;
      while (j < n && texto[j] === '\u0060') j += 1;
      const tamanho = j - i;
      let lista = runsPorTamanho.get(tamanho);
      if (!lista) {
        lista = [];
        runsPorTamanho.set(tamanho, lista);
      }
      lista.push(i);
      i = j;
    }
    cacheTexto = texto;
    cacheAnalise = {paridade, proximoBloqueado, runsPorTamanho};
    return cacheAnalise;
  }
  function primeiraRun(ordenadas, minimo) {
    let baixo = 0;
    let alto = ordenadas.length;
    while (baixo < alto) {
      const meio = (baixo + alto) >> 1;
      if (ordenadas[meio] < minimo) baixo = meio + 1;
      else alto = meio;
    }
    return baixo < ordenadas.length ? ordenadas[baixo] : -1;
  }
  function exec(textoBruto) {
    const texto = String(textoBruto);
    const n = texto.length;
    let inicio = Math.trunc(Number(lastIndex));
    if (!Number.isFinite(inicio) || inicio < 0) inicio = 0;
    if (inicio > n) {
      lastIndex = 0;
      return null;
    }
    const {paridade, proximoBloqueado, runsPorTamanho} = analisar(texto);
    let p = inicio;
    while (p < n) {
      const achado = texto.indexOf('\u0060', p);
      if (achado < 0) break;
      p = achado;
      let valida;
      if (p > 0 && texto[p - 1] === '\u0060') valida = paridade[p - 1] === 1;
      else valida = paridade[p] === 0;
      if (!valida) {
        p += 1;
        continue;
      }
      let tamanho = 1;
      while (p + tamanho < n && texto[p + tamanho] === '\u0060') tamanho += 1;
      const inicioConteudo = p + tamanho;
      if (inicioConteudo >= n) {
        p += 1;
        continue;
      }
      const lista = runsPorTamanho.get(tamanho);
      if (!lista) {
        p += 1;
        continue;
      }
      const limite = proximoBloqueado[inicioConteudo];
      const fechamento = primeiraRun(lista, inicioConteudo + 1);
      if (fechamento !== -1 && fechamento <= limite) {
        lastIndex = fechamento + tamanho;
        const saida = [texto.slice(p, fechamento + tamanho), texto.slice(p, p + tamanho)];
        saida.index = p;
        saida.input = texto;
        saida.groups = undefined;
        return saida;
      }
      p += 1;
    }
    lastIndex = 0;
    return null;
  }
  return {
    get lastIndex() {
      return lastIndex;
    },
    set lastIndex(valor) {
      lastIndex = Number(valor);
    },
    exec,
  };
}

const INLINE_CODE=criarMatcherInlineCode();`;

const ABSOLUTE_PATH_PARA = String.raw`const ABSOLUTE_PATH = /(?:[A-Za-z]:\\|\\\\|~?\/)(?:[^\s'"__CRASE__:\\/]+[\\/])+/g;
const ABSOLUTE_PATH_BORDA = /[\w.~-]/;
function* correspondenciasCaminhosAbsolutos(texto) {
  const busca = new RegExp(ABSOLUTE_PATH.source, 'g');
  let achado;
  while ((achado = busca.exec(texto))) {
    if (achado.index > 0 && ABSOLUTE_PATH_BORDA.test(texto[achado.index - 1])) {
      busca.lastIndex = achado.index + 1;
      continue;
    }
    yield achado;
  }
}
function substituirCaminhosAbsolutos(texto, substituto) {
  let saida = '';
  let ultimo = 0;
  for (const achado of correspondenciasCaminhosAbsolutos(texto)) {
    saida += texto.slice(ultimo, achado.index) + substituto;
    ultimo = achado.index + achado[0].length;
  }
  return saida + texto.slice(ultimo);
}`.replace('__CRASE__', CRASE);

const TEMPLATE_TOKENS_PARA = String.raw`import {isEscaped,normalizeLineEndings,protectedScan} from './template-protect.mjs';

function criarMatcherCraseExata(tamanho) {
  const busca = new RegExp('\u0060{' + tamanho + '}(?!\u0060)', 'g');
  return {
    lastIndex: 0,
    exec(texto) {
      busca.lastIndex = this.lastIndex;
      let achado = busca.exec(texto);
      while (achado && achado.index > 0 && texto[achado.index - 1] === '\u0060') achado = busca.exec(texto);
      this.lastIndex = achado ? busca.lastIndex : 0;
      return achado;
    },
  };
}`;

const CRASE_BUSCA_PARA = String.raw`      const search = criarMatcherCraseExata(runLength);
      search.lastIndex = index + runLength;
      const found = search.exec(text.slice(0, limit));`;

/** @type {ReadonlyArray<Troca>} */
export const TROCAS = Object.freeze([
  {
    id: 'stream-blocks-matematica',
    sufixo: '/src/chat/stream-blocks.mjs',
    partes: Object.freeze([
      {
        de: "const DOLLAR=String.raw`(?<!(?<!\\\\)\\\\(?:\\\\\\\\)*)\\$`;\nconst DISPLAY_DOLLAR=String.raw`${DOLLAR}\\$`;\nconst SINGLE_DOLLAR=String.raw`(?<!\\$)${DOLLAR}(?!\\$)`;\nconst MATH_SOURCE=String.raw`${DISPLAY_DOLLAR}([\\s\\S]*?)${DISPLAY_DOLLAR}|\\\\\\[([\\s\\S]*?)\\\\\\]|\\\\\\(([\\s\\S]*?)\\\\\\)|${SINGLE_DOLLAR}(?!\\s)((?:\\\\[^\\n]|[^\\\\\\n$])*?)(?<!\\s)${DOLLAR}(?!\\$|\\d)`;\nconst BLOCK_MATH_OPENER=String.raw`${DISPLAY_DOLLAR}|\\\\\\[|\\\\\\(`;",
        para: MATEMATICA_PARA,
      },
      {
        de: " const pattern=new RegExp(MATH_SOURCE,'g');",
        para: ' const pattern=criarMatcherMatematica();',
      },
      {
        de: " const opener=new RegExp(BLOCK_MATH_OPENER,'g');",
        para: ' const opener=criarMatcherBlocoMatematica();',
      },
      {
        de: " const opener=new RegExp(String.raw`${SINGLE_DOLLAR}(?=[A-Za-z\\\\({])`,'g');\n const dollar=new RegExp(DOLLAR);",
        para: ' const opener=criarMatcherAberturaSingle();\n const dollar=criarMatcherDollar();',
      },
    ]),
  },
  {
    id: 'stream-blocks-inline-code',
    sufixo: '/src/chat/stream-blocks.mjs',
    partes: Object.freeze([
      {
        de: 'const INLINE_CODE=/(?:(?<!`)(?<!(?<!\\\\)\\\\(?:\\\\\\\\)*)|(?<=(?<!\\\\)\\\\(?:\\\\\\\\)*`))(`+)(?!`)(?:(?!\\r?\\n[ \\t]*\\r?\\n).)+?(?<!`)\\1(?!`)/gs;',
        para: INLINE_CODE_PARA,
      },
    ]),
  },
  {
    id: 'error-detail-caminho-absoluto',
    sufixo: '/src/error-detail.mjs',
    partes: Object.freeze([
      {
        de: "const ABSOLUTE_PATH = /(?<![\\w.~-])(?:[A-Za-z]:\\\\|\\\\\\\\|~?\\/)(?:[^\\s'\"`:\\\\/]+[\\\\/])+/g;",
        para: ABSOLUTE_PATH_PARA,
      },
      {
        de: "  return raw.replace(ABSOLUTE_PATH, '…/');",
        para: "  return substituirCaminhosAbsolutos(raw, '…/');",
      },
    ]),
  },
  {
    id: 'template-tokens-crase-exata',
    sufixo: '/src/materials/template-tokens.mjs',
    partes: Object.freeze([
      {
        de: "import {isEscaped,normalizeLineEndings,protectedScan} from './template-protect.mjs';",
        para: TEMPLATE_TOKENS_PARA,
      },
      {
        de: "      const search = new RegExp('(?<!`)`{' + runLength + '}(?!`)', 'g');\n      search.lastIndex = index + runLength;\n      const found = search.exec(text.slice(0, limit));",
        para: CRASE_BUSCA_PARA,
      },
    ]),
  },
]);

/** @param {string} arquivo @param {string} sufixo */
function arquivoCasa(arquivo, sufixo) {
  const normalizado = String(arquivo).split('?')[0].replace(/\\/g, '/');
  return ('/' + normalizado.replace(/^\/+/, '')).endsWith(sufixo);
}

/** @param {string} codigo @param {string} de */
function trechoRecebido(codigo, de) {
  const primeira = de.split('\n').find((linha) => linha.trim()) ?? '';
  const nome = primeira.match(/\b(?:const|let|var|function)\s+([A-Za-z_$][\w$]*)/)?.[1]
    ?? primeira.match(/\bnew RegExp\b/)?.[0]
    ?? primeira.match(/\breturn\b/)?.[0]
    ?? primeira.trim().slice(0, 48);
  const linhas = codigo.split('\n');
  const achadas = linhas.filter((linha) => linha.includes(nome));
  if (!achadas.length) return '(trecho não encontrado; início do arquivo: ' + codigo.slice(0, 200).replace(/\n/g, '\\n') + ')';
  return achadas.slice(0, 3).join('\\n');
}

/**
 * Aplica as trocas de lookbehind de um módulo do porte. Módulos fora da lista
 * passam intactos; num módulo da lista, todo trecho esperado precisa casar uma
 * única vez (fonte mudou => erro com o recebido e o esperado).
 * @param {string} codigo
 * @param {string} arquivo
 * @returns {string}
 */
export function aplicarTrocasLookbehind(codigo, arquivo) {
  const trocas = TROCAS.filter((troca) => arquivoCasa(arquivo, troca.sufixo));
  if (!trocas.length) return codigo;
  /* Checkout no Windows vem CRLF; a lista espera LF (mesma normalização do
     gerador do shim). O JS gerado com LF é equivalente. */
  let saida = codigo.replace(/\r\n/g, '\n');
  for (const troca of trocas) {
    for (const parte of troca.partes) {
      const ocorrencias = saida.split(parte.de).length - 1;
      if (ocorrencias !== 1) {
        const recebido = ocorrencias > 1
          ? `trecho esperado apareceu ${ocorrencias} vezes (${trechoRecebido(saida, parte.de)})`
          : trechoRecebido(saida, parte.de);
        throw new Error(`lookbehind-porte: ${arquivo}: a troca "${troca.id}" não casou.\n  recebido: ${recebido}\n  esperado: ${parte.de}`);
      }
      saida = saida.replace(parte.de, () => parte.para);
    }
  }
  return saida;
}

/** @param {string} arquivo @returns {boolean} */
export function arquivoTemTrocaLookbehind(arquivo) {
  return TROCAS.some((troca) => arquivoCasa(arquivo, troca.sufixo));
}
