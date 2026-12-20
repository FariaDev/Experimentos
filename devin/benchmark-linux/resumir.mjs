import {readFileSync} from 'node:fs';
import {passos} from './telas.mjs';

const arquivo = process.argv[2];
if (!arquivo) throw new Error('Uso: node resumir.mjs <amostras.jsonl>');
const dados = readFileSync(arquivo, 'utf8').trim().split('\n').map((linha) => JSON.parse(linha));

function estatistica(amostras) {
  const x = [...amostras].sort((a, b) => a - b);
  if (!x.length || x.some((valor) => !Number.isFinite(valor) || valor <= 0)) {
    throw new Error('Amostras ausentes ou inválidas');
  }
  return {n: x.length, mediana: (x[Math.floor((x.length - 1) / 2)] + x[Math.floor(x.length / 2)]) / 2,
    p90: x[Math.ceil(x.length * 0.90) - 1], min: x[0], max: x.at(-1)};
}

const medidas = (amostras, campos) => Object.fromEntries(
  campos.map((campo) => [campo, estatistica(amostras.map((linha) => linha[campo]))]),
);
const resumo = {};
for (const app of [...new Set(dados.map((linha) => linha.app))]) {
  const {frio, morno} = Object.groupBy(dados.filter((linha) => linha.app === app), (linha) => linha.condicao);
  if (frio.length !== morno.length || frio.length < 10 || frio.some((linha) => linha.paginas.residentes !== 0)
    || !frio.every((linha, i) => linha.rodada === i + 1 && morno[i].rodada === i + 1)) {
    throw new Error(`Pares frio/morno ausentes ou inválidos: ${app}`);
  }
  resumo[app] = {
    viewport: `${frio[0].largura}x${frio[0].altura} @${frio[0].escala}`,
    frio: medidas(frio, ['interativoMs', 'pinturaMs']),
    morno: medidas(morno, ['interativoMs', 'pinturaMs']),
    memoriaMesa: medidas(morno.map((linha) => linha.memoriaMesa), ['rssKiB', 'pssKiB']),
    memoriaAposVisitas: medidas(morno.map((linha) => linha.memoriaAposVisitas), ['rssKiB', 'pssKiB']),
    telas: Object.fromEntries(passos.map(([origem, destino]) => [
      `${origem} → ${destino}`,
      estatistica(morno.map((linha) => linha.passos.find((p) => p.origem === origem && p.destino === destino)?.ms)),
    ])),
  };
}
console.log(JSON.stringify(resumo, null, 2));
