// @ts-check
/* Classificação das falhas do turno OpenCode no shim (#577): espelho do
   núcleo fiel `desk/src/agents/opencode-failure.mts` +
   `opencode-provider-auth.mts`, só com as frases curtas que a janela
   mostra. O texto cru do provedor nunca entra na frase da conversa. */

export const MSG_MODELO_INDISPONIVEL = 'Modelo indisponível.';
export const MSG_MODELO_TROCADO = 'Modelo indisponível; troquei para o padrão. Envie de novo.';
export const MSG_MODELO_ESCOLHA = 'Modelo indisponível; escolha outro.';
export const MSG_PROVEDOR_FALHOU = 'O OpenCode não respondeu neste turno. Envie de novo; se falhar outra vez, escolha outro modelo.';
export const MSG_TURNO_FALHOU = 'O OpenCode falhou neste turno.';
export const MSG_CONTA_SEM_PROVEDOR = 'Reconecte a conta em Configurações → Pastas e programas e envie de novo.';
export const MSG_COMPACTACAO_FALHOU = 'O OpenCode não conseguiu compactar o contexto. Abra uma sessão nova para continuar.';
export const MSG_COMPACTADA = 'A sessão foi resumida para caber no contexto.';

/** @param {unknown} v @returns {v is Record<string, any>} */
const ehObjetoTutorFalha = (v) => !!v && typeof v === 'object' && !Array.isArray(v);

/** @param {unknown} raw @returns {string} */
export function textoDoErro(raw) {
  if (typeof raw === 'string') return raw;
  if (!ehObjetoTutorFalha(raw)) return '';
  if (typeof raw.message === 'string') return raw.message;
  return ehObjetoTutorFalha(raw.data) && typeof raw.data.message === 'string' ? raw.data.message : '';
}

/** @param {unknown} raw @returns {any[]} */
function cadeiaDoErroTutorFalha(raw) {
  /** @type {any[]} */
  const cadeia = [];
  let no = raw;
  for (let nivel = 0; nivel < 3 && (typeof no === 'string' || ehObjetoTutorFalha(no)); nivel++) {
    cadeia.push(no);
    if (!ehObjetoTutorFalha(no)) break;
    no = no.cause;
  }
  return cadeia;
}

/** @param {unknown} raw @returns {string} */
function textoDeBuscaTutorFalha(raw) {
  return cadeiaDoErroTutorFalha(raw).map((no) => {
    if (typeof no === 'string') return no;
    if (!ehObjetoTutorFalha(no)) return '';
    const tipo = typeof no.type === 'string' ? no.type : typeof no.code === 'string' ? no.code : '';
    const corpo = ehObjetoTutorFalha(no.response) ? String(no.response.body || '') : '';
    return `${tipo} ${textoDoErro(no)} ${corpo}`;
  }).filter(Boolean).join('\n');
}

/** @param {unknown} raw @returns {string} */
export function detalheDoErro(raw) {
  return textoDeBuscaTutorFalha(raw).trim().slice(0, 400);
}

const RECUSA_MODELO_TUTOR = /provider[._ -]?no-route|model[._ -]?unavailable|model[._ -]?not[._ -]?found|model is not supported|models?\/[\w.-]+\s+(?:does not exist|is not found)|models?\b[\s:'"`]*[\w][\w.-]*['"`]?\s+(?:does not exist|is not found)|models?\s+(?:does not exist|is not found)/i;

/** @param {unknown} raw @returns {boolean} */
export function ehRecusaDeModelo(raw) {
  if (typeof raw === 'string') return RECUSA_MODELO_TUTOR.test(raw);
  if (!ehObjetoTutorFalha(raw)) return false;
  return raw.modelRefusal === true || RECUSA_MODELO_TUTOR.test(textoDeBuscaTutorFalha(raw));
}

/** @param {unknown} raw @returns {boolean} */
export function ehRecusaDeConta(raw) {
  const nos = cadeiaDoErroTutorFalha(raw).filter(ehObjetoTutorFalha);
  if (nos.some((no) => Number(no.status) === 401 || String(no.reason || '') === 'authentication')) return true;
  const estruturado = nos.map((no) => `${typeof no.type === 'string' ? no.type : ''} ${typeof no.code === 'string' ? no.code : ''}`).join('\n');
  if (/unauthorized|authentication/i.test(estruturado)) return true;
  return /\b401\b|invalid[._ -]?grant|invalid[._ -]?credential|invalid[._ -]?api[._ -]?key|refresh token is invalid|invalid refresh token/i.test(textoDeBuscaTutorFalha(raw));
}

/** @param {unknown} raw @returns {string} */
export function mensagemFalhaProvedor(raw) {
  return detalheDoErro(raw) ? MSG_PROVEDOR_FALHOU : MSG_TURNO_FALHOU;
}

const ROTULO_PROVEDOR_TUTOR = {openai: 'ChatGPT', xai: 'Grok'};

/** @param {string} modelo `provider/id` do turno @returns {string} */
export function mensagemRecusaConta(modelo) {
  const bruto = String(modelo || '').trim();
  const corte = bruto.indexOf('/');
  const provedor = corte > 0 ? bruto.slice(0, corte).trim() : '';
  if (!provedor) return MSG_CONTA_SEM_PROVEDOR;
  const rotulo = ROTULO_PROVEDOR_TUTOR[/** @type {keyof typeof ROTULO_PROVEDOR_TUTOR} */ (provedor)] || provedor;
  return `Reconecte o ${rotulo} em Configurações → Pastas e programas e envie de novo.`;
}
