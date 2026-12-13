# B.11 fatia 36 (N36) — menu nasce escondido no Windows/Linux e alterna com Alt

Decisão do Duet (05:21 BRT): no Windows e no Linux, o menu do porte deve
nascer escondido e alternar com a tecla Alt, como o `autoHideMenuBar` da
1.5.3 no Electron. No macOS nada muda (menu sempre visível, como na fiel).

## 1. Cotejo com a fiel (Summa 1.5.3, `/tmp/summa-nativo-ref/desk/`)

| Comportamento | Fiel |
|---|---|
| Nasce escondido fora do macOS | `desk-menu.cjs:122-124` — `mainWindowMenuBar(platform)` devolve `{autoHideMenuBar: platform !== 'darwin'}`; título da função em `desk-menu.cjs:113-117` ("fica escondida e volta com Alt") |
| Aplicado na janela principal | `main.cjs:181` — `...mainWindowMenuBar(process.platform)` no `new BrowserWindow({...})` |
| Volta com Alt | Semântica nativa do Electron para `autoHideMenuBar: true`: a barra não pinta ao abrir; o Alt alterna mostrar/esconder; os accelerators do menu seguem valendo com a barra escondida (comentário fiel em `desk-menu.cjs:116-117`) |
| macOS | `autoHideMenuBar: false` — o menu mora no topo da tela e fica sempre visível |
| Teste fiel | `tests/desk-menu.test.mjs:94-106` — win32/linux `true`, darwin `false`, e `main.cjs` cria a janela com as opções |

A filha do chat lateral fiel também nasce sem barra
(`sidechat-window-host.cjs:121`, `autoHideMenuBar: true` sempre) — fora do
escopo desta fatia (ver Limites).

## 2. Antes × depois (porte Tauri)

**Antes:** `instalar_menu` montava o menu e chamava `app.set_menu(menu)`
(`src-tauri/src/menu.rs`, fim de `instalar_menu_interno`) sem nunca esconder
a barra — no Windows/Linux o menu ficava sempre visível, com uma faixa a
mais que a fiel (título, menu, abas, leitor).

**Depois:**

- Decisão pura em `src-tauri/src/menu.rs:106` (`menu_nasce_escondido`:
  escondido fora de `macos`/`darwin`, nos dois vocabulários de plataforma)
  e `src-tauri/src/menu.rs:113` (`proximo_menu_visivel(visivel_atual,
  tecla, plataforma)`: macOS sempre `true`; fora dele só `"Alt"` alterna).
- Estado desejado por janela em `src-tauri/src/menu.rs:130`
  (`visivel_guardado`): sem registro vale o nascimento da plataforma.
- Ao montar/remontar o menu, a principal reaplica a visibilidade guardada
  (`src-tauri/src/menu.rs:337`, `aplicar_visibilidade_guardada` em
  `src-tauri/src/menu.rs:148`) — remontar não repinta a barra escondida.
- Comando `casca_menu_alternar` em `src-tauri/src/menu.rs:165`, registrado
  em `src-tauri/src/lib.rs:1324`: recebe a janela chamadora e a tecla,
  aplica `hide_menu`/`show_menu` só quando o estado muda e devolve a
  visibilidade resultante; tecla vazia recusa com o recebido e o esperado.
- Teclado: o `WindowEvent` do Tauri 2.13 não tem variante de tecla
  (`tauri-2.13.0/src/app.rs:111`, enum conferido na fonte do registry), e
  `hide_menu`/`show_menu`/`is_menu_visible` são da `Window` com macOS
  como não suportado (`window/mod.rs:1473,1505,1537`). Logo o dono do
  evento é o DOM do webview: `casca-real/menu-alt-shim.mjs:49` escuta o
  `keydown`, ignora repetição de Alt segurado e outras teclas, e invoca
  o comando com `{tecla: "Alt"}`; fiação em
  `casca-real/shim-boot.mjs:3215`. O módulo entrou no gerador sem remover
  nenhum existente (`scripts/gerar-shim-casca.mjs`, lista
  `MODULOS_EMBUTIDOS` e regex de imports) e o `casca.html` foi regenerado
  (`node scripts/gerar-shim-casca.mjs`, CSP atualizado no próprio bloco).

## 3. Testes (saídas reais)

- Novo teste Node nomeado pelo comportamento:
  `tests/casca-b11-n36-menu-alt.test.mjs` — recorte do evento no shim
  (Alt solto chama `casca_menu_alternar` uma vez; repetição e outras
  teclas não chamam; alvo sem `addEventListener` vira stub nomeado) e o
  bloco embutido do `casca.html` ligando o mesmo caminho.
- Unidades Rust novas em `src-tauri/src/menu.rs:442` e
  `src-tauri/src/menu.rs:456`: nasce escondido no win32/windows/linux e
  visível no darwin/macos; Alt mostra, Alt de novo esconde; `a`, `F5`,
  `Escape`, `Enter`, `alt`, `AltGraph` não alternam; macOS nunca esconde.
- `npm test`: __465 pass / 0 fail__ (inclui os 6 novos da N36).
- `npm run check`: `sintaxe ok em 212 arquivos`.
- `npm run verify:fidelidade`: `ok — 673 arquivos conferem com desk/src
  v1.5.3 (nenhum byte divergiu)` — `casca-real/src/` intocado.
- `npm run test:parity`: `3 verificadores de paridade ok`.
- `cargo test` pela trava (`CARGO_TARGET_DIR=~/Library/Caches/summa-nativo/target-tauri
  ../../comum/pesado.sh cargo test`, saída completa arquivada em log,
  totais via grep no log): exit 0 — lib: `running 128 tests`, `127 passed;
  0 failed; 1 ignored`; bin/doc: 0 testes. Os dois testes novos da N36
  (`menu_alt_nasce_escondido_...`, `menu_alt_alterna_so_com_alt_...`)
  constam `ok` no log. A trava serializou com o build do orquestrador
  (`tauri build --features atualizador-teste`): o comando entrou na fila
  de `pesado.sh` e rodou quando a trava liberou (load < 7 na aquisição).

## 4. Limites honestos

- **Par de GUI Win/Linux NÃO fotografado aqui.** O comportamento visual
  (barra ausente ao abrir, Alt mostrando/escondendo na tela) só se prova
  numa máquina Windows/Linux. Fica `[~]` com dono "verificação final
  Win/Linux (GUI)" no `fase-1/PARIDADE.md` (nota sem mudar nenhuma caixa).
  O CI do push prova a compilação nas três plataformas, não o GUI.
- A prova executada aqui é de lógica e fiação: função pura e comando no
  Rust (`cargo test`), recorte do `keydown` e bloco embutido no Node.
  No macOS o código de esconder nem roda (a guarda devolve sempre
  visível; e as três funções do Tauri são no-op no macOS pela fonte).
- Escopo é a janela principal. A filha do chat lateral fiel nasce sem
  barra (`sidechat-window-host.cjs:121`); no porte ela é criada pelo
  builder em `janela.rs` sem esse tratamento — lacuna pré-existente,
  não desta fatia. Se o Alt for pressionado com a lateral em foco, o
  comando alterna a barra da própria janela chamadora (nunca a
  principal por tabela).
- Segurar o Alt não pisca: o shim ignora `keydown` com `repeat: true`.
  Combinações Alt+letra disparam no primeiro `keydown` do Alt (mostra a
  barra) e o accelerator segue pelo menu montado, como no Electron.
- Não rodados por instrução da fatia: bundle assinado, `test:janela`,
  `test:atualizador` (suíte do orquestrador no merge).
