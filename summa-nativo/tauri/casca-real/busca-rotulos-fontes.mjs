// @ts-check
/* Busca de estudos — rótulos da biblioteca de conversas e candidatos por fonte
   (`search-sources.cjs:121-469`). */
import {analisarConversaNativa} from './loja-conversa.mjs';

/**
 * Monta os rótulos (`chat-library.json`) e coleta os candidatos da 1.5.3.
 * @param {{caminhos: Record<string, any>,
 *   deps: Record<string, any>,
 *   invoke: (comando: string, args?: Record<string, unknown>) => Promise<any>,
 *   opcoes: Record<string, any>}} entrada
 * @returns {{carregarRotulos: Function, labelFor: Function, chatFields: Function,
 *   cursosParaBusca: Function, gather: Function}}
 */
export function criarBuscaRotulosFontes({caminhos, deps, invoke, opcoes}) {
  const {
    MAX_TITLE,
    plain,
    text,
    whole,
    dirCasca,
    caminhoAbsoluto,
    juntarCaminho,
    nomeBase,
    caminhoRelativo,
    resolverCaminho,
    sha1Hex,
    sha256Hex,
    estatisticaArquivo,
    lerEstudo,
    lerConversa: lerConversaTexto,
  } = caminhos;
  const FREE = 'mesa-free';
  const PDF_RE = /\.pdf$/i;
  const NATIVE_RE = /^(?:claude|opencode)-[0-9a-f-]{36}\.json$/;
  const PI_SESSION_RE = /^pi-\d+\.jsonl$/;
  const CHAT_ID_RE = /^chat-[a-f0-9]{32}$/;
  const FREE_ID_RE = /^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/;
  const MAX_STATE_SESSIONS = 2000;

  async function lerDescritorConversa(nome) {
    const texto = await lerConversaTexto(nome);
    return typeof texto === 'string' ? analisarConversaNativa(texto, nome) : null;
  }

  async function carregarRotulos() {
    const byKey = new Map();
    const byRel = new Map();
    const texto = await lerEstudo('chat-library.json');
    if (texto === null || new TextEncoder().encode(texto).length > 2 * 1024 * 1024) {
      return {byKey, byRel};
    }
    let raw;
    try {
      raw = JSON.parse(texto);
    } catch {
      return {byKey, byRel};
    }
    if (!plain(raw) || raw.version !== 1 || !plain(raw.items)) return {byKey, byRel};
    const entries = Object.entries(raw.items);
    if (entries.length > 10000) return {byKey, byRel};
    for (const [key, value] of entries) {
      let parts;
      try {
        parts = JSON.parse(key);
      } catch {
        continue;
      }
      const partsOk = Array.isArray(parts) && parts.length === 2 && typeof parts[0] === 'string' && typeof parts[1] === 'string';
      if (!partsOk) continue;
      const title = text(value?.title, MAX_TITLE);
      const topic = text(value?.topic, 80);
      const favorite = value?.favorite === true;
      if (!title && !topic && !favorite) continue;
      const id = `chat-${(await sha256Hex(key)).slice(0, 32)}`;
      const label = {id, rel: parts[1], title, topic, favorite};
      byKey.set(`${parts[0]}\u0000${parts[1]}`, label);
      if (parts[1].startsWith('/') || /^[A-Za-z]:[\\/]/.test(parts[1])) {
        byKey.set(`${parts[0]}\u0000${resolverCaminho(parts[1])}`, label);
      }
      byRel.set(parts[1], byRel.has(parts[1]) ? null : label);
    }
    return {byKey, byRel};
  }

  function labelFor(store, file, courseId) {
    if (!store || !file) return null;
    const rel = caminhoRelativo(dirCasca(), file);
    if (!rel || rel.startsWith('..') || rel.startsWith('/') || /^[A-Za-z]:/.test(rel)) return null;
    const prefixo = `${courseId || ''}\u0000`;
    return store.byKey.get(prefixo + rel)
      || store.byKey.get(prefixo + resolverCaminho(file))
      || store.byKey.get(prefixo + file)
      || store.byRel.get(rel)
      || null;
  }

  const chatFields = (chat) => ({
    chatId: chat && CHAT_ID_RE.test(String(chat.id || '')) ? chat.id : '',
    topic: chat ? text(chat.topic, 80) : '',
    favorite: chat?.favorite === true,
  });

  /* Matérias da busca: quando o host injeta `cursos` (o `courses` do main,
     `main.cjs:269`), a lista já é a autoritativa (visíveis + Livre); sem a
     injeção (harness de unidade), mantém Livre + matéria corrente. */
  async function cursosParaBusca() {
    const temCursos = typeof opcoes.cursos === 'function';
    let raw = [];
    if (temCursos) {
      try {
        raw = await opcoes.cursos();
      } catch {
        raw = [];
      }
    }
    if (!Array.isArray(raw)) raw = [];
    if (!temCursos) {
      if (!raw.some((c) => c?.id === FREE)) raw = [{id: FREE, name: 'Livre', path: ''}, ...raw];
      if (!raw.some((c) => c?.id && c.id !== FREE)) {
        const atual = opcoes.cursoAtual?.() || {};
        if (atual.id && atual.id !== FREE) {
          raw.push({id: atual.id, name: atual.name || atual.id, path: atual.pastaCurso || ''});
        }
      }
    }
    const out = [];
    const seen = new Set();
    for (const one of raw) {
      if (!plain(one)) continue;
      const id = text(one.id, 200);
      const name = text(one.name, 200) || id;
      if (!id || seen.has(id)) continue;
      seen.add(id);
      let dir = text(one.path, 4096);
      if (!dir && id !== FREE) dir = juntarCaminho(dirCasca(), 'learning/Courses', id);
      out.push({id, name, path: dir});
    }
    return out;
  }

  async function lerBiblioteca(curso) {
    if (!curso.path) return [];
    const fn = typeof deps.lerBibliotecaCurso === 'function'
      ? deps.lerBibliotecaCurso
      : deps.abrirDestino?.bibliotecaDoCurso;
    if (typeof fn !== 'function') return [];
    try {
      const r = await fn(curso.path);
      if (Array.isArray(r?.library)) return r.library;
      return Array.isArray(r) ? r : [];
    } catch {
      return [];
    }
  }

  async function lerRegistrosLivres() {
    const fn = typeof deps.lerRegistrosLivres === 'function'
      ? deps.lerRegistrosLivres
      : deps.abrirDestino?.registrosLivres;
    if (typeof fn !== 'function') return [];
    try {
      const r = await fn();
      return Array.isArray(r) ? r : [];
    } catch {
      return [];
    }
  }

  async function registrosLaterais() {
    if (typeof deps.lerLaterais !== 'function') return [];
    try {
      const r = await deps.lerLaterais();
      return Array.isArray(r) ? r : Object.values(r || {});
    } catch {
      return [];
    }
  }

  async function lerEstadoDesk() {
    const fn = typeof opcoes.estadoDesk === 'function'
      ? opcoes.estadoDesk
      : (typeof deps.estadoDesk === 'function'
        ? deps.estadoDesk
        : (typeof deps.lerEstado === 'function' ? deps.lerEstado : null));
    if (typeof fn !== 'function') return {};
    let bruto;
    try {
      bruto = fn();
    } catch {
      return {};
    }
    if (!plain(bruto)) return {};
    try {
      const copia = JSON.parse(JSON.stringify(bruto));
      return plain(copia) ? copia : {};
    } catch {
      return {};
    }
  }

  /* Sessões Pi conhecidas: estados por matéria + sessão corrente + Livre +
     `pi-*.jsonl` — fiel a `search-sources.cjs:119-172`. O defeito da linha
     duplicada (`kind: 'pi'` antes de `claudeCandidates`) é herdado de propósito
     da 1.5.3 (`search-sources.cjs:118-170,214-245`). */
  async function candidatosPi(state, livres) {
    const out = new Map();
    const push = async (file, meta = {}) => {
      if (typeof file !== 'string' || !file) return;
      const abs = caminhoAbsoluto(file);
      const stats = await estatisticaArquivo(abs);
      if (!stats || !stats.isFile) return;
      if (out.has(abs)) {
        const existing = out.get(abs);
        if (!existing.courseId && meta.courseId) existing.courseId = meta.courseId;
        if (meta.scope === 'free') existing.scope = 'free';
        return;
      }
      out.set(abs, {
        file: abs,
        kind: 'pi',
        source: 'conversa',
        scope: meta.scope || 'runtime',
        courseId: text(meta.courseId, 200),
        title: text(meta.title, MAX_TITLE),
        when: whole(meta.when) || Math.round(stats.mtimeMs) || 0,
        stats,
      });
    };
    const courseStates = plain(state.courseStates) ? state.courseStates : {};
    for (const [courseId, courseState] of Object.entries(courseStates)) {
      if (!plain(courseState)) continue;
      for (const session of Array.isArray(courseState.sessions) ? courseState.sessions : []) {
        if (!plain(session)) continue;
        await push(session.path, {courseId, title: session.preview, when: session.started});
      }
      await push(courseState.session, {courseId});
    }
    if (state.session) {
      const owner = text(state.courseId, 200);
      await push(state.session, {courseId: owner, scope: owner === FREE ? 'free' : 'runtime'});
    }
    for (const freeSession of livres) {
      if (freeSession.nativePath) {
        await push(freeSession.nativePath, {
          scope: 'free',
          courseId: FREE,
          title: freeSession.title,
          when: Date.parse(freeSession.updatedAt) || 0,
        });
      }
    }
    /* No porte os `pi-*.jsonl` legados moram em `conversations/` (a raiz do
       runtime não tem comando de listagem/leitura sem afrouxar guarda). */
    try {
      const lista = await invoke('casca_legado_listar', {pasta: 'conversations'});
      for (const rel of Array.isArray(lista) ? lista : []) {
        if (typeof rel !== 'string') continue;
        const partes = rel.split('/');
        if (partes.length !== 2 || partes[0] !== 'conversations') continue;
        if (!PI_SESSION_RE.test(partes[1])) continue;
        await push(juntarCaminho(dirCasca(), 'conversations', partes[1]));
      }
    } catch { /* sem conversas legadas: nada a varrer */ }
    return [...out.values()].slice(0, MAX_STATE_SESSIONS);
  }

  async function candidatosConversas(candidates, labels, laterais, nativosLateral) {
    let rels = [];
    try {
      const lista = await invoke('casca_legado_listar', {pasta: 'conversations'});
      rels = Array.isArray(lista) ? lista : [];
    } catch {
      rels = [];
    }
    for (const rel of rels) {
      if (typeof rel !== 'string' || rel.split('/').length !== 2) continue;
      const base = rel.split('/').pop() || '';
      if (!NATIVE_RE.test(base)) continue;
      const file = juntarCaminho(dirCasca(), 'conversations', base);
      if (nativosLateral.has(file)) continue;
      const stats = await estatisticaArquivo(file);
      if (!stats || !stats.isFile) continue;
      const record = await lerDescritorConversa(base);
      if (!record) continue;
      const courseId = text(record.courseId, 200);
      const one = {
        file,
        kind: 'claude',
        source: 'conversa',
        libraryCourseId: courseId,
        scope: courseId === FREE || !courseId ? 'runtime' : 'course',
        courseId,
        engine: base.startsWith('claude-') ? 'claude' : 'opencode',
        title: text(record.preview, MAX_TITLE),
        when: whole(record.started),
        messages: Array.isArray(record.messages) ? record.messages : [],
        stats,
      };
      one.chat = labelFor(labels, file, courseId);
      candidates.push(one);
    }
  }

  async function candidatosLaterais(candidates, laterais) {
    for (const lat of laterais) {
      if (!plain(lat) || typeof lat.id !== 'string' || !lat.id) continue;
      const fileName = typeof lat.fileName === 'string' && lat.fileName ? lat.fileName : `${lat.id}.json`;
      const file = juntarCaminho(dirCasca(), 'sidechats', fileName);
      const stats = await estatisticaArquivo(file);
      const courseId = text(lat.courseId, 200);
      const engine = ['pi', 'claude', 'opencode'].includes(lat.engine) ? lat.engine : 'pi';
      const natPath = typeof lat.nativePath === 'string' && lat.nativePath
        ? lat.nativePath
        : typeof lat.claude === 'string' ? lat.claude : '';
      let messages = [];
      if (engine === 'pi') {
        messages = Array.isArray(lat.messages) ? lat.messages : [];
      } else if (natPath) {
        const nativo = await lerDescritorConversa(nomeBase(natPath));
        messages = Array.isArray(nativo?.messages) ? nativo.messages : [];
      }
      const piFile = typeof lat.session === 'string' && lat.session
        ? lat.session
        : juntarCaminho(dirCasca(), 'sidechats', `${lat.id}.jsonl`);
      const fallbackFile = messages.length || engine !== 'pi' ? '' : piFile;
      const sourceFile = engine !== 'pi' ? natPath : '';
      const sigStat = sourceFile || fallbackFile
        ? await estatisticaArquivo(caminhoAbsoluto(sourceFile || fallbackFile))
        : null;
      candidates.push({
        file,
        kind: 'sidechat',
        source: 'lateral',
        scope: courseId === FREE || !courseId ? 'runtime' : 'course',
        courseId,
        title: '',
        when: whole(lat.updatedAt) || whole(lat.createdAt),
        messages: messages.length ? messages : null,
        fallbackFile,
        sourceSig: sigStat ? `${Math.round(sigStat.mtimeMs)}:${sigStat.size}:` : '',
        engine,
        stats: stats || {mtimeMs: 0, size: 1, isFile: true},
      });
    }
  }

  async function candidatosArquivos(candidates) {
    const arquivos = [
      ['review.json', 'review', 'caderno', 'review.json'],
      ['pdf-notes.json', 'notes', 'nota', 'pdf-notes.json'],
    ];
    for (const [nome, kind, source, arquivo] of arquivos) {
      const texto = await lerEstudo(nome);
      if (texto === null) continue;
      let store = null;
      try {
        store = JSON.parse(texto);
        if (!plain(store)) store = null;
      } catch {
        store = null;
      }
      candidates.push({
        file: juntarCaminho(dirCasca(), arquivo),
        kind,
        source,
        scope: 'runtime',
        courseId: '',
        title: '',
        when: 0,
        virtual: true,
        store,
        sigExtra: sha1Hex(texto),
      });
    }
  }

  async function candidatosLivres(candidates, labels, registros = null) {
    const livres = (registros || await lerRegistrosLivres())
      .filter((r) => plain(r) && FREE_ID_RE.test(String(r.id || '')));
    for (const record of livres) {
      const m = Array.isArray(record.materials) ? record.materials : [];
      const materials = m
        .map((mat) => ({name: text(mat?.name, 200), path: text(mat?.path, 4096)}))
        .filter((mat) => mat.name && mat.path);
      const sigMaterial = m.map((mat) => text(mat?.name, 200));
      candidates.push({
        file: juntarCaminho(dirCasca(), 'free', record.id, 'workspace.json'),
        kind: 'free',
        source: 'livre',
        scope: 'free',
        courseId: FREE,
        chat: record.nativePath ? labelFor(labels, caminhoAbsoluto(record.nativePath), FREE) : null,
        title: text(record.title, MAX_TITLE),
        when: Date.parse(record.updatedAt) || 0,
        sessionId: record.id,
        materials,
        record: {...record, materials: m},
        virtual: true,
        sigExtra: sha1Hex(JSON.stringify([record.title, record.draft, sigMaterial])),
      });
      for (const mat of m) {
        const file = text(mat?.path, 4096);
        if (!file || !PDF_RE.test(file)) continue;
        const stats = await estatisticaArquivo(file);
        if (!stats || !stats.isFile) continue;
        candidates.push({
          file: resolverCaminho(file),
          kind: 'pdf',
          source: 'pdf',
          scope: 'free',
          courseId: FREE,
          courseName: '',
          title: text(mat?.name, MAX_TITLE),
          when: 0,
          materialName: text(mat?.name, 200),
          sessionId: record.id,
          stats,
        });
      }
    }
  }

  async function candidatosMaterias(candidates, courses) {
    for (const course of courses) {
      const pdfs = (await lerBiblioteca(course)).filter((p) => plain(p) && p.name && p.path);
      const names = pdfs
        .map((pdf) => ({
          name: text(pdf.name, 200),
          path: text(pdf.path, 4096),
          relativePath: caminhoRelativo(course.path, pdf.path).split(/[\\/]/).join('/'),
        }))
        .filter((p) => p.name && p.path);
      candidates.push({
        file: `course:${course.id}`,
        kind: 'material',
        source: 'materia',
        scope: 'course',
        courseId: course.id,
        courseName: course.name,
        title: course.name,
        when: 0,
        names,
      });
      for (const pdf of pdfs) {
        candidates.push({
          file: resolverCaminho(String(pdf.path)),
          kind: 'pdf',
          source: 'pdf',
          scope: 'course',
          courseId: course.id,
          courseName: course.name,
          title: text(pdf.name, MAX_TITLE),
          when: 0,
          materialName: text(pdf.name, 200),
        });
      }
    }
  }

  async function gather(courses) {
    const state = await lerEstadoDesk();
    const livres = await lerRegistrosLivres();
    const labels = await carregarRotulos();
    const laterais = await registrosLaterais();
    const nativosLateral = new Set();
    const candidates = [];
    for (const lat of laterais) {
      const nat = typeof lat?.nativePath === 'string'
        ? lat.nativePath
        : typeof lat?.claude === 'string' ? lat.claude : '';
      if (nat) nativosLateral.add(caminhoAbsoluto(nat));
    }
    for (const one of await candidatosPi(state, livres)) {
      one.chat = labelFor(labels, one.file, one.scope === 'free' ? FREE : one.courseId);
      candidates.push(one);
    }
    await candidatosConversas(candidates, labels, laterais, nativosLateral);
    await candidatosLaterais(candidates, laterais);
    await candidatosArquivos(candidates);
    await candidatosLivres(candidates, labels, livres);
    await candidatosMaterias(candidates, courses);
    return {candidates};
  }

  return {carregarRotulos, labelFor, chatFields, cursosParaBusca, gather};
}
