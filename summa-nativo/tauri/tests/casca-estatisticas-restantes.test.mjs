// @ts-check
/* Estatísticas restantes (fatia estatisticas-restantes): o marcador
   "Contando agora" é quadrado com cantos de 2px na fiel e círculo no
   porte (medido nos PNGs do par congelado: fileiras 8,12,14,16…×16
   na fiel × 6,10,12,14… na porte, ponto de 8×8px) porque o WebKit
   resolve `border-radius:var(--r-round)` (999px) como círculo e o
   Chromium da fiel renderiza o raio efetivo de 2px. O override do
   shim fixa o valor medido na fiel, escopado em `.study-stats-dot`.
   O tooltip/título do × divergiam por estado de hover da captura
   (ponteiro sobre a barra num lado, sobre o × no outro; o elemento
   sob o ponteiro perde o `title` no despejo dos dois lados), então o
   harness estaciona o ponteiro no mesmo ponto sem `title` dos dois
   lados antes da foto e do despejo. Sem a correção, este teste falha. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const shim = readFileSync(new URL('../casca-real/shim-boot.mjs', import.meta.url), 'utf8');
const casca = readFileSync(new URL('../casca.html', import.meta.url), 'utf8');
const harness = readFileSync(new URL('../scripts/capturar-par-estatisticas-relogio.mjs', import.meta.url), 'utf8');

/** Extrai a fonte da função do shim (mesmo recorte do despejo estrutural). */
function fonteDaFuncao(nome) {
  const inicio = shim.indexOf(`function ${nome}()`);
  if (inicio < 0) {
    throw new Error(`função ${nome} não achada no shim-boot.mjs (recebido: ausente; esperado: definição presente)`);
  }
  const fim = shim.indexOf('\n}\n', inicio);
  if (fim < 0) throw new Error(`fim da função ${nome} não achado no shim-boot.mjs`);
  return shim.slice(inicio, fim + 3);
}

/** Roda o override de Estatísticas contra um documento falso mínimo. */
function rodarOverride() {
  const anexados = [];
  const documentoFalso = {
    head: {appendChild: (el) => anexados.push(el)},
    getElementById: (id) => anexados.find((el) => el.id === id) || null,
    createElement: (tag) => ({tagName: tag, id: '', textContent: ''}),
  };
  const registros = [];
  const rodar = new Function('document', 'registrarReal',
    `${fonteDaFuncao('aplicarEstiloEstatisticasLineHeight')}\nreturn aplicarEstiloEstatisticasLineHeight();`);
  rodar(documentoFalso, (nome, mensagem) => registros.push([nome, mensagem]));
  return {anexados, registros, rodar: () => rodar(documentoFalso, () => {})};
}

test('override do shim aplica o raio medido da fiel no marcador, uma vez só', () => {
  const {anexados, registros, rodar} = rodarOverride();
  assert.equal(anexados.length, 1, 'um <style> anexado ao <head> pelo override');
  assert.equal(anexados[0].id, 'shim-estatisticas-line-height');
  assert.ok(anexados[0].textContent.includes('.study-stats-dialog .study-stats-dot{border-radius:2px}'),
    'regra do marcador com o raio medido na fiel presente no estilo aplicado');
  assert.ok(registros.some(([nome]) => nome === 'estatisticasLineHeight'), 'override registrado');
  rodar();
  assert.equal(anexados.length, 1, 'segunda chamada não anexa outro <style> (guarda de idempotência)');
});

test('casca.html regenerado carrega a regra do marcador', () => {
  assert.ok(casca.includes('.study-stats-dialog .study-stats-dot{border-radius:2px}'),
    'bloco embutido da casca.html tem a regra do marcador gerada pelo shim');
});

test('harness estaciona o ponteiro sem título e tira o foco do × dos dois lados', () => {
  const inicioFiel = harness.indexOf('async function capturarFiel()');
  const inicioPorte = harness.indexOf('async function capturarPorte()');
  assert.ok(inicioFiel >= 0 && inicioPorte > inicioFiel, 'funções dos dois lados presentes no harness');
  const trechoFiel = harness.slice(inicioFiel, inicioPorte);
  const trechoPorte = harness.slice(inicioPorte);
  assert.ok(trechoFiel.includes('moverPonteiroSemTitulo(filho.pid)'),
    'fiel: ponteiro HID estacionado no ponto sem title antes do despejo');
  assert.ok(trechoFiel.indexOf('moverPonteiroSemTitulo(filho.pid)') < trechoFiel.indexOf('extrairFonteDespejo(fonteShim)'),
    'fiel: estacionar vem antes de despejar');
  assert.ok(trechoFiel.includes('.blur()'), 'fiel: foco tirado do × (blur) antes do despejo');
  assert.ok(trechoPorte.includes("'click', '0.273', '0.218'"),
    'porte: clique no título (sem title) após o Enter, antes da sonda quieta despejar');
  assert.ok(trechoPorte.indexOf("'click', '0.273', '0.218'") > trechoPorte.indexOf("'key', 'return'"),
    'porte: clique só depois do Enter que abre o diálogo');
  assert.ok(trechoPorte.indexOf("'click', '0.273', '0.218'") < trechoPorte.search(/estatisticas-\$\{tema\}-porte\.png/),
    'porte: clique vem antes da foto');
  assert.ok(!harness.includes("'moveabs', '800', '500'"), 'ponto absoluto fixo antigo (800,500) fora do harness');
});
