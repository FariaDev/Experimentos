// @ts-check
/* Helper puro da §5.2: os blocos de harness saem do inline já embutido,
   sem reler shim-boot.mjs; o SHA-256 trocado no CSP é o hash real dos
   mesmos limites usados por gerar-shim-casca.mjs (depois do `>` até antes
   de `</script>`), em todas as ocorrências. */
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import test from 'node:test';

import {
  FIM_HARNESS_PROVA,
  INICIO_HARNESS_PROVA,
  retirarBlocosProva,
  trocarShimNoHtml,
} from '../scripts/shim-casca-prova.mjs';

/** @param {string} texto @returns {string} */
function sha256Base64(texto) {
  return crypto.createHash('sha256').update(texto).digest('base64');
}

/** @param {string} texto @param {string} procurado @returns {number} */
function ocorrencias(texto, procurado) {
  return texto.split(procurado).length - 1;
}

/** @param {string} inline @param {string | null} [hashCsp] @returns {string} */
function htmlSintetico(inline, hashCsp = null) {
  const hash = hashCsp ?? sha256Base64(inline);
  return `<!doctype html><meta http-equiv="Content-Security-Policy" content="script-src 'sha256-${hash}' 'wasm-unsafe-eval' 'sha256-${hash}' 'sha256-${hash}'"><body><script>${inline}</script></body>`;
}

test('blocos balanceados são removidos inclusive os marcadores, sem apagar código de produção', () => {
  const texto = [
    'const producaoAntes = 1;',
    INICIO_HARNESS_PROVA,
    'const sonda = "casca_lado_prova";',
    FIM_HARNESS_PROVA,
    'const producaoDepois = 2;',
    INICIO_HARNESS_PROVA,
    'outraSonda();',
    FIM_HARNESS_PROVA,
    'exportada();',
    '',
  ].join('\n');
  const limpo = retirarBlocosProva(texto);
  assert.equal(limpo, 'const producaoAntes = 1;\nconst producaoDepois = 2;\nexportada();\n');
  assert.ok(!limpo.includes('INICIO-HARNESS-PROVA'));
  assert.ok(!limpo.includes('FIM-HARNESS-PROVA'));
  assert.ok(!limpo.includes('casca_lado_prova'));
});

test('marcador desbalanceado, invertido ou aninhado falha com o marcador e o formato esperado', () => {
  const casos = [
    [`${INICIO_HARNESS_PROVA}\nsonda();\n`, /FIM-HARNESS-PROVA.*ausente/],
    [`${FIM_HARNESS_PROVA}\nproducao();\n`, /FIM-HARNESS-PROVA.*sem.*INICIO-HARNESS-PROVA/],
    [`${INICIO_HARNESS_PROVA}\n${INICIO_HARNESS_PROVA}\n${FIM_HARNESS_PROVA}\n${FIM_HARNESS_PROVA}`, /aninhado/],
  ];
  for (const [texto, padrao] of casos) {
    assert.throws(() => retirarBlocosProva(texto), (erro) => {
      assert.ok(erro instanceof Error);
      assert.equal(erro.name, 'ErroShimCascaProva');
      assert.match(erro.message, padrao);
      assert.match(erro.message, /esperado pares .* balanceados, sem aninhamento/);
      return true;
    });
  }
});

test('hash CSP é recalculado em todas as ocorrências e igual ao SHA-256 real do script resultante', () => {
  const inlineOriginal = [
    '',
    '/* Shim sintético de teste */',
    '(() => {',
    'const producao = 1;',
    INICIO_HARNESS_PROVA,
    'const sonda = "casca_relogio_prova";',
    FIM_HARNESS_PROVA,
    'const continua = producao + 1;',
    '})();',
    '',
  ].join('\n');
  const hashAntigo = sha256Base64(inlineOriginal);
  const transformado = trocarShimNoHtml(htmlSintetico(inlineOriginal));

  const inicio = transformado.indexOf('<script>\n/* Shim');
  const fim = transformado.indexOf('\n</script>', inicio);
  assert.ok(inicio >= 0 && fim > inicio, 'script transformado não achado');
  const bloco = transformado.slice(inicio, fim + '\n</script>'.length);
  const inlineResultante = bloco.slice(bloco.indexOf('>') + 1, bloco.indexOf('</script>'));
  const hashNovo = sha256Base64(inlineResultante);

  assert.notEqual(hashNovo, hashAntigo);
  assert.equal(ocorrencias(transformado, `'sha256-${hashNovo}'`), 3);
  assert.equal(ocorrencias(transformado, `'sha256-${hashAntigo}'`), 0);
  assert.ok(!inlineResultante.includes('casca_relogio_prova'));
  assert.match(inlineResultante, /const continua = producao \+ 1;/);
});

test('zero ocorrências do hash antigo no CSP falha em vez de publicar HTML inconsistente', () => {
  const inlineOriginal = `\n/* Shim sintético */\n(() => {\n${INICIO_HARNESS_PROVA}\nsonda();\n${FIM_HARNESS_PROVA}\n})();\n`;
  const html = htmlSintetico(inlineOriginal, 'hash-csp-diferente');
  assert.throws(() => trocarShimNoHtml(html), (erro) => {
    assert.ok(erro instanceof Error);
    assert.equal(erro.name, 'ErroShimCascaProva');
    assert.match(erro.message, /recebido 0 ocorrências/);
    assert.match(erro.message, /esperado ao menos 1 ocorrência/);
    return true;
  });
});
