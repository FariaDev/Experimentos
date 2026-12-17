// @ts-check
/* Cache do GeoGebra por matéria (`runtime/ggb/<id>.b64`) como a fiel
   (`desk/ggb-cache.cjs`): o boot, o save, a troca de matéria e o restauro
   leem/gravam `<casca>/ggb/<id>.b64` pelos comandos Rust confinados;
   `read(id)` vence `saved.ggbBase64` no `applyCourse`
   (`desk/course-state-host.cjs:159`), `remember` deduplica a gravação e
   `clear()` só limpa a memória (`desk/main.cjs:278`). */
import test from 'node:test';
import assert from 'node:assert/strict';
import {CacheGgbRustFake} from '../testes-fakes/fake-ggb-cache.mjs';

const CURSO_A = {id: 'materia-a', name: 'Matéria A', path: '/sintetico/a'};
const CURSO_B = {id: 'materia-b', name: 'Matéria B', path: '/sintetico/b'};

/**
 * Sobe o shim real com invoke fake e cache em memória no formato
 * `<casca>/ggb/<id>.b64`.
 * @param {{sufixo: string, estadoInicial: Record<string, any>,
 *   estadoDoBackup?: Record<string, any>, cursos?: any[],
 *   cacheInicial?: Record<string, string>}} opcoes
 */
async function subirCasca({sufixo, estadoInicial, estadoDoBackup = null, cursos = [CURSO_A, CURSO_B], cacheInicial = {}}) {
  let estadoJson = JSON.stringify(estadoInicial);
  const cache = new Map(Object.entries(cacheInicial));
  const estudio = new Map();
  /** @type {Array<[string, any]>} */
  const comandos = [];
  globalThis.window = globalThis;
  globalThis.location = new URL('http://tauri.localhost/?lang=pt-BR');
  globalThis.__TAURI_INTERNALS__ = {
    invoke: async (/** @type {string} */ comando, /** @type {any} */ args = {}) => {
      comandos.push([comando, args]);
      if (comando === 'casca_config') {
        return {dir: '/sintetico', platform: 'darwin', estadoJson, medir: false, pdf: null, livre: false,
          tutorFake: false, tutorReal: false, tutorBinario: '', capturarDisponivel: false};
      }
      if (comando === 'casca_config_ler') return {existe: true, config: {courses: cursos}, vault_existe: false};
      if (comando === 'casca_copia_config_ler') return {destination: '/sintetico/backup'};
      if (comando === 'casca_copia_preparar') {
        return {planId: args.planId, materials: [], replaced: [], created: [], external: []};
      }
      if (comando === 'casca_confirmar') return true;
      if (comando === 'casca_copia_aplicar') {
        estadoJson = JSON.stringify(estadoDoBackup ?? {});
        return {applied: true};
      }
      if (comando === 'casca_gravar_estado') {
        estadoJson = args.estadoJson;
        return null;
      }
      if (comando === 'casca_ggb_cache_ler') return cache.get(args.id) || '';
      if (comando === 'casca_ggb_cache_gravar') { cache.set(args.id, args.valor); return null; }
      if (comando === 'casca_ggb_cache_apagar') { cache.delete(args.id); return null; }
      if (comando === 'casca_pending_ler') return {items: [], attachments: [], pdfs: [], held: false, live: false};
      if (comando === 'casca_retomada_ler') return null;
      if (comando === 'casca_estudo_ler') return estudio.get(args.nome) ?? null;
      if (comando === 'casca_estudo_gravar') { estudio.set(args.nome, args.texto); return null; }
      if (comando === 'casca_caminho_real') return args.caminho;
      if (comando === 'casca_xopp_canonico') return null;
      if (comando === 'casca_listar_pdfs') return [];
      if (comando === 'casca_stat_simples') return null;
      return undefined;
    },
  };
  await import(`../casca-real/shim-boot.mjs?ggb-cache-fiel-${sufixo}`);
  const desk = globalThis.window.desk;
  return {desk, cache, comandos};
}

test('restauro: construção só no cache em disco recupera o desenho como applyCourse fiel', async () => {
  const desenhoDoCache = 'R0dCQ0FDSEU=';
  const backup = {
    courseId: CURSO_A.id,
    activeCourseId: CURSO_A.id,
    courseStates: {
      [CURSO_A.id]: {
        session: '',
        study: {title: 'Estudo restaurado', xopp: ''},
        ggbBase64: 'U0FMVk8=',
      },
    },
  };
  const {desk, cache} = await subirCasca({
    sufixo: 'restauro',
    estadoInicial: {courseId: CURSO_A.id, activeCourseId: CURSO_A.id, draft: 'antes'},
    estadoDoBackup: backup,
  });
  await desk.init();
  cache.set(CURSO_A.id, desenhoDoCache);
  const previa = await desk.backupRestorePreview('snap-sintetico');
  const restaurado = await desk.backupRestoreApply(previa.planId);
  assert.equal(restaurado.data.state.ggbBase64, desenhoDoCache,
    'ggbCache.read(target) || saved.ggbBase64 || "" recupera o desenho que só está no cache');
});

test('boot, save e troca de matéria leem e gravam o cache por matéria', async () => {
  const {desk, cache} = await subirCasca({
    sufixo: 'troca',
    estadoInicial: {courseId: CURSO_A.id, activeCourseId: CURSO_A.id, draft: 'rascunho'},
    cacheInicial: {[CURSO_A.id]: 'REVTQkhP', [CURSO_B.id]: 'RE9JUw=='},
  });
  const inicial = await desk.init();
  assert.equal(inicial.state.ggbBase64, 'REVTQkhP', 'boot preenche ggbBase64 do cache da matéria A');

  await desk.save({draft: 'novo', ggbBase64: 'Tk9WTw=='});
  assert.equal(cache.get(CURSO_A.id), 'Tk9WTw==', 'save da matéria viva grava o cache como o persist fiel');

  const trocada = await desk.switchCourse(CURSO_B.id);
  assert.equal(trocada.courseId, CURSO_B.id);
  assert.equal(trocada.state.ggbBase64, 'RE9JUw==', 'troca de matéria lê o cache da matéria B');

  const voltada = await desk.switchCourse(CURSO_A.id);
  assert.equal(voltada.state.ggbBase64, 'Tk9WTw==', 'voltar para A lê o desenho gravado no save');
  assert.equal(cache.get(CURSO_B.id), 'RE9JUw==', 'o cache de B não recebe o desenho de A');
});

test('cache ggb: remember deduplica, clear limpa só a memória e apagar segue a fiel', async () => {
  const {criarCacheGgb} = await import('../casca-real/ggb-cache.mjs');
  const arquivos = new Map();
  /** @type {Array<[string, any]>} */
  const chamadas = [];
  const cache = criarCacheGgb({
    invoke: async (/** @type {string} */ comando, /** @type {any} */ args) => {
      chamadas.push([comando, args]);
      if (comando === 'casca_ggb_cache_ler') return arquivos.get(args.id) || '';
      if (comando === 'casca_ggb_cache_gravar') { arquivos.set(args.id, args.valor); return null; }
      if (comando === 'casca_ggb_cache_apagar') { arquivos.delete(args.id); return null; }
      return undefined;
    },
  });
  const gravacoes = () => chamadas.filter(([comando]) => comando === 'casca_ggb_cache_gravar').length;

  await cache.persist('materia-a', 'QUJD');
  assert.equal(arquivos.get('materia-a'), 'QUJD');
  assert.equal(await cache.read('materia-a'), 'QUJD');
  assert.equal(gravacoes(), 1);
  await cache.persist('materia-a', 'QUJD');
  assert.equal(gravacoes(), 1, 'o mesmo valor já gravado na memória não regrava');

  cache.clear();
  assert.equal(await cache.read('materia-a'), 'QUJD', 'clear() não apaga o arquivo em disco');
  await cache.persist('materia-a', 'QUJD');
  assert.equal(gravacoes(), 2, 'clear() esquece o último valor gravado (written.clear())');

  cache.remember('materia-b', 'R0dC');
  await cache.persist('materia-b', 'R0dC');
  assert.equal(arquivos.has('materia-b'), false, 'remember marca como já gravado sem escrever');

  await cache.persist('materia-a', '');
  assert.equal(arquivos.has('materia-a'), false, 'valor vazio apaga o arquivo quando escrito nesta sessão');
  arquivos.set('materia-c', 'T0xE');
  await cache.persist('materia-c', '');
  assert.equal(arquivos.get('materia-c'), 'T0xE', 'valor vazio sem written.has(id) não apaga, como a fiel');
});

test('cache ggb: aceita ids reais da 1.5.3 como "Cálculo I" e "."/".." no nome', async () => {
  const {criarCacheGgb} = await import('../casca-real/ggb-cache.mjs');
  const fake = new CacheGgbRustFake();
  /** @type {string[]} */
  const logs = [];
  const cache = criarCacheGgb({invoke: fake.invoke.bind(fake), log: (linha) => logs.push(linha)});

  for (const id of ['Cálculo I', 'Calculus I', '.', '..', 'a..b']) {
    await cache.persist(id, 'QUJD');
    assert.equal(await cache.read(id), 'QUJD', `${JSON.stringify(id)} grava e lê como a 1.5.3`);
  }
  assert.deepEqual(logs, [], 'ids aceitos pela 1.5.3 não geram log de recusa');
  assert.equal(fake.arquivos.get('Cálculo I.b64'), 'QUJD', 'o arquivo fica em <casca>/ggb/Cálculo I.b64');
  assert.equal(fake.arquivos.get('...b64'), 'QUJD', 'id ".." vira "...b64", sem escapar da pasta');
});

test('cache ggb: id com "/" falha ao gravar e lê vazio como a 1.5.3', async () => {
  const {criarCacheGgb} = await import('../casca-real/ggb-cache.mjs');
  const fake = new CacheGgbRustFake();
  /** @type {string[]} */
  const logs = [];
  const cache = criarCacheGgb({invoke: fake.invoke.bind(fake), log: (linha) => logs.push(linha)});

  await cache.persist('materia/a', 'QUJD');
  assert.equal(await cache.read('materia/a'), '', 'ler id com / devolve vazio como o readFileSync em ENOENT da 1.5.3');
  assert.ok(logs.some((linha) => linha.startsWith('cache do applet não gravado:') && linha.includes('materia/a.b64')),
    'a gravação falha e loga o caminho, como o writeFileSync da 1.5.3');
  assert.equal(fake.arquivos.has('materia/a.b64'), false, 'nada persistido no subcaminho');
});

test('cache ggb: id inseguro é recusado com o recebido e o esperado, sem tocar no disco', async () => {
  const {criarCacheGgb} = await import('../casca-real/ggb-cache.mjs');
  const fake = new CacheGgbRustFake();
  /** @type {string[]} */
  const logs = [];
  const cache = criarCacheGgb({invoke: fake.invoke.bind(fake), log: (linha) => logs.push(linha)});
  for (const id of ['../fora', 'a/../../fora', 'a\u0000b', '']) {
    await cache.persist(id, 'QUJD');
    assert.equal(await cache.read(id), '', `id inseguro ${JSON.stringify(id)} não lê nada`);
  }
  assert.equal(fake.chamadas.length, 0, 'nenhum comando Rust é chamado com id fora do formato');
  assert.ok(logs.some((linha) => linha.includes('"../fora"') && linha.includes('esperado id')
    && linha.includes('sem NUL') && linha.includes('sem ".." que saia de <casca>/ggb')),
  'o log do id recusado nomeia o recebido e o formato esperado');
  assert.ok(logs.some((linha) => linha.includes('"a\\u0000b"')), 'NUL também é recusado com o recebido');
});

test('cache ggb: falha da gravação loga nomeada e não marca o valor como escrito', async () => {
  const {criarCacheGgb} = await import('../casca-real/ggb-cache.mjs');
  const fake = new CacheGgbRustFake();
  /** @type {string[]} */
  const logs = [];
  const cache = criarCacheGgb({invoke: fake.invoke.bind(fake), log: (linha) => logs.push(linha)});
  fake.falhaGravar = 'disco cheio (fake)';
  await cache.persist('materia-a', 'QUJD');
  assert.ok(logs.some((linha) => linha.includes('cache do applet não gravado: disco cheio (fake)')));
  fake.falhaGravar = null;
  await cache.persist('materia-a', 'QUJD');
  assert.equal(fake.arquivos.get('materia-a.b64'), 'QUJD', 'depois da falha o mesmo valor tenta gravar de novo');
  assert.equal(fake.contarGravacoes(), 2);
});
