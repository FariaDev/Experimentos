# B.11 R3 pré-merge 2 — backuppar sobre c4d2968 (fase-1 atual)

Segundo pré-merge da fatia B.11 R3 (backup/share): o tip do
pré-merge anterior (`a8ebb7b`, branch `t3/b11-r3-premerge`) mesclado
sobre o tip atual da fase-1, para a suíte do merge da
orquestradora. Branch `t3/b11-r3-pre2`, worktree
`/Volumes/Hd 1tb/summa-slices/r3-pre2`. Este arquivo registra só o
pré-merge 2; a fatia está em `RESULTADO-B11-R3-CAPTURAS.md`, o
repreparo em `RESULTADO-B11-R3-REPREP2.md` e o pré-merge 1 em
`RESULTADO-B11-R3-PREMERGE.md`, transplantados junto pelo merge.

## Mapa (base → tip)

| Papel | Commit |
|---|---|
| Base comum | `dccd53cf26cfa598c2159a7e0d336ab7ee22c1c8` — mescla GGB-03 enquadramento |
| Lado base (nosso) | `c4d29684c364c90215b6b99a2594b55fc70baf38` — ESTADO CI verde no fechamento do Editor P1; desde a base comum traz Ambitus (ponte no shim + `ambitus.rs`), D29/sobre + atualizador-componentes, menus/i18n P2, Editor P1 (+recheck) e revisor P2-fixes (81 arquivos, +13443/−298 vs a base comum) |
| Lado mesclado (deles) | `a8ebb7b2eec473837eb8e84cca4c8c3f7b836e46` — RESULTADO do pré-merge 1 sobre o merge `4484b97` da reprep2 `8f59fc7` (par visual R3 `76b2ce3`, regexes `58c543b`/`76ef134`, adendo `1b37e92`, 20 PNGs recapturados `1f99888`) sobre `dccd53c` (39 arquivos, +1672/−9 vs a base comum) |
| Merge | `git merge --no-commit --no-ff a8ebb7b` sobre `c4d2968` — merge commit `cd131834747817a724bce982dea2c895cfad7b45` (pais `c4d2968` + `a8ebb7b`), sem push, sem trailer |
| Tip | este RESULTADO, commit seguinte ao merge, na branch `t3/b11-r3-pre2` |

Diff do merge contra cada pai reproduz exatamente o stat do lado
correspondente: contra `c4d2968`, 39 arquivos (+1672/−9), igual ao
diff base-comum→`a8ebb7b`; contra `a8ebb7b`, 81 arquivos
(+13443/−298), igual ao diff base-comum→`c4d2968`. Nada de um lado
só sumiu (conferido nos dois sentidos, abaixo).

## Conflitos e resolução em união

Um único conflito textual (`casca.html`); cinco arquivos tocaram
dos dois lados e auto-mesclaram. Todas as uniões foram conferidas
por diff contra os dois pais:

1. **`casca.html` (conflito, gerado):** resolução prescrita —
   `git checkout --ours casca.html` + `node
   scripts/gerar-shim-casca.mjs` a partir de `summa-nativo/tauri`,
   duas passagens; a 2ª diz `gerar-shim-casca: shim inalterado
   (sha256-4sPVNx4/TPG9QP2Hh2+3dokuZaEelMfV+Tgp+7rRbic=)`. Hash CSP
   do bloco: `sha256-VOEfXx54hGpBnNyW1VXco2f4sNauD7AYTxsu7rnHMvY=`
   (lado base `c4d2968`) → `sha256-4sPVNx4/TPG9QP2Hh2+3dokuZaEelMfV+Tgp+7rRbic=`
   (união, 3 ocorrências). Nunca editado à mão. Contra cada pai o
   diff é só o lado do outro (sonda `sondarProvaBackupPar` +
   despacho `backuppar` e fix do verificar de um lado; Ambitus,
   atualizador-componentes, editores P1/P2, menus e sobre do
   outro, embutidos pelo gerador).
2. **`casca-real/shim-boot.mjs` (auto-merge, união conferida):**
   contra `c4d2968` o diff é só o lado R3 (+97: sonda
   `sondarProvaBackupPar` inteira + despacho `modo ===
   'backuppar'`); contra `a8ebb7b` o diff é só o lado base
   (imports e fiação Ambitus — `criarPonteAmbitus`,
   `ambitusLinked`, transporte `casca_ambitus_*` —,
   atualizador-componentes/D29, editores P1/P2, menus/i18n).
   Sondas dos dois lados presentes.
3. **`src-tauri/src/lib.rs` (auto-merge, união conferida):**
   contra `c4d2968` o diff é só `+"backuppar",` em
   `test_costuras_inertes`; contra `a8ebb7b` o diff é só o lado
   base (`mod ambitus;`, `mod sobre;`, comandos `casca_ambitus_*`
   e `casca_xournal_*`/`casca_opencode_fatos` registrados,
   `manage`/`encerrar` do transporte).
4. **`src-tauri/src/janela.rs` (auto-merge, união conferida):**
   contra `c4d2968` o diff é só a allowlist do `lado_prova_de`
   terminar em `... | "attachparimg" | "backuppar")`; contra
   `a8ebb7b` o diff é só o lado base (`url_da_lateral` com
   `?lang=` P2-5/P2-14, ordem `[cancelar, confirmar]` pelo rótulo
   P2-13). Os dois lados coexistem no arquivo.
5. **`scripts/gerar-shim-casca.mjs` (só o lado base mudou):**
   contra `c4d2968` o diff é vazio — a versão mesclada é a da base
   nova, com `ambitus-png.mjs`, `ambitus-shim.mjs`,
   `ambitus-rotas.mjs` e `atualizador-componentes-shim.mjs` em
   `MODULOS_EMBUTIDOS` e na regex de imports; contra `a8ebb7b` o
   diff é só esse lado base. Os módulos `backup-*` já estavam na
   lista da base comum. O gerador foi usado, não editado.
6. **`fase-1/PARIDADE.md` (auto-merge, união conferida):** contra
   `c4d2968` o diff é só as 14 linhas da nota datada dos pares
   visuais R3 já vinda da reprep (sem caixa nova, sem flip);
   contra `a8ebb7b` o diff é só o que a base nova já trazia
   (notas Ambitus, D29/recheck/decisões, menus P2, Editor P1,
   revisor P2-fixes). A virada da nota segue do orquestrador no
   merge.
7. **Regexes de allowlist nos testes (já na fatia, preservadas):**
   `casca-b11-attachpar`, `casca-b11-exportwhere`,
   `casca-b11-fatia15`, `casca-b11-followpar` e
   `casca-b11-openimage` terminam o grupo do `lado_prova_de` com
   `( | "backuppar")?` antes do `)`; `casca-b11-r3pares` afirma
   `| "backuppar")` direto e `casca-b11-r3-backup` afirma o
   mapeamento `ok` do verificar. Varredura por `attachparimg` nos
   testes: nenhuma outra regex ancorada no fim da allowlist ficou
   sem o opcional (`casca-b11-selecao-tinta` usa `includes` e
   `casca-b11-fatia14` casa só o prefixo `| "ggb" | "peca12"`).
8. **Demais arquivos do lado R3** (`backup-shim.mjs` com o fix
   `okay`→`ok`, scripts `capturar-153-r3par.mjs`/
   `provar-tauri-r3par.mjs`, os RESULTADOs e os 20 PNGs): sem
   contraparte na base nova, entrada limpa pelo merge.

`fase-1/ESTADO.md` intocado: o diff contra `c4d2968` é vazio.

## Os 20 PNGs

`capturas-prova-b11r3par/` entrou inteiro pelo merge: **20 PNGs**,
e o `git hash-object` de cada arquivo desta árvore é idêntico ao
blob de `8f59fc7` no mesmo caminho — 20 conferidos, 0 divergentes.
Nada foi recapturado neste pré-merge; a prova visual segue a da
recaptura/reprep (tabela de etapas e tamanhos em
`RESULTADO-B11-R3-PREMERGE.md`, os mesmos bytes).

## Saídas reais (npm, só nesta worktree)

Provas rodadas em `summa-nativo/tauri` desta worktree, na árvore
já mesclada (logs em `/tmp/r3pre2-*.log`):

- `npm ci`: exit 0.
- `npm test` completo: **647 pass / 0 fail** (647 tests, 8 suites),
  exit 0.
- `npm run verify:fidelidade`: ok — **673 arquivos** conferem com
  `desk/src` v1.5.3 (nenhum byte divergiu), exit 0.
- `npm run check`: ok — sintaxe em **268 arquivos**, exit 0.
- `npm run test:parity`: ok — **3 verificadores de paridade**
  (`CORES PASSED (60000 comparações em 20000 casos)`,
  `FIND PASSED (20000 comparações em 20000 casos)`, worklog),
  exit 0.
- `npm run test:proof`: **ALL PROOFS CHECK** — provas verdes
  (77 módulos vendored, 75 artefatos conferidos), exit 0.
- Gerador: 2ª passagem `shim inalterado
  (sha256-4sPVNx4/TPG9QP2Hh2+3dokuZaEelMfV+Tgp+7rRbic=)`.

## Pendente para a suíte do merge (explícito)

- **cargo**: nenhum `cargo` rodado neste pré-merge (proibido por
  instrução); nenhum número de cargo é afirmado para esta árvore.
  A allowlist `backuppar` em `janela.rs`/`lib.rs` foi conferida
  por leitura, diff nos dois sentidos e pelas regexes dos testes
  npm — a compilação e os `test_costuras_inertes` são da suíte
  do merge.
- **test:janela**: não rodado (proibido por instrução); nenhum
  número afirmado.
- **test:atualizador**: não rodado (proibido por instrução);
  nenhum número afirmado.
- O app não foi lançado neste pré-merge.

## Limites honestos (herdados da reprep2/pré-merge 1)

- Confirmar/aplicar restauração, exportar e importar **não** foram
  fotografados (escopo retomado = até a prévia); os roteiros param
  após a prévia por `SUMMA_R3PAR_PARAR_APOS=previa`.
- A divergência da prévia (porte não lista materiais da versão nem
  a caixa “Usar as cópias restauradas”) segue registrada para o
  duet no `RESULTADO-B11-R3-PREMERGE.md`; não corrigida aqui.
- Sem recaptura: identidade dos PNGs por hash de blob contra
  `8f59fc7`.
