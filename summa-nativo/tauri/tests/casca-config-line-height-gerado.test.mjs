// @ts-check
/* Regressão: nenhum `line-height` do shim de Configurações pode vencer a
   regra gerada (`casca-real/line-height-normal-gerado.mjs`) com valor
   diferente. O gerador mede `normal` na fiel e emite o valor exato
   (Plex Sans 18px: 23.5px; 11px: 14.5px), mas o shim aplica as regras
   escopadas por `#settings-sec-*`/`#cfg-layout` com especificidade
   maior; um valor arredondado ali (24px, 14.6px) vencia o gerado e
   deslocava 1px as divisórias (capturas `opencode-provedores-conectado`).
   Este teste deriva as declarações do próprio shim e compara com o CSS
   gerado; sem a correção ele acusa `h3` 24x23.5 e `op-sub`/`op-status`
   14.6x14.5. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

import {CSS_LINE_HEIGHT_NORMAL} from '../casca-real/line-height-normal-gerado.mjs';

const shim = readFileSync(new URL('../casca-real/shim-boot.mjs', import.meta.url), 'utf8');

const FUNCOES = ['aplicarEstiloConfigLineHeight', 'aplicarEstiloMateriasLineHeight'];
const ESCOPOS = [
  '#settings-sec-abas',
  '#settings-sec-mesa',
  '#settings-sec-avisos',
  '#settings-sec-pastas',
  '#settings-sec-leitores',
  '#settings-sec-materias',
  '#settings-dialog',
  '#settings-form',
  '#cfg-layout',
];

/** @param {string} nome @returns {string} */
function cssDaFuncao(nome) {
  const inicio = shim.indexOf(`function ${nome}()`);
  assert.ok(inicio >= 0, `função ${nome} existe no shim`);
  const fim = shim.indexOf('\n}', inicio);
  const corpo = shim.slice(inicio, fim);
  const achado = corpo.match(/estilo\.textContent = '([^']+)'/);
  assert.ok(achado, `${nome} define estilo.textContent`);
  return achado[1];
}

/** @param {string} css @returns {{seletor: string, valor: string}[]} */
function regrasDeLineHeight(css) {
  const saida = [];
  for (const bloco of css.split('}')) {
    if (!bloco.includes('{')) continue;
    const [seletores, declaracoes] = bloco.split('{');
    for (const seletor of seletores.split(',')) {
      if (!seletor.trim()) continue;
      for (const declaracao of declaracoes.split(';')) {
        const separador = declaracao.indexOf(':');
        if (separador < 0) continue;
        const propriedade = declaracao.slice(0, separador).trim();
        if (propriedade !== 'line-height') continue;
        saida.push({seletor: seletor.trim(), valor: declaracao.slice(separador + 1).trim()});
      }
    }
  }
  return saida;
}

/** @param {string} seletor @returns {string} */
function normalizar(seletor) {
  let s = seletor.replace(/:not\([^)]*\)/g, '');
  for (const escopo of ESCOPOS) s = s.split(escopo).join('');
  return s.replace(/\s*([>+~])\s*/g, '$1').replace(/\s+/g, ' ').trim();
}

/** @param {string} seletor @returns {number} */
function especificidade(seletor) {
  const ids = (seletor.match(/#[\w-]+/g) || []).length;
  const classes = (seletor.match(/\.[\w-]+|\[[^\]]+\]|:(?!:)[\w-]+/g) || []).length;
  const elementos = (seletor.match(/(^|[\s>+~])[a-zA-Z][\w-]*/g) || []).length
    + (seletor.match(/::[\w-]+/g) || []).length;
  return ids * 1e6 + classes * 1e3 + elementos;
}

test('line-height do shim de Configurações nunca vence a regra gerada com valor diferente', () => {
  const geradas = regrasDeLineHeight(CSS_LINE_HEIGHT_NORMAL)
    .map((regra) => ({...regra, chave: normalizar(regra.seletor)}));
  const falhas = [];
  for (const nome of FUNCOES) {
    for (const regraShim of regrasDeLineHeight(cssDaFuncao(nome))) {
      const chaveShim = normalizar(regraShim.seletor);
      for (const regraGerada of geradas) {
        if (regraGerada.chave !== chaveShim) continue;
        if (especificidade(regraShim.seletor) <= especificidade(regraGerada.seletor)) continue;
        if (regraShim.valor === regraGerada.valor) continue;
        falhas.push(`${nome}: ${regraShim.seletor} ${regraShim.valor} vence ${regraGerada.seletor} ${regraGerada.valor}`);
      }
    }
  }
  assert.deepEqual(falhas, [], 'shim e gerador divergem em line-height para o mesmo elemento');
});
