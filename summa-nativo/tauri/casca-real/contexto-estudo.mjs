// @ts-check
/* O `[Contexto da Mesa]` que acompanha a fala do aluno (`studycontext.cjs` e
   `core/studycontext.bend` da 1.5.3): matéria, exercício, caderno, referências
   abertas e a captura. A conversa principal e o resumo do chat lateral tiram
   os textos daqui. Puro: sem DOM, relógio ou disco. */

const TEXTOS_CONTEXTO_ESTUDO = {
  'pt-BR': {
    header: '[Contexto da Mesa]', course: '- matéria: {valor}', exercise: '- exercício ativo: {valor}',
    draft: '- rascunho Xournal++ aberto: {valor}',
    refsHeader: '- referências abertas na mesa (abertas, não lidas por você):',
    capture: 'captura desta mensagem: janela {app} às {time}', appPadrao: 'do Xournal++', appOutro: 'de {app}',
    from: ', do exercício {valor}', stale: ' — atenção: a captura é de outro exercício, não do ativo',
  },
  en: {
    header: '[Desk context]', course: '- course: {valor}', exercise: '- active exercise: {valor}',
    draft: '- Xournal++ draft open: {valor}',
    refsHeader: '- references open on the desk (open, not read by you):',
    capture: 'capture for this message: {app} window at {time}', appPadrao: 'Xournal++', appOutro: '{app}',
    from: ', from exercise {valor}', stale: ' — warning: the capture is from another exercise, not the active one',
  },
};

/** @param {string} idioma */
const textosDoContexto = (idioma) => TEXTOS_CONTEXTO_ESTUDO[idioma === 'en' ? 'en' : 'pt-BR'];
/* Função no `replace`: `$&` no nome de um arquivo não é padrão. */
const comValor = (/** @type {string} */ texto, /** @type {string} */ valor, chave = 'valor') => texto.replace(`{${chave}}`, () => valor);
const numaLinha = (/** @type {unknown} */ valor) => (typeof valor === 'string' ? valor.replace(/[\r\n\u2028\u2029]+/g, ' ').trim() : '');

/**
 * As linhas do contexto, do cabeçalho às referências; vazio sem nenhum fato.
 * @param {string} idioma idioma do tutor
 * @param {{course?: string, exercise?: string, draft?: string, refs?: string[]}} fatos refs já formatadas
 * @returns {string[]}
 * @example linhasDoContexto('pt-BR', {course: 'Cálculo'}) // ['[Contexto da Mesa]', '- matéria: Cálculo']
 */
export function linhasDoContexto(idioma, {course = '', exercise = '', draft = '', refs = []}) {
  const textos = textosDoContexto(idioma);
  const linhas = [
    ...(course ? [comValor(textos.course, course)] : []),
    ...(exercise ? [comValor(textos.exercise, exercise)] : []),
    ...(draft ? [comValor(textos.draft, draft)] : []),
    ...(refs.length ? [textos.refsHeader, ...refs.map((ref) => `  · ${ref}`)] : []),
  ];
  return linhas.length ? [textos.header, ...linhas] : [];
}

/** A linha da captura. Sem exercício gravado nela, não fala de exercício. */
function linhaDaCaptura(/** @type {string} */ idioma, /** @type {any} */ imagem, /** @type {string} */ ativo, /** @type {boolean} */ desligado) {
  const quando = new Date(imagem.capturedAt);
  if (Number.isNaN(quando.getTime())) return '';
  const textos = textosDoContexto(idioma);
  const time = quando.toLocaleTimeString(idioma === 'en' ? 'en' : 'pt-BR', {hour: '2-digit', minute: '2-digit'});
  const app = numaLinha(imagem.app).slice(0, 120);
  const janela = app && app !== 'Xournal++' ? comValor(textos.appOutro, app, 'app') : textos.appPadrao;
  const exercicio = desligado ? '' : numaLinha(imagem.exercise);
  return comValor(comValor(textos.capture, janela, 'app'), time, 'time')
    + (exercicio ? comValor(textos.from, exercicio) + (exercicio === ativo ? '' : textos.stale) : '');
}

/**
 * O bloco do turno (`buildStudyContext`). Contexto igual ao do último envio não
 * volta: o histórico já o tem. A captura sempre leva o bloco, mas não entra na
 * chave; se entrasse, o turno seguinte o repetiria à toa.
 * @param {{payload: any, chaveAnterior: string, estudo?: {idioma?: string, course?: string, exercise?: string, draft?: string, desligado?: boolean}}} pedido
 * @returns {{bloco: string, chave: string}}
 * @example contextoDaMensagem({payload: {refs: []}, chaveAnterior: '', estudo: {course: 'Cálculo'}}).bloco
 *   // '[Contexto da Mesa]\n- matéria: Cálculo'
 */
export function contextoDaMensagem({payload, chaveAnterior, estudo = {}}) {
  const idioma = estudo.idioma === 'en' ? 'en' : 'pt-BR';
  const desligado = estudo.desligado === true;
  const [course, exercise, draft] = desligado ? ['', '', ''] : [estudo.course, estudo.exercise, estudo.draft].map(numaLinha);
  const refs = (Array.isArray(payload?.refs) ? payload.refs : []).slice(0, 2)
    .filter((/** @type {any} */ ref) => ref && typeof ref.path === 'string' && ref.path)
    .map((/** @type {any} */ ref) => `${numaLinha(ref.path)} (p. ${Math.max(1, Math.trunc(Number(ref.page)) || 1)})`);
  const imagem = (Array.isArray(payload?.images) ? payload.images : [])
    .find((/** @type {any} */ uma) => uma && typeof uma.capturedAt === 'number');
  const captura = imagem ? linhaDaCaptura(idioma, imagem, exercise, desligado) : '';
  const chave = JSON.stringify([course, exercise, draft, refs]);
  if (!captura && chave === chaveAnterior) return {bloco: '', chave};
  const linhas = linhasDoContexto(idioma, {course, exercise, draft, refs});
  if (captura) linhas.push(...(linhas.length ? [] : [textosDoContexto(idioma).header]), captura);
  return {bloco: linhas.join('\n'), chave};
}
