// @ts-check
/* Busca única (redesenho, fatia 13): o que as três buscas antigas achavam sai
   num lugar só, e a leitura dos PDFs só começa quando a pessoa pede. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {createPaletteStudies, hitRow} from '../casca-real/src/palette-studies.mjs';

const espera = (ms = 5) => new Promise((ok) => setTimeout(ok, ms));
const cursos = [{id: 'calc', name: 'Cálculo I'}, {id: 'fis', name: 'Física I'}];

/** @param {(pedido: any) => any} responder */
function montar(responder) {
  const pedidos = /** @type {any[]} */ ([]);
  const abertos = /** @type {any[]} */ ([]);
  const r = {pedidos, abertos, pinturas: 0, motivo: ''};
  const estudos = createPaletteStudies({
    search: async (pedido) => { pedidos.push(pedido); return responder(pedido); },
    open: async (achado, opcoes) => { abertos.push([achado.id, opcoes?.annotate === true]); },
    courses: () => cursos, currentCourseId: () => 'calc', blocked: () => r.motivo, waitMs: 0,
  });
  estudos.start(() => { r.pinturas += 1; });
  return {r, estudos, pedidos, abertos};
}

test('digitar procura em sessões, Caderno, notas e materiais, nunca dentro dos PDFs', async () => {
  const {pedidos, estudos} = montar(() => ({hits: []}));
  estudos.query('d');
  await espera();
  assert.deepEqual(pedidos, [], 'uma letra não busca');
  estudos.query('der');
  await espera();
  assert.deepEqual(pedidos, [{query: 'der', scope: {sources: ['conversa', 'lateral', 'livre', 'caderno', 'nota', 'materia']}}]);
});

test('dentro dos PDFs: a matéria aberta primeiro, depois as outras, e volta para tudo', async () => {
  const {pedidos, estudos} = montar(() => ({hits: [{id: 'pd:a:2', source: 'pdf', fileName: 'Lista.pdf', page: 2, snippet: 'derivada'}]}));
  estudos.query('der');
  const [linha, ...resto] = estudos.scopeRows('der');
  assert.deepEqual([linha.id, resto.length], ['inside-calc', 0]);
  linha.run();
  assert.equal(estudos.busy(), true);
  await espera();
  assert.deepEqual(pedidos.at(-1), {query: 'der', scope: {sources: ['pdf'], courses: ['calc']}});
  assert.equal(estudos.rows('der')[0].label, 'Lista');
  assert.deepEqual(estudos.scopeRows('der').map((one) => one.id), ['scope-back', 'inside-fis']);
  estudos.leavePdfs();
  await espera();
  assert.equal(estudos.pdfCourse(), null);
  assert.ok(!pedidos.at(-1).scope.sources.includes('pdf'));
});

test('resposta atrasada não troca a da busca nova', async () => {
  const soltar = /** @type {Record<string, (v: any) => void>} */ ({});
  const {estudos} = montar((pedido) => new Promise((ok) => { soltar[pedido.query] = ok; }));
  estudos.query('de');
  await espera();
  estudos.query('der');
  await espera();
  soltar.der({hits: [{id: 'cv:1', source: 'conversa', title: 'Nova', snippet: 'der'}]});
  await espera();
  soltar.de({hits: [{id: 'cv:2', source: 'conversa', title: 'Velha', snippet: 'de'}]});
  await espera();
  assert.deepEqual(estudos.rows('der').map((one) => one.label), ['Nova']);
  assert.deepEqual(estudos.rows('derz'), [], 'achado que não contém o texto novo some na hora');
});

test('uma linha por página; matéria sem arquivo não aparece; ocupado trava com o motivo', async () => {
  const pagina = {id: 'pd:a:1', source: 'pdf', fileName: 'Lista.pdf', page: 1};
  const {r, estudos, abertos} = montar(() => ({hits: [{...pagina, snippet: 'der 1'}, {...pagina, snippet: 'der 2'}, {id: 'mt:x', source: 'materia', snippet: 'der', openable: false}]}));
  estudos.query('der');
  await espera();
  const linhas = estudos.rows('der');
  assert.deepEqual(linhas.map((one) => one.sub), ['der 1']);
  await linhas[0].run();
  await linhas[0].annotate?.();
  assert.deepEqual(abertos, [['pd:a:1', false], ['pd:a:1', true]]);
  r.motivo = 'Espere a resposta terminar.';
  assert.deepEqual([estudos.rows('der')[0].disabled, estudos.rows('der')[0].reason], [true, 'Espere a resposta terminar.']);
});

test('a falha do disco vira uma frase, não uma lista vazia calada', async () => {
  const {estudos} = montar(() => { throw Error('disco'); });
  estudos.query('der');
  await espera();
  assert.deepEqual(estudos.status(), {text: 'disco', error: true});
});

test('a linha diz de onde veio só o que não se vê: a matéria aberta não se repete', () => {
  const daqui = hitRow({id: '1', source: 'nota', fileName: 'Lista.pdf', page: 3, courseId: 'calc', courseName: 'Cálculo I', snippet: 'x'}, 'calc');
  const dela = hitRow({id: '1', source: 'nota', fileName: 'Lista.pdf', page: 3, courseId: 'fis', courseName: 'Física I', snippet: 'x'}, 'calc');
  assert.equal(daqui.section, 'notes');
  assert.ok(!daqui.when.includes('Cálculo I'));
  assert.ok(dela.when.includes('Física I'));
  assert.equal(hitRow({id: '2', source: 'conversa', title: 'Derivada', snippet: 'derivada'}, 'calc').sub, '');
});
