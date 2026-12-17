// @ts-check
/* Diálogo Sobre × `line-height: normal` (fatia line-height-normal,
   17/12): sem `line-height` declarado, o `normal` do WebKit mede 1px
   menos por linha que o Chromium da fiel nos textos Plex de 12px
   (16px × 15px) e 0,5px em 11px (14,5px × 14px) — medido por fonte ×
   tamanho na sonda da fatia (`capturas-line-height-normal/fiel.json` ×
   `porte-webkit.json`). No r2 do par do Sobre, 18 caixas `normal` por
   tema ficam 1px mais baixas no porte e o diálogo fecha em 358px
   contra 362px da fiel. O override do shim fixa os valores medidos na
   fiel, escopados em `#about-dialog`, só nos seletores do Sobre cujo
   computado lá é `normal`; o CSS vendorizado fica intocado. Sem a
   correção este teste falha: a regra some do shim/casca, um valor
   diverge da tabela medida ou o escopo vaza para fora do Sobre. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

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

/** Roda o override do Sobre contra um documento falso mínimo. */
function rodarOverride() {
  const anexados = [];
  const documentoFalso = {
    head: {appendChild: (el) => anexados.push(el)},
    getElementById: (id) => anexados.find((el) => el.id === id) || null,
    createElement: (tag) => ({tagName: tag, id: '', textContent: ''}),
  };
  const registros = [];
  const rodar = new Function('document', 'registrarReal',
    `${fonteDaFuncao('aplicarEstiloSobreLineHeight')}\nreturn aplicarEstiloSobreLineHeight();`);
  rodar(documentoFalso, (nome, mensagem) => registros.push([nome, mensagem]));
  return {anexados, registros, rodar: () => rodar(documentoFalso, () => {})};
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

test('override do Sobre aplica as regras medidas uma vez e registra no log REAL', () => {
  const {anexados, registros, rodar} = rodarOverride();
  assert.equal(anexados.length, 1, 'um <style> anexado ao <head> pelo override');
  assert.equal(anexados[0].id, 'shim-sobre-line-height');
  const regras = regrasDe(anexados[0].textContent);
  assert.ok(regras.length >= 14, `esperado o conjunto de regras do Sobre; recebido ${regras.length} regra(s)`);
  for (const {seletor} of regras) {
    assert.ok(seletor.startsWith('#about-dialog '), `regra fora do escopo do Sobre: ${seletor} (esperado prefixo "#about-dialog ")`);
  }
  assert.ok(registros.some(([nome]) => nome === 'sobreLineHeight'), 'override registrado no log REAL');
  rodar();
  assert.equal(anexados.length, 1, 'segunda chamada não anexa outro <style> (guarda de idempotência)');
});

test('cada regra do Sobre confere com a tabela medida na fiel para o tamanho do seletor', () => {
  const {anexados} = rodarOverride();
  const regras = regrasDe(anexados[0].textContent);
  const vistas = new Set();
  for (const regra of regras) {
    const seletor = regra.seletor.replace(/^#about-dialog /, '');
    vistas.add(seletor);
    const corpoFiel = regraDaFiel(seletor);
    assert.ok(corpoFiel, `${seletor}: seletor sem regra com font-size em help-about.css (esperado o dono do font-size na fiel)`);
    assert.ok(!/line-height\s*:/.test(corpoFiel), `${seletor}: a regra da fiel já declara line-height; computado não é normal`);
    const token = /font-size\s*:\s*var\((--fs-[a-z0-9]+)\)/.exec(corpoFiel);
    assert.ok(token && TOKENS[token[1]], `${seletor}: font-size da fiel não é token da escala (recebido ${JSON.stringify(token?.[1])}; esperado var(--fs-*))`);
    const familia = /font-family\s*:\s*var\(--font-mono\)/.test(corpoFiel) ? 'mono' : 'sans';
    const tamanhoPx = TOKENS[token[1]];
    const fiel = caixaMedida(medidoFiel, familia, tamanhoPx);
    const webkit = caixaMedida(medidoWebkit, familia, tamanhoPx);
    assert.equal(regra.valorPx, fiel, `${seletor} (${familia} ${tamanhoPx}px): line-height ${regra.valorPx}px diverge da caixa normal medida na fiel (${fiel}px)`);
    assert.notEqual(fiel, webkit, `${seletor}: ${familia} ${tamanhoPx}px já mede igual nos dois motores; regra desnecessária`);
  }
  for (const exigido of ['.about-lead', '.about-update .update-text', '.about-section-head h3', '.component-head', '.about-by', '.component-ahead', '.component-wait', '.run-command', '.about-repo']) {
    assert.ok(vistas.has(exigido), `regra ausente para ${exigido} (esperado o seletor listado no relatório da fatia)`);
  }
});

test('casca.html regenerado carrega o override do Sobre com as mesmas regras do shim', () => {
  const {anexados} = rodarOverride();
  assert.ok(casca.includes('shim-sobre-line-height'), 'o bloco embutido da casca.html tem o marcador do override');
  for (const trecho of anexados[0].textContent.split(/(?<=\})/).filter(Boolean)) {
    assert.ok(casca.includes(trecho), `regra ${trecho} ausente no bloco gerado da casca.html`);
  }
});

test('CSS vendorizado da fiel segue sem line-height nas regras medidas do Sobre', () => {
  for (const seletor of ['.about-lead', '.about-update .update-text', '.about-section-head h3', '.component-head', '.about-by', '.component-ahead', '.component-wait', '.run-command', '.about-repo']) {
    const corpo = regraDaFiel(seletor);
    assert.ok(corpo, `help-about.css: regra de ${seletor} ausente`);
    assert.ok(!/line-height\s*:/.test(corpo), `help-about.css: ${seletor} ganhou line-height (a fiel é intocável; a correção é só no shim)`);
  }
});
