// F2 (A3+M3): contrato curado do shim para materiais de curso — os três
// comandos recebem `cursoId` resolvido no host, sem `dirCurso`/`dirCasca`
// livres. A fonte e o `casca.html` regenerado precisam falar o mesmo contrato.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';

const RAIZ = new URL('..', import.meta.url);
const ler = (relativo) => readFileSync(new URL(relativo, RAIZ), 'utf8').replace(/\r\n/g, '\n');

/** Bloco do objeto de argumentos de um `invoke('comando', { ... })`. */
function blocoInvoke(fonte, comando) {
  const marca = `invoke('${comando}', {`;
  const inicio = fonte.indexOf(marca);
  assert.ok(inicio >= 0, `fonte sem invoke de ${comando}`);
  const fim = fonte.indexOf('})', inicio);
  assert.ok(fim > inicio, `bloco de ${comando} sem fechamento`);
  return fonte.slice(inicio, fim + 2);
}

const ESPERADOS = [
  ['casca_curso_material_gravar', ['conteudoBase64', 'cursoId', 'nome']],
  ['casca_curso_material_apagar', ['caminho', 'cursoId']],
  ['casca_livre_material_copiar', ['cursoId', 'nomeOrigem', 'sessaoId']],
];

for (const arquivo of ['casca-real/shim-boot.mjs', 'casca.html']) {
  test(`F2 contrato: ${arquivo} manda cursoId e não manda dirCurso/dirCasca nos comandos de material de curso`, () => {
    const fonte = ler(arquivo);
    for (const [comando, chaves] of ESPERADOS) {
      const bloco = blocoInvoke(fonte, comando);
      assert.ok(bloco.includes('cursoId'), `${arquivo}: ${comando} sem cursoId\n${bloco}`);
      for (const chave of chaves) {
        assert.ok(bloco.includes(`${chave}:`), `${arquivo}: ${comando} sem ${chave}\n${bloco}`);
      }
      assert.ok(!bloco.includes('dirCurso'), `${arquivo}: ${comando} ainda manda dirCurso\n${bloco}`);
      assert.ok(!bloco.includes('dirCasca'), `${arquivo}: ${comando} ainda manda dirCasca\n${bloco}`);
    }
  });
}

test('F2 contrato: criarMateriaisLivres chama as deps só com os campos curados', () => {
  const fonte = ler('casca-real/livre-materiais.mjs');
  assert.ok(!fonte.includes('dirCurso'), 'livre-materiais.mjs ainda referencia dirCurso');
  assert.ok(!fonte.includes('dirCasca'), 'livre-materiais.mjs ainda referencia dirCasca');
  for (const trecho of [
    'deps.gravarMaterialCurso({cursoId, nome, base64})',
    'deps.apagarMaterialCurso({cursoId: curso.id, caminho: gravado.caminho})',
    'gravarCursoComNomeCandidato(curso.id, stemSeguroLivre(titulo), gerado.bytes)',
    'sessaoId: registro.id, nomeOrigem: material.name, cursoId: curso.id',
  ]) {
    assert.ok(fonte.includes(trecho), `livre-materiais.mjs sem o trecho curado: ${trecho}`);
  }
});
