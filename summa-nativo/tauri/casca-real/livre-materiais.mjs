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

  /**
   * O rollback fiel da promoção: restaura os backups do diário, desfaz a
   * pasta/palco conferidos, limpa o plano do registro e só então conclui
   * o diário; falha em qualquer passo fica para a recuperação no boot.
   * @param {{token: string, plano: any, sessaoId: string, registrarFalhaRollback?: (erro: unknown) => void}} alvo
   * @returns {Promise<void>}
   */
  async function desfazerPromocao(alvo) {
    const registrarFalhaRollback = typeof alvo.registrarFalhaRollback === 'function'
      ? alvo.registrarFalhaRollback
      : criarRegistradorFalhaRollback();
    try { await deps.restaurarDiario(alvo.token); }
    catch (erro) {
      /* free-promotion-host.cjs:150: o rollback do diário que falha vai ao log fiel. */
      registrarFalhaRollback(erro);
    }
    try { await deps.desfazerPromocaoDisco(alvo.plano); }
    catch (erro) {
      /* free-promotion-host.cjs:151: o rollback do store que falha vai ao log fiel. */
      registrarFalhaRollback(erro);
    }
    let limpou = false;
    try {
      const atual = sessoes.buscar(alvo.sessaoId);
      if (atual) {
        sessoes.gravarRegistro(atual, {promotion: null}, atual.rev);
        await sessoes.persistir();
      }
      limpou = true;
    } catch { /* journal fica para a recuperação */ }
    if (limpou) {
      try { await deps.concluirDiario(alvo.token); } catch { /* idem */ }
    }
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
        activeCourseId: desk0.activeCourseId || desk0.courseId || ID_LIVRE,
        activeSession: desk0.activeSession || '',
      };
      const arquivos = [
        {rotulo: 'config', caminho: caminhos.config},
        {rotulo: 'desk', caminho: caminhos.desk},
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
        sessoes.gravarRegistro(marcando, {promotion: {...plano, status: 'committing'}}, marcando.rev);
        await sessoes.persistir();
        await deps.commitPromocao(plano);
        const recibo = {courseId: cursoId, courseName: nome, createdAt: deps.agoraIso()};
        const concluindo = sessoes.buscar(registro.id) || marcando;
        sessoes.gravarRegistro(concluindo, {
          promotion: {...plano, status: 'promoted', courseId: cursoId, courseName: nome, receipt: recibo},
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
   * A recuperação pós-crash dos diários abertos (o `recover` fiel):
   * `prepared`/`applying` restauram os arquivos e desfazem a pasta;
   * `committing`/`committed` concluem config, desk e pasta e adotam.
   * @returns {Promise<number>}
   */
  async function recuperarPromocoes() {
    const bruto = await deps.listarDiarios();
    const diarios = Array.isArray(bruto) ? bruto : [];
    let recuperados = 0;
    for (const item of diarios) {
      const token = String(item.token || '');
      /** Erro cuja recusa de conclusão já foi gravada em `free-promotion.cjs:334`. */
      /** @type {unknown} */
      let erroConclusaoRegistrada = null;
      try {
        const journal = item.journal || {};
        const fase = String(journal.fase || 'prepared');
        const executado = journal.registro || {};
        const sessaoId = typeof executado.sessaoId === 'string' ? executado.sessaoId : '';
        const registro = sessaoId ? sessoes.buscar(sessaoId) : null;
        const plano = executado.plano || (registro && registro.promotion) || null;
        const sessaoIdDiario = typeof executado.sessaoId === 'string' && executado.sessaoId
          ? executado.sessaoId : (registro && registro.id ? String(registro.id) : '');
        /** O rollback do diário no boot: `free-promotion.cjs:243` e o action do `free-boot-recovery.cjs:23`. */
        const logarDiarioDesfeito = () => {
          registrarLogFiel('free', 'info', `promoção ${token} desfeita (${sessaoIdDiario})`);
          registrarLogFiel('free', 'info', JSON.stringify({token, sessionId: sessaoIdDiario, action: 'rolled-back'}));
        };
        if (fase === 'prepared' || fase === 'applying') {
          await deps.restaurarDiario(token);
          if (plano) await deps.desfazerPromocaoDisco(plano).catch(() => {});
          if (registro) {
            sessoes.gravarRegistro(registro, {promotion: null}, registro.rev);
            await sessoes.persistir();
          }
          await deps.concluirDiario(token);
          logarDiarioDesfeito();
        } else {
          if (!plano || !executado.courseId) {
            await deps.restaurarDiario(token);
            await deps.concluirDiario(token);
            logarDiarioDesfeito();
            recuperados += 1;
            continue;
          }
          const configAtualizada = await aplicarConfigEDeskPromocao({
            cursoId: executado.courseId, nome: executado.courseName || plano.folderName || 'Matéria',
            path: plano.folderPath, courseState: executado.courseState || {},
            sessaoToken: executado.nativePath || '',
          });
          try {
            await deps.commitPromocao(plano);
          } catch (erro) {
            /* free-promotion.cjs:334: a conclusão do diário recusada pelo store vai ao log fiel. */
            registrarLogFiel('free', 'info', `conclusão do diário ${token} recusada pelo store: ${causaTexto(erro)}`);
            erroConclusaoRegistrada = erro;
            throw erro;
          }
          if (registro) {
            sessoes.gravarRegistro(registro, {
              promotion: {
                ...plano, status: 'promoted',
                courseId: executado.courseId, courseName: executado.courseName || plano.folderName,
                receipt: {courseId: executado.courseId, courseName: executado.courseName || plano.folderName, createdAt: deps.agoraIso()},
              },
            }, registro.rev);
            await sessoes.persistir();
          }
          await deps.marcarDiario(token, 'committed').catch(() => {});
          await deps.concluirDiario(token);
          await deps.adotarPromocao({
            cursoId: executado.courseId, cursoNome: executado.courseName || plano.folderName,
            courseState: executado.courseState || {}, sessaoToken: executado.nativePath || '', configAtualizada,
          });
        }
        recuperados += 1;
      } catch (erro) {
        if (erro !== erroConclusaoRegistrada) {
          /* free-promotion.cjs:348: a falha da recuperação do diário vai ao log fiel. */
          registrarLogFiel('free', 'info', `recuperação do diário ${token} falhou: ${causaTexto(erro)}`);
        }
        throw erro;
      }
    }
    return recuperados;
  }

  return {importarPdf, importarPdfSoltado, salvarMaterial, salvarMaterialCurso, promover, adicionarMaterialCurso, recuperarPromocoes, gerarRelatorioPdf};
}

export {criarMateriaisLivres};
