// @ts-check
// B.11 R3: os 16 métodos desk.* de backup/share da Summa 1.5.3, fiéis ao
// study-backup-host.cjs + backup-services.cjs. A lógica de decisão e os
// textos vêm de backup-regras.mjs/backup-textos.mjs; todo o I/O de arquivo
// e git vai para os comandos Rust confinados (casca_copia_* e casca_git_*),
// invocados pela dependência `invoke` injetada. Nenhum caminho cru do
// renderer é usado como alvo de escrita: os Rust reconferem runtime,
// destino, ids e guarda de destino/repositório.

import {resolverConfigBackup, decidirAutoBackup, stampId, ehObjetoSimples} from './backup-regras.mjs';
import {mensagemBackup} from './backup-textos.mjs';
import {montarMetodosBackup} from './backup-metodos-shim.mjs';
import {mensagemTutor} from './tutor-fake.mjs';

/**
 * @typedef {object} DependenciasBackupShim
 * @property {(comando: string, args?: Record<string, unknown>) => Promise<any>} invoke
 * @property {string} runtime pasta isolada da casca (o runtime do porte)
 * @property {string[]} [raizesApp] raízes do app para as guardas (vazio = ancestrais do exe no Rust)
 * @property {() => Promise<string | null>} [escolherPasta]
 * @property {() => Promise<string | null>} [escolherArquivoMateria]
 * @property {(confirmacao: {title: string, detail: string, confirm: string, cancel: string}) => Promise<boolean>} [confirmarRestauracao]
 * @property {(caminho: string) => Promise<string>} [abrirPasta]
 * @property {() => string | null} [cursoAtivoId]
 * @property {() => Array<{id?: unknown, name?: unknown, path?: unknown}>} [cursos]
 * @property {() => (false | 'operacao' | 'lateral')} [ocupado]
 * @property {() => string} [idioma]
 * @property {(caminho: string) => Promise<{tamanho: number, mtime_ms: number, eh_arquivo: boolean} | null>} [estatisticaSimples]
 * @property {(resultado: any) => Promise<any>} [recarregarAposRestaurar]
 * @property {(run: () => Promise<any>) => Promise<any>} [withRestore]
 * @property {(motivo?: string) => void} [invalidarConnect]
 * @property {(resultado: any) => Promise<any>} [adotarMaterial]
 * @property {(area: string, level: string, mensagem: string) => void} [registrarLogFiel]
 * @property {(rotulo: string, run: () => Promise<any>) => Promise<any>} [mutar]
 * @property {() => Promise<any>} [persistir]
 */

/** @param {any} erro @returns {string} */
function mensagemDeErro(erro) {
  if (erro instanceof Error) return erro.message;
  return String(erro);
}

/** @param {DependenciasBackupShim} deps */
export function criarBackupShim(deps) {
  const invoke = deps.invoke;
  const runtime = deps.runtime;
  const registrarLogFiel = typeof deps.registrarLogFiel === 'function' ? deps.registrarLogFiel : () => {};
  const raizesApp = deps.raizesApp || [];
  const idioma = deps.idioma || (() => 'pt-BR');
  const escolherPasta = deps.escolherPasta || (async () => null);
  const escolherArquivoMateria = deps.escolherArquivoMateria || (async () => null);
  const confirmarRestauracao = deps.confirmarRestauracao || (async () => false);
  const abrirPasta = deps.abrirPasta || (async (caminho) => invoke('casca_abrir_pasta', {caminho}));
  const cursoAtivoId = deps.cursoAtivoId || (() => null);
  const cursos = deps.cursos || (() => []);
  const ocupado = deps.ocupado || (() => false);
  const estatisticaSimples = deps.estatisticaSimples || (async (caminho) => {
    const info = await invoke('casca_stat_simples', {caminho}).catch(() => null);
    return info ? {tamanho: info.tamanho, mtime_ms: info.mtimeMs, eh_arquivo: info.ehArquivo} : null;
  });
  const recarregarAposRestaurar = deps.recarregarAposRestaurar || (async () => null);
  const withRestore = deps.withRestore || ((run) => run());
  const invalidarConnect = typeof deps.invalidarConnect === 'function' ? deps.invalidarConnect : () => {};
  const adotarMaterial = deps.adotarMaterial || (async (resultado) => resultado);
  const mutar = typeof deps.mutar === 'function' ? deps.mutar : (_rotulo, run) => run();
  const persistir = typeof deps.persistir === 'function' ? deps.persistir : async () => {};

  /** @param {string} chave @param {Record<string, unknown>} [args] @returns {string} */
  const t = (chave, args) => mensagemBackup(idioma(), chave, args);

  const pastasEscolhidas = new Set();
  const pacotesEscolhidos = new Set();
  /** @type {Map<string, any>} */
  const planosEmCache = new Map();
  const autoFalhouEm = new Map();
  const autoEmCurso = new Set();
  let confirmandoRestauracao = false;

  function assertOidioso() {
    const estado = ocupado();
    if (estado === 'operacao') throw new Error(t('err.idle.operation'));
    /* Fiel `main.cjs:270`: `message('err.sidechat.busy')` do catálogo, resolvido
       pelo renderer no idioma da interface. */
    if (estado === 'lateral') throw new Error(mensagemTutor('err.sidechat.busy'));
  }

  /**
   * O `guarded` fiel (`study-backup-host.cjs:9-10`): `mutate('backup',
   * async()=>{ await idle(uiMsg('err.idle.operation')); if(persistState)
   * persist(); return fn(); })`. `mutar` é `freeMutate` (`main.cjs:271`);
   * a falha do persist da sessão Livre só vai ao log, como em
   * `course-state-host.cjs:84-87`.
   * @param {() => Promise<any>} fn
   * @param {{persistState?: boolean}} [opcoes]
   */
  async function guarded(fn, {persistState = true} = {}) {
    return mutar('backup', async () => {
      assertOidioso();
      if (persistState) {
        try {
          await persistir();
        } catch (erro) {
          registrarLogFiel('free', 'info', `persist da sessão Livre falhou: ${mensagemDeErro(erro)}`);
        }
      }
      return fn();
    });
  }

  async function lerConfigBruto() {
    try {
      const bruto = await invoke('casca_copia_config_ler', {runtime});
      return ehObjetoSimples(bruto) ? bruto : {};
    } catch {
      return {};
    }
  }

  /** @param {any} bruto */
  function ajustesDe(bruto) {
    return resolverConfigBackup(bruto, {});
  }

  async function ajustesAgora() {
    return ajustesDe(await lerConfigBruto());
  }

  /** @param {Record<string, unknown>} limpo */
  async function gravarConfigLimpo(limpo) {
    const bruto = await lerConfigBruto();
    const fundido = {...(ehObjetoSimples(bruto) ? bruto : {}), ...limpo};
    return invoke('casca_copia_config_gravar', {runtime, texto: JSON.stringify(fundido, null, 2)});
  }

  /**
   * @param {unknown} valor
   * @param {string[]} destinosValidos
   * @returns {string}
   */
  function pastaAutorizada(valor, destinosValidos) {
    if (typeof valor !== 'string' || (!pastasEscolhidas.has(valor) && !destinosValidos.includes(valor))) {
      throw new Error(t('err.backup.pickFolder'));
    }
    return valor;
  }

  /** @param {string} alvo @returns {Promise<string>} */
  async function guardarDestino(alvo) {
    if (!alvo) throw new Error(t('err.backup.pickBackupFolder'));
    return invoke('casca_copia_guardar_destino', {runtime, alvo, raizesApp});
  }

  /** @param {string} alvo @param {string} destinoVersoes @returns {Promise<string>} */
  async function guardarGit(alvo, destinoVersoes) {
    if (!alvo) throw new Error(t('err.backup.pickRepoFolder'));
    return invoke('casca_copia_guardar_git', {runtime, alvo, destinoVersoes, raizesApp});
  }

  async function destinoGuardado() {
    const ajustes = await ajustesAgora();
    return guardarDestino(ajustes.destination || '');
  }

  /** @param {string} destino @param {Record<string, unknown>} patch */
  async function gravarStatus(destino, patch) {
    if (!destino) return null;
    try {
      return await invoke('casca_copia_status_gravar', {destino, patch});
    } catch {
      return null;
    }
  }

  async function statusBase(destino) {
    if (!destino) {
      return {
        available: false, lastBackupAt: '', lastSnapshotId: '', lastError: '', lastResult: null,
        auto: {attemptedAt: '', snapshotId: '', error: ''}, gitError: '', gitAt: '',
      };
    }
    return invoke('casca_copia_status_ler', {destino});
  }

  /** @returns {Array<{id: string, name: string, path: string}>} */
  function materiais() {
    return cursos()
      .filter((curso) => typeof curso.path === 'string' && curso.path)
      .map((curso) => ({
        id: String(curso.id || ''),
        name: String(curso.name || ''),
        path: /** @type {string} */ (curso.path),
      }));
  }

  /** @param {{id?: unknown, name?: unknown, path?: unknown}} curso */
  async function pastaEstudoDoCurso(curso) {
    const candidatos = [];
    if (curso.id) candidatos.push(`${runtime}/learning/Courses/${curso.id}`);
    candidatos.push(`${runtime}/estudo`);
    for (const candidato of candidatos) {
      const info = await estatisticaSimples(candidato).catch(() => null);
      if (info && info.eh_arquivo === false) return candidato;
    }
    return '';
  }

  /** @param {string} hex6 */
  function hexAleatorio(hex6) {
    return hex6;
  }

  function gerarHex6() {
    return Math.floor(Math.random() * 0xffffff).toString(16).padStart(6, '0');
  }

  /** @param {any} plano */
  async function decorarPlano(plano) {
    const lista = cursos();
    const materiaisDecorados = [];
    for (const material of plano.materials || []) {
      const atual = lista.find((curso) => String(curso.id || '') === String(material.courseId || ''));
      const caminhoAtual = atual && typeof atual.path === 'string' ? atual.path : '';
      let existe = false;
      if (caminhoAtual) {
        const info = await estatisticaSimples(caminhoAtual).catch(() => null);
        existe = Boolean(info && info.eh_arquivo === false);
      }
      materiaisDecorados.push({...material, currentPath: caminhoAtual, currentExists: existe});
    }
    return {...plano, materials: materiaisDecorados};
  }

  async function versaoNoGit(resultado, ajustes, destino, manifesto) {
    if (!ajustes.git) return {...resultado, git: null};
    const agora = new Date().toISOString();
    try {
      if (!ajustes.gitRoot) throw new Error(t('err.backup.configGit'));
      const git = await invoke('casca_git_integrar', {
        gitRoot: ajustes.gitRoot,
        destinoVersoes: destino,
        runtime,
        raizesApp,
        snapshotDir: resultado.path,
        manifesto,
        remoto: ajustes.gitRemote || '',
      });
      await gravarStatus(destino, {gitError: '', gitAt: agora});
      return {...resultado, git};
    } catch (erro) {
      const mensagem = mensagemDeErro(erro);
      await gravarStatus(destino, {gitError: mensagem, gitAt: agora});
      return {...resultado, git: {error: mensagem}};
    }
  }

  /** @param {{reason: string, label?: string}} entrada */
  async function rodar({reason, label = ''}) {
    const ajustes = await ajustesAgora();
    const destino = await destinoGuardado();
    const versaoId = stampId(Date.now(), hexAleatorio(gerarHex6()));
    const criadoIso = new Date().toISOString();
    let criado;
    try {
      criado = await invoke('casca_copia_criar', {
        runtime,
        destino,
        versaoId,
        criadoIso,
        motivo: reason,
        rotulo: label,
        binarios: ajustes.binaries === 'exclude' ? 'exclude' : 'include',
        externos: [{ref: 'mesa-config.json', abs: `${runtime}/config.json`, resume: 'preferences'}],
        cursos: materiais(),
      });
    } catch (erro) {
      await gravarStatus(destino, {lastError: mensagemDeErro(erro)});
      throw erro;
    }
    const podada = await invoke('casca_copia_podar', {destino, manter: ajustes.keep, proteger: [versaoId]})
      .catch(() => ({removed: []}));
    await gravarStatus(destino, {
      lastBackupAt: criadoIso,
      lastSnapshotId: versaoId,
      lastError: '',
      lastResult: {id: versaoId, created: criadoIso, bytes: criado.bytes, entries: criado.entries, reason},
    });
    const {manifest, ...base} = criado;
    return versaoNoGit({...base, pruned: Array.isArray(podada.removed) ? podada.removed : []}, ajustes, destino, manifest);
  }

  /** @param {any} snapshotId */
  async function verificar(snapshotId) {
    const destino = await destinoGuardado();
    const relatorio = await invoke('casca_copia_conferir', {destino, versaoId: String(snapshotId)});
    /* O painel lê `result.ok` (contrato fiel); o Rust devolve `okay`.
       Sem o mapeamento, versão íntegra caía no ramo "Versão com
       problema:" com a lista vazia (achado do par visual B.11 R3). */
    return {...relatorio, ok: relatorio?.okay === true, snapshotId: String(snapshotId)};
  }

  /** @param {any} snapshotId */
  async function previaRestauracao(snapshotId) {
    const destino = await destinoGuardado();
    const planId = `plan-${Date.now()}-${gerarHex6()}`;
    const plano = await invoke('casca_copia_preparar', {
      runtime,
      destino,
      versaoId: String(snapshotId),
      planId,
    });
    planosEmCache.set(planId, plano);
    const decorado = await decorarPlano(plano);
    return {
      ...decorado,
      configAvailable: Array.isArray(plano.external) && plano.external.includes('external/mesa-config.json'),
    };
  }

  /** @param {any} planId @param {any} opcoes */
  async function aplicarRestauracao(planId, opcoes) {
    /* Sem conferir o ocioso antes: a fiel mostra o diálogo mesmo com turno
       aberto e só recusa depois do "sim" (`study-backup-host.cjs:33-42`). */
    if (confirmandoRestauracao) return {cancelled: true, applied: false};
    confirmandoRestauracao = true;
    try {
      const plano = planosEmCache.get(String(planId));
      if (!plano) throw new Error(t('err.backup.planMissing', {id: String(planId)}));
      const detalheBase = t('backup.restoreNative.detail', {
        date: String(plano.snapshotCreated || '').slice(0, 10),
        snapshot: String(plano.snapshotId || ''),
        replaced: (plano.replaced || []).length,
        created: (plano.created || []).length,
      });
      const confirmado = await confirmarRestauracao({
        title: t('backup.restoreNative.title'),
        detail: `${detalheBase}\n${t('backup.restoreNative.preRestore')}`,
        confirm: t('backup.restoreNative.confirm'),
        cancel: t('common.cancel'),
      });
      if (!confirmado) return {cancelled: true, applied: false};
      const materiais = ['keep', 'remap', 'auto'].includes(opcoes?.materials)
        ? opcoes.materials
        : (opcoes?.remapMaterials === true ? 'remap' : 'auto');
      const restaurarConfig = opcoes?.restoreConfig === true;
      /* O `guarded` fiel (`study-backup-host.cjs:33-42`): `mutate`, `idle` e
         `persist` só depois do "sim"; o `withRestore` fiel suspende os
         snapshots do GeoGebra (`ggb.withoutSnapshots`). */
      const {resultado, dados} = await guarded(() => withRestore(async () => {
        /* Fiel `study-backup-host.cjs:42-43`: `stop()` antes de aplicar o
           restauro; todas as guardas (plano, confirmação, ocioso) já passaram. */
        invalidarConnect('restauração de backup');
        const aplicado = await invoke('casca_copia_aplicar', {
          runtime,
          planId: String(planId),
          materials: materiais,
          recentMs: 1500,
          restaurarConfig,
        });
        const recarregado = await recarregarAposRestaurar({...aplicado, restoreConfig: restaurarConfig});
        return {resultado: aplicado, dados: recarregado};
      }));
      const decorado = await decorarPlano(plano);
      planosEmCache.delete(String(planId));
      return {
        ...resultado,
        materials: decorado.materials,
        restoreConfig: restaurarConfig,
        restoreWarnings: [
          ...(Array.isArray(plano.warnings) ? plano.warnings : []),
          ...(Array.isArray(resultado.restoreWarnings) ? resultado.restoreWarnings : []),
        ],
        data: dados,
      };
    } finally {
      confirmandoRestauracao = false;
    }
  }

  /** @param {any} planId */
  async function cancelarRestauracao(planId) {
    const resultado = await invoke('casca_copia_cancelar', {runtime, planId: String(planId)});
    planosEmCache.delete(String(planId));
    return resultado;
  }

  async function enviarGit() {
    const ajustes = await ajustesAgora();
    if (!ajustes.gitRoot) throw new Error(t('err.backup.configBeforePush'));
    if (ajustes.gitRemote) {
      await invoke('casca_git_definir_remoto', {
        gitRoot: ajustes.gitRoot,
        destinoVersoes: ajustes.destination || '',
        runtime,
        raizesApp,
        url: ajustes.gitRemote,
      });
    }
    return invoke('casca_git_enviar', {
      gitRoot: ajustes.gitRoot,
      destinoVersoes: ajustes.destination || '',
      runtime,
      raizesApp,
      remoto: ajustes.gitRemote || '',
    });
  }

  function materiaAtiva() {
    const id = cursoAtivoId();
    if (!id) return null;
    return cursos().find((curso) => String(curso.id || '') === String(id)) || null;
  }

  async function cursoParaExportar() {
    if (!materiaAtiva()) throw new Error(t('err.backup.openToShare'));
    return materiaAtiva();
  }

  /**
   * @param {any} payload
   * @returns {Promise<{file: string, directory: string, name: string}>}
   */
  async function argumentosImportacao(payload) {
    if (!payload?.file || !pacotesEscolhidos.has(payload.file)) {
      throw new Error(t('err.backup.pickPackage'));
    }
    const ajustes = await ajustesAgora();
    const validos = [ajustes.destination, ajustes.gitRoot].filter(Boolean);
    const directory = pastaAutorizada(payload.directory, validos);
    return {
      file: payload.file,
      directory,
      name: String(payload.name || '').slice(0, 160),
    };
  }

  async function auto() {
    const ajustes = await ajustesAgora();
    if (!ajustes.auto || !ajustes.destination) return {ran: false, why: 'automático desligado'};
    const destino = await destinoGuardado();
    if (autoEmCurso.has(destino)) return {ran: false, why: 'automático em curso'};
    const base = await statusBase(destino);
    const atividade = await invoke('casca_copia_atividade', {runtime}).catch(() => 0);
    const autoStateAuto = ehObjetoSimples(base.auto) ? base.auto : {};
    const decisao = decidirAutoBackup({
      settings: ajustes,
      root: destino,
      status: base,
      autoState: {
        lastAutoAt: autoStateAuto.snapshotId ? autoStateAuto.attemptedAt : '',
        lastAutoId: autoStateAuto.snapshotId || '',
      },
      failedAt: autoFalhouEm.get(destino) || 0,
      now: Date.now(),
      activityAt: atividade,
    });
    if (!decisao.due) return {ran: false, ...decisao};
    /* O `guarded` fiel (`study-backup-host.cjs:9,62-65`): `mutate` e a guarda de
       ocupado ficam fora do try do snapshot, então a recusa sobe ao catch do
       main; o automático não persiste antes (`persistState: false`). */
    return guarded(async () => {
      autoEmCurso.add(destino);
      try {
        const resultado = await rodar({reason: 'auto', label: ''});
        autoFalhouEm.delete(destino);
        await gravarStatus(destino, {
          auto: {attemptedAt: new Date().toISOString(), snapshotId: resultado.snapshotId, error: ''},
        });
        return {ran: true, ok: true, result: resultado, why: decisao.why};
      } catch (erro) {
        const mensagem = mensagemDeErro(erro);
        autoFalhouEm.set(destino, Date.now());
        try {
          await invoke('casca_copia_status_gravar', {
            destino,
            patch: {auto: {attemptedAt: new Date().toISOString(), snapshotId: '', error: mensagem}},
          });
        } catch (statusError) {
          /* backup-schedule.cjs:104-108: falha ao gravar o status da falha não lança. */
          registrarLogFiel('backup', 'info', `estado da falha do backup automático não gravado: ${mensagemDeErro(statusError)}`);
        }
        /* backup-schedule.cjs:109 (área em backup-services.cjs:440). */
        registrarLogFiel('backup', 'info', `backup automático falhou: ${mensagem}`);
        return {ran: true, ok: false, error: mensagem, why: decisao.why};
      } finally {
        autoEmCurso.delete(destino);
      }
    }, {persistState: false});
  }

  async function recuperar() {
    const restauracoes = await invoke('casca_copia_recuperar', {runtime}).catch(() => []);
    try {
      const ajustes = await ajustesAgora();
      if (ajustes.gitRoot) {
        await invoke('casca_git_recuperar', {
          gitRoot: ajustes.gitRoot,
          destinoVersoes: ajustes.destination || '',
          runtime,
          raizesApp,
        });
      }
    } catch {
      // A recuperação do git é best-effort no boot, como no fiel.
    }
    return restauracoes;
  }

  const metodos = montarMetodosBackup({
    invoke, runtime, raizesApp, t, guarded, verificar, adotarMaterial,
    previaRestauracao, aplicarRestauracao, cancelarRestauracao, enviarGit,
    materiaAtiva, cursoParaExportar, argumentosImportacao, pastaAutorizada,
    estatisticaSimples, pastaEstudoDoCurso, escolherPasta,
    escolherArquivoMateria, abrirPasta, cursoAtivoId, ajustesAgora,
    destinoGuardado, rodar, idioma, pastasEscolhidas, pacotesEscolhidos,
    lerConfigBruto, ajustesDe, gravarConfigLimpo, guardarDestino,
    guardarGit, statusBase,
  });

  return {metodos, auto, recuperar};
}
