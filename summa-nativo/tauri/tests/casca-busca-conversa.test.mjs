// @ts-check
/* Busca de estudos — conversas principais (search-sources.cjs claudeCandidates,
 * :214-245, e rótulos chat-library.json, :286-350) com a fiação real do shim. */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {montarFixtureBusca, subirCascaBusca} from './ajuda-busca-corpus-fiel.mjs';

test('conversa: descritores de todas as matérias com rótulos, sem duplicar lateral e com filtro de fonte', async (t) => {
  const fx = montarFixtureBusca();
  t.after(() => fx.limpar());
  const casca = await subirCascaBusca(fx, 'conversa');
  await casca.desk.init();

  const porTexto = await casca.desk.studySearch({query: 'integrais', scope: {sources: ['conversa']}, limit: 20});
  assert.ok(porTexto.hits.length >= 1, 'acha a conversa principal pelo texto');
  const calc = porTexto.hits.find((/** @type {any} */ h) => h.source === 'conversa');
  assert.ok(calc, 'fonte conversa');
  assert.equal(calc.title, 'Integração por partes');
  assert.equal(calc.topic, 'Cálculo integral');
  assert.equal(calc.favorite, true);
  assert.match(calc.chatId, /^chat-[a-f0-9]{32}$/);
  assert.equal(calc.courseId, 'calculo');
  assert.equal(calc.kind, 'claude');
  assert.ok(calc.id.startsWith('cv:'));
  assert.equal(porTexto.hits.every((/** @type {any} */ h) => h.source === 'conversa'), true, 'filtro de fonte devolve só conversa');

  const outraMateria = await casca.desk.studySearch({query: 'Newton', scope: {sources: ['conversa']}, limit: 20});
  const fisica = outraMateria.hits.find((/** @type {any} */ h) => h.source === 'conversa' && h.courseId === 'fisica');
  assert.ok(fisica, 'acha conversa de outra matéria');
  assert.equal(fisica.title, 'Leis de Newton');
  assert.equal(fisica.topic, 'Dinâmica');
  assert.equal(fisica.fileName, 'claude-22222222-2222-4222-8222-222222222222.json');
  assert.deepEqual(outraMateria.courses, [
    {id: 'mesa-free', name: 'Livre'},
    {id: 'calculo', name: 'Cálculo I'},
    {id: 'fisica', name: 'Física I'},
  ]);
  const catalogo = await casca.desk.studySearchCatalog();
  assert.deepEqual(catalogo.courses.find((/** @type {any} */ c) => c.id === 'fisica'), {id: 'fisica', name: 'Física I'});

  const lateral = await casca.desk.studySearch({query: 'telescópios orbitais', limit: 20});
  assert.equal(lateral.hits.some((/** @type {any} */ h) => h.source === 'conversa'), false, 'descritor nativo do lateral não entra como conversa');
  assert.ok(lateral.hits.length >= 1);
  assert.ok(lateral.hits.every((/** @type {any} */ h) => h.source === 'lateral'), 'lateral aparece só como lateral');
  const soConversa = await casca.desk.studySearch({query: 'telescópios orbitais', scope: {sources: ['conversa']}, limit: 20});
  assert.deepEqual(soConversa.hits, [], 'filtro de fonte esconde o lateral');
  const semFontes = await casca.desk.studySearch({query: 'Newton', scope: {sources: []}, limit: 20});
  assert.deepEqual(semFontes.hits, [], 'lista explícita vazia de fontes não busca nada');

  fs.writeFileSync(path.join(fx.runtime, 'chat-library.json'), '{quebrado');
  const semRotulo = await casca.desk.studySearch({query: 'rampa', scope: {sources: ['conversa']}, limit: 20});
  assert.ok(semRotulo.hits.some((/** @type {any} */ h) => h.source === 'conversa' && h.courseId === 'fisica'), 'chat-library ilegível não derruba a busca');
});

test('conversa: abrir resultado de outra matéria troca de matéria pelo caminho existente', async (t) => {
  const fx = montarFixtureBusca();
  t.after(() => fx.limpar());
  const casca = await subirCascaBusca(fx, 'conversa-abrir', {tutorFake: true});
  await casca.desk.init();
  const busca = await casca.desk.studySearch({query: 'Newton', scope: {sources: ['conversa']}, limit: 20});
  const hit = busca.hits.find((/** @type {any} */ h) => h.source === 'conversa' && h.courseId === 'fisica');
  assert.ok(hit);
  const resolvido = await casca.desk.studySearchResolve({id: hit.id});
  assert.equal(resolvido.ok, true);
  assert.equal(resolvido.kind, 'conversation');
  assert.equal(resolvido.courseId, 'fisica');
  assert.equal(resolvido.sessionPath, path.join(fx.runtime, 'conversations', 'claude-22222222-2222-4222-8222-222222222222.json'));
  assert.equal(resolvido.chatId, hit.chatId);
  const aberto = await casca.desk.studySearchOpen({id: hit.id});
  assert.equal(aberto.destination.kind, 'conversation');
  assert.equal(aberto.destination.courseId, 'fisica');
  assert.equal(aberto.data.courseId, 'fisica');
  assert.equal(casca.estadoAtual().courseId, 'fisica');
});
