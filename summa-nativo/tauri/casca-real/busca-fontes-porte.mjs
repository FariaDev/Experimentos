// @ts-check
/* Busca de estudos — fontes próprias do porte que a 1.5.3 não tem: o livro
   semeado dos Livros (`md:`, `kind:'book'`) e as notas Markdown do curso
   (`nc:`, `kind:'course-note'`). Ficam isoladas neste módulo e entram na busca
   pela lista `fontesExtras`, para poderem ser retiradas sem tocar no resto. */

/**
 * Cria o plugue das fontes próprias do porte (candidatos, extração, id,
 * referência de destino e resolução).
 * @param {{caminhos: Record<string, any>,
 *   deps: Record<string, any>,
 *   opcoes: Record<string, any>,
 *   erros: Record<string, string>}} entrada
 * @returns {{nome: string, adicionarCandidatos: Function, extrair: Function,
 *   idDoHit: Function, refDoDoc: Function, resolver: Function}}
 */
export function criarFontesDoPorte({caminhos, deps, opcoes, erros}) {
  const {
    MAX_TITLE,
    plain,
    text,
    whole,
    clip,
    dirCasca,
    juntarCaminho,
    nomeBase,
    sha1Hex,
  } = caminhos;
  const FREE = 'mesa-free';

  async function adicionarCandidatos({candidates, curso}) {
    if (typeof deps.lerIndiceLivroTexto === 'function') {
      try {
        const blocos = await deps.lerIndiceLivroTexto() || [];
        for (const bloco of blocos) {
          if (!bloco?.texto) continue;
          const titulo = text(bloco.titulo, MAX_TITLE);
          candidates.push({
            file: `livro:${bloco.ref?.livroId || ''}:${bloco.pagina}:${bloco.passo || 0}`,
            kind: 'book',
            source: 'materia',
            scope: 'course',
            courseId: curso.id || '',
            courseName: curso.name || '',
            title: titulo,
            when: 0,
            bookText: String(bloco.texto),
            bookPage: whole(bloco.pagina),
            bookRef: bloco.ref || {},
            materialName: titulo,
            virtual: true,
            sigExtra: sha1Hex(JSON.stringify([bloco.titulo, bloco.pagina, bloco.texto])),
          });
        }
      } catch {
        /* índice de livro ausente não derruba a busca */
      }
    }
    const temNotas = typeof opcoes.courseNotesList === 'function' && typeof opcoes.courseNotesRead === 'function';
    if (!curso.id || curso.id === FREE || !temNotas) return;
    try {
      const notas = await opcoes.courseNotesList(curso.id) || [];
      for (const nota of notas) {
        if (!plain(nota) || !nota.rel) continue;
        let lida = null;
        try {
          lida = await opcoes.courseNotesRead({courseId: curso.id, rel: nota.rel});
        } catch {
          lida = null;
        }
        if (!lida || typeof lida.content !== 'string') continue;
        const titulo = text(lida.title || nota.title, MAX_TITLE);
        candidates.push({
          file: juntarCaminho(dirCasca(), 'notas', curso.id, nota.rel),
          kind: 'course-note',
          source: 'nota',
          scope: 'runtime',
          courseId: curso.id,
          courseName: curso.name || '',
          title: titulo,
          when: whole(lida.mtime),
          virtual: true,
          note: {
            rel: lida.rel || nota.rel,
            title: lida.title || nota.title,
            content: lida.content,
            mtime: lida.mtime,
            page: 0,
          },
          sigExtra: sha1Hex(JSON.stringify([lida.title, lida.content, lida.mtime])),
        });
      }
    } catch {
      /* notas do curso ausentes não derrubam a busca */
    }
  }

  async function extrair(candidate) {
    if (candidate.kind === 'book') {
      const ref = candidate.bookRef || {};
      const origem = `${ref.livroId || ''}\u0000${candidate.bookPage}\u0000${candidate.bookText.slice(0, 120)}`;
      const id = sha1Hex(origem).slice(0, 32);
      const title = candidate.title || nomeBase(ref.name || '');
      return {
        title,
        docs: [{
          i: 0,
          role: '',
          text: clip(candidate.bookText),
          title: clip(title),
          page: candidate.bookPage,
          when: 0,
          materialName: title,
          materialPath: 'livro',
          bookId: id,
          bookRef: candidate.bookRef,
        }],
      };
    }
    if (candidate.kind === 'course-note') {
      const note = candidate.note || {};
      const title = text(note.title, MAX_TITLE) || nomeBase(note.rel || '');
      const body = String(note.content || '');
      const origem = `${title}\u0000${Math.max(1, whole(note.page))}\u0000${body.slice(0, 120)}`;
      const id = sha1Hex(origem).slice(0, 32);
      return {
        title,
        docs: [{
          i: 0,
          role: '',
          text: clip(body),
          title: clip(title),
          when: whole(note.mtime),
          courseId: candidate.courseId,
          materialName: `${title}.md`,
          courseNoteId: `nc:${id}`,
          courseRef: {
            kind: 'curso',
            courseId: candidate.courseId,
            rel: note.rel,
            title,
          },
        }],
      };
    }
    return null;
  }

  function idDoHit(record, doc) {
    if ((record.kind === 'book' || record.kind === 'material') && doc.bookId) return `md:${doc.bookId}`;
    if (record.kind === 'course-note') return doc.courseNoteId || '';
    return '';
  }

  function refDoDoc(doc) {
    if (doc.bookRef) return {kind: 'livro', ...doc.bookRef};
    if (doc.courseRef) return doc.courseRef;
    return null;
  }

  async function resolver(id, parsed, {refs}) {
    const unknown = erros.searchUnknown || 'Resultado não reconhecido.';
    if (parsed.prefix === 'nc') {
      const ref = refs.get(id);
      if (ref?.kind === 'curso') return {ok: true, ...ref};
      const curso = opcoes.cursoAtual?.() || {};
      const temNotas = typeof opcoes.courseNotesList === 'function'
        && typeof opcoes.courseNotesRead === 'function';
      if (curso.id && temNotas) {
        try {
          const notas = await opcoes.courseNotesList(curso.id) || [];
          for (const nota of notas) {
            if (!nota?.rel) continue;
            const lida = await opcoes.courseNotesRead({courseId: curso.id, rel: nota.rel}).catch(() => null);
            if (!lida) continue;
            const title = text(lida.title || nota.title, MAX_TITLE);
            const origem = `${title}\u0000${Math.max(1, whole(lida.page))}\u0000${String(lida.content || '').slice(0, 120)}`;
            const idAtual = `nc:${sha1Hex(origem).slice(0, 32)}`;
            if (idAtual === id) {
              return {
                ok: true,
                kind: 'curso',
                courseId: curso.id,
                rel: lida.rel || nota.rel,
                title,
                page: 0,
                name: title,
              };
            }
          }
        } catch {
          /* nota ausente */
        }
      }
      return {ok: false, error: unknown};
    }
    if (parsed.prefix === 'md') {
      const ref = refs.get(id);
      return ref?.kind === 'livro' ? {ok: true, ...ref} : {ok: false, error: unknown};
    }
    return null;
  }

  return {nome: 'porte', adicionarCandidatos, extrair, idDoHit, refDoDoc, resolver};
}
