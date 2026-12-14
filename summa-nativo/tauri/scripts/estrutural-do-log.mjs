// @ts-check
/* Decodifica o despejo estrutural do porte. Canal principal: o
   `sonda-estrutura.kept.json` das construções guardadas (um item com o
   JSON inteiro em base64). Reserva: linhas base64 indexadas no
   desk.log (com o `desk.log.1` da rotação antes). Uso:
   node scripts/estrutural-do-log.mjs <kept.json|desk.log> <saida.json> */
import {existsSync, readFileSync, writeFileSync} from 'node:fs';

const [caminhoLog, saida] = process.argv.slice(2);
if (!caminhoLog || !saida) {
  throw new Error('uso: estrutural-do-log.mjs <desk.log> <saida.json> (recebido: sem <desk.log> e/ou <saida.json>)');
}
/* O desk.log rotaciona durante despejos grandes: o começo fica no
   `desk.log.1` (mais antigo) e a cauda no `desk.log`. */
/**
 * Trava de estado: sem locale pt-BR o despejo é recusado (exit ≠ 0) —
 * par com locale divergente não recebe veredito.
 * @param {string} locale @param {string} origem @returns {void}
 */
function exigirLocalePt(locale, origem) {
  if (!locale.startsWith('pt')) {
    throw new Error(`locale do porte ≠ pt-BR em ${origem} (recebido: ${JSON.stringify(locale)}; esperado: pt*; despejo recusado)`);
  }
}

if (caminhoLog.endsWith('.kept.json')) {
  const itens = JSON.parse(readFileSync(caminhoLog, 'utf8'));
  const despejo = JSON.parse(Buffer.from(String(itens?.[0]?.b64 || ''), 'base64').toString('utf8'));
  exigirLocalePt(String(despejo.locale || ''), caminhoLog);
  writeFileSync(saida, `${JSON.stringify({locale: despejo.locale || '', linhas: despejo.linhas || []}, null, 2)}\n`);
  console.log(`despejo das guardadas: locale=${despejo.locale} linhas=${(despejo.linhas || []).length} -> ${saida}`);
} else {
const log = (existsSync(`${caminhoLog}.1`) ? readFileSync(`${caminhoLog}.1`, 'utf8') : '')
  + readFileSync(caminhoLog, 'utf8');
const locale = (/desk\.estrutura \\"locale=([^ ]+) linhas=(\d+)\\"/.exec(log) || [])[1] || '';
exigirLocalePt(locale, caminhoLog);
/** @type {Map<number, string[]>} */
const pedacos = new Map();
for (const achado of log.matchAll(/estruturaB64 \\"(\d+):(\d+):([A-Za-z0-9+/=]+)\\"/g)) {
  const indice = Number(achado[1]);
  if (!pedacos.has(indice)) pedacos.set(indice, []);
  /** @type {string[]} */ (pedacos.get(indice))[Number(achado[2])] = achado[3];
}
const linhas = [...pedacos.entries()]
  .sort((a, b) => a[0] - b[0])
  .map(([, partes]) => JSON.parse(Buffer.from(partes.join(''), 'base64').toString('utf8')));
writeFileSync(saida, `${JSON.stringify({locale, linhas}, null, 2)}\n`);
console.log(`despejo do log: locale=${locale} linhas=${linhas.length} -> ${saida}`);
}
