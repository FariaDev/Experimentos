# RESULTADO B.11 — Repreparo 2 das capturas do porte (export/mini/quadro, sobre `d6a2642`)

Transplante dos 9 commits da prep `t3/b11-capturas-porte-rebase-prep`
@ `b0994b1` (sobre a base antiga `e74e13e`) para a mainline `d6a2642`,
na branch `t3/b11-capturas-porte-reprep2` (worktree
`capturas-porte-reprep2`). Sem recaptura e sem lançar o app: as fotos
vêm transplantadas dos commits da prep, conferidas por blob abaixo.
Nenhuma caixa do PARIDADE flipada — só notas datadas/adendos.
`ESTADO.md` intocado. Sem push.

**Veredito:** transplante completo com união base+fatia. Arquivos
próprios da fatia (script de prova, fotos, logs) byte-idênticos à
prep; os compartilhados (`shim-boot.mjs`, `janela.rs`, `lib.rs`,
`casca.html`, `PARIDADE.md`, testes de regex) somam a base nova
(d6a2642: capturas-followup + bookkeeping S1) e a fatia sem perder
nada de nenhum lado. Suíte npm do repreparo: 592/592, fidelidade
673, check 252. Cargo: ver seção Provas.

## Mapa antigo → novo (cherry-pick, mesma ordem e mesmas mensagens)

| # | Prep (sobre `e74e13e`) | Repreparo 2 (sobre `d6a2642`) | Conteúdo |
|---|---|---|---|
| 1 | `604d7e3` | `17e862c` | sondas `exportpend`/`minipend` com guarda sintética, allowlist Rust (`minipend`), script de prova |
| 2 | `6aeb870` | `6513700` | sonda `quadropend`: painel visível com slot + allowlist `quadropend` |
| 3 | `491a177` | `c6cab6e` | retry Estudo→Livre na sonda quadro |
| 4 | `5737000` | `da8271e` | sonda quadro alinha escopo do host antes da pintura (+ nudge final) |
| 5 | `164042a` | `c13a1dd` | dispensa aviso de crash antes da foto do diálogo (script) |
| 6 | `40fc95e` | `034e4f8` | ponto inerte para dispensar aviso de crash (script) |
| 7 | `2a6222d` | `8d48179` | frente `quadro` do script de prova |
| 8 | `86623e7` | `72ca8e8` | fotos/logs export/mini/quadro nos dois temas + RESULTADO original + notas no PARIDADE |
| 9 | `64d6109` | `3733b9a` | regexes da allowlist aceitam `minipend`/`quadropend` ao fim |
| — | `b0994b1` (adendo da prep no RESULTADO, sobre `e74e13e`) | — não transplantado | substituído por este RESULTADO (descrevia a base `e74e13e` e os números da árvore da prep) |

Commits extras do repreparo (não existiam na prep):

- `ac544c6` — alinhamento de teste (só testes): a regex do teste
  `casca-b11-followpar` da base nova ancorava o fim da allowlist em
  `attachparimg`; estendida com `( \| "minipend")?( \| "quadropend")?`
  opcionais ao fim, no mesmo padrão do `64d6109`. Antes do fix:
  followpar 4/5 (1 falha nomeada); depois: 5/5.
- O commit deste RESULTADO — adendo de repreparo 2 no topo do
  `RESULTADO-B11-CAPTURAS-PORTE.md`, nota datada de repreparo 2 no
  item do exportar no PARIDADE e este arquivo. Os números de suíte
  dentro do RESULTADO original seguem os da base da fatia (registro
  histórico, sem reescrita); os do repreparo são os da seção Provas.

## Conflitos e resolução (sempre conservando fatia E base nova)

1. **Pick 1 (`604d7e3` → `17e862c`)** — conflitos em `janela.rs`,
   `tests/casca-b11-fatia15.test.mjs` e `casca.html`. Resolução por
   união com deduplicação de `exportpend`: a mainline já o tinha na
   allowlist (fatia export-where) e com `sondarProvaExportPend()`
   própria despachada antes da lateral; a fatia soma `minipend` ao
   fim da lista fechada (`lado_prova_de`), ao lado dos modos da base
   nova `fimpar`/`histpar`/`notaguard`/`notapar`, sem duplicar
   literal e sem tirar nada da base. `lib.rs` mesclou sozinho
   (`"minipend"` no teste cargo nomeado, após `"attachparimg"`).
   `shim-boot.mjs` mesclou sozinho: ramos inline `exportpend`/
   `minipend` de `sondarProvaLateral` ao lado das sondas
   `sondarProvaFimPar`/`HistPar`/`NotaPar` da base; o despacho segue
   respondendo `exportpend` pela sonda da mainline (antes da
   lateral) — ver Limites.
2. **Pick 2 (`6aeb870` → `6513700`)** — mesmos três arquivos.
   União: `quadropend` ao fim da allowlist e da documentação, regex
   da fatia15 com o grupo `fimpar|histpar|notaguard|notapar` da
   base + `( \| "minipend")?( \| "quadropend")?` opcionais ao fim;
   bloco `quadropend` inteiro transplantado no `shim-boot`
   (auto-merge) e `"quadropend"` no teste cargo (`lib.rs`
   automático).
3. **Picks 3 e 4 (`491a177` → `c6cab6e`, `5737000` → `da8271e`)** —
   só o `casca.html` conflitou; `shim-boot.mjs` mesclou sozinho
   (retry Estudo→Livre; escopo do host alinhado antes da pintura +
   nudge por gesto real), conferido no diff de cada pick.
4. **Picks 5, 6 e 7 (`164042a`, `40fc95e`, `2a6222d`)** — limpos
   (só o script `provar-tauri-b11porte.mjs`).
5. **Pick 8 (`86623e7` → `72ca8e8`)** — limpo, inclusive o
   `PARIDADE.md` por auto-merge. Conferido no diff contra
   `d6a2642`: as notas da fatia entraram nos itens da geometria/
   mini, do exportar e do quadro; a nota par GUI ficou antes da
   nota export-where (que corrige a divergência nº 1) e do
   desligado R12; as notas da base nova (followup R1/R11/R8 e a
   correção R12/D1) ficaram intactas. Nenhuma linha de caixa
   (`[ ]`/`[x]`/`[~]` em item) tocada — os colchetes do diff são
   prosa das notas.
6. **Pick 9 (`64d6109` → `3733b9a`)** — conflito em
   `tests/casca-b11-exportwhere.test.mjs`: união da regex da base
   (grupo `fimpar|histpar|notaguard|notapar` após `exportpend`) com
   `( \| "minipend")?( \| "quadropend")?` opcionais ao fim, padrão
   do pick. `attachpar`/`openimage` mesclaram sozinhos.
7. **`casca.html` (picks 1–4)** — arquivo gerado, nunca editado à
   mão: em cada pick conflitante, restaurei o da base
   (`git checkout --ours`) e regenerei com
   `node scripts/gerar-shim-casca.mjs` de `summa-nativo/tauri`, 2
   passagens (a 2ª sempre `shim inalterado`). Cadeia de hash CSP:
   `2icS…` (base `d6a2642`) → `S2I6…` (pick 1) → `BtbJ…` (pick 2)
   → `wgN/…` (pick 3) → `M0b8…` (pick 4), 3 ocorrências cada;
   conferência final pós-picks: `shim inalterado`. União conferida
   por grep no artefato: sondas da fatia (`sondaExportPend`,
   `sondaMiniPend`, `sondaQuadroPend`) e da base
   (`sondarProvaFimPar`, `sondarProvaHistPar`, `sondarProvaNotaPar`)
   presentes juntas. `scripts/gerar-shim-casca.mjs` intocado contra
   `d6a2642`.

Verificação de equivalência com a prep: `git diff b0994b1..HEAD`
nos arquivos próprios (script) = vazio; nos compartilhados, o diff
é só o delta `e74e13e..d6a2642` da base nova (shim-boot: sondas
followpar + resolução preguiçosa `nucleosAgora` do cartão — só 2
linhas removidas contra a prep, as do fallback vazio substituído;
janela/lib: os 4 modos novos; PARIDADE: followup/R12) menos o
adendo `b0994b1` não transplantado do RESULTADO original. Zero
bytes em `casca-real/src/` contra `d6a2642`. Totais antes deste
commit documental: 28 arquivos, 1089 inserções, 16 deleções contra
`d6a2642`.

## Conferência de blob dos PNGs (sem recaptura)

`git ls-tree -r` de `capturas-prova-b11porte/` em HEAD é
**idêntico** ao da prep `b0994b1` e ao da fatia de origem `c9eba61`
(`diff` vazio nos três pares): 10 PNGs + 6 logs, mesmos blob ids —
ex.: `tauri-claro-export-dialogo.png` `0d9cedde…`,
`tauri-escuro-quadro.png` `c72119dd…`. O script de prova também:
blob `a9f4037f…` em HEAD, na prep e na origem. Nenhum app lançado
neste repreparo (guarda de isolamento não exercitada porque nada
foi aberto; as sondas transplantadas mantêm a guarda sintética
dura `Estudo (B.1)` visível antes de clicar).

## Provas (saídas reais, `summa-nativo/tauri/`)

- `npm ci` → exit 0 (log `/tmp/capturas-porte-reprep2-npm-ci.log`).
- `npm test` → **592 pass / 0 fail**, exit 0, 23,2 s (a prep fechou
  587/587 sobre `e74e13e`; a base nova soma os 5 do followpar,
  cujo 1º teste foi alinhado no commit extra `ac544c6`).
- `npm run verify:fidelidade` → ok, **673 arquivos** conferem com
  `desk/src` v1.5.3, exit 0.
- `npm run check` → sintaxe ok em **252 arquivos**, exit 0.
- **Cargo — pendência declarada.** Tentativa única pela trava, comando
  da tarefa (`CARGO_TARGET_DIR=~/Library/Caches/summa-nativo/target-tauri`,
  `CARGO_INCREMENTAL=0`, `../comum/pesado.sh cargo test
  --manifest-path src-tauri/Cargo.toml`, saída em
  `/tmp/capturas-porte-cargo-test.log`): enfileirou sem nunca rodar —
  log vazio (0 bytes), trava ocupada pela fatia biblioteca desde
  20:42 e depois por outra fatia (pid 35941, 20:47, não tocada);
  passados mais de 5 min sem adquirir a trava, o wrapper não estava
  mais vivo e o cargo nunca começou. Não repetida, nenhum processo
  alheio tocado. A prova do cargo é a suíte do merge do
  orquestrador; o Rust transplantado é a união da allowlist da prep
  sobre a base nova (`minipend`/`quadropend` ao fim de
  `lado_prova_de`, teste nomeado estendido em `lib.rs`, demais modos
  intactos), conferida por leitura do diff e pelos testes npm de
  regex da allowlist, verdes acima.

## Limites herdados (inalterados pelo transplante)

- **Despacho do `exportpend`:** quem responde é a
  `sondarProvaExportPend()` da mainline (export-where, despachada
  antes da lateral, com a linha da barra da mesa); o ramo inline
  da fatia em `sondarProvaLateral` fica transplantado verbatim
  mas inalcançável por esse modo. `minipend` e `quadropend`
  seguem pelo ramo inline transplantado. (Idêntico à prep.)
- **Sem recaptura:** valem as fotos do `c9eba61` (DECISÕES nº 1 a
  nº 4 do RESULTADO original). A divergência de pasta do export
  (`exported` porte × `Summa` fiel, DECISÃO nº 1) já foi corrigida
  na mainline pela fatia export-where — nota posterior à par GUI
  no PARIDADE; as duas sobras de semente na barra da mesa das
  fotos de export têm a mesma correção registrada lá.
- **Quadro pelo fallback (DECISÃO nº 3):** o caminho real do
  cartão (botão → `switchCourse(FREE, {load: host})`) não foi
  exercitado na GUI do porte; a foto prova a abertura pela sonda
  (host direto + escopo do host alinhado antes da aba Livre). A
  armadilha escopo/cache segue documentada no RESULTADO original.
- **Relógio de prova:** nome de arquivo/timestamp do export usam
  o relógio real da captura (07.40/07.42 BRT × 05.57 BRT do fiel);
  divergência de prova, não de produto.
- **Caixas do PARIDADE:** nenhuma flipada neste repreparo; quem
  julga cada caixa (exportar `[~]`, geometria/mini `[~]` só pelos
  restos de 2 monitores e Win/Linux, quadro sem caixa) é o
  orquestrador no merge.
- **Bundle/janela/atualizador:** não rodados neste repreparo por
  regra; a prova completa é a suíte do merge.
