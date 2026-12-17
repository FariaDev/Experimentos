// @ts-check
/* Auxiliar único de diretório temporário do projeto (limpeza-temp):
   cria com mkdtempSync e registra a limpeza no chamador (t.after,
   after do node:test ou apagarDiretorioTemporario no finally) e num
   gancho de saída do processo como rede de segurança. Nenhum teste
   ou script chama mkdtempSync direto. */
import {lstatSync, mkdirSync, mkdtempSync, realpathSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';

/** @type {Set<string>} */
const criados = new Set();
/* Tudo que o auxiliar criou (realpath → realpath da raiz), com ou sem
   gancho de saída: só isso pode ser apagado (Duet 17/12 08:22 item 4). */
/** @type {Map<string, string>} */
const proprios = new Map();
let ganchoDeSaidaInstalado = false;

function instalarGanchoDeSaida() {
  if (ganchoDeSaidaInstalado) return;
  ganchoDeSaidaInstalado = true;
  process.on('exit', () => {
    for (const dir of criados) {
      try { apagarDiretorioTemporario(dir); } catch { /* a saída nunca falha por limpeza */ }
    }
    criados.clear();
  });
}

/**
 * Cria um diretório temporário novo sob `raiz` (padrão: tmpdir do SO)
 * com o prefixo dado. A limpeza é registrada em `t.after` (contexto
 * de teste) ou `aoFim` (ex.: after do node:test), e o gancho de saída
 * do processo apaga o que sobrar — sucesso ou falha. Com `aoSair:false`
 * o chamador assume a limpeza (isolamento-captura apaga a base depois
 * de encerrar serve/webview, respeitando SUMMA_MANTER_ISO=1).
 * @param {string} prefixo
 * @param {{raiz?: string, t?: {after?: (fn: () => void) => unknown},
 *          aoFim?: (fn: () => void) => unknown, aoSair?: boolean}} [opcoes]
 * @returns {string}
 */
export function criarDiretorioTemporario(prefixo, opcoes = {}) {
  if (typeof prefixo !== 'string' || prefixo.trim() === '') {
    throw new Error(`prefixo=${JSON.stringify(prefixo)}; esperado prefixo não vazio para o diretório temporário (ex.: 'summa-prova-')`);
  }
  const raiz = opcoes.raiz ?? tmpdir();
  if (typeof raiz !== 'string' || raiz.trim() === '') {
    throw new Error(`raiz=${JSON.stringify(raiz)}; esperado caminho não vazio onde criar o diretório temporário`);
  }
  mkdirSync(raiz, {recursive: true});
  const dir = mkdtempSync(path.join(raiz, prefixo));
  proprios.set(realpathSync(dir), realpathSync(raiz));
  if (opcoes.aoSair !== false) {
    criados.add(path.resolve(dir));
    instalarGanchoDeSaida();
  }
  const apagar = () => apagarDiretorioTemporario(dir);
  if (opcoes.t && typeof opcoes.t.after === 'function') opcoes.t.after(apagar);
  else if (typeof opcoes.aoFim === 'function') opcoes.aoFim(apagar);
  return dir;
}

/**
 * Apaga o diretório temporário criado por ESTE auxiliar e o tira do
 * registro de saída. Recusa (erro com o valor e o formato esperado)
 * caminho que não foi criado aqui, link simbólico, ou realpath fora da
 * raiz onde foi criado — nunca segue link. Idempotente para o que já
 * foi apagado.
 * @param {string} caminho
 * @returns {void}
 */
export function apagarDiretorioTemporario(caminho) {
  if (typeof caminho !== 'string' || caminho.trim() === '') {
    throw new Error(`caminho=${JSON.stringify(caminho)}; esperado caminho não vazio do diretório temporário a apagar`);
  }
  const absoluto = path.resolve(caminho);
  let estado;
  try { estado = lstatSync(absoluto); } catch { criados.delete(absoluto); return; }
  if (estado.isSymbolicLink() || !estado.isDirectory()) {
    throw new Error(`caminho=${JSON.stringify(caminho)} é link simbólico ou não é diretório; esperado diretório criado por criarDiretorioTemporario`);
  }
  const real = realpathSync(absoluto);
  const raiz = proprios.get(real);
  if (!raiz || path.dirname(real) !== raiz) {
    throw new Error(`caminho=${JSON.stringify(caminho)} (realpath ${real}) não foi criado por criarDiretorioTemporario neste processo; esperado diretório devolvido por ele`);
  }
  rmSync(real, {recursive: true, force: true});
  proprios.delete(real);
  criados.delete(absoluto);
}
