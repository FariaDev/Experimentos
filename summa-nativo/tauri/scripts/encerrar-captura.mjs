// @ts-check
/* Limpeza comum das provas (fix-isolamento): apaga SÓ o
   armazenamento webview da própria base (identificador derivado
   do caminho absoluto da pasta da casca — o mesmo que o Rust usa
   no `profile_identifier`, ver isolamento_webview.rs) e encerra o
   `opencode serve` que a própria prova subiu, identificado pelo
   banco aberto dentro da base isolada — nunca pelo nome, nunca o
   serve que usa ~/.local/share real nem o `opencode serve
   --service`. O ponto de entrada dos roteiros é
   `encerrarCapturaIsolada` (assíncrono, para o finally) e, para o
   gancho de saída de isolamento-captura.mjs, a versão síncrona
   `encerrarCapturaIsoladaSincrono`. */

import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {existsSync, readFileSync, rmSync} from 'node:fs';
import {homedir} from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

/** Erro nomeado da limpeza (mesmo formato do isolamento). */
export class ErroEncerramentoCaptura extends Error {
  /** @param {string} codigo @param {string} detalhe */
  constructor(codigo, detalhe) {
    super(`${codigo}: ${detalhe}`);
    this.codigo = codigo;
  }
}

/**
 * @typedef {{base: string, userDataDir: string, homeIso: string,
 *            tmpDir: string, runtimeDir: string}} BaseIsoladaLimpeza
 * @typedef {{plataforma?: string, casa?: string, bundleId?: string,
 *            localAppData?: string}} OpcoesCaminhoWebview
 * @typedef {{pid: number, comando: string, arquivos: string[]}} ProcessoServe
 * @typedef {{raizes?: string[], casaReal?: string,
 *            listarProcessos?: (raizes: string[]) => ProcessoServe[],
 *            matar?: (pid: number, sinal: string) => void,
 *            tetoMs?: number}} OpcoesEncerrarServe
 * @typedef {{raizes?: string[], casaReal?: string, plataforma?: string,
 *            casa?: string, bundleId?: string, localAppData?: string,
 *            listarProcessos?: (raizes: string[]) => ProcessoServe[],
 *            matar?: (pid: number, sinal: string) => void,
 *            tetoMs?: number}} OpcoesEncerrarCaptura
 */

/**
 * O identificador do armazenamento da base: primeiros 16 bytes do
 * SHA-256 do caminho absoluto da pasta da casca, em hex minúsculo
 * (32 caracteres) — o espelho exato de `identificador_armazenamento`
 * no Rust. Pura.
 * @param {string} dirCascaEfetivo @returns {string}
 */
export function identificadorArmazenamentoWebview(dirCascaEfetivo) {
  if (typeof dirCascaEfetivo !== 'string' || dirCascaEfetivo.trim() === '') {
    throw new ErroEncerramentoCaptura('ERRO_USO',
      `dirCascaEfetivo=${JSON.stringify(dirCascaEfetivo)}; esperado caminho não vazio da pasta da casca da prova (ex.: o runtime semeado)`);
  }
  const absoluto = path.resolve(dirCascaEfetivo);
  return createHash('sha256').update(absoluto, 'utf8').digest('hex').slice(0, 32);
}

/**
 * O UUID (8-4-4-4-12 maiúsculo) do identificador: é o nome que o
 * WebKit dá à pasta do perfil com `WKWebsiteDataStore(forIdentifier:)`.
 * @param {string} hex 32 hex do identificador @returns {string}
 */
export function uuidDoIdentificador(hex) {
  if (typeof hex !== 'string' || !/^[0-9a-f]{32}$/.test(hex)) {
    throw new ErroEncerramentoCaptura('ERRO_ISOLAMENTO',
      `identificador=${JSON.stringify(hex)}; esperado 32 hex minúsculos (sha256 truncado do caminho absoluto)`);
  }
  const maiusculo = hex.toUpperCase();
  return `${maiusculo.slice(0, 8)}-${maiusculo.slice(8, 12)}-${maiusculo.slice(12, 16)}-${maiusculo.slice(16, 20)}-${maiusculo.slice(20)}`;
}

/** O bundle-id do conf do Tauri (lido uma vez; literal é o reserva). */
let bundleIdEmCache = null;
/** @returns {string} */
function bundleIdPadrao() {
  if (bundleIdEmCache !== null) return bundleIdEmCache;
  bundleIdEmCache = 'dev.fariaexperiments.summa-nativo-tauri';
  try {
    const aqui = path.dirname(fileURLToPath(import.meta.url));
    const conf = JSON.parse(readFileSync(
      path.join(aqui, '..', 'src-tauri', 'tauri.conf.json'), 'utf8'));
    if (typeof conf.identifier === 'string' && conf.identifier !== '') {
      bundleIdEmCache = conf.identifier;
    }
  } catch { /* reserva acima */ }
  return bundleIdEmCache;
}

/**
 * O caminho do armazenamento webview da base, por plataforma:
 * macOS `~/Library/WebKit/<bundle>/WebsiteDataStore/<uuid>`; Windows
 * `<LOCALAPPDATA>/<bundle>/EBWebView/WV2Profile_<hex>` (pasta do
 * perfil WebView2); Linux `<casca>/xdg-data/principal/webview-<hex>`
 * (o `data_directory` derivado no Rust). Plataforma sem caminho
 * derivado devolve null (nada a apagar por esta conta).
 * @param {string} dirCascaEfetivo
 * @param {OpcoesCaminhoWebview} [opcoes]
 * @returns {{caminho: string|null, hex: string, plataforma: string}}
 */
export function caminhoArmazenamentoWebview(dirCascaEfetivo, opcoes = {}) {
  const plataforma = opcoes.plataforma ?? process.platform;
  const hex = identificadorArmazenamentoWebview(dirCascaEfetivo);
  const casa = opcoes.casa ?? homedir();
  const bundleId = opcoes.bundleId ?? bundleIdPadrao();
  if (plataforma === 'darwin') {
    /* O WebKit guarda cada loja por identificador em
       `WebsiteDataStore/<uuid minúsculo>` (medido no disco), ao
       lado do `WebsiteData` compartilhado, que nunca se apaga. */
    return {
      caminho: path.join(casa, 'Library/WebKit', bundleId, 'WebsiteDataStore', uuidDoIdentificador(hex).toLowerCase()),
      hex, plataforma,
    };
  }
  if (plataforma === 'win32') {
    const local = opcoes.localAppData
      ?? path.join(path.dirname(path.resolve(dirCascaEfetivo)), 'local');
    return {
      caminho: path.join(local, bundleId, 'EBWebView', `WV2Profile_${hex}`),
      hex, plataforma,
    };
  }
  if (plataforma === 'linux') {
    return {
      caminho: path.join(path.resolve(dirCascaEfetivo), 'xdg-data', 'principal', `webview-${hex}`),
      hex, plataforma,
    };
  }
  return {caminho: null, hex, plataforma};
}

/**
 * Valida o caminho derivado ANTES de apagar: o último segmento tem
 * de ser exatamente o identificador desta base, com os pais
 * esperados da plataforma. Qualquer desvio recusa — apagar a pasta
 * `WebsiteData` compartilhada ou o armazenamento alheio é o erro
 * que esta função existe para não cometer.
 * @param {string} caminho @param {{hex: string, plataforma: string,
 *   dirCascaEfetivo: string, bundleId: string}} esperado
 * @returns {true}
 */
function validarCaminhoDoArmazenamento(caminho, esperado) {
  const partes = caminho.split(path.sep).filter((p) => p !== '');
  const ultimo = partes.at(-1) ?? '';
  const penultimo = partes.at(-2) ?? '';
  const invalido = () => new ErroEncerramentoCaptura('ERRO_ISOLAMENTO',
    `caminho=${JSON.stringify(caminho)}; esperado só a pasta do identificador ${esperado.hex} `
    + `(${esperado.plataforma}) sob ${JSON.stringify(penultimo)} — recusando apagar`);
  if (esperado.plataforma === 'darwin') {
    const uuid = uuidDoIdentificador(esperado.hex).toLowerCase();
    if (ultimo !== uuid || penultimo !== 'WebsiteDataStore') throw invalido();
  } else if (esperado.plataforma === 'win32') {
    if (ultimo !== `WV2Profile_${esperado.hex}` || penultimo !== 'EBWebView') throw invalido();
  } else if (esperado.plataforma === 'linux') {
    const dentroDaCasca = path.resolve(caminho)
      .startsWith(path.join(path.resolve(esperado.dirCascaEfetivo), 'xdg-data', 'principal'));
    if (ultimo !== `webview-${esperado.hex}` || penultimo !== 'principal' || !dentroDaCasca) {
      throw invalido();
    }
  } else {
    throw invalido();
  }
  return true;
}

/**
 * Apaga só o armazenamento webview DESTA base (síncrono: serve
 * para o finally e para o gancho de saída). Devolve o caminho
 * apagado, ou null quando ele não existia. Nunca apaga a pasta
 * compartilhada: valida o identificador antes (acima).
 * @param {string} dirCascaEfetivo
 * @param {OpcoesCaminhoWebview} [opcoes]
 * @returns {{caminho: string, apagado: boolean, hex: string}|null}
 */
export function apagarArmazenamentoWebview(dirCascaEfetivo, opcoes = {}) {
  const {caminho, hex, plataforma} = caminhoArmazenamentoWebview(dirCascaEfetivo, opcoes);
  if (caminho === null) return null;
  validarCaminhoDoArmazenamento(caminho, {
    hex, plataforma, dirCascaEfetivo,
    bundleId: opcoes.bundleId ?? bundleIdPadrao(),
  });
  const existia = existsSync(caminho);
  if (!existia) return {caminho, apagado: false, hex};
  rmSync(caminho, {recursive: true, force: true});
  return {caminho, apagado: !existsSync(caminho), hex};
}

/**
 * É o `opencode serve` DESTA prova? Pura: comando com opencode +
 * serve, banco `opencode/opencode.db` aberto sob uma das raízes
 * da prova, sem `--service` e fora do `~/.local/share` real. O
 * banco aberto é a identificação — nome parecido, de outra prova
 * ou do usuário, nunca encerra.
 * @param {ProcessoServe} processo
 * @param {{raizes: string[], casaReal?: string}} alvos
 * @returns {boolean}
 */
export function ehOpencodeServeDaBase(processo, alvos) {
  const {pid, comando, arquivos} = processo;
  if (!Number.isInteger(pid) || pid <= 0 || pid === process.pid) return false;
  if (!/\bopencode\b/.test(comando) || !/\bserve\b/.test(comando)) return false;
  if (comando.includes('--service')) return false;
  const casaReal = alvos.casaReal ?? homedir();
  /* Resolvido como os arquivos abaixo: no Windows o `path.join` não
     traz a letra do disco e a guarda do banco real não casava. */
  const compartilhoReal = path.resolve(casaReal, '.local', 'share');
  const raizes = alvos.raizes.filter((r) => typeof r === 'string' && r !== '')
    .map((r) => path.resolve(r));
  return arquivos.some((arquivo) => {
    if (!/(^|\/)opencode\/opencode\.db(-wal|-shm)?$/.test(arquivo)) return false;
    const absoluto = path.resolve(arquivo);
    if (absoluto === compartilhoReal || absoluto.startsWith(compartilhoReal + path.sep)) {
      return false;
    }
    return raizes.some((raiz) => absoluto === raiz || absoluto.startsWith(raiz + path.sep));
  });
}

/**
 * Coleta os processos a encerrar: `lsof +D` em cada raiz (quem tem
 * arquivo aberto na base), com o comando lido do `ps`. Sem
 * lsof/ps (Windows), devolve [] — sem o banco aberto à vista, não
 * se encerra processo pelo nome.
 * @param {string[]} raizes @returns {ProcessoServe[]}
 */
function coletarProcessosDaBase(raizes) {
  /** @type {Map<number, Set<string>>} */
  const porPid = new Map();
  for (const raiz of raizes) {
    const absoluta = path.resolve(raiz);
    if (!existsSync(absoluta)) continue;
    const saida = spawnSync('lsof', ['-n', '-a', '-F', 'n', '+D', absoluta],
      {encoding: 'utf8', timeout: 30000});
    let pidAtual = 0;
    for (const linha of String(saida.stdout ?? '').split('\n')) {
      if (linha.startsWith('p')) {
        pidAtual = Number(linha.slice(1));
        if (Number.isInteger(pidAtual) && pidAtual > 0 && !porPid.has(pidAtual)) {
          porPid.set(pidAtual, new Set());
        }
      } else if (linha.startsWith('n') && pidAtual > 0 && porPid.has(pidAtual)) {
        porPid.get(pidAtual)?.add(linha.slice(1));
      }
    }
  }
  return [...porPid.entries()].map(([pid, arquivos]) => {
    const comando = spawnSync('ps', ['-o', 'command=', '-p', String(pid)],
      {encoding: 'utf8', timeout: 10000});
    return {pid, comando: String(comando.stdout ?? '').trim(), arquivos: [...arquivos]};
  });
}

/** @param {number} ms */
function dormirSincrono(ms) {
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
}

/**
 * Encerra (SIGTERM, teto, SIGKILL) os serves da base — versão
 * síncrona para o gancho de saída. Devolve os pids encerrados.
 * @param {string[]} raizes @param {OpcoesEncerrarServe} [opcoes]
 * @returns {number[]}
 */
export function encerrarOpencodeServeDaBaseSincrono(raizes, opcoes = {}) {
  const tetoMs = opcoes.tetoMs ?? 3000;
  const listar = opcoes.listarProcessos ?? coletarProcessosDaBase;
  const matar = opcoes.matar ?? ((/** @type {number} */ pid, /** @type {string} */ sinal) => {
    process.kill(pid, /** @type {NodeJS.Signals} */ (sinal));
  });
  const alvos = listar(raizes).filter((p) =>
    ehOpencodeServeDaBase(p, {raizes, casaReal: opcoes.casaReal}));
  /** @type {number[]} */
  const encerrados = [];
  for (const alvo of alvos) {
    try { matar(alvo.pid, 'SIGTERM'); } catch { continue; }
    const fim = Date.now() + tetoMs;
    let vivo = true;
    while (Date.now() < fim) {
      try { process.kill(alvo.pid, 0); } catch { vivo = false; break; }
      dormirSincrono(100);
    }
    if (vivo) {
      try { matar(alvo.pid, 'SIGKILL'); } catch { /* já morreu */ }
      const fimKill = Date.now() + 2000;
      while (Date.now() < fimKill) {
        try { process.kill(alvo.pid, 0); } catch { vivo = false; break; }
        dormirSincrono(100);
      }
    }
    if (!vivo) encerrados.push(alvo.pid);
  }
  return encerrados;
}

/**
 * A mesma limpeza, assíncrona (para o `finally` do roteiro):
 * SIGTERM nos serves da base, espera o teto, SIGKILL nos teimosos.
 * @param {string[]} raizes @param {OpcoesEncerrarServe} [opcoes]
 * @returns {Promise<number[]>}
 */
export async function encerrarOpencodeServeDaBase(raizes, opcoes = {}) {
  /* O trabalho é curto e já bloqueia nos subprocessos (lsof/ps);
     a versão síncrona é a única implementação, chamada daqui. */
  return encerrarOpencodeServeDaBaseSincrono(raizes, opcoes);
}

/**
 * As raízes e pastas da casca da limpeza a partir da base e das
 * opções: raiz padrão é a própria base; pasta padrão é o runtime
 * da base. `opcoes.raizes` cobre o roteiro legado cujo HOME de
 * prova mora fora da base do módulo.
 * @param {BaseIsoladaLimpeza|null} iso
 * @param {string|string[]} [dirsCasca]
 * @param {OpcoesEncerrarCaptura} [opcoes]
 * @returns {{raizes: string[], dirsCasca: string[]}}
 */
function alvosDaLimpeza(iso, dirsCasca, opcoes) {
  const raizes = opcoes?.raizes && opcoes.raizes.length > 0
    ? opcoes.raizes
    : (iso ? [iso.base] : []);
  const lista = dirsCasca === undefined
    ? (iso ? [iso.runtimeDir] : [])
    : (Array.isArray(dirsCasca) ? dirsCasca : [dirsCasca]);
  return {raizes, dirsCasca: lista.filter((d) => typeof d === 'string' && d !== '')};
}

/**
 * O fim da prova, síncrono (gancho de saída): encerra os serves
 * da base e apaga o armazenamento webview de cada pasta da casca.
 * @param {BaseIsoladaLimpeza|null} iso
 * @param {string|string[]} [dirsCasca]
 * @param {OpcoesEncerrarCaptura} [opcoes]
 * @returns {{opencodeEncerrados: number[], armazenamentosApagados: string[]}}
 */
export function encerrarCapturaIsoladaSincrono(iso, dirsCasca, opcoes = {}) {
  const alvos = alvosDaLimpeza(iso, dirsCasca, opcoes);
  const opencodeEncerrados = alvos.raizes.length > 0
    ? encerrarOpencodeServeDaBaseSincrono(alvos.raizes, opcoes) : [];
  /** @type {string[]} */
  const armazenamentosApagados = [];
  for (const dir of alvos.dirsCasca) {
    const resultado = apagarArmazenamentoWebview(dir, opcoes);
    if (resultado?.apagado) armazenamentosApagados.push(resultado.caminho);
  }
  return {opencodeEncerrados, armazenamentosApagados};
}

/**
 * O fim da prova para o `finally` do roteiro (também em erro —
 * finally corre nos dois caminhos): encerra os serves da base e
 * apaga o armazenamento webview de cada pasta da casca da prova.
 * @param {BaseIsoladaLimpeza|null} iso
 * @param {string|string[]} [dirsCasca]
 * @param {OpcoesEncerrarCaptura} [opcoes]
 * @returns {Promise<{opencodeEncerrados: number[], armazenamentosApagados: string[]}>}
 */
export async function encerrarCapturaIsolada(iso, dirsCasca, opcoes = {}) {
  const alvos = alvosDaLimpeza(iso, dirsCasca, opcoes);
  const opencodeEncerrados = alvos.raizes.length > 0
    ? await encerrarOpencodeServeDaBase(alvos.raizes, opcoes) : [];
  /** @type {string[]} */
  const armazenamentosApagados = [];
  for (const dir of alvos.dirsCasca) {
    const resultado = apagarArmazenamentoWebview(dir, opcoes);
    if (resultado?.apagado) armazenamentosApagados.push(resultado.caminho);
  }
  return {opencodeEncerrados, armazenamentosApagados};
}
