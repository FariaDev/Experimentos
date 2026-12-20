# Tarefa 11 — atalhos no Linux

## Rodada 4 — Parte A, tarefa 6

**Branch:** `devin/fix-atalhos-linux`. **Rebase:** `bb477babf9840b037f56a7297fe3ec84dd073d02` (`origin/summa-nativo/fase-1`). **Commit de código:** `28d732ea244977079e6073d0e4a2c2c4e20f3864`. A seção abaixo é o registro histórico da rodada 3.

- **Alt no chat destacado.** A 1.5.3 cria a filha com `autoHideMenuBar: true` e oculta a barra no arranque (`desk/sidechat-window-host.cjs:121,196–198`). O shim aplicava à janela `mesa-sidechat` a mesma exclusão de Alt usada para evitar dois menus na janela principal em modo overlay. Agora a filha encaminha Alt ao menu nativo sem mudar a rota da principal. O teste Node passou de 11/12 a 12/12. Em X11 com dados sintéticos, a versão anterior não mostrou a barra; a corrigida deslocou o cabeçalho 25 px (16/16 linhas), escondeu com outro Alt, clique no conteúdo ou perda de foco, e não abriu com Alt+X.
- **Ctrl+R com ≡ aberto.** Na 1.5.3, `Recarregar` é o papel `reload` do Electron (`desk/desk-menu.cjs:87–98`); a rodada 3 mediu fechamento do popup e recarga nesse gesto. No porte, o popup GTK recebe a tecla no lugar da janela principal. O handler Linux captura Ctrl+R no popup e nos seus submenus, cancela o popup e chama a ação de recarga uma vez, após sair do loop modal. No binário anterior, o teste X11 abriu o popup e expirou com `Ctrl+R fecha o popup antes de disparar a recarga não saiu em 5000 ms`; no corrigido, o popup fechou, a recarga disparou uma vez e o novo boot foi observado. Ctrl+Shift+R manteve o menu aberto e não recarregou. Não houve alteração na árvore fiel `casca-real/src/`.

**Suítes Linux locais:** `npm test` — 2.260 aprovados, 0 falhas, 5 pulados; `npm run check`, `npm run verify:fidelidade`, `npm run test:parity`, `REQUIRE_BEND=1 npm run test:proof` e `npm run test:tear` terminaram com 0. `cargo test --locked --release --features tauri/custom-protocol` — 582 aprovados, 0 falhas, 2 ignorados, com HOME/XDG isolados e Node 22 no PATH.

**CI:** a [execução do rebase](https://github.com/FariaDev/Experimentos/actions/runs/50653023156) reproduziu a falha de Alt na lateral. Tanto a [execução do commit corrigido](https://github.com/FariaDev/Experimentos/actions/runs/50653532300) (`28d732ea`) quanto a [execução manual](https://github.com/FariaDev/Experimentos/actions/runs/50654202044) (`7b6c5d13`, que só acrescentou o relatório) passaram nas checagens rápidas de Linux e Windows, na checagem de SHA em `t3/*` e nos jobs de notificação Linux (dbus-monitor) e [dois monitores Linux](https://github.com/FariaDev/Experimentos/actions/runs/50653532300/job/156300247322). Este último cobriu os dois atalhos no app real sem mudar tolerâncias.

**Veredito: parcial.** Nas duas execuções, a checagem rápida do macOS aguardava runner há mais de uma hora. Como a matriz completa depende das três checagens rápidas, os jobs `testes (macos)`, `testes (windows)` e `testes (linux)` ainda não haviam sido iniciados. Faltam os resultados completos de Node e Rust no CI dos três sistemas; no Linux, ambas as suítes completas passaram localmente.

## Rodada 3 — registro histórico

**Base:** `origin/summa-nativo/fase-1` em `a695f02ab0aeca994316248433b5597f954b23c0`. **Branch:** `devin/fix-atalhos-linux`.

**Referência:** Summa `v1.5.3` (tag anotada `c9f15cf8ed7a7fa186d1d661d51c2fdfa89800d9`, commit apontado `4ff6c30692485c715875035b96467270b3e2a683`). As seis diferenças da rodada 2 foram tratadas em seis commits, sem editar `casca-real/src/`. As comparações usaram o porte debug, WebKitGTK 2.50.4, Xvfb, Openbox, eventos X11 reais de `xdotool` e apenas dados sintéticos. Os caminhos de código abaixo são relativos a `summa-nativo/tauri/`, exceto `desk/`, que se refere à tag da 1.5.3.

## 1. Esc nos diálogos

**Commit:** `97f37de7a4ea744d111b011ccd0e2c811e6332d3`.

- **Causa:** o WebKitGTK 2.50.4 não emite `cancel` ao receber Esc em um `input[type="search"]`, ainda que vazio. A sonda mínima em X11 emitiu `cancel` com campo de texto, textarea e botão. Os campos afetados ficam em `casca-real/src/settings/settings-chrome.mjs:27`, `casca.html:322` e `casca-real/src/study/study-search.mjs:451–452`. O renderer delega ao diálogo em `casca-real/src/main.mjs:211–226`.
- **Mudança:** `casca-real/atalhos-shim.mjs:152–160,243–247` pede `requestClose()` no Linux somente se o Esc ainda não foi consumido e o foco está na busca vazia de um modal. Preserva o veto do diálogo e não altera o caminho da busca preenchida. Regressão em `tests/casca-atalhos-linux.test.mjs`; `casca.html` regenerado.
- **Antes:** `not ok 1 - Linux: Esc na busca do diálogo cancela o modal em vez de limpar a busca`; `not ok 2 - Linux: Configurações pode vetar o cancelamento com edição pendente`; `# pass 4`, `# fail 2`.
- **Depois:** `ok 1 - Linux: Esc na busca do diálogo cancela o modal em vez de limpar a busca`; `ok 2 - Linux: Configurações pode vetar o cancelamento com edição pendente`; bateria focada `# tests 52`, `# pass 52`, `# fail 0`.
- **X11:** ambos fecham Configurações, Ajuda e Busca de estudo quando a busca está vazia; com texto, o primeiro Esc limpa e o segundo fecha. Configurações com edição pendente pede confirmação nos dois. Anotações de estudo continuou fechando, sem cair em `desk-stop`.

## 2. Ctrl+Shift+Tab

**Commit:** `1dc63ae6536f2ca94d1af7dfde90910a6df75745`.

- **Causa:** em ambas as formas X11 (`ISO_Left_Tab` e `Tab`), WebKitGTK entregava `key="Unidentified"`, `code="Tab"`. A 1.5.3 recebe `key="Tab"`; `desk/src/main.mjs:247–248` só aceita essa chave e usa Shift para inverter a direção.
- **Mudança:** `casca-real/atalhos-shim.mjs:163,252–255` normaliza somente essa combinação no Linux, no evento original, antes do remapeador e do renderer. Regressão em `tests/casca-atalhos-linux.test.mjs:96`; `casca.html` regenerado.
- **Antes:** `not ok 5 - Linux: Ctrl+Shift+Tab chega ao renderer como Tab no evento original`; `expected: 'Tab'`, `actual: 'Unidentified'`; `# pass 10`, `# fail 1`.
- **Depois:** `ok 5 - Linux: Ctrl+Shift+Tab chega ao renderer como Tab no evento original`; `# tests 11`, `# pass 11`, `# fail 0`.
- **X11:** nos dois apps, Ctrl+Tab foi de Alfa para Beta, e Ctrl+Shift+Tab voltou de Beta para Alfa e de Alfa para Livre, usando as duas formas X11. Os três eventos chegaram com `key="Tab"`, `code="Tab"`.

## 3. F11 — tela cheia

**Commit:** `15040f32589a4dcaceeddfc5c1bd3289283e54b9`.

- **Causa:** a 1.5.3 usa o papel Electron `togglefullscreen` em `desk/desk-menu.cjs:87–98`. No porte, o item predefinido de `src-tauri/src/menu.rs:555–575` (antes do fix) era desabilitado no GTK. Um item customizado sozinho fez F11 funcionar com a barra visível, mas não com a barra oculta, confirmado em X11.
- **Mudança:** item customizado de tela cheia exclusivo do Linux em `src-tauri/src/menu.rs:578–585` e roteamento de F11 sem modificadores pela janela GTK em `src-tauri/src/menu.rs:657–677` (linhas desse commit). Registro único no boot em `src-tauri/src/lib.rs:2414–2415`.
- **Antes:** `test menu::testes_menu::visualizar_tem_tela_cheia_custom_com_f11_no_linux ... FAILED`; `item Tela cheia específico do Linux`.
- **Depois:** `test menu::testes_menu::visualizar_tem_tela_cheia_custom_com_f11_no_linux ... ok`; `578 passed; 0 failed; 2 ignored`.
- **X11:** em ambos, com a barra de menus regular oculta e visível, `_NET_WM_STATE_FULLSCREEN` alternou `false → true → false`, com geometria `1400×920 → 1440×960 → 1400×920`. Ctrl+F11 não alternou. Com o popup da barra própria em foco, ambos ignoraram F11 até Esc fechar o popup.

## 4. Ctrl+R — recarregar

**Commit:** `b2fdf853d9797d53f7361a424e387ae9225ee02f`.

- **Causa:** o acelerador e a ação de recarga já existiam em `src-tauri/src/menu.rs:394–397,558,706–710`. Antes da correção, com a barra GTK regular oculta, a tecla X11 chegava à webview sem disparar `menu:reload`; com a barra regular visível e sem popup, a tecla já recarregava. Na 1.5.3, a recarga vem do papel `reload` (`desk/desk-menu.cjs:87–98`).
- **Mudança:** o ouvinte GTK Linux em `src-tauri/src/menu.rs:657–688` passou a encaminhar exatamente Ctrl+R à ação existente, consumindo o atalho para evitar despacho duplo.
- **Antes:** `test menu::testes_menu::atalhos_gtk_recarrega_so_com_ctrl_r ... FAILED`; `left: None`, `right: Some("menu:reload")`.
- **Depois:** `test menu::testes_menu::atalhos_gtk_recarrega_so_com_ctrl_r ... ok`; `579 passed; 0 failed; 2 ignored`.
- **X11:** com a barra regular oculta e visível, ambos perderam a sentinela JS e trocaram `performance.timeOrigin`. Ctrl+Shift+R, Ctrl+Alt+R e R não recarregaram; o porte registrou dois despachos nas duas recargas esperadas. Com o popup da barra própria aberto, a 1.5.3 o fecha e recarrega; o porte não recarregou até Esc dispensar o popup. Esse cenário não foi alterado; não é a barra GTK regular.

## 5. Ctrl+Q — sair

**Commit:** `480d752590cea11cecc7491b8871d5c7e852ab1e`.

- **Causa:** o menu já declarava `CmdOrCtrl+Q` em `src-tauri/src/menu.rs:534–539`, mas o ouvinte Linux em `menu.rs:657–688` não tratava Q. O X11 confirmou que, antes da correção, a janela ficava aberta com a barra oculta e já fechava com a barra visível.
- **Mudança:** Ctrl+Q exato é encaminhado para `tratar_clique("menu:quit")`. A ação chama `app.exit(0)` pelo caminho existente, que dá ao renderer tempo de gravar o estado em `ExitRequested`.
- **Antes:** `test menu::testes_menu::atalhos_gtk_sai_so_com_ctrl_q ... FAILED`; `left: None`, `right: Some("menu:quit")`.
- **Depois:** `test menu::testes_menu::atalhos_gtk_sai_so_com_ctrl_q ... ok`; `580 passed; 0 failed; 2 ignored`.
- **X11:** em ambos os apps, com a barra regular oculta e visível, Ctrl+Q fechou a janela e devolveu `window=false exit={"code":0,"signal":null}`. Ctrl+Shift+Q, Ctrl+Alt+Q e Q não fecharam. Nas duas execuções do porte, a alteração sintética `chatWidth=473` foi persistida com `flush concluído; saindo pelo menu`, sem atingir o timeout.

## 6. Alt isolado na janela principal

**Commit:** `c632d5be15386c75827444ece58a398fba18e74e`.

- **Causa:** o renderer fiel abre `≡` em `desk/src/title-bar.mjs:74–79,131–144`. No porte, o mesmo evento também chegava ao comando nativo por `casca-real/shim-boot.mjs:7083` e `casca-real/menu-alt-shim.mjs:73–76`, revelando a barra GTK por `src-tauri/src/menu.rs:305–330`. A prova pré-fix observou os dois menus com uma única pressão.
- **Mudança:** o shim deixa de chamar o comando nativo no Linux **na barra própria**; a barra do sistema continua recebendo Alt. Regressão em `tests/casca-b11-n36-menu-alt.test.mjs`; `casca.html` regenerado.
- **Antes:** `not ok 1 - Linux: Alt na barra própria não disputa o menu ≡; a barra do sistema continua recebendo Alt`; três chamadas IPC inesperadas; `# fail 1`.
- **Depois:** `ok 10 - Linux: Alt na barra própria não disputa o menu ≡; a barra do sistema continua recebendo Alt`; `# tests 37`, `# pass 37`, `# fail 0`.

| Modo | v1.5.3 | Porte antes | Porte depois |
|---|---|---|---|
| Barra própria (padrão) | `920 → 920 → 920 → 920 px`. Primeiro Alt abre `≡`, segundo deixa aberto, clique fecha. Barra nativa oculta. | `920 → 895 → 895 → 920 px`. Primeiro Alt abre tanto `≡` quanto a barra GTK. | Mesmo comportamento e altura da 1.5.3. |
| `SUMMA_SYSTEM_TITLEBAR=1` | `920 → 893 → 920 → 920 px`. Alt mostra e esconde a barra nativa, sem `≡`. | `920 → 895 → 920 → 920 px`. Mesmo comportamento, barra GTK 2 px menor. | Igual ao porte antes. |

As alturas são as de início, após primeiro Alt, após segundo Alt e após clique. Alt+A e Alt+Shift não abriram menu partindo dos menus fechados. O clique também foi verificado em um cenário separado com o menu aberto. O par X11 retornou `8/8 snapshots match per mode`, considerando a diferença de altura da barra nativa. A prova automatizada de dois monitores não concluiu nesta configuração Xvfb; a verificação direta acima foi independente dela.

## Atalhos contextuais em X11

Com o debug no commit da sexta correção, foram **55 medições em cada app** (110 registros com evento confiável): 6 no seletor/densidade, 10 no lateral, 24 na imagem, 12 em Livros, 1 repetição isolada de Shift+↓ em Livros e 2 na calculadora. O motor, as mensagens, a imagem e o livro foram sintéticos.

### Seletor de modelos e calculadora

| Contexto | Atalho | v1.5.3 | Porte | Diferença |
|---|---|---|---|---|
| Seletor, Big Pickle ativo | Ctrl+D | Favorita; repetir desfavorita. | Igual. | — |
| Seletor, Big Pickle ativo | Ctrl+Shift+D | Marca como padrão das novas sessões; repetir remove a marca. Não altera densidade. | Igual. | — |
| Fora do seletor | Ctrl+Shift+D | Ativa o modo denso. | Igual. | — |
| Calculadora, `#calc-divider` focado | ↑ | `220 → 240 px`; `aria-valuenow` acompanha. | Igual. | — |
| Calculadora, `#calc-divider` focado | ↓ | `240 → 220 px`; `aria-valuenow` acompanha. | Igual. | — |

### Chat lateral

| Contexto | Atalho | v1.5.3 | Porte | Diferença |
|---|---|---|---|---|
| Embutido | Enter | Envia, limpa o campo e recebe a resposta fake. | Igual. | — |
| Embutido | Shift+Enter | Insere quebra de linha sem enviar. | Igual. | — |
| Embutido | Ctrl+Shift+C | Aciona Conferir; aviso de Xournal++ indisponível. | Igual. | — |
| Embutido | Alt | Abre `≡`; mantém 920 px. | Igual. | — |
| Destacado | Enter | Envia, limpa o campo e recebe a resposta fake. | Igual. | — |
| Destacado | Shift+Enter | Insere quebra de linha sem enviar. | Igual. | — |
| Destacado | Ctrl+Shift+C | Aciona Conferir; aviso na janela principal. | Aciona Conferir; aviso na janela destacada. | Local do aviso. |
| Destacado | Alt | Mostra a barra nativa; `innerHeight: 935 → 908 px`. | Nenhum menu; permanece em 935 px. | A barra nativa não abre no porte. |

### Imagem sintética e Livros

As setas agrupadas na tabela foram enviadas separadamente. No recorte, pp são pontos percentuais da dimensão da imagem. As posições de rolagem são coordenadas do DOM, não medições por imagem.

| Contexto | Atalho | v1.5.3 | Porte | Diferença |
|---|---|---|---|---|
| Zoom da imagem | + | Ajuste → 100%; rolagem `(253,146)`. | Mesmo zoom; `(253,145)`. | 1 px vertical. |
| Zoom da imagem | = | 100% → 200%; `(1037,625)`. | Mesmo zoom; `(1037,624)`. | 1 px vertical. |
| Zoom da imagem | - | 200% → 100%; `(253,146)`. | Mesmo zoom; `(253,145)`. | 1 px vertical. |
| Zoom da imagem | 0 | Volta ao ajuste; `(0,0)`. | Volta ao ajuste; `(0,2)`. | 2 px de rolagem residual. |
| Zoom da imagem | ←, →, ↑, ↓ | Sem mudança no estado medido. | Igual. | — |
| Zoom da imagem | Shift+←, Shift+→, Shift+↑, Shift+↓ | Sem mudança no estado medido. | Igual. | — |
| Recorte | +, =, -, 0 | Não altera zoom nem recorte. | Igual. | — |
| Recorte | ← / → | Move a seleção 2 pp para esquerda / direita. | Igual. | — |
| Recorte | ↑ / ↓ | Move a seleção 2 pp para cima / baixo. | Igual. | — |
| Recorte | Shift+← / Shift+→ | Diminui / aumenta a largura em 2 pp. | Igual. | — |
| Recorte | Shift+↑ / Shift+↓ | Diminui / aumenta a altura em 2 pp. | Igual. | — |
| Livros | + | 100% → 125%; rolagem `(0,90)`. | Igual. | — |
| Livros | = | 125% → 150%; `(3,180)`. | Mesmo zoom; `(0,0)`. | Posição de rolagem. |
| Livros | - | 150% → 125%; `(0,90)`. | Mesmo zoom; `(0,0)`. | Posição de rolagem. |
| Livros | 0 | 125% → 100%; `(0,0)`. | Igual. | — |
| Livros | ←, → | Teclas consumidas, sem mudança de página ou passo. | Igual. | — |
| Livros | ↑ | Sem mudança de página ou passo. | Igual. | — |
| Livros | ↓ | Revela o trecho seguinte: `1/2 → 2/2`. | Igual. | — |
| Livros | Shift+←, Shift+→ | Teclas consumidas, sem mudança de página ou passo. | Igual. | — |
| Livros | Shift+↑ | Sem mudança de página ou passo. | Igual. | — |
| Livros | Shift+↓ | Revela o trecho seguinte: `1/2 → 2/2` em execução isolada. | Igual. | — |

A estante da 1.5.3 listou o livro sintético. No porte, o backend identificou o livro, mas a estante ficou vazia. O leitor do porte foi aberto pela rota existente de referência de livro do Caderno; o PDF foi renderizado, e todos os atalhos da tabela foram então testados na janela do leitor. Não é uma prova de abertura pela estante.

Os registros locais têm prefixo `fix-atalhos-linux-contextuais-` e extensão `.log`. Pares usados: `modelos-{fiel,porte}-r3`, `lateral-{fiel,porte}-r4`, `imagem-fiel` / `imagem-porte-r2`, `livros-fiel-final` / `livros-porte-reader`, `livros-fiel-shift` / `livros-porte-reader-shift` e `calc-fiel-r2` / `calc-porte`.

## Suíte Linux final

Node carregado com `source ~/.nvm/nvm.sh`; Bend e Bun instalados foram adicionados ao PATH. Comandos executados em `summa-nativo/tauri/`, exceto Cargo em `summa-nativo/tauri/src-tauri/`. Abaixo estão as linhas de resultado de cada comando. As saídas integrais foram guardadas localmente em `fix-atalhos-linux-final-{npm,check,fidelity,parity,proof,tear,cargo}.log`; os logs brutos não fazem parte do commit.

```text
$ npm test
1..2207
# tests 2263
# suites 9
# pass 2258
# fail 0
# cancelled 0
# skipped 5
# todo 0
# duration_ms 234965.736334

$ npm run check
check: sintaxe ok em 732 arquivos.
guarda-sementes: ok — nenhuma semente fora de scripts/semente-estado-travado.mjs nem de scripts/estado-travado/MODULO.txt; 57 entrada(s) na allowlist conferem; 205 declarações no módulo travado.

$ npm run verify:fidelidade
verify:fidelidade: ok — 673 arquivos conferem com desk/src v1.5.3 (nenhum byte divergiu).

$ npm run test:parity
parity ok cores-parity.mjs (0.4s)
parity ok find-parity.mjs (0.2s)
parity ok worklog-parity.mjs (0.1s)
test:parity: 3 verificadores de paridade ok.

$ REQUIRE_BEND=1 npm run test:proof
ALL PROOFS CHECK
Use --verdict for mathematical validity.
test:proof: ok — provas verdes (77 módulos vendored, 75 artefatos conferidos).

$ npm run test:tear
PASS test lateral-entrega (tests/tear-lateral.tear.ts) — 200/200 passed, 0 failed (2400 steps)

$ cargo test --locked --release --features tauri/custom-protocol
    Finished `release` profile [optimized] target(s) in 4m 39s
test result: ok. 1 passed; 0 failed; 0 ignored; 0 measured; 583 filtered out; finished in 0.00s
test result: ok. 1 passed; 0 failed; 0 ignored; 0 measured; 583 filtered out; finished in 0.00s
test result: ok. 1 passed; 0 failed; 0 ignored; 0 measured; 583 filtered out; finished in 0.00s
test result: ok. 582 passed; 0 failed; 2 ignored; 0 measured; 0 filtered out; finished in 3.22s
test result: ok. 0 passed; 0 failed; 0 ignored; 0 measured; 0 filtered out; finished in 0.00s
test result: ok. 0 passed; 0 failed; 0 ignored; 0 measured; 0 filtered out; finished in 0.00s
```

Os sete comandos encerraram com código 0.

## O que ficou sem verificar

- Suítes nativas no macOS e no Windows. Os resultados deste relatório são do Linux.
- Pares de capturas de tela. O teclado foi exercitado via X11; os resultados vieram de estado da interface, eventos, geometria ou logs, não de comparação visual.
- Abertura de Livros pela estante do porte. A medição começou com o leitor aberto pela rota do Caderno.
- Captura bem-sucedida com Conferir e Xournal++: verificou-se o acionamento e o aviso de indisponibilidade.
- Conclusão da prova de dois monitores: a configuração de monitores/posição e a comparação de pixels do roteiro não fecharam no Xvfb usado; a janela principal foi medida separadamente.
- Uma correção para Alt no chat lateral destacado ficou fora do escopo das seis diferenças da rodada 2. A diferença foi confirmada, mas não houve implementação nem verificação de uma correção. Também não foram corrigidos o local do aviso de Conferir, os deslocamentos de rolagem ou a recarga com o popup da barra própria aberto.
