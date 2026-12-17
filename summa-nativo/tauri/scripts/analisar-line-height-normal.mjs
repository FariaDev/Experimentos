// @ts-check
/* Análise da fatia line-height-normal: usa as tabelas medidas nos dois
   motores (capturas-line-height-normal/fiel.json e porte-webkit.json) e
   os despejos estruturais versionados nas pastas capturas-* para contar, por
   tela (par fiel×porte), quantos elementos são caixas de linha com
   `line-height: normal` resolvido — altura da caixa = n × altura normal
   prevista do motor nos dois lados — e quantos desses têm diferença de
   altura entre os lados. Também confere as previsões contra as alturas
   dos despejos (âncora da sonda WKWebView ao porte real). Saída:
   capturas-line-height-normal/analise-telas.json e analise-telas.txt.
   Uso: node scripts/analisar-line-height-normal.mjs */
import {readdirSync, readFileSync, statSync, writeFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

import {expandirDespejo} from './estrutural.mjs';

const RAIZ_SCRIPTS = path.dirname(fileURLToPath(import.meta.url));
const RAIZ_TAURI = path.join(RAIZ_SCRIPTS, '..');
const SAIDA = path.join(RAIZ_TAURI, 'capturas-line-height-normal');

/** @typedef {{familia: string, peso: number, italica: boolean, tamanhoPx: number, caixaAltura: number}} CelulaSonda */
/** @typedef {{sans: number[], mono: number[], serif: number[]}} PesosMedidos */

/** @param {string} bruto família computada do despejo @returns {'sans'|'mono'|'serif'|null} */
export function familiaDaFonte(bruto) {
  const texto = String(bruto || '').replace(/["']/g, '').replace(/\s+/g, ' ').trim().toLowerCase();
  if (texto.startsWith('ibm plex mono')) return 'mono';
  if (texto.startsWith('ibm plex sans')) return 'sans';
  if (texto.startsWith('stix two text')) return 'serif';
  return null;
}

/** Peso medido da família: os três pesos da grade têm as mesmas
 *  métricas (medido), então o peso do despejo cai no medido mais
 *  próximo disponível da família. @param {number} peso @param {PesosMedidos} pesos @returns {number} */
export function pesoMedido(peso, pesos) {
  const lista = pesos.sans;
  const candidatos = lista.filter((p) => p <= peso);
  return candidatos.length ? Math.max(...candidatos) : Math.min(...lista);
}

/** @param {Array<CelulaSonda>} celulas @returns {Map<string, number>} */
export function indexarTabela(celulas) {
  const mapa = new Map();
  for (const c of celulas) {
    if (c.italica) continue;
    mapa.set(`${c.familia}|${c.peso}|${c.tamanhoPx}`, c.caixaAltura);
  }
  return mapa;
}

/** Altura normal prevista por motor para (família, peso, tamanho).
 *  @param {Map<string, number>} tabelaFiel @param {Map<string, number>} tabelaWebkit
 *  @param {string} familia @param {number} peso @param {number} tamanhoPx
 *  @param {PesosMedidos} pesos @returns {{fiel: number, webkit: number} | null} */
export function alturaNormalPrevista(tabelaFiel, tabelaWebkit, familia, peso, tamanhoPx, pesos) {
  const pesoEfetivo = pesoMedido(peso, pesos);
  const chave = `${familia}|${pesoEfetivo}|${tamanhoPx}`;
  const fiel = tabelaFiel.get(chave);
  const webkit = tabelaWebkit.get(chave);
  if (typeof fiel !== 'number' || typeof webkit !== 'number') return null;
  return {fiel, webkit};
}

/** Linhas de um despejo (compacto ou legado) no formato expandido. */
function linhasDe(despejo) {
  const expandido = expandirDespejo(despejo);
  return expandido.linhas.filter((l) => l && typeof l === 'object' && typeof l.caminho === 'string');
}

/** @param {any} linha @returns {{familia: string, peso: number, tamanhoPx: number} | null} */
function fonteDaLinha(linha) {
  const estilo = /** @type {Record<string, string>} */ (linha.estilo || {});
  const familia = familiaDaFonte(estilo['font-family']);
  const tamanhoPx = Number.parseFloat(String(estilo['font-size'] || ''));
  const peso = Number.parseInt(String(estilo['font-weight'] || ''), 10);
  if (!familia || !(tamanhoPx > 0) || !(peso > 0)) return null;
  return {familia, peso, tamanhoPx};
}

/** Classifica um par de linhas (mesmo caminho) como caixa de linha
 *  `normal` pura quando o texto é próprio, a altura dos dois lados é
 *  n × altura normal prevista (mesmo n de 1 a 12) e há caixa nos dois.
 *  @param {any} linhaFiel @param {any} linhaPorte
 *  @param {{fiel: Map<string, number>, webkit: Map<string, number>, pesos: PesosMedidos}} tabelas
 *  @returns {{n: number, dh: number, previstoFiel: number, previstoWebkit: number, familia: string, peso: number, tamanhoPx: number} | null} */
export function classificarCaixaNormal(linhaFiel, linhaPorte, tabelas) {
  if (!String(linhaFiel.texto || '').trim()) return null;
  const fonte = fonteDaLinha(linhaFiel);
  if (!fonte) return null;
  const previsto = alturaNormalPrevista(tabelas.fiel, tabelas.webkit, fonte.familia, fonte.peso, fonte.tamanhoPx, tabelas.pesos);
  if (!previsto) return null;
  const hFiel = Number(linhaFiel.rect?.[3]);
  const hPorte = Number(linhaPorte.rect?.[3]);
  if (!(hFiel > 0) || !(hPorte > 0)) return null;
  for (let n = 1; n <= 12; n++) {
    if (hFiel === Math.round(n * previsto.fiel) && hPorte === Math.round(n * previsto.webkit)) {
      return {n, dh: hPorte - hFiel, previstoFiel: previsto.fiel, previstoWebkit: previsto.webkit, ...fonte};
    }
  }
  return null;
}

/** @param {any} despejoFiel @param {any} despejoPorte
 *  @param {{fiel: Map<string, number>, webkit: Map<string, number>, pesos: PesosMedidos}} tabelas */
export function analisarParDespejos(despejoFiel, despejoPorte, tabelas) {
  const fiel = linhasDe(despejoFiel);
  const porte = linhasDe(despejoPorte);
  const portePorCaminho = new Map(porte.map((l) => [l.caminho, l]));
  /** @type {{totalPareadas: number, classificadasNormal: number, normalComDh: number, normalSemDh: number, dhNaoZeroTotal: number, foraDaGrade: number, porDh: Record<string, number>, porFonte: Record<string, {total: number, comDh: number}>, amostraComDh: Array<{caminho: string, tag: string, texto: string, familia: string, peso: number, tamanhoPx: number, n: number, hFiel: number, hPorte: number, previstoFiel: number, previstoWebkit: number}>}} */
  const resumo = {
    totalPareadas: 0, classificadasNormal: 0, normalComDh: 0, normalSemDh: 0, dhNaoZeroTotal: 0,
    foraDaGrade: 0, porDh: /** @type {Record<string, number>} */ ({}),
    porFonte: /** @type {Record<string, {total: number, comDh: number}>} */ ({}),
    amostraComDh: /** @type {Array<{caminho: string, tag: string, texto: string, familia: string, peso: number, tamanhoPx: number, n: number, hFiel: number, hPorte: number, previstoFiel: number, previstoWebkit: number}>} */ ([]),
  };
  for (const linhaFiel of fiel) {
    const linhaPorte = portePorCaminho.get(linhaFiel.caminho);
    if (!linhaPorte) continue;
    resumo.totalPareadas += 1;
    const hFiel = Number(linhaFiel.rect?.[3]);
    const hPorte = Number(linhaPorte.rect?.[3]);
    if (hFiel !== hPorte) resumo.dhNaoZeroTotal += 1;
    const classificada = classificarCaixaNormal(linhaFiel, linhaPorte, tabelas);
    if (!classificada) {
      const fonte = fonteDaLinha(linhaFiel);
      if (fonte && !alturaNormalPrevista(tabelas.fiel, tabelas.webkit, fonte.familia, fonte.peso, fonte.tamanhoPx, tabelas.pesos)) {
        resumo.foraDaGrade += 1;
      }
      continue;
    }
    resumo.classificadasNormal += 1;
    const chaveFonte = `${classificada.familia}|${classificada.peso}|${classificada.tamanhoPx}`;
    if (!resumo.porFonte[chaveFonte]) resumo.porFonte[chaveFonte] = {total: 0, comDh: 0};
    resumo.porFonte[chaveFonte].total += 1;
    const chaveDh = String(classificada.dh);
    resumo.porDh[chaveDh] = (resumo.porDh[chaveDh] || 0) + 1;
    if (classificada.dh !== 0) {
      resumo.normalComDh += 1;
      resumo.porFonte[chaveFonte].comDh += 1;
      if (resumo.amostraComDh.length < 12) {
        resumo.amostraComDh.push({
          caminho: linhaFiel.caminho, tag: linhaFiel.tag, texto: String(linhaFiel.texto || '').slice(0, 40),
          familia: classificada.familia, peso: classificada.peso, tamanhoPx: classificada.tamanhoPx,
          n: classificada.n, hFiel, hPorte,
          previstoFiel: classificada.previstoFiel, previstoWebkit: classificada.previstoWebkit,
        });
      }
    } else {
      resumo.normalSemDh += 1;
    }
  }
  return resumo;
}

/** @param {string} dir @returns {string[]} */
function arquivosJson(dir) {
  const saida = [];
  for (const nome of readdirSync(dir).sort()) {
    const caminho = path.join(dir, nome);
    if (statSync(caminho).isDirectory()) saida.push(...arquivosJson(caminho));
    else if (nome.endsWith('.json')) saida.push(caminho);
  }
  return saida;
}

/** @param {string} base @returns {string} */
function parDoFiel(base) {
  return base.replace(/fiel/g, 'porte').replace(/FIEL/g, 'PORTE').replace(/Fiel/g, 'Porte');
}

/** @param {string} raiz @returns {Array<{pasta: string, fiel: string, porte: string}>} */
export function listarPares(raiz) {
  const pares = [];
  const pastas = readdirSync(raiz).filter((d) => d.startsWith('capturas-') && statSync(path.join(raiz, d)).isDirectory()).sort();
  for (const pasta of pastas) {
    const arquivos = arquivosJson(path.join(raiz, pasta));
    for (const fiel of arquivos) {
      if (!/fiel/i.test(path.basename(fiel))) continue;
      const porte = parDoFiel(fiel);
      if (arquivos.includes(porte)) pares.push({pasta, fiel, porte});
    }
  }
  return pares;
}

/** Carrega uma tabela de sonda de arquivo JSON. @param {string} caminho @returns {CelulaSonda[]} */
function carregarCelulas(caminho) {
  const dados = JSON.parse(readFileSync(caminho, 'utf8'));
  if (!Array.isArray(dados.celulas) || !dados.celulas.length) {
    throw new Error(`${caminho}: recebido ${JSON.stringify(Object.keys(dados))}; esperado {celulas: [...]} da sonda`);
  }
  return dados.celulas;
}

/** @param {Array<CelulaSonda>} celulas @returns {PesosMedidos} */
export function pesosDasTabelas(celulas) {
  const pesos = {sans: [], mono: [], serif: []};
  for (const c of celulas) if (!c.italica && !pesos[/** @type {'sans'|'mono'|'serif'} */ (c.familia)].includes(c.peso)) pesos[/** @type {'sans'|'mono'|'serif'} */ (c.familia)].push(c.peso);
  for (const k of /** @type {Array<'sans'|'mono'|'serif'>} */ (['sans', 'mono', 'serif'])) pesos[k].sort((a, b) => a - b);
  return pesos;
}

async function principal() {
  const celulasFiel = carregarCelulas(path.join(SAIDA, 'fiel.json'));
  const celulasWebkit = carregarCelulas(path.join(SAIDA, 'porte-webkit.json'));
  const tabelas = {
    fiel: indexarTabela(celulasFiel),
    webkit: indexarTabela(celulasWebkit),
    pesos: pesosDasTabelas(celulasFiel),
  };
  const pares = listarPares(RAIZ_TAURI);
  const telas = [];
  const ignorados = [];
  for (const par of pares) {
    let despejoFiel;
    let despejoPorte;
    try {
      despejoFiel = JSON.parse(readFileSync(par.fiel, 'utf8'));
      despejoPorte = JSON.parse(readFileSync(par.porte, 'utf8'));
    } catch { ignorados.push({...par, motivo: 'json inválido'}); continue; }
    if (!despejoFiel || !despejoPorte || !Array.isArray(despejoFiel.linhas) || !Array.isArray(despejoPorte.linhas)) {
      ignorados.push({...par, motivo: 'sem linhas de despejo estrutural'});
      continue;
    }
    const resumo = analisarParDespejos(despejoFiel, despejoPorte, tabelas);
    telas.push({pasta: par.pasta, par: path.relative(path.join(RAIZ_TAURI, par.pasta), par.fiel).replace(/fiel/g, '<lado>'), ...resumo});
  }
  const totais = telas.reduce((acc, t) => ({
    telas: acc.telas + 1,
    totalPareadas: acc.totalPareadas + t.totalPareadas,
    classificadasNormal: acc.classificadasNormal + t.classificadasNormal,
    normalComDh: acc.normalComDh + t.normalComDh,
    normalSemDh: acc.normalSemDh + t.normalSemDh,
    dhNaoZeroTotal: acc.dhNaoZeroTotal + t.dhNaoZeroTotal,
  }), {telas: 0, totalPareadas: 0, classificadasNormal: 0, normalComDh: 0, normalSemDh: 0, dhNaoZeroTotal: 0});
  const relatorio = {data: new Date().toISOString(), totais, telas, ignorados};
  writeFileSync(path.join(SAIDA, 'analise-telas.json'), `${JSON.stringify(relatorio, null, 2)}\n`);
  const linhas = [
    `telas com despejo estrutural: ${totais.telas} (pares ignorados: ${ignorados.length})`,
    `linhas pareadas: ${totais.totalPareadas}; caixas de linha normal puras: ${totais.classificadasNormal}; com dh≠0: ${totais.normalComDh}; sem dh: ${totais.normalSemDh}; qualquer dh≠0: ${totais.dhNaoZeroTotal}`,
    '',
    'pasta\tpar\tpareadas\tnormal\tnormalDhNaoZero\tnormalDhZero\tdhNaoZeroQualquer',
    ...telas.map((t) => `${t.pasta}\t${t.par}\t${t.totalPareadas}\t${t.classificadasNormal}\t${t.normalComDh}\t${t.normalSemDh}\t${t.dhNaoZeroTotal}`),
  ];
  writeFileSync(path.join(SAIDA, 'analise-telas.txt'), `${linhas.join('\n')}\n`);
  console.log(linhas.slice(0, 2).join('\n'));
  console.log(`[analise] ${telas.length} telas; relatório em ${path.join(SAIDA, 'analise-telas.txt')}`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  principal().catch((erro) => {
    console.error(`ERRO analisar-line-height-normal: ${erro instanceof Error ? erro.message : String(erro)}`);
    process.exitCode = 1;
  });
}
