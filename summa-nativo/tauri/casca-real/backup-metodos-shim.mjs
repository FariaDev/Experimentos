// @ts-check
// B.11 R3: os 16 métodos desk.* de backup/share (objeto `metodos` da
// fábrica em backup-shim.mjs). A lógica compartilhada chega pelo contexto
// injetado; este módulo monta as assinaturas fiéis do host + services.

/** Espelho JS da sanitização fiel do remoto (o Rust reconfere ao usar). */
/** @param {string} url @returns {string} */
function sanitizarRemoto(url) {
  const valor = String(url || '').trim();
  if (!valor) return '';
  const correspondencia = /^([a-z][a-z0-9+.-]*:\/\/)[^/]*@/i.exec(valor);
  if (!correspondencia || !correspondencia[1]) return valor;
  const semUsuario = valor.replace(/^([a-z][a-z0-9+.-]*:\/\/)[^/]*@/i, '$1');
  try {
    const u = new URL(semUsuario);
    u.username = '';
    u.password = '';
    return u.toString().replace(/\/$/, '');
  } catch {
    return '';
  }
}

/** @param {any} previa @returns {any} prévia sem conversas Pi antigas (cortado 18/12) */
function filtrarPreviaSemPi(previa) {
  if (!previa || typeof previa !== 'object' || !Array.isArray(previa.conversations)) return previa;
  const conversations = previa.conversations.filter((/** @type {any} */ entrada) => !(entrada && typeof entrada === 'object' && entrada.engine === 'pi'));
  const counts = previa.counts && typeof previa.counts === 'object' && typeof previa.counts.conversations === 'number'
    ? {...previa.counts, conversations: conversations.length}
    : previa.counts;
  return {...previa, conversations, ...(counts ? {counts} : {})};
}

/** @param {any} ctx */
export function montarMetodosBackup(ctx) {
  const {
    invoke, runtime, t, assertOidioso, verificar, previaRestauracao,
    aplicarRestauracao, cancelarRestauracao, enviarGit, materiaAtiva,
    cursoParaExportar, argumentosImportacao, pastaAutorizada,
    estatisticaSimples, pastaEstudoDoCurso, escolherPasta,
    escolherArquivoMateria, abrirPasta, cursoAtivoId, ajustesAgora,
    destinoGuardado, rodar, idioma, pastasEscolhidas, pacotesEscolhidos,
    lerConfigBruto, ajustesDe, gravarConfigLimpo, guardarDestino,
    guardarGit, statusBase,
  } = ctx;

  async function status() {
    const bruto = await lerConfigBruto();
    const ajustes = ajustesDe(bruto);
    const destino = ajustes.destination || '';
    const base = await statusBase(destino);
    const versions = destino
      ? await invoke('casca_copia_listar', {destino}).catch(() => [])
      : [];
    const ultimaVersao = versions[0] || null;
    let gitStatus = {available: false};
    let gitStatusError = '';
    if (ajustes.gitRoot) {
      try {
        gitStatus = await invoke('casca_git_estado', {
          gitRoot: ajustes.gitRoot,
          destinoVersoes: destino,
          runtime,
          raizesApp: ctx.raizesApp || [],
        });
      } catch (erro) {
        gitStatusError = erro instanceof Error ? erro.message : String(erro);
        gitStatus = {available: false, error: gitStatusError};
      }
    }
    const ultimoResultado = base.lastResult && typeof base.lastResult === 'object' ? base.lastResult : null;
    const last = ultimaVersao
      ? {
          id: ultimaVersao.snapshotId,
          created: ultimaVersao.created,
          bytes: ultimaVersao.bytes,
          entries: ultimaVersao.entries,
          reason: ultimaVersao.reason,
        }
      : ultimoResultado;
    const autoBase = base.auto && typeof base.auto === 'object'
      ? base.auto
      : {attemptedAt: '', snapshotId: '', error: ''};
    return {
      ...base,
      available: Boolean(destino),
      destination: destino,
      settings: {
        auto: ajustes.auto,
        intervalHours: ajustes.intervalHours,
        idleMinutes: ajustes.idleMinutes,
        keep: ajustes.keep,
        binaries: ajustes.binaries,
        git: ajustes.git,
        gitRoot: ajustes.gitRoot,
        gitRemote: ajustes.gitRemote,
      },
      versions,
      last,
      lastError: typeof base.lastError === 'string' ? base.lastError : '',
      gitError: [base.gitError, gitStatusError].filter(Boolean).join(' — ') || '',
      gitAt: typeof base.gitAt === 'string' ? base.gitAt : '',
      auto: autoBase,
      git: gitStatus,
    };
  }

  /** @param {any} patch */
  async function configurar(patch) {
    const ajustesAtuais = await ajustesAgora();
    const validos = [ajustesAtuais.destination, ajustesAtuais.gitRoot].filter(Boolean);
    const limpo = {};
    for (const chave of ['auto', 'intervalHours', 'idleMinutes', 'keep', 'binaries', 'git', 'gitRemote']) {
      if (Object.prototype.hasOwnProperty.call(patch, chave)) limpo[chave] = patch[chave];
    }
    if (patch.destination) {
      const pasta = pastaAutorizada(patch.destination, validos);
      limpo.destination = await guardarDestino(pasta);
      pastasEscolhidas.add(limpo.destination);
    }
    if (patch.gitRoot) {
      const pasta = pastaAutorizada(patch.gitRoot, validos);
      limpo.gitRoot = await guardarGit(pasta, ajustesAtuais.destination || '');
      pastasEscolhidas.add(limpo.gitRoot);
    }
    const sanitizado = {};
    if (typeof limpo.destination === 'string') sanitizado.destination = limpo.destination;
    if (typeof limpo.auto === 'boolean') sanitizado.auto = limpo.auto;
    if (Number(limpo.intervalHours) > 0) sanitizado.intervalHours = Number(limpo.intervalHours);
    if (Number(limpo.idleMinutes) > 0) sanitizado.idleMinutes = Number(limpo.idleMinutes);
    if (Number(limpo.keep) > 0) sanitizado.keep = Number(limpo.keep);
    if (limpo.binaries === 'include' || limpo.binaries === 'exclude') sanitizado.binaries = limpo.binaries;
    if (typeof limpo.git === 'boolean') sanitizado.git = limpo.git;
    if (typeof limpo.gitRoot === 'string') sanitizado.gitRoot = limpo.gitRoot;
    if (typeof limpo.gitRemote === 'string') sanitizado.gitRemote = sanitizarRemoto(limpo.gitRemote);
    if (Object.keys(sanitizado).length > 0) await gravarConfigLimpo(sanitizado);
    return ajustesAgora();
  }

  return {
    backupStatus: () => status(),
    backupList: async () => {
      const ajustes = await ajustesAgora();
      if (!ajustes.destination) return [];
      return invoke('casca_copia_listar', {destino: ajustes.destination}).catch(() => []);
    },
    backupPickFolder: async () => {
      const escolhida = await escolherPasta();
      if (escolhida) pastasEscolhidas.add(escolhida);
      return escolhida || null;
    },
    backupConfig: async (patch) => {
      if (!patch || typeof patch !== 'object' || Array.isArray(patch)) {
        throw new Error(t('err.backup.badConfig'));
      }
      return configurar(patch);
    },
    backupRun: async (payload) => {
      assertOidioso();
      return rodar({reason: 'manual', label: String(payload?.label || '').slice(0, 160)});
    },
    backupVerify: (id) => verificar(id),
    backupRestorePreview: (id) => previaRestauracao(id),
    backupRestoreApply: (id, opcoes) => aplicarRestauracao(id, opcoes || {}),
    backupRestoreCancel: (id) => cancelarRestauracao(id),
    backupActiveCourse: async () => materiaAtiva() || {
      id: cursoAtivoId() || '',
      name: idioma() === 'en' ? 'Free' : 'Livre',
      path: '',
    },
    backupGitPush: () => enviarGit(),
    sharePickFile: async () => {
      const escolhido = await escolherArquivoMateria();
      if (escolhido) pacotesEscolhidos.add(escolhido);
      return escolhido || null;
    },
    shareExportCourse: async (payload) => {
      assertOidioso();
      const curso = await cursoParaExportar();
      const ajustes = await ajustesAgora();
      const validos = [ajustes.destination, ajustes.gitRoot].filter(Boolean);
      const directory = pastaAutorizada(payload?.directory, validos);
      const info = await estatisticaSimples(directory).catch(() => null);
      if (!info || info.eh_arquivo !== false) throw new Error(t('err.backup.folderMissing', {dir: directory}));
      return invoke('casca_pacote_exportar', {
        runtime,
        pastaDestino: directory,
        nomeArquivo: String(curso.name || curso.id || 'materia'),
        cursoId: String(curso.id || ''),
        cursoNome: String(curso.name || ''),
        materiaisDir: typeof curso.path === 'string' ? curso.path : '',
        estudoDir: await pastaEstudoDoCurso(curso),
        incluirConversas: payload?.conversations === true,
      });
    },
    shareImportPreview: async (payload) => {
      const args = await argumentosImportacao(payload);
      const info = await estatisticaSimples(args.file).catch(() => null);
      if (!info || info.eh_arquivo !== true) throw new Error(t('err.backup.fileMissing', {source: args.file}));
      return filtrarPreviaSemPi(await invoke('casca_pacote_preparar', {arquivo: args.file, pastaDestino: args.directory, nome: args.name}));
    },
    shareImportCourse: async (payload) => {
      assertOidioso();
      const args = await argumentosImportacao(payload);
      const info = await estatisticaSimples(args.file).catch(() => null);
      if (!info || info.eh_arquivo !== true) throw new Error(t('err.backup.fileMissing', {source: args.file}));
      const previa = filtrarPreviaSemPi(await invoke('casca_pacote_preparar', {arquivo: args.file, pastaDestino: args.directory, nome: args.name}));
      const resultado = await invoke('casca_pacote_importar', {
        runtime,
        arquivo: args.file,
        pastaDestino: args.directory,
        nome: args.name,
      });
      const completo = {
        ...resultado,
        course: {id: resultado.courseId, name: previa.destination?.name || args.name, path: resultado.materialsDir},
        preview: {counts: previa.counts, conversations: previa.conversations},
      };
      const dados = await ctx.adotarMaterial(completo);
      return {...completo, data: dados};
    },
    backupOpenFolder: async (valor) => {
      const ajustes = await ajustesAgora();
      const validos = [ajustes.destination, ajustes.gitRoot].filter(Boolean);
      const pasta = pastaAutorizada(valor, validos);
      const info = await estatisticaSimples(pasta).catch(() => null);
      if (!info || info.eh_arquivo !== false) throw new Error(t('err.backup.folderMissing', {dir: pasta}));
      return abrirPasta(pasta);
    },
  };
}
