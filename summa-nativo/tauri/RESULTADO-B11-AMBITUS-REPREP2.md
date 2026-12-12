# RESULTADO-B11-AMBITUS-REPREP2 — repreparo da fatia Ambitus GUI sobre d6a2642

Branch local `t3/b11-ambitus-reprep2` sobre `d6a2642` (merge de
capturas-followup na mainline `summa-nativo/fase-1`). **Sem push, sem
PR**: pronta para o merge da orquestradora, com a suíte completa dela
no merge. Nenhuma caixa do PARIDADE foi virada (o item Conferir segue
`[~]`). `summa-nativo/fase-1/ESTADO.md` intocado.

## O que é este repreparo

A prep anterior (`t3/b11-ambitus-gui-rebase-prep` @ `a0fa671` sobre
`e74e13e`, ver `RESULTADO-B11-AMBITUS-GUI-PREP.md` naquela branch)
transplantou a pilha Ambitus GUI (`970e29d..9a728a4` no preparo; 9
originais `b32286a..ac81bf4` menos o descarte vazio da guarda, mais o
fixup de testes R12). Este repreparo transplanta esses mesmos 9
commits da prep sobre a base nova `d6a2642`, que já inclui o
capturas-followup (pares R1/R11/R8, correção preguiçosa do cartão e
allowlist `fimpar/histpar/notaguard/notapar`).

## Mapa prep → reprep2

| Prep (sobre `e74e13e`) | Reprep2 (sobre `d6a2642`) | Nota |
|---|---|---|
| `970e29d` ponte no shim | `dcbb321` | conflito no `casca.html` |
| `b20e9d5` RESULTADO + PARIDADE | `6977b27` | limpo |
| `8da23bc` transporte Rust | `52741d7` | limpo (`lib.rs` automático) |
| `b80b362` fiação no shim-boot | `57b8118` | conflito no `casca.html` |
| `703a6e1` RESULTADO atualizado + PARIDADE | `3f79cb2` | limpo |
| `8627cf5` cliente sintético nomeado | `da9a1e3` | limpo |
| `58590c3` três correções do shim | `e0b4234` | conflito no `casca.html` |
| `bfd5db7` roteiros, capturas, RESULTADO-GUI | `ac0a4eb` | limpo |
| `9a728a4` fixup testes R12 (só testes) | `ad82a97` | limpo |
| `a0fa671` RESULTADO da prep | — não transplantado | substituído por este `REPREP2` (descrevia a base `e74e13e` e números da árvore antiga) |

**Nenhum dos 9 foi pulado por contenção na base nova**: `d6a2642` não
contém nenhum arquivo Ambitus (diff `e74e13e..d6a2642` sem
`ambitus*`), então a pilha inteira era necessária e transplantou.

## Conflitos e resolução (sempre preservando as duas pontas)

- **casca.html** (`970e29d`, `b80b362`, `58590c3`): `--ours` (lado da
  base nova) + regeneração com
  `cd summa-nativo/tauri && node scripts/gerar-shim-casca.mjs`, duas
  passagens; a segunda sempre disse `shim inalterado`. Hash CSP do
  bloco por passagem: `sha256-vp8N24oxg5GqASQxEKEH2EzYlB9sboOmHLV9q4kLGUk=`
  → `sha256-BumOEU2Ge00y6MbvQg2MHkOUbZqneOqdHyumrIv7jkU=` →
  final `sha256-Zb+dF4SSEvHXTQJVEGPKRLiniOmQu47tXlLWuG1vot8=`
  (conferido de novo ao fim: `shim inalterado`).
- **shim-boot.mjs**: mesclagem automática nos três commits, conferida
  à mão — ponte Ambitus da fatia **e** base nova juntos: sondas
  `sondarProvaFimPar`/`sondarProvaNotaPar`/`sondarProvaHistPar` com o
  dispatch `fimpar/histpar/notaguard/notapar` e a resolução
  preguiçosa `nucleosAgora` do cartão (`gravarNotaCurso`) preservados;
  `ponteAmbitus.linked()`, `ambitusInkStatus`/`ambitusInkSet` reais e
  o payload `ambitusLigado` no lugar.
- **lib.rs** (`8da23bc`): automático — comandos
  `casca_ambitus_responder`/`_identidade`/`_pronto` e `mod ambitus;`
  da fatia unidos às strings `fimpar/histpar/notaguard/notapar` do
  teste da base nova. `janela.rs` (allowlist) intocado pela fatia.
- **PARIDADE.md** (`b20e9d5`, `703a6e1`, `bfd5db7`): automático — as
  notas Ambitus (D27/D28 e GUI) entraram na seção Conferir ao lado da
  nota menus-Conferir e da nota de 12/12/2026 da base nova; **nenhuma
  caixa virada**, `[~]` mantido (a marca é da orquestradora no merge).
  Nenhum commit extra de PARIDADE além dos transplantados.
- **gerador** (`970e29d`): automático — módulos embutidos da mainline
  mantidos, `ambitus-png/shim/rotas` adicionados também à regex que
  tira os imports do `shim-boot.mjs`.
- **Incidente `index.lock`** no fechamento de `58590c3`: um `git add`
  concorrente deixou `index.lock` e o `--continue` saiu 128 (a
  regeneração já estava boa no disco). Resolvido aguardando a trava
  sumir sozinha (nenhum processo git vivo, trava removida pelo dono)
  e repetindo `add` + `--continue` — sem matar processo nem apagar
  trava de terceiros.
- **`casca-real/src/`**: intocado — diff contra `d6a2642` é **zero**.

## Provas reais (saída em arquivo de log, `EXIT:` lido do próprio log)

Logs em `/tmp/reprep2-*.log` nesta worktree (`ambitus-reprep2`).

- `npm ci` — `EXIT:0` (`/tmp/reprep2-npm-ci.log`).
- `npm test` completo — **607/607** (`tests 607, pass 607, fail 0`),
  `EXIT:0` (`/tmp/reprep2-npm-test.log`). Árvore nova: 607 contra
  602 da prep sobre `e74e13e` (a base `d6a2642` trouxe os testes do
  followpar).
- `npm run verify:fidelidade` — **673 arquivos conferem**, `EXIT:0`.
- `npm run check` — sintaxe ok em **260 arquivos**, `EXIT:0`.
- `cargo test` pela trava (`summa-nativo/comum/pesado.sh`,
  `CARGO_TARGET_DIR="$HOME/Library/Caches/summa-nativo/target-tauri"`,
  `CARGO_INCREMENTAL=0`, log em `/tmp/reprep2-cargo.log`):
  **195 rodados, 194 passed, 0 failed, 1 ignored, `EXIT:0`**,
  incluindo os 4 testes do transporte Ambitus
  (`ambitus::testes::*`) verdes. A trava ficou ocupada por um
  `tauri build` de outra fatia no início; o processo desta fatia
  aguardou nela (sem contornar) até obter a trava e compilar.
- Gerador em passada final: `shim inalterado`
  (hash CSP final acima).
- PNGs: `git ls-tree` de `capturas-prova-b11-ambitus-gui/` idêntico
  entre `bfd5db7` (prep) e o tip deste repreparo (mesmos blob ids) —
  prova byte a byte sem relançar app nenhum.

## Limites honestos

- **Nenhum app foi lançado neste repreparo** (1.5.3 nem porte): a
  prova fotográfica é a reutilização byte-idêntica dos PNGs de
  `bfd5db7`/`ac81bf4`, exercitados sob a guarda de isolamento na
  origem (ver `RESULTADO-B11-AMBITUS-GUI.md`). A guarda
  (`scripts/isolamento-captura.mjs`) não foi exercitada aqui; os
  roteiros que a usam são os mesmos da prep, sem edição.
- Nenhum contato com dado real do Lucas: não houve lançamento, logo
  nenhuma `DECISÃO PARA O DUET` por dado real.
- O contrato do rótulo do Conferir segue o da mainline (string via
  `appDoRotuloConferir` + `ambitusConferirLigado()` delegando a
  `ponteAmbitus.linked()`), como no preparo anterior.
- **Disco**: livre na raiz interna acima do piso de 26.214.400 KiB
  durante todo o repreparo (26.750.148 KiB ao fim das provas);
  nenhum `tmutil` foi usado. `node_modules` desta worktree (HD
  externo) removido ao fim, como no preparo anterior.
- Sem push, sem tag, sem PR, sem tocar fora de `summa-nativo/`.
  Commits sem `Co-Authored-By`.
