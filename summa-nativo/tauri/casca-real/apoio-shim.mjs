// @ts-check
/* Apoio do shim da casca, embutido por `scripts/gerar-shim-casca.mjs`:
   a ponte do contrato de medição (B.2), a reescrita dos caminhos do pdf.js
   (B.2) e os métodos `desk.*` do tutor fake (B.3), fora do `shim-boot.mjs`
   para ele caber no teto de linhas. Funções de fiação: quem chama entra
   por parâmetro. */
import {providerView} from './src/opencode-providers-state.mjs';
import {converterHistoricoTutor, historicoVisivelDoPayload, idDoFioDeMensagem, lerHistoricoVisivelTutor, mensagemTutor, rotuloDataHoraTutor, tituloSessaoServidorTutor} from './tutor-fake.mjs';
import {MSG_COMPACTACAO_INCONFIRMADA, MSG_COMPACTACAO_OCUPADA, MSG_COMPACTACAO_RECUSADA, classificarRespostaHttp} from './tutor-falhas.mjs';
import {montarInstrucoesTutor} from './instrucoes-tutor.mjs';
import {markTutorPrompt, visibleHistory} from './src/agents/tutor-prompt-text.mjs';
import {admitirSessaoDaResposta, comporPromptTutor, garantirMcpMesaNaPasta, mensagemFalhaMcp, registrarMcpMesaNaPasta} from './tutor-mcp-shim.mjs';
import {lerLojaTutor} from './loja-tutor.mjs';
import {LOJA_CONVERSA_MAX_TURNOS, acrescentarMarcaTurno, atualizarConversaNativa, criarConversaNativa, existeConversaNativa, gravarConversaNativa, lerConversaNativa, nomeDeConversaNativa, recuperarConversaNativa} from './loja-conversa.mjs';
import {injetarMarcasTurno} from './marcas-turno.mjs';
import {previaDaConversaNativa, resolverMensagensDaConversa} from './anexos-conversa.mjs';
import {criarTurnoPrincipal, entregaPorStatusHttp, reinserirPaginasMarcadas} from './turno-principal.mjs';

/* S1 do followup R12 (DECISÃO D21): com o tutor desligado, o porte espelha os
   textos catalogados fiéis que o host da 1.5.3 lança quando o programa não
   sobe (`err.opencode.notFound` / `err.opencode.recordMissing` do pt-BR) —
   a coluna e o toast mostram a mensagem nomeada, nunca o TypeError cru de
   `result.models` que o voo do connect fazia com o `undefined` do stub. */
export const TEXTO_OPENCODE_AUSENTE = 'O OpenCode não está instalado.';
export const TEXTO_SEM_REGISTRO_SESSAO = 'O registro desta sessão está indisponível. O arquivo foi preservado; comece outra sessão.';

/**
 * Absolutiza cada `url(...)` relativa de um `src` de @font-face contra a URL
 * da folha de estilo: o shim declara a face 600 do IBM Plex Mono com a mesma
 * fonte Medium da fiel (`document.styleSheets` traz URLs relativas; sem a
 * folha como base o FontFace resolveria contra o documento).
 * @param {string} src valor de `src` da CSSFontFaceRule
 * @param {string} href URL da folha de estilo (`sheet.href`)
 * @returns {string} o `src` com `url(...)` relativas viradas absolutas
 */
export function absolutizarUrlsFonte(src, href) {
  if (typeof src !== 'string' || src.trim() === '') {
    throw new Error(`src=${JSON.stringify(src)}; esperado o descritor src de @font-face não vazio`);
  }
  if (typeof href !== 'string' || href === '') return src;
  return src.replace(/url\(\s*(['"]?)([^'")]+)\1\s*\)/g, (todo, _aspas, url) => {
    if (/^(?:data:|https?:|blob:|file:|tauri:)/i.test(url)) return todo;
    return `url("${new URL(url, href).href}")`;
  });
}

/**
 * Ponte do contrato de medição: as marcas `summa:*` do renderer real
 * (`startup-marks.mjs`) viram `primeira_pintura` / `primeira_pagina_pdf`
 * via `emitir_evento` quando `SUMMA_NATIVO_MEDIR=1`. O observador acumula
 * sempre; só emite depois de `ligar()`.
 * @param {(comando: string, args?: Record<string, unknown>) => Promise<any>} invoke o IPC do Tauri
 * @returns {{ligar: () => void, despachar: () => void}} a ponte já observando
 */
export function criarPonteDeMedicao(invoke) {
  /** @type {{nome: string, epochMs: number}[]} */
  const marcasObservadas = [];
  /** @type {Set<string>} */
  const eventosEmitidos = new Set();
  /** @type {Record<string, string>} marca do renderer -> evento do contrato */
  const MARCA_PARA_EVENTO = {
    'summa:first-paint': 'primeira_pintura',
    'summa:pdf-page-rendered': 'primeira_pagina_pdf',
  };
  let ligado = false;

  function despachar() {
    if (!ligado) return;
    for (const marca of marcasObservadas) {
      const evento = MARCA_PARA_EVENTO[marca.nome];
      if (!evento || eventosEmitidos.has(evento)) continue;
      eventosEmitidos.add(evento);
      void invoke('emitir_evento', {evento, epochMs: marca.epochMs}).catch(() => {});
    }
  }

  try {
    if (typeof PerformanceObserver !== 'undefined' && typeof performance !== 'undefined') {
      const observador = new PerformanceObserver((lista) => {
        for (const entrada of lista.getEntries()) {
          marcasObservadas.push({nome: entrada.name, epochMs: Math.round(performance.timeOrigin + entrada.startTime)});
        }
        despachar();
      });
      observador.observe({type: 'mark', buffered: true});
    }
  } catch {
    /* sem timeline (Node antigo): a medição fica sem eventos, o leitor segue */
  }

  return {
    ligar() { ligado = true; despachar(); },
    despachar,
  };
}

/**
 * Caminhos do pdf.js na casca (B.2): o loader real aponta worker e pastas de
 * dados para `node_modules/pdfjs-dist/...` (`pdfjs-loader.mjs`), mas o Tauri
 * recusa a pasta `node_modules/` no `frontendDist` (erro de build medido).
 * O build entrega o worker em `pdfjs-worker/` e os dados em `pdfjs-dist/`
 * (`scripts/copiar-pdfjs.mjs`); aqui só se reescrevem essas URLs, com log,
 * sem tocar o renderer copiado.
 * @param {(nome: string, detalhe: unknown) => void} registrarReal o log REAL do shim
 */
export function instalarReescritaPdfjs(registrarReal) {
  const SEGMENTO_NODE_MODULES = '/node_modules/pdfjs-dist/';
  /** @param {string} url @returns {string} */
  function reescreverCaminhoPdfjs(url) {
    return url.includes(SEGMENTO_NODE_MODULES) ? url.replace(SEGMENTO_NODE_MODULES, '/pdfjs-dist/') : url;
  }
  if (typeof Worker !== 'undefined') {
    const WorkerOriginal = Worker;
    window.Worker = class WorkerDaCasca extends WorkerOriginal {
      /** @param {string | URL} url @param {WorkerOptions} [opcoes] */
      constructor(url, opcoes) {
        const alvo = String(url);
        const ehWorkerPdfjs = alvo.includes('node_modules/pdfjs-dist/build/pdf.worker.mjs');
        if (ehWorkerPdfjs) registrarReal('pdfjsWorker', 'worker para pdfjs-worker/pdf.worker.mjs (Tauri recusa node_modules no frontendDist)');
        super(ehWorkerPdfjs ? 'pdfjs-worker/pdf.worker.mjs' : url, opcoes);
      }
    };
  }
  if (typeof fetch === 'function') {
    const fetchOriginal = fetch;
    window.fetch = (/** @type {RequestInfo | URL} */ entrada, /** @type {RequestInit} [opcoes] */ opcoes) => {
      if (typeof entrada === 'string') {
        const reescrita = reescreverCaminhoPdfjs(entrada);
        if (reescrita !== entrada) registrarReal('pdfjsDados', entrada);
        return fetchOriginal(reescrita, opcoes);
      }
      if (typeof Request !== 'undefined' && entrada instanceof Request) {
        const reescrita = reescreverCaminhoPdfjs(entrada.url);
        if (reescrita !== entrada.url) registrarReal('pdfjsDados', entrada.url);
        return fetchOriginal(new Request(reescrita, entrada), opcoes);
      }
      return fetchOriginal(entrada, opcoes);
    };
  }
}

/* B.11 (B8#4): o texto das instruções é o integral da 1.5.3
   (`openCodePrompt`), montado em `instrucoes-tutor.mjs` e publicado no canal
   real de instruções da sessão; o perfil vem de `casca_tutor_perfil` (Rust). */

/** @param {unknown} valor @returns {string} */
function umaLinha(valor) {
  return typeof valor === 'string' ? valor.replace(/[\r\n\u2028\u2029]+/g, ' ').trim() : '';
}

/** @param {unknown} valor @returns {number} bytes UTF-8 sem Buffer (navegador) */
function tamanhoUtf8(valor) {
  const texto = String(valor || '');
  let total = 0;
  for (const caractere of texto) {
    const codigo = caractere.codePointAt(0) || 0;
    total += codigo < 0x80 ? 1 : codigo < 0x800 ? 2 : codigo < 0x10000 ? 3 : 4;
  }
  return total;
}

/* Exportação da conversa (B11-exportchat, P0 da revisão da biblioteca):
   o espelho local do `exportConversationMarkdown` fiel
   (`desk/src/agents/history.cjs:405-428`) + do nome de arquivo do host
   (`desk/chat-export-host.cjs:66-68`), sobre o histórico já convertido
   (`converterHistoricoTutor` devolve a forma normalizada que o fiel
   normaliza de novo). Espelho local — e não import do renderer — porque
   o bloco embutido do `casca.html` remove os imports que não estejam na
   lista de módulos embutidos do gerador. */

/** Rótulos do arquivo exportado, nos dois idiomas da 1.5.3 (`export.*`,
 * `talk.imageMarkedPage*`, `err.opencode.recordMissing` dos locales). */
const ROTULOS_EXPORTACAO = {
  'pt-BR': {
    you: 'Você', imageAttached: '[imagem anexada]',
    fallbackCourse: 'matéria', fallbackName: 'materia',
    exportedOn: (/** @type {string} */ iso) => `Exportado em ${iso}`,
    imageMarkedPage: (/** @type {number} */ page, /** @type {string} */ file) => file ? `Página ${page} de ${file} com marcas do tutor` : `Página ${page} do PDF com marcas do tutor`,
    registroIndisponivel: 'O registro desta sessão está indisponível. O arquivo foi preservado; comece outra sessão.',
  },
  en: {
    you: 'You', imageAttached: '[image attached]',
    fallbackCourse: 'course', fallbackName: 'course',
    exportedOn: (/** @type {string} */ iso) => `Exported on ${iso}`,
    imageMarkedPage: (/** @type {number} */ page, /** @type {string} */ file) => file ? `Page ${page} of ${file} with tutor marks` : `PDF page ${page} with tutor marks`,
    registroIndisponivel: 'The record of this session is unavailable. The file was kept; start another session.',
  },
};

/** @param {unknown} idioma @returns {typeof ROTULOS_EXPORTACAO['pt-BR']} */
function rotulosDeExportacao(idioma) {
  return idioma === 'en' ? ROTULOS_EXPORTACAO.en : ROTULOS_EXPORTACAO['pt-BR'];
}

/** Envio só com imagem (#109 fiel): a marca `[Só imagem]` abre o texto
 * guardado; na exportação, marca e frase padrão não entram no arquivo. */
function ehEnvioSoImagemExportacao(/** @type {unknown} */ texto) {
  return typeof texto === 'string' && texto.startsWith('[Só imagem]\n');
}

/** Lê o marcador `mesa-pdf-mark:<página>:<arquivo>` do `source` da imagem
 * (espelho do `markOf` fiel, `marked-pages.mjs:37`). */
function marcaPdfDe(/** @type {unknown} */ source) {
  const match = /^mesa-pdf-mark:(\d+):(.*)$/.exec(String(source || ''));
  if (!match) return null;
  return {page: Number(match[1]), file: match[2].replace(/#call=[^#]*$/, '')};
}

/** O nome do PDF vem do marcador e é texto do usuário: no `alt` ele não
 * fecha o colchete nem injeta HTML (espelho do fiel). */
function escaparAltMarkdownExportacao(/** @type {unknown} */ texto) {
  return String(texto).replace(/[\\[\]<>]/g, (char) => `\\${char}`).replace(/[\r\n]+/g, ' ');
}

/** O título da seção do assistente por motor (`EXPORT_ENGINE_NAMES`
 * fiel: claude→Claude, opencode→OpenCode, resto→Pi). */
function nomeMotorNaExportacao(/** @type {unknown} */ motor) {
  return motor === 'claude' ? 'Claude' : motor === 'opencode' ? 'OpenCode' : 'Pi';
}

/**
 * O corpo Markdown da exportação, no formato fiel: cabeçalho datado,
 * `## Você`/motor por mensagem, texto trimado, imagem marcada como
 * `![alt](data:…)` e imagem comum como `[imagem anexada]`; partes de
 * ferramenta/pensamento não entram e mensagem sem texto/imagem não gera
 * seção.
 * @param {{cursoNome: string, motor: string, mensagens: any[],
 *   marcasTurno?: unknown[], rotulos: ReturnType<typeof rotulosDeExportacao>, agora: Date}} entrada
 * @returns {string}
 */
function corpoMarkdownExportacao({cursoNome, motor, mensagens, marcasTurno = [], rotulos, agora}) {
  const partes = [];
  for (const mensagem of injetarMarcasTurno(mensagens, marcasTurno)) {
    if (!mensagem || (mensagem.role !== 'user' && mensagem.role !== 'assistant')) continue;
    if (mensagem.turnMark && typeof mensagem.turnMark.text === 'string' && mensagem.turnMark.text.trim()) {
      partes.push(`## ${nomeMotorNaExportacao(motor)}\n\n> ${mensagem.turnMark.text.trim()}`);
      continue;
    }
    let texto = '';
    for (const parte of Array.isArray(mensagem.content) ? mensagem.content : []) {
      if (parte?.type === 'text' && !(mensagem.role === 'user' && ehEnvioSoImagemExportacao(parte.text))) {
        texto += (texto ? '\n' : '') + String(parte.text || '');
      } else if (parte?.type === 'image') {
        const marca = marcaPdfDe(parte.source);
        if (marca && typeof parte.data === 'string' && parte.data) {
          const alt = escaparAltMarkdownExportacao(rotulos.imageMarkedPage(marca.page, marca.file));
          texto += `${texto ? '\n' : ''}![${alt}](data:${parte.mimeType};base64,${parte.data})`;
        } else texto += (texto ? '\n' : '') + rotulos.imageAttached;
      }
    }
    if (!texto.trim()) continue;
    partes.push(`## ${mensagem.role === 'user' ? rotulos.you : nomeMotorNaExportacao(motor)}\n\n${texto.trim()}`);
  }
  return `# Summa — ${cursoNome}\n\n${rotulos.exportedOn(agora.toISOString())}\n\n`
    + (partes.length ? partes.join('\n\n') + '\n' : '');
}

/** O nome do arquivo exportado, como o fiel: `Mesa — <curso seguro> —
 * AAAA-MM-DD HH.mm.md` no horário local. */
function nomeArquivoExportacao(/** @type {string} */ cursoNome, /** @type {Date} */ agora, /** @type {ReturnType<typeof rotulosDeExportacao>} */ rotulos) {
  const seguro = cursoNome.replace(/[\\/:*?"<>|]+/g, '-').replace(/^[\s.]+|[\s.]+$/g, '').trim() || rotulos.fallbackName;
  const pad = (/** @type {number} */ n) => String(n).padStart(2, '0');
  return `Mesa — ${seguro} — ${agora.getFullYear()}-${pad(agora.getMonth() + 1)}-${pad(agora.getDate())} ${pad(agora.getHours())}.${pad(agora.getMinutes())}.md`;
}

/** Padrão de referência aberta no formato do OpenCode (`studycontext.cjs`). */
function formatarRef(caminho, pagina) {
  const at = Math.max(1, Math.trunc(Number(pagina)) || 1);
  return `${umaLinha(caminho)} (p. ${at})`;
}

/**
 * O bloco de contexto da Mesa do turno (`buildStudyContext` da 1.5.3, no
 * recorte com acesso aqui: referências abertas e captura de imagem; curso,
 * exercício ativo e rascunho ficam de fora — DECISÃO B.8 nº 5). Sem captura
 * nova e com o contexto igual ao do turno anterior da sessão, o bloco não
 * volta (a regra nº 1 do núcleo).
 * @param {any} payload o envio do renderer
 * @param {string} chaveAnterior a chave do último envio da sessão
 * @returns {{bloco: string, chave: string}}
 */
function blocoDeContexto(payload, chaveAnterior) {
  const refs = (Array.isArray(payload?.refs) ? payload.refs : [])
    .slice(0, 2)
    .filter((/** @type {any} */ ref) => ref && typeof ref.path === 'string' && ref.path)
    .map((/** @type {any} */ ref) => formatarRef(ref.path, ref.page));
  const imagens = Array.isArray(payload?.images) ? payload.images : [];
  const captura = imagens.find((/** @type {any} */ imagem) => imagem && typeof imagem.capturedAt === 'number');
  /** @type {{time: string, exercise: string, matches: boolean, app: string} | null} */
  let fatoCaptura = null;
  if (captura) {
    let hora = '';
    try { hora = new Date(captura.capturedAt).toLocaleTimeString('pt-BR', {hour: '2-digit', minute: '2-digit'}); } catch { hora = ''; }
    if (hora) {
      const exercicio = umaLinha(captura.exercise);
      const app = umaLinha(captura.app).slice(0, 120);
      fatoCaptura = {time: hora, exercise: exercicio, matches: exercicio === '', app};
    }
  }
  const chave = JSON.stringify([refs, fatoCaptura ? 'captura' : '']);
  if (!refs.length && !fatoCaptura) return {bloco: '', chave};
  if (!fatoCaptura && chave === chaveAnterior) return {bloco: '', chave};
  const linhas = ['[Contexto da Mesa]'];
  if (refs.length) {
    linhas.push('- referências abertas na mesa (abertas, não lidas por você):');
    for (const ref of refs) linhas.push(`  · ${ref}`);
  }
  if (fatoCaptura) {
    const janela = fatoCaptura.app && fatoCaptura.app !== 'Xournal++' ? `janela de ${fatoCaptura.app}` : 'janela do Xournal++';
    linhas.push(`captura desta mensagem: ${janela} às ${fatoCaptura.time}, do exercício ${fatoCaptura.exercise}`);
  }
  return {bloco: linhas.join('\n'), chave};
}

/**
 * O bloco dos PDFs anexados (`buildPdfAttachments` da 1.5.3): caminho e
 * total de páginas; o conteúdo não viaja na mensagem.
 * @param {any} payload @returns {string}
 */
function blocoDePdfs(payload) {
  const pdfs = (Array.isArray(payload?.pdfs) ? payload.pdfs : [])
    .filter((/** @type {any} */ pdf) => pdf && typeof pdf.path === 'string' && pdf.path)
    .slice(0, 4);
  if (!pdfs.length) return '';
  const linhas = ['[PDFs anexados a esta mensagem]'];
  for (const pdf of pdfs) {
    const total = Math.max(1, Math.trunc(Number(pdf.pages)) || 1);
    linhas.push(`  · ${umaLinha(pdf.name) || umaLinha(pdf.path)} (${total} ${total === 1 ? 'página' : 'páginas'}) — ${umaLinha(pdf.path)}`);
  }
  linhas.push('Leia com mesa_ler_pdf, página a página. O arquivo não está nesta mensagem.');
  return linhas.join('\n');
}

/** As instruções `@` aceitas e o bloco delas (`mentionBlock` da 1.5.3). */
const INSTRUCOES_MENCAO = {
  geogebra: 'O aluno pediu a ferramenta geogebra: use-a nesta resposta, em vez de só descrever a construção.',
  atividade: 'O aluno pediu uma atividade: use a ferramenta criar_atividade com kind "atividade" nesta resposta, para ele prever e conferir.',
  visualizar: 'O aluno pediu uma visualização: use a ferramenta criar_atividade com kind "visualizacao" nesta resposta.',
  pdf: 'O aluno pediu um PDF: use a ferramenta criar_pdf nesta resposta.',
};

/**
 * O bloco da pergunta sobre uma peça (`pieceAskBlock` da 1.5.3): a peça já
 * publicada entra como contexto nomeado, sem reenviar o conteúdo.
 * @param {any} payload @returns {string}
 */
function blocoDePeca(payload) {
  const pedido = payload?.pieceAsk;
  if (!pedido || typeof pedido !== 'object') return '';
  const titulo = umaLinha(pedido.title);
  const id = umaLinha(pedido.id);
  const tipo = umaLinha(pedido.kind) || 'atividade';
  if (!titulo && !id) return '';
  return `\n\n[Peça publicada na Mesa: ${titulo || id} (${tipo})]\nO aluno pergunta sobre a peça acima, já mostrada na conversa. Responda sobre ela; só crie outra se ele pedir.`;
}

/**
 * As partes de arquivo do envio (`encodePromptImages` da 1.5.3): cada imagem
 * do renderer vira `{type:'file', mime, uri}` com o data URL de verdade.
 * A chave do serve real é `uri` (HTTP 400 "Missing key at files[0][uri]"
 * com `url`, medido na cópia isolada — xournal-e2e).
 * @param {any} payload @returns {Array<{type: string, mime: string, uri: string}>}
 */
function partesDeImagem(payload) {
  const imagens = Array.isArray(payload?.images) ? payload.images : [];
  /** @type {Array<{type: string, mime: string, uri: string}>} */
  const partes = [];
  for (const imagem of imagens) {
    const url = typeof imagem?.dataUrl === 'string' ? imagem.dataUrl : '';
    const casamento = /^data:([^;,]+);base64,/.exec(url);
    if (!casamento) continue;
    partes.push({type: 'file', mime: casamento[1], uri: url});
  }
  return partes;
}

/**
 * A pasta própria da conversa (`<runtime>/opencode-workspaces/<id do
 * descritor>`), criada pelo comando Rust no mesmo momento da fiel
 * (`prepareNative`/`prepareSide`, `tutor-engine-host.cjs:230,251`): o id é o
 * UUID do descritor (`record.id` da fiel). Devolve o caminho mandado em
 * `location.directory` do `POST /api/session`.
 * @param {(comando: string, args?: Record<string, unknown>) => Promise<any>} invoke
 * @param {string | {id?: string} | null | undefined} descricao id do descritor
 * @returns {Promise<string>}
 */
export async function pastaDaConversa(invoke, descricao) {
  const idRegistro = String(typeof descricao === 'string' ? descricao : descricao?.id || '');
  const pasta = await invoke('casca_tutor_pasta_conversa', {id: idRegistro});
  if (typeof pasta !== 'string' || !pasta) {
    throw Error(`pasta da conversa: recebido ${JSON.stringify(pasta)} do comando casca_tutor_pasta_conversa para o descritor ${JSON.stringify(idRegistro)}; esperado o caminho da pasta da conversa.`);
  }
  return pasta;
}

const LIMITE_PAGINAS_HISTORICO = 200;

/** Lista de mensagens de uma página (`messageList` fiel, `opencode-history.cjs:17-22`). */
function listaDaPaginaDoHistorico(/** @type {any} */ payload) {
  if (Array.isArray(payload)) return payload;
  const dados = payload && typeof payload === 'object' ? payload.data : null;
  return Array.isArray(dados) ? dados : [];
}

/** Próximo cursor da página (`nextCursor` fiel, `opencode-history.cjs:30-34`). */
function proximoCursorDaPagina(/** @type {any} */ payload) {
  const cursor = payload && typeof payload === 'object' ? payload.cursor : null;
  const proximo = cursor && typeof cursor === 'object' ? cursor.next : null;
  return typeof proximo === 'string' ? proximo : '';
}

/**
 * Todas as páginas de `GET /api/session/<id>/message` como `allMessages` fiel
 * (`opencode-history.cjs:154-167`): primeira página com `order=asc`, as
 * seguintes com `cursor.next`, até 200 páginas. Resposta não-ok para e devolve
 * o parcial já lido; exceção de transporte propaga; o teto devolve os itens
 * lidos sem marca de incompleto (a fiel não marca `historyComplete = false`).
 * @param {(metodo: string, rota: string, corpo?: unknown) => Promise<{status: number, payload: unknown}>} tutorHttp
 * @param {string} serverId
 * @returns {Promise<unknown[]>}
 */
export async function lerHistoricoPaginadoTutor(tutorHttp, serverId) {
  const itens = [];
  let consulta = new URLSearchParams({order: 'asc'}).toString();
  for (let pagina = 0; pagina < LIMITE_PAGINAS_HISTORICO; pagina += 1) {
    const resposta = await tutorHttp('GET', `/api/session/${encodeURIComponent(serverId)}/message?${consulta}`);
    if (resposta?.status !== 200) break;
    itens.push(...listaDaPaginaDoHistorico(resposta.payload));
    const proximo = proximoCursorDaPagina(resposta.payload);
    if (!proximo) break;
    consulta = new URLSearchParams({cursor: proximo}).toString();
  }
  return itens;
}

/**
 * Abre ou garante a conversa no `opencode serve`, como o `openSession` fiel
 * (`opencode-adapter.cjs:171-186`): cria a pasta própria (`pastaDaConversa`),
 * registra o MCP `mesa` na pasta antes do admit (quando `registrarMcp` é
 * função) e manda o `POST /api/session` — sem `id` na conversa nova, com o
 * `id` da sessão já aberta na retomada — validado por
 * `admitirSessaoDaResposta`, a dona única do contrato de admissão para
 * principal, lateral, legado e tinta. `antesDoPost` cobre a retomada adotada
 * que consulta o servidor antes (GET): quando a sessão já existe, não há POST.
 * @param {{invoke: (c: string, a?: Record<string, unknown>) => Promise<any>,
 *   tutorHttp: (m: string, r: string, c?: unknown) => Promise<any>,
 *   idConversa: string | {id?: string} | null | undefined,
 *   sessaoAtual?: string, titulo?: string,
 *   registrarMcp?: ((pasta: string) => Promise<any>) | null,
 *   antesDoPost?: (() => Promise<boolean>) | null,
 *   registrarReal?: (n: string, d: unknown) => void,
 *   registrarChamada?: (n: string, d: unknown) => void}} opcoes
 * @returns {Promise<{pasta: string, mcp: any, idSessao: string}>}
 */
export async function abrirConversaNoServe(opcoes) {
  const {invoke, tutorHttp, idConversa, sessaoAtual = '', titulo = tituloSessaoServidorTutor(),
    antesDoPost = null, registrarReal = () => {}, registrarChamada = () => {}} = opcoes;
  const registrarMcp = Object.hasOwn(opcoes, 'registrarMcp')
    ? opcoes.registrarMcp
    : (pasta) => registrarMcpMesaNaPasta({invoke, tutorHttp, pasta, registrarReal, registrarChamada});
  const pasta = await pastaDaConversa(invoke, idConversa);
  const mcp = typeof registrarMcp === 'function' ? await registrarMcp(pasta) : null;
  if (typeof antesDoPost === 'function' && await antesDoPost()) {
    return {pasta, mcp, idSessao: String(sessaoAtual || '')};
  }
  const criada = await tutorHttp('POST', '/api/session', {
    ...(sessaoAtual ? {id: sessaoAtual} : {}), title: titulo, location: {directory: pasta},
    ...(opcoes.model ? {model: opcoes.model} : {}),
  });
  const idSessao = admitirSessaoDaResposta(criada, {sessaoAtual, registrarChamada});
  return {pasta, mcp, idSessao};
}

const LIMITE_PADRAO_INSTRUCOES_BYTES = 7000;
const CHAVE_MESA_INSTRUCAO = /^mesa(?:\.\d+)?$/;

/** @param {unknown} resposta @returns {boolean} */
function instrucaoAceita(resposta) {
  const status = Number(/** @type {any} */ (resposta)?.status);
  return Number.isFinite(status) && status >= 200 && status < 300;
}

/**
 * Pedaços do prompt em até `maxBytes` UTF-8 (`chunksOf` fiel,
 * `opencode-instructions.cjs:21-34`); null se um caractere sozinho não cabe.
 * @param {unknown} texto @param {number} maxBytes
 * @returns {string[]|null}
 */
function fatiarInstrucaoEmBytes(texto, maxBytes) {
  const origem = String(texto || '');
  /** @type {string[]} */
  const partes = [];
  let resto = origem;
  while (resto) {
    let fim = resto.length;
    while (fim > 0 && tamanhoUtf8(resto.slice(0, fim)) > maxBytes) fim -= 1;
    if (!fim) return null;
    partes.push(resto.slice(0, fim));
    resto = resto.slice(fim);
  }
  return partes;
}

/**
 * Apaga entradas `mesa`/`mesa.N` que sobraram de uma publicação anterior
 * (`deleteStale` fiel, `opencode-instructions.cjs:60-73`).
 * @param {(m: string, r: string, c?: unknown) => Promise<any>} tutorHttp
 * @param {string} base rota `/instructions/entries` da sessão
 * @param {Set<string>} manter chaves da publicação atual
 */
async function apagarInstrucoesObsoletas(tutorHttp, base, manter) {
  const listada = await tutorHttp('GET', base).catch(() => null);
  const payload = listada?.payload;
  const data = instrucaoAceita(listada) && payload && typeof payload === 'object' && !Array.isArray(payload)
    && Array.isArray(payload.data) ? payload.data : [];
  for (const entrada of data) {
    const chave = String(entrada?.key || '');
    if (!CHAVE_MESA_INSTRUCAO.test(chave) || manter.has(chave)) continue;
    await tutorHttp('DELETE', `${base}/${encodeURIComponent(chave)}`).catch(() => {});
  }
}

/**
 * Publica o prompt no canal em fatias de até `limiteBytes`; em 413 refaz com
 * o `maxBytes` informado pelo servidor ou metade do teto atual
 * (`publishSessionInstructions` fiel, `opencode-instructions.cjs:85-103`).
 * @param {{tutorHttp: (m: string, r: string, c?: unknown) => Promise<any>, base: string, texto: string, limiteBytes: number}} opcoes
 * @returns {Promise<{publicou: boolean, entradas: number}>}
 */
async function publicarInstrucoesEmFatias({tutorHttp, base, texto, limiteBytes}) {
  const partes = fatiarInstrucaoEmBytes(texto, limiteBytes);
  if (!partes || !partes.length) return {publicou: false, entradas: 0};
  /** @type {string[]} */
  const chaves = [];
  for (let indice = 0; indice < partes.length; indice += 1) {
    const chave = indice === 0 ? 'mesa' : `mesa.${indice}`;
    const rota = `${base}/${encodeURIComponent(chave)}`;
    let resposta = await tutorHttp('PUT', rota, {value: partes[indice]}).catch(() => null);
    if (resposta?.status === 400) {
      resposta = await tutorHttp('PUT', rota, {value: {text: partes[indice]}}).catch(() => null);
    }
    if (resposta?.status === 413 && limiteBytes > 512) {
      const payload = resposta.payload;
      const informado = Number(payload && typeof payload === 'object' && !Array.isArray(payload) ? payload.maxBytes : 0);
      const proximo = informado >= 512 && informado < limiteBytes ? informado : Math.floor(limiteBytes / 2);
      return publicarInstrucoesEmFatias({tutorHttp, base, texto, limiteBytes: proximo});
    }
    if (!instrucaoAceita(resposta)) return {publicou: false, entradas: 0};
    chaves.push(chave);
  }
  await apagarInstrucoesObsoletas(tutorHttp, base, new Set(chaves));
  return {publicou: true, entradas: chaves.length};
}

/**
 * Publica o prompt do tutor no canal de instruções da sessão (`mesa`, `mesa.1`…),
 * espelho fiel de `publishSessionInstructions` (`opencode-instructions.cjs:85-103`):
 * fatias de até 7000 bytes UTF-8 em `PUT …/instructions/entries/<chave>` com
 * `{value: parte}` (e `{value:{text: parte}}` quando o servidor responde 400);
 * em 413 reduz o teto para o `maxBytes` informado ou metade até caber (`:93-97`);
 * ao final apaga entradas `mesa*` obsoletas (`deleteStale`, `:60-73,101`).
 * Devolve false quando o canal não existe/recusa; quem chama usa o prefixo marcado.
 * @param {{tutorHttp: (m: string, r: string, c?: unknown) => Promise<any>, serverId: string, texto: string, registrarReal?: (n: string, d: unknown) => void}} opcoes
 * @returns {Promise<boolean>}
 */
export async function publicarInstrucoesTutor({tutorHttp, serverId, texto, registrarReal = () => {}}) {
  const base = `/api/experimental/session/${encodeURIComponent(serverId)}/instructions/entries`;
  const publicou = await publicarInstrucoesEmFatias({tutorHttp, base, texto, limiteBytes: LIMITE_PADRAO_INSTRUCOES_BYTES});
  if (!publicou.publicou) return false;
  registrarReal('instrucoes', `prompt base publicado no canal de instruções (${publicou.entradas} entrada(s))`);
  return true;
}

/**
 * Métodos `desk.*` do tutor fake (B.3) para espalhar no objeto do shim:
 * cada um só é real com o fake ligado; desligado, devolve o stub nomeado
 * do caminho B.1/B.2. O estado e o transporte moram no shim (dependências
 * por parâmetro); aqui ficam só os contratos com o renderer.
 * @param {{tutorLigado: () => boolean, registrarReal: (n: string, d: unknown) => void,
 *   registrarChamada: (n: string, d: unknown) => void, stubNomeado: (n: string) => any,
 *   garantirTutor: () => Promise<void>, tutorHttp: (m: string, r: string, c?: unknown) => Promise<any>,
 *   lerCatalogoTutor: () => Promise<Array<Record<string, any>>>,
 *   selecaoCorrenteTutor: (m: Array<Record<string, any>>) => Promise<any>,
 *   definirSelecaoTutor: (selecao: string) => Promise<void>,
 *   niveisTutor: (m: Array<Record<string, any>>) => string[],
 *   estadoTutor: (m: Array<Record<string, any>>) => Record<string, unknown>,
 *   usoTutor: () => Promise<any>, metaTutor: (m: Array<Record<string, any>>) => Record<string, unknown> | Promise<Record<string, unknown>>,
 *   tradutorTutor: any, emitirParaRenderer: (evento: Record<string, unknown>) => void,
 *   estadoEnviosTutor?: {emCurso: number}, configurandoTutor?: () => boolean,
 *   estaEntregaIncerta?: () => boolean | Promise<boolean>, marcarEntregaIncerta?: () => void | Promise<void>,
 *   geracaoServe?: () => number,
 *   tutorReal?: () => boolean,
 *   invoke: (c: string, a?: Record<string, unknown>) => Promise<any>,
 *   tutorBinario: () => string,
 *   instrucoesFatos?: () => Record<string, unknown>,
 *   sessaoAtualTutor: () => Promise<any>, trocarSessaoAtual: (descritor: any) => void,
 *   capasDeSessao?: (descritor: any) => any,
 *   registrarFalhaGravacao?: (origem: string, erro: unknown) => void,
 *   registrarGravacaoOk?: () => void,
 *   turnoRevisavel?: () => boolean,
 *   lembrarTurnoAluno?: (conversaId: string, texto: string, revisavel: boolean) => void,
 *   cursoDoPrompt?: () => string,
 *   registrarPromptAceito?: (prompt: {id: string, courseId: string, engine: string, model: string, attempt?: number, exercise?: string}) => Promise<void>,
 *   recusaRodada?: () => string | Promise<string>,
 *   iniciarEntrega?: () => void,
 *   autorizarPdfsChat?: (pdfs: any[]) => Promise<{pdfs: any[], ignorados: string[]}>,
 *   lerResume?: () => Promise<any>,
 *   idiomaUi?: () => string, idiomaTutor?: () => string,
 *   fatosExportacao?: () => {cursoId: string, cursoNome: string},
 *   capturarDisponivel?: () => boolean,
 *   ponteTutorSubida?: () => boolean,
 *   historicoCompleto?: (() => boolean) | boolean,
 *   markerizarHistorico?: (mensagens: any[], sessao: string) => Promise<any[]>,
 *   sincronizarHistoricoLateral?: () => Promise<void>}} deps a fiação do shim
 * @returns {Record<string, any>} métodos para o `deskReal`
 */
export function criarMetodosTutor(deps) {
  const {tutorLigado, registrarReal, registrarChamada, stubNomeado, garantirTutor, tutorHttp,
    lerCatalogoTutor, selecaoCorrenteTutor, definirSelecaoTutor, niveisTutor, estadoTutor, usoTutor, metaTutor,
    tradutorTutor, emitirParaRenderer, invoke} = deps;
  /* Envios em voo (prompt e refazer): `_sending`/`_retrying` do serviço fiel
     (`service.cjs:280,399-406,435`) contam em `health.isRunning` e bloqueiam
     envio/controles. O objeto pode vir do shim-boot para compartilhar o
     contador entre módulos; sem ele, o módulo usa o seu. */
  const estadoEnvios = deps.estadoEnviosTutor || {emCurso: 0};
  const turnoPrincipal = deps.turnoPrincipal || criarTurnoPrincipal({invoke});
  /** @returns {Promise<Record<string, unknown>>} metadados da conversa (async: cards/descritor) */
  async function metaDaConversa(modelos) {
    if (typeof metaTutor !== 'function') return {};
    const meta = await metaTutor(modelos);
    return meta && typeof meta === 'object' ? meta : {};
  }
  /** @returns {Promise<Array<Record<string, any>>>} cartões públicos da sessão */
  async function cartoesDaSessao(descritor) {
    if (typeof deps.capasDeSessao !== 'function') return [];
    try {
      const lista = await deps.capasDeSessao(descritor);
      return Array.isArray(lista) ? lista : [];
    } catch { return []; }
  }
  /* R1 (revisão geral B.11): o `resume` dos payloads de sessão é o mesmo
     registro do boot (`setResumeRecord(data.resume)` no renderer); sem a
     dependência, null como antes. */
  async function resumeDaSessao() {
    return typeof deps.lerResume === 'function' ? await deps.lerResume().catch(() => null) : null;
  }
  /** @type {{serverId: string, text: string, files: any[], modelo: string, messageId?: string} | null} */
  let ultimoTurno = null;
  /** @template T @param {() => Promise<T>} trabalho @returns {Promise<T>} */
  async function contandoEnvio(trabalho) {
    estadoEnvios.emCurso += 1;
    try { return await trabalho(); } finally { estadoEnvios.emCurso -= 1; }
  }
  /** @type {Map<string, string>} chave do contexto já enviado, por sessão */
  const contextosEnviados = new Map();
  /** Pastas com o MCP `mesa` já registrado nesta geração do servidor. */
  const mcpRegistradoPorPasta = new Set();
  /** Pastas cujo último registro/conferência do MCP `mesa` não conectou (#55). */
  const mcpIndisponivelPorPasta = new Set();
  /** Estado da nota do MCP já publicado no prompt de cada sessão. */
  const mcpNotaPublicadaPorSessao = new Map();
  /** Último estado do MCP sincronizado no prompt de cada sessão (canal ou prefixo). */
  const mcpEstadoSincronizadoPorSessao = new Map();
  /** Modo de instruções por sessão como o `instructionMode` fiel (`opencode-adapter.cjs:233-239`). */
  const modoInstrucoesPorSessao = new Map();
  /** Sessões cujo prefixo marcado já foi armado neste bind (`prefixArmed` fiel, `opencode-adapter.cjs:393-394`). */
  const prefixoArmadoPorSessao = new Set();
  /** Último prompt montado por sessão, para `visibleHistory` na leitura (`opencode-adapter.cjs:429-431`). */
  const promptPorSessao = new Map();
  const chaveMcpDaPasta = (/** @type {string} */ pasta) => `${deps.geracaoServe?.() ?? 0}\0${pasta}`;
  const chaveNotaDaSessao = (/** @type {string} */ sessao) => `${deps.geracaoServe?.() ?? 0}\0${sessao}`;
  function anotarMcpDaPasta(/** @type {string} */ pasta, /** @type {any} */ desfecho) {
    const chave = chaveMcpDaPasta(pasta);
    if (desfecho?.connected === true) {
      mcpRegistradoPorPasta.add(chave);
      mcpIndisponivelPorPasta.delete(chave);
    } else {
      mcpIndisponivelPorPasta.add(chave);
    }
    return desfecho;
  }
  const mcpIndisponivelNaPasta = (/** @type {string} */ pasta) => mcpIndisponivelPorPasta.has(chaveMcpDaPasta(pasta));
  /** Aviso `OPENCODE_MCP_FAILED` do adaptador fiel (`opencode-adapter.cjs:261`):
   *  `desk_warn` ao renderer com a mensagem marcada do catálogo fiel, que o
   *  chat principal vira toast (`chat-events.mjs:283-285`). */
  function avisarMcpFalho(/** @type {any} */ desfecho, /** @type {string} */ conversationId) {
    if (desfecho?.connected === true || typeof emitirParaRenderer !== 'function') return;
    emitirParaRenderer({
      type: 'desk_warn', conversationId,
      message: mensagemFalhaMcp(desfecho?.status), code: 'OPENCODE_MCP_FAILED',
    });
  }
  async function registrarMcpNaPasta(/** @type {string} */ pasta, /** @type {boolean} */ notificar = true, /** @type {string} */ conversationId = '') {
    const desfecho = anotarMcpDaPasta(pasta, await registrarMcpMesaNaPasta({invoke, tutorHttp, pasta, registrarReal, registrarChamada}));
    if (notificar) avisarMcpFalho(desfecho, conversationId);
    return desfecho;
  }
  async function garantirMcpNaPasta(/** @type {string} */ pasta, /** @type {string} */ conversationId = '') {
    const eraIndisponivel = mcpIndisponivelNaPasta(pasta);
    const desfecho = anotarMcpDaPasta(pasta, await garantirMcpMesaNaPasta({invoke, tutorHttp, pasta, registrarReal, registrarChamada}));
    if (!eraIndisponivel) avisarMcpFalho(desfecho, conversationId);
    return desfecho;
  }

  /** A loja das sessões do tutor na pasta da casca (`tutor-sessoes.json`),
   *  já no formato do descritor da fiel (entrada antiga migra ao ser lida). */
  async function lerLojaSessoes(persistir = false) {
    return await lerLojaTutor(invoke, {persistir});
  }

  /** Grava a loja contando falha/sucesso no watchdog do shim (R10, o mesmo
   *  do save principal); sem a dependência, loga nomeado em vez de engolir.
   *  Nunca lança, como o `persist` fiel (`session-library-host.cjs:38`).
   *  @param {any} loja */
  async function gravarLojaSessoes(loja) {
    try {
      await invoke('casca_estudo_gravar', {nome: 'tutor-sessoes.json', texto: JSON.stringify(loja)});
      if (typeof deps.registrarGravacaoOk === 'function') deps.registrarGravacaoOk();
      return true;
    } catch (erro) {
      if (typeof deps.registrarFalhaGravacao === 'function') {
        deps.registrarFalhaGravacao('tutorSessoes.gravar', erro);
      } else {
        registrarChamada('tutorSessoes.gravar', `falha ao gravar tutor-sessoes.json: ${erro}`);
      }
      return false;
    }
  }

  async function gravarNovaSessao(/** @type {any} */ loja) {
    /* Falha ao gravar o descritor só loga e segue, como o recordSessionId fiel
       (`opencode-session-record.mts:8-10,42-58`; `opencode-adapter.cjs:385-400`;
       `tutor-prompt-host.cjs:168-171`). A ordem do host fiel fica: grava o
       descritor antes de trocar a conversa (`session-library-host.cjs:116-119`;
       `conversations.cjs:230-276`). */
    await gravarLojaSessoes(loja);
  }

  /** O descritor público da sessão (os dois formatos que o renderer lê):
   *  nos payloads `sessions` ele espelha `courseSessions()` fiel, que não
   *  tem `title` — o rótulo do cabeçalho é só `label`. */
  function descritorPublico(descricao) {
    return {
      id: descricao.id, nativeSessionId: descricao.nativeSessionId ?? null,
      file: descricao.path, path: descricao.path,
      label: descricao.label,
      preview: descricao.preview || '', at: descricao.started || 0, started: descricao.started || 0,
      engine: descricao.engine || 'opencode', origin: descricao.origin || 'mesa',
      model: descricao.model || '',
    };
  }

  /** A linha do seletor de histórico: o `conversationList` fiel
   *  (`sidechat-store.cjs:243`) tem `title` = rótulo da sessão. */
  function descritorConversa(descricao) {
    return {...descritorPublico(descricao), title: descricao.label};
  }

  function descricaoPecaPublica(p) {
    return String(p?.description ?? p?.title ?? '').trim();
  }

  /** Erro de descritor nomeado no log (mesmo watchdog de nome do shim). */
  function registrarErroDescritor(id, erro) {
    registrarChamada('conversaGravar', `descritor da conversa ${String(id || '?')}: ${erro}`);
  }

  /** Grava a fase de entrega no sidecar sem derrubar o envio (falha só loga). */
  async function registrarEntregaDoTurno(descricao, nomeConversa, id, status) {
    try { await turnoPrincipal.registrarEntrega({nomeConversa, id, status}); }
    catch (erro) { registrarErroDescritor(descricao.id, erro); }
  }

  /** Cria o descritor nativo da conversa se ainda não existe (sessão antiga do
   *  porte ganha o arquivo da fiel na primeira leitura; legado fica no leitor
   *  legado). Devolve o registro válido ou null. */
  async function garantirDescritorSessao(descricao) {
    if (!descricao || typeof descricao.id !== 'string' || !descricao.id) return null;
    const lido = await recuperarConversaNativa(invoke, descricao.id).catch(() => null);
    if (lido) return lido;
    if (descricao.legadoRaiz || await existeConversaNativa(invoke, descricao.id)) return null;
    const descritor = criarConversaNativa({
      id: descricao.id,
      engine: descricao.engine === 'claude' ? 'claude' : 'opencode',
      courseId: String(descricao.courseId || deps.cursoDoPrompt?.() || ''),
      started: Number.isFinite(descricao.started) ? descricao.started : Date.now(),
      preview: typeof descricao.preview === 'string' ? descricao.preview : '',
      ...(typeof descricao.model === 'string' && descricao.model ? {model: descricao.model} : {}),
    });
    let gravado;
    try { gravado = await gravarConversaNativa(invoke, descritor); }
    catch (erro) { registrarErroDescritor(descricao.id, erro); return null; }
    if (typeof gravado !== 'string' || !gravado) return null;
    if (typeof descricao.nativeSessionId === 'string' && descricao.nativeSessionId) {
      try { await atualizarConversaNativa(invoke, descricao.id, {nativeSessionId: descricao.nativeSessionId}); }
      catch (erro) { registrarErroDescritor(descricao.id, erro); }
    }
    return (await lerConversaNativa(invoke, descricao.id).catch(() => null)) || descritor;
  }

  /** Lê o descritor da sessão e o mantém coerente com o registro vivo, como
   *  `prepareNative`/`onSessionId`/`onMessages` fiéis: o `ses_` que falta no
   *  descritor é gravado uma vez; prévia/início/modelo do descritor mandam. */
  async function sincronizarDescritorSessao(descricao) {
    let registro = await garantirDescritorSessao(descricao);
    if (!registro) return {registro: null, mudouDescricao: false};
    let mudouDescricao = false;
    if (registro.nativeSessionId === null && typeof descricao.nativeSessionId === 'string' && descricao.nativeSessionId) {
      try {
        const atualizado = await atualizarConversaNativa(invoke, descricao.id, {nativeSessionId: descricao.nativeSessionId});
        if (atualizado) registro = atualizado;
      } catch (erro) { registrarErroDescritor(descricao.id, erro); }
    } else if (typeof registro.nativeSessionId === 'string' && registro.nativeSessionId
      && descricao.nativeSessionId !== registro.nativeSessionId) {
      descricao.nativeSessionId = registro.nativeSessionId;
      mudouDescricao = true;
    }
    if (typeof registro.preview === 'string' && registro.preview !== descricao.preview) {
      if (registro.preview) {
        descricao.preview = registro.preview;
        mudouDescricao = true;
      } else if (typeof descricao.preview === 'string' && descricao.preview) {
        try {
          const atualizado = await atualizarConversaNativa(invoke, descricao.id, {preview: descricao.preview});
          if (atualizado) registro = atualizado;
        } catch (erro) { registrarErroDescritor(descricao.id, erro); }
      }
    }
    if (Number.isFinite(registro.started) && registro.started >= 0 && descricao.started !== registro.started) {
      descricao.started = registro.started;
      mudouDescricao = true;
    }
    if (typeof registro.model === 'string' && registro.model && descricao.model !== registro.model) {
      descricao.model = registro.model;
      mudouDescricao = true;
    }
    return {registro, mudouDescricao};
  }

  async function novaDescricao(loja) {
    /* Rótulo no formato do host fiel (`"DD/MM, HH:MM · assunto"`, sem
       assunto na sessão nova): o renderer idêntico lê o prefixo como
       data e mostra "Sessão de <data, hora>" no cabeçalho, como na
       1.5.3 — "Conversa N" era nome inventado do porte. */
    const criadaEm = new Date();
    const started = criadaEm.getTime();
    const label = rotuloDataHoraTutor(criadaEm);
    const modelo = typeof loja.selecao === 'string' && loja.selecao ? loja.selecao : '';
    /* O descritor nasce como o da fiel (`createNativeConversation`): `id`
       é o UUID local (a pasta `opencode-workspaces/<id>`) e o `ses_` do
       servidor fica à parte em `nativeSessionId`, gravado uma vez. */
    const id = globalThis.crypto.randomUUID();
    const descritor = criarConversaNativa({
      id, engine: 'opencode', courseId: String(deps.cursoDoPrompt?.() || ''), started, preview: '',
      ...(modelo ? {model: modelo} : {}),
    });
    try { await gravarConversaNativa(invoke, descritor); }
    catch (erro) { registrarErroDescritor(id, erro); }
    let nativeSessionId = `ses_local_${loja.counter + 1}`;
    if (deps.tutorReal?.()) {
      /* A criação leva o modelo escolhido como ref `{providerID, id}`
         (`opencode-adapter.cjs:204-205`), igual ao `controls.ref()` fiel. */
      const corteModelo = modelo.indexOf('/');
      const refModelo = corteModelo > 0 && corteModelo < modelo.length - 1
        ? {providerID: modelo.slice(0, corteModelo), id: modelo.slice(corteModelo + 1)} : null;
      const {idSessao} = await abrirConversaNoServe({
        invoke, tutorHttp, idConversa: id, sessaoAtual: '',
        ...(refModelo ? {model: refModelo} : {}),
        registrarMcp: (pasta) => registrarMcpNaPasta(pasta, true, `tutor/${id}`), registrarReal, registrarChamada,
      });
      nativeSessionId = idSessao;
    }
    loja.counter += 1;
    try { await atualizarConversaNativa(invoke, id, {nativeSessionId}); }
    catch (erro) { registrarErroDescritor(id, erro); }
    return {id, nativeSessionId, path: `tutor/${id}`, label, preview: '', started,
      engine: 'opencode', origin: 'mesa', model: modelo, instruida: false};
  }

  /** Garante a sessão corrente no servidor e a devolve com as mensagens. */
  async function sessaoCorrenteCompleta(opcoes = {}) {
    const loja = await lerLojaSessoes(true);
    let descricao = loja.sessions.find((/** @type {any} */ s) => s.id === loja.current);
    const criadaAgora = !descricao;
    const criadaNoServe = criadaAgora && deps.tutorReal?.();
    if (!descricao) {
      descricao = await novaDescricao(loja);
      loja.sessions.push(descricao);
      loja.current = descricao.id;
      await gravarNovaSessao(loja);
    }
    const sincronizado = await sincronizarDescritorSessao(descricao);
    if (sincronizado.mudouDescricao) await gravarLojaSessoes(loja);
    let pasta;
    if (criadaNoServe) {
      pasta = await pastaDaConversa(invoke, descricao.id);
    } else {
      const aberta = await abrirConversaNoServe({
        invoke, tutorHttp, idConversa: descricao.id,
        sessaoAtual: String(descricao.nativeSessionId || ''),
        registrarMcp: (pasta) => {
          const precisaRegistrar = opcoes?.registrarMcp === true || criadaAgora || !mcpRegistradoPorPasta.has(chaveMcpDaPasta(pasta));
          if (!precisaRegistrar) return null;
          const notificar = opcoes?.registrarMcp === true || criadaAgora || !mcpIndisponivelNaPasta(pasta);
          return registrarMcpNaPasta(pasta, notificar, String(descricao.path || ''));
        },
        registrarReal, registrarChamada,
      });
      pasta = aberta.pasta;
    }
    deps.trocarSessaoAtual(descritorPublico(descricao));
    return {loja, descricao, pasta, registro: sincronizado.registro};
  }

  /** As mensagens da conversa vindas do servidor (o resumo da compactação
   *  não entra: o `normalizeHistory` fiel pula o registro — B.11/B8#6) na
   *  projeção visível fiel (`visibleHistory`, `opencode-adapter.cjs:429-431`,
   *  `service.cjs:294-295`).
   *  Resposta não-ok vira o parcial de `allMessages`; exceção vira `[]`, como
   *  o `adapter.history().catch(() => [])` de `get_messages` (`service.cjs:294-295`). */
  async function historicoConvertido(serverId) {
    try {
      const convertido = converterHistoricoTutor({data: await lerHistoricoPaginadoTutor(tutorHttp, serverId)});
      return visibleHistory(convertido, promptPorSessao.get(chaveNotaDaSessao(serverId)) || '');
    } catch {
      return [];
    }
  }

  /** `adapter.historyComplete !== false` fiel (`service.cjs:295`): o adaptador OpenCode nunca marca `false`. */
  function historicoDaSessaoCompleto() {
    const completo = typeof deps.historicoCompleto === 'function' ? deps.historicoCompleto() : deps.historicoCompleto;
    return completo !== false;
  }

  const ANEXO_DA_CONVERSA_RE = /^[0-9a-f]{64}\.[a-z0-9]{1,8}$/;
  const pastaDeAnexosDaConversa = (/** @type {any} */ descricao) =>
    `conversations/attachments/${nomeDeConversaNativa(descricao.id).slice(0, -'.json'.length)}`;

  /** `resolveMessages` fiel (`conversation-attachments.cjs:223-242`): anexo vira `data` inline; ausente/inválido vira `[imagem indisponível]`. */
  async function resolverAnexosDaExibicao(mensagens, descricao) {
    if (!Array.isArray(mensagens)) return mensagens;
    let mudou = false;
    const saida = [];
    for (const mensagem of mensagens) {
      if (!mensagem || typeof mensagem !== 'object' || !Array.isArray(mensagem.content)) { saida.push(mensagem); continue; }
      let conteudoMudou = false;
      const conteudo = [];
      for (const parte of mensagem.content) {
        if (!parte || typeof parte !== 'object' || parte.type !== 'image'
          || (typeof parte.data === 'string' && parte.data)
          || typeof parte.attachment !== 'string' || !parte.attachment) { conteudo.push(parte); continue; }
        conteudoMudou = true;
        let lido = null;
        if (ANEXO_DA_CONVERSA_RE.test(parte.attachment)) {
          lido = await invoke('casca_legado_ler_base64', {
            relativo: `${pastaDeAnexosDaConversa(descricao)}/${parte.attachment}`,
          }).catch(() => null);
        }
        if (typeof lido === 'string') {
          conteudo.push({
            type: 'image', data: lido,
            mimeType: typeof parte.mimeType === 'string' && parte.mimeType ? parte.mimeType : 'image/png',
            ...(typeof parte.source === 'string' && parte.source ? {source: parte.source} : {}),
          });
        } else {
          conteudo.push({type: 'text', text: '[imagem indisponível]'});
        }
      }
      if (!conteudoMudou) { saida.push(mensagem); continue; }
      mudou = true;
      saida.push({...mensagem, content: conteudo});
    }
    return mudou ? saida : mensagens;
  }

  /** `get_messages` fiel (service.cjs:294-295): servidor + marcadas; grava quando local vazio ou servidor completo maior/igual. */
  async function abrirHistoricoDaSessao(descricao, registro) {
    const brutas = await historicoConvertido(String(descricao.nativeSessionId || ''));
    const locais = Array.isArray(registro?.messages) ? registro.messages : [];
    const doServidor = reinserirPaginasMarcadas(brutas, locais);
    const substitui = doServidor.length > 0
      && (!locais.length || (historicoDaSessaoCompleto() && doServidor.length >= locais.length));
    let marcas = Array.isArray(registro?.turnMarks) ? registro.turnMarks : [];
    if (substitui) {
      try {
        const atualizado = await atualizarConversaNativa(invoke, descricao.id, {
          messages: doServidor,
          importedPrefixLength: Number.isInteger(registro?.importedPrefixLength) ? registro.importedPrefixLength : 0,
          preview: previaDaConversaNativa(doServidor, typeof registro?.preview === 'string' ? registro.preview : ''),
        });
        if (atualizado) marcas = Array.isArray(atualizado.turnMarks) ? atualizado.turnMarks : [];
      } catch (erro) { registrarErroDescritor(descricao.id, erro); }
    }
    const resolvidas = await resolverMensagensDaConversa(invoke, nomeDeConversaNativa(descricao.id), substitui ? doServidor : locais);
    return {historico: await historicoParaTela(resolvidas, descricao), marcas};
  }

  /** Resolve imagens da pergunta antiga como `resolveImageParts` fiel (data inline ou anexo; ausente omite). */
  async function resolverImagensDaPergunta(conteudo, descricao) {
    const idConversa = nomeDeConversaNativa(descricao.id).slice(0, -'.json'.length);
    const resolvidas = [];
    for (const parte of Array.isArray(conteudo) ? conteudo : []) {
      if (parte?.type !== 'image') continue;
      let dados = typeof parte.data === 'string' ? parte.data : '';
      const mimeType = typeof parte.mimeType === 'string' && parte.mimeType ? parte.mimeType : 'image/png';
      if (!dados && typeof parte.attachment === 'string' && parte.attachment) {
        const lido = await invoke('casca_legado_ler_base64', {relativo: `conversations/attachments/${idConversa}/${parte.attachment}`}).catch(() => null);
        if (typeof lido === 'string') dados = lido;
      }
      if (dados) resolvidas.push({type: 'image', data: dados, mimeType, ...(typeof parte.source === 'string' && parte.source ? {source: parte.source} : {})});
    }
    return resolvidas;
  }

  function imagensDosArquivosDaFala(arquivos) {
    return (Array.isArray(arquivos) ? arquivos : []).map((/** @type {any} */ arquivo) => {
      const c = /^data:([^;,]+);base64,(.+)$/.exec(typeof arquivo?.uri === 'string' ? arquivo.uri : '');
      return c ? {type: 'image', data: c[2], mimeType: c[1]} : null;
    }).filter(Boolean);
  }

  /* R8-followup: o payload de tela do connect/openSession leva as imagens
     markerizadas (#121 fiel: `screenMessages` do `pi-connect`), nunca a
     fonte convertida — carryFrom/export/retry seguem lendo a fonte cheia
     por `historicoConvertido`, como a fiel lê o descritor. Sem a
     dependência (harnesses antigos), o payload segue como antes. */
  async function historicoParaTela(mensagens, descricao) {
    const resolvidas = await resolverAnexosDaExibicao(mensagens, descricao);
    return typeof deps.markerizarHistorico === 'function'
      ? await deps.markerizarHistorico(resolvidas, descricao.path)
      : resolvidas;
  }

  /** Monta o prompt do tutor com a nota do MCP quando ele não conectou (`tutorPrompt` fiel). */
  async function montarPromptTutor(serverId, pasta) {
    const fatos = typeof deps.instrucoesFatos === 'function' ? await deps.instrucoesFatos(serverId) : {};
    const base = await montarInstrucoesTutor({invoke, ...fatos});
    const idioma = typeof deps.idiomaTutor === 'function'
      ? deps.idiomaTutor()
      : (typeof deps.idiomaUi === 'function' ? deps.idiomaUi() : 'pt-BR');
    return comporPromptTutor(base, {mcpIndisponivel: mcpIndisponivelNaPasta(pasta), idioma});
  }

  /** Publica o prompt do tutor no canal de instruções da sessão (`mesa`, `mesa.1`…). */
  async function publicarInstrucoes(serverId, texto) {
    return publicarInstrucoesTutor({tutorHttp, serverId, texto, registrarReal});
  }

  /**
   * Sincroniza o prompt do tutor antes do envio, como o `publishTutorPrompt`
   * do adaptador fiel (`opencode-adapter.cjs:233-239`): publica quando a
   * sessão ainda não foi instruída ou quando a disponibilidade do MCP mudou.
   * Falha do canal devolve o prompt para o prefixo marcado do primeiro envio
   * (`:393-400`, `markTutorPrompt` em `tutor-prompt-text.mjs:40-42`); o
   * `prefixArmed` fiel arma uma vez e desarma na recusa.
   */
  async function sincronizarPromptTutor(descricao, pasta, serverId, loja) {
    const chave = chaveNotaDaSessao(serverId);
    const indisponivel = mcpIndisponivelNaPasta(pasta);
    const modo = modoInstrucoesPorSessao.get(chave) || '';
    const sincronizado = descricao.instruida || modo === 'prefix';
    if (sincronizado && mcpEstadoSincronizadoPorSessao.get(chave) === indisponivel) {
      if (modo === 'prefix' && !prefixoArmadoPorSessao.has(chave)) return promptPorSessao.get(chave) || '';
      return '';
    }
    const texto = await montarPromptTutor(serverId, pasta);
    promptPorSessao.set(chave, texto);
    prefixoArmadoPorSessao.delete(chave);
    const publicou = await publicarInstrucoes(serverId, texto).catch(() => false);
    mcpEstadoSincronizadoPorSessao.set(chave, indisponivel);
    if (!publicou) {
      modoInstrucoesPorSessao.set(chave, 'prefix');
      return texto;
    }
    modoInstrucoesPorSessao.set(chave, 'channel');
    mcpNotaPublicadaPorSessao.set(chave, indisponivel);
    if (!descricao.instruida) {
      descricao.instruida = true;
      await gravarLojaSessoes(loja);
    }
    return '';
  }

  /** O `captureAvailable` dos payloads de connect/openSession/newSession:
   *  o mesmo do host fiel (`captureAvailable()` = janela ou Ambitus), nunca
   *  um false fixo — o connect-flight do renderer o lê e desligaria o
   *  Conferir logo após o connect. */
  function capturaDisponivelNaCarga() {
    return typeof deps.capturarDisponivel === 'function' && deps.capturarDisponivel() === true;
  }

  /** A carga completa de connect/openSession da sessão corrente. */
  async function cargaDaSessao() {
    const {loja, descricao, registro} = await sessaoCorrenteCompleta({registrarMcp: true});
    const modelos = await lerCatalogoTutor();
    await selecaoCorrenteTutor(modelos);
    const {historico, marcas} = await abrirHistoricoDaSessao(descricao, registro);
    const mensagens = injetarMarcasTurno(historico, marcas);
    return {
      state: estadoTutor(modelos), models: modelos, levels: niveisTutor(modelos),
      session: descricao.path,
      sessions: loja.sessions.map(descritorPublico),
      messages: mensagens, cards: await cartoesDaSessao(descritorPublico(descricao)),
      captureAvailable: capturaDisponivelNaCarga(),
      contextUsage: await usoTutor(), resume: await resumeDaSessao(), pending: null, ...(await metaDaConversa(modelos)),
    };
  }

  /** @type {Promise<any> | null} */
  let connectEmVoo = null;
  return {
    /* Connect simultâneo (renderer + sonda/outro painel) compartilha o
       MESMO voo: duas cargas concorrentes liam a loja vazia e criavam duas
       sessões no serve, deixando S.currentSession (renderer) e
       sessaoAtualVar (eventos) com ids diferentes — todos os eventos do
       turno eram descartados por conversationId. */
    connect: () => {
      if (!tutorLigado()) {
        registrarChamada('connect', 'tutor desligado');
        return Promise.reject(new Error(TEXTO_OPENCODE_AUSENTE));
      }
      if (!connectEmVoo) {
        connectEmVoo = (async () => {
          registrarReal('connect', 'sessão, modelos e medidor pelo OpenCode local');
          await turnoPrincipal.aguardar();
          await garantirTutor();
          registrarReal('onEvent', 'ouvintes do turno sobre o SSE do OpenCode');
          const carga = await cargaDaSessao();
          /* `pi-connect` fiel (`tutor-session-ipc.cjs:62-65`): o `get_messages`
             do lateral é acionado no connect do tutor, com a condição/erro de
             `service.cjs:294-295`; a leitura do lateral não toca o motor
             (`sidechat-manager.cjs:499-503`). */
          if (typeof deps.sincronizarHistoricoLateral === 'function') {
            await deps.sincronizarHistoricoLateral();
          }
          return carga;
        })().finally(() => { connectEmVoo = null; });
      }
      return connectEmVoo;
    },
    connectCancel: async () => {
      if (!tutorLigado()) {
        registrarChamada('connectCancel', 'tutor desligado; sem tentativa em voo');
        return false;
      }
      registrarReal('connectCancel', 'sem subida em voo para cancelar no fake B.3');
      return true;
    },
    prompt: async (/** @type {any} */ payload) => {
      if (!tutorLigado()) {
        registrarChamada('prompt', 'tutor desligado');
        return {sent: false, retryable: true, error: TEXTO_OPENCODE_AUSENTE};
      }
      const incerta = typeof deps.estaEntregaIncerta === 'function' ? await deps.estaEntregaIncerta() === true : false;
      if (incerta) return {sent: false, retryable: false, uncertain: true, error: 'O envio anterior ficou incerto. Abra outra sessão para continuar sem repetir a mensagem.'};
      const outrosEnvios = estadoEnvios.emCurso > 0;
      const configurando = typeof deps.configurandoTutor === 'function' && deps.configurandoTutor() === true;
      const turnoAberto = tradutorTutor.ocupado();
      const steering = payload?.steer === true && turnoAberto && !outrosEnvios && !configurando;
      /* `service.cjs:280,433-434` + `agentdelivery.core.js:canBegin/canSteer`:
         ocupado (`_sending`/`_retrying`/`_configuring`/turno aberto) recusa;
         steer só passa com turno aberto e nada nosso pendente. */
      if (configurando || outrosEnvios || (turnoAberto && !steering)) {
        return {sent: false, retryable: true, error: mensagemTutor('opencode.svc.busy')};
      }
      return contandoEnvio(async () => {
      /* DECISÃO B.11 nº 28: espelho do `pi-prompt` fiel
         (`tutor-prompt-host.cjs`) — rodada travada recusa com o texto
         `exam.round.noHints` antes de qualquer contato com o tutor. */
      const recusaRodada = typeof deps.recusaRodada === 'function' ? await deps.recusaRodada() : '';
      if (recusaRodada) throw new Error(recusaRodada);
      /* `deliverPrompt` fiel: `deliveryEpoch` cresce antes do POST, não no aceite. */
      if (!steering && typeof deps.iniciarEntrega === 'function') deps.iniciarEntrega();
      await garantirTutor();
      /* Os fatos de passividade vão em todo resultado (aceito ou recusado),
         como o `attach` do `promptWithPassivity` fiel; sem fatos, sem campo. */
      const fatosPassividade = typeof deps.fatosPassividade === 'function'
        ? await deps.fatosPassividade(payload?.passivityRedo === true) : null;
      await turnoPrincipal.aguardar();
      const {loja, descricao, pasta, registro} = await sessaoCorrenteCompleta();
      const serverId = String(descricao.nativeSessionId || '');
      /* B16: a conversa e o revisável do turno são capturados na entrega,
         como `studentSession`/`studentCourse` do `tutor-prompt-host.cjs:124`
         fiel — o aceite guarda a fala crua nesta conversa, não na que
         estiver aberta quando a resposta voltar. */
      const conversaDoTurno = String(descricao.path || '');
      const turnoRevisavel = typeof deps.turnoRevisavel === 'function' ? deps.turnoRevisavel() !== false : true;
      const courseId = deps.cursoDoPrompt?.() || '';
      /* MCP `mesa` conferido antes do envio na pasta da conversa (o
         `ensureMesaMcp` fiel) e prompt base no canal de instruções da
         sessão — os dois canais que a 1.5.3 abre antes de entregar. Falha
         de instrução cai no prefixo: o texto base vai na própria mensagem
         (a reserva do adaptador). */
      await garantirMcpNaPasta(pasta, String(descricao.path || ''));
      const prefixoInstrucoes = await sincronizarPromptTutor(descricao, pasta, serverId, loja);
      const contexto = blocoDeContexto(payload, contextosEnviados.get(serverId) || '');
      /* R4: os PDFs da bandeja passam pelo `authorizePdfs` fiel antes do
         bloco — caminho não concedido nesta sessão recusa o envio (o
         erro sobe), concedido sumido fica no log e sai do bloco. Sem a
         dependência (harnesses antigos), o bloco vai como antes. */
      let pdfs = '';
      if (Array.isArray(payload?.pdfs) && payload.pdfs.length && typeof deps.autorizarPdfsChat === 'function') {
        const autorizados = await deps.autorizarPdfsChat(payload.pdfs);
        for (const ignorado of autorizados?.ignorados || []) registrarChamada('chatPdfAutorizar', String(ignorado));
        pdfs = blocoDePdfs({pdfs: autorizados?.pdfs || []});
      } else {
        pdfs = blocoDePdfs(payload);
      }
      const peca = blocoDePeca(payload);
      /** @type {string[]} */
      const mencoes = (Array.isArray(payload?.mentions) ? payload.mentions : [])
        .map((/** @type {any} */ m) => INSTRUCOES_MENCAO[umaLinha(m?.id)])
        .filter(Boolean);
      const blocoMencoes = mencoes.length ? `\n\n[Ferramentas pedidas nesta mensagem]\n${mencoes.join('\n')}` : '';
      const imagens = partesDeImagem(payload);
      const textoBase = typeof payload?.text === 'string' ? payload.text : '';
      const textoImagem = !textoBase.trim() && imagens.length ? 'Responda de acordo com a imagem que mandei.' : textoBase;
      const textoPendente = [textoImagem,
        contexto.bloco ? `\n\n${contexto.bloco}` : '',
        pdfs ? `\n\n${pdfs}` : '', peca, blocoMencoes].join('');
      const chaveDaSessao = chaveNotaDaSessao(serverId);
      if (prefixoInstrucoes) prefixoArmadoPorSessao.add(chaveDaSessao);
      const texto = prefixoInstrucoes ? markTutorPrompt(prefixoInstrucoes, textoPendente) : textoPendente;
      registrarReal('prompt', `${texto.slice(0, 60)} [imagens=${imagens.length} refs=${contexto.bloco ? 1 : 0} pdfs=${pdfs ? 1 : 0}]`);
      const modelos = await lerCatalogoTutor().catch(() => []);
      const selecao = await selecaoCorrenteTutor(modelos).catch(() => null);
      /* O corpo do /prompt não leva `model` na 1.5.3 (`opencode-adapter.cjs:396`):
         o modelo vai por POST /api/session/<ses>/model
         (`opencode-adapter-controls.mts:178-181`) ou na criação
         (`opencode-adapter.cjs:204-205`); aqui ele é o do descritor da conversa
         (`tutor-prompt-host.cjs:125`). */
      const modelo = String(descricao.model || '')
        || (selecao?.provider && selecao?.id ? `${selecao.provider}/${selecao.id}` : '');
      const imagensDescritor = imagensDosArquivosDaFala(imagens);
      tradutorTutor.aguardarAceite();
      /** @type {Record<string, unknown>} */
      const corpo = {
        id: idDoFioDeMensagem(typeof payload?.attemptId === 'string' ? payload.attemptId : ''),
        text: texto, resume: true,
        ...(imagens.length ? {files: imagens} : {}),
        ...(steering ? {delivery: 'steer'} : {}),
      };
      const usuarioUuid = globalThis.crypto.randomUUID();
      const nomeConversa = nomeDeConversaNativa(descricao.id);
      let resposta;
      try {
        resposta = await tutorHttp('POST', `/api/session/${encodeURIComponent(serverId)}/prompt`, corpo);
      } catch (erro) {
        tradutorTutor.recusar();
        await registrarEntregaDoTurno(descricao, nomeConversa, usuarioUuid, 'uncertain');
        if (/** @type {any} */ (erro)?.uncertain === true && typeof deps.marcarEntregaIncerta === 'function') await deps.marcarEntregaIncerta();
        throw erro;
      }
      const item = resposta.payload?.data ?? resposta.payload;
      const aceito = resposta.status === 200 && item && (item.type === 'user' || item.role === 'user');
      const desfecho = classificarRespostaHttp(aceito, resposta.status);
      if (desfecho !== 'aceita') {
        tradutorTutor.recusar();
        if (prefixoInstrucoes) prefixoArmadoPorSessao.delete(chaveDaSessao);
        await registrarEntregaDoTurno(descricao, nomeConversa, usuarioUuid, entregaPorStatusHttp(resposta.status));
        if (desfecho === 'recusa') {
          return {
            sent: false, retryable: true, uncertain: false,
            error: mensagemTutor('err.opencode.refused', {action: 'opencode.action.prompt'}),
            ...(fatosPassividade ? {passivity: fatosPassividade} : {}),
          };
        }
        if (typeof deps.marcarEntregaIncerta === 'function') await deps.marcarEntregaIncerta();
        return {
          sent: false, retryable: false, uncertain: true,
          error: mensagemTutor('err.opencode.unconfirmed', {action: 'opencode.action.prompt'}),
          ...(fatosPassividade ? {passivity: fatosPassividade} : {}),
        };
      }
      contextosEnviados.set(serverId, contexto.chave);
      /* B16: aceite guardado na loja de turnos do aluno (o `onAccepted` fiel
         guarda `payload.text` cru, antes do contexto da Mesa; steer incluso,
         resultado de cartão fora — ele não passa por este prompt). */
      deps.lembrarTurnoAluno?.(conversaDoTurno, typeof payload?.text === 'string' ? payload.text : '', turnoRevisavel);
      const messageIdServidor = typeof item.id === 'string' ? item.id : '';
      ultimoTurno = {
        serverId, text: texto, files: imagens, modelo: String(modelo || ''),
        ...(messageIdServidor ? {messageId: messageIdServidor} : {}),
      };
      /* O contexto só conta como enviado no aceite; a etiqueta da sessão
         ganha o começo da conversa para a biblioteca (o preview do host). */
      if (!descricao.preview && textoBase.trim()) {
        descricao.preview = umaLinha(textoBase).slice(0, 120);
        descricao.label = descricao.label || 'Conversa';
        await gravarLojaSessoes(loja);
      }
      /* O runId interno é o attemptId do renderer (a Mesa casa o turno pelo
         runId); o id do fio (`corpo.id`) é só o que o servidor ordena — medido:
         com ele no lugar do attemptId, runId divergia (xournal-e2e). O
         `attemptId` só serve ao Parar (`service.cjs:427-440`); as estatísticas
         ganham `id: crypto.randomUUID()` novo a cada aceite
         (`tutor-prompt-host.cjs:125`), e o dedupe delas é por esse `id`
         (`statistics.cjs:277-279,407-408`). */
      const idInterno = typeof payload?.attemptId === 'string' && payload.attemptId
        ? payload.attemptId : String(item.id || corpo.id);
      const messageId = String(item.id || corpo.id);
      const turnos = [...(Array.isArray(registro?.nativeTurns) ? registro.nativeTurns : []),
        {user: usuarioUuid, messageId}].slice(-LOJA_CONVERSA_MAX_TURNOS);
      const falaPendente = {role: 'user', content: [{type: 'text', text: textoPendente}, ...imagensDescritor], uuid: usuarioUuid, serverId: messageId};
      const persistencia = turnoPrincipal.aceitar({
        nomeConversa, id: usuarioUuid, fala: falaPendente, turnos,
        base: Array.isArray(registro?.messages) ? registro.messages : [],
        importedPrefixLength: Number.isInteger(registro?.importedPrefixLength) ? registro.importedPrefixLength : 0,
        preview: typeof registro?.preview === 'string' ? registro.preview : '',
      });
      tradutorTutor.abrirTurno(idInterno, modelo);
      try { await persistencia; } catch (erro) { registrarErroDescritor(descricao.id, erro); }
      if (deps.registrarPromptAceito) {
        const capturas = (Array.isArray(payload?.images) ? payload.images : [])
          .filter((/** @type {any} */ imagem) => imagem && typeof imagem === 'object' && Number(imagem.capturedAt) > 0);
        const exercise = capturas.map((/** @type {any} */ imagem) => imagem.exercise)
          .find((/** @type {any} */ valor) => typeof valor === 'string' && valor.trim());
        await deps.registrarPromptAceito({
          id: globalThis.crypto.randomUUID(), courseId, engine: 'opencode', model: String(modelo || ''),
          ...(capturas.length ? {attempt: 1, exercise} : {}),
        }).catch((erro) => registrarChamada('studyStatsPrompt', String(erro)));
      }
      if (steering) {
        /* `steerNow` do adaptador: o envio com `delivery:'steer'` já entrou
           como mensagem do turno; o interrupt com resume é o "enviar agora". */
        await tutorHttp('POST', `/api/session/${encodeURIComponent(serverId)}/interrupt?resume=true`, {}).catch(() => null);
      }
      return {streaming: true, ...(fatosPassividade ? {passivity: fatosPassividade} : {})};
      });
    },
    health: async () => {
      if (!tutorLigado()) return stubNomeado('health')();
      const ocupado = tradutorTutor.ocupado();
      const compactando = typeof tradutorTutor.compactando === 'function' ? tradutorTutor.compactando() : false;
      const configurando = typeof deps.configurandoTutor === 'function' && deps.configurandoTutor() === true;
      const isRunning = estadoEnvios.emCurso > 0 || ocupado || compactando || configurando;
      registrarReal('health', `isRunning=${isRunning} isStreaming=${ocupado} isCompacting=${compactando} configurando=${configurando}`);
      return {
        ok: true, isRunning, isStreaming: ocupado, isCompacting: compactando,
        pendingMessageCount: 0, contextUsage: await usoTutor(),
        ...(await metaDaConversa(await lerCatalogoTutor().catch(() => []))),
      };
    },
    /** Sessões da conversa: biblioteca, nova conversa e retomada (B.3 nº 7). */
    conversations: async () => {
      /* Desligado, a lista fiel (`conversation-list`) é a loja local da matéria:
         sem servidor, lê o mesmo `tutor-sessoes.json` — vazio é lista vazia. */
      if (!tutorLigado()) registrarReal('conversations', 'tutor desligado: lista local fiel');
      else registrarReal('conversations', 'biblioteca da loja de sessões da casca');
      const loja = await lerLojaSessoes();
      return loja.sessions.map(descritorConversa);
    },
    newSession: async (/** @type {any} */ opcoes) => {
      /* O portão fiel (session-library-host.cjs:103): motor fora de
         `visibleEngines()` recusa nomeando o valor, nunca vira opencode
         em silêncio. No porte só 'opencode' é visível (fatia 19). */
      if (opcoes?.engine != null && opcoes.engine !== 'opencode') {
        throw new Error(
          `new-session: recebido engine ${JSON.stringify(opcoes.engine)}; esperado "opencode" ou null.`,
        );
      }
      if (!tutorLigado()) {
        registrarChamada('newSession', 'tutor desligado');
        throw new Error(TEXTO_OPENCODE_AUSENTE);
      }
      registrarReal('newSession', 'sessão nova na loja + POST /api/session');
      await garantirTutor();
      const loja = await lerLojaSessoes(true);
      const anterior = loja.sessions.find((/** @type {any} */ s) => s.id === loja.current);
      const descricao = await novaDescricao(loja);
      loja.sessions.push(descricao);
      loja.current = descricao.id;
      /* `carryFrom`: o resumo da conversa anterior entra como instrução da
         sessão nova (o digest do host, no recorte do histórico convertido). */
      const carregarDe = opcoes && typeof opcoes === 'object' ? opcoes.carryFrom : undefined;
      if (carregarDe && anterior && anterior.id !== descricao.id) {
        const mensagens = await historicoConvertido(String(anterior.nativeSessionId || '')).catch(() => []);
        const transcricao = mensagens
          .map((/** @type {any} */ m) => `[${m.role === 'user' ? 'aluno' : 'tutor'}] ${(m.content || []).filter((/** @type {any} */ p) => p.type === 'text').map((/** @type {any} */ p) => p.text).join(' ')}`)
          .filter((/** @type {any} */ linha) => !linha.endsWith('] '))
          .join('\n')
          .slice(-8000);
        if (transcricao) {
          descricao.digest = `[Transcrição da conversa anterior]\n${transcricao}`;
        }
      }
      await gravarNovaSessao(loja);
      deps.trocarSessaoAtual(descritorPublico(descricao));
      /* B8#10: sessão nova com `roundExamId` abre a rodada da prova na
         sessão recém-criada (o `rounds.start` do host fiel); inelegível,
         o erro sobe e o renderer mantém a sessão anterior na tela. */
      const rodadaId = opcoes && typeof opcoes === 'object' && typeof opcoes.roundExamId === 'string' ? opcoes.roundExamId : '';
      if (rodadaId && typeof deps.abrirRodadaProva === 'function') await deps.abrirRodadaProva(rodadaId);
      if (!deps.tutorReal?.()) {
        await abrirConversaNoServe({
          invoke, tutorHttp, idConversa: descricao.id,
          sessaoAtual: String(descricao.nativeSessionId || ''),
          registrarMcp: (pasta) => registrarMcpNaPasta(pasta, true, String(descricao.path || '')), registrarReal, registrarChamada,
        });
      }
      if (descricao.digest) {
        await tutorHttp('PUT', `/api/experimental/session/${encodeURIComponent(String(descricao.nativeSessionId || ''))}/instructions/entries/a-carry`, {value: descricao.digest}).catch(() => null);
        descricao.instruida = true;
        await gravarLojaSessoes(loja);
      }
      /* Alocação do caminho nativo da sessão livre no boot: quem chamou só
         precisa de `session`; esperar catálogo/Zen (com o serve ainda
         aquecendo, até 8 s) atrasava o pintar da mesa. */
      if (opcoes && typeof opcoes === 'object' && opcoes.alocarCaminho === true) {
        return {session: descricao.path};
      }
      const modelos = await lerCatalogoTutor().catch(() => []);
      return {
        state: estadoTutor(modelos), models: modelos, levels: niveisTutor(modelos),
        session: descricao.path, sessions: loja.sessions.map(descritorPublico),
        messages: [], cards: await cartoesDaSessao(descritorPublico(descricao)),
        captureAvailable: capturaDisponivelNaCarga(),
        contextUsage: await usoTutor(), resume: await resumeDaSessao(), pending: null, ...(await metaDaConversa(modelos)),
      };
    },
    openSession: async (/** @type {any} */ arquivo) => {
      if (!tutorLigado()) {
        registrarChamada('openSession', 'tutor desligado');
        throw new Error(TEXTO_OPENCODE_AUSENTE);
      }
      registrarReal('openSession', 'retomada: troca a sessão corrente e relê o histórico do servidor');
      await turnoPrincipal.aguardar();
      turnoPrincipal.reiniciarServico?.();
      await garantirTutor();
      const loja = await lerLojaSessoes();
      const alvo = typeof arquivo === 'string' ? arquivo : '';
      const descricao = loja.sessions.find((/** @type {any} */ s) => s.path === alvo || s.id === alvo || s.nativeSessionId === alvo);
      if (!descricao) throw Error(`Conversa não encontrada: ${alvo}`);
      const sincronizado = await sincronizarDescritorSessao(descricao);
      loja.current = descricao.id;
      await gravarLojaSessoes(loja);
      deps.trocarSessaoAtual(descritorPublico(descricao));
      const {pasta} = await abrirConversaNoServe({
        invoke, tutorHttp, idConversa: descricao.id,
        sessaoAtual: String(descricao.nativeSessionId || ''),
        registrarMcp: (p) => registrarMcpNaPasta(p, true, String(descricao.path || '')), registrarReal, registrarChamada,
      });
      const modelos = await lerCatalogoTutor().catch(() => []);
      await selecaoCorrenteTutor(modelos).catch(() => null);
      const {historico, marcas} = await abrirHistoricoDaSessao(descricao, sincronizado.registro);
      const mensagens = injetarMarcasTurno(historico, marcas);
      return {
        state: estadoTutor(modelos), models: modelos, levels: niveisTutor(modelos),
        session: descricao.path, sessions: loja.sessions.map(descritorPublico),
        messages: mensagens, cards: await cartoesDaSessao(descritorPublico(descricao)),
        captureAvailable: capturaDisponivelNaCarga(),
        contextUsage: await usoTutor(), resume: await resumeDaSessao(), pending: null, ...(await metaDaConversa(modelos)),
      };
    },
    exportChat: async () => {
      if (!tutorLigado()) {
        registrarChamada('exportChat', 'tutor desligado; sem registro local de conversa no porte');
        throw new Error(TEXTO_SEM_REGISTRO_SESSAO);
      }
      registrarReal('exportChat', 'conversa exportada pelo diálogo de salvar (casca_exportar_chat)');
      const rotulos = rotulosDeExportacao(typeof deps.idiomaUi === 'function' ? deps.idiomaUi() : 'pt-BR');
      /* Sem sessão corrente não há registro para exportar — o erro fiel
         dos motores nativos (`err.opencode.recordMissing`); exportar
         nunca cria sessão (o `sessaoCorrenteCompleta` criaria uma vazia
         e fingiria sucesso com o cabeçalho). */
      const loja = await lerLojaSessoes();
      const descricao = loja.sessions.find((/** @type {any} */ s) => s.id === loja.current);
      if (!descricao) {
        registrarReal('exportChat', `loja sem a sessão corrente=${JSON.stringify(loja.current)}`);
        throw Error(rotulos.registroIndisponivel);
      }
      try { await turnoPrincipal.flush(); }
      catch (erro) { registrarChamada('turnoPrincipal', `flush antes do export: ${erro}`); }
      /* A fiel exporta do descritor nativo, nunca do servidor
         (`chat-export-host.cjs:56-65`): com a ponte viva lê o descritor pelo
         `readNativeConversation` (ausente/corrompido → null → recordMissing);
         sem ponte, usa `recoverNativeConversation` (ausente → null →
         recordMissing; corrompido → erro do descritor inválido). */
      const ponteViva = typeof deps.ponteTutorSubida === 'function' ? deps.ponteTutorSubida() !== false : true;
      const lido = ponteViva
        ? await lerConversaNativa(invoke, descricao.id)
        : await recuperarConversaNativa(invoke, descricao.id);
      if (!lido) {
        registrarReal('exportChat', `descritor ausente ou ilegível: ${String(descricao.id || '')}`);
        throw Error(rotulos.registroIndisponivel);
      }
      const mensagens = await resolverMensagensDaConversa(
        invoke, nomeDeConversaNativa(descricao.id), Array.isArray(lido.messages) ? lido.messages : []);
      const fatos = typeof deps.fatosExportacao === 'function' ? deps.fatosExportacao() : {cursoId: '', cursoNome: ''};
      const cursoNome = String(fatos.cursoNome || '') || String(fatos.cursoId || '') || rotulos.fallbackCourse;
      const agora = new Date();
      const corpo = corpoMarkdownExportacao({
        cursoNome, motor: descricao.engine || 'opencode', mensagens,
        marcasTurno: Array.isArray(lido.turnMarks) ? lido.turnMarks : [], rotulos, agora,
      });
      const nome = nomeArquivoExportacao(cursoNome, agora, rotulos);
      const resultado = await invoke('casca_exportar_chat', {nome, texto: corpo});
      return resultado?.saved ? {saved: true, file: String(resultado.file || '')} : {saved: false};
    },
    opencodeStatus: async () => {
      if (!tutorLigado()) return stubNomeado('opencodeStatus')();
      registrarReal('opencodeStatus', 'sem chave guardada no isolamento B.3');
      const modelos = await lerCatalogoTutor().catch(() => []);
      const atual = await selecaoCorrenteTutor(modelos).catch(() => null);
      return {
        saved: false, masked: '',
        authFile: {exists: false, display: '~/.local/share/opencode/auth.json'},
        model: atual?.id || '', paidConfirmed: false, consoleUrl: 'https://opencode.ai/auth',
      };
    },
    opencodeProviders: async () => {
      if (!tutorLigado()) return stubNomeado('opencodeProviders')();
      registrarReal('opencodeProviders', 'GET /api/integration do fake');
      const binario = deps.tutorBinario();
      const platform = typeof deps.plataforma === 'function' ? deps.plataforma() : 'darwin';
      try {
        const resposta = await tutorHttp('GET', '/api/integration');
        if (resposta.status !== 200) throw Error(`HTTP ${resposta.status}`);
        return {state: 'ready', ...providerView(resposta.payload), binary: binario, platform};
      } catch {
        return {state: 'unreachable', providers: [], others: [], binary: binario, platform};
      }
    },
    tutorWarm: async () => {
      if (!tutorLigado()) return stubNomeado('tutorWarm')();
      registrarReal('tutorWarm', 'aquecimento de PDF fora do recorte B.3');
      return {warmed: true};
    },
    abort: async (/** @type {any} */ _attemptId) => {
      if (!tutorLigado()) return stubNomeado('abort')();
      registrarReal('abort', 'POST interrupt (o cancelamento do renderer limpa pedidos pendentes)');
      await garantirTutor().catch(() => {});
      const atual = await deps.sessaoAtualTutor().catch(() => null);
      const serverId = atual?.nativeSessionId || ultimoTurno?.serverId || '';
      if (serverId) {
        await tutorHttp('POST', `/api/session/${encodeURIComponent(serverId)}/interrupt`, {}).catch(() => null);
      }
      return undefined;
    },
    commands: async () => {
      if (!tutorLigado()) return stubNomeado('commands')();
      registrarReal('commands', 'GET /api/command do fake');
      try {
        const resposta = await tutorHttp('GET', '/api/command');
        const lista = Array.isArray(resposta.payload?.data) ? resposta.payload.data : [];
        return lista.slice(0, 100).map((c) => ({
          name: String(c?.name || '').slice(0, 60),
          description: String(c?.description || '').slice(0, 200),
          argumentHint: String(c?.argumentHint || c?.argument_hint || '').slice(0, 60),
        })).filter((c) => c.name);
      } catch {
        return [];
      }
    },
    compact: async (/** @type {any} */ _instrucoes) => {
      if (!tutorLigado()) return stubNomeado('compact')();
      registrarReal('compact', 'POST compact do fake; o resumo resolve pela espera do SSE (compaction.ended)');
      await garantirTutor();
      if (tradutorTutor.compactacaoEmEspera()) {
        throw Object.assign(Error(MSG_COMPACTACAO_OCUPADA), {notSent: true});
      }
      const espera = tradutorTutor.aguardarCompactacao();
      void espera.catch(() => {});
      let resposta;
      try {
        const {descricao} = await sessaoCorrenteCompleta();
        resposta = await tutorHttp('POST', `/api/session/${encodeURIComponent(String(descricao.nativeSessionId || ''))}/compact`, {
          id: idDoFioDeMensagem(), delivery: 'steer',
        });
      } catch (erro) {
        tradutorTutor.abandonarCompactacao();
        throw erro;
      }
      const item = resposta?.payload?.data ?? resposta?.payload;
      if (resposta?.status !== 200 || item?.type !== 'compaction') {
        tradutorTutor.abandonarCompactacao();
        if (classificarRespostaHttp(false, resposta?.status) === 'recusa') {
          throw Object.assign(Error(MSG_COMPACTACAO_RECUSADA), {notSent: true, status: resposta?.status});
        }
        throw Object.assign(Error(MSG_COMPACTACAO_INCONFIRMADA), {uncertain: true, notSent: false, status: resposta?.status});
      }
      /* `settledResult` fiel (`opencode-compaction.cjs:113-119`): o waiter do
         tradutor já armou o timeout de 240000 ms no `begin()` antes do POST;
         fim, timeout e abandon devolvem o resumo parcial, e o `pi-compact`
         entrega `{summary: slice(0,300), tokensBefore: 0}`
         (`tutor-session-ipc.cjs:137-139`). B.11 (B8#6): na 1.5.3 o resumo
         não vira bolha — o renderer só recebe o fim pelo toast. */
      const resumo = await espera;
      return {summary: String(resumo || '').slice(0, 300), tokensBefore: 0};
    },
    respond: async (/** @type {any} */ pedido) => {
      if (!tutorLigado()) return stubNomeado('respond')(pedido);
      /* O canal de resposta é real (`POST .../permission/:id/reply`): o
         `confirmed` aprova uma vez, o cancelamento recusa — o mesmo corpo
         que a recusa automática da permissão usa. Diálogo de permissão não
         abre na 1.5.3 (DECISÃO B.8 nº 2); este caminho serve aos diálogos
         `select/confirm/input/editor` que o renderer mostre. */
      registrarReal('respond', `resposta ${pedido?.id || '?'} ao servidor`);
      const id = typeof pedido?.id === 'string' ? pedido.id : '';
      if (!id) return undefined;
      const atual = await deps.sessaoAtualTutor().catch(() => null);
      const serverId = atual?.nativeSessionId || ultimoTurno?.serverId || '';
      if (!serverId) return undefined;
      const decisao = pedido.cancelled === true ? 'reject' : 'once';
      let resposta = await tutorHttp('POST', `/api/session/${encodeURIComponent(serverId)}/permission/${encodeURIComponent(id)}/reply`, {decision: decisao}).catch(() => null);
      if (resposta && resposta.status >= 400) {
        resposta = await tutorHttp('POST', `/api/session/${encodeURIComponent(serverId)}/permission/${encodeURIComponent(id)}/reply`, {reply: decisao === 'reject' ? 'deny' : 'allow'}).catch(() => null);
      }
      return {ok: Boolean(resposta && resposta.status < 400)};
    },
    retryLastTurn: () => contandoEnvio(async () => {
      if (!tutorLigado()) return stubNomeado('retryLastTurn')();
      registrarReal('retryLastTurn', 'revert do host: stage no servidor e reenvio da mesma mensagem');
      await turnoPrincipal.aguardar();
      await garantirTutor();
      /* `service.cjs:382-394` fiel: ocupado (`_busy()` inclui envio/refazer
         em curso, turno aberto e `_configuring`) recusa antes de qualquer
         escrita; depois a incerteza; depois a falta de turno/id/texto. */
      const ocupado = estadoEnvios.emCurso > 1
        || tradutorTutor.ocupado()
        || (typeof deps.configurandoTutor === 'function' && deps.configurandoTutor() === true);
      if (ocupado) return {refused: true, code: 'RETRY_BUSY'};
      if (typeof deps.estaEntregaIncerta === 'function' && await deps.estaEntregaIncerta() === true) return {refused: true, code: 'RETRY_UNCERTAIN'};
      const {loja, descricao, pasta, registro} = await sessaoCorrenteCompleta();
      const serverId = String(descricao.nativeSessionId || '');
      const mensagensDescritor = Array.isArray(registro?.messages) ? registro.messages : [];
      /** @type {Array<Record<string, any>> | null} */
      let historicoServidor = null;
      const lerHistoricoServidor = async () => {
        if (!historicoServidor) historicoServidor = await historicoConvertido(serverId).catch(() => []);
        return historicoServidor;
      };
      let anterior = ultimoTurno && ultimoTurno.serverId === serverId ? ultimoTurno : null;
      /* Sem o turno na memória (app reaberto): a última fala do aluno no
         histórico é a candidata, como o `latestUser` do host. */
      if (!anterior) {
        const mensagens = await lerHistoricoServidor();
        const ultima = [...mensagens].reverse().find((/** @type {any} */ m) => m.role === 'user');
        if (ultima) {
          const texto = (ultima.content || []).filter((/** @type {any} */ p) => p.type === 'text').map((/** @type {any} */ p) => p.text).join('\n');
          anterior = {serverId, text: texto, files: [], modelo: ''};
          (/** @type {any} */ anterior).messageId = ultima.id;
        }
      }
      if (!anterior) return {refused: true, code: 'RETRY_NO_TURN'};
      /* Como o `get_messages` fiel (service.cjs:294-295): sem `messages` no
         descritor, o histórico do servidor popula a base em memória antes do
         retry; com os dois vazios, a base fica vazia como na fiel. */
      const base = mensagensDescritor.length ? mensagensDescritor : await lerHistoricoServidor();
      const ultimaPergunta = base.findLastIndex((/** @type {any} */ m) => m?.role === 'user');
      const conteudoPergunta = ultimaPergunta >= 0 && Array.isArray(base[ultimaPergunta]?.content) ? base[ultimaPergunta].content : [];
      const textoPergunta = conteudoPergunta.filter((/** @type {any} */ p) => p?.type === 'text').map((/** @type {any} */ p) => String(p.text || '')).join('\n');
      const textoReenvio = textoPergunta || String(anterior.text || '');
      /* `_retryPackage` fiel (service.cjs:363-373): pacote da última pergunta local; imagens/anexos resolvidos. */
      const imagensDescritor = await resolverImagensDaPergunta(conteudoPergunta, descricao);
      const daMemoria = Boolean(ultimoTurno && ultimoTurno.serverId === serverId && ultimoTurno.text === textoReenvio);
      const arquivosReenvio = daMemoria ? (Array.isArray(ultimoTurno?.files) ? ultimoTurno.files : [])
        : imagensDescritor.map((imagem) => ({type: 'file', mime: imagem.mimeType, uri: `data:${imagem.mimeType};base64,${imagem.data}`}));
      const turnos = Array.isArray(registro?.nativeTurns) ? registro.nativeTurns.slice() : [];
      const messageID = (typeof turnos.at(-1)?.messageId === 'string' && turnos.at(-1)?.messageId ? turnos.at(-1)?.messageId : '')
        || (typeof anterior.messageId === 'string' && anterior.messageId)
        || (await lerHistoricoServidor())
          .filter((/** @type {any} */ m) => m.role === 'user').pop()?.id
        || '';
      if (!messageID) return {refused: true, code: 'RETRY_NO_ENGINE_ID'};
      if (!String(textoReenvio || '').trim()) return {refused: true, code: 'RETRY_EMPTY'};
      /* A máquina de revert do host (`opencode-revert.cjs:24-43`): o stage
         marca a fala; o reenvio com o MESMO pacote comita o revert; falha
         antes do aceite desfaz o revert com DELETE /revert. */
      const staged = await tutorHttp('POST', `/api/session/${encodeURIComponent(serverId)}/revert/stage`, {messageID});
      if (!staged || staged.status < 200 || staged.status >= 300) {
        return {refused: true, code: 'OPENCODE_REVERT_REFUSED'};
      }
      if (typeof deps.iniciarEntrega === 'function') deps.iniciarEntrega();
      await garantirMcpNaPasta(pasta, String(descricao.path || ''));
      const prefixoInstrucoes = await sincronizarPromptTutor(descricao, pasta, serverId, loja);
      const chaveDaSessao = chaveNotaDaSessao(serverId);
      if (prefixoInstrucoes) prefixoArmadoPorSessao.add(chaveDaSessao);
      tradutorTutor.aguardarAceite();
      /* Reenvio também sem `model` no corpo do /prompt (opencode-adapter.cjs:396). */
      const corpo = {
        id: idDoFioDeMensagem(''),
        text: prefixoInstrucoes ? markTutorPrompt(prefixoInstrucoes, textoReenvio) : textoReenvio, resume: true,
        ...(arquivosReenvio.length ? {files: arquivosReenvio} : {}),
      };
      const usuarioUuid = globalThis.crypto.randomUUID();
      const nomeConversa = nomeDeConversaNativa(descricao.id);
      let resposta;
      try {
        resposta = await tutorHttp('POST', `/api/session/${encodeURIComponent(serverId)}/prompt`, corpo);
      } catch (erro) {
        tradutorTutor.recusar();
        if (prefixoInstrucoes) prefixoArmadoPorSessao.delete(chaveDaSessao);
        await registrarEntregaDoTurno(descricao, nomeConversa, usuarioUuid, 'uncertain');
        if (typeof deps.marcarEntregaIncerta === 'function') await deps.marcarEntregaIncerta();
        throw erro;
      }
      const item = resposta.payload?.data ?? resposta.payload;
      const aceito = resposta.status === 200 && item && (item.type === 'user' || item.role === 'user');
      const desfecho = classificarRespostaHttp(aceito, resposta.status);
      if (desfecho !== 'aceita') {
        tradutorTutor.recusar();
        if (prefixoInstrucoes) prefixoArmadoPorSessao.delete(chaveDaSessao);
        await registrarEntregaDoTurno(descricao, nomeConversa, usuarioUuid, entregaPorStatusHttp(resposta.status));
        if (desfecho === 'recusa') {
          /* `service.cjs:408-416` fiel: falha antes do aceite desfaz o revert
             e restaura o histórico; o erro `err.opencode.refused` não tem
             `code`, então o IPC o relança como erro (não como recusa). */
          try {
            const desfeito = await tutorHttp('DELETE', `/api/session/${encodeURIComponent(serverId)}/revert`);
            if (!desfeito || desfeito.status < 200 || desfeito.status >= 300) {
              throw Error(`O OpenCode não desfez o revert pendente (HTTP ${desfeito?.status}). A pergunta antiga pode ter saído do histórico do motor.`);
            }
          } catch (erroUndo) {
            emitirParaRenderer({
              type: 'desk_warn', conversationId: String(descricao.path || ''), runId: '',
              message: String(/** @type {any} */ (erroUndo)?.message || erroUndo),
            });
          }
          throw Object.assign(
            Error(mensagemTutor('err.opencode.refused', {action: 'opencode.action.prompt'})),
            {notSent: true, status: resposta.status},
          );
        }
        /* `opencode-delivery.cjs:115-116` fiel: resposta fora da recusa prova
           incerteza; o revert fica pendente e a conversa marca uncertain. */
        if (typeof deps.marcarEntregaIncerta === 'function') await deps.marcarEntregaIncerta();
        throw Object.assign(
          Error(mensagemTutor('err.opencode.unconfirmed', {action: 'opencode.action.prompt'})),
          {uncertain: true, notSent: false, status: resposta.status},
        );
      }
      const messageId = String(item.id || corpo.id);
      ultimoTurno = {...anterior, text: textoReenvio, files: arquivosReenvio, messageId};
      if (turnos.length) turnos.pop();
      turnos.push({user: usuarioUuid, messageId});
      const falaPendente = {role: 'user', content: [{type: 'text', text: textoReenvio}, ...(daMemoria ? imagensDosArquivosDaFala(arquivosReenvio) : imagensDescritor)], uuid: usuarioUuid, serverId: messageId};
      const persistencia = turnoPrincipal.aceitar({
        nomeConversa, id: usuarioUuid, fala: falaPendente,
        turnos: turnos.slice(-LOJA_CONVERSA_MAX_TURNOS),
        base: ultimaPergunta >= 0 ? base.slice(0, ultimaPergunta) : base,
        importedPrefixLength: Number.isInteger(registro?.importedPrefixLength) ? registro.importedPrefixLength : 0,
        preview: typeof registro?.preview === 'string' ? registro.preview : '',
      });
      tradutorTutor.abrirTurno(messageId, String(anterior.modelo || ''));
      try { await persistencia; } catch (erro) { registrarErroDescritor(descricao.id, erro); }
      return {streaming: tradutorTutor.ocupado(), retried: true, messageId};
    }),
  };
}

/**
 * Transporte SSE do tutor fake (B.3): sobe o servidor falso pelo Rust,
 * escuta os quadros via eventos do Tauri (API oficial injetada pelo boot,
 * B.9) e abre o fluxo. Sem escuta (teste Node), segue sem escutar — o
 * tradutor é exercitado direto nos testes.
 * @param {{invoke: (c: string, a?: Record<string, unknown>) => Promise<any>,
 *   tradutorTutor: any, registrarChamada: (n: string, d: unknown) => void,
 *   registrarReal?: (n: string, d: unknown) => void,
 *   aoPedidoMesa?: (pedido: any) => void,
 *   escutaEvento?: (canal: string, tratar: (carga: any) => void) => boolean}} deps a fiação
 * @returns {{garantirTutor: () => Promise<string>}} o transporte já montado
 */
export function criarTransporteTutor({invoke, tradutorTutor, registrarChamada, registrarReal = () => {}, aoPedidoMesa = () => {}, escutaEvento, rotaSse, aoSseFim}) {
  let escutando = false;

  /** Escuta os canais de evento uma única vez. */
  function escutarEventosSse() {
    if (escutando) return;
    escutando = true;
    if (typeof escutaEvento !== 'function') {
      registrarChamada('eventosSse', 'stub: sem a API oficial de eventos nesta sessão');
      return;
    }
    /** @param {string} canal @param {(quadro: any) => void} tratar */
    const escutar = (canal, tratar) => {
      escutaEvento(canal, (carga) => tratar(carga));
    };
    escutar('casca-tutor-sse', (quadro) => {
      if (quadro && typeof quadro.type === 'string') {
        /* B.11 fatia 5: quadro da sessão do chat lateral vai ao tradutor dele,
           nunca ao principal (a conversa principal não vê o turno lateral). */
        if (typeof rotaSse === 'function' && rotaSse(quadro)) return;
        tradutorTutor.receberSse(quadro.type, quadro.data && typeof quadro.data === 'object' ? quadro.data : {});
      }
    });
    /* A queda não liquida o turno: o Rust reconecta e os quadros seguintes
       chegam pela conexão nova (a reconexão do leitor real). */
    escutar('casca-tutor-sse-queda', (quadro) => {
      registrarReal('sseReconexao', `conexão caiu (tentativa ${quadro?.tentativa ?? '?'}); reconectando sem liquidar o turno`);
    });
    escutar('casca-tutor-sse-fim', () => {
      tradutorTutor.fecharSse();
      if (typeof aoSseFim === 'function') aoSseFim();
    });
    escutar('casca-mesa-pedido', (pedido) => aoPedidoMesa(pedido));
  }

  return {
    /** Sobe o servidor (idempotente no Rust), escuta o SSE e abre o fluxo. */
    async garantirTutor() {
      const base = await invoke('casca_tutor_subir');
      escutarEventosSse();
      await invoke('casca_tutor_sse_abrir');
      return base;
    },
  };
}

/**
 * O religamento da ponte ociosa do tutor (a decisão fiel de
 * tutor-relink.cjs:7-15 e main.cjs:332-337): sem ponte, nada a religar;
 * com turno em curso, `busy` sem tocar em nada (o renderer avisa e a
 * troca vale na próxima conexão); ociosa, persiste o estado e derruba
 * a ponte — o renderer reconecta em seguida (`relinked: true`).
 * @param {{ponteSubida: () => boolean, tutorOcupado: () => boolean,
 *   gravarEstado: () => Promise<void>, pararPonte: () => Promise<void>}} deps
 * @returns {() => Promise<{relinked: boolean, busy?: boolean}>}
 */
export function criarReligadorPonteTutor(deps) {
  return async () => {
    if (!deps.ponteSubida()) return {relinked: false};
    if (deps.tutorOcupado()) return {relinked: false, busy: true};
    await deps.gravarEstado();
    await deps.pararPonte();
    return {relinked: true};
  };
}

/** Marca de turno recusado dos eventos fiéis (`service.cjs:115-116`). */
export function marcaDeTurnoDoEvento(evento) {
  const estado = evento?.type === 'model_refusal' || evento?.type === 'turn_mark' ? 'pending'
    : evento?.type === 'provider_auth' ? 'pick'
      : evento?.type === 'desk_warn' && evento?.code === 'OPENCODE_MODEL_UNAVAILABLE' && (evento.turnId || evento.turnKey)
        ? (evento.applied === true ? 'fallback' : 'pick') : '';
  const turnKey = String(evento?.turnKey || evento?.turnId || '');
  const text = String(evento?.message || '').trim();
  if (!estado || !turnKey || !text) return null;
  return {turnKey, text, state: estado, at: Number(evento?.at) || Date.now()};
}

/** `persistTurnMark` fiel: grava no descritor da conversa dona. */
export function registrarMarcaDeTurno(invoke, idConversa, evento) {
  const marca = marcaDeTurnoDoEvento(evento);
  if (!marca || typeof idConversa !== 'string' || !idConversa) return null;
  return acrescentarMarcaTurno(invoke, idConversa, marca);
}

/**
 * O próximo passo do harness de rolagem (B.10, destino B.2 nº 7): anda
 * `fracao` da altura visível por vez até o fim do contêiner do leitor.
 * @param {{scrollTop: number, scrollHeight: number, clientHeight: number}} medicao
 * @param {number} [fracao]
 * @returns {number | null} o próximo `scrollTop`, ou null no fim
 */
export function proximoPassoRolagem(medicao, fracao = 0.9) {
  const maximo = Math.max(0, medicao.scrollHeight - medicao.clientHeight);
  if (medicao.scrollTop >= maximo) return null;
  return Math.min(maximo, medicao.scrollTop + medicao.clientHeight * fracao);
}

/**
 * Palpite síncrono do modo da barra de título (B.11, B9#3) a partir do
 * `navigator.platform`: o renderer copia decide a faixa própria lendo
 * `desk.titleBarMode` na inicialização (`initTitleBar`), antes de
 * qualquer `invoke` responder — o Mac é `system`, Windows e Linux
 * são `overlay`, como o `usesOverlayTitleBar` fiel. O Rust confirma
 * com `casca_barra_modo` (aí mora o escape `SUMMA_SYSTEM_TITLEBAR=1`,
 * que o JS não lê) e o shim corrige o DOM se o palpite errou.
 * @param {string} plataforma o `navigator.platform`
 * @returns {'overlay' | 'system'}
 */
export function palpiteModoBarra(plataforma) {
  const texto = typeof plataforma === 'string' ? plataforma : '';
  if (/^Mac/i.test(texto)) return 'system';
  if (/Win/i.test(texto) || /Linux/i.test(texto)) return 'overlay';
  return 'system';
}
