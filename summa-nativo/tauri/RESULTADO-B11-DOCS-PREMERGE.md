# B.11 docs pré-merge — fatia Docs reprep2 sobre 124b351

Pré-mescla da fatia Docs reprep2 (só documentos, transplante das
revisões gerais sobre `d6a2642`) sobre a tip atual da fase-1,
pronta para a suíte de merge da orquestradora. Branch
`t3/b11-docs-premerge`, worktree
`/Volumes/Hd 1tb/summa-slices/docs-pre`. Este arquivo registra só o
pré-merge; a fatia em si está em
`RESULTADO-B11-DOCS-REPREP2.md` e nos dois pareceres transplantados
(`REVISAO-GERAL-B11-R2.md`, `REVISAO-B11-MAINLINE-CAA6F4F.md`).

## Mapa (base → merge)

| Papel | Commit |
|---|---|
| Base comum | `d6a2642` (merge de capturas-followup na mainline) |
| Lado base | `124b351` — tip atual da fase-1, inclui a correção Linux/Windows do GGB-03 (`vista.rs`, CI 49047668851) |
| Lado mesclado | `4bdb5c8` — docs reprep2 sobre `d6a2642` (3 commits: `f9e9c80` revisão geral rodada 2, `939a84c` revisão somente-leitura da mainline `caa6f4f`, `4bdb5c8` RESULTADO do transplante) |
| Merge | `git merge --no-ff 4bdb5c8` sobre `124b351`, sem push, sem fast-forward — merge commit `62d78c1d6667575f558e5b0267845b89a9b67b4e` (pais `124b3511bc3791e22827b538d327b039bcaa1a4d` + `4bdb5c816a2c26f1dc91deb32743ac2f5ef025c0`) |

## Conflitos e resolução em união

Nenhum conflito textual: o `ort` auto-mesclou tudo limpo. As uniões
esperadas foram conferidas por diff nos dois sentidos (contra
`124b351` e contra `4bdb5c8`):

1. **Três documentos novos (entrada limpa):** contra `124b351` o diff
   é só `RESULTADO-B11-DOCS-REPREP2.md` (+51),
   `REVISAO-B11-MAINLINE-CAA6F4F.md` (+401) e
   `REVISAO-GERAL-B11-R2.md` (+385) — 837 inserções, nenhuma outra
   linha. Contra `4bdb5c8` o diff é só o lado base já presente em
   `124b351` (GGB-03/GGB-04, ESTADO/PARIDADE, `vista.rs`, PNGs).
   Os dois lados presentes, nenhum sobrescrito.
2. **`casca.html` (gerado, sem toque):** o merge não tocou o arquivo
   (diff `d6a2642..4bdb5c8` sem ele); regenerado com o gerador do
   projeto (`node scripts/gerar-shim-casca.mjs` a partir de
   `summa-nativo/tauri`) — `shim inalterado
   (sha256-yLwqTU3bUzxd86s42aEQGNdFF5fGwsUOWpwC3q3rS30=)`, zero diff;
   nunca editado à mão.
3. **`ESTADO.md` / `PARIDADE.md` (sem toque):** nenhum dos dois foi
   editado neste pré-merge; o merge não os alterou (diff
   `124b351..HEAD` sem eles). Nenhuma caixa nova no `PARIDADE.md` —
   a fatia docs não traz nota de PARIDADE, só os três documentos.

## Saídas reais (npm, só nesta worktree)

Provas rodadas em `summa-nativo/tauri` desta worktree (logs em
`/tmp/docs-premerge-*.log`):

- `npm ci`: exit 0 (45 pacotes, 0 vulnerabilidades).
- `npm test` completo: **592 pass / 0 fail** (592 tests, 8 suites), exit 0.
- `npm run verify:fidelidade`: ok — **673 arquivos** conferem com
  `desk/src` v1.5.3 (nenhum byte divergiu), exit 0.
- `npm run check`: ok — sintaxe em **251 arquivos**, exit 0.
- `npm run test:parity`: ok — **3 verificadores de paridade**
  (`CORES PASSED (60000 comparações em 20000 casos)`,
  `FIND PASSED (20000 comparações em 20000 casos)`, worklog), exit 0.
- `npm run test:proof`: **ALL PROOFS CHECK** — provas verdes
  (77 módulos vendored, 75 artefatos conferidos), exit 0.
- Gerador: `gerar-shim-casca: shim inalterado
  (sha256-yLwqTU3bUzxd86s42aEQGNdFF5fGwsUOWpwC3q3rS30=)`.

## Pendências declaradas

- **cargo pendente para a suíte do merge** — nenhum `cargo` rodado
  neste pré-merge por instrução expressa; o `target-tauri`
  compartilhado não foi usado. Nenhum número de cargo é afirmado
  para esta árvore.
- **test:janela/test:atualizador pendentes para a suíte do merge** —
  não rodados neste pré-merge por instrução expressa; nenhum número
  deles é afirmado para esta árvore.

## Limites herdados (verbatim da reprep `4bdb5c8`)

> Os pareceres descrevem as bases antigas `d8b774f` (rodada 2 geral)
> e `caa6f4f` (mainline), não a árvore nova `d6a2642`: afirmações
> como "entregue em branch e não mesclado", contagens de superfície
> `desk.*` e os vereditos P0/P1/P2 valem para aqueles HEADs e não
> foram revalidados contra a base do repreparo. Nenhuma caixa do
> `PARIDADE.md` foi mudada e o `ESTADO.md` não foi tocado — a marca
> é da orquestradora no merge.

Os pareceres seguem com a nota datada de repreparo (2026-12-12) no
topo de cada um e o corpo intacto, como na reprep; este pré-merge
não revalidou afirmação alguma contra `124b351`.
