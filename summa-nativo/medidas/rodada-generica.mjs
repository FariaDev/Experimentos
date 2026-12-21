// @ts-check
/* Uma rodada no app do contrato (GPUI/Tauri): ver nucleo (medir-nucleo.mjs). */
import {spawn} from 'node:child_process';
import {mkdirSync} from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  amostrarTabela, checkpointMemoria, criarColetorAmostras, deltaCpuNaJanela,
  dormir, encerrarArvore, esperarAte, novaRodadaBase, parsearLinhasEventos,
  pidsWebKitExistentes, topCpuForaDoAlvo,
} from './medir-nucleo.mjs';
/** @import {EventoContrato, RodadaResultado} from './medir-nucleo.mjs' */

/**
 * Uma rodada completa no app do contrato (GPUI/Tauri): sobe com `--pdf`,
 * espera pintura e primeira página, checkpoint parado (+10 s), rolagem e
 * checkpoint pós-rolagem, encerra a árvore inteira.
 * @param {{indice: number, papel: string, exe: string, pdfPath: string, rolar: boolean, esperaParadoMs: number, intervaloAmostraMs: number, envExtra?: Record<string, string>}} ctx
 * @returns {Promise<RodadaResultado>}
 * @example (await rodarRodadaGenerica({indice: 0, papel: 'aquecimento', exe: '/bin/true', pdfPath: '/tmp/x.pdf', rolar: false, esperaParadoMs: 1, intervaloAmostraMs: 250})).valida // false
 */
export async function rodarRodadaGenerica(ctx) {
  const baselineWebKit = pidsWebKitExistentes(await amostrarTabela().catch(() => []));
  const topCpu = await topCpuForaDoAlvo();
  const tSpawn = Date.now();
  const rodada = novaRodadaBase(ctx.indice, ctx.papel, tSpawn, [...os.loadavg()], topCpu);
  /* HOME/TMPDIR/XDG temporários próprios: rodada nunca toca a casa
     nem os dados reais (a casca_dir em tmp já existia; o HOME herdado
     vazava o armazenamento webview real no macOS). */
  const baseMedida = path.join(os.tmpdir(), 'summa-nativo-medidas-cascarun');
  for (const sub of ['home', 'tmp', 'xdg-data', 'xdg-config']) {
    mkdirSync(path.join(baseMedida, sub), {recursive: true});
  }
  const filho = spawn(ctx.exe, ['--pdf', ctx.pdfPath], {
    /* R16: o default do binário é a casca real; a rodada do contrato
       pede o calço (`=0`), uma pasta tmp e ROLAR=1 — costuras de prova:
       o --exe tem de ser o build com a meta-feature prova-harness
       (`sh summa-nativo/tauri/scripts/construir-prova-harness.sh`), pois
       no release normal elas são inertes. Nunca a pasta de produção. */
    env: {...process.env, HOME: path.join(baseMedida, 'home'), TMPDIR: path.join(baseMedida, 'tmp'), XDG_DATA_HOME: path.join(baseMedida, 'xdg-data'), XDG_CONFIG_HOME: path.join(baseMedida, 'xdg-config'), SUMMA_NATIVO_MEDIR: '1', SUMMA_NATIVO_CASCA: '0', SUMMA_NATIVO_CASCA_DIR: baseMedida, ...(ctx.rolar ? {SUMMA_NATIVO_ROLAR: '1'} : {}), ...(ctx.envExtra ?? {})},
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  /** @type {EventoContrato[]} */
  const eventosRecebidos = [];
  let buffer = '';
  filho.stdout.on('data', chunk => {
    buffer += String(chunk);
    const linhas = buffer.split('\n');
    buffer = linhas.pop() ?? '';
    for (const ev of parsearLinhasEventos(linhas)) {
      const primeiro = !eventosRecebidos.some(e => e.evento === ev.evento);
      eventosRecebidos.push(ev);
      if (primeiro) rodada.eventos[ev.evento] = {epoch_ms: ev.epoch_ms, atrasoDeteccaoMs: Date.now() - ev.epoch_ms};
    }
  });
  let stderr = '';
  filho.stderr.on('data', chunk => { stderr = (stderr + String(chunk)).slice(-4000); });
  const coletor = criarColetorAmostras(filho.pid ?? -1, baselineWebKit, ctx.intervaloAmostraMs);
  coletor.iniciar();
  let saiu = false;
  filho.once('error', () => { saiu = true; });
  filho.once('exit', () => { saiu = true; });
  /** @param {string} nome @returns {number | undefined} */
  const epochDe = nome => rodada.eventos[nome]?.epoch_ms;
  /**
   * Espera o evento ou a morte do processo (morte encerra a espera na hora).
   * @param {string} nome @param {number} prazoMs
   * @returns {Promise<boolean>} true se o evento chegou
   */
  const esperarEvento = async (nome, prazoMs) => {
    await esperarAte(() => epochDe(nome) != null || saiu, prazoMs);
    return epochDe(nome) != null;
  };
  const erros = [];
  if (!(await esperarEvento('primeira_pintura', 30000))) erros.push('sem-primeira-pintura-em-30s');
  if (!(await esperarEvento('primeira_pagina_pdf', 60000))) erros.push('sem-primeira-pagina-em-60s');
  const tPintura = epochDe('primeira_pintura'), tPagina = epochDe('primeira_pagina_pdf');
  if (tPintura != null) rodada.duracaoAtePrimeiraPinturaMs = tPintura - tSpawn;
  if (tPagina != null) rodada.duracaoAtePrimeiraPaginaMs = tPagina - tSpawn;
  if (tPintura != null && tPagina != null && tPagina < tPintura) erros.push('pagina-antes-da-pintura');
  if (tPagina != null) {
    const paradoEm = tSpawn + (rodada.duracaoAtePrimeiraPaginaMs ?? 0) + ctx.esperaParadoMs + 3000;
    await esperarAte(() => Date.now() >= paradoEm, ctx.esperaParadoMs + 20000);
    rodada.memoriaParado = await checkpointMemoria(filho.pid ?? -1, baselineWebKit).catch(() => null);
  }
  if (ctx.rolar && tPagina != null) {
    if (!(await esperarEvento('rolagem_fim', 240000))) erros.push('sem-rolagem-fim-em-240s');
    const tFim = epochDe('rolagem_fim');
    if (tFim != null) {
      rodada.duracaoRolagemMs = tFim - tPagina;
      const amostras = await coletor.parar();
      const delta = deltaCpuNaJanela(amostras, tPagina, tFim);
      rodada.cpuRolagem = {...delta, pctMedia: delta.janelaS > 0 ? (delta.cpuS / delta.janelaS) * 100 : 0};
      coletor.iniciar();
      await dormir(2000);
      rodada.memoriaPosRolagem = await checkpointMemoria(filho.pid ?? -1, baselineWebKit).catch(() => null);
    }
  }
  rodada.amostras = await coletor.parar();
  rodada.processosRestantes = await encerrarArvore(filho.pid ?? -1, coletor.conhecidos()).catch(() => []);
  rodada.stderrTrecho = stderr;
  rodada.cargaFim = [...os.loadavg()];
  rodada.erro = erros.length ? erros.join(';') : null;
  rodada.valida = !rodada.erro && rodada.memoriaParado != null && (!ctx.rolar || rodada.memoriaPosRolagem != null);
  return rodada;
}

