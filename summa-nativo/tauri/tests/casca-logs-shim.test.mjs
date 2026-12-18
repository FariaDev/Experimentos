// @ts-check
/* Logs fiéis da 1.5.3 que faltavam no porte — fiação do shim-boot:
   - course-state-host.cjs:110: `desk.json não gravado: ${causeText(error)}` (desk/info);
   - desk-guards-host.cjs:31: `persist adiado falhou: ${error.message}` (free/info);
   - main.cjs:288: erro do backup automático em `backup` (info), menos
     "Pare a resposta"/"Aguarde" como na fiel. */
import test from 'node:test';
import assert from 'node:assert/strict';

import {ajudantes, nucleos} from '../casca-real/nucleos-casca.mjs';

const ID_LIVRE = 'mesa-free';
const PDF_BASE64 = Buffer.from('%PDF-1.4\n%%EOF\n').toString('base64');
/** @param {number} ms */
const pausa = (ms) => new Promise((resolver) => setTimeout(resolver, ms));

function estadoCurso() {
  return {
    courseId: 'curso-b1', activeCourseId: 'curso-b1', session: 'tutor/ses_local_1',
    draft: '', study: {title: '', xopp: ''}, pdfs: [], pdfRotations: {},
    referenceVisible: true, chatWidth: 390, calcHeight: 220, pdfSplit: 0.5, ggbBase64: '',
    courseStates: {},
    free: {activeId: '', sessions: {}, workspaces: {}},
    quadro: {},
  };
}

function estadoLivre() {
  const sessao = {
    nativePath: 'free-session:s1', engine: 'opencode', draft: '',
    pdfs: [], pdfRotations: {}, study: {title: '', xopp: ''},
    referenceVisible: true, chatWidth: 390, calcHeight: 220, pdfSplit: 0.5, ggbBase64: '',
  };
  const registro = {
    version: 2, id: 's1', title: 'Sessão s1', draft: '', nativePath: 'free-session:s1',
    materials: [], promotion: null, rev: 0,
    createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z',
  };
  return {
    courseId: ID_LIVRE, activeCourseId: ID_LIVRE, session: 'free-session:s1',
    free: {activeId: 's1', sessions: {s1: sessao}, workspaces: {s1: registro}},
    quadro: {'free:s1': {tabs: [], open: ''}},
    draft: '', study: {title: '', xopp: ''}, pdfs: [], pdfRotations: {},
    referenceVisible: true, chatWidth: 390, calcHeight: 220, pdfSplit: 0.5, ggbBase64: '',
  };
}

function capturarIntervalos() {
  const original = globalThis.setInterval;
  /** @type {Array<{fn: () => void, ms: number}>} */
  const registrados = [];
  // @ts-ignore seam do teste: os timers do shim não disparam sozinhos no Node
  globalThis.setInterval = (/** @type {() => void} */ fn, /** @type {number} */ ms) => {
    registrados.push({fn, ms});
    return {unref() { return this; }, ref() { return this; }, hasRef() { return false; }};
  };
  return {registrados, restaurar: () => { globalThis.setInterval = original; }};
}

/**
 * @param {{sufixo: string, estadoInicial: Record<string, any>, extras?: Record<string, (args: any) => any>}} opcoes
 */
async function subirCasca({sufixo, estadoInicial, extras = {}}) {
  let estadoJson = JSON.stringify(estadoInicial);
  const configAtual = {courses: [{id: 'curso-b1', name: 'Básico', path: '/sintetico/b1'}]};
  const estudio = new Map();
  /** @type {Array<{area: string, level: string, msg: string}>} */
  const logs = [];
  /** @type {Array<[string, any]>} */
  const comandos = [];
  let gravacoes = 0;
  /** @type {(numero: number) => boolean} */
  let falharGravacao = () => false;
  globalThis.__summaB7 = {nucleos, ajudantes};
  globalThis.window = globalThis;
  globalThis.location = new URL('http://tauri.localhost/?lang=pt-BR');
  globalThis.__TAURI_INTERNALS__ = {
    invoke: async (/** @type {string} */ comando, /** @type {any} */ args = {}) => {
      comandos.push([comando, args]);
      if (comando === 'casca_desk_log') {
        logs.push({area: String(args.area), level: String(args.level), msg: String(args.mensagem)});
        return undefined;
      }
      if (Object.prototype.hasOwnProperty.call(extras, comando)) return extras[comando](args);
      if (comando === 'casca_config') {
        return {dir: '/sintetico', platform: 'darwin', estadoJson, medir: false, pdf: null, livre: false,
          tutorFake: false, tutorReal: false, tutorBinario: '', capturarDisponivel: false, systemLocale: 'pt-BR'};
      }
      if (comando === 'casca_config_ler') return {existe: true, config: JSON.parse(JSON.stringify(configAtual)), vault_existe: false};
      if (comando === 'casca_config_gravar') return {ok: true};
      if (comando === 'casca_barra_modo') return 'system';
      if (comando === 'casca_gravar_estado') {
        gravacoes += 1;
        if (falharGravacao(gravacoes)) throw new Error('disco cheio de mentira');
        estadoJson = args.estadoJson;
        return null;
      }
      if (comando === 'casca_material_gerar_pdf') return {ok: true, pdfBase64: PDF_BASE64, modelo: 'livre', opcoes: null};
      if (comando === 'casca_free_material_gravar') {
        return {path: `/sintetico/free/${args.sessaoId}/materials/${args.nome}`, bytes: Buffer.from(String(args.base64 || ''), 'base64').length};
      }
      if (comando === 'casca_estudo_ler') return estudio.get(args.nome) ?? null;
      if (comando === 'casca_estudo_gravar') { estudio.set(args.nome, args.texto); return null; }
      if (comando === 'casca_estudo_quarentenar') return null;
      if (comando === 'casca_pending_ler') return {items: [], attachments: [], pdfs: [], held: false, live: false};
      if (comando === 'casca_retomada_ler') return null;
      if (comando === 'casca_caminho_real') return args.caminho;
      if (comando === 'casca_xopp_canonico') return null;
      if (comando === 'casca_listar_pdfs' || comando === 'casca_curso_pdfs_listar' || comando === 'casca_curso_notas_listar') return [];
      if (comando === 'casca_ggb_cache_ler') return '';
      if (comando === 'casca_ggb_cache_gravar' || comando === 'casca_ggb_cache_apagar') return null;
      if (comando === 'casca_ggb_guardados_ler') return [];
      if (comando === 'casca_ggb_guardados_gravar') return null;
      if (comando === 'casca_stat_simples') return null;
      if (comando === 'casca_copia_recuperar') return [];
      return undefined;
    },
  };
  await import(`../casca-real/shim-boot.mjs?logs-shim-${sufixo}`);
  return {
    desk: globalThis.window.desk,
    logs,
    comandos,
    zerarLogs: () => { logs.length = 0; },
    zerarGravacoes: () => { gravacoes = 0; },
    falharGravacaoEm: (/** @type {(numero: number) => boolean} */ fn) => { falharGravacao = fn; },
  };
}

test('logs 1.5.3 shim: falha ao gravar o estado grava desk/info uma vez com causeText', async () => {
  const casca = await subirCasca({sufixo: 'desk-falha', estadoInicial: estadoCurso()});
  await casca.desk.init();
  casca.zerarLogs();
  casca.falharGravacaoEm(() => true);
  await casca.desk.save({});
  assert.deepEqual(casca.logs, [
    {area: 'desk', level: 'info', msg: 'desk.json não gravado: disco cheio de mentira'},
  ]);
  casca.falharGravacaoEm(() => false);
  casca.zerarLogs();
  await casca.desk.save({});
  assert.deepEqual(casca.logs, [], 'gravação bem-sucedida não gera a linha de falha');
});

test('logs 1.5.3 shim: persist adiado que falha no fim da mutação Livre grava free/info', async () => {
  const casca = await subirCasca({sufixo: 'free-adiado-falha', estadoInicial: estadoLivre()});
  await casca.desk.init();
  casca.zerarLogs();
  casca.zerarGravacoes();
  // A 1ª gravação (persistir o material dentro da mutação) passa; a 2ª (persist adiado no fim) falha.
  casca.falharGravacaoEm((numero) => numero === 2);
  const salvo = await casca.desk.freeSaveMaterial({title: 'Aula', markdown: '# Óptica'});
  assert.equal(salvo.saved, true);
  const livres = casca.logs.filter((linha) => linha.area === 'free');
  assert.deepEqual(livres, [
    {area: 'free', level: 'info', msg: 'persist adiado falhou: disco cheio de mentira'},
  ]);
});

test('logs 1.5.3 shim: mutação Livre com gravação normal não grava a linha de persist adiado', async () => {
  const casca = await subirCasca({sufixo: 'free-adiado-ok', estadoInicial: estadoLivre()});
  await casca.desk.init();
  casca.zerarLogs();
  const salvo = await casca.desk.freeSaveMaterial({title: 'Aula', markdown: '# Óptica'});
  assert.equal(salvo.saved, true);
  assert.deepEqual(casca.logs.filter((linha) => linha.area === 'free'), []);
});

test('logs 1.5.3 shim: falha do backup automático grava backup/info com a mensagem', async () => {
  const intervalos = capturarIntervalos();
  try {
    let falhar = true;
    const casca = await subirCasca({
      sufixo: 'backup-falha',
      estadoInicial: estadoCurso(),
      extras: {
        casca_copia_config_ler: () => ({destination: '/tmp/backup-logs', auto: true, keep: 10, capacityGb: 0}),
        casca_copia_guardar_destino: (args) => args.alvo,
        casca_copia_status_ler: () => ({
          available: true, lastBackupAt: '', lastSnapshotId: '', lastError: '', lastResult: null,
          auto: {attemptedAt: '', snapshotId: '', error: ''}, gitError: '', gitAt: '',
        }),
        casca_copia_status_gravar: () => undefined,
        casca_copia_listar: () => [],
        casca_copia_atividade: () => 0,
        casca_copia_criar: (args) => {
          if (falhar) throw new Error('Aguarde o disco terminar');
          return {
            snapshotId: args.versaoId, path: '/tmp/backup-logs/snapshots/x', created: args.criadoIso,
            entries: 1, bytes: 10, excluded: 0, skippedBinary: 0, warnings: [], ms: 1,
            manifest: {id: args.versaoId, format: 1, reason: args.motivo, label: args.rotulo, counts: {entries: 1, bytes: 10}},
          };
        },
      },
    });
    await casca.desk.init();
    await casca.desk.backupStatus();
    const timer = intervalos.registrados.find((registro) => registro.ms === 60000);
    assert.ok(timer, 'o timer de 60 s do backup automático foi registrado');
    casca.zerarLogs();
    timer.fn();
    await pausa(40);
    assert.deepEqual(casca.logs.filter((linha) => linha.area === 'backup'), [
      {area: 'backup', level: 'info', msg: 'backup automático falhou: Aguarde o disco terminar'},
    ]);
    falhar = false;
    casca.zerarLogs();
    timer.fn();
    await pausa(40);
    assert.deepEqual(casca.logs.filter((linha) => linha.area === 'backup'), [], 'backup bem-sucedido não grava a linha de erro');
  } finally {
    intervalos.restaurar();
  }
});
