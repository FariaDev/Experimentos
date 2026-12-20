// @ts-check
/* Helper de integração de lote para reduzir conflitos em cascata de `casca.html`.
   Em dry-run (padrão), usa `git merge-tree --write-tree` para separar conflitos
   reais dos conflitos artificiais do artefato gerado (`casca.html`). Com
   `--aplicar`, aplica o lote (`cherry-pick` ou `rebase`), resolve conflitos
   exclusivos de `casca.html` pelo lado base e regenera `casca.html` 1x no topo
   via `gerar-shim-casca.mjs` (2x idempotente, validando 3x ocorrências CSP). */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

export const CASCA_HTML_REL = 'summa-nativo/tauri/casca.html';
export const GERADOR_SHIM_REL = 'summa-nativo/tauri/scripts/gerar-shim-casca.mjs';
export const OCORRENCIAS_CSP_ESPERADAS = 3;

/** @typedef {'cherry-pick' | 'rebase'} ModoIntegracao */
/** @typedef {{base: string, modo: ModoIntegracao, aplicar: boolean, json: boolean, cwd: string, refs: string[]}} OpcoesIntegrarLote */
/** @typedef {{status: number, stdout: string, stderr: string}} ResultadoComando */
/** @typedef {(cmd: string, args: string[], cwd: string) => ResultadoComando} ExecutorComando */

/** @param {string} cmd @param {string[]} args @param {string} cwd @returns {ResultadoComando} */
export function executarComandoPadrao(cmd, args, cwd) {
  const res = spawnSync(cmd, args, {cwd, encoding: 'utf8'});
  if (res.error) {
    throw new Error(`falha ao executar ${cmd} ${args.join(' ')}: ${res.error.message}`);
  }
  return {status: res.status ?? 1, stdout: res.stdout ?? '', stderr: res.stderr ?? ''};
}

/** @param {string[]} argv @returns {OpcoesIntegrarLote} */
export function lerArgumentosIntegrarLote(argv) {
  /** @type {OpcoesIntegrarLote} */
  const opcoes = {base: 'HEAD', modo: 'cherry-pick', aplicar: false, json: false, cwd: process.cwd(), refs: []};
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--aplicar') { opcoes.aplicar = true; continue; }
    if (arg === '--json') { opcoes.json = true; continue; }
    if (arg === '--base' || arg === '--modo' || arg === '--cwd') {
      const valor = argv[i + 1];
      if (!valor || valor.startsWith('-')) {
        throw new Error(`argumento ${arg} sem valor; esperado ${arg} <valor>`);
      }
      i += 1;
      if (arg === '--base') opcoes.base = valor;
      if (arg === '--cwd') opcoes.cwd = path.resolve(valor);
      if (arg === '--modo') {
        if (valor !== 'cherry-pick' && valor !== 'rebase') {
          throw new Error(`--modo="${valor}"; esperado "cherry-pick" ou "rebase"`);
        }
        opcoes.modo = valor;
      }
      continue;
    }
    if (arg.startsWith('-')) {
      throw new Error(`flag desconhecida "${arg}"; esperadas --base, --modo, --cwd, --aplicar, --json`);
    }
    opcoes.refs.push(arg);
  }
  if (!opcoes.refs.length) {
    throw new Error('nenhuma ref informada; esperado ao menos uma branch/commit após as flags');
  }
  if (opcoes.modo === 'rebase' && opcoes.refs.length > 1) {
    throw new Error(`--modo=rebase recebeu ${opcoes.refs.length} refs; esperado exatamente 1 branch/commit por execução`);
  }
  return opcoes;
}

/** Normaliza separadores de caminho e CRLF para comparação portátil. @param {string} valor */
function normalizarCaminhoGit(valor) {
  return valor.trim().replace(/\\/g, '/');
}

/**
 * Extrai os caminhos conflitantes da saída de `git merge-tree --write-tree --name-only --no-messages`.
 * @param {string} stdout
 * @returns {string[]}
 */
export function extrairConflitosMergeTree(stdout) {
  const linhas = stdout.replace(/\r\n/g, '\n').split('\n');
  const vistos = new Set();
  const conflitos = [];
  for (let i = 1; i < linhas.length; i += 1) {
    const linha = normalizarCaminhoGit(linhas[i]);
    if (!linha) break;
    if (vistos.has(linha)) continue;
    vistos.add(linha);
    conflitos.push(linha);
  }
  return conflitos;
}

/**
 * Separa conflitos entre artefato gerado (`casca.html`) e arquivos reais.
 * @param {string[]} conflitos
 * @param {string} [artefatoGerado]
 */
export function classificarConflitos(conflitos, artefatoGerado = CASCA_HTML_REL) {
  const alvo = normalizarCaminhoGit(artefatoGerado);
  const gerados = [];
  const reais = [];
  for (const item of conflitos) {
    const caminho = normalizarCaminhoGit(item);
    if (caminho === alvo) gerados.push(caminho);
    else reais.push(caminho);
  }
  return {reais, gerados, somenteCasca: reais.length === 0 && gerados.length > 0, limpo: conflitos.length === 0};
}

/**
 * Calcula o SHA-256 base64 do bloco clássico do shim e confere as ocorrências no CSP.
 * @param {string} htmlBruto
 * @param {number} [esperadas]
 */
export function validarHashCspCasca(htmlBruto, esperadas = OCORRENCIAS_CSP_ESPERADAS) {
  const html = htmlBruto.replace(/\r\n/g, '\n');
  const inicio = html.indexOf('<script>\n/* Shim');
  const fim = html.indexOf('\n</script>', inicio);
  if (inicio < 0 || fim < 0) {
    return {ok: false, hash: '', ocorrencias: 0, motivo: 'bloco <script>/* Shim ... */ não encontrado em casca.html'};
  }
  const bloco = html.slice(inicio, fim + 1 + '</script>'.length);
  const corpo = bloco.slice(bloco.indexOf('>') + 1, bloco.indexOf('</script>'));
  const hash = crypto.createHash('sha256').update(corpo).digest('base64');
  const metaMatch = html.match(/<meta\s+http-equiv="Content-Security-Policy"\s+content="([^"]+)">/);
  if (!metaMatch) {
    return {ok: false, hash, ocorrencias: 0, motivo: 'meta Content-Security-Policy não encontrado em casca.html'};
  }
  const ocorrencias = metaMatch[1].split(`'sha256-${hash}'`).length - 1;
  if (ocorrencias !== esperadas) {
    return {
      ok: false,
      hash,
      ocorrencias,
      motivo: `CSP sha256-${hash} encontrado ${ocorrencias}x; esperado ${esperadas}x`,
    };
  }
  return {ok: true, hash, ocorrencias};
}

/** @param {string} cwd @param {ExecutorComando} executar @returns {string} */
function resolverRaizRepo(cwd, executar) {
  const res = executar('git', ['rev-parse', '--show-toplevel'], cwd);
  if (res.status !== 0) {
    throw new Error(`diretório "${cwd}" não está em um repositório git: ${res.stderr.trim()}`);
  }
  return res.stdout.trim();
}

/** @param {string} raiz @param {string} ref @param {ExecutorComando} executar @returns {string} */
function resolverCommit(raiz, ref, executar) {
  const res = executar('git', ['rev-parse', '--verify', `${ref}^{commit}`], raiz);
  if (res.status !== 0) {
    throw new Error(`ref "${ref}" não resolvida para um commit válido; recebido "${ref}"`);
  }
  return res.stdout.trim();
}

/**
 * Simula a integração de cada ref contra `base` sem alterar a árvore de trabalho.
 * @param {string[]} refs
 * @param {{base?: string, cwd?: string, artefatoGerado?: string, executar?: ExecutorComando}} [opcoes]
 */
export function simularLote(refs, opcoes = {}) {
  const executar = opcoes.executar ?? executarComandoPadrao;
  const raiz = resolverRaizRepo(opcoes.cwd ?? process.cwd(), executar);
  const base = opcoes.base ?? 'HEAD';
  const baseSha = resolverCommit(raiz, base, executar);
  const artefatoGerado = opcoes.artefatoGerado ?? CASCA_HTML_REL;
  const itens = [];
  for (const ref of refs) {
    const sha = resolverCommit(raiz, ref, executar);
    const res = executar('git', ['merge-tree', '--write-tree', '--name-only', '--no-messages', baseSha, sha], raiz);
    if (res.status === 0) {
      itens.push({ref, sha, status: /** @type {const} */ ('limpo'), reais: [], gerados: [], somenteCasca: false});
      continue;
    }
    const conflitos = extrairConflitosMergeTree(res.stdout);
    const classif = classificarConflitos(conflitos, artefatoGerado);
    const status = classif.somenteCasca ? /** @type {const} */ ('so-casca-html') : /** @type {const} */ ('conflito-real');
    itens.push({ref, sha, status, reais: classif.reais, gerados: classif.gerados, somenteCasca: classif.somenteCasca});
  }
  const temConflitoReal = itens.some((item) => item.status === 'conflito-real');
  const temSoCasca = itens.some((item) => item.status === 'so-casca-html');
  return {raiz, base, baseSha, modo: 'dry-run', artefatoGerado, temConflitoReal, temSoCasca, itens};
}

/**
 * Regenera `casca.html` duas vezes, garante idempotência byte a byte e valida o hash CSP.
 * @param {string} raiz
 * @param {{executar?: ExecutorComando, cascaRel?: string, geradorRel?: string, esperadas?: number}} [opcoes]
 */
export function regenerarCascaIdempotente(raiz, opcoes = {}) {
  const executar = opcoes.executar ?? executarComandoPadrao;
  const cascaAbs = path.join(raiz, ...(opcoes.cascaRel ?? CASCA_HTML_REL).split('/'));
  const geradorAbs = path.join(raiz, ...(opcoes.geradorRel ?? GERADOR_SHIM_REL).split('/'));
  if (!fs.existsSync(geradorAbs)) {
    throw new Error(`gerador ausente em ${geradorAbs}; esperado ${GERADOR_SHIM_REL}`);
  }
  const r1 = executar(process.execPath, [geradorAbs], raiz);
  if (r1.status !== 0) {
    throw new Error(`gerar-shim-casca (1ª passada) falhou (exit ${r1.status}): ${r1.stderr.trim() || r1.stdout.trim()}`);
  }
  const apos1 = fs.readFileSync(cascaAbs, 'utf8');
  const r2 = executar(process.execPath, [geradorAbs], raiz);
  if (r2.status !== 0) {
    throw new Error(`gerar-shim-casca (2ª passada) falhou (exit ${r2.status}): ${r2.stderr.trim() || r2.stdout.trim()}`);
  }
  const apos2 = fs.readFileSync(cascaAbs, 'utf8');
  if (apos1 !== apos2) {
    throw new Error('gerar-shim-casca não foi idempotente: saída da 1ª passada difere da 2ª');
  }
  const csp = validarHashCspCasca(apos2, opcoes.esperadas ?? OCORRENCIAS_CSP_ESPERADAS);
  if (!csp.ok) {
    throw new Error(`validação CSP de casca.html falhou: ${csp.motivo}`);
  }
  return {hash: csp.hash, ocorrencias: csp.ocorrencias, idempotente: true};
}

/** @param {string} raiz @param {ExecutorComando} executar @returns {string[]} */
function listarUnmerged(raiz, executar) {
  const res = executar('git', ['diff', '--name-only', '--diff-filter=U'], raiz);
  return res.stdout.replace(/\r\n/g, '\n').split('\n').map(normalizarCaminhoGit).filter(Boolean);
}

/**
 * Resolve conflito exclusivo de `casca.html` usando o lado base e conclui o passo atual.
 * @param {string} raiz @param {ModoIntegracao} modo @param {string} cascaRel @param {ExecutorComando} executar
 * @returns {ResultadoComando}
 */
function resolverConflitoSomenteCasca(raiz, modo, cascaRel, executar) {
  const unmerged = listarUnmerged(raiz, executar);
  const classif = classificarConflitos(unmerged, cascaRel);
  if (!classif.somenteCasca) {
    executar('git', [modo, '--abort'], raiz);
    throw new Error(`conflito real durante ${modo}: ${classif.reais.join(', ') || 'desconhecido'}`);
  }
  const checkout = executar('git', ['checkout', '--ours', '--', cascaRel], raiz);
  if (checkout.status !== 0) {
    executar('git', [modo, '--abort'], raiz);
    throw new Error(`falha ao manter lado base de ${cascaRel}: ${checkout.stderr.trim()}`);
  }
  executar('git', ['add', '--', cascaRel], raiz);
  const vazio = executar('git', ['diff', '--cached', '--quiet'], raiz).status === 0;
  const acao = vazio ? '--skip' : '--continue';
  const envArgs = modo === 'cherry-pick' && acao === '--continue' ? ['--no-edit'] : [];
  const editorArgs = modo === 'rebase' && acao === '--continue' ? ['-c', 'core.editor=true'] : [];
  return executar('git', [...editorArgs, modo, acao, ...envArgs], raiz);
}

/** @param {string} raiz @param {ModoIntegracao} modo @param {string} alvo @param {string} base @param {string} cascaRel @param {ExecutorComando} executar */
function aplicarUmaRef(raiz, modo, alvo, base, cascaRel, executar) {
  const cmdArgs = modo === 'cherry-pick' ? ['cherry-pick', alvo] : ['rebase', base, alvo];
  let res = executar('git', cmdArgs, raiz);
  let passos = 0;
  while (res.status !== 0) {
    passos += 1;
    if (passos > 100) {
      executar('git', [modo, '--abort'], raiz);
      throw new Error(`limite de 100 conflitos de ${cascaRel} excedido durante ${modo}`);
    }
    res = resolverConflitoSomenteCasca(raiz, modo, cascaRel, executar);
    if (res.status !== 0 && listarUnmerged(raiz, executar).length === 0) {
      executar('git', [modo, '--abort'], raiz);
      throw new Error(`falha em git ${modo}: ${res.stderr.trim() || res.stdout.trim()}`);
    }
  }
}

/**
 * Aplica o lote após checagem prévia sem conflitos reais e regenera `casca.html` 1x no topo.
 * @param {string[]} refs
 * @param {{base?: string, modo?: ModoIntegracao, cwd?: string, artefatoGerado?: string, geradorRel?: string, esperadas?: number, executar?: ExecutorComando}} [opcoes]
 */
export function aplicarLote(refs, opcoes = {}) {
  const executar = opcoes.executar ?? executarComandoPadrao;
  const modo = opcoes.modo ?? 'cherry-pick';
  const artefatoGerado = opcoes.artefatoGerado ?? CASCA_HTML_REL;
  const simulacao = simularLote(refs, {...opcoes, artefatoGerado, executar});
  if (simulacao.temConflitoReal) {
    return {...simulacao, modo, aplicado: false, motivo: 'conflito real detectado na simulação prévia'};
  }
  const limpo = executar('git', ['status', '--porcelain'], simulacao.raiz);
  if (limpo.stdout.trim()) {
    throw new Error(`árvore de trabalho suja em ${simulacao.raiz}; esperado git status limpo antes de --aplicar`);
  }
  for (const item of simulacao.itens) {
    const alvo = modo === 'rebase' ? item.ref : item.sha;
    aplicarUmaRef(simulacao.raiz, modo, alvo, simulacao.base, artefatoGerado, executar);
  }
  const casca = regenerarCascaIdempotente(simulacao.raiz, {
    executar,
    cascaRel: artefatoGerado,
    geradorRel: opcoes.geradorRel ?? GERADOR_SHIM_REL,
    esperadas: opcoes.esperadas ?? OCORRENCIAS_CSP_ESPERADAS,
  });
  const mudouCasca = executar('git', ['diff', '--quiet', '--', artefatoGerado], simulacao.raiz).status !== 0;
  if (mudouCasca) {
    executar('git', ['add', '--', artefatoGerado], simulacao.raiz);
    const commit = executar('git', ['commit', '-m', 'chore(casca): regenera casca.html após integração de lote'], simulacao.raiz);
    if (commit.status !== 0) {
      throw new Error(`falha ao commitar ${artefatoGerado}: ${commit.stderr.trim() || commit.stdout.trim()}`);
    }
  }
  return {...simulacao, modo, aplicado: true, casca, mudouCasca};
}

/** @param {ReturnType<typeof simularLote> & {aplicado?: boolean, motivo?: string, casca?: {hash: string, ocorrencias: number, idempotente: boolean}, mudouCasca?: boolean}} relatorio */
export function formatarRelatorioLote(relatorio) {
  const linhas = [
    `integrar-lote (${relatorio.modo}) base=${relatorio.base} (${relatorio.baseSha.slice(0, 8)})`,
  ];
  for (const item of relatorio.itens) {
    const detalhe = item.status === 'limpo'
      ? 'sem conflitos'
      : item.status === 'so-casca-html'
        ? `somente artefato gerado (${relatorio.artefatoGerado})`
        : `conflito real: ${item.reais.join(', ')}`;
    linhas.push(`  [${item.status}] ${item.ref} (${item.sha.slice(0, 8)}) — ${detalhe}`);
  }
  if (relatorio.aplicado && relatorio.casca) {
    linhas.push(`casca.html regenerada 2x idempotente (sha256-${relatorio.casca.hash}, ${relatorio.casca.ocorrencias}x CSP); commit=${relatorio.mudouCasca ? 'criado' : 'dispensado'}`);
    return linhas.join('\n');
  }
  if (relatorio.temConflitoReal) {
    linhas.push('acao: resolver conflitos reais manualmente antes de regenerar casca.html');
    return linhas.join('\n');
  }
  const comandoRegen = `node ${GERADOR_SHIM_REL}`;
  if (relatorio.temSoCasca) {
    linhas.push('diagnostico: unico conflito e casca.html (artefato gerado).');
  }
  linhas.push(`proximo passo: rodar com --aplicar ou executar cherry-pick/rebase e rodar 2x: ${comandoRegen}`);
  return linhas.join('\n');
}

function executarCli() {
  const opcoes = lerArgumentosIntegrarLote(process.argv.slice(2));
  const relatorio = opcoes.aplicar ? aplicarLote(opcoes.refs, opcoes) : simularLote(opcoes.refs, opcoes);
  if (opcoes.json) {
    console.log(JSON.stringify(relatorio, null, 2));
  } else {
    console.log(formatarRelatorioLote(relatorio));
  }
  if (relatorio.temConflitoReal) process.exit(1);
}

const ehPrincipal = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));
if (ehPrincipal) {
  try {
    executarCli();
  } catch (erro) {
    console.error(`integrar-lote: ${erro instanceof Error ? erro.message : String(erro)}`);
    process.exit(1);
  }
}
