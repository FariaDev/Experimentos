// @ts-check
/* Prepara a cópia isolada da 1.5.3 para a captura por CDP, uma vez por
   máquina: copia a árvore desk (fs.cpSync, substitui o `ditto`) e
   roda npm ci + o install.js do Electron na plataforma corrente
   (cada plataforma baixa o binário do Electron dela). Uso:
     node scripts/preparar-fiel-cdp.mjs --origem <desk> --destino <dir>
   --origem é a árvore desk da tag v1.5.3 (consulta local em
   /tmp/summa-nativo-ref/desk nesta máquina; no CI, o checkout da tag).
   Depois: node scripts/capturar-153-cdp.mjs claro --desk <dir> --saida PNG */

import {spawnSync} from 'node:child_process';
import {cpSync, existsSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {ErroNomeadoCaptura} from './captura-cdp.mjs';

const USO_PREPARO = 'uso: preparar-fiel-cdp.mjs --origem <desk> --destino <dir>';

/** @param {string[]} argv @returns {{origem: string, destino: string}} */
function analisarArgumentosPreparo(argv) {
  /** @type {{origem: string|null, destino: string|null}} */
  const argumentos = {origem: null, destino: null};
  for (let i = 0; i < argv.length; i++) {
    const flag = argv[i];
    const valor = argv[++i];
    if (valor === undefined || valor.startsWith('--')) {
      throw new ErroNomeadoCaptura('ERRO_USO', `${flag} sem valor; ${USO_PREPARO}`);
    }
    if (flag === '--origem') argumentos.origem = valor;
    else if (flag === '--destino') argumentos.destino = valor;
    else throw new ErroNomeadoCaptura('ERRO_USO', `flag desconhecida ${flag}; ${USO_PREPARO}`);
  }
  if (!argumentos.origem || !argumentos.destino) {
    throw new ErroNomeadoCaptura('ERRO_USO',
      `origem=${argumentos.origem} destino=${argumentos.destino}; ${USO_PREPARO}`);
  }
  return {origem: argumentos.origem, destino: argumentos.destino};
}

/**
 * Roda um comando da toolchain exibindo a saída; no Windows npm é
 * npm.cmd e precisa de shell para ser encontrado via PATH.
 * @param {string} comando @param {string[]} args @param {string} cwd
 */
function rodarFerramenta(comando, args, cwd) {
  const oficial = process.platform === 'win32' && comando === 'npm' ? 'npm.cmd' : comando;
  const resultado = spawnSync(oficial, args, {
    cwd, stdio: 'inherit', shell: process.platform === 'win32',
  });
  if (resultado.error) {
    throw new ErroNomeadoCaptura('ERRO_FERRAMENTA', `${oficial} ${args.join(' ')}: ${resultado.error.message}`);
  }
  if (resultado.status !== 0) {
    throw new ErroNomeadoCaptura('ERRO_FERRAMENTA',
      `${oficial} ${args.join(' ')} saiu com código ${resultado.status}; esperado 0`);
  }
}

/** @param {string[]} argv @returns {number} */
function principal(argv) {
  const {origem, destino} = analisarArgumentosPreparo(argv);
  if (!existsSync(path.join(origem, 'main.cjs'))) {
    throw new ErroNomeadoCaptura('ERRO_ORIGEM_INVALIDA',
      `${origem}; esperado árvore desk da 1.5.3 (main.cjs na raiz)`);
  }
  if (!existsSync(path.join(destino, 'node_modules', 'electron'))) {
    console.log(`copiando ${origem} -> ${destino} (fs.cpSync)`);
    cpSync(origem, destino, {recursive: true});
  } else {
    console.log(`destino já tem node_modules/electron: ${destino}`);
  }
  rodarFerramenta('npm', ['ci'], destino);
  rodarFerramenta(process.execPath, [path.join(destino, 'node_modules', 'electron', 'install.js')], destino);
  console.log(JSON.stringify({ok: true, destino, proximo: 'node scripts/capturar-153-cdp.mjs claro --desk <dir> --saida PNG'}));
  return 0;
}

const caminhoDesteArquivo = fileURLToPath(import.meta.url);
if (process.argv[1] && path.resolve(process.argv[1]) === caminhoDesteArquivo) {
  try {
    process.exitCode = principal(process.argv.slice(2));
  } catch (erro) {
    if (erro instanceof ErroNomeadoCaptura) console.error(erro.message);
    else console.error(`ERRO_INESPERADO: ${erro instanceof Error ? erro.message : String(erro)}`);
    process.exitCode = 1;
  }
}
