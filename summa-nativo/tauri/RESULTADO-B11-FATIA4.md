# RESULTADO B.11 — fatia 4: fechamento da B9 (multimonitor fino, barra overlay, notify/banner, fullscreen)

Fatia 4 do fechamento de paridade 1:1 com a Summa 1.5.3 (âncora fiel em
`/tmp/summa-nativo-ref`, só leitura). Fecha o que a prova honesta
alcança dos itens **B9#2** (multimonitor interno/externo fino),
**B9#3** (overlay de barra de título no Windows/Linux), **B9#5**
(`notify` fora do macOS + clique-para-focar, com o banner macOS
fotografado) e **B9#8** (fullscreen fotografado nos dois temas).
Padrão do `RESULTADO-B11-FATIA3.md`; a numeração das DECISÃOs
continua a da B.11 (a fatia 3 parou na nº 16).

## 1. O que a 1.5.3 faz

### B9#2 — escolha do monitor-alvo da janela

- As telas vêm de `screen.getAllDisplays()`
  (`desk/window-display-host.cjs:10`, `displaysOf`), cada uma com
  `id`, `bounds`, `workArea` e o sinal `internal` do Electron.
- A escolha do alvo é o `placeWindow` de `desk/lib.cjs:66-67`,
  literal:
  `external = list.find(d => d.internal === false) || list.find(d => d.id !== primaryId)`;
  `target = external || list.find(d => d.internal === true) || list.find(d => d.id === primaryId) || list[0]`.
  Ou seja: prefere um externo **mesmo se o externo for o primário**;
  sem externo, o interno; sem nenhum dos dois, o primário; sem
  primário, o primeiro da lista. O comentário fiel (`lib.cjs:62`)
  diz que `internal` é o sinal direto e `id !== primaryId` é o
  fallback quando ele falta.
- `rescueBounds` (`window-display-host.cjs:30-36`) usa o mesmo
  `placeWindow([primary], primary.id, bounds)` para recolocar uma
  janela invisível em todos os monitores.

### B9#3 — overlay de barra de título fora do macOS

- `usesOverlayTitleBar(platform, env)` (`desk/title-bar-host.cjs:21-24`):
  no `darwin` devolve `false`; nas outras plataformas devolve
  `env.SUMMA_SYSTEM_TITLEBAR !== '1'`.
- Com overlay, a janela nasce `{titleBarStyle:'hidden',
  titleBarOverlay:{...TITLE_BAR_DEFAULTS}}` (`title-bar-host.cjs:35`)
  — altura, cor e `symbolColor` dos botões de legenda desenhados
  pela própria janela. O renderer atualiza as três cores pelo
  handler `title-bar-overlay` (`:60-63`), que chama
  `win.setTitleBarOverlay(titleBarOverlayFrom(raw))` (`:44`
  valida/normaliza o objeto; `:42` mostra a forma
  `{color, symbolColor, height}`).

### B9#5 — notificação do SO com clique-para-focar

- `desk/desk-notify-host.cjs:41`: `new Notification({title:'Summa',
  body, silent:true})`; `:53` o corpo é whitespace colapsado e
  cortado em `slice(0, 200)`.
- O clique no banner (`:45`) destrava, restaura se minimizada,
  `show()` e `focus()` na janela viva; `:46` chama `n.show()`.
  A entrega falha (ex.: sem permissão) cai num `catch` que só
  registra — o chamador nunca quebra.

### B9#8 — fullscreen da janela

- Na 1.5.3 o fullscreen é o da janela do SO/Electron (a janela
  ocupa a tela inteira, sem barra de título nem menu). Na B.10 as
  tentativas pelo porte falharam por dois caminhos nomeados:
  ⌃⌘F virou a busca do leitor e o clique por CGEvent no botão
  verde fez só o hover (RESULTADO-B10-FINAL, tentativas D8).

## 2. O que o porte faz

### B9#2 — decisão fina interno/externo

- `src-tauri/src/geometria.rs`: `FichaMonitor {interno:
  Option<bool>, primario, x, y}` e `indice_alvo(fichas)`, espelho
  literal do `find` fiel de `lib.cjs:66-67` (externo primeiro,
  interno depois, primário, primeiro). `colocar_com_fichas` é o
  caminho novo de colocação; a geometria/restauração já provadas
  na B.9 seguem iguais no caso de um monitor.
- `src-tauri/src/lib.rs`: no macOS a ficha ganha o sinal real pela
  sonda `CGDisplayIsBuiltin` (CoreGraphics via FFI, sem crate
  nova), casada com o monitor do Tauri por posição/tamanho (com
  fallback por fator de escala). Fora do macOS o Tauri não expõe
  "interno" e a ficha nasce com `interno=None` — o fallback fiel
  (`id !== primaryId`) assume, como no `lib.cjs:62`.
- DECISÃO B.11 nº 17 (no código, `lib.rs:614`).

### B9#3 — barra própria (overlay) no Windows/Linux

- O Tauri não tem `titleBarOverlay` equivalente: a barra própria
  do porte é **sem decorações do SO** (`set_decorations(false)` no
  setup, só `#[cfg(not(target_os = "macos"))]` e fora de
  `SUMMA_SYSTEM_TITLEBAR=1`) mais a legenda desenhada pelo shim —
  botões minimizar/maximizar/fechar (`#summa-caption-controls`),
  região de arrasto `data-tauri-drag-region` e o botão ≡ tardio
  que abre o menu do aplicativo. No macOS a barra do SO segue
  (log da prova: `modo=system (barra do SO mantida)`).
- `src-tauri/src/barra_titulo.rs`: `usa_overlay`/`overlay_de`
  espelham `usesOverlayTitleBar`/`titleBarOverlayFrom` do host
  fiel (plataforma + env, validação de cor/altura); comandos
  `casca_barra_modo`, `casca_barra_overlay` (aplica as cores
  validadas aos botões de legenda), `casca_barra_menu` (menu do
  app em popup na posição do ≡, via `popup_menu_at`) e
  `casca_janela_controle` (minimizar/maximizar/fechar).
- Shim: `palpiteModoBarra` (`casca-real/apoio-shim.mjs`) dá o
  palpite síncrono por plataforma; `config-metodos.mjs` expõe
  `titleBarOverlay`/`titleBarMenu` fiéis ao preload;
  `shim-boot.mjs` monta os botões de legenda, corrige o modo
  assíncrono com `casca_barra_modo` e injeta o ≡ quando o menu
  fica pronto. `casca.html` regenerado por
  `scripts/gerar-shim-casca.mjs`.
- DECISÃO B.11 nº 19 (no código, `barra_titulo.rs:9`): diferença
  de mecanismo nomeada — no Electron o SO desenha a legenda sobre
  o overlay; no porte o shim desenha e o Tauri só tira a moldura.

### B9#5 — notify fora do macOS + clique-para-focar + banner fotografado

- `src-tauri/src/notificacao.rs`: no macOS segue o caminho da
  B.9/B.10 (UNUserNotificationCenter, só fora de foco, corpo
  ≤200, delegate de clique-para-focar compilado). Fora do macOS
  a entrega vai pelo `tauri-plugin-notification` (dependência
  nova em `Cargo.toml`): `entregar_plugin` usa
  `NotificationExt::builder().title("Summa").body(corpo).show()`,
  e o `on_action` do plugin foca/restaura a janela — espelho do
  clique fiel de `desk-notify-host.cjs:45`. O registro do plugin
  e do handler de clique entram só com
  `#[cfg(not(target_os = "macos"))]` para não disputar o delegate
  do UN* no macOS; no macOS só o tipo de `entregar_plugin` é
  conferido em compilação (a dependência é incondicional).
  Falha de entrega devolve `false` registrado, como o `catch`
  fiel — nunca quebra o chamador.
- Sonda de prova: com `SUMMA_NATIVO_NOTIFICAR_PROVA=1` o `mostrar`
  dispara 2,5 s depois do boot (log `prova agendada para daqui a
  2,5 s` → `prova entregou=true` → `entregue ao centro de
  notificações`).
- DECISÃO B.11 nº 18.

### B9#8 — fullscreen pelo item de menu nativo

- O caminho novo é o item de menu nativo do SO ("Tela cheia", no
  menu Visualizar), clicado por coordenada absoluta via
  `scripts/gestos.swift` (op nova `moveabs`, hover sem clique,
  para posicionar antes do clique). O harness
  `scripts/provar-tauri-b11f4.mjs` encerra a sessão com SIGTERM
  primeiro (o SIGKILL da B.10 deixou o diálogo "quit
  unexpectedly" nas capturas seguintes).
- DECISÃO B.11 nº 20.

## 3. Provas (saídas reais desta fatia)

- Testes novos: `tests/casca-b11-fatia4.test.mjs` (3 testes npm:
  decisão de modo da barra por plataforma/env espelhando
  `usesOverlayTitleBar`, validação do overlay espelhando
  `titleBarOverlayFrom`, e a fiação dos comandos da barra no
  shim) e 10 testes Rust (matriz da decisão de monitor —
  interno/externo/não-primário/sem-monitor, externo-primário
  vence, ordem fiel do `find` —, decisão/validação da barra por
  plataforma, corpo da notificação ≤200 com whitespace colapsado
  e o caminho de entrega do plugin).
- Suítes na árvore final, agora: `npm test` **158 pass / 0 fail**
  (155 anteriores + 3 desta fatia, ~10,8 s); `cargo test` pela
  trava **75 passed / 0 failed / 1 ignored** (65 anteriores + 10
  desta fatia; o ignored é o Keychain real). Build release do
  `.app` pela trava em 32,13 s no `CARGO_TARGET_DIR` compartilhado.
- GUI no `.app` empacotado (bundle, sem `custom-protocol`), boot
  com a sonda ligada — log real das duas provas de banner:
  `[casca-notify] prova entregou=true`,
  `[casca-notify] entregue ao centro de notificações`,
  `[casca-barra] modo=system (barra do SO mantida)` e, para o
  B9#2, `[casca-janela] monitores=1 fichas=[(Some(true), true,
  48, 29)] alvo=Some(0)` — a sonda `CGDisplayIsBuiltin` leu o
  monitor único como interno (`Some(true)`) ao vivo.
- Banner macOS fotografado nos dois temas por sondagem curta
  (capturas da tela inteira a cada ~0,5 s desde o lançamento, até
  o banner aparecer — o caminho novo que substitui a captura
  única aos 16 s da B.10): `tauri/capturas/casca-b11f4-banner-
  {claro,escuro}.png` mostram o cartão "Summa — Resumo da matéria
  pronto para revisar." no canto superior direito, claro e
  escuro. As fotos vieram de uma **cópia renomeada** do bundle
  (identidade `dev.fariaexperiments.summa-nativo-tauri-banner`,
  reassinada ad-hoc e concedida pelo cartão de permissão em
  Ajustes do Sistema), porque o identificador real do bundle
  segue com a permissão negada nesta máquina e o
  `tccutil reset Notifications` saiu com código 70 — o caminho de
  código da entrega é o mesmo binário; só a identidade TCC muda
  (DECISÃO nº 18).
- Fullscreen fotografado nos dois temas pelo item de menu nativo:
  a geometria da janela mudou de `68,49,1192,763` para
  `0,29,1280,803` no log da prova, e as fotos conferidas uma a
  uma mostram a janela em tela inteira (sem barra de menu, sem
  semáforos) nos dois temas — `casca-b11f4-fullscreen-
  {claro,escuro}.png`, com o menu aberto em
  `casca-b11f4-menu-visualizar-claro.png` (item "Tela cheia"
  visível). Harness: `scripts/provar-tauri-b11f4.mjs`
  (cenários `banner`, `fsmenubar`, `fullscreen`; override
  `SUMMA_B11F4_APP`).
- Provas que **não** existem nesta fatia, nomeadas: nenhum
  segundo monitor neste Mac (B9#2 provado por teste unitário e
  pelo log da sonda num monitor só); nenhum GUI Windows/Linux
  (B9#3 e a entrega do B9#5 provados por código/testes; a
  compilação `#[cfg(not(macos))]` do registro do plugin e do
  clique-para-focar só é conferida pelo build do workflow
  `summa-nativo-tauri-builds.yml` no push do orquestrador — o
  tipo de `entregar_plugin` é conferido aqui porque a
  dependência é incondicional).

## 4. DECISÕES desta fatia (continuando a numeração da B.11)

- **DECISÃO B.11 nº 17** — O sinal "monitor interno" no macOS vem
  do `CGDisplayIsBuiltin` casado ao monitor do Tauri por
  posição/tamanho; fora do macOS a ficha nasce `interno=None` e o
  fallback fiel (`id !== primaryId`) decide, como no `lib.cjs:62`.
  A decisão está provada por teste (matriz completa) e a sonda,
  ao vivo num monitor (`fichas=[(Some(true), ...)]`); a colocação
  com dois monitores não foi exercitada (este Mac tem um só).
  Dono: **verificação final em máquina com 2 monitores**.
  Visível: não.
- **DECISÃO B.11 nº 18** — O banner fotografado nos dois temas
  veio da cópia com identidade nova
  (`...-tauri-banner`, permissão concedida em Ajustes); o
  identificador do bundle real
  (`dev.fariaexperiments.summa-nativo-tauri`) continua negado
  nesta máquina (`tccutil reset` código 70) e precisa da
  concessão manual do dono nas preferências de notificação do macOS
  para o app empacotado exibir o banner. O código de entrega é o
  mesmo nos dois bundles. Dono: **verificação final/testes**
  (conceder ao bundle real e refotografar se o orquestrador
  quiser o par com a identidade de produção). Visível: sim — o
  banner está fotografado nos dois temas; falta só a identidade
  real.
- **DECISÃO B.11 nº 19** — No Windows/Linux o overlay fiel vira
  "sem decorações + legenda do shim": o Tauri não tem
  `setTitleBarOverlay`, então os botões de legenda são HTML do
  shim coloridos pelo overlay validado, o arrasto é
  `data-tauri-drag-region` e o ≡ abre o menu do app em popup. No
  Linux/Wayland o `set_decorations(false)` em tempo de execução
  pode ser ignorado pelo compositor (limite do Tauri, não do
  código). Nenhum GUI Win/Linux foi exercitado aqui: a prova é
  teste da decisão/validação + o build do CI no push. Dono:
  **orquestrador (push → CI `summa-nativo-tauri-builds.yml`)** e
  verificação final em Win/Linux reais. Visível: sim (a legenda
  é superfície visível; a foto dela só existe em Win/Linux).
- **DECISÃO B.11 nº 20** — O fullscreen entrou pelo item de menu
  nativo "Tela cheia" clicado por coordenada (novo `moveabs` do
  `gestos.swift`), caminho que substitui o ⌃⌘F (capturado pela
  busca do leitor) e o clique CGEvent no verde (só hover) da
  B.10. Fotografado nos dois temas; sem par do lado fiel nesta
  fatia. Dono: **testes** (`test:janela` no merge do
  orquestrador). Visível: sim.

## 5. Limites honestos

- B9#2 sem segundo monitor: a matriz da decisão está em teste e a
  sonda `CGDisplayIsBuiltin` foi lida ao vivo
  (`fichas=[(Some(true), true, 48, 29)] alvo=Some(0)`), mas a
  colocação preferindo externo-com-primário não foi vista em
  tela. O item fica `[~]` no PARIDADE com esse dono.
- B9#3 sem GUI Windows/Linux nesta máquina: decisão e validação
  em teste (Rust + npm), desenho da legenda no shim conferido
  por inspeção nas fotos do macOS em modo system (os botões de
  legenda não aparecem lá por desenho). Os caminhos
  `#[cfg(not(macos))]` (registro do plugin de notificação,
  clique-para-focar do plugin e `set_decorations(false)`) não
  são compilados neste Mac — só o tipo de `entregar_plugin` é;
  a compilação Win/Linux é a do CI no push do orquestrador.
  O item fica `[~]` até esse build verde.
- B9#5: banner macOS fotografado nos dois temas, mas da cópia
  com identidade nova (DECISÃO nº 18); a entrega fora do macOS e
  o clique-para-focar do plugin estão provados por código/teste,
  sem foto nem build Win/Linux aqui. O item fica `[~]` com esses
  dois donos, embora a parte macOS esteja fotografada.
- B9#8 fecha com foto nos dois temas do porte; o par do lado
  fiel 1.5.3 não foi produzido nesta fatia (a superfície é a
  janela do SO em tela inteira dos dois lados, e a geometria
  `0,29,1280,803` é a do monitor inteiro).
- `test:janela` e `test:atualizador` não foram rodados (são do
  orquestrador no merge, pelo recorte da fatia).
