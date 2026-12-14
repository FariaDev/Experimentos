// @ts-check
/* Compara dois despejos estruturais (fiel x porte) e grava o relatório
   textual da varredura; sai 1 com falhas. Bases isoladas diferentes
   entre os lados são apagadas dos textos antes da comparação.
   Uso: node scripts/estrutural-comparar.mjs <fiel.json> <porte.json>
        <relatorio.txt> [baseFiel] [basePorte] */
import {readFileSync, writeFileSync} from 'node:fs';

import {compararEstruturas, filtrarEscopo, normalizarColecao} from './estrutural.mjs';

const [caminhoFiel, caminhoPorte, relatorio, baseFiel = '', basePorte = ''] = process.argv.slice(2);
if (!caminhoFiel || !caminhoPorte || !relatorio) {
  throw new Error('uso: estrutural-comparar.mjs <fiel.json> <porte.json> <relatorio.txt> [baseFiel] [basePorte] (recebido: argumentos insuficientes)');
}
/**
 * @param {string} caminho @returns {{locale: string, linhas: object[]}}
 */
const lerDespejo = (caminho) => JSON.parse(readFileSync(caminho, 'utf8'));
const fiel = lerDespejo(caminhoFiel);
const porte = lerDespejo(caminhoPorte);
const bases = [baseFiel, basePorte].filter(Boolean);
const escopo = process.env.ESTRUTURA_ESCOPO || '';
const resultado = compararEstruturas(
  filtrarEscopo(normalizarColecao(fiel.linhas, bases), escopo),
  filtrarEscopo(normalizarColecao(porte.linhas, bases), escopo),
);
const texto = [
  `fiel: ${caminhoFiel} (locale ${fiel.locale}, ${fiel.linhas.length} linhas)`,
  `porte: ${caminhoPorte} (locale ${porte.locale}, ${porte.linhas.length} linhas)`,
  `falhas: ${resultado.falhas.length}`,
  ...resultado.falhas,
  `avisos de métrica: ${resultado.avisos.length}`,
  ...resultado.avisos,
  '',
].join('\n');
writeFileSync(relatorio, texto);
console.log(`falhas=${resultado.falhas.length} avisos=${resultado.avisos.length} -> ${relatorio}`);
if (resultado.falhas.length) process.exit(1);
