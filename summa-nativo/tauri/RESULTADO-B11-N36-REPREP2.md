# B.11 fatia 36 (N36) — reprep2: menu nasce escondido no Windows/Linux e alterna com Alt

Repreparo (branch `t3/b11-n36-reprep2`, base `d6a2642`, sem merge,
sem push): a prep antiga `59b0230` sobre `e74e13e` foi transplantada
por cherry-pick para cima da mainline atual (`d6a2642`, que já mesclou
as capturas-followup R1/R11/R8). O resultado da prep antiga segue em
`RESULTADO-B11-N36-ALT.md` (trazido no cherry-pick); este arquivo
registra só o repreparo, as provas na árvore nova e os limites.

## Mapa antigo → novo

| Origem | Transplantado | Papel |
|---|---|---|
| base `e74e13e` (suíte S1) | substituída por `d6a2642` (`summa-nativo/fase-1: mescla capturas-followup`) | base nova |
| `59b0230` prep N36 (9 arquivos) | `85b4258` (cherry-pick, 1 conflito em `casca.html` resolvido por regeneração) | `menu.rs` +158, `menu-alt-shim.mjs` novo, fiação no `shim-boot.mjs` e no gerador, registro em `lib.rs` +1, teste `casca-b11-n36-menu-alt.test.mjs`, `RESULTADO-B11-N36-ALT.md`, nota no `PARIDADE.md` |
| este resultado | tip da branch | registro do repreparo |

Diff total vs `d6a2642` (sem este resultado): 9 arquivos, 573
inserções(+), 2 deleções(-) — os mesmos números da prep antiga vs
`e74e13e`. Nenhum toque em `casca-real/src/` (fidelidade abaixo).

## Conflitos e resolução

- `casca.html` — único conflito de conteúdo, no hash CSP da linha 8
  (artefato gerado). HEAD (capturas-followup) tinha
  `sha256-2icSkmQ9fp3zM1r/oo4WDrA12itwcVYtPzXqWXoftHQ=`; a prep tinha
  `sha256-rByRO/j4aZsWp+Sg3y+J4i8HAPI82rF4jA8upJRdKd4=` (hash do shim
  antigo + menu-alt). Resolução sem editar trecho gerado à mão:
  `git checkout --ours -- casca.html` (base limpa da mainline nova) +
  regeneração com o gerador do projeto
  (`node scripts/gerar-shim-casca.mjs`): CSP
  `sha256-2icSkmQ9fp3zM1r/oo4WDrA12itwcVYtPzXqWXoftHQ=` →
  `sha256-WsR3Jm1mt2S+kNTIwV3SuBSw0ByMoObwE6dOnpPZ5Ow=` (3 ocorrências).
  O bloco embutido carrega as duas mudanças: as do followup de
  capturas (vindas do HEAD) e o `menu-alt-shim.mjs` + a chamada
  `instalarMenuAlt` (vindas da prep). Segunda passagem do gerador:
  idempotente ("shim inalterado (sha256-WsR3Jm1mt2S+kNTIwV3SuBSw0ByMoObwE6dOnpPZ5Ow=)").
- `casca-real/shim-boot.mjs` — mesclou limpo: os dois lados tocaram
  pontos distintos (followup de capturas vs import + chamada do Alt
  nas linhas 64-66 e 3613-3615). Conferido no diff vs `d6a2642`:
  só as 6 linhas da N36 entram; nenhuma linha do followup foi apagada.
- `src-tauri/src/menu.rs` — mesclou limpo (a base nova não tocou o
  arquivo desde `e74e13e`); as linhas citadas pela prep seguem
  válidas: `menu_nasce_escondido` em `menu.rs:106`,
  `proximo_menu_visivel` em `menu.rs:113`, `visivel_guardado` em
  `menu.rs:130`, `aplicar_visibilidade_guardada` em `menu.rs:148`,
  `casca_menu_alternar` em `menu.rs:165`, reaplicação ao remontar em
  `menu.rs:337`, unidades em `menu.rs:442` e `menu.rs:456`.
- `src-tauri/src/lib.rs` — mesclou limpo; o registro
  `menu::casca_menu_alternar` entrou em `lib.rs:1412` (a prep citava
  `:1324` na base antiga; a numeração andou com a mainline nova).
- `scripts/gerar-shim-casca.mjs` — mesclou limpo: `menu-alt-shim.mjs`
  ao fim de `MODULOS_EMBUTIDOS` e na regex de imports, sem remover
  nenhum módulo existente.
- `fase-1/PARIDADE.md` — mesclou limpo. A prep antiga já tinha feito
  a nota datada da N36 (+6 linhas, sem mudar nenhuma caixa); ela foi
  carregada no cherry-pick e declarada aqui, sem edição nova.
  `fase-1/ESTADO.md` não foi tocado (a prep antiga também não o tocou).

## Decisões herdadas (verbatim da prep antiga)

Do `RESULTADO-B11-N36-ALT.md` da prep `59b0230`, sem correção:

> Decisão do Duet (05:21 BRT): no Windows e no Linux, o menu do porte deve
> nascer escondido e alternar com a tecla Alt, como o `autoHideMenuBar` da
> 1.5.3 no Electron. No macOS nada muda (menu sempre visível, como na fiel).

> - **Par de GUI Win/Linux NÃO fotografado aqui.** O comportamento visual
>   (barra ausente ao abrir, Alt mostrando/escondendo na tela) só se prova
>   numa máquina Windows/Linux. Fica `[~]` com dono "verificação final
>   Win/Linux (GUI)" no `fase-1/PARIDADE.md` (nota sem mudar nenhuma caixa).
>   O CI do push prova a compilação nas três plataformas, não o GUI.
> - A prova executada aqui é de lógica e fiação: função pura e comando no
>   Rust (`cargo test`), recorte do `keydown` e bloco embutido no Node.
>   No macOS o código de esconder nem roda (a guarda devolve sempre
>   visível; e as três funções do Tauri são no-op no macOS pela fonte).
> - Escopo é a janela principal. A filha do chat lateral fiel nasce sem
>   barra (`sidechat-window-host.cjs:121`); no porte ela é criada pelo
>   builder em `janela.rs` sem esse tratamento — lacuna pré-existente,
>   não desta fatia. Se o Alt for pressionado com a lateral em foco, o
>   comando alterna a barra da própria janela chamadora (nunca a
>   principal por tabela).
> - Segurar o Alt não pisca: o shim ignora `keydown` com `repeat: true`.
>   Combinações Alt+letra disparam no primeiro `keydown` do Alt (mostra a
>   barra) e o accelerator segue pelo menu montado, como no Electron.
> - Não rodados por instrução da fatia: bundle assinado, `test:janela`,
>   `test:atualizador` (suíte do orquestrador no merge).

Nota herdada no `PARIDADE.md` (verbatim):

> N36 (menu Alt, `tauri/RESULTADO-B11-N36-ALT.md`): no Windows/Linux a
> barra do menu agora nasce escondida e alterna com Alt, como o
> `autoHideMenuBar` da 1.5.3 (decisão pura + `hide_menu`/`show_menu` no
> Rust, `keydown` do shim); o par de GUI Win/Linux **não** foi fotografado
> — o comportamento visual segue `[~]` com dono verificação final
> Win/Linux (GUI), sem mudar a caixa deste item.

## Provas na árvore repreparada (saídas reais)

Em `summa-nativo/tauri` desta worktree:

- `npm ci` — exit 0 (45 pacotes).
- `npm test` — **598 pass / 0 fail** (tests 598, suites 8; inclui os 6
  novos da N36 em `tests/casca-b11-n36-menu-alt.test.mjs`), exit 0.
- `npm run verify:fidelidade` — `ok — 673 arquivos conferem com
  desk/src v1.5.3 (nenhum byte divergiu)`, exit 0.
- `npm run check` — `sintaxe ok em 253 arquivos`, exit 0.
- `cargo test` — **cargo pendente para a suíte do merge**:
  `pesado.sh` em fila desde as 20:52, trava ocupada por processo
  vivo, log `/tmp/n36-reprep2-cargo-test.log` vazio — nenhum número
  de cargo afirmado.

Nenhum app foi lançado nesta fatia (nada de GUI para provar no macOS);
a guarda `isolamento-captura.mjs` não foi necessária nem usada.

## Pendências declaradas e limites

- **Cargo**: **cargo pendente para a suíte do merge** — não rodado
  até o fechamento; `pesado.sh` em fila desde as 20:52, trava
  ocupada por processo vivo de outra fatia/build, log
  `/tmp/n36-reprep2-cargo-test.log` vazio e nenhum número de cargo
  afirmado. As duas unidades novas em `menu.rs:442` e `menu.rs:456`
  ficam para a suíte do merge (conferidas por leitura e pelo teste
  Node que as cita).
- **Par de GUI Win/Linux NÃO fotografado** (herdado verbatim acima):
  segue `[~]` com dono "verificação final Win/Linux (GUI)"; o CI do
  push prova a compilação nas três plataformas, não o GUI.
- Escopo continua sendo a janela principal; a filha do chat lateral
  nasce sem esse tratamento no porte (lacuna pré-existente, herdada).
- Não rodados: bundle assinado, `test:janela`, `test:atualizador`
  (suíte do orquestrador no merge), como na prep antiga.
