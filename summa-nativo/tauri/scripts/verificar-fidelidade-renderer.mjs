// @ts-check
/* Fidelidade da cópia fiel do renderer: sha256 de cada arquivo de
   `casca-real/src/` contra o manifesto fixado ao lado (`manifesto-
   fidelidade-renderer.json`, gerado de `desk/src` da tag v1.5.3).
   É a perna "rebuild não muda byte" do `verify:bend` fiel
   (core/verify.mjs: hasheia os artefatos, regenera e falha se mudar
   qualquer byte) adaptada ao que o porte faz: ele não recompila Bend,
   consome a cópia já feita — então o byte esperado é o da árvore fiel,
   não o de um rebuild local. Roda sem a cópia de referência presente
   (o manifesto a substitui). Com `[alvo] [manifesto]` por argumento,
   confere outra árvore/manifesto — superfície do teste deste script. */
import {createHash} from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const RAIZ = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const alvoArg = process.argv[2];
const manifestoArg = process.argv[3];
const ALVO = alvoArg ? path.resolve(alvoArg) : path.join(RAIZ, 'casca-real', 'src');
const MANIFESTO = manifestoArg ? path.resolve(manifestoArg) : path.join(RAIZ, 'scripts', 'manifesto-fidelidade-renderer.json');

/** @param {string} caminho @returns {{sha256: string, bytes: number}} */
function impressaoDe(caminho) {
  const dados = fs.readFileSync(caminho);
  return {sha256: createHash('sha256').update(dados).digest('hex'), bytes: dados.length};
}

/** Lista os arquivos sob `raiz`, relativos POSIX, em ordem estável. @param {string} raiz @returns {string[]} */
function arquivosSob(raiz) {
  const encontrados = [];
  const pilha = [raiz];
  while (pilha.length) {
    const dir = /** @type {string} */ (pilha.pop());
    for (const entrada of fs.readdirSync(dir, {withFileTypes: true}).sort((a, b) => a.name.localeCompare(b.name))) {
      const abs = path.join(dir, entrada.name);
      if (entrada.isDirectory()) pilha.push(abs);
      else if (entrada.isFile() || entrada.isSymbolicLink()) encontrados.push(path.relative(raiz, abs).split(path.sep).join('/'));
    }
  }
  return encontrados.sort();
}

/** @param {{erro: string, recebeu: string, esperado: string}} falha */
function reprovar(falha) {
  console.error(`verify:fidelidade: ${falha.erro}\n  recebido: ${falha.recebeu}\n  esperado: ${falha.esperado}`);
  process.exit(1);
}

if (!fs.existsSync(MANIFESTO)) {
  reprovar({erro: 'manifesto não achado', recebeu: MANIFESTO, esperado: 'scripts/manifesto-fidelidade-renderer.json gerado de desk/src v1.5.3'});
}
if (!fs.existsSync(ALVO)) {
  reprovar({erro: 'árvore do renderer não achada', recebeu: ALVO, esperado: 'casca-real/src (cópia fiel da 1.5.3)'});
}

const manifesto = JSON.parse(fs.readFileSync(MANIFESTO, 'utf8'));
const esperado = manifesto.arquivos || {};
const atuais = arquivosSob(ALVO);
const conjuntoAtual = new Set(atuais);
const divergencias = [];

for (const [relativo, impressao] of Object.entries(esperado)) {
  if (!conjuntoAtual.has(relativo)) {
    divergencias.push(`${relativo}: sumiu (esperado sha256 ${impressao.sha256.slice(0, 12)} de ${impressao.bytes} bytes)`);
    continue;
  }
  const atual = impressaoDe(path.join(ALVO, ...relativo.split('/')));
  if (atual.sha256 !== impressao.sha256) {
    divergencias.push(`${relativo}: sha256 ${atual.sha256.slice(0, 12)} (${atual.bytes} bytes) != esperado ${impressao.sha256.slice(0, 12)} (${impressao.bytes} bytes)`);
  }
}
for (const relativo of atuais) {
  if (!Object.prototype.hasOwnProperty.call(esperado, relativo)) divergencias.push(`${relativo}: arquivo extra, fora do manifesto da cópia fiel`);
}

if (divergencias.length) {
  for (const linha of divergencias.sort()) console.error(`  ${linha}`);
  reprovar({
    erro: `${divergencias.length} divergência(s) da cópia fiel 1.5.3 em ${path.relative(RAIZ, ALVO) || ALVO}`,
    recebeu: 'bytes diferentes dos fixados no manifesto',
    esperado: 'árvore idêntica a desk/src v1.5.3; mudança intencional exige regenerar o manifesto da nova tag',
  });
}
console.log(`verify:fidelidade: ok — ${atuais.length} arquivos conferem com desk/src v1.5.3 (nenhum byte divergiu).`);
