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


test('conversa: estado salvo duplica título/tópico com kind pi, ocupa vaga no limite e resolve engine pi', async (t) => {
  const fx = montarFixtureBusca();
  t.after(() => fx.limpar());
  const casca = await subirCascaBusca(fx, 'conversa-pi-estado');
  await casca.desk.init();
  const antesDaBusca = casca.comandos.length;

  const busca = await casca.desk.studySearch({query: 'Integração por partes', scope: {sources: ['conversa']}, limit: 20});
  assert.equal(busca.hits.length, 2, 'a conversa do estado e o descritor aparecem os dois (título/tópico em dobro)');
  assert.deepEqual(busca.hits.map((/** @type {any} */ h) => h.kind), ['pi', 'claude']);
  assert.equal(busca.hits[0].id, busca.hits[1].id, 'os dois candidatos são o mesmo arquivo');
  assert.equal(busca.hits[0].source, 'conversa');
  assert.equal(busca.hits[0].title, 'Integração por partes');
  assert.equal(busca.hits[0].topic, 'Cálculo integral');
  assert.equal(busca.hits[0].favorite, true);
  assert.match(busca.hits[0].chatId, /^chat-[a-f0-9]{32}$/);
  assert.equal(busca.truncated, false);

  const limite = await casca.desk.studySearch({query: 'Integração por partes', scope: {sources: ['conversa']}, limit: 1});
  assert.equal(limite.hits.length, 1);
  assert.equal(limite.hits[0].kind, 'pi', 'a duplicata ocupa a vaga do limite (pi antes de claude)');
  assert.equal(limite.truncated, true, 'duplicata no limite trunca');
  assert.deepEqual(limite.index, {reused: 11, added: 4, removed: 0, total: 13, incomplete: false}, 'índice: troca de cache por kind reextrai pi/claude');

  const resolvido = await casca.desk.studySearchResolve({id: busca.hits[0].id});
  assert.equal(resolvido.ok, true);
  assert.equal(resolvido.kind, 'conversation');
  assert.equal(resolvido.engine, 'pi');
  assert.equal(resolvido.scope, 'runtime');
  assert.equal(resolvido.courseId, 'calculo');
  assert.equal(resolvido.title, 'Conversa sobre integrais');
  assert.equal(resolvido.sessionPath, fx.sessaoA);
  assert.equal(resolvido.chatId, busca.hits[0].chatId);
  const durante = casca.comandos.slice(antesDaBusca);
  assert.equal(durante.some((/** @type {string} */ c) => /gravar|quarentenar/.test(c)), false, 'busca e resolve não gravam nada');
});

test('conversa: pi JSONL sintético como conversa nativa da Livre resolve engine pi com scope free', async (t) => {
  const fx = montarFixtureBusca();
  t.after(() => fx.limpar());
  const piFile = path.join(fx.runtime, 'conversations', 'pi-1700000099999.jsonl');
  fs.writeFileSync(piFile, [
    JSON.stringify({type: 'session', id: 's1'}),
    JSON.stringify({type: 'message', message: {role: 'user', content: [{type: 'text', text: 'Pergunta sobre orbitais sintéticos'}], timestamp: 1700000010000}}),
    JSON.stringify({type: 'message', message: {role: 'assistant', content: [{type: 'text', text: 'Resposta sobre orbitais sintéticos'}], timestamp: 1700000011000}}),
  ].join('\n') + '\n');
  const wsFile = path.join(fx.runtime, 'free', 'sess-livre', 'workspace.json');
  const ws = JSON.parse(fs.readFileSync(wsFile, 'utf8'));
  ws.nativePath = piFile;
  fs.writeFileSync(wsFile, JSON.stringify(ws));
  fx.estadoInicial.free.workspaces['sess-livre'].nativePath = piFile;

  const casca = await subirCascaBusca(fx, 'conversa-pi-jsonl');
  await casca.desk.init();

  const jsonl = await casca.desk.studySearch({query: 'orbitais sintéticos', scope: {sources: ['conversa']}, limit: 20});
  const fala = jsonl.hits.find((/** @type {any} */ h) => h.id.endsWith(':0'));
  assert.ok(fala, 'extrai as falas do pi-*.jsonl sintético');
  assert.equal(fala.kind, 'pi');
  assert.equal(fala.role, 'user');
  assert.equal(fala.title, 'Sessão Livre de Cálculo');
  assert.equal(fala.fileName, 'pi-1700000099999.jsonl');
  assert.equal(fala.courseId, 'mesa-free');
  assert.equal(fala.when, 1700000010000);
  assert.equal(fala.snippet, 'Pergunta sobre orbitais sintéticos');
  const respJsonl = await casca.desk.studySearchResolve({id: fala.id});
  assert.equal(respJsonl.ok, true);
  assert.equal(respJsonl.engine, 'pi');
  assert.equal(respJsonl.scope, 'free');
  assert.equal(respJsonl.courseId, 'mesa-free');
  assert.equal(respJsonl.sessionPath, piFile);
  assert.equal(respJsonl.title, 'Sessão Livre de Cálculo');
});
