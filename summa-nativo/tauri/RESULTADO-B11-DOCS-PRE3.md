# B.11 docs pré-merge 3 — união Docs sobre 8dbc1fa

Pré-merge 3 da fatia Docs sobre a tip atual da fase-1
(`8dbc1fa`, merge do Editor P2 já em suíte verde): mescla da união
já validada do Docs (`9656b92`, merge sobre `c4d29684`) sobre
`8dbc1fa`, pronta para a suíte de merge da orquestradora. Branch
`t3/b11-docs-pre3`, worktree
`/Volumes/Hd 1tb/summa-slices/docs-pre3`. A fatia é só documentação
(novos `.md`); este arquivo registra só o pré-merge 3.

## Mapa (base → merge)

| Papel | Commit |
|---|---|
| Base comum | `c4d29684c364c90215b6b99a2594b55fc70baf38` (ESTADO no fechamento do Editor P1) |
| Lado base | `8dbc1fafb5e5b8ba0eacc33d6aeaff4617d56a2b` — tip atual da fase-1 (merge do Editor P2 em suíte verde) |
| Lado mesclado | `9656b92e1f967b6a21dfdcf9220deea2c45919af` — mescla docs pré-merge 2 sobre `c4d29684` (pais `c4d29684` + `c489c62`); os 4 `.md` byte-idênticos ao tip `c489c62` (hashes conferidos abaixo) |
| Merge | `git merge --no-ff 9656b92` sobre `8dbc1fa`, sem push, sem fast-forward — merge commit `8e1cacd03cc1c5ab01451b71ceb8e46ba89533f2` (pais `8dbc1fafb5e5b8ba0eacc33d6aeaff4617d56a2b` + `9656b92e1f967b6a21dfdcf9220deea2c45919af`) |

Alternativa registrada e não mesclada: o tip
`557bb9657eff5df8d3c895c513de477e1df76d05` acrescenta só o
`RESULTADO-B11-DOCS-PRE2.md` sobre `9656b92`; o objetivo deste
pré-merge 3 nomeou `9656b92`, que foi o mesclado.

## Conflitos e resolução em união

Nenhum conflito: o `ort` mesclou tudo limpo na primeira tentativa
(exit 0, sem intervenção manual). Contra `8dbc1fa` o diff do merge
é só a entrada dos documentos novos — 4 arquivos, 922 inserções,
nenhuma outra linha:

1. **Quatro documentos novos (entrada limpa):**
   `RESULTADO-B11-DOCS-PREMERGE.md` (+85),
   `RESULTADO-B11-DOCS-REPREP2.md` (+51),
   `REVISAO-B11-MAINLINE-CAA6F4F.md` (+401) e
   `REVISAO-GERAL-B11-R2.md` (+385). A base comum `c4d29684` e o
   lado base `8dbc1fa` não tinham nenhum dos quatro. Hashes de blob
   no merge idênticos aos do tip `c489c62` (e aos de `9656b92`):
   `8a422d11…` (PREMERGE), `31d62f4c…` (REPREP2), `788e763a…`
   (MAINLINE-CAA6F4F), `1b45a40a…` (GERAL-B11-R2).
2. **`casca.html` (gerado, sem toque):** o merge não tocou o arquivo;
   hash de blob idêntico antes e depois
   (`cfce32f44c18be00e8d3b58438da5d889cfd4bbb`), diff `8dbc1fa..HEAD`
   vazio nele. Conferência do gerador do projeto
   (`node scripts/gerar-shim-casca.mjs`) — `shim inalterado
   (sha256-tm6i/T9r/gRpk0eraHh+OlU1nxDeN9i4eN8xu5Hu75g=)`, zero diff;
   nunca editado à mão (não houve conflito que exigisse
   `checkout --ours` + gerador).
3. **`ESTADO.md` / `PARIDADE.md` (sem toque):** nenhum dos dois foi
   editado; hashes de blob idênticos antes e depois
   (`0cfbe67569a3f07505a4bc212d20a0787aa57db2` e
   `f93c5cb215a37aca64f5d408609ff4e217a63e1f`), diff vazio nos dois.
   Nenhuma caixa nova no `PARIDADE.md`.

## Saídas reais (npm, só nesta worktree)

Provas rodadas em `summa-nativo/tauri` desta worktree, todas exit 0:

- `npm ci`: exit 0 (45 pacotes auditados, 0 vulnerabilidades).
- `npm test` completo: **655 pass / 0 fail** (655 tests, 8 suites),
  exit 0.
- `npm run verify:fidelidade`: ok — **673 arquivos** conferem com
  `desk/src` v1.5.3 (nenhum byte divergiu), exit 0.
- `npm run check`: ok — sintaxe em **266 arquivos**, exit 0.
- `npm run test:parity`: ok — **3 verificadores de paridade**,
  exit 0.
- `npm run test:proof`: **ALL PROOFS CHECK** — provas verdes
  (77 módulos vendored, 75 artefatos conferidos), exit 0.
- Gerador: `gerar-shim-casca: shim inalterado
  (sha256-tm6i/T9r/gRpk0eraHh+OlU1nxDeN9i4eN8xu5Hu75g=)`.

## Pendências declaradas

- **cargo pendente para a suíte do merge** — nenhum `cargo` rodado
  neste pré-merge por instrução expressa (proibido usar o
  `target-tauri` compartilhado e o `pesado.sh`); nenhum número de
  cargo é afirmado para esta árvore.
- **test:janela/test:atualizador pendentes para a suíte do merge** —
  não rodados neste pré-merge por instrução expressa; nenhum número
  deles é afirmado para esta árvore.
- Nenhum app foi lançado nesta worktree.

## Limites herdados

Os pareceres transplantados descrevem bases antigas (`caa6f4f`,
`d8b774f`), não esta árvore: não foram revalidados contra
`8dbc1fa` neste pré-merge. Este pré-merge só prova a união limpa
dos documentos sobre a tip nova e a suíte npm acima; a marca de
caixas no `PARIDADE.md` e qualquer aceite são da orquestradora no
merge.
