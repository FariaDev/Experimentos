// @ts-check
/* Livros da casca (Etapa B.7): estante, leitor, correções do índice, marcas,
   exercício do livro, quiz da seção, prova do capítulo e tutor do livro —
   hosts reais sobre dados isolados, fiéis aos arquivos da 1.5.3
   (`desk/livros-host.cjs`, `desk/src/livros/leitura-host.cjs`,
   `marcas-host.mts`, `exercicio-host.cjs`, `secao-quiz.cjs`,
   `prova-capitulo.cjs`, `tutor-host.cjs`).
 *
 * A forma (ajustar blocos, derivar seções, contexto do tutor, resposta do
   quiz) é a do renderer real via `ajudantes`; a decisão do núcleo vem de
   `livrosCore`. Aqui mora o I/O: arquivo do livro na pasta isolada, via
   comandos Rust da lista fechada (`casca_livro_*`), e o texto do tutor via
   `coletarTutor` (o transporte fake da B.3 — DECISÃO B.7 nº 1).

   O índice de um PDF arbitrário (o `indexar` da 1.5.3) é real: importar
   indexa os bytes via `deps.indexar` (no boot, o `ajudantes.indexarLivro`
   do renderer) e só devolve o erro nomeado quando o indexador não está
   ligado. O livro sintético semeado na primeira listagem é o caminho
   funcional da prova. */

/** @type {any} */
const FRASES = [
  'Seja f uma funcao continua no intervalo fechado [a, b].',
  'O teorema garante a existencia de um ponto c tal que f(c) = 0.',
  'Considere a serie de potencias centrada na origem.',
  'A matriz A e diagonalizavel se possui n autovetores independentes.',
  'Pela regra da cadeia, a derivada da composta e o produto das derivadas.',
  'O fluxo do campo atraves da superficie fechada e igual ao divergente integrado.',
  'Uma sequencia limitada e monotona converge.',
  'O determinante muda de sinal ao trocar duas linhas.',
  'A integral definida acumula a area sob a curva.',
  'O limite da sequencia eh o numero para o qual ela converge.',
  'Uma tabela organiza os proximos elementos um a um.',
  'A soma dos angulos internos do triangulo eh pi radianos.',
];

/* Capa 240x320 gerada na semente (PNG sólido em gradiente, base64). */
/* Capa 240x320 do livro sintético, codificada na semente (PNG com blocos
   zlib armazenados — sem dependência, determinística entre execuções). */
function gerarCapaPngB64() {
  const crc32 = (bytes) => {
    let crc = 0xffffffff;
    for (const b of bytes) {
      crc ^= b;
      for (let i = 0; i < 8; i++) crc = crc & 1 ? 0xedb88320 ^ (crc >>> 1) : crc >>> 1;
    }
    return (crc ^ 0xffffffff) >>> 0;
  };
  const chunk = (tipo, dados) => {
    const tipoBytes = new TextEncoder().encode(tipo);
    const total = new Uint8Array(12 + dados.length);
    const vista = new DataView(total.buffer);
    vista.setUint32(0, dados.length);
    total.set(tipoBytes, 4);
    total.set(dados, 8);
    vista.setUint32(8 + dados.length, crc32(total.subarray(4, 8 + dados.length)));
    return total;
  };
  const largura = 240;
  const altura = 320;
  const cru = new Uint8Array(altura * (1 + largura * 3));
  for (let y = 0; y < altura; y++) {
    const base = y * (1 + largura * 3);
    cru[base] = 0;
    for (let x = 0; x < largura; x++) {
      cru[base + 1 + x * 3] = 30 + Math.floor(y / 3);
      cru[base + 2 + x * 3] = 60 + Math.floor((y * 40) / altura);
      cru[base + 3 + x * 3] = 110;
    }
  }
  const zlibArmazenado = (dados) => {
    let a = 1;
    let bb = 0;
    for (const b of dados) { a = (a + b) % 65521; bb = (bb + a) % 65521; }
    const adler = bb * 65536 + a;
    const blocos = [];
    for (let i = 0; i < dados.length; i += 65535) {
      const parte = dados.subarray(i, Math.min(i + 65535, dados.length));
      const ultimo = i + parte.length >= dados.length;
      const cab = new Uint8Array(5);
      cab[0] = ultimo ? 1 : 0;
      cab[1] = parte.length & 0xff;
      cab[2] = (parte.length >> 8) & 0xff;
      const nlen = 0xffff ^ parte.length;
      cab[3] = nlen & 0xff;
      cab[4] = (nlen >> 8) & 0xff;
      blocos.push(cab, parte);
    }
    const corpo = new Uint8Array(2 + blocos.reduce((n, b) => n + b.length, 0) + 4);
    corpo.set([0x78, 0x01], 0);
    let pos = 2;
    for (const b of blocos) { corpo.set(b, pos); pos += b.length; }
    new DataView(corpo.buffer).setUint32(pos, adler >>> 0);
    return corpo;
  };
  const ihdr = new Uint8Array(13);
  const vista = new DataView(ihdr.buffer);
  vista.setUint32(0, largura);
  vista.setUint32(4, altura);
  ihdr.set([8, 2, 0, 0, 0], 8);
  const partes = [new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr), chunk('IDAT', zlibArmazenado(cru)), chunk('IEND', new Uint8Array())];
  const png = new Uint8Array(partes.reduce((n, b) => n + b.length, 0));
  let pos = 0;
  for (const b of partes) { png.set(b, pos); pos += b.length; }
  return b64DeBytes(png);
}


/** Decodifica base64 em bytes (WKWebView e Node). */
function bytesDeB64(b64) {
  if (typeof atob === 'function') {
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return bytes;
  }
  return new Uint8Array(Buffer.from(b64, 'base64'));
}

/** Codifica bytes/texto em base64. */
function b64DeBytes(bytes) {
  if (typeof btoa === 'function') {
    let bin = '';
    const passo = 0x8000;
    for (let i = 0; i < bytes.length; i += passo) {
      bin += String.fromCharCode(...bytes.subarray(i, i + passo));
    }
    return btoa(bin);
  }
  return Buffer.from(bytes).toString('base64');
}

function b64DeTexto(texto) {
  return b64DeBytes(new TextEncoder().encode(texto));
}

async function sha256Hex(bytes) {
  const resumo = await crypto.subtle.digest('SHA-256', bytes);
  return [...new Uint8Array(resumo)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

/* Identificador do arXiv (porta de `idDoArxiv`, desk/src/livros/arxiv.cjs):
   só o arXiv vira endereço — o texto colado nunca baixa outra coisa. */
const ARXIV_NOVO = /^\d{4}\.\d{4,5}(?:v\d+)?$/;
const ARXIV_VELHO = /^[a-z]+(?:-[a-z]+)*(?:\.[A-Z]{2})?\/\d{7}(?:v\d+)?$/;

/** @param {unknown} texto @returns {string|null} */
function idDoArxiv(texto) {
  let s = String(texto ?? '').trim().replace(/^arxiv:\s*/i, '');
  if (/^(?:https?:\/\/)?(?:www\.|export\.)?arxiv\.org\//i.test(s)) {
    let url;
    try { url = new URL(/^https?:\/\//i.test(s) ? s : `https://${s}`); } catch { return null; }
    const m = /^\/(?:abs|pdf|html)\/(.+?)(?:\.pdf)?\/?$/.exec(url.pathname);
    if (!m) return null;
    try { s = decodeURIComponent(m[1]); } catch { return null; }
  }
  return ARXIV_NOVO.test(s) || ARXIV_VELHO.test(s) ? s : null;
}

/** Nome do arquivo sem a última extensão (o `basename` sem `extname` do host fiel). */
function semExtensao(nome) {
  const i = nome.lastIndexOf('.');
  return i > 0 ? nome.slice(0, i) : nome;
}

const ehIdLivro = (id) => typeof id === 'string' && /^[a-f0-9]{64}$/.test(id);
const semNumero = (texto) => String(texto || '').replace(/^\s*\d+\.\d+(?:[.):])?\s*/, '').trim();
const normalizarFrase = (texto) => texto.normalize('NFKD').toLowerCase().replace(/\p{M}/gu, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

/** O índice do livro sintético (mesmas frases do PDF gerado no Rust). */
function indiceSementeLivro() {
  const blocos = [];
  for (let pagina = 1; pagina <= 12; pagina++) {
    const linhas = [0, 1, 2, 3].map((i) => ({
      texto: FRASES[(pagina * 3 + i * 5) % FRASES.length],
      caixa: [56, 700 - i * 16, 480, 12],
    }));
    blocos.push({
      pagina, passo: 1, tipo: 'texto',
      texto: linhas.map((l) => l.texto).join(' '),
      caixa: [56, 652, 480, 64], linhas,
    });
    blocos.push({pagina, passo: 2, tipo: 'figura', caixa: [120, 120 + (pagina % 5) * 30, 200, 90]});
    if (pagina === 3) {
      blocos.push({
        pagina, passo: 3, tipo: 'texto',
        texto: '1.2 Seja f(x) = x^2. Qual e o valor de f(3)?',
        caixa: [56, 560, 480, 16],
        linhas: [{texto: '1.2 Seja f(x) = x^2. Qual e o valor de f(3)?', caixa: [56, 560, 480, 12]}],
        exercicio: '1.2', exercicioId: '3:3',
      });
    }
    if (pagina === 7) {
      blocos.push({
        pagina, passo: 3, tipo: 'texto',
        texto: '2.1 Uma tabela tem 3 linhas. Quantas celulas tem se cada linha tem 4 colunas?',
        caixa: [56, 560, 480, 16],
        linhas: [{texto: '2.1 Uma tabela tem 3 linhas. Quantas celulas tem se cada linha tem 4 colunas?', caixa: [56, 560, 480, 12]}],
        exercicio: '2.1', exercicioId: '7:3',
      });
    }
  }
  return {
    versao: 2,
    titulo: 'Cálculo sintético — funções e limites',
    paginas: 12,
    secoes: [
      {titulo: 'Capítulo 1 — Funções', pagina: 1, nivel: 1},
      {titulo: 'Limites e continuidade', pagina: 2, nivel: 2},
      {titulo: 'Derivadas', pagina: 3, nivel: 2},
      {titulo: 'Capítulo 2 — Matrizes e séries', pagina: 5, nivel: 1},
      {titulo: 'Séries de potências', pagina: 6, nivel: 2},
      {titulo: 'Capítulo 3 — Integrais', pagina: 9, nivel: 1},
      {titulo: 'Respostas dos exercícios', pagina: 12, nivel: 1},
    ],
    capitulos: 3,
    blocos,
    semTexto: [],
    paginasRespostas: [12],
    origemSumario: 'titulos',
    operacoes: [],
    respostas: {
      '3:3': {texto: '2. 9', pagina: 12},
      '7:3': {texto: '2. 12', pagina: 12},
    },
  };
}

/* ---- leitura (porta de leitura-host.cjs) ---- */

const numeroClamp = (n, min, max) => Number.isSafeInteger(n) ? Math.max(min, Math.min(max, n)) : min;

function pisoLido(pagina, total, passos) {
  return pagina === 1 && total > 1 && passos.capa !== false ? (passos.get(1) || 0) : 0;
}

function zoomValido(z) {
  return typeof z === 'number' && Number.isFinite(z) && z >= 1 && z <= 3 ? Math.round(z * 100) / 100 : 1;
}

function passosPorPagina(indice) {
  const corpo = indice.blocos.some((b) => b.pagina === 1 && b.tipo === 'texto' && (b.texto || '').length >= 160);
  const passos = new Map();
  passos.capa = !corpo;
  for (const b of indice.blocos) passos.set(b.pagina, Math.max(passos.get(b.pagina) || 0, b.passo));
  return passos;
}

function normalizarLeitura(dados, total, passos) {
  const pagina = numeroClamp(dados?.pagina, 1, total);
  const pgLida = numeroClamp(dados?.leuAte?.pagina, 1, total);
  const maximo = passos.get(pgLida) || 0;
  return {
    pagina,
    leuAte: {pagina: pgLida, passo: numeroClamp(dados?.leuAte?.passo, pisoLido(pgLida, total, passos), maximo)},
    inverter: dados?.inverter === true,
    largura: dados?.largura === true,
    zoom: zoomValido(dados?.zoom),
    texto: dados?.texto === true,
    ativa: dados?.ativa !== false,
  };
}

const SINAIS_MATEMATICOS = /[∑∏∫∮√∞≈≠≤≥±∓×÷∂∇∈∉⊂⊆∪∩→⇒⇔∀∃αβγδεζηθλμνξπρσφχψω-�]/g;

/** Sinais de fórmula no texto (porta de `sinais-formula.mts`). */
function temSinaisDeFormula(texto) {
  if (typeof texto !== 'string' || !texto) return false;
  const simbolos = (texto.match(SINAIS_MATEMATICOS) || []).length;
  const iguais = (texto.match(/=/g) || []).length;
  return simbolos >= 3 || iguais >= 4 || (simbolos >= 1 && iguais >= 2);
}

/** @param {any} deps */
function criarMetodosLivros(deps) {
  const {invoke, nucleos, ajudantes} = deps;
  const livrosCore = nucleos.livros;
  const uuid = () => (typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : `r-${Date.now().toString(16)}-${Math.floor(Math.random() * 1e9).toString(16)}`);

  async function lerJsonLivro(id, nome, alternativa = null) {
    const b64 = await invoke('casca_livro_ler', {id, nome});
    if (b64 == null) return alternativa;
    try {
      return JSON.parse(new TextDecoder().decode(bytesDeB64(b64)));
    } catch {
      return alternativa;
    }
  }

  async function gravarJsonLivro(id, nome, valor) {
    await invoke('casca_livro_gravar', {id, nome, base64: b64DeTexto(`${JSON.stringify(valor)}\n`)});
  }

  async function lerIndiceBruto(id) {
    if (!ehIdLivro(id)) throw new Error('livros: id inválido');
    const indice = await lerJsonLivro(id, 'indice.json', null);
    if (!indice || typeof indice !== 'object') throw new Error('livros: índice inválido');
    return indice;
  }

  function preparar(base) {
    const derivado = ajudantes.derivarSecoes(base);
    const indice = ajudantes.derivarSecoes(ajudantes.indiceCorrigido(derivado));
    return {indice, base: derivado, total: indice.paginas, passos: passosPorPagina(indice)};
  }

  async function prepararLivro(id) {
    const base = await lerIndiceBruto(id);
    return {id, ...preparar(base)};
  }

  /* Porta de `indiceRemontado` (leitura-host.cjs): o índice refeito entra
     com título, operações e (se a origem era títulos) o sumário do anterior. */
  function indiceRemontado(anterior, gerado) {
    const sumario = anterior.origemSumario === 'titulos'
      ? {secoes: anterior.secoes, origemSumario: anterior.origemSumario} : null;
    return ajudantes.derivarSecoes({...gerado, ...sumario, titulo: anterior.titulo, operacoes: anterior.operacoes});
  }

  async function lerLeituraDoLivro(livro) {
    const dados = await lerJsonLivro(livro.id, 'leitura.json', null);
    return dados?.revisao === livro.base.leituraBase?.revisao ? dados : (livro.base.leituraBase || null);
  }

  function resumoLeituraDoLivro(livro, leitura) {
    const passos = livro.passos;
    const {pagina, leuAte} = normalizarLeitura(leitura, livro.total, passos);
    let total = 0;
    let lidos = leuAte.passo;
    let capitulo = 0;
    let secao = '';
    for (const [p, n] of passos) {
      total += n;
      if (p < leuAte.pagina) lidos += n;
    }
    for (const s of [...livro.indice.secoes].sort((a, b) => a.pagina - b.pagina)) {
      if (s.pagina > pagina) break;
      if (ajudantes.abreCapitulo(s)) capitulo++;
      else if (s.nivel === 1 && s.titulo) capitulo = 0;
      secao = s.titulo;
    }
    return {progresso: total ? lidos / total : 0, capitulo, secao};
  }

  async function resumoLivro(id) {
    const livro = await prepararLivro(id);
    const capaB64 = await invoke('casca_livro_ler', {id, nome: 'capa.png'});
    const indice = livro.indice;
    return {
      id,
      titulo: indice.titulo,
      capa: capaB64 ? `data:image/png;base64,${capaB64}` : '',
      paginas: indice.paginas,
      capitulos: indice.capitulos,
      blocos: indice.blocos.length,
      figuras: indice.blocos.filter((b) => b.tipo === 'figura').length,
      semTexto: indice.semTexto?.length || 0,
      paginasRespostas: indice.paginasRespostas?.length || 0,
      origemSumario: indice.origemSumario,
      noCaderno: deps.lerItensLivro ? (await deps.lerItensLivro(id)).length : 0,
      ...resumoLeituraDoLivro(livro, await lerLeituraDoLivro(livro)),
    };
  }

  let semeando = null;
  /* Importação em curso e montagem aguardando confirmação (porta do
     `ocupando`/`pendente` de livros-host.cjs, em memória do processo). */
  let importando = false;
  /** @type {{id:string,bytes:Uint8Array,indice:any,capa:string|null}|null} */
  let pendente = null;
  /* Livros abertos nesta sessão (porta do `abertos` de leitura-host.cjs):
     `salvar`, `corrigir` e o `estado` das marcas só agem sobre livro aberto
     via `abrir`; sem isso lançam 'livros: livro não aberto'. O porte relê o
     índice do disco a cada chamada, então o conjunto guarda só quem abriu,
     não o conteúdo. */
  /** @type {Set<string>} */
  const livrosAbertos = new Set();
  /** @param {string} id */
  function exigirLivroAberto(id) {
    if (!livrosAbertos.has(id)) throw new Error('livros: livro não aberto');
  }
  async function garantirLivroSemeado() {
    const ids = await invoke('casca_livros_listar');
    if (ids.length || deps.sementeDeProva?.() !== true) return ids;
    semeando = semeando || (async () => {
      const pdfB64 = await invoke('casca_livro_pdf_sintetico');
      const bytes = bytesDeB64(pdfB64);
      const id = await sha256Hex(bytes);
      await invoke('casca_livro_gravar', {id, nome: 'livro.pdf', base64: pdfB64});
      await gravarJsonLivro(id, 'indice.json', indiceSementeLivro());
      await invoke('casca_livro_gravar', {id, nome: 'capa.png', base64: gerarCapaPngB64()});
      return id;
    })();
    try {
      await semeando;
    } finally {
      semeando = null;
    }
    return invoke('casca_livros_listar');
  }

  /* ---- estante / abertura / leitura / correção ---- */

  async function livrosListar() {
    const ids = await garantirLivroSemeado();
    const livros = [];
    for (const id of ids) {
      try {
        livros.push(await resumoLivro(id));
      } catch {
        /* livro sem índice legível sai da estante, como na 1.5.3 */
      }
    }
    livros.sort((a, b) => a.titulo.localeCompare(b.titulo));
    return {livros, pendente: confirmacaoPendente()};
  }

  /* Porta de `guardarIndice` (leitura-host.cjs da 1.5.3): grava o índice novo
     com o ponto lido remapeado para os blocos dele. */
  async function guardarIndice(livro, base) {
    const novo = {id: livro.id, ...preparar(base)};
    const leitura = normalizarLeitura(await lerLeituraDoLivro(livro), livro.total, livro.passos);
    const {pagina, passo} = ajudantes.remapearPonto(leitura.leuAte, livro.indice.blocos, novo.indice.blocos);
    const leituraBase = {...leitura, leuAte: {pagina, passo}, revisao: uuid()};
    novo.base = {...novo.base, leituraBase};
    novo.indice = {...novo.indice, leituraBase};
    await gravarJsonLivro(livro.id, 'indice.json', novo.base);
    return novo;
  }

  /* Porta do ramo de versão do `abrir` fiel (leitura-host.cjs:129-132): índice de versão antiga é refeito dos bytes,
     o ponto lido é remapeado e o índice novo é gravado antes de abrir. */
  async function regenerarIndiceSeAntigo(id, livro, bytes) {
    if (typeof deps.indexar !== 'function' || !(livro.base.versao < ajudantes.VERSAO_INDICE)) return livro;
    const {indice: gerado} = await deps.indexar(bytes, () => {});
    return guardarIndice(livro, indiceRemontado(livro.base, gerado));
  }

  async function livrosAbrir(id) {
    let livro = await prepararLivro(id);
    const pdfB64 = await invoke('casca_livro_ler', {id, nome: 'livro.pdf'});
    if (!pdfB64) throw new Error('livros: PDF não encontrado');
    const bytes = bytesDeB64(pdfB64);
    livro = await regenerarIndiceSeAntigo(id, livro, bytes);
    livrosAbertos.add(id);
    const leitura = normalizarLeitura(await lerLeituraDoLivro(livro), livro.total, livro.passos);
    return {pdf: bytes, indice: livro.indice, leitura};
  }

  /* A fiel grava de forma síncrona; aqui ler e gravar têm esperas no meio e
     o leitor não aguarda o salvamento anterior. A fila por livro evita que
     dois salvamentos partam do mesmo ponto e apaguem o mais avançado; a
     correção de blocos entra na mesma fila porque remapeia esse ponto. */
  /** @type {Map<string, Promise<unknown>>} */
  const filaDeLeitura = new Map();
  /** @param {string} id @param {() => Promise<any>} gravacao @returns {Promise<any>} */
  function enfileirarNoLivro(id, gravacao) {
    const vez = (filaDeLeitura.get(id) ?? Promise.resolve()).catch(() => {}).then(gravacao);
    filaDeLeitura.set(id, vez);
    return vez;
  }

  /** @param {string} id @param {any} leitura @returns {Promise<any>} */
  function livrosSalvarLeitura(id, leitura) {
    return enfileirarNoLivro(id, () => salvarLeituraDoLivro(id, leitura));
  }

  /** @param {string} id @param {any} operacoes @returns {Promise<{indice: any, leitura: any}>} */
  function livrosCorrigirBlocos(id, operacoes) {
    return enfileirarNoLivro(id, () => corrigirBlocosDoLivro(id, operacoes));
  }

  /* Porta de `salvar` (leitura-host.cjs da 1.5.3): o ponto máximo é o maior
     entre o gravado e o exibido (`pontoDoChip`+`avancar` do núcleo gerado);
     o leitor manda só {pagina, passo, ...}, nunca `leuAte` — gravar a
     leitura recebida direto fazia voltar de 8/3 para 1/0 ao salvar na página 5. */
  async function salvarLeituraDoLivro(id, leitura) {
    exigirLivroAberto(id);
    const livro = await prepararLivro(id);
    const anterior = normalizarLeitura(await lerLeituraDoLivro(livro), livro.total, livro.passos);
    const novo = normalizarLeitura(leitura, livro.total, livro.passos);
    const exibido = livrosCore.pontoDoChip({
      pagina: novo.pagina,
      passo: numeroClamp(leitura?.passo, 0, livro.passos.get(novo.pagina) || 0),
    });
    const leuAte = exibido.passo ? livrosCore.avancar(anterior.leuAte, exibido) : anterior.leuAte;
    const item = {
      pagina: novo.pagina,
      leuAte: {pagina: leuAte.pagina, passo: leuAte.passo},
      inverter: novo.inverter, largura: novo.largura, zoom: novo.zoom,
      texto: novo.texto, ativa: novo.ativa,
    };
    await gravarJsonLivro(id, 'leitura.json', {...item, revisao: livro.base.leituraBase?.revisao});
    return item;
  }

  function operacaoValida(op, pagina) {
    return op?.pagina === pagina && Array.isArray(op.alvos) && op.alvos.every((alvo) =>
      typeof alvo?.tipo === 'string' && Array.isArray(alvo.caixa) && alvo.caixa.length === 4
      && alvo.caixa.every(Number.isFinite))
      && (op.tipo === 'juntar' ? op.alvos.length >= 2
        : op.tipo === 'tirar' ? op.alvos.length >= 1
        : op.tipo === 'separar' && op.alvos.length === 1 && Number.isFinite(op.linha));
  }

  /* Porta de `corrigir` (leitura-host.cjs da 1.5.3): exige livro aberto;
     uma operação inválida ou sem bloco recusa o pedido inteiro, antes de gravar. */
  async function corrigirBlocosDoLivro(id, operacoes) {
    exigirLivroAberto(id);
    const livro = await prepararLivro(id);
    const pagina = operacoes?.[0]?.pagina;
    if (!Array.isArray(operacoes) || !Number.isSafeInteger(pagina) || pagina < 1 || pagina > livro.total) {
      throw new Error('livros: correção inválida');
    }
    let blocos = livro.indice.blocos.filter((b) => b.pagina === pagina);
    const limpas = [];
    for (const op of operacoes) {
      if (!operacaoValida(op, pagina)) throw new Error('livros: correção inválida');
      const limpa = {
        pagina, tipo: op.tipo, alvos: op.alvos.map(({tipo, caixa}) => ({tipo, caixa})),
        ...(op.tipo === 'separar' ? {linha: op.linha} : {}),
      };
      const ajustados = ajudantes.ajustarBlocos(blocos, limpa);
      if (ajustados === blocos) throw new Error('livros: bloco não encontrado');
      limpas.push(limpa);
      blocos = ajustados;
    }
    const novo = await guardarIndice(livro, {
      ...livro.base, operacoes: [...(livro.base.operacoes || []), ...limpas],
    });
    return {indice: novo.indice, leitura: normalizarLeitura(novo.base.leituraBase, novo.total, novo.passos)};
  }

  /* ---- marcas do leitor: porta fiel de marcas-host.mts (#346) ----
     Contrato com marcas-view.mjs: {paginas: [{pagina}], trechos: [{id,
     pagina, passo, texto, nota}]}; operações pagina/trecho/remover. O texto
     do trecho sai do índice e só de ponto já lido (leuAte). */

  const TETO_TRECHOS = 1000;
  const TETO_TEXTO_MARCA = 4000;
  const TETO_NOTA_MARCA = 2000;
  const ID_TRECHO_RE = /^[a-f0-9-]{36}$/;

  const inteiroEntre = (n, min, max) => Number.isSafeInteger(n) && n >= min && n <= max;
  const corteMarca = (valor, teto) => (typeof valor === 'string' ? valor.trim().slice(0, teto) : '');
  const ordemMarca = (a, b) => a.pagina - b.pagina || (a.passo || 0) - (b.passo || 0);

  function sanearMarcas(dados, total) {
    const vistas = new Set();
    const paginas = (Array.isArray(dados?.paginas) ? dados.paginas : [])
      .filter((p) => inteiroEntre(p?.pagina, 1, total) && !vistas.has(p.pagina) && vistas.add(p.pagina))
      .map(({pagina}) => ({pagina}))
      .sort(ordemMarca);
    const trechos = (Array.isArray(dados?.trechos) ? dados.trechos : [])
      .filter((x) => typeof x?.id === 'string' && ID_TRECHO_RE.test(x.id)
        && inteiroEntre(x.pagina, 1, total) && inteiroEntre(x.passo, 1, 1e6) && corteMarca(x.texto, TETO_TEXTO_MARCA))
      .slice(0, TETO_TRECHOS)
      .map((x) => ({
        id: x.id, pagina: x.pagina, passo: x.passo,
        texto: corteMarca(x.texto, TETO_TEXTO_MARCA), nota: corteMarca(x.nota, TETO_NOTA_MARCA),
      }))
      .sort(ordemMarca);
    return {paginas, trechos};
  }

  async function lerMarcas(id, livro) {
    const dados = await lerJsonLivro(id, 'marcas.json', null);
    return sanearMarcas(dados, livro.indice.paginas);
  }

  function textoDoPassoMarcas(indice, pagina, passo) {
    return corteMarca(
      indice.blocos.filter((b) => b.pagina === pagina && b.passo === passo)
        .map((b) => b.texto).filter(Boolean).join('\n'),
      TETO_TEXTO_MARCA,
    );
  }

  async function livrosMarcasListar(id) {
    exigirLivroAberto(id);
    if (!ehIdLivro(id)) throw new Error('livros: id inválido');
    return lerMarcas(id, await prepararLivro(id));
  }

  async function livrosMarcar(id, op) {
    exigirLivroAberto(id);
    if (!ehIdLivro(id)) throw new Error('livros: id inválido');
    const livro = await prepararLivro(id);
    const total = livro.indice.paginas;
    const marcas = await lerMarcas(id, livro);
    let novas;
    if (op?.tipo === 'pagina') {
      if (!inteiroEntre(op.pagina, 1, total) || typeof op.marcar !== 'boolean') {
        throw new Error(`livros: marca de página inválida (pagina=${op.pagina}, esperado 1..${total})`);
      }
      const resto = marcas.paginas.filter((p) => p.pagina !== op.pagina);
      novas = {...marcas, paginas: op.marcar ? [...resto, {pagina: op.pagina}].sort(ordemMarca) : resto};
    } else if (op?.tipo === 'trecho') {
      if (!inteiroEntre(op.pagina, 1, total) || !inteiroEntre(op.passo, 1, 1e6)) {
        throw new Error(`livros: trecho inválido (pagina=${op.pagina}, passo=${op.passo})`);
      }
      const leitura = normalizarLeitura(await lerLeituraDoLivro(livro), livro.total, livro.passos);
      if (livrosCore.depois({pagina: op.pagina, passo: op.passo}, leitura.leuAte)) {
        throw new Error('livros: trecho além do que já foi lido');
      }
      const texto = textoDoPassoMarcas(livro.indice, op.pagina, op.passo);
      if (!texto) throw new Error(`livros: o passo ${op.passo} da página ${op.pagina} não tem texto`);
      const nota = corteMarca(op.nota, TETO_NOTA_MARCA);
      const igual = marcas.trechos.find((x) => x.pagina === op.pagina && x.passo === op.passo);
      if (igual) {
        novas = {...marcas, trechos: marcas.trechos.map((x) => (x === igual ? {...x, texto, nota} : x))};
      } else {
        if (marcas.trechos.length >= TETO_TRECHOS) throw new Error(`livros: limite de ${TETO_TRECHOS} trechos por livro`);
        novas = {...marcas, trechos: [...marcas.trechos, {id: uuid(), pagina: op.pagina, passo: op.passo, texto, nota}].sort(ordemMarca)};
      }
    } else if (op?.tipo === 'remover' && typeof op.id === 'string') {
      novas = {...marcas, trechos: marcas.trechos.filter((x) => x.id !== op.id)};
    } else {
      throw new Error(`livros: marca inválida (tipo=${String(op?.tipo)}, esperado pagina, trecho ou remover)`);
    }
    await gravarJsonLivro(id, 'marcas.json', novas);
    return novas;
  }

  /* ---- exercício do livro (porta de exercicio-host.cjs) ---- */

  const vazioExercicio = () => ({hints: [], attempts: [], seen: false, noted: false});

  function definirExercicio(indice, exercicioId) {
    const bloco = indice.blocos.find((b) => b.exercicio && b.exercicioId === exercicioId);
    if (!bloco) return null;
    const resposta = indice.respostas?.[exercicioId];
    return {
      id: exercicioId, number: bloco.exercicio, page: bloco.pagina,
      question: semNumero(bloco.texto), answer: semNumero(resposta?.texto),
      answerPage: resposta?.pagina, book: indice.titulo,
    };
  }

  function cartaoExercicio(exercicio, estado) {
    const {number, page, question, answer, answerPage} = exercicio;
    const {hints, attempts, seen} = estado;
    const unlocked = livrosCore.respostaVisivel(attempts.length);
    return {
      number, page, question, hints, attempts,
      available: !!answer, unlocked,
      canHint: livrosCore.podePedirDica(hints.length),
      ...(unlocked && seen && answer ? {answer, answerPage} : {}),
    };
  }

  function lerRetornoExercicio(raw, conferir) {
    const texto = String(raw || '').trim().replace(/^```(?:json)?\s*\n?/i, '').replace(/\n?```$/, '');
    const valor = JSON.parse(texto);
    const text = typeof valor?.text === 'string' ? valor.text.trim() : '';
    if (!text || text.length > 800 || (conferir && typeof valor.correct !== 'boolean')) {
      throw new Error('livros: retorno inválido do exercício');
    }
    return {text, correct: valor.correct === true};
  }

  async function pedirAoTutorExercicio(contexto) {
    const conferir = contexto.attempt !== undefined;
    const comparar = normalizarFrase(contexto.answer)
      ? normalizarFrase
      : (texto) => texto.normalize('NFC').replace(/\s+/gu, '');
    const resposta = comparar(contexto.answer);
    for (let pedido = 0; pedido < (conferir ? 1 : 3); pedido++) {
      let retorno;
      try {
        const raw = await deps.coletarTutor({
          action: conferir ? 'check' : 'hint', ...contexto,
          ...(pedido ? {rejected: 'Previous hint contained the answer. Give a different clue without it.'} : {}),
        });
        retorno = lerRetornoExercicio(raw, conferir);
      } catch {
        continue;
      }
      const aceita = /^[\p{L}\p{N}]$/u.test(resposta)
        ? (conferir || contexto.hints.length < 3)
        : livrosCore.aceitaDica(conferir ? 0 : contexto.hints.length, comparar(retorno.text), resposta);
      if (conferir) return {...retorno, text: aceita ? retorno.text : ''};
      if (aceita) return retorno;
    }
    return null;
  }

  const exerciciosPendentes = new Set();

  async function livrosExercicio(id, exercicioId, acao, tentativa) {
    if (typeof exercicioId !== 'string' || !/^\d+:\d+$/.test(exercicioId)) {
      throw new Error('livros: exercício inválido');
    }
    const livro = await prepararLivro(id);
    const exercicio = definirExercicio(livro.indice, exercicioId);
    if (!exercicio) throw new Error('livros: exercício não encontrado');
    const arquivo = 'exercicios.json';
    const todos = (await lerJsonLivro(id, arquivo, {})) || {};
    const estado = todos[exercicioId] || vazioExercicio();
    if (acao === 'abrir') return {card: cartaoExercicio(exercicio, estado)};
    const chave = `${id}:${exercicioId}`;
    if (exerciciosPendentes.has(chave)) return {card: cartaoExercicio(exercicio, estado), status: 'busy'};
    exerciciosPendentes.add(chave);
    try {
      const {hints, attempts} = estado;
      const retornar = (status, extra = {}) => ({card: cartaoExercicio(exercicio, estado), status, ...extra});
      if (!exercicio.answer) return retornar('unavailable');
      if (acao === 'ver' && !livrosCore.respostaVisivel(attempts.length)) return retornar('locked');
      if (acao === 'dica' && !livrosCore.podePedirDica(hints.length)) return retornar('limit');
      const texto = typeof tentativa === 'string' ? tentativa.trim() : '';
      if (acao === 'conferir' && (!texto || texto.length > Number(nucleos.review.maxAttempt()))) return retornar('invalid');
      let errada;
      if (acao === 'ver') estado.seen = true;
      else if (acao === 'conferir' || acao === 'dica') {
        const contexto = {
          question: exercicio.question, answer: exercicio.answer, hints,
          ...(acao === 'conferir' ? {attempt: texto} : {}),
        };
        const retorno = await pedirAoTutorExercicio(contexto).catch(() => null);
        if (!retorno) return retornar('retry');
        if (acao === 'dica') hints.push(retorno.text);
        else {
          const registro = {text: texto, correct: retorno.correct, feedback: retorno.text};
          attempts.push(registro);
          if (!registro.correct) errada = registro;
        }
      } else return retornar('invalid');
      let atualizacao = {};
      if (livrosCore.revisaExercicio(!!errada, acao === 'ver', hints.length) && deps.registrarNoCadernoLivro) {
        try {
          if (await deps.registrarNoCadernoLivro(id, exercicio, estado, errada)) atualizacao = {review: deps.revisaoAtual?.() ?? null};
          estado.noted = true;
        } catch {
          /* caderno cheio/falha: o status volta como na 1.5.3 */
          atualizacao = {status: 'notebookFull'};
        }
      }
      /* Relê na gravação, como a fiel (`readJson(file)` no atomicWrite):
         outro exercício concluído durante o tutor não é apagado do arquivo. */
      const atuais = (await lerJsonLivro(id, arquivo, {})) || {};
      await gravarJsonLivro(id, arquivo, {...atuais, [exercicioId]: estado});
      return retornar(atualizacao.status, atualizacao.review ? {review: atualizacao.review} : {});
    } finally {
      exerciciosPendentes.delete(chave);
    }
  }

  /* ---- quiz da seção e prova do capítulo (secao-quiz.cjs / prova-capitulo.cjs) ---- */

  function parseQuizDoModelo(raw) {
    return ajudantes.normalizeQuiz(ajudantes.normalizarRespostaDoQuiz(raw));
  }

  function trechoSecao(indice, pagina) {
    const fim = indice.secoes.filter((s) => s.pagina <= pagina).at(-1)?.pagina ?? 1;
    const proxima = indice.secoes.find((s) => s.pagina > pagina)?.pagina ?? (indice.paginas + 1);
    const texto = indice.blocos
      .filter((b) => b.pagina >= fim && b.pagina < proxima && b.tipo === 'texto' && b.texto)
      .map((b) => b.texto).join('\n\n').slice(0, 12000);
    const titulo = indice.secoes.find((s) => s.pagina === fim)?.titulo || indice.titulo;
    return texto.trim() ? {titulo, texto, fim: proxima - 1} : null;
  }

  const perguntasQuiz = new Map();
  const provasAbertas = new Map();

  async function gerarQuiz(contexto) {
    const raw = await deps.coletarTutor({section: contexto.titulo, text: contexto.texto});
    return parseQuizDoModelo(raw);
  }

  function chaveQuiz(id, pagina) {
    return `${id}:${pagina}:pt-BR`;
  }

  /* Adendo B7b (#519 fiel, secao-quiz.cjs): loja ilegível/corrompida é
     renomeada para `.bak` (conteúdo preservado) e a leitura recomeça do
     vazio, com aviso no retorno observável — nunca silenciosamente. */
  async function lerQuizFeitas(id) {
    const bruto = await invoke('casca_livro_ler', {id, nome: 'quiz-secoes.json'});
    if (bruto == null || bruto === '') return {feitas: {}, recuperado: false};
    try {
      const valor = JSON.parse(bruto);
      if (valor && typeof valor === 'object' && !Array.isArray(valor)) {
        return {feitas: valor, recuperado: false};
      }
    } catch { /* cai no .bak abaixo */ }
    await invoke('casca_livro_bak', {id, nome: 'quiz-secoes.json'});
    return {feitas: {}, recuperado: true};
  }

  async function livrosQuizAbrir(id, pagina) {
    if (!Number.isSafeInteger(pagina) || pagina < 1) throw new Error('livros: seção inválida');
    const livro = await prepararLivro(id);
    const indice = livro.indice;
    if (pagina > indice.paginas) throw new Error('livros: seção inválida');
    const {feitas, recuperado} = await lerQuizFeitas(id);
    if (feitas[pagina] === true) return null;
    const contexto = trechoSecao(indice, pagina);
    const extras = recuperado ? {recuperado: true} : {};
    if (!contexto) {
      return indice.secoes.some((s) => s.pagina === pagina) && !indice.paginasRespostas.includes(pagina)
        ? {falha: {tipo: 'curto'}, ...extras}
        : null;
    }
    const key = chaveQuiz(id, pagina);
    const assinatura = `${contexto.titulo}\u0000${contexto.texto}`;
    if (perguntasQuiz.get(key)?.assinatura !== assinatura) {
      perguntasQuiz.set(key, {
        assinatura,
        pedido: gerarQuiz(contexto).then((card) => ({card})).catch((e) => ({erro: e?.message || String(e)})),
      });
    }
    const entrada = perguntasQuiz.get(key);
    const resultado = await entrada.pedido;
    if (!resultado.card) {
      if (perguntasQuiz.get(key) === entrada) perguntasQuiz.delete(key);
      return {falha: {tipo: 'motor', detalhe: String(resultado.erro || 'motor').slice(0, 200)}, ...extras};
    }
    return {question: resultado.card.question, options: resultado.card.options.map((o) => o.label), ...extras};
  }

  async function concluirQuizOuProva({id, indice, card, pedidoFim, opcao, certasRef}) {
    const pula = opcao === null;
    const selected = ajudantes.normalizeQuizAnswer(card, {selected: [opcao], dontKnow: pula}).selected;
    const escolha = card.options[selected[0] - 1];
    const certa = card.options.find((o) => o.value === card.correctValues[0]);
    if (!certa || (!pula && !escolha)) throw new Error('livros: resposta inválida');
    const correta = !pula && escolha?.value === certa.value;
    const respondido = pula ? nucleos.quizcard.newCard() : nucleos.quizcard.answerCard(nucleos.quizcard.newCard(), escolha.value, correta);
    let notebookFull = false;
    if (livrosCore.revisaSecao({$: pula ? 'Secao.Pulo' : correta ? 'Secao.Acerto' : 'Secao.Erro'}) && deps.reviewSaveLivro) {
      try {
        await deps.reviewSaveLivro(id, {
          question: card.question, attempt: pula ? '' : escolha.label,
          solution: certa.label, difficulty: '',
          ref: {name: indice.titulo, page: pedidoFim, path: `livro:${id}`},
        });
      } catch {
        notebookFull = true;
      }
    }
    return {
      correct: correta,
      answer: nucleos.quizcard.revealAllowed(respondido) ? certa.label : '',
      review: deps.revisaoAtual?.() ?? null,
      notebookFull,
    };
  }

  async function livrosQuizConcluir(id, pagina, opcao) {
    if (!Number.isSafeInteger(pagina) || pagina < 1) throw new Error('livros: seção inválida');
    const livro = await prepararLivro(id);
    const key = chaveQuiz(id, pagina);
    const entrada = perguntasQuiz.get(key);
    const resultado = entrada ? await entrada.pedido : null;
    const card = resultado?.card;
    const {feitas, recuperado} = await lerQuizFeitas(id);
    const contexto = trechoSecao(livro.indice, pagina);
    if (!card || !contexto || feitas[pagina]) return null;
    if (entrada?.assinatura !== `${contexto.titulo}\u0000${contexto.texto}`) {
      perguntasQuiz.delete(key);
      return null;
    }
    const retorno = await concluirQuizOuProva({id, indice: livro.indice, card, pedidoFim: contexto.fim, opcao});
    await gravarJsonLivro(id, 'quiz-secoes.json', {...feitas, [pagina]: true});
    perguntasQuiz.delete(key);
    return recuperado ? {...retorno, recuperado: true} : retorno;
  }

  async function livrosQuizDispensar(id, pagina) {
    const prefixo = `${id}:${pagina}:`;
    for (const k of [...perguntasQuiz.keys()]) {
      if (k.startsWith(prefixo)) perguntasQuiz.delete(k);
    }
    return null;
  }

  function pedidosProva(secoes) {
    const lista = secoes.slice(0, 5).map((s) => ({kind: 'secao', titulo: s.titulo, texto: s.texto, fim: s.fim}));
    const ultima = secoes.at(-1);
    if (ultima) {
      const parte = Math.floor(14000 / secoes.length);
      const texto = secoes.map((s) => `# ${s.titulo}\n${s.texto.slice(0, parte)}`).join('\n\n');
      lista.push({kind: 'capitulo', titulo: secoes[0].titulo, texto, fim: ultima.fim});
    }
    return lista;
  }

  function secoesDoCapitulo(indice, capitulo) {
    const secoes = [...indice.secoes].sort((a, b) => a.pagina - b.pagina);
    const aberturas = secoes.map((s, i) => ({s, i})).filter(({s}) => ajudantes.abreCapitulo(s));
    const abertura = aberturas[capitulo - 1];
    if (!abertura) return [];
    const fimPagina = aberturas[capitulo] ? aberturas[capitulo].s.pagina - 1 : indice.paginas;
    const dentro = secoes.filter((s) => s.pagina >= abertura.s.pagina && s.pagina <= fimPagina);
    return dentro.map((s) => {
      const proxima = secoes.find((x) => x.pagina > s.pagina)?.pagina ?? (indice.paginas + 1);
      const texto = indice.blocos
        .filter((b) => b.pagina >= s.pagina && b.pagina < proxima && b.tipo === 'texto' && b.texto)
        .map((b) => b.texto).join('\n\n').slice(0, 12000);
      return {titulo: s.titulo, pagina: s.pagina, texto, fim: Math.min(proxima - 1, fimPagina)};
    }).filter((s) => s.texto.trim());
  }

  async function livrosProvaAbrir(id, capitulo) {
    if (!Number.isSafeInteger(capitulo) || capitulo < 1) throw new Error('livros: capítulo inválido');
    const livro = await prepararLivro(id);
    const key = `${id}:${capitulo}:pt-BR`;
    if (!provasAbertas.has(key)) {
      provasAbertas.set(key, (async () => {
        const lista = pedidosProva(secoesDoCapitulo(livro.indice, capitulo));
        if (!lista.length) return {falha: {tipo: 'curto'}};
        const geradas = await Promise.all(lista.map(async (pedido) => {
          try {
            const raw = await deps.coletarTutor({section: pedido.titulo, text: pedido.texto});
            return {card: parseQuizDoModelo(raw), pedido};
          } catch (e) {
            return {erro: String(e?.message || e).slice(0, 200), tipo: 'motor', pedido};
          }
        }));
        const cartas = geradas.filter((g) => g.card);
        if (!cartas.length) {
          const erro = geradas.find((g) => g.tipo === 'motor')?.erro;
          return {falha: {tipo: 'motor', detalhe: erro || ''}};
        }
        const faltando = lista.length - cartas.length;
        return {
          indice: livro.indice, cartas, respondidas: new Set(), certas: 0,
          ...(faltando ? {aviso: {faltando, total: lista.length}} : {}),
        };
      })());
    }
    const prova = await provasAbertas.get(key).catch((e) => ({falha: {tipo: 'motor', detalhe: String(e?.message || e)}}));
    if (prova.falha) {
      provasAbertas.delete(key);
      return {falha: prova.falha};
    }
    return {
      perguntas: prova.cartas.map(({card}) => ({question: card.question, options: card.options.map((o) => o.label)})),
      respondidas: [...prova.respondidas],
      certas: prova.certas,
      ...(prova.aviso ? {aviso: prova.aviso} : {}),
    };
  }

  async function livrosProvaConcluir(id, capitulo, indiceDaPergunta, opcao) {
    if (!Number.isSafeInteger(capitulo) || capitulo < 1 || !Number.isSafeInteger(indiceDaPergunta)) {
      throw new Error('livros: capítulo inválido');
    }
    const key = `${id}:${capitulo}:pt-BR`;
    const prova = provasAbertas.get(key) ? await provasAbertas.get(key) : null;
    const item = prova?.cartas?.[indiceDaPergunta];
    if (!prova || !item || prova.respondidas.has(indiceDaPergunta)) return null;
    const retorno = await concluirQuizOuProva({
      id, indice: prova.indice, card: item.card, pedidoFim: item.pedido.fim, opcao,
    });
    prova.respondidas.add(indiceDaPergunta);
    if (retorno.correct) prova.certas++;
    const total = prova.cartas.length;
    const fim = prova.respondidas.size === total;
    if (fim) {
      const atual = (await lerJsonLivro(id, 'provas-capitulos.json', {})) || {};
      await gravarJsonLivro(id, 'provas-capitulos.json', {...atual, [capitulo]: {certas: prova.certas, total}});
      provasAbertas.delete(key);
    }
    return {...retorno, final: fim ? {certas: prova.certas, total} : null};
  }

  /* ---- tutor do livro (sobre o transporte fake da B.3) ---- */

  async function lerTutorLivro(id) {
    const salvo = await lerJsonLivro(id, 'tutor.json', null);
    if (salvo && typeof salvo === 'object') return salvo;
    return {id: uuid(), engine: 'opencode', mensagens: [], modelo: '', esforco: ''};
  }

  function estadoTutorLivro(salvo, ocupado = false, erro = '') {
    return {
      engine: salvo.engine,
      mensagens: Array.isArray(salvo.mensagens) ? salvo.mensagens : [],
      ocupado, incerto: false,
      modelo: typeof salvo.modelo === 'string' ? salvo.modelo : '',
      esforco: typeof salvo.esforco === 'string' ? salvo.esforco : '',
      erro,
    };
  }

  function emitirTutorLivro(id, estado) {
    deps.emitirTutorLivro?.(id, estado);
  }

  async function livrosTutorAbrir(id, _leitura, opcoes) {
    const livro = await prepararLivro(id);
    let salvo = await lerTutorLivro(id);
    if (opcoes?.fresh) {
      salvo = {id: uuid(), engine: 'opencode', mensagens: [], modelo: salvo.modelo || '', esforco: salvo.esforco || ''};
      await gravarJsonLivro(id, 'tutor.json', salvo);
    } else if (!(await lerJsonLivro(id, 'tutor.json', null))) {
      await gravarJsonLivro(id, 'tutor.json', salvo);
    }
    void livro;
    /* BOOK_ONLY (fatia 12, nº 10): abrir o tutor do livro registra a sessão
       só-livro no escopo do executor, como o grant `scope.bookId` da fiel. */
    deps.registrarSessaoLivroBookOnly?.(id);
    return estadoTutorLivro(salvo);
  }

  /**
   * A página que o `ler_livro` do tutor pode ler (porta de
   * `criarLeituraTutor`): portão `podeLer`/`podeLerResposta`, sumário sempre,
   * motivos pagina/adiantada/resposta e a marca de fórmulas.
   */
  async function livroLeituraTutor(id, pagina) {
    const livro = await prepararLivro(id);
    const indice = livro.indice;
    const leitura = normalizarLeitura(await lerJsonLivro(id, 'leitura.json', null), livro.total, livro.passos);
    const leuAte = {pagina: leitura.leuAte.pagina, passo: leitura.leuAte.passo};
    const sumario = indice.secoes.map(({titulo, pagina: pag, nivel}) => ({titulo, pagina: pag, nivel}));
    const base = {pagina, leuAte, sumario};
    if (!Number.isSafeInteger(pagina) || pagina < 1 || pagina > indice.paginas) {
      return {...base, motivo: 'pagina'};
    }
    const ponto = {$: 'Ponto', ...leuAte};
    if (!livrosCore.podeLer(pagina, ponto, false, false)) return {...base, motivo: 'adiantada'};
    const lidos = indice.blocos.filter((b) => b.pagina === pagina && (pagina < leuAte.pagina || b.passo <= leuAte.passo));
    if ((indice.paginasRespostas || []).includes(pagina)) {
      const todos = (await lerJsonLivro(id, 'exercicios.json', {})) || {};
      const tentativas = (/** @type {any} */ exercicioId) => (todos[exercicioId]?.attempts?.length || 0);
      const texto = lidos
        .filter((b) => b.respostaPara && livrosCore.podeLerResposta(pagina, ponto, tentativas(b.respostaPara)))
        .map((b) => b.texto).filter(Boolean).join('\n\n');
      return texto ? {...base, texto, ...(temSinaisDeFormula(texto) ? {formulas: true} : {})} : {...base, motivo: 'resposta'};
    }
    const texto = lidos.map((b) => b.texto).filter(Boolean).join('\n\n');
    return temSinaisDeFormula(texto) ? {...base, texto, formulas: true} : {...base, texto};
  }

  async function livrosTutorEnviar(id, payload) {
    const livro = await prepararLivro(id);
    const texto = typeof payload?.text === 'string' ? payload.text : '';
    const ponto = payload?.ponto && Number.isSafeInteger(payload.ponto.pagina)
      ? {pagina: payload.ponto.pagina, passo: Number.isSafeInteger(payload.ponto.passo) ? payload.ponto.passo : 1, recorte: payload.ponto.recorte}
      : null;
    const salvo = await lerTutorLivro(id);
    const local = ajudantes.localDoLivro(livro.indice.secoes, ponto?.pagina || 1);
    const trecho = trechoSecao(livro.indice, ponto?.pagina || 1);
    const contexto = [
      `Livro: ${livro.indice.titulo}`,
      local.secao ? `Seção: ${local.secao}` : '',
      trecho?.texto ? `Trecho:\n${trecho.texto.slice(0, 4000)}` : '',
      `Ponto de leitura: página ${ponto?.pagina || 1}, passo ${ponto?.passo || 1}.`,
    ].filter(Boolean).join('\n');
    const turno = ajudantes.turnoDoLivro(texto, local.capitulo, contexto, ponto ? {pagina: ponto.pagina, passo: ponto.passo} : undefined);
    const mensagens = [...(salvo.mensagens || [])];
    mensagens.push({
      role: 'user', text: texto, capitulo: local.capitulo,
      timestamp: Date.now(),
      ...(ponto ? {anexo: {pagina: ponto.pagina, passo: ponto.passo, recorte: ponto.recorte}} : {}),
    });
    const ocupado = estadoTutorLivro({...salvo, mensagens}, true);
    emitirTutorLivro(id, ocupado);
    try {
      const bruto = await deps.enviarTextoTutor(turno);
      const fala = ajudantes.falaDoLivro(String(bruto || ''));
      mensagens.push({role: 'assistant', text: fala.text, timestamp: Date.now()});
      const novo = {...salvo, mensagens};
      await gravarJsonLivro(id, 'tutor.json', novo);
      const estado = estadoTutorLivro(novo);
      emitirTutorLivro(id, estado);
      return estado;
    } catch (e) {
      const estado = estadoTutorLivro({...salvo, mensagens}, false, String(e?.message || e));
      emitirTutorLivro(id, estado);
      return estado;
    }
  }

  async function livrosTutorParar(id) {
    await deps.pararTutor?.(id);
    const salvo = await lerTutorLivro(id);
    return estadoTutorLivro(salvo);
  }

  async function livrosTutorSelecao(id, payload) {
    await prepararLivro(id);
    const salvo = await lerTutorLivro(id);
    const novo = {
      ...salvo,
      modelo: typeof payload?.modelo === 'string' ? payload.modelo : (typeof payload?.model === 'string' ? payload.model : salvo.modelo),
      esforco: typeof payload?.esforco === 'string' ? payload.esforco : (typeof payload?.effort === 'string' ? payload.effort : salvo.esforco),
    };
    await gravarJsonLivro(id, 'tutor.json', novo);
    return estadoTutorLivro(novo);
  }

  /* ---- importar (porta de livros-host.cjs `importarDe`/`confirmar`):
     sha256 vira o id; livro já montado conclui sem reindexar; montagem por
     títulos espera o Confirmar/Cancelar da estante; o índice restaurado de
     uma montagem anterior (sem PDF/capa) é reaproveitado como lá. ---- */

  function confirmacaoPendente() {
    if (!pendente) return null;
    return {
      id: pendente.id,
      titulo: pendente.indice.titulo,
      secoes: pendente.indice.secoes,
      marcadoresRecusados: pendente.indice.marcadoresRecusados === true,
    };
  }

  async function existeLivroCompleto(id) {
    try {
      await lerIndiceBruto(id);
      const capa = await invoke('casca_livro_ler', {id, nome: 'capa.png'});
      const pdf = await invoke('casca_livro_ler', {id, nome: 'livro.pdf'});
      return Boolean(capa && pdf);
    } catch {
      return false;
    }
  }

  async function publicarLivroImportado(candidato) {
    await invoke('casca_livro_gravar', {id: candidato.id, nome: 'livro.pdf', base64: b64DeBytes(candidato.bytes)});
    await gravarJsonLivro(candidato.id, 'indice.json', candidato.indice);
    if (candidato.capa) {
      await invoke('casca_livro_gravar', {id: candidato.id, nome: 'capa.png', base64: candidato.capa});
    }
  }

  async function importarDe(obter) {
    if (importando || pendente) return {estado: 'ocupado'};
    importando = true;
    const avisa = (progresso) => {
      if (typeof deps.emitirProgressoLivros === 'function') deps.emitirProgressoLivros(progresso);
    };
    try {
      const obtido = await obter(avisa);
      if (!obtido) return {estado: 'cancelado'};
      const {bytes, titulo} = obtido;
      const id = await sha256Hex(bytes);
      if (await existeLivroCompleto(id)) return {estado: 'concluido', livro: await resumoLivro(id)};
      const restaurado = await lerIndiceBruto(id).catch(() => null);
      if (typeof deps.indexar !== 'function') throw new Error('livros: indexador indisponível nesta casca');
      const {indice, capa} = await deps.indexar(bytes, (pagina, total) => avisa({titulo, pagina, total}));
      if (restaurado) {
        await invoke('casca_livro_gravar', {id, nome: 'livro.pdf', base64: b64DeBytes(bytes)});
        if (capa) await invoke('casca_livro_gravar', {id, nome: 'capa.png', base64: capa});
        return {estado: 'concluido', livro: await resumoLivro(id)};
      }
      const candidato = {id, bytes, indice: {...indice, titulo}, capa: capa || null};
      if (indice.origemSumario !== 'titulos') {
        await publicarLivroImportado(candidato);
        return {estado: 'concluido', livro: await resumoLivro(id)};
      }
      pendente = candidato;
      return {estado: 'confirmar', ...confirmacaoPendente()};
    } finally {
      importando = false;
    }
  }

  async function livrosImportar() {
    return importarDe(async (avisa) => {
      const escolhido = deps.escolherPdf ? await deps.escolherPdf() : null;
      if (!escolhido) return null;
      const caminho = String(escolhido.path || '');
      const nome = String(escolhido.name || caminho.split('/').pop() || '');
      const titulo = semExtensao(nome);
      avisa({titulo, pagina: 0, total: 0});
      const bytes = bytesDeB64(await invoke('ler_pdf', {caminho}));
      return {bytes, titulo};
    });
  }

  async function livrosImportarArxiv(texto) {
    const id = idDoArxiv(texto);
    if (!id) return {estado: 'invalido'};
    return importarDe(async (avisa) => {
      avisa({titulo: `arXiv:${id}`, pagina: 0, total: 0});
      const baixado = await invoke('casca_arxiv_baixar', {id});
      return {bytes: bytesDeB64(baixado.pdfBase64), titulo: baixado.titulo || `arXiv:${id}`};
    });
  }

  async function livrosConfirmar(id, aceito) {
    if (!pendente || id !== pendente.id || typeof aceito !== 'boolean') return {estado: 'cancelado'};
    const candidato = pendente;
    pendente = null;
    if (!aceito) return {estado: 'cancelado'};
    importando = true;
    try {
      await publicarLivroImportado(candidato);
      return {estado: 'concluido', livro: await resumoLivro(candidato.id)};
    } finally {
      importando = false;
    }
  }

  const metodos = {
    livrosListar,
    livrosImportar,
    livrosImportarArxiv,
    livrosConfirmar,
    livrosAbrir,
    livrosSalvarLeitura,
    livrosCorrigirBlocos,
    livrosMarcas: livrosMarcasListar,
    livrosMarcar,
    livrosExercicio,
    livrosQuizAbrir,
    livrosQuizConcluir,
    livrosQuizDispensar,
    livrosProvaAbrir,
    livrosProvaConcluir,
    /* O preload fiel chama `livrosTutorAbrir(id, options)`: sem este
       ajuste, o `{fresh: true}` caía em `_leitura` e era ignorado. */
    livrosTutorAbrir: (id, opcoes) => livrosTutorAbrir(id, null, opcoes),
    livrosTutorEnviar,
    livrosTutorParar,
    livrosTutorSelecao,
  };

  function registrar(registrarReal, registrarChamada, stubNomeado) {
    void stubNomeado;
    registrarReal('livrosListar', 'B.7');
    registrarReal('livrosImportar', 'B.7');
    registrarReal('livrosImportarArxiv', 'B.7');
    registrarReal('livrosConfirmar', 'B.7');
    registrarReal('livrosAbrir', 'B.7');
    registrarReal('livrosSalvarLeitura', 'B.7');
    registrarReal('livrosCorrigirBlocos', 'B.7');
    registrarReal('livrosMarcas', 'B.7');
    registrarReal('livrosMarcar', 'B.7');
    registrarReal('livrosExercicio', 'B.7');
    registrarReal('livrosQuizAbrir', 'B.7');
    registrarReal('livrosQuizConcluir', 'B.7');
    registrarReal('livrosQuizDispensar', 'B.7');
    registrarReal('livrosProvaAbrir', 'B.7');
    registrarReal('livrosProvaConcluir', 'B.7');
    registrarReal('livrosTutorAbrir', 'B.7');
    registrarReal('livrosTutorEnviar', 'B.7');
    registrarReal('livrosTutorParar', 'B.7');
    registrarReal('livrosTutorSelecao', 'B.7');
    void registrarChamada;
  }

  return {metodos, registrar, garantirLivroSemeado, indiceSementeLivro, lerIndiceBruto, prepararLivro, livroLeituraTutor};
}

export {criarMetodosLivros, indiceSementeLivro, FRASES, idDoArxiv};
