// @ts-check
/* Varredura de paridade, camada estrutural: a fonte do despejo vive no
   shim entre marcadores (a mesma roda na fiel via CDP), a sonda
   `estrutura` está na allowlist e no despacho antes do lateral, o
   comparador reprova texto/atributo/presença/cor e tolera só 1 px de
   caixa (métrica de fonte vira aviso com texto e pai iguais), o
   cenário config do b6 trava pt-BR na semente (causa do inglês da
   galeria v1, 14/12) e o override do spinner do campo "p." fica só
   nos pseudo-elementos (G2, 14/12). */
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {dirname, join} from 'node:path';
import {test} from 'node:test';
import {fileURLToPath} from 'node:url';

import {compararEstruturas, expandirDespejo, extrairFonteDespejo, filtrarEscopo, normalizarColecao} from '../scripts/estrutural.mjs';
import {modoDeProvaAceito} from './apoio-modos-prova.mjs';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..');
const ler = (/** @type {string} */ rel) => readFileSync(join(RAIZ, rel), 'utf8');

test('o CSP permite executar o shim embutido antes do renderer', () => {
  const html = ler('casca.html').replace(/\r\n?/g, '\n');
  const bloco = html.match(/<script>(\n\/\* Shim da casca embutido[\s\S]*?\n)<\/script>/)?.[1];
  const politica = html.match(/http-equiv="Content-Security-Policy" content="([^"]+)"/)?.[1];
  assert.ok(bloco && politica);
  const hash = createHash('sha256').update(bloco).digest('base64');
  const scripts = politica.split(';').map((diretiva) => diretiva.trim().split(/\s+/))
    .find(([nome]) => nome === 'script-src');
  assert.ok(scripts?.includes(`'sha256-${hash}'`), `script-src não permite o shim: sha256-${hash}`);
});

test('a fonte do despejo está entre marcadores e não chama a costura', () => {
  const shim = ler('casca-real/shim-boot.mjs');
  const fonte = extrairFonteDespejo(shim);
  assert.match(fonte, /function despejarEstrutura\(\)/, 'a função mora entre os marcadores');
  assert.doesNotMatch(fonte, /invoke\(/, 'autônoma: roda na fiel sem a costura do Tauri');
  assert.throws(() => extrairFonteDespejo('sem marcadores'), /esperado: \/\* INICIO-ESTRUTURAL \*\//);
});

test('sonda estrutura: allowlist, despacho antes do lateral', () => {
  assert.ok(modoDeProvaAceito('estrutura'), 'lado_prova_de aceita estrutura');
  const shim = ler('casca-real/shim-boot.mjs');
  const idxEstrutura = shim.indexOf("modo === 'estrutura'");
  const idxLateral = shim.indexOf('else if (modo) await sondarProvaLateral(modo);');
  assert.ok(idxEstrutura >= 0 && idxLateral > idxEstrutura, 'o despacho da estrutura vem antes do lateral genérico');
  assert.match(shim, /registrarReal\('estruturaB64'/, 'a reserva em pedaços continua para o desk.log');
  assert.match(shim, /casca_ggb_guardados_gravar/, 'o canal principal grava nas guardadas (o log rotaciona e perde o começo)');
  assert.match(shim, /chave: 'sonda-estrutura'/, 'chave fixa do despejo da varredura');
});

test('comparador: texto, presença, atributo e cor reprovam; 1 px passa, 2 px reprova', () => {
  const base = [{
    caminho: 'body>div:nth-of-type(1)>p:nth-of-type(1)', tag: 'p', texto: 'Limite',
    attrs: {'aria-label': 'ler'}, rect: [10, 10, 100, 20],
    estilo: {color: 'rgb(0, 0, 0)', 'font-size': '16px'},
  }];
  const copia = () => JSON.parse(JSON.stringify(base));
  assert.deepEqual(compararEstruturas(copia(), copia()), {falhas: [], avisos: [], alinhamento: []});
  const trocouTexto = copia(); trocouTexto[0].texto = 'Settings';
  assert.match(compararEstruturas(base, trocouTexto).falhas[0], /^TEXTO /);
  assert.match(compararEstruturas(base, []).falhas[0], /^FALTA-NO-PORTE /);
  assert.match(compararEstruturas([], base).falhas[0], /^SOBRA-NO-PORTE /);
  const trocouAttr = copia(); trocouAttr[0].attrs['aria-label'] = 'read';
  assert.match(compararEstruturas(base, trocouAttr).falhas[0], /^ATTR /);
  const trocouCor = copia(); trocouCor[0].estilo.color = 'rgb(255, 0, 0)';
  assert.match(compararEstruturas(base, trocouCor).falhas[0], /^ESTILO .* color:/);
  const umPx = copia(); umPx[0].rect = [11, 10, 101, 20];
  assert.deepEqual(compararEstruturas(base, umPx).falhas, []);
  const doisPx = copia(); doisPx[0].rect = [12, 10, 100, 20];
  assert.match(compararEstruturas(base, doisPx).falhas[0], /^CAIXA /);
});

test('comparador: métrica de fonte é aviso só com texto e caixa do pai iguais', () => {
  const fiel = [
    {caminho: 'body>div:nth-of-type(1)', tag: 'div', texto: '', attrs: {}, rect: [0, 0, 200, 40], estilo: {}},
    {caminho: 'body>div:nth-of-type(1)>p:nth-of-type(1)', tag: 'p', texto: 'Limite', attrs: {}, rect: [10, 10, 100, 20], estilo: {'font-size': '16px'}},
  ];
  const porte = JSON.parse(JSON.stringify(fiel));
  porte[1].estilo['font-size'] = '15px';
  const resultado = compararEstruturas(fiel, porte);
  assert.deepEqual(resultado.falhas, []);
  assert.match(resultado.avisos[0], /^METRICA .*font-size/);
  const porteTexto = JSON.parse(JSON.stringify(porte));
  porteTexto[1].texto = 'Outro';
  assert.ok(compararEstruturas(fiel, porteTexto).falhas.some((f) => f.includes('font-size')), 'sem texto igual, a métrica reprova');
});

test('recorte de escopo: só a subárvore do prefixo entra na comparação', () => {
  const linhas = [
    {caminho: 'body>header:nth-of-type(1)', tag: 'header', texto: 'fundo', attrs: {}, rect: [0, 0, 9, 9], estilo: {}},
    {caminho: 'body>dialog:nth-of-type(8)', tag: 'dialog', texto: '', attrs: {}, rect: [0, 0, 9, 9], estilo: {}},
    {caminho: 'body>dialog:nth-of-type(8)>form:nth-of-type(1)', tag: 'form', texto: '', attrs: {}, rect: [0, 0, 9, 9], estilo: {}},
    {caminho: 'body>dialog:nth-of-type(89)>form:nth-of-type(1)', tag: 'form', texto: 'irmão', attrs: {}, rect: [0, 0, 9, 9], estilo: {}},
  ];
  const recorte = filtrarEscopo(linhas, 'body>dialog:nth-of-type(8)');
  assert.equal(recorte.length, 2, 'o prefixo não casa dialog:nth-of-type(89)');
  assert.equal(filtrarEscopo(linhas, '').length, 4, 'sem prefixo, nada é cortado');
});

test('normalização: bases isoladas e relógio somem dos dois lados', () => {
  const linhas = [{
    caminho: 'body>div:nth-of-type(1)', tag: 'div', texto: 'Sessão de 14/12, 00:02 — 3 h 30 min',
    attrs: {value: '/tmp/iso-a/virgem/curso'}, rect: [0.4, 0, 10, 10],
    estilo: {'font-family': '"Inter", sans-serif'},
  }];
  const [normalizada] = normalizarColecao(linhas, ['/tmp/iso-a']);
  assert.equal(normalizada.attrs.value, '<BASE>/virgem/curso');
  assert.match(normalizada.texto, /<HORA>/);
  assert.match(normalizada.texto, /<DURACAO>/);
  assert.equal(normalizada.estilo['font-family'], 'inter, sans-serif');
  assert.deepEqual(normalizada.rect, [0, 0, 10, 10]);
});

test('trava de locale: fiel e porte recusam despejo com locale ≠ pt-BR', () => {
  const fiel = ler('scripts/capturar-153-b6.mjs');
  assert.match(fiel, /--lang=pt-BR/, 'a fiel sobe com --lang=pt-BR');
  assert.match(fiel, /LC_ALL: 'pt_BR\.UTF-8'/, 'a fiel trava LC_ALL');
  assert.match(fiel, /locale da fiel ≠ pt-BR/, 'a fiel sai com erro sem locale pt-BR');
  const decodificador = ler('scripts/estrutural-do-log.mjs');
  assert.match(decodificador, /exigirLocalePt/, 'o porte recusa locale ≠ pt-BR na decodificação');
  assert.match(decodificador, /despejo recusado/, 'a recusa nomeia o despejo recusado');
  const shim = ler('casca-real/shim-boot.mjs');
  assert.match(shim, /::placeholder-color/, 'a cor do placeholder entra no despejo (leitor)');
  assert.match(shim, /shim-placeholder-padrao/, 'o override da cor padrão do placeholder está no shim');
  assert.match(shim, /input::placeholder\{color:rgb\(117,117,117\);opacity:1\}/, 'a cor é a medida na fiel nos dois temas');
  assert.doesNotMatch(shim, /textarea::placeholder\{color:rgb\(117,117,117\)/, 'textarea fica fora: a regra fiel var(--faint) manda (G2/G3)');
  assert.match(shim, /summa-composer::placeholder\{color:inherit\}/, 'o host do composer herda a tinta como na fiel (Chromium 22/244; WebKit pintava o padrão 169 — medido no par do chip, opencode-paridade-estrutural)');
  assert.match(shim, /systemLocale: \(\) => configCasca\?\.systemLocale \|\| localeSistema/, 'a casca expõe o systemLocale do Rust ao renderer');
  assert.match(ler('src-tauri/src/lib.rs'), /preferredLanguages\(\)/, 'o Rust lê as línguas preferidas do SO (caso B)');
});

test('spinner do campo "p.": override só nos pseudo-elementos do #study-note-page', () => {
  const shim = ler('casca-real/shim-boot.mjs');
  assert.match(shim, /#study-note-page::-webkit-inner-spin-button,#study-note-page::-webkit-outer-spin-button\{-webkit-appearance:none;margin:0\}/, 'a regra suprime os pseudo-elementos com a declaração da fiel');
  assert.match(shim, /aplicarEstiloSpinnerPagina\(\);/, 'o boot aplica o override do spinner');
  assert.doesNotMatch(shim, /#study-note-page\{/, 'o appearance do campo segue auto (sem regra no elemento)');
  const fielNotas = ler('casca-real/src/pdf/pdf-notes.mjs');
  assert.match(fielNotas, /id: 'study-note-page', type: 'number'/, 'o campo fiel é input number');
  const fielQol = ler('casca-real/src/pdf/pdf-reader-qol.css');
  assert.match(fielQol, /::-webkit-inner-spin-button\{-webkit-appearance:none;margin:0\}/, 'a fiel usa a mesma declaração no outro número');
});

test('ERROVISIVEL: toast do casca_curso_notas_ler só no porte reprova; sem ele passa', () => {
  const base = [{
    caminho: 'body>div:nth-of-type(1)>div:nth-of-type(2)', tag: 'div', texto: '',
    attrs: {}, rect: [10, 10, 200, 40], estilo: {},
  }];
  const toast = 'invalid args `rel` for command `casca_curso_notas_ler`: invalid type: map, expected a string';
  const porteComToast = JSON.parse(JSON.stringify(base));
  porteComToast[0].texto = toast;
  const comToast = compararEstruturas(base, porteComToast);
  assert.ok(
    comToast.falhas.some((f) => f.startsWith('ERROVISIVEL ') && f.includes('casca_curso_notas_ler')),
    `o toast só no porte vira ERROVISIVEL (falhas: ${comToast.falhas.join(' | ')})`,
  );
  assert.deepEqual(compararEstruturas(base, JSON.parse(JSON.stringify(base))).falhas, [], 'sem o toast, o par passa');
  const fielComToast = JSON.parse(JSON.stringify(base));
  fielComToast[0].texto = toast;
  assert.ok(
    !compararEstruturas(fielComToast, porteComToast).falhas.some((f) => f.startsWith('ERROVISIVEL ')),
    'texto de erro igual nos dois lados não é ERROVISIVEL',
  );
  const porteComum = JSON.parse(JSON.stringify(base));
  porteComum[0].texto = 'Notas 2';
  assert.ok(
    !compararEstruturas(base, porteComum).falhas.some((f) => f.startsWith('ERROVISIVEL ')),
    'texto comum sem padrão de erro não é ERROVISIVEL',
  );
});

test('raios longhands no despejo e raio diferente gera ESTILO', () => {
  const fonte = extrairFonteDespejo(ler('casca-real/shim-boot.mjs'));
  for (const raio of [
    'border-top-left-radius', 'border-top-right-radius',
    'border-bottom-left-radius', 'border-bottom-right-radius',
  ]) {
    assert.ok(fonte.includes(`'${raio}'`), `o despejo extrai ${raio}`);
  }
  const base = [{
    caminho: 'body>div:nth-of-type(1)>input:nth-of-type(1)', tag: 'input', texto: '',
    attrs: {}, rect: [10, 10, 100, 30],
    estilo: {
      'border-top-left-radius': '8px', 'border-top-right-radius': '8px',
      'border-bottom-left-radius': '8px', 'border-bottom-right-radius': '8px',
    },
  }];
  const porte = JSON.parse(JSON.stringify(base));
  porte[0].estilo['border-top-left-radius'] = '12px';
  assert.match(
    compararEstruturas(base, porte).falhas[0],
    /^ESTILO .* border-top-left-radius: fiel=8px porte=12px/,
  );
});

/** Despejo compacto sintético no formato novo (tabelas + linhas posicionais). */
function despejoCompactoSintetico() {
  return {
    locale: 'pt-BR',
    propriedades: ['color', 'border-top-left-radius', '::placeholder-color'],
    estilos: [
      ['rgb(1, 1, 1)', '8px', ''],
      ['rgb(1, 1, 1)', '12px', 'rgb(9, 9, 9)'],
    ],
    tags: ['body', 'div', 'input'],
    linhas: [
      [-1, 0, 1, '', {}, [0, 0, 100, 100], 0],
      [0, 1, 1, '', {}, [0, 0, 50, 50], 0],
      [1, 2, 3, '', {placeholder: 'Buscar'}, [0, 0, 10, 10], 1],
    ],
  };
}

test('despejo compacto grava rectF com 2 casas ao lado do rect inteiro', () => {
  const fonte = extrairFonteDespejo(ler('casca-real/shim-boot.mjs'));
  const criarEl = (tag, rect, {attrs = {}, texto = '', filhos = []} = {}) => {
    const el = {
      tagName: tag.toUpperCase(),
      children: filhos,
      parentElement: null,
      previousElementSibling: null,
      childNodes: texto ? [{nodeType: 3, nodeValue: texto}] : [],
      getAttribute: (nome) => (nome in attrs ? attrs[nome] : null),
      getBoundingClientRect: () => rect,
      value: '',
    };
    filhos.forEach((filho, i) => {
      filho.parentElement = el;
      filho.previousElementSibling = i > 0 ? filhos[i - 1] : null;
    });
    return el;
  };
  const div = criarEl('div', {x: 10.126, y: 20.004, width: 100.554, height: 40.446}, {texto: 'Olá'});
  const body = criarEl('body', {x: 0, y: 0, width: 200, height: 100}, {filhos: [div]});
  const documento = {body};
  const lerEstilo = () => ({
    display: 'block', visibility: 'visible', opacity: '1', getPropertyValue: () => '',
  });
  const despejo = new Function(
    'document', 'getComputedStyle', 'navigator', 'HTMLInputElement', 'HTMLTextAreaElement',
    `return (${fonte})()`,
  )(documento, lerEstilo, {language: 'pt-BR'}, class {}, class {});
  assert.equal(despejo.linhas.length, 2, `linhas: ${despejo.linhas.length}`);
  const linha = despejo.linhas[1];
  assert.equal(linha.length, 8, `linha compacta recebida: ${JSON.stringify(linha)}; esperado 8 campos [pai, tag, nth, texto, attrs, rect, estilo, rectF]`);
  assert.deepEqual(linha[5], [10, 20, 101, 40], 'rect inteiro continua igual (Math.round)');
  assert.deepEqual(linha[7], [10.13, 20, 100.55, 40.45], 'rectF é float com 2 casas');
  for (const valor of linha[7]) {
    assert.equal(valor, Math.round(valor * 100) / 100, `rectF ${valor} tem no máximo 2 casas`);
  }
});

test('expandirDespejo/normalizarColecao preservam rectF; linha antiga de 7 campos fica sem rectF', () => {
  const nova = {
    locale: 'pt-BR', propriedades: [], estilos: [[]], tags: ['body'],
    linhas: [[-1, 0, 1, '', {}, [0, 0, 10, 10], 0, [0.25, 0.5, 9.75, 9.5]]],
  };
  const [expandida] = expandirDespejo(nova).linhas;
  assert.deepEqual(expandida.rect, [0, 0, 10, 10]);
  assert.deepEqual(expandida.rectF, [0.25, 0.5, 9.75, 9.5]);
  const normalizada = normalizarColecao(nova, [])[0];
  assert.deepEqual(normalizada.rect, [0, 0, 10, 10]);
  assert.deepEqual(normalizada.rectF, [0.25, 0.5, 9.75, 9.5]);
  const antiga = {
    locale: 'pt-BR', propriedades: [], estilos: [[]], tags: ['body'],
    linhas: [[-1, 0, 1, '', {}, [0, 0, 10, 10], 0]],
  };
  const [antigaExpandida] = expandirDespejo(antiga).linhas;
  assert.equal('rectF' in antigaExpandida, false, 'linha antiga não ganha rectF inventado');
  assert.equal('rectF' in normalizarColecao(antiga, [])[0], false, 'normalização antiga não ganha rectF');
});

test('compacto com rectF cruza o comparador e o ALINHAMENTO mostra delta float', () => {
  const dump = (rectF) => ({
    locale: 'pt-BR', propriedades: [], estilos: [[]], tags: ['body', 'div'],
    linhas: [
      [-1, 0, 1, '', {}, [0, 0, 200, 100], 0, [0, 0, 200, 100]],
      [0, 1, 1, '', {}, [10, 12, 180, 76], 0, rectF],
    ],
  });
  const fiel = normalizarColecao(dump([10, 12, 180, 76]), []);
  const porte = normalizarColecao(dump([10, 12.5, 180, 76]), []);
  const resultado = compararEstruturas(fiel, porte);
  assert.equal(resultado.alinhamento.length, 1, `alinhamento: ${resultado.alinhamento.join(' | ')}`);
  assert.equal(
    resultado.alinhamento[0],
    'ALINHAMENTO SIMETRIA-V body>div:nth-of-type(1) (contêiner body): fiel topo=12.00 base=12.00; porte topo=12.50 base=11.50; delta=1.00',
  );
});

test('compacto: normalizar expande pai/tag/nth e tabelas; vazio de placeholder some', () => {
  const normalizadas = normalizarColecao(despejoCompactoSintetico(), []);
  assert.deepEqual(normalizadas.map((l) => l.caminho), [
    'body',
    'body>div:nth-of-type(1)',
    'body>div:nth-of-type(1)>input:nth-of-type(3)',
  ]);
  assert.deepEqual(normalizadas.map((l) => l.tag), ['body', 'div', 'input']);
  assert.equal(normalizadas[0].estilo['border-top-left-radius'], '8px');
  assert.ok(!('::placeholder-color' in normalizadas[1].estilo), 'sem placeholder, a chave não entra (como no formato legado)');
  assert.equal(normalizadas[2].estilo['::placeholder-color'], 'rgb(9, 9, 9)');
  const legado = [
    {caminho: 'body', tag: 'body', texto: '', attrs: {}, rect: [0, 0, 100, 100], estilo: {color: 'rgb(1, 1, 1)', 'border-top-left-radius': '8px'}},
    {caminho: 'body>div:nth-of-type(1)', tag: 'div', texto: '', attrs: {}, rect: [0, 0, 50, 50], estilo: {color: 'rgb(1, 1, 1)', 'border-top-left-radius': '8px'}},
    {caminho: 'body>div:nth-of-type(1)>input:nth-of-type(3)', tag: 'input', texto: '', attrs: {placeholder: 'Buscar'}, rect: [0, 0, 10, 10], estilo: {color: 'rgb(1, 1, 1)', 'border-top-left-radius': '12px', '::placeholder-color': 'rgb(9, 9, 9)'}},
  ];
  assert.deepEqual(compararEstruturas(normalizarColecao(legado, []), normalizadas).falhas, [],
    'compacto expandido compara igual ao legado equivalente (mesma semântica)');
  const fonte = extrairFonteDespejo(ler('casca-real/shim-boot.mjs'));
  assert.match(fonte, /const estilos = \[\]/, 'o despejo interna os estilos repetidos');
  assert.match(fonte, /linhas\.push\(\[/, 'a linha compacta é posicional');
});

test('compacto: despejo do tamanho de Configurações cabe no teto KEPT_MAX_B64', () => {
  /* 1500 linhas com valores reais de estilo (família longa, cores) e
     caminhos de verdade: o formato legado passava de 1,1M em base64
     (medido no despejo real, 15/12); o compacto tem de caber em 400.000. */
  const propriedades = [
    'color', 'background-color', 'border-top-color', 'border-top-width', 'border-top-style',
    'font-family', 'font-size', 'font-weight', 'display', 'visibility', 'opacity', 'appearance',
    'border-top-left-radius', 'border-top-right-radius', 'border-bottom-left-radius',
    'border-bottom-right-radius', '::placeholder-color',
  ];
  const estilos = [[
    'rgb(25, 25, 25)', 'rgba(0, 0, 0, 0)', 'rgb(141, 141, 141)', '1px', 'solid',
    '"IBM Plex Sans", system-ui, -apple-system, "Segoe UI", sans-serif', '14px', '400',
    'block', 'visible', '1', 'auto', '4px', '4px', '4px', '4px', '',
  ]];
  const tags = ['body', 'div', 'span', 'button', 'input'];
  const linhas = [[-1, 0, 1, '', {}, [0, 0, 1190, 731], 0, [0, 0, 1190, 731]]];
  for (let i = 1; i < 1500; i += 1) {
    const fracao = ((i + 0.25) % 7) / 2;
    linhas.push([0, 1 + (i % 4), i, i % 3 ? '' : 'texto da linha', i % 17 ? {} : {title: 'rótulo'}, [10, 10 + i, 100, 20], 0, [10 + fracao, 10 + i + fracao, 100 + fracao, 20 + fracao]]);
  }
  const compacto = {locale: 'pt-BR', propriedades, estilos, tags, linhas};
  const b64 = Buffer.from(JSON.stringify(compacto), 'utf8').toString('base64');
  assert.ok(b64.length <= 400000, `base64 ${b64.length} estourou o teto de 400000 do canal guardado`);
});

test('decodificador: kept-json e fallback em fluxo único expandem igual ao compacto', () => {
  const compacto = despejoCompactoSintetico();
  const esperado = normalizarColecao(compacto, []);
  const dir = mkdtempSync(join(tmpdir(), 'estrutural-teste-'));
  try {
    const b64 = Buffer.from(JSON.stringify(compacto), 'utf8').toString('base64');
    const kept = join(dir, 'sonda-estrutura.kept.json');
    writeFileSync(kept, JSON.stringify([{origin: 'student', b64, at: 1}]));
    const saidaKept = join(dir, 'kept.json');
    const rodaKept = spawnSync('node', [join(RAIZ, 'scripts/estrutural-do-log.mjs'), kept, saidaKept], {encoding: 'utf8'});
    assert.equal(rodaKept.status, 0, `kept decodifica (stderr: ${rodaKept.stderr})`);
    assert.deepEqual(normalizarColecao(JSON.parse(readFileSync(saidaKept, 'utf8')), []), esperado);
    const log = join(dir, 'desk.log');
    const pedacos = [];
    for (let p = 0; p * 140 < b64.length; p += 1) pedacos.push(`estruturaB64 "0:${p}:${b64.slice(p * 140, p * 140 + 140)}"`);
    writeFileSync(log, `desk.estrutura "locale=pt-BR linhas=${compacto.linhas.length}"\n${pedacos.join('\n')}\n`);
    const saidaLog = join(dir, 'log.json');
    const rodaLog = spawnSync('node', [join(RAIZ, 'scripts/estrutural-do-log.mjs'), log, saidaLog], {encoding: 'utf8'});
    assert.equal(rodaLog.status, 0, `fallback decodifica (stderr: ${rodaLog.stderr})`);
    assert.deepEqual(normalizarColecao(JSON.parse(readFileSync(saidaLog, 'utf8')), []), esperado);
  } finally {
    rmSync(dir, {recursive: true, force: true});
  }
});

test('spinner do Backup: override só nos pseudo-elementos dos campos numéricos', () => {
  const shim = ler('casca-real/shim-boot.mjs');
  assert.match(shim, /\.mesa-bkp input\[type="number"\]::-webkit-inner-spin-button/);
  assert.match(shim, /\.mesa-bkp input\[type="number"\]::-webkit-outer-spin-button/);
  assert.doesNotMatch(shim, /\.mesa-bkp input\[type="number"\]\{[^}]*appearance/, 'o appearance do campo segue auto; só os pseudo somem');
});

test('checkbox do Plano: override escopado repõe caixa 14px e raios medidos da fiel (2,5px desmarcada / 2px marcada)', () => {
  const shim = ler('casca-real/shim-boot.mjs');
  assert.match(shim, /\.study-plan-row>input\[type=checkbox\]\{[^}]*appearance:none/, 'appearance none escopado na linha do Plano');
  assert.match(shim, /\.study-plan-row>input\[type=checkbox\]\{[^}]*border-radius:2\.5px/, 'raio 2,5px medido na fiel desmarcada (contorno externo de 5 dev px)');
  assert.match(shim, /input\[type=checkbox\]:checked\{[^}]*border-radius:2px/, 'raio 2px medido na fiel marcada (≈4 dev px)');
  assert.match(shim, /input\[type=checkbox\]:checked\{[^}]*var\(--accent-fill\)/, 'marcada com o preenchimento do acento');
  assert.match(shim, /input\[type=checkbox\]:checked::after\{[^}]*clip-path:/, 'a marca da fiel é redesenhada pelo polígono medido, não a do UA');
  assert.match(shim, /const marca = 'polygon\(2\.03px 7\.83px/, 'polígono de 6 vértices medido na fiel presente no override');
  assert.match(shim, /aplicarEstiloCheckboxPlano\(\);/, 'o boot aplica o override da checkbox');
  assert.doesNotMatch(shim, /(^|\n)input\[type=checkbox\]\{[^}]*appearance:none/, 'sem regra genérica: o escopo é a linha do Plano');
});

test('plano inteiro: line-height da seção Provas repõe os 15px/16px medidos na fiel (ícones dy=2)', () => {
  const shim = ler('casca-real/shim-boot.mjs');
  assert.match(shim, /document\.getElementById\('shim-plano-line-height'\)/, 'guarda de idempotência presente');
  assert.match(shim, /\.study-plan-exams h3\{line-height:15px\}/, 'título Provas (11px) com os 15px medidos na fiel (porte pintava 14px)');
  assert.match(shim, /\.study-plan-exam-name\{line-height:16px\}/, 'nome da prova (12px) com os 16px medidos na fiel (porte pintava 15px)');
  assert.match(shim, /\.study-plan-exam time\{line-height:16px\}/, 'data da prova (12px) com os mesmos 16px medidos');
  assert.match(shim, /aplicarEstiloPlanoLineHeight\(\);/, 'o boot aplica o override de line-height do Plano');
});

test('alça de redimensionar: dois traços curtos recuados do canto, como na fiel', () => {
  const shim = ler('casca-real/shim-boot.mjs');
  assert.match(shim, /textarea::-webkit-resizer\{background-color:transparent;'\s*\+ 'background-image:linear-gradient\(135deg/, 'cada traço é uma faixa diagonal própria, sem listra repetida');
  assert.doesNotMatch(shim, /textarea::-webkit-resizer\{[^}]*repeating-linear-gradient/, 'sem repeating-linear-gradient: a listra contínua até o canto era o resíduo do porte');
  assert.match(shim, /background-size:7\.5px 7\.5px,4px 4px/, 'caixas dos dois traços medidos na fiel (pontas a 1,5 e 9px / 1,5 e 5,5px do canto interno)');
  assert.match(shim, /background-position:right 1\.5px bottom 1\.5px,right 1\.5px bottom 1\.5px/, 'os dois traços recuados 1,5px das bordas interna direita/inferior');
  assert.match(shim, /var\(--border-strong\)/, 'a cor do traço é o token da borda dos dois temas');
  assert.match(shim, /aplicarEstiloAlcaTextarea\(\);/, 'o boot aplica o override da alça');
});

test('backup: geometria escopada à seção (line-height 16px medida; coluna 303px da fiel)', () => {
  const shim = ler('casca-real/shim-boot.mjs');
  assert.match(shim, /\.mesa-bkp-sec\[data-bkp-sec="backup"\] \.mesa-bkp-field>span\{line-height:16px\}/, 'rótulo de 12px com a linha de 16px medida na fiel (porte pintava 15px)');
  assert.match(shim, /\.mesa-bkp-sec\[data-bkp-sec="backup"\] \.mesa-bkp-status strong\{line-height:16px\}/, 'strong de 12px do status com os mesmos 16px medidos');
  assert.match(shim, /\.mesa-bkp-sec\[data-bkp-sec="backup"\]\{max-width:303px\}/, 'teto da coluna = largura 303px medida na fiel (porte media 315px; flex-basis no input não bastou)');
  assert.match(shim, /aplicarEstiloBackupGeometria\(\);/, 'o boot aplica o override de geometria do Backup');
  assert.doesNotMatch(shim, /(?<!data-bkp-sec="backup"\]) \.mesa-bkp-field>span\{line-height/, 'sem regra genérica no rótulo: o escopo é a seção de Backup');
});

test('b6 config: locale pt-BR travado na semente e no spawn', () => {
  const fonte = ler('scripts/provar-tauri-b6.mjs');
  const semente = ler('scripts/estado-travado/presets-estudo.mjs');
  assert.match(semente, /uiLanguage: 'pt-BR'/, 'a semente do config carrega o idioma');
  assert.match(fonte, /montarRuntimeConfigPorteB6\(/, 'o config usa o preset do módulo travado');
  assert.match(fonte, /LC_ALL: 'pt_BR\.UTF-8'/, 'o spawn trava LC_ALL');
  assert.match(fonte, /ARGV_LANGUAGES: 'pt-BR'/, 'o config passa pelo mesmo caminho do virgem');
});
