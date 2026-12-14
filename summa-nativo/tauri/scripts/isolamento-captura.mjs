// @ts-check
/* Isolamento obrigatório de captura (incidente de 12/12, 05:55 BRT):
   um roteiro lançou a Summa 1.5.3 isolada SEM --user-data-dir; o
   Electron leu o userData real do Lucas, fotografou matéria real e
   salvou um export no vault real. Nunca mais: todo roteiro que lança
   a 1.5.3 (Electron) ou o porte Tauri passa por este módulo —
   --user-data-dir temporário explícito, HOME/TMPDIR temporários e,
   no porte, SUMMA_NATIVO_CASCA_DIR temporário (a pasta de dados que
   o porte já aceita; nada de env nova no Rust). HOME isolado sozinho
   NÃO basta: no Chromium/macOS o userData pode vir de outra fonte,
   então a flag é obrigatória mesmo com HOME+LEARNING_DESK_RUNTIME
   (defesa em profundidade). Antes da primeira captura, o roteiro
   confere com exigirMateriaSintetica que o DOM/log lido mostra a
   matéria SINTÉTICA semeada; sem o marcador, aborta. */

import {existsSync, mkdirSync, mkdtempSync, readFileSync} from 'node:fs';
import {homedir, tmpdir} from 'node:os';
import path from 'node:path';

import {encerrarCapturaIsoladaSincrono} from './encerrar-captura.mjs';

export {
  ErroEncerramentoCaptura, apagarArmazenamentoWebview,
  caminhoArmazenamentoWebview, ehOpencodeServeDaBase, encerrarCapturaIsolada,
  encerrarCapturaIsoladaSincrono, encerrarOpencodeServeDaBase,
  encerrarOpencodeServeDaBaseSincrono, identificadorArmazenamentoWebview,
  uuidDoIdentificador,
} from './encerrar-captura.mjs';

/**
 * @typedef {{base: string, userDataDir: string, homeIso: string,
 *            tmpDir: string, runtimeDir: string}} BaseIsolada
 */

/** Erro nomeado do isolamento (stderr do chamador, saída 1). */
export class ErroIsolamentoCaptura extends Error {
  /** @param {string} codigo @param {string} detalhe */
  constructor(codigo, detalhe) {
    super(`${codigo}: ${detalhe}`);
    this.codigo = codigo;
  }
}

/* Limpeza ao sair (fix-isolamento): toda base criada por
   criarBaseIsolada fica registrada com as raízes e as pastas da
   casca que o ambiente efetivamente usou (ambienteIsolado e os
   registrar* abaixo atualizam o conjunto); um único gancho de
   `exit` encerra os `opencode serve` da base e apaga o
   armazenamento webview DELA — no fim normal, no erro e no
   processo morto à força pelo próprio roteiro. Roteiro que
   prefere o controle explícito chama encerrarCapturaIsolada no
   finally (idem-potente com o gancho). */
/** @type {Map<object, {raizes: Set<string>, dirsCasca: Set<string>}>} */
const registrosDasBases = new Map();
let ganchoDeSaidaInstalado = false;

/**
 * O registro de limpeza da base (cria ao primeiro uso, com as
 * pastas do próprio objeto) e garante o gancho único de saída.
 * @param {BaseIsolada} iso
 * @returns {{raizes: Set<string>, dirsCasca: Set<string>}}
 */
function registroDaBase(iso) {
  let registro = registrosDasBases.get(iso);
  if (!registro) {
    registro = {raizes: new Set(), dirsCasca: new Set()};
    registrosDasBases.set(iso, registro);
    for (const dir of [iso.base, iso.homeIso, iso.userDataDir, iso.tmpDir]) {
      if (typeof dir === 'string' && dir !== '') registro.raizes.add(path.resolve(dir));
    }
    if (typeof iso.runtimeDir === 'string' && iso.runtimeDir !== '') {
      registro.dirsCasca.add(iso.runtimeDir);
    }
  }
  if (!ganchoDeSaidaInstalado) {
    ganchoDeSaidaInstalado = true;
    process.on('exit', () => {
      for (const registroBase of registrosDasBases.values()) {
        try {
          encerrarCapturaIsoladaSincrono(null, [...registroBase.dirsCasca],
            {raizes: [...registroBase.raizes]});
        } catch { /* a saída nunca falha por causa da limpeza */ }
      }
    });
  }
  return registro;
}

/**
 * Registra uma raiz extra da prova (o HOME próprio do roteiro
 * legado, fora da base do módulo) para o gancho de saída varrer
 * também ela atrás do banco do `opencode serve`.
 * @param {BaseIsolada} iso @param {string} raiz @returns {true}
 */
export function registrarRaizDaProva(iso, raiz) {
  if (!iso || typeof iso !== 'object' || typeof raiz !== 'string' || raiz.trim() === '') {
    throw new ErroIsolamentoCaptura('ERRO_USO',
      `raiz=${JSON.stringify(raiz)}; esperado caminho não vazio da raiz da prova, com a base de criarBaseIsolada`);
  }
  registroDaBase(iso).raizes.add(path.resolve(raiz));
  return true;
}

/**
 * Registra a pasta da casca efetiva do roteiro (a semente que ele
 * passa em SUMMA_NATIVO_CASCA_DIR por fora de ambienteIsolado)
 * para o gancho de saída apagar o armazenamento webview DELA.
 * @param {BaseIsolada} iso @param {string} dirCasca @returns {true}
 */
export function registrarDirCascaDaProva(iso, dirCasca) {
  if (!iso || typeof iso !== 'object' || typeof dirCasca !== 'string' || dirCasca.trim() === '') {
    throw new ErroIsolamentoCaptura('ERRO_USO',
      `dirCasca=${JSON.stringify(dirCasca)}; esperado caminho não vazio da pasta da casca da prova`);
  }
  registroDaBase(iso).dirsCasca.add(dirCasca);
  return true;
}

/**
 * Raiz do cache do projeto onde as bases isoladas moram: cache do
 * usuário no macOS; /tmp com prefixo claro nos outros sistemas.
 * @returns {string}
 */
function raizCacheIsolamento() {
  if (process.platform === 'darwin') {
    return path.join(homedir(), 'Library/Caches/summa-nativo');
  }
  return path.join(tmpdir(), 'summa-nativo-isolamento');
}

/**
 * Cria a base temporária própria do roteiro (user-data, HOME, TMPDIR
 * e runtime novos, via mkdtemp sob o cache do projeto) e devolve os
 * caminhos. Uso único por execução do roteiro: a mesma base serve às
 * reinicializações do mesmo roteiro, nunca a outro roteiro. Com
 * baseInformada (ex.: --base de capturar-153-cdp.mjs), usa essa pasta
 * em vez de criar uma nova — os subdiretórios são criados se faltarem.
 * @param {string} rotulo nome curto do roteiro (ex.: 'capturar-153-b11f10')
 * @param {string|null} [baseInformada]
 * @returns {BaseIsolada}
 */
export function criarBaseIsolada(rotulo, baseInformada = null) {
  if (typeof rotulo !== 'string' || rotulo.trim() === '') {
    throw new ErroIsolamentoCaptura('ERRO_USO',
      `rótulo=${JSON.stringify(rotulo)}; esperado texto curto não vazio (ex.: 'capturar-153-b11f10')`);
  }
  const rotuloSeguro = rotulo.trim().replace(/[^a-zA-Z0-9-]+/g, '-');
  /** @type {string} */
  let base;
  if (baseInformada) {
    base = path.resolve(baseInformada);
  } else {
    const raiz = raizCacheIsolamento();
    mkdirSync(raiz, {recursive: true});
    base = mkdtempSync(path.join(raiz, `iso-${rotuloSeguro}-`));
  }
  const isolada = {
    base,
    userDataDir: path.join(base, 'user-data'),
    homeIso: path.join(base, 'home'),
    tmpDir: path.join(base, 'tmp'),
    runtimeDir: path.join(base, 'runtime'),
  };
  mkdirSync(isolada.userDataDir, {recursive: true});
  mkdirSync(isolada.homeIso, {recursive: true});
  mkdirSync(isolada.tmpDir, {recursive: true});
  mkdirSync(isolada.runtimeDir, {recursive: true});
  mkdirSync(path.join(base, 'xdg-data'), {recursive: true});
  /* A base nasce registrada para a limpeza ao sair (acima). */
  registroDaBase(isolada);
  return isolada;
}

/**
 * Argumentos do Chromium para o spawn do Electron: o userData
 * temporário explícito. Sem isto o Electron pode ler o userData
 * real (incidente de 12/12) — dividir esta chamada em dois é o bug.
 * @param {BaseIsolada} iso @returns {string[]}
 */
export function argumentosElectronIsolados(iso) {
  if (!iso || typeof iso.userDataDir !== 'string' || iso.userDataDir === '') {
    throw new ErroIsolamentoCaptura('ERRO_ISOLAMENTO',
      `base isolada inválida: ${JSON.stringify(iso)}; esperado {userDataDir} de criarBaseIsolada`);
  }
  return [`--user-data-dir=${iso.userDataDir}`];
}

/**
 * Ambiente do filho isolado: HOME/TMPDIR temporários SEMPRE por cima
 * de `extra` (extra pode trazer LEARNING_DESK_RUNTIME,
 * SUMMA_NATIVO_CASCA_DIR e as demais envs do roteiro; nunca HOME),
 * ELECTRON_RUN_AS_NODE sempre fora (com ele o binário Electron roda
 * como Node puro) e, no porte, SUMMA_NATIVO_CASCA_DIR padrão na
 * pasta runtime temporária quando o roteiro não semeia a sua. No
 * Windows, APPDATA/LOCALAPPDATA/USERPROFILE também apontam para a
 * base. Função pura: não cria diretórios (criarBaseIsolada já criou).
 * @param {BaseIsolada} iso
 * @param {Record<string, string|undefined>} [extra]
 * @param {{plataforma?: string,
 *          ambienteBase?: Record<string, string|undefined>}} [opcoes]
 * @returns {Record<string, string>}
 */
export function ambienteIsolado(iso, extra = {}, opcoes = {}) {
  if (!iso || typeof iso.homeIso !== 'string' || iso.homeIso === ''
    || typeof iso.tmpDir !== 'string' || iso.tmpDir === ''
    || typeof iso.base !== 'string' || iso.base === '') {
    throw new ErroIsolamentoCaptura('ERRO_ISOLAMENTO',
      `base isolada inválida: ${JSON.stringify(iso)}; esperado {base, homeIso, tmpDir} de criarBaseIsolada`);
  }
  const plataforma = opcoes.plataforma ?? process.platform;
  const ambienteBase = opcoes.ambienteBase ?? process.env;
  /** @type {Record<string, string>} */
  const ambiente = {};
  for (const [chave, valor] of Object.entries(ambienteBase)) {
    if (valor !== undefined && chave !== 'ELECTRON_RUN_AS_NODE') ambiente[chave] = valor;
  }
  for (const [chave, valor] of Object.entries(extra)) {
    if (valor !== undefined) ambiente[chave] = valor;
  }
  ambiente.HOME = iso.homeIso;
  ambiente.TMPDIR = iso.tmpDir;
  ambiente.TEMP = iso.tmpDir;
  ambiente.TMP = iso.tmpDir;
  ambiente.XDG_DATA_HOME = path.join(iso.base, 'xdg-data');
  if (!ambiente.SUMMA_NATIVO_CASCA_DIR) ambiente.SUMMA_NATIVO_CASCA_DIR = iso.runtimeDir;
  /* Pacote GeoGebra compartilhado (só-leitura) no cache real: sem
     isto o HOME isolado esconde o pack que o porte descobre por
     `~/Library/Caches/.../ggb-pack-b4`. Quem já passa
     SUMMA_NATIVO_GGB_PACK no extra (fatias 14/janela) vence. */
  if (!ambiente.SUMMA_NATIVO_GGB_PACK) {
    const casaPai = typeof ambienteBase.HOME === 'string' && ambienteBase.HOME !== ''
      ? ambienteBase.HOME : homedir();
    const padrao = plataforma === 'darwin'
      ? path.join(casaPai, 'Library/Caches/summa-nativo/ggb-pack-b4')
      : path.join(casaPai, '.cache/summa-nativo/ggb-pack-b4');
    if (existsSync(path.join(padrao, 'pack.json'))) ambiente.SUMMA_NATIVO_GGB_PACK = padrao;
  }
  if (plataforma === 'win32') {
    ambiente.APPDATA = path.join(iso.base, 'roaming');
    ambiente.LOCALAPPDATA = path.join(iso.base, 'local');
    ambiente.USERPROFILE = iso.homeIso;
  }
  /* O ambiente efetivo é o que a limpeza ao sair varre: HOME/XDG
     finais (raízes do banco do serve) e a pasta da casca final
     (armazenamento webview a apagar), venham do padrão ou do extra. */
  const registro = registroDaBase(iso);
  for (const raiz of [ambiente.HOME, ambiente.XDG_DATA_HOME, ambiente.USERPROFILE]) {
    if (typeof raiz === 'string' && raiz !== '') registro.raizes.add(path.resolve(raiz));
  }
  if (typeof ambiente.SUMMA_NATIVO_CASCA_DIR === 'string'
    && ambiente.SUMMA_NATIVO_CASCA_DIR !== '') {
    registro.dirsCasca.add(ambiente.SUMMA_NATIVO_CASCA_DIR);
  }
  return ambiente;
}

/**
 * Guarda dura anti-vazamento: o texto lido (DOM via CDP ou log do
 * processo) precisa mostrar o marcador da matéria SINTÉTICA semeada
 * pelo roteiro. Sem o marcador, algo real está na tela — erro fatal
 * ANTES de qualquer captura (incidente de 12/12, 05:55 BRT).
 * @param {string|null|undefined} textoDoDomOuLog @param {string} marcador
 * @returns {true}
 */
export function exigirMateriaSintetica(textoDoDomOuLog, marcador) {
  if (typeof marcador !== 'string' || marcador === '') {
    throw new ErroIsolamentoCaptura('ERRO_USO',
      `marcador=${JSON.stringify(marcador)}; esperado texto não vazio da matéria sintética semeada (ex.: nome do curso de teste)`);
  }
  const texto = typeof textoDoDomOuLog === 'string' ? textoDoDomOuLog : '';
  if (!texto.includes(marcador)) {
    throw new ErroIsolamentoCaptura('ERRO_ISOLAMENTO_MATERIA_REAL',
      `marcador sintético ${JSON.stringify(marcador)} ausente no texto lido (${texto.length} caracteres; início: ${JSON.stringify(texto.slice(0, 200))}); `
      + 'esperado o runtime sintético semeado pelo roteiro — abortando antes de qualquer captura '
      + '(se for matéria real na tela, apague a foto e investigue o isolamento)');
  }
  return true;
}

/** Arquivos da pasta semeada que a guarda do porte lê (os que os
 *  roteiros escrevem/copiam antes de lançar o binário). */
const ARQUIVOS_DA_SEMENTE = [
  'config.json', 'estado.json', 'desk.json', 'pending.json',
  'review.json', 'review-schedule.json',
];

/**
 * Guarda do porte (sem DOM legível pelo roteiro): lê os JSONs da
 * pasta semeada (config/estado/desk/pending/review) e exige o
 * marcador sintético neles, ANTES do spawn — se a pasta apontada
 * não é a semente do roteiro, aborta em vez de fotografar o que a
 * casca cair de mostrar. Casos virgem/setup (pasta vazia, sem
 * matéria) não chamam esta função; o isolamento deles é o env.
 * @param {string} dirRuntime @param {string} marcador @returns {true}
 */
export function conferirSementeSintetica(dirRuntime, marcador) {
  const partes = [];
  for (const nome of ARQUIVOS_DA_SEMENTE) {
    const caminho = path.join(dirRuntime, nome);
    if (existsSync(caminho)) partes.push(readFileSync(caminho, 'utf8'));
  }
  return exigirMateriaSintetica(partes.join('\n'), marcador);
}

/**
 * Os problemas de isolamento de um texto de roteiro, pela trava
 * anti-regressão (fix-isolamento): roteiro que lança o porte ou a
 * fiel tem de importar o módulo comum E criar a base por ele —
 * criarBaseIsolada é o ponto único que isola (base + ambiente) e
 * agenda a limpeza ao sair (armazenamento webview da base e
 * `opencode serve` dela). Lista vazia = aprovado. Pura: o teste
 * varre os arquivos reais e prova a reprovação num texto sintético
 * de roteiro novo sem o módulo.
 * @param {string|null|undefined} textoDoRoteiro
 * @returns {string[]}
 */
export function problemasDeIsolamentoDeRoteiro(textoDoRoteiro) {
  const texto = typeof textoDoRoteiro === 'string' ? textoDoRoteiro : '';
  /** @type {string[]} */
  const problemas = [];
  if (!/from\s+['"]\.\/isolamento-captura\.mjs['"]/.test(texto)) {
    problemas.push('sem import de ./isolamento-captura.mjs');
  }
  if (!/criarBaseIsolada\s*\(/.test(texto)) {
    problemas.push('sem criarBaseIsolada( (isolamento e limpeza comuns)');
  }
  return problemas;
}
