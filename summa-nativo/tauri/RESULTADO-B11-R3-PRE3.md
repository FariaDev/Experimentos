# B.11 R3 pré-merge 3 — backuppar sobre 8dbc1fa (fase-1 atual)

Terceiro pré-merge da fatia B.11 R3 (backup/share): o tip do
pré-merge 2 (`b32600e`, branch `t3/b11-r3-pre2` — merge `cd13183`
de pais `c4d2968` + `a8ebb7b2` mais o RESULTADO do pré-merge 2)
mesclado sobre o tip atual da fase-1 (`8dbc1fa`, merge do Editor
P2 já em suíte verde), para a suíte do merge da orquestradora.
Branch `t3/b11-r3-pre3`, worktree
`/Volumes/Hd 1tb/summa-slices/r3-pre3`. Este arquivo registra só
o pré-merge 3; a fatia está em `RESULTADO-B11-R3-CAPTURAS.md`, o
repreparo em `RESULTADO-B11-R3-REPREP2.md`, o pré-merge 1 em
`RESULTADO-B11-R3-PREMERGE.md` e o pré-merge 2 em
`RESULTADO-B11-R3-PRE2.md`, transplantados junto pelo merge.

## Mapa (base → tip)

| Papel | Commit |
|---|---|
| Base comum | `c4d29684c364c90215b6b99a2594b55fc70baf38` — ESTADO CI verde no fechamento do Editor P1 |
| Lado base (nosso) | `8dbc1fafb5e5b8ba0eacc33d6aeaff4617d56a2b` — merge do Editor P2 (`2c54796`) sobre `c4d2968`; desde a base comum traz o Editor P2 (11 arquivos, +1381/−128 vs a base comum: sondas fimpar/notapar/histpar e portão do leitor no shim-boot, `estudo-shim`/`estudo.rs`, comandos `casca_estudo_*` no `lib.rs`, teste `casca-b11-editor-p2`, nota P2 no `PARIDADE.md`) |
| Lado mesclado (deles) | `b32600ede0dc1e1976a092762baf57cbe213d249` — tip do pré-merge 2: merge `cd13183` (pais `c4d2968` + `a8ebb7b2`) mais `RESULTADO-B11-R3-PRE2.md`; desde a base comum traz o R3 backup/share (40 arquivos, +1821/−9 vs a base comum) |
| Merge | `git merge --no-commit --no-ff b32600e` sobre `8dbc1fa` — merge commit `4b513f0fe21be983a2166296fe50a71aa6d4f2a5` (pais `8dbc1fa` + `b32600e`), sem push, sem trailer |
| Tip | este RESULTADO, commit seguinte ao merge, na branch `t3/b11-r3-pre3` |

Diff do merge contra cada pai reproduz exatamente o stat do lado
correspondente: contra `8dbc1fa`, 40 arquivos (+1821/−9), igual ao
diff base-comum→`b32600e`; contra `b32600e`, 11 arquivos
(+1381/−128), igual ao diff base-comum→`8dbc1fa`. Nada de um lado
só sumiu (conferido nos dois sentidos, abaixo).

## Conflitos e resolução em união

Um único conflito textual (`casca.html`); três arquivos tocaram
dos dois lados e auto-mesclaram (`PARIDADE.md`, `shim-boot.mjs`,
`lib.rs`), e `janela.rs` só o lado R3 tocou. Todas as uniões
foram conferidas por diff contra os dois pais: o payload `+`/`−`
de cada arquivo auto-mesclado é idêntico (`cmp`) ao diff do lado
correspondente contra a base comum, nos dois sentidos.

1. **`casca.html` (conflito, gerado):** resolução prescrita —
   `git checkout --ours casca.html` (lado `8dbc1fa`) +
   `node scripts/gerar-shim-casca.mjs` a partir de
   `summa-nativo/tauri`, duas passagens; a 2ª diz
   `gerar-shim-casca: shim inalterado
   (sha256-NVUtDmBT8esCLRfX6J044RNHoIx3kQyjioKo04YSJEE=)`. Hash CSP
   do bloco: `sha256-tm6i/T9r/gRpk0eraHh+OlU1nxDeN9i4eN8xu5Hu75g=`
   (lado base `8dbc1fa`; o lado mesclado `b32600e` trazia o
   `sha256-4sPVNx4/TPG9QP2Hh2+3dokuZaEelMfV+Tgp+7rRbic=` do
   pré-merge 2) → `sha256-NVUtDmBT8esCLRfX6J044RNHoIx3kQyjioKo04YSJEE=`
   (união, 3 ocorrências). Nunca editado à mão. Contra cada pai
   o numstat reproduz o lado correspondente (102/2 contra
   `8dbc1fa` = lado R3 vs a base comum; 179/48 contra `b32600e`
   = lado P2 vs a base comum) e o payload sem a linha CSP do
   `sha256-` é idêntico nos dois sentidos — contra `8dbc1fa` só
   a sonda `sondarProvaBackupPar`, o despacho `backuppar` e o
   fix do verificar embutidos; contra `b32600e` só o lado P2
   (sondas fimpar/notapar/histpar, portão do leitor, estudo)
   embutido pelo gerador.
2. **`casca-real/shim-boot.mjs` (auto-merge, união conferida):**
   contra `8dbc1fa` o diff é só o lado R3 (+97/0: sonda
   `sondarProvaBackupPar` inteira + despacho
   `modo === 'backuppar'`); contra `b32600e` o diff é só o lado
   P2 (+129/−41: sondas `sondarProvaFimPar`,
   `sondarProvaNotaPar` e `sondarProvaHistPar` com os despachos
   `fimpar`/`notapar`/`notaguard`/`histpar`, portão do leitor
   da P2 e a fiação do estudo). Sondas dos dois lados presentes.
3. **`src-tauri/src/lib.rs` (auto-merge, união conferida):**
   contra `8dbc1fa` o diff é só `+"backuppar",` ao fim da lista
   de modos em `test_costuras_inertes` (+1/0); contra `b32600e`
   o diff é só o lado P2 (+128/−30: `mod estudo;` e os comandos
   `estudo::casca_estudo_ler`, `casca_estudo_gravar` e
   `casca_estudo_quarentenar` registrados). Payload idêntico
   nos dois sentidos.
4. **`src-tauri/src/janela.rs` (auto-merge, só o R3 tocou):**
   contra `8dbc1fa` o diff é só a allowlist do `lado_prova_de`
   terminar em `... | "attachparimg" | "backuppar")` (+1/−1);
   contra `b32600e` o diff é vazio — o lado P2 não tocou
   `janela.rs` contra a base comum.
5. **`fase-1/PARIDADE.md` (auto-merge, união conferida):** contra
   `8dbc1fa` o diff é só as 14 linhas da nota datada dos pares
   visuais R3 (sem virar caixa); contra `b32600e` o diff é só
   as 20 linhas da nota editor P2 (achados 8–17, sem caixa
   própria). Nenhuma linha de caixa tocada: a varredura de
   linhas `+`/`−` com `- [ ]`/`- [x]` é vazia nos dois sentidos.
   A virada das notas segue do orquestrador no merge.
6. **`scripts/gerar-shim-casca.mjs` (nenhum lado mudou):** o
   diff `8dbc1fa`..`b32600e` é vazio — a mesma versão da base
   comum nos dois pais, com os módulos embutidos (`backup-*` do
   R3 e Ambitus/atualizador/estudo do lado base). O gerador foi
   usado, não editado.
7. **Regexes de allowlist nos testes (já na fatia, preservadas):**
   `casca-b11-attachpar`, `casca-b11-exportwhere`,
   `casca-b11-fatia15`, `casca-b11-followpar` e
   `casca-b11-openimage` terminam o grupo do `lado_prova_de` com
   `( | "backuppar")?` antes do `)`; `casca-b11-r3pares` afirma
   `| "backuppar")` direto e `casca-b11-r3-backup` afirma o
   mapeamento `ok` do verificar. Cobertas pelo `npm test` verde
   abaixo; o teste `casca-b11-editor-p2` já estava no lado base.
8. **Demais arquivos do lado R3** (`backup-shim.mjs` com o fix
   `okay`→`ok`, scripts `capturar-153-r3par.mjs`/
   `provar-tauri-r3par.mjs`, os RESULTADOs inclusive o do
   pré-merge 2 e os 20 PNGs): sem contraparte no lado P2,
   entrada limpa pelo merge.

`fase-1/ESTADO.md` intocado: os diffs contra `8dbc1fa` e contra
`b32600e` são vazios.

## Os 20 PNGs

`capturas-prova-b11r3par/` entrou inteiro pelo merge: **20 PNGs**,
e o hash de cada blob desta árvore é idêntico ao blob de
`b32600e` no mesmo caminho (`git ls-tree` conferido com `cmp`,
20 conferidos, 0 divergentes) — e, pelo pré-merge 2, ao de
`8f59fc7`. Nada foi recapturado neste pré-merge; a prova visual
segue a da recaptura/reprep (tabela de etapas e tamanhos em
`RESULTADO-B11-R3-PREMERGE.md`, os mesmos bytes).

## Saídas reais (npm, só nesta worktree)

Provas rodadas em `summa-nativo/tauri` desta worktree, na árvore
já mesclada (logs em `/tmp/pre3-*.log`):

- `npm ci`: exit 0 (45 pacotes, 0 vulnerabilidades).
- `npm test` completo: **658 pass / 0 fail** (658 tests, 8
  suites, 0 skipped), exit 0.
- `npm run verify:fidelidade`: ok — **673 arquivos** conferem
  com `desk/src` v1.5.3 (nenhum byte divergiu), exit 0.
- `npm run check`: ok — sintaxe em **269 arquivos**, exit 0.
- `npm run test:parity`: ok — **3 verificadores de paridade**
  (`CORES PASSED (60000 comparações em 20000 casos)`,
  `FIND PASSED (20000 comparações em 20000 casos)`, worklog),
  exit 0.
- `npm run test:proof`: **ALL PROOFS CHECK** — provas verdes
  (77 módulos vendored, 75 artefatos conferidos), exit 0.
- Gerador: 2ª passagem `shim inalterado
  (sha256-NVUtDmBT8esCLRfX6J044RNHoIx3kQyjioKo04YSJEE=)`.

## Pendente para a suíte do merge (explícito)

- **cargo**: nenhum `cargo` rodado neste pré-merge (proibido por
  instrução; sem usar o target-tauri compartilhado nem o
  `pesado.sh`); nenhum número de cargo é afirmado para esta
  árvore. A allowlist `backuppar` em `janela.rs`/`lib.rs` foi
  conferida por leitura, diff nos dois sentidos e pelas
  regexes dos testes npm — a compilação e os
  `test_costuras_inertes` são da suíte do merge.
- **test:janela**: não rodado (proibido por instrução); nenhum
  número afirmado.
- **test:atualizador**: não rodado (proibido por instrução);
  nenhum número afirmado.
- O app não foi lançado neste pré-merge: nenhum porte ou
  1.5.3 aberto, e os scripts de GUI (`capturar-153-r3par.mjs`,
  `provar-tauri-r3par.mjs`) não foram executados — nada para a
  guarda `isolamento-captura.mjs` conter.

## Limites honestos (herdados da reprep2/pré-merge 1)

- Confirmar/aplicar restauração, exportar e importar **não**
  foram fotografados (escopo retomado = até a prévia); os
  roteiros param após a prévia por
  `SUMMA_R3PAR_PARAR_APOS=previa`.
- A divergência da prévia (porte não lista materiais da versão
  nem a caixa “Usar as cópias restauradas”) segue registrada
  para o duet no `RESULTADO-B11-R3-PREMERGE.md`; não corrigida
  aqui.
- Sem recaptura: identidade dos PNGs por hash de blob contra
  `b32600e` (pré-merge 2: contra `8f59fc7`).
