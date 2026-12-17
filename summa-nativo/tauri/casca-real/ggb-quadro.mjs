// @ts-check
/* GeoGebra da casca (Etapa B.4): o iframe do applet sobre o DOM e os
   métodos `desk.ggb*` que o `ggb.mjs` copiado espera — o lugar da
   WebContentsView do Electron (geogebra-host.cjs) no porte. A página é a
   mesma `ggb.html` (web em `./ggb.html`, offline em `mesa-ggb://app/`); o
   pai fala com ela pela ponte de `ggb-shim.mjs`. O retângulo vem do
   renderer (`sendGgbRect`): o iframe é `position:fixed` nele e segue o
   `covered` que o renderer manda (carregando, diálogo aberto, aba fora).
   Sem DOM (teste em Node), os métodos respondem os formatos vazios do host
   sem tocar a tela. */
import {
  GGB_TETO_SNAPSHOT, criarPonteQuadro, criarQuadroGuardado, notaDoQuadro,
  snapshotValido, textoRedeRecusadaGgb,
} from './ggb-shim.mjs';

/** Chave da matéria única da casca (o curso semeado da B.1). */
export const CHAVE_GGB = 'curso-b1';
/** Prazo de carga do applet (`OPEN_DEADLINE_MS` do host Electron). */
export const GGB_PRAZO_CARGA_MS = 25000;

/**
 * @typedef {{offline: boolean, comando: string | null}} ConfigGgb
 * @typedef {{visible?: boolean, covered?: boolean, rect?: RectDoRenderer | number[] | null}} PedidoDeQuadro
 * @typedef {{x: number, y: number, width: number, height: number}} RectDoRenderer
 * @typedef {{saved: boolean, reason?: string, size?: number}} ResultadoSnapshot
 */

/**
 * O retângulo do `sendGgbRect` (`ggb.mjs` copiado) é um objeto
 * `{x, y, width, height}`; a lista `[x, y, largura, altura]` também é
 * aceita (testes e chamadas antigas). Forma errada vira ausente.
 * @param {unknown} rect
 * @returns {number[] | null}
 */
function retanguloNormalizado(rect) {
  if (Array.isArray(rect)) {
    const numeros = rect.map(Number);
    return numeros.every(Number.isFinite) && numeros.length >= 4 ? numeros.slice(0, 4) : null;
  }
  if (rect && typeof rect === 'object') {
    const {x, y, width, height} = /** @type {RectDoRenderer} */ (rect);
    const numeros = [Number(x), Number(y), Number(width), Number(height)];
    return numeros.every(Number.isFinite) ? numeros : null;
  }
  return null;
}

/**
 * Cria o quadro e os métodos `desk.ggb*`. Dependências por parâmetro, como
 * no tutor da B.3: o log nomeado, o disparo aos ouvintes registrados, a
 * configuração do Rust, o snapshot persistido no estado e a loja das
 * guardadas (comandos `casca_ggb_*`).
 * @param {{registrarReal: (metodo: string, detalhe?: unknown) => void,
 *   disparar: (canal: string, dado: unknown) => void,
 *   configGgb: () => ConfigGgb,
 *   snapshotPersistido: () => string,
 *   alvoSnapshot: () => {chave: string, salvar: (b64: string) => Promise<boolean> | boolean},
 *   lerGuardadas: (chave: string) => Promise<any[]>,
 *   gravarGuardadas: (chave: string, itens: any[]) => Promise<void>,
 *   capturarVista?: ((rect: RectDoRenderer) => Promise<string>) | null,
 *   aoLinkDoAplet?: (url: string) => void}} deps
 *   `aoLinkDoAplet` é o clique de link externo do applet (R7/#81): a página
 *   pede pela ponte e o boot confirma no diálogo da Mesa antes de abrir.
 */
export function criarMetodosGgbQuadro(deps) {
  const {registrarReal, disparar, configGgb, capturarVista = null, aoLinkDoAplet = () => {}} = deps;
  /** @type {HTMLIFrameElement | null} */
  let quadroEl = null;
  /** @type {ReturnType<typeof criarPonteQuadro> | null} */
  let ponte = null;
  /* Época do restauro (`restoreEpoch`/`restoreInFlightEpoch`/`restoring`,
     `geogebra-host.cjs:70,84,92-109`): sobe no documento novo (`:134`) e em
     `resetRestored` (`:493`); o carimbo vive na página (`window.__ggbEpoch`) e
     a captura o lê (`:206`) para descartar leitura de outra época (`:218`). O
     restauro entra numa fila (`restaurando`): a época trocada no meio
     re-carimba a página e restauro de época morta não marca a nova. */
  let epoca = 0;
  let restaurandoEmVooNaEpoca = -1;
  let restaurando = Promise.resolve(false);
  let restaurado = false;
  let pronto = false;
  let ativo = false;
  let snapshotsSuspensos = false;
  let comandoDeProvaFeito = false;
  /** @type {{chave: string, seq: number, dados: string} | null} desenho vivo que a persistência recusou ou o teto cortou */
  let snapshotVivo = null;
  /** @type {Map<string, {started: number, settled: number, pending: number}>} capturas por chave (o `captures` fiel, `geogebra-host.cjs:62-63`) */
  const capturas = new Map();
  /** @type {number[] | null} */
  let ultimoRetangulo = null;
  /** @type {ReturnType<typeof setTimeout> | null} */
  let prazoCarga = null;
  /** @type {ReturnType<typeof setInterval> | null} */
  let sondaPronto = null;
  /** @type {Array<() => void>} */
  let esperasDePronto = [];
  /* Recusas de rede logadas neste documento do applet (GGB-05): o host fiel
     loga só as 5 primeiras (`if (blocked++ < 5)` no geogebra-host.cjs) e o
     contador recomeça com a view nova; aqui, a cada documento carregado. */
  let redeRecusadasNoDocumento = 0;

  /** @returns {string} a URL do documento do applet no modo corrente */
  function urlDoQuadro() {
    return configGgb().offline ? 'mesa-ggb://app/ggb.html' : './ggb.html';
  }

  /** @returns {Promise<Record<string, any>>} resumo do applet para o quadro guardado */
  async function resumoDoAplet() {
    if (!ponte) throw new Error(notaDoQuadro('ggb.err.openFirst'));
    const resumo = await ponte.chamar('resumo', {}, 10000);
    return {objects: JSON.stringify(resumo?.objects || []), count: Number(resumo?.count || 0)};
  }

  /** O applet do quadro guardado sobre a ponte (a loja entra abaixo). */
  const appletDoQuadro = {
    resumo: resumoDoAplet,
    /** @returns {Promise<string>} */
    async capturar() {
      if (!ponte) return '';
      const resposta = await ponte.chamar('base64', {}, 15000);
      return typeof resposta?.data === 'string' ? resposta.data : '';
    },
    /** @param {string} b64 */
    async carregar(b64) {
      if (!ponte) throw new Error(notaDoQuadro('ggb.err.openFirst'));
      await ponte.chamar('restaurar', {b64}, 15000);
    },
    async limpar() {
      if (!ponte) throw new Error(notaDoQuadro('ggb.err.openFirst'));
      await ponte.chamar('limpar', {}, 10000);
    },
  };

  /** A loja das guardadas sobre os comandos Rust; gravar recusa vira log (a do host não lança). */
  const lojaDoQuadro = {
    /** @param {string} chave @returns {Promise<any[]>} */
    async ler(chave) {
      const itens = await deps.lerGuardadas(chave).catch(() => []);
      return Array.isArray(itens) ? itens : [];
    },
    /** @param {string} chave @param {any[]} itens */
    async gravar(chave, itens) {
      try {
        await deps.gravarGuardadas(chave, itens);
      } catch (erro) {
        registrarReal('ggbGuardadas', `gravar recusado: ${erro instanceof Error ? erro.message : String(erro)}`);
      }
    },
  };

  const quadroGuardado = criarQuadroGuardado({
    applet: appletDoQuadro,
    loja: lojaDoQuadro,
    chave: () => CHAVE_GGB,
    aoMudar: (estado) => disparar('onGgbBoard', estado),
  });

  /** @param {number} seq @returns {ResultadoSnapshot} captura velha descartada (`staleCapture` fiel) */
  function capturaVelha(seq) {
    registrarReal('ggbSnapshot', `captura ${seq} descartada: stale`);
    return {saved: false, reason: 'stale'};
  }

  /** A captura do host fiel (`geogebra-host.cjs:196-245`): alvo e época da emissão, `seq` no mapa por chave; só assenta a mais nova que leu a época da emissão.
   * @returns {Promise<ResultadoSnapshot>} */
  async function capturarSnapshot() {
    if (snapshotsSuspensos || !quadroEl || !pronto || !ponte) return {saved: false, reason: 'unavailable'};
    const alvo = deps.alvoSnapshot();
    const epocaNaEmissao = epoca;
    const captura = capturas.get(alvo.chave) || {started: 0, settled: 0, pending: 0};
    capturas.set(alvo.chave, captura);
    const seq = ++captura.started;
    captura.pending += 1;
    try {
      /** @type {any} */
      let resposta = null;
      try { resposta = await ponte.chamar('base64', {epoca: epocaNaEmissao}, 15000); }
      catch { return {saved: false, reason: 'unavailable'}; }
      if (capturas.get(alvo.chave) !== captura || seq <= captura.settled) return capturaVelha(seq);
      if (resposta && resposta.epoch !== epocaNaEmissao) return capturaVelha(seq);
      const dados = typeof resposta?.data === 'string' && resposta.data ? resposta.data : null;
      if (!dados) return {saved: false, reason: 'unavailable'};
      if (dados.length > GGB_TETO_SNAPSHOT) {
        captura.settled = seq;
        snapshotVivo = {chave: alvo.chave, seq, dados};
        registrarReal('ggbSnapshot', `grande demais (${dados.length} > ${GGB_TETO_SNAPSHOT} caracteres): fica só em memória`);
        return {saved: false, reason: 'tooBig', size: dados.length};
      }
      let gravou = false;
      try { gravou = await alvo.salvar(dados); } catch { gravou = false; }
      if (!gravou) {
        captura.settled = seq;
        snapshotVivo = {chave: alvo.chave, seq, dados};
        registrarReal('ggbSnapshot', `persistência recusada (${dados.length} caracteres): fica só em memória`);
        return {saved: false, reason: 'saveRefused', size: dados.length};
      }
      captura.settled = seq;
      if (snapshotVivo && snapshotVivo.chave === alvo.chave && snapshotVivo.seq < seq) snapshotVivo = null;
      registrarReal('ggbSnapshot', `salvo (${dados.length} caracteres)`);
      return {saved: true, size: dados.length};
    } finally { if (--captura.pending === 0 && capturas.get(alvo.chave) === captura) capturas.delete(alvo.chave); }
  }

  /** O desenho a restaurar: o vivo guardado em memória para a mesma chave vale mais que o persistido (`snapshotToRestore` fiel, `geogebra-host.cjs:78-81`). */
  function snapshotParaRestaurar() {
    const vivo = snapshotVivo && snapshotVivo.chave === deps.alvoSnapshot().chave && snapshotValido(snapshotVivo.dados)
      ? snapshotVivo.dados : '';
    return vivo || deps.snapshotPersistido();
  }

  /** O `restoreGgbConstruction` fiel (`geogebra-host.cjs:82-111`): um restauro por época, em fila; o snapshot é lido de novo na aplicação e a época re-carimbada se mudou. */
  function restaurarConstrucao() {
    if (!quadroEl || !ponte || !pronto) return restaurando;
    if (restaurado || restaurandoEmVooNaEpoca === epoca) return restaurando;
    const alvo = snapshotParaRestaurar();
    if (!alvo || !snapshotValido(alvo)) { restaurado = true; return restaurando; }
    const epocaDoRestauro = epoca;
    restaurandoEmVooNaEpoca = epocaDoRestauro;
    restaurando = restaurando.catch(() => false).then(async () => {
      if (epocaDoRestauro !== epoca || !ponte) return false;
      /* O snapshot é lido na hora de aplicar: a matéria pode ter mudado na fila (`geogebra-host.cjs:96-98`). */
      const b64 = snapshotParaRestaurar();
      if (!b64) return true;
      if (!snapshotValido(b64)) return false;
      try {
        await ponte.chamar('restaurar', {b64, epoca: epocaDoRestauro}, 15000);
        registrarReal('ggbRestoreSnapshot', `desenho restaurado (${b64.length} caracteres)`);
        return true;
      } catch (erro) {
        registrarReal('ggbRestoreSnapshot', `falha ao restaurar: ${erro instanceof Error ? erro.message : String(erro)}`);
        return false;
      }
    }).then((ok) => {
      if (epocaDoRestauro !== epoca) {
        /* O restauro velho não pode deixar a página com a época morta (`geogebra-host.cjs:101-105`). */
        if (ponte) void ponte.chamar('epoca', {epoca}, 15000).catch(() => {});
        return false;
      }
      restaurandoEmVooNaEpoca = -1;
      if (ok) restaurado = true;
      return ok;
    });
    return restaurando;
  }

  /** O comando de prova da casca (config `ggbComando`), depois do restauro do documento. */
  async function executarComandoDeProva() {
    const comando = configGgb().comando;
    if (!comando || comandoDeProvaFeito || !ponte) return;
    comandoDeProvaFeito = true;
    try {
      let algumOk = false;
      for (const passo of comando.split(';').map((p) => p.trim()).filter(Boolean)) {
        const resposta = await ponte.chamar('comando', {comando: passo}, 10000).catch((erro) => ({ok: false, erro: erro.message}));
        algumOk = algumOk || resposta?.ok === true;
        registrarReal('ggbComandoProva', `comando ${JSON.stringify(passo)} -> ok=${resposta?.ok === true}`);
      }
      const resumo = await resumoDoAplet().catch(() => null);
      registrarReal('ggbComandoProva', `objetos=${resumo?.count ?? '?'} após os comandos`);
      if (algumOk) await capturarSnapshot();
    } catch (erro) {
      registrarReal('ggbRestoreSnapshot', `falha ao restaurar: ${erro instanceof Error ? erro.message : String(erro)}`);
    }
  }

  /** O `withoutSnapshots` fiel (`geogebra-host.cjs:253-259`): o restauro de backup roda com snapshots suspensos e capturas antigas não gravam depois. */
  async function withoutSnapshots(restaurar) {
    snapshotsSuspensos = true;
    capturas.clear();
    snapshotVivo = null;
    try { return await restaurar(); }
    finally { snapshotsSuspensos = false; }
  }

  /** O aviso de pronto (página ou sonda): uma vez por documento. */
  function aoPronto() {
    if (pronto) return;
    pronto = true;
    if (prazoCarga) { clearTimeout(prazoCarga); prazoCarga = null; }
    if (sondaPronto) { clearInterval(sondaPronto); sondaPronto = null; }
    registrarReal('ggbPronto', `applet pronto (época ${epoca}, modo ${configGgb().offline ? 'offline mesa-ggb://' : 'web'})`);
    disparar('onGgbReady', {ok: true});
    const restauro = restaurarConstrucao();
    for (const resolver of esperasDePronto) resolver();
    esperasDePronto = [];
    void restauro.then(() => executarComandoDeProva());
  }

  /** O documento (re)carregou: época nova, comandos pendentes caem, o prazo de carga recomeça. */
  function aoCarregarDocumento() {
    epoca += 1;
    redeRecusadasNoDocumento = 0;
    pronto = false;
    restaurado = false;
    comandoDeProvaFeito = false;
    ponte?.rejeitarTodas(new Error('o documento do applet recarregou'));
    if (ativo) disparar('onGgbLoading', undefined);
    if (prazoCarga) clearTimeout(prazoCarga);
    prazoCarga = setTimeout(() => {
      if (!pronto) {
        registrarReal('ggbPronto', `sem pronto em ${GGB_PRAZO_CARGA_MS} ms (época ${epoca})`);
        disparar('onGgbReady', {ok: false});
      }
    }, GGB_PRAZO_CARGA_MS);
    if (sondaPronto) clearInterval(sondaPronto);
    sondaPronto = setInterval(() => {
      if (!ponte || pronto) return;
      void ponte.chamar('estado', {}, 1500).then((resposta) => {
        if (resposta?.pronto === true) aoPronto();
      }).catch(() => {});
    }, 700);
  }

  /** @returns {HTMLIFrameElement | null} o iframe criado (ou null sem DOM) */
  function garantirQuadro() {
    if (quadroEl) return quadroEl;
    if (typeof document === 'undefined') return null;
    quadroEl = document.createElement('iframe');
    quadroEl.id = 'casca-ggb-quadro';
    quadroEl.title = 'GeoGebra';
    quadroEl.style.cssText = 'position:fixed;z-index:4;border:0;background:#fff;visibility:hidden';
    ponte = criarPonteQuadro({
      // Origem-alvo explícita: a do src do próprio iframe; '*' só se o src
      // ainda não dá uma origem legível (antes da primeira navegação).
      enviar: (mensagem) => {
        const destino = quadroEl?.contentWindow;
        if (!destino) return;
        let origemAlvo = '*';
        try { origemAlvo = new URL(quadroEl?.src || '', window.location.href).origin; } catch { origemAlvo = '*'; }
        destino.postMessage(mensagem, origemAlvo);
      },
      aoPronto,
      aoQuaseSaindo: (b64) => {
        if (snapshotValido(b64)) snapshotVivo = {chave: deps.alvoSnapshot().chave, seq: 0, dados: b64};
      },
      aoLinkDoAplet,
      /* GGB-05: a recusa já aconteceu na página; o log é o texto fiel do
         host (`appendLog('ggb', …)`), com o teto de 5 por documento. */
      aoRedeRecusada: (url, offline) => {
        if (redeRecusadasNoDocumento++ >= 5) return;
        registrarReal('ggbRedeRecusada', textoRedeRecusadaGgb(url, offline));
      },
    });
    if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
      window.addEventListener('message', (evento) => {
        if (quadroEl && evento.source !== quadroEl.contentWindow) return;
        ponte?.receber(evento.data);
      });
    }
    quadroEl.addEventListener('load', aoCarregarDocumento);
    (document.body || document.documentElement).appendChild(quadroEl);
    registrarReal('ggbQuadro', `iframe criado: ${urlDoQuadro()}`);
    quadroEl.src = urlDoQuadro();
    return quadroEl;
  }

  /** @returns {Promise<void>} espera o pronto até o prazo (o `ensureReady` do host) */
  async function esperarPronto() {
    if (pronto) return;
    garantirQuadro();
    if (pronto) return;
    await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error(notaDoQuadro(configGgb().offline ? 'ggb.err.appletTimeoutOffline' : 'ggb.err.appletTimeout'))), GGB_PRAZO_CARGA_MS);
      esperasDePronto.push(() => { clearTimeout(timer); resolve(undefined); });
    });
    await restaurarConstrucao();
  }

  /**
   * Aplica o retângulo do renderer ao iframe (pixels da janela, como os
   * limites da WebContentsView no host).
   * @param {number[]} rect [x, y, largura, altura]
   */
  function aplicarRetangulo(rect) {
    if (!quadroEl) return;
    const [x, y, largura, altura] = rect;
    quadroEl.style.left = `${Math.round(x)}px`;
    quadroEl.style.top = `${Math.round(y)}px`;
    quadroEl.style.width = `${Math.round(largura)}px`;
    quadroEl.style.height = `${Math.round(altura)}px`;
  }

  return {
    /**
     * Mostra/esconde o quadro no retângulo do renderer (`ggbShow` do host):
     * mudança de tamanho com o applet pronto captura o desenho antes — a
     * página recarrega o applet ao redimensionar e perderia a construção.
     * @param {PedidoDeQuadro} [pedido]
     */
    ggbShow: async (pedido = {}) => {
      const visivel = pedido?.visible !== false;
      const coberto = pedido?.covered === true;
      const rect = retanguloNormalizado(pedido?.rect);
      registrarReal('ggbShow', `visible=${visivel} covered=${coberto} rect=${rect ? rect.join(',') : '-'}`);
      ativo = visivel;
      if (!visivel) {
        if (quadroEl) quadroEl.style.visibility = 'hidden';
        ultimoRetangulo = null;
        return;
      }
      const elemento = garantirQuadro();
      if (!elemento) return;
      if (pronto) await restaurarConstrucao();
      const mudouTamanho = !!rect && !!ultimoRetangulo
        && (rect[2] !== ultimoRetangulo[2] || rect[3] !== ultimoRetangulo[3]);
      if (mudouTamanho && pronto) await capturarSnapshot().catch(() => ({saved: false, reason: 'unavailable'}));
      if (rect) aplicarRetangulo(rect);
      ultimoRetangulo = rect ? [...rect] : ultimoRetangulo;
      elemento.style.visibility = coberto ? 'hidden' : 'visible';
    },

    /** O snapshot ao sair da aba (`ggbSnapshot` do host). @returns {Promise<ResultadoSnapshot>} */
    ggbSnapshot: async () => capturarSnapshot(),

    /** O portão do restauro de backup (`withoutSnapshots` fiel, `geogebra-host.cjs:253-259`). */
    withoutSnapshots,

    /** Estado do quadro guardado (o botão "Voltar" do renderer). */
    ggbBoard: async () => {
      const estado = await quadroGuardado.estado();
      registrarReal('ggbBoard', `guardadas=${estado.kept} voltar=${estado.canGoBack}`);
      return estado;
    },

    /**
     * "Voltar à construção anterior" (`ggbRestore` do host): garante o
     * quadro aberto, volta, e captura o resultado como snapshot.
     */
    /**
     * O produtor do `onGgbOpen` (B.8): o tutor pediu o GeoGebra pela ponte
     * MCP (`geogebra` run) — avisa a janela para abrir a aba, espera o
     * applet pronto, guarda o quadro e roda o comando por partes (`;`),
     * como o `ensureReady` + `run` de `geogebra-host.cjs` da 1.5.3.
     * @param {{command?: string, continuar?: boolean}} pedido
     * @returns {Promise<{state: string, error?: string}>}
     */
    ggbTutorRun: async (pedido = {}) => {
      disparar('onGgbOpen', undefined);
      registrarReal('ggbTutorRun', 'tutor abriu o GeoGebra (onGgbOpen disparado)');
      await esperarPronto();
      if (!ponte) throw new Error(notaDoQuadro('ggb.err.openFirst'));
      const comando = typeof pedido.command === 'string' ? pedido.command : '';
      await quadroGuardado.antesDeUsar({kind: pedido.continuar === true ? 'continue' : 'run'});
      /** @type {string[]} */
      const erros = [];
      for (const passo of comando.split(';').map((p) => p.trim()).filter(Boolean)) {
        const resposta = await ponte.chamar('comando', {comando: passo}, 10000).catch((erro) => ({ok: false, erro: erro instanceof Error ? erro.message : String(erro)}));
        if (resposta?.ok !== true) erros.push(`${passo}: ${resposta?.erro || 'recusado'}`);
      }
      await quadroGuardado.depoisDeExecutar();
      const resumo = await resumoDoAplet().catch(() => null);
      registrarReal('ggbTutorRun', `comando executado; objetos=${resumo?.count ?? '?'} erros=${erros.length}`);
      return {state: resumo?.objects || '', ...(erros.length ? {error: erros.join(' | ')} : {})};
    },

    /**
     * O estado do applet para o tutor (`geogebra` state): abre a aba como o
     * `ensureReady` do host e resume os objetos.
     * @returns {Promise<{state: string}>}
     */
    ggbTutorState: async () => {
      disparar('onGgbOpen', undefined);
      await esperarPronto();
      const resumo = await resumoDoAplet().catch(() => null);
      return {state: resumo?.objects || ''};
    },

    ggbRestore: async () => {
      registrarReal('ggbRestore', 'início');
      await esperarPronto();
      const resultado = await quadroGuardado.voltar();
      registrarReal('ggbRestore', `restaurado=${resultado.restored} guardadas=${resultado.kept}`);
      await capturarSnapshot().catch(() => ({saved: false, reason: 'unavailable'}));
      return resultado;
    },

    /** Recarrega o documento do applet (o "Recarregar" do estado de falha). */
    ggbRetry: async () => {
      const elemento = garantirQuadro();
      if (!elemento) return {ok: false};
      registrarReal('ggbRetry', `recarregando ${urlDoQuadro()}`);
      elemento.src = urlDoQuadro();
      return {ok: true};
    },

    /**
     * Congelar para o arrasto do divisor: no embed DOM o iframe segue o
     * retângulo a cada quadro e a página só recarrega 200 ms após o último
     * resize, então não há o que congelar — a captura volta vazia, como o
     * renderer espera (sem imagem de congelamento).
     */
    ggbFreeze: async () => {
      registrarReal('ggbFreeze', 'sem captura no embed DOM (o retângulo segue o arrasto)');
      return {dataUrl: ''};
    },

    /**
     * Captura do quadro para o tutor (`ggbShot`): a vista inteira do
     * applet, como o `capturePage` do host fiel — snapshot da própria
     * webview no retângulo do iframe (painel Álgebra incluído, mesmo
     * enquadramento e eixo x da 1.5.3), sem permissão de Gravação de
     * Tela e em toda plataforma (GGB-03). Só se a captura da vista
     * falhar por inteiro é que cai no maior canvas do applet, o
     * caminho anterior.
     */
    ggbShot: async () => {
      if (!quadroEl || !ponte) throw new Error(notaDoQuadro('ggb.err.openFirst'));
      if (!pronto) throw new Error(notaDoQuadro('ggb.err.loading'));
      if (capturarVista) {
        const ret = quadroEl.getBoundingClientRect();
        if (ret.width > 0 && ret.height > 0) {
          try {
            const dataUrl = await capturarVista({x: ret.x, y: ret.y, width: ret.width, height: ret.height, viewportHeight: window.innerHeight, viewportWidth: window.innerWidth});
            if (typeof dataUrl === 'string' && dataUrl) {
              registrarReal('ggbShot-vista',
                `vista inteira de ${Math.round(dataUrl.length / 1024)} KB rect=${Math.round(ret.width)}x${Math.round(ret.height)}`);
              return {dataUrl};
            }
            registrarReal('ggbShot-vista-falhou', 'resposta vazia da captura da vista; usando o canvas');
          } catch (erro) {
            registrarReal('ggbShot-vista-falhou',
              `${String(erro).slice(0, 160)}; usando o canvas`);
          }
        }
      }
      const resposta = await ponte.chamar('captura', {}, 10000);
      const dataUrl = resposta?.dataUrl;
      if (typeof dataUrl !== 'string' || !dataUrl) throw new Error(notaDoQuadro('ggb.err.shotEmpty'));
      registrarReal('ggbShot', `captura de ${Math.round(dataUrl.length / 1024)} KB`);
      return {dataUrl};
    },

    /** O quadro guardado (a etapa do tutor usa `antesDeUsar`/`depoisDeExecutar`). */
    quadroGuardado,

    /**
     * O `resetRestored` do host fiel (`geogebra-host.cjs:493`): a matéria ou
     * sessão Livre mudou (restauro/promoção), então a próxima abertura do
     * quadro reaplica o snapshot da matéria nova em vez de pular pela época
     * já restaurada; o snapshot vivo de outra matéria e os marcadores do
     * quadro guardado caem junto (`liveSnapshot=null`, `board.reset()`).
     */
    resetRestored() {
      restaurado = false; snapshotVivo = null;
      quadroGuardado.resetar();
      epoca += 1;
      if (ponte) void ponte.chamar('epoca', {epoca}, 15000).catch(() => {});
      registrarReal('ggbResetRestored', `época ${epoca}`);
    },
  };
}
