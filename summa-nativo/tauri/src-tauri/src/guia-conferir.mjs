// @ts-check
/* A ferramenta `conferir_conta` do tutor: o que ele lê para usar e o que volta.
   Os textos de volta dizem só o fato conferido; como explicar é com o tutor. */
import {conferirDerivada, conferirIgualdade, conferirIntegral, conferirPrimitiva, conferirSolucao} from './conferir-conta.mjs';

/** @typedef {import('./conferir-conta.mjs').Desfecho} Desfecho */

export const CONFERIR_DESCRIPTION =
  'Checks algebra and calculus the student or you wrote. Call it before saying a result is right or wrong. ' +
  'Accepts simple LaTeX or plain text with letters. Says "bate", "não bate" (with a value where they differ) or "não deu para checar". ' +
  'It tests many values, it does not prove. When it cannot check, say so to the student. No limits, matrices, series or complex numbers.';

const texto = (/** @type {string} */ description, extra = {}) => ({type: 'string', min: 1, max: 500, trim: true, description, ...extra});
export const CONFERIR_FIELDS = {
  tipo: {type: 'enum', values: ['igualdade', 'derivada', 'primitiva', 'integral', 'solucao']},
  conta: texto('igualdade: one side; derivada: the function; primitiva and integral: the integrand; solucao: the equation (separate a system with ";").'),
  resposta: texto('The answer to check; solucao: "2; -2", or "x=1, y=2" for a system.'),
  variavel: {type: 'string', max: 12, optional: true, description: 'Only when there is more than one letter.'},
  de: texto('integral: lower limit.', {optional: true}),
  ate: texto('integral: upper limit.', {optional: true}),
  dominio: {type: 'string', max: 40, optional: true, description: 'Values the letter may take, as "0 < x" or "-1 < x < 1".'},
};

/** O campo `conferir` do quiz: a conta de onde sai a resposta certa, com os campos da ferramenta. */
export const GABARITO_FIELD = {
  type: 'object', optional: true,
  description: 'Send it when the right option is the result of a calculation. The desk checks every option and refuses the card, unseen by the student, if the key is wrong or another option also matches.',
  fields: (({tipo, conta, variavel, de, ate, dominio}) => ({tipo, conta, variavel, de, ate, dominio}))(CONFERIR_FIELDS),
};

const FRASES = {
  'pt-BR': {
    gabarito: {
      recusa: 'O cartão não foi mostrado ao aluno: {motivo}', refazer: 'Corrija o quiz e mande de novo.',
      desistir: 'É a segunda recusa seguida: em vez de outro quiz, explique em texto.',
      errada: 'a opção {n}, marcada como certa, não bate com a conta. {conferencia}', outraCerta: 'A opção {n} bate.', duas: 'a opção {n} também bate com a conta.',
    },
    bate: 'Bate: testado em vários valores, sem diferença.',
    incompleta: 'Satisfaz a equação, mas não é a única solução.',
    naoBate: 'Não bate.',
    naoDeu: 'Não deu para checar: {motivo}. Diga isso ao aluno em vez de garantir o resultado.',
    exemplo: 'Em {em}, a conta dá {certo} e a resposta dá {recebido}.',
    exemploSolto: 'A conta dá {certo} e a resposta dá {recebido}.',
    motivos: {
      divisaoAmbigua: 'a divisão está ambígua; ponha parênteses, como 1/(2x) ou (1/2)x',
      argumentoAmbiguo: 'não dá para saber onde o argumento da função acaba; ponha parênteses',
      expoenteAmbiguo: 'o expoente está ambíguo; ponha chaves, como e^{2x}',
      notacaoCientifica: 'escreva a potência de dez como 10^{-3}', nomeAmbiguo: '"{trecho}" pode ser função ou produto de letras',
      inversaAmbigua: 'o expoente −1 em "{trecho}" pode ser inversa ou inverso', numerosColados: 'há dois números colados; confira o separador de milhar', milharAmbiguo: '"{trecho}" pode ser milhar ou decimal; escreva sem o separador ou sem os zeros do fim',
      complexo: 'números complexos não são conferidos', semSuporte: '"{trecho}" não é conferido', simbolo: 'o símbolo "{trecho}" não é lido',
      funcaoSemNome: 'falta dizer o que é {trecho}', igualdadeDentro: 'mande um lado de cada vez, sem o sinal de igual', faltaIgual: 'a equação precisa de um sinal de igual',
      faltaFechar: 'falta fechar "{trecho}"', faltaGrupo: 'falta uma parte da fração', faltaArgumento: 'falta o argumento da função', incompleta: 'a expressão está incompleta',
      sobrou: 'sobrou "{trecho}" no fim', indiceDaRaiz: 'o índice da raiz precisa ser um inteiro', vazia: 'a expressão está vazia', longa: 'a expressão é longa demais',
      qualVariavel: 'há várias letras ({trecho}); diga qual é a variável', ordem: 'só vão derivadas de primeira a quarta ordem', semValor: 'falta o valor de {trecho}', semDerivada: 'essa função não é derivada aqui',
      poucosPontos: 'a conta quase não existe nos valores testados; mande o domínio', contaInstavel: 'os números ficam grandes ou próximos demais para decidir',
      naoExiste: 'um dos lados não existe', integralNaoConverge: 'a função explode ou não existe no intervalo; a integral pode divergir', limiteComLetra: 'a integral precisa de números nos limites e uma letra só',
      dominio: 'escreva o domínio como "0 < x" ou "-1 < x < 1"', faltaLimite: 'faltam os limites da integral',
    },
    avisos: {
      sinalTrocado: 'O sinal está trocado.', fatorConstante: 'A resposta é {valor} vez(es) a conta.', sobraConstante: 'A diferença é sempre {valor}.',
      bateEmParte: 'Bate em parte dos valores, como {em}: pode faltar um módulo ou uma condição.', arredondado: 'A resposta está arredondada.',
      soParaInteiros: 'Vale para {trecho} inteiro.', recebidoNaoExiste: 'Em {em}, a resposta não existe e a conta existe.', certoNaoExiste: 'Em {em}, a resposta existe e a conta não.',
      semConstante: 'Falta a constante de integração.', primitivaNaoExiste: 'Em {em}, a função existe e a primitiva não: pode faltar um módulo.',
      naoEhSolucao: '{trecho} não satisfaz a equação.', haOutraSolucao: 'Há outra solução perto de {valor}.', faltaSolucao: 'Falta uma solução perto de {valor}.',
      todasSemProva: 'Não foi achada outra solução entre −50 e 50, o que não prova que não exista.',
    },
  },
  en: {
    gabarito: {
      recusa: 'The card was not shown to the student: {motivo}', refazer: 'Fix the quiz and send it again.',
      desistir: 'This is the second refusal in a row: explain in text instead of sending another quiz.',
      errada: 'option {n}, marked as correct, does not match the work. {conferencia}', outraCerta: 'Option {n} matches.', duas: 'option {n} also matches the work.',
    },
    bate: 'Match: tested on many values, no difference.',
    incompleta: 'It satisfies the equation, but it is not the only solution.',
    naoBate: 'No match.',
    naoDeu: 'Could not check: {motivo}. Tell the student that instead of vouching for the result.',
    exemplo: 'At {em}, the work gives {certo} and the answer gives {recebido}.',
    exemploSolto: 'The work gives {certo} and the answer gives {recebido}.',
    motivos: {
      divisaoAmbigua: 'the division is ambiguous; add parentheses, as in 1/(2x) or (1/2)x',
      argumentoAmbiguo: 'it is unclear where the function argument ends; add parentheses',
      expoenteAmbiguo: 'the exponent is ambiguous; add braces, as in e^{2x}',
      notacaoCientifica: 'write the power of ten as 10^{-3}', nomeAmbiguo: '"{trecho}" may be a function or a product of letters',
      inversaAmbigua: 'the exponent −1 on "{trecho}" may be the inverse or the reciprocal', numerosColados: 'two numbers touch; check the thousands separator', milharAmbiguo: '"{trecho}" may be thousands or a decimal; write it without the separator or without the trailing zeros',
      complexo: 'complex numbers are not checked', semSuporte: '"{trecho}" is not checked', simbolo: 'the symbol "{trecho}" is not read',
      funcaoSemNome: 'say what {trecho} is', igualdadeDentro: 'send one side at a time, without the equals sign', faltaIgual: 'the equation needs an equals sign',
      faltaFechar: '"{trecho}" is not closed', faltaGrupo: 'part of the fraction is missing', faltaArgumento: 'the function argument is missing', incompleta: 'the expression is incomplete',
      sobrou: '"{trecho}" is left over', indiceDaRaiz: 'the root index must be an integer', vazia: 'the expression is empty', longa: 'the expression is too long',
      qualVariavel: 'there are several letters ({trecho}); say which is the variable', ordem: 'only first to fourth derivatives', semValor: 'the value of {trecho} is missing', semDerivada: 'this function is not differentiated here',
      poucosPontos: 'the expression barely exists on the tested values; send the domain', contaInstavel: 'the numbers are too large or too close to decide',
      naoExiste: 'one side does not exist', integralNaoConverge: 'the function blows up or does not exist on the interval; the integral may diverge', limiteComLetra: 'the integral needs numeric limits and a single letter',
      dominio: 'write the domain as "0 < x" or "-1 < x < 1"', faltaLimite: 'the integral limits are missing',
    },
    avisos: {
      sinalTrocado: 'The sign is flipped.', fatorConstante: 'The answer is {valor} times the work.', sobraConstante: 'The difference is always {valor}.',
      bateEmParte: 'It matches on some values, such as {em}: an absolute value or a condition may be missing.', arredondado: 'The answer is rounded.',
      soParaInteiros: 'It holds for integer {trecho}.', recebidoNaoExiste: 'At {em}, the answer does not exist and the work does.', certoNaoExiste: 'At {em}, the answer exists and the work does not.',
      semConstante: 'The constant of integration is missing.', primitivaNaoExiste: 'At {em}, the function exists and the antiderivative does not: an absolute value may be missing.',
      naoEhSolucao: '{trecho} does not satisfy the equation.', haOutraSolucao: 'There is another solution near {valor}.', faltaSolucao: 'A solution near {valor} is missing.',
      todasSemProva: 'No other solution was found between −50 and 50, which does not prove there is none.',
    },
  },
};
export const FRASES_CONFERIR = FRASES;

/** @param {string} molde @param {Record<string, unknown>} valores */
const preencher = (molde, valores) => molde.replace(/\{(\w+)\}/g, (tudo, nome) => valores[nome] === undefined ? tudo : String(valores[nome]));

/**
 * O texto que volta ao tutor.
 * @param {Desfecho} desfecho @param {string} [idioma] `en` ou `pt-BR`
 * @returns {string}
 * @example textoDaConferencia(conferirDerivada('\\cos x', '\\sen x')) // 'Não bate. Em x = 2, … O sinal está trocado.'
 */
export function textoDaConferencia(desfecho, idioma = 'pt-BR') {
  const f = idioma === 'en' ? FRASES.en : FRASES['pt-BR'];
  const numero = (/** @type {number} */ v) => {
    const curto = String(Number(v.toPrecision(6)));
    return idioma === 'en' ? curto : curto.replace('.', ',');
  };
  const lugar = (/** @type {Record<string, number>} */ em) => Object.entries(em).map(([nome, v]) => `${nome} = ${numero(v)}`).join(idioma === 'en' ? ', ' : ' e ');
  const avisos = desfecho.avisos.map((aviso) => preencher(/** @type {Record<string, string>} */ (f.avisos)[aviso.codigo], {
    em: aviso.em && lugar(aviso.em), valor: aviso.valor === undefined ? undefined : numero(aviso.valor), trecho: aviso.trecho,
  }));
  if (desfecho.resultado === 'bate') {
    /* "Bate" na frente faria o tutor parar de ler antes da ressalva. */
    const incompleta = desfecho.avisos.some(({codigo}) => codigo === 'haOutraSolucao');
    return [incompleta ? f.incompleta : f.bate, ...avisos].join(' ');
  }
  if (desfecho.resultado === 'nao_deu') {
    const motivo = preencher(/** @type {Record<string, string>} */ (f.motivos)[desfecho.motivo], {trecho: desfecho.trecho});
    return preencher(f.naoDeu, {motivo});
  }
  const {em, certo, recebido} = desfecho.exemplo;
  const exemplo = certo === null || recebido === null ? ''
    : preencher(Object.keys(em).length ? f.exemplo : f.exemploSolto, {em: lugar(em), certo: numero(certo), recebido: numero(recebido)});
  return [f.naoBate, exemplo, ...avisos].filter(Boolean).join(' ');
}

/** @param {string} texto @returns {Record<string, [number | null, number | null]> | null} */
function lerDominio(texto) {
  const n = '(-?\\d+(?:[.,]\\d+)?)';
  const valor = (/** @type {string | undefined} */ v) => v === undefined ? null : Number(v.replace(',', '.'));
  const limpo = texto.replace(/\s|\$/g, '').replace(/\\?(?:leq?|le)(?![a-z])|≤/g, '<').replace(/\\?(?:geq?|ge)(?![a-z])|≥/g, '>').replace(/=/g, '');
  let m = new RegExp(`^(?:${n}<)?([A-Za-z]\\w*)(?:<${n})?$`).exec(limpo);
  if (m && (m[1] || m[3])) return {[m[2]]: [valor(m[1]), valor(m[3])]};
  m = new RegExp(`^([A-Za-z]\\w*)>${n}$`).exec(limpo);
  return m ? {[m[1]]: [valor(m[2]), null]} : null;
}

/**
 * As soluções como o modelo as escreve. "x=2; y=1" é uma solução só, com duas letras: lida
 * como duas, a resposta certa de um sistema saía como errada. Em "x=2; -2", o segundo valor
 * é da mesma letra.
 * @param {string} resposta @returns {Array<string | Record<string, string>>}
 * @example lerSolucoes('x=2; y=1') // [{x: '2', y: '1'}]
 */
function lerSolucoes(resposta) {
  const partes = resposta.split(';').map((parte) => parte.trim()).filter(Boolean);
  if (!resposta.includes('=')) return partes;
  const lidas = partes.map((parte) => parte.split(/,(?=\s*[A-Za-z]\w*\s*=)/).map((par) => {
    const [nome, ...valor] = par.split('=');
    return valor.length ? [nome.trim(), valor.join('=').trim()] : ['', nome.trim()];
  }));
  const nomes = lidas.flat().map(([nome]) => nome).filter(Boolean);
  const letras = new Set(nomes);
  if (lidas.every((uma) => uma.length === 1 && uma[0][0]) && letras.size === nomes.length) return [Object.fromEntries(lidas.flat())];
  return lidas.map((uma) => Object.fromEntries(uma.map(([nome, valor]) => [nome || (letras.size === 1 ? nomes[0] : ''), valor])));
}

/**
 * Executa a ferramenta com o que o tutor mandou.
 * @param {{tipo: string, conta: string, resposta: string, variavel?: string, de?: string, ate?: string, dominio?: string}} pedido
 * @returns {Desfecho}
 * @example conferirConta({tipo: 'solucao', conta: 'x^2 = 4', resposta: '2; -2'}).resultado // 'bate'
 */
export function conferirConta(pedido) {
  /* O modelo às vezes manda número onde se pede texto, ou esquece um campo. */
  const campo = (/** @type {'tipo' | 'conta' | 'resposta' | 'variavel' | 'de' | 'ate' | 'dominio'} */ nome) => String(pedido?.[nome] ?? '').trim();
  const [tipo, conta, resposta, variavel, de, ate, dominio] = [campo('tipo'), campo('conta'), campo('resposta'), campo('variavel'), campo('de'), campo('ate'), campo('dominio')];
  /** @returns {Desfecho} */
  const naoDeu = (/** @type {string} */ motivo) => ({resultado: 'nao_deu', motivo, avisos: []});
  const lido = dominio ? lerDominio(dominio) : undefined;
  if (lido === null) return naoDeu('dominio');
  const opcoes = {...(variavel ? {variavel} : {}), ...(lido ? {dominio: lido} : {})};
  switch (tipo) {
    case 'igualdade': return conferirIgualdade(conta, resposta, opcoes);
    case 'derivada': return conferirDerivada(conta, resposta, opcoes);
    case 'primitiva': return conferirPrimitiva(conta, resposta, opcoes);
    case 'integral': return de && ate ? conferirIntegral(conta, de, ate, resposta, opcoes) : naoDeu('faltaLimite');
    case 'solucao': {
      const equacoes = conta.split(';').map((parte) => parte.trim()).filter(Boolean);
      return conferirSolucao(equacoes, lerSolucoes(resposta), opcoes);
    }
    default: return naoDeu('semSuporte');
  }
}

/* ---- gabarito do quiz ---- */

/**
 * A opção como a pessoa a escreve ("$f'(x) = 2x$", "x = 2 ou x = -2") no formato
 * da ferramenta. O que sobrar de prosa ela não lê, e aí não dá para checar.
 * @param {string} rotulo @param {{tipo?: string, conta?: string}} pedido @returns {string}
 */
function respostaDaOpcao(rotulo, {tipo, conta}) {
  const limpo = String(rotulo ?? '').replace(/\$|\\[()[\]]|\\[,;!]/g, ' ').trim().replace(/\.$/, '');
  if (tipo !== 'solucao') return limpo;
  const sistema = String(conta ?? '').includes(';');
  const partes = limpo.replace(/^S\s*=\s*/, '').replace(/\\[{}]/g, ' ').replace(/^\s*\{(.*)\}\s*$/, '$1')
    .replace(/\\(?:text|mathrm)\{\s*(ou|e|or|and)\s*\}/g, ' $1 ').replace(/\s(?:ou|e|or|and)\s/g, sistema ? ', ' : ';');
  if (sistema) return partes.trim();
  /* Em "{-2,2}", a vírgula colada pode ser decimal: sem certeza, não se recusa o cartão. */
  if (/^S?\s*=?\s*\\?\{[^{}]*\d,[-+\d][^{}]*\}$/.test(limpo) && !/;|,\s/.test(limpo)) return '';
  /* Sem o "x =", o conferidor também procura a solução que ficou faltando. */
  return partes.split(/;|,\s+/).map((parte) => parte.trim().replace(/^[A-Za-z]\w*\s*=\s*/, '')).filter(Boolean).join('; ');
}

/**
 * Confere o gabarito antes de o cartão aparecer. Só recusa com certeza: a certa
 * que não bate, ou outra que bate tanto quanto ela. O que não deu para checar passa.
 * @param {{options?: Array<{label?: string, value?: string}>, correctAnswer?: string | string[], conferir?: any}} quiz
 * @param {string} [idioma] @returns {string} o motivo da recusa, ou `''` para mostrar
 * @example motivoDoGabarito({options: [{label: '2x'}, {label: 'x'}], correctAnswer: 'x', conferir: {tipo: 'derivada', conta: 'x^2'}})
 *   // 'a opção 2, marcada como certa, não bate com a conta. … A opção 1 bate.'
 */
export function motivoDoGabarito({options, correctAnswer, conferir}, idioma = 'pt-BR') {
  if (!conferir || typeof conferir !== 'object' || !Array.isArray(options)) return '';
  const f = (idioma === 'en' ? FRASES.en : FRASES['pt-BR']).gabarito;
  const certas = new Set((Array.isArray(correctAnswer) ? correctAnswer : [correctAnswer]).map((valor) => String(valor ?? '').trim()));
  const opcoes = options.map((opcao, i) => {
    const rotulo = String(opcao?.label ?? '').trim();
    const desfecho = conferirConta({...conferir, resposta: respostaDaOpcao(rotulo, conferir)});
    /* "2" e "2 e −2" satisfazem x² = 4, mas só a segunda responde: a que bate com
       ressalva (falta solução, constante, módulo; veio arredondada) vale menos. */
    const ressalva = desfecho.resultado === 'bate' && desfecho.avisos.some(({codigo}) => codigo !== 'soParaInteiros' && codigo !== 'todasSemProva');
    return {n: i + 1, certa: certas.has(String(opcao?.value ?? '').trim() || rotulo), desfecho, bate: desfecho.resultado === 'bate' && !ressalva, ressalva};
  });
  const marcadas = opcoes.filter(({certa}) => certa);
  const errada = marcadas.find(({desfecho}) => desfecho.resultado === 'nao_bate');
  if (errada) {
    const outra = opcoes.find(({certa, bate}) => !certa && bate);
    return [preencher(f.errada, {n: errada.n, conferencia: textoDaConferencia(errada.desfecho, idioma)}), outra && preencher(f.outraCerta, {n: outra.n})].filter(Boolean).join(' ');
  }
  if (!marcadas.some(({bate, ressalva}) => bate || ressalva)) return '';
  const comRessalva = marcadas.some(({ressalva}) => ressalva);
  const sobra = opcoes.find(({certa, bate, ressalva}) => !certa && (bate || (ressalva && comRessalva)));
  return sobra ? preencher(f.duas, {n: sobra.n}) : '';
}

/**
 * O que o tutor lê quando o cartão não foi mostrado.
 * @param {string} motivo @param {number} seguidas recusas seguidas, contando esta @param {string} [idioma] @returns {string}
 */
export function textoDaRecusa(motivo, seguidas, idioma = 'pt-BR') {
  const f = (idioma === 'en' ? FRASES.en : FRASES['pt-BR']).gabarito;
  return `${preencher(f.recusa, {motivo})} ${seguidas >= 2 ? f.desistir : f.refazer}`;
}
