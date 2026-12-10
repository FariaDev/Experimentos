// Gera a tabela diferencial da regra do Bend find para os testes Rust.
//
// Roda o artefato JS GERADO do Bend (find.core.js, cópia de consulta em
// /tmp/summa-nativo-ref — só leitura, nada é escrito lá) nos mesmos casos
// que o teste `conferencia_contra_o_find_core_js` (src/bend_find.rs)
// verifica na reimplementação em Rust. Regenerar depois de mudar a regra:
//
//   ~/.bun/bin/bun scripts/gerar-casos-bend.mjs
//   ~/.bun/bin/bun scripts/gerar-casos-bend.mjs /caminho/outro/find.core.js
//
// Formato de cada linha (campos separados por ';'):
//   FC;paginas;atual;esperado                      findCount
//   NH;paginas;atual;N|S:pagina                    nextHit
//   OA;paginas;k;N|S:pagina:posicao                occAt
//   AC;paginas;atual;ativa;esperado                activeCount
//   FT;paginas;atual;ativa;ciclar;paraFrente;alvo  findTarget
// paginas: "3.1,350.1,700.1" (pagina.quantidade) ou "-" para lista vazia.
// esperado de contador: H | A:total | S:index:total.
import {writeFileSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

const ARTEFATO =
  process.argv[2] ?? '/tmp/summa-nativo-ref/desk/src/generated/find.core.js';
const findCore = (await import(pathToFileURL(ARTEFATO).href)).default;

// Lista no formato do artefato (Con/Nil), como pageHitsList em pdf-find.mjs.
const listaBend = (paginas) =>
  paginas.reduceRight(
    (tail, {page, count}) => ({$: 'Con', head: {page, count}, tail}),
    {$: 'Nil'},
  );
const fmtContador = (c) =>
  c.$ === 'Hidden' ? 'H' : c.$ === 'All' ? `A:${c.total}` : `S:${c.index}:${c.total}`;
const fmtPagina = (m) => (m.$ === 'None' ? 'N' : `S:${m.value}`);
const fmtOcorrencia = (m) =>
  m.$ === 'None' ? 'N' : `S:${m.value.page}:${m.value.nth}`;

const LISTAS = [
  [],
  [{page: 3, count: 1}],
  [
    {page: 3, count: 1},
    {page: 350, count: 1},
    {page: 700, count: 1},
  ],
  [{page: 1, count: 3}],
  [
    {page: 1, count: 2},
    {page: 3, count: 2},
  ],
  [
    {page: 2, count: 3},
    {page: 5, count: 1},
  ],
  [
    {page: 5, count: 2},
    {page: 9, count: 1},
  ],
];
const ATUAIS = [0, 1, 3, 4, 5, 350, 700, 701];

const linhas = [
  '# Casos gerados rodando o find.core.js do Bend (core/find.bend) — ver scripts/gerar-casos-bend.mjs.',
  `# Artefato: ${ARTEFATO}`,
];
for (const paginas of LISTAS) {
  const campo = paginas.length
    ? paginas.map((p) => `${p.page}.${p.count}`).join(',')
    : '-';
  const lista = listaBend(paginas);
  const total = paginas.reduce((soma, p) => soma + p.count, 0);
  const ativas = Array.from({length: total + 2}, (_, k) => k); // 0..=total+1
  for (let k = 0; k <= total + 1; k++) {
    linhas.push(`OA;${campo};${k};${fmtOcorrencia(findCore.occAt(lista, k))}`);
  }
  for (const atual of ATUAIS) {
    linhas.push(`FC;${campo};${atual};${fmtContador(findCore.findCount(lista, atual))}`);
    linhas.push(`NH;${campo};${atual};${fmtPagina(findCore.nextHit(lista, atual))}`);
    for (const ativa of ativas) {
      linhas.push(
        `AC;${campo};${atual};${ativa};${fmtContador(findCore.activeCount(lista, atual, ativa))}`,
      );
      for (const ciclar of [false, true]) {
        for (const paraFrente of [false, true]) {
          linhas.push(
            `FT;${campo};${atual};${ativa};${ciclar ? 1 : 0};${paraFrente ? 1 : 0};${findCore.findTarget(ciclar, paraFrente, lista, atual, ativa)}`,
          );
        }
      }
    }
  }
}

const destino = join(dirname(fileURLToPath(import.meta.url)), '../testes/casos-bend.txt');
writeFileSync(destino, linhas.join('\n') + '\n');
console.log(`casos-bend.txt: ${linhas.length - 2} casos de ${ARTEFATO}`);
