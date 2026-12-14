// @ts-check
import assert from 'node:assert/strict';
import test from 'node:test';

const pasta = String.raw`C:\Sintetico\Calculo`;
const aula = {name: 'Aula.pdf', path: pasta + String.raw`\Aula.pdf`, folder: ''};
const anexo = {name: 'Tabela.pdf', path: pasta + String.raw`\Apoio\Tabela.pdf`, folder: 'Apoio'};
const retomada = {stopped: 'Aula sintética', next: 'Revisar a lista', pages: [{path: aula.path, page: 1}]};
const comandos = [];
let modo = 'curso';
const materias = [
  {id: 'outra-materia', name: 'Outra matéria', path: String.raw`C:\Sintetico\Outra`},
  {id: 'calc-win', name: 'Cálculo sintético', path: pasta},
];

globalThis.window = globalThis;
globalThis.location = {search: '', href: 'tauri://localhost/casca.html'};
globalThis.__TAURI_INTERNALS__ = {
  invoke: async (/** @type {string} */ comando, /** @type {any} */ args) => {
    comandos.push([comando, args]);
    switch (comando) {
      case 'casca_config':
        return {dir: '/iso', pdf: modo === 'curso' ? null : aula.path, estadoJson: JSON.stringify(
          modo === 'legado' ? {} : modo === 'livre' ? {
            activeCourseId: 'id-obsoleto', draft: 'Rascunho sintético',
            pdfs: [{path: aula.path, page: 12}],
          } : {activeCourseId: 'calc-win', ...(modo === 'chat' && {courseId: 'calc-win'})},
        )};
      case 'casca_config_ler':
        if (modo === 'legado') return;
        return {existe: true, vault_existe: true, config: {
          courses: modo === 'livre' ? [...materias].reverse() : materias,
        }};
      case 'casca_listar_pdfs':
        return modo === 'curso' && args.dir === pasta ? [aula, anexo] : [];
      case 'casca_curso_pdfs_listar':
        return args.pasta === pasta ? [aula, anexo] : [];
      case 'casca_retomada_ler':
        return args.cursoId === 'curso-b1' ? retomada : null;
      case 'casca_estudo_ler':
        if (modo === 'chat' && args.nome === 'tutor-sessoes.json') {
          return JSON.stringify({sessions: [{path: 'tutor/ses_sintetica', preview: 'Conversa sintética'}]});
        }
        return null;
      case 'ler_pdf':
        assert.ok([aula.path, anexo.path].includes(args.caminho));
        return 'JVBERg==';
    }
  },
};

await import('../casca-real/shim-boot.mjs');
const desk = globalThis.window.desk;

test('boot concede os PDFs da matéria ativa antes de salvar ou selecionar um arquivo', async () => {
  const dados = await desk.init();
  assert.equal(dados.courseId, 'calc-win');
  assert.equal(dados.state.pdfs[0].path, aula.path);
  assert.deepEqual(dados.library, [aula, anexo]);
  assert.deepEqual(dados.preferred, [aula.path, anexo.path]);
  const pdf = new TextEncoder().encode('%PDF');
  assert.deepEqual(await desk.readPDF(dados.state.pdfs[0].path), pdf);
  assert.deepEqual(await desk.readPDF(anexo.path), pdf);
  await assert.rejects(desk.readPDF(pasta + String.raw`\NaoListado.pdf`), /biblioteca|library/);
});

test('atualizar a biblioteca usa o ID e a pasta da matéria ativa', async () => {
  comandos.length = 0;
  assert.deepEqual(await desk.courseLibrary(), {
    courseId: 'calc-win', library: [aula, anexo], preferred: [aula.path, anexo.path],
  });
  assert.deepEqual(
    comandos.filter(([comando]) => ['casca_listar_pdfs', 'casca_curso_pdfs_listar'].includes(comando)),
    [['casca_listar_pdfs', {dir: pasta}]],
  );
});

test('a biblioteca usa a matéria real sem mudar as chaves do estudo já salvo pelo porte', async () => {
  const dados = await desk.init();
  assert.equal(dados.courseId, 'calc-win');
  assert.equal(dados.resume?.stopped, retomada.stopped);
  assert.deepEqual(dados.resume?.pages, retomada.pages);
  const trocada = await desk.switchCourse('outra-materia');
  assert.equal(trocada.courseId, 'outra-materia');
  const voltada = await desk.switchCourse('calc-win');
  assert.equal(voltada.resume?.stopped, retomada.stopped);
});

test('sem matéria configurada, a pasta de um PDF de partida Windows é varrida', async () => {
  modo = 'legado';
  comandos.length = 0;
  await import('../casca-real/shim-boot.mjs?legado');
  const dados = await globalThis.window.desk.init();
  assert.deepEqual(dados.library, [aula, anexo]);
  assert.ok(comandos.some(([comando, args]) => comando === 'casca_curso_pdfs_listar' && args.pasta === pasta));
});

test('o PDF de partida explícito continua abrindo quando a matéria não tem PDFs', async () => {
  modo = 'curso-vazio';
  await import('../casca-real/shim-boot.mjs?curso-vazio');
  const desk = globalThis.window.desk;
  const dados = await desk.init();
  assert.equal(dados.courseId, 'calc-win');
  assert.equal(dados.preferred[0], aula.path);
  assert.deepEqual(await desk.readPDF(dados.preferred[0]), new TextEncoder().encode('%PDF'));
});

test('abrir conversa da biblioteca legada não troca a matéria ativa pelo ID sintético', async () => {
  modo = 'chat';
  await import('../casca-real/shim-boot.mjs?chat');
  const desk = globalThis.window.desk;
  assert.equal((await desk.init()).courseId, 'calc-win');
  const [chat] = await desk.libraryChats();
  assert.ok(chat);
  comandos.length = 0;
  await assert.rejects(desk.libraryChatOpen(chat.id), /OpenCode/);
  assert.equal((await desk.courseLibrary()).courseId, 'calc-win');
  assert.ok(!comandos.some(([comando, args]) => comando === 'casca_gravar_estado'
    && JSON.parse(args.estadoJson).activeCourseId !== 'calc-win'));
});

test('voltar da Livre restaura o rascunho e a página da matéria resolvida no boot', async () => {
  modo = 'livre';
  await import('../casca-real/shim-boot.mjs?livre');
  const desk = globalThis.window.desk;
  const inicial = await desk.init();
  assert.equal(inicial.courseId, 'calc-win');
  assert.equal(inicial.state.draft, 'Rascunho sintético');
  assert.equal(inicial.state.pdfs[0].page, 12);
  assert.equal((await desk.switchCourse('mesa-free')).courseId, 'mesa-free');
  const voltada = await desk.switchCourse(inicial.courseId);
  assert.equal(voltada.state.draft, inicial.state.draft);
  assert.equal(voltada.state.pdfs[0].page, inicial.state.pdfs[0].page);
});
