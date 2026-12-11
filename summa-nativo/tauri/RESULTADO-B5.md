# Resultado B.5 — Conferir real sobre a casca (Tauri)

O fluxo Conferir da casca real está ligado sobre o porte Tauri, fiel à
1.5.3: o botão Conferir do composer (fixado por padrão, como no fiel),
o atalho de janela ⌘⇧C e o atalho global ⌘⇧C listam as janelas,
capturam a janela do Xournal++ com ScreenCaptureKit em Rust próprio e
entregam a imagem à bandeja do composer do tutor, com o mesmo texto de
toast ("Captura do Xournal++ anexada — escreva e envie."). Provado ao
vivo nos dois temas contra a janela real do Xournal++ aberta neste Mac
(nada foi salvo no Xournal++), e com o par lado a lado da 1.5.3 isolada
exercendo o mesmo gesto. O que ficou fora virou stub nomeado ou DECISÃO
numerada, nunca corte silencioso.

## O caminho real seguido

Provado nos logs de prova (`.err`/`.log` da pasta isolada
`casca-b5-prova`, todos com 0 `SUMMA_CASCA_ERRO`), nesta ordem:

1. **O renderer fiel chama `captureReady`.** O handler do Conferir
   ([chat-conferir.mjs:52](casca-real/src/chat/chat-conferir.mjs:52))
   chama `window.desk.captureReady()`; o shim responde executando a
   decisão fiel e capturando
   ([conferir-shim.mjs:250](casca-real/conferir-shim.mjs:250)). Log:
   `REAL desk.captureReady "real: listar e capturar a janela do Conferir"`.
2. **A decisão da janela é a regra do Bend, portada.** `decidirConferir`
   ([conferir-shim.mjs:135](casca-real/conferir-shim.mjs:135)) aplica,
   regra por regra, o `core/conferir.bend` fiel: app salvo → janelas
   elegíveis → padrão Xournal (`xournal++`/`xournalpp`/`xournal`) →
   ausente com lista para escolha. Teste de paridade contra o núcleo
   Bend gerado (`casca-real/src/generated/conferir.core.js`) em
   [casca-conferir.test.mjs](tests/casca-conferir.test.mjs) (10 testes).
3. **A listagem é CGWindowList em Rust.** `listar`
   ([mundo.rs:134](src-tauri/src/conferir/mundo.rs:134)) usa
   `CGWindowListCopyWindowInfo` na camada 0 — o mesmo fato que o helper
   `visual-check/windows.swift` da 1.5.3 coleta (`{id, app, title,
   bounds}`). A lista de Configurações mostrou as janelas reais
   (Finder ×2, Xournal++ id 47827, T3 Code, Google Drive, Claude Duet;
   a própria casca excluída). Log:
   `REAL desk.captureWindows "real: listar as janelas para a tela de configurações"`.
4. **A captura é ScreenCaptureKit em Rust próprio.**
   `capturar` ([mundo.rs:258](src-tauri/src/conferir/mundo.rs:258))
   pede o `SCShareableContent`, acha a `SCWindow` pelo id, captura com
   `SCScreenshotManager` (`desktopIndependentWindow`, tamanho do
   frame × escala, sem cursor) e codifica PNG via ImageIO
   (`CGImageDestinationCreateWithData`). Nada de AppleScript, nada de
   subprocesso `screencapture`. O trace de prova
   (`SUMMA_NATIVO_CONFERIR_TRACE=1`) mostra a cadeia:
   `capturar-inicio → capturar-conteudo → enum-janelas… →
   capturar-retorno → png-inicio`.
5. **O PNG é validado e volta como dataURL.** `validar_png`
   ([conferir.rs:65](src-tauri/src/conferir.rs:65)) exige a assinatura
   PNG e o mínimo de 100 bytes — a mesma validação do host fiel
   (`conferir-host.cjs`). O comando devolve
   `data:image/png;base64,...`
   ([conferir.rs:95](src-tauri/src/conferir.rs:95)) e o renderer fiel
   anexa à bandeja e mostra o toast do catálogo pt-BR, visível nas
   capturas finais dos dois lados.
6. **O atalho global é Carbon.** `registrar_atalho`
   ([mundo.rs:397](src-tauri/src/conferir/mundo.rs:397)) registra
   ⌘⇧C (vkey 8, cmd|shift, assinatura `suma`) com
   `RegisterEventHotKey`. Com o Finder em frente, o atalho levantou a
   casca, capturou e anexou (provado ao vivo). O estado é o do fiel
   (`conferirGlobalGet/Set` em
   [conferir-shim.mjs:310](casca-real/conferir-shim.mjs:310) e
   [conferir-shim.mjs:322](casca-real/conferir-shim.mjs:322)), aplicado
   no boot ([shim-boot.mjs:396](casca-real/shim-boot.mjs:396)); o
   disparo emite `casca-menu-check` e o shim roda o mesmo
   `onMenuCheck` do renderer fiel
   ([conferir-shim.mjs:358](casca-real/conferir-shim.mjs:358)).
7. **Escolher nas Configurações captura antes de gravar.**
   `captureChoose`
   ([conferir-shim.mjs:280](casca-real/conferir-shim.mjs:280)) capturou
   a janela 47827 e fechou a lista mostrando "Voltar ao Xournal++".
   Log: `REAL desk.captureChoose "real: capturar e gravar a escolha id=47827"`.
8. **O botão fixo por padrão.** Sem pins salvos, o fiel fixa o Conferir
   (`loadedComposerPins(undefined)` → `['check']`); o estado sintético
   do shim espelha isso
   ([shim-boot.mjs:119](casca-real/shim-boot.mjs:119)), então o botão
   "Conferir" aparece rotulado na fileira do composer como na 1.5.3 —
   sem ele, o `#check` ficava só no popover do clipe.

## Chamadas `desk.*` do Conferir: reais × stub

| Chamada | No porte Tauri |
|---|---|
| `captureReady` | REAL — lista, decide e captura a janela (Rust) |
| `captureWindows` | REAL — fatos das janelas para Configurações |
| `captureChoose` | REAL — captura antes de gravar a escolha |
| `captureDefault` | REAL — limpa a escolha (volta ao padrão) |
| `conferirGlobalGet` | REAL — estado do atalho Carbon |
| `conferirGlobalSet` | REAL — liga/desliga o atalho global |
| `traySave` | STUB nomeado da B.1 — a bandeja aparece na sessão, mas não persiste entre reinícios |
| ponte Ambitus (`ambitusLinked`) | `false` nomeado — caminho de janela cobre o padrão fiel |

## DECISÃOs numeradas

1. **ScreenCaptureKit no lugar de `screencapture -l`.** Na 1.5.3 o host
   captura com `screencapture -x -o -l<id>`, que usa
   `CGWindowListCreateImage` — removido no macOS 15+. Medido neste Mac
   (macOS 27.2.1): a chamada devolve NULL. O porte captura com
   `SCScreenshotManager` sobre `desktopIndependentWindow`, no próprio
   Rust, sem subprocesso e sem crate nova de captura. Nunca
   AppleScript.
2. **A decisão do Bend mora no shim JS.** `decidirConferir` porta
   `core/conferir.bend` regra por regra (precedente B.4 no
   `ggb-shim`): a chave do sistema tem exatamente as 12 chaves do
   núcleo (sem Finder), com trim/minúsculas do host. A igualdade com o
   núcleo Bend gerado é provada por teste de paridade.
3. **Listagem por CGWindowListCopyWindowInfo em FFI própria.** Camada
   0, com pedido de permissão de gravação de tela — o mesmo fato que o
   `visual-check/windows.swift` fiel devolve.
4. **Atalho global por Carbon.** `RegisterEventHotKey` ⌘⇧C com o
   tratamento do fiel: `onMenuCheck` no renderer + mostrar/focar/
   desminimizar a janela no Rust. O estado persiste no `estado.json`
   isolado (`conferirGlobal`, `conferirApp`), como no fiel.
5. **Retain/release dos objetos do ScreenCaptureKit.** A primeira
   versão morreu com segfault ao primeiro Conferir: o completion
   devolve objetos autoreleased que morrem quando a pool da thread
   principal drena. Correção com retain do conteúdo e da janela dentro
   do completion e release simétrico após o retorno
   ([mundo.rs:197](src-tauri/src/conferir/mundo.rs:197)). Depois da
   correção: três capturas seguidas, processo vivo.
6. **Autoexclusão sem "Electron".** As chaves de sistema do fiel
   incluem `Electron`; no porte, a própria casca se exclui por
   `summa nativo tauri` / `summa-nativo-tauri` / `summa`. Por isso a
   cópia de prova do binário mantém o nome exato
   `summa-nativo-tauri` (armadilha medida: o binário do target
   compartilhado é sobrescrito por builds de outras worktrees).
7. **Textos de erro do Rust são os do catálogo pt-BR, verbatim.** O
   i18n completo (en) do Conferir segue para a parte de config do
   PARIDADE, como nas etapas anteriores.
8. **A ponte Ambitus continua desligada, nomeada.** `ambitusLinked:
   false` desde a B.1: sem Ambitus, a imagem é a da janela, que é o
   caminho padrão fiel sem a ponte. Não é corte silencioso — está no
   payload de boot e nesta tabela.
9. **Lado 1.5.3 por cópia isolada com `ditto`.** A cópia de
   `/tmp/summa-nativo-base/Summa.app` (1.5.3 conferido no
   `Info.plist`) para o cache isolado usa `ditto`: o `cpSync` do Node
   resolveu os symlinks do framework para caminhos absolutos da origem
   e o Electron morreu com "icudtl.dat not found in bundle" (medido).
   Método e script em [capturar-153-b5.mjs](scripts/capturar-153-b5.mjs).

## Paridade item a item (item Conferir do `PARIDADE.md`)

- [~] **"Capturar a janela do Xournal++ e conferir (hosts conferir-\*)"**
  — captura e anexação à bandeja do tutor provadas ao vivo nos dois
  temas, nos dois apps, contra a janela real do Xournal++ (botão
  fixo, item do popover, ⌘⇧C na janela e ⌘⇧C global, lista e escolha
  em Configurações). Falta exercitar o envio da captura a um provedor
  real: nenhum provider é chamado por desenho isolado (o transporte
  com imagem está provado contra o tutor fake na B.3, e o cartão
  "O tutor não atendeu" nas capturas é o stub da B.1, fora deste item).

## Capturas lado a lado (1.5.3 × Tauri)

Pares montados das capturas finais, abertos e conferidos um a um:

- [conferir-par-claro.png](capturas/conferir-par-claro.png) e
  [conferir-par-escuro.png](capturas/conferir-par-escuro.png) —
  esquerda 1.5.3, direita Tauri. Nos quatro: botão "Conferir" fixado,
  toast "Captura do Xournal++ anexada — escreva e envie." e a
  miniatura real da janela do Xournal++ na bandeja.
- Individuais: [conferir-153-claro.png](capturas/conferir-153-claro.png),
  [conferir-153-escuro.png](capturas/conferir-153-escuro.png),
  [conferir-tauri-claro.png](capturas/conferir-tauri-claro.png),
  [conferir-tauri-escuro.png](capturas/conferir-tauri-escuro.png).

Método do lado 1.5.3 (isolado, sem a Summa.app instalada 1.5.2):
cópia da 1.5.3 de `/tmp/summa-nativo-base` no cache isolado via
`ditto`, HOME/`TMPDIR`/`LEARNING_DESK_RUNTIME` próprios,
`env -u ELECTRON_RUN_AS_NODE`, clique real por CDP em `#attach` e no
item `#check`, espera da miniatura na bandeja e fotografia da janela.
Lado Tauri: binário de depuração com estado isolado semelhante,
⌘⇧C na janela. Diferenças visíveis e conhecidas: a foto do Tauri é a
tela cheia (com Dock e barra de menu) e a da 1.5.3 é só a janela;
o lado Tauri mostra o cartão do tutor não atendido (stub B.1) onde o
1.5.3 mostra a sessão vazia "Pergunte aqui.".

## Regressão (saídas reais desta rodada)

- `npm test`: **58/58** (inclui `tests/casca-conferir.test.mjs` 10/10 —
  decisão do Conferir contra o núcleo Bend gerado).
- `cargo test` pela trava (`CARGO_TARGET_DIR` do cache): **13/13**.
- `npm run test:janela`: **8/8** (bundle release reconstruído com a
  correção do retain).
- `npm run test:atualizador`: **3/3**.
- Boots com o binário final do bundle: B.1 44 linhas `SUMMA_CASCA`, 0
  `SUMMA_CASCA_ERRO`; B.2 47 linhas, 0 erros (PDF real lido); B.3 50
  linhas, 0 erros (tutor fake; +2 linhas sobre a baseline da B.4, do
  Conferir no boot).

## Limites honestos

- **Permissão de gravação de tela.** As provas rodaram com a
  concessão herdada do terminal/harness ancestral (`CGPreflight`
  verdadeiro). O binário empacotado (`dev.fariaexperiments.
  summa-nativo-tauri`) tem identidade própria e pode pedir a permissão
  na primeira captura — esse primeiro uso do `.app` não foi exercitado
  nesta etapa; o fluxo de permissão do host fiel (pedir, abrir a lista
  com o motivo) está fiado no shim, não provado com negação real.
- **Presença do Xournal++.** Existe neste Mac e a janela real foi
  usada nos dois apps; nada foi salvo nem alterado nela. Sem
  Xournal++ aberto, o caminho fiel é o aviso de app ausente com a
  lista para escolha — fiado e testado na decisão, não exercitado ao
  vivo com o app fechado.
- **`traySave` segue stub da B.1.** A captura anexada aparece na
  bandeja durante a sessão; reiniciar o app não a restaura. É o stub
  nomeado pré-existente, não uma regressão da B.5.
- **Primeiro boot da 1.5.3 isolada.** Num runtime recém-semeado, o
  clique em Conferir não anexou em até 45 s; no segundo boot (estado
  com `conferirApp`/`composerPins` persistidos) anexou. Causa não
  isolada — registrado como medido, sem hipótese vendida como fato.
- **Alternância global em Configurações.** O registro Carbon funcionou
  nos dois sentidos provados (boot com `conferirGlobal=true` e
  disparo com outro app em frente); a pintura do interruptor em
  Configurações nem sempre acompanhou o estado na foto — nuance de
  pintura observada, sem impacto no registro.
- **Provedor real não foi chamado.** O envio da captura ao tutor real
  não foi exercitado (isolamento); o transporte com imagem contra o
  fake é da B.3. Disco ao fim da etapa: ver o registro do commit.



