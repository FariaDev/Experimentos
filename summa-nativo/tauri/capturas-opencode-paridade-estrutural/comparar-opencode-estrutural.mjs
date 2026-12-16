// @ts-check
/* Compara os 6 pares estruturais da fatia opencode-paridade-estrutural
   (chip / provedores / modelos × claro / escuro), com escopo na tela ou
   painel de cada estado, e grava os relatórios *-estrutural.txt e o
   resumo.json. Uso: node capturas-opencode-paridade-estrutural/comparar-opencode-estrutural.mjs */
import {existsSync, readdirSync, readFileSync, writeFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

import {compararEstruturas, expandirDespejo, filtrarEscopo, normalizarColecao} from '../scripts/estrutural.mjs';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const TEMAS = ['claro', 'escuro'];
const ESTADOS = [
  {
    estado: 'chip',
    escopo: 'body>main:nth-of-type(1)>aside:nth-of-type(1)>section:nth-of-type(1)>div:nth-of-type(7)',
    arquivoFiel: (/** @type {string} */ tema) => `fiel-${tema}-chip.json`,
    arquivoPorte: (/** @type {string} */ tema) => `porte-${tema}-chip.json`,
  },
  {
    estado: 'provedores',
    escopo: 'body>dialog:nth-of-type(8)>form:nth-of-type(1)>div:nth-of-type(1)>section:nth-of-type(6)>div:nth-of-type(3)',
    arquivoFiel: (/** @type {string} */ tema) => `fiel-${tema}-provedores.json`,
    arquivoPorte: (/** @type {string} */ tema) => `porte-${tema}-provedores.json`,
  },
  {
    estado: 'modelos',
    escopo: 'body>main:nth-of-type(1)>aside:nth-of-type(1)>section:nth-of-type(1)>div:nth-of-type(7)>div:nth-of-type(8)',
    arquivoFiel: (/** @type {string} */ tema) => `fiel-${tema}-modelos-estrutural.json`,
    arquivoPorte: (/** @type {string} */ tema) => `porte-${tema}-modelos.json`,
    recorteVisivel: true,
  },
];

/** Linhas cuja caixa cruza a caixa do popover (a tela que o despejo mostra). @param {Array<Record<string, any>>} linhas @returns {Array<Record<string, any>>} */
function recortarVisivel(linhas) {
  const [dx, dy, dw, dh] = /** @type {number[]} */ (linhas[0]?.rect || [0, 0, 0, 0]);
  return linhas.filter((linha) => {
    const [x, y, w, h] = /** @type {number[]} */ (linha.rect || [0, 0, 0, 0]);
    return x < dx + dw && x + w > dx && y < dy + dh && y + h > dy;
  });
}

/** Bases isoladas anotadas nos metadados da pasta (para virar <BASE>). @returns {string[]} */
function basesDasMetas() {
  const bases = new Set();
  for (const nome of readdirSync(DIR)) {
    if (!/^meta.*\.json$/.test(nome)) continue;
    try {
      const meta = JSON.parse(readFileSync(path.join(DIR, nome), 'utf8'));
      for (const chave of ['base', 'runtime', 'runtimeDir']) {
        if (typeof meta?.[chave] !== 'string' || !meta[chave]) continue;
        bases.add(meta[chave]);
        /* A base mora em <cópia>/meta/iso-...; as cópias de XDG (fiel/porte)
           aparecem nos textos de auth.json e precisam virar <BASE> também. */
        if (chave === 'base') {
          const raizCopia = path.dirname(path.dirname(meta[chave]));
          for (const lado of ['fiel', 'porte', 'master']) bases.add(path.join(raizCopia, lado));
        }
      }
    } catch { /* meta ilegível fica fora */ }
  }
  return [...bases];
}

/** @param {string} arquivo @returns {{width: number, height: number} | null} */
function dimensoesPng(arquivo) {
  if (!existsSync(arquivo)) return null;
  const bytes = readFileSync(arquivo);
  if (bytes.length < 24 || bytes.toString('ascii', 1, 4) !== 'PNG') return null;
  return {width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20)};
}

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

/* Mais longos primeiro: o runtime da base contém o prefixo da base e
   precisa virar <BASE> inteiro antes do prefixo curto. */
const bases = basesDasMetas().sort((a, b) => b.length - a.length);
/** @type {Array<Record<string, any>>} */
const pares = [];
let falhasEscopoTotal = 0;
let caixaEscopoTotal = 0;
let falhasVisiveis = 0;
let caixaVisiveis = 0;

for (const estado of ESTADOS) {
  for (const tema of TEMAS) {
    const nomeFiel = estado.arquivoFiel(tema);
    const nomePorte = estado.arquivoPorte(tema);
    const fiel = JSON.parse(readFileSync(path.join(DIR, nomeFiel), 'utf8'));
    const porte = JSON.parse(readFileSync(path.join(DIR, nomePorte), 'utf8'));
    const normalizadoFiel = normalizarColecao(fiel, bases);
    const normalizadoPorte = normalizarColecao(porte, bases);
    const recorteFiel = filtrarEscopo(normalizadoFiel, estado.escopo);
    const recortePorte = filtrarEscopo(normalizadoPorte, estado.escopo);
    if (recorteFiel.length === 0 || recortePorte.length === 0) {
      throw new Error(`escopo vazio em ${estado.estado}/${tema}: ${estado.escopo} (fiel=${recorteFiel.length}, porte=${recortePorte.length}; esperado subárvore presente nos dois dumps)`);
    }
    const resultado = compararEstruturas(recorteFiel, recortePorte);
    const categorias = contarCategorias(resultado.falhas);
    const recorteVisivel = estado.recorteVisivel === true;
    const visivelFiel = recorteVisivel ? recortarVisivel(recorteFiel) : recorteFiel;
    const visivelPorte = recorteVisivel ? recortarVisivel(recortePorte) : recortePorte;
    const resultadoVisivel = recorteVisivel ? compararEstruturas(visivelFiel, visivelPorte) : resultado;
    const categoriasVisivel = contarCategorias(resultadoVisivel.falhas);
    const relatorio = `${estado.estado}-${tema}-estrutural.txt`;
    const texto = [
      `fiel: ${nomeFiel} (locale ${fiel.locale}, ${fiel.linhas.length} linhas)`,
      `porte: ${nomePorte} (locale ${porte.locale}, ${porte.linhas.length} linhas)`,
      `escopo: ${estado.escopo}`,
      `linhas no escopo: fiel=${recorteFiel.length} porte=${recortePorte.length}`,
      `falhas: ${resultado.falhas.length} (escopo total)`,
      ...resultado.falhas,
      `avisos de métrica: ${resultado.avisos.length}`,
      ...resultado.avisos,
      ...(recorteVisivel ? [
        '',
        `recorte visível (caixa do popover, o que a foto mostra; fora da vista o WebKit/Chromium divergem em content-visibility):`,
        `linhas visíveis: fiel=${visivelFiel.length} porte=${visivelPorte.length}`,
        `falhas visíveis: ${resultadoVisivel.falhas.length} (CAIXA ${categoriasVisivel.CAIXA ?? 0})`,
        ...resultadoVisivel.falhas,
      ] : []),
      '',
    ].join('\n');
    writeFileSync(path.join(DIR, relatorio), texto);
    const pngFiel = `fiel-${tema}-${estado.estado}.png`;
    const pngPorte = `porte-${tema}-${estado.estado}.png`;
    const corpoFiel = normalizadoFiel.find((linha) => linha.caminho === 'body');
    const corpoPorte = normalizadoPorte.find((linha) => linha.caminho === 'body');
    const opcoes = (/** @type {Array<Record<string, any>>} */ linhas) =>
      linhas.filter((linha) => linha.attrs?.role === 'option').length;
    pares.push({
      estado: estado.estado,
      tema,
      escopo: estado.escopo,
      dumps: {fiel: nomeFiel, porte: nomePorte},
      pngs: {
        fiel: {arquivo: pngFiel, dimensoes: dimensoesPng(path.join(DIR, pngFiel))},
        porte: {arquivo: pngPorte, dimensoes: dimensoesPng(path.join(DIR, pngPorte))},
      },
      viewportConteudo: {fiel: corpoFiel?.rect ?? null, porte: corpoPorte?.rect ?? null},
      linhas: {
        fielTotal: expandirDespejo(fiel).linhas.length,
        porteTotal: expandirDespejo(porte).linhas.length,
        fielEscopo: recorteFiel.length,
        porteEscopo: recortePorte.length,
      },
      opcoesDeModelo: estado.estado === 'modelos' ? {fiel: opcoes(recorteFiel), porte: opcoes(recortePorte)} : undefined,
      falhas: resultado.falhas.length,
      falhasPorCategoria: categorias,
      caixaMaior1Px: categorias.CAIXA ?? 0,
      visivel: recorteVisivel ? {
        linhasFiel: visivelFiel.length,
        linhasPorte: visivelPorte.length,
        falhas: resultadoVisivel.falhas.length,
        falhasPorCategoria: categoriasVisivel,
        caixaMaior1Px: categoriasVisivel.CAIXA ?? 0,
      } : null,
      avisosDeMetrica: resultado.avisos.length,
      relatorio,
    });
    falhasEscopoTotal += resultado.falhas.length;
    caixaEscopoTotal += categorias.CAIXA ?? 0;
    falhasVisiveis += resultadoVisivel.falhas.length;
    caixaVisiveis += categoriasVisivel.CAIXA ?? 0;
    console.log(`${estado.estado}/${tema}: ${resultado.falhas.length} falha(s) no escopo (CAIXA ${categorias.CAIXA ?? 0}; ${recorteFiel.length}×${recortePorte.length} linhas; visível ${resultadoVisivel.falhas.length} falha(s), CAIXA ${categoriasVisivel.CAIXA ?? 0}) -> ${relatorio}`);
  }
}

/** @param {string} tema @returns {Record<string, unknown> | null} */
function catalogoFielConnect(tema) {
  const arquivo = path.join(DIR, `fiel-${tema}-modelos.json`);
  const conexao = path.join(DIR, `fiel-${tema}-connect.json`);
  if (!existsSync(arquivo) || !existsSync(conexao)) return null;
  const modelos = JSON.parse(readFileSync(arquivo, 'utf8'));
  return {arquivo: `fiel-${tema}-modelos.json`, count: Array.isArray(modelos) ? modelos.length : 0,
    connect: JSON.parse(readFileSync(conexao, 'utf8'))};
}

const resumo = {
  fatia: 'opencode-paridade-estrutural',
  data: '2026-12-16',
  metodo: 'estrutural-comparar (scripts/estrutural.mjs): texto/attrs/estilo exatos, caixa com tolerância de 1 px; escopo por tela/painel; estados travados',
  basesNormalizadas: bases,
  pares,
  totais: {
    pares: pares.length,
    falhasEscopoTotal,
    caixaMaior1PxEscopoTotal: caixaEscopoTotal,
    falhasVisiveis,
    caixaMaior1PxVisiveis: caixaVisiveis,
  },
  catalogoFielConnect: {claro: catalogoFielConnect('claro'), escuro: catalogoFielConnect('escuro')},
  custoZero: existsSync(path.join(DIR, 'custo-zero-zen.json'))
    ? JSON.parse(readFileSync(path.join(DIR, 'custo-zero-zen.json'), 'utf8'))
    : existsSync(path.join(DIR, 'custo-zero.json'))
      ? JSON.parse(readFileSync(path.join(DIR, 'custo-zero.json'), 'utf8')) : null,
};
writeFileSync(path.join(DIR, 'resumo.json'), `${JSON.stringify(resumo, null, 2)}\n`);
console.log(`resumo.json: ${pares.length} pares; escopo total ${falhasEscopoTotal} falha(s), ${caixaEscopoTotal} CAIXA > 1 px; recorte visível ${falhasVisiveis} falha(s), ${caixaVisiveis} CAIXA > 1 px`);
