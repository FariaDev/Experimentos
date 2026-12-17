// @ts-check
/* Compara dois despejos estruturais (fiel x porte) e grava o relatório
   textual da varredura; sai 1 com falhas. Bases isoladas diferentes
   entre os lados são apagadas dos textos antes da comparação.
   Antes de comparar, exige o metadado do estado travado do par: os dois
   hashes têm de ser iguais ao hash declarado; senão recusa e FALHA sem
   gerar o relatório (RESULTADO). O relatório imprime o estado e o hash
   para o [x] citar.
   Uso: node scripts/estrutural-comparar.mjs <fiel.json> <porte.json>
        <relatorio.txt> [baseFiel] [basePorte] <estado.json> */
import {existsSync, readFileSync, writeFileSync} from 'node:fs';

import {compararEstruturas, filtrarEscopo, normalizarColecao} from './estrutural.mjs';

const [caminhoFiel, caminhoPorte, relatorio, baseFiel = '', basePorte = '', caminhoEstadoArg = ''] =
  process.argv.slice(2);
if (!caminhoFiel || !caminhoPorte || !relatorio) {
  throw new Error('uso: estrutural-comparar.mjs <fiel.json> <porte.json> <relatorio.txt> [baseFiel] [basePorte] <estado.json> (recebido: argumentos insuficientes)');
}

function recusarEstado(mensagem) {
  console.error(`ERRO_ESTADO_TRAVADO: ${mensagem}`);
  process.exit(1);
}

function validarEstadoTravado(caminhoEstado) {
  if (!caminhoEstado) {
    recusarEstado('metadados do estado travado ausentes (recebido: ausente; esperado caminho JSON {estado, hashDeclarado, hashFiel, hashPorte, valido})');
  }
  if (!existsSync(caminhoEstado)) {
    recusarEstado(`metadados do estado travado não achados em ${caminhoEstado} (recebido: ausente; esperado JSON {estado, hashDeclarado, hashFiel, hashPorte, valido})`);
  }
  let meta;
  try {
    meta = JSON.parse(readFileSync(caminhoEstado, 'utf8'));
  } catch (erro) {
    recusarEstado(`metadados do estado travado ilegíveis em ${caminhoEstado}: ${erro instanceof Error ? erro.message : String(erro)}`);
  }
  const {estado, hashDeclarado, hashFiel, hashPorte, valido, divergenciaBoot} = meta || {};
  if (valido !== true || !hashDeclarado || hashFiel !== hashDeclarado || hashPorte !== hashDeclarado) {
    recusarEstado(
      `estado=${JSON.stringify(estado)} hashDeclarado=${JSON.stringify(hashDeclarado)} `
      + `hashFiel=${JSON.stringify(hashFiel)} hashPorte=${JSON.stringify(hashPorte)} valido=${JSON.stringify(valido)}`
      + `${Array.isArray(divergenciaBoot) && divergenciaBoot.length ? ` camposDeBoot=${JSON.stringify(divergenciaBoot)}` : ''}; `
      + 'esperado hashFiel === hashPorte === hashDeclarado com valido=true',
    );
  }
  return {estado, hashDeclarado, hashFiel, hashPorte};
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
  `avisos de métrica: ${resultado.avisos.length}`,
  ...resultado.avisos,
  '',
].join('\n');
writeFileSync(relatorio, texto);
console.log(`estado=${metadado.estado} hashEstado=${metadado.hashDeclarado} falhas=${resultado.falhas.length} avisos=${resultado.avisos.length} -> ${relatorio}`);
if (resultado.falhas.length) process.exit(1);
