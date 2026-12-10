// @ts-check
/* Sessão de medição: argumentos, estado da máquina, tamanhos e o laço de
   rodadas (aquecimento + medidas) que grava o JSON final. Ver METODO.md. */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {fileURLToPath} from 'node:url';
import {montarResumoRodadas} from './medir-nucleo.mjs';
import {rodarRodadaGenerica} from './rodada-generica.mjs';
/** @import {ResumoEstatistico, RodadaResultado} from './medir-nucleo.mjs' */

const execFileAsync = promisify(execFile);

/**
 * Estado da máquina da sessão: energia, disco livre, núcleos.
 * @returns {Promise<{energia: string, discoLivreGB: number, nucleos: number, plataforma: string, arch: string}>}
 * @example (await estadoDaSessao()).nucleos > 0 // true
 */
export async function estadoDaSessao() {
  let energia = 'desconhecida';
  try {
    const {stdout} = await execFileAsync('pmset', ['-g', 'batt']);
    energia = stdout.split('\n').map(linha => linha.trim()).filter(Boolean)[0] ?? energia;
  } catch { /* sem pmset: fica desconhecida */ }
  const stats = fs.statfsSync('/');
  return {
    energia,
    discoLivreGB: (stats.bavail * stats.bsize) / (1024 ** 3),
    nucleos: os.cpus().length,
    plataforma: process.platform,
    arch: process.arch,
  };
}

/**
 * Executável principal de um `.app`: `CFBundleExecutable` do Info.plist
 * (o pacote da Summa chama `Electron`, não `Summa` — nome presumido quebra).
 * @param {string} caminhoApp caminho do pacote `.app`
 * @returns {Promise<string>} caminho completo do executável
 * @example await executavelDoApp('/tmp/x/Summa.app') // '/tmp/x/Summa.app/Contents/MacOS/Electron'
 */
export async function executavelDoApp(caminhoApp) {
  const dirMacOS = path.join(caminhoApp, 'Contents', 'MacOS');
  try {
    const {stdout} = await execFileAsync('plutil', ['-extract', 'CFBundleExecutable', 'raw', '-o', '-', path.join(caminhoApp, 'Contents', 'Info.plist')]);
    const nome = stdout.trim();
    if (nome) return path.join(dirMacOS, nome);
  } catch { /* sem plutil/plist: cai para os candidatos abaixo */ }
  const candidatos = [path.basename(caminhoApp, '.app'), 'Electron'];
  for (const nome of candidatos) {
    if (fs.existsSync(path.join(dirMacOS, nome))) return path.join(dirMacOS, nome);
  }
  const entradas = fs.readdirSync(dirMacOS);
  const primeira = entradas.find(nome => !nome.startsWith('.'));
  return path.join(dirMacOS, primeira ?? candidatos[0] ?? 'Electron');
}

/**
 * Tamanhos: `.app` inteiro (du), executável principal e `.dmg` opcional.
 * @param {string} exe caminho do binário ou do `.app`
 * @param {string} [caminhoDmg] `.dmg` a pesar, se houver
 * @returns {Promise<{exe: string, appBytes: number | null, executavelBytes: number | null, dmgBytes: number | null, dmg: string | null}>}
 * @example (await calcularTamanhos(process.execPath)).executavelBytes > 0 // true
 */
export async function calcularTamanhos(exe, caminhoDmg = '') {
  let appBytes = null, executavelBytes = null;
  const st = fs.statSync(exe);
  if (st.isDirectory()) {
    try {
      const {stdout} = await execFileAsync('du', ['-sk', exe]);
      const kb = Number(stdout.split(/\s+/)[0]);
      if (Number.isFinite(kb)) appBytes = kb * 1024;
    } catch { /* du falhou: appBytes fica null */ }
    try { executavelBytes = fs.statSync(await executavelDoApp(exe)).size; } catch { /* executável ilegível: null */ }
  } else {
    executavelBytes = st.size;
  }
  let dmgBytes = null;
  if (caminhoDmg) {
    try { dmgBytes = fs.statSync(caminhoDmg).size; } catch { /* dmg sumiu: null */ }
  }
  return {exe, appBytes, executavelBytes, dmgBytes, dmg: caminhoDmg || null};
}

/* ------------------------------------------------------------------ */
/* CLI                                                                 */
/* ------------------------------------------------------------------ */

/**
 * @typedef {{alvo: string, exe: string, runs: number, aquecimentos: number, saida: string, pdfPath: string, rolar: boolean, dmg: string, esperaParadoMs: number, intervaloAmostraMs: number}} OpcoesMedicao
 */

/**
 * Argumentos da CLI com o valor recebido e o esperado no erro (REGRAS.md).
 * @param {string[]} argv process.argv sem node/script
 * @returns {OpcoesMedicao}
 * @example lerArgumentosMedicao(['--alvo', 'gpui', '--exe', '/bin/x']).runs // 7
 */
export function lerArgumentosMedicao(argv) {
  /**
   * @param {string} nome
   * @param {(valor: string) => void} conferir
   * @returns {string}
   */
  const valorDe = (nome, conferir) => {
    const idxEspaco = argv.indexOf(nome);
    const idxIgual = argv.findIndex(a => a.startsWith(`${nome}=`));
    const bruto = idxIgual >= 0 ? (argv[idxIgual] ?? '').slice(nome.length + 1) : (idxEspaco >= 0 ? argv[idxEspaco + 1] : undefined);
    if (bruto === undefined || bruto === '') throw new Error(`${nome}: recebi ${bruto === undefined ? 'ausente' : '""'}; esperado um valor após ${nome}`);
    conferir(bruto);
    return bruto;
  };
  const alvo = valorDe('--alvo', v => {
    if (!['gpui', 'tauri', 'summa'].includes(v)) throw new Error(`--alvo: recebi "${v}"; esperado gpui, tauri ou summa`);
  });
  const exe = valorDe('--exe', () => {});
  /**
   * @param {string} nome
   * @param {number} padrao
   * @param {number} min
   * @param {number} max
   * @returns {number}
   */
  const inteiroDe = (nome, padrao, min, max) => {
    const idx = argv.indexOf(nome);
    const idxIgual = argv.findIndex(a => a.startsWith(`${nome}=`));
    const bruto = idxIgual >= 0 ? (argv[idxIgual] ?? '').slice(nome.length + 1) : (idx >= 0 ? argv[idx + 1] : undefined);
    if (bruto === undefined) return padrao;
    const n = Number(bruto);
    if (!Number.isInteger(n) || n < min || n > max) throw new Error(`${nome}: recebi "${bruto}"; esperado inteiro entre ${min} e ${max}`);
    return n;
  };
  const runs = inteiroDe('--runs', 7, 1, 20);
  const aquecimentos = inteiroDe('--aquecimentos', 1, 0, 3);
  const esperaParadoMs = inteiroDe('--espera-parado-ms', 10000, 0, 60000);
  const intervaloAmostraMs = inteiroDe('--intervalo-amostra-ms', 250, 50, 5000);
  /** @param {string} nome @param {string} padrao @returns {string} */
  const textoDe = (nome, padrao) => {
    const idx = argv.indexOf(nome);
    const idxIgual = argv.findIndex(a => a.startsWith(`${nome}=`));
    if (idxIgual >= 0) return (argv[idxIgual] ?? '').slice(nome.length + 1);
    return idx >= 0 ? (argv[idx + 1] ?? padrao) : padrao;
  };
  const dirScript = path.dirname(fileURLToPath(import.meta.url));
  const saida = textoDe('--saida', path.join(dirScript, 'resultados', `${alvo}-${new Date().toISOString().replace(/[:.]/g, '-')}.json`));
  return {
    alvo, exe, runs, aquecimentos, saida,
    pdfPath: textoDe('--pdf', '/tmp/summa-nativo-1000.pdf'),
    rolar: !argv.includes('--sem-rolar'),
    dmg: textoDe('--dmg', ''),
    esperaParadoMs, intervaloAmostraMs,
  };
}

/**
 * Sessão completa: aquecimentos descartados + medidas até juntar `runs`
 * válidas sem carga alta (máx. runs+5 tentativas), resumo e JSON em disco.
 * @param {OpcoesMedicao} opts
 * @returns {Promise<{saida: string, validas: number, invalidas: number, resumo: Record<string, ResumoEstatistico>}>}
 * @example lerArgumentosMedicao(['--alvo','gpui','--exe','/bin/true']).alvo // 'gpui'
 */
export async function executarSessaoMedicao(opts) {
  if (!fs.existsSync(opts.exe)) throw new Error(`--exe: caminho não existe: "${opts.exe}"; esperado o binário do protótipo ou o .app da Summa`);
  if (!fs.existsSync(opts.pdfPath)) throw new Error(`--pdf: caminho não existe: "${opts.pdfPath}"; esperado o PDF sintético de comum/gerar_pdf.py`);
  const inicioISO = new Date().toISOString();
  const sessao = await estadoDaSessao();
  const tamanhos = await calcularTamanhos(opts.exe, opts.dmg);
  /** @type {(ctx: {indice: number, papel: string, exe: string, pdfPath: string, rolar: boolean, esperaParadoMs: number, intervaloAmostraMs: number}) => Promise<RodadaResultado>} */
  let rodar;
  if (opts.alvo === 'summa') {
    const adaptador = await import('./medir-summa.mjs');
    rodar = ctx => adaptador.rodarRodadaSummaPublicada(ctx);
  } else {
    const exeBinario = fs.statSync(opts.exe).isDirectory()
      ? await executavelDoApp(opts.exe)
      : opts.exe;
    rodar = ctx => rodarRodadaGenerica({...ctx, exe: exeBinario});
  }
  const baseCtx = {exe: opts.exe, pdfPath: opts.pdfPath, rolar: opts.rolar, esperaParadoMs: opts.esperaParadoMs, intervaloAmostraMs: opts.intervaloAmostraMs};
  /** @type {RodadaResultado[]} */
  const aquecimento = [];
  for (let i = 0; i < opts.aquecimentos; i++) {
    aquecimento.push(await rodar({...baseCtx, indice: 0, papel: 'aquecimento'}));
  }
  /** @type {RodadaResultado[]} */
  const rodadas = [];
  let validas = 0, tentativa = 0;
  while (validas < opts.runs && tentativa < opts.runs + 5) {
    tentativa += 1;
    const rodada = await rodar({...baseCtx, indice: tentativa, papel: 'medida'});
    rodadas.push(rodada);
    if (rodada.valida && !rodada.cargaAlta) validas += 1;
  }
  const cargas1 = rodadas.map(r => r.cargaInicio[0] ?? 0);
  const cargaVariou = rodadas.length > 1 && (Math.max(...cargas1) - Math.min(...cargas1) >= 3);
  const resumo = montarResumoRodadas(rodadas.filter(r => r.valida && !r.cargaAlta));
  const documento = {
    ferramenta: 'medir.mjs', metodo: 'METODO.md', alvo: opts.alvo, exe: opts.exe,
    pdf: opts.pdfPath, rolar: opts.rolar, runsPedidas: opts.runs, aquecimentos: opts.aquecimentos,
    inicioISO, fimISO: new Date().toISOString(), sessao, tamanhos,
    cargaVariou, rodadasValidas: validas, rodadasInvalidas: rodadas.length - validas,
    resumo, aquecimento, rodadas,
  };
  const saida = path.resolve(opts.saida);
  fs.mkdirSync(path.dirname(saida), {recursive: true});
  fs.writeFileSync(saida, JSON.stringify(documento, null, 2) + '\n');
  return {saida, validas, invalidas: rodadas.length - validas, resumo};
}

/** @returns {Promise<void>} */
export async function principal() {
  const opts = lerArgumentosMedicao(process.argv.slice(2));
  const resultado = await executarSessaoMedicao(opts);
  console.log(JSON.stringify({tipo: 'medir-resumo', alvo: opts.alvo, validas: resultado.validas, invalidas: resultado.invalidas, saida: resultado.saida, resumo: resultado.resumo}));
  console.error(`medir: ${resultado.validas} válidas, ${resultado.invalidas} inválidas; JSON em ${resultado.saida}`);
}
