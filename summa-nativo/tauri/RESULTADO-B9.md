# Etapa B.9 — boot/casca final (porte da Summa 1.5.3 para Tauri 2)

Fecha a casca: menu nativo do SO completo com accelerators (incluindo
os remapeados pelo editor de atalhos da B.6), geometria de janela
fiel (posição/tamanho/restauração), `notify` e `openLog` reais,
`traySave`/`pendingSave` persistentes, drop de PDF pela janela de
verdade, modal de novidades por versão sem stub por estado e o
exercício de acessibilidade medido. Fecha as DECISÃOs B.6 nº 4
(menu nativo) e B.6 nº 7 (`notify`/`openLog`), o destino B.3 nº 3
(eventos pela API oficial, sem internals), o destino B.2 nº 3 (drop
com caminho nativo) e o item [~] de novidades da B.1. O que o
WKWebView/Tauri não entrega vira DECISÃO B.9 numerada abaixo, com
dono — nunca silêncio.

## 1. Menu nativo do SO (fecha as DECISÃOs B.6 nº 4 e B.3 nº 3)

- Módulo novo [menu.rs](src-tauri/src/menu.rs): validação e
  normalização do mapa de accelerators vindos do shim
  (`accelerator_valido`, :27; `normalizar_mapa_menu`, :70), montagem
  do menu espelhando o `desk-menu.cjs` fiel — menu do app, Editar,
  Estudar, Visualizar, Janela (macOS) e Ajuda — em
  `instalar_menu` (:121), tradução id→evento oficial do Tauri em
  `evento_de` (:232) e clique real em `tratar_clique` (:249), que
  emite o evento e loga `[casca-menu] clique id=… evento=…`.
- Os rótulos pt-BR/en vêm dos catálogos fiéis copiados no shim; o
  menu é (re)instalado no `setup`
  ([lib.rs:635](src-tauri/src/lib.rs:635)) e re-sincronizado a cada
  `setKeymap` e a cada salvamento de config
  ([shim-boot.mjs:181](casca-real/shim-boot.mjs:181), comando
  `casca_menu_atualizar` em [menu.rs:267](src-tauri/src/menu.rs:267)),
  com a flag do Conferir e a disponibilidade de captura correntes.
  Accelerators remapeados no editor (B.6) entram porque o mapa vivo
  do shim é a fonte — o teste
  [tests/casca-b9.test.mjs](tests/casca-b9.test.mjs) cobre a
  tradução dos 12 itens de menu do keymap fiel.
- Eventos pela API oficial: `withGlobalTauri: true`
  ([tauri.conf.json:13](src-tauri/src/tauri.conf.json:13)) expõe
  `window.__TAURI__.event.listen`, injetado no shim como
  `escutaEvento` ([shim-boot.mjs:374](casca-real/shim-boot.mjs:374));
  o transporte do tutor e os ouvintes `onMenu*` consomem esse canal
  ([apoio-shim.mjs:756](casca-real/apoio-shim.mjs:756)) em vez dos
  internals. A capability segue mínima — só
  `core:event:allow-listen`/`allow-unlisten`
  ([capabilities/default.json:6](src-tauri/src/capabilities/default.json:6)),
  nenhuma superfície nova aberta. Fora do Tauri (testes), `escutaEvento`
  segue o stub nomeado honesto ([shim-boot.mjs:127](casca-real/shim-boot.mjs:127)).
- Prova: clique real no item nativo "Alternar tutor" registrou
  `[casca-menu] clique id=menu:chat-toggle evento=casca-menu-chat-toggle`
  e recolheu a coluna do chat. O menu Estudar aberto é idêntico nos
  dois lados (Conferir Xournal++ ⇧⌘C, Conferir GeoGebra ⇧⌘G,
  Alternar tutor ⌘\\, Parar):
  [b9-153-menu-estudar.png](capturas/b9-153-menu-estudar.png) ×
  [b9-tauri-menu-estudar.png](capturas/b9-tauri-menu-estudar.png).
  ⌘K abriu a paleta pelo accelerator do menu
  ([b9-tauri-paleta.png](capturas/b9-tauri-paleta.png)).

## 2. Geometria de janela (resto do destino B.2 nº 6)

- Módulo novo [geometria.rs](src-tauri/src/geometria.rs): porte do
  `placeWindow`/`titleBarVisible` fiéis em unidades lógicas —
  `titulo_visivel` (:36) decide a barra pelo topo e pela área útil;
  `colocar` (:51) aplica posição/tamanho guardados (ou o padrão
  1600×1020 limitado à área útil) e recentraliza fora da tela.
- Guardados próprios do Rust em `janela-limites.json`
  (`ler_guardados` :95, `gravar_guardados` :107), atualizados nos
  eventos Moved/Resized — o snapshot do renderer não carrega
  `bounds`, então a persistência não mora no JS.
- A colocação roda no `setup` ([lib.rs:427](src-tauri/src/lib.rs:427))
  antes da primeira pintura; título inicial "Summa" na config
  ([tauri.conf.json:17](src-tauri/src/tauri.conf.json:17)).
- Prova: com limites semeados `{x:100, y:60, width:1000, height:650}`,
  a janela abriu exatamente nesses valores (log
  `[casca-janela] colocada x=100 y=60 w=1000 h=650` e leitura via
  `janela.swift`): [b9-tauri-janela.png](capturas/b9-tauri-janela.png)
  × [b9-153-janela.png](capturas/b9-153-janela.png).

## 3. `notify` e `openLog` reais (fecha a DECISÃO B.6 nº 7)

- `notify`: o shim valida delegando ao Rust
  ([config-metodos.mjs:478](casca-real/config-metodos.mjs:478) →
  `casca_notificar`); [notificacao.rs](src-tauri/src/notificacao.rs)
  normaliza o corpo (uma linha, teto de 200 — `corpo_valido`, :11) e
  entrega pelo `UNUserNotificationCenter` (`mostrar`, :25) só com a
  janela fora de foco, que é a regra fiel do `desk-notify-host.cjs`;
  `casca_notificar` (:86) devolve se mostrou. A costura de prova
  `SUMMA_NATIVO_NOTIFICAR_FORCAR=1` força a entrega focada — só
  leitura de env, sem caminho de produção alternativo.
- `openLog`: [desklog.rs](src-tauri/src/desklog.rs) anexa as linhas
  da casca ao `desk.log` (`anexar`, :22, ligado em
  [lib.rs:402](src-tauri/src/lib.rs:402)), converte para texto
  legível com a mesma rotação do host fiel (`texto_legivel`, :60) e
  abre o resultado (`casca_abrir_log`, :95) via `/usr/bin/open`;
  o shim expõe em [config-metodos.mjs:486](casca-real/config-metodos.mjs:486).
  A env `SUMMA_NATIVO_CASCA_LOG_SEM_ABRIR=1` suprime a abertura na
  prova (mesmo regime das costuras da B.6).
- Prova: Configurações → Sobre → "Abrir o log" gravou
  `desk-legivel.log` no dir isolado (linhas `[casca-log] legivel
  gravado sem abrir` e `REAL desk.openLog` no log da rodada). A
  entrega do banner não foi fotografada — limite medido abaixo.

## 4. `traySave`/`pendingSave` persistentes

- Módulo novo [pending.rs](src-tauri/src/pending.rs): porte do
  `pending.cjs` fiel — normalização de imagens/PDFs/cadernos/refs/
  menções (`normalizar_*`, :98–:372), loja em `pending.json`
  (`ler_loja` :382, `gravar_loja` :407) e os tetos fiéis (40 MiB,
  4 imagens, 4 PDFs, 4 cadernos) com poda. Comandos
  `casca_pending_ler`, `casca_tray_gravar` e `casca_fila_gravar`
  registrados em [lib.rs:711](src-tauri/src/lib.rs:711); a chave de
  sessão é a mesma `sessaoB7()` do renderer.
- Shim: `traySave` ([shim-boot.mjs:1106](casca-real/shim-boot.mjs:1106))
  e `pendingSave` (:1114) gravam de verdade e logam `REAL` com
  as contagens.
- Prova: com `pending.json` semeado (imagem data-URL + PDF de 3
  páginas), o reboot mostrou o chip da imagem e
  "Apostila-b9.pdf · 3 páginas" na bandeja
  ([b9-tauri-bandeja.png](capturas/b9-tauri-bandeja.png)).

## 5. Drop de PDF na janela (fecha o destino B.2 nº 3)

- O Rust ouve só a variante `Drop` do `DragDropEvent` da janela
  ([lib.rs:612](src-tauri/src/lib.rs:612)): divide a posição física
  pelo `scaleFactor`, localiza o `section.pdf-panel` sob o ponto,
  despacha o drop DOM fiel e carimba o caminho nativo no `File`
  sintético. A validação do caminho é o comando
  `casca_pdf_soltado_validar`
  ([janela.rs:248](src-tauri/src/janela.rs:248)), que recusa não-PDF
  com o texto fiel (mensagem em [janela.rs:212](src-tauri/src/janela.rs:212)).
- Shim: `openDroppedPDF`
  ([shim-boot.mjs:1122](casca-real/shim-boot.mjs:1122)) abre pelo
  caminho nativo carimbado; arquivo DOM-only, sem caminho nativo,
  é recusado com o texto fiel — o comportamento da 1.5.3 quando o
  WKWebView não expõe caminho.
- Prova: arrastar real do Finder (ícone de
  `/tmp/b9-drop/soltado-b9.pdf`) para a janela abriu o PDF no
  leitor: cadeia de log `[casca-janela] solto caminhos=1` →
  `pdfSoltado` → `openDroppedPDF` → `readPDF`, página "B9"
  renderizada e chip "Vai junto soltado-b9.pdf p. 1" na bandeja
  ([b9-tauri-drop-depois.png](capturas/b9-tauri-drop-depois.png)).
  O lado 1.5.3 não foi fotografado neste gesto (o caminho do
  renderer é o mesmo DOM fiel dos dois lados); a foto é do Tauri.

## 6. Novidades por versão e acessibilidade

- Novidades: a semente do shim deixou de forjar `releaseNotesSeen:
  '1.5.3'` e passou a `''`
  ([shim-boot.mjs:212](casca-real/shim-boot.mjs:212)), então o modal
  aparece na primeira abertura de cada versão nova, como na 1.5.3.
  Par claro/escuro idêntico dos dois lados:
  [b9-153-novidades-claro.png](capturas/b9-153-novidades-claro.png) ×
  [b9-tauri-novidades-claro.png](capturas/b9-tauri-novidades-claro.png)
  e os pares `-escuro`.
- Acessibilidade exercitada: ⌘K e o menu nativo pelo teclado
  funcionam (item 1 e [b9-tauri-paleta.png](capturas/b9-tauri-paleta.png));
  a sequência de Tab fotografada gerou 4 quadros byte-idênticos —
  o Tab sintético via HID não moveu o foco visível no WKWebView
  (limite da automação, DECISÃO B.9 nº 10). Os rótulos ARIA vêm da
  mesma árvore DOM fiel nos dois lados (inferido da identidade da
  árvore, não lido por ferramenta de AX).
- Scripts de prova da etapa:
  [scripts/provar-tauri-b9.mjs](scripts/provar-tauri-b9.mjs) (7
  cenários: novidades, menu, janela, bandeja, foco, paleta, drop,
  log) e
  [scripts/capturar-153-b9.mjs](scripts/capturar-153-b9.mjs) (lado
  1.5.3 sempre em cópia isolada por `ditto`, HOME/TMPDIR/runtime
  próprios, `env -u ELECTRON_RUN_AS_NODE`).

## Chamadas `desk.*` desta etapa: reais × stub restantes

| Chamadas | No porte Tauri |
|---|---|
| `notify` | REAL — Rust `casca_notificar` + UNUserNotificationCenter (fecha a DECISÃO B.6 nº 7; entrega não fotografada, ver Limites) |
| `openLog` | REAL — `casca_abrir_log` grava o legível e abre; provado em disco |
| `traySave` / `pendingSave` / `pendingInit` | REAL — `pending.rs` com tetos e poda fiéis, `pending.json` sobrevive ao reinício |
| `openDroppedPDF` (caminho nativo) | REAL — evento de drop da janela do Tauri; DOM-only sem caminho segue recusado como na 1.5.3 |
| ouvintes `onMenu*` (check, geogebra, chat-toggle, stop, palette, help, about, settings) | REAL — eventos oficiais do Tauri via `escutaEvento` (fecha o destino B.3 nº 3) |
| `menuNativo` (sincronização) | REAL — reinstala o menu a cada `setKeymap`/save; fecha a DECISÃO B.6 nº 4 |
| `endereco`, `onSaveFlush`, `onAmbitusPage`, `onAmbitusPageThumb`, `onCaptureAvailability`, `onDeskSaveStuck`, `onReviewProposal`, `onReviewProposalCancel`, `onPhoneEvent`, `onLinkConfirm`, `onTutorMaterial`, `sseIgnorado`, `init`, `updateResult`, `onUpdateProgress`, `updateProgressState`, `onUpdateAvailable`, registros `onEvent` fora do tutor | STUB nomeado, como nas etapas B.1–B.8, com os donos já nomeados nelas (atualizador → parte final; ambitus/review/phone/link → hosts próprios) |

## Pares 1:1 provados (1.5.3 × Tauri)

- Menu Estudar aberto: [b9-153-menu-estudar.png](capturas/b9-153-menu-estudar.png)
  × [b9-tauri-menu-estudar.png](capturas/b9-tauri-menu-estudar.png)
  — itens e accelerators idênticos.
- Novidades claro e escuro:
  [b9-153-novidades-claro.png](capturas/b9-153-novidades-claro.png) ×
  [b9-tauri-novidades-claro.png](capturas/b9-tauri-novidades-claro.png)
  e os pares `-escuro` — modal idêntico nos dois temas.
- Janela na geometria semeada:
  [b9-153-janela.png](capturas/b9-153-janela.png) ×
  [b9-tauri-janela.png](capturas/b9-tauri-janela.png).
- Só lado Tauri (sem par fotográfico, com cadeia de log): drop
  depois de soltar ([b9-tauri-drop-depois.png](capturas/b9-tauri-drop-depois.png)),
  bandeja após reinício ([b9-tauri-bandeja.png](capturas/b9-tauri-bandeja.png)),
  paleta ⌘K ([b9-tauri-paleta.png](capturas/b9-tauri-paleta.png)).

Binário provado copiado como `summa-nativo-tauri` na pasta de prova
`~/Library/Caches/summa-nativo/casca-b9-prova/SummaTauriB9.app/Contents/MacOS/`
(build release pela trava, 37,97 s).

## DECISÃOs B.9

1. **Eventos oficiais via `withGlobalTauri`, sem pacote JS novo.** O
   shim clássico não importa `@tauri-apps/api/event` (o bundle é
   gerado de `casca-real/` sem bundler); a API global do Tauri com
   `escutaEvento` injetado entrega os mesmos canais oficiais e a
   capability segue só com `listen`/`unlisten`. Fecha o destino
   B.3 nº 3 sem superfície nova.
2. **Monitor interno/externo pelo fallback fiel.** O `Monitor` do
   Tauri não expõe o `internal` do Electron; externo = não-primário,
   que é o fallback que o código fiel já usava. O refinamento
   multimonitor fino é da parte final.
3. **Barra do sistema no macOS; overlay é da parte final.** No Mac a
   barra do SO é o padrão da 1.5.3; a barra própria (overlay)
   segue só no que o SO permite por plataforma — Win/Linux ficam
   para a parte final (resto do destino B.2 nº 6).
4. **Bounds em arquivo do Rust, não no snapshot.** O renderer fiel
   não persiste `bounds` no estado; `janela-limites.json` é
   escrito pelo Rust nos eventos de mover/redimensionar, em
   unidades lógicas.
5. **`notify`: clique-para-focar e não-macOS na parte final.** A
   entrega macOS segue a regra fiel (só fora de foco, corpo de uma
   linha ≤200). Focar a janela ao clicar no banner e entregar em
   outras plataformas são da parte final.
6. **`openLog` abre via `/usr/bin/open`, costura de prova por env.**
   Conversão/rotação fiéis em `desklog.rs`; a env
   `SUMMA_NATIVO_CASCA_LOG_SEM_ABRIR=1` só suprime a abertura nos
   harnesses, como as costuras da B.6 — sem env, abre de verdade.
7. **Drop só pela variante `Drop`, posição física ÷ escala.**
   `Over`/`Leave` não despacham nada (o renderer fiel só conhece o
   drop); a posição física vira lógica pelo `scaleFactor` para
   achar o painel sob o cursor. Arquivo DOM-only sem caminho
   nativo continua recusado com o texto fiel.
8. **Tela cheia pelo papel predefinido do menu.** O item de tela
   cheia usa o papel do SO; foi provada a geometria em janela, não
   o fullscreen fotografado (ver Limites).
9. **Novidades com semente `''`.** Boots antigos de regressão cujo
   `estado.json` semeado não tem `releaseNotesSeen` passam a ver o
   modal — é o comportamento fiel de primeira abertura da versão;
   os harnesses semeiam `'1.5.3'` quando não querem o modal.
10. **Foco por Tab não provado pela automação.** Quatro fotos após
    Tab HID sintético ficaram byte-idênticas; teclado segue provado
    por ⌘K, ⌘, e pelo clique no menu nativo. Auditoria de foco/AX
    completa é da parte final/testes (mesmo destino do item
    [~] de acessibilidade no PARIDADE).

## Limites honestos desta etapa

- **Banner de notificação não fotografado.** A entrega GUI ficou
  bloqueada pela automação de prova, medida em tentativa real: o
  `type` do `gestos.swift` usa `unicodeString`, que o WKWebView
  ignora no composer; com `typekey` (keycodes virtuais) o texto
  chega à página, mas o painel de Configurações aberto pelo pivô
  de auth do ambiente de prova e os cliques sintéticos no rodapé
  (Cancelar/Salvar) nunca fecharam o painel nas frações tentadas —
  os cliques na barra lateral funcionam. O caminho está coberto
  por testes Rust de normalização (`corpo_valido`), pela chamada
  fiel do renderer e pelo registro `REAL desk.notify` no shim; a
  entrega pelo `UNUserNotificationCenter` está provada em
  compilação, não em banner fotografado.
- **Fullscreen não fotografado** (DECISÃO B.9 nº 8).
- **Drop do lado 1.5.3 não fotografado**: o gesto foi provado no
  Tauri com cadeia de log completa; o renderer do drop é o DOM
  fiel idêntico nos dois lados.
- **`cargo test` teve uma falha transitória** na primeira repetição
  da regressão (52 passed; 1 failed; 1 ignored, sem nome capturado),
  seguida de 4 rodadas verdes consecutivas (53; 0; 1) — a semente
  de Keychain de prova foi manipulada nessa janela. Registrado
  como flaky de ambiente, não como falha de código.
- **Tab/foco**: ver DECISÃO B.9 nº 10.

## Regressão (saídas reais desta etapa)

- `npm test` — **116/116 pass** (105 anteriores + 11 novos em
  [tests/casca-b9.test.mjs](tests/casca-b9.test.mjs): mapa de menu e
  accelerators, normalização do pendente, corpo de notificação,
  geometria).
- Suítes de boot das etapas anteriores, nomeadas —
  `casca-shim` (B.2), `casca-tutor` (B.3), `casca-config` (B.6),
  `casca-estudo` (B.7): **54/54 pass**.
- `cargo test` pela trava (`comum/pesado.sh`, `CARGO_TARGET_DIR` no
  cache compartilhado) — **53 passed; 0 failed; 1 ignored** (o teste
  real do cofre segue ignorado por padrão). Uma repetição anterior
  deu 52/1/1 transitório (ver Limites).
- `npm run test:janela` — **8/8 casos passaram**.
- `npm run test:atualizador` — **RESULTADO: 3/3 PASS**.

## Arquivos desta etapa

- Rust: [src-tauri/src/menu.rs](src-tauri/src/menu.rs),
  [src-tauri/src/geometria.rs](src-tauri/src/geometria.rs),
  [src-tauri/src/pending.rs](src-tauri/src/pending.rs),
  [src-tauri/src/desklog.rs](src-tauri/src/desklog.rs),
  [src-tauri/src/notificacao.rs](src-tauri/src/notificacao.rs),
  [src-tauri/src/lib.rs](src-tauri/src/lib.rs),
  [src-tauri/src/janela.rs](src-tauri/src/janela.rs),
  [src-tauri/Cargo.toml](src-tauri/Cargo.toml) (macOS
  `objc2-foundation`/`objc2-user-notifications`),
  [src-tauri/Cargo.lock](src-tauri/Cargo.lock),
  [src-tauri/tauri.conf.json](src-tauri/tauri.conf.json),
  [src-tauri/capabilities/default.json](src-tauri/capabilities/default.json).
- Shim: [casca-real/shim-boot.mjs](casca-real/shim-boot.mjs),
  [casca-real/config-metodos.mjs](casca-real/config-metodos.mjs),
  [casca-real/atalhos-shim.mjs](casca-real/atalhos-shim.mjs),
  [casca-real/apoio-shim.mjs](casca-real/apoio-shim.mjs),
  [casca-real/conferir-shim.mjs](casca-real/conferir-shim.mjs)
  (o [casca.html](casca.html) segue gerado, nunca editado à mão).
- Provas: [scripts/provar-tauri-b9.mjs](scripts/provar-tauri-b9.mjs),
  [scripts/capturar-153-b9.mjs](scripts/capturar-153-b9.mjs),
  [tests/casca-b9.test.mjs](tests/casca-b9.test.mjs), pares em
  [capturas/](capturas/).


