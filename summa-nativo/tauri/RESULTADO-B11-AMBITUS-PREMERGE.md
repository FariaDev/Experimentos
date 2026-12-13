# RESULTADO-B11-AMBITUS-PREMERGE — pré-merge da fatia Ambitus ponte+GUI sobre 558a391

Worktree `ambitus-pre`, branch `t3/b11-ambitus-premerge`, base
`558a391` (MARCO do merge GGB-04). Merge `--no-ff --no-commit` de
`2f1cf89` (tip reprep2 Ambitus GUI), merge-base `d6a2642`, fechado
em `0eeb7f6`. **Sem push, sem PR**: pronta para a suíte completa da
orquestradora. `summa-nativo/fase-1/ESTADO.md` intocado. Nenhuma
caixa do PARIDADE virada por este pré-merge (só as notas auto-merge
da reprep; a marca `[~]` segue da orquestradora).

## Mapa

| | Commit |
|---|---|
| Base | `558a391` sobre `d6a2642`: delta GGB-04-consentimento mesclado (10 arquivos: `lib.rs`, `ggb_pack.rs`, `ggb_consentimento.rs`+testes, `ggb.html`, PARIDADE, ESTADO, 2 RESULTADOS GGB-04; **zero** toque em shim/casca.html) |
| Fatia | `2f1cf89` sobre `d6a2642`: 9 commits (`dcbb321` ponte no shim → `6977b27` RESULTADO+PARIDADE → `52741d7` transporte Rust → `57b8118` fiação shim-boot+casca regenerado → `3f79cb2` RESULTADO+PARIDADE → `da9a1e3` cliente sintético nomeado → `e0b4234` três correções do shim → `ac0a4eb` roteiros/capturas/RESULTADO-GUI → `ad82a97` testes R12), 40 arquivos, +5731/−68 |
| Sobreposição dos deltas | só 2 arquivos: `summa-nativo/fase-1/PARIDADE.md` e `summa-nativo/tauri/src-tauri/src/lib.rs` |

## Conflitos e resolução

**Nenhum conflito.** `Automatic merge went well` (com
`--no-commit`); zero entradas `U` no índice. Os dois arquivos de
sobreposição foram auto-merge com **união conferida à mão**
(preservando os dois lados), via `diff --cached 558a391`:

- **PARIDADE.md** — as duas notas Ambitus da reprep (ponte+transporte
  D27/D28 e GUI, com `caixa segue `[~]` até o merge julgar, sem `[x]`
  apoiado em stub` e `caixa segue `[~]`, sem flip nesta nota`)
  entraram na seção Conferir ao lado das edições da base (notas
  R1/R11/R8 encerradas no merge GGB-04 e nota GGB-04-consentimento
  com adendo reprep2). Diff contra `558a391` = só as 18 linhas
  Ambitus; nenhuma caixa nova.
- **lib.rs** — `mod ambitus;`, `.manage(TransporteAmbitus)`, casos
  `Destroyed`/setup e os três comandos `casca_ambitus_responder`/
  `_identidade`/`_pronto` da fatia unidos a `mod ggb_consentimento;`
  e à saída terminal `--geogebra-offline` da base; allowlist
  `fimpar/histpar/notaguard/notapar` do `d6a2642` intacta. Diff
  contra `558a391` = só os hunks Ambitus.
- **casca.html** — sem conflito (a base não tocou os insumos do
  shim); **não editado à mão**: regenerado com
  `cd summa-nativo/tauri && node scripts/gerar-shim-casca.mjs`
  antes do merge fechar e em passada final após as provas: nas
  duas, `shim inalterado`, hash CSP
  `sha256-Zb+dF4SSEvHXTQJVEGPKRLiniOmQu47tXlLWuG1vot8=` — idêntico
  ao hash final do tip reprep2 (`RESULTADO-B11-AMBITUS-REPREP2.md`),
  prova de que o delta da base não alcança o shim.
- **shim-boot.mjs / conferir-shim / config-*** — lado da fatia
  sobre `d6a2642`, que já trazia o followup: conferido no tip
  mesclado — ponte Ambitus (`ponteAmbitus`, 16 ocorrências) **e**
  sondas `sondarProvaFimPar`/`sondarProvaNotaPar`/`sondarProvaHistPar`
  com dispatch `fimpar/...` e resolução preguiçosa `nucleosAgora`
  juntos.
- **`casca-real/src/`**: diff contra `558a391` é **zero**.

## Provas reais (só npm, nesta worktree; logs `/tmp/b11ambpre-*.log`, `EXIT:` lido do próprio log)

- `npm ci` — `EXIT:0` (aviso install-scripts do fsevents, sem efeito).
- `npm test` completo — **607/607** (`tests 607, pass 607, fail 0`),
  `EXIT:0`. Mesmo total do tip reprep2 sobre `d6a2642` (607): o delta
  da base é Rust/HTML sem teste JS novo, e nenhum teste Ambitus
  colidiu com os da base.
- `npm run verify:fidelidade` — **673 arquivos conferem**, `EXIT:0`.
- `npm run check` — sintaxe ok em **260 arquivos**, `EXIT:0`.
- `npm run test:parity` — **3 verificadores de paridade ok**, `EXIT:0`.
- `npm run test:proof` — **ALL PROOFS CHECK** (77 módulos vendored,
  75 artefatos conferidos), `EXIT:0`.
- Gerador em passada final: `shim inalterado` (hash CSP acima).

## Pendências

- **cargo pendente para a suíte do merge** — nenhum `cargo` rodado
  aqui, por instrução (nem o target-tauri compartilhado tocado).
  Os 4 testes do transporte Ambitus (`ambitus::testes::*`) seguem
  como provados no tip reprep2 (195 rodados, 194 passed, 1 ignored)
  e só serão revalidados sobre esta união com `lib.rs` na suíte da
  orquestradora.
- **test:janela/test:atualizador pendentes para a suíte do merge** —
  não rodados aqui, por instrução.

## Limites herdados (verbatim do tip reprep2 e dos RESULTADOS que ele carrega)

- Da reprep2 (`RESULTADO-B11-AMBITUS-REPREP2.md`, §Limites honestos):
  nenhum app foi lançado no repreparo — a prova fotográfica é a
  reutilização byte-idêntica dos PNGs de `bfd5db7`/`ac81bf4`,
  exercitados sob a guarda de isolamento na origem (ver
  `RESULTADO-B11-AMBITUS-GUI.md`); a guarda
  (`scripts/isolamento-captura.mjs`) não foi exercitada no
  repreparo. Este pré-merge também não lançou app nenhum: é merge
  de árvore + provas npm.
- Da GUI (`RESULTADO-B11-AMBITUS-GUI.md`, §Limites honestos): «O
  texto da tinta nesta prova é produzido pela sessão de leitura do
  próprio porte (tutor embutido); **OpenCode real não foi contatado**
  — sem rede e sem dado real, por desenho da guarda.» E: «O envio
  de página e a leitura de tinta **pelo Ambitus real** seguem sem
  exercício»; «O PNG sintético do cliente fake é um quadrado 4×4
  RGBA». Caixa do PARIDADE segue `[~]` — flip é do orquestrador no
  merge.
- Da ponte (`RESULTADO-B11-AMBITUS.md`, §4): «**Leitura de tinta de
  produção não provada** contra OpenCode real»; «a composição no
  app lançado e a leitura de tinta contra OpenCode real seguem sem
  prova de campo» (nota no PARIDADE); «`[~]` até o merge julgar».
  Ou seja: **leitura de tinta OpenCode real segue `[~]`** — a
  sessão descartável de produção (`lerTintaAmbitus`) não foi provada
  contra um OpenCode real em nenhuma das três camadas (ponte, GUI,
  reprep2), e este pré-merge herda o limite sem alterá-lo.
- Disco: livre na raiz interna acima do piso de 26.214.400 KiB
  durante as provas (26.805.016 KiB ao fim); nenhum `tmutil` usado.
  `node_modules` desta worktree removido ao fim, como no repreparo.
- Sem push, sem tag, sem PR, sem tocar fora de `summa-nativo/`.
  Commits sem `Co-Authored-By`.
