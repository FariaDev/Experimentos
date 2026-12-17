// @ts-check
/* Comparação estrutural da varredura de paridade: extrai a fonte do
   despejo (`despejarEstrutura`, entre marcadores no shim-boot — a mesma
   função roda no porte pela sonda `estrutura` e na fiel via CDP),
   normaliza o que é base/relógio da captura e compara os dois despejos
   registro a registro: texto, atributos, presença e estilos exatos;
   caixa com tolerância de 1 px; métrica de fonte só como aviso quando
   texto e caixa do pai são iguais. Sem lançamento de app aqui — quem
   sobe cada lado é o script de captura da tela (fiel via CDP, porte
   pela sonda), e este módulo só lê os despejos. */

import {compararAlinhamentoDetalhado} from './estrutural-alinhamento.mjs';
import {agruparOcorrenciasPorCaminho, emparelharCaminhos, rectContem} from './estrutural-caminhos.mjs';

const INICIO = '/* INICIO-ESTRUTURAL */';
const FIM = '/* FIM-ESTRUTURAL */';

/**
 * Extrai a fonte autônoma do despejo de entre os marcadores do shim.
 * @param {string} fonteShim texto integral de casca-real/shim-boot.mjs
 * @returns {string} fonte da função, pronta para avaliar na fiel via CDP
 */
export function extrairFonteDespejo(fonteShim) {
  const inicio = fonteShim.indexOf(INICIO);
  const fim = fonteShim.indexOf(FIM);
  if (inicio < 0 || fim <= inicio) {
    throw new Error(
      `marcadores do despejo estrutural ausentes ou fora de ordem no shim (recebido: inicio=${inicio}, fim=${fim}; esperado: ${INICIO} antes de ${FIM})`,
    );
  }
  return fonteShim.slice(inicio + INICIO.length, fim).trim();
}

const INICIO_MEDICAO_PRE_MONO = '/* INICIO-MEDICAO-PRE-MONO */';
const FIM_MEDICAO_PRE_MONO = '/* FIM-MEDICAO-PRE-MONO */';

/**
 * Extrai a fonte autônoma da medição pré/código/KaTeX (fatia
 * tutor-pre-mono) de entre os marcadores do shim.
 * @param {string} fonteShim texto integral de casca-real/shim-boot.mjs
 * @returns {string} código de `medirPreMono`, pronto para avaliar na fiel via CDP
 */
export function extrairFonteMedicaoPreMono(fonteShim) {
  const inicio = fonteShim.indexOf(INICIO_MEDICAO_PRE_MONO);
  const fim = fonteShim.indexOf(FIM_MEDICAO_PRE_MONO);
  if (inicio < 0 || fim <= inicio) {
    throw new Error(
      `marcadores da medição pré-mono ausentes ou fora de ordem no shim (recebido: inicio=${inicio}, fim=${fim}; esperado: ${INICIO_MEDICAO_PRE_MONO} antes de ${FIM_MEDICAO_PRE_MONO})`,
    );
  }
  return fonteShim.slice(inicio + INICIO_MEDICAO_PRE_MONO.length, fim).trim();
}

const INICIO_SONDA_FONTE_POPOVER = '/* INICIO-SONDA-FONTE-POPOVER */';
const FIM_SONDA_FONTE_POPOVER = '/* FIM-SONDA-FONTE-POPOVER */';

/**
 * Extrai a fonte autônoma da sonda de fonte do popover do QR (fatia
 * phone-sonda-fonte) de entre os marcadores do shim.
 * @param {string} fonteShim texto integral de casca-real/shim-boot.mjs
 * @returns {string} código de `medirFontePopover`, pronto para avaliar na fiel via CDP
 */
export function extrairFonteSondaFontePopover(fonteShim) {
  const inicio = fonteShim.indexOf(INICIO_SONDA_FONTE_POPOVER);
  const fim = fonteShim.indexOf(FIM_SONDA_FONTE_POPOVER);
  if (inicio < 0 || fim <= inicio) {
    throw new Error(
      `marcadores da sonda de fonte ausentes ou fora de ordem no shim (recebido: inicio=${inicio}, fim=${fim}; esperado: ${INICIO_SONDA_FONTE_POPOVER} antes de ${FIM_SONDA_FONTE_POPOVER})`,
    );
  }
  return fonteShim.slice(inicio + INICIO_SONDA_FONTE_POPOVER.length, fim).trim();
}

/**
 * Relógio e durações ao vivo não são paridade: viram um token só.
 * @param {string} texto @returns {string}
 */
function apagarRelogio(texto) {
  return texto
    .replace(/\b\d{1,2}\s*h\s*\d{0,2}\s*min\b/g, '<DURACAO>')
    .replace(/\b\d{1,2}:\d{2}(:\d{2})?\b/g, '<HORA>');
}

/**
 * @param {string} texto @returns {string}
 */
function normalizarTexto(texto) {
  return apagarRelogio(texto.replace(/\s+/g, ' ').trim());
}

/* ERROVISIVEL: erro de comando/IPC ou de JS vazado como texto visível
   no porte é bug funcional, não diferença visual — o toast do bug
   `casca_curso_notas_ler` ("invalid args ... expected a string") abriu
   a nota Markdown vazia e passou como TEXTO/SOBRA genéricos. Cada
   padrão nomeia uma família desse vazamento: desserialização de args
   do comando, TypeError de JS, fetch/IPC caído, e `invoke` junto de
   erro/falha (sozinho, "invoke" aparece em texto legítimo). Texto
   igual nos dois lados nunca reprova aqui: pode ser texto da fiel. */
const PADROES_ERRO_VISIVEL = [
  /invalid args/i,
  /expected a string/i,
  /TypeError/,
  /failed to fetch/i,
  /invoke[^.]*\b(erros?|errors?|falh\w*)/i,
  /\b(erros?|errors?|falh\w*)[^.]*invoke\b/i,
];

/**
 * @param {string} texto @returns {boolean}
 */
function textoEhErroVisivel(texto) {
  return PADROES_ERRO_VISIVEL.some((padrao) => padrao.test(texto));
}

/**
 * Expande um despejo para o formato legado de linhas completas. Aceita
 * o formato legado (`{linhas: [registros]}` ou o array puro) e o
 * compacto (tabelas `propriedades`/`estilos`/`tags` + linhas
 * posicionais `[pai, tag, nth, texto, attrs, rect, estilo, rectF]`,
 * com `rectF` opcional nas linhas antigas de 7 campos), cuja
 * reconstrução de `caminho` segue a cadeia de pais — a mesma função
 * dos dois lados produz os mesmos caminhos, sem o teto de 14 níveis
 * do `caminhoDe` legado. Valor vazio de estilo some da expansão: é o
 * `::placeholder-color` ausente, que no legado nem entrava no registro.
 * @param {{locale?: string, linhas?: unknown, propriedades?: string[], estilos?: string[][], tags?: string[]}|unknown[]|null|undefined} despejo
 * @returns {{locale: string, linhas: Array<Record<string, unknown>>}}
 */
export function expandirDespejo(despejo) {
  if (Array.isArray(despejo)) {
    return {locale: '', linhas: /** @type {Array<Record<string, unknown>>} */ (despejo)};
  }
  const bruto = /** @type {{locale?: string, linhas?: unknown, propriedades?: string[], estilos?: string[][], tags?: string[]}|null|undefined} */ (despejo);
  const linhasBrutas = Array.isArray(bruto?.linhas) ? bruto.linhas : [];
  if (!linhasBrutas.length || !Array.isArray(linhasBrutas[0])) {
    return {
      locale: String(bruto?.locale || ''),
      linhas: /** @type {Array<Record<string, unknown>>} */ (linhasBrutas),
    };
  }
  const propriedades = bruto?.propriedades || [];
  const estilos = bruto?.estilos || [];
  const tags = bruto?.tags || [];
  /** @type {string[]} */
  const caminhos = [];
  const linhas = linhasBrutas.map((bruta) => {
    const [pai, indiceTag, nth, texto, attrs, rect, indiceEstilo, rectF] = /** @type {[number, number, number, string, object, number[], number, number[]|undefined]} */ (bruta);
    const tag = String(tags[indiceTag] || '');
    const caminho = pai < 0 ? 'body' : `${caminhos[pai]}>${tag}:nth-of-type(${nth})`;
    caminhos.push(caminho);
    /** @type {Record<string, string>} */
    const estilo = {};
    const valores = estilos[indiceEstilo] || [];
    propriedades.forEach((nome, i) => {
      if (valores[i] !== '') estilo[nome] = String(valores[i] ?? '');
    });
    return {caminho, tag, texto, attrs, rect, ...(Array.isArray(rectF) ? {rectF} : {}), estilo};
  });
  return {locale: String(bruto?.locale || ''), linhas};
}

/**
 * Normaliza um despejo para comparação: caminhos das bases isoladas
 * (diferentes por desenho entre os lados) viram `<BASE>`, relógio sai,
 * família de fonte perde aspas e caixa. Aceita o legado (array de
 * registros) e o despejo inteiro (legado ou compacto — expande antes).
 * @param {Array<object>|object} colecao @param {string[]} bases raízes a apagar
 * @returns {Array<Record<string, unknown>>}
 */
export function normalizarColecao(colecao, bases) {
  const linhas = Array.isArray(colecao) ? colecao : expandirDespejo(colecao).linhas;
  const apagarBases = (/** @type {string} */ valor) => {
    let saida = valor;
    for (const base of bases) if (base) saida = saida.split(base).join('<BASE>');
    return saida;
  };
  return linhas.map((linha) => {
    const registro = /** @type {Record<string, unknown>} */ (linha);
    /** @type {Record<string, string>} */
    const attrs = {};
    for (const [nome, valor] of Object.entries(/** @type {Record<string, string>} */ (registro.attrs || {}))) {
      attrs[nome] = apagarBases(String(valor));
    }
    /** @type {Record<string, string>} */
    const estilo = {};
    for (const [nome, valor] of Object.entries(/** @type {Record<string, string>} */ (registro.estilo || {}))) {
      estilo[nome] = nome === 'font-family'
        ? String(valor).replace(/["']/g, '').replace(/\s+/g, ' ').trim().toLowerCase()
        : String(valor);
    }
    const rectF = Array.isArray(registro.rectF)
      ? registro.rectF.map((n) => Math.round(Number(n) * 100) / 100)
      : undefined;
    return {
      caminho: String(registro.caminho || ''),
      tag: String(registro.tag || ''),
      texto: normalizarTexto(apagarBases(String(registro.texto || ''))),
      attrs,
      rect: /** @type {number[]} */ (registro.rect || []).map((n) => Math.round(Number(n))),
      ...(rectF ? {rectF} : {}),
      estilo,
    };
  });
}

/**
 * @param {number[]} a @param {number[]} b @param {number} tolerancia
 * @returns {boolean}
 */
function caixaIgual(a, b, tolerancia) {
  return a.length === b.length && a.every((valor, i) => Math.abs(valor - b[i]) <= tolerancia);
}

/**
 * Recorta um despejo à subárvore de um caminho (ex.: o diálogo da
 * tela): o fundo pode divergir por mecânica de semente fora do escopo
 * do par, e o recorte deixa isso explícito em vez de escondido.
 * @param {Array<Record<string, unknown>>} linhas @param {string} prefixo
 * @returns {Array<Record<string, unknown>>}
 */
export function filtrarEscopo(linhas, prefixo) {
  if (!prefixo) return linhas;
  return linhas.filter((linha) => {
    const caminho = String(linha.caminho || '');
    return caminho === prefixo || caminho.startsWith(`${prefixo}>`);
  });
}

/**
 * Compara dois despejos já normalizados, por caminho DOM. Ocorrências de
 * caminho repetido (ancestral invisível pulado no despejo) são casadas por
 * `emparelharCaminhos` — todas as ocorrências, não só a última — e caminho
 * repetido com contagem diferente entre os lados fica ambíguo: vira aviso
 * `CAMINHO-AMBIGUO` e não conta como falha.
 * @param {Array<Record<string, unknown>>} fiel
 * @param {Array<Record<string, unknown>>} porte
 * @param {{toleranciaPx?: number}} [opcoes]
 * @returns {{falhas: string[], avisos: string[], alinhamento: string[]}}
 */
export function compararEstruturas(fiel, porte, opcoes = {}) {
  const tolerancia = opcoes.toleranciaPx ?? 1;
  const {pares, avisos: avisosCaminho} = emparelharCaminhos(fiel, porte);
  const ocorrenciasFiel = agruparOcorrenciasPorCaminho(fiel);
  const ocorrenciasPorte = agruparOcorrenciasPorCaminho(porte);
  /** @type {string[]} */
  const falhas = [];
  /** @type {string[]} */
  const avisos = [...avisosCaminho];
  /** O par do pai direto de um registro, resolvendo por contenção quando o caminho do pai se repete. */
  const parDoPai = (/** @type {Record<string, unknown>} */ registroFiel) => {
    const caminho = String(registroFiel.caminho || '');
    const pai = caminho.slice(0, caminho.lastIndexOf('>'));
    if (!pai) return null;
    const paresPai = pares.get(pai);
    if (!paresPai) return null;
    if (paresPai.length === 1) return paresPai[0];
    const candidatos = paresPai.filter((par) => rectContem(
      /** @type {number[]} */ (par.fiel.rect), /** @type {number[]} */ (registroFiel.rect),
    ));
    return candidatos.length === 1 ? candidatos[0] : null;
  };
  for (const [caminho, listaFiel] of ocorrenciasFiel) {
    if (!ocorrenciasPorte.has(caminho)) {
      const registroFiel = listaFiel[listaFiel.length - 1];
      falhas.push(`FALTA-NO-PORTE ${caminho} <${registroFiel.tag}> "${String(registroFiel.texto || '').slice(0, 60)}"`);
      continue;
    }
    const paresDoCaminho = pares.get(caminho);
    if (!paresDoCaminho) continue; /* caminho ambíguo: aviso CAMINHO-AMBIGUO já emitido */
    for (const {fiel: registroFiel, porte: registroPorte} of paresDoCaminho) {
      if (registroFiel.texto !== registroPorte.texto) {
        falhas.push(`TEXTO ${caminho}: fiel="${String(registroFiel.texto).slice(0, 80)}" porte="${String(registroPorte.texto).slice(0, 80)}"`);
      }
      const attrsFiel = /** @type {Record<string, string>} */ (registroFiel.attrs);
      const attrsPorte = /** @type {Record<string, string>} */ (registroPorte.attrs);
      for (const nome of new Set([...Object.keys(attrsFiel), ...Object.keys(attrsPorte)])) {
        if (attrsFiel[nome] !== attrsPorte[nome]) {
          falhas.push(`ATTR ${caminho} ${nome}: fiel=${JSON.stringify(attrsFiel[nome] ?? null)} porte=${JSON.stringify(attrsPorte[nome] ?? null)}`);
        }
      }
      if (!caixaIgual(/** @type {number[]} */ (registroFiel.rect), /** @type {number[]} */ (registroPorte.rect), tolerancia)) {
        falhas.push(`CAIXA ${caminho}: fiel=${JSON.stringify(registroFiel.rect)} porte=${JSON.stringify(registroPorte.rect)}`);
      }
      const parPai = parDoPai(registroFiel);
      const paiIgual = Boolean(parPai)
        && caixaIgual(/** @type {number[]} */ (parPai.fiel.rect), /** @type {number[]} */ (parPai.porte.rect), tolerancia);
      const estiloFiel = /** @type {Record<string, string>} */ (registroFiel.estilo);
      const estiloPorte = /** @type {Record<string, string>} */ (registroPorte.estilo);
      for (const nome of new Set([...Object.keys(estiloFiel), ...Object.keys(estiloPorte)])) {
        if (estiloFiel[nome] === estiloPorte[nome]) continue;
        const metricaDeFonte = nome === 'font-size' || nome === 'font-family';
        if (metricaDeFonte && registroFiel.texto === registroPorte.texto && paiIgual) {
          avisos.push(`METRICA ${caminho} ${nome}: fiel=${estiloFiel[nome]} porte=${estiloPorte[nome]} (texto e caixa do pai iguais)`);
        } else {
          falhas.push(`ESTILO ${caminho} ${nome}: fiel=${estiloFiel[nome]} porte=${estiloPorte[nome]}`);
        }
      }
    }
  }
  /* ERROVISIVEL: texto de erro visível só no porte (normalizado fora
     do lado fiel) reprova o par com nome próprio, mesmo quando o
     caminho nem existe na fiel. Um aviso por texto distinto. */
  const textosFiel = new Set();
  for (const lista of ocorrenciasFiel.values()) {
    for (const registro of lista) textosFiel.add(normalizarTexto(String(registro.texto || '')));
  }
  const errosJaCitados = new Set();
  for (const listaPorte of ocorrenciasPorte.values()) {
    for (const registroPorte of listaPorte) {
      const texto = normalizarTexto(String(registroPorte.texto || ''));
      if (!texto || textosFiel.has(texto) || errosJaCitados.has(texto)) continue;
      if (!textoEhErroVisivel(texto)) continue;
      errosJaCitados.add(texto);
      falhas.push(`ERROVISIVEL ${String(registroPorte.caminho || '')}: "${texto.slice(0, 80)}"`);
    }
  }
  for (const [caminho, listaPorte] of ocorrenciasPorte) {
    if (ocorrenciasFiel.has(caminho)) continue;
    const registro = listaPorte[listaPorte.length - 1];
    falhas.push(`SOBRA-NO-PORTE ${caminho} <${registro.tag}> "${String(registro.texto || '').slice(0, 60)}"`);
  }
  const detalhe = compararAlinhamentoDetalhado(fiel, porte);
  const alinhamento = detalhe.falhas;
  falhas.push(...alinhamento);
  for (const aviso of detalhe.avisos) {
    if (!avisos.includes(aviso)) avisos.push(aviso);
  }
  return {falhas, avisos, alinhamento};
}

/* Textos de tempo/duração que o diálogo de Estatísticas exibe: a
   guarda de paridade do harness compara estes textos dos dois
   despejos — divergência aqui é relógio divergente, não estilo. */
const RE_TEMPO = /de estudo|neste bloco|melhor dia|minutos|menos de 1 min|\b\d{1,2}\s*min\b|\b\d+\s*h\b/i;

/**
 * Recolhe, em ordem e sem repetir, os textos/atributos de tempo de
 * um despejo estrutural (`linhas` de `despejarEstrutura`).
 * @param {Array<{texto?: string, attrs?: Record<string, string>}>} linhas
 * @returns {string[]}
 */
export function extrairTextosDeTempo(linhas) {
  const vistos = new Set();
  const textos = [];
  const recolher = (valor) => {
    const texto = String(valor || '').replace(/\s+/g, ' ').trim();
    if (!texto || vistos.has(texto)) return;
    if (RE_TEMPO.test(texto) || texto === '<1') {
      vistos.add(texto);
      textos.push(texto);
    }
  };
  for (const linha of linhas || []) {
    recolher(linha.texto);
    for (const valor of Object.values(linha.attrs || {})) recolher(valor);
  }
  return textos;
}
