// @ts-check
/* Diálogo Sobre × `line-height: normal` (fatia line-height-normal-fiel,
   17/12): sem `line-height` declarado, o `normal` do WebKit mede menos
   que o Chromium da fiel nos textos Plex de 12px (16×15), 11px
   (14,5×14), 14px (18,5×18) etc — medido por fonte × tamanho
   (`capturas-line-height-normal/fiel.json` × `porte-webkit.json`). O
   antigo bloco escrito à mão em `#about-dialog` foi substituído pelo CSS
   gerado de `scripts/gerar-line-height-normal.mjs`, que lê as folhas fiéis
   e cobre também as demais telas; o bloco do Sobre sai do mesmo gerador.
   Sem a correção este teste falha: o shim não aplica o CSS gerado, a
   casca.html fica sem o CSS atual ou uma regra do Sobre diverge da tabela
   medida / da regra fiel. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

import {CSS_LINE_HEIGHT_NORMAL} from '../casca-real/line-height-normal-gerado.mjs';

const shim = readFileSync(new URL('../casca-real/shim-boot.mjs', import.meta.url), 'utf8');
const casca = readFileSync(new URL('../casca.html', import.meta.url), 'utf8');
const cssSobre = readFileSync(new URL('../casca-real/src/help-about.css', import.meta.url), 'utf8');
const cssTokens = readFileSync(new URL('../casca-real/style.css', import.meta.url), 'utf8');
const medidoFiel = JSON.parse(readFileSync(new URL('../capturas-line-height-normal/fiel.json', import.meta.url), 'utf8'));
const medidoWebkit = JSON.parse(readFileSync(new URL('../capturas-line-height-normal/porte-webkit.json', import.meta.url), 'utf8'));

/** Extrai a fonte da função do shim (mesmo recorte dos outros testes). */
function fonteDaFuncao(nome) {
  const inicio = shim.indexOf(`function ${nome}()`);
  if (inicio < 0) {
    throw new Error(`função ${nome} não achada no shim-boot.mjs (recebido: ausente; esperado: definição presente)`);
  }
  const fim = shim.indexOf('\n}\n', inicio);
  if (fim < 0) throw new Error(`fim da função ${nome} não achado no shim-boot.mjs`);
  return shim.slice(inicio, fim + 3);
}

/** Roda o override de line-height normal contra um documento falso mínimo. */
function rodarOverride() {
  const anexados = [];
  const documentoFalso = {
    head: {appendChild: (el) => anexados.push(el)},
    getElementById: (id) => anexados.find((el) => el.id === id) || null,
    createElement: (tag) => ({tagName: tag, id: '', textContent: ''}),
  };
  const registros = [];
  const rodar = new Function('document', 'registrarReal', 'CSS_LINE_HEIGHT_NORMAL',
    `${fonteDaFuncao('aplicarEstiloLineHeightNormal')}\nreturn aplicarEstiloLineHeightNormal();`);
  rodar(documentoFalso, (nome, mensagem) => registros.push([nome, mensagem]), CSS_LINE_HEIGHT_NORMAL);
  return {anexados, registros, rodar: () => rodar(documentoFalso, () => {}, CSS_LINE_HEIGHT_NORMAL)};
}

/** Regras `seletor{line-height:Vpx}` do texto CSS aplicado. */
function regrasDe(css) {
  const regras = [];
  for (const achado of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const corpo = achado[2];
    const lh = /(?:^|;)line-height:([0-9.]+)px(?:;|$)/.exec(corpo);
    if (!lh) continue;
    for (const seletor of achado[1].split(',').map((s) => s.trim()).filter(Boolean)) {
      regras.push({seletor, valorPx: Number(lh[1])});
    }
  }
  return regras;
}

/** Tokens --fs-* do :root de style.css (a escala do app). */
function tokensDaEscala() {
  const bloco = /:root\{([^}]*)\}/.exec(cssTokens);
  if (!bloco) throw new Error('style.css sem bloco :root (recebido: ausente; esperado os tokens --fs-*)');
  const tokens = {};
  for (const m of bloco[1].matchAll(/(--fs-[a-z0-9]+):([0-9.]+)px/g)) tokens[m[1]] = Number(m[2]);
  return tokens;
}

/** Regra da fiel (help-about.css) que declara `font-size` para o seletor. */
function regraDaFiel(seletor) {
  for (const achado of cssSobre.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const seletores = achado[1].split(',').map((s) => s.replace(/\/\*[\s\S]*?\*\//g, '').trim()).filter(Boolean);
    if (!seletores.includes(seletor)) continue;
    if (/font-size\s*:/.test(achado[2])) return achado[2];
  }
  return null;
}

/** Altura normal medida do motor para (família, tamanho) na sonda. */
function caixaMedida(medicao, familia, tamanhoPx) {
  const celula = medicao.celulas.find((c) => c.familia === familia && !c.italica && c.peso === 400 && c.tamanhoPx === tamanhoPx);
  if (!celula) throw new Error(`sonda sem célula ${familia}@${tamanhoPx}px (recebido: ausente; esperado a grade medida)`);
  return celula.caixaAltura;
}

const TOKENS = tokensDaEscala();
const SELETORES_SOBRE = ['.about-lead', '.about-update .update-text', '.about-notice .update-text',
  '.about-notice .notice-btn', '.about-installer-switch button', '.about-section-head h3', '.component-head',
  '.component-link', '.component-update', '.run-line', '.about-credits h3', '.about-by', '.component-ahead',
  '.component-wait', '.run-command', '.update-notes', '.about-repo'];

test('shim aplica o CSS gerado uma vez, com log REAL, e não guarda o bloco à mão do Sobre', () => {
  const {anexados, registros, rodar} = rodarOverride();
  assert.equal(anexados.length, 1, 'um <style> anexado ao <head> pelo override');
  assert.equal(anexados[0].id, 'shim-line-height-normal');
  assert.equal(anexados[0].textContent, CSS_LINE_HEIGHT_NORMAL, 'estilo aplicado é o CSS gerado versionado');
  assert.ok(anexados[0].textContent.includes('.about-lead{line-height:16px}'), 'regra do Sobre presente no CSS gerado');
  assert.ok(!shim.includes('shim-sobre-line-height'), 'bloco à mão do Sobre removido do shim (sai do gerador)');
  assert.ok(registros.some(([nome]) => nome === 'lineHeightNormal'), 'override registrado no log REAL');
  rodar();
  assert.equal(anexados.length, 1, 'segunda chamada não anexa outro <style> (guarda de idempotência)');
});

test('cada seletor do Sobre no CSS gerado confere com a tabela medida na fiel', () => {
  const regras = regrasDe(CSS_LINE_HEIGHT_NORMAL);
  const porSeletor = new Map(regras.map((r) => [r.seletor, r.valorPx]));
  for (const seletor of SELETORES_SOBRE) {
    const valor = porSeletor.get(seletor);
    assert.notEqual(valor, undefined, `${seletor}: regra ausente no CSS gerado (esperado o seletor do Sobre do gerador)`);
    const corpoFiel = regraDaFiel(seletor);
    assert.ok(corpoFiel, `${seletor}: seletor sem regra com font-size em help-about.css (esperado o dono do font-size na fiel)`);
    assert.ok(!/line-height\s*:/.test(corpoFiel), `${seletor}: a regra da fiel já declara line-height; computado não é normal`);
    const token = /font-size\s*:\s*var\((--fs-[a-z0-9]+)\)/.exec(corpoFiel);
    assert.ok(token && TOKENS[token[1]], `${seletor}: font-size da fiel não é token da escala (recebido ${JSON.stringify(token?.[1])}; esperado var(--fs-*))`);
    const familia = /font-family\s*:\s*var\(--font-mono\)/.test(corpoFiel) ? 'mono' : 'sans';
    const tamanhoPx = TOKENS[token[1]];
    const fiel = caixaMedida(medidoFiel, familia, tamanhoPx);
    const webkit = caixaMedida(medidoWebkit, familia, tamanhoPx);
    assert.equal(valor, fiel, `${seletor} (${familia} ${tamanhoPx}px): line-height ${valor}px diverge da caixa normal medida na fiel (${fiel}px)`);
    assert.notEqual(fiel, webkit, `${seletor}: ${familia} ${tamanhoPx}px já mede igual nos dois motores; regra desnecessária`);
  }
  for (const fora of ['.about-name', '.about-origin', '.component-hint', '.run-warn', '.about-license', '.about-credits ul']) {
    assert.ok(!porSeletor.has(fora), `${fora}: regra com line-height explícito na fiel deveria ficar fora do gerador`);
  }
});

test('casca.html regenerado carrega o CSS gerado com as mesmas regras do shim', () => {
  assert.ok(casca.includes('shim-line-height-normal'), 'o bloco embutido da casca.html tem o marcador do override');
  assert.ok(casca.includes(`const CSS_LINE_HEIGHT_NORMAL = ${JSON.stringify(CSS_LINE_HEIGHT_NORMAL)};`),
    'casca.html tem o módulo gerado atual (rode gerar-shim-casca se divergir)');
});

test('CSS vendorizado da fiel segue sem line-height nas regras medidas do Sobre', () => {
  for (const seletor of SELETORES_SOBRE) {
    const corpo = regraDaFiel(seletor);
    assert.ok(corpo, `help-about.css: regra de ${seletor} ausente`);
    assert.ok(!/line-height\s*:/.test(corpo), `help-about.css: ${seletor} ganhou line-height (a fiel é intocável; a correção é só no shim)`);
  }
});
