// @ts-check
/* Busca de estudos — texto, caminhos e hashes fiéis à 1.5.3
   (`search-text.cjs:12-126`). Tudo fica dentro da fábrica para não colidir
   com outros módulos embutidos no mesmo bloco clássico da casca. */

/**
 * Cria os auxiliares de dobra/casamento/trecho, caminhos nativos e leitura.
 * @param {{invoke: (comando: string, args?: Record<string, unknown>) => Promise<any>,
 *   nucleos: Record<string, any>,
 *   deps?: Record<string, any>,
 *   sha1Hex: (texto: string) => string}} opts
 * @returns {Record<string, any>}
 */
export function criarBuscaTextoCaminhos(opts) {
  const {invoke, nucleos, sha1Hex} = opts;
  const deps = opts.deps || {};
  const core = nucleos?.studysearch || {};
  const MAX_DOCS = 400;
  const MAX_DOC_CHARS = 4000;
  const MAX_PDF_PAGES = 400;
  const MAX_TITLE = 160;
  const MAX_INDEX_BYTES = 24 * 1024 * 1024;
  const MAX_FILE_BYTES = 8 * 1024 * 1024;
  const MARK = /[\u0300-\u036f]/g;

  const plain = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
  const text = (v, max = 4096) => (typeof v === 'string' ? v.slice(0, max) : '');
  const whole = (v) => {
    const n = Number(v);
    return Number.isFinite(n) ? Math.trunc(n) : 0;
  };
  const clip = (v) => String(v ?? '').slice(0, MAX_DOC_CHARS);

  const rawDir = () => String(typeof deps.dirCasca === 'function' ? deps.dirCasca() : '');
  const sep = () => {
    const r = rawDir();
    return r.includes('\\') && !r.includes('/') ? '\\' : '/';
  };

  /** Resolve `.`/`..` preservando o separador nativo da pasta da casca. */
  function resolverCaminho(raw) {
    const cru = String(raw || '').replace(/\\/g, '/');
    let drive = '';
    let resto = cru;
    if (/^[A-Za-z]:/.test(cru)) {
      drive = cru.slice(0, 2);
      resto = cru.slice(2);
      if (!resto.startsWith('/')) resto = '/' + resto;
    }
    const abs = !!drive || cru.startsWith('/');
    const partes = [];
    for (const seg of resto.split('/')) {
      if (!seg || seg === '.') continue;
      if (seg === '..') {
        if (partes.length && partes[partes.length - 1] !== '..') partes.pop();
        else if (!abs) partes.push('..');
        continue;
      }
      partes.push(seg);
    }
    const s = sep();
    return drive ? drive + s + partes.join(s) : (abs ? s : '') + partes.join(s);
  }

  const dirCasca = () => resolverCaminho(rawDir());

  function caminhoAbsoluto(file) {
    const cru = String(file || '');
    if (cru.startsWith('/') || /^[A-Za-z]:[\\/]/.test(cru)) return resolverCaminho(cru);
    return resolverCaminho(`${rawDir().replace(/[\\/]+$/, '')}/${cru}`);
  }

  const juntarCaminho = (...partes) => resolverCaminho(partes.map((p) => String(p || '')).join('/'));
  const nomeBase = (file) => String(file || '').replace(/\\/g, '/').split('/').pop() || '';

  function caminhoRelativo(base, file) {
    const s = sep();
    const div = (v) => resolverCaminho(v).split(/[\\/]/).filter(Boolean);
    const b = div(base);
    const f = div(file);
    let i = 0;
    while (i < b.length && i < f.length && b[i] === f[i]) i++;
    return [...b.slice(i).map(() => '..'), ...f.slice(i)].join(s);
  }

  const chaveArquivo = (file) => sha1Hex(resolverCaminho(file)).slice(0, 20);
  const chaveMaterial = (courseId, name) => sha1Hex(`${courseId}\u0000${name}`).slice(0, 20);
  const chaveRevisao = (courseId, question, file, page) =>
    sha1Hex(`${courseId}\u0000${question}\u0000${file}\u0000${page}`).slice(0, 20);

  async function sha256Hex(value) {
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(String(value)));
    return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
  }

  /** Dobra por code point com mapa UTF-16 para recortar no texto original. */
  function foldText(source) {
    const input = String(source ?? '');
    const map = [];
    let folded = '';
    let index = 0;
    for (const ch of input) {
      const piece = ch.normalize('NFD').replace(MARK, '').toLowerCase().normalize('NFD').replace(MARK, '');
      for (let i = 0; i < piece.length; i++) {
        folded += piece[i];
        map.push(index);
      }
      index += ch.length;
    }
    return {folded, map};
  }

  const fold = (source) => foldText(source).folded;
  const isHigh = (c) => c >= 0xd800 && c <= 0xdbff;
  const isLow = (c) => c >= 0xdc00 && c <= 0xdfff;

  function snippetOf(source, start, end) {
    const input = String(source ?? '');
    const len = input.length;
    const matchLen = Math.max(0, end - start);
    const budget = Math.max(0, Number(core.maxSnippetChars?.() ?? 160) - matchLen);
    const before = Math.min(48, Math.floor(budget / 2));
    const after = Math.max(0, budget - before);
    let from = Math.max(0, start - before);
    let to = Math.min(len, end + after);
    if (from > 0 && from < len && isLow(input.charCodeAt(from)) && isHigh(input.charCodeAt(from - 1))) from -= 1;
    if (to > 0 && to < len && isHigh(input.charCodeAt(to - 1)) && isLow(input.charCodeAt(to))) to += 1;
    const body = input.slice(from, to).replace(/\s+/g, ' ').trim() || input.slice(start, end);
    if (core.clipText) return core.clipText(from > 0, to < len, body);
    return `${from > 0 ? '…' : ''}${body}${to < len ? '…' : ''}`;
  }

  function findMatches(source, needle, limit) {
    const input = String(source ?? '');
    if (!input || !needle) return [];
    const {folded, map} = foldText(input);
    const out = [];
    let at = 0;
    while ((at = folded.indexOf(needle, at)) !== -1) {
      const start = map[at];
      if (start == null) break;
      let end = at + needle.length < map.length ? map[at + needle.length] : input.length;
      if (end <= start) end = start + ((input.codePointAt(start) || 0) > 0xffff ? 2 : 1);
      if (end > input.length) end = input.length;
      out.push({
        index: start,
        snippet: snippetOf(input, start, end),
        startHit: at === 0,
        wordHit: at === 0 || !/[a-z0-9]/.test(folded[at - 1] || ''),
      });
      if (out.length >= limit) break;
      at += Math.max(1, needle.length);
    }
    return out;
  }

  function clampLimit(value) {
    const n = Math.floor(Number(value));
    const invalid = !Number.isFinite(n) || n < 1;
    const over = n > Number(core.maxLimit?.() ?? 50);
    const capped = Number.isFinite(n) ? Math.max(0, n) : 0;
    if (core.clampLimit) return Number(core.clampLimit(invalid, over, capped));
    return invalid ? 30 : over ? 50 : n;
  }

  async function estatisticaArquivo(file) {
    try {
      const st = typeof deps.estatistica === 'function'
        ? await deps.estatistica(file)
        : await invoke('casca_stat_simples', {caminho: file});
      if (!st) return null;
      return {
        mtimeMs: whole(st.mtimeMs ?? st.mtime_ms),
        size: whole(st.size ?? st.tamanho),
        isFile: st.isFile !== false && st.ehArquivo !== false,
      };
    } catch {
      return null;
    }
  }

  async function lerEstudo(nome) {
    try {
      const t = await invoke('casca_estudo_ler', {nome});
      return typeof t === 'string' ? t : null;
    } catch {
      return null;
    }
  }

  async function lerLegado(rel) {
    try {
      const t = await invoke('casca_legado_ler', {relativo: rel});
      return typeof t === 'string' ? t : null;
    } catch {
      return null;
    }
  }

  async function lerConversa(nome) {
    try {
      const t = await invoke('casca_conversa_ler', {nome});
      return typeof t === 'string' ? t : null;
    } catch {
      return null;
    }
  }

  return {
    MAX_DOCS,
    MAX_DOC_CHARS,
    MAX_PDF_PAGES,
    MAX_TITLE,
    MAX_INDEX_BYTES,
    MAX_FILE_BYTES,
    plain,
    text,
    whole,
    clip,
    dirCasca,
    resolverCaminho,
    caminhoAbsoluto,
    juntarCaminho,
    nomeBase,
    caminhoRelativo,
    chaveArquivo,
    chaveMaterial,
    chaveRevisao,
    sha1Hex,
    sha256Hex,
    foldText,
    fold,
    snippetOf,
    findMatches,
    clampLimit,
    estatisticaArquivo,
    lerEstudo,
    lerLegado,
    lerConversa,
  };
}
