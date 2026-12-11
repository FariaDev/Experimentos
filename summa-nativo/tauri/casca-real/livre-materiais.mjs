// @ts-check
/* Materiais da aba Livre (B.11 fatia 19): importar PDF com a cópia
   gerenciada e o rollback do `importPdf` fiel (free-workspace-materials.cjs)
   e as duas superfícies sem equivalente no porte — gerar o PDF do material
   e promover/copiar para matéria — com as validações fiéis antes das
   recusas nomeadas das DECISÕES B.11-f19-D2/D3 (RESULTADO da fatia).
   A loja de sessões vem de `livre-metodos.mjs`; I/O injetado em deps. */
import {
  ErroLivre, MAX_BYTES_MATERIAL_LIVRE, MAX_TENTATIVAS_NOME_LIVRE, RE_SHA256_LIVRE,
  nomeCandidatoLivre, stemSeguroLivre, tetoMateriaisLivre, tetoRascunhoLivre,
  tetoTituloLivre,
} from './livre-shim.mjs';

/**
 * Os métodos de material sobre a loja de sessões. Deps de I/O:
 * `escolherPdf`, `lerBytesPdf`, `codificarB64`, `gravarMaterial`,
 * `apagarMaterial`, `sha256Hex`, `novoId`, `agoraIso`, `registrarReal`,
 * `registrarChamada` (os de sessão, como `comMutacao`, vêm da loja).
 * @param {any} sessoes @param {any} deps
 */
function criarMateriaisLivres(sessoes, deps) {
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
    });
  }

  /**
   * As validações fiéis do `saveMaterial` (materials.cjs:147) antes da
   * renderização que o porte não tem (DECISÃO f19-D2).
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
   * DECISÃO f19-D2: gerar o PDF (`materialPdf.savePdf` fiel imprime com
   * `printToPDF` do Electron em janela oculta) não tem equivalente no
   * porte — a webview Tauri não expõe impressão para PDF ao JS. Validações
   * fiéis primeiro; a recusa é nomeada e nenhum material é registrado.
   * @param {any} payload @returns {Promise<never>}
   */
  async function salvarMaterial(payload) {
    return sessoes.comMutacao('save-pdf', async () => {
      const registro = sessoes.registroAtivoOuErro();
      sessoes.assertAberto(registro);
      if (registro.materials.length >= tetoMateriaisLivre()) {
        throw new ErroLivre('TOO_MANY', 'limite de materiais da sessão atingido');
      }
      validarPedidoMaterial(payload);
      deps.registrarChamada('livre.salvarMaterial', 'recusado nesta etapa: gerar PDF exige o printToPDF do Electron (DECISÃO B.11-f19-D2)');
      throw new ErroLivre('DECISAO_F19_D2', 'Gerar o PDF do material ainda não existe no porte Tauri.');
    });
  }

  /**
   * DECISÃO f19-D2 (mesmo bloqueio): o `course-save-material` fiel imprime
   * na pasta de materiais da matéria — sem o renderizador, recusa igual.
   * @param {any} payload @returns {Promise<never>}
   */
  async function salvarMaterialCurso(payload) {
    return sessoes.comMutacao('course-pdf', async () => {
      validarPedidoMaterial(payload);
      deps.registrarChamada('livre.salvarMaterialCurso', 'recusado nesta etapa: gerar PDF exige o printToPDF do Electron (DECISÃO B.11-f19-D2)');
      throw new ErroLivre('DECISAO_F19_D2', 'Gerar o PDF do material ainda não existe no porte Tauri.');
    });
  }

  /**
   * DECISÃO f19-D3: promover a livre a matéria nova exige a transação
   * fiel (staging verificado, journal, rename, config, descriptor) sobre
   * um porte de matéria única sintética. Validações do host primeiro
   * (nome, ativa, já promovida); o seletor de pasta nem abre.
   * @param {any} nomeBruto @returns {Promise<never>}
   */
  async function promover(nomeBruto) {
    const nome = typeof nomeBruto === 'string' ? nomeBruto.trim() : '';
    if (!nome) throw new ErroLivre('BAD_NAME', 'Dê um nome à nova matéria.');
    return sessoes.comMutacao('promote', async () => {
      const registro = sessoes.registroAtivoOuErro();
      if (registro.promotion && registro.promotion.status === 'promoted') {
        throw new ErroLivre('ALREADY_PROMOTED', 'Esta sessão já foi promovida para uma matéria.');
      }
      deps.registrarChamada('livre.promover', 'recusado nesta etapa: a transação de promoção não tem equivalente no porte de matéria única (DECISÃO B.11-f19-D3)');
      throw new ErroLivre('DECISAO_F19_D3', 'Transformar a sessão livre em matéria ainda não existe no porte Tauri.');
    });
  }

  /**
   * DECISÃO f19-D3 (mesma superfície): copiar material para uma matéria
   * (`free-add-material` fiel) depende do host de materiais de curso.
   * @param {any} _payload @returns {Promise<never>}
   */
  async function adicionarMaterialCurso(_payload) {
    return sessoes.comMutacao('add-material', async () => {
      sessoes.registroAtivoOuErro();
      deps.registrarChamada('livre.adicionarMaterialCurso', 'recusado nesta etapa: sem o host de materiais de curso no porte (DECISÃO B.11-f19-D3)');
      throw new ErroLivre('DECISAO_F19_D3', 'Copiar o material para uma matéria ainda não existe no porte Tauri.');
    });
  }

  return {importarPdf, salvarMaterial, salvarMaterialCurso, promover, adicionarMaterialCurso};
}

export {criarMateriaisLivres};
