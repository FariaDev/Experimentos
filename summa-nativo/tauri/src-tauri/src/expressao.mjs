// @ts-check
/* Expressão com variáveis para o conferidor de contas do tutor: lê o que o
   tutor escreve (LaTeX simples ou texto), deriva e avalia. A calculadora
   (`calcularExpressao`) só aceita número, então ele não tinha como conferir
   uma derivada.

   Duas regras valem mais que comodidade:
   - Escrita ambígua (`1/2x`, `sen x/2`, `e^2x`) é recusada com o motivo.
     Adivinhar aqui viraria "está certo" para uma conta errada.
   - Cada valor anda com um limite do próprio erro de arredondamento. É ele que
     separa "diferente" de "o computador arredondou". */

const ARREDONDAMENTO = 1.2e-16;
const TETO_DE_LETRAS = 500;
const TETO_DE_NOS = 20000;
const TETO_DE_NIVEIS = 60;

/**
 * @typedef {{t: 'n', v: number, casas: number}
 *   | {t: 'v', nome: string} | {t: 'c', nome: 'pi' | 'e'}
 *   | {t: '+' | '-' | '*' | '/' | '^', a: No, b: No}
 *   | {t: 'neg' | '!', a: No} | {t: 'f', nome: string, a: No}
 *   | {t: 'raiz', n: number, a: No}} No
 * @typedef {{k: 'num', v: number, casas: number} | {k: 'id' | 'fn' | 'cmd' | 'const', nome: string} | {k: 'op', c: string}} Peca
 */

/** Motivo legível de não dar para checar. O código serve ao texto em pt e en. */
export class ErroDeLeitura extends Error {
  /** @param {string} codigo @param {string} [trecho] */
  constructor(codigo, trecho = '') {
    super(trecho ? `${codigo}: ${trecho}` : codigo);
    this.codigo = codigo;
    this.trecho = trecho;
  }
}
/** @param {string} codigo @param {string} [trecho] @returns {never} */
const recusar = (codigo, trecho) => { throw new ErroDeLeitura(codigo, trecho); };

/* ---- leitura ---- */

/* Nome escrito -> função. `asen` e `atg` ficam fora: em português quase sempre
   são "a · sen" e "a · tg". */
const FUNCOES = /** @type {Record<string, string>} */ ({
  sen: 'sin', sin: 'sin', cos: 'cos', tan: 'tan', tg: 'tan', cot: 'cot', cotg: 'cot', ctg: 'cot',
  sec: 'sec', csc: 'csc', cossec: 'csc', cosec: 'csc',
  arcsen: 'asin', arcsin: 'asin', asin: 'asin', arccos: 'acos', acos: 'acos', arctan: 'atan', arctg: 'atan', atan: 'atan',
  senh: 'sinh', sinh: 'sinh', cosh: 'cosh', tanh: 'tanh', tgh: 'tanh',
  ln: 'ln', log: 'log', exp: 'exp', sqrt: 'sqrt', raiz: 'sqrt', abs: 'abs',
});
const INVERSAS = /** @type {Record<string, string>} */ ({sin: 'asin', cos: 'acos', tan: 'atan'});
const GREGAS = ['alpha', 'beta', 'gamma', 'delta', 'epsilon', 'varepsilon', 'zeta', 'eta', 'theta', 'vartheta', 'kappa', 'lambda',
  'mu', 'nu', 'xi', 'rho', 'sigma', 'tau', 'phi', 'varphi', 'chi', 'psi', 'omega'];
const SEM_SUPORTE = ['int', 'iint', 'oint', 'lim', 'sum', 'prod', 'infty', 'infinito', 'max', 'min', 'mod', 'det', 'partial', 'nabla',
  'pm', 'mp', 'vec', 'begin', 'matrix', 'pmatrix', 'binom', 'floor', 'ceil', 'lfloor', 'lceil', 'dots', 'ldots', 'cdots'];
/* `acos x` pode ser "a · cos x" e `senh`, "sen h": se a letra solta aparece na
   mesma conta, não dá para saber. */
const LETRA_SUSPEITA = /** @type {Record<string, string>} */ ({
  asin: 'a', acos: 'a', atan: 'a', senh: 'h', sinh: 'h', cosh: 'h', tanh: 'h', tgh: 'h',
});
/* `mu`, `nu` e `xi` sem barra são produtos de letras: `m·u`. */
const NOMES = [...Object.keys(FUNCOES), ...GREGAS.filter((nome) => nome.length > 2), ...SEM_SUPORTE, 'pi'].sort((a, b) => b.length - a.length);
const LETRAS_GREGAS = /** @type {Record<string, string>} */ ({
  π: 'pi', α: 'alpha', β: 'beta', γ: 'gamma', δ: 'delta', ε: 'epsilon', θ: 'theta', κ: 'kappa', λ: 'lambda', μ: 'mu', ν: 'nu',
  ρ: 'rho', σ: 'sigma', τ: 'tau', φ: 'phi', ψ: 'psi', ω: 'omega',
});
const SOBRESCRITOS = '⁰¹²³⁴⁵⁶⁷⁸⁹';

/** @param {string} bruto */
function normalizar(bruto) {
  return bruto
    .replace(/[πα-ω]/g, (letra) => LETRAS_GREGAS[letra] ? ` \\${LETRAS_GREGAS[letra]} ` : letra)
    .replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]+/g, (algarismos) => `^{${[...algarismos].map((c) => SOBRESCRITOS.indexOf(c)).join('')}}`)
    .replace(/\$/g, ' ')
    .replace(/\\(?:operatorname|mathrm|text|mathit)\s*\*?\s*\{\s*([A-Za-z]+)\s*\}/g, ' \\$1 ')
    .replace(/\\(?:left|right|big|Big|bigg|Bigg|displaystyle|limits)(?![A-Za-z])/g, ' ')
    .replace(/\\[lr]vert(?![A-Za-z])/g, '|')
    .replace(/\\(?:quad|qquad)(?![A-Za-z])|\\[,;:! ]|~/g, ' ')
    .replace(/\\(?:cdot|times)(?![A-Za-z])|[·×∙⋅]/g, '*')
    .replace(/\\div(?![A-Za-z])|÷/g, '/')
    .replace(/[−–]/g, '-')
    .replace(/\*\*/g, '^')
    .replace(/(\d)\{,\}(\d)/g, '$1,$2')
    .replace(/\^\s*(?:\{\s*)?\\circ(?:\s*\})?/g, '°')
    .replace(/\\[dt]?frac(?![A-Za-z])\s*([\dA-Za-z])\s*([\dA-Za-z])(?!\d)/g, '\\frac{$1}{$2}')
    .replace(/\\[dt]?frac\s*(\d)\s*\{/g, '\\frac{$1}{')
    .replace(/\\[dt]frac(?![A-Za-z])/g, '\\frac')
    .replace(/√/g, ' \\sqrt ');
}

/** @param {string} texto @param {ReadonlySet<string>} declaradas @returns {Peca[]} */
function separar(texto, declaradas) {
  /** @type {Peca[]} */
  const pecas = [];
  const suspeitas = new Map();
  const nomear = (/** @type {string} */ nome) => {
    if (nome === 'pi') { pecas.push({k: 'const', nome}); return; }
    if (SEM_SUPORTE.includes(nome)) recusar('semSuporte', nome);
    if (Object.hasOwn(FUNCOES, nome)) {
      if (LETRA_SUSPEITA[nome]) suspeitas.set(LETRA_SUSPEITA[nome], nome);
      pecas.push({k: 'fn', nome: FUNCOES[nome]});
      return;
    }
    pecas.push({k: 'id', nome: nome + indiceAqui()});
  };
  let i = 0;
  const indiceAqui = () => {
    const achado = /^_(?:\{([A-Za-z0-9]{1,8})\}|([A-Za-z0-9]))/.exec(texto.slice(i));
    if (!achado) return '';
    i += achado[0].length;
    return `_${achado[1] || achado[2]}`;
  };
  while (i < texto.length) {
    const resto = texto.slice(i);
    const espaco = /^\s+/.exec(resto);
    if (espaco) { i += espaco[0].length; continue; }
    const numero = /^(?:\d+(?:[.,]\d+)?|[.,]\d+)/.exec(resto);
    if (numero) {
      const base = pecas.at(-2);
      if (pecas.at(-1)?.k === 'num' && !(base?.k === 'op' && base.c === '_')) recusar('numerosColados', texto);
      /* `1.000` é mil em português e um em inglês; o zero no fim denuncia o milhar. */
      if (/^[1-9]\d{0,2}[.,]\d\d0$/.test(numero[0])) recusar('milharAmbiguo', numero[0]);
      const escrito = numero[0].replace(',', '.');
      const depois = resto.slice(numero[0].length);
      /* `2e-3` pode ser 2·10⁻³ ou 2e − 3. */
      if (/^[eE][+-]?\d/.test(depois)) recusar('notacaoCientifica', numero[0] + depois.slice(0, 4));
      pecas.push({k: 'num', v: Number(escrito), casas: escrito.includes('.') ? escrito.split('.')[1].length : 0});
      i += numero[0].length;
      continue;
    }
    const comando = /^\\([A-Za-z]+)/.exec(resto);
    if (comando) {
      const nome = comando[1];
      i += comando[0].length;
      if (nome === 'frac') pecas.push({k: 'cmd', nome});
      else if (nome === 'pi' || Object.hasOwn(FUNCOES, nome) || GREGAS.includes(nome)) nomear(nome);
      else recusar('semSuporte', `\\${nome}`);
      continue;
    }
    const letras = /^[A-Za-z]+/.exec(resto);
    if (letras) {
      let palavra = letras[0];
      i += palavra.length;
      while (palavra) {
        const nome = NOMES.find((item) => palavra.startsWith(item));
        if (nome) { palavra = palavra.slice(nome.length); nomear(nome); continue; }
        const letra = palavra[0];
        palavra = palavra.slice(1);
        if (letra === 'e' && !declaradas.has('e')) { pecas.push({k: 'const', nome: 'e'}); continue; }
        /* `i` costuma ser a unidade imaginária: tratada como letra qualquer,
           `i^2 = -1` sairia "não bate". */
        if ((letra === 'i' || letra === 'j') && !declaradas.has(letra)) recusar('complexo', letra);
        pecas.push({k: 'id', nome: palavra ? letra : letra + indiceAqui()});
      }
      continue;
    }
    if (/^[+\-*/^()[\]{}|!°_]/.test(resto)) { pecas.push({k: 'op', c: resto[0]}); i += 1; continue; }
    recusar('simbolo', resto[0]);
  }
  for (const [letra, nome] of suspeitas) {
    if (pecas.some((peca) => peca.k === 'id' && peca.nome === letra)) recusar('nomeAmbiguo', nome);
  }
  return pecas;
}

const num = (/** @type {number} */ v) => /** @type {No} */ ({t: 'n', v, casas: 0});
const FECHA = /** @type {Record<string, string>} */ ({'(': ')', '[': ']', '{': '}'});

/** @param {Peca[]} pecas @returns {No} */
function montar(pecas) {
  let i = 0;
  let nivel = 0;
  let modulos = 0;
  const ver = () => pecas[i];
  const eOp = (/** @type {string} */ c, em = i) => { const peca = pecas[em]; return peca?.k === 'op' && peca.c === c; };
  const exigir = (/** @type {string} */ c) => { if (!eOp(c)) recusar('faltaFechar', c); i += 1; };
  const abre = () => eOp('(') || eOp('[') || eOp('{');
  const comecaFator = () => {
    const peca = ver();
    if (!peca) return false;
    if (peca.k !== 'op') return true;
    return abre() || (peca.c === '|' && modulos === 0);
  };

  function grupo() {
    const peca = ver();
    if (peca?.k !== 'op' || !FECHA[peca.c]) return recusar('faltaGrupo');
    i += 1;
    const foraDoModulo = modulos;
    modulos = 0;
    const dentro = soma();
    modulos = foraDoModulo;
    exigir(FECHA[peca.c]);
    return dentro;
  }

  /** O argumento de `sen x` sem parênteses: `2x`, `x^2`, `\frac{x}{2}`. */
  function argumentoSolto() {
    if (!comecaFator() || abre() || ver()?.k === 'fn') {
      if (ver()?.k !== 'fn') return abre() ? grupo() : recusar('faltaArgumento');
      return potencia();
    }
    let no = potencia();
    while (comecaFator() && ver().k !== 'fn') {
      if (ver().k === 'op') recusar('argumentoAmbiguo');
      no = {t: '*', a: no, b: potencia()};
    }
    if (eOp('/')) recusar('argumentoAmbiguo');
    return no;
  }

  /** `√2`, `\sqrt x`. Em `√2x` não dá para saber onde a raiz acaba. */
  function radicandoSolto() {
    const no = atomo();
    if (['num', 'id', 'const'].includes(ver()?.k)) recusar('argumentoAmbiguo');
    return no;
  }

  /** @param {string} nome @returns {No} */
  function funcao(nome) {
    let base = null;
    let expoente = null;
    let raiz = 2;
    if (nome === 'sqrt' && eOp('[')) {
      const indice = grupo();
      if (indice.t !== 'n' || !Number.isInteger(indice.v) || indice.v < 2 || indice.v > 99) return recusar('indiceDaRaiz');
      raiz = indice.v;
    }
    if (nome === 'log' && eOp('_')) {
      i += 1;
      base = eOp('{') ? grupo() : atomo();
    }
    if (eOp('^')) { i += 1; expoente = expoenteDe(); }
    const inversa = expoente?.t === 'neg' && expoente.a.t === 'n' && expoente.a.v === 1;
    if (inversa) {
      if (!INVERSAS[nome]) return recusar('inversaAmbigua', nome);
      nome = INVERSAS[nome];
      expoente = null;
    }
    const a = abre() ? grupo() : nome === 'sqrt' ? radicandoSolto() : argumentoSolto();
    /** @type {No} */
    let no = nome === 'sqrt' ? {t: 'raiz', n: raiz, a} : {t: 'f', nome, a};
    if (base) no = {t: '/', a: {t: 'f', nome: 'ln', a}, b: {t: 'f', nome: 'ln', a: base}};
    return expoente ? {t: '^', a: no, b: expoente} : no;
  }

  /** @returns {No} */
  function atomo() {
    const peca = ver();
    if (!peca) return recusar('incompleta');
    if (peca.k === 'num') { i += 1; return {t: 'n', v: peca.v, casas: peca.casas}; }
    if (peca.k === 'const') { i += 1; return {t: 'c', nome: /** @type {'pi' | 'e'} */ (peca.nome)}; }
    if (peca.k === 'id') {
      i += 1;
      if (/^[fgh]$/.test(peca.nome) && eOp('(')) recusar('funcaoSemNome', peca.nome);
      return {t: 'v', nome: peca.nome};
    }
    if (peca.k === 'fn') { i += 1; return funcao(peca.nome); }
    if (peca.k === 'cmd') { i += 1; const a = grupo(); return {t: '/', a, b: grupo()}; }
    if (abre()) return grupo();
    if (peca.c === '|' && modulos === 0) {
      i += 1;
      modulos += 1;
      const a = soma();
      modulos -= 1;
      exigir('|');
      return {t: 'f', nome: 'abs', a};
    }
    return recusar('incompleta', peca.c);
  }

  /** @returns {No} */
  function expoenteDe() {
    if (eOp('-')) { i += 1; return {t: 'neg', a: expoenteDe()}; }
    if (eOp('+')) { i += 1; return expoenteDe(); }
    return potencia();
  }

  /** @returns {No} */
  function potencia() {
    nivel += 1;
    if (nivel > TETO_DE_NIVEIS) recusar('longa');
    let base = atomo();
    while (eOp('!') || eOp('°')) {
      base = eOp('!') ? {t: '!', a: base} : {t: '*', a: base, b: {t: '/', a: {t: 'c', nome: 'pi'}, b: num(180)}};
      i += 1;
    }
    if (eOp('^')) {
      i += 1;
      let primeira = i;
      while (eOp('-', primeira) || eOp('+', primeira)) primeira += 1;
      const solto = ['num', 'id', 'const'].includes(pecas[primeira]?.k);
      const numerica = base.t === 'n' || base.t === 'c';
      const expoente = expoenteDe();
      /* `e^2x`: e²·x ou e^(2x)? Em `x^2y` e `e^x cos x` a leitura comum é uma só. */
      const depois = ver();
      if (solto && numerica && (depois?.k === 'id' || depois?.k === 'const' && depois.nome !== 'e')) recusar('expoenteAmbiguo');
      base = {t: '^', a: base, b: expoente};
    }
    nivel -= 1;
    return base;
  }

  /** @returns {No} */
  function comSinal() {
    if (eOp('-')) { i += 1; return {t: 'neg', a: comSinal()}; }
    if (eOp('+')) { i += 1; return comSinal(); }
    return potencia();
  }

  /** @returns {No} */
  function produto() {
    let no = comSinal();
    while (true) {
      if (eOp('*')) { i += 1; no = {t: '*', a: no, b: comSinal()}; continue; }
      if (eOp('/')) {
        i += 1;
        const b = comSinal();
        /* `1/2x`: 1/(2x) ou x/2? */
        if (comecaFator()) recusar('divisaoAmbigua');
        no = {t: '/', a: no, b};
        continue;
      }
      if (!comecaFator()) return no;
      no = {t: '*', a: no, b: potencia()};
    }
  }

  /** @returns {No} */
  function soma() {
    let no = produto();
    while (eOp('+') || eOp('-')) {
      const t = eOp('+') ? '+' : '-';
      i += 1;
      no = {t, a: no, b: produto()};
    }
    return no;
  }

  const no = soma();
  if (i < pecas.length) recusar('sobrou', nomeDaPeca(pecas[i]));
  return no;
}

/** @param {Peca} peca */
const nomeDaPeca = (peca) => peca.k === 'op' ? peca.c : peca.k === 'num' ? String(peca.v) : peca.nome;

/**
 * Lê uma expressão. `f(x) = ...` e `y' = ...` na frente são aceitos e tirados.
 * @param {string} bruto @param {{variaveis?: readonly string[]}} [opcoes] `variaveis` libera `i`, `j` e `e` como letras comuns
 * @returns {No}
 * @example lerExpressao('\\frac{\\sen 2x}{x^2}')
 */
export function lerExpressao(bruto, {variaveis = []} = {}) {
  const texto = String(bruto ?? '').trim();
  if (!texto) return recusar('vazia');
  if (texto.length > TETO_DE_LETRAS) return recusar('longa');
  const partes = texto.split('=');
  if (partes.length > 2) return recusar('igualdadeDentro');
  let corpo = partes[0];
  let nome = '';
  if (partes.length === 2) {
    const esquerda = partes[0].replace(/[\s$]/g, '');
    nome = /^([A-Za-z])'{0,3}(?:\((?:[A-Za-z]|\\[a-z]+)\))?$/.exec(esquerda)?.[1]
      || /^d([A-Za-z])\/d[A-Za-z]$/.exec(esquerda)?.[1] || /^\\[dt]?frac\{d([A-Za-z])\}\{d[A-Za-z]\}$/.exec(esquerda)?.[1] || '';
    if (!nome) return recusar('igualdadeDentro');
    corpo = partes[1];
  }
  const no = montar(separar(normalizar(corpo), new Set(variaveis)));
  if (nome && variaveisDe(no).includes(nome)) return recusar('igualdadeDentro');
  return no;
}

/** @param {No} no @returns {No[]} */
const filhos = (no) => 'b' in no ? [no.a, no.b] : 'a' in no ? [no.a] : [];

/** As letras livres, em ordem alfabética. @param {No} no @returns {string[]} */
export function variaveisDe(no) {
  const achadas = new Set();
  const pilha = [no];
  while (pilha.length) {
    const atual = /** @type {No} */ (pilha.pop());
    if (atual.t === 'v') achadas.add(atual.nome);
    pilha.push(...filhos(atual));
  }
  return [...achadas].sort();
}

/** Os números escritos na expressão. @param {No} no @returns {{v: number, casas: number}[]} */
export function numerosDe(no) {
  return [...(no.t === 'n' ? [{v: no.v, casas: no.casas}] : []), ...filhos(no).flatMap(numerosDe)];
}

/** @param {No} no @param {string} nome @param {No} valor @returns {No} */
export function substituir(no, nome, valor) {
  if (no.t === 'v') return no.nome === nome ? valor : no;
  if ('b' in no) return {...no, a: substituir(no.a, nome, valor), b: substituir(no.b, nome, valor)};
  return 'a' in no ? {...no, a: substituir(no.a, nome, valor)} : no;
}

/* ---- derivada ---- */

/** `p/q` quando o expoente é uma fração de inteiros escrita à mão. @param {No} no @returns {{p: number, q: number} | null} */
function fracaoInteira(no) {
  if (no.t === 'n') return Number.isInteger(no.v) ? {p: no.v, q: 1} : null;
  if (no.t === 'neg') { const f = fracaoInteira(no.a); return f && {p: -f.p, q: f.q}; }
  if (no.t !== '/') return null;
  const a = fracaoInteira(no.a);
  const b = fracaoInteira(no.b);
  if (!a || !b || a.q !== 1 || b.q !== 1 || b.p === 0) return null;
  const mdc = (/** @type {number} */ m, /** @type {number} */ n) => { while (n) [m, n] = [n, m % n]; return Math.abs(m); };
  const d = (mdc(a.p, b.p) || 1) * Math.sign(b.p);
  return {p: a.p / d, q: b.p / d};
}

/**
 * Derivada pelas regras, sem simplificar: ela só é avaliada, nunca mostrada.
 * @param {No} raizDaArvore @param {string} x
 * @returns {No}
 * @example derivar(lerExpressao('x^2'), 'x')
 */
export function derivar(raizDaArvore, x) {
  let nos = 0;
  const vez = (/** @type {No} */ a, /** @type {No} */ b) => /** @type {No} */ ({t: '*', a, b});
  const div = (/** @type {No} */ a, /** @type {No} */ b) => /** @type {No} */ ({t: '/', a, b});
  const f = (/** @type {string} */ nome, /** @type {No} */ a) => /** @type {No} */ ({t: 'f', nome, a});
  const quadrado = (/** @type {No} */ a) => /** @type {No} */ ({t: '^', a, b: num(2)});
  const menos = (/** @type {No} */ a) => /** @type {No} */ ({t: 'neg', a});
  const mais = (/** @type {No} */ a, /** @type {No} */ b) => /** @type {No} */ ({t: '+', a, b});
  const tira = (/** @type {No} */ a, /** @type {No} */ b) => /** @type {No} */ ({t: '-', a, b});
  /** @type {Record<string, (a: No) => No>} */
  const REGRAS = {
    sin: (a) => f('cos', a), cos: (a) => menos(f('sin', a)), tan: (a) => quadrado(f('sec', a)),
    cot: (a) => menos(quadrado(f('csc', a))), sec: (a) => vez(f('sec', a), f('tan', a)), csc: (a) => menos(vez(f('csc', a), f('cot', a))),
    asin: (a) => div(num(1), {t: 'raiz', n: 2, a: tira(num(1), quadrado(a))}),
    acos: (a) => menos(div(num(1), {t: 'raiz', n: 2, a: tira(num(1), quadrado(a))})),
    atan: (a) => div(num(1), mais(num(1), quadrado(a))),
    sinh: (a) => f('cosh', a), cosh: (a) => f('sinh', a), tanh: (a) => tira(num(1), quadrado(f('tanh', a))),
    ln: (a) => div(num(1), a), log: (a) => div(num(1), vez(a, f('ln', num(10)))), exp: (a) => f('exp', a),
    abs: (a) => div(a, f('abs', a)),
  };
  /** @param {No} no @returns {No} */
  const d = (no) => {
    nos += 1;
    if (nos > TETO_DE_NOS) recusar('longa');
    if (!variaveisDe(no).includes(x)) return num(0);
    switch (no.t) {
      case 'v': return num(1);
      case 'neg': return menos(d(no.a));
      case '+': return mais(d(no.a), d(no.b));
      case '-': return tira(d(no.a), d(no.b));
      case '*': return mais(vez(d(no.a), no.b), vez(no.a, d(no.b)));
      case '/': return div(tira(vez(d(no.a), no.b), vez(no.a, d(no.b))), quadrado(no.b));
      case 'raiz': return div(d(no.a), vez(num(no.n), {t: '^', a: no, b: num(no.n - 1)}));
      case 'f': return vez(REGRAS[no.nome](no.a), d(no.a));
      case '^': {
        if (!variaveisDe(no.b).includes(x)) {
          const fracao = fracaoInteira(no.b);
          /** @type {No} */
          const menosUm = fracao ? div(num(fracao.p - fracao.q), num(fracao.q)) : tira(no.b, num(1));
          if (fracao?.q === 1 && fracao.p === 1) return d(no.a);
          return vez(vez(no.b, {t: '^', a: no.a, b: menosUm}), d(no.a));
        }
        const log = f('ln', no.a);
        if (!variaveisDe(no.a).includes(x)) return vez(vez(no, log), d(no.b));
        return vez(no, mais(vez(d(no.b), log), div(vez(no.b, d(no.a)), no.a)));
      }
      default: return recusar('semDerivada', no.t);
    }
  };
  return d(raizDaArvore);
}

/* ---- avaliação ---- */

/**
 * @typedef {{v: number, erro: number, maior: number}} Valor
 *   `erro`: até quanto o arredondamento pode ter desviado `v`; `maior`: o maior número que apareceu no caminho.
 */
/** Fora do domínio (raiz de negativo, divisão por zero). */
export const INDEFINIDO = Object.freeze({v: NaN, erro: 0, maior: 0});
/** Grande ou pequeno demais para o computador: não diz nada sobre a conta. */
export const ESTOURO = Object.freeze({v: Infinity, erro: 0, maior: 0});

/** @param {number} v @param {number} erro @param {number} maior @returns {Valor} */
function pronto(v, erro, maior) {
  if (Number.isNaN(v)) return INDEFINIDO;
  if (!Number.isFinite(v) || !Number.isFinite(erro)) return ESTOURO;
  return {v, erro: erro + ARREDONDAMENTO * Math.abs(v), maior: Math.max(maior, Math.abs(v))};
}
/** Conta entre inteiros exatos continua exata: `(-1)^(n+1)` depende disso. @param {Valor} a @param {Valor} b @param {number} v */
const exato = (a, b, v) => a.erro === 0 && b.erro === 0 && [a.v, b.v, v].every(Number.isSafeInteger);
/** Zero que só apareceu porque o número ficou pequeno demais. */
const sumiu = (/** @type {number} */ v, /** @type {boolean} */ deveriaSerZero) => v === 0 && !deveriaSerZero;

/** @param {string} nome @param {Valor} a @returns {Valor} */
function avaliarFuncao(nome, a) {
  const {v, erro} = a;
  /* A escala natural de uma função é 1: `sen 0 = 0` precisa de uma régua. */
  const maior = Math.max(1, a.maior);
  const s = Math.sin(v);
  const c = Math.cos(v);
  const perto = (/** @type {number} */ alvo) => Math.abs(alvo) <= 4 * (erro + ARREDONDAMENTO);
  switch (nome) {
    case 'sin': return pronto(s, Math.abs(c) * erro + erro * erro + ARREDONDAMENTO, maior);
    case 'cos': return pronto(c, Math.abs(s) * erro + erro * erro + ARREDONDAMENTO, maior);
    case 'tan': return perto(c) ? INDEFINIDO : pronto(s / c, (erro + 2 * ARREDONDAMENTO) / (c * c), maior);
    case 'sec': return perto(c) ? INDEFINIDO : pronto(1 / c, (erro + 2 * ARREDONDAMENTO) / (c * c), maior);
    case 'csc': return perto(s) ? INDEFINIDO : pronto(1 / s, (erro + 2 * ARREDONDAMENTO) / (s * s), maior);
    case 'cot': return perto(s) ? INDEFINIDO : pronto(c / s, (erro + 2 * ARREDONDAMENTO) / (s * s), maior);
    case 'asin': case 'acos': {
      const sobra = 1 - v * v;
      if (Math.abs(v) > 1 + 4 * erro + ARREDONDAMENTO) return INDEFINIDO;
      const dentro = Math.max(-1, Math.min(1, v));
      const desvio = erro + ARREDONDAMENTO;
      return pronto(nome === 'asin' ? Math.asin(dentro) : Math.acos(dentro), Math.min(Math.sqrt(2 * desvio), desvio / Math.sqrt(Math.max(sobra, desvio))) + ARREDONDAMENTO, maior);
    }
    case 'atan': return pronto(Math.atan(v), erro / (1 + v * v) + ARREDONDAMENTO, maior);
    case 'sinh': return pronto(Math.sinh(v), Math.cosh(v) * (erro + ARREDONDAMENTO), maior);
    case 'cosh': return pronto(Math.cosh(v), Math.cosh(v) * (erro + ARREDONDAMENTO), maior);
    case 'tanh': return pronto(Math.tanh(v), erro + ARREDONDAMENTO, maior);
    case 'exp': return sumiu(Math.exp(v), false) ? ESTOURO : pronto(Math.exp(v), Math.exp(v) * (erro + ARREDONDAMENTO), maior);
    case 'ln': case 'log': {
      if (v <= 4 * erro) return INDEFINIDO;
      const escala = nome === 'log' ? Math.LN10 : 1;
      return pronto(Math.log(v) / escala, (erro / v + ARREDONDAMENTO) / escala, maior);
    }
    case 'abs': return pronto(Math.abs(v), erro, maior);
    default: return recusar('semSuporte', nome);
  }
}

/** @param {Valor} a @param {Valor} b @param {{p: number, q: number} | null} fracao @returns {Valor} */
function avaliarPotencia(a, b, fracao) {
  const maior = Math.max(a.maior, b.maior);
  const inteiro = b.erro === 0 && Number.isInteger(b.v);
  const quaseZero = Math.abs(a.v) <= 4 * a.erro;
  if (a.v === 0 && a.erro === 0) return b.v > 0 ? pronto(0, 0, maior) : INDEFINIDO;
  if (quaseZero && b.v <= 0) return INDEFINIDO;
  let v;
  if (inteiro) v = a.v ** b.v;
  else if (a.v > 0) v = a.v ** b.v;
  /* Raiz ímpar de negativo é real no curso, embora o computador diga que não. */
  else if (fracao && fracao.q % 2 === 1) v = (fracao.p % 2 === 0 ? 1 : -1) * Math.abs(a.v) ** (fracao.p / fracao.q);
  else return quaseZero && b.v > 0 ? pronto(0, a.erro ** b.v, maior) : INDEFINIDO;
  if (sumiu(v, false)) return ESTOURO;
  const relativo = Math.abs(b.v) * (a.erro / Math.abs(a.v)) + (inteiro ? Math.abs(b.v) * ARREDONDAMENTO : Math.abs(Math.log(Math.abs(a.v))) * (b.erro + ARREDONDAMENTO * Math.abs(b.v)));
  return pronto(v, Math.abs(v) * (relativo + ARREDONDAMENTO), maior);
}

/**
 * O valor num ponto, com o limite do próprio erro.
 * @param {No} no @param {Readonly<Record<string, number>>} em
 * @param {(numero: {v: number, casas: number}) => number} [folga] incerteza extra de um número escrito com casas decimais
 * @returns {Valor}
 * @example avaliar(lerExpressao('2x+1'), {x: 3}).v // 7
 */
export function avaliar(no, em, folga = () => 0) {
  if (no.t === 'n') return {v: no.v, erro: (Number.isInteger(no.v) ? 0 : ARREDONDAMENTO * Math.abs(no.v)) + folga(no), maior: Math.abs(no.v)};
  if (no.t === 'c') return {v: no.nome === 'pi' ? Math.PI : Math.E, erro: 2 * ARREDONDAMENTO, maior: 4};
  if (no.t === 'v') {
    if (!Object.hasOwn(em, no.nome)) return recusar('semValor', no.nome);
    return {v: em[no.nome], erro: 0, maior: Math.abs(em[no.nome])};
  }
  const a = avaliar(no.a, em, folga);
  if (a === INDEFINIDO || a === ESTOURO) return a;
  if (no.t === 'neg') return {...a, v: -a.v};
  if (no.t === 'f') return avaliarFuncao(no.nome, a);
  if (no.t === 'raiz') {
    if (no.n % 2 === 0 && a.v < -4 * a.erro) return INDEFINIDO;
    const modulo = Math.abs(a.v);
    const v = (no.n % 2 === 0 ? 1 : Math.sign(a.v)) * modulo ** (1 / no.n);
    const erro = modulo <= 4 * a.erro ? (5 * a.erro) ** (1 / no.n) : Math.abs(v) * (a.erro / (no.n * modulo) + 3 * ARREDONDAMENTO);
    return modulo <= 4 * a.erro && no.n % 2 === 0 ? pronto(0, erro, a.maior) : pronto(v, erro, a.maior);
  }
  if (no.t === '!') {
    if (!Number.isInteger(a.v) || a.v < 0) return INDEFINIDO;
    if (a.v > 170) return ESTOURO;
    let v = 1;
    for (let k = 2; k <= a.v; k += 1) v *= k;
    return pronto(v, a.v * ARREDONDAMENTO * v, a.maior);
  }
  const b = avaliar(no.b, em, folga);
  if (b === INDEFINIDO || b === ESTOURO) return b;
  const maior = Math.max(a.maior, b.maior);
  const inteiro = no.t === '+' ? a.v + b.v : no.t === '-' ? a.v - b.v : no.t === '*' ? a.v * b.v : no.t === '/' && b.v !== 0 ? a.v / b.v : NaN;
  if (exato(a, b, inteiro)) return {v: inteiro, erro: 0, maior: Math.max(maior, Math.abs(inteiro))};
  switch (no.t) {
    case '+': return pronto(a.v + b.v, a.erro + b.erro, maior);
    case '-': return pronto(a.v - b.v, a.erro + b.erro, maior);
    case '*': {
      const v = a.v * b.v;
      if (sumiu(v, a.v === 0 || b.v === 0)) return ESTOURO;
      return pronto(v, Math.abs(a.v) * b.erro + Math.abs(b.v) * a.erro + a.erro * b.erro, maior);
    }
    case '/': {
      if (Math.abs(b.v) <= 4 * b.erro) return INDEFINIDO;
      const v = a.v / b.v;
      if (sumiu(v, a.v === 0)) return ESTOURO;
      return pronto(v, (a.erro + Math.abs(v) * b.erro) / Math.abs(b.v), maior);
    }
    default: return avaliarPotencia(a, b, fracaoInteira(no.b));
  }
}
