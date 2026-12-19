// @ts-check
/* Apoio do par da Foto do celular por estado (phone-estados-recaptura).
   Os seis estados do renderer byte-fiel (`stateText` de
   `casca-real/src/phone/phone-photo.mjs`) com o texto do catálogo pt-BR, o
   alcance de captura de cada lado e o validador do escopo `#phone-pop`.

   O estado travado em disco é o do módulo compartilhado (`plano-congelado`,
   com bounds 20/40/1191×763 para repetir o viewport medido do phonepar); o
   gesto real (Anexar → Foto do celular → Parar) sela o fluxo `waiting` →
   `stopped` do host. Nenhum estado aqui é semeado em arquivo: o host do
   celular só existe em memória (1.5.3 `desk/phone-host.cjs:133-146`).

   Estados sem caminho de captura nos dois lados ficam declarados com o
   bloqueio nomeado e NÃO viram tela: received/seen exigem a URL/token do
   host (só no log da sonda `phonepare`, que despeja o `waiting` antes do
   POST/GET, e a `estrutura` não a expõe), expired exige ociosidade real de
   600 s (a `estrutura` despeja no teto de 240 s) e error, na fiel, exige o
   endereço forçado de `DESK_TEST=1`, modo em que a janela nasce oculta. */
import {createHash} from 'node:crypto';

export const TEXTO_PARAR = 'Parar';
export const TEXTO_LIGAR_DE_NOVO = 'Ligar de novo';

/** Texto de `#phone-state` por estado (`t()` do catálogo pt-BR, contagem 1). */
export const TEXTO_ESTADO_PHONE = Object.freeze({
  waiting: 'Esperando o celular…',
  seen: 'Celular conectado. Pode tirar a foto.',
  received: '1 foto recebida',
  stopped: 'Parado. Nenhum celular envia mais nada.',
  expired: 'Desligou depois de 10 minutos sem uso.',
  error: 'Nenhuma rede local encontrada. Conecte o computador ao Wi-Fi ou ao hotspot do celular e clique em Ligar de novo.',
});

const DEFS = Object.freeze([
  {id: 'waiting', nome: 'popover com QR no ar (waiting)', vivo: true,
    fluxo: {state: 'waiting', count: 0, seen: false},
    alcance: {fiel: 'ok', porte: 'ok'}, captura: 'phonepar (existente)'},
  {id: 'seen', nome: 'popover com o celular conectado (seen)', vivo: true,
    fluxo: {state: 'waiting', count: 0, seen: true},
    alcance: {fiel: 'ok', porte: 'bloqueado'},
    bloqueioPorte: 'a URL do host só sai no log da sonda phonepare, que despeja o waiting antes do GET da página; a sonda estrutura não expõe a URL e não há segundo despejo — exige sonda/leitura nova'},
  {id: 'received', nome: 'popover com uma foto recebida (received)', vivo: true,
    fluxo: {state: 'received', count: 1, seen: false},
    alcance: {fiel: 'ok', porte: 'bloqueado'},
    bloqueioPorte: 'receber exige POST na URL/token do host; a URL só existe no log da sonda phonepare (que despeja ainda no waiting) e a estrutura não a expõe, sem despejo posterior — exige sonda nova'},
  {id: 'stopped', nome: 'popover parado (stopped)', vivo: false,
    fluxo: {state: 'stopped', count: 0, seen: false},
    alcance: {fiel: 'ok', porte: 'ok'}, tela: 'phone-stopped'},
  {id: 'expired', nome: 'popover desligado por ociosidade (expired)', vivo: false,
    fluxo: {state: 'expired', count: 0, seen: false},
    alcance: {fiel: 'ok', porte: 'bloqueado'},
    bloqueioPorte: 'a ociosidade real do host é 600 s (10 min) e a sonda estrutura despeja no teto de 240 s (a phonepare despeja antes); exige sonda nova ou relógio no Rust'},
  {id: 'error', nome: 'popover sem rede local (error)', vivo: false,
    fluxo: {state: 'error', count: 0, seen: false},
    alcance: {fiel: 'bloqueado', porte: 'ok'},
    bloqueioFiel: 'o endereço forçado da fiel (LEARNING_DESK_PHONE_HOST) só vale em DESK_TEST=1 e nesse modo a janela nasce oculta (show:!TEST_MODE); fotografar exige app/harness novo'},
]);

function canonizar(valor) {
  if (valor === null || typeof valor !== 'object') {
    if (valor === undefined) return 'null';
    if (typeof valor === 'number' && !Number.isFinite(valor)) return 'null';
    return JSON.stringify(valor);
  }
  if (Array.isArray(valor)) return `[${valor.map((item) => canonizar(item === undefined ? null : item)).join(',')}]`;
  const chaves = Object.keys(valor).filter((chave) => valor[chave] !== undefined).sort();
  return `{${chaves.map((chave) => `${JSON.stringify(chave)}:${canonizar(valor[chave])}`).join(',')}}`;
}

/** Lista congelada dos seis estados (com texto, fluxo, alcance e bloqueio). */
export const ESTADOS_PHONE = Object.freeze(DEFS.map((def) => Object.freeze({
  ...def,
  texto: TEXTO_ESTADO_PHONE[/** @type {keyof typeof TEXTO_ESTADO_PHONE} */ (def.id)],
  fluxo: Object.freeze({...def.fluxo}),
  alcance: Object.freeze({...def.alcance}),
})));

/** Definição do estado; recusa com recebido/esperado fora da lista fechada. @param {string} id */
export function estadoPhone(id) {
  const definicao = ESTADOS_PHONE.find((e) => e.id === id);
  if (!definicao) {
    throw new Error(`estado phone: recebido ${JSON.stringify(id)}; esperado um de ${ESTADOS_PHONE.map((e) => e.id).join(', ')}`);
  }
  return definicao;
}

/** Hash sha256 do contrato de estado (id, fluxo, texto, vivo e alcance). @param {string} id */
export function hashEstadoPhone(id) {
  const definicao = estadoPhone(id);
  return createHash('sha256').update(canonizar({
    id: definicao.id,
    fluxo: definicao.fluxo,
    texto: definicao.texto,
    vivo: definicao.vivo,
    alcance: definicao.alcance,
  }), 'utf8').digest('hex');
}

/**
 * Valida o escopo `#phone-pop` de um despejo para o estado pedido: o texto de
 * `#phone-state`, o QR/endereço/Parar dos estados vivos e o `Ligar de novo`
 * dos desligados. Recusa nomeando recebido e esperado.
 * @param {string} id @param {Array<Record<string, any>>} linhas @param {{lado?: string}} [opcoes]
 */
export function validarPhoneEstado(id, linhas, opcoes = {}) {
  const definicao = estadoPhone(id);
  const lado = opcoes.lado || '?';
  const prefixo = `estado ${id} (${lado})`;
  const lista = Array.isArray(linhas) ? linhas : [];
  if (!lista.length) {
    throw new Error(`${prefixo}: recebido despejo sem linhas no escopo #phone-pop; esperado o popover visível com ${JSON.stringify(definicao.texto)}`);
  }
  /** @param {string} nome @returns {Array<Record<string, any>>} */
  const porId = (nome) => lista.filter((l) => String(l?.attrs?.id || '') === nome);
  /** @param {string} nome @param {string} comoFalta @returns {Record<string, any>} */
  const exigirUm = (nome, comoFalta) => {
    const achados = porId(nome);
    if (achados.length !== 1) {
      throw new Error(`${prefixo}: recebido ${achados.length} elemento(s) #${nome}; esperado exatamente 1 (${comoFalta})`);
    }
    return achados[0];
  };
  /** @param {string} nome */
  const exigirAusente = (nome) => {
    const achados = porId(nome);
    if (achados.length) {
      throw new Error(`${prefixo}: recebido ${achados.length} elemento(s) #${nome}; esperado nenhum (${definicao.vivo ? 'estado vivo não mostra o botão de religar' : 'estado desligado não mostra QR/endereço/Parar'})`);
    }
  };
  exigirUm('phone-pop', `popover do estado ${id}`);
  const estado = exigirUm('phone-state', `texto ${JSON.stringify(definicao.texto)}`);
  const texto = String(estado.texto || '').trim();
  if (texto !== definicao.texto) {
    throw new Error(`${prefixo}: recebido #phone-state ${JSON.stringify(texto)}; esperado ${JSON.stringify(definicao.texto)}`);
  }
  if (definicao.vivo) {
    exigirUm('phone-qr', 'QR no ar');
    exigirUm('phone-address-row', 'linha do endereço digitável');
    const endereco = exigirUm('phone-address', 'URL do host para o celular');
    const url = String(endereco.texto || '').trim();
    if (!/^http:\/\//.test(url)) {
      throw new Error(`${prefixo}: recebido #phone-address ${JSON.stringify(url)}; esperado http://<endereço>:<porta>/<token>`);
    }
    const parar = exigirUm('phone-stop', 'botão Parar');
    if (String(parar.texto || '').trim() !== TEXTO_PARAR) {
      throw new Error(`${prefixo}: recebido botão Parar ${JSON.stringify(parar.texto || '')}; esperado ${JSON.stringify(TEXTO_PARAR)}`);
    }
    exigirAusente('phone-restart');
  } else {
    exigirAusente('phone-qr');
    exigirAusente('phone-address-row');
    exigirAusente('phone-address');
    exigirAusente('phone-stop');
    exigirAusente('phone-hint');
    const religar = exigirUm('phone-restart', 'botão Ligar de novo no estado desligado');
    if (String(religar.texto || '').trim() !== TEXTO_LIGAR_DE_NOVO) {
      throw new Error(`${prefixo}: recebido botão religar ${JSON.stringify(religar.texto || '')}; esperado ${JSON.stringify(TEXTO_LIGAR_DE_NOVO)}`);
    }
  }
}
