// @ts-check
/* Esqueleto comum dos pares travados com captura em dois scripts (fiel e
   porte separados): cada lado monta o estado pelo módulo, confere o hash
   do disco no momento da foto, grava o metadado do lado e recompõe o
   metadado do par `{estado, hashDeclarado, hashFiel, hashPorte, valido}`;
   os comparadores recusam o metadado inválido nomeando os dois hashes,
   sem gerar relatório. `validarMetadadosDePares` é o adaptador único dos
   comparadores multi-dump (um metadado por par). `executarModoSeco` roda
   o roteiro sem app para provar que o estado monta e que um par
   divergente é recusado. */
import {existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';

import {CAMPOS_DE_BOOT, conferirEstadoTravado, montarEstadoTravado} from './semente-estado-travado.mjs';

export const ORIGEM_FIXTURE_CI = 'fixture-ci';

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
  return {fiel: `${base}-fiel.json`, porte: `${base}-porte.json`};
}

function comporMetadado(estado, ladoFiel, ladoPorte) {
  const hashDeclarado = ladoFiel?.hashDeclarado ?? ladoPorte?.hashDeclarado ?? null;
  const hashFiel = ladoFiel?.hash ?? null;
  const hashPorte = ladoPorte?.hash ?? null;
  const bootFiel = ladoFiel?.valoresDeBoot ?? null;
  const bootPorte = ladoPorte?.valoresDeBoot ?? null;
  const divergenciaBoot = CAMPOS_DE_BOOT
    .filter((campo) => JSON.stringify(bootFiel?.[campo] ?? null) !== JSON.stringify(bootPorte?.[campo] ?? null))
    .map((campo) => `${campo}: fiel=${JSON.stringify(bootFiel?.[campo] ?? null)} porte=${JSON.stringify(bootPorte?.[campo] ?? null)}`);
  const valido = Boolean(
    ladoFiel?.ok && ladoPorte?.ok
    && hashDeclarado
    && ladoFiel.hashDeclarado === ladoPorte.hashDeclarado
    && hashFiel === hashDeclarado && hashPorte === hashDeclarado
    && divergenciaBoot.length === 0,
  );
  return {estado, hashDeclarado, hashFiel, hashPorte, camposDeBoot: {fiel: bootFiel, porte: bootPorte}, divergenciaBoot, valido};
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
    valoresDeBoot: conferencia.valoresDeBoot,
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

function validarMetadado(caminhoEstado, aceitarFixtureCi) {
  if (!caminhoEstado) {
    return {ok: false, mensagem: 'metadados do estado travado ausentes (recebido: ausente; esperado caminho JSON {estado, hashDeclarado, hashFiel, hashPorte, valido})'};
  }
  if (!existsSync(caminhoEstado)) {
    return {ok: false, mensagem: `metadados do estado travado não achados em ${caminhoEstado} (recebido: ausente; esperado JSON {estado, hashDeclarado, hashFiel, hashPorte, valido})`};
  }
  let meta;
  try {
    meta = JSON.parse(readFileSync(caminhoEstado, 'utf8'));
  } catch (erro) {
    return {ok: false, mensagem: `metadados do estado travado ilegíveis em ${caminhoEstado}: ${erro instanceof Error ? erro.message : String(erro)}`};
  }
  const {estado, hashDeclarado, hashFiel, hashPorte, valido, divergenciaBoot, origem} = meta || {};
  const bootRuim = Array.isArray(divergenciaBoot) && divergenciaBoot.length > 0;
  if (valido !== true || !hashDeclarado || hashFiel !== hashDeclarado || hashPorte !== hashDeclarado || bootRuim) {
    return {
      ok: false,
      mensagem: `estado=${JSON.stringify(estado)} hashDeclarado=${JSON.stringify(hashDeclarado)} `
        + `hashFiel=${JSON.stringify(hashFiel)} hashPorte=${JSON.stringify(hashPorte)} valido=${JSON.stringify(valido)}`
        + `${bootRuim ? ` camposDeBoot=${JSON.stringify(divergenciaBoot)}` : ''}; `
        + 'esperado hashFiel === hashPorte === hashDeclarado com valido=true',
    };
  }
  if (origem !== undefined && origem !== ORIGEM_FIXTURE_CI) {
    return {ok: false, mensagem: `estado=${JSON.stringify(estado)} origem=${JSON.stringify(origem)}; esperado ausência de origem ou origem="fixture-ci"`};
  }
  if (origem === ORIGEM_FIXTURE_CI && !aceitarFixtureCi) {
    return {
      ok: false,
      mensagem: `estado=${JSON.stringify(estado)} origem="fixture-ci" hashDeclarado=${JSON.stringify(hashDeclarado)}; `
        + 'par marcado como fixture-ci não sustenta [x] nem entra na contagem de paridade (esperado metadado de par real sem origem)',
    };
  }
  return {ok: true, estado, hashDeclarado, hashFiel, hashPorte, ...(origem ? {origem} : {})};
}

/**
 * Valida o metadado combinado do par para evidência de paridade (relatório
 * estrutural/[x]); recusa par marcado origem fixture-ci.
 * @param {string} caminhoEstado
 */
export function validarMetadadoPar(caminhoEstado) {
  return validarMetadado(caminhoEstado, false);
}

/**
 * Valida o metadado combinado para o comparador de capturas: aceita também
 * o par marcado origem fixture-ci (só para as fixtures PNG da CI, não como
 * evidência de paridade).
 * @param {string} caminhoEstado
 */
export function validarMetadadoParComparador(caminhoEstado) {
  return validarMetadado(caminhoEstado, true);
}

function fixtureSintetica(base, fixture) {
  if (!fixture) return undefined;
  const saida = {...fixture};
  if (fixture.livros && !existsSync(fixture.livros)) {
    const dir = path.join(base, 'fixture', 'livros');
    mkdirSync(dir, {recursive: true});
    writeFileSync(path.join(dir, 'livro-seco.json'), '{}\n');
    saida.livros = dir;
  }
  if (fixture.notas && !existsSync(fixture.notas)) {
    const dir = path.join(base, 'fixture', 'notas');
    mkdirSync(path.join(dir, 'Notas'), {recursive: true});
    writeFileSync(path.join(dir, 'Notas', 'aula-seca.md'), '# nota seca\n');
    saida.notas = dir;
  }
  return saida;
}

/**
 * Modo seco (sem app): monta o estado do roteiro pelo módulo, confere no
 * disco, grava o metadado do lado e valida o par. Com
 * `SUMMA_SECO_HASH_DIVERGENTE=1` força hash declarado diferente e o
 * `gravarEstadoLado` recusa com ERRO_ESTADO_TRAVADO nomeando os dois hashes.
 * @param {{roteiro: string, estado: string, lado: 'fiel'|'porte', tema: string, montarOpcoes: (raiz: string, tema: string) => Record<string, any>}} opcoes
 */
export function executarModoSeco({roteiro, estado, lado, tema, montarOpcoes}) {
  const base = mkdtempSync(path.join(tmpdir(), 'seco-'));
  try {
    const raiz = path.join(base, lado);
    const opcoes = montarOpcoes(raiz, tema);
    opcoes.fixture = fixtureSintetica(base, opcoes.fixture);
    const montado = montarEstadoTravado(estado, {...opcoes, lado, raiz, tema});
    const divergente = process.env.SUMMA_SECO_HASH_DIVERGENTE === '1';
    const hashDeclarado = divergente
      ? montado.hash.replace(/^[0-9a-f]/, (c) => (c === '0' ? '1' : '0'))
      : montado.hash;
    const caminhoPar = path.join(base, `estado-${tema}.json`);
    const resultado = gravarEstadoLado({estado, lado, raiz, hashDeclarado, caminhoPar});
    if (!resultado.conferencia.ok) throw new Error(`ERRO_ESTADO_TRAVADO: ${resultado.conferencia.divergencias.join('; ')}`);
    const ladoGravado = JSON.parse(readFileSync(resultado.caminhos[lado], 'utf8'));
    if (ladoGravado.ok !== true || ladoGravado.hash !== montado.hash) {
      throw new Error(`ERRO_ESTADO_TRAVADO: metadado do lado ${lado} recebido ${JSON.stringify(ladoGravado)}; esperado ok=true e hash=${montado.hash}`);
    }
    const hashRuim = montado.hash.replace(/^[0-9a-f]/, (c) => (c === '0' ? '1' : '0'));
    const caminhoDivergente = path.join(base, 'estado-divergente.json');
    writeFileSync(caminhoDivergente, `${JSON.stringify({
      estado, hashDeclarado: montado.hash,
      hashFiel: lado === 'fiel' ? montado.hash : hashRuim,
      hashPorte: lado === 'porte' ? montado.hash : hashRuim, valido: false,
    })}\n`);
    if (validarMetadadoPar(caminhoDivergente).ok) {
      throw new Error(`ERRO_ESTADO_TRAVADO: par divergente aceito (hash ${montado.hash} x ${hashRuim}); esperado recusa`);
    }
    console.log(`SECO ${roteiro} estado=${estado} lado=${lado} tema=${tema} hash=${montado.hash} divergente_recusado=true`);
  } finally {
    rmSync(base, {recursive: true, force: true});
  }
}

/** Caminho do metadado de um par na pasta de saída (um metadado por par). */
export function caminhoMetadadoDoPar(pasta, chave) {
  if (typeof chave !== 'string' || chave === '') {
    throw new Error(`chave do par recebida ${JSON.stringify(chave)}; esperado texto não vazio (ex.: claro-popover)`);
  }
  return path.join(pasta, `estado-${chave}.json`);
}

/**
 * Adaptador único dos comparadores que comparam vários pares/dumps:
 * valida cada metadado com `validarMetadadoPar` antes de o comparador
 * ler dados ou gravar relatório. Devolve todos os metadados validados
 * ou a primeira recusa no contrato ERRO_ESTADO_TRAVADO, nomeando o par.
 * @param {Array<{chave: string, caminho: string}>} entradas
 */
export function validarMetadadosDePares(entradas) {
  if (!Array.isArray(entradas) || entradas.length === 0) {
    return {ok: false, mensagem: `lista de pares recebida ${JSON.stringify(entradas)}; esperado [{chave, caminho}] não vazio`};
  }
  /** @type {Array<{chave: string, estado: string, hashDeclarado: string, hashFiel: string, hashPorte: string}>} */
  const metadados = [];
  for (const entrada of entradas) {
    const validado = validarMetadadoPar(entrada?.caminho || '');
    if (!validado.ok) {
      return {ok: false, mensagem: `par ${JSON.stringify(entrada?.chave ?? null)}: ${validado.mensagem}`};
    }
    metadados.push({
      chave: entrada.chave,
      estado: validado.estado,
      hashDeclarado: validado.hashDeclarado,
      hashFiel: validado.hashFiel,
      hashPorte: validado.hashPorte,
    });
  }
  return {ok: true, metadados};
}

/**
 * Valida, na pasta de saída, um metadado por par: `estado-<chave>.json`.
 * @param {string} pasta @param {string[]} chaves
 */
export function validarMetadadosDaPasta(pasta, chaves) {
  return validarMetadadosDePares(chaves.map((chave) => ({chave, caminho: caminhoMetadadoDoPar(pasta, chave)})));
}

/** Linhas do relatório que imprimem o estado e os hashes do par. */
export function linhasDoMetadadoPar(meta) {
  return [
    `estado: ${meta.estado}`,
    `hashEstado: ${meta.hashDeclarado}`,
    `hashFiel: ${meta.hashFiel}`,
    `hashPorte: ${meta.hashPorte}`,
  ];
}
