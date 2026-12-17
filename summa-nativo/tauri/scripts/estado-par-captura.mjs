// @ts-check
/* Metadado do estado travado nos pares com captura em dois scripts
   (fiel e porte separados): cada lado grava no momento da foto o seu
   hash conferido do disco e o metadado combinado
   `{estado, hashDeclarado, hashFiel, hashPorte, valido}`; os comparadores
   de par recusam o metadado inválido nomeando os dois hashes, sem gerar
   relatório. */
import {existsSync, mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import path from 'node:path';

import {conferirEstadoTravado} from './semente-estado-travado.mjs';

function lerJsonSeExistir(caminho) {
  if (!existsSync(caminho)) return null;
  try {
    return JSON.parse(readFileSync(caminho, 'utf8'));
  } catch {
    return null;
  }
}

function caminhosDoMetadado(caminhoPar) {
  if (typeof caminhoPar !== 'string' || caminhoPar === '') {
    throw new Error(`caminho do metadado recebido ${JSON.stringify(caminhoPar)}; esperado caminho .json não vazio`);
  }
  const base = caminhoPar.replace(/\.json$/i, '');
  return {
    fiel: `${base}-fiel.json`,
    porte: `${base}-porte.json`,
  };
}

function comporMetadado(estado, ladoFiel, ladoPorte) {
  const hashDeclarado = ladoFiel?.hashDeclarado ?? ladoPorte?.hashDeclarado ?? null;
  const hashFiel = ladoFiel?.hash ?? null;
  const hashPorte = ladoPorte?.hash ?? null;
  const valido = Boolean(
    ladoFiel?.ok && ladoPorte?.ok
    && hashDeclarado
    && ladoFiel.hashDeclarado === ladoPorte.hashDeclarado
    && hashFiel === hashDeclarado && hashPorte === hashDeclarado,
  );
  return {estado, hashDeclarado, hashFiel, hashPorte, valido};
}

function gravarJson(caminho, valor) {
  mkdirSync(path.dirname(caminho), {recursive: true});
  writeFileSync(caminho, `${JSON.stringify(valor, null, 2)}\n`);
}

/**
 * Confere o estado do lado no momento da foto, grava o metadado do lado e
 * recompõe o metadado do par (fiel + porte). Falha nomeando os dois hashes
 * quando o hash do lado não confere com o declarado.
 * @param {{estado: string, lado: 'fiel'|'porte', raiz: string, hashDeclarado: string, caminhoPar: string}} opcoes
 */
export function gravarEstadoLado({estado, lado, raiz, hashDeclarado, caminhoPar}) {
  if (lado !== 'fiel' && lado !== 'porte') {
    throw new Error(`gravarEstadoLado: lado=${JSON.stringify(lado)}; esperado 'fiel' ou 'porte'`);
  }
  const caminhos = caminhosDoMetadado(caminhoPar);
  const conferencia = conferirEstadoTravado({nome: estado, lado, raiz, hashDeclarado});
  const doLado = {
    estado, lado, hashDeclarado,
    hash: conferencia.hash, ok: conferencia.ok, divergencias: conferencia.divergencias,
  };
  gravarJson(caminhos[lado], doLado);
  const outroLado = lado === 'fiel' ? 'porte' : 'fiel';
  const outro = lerJsonSeExistir(caminhos[outroLado]);
  const ladoFiel = lado === 'fiel' ? doLado : outro;
  const ladoPorte = lado === 'porte' ? doLado : outro;
  const metadado = comporMetadado(estado, ladoFiel, ladoPorte);
  gravarJson(caminhoPar, metadado);
  console.log(`estado travado (${estado} ${lado}): hashDeclarado=${hashDeclarado} hash=${conferencia.hash} valido=${metadado.valido}`);
  if (!conferencia.ok) {
    throw new Error(
      `ERRO_ESTADO_TRAVADO: estado=${estado} lado=${lado} hashDeclarado=${hashDeclarado} hash=${conferencia.hash}; `
      + `${conferencia.divergencias.join('; ') || 'hash do lado difere do declarado'}`,
    );
  }
  return {conferencia, metadado, caminhoPar, caminhos};
}

/**
 * Valida o metadado combinado do par antes do comparador gerar relatório.
 * Devolve `{ok: true, estado, hashDeclarado, hashFiel, hashPorte}` ou
 * `{ok: false, mensagem}` com a mensagem no contrato ERRO_ESTADO_TRAVADO.
 * @param {string} caminhoEstado
 */
export function validarMetadadoPar(caminhoEstado) {
  if (!caminhoEstado) {
    return {
      ok: false,
      mensagem: 'metadados do estado travado ausentes (recebido: ausente; esperado caminho JSON {estado, hashDeclarado, hashFiel, hashPorte, valido})',
    };
  }
  if (!existsSync(caminhoEstado)) {
    return {
      ok: false,
      mensagem: `metadados do estado travado não achados em ${caminhoEstado} (recebido: ausente; esperado JSON {estado, hashDeclarado, hashFiel, hashPorte, valido})`,
    };
  }
  let meta;
  try {
    meta = JSON.parse(readFileSync(caminhoEstado, 'utf8'));
  } catch (erro) {
    return {
      ok: false,
      mensagem: `metadados do estado travado ilegíveis em ${caminhoEstado}: ${erro instanceof Error ? erro.message : String(erro)}`,
    };
  }
  const {estado, hashDeclarado, hashFiel, hashPorte, valido} = meta || {};
  if (valido !== true || !hashDeclarado || hashFiel !== hashDeclarado || hashPorte !== hashDeclarado) {
    return {
      ok: false,
      mensagem: `estado=${JSON.stringify(estado)} hashDeclarado=${JSON.stringify(hashDeclarado)} `
        + `hashFiel=${JSON.stringify(hashFiel)} hashPorte=${JSON.stringify(hashPorte)} valido=${JSON.stringify(valido)}; `
        + 'esperado hashFiel === hashPorte === hashDeclarado com valido=true',
    };
  }
  return {ok: true, estado, hashDeclarado, hashFiel, hashPorte};
}
