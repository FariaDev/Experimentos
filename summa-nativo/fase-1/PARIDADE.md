# PARIDADE — checklist 1:1 Summa 1.5.3 × porte Tauri (Etapa B)

Regra do Lucas (via Duet, 00:20 UTC): o porte é fiel à 1.5.3 em UI/UX e
features — mesmas telas, layout, atalhos, fluxos, textos, temas e
comportamento. Nada de redesenho, simplificação ou feature cortada.
Cada MARCO da Etapa B marca os itens que fecha aqui, com capturas lado a
lado 1.5.3 × Tauri nos dois temas. Qualquer diferença inevitável vira
`DECISÃO PARA O DUET:` antes de ser aceita — nunca corte silencioso.

Legenda: `[x]` feito e provado · `[~]` parcial ou stub nomeado ·
`[ ]` pendente. A coluna "Parte" aponta a etapa B dona do item, segundo o
inventário de hosts em `tauri/RESULTADO-B1.md` (boot/casca 15, PDF 12,
chat/OpenCode 53, GeoGebra 5, Conferir 2, config/i18n 9, atualizador 18,
resto 58).

## Casca, janela e boot (B.1)

- [x] Janela com abas de matéria (Livre, Estudo, Caderno, GeoGebra,
  Livros, Plano), menus Estudar/Buscar e engrenagem de config.
- [x] Boot do renderer real até a mesa pintada, sem a fatia (com
  `SUMMA_NATIVO_CASCA=1`); fatia intacta sem a variável.
- [x] Leitores vazios ("Nenhum material" / "Solte um PDF aqui") com
  botões Abrir/Pasta/Pedir ao tutor.
- [x] Coluna do tutor desligado com composer e faixa "Formulário & apoio".
  - **reaberto 20/12 (auditoria):** falta par visual do gesto desligado (foco/enviar/Ligar/troca) nos 2 temas + corrigir ou aceitar as 17 falhas/tema do `#check` (gate `captureAvailable: fatos.ligado &&`).
  - **nota 21/12 (capturas P0/P1/P2; aguarda aceite do Duet):** P0 `tutor-desligado` claro/escuro recapturado em `9647032b` (`orq5/rodada-reabertos-9647032b/`): 0 falhas, 1 aviso `SERIALIZACAO oklab delta 0` por tema, hashes fiel=porte=declarado `add216bb…` (o artefato antigo com 17 falhas/tema era pré-`80868685`/comparador antigo). P1 parcial: `tutor-desligado-foco` claro/escuro 0 falhas, mesmo hash `add216bb…` (1 aviso `oklab` delta 0/tema); `tutor-desligado-ligar` claro pendente por falha na fiel (`ERRO_CDP_TIMEOUT` esperando o erro do OpenCode após clique `#connect`; diagnóstico em andamento) e escuro não rodou. L24-P2 (`enviar`/`troca`) vetado pelo Duet (registrar a cobertura pelas provas Node R12/D21 existentes). Item segue `[~]` aguardando aceite do Duet; sem flip.
  Followup R12/S1 (`tauri/RESULTADO-B11-R12-FOLLOWUP.md`, DECISÃO D21):
  foco/enviar/Ligar e troca com o tutor desligado recusam com o texto fiel
  "O OpenCode não está instalado." (antes: `TypeError` cru de
  `result.models`); prova por `tests/casca-r12-followup.test.mjs`. O par
  visual do gesto desligado segue pendente (dono: fatia de capturas) —
  nenhuma caixa nova por esta nota.
  **Fechado em 21/12:** `tutor-desligado`, `tutor-desligado-foco` e
  `tutor-desligado-ligar` com 0 falhas nos 2 temas (hash `add216bb…`; só o
  aviso `oklab` de delta 0). `ligar` foi medido no binário `5cf92d0e` (md5
  `4bc17f56…`; `orq5/onda2-capturas-p2-ligar.md`). Enviar e trocar com o tutor
  desligado ficam provados por `tests/casca-r12-followup.test.mjs`, sem captura.
- [x] Calculadora na faixa inferior (Bend calcview).
- [x] Tema claro e escuro idênticos (mesma árvore, `light-dark()`). — **fechado por nota, régua fase 1 de 20/12, ver fase-2-diferencas.md**
  - **reaberto 20/12 (auditoria):** falta par fiel×porte limpo/aceito nos 2 temas após as correções de barra/cromo (hoje `mesa-{claro,escuro}` com 12 CAIXA/tema) + revalidação de campo (Windows: dark→salvar→reabrir).
- [x] Idioma pt-BR do boot (catálogo antes da pintura, sem chave crua).
- [x] Setup de primeira abertura FUNCIONAL (B.6): runtime virgem
  isolado dos dois lados, criar matéria persiste no estado; par em
  `tauri/capturas/setup-par-virgem.png` (ver `tauri/RESULTADO-B6.md`).
  **Par refeito na F4** (revisão de paridade, 2026-12-13,
  `tauri/RESULTADO-B11-F4-SETUP-VIRGEM.md`): o par antigo tinha
  temas/idiomas trocados (escuro-en × claro-pt) e tamanhos diferentes;
  novo par mesmo-tamanho 1200×700 (acima do breakpoint que empilha
  hero+card a ≤1100px), pt-BR dos dois lados e tema clicado no seletor
  do assistente nos dois temas — `setup-par-virgem.png` e
  `setup-par-virgem-escuro.png` (+ individuais
  `setup-{153,tauri}-virgem-{claro,escuro}.png`); as fotos antigas
  saíram do repo (ficam no histórico). O resíduo do título inicial ("Summa" × "Summa — Livre") foi resolvido na prova de barra abaixo.
  **Recaptura `runtime-virgem` (`setup-par-travado-q`, `b2e9e71f`, 19/12):**
  `validarMetadadoPar` passou a aceitar `tipo: "runtime-virgem"` exigindo
  `fiel.ok && porte.ok && valido === true` e ambos os `runtimePath` dentro da
  base isolada; no `setup-virgem-1100` o validador prova `.setup-scene` e
  `.setup-speech` com `display:none` nos dois lados. Nos 4 pares e heatmaps em
  `orq5/captura-setup-par-travado-9a5632a2/`: 1200×700 teve 5 falhas/0 avisos nos
  2 temas (3 `oklab` delta 0/0/0/0 + 2 `SOBRA-NO-PORTE` de `<path>`/`<rect>`
  dentro de `<svg>` em `<defs>`, sem diferença de pixel atribuível nos heatmaps);
  1100×700 teve 2 falhas/0 avisos nos 2 temas (2 `oklab` delta 0/0/0/0,
  0 CAIXA/TEXTO/FALTA/SOBRA).
- [x] Título e barra de janela do SO: título "Summa — <matéria>" — **fechado por nota, régua fase 1 de 20/12, ver fase-2-diferencas.md**
  - **reaberto 20/12 (auditoria):** falta paridade ou aceite explícito com prova para a aparência divergente (botões/popup/margens em `RESULTADO-barra-janela.md`); se a caixa cobre macOS, par da barra macOS nos 2 temas (`269a9492`).
  sincronizado na B.6; "Summa — Livre" confirmado ao abrir o
  assistente e ao trocar para Livre. Overlay Win/Linux (B9#3)
  exercitado nos dois temas, com menu, arrasto e controles reais.
  Evidências e diferenças de aparência em
  [RESULTADO-barra-janela.md](../tauri/RESULTADO-barra-janela.md).
- [x] Novidades por versão (B.9): modal real dos dois lados, claro e
  escuro (`releaseNotesSeen` sem semente forjada no shim).
- [x] Menu nativo do SO e atalhos (B.9): menu completo com accelerators — **fechado por nota, régua fase 1 de 20/12, ver fase-2-diferencas.md**
  **Volta a `[~]` (Duet 16/12 20:37 BRT): evidência com semente B.7, recapturar sem semente** — dono plano-lacunas parte 1 (`tauri/RESULTADO-PLANO-SEMENTE.md`, `a65a61aa`, classe B).
  remapeados, eventos oficiais do Tauri, clique real provado no log;
  par do menu Estudar em `tauri/capturas/b9-*-menu-estudar.png`.
  Followup R12 (DECISÃO D24): o item Xournal++ abre o alvo real
  (`casca_abrir_caminho` sobre config/`/Applications/Xournal++.app`),
  falha nomeada fiel no toast; prova por teste JS + `cargo test` do
  caminho vazio. A foto do app aberto é da fatia de capturas.
  R5 (menu i18n + idioma virgem, `tauri/RESULTADO-B11-R5.md`): retradução
  ao trocar o idioma e resolução virgem pelo sistema corrigidas e provadas
  por teste de integração (pedidos `casca_menu_atualizar` EN/PT reais);
  par visual R5 produzido só no lado fiel (menu aberto 1000×480 + janela
  2382×1526, `tauri/capturas-prova-b11r5/`, nos dois temas e idiomas) —
  o par do porte mesmo-tamanho segue pendente (rebuild de bundle fora da
  fatia R5; dono: fatia de capturas/sonda GUI da B.11, com a região
  `-R150,28,500,240` e os bounds 1191×763 já fixados no roteiro).
  B.11 i18n P1 (`tauri/RESULTADO-B11-I18N-P1.md`): o payload do idioma
  devolve o tutor guardado (`follow` incluso, a faixa pinta
  "Acompanhar") com `chosen`, a troca do idioma do tutor religa a ponte
  ociosa de verdade (ocupada avisa `busy`), os títulos dos diálogos de
  arquivo vêm do catálogo ou não existem (default do SO) e as
  confirmações de chave usam `freeModels.*Native.*` + Cancelar
  localizado — provados por `tests/casca-b11-i18n-p1.test.mjs` nos dois
  idiomas.
  **Nota 2026-12-12 (fatia de capturas R5MENU, `tauri/RESULTADO-B11-CAPTURAS-R5MENU.md`):**
  o par visual do menu no locale do sistema foi produzido dos dois
  lados, nos dois temas — semente virgem sem `uiLanguage`, inglês
  forçado por `-AppleLanguages (en-US)` + `LANG` por processo (sem
  `--lang`, sem `LEARNING_DESK_LOCALE`, sem `?lang=`), idioma resolvido
  provado por CDP na fiel (`languageGet {ui:"en", chosen:false}`) e
  pela cadeia boot/fotos/teste no porte; fotos mesmo-tamanho nos dois
  lados (janela 2382×1526, menu aberto 1000×480, `tauri/capturas-prova-b11r5menu/`),
  itens do menu Study conferidos legíveis em inglês nas 4 fotos.
  Proposta ao orquestrador: registrar o par como fechado neste item
  (a caixa não muda nesta fatia). Limites registrados no RESULTADO:
  título do app da barra (Electron × Summa Nativo Tauri), accelerator
  do Check Xournal++ (⇧⌘C × ⌘J, mapa B.9) e diferenças de conteúdo
  semeado na janela além do menu. **Fechamento 15/12 (nome-app,
  mesclado em `62c31b5`, CI `49567118645` x3, Mac verde):** o bundle
  e o menu do macOS agora mostram **Summa** (`productName: "Summa"`,
  `.app`→`Summa.app`, Info.plist CFBundleName/DisplayName = Summa,
  AX `menubar[1] titulo=Summa`), e a pasta de dados continua
  **Summa Nativo** (fixa no código, teste Rust/e2e; nunca a
  `Mesa de Estudos` da 1.5.3).
  **Fechamento no merge (2026-12-12, orquestrador):** a pendência do
  par do porte mesmo-tamanho está resolvida — merge `bbef6d6` com
  suíte completa verde na árvore mesclada (npm 551/551, cargo 166/0/1);
  os limites acima seguem com os donos deles (título/barra no item
  próprio; accelerator no mapa B.9 deste item).
  P2 da revisão de área (`tauri/RESULTADO-B11-MENUS-I18N-P2.md`, sem
  mudar esta caixa): ordem Recortar/Copiar do Editar, `CmdOrCtrl+R` do
  Recarregar, tecla multibyte, teto de 40 na ordem de envio + erro no
  shim, menu inicial e textos do Conferir já no idioma resolvido,
  `?lang=` da lateral e título dela pelo documento, flush no Sair pelo
  menu e zoom de janela sem painel corrigidos com teste nomeado;
  ordem `[cancelar, confirmar]` do diálogo destrutivo executada pelo
  rótulo (DECISÃO nº 33) com prova em cargo — o Enter/Esc em runtime
  segue sem prova (DECISÃO nº 35); Alt no Win/Linux não executado
  (DECISÃO nº 36). Nenhuma captura nova nesta fatia.
  Repreparo 2 sobre `d6a2642` (`tauri/RESULTADO-B11-MENUS-P2-REPREP2.md`):
  mesmos P2 transplantados, suíte verde na árvore mesclada; nenhuma
  caixa mudou por esta nota.
  N36 (menu Alt, `tauri/RESULTADO-B11-N36-ALT.md`): no Windows/Linux a
  barra do menu agora nasce escondida e alterna com Alt, como o
  `autoHideMenuBar` da 1.5.3 (decisão pura + `hide_menu`/`show_menu` no
  Rust, `keydown` do shim); o par de GUI Win/Linux **não** foi fotografado
  — o comportamento visual segue `[~]` com dono verificação final
  Win/Linux (GUI), sem mudar a caixa deste item.
- [~] Geometria de janela do SO (B.9): posição/tamanho/restauração
  fiéis provados no macOS (semeado = aberto); decisão fina de
  monitor (interno/externo, sonda `CGDisplayIsBuiltin`) e overlay
  de barra fora do Mac implementados na B.11 fatia 4
  (`tauri/RESULTADO-B11-FATIA4.md`, DECISÕES B.11 nº 17 e nº 19).
  **Nota 19/12 (`geometria-dossie`):** o CI não prova só compilação — roda
  `cargo test --locked --release` nos 3 SOs e o job Xvfb+RandR
  `dois-monitores-linux` com app real e 0 px de tolerância (verde em
  `50459560639`/`50461613501`); Linux/X11 virtual e macOS físico com escalas
  mistas no nascimento estão provados (B9#2 abaixo). Seguem `[~]` só a prova
  em hardware físico/GUI real (macOS ciclo arrastar→fechar→desligar TV→reabrir
  + `CGDisplayIsBuiltin` com 2 monitores — roteiro manual do Lucas no
  `DEVIN §8` passo 16, **atualizado em 19/12 para os 3 SOs + hotplug/DPI em
  runtime**, fora do roteiro físico do Lucas que só tem Mac) e pelas lacunas com
  dono (orquestradora/verificação): hotplug físico Windows/Linux e DPI
  mista/Wayland sem prova de campo (CI cobre boot/Xvfb). **Reação em runtime a `display-removed`/`display-metrics-changed`
  portada pela fatia de app `geometria-monitor-runtime` (mesclada sozinha em
  `6213ecb2`; código `cb58d030` + `5717b8f1`):** fiel
  `window-display-host.cjs:45-66`, `mini-mode-host.cjs:210-216`,
  `sidechat-window-host.cjs:231-234` → Rust `monitores.rs`/`geometria.rs`
  (normal/mini/lateral com resgate e log fiéis; macOS
  `NSApplicationDidChangeScreenParametersNotification`; Windows subclasse da
  WndProc com `CallWindowProcW` ao WndProc anterior e restauração/remoção em
  `WM_NCDESTROY`; Linux sinais GDK `monitor-added/removed` + `monitors-changed`);
  observador macOS/handlers GDK vivem até o processo, que encerra com a janela
  principal (`casca_fechar_janela`/`RunEvent::Exit`). Testes 556/0/1, CI
  `50487372997`, suíte Mac `orq5/suite-geometria-monitor-runtime-6213ecb2.log`
  (`### SUITE OK`). D2(b) de medição Linux WebKitGTK: dispatch `50489287546`
  entregou o artefato (números no MARCO; aguardando decisão do Duet).
  Ponto novo do Duet (20:25 UTC): o tamanho
  inicial da janela difere — porte abre no tamanho estático da
  config (1600×1020, cortado pelo SO para 1600×803 nesta tela) e a
  1.5.3 restaura os bounds salvos pelo `placeWindow`
  (`desk/lib.cjs:64`: bounds visíveis voltam como estão; sem eles,
  offset 20,20 e clamp na área útil menos 40), que nas capturas da
  fatia 14b eram 1192×763. As constantes coincidem (máx. 1600×1020,
  mín. 900×650), mas falta ao porte a semântica de colocar/restaurar
  e persistir os bounds. Dono: fatia janela (implementar o
  equivalente ao `placeWindow` e recapturar pares com a mesma
  janela lógica); nenhum item visual fecha `[x]` com par de
  tamanhos lógicos diferentes. Resolvido na fatia janela
  (`tauri/RESULTADO-B11-FATIA-JANELA.md`): o porte lê os bounds do
  `bounds` do `estado.json` (mesma chave do `desk.json` fiel),
  restaura visíveis como estão, senão clamp com offset 20,20 na
  arquitetura de `placeWindow`, e persiste os bounds atuais a cada
  gravação do estado (o `deskPayload` fiel); pares recapturados com
  1100×700 lógicos dos dois lados (fonte `estado`). Após corrigir
  a gravação dos bounds ao fechar, a
  [prova com duas saídas virtuais no Linux/X11](../tauri/RESULTADO-SEGUNDO-MONITOR.md)
  confirmou a restauração exata e o retorno visível à primária ao
  desligar a segunda saída. É uma correção deliberada de falha
  também presente na 1.5.3; o item geral continua `[~]`.
  **Modo mini (B.11 R6, 2026-12-12):** `casca_mini_modo` porta o host
  fiel (360×480 no canto, mínimo 300×360, pino persistido, restauração
  fotografada — `tauri/RESULTADO-B11-R6.md`). Par fiel×porte capturado
  nos dois temas (fatia capturas-porte,
  `tauri/RESULTADO-B11-CAPTURAS-PORTE.md` §3): mini ligada 720×960
  pixel-idêntica ao fiel e desligada restaurada à tela cheia —
  DECISÃO nº 2 da fatia = SIM idêntico. O item segue `[~]` só pelos
  limites da restauração acima, sem caixa nova.

## Leitor de PDF (B.2 em diante)

- [x] PDF Linux: títulos h1/h2/h3 batem com a 1.5.3 no Linux — **corrigido** em `pdf-linux-titulos` (mesclado em `467d4c6`, CI fase-1 `49591433083` x3, branch CI `49588755457`, Mac verde). Medição por glifo nos PDFs reais: antes Linux h1 230,07×24,36 pt e h2 "Parte" 42,25×21,00 pt vs fiel 217,54×22,80 e 39,54×19,65 (+5,8%/+6,8% e +6,9%/+6,9%); depois h1 215,10×22,56 (−1,1%/−1,0%) e h2 40,25×19,65 (+1,8%/0,0%), quebras dos 60 parágrafos **15/32/49/60** travadas (`quebrasDos60`; `pdftotext -layout` confirma 1–15/16–32/33–49/50–60; calibração 101–112 deixa `ultimoPorFolha` 15/32/49/107/112 no Linux/Windows e 17/34/52/109/112 no macOS) e corpo inalterado; macOS/Windows com JSONs antes×depois idênticos campo a campo no CI. Causa: os títulos têm `font-size` fixo em pt (20/14,5/12,5) e não herdam o corpo 10,64 pt; o WebKitGTK os imprime ×1,068 — regras só Linux sob `[data-margens-no-fluxo]` em `material-print.html` (h1 18,72 / h2 13,43 / h3 11,70 pt, inverso da escala medida); medidor ganhou caixas h1/h2 e baseline por SO. Limites declarados: h3 é extrapolação, títulos de modelos ficam como estavam, h2 em degrau com largura +1,8% (tolerância 2%), h1 jitter ~1%. Decisão anterior do Duet/Lucas (15/12 10:20, "não fica mais aceita") cumprida. — **fechado por nota, régua fase 1 de 20/12, ver fase-2-diferencas.md (CI 50694737917 6/6)**
  - **reaberto 20/12 (auditoria):** falta medir h3 em PDF real no Linux e na 1.5.3 (caixa no medidor + sonda com h3 + baseline) ou restringir a caixa a h1/h2 com aceite.
- [x] Fatia fase 0/A.1: PDF sintético 1000 pp., numeração impressa,
  salto impressa 700 → física 710, busca com contador Bend, orçamento
  de memória 20 Mpx (leitor próprio da fatia, não o da casca real).
- [x] Leitor real da casca (B.2): abrir material, primeira página
  (`pdf-page-rendered`), rolagem/virtualização idênticas.
  **Diferença aceita pelo Lucas (18/12 13:29):** na linha "A matriz A e …" o destaque da seleção fica até 3 px mais largo (375 × 372 px); o texto
  visível é igual. **Fechado em 18/12:** recaptura no claro depois da altura de linha, com o estado gravado igual nos dois lados e só as diferenças aceitas (estados `aberto` e `rolagem`). Ver ESTADO, 18/12.
  **Topo recapturado em 19/12** (app do Lote L `23bf5a19`, claro, PDF de 1000 páginas): a faixa da janela e a linha de 1 px
  em y=64 ficaram iguais às da 1.5.3 nos pontos medidos; `aberto` e `rolagem` só com as diferenças já aceitas. Segue `[x]`.
- [x] Salto para a impressa 700 → física 710 e busca `quaterniao` no
  leitor real, nos dois temas, lado a lado com a 1.5.3
  (`par-pdf700-*`, `par-busca-*`). Teto de varredura de 400 pp. herdado
  sem mudança = paridade (busca "1/2" nos dois lados; DECISÃO B.2 nº 9).
  **Diferença aceita pelo Lucas (18/12 13:29):** na linha "A matriz A e …" o destaque da seleção fica até 3 px mais largo (375 × 372 px); o texto
  visível é igual. **Fechado em 18/12:** `pdf700` e `busca` recapturados no claro, só com as diferenças aceitas. **Diferença aceita pelo Duet (18/12 14:2x):**
  a `busca` grava a rolagem em 11693,5 na 1.5.3 e 11694 no porte (o WebKit só tem `scrollTop` inteiro; o JS é o mesmo). Ver ESTADO, 18/12.
  **Topo recapturado em 19/12** (app do Lote L `23bf5a19`, claro, PDF de 1000 páginas): a faixa da janela e a linha de 1 px
  em y=64 ficaram iguais às da 1.5.3 nos pontos medidos; `pdf700` e `busca` só com as diferenças já aceitas. Segue `[x]`.
- [x] Zoom por Ctrl+roda e por atalhos (⌘=/⌃−) 100%→120%→100%,
  página escura (ida e volta), girar 90° e salto pelo
  sumário/outline (p.1→p.12), exercitados de verdade nos dois lados
  (1.5.3 isolada × porte Tauri) nos dois temas com capturas
  antes/depois (B.11 fatia 15; `tauri/capturas-prova-b11f15/`,
  `tauri/RESULTADO-B11-FATIA15.md`).
  Nota (revisão da paridade, 13/12): o par original da fatia 15 media
  1600×803 (fiel) × ~1193×763 (porte) em tamanho lógico; as 28 fotos
  foram recapturadas dos dois lados e dos dois temas com a mesma
  janela lógica de 1100×700 (2200×1400 px, `@2x`), semente sintética
  idêntica dos dois lados (o porte concede o PDF pela semente, como a
  fiel). Detalhe em `tauri/RESULTADO-B11-F1-LEITOR-TAMANHO.md`.
  **Diferença aceita pelo Lucas (18/12 13:29):** na linha "A matriz A e …" o destaque da seleção fica até 3 px mais largo (375 × 372 px); o texto
  visível é igual. **Fechado em 18/12:** recaptura no claro depois da altura de linha, com o estado gravado igual nos dois lados e só as diferenças aceitas (estados `zoom`, `escura`, `girar` e `sumario`). Ver ESTADO, 18/12.
  **Topo recapturado em 19/12** (app do Lote L `23bf5a19`, claro, PDF de 1000 páginas): a faixa da janela e a linha de 1 px
  em y=64 ficaram iguais às da 1.5.3 nos pontos medidos; `zoom`, `escura`, `girar` e `sumario` só com as diferenças já aceitas. Segue `[x]`.
- [x] Seleção de texto e tinta: comportamento provado dos dois lados — **fechado por nota, régua fase 1 de 20/12, ver fase-2-diferencas.md**
  **Volta a `[~]` (Duet 16/12 20:37 BRT): evidência com semente B.7, recapturar sem semente** — dono plano-lacunas parte 1 (`tauri/RESULTADO-PLANO-SEMENTE.md`, `a65a61aa`, classe B).
  (1.5.3 isolada × porte Tauri) nos dois temas — arrastar seleciona,
  "Citar" leva o trecho ao composer do tutor e o envio cria a bolha;
  ⌘⇧N abre o diálogo com o trecho, Salvar persiste a anotação e ela
  volta ao reabrir depois de matar o processo (`tauri/capturas-prova-b11sel/`,
  `tauri/RESULTADO-B11-FATIA-SELECAO.md`, teste
  `casca-b11-selecao-tinta.test.mjs`). Par recapturado no mesmo
  tamanho (fatia de recaptura, `tauri/RESULTADO-B11-RECAPTURA-SELECAO.md`):
  bounds 1191×763 semeados nos dois lados → as 28 fotos fiel×porte
  nos dois temas medem 2382×1526 (`sips`), com conteúdo conferido
  foto a foto; a semente fiel foi alinhada a pt-BR só no harness
  (`--lang=pt-BR` no spawn — a fiel virgem seguiria o locale do
  sistema, en nesta máquina). Fecha a DECISÃO B.2 nº 4 no
  comportamento e no visual.
  Fora do porte, nomeado no followup R12: leitura de tinta Ambitus —
  `ambitusInkStatus`/`ambitusInkSet` no contrato fiel com recusa
  `no-model` logada (DECISÃO D27) e `onAmbitusPage`/`onAmbitusPageThumb`
  sem produtor com registro logado (D28); dono: fatia da ponte Ambitus;
  visível sim (toggle sem efeito). É a tinta do Ambitus, distinta da
  tinta do leitor deste item.
- [x] Abrir pelo diálogo nativo do SO (B.6, plugin de diálogo do — **fechado por nota, régua fase 1 de 20/12, ver fase-2-diferencas.md**
  - **reaberto 20/12 (auditoria):** falta par fiel×porte do diálogo nativo do SO nos 2 temas (aberto + fechado com Esc, pasta sintética), ou aceite explícito do recorte só-porte.
  Tauri; painel aberto e fechado com Esc na prova). Fecha a DECISÃO
  B.2 nº 1.
- [x] Drop de PDF na janela (B.9): evento de arrastar do Tauri entrega — **fechado por nota, régua fase 1 de 20/12, ver fase-2-diferencas.md**
  - **reaberto 20/12 (auditoria):** falta captura do gesto no lado fiel + par fiel×porte nos 2 temas (arrastar do Finder abre no leitor), ou aceite explícito da prova só-porte.
  o caminho nativo e abre no leitor (provado do Finder ao painel,
  foto e log); fecha a DECISÃO B.2 nº 3.
- [x] Dois painéis de leitura simultâneos como na 1.5.3 (B.2). — **fechado por nota, régua fase 1 de 20/12, ver fase-2-diferencas.md**
  - **reaberto 20/12 (auditoria):** falta captura/medição a 1× (ou aceite explícito da lacuna) + registrar o residual de PDFs de tamanho variável.
  **Diferença aceita pelo Lucas (18/12 13:29):** na linha "A matriz A e …" o destaque da seleção fica até 3 px mais largo (375 × 372 px); o texto
  visível é igual. **Fechado em 18/12:** recaptura no claro depois da altura de linha, com o estado gravado igual nos dois lados e só as diferenças aceitas (estado `dois-leitores`). Ver ESTADO, 18/12.
  **Topo recapturado em 19/12** (app do Lote L `23bf5a19`, claro, PDF de 1000 páginas): a faixa da janela e a linha de 1 px
  em y=64 ficaram iguais às da 1.5.3 nos pontos medidos; `dois-leitores` só com as diferenças já aceitas. Segue `[x]`.

## Chat do tutor e OpenCode (parte chat)

- [x] histórico de conversas/sidechats/activities da 1.5.3 exibido no porte — fechado por `leitor-conversas` (`8502332`, CI `49499163816` x3, Mac verde; fatia mesclada em `summa-nativo/fase-1` em 15/12): lê `conversations/`, `sidechats/` e `activities/` em memória e funde nas listas/lateral/atividades; dados preservados na pasta própria `Summa Nativo` (Decisão A do Duet). Dono: orquestradora (fechado). — **fechado por nota, régua fase 1 de 20/12, ver fase-2-diferencas.md**
  - **reaberto 20/12 (auditoria):** falta par visual fiel×porte, mesma janela, nos 2 temas, do histórico legado nas listas/lateral/atividades + atualizar a redação "funde… atividades" (pós-`74eda511`).
- [x] retomar conversa legada da 1.5.3 — **opencode estabelecido** — dono: porte (fechado). Só `opencode` com descritor nativo `nativeEstablished: true` e `ses_` válido retoma: conversa principal (`retomada-legada`, `3ef1ca2`, CI `49517909387` x3) e chat lateral (`retomada-sidechat-legado`, `83912ef`, CI `49538994632` x3, Mac verde) adotam o `ses_` nas lojas próprias (`tutor-sessoes.json`/`sidechats.json`), garantem a sessão no servidor (`GET` → `POST` mesmo id) e seguem o turno pelo tutor normal; **arquivos legados intocados byte a byte** (SHA-256 nos testes e sonda HTTP real isolada); a 1.5.3 reaberta vê o cache pré-adoção (migração unidirecional, Decisão A do Duet 15/12 05:21 BRT). Limites declarados no ESTADO (retrato > 8 MiB de `tutor-sessoes.json`, turno ponta a ponta no app compilado, retrato inicial = cache do lateral). Conforme decisão do Duet (15/12 09:21 BRT), este `[~]` fecha **só** para opencode estabelecido.
- [x] retomar conversa legada da 1.5.3 — **pi / claude / opencode não estabelecido** — dono: thread (fechado 15/12, Duet 17:25). Pi/claude seguem **somente leitura por paridade** com a fiel (`tutor-bridge-host.cjs:60-62` lança `legacyReadOnly` fora do opencode; `createEngine` do lateral só conhece opencode em `sidechat-host.cjs:95-98`), já batia. **OpenCode não estabelecido retoma** principal e lateral (`resume: record.nativeEstablished` em `opencode-tutor-host.cjs:147,194` + `admitSession` em `opencode-adapter.cjs:193-211`), com `ses_` do descritor ou id cunhado na loja própria (`ses_local_N`/`ses_side_N`), arquivos legados intocados byte a byte (`retomada-legado-restante`: `76fca73`, `2b685f6`, sync `f484864`, CI `49645674984` verde 3 SOs em `1687aa1`, Mac `orq3/suite-retomada-legado-restante-1687aa1.log` verde md5 `b8f0583f9d3fa12de16b8c483a5612cd`, 10/10 56,3 s, atualizador 3/3, reais iguais; 88/88 testes, check 336/337, fidelidade 673). **Transcript importado** (decisão Duet 17:25 — seguir a 1.5.3): a fiel carimba `importedTranscript` ao retomar não estabelecida com mensagens (`tutor-engine-host.cjs:232-235`) e o injeta no prompt (`:243`; `desk-prompts.cjs:161-169,182-185`); o porte carimba na loja própria (nunca no legado) e publica no canal de instruções, provado por teste vermelho→verde (88/88; PUT do canal com a cerca e neutralização). Lacunas herdadas no RESULTADO (retrato > 8 MiB, delivery/marcas de turno, migração unidirecional no lateral; transcript de pacote/handoff em sessão própria fora desta fatia). **Decisão do Lucas (18/12):** a parte **Pi antigo** (sessões `.jsonl` legadas) saiu do porte — leitura/listagem/retomada/handoff cortados e o rótulo `Pi (antigo)` não aparece; **Claude e OpenCode** legados ficam como estão (Claude somente leitura; OpenCode não estabelecido retoma), conforme a nota `fora: cortado pelo Lucas 18/12` abaixo.
- [x] Fatia: streaming markdown + KaTeX inline/bloco nos dois temas.
- [x] Tutor real sobre a casca: ligar/desligar, sessão, streaming (B.3: — **fechado por nota, régua fase 1 de 20/12, ver fase-2-diferencas.md (CI 50694737917 6/6)**
  `connect`/`prompt` reais sobre o fake determinístico nos dois lados;
  B.8 completou sessão/histórico e o SSE inteiro — ver
  `tauri/RESULTADO-B8.md`. O fake segue regra do experimento
  (destino B.3 nº 1, parte chat/produção).
  Desligado (followup R12, DECISÃO D21): `connect`/`newSession`/
  `openSession`/`settings` lançam o texto fiel e `prompt` responde
  `{sent:false}` fiel; par visual do desligado segue da fatia de capturas.
  **`oklab` sai da lista de motivos (Duet 16/12 20:25 BRT, `prova-oklab`):** os pares `oklab` deste item dão a mesma cor efetiva em sRGB 8 bits e alfa (delta 0 por canal; `tauri/RESULTADO-PROVA-OKLAB.md`, `scripts/comparar-cor-efetiva.mjs`) = serialização do motor. Vale só com delta 0; `oklab` futuro com delta ≠ 0 é correção. O item segue `[~]` pelos outros motivos.
  **Baixado para [~] em 14/12 (varredura estrutural):** a classificação marcou esta tela como layout real (caixas >1 px diferentes da fiel nos dois temas — ver `RESULTADO-CLASSIFICA-CAIXA.md`); volta a [x] só quando a fatia de correção correspondente passar no par travado. Dono: thread.
  **Fatia `tutor-real-tela-inteira` (15/12, `cf55a00`; mesclada em `e8cbd94` com OK Duet 03:21; item segue `[~]`):** 24 pares (3 estados × 2 temas) recapturados; estado desligado caiu de 27 para 2 falhas/tema (placeholder + `oklab`, motor); com turno, lado 146/78 e mesa 95/87 dominados por internos KaTeX/código — **ficam `[~]` até prova de que são só bordas de glifo com as mesmas caixas de parágrafo (critério do Lucas), não são diferença aceita**. **Lacunas reais de paridade (não motor):** na mesa faltam **hora + botão copiar** no porte e **bolha do usuário +92 px** (hipótese: fecho do stream no tradutor) — fatia **`tutor-mesa-correcao`** entregue local (`ad1d875`/`69d9e64`, aguardando sync/CI/Mac/MARCO): alega que hora/copiar existiam no DOM e os +92 px eram `contain-intrinsic-size:auto 160px` do WebKit; 79 ESTILO/tema de KaTeX/código com 89/89 caixas de bloco iguais. **NÃO aceito ainda (Duet 03:21):** os 79 ESTILO/tema **não viram diferença aceita** só com 89/89 caixas de bloco; para o critério do Lucas faltam **as mesmas caixas de linha/texto e as mesmas quebras de linha dentro de cada bloco KaTeX/código + prova de que o pixel diff fica só em bordas de glifo nos dois temas**. E hora/copiar/bolha precisam ser provados no produto com o **mesmo gesto travado nos dois motores** (comando + dumps no MARCO), não só num estado de captura ajustado. Até isso, item 3 segue `[~]`.
  **Duet 04:21:** a prova complementar local (`daffa13`: caixas de linha/texto e quebras de KaTeX/código + pixel diff) foi aceita como honesta, e o par antes×depois/gesto (mouseMoved CDP × CGEvent moveabs no centro da resposta, bolha na vista e volta ao fundo) foi aceito para hora/copiar/bolha; mas os **79 ESTILO/tema e o bloco de código seguem `[~]`**, NÃO viram diferença aceita: há deslocamento de layout (borda do `pre` 1 px acima, caixa `[813,357,364,72]` × `[813,356,364,71]`) e caixa de texto diferente (`const` 45 × 47 px, empurrando tokens +2 px). Próximo passo provável: comparar a fonte monoespaçada resolvida nos dois motores (`computed font-family`, fonte efetiva, `line-height`, padding do `pre`) para ver se é fallback diferente e corrigível. Branch `t3/tutor-mesa-correcao` em `c716cb9` (sync com fase-1 `6c03ba2`, conflitos unidos: shim-boot com as duas sondas `sondaMesa`/`sondarProvaMesaCorrecao` e helpers únicos, casca regenerada `sha256-eZcT5I2vm7+awFzmzE6n9qDgnBXBU+U9m/nw9edW9Fw=` 3×, whitelist Rust com os 3 modos, 8 guardas combinadas); CI branch `49744499764` verde 3 SOs; Mac `orq3/suite-tutor-mesa-correcao-c716cb9.log` verde md5 `aa5f7d7fb16c459aa28fadbff79e0f30`, janela 10/10 55,7 s, atualizador 4/4, reais 3283 iguais; gates locais `npm test` 952/0/3, check 356, fidelidade 673. Aguarda OK do Duet (orquestradora 5).
  **Fatia `tutor-pre-mono` (16/12, mesclada em `6364fb7` com OK Duet 12:25; item segue `[~]`):** no WebKit (darwin/linux, gate `plataformaUsaCorrecoesWebKit`; nada inserido em win32) a face IBM Plex Mono 600 usa o arquivo Medium e `.message [data-hl="kw"]` ganha `-webkit-text-stroke:0.5px currentColor`; `pre` com `font-family:var(--font-mono);line-height:23.75px`. Medido no macOS: tinta do `const` fiel 757,0 px² / traço 4,369 px × porte 758,2 / 4,400, avanço 45 px igual; estrutural 72/72 por tema (71 MathML oculto + 1 `oklab`); pixel 0 forte fora de glifo. **Novo `[~]` com dono porte/orquestradora:** o negrito sintético no WebKitGTK (Linux) e o WebView2 (Windows) não foram medidos de verdade, só pelo teste do gate; o resíduo KaTeX ≤0,45 px e a regra de stroke aguardam decisão do Duet pela regra 1 (09:13).
  **Decisão do Duet 19/12 (`tutor-medicao-dossie`):** D1=(a) ratificado — aceite macOS de 13:25 confirmado (stroke 0,5 px e line-height derivado dentro do gate WebKit; condições cumpridas); 79 falhas/tema eram 30 CAIXA + 49 ESTILO, agora 72/tema (71 MathML oculto + 1 `oklab`; 1450 px fracos/tema, 0 forte fora de glifo; KaTeX ≤0,45 px). O único `oklab` restante é o botão do composer `button:nth-of-type(3)` (`background-color`): os valores computados diferem só na serialização — RGB efetivo idêntico nos dois temas (claro `rgb(48,48,48)`, escuro `rgb(230,230,230)`, alfa 28,05/255, deltas 0 por canal/alfa; `scripts/comparar-cor-efetiva.mjs`), classe `serializacao`; não é mudança de cor. D3=(a) mantém stroke/KaTeX. **D2(a) NÃO aceito pelo Duet:** Windows/WebView2 (Chromium sem override) fica como está, mas Linux/WebKitGTK não pode ficar sem medir; **D2(b)** — fatia própria de medição Linux WebKitGTK reutilizando o job Xvfb `dois-monitores-linux`, primeiro trazendo diff do workflow/script e custo como DECISÃO sem push — em preparação (próxima vaga). Item 10 segue `[~]` até essa medição/fechamento; primeira captura macOS dos estados novos (`tutor-real-recaptura`) aprovada.
  **Diferença aceita pelo Lucas (19/12 15:13), só no Linux/WebKitGTK:** as 7 fórmulas em bloco e as 2 inline podem se deslocar até 5,3413 px para o lado e 0,6484 px na vertical (Δh até 0,5078 px), com texto e quebras iguais (run 50514556964, `d863fa4d`).
  **Atualização 19/12 (`528498c2` + `7fea6fcd`, fiel 1.5.3 Linux real no run `50544754706`):** `528498c2` ajustou o `pre` Linux para `71,5 px` (saiu de −2,5 para −1 px contra a fiel Linux real, que mede `pre = 72,5 px` e `codeblock = 103,5 px`); `7fea6fcd` levou ao gate manual `medir_tutor_linux=true` a captura da fiel 1.5.3 Linux real no mesmo run (`chrome-sandbox` com `chown root:root` + `chmod 4755`, sandbox ligado). Contra a fiel Linux real (`50544754706`), o **KaTeX Linux** deu `Δx = 5.356934 px` (folha `5.585938 px`), `Δy = 0.40625 px`, `Δh = 0 px`, `Δw = 0.5625 px` excl. `b4`, 7/7 blocos, `linhas [1,1,1,1,1,1,1]`, `textoIgual=true`, `tokensQuantidadeIgual=true`, `tokensTextoIgual=true` nos 2 temas — **aceito pelo Duet (19/12 19:2x)** pela regra de saída do Lucas (15:56) e registrado em `orq5/fase-2-diferencas.md` (`b4 Δw +10 px` fica **fora**, é scrollbar overlay). A altura de linha do `pre` (`71,5 × 72,5 px`, slice `t3/tutor-linux-pre-lh-725` `0a27a654` na fila) e a scrollbar overlay (`+10/+11 px`, dossiê `6291b9be`) seguem na fase 1; o item segue `[~]`.
  **Atualização 20/12 (`926b30c3`, Opção A scrollbar Linux):** a reserva horizontal passou a bater com a fiel Linux (`#messages` sem rolagem `366×366`, `pre` com rolagem `354×354`, Δ=0 nos 2 temas; artefato `orq5/opcao-a-d06a31c1-50639016634/`). A diferença de quebra/deslocamento `21 px` de `katex[3]` segue aceita/registrada para fase 2 (`orq5/fase-2-diferencas.md` nº 5). O item permanece `[~]` porque a altura do `pre` Linux segue `71,5 × 72,5 px` e `t3/tutor-linux-pre-lh-725` (`0a27a654`) não está no topo `bb37bc05`.

- [x] Host OpenCode (processo, providers/modelos, cancelamento)
  **`display: flow-root × -webkit-box` aceita pelo Duet (19/12, Lote Q `1ebebfc1`):** em `opencode-popover` (recaptura `orq5/recaptura-lote-q-harness/`; reproduzida em `orq5/recaptura-08712522/` com 0 falhas/82 avisos estritos por tema), 81 ocorrências/tema são só serialização de motor com **0 CAIXA/TEXTO/FALTA/SOBRA nos 2 temas**; a 82ª falha/tema é `background-color` `oklab` com delta 0/0/0/0 sRGB 8 bits e alfa (claro `rgb(224,80,138) α=0.16`, escuro `rgb(219,39,119) α=0.16`, `classe: "serializacao"` via `compararCorEfetiva`). Se `display: flow-root × -webkit-box` aparecer em outra tela com caixa diferente, é correção.
  **`oklab` sai da lista de motivos (Duet 16/12 20:25 BRT, `prova-oklab`):** os pares `oklab` deste item dão a mesma cor efetiva em sRGB 8 bits e alfa (delta 0 por canal; `tauri/RESULTADO-PROVA-OKLAB.md`, `scripts/comparar-cor-efetiva.mjs`) = serialização do motor. Vale só com delta 0; `oklab` futuro com delta ≠ 0 é correção. O item segue `[~]` pelos outros motivos.
  **Catálogo de modelos diverge (Duet 16/12 10:22 → resolvido no código em 19/12; `[~]` só por aceite do Duet das capturas já existentes + scrollbar Linux):** `item11-catalogo-92-126` (19/12) confirmou que os 3 pontos antigos já estão corrigidos no HEAD: (a) catálogo `92×126` (`opencode-catalogo` `d9f23e9f`, r1–r4; prova pareada `124=124` no `connect` e `90=90` no `settings`, 0 divergências por chave e 7/7 aceites/recusas; `RESULTADO-OPENCODE-CATALOGO.md`); (b) título/sufixo da sessão (`"Sessão de…"` × `"Conversa 1"`, `"Plano · agora…"`: `rotuloDaSessao`/`rotuloDataHoraTutor` e `semearPlanoSeVazio`/`planoSemeado` ausentes de `casca-real/*.mjs`); (c) 636 CAIXA fora da vista do popover de modelos (`opencode-popover-rolagem` `99c9c92f`, r1–r4; `modelos-rolagem-shim.mjs`, 0 CAIXA nas 10 posições em macOS/`win32`; `RESULTADO-OPENCODE-POPOVER-ROLAGEM.md`). **Dossiê 19/12 (`host-opencode-dossie`, OK Duet 12:2x):** 8/8 branches legadas (`pasta-por-conversa`, `mcp-tinta-pasta-fiel`, `tinta-sessao-fiel`, `mcp-config-fiel`, `descritor-conversa-fiel`, `descritor-lateral-fiel`, `cadernos-modo-teste`, `cadernos-modo-teste-limpo`) **arquivadas** (zero código faltante; mantidas no `origin`, nada apagado). **Capturas finais já existem em artefatos `orq5/` (fora do repo; feitas em bases anteriores ao topo atual):** `orq5/rodada-unica-225404e0/capturas-prova-altura-linha/opencode-chip-{claro,escuro}-estrutural.txt` e `opencode-provedores-{claro,escuro}-estrutural.txt` → **0 falhas/0 avisos**; `orq5/capturas-lote-m-ea239543/capturas-prova-altura-linha/opencode-provedores-conectado-{claro,escuro}-estrutural.txt` → **0/0**; `orq5/recaptura-08712522/capturas-prova-altura-linha/opencode-popover-{claro,escuro}-estrutural.txt` → **0 falhas/82 avisos de métrica estritos** por tema (serialização do motor já aceita: `display: flow-root × -webkit-box` e `oklab` delta 0, `ESTADO.md:6178`; ver linha 296). A scrollbar overlay no Linux segue registrada para fase 2 (`orq5/fase-2-diferencas.md` nº 4; dossiê `GTK_OVERLAY_SCROLLING=0` em `t3/scrollbar-classica-linux-dossie` `6291b9be`; medição `19296505`/run `50544683337`). **Item segue `[~]` aguardando aceite do Duet (sem flip):** se o Duet exigir captura no topo exato, repetir as 4 telas × 2 temas; as lacunas menores antigas (detecção de resposta no DOM da fiel sob contenção; catálogo vivo sem dump JSON) seguem registradas como limites de harness/prova (decisão do Duet se bastam como nota).
  **Atualização 20/12 (`926b30c3`, Opção A scrollbar Linux):** `.model-list` medida `294×294` (Δ=0) em 5 posições e nos 2 temas, pelo artefato `orq5/opcao-a-d06a31c1-50639016634/`; a barra overlay visual segue registrada para fase 2 (`orq5/fase-2-diferencas.md` nº 4). O item permanece `[~]` aguardando aceite do Duet das capturas finais existentes (linha 298); esta nota só fecha a parte de largura/scrollbar.
  **Baixado para [~] em 14/12; provado com o OpenCode real em 15/12
  (`opencode-real` `493ad01` + `opencode-paridade` `f7db347`, mesclados
  na fase-1; CI branch `49696146356` verde 3 SOs, Mac
  `e849837914ee9e57d35b942cc1b499c6` verde, atalho fase-1 `49701026565`
  leve):** o porte sobe o `opencode serve` real como a 1.5.3 (login do
  Lucas em cópia isolada, `opencode-go/muse-ember-1.1-free` grátis com
  custo zero provado, dois lados × dois temas, dois turnos “ok” após
  reabrir; cópia apagada e `auth.json` real intacto). Correções de
  paridade da `opencode-paridade`: (a) catálogo do `connect` sem o grátis
  do Zen como a fiel (`opencode-host.cjs:146`; `freemodels.core.js:124,254,270`;
  `keepFree` em `tutor-fake.mjs:177`/`shim-boot.mjs:4940`; seletor/settings/
  retomada completos, connect lista 126 modelos em 4 provedores sem Zen);
  (b) provedores curados `openai`/`xai` + demais conectados via
  `acquireAuth` (`opencode-providers-state.mjs:19,216`;
  `opencode-serve-owner.cjs:371`; `provedores-shim.mjs:357`); (c) título
  `Summa` sem "(fake B.3)" (`opencode-adapter.cjs:204`;
  `shim-boot.mjs:651`) e chip resolve o nome real após aquecer o catálogo
  (`lerCatalogoTutor` espera até 8×1 s; teste vermelho→verde).
  **Por que segue `[~]` (Duet 23:25):** há fotos e prova de comportamento,
  mas **falta par estrutural travado fiel×porte nos dois temas
  (connect/lista de provedores/chip) com 0 CAIXA >1 px** — esse par
  estrutural entra na fila (`opencode-paridade-estrutural`); o item 4 vira
  `[x]` só quando ele fechar.
  **Lacunas menores registradas (Duet 23:25):** (1) detecção de resposta
  no DOM da fiel expira sob contenção (harness de prova); (2) catálogo
  vivo do porte não é despejado em JSON (prova por comportamento/API, sem
  dump comparável).
  Histórico (B.3: transporte HTTP/SSE loopback no Rust + tradução no shim;
  B.8 pôs a reconexão do SSE e a ponte MCP `mesa` no Rust e exercitou o
  cancelamento/interrupção em GUI dos dois lados. Cofre de chave real na
  B.6 — Keychain por FFI, provado por teste real. Rust A3 acrescenta
  Secret Service no Linux e Credential Manager no Windows (prova de campo
  do Windows pendente, abaixo); o fluxo de gravação pela tela de
  provedores segue via login do serve).
  **Fechado em 21/12 pela regra de saída nº 2 (até 2 px):** recaptura no topo
  `82e622fe` (`orq5/onda2-capturas-l295.md`): chip, provedores e provedores
  conectados com 0 falhas e 0 avisos nos 2 temas. No popover de modelos com
  barra overlay, as 604 caixas diferentes têm no máximo 2 px de largura ou
  posição (linha 306 × 304), altura igual e nenhum texto, atributo ou elemento
  diferente; os 71 `display` são a serialização já aceita acima. A causa é a
  compensação de 4 px feita para a barra clássica
  (`orq5/diag-l295-popover-overlay.md`); corrigir fica em
  `orq5/fase-2-diferencas.md`.
- [x] `err.opencode.notEncrypted` no cofre do porte: a 1.5.3 tem o caso de blob cifrado inválido/contendo a chave em claro (`desk/opencode-key-store.cjs:107-110`, chave crua no log `\uE000err.opencode.notEncrypted`); no porte o cofre do SO grava direto e `opencode-key.salva` é vazio, então o caminho não existe de ponta a ponta (a chave está mapeada no shim, `provedores-shim.mjs:71-73`, e no `cofre.rs`). Dono: thread/verificação do porte; fechado como diferença aceita (nota abaixo).
    **Nota 2026-12-19 (fatia notencrypted-pin; decisão do Duet 19/12):**
    **diferença aceita** — só a linha do `desk.log` `chave não guardada:
    \uE000err.opencode.notEncrypted` num guarda defensivo que o cofre do SO não
    alcança: o porte grava a chave direto no cofre do sistema, sem blob/cifra
    em disco (`cofre.rs:318-361`; outcomes só `ok`/`badKey`/`vaultUnavailable`),
    e a UI mostra o mesmo `freeModels.save.noVault` dos dois lados
    (`desk/opencode-host.cjs:204` × `provedores-shim.mjs:261-265`). O mapa
    `notEncrypted` do shim (`provedores-shim.mjs:70-74`), a linha crua
    `chave não guardada: <código>` e o retorno `noVault` para qualquer
    outcome ≠ `ok` (inclusive `notEncrypted`) ficam fixados por teste só de
    teste em `tests/casca-logs-provedores.test.mjs`, nos dois idiomas
    (`tauri/RESULTADO-NOTENCRYPTED-PIN.md`). **Fechado em 19/12 no Lote F
    (`12ed202f`):** Duet 08:2x aceitou a diferença acima e o flip para `[x]`
    após o merge; nenhum steer de line-height/candidatos bloqueia (não é
    tela/captura; ausente de `orq5/candidatos-corte.md`)
    (`RESULTADO-NOTENCRYPTED-DOSSIE.md`, `9f9fe013`).
- [x] Streaming ao vivo, markdown, KaTeX inline/bloco, estado da — **fechado por nota, régua fase 1 de 20/12, ver fase-2-diferencas.md**
  - **reaberto 20/12 (auditoria):** falta par pós-B.8, mesma janela/tamanho e mesmo enquadramento, nos 2 temas, mostrando a coluna (sessão, chip, "pensando", Parar) igual.
  conexão sem o erro `r.models` e coluna do tutor (sessão, chip,
  "pensando", Parar) iguais à 1.5.3 nos pares `par-b3-*` (B.3).
- [x] Compactação manual da conversa com resumo entrando na conversa
  (B.8, por SSE; automática fora). Cartões de revisão/study cards e
  análise de imagem fora desta etapa.
- [x] Anexos do envio (refs/contexto do PDF já aberto e imagens
  no payload), citações de PDF, peças/perguntas ao tutor (B.8).
  - [x] `attachChatPDF` (anexar PDF novo pela bandeja do chat): par fiel × porte nos dois temas (`capturas-prova-b11attach/`, 2382×1526, chip `aula-sintetica.pdf · 3 páginas`), virado no merge da fatia de capturas attach (2026-12-12):
    fatia R4 entregue (método real no shim + host Rust de
    validar/conceder/autorizar por sessão + reautorização no envio +
    `exact` no ler do tutor; prova em `tauri/RESULTADO-B11-R4.md`).
    O par 1.5.3 × porte do gesto de anexar (R14) foi provado no merge
    da fatia de capturas attach, que virou esta caixa para `[x]`.
    **Nota 2026-12-12 (fatia B.11 capturas attach):** o par existe e
    sustentou a virada no merge —
    `tauri/RESULTADO-B11-CAPTURAS-ATTACH.md`, fotos
    `tauri/capturas-prova-b11attach/{153,tauri}-{claro,escuro}-attach.png`
    (2382×1526 nos dois lados e temas, chip `aula-sintetica.pdf ·
    3 páginas` visível no composer dos dois lados; o par de imagem
    sintética da bandeja, gesto opcional, também fotografado nos
    mesmos moldes).
    **Nota 2026-12-12 (revisão dos merges R3+attach, achado P2-5;
    `tauri/RESULTADO-B11-R3-REVISOR-FIXES.md`):** o texto residual que
    ainda negava a virada sob o `[x]` foi removido; nenhuma caixa
    mudou nesta nota.
  - [x] Foto por celular (`phoneStart`/`phoneStop`/`phoneStatus` + — **fechado por nota, régua fase 1 de 20/12, ver fase-2-diferencas.md**
    `onPhoneEvent`): real no porte (DECISÃO D23, `tauri/RESULTADO-B11-PHONE.md`):
    os métodos chamam `casca_phone_start/stop/status` do Rust, cujo servidor
    HTTP na rede local (`src-tauri/src/phone.rs`) serve a página do QR e recebe
    as fotos (`POST /<token>/photo`); o `phone-event` chega ao `onPhoneEvent`
    do renderer byte-fiel. `phoneStatus` é morto na 1.5.3 (sem chamador) e
    devolve o snapshot desligado fiel. Par estrutural travado
    (`tauri/RESULTADO-PHONE-PAR-ESTRUTURAL.md`, mesclado em `b3c4980`): página
    do celular 31/31, 0 falhas, 0 pixel diferente nos dois temas (CSP da
    página = `deCsp` da fiel); popover do QR 11/11 com 1 CAIXA/tema, aceita pelo
    Duet em 16/12 15:49 como diferença de motor só no macOS (critério 09:13;
    mesma fonte resolvida, line-height 15,95 px e padding iguais, cascata
    1,05 px; `tauri/RESULTADO-PHONE-SONDA-FONTE.md`). Segue `[~]` até a revisão
    visual do lote pelo Duet; lacunas: só macOS, só o estado `waiting`
    (`received`/`stopped`/`expired`/`error` sem par), uma medição por lado.
    **Nota 2026-12-19 (fatia phone-estados-recaptura):** o par do estado
    `stopped` ficou pronto no runner das telas (`phone-stopped`, claro/escuro;
    `tauri/RESULTADO-PHONE-ESTADOS-RECAPTURA.md`), com validadores dos seis
    estados; `received`/`seen`/`expired` seguem sem par no porte (URL/token só
    na sonda `phonepare`, que despeja o `waiting` antes do POST/GET; a
    ociosidade de 600 s passa do teto de 240 s da `estrutura`) e `error` sem
    par na fiel (`DESK_TEST=1` nasce com a janela oculta). Caixa segue `[~]`.
    Dono: porte/orquestradora.
    **Nota 2026-12-19 (fatia phone-estados-sonda):** o par `phonepar` passou a
    cobrir também `seen`, `received` e `error` (loopback/TEST-NET-1 nas
    costuras existentes, segundo despejo e `win.show()` da janela fiel pelo
    inspector; `tauri/RESULTADO-PHONE-ESTADOS-SONDA.md`); `expired` segue sem
    par no porte (600 s). Captura/comparador finais ficam com a orquestradora;
    caixa segue `[~]`.
- [x] Biblioteca de conversas, retomar, exportar conversa (B.8;
  exportar já real na B.3). Fechado pela fatia R2 da revisão
  geral B.11 (`RESULTADO-B11-R2.md`): os três métodos reais sobre
  a loja do tutor + índice livre, rótulos em `chat-library.json`;
  par 2382×1526 nos dois temas exercitando o diálogo
  (`capturas-prova-b11r2/{153,tauri}-{claro,escuro}-biblioteca.png`),
  conferido fileira a fileira — o fundo fora do diálogo é o
  sintético conhecido do porte (selos da barra, título da sessão).
  **Revertido de `[x]` para `[~]` por ordem do Duet (03:21 BRT):**
  a revisão da biblioteca derrubou o P0 do `exportChat` (o `[x]` de
  exportar conversa não se sustentava). A correção `exportChat`
  (`9f24987`) já mesclou (`833b533`) e o par GUI do diálogo de
  salvar foi capturado nos dois temas (fatia
  `RESULTADO-B11-CAPTURAS-PORTE.md` §2): painel idêntico, arquivo
  gravado e toast conferem — mas a pasta sugerida no Where diverge
  (`exported` no porte × `Summa` no fiel), divergência de produto,
  por isso o item NÃO volta a `[x]` aqui; o orquestrador julga no
  merge.
  - Nota `exportChat` (fatia B11-exportchat): a afirmação "exportar já
    real na B.3" não se sustentava — o método do porte gravava via
    `casca_estudo_gravar` e sempre lançava, sem exportar nada (P0 da
    revisão da área de biblioteca). Corrigido nesta fatia: corpo e nome
    datados fiéis + comando dedicado `casca_exportar_chat` com o diálogo
    de salvar do Tauri (`tauri/RESULTADO-B11-EXPORTCHAT.md`). A prova é
    por teste e cobre o caminho inteiro que o renderer chama
    (`window.desk.exportChat()` → comando de escrita): 7/7 em
    `tauri/tests/casca-b11-exportchat.test.mjs` (fábrica, `window.desk`
    e bloco embutido; gravou/cancelou/inexistente/tutor desligado) +
    escrita atômica em cargo test (`estudo.rs`). O painel nativo de
    salvar e a revelação no Finder não foram exercitados em GUI — lado
    GUI pendente com a suíte completa; o orquestrador decide a caixa no
    merge.
  - Nota par GUI (fatia capturas-porte, `RESULTADO-B11-CAPTURAS-PORTE.md`
    §2): o painel nativo de salvar foi exercitado em GUI nos dois temas
    (diálogo fotografado, arquivo `.md` gravado no vault sintético e
    toast visível); o par fiel×porte do mesmo tamanho diverge só na
    pasta Where (`exported` × `Summa`) e em duas sobras de semente na
    barra da mesa do porte — caixa mantida `[~]`, ver DECISÃO nº 1 do
    RESULTADO da fatia.
  - Nota repreparo 2 (capturas-porte, 12/12/2026, sobre `d6a2642`):
    transplante dos 9 commits da prep (`b0994b1`, base `e74e13e`) com união
    base+fatia (allowlist `minipend`/`quadropend` ao fim ao lado de
    `fimpar`/`histpar`/`notaguard`/`notapar`; `casca.html` regenerado pelo
    gerador; PNGs blob-idênticos, sem recaptura). Nenhuma caixa virada
    aqui — detalhes, mapa e números em
    `tauri/RESULTADO-B11-CAPTURAS-PORTE-REPREP2.md`.
  - Nota `exportChat` (fatia B11-export-where, 2026-12-12): corrigida a
    divergência nº 1 das capturas-porte — a pasta inicial do
    save-dialog agora espelha a fiel (`<vault>/Summa` com cofre
    existente, senão `<casca>/exported`; `chat-export-host.cjs:69` ×
    `janela.rs:940`) e a semente do harness nasce de mesa limpa
    equivalente à fiel (`semente-mesa-limpa.mjs`). Par GUI recapturado
    nos dois temas em 2382×1526 com `Where: Summa` e barra da mesa
    limpa dos dois lados, conferido olhando
    (`tauri/RESULTADO-B11-EXPORT-WHERE.md`); suíte da fatia verde
    (npm 525/525, cargo 147 passed, verify:fidelidade 673). A caixa
    segue `[~]` nesta fatia; `[x]` só no merge. Merge do
    orquestrador (2026-12-12): par GUI do diálogo de salvar nos
    dois temas em 2382×1526 com `Where: Summa` dos dois lados,
    toast e arquivo gravado em `vault/Summa` no porte, mesa limpa
    dos dois lados (artefato de enquadramento: faixa do Dock na
    borda das fotos do painel nativo do porte, janela separada do
    SO — conteúdo do diálogo igual); item vira `[x]`.
  Desligado (followup R12, DECISÃO D21): `conversations` lê a lista local
  fiel (vazia sem loja) e `exportChat` recusa com o `recordMissing` fiel.
  Nota de 2026-12-12 (repreparo 2 da biblioteca-restante sobre
  `d6a2642` — `tauri/RESULTADO-B11-BIBLIOTECA-REPREP2.md`;
  revisão da área, achados P1-7/P2-8/P2-9/P2-10/P2-11
  reconferidos na base): `conversations()`
  e `openSession` passaram a respeitar o escopo da mesa (conversa da
  outra mesa não lista nem abre), `newSession` recusa motor invisível
  nomeando o valor, `chat-library.json` simbólico recusa com erro
  nomeado no Rust (nunca segue o alvo) e a prévia/quadro aberto da conversa livre
  voltam no índice e no payload — provas em
  `tests/casca-b11-biblioteca-restante.test.mjs` (BIB-P1-7, BIB-P2-8,
  BIB-P2-9, BIB-P2-11) e no teste Rust
  `chat_library_simbolica_recusa`. Caixa inalterada nesta fatia.
- [x] Modo livre e modelos gratuitos (free-*): marca completa com
  - **fechado 20/12 (OK Duet pos 4348):** código de `fix-473` (`t3/fix-473-tutor-material`) entrou em `Trem 1 @ 05fa0ad6` (`origin/summa-nativo/fase-1`), com CI `50685429763` 6/6 `success`, instaladores `50685429759` 3/3 `success` e `orq5/suite-trem1-05fa0ad6.log` `### SUITE OK` (`janela` 17/17, `atualizador` 4/4, `reais` intactos).
  - **reaberto 20/12 (auditoria; fix 473, branch `t3/fix-473-tutor-material`):** produtor de `onTutorMaterial` implementado no porte (`shim-boot`/`tutor-material-shim.mjs`/`material-conferir.mjs`: `criar_pdf` → `pdf-create` → `checkMaterial` → rascunho Livre/matéria → evento; prova em `tests/casca-b11-tutor-material.test.mjs`) e nota contraditória de D2/D3 atualizada abaixo; caixa segue `[~]` até a revisão/merge do orquestrador.
  política/cauda (B.8).
  Followup R12: `onTutorMaterial` sem produtor, registro logado (DECISÃO
  D30, dono: fatia do material PDF da Livre, adjacente à fatia 19 D2/D3);
  visível sim. O `quadroOpenFromCourse` (D26) já é real na mainline pela
  R9 (`quadro-abrir-shim.mjs`) — no rebase da S1 vale o real, nunca o stub.
  Nota de 2026-12-12 (repreparo 2 da biblioteca-restante sobre
  `d6a2642`, P1-3):
  soltar PDF sobre a mesa Livre passou a importar como material
  gerenciado da sessão, focando no painel pedido e devolvendo o
  `initialData` (o ramo fiel do `open-dropped-pdf`), com recusa
  nomeada de painel inválido — prova BIB-P1-3 em
  `tests/casca-b11-biblioteca-restante.test.mjs` (fábrica + boot).
  Caixa inalterada nesta fatia; promoção e PDF de material, então no
  sub-item `[~]` D2/D3 da fatia 19 (ver
  `tauri/RESULTADO-B11-BIBLIOTECA-REPREP2.md`), foram implementados e
  provados na B.11 D2D3 (2026-12-12) e mesclados no sub-item `[x]`
  abaixo (`tauri/RESULTADO-B11-D2D3.md`,
  `tauri/RESULTADO-B11-MEDIABOX-N37.md`,
  `tauri/RESULTADO-B11-F6-MATERIAL-MENU.md`).
- [x] Sidechat e passividade (detecção de inatividade). Dono: — **fechado por nota, régua fase 1 de 20/12, ver fase-2-diferencas.md**
  **Volta a `[~]` (Duet 16/12 20:37 BRT): evidência com semente B.7, recapturar sem semente** — dono plano-lacunas parte 1 (`tauri/RESULTADO-PLANO-SEMENTE.md`, `a65a61aa`, classe B).
  **B.11** (porte normal, revisão do Duet 08:25 UTC) — fatia 5 da
  B.11: janela lateral no Tauri com conversa própria no fake
  determinístico, contexto anexado uma vez e escopo conferido a
  cada envio, rascunhos com teto do núcleo (100000), cartões da
  B.7 escopados na sessão lateral, soltar numa segunda janela
  Tauri dedicada (`mesa-sidechat`, DECISÃO nº 24) com limites
  persistidos e sempre-no-topo pela flag fiel; passividade com
  limite/dispensações espelhados do núcleo Bend e relógio
  injetado nos testes (o aviso sai na 5ª resposta sem tentativa
  com limite 4, medido nos dois lados). Pares 1.5.3 isolada ×
  porte nos dois temas: lateral anexado, lateral solto (foto de
  tela) e aviso de passividade no dock de contexto
  (`tauri/capturas/*b11f5*.png`, conferidas uma a uma;
  `RESULTADO-B11-FATIA5.md` DECISÃOs nº 21–29). Volta a `[~]` pela
  revisão do Duet de 14:25 UTC: falta o chip "OpenCode" no
  cabeçalho do lateral do porte (par a refazer nos dois temas),
  o botão do pino some na janela solta (DECISÃO nº 25; correção
  na fatia seguinte, com par), e faltam o comando de stat do
  `mtime` do `.xopp` (nº 27) e a recusa `roundsLocked` (nº 28).
  Fatia 8 da B.11: chip e pino provados nos dois lados com sondas
  de DOM e pares novos nos dois temas (sementes alinhadas:
  `pdfSplit` 0.5 dos dois lados, cabeçalho do lateral com 400 px;
  o pino segue a flag persistida na janela solta do porte pelo
  shim, com clique real no item "sempre por cima" dos dois lados;
  `tauri/capturas/*b11f8*.png`, `RESULTADO-B11-FATIA8.md`).
  Fatia 10 da B.11: nº 27 fechado — comando Rust de stat somente leitura
  do mtime do `.xopp` (`casca_xopp_mtime`), conjunto `xoppAutorizados` no
  shim-boot nas duas fontes fiéis (estudo restaurado e `#pick-xopp`) e
  `fatosPassividade` async com o valor real; prova nos dois lados (aviso
  na 5ª resposta sem tentativa; com o mtime do `.xopp` sintético avançado
  por manipulação de fixture nomeada, a resposta seguinte não dispara).
  Nº 28 fechado — superfície `roundsLocked`/`recusaRodada` no porte
  (`estudo-shim`, espelho do prompt do tutor e do manager do sidechat
  fiéis, texto `exam.round.noHints` pt/en), sem editar o renderer fiel;
  prova nos dois lados com o mesmo estado travado (toast "Sem dicas até
  você entregar", texto recusado intacto) e caminho destravado após sair
  da rodada. Pares nos dois temas dos dois lados em
  `tauri/capturas-prova-b11f10/*` (16 fotos só da janela, conferidas uma a
  uma) — `RESULTADO-B11-FATIA10.md`. O item virou `[x]` no merge da
  fatia 10 (45 `[x]` / 15 `[~]` / 0 `[ ]` à época) e voltou a `[~]`:
  a revisão somente-leitura do diff (`tauri/REVISAO-B11-FATIA10.md`,
  mesclada em `ccca532`) achou 4 divergências de comportamento —
  B1: a semente de autorização do estudo restaurado é código morto
  na ordem de carga e quem autoriza é a igualdade com o DOM;
  B2: o resultado de cartão (`enviarTextoCartao`) envia ao lateral
  com a rodada travada, onde a fiel recusa; B3: admissão sem
  realpath/exists/extensão, com `xoppPermitido` liberando caminho
  inexistente; B4: conjunto autorizado incompleto e nunca limpo.
  Correção provada na fatia 13 (com testes do portão e do caminho
  do cartão; B2 fechado na fatia 18 com `recusaRodada` nos dois
  caminhos); o item voltou a `[x]` no merge da fatia 13.
  Reconciliação da revisão geral B.11 (R15): o checkbox desta
  linha estava `[~]` enquanto o histórico dizia `[x]`; vale o
  `[x]` da fatia 13, com provas no
  `RESULTADO-B11-FATIA13.md`.
  Desligado (followup R12, DECISÃO D21): `sidechatPrompt` recusa
  `{sent:false,error}` fiel (antes: bolha presa no `undefined`) e
  `sidechatOpen` abre painel vazio logado; o payload local desligado e as
  operações do store desligado seguem para a fatia do lateral desligado.
- [x] `test:proof` no CI com bend instalado (fatia 17, DECISÃO nº 1;
  instalação aprovada pelo Duet em 18:30 UTC): o workflow instala bun
  1.4.2 pinado (`oven-sh/setup-bun`) + checkout de `bendlang/bend` no
  commit pinado da toolchain da 1.5.3 (`9e8d7b79…`) e roda com
  `REQUIRE_BEND=1` nos três SOs (ausência do bend reprova; local segue
  tolerante como o `core/proof.mjs` fiel). No Windows o bend 2.0.39
  quebrava sozinho: `book_load` (`bend2/bend.ts`) extrai o diretório
  cortando o `realpathSync` na última `/`, e no Windows o realpath
  volta com `\` (defeito do bend, não lei caída). Correção na fatia
  bend-CI: patch local pinado de 3 linhas no checkout do bend no CI
  (`summa-nativo/tauri/scripts/provas-bend/bend-windows-path.patch`:
  `path.dirname`+`path.sep`, `path.resolve`, `path.relative` com troca
  de separador), aplicado sem `if` nos três SOs; a tolerância
  `PROVAS_TOLERAR_FALHA` saiu do workflow (fica só no verificador, para
  uso local/manual). Prova: run `48874488718` verde nos três SOs com
  `ALL PROOFS CHECK` também no Windows, com o patch e `REQUIRE_BEND=1`,
  sem tolerância (logs dos três jobs conferidos pelo orquestrador).
  Localmente as provas rodam verdes (`ALL PROOFS CHECK`). Limite
  honesto: os imports do hub do bend seguem quebrados no Windows mesmo
  com o patch (problema upstream), mas as provas não os exercitam.

## GeoGebra (parte GeoGebra)

- [x] Fatia: Suíte web no WKWebView (iframe) nos dois temas.
- [x] Quadro real da casca com os mesmos comandos e atalhos. Comandos
  provados na B.4 (aba, construir A/B/reta pela API, snapshot, restore);
  B.8 pôs o produtor do `onGgbOpen` (tutor abre o GeoGebra pela ponte,
  `ggbTutorRun`); atalhos de menu (`CmdOrCtrl+Shift+G`,
  `onMenuGeogebra`) provados em WKWebView real dos dois lados nos dois
  temas na B.11 fatia 14 (`tauri/RESULTADO-B11-FATIA14.md`,
  `tauri/capturas-prova-b11f14/`): ⌘⇧G real e clique no item de menu
  produzem a bolha com a figura e o prompt ao tutor, como na 1.5.3.
  Pré-condições do Duet (22:22 UTC) antes de qualquer `[x]`: explicar
  os 3,97% de pixels diferentes no export 1418×1168 (onde ficam; se é
  antialias/fonte ou conteúdo), mostrar o par nos dois temas, mostrar
  os testes da semântica `placeWindow` (bounds salvos restaurados,
  deslocamento +20,+20, corte na área útil menos 40, máximo
  1600×1020) e um par de janela na abertura padrão sem bounds salvos
  (não só a 1100×700 forçada).
  Voltou a `[~]` pela revisão do Duet (20:25 UTC): as fotos de janela
  da fatia 14b têm tamanhos lógicos diferentes dos dois lados (porte
  1600×803 × fiel 1192×763) e nenhum item visual fecha `[x]` com par
  de tamanhos diferentes. Dono: fatia janela (mesma janela lógica dos
  dois lados na recaptura). Recaptura da fatia janela
  (`tauri/RESULTADO-B11-FATIA-JANELA.md`, `tauri/capturas-prova-janela/`):
  1100×700 lógicos dos dois lados, ⌘⇧G real e clique de menu nos dois
  temas, bolha e foto de janela por gesto. O item segue `[~]`: as
  precondições do Duet (22:22 UTC) — explicar onde ficam os 3,97% de
  pixels diferentes do export, mostrar os testes da semântica
  placeWindow e um par de abertura padrão sem bounds salvos — estão
  na fatia de evidências em curso.
  Par a 1191×763 **aceito como diferença de motor** (revisão do
  Duet sobre a fatia GeoGebra entre sessões, 2026-12-15): entre
  sessões novas, fiel×fiel 0,000% e porte×porte 0,000% nos dois
  temas; fiel×porte 2,972% nos exports 1600×1294, com heatmap
  (`capturas-prova-janela/diff-sessoes-153-tauri-{claro,
  escuro}.png`) mostrando os diferentes em bordas de glifo/traços
  (84,4% a raio 2 com borda nos dois lados; 0 pixels fortes em
  fundo) e as mesmas quebras/textos dos dois lados e temas. **O
  que de fato existe:** as fileiras 3 e 4 do Álgebra (e a linha
  Entrada) descem 1 pt no porte (separadores em 372/470 px na
  fiel × 370/468 px no porte) por métrica de fonte do motor — não
  é "sem deslocamento de layout" (`tauri/RESULTADO-B11-
  GEOGEBRA-SESSOES.md`). Os dois motivos que mantinham `[~]`
  foram resolvidos na fatia GeoGebra assentamento
  (`tauri/RESULTADO-B11-GEOGEBRA-ASSENTAMENTO.md`), mesclada no
  orquestrador: (a) com a espera de assentamento estável antes
  do `ggbShot` nos dois scripts de captura, 2 sessões novas por
  lado a 1100×700 nos dois temas deram porte×porte 0 pixels e
  fiel×fiel 0 (escuro) / 6 pixels de borda (claro) — sem deriva
  de sessão em nenhum lado; fiel×porte mantém o mesmo offset
  constante (separadores 372/470 × 370/468) nas 16 comparações,
  ou seja o offset de motor acima, não deriva; (b) o par
  menu×menu foi produzido nos dois temas (fiel 4/4 na primeira
  tentativa; causa provável a temporização do script, 700 →
  1000 ms, com assentamento antes do gesto — sem evidência de
  defeito da 1.5.3). Item `[x]` como diferença de motor aceita
  nos termos acima.
  Link externo do applet (#81, R7 da revisão geral B.11): o clique
  `https:` passa pelo diálogo de confirmação da Mesa e só abre no
  navegador com o "Abrir" (`tauri/RESULTADO-B11-R7.md`); não-`https:` é
  negado sem pedir confirmação, como no `guardPage` fiel. Provado por
  teste real em cadeia (`tauri/tests/casca-b11-r7-linkconfirm.test.mjs`,
  13 testes, suíte 401 verde, fidelidade 673). O par de captura do
  diálogo fiel×porte fica pendente com a fatia de capturas/sonda GUI —
  sem ele, nenhuma caixa muda por esta nota.
- **Nota guarda de rede GGB-05 (sem caixa própria):** a fiel decide em
  `desk/geogebra-host.cjs` — pacote instalado, sessão offline sem rede
  nenhuma; sem pacote, `ggbOnlineAllowed` (`desk/ggb-pack-protocol.cjs`)
  só libera `geogebra.org`/subdomínios, o `file:` do próprio app,
  `data:`/`blob:` e `mesa-ggb:` — e o porte não tinha filtro nenhum (o
  iframe divide a janela do WKWebView, sem `webRequest` por iframe). A
  guarda equivalente mora no documento do applet (`public/ggb.html`,
  antes do `deployggb.js`): fetch/XHR/WebSocket/EventSource/Worker/
  imagem/beacon consultam o mesmo predicado nos dois modos, e a recusa
  volta pela ponte ao log fiel `rede recusada no GeoGebra
  online|offline: …` (teto de 5 por documento, como o host). Predicado
  canônico em Rust (`src-tauri/src/ggb.rs`, a matriz do
  `ggb-online-filter.test.mjs` fiel mais o symlink) e prova em
  `tauri/tests/casca-ggb05-rede.test.mjs` (5 testes; suíte 534 verde,
  fidelidade 673 — detalhes e limites em
  `tauri/RESULTADO-B11-GGB05.md`). Subresource de elemento
  (`<script>`/`<link>` criado pelo applet) não é interceptável em JS;
  sem sonda em WKWebView nesta fatia, nenhuma caixa muda por esta nota.
- [x] PB offline `mesa-ggb://` e snapshot/figuras (mesmo regime da 1.5.3).
  Offline e snapshot provados na B.4 nos dois modos; figuras via
  `ggbShot` provadas em WKWebView real dos dois lados na B.11 fatia 14
  (imagem da figura A/B/reta medida dentro do WKWebView no porte e
  auditada no PNG da bolha na 1.5.3, nos dois temas). Fatia 14B
  (`tauri/RESULTADO-B11-FATIA14B-CAPTURAS.md`): foto de janela própria
  por gesto dos dois lados nos dois temas (8 MD5 distintos) e PNG da
  bolha do porte salvo e comparado byte a byte com o da fiel — os
  exports **diferem por enquadramento** (porte 1692×1370 só o gráfico,
  `e008fda9…`; fiel 1602×1294 vista inteira com painel Álgebra,
  `a95cdb1a…`), a decisão B.4 nº 2. DECISÃO nº 6 **não aceita** pelo
  Duet (20:25 UTC): o porte tem de exportar a vista inteira do applet
  como a 1.5.3 (painel Álgebra, mesmo enquadramento e eixo x) — dono
  fatia de produto do enquadramento, com comparação byte a byte ou
  par nos dois temas. O item volta a `[~]` também pelo par de
  tamanhos lógicos diferentes da fatia 14b. Feito na fatia janela
  (`tauri/RESULTADO-B11-FATIA-JANELA.md`): o porte exporta a vista
  inteira do applet (captura da própria janela em Rust recortada no
  retângulo CSS do iframe, com compensação de 32pt da faixa superior
  medida na captura); a 1100×700 lógicos dos dois lados, as bolhas
  têm as mesmas dimensões 1418×1168 e o mesmo enquadramento nos dois
  temas e gestos (MD5 iguais dentro de cada lado; entre lados os
  bytes diferem — RGBA/ImageIO no porte × RGB/Chromium na fiel —
  com 96,03% dos pixels idênticos e deslocamento zero). Fora do
  macOS a captura da vista cai para o canvas como antes. O item
  segue `[~]` pelas mesmas precondições do Duet (22:22 UTC), dono
  fatia de evidências em curso (ver item PB offline acima).
  Determinismo medido na fatia curta (atalho×menu, mesma sessão;
  `tauri/RESULTADO-B11-FATIA-CURTA.md` §2): fiel×fiel 0,000% e
  porte×porte 0,000% nos dois temas; fiel×porte 3,901% (claro) e
  3,975% (escuro) concentrados no terço do painel Álgebra
  (8,2–8,4%). Regeneração entre sessões novas não refeita — o item
  segue `[~]` e B8#9 idem, sem marca nova nesta fatia; dono:
  orquestrador/fatia GeoGebra decide com o par entre sessões.
  Par a 1191×763 aceito como diferença de motor nos termos do
  item acima (fileiras 3/4 do Álgebra e Entrada 1 pt abaixo no
  porte por métrica de fonte do motor; vista inteira exportada
  igual nos dois lados desde a fatia janela). Os dois motivos
  resolvidos na fatia GeoGebra assentamento (espera de
  assentamento nos dois scripts + 2 sessões novas/lado a
  1100×700 sem deriva de sessão; par menu×menu nos dois temas)
  estão detalhados no item acima; item `[x]` como diferença de
  motor aceita nos mesmos termos.
  Followup R12: o par link-confirm mantém o real da R7 (`link-confirm-shim.mjs`);
  `linkConfirmRespond` devolve o `stale` fiel sem job — DECISÃO D25, dono:
  host da janela do GeoGebra na fatia GGB. Corrigido pelo achado D1 da revisão
  da união S1 (a redação anterior dizia stub; o merge mantém o produtor real
  da R7); visível não. `quadroOpenFromCourse` está na nota do modo livre (D26).
  GGB-03 fechado (`tauri/RESULTADO-B11-GGB03-ENQUADRAMENTO.md`): o caminho
  sem permissão e fora do macOS não degrada mais — a captura primária é o
  snapshot da própria webview (macOS `takeSnapshotWithConfiguration`,
  Windows `CapturePreview`, Linux snapshot WebKitGTK + recorte puro),
  ScreenCaptureKit só como reserva com permissão já concedida e canvas só
  se a vista falhar por inteiro. Par fiel × porte do export sem permissão
  nos dois temas a 1100×700 lógicos: 1418×1168 dos dois lados, diff só de
  motor (0,70% claro, 0,73% escuro, tol 0.1), 1 pt Álgebra/Entrada mantido
  como registrado acima; item segue `[x]` com o par de mesmo tamanho.
- Nota pixels 2026-12-12 (fatia B.11 `pixels`, sem virar caixa —
  a marca é do orquestrador; `tauri/RESULTADO-B11-GEOGEBRA-PIXELS.md`):
  onde ficam os ~3,9% diferentes a 1100×700, regenerado nos dois
  lados/temas com isolamento e 2 sessões novas/lado. Cross-lado =
  piso constante 26.858 px fora do painel (1,621%, idêntico em
  todos os pares) + painel 29.956 px com fileira alinhada
  (total assentado 56.814 = 3,430%) até 38.977 px com variante de
  fileira diferente (3,754–3,975%). Intra-lado: fiel×fiel 15.828
  (0,956%), 100% no painel (separadores [0,96,194,372,470] →
  [0,105,212,412,510]); porte×porte 0,000% (mesmo MD5 nas 4
  sessões, variante alta [0,108,218,420,518]). Hipótese de deriva
  de fileira confirmada — é do painel do applet (pack único),
  presente também na fiel. Fortes em fundo = 0 em todos os
  pares/temas; 85% dos diferentes a ≤1 px de traço/glifo;
  overlays conferidos olhando (faixas de fileira no overlay r1,
  ausentes no assentado). Veredito da fatia: diferença de motor
  (rasterização Chromium×WKWebView) + deriva de fileira entre
  sessões, sem conteúdo deslocado. Gesto de menu do porte não
  viável nesta máquina (clique sintético e AXPress não abrem o
  menu — também no T3 Code); fiel menu×atalho = 0 px cobre a
  independência de gesto. Fotos de janela 2200×1400 (1100×700
  @2x), não 2382×1526 (tamanho da fatia de 1191×763).
  13/12: o Duet não aceitou ainda o veredito de motor desta nota
  (o piso constante fora do painel não parece ser só borda de
  glifo); os números da prova foram colados na resposta da
  orquestradora. Até o aceite dele, o item volta a `[~]`, que só
  o Lucas fecha; o aceite volta a `[x]` sem nova captura. Dono:
  Duet/Lucas. (Reverte o "item `[x]` como diferença de motor
  aceita" acima.)
  13/12 11:49 BRT: o Lucas aceitou o veredito (palavras dele:
  “Aceito a diferença”) — os 9.892 px nos traços da grade e dos
  eixos, com delta máximo 3/255, iguais nos dois temas e com
  0 pixels fortes no fundo, contam como diferença de motor
  aceita; o item volta a `[x]` sem nova captura. Registro na
  seção Decisões.

## Conferir (parte Conferir)

- [x] Capturar a janela do Xournal++ e conferir (hosts conferir-*).
  - **reaberto 20/12 (auditoria):** registro sanitizado versionado em `tauri/RESULTADO-XOURNAL-HAIKU-1912.md` e frases velhas limpas; resta a prova de envio real no Windows (decisão/ambiente Duet/Lucas; hoje só captura nativa) — sem flip.
  **Fechado em 19/12 (OK Duet):** envio real com `claude-haiku-5-5` aceito em 19/12 15:53 (imagem sintética transcrita com o código certo; login e configurações iguais antes e depois; registro em `orq5/xournal-Bp-artefatos/RESULTADO-haiku-home-real-1912.md`). **Linux:** a 1.5.3 também não captura janela no Linux (`boot-host.mts:239/244`); o porte `conferir.rs` devolve erro de plataforma igual.
  Captura em Rust (ScreenCaptureKit no macOS, PrintWindow no Windows) e
  anexação à bandeja provadas ao vivo na B.5 nos dois temas e apps
  (botão fixo, popover, ⌘⇧C na janela e global, escolha em Configurações).
  Nota 13/12: fatia `capturar-Windows` mesclada — `PrintWindow` nativo em
  Rust (EnumWindows + PW_RENDERFULLCONTENT, flag fiel), texto e
  disponibilidade fiéis restaurados; prova de campo Windows no desktop
  interativo do Devin em `tauri/RESULTADO-B11-CAPTURAR-WINDOWS.md`.
  **Envio real ponta a ponta (macOS, 16/12):** provado em
  `tauri/RESULTADO-XOURNAL-E2E.md` (Xournal++ 1.3.4 isolado + `opencode serve`
  real com modelos grátis com imagem, claro/escuro, 4 provas); **aceite Haiku
  19/12** transcrito de forma sanitizada em
  `tauri/RESULTADO-XOURNAL-HAIKU-1912.md`. **Pendência (decisão/ambiente
  Duet/Lucas):** prova de envio real no **Windows** (máquina Windows +
  login/provedor real; hoje só há captura nativa PrintWindow); se o Duet
  aceitar macOS e2e + captura nativa Windows, fecha, senão vai para o
  Roteiro do Lucas. O item segue `[~]` aguardando essa decisão/aceite; sem
  flip.
  **Fechado em 21/12 (decisão do Lucas):** aceito com o envio real provado no
  macOS e a captura nativa provada no Windows. O envio real no Windows não foi
  testado: não há máquina Windows disponível.
- **Nota menus-Conferir (revisão menus/i18n P0-1/P1-1/P1-4/P1-7, sem
  caixa própria):** no Windows o item Conferir nasce desabilitado e o
  atalho global não registra (captura Windows ainda sem helper GDI —
  lacuna do [~] Conferir, dono: fatia capturar-Windows futura); no
  macOS item e global seguem como abaixo; a flag `desk.conferir`
  tira item, accelerator de menu e registro do global; o global
  acorda só a janela principal; escolher o programa reconstrói o
  menu com o rótulo novo na hora (`tauri/RESULTADO-B11-MENUS-CONFERIR.md`).
  B.11 Ambitus (ponte no shim + transporte Rust): ver
  `tauri/RESULTADO-B11-AMBITUS.md` — a 1.5.3 tem produtor real (host
  HTTP local + broker); o porte traz broker, rotas, tinta e o ramo do
  Conferir no shim, provados com produtor fake nomeado
  (`tests/casca-b11-ambitus`), e o ouvinte TCP em
  `src-tauri/src/ambitus.rs` (127.0.0.1 efêmera, `ambitus-bridge.json`
  0600), provado com produtor sintético por TCP cru nos testes Rust —
  sem dono transferência; a composição no app lançado e a leitura de
  tinta contra OpenCode real seguem sem prova de campo (limites no
  RESULTADO); caixa segue `[~]` até o merge julgar, sem `[x]` apoiado
  em stub.
  Fatia B.11 Ambitus GUI (composição no app lançado, par fotográfico
  nos dois temas, cliente sintético nomeado de protocolo fiel e app
  Ambitus real exercitado no poll/Conferir; tinta real contra
  OpenCode segue sem prova): ver `tauri/RESULTADO-B11-AMBITUS-GUI.md`
  — três correções do shim achadas pela prova de campo (refresh do
  catálogo de tinta, lista de textos da leitura, CRC do PNG
  achatado); caixa segue `[~]`, sem flip nesta nota.

## Livros, estudo e revisão (parte resto/estudo)

- [x] Aba Livros: estante, leitura, índice de exercícios/figuras
  **Flip para `[x]` (Duet 20/12 03:21 e 06:21 BRT, pós-`dd6f5f00`):** `dd6f5f00` mesclado por ff-only em `summa-nativo/fase-1` (CI `50596397376` `9/9 success` no SHA exato; `suite-lh-21-dba78dad.log` e `suite-lote-harness-65abb3dd.log` ambos `### SUITE OK`), trazendo a exclusão de `.livros-resolver` no modo texto (21 regras `line-height`). `display: flow-root × -webkit-box` em `q:nth-of-type(1)` (caixa `[364, 231, 232, 50]` exata, mesmo texto de 120 ch, CSS byte-idêntico, 0 CAIXA/TEXTO/FALTA/SOBRA nos 2 temas) estendido de `marcas-form` para `marcas` com aceite do Duet; `livros-arxiv/estante/indice/leitura` = **0/0** nos 2 temas.
  **`display: flow-root × -webkit-box` aceita pelo Duet (19/12, Lote Q `1ebebfc1`):** em `marcas-form` (recaptura `orq5/recaptura-lote-q-harness/`), a única falha/tema é `display: fiel=flow-root porte=-webkit-box` em `q:nth-of-type(1)`, aceita só como serialização de motor porque deu **0 CAIXA/TEXTO/FALTA/SOBRA nos 2 temas** (`livros-arxiv/estante/indice/leitura` = **0/0** nos 2 temas). Se aparecer em outra tela com caixa diferente, é correção.
  **Volta a `[~]` (Duet 16/12 20:37 BRT): evidência com semente B.7, recapturar sem semente** — dono plano-lacunas parte 1 (`tauri/RESULTADO-PLANO-SEMENTE.md`, `a65a61aa`, classe B).
  (B.7; livro sintético no isolado, pares
  `tauri/capturas/*-b7-livros-*` recapturados na F3 em 2200×1400 —
  bounds 1100×700 dos dois lados — nos dois temas). **Baixado de
  [x] em 13/12 (revisão do Duet):** o último dígito do placeholder
  do arXiv (`1706.03762`) corta no porte nos dois temas — glifo
  cortado é diferença visível, não diferença de borda. Medido nas
  fotos da F3: mesma caixa CSS do campo dos dois lados (~204px
  CSS); a string ocupa ~192,5px CSS na fiel e ~197px no porte
  (mesma IBM Plex Sans via @font-face, `--fs-sm` 12px) e o
  padding-left de UA do WebKit é ~3px maior — a soma estoura o
  campo e o último dígito some. Dono: orquestradora; correção
  sem tocar o CSS da 1.5.3 (override de padding/letter-spacing
  só no shim) — diagnóstico e plano no ESTADO de 13/12.
  **Correção e volta a [x] (13/12, DECISÃO DO DUET run 82):**
  override `padding-left:4px; letter-spacing:-0.25px` só no shim
  do porte (CSS da 1.5.3 intocado) + par B.7 recapturado nos dois
  temas (`par-livros-{claro,escuro}.png`): a string inteira
  `1706.03762` visível dos dois lados nos dois temas, mesma
  caixa e nenhum outro deslocamento no painel — tinta 188,0 CSS
  na fiel × 180,5 CSS no porte, margens 3,5/3,5 × 3,0/6,5 CSS
  (`RESULTADO-B11-LIVROS-ARXIV.md`).
  **Baixado para [~] em 14/12 (varredura estrutural):** a classificação marcou esta tela como layout real (caixas >1 px diferentes da fiel nos dois temas — ver `RESULTADO-CLASSIFICA-CAIXA.md`); volta a [x] só quando a fatia de correção correspondente passar no par travado. Dono: thread.
  **Perda de dados achada em 14/12 (revisão do `145ff89`):**
  `livrosSalvarLeitura` apaga o ponto mais avançado. O leitor envia só
  `{pagina, passo}`; a 1.5.3 (`leitura-host.cjs`, `salvar`) junta ao
  `leuAte` gravado e o porte volta a página 1. Medido: página 8/passo 3
  vira 1/0 ao salvar na página 5. Afeta também as marcas, que só aceitam
  trecho já lido. **Corrigido em `0956690`** (fila por livro, prova no app
  real e caso do #29). Resta aqui: `livrosCorrigirBlocos` devolve formato
  diferente da 1.5.3 e o layout acima. Dono: thread.
  **Fatia `aba-livros` (15/12; OK do Duet 22:22; mesclada em `a91b4f4`;
  item `[x]`):** `livrosCorrigirBlocos` já mesclado (`4a23ddf`); `aba-livros`
  (`6f394cb`/`c60b396`, sync `a91b4f4`) portou os guardas de livro aberto em `salvar` e
  marcas (`leitura-host.cjs:136-138,168-170`; `marcas-host.mts:67-72,82`
  chama `estado`), com helper único `exigirLivroAberto`
  (`livros-shim.mjs`), teste vermelho→verde (82+34 adjacentes), mesmo erro
  `livros: livro não aberto` antes de ler/validar; fila/`leuAte`
  preservados. Estante recapturada nos dois temas (bounds 1100×700,
  estado travado, semente sintética, 73×73 linhas): baseline 0 CAIXA e só
  ESTILO do campo arXiv (claro 1, escuro 2); override de cores no shim
  (`aplicarEstiloArxivCores`, `shim-boot.mjs:1612`, valores computados da
  fiel: claro borda rgb(118) fundo rgb(255); escuro borda rgb(133) fundo
  rgb(59)) → depois **0 falhas / 0 avisos** nos dois temas; artefatos
  `capturas-aba-livros/`. CI branch `49680041930` verde 3 SOs em `a91b4f4`;
  Mac `orq3/suite-aba-livros-a91b4f4.log` (bundle `624a992157c3db988f02f8d941a1f7b9`,
  atualizador 3/3, reais iguais; `janela` 9/10 com flake `casca-curso`
  rerodada no mesmo bundle `10/10 exit 0` em `orq3/suite-aba-livros-a91b4f4.janela-rerun.log`,
  aceito pelo Duet 22:22; atalho leve fase-1 `49692169353` verde).
  **Resíduo honesto registrado no PARIDADE (dentro da tolerância de
  1 px, aceito pelo Duet):** input arXiv fica **dy=1 px / dh=1 px** mais
  baixo no porte (fiel [562,397,198,30] × porte [562,398,198,29]) —
  métrica de UA, sem forçar 30px. **DECISÃO aceita pelo Duet 22:22 (cache
  `abertos` de conteúdo, não portar):**
  a fiel cacheia o livro preparado (`leitura-host.cjs:122,133`;
  `salvar`/`estado` usam `total`/`passos`/`leituraBase.revisao` do cache
  `:139,144,171`; `corrigir` opera nos `blocos` e atualiza o cache
  `:153,164`); o porte é stateless com fila e persiste em `guardarIndice`
  antes de devolver, guardando só o conjunto de ids abertos — divergência
  observável só com mutação externa do disco (editor externo, corrupção,
  segundo processo) entre `abrir` e as chamadas; blast grande
  (abrir/salvar/corrigir/marcas/exercício/quiz/prova/tutor/resumo +
  invalidação na regeneração) para ganho nulo no fluxo do app. Evidência
  `RESULTADO-ABA-LIVROS.md`.

- [x] Plano de estudo, revisões agendadas (B.7; par do Plano
  recapturado na F3 em 2200×1400 nos dois temas, fundo Caderno
  igual dos dois lados).
  **`oklab` sai da lista de motivos (Duet 16/12 20:25 BRT, `prova-oklab`):** os pares `oklab` deste item dão a mesma cor efetiva em sRGB 8 bits e alfa (delta 0 por canal; `tauri/RESULTADO-PROVA-OKLAB.md`, `scripts/comparar-cor-efetiva.mjs`) = serialização do motor. Vale só com delta 0; `oklab` futuro com delta ≠ 0 é correção. O item segue `[~]` pelos outros motivos.
  **Baixado para [~] em 14/12 (varredura estrutural):** a classificação marcou esta tela como layout real (caixas >1 px diferentes da fiel nos dois temas — ver `RESULTADO-CLASSIFICA-CAIXA.md`); volta a [x] só quando a fatia de correção correspondente passar no par travado. Dono: thread.
  **Fatia `plano-inteiro` (15/12, `282d6af`/`23adcfe`; mesclada em `d5d937b` com OK Duet 01:25; item segue `[~]`):** tela inteira do Plano (268×268 linhas, bounds 1100×700, fotos 2200×1400, dois temas) recapturada com **0 CAIXA >1 px e 0 TEXTO** nos dois temas (antes 49 falhas/tema; depois 30/tema todas decompostas: **27 ESTILO checkbox customizada = lacuna aberta com dono (thread), NÃO diferença aceita** — recortes 6× em `capturas-plano-inteiro/crop-checkbox-{fiel,porte}-antes-{claro,escuro}.png`: mesma caixa 168×168 e mesmo fill claro rgb(48)/escuro rgb(230), mas a **marca (check) difere visualmente** (fiel 120×114 centróide 84,84 × porte 124×100 centróide 91,106 ≈3,6 px device mais baixa e ≈2,3 px mais curta; canto superior inset 18×24) → correção no shim pendente (fatia `plano-checkbox` na fila), não motor; 1 ATTR minuto de parede, 1 ESTILO placeholder do host do composer, 1 ESTILO `oklab`). Correções no shim: `line-height 15/16px` em Provas, rótulo data/hora da sessão nova no tutor fake, cursor fora da janela antes da sonda; harness CDP despeja o Plano. **Lacuna registrada com dono (`thread`/verificação):** estado vazio puro do Plano não capturado porque o porte repõe o plano sintético quando vazio (DECISÃO B.7 nº 8) — **lacuna, não diferença aceita**.
  **Fechamento 20/12 (Duet 20/12 03:21 BRT, pós-LOTE APP 1 `1fa8b008`):** `plano-estudo` recapturado nos dois temas sobre o binário `1fa8b008` (`md5 f574098c2cf5681cc9c55c853724dee6`, `orq5/recaptura-lote-app-1-1fa8b008/capturas-prova-altura-linha/plano-estudo-{claro,escuro}-*`): **0 `CAIXA`, 0 `TEXTO`, 0 `ATTR`, 0 avisos**, 265 linhas, `estado=plano-congelado` (`hash=8bf4…`); restam apenas **27 `ESTILO`** (3 checkboxes × 9 props nativas). Recorte 6× (`check-plano-checkbox-6x-0203`): 172/283 px (61%) = shift rígido `dx=+2 dev px` (`+1 CSS px`); alinhado, `maxDelta 207→73 / 173→59`, `diff>32 247→16(20) / 245→8`, canto `33 px ≤32` (raio ~2 CSS px igual), glifo ✓ `78 px` AA MSAA, fundo `0 px`. Aceito pelo Duet com as ressalvas nomeadas mantidas como estão (estado vazio puro sob DECISÃO B.7 nº 8). Item marcado `[x]`.

- [x] Estatísticas de estudo: resumo portado do host fiel
  (tentativas `summarizeAttempts`, `control`/`followCourse` do
  cronômetro, `timerOf`) + batimento de estudo a cada 15 s no
  shim; par recapturado nos dois temas em 13/12
  `RESULTADO-B11-F3-ESTATISTICAS.md` — idêntico exceto o
  acúmulo ao vivo do cronômetro durante as capturas
  sequenciais (Δ de 1 min nos totais/dom, documentado no
  RESULTADO).
  **Revisão 15/12 (Duet):** o par de Estatísticas com acúmulo ao vivo do
  cronômetro ("2 min" × "menos de 1 min") é INVÁLIDO pelo método (relógio
  congelado é obrigatório). Não marcar `[x]` até a recaptura nos dois temas
  com relógio congelado igual nos dois lados; fatia `harness-relogio` na
  fila antes do leitor de conversas.
  **Pós-merge `harness-relogio` (`e67eee7`):** par refeito com relógio
  congelado ficou válido, com 4 falhas no claro e 1 no escuro (tooltip do
  gráfico, `title="Fechar"` do ×, caixa do × 14 px no escuro, marcador
  "Contando agora" quadrado×redondo); fatia `estatisticas-restantes` na
  fila para fechar essas e recapturar com o par fixo. Estatísticas segue
  `[~]` (não marcar `[x]`).
  **Fechamento 15/12 (Duet):** `estatisticas-restantes` mesclada em
  `26ed01e` (CI `49504206790` verde nos 3 SOs, após o CI da branch
  `49502031571` verde em `26ed01e`; Mac verde em `74ab443`): par válido
  com relógio congelado e **estrutural 0 falhas nos dois temas** (claro e
  escuro, PNGs 2200×1400 lidos); marcador "Contando agora" quadrado de
  cantos 2 px como a fiel; `title="Fechar"` e caixa do × iguais. O
  tooltip nativo desenhado pelo motor ao passar o ponteiro (mesmo texto,
  posição do próprio motor) fica na lista de **cromo nativo** separada,
  não é diferença de paridade da página. Item marcado `[x]`.
  **Nota `estudo-sono-ocioso` (18/12, branch `t3/estudo-sono-ocioso`):** o
  batimento de 15 s ganha os eventos reais de suspensão/retomada e o teto de
  120 s parado que faltavam no Windows/Linux (leitura ausente = `Infinity`,
  ociosa), com `TEST_MODE` e guarda Livre/quitting fiéis a
  `desk/main.cjs:290-301`; a caixa **não muda** (`[x]` de 15/12, sem
  recaptura). Falta só a prova real de dormir/acordar/ociosidade nos 3 SOs,
  registrada no Roteiro do Lucas (`DEVIN.md §8`, passo 22) como teste manual
  nos 3 SOs — sem `[x]` novo (Duet 19/12).
- **Nota editor P0 (revisão da área do editor/tinta, sem caixa
  própria):** PDF aberto por diálogo/drop no porte só era
  autorizável depois do save do painel entrar em `state.pdfs`
  (anotar e tutor recusavam antes); agora a abertura concede no
  ato no conjunto do leitor espelhado do `pdf-grants.cjs` — anota
  na hora e o tutor recebe o arquivo como `exact`, sem a pasta —
  com regressão no boot real
  (`tauri/tests/casca-b11-editor-p0-pdf-grants.test.mjs`,
  `tauri/RESULTADO-B11-EDITOR-P0.md`). Par de capturas do fluxo
  abrir→anotar nos dois temas segue pendente — dono: fatia de
  capturas/sonda GUI da B.11; a marca deste comportamento é do
  orquestrador no merge.
- **Nota editor P1 repreparo 2 (2026-12-12, sobre `d6a2642`; mesma
  revisão, achados 2–7, sem caixa própria):**
  o `readPDF` do leitor agora passa pelo conjunto concedido (caminho
  nunca aberto recusa `err.pdf.pick` antes do `ler_pdf`; o tutor segue
  pelo resolvedor próprio), runtime virgem nasce sem a anotação e as
  notas sintéticas (semente só sob a costura de prova), salvar sem
  painel grava a ref vazia sem injetar material, `courseLibrary` e o
  `initialData` varrem os `.pdf` da pasta do curso concedendo a lista,
  loja `pdf-notes.json` corrompida vira
  `pdf-notes.corrupt-<carimbo>.json` antes de regravar, e o
  interruptor de tinta recusar o ligar com `reason: no-model`
  traduzível (status desligado com `reason: null`, fiel) —
  regressões no boot real e no Rust
  (`tauri/tests/casca-b11-editor-p1.test.mjs`,
  `tauri/RESULTADO-B11-EDITOR-P1.md`). Par visual abrir→anotar nos
  dois temas segue pendente — dono: fatia de capturas/sonda GUI da
  B.11; a marca é do orquestrador no merge.
- **Nota editor P1 recheck R2 repreparo 2 (2026-12-12, sobre
  `d6a2642`; achados 2–6 refeitos por leitura direta, sem caixa
  própria):** portão do `readPDF`, sementes
  só sob a costura e ref vazia ao salvar conformes na prep P1;
  corrigidos a duplicata do PDF configurado por alias de caminho
  canônico na biblioteca varrida, o `courseLibrary` que varria e
  concedia na Livre, a semente que sobrescrevia a loja corrompida sem
  quarentena e o quarentenar Rust que só renomeava arquivo regular —
  residuais (exatidão do portão, rótulos, teto/link da loja) são
  DECISÃOs com dono nas fatias P2-15/P2-9/P2-16
  (`tauri/RESULTADO-B11-EDITOR-P1-RECHECK-R2.md`).
- **Nota editor P2 (mesma revisão, achados 8–17, sem caixa própria):**
  «Abrir PDF…» sempre pelo diálogo nativo (o sintético configurado
  não responde mais sozinho; a costura de prova segue pela variável
  `SUMMA_NATIVO_CASCA_ESCOLHA`), rótulos de página com portão
  `validPdf`, teto de 2000 chaves, escrita atômica e quarentena do
  arquivo corrompido, escopo capturado na leitura recusando
  salvar/desfazer após a troca de sessão, `revealCourseFolder`
  abrindo a pasta da matéria de verdade, restauração sanitizando
  `pdfDark`/`pdfRotations`, homônimos do drop resolvidos por fila na
  ordem da entrega, portão do leitor exato após NFC (variante lexical
  recusa), loja acima de 4 MiB ou por link simbólico virando
  corrupção quarentenada e ids de anotação `n-<uuid>` — regressões no
  boot real, na fábrica do estudo e no Rust
  (`tauri/tests/casca-b11-editor-p2.test.mjs`,
  `tauri/RESULTADO-B11-EDITOR-P2.md`). Dois achados eram
  não-divergências no cotejo com a 1.5.3 — evicção de escopos por
  ordem de chave e comparação por `resolve` nas anotações — pinados
  iguais em teste. Par visual dos fluxos tocados segue pendente —
  dono: fatia de capturas/sonda GUI da B.11; a marca é do
  orquestrador no merge.
- **Nota capturas editor (B.11, sem caixa própria):** o par visual
  abrir→anotar→salvar do fluxo P0/P1 foi fotografado nos dois temas,
  mesmo tamanho (bounds 1191×763 semeados nos dois lados; 20 fotos
  2382×1526 conferidas uma a uma: `tauri/capturas-prova-b11editor/`,
  `tauri/RESULTADO-B11-CAPTURAS-EDITOR.md`). A fiel abre pelo diálogo
  nativo; o porte, pela costura `SUMMA_NATIVO_CASCA_ESCOLHA` (o
  diálogo nativo do porte segue provado na B.6). Sem foto, com prova
  de verbo/teste: a recusa `no-model` da tinta sem modelo (sonda na
  fiel, item 2 do RESULTADO) e os homônimos do chat (FIFO da P2).
  Repreparo 2 (12/12/2026, sobre `d6a2642`): transplante fiel da prep
  `9580dab` (pick `c727249` na branch
  `t3/b11-capturas-editor-reprep2`), sem recaptura — PNGs, roteiros e
  sonda `sel-vazia` idênticos à prep; `casca.html` restaurado da base
  nova e regenerado (`gerar-shim-casca.mjs`, união conferida). Provas
  frescas e limites em
  `tauri/RESULTADO-B11-CAPTURAS-EDITOR-REPREP2.md`; nenhuma caixa
  virada aqui.
  **Baixado para [~] em 14/12 (varredura estrutural):** a classificação marcou esta tela como layout real (caixas >1 px diferentes da fiel nos dois temas — ver `RESULTADO-CLASSIFICA-CAIXA.md`); volta a [x] só quando a fatia de correção correspondente passar no par travado. Dono: thread.
  **Topo recapturado em 19/12** (app do Lote L `23bf5a19`, claro e escuro): faixa e linha y=64 iguais nos pontos medidos. O comparador aponta
  só o raio do ponto "Contando agora" (999px × 2px, 4 ESTILO por tema): a 1.5.3 declara 999px e o Chromium desenha quadrado de
  cantos curtos; o shim fixa 2px para desenhar igual no WebKit. Nos pixels, mesma posição e forma; só o suavizado dos cantos muda.
  **Mantém `[x]` (Duet 19/12 15:2x):** o raio de 2px é proposital; posição e forma iguais, só suavização em 28 de 400 px, dentro da regra de até 2 px.

- [x] Atividades e peças (activity-*), cards de estudo (B.7;
  - **reaberto 20/12 (auditoria):** falta pares nos 2 temas (mesma janela) de atividade no chat/cartão e de card (responder/dispensar/concluir/guardar nota) + recapturar peça com runtime limpo e tamanho igual + fechar/aceitar `piece-inspect` e o iframe em tela.
  persistência isolada real; medição de preview e criação via
  tutor nas DECISÃOs B.7 nº 3 e nº 6 — fechadas pela B.8:
  `previsao-shim.mjs` mede o preview e o `cardDraft` vai pela ponte).
  O runtime de peças no executor (criar/ver executando o roteiro)
  fechou na B.11 fatia 12 (`tauri/RESULTADO-B11-FATIA12.md`).
  Captura da página da prova para gerar itens (B.7 nº 4): DECISÃO
  B.8 nº 10, dono parte chat/prova.
  **Fechado em 21/12:** `atividade-chat` e `peca` com 0 falhas nos 2 temas
  (`orq5/onda2-capturas-l1011.md`, binário `5cf92d0e`). A imagem da peça
  (`piece-inspect`) travava com a janela encoberta: a impressão esperava
  `requestAnimationFrame` sem teto. Corrigido em `3f5cc587` e provado no app
  (`0aa5304a`, md5 `7ca02b84…`) nos 2 temas, em `orq7/pecainspect/depois/`:
  mesmo texto, cores e disposição. A folha tem 159 px de altura contra 156 na
  1.5.3; a diferença fica em `orq5/fase-2-diferencas.md`.
- [x] Caderno e anotações de curso (B.7; inclui a tinta do leitor,
  `studyNotesRead`/`Save`, com reabertura provada após matar o
  processo).
  Followup R12 (DECISÃO D22): `readNotebookPage` real sobre o parser do
  `.xopp` já portado, no contrato `{image}` fiel (prova por
  `tests/casca-r12-followup.test.mjs:236-253` com fixture sintético;
  `casca-real/shim-boot.mjs:6084`). O par visual do gesto no composer
  (`tauri/RESULTADO-CADERNO-ANOTACOES.md`, fatia `caderno-anotacoes`,
  mesclada em `1e656ce`: cartão anexado pela ponte Ambitus → bandeja →
  reaberto do pending → aba Caderno; 6 pares, 0 CAIXA/TEXTO/ATTR/FALTA/SOBRA
  >1 px) cobre o cartão anexado pela ponte Ambitus, mas **não exercita
  `readNotebookPage` pela UI** — fica como critério do Duet se o par basta
  para o gesto D22 (`notebook-send.mjs`/`readNotebookPage`) ou se exige
  captura desse gesto (sem sonda nova).
  **`oklab` já aceito (Duet 16/12 20:25 BRT, `prova-oklab`):** os pares
  `oklab` deste item dão a mesma cor efetiva em sRGB 8 bits e alfa
  (delta 0 por canal; `tauri/RESULTADO-PROVA-OKLAB.md`,
  `scripts/comparar-cor-efetiva.mjs`) = serialização do motor. Vale só
  com delta 0; `oklab` futuro com delta ≠ 0 é correção.
  **Estado vazio puro do Caderno já capturado:** `orq5/rodada-unica-225404e0/capturas-prova-altura-linha/caderno-vazio-{claro,escuro}-estrutural.txt`
  → 0 falhas/0 avisos nos 2 temas (tela `scripts/par-telas/caderno-vazio.mjs`,
  estado `caderno-vazio`, hash igual fiel/porte).
  **Fechamento 21/12 (Duet 21/12 11:15 BRT, item 4; pós-Lote 3 em
  fase-1, binário `5cf92d0e`/md5 `4bc17f56caf4f06b4520c23d0cb804ed`):**
  D22 aceita: fecha com nota + flip. Provas do item (pares de 15/12 e
  estado vazio já registrado acima, sem recaptura no Lote 3): teste
  `tests/casca-r12-followup.test.mjs:236-253` (fixture sintético); par
  visual `tauri/RESULTADO-CADERNO-ANOTACOES.md` (6 pares, 0
  CAIXA/TEXTO/ATTR/FALTA/SOBRA >1 px; cartão anexado pela ponte Ambitus →
  bandeja → reaberto do pending → aba Caderno); estado vazio puro 0/0 nos
  2 temas acima. **Limite:** o par não exercita `readNotebookPage`/
  `notebook-send` pela UI; a prova desse gesto fica no Roteiro do Lucas
  (`DEVIN.md §8` passo 26: enviar uma página do Caderno ao tutor uma vez e
  ver a imagem chegar). Item marcado `[x]`.
- **Nota R1 (revisão geral B.11, sem caixa própria):** "Fim do dia"
  (`endDaySave`/`resumeClear` + releitura no payload) persistia
  silenciosamente sem gravar no porte; corrigido com comandos Rust
  de retomada na pasta isolada + testes de ida e volta
  (`tauri/RESULTADO-B11-R1.md`). Par de capturas do diálogo nos dois
  temas entregue pela fatia de capturas-followup e conferido
  visualmente pela orquestradora no merge (12/12/2026):
  `tauri/capturas-prova-b11follow/*-fimdia.png` (2382×1526);
  a marca `[x]` deste comportamento fica registrada neste merge.
- **Nota R11 (revisão geral B.11, sem caixa própria):** salvar cartão de
  nota (`noteCardSave`, o "Guardar" da nota sugerida #139) resolvia
  `undefined` no porte e não gravava em `Notas/`; corrigido expondo o nome
  do renderer no shim sobre o funil fiel (sanificação do título, sufixo
  `-2`…, erros do catálogo) e devolvendo `path` na criação Rust
  (`tauri/RESULTADO-B11-R11.md`). Par de capturas do cartão nos dois
  temas entregue pela fatia de capturas-followup e conferido
  visualmente pela orquestradora no merge (12/12/2026):
  `tauri/capturas-prova-b11follow/*-nota-pendente.png` e
  `*-nota-guardada.png` (2382×1526); a marca deste comportamento
  fica registrada neste merge.
- **Nota de 12/12/2026 (fatia de capturas-followup
  `t3/b11-capturas-pares-visuais`, branch não mesclada):** os pares
  visuais pendentes das Notas R1 e R11 e do item 7 (R8) foram
  capturados nos dois temas, janela 2382×1526 só do app, 1.5.3
  isolada × porte — diálogo "Encerrar por hoje", cartão "Guardar"
  (pendente e guardado) e imagem real no histórico do tutor
  (`tauri/capturas-prova-b11follow/`, detalhes e limites em
  `tauri/RESULTADO-B11-CAPTURAS-FOLLOWUP.md`). Achado da captura:
  a fábrica do cartão guardava o fallback vazio de núcleos do boot
  e o cartão pendente nunca pintava no porte; corrigido com
  resolução preguiçosa no shim do host (sem tocar `casca-real/src/`),
  com teste de regressão. Nenhuma caixa virada aqui — a marca dos
  comportamentos é do orquestrador no merge.
- **Nota R3 (revisão geral B.11, sem caixa própria):** os 16 métodos
  `desk.*` de backup/share (`backupStatus` … `shareImportCourse`),
  antes `undefined` pelo Proxy (o painel de backup nascia morto no
  `TypeError` de `(await window.desk.backupStatus()).settings`),
  viraram métodos reais: fábrica fiel em `casca-real/backup-*.mjs`
  sobre comandos Rust confinados (snapshot com SHA-256/CRC, verify,
  restaurar com journal e `restoreConfig` (o versionamento em Git/`.mesa-git`
  foi cortado em 18/12 pelo Lucas — ver o "fora" do Backup abaixo),
  pacote `.mesa-materia`) e diálogos nativos de pasta/arquivo/
  confirmação (`tauri/RESULTADO-B11-R3.md`, DECISÃOs nº 1–7; testes
  11/11 da fatia, suíte JS 399/399, `check` e fidelidade 673 verdes;
  `cargo test` pela trava no mesmo RESULTADO). Par de capturas
  1.5.3 isolada × porte nos dois temas segue pendente — dono: fatia
  de capturas/sonda GUI da B.11; sem o par mesmo-tamanho, esta nota
  não vira `[x]`.
  **Nota datada 12/12/2026 (pares visuais R3, sem virar caixa):**
  fatia de capturas entregou 20 fotos 2382×1526 dos dois lados
  (1.5.3 isolada × porte, dois temas) de painel/status, criar
  backup, lista em Restaurar, verificar e prévia
  (`tauri/RESULTADO-B11-R3-CAPTURAS.md`): layout e textos idênticos;
  o par achou e corrigiu um bug real — o verificar do porte caía em
  “Versão com problema:” vazia porque o Rust devolve `okay` e o
  painel lê `ok` (fix + regressão no shim). Divergência de conteúdo
  registrada para o duet: a prévia do porte não lista os materiais
  da versão nem a caixa “Usar as cópias restauradas” (dono: R3);
  spinners WKWebView e titlebar escura são chrome do porte.
  Confirmar/aplicar, exportar e importar ficaram fora do escopo
  retomado (roteiros prontos). npm test 565/565, fidelidade 673 ok.
  A virada desta nota segue do orquestrador no merge.

  **Nota datada 19/12/2026 (caderno-r3, código R3, sem virar caixa):**
  do lado do código, o shim já levava a lista de cursos da config ao
  backup (`352e2797`/`e18e13e1`, teste A17 em
  `casca-plano-residuos`), então a prévia da captura de 12/12 nasce
  com `materials`/`configAvailable`; o que faltava no porte e entrou
  nesta fatia (`tauri/RESULTADO-CADERNO-R3.md`): (a) o `guarded` fiel
  do host (`study-backup-host.cjs:9-10`, `main.cjs:270-271`) —
  backup/share sob `freeMutate` (`err.busy.operation`) e `persist()`
  antes da operação, exceto automático; (b) `eh_material_remap` do
  Rust com `estado.json` (= `desk.json` fiel) e
  `estudo/exam-rounds.json` (= `exam-rounds/<hash>.json` fiel) para
  `materialsChanges`/realocação/remap (`backup-relocate.cjs:28,39`).
  O estado vazio puro do Caderno não depende de shim novo (sem
  semente de revisão/notas/plano desde `sem-semente-revisao`/
  `sem-semente-porte`; `enriquecerB7` só lê o persistido). Ficam para
  captura/revisão da orquestradora: par da prévia (materiais + caixa
  “Usar as cópias restauradas”), confirmar/aplicar, exportar e
  importar e o estado vazio puro — sem nova sonda aqui.

  **Baixado para [~] em 14/12 (varredura estrutural):** a classificação marcou esta tela como layout real (caixas >1 px diferentes da fiel nos dois temas — ver `RESULTADO-CLASSIFICA-CAIXA.md`); volta a [x] só quando a fatia de correção correspondente passar no par travado. Dono: thread.

- **fora: inalcançável na 1.5.3 — Mascote dormindo (`g.tr-z`, `.tr-z1`, `.tr-z2`)** (Duet 18/12, regra (A) do 1:1): prova por `git grep` em `desk/` da v1.5.3: `sleepy` só aparece em `desk/src/mascote/mascote-humor.mjs:14,45` e testes (`desk/tests/mascote.test.mjs:61-62`), sem chamador de produção que o defina; `mascoteView` (`mascote.mjs:66-67`) é o único caminho a `data-humor`, e `createMascote` inicializa `state={mood:humor,wave:false,float:true}` (`mascote.mjs:122`); o único `createMascote` da 1.5.3 é `desk/src/guide.mjs:180` com `humor:'pensando'` (∇ fixo da busca vazia do Guia, `guide.mjs:148-150,180-181`; `desk/tests/guide-ui.mjs:183-184`); `mascoteMarkup` só tem o chamador `desk/phone-cast.cjs:44-47` (`PHONE_CAST` em `:28-32`: ∫ normal, Σ pensando, ∇ aflita; nunca sono). O CSS de `sono` (`trio.css:50-58,74-75`) é inalcançável. **O ∇ `pensando` do guia vazio é alcançável e CONTINUA no porte e no PARIDADE** (não sai): `summa-nativo/tauri/casca-real/src/guide.mjs:176-182` (`mountEmptyMascote` chama `createMascote({personagem:'nabla', humor:'pensando', ...})`, `:148-150` a busca vazia chama `mountEmptyMascote()`) é byte-idêntico à fiel 1.5.3 (`verify:fidelidade` 673) e o Guia por ⌘/ está coberto no item `[x]` de atalhos (linha 1065). Não precisa de captura; fatia `mascote-dormindo-estado` cancelada.
- **fora: cortado pelo Lucas 18/12 — Pi antigo (leitura/handoff de sessões `.jsonl` legadas)** (candidato #1 de `orq5/candidatos-corte.md`, decisão do Lucas 18/12): a 1.5.3 lê/lista e rotula "Pi (antigo)" e faz handoff desses `.jsonl` (`desk/src/agents/conversations.cjs:51,396-402,435` `ENGINE_PI`; `desk/src/course-conversations.mjs:106,120` `engine.legacyPi`; `desk/free-session-host.cjs:31,65`; `desk/session-handoff-host.cjs:66-222`; `desk/src/main.mjs:280`; `desk/chat-export-host.cjs:37-42`). O porte deixou de ler/listar/retomar/handoffar `conversations/pi-*.jsonl` e laterais `engine: pi`: cortados `analisarConversaPi`/`RE_PI_LEGADO` em `casca-real/leitor-legado.mjs`, ramo pi em `leitor-host.mjs`/`loja-sessoes.mjs`/`loja-lateral.mjs`/`sidechat-shim.mjs`/`livre-metodos.mjs`, o candidato `pi` da busca (`busca-*.mjs`), `mensagensPiSessao` e o ramo pi da prévia de pacote (`backup-regras.mjs`/`backup-metodos-shim.mjs`), a conversão/pacote pi (`src-tauri/src/pacote.rs`) e a leitura/lista pi em `src-tauri/src/legado.rs`; `casca-real/src/` é intocável e o rótulo fica inalcançável (o shim nunca devolve sessão/linhagem `pi`). **Nada de dados do usuário é apagado/alterado**: os `.jsonl` ficam byte-idênticos no disco (`tests/casca-corte-pi-antigo.test.mjs` vermelho→verde e teste Rust `legado::pi_antigo_nao_lista_nem_le_e_preserva_bytes`; `src-tauri/src/migracao_reescrita.rs:154` segue copiando `.jsonl` byte a byte). Claude/OpenCode legados (somente leitura e retomada `opencode`) ficam como estão; relatório em `tauri/RESULTADO-CORTE-PI-ANTIGO.md`. **Pendência registrada (19/12, Duet):** limpar as sementes `pi-*.jsonl` nos scripts de captura/comparação (`scripts/comparar-busca-153.mjs`, `scripts/capturar-153-*.mjs`, fixtures de semente) fica para fatia própria; nada foi tocado neste corte.
- [x] Prévia e lista de versões do Backup (`.mesa-bkp-preview`, abas Restaurar/Compartilhar): **fechado em 19/12 (OK Duet):** recapturado nos 2 temas; só o `<code>` dentro de `<details>` recolhido com o sufixo da pasta isolada diverge. (Histórico: a tela `backup` cobria só a aba Backup; lacuna aberta em 18/12 e fechada via `previa-backup-estado`/`estado-travado`.)
- [x] Backup — recaptura da tela `backup` sem a seção Git (corte de 18/12): **fechado em 19/12 (OK Duet):** **0/0 nos 2 temas** após remover o bloco cortado e compensar 36 px. As chaves Git já gravadas pelo usuário em `mesa-backup.json` são preservadas ao salvar configurações.
- **fora: cortado pelo Lucas 18/12 — Backup: "Versionar no Git" (.mesa-git)**: só a parte de versionar o backup em Git saiu do porte (decisão do Duet 18/12; `RESULTADO-CORTE-GIT-BACKUP.md`). Saiu: da 1.5.3 `desk/src/backup-panel.mjs:193-205,426-427,584-585` (checkbox "Versionar no Git", campos `gitRoot`/`gitRemote`, botão `data-bkp-act="git-push"`, mapa/status), `desk/src/study-data/backup-services.cjs:17,147,182-183,206-207,237-250,308,520-521` e `desk/src/study-data/git-backup.cjs`; no porte, `casca-real/backup-metodos-shim.mjs` (`gitStatus`/`guardarGit`/`sanitizarRemoto`/`git` em `backupConfig`/`backupGitPush`), `casca-real/backup-shim.mjs` (`guardarGit`/`versaoNoGit`/`enviarGit`/recuperação Git), `casca-real/backup-regras.mjs` (campos `git`/`gitRoot`/`gitRemote`), `casca-real/backup-textos.mjs` (`err.git.*`/`err.backup.git*` e afins), `src-tauri/src/copiagit.rs` e registros em `lib.rs`/`copia.rs`. O painel vendorizado (`casca-real/src/*`) segue intocado e byte-fiel (673): `casca-real/corte-git-backup.mjs` no shim/`casca.html` esconde por CSS e remove do DOM os controles de Git a cada repintura; `desk.backupGitPush` saiu. **Ficam 1:1**: backup automático/manual, destino, prévia, lista de versões/restauração/compartilhar, validações de caminho do backup e o item `[~]` da prévia/lista acima (não fecha nem sai). `.mesa-git` existente e dados do usuário não são apagados nem alterados (chaves de Git do `mesa-backup.json` preservadas no disco).

## Configuração, i18n, temas e atalhos (parte config)
  **Fatia `caderno-anotacoes` (15/12, `00ea70b`; mesclada em `1e656ce` com OK Duet 02:21; item seguiu `[~]` até o fechamento D22 em 21/12, ver L1020):** recaptura fiel×porte nos dois temas (bounds 1100×700, semente sintética, três estados travados: cartão anexado pela ponte Ambitus real, reaberto do `pending`, tela do Caderno pela aba) — **0 CAIXA/TEXTO/ATTR/FALTA/SOBRA >1 px nos seis pares finais**; os 2 ESTILO `oklab` por par foram aceitos pelo Duet em 16/12 (`prova-oklab`, delta 0 = serialização do motor; `PARIDADE.md:1034-1038`) — motivo vencido, não é lacuna. Correções no shim: `pendingInit` adota a sessão corrente da loja antes de ler a bandeja; `::placeholder` do composer `inherit`; aba Caderno repõe `title` do `aria-label`; `casca.html` pelo gerador. 186/186 adjacentes, check 343, fidelidade 673. **Estado vazio puro do Caderno:** já capturado 0/0 nos 2 temas em `orq5/rodada-unica-225404e0/capturas-prova-altura-linha/caderno-vazio-{claro,escuro}-estrutural.txt` (tela `scripts/par-telas/caderno-vazio.mjs`) — lacuna de captura coberta. O critério do Duet sobre o gesto D22 (`PARIDADE.md:1023-1033`) foi aceito em 21/12 (fechamento em L1020): o par cobre o cartão anexado pela ponte Ambitus, não o `readNotebookPage`/`notebook-send` pela UI (provado por teste); a prova UI ficou no Roteiro do Lucas (`DEVIN.md §8` passo 26).

- [x] Boot pt-BR e tema claro/escuro (recorte B.1).
- [x] `getConfig`/`saveConfig`/`settings` reais no shim sobre o
  `config.json` isolado (B.6); `openLog` real e provado em disco na
  B.9 (legível gravado + testes de `desklog.rs`).
  Desligado (followup R12, DECISÃO D21): `settings` recusa com o texto
  fiel "O OpenCode não está instalado." (antes: `{}` silencioso); os
  chamadores existentes tratam o erro (toast na troca, silêncio no refresh).
  **Correção de perda de dados — leitura no Windows (estado-windows-leitura,
  mesclada em `0f1f762`, OK Duet 19:10):** divergência deliberada do porte
  registrada como correção de perda de dados: no Windows, a leitura de
  arquivos gravados por `gravar_atomico` repete até 8× com espera
  50 ms × tentativa só em `PermissionDenied`/`ERROR_ACCESS_DENIED` (5),
  sharing/lock violation (32/33) e devolve o erro real ao esgotar (nunca
  vazio) — `ler_com_retry_costura` em `config.rs:138`; a fiel não tem retry
  de leitura (`json-file.cjs:19-25` `readJson` colapsa ausente/corrompido/
  EACCES/EBUSY em `null`) e só repete o rename (`renameWithWindowsRetry`,
  `json-file.cjs:100-111`). O retry evita que um transitório do rename atômico
  vire vazio/default e regrave por cima; dois pontos reais de perda foram
  corrigidos (`janela.rs gravar_mini` e `lib.rs casca_gravar_estado`, que só
  tratam `NotFound` como vazio legítimo e recusam o save em outro erro).
  Evidência `RESULTADO-ESTADO-WINDOWS-LEITURA.md`, CI `49660400846` verde 3
  SOs, Mac verde.
- **teste final do Lucas — `notify` (banner e clique fora de foco, inclusive Windows instalado)** (Duet 18/12; passo 18 do Roteiro do Lucas em `DEVIN.md` §8): entrega real pelo UNUserNotificationCenter só fora
  de foco (B.9) e clique-para-focar compilado (B.10, DECISÃO D5);
  no macOS, prova de campo fechada no bundle instalado do CI
  (`dev.fariaexperiments.summa-nativo-tauri`, run `49195346450`,
  macOS 26.6.2 arm64) com permissão concedida em Ajustes →
  Notificações, banner + clique-para-focar em claro e escuro e
  supressão com a janela em foco sem `SUMMA_NATIVO_NOTIFICAR_FORCAR`
  ([prova macOS](../tauri/RESULTADO-NOTIFY-MACOS-BUNDLE.md),
  `tauri/capturas-notify-macos/`; DECISÃO B.11 nº 18 fechada).
  Entrega pelo plugin e clique-para-focar provados em Linux/X11 com
  dunst na fiel e no porte, e em desktop Windows no porte
  (`--no-bundle`), claro e escuro
  ([prova Win/Linux](../tauri/RESULTADO-B11-NOTIFY-WIN-LINUX.md)).
  Falta só a prova com o instalador Windows (NSIS/MSI) (dono: Lucas).
  **Fatia `notificacoes-instalador-win` (decisão C NSIS-only) mesclada em
  `d2f93a5` (OK Duet 04:21; atalho `49743375046` verde; CI branch
  `49735271699` verde 3 SOs; Mac `d30f4039f8487fb369dc6ef6787b8c42`, janela
  10/10 63,9 s, atualizador 4/4, reais iguais):** fiel 1.5.3 só publica
  NSIS; NSIS prova AUMID fiel `br.com.fariadev.mesa-de-estudos` antes de
  lançar + notificação aceita; MSI medido no log sem assert e sem crash;
  runtime garante só atalho do usuário (comuns removidos). Item segue
  `[~]` com lacunas registradas (banner do toast sem foto no runner;
  clique-para-focar do toast instalado não exercitado; dono: verificação
  no Windows físico/Lucas).
- [~] Tela de configurações inteira (aparência, leitura, layout,
  - **reaberto 20/12 (auditoria):** `porte-config-leitores-claro.png` versionado (copiado de `capturas-config-scroll-dx/`, mesmo JSON md5) e citação `orq3` corrigida; seguem pendentes de decisão/ambiente: captura do regime clássico (Aparência/Pastas com mouse/Always, Δvp=±1 — Lucas/thread, `DEVIN.md §8` passo 24), prova da gravação de chave pela UI (cofre isolado) e reteste de acessibilidade (Orca/VoiceOver/NVDA — `DEVIN.md §8` passo 19; Duet 20/12: bug WebKit `#318228`, sem contorno `no-haspopup`). Item segue `[~]` sem flip.
  - **nota 21/12 (config-abas/chave/regime; aguarda aceite do Duet):** `config-abas claro` rerun no HEAD `9647032b` (`orq5/rodada-reabertos-9647032b/`): 0 falhas / 0 avisos de métrica, janela casada `2200×1400` nos dois lados, hash `53c89a69…` (não repetiu o diff antigo `fiel 1230×668 × porte 1100×668`). Chave real: **Opção D** (testes DOM com fake, `tests/casca-relink-chave-free-models.test.mjs` 10/10 no commit `7678fdd9`, branch `t3/reabertos-harness`, aprovado para lote docs/test-only posterior; no HEAD atual o arquivo tem 2 testes) aceita/feita; gravação real no Keychain fica no Roteiro do Lucas passo 25 (`DEVIN.md §8`, máscara `••••` e navegação corrigidas em `01b4fc74`) — **não fazer A/B/C**. Regime clássico (barra fixa em Aparência/Pastas) segue no passo 24/Lucas (`DEVIN.md §8`). Item segue `[~]` aguardando aceite do Duet.
  acessibilidade, atalhos, provedores) funcional sobre dados reais
  isolados (B.6; `tauri/capturas/config-par-*`).
  **Baixado para [~] em 14/12 (varredura estrutural) e fechado em
  15/12 (condição do Duet 15:25 cumprida):** `config-g4-layout` +
  `paleta-caixa` + `comparador-caixa` mesclados; recaptura final no
  head `9358a8a` (paleta + comparador + recaptura-config-final) com
  bundle próprio md5 `c61684858a367ee38aeb859ed6f925ce`, semente
  sintética pt-BR "Estudo (B.1)", densidade Padrão sem seed: 5 seções
  (Leitores, Abas, Recursos, Aparência, Pastas) × 2 temas = **10
  pares com viewport casado (1190/1191 × 731), 0 falhas e 0 CAIXA
  acima de 1 px**; 4 avisos METRICA (2/tema em Leitores, grafia de
  `font-size`); artefatos versionados em
  `summa-nativo/tauri/capturas-recaptura-config-final/` (`resumo.json`,
  dumps/JSONs e PNGs dos dois lados, 10 pares;
  `porte-config-leitores-claro.png` completado a partir de
  `capturas-config-scroll-dx/porte-config-leitores-claro.png`, mesmo JSON
  md5 `3eada9c8…`) e números na passagem do ESTADO 15/12 17:20. Corrigindo
  a citação antiga: `orq3/recaptura-config-head-9358a8a/` tem só os 10
  PNGs `fiel-*` (0 `porte-*.png`) e JSONs/logs dos dois lados — não é a
  fonte dos PNGs do porte. **dx de scroll — DECISÃO do Duet 19:10 (opção 1 ratificada),
  `config-scroll-dx` mesclada em `6102e84`:** o dx sai da lista do
  Lucas no **regime overlay** (recaptura 0 CAIXA >1 px nos 10 pares);
  no **regime clássico** (barra fixa, 11 px fiel × 13 px WKWebView)
  fica como `[~]` de captura, provado só por fakes/aritmética
  (`ajustarLarguraCorpoConfig`, `shim-boot.mjs:1706`, compensação
  condicional `padding-right=48−(respiro−11)`; A/B mostram CSS inerte
  nos dois motores; lacuna: macOS overlay Automatic não recapturável
  hoje; `RESULTADO-CONFIG-SCROLL-DX.md`, CI `49670890596` verde 3 SOs
  no SHA final via workflow_dispatch após sync docs, atalho da fase-1
  leve `49672805606`; Mac `e0e66057ad22a7ccde23a850d19f9b31` verde).
  Dono: thread/Lucas (captura clássica futura; registrada no Roteiro do
  Lucas, `DEVIN.md §8` passo 24).

- [x] Inglês completo (en.json) com troca de idioma em tela provada
  pt→en→pt, sem chave crua (B.6).
- [x] Atalhos de teclado iguais aos da 1.5.3: ⌘, e ⌘/ provados, editor
  - **reaberto 20/12 (auditoria):** falta recapturar menu nativo sem semente B.7 (fecha L64) + gestuar combos com Shift/Option no editor (captura, conflito, persistência).
  - **nota 21/12 (menu rerun/editor; aguarda aceite do Duet):** `menu-pt`/`menu-en` claro/escuro rerodados no HEAD `9647032b` (`orq5/rodada-reabertos-9647032b/`): 4/4 exit 0, 0 falhas / 0 avisos de métrica, AX/rótulos `pt-BR` (`Estudar`/`Conferir Xournal++`) e `en-US` (`Study`/`Check Xournal++`) corretos, hash `76fcf913…`; `accelerators=8` no HEAD por Sair custom (`44bdabfa`), artefato antigo `08712522` tinha 7. Editor Shift/Option: Duet 09:21 aceitou B.6 (relaunch ⌘J/⌘K) + prova unitária (`tests/casca-atalhos-shift-option.test.mjs`, `60e182d6`) com `casca-real/src/keys.mjs` byte-idêntico à 1.5.3 e **não construir harness novo**. Item segue `[~]` aguardando aceite do Duet.
  grava/conflita/persiste remap (B.6); menu nativo com os accelerators
  remapeados fechado na B.9 (re-sincroniza a cada `setKeymap`).
  **Fechado em 21/12:** menus em pt e en, claro e escuro, com 0 falhas no
  `9647032b` (`orq5/rodada-reabertos-9647032b/`); Shift/Option no editor por
  `tests/casca-atalhos-shift-option.test.mjs`, com `keys.mjs` byte-idêntico à 1.5.3.
- [x] Setup de primeira abertura funcional (criar matéria/curso)
  (B.6, runtime virgem dos dois lados). Par visual refeito na F4 com
  mesmo tamanho/tema/idioma nos dois temas — ver a nota do item do
  Setup acima e `RESULTADO-B11-F4-SETUP-VIRGEM.md`. Par a
  1100×700 acrescentado (13/12): fiel e porte com o mesmo frame
  e o mesmo viewport (1100×668 @2x), os dois empilham igual;
  diff de conteúdo 0,14% nos dois temas
  (`capturas/par-setup1100-{claro,escuro}.png`,
  `RESULTADO-B11-PAR1100-SETUP.md`) — `[x]` mantido com os dois
  pares (1200 da F4 + 1100 desta fatia).
- [x] Matérias achadas no cofre pelo `_state.md` (`discoverCourses` e
  `mergeCourses`, `desk/courses.cjs`): a 1.5.3 lista a pasta nova sem
  cadastro; o porte só lista as do `config.json`. Dono e fatia:
  `materias-descoberta-cofre` (Duet, 18/12 10:24).
  **Fatia mesclada em 18/12 (`4644a278`):** `37fc1fb7` em cima do lote `orfaos`+`roteiros`. **Fechado em 19/12 (OK Duet):** **0/0 nos 2 temas** com titlebar nova (`orq5/recaptura-item14-materias-cofre/`).
- **teste final do Lucas — Acessibilidade: foco, leitores de tela (VoiceOver/NVDA), contraste** (Duet 18/12; passo 19 do Roteiro do Lucas em `DEVIN.md` §8): o que a 1.5.3 tem —
  a seção da tela é funcional sobre preferências reais (B.6);
  exercitada na B.9 (⌘K/menu por teclado provados) e na B.10 (Tab
  real moveu o foco visível ao campo Buscar — RESULTADO-B10-FINAL
  §4; DECISÃO B.9 nº 10); auditoria completa na B.11 fatia 16
  (RESULTADO-B11-FATIA16): DOM/CSS byte-iguais à 1.5.3, ordem de
  Tab e anel iguais nos dois lados e temas (contraste mínimo do
  anel 4,94:1), armadilha de modal fecha nos dois motores, árvore
  AX da principal e da lateral solta com os mesmos nomes;
  corrigidos título/zoom por janela chamadora (Rust) e título da
  lateral + rótulos da barra própria no idioma da UI (shim).
  Prova de campo (§7, passo 4): com Orca 42 no Linux, o porte
  instalado anunciou a barra própria e percorreu o modal e a lateral
  solta nos dois temas; campos editáveis foram anunciados como
  `embedded`, não `entry` como na fiel. Na janela principal,
  4/4 lançamentos limpos abortaram no WebKitGTK 2.50.4 ao chegar a
  Configurações; a fiel 1.5.3 seguiu. A conversão de offsets AT-SPI
  abortou dentro do WebKit, e o DOM real reproduziu a queda sem Tauri.
  O contorno versionado na casca Linux é só uma proposta, não
  implementada. No macOS, VoiceOver não anunciou o estado recolhido
  dos pop-ups e houve paradas extras no ciclo de Tab, com
  diferenças registradas na API AX. Em `06a4869`, o compositor
  da lateral solta recebeu foco inicial em 0/4 tentativas.
  A casca passou a esperar o layout do textarea após reinserir
  o painel antes de focar; VoiceOver confirmou 4/4 no bundle
  otimizado local. Reteste no bundle de CI de `310e32b` pendente.
  No NSIS Windows, NVDA percorreu principal, modal e barra própria;
  a lateral solta ficou em branco no primeiro NSIS e funcionou no
  reteste de `5dcc2f7` após tornar a criação assíncrona. A casca
  agora cria a lateral com título localizado; NVDA anunciou “Chat
  lateral” sem “Tauri App” nas quatro solturas de `8047e43`.
  Em `06a4869`, NVDA confirmou o foco inicial no compositor em
  0/4 no porte e 4/4 na fiel. Reteste no NSIS de `310e32b`
  pendente. O item continua [~].
  [Resultados e evidências](../tauri/RESULTADO-LEITORES-DE-TELA.md).

## Atualizador e instaladores (parte final)

- [x] Atualizador Tauri em teste local 3/3 (A.4, atrás de feature;
  chave privada de teste fora do git; repetido na B.10 com o código
  final, 3/3).
- [x] Produção pronta para ligar (B.10): overlay
  `tauri.updater.conf.json` com placeholders nomeados (endpoint
  `.invalid`, chave pública zerada, `createUpdaterArtifacts: true`),
  feature `atualizador` própria (a de teste é alias), fluxo
  check→download→install→relaunch provado a partir do build assim
  configurado contra o servidor de teste, e build normal sem
  endpoint nem chave de teste provado por busca no binário
  (RESULTADO-B10-FINAL §1).
- [x] Instalador macOS assinado e verificado (A.3; sem notarização).
- **teste final do Lucas — Atualizador Tauri em produção (endpoint HTTPS, chave e release)** (Duet 18/12; passo 20 do Roteiro do Lucas em `DEVIN.md` §8): substituir o atualizador próprio assinado da Summa pelo fluxo do
  Tauri em produção: pronto para ligar na B.10; o ligar de verdade
  depende do endpoint HTTPS, da chave de produção e da release do
  Lucas — dono: **Lucas** (revisão do Duet 08:25 UTC).
- **teste final do Lucas — `components` do Sobre (linhas de versão e par visual do diálogo)** (Duet 18/12; passo 21 do Roteiro do Lucas em `DEVIN.md` §8): produtor portado do
  `components.cjs` fiel (`atualizador-componentes-shim.mjs` + comandos
  `casca_*` em `sobre.rs`, DECISÃO D29 e recheck R1–R3; `sobre-componentes`
  `f12c71b`, CI `49636863977` verde nos 3 SOs, `RESULTADO-SOBRE-COMPONENTES.md`),
  **sem stub** — rows `opencode`/`xournal` no bundle (Node fora pela regra
  #148), última do Xournal++ só sob clique/cache 24 h, provado por testes de
  contrato/integração (10 novos + 18 existentes + `sobre::` Rust 14/14). O
  `[~]` restante é só o atualizador da Mesa em produção (endpoint/chave/
  default-on do Lucas, D29.7) e o par visual do diálogo Sobre na verificação
  final — dono: Lucas/verificação.
  **Atualização 20/12 (Duet 12:21, `#7/#8` Sobre):** confirmado como **porte correto** por leitura do código da 1.5.3, sem escrita — `components` (D29/#148) e `updateOrigin` empacotado. Nenhum flip: endpoint/chave/default-on de produção e o par visual final do diálogo seguem com o Lucas.
- [x] Instaladores Windows/Linux além do CI (item 16 / §7.1):
  `.deb`/AppImage provados no Ubuntu 22.04.5 e RPM instalado,
  executado e removido em contêiner Fedora 43 (menu Fedora não
  testado). NSIS/MSI provados no Windows Server 2022 21H2
  (build 20348.5622; Windows 11 indisponível) no mesmo run
  49181388686. Runs, hashes e evidência no ESTADO; aviso do
  OpenCode em português com UI em inglês segue como follow-up.
- Nota 2026-12-12 (atualizador-componentes, D29 — `RESULTADO-B11-UPDATER-COMPONENTES.md`;
  caixa segue `[~]`, nenhum flip): o stub provisório do `desk.components`
  saiu com dono e prova — produtor 1:1 do `components.cjs` fiel portado
  (`atualizador-componentes-shim.mjs` + comandos `casca_*` em `sobre.rs`:
  OpenCode do PATH, Xournal++ do alvo da config com última sob clique/cache
  de 24 h; sem linha de Node no bundle pela regra #148 do instalador).
  Renderer fiel intacto; 14 testes novos nos dois idiomas + `shim-boot`
  inteiro; suíte 473/473, fidelidade 673, cargo 129+1. Endpoint/chave reais
  e default-on seguem com o Lucas (D29.7) e o par visual do Sobre é da
  verificação — por isso o item fica `[~]`: esta nota só tira o
  `components` da lista de stubs do D29, sem fechar o atualizador.
- Nota 2026-12-12 (recheck da D29 — `RESULTADO-B11-D29-RECHECK.md`; caixa
  segue `[~]`, nenhum flip): conferidos 17 pontos fiel×porte (ordem do
  núcleo, Mesa filtrada fora, consumo no `#about-dialog`, OpenCode do
  PATH, Xournal++ sob clique/cache de 24 h, sem Node no bundle):
  15 CONFORME e 2 CORRIGIDO com teste de regressão (costura que rejeita
  não derruba mais o painel; `tag_name` da API sem `v` aceito como na
  fiel). Retry único da API, plist binário e dedup de GETs viraram
  DECISÃOs R1–R3 do recheck. Suíte 476/476, fidelidade 673, cargo 132+1.
  Endpoint/chave/default-on seguem com o Lucas (D29.7).
- Nota 2026-12-12 (decisões do recheck D29 — `RESULTADO-B11-D29-DECISOES.md`;
  caixa segue `[~]`, nenhum flip): R1/R2/R3 implementadas com teste nomeado
  vermelho→verde — retry único da reserva da API (408/429/502/503/504,
  `Retry-After` em segundos e data HTTP, teto de 3 s, espelho do
  `defaultFetchJson` fiel), plist binário aceito ao ler o `Info.plist` do
  bundle (a fiel aceita via PlistBuddy/plutil, provado em fixture lida pelas
  duas ferramentas reais; leitor `bplist00` próprio, XML intacto) e dedup do
  GET da API em voo no coletor (espelho do `sharedFetchJson` fiel). Suíte
  477/477, fidelidade 673, cargo 139+1. Endpoint/chave/default-on seguem com
  o Lucas (D29.7) e o par visual do Sobre é da verificação — por isso o item
  fica `[~]`.
- Nota 2026-12-12 (repreparo 2 da D29 — `RESULTADO-B11-D29-REPREP2.md`; caixa
  segue `[~]`, nenhum flip): os 5 commits da fatia (atualizador, recheck e
  decisões R1–R3) foram transplantados da prep sobre a mainline `d6a2642` —
  união base+fatia no `shim-boot`/`casca.html` (regenerado pelo gerador) e o
  teste R12 do `components` alinhado ao produtor real. Suíte do repreparo:
  npm 610/610, fidelidade 673, check 253; cargo com pendência declarada no
  RESULTADO do repreparo (a prova é a suíte do merge).
- **fora: cortado pelo Lucas 18/12 — atualizador próprio Electron + legacy-bundle `Mesa de Estudos.app`** (candidato #8 de `orq5/candidatos-corte.md`, decisão do Lucas 18/12): a 1.5.3 tem o updater próprio Electron (`desk/update-host.cjs`, 454 linhas, `:7-21`) e o bundle legado `Mesa de Estudos.app` (`desk/legacy-bundle.cjs:2-8,24-84`: `LEGACY_BUNDLE_NAME='Mesa de Estudos.app'`, `legacyBundlePath:24-26`, `ensureLegacyBundleLink:46-56`, `removeLegacyBundle:67-82`; limpeza em `desk/main.cjs:52,168`), com o fluxo de redirecionamento/troca de instalador (`desk/installed-app-redirect.cjs:140`, `desk/macos-switch-backfill.cjs:62`, `desk/switch-alias-cleanup.cjs:48`, `desk/update-origin.cjs:153`, `desk/install-location.cjs:34`, `desk/installer-switch.cjs:119`). O porte Tauri não tem esse updater nem o legacy-bundle: prova por `git grep` na base `a46d7ea8` — nenhuma implementação e nenhum chamador no shim/Rust/scripts/testes; as únicas menções são comentários de procedência (`casca-real/shim-boot.mjs:4888`, `src-tauri/src/lib.rs:1536,1561`, `src-tauri/src/desklog.rs:3`, `casca-real/src/open-external-host.mts:1,62`) e a cópia vendorizada `casca-real/src/` byte-fiel (`boot-host.mts:81,83,85`, `about-update.mjs:9`, `installer-switch.mjs`; `verify:fidelidade` 673). Nada de código foi removido. **O fluxo Tauri segue intacto**: `teste final do Lucas — Atualizador Tauri em produção` e `components` do Sobre acima, `src-tauri/src/lib.rs` (resultado/progresso), `sobre.rs`, `tauri.updater*.conf.json`, `scripts/publicar-atualizador.mjs`, `updater-teste/**` e `about-update.mjs` do renderer. **Dados preservados**: `PASTA_DE_DADOS_153 = "Mesa de Estudos"` (`src-tauri/src/lib.rs:146`) e a migração/cópia da pasta de dados da 1.5.3 (`migracao*.rs`, `tests/nome-app.test.mjs:63-64`) são migração de dados do usuário, não o bundle antigo, e ficam intactos. Relatório em `tauri/RESULTADO-CORTE-UPDATER-ANTIGO.md`.

## Decisões de diferença (preencher ao usar)

Primeira aceita registrada em 13/12/2026 11:49 BRT: veredito de
motor do GeoGebra (fatia pixels) — o Lucas aceitou (palavras
dele: “Aceito a diferença”): os 9.892 px nos traços da grade e
dos eixos, com delta máximo 3/255, iguais nos dois temas e com
0 pixels fortes no fundo, contam como diferença de motor
aceita; o item PB offline volta a `[x]` sem nova captura
(`tauri/RESULTADO-B11-GEOGEBRA-PIXELS.md`). Diferença inevitável entra aqui como
`DECISÃO PARA O DUET:` com a pergunta, antes de o item ser marcado.

## Destino das 36 diferenças nomeadas (revisão do Duet, 02:30 UTC)

Cada diferença da B.2 (10), B.3 (17) e B.4 (9) tem parte dona ou vira
`DECISÃO PARA O DUET:`; nada fica como stub sem dono. Detalhe em
`tauri/RESULTADO-B2.md`, `RESULTADO-B3.md` e `RESULTADO-B4.md`.

B.2 — leitor:
1. `openPDF` sem diálogo nativo → **fechado pela B.6** (plugin de
   diálogo do Tauri; formato `{name, path}` preservado).
2. Caminhos do pdf.js reescritos no shim → **DECISÃO B.10-D3**:
   rewrite mantido (pdf.js já está no `frontendDist`, ~5,9 MiB
   servidos por `tauri://localhost`; resources duplicaria e exigiria
   protocolo próprio) — dono: empacotamento do repo da Summa
   (RESULTADO-B10-FINAL §2).
3. Drop de PDF sem caminho de `File` → **fechado pela B.9** (evento
   de arrastar da janela entrega o caminho; DOM-only recusado com o
   texto fiel).
4. Anotações em tinta (stub) → **fechado pela B.7**
   (`studyNotesRead`/`studyNotesSave` reais no isolado; anotar,
   matar o processo e reabrir com a tinta).
5. Coluna do tutor quebrada por stubs → **fechado pela B.3**
   (`connect` real nos formatos do host).
6. Título da janela do SO → **fechado pela B.6 no título**
   ("Summa — \<matéria\>" sincronizado); geometria/barra própria →
   parte **final**.
7. `rolagem_fim` não emitido na casca → **fechado pela B.10**
   (a sonda dentro da casca dirige o scroll real do leitor e emite
   o fim; prova com números no RESULTADO-B10-FINAL §4).
8. Gestos por CGEvent × cua-driver → parte **final/testes**;
   CGEvent é gesto real de sistema, reinstalar é opcional.
9. Busca com total 2 (teto de 400 pp.) → **paridade** (herdado igual
   nos dois lados; já marcado `[x]`).
10. Binário do target compartilhado sobrescrito → procedimento da
    etapa (copiar o binário provado); dono: orquestrador/testes.

B.3 — tutor/chat:
1. Fake determinístico dos dois lados → parte **chat** em produção
   (binário OpenCode real pelo caminho do serve); no experimento o
   fake é regra, não corte.
2. Tradução SSE→Pi morando no shim → **fechado pela B.8 no recorte
   da DECISÃO B.8 nº 1**: transporte/reconexão/MCP no Rust, tradução
   segue no JS.
3. Eventos pelos internals do Tauri → **fechado pela B.9** (API
   oficial via `withGlobalTauri` + `escutaEvento`; capability segue
   mínima, só listen/unlisten).
4. Subconjunto SSE (ferramentas, permissões, compactação ignorados)
   → **fechado pela B.8** (SSE completo: diário de ferramentas,
   permissão auto-recusada fiel, compactação por SSE).
5. Sem MCP `mesa` nem instruções no envio → **fechado pela B.8**
   (ponte em `mesa.rs` + `mesa-mcp.mjs`; texto/catálogo subconjunto
   nas DECISÃOs B.8 nº 4 e nº 9).
6. Anexos (refs/imagens/PDFs) não encaminhados → **fechado pela
   B.8** (payload real com refs/contexto, imagens e PDFs).
7. Sessão única sem histórico → **fechado pela B.8** (loja
   persistida, biblioteca, retomar). Mídia local do histórico
   (`readImage`/`historyMediaRead`, R8): leitura 1:1 no Rust + shim
   (`midia.rs`/`midia-shim.mjs`, id `hm-<32 hex>` e raiz isolada como
   no fiel); o registro é populado na abertura da conversa pelo
   markerize do shim + `casca_midia_historico_gravar` (R8-followup,
   provado por teste dos dois lados: abrir popula, ler resolve os
   mesmos bytes) e o par visual com imagem real foi entregue pela
   fatia de capturas-followup e conferido visualmente pela
   orquestradora no merge (12/12/2026,
   `tauri/capturas-prova-b11follow/*-historico.png`) — detalhes em
   `RESULTADO-B11-R8.md` e
   `RESULTADO-B11-R8-POPULAR-HISTORICO.md`. O resíduo do MID-01/R12
   (`openImage` no stub) ganhou fatia própria em branch não mesclada
   (`casca_midia_imagem_abrir` no `midia.rs` + método real no
   `midia-shim.mjs`, textos `imageGone`/`svgOnly` localizados no shim,
   provada por teste Node com fakes e `cargo test` — detalhes em
   `RESULTADO-B11-OPENIMAGE.md`); a caixa do MID-01 segue `[~]` até o
   merge desta fatia. **Nota de 12/12/2026 (fatia de capturas
   `t3/b11-capturas-openimage`, branch não mesclada):** o par visual
   do `openImage` foi produzido nos dois temas — PNG sintético gerado
   por script aberto no Preview real dos dois lados (fiel 1.5.3
   isolada via ditto da consulta, porque a instalada é a 1.5.2;
   porte do bundle sem a costura SEM_ABRIR, via sonda `openimagepar`
   nova no shim + allowlist Rust) e as quatro fotos do Preview são
   byte a byte idênticas (2200×1518), com as fotos do app em
   2380×1526 dos dois lados; o tema escuro vale nas fotos do app e a
   barra do Preview ficou clara também no escuro nos dois lados
   (limite do SO, com as três rotas negadas registradas) — detalhes
   em `RESULTADO-B11-CAPTURAS-OPENIMAGE.md`. A caixa do MID-01 segue
   `[~]` nesta fatia; a virada é do orquestrador no merge, se o par
   sustentar. **Fechado no merge 49e2b70 (12/12/2026):** suíte da
   árvore mesclada verde (npm 551/551, cargo 166/0/1, fidelidade 673,
   check, parity, proof, tear, bundle, janela, atualizador 3/3; logs
   `/tmp/openimagepar-suite.log` + `/tmp/openimagepar-cargo.log`);
   par de mesmo tamanho dos dois lados e temas (app 2380×1526,
   Preview 2200×1518) conferido pelo orquestrador. O resíduo MID-01
   está encerrado; a contagem de caixas não muda (44 `[x]` / 8 `[~]` /
   0 `[ ]`), porque o MID-01 era resíduo nomeado dentro deste item,
   sem caixa própria.
8. `retryLastTurn: false` → **fechado pela B.8** (revert em duas
   fases no host + reenvio).
9. Marca de grátis sem frases (policy/cauda) → **fechado pela B.8**
   (marca completa).
10. Compactação manual pela metade → **fechado pela B.8, com a
    palavra corrigida pela B.11**: a 1.5.3 compacta por SSE e NÃO
    mostra bolha de resumo (o histórico do servidor pula o registro);
    o porte agora faz o mesmo — par de capturas
    `153-b11-compactacao-*` × `casca-b11-compactacao-*` nos dois temas
    e teste de integração (RESULTADO-B11-CHAT, DECISÃO nº 1).
11. Diálogos/cancelamentos nomeados → **fechado pela B.8 com a
    DECISÃO B.8 nº 2**: a permissão fiel é auto-recusada pelo host
    (sem diálogo, como na 1.5.3) e a interrupção foi exercitada em
    GUI dos dois lados; `desk.respond` genérico segue real.
12. Sem reconexão automática do SSE → **fechado pela B.8** (laço no
    Rust, `rodar_sse`).
13. Steer mínimo (sem fila local steer-then-followUp) → **fechado
    pela B.8** (fila local steer-then-followUp).
14. Sem cofre de chave → **fechado pela B.6 no nível comando+FFI**
    no macOS (Keychain real, teste real gravou/leu/apagou). No Linux,
    Rust A3 provou as mesmas operações com GNOME Keyring em um
    Secret Service isolado. No Windows, Rust A3 usa Credential Manager
    e a prova real fica pendente. Gravar pela tela de provedores
    segue via login do serve → parte **chat/hosts de agente**.
15. Captura 1.5.3 por screencast CDP → método de prova adotado;
    não é diferença de produto.
16. Fake sobe via `node` do PATH → parte **final/produção** (spawn
    do binário real, junto do item 1).
17. Chip do modelo preenchido no `connect` → **fechado pela B.8**
    (estado inicial fiel: sem seleção salva, `model = null`).

B.4 — GeoGebra:
1. Pin do pack acompanha o upstream → **aceito pelo Duet**: o pack
   fixado da 1.5.3 (5-4-932-1) está 404 hoje nos três hosts provados
   e o pin corrente 5.4.938.0 (conferido por sha256) é a única via;
   paridade de comportamento mantida. Também em "Correções para
   depois" (a Summa deve religar a própria URL quando trocar o pin).
2. `postMessage` com `'*'` → **corrigido nesta rodada pelo
   orquestrador** (commit `f255a42`): os dois lados conferem a
   fonte (`event.source`) e postam com origem-alvo explícita onde
   legível. A 1.5.3 não usa postMessage aqui (executeJavaScript na
   WebContentsView), então não há item equivalente a registrar nela.
3. Separador de nomes aceita vírgula (corrige defeito herdado) →
   **paridade restaurada** pela regra (a) do Duet: o porte volta a
   dividir só por quebra de linha, igual ao `geogebra-host.cjs` da
   1.5.3; a correção fica registrada em "Correções para depois".
4. Retângulo aceita objeto ou lista → superset invisível (o formato
   fiel é objeto); **encerrado como correção mínima**, sem dono de
   paridade pendente.
5. Pack fora do bundle, em cache conferido → **DECISÃO B.10-D2**:
   cache conferido mantido (pack 32 MiB zip/116 MiB extraído;
   licença não-comercial; comportamento fiel é pacote externo
   pinado) — dono: repo da Summa (RESULTADO-B10-FINAL §2).
6. Snapshot acima do teto só em memória → parte **GeoGebra**
   (fechamento: snapshot grande com o mesmo destino dos dois lados).
7. Comando de prova por variável de ambiente → harness de prova,
   mesma linha dos envs da fatia/B.2/B.3; não é diferença de produto.
8. `onGgbOpen` sem produtor → **fechado pela B.8** (`ggbTutorRun`
   na ponte `casca-mesa-pedido`, com o guard do quadro).
9. Loja de guardadas que não lança ao gravar → mesmo regime do main
   fiel (logado); **paridade de regime**, encerrado.
- **Nota GGB-04 (fatia B.11, sem caixa própria):** a obtenção do pack
  no setup fiel (download da URL fixada com tamanho+hash conferidos,
  extração em pasta vizinha e troca atômica) ganhou o equivalente no
  porte — módulo `ggb_pack.rs` e comando `casca_ggb_pack_instalar`,
  pin 5.4.938.0, textos de erro/log fiéis verbatim, provado por
  testes Rust nomeados `ggb04_*` (pack presente válido serve; ausente
  baixa/valida/instala; sha divergente recusa sem instalar). O
  runtime dos dois lados segue só-cache (`readInstalledPack` /
  `pack_instalado`); a pergunta de consentimento do terminal do
  setup fiel não tem superfície no porte — lacuna nomeada no
  `tauri/RESULTADO-B11-GGB04.md`, sem caixa nova por esta nota.
- **Nota GGB-04-consentimento (2026-12-12, sem caixa própria):** a
  lacuna 1 do GGB-04 fechou com o espelho fiel da superfície: na
  1.5.3 a oferta de download offline é só o terminal do setup
  (`desk/scripts/geogebra-offline.mjs`, pt-BR fixo, sem chave de
  locale nem tela no app); o porte ganhou o mesmo terminal na
  porta do binário — módulo `ggb_consentimento.rs`
  (`texto_consentimento`/`resposta_afirmativa`/
  `oferecer_instalacao_offline`) com `--geogebra-offline [--yes]`
  em `lib.rs`, aceitar chamando a instalação existente
  (`instalar_pack_producao`, o miolo do `casca_ggb_pack_instalar`)
  e recusa/sem-terminal indo ao caminho fiel (nada baixa, applet
  da web). A dica da janela offline (`public/ggb.html`) aponta
  para a flag em vez do `npm run geogebra:offline` inexistente.
  Provado por 12 testes Rust nomeados `ggbconsent_*` (verbatim
  pt-BR do pin, recusa não instala nem cria pasta, aceite instala
  fixture sintética com hash conferido); suítes: cargo 178/0/1,
  npm 551/551, fidelidade 673. Limites nomeados em
  `tauri/RESULTADO-B11-GGB04-CONSENTIMENTO.md`: remoção do pack
  não portada (fora de escopo, `--remove` só avisa), oferta só no
  terminal (nada inventado em GUI), tamanho em disco omitido do
  texto (descompactado do 938.0 não medido). Sem caixa nova por
  esta nota.
  - **Adendo reprep2 (2026-12-12, sobre `d6a2642`, sem caixa):**
    os 3 commits da prep transplantados limpos (zero conflitos;
    `lib.rs` e este arquivo em auto-merge, uniões conferidas —
    allowlist `fimpar/histpar/notaguard/notapar` e pares
    followup intactos, `casca-real/` sem diff). Applet online/
    offline conferido no merge: decisão (`ggb-quadro.mjs`) e
    loaders de `ggb.html` byte-intocados (só a dica da linha
    126), testes GGB-05 dos dois modos verdes. Suítes reais
    sobre a base nova: npm 592/0, fidelidade 673, check 251;
    cargo pendente para a suíte completa do merge da
    orquestradora (stall de incremental na trava, morto pela
    orquestradora). Detalhe e limites em
    `tauri/RESULTADO-B11-GGB04-REPREP2.md`.

B.6 — config/i18n (diferenças nomeadas no `RESULTADO-B6.md`):

1. Menu nativo do SO fora de Configurações/Guia + accelerators
   remapeados → **fechado pela B.9** (com captura
   `b9-tauri-menu-estudar.png` × 1.5.3 e teste em
   `tests/casca-b9.test.mjs`; re-sincroniza a cada
   `setKeymap`/`saveConfig`).
2. `notify`/`openLog` stub → **aberto**: `openLog` fechado pela B.9
   (legível provado em disco + testes de `desklog.rs`); `notify`
   real no Rust, clique-para-focar compilado na B.10 (DECISÃO D5);
   prova de campo macOS fechada no bundle instalado do CI
   (`dev.fariaexperiments.summa-nativo-tauri`, run `49195346450`,
   DECISÃO B.11 nº 18 fechada: banner + clique-para-focar nos dois
   temas e supressão em foco); fora do macOS, entrega pelo plugin e
   clique-para-focar provados em Linux/X11 (fiel e porte) e Windows
   (`--no-bundle`). Falta só a prova com o instalador Windows
   (NSIS/MSI) (Lucas).
3. Geometria de janela e barra própria da 1.5.3 → **parcial na
   B.9**: geometria/restauração fiéis no macOS provadas (semeado =
   aberto); na B.11 fatia 4 entraram a decisão fina de monitor
   (sonda `CGDisplayIsBuiltin`, DECISÃO B.11 nº 17) e o overlay de
   barra fora do Mac (sem decorações + legenda do shim, DECISÃO
   B.11 nº 19). Restauração comprovada com duas saídas virtuais
   no Linux/X11 (B9#2); faltam outros ambientes de multimonitor
   (o título já fechou na B.6).
4. Gravar chave pela tela de provedores → parte **chat/produção**
   (login do serve real do adapter; cofre em si fechou na B.6).
5. Arrasto de PDF sem caminho de `File` → mesmo item da B.2 nº 3,
   **fechado pela B.9**.
6. Logs de prova (`registrarReal`/`configModo`) na casca → saem no
   **fechamento da casca**, junto do resto da instrumentação.

## Correções para depois (defeitos da 1.5.3 repetidos por paridade)

Para o Lucas levar à Summa; no porte o comportamento fiel vale já.

- **URL do pack offline do GeoGebra da 1.5.3 (404)**: o endereço
  fixado `5-4-932-1.zip` não responde mais nos três hosts provados;
  a Summa deve religar o download para um pin corrente conferido
  por sha256 (o porte usa o 5.4.938.0). Aceito pelo Duet como única
  via; registrado aqui para a transferência.

- **Separador de nomes do GeoGebra** (`geogebra-host.cjs:277,292` da
  1.5.3): o resumo e o limpar dividem `getAllObjectNames()` só por
  `'\n'`, mas a Suíte atual devolve os nomes por vírgula ("A,B,f") —
  o resumo conta 1 objeto e o limpar não apaga nada. Correção
  sugerida lá: dividir por `/[\s,]+/` com trim (era o que a B.4 fazia
  no porte antes da regra de paridade). Não perde snapshot; o quadro
  "limpo" do tutor pode ficar com os objetos antigos, igual à 1.5.3.
  Corrigido no porte em 24/12 (`public/ggb.html`), por quebra de linha
  ou vírgula; a 1.5.3 segue como estava.

- **Fixture PNG corrompida dos roteiros de captura**: o PNG
  sintético usado nos cenários de captura tinha CRC inválido no
  IDAT. O Chromium pinta o texto alternativo da imagem quebrada,
  mas o WKWebView não, então o par tauri × 1.5.3 divergia sem
  diferença de código (o alt no DOM era igual nos dois lados,
  provado por sonda). A fixture foi trocada por um PNG válido
  (160×48, mesmo texto) nos dois lados do cenário e o par foi
  recapturado igual; registrado por ordem do Duet (revisão de
  12:30 UTC) para a Summa corrigir a fixture na origem.

- **Store do lateral em arquivo novo**: o porte persiste o
  sidechat em `sidechats.json` (DECISÃO B.11 nº 23, aceita pelo
  Duet como implementação em 14:25 UTC). Na transferência, a
  Summa decide se o nome entra no produto ou se converge para
  o store atual.

- **Assentamento do applet antes do `ggbShot`** (observação da
  fatia GeoGebra entre sessões): no par antigo a 1100×700 houve
  deriva real de altura de fileira do Álgebra (até 42 px) entre
  fiel e porte, atribuída a timing de assentamento do applet; não
  reproduzida em 8 cargas novas a 1191×763 (regeneração
  byte-idêntica dentro de cada lado). Correção aplicada na fatia
  GeoGebra assentamento (ordem do Duet, mesclada): espera de
  assentamento estável antes do `ggbShot` nos dois scripts de
  captura e duas sessões novas por lado a 1100×700 nos dois
  temas — porte×porte 0 pixels, fiel×fiel 0/6 pixels de borda,
  sem deriva de sessão em nenhum lado; o offset fiel×porte
  constante (separadores 372/470 × 370/468) é o de métrica de
  fonte do motor já aceito, não defeito de produto.

## Lacunas de verificação (não são diferenças; precisam de prova)

Regra (b) do Duet: item só sai de `[~]` para `[x]` quando provado.

- **Permissão de tela (TCC) no `.app` empacotado** (B.5/B.10):
  comportamento medido na identidade própria (RESULTADO-B10-FINAL
  §3: `captureAvailable=true`, primeiro Conferir sem prompt
  espúrio); o prompt de primeira execução segue `[~]` — dono =
  **verificação final em máquina limpa (com o Lucas)**.
- **Provedor real** (envio da captura do Conferir e turno do tutor):
  dono = parte **chat/produção** (destino B.3 nº 1 — OpenCode real
  pelo caminho do serve); no experimento segue o fake determinístico.
- **Gravar chave pela tela de provedores** (B.6 nº 5): dono = parte
  **chat/produção** (login do serve real do adapter; a B.8 manteve
  o fake determinístico sem login, por isso não fechou lá — o cofre
  em si fechou na B.6 no nível de comando).
- **Cofre real no Windows** (Rust A3) `[~]`: o build usa o
  Credential Manager; falta executar o teste
  `cofre_real_grava_substitui_le_apaga` com
  `SUMMA_TESTE_COFRE_REAL=1` e `--ignored --nocapture` em uma
  sessão Windows com o cofre disponível. Dono: **orquestradora /
  máquina Windows**. No Linux, a mesma prova passou em uma sessão
  D-Bus isolada. Ver `tauri/RESULTADO-B11-RUST-A3-KEYRING.md`.
- **Busca no vault real** (B7#5): aceita só no experimento (regra de
  isolamento); a produção busca no vault real do usuário — dono =
  **transferência** (revisão do Duet 08:25 UTC). Defaults da R16
  virados (pasta de produção por default, sem env); a prova contra o
  vault real segue pendente com este dono, sem tocar caixa.
- **"Vencendo hoje" visual** (B7a): **fechado pela fatia 3 da
  B.11** — mesma semente sintética dos dois lados (`study.json` +
  `review-schedule.json`) e o mesmo número nos dois temas dos dois
  lados: badge "Caderno 2" e fila "Para hoje 1 de 2" (pares
  `153-b11f3-caderno-*` × `casca-b11f3-caderno-*` em
  `tauri/capturas/`; RESULTADO-B11-FATIA3).
- **Erros do Conferir em en** (B.5 nº 7): **fechado pela B.10** — os
  quatro textos do catálogo (`err.capture.*`, `err.conferir.*`) com
  par EN fiel selecionado pelo `uiLanguage`, testes Rust e JS nos
  dois idiomas (RESULTADO-B10-FINAL, adendo B5#7).
- **Foto do celular (phone)** (B.11 phone, DECISÃO D23 — NÃO arquivar):
  o host real entrou no porte (servidor Rust, página do QR code, upload
  com limpeza e tetos da Bend; testes HTTP nos dois lados do contrato).
  Não há item numerado de celular nesta lista — segue sem checkbox
  próprio; falta a prova visual (popover com o QR + página aberta no
  celular) — dono = **verificação visual das fatias de prova**
  (RESULTADO-B11-PHONE).
  Preparação para merge sobre a `932f5a9` (2026-12-12, branch
  `t3/summa-nativo-d23-host-celular`): os 3 commits da D23 (tip
  `1512a2c` na origem) foram reproduzidos por união sobre o tip atual
  da fase-1 (`casca.html` pelo `--ours` + regeneração com a união de
  módulos do gerador; `lib.rs`/`Cargo`/`PARIDADE` por união; detalhe
  no §7 do RESULTADO). Como está: a D23 **não foi arquivada pelo
  Duet** — o host HTTP/QR do celular é função da 1.5.3 e precisa de
  fatia própria, que é esta; e esta preparação **não fecha caixa
  visual**: sem o par de capturas (popover com QR + página aberta no
  celular, fiel × porte nos dois temas) segue sem checkbox e sem
  `[x]`, com o mesmo dono acima.
  Prova visual feita em 2026-12-12 (fatia B.11-D23-CAPTURAS, branch
  `t3/b11-d23-capturas-host-celular` sobre a `c361f3c`): par fiel
  1.5.3 isolada × porte nos dois temas, popover com QR + página do
  telefone aberta, 2382×1526 dos dois lados, só janela do app
  (`tauri/capturas-prova-b11d23phone/`:
  `153-{claro,escuro}-phone-{popover,pagina}.png` ×
  `tauri-{claro,escuro}-phone-{popover,pagina}.png`; fluxo
  arquivo:linha dos dois lados, saídas reais dos testes e limites
  honestos em `tauri/RESULTADO-B11-D23-CAPTURAS.md`).
  **Proponho fechar este item na revisão do Duet** (criar a caixa já
  marcada) — esta nota não o fecha nem vira caixa nenhuma.

## B.11 — fechamento de paridade (revisão do Duet, 08:25 UTC)

O MARCO "Etapa B FECHADA" foi rejeitado: o critério é paridade 1:1
e restam `[~]`/`[ ]` e visíveis pendentes. A Etapa B segue aberta
como B.11, uma fatia por vez, com suíte do orquestrador em cada
merge. Contagem item a item (**45 `[x]`, 15 `[~]`, 0 `[ ]`**;
B8#10 fechou na fatia 6; B8#9 voltou a `[~]` pela revisão do Duet de
14:25 UTC; o sidechat fechou `[x]` na fatia 10 e voltou a `[~]` pela
revisão somente-leitura do diff (achados B1–B4 em
`tauri/REVISAO-B11-FATIA10.md`); correção na fatia 13). Atualização
da fatia 18 (2026-12-11): **47 `[x]`, 17 `[~]`, 0 `[ ]`** — os dois
itens GeoGebra fecharam na fatia 14, o item do bend no CI virou `[~]`,
e entraram três `[~]` novos das respostas do Duet às DECISÃOs nº 2, 3
e 4 da fatia 17 (no fim desta seção). Atualização das respostas do
Duet de 20:25 UTC: **45 `[x]`, 19 `[~]`, 0 `[ ]`** — os dois itens
GeoGebra voltaram a `[~]` (DECISÃO nº 6 do enquadramento não aceita;
pares da fatia 14b com tamanhos lógicos diferentes dos dois lados);
o item do bend segue `[~]` (tolerância Windows aceita de forma
provisória, patch do bend no CI como próximo passo); o tamanho
inicial da janela entrou como ponto dono fatia janela no item de
geometria. Atualização bend-CI: o item do bend virou `[x]` (patch
pinado no checkout do bend no CI; run `48874488718` com
`ALL PROOFS CHECK` nos três SOs, Windows sem tolerância) —
**46 `[x]`, 18 `[~]`, 0 `[ ]`**. Atualização fatia 15: zoom por
Ctrl+roda/atalhos, página escura, girar e sumário viram `[x]` com os
gestos exercitados dos dois lados nos dois temas — **47 `[x]`,
17 `[~]`, 0 `[ ]`**. Atualização fatia 13 (mesclada depois): o item
ESTADO-CRU virou `[x]` (normalização fiel no save/load dos shims;
regressão diferencial `tests/tear-estado.test.mjs` com 0 divergências
contra `oldSave`/`oldLoad` fiéis); os achados B1/B3/B4 da revisão do
sidechat foram corrigidos na fatia 13 (B2 na fatia 18) e o sidechat
permanece `[x]`. Atualização fatia 19 (mesclada depois): a aba
Livre virou funcional no porte, mas o nº 3 segue `[~]` (par de
tamanhos diferentes e cabeçalho do tutor divergente, ver o item) e
ganhou o sub-item `[~]` de material gerado/promoção (D2/D3) —
**48 `[x]`, 17 `[~]`, 0 `[ ]`**. Atualização fatia curta: nº3
espaços livres `[x]` → **49 `[x]`, 16 `[~]`, 0 `[ ]`**.
Atualização GeoGebra entre sessões: o par a 1191×763 foi aceito
como diferença de motor, mas os dois itens GeoGebra seguem `[~]`
(1100×700 com assentamento + par de menu; ver itens) →
contagem inalterada **49 `[x]`, 16 `[~]`, 0 `[ ]`**. Contagem por
checkboxes das seções de área mais os
sub-itens nomeados desta seção, cada item uma vez, atribuído à parte
de origem (o sidechat conta uma só vez, na B.11). **Atualização
revisão geral B.11 (R15):** a contagem por delta dos parágrafos
acima não é reproduzível (sem mapa sub-item→origem publicado);
passa a valer a contagem mecânica dos checkboxes deste arquivo
(`grep -cE '^[[:space:]]*- \\[x\\]'` e os pares `[~]`/`[ ]`, qualquer
indentação): **42 `[x]`, 10 `[~]`, 0 `[ ]`** — após Biblioteca
`[x]→[~]` (R13), sidechat `[~]→[x]` (reconciliação da fatia 13,
R15), o sub-item `attachChatPDF` `[~]` (R14) e os dois itens
GeoGebra `[~]→[x]` na fatia assentamento (diferença de motor
aceita, par a 1100×700 sem deriva + menu×menu). B8#9 e o sidechat voltaram a `[~]`
pela revisão do Duet de 14:25 UTC (dependem das DECISÃOs nº 6–10,
27 e 28 e do chip/pino visíveis). B7#2 voltou a `[~]` pelo bookkeeping
da revisão do Duet de 12:30 UTC até a fatia 7 produzir o par fiel;
o Duet aceitou a DECISÃO nº 12 na revisão de 16:25 UTC e o B7#2
voltou a `[x]` — a recaptura limpa do diálogo nativo de arquivo
fica `[~]` dono "verificação final" (só pasta sintética, sem
pastas reais). B9#2, B9#3 e B9#5 são sub-itens dos `[~]` de geometria
(seção Casca) e de notify (seção Configuração), com dono
verificação final (Lucas/máquina) — nenhum fecha só com teste
ou CI. Visíveis NÃO aceitas como diferença —
são trabalho da B.11:

- B7#2 indexação de PDF arbitrário/arXiv — **[~]** (fatia 3 da
  **Volta a `[~]` (Duet 16/12 20:37 BRT): evidência com semente B.7, recapturar sem semente** — dono plano-lacunas parte 1 (`tauri/RESULTADO-PLANO-SEMENTE.md`, `a65a61aa`, classe B).
  B.11): o caminho fiel inteiro no porte — diálogo real → cópia →
  índice (`montarIndice` + pdf.js/canvas no próprio documento) →
  confirmação/publicação, com dedupe por sha256 e os estados
  `ocupado`/`cancelado` fiéis; arXiv baixa em Rust
  (`casca_arxiv_baixar`, teto de 100 MB, conferência `%PDF-`, erros
  fiéis) provado com fixture HTTP local — a rede real nunca foi
  exercitada. Prova: `tests/casca-b11-fatia3.test.mjs` (PDF
  sintético de 3 páginas entra, é indexado e o texto
  `termoBuscavelZebra` aparece na busca do corpus) + testes Rust do
  arXiv com servidor loopback. Par visual da estante nos dois temas
  (`153-b11f3-estante-*` × `casca-b11f3-estante-depois-*`): o livro
  importado e indexado pelo porte aparece na 1.5.3 com a mesma capa
  (raster da página 1). O par da tela de confirmação da 1.5.3 não
  foi produzido (o diálogo nativo do Electron não é dirigível na
  prova isolada) — DECISÃO B.11 nº 12. B7#4 captura da página da
  prova e itens sintéticos — segue pendente. Volta a `[~]` pela
  revisão do Duet de 12:30 UTC: a tela de confirmação é visível e
  não tem par do lado fiel; aguarda o julgamento da DECISÃO nº 12.
  Fatia 7 da B.11 (mesclada em 817d141): o par fiel foi produzido
  dirigindo o diálogo nativo por gestos (foto + clique duplo mirado por
  pixels na folha "Ir para a pasta" + clique no Open) —
  `153-b11f7-confirmacao-{claro,escuro}.png` (as fotos do diálogo
  nativo foram apagadas na revisão: mostravam a pasta Downloads real;
  a recaptura na pasta sintética falhou — a folha "Ir para a pasta" não
  confirma com caminho de pasta), com os caminhos que falharam
  registrados em `tauri/RESULTADO-B11-FATIA7.md` (AX bloqueado
  por TCC −1743; Enter/Seta/clique único não confirmam a folha). O
  Duet aceitou a DECISÃO nº 12 na revisão de 16:25 UTC: B7#2 volta a
  `[x]` pelo par fiel da confirmação nos dois temas. A recaptura limpa
  do diálogo nativo de arquivo (painel do sistema, na pasta sintética)
  fica `[~]` dono "verificação final", sem mostrar pastas reais.
- B7a "vencendo hoje" — **[~]** (fatia 3 da B.11): mesma semente
  **Volta a `[~]` (Duet 16/12 20:37 BRT): evidência com semente B.7, recapturar sem semente** — dono plano-lacunas parte 1 (`tauri/RESULTADO-PLANO-SEMENTE.md`, `a65a61aa`, classe B).
  sintética dos dois lados (vencimentos −1/0/+1/+3 dias contra
  hoje, `scripts/semente-b11f3.mjs`); 1.5.3 isolada e porte mostram
  o **mesmo número** nos dois temas — badge "Caderno 2", aba
  "Revisão 2", fila "Para hoje 1 de 2" com os mesmos dois itens
  vencidos (teorema atrasado, derivada de hoje) e os próximos
  "amanhã"/"em 3 dias" (pares `153-b11f3-caderno-*` ×
  `casca-b11f3-caderno-*`); `studyReviewToday` da 1.5.3 devolveu
  `due=2` sobre a mesma semente. A divergência da B.7 era do porte
  (identidade/vencimento), corrigida com a migração legada fiel
  (`sha1(legacyKeySource)` + merge de histórico de
  `review-schedule-identity.cjs`) e `due`=hoje em item novo — a
  semente nunca foi ajustada para esconder divergência.
- B8#3 injeção de imagens do `tool_end` pelo serviço — **[x]**
  (RESULTADO-B11-CHAT, adendo): o tradutor marca o `tool_end` com o
  `source` sintetizado (espelho do `markedImagesOf` fiel) e o histórico
  reinsere a bolha do assistente; testes em
  `tests/casca-tutor-b11.test.mjs` (unidade, histórico e integração com
  o fake produzindo a imagem). Par recapturado nos dois temas dos dois
  lados (`casca-b11-imagem-*` × `153-b11-imagem-*`): a bolha da página
  marcada é a mesma. A causa do alt vazio na recaptura anterior era a
  fixture: o PNG do cenário tinha o CRC do IDAT inválido (quebrava nos
  dois motores; o Chromium pinta o alt da imagem quebrada, o WKWebView
  não). Corrigida a fixture para um PNG válido, a imagem carrega dos
  dois lados; o atributo alt no DOM é igual (sonda temporária provou
  `sources=["mesa-pdf-mark:2:sintetico-b11.pdf"]` →
  `alt="Página 2 de sintetico-b11.pdf com marcas do tutor"` no porte). B8#4 texto de instruções completo ao provedor
  (contrato, perfil e cerca `plot` palavra por palavra) — **[x]**:
  `openCodePrompt` integral no canal real de instruções, byte-igual ao
  da 1.5.3 nos cenários conferidos; testes B.11 com trechos integrais
  citados por arquivo:linha + integração PUT/GET no fake. B8#6 bolha
  do resumo de compactação — **[x]**: os dois fakes guardam o texto do
  resumo e NENHUM dos dois lados mostra bolha (o histórico fiel pula o
  registro); par nos dois temas dos dois lados
  (`153-b11-compactacao-*` × `casca-b11-compactacao-*`) + integração.
  B8#9 catálogo MCP `mesa` completo — **[~]** (fatia 2): as 17 ferramentas
  da sessão principal da 1.5.3 (`mesaTools` de `summa-mcp/tools.mjs:362-391`)
  registradas na mesma ordem com descrições byte-iguais às dos guias fiéis
  (conferidas contra `/tmp/summa-nativo-ref` na fatia); gating `BOOK_ONLY`/
  `PDF_ONLY`/concessões espelhado. Prova: `casca-mesa-b11.test.mjs` (lista +
  uma chamada por ferramenta contra o fake da ponte). Executor da janela
  por ferramenta fica nas DECISÃOs B.11 nº 6–10 de
  `tauri/RESULTADO-B11-FATIA2.md`. Volta a `[~]` pela revisão do
  Duet de 14:25 UTC: o executor por ferramenta está incompleto
  (nº 6 screenshots do medidor, nº 7 runtime de peças, nº 8 figura
  do plot, nº 9 diálogo de revisão, nº 10 ler_pdf completo,
  ler_caderno e ler_livro) — trabalho de porte nas fatias
  seguintes da B.11, não diferença aceita. Fatia 12 fecha nº 7 e
  nº 10 (peças executam de verdade no executor; `ler_pdf` binário
  pelo pdf.js, `ler_caderno` com o parser do `.xopp` e `ler_livro`
  com a sessão `BOOK_ONLY` registrada; provas em
  `tauri/RESULTADO-B11-FATIA12.md`). Fatia 11 executou nº 6 (PNG de
  verdade por impressão nativa escondida, fora do medidor), nº 8
  (plot desenhado e impresso pelo executor) e nº 9 (diálogo do host
  com gravar real ao confirmar), com B1–B17 da revisão parcial
  incorporados, par de capturas dos dois lados nos dois temas e
  testes verdes (`tauri/RESULTADO-B11-FATIA11.md` §3–§5). O revisor
  final (`tauri/REVISAO-B11-FATIA11-FINAL.md`) marcou 4 parciais
  nomeados: B8 (ramo `blob:` sem prova visual distinguível), B14
  (`cursoId` constante `curso-b1` por desenho de curso único), B15
  (clique provado nas capturas, mas a sonda GUI foi removida do
  diff) e B16 (sem a loja em memória de turnos do fiel; degrada com
  log nomeado) — por isso B8#9 segue `[~]`. O achado novo R1 do
  revisor (socket não-bloqueante nunca restaurado em `mesa.rs`)
  foi corrigido com teste de regressão de 4 MiB. Revisão do Duet
  (22:22 UTC): os 4 parciais **não** estão aceitos como diferença;
  dono fatia nova de produto após a 13 — B16 porta a loja em memória
  de turnos como na 1.5.3 com teste do mesmo fluxo dos dois lados;
  B14 prova no código da 1.5.3 (arquivo:linha) se o curso também é
  único lá, e porta multi-curso se não for; B15 sonda GUI volta ao
  diff ou teste automático equivalente (captura sozinha não basta);
  B8 ganha par nos dois temas com um caso em que o `blob:` aparece
  de fato. Fatia dos parciais pós-11 entregue
  (`tauri/RESULTADO-B11-FATIA-B14B15B16B8.md`): B16 porta a loja em
  memória de turnos com o mesmo fluxo provado dos dois lados em teste;
  B14 provou multi-curso na 1.5.3 (`boot-host.mts:260`,
  `course-state-host.cjs:148`) e o escopo passou a usar o curso aberto
  do estado; B15 restaurou a sonda GUI do clique (`revisao11` no boot +
  script que reprova sem o marco `true`); B8 ganhou o par com
  `<img src="blob:…">` de verdade nos dois temas — e a prova achou e
  corrigiu um defeito real do ramo (fetch de `blob:` barrado pela CSP
  no WKWebView; leitura por img+canvas). Revisão do Duet (00:25 UTC):
  os 4 parciais estão aceitos como paridade, com as provas citadas —
  B16 no teste `B16 dos dois lados: mesmo fluxo na loja e no host da
  1.5.3` (`casca-impressao-b11.test.mjs:754`); B14 na referência
  `boot-host.mts:260` (`courseId:live.courseId`) +
  `course-state-host.cjs:148` e no teste `escopo de revisão usa o
  curso aberto do estado, não a constante (B14)`
  (`casca-impressao-b11.test.mjs:811`, estado em `curso-b14-teste`
  grava no balde desse curso); B15 na sonda `revisao11` no diff
  (`shim-boot.mjs:3286`) com `provar-tauri-b11f11.mjs` saindo 1 sem
  o marco `revisao-ok: true` (`:134,148`); B8 no par com `blob:` real
  nos dois temas (`capturas/casca-b11-blob-153-{claro,escuro}.png` ×
  `capturas/casca-b11-blob-figura-{claro,escuro}.png`, magenta
  presente dos dois lados). O item segue `[~]` só pela condição de
  tamanho do par blob: fiel 1800×1336 × porte 2382×1526 — recaptura
  do mesmo tamanho na fatia curta nº3 livres + GeoGebra fiel×fiel
  (dono nomeado, após a fatia seleção/tinta). Fatia curta
  (2026-12-11, `tauri/RESULTADO-B11-FATIA-CURTA.md` §3): o lado fiel
  do blob foi recapturado em 2382×1526 nos dois temas
  (`pixelMagenta=true`); o lado porte não foi recapturado pelo script
  nesta fatia (sonda `figura-ok: true` provada em sonda manual
  isolada; foto em disco 2382×1526 é do agente paralelo). O item
  segue `[~]`; a condição de tamanho igual fecha quando o par do
  porte for recapturado pelo script — dono: orquestrador no merge.
  Recaptura seleção (2026-12-12, `RESULTADO-B11-RECAPTURA-SELECAO.md`):
  as fotos do porte `casca-b11-blob-figura-{claro,escuro}.png` medem
  2382×1526 e o xadrez renderiza nos dois temas, mas a composição
  difere (janela pequena da figura sobre o assistente de primeira
  execução, legenda cortada) contra a janela cheia limpa da fiel —
  segue `[~]`; dono: fatia de capturas/sonda GUI da B.11.
  MID-02 do recheck GeoGebra/mídia (retry da figura): fechado na
  fatia própria (`tauri/RESULTADO-B11-MID02.md`) — a impressão da
  figura no executor repete a captura nativa 5 tentativas com pausas
  de 100–400 ms no erro transitório do compositor, como o
  `captureWithRetry` fiel (`figure-preview.cjs:57-76`), e lança o
  último erro verbatim; a prévia segue com uma captura só, como a
  `activity-preview` fiel. Prova em
  `tests/casca-mid02-retry-figura.test.mjs` (6/6). Nota sem mudança
  de caixa: o item segue `[~]` pelas condições acima.
  Capturas pendentes (2026-12-12, `tauri/RESULTADO-B11-CAPTURAS-PENDENTES.md`):
  o lado do porte foi recapturado **pelo script**
  (`provar-tauri-b11pend.mjs blob {claro,escuro}`, sonda `figura11` com
  `figura-ok: true png=true pixelMagenta=true previewed=true` no DOM nos
  dois temas) em 2382×1526, bounds semeados 1191×763, overlay sobre a mesa
  semeada (sem o assistente por trás). Par mesmo-tamanho dos dois temas
  cumprido dos dois lados (fiel `casca-b11-blob-153-*` × porte
  `casca-b11-blob-figura-*`, xadrez magenta visível nas quatro fotos,
  conferidas uma a uma). Proposta: `[x]` no merge — a caixa segue `[~]`
  até decisão do orquestrador; esta fatia só registra a prova.
  Repreparo 2 (2026-12-12, `tauri/RESULTADO-B11-CAPTURAS-PENDENTES-REPREP2.md`):
  transplante de `e20515e` sobre `d6a2642` como `392c4fc`, sem recaptura
  e sem mudança de caixa — o item segue `[~]` até decisão do orquestrador
  no merge.
  B8#10 captura da prova — **[~]** (fatias 2 e 6; volta de `[x]` na
  revisão de paridade F2, 13/12 — ver nota no fim do sub-item): sessão nova com
  `roundExamId` abre a rodada escopada (`eligible + start` fiel),
  `generate` pergunta ao tutor isolado em estágios, `capture` registra
  a página (teto de 4) e `submit`/`grade` corrigem; prova de integração:
  `casca-prova-b11.test.mjs`. Par GUI dos dois temas dos dois lados
  produzido e conferido na fatia 6 (painel, captura e resultado em
  `tauri/capturas/*b11f6*.png`; sonda `prova` no porte e gestos por
  coordenada CDP na fiel) — fecha a DECISÃO B.11 nº 11; limites (folha
  fixture no fiel, respostas fixas do fake) na DECISÃO B.11 nº 30 de
  `tauri/RESULTADO-B11-FATIA6.md`. Os fakes moram no repo desde a
  fatia 9 (`tauri/testes-fakes/`, com `SUMMA_NATIVO_FAKE_OPENCODE`
  por cima do default; ver `tauri/RESULTADO-B11-FATIA9.md`).
  Nota F2 (13/12): o par original media 2384×1462 (fiel) ×
  2476×1618 (porte) — tamanhos diferentes não sustentam `[x]`.
  A fiel foi recapturada nos dois temas com bounds 1100×700
  (2200×1336, rodada completa exit 0); o porte não recapturou:
  a sonda `prova` trava no `generate` em GUI nos dois temas
  (integração Node do fake verde 3/3; regressão de sonda em GUI
  posterior à fatia 6). Sub-item volta a `[~]`, dono:
  orquestradora — fatia futura corrige a sonda `prova` e
  recaptura só o porte; detalhe em
  `tauri/RESULTADO-B11-F2-PROVA-TAMANHO.md`.
- B9#2 multimonitor interno/externo fino — **[x] no Linux/X11 virtual e no macOS
  físico com escalas mistas** (Retina 2× + TV 1×, 17/12/2026: o porte nasce na
  segunda tela na mesma posição da 1.5.3 nos dois temas;
  [prova](../tauri/RESULTADO-DOIS-MONITORES-MAC.md), pares em
  `tauri/provas-dois-monitores/antes|depois`). No Linux,
  a [prova nos dois temas](../tauri/RESULTADO-SEGUNDO-MONITOR.md)
  confirmou a restauração exata na segunda saída e o retorno
  visível à primária quando a segunda foi desligada. A 1.5.3 falha
  no mesmo cenário; a divergência é uma correção deliberada.
  Wayland e multimonitor no Windows continuam sem prova (dono: **Lucas**).
  `CGDisplayIsBuiltin` (DECISÃO B.11 nº 17) segue provado
  apenas em um monitor macOS e pela matriz Rust.
- B9#3 overlay de barra Win/Linux — **[x]**: sem decorações +
  legenda do shim (DECISÃO B.11 nº 19). Prova em Windows Server 2022
  e Linux KWin/X11: pares 1100×700 nos dois temas, menu, arrasto,
  minimizar, maximizar, restaurar e fechar. A aparência dos botões
  e do popup não é idêntica à da 1.5.3; Wayland não foi provado
  (dono: **Lucas** — Wayland, outros DPIs e 2 monitores).
  [Prova e limites](../tauri/RESULTADO-barra-janela.md).
  Restauração com dois monitores é tratada no B9#2 acima.
- B9#5 `notify` fora do macOS e clique-para-focar com banner
  fotografado — **[~]** (macOS bundle real + Linux/X11 + Windows
  `--no-bundle` provados): no macOS, prova de campo fechada no
  bundle instalado do CI (`dev.fariaexperiments.summa-nativo-tauri`,
  run `49195346450`) com permissão em Ajustes → Notificações,
  banner + clique-para-focar em claro/escuro e supressão em foco
  ([prova macOS](../tauri/RESULTADO-NOTIFY-MACOS-BUNDLE.md);
  DECISÃO B.11 nº 18 fechada). Entrega e clique no banner provados
  em Linux/X11 com dunst e em desktop Windows com o binário sem
  instalador
  ([prova Win/Linux](../tauri/RESULTADO-B11-NOTIFY-WIN-LINUX.md)).
  Falta só o teste com o instalador Windows (NSIS/MSI) (dono: Lucas)
  — não fecha só com teste ou CI.
- B9#8 fullscreen fotografado — **[~]** (fatia 4): entrou pelo
  **Volta a `[~]` (Duet 16/12 20:37 BRT): evidência com semente B.7, recapturar sem semente** — dono plano-lacunas parte 1 (`tauri/RESULTADO-PLANO-SEMENTE.md`, `a65a61aa`, classe B).
  item de menu nativo "Tela cheia" clicado por coordenada (o
  caminho que substitui ⌃⌘F e o clique no verde da B.10);
  geometria `68,49,1192,763` → `0,29,1280,803` e fotos nos dois
  temas conferidas (`tauri/capturas/casca-b11f4-fullscreen-{claro,escuro}.png`,
  DECISÃO B.11 nº 20). Par do lado fiel não produzido nesta
  fatia. Adendo F5 (13/12): par fiel × porte nos dois temas
  produzido (`tauri/capturas/par-fullscreen-{claro,escuro}.png`,
  menu Visualizar aberto dos dois lados em
  `par-fullscreen-menu-{claro,escuro}.png` — os dois "Tela cheia"
  (`🌐F` e `⌃⌘F`) no macOS, item novo do porte em `menu.rs`);
  geometria idêntica `0,29,1280,803` dos dois lados e temas,
  mesmas caixas; resíduo do painel direito é estado de semente
  (tutor desligado no porte × ligado na fiel), rastreado no item
  do tutor desligado — `[x]` mantido com o par
  (`RESULTADO-B11-F5-FULLSCREEN.md`).
- Sidechat/passividade — **[x]** (fatia 5 da B.11): hosts
  `sidechat-*`/`passivity-*` refeitos nos shims do porte com os
  núcleos Bend espelhados em JS puro, detach em segunda janela
  Tauri dedicada e pares de capturas 1.5.3 × porte nos dois
  temas (DECISÃOs nº 21–29 do `RESULTADO-B11-FATIA5.md`). Correção dos
  achados B1–B4 da revisão somente-leitura (B2 na fatia 18; B1/B3/B4
  na fatia 13): autorização `.xopp` no restore do curso, admissão do
  `.xopp` decidida no JS e janela solta `400 × altura da área útil`
  nos dois temas (`tauri/capturas/par-fatia13-solta-{claro,escuro}.png`).
- Nº 2 da fatia 17 — normalização do estado do app — **[x]** (resposta
  do Duet 18:30 UTC, aceita com condição): o diferencial tear da fatia
  18 provou divergência do save/load do porte contra `oldSave`/`oldLoad`
  fiéis (10/10 propriedades): sem clamp, coerção ou default nos dois
  lados — `undefined` apaga campo, fora de faixa grava cru, string
  numérica grava como string, NaN/Infinity viram `null`, draft acima
  do teto grava inteiro, tema fora da whitelist persiste (bug
  `ESTADO-CRU` em `tauri/RESULTADO-B11-FATIA18-TEAR.md`; o
  `casca_gravar_estado` do Rust só valida JSON ≤ 1 MB). Correção na
  fatia 13: normalização no save/load dos shims com a semântica de
  `state.core` (`tauri/casca-real/estado-shim.mjs`); a regressão é o
  diferencial do tear (`tauri/tests/tear-estado.test.mjs`, 0
  divergências contra `oldSave`/`oldLoad` fiéis) e fecha o item.
- Nº 3 da fatia 17 — espaços livres — **[x]** (fatia 19, fechado na fatia curta): a aba
  Livre é funcional no porte — loja de sessões livres em
  `estado.json` (o campo `free:{}` implementado), importação de
  PDF para a área gerenciada (comandos Rust
  `casca_free_material_*`) e boot direto por
  `SUMMA_NATIVO_CASCA_LIVRE=1`; par 1.5.3 isolada × porte nos dois
  temas em `tauri/capturas-prova-b11f19/`. O agente marcou `[x]`,
  mas o orquestrador reverteu no merge: o par tem tamanhos
  diferentes (2382×1526 × 3200×1606 — nenhum `[x]` visual com par
  de tamanhos diferentes) e o cabeçalho do tutor difere
  (`Sessão` na fiel × `Conversa 1` no porte, selo `Caderno 1` da
  semente do porte). A fatia curta refez o par na mesma janela
  lógica (2382×1526 os dois lados) com cabeçalho igual — nota
  abaixo; o orquestrador conferiu os tamanhos via `sips` e olhou
  as quatro fotos nos dois temas. Julgamento final do Duet. Provas:
  `tests/casca-b11-fatia19.test.mjs` (26 testes) + caso de janela
  `casca-livre`. Ver `tauri/RESULTADO-B11-FATIA19.md`
  (DECISÕES D1/D4).
  - Material gerado pelo tutor e promoção a matéria — **[x]**:
    `freeSaveMaterial`/`courseSaveMaterial` e
    `freePromote`/`freeAddMaterial` validam como o fiel e recusam
    com código nomeado (DECISÃO D2: sem `printToPDF` no WKWebView;
    DECISÃO D3: a transação de promoção opera sobre cursos reais,
    fora do curso sintético único do porte). Dono: fatia do
    material PDF/promotion. Fatia curta (2026-12-11): D2/D3 seguem
    `[~]` sem prova nova — dono e fatia inalterados acima.
    B.11 D2D3 (2026-12-12): D2/D3 implementados e provados no porte
    (ver `tauri/RESULTADO-B11-D2D3.md`); seguem `[~]` até o
    orquestrador marcar no merge.
    MediaBox medido nos dois lados (2026-12-12, orquestrador):
    fiel = 594,96×841,92 pts (A4 de verdade; sonda Electron isolada
    `printToPDF` com as opções fiéis + `@page size:A4`, `pdfinfo`
    conferiu 2 páginas A4) × porte = 794×1123 pt (px CSS usados como
    pt: `/MediaBox [0 0 794 1123]` em `material_pdf.rs:691`, teste em
    `:1046`, `pdfinfo` 794×1118 medido no RESULTADO-B11-D2D3:89).
    Diferença física de ~33% na folha exportada: virou DECISÃO no
    MARCO da R8; sub-item segue `[~]` com o mesmo dono acima.
    MediaBox n37 (2026-12-12, decisão nº 37 do Duet): porte corrigido
    para A4 em pt igual ao fiel — `material_pdf.rs` emite
    `/MediaBox [0 0 594.96 841.92]` em todas as folhas (stream escalado
    ×72/96, fatiamento na altura de conteúdo do `@page`, 259 mm) e a
    prova pareada isolada com a mesma matéria sintética conferiu
    `pdfinfo` 594,96×841,92 pt e 4 páginas dos dois lados (ver
    `tauri/RESULTADO-B11-MEDIABOX-N37.md`). Merge do orquestrador
    (2026-12-12): prova pareada verde dos dois lados (MediaBox A4 e
    4 páginas, mesma matéria sintética) sobre a implementação D2/D3
    já aceita; sub-item vira `[x]`. Adendo F6 (13/12): par
    visual do menu da sessão livre aberto dos dois lados nos
    dois temas, em estados iguais (material semeado aberto,
    tutor ligado) — `Montar PDF` / `Adicionar à matéria…` /
    `Criar matéria` nos dois lados
    (`capturas/par-f6-material-menu-{claro,escuro}.png`,
    `RESULTADO-B11-F6-MATERIAL-MENU.md`); `[x]` mantido com o
    par (o D2D3 original provou por sonda+arquivo, sem menu
    aberto).
    Linux (Rust A4): quatro saves de campo (Livre e matéria,
    claro e escuro) sem janela de impressão visível. Na mesma
    semente sintética, WebKitGTK e Electron fizeram 4 folhas A4
    (595×842 pt contra 594,96×841,92 pt). WebKitGTK quebra a
    segunda e a terceira página um parágrafo antes e o texto
    extraído perde a ligatura em “reflexão”; os 60 parágrafos
    constam e as páginas renderizadas não estão vazias. A
    equivalência exata entre motores segue `[~]`, dono:
    **Duet** (decisão após a prova Linux do Devin). A tentativa
    de CSS (orphans/widows) não mudou as quebras: os parágrafos
    32 e 49 continuam na folha seguinte em relação à fiel.
    [Resultado da prova](../tauri/RESULTADO-ITEM6-PDF-LINUX-QUEBRAS.md).
    Quebras diferentes são deslocamento de layout; só vira
    `[x]` ao igualar com prova.
  - Correção da fatia curta (`tauri/RESULTADO-B11-FATIA-CURTA.md` §1):
    a causa do cabeçalho era texto/lógica do porte, não semente — o
    `connect` servia a loja fake (`Conversa N`,
    `casca-real/apoio-shim.mjs:313`) em vez do índice livre; embrulho
    aditivo em `casca-real/shim-boot.mjs` serve o índice livre na mesa
    livre (como o `courseSessions()` fiel) e a guarda em
    `casca-real/estudo-shim.mjs` tira a semente B.7 do escopo livre
    (selo `Caderno 1`). Par refeito no mesmo tamanho
    (2382×1526 os dois lados e temas em
    `tauri/capturas-prova-b11f19/`), cabeçalho `Sessão` e `Caderno`
    sem selo dos dois lados; caso `casca-livre` verde com a foto nova
    (2382×1526). Orquestrador no merge: item principal volta a
    `[x]` (par do mesmo tamanho conferido por `sips` e olhado nos
    dois temas); D2/D3 acima seguem `[~]`.
- Nº 4 da fatia 17 — `verify:flow` × `test:janela` — **[~]** (resposta
  do Duet 18:30 UTC, aceita se equivalente): o `test:janela` cobre os
  temas claro/escuro, parcial chat (`chat-formulas`; o fluxo fiel
  afirma o texto exato da resposta) e livros (leitor por PDF semeado
  via env, sem o gesto de importação). A fatia 19 somou os casos de
  boot da casca `casca-livre`/`casca-curso` (linha REAL do boot +
  pixel, rodados verdes) e a tabela passo a passo dos 8 fluxos em
  `tauri/RESULTADO-B11-FATIA19.md` §3. Sem caso no harness seguem:
  primeira-abertura, configuracoes, modelo-recusado, conta-recusada,
  erro-generico e compactacao-falha — cobertos parcialmente por
  testes npm e capturas das fatias 1/6/8/B.6 e da fatia 16, não pelo
  `test:janela` (sem driver de gestos no macOS). Dono: harness de
  janela (driver macOS).
- Abrir no quadro a partir da peça da matéria (R9, revisão geral B.11):
  método `quadroOpenFromCourse` no shim (`casca-real/quadro-abrir-shim.mjs`,
  espelho do `quadro-open-host.cjs` fiel) delegando à loja de atividades por
  conversa e às sessões livres — cópia ligada na aba com o estado do disco
  ou o pendente do cartão (carimbos comparados como no fiel), erros de
  texto plano fiéis; par visual do fluxo pendente (dono: fatia de
  capturas/sonda GUI). Detalhe em `tauri/RESULTADO-B11-R9.md`.
  Par porte capturado (fatia capturas-porte,
  `tauri/RESULTADO-B11-CAPTURAS-PORTE.md` §4): peça aberta na aba do
  quadro da Livre nos dois temas, pixel-idêntica ao fiel — via
  fallback da sonda (host direto + escopo alinhado antes da aba);
  o caminho real do cartão não foi exercitado na GUI do porte
  (limite registrado na fatia, DECISÃO nº 3). Sem caixa neste item.

Respostas do Duet às 28 (B.7/B.8/B.9): não-visíveis aceitas (B7#1,
#3, #6, #7, #8; B8#1, #2, #5, #7, #8; B9#1, #4, #6, #7, #9). B7#5
(busca só no corpus isolado) aceita só no experimento; na produção
a busca é no vault real — fica `[~]` com dono **transferência**,
registrado em "Lacunas de verificação". B9#10 fechado pela captura
`b10-foco-tab.png`. As DECISÃOs D2–D9 da B.10 foram reenviadas ao
Duet em lista própria; nenhuma visível vale como aceita até a
resposta dele.

## Prova visual da B.1 (2026-12-10, pelo orquestrador)

- `tauri/capturas/paridade-b1-claro.png` e `paridade-b1-escuro.png`:
  lado a lado 1.5.3 (Electron, HOME/runtime isolados, curso sintético,
  modal de novidades já visto) × casca Tauri B.1, nos dois temas.
  Mesma árvore, textos e temas nos itens `[x]` da casca acima.
- Diferenças visíveis no par, todas já marcadas como stub de parte
  dona: tutor desligado × chamando/automático (parte chat), botão
  Conferir ausente no Tauri (parte Conferir), título/barra de janela
  (parte config). Nenhuma é corte aceito.
- Nota B.11 R2P2 (2026-12-12, revisão geral B.11 rodada 2 — itens
  R2-14, R2-15 e R2-16; sem caixa própria): a cópia de material para
  o curso volta a tentar 500 nomes candidatos como a fiel
  (`MAX_ATTEMPTS` de `free-workspace-record.cjs`), o `estado.json`
  passou a ser gravado pelos dois escritores (save do renderer e modo
  mini) pela escrita atômica compartilhada no padrão do `atomicWrite`
  fiel (temporário vizinho único + rename), e o teto do Markdown do
  PDF do material voltou a contar caracteres e bytes nos dois tetos
  fiéis. Cada correção com teste de regressão nomeado provado vermelho
  antes do fix. Suítes desta fatia: cargo 170 passed com 1 ignored,
  npm 551 pass sem falhas, fidelidade 673 ok. Detalhe fiel × antes ×
  depois com arquivo:linha em `tauri/RESULTADO-B11-R2P2.md`; esta nota
  não muda contagem — quem julga caixa é o orquestrador no merge.
- Nº 27 — B.11 revisor P2-fixes, repreparo 2 (2026-12-12, branch
  `t3/b11-revisor-p2fixes-reprep2` sobre `d6a2642`): transplante dos 5 P2
  de código da revisão somente-leitura da mainline já preparados em
  `t3/b11-revisor-p2-fixes-prep` (`f30da13`), um commit por item
  (`4c793b4` teto UTF-16 do PDF, `1839487` Markdown só-espaços no trim
  fiel, `6bc97b5` retry de rename no Windows na escrita atômica,
  `1a0beed` normalize fiel na fusão do restore, `8570f7b` fase 2 do
  restore com a fase 1 falha), cada um com teste nomeado
  vermelho→verde provado no oráculo v1.5.3 na prep. Suítes deste
  repreparo: npm 592 pass sem falhas, fidelidade 673 ok, check de
  sintaxe ok em 251 arquivos; cargo pendente por congestionamento da
  trava pesada (a prova é a suíte do merge — detalhe no RESULTADO).
  Mapa antigo→novo, conflitos (nenhum) e decisões D1–D5 herdadas da
  prep, pendentes de julgamento no merge, em
  `tauri/RESULTADO-B11-REVISOR-P2FIXES-REPREP2.md` (o detalhe fiel ×
  antes × depois da prep, transplantado, está em
  `tauri/RESULTADO-B11-REVISOR-P2FIXES.md`); esta nota não muda
  contagem nem vira caixa — quem julga caixa é o orquestrador no merge.

## Nota 2026-12-14 23:25 BRT (Duet) — histórico de conversas

Novo `[~]` no Chat do tutor: "histórico de conversas/sidechats/activities da 1.5.3 não exibido no porte", dono **orquestradora**; é lacuna de paridade, não diferença aceita, e fecha antes do 1:1. Decisão A do Duet: a migração para `Summa Nativo` copia e preserva esses dados, e a fatia "leitor de conversas e histórico do tutor" fica na fila logo depois da fatia de altura de linha. Contagem mecânica por checkboxes (qualquer indentação): **41 `[x]`, 15 `[~]`, 0 `[ ]`**.

## Nota 2026-12-15 02:10 BRT — PDF Linux (títulos) e Estatísticas

- Novo `[~]` no Leitor de PDF: títulos impressos no Linux com caixa ~6,8%
  maiores que na 1.5.3 por arredondamento do WebKitGTK (medida por
  `pdftotext -bbox` em PDFs reais — h2 "Parte" 39,54×19,65 pt na fiel ×
  42,25×21,00 pt no porte; h1 217,54×22,80 × 230,07×24,36 pt); a
  afirmação anterior de "~3,3% menores" não confere (títulos não herdam a
  fonte 10,64 pt do corpo). Dono: Lucas. Quebras e escala do corpo iguais.
- Estatísticas: par de altura-linha inválido por relógio divergente; não
  marcar `[x]`; recaptura com relógio congelado na fila antes do leitor de
  conversas.
- Contagem mecânica por checkboxes (qualquer indentação): **41 `[x]`, 16
  `[~]`, 0 `[ ]`**.

## Nota 2026-12-15 04:05 BRT — retomada legada e Estatísticas restantes

- Novo `[~]` no Chat do tutor: **retomar conversa legada da 1.5.3**, dono
  **porte** (leitura já entregue por `t3/leitor-conversas`; retomada real
  em fatia própria, antes do 1:1).
- Estatísticas segue `[~]` com as diferenças restantes listadas (tooltip,
  `title="Fechar"`, caixa do ×, marcador redondo); fatia
  `estatisticas-restantes` na fila.
- Contagem mecânica por checkboxes (qualquer indentação): **42 `[x]`, 16
  `[~]`, 0 `[ ]`** (Estatísticas `[~]→[x]` em 15/12 após `estatisticas-restantes`).

## Nota 2026-12-15 09:45 BRT — retomada legada (opencode) e leitor

- Fechado o `[~]` **retomar conversa legada da 1.5.3** somente para `opencode`
  estabelecido: principal mesclada em `3ef1ca2` (CI `49517909387`) e sidechat em
  `83912ef` (CI `49538994632`), com arquivos legados intocados byte a byte e
  adoção nas lojas próprias (Decisão A do Duet).
- O `[~]` **histórico de conversas/sidechats/activities da 1.5.3 não exibido no
  porte** (aberto em 14/12 para a fatia `leitor-conversas`) foi fechado: a fatia
  foi mesclada em `8502332` (CI `49499163816`) e já exibe os três acervos.
- Novo `[~]` **pi / claude / opencode não estabelecido**: seguem somente leitura
  no porte por decisão do Duet (15/12 09:21 BRT).
- Contagem mecânica por checkboxes (qualquer indentação): **45 `[x]`, 14 `[~]`,
  0 `[ ]`** (19/12: `notEncrypted` virou `[x]` no Lote F, `12ed202f`;
  antes 44/15/0).

## Cromo nativo (fora da paridade da página)

Diferenças de pintura/comportamento do próprio SO ou do motor (mesmo
conteúdo, mesma semântica; não são diferença de paridade da página):

- Tooltip nativo de `title` desenhado pelo motor ao passar o ponteiro
  sobre barras/× das Estatísticas (Chromium × WebKit): o texto é o mesmo
  do `title`; a caixa e a posição são do motor de cada lado. O par de
  Estatísticas (`26ed01e`) prova os dois lados no mesmo estado sem
  tooltip aberto; com hover real cada motor desenha o seu. Registrado
  pelo Duet (15/12) como cromo nativo, não diferença de paridade.

## Nota 2026-12-15 14:10 BRT — PDF Linux títulos fechado

- `pdf-linux-titulos` mesclado em `467d4c6` (CI fase-1 `49591433083` verde 3 SOs):
  o item `[~]` "PDF Linux títulos ~6,8% maiores" vira `[x]` com as medições e
  limites declarados acima.
- Contagem mecânica por checkboxes (qualquer indentação): **45 `[x]`, 14 `[~]`,
  0 `[ ]`** (PDF Linux `[~]→[x]` em 15/12 após `pdf-linux-titulos`).
