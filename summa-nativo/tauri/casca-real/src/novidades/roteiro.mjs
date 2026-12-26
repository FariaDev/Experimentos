// @ts-check
/* A experiência de Novidades das versões grandes, sem DOM: as telas de cada
   caminho, os números de quem abre, as medidas e o endereço do vídeo. */

/** O vídeo de lançamento, no site da Summa. Vazio, o botão não aparece em
 * lugar nenhum. Só endereço https. */
export const VIDEO = '';

/**
 * A 1.5.3 (`antes`) e a versão nova (`agora`), medidas no mesmo computador.
 * É só preencher os números: a cena "Refeita por dentro" mostra o que diminuiu
 * e esconde o resto, inclusive o que estiver `null`.
 * Medianas de 7 rodadas num Mac (26/12/2026): aberta pela segunda vez, memória
 * com um PDF aberto somando os processos, e o .dmg.
 * @type {Record<'abrir'|'memoria'|'instalador', {antes: number|null, agora: number|null, unidade: 's'|'MB'}>}
 */
export const MEDIDAS = {
  abrir: {antes: 1.02, agora: 1.03, unidade: 's'},
  memoria: {antes: 393, agora: 254, unidade: 'MB'},
  instalador: {antes: 169, agora: 12, unidade: 'MB'},
};

/** Abaixo disso a diferença se confunde com a variação de uma medida para outra. */
const GANHO_MINIMO = 0.05;

/** As telas, na ordem. `boasVindas` é de quem acabou de instalar: sem "o que mudou". */
export const TELAS = Object.freeze({
  novidades: Object.freeze(['abre', 'refeita', 'cheia', 'foto', 'erros', 'anki', 'vale', 'fim']),
  boasVindas: Object.freeze(['conferir', 'cheia', 'foto']),
});
/** @typedef {keyof typeof TELAS} Caminho */

const SEM_CENA = ['abre', 'vale', 'fim'];
/** @param {string} tela @example temCena('erros') // true */
export const temCena = (tela) => !SEM_CENA.includes(tela);

/** Título e texto de cada cena, no catálogo. @type {Record<string, [string, string]>} */
export const TEXTOS = {
  refeita: ['news.rebuilt', 'news.rebuiltBody'],
  cheia: ['releaseNotes.summa2.full', 'releaseNotes.summa2.fullBody'],
  foto: ['news.phone', 'news.phoneBody'],
  erros: ['releaseNotes.summa2.errors', 'releaseNotes.summa2.errorsBody'],
  anki: ['releaseNotes.summa2.anki', 'releaseNotes.summa2.ankiBody'],
  conferir: ['news.check', 'news.checkBody'],
};
/** Os cartões das duas telas de lista: `<chave>` é o título e `<chave>Body`, o texto. */
export const CONFERIR = ['kept', 'settings', 'git', 'zen', 'old'].map((id) => `releaseNotes.summa2.${id}`);
export const TAMBEM = ['formulas', 'comfort', 'offline'].map((id) => `releaseNotes.summa2.${id}`);

/**
 * "2 de 5": a posição entre as cenas; null nas telas que não são cena.
 * @param {Caminho} caminho @param {string} tela @returns {{n: number, total: number}|null}
 * @example contagem('boasVindas', 'cheia') // {n: 2, total: 3}
 */
export function contagem(caminho, tela) {
  const cenas = TELAS[caminho].filter(temCena);
  const n = cenas.indexOf(tela) + 1;
  return n ? {n, total: cenas.length} : null;
}

/** O que se sabe de quem abriu; o que não deu para contar fica em zero.
 * @typedef {{materias: number, conversas: number, livros: number, erros: boolean, cartoes: boolean}} Fatos */

/**
 * Os números da abertura, sem os zeros. Sem nenhum, a linha não aparece.
 * @param {Fatos} fatos @returns {Array<{chave: string, count: number}>}
 * @example numeros({materias: 1, conversas: 3, livros: 0, erros: false, cartoes: true}).length // 2
 */
export function numeros({materias, conversas, livros}) {
  return [{chave: 'news.courses', count: materias}, {chave: 'news.chats', count: conversas}, {chave: 'news.books', count: livros}]
    .filter(({count}) => count > 0);
}

/**
 * O Experimentar só aparece quando há o que abrir.
 * @param {string} tela @param {Fatos} fatos @returns {boolean}
 * @example podeExperimentar('cheia', {materias: 1, conversas: 0, livros: 0, erros: false, cartoes: false}) // false
 */
export function podeExperimentar(tela, fatos) {
  if (tela === 'foto') return true;
  if (tela === 'cheia') return fatos.livros > 0;
  if (tela === 'erros') return fatos.erros;
  return tela === 'anki' && fatos.cartoes;
}

/**
 * As medidas que melhoraram, prontas para desenhar. `parte` é o tamanho da barra
 * nova em relação à antiga. O destaque é `vezes` quando caiu à metade ou mais
 * (169 para 12 é 14× menor) e `porcento` a menos nos outros casos.
 * @param {Record<string, {antes: number|null, agora: number|null, unidade: string}>} [medidas]
 * @returns {Array<{id: string, antes: number, agora: number, unidade: string, parte: number, forma: 'vezes'|'porcento', quanto: number}>}
 * @example ganhos({abrir: {antes: 4, agora: 1, unidade: 's'}})[0].parte // 0.25
 */
export function ganhos(medidas = MEDIDAS) {
  return Object.entries(medidas).flatMap(([id, {antes, agora, unidade}]) => {
    if (!antes || !agora || agora > antes * (1 - GANHO_MINIMO)) return [];
    const vezes = antes / agora, parte = agora / antes;
    return [{id, antes, agora, unidade, parte, ...(vezes >= 2
      ? {forma: /** @type {const} */ ('vezes'), quanto: vezes < 10 ? Math.floor(vezes * 10) / 10 : Math.round(vezes)}
      : {forma: /** @type {const} */ ('porcento'), quanto: Math.round((1 - parte) * 100)})}];
  });
}

/** @param {string} [endereco] @example temVideo('') // false */
export const temVideo = (endereco = VIDEO) => /^https:\/\/./.test(endereco);

const BARRAS = 12;
/**
 * O recorte que deixa o visual novo subir em barras, como as da marca: a direita
 * vai na frente. Sempre com o mesmo número de pontos, para o recorte se animar.
 * @param {number} quanto de 0 (nada) a 1 (tudo) @returns {string} um `clip-path`
 * @example recorteEmBarras(1).includes('100% 0%') // true
 */
export function recorteEmBarras(quanto) {
  const pontos = ['0% 100%'];
  for (let i = 0; i < BARRAS; i += 1) {
    const vez = Math.min(1, Math.max(0, (quanto * 1.7 - (1 - i / (BARRAS - 1))) / 0.7));
    const topo = +(100 * (1 - vez) ** 3).toFixed(2);
    pontos.push(`${+(100 * i / BARRAS).toFixed(3)}% ${topo}%`, `${+(100 * (i + 1) / BARRAS).toFixed(3)}% ${topo}%`);
  }
  return `polygon(${[...pontos, '100% 100%'].join(',')})`;
}
