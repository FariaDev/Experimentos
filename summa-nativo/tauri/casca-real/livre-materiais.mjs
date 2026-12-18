// @ts-check
/* Materiais da aba Livre (B.11 fatia 19; D2/D3 na B.11): importar PDF com
   a cópia gerenciada e o rollback do `importPdf` fiel
   (free-workspace-materials.cjs); gerar o PDF do material pela janela
   escondida do porte (`casca_material_gerar_pdf`, o `createPDF` do
   WKWebView no lugar do `printToPDF` do Electron fiel,
   material-pdf.cjs) e salvar na pasta do curso; promover a sessão a
   matéria nova e copiar material para um curso pela transação fiel
   (free-promotion-host.cjs + free-promotion.cjs +
   free-workspace-promotion.cjs) nos equivalentes do porte — config e
   estado isolados, diário em `<casca>/free-promotions/`, palco sob o pai
   escolhido. A loja de sessões vem de `livre-metodos.mjs`; I/O em deps. */
import {
  ErroLivre, ID_LIVRE, MAX_BYTES_MATERIAL_LIVRE, MAX_TENTATIVAS_NOME_LIVRE, RE_SHA256_LIVRE,
  nomeCandidatoLivre, slugPastaLivre, stemSeguroLivre, tetoMateriaisLivre, tetoRascunhoLivre,
  tetoTituloLivre,
} from './livre-shim.mjs';
import {normalizarOcultasConfig} from './config-shim.mjs';
import {normalizarLayoutCarregado, sanitizarEstadoCurso} from './estado-shim.mjs';
import {causaTexto} from './erro-detalhe.mjs';

/**
 * Os métodos de material sobre a loja de sessões. Deps de I/O:
 * `escolherPdf`, `lerBytesPdf`, `codificarB64`, `gravarMaterial`,
 * `apagarMaterial`, `sha256Hex`, `novoId`, `agoraIso`, `registrarReal`,
 * `registrarChamada` (os de sessão, como `comMutacao`, vêm da loja).
 * @param {any} sessoes @param {any} deps
 */
function criarMateriaisLivres(sessoes, deps) {
  const registrarLogFiel = typeof deps.registrarLogFiel === 'function' ? deps.registrarLogFiel : () => {};
  const mensagemDeErro = (/** @type {unknown} */ erro) => erro instanceof Error ? erro.message : String(erro);

  /** O `rememberPdfModel` dentro do try/catch do free-host.cjs:74,89. @param {any} escolha */
  async function lembrarModeloPdfComLog(escolha) {
    try { await deps.lembrarModeloPdf?.(escolha); }
    catch (erro) { registrarLogFiel('tutor-pdf', 'info', `PDF salvo; modelo não lembrado: ${mensagemDeErro(erro)}`); }
  }

  /** A assinatura `%PDF-` nos primeiros KB, como o `importPdf` fiel confere. @param {Uint8Array} bytes @returns {boolean} */
  function temAssinaturaPdf(bytes) {
    const janela = bytes.subarray(0, Math.min(1024, bytes.length));
    for (let i = 0; i + 5 <= janela.length; i++) {
      if (janela[i] === 0x25 && janela[i + 1] === 0x50 && janela[i + 2] === 0x44 && janela[i + 3] === 0x46 && janela[i + 4] === 0x2d) return true;
    }
    return false;
  }

  /**
   * Grava no primeiro nome candidato livre (o laço `linkSync`/EEXIST fiel,
   * aqui a gravação exclusiva do Rust).
   * @param {string} sessionId @param {string} stem @param {Uint8Array} bytes
   * @returns {Promise<{path: string, bytes: number, name: string}>}
   */
  async function gravarComNomeCandidato(sessionId, stem, bytes) {
    const base64 = deps.codificarB64(bytes);
    for (let tentativa = 0; tentativa < MAX_TENTATIVAS_NOME_LIVRE; tentativa++) {
      const nome = nomeCandidatoLivre(stem, '.pdf', tentativa);
      try {
        const gravado = await deps.gravarMaterial({sessaoId: sessionId, nome, base64});
        const nomeGravado = String(gravado.path || '').split(/[/\\]/).at(-1) || nome;
        const total = Number(gravado.bytes);
        return {path: String(gravado.path), bytes: Number.isFinite(total) && total > 0 ? Math.trunc(total) : bytes.length, name: nomeGravado};
      } catch (erro) {
        const mensagem = erro instanceof Error ? erro.message : String(erro);
        if (!mensagem.includes('já existe')) throw erro;
      }
    }
    throw new ErroLivre('COLLISION', 'não foi possível achar um nome livre para o PDF');
  }

  /**
   * Registra o material já gravado (o `registerMaterial` fiel): teto e
   * caminho repetido recusam; falha desfaz o arquivo criado aqui.
   * @param {Record<string, any>} registro @param {Record<string, any>} entrada
   * @param {Readonly<Record<string, any>>} escopo @returns {Promise<Record<string, any>>}
   */
  async function registrarMaterialImportado(registro, entrada, escopo) {
    const atual = sessoes.buscar(registro.id) || registro;
    if (atual.materials.length >= tetoMateriaisLivre()) {
      await deps.apagarMaterial(entrada.path).catch(() => false);
      throw new ErroLivre('TOO_MANY', 'limite de materiais da sessão atingido');
    }
    if (atual.materials.some((/** @type {any} */ material) => material.path === entrada.path)) {
      await deps.apagarMaterial(entrada.path).catch(() => false);
      throw new ErroLivre('EXISTS', 'material já registrado');
    }
    sessoes.assertEscopo(escopo);
    try {
      const gravado = sessoes.gravarRegistro(atual, {materials: [...atual.materials, entrada]}, escopo.rev);
      await sessoes.persistir();
      return gravado;
    } catch (erro) {
      await deps.apagarMaterial(entrada.path).catch(() => false);
      throw erro;
    }
  }

  /**
   * O `free-open-pdf` + `importPdf` fiéis (free-host.cjs:106,
   * free-workspace-materials.cjs:74): diálogo, leitura verificada
   * (assinatura, teto de 64 MiB, sha256), cópia gerenciada e registro com
   * rollback. Cancelar o diálogo devolve `{cancelled: true}`.
   * @returns {Promise<Record<string, any>>}
   */
  async function importarPdf() {
    return sessoes.comMutacao('open-pdf', async () => {
      const registro = sessoes.registroAtivoOuErro();
      sessoes.assertAberto(registro);
      if (registro.materials.length >= tetoMateriaisLivre()) {
        throw new ErroLivre('TOO_MANY', 'limite de materiais da sessão atingido');
      }
      const escopo = sessoes.capturarEscopo(registro.id);
      const escolhido = await deps.escolherPdf();
      if (!escolhido) return {cancelled: true};
      return importarComEscopo(registro, escopo, escolhido);
    });
  }

  /**
   * O ramo Livre do `open-dropped-pdf` fiel (pdf-drop-host.cjs:27): o
   * PDF solto sobre a mesa é importado como material da sessão — sem
   * diálogo — em vez de virar leitor avulso. O foco no painel é do
   * chamador (boot), como o `focusFreeMaterial` do host fiel.
   * @param {unknown} caminho @returns {Promise<Record<string, any>>}
   */
  async function importarPdfSoltado(caminho) {
    return sessoes.comMutacao('open-dropped-pdf', async () => {
      const registro = sessoes.registroAtivoOuErro();
      sessoes.assertAberto(registro);
      if (typeof caminho !== 'string' || !caminho) {
        throw new ErroLivre('BAD_SOURCE', `caminho do PDF solto inválido: recebido ${JSON.stringify(caminho)}; esperado string não vazia.`);
      }
      if (registro.materials.length >= tetoMateriaisLivre()) {
        throw new ErroLivre('TOO_MANY', 'limite de materiais da sessão atingido');
      }
      const escopo = sessoes.capturarEscopo(registro.id);
      return importarComEscopo(registro, escopo, caminho);
    });
  }

  /** O núcleo comum do diálogo e do soltar: leitura verificada, cópia gerenciada e registro. */
  async function importarComEscopo(registro, escopo, escolhido) {
    sessoes.assertEscopo(escopo);
    const corrente = sessoes.buscar(registro.id);
    if (!corrente || corrente.id !== registro.id) throw new ErroLivre('STALE', 'A sessão Livre mudou; o PDF não foi importado.');
    sessoes.assertAberto(corrente);
    /** @type {Uint8Array} */
    let bytes;
    try {
      bytes = await deps.lerBytesPdf(escolhido);
    } catch {
      throw new ErroLivre('BAD_SOURCE', 'PDF não pôde ser lido');
    }
    if (!bytes || bytes.length === 0) throw new ErroLivre('BAD_PDF', 'PDF vazio');
    if (bytes.length > MAX_BYTES_MATERIAL_LIVRE) throw new ErroLivre('TOO_BIG', 'PDF acima do teto');
    if (!temAssinaturaPdf(bytes)) throw new ErroLivre('BAD_PDF', 'arquivo não parece um PDF');
    const digest = await deps.sha256Hex(bytes);
    sessoes.assertEscopo(escopo);
    if (!RE_SHA256_LIVRE.test(digest)) throw new ErroLivre('VERIFY', 'cópia do PDF não confere com o original');
    const baseNome = String(escolhido).split(/[/\\]/).at(-1) || '';
    const stem = stemSeguroLivre(baseNome.replace(/\.pdf$/i, ''));
    const gravado = await gravarComNomeCandidato(registro.id, stem, bytes);
    try {
      sessoes.assertEscopo(escopo);
    } catch (erro) {
      await deps.apagarMaterial(gravado.path).catch(() => false);
      throw erro;
    }
    const entrada = {
      id: `m_${String(deps.novoId()).replace(/[^a-zA-Z0-9]/g, '').slice(0, 16)}`,
      name: gravado.name,
      path: gravado.path,
      kind: 'imported',
      bytes: gravado.bytes,
      sha256: digest.toLowerCase(),
      addedAt: deps.agoraIso(),
    };
    const atualizado = await registrarMaterialImportado(corrente, entrada, escopo);
    deps.registrarReal('livre.importarPdf', `${entrada.name} bytes=${entrada.bytes}`);
    return {material: entrada, path: entrada.path, name: entrada.name, workspace: atualizado};
  }

  /**
   * As validações fiéis do `saveMaterial` (materials.cjs:147): vazio e
   * acima do teto recusam antes de gerar qualquer byte.
   * @param {any} payload @returns {{title: string, markdown: string}}
   */
  function validarPedidoMaterial(payload) {
    const markdown = typeof payload?.markdown === 'string' ? payload.markdown : '';
    if (markdown.trim() === '') throw new ErroLivre('EMPTY', 'escreva o conteúdo do PDF antes de salvar');
    if (markdown.length > tetoRascunhoLivre()) {
      throw new ErroLivre('TOO_BIG', `conteúdo do PDF acima do teto: recebido ${markdown.length}; o teto é ${tetoRascunhoLivre()}.`);
    }
    const titulo = typeof payload?.title === 'string' ? payload.title.slice(0, tetoTituloLivre()) : '';
    return {title: titulo, markdown};
  }

  /**
   * O título que nomeia o PDF (o `fitTitle` fiel): espaços colapsados e
   * teto de 200 para caber no nome do arquivo.
   * @param {unknown} titulo @param {string} padrao @returns {string}
   */
  function tituloDoPdf(titulo, padrao) {
    const limpo = (typeof titulo === 'string' ? titulo : '').trim().replace(/\s+/g, ' ');
    return (limpo || String(padrao || '').trim().replace(/\s+/g, ' ') || 'Material').slice(0, 200);
  }

  /** Decodifica base64 em bytes (o PDF volta do Rust assim). @param {string} texto @returns {Uint8Array} */
  function decodificarBase64(texto) {
    const binario = atob(String(texto || '').replace(/\s+/g, ''));
    const bytes = new Uint8Array(binario.length);
    for (let i = 0; i < binario.length; i++) bytes[i] = binario.charCodeAt(i);
    return bytes;
  }

  /**
   * Traduz o relatório da janela de impressão no erro nomeado fiel:
   * `MATH` (mensagem da conferência), `OVERFLOW` e `TOO_BIG` bloqueiam
   * antes de qualquer escrita, como no `material-pdf.cjs`.
   * @param {any} relatorio @returns {never}
   */
  function lancarFalhaGeracao(relatorio) {
    const codigo = String(relatorio?.codigo || 'ERRO');
    const mensagem = typeof relatorio?.mensagem === 'string' && relatorio.mensagem
      ? relatorio.mensagem
      : codigo === 'OVERFLOW'
        ? 'OVERFLOW: a fórmula não cabe na largura útil do PDF — simplifique ou divida o material.'
        : codigo === 'TOO_BIG'
          ? 'PDF acima do teto do material.'
          : 'o PDF do material não foi gerado';
    throw new ErroLivre(codigo, mensagem);
  }

  /**
   * Gera os bytes do PDF pela janela escondida do porte e aplica as
   * conferências de saída (assinatura e teto de bytes da loja Rust).
   * O relatório cru (`modelo`/`opcoes`/`diagnosticos`/modelo de página) sobe
   * junto para a prévia do material usar o mesmo caminho.
   * @param {{title: string, markdown: string, model: any, options: any, context: string}} pedido
   * @returns {Promise<{bytes: Uint8Array, relatorio: any}>}
   */
  async function gerarRelatorioPdf(pedido) {
    if (typeof deps.gerarPdf !== 'function') {
      throw new ErroLivre('INDISPONIVEL', 'gerar o PDF do material não está ligado nesta casca');
    }
    const relatorio = await deps.gerarPdf(pedido);
    if (!relatorio || relatorio.ok !== true || typeof relatorio.pdfBase64 !== 'string') {
      lancarFalhaGeracao(relatorio);
    }
    const bytes = decodificarBase64(relatorio.pdfBase64);
    if (bytes.length > MAX_BYTES_MATERIAL_LIVRE) {
      throw new ErroLivre('TOO_BIG', `conteúdo do PDF acima do teto: recebido ${bytes.length} bytes; o teto é ${MAX_BYTES_MATERIAL_LIVRE} bytes.`);
    }
    if (!temAssinaturaPdf(bytes)) throw new ErroLivre('BAD_PDF', 'o PDF gerado não confere');
    return {bytes, relatorio};
  }

  /**
   * O `savePdf` do host fiel na forma que o `saveMaterial` consome.
   * @param {{title: string, markdown: string, model: any, options: any, context: string}} pedido
   * @returns {Promise<{bytes: Uint8Array, modelo: any, opcoes: any}>}
   */
  async function gerarBytesPdf(pedido) {
    const {bytes, relatorio} = await gerarRelatorioPdf(pedido);
    return {bytes, modelo: relatorio.modelo ?? pedido.model, opcoes: relatorio.opcoes ?? pedido.options};
  }

  /**
   * Grava no curso no primeiro nome candidato livre, como o laço de nomes
   * do `savePdf` fiel (o Rust publica exclusivo e recusa o repetido).
   * @param {string} dirCurso @param {string} stem @param {Uint8Array} bytes
   * @returns {Promise<{nome: string, caminho: string, bytes: number, sha256: string}>}
   */
  async function gravarCursoComNomeCandidato(dirCurso, stem, bytes) {
    const base64 = deps.codificarB64(bytes);
    for (let tentativa = 0; tentativa < MAX_TENTATIVAS_NOME_LIVRE; tentativa++) {
      const nome = nomeCandidatoLivre(stem, '.pdf', tentativa);
      try {
        const gravado = await deps.gravarMaterialCurso({dirCurso, nome, base64});
        return {
          nome: String(gravado.nome || nome),
          caminho: String(gravado.caminho),
          bytes: Number(gravado.bytes) || bytes.length,
          sha256: String(gravado.sha256 || ''),
        };
      } catch (erro) {
        const mensagem = erro instanceof Error ? erro.message : String(erro);
        if (!mensagem.includes('já existe')) throw erro;
      }
    }
    throw new ErroLivre('COLLISION', 'não foi possível achar um nome livre para o PDF');
  }

  /**
   * O `free-save-material` fiel (free-host.cjs:84) com o renderizador do
   * porte: valida, gera pela janela escondida, grava gerenciado, registra
   * com rollback, limpa o rascunho consumido e lembra o modelo.
   * @param {any} payload @returns {Promise<Record<string, any>>}
   */
  async function salvarMaterial(payload) {
    const material = await sessoes.comMutacao('save-pdf', async () => {
      const registro = sessoes.registroAtivoOuErro();
      sessoes.assertAberto(registro);
      if (registro.materials.length >= tetoMateriaisLivre()) {
        throw new ErroLivre('TOO_MANY', 'limite de materiais da sessão atingido');
      }
      const {markdown} = validarPedidoMaterial(payload);
      const titulo = tituloDoPdf(payload?.title, registro.title);
      const escopo = sessoes.capturarEscopo(registro.id);
      const gerado = await gerarBytesPdf({
        title: titulo, markdown,
        model: payload?.model ?? null, options: payload?.options ?? null,
        context: registro.id,
      });
      sessoes.assertEscopo(escopo);
      const gravado = await gravarComNomeCandidato(registro.id, stemSeguroLivre(titulo), gerado.bytes);
      const entrada = {
        id: `materials/${gravado.name}`,
        name: gravado.name,
        path: gravado.path,
        kind: 'pdf',
        bytes: gravado.bytes,
        sha256: (await deps.sha256Hex(gerado.bytes)).toLowerCase(),
        createdAt: deps.agoraIso(),
      };
      const draftId = typeof payload?.draftId === 'string' ? payload.draftId : '';
      try {
        sessoes.assertEscopo(escopo);
        const atual = sessoes.buscar(registro.id) || registro;
        const patch = {materials: [...atual.materials, entrada]};
        if (draftId && atual.pdfDraft && atual.pdfDraft.id === draftId) patch.pdfDraft = null;
        sessoes.gravarRegistro(atual, patch, escopo.rev);
        await sessoes.persistir();
      } catch (erro) {
        await deps.apagarMaterial(gravado.path).catch(() => false);
        throw erro;
      }
      await deps.aoMaterialLivreGerado?.(entrada);
      await lembrarModeloPdfComLog({model: gerado.modelo, options: gerado.opcoes});
      deps.registrarReal('livre.salvarMaterial', `${entrada.name} bytes=${entrada.bytes}`);
      return entrada;
    });
    /* O `free-save-material` fiel devolve o `initialData` depois do
       `freeMutate` (`free-host.cjs:77-80`), quando o persist adiado já rodou. */
    return {saved: true, material, data: await deps.dadosCorrentes()};
  }

  /**
   * O `course-save-material` fiel (free-host.cjs:82): com a sessão livre
   * ativa recusa pedindo uma matéria; sem matéria alvo recusa
   * `course.notFound`; salvando, grava em `<curso>/Materiais da Mesa/` e
   * registra no estado da matéria, com rollback do arquivo.
   * @param {any} payload @returns {Promise<Record<string, any>>}
   */
  async function salvarMaterialCurso(payload) {
    return sessoes.comMutacao('course-pdf', async () => {
      const {markdown} = validarPedidoMaterial(payload);
      if (sessoes.ativo()) {
        throw new ErroLivre('err.free.pickCourseToSave', 'Para salvar direto na matéria, abra a matéria antes de gerar o PDF.');
      }
      const curso = await deps.resolverCursoSalvar();
      if (!curso || typeof curso.path !== 'string' || !curso.path) {
        throw new ErroLivre('err.course.notFound', 'A matéria aberta não tem pasta para guardar o PDF.');
      }
      const atual = await deps.lerDesk();
      const titulo = tituloDoPdf(payload?.title, String(curso.name || 'Material'));
      const gerado = await gerarBytesPdf({
        title: titulo, markdown,
        model: payload?.model ?? null, options: payload?.options ?? null,
        context: String(curso.id || ''),
      });
      const gravado = await gravarCursoComNomeCandidato(curso.path, stemSeguroLivre(titulo), gerado.bytes);
      const entradaEstado = {id: `Materiais da Mesa/${gravado.nome}`, path: `Materiais da Mesa/${gravado.nome}`, page: 1, zoom: 1};
      try {
        const estadoCurso = (atual.courseStates && atual.courseStates[curso.id]) || {};
        const pdfs = [entradaEstado, ...((estadoCurso.pdfs || []).filter((/** @type {any} */ pdf) => pdf.path !== entradaEstado.path))];
        await deps.gravarDesk({
          ...atual,
          courseStates: {...(atual.courseStates || {}), [curso.id]: {...estadoCurso, pdfs}},
        });
      } catch (erro) {
        await deps.apagarMaterialCurso({dirCurso: curso.path, caminho: gravado.caminho}).catch(() => false);
        throw erro;
      }
      await lembrarModeloPdfComLog({model: gerado.modelo, options: gerado.opcoes});
      try { await deps.limparRascunhoCurso?.(typeof payload?.draftId === 'string' ? payload.draftId : ''); }
      catch (erro) { registrarLogFiel('tutor-pdf', 'info', `PDF salvo; prévia preservada: ${mensagemDeErro(erro)}`); }
      deps.registrarReal('livre.salvarMaterialCurso', `${gravado.nome} bytes=${gravado.bytes}`);
      return {
        saved: true,
        material: {
          id: entradaEstado.id, name: gravado.nome, path: gravado.caminho,
          bytes: gravado.bytes, sha256: gravado.sha256, courseName: curso.name,
        },
        data: await deps.dadosCorrentes(),
      };
    });
  }

  /**
   * Aplica config + desk da promoção (a fase `applying` fiel e o replay da
   * recuperação): a entrada nova na config isolada e o estado da matéria
   * nova ativo no desk isolado.
   * @param {{cursoId: string, nome: string, path: string, courseState: any, sessaoToken: string}} alvo
   * @returns {Promise<void>}
   */
  async function aplicarConfigEDeskPromocao(alvo) {
    const config = (await deps.lerConfigJson()) || {};
    const atuais = (Array.isArray(config.courses) ? config.courses : [])
      .filter((/** @type {any} */ curso) => curso && curso.id !== alvo.cursoId && curso.id !== ID_LIVRE);
    /* A 1.5.3 grava a config já normalizada (`free-promotion-host.cjs:138`);
       aqui ela vem crua do disco, e a lista antiga do porte (textos) voltaria
       a ser gravada fora do formato `{id, path}`. */
    const configAtualizada = {
      ...config,
      courses: [...atuais, {id: alvo.cursoId, name: alvo.nome, path: alvo.path}],
      hiddenCourses: normalizarOcultasConfig(config.hiddenCourses),
    };
    await deps.gravarConfigJson(configAtualizada);
    const desk = await deps.lerDesk();
    const saved = sanitizarEstadoCurso(alvo.courseState || {});
    const layout = normalizarLayoutCarregado({...saved, theme: desk.theme});
    await deps.gravarDesk({
      ...desk,
      session: saved.session || '',
      courseId: alvo.cursoId,
      activeCourseId: alvo.cursoId,
      activeSession: alvo.sessaoToken || desk.activeSession || '',
      draft: layout.draft,
      study: saved.study,
      pdfs: saved.pdfs || [],
      pdfRotations: saved.pdfRotations || {},
      referenceVisible: layout.referenceVisible,
      chatWidth: layout.chatWidth,
      calcHeight: layout.calcHeight,
      pdfSplit: layout.pdfSplit,
      theme: layout.theme,
      courseStates: {...(desk.courseStates || {}), [alvo.cursoId]: saved},
    });
    return configAtualizada;
  }

  /**
   * O `courseState` da promoção fiel (`free-promotion-host.cjs:87-119`):
   * layout da sessão Livre + estado vivo, com os caminhos dos materiais
   * mapeados para a pasta nova. Sem a costura nova (testes de unidade),
   * mantém o `courseStates` do desk.
   * @param {Record<string, any>} registro
   * @param {Map<string, string>} materialMap
   * @param {any} desk0
   * @returns {Promise<Record<string, any>>}
   */
  async function construirEstadoCursoPromocao(registro, materialMap, desk0) {
    if (typeof deps.lerEstadoLivrePromocao !== 'function') {
      return (desk0.courseStates && (desk0.courseStates[desk0.courseId] || desk0.courseStates[desk0.activeCourseId])) || {};
    }
    const origem = deps.lerEstadoLivrePromocao() || {};
    const saved = sanitizarEstadoCurso(origem.entrada || {});
    const vivo = origem.estadoVivo && typeof origem.estadoVivo === 'object' ? origem.estadoVivo : {};
    const pdfs = [];
    const seen = new Set();
    for (const item of saved.pdfs || []) {
      const target = item?.path ? materialMap.get(item.path) : '';
      if (!target || seen.has(target)) continue;
      seen.add(target);
      pdfs.push({...item, path: target});
    }
    const pdfRotations = {};
    for (const [from, rotation] of Object.entries(saved.pdfRotations || {})) {
      const target = materialMap.get(from);
      if (target) pdfRotations[target] = rotation;
    }
    const nativePath = registro.nativePath || vivo.session || '';
    const started = Date.parse(registro.createdAt) || Date.parse(deps.agoraIso()) || Date.now();
    const preview = typeof deps.previaSessaoPromocao === 'function'
      ? String((await deps.previaSessaoPromocao(nativePath)) || '') : '';
    const study = typeof deps.limparEstudoPromocao === 'function'
      ? await deps.limparEstudoPromocao(vivo.study)
      : (vivo.study && typeof vivo.study === 'object' ? vivo.study : {});
    return {
      pdfs, pdfRotations,
      session: nativePath,
      sessions: [{path: nativePath, started, preview}],
      sessionStudies: {[nativePath]: study},
      draft: typeof vivo.draft === 'string' ? vivo.draft : '',
      study,
      referenceVisible: vivo.referenceVisible,
      chatWidth: vivo.chatWidth,
      calcHeight: vivo.calcHeight,
      pdfSplit: vivo.pdfSplit,
      ggbBase64: typeof vivo.ggbBase64 === 'string' ? vivo.ggbBase64 : '',
    };
  }

  /**
   * O log do rollback fiel (`free-promotion-host.cjs:149-152`): no máximo
   * UMA linha `rollback da promoção falhou` por tentativa, mesmo que mais de
   * um passo falhe; os passos seguintes continuam rodando.
   * @returns {(erro: unknown) => void}
   */
  function criarRegistradorFalhaRollback() {
    let registrada = false;
    return (erro) => {
      if (registrada) return;
      registrada = true;
      registrarLogFiel('free', 'info', `rollback da promoção falhou: ${mensagemDeErro(erro)}`);
    };
  }

  /** O caminho existe no disco (o `lstatSync(..., {throwIfNoEntry:false})` do fiel). */
  async function existeCaminho(caminho) {
    if (typeof caminho !== 'string' || !caminho || typeof deps.existeCaminho !== 'function') return false;
    try { return Boolean(await deps.existeCaminho(caminho)); } catch { return false; }
  }

  /** Sessão do diário: `freeSessionId` fiel; no diário do porte mora em `registro.sessaoId`. */
  function sessaoDoDiario(journal, executado) {
    if (executado && typeof executado.sessaoId === 'string' && executado.sessaoId) return executado.sessaoId;
    if (journal && journal.registro && typeof journal.registro === 'object') {
      const id = journal.registro.sessaoId;
      if (typeof id === 'string' && id) return id;
    }
    if (journal && typeof journal.freeSessionId === 'string' && journal.freeSessionId) return journal.freeSessionId;
    if (journal && typeof journal.sessaoId === 'string' && journal.sessaoId) return journal.sessaoId;
    return '';
  }

  /** Campo textual do diário: topo (formato 1.5.3) ou `registro` (formato do porte). */
  function campoDiario(journal, executado, campo) {
    if (journal && typeof journal === 'object' && typeof journal[campo] === 'string' && journal[campo]) return journal[campo];
    if (executado && typeof executado === 'object' && typeof executado[campo] === 'string' && executado[campo]) return executado[campo];
    return '';
  }

  /** `caminho da pasta de destino` do diário (topo ou `registro.plano.folderPath`). */
  function pastaDoDiario(journal, executado, plano) {
    const direto = campoDiario(journal, executado, 'folderPath');
    if (direto) return direto;
    if (executado && executado.plano && typeof executado.plano.folderPath === 'string' && executado.plano.folderPath) return executado.plano.folderPath;
    if (plano && typeof plano.folderPath === 'string' && plano.folderPath) return plano.folderPath;
    return '';
  }

  /** O `mustLoad` do store: sem sessão válida a operação do diário falha como na 1.5.3. */
  function exigirRegistro(sessaoId) {
    if (typeof sessaoId !== 'string' || !sessaoId) throw new ErroLivre('BAD_ID', 'id de sessão livre inválido');
    const registro = sessoes.buscar(sessaoId);
    if (!registro) throw new ErroLivre('NOT_FOUND', 'workspace livre não encontrado');
    return registro;
  }

  /**
   * O `rollbackPromotion` do store fiel (`free-workspace-promotion.cjs:233-250`)
   * sobre o plano atual do registro: o disco é desfeito com as guardas do Rust
   * e só então o registro perde a promoção. Sem plano, nada a desfazer.
   * @param {string} sessaoId @returns {Promise<{rolledBack: boolean, reason?: string}>}
   */
  async function desfazerPromocaoStore(sessaoId) {
    const registro = exigirRegistro(sessaoId);
    const plano = registro.promotion;
    if (!plano) return {rolledBack: false, reason: 'nothing-to-undo'};
    await deps.desfazerPromocaoDisco(plano);
    const atual = sessoes.buscar(sessaoId) || registro;
    sessoes.gravarRegistro(atual, {promotion: null}, atual.rev);
    await sessoes.persistir();
    return {rolledBack: true};
  }

  /**
   * O `commitPromotion` do store fiel (`free-workspace-promotion.cjs:145-215`)
   * sobre a loja de sessões do porte: transição prepared→committing com
   * courseId/nome, rename+conferência no Rust e recibo promoted sem staging.
   * @param {string} sessaoId
   * @param {{token?: string, courseId?: string, courseName?: string}} dados
   * @returns {Promise<Record<string, any>>}
   */
  async function commitPromocaoStore(sessaoId, dados = {}) {
    const registro = exigirRegistro(sessaoId);
    let plano = registro.promotion;
    if (!plano || (plano.status !== 'prepared' && plano.status !== 'committing')) {
      throw new ErroLivre('NOT_PREPARED', 'nenhuma promoção preparada para confirmar');
    }
    if (dados.token && dados.token !== plano.token) {
      throw new ErroLivre('BAD_TOKEN', 'promoção preparada é de outra operação');
    }
    const cursoId = typeof dados.courseId === 'string' && dados.courseId ? dados.courseId : (typeof plano.courseId === 'string' ? plano.courseId : '');
    const nomeCurso = typeof dados.courseName === 'string' && dados.courseName.trim()
      ? dados.courseName.trim()
      : (typeof plano.courseName === 'string' ? plano.courseName : '');
    const pastaExiste = plano.folderPath ? await existeCaminho(plano.folderPath) : false;
    if (plano.status === 'prepared') {
      if (pastaExiste) {
        try { await deps.desfazerPromocaoDisco({...plano, status: 'prepared'}); } catch { /* 1.5.3: removeStagingGuarded silencioso */ }
        const atual = sessoes.buscar(sessaoId) || registro;
        sessoes.gravarRegistro(atual, {promotion: null}, atual.rev);
        await sessoes.persistir();
        throw new ErroLivre('COLLISION', 'a pasta de destino apareceu durante a operação; nada foi sobrescrito');
      }
      const palcoExiste = plano.stagingPath ? await existeCaminho(plano.stagingPath) : false;
      if (!palcoExiste) throw new ErroLivre('NOT_PREPARED', 'staging da promoção sumiu; desfaça e prepare de novo');
      const aoCommitting = {
        ...plano,
        status: 'committing',
        courseId: cursoId || plano.courseId || '',
        courseName: nomeCurso || plano.courseName || '',
        at: deps.agoraIso(),
      };
      sessoes.gravarRegistro(registro, {promotion: aoCommitting}, registro.rev);
      await sessoes.persistir();
      plano = aoCommitting;
    } else {
      const palcoExiste = plano.stagingPath ? await existeCaminho(plano.stagingPath) : false;
      if (palcoExiste && pastaExiste) {
        throw new ErroLivre('CONFLICT', 'staging e pasta de destino existem ao mesmo tempo; resolva antes de confirmar');
      }
      if (!palcoExiste && !pastaExiste) {
        sessoes.gravarRegistro(registro, {promotion: null}, registro.rev);
        await sessoes.persistir();
        throw new ErroLivre('NOT_PREPARED', 'transação de promoção sem staging nem destino; desfaça e prepare de novo');
      }
    }
    const paraCommit = sessoes.buscar(sessaoId) || registro;
    const planoCommit = paraCommit.promotion || plano;
    await deps.commitPromocao(planoCommit);
    const base = sessoes.buscar(sessaoId) || paraCommit;
    const anterior = base.promotion || planoCommit;
    const receipt = {
      ...anterior,
      status: 'promoted',
      stagingPath: '',
      courseId: cursoId || anterior.courseId || '',
      courseName: nomeCurso || anterior.courseName || '',
      at: deps.agoraIso(),
    };
    delete receipt.receipt;
    sessoes.gravarRegistro(base, {promotion: receipt}, base.rev);
    await sessoes.persistir();
    return receipt;
  }

  /**
   * O `recoverPromotion` do store fiel (`free-workspace-promotion.cjs:259-296`)
   * para sessão sem diário: staging vira pasta e é conferido; conflito não
   * apaga nada; sem staging nem pasta cancela limpando a promoção.
   * @param {Record<string, any>} plano
   * @returns {Promise<{state: string, promotion?: any, reason?: string}>}
   */
  async function recuperarPromocaoSemDiario(plano) {
    const pastaExiste = plano.folderPath ? await existeCaminho(plano.folderPath) : false;
    const palcoExiste = plano.stagingPath ? await existeCaminho(plano.stagingPath) : false;
    if (plano.status === 'promoted') return {state: 'promoted', promotion: plano};
    if (plano.status === 'prepared') {
      if (pastaExiste) return {state: 'conflict', promotion: plano, reason: 'destino-existe-sem-journal'};
      if (palcoExiste) return {state: 'prepared', promotion: plano};
      return {state: 'cancelled', promotion: plano};
    }
    if (palcoExiste && pastaExiste) return {state: 'conflict', promotion: plano, reason: 'staging-e-destino'};
    if (!palcoExiste && !pastaExiste) return {state: 'cancelled', promotion: plano};
    try {
      await deps.commitPromocao(plano);
    } catch (erro) {
      return {state: 'conflict', promotion: plano, reason: mensagemDeErro(erro)};
    }
    return {state: 'committed', completed: true, promotion: plano};
  }

  /**
   * O `rollbackJournal` fiel (`free-promotion.cjs:226-245`): restaura os
   * arquivos do diário, chama o rollback do store e só então remove o diário
   * e loga `promoção ... desfeita`. Falha no store retorna `{ok:false}` sem
   * remover o diário (a linha `incompleto (store)` é gravada aqui).
   * @param {string} token @param {any} journal @param {any} executado
   * @returns {Promise<{ok: boolean, error?: string}>}
   */
  async function rollbackJournalDiario(token, journal, executado) {
    const sessaoId = sessaoDoDiario(journal, executado);
    await deps.restaurarDiario(token);
    let storeError = null;
    try {
      await desfazerPromocaoStore(sessaoId);
    } catch (erro) {
      storeError = erro;
    }
    if (storeError) {
      const texto = mensagemDeErro(storeError);
      registrarLogFiel('free', 'info', `rollback do diário ${token} incompleto (store): ${texto}`);
      return {ok: false, error: texto};
    }
    await deps.concluirDiario(token);
    registrarLogFiel('free', 'info', `promoção ${token} desfeita (${sessaoId})`);
    return {ok: true};
  }

  /**
   * O rollback da promoção durante o fluxo normal (o `txn.rollback` do host
   * fiel): restaurar que falha propaga para o log `rollback da promoção
   * falhou`; erro do store é engolido como no `rollbackJournal` sem `log`
   * (o diário fica para o boot) e a conclusão que falha também propaga.
   * @param {{token: string, plano?: any, sessaoId: string, registrarFalhaRollback?: (erro: unknown) => void}} alvo
   * @returns {Promise<{ok: boolean, error?: string}>}
   */
  async function desfazerPromocao(alvo) {
    await deps.restaurarDiario(alvo.token);
    let storeError = null;
    try {
      await desfazerPromocaoStore(alvo.sessaoId);
    } catch (erro) {
      storeError = erro;
    }
    if (storeError) return {ok: false, error: mensagemDeErro(storeError)};
    await deps.concluirDiario(alvo.token);
    return {ok: true};
  }

  /**
   * A promoção fiel (free-host.cjs `runFreePromotion`): título, pasta,
   * palco verificado, diário, config/desk, commit com rename, recibo,
   * adoção — com o rollback nomeado em qualquer falha.
   * @param {any} nomeBruto @returns {Promise<Record<string, any>>}
   */
  async function promover(nomeBruto) {
    const nome = typeof nomeBruto === 'string' ? nomeBruto.trim() : '';
    if (!nome) throw new ErroLivre('BAD_NAME', 'Dê um nome à nova matéria.');
    return sessoes.comMutacao('promote', async () => {
      const registro = sessoes.registroAtivoOuErro();
      if (registro.promotion && registro.promotion.status === 'promoted') {
        throw new ErroLivre('err.promote.contentChanged', 'O conteúdo mudou desde a criação da matéria; crie a matéria a partir de uma sessão livre nova.');
      }
      if (registro.promotion && (registro.promotion.status === 'prepared' || registro.promotion.status === 'committing')) {
        throw new ErroLivre('PROMOTION_PREPARED', 'Já há uma promoção em andamento para esta sessão.');
      }
      sessoes.assertAberto(registro);
      /* O titulo novo entra no registro antes do palco, como o
         `updateTitle` fiel — escrita direta, sem a mutação do renomear. */
      const comTitulo = sessoes.buscar(registro.id) || registro;
      sessoes.gravarRegistro(comTitulo, {title: nome.slice(0, tetoTituloLivre())}, comTitulo.rev);
      await sessoes.persistir();
      const tituloAtual = sessoes.buscar(registro.id) || comTitulo;
      const parentDir = await deps.escolherPastaPromocao();
      if (!parentDir) return {cancelled: true};
      const token = String(deps.tokenPromocao());
      const cursoId = String(deps.novoCursoId());
      const plano = await deps.prepararPromocao({
        sessaoId: registro.id,
        parentDir: String(parentDir),
        nomePastaBase: slugPastaLivre(nome),
        token,
        materiais: tituloAtual.materials.map((/** @type {any} */ material) => ({
          name: material.name, path: material.path, bytes: material.bytes, sha256: material.sha256,
        })),
      });
      const materialMap = new Map();
      registro.materials.forEach((/** @type {any} */ material, /** @type {number} */ index) => {
        const staged = plano.materials[index];
        if (staged) materialMap.set(material.path, `${plano.folderPath}/materials/${staged.name}`);
      });
      /** @type {Record<string, any>} */
      const fresco = sessoes.buscar(registro.id) || tituloAtual;
      /* O `at` do palco Rust nasce vazio; o carimbo ISO é do relógio do shim. */
      plano.at = deps.agoraIso();
      sessoes.gravarRegistro(fresco, {promotion: plano}, fresco.rev);
      await sessoes.persistir();
      const caminhos = deps.caminhosDiario();
      const desk0 = await deps.lerDesk();
      const courseState = await construirEstadoCursoPromocao(registro, materialMap, desk0);
      const registroDiario = {
        courseEntry: {id: cursoId, name: nome, path: plano.folderPath},
        courseId: cursoId, courseName: nome, courseState, plano,
        sessaoId: registro.id, nativePath: registro.nativePath || '',
        configFile: caminhos.config, deskFile: caminhos.desk,
        descriptorFile: caminhos.descritor || '',
        activeCourseId: cursoId,
        activeSession: registro.nativePath || '',
      };
      /* Ordem fiel do host (`free-promotion-host.cjs:126-128`): desk, config, descritor. */
      const arquivos = [
        {rotulo: 'desk', caminho: caminhos.desk},
        {rotulo: 'config', caminho: caminhos.config},
      ];
      if (caminhos.descritor) arquivos.push({rotulo: 'descritor', caminho: caminhos.descritor});
      await deps.abrirDiario({token, arquivos, registro: registroDiario});
      /* Ponto de virada (free-promotion-host.cjs:140-171): com o recibo gravado
         a matéria existe. Desfazer daqui em diante apagaria a pasta dela. */
      let comprometida = false;
      try {
        await deps.marcarDiario(token, 'applying');
        const configAtualizada = await aplicarConfigEDeskPromocao({
          cursoId, nome, path: plano.folderPath, courseState,
          sessaoToken: registro.nativePath || '',
        });
        await deps.marcarDiario(token, 'committing');
        const marcando = sessoes.buscar(registro.id) || fresco;
        const aoCommitting = {
          ...plano, status: 'committing', courseId: cursoId, courseName: nome, at: deps.agoraIso(),
        };
        sessoes.gravarRegistro(marcando, {promotion: aoCommitting}, marcando.rev);
        await sessoes.persistir();
        await deps.commitPromocao(aoCommitting);
        const concluindo = sessoes.buscar(registro.id) || marcando;
        sessoes.gravarRegistro(concluindo, {
          promotion: {...aoCommitting, status: 'promoted', stagingPath: '', at: deps.agoraIso()},
        }, concluindo.rev);
        await sessoes.persistir();
        comprometida = true;
        try { await deps.marcarDiario(token, 'committed'); }
        catch (erro) {
          /* free-promotion-host.cjs:146: diário que não avança depois do commit vai ao log fiel. */
          registrarLogFiel('free', 'info', `diário da promoção ${token} não avançou: ${mensagemDeErro(erro)}`);
        }
        try { await deps.concluirDiario(token); }
        catch (erro) {
          /* free-promotion-host.cjs:147: diário que não é removido depois do commit vai ao log fiel. */
          registrarLogFiel('free', 'info', `diário da promoção ${token} não foi removido: ${mensagemDeErro(erro)}`);
        }
        try { await deps.adotarPromocao({cursoId, cursoNome: nome, courseState, sessaoToken: registro.nativePath || '', configAtualizada}); }
        catch (erro) {
          /* free-promotion-host.cjs:169-171: o boot lê o estado já gravado antes do commit. */
          registrarLogFiel('free', 'info', `promoção concluída; adoção parcial: ${mensagemDeErro(erro)}`);
        }
        deps.registrarReal('livre.promover', `${nome} -> ${plano.folderPath}`);
        return {created: true, course: {id: cursoId, name: nome}, data: await deps.dadosCorrentes()};
      } catch (erro) {
        if (!comprometida) {
          const registrarFalhaRollback = criarRegistradorFalhaRollback();
          await desfazerPromocao({token, plano, sessaoId: registro.id, registrarFalhaRollback})
            .catch(registrarFalhaRollback);
        }
        throw erro;
      }
    });
  }

  /**
   * A cópia fiel (`free-add-material`): o material sai da área gerenciada
   * para `<curso>/Materiais da Mesa/` com nome candidato e entra no estado
   * da matéria; os casos inválidos fiéis recusam antes de tocar o disco.
   * @param {any} payload @returns {Promise<Record<string, any>>}
   */
  async function adicionarMaterialCurso(payload) {
    return sessoes.comMutacao('add-material', async () => {
      const registro = sessoes.registroAtivoOuErro();
      const materialId = typeof payload?.materialId === 'string' ? payload.materialId : '';
      const cursoId = typeof payload?.courseId === 'string' ? payload.courseId : '';
      const material = registro.materials.find((/** @type {any} */ item) => item.id === materialId)
        || registro.materials.find((/** @type {any} */ item) => item.name === materialId);
      if (!material) throw new ErroLivre('MATERIAL_NOT_FOUND', 'O material não está mais nesta sessão livre.');
      const cursos = await deps.listarCursos();
      const curso = cursos.find((/** @type {any} */ item) => item.id === cursoId);
      if (!curso || !curso.path) {
        throw new ErroLivre('err.course.notFound', 'A matéria escolhida não tem pasta para receber o material.');
      }
      const copiado = await deps.copiarMaterialCurso({
        sessaoId: registro.id, nomeOrigem: material.name, dirCurso: curso.path,
      });
      const nomeCopiado = String(copiado.nome || copiado.name || '');
      const entradaEstado = {id: copiado.relativo, path: copiado.relativo, page: 1, zoom: 1};
      const desk = await deps.lerDesk();
      const estadoCurso = (desk.courseStates && desk.courseStates[curso.id]) || {};
      const pdfs = [entradaEstado, ...((estadoCurso.pdfs || []).filter((/** @type {any} */ pdf) => pdf.path !== entradaEstado.path))];
      const patchDesk = {
        ...desk,
        courseStates: {...(desk.courseStates || {}), [curso.id]: {...estadoCurso, pdfs}},
      };
      if (desk.activeFreePdf === material.id) patchDesk.activeFreePdf = null;
      await deps.gravarDesk(patchDesk);
      deps.registrarReal('livre.adicionarMaterialCurso', `${nomeCopiado} -> ${curso.name || curso.id}`);
      return {
        added: true,
        material: {
          id: entradaEstado.id, name: nomeCopiado, path: copiado.caminho || copiado.path,
          bytes: copiado.bytes, sha256: copiado.sha256, courseName: curso.name,
        },
        data: await deps.dadosCorrentes(),
      };
    });
  }

  /**
   * Garante a matéria na config (o `ensureConfigCourse` fiel,
   * `free-promotion.cjs:249-260`): só anexa o `courseEntry` quando o id ainda
   * não está lá; qualquer outro campo do arquivo fica como está.
   * @param {any} journal @param {any} executado @param {any} plano
   * @returns {Promise<boolean>}
   */
  async function garantirConfigDoDiario(journal, executado, plano) {
    const caminhos = typeof deps.caminhosDiario === 'function' ? deps.caminhosDiario() : null;
    const configFile = campoDiario(journal, executado, 'configFile') || (caminhos && caminhos.config) || '';
    if (!configFile) return false;
    const cursoId = campoDiario(journal, executado, 'courseId') || (plano && plano.courseId) || '';
    if (!cursoId) return false;
    let entry = journal && journal.courseEntry && typeof journal.courseEntry === 'object' && !Array.isArray(journal.courseEntry)
      ? journal.courseEntry
      : null;
    if (!entry && executado && executado.courseEntry && typeof executado.courseEntry === 'object' && !Array.isArray(executado.courseEntry)) {
      entry = executado.courseEntry;
    }
    if (!entry) {
      const nomeCurso = campoDiario(journal, executado, 'courseName')
        || (plano && (plano.courseName || plano.folderName)) || 'Matéria';
      const caminho = pastaDoDiario(journal, executado, plano);
      entry = {id: cursoId, name: nomeCurso, path: caminho};
    }
    const raw = await deps.lerConfigJson();
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return false;
    const lista = Array.isArray(raw.courses) ? raw.courses : [];
    if (lista.some((curso) => curso && typeof curso === 'object' && !Array.isArray(curso) && curso.id === cursoId)) return false;
    await deps.gravarConfigJson({...raw, courses: [...lista, entry]});
    return true;
  }

  /**
   * Garante o estado da matéria no desk (o `ensureDeskState` fiel,
   * `free-promotion.cjs:273-295`): `courseStates[courseId]` se ausente e a
   * matéria/sessão promovidas como ativas; só grava se algo mudou.
   * @param {any} journal @param {any} executado @param {any} plano
   * @returns {Promise<boolean>}
   */
  async function garantirDeskDoDiario(journal, executado, plano) {
    const caminhos = typeof deps.caminhosDiario === 'function' ? deps.caminhosDiario() : null;
    const deskFile = campoDiario(journal, executado, 'deskFile') || (caminhos && caminhos.desk) || '';
    if (!deskFile) return false;
    const courseState = journal && journal.courseState && typeof journal.courseState === 'object' && !Array.isArray(journal.courseState)
      ? journal.courseState
      : (executado && executado.courseState && typeof executado.courseState === 'object' && !Array.isArray(executado.courseState) ? executado.courseState : null);
    if (!courseState) return false;
    const cursoId = campoDiario(journal, executado, 'courseId') || (plano && plano.courseId) || '';
    if (!cursoId) return false;
    const raw = await deps.lerDesk();
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return false;
    const estados = raw.courseStates && typeof raw.courseStates === 'object' && !Array.isArray(raw.courseStates) ? raw.courseStates : {};
    let mudou = false;
    const atualEstado = estados[cursoId];
    if (!atualEstado || typeof atualEstado !== 'object' || Array.isArray(atualEstado)) {
      raw.courseStates = {...estados, [cursoId]: courseState};
      mudou = true;
    }
    const ativoCurso = campoDiario(journal, executado, 'activeCourseId') || cursoId;
    if (ativoCurso && raw.courseId !== ativoCurso) {
      raw.courseId = ativoCurso;
      mudou = true;
    }
    if (ativoCurso && Object.prototype.hasOwnProperty.call(raw, 'activeCourseId') && raw.activeCourseId !== ativoCurso) {
      raw.activeCourseId = ativoCurso;
      mudou = true;
    }
    const ativaSessao = campoDiario(journal, executado, 'activeSession') || campoDiario(journal, executado, 'nativePath');
    if (ativaSessao && raw.session !== ativaSessao) {
      raw.session = ativaSessao;
      mudou = true;
    }
    if (ativaSessao && Object.prototype.hasOwnProperty.call(raw, 'activeSession') && raw.activeSession !== ativaSessao) {
      raw.activeSession = ativaSessao;
      mudou = true;
    }
    if (mudou) await deps.gravarDesk(raw);
    return mudou;
  }

  /**
   * A varredura de boot fiel (`free-promotion.cjs:300-353` + a parte de
   * diários de `free-boot-recovery.cjs:20-43`): cada diário é tratado isolado
   * (inválido/erro loga e segue), as ações não `completed` são logadas em
   * JSON depois da varredura, e então cada workspace sem diário pendente
   * ganha caminho nativo, staging órfão removido ou promoção sem diário
   * concluída/desfeita/conflito. Só falha externa sobe ao chamador.
   * @returns {Promise<number>}
   */
  async function recuperarPromocoes() {
    let recuperados = 0;
    const configInicial = await deps.lerConfigJson();
    const bruto = await deps.listarDiarios();
    const diarios = Array.isArray(bruto) ? bruto : [];
    /** @type {Array<{token: string, sessionId: string, action: string, courseId?: string, error?: string}>} */
    const acoes = [];
    for (const item of diarios) {
      const token = String(item?.token || '');
      if (!item || item.invalido === true || !item.journal || typeof item.journal !== 'object' || Array.isArray(item.journal)) {
        /* free-promotion.cjs:311: diário inválido fica preservado e vai ao log fiel. */
        registrarLogFiel('free', 'info', `diário ${token} inválido; preservado`);
        continue;
      }
      const journal = item.journal;
      const executado = journal.registro && typeof journal.registro === 'object' && !Array.isArray(journal.registro)
        ? journal.registro : {};
      const sessaoId = sessaoDoDiario(journal, executado);
      try {
        const fase = String(journal.fase || 'prepared');
        if (fase === 'prepared' || fase === 'applying') {
          const resultado = await rollbackJournalDiario(token, journal, executado);
          acoes.push({token, sessionId: sessaoId, action: resultado.ok ? 'rolled-back' : 'rollback-failed'});
          if (resultado.ok) recuperados += 1;
          continue;
        }
        const registro = sessaoId ? sessoes.buscar(sessaoId) : null;
        if (!registro) throw new ErroLivre('NOT_FOUND', 'workspace livre não encontrado');
        const planoStore = registro.promotion || null;
        const pastaDiario = pastaDoDiario(journal, executado, planoStore);
        const pastaExiste = pastaDiario ? await existeCaminho(pastaDiario) : false;
        let cometido = false;
        if (planoStore && planoStore.status === 'promoted' && pastaExiste) {
          /* free-promotion.cjs:321-323: plano já promovido com pasta presente
             não chama o store de novo. */
          cometido = true;
        } else if (planoStore && (planoStore.status === 'prepared' || planoStore.status === 'committing')) {
          try {
            await commitPromocaoStore(sessaoId, {
              token: campoDiario(journal, executado, 'token'),
              courseId: campoDiario(journal, executado, 'courseId'),
              courseName: campoDiario(journal, executado, 'courseName'),
            });
            cometido = true;
          } catch (erro) {
            /* free-promotion.cjs:333-335: recusa do store vai ao log fiel e
               deixa o diário seguir para o rollback abaixo. */
            registrarLogFiel('free', 'info', `conclusão do diário ${token} recusada pelo store: ${causaTexto(erro)}`);
          }
        }
        if (!cometido) {
          const resultado = await rollbackJournalDiario(token, journal, executado);
          acoes.push({token, sessionId: sessaoId, action: resultado.ok ? 'rolled-back' : 'rollback-failed'});
          if (resultado.ok) recuperados += 1;
          continue;
        }
        await garantirConfigDoDiario(journal, executado, planoStore);
        await garantirDeskDoDiario(journal, executado, planoStore);
        await deps.concluirDiario(token);
        const courseId = campoDiario(journal, executado, 'courseId') || (planoStore && planoStore.courseId) || '';
        const cursoNome = campoDiario(journal, executado, 'courseName')
          || (planoStore && (planoStore.courseName || planoStore.folderName)) || 'Matéria';
        const courseState = executado.courseState && typeof executado.courseState === 'object' && !Array.isArray(executado.courseState)
          ? executado.courseState
          : (journal.courseState && typeof journal.courseState === 'object' && !Array.isArray(journal.courseState) ? journal.courseState : {});
        const configAtualizada = await deps.lerConfigJson();
        await deps.adotarPromocao({
          cursoId: courseId, cursoNome, courseState,
          sessaoToken: campoDiario(journal, executado, 'nativePath'), configAtualizada,
        });
        acoes.push({token, sessionId: sessaoId, action: 'completed', courseId});
        recuperados += 1;
      } catch (erro) {
        /* free-promotion.cjs:347-350: a falha de um diário vai ao log e à
           lista de ações, e a varredura segue para o próximo diário. */
        const texto = causaTexto(erro);
        registrarLogFiel('free', 'info', `recuperação do diário ${token} falhou: ${texto}`);
        acoes.push({token, sessionId: sessaoId, action: 'failed', error: texto});
      }
    }
    for (const acao of acoes) {
      if (acao.action !== 'completed') registrarLogFiel('free', 'info', JSON.stringify(acao));
    }
    /* free-promotion.cjs:120-127: sessões com diário válido ainda em disco. */
    let restantes = [];
    try {
      const lidos = await deps.listarDiarios();
      restantes = Array.isArray(lidos) ? lidos : [];
    } catch { restantes = []; }
    const pendentes = new Set();
    for (const item of restantes) {
      if (!item || item.invalido === true || !item.journal || typeof item.journal !== 'object' || Array.isArray(item.journal)) continue;
      const executado = item.journal.registro && typeof item.journal.registro === 'object' ? item.journal.registro : {};
      const id = sessaoDoDiario(item.journal, executado);
      if (id) pendentes.add(id);
    }
    /* free-boot-recovery.cjs:25-40: caminho nativo, staging órfão e promoção
       committing sem diário; sessão pendente não é tocada nessa varredura. */
    for (const registroLista of sessoes.listar()) {
      if (!registroLista.nativePath) {
        try {
          const atual = sessoes.buscar(registroLista.id) || registroLista;
          await sessoes.atribuirCaminhoNativo(atual);
          await sessoes.persistir();
        } catch (erro) {
          registrarLogFiel('free', 'info', `caminho nativo da sessão Livre não gravado: ${mensagemDeErro(erro)}`);
        }
      }
      const registro = sessoes.buscar(registroLista.id) || registroLista;
      const plano = registro.promotion;
      if (!plano || plano.status === 'promoted' || pendentes.has(registro.id)) continue;
      if (plano.status === 'prepared') {
        try {
          await desfazerPromocaoStore(registro.id);
          registrarLogFiel('free', 'info', `staging órfão removido: ${registro.id}`);
        } catch (erro) {
          registrarLogFiel('free', 'info', `staging órfão preservado: ${mensagemDeErro(erro)}`);
        }
        continue;
      }
      if (plano.status === 'committing') {
        try {
          const resultado = await recuperarPromocaoSemDiario(plano);
          if (resultado.state === 'cancelled') {
            const atual = sessoes.buscar(registro.id) || registro;
            sessoes.gravarRegistro(atual, {promotion: null}, atual.rev);
            await sessoes.persistir();
          } else if (resultado.state === 'committed') {
            const atual = sessoes.buscar(registro.id) || registro;
            const receipt = {
              ...(atual.promotion || plano),
              status: 'promoted', stagingPath: '', at: deps.agoraIso(),
            };
            sessoes.gravarRegistro(atual, {promotion: receipt}, atual.rev);
            await sessoes.persistir();
          }
          const promocaoResultado = resultado.promotion || null;
          const cursosConfig = configInicial && Array.isArray(configInicial.courses) ? configInicial.courses : [];
          const conhecido = !!(promocaoResultado && promocaoResultado.courseId
            && cursosConfig.some((curso) => curso && typeof curso === 'object' && curso.id === promocaoResultado.courseId));
          if (resultado.state === 'conflict') {
            registrarLogFiel('free', 'info', `promoção em conflito preservada: ${registro.id}`);
          } else if (resultado.state !== 'committed' || !conhecido) {
            await desfazerPromocaoStore(registro.id);
            registrarLogFiel('free', 'info', `promoção sem diário desfeita: ${registro.id}`);
          }
        } catch (erro) {
          try { await desfazerPromocaoStore(registro.id); } catch { /* 1.5.3: o erro original é logado abaixo */ }
          registrarLogFiel('free', 'info', `recuperação ${registro.id}: ${mensagemDeErro(erro)}`);
        }
      }
    }
    return recuperados;
  }

  return {importarPdf, importarPdfSoltado, salvarMaterial, salvarMaterialCurso, promover, adicionarMaterialCurso, recuperarPromocoes, gerarRelatorioPdf};
}

export {criarMateriaisLivres};
