// @ts-check
/* Foto do celular por estado (phone-estados-recaptura): os estados extras do
   renderer byte-fiel (`stateText` de cada estado, catálogo pt-BR), o validador
   do escopo #phone-pop e o hash do contrato de cada estado. Não abre o app:
   monta despejos sintéticos no formato do `despejarEstrutura`. */
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {fileURLToPath} from 'node:url';

import {
  ESTADOS_PHONE, TEXTO_ESTADO_PHONE, TEXTO_LIGAR_DE_NOVO, TEXTO_PARAR,
  estadoPhone, hashEstadoPhone, validarPhoneEstado,
} from '../scripts/par-telas/phone-apoio.mjs';
import {TELAS} from '../scripts/par-telas/index.mjs';

const RAIZ_TAURI = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const ptBR = JSON.parse(readFileSync(path.join(RAIZ_TAURI, 'src/locales/pt-BR.json'), 'utf8'));
const FONTE_RENDERER = readFileSync(path.join(RAIZ_TAURI, 'casca-real/src/phone/phone-photo.mjs'), 'utf8');
const CASCA_HTML = readFileSync(path.join(RAIZ_TAURI, 'casca.html'), 'utf8');

/** Linha no formato expandido do despejo (só o que o validador lê). */
function linha(caminho, tag, texto, attrs = {}) {
  return {caminho, tag, texto, attrs, rect: [0, 0, 10, 10], estilo: {}};
}

/** Despejo sintético do escopo #phone-pop para o estado pedido. */
function linhasDoEstado(id) {
  const definicao = estadoPhone(id);
  const pop = 'body>main:nth-of-type(1)>aside:nth-of-type(1)>section:nth-of-type(1)>div:nth-of-type(7)>div:nth-of-type(9)';
  const linhas = [
    linha(pop, 'div', '', {id: 'phone-pop', role: 'dialog'}),
    linha(`${pop}>p:nth-of-type(1)`, 'p', 'Aponte a câmera do celular para o código.'),
    linha(`${pop}>p:nth-of-type(3)`, 'p', definicao.texto, {id: 'phone-state', role: 'status'}),
  ];
  if (definicao.vivo) {
    linhas.push(
      linha(`${pop}>div:nth-of-type(1)`, 'div', '', {id: 'phone-qr'}),
      linha(`${pop}>p:nth-of-type(2)`, 'p', 'Ou digite no navegador do celular:', {id: 'phone-address-row'}),
      linha(`${pop}>p:nth-of-type(2)>code:nth-of-type(1)`, 'code', 'http://192.168.0.10:53211/TOKENsintetico', {id: 'phone-address'}),
      linha(`${pop}>div:nth-of-type(2)>button:nth-of-type(1)`, 'button', TEXTO_PARAR, {id: 'phone-stop'}),
    );
  } else {
    linhas.push(linha(`${pop}>div:nth-of-type(2)>button:nth-of-type(2)`, 'button', TEXTO_LIGAR_DE_NOVO, {id: 'phone-restart'}));
  }
  return linhas;
}

function textoDoEstado(linhas) {
  return String(linhas.find((l) => l.attrs?.id === 'phone-state')?.texto ?? '');
}

test('estados: os seis do renderer têm texto igual ao catálogo pt-BR e ao stateText', () => {
  assert.deepEqual(ESTADOS_PHONE.map((e) => e.id), ['waiting', 'seen', 'received', 'stopped', 'expired', 'error']);
  assert.deepEqual(TEXTO_ESTADO_PHONE, {
    waiting: ptBR['phone.state.waiting'],
    seen: ptBR['phone.state.seen'],
    received: ptBR['phone.state.received.one'].replace('{count}', '1'),
    stopped: ptBR['phone.state.stopped'],
    expired: ptBR['phone.state.expired'],
    error: ptBR['phone.state.error'],
  });
  assert.equal(TEXTO_PARAR, ptBR['phone.stop']);
  assert.equal(TEXTO_LIGAR_DE_NOVO, ptBR['phone.restart']);
  for (const chave of ['phone.state.received', 'phone.state.waiting', 'phone.state.seen',
    'phone.state.expired', 'phone.state.error', 'phone.state.stopped']) {
    assert.ok(FONTE_RENDERER.includes(chave), `renderer byte-fiel sem a chave ${chave} usada pelo validador`);
  }
  for (const chave of ['phone.stop', 'phone.restart']) {
    assert.ok(CASCA_HTML.includes(`data-i18n="${chave}"`), `casca.html sem ${chave} usada pelo validador`);
  }
  for (const definicao of ESTADOS_PHONE) {
    assert.equal(typeof definicao.nome, 'string');
    assert.ok(definicao.nome.length > 0, `${definicao.id}: nome vazio`);
    assert.equal(definicao.vivo, ['waiting', 'seen', 'received'].includes(definicao.id), `${definicao.id}: vivo`);
    assert.equal(typeof definicao.fluxo?.state, 'string', `${definicao.id}: fluxo.state`);
    assert.equal(typeof definicao.fluxo?.count, 'number', `${definicao.id}: fluxo.count`);
    assert.equal(typeof definicao.fluxo?.seen, 'boolean', `${definicao.id}: fluxo.seen`);
    assert.ok(['ok', 'bloqueado'].includes(definicao.alcance?.fiel), `${definicao.id}: alcance.fiel`);
    assert.ok(['ok', 'bloqueado'].includes(definicao.alcance?.porte), `${definicao.id}: alcance.porte`);
    if (definicao.alcance.fiel === 'bloqueado') assert.ok(String(definicao.bloqueioFiel || '').length > 0, `${definicao.id}: bloqueioFiel vazio`);
    if (definicao.alcance.porte === 'bloqueado') assert.ok(String(definicao.bloqueioPorte || '').length > 0, `${definicao.id}: bloqueioPorte vazio`);
  }
});

test('alcance: só waiting e stopped têm par nos dois lados; os bloqueios nomeiam o que falta', () => {
  const ambos = ESTADOS_PHONE.filter((e) => e.alcance.fiel === 'ok' && e.alcance.porte === 'ok').map((e) => e.id);
  assert.deepEqual(ambos.sort(), ['stopped', 'waiting']);
  assert.match(estadoPhone('received').bloqueioPorte, /URL|token|POST/i);
  assert.match(estadoPhone('received').bloqueioPorte, /sonda|despejo/i);
  assert.match(estadoPhone('seen').bloqueioPorte, /URL|GET/i);
  assert.match(estadoPhone('expired').bloqueioPorte, /600|240|10 min|ociosidade/i);
  assert.match(estadoPhone('error').bloqueioFiel, /TEST_MODE|oculta|janela/i);
  assert.equal(estadoPhone('stopped').tela, 'phone-stopped');
  for (const id of ['seen', 'received', 'expired', 'error']) assert.equal(estadoPhone(id).tela, undefined, `${id} não pode ter tela sem par`);
  assert.throws(() => estadoPhone('off'), (erro) => {
    assert.match(erro.message, /recebido/);
    assert.match(erro.message, /esperado/);
    return true;
  });
});

test('validador: aceita os seis estados e recusa texto/elementos trocados nomeando recebido e esperado', () => {
  for (const definicao of ESTADOS_PHONE) {
    const linhas = linhasDoEstado(definicao.id);
    assert.doesNotThrow(() => validarPhoneEstado(definicao.id, linhas, {lado: 'fiel'}), `${definicao.id}: despejo válido recusado`);
    const trocadas = linhas.map((l) => (l.attrs?.id === 'phone-state' ? {...l, texto: 'texto de outro estado'} : l));
    assert.throws(() => validarPhoneEstado(definicao.id, trocadas, {lado: 'porte'}), (erro) => {
      assert.match(erro.message, /recebido/);
      assert.match(erro.message, /esperado/);
      assert.ok(erro.message.includes(definicao.texto), `${definicao.id}: erro sem o texto esperado`);
      return true;
    }, `${definicao.id}: texto trocado aceito`);
    const semEstado = linhas.filter((l) => l.attrs?.id !== 'phone-state');
    assert.throws(() => validarPhoneEstado(definicao.id, semEstado, {lado: 'fiel'}), /#phone-state/);
    assert.throws(() => validarPhoneEstado(definicao.id, [], {lado: 'fiel'}), (erro) => {
      assert.match(erro.message, /recebido/);
      assert.match(erro.message, /esperado/);
      return true;
    }, `${definicao.id}: despejo vazio aceito`);
  }
  const vivo = linhasDoEstado('waiting');
  assert.throws(() => validarPhoneEstado('waiting', vivo.filter((l) => l.attrs?.id !== 'phone-qr'), {lado: 'fiel'}), /#phone-qr/);
  assert.throws(() => validarPhoneEstado('waiting', vivo.filter((l) => l.attrs?.id !== 'phone-address-row'), {lado: 'fiel'}), /#phone-address-row/);
  assert.throws(() => validarPhoneEstado('waiting', vivo.filter((l) => l.attrs?.id !== 'phone-stop'), {lado: 'fiel'}), /#phone-stop/);
  assert.throws(() => validarPhoneEstado('waiting', [...vivo, linha('x', 'button', TEXTO_LIGAR_DE_NOVO, {id: 'phone-restart'})], {lado: 'fiel'}), /#phone-restart/);
  const parado = linhasDoEstado('stopped');
  assert.throws(() => validarPhoneEstado('stopped', [...parado, linha('x', 'div', '', {id: 'phone-qr'})], {lado: 'fiel'}), /#phone-qr/);
  assert.throws(() => validarPhoneEstado('stopped', [...parado, linha('x', 'button', TEXTO_PARAR, {id: 'phone-stop'})], {lado: 'fiel'}), /#phone-stop/);
  assert.throws(() => validarPhoneEstado('stopped', parado.filter((l) => l.attrs?.id !== 'phone-restart'), {lado: 'fiel'}), /#phone-restart/);
  const semPop = parado.filter((l) => l.attrs?.id !== 'phone-pop');
  assert.throws(() => validarPhoneEstado('stopped', semPop, {lado: 'fiel'}), /#phone-pop/);
});

test('hash: sha256 estável por estado e distinto entre os seis estados', () => {
  const hashes = ESTADOS_PHONE.map((e) => hashEstadoPhone(e.id));
  for (const hash of hashes) assert.match(hash, /^[0-9a-f]{64}$/);
  assert.equal(new Set(hashes).size, ESTADOS_PHONE.length, `hashes repetidos: ${hashes.join(', ')}`);
  assert.equal(hashEstadoPhone('stopped'), hashEstadoPhone('stopped'));
  assert.equal(hashEstadoPhone('received'), hashEstadoPhone('received'));
  assert.throws(() => hashEstadoPhone('starting'), (erro) => {
    assert.match(erro.message, /recebido/);
    assert.match(erro.message, /esperado/);
    return true;
  });
});

test('tela phone-stopped: estado travado caderno-vazio com o viewport medido e validador do par', () => {
  const tela = TELAS['phone-stopped'];
  assert.ok(tela, 'phone-stopped ausente do registro de telas');
  assert.equal(tela.estado, 'caderno-vazio');
  assert.deepEqual(tela.opcoesEstado?.bounds, {x: 20, y: 40, width: 1191, height: 763});
  assert.equal(tela.escopo?.descricao, '#phone-pop');
  assert.equal(typeof tela.fiel, 'function');
  assert.ok(Array.isArray(tela.porte?.ops) && tela.porte.ops.length > 0);
  for (let i = 0; i < tela.porte.ops.length; i++) {
    if (tela.porte.ops[i] !== 'wait') continue;
    const ms = Number(tela.porte.ops[i + 1]);
    assert.ok(Number.isFinite(ms) && ms > 0 && ms <= 2000, `phone-stopped: pausa ${tela.porte.ops[i + 1]} ms; esperado até 2000 ms`);
  }
  assert.doesNotThrow(() => tela.validar(linhasDoEstado('stopped'), {lado: 'porte'}));
  assert.throws(() => tela.validar(linhasDoEstado('waiting'), {lado: 'porte'}), /recebido/);
  const comB7 = [...linhasDoEstado('stopped'), linha('body>header', 'span', 'Plano · agora: Fazer o exercício 1.2 (f(3))', {})];
  assert.throws(() => tela.validar(linhasDoEstado('stopped'), {lado: 'fiel', todas: comB7}), (erro) => {
    assert.match(erro.message, /recebido/);
    assert.match(erro.message, /esperado/);
    assert.match(erro.message, /agora|B\.7/);
    return true;
  }, 'phone-stopped: recusa Plano · agora no despejo completo');
});
