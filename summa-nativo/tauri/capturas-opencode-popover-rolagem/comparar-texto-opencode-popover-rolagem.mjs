// @ts-check
/* Compara o corte de texto das linhas visíveis do popover de modelos (fiel ×
   porte, 5 posições × 2 temas): por linha do modelo, confere texto, número de
   linhas renderizadas e se há elipse no nome e na nota (medidos via
   Range.getClientRects/overflow pela mesma função nos dois lados). Grava
   texto-resumo.json e tabela-corte-texto.md. Uso:
   node capturas-opencode-popover-rolagem/comparar-texto-opencode-popover-rolagem.mjs \
     [--fiel-dir <dir>] [--porte-dir <dir>] [--saida-dir <dir>]
   Padrão: o próprio diretório do script. */
import {existsSync, readFileSync, writeFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

import {POSICOES_ROLAGEM, TEMAS_ROLAGEM} from '../scripts/modelos-rolagem.mjs';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const argv = process.argv.slice(2);
/** @param {string} nome @param {string} padrao @returns {string} */
const valor = (nome, padrao) => (argv.includes(nome) ? path.resolve(argv[argv.indexOf(nome) + 1]) : padrao);
const fielDir = valor('--fiel-dir', DIR);
const porteDir = valor('--porte-dir', DIR);
const saidaDir = valor('--saida-dir', DIR);

/** @param {string} arquivo @returns {any} */
function lerJson(arquivo) {
  if (!existsSync(arquivo)) throw new Error(`medição de texto ausente: ${arquivo}; esperado JSON de medirTextoLinhasModelos`);
  return JSON.parse(readFileSync(arquivo, 'utf8'));
}

/** @param {any} parte @returns {string} */
function assinatura(parte) {
  if (!parte) return 'ausente';
  return `${parte.linhasRenderizadas}l/${parte.elipse ? 'elipse' : 'sem-elipse'}`;
}

/** @param {any} parteFiel @param {any} partePorte @returns {boolean} */
function parteIgual(parteFiel, partePorte) {
  if (!parteFiel && !partePorte) return true;
  if (!parteFiel || !partePorte) return false;
  return String(parteFiel.texto || '') === String(partePorte.texto || '')
    && Number(parteFiel.linhasRenderizadas) === Number(partePorte.linhasRenderizadas)
    && Boolean(parteFiel.elipse) === Boolean(partePorte.elipse);
}

/** @param {Array<any>} linhas @returns {Record<string, number>} */
function contarNotaLinhas(linhas) {
  /** @type {Record<string, number>} */
  const contagem = {};
  for (const linha of linhas) {
    const chave = String(linha?.nota?.linhasRenderizadas ?? 'sem-nota');
    contagem[chave] = (contagem[chave] ?? 0) + 1;
  }
  return contagem;
}

/** @type {Array<any>} */
const pares = [];
/** @type {string[]} */
const detalhes = [];
let totalDivergencias = 0;

for (const tema of TEMAS_ROLAGEM) {
  for (const posicao of POSICOES_ROLAGEM) {
    const fiel = lerJson(path.join(fielDir, `texto-fiel-${tema}-${posicao.nome}.json`));
    const porte = lerJson(path.join(porteDir, `texto-porte-${tema}-${posicao.nome}.json`));
    const linhasFiel = Array.isArray(fiel?.linhas) ? fiel.linhas : [];
    const linhasPorte = Array.isArray(porte?.linhas) ? porte.linhas : [];
    const total = Math.max(linhasFiel.length, linhasPorte.length);
    /** @type {Array<any>} */
    const linhas = [];
    let divergencias = 0;
    for (let i = 0; i < total; i++) {
      const f = linhasFiel[i] || null;
      const p = linhasPorte[i] || null;
      const nomeIgual = !!f && !!p && parteIgual(f.nome, p.nome);
      const notaIgual = !!f && !!p && parteIgual(f.nota, p.nota);
      const identidadeIgual = !!f && !!p && String(f.id || '') === String(p.id || '')
        && String(f.key || '') === String(p.key || '');
      const tituloIgual = !!f && !!p && String(f.titulo || '') === String(p.titulo || '');
      const corteIgual = nomeIgual && notaIgual && identidadeIgual;
      if (!corteIgual) divergencias += 1;
      linhas.push({
        indice: i,
        id: f?.id ?? p?.id ?? null,
        key: f?.key ?? p?.key ?? null,
        tituloIgual,
        corteIgual,
        nome: {fiel: assinatura(f?.nome), porte: assinatura(p?.nome), igual: nomeIgual},
        nota: {fiel: assinatura(f?.nota), porte: assinatura(p?.nota), igual: notaIgual},
        textoFiel: {nome: f?.nome?.texto ?? null, nota: f?.nota?.texto ?? null},
        textoPorte: {nome: p?.nome?.texto ?? null, nota: p?.nota?.texto ?? null},
      });
    }
    totalDivergencias += divergencias;
    const resumo = {
      tema,
      posicao: posicao.nome,
      linhasVisiveisFiel: linhasFiel.length,
      linhasVisiveisPorte: linhasPorte.length,
      nomeComElipseFiel: linhasFiel.filter((l) => l?.nome?.elipse).length,
      nomeComElipsePorte: linhasPorte.filter((l) => l?.nome?.elipse).length,
      nomeForaDeUmaLinhaFiel: linhasFiel.filter((l) => Number(l?.nome?.linhasRenderizadas) !== 1).length,
      nomeForaDeUmaLinhaPorte: linhasPorte.filter((l) => Number(l?.nome?.linhasRenderizadas) !== 1).length,
      notaUmaLinhaFiel: linhasFiel.filter((l) => l?.nota?.linhasRenderizadas === 1).length,
      notaDuasLinhasFiel: linhasFiel.filter((l) => l?.nota?.linhasRenderizadas === 2).length,
      notaComElipseFiel: linhasFiel.filter((l) => l?.nota?.elipse).length,
      notaComElipsePorte: linhasPorte.filter((l) => l?.nota?.elipse).length,
      notasPorLinhasFiel: contarNotaLinhas(linhasFiel),
      notasPorLinhasPorte: contarNotaLinhas(linhasPorte),
      titulosIguais: linhas.every((l) => l.tituloIgual),
      divergenciasCorte: divergencias,
      linhas,
    };
    pares.push(resumo);
    console.log(`${tema}/${posicao.nome}: visíveis fiel=${resumo.linhasVisiveisFiel} porte=${resumo.linhasVisiveisPorte}; divergências de corte=${divergencias}; elipses nome fiel=${resumo.nomeComElipseFiel} porte=${resumo.nomeComElipsePorte}; nota elipse fiel=${resumo.notaComElipseFiel} porte=${resumo.notaComElipsePorte}; títulos iguais=${resumo.titulosIguais}`);
    for (const linha of linhas) {
      detalhes.push(`| ${tema} | ${posicao.nome} | ${linha.indice} | \`${String(linha.key || '').replace(/\|/g, '\\|')}\` | ${linha.nome.fiel} | ${linha.nome.porte} | ${linha.nota.fiel} | ${linha.nota.porte} | ${linha.corteIgual ? 'sim' : 'NÃO'} |`);
    }
  }
}

const resumoFinal = {
  fatia: 'opencode-popover-rolagem',
  rodada: 'r3',
  metodo: 'medirTextoLinhasModelos (Range.getClientRects + overflow/elipse) nas linhas visíveis do listbox em cada posição/tema',
  pares,
  totais: {
    posicoes: pares.length,
    divergenciasCorte: totalDivergencias,
    posicoesComDivergencia: pares.filter((p) => p.divergenciasCorte > 0).length,
    posicoesComTituloDiferente: pares.filter((p) => !p.titulosIguais).length,
  },
};
writeFileSync(path.join(saidaDir, 'texto-resumo.json'), `${JSON.stringify(resumoFinal, null, 2)}\n`);

const tabela = [
  '# Corte de texto do popover de modelos — fiel × porte (rodada 3)',
  '',
  'Medido no DOM vivo de cada captura pela mesma função (`medirTextoLinhasModelos`):',
  'por linha visível do listbox, `Range.getClientRects` dá o número de linhas',
  'renderizadas e o overflow/`-webkit-line-clamp` dá a presença de elipse, no nome',
  'e na nota. `1l/elipse` = uma linha renderizada com elipse; `2l/sem-elipse` =',
  'duas linhas sem corte. O `display` computado da nota (`flow-root` × `-webkit-box`)',
  'não entra no critério: o que se compara é o corte visível.',
  '',
  '## Resumo por posição e tema',
  '',
  '| Tema | Posição | Visíveis (fiel/porte) | Nome 1 linha (fiel/porte) | Nome com elipse (fiel/porte) | Nota 1 linha (fiel) | Nota 2 linhas (fiel) | Nota com elipse (fiel/porte) | Títulos iguais | Divergências de corte |',
  '|---|---|---|---|---|---|---|---|---|---|',
  ...pares.map((p) => `| ${p.tema} | ${p.posicao} | ${p.linhasVisiveisFiel}/${p.linhasVisiveisPorte} | ${p.linhasVisiveisFiel - p.nomeForaDeUmaLinhaFiel}/${p.linhasVisiveisPorte - p.nomeForaDeUmaLinhaPorte} | ${p.nomeComElipseFiel}/${p.nomeComElipsePorte} | ${p.notaUmaLinhaFiel} | ${p.notaDuasLinhasFiel} | ${p.notaComElipseFiel}/${p.notaComElipsePorte} | ${p.titulosIguais ? 'sim' : 'NÃO'} | ${p.divergenciasCorte} |`),
  '',
  `Totais: ${pares.length} posições; divergências de corte **${totalDivergencias}**; posições com título diferente **${resumoFinal.totais.posicoesComTituloDiferente}**.`,
  '',
  '## Por linha do modelo',
  '',
  '| Tema | Posição | # | Chave | Nome fiel | Nome porte | Nota fiel | Nota porte | Corte igual |',
  '|---|---|---|---|---|---|---|---|---|',
  ...detalhes,
  '',
].join('\n');
writeFileSync(path.join(saidaDir, 'tabela-corte-texto.md'), tabela);
console.log(`texto-resumo.json: ${pares.length} posições; divergências de corte=${totalDivergencias}; posições com título diferente=${resumoFinal.totais.posicoesComTituloDiferente}`);
if (totalDivergencias > 0) process.exit(1);
