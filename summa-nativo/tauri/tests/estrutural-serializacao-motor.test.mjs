// @ts-check
/* Serialização de motor no comparador estrutural, aceita só como aviso:
   - display flow-root (fiel) × -webkit-box (porte) com texto e caixa iguais e
     uma única propriedade divergente, ancorado em:
       * `.model-row-note`: span dentro de #model-pop (1.5.3
         desk/src/model-picker.css:142, -webkit-box + line-clamp:2);
       * `<q>` das Marcas: filho de form (marcas-form) ou descendente de
         role=region/aria-label=Marcas (marcas lista), 1.5.3
         desk/src/livros/leitor.css:60 (-webkit-box + line-clamp:3);
   - cor oklab/oklch/color-mix com mesma cor efetiva em sRGB 8 bits e alfa
     (delta 0 por canal; regra do Duet 16/12 20:25, comparar-cor-efetiva.mjs).
   Qualquer outro caso (fora da âncora, texto/caixa/outra propriedade
   divergente, ordem invertida, delta ≠ 0, rgb sem token) continua falha. */
import assert from 'node:assert/strict';
import test from 'node:test';

import {compararEstruturas} from '../scripts/estrutural.mjs';

const OKLAB_FIEL = 'oklab(0.640712 0.185871 -0.0035786 / 0.16)';
const OKLAB_PORTE = 'oklab(0.64071 0.185849 -0.003597 / 0.16)';
const FONTE = '"IBM Plex Sans", system-ui, sans-serif';
const ESTILO_BASE = {'font-family': FONTE, 'font-size': '13px', color: 'rgb(22, 22, 22)', 'background-color': 'rgba(0, 0, 0, 0)', display: 'flex'};

function linha(caminho, tag, texto, attrs, rect, estilo) {
  return {caminho, tag, texto, attrs, rect, estilo};
}

function parDe(caminhoRaiz, attrsRaiz, caminhoNo, opcoes = {}) {
  const {
    tagNo = 'span', textoFiel = '200 mil · visão · US$ 1/2 por milhão de tokens', textoPorte = textoFiel,
    displayFiel = 'flow-root', displayPorte = '-webkit-box',
    rectFiel = [100, 200, 200, 18], rectPorte = rectFiel,
    estiloFielExtra = {}, estiloPorteExtra = {},
  } = opcoes;
  const raiz = [linha(caminhoRaiz, 'div', '', attrsRaiz, [100, 100, 300, 200], {...ESTILO_BASE})];
  const copiar = (lista) => lista.map((item) => ({...item, attrs: {...item.attrs}, rect: [...item.rect], estilo: {...item.estilo}}));
  return {
    fiel: [...copiar(raiz), linha(caminhoNo, tagNo, textoFiel, {}, rectFiel,
      {...ESTILO_BASE, display: displayFiel, ...estiloFielExtra})],
    porte: [...copiar(raiz), linha(caminhoNo, tagNo, textoPorte, {}, rectPorte,
      {...ESTILO_BASE, display: displayPorte, ...estiloPorteExtra})],
  };
}

const POP = 'body>main:nth-of-type(1)>aside:nth-of-type(1)>div:nth-of-type(8)';
const NOTA = `${POP}>div:nth-of-type(2)>div:nth-of-type(1)>div:nth-of-type(2)>span:nth-of-type(1)>span:nth-of-type(1)`;
const REGIAO_MARCAS = 'body>main:nth-of-type(1)>section:nth-of-type(1)>div:nth-of-type(6)';
const Q_LISTA = `${REGIAO_MARCAS}>div:nth-of-type(2)>button:nth-of-type(1)>q:nth-of-type(1)`;
const FORM_MARCAS = `${REGIAO_MARCAS}>form:nth-of-type(1)`;
const Q_FORM = `${FORM_MARCAS}>q:nth-of-type(1)`;

function avisosDe(resultado, padrao) {
  return resultado.avisos.filter((aviso) => padrao.test(aviso));
}

function falhasDe(resultado, padrao) {
  return resultado.falhas.filter((falha) => padrao.test(falha));
}

test('model-row-note em #model-pop: flow-root × -webkit-box vira aviso (81 nós reais do lote Q)', () => {
  const {fiel, porte} = parDe(POP, {id: 'model-pop', role: 'dialog'}, NOTA);
  const resultado = compararEstruturas(fiel, porte);
  assert.deepEqual(resultado.falhas, [], `sem falhas; recebido ${JSON.stringify(resultado.falhas)}`);
  assert.equal(avisosDe(resultado, /model-row-note/).length, 1, `aviso nomeia model-row-note; recebido ${JSON.stringify(resultado.avisos)}`);
  assert.match(resultado.avisos[0], /display: fiel=flow-root porte=-webkit-box/);
  /* 1 px de caixa segue a tolerância normal do comparador */
  const umPx = parDe(POP, {id: 'model-pop'}, NOTA, {rectPorte: [100, 201, 200, 18]});
  assert.deepEqual(compararEstruturas(umPx.fiel, umPx.porte).falhas, []);
  assert.equal(avisosDe(compararEstruturas(umPx.fiel, umPx.porte), /model-row-note/).length, 1);
});

test('model-row-note: negativos continuam falha (fora do #model-pop, tag, texto, caixa, outra props ou ordem invertida)', () => {
  const fora = parDe(POP, {id: 'outro-pop'}, NOTA);
  const rFora = compararEstruturas(fora.fiel, fora.porte);
  assert.ok(falhasDe(rFora, /^ESTILO .* display: fiel=flow-root porte=-webkit-box/).length === 1, 'fora do #model-pop falha');
  assert.equal(avisosDe(rFora, /model-row-note/).length, 0);

  const naoSpan = parDe(POP, {id: 'model-pop'}, NOTA, {tagNo: 'div'});
  assert.ok(falhasDe(compararEstruturas(naoSpan.fiel, naoSpan.porte), /^ESTILO .* display:/).length === 1, 'div falha');

  const texto = parDe(POP, {id: 'model-pop'}, NOTA, {textoPorte: 'Outro texto'});
  const rTexto = compararEstruturas(texto.fiel, texto.porte);
  assert.ok(falhasDe(rTexto, /^TEXTO /).length === 1, 'texto diferente falha');
  assert.ok(falhasDe(rTexto, /^ESTILO .* display:/).length === 1, 'display também falha com texto diferente');
  assert.equal(avisosDe(rTexto, /model-row-note/).length, 0);

  const caixa = parDe(POP, {id: 'model-pop'}, NOTA, {rectPorte: [100, 200, 200, 40]});
  const rCaixa = compararEstruturas(caixa.fiel, caixa.porte);
  assert.ok(falhasDe(rCaixa, /^CAIXA /).length === 1, 'caixa diferente falha');
  assert.ok(falhasDe(rCaixa, /^ESTILO .* display:/).length === 1, 'display também falha com caixa diferente');
  assert.equal(avisosDe(rCaixa, /model-row-note/).length, 0);

  const outra = parDe(POP, {id: 'model-pop'}, NOTA, {estiloPorteExtra: {color: 'rgb(0, 0, 0)'}});
  const rOutra = compararEstruturas(outra.fiel, outra.porte);
  assert.ok(falhasDe(rOutra, / color: fiel=rgb\(22, 22, 22\) porte=rgb\(0, 0, 0\)/).length === 1, 'outra propriedade falha');
  assert.ok(falhasDe(rOutra, /^ESTILO .* display:/).length === 1, 'display não é aceito quando outra propriedade diverge');
  assert.equal(avisosDe(rOutra, /model-row-note/).length, 0);

  const invertido = parDe(POP, {id: 'model-pop'}, NOTA, {displayFiel: '-webkit-box', displayPorte: 'flow-root'});
  const rInv = compararEstruturas(invertido.fiel, invertido.porte);
  assert.ok(falhasDe(rInv, /^ESTILO .* display: fiel=-webkit-box porte=flow-root/).length === 1, 'ordem invertida falha');
  assert.equal(avisosDe(rInv, /model-row-note/).length, 0);

  for (const [df, dp] of [['block', '-webkit-box'], ['flow-root', 'block']]) {
    const outro = parDe(POP, {id: 'model-pop'}, NOTA, {displayFiel: df, displayPorte: dp});
    assert.ok(falhasDe(compararEstruturas(outro.fiel, outro.porte), /^ESTILO .* display:/).length === 1, `${df} × ${dp} falha`);
  }
});

test('q das Marcas (lista em region e formulario) com flow-root × -webkit-box vira aviso; fora da âncora falha', () => {
  const raizLista = [linha(REGIAO_MARCAS, 'div', '', {role: 'region', 'aria-label': 'Marcas'}, [100, 100, 300, 200], ESTILO_BASE),
    linha(`${REGIAO_MARCAS}>div:nth-of-type(2)`, 'div', '', {}, [100, 120, 300, 100], ESTILO_BASE),
    linha(`${REGIAO_MARCAS}>div:nth-of-type(2)>button:nth-of-type(1)`, 'button', '', {}, [100, 120, 300, 60], ESTILO_BASE)];
  const texto = 'A matriz A e diagonalizavel'.repeat(3).slice(0, 120);
  const copiar = (lista) => lista.map((item) => ({...item, attrs: {...item.attrs}, rect: [...item.rect], estilo: {...item.estilo}}));
  const fiel = [...copiar(raizLista), linha(Q_LISTA, 'q', texto, {}, [104, 144, 280, 50], {...ESTILO_BASE, display: 'flow-root'})];
  const porte = [...copiar(raizLista), linha(Q_LISTA, 'q', texto, {}, [104, 144, 280, 50], {...ESTILO_BASE, display: '-webkit-box'})];
  const r = compararEstruturas(fiel, porte);
  assert.deepEqual(r.falhas, [], `sem falhas; recebido ${JSON.stringify(r.falhas)}`);
  assert.equal(avisosDe(r, /marcas q/).length, 1, `aviso nomeia marcas q; recebido ${JSON.stringify(r.avisos)}`);

  const raizForm = [linha(FORM_MARCAS, 'form', '', {}, [100, 100, 300, 200], ESTILO_BASE)];
  const ff = [...copiar(raizForm), linha(Q_FORM, 'q', texto, {}, [104, 144, 280, 50], {...ESTILO_BASE, display: 'flow-root'})];
  const fp = [...copiar(raizForm), linha(Q_FORM, 'q', texto, {}, [104, 144, 280, 50], {...ESTILO_BASE, display: '-webkit-box'})];
  const rf = compararEstruturas(ff, fp);
  assert.deepEqual(rf.falhas, [], `form sem falhas; recebido ${JSON.stringify(rf.falhas)}`);
  assert.equal(avisosDe(rf, /marcas q/).length, 1);

  const semAncora = parDe('body>main:nth-of-type(1)>section:nth-of-type(1)>div:nth-of-type(9)', {}, Q_LISTA, {tagNo: 'q', textoFiel: texto});
  const rSem = compararEstruturas(semAncora.fiel, semAncora.porte);
  assert.ok(falhasDe(rSem, /^ESTILO .* display:/).length === 1, 'q fora da region/form falha');
  assert.equal(avisosDe(rSem, /marcas q/).length, 0);

  const tagErrada = parDe(REGIAO_MARCAS, {role: 'region', 'aria-label': 'Marcas'}, Q_LISTA, {tagNo: 'span', textoFiel: texto});
  assert.ok(falhasDe(compararEstruturas(tagErrada.fiel, tagErrada.porte), /^ESTILO .* display:/).length === 1, 'span no lugar do q falha');

  const regiaoOutra = parDe(REGIAO_MARCAS, {role: 'region', 'aria-label': 'Sumário'}, Q_LISTA, {tagNo: 'q', textoFiel: texto});
  assert.ok(falhasDe(compararEstruturas(regiaoOutra.fiel, regiaoOutra.porte), /^ESTILO .* display:/).length === 1, 'region de outro aria não aceita');
});

test('oklab/color-mix: aviso só com delta 0 por canal e alfa; delta ≠ 0, rgb sem token ou formato inválido falha', () => {
  const base = [linha('body>main:nth-of-type(1)', 'main', '', {}, [0, 0, 500, 400], ESTILO_BASE)];
  const no = 'body>main:nth-of-type(1)>span:nth-of-type(1)';
  const estilo = (cor) => ({...ESTILO_BASE, 'background-color': cor});
  const montar = (corFiel, corPorte, prop = 'background-color', tag = 'span') => ({
    fiel: [...base.map((l) => ({...l, estilo: {...l.estilo}})), linha(no, tag, 'MP', {}, [100, 100, 24, 24], {...ESTILO_BASE, [prop]: corFiel})],
    porte: [...base.map((l) => ({...l, estilo: {...l.estilo}})), linha(no, tag, 'MP', {}, [100, 100, 24, 24], {...ESTILO_BASE, [prop]: corPorte})],
  });

  const zero = montar(OKLAB_FIEL, OKLAB_PORTE);
  const rZero = compararEstruturas(zero.fiel, zero.porte);
  assert.deepEqual(rZero.falhas, [], `delta 0 sem falhas; recebido ${JSON.stringify(rZero.falhas)}`);
  assert.equal(avisosDe(rZero, /^SERIALIZACAO .*background-color/).length, 1, `aviso SERIALIZACAO; recebido ${JSON.stringify(rZero.avisos)}`);
  assert.match(rZero.avisos[rZero.avisos.length - 1], /rgb\(224, 80, 138\) alfa 40\.80\/255; delta 0/);

  const delta = montar(OKLAB_FIEL, 'oklab(0.66 0.185849 -0.003597 / 0.16)');
  const rDelta = compararEstruturas(delta.fiel, delta.porte);
  assert.ok(falhasDe(rDelta, /^ESTILO .* background-color: fiel=oklab\(/).length === 1, 'delta != 0 continua falha');
  assert.equal(avisosDe(rDelta, /SERIALIZACAO/).length, 0);

  const alfa = montar(OKLAB_FIEL, 'oklab(0.64071 0.185849 -0.003597 / 0.2)');
  const rAlfa = compararEstruturas(alfa.fiel, alfa.porte);
  assert.ok(falhasDe(rAlfa, /^ESTILO .* background-color:/).length === 1, 'alfa diferente continua falha');
  assert.equal(avisosDe(rAlfa, /SERIALIZACAO/).length, 0);

  const rgbSemToken = montar('rgb(224, 80, 138)', 'rgb(225, 80, 138)');
  const rRgb = compararEstruturas(rgbSemToken.fiel, rgbSemToken.porte);
  assert.ok(falhasDe(rRgb, /^ESTILO .* background-color:/).length === 1, 'rgb sem oklab/color-mix continua falha');
  assert.equal(avisosDe(rRgb, /SERIALIZACAO/).length, 0);

  const invalido = montar(OKLAB_FIEL, 'oklab(valor-ruim)');
  const rInvalido = compararEstruturas(invalido.fiel, invalido.porte);
  assert.ok(falhasDe(rInvalido, /^ESTILO .* background-color:/).length === 1, 'oklab inválido continua falha (não lança)');
  assert.equal(avisosDe(rInvalido, /SERIALIZACAO/).length, 0);

  const propNaoCor = montar(OKLAB_FIEL, OKLAB_PORTE, 'border-top-style');
  const rNaoCor = compararEstruturas(propNaoCor.fiel, propNaoCor.porte);
  assert.ok(falhasDe(rNaoCor, /^ESTILO .* border-top-style:/).length === 1, 'propriedade não-cor não aceita');
  assert.equal(avisosDe(rNaoCor, /SERIALIZACAO/).length, 0);

  const corTexto = montar(OKLAB_FIEL, OKLAB_PORTE, 'color');
  const rTexto = compararEstruturas(corTexto.fiel, corTexto.porte);
  assert.deepEqual(rTexto.falhas, [], 'propriedade color com delta 0 vira aviso');
  assert.equal(avisosDe(rTexto, /^SERIALIZACAO .*color/).length, 1);
});
