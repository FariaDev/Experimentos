// @ts-check
/* Sessão, GeoGebra e payload Livre no restauro espelhando a fiel:
   `applyCourse(target)` (`desk/course-state-host.cjs:148-163`) chama
   `resumeSession(saved.session, id)` (`:157`; `tutor-engine-host.cjs:149-153`):
   sessão salva de motor visível/nativo (opencode) volta; caminho ausente ou
   engine fora da vista ganha sessão nova (`newSessionPath`) sem tocar a
   antiga. No ramo Livre, `freeWorkspacePayload` (`free-session-host.cjs:174-180`)
   filtra `materials` por `availableFreeMaterials` (`:22-24`). O host GeoGebra
   (`geogebra-host.cjs:493`) tem `resetRestored`, chamado por `applyCourse`
   (`:163`) e `hydrateFreeRecord` (`free-session-host.cjs:131`), para reaplicar
   o snapshot da matéria nova na próxima abertura. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {criarMetodosGgbQuadro} from '../casca-real/ggb-quadro.mjs';

const CURSO = {id: 'curso-restauro', name: 'Matéria sintética restaurada', path: '/sintetico/restaurada'};
const ID_LIVRE = 'mesa-free';
const LOJA_VAZIA = {counter: 0, current: '', sessions: [], selecao: null, resumos: {}};

/** @param {string} id @param {Record<string, any>} [patch] */
function sessaoDaLoja(id, patch = {}) {
  return {
    id, path: `tutor/${id}`, label: '01/01, 00:00', preview: '',
    started: 1700000000000, engine: 'opencode', origin: 'mesa', model: '', ...patch,
  };
}

/** @param {string} id @param {string} name @param {string} path @param {string} [kind] */
function materialLivre(id, name, path, kind = 'imported') {
  return {id, name, path, kind, bytes: 10, sha256: 'a'.repeat(64), addedAt: '2026-01-01T00:00:00.000Z'};
}

/**
 * Sobe o shim real com invoke fake e aplica o backup pelo
 * `desk.backupRestoreApply`.
 * @param {{sufixo: string, backup: Record<string, any>, cursos?: any[],
 *   existentes?: string[], lojaTutor?: Record<string, any>, atividades?: Record<string, string>}} opcoes
 */
async function subirCascaDeRestauro({sufixo, backup, cursos = [CURSO], existentes = [], lojaTutor = LOJA_VAZIA, atividades = {}}) {
  let estadoJson = JSON.stringify({courseId: cursos[0]?.id || ID_LIVRE, draft: 'Antes do restauro'});
  const estudo = new Map();
  estudo.set('tutor-sessoes.json', JSON.stringify(lojaTutor));
  for (const [nome, texto] of Object.entries(atividades)) estudo.set(nome, texto);
  const existentesSet = new Set(existentes);
  globalThis.window = globalThis;
  globalThis.location = new URL('http://tauri.localhost/?lang=pt-BR');
  globalThis.__TAURI_INTERNALS__ = {
    invoke: async (/** @type {string} */ comando, /** @type {any} */ args = {}) => {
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
        estadoJson = JSON.stringify(backup);
        return {applied: true};
      }
      if (comando === 'casca_gravar_estado') {
        estadoJson = args.estadoJson;
        return null;
      }
      if (comando === 'casca_pending_ler') return {items: [], attachments: [], pdfs: [], held: false, live: false};
      if (comando === 'casca_retomada_ler') return null;
      if (comando === 'casca_estudo_ler') return estudo.get(args.nome) ?? null;
      if (comando === 'casca_estudo_gravar') { estudo.set(args.nome, args.texto); return null; }
      if (comando === 'casca_caminho_real') return args.caminho;
      if (comando === 'casca_xopp_canonico') return null;
      if (comando === 'casca_stat_simples') {
        return existentesSet.has(args.caminho) ? {tamanho: 10, mtimeMs: 0, ehArquivo: true} : null;
      }
      if (comando === 'casca_listar_pdfs') return [];
      return undefined;
    },
  };
  await import(`../casca-real/shim-boot.mjs?restauro-sessao-fiel-${sufixo}`);
  const desk = globalThis.window.desk;
  await desk.init();
  const previa = await desk.backupRestorePreview('snap-sintetico');
  const restaurado = await desk.backupRestoreApply(previa.planId);
  return {data: restaurado.data, estudo: () => JSON.parse(estudo.get('tutor-sessoes.json') || '{}')};
}

test('restauro matéria: sessão salva cujo caminho não existe ganha sessão nova como newSessionPath', async () => {
  const lojaTutor = {
    counter: 1, current: 'ses_local_1', sessions: [sessaoDaLoja('ses_local_1', {label: 'Sessão antiga'})],
    selecao: null, resumos: {},
  };
  const backup = {
    courseId: CURSO.id,
    activeCourseId: CURSO.id,
    session: 'sessao-do-topo',
    courseStates: {
      [CURSO.id]: {
        session: '/sintetico/sessoes/pi-sumiu.jsonl',
        study: {title: 'Estudo da matéria', xopp: ''},
        sessionStudies: {'/sintetico/sessoes/pi-sumiu.jsonl': {title: 'Estudo da sessão que sumiu', xopp: ''}},
      },
    },
  };
  const {data, estudo} = await subirCascaDeRestauro({sufixo: 'sessao-ausente', backup, lojaTutor});
  assert.equal(data.courseId, CURSO.id);
  assert.equal(data.state.session, 'tutor/ses_local_2', 'caminho inexistente → newSessionPath aloca sessão nova');
  assert.equal(data.session, 'tutor/ses_local_2');
  assert.deepEqual(data.state.study, {title: 'Estudo da matéria', xopp: ''},
    'o estudo usa a sessão NOVA (sessionStudies[session]||study), como o applyCourse fiel');
  const loja = estudo();
  assert.equal(loja.current, 'ses_local_2');
  assert.deepEqual(loja.sessions.map((/** @type {any} */ s) => s.path), ['tutor/ses_local_1', 'tutor/ses_local_2'],
    'a sessão antiga fica intacta na loja');
  assert.equal(loja.sessions.find((/** @type {any} */ s) => s.id === 'ses_local_2').engine, 'opencode');
});

test('restauro matéria: sessão salva válida da loja do tutor é retomada como resumeSession', async () => {
  const lojaTutor = {
    counter: 2, current: 'ses_antiga',
    sessions: [sessaoDaLoja('ses_antiga'), sessaoDaLoja('ses_valida', {label: 'Sessão válida'})],
    selecao: null, resumos: {},
  };
  const backup = {
    courseId: CURSO.id,
    activeCourseId: CURSO.id,
    session: 'tutor/ses_antiga',
    courseStates: {
      [CURSO.id]: {
        session: 'tutor/ses_valida',
        study: {title: 'Estudo geral', xopp: ''},
        sessionStudies: {'tutor/ses_valida': {title: 'Estudo da sessão válida', xopp: ''}},
      },
    },
  };
  const {data, estudo} = await subirCascaDeRestauro({sufixo: 'sessao-valida', backup, lojaTutor});
  assert.equal(data.state.session, 'tutor/ses_valida', 'sessão opencode da loja é retomada (visible/native)');
  assert.equal(data.session, 'tutor/ses_valida', 'o payload entrega a sessão retomada');
  assert.deepEqual(data.state.study, {title: 'Estudo da sessão válida', xopp: ''});
  const loja = estudo();
  assert.equal(loja.current, 'ses_valida', 'a loja do tutor troca a atual para a sessão retomada');
  assert.deepEqual(loja.sessions.map((/** @type {any} */ s) => s.path), ['tutor/ses_antiga', 'tutor/ses_valida'],
    'retomada não cria sessão nova');
});

test('restauro matéria: sessão de motor fora da vista (pi) ganha sessão nova sem apagar a antiga', async () => {
  const lojaTutor = {
    counter: 1, current: 'ses_pi', sessions: [sessaoDaLoja('ses_pi', {engine: 'pi'})],
    selecao: null, resumos: {},
  };
  const backup = {
    courseId: CURSO.id,
    activeCourseId: CURSO.id,
    courseStates: {[CURSO.id]: {session: 'tutor/ses_pi', study: {title: '', xopp: ''}}},
  };
  const {data, estudo} = await subirCascaDeRestauro({sufixo: 'sessao-pi', backup, lojaTutor});
  assert.equal(data.state.session, 'tutor/ses_local_2');
  assert.equal(data.session, 'tutor/ses_local_2');
  const loja = estudo();
  assert.equal(loja.current, 'ses_local_2');
  assert.equal(loja.sessions.some((/** @type {any} */ s) => s.id === 'ses_pi' && s.engine === 'pi'), true,
    'a sessão Pi antiga não some');
});

test('restauro Livre: payload da sessão ativa omite material inexistente como availableFreeMaterials', async () => {
  const existente = materialLivre('m1', 'Aula 1.pdf', '/sintetico/livre/s1/materials/Aula 1.pdf');
  const ausente = materialLivre('m2', 'Sumiu.pdf', '/sintetico/livre/s1/materials/Sumiu.pdf');
  const registro = {
    version: 2, id: 's1', title: 'Óptica', draft: '', nativePath: 'free-session:s1',
    materials: [existente, ausente], promotion: null, rev: 0,
    createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z',
  };
  const backup = {
    courseId: ID_LIVRE,
    activeCourseId: ID_LIVRE,
    theme: 'light',
    free: {
      activeId: 's1',
      sessions: {s1: {nativePath: 'free-session:s1', engine: 'opencode', pdfs: [], study: {title: '', xopp: ''}}},
      workspaces: {s1: registro},
    },
  };
  const {data} = await subirCascaDeRestauro({
    sufixo: 'livre-materiais', backup, cursos: [], existentes: [existente.path],
  });
  assert.equal(data.courseId, ID_LIVRE);
  assert.deepEqual(data.workspace.materials, [{id: 'm1', name: 'Aula 1.pdf', path: existente.path, kind: 'imported'}],
    'material inexistente fica fora do payload da Livre (freeWorkspacePayload)');
  assert.deepEqual(data.library, [{name: 'Aula 1.pdf', path: existente.path, folder: ''}],
    'a biblioteca da Livre sai dos materiais disponíveis do payload');
});

test('resetRestored do host GeoGebra reaplica o snapshot novo na próxima abertura do quadro', async () => {
  const pagina = {
    /** @type {string[]} */
    restaurados: [],
    /** @param {Record<string, any>} mensagem @returns {Record<string, any> | null} */
    atender(mensagem) {
      if (mensagem.origem !== 'summa-ggb-pai') return null;
      const responder = (/** @type {any} */ resultado) => ({
        origem: 'summa-ggb', tipo: 'summa-ggb-resposta', id: mensagem.id, ok: true, resultado,
      });
      switch (mensagem.comando) {
        case 'estado': return responder({pronto: true});
        case 'restaurar': this.restaurados.push(mensagem.argumentos.b64); return responder(true);
        case 'base64': return responder({data: 'QUJD'});
        case 'limpar': return responder(true);
        case 'resumo': return responder({objects: '[]', count: 0});
        case 'comando': return responder(true);
        default: return responder(null);
      }
    },
  };
  /** @type {((evento: any) => void) | null} */
  let ouvinteMensagem = null;
  /** @type {((evento: any) => void) | null} */
  let ouvinteLoad = null;
  const conteudoFake = {
    /** @param {Record<string, any>} mensagem */
    postMessage: (mensagem) => {
      const resposta = pagina.atender(mensagem);
      if (resposta) queueMicrotask(() => ouvinteMensagem?.({data: resposta, source: conteudoFake}));
    },
  };
  const janelaFake = {
    innerHeight: 600, innerWidth: 800, location: {href: 'http://tauri.localhost/casca.html'},
    /** @param {string} tipo @param {(evento: any) => void} fn */
    addEventListener: (tipo, fn) => { if (tipo === 'message') ouvinteMensagem = fn; },
  };
  const iframeFake = {
    id: '', title: '', src: '', style: {}, contentWindow: conteudoFake,
    /** @param {string} tipo @param {(evento: any) => void} fn */
    addEventListener: (tipo, fn) => { if (tipo === 'load') ouvinteLoad = fn; },
    getBoundingClientRect: () => ({x: 0, y: 0, width: 800, height: 600, top: 0, left: 0}),
  };
  const documentoFake = {
    createElement: () => iframeFake,
    body: {appendChild: () => {}},
    documentElement: {appendChild: () => {}},
  };
  const documentAnterior = globalThis.document;
  const windowAnterior = globalThis.window;
  globalThis.document = /** @type {any} */ (documentoFake);
  globalThis.window = /** @type {any} */ (janelaFake);
  let snapshotAtual = 'QUJD';
  try {
    const metodos = criarMetodosGgbQuadro({
      registrarReal: () => {},
      disparar: () => {},
      configGgb: () => ({offline: true, comando: null}),
      snapshotPersistido: () => snapshotAtual,
      alvoSnapshot: () => ({chave: 'curso-restauro', salvar: async () => true}),
      lerGuardadas: async () => [],
      gravarGuardadas: async () => {},
    });
    await metodos.ggbShow({visible: true, rect: {x: 0, y: 0, width: 800, height: 600}});
    ouvinteLoad?.({});
    ouvinteMensagem?.({data: {origem: 'summa-ggb', tipo: 'summa-ggb-pronto'}, source: conteudoFake});
    await new Promise((resolver) => setTimeout(resolver, 0));
    assert.deepEqual(pagina.restaurados, ['QUJD'], 'a primeira abertura restaura o snapshot da matéria');
    await metodos.ggbShow({visible: true, rect: {x: 0, y: 0, width: 800, height: 600}});
    assert.deepEqual(pagina.restaurados, ['QUJD'], 'quadro pronto sem troca de matéria não restaura de novo');
    snapshotAtual = 'Tk9WTw==';
    /** @type {any} */ (metodos).resetRestored();
    await metodos.ggbShow({visible: true, rect: {x: 0, y: 0, width: 800, height: 600}});
    assert.deepEqual(pagina.restaurados, ['QUJD', 'Tk9WTw=='],
      'resetRestored (applyCourse/hydrateFreeRecord) reaplica o snapshot novo');
  } finally {
    globalThis.document = documentAnterior;
    globalThis.window = windowAnterior;
  }
});
