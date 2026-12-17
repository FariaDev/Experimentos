// @ts-check
/* Classifica as falhas ALINHAMENTO dos despejos estruturais versionados
   (os mesmos 154 pares do RESULTADO-ALINHAMENTO-ESTRUTURAL.md) por tipo,
   tag da folha e do contêiner, classe da folha, delta em px entre a
   assimetria fiel e a do porte, e disponibilidade de coordenadas
   fracionárias. As ocorrências de caminho repetido já vêm casadas por
   geometria (`estrutural-caminhos.mjs`); avisos `CAMINHO-AMBIGUO` são
   contados à parte (não são falhas). Uso: node scripts/classificar-alinhamento.mjs [--json]
   Só lê arquivos; não altera despejos, módulo ou testes. */

import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

import {compararAlinhamentoDetalhado} from './estrutural-alinhamento.mjs';
import {rectContem} from './estrutural-caminhos.mjs';
import {expandirDespejo, normalizarColecao} from './estrutural.mjs';

const RAIZ = path.dirname(path.dirname(fileURLToPath(import.meta.url)));

/** @typedef {'texto/glifo'|'ícone'|'controle'|'contêiner de layout'} ClasseFolha */
/** @typedef {{tipo: string, folhas: string[], tagFolha: string, tagContainer: string, classeFolha: string, classeContainer: ClasseFolha, delta: number, par: string, fiel: string, porte: string, caminhoContainer: string, falha: string, caminhoDuplicado: boolean}} FalhaClassificada */
/** @typedef {{grupo: string, tipo: string, tagFolha: string, tagContainer: string, classeFolha: string, contagem: number, deltaMin: number, deltaMediana: number, deltaMax: number, paresAfetados: number}} Grupo */
/** @typedef {{caminho: string, rect: number[], rectF: number[] | null, tag: string}} NoCru */
/** @typedef {{tipo: string, folhas: string[], container: string, fiel: [number, number], porte: [number, number], usarFloat: boolean}} FalhaInterpretada */

const TAGS_ICONE = new Set(['svg', 'path', 'g', 'circle', 'rect', 'line', 'polyline', 'polygon', 'ellipse', 'use']);
const TAGS_CONTROLE = new Set(['input', 'button', 'select', 'textarea', 'option', 'a']);
const TAGS_TEXTO = new Set([
  'span', 'kbd', 'code', 'pre', 'mi', 'mn', 'mo', 'mrow', 'msup', 'msub', 'msubsup',
  'mfrac', 'mtext', 'math', 'semantics', 'annotation', 'em', 'strong', 'b', 'i', 'u',
  's', 'small', 'mark', 'sup', 'sub', 'abbr', 'label', 'p', 'h1', 'h2', 'h3', 'h4',
  'h5', 'h6', 'blockquote', 'cite', 'q', 'time',
]);

/**
 * @param {string} tag @returns {ClasseFolha}
 */
export function classificarTag(tag) {
  if (TAGS_ICONE.has(tag)) return 'ícone';
  if (TAGS_CONTROLE.has(tag)) return 'controle';
  if (TAGS_TEXTO.has(tag)) return 'texto/glifo';
  return 'contêiner de layout';
}

/**
 * @param {string} arquivo @returns {boolean}
 */
function ehDespejoEstrutural(arquivo) {
  try {
    const bruto = JSON.parse(fs.readFileSync(arquivo, 'utf8'));
    if (!bruto || Array.isArray(bruto) || !Array.isArray(bruto.linhas) || !bruto.linhas.length) return false;
    const primeiro = bruto.linhas[0];
    const compacto = Array.isArray(primeiro) && (primeiro.length === 7 || primeiro.length === 8);
    const legado = primeiro && typeof primeiro === 'object' && typeof primeiro.caminho === 'string' && Array.isArray(primeiro.rect);
    return compacto || legado;
  } catch {
    return false;
  }
}

/**
 * @param {string} diretorio @returns {string[]}
 */
function listarJson(diretorio) {
  const arquivos = [];
  for (const entrada of fs.readdirSync(diretorio, {withFileTypes: true})) {
    const absoluto = path.join(diretorio, entrada.name);
    if (entrada.isDirectory()) arquivos.push(...listarJson(absoluto));
    else if (entrada.name.endsWith('.json')) arquivos.push(absoluto);
  }
  return arquivos;
}

/**
 * Descobre os mesmos pares do RESULTADO-ALINHAMENTO-ESTRUTURAL: despejos
 * estruturais em `capturas-*` (fora de `cruzados/`), casando `fiel` com
 * `porte` do mesmo nome, `-antes`, `-renorm`, `-estrutural` sem sufixo,
 * e os pares cruzados antes/depois de tutor-bolhas e webkit-controls.
 * @returns {Array<{fiel: string, porte: string}>}
 */
export function descobrirPares() {
  const pastas = fs.readdirSync(RAIZ, {withFileTypes: true})
    .filter((entrada) => entrada.isDirectory() && entrada.name.startsWith('capturas-'))
    .map((entrada) => entrada.name)
    .sort();
  /** @type {Map<string, {fiel: string, porte: string}>} */
  const pares = new Map();
  const registrar = (/** @type {string} */ fiel, /** @type {string} */ porte) => {
    pares.set(`${fiel}|${porte}`, {fiel, porte});
  };
  for (const pasta of pastas) {
    const arquivos = listarJson(path.join(RAIZ, pasta))
      .filter(ehDespejoEstrutural)
      .filter((arquivo) => !arquivo.split(path.sep).includes('cruzados'));
    const fieis = arquivos.filter((arquivo) => path.basename(arquivo).includes('fiel'));
    const portes = new Set(arquivos.filter((arquivo) => path.basename(arquivo).includes('porte')));
    for (const fiel of fieis) {
      const diretorio = path.dirname(fiel);
      const base = path.basename(fiel);
      const nomes = new Set([base.replace(/fiel/g, 'porte')]);
      for (const nome of [...nomes]) {
        nomes.add(nome.replace(/\.json$/, '-antes.json'));
        nomes.add(nome.replace(/\.json$/, '-renorm.json'));
        nomes.add(nome.replace(/-estrutural\.json$/, '.json'));
      }
      for (const nome of nomes) {
        const candidato = path.join(diretorio, nome);
        if (portes.has(candidato)) registrar(fiel, candidato);
      }
      if (pasta === 'capturas-tutor-bolhas') {
        const alvo = base.replace(/fiel/g, 'porte');
        for (const porte of portes) {
          if (path.dirname(porte) !== diretorio && path.basename(porte) === alvo) registrar(fiel, porte);
        }
      }
      if (pasta === 'capturas-webkit-controls') {
        const alvo = base.replace(/fiel/g, 'porte');
        const cruzado = alvo.replace(/^antes-/, 'depois-');
        for (const porte of portes) {
          if (path.basename(porte) === cruzado) registrar(fiel, porte);
        }
      }
    }
  }
  return [...pares.values()].sort((a, b) => `${a.fiel}|${a.porte}`.localeCompare(`${b.fiel}|${b.porte}`));
}

/**
 * @param {string} caminho @returns {string}
 */
function tagDoCaminho(caminho) {
  if (caminho === 'body' || caminho === '') return 'body';
  const trecho = caminho.slice(caminho.lastIndexOf('>') + 1);
  return trecho.split(':')[0] || 'desconhecida';
}

/**
 * @param {string} caminho @param {Map<string, Record<string, unknown>>} mapa @returns {string}
 */
function tagDoNo(caminho, mapa) {
  const registro = mapa.get(caminho);
  const tag = registro && typeof registro.tag === 'string' ? registro.tag : '';
  return tag || tagDoCaminho(caminho);
}

/**
 * @param {string} falha @returns {FalhaInterpretada}
 */
export function interpretarFalha(falha) {
  /* O sufixo `; delta=` só existe no modo float (os quatro nós com rectF),
     então sua presença diz qual geometria o comparador usou. */
  const usarFloat = /; delta=-?[\d.]+$/.test(falha);
  const simetria = /^ALINHAMENTO (SIMETRIA-[HV]) (\S+) \(contêiner (\S+)\): fiel \S+=(-?[\d.]+) \S+=(-?[\d.]+); porte \S+=(-?[\d.]+) \S+=(-?[\d.]+)(?:; delta=(-?[\d.]+))?$/.exec(falha);
  if (simetria) {
    return {
      tipo: simetria[1],
      folhas: [simetria[2]],
      container: simetria[3],
      fiel: [Number(simetria[4]), Number(simetria[5])],
      porte: [Number(simetria[6]), Number(simetria[7])],
      usarFloat,
    };
  }
  const borda = /^ALINHAMENTO (BORDA-[A-Z]+) (\S+) x (\S+) \(contêiner (\S+)\): fiel=(-?[\d.]+),(-?[\d.]+); porte=(-?[\d.]+),(-?[\d.]+)(?:; delta=(-?[\d.]+))?$/.exec(falha);
  if (borda) {
    return {
      tipo: borda[1],
      folhas: [borda[2], borda[3]],
      container: borda[4],
      fiel: [Number(borda[5]), Number(borda[6])],
      porte: [Number(borda[7]), Number(borda[8])],
      usarFloat,
    };
  }
  throw new Error(`falha de alinhamento não reconhecida: recebido ${JSON.stringify(falha)}; esperado "ALINHAMENTO SIMETRIA-H|V ..." ou "ALINHAMENTO BORDA-* ..."`);
}

/**
 * @param {string} par @param {string} falha
 * @param {Map<string, Record<string, unknown>>} mapaFiel @returns {FalhaClassificada}
 */
function classificarFalha(par, falha, mapaFiel) {
  const partes = interpretarFalha(falha);
  const tags = partes.folhas.map((caminho) => tagDoNo(caminho, mapaFiel));
  const classes = tags.map(classificarTag);
  const tagContainer = tagDoNo(partes.container, mapaFiel);
  const classeContainer = classificarTag(tagContainer);
  const delta = Math.round(Math.abs(
    Math.abs(partes.porte[0] - partes.porte[1]) - Math.abs(partes.fiel[0] - partes.fiel[1]),
  ) * 100) / 100;
  const tagFolha = [...new Set(tags)].join('×');
  const classeFolha = [...new Set(classes)].join('+');
  return {
    tipo: partes.tipo,
    folhas: partes.folhas,
    tagFolha,
    tagContainer,
    classeFolha,
    classeContainer,
    delta,
    par,
    fiel: par.split('|')[0],
    porte: par.split('|')[1],
    caminhoContainer: partes.container,
    falha,
    caminhoDuplicado: false,
  };
}

/**
 * @param {number[]} rects @returns {boolean}
 */
function temFracionario(rects) {
  return rects.some((valor) => !Number.isInteger(valor));
}

/**
 * @param {string} arquivo @returns {{normalizado: Array<Record<string, unknown>>, fracionario: boolean, mapaCru: Map<string, NoCru[]>, contagens: Map<string, number>}}
 */
function carregarDespejo(arquivo) {
  const bruto = JSON.parse(fs.readFileSync(arquivo, 'utf8'));
  const normalizado = normalizarColecao(bruto, []);
  const crus = expandirDespejo(bruto).linhas;
  let fracionario = false;
  /** @type {Map<string, NoCru[]>} */
  const mapaCru = new Map();
  /** @type {Map<string, number>} */
  const contagens = new Map();
  for (const linha of crus) {
    const registro = /** @type {Record<string, unknown>} */ (linha);
    const caminho = String(registro.caminho || '');
    const rect = Array.isArray(registro.rect) ? registro.rect.map(Number) : [];
    const rectF = Array.isArray(registro.rectF) ? registro.rectF.map(Number) : null;
    if (temFracionario(rect) || (rectF && temFracionario(rectF))) fracionario = true;
    const no = {caminho, rect, rectF, tag: String(registro.tag || '')};
    const lista = mapaCru.get(caminho);
    if (lista) lista.push(no);
    else mapaCru.set(caminho, [no]);
    contagens.set(caminho, (contagens.get(caminho) || 0) + 1);
  }
  return {normalizado, fracionario, mapaCru, contagens};
}

/**
 * @param {number[]} valores @returns {number}
 */
function mediana(valores) {
  const ordenados = [...valores].sort((a, b) => a - b);
  const meio = Math.floor(ordenados.length / 2);
  return ordenados.length % 2 ? ordenados[meio] : (ordenados[meio - 1] + ordenados[meio]) / 2;
}

/**
 * @param {FalhaClassificada[]} falhas @returns {Grupo[]}
 */
export function agruparFalhas(falhas) {
  /** @type {Map<string, FalhaClassificada[]>} */
  const porGrupo = new Map();
  for (const falha of falhas) {
    const chave = `${falha.tipo} | ${falha.tagFolha} em ${falha.tagContainer} (${falha.classeFolha})`;
    const lista = porGrupo.get(chave);
    if (lista) lista.push(falha);
    else porGrupo.set(chave, [falha]);
  }
  return [...porGrupo.entries()].map(([grupo, lista]) => {
    const deltas = lista.map((falha) => falha.delta);
    const pares = new Set(lista.map((falha) => falha.par));
    return {
      grupo,
      tipo: lista[0].tipo,
      tagFolha: lista[0].tagFolha,
      tagContainer: lista[0].tagContainer,
      classeFolha: lista[0].classeFolha,
      contagem: lista.length,
      deltaMin: Math.min(...deltas),
      deltaMediana: mediana(deltas),
      deltaMax: Math.max(...deltas),
      paresAfetados: pares.size,
    };
  }).sort((a, b) => b.contagem - a.contagem || a.grupo.localeCompare(b.grupo));
}

/**
 * @param {number} valor @returns {number}
 */
function centesimo(valor) {
  const arredondado = Math.round(valor * 100) / 100;
  return arredondado === 0 ? 0 : arredondado;
}

/**
 * @param {NoCru} no @param {boolean} usarFloat @returns {number[]}
 */
function retanguloDoCru(no, usarFloat) {
  return usarFloat && Array.isArray(no.rectF) ? no.rectF : no.rect;
}

/**
 * @param {string} tipo @param {number[]} rect @param {boolean} usarFloat @returns {number}
 */
function valorDaBorda(tipo, rect, usarFloat) {
  const [x, y, w, h] = rect;
  /** @type {(n: number) => number} */
  const ajustar = usarFloat ? centesimo : (n) => n;
  if (tipo === 'BORDA-ESQUERDA') return ajustar(x);
  if (tipo === 'BORDA-DIREITA') return ajustar(x + w);
  if (tipo === 'BORDA-TOPO') return ajustar(y);
  return ajustar(y + h);
}

/**
 * Acha a ocorrência concreta do nó que produziu a falha (o despejo pode
 * ter caminhos repetidos quando um ancestral foi pulado); quando o
 * contêiner também se repete, exige que o filho esteja contido nele.
 * Usa `rectF` no modo float e `rect` no modo inteiro (o mesmo do comparador).
 * @param {FalhaInterpretada} partes @param {Map<string, NoCru[]>} mapa
 * @param {'fiel'|'porte'} lado @returns {{folhas: NoCru[], container: NoCru | null}}
 */
function acharOcorrencia(partes, mapa, lado) {
  const esperado = partes[lado];
  const usarFloat = partes.usarFloat === true;
  /** @type {(n: number) => number} */
  const ajustar = usarFloat ? centesimo : (n) => n;
  const alvo = esperado.map(ajustar);
  const containers = mapa.get(partes.container) || [];
  if (partes.folhas.length === 1) {
    const filhos = mapa.get(partes.folhas[0]) || [];
    for (const container of containers) {
      const rectPai = retanguloDoCru(container, usarFloat);
      for (const filho of filhos) {
        const rectFilho = retanguloDoCru(filho, usarFloat);
        if (!rectContem(rectPai, rectFilho)) continue;
        const [fx, fy, fw, fh] = rectFilho;
        const [px, py, pw, ph] = rectPai;
        const par = partes.tipo === 'SIMETRIA-H'
          ? [ajustar(fx - px), ajustar(px + pw - (fx + fw))]
          : [ajustar(fy - py), ajustar(py + ph - (fy + fh))];
        if (par[0] === alvo[0] && par[1] === alvo[1]) return {folhas: [filho], container};
      }
    }
    return {folhas: filhos.slice(0, 1), container: containers[containers.length - 1] || null};
  }
  const a = mapa.get(partes.folhas[0]) || [];
  const b = mapa.get(partes.folhas[1]) || [];
  for (const container of containers) {
    const rectPai = retanguloDoCru(container, usarFloat);
    for (const noA of a) {
      const rectA = retanguloDoCru(noA, usarFloat);
      if (!rectContem(rectPai, rectA) || valorDaBorda(partes.tipo, rectA, usarFloat) !== alvo[0]) continue;
      for (const noB of b) {
        const rectB = retanguloDoCru(noB, usarFloat);
        if (!rectContem(rectPai, rectB)) continue;
        if (valorDaBorda(partes.tipo, rectB, usarFloat) === alvo[1]) return {folhas: [noA, noB], container};
      }
    }
  }
  const ultimoA = a[a.length - 1];
  const ultimoB = b[b.length - 1];
  return {folhas: [ultimoA, ultimoB].filter(Boolean), container: containers[containers.length - 1] || null};
}

/**
 * @param {FalhaClassificada} falha
 * @param {Map<string, Map<string, NoCru[]>>} mapasCrus
 * @returns {Record<string, unknown>}
 */
function detalharExemplo(falha, mapasCrus) {
  const [fiel, porte] = falha.par.split('|');
  const partes = interpretarFalha(falha.falha);
  const ladoFiel = acharOcorrencia(partes, mapasCrus.get(fiel) || new Map(), 'fiel');
  const ladoPorte = acharOcorrencia(partes, mapasCrus.get(porte) || new Map(), 'porte');
  const folhas = partes.folhas.map((caminho, i) => ({
    caminho,
    fiel: ladoFiel.folhas[i]?.rect || [],
    porte: ladoPorte.folhas[i]?.rect || [],
  }));
  const container = {
    caminho: partes.container,
    fiel: ladoFiel.container?.rect || [],
    porte: ladoPorte.container?.rect || [],
  };
  return {
    par: `${path.relative(RAIZ, fiel)}|${path.relative(RAIZ, porte)}`,
    tipo: falha.tipo,
    grupo: `${falha.tipo} | ${falha.tagFolha} em ${falha.tagContainer} (${falha.classeFolha})`,
    delta: falha.delta,
    tagsFolhas: falha.folhas.map((caminho) => tagDoNo(caminho, new Map())),
    tagContainer: falha.tagContainer,
    classeFolha: falha.classeFolha,
    classeContainer: falha.classeContainer,
    folhas,
    container,
    falha: falha.falha,
  };
}

/**
 * @param {FalhaClassificada[]} falhas @param {Grupo[]} grupos
 * @param {Map<string, Map<string, NoCru[]>>} mapasCrus
 * @returns {Array<Record<string, unknown>>}
 */
function exemplosDosMaiores(falhas, grupos, mapasCrus) {
  const exemplos = [];
  for (const grupo of grupos.slice(0, 5)) {
    const doGrupo = falhas.filter((falha) => `${falha.tipo} | ${falha.tagFolha} em ${falha.tagContainer} (${falha.classeFolha})` === grupo.grupo);
    const escolhidos = [];
    const paresVistos = new Set();
    for (const falha of doGrupo) {
      if (paresVistos.has(falha.par)) continue;
      paresVistos.add(falha.par);
      escolhidos.push(detalharExemplo(falha, mapasCrus));
      if (escolhidos.length === 2) break;
    }
    exemplos.push(...escolhidos);
  }
  return exemplos;
}

/**
 * @returns {{totalPares: number, totalFalhas: number, coordenadasFracionarias: boolean, avisosCaminho: string[], grupos: Grupo[], exemplos: Array<Record<string, unknown>>, candidatos: FalhaClassificada[], falhas: FalhaClassificada[]}}
 */
export function classificarTodos() {
  const pares = descobrirPares();
  /** @type {Map<string, {normalizado: Array<Record<string, unknown>>, fracionario: boolean, mapaCru: Map<string, NoCru[]>, contagens: Map<string, number>}>} */
  const cache = new Map();
  const carregar = (/** @type {string} */ arquivo) => {
    let dado = cache.get(arquivo);
    if (!dado) {
      dado = carregarDespejo(arquivo);
      cache.set(arquivo, dado);
    }
    return dado;
  };
  /** @type {FalhaClassificada[]} */
  const falhas = [];
  /** @type {Set<string>} */
  const avisosCaminho = new Set();
  let coordenadasFracionarias = false;
  /** @type {Map<string, Map<string, NoCru[]>>} */
  const mapasCrus = new Map();
  for (const {fiel, porte} of pares) {
    const dadosFiel = carregar(fiel);
    const dadosPorte = carregar(porte);
    if (dadosFiel.fracionario || dadosPorte.fracionario) coordenadasFracionarias = true;
    const mapaFiel = new Map(dadosFiel.normalizado.map((linha) => [String(linha.caminho), linha]));
    const par = `${fiel}|${porte}`;
    mapasCrus.set(fiel, dadosFiel.mapaCru);
    mapasCrus.set(porte, dadosPorte.mapaCru);
    const detalhado = compararAlinhamentoDetalhado(dadosFiel.normalizado, dadosPorte.normalizado);
    for (const aviso of detalhado.avisos) avisosCaminho.add(aviso);
    for (const falha of detalhado.falhas) {
      const classificada = classificarFalha(par, falha, mapaFiel);
      const caminhos = [...classificada.folhas, classificada.caminhoContainer];
      classificada.caminhoDuplicado = caminhos.some((caminho) => (dadosFiel.contagens.get(caminho) || 0) > 1
        || (dadosPorte.contagens.get(caminho) || 0) > 1);
      falhas.push(classificada);
    }
  }
  const grupos = agruparFalhas(falhas);
  const exemplos = exemplosDosMaiores(falhas, grupos, mapasCrus);
  const candidatos = falhas.filter((falha) => falha.delta >= 2 || falha.classeContainer === 'contêiner de layout');
  return {
    totalPares: pares.length,
    totalFalhas: falhas.length,
    coordenadasFracionarias,
    avisosCaminho: [...avisosCaminho],
    grupos,
    exemplos,
    candidatos,
    falhas,
  };
}

/**
 * @param {ReturnType<typeof classificarTodos>} dados @returns {string}
 */
function renderizarMarkdown(dados) {
  const linhas = [
    `# Classificação das falhas ALINHAMENTO`,
    '',
    `- Pares analisados: ${dados.totalPares}`,
    `- Falhas ALINHAMENTO: ${dados.totalFalhas}`,
    `- Avisos CAMINHO-AMBIGUO (não contam como falha): ${dados.avisosCaminho.length}`,
    ...dados.avisosCaminho.map((aviso) => `  - ${aviso}`),
    `- Coordenadas fracionárias nos despejos: ${dados.coordenadasFracionarias ? 'sim (`rectF` do despejo com valores não inteiros)' : 'não (rect já arredondado por Math.round no shim; delta fracionário não verificável)'}`,
    `- Falhas em caminho repetido no despejo (colisão de caminho): ${dados.falhas.filter((falha) => falha.caminhoDuplicado).length}`,
    '',
    '## Grupos',
    '',
    '| grupo | contagem | delta mín | delta mediana | delta máx | pares afetados |',
    '|---|---:|---:|---:|---:|---:|',
    ...dados.grupos.map((grupo) => `| ${grupo.grupo.replace(/\|/g, '\\|')} | ${grupo.contagem} | ${grupo.deltaMin} | ${grupo.deltaMediana} | ${grupo.deltaMax} | ${grupo.paresAfetados} |`),
    '',
    '## Exemplos dos 5 maiores grupos',
    '',
  ];
  for (const exemplo of dados.exemplos) {
    linhas.push(`### ${exemplo.grupo}`);
    linhas.push(`- par: \`${exemplo.par}\``);
    linhas.push(`- delta: ${exemplo.delta} px; tags: ${JSON.stringify(exemplo.tagsFolhas)} em ${exemplo.tagContainer}`);
    linhas.push(`- folhas: ${JSON.stringify(exemplo.folhas)}`);
    linhas.push(`- contêiner: ${JSON.stringify(exemplo.container)}`);
    linhas.push(`- texto: \`${exemplo.falha}\``);
    linhas.push('');
  }
  linhas.push('## Candidatos (delta ≥ 2 px ou contêiner de layout)', '');
  linhas.push(`Total: ${dados.candidatos.length}`, '');
  for (const candidato of dados.candidatos) {
    linhas.push(`- ${candidato.tipo} delta=${candidato.delta} ${candidato.tagFolha} em ${candidato.tagContainer} (${candidato.classeFolha}; contêiner ${candidato.classeContainer}) — \`${candidato.par}\` — \`${candidato.falha}\``);
  }
  linhas.push('');
  return linhas.join('\n');
}

const ehPrincipal = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (ehPrincipal) {
  const dados = classificarTodos();
  if (process.argv.includes('--json')) {
    console.log(JSON.stringify({...dados, falhas: dados.falhas}, null, 2));
  } else {
    console.log(renderizarMarkdown(dados));
  }
}
