// @ts-check
/* A ferramenta `geogebra` devolve o que o applet tem, como o `service` da
   1.5.3 (`geogebra-host.cjs:269-396`). A página do applet é um fake no formato
   da ponte de `public/ggb.html`; o caminho do tutor até ela é o de verdade. */
import test from 'node:test';
import assert from 'node:assert/strict';
import * as P from './apoio-tutor-ferramentas.mjs';

const {desk} = await P.abrirApp();
test.after(P.encerrar);

/** @type {Array<{name: string, command: string, definition: string, value: string}>} */ let objetos = [];
/** @type {string[]} */ const comandos = [];
const doAluno = {name: 'A', command: '', definition: '', value: 'A = (1, 2)'};
const pagina = /** @type {Record<string, (a: any) => any>} */ ({
  estado: () => ({pronto: true}), base64: () => ({data: 'QUJD'}), restaurar: () => ({ok: true}),
  resumo: () => ({objects: objetos, count: objetos.length}),
  limpar: () => { objetos = []; return {ok: true}; },
  comando: ({comando}) => {
    comandos.push(comando);
    if (comando === 'Quebra()') throw Error('Nome desconhecido');
    if (!comando.includes('=')) return {ok: false};
    const [name, command] = comando.split('=');
    objetos = [...objetos, {name, command, definition: command, value: `${name} = ${command}`}];
    return {ok: true};
  },
});
/** @type {(evento: any) => void} */ let aoReceber = () => {};
const contentWindow = {postMessage: (/** @type {any} */ m) => queueMicrotask(() => {
  let resposta;
  try { resposta = {ok: true, resultado: pagina[m.comando]?.(m.argumentos) ?? null}; }
  catch (erro) { resposta = {ok: false, erro: /** @type {Error} */ (erro).message}; }
  aoReceber({origin: 'mesa-ggb://app', source: contentWindow, data: {origem: 'summa-ggb', tipo: 'summa-ggb-resposta', id: m.id, ...resposta}});
})};
Object.assign(/** @type {any} */ (globalThis).document, {
  createElement: () => ({style: {}, contentWindow, addEventListener: (/** @type {string} */ tipo, /** @type {() => void} */ fn) => { if (tipo === 'load') queueMicrotask(fn); }}),
  body: {appendChild: () => {}}, documentElement: {appendChild: () => {}},
});
globalThis.addEventListener = /** @type {any} */ ((/** @type {string} */ tipo, /** @type {any} */ fn) => { if (tipo === 'message') aoReceber = fn; });

const ggb = (/** @type {any} */ args) => P.chamar(P.ultimaPasta(), 'geogebra', args);

test('o comando aceito volta com os objetos do quadro', async () => {
  const {texto, erro} = await ggb({action: 'run', command: 'f=x^2'});
  assert.equal(erro, false);
  assert.equal(texto, 'Comando aceito pelo GeoGebra.\n\nObjetos atuais:\nf: x^2 = f = x^2');
  assert.equal((await ggb({action: 'state'})).texto, 'Objetos atuais no GeoGebra:\nf: x^2 = f = x^2');
});

test('a recusa volta como recusa, com o motivo quando há um e o quadro como está', async () => {
  const seco = await ggb({action: 'run', command: 'Nada(1)'});
  assert.equal(seco.erro, false);
  assert.equal(seco.texto, 'O GeoGebra recusou o comando: erro desconhecido.\n\nObjetos atuais:\nf: x^2 = f = x^2');
  assert.match((await ggb({action: 'run', command: 'Quebra()'})).texto, /^O GeoGebra recusou o comando: Nome desconhecido\./);
});

test('o comando vai inteiro: ponto e vírgula é coordenada polar', async () => {
  await ggb({action: 'run', command: 'P=(2; 45°)'});
  assert.equal(comandos.at(-1), 'P=(2; 45°)');
});

test('cada resposta começa com o quadro vazio; dentro dela, nada é apagado', async () => {
  objetos = [doAluno];
  await P.perguntar(desk, {text: 'desenhe'});
  const primeiro = await ggb({action: 'run', command: 'g=x'});
  assert.match(primeiro.texto, /^O quadro começou vazio para esta resposta: a construção do aluno ficou guardada/);
  assert.match((await ggb({action: 'run', command: 'h=2x'})).texto, /^Comando aceito/);
  assert.deepEqual(objetos.map((o) => o.name), ['g', 'h']);

  await P.perguntar(desk, {text: 'outro'});
  assert.match((await ggb({action: 'run', command: 'k=3x'})).texto, /a sua construção anterior ficou guardada/);
  assert.deepEqual(objetos.map((o) => o.name), ['k']);
});

test('com "continuar", o que está no quadro fica até o fim da resposta', async () => {
  objetos = [doAluno];
  await P.perguntar(desk, {text: 'continue o meu'});
  await ggb({action: 'run', command: 'r=x', continuar: true});
  await ggb({action: 'run', command: 's=x+1'});
  assert.deepEqual(objetos.map((o) => o.name), ['A', 'r', 's']);
});
