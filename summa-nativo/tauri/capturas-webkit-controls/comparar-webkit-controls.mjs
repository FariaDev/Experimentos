// @ts-check
/* Comparador da fatia webkit-controls-css (15/12): recorte por lado com
   re-enraizamento — a subárvore do diálogo tem prefixo de caminho
   diferente nos dois lados (fiel: form filho do body; porte:
   dialog>form), então cada lado é filtrado pelo seu prefixo e o
   prefixo é removido antes de compararEstruturas. Os prefixos vão
   no cabeçalho do relatório. Uso:
   node comparar-webkit-controls.mjs <fiel.json> <porte.json> <relatorio.txt>
        <baseFiel> <basePorte> <prefixoFiel> <prefixoPorte> */
import {readFileSync, writeFileSync} from 'node:fs';
import {compararEstruturas, filtrarEscopo, normalizarColecao} from '../scripts/estrutural.mjs';

const [caminhoFiel, caminhoPorte, relatorio, baseFiel = '', basePorte = '', prefixoFiel = '', prefixoPorte = ''] = process.argv.slice(2);
if (!caminhoFiel || !caminhoPorte || !relatorio) {
  throw new Error('uso: comparar-recaptura.mjs <fiel.json> <porte.json> <relatorio.txt> [baseFiel] [basePorte] [prefixoFiel] [prefixoPorte]');
}
const fiel = JSON.parse(readFileSync(caminhoFiel, 'utf8'));
const porte = JSON.parse(readFileSync(caminhoPorte, 'utf8'));
const bases = [baseFiel, basePorte].filter(Boolean);
/**
 * Remove o prefixo do caminho (a raiz do recorte vira `raiz`).
 * @param {Array<Record<string, unknown>>} linhas @param {string} prefixo
 * @returns {Array<Record<string, unknown>>}
 */
const reenraizar = (linhas, prefixo) => linhas.map((linha) => ({
  ...linha,
  caminho: String(linha.caminho) === prefixo ? 'raiz' : String(linha.caminho).slice(prefixo.length),
}));
const normalFiel = normalizarColecao(fiel, bases);
const normalPorte = normalizarColecao(porte, bases);
const cheio = compararEstruturas(normalFiel, normalPorte);
const recortado = compararEstruturas(
  reenraizar(filtrarEscopo(normalFiel, prefixoFiel), prefixoFiel),
  reenraizar(filtrarEscopo(normalPorte, prefixoPorte), prefixoPorte),
);
/**
 * @param {string[]} falhas @returns {string}
 */
const porClasse = (falhas) => {
  const contagem = {};
  for (const falha of falhas) {
    const classe = falha.split(' ')[0];
    contagem[classe] = (contagem[classe] || 0) + 1;
  }
  return Object.entries(contagem).map(([k, v]) => `${k}=${v}`).join(' ') || '(nenhuma)';
};
const texto = [
  `fiel: ${caminhoFiel} (locale ${fiel.locale}, ${fiel.linhas.length} linhas)`,
  `porte: ${caminhoPorte} (locale ${porte.locale}, ${porte.linhas.length} linhas)`,
  `bases normalizadas: ${baseFiel} | ${basePorte}`,
  `recorte: fiel=${prefixoFiel || '(cheio)'} porte=${prefixoPorte || '(cheio)'} (prefixo removido)`,
  `CHEIO: falhas=${cheio.falhas.length} avisos=${cheio.avisos.length} [${porClasse(cheio.falhas)}]`,
  `RECORTADO: falhas=${recortado.falhas.length} avisos=${recortado.avisos.length} [${porClasse(recortado.falhas)}]`,
  '--- falhas do recorte ---',
  ...recortado.falhas,
  `avisos de métrica do recorte: ${recortado.avisos.length}`,
  ...recortado.avisos,
  '--- falhas do cheio (resumo por classe; lista completa via estrutural-comparar.mjs) ---',
  `classes do cheio: ${porClasse(cheio.falhas)}`,
  '',
].join('\n');
writeFileSync(relatorio, texto);
console.log(`RECORTADO falhas=${recortado.falhas.length} avisos=${recortado.avisos.length} [${porClasse(recortado.falhas)}] | CHEIO falhas=${cheio.falhas.length} [${porClasse(cheio.falhas)}] -> ${relatorio}`);
