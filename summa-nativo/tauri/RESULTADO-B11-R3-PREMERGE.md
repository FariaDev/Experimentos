# B.11 R3 pré-merge — reprep2 (backup/share) sobre dccd53c (com GGB-03/GGB-04)

Pré-mescla da fatia R3 reprep2 (par visual backup/share, tip `8f59fc7`,
que já inclui os 20 PNGs recapturados commitados) sobre a mainline que
já mesclou o GGB-03, pronta para a suíte de merge da orquestradora.
Branch `t3/b11-r3-premerge`, worktree
`/Volumes/Hd 1tb/summa-slices/r3-pre`. Este arquivo registra só o
pré-merge; a fatia está em `RESULTADO-B11-R3-CAPTURAS.md`, o repreparo
em `RESULTADO-B11-R3-REPREP2.md` (e o adendo da prep em
`RESULTADO-B11-R3CAPTURAS-PREP.md`), transplantados junto pelo merge.

## Mapa (base → merge)

| Papel | Commit |
|---|---|
| Base comum | `d6a2642` (merge de capturas-followup na mainline) |
| Lado base (já inclui GGB-03/GGB-04) | `dccd53c` — merge `37fb329` do GGB-03 enquadramento (pré-merge `7cdfc3f` sobre `558a391`, que inclui o merge `4ea8828` do GGB-04 consentimento) + ESTADO de CI verde no fechamento do GGB-04 |
| Lado mesclado | `8f59fc7` — R3 reprep2 sobre `d6a2642` (6 commits: par visual `76b2ce3`, regex attachpar `58c543b`, adendo da prep `1b37e92`, regex followpar `76ef134`, 20 PNGs recapturados `1f99888`, RESULTADO reprep2 `8f59fc7`) |
| Merge | `git merge --no-ff 8f59fc7` sobre `dccd53c`, sem push, sem fast-forward — merge commit `4484b97a8f36d3d7850fe7b67fea298ea62f15af` (pais `dccd53c` + `8f59fc7`) |

Diff total vs `dccd53c`: 38 arquivos (a fatia R3 sobre a base nova),
zero toque em `casca-real/src/` além do já mesclado.

## Conflitos e resolução em união

Um único conflito textual; o resto auto-mesclou. Todas as uniões
foram conferidas por diff nos dois sentidos (contra `dccd53c` e
contra `8f59fc7`):

1. **`casca.html` (conflito, gerado):** só a linha do CSP (hash
   8–12). Resolução: `git checkout --ours` + regeneração com o
   gerador do projeto (`node scripts/gerar-shim-casca.mjs` a partir
   de `summa-nativo/tauri`, duas passagens; a 2ª idempotente:
   "shim inalterado"). Hash CSP do bloco:
   `sha256-yLwqTU3bUzxd86s42aEQGNdFF5fGwsUOWpwC3q3rS30=` (lado GGB) →
   `sha256-7+we7AGDwVSgydAOYPvizdh1kOBoOGLT3fQzsg/1Z7M=` (união, 3
   ocorrências). Nunca editado à mão. Contra `dccd53c` o diff é só
   o lado R3 (CSP, fix do verificar, `sondarProvaBackupPar` +
   despacho `backuppar`); contra `8f59fc7` o diff é só o lado GGB
   (CSP, comentário do `ggb-quadro.mjs`, `viewportWidth`). O
   artefato carrega as sondas dos dois lados. **Gerador intocado**:
   `scripts/gerar-shim-casca.mjs` não mudou.
2. **`PARIDADE.md` (auto-merge, união conferida):** contra
   `dccd53c` o diff é só as 14 linhas da nota datada R3 (pares
   visuais R3, sem virar caixa) — nenhuma caixa nova, nenhuma
   caixa tocada; contra `8f59fc7` o diff é só o que a base nova já
   trazia (nota GGB-03, parágrafos followup R1/R11/R8 corrigidos,
   nota GGB-04-consentimento + adendo reprep2).
3. **`src-tauri/src/janela.rs` (auto-merge, união conferida):**
   contra `dccd53c` o diff é só a allowlist:
   `... | "attachparimg" | "backuppar"`; contra `8f59fc7` o diff é
   só o lado GGB-03 (snapshot da vista em `casca_ggb_capturar_vista`).
4. **`src-tauri/src/lib.rs` (auto-merge, união conferida):** contra
   `dccd53c` o diff é só `+"backuppar",` na lista de
   `test_costuras_inertes`; contra `8f59fc7` o diff é só o lado
   GGB-04/GGB-03 (`mod ggb_consentimento;`/`mod vista;` + espelho
   terminal `--geogebra-offline` em `run()`).
5. **Demais arquivos do R3** (`casca-real/shim-boot.mjs`,
   `casca-real/backup-shim.mjs`, testes da allowlist
   `casca-b11-attachpar`/`exportwhere`/`fatia15`/`followpar`/
   `openimage` + `r3-backup`/`r3pares`, scripts
   `capturar-153-r3par.mjs`/`provar-tauri-r3par.mjs`, os 3
   RESULTADOs e os 20 PNGs): sem contraparte na base nova, entrada
   limpa; `shim-boot.mjs`/`backup-shim.mjs` byte-idênticos ao lado
   R3 (diff contra `8f59fc7` vazio), testes com a união
   `( \| "backuppar")?` ao fim já vinda da reprep.

`fase-1/ESTADO.md` não foi editado (diff vazio contra `dccd53c`).
`PARIDADE.md` só recebeu a nota que a reprep já trazia (item 2),
sem caixa nova — a marca `[x]` do R3 é da orquestradora no merge.

## Os 20 PNGs no merge (commit `1f99888`)

`capturas-prova-b11r3par/` entra inteiro pelo merge: **20 PNGs**
contados nesta árvore (`ls *.png | wc -l` = 20; `git ls-tree
8f59fc7` no mesmo caminho = 20) e o `git hash-object` de cada cópia
é idêntico ao blob de `8f59fc7` (nenhuma divergência). Tamanhos
conferidos por `wc -c` nesta árvore — batem com a tabela da reprep.
Dimensão 2382×1526 conferida com `sips` na reprep/recaptura; aqui a
identidade é por hash de blob. Nada foi recapturado neste
pré-merge.

| Etapa | Fiel claro | Fiel escuro | Porte claro | Porte escuro |
|---|---|---|---|---|
| Painel | 153-claro-r3-painel.png (265941 B) | 153-escuro-r3-painel.png (269847 B) | tauri-claro-r3-painel.png (276002 B) | tauri-escuro-r3-painel.png (278723 B) |
| Criado | 153-claro-r3-criado.png (282867 B) | 153-escuro-r3-criado.png (286009 B) | tauri-claro-r3-criado.png (291218 B) | tauri-escuro-r3-criado.png (293171 B) |
| Restaurar (lista) | 153-claro-r3-restaurar.png (267928 B) | 153-escuro-r3-restaurar.png (265945 B) | tauri-claro-r3-restaurar.png (270740 B) | tauri-escuro-r3-restaurar.png (266947 B) |
| Verificar | 153-claro-r3-verificar.png (266826 B) | 153-escuro-r3-verificar.png (264649 B) | tauri-claro-r3-verificar.png (270461 B) | tauri-escuro-r3-verificar.png (266589 B) |
| Prévia | 153-claro-r3-previa.png (335429 B) | 153-escuro-r3-previa.png (338990 B) | tauri-claro-r3-previa.png (312418 B) | tauri-escuro-r3-previa.png (314058 B) |

## Decisão para o Duet (verbatim da reprep2/recaptura, não corrigida aqui)

> - **1.5.3 faz X**: a prévia lista “Materiais da versão (as pastas
>   originais são preservadas):” com os cursos da versão e a caixa
>   “Usar as cópias restauradas (a pasta original não é tocada)”
>   (visível nas duas fotos `153-*-r3-previa.png`).
> - **Porte faz Y**: a prévia não lista materiais nem mostra essa
>   caixa — só “Restaurar também minhas configurações e matérias”
>   (visível nas duas fotos `tauri-*-r3-previa.png`). As contagens
>   também divergem por conteúdo de runtime (fiel claro 10
>   substituídos/2 novos/4 fora; escuro 11/2/5; porte 11/1/2 nos
>   dois temas), o que é esperado entre snapshots diferentes.
> - **Caminho provável (arquivo:linha)**: o painel do porte
>   renderiza a lista e a caixa **só quando o plano traz materiais**
>   (`casca-real/src/backup-panel.mjs:511-520`, `materials.length`);
>   o plano vem de `previaRestauracao` no shim
>   (`casca-real/backup-shim.mjs:265-276` → `decorarPlano`)
>   alimentado por `casca_copia_preparar`
>   (`src-tauri/src/restauracao.rs:748`), cujos grupos saem de
>   `grupos_material` (`restauracao.rs:222-240`, filtro
>   `kind == "material"` em `courses/<id>/…`) sobre o `materials` do
>   manifesto gravado na criação (`src-tauri/src/copiacria.rs:469`).
> - **Recomendação**: corrigir no porte (dono R3) para listar
>   materiais e a caixa como a fiel. **Visível: sim** — é informação
>   de restauração com consequência direta (“a pasta original não é
>   tocada”); escondê-la muda a decisão do usuário sem aviso. Esta
>   fatia **não** corrige por conta própria (divergência já nomeada;
>   não vira caixa por aqui).

Chrome/host já decidido (verbatim da recaptura): spinner nativo do
WKWebView (fiel) × stepper custom (porte) durante as cargas;
titlebar clara no escuro da fiel × escura no porte; tooltip
“Fechar” sobre o × em algumas fotos de painel dos dois lados
(artefato de captura).

## Saídas reais (npm, só nesta worktree)

Provas rodadas em `summa-nativo/tauri` desta worktree (logs em
`/tmp/r3-premerge-*.log`, saída redirecionada, nada via pipe):

- `npm ci`: exit 0.
- `npm test` completo: **595 pass / 0 fail** (595 tests, 8 suites),
  exit 0.
- `npm run verify:fidelidade`: ok — **673 arquivos** conferem com
  `desk/src` v1.5.3 (nenhum byte divergiu), exit 0.
- `npm run check`: ok — sintaxe em **254 arquivos**, exit 0.
- `npm run test:parity`: ok — **3 verificadores de paridade**
  (`CORES PASSED (60000 comparações em 20000 casos)`,
  `FIND PASSED (20000 comparações em 20000 casos)`, worklog),
  exit 0.
- `npm run test:proof`: **ALL PROOFS CHECK** — provas verdes
  (77 módulos vendored, 75 artefatos conferidos), exit 0.
- Gerador: `gerar-shim-casca: shim inalterado
  (sha256-7+we7AGDwVSgydAOYPvizdh1kOBoOGLT3fQzsg/1Z7M=)` (também
  conferido de novo depois do `npm ci`, sem diff).

## Pendências declaradas

- **cargo pendente para a suíte do merge** — nenhum `cargo` rodado
  neste pré-merge por instrução expressa; o `target-tauri`
  compartilhado não foi usado. Nenhum número de cargo é afirmado
  para esta árvore.
- **test:janela/test:atualizador pendentes para a suíte do merge**
  — não rodados neste pré-merge por instrução expressa; nenhum
  número deles é afirmado para esta árvore.

## Limites honestos (herdados da reprep2)

- Confirmar/aplicar restauração, exportar e importar **não** foram
  fotografados (escopo retomado = até a prévia, igual ao original;
  os roteiros param após a prévia por `SUMMA_R3PAR_PARAR_APOS=previa`).
- Contagens/tamanhos de snapshot variam com o runtime montado em
  cada corrida (fiel 12–13 arquivos); as telas são comparáveis em
  layout/texto, não em bytes de snapshot.
- Sem Rust compilado: a allowlist `backuppar` em `janela.rs`/
  `lib.rs` foi conferida por leitura e pelas regexes dos testes
  npm, não por `cargo test` (cargo pendente para a suíte do merge).
- Sem recaptura: os pares visuais seguem provados pelo RESULTADO da
  recaptura; este repreparo só copiou os PNGs (md5 idêntico ao da
  origem) e não re-fotografou nada. (Neste pré-merge, idem: os 20
  PNGs entraram por merge com `hash-object` idêntico aos blobs de
  `8f59fc7`; nada foi re-fotografado.)
