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
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {test} from 'node:test';
import {fileURLToPath} from 'node:url';

import {compararEstruturas, extrairFonteDespejo, filtrarEscopo, normalizarColecao} from '../scripts/estrutural.mjs';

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
  const janelaRs = ler('src-tauri/src/janela.rs');
  assert.match(janelaRs, /\| "estrutura"( \| "pdfescala")?\)/, 'lado_prova_de aceita estrutura');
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
  assert.deepEqual(compararEstruturas(copia(), copia()), {falhas: [], avisos: []});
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

test('b6 config: locale pt-BR travado na semente e no spawn', () => {
  const fonte = ler('scripts/provar-tauri-b6.mjs');
  assert.match(fonte, /uiLanguage: 'pt-BR'/, 'a semente do config carrega o idioma');
  assert.match(fonte, /LC_ALL: 'pt_BR\.UTF-8'/, 'o spawn trava LC_ALL');
  assert.match(fonte, /ARGV_LANGUAGES: 'pt-BR'/, 'o config passa pelo mesmo caminho do virgem');
});
