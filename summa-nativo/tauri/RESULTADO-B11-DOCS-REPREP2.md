# B.11 docs — repreparo 2 das revisões gerais (transplante sobre a base nova)

Branch de trabalho: `t3/b11-docs-reprep2`, sobre `d6a2642`
(merge de capturas-followup na mainline `summa-nativo/fase-1`).

Prep anterior: `t3/b11-docs-rebase-prep` @ `3d7b5dd`, sobre a base
antiga `e74e13e`, com 2 commits de parecer (só leitura): a revisão
geral B.11 rodada 2 contra `d8b774f` × fiel 1.5.3 e a revisão
somente-leitura da mainline `caa6f4f` (R2-P2 + R3-fixes). Nenhuma
linha de produto nos dois. Este arquivo registra só o transplante;
os pareceres seguem nos seus próprios arquivos, com uma nota datada
de repreparo no topo de cada um e o corpo intacto.

## Mapa antigo → novo

- `9d158d8` → `f9e9c80`: revisão geral B.11 rodada 2
  (`REVISAO-GERAL-B11-R2.md`, 379 linhas).
- `3d7b5dd` → `939a84c`: revisão somente-leitura da mainline
  `caa6f4f` (`REVISAO-B11-MAINLINE-CAA6F4F.md`, 395 linhas).
- Commit deste adendo: notas de repreparo nos dois pareceres +
  este `RESULTADO-B11-DOCS-REPREP2.md`.

## Conflitos

Nenhum. Os dois arquivos são adições novas que não existem em
`d6a2642`; o cherry-pick aplicou limpo nos dois commits e o diff
dos corpos transplantados contra a prep é vazio (0 linhas). O
único ajuste sobre o texto da prep é a nota datada de repreparo
(2026-12-12) no topo de cada parecer, sem reescrever o parecer.

## Saídas reais (árvore repreparada)

- `npm run verify:fidelidade` → exit 0 (673 arquivos conferem com
  `desk/src` v1.5.3; nenhum byte divergiu).
- `npm run check` → exit 0 (sintaxe ok em 251 arquivos).
- `cargo` não rodou por ser só documentos, conforme a encomenda;
  o app não foi lançado. Os dois scripts só leem
  `casca-real/src/` (fidelidade) e arquivos `.mjs/.js/.cjs`
  (sintaxe), então os `.md` novos não entram em nenhuma das
  contagens — as checagens provam que a base segue íntegra, não
  que os pareceres estejam certos sobre ela.

## Limites

Os pareceres descrevem as bases antigas `d8b774f` (rodada 2 geral)
e `caa6f4f` (mainline), não a árvore nova `d6a2642`: afirmações
como "entregue em branch e não mesclado", contagens de superfície
`desk.*` e os vereditos P0/P1/P2 valem para aqueles HEADs e não
foram revalidados contra a base do repreparo. Nenhuma caixa do
`PARIDADE.md` foi mudada e o `ESTADO.md` não foi tocado — a marca
é da orquestradora no merge.
