// @ts-check
/* O que o catálogo e as instruções mandam o tutor fazer tem de ser o que a
   janela aceita: cada teste compara a promessa com a chamada de verdade. */
import test from 'node:test';
import assert from 'node:assert/strict';
import * as P from './apoio-tutor-ferramentas.mjs';
import {publishedText} from '../src-tauri/src/mesa-guias.mjs';

const {desk} = await P.abrirApp();
test.after(P.encerrar);
const pasta = P.ultimaPasta();
const QUADRO = {title: 'Seno', objective: 'Ver o período', alternativeMarkdown: 'Gráfico de sin(x).', html: '<p>seno</p>', kind: 'visualizacao'};
const TEXTOS = /** @type {const} */ (['title', 'objective', 'alternativeMarkdown']);

test('os textos que a Mesa recusa vazios são obrigatórios em criar e em prever', async () => {
  for (const falta of TEXTOS) {
    const {[falta]: _, ...sem} = QUADRO;
    const r = await P.chamar(pasta, 'criar_atividade', sem);
    assert.equal(r.erro, true, `${falta}: ${r.texto}`);
  }
  const lista = await P.catalogo(pasta);
  for (const nome of ['criar_atividade', 'previsualizar_atividade']) {
    const {inputSchema, description} = lista.find((t) => t.name === nome);
    assert.deepEqual(TEXTOS.filter((campo) => !inputSchema.required?.includes(campo)), [], nome);
    for (const campo of TEXTOS) assert.equal(inputSchema.properties[campo].minLength, 1, `${nome}.${campo}`);
    assert.doesNotMatch(description, /alternativeMarkdown are optional/);
  }
});

test('para corrigir um quadro vale o activityId com o conteúdo novo, e o texto não oferece outro caminho', async () => {
  const criado = await P.chamar(pasta, 'criar_atividade', QUADRO);
  assert.equal(criado.erro, false, criado.texto);
  const id = criado.texto.match(/\((\S+) v1\)/)?.[1];
  const corrigido = await P.chamar(pasta, 'criar_atividade', {...QUADRO, html: '<p>seno 2</p>', activityId: id});
  assert.match(corrigido.texto, new RegExp(`${id} v2`), corrigido.texto);

  const recusado = await P.chamar(pasta, 'criar_atividade', {...QUADRO, previaId: 'prv-0000abcd'});
  assert.match(recusado.texto, /Mande previaId sozinho ou html\/css\/js completos, não os dois/);
  const dica = publishedText({title: 'Seno', id: 'act-1', version: 2, previaId: 'prv-0000abcd'}, 'visualizacao');
  assert.match(dica, /repita a chamada com activityId "act-1" e o conteúdo corrigido/);
  assert.doesNotMatch(dica, /previaId "prv-0000abcd" ou activityId/);
  const previa = (await P.catalogo(pasta)).find((t) => t.name === 'previsualizar_atividade').description;
  assert.doesNotMatch(previa, /with its previaId \(or activityId\)/);
});

test('o exemplo de círculo do GeoGebra é um comando que existe', async () => {
  const {description} = (await P.catalogo(pasta)).find((t) => t.name === 'geogebra');
  assert.match(description, /\bCircle\(\(0,0\),2\)/);
  assert.doesNotMatch(description, /Circumference/);
});

test('as instruções do livro só citam ferramentas que ele tem', async () => {
  const todas = await P.ferramentas(pasta);
  await desk.livrosTutorAbrir(P.LIVRO);
  await desk.livrosTutorEnviar(P.LIVRO, {text: 'oi', ponto: null});
  const doLivro = await P.ferramentas(P.ultimaPasta());
  const entradas = P.serve.requests.filter((/** @type {any} */ r) => r.method === 'PUT' && r.url.includes('/instructions/entries/'));
  const texto = String(/** @type {any} */ (entradas.at(-1))?.body?.value);
  const citadas = [...todas, ...doLivro].filter((nome) => new RegExp(`\\b(?:mesa_)?${nome}\\b`).test(texto));
  assert.ok(citadas.includes('ler_livro'), texto.slice(0, 1500));
  assert.deepEqual(citadas.filter((nome) => !doLivro.includes(nome)), []);
  assert.doesNotMatch(texto, /buscar material|sugerir uma nota|chat lateral/);
});
