// @ts-check
/* Compara os pares de rolagem do popover de modelos (fiel × porte, claro ×
   escuro, nas 5 posições: topo/y1200/y2400/y3600/fim) e grava os relatórios
   e o resumo.json. O escopo é o diálogo do popover; o recorte visível é a
   caixa do listbox (o que está desenhado em cada posição). Também confronta
   as métricas de scrollTop/scrollHeight/clientHeight e o fim da lista. Uso:
   node capturas-opencode-popover-rolagem/comparar-opencode-popover-rolagem.mjs \
     [--fiel-dir <dir>] [--porte-dir <dir>] [--saida-dir <dir>]
   Padrão: o próprio diretório do script para os três. */
import {existsSync, readdirSync, readFileSync, writeFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

import {compararEstruturas, normalizarColecao, filtrarEscopo} from '../scripts/estrutural.mjs';
import {
  POSICOES_ROLAGEM, TEMAS_ROLAGEM, caixaDoListbox, caminhoDoPopover,
  linhasNaCaixa, caixasDasLinhas,
} from '../scripts/modelos-rolagem.mjs';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const argv = process.argv.slice(2);
/** @param {string} nome @param {string} padrao @returns {string} */
const valor = (nome, padrao) => (argv.includes(nome) ? path.resolve(argv[argv.indexOf(nome) + 1]) : padrao);
const fielDir = valor('--fiel-dir', DIR);
const porteDir = valor('--porte-dir', DIR);
const saidaDir = valor('--saida-dir', DIR);

/** @param {Array<Record<string, any>>} linhas @returns {Record<string, number>} */
function contarCategorias(linhas) {
  /** @type {Record<string, number>} */
  const contagem = {};
  for (const linha of linhas) {
    const categoria = String(linha).split(' ')[0];
    contagem[categoria] = (contagem[categoria] ?? 0) + 1;
  }
  return contagem;
}

/** @param {string[]} dirs @returns {string[]} */
function basesDasMetas(dirs) {
  const bases = new Set();
  for (const dir of dirs) {
    if (!existsSync(dir)) continue;
    for (const nome of readdirSync(dir)) {
      if (!/^meta.*\.json$/.test(nome)) continue;
      try {
        const meta = JSON.parse(readFileSync(path.join(dir, nome), 'utf8'));
        for (const chave of ['base', 'runtime', 'runtimeDir', 'xdgData', 'xdgConfig']) {
          if (typeof meta?.[chave] === 'string' && meta[chave]) bases.add(meta[chave]);
        }
      } catch { /* meta ilegível fica fora */ }
    }
  }
  return [...bases].sort((a, b) => b.length - a.length);
}

/** @param {string} arquivo @returns {Array<Record<string, any>>} */
function lerMetricas(arquivo) {
  if (!existsSync(arquivo)) throw new Error(`métricas ausentes: ${arquivo}; esperado JSON com as posições medidas`);
  const lido = JSON.parse(readFileSync(arquivo, 'utf8'));
  if (!Array.isArray(lido)) throw new Error(`métricas inválidas em ${arquivo}: esperado array de posições`);
  return lido;
}

/** @param {number[]} a @param {number[]} b @param {number} [tol] @returns {boolean} */
function rectsIguais(a, b, tol = 1) {
  return Array.isArray(a) && Array.isArray(b) && a.length === b.length
    && a.every((n, i) => Math.abs(Number(n) - Number(b[i])) <= tol);
}

const bases = basesDasMetas([fielDir, porteDir, saidaDir]);
/** @type {Array<Record<string, any>>} */
const pares = [];
let falhasEscopoTotal = 0;
let caixaEscopoTotal = 0;
let falhasVisiveis = 0;
let caixaVisiveis = 0;
let alturaDiferente = 0;
let fimDiferente = 0;

for (const tema of TEMAS_ROLAGEM) {
  const metricasFiel = lerMetricas(path.join(fielDir, `metricas-fiel-${tema}.json`));
  const metricasPorte = lerMetricas(path.join(porteDir, `metricas-porte-${tema}.json`));
  for (const posicao of POSICOES_ROLAGEM) {
    const nomeFiel = `fiel-${tema}-rolagem-${posicao.nome}.json`;
    const nomePorte = `porte-${tema}-rolagem-${posicao.nome}.json`;
    const fiel = JSON.parse(readFileSync(path.join(fielDir, nomeFiel), 'utf8'));
    const porte = JSON.parse(readFileSync(path.join(porteDir, nomePorte), 'utf8'));
    const normalizadoFiel = normalizarColecao(fiel, bases);
    const normalizadoPorte = normalizarColecao(porte, bases);
    const escopo = caminhoDoPopover(normalizadoFiel);
    if (!escopo) throw new Error(`popover de modelos ausente no despejo fiel ${nomeFiel}; esperado role=dialog aria-label="Modelo e esforço"`);
    if (caminhoDoPopover(normalizadoPorte) !== escopo) {
      throw new Error(`popover de modelos com caminho diferente no porte ${nomePorte}: recebido ${JSON.stringify(caminhoDoPopover(normalizadoPorte))}; esperado ${JSON.stringify(escopo)}`);
    }
    const recorteFiel = filtrarEscopo(normalizadoFiel, escopo);
    const recortePorte = filtrarEscopo(normalizadoPorte, escopo);
    if (recorteFiel.length === 0 || recortePorte.length === 0) {
      throw new Error(`escopo vazio em ${tema}/${posicao.nome}: fiel=${recorteFiel.length}, porte=${recortePorte.length}`);
    }
    const caixaFiel = caixaDoListbox(normalizadoFiel);
    if (!caixaFiel) throw new Error(`listbox ausente no despejo fiel ${nomeFiel}`);
    const resultadoTotal = compararEstruturas(recorteFiel, recortePorte);
    const categoriasTotal = contarCategorias(resultadoTotal.falhas);
    /* O contêiner role=group abrange também as linhas fora da vista e o
       Chromium só estende a caixa dele depois de materializar os filhos; o
       visível do grupo são o título e as linhas, conferidos linha a linha. */
    const semGrupo = (/** @type {Array<Record<string, any>>} */ linhas) =>
      linhas.filter((linha) => linha?.attrs?.role !== 'group');
    const visivelFiel = semGrupo(linhasNaCaixa(recorteFiel, caixaFiel));
    const visivelPorte = semGrupo(linhasNaCaixa(recortePorte, caixaFiel));
    const resultadoVisivel = compararEstruturas(visivelFiel, visivelPorte);
    const categoriasVisivel = contarCategorias(resultadoVisivel.falhas);
    const mFiel = metricasFiel.find((m) => m?.posicao === posicao.nome);
    const mPorte = metricasPorte.find((m) => m?.posicao === posicao.nome);
    if (!mFiel || !mPorte) {
      throw new Error(`métricas sem a posição ${posicao.nome} em ${tema}: fiel=${mFiel ? 'ok' : 'ausente'}, porte=${mPorte ? 'ok' : 'ausente'}`);
    }
    const opcoesFiel = caixasDasLinhas(recorteFiel);
    const opcoesPorte = caixasDasLinhas(recortePorte);
    const ultimaFiel = opcoesFiel.at(-1)?.rect ?? null;
    const ultimaPorte = opcoesPorte.at(-1)?.rect ?? null;
    const mesmaAlturaRolavel = mFiel.scrollHeight === mPorte.scrollHeight;
    const mesmasOpcoes = opcoesFiel.length === opcoesPorte.length;
    const mesmoFim = posicao.nome !== 'fim' ? null : {
      scrollTopIgual: mFiel.scrollTop === mPorte.scrollTop,
      maxScrollTopIgual: mFiel.maxScrollTop === mPorte.maxScrollTop,
      ultimaLinhaIgual: rectsIguais(ultimaFiel, ultimaPorte),
      fiel: {scrollTop: mFiel.scrollTop, maxScrollTop: mFiel.maxScrollTop, ultimaLinha: ultimaFiel},
      porte: {scrollTop: mPorte.scrollTop, maxScrollTop: mPorte.maxScrollTop, ultimaLinha: ultimaPorte},
    };
    const fimOk = mesmoFim
      ? mesmoFim.scrollTopIgual && mesmoFim.maxScrollTopIgual && mesmoFim.ultimaLinhaIgual
      : null;
    if (!mesmaAlturaRolavel) alturaDiferente += 1;
    if (mesmoFim && !fimOk) fimDiferente += 1;
    const relatorio = `rolagem-${posicao.nome}-${tema}-estrutural.txt`;
    const texto = [
      `fiel: ${nomeFiel} (locale ${fiel.locale}, ${fiel.linhas.length} linhas)`,
      `porte: ${nomePorte} (locale ${porte.locale}, ${porte.linhas.length} linhas)`,
      `posicao: ${posicao.nome} (alvo ${posicao.alvo === null ? 'fim=scrollHeight' : posicao.alvo})`,
      `escopo: ${escopo}`,
      `caixa da lista (fiel): ${JSON.stringify(caixaFiel)}`,
      `metricas fiel: scrollTop=${mFiel.scrollTop} scrollHeight=${mFiel.scrollHeight} clientHeight=${mFiel.clientHeight} maxScrollTop=${mFiel.maxScrollTop} linhas=${mFiel.linhas} visiveis=${mFiel.visiveis} foco=${mFiel.foco} fv=${mFiel.focoVisivel} buscaFocada=${mFiel.buscaFocada}`,
      `metricas porte: scrollTop=${mPorte.scrollTop} scrollHeight=${mPorte.scrollHeight} clientHeight=${mPorte.clientHeight} maxScrollTop=${mPorte.maxScrollTop} linhas=${mPorte.linhas} visiveis=${mPorte.visiveis} foco=${mPorte.foco} fv=${mPorte.focoVisivel} buscaFocada=${mPorte.buscaFocada}`,
      `altura rolavel igual: ${mesmaAlturaRolavel ? 'sim' : 'NAO'} (fiel=${mFiel.scrollHeight} porte=${mPorte.scrollHeight})`,
      `opcoes: fiel=${opcoesFiel.length} porte=${opcoesPorte.length}`,
      `linhas no escopo: fiel=${recorteFiel.length} porte=${recortePorte.length}`,
      `falhas: ${resultadoTotal.falhas.length} (escopo total; CAIXA ${categoriasTotal.CAIXA ?? 0})`,
      ...resultadoTotal.falhas,
      `avisos de metrica: ${resultadoTotal.avisos.length}`,
      ...resultadoTotal.avisos,
      '',
      `recorte visivel (caixa do listbox, o que a foto mostra):`,
      `linhas visiveis: fiel=${visivelFiel.length} porte=${visivelPorte.length}`,
      `falhas visiveis: ${resultadoVisivel.falhas.length} (CAIXA ${categoriasVisivel.CAIXA ?? 0})`,
      ...resultadoVisivel.falhas,
      ...(mesmoFim ? [
        '',
        `fim: scrollTop igual=${mesmoFim.scrollTopIgual} maxScrollTop igual=${mesmoFim.maxScrollTopIgual} ultimaLinha igual=${mesmoFim.ultimaLinhaIgual}`,
        `fim fiel: scrollTop=${mesmoFim.fiel.scrollTop} max=${mesmoFim.fiel.maxScrollTop} ultimaLinha=${JSON.stringify(mesmoFim.fiel.ultimaLinha)}`,
        `fim porte: scrollTop=${mesmoFim.porte.scrollTop} max=${mesmoFim.porte.maxScrollTop} ultimaLinha=${JSON.stringify(mesmoFim.porte.ultimaLinha)}`,
      ] : []),
      '',
    ].join('\n');
    writeFileSync(path.join(saidaDir, relatorio), texto);
    pares.push({
      tema,
      posicao: posicao.nome,
      alvo: posicao.alvo,
      escopo,
      caixaLista: caixaFiel,
      dumps: {fiel: nomeFiel, porte: nomePorte},
      metricas: {
        fiel: mFiel,
        porte: mPorte,
        mesmaAlturaRolavel,
        mesmasOpcoes,
        fim: mesmoFim,
        fimOk,
      },
      linhas: {
        fielEscopo: recorteFiel.length,
        porteEscopo: recortePorte.length,
        fielVisiveis: visivelFiel.length,
        porteVisiveis: visivelPorte.length,
        opcoesFiel: opcoesFiel.length,
        opcoesPorte: opcoesPorte.length,
        ultimaLinhaFiel: ultimaFiel,
        ultimaLinhaPorte: ultimaPorte,
      },
      falhas: resultadoTotal.falhas.length,
      falhasPorCategoria: categoriasTotal,
      caixaMaior1Px: categoriasTotal.CAIXA ?? 0,
      visivel: {
        linhasFiel: visivelFiel.length,
        linhasPorte: visivelPorte.length,
        falhas: resultadoVisivel.falhas.length,
        falhasPorCategoria: categoriasVisivel,
        caixaMaior1Px: categoriasVisivel.CAIXA ?? 0,
      },
      avisosDeMetrica: resultadoTotal.avisos.length,
      relatorio,
    });
    falhasEscopoTotal += resultadoTotal.falhas.length;
    caixaEscopoTotal += categoriasTotal.CAIXA ?? 0;
    falhasVisiveis += resultadoVisivel.falhas.length;
    caixaVisiveis += categoriasVisivel.CAIXA ?? 0;
    console.log(`${tema}/${posicao.nome}: escopo ${resultadoTotal.falhas.length} falha(s) CAIXA ${categoriasTotal.CAIXA ?? 0}; visivel ${resultadoVisivel.falhas.length} falha(s) CAIXA ${categoriasVisivel.CAIXA ?? 0}; scrollHeight fiel=${mFiel.scrollHeight} porte=${mPorte.scrollHeight}${mesmoFim ? `; fimOk=${fimOk}` : ''} -> ${relatorio}`);
  }
}

const resumo = {
  fatia: 'opencode-popover-rolagem',
  data: '2026-12-16',
  metodo: 'estrutural-comparar (scripts/estrutural.mjs) por posição de rolagem; texto/attrs/estilo exatos, caixa com tolerância de 1 px; escopo no diálogo do popover de modelos; recorte visível na caixa do listbox',
  basesNormalizadas: bases,
  pares,
  totais: {
    pares: pares.length,
    falhasEscopoTotal,
    caixaMaior1PxEscopoTotal: caixaEscopoTotal,
    falhasVisiveis,
    caixaMaior1PxVisiveis: caixaVisiveis,
    posicoesComAlturaRolavelDiferente: alturaDiferente,
    posicoesComFimDiferente: fimDiferente,
  },
};
writeFileSync(path.join(saidaDir, 'resumo.json'), `${JSON.stringify(resumo, null, 2)}\n`);
console.log(`resumo.json: ${pares.length} posições; escopo total ${falhasEscopoTotal} falha(s), ${caixaEscopoTotal} CAIXA; recorte visível ${falhasVisiveis} falha(s), ${caixaVisiveis} CAIXA; altura diferente em ${alturaDiferente}; fim diferente em ${fimDiferente}`);
