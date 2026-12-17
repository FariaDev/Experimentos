// @ts-check
/* Projeção canônica dos dados que os presets e roteiros semeiam além das
   lojas já cobertas no núcleo: study/.xopp, pdfs/PDF, exam-rounds, pending
   (caderno pós-gesto) e os binários .xopp/.pdf sob a raiz. Os dois layouts
   (fiel e porte) convergem para a mesma forma: JSON canônico é o do hash;
   binário entra por nome + sha256 dos bytes; caminho absoluto não entra. */
import {createHash} from 'node:crypto';
import {existsSync, readdirSync, readFileSync, statSync} from 'node:fs';
import path from 'node:path';

function lerJson(caminho) {
  if (!existsSync(caminho)) return null;
  try { return JSON.parse(readFileSync(caminho, 'utf8')); } catch { return {__ilegivel: true}; }
}

function sha256Bytes(bytes) {
  return createHash('sha256').update(bytes).digest('hex');
}

function hashArquivo(caminho) {
  try {
    if (!existsSync(caminho) || !statSync(caminho).isFile()) return null;
    return sha256Bytes(readFileSync(caminho));
  } catch { return null; }
}

/** Identidade canônica de um binário: nome do arquivo + sha256 dos bytes (null se ausente). */
function referenciaBinaria(caminho) {
  if (typeof caminho !== 'string' || caminho.trim() === '') return null;
  const limpo = caminho.trim();
  return {nome: path.basename(limpo), sha256: hashArquivo(limpo)};
}

function textoEstavel(valor) {
  if (valor === null || typeof valor !== 'object') return JSON.stringify(valor);
  if (Array.isArray(valor)) return `[${valor.map(textoEstavel).join(',')}]`;
  const chaves = Object.keys(valor).filter((chave) => valor[chave] !== undefined).sort();
  return `{${chaves.map((chave) => `${JSON.stringify(chave)}:${textoEstavel(valor[chave])}`).join(',')}}`;
}

function ordenarRegistros(registros) {
  return registros.sort((a, b) => textoEstavel(a).localeCompare(textoEstavel(b)));
}

function normalizarEstudo(study) {
  if (!study || typeof study !== 'object' || Array.isArray(study)) return null;
  const title = typeof study.title === 'string' ? study.title.trim() : '';
  const xopp = typeof study.xopp === 'string' && study.xopp.trim() !== '' ? referenciaBinaria(study.xopp) : null;
  return {title, xopp};
}

/** Fiel lê o estudo de courseStates[cid].study (desk.json); top-level é legado. */
export function projetarEstudoFiel(desk, cursoId) {
  const doCurso = normalizarEstudo(desk?.courseStates?.[cursoId]?.study);
  const daRaiz = normalizarEstudo(desk?.study);
  if (doCurso && daRaiz && textoEstavel(doCurso) !== textoEstavel(daRaiz)) return {principal: doCurso, divergente: daRaiz};
  return doCurso ?? daRaiz;
}

export function projetarEstudoPorte(estado) {
  return normalizarEstudo(estado?.study);
}

function normalizarPdfs(pdfs) {
  const lista = Array.isArray(pdfs) ? pdfs : [];
  const saida = [];
  for (const entrada of lista) {
    if (!entrada || typeof entrada !== 'object' || typeof entrada.path !== 'string' || entrada.path.trim() === '') continue;
    const numero = (valor, padrao) => (valor !== undefined && valor !== null && Number.isFinite(Number(valor)) ? Number(valor) : padrao);
    saida.push({
      arquivo: referenciaBinaria(entrada.path),
      page: numero(entrada.page, 1),
      zoom: numero(entrada.zoom, 1),
      rotation: numero(entrada.rotation, 0),
      scrollX: numero(entrada.scrollX, 0),
      scrollY: numero(entrada.scrollY, 0),
      invert: entrada.invert === true,
      minimized: entrada.minimized === true,
    });
  }
  return saida;
}

/** Fiel persiste os PDFs em courseStates[cid].pdfs; presets legados usam desk.pdfs. */
export function projetarPdfsFiel(desk, cursoId) {
  const doCurso = desk?.courseStates?.[cursoId]?.pdfs;
  if (Array.isArray(doCurso)) return normalizarPdfs(doCurso);
  return normalizarPdfs(desk?.pdfs);
}

export function projetarPdfsPorte(estado) {
  return normalizarPdfs(estado?.pdfs);
}

function registrosDeRodada(bruto) {
  if (!bruto || typeof bruto !== 'object' || Array.isArray(bruto)) return [];
  if (typeof bruto.phase === 'string') return [bruto];
  return Object.entries(bruto).filter(([chave]) => chave !== '__proto__')
    .map(([, valor]) => valor).filter((valor) => valor && typeof valor === 'object' && !Array.isArray(valor));
}

/** Fiel: `exam-rounds/<sha256([curso, sessão])>.json` (um arquivo por rodada). */
export function projetarExamRoundsFiel(raiz) {
  const dir = path.join(raiz, 'exam-rounds');
  if (!existsSync(dir) || !statSync(dir).isDirectory()) return null;
  const arquivos = readdirSync(dir, {withFileTypes: true}).filter((entrada) => entrada.isFile() && entrada.name.endsWith('.json'))
    .map((entrada) => entrada.name).sort();
  if (!arquivos.length) return null;
  const registros = arquivos.map((nome) => lerJson(path.join(dir, nome)))
    .filter((valor) => valor && typeof valor === 'object' && !Array.isArray(valor));
  if (!registros.length) return null;
  return ordenarRegistros(registros);
}

/** Porte: `estudo/exam-rounds.json` (mapa por curso/sessão ou registro único legado). */
export function projetarExamRoundsPorte(raiz) {
  const bruto = lerJson(path.join(raiz, 'estudo', 'exam-rounds.json'));
  if (bruto === null) return null;
  const registros = registrosDeRodada(bruto);
  if (!registros.length) return null;
  return ordenarRegistros(registros);
}

function normalizarNotebookPending(notebook) {
  const origem = notebook && typeof notebook === 'object' ? notebook : {};
  const caminho = typeof origem.caminho === 'string' ? origem.caminho : '';
  const saida = {
    arquivo: referenciaBinaria(caminho),
    nome: typeof origem.nome === 'string' ? origem.nome : '',
    pagina: Number.isFinite(Number(origem.pagina)) ? Number(origem.pagina) : 0,
  };
  if (typeof origem.thumb === 'string') saida.thumb = origem.thumb;
  if (origem.recorte !== undefined) saida.recorte = origem.recorte;
  return saida;
}

function normalizarPdfPending(pdf) {
  const origem = pdf && typeof pdf === 'object' ? pdf : {};
  return {
    arquivo: referenciaBinaria(typeof origem.path === 'string' ? origem.path : ''),
    nome: typeof origem.name === 'string' ? origem.name : '',
    pages: Number.isFinite(Number(origem.pages)) ? Number(origem.pages) : 0,
  };
}

function normalizarRefPending(ref) {
  const origem = ref && typeof ref === 'object' ? ref : {};
  return {
    arquivo: referenciaBinaria(typeof origem.path === 'string' ? origem.path : ''),
    page: Number.isFinite(Number(origem.page)) ? Number(origem.page) : 0,
  };
}

function normalizarItemPending(item) {
  if (!item || typeof item !== 'object' || Array.isArray(item)) return item;
  const saida = {...item};
  if (Array.isArray(item.refs)) saida.refs = item.refs.map(normalizarRefPending);
  if (Array.isArray(item.pdfs)) saida.pdfs = item.pdfs.map(normalizarPdfPending);
  if (Array.isArray(item.notebooks)) saida.notebooks = item.notebooks.map(normalizarNotebookPending);
  return saida;
}

function normalizarEntradaPending(entrada) {
  const origem = entrada && typeof entrada === 'object' ? entrada : {};
  return {
    items: Array.isArray(origem.items) ? origem.items.map(normalizarItemPending) : [],
    attachments: Array.isArray(origem.attachments) ? origem.attachments : [],
    pdfs: Array.isArray(origem.pdfs) ? origem.pdfs.map(normalizarPdfPending) : [],
    notebooks: Array.isArray(origem.notebooks) ? origem.notebooks.map(normalizarNotebookPending) : [],
    held: origem.held === true,
  };
}

/** `pending.json` (raiz nos dois layouts): a chave é o caminho da sessão, então sai da projeção. */
export function projetarPending(raiz) {
  const bruto = lerJson(path.join(raiz, 'pending.json'));
  if (!bruto || typeof bruto !== 'object' || Array.isArray(bruto)) return null;
  const entradas = Object.entries(bruto).filter(([chave]) => chave !== '__proto__')
    .map(([, valor]) => normalizarEntradaPending(valor));
  if (!entradas.length) return null;
  return ordenarRegistros(entradas);
}

function listarArquivosBinarios(raiz, extensao) {
  const encontrados = [];
  const pilha = [raiz];
  while (pilha.length) {
    const atual = pilha.pop();
    let entradas = [];
    try { entradas = readdirSync(atual, {withFileTypes: true}); } catch { continue; }
    for (const entrada of entradas) {
      const abs = path.join(atual, entrada.name);
      if (entrada.isDirectory()) pilha.push(abs);
      else if (entrada.isFile() && entrada.name.toLowerCase().endsWith(extensao)) {
        encontrados.push({nome: entrada.name, sha256: hashArquivo(abs)});
      }
    }
  }
  return encontrados.sort((a, b) => a.nome.localeCompare(b.nome) || String(a.sha256).localeCompare(String(b.sha256)));
}

export function projetarArquivosXopp(raiz) {
  return listarArquivosBinarios(raiz, '.xopp');
}

export function projetarArquivosPdf(raiz) {
  return listarArquivosBinarios(raiz, '.pdf');
}

function normalizarCartao(cartao) {
  if (!cartao || typeof cartao !== 'object' || Array.isArray(cartao)) return cartao;
  const {session: _session, ...resto} = cartao;
  return resto;
}

function ordenarCartoes(cartoes) {
  return cartoes.map(normalizarCartao).sort((a, b) => textoEstavel(a).localeCompare(textoEstavel(b)));
}

function cartoesDe(bruto) {
  if (Array.isArray(bruto)) return bruto;
  if (bruto && typeof bruto === 'object' && Array.isArray(bruto.cards)) return bruto.cards;
  return [];
}

/** Fiel: um arquivo por sessão em `cards/<hash>.json` (legado: `cards.json` na raiz). */
export function projetarCardsFiel(raiz) {
  const dir = path.join(raiz, 'cards');
  let cartoes = [];
  if (existsSync(dir) && statSync(dir).isDirectory()) {
    for (const entrada of readdirSync(dir, {withFileTypes: true}).filter((e) => e.isFile() && e.name.endsWith('.json')).sort((a, b) => a.name.localeCompare(b.name))) {
      cartoes.push(...cartoesDe(lerJson(path.join(dir, entrada.name))));
    }
  } else {
    cartoes = cartoesDe(lerJson(path.join(raiz, 'cards.json')));
  }
  return cartoes.length ? ordenarCartoes(cartoes) : null;
}

/** Porte: `estudo/cards.json` com `sessions[chave].cards` (ou `cards`/array legado). */
export function projetarCardsPorte(raiz) {
  const bruto = lerJson(path.join(raiz, 'estudo', 'cards.json'));
  if (!bruto || typeof bruto !== 'object' || Array.isArray(bruto)) return null;
  let cartoes = [];
  if (bruto.sessions && typeof bruto.sessions === 'object' && !Array.isArray(bruto.sessions)) {
    for (const entrada of Object.values(bruto.sessions)) cartoes.push(...cartoesDe(entrada));
  } else {
    cartoes = cartoesDe(bruto);
  }
  return cartoes.length ? ordenarCartoes(cartoes) : null;
}

function itensChatLibrary(bruto) {
  if (!bruto || typeof bruto !== 'object' || Array.isArray(bruto)) return null;
  const itens = bruto.items;
  if (!itens || typeof itens !== 'object' || Array.isArray(itens)) return null;
  const valores = Object.values(itens).map((item) => {
    const origem = item && typeof item === 'object' ? item : {};
    return {title: typeof origem.title === 'string' ? origem.title : '', topic: typeof origem.topic === 'string' ? origem.topic : '', favorite: origem.favorite === true};
  });
  return valores.length ? valores.sort((a, b) => textoEstavel(a).localeCompare(textoEstavel(b))) : null;
}

/** `chat-library.json` (raiz na fiel, `estudo/` no porte): chave é sessão, então só os rótulos canônicos entram. */
export function projetarChatLibraryFiel(raiz) {
  return itensChatLibrary(lerJson(path.join(raiz, 'chat-library.json')));
}

export function projetarChatLibraryPorte(raiz) {
  return itensChatLibrary(lerJson(path.join(raiz, 'estudo', 'chat-library.json')));
}
