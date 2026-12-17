// @ts-check
/* Compara dois despejos estruturais (fiel x porte) e grava o relatório
   textual da varredura; sai 1 com falhas. Bases isoladas diferentes
   entre os lados são apagadas dos textos antes da comparação.
   Antes de comparar, exige o metadado do estado travado do par: os dois
   hashes têm de ser iguais ao hash declarado; senão recusa e FALHA sem
   gerar o relatório (RESULTADO). O relatório imprime o estado e o hash
   para o [x] citar. As relações de alinhamento (módulo puro
   `estrutural-alinhamento.mjs`) entram como falhas ALINHAMENTO no
   relatório e no veredito; `--json` imprime o resumo JSON com a lista
   `alinhamento`.
   Uso: node scripts/estrutural-comparar.mjs <fiel.json> <porte.json>
        <relatorio.txt> [baseFiel] [basePorte] <estado.json> [--json] */
import {readFileSync, writeFileSync} from 'node:fs';

import {validarMetadadoPar} from './estado-par-captura.mjs';
import {compararEstruturas, filtrarEscopo, normalizarColecao} from './estrutural.mjs';

const argumentos = process.argv.slice(2);
const json = argumentos.includes('--json');
const [caminhoFiel, caminhoPorte, relatorio, baseFiel = '', basePorte = '', caminhoEstadoArg = ''] =
  argumentos.filter((arg) => arg !== '--json');
if (!caminhoFiel || !caminhoPorte || !relatorio) {
  throw new Error('uso: estrutural-comparar.mjs <fiel.json> <porte.json> <relatorio.txt> [baseFiel] [basePorte] <estado.json> [--json] (recebido: argumentos insuficientes)');
}

function validarEstadoTravado(caminhoEstado) {
  const validado = validarMetadadoPar(caminhoEstado);
  if (!validado.ok) {
    console.error(`ERRO_ESTADO_TRAVADO: ${validado.mensagem}`);
    process.exit(1);
  }
  return {estado: validado.estado, hashDeclarado: validado.hashDeclarado, hashFiel: validado.hashFiel, hashPorte: validado.hashPorte};
}

const caminhoEstado = caminhoEstadoArg || process.env.ESTADO_PAR_METADADOS || '';
const metadado = validarEstadoTravado(caminhoEstado);

/**
 * @param {string} caminho @returns {{locale: string, linhas: object[]}}
 */
const lerDespejo = (caminho) => JSON.parse(readFileSync(caminho, 'utf8'));
const fiel = lerDespejo(caminhoFiel);
const porte = lerDespejo(caminhoPorte);
const bases = [baseFiel, basePorte].filter(Boolean);
const escopo = process.env.ESTRUTURA_ESCOPO || '';
const resultado = compararEstruturas(
  filtrarEscopo(normalizarColecao(fiel, bases), escopo),
  filtrarEscopo(normalizarColecao(porte, bases), escopo),
);
const texto = [
  `estado: ${metadado.estado}`,
  `hashEstado: ${metadado.hashDeclarado}`,
  `hashFiel: ${metadado.hashFiel}`,
  `hashPorte: ${metadado.hashPorte}`,
  `fiel: ${caminhoFiel} (locale ${fiel.locale}, ${fiel.linhas.length} linhas)`,
  `porte: ${caminhoPorte} (locale ${porte.locale}, ${porte.linhas.length} linhas)`,
  `falhas: ${resultado.falhas.length}`,
  ...resultado.falhas,
  `alinhamento: ${resultado.alinhamento.length}`,
  `avisos de métrica: ${resultado.avisos.length}`,
  ...resultado.avisos,
  '',
].join('\n');
writeFileSync(relatorio, texto);
if (json) {
  console.log(JSON.stringify({
    estado: metadado.estado,
    hashEstado: metadado.hashDeclarado,
    hashFiel: metadado.hashFiel,
    hashPorte: metadado.hashPorte,
    fiel: {arquivo: caminhoFiel, locale: fiel.locale, linhas: fiel.linhas.length},
    porte: {arquivo: caminhoPorte, locale: porte.locale, linhas: porte.linhas.length},
    falhas: resultado.falhas,
    alinhamento: resultado.alinhamento,
    avisos: resultado.avisos,
    totalFalhas: resultado.falhas.length,
    totalAlinhamento: resultado.alinhamento.length,
    totalAvisos: resultado.avisos.length,
    relatorio,
  }, null, 2));
} else {
  console.log(`estado=${metadado.estado} hashEstado=${metadado.hashDeclarado} falhas=${resultado.falhas.length} alinhamento=${resultado.alinhamento.length} avisos=${resultado.avisos.length} -> ${relatorio}`);
}
if (resultado.falhas.length) process.exit(1);
