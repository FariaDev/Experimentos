// @ts-check
/* Arranque da janela do protótipo Tauri: instala o calço do Electron,
   lê a configuração (PDF/tema/medição), emite `primeira_pintura` depois
   do primeiro conteúdo em dois rAF, abre o PDF e sobe o streaming do chat.
   Contrato de REGRAS.md: eventos em JSON no stdout quando
   SUMMA_NATIVO_MEDIR=1 (o Rust imprime; aqui só se pede com o instante). */

import {invoke} from '@tauri-apps/api/core';
import {instalarCalcoElectron} from './calco-electron.js';
import {criarLeitor} from './leitor.js';
import {iniciarStreamingChat} from './chat-fatia.js';

/** @param {string} seletor @returns {HTMLElement} */
function elemento(seletor) {
  const el = document.querySelector(seletor);
  if (!el) throw new Error(`main: elemento ${seletor} não existe no index.html; esperado seletor presente.`);
  return el;
}

async function main() {
  instalarCalcoElectron((comando, args) => invoke(comando, args));
  const config = await invoke('config_inicial');
  if (config.debug) window.__SUMMA_DEBUG__ = true;
  const parametros = new URLSearchParams(location.search);
  const tema = parametros.get('tema') ?? config.tema ?? 'claro';
  const temaFinal = tema === 'escuro' ? 'escuro' : 'claro';
  document.documentElement.dataset.tema = temaFinal;
  elemento('#barra-tema').textContent = `tema ${temaFinal}`;

  const medir = !!config.medir;
  /** @type {Promise<void>} */
  let filaEventos = Promise.resolve();
  /**
   * Emite um evento do contrato com o instante de agora (Date.now());
   * o Rust imprime a linha JSON no stdout.
   * @param {string} evento
   */
  function emitirEvento(evento) {
    if (!medir) return;
    const epochMs = Date.now();
    filaEventos = filaEventos.then(() => invoke('emitir_evento', {evento, epochMs})).catch(() => {});
  }

  const estadoEl = elemento('#barra-estado');
  const paginaAtualEl = elemento('#pagina-atual');
  const contadorEl = elemento('#busca-contador');
  const leitor = criarLeitor({
    viewportEl: elemento('#leitor-viewport'),
    documentoEl: elemento('#leitor-documento'),
    callbacks: {
      aoPintarPrimeiraPagina: () => emitirEvento('primeira_pagina_pdf'),
      aoRolarFim: () => emitirEvento('rolagem_fim'),
      aoMudarPagina: ({fisica, impressa, total}) => {
        paginaAtualEl.textContent = `física ${fisica} de ${total} · impressa ${impressa || '—'}`;
      },
      aoContadorFind: (texto) => { contadorEl.textContent = texto; },
    },
  });

  elemento('#impressa-ir').addEventListener('click', async () => {
    const entrada = /** @type {HTMLInputElement} */ (elemento('#impressa-input'));
    const achou = await leitor.irParaImpressa(entrada.value);
    paginaAtualEl.textContent = achou ? paginaAtualEl.textContent : `impressa ${entrada.value.trim()} não achada`;
  });
  elemento('#impressa-input').addEventListener('keydown', (evento) => {
    if (evento.key === 'Enter') elemento('#impressa-ir').dispatchEvent(new MouseEvent('click'));
  });
  const executarBusca = async () => {
    const termo = /** @type {HTMLInputElement} */ (elemento('#busca-input')).value;
    estadoEl.textContent = 'buscando…';
    await leitor.buscar(termo);
    estadoEl.textContent = leitor.totalPaginas() ? 'PDF aberto' : 'sem PDF';
  };
  elemento('#busca-ir').addEventListener('click', () => { void executarBusca(); });
  elemento('#busca-input').addEventListener('keydown', (evento) => {
    if (evento.key === 'Enter') void executarBusca();
  });
  elemento('#busca-proximo').addEventListener('click', () => { void leitor.proximo(false); });
  elemento('#busca-anterior').addEventListener('click', () => { void leitor.proximo(true); });

  const quadroGgb = /** @type {HTMLIFrameElement} */ (elemento('#ggb-quadro'));
  /** @param {'chat' | 'geogebra'} aba */
  function mostrarAba(aba) {
    elemento('#painel-chat').hidden = aba !== 'chat';
    elemento('#painel-geogebra').hidden = aba !== 'geogebra';
    elemento('#aba-chat').setAttribute('aria-selected', String(aba === 'chat'));
    elemento('#aba-geogebra').setAttribute('aria-selected', String(aba === 'geogebra'));
    if (aba === 'geogebra' && !quadroGgb.src) quadroGgb.src = quadroGgb.dataset.src ?? './ggb.html';
  }
  elemento('#aba-chat').addEventListener('click', () => mostrarAba('chat'));
  elemento('#aba-geogebra').addEventListener('click', () => mostrarAba('geogebra'));

  /* `primeira_pintura`: o primeiro conteúdo (barra, palco vazio e bolha do
     chat já no DOM) só conta como apresentado depois de o navegador
     desenhar o quadro com ele — dois rAF atravessam esse desenho.
     WKWebView não expõe gancho público de "primeiro frame" antes disso. */
  requestAnimationFrame(() => requestAnimationFrame(() => emitirEvento('primeira_pintura')));

  const streamChat = iniciarStreamingChat(elemento('#chat-bolha'), elemento('#chat-mensagens'));
  void streamChat.catch((erro) => { estadoEl.textContent = `chat: ${erro?.message ?? erro}`; });

  if (config.pdf) {
    estadoEl.textContent = 'abrindo PDF…';
    try {
      await leitor.abrir(config.pdf);
      estadoEl.textContent = 'PDF aberto';
    } catch (erro) {
      estadoEl.textContent = `PDF não abriu: ${erro?.message ?? erro}`;
      window.desk?.logError?.(`abrir PDF falhou: ${erro?.message ?? erro}`);
    }
  } else {
    estadoEl.textContent = 'sem PDF (--pdf não informado)';
  }

  /* Apoio de captura (documentado no README): ?irParaImpressa=700,
     ?buscar=quaterniao e ?aba=geogebra — ou as env SUMMA_NATIVO_IR_IMPRESSA,
     SUMMA_NATIVO_BUSCAR, SUMMA_NATIVO_CAPTURA_ABA no app empacotado, que não
     recebe query string — montam o estado depois da abertura. */
  const irPara = parametros.get('irParaImpressa') ?? config.irImpressa;
  if (irPara && leitor.totalPaginas()) await leitor.irParaImpressa(irPara);
  const buscar = parametros.get('buscar') ?? config.buscar;
  if (buscar && leitor.totalPaginas()) {
    elemento('#busca-input').value = buscar;
    await leitor.buscar(buscar);
  }
  if ((parametros.get('aba') ?? config.capturaAba) === 'geogebra') mostrarAba('geogebra');

  if (config.rolar && leitor.totalPaginas()) {
    estadoEl.textContent = 'rolando o PDF inteiro…';
    await leitor.rolarAutomaticamente();
    estadoEl.textContent = 'rolagem automática completa';
  }
}

void main().catch((erro) => {
  const estado = document.querySelector('#barra-estado');
  if (estado) estado.textContent = `falha ao abrir: ${erro?.message ?? erro}`;
});
