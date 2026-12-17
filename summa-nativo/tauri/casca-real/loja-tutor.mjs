// @ts-check
/* Loja de sessões do tutor (`tutor-sessoes.json`) no formato do descritor
   nativo da fiel 1.5.3 (`src/agents/conversations.cjs`): `id` é o UUID do
   descritor (`record.id`, nome da pasta em `opencode-workspaces/<id>`) e o
   `ses_` do servidor mora à parte em `nativeSessionId`. Entradas antigas do
   porte (`id` = `ses_`/`ses_local_N`, opcionalmente com `registroId`) são
   convertidas ao serem lidas, de forma idempotente: o UUID de uma entrada
   sem `registroId` é derivado do id antigo, então reler antes de gravar
   devolve o mesmo descritor. */

const NOME_ARQUIVO = 'tutor-sessoes.json';
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

/** @param {unknown} valor @returns {boolean} */
export function ehUuidTutor(valor) {
  return typeof valor === 'string' && UUID_RE.test(valor);
}

/** @param {string} texto @param {number} semente @returns {number} */
function hash32(texto, semente) {
  let hash = (0x811c9dc5 ^ semente) >>> 0;
  for (let i = 0; i < texto.length; i += 1) {
    hash ^= texto.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash >>> 0;
}

/**
 * UUID determinístico (formato v4) para entradas antigas sem `registroId`.
 * @param {string} texto @returns {string}
 */
export function uuidDeterministicoDe(texto) {
  const base = String(texto || '');
  const hex = [0x9e3779b9, 0x85ebca6b, 0xc2b2ae35, 0x27d4eb2f]
    .map((semente) => hash32(base, semente).toString(16).padStart(8, '0')).join('').split('');
  hex[12] = '4';
  hex[16] = '8';
  return `${hex.slice(0, 8).join('')}-${hex.slice(8, 12).join('')}-${hex.slice(12, 16).join('')}-${hex.slice(16, 20).join('')}-${hex.slice(20, 32).join('')}`;
}

/** @param {Record<string, any>} entrada @returns {Record<string, any>} */
function normalizarEntradaTutor(entrada) {
  const nova = ehUuidTutor(entrada.id) && Object.hasOwn(entrada, 'nativeSessionId')
    && !Object.hasOwn(entrada, 'registroId');
  if (nova) return entrada;
  const idAntigo = typeof entrada.id === 'string' && entrada.id
    ? entrada.id
    : String(entrada.path || '').replace(/^tutor\//, '');
  const idNovo = ehUuidTutor(entrada.registroId)
    ? entrada.registroId
    : (ehUuidTutor(entrada.id) ? entrada.id : uuidDeterministicoDe(idAntigo || 'sessao'));
  const {registroId: _registro, ...resto} = entrada;
  const nativeSessionId = Object.hasOwn(entrada, 'nativeSessionId')
    ? entrada.nativeSessionId
    : (idAntigo || null);
  return {...resto, id: idNovo, nativeSessionId};
}

/**
 * Normaliza a loja inteira sem tocar em entradas já no formato novo.
 * `current` é o `id` da sessão corrente e acompanha a troca do id antigo.
 * @param {any} bruto
 * @returns {{loja: any, mudou: boolean}}
 */
export function normalizarLojaTutor(bruto) {
  if (!bruto || typeof bruto !== 'object' || !Array.isArray(bruto.sessions)) {
    return {loja: bruto, mudou: false};
  }
  /** @type {Map<string, string>} */
  const idsTrocados = new Map();
  let mudou = false;
  const sessions = bruto.sessions.map((/** @type {any} */ entrada) => {
    if (!entrada || typeof entrada !== 'object') return entrada;
    const normalizada = normalizarEntradaTutor(entrada);
    if (normalizada === entrada) return entrada;
    mudou = true;
    if (typeof entrada.id === 'string' && entrada.id) idsTrocados.set(entrada.id, normalizada.id);
    return normalizada;
  });
  if (!mudou) return {loja: bruto, mudou: false};
  const current = typeof bruto.current === 'string' && idsTrocados.has(bruto.current)
    ? idsTrocados.get(bruto.current) : bruto.current;
  return {loja: {...bruto, sessions, current}, mudou: true};
}

/**
 * Lê a loja do tutor normalizando em memória. Com `persistir: true` (caminho
 * de escrita: connect/newSession/prompt), grava a migração uma única vez;
 * leituras puras (biblioteca, seleção) não escrevem no disco.
 * @param {(comando: string, args?: Record<string, unknown>) => Promise<any>} invoke
 * @param {{persistir?: boolean}} [opcoes]
 * @returns {Promise<{counter: number, current: string, sessions: any[], selecao: any, resumos: Record<string, any>, [chave: string]: any}>}
 */
export async function lerLojaTutor(invoke, {persistir = false} = {}) {
  /** @type {any} */
  let bruto = null;
  try {
    const texto = await invoke('casca_estudo_ler', {nome: NOME_ARQUIVO});
    if (typeof texto === 'string' && texto) bruto = JSON.parse(texto);
  } catch { bruto = null; }
  const padrao = {counter: 0, current: '', sessions: [], selecao: null, resumos: {}};
  if (!bruto || typeof bruto !== 'object' || !Array.isArray(bruto.sessions)) return padrao;
  const {loja, mudou} = normalizarLojaTutor(bruto);
  const completa = {...padrao, ...loja};
  if (mudou && persistir) {
    try {
      await invoke('casca_estudo_gravar', {nome: NOME_ARQUIVO, texto: JSON.stringify(completa)});
    } catch { /* leitura segue com a loja normalizada em memória */ }
  }
  return completa;
}
