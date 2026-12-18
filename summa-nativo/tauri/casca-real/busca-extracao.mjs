// @ts-check
/* Busca de estudos — extração de documentos por fonte fiel à 1.5.3
   (`search-extract.cjs:12-233`): falas, Caderno, anotações, Livre, materiais
   e PDFs. */

/**
 * Cria o extrator de candidatos da busca de estudos.
 * @param {{caminhos: Record<string, any>,
 *   deps: Record<string, any>,
 *   normalizarNotas?: (itens: unknown[]) => any[],
 *   chatFields: (chat: Record<string, any> | null) => Record<string, any>}} entrada
 * @returns {{extractCandidate: Function}}
 */
export function criarBuscaExtracao({caminhos, deps, normalizarNotas, chatFields}) {
  const {
    MAX_DOCS,
    MAX_DOC_CHARS,
    MAX_PDF_PAGES,
    MAX_TITLE,
    plain,
    text,
    whole,
    clip,
    dirCasca,
    nomeBase,
    caminhoRelativo,
    chaveMaterial,
    chaveRevisao,
    lerLegado,
  } = caminhos;
  const CONTEXT_END = '\n[Fim do contexto do chat lateral]\n\n';

  function firstUserTitle(docs) {
    for (const doc of docs) {
      if (doc.role === 'user' && doc.text.trim()) {
        return doc.text.replace(/\s+/g, ' ').trim().slice(0, MAX_TITLE);
      }
    }
    return '';
  }

  function parsePiLine(line) {
    if (typeof line !== 'string' || !line.trim() || line.indexOf('"message"') === -1) return null;
    let entry;
    try {
      entry = JSON.parse(line);
    } catch {
      return null;
    }
    if (!plain(entry)) return null;
    const message = plain(entry.message) ? entry.message : entry;
    if (!plain(message)) return null;
    if (entry.type !== undefined && entry.type !== 'message' && !plain(entry.message)) return null;
    const role = message.role === 'user' ? 'user' : message.role === 'assistant' ? 'assistant' : '';
    if (!role) return null;
    let body = '';
    if (typeof message.content === 'string') {
      body = message.content;
    } else if (Array.isArray(message.content)) {
      for (const part of message.content) {
        if (plain(part) && part.type === 'text' && typeof part.text === 'string') {
          body += (body ? '\n' : '') + part.text;
        }
      }
    }
    if (!body.trim()) return null;
    const when = whole(message.timestamp) || Date.parse(entry.timestamp) || 0;
    return {role, text: body, when: Number.isFinite(when) ? when : 0};
  }

  function stripContextEnvelope(body) {
    if (!body.startsWith('[Contexto do chat lateral]')) return body;
    const at = body.indexOf(CONTEXT_END);
    return at === -1 ? body : body.slice(at + CONTEXT_END.length);
  }

  function docsFromMessages(messages, when = 0) {
    const list = Array.isArray(messages) ? messages : [];
    const docs = [];
    let partial = list.length > MAX_DOCS;
    for (let index = 0; index < list.length && index < MAX_DOCS; index++) {
      const message = list[index];
      if (!plain(message)) continue;
      const role = message.role === 'user' ? 'user' : message.role === 'assistant' ? 'assistant' : '';
      if (!role) continue;
      let body = '';
      if (typeof message.content === 'string') {
        body = message.content;
      } else if (Array.isArray(message.content)) {
        for (const part of message.content) {
          if (plain(part) && part.type === 'text' && typeof part.text === 'string') {
            body += (body ? '\n' : '') + part.text;
          }
        }
      }
      if (!body.trim()) continue;
      if (role === 'user') body = stripContextEnvelope(body);
      if (body.length > MAX_DOC_CHARS) partial = true;
      docs.push({
        i: docs.length,
        role,
        text: body.slice(0, MAX_DOC_CHARS),
        when: whole(message.timestamp) || when,
      });
    }
    return {docs, partial};
  }

  function extractPiText(raw, candidate) {
    if (raw === null) return {docs: [], partial: false};
    const docs = [];
    const lines = raw.split('\n');
    let partial = lines.length > 20000;
    for (let index = 0; index < lines.length && index < 20000; index++) {
      const message = parsePiLine(lines[index]);
      if (!message) continue;
      if (docs.length >= MAX_DOCS) {
        partial = true;
        break;
      }
      if (message.text.length > MAX_DOC_CHARS) partial = true;
      const body = message.role === 'user' ? stripContextEnvelope(message.text) : message.text;
      docs.push({
        i: docs.length,
        role: message.role,
        text: clip(body),
        when: message.when || candidate.when || 0,
      });
    }
    return {docs, partial};
  }

  async function lerTextoPdf(file, candidate) {
    if (typeof deps.lerTextoPdf === 'function') return deps.lerTextoPdf(file, candidate);
    if (typeof deps.pdfText === 'function') return deps.pdfText(file, candidate);
    throw Error('pdf');
  }

  async function lerTextoPi(file) {
    if (typeof deps.lerArquivoPi === 'function') return deps.lerArquivoPi(file);
    const rel = caminhoRelativo(dirCasca(), file).split(/[\\/]/).join('/');
    if (!rel || rel.startsWith('..') || rel.startsWith('/') || /^[A-Za-z]:/.test(rel)) return null;
    return await lerLegado(rel);
  }

  /* `extractPi` fiel (`search-extract.cjs:26-44`): sem tirar o envelope de
     contexto (o lateral é que tira), com os mesmos tetos de linhas/falas. */
  async function extrairPi(candidate) {
    const raw = await lerTextoPi(candidate.file);
    if (raw === null) throw new Error('Não foi possível ler o arquivo da conversa.');
    const docs = [];
    let partial = false;
    const lines = raw.split('\n');
    if (lines.length > 20000) partial = true;
    for (let index = 0; index < lines.length && index < 20000; index++) {
      const message = parsePiLine(lines[index]);
      if (!message) continue;
      if (docs.length >= MAX_DOCS) {
        partial = true;
        break;
      }
      if (message.text.length > MAX_DOC_CHARS) partial = true;
      docs.push({
        i: docs.length,
        role: message.role,
        text: clip(message.text),
        when: message.when || candidate.when || 0,
      });
    }
    return {
      title: candidate.chat?.title || candidate.title || firstUserTitle(docs),
      docs,
      partial,
      ...chatFields(candidate.chat),
    };
  }

  async function extrairClaude(candidate) {
    const {docs, partial} = docsFromMessages(candidate.messages || [], candidate.when || 0);
    return {
      title: candidate.chat?.title || candidate.title || firstUserTitle(docs),
      docs,
      partial,
      ...chatFields(candidate.chat),
    };
  }

  async function extrairSidechat(candidate) {
    if (candidate.messages) {
      const {docs, partial} = docsFromMessages(candidate.messages, candidate.when);
      return {title: candidate.title || firstUserTitle(docs), docs, partial};
    }
    const rel = candidate.fallbackFile
      ? caminhoRelativo(dirCasca(), candidate.fallbackFile).split(/[\\/]/).join('/')
      : '';
    const raw = rel ? await lerLegado(rel) : null;
    const r = extractPiText(raw, candidate);
    return {title: candidate.title || firstUserTitle(r.docs), docs: r.docs, partial: r.partial};
  }

  async function extrairReview(candidate) {
    const docs = [];
    let partial = false;
    for (const [courseId, items] of Object.entries(candidate.store || {})) {
      if (!Array.isArray(items)) continue;
      for (const item of items) {
        if (!plain(item)) continue;
        const question = text(item.question, 400);
        const attempt = text(item.attempt, 400);
        const difficulty = text(item.difficulty, 240);
        const ref = plain(item.ref) ? item.ref : {};
        const page = Math.max(1, whole(ref.page));
        const file = text(ref.path, 4096);
        const name = text(ref.name, 200);
        const body = [question, attempt, difficulty].filter((part) => part.trim()).join('\n') || name;
        if (!body.trim()) continue;
        if (docs.length >= MAX_DOCS) {
          partial = true;
          break;
        }
        docs.push({
          i: docs.length,
          role: '',
          text: clip(body),
          title: clip(question || name),
          page,
          when: 0,
          courseId,
          reviewId: chaveRevisao(courseId, question, file, page),
          materialName: name,
        });
      }
      if (partial) break;
    }
    return {title: candidate.title || '', docs, partial};
  }

  async function extrairNotes(candidate) {
    const docs = [];
    let partial = false;
    for (const [scope, items] of Object.entries(candidate.store || {})) {
      const lista = normalizarNotas ? normalizarNotas(items) : Array.isArray(items) ? items : [];
      for (const one of lista) {
        if (!plain(one) || !one.id) continue;
        const ref = plain(one.ref) ? one.ref : {};
        const body = [ref.name, one.quote, one.note]
          .filter((part) => String(part || '').trim())
          .join('\n');
        if (!body.trim()) continue;
        if (docs.length >= MAX_DOCS) {
          partial = true;
          break;
        }
        docs.push({
          i: docs.length,
          role: '',
          text: clip(body),
          title: clip(one.note || one.quote || ref.name),
          page: whole(ref.page),
          when: whole(one.updatedAt),
          courseId: scope,
          noteId: one.id,
          materialName: text(ref.name, 200),
          materialPath: text(ref.path, 4096),
        });
      }
      if (partial) break;
    }
    return {title: candidate.title || '', docs, partial};
  }

  async function extrairFree(candidate) {
    const record = candidate.record || {};
    const docs = [];
    const title = text(record.title, MAX_TITLE);
    const draftRaw = typeof record.draft === 'string' ? record.draft : '';
    const draft = text(draftRaw, 20000);
    let partial = draftRaw.length > 20000;
    if (title || draft) {
      docs.push({
        i: 0,
        role: '',
        text: clip([title, draft].filter(Boolean).join('\n')),
        title: clip(title),
        when: candidate.when,
      });
    }
    for (const material of Array.isArray(record.materials) ? record.materials : []) {
      const name = text(material?.name, 200);
      if (!name) continue;
      if (docs.length >= MAX_DOCS) {
        partial = true;
        break;
      }
      docs.push({
        i: docs.length,
        role: '',
        text: clip(name),
        title: clip(name),
        when: candidate.when,
        materialName: name,
      });
    }
    return {
      title: candidate.chat?.title || candidate.title || text(record?.title, MAX_TITLE),
      docs,
      partial,
      ...chatFields(candidate.chat),
    };
  }

  async function extrairMaterial(candidate) {
    const docs = [];
    let partial = false;
    if (candidate.title) {
      docs.push({
        i: 0,
        role: '',
        text: clip(candidate.title),
        title: clip(candidate.title),
        when: 0,
        materialName: candidate.title,
        materialId: chaveMaterial(candidate.courseId, candidate.title),
      });
    }
    for (const pdf of candidate.names || []) {
      if (docs.length >= MAX_DOCS) {
        partial = true;
        break;
      }
      docs.push({
        i: docs.length,
        role: '',
        text: clip(pdf.name),
        title: clip(pdf.name),
        when: 0,
        materialName: pdf.name,
        materialPath: pdf.path,
        materialId: chaveMaterial(candidate.courseId, pdf.relativePath),
      });
    }
    return {title: candidate.title, docs, partial};
  }

  async function extrairPdf(candidate) {
    const result = await lerTextoPdf(candidate.file, candidate);
    const pages = Array.isArray(result) ? result : Array.isArray(result?.pages) ? result.pages : [];
    const docs = [];
    let partial = pages.length > MAX_PDF_PAGES;
    for (const page of pages.slice(0, MAX_PDF_PAGES)) {
      const number = Math.max(1, whole(page?.page));
      if (typeof page?.text === 'string' && page.text.length > MAX_DOC_CHARS) partial = true;
      const body = clip(page?.text);
      if (!body.trim()) continue;
      docs.push({
        i: docs.length,
        role: '',
        page: number,
        text: body,
        when: 0,
        materialName: candidate.materialName || nomeBase(candidate.file),
      });
    }
    const baseName = nomeBase(candidate.file);
    const pdfTitle = typeof result?.title === 'string' ? text(result.title, MAX_TITLE) : '';
    const aliases = [...new Set([baseName, pdfTitle].filter((v) => v && v !== candidate.title))];
    return {title: candidate.title || pdfTitle || baseName, aliases, docs, partial};
  }

  async function extractCandidate(candidate) {
    switch (candidate.kind) {
      case 'pi':
        return extrairPi(candidate);
      case 'claude':
        return extrairClaude(candidate);
      case 'sidechat':
        return extrairSidechat(candidate);
      case 'review':
        return extrairReview(candidate);
      case 'notes':
        return extrairNotes(candidate);
      case 'free':
        return extrairFree(candidate);
      case 'material':
        return extrairMaterial(candidate);
      case 'pdf':
        return extrairPdf(candidate);
      default:
        return {title: candidate.title || '', docs: []};
    }
  }

  return {extractCandidate};
}
