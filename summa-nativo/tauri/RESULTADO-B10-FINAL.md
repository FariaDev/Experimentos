# Resultado B.10 (final) — atualizador de produção, pacotes offline, TCC e resíduos

Etapa B.10, a parte final do porte Summa 1.5.3 → Tauri 2: o
atualizador sai da feature de teste e fica pronto para ligar (sem
endpoint nem chave reais, que moram fora do repo), o GeoGebra e o
pdf.js ganham decisão medida de empacotamento, a permissão de tela é
medida na identidade do `.app` empacotado, os resíduos nomeados das
etapas B.2–B.9 são fechados ou viram DECISÃO com dono, e o adendo do
orquestrador (revisão do Duet) é incorporado: commits sem trailer;
B7a vencendo-hoje com a mesma fonte fiel; B7b `.bak` do quiz; B8c
texto `opencode.permission.refused`; B5#7 erros do Conferir em EN;
flaky do `cargo test` nomeado, corrigido e varrido em loop; capturas
restantes tentadas por `screencapture` do `.app`.

## 1. Atualizador de produção

A configuração de produção mora em
[src-tauri/tauri.updater.conf.json](src-tauri/tauri.updater.conf.json),
fora da feature de teste: endpoint placeholder nomeado
`https://atualizador.example.invalid/summa-nativo/latest.json`,
chave pública placeholder minisign bem-formada (comentário
`SUBSTITUIR-PELA-CHAVE-DE-PRODUCAO`, chave zerada) e
`createUpdaterArtifacts: true`. A feature de produção é
`atualizador` ([Cargo.toml](src-tauri/Cargo.toml) -
`atualizador = ["dep:tauri-plugin-updater"]`); a de teste segue como
alias (`atualizador-teste = ["atualizador"]`), e os overlays
`tauri.updater-teste*.conf.json` da A.4 não mudaram. O código Rust
do fluxo (check→download→install→relaunch em
[lib.rs](src-tauri/src/lib.rs), progresso `casca-update-progress`,
recusas nomeadas `updateCancel`/`updateRestart` no shim) é o mesmo
nos dois modos; o marcador `ATUALIZADOR_BUILD` distingue o build no
espelho de estado.

Onde mora o que falta ligar (fora do repo, por escolha):

- **Chave privada de produção**: arquivo minisign gerado com
  `tauri signer generate`, guardado fora do git (no Mac do Lucas,
  `~/.config/summa-nativo/atualizador.key`, 0600; no CI, secret com
  o mesmo nome da A.3). O build de produção a referencia só por
  `TAURI_SIGNING_PRIVATE_KEY`/`TAURI_SIGNING_PRIVATE_KEY_PASSWORD`
  no ambiente — a CLI aceita caminho nesse env. Nenhuma chave
  privada esteve em arquivo rastreado (conferido por grep antes dos
  commits).
- **Endpoint e chave pública reais**: entram trocando os dois
  placeholders do overlay de produção (o `.invalid` e a chave
  zerada) no repo da Summa, quando o Lucas tiver o destino HTTPS.

Provas (builds pela trava `comum/pesado.sh` com
`CARGO_TARGET_DIR` no cache compartilhado, código final):

- **Fluxo a partir do build configurado para produção**: build
  `--features atualizador` com o overlay de produção, somado a um
  overlay local (só desta prova, fora do repo) que aponta endpoint
  e chave pública para o servidor de teste da A.4 — o harness
  `test:atualizador` sobre esse `.app` 0.1.0 deu **3/3 PASS**
  (update 0.1.1 com download, instalação e relaunch em pid novo;
  sem-versão-nova sem download; assinatura corrompida recusada com
  `The signature verification failed`). O conjunto de teste da A.4
  (feature `atualizador-teste`, overlays da A.4) foi refeito com o
  código final e o mesmo harness repetiu **3/3 PASS** no work de
  teste (artefatos em
  `~/Library/Caches/summa-nativo/atualizador-teste-work/` durante as
  provas; apagados no fechamento pelo piso de disco — reconstruíveis
  com os builds da A.4; o work de produção chegou a existir e foi
  apagado pelo mesmo motivo depois da prova 3/3 registrada aqui).
- **Build normal limpo**: o `.app` sem nenhuma feature (build
  assinado de
  [scripts/build-macos-assinado.sh](scripts/build-macos-assinado.sh))
  foi conferido por busca no binário: sem o endpoint de teste
  (`127.0.0.1:18765`), sem `summa-nativo-teste`, sem a chave pública
  de teste e sem o placeholder de produção — o plugin do updater
  só entra com a feature.
- **Build de produção pelos placeholders**: o binário com
  `--features atualizador` + overlay de produção contém o endpoint
  `.invalid` e a chave pública placeholder completa, e **não**
  contém endpoint nem chave de teste (busca binária completa dos
  dois lados, saída no log da etapa).

## 2. GeoGebra e pdf.js: decisão medida (sem resources)

**GeoGebra — mantém o cache isolado conferido (DECISÃO B.10-D2).**
O pack offline oficial (5.4.938.0, o mesmo pin da B.4) mede **32 MiB
compactado / 116 MiB extraído**; embuti-lo como `resources` faria o
`.app` de ~21 MiB passar de ~137 MiB (extraído desse jeito) ou
exigiria extração em tempo de execução (zip em resources). O
comportamento fiel da 1.5.3 é o pacote externo pinado e conferido
por versão+sha256 — não embutido — e a licença do pack
(`README.txt` do pacote: cópia/distribuição para fins
não-comerciais) desaconselha redistribuir 116 MiB dentro de cada
instalador sem necessidade. O porte já serve o pack de qualquer
pasta conferida (`SUMMA_NATIVO_GGB_PACK`, senão o cache isolado em
[ggb.rs](src-tauri/src/ggb.rs)), então o modo "pacote ao lado do
app" é o mesmo código do modo cache: a equivalência de comportamento
(servir `/pack/...` pelo protocolo `mesa-ggb://`, web quando não há
pack) já está provada na B.4 nos dois modos. **Dono: repo da Summa
(pós-Etapa-B)** — se um dia quiser zero-download, o custo medido é
+116 MiB no `.app` (ou +32 MiB com extração na primeira abertura) e
a decisão de licença é do Lucas.

**pdf.js — mantém `frontendDist` + rewrite no shim (DECISÃO
B.10-D3).** O que o leitor serve hoje mede **3,8 MiB**
(`dist/pdfjs-dist`) + **2,1 MiB** (`dist/pdfjs-worker`), já dentro
do `frontendDist` e servido pelo protocolo `tauri://localhost` —
mover para `resources` duplicaria ~5,9 MiB e ainda exigiria um
protocolo próprio lendo do diretório de recursos, sem tocar o
renderer fiel. O rewrite de caminhos no shim gerado (destino B.2
nº 2) custa zero em tempo de execução e está provado desde a B.2
(PDF pintando, busca, impressão). Custo de trocar de ideia depois:
~5,9 MiB duplicados + um handler de protocolo a mais. **Dono:
etapa de empacotamento do repo da Summa.**

## 3. Permissão de tela (TCC) no `.app` empacotado

Comportamento **medido** na cópia do `.app` assinado (bundle id
`dev.fariaexperiments.summa-nativo-tauri`, identidade própria):

- No boot, a disponibilidade de captura é consultada e logada
  `captureAvailable=true` — ou seja, **nesta máquina já existe
  concessão** para este bundle id + identidade de assinatura
  (concedida em provas anteriores da B.4/B.5 com a mesma
  identidade; o TCC grava por bundle+assinatura, e a cópia `ditto`
  preserva os dois).
- O primeiro Conferir da sessão (botão Conferir do composer) entra
  no caminho real (`captureReady`: "listar e capturar a janela do
  Conferir") **sem prompt do sistema** em 3 s de observação, e o
  fluxo avança ao aviso de programa-alvo ("Abra a resolução no
  Xournal++ e mantenha a janela não minimizada…", fotografia
  `b10-tcc-conferir.png` em
  `~/Library/Caches/summa-nativo/casca-b10-prova/`). Nenhum prompt
  espúrio, nenhum erro: a recusa nomeada (`err.capture.permission`,
  nos dois idiomas pelo adendo B5#7) continua sendo o caminho
  quando a permissão falta.

O que **não** foi fotografado: a experiência de primeira execução
(prompt do macOS pedindo Gravação de Tela com o motivo, como o host
fiel) — impossível nesta máquina sem revogar o grant, e revogar
exigiria mexer na máquina do usuário fora do escopo. Segue `[~]`
com **dono: verificação final em máquina limpa (com o Lucas)** —
lá o primeiro Conferir deve mostrar o prompt do sistema para o
bundle id próprio, que é exatamente a identidade que esta etapa
mede como disponível.

## 4. Resíduos nomeados (B.9/B.2) e capturas restantes

Todas as tentativas abaixo no `.app` copiado com identidade própria
(`SummaTauriB10.app`), por `screencapture` da janela ou da tela
inteira (fotos em `~/Library/Caches/summa-nativo/casca-b10-prova/`;
cópias commitadas pelo orquestrador em
[capturas/](capturas/) como `b10-*.png`).

- **`rolagem_fim` dirigindo o scroll real — FECHADO `[x]`.** A sonda
  mora dentro da casca (`dirigirRolagemCasca` em
  [shim-boot.mjs](casca-real/shim-boot.mjs)): com
  `SUMMA_NATIVO_CASCA_ROLAR=1`, ela espera o contêiner rolável do
  leitor presente no DOM (a mesa tem três leitores com contêineres
  distintos — livro `.livros-vista`, prévia do estudo livre
  `#free-pdf-form .pdf-view-scroll`, painel do curso — e as duas
  primeiras sondas por seletor literal falharam nisso), rola esse
  elemento em passos de 0,9 tela e só então emite `rolagem_fim`.
  Prova: `PASS rolagem_fim [primeira_pintura,
  primeira_pagina_pdf, rolagem_fim]`; o fim logado foi
  `passos=80` (teto da sonda), `scrollTop=46560`,
  `scrollHeight=1091385`, `clientHeight=647` no PDF sintético de
  1000 páginas. O caminho de falha agora despeja o inventário do
  DOM (título + classes pdf/page/vista/folha com filhos e alturas,
  em pedaços porque o log corta em 160 chars) — foi esse inventário
  que nomeou o contêiner real.
- **Fullscreen fotografado — `[~]` (tentativas nomeadas).** (1)
  ⌃⌘F via CGEvent: a webview tratou como busca do leitor ("Buscar
  neste PDF…" abriu; geometria inalterada `68,49,1192,763`).
  (2) Clique CGEvent no botão verde: o hover ⤢ aparece na foto
  (`b10-fullscreen-depois.png`), mas a janela não entrou em
  fullscreen (geometria idêntica antes/depois). A configuração da
  janela não declara `resizable`/`fullscreen` (defaults do Tauri),
  então a causa é da automação, não de configuração provada.
  **Dono: parte final/testes** (DECISÃO B.9 nº 8 mantida).
- **Banner de notificação — `[~]` (tentativa nomeada).** Pergunta
  enviada ao tutor fake com a janela sem foco; o turno concluiu no
  app ("Trabalhou por 1s · 1 busca", resposta no chat) e a captura
  de tela aos ~16 s (`b10-banner-tela.png`) **não mostra banner do
  sistema**. Causas nomeadas: a vida útil de um banner é menor que
  a espera da sonda e/ou a autorização de notificação não está
  concedida a esta cópia nesta máquina. O clique-para-focar está
  compilado (DECISÃO B.10-D5). **Dono: verificação final/testes**
  (conceder a permissão e fotografar com espera < 5 s).
- **Foco/Tab — parcial fotografado.** 6×Tab via CGEvent levou o
  foco ao campo Buscar (anel visível + tooltip "Buscar uma ação
  pelo nome", `b10-foco-tab.png`): a travessia de teclado dentro da
  casca funciona e é visível. A auditoria completa (ordem inteira,
  leitores de tela/AX) segue `[~]` — **dono: parte final/testes**
  (DECISÃO B.9 nº 10 mantida).
- **Estatísticas, iframe de atividade e página da prova — não
  tentadas nesta etapa** além das provas unitárias já existentes
  (B.7/B.8). Seguem como estavam, com os donos do inventário abaixo
  (página da prova: parte chat/prova, DECISÃO B.8 nº 10).

### DECISÃOs B.10

- **D2 (GeoGebra) e D3 (pdf.js)**: seção 2.
- **D4 — `notify` fora do macOS.** A entrega segue só no Mac
  (`casca_notificar` pelo UNUserNotificationCenter); Windows/Linux
  não têm caminho no porte. **Dono: parte final Win/Linux do repo
  da Summa** (o CI da A.3 já sobe os três SOs; falta o backend de
  notificação de cada um).
- **D5 — clique-para-focar da notificação.** O delegate UN
  (`DelegateFoco` em [notificacao.rs](src-tauri/src/notificacao.rs))
  foca a janela ao clicar no banner quando o clique é entregue ao
  app; o banner fotografado segue lacuna de automação (seção 4).
  **Dono: verificação final/testes** — o caminho está compilado e
  o registro `REAL desk.notify` sai no shim.
- **D6 — multimonitor fino.** O `Monitor` do Tauri não expõe o
  `internal` do Electron; externo = não-primário, o mesmo fallback
  que o código fiel já usava (DECISÃO B.9 nº 2 mantida). Os
  monitores são logados no boot (`[casca-monitores]` em
  [lib.rs](src-tauri/src/lib.rs)). **Dono: parte final** — refinar
  exige a ocorrência física do monitor interno nomeada pela API do
  SO, fora do que o Tauri expõe hoje.
- **D7 — ouvintes de hosts próprios seguem stubs nomeados.** Na
  casca, fechou o que é da casca: `endereco` (real), `onSaveFlush`
  (fechar faz flush e só então fecha), `onCaptureAvailability`,
  `onUpdateAvailable`, `onUpdateProgress`, `onDeskSaveStuck`
  (watchdog de 3 falhas de save) viraram reais na B.10. Seguem
  registrados-e-mudos, cada um com o dono do seu host próprio:
  `onAmbitusPage`/`onAmbitusPageThumb` (host Ambitus),
  `onPhoneEvent` (host Phone), `onLinkConfirm` (host de
  confirmação de link), `onReviewProposal*` (host de propostas de
  revisão), `onTutorMaterial` (host de materiais do tutor),
  `onSidechatEvent` (host do sidechat), `onLivrosProgresso`
  (progresso de importação dos Livros) e
  `onOpenCodeInstallProgress` (instalador do OpenCode).
  **Dono: hosts próprios pós-Etapa-B, um por canal** — nada da
  casca: o renderer escuta, o shim registra e loga `STUB desk.*` com
  dono, nunca silêncio.
- **D8 — fullscreen e foco/AX.** Tentativas na seção 4: fullscreen
  não entrou por automação (⌃⌘F virou busca; clique no verde só
  fez hover) e a auditoria AX completa não coube; foco/Tab parcial
  fotografado. Segue `[~]` com **dono: parte final/testes**
  (DECISÃOs B.9 nº 8 e nº 10 mantidas).
- **D9 — `updateCancel`/`updateRestart` recusados pelo nome.** O
  plugin do Tauri não expõe cancelar download nem reiniciar sob
  comando depois de instalado sem fechar; o shim responde com a
  recusa nomeada em vez de fingir sucesso (a recusa é logada
  `STUB desk.updateCancel` com o motivo). Se o fluxo de produção
  quiser esses dois gestos, **dono: parte final do atualizador**,
  sobre uma versão do plugin que os exponha.

### Adendo do orquestrador (revisão do Duet)

- **Atribuição**: commits desta etapa **sem** a linha
  `Co-Authored-By` (revogado no adendo; os commits anteriores
  ficam como estão).
- **B7a — vencendo hoje lê as mesmas fontes fiéis.** A causa
  medida na B.7 era a identidade do item: o porte ligava a
  tentativa e a dificuldade na chave do id, e a 1.5.3 (que lê as
  marcas do `study.json` com a identidade
  `sha1(keySource(pergunta, nome, página, caminho, exercício))` do
  núcleo gerado — `review-schedule-identity.cjs` fiel) recriava os
  itens como vencendo hoje. O `estavelId` do porte agora usa
  `scheduleCore.keySource` do núcleo gerado
  ([estudo-shim.mjs](casca-real/estudo-shim.mjs)), com teste nos dois
  sentidos (o id novo é o sha1 fiel; o id da junção antiga não
  coincide). A prova visual com o mesmo runtime dos dois lados
  (1.5.3 isolada × Tauri, mesmos dados semeados) **não** foi feita:
  abrir as duas GUIs lado a lado não coube na automação desta
  etapa, então o "vencendo hoje" visual segue `[~]` com **dono:
  testes** — a paridade da fonte e da identidade está provada por
  leitura da referência e pelos testes dos dois sentidos.
- **B7b — `.bak` do quiz restaurado.** Loja `quiz-secoes.json`
  ilegível/corrompida vira `quiz-secoes.json.bak` com o conteúdo
  preservado (um `.bak` anterior é substituído), a leitura recomeça
  vazia e o retorno observável carrega `recuperado: true` — o
  comportamento de `secao-quiz.cjs:105-112` da 1.5.3. A renomeação
  mora na fronteira Rust (`casca_livro_bak` em
  [estudo.rs](src-tauri/src-tauri/src/estudo.rs), com log
  `[casca-b7b]`), a leitura estrita no shim
  ([livros-shim.mjs](casca-real/livros-shim.mjs) - `lerQuizFeitas`);
  testes dos dois lados (Rust: conteúdo preservado, `.bak` anterior
  substituído, sem arquivo nada acontece; JS: aviso `recuperado` na
  abertura e no concluir, `.bak` no mundo fake).
- **B8c — texto da permissão recusada.** O turno cuja permissão o
  host auto-recusou agora morre mostrando o texto do catálogo
  fiel `opencode.permission.refused` = "O OpenCode pediu uma
  permissão inesperada; a chamada foi recusada.", em vez do erro
  genérico de sessão ([tutor-fake.mjs](casca-real/tutor-fake.mjs),
  flag por turno ligada em `permission.asked` e limpa a cada turno).
  Teste novo nos dois sentidos (com recusa: texto do catálogo; sem
  recusa: genérico de antes).
- **B5#7 — erros do Conferir em EN.** Os quatro textos do catálogo
  (`err.capture.permission`, `err.capture.notPng`,
  `err.capture.listFail`, `err.conferir.platform`) mais
  `err.conferir.windowGone` ganharam o par EN fiel do `en.json` da
  1.5.3, selecionados pelo `uiLanguage` guardado: no Rust,
  `TextosConferir::do_idioma` em
  [conferir.rs](src-tauri/src-tauri/src/conferir.rs) (lido na hora em
  `textos_salvos()`, então trocar o idioma na casca vale já para a
  próxima captura; a janela que some no meio da captura agora
  devolve `err.conferir.windowGone`, não o erro de PNG); no shim,
  `textosConferir(deps.idioma)` em
  [conferir-shim.mjs](casca-real/conferir-shim.mjs), ligado ao
  `idioma` do boot. Testes dos dois lados (Rust: catálogo EN/PT e o
  erro de PNG em EN; JS: permissão e janela sumida em EN, PT segue o
  catálogo pt-BR).
- **Flaky do `cargo test` nomeado e corrigido (não era ambiente).**
  O 52/1/1 da B.9 é
  `pending::testes_pending::esvaziar_a_bandeja_apaga_a_entrada`
  (`ler(&dir, "s").attachments.is_empty()` falso). Causa-raiz: a
  dedupe de escrita da loja do pendente era um estático **global**
  (`ULTIMA_CARGA`), sem escopo por pasta — um teste paralelo que
  gravasse a mesma carga (`{}`) suprimia a escrita do outro, que
  relia o arquivo velho. A dedupe agora é por pasta
  ([pending.rs](src-tauri/src-tauri/src/pending.rs)), com teste de
  regressão determinístico (`dedupe_da_loja_eh_por_pasta_nao_global`).
  A varredura em loop ≥5 rodadas está na regressão abaixo.
- **Capturas restantes**: tentadas por `screencapture` do `.app`
  (mesmo caminho das provas anteriores); resultado na seção 4.

## Regressão (saídas reais desta etapa)

- **`npm test`: 129/129 pass, 0 fail** (rodado após cada mudança de
  shim; última rodada sobre o código final). Inclui as suítes
  nomeadas das B.2–B.9 e a nova `tests/casca-b10.test.mjs` (9/9:
  resíduo nomeado do watchdog de save, recusas nomeadas do update,
  ouvintes reais, passo puro da rolagem).
- **`cargo test` em loop ≥5 pela trava** (comum/pesado.sh,
  `CARGO_TARGET_DIR` no cache compartilhado): **5 rodadas ×
  (58 passed, 0 failed, 1 ignored)** — o flaky nomeado no adendo
  não recorreu (causa-raiz corrigida com regressão determinística,
  ver adendo).
- **`npm run test:janela`: 8/8 casos em 37,8 s** sobre o build
  final (boot, páginas, salto, busca, chat/KaTeX, GeoGebra, temas).
- **`npm run test:atualizador`: 3/3 PASS** repetido no fechamento
  (update 0.1.1 com download+instalação+relaunch; sem-versão-nova;
  assinatura recusada) sobre o work de teste preservado.
- **Busca no binário normal** (build final, 18.327.024 bytes):
  9/9 fragmentos ausentes — endpoint `.invalid`, chave placeholder
  (b64 e decodificada), endpoint de teste, `summa-nativo-teste`,
  chave de teste (b64 e decodificada).

## Inventário final item a item do PARIDADE.md

Estado ao fim da B.10 (a prova é o RESULTADO da etapa citada; os
itens que esta etapa mexeu dizem o que mudou):

**Casca, janela e boot (B.1)**: abas/menus/engrenagem `[x]`, boot da
casca real `[x]`, leitores vazios `[x]`, tutor desligado `[x]`,
calculadora `[x]`, temas `[x]`, pt-BR do boot `[x]`, setup `[x]`,
novidades por versão `[x]` (B.9), menu nativo e atalhos `[x]` (B.9).
Título/barra `[~]` — barra própria fora do Mac segue DECISÃO B.9
nº 3 → **parte final Win/Linux (D4)**. Geometria `[~]` —
multimonitor fino segue DECISÃO B.10-D6 → **parte final**.
Fullscreen fotografado `[~]` — as tentativas da seção 4 falharam
por automação → **parte final/testes** (D8).

**Leitor de PDF (B.2+)**: fatia `[x]`, leitor real `[x]`, salto e
busca nos dois temas `[x]`, diálogo nativo `[x]` (B.6), drop `[x]`
(B.9), dois painéis `[x]`. Zoom/seleção/página escura `[~]` como
estava (exercício completo é da parte de leitura, sem dono novo
nesta etapa). `rolagem_fim` (destino B.2 nº 7): **fechado `[x]`**
nesta etapa — a sonda dentro da casca dirige o scroll real e emite
o fim (prova na seção 4).
Empacotamento do pdf.js (destino B.2 nº 2): DECISÃO B.10-D3.

**Chat do tutor e OpenCode**: streaming/KaTeX `[x]`, tutor real
sobre fake determinístico dos dois lados `[x]` (B.3/B.8; provedor
real é da parte chat/produção, destino B.3 nº 1), host OpenCode
`[x]` (B.3/B.8; cofre real B.6), compactação `[x]` (B.8), anexos e
citações `[x]` (B.8), biblioteca de conversas `[x]` (B.8), free-*
`[x]` (B.8). Sidechat e passividade `[ ]` → dono nomeado na DECISÃO
B.10-D7 (**host do sidechat, pós-Etapa-B**).

**GeoGebra**: fatia `[x]`; quadro real `[~]` (comandos e produtor
do `onGgbOpen` provados na B.4/B.8; atalhos de menu sem produtor —
segue como estava); PB offline `[~]` (offline e snapshot provados
na B.4; figuras `ggbShot` não provadas em WKWebView real). Pacote
offline no bundle (destino B.4 nº 5): DECISÃO B.10-D2 com custo
medido.

**Conferir**: `[~]` como estava — captura, bandeja, atalhos e
popover provados na B.5; envio a provedor real é da parte
chat/produção. Textos de erro em EN fechados nesta etapa (adendo
B5#7). Permissão de tela no `.app`: seção 3.

**Livros, estudo e revisão**: aba Livros `[x]`, plano/agenda `[x]`
(B.7; estatísticas unit-testadas, sem fotografia — tentativa na
seção 4), atividades/cards `[x]` (B.7→B.8; captura da página da
prova é DECISÃO B.8 nº 10, **dono: parte chat/prova**), caderno e
tinta `[x]`. Vencendo-hoje (adendo B7a): mesma fonte fiel dos dois
lados (seção do adendo); a prova visual do mesmo runtime nos dois
lados segue `[~]` **testes**. `.bak` do quiz (adendo B7b): restaurado
com testes dos dois lados.

**Configuração, i18n, temas e atalhos**: boot/temas `[x]`,
config/settings reais `[x]` (B.6; `notify`/`openLog` reais na B.9 —
banner/clique-para-focar nas DECISÃOs B.10-D5 e seção 4), tela de
configurações `[x]` (B.6), inglês completo `[x]` (B.6), atalhos
`[x]` (B.6/B.9), setup `[x]` (B.6). Acessibilidade `[~]` —
foco/Tab parcial fotografado na B.10 (seção 4); auditoria de
foco/leitores completa segue **parte final/testes** (DECISÃO B.9
nº 10).

**Atualizador e instaladores (parte final)**: teste local 3/3
`[x]` (A.4 refeito com o código final). Substituir o atualizador
da Summa pelo do Tauri em produção segue `[ ]` **no repo da Summa**
— esta etapa deixou tudo pronto para ligar (overlay de produção
com placeholders nomeados, fluxo provado a partir do build assim
configurado, chave privada fora do repo); ligar exige o endpoint e
a chave do Lucas, fora do escopo autorizado. Instalador macOS
assinado `[x]` (A.3; sem notarização). Instaladores Windows/Linux:
`[~]` — workflow de CI verde nos três SOs (A.3, run 6), verificação
local só no Mac; **dono: CI/instaladores do repo**.

**Lacunas de verificação**: TCC no `.app` — comportamento medido
na identidade própria (seção 3: grant prévio, sem prompt espúrio);
o prompt de primeira execução segue `[~]` **verificação final em
máquina limpa**; provedor real
(tutor) → parte chat/produção; `traySave` → **fechada na B.9**
(persistência real provada) — a linha sai do PARIDADE; gravar chave
pela tela de provedores → parte chat/hosts de agente (login do
serve), como já estava.

## Tamanhos e assinaturas (artefatos locais desta etapa)

Build normal final (`scripts/build-macos-assinado.sh`, código
final com o shim da rolagem):

- `.app`: **18M** (`du`; 17,54 MiB no log do bundler); binário
  `summa-nativo-tauri` com **18.327.024 bytes**.
- `.dmg`: **9,1M** (`du`; 8,14 MiB no log).
- Bundle id `dev.fariaexperiments.summa-nativo-tauri`, versão
  `0.1.0`; assinatura com a identidade local **Learning Canvas
  Code Signing** (log do bundler), flags `runtime` (hardened),
  `codesign --verify --deep` **OK**. Sem notarização (sem Apple
  Developer ID — A.3).

## O que falta para levar ao repo da Summa

- Overlay de produção com endpoint e chave pública reais (seção 1)
  e a chave privada de produção fora do repo; notarização do
  instalador macOS (A.3: assinado local, sem Apple Developer ID).
- Instaladores Windows/Linux verificados além do CI (o workflow da
  A.3 roda os três SOs; o instalador local provado é só macOS).
- DECISÃOs D2–D9 com os donos nomeados (pacotes offline, notify
  não-macOS, hosts próprios, fullscreen/foco).
- Nada aqui tocou o repo/pasta da Summa (consulta 1.5.3 só leitura
  em `/tmp/summa-nativo-ref`).

