// @ts-check
/* A janela solta e a principal são duas páginas. Os pedidos da lateral passam
   aqui pelo caminho inteiro: clique, comando, execução na principal, resposta. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {instalarDeskFake, instalarDomRenderer, registrarGanchoNodeModules} from './ajuda-renderer-prova-dom.mjs';

registrarGanchoNodeModules();
const documento = instalarDomRenderer();
/** @type {any[]} */
const salvos = [];
instalarDeskFake({save: async (/** @type {any} */ estado) => { salvos.push(estado); return null; }});
const campo = documento.getElementById('composer-field');
const avisos = documento.getElementById('toast');
/* O apoio esconde o `#toast` de quem não o testa; aqui ele conta. */
const buscar = documento.querySelector.bind(documento);
documento.querySelector = (/** @type {string} */ seletor) => (seletor === '#toast' ? avisos : buscar(seletor));
Object.assign(campo, {
  value: '', focos: 0, focus() { this.focos += 1; },
  setSelectionRange(/** @type {number} */ inicio, /** @type {number} */ fim) { this.selecao = [inicio, fim]; },
});

const {ajudantes} = await import('../casca-real/nucleos-casca.mjs');
const {atenderPedidosDaLateral, criarPedidosDaLateral, tratarCliqueDaLateralSolta} = await import('../casca-real/lateral-solta-shim.mjs');

const espera = (ms = 20) => new Promise((resolver) => setTimeout(resolver, ms));

/** Liga as duas pontas como o Rust faz. @param {Record<string, any> | null} acoes `null`: principal sem ouvinte */
function ligar(acoes, prazoMs = 200) {
  /** @type {Record<string, (carga: any) => void>} */
  const ouvintes = {};
  /** @type {string[]} */
  const registros = [];
  const escutar = (/** @type {string} */ canal, /** @type {any} */ tratar) => { ouvintes[canal] = tratar; };
  const invoke = async (/** @type {string} */ comando, /** @type {any} */ args) => {
    const canal = comando === 'casca_sidechat_pedir' ? 'casca-sidechat-pedido' : 'casca-sidechat-resposta';
    ouvintes[canal]?.(structuredClone(args));
  };
  const registrarChamada = (/** @type {string} */ _canal, /** @type {string} */ texto) => { registros.push(texto); };
  if (acoes) atenderPedidosDaLateral({invoke, escutar, acoes, registrarChamada});
  return {pedir: criarPedidosDaLateral({invoke, escutar, prazoMs}), registros, registrarChamada};
}

/** Clique num botão que casa com os seletores dados. @param {Record<string, any>} casados */
function clique(casados) {
  const evento = {parado: false, target: {closest: (/** @type {string} */ seletor) => casados[seletor] ?? null},
    preventDefault() {}, stopPropagation() { evento.parado = true; }};
  return evento;
}
const cliqueNoTutor = (/** @type {string} */ texto) => clique({'.sidechat-to-main': {closest: () => ({_text: texto})}});

test('mandar ao tutor escreve no campo da principal, com citação, foco e aviso', async () => {
  campo.value = 'já escrito';
  const {pedir, registros, registrarChamada} = ligar({tutor: (/** @type {any} */ {texto}) => ajudantes.mandarAoTutor(texto)});
  const evento = cliqueNoTutor('linha 1\n\nlinha 2');
  tratarCliqueDaLateralSolta(evento, pedir, registrarChamada);
  await espera(900);
  assert.deepEqual(registros, []);
  assert.equal(evento.parado, true, 'o renderer da lateral não escreve no campo escondido dela');
  assert.equal(campo.value, 'já escrito\n\nDo chat lateral:\n> linha 1\n>\n> linha 2\n\n');
  assert.equal(campo.focos, 1);
  assert.deepEqual(campo.selecao, [campo.value.length, campo.value.length]);
  assert.equal(avisos.textContent, 'A resposta está no rascunho do tutor, como citação. Revise e envie.');
  assert.equal(salvos.at(-1)?.draft, campo.value, 'a principal grava o rascunho');
});

test('sem a principal, ou com ela recusando, o pedido falha', async () => {
  await assert.rejects(ligar(null, 30).pedir('tutor', {texto: 'oi'}), /não respondeu/);
  await assert.rejects(ligar({tutor: () => false}).pedir('tutor', {texto: 'oi'}), /recusou/);
  await assert.rejects(ligar({tutor: () => { throw Error('x'); }}).pedir('tutor', {texto: 'oi'}), /recusou/);
  await assert.rejects(ligar({}).pedir('toString', null), /recusou/);
  assert.equal(await ligar({tutor: () => 'feito'}).pedir('tutor', {texto: 'oi'}), 'feito');
});
