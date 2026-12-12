# Revisão geral B.11 — porte Tauri × Summa 1.5.3 (somente leitura)

Revisor somente-leitura (Ember, max herdado), branch `t3/revisao-geral-b11`,
HEAD `723f05f`. Referência fiel: `/tmp/summa-nativo-ref` (tag v1.5.3).
Porte: `summa-nativo/tauri/casca-real/` (shims + `src/` byte-fiel) e
`summa-nativo/tauri/src-tauri/src/` (Rust).

Método: leitura dos dois lados de cada afirmação (porte × fiel), cruzamento
mecânico renderer-interessante (todos os `window.desk.X` chamados pelo
renderer byte-fiel × presença nos shims), conferência das citações do
`fase-1/PARIDADE.md`, varredura de costuras `SUMMA_NATIVO_*`, `catch` vazios,
`unwrap/expect` em produção Rust e mando de testes baratos (detalhe no fim).
Achado sem os dois lados lidos vira **suspeita**, não achado.

Resumo: **1×P0, 11×P1, 4×P2, 1×P3** + 2 suspeitas. O fiel do núcleo está
íntegro (renderer byte-fiel, manifesto e `casca.html`/CSP conferem — ver
"Conferido e bateu"); os defeitos estão concentrados na **superfície
`window.desk`**: o Proxy do shim responde `undefined` resolvido para todo
método não registrado (`casca-real/shim-boot.mjs:212-218` `stubNomeado` +
get do Proxy em `:2693`), e 39 métodos chamados pelo renderer não têm
nenhuma implementação nos shims. Vários deles fecham a UI como sucesso
sem gravar nada.

---

## Achados

### R1 — P0 — "Fim do dia": salvar limpa a tela sem gravar (perda silenciosa)

- **Porte**: `endDaySave`/`resumeClear` não existem em `casca-real/*.mjs`
  (0 ocorrências; `grep -c endDaySave casca.html` = 0) → Proxy resolve
  `undefined`.
- **Fiel**: `desk/preload.cjs:556`
  (`endDaySave:p=>invoke('end-day-save',p),resumeClear:()=>invoke('resume-clear')`)
  e o host grava/valida em `desk/study-records-host.cjs:64-71`.
- **Efeito (renderer `desk/src/main.mjs:125-148`)**: o handler **não tem
  `catch`** — com `undefined` resolvido ele fecha o diálogo,
  `clearEndDay()` apaga os campos e segue como sucesso; o texto "onde
  parei" nunca chega ao disco. `resumeClear` idem (limpa a tela, não o
  registro).
- **Fatia sugerida**: comando Rust de resume (ler/gravar/limpar no estado
  isolado, com tetos/validação do host fiel) + `endDaySave`/`resumeClear`
  (e o `resume` de leitura, se faltar) no shim, com teste de ida e volta.

### R2 — P1 — Biblioteca de conversas vazia; editar finge salvar

- **Porte**: `libraryChats`, `libraryChatOpen`, `libraryChatUpdate`
  ausentes nos shims → `undefined`.
- **Fiel**: `desk/preload.cjs:587-589` + host de biblioteca.
- **Efeito**: `desk/src/conversation-library.mjs:84`
  (`values=await desk.libraryChats()`) vira `[]` pelo guarda
  `Array.isArray` — o diálogo "Organizar sessões" abre **sempre vazio**;
  `:79` fecha o editor e mostra o toast de salvo após
  `await desk.libraryChatUpdate(...)` resolvido `undefined` (nada
  gravado); abrir item (`desk/src/main.mjs:292`, `loadCourse(undefined)`)
  não carrega conversa nenhuma. O seletor "Sessões da matéria" usa outro
  método (`conversations`, real em `apoio-shim.mjs:518`) — por isso a
  troca de sessão funciona e mascara o defeito.
- **Fatia sugerida**: três métodos sobre a loja de sessões do shim
  (mesma fonte do `conversations`), com teste de lista/abrir/editar.

### R3 — P1 — Backup e compartilhar curso/exportar sem implementação

- **Porte**: ausentes `backupStatus`, `backupConfig`, `backupRun`,
  `backupList`, `backupVerify`, `backupPickFolder`, `backupOpenFolder`,
  `backupGitPush`, `backupRestorePreview`, `backupRestoreApply`,
  `backupRestoreCancel`, `backupActiveCourse`, `sharePickFile`,
  `shareExportCourse`, `shareImportPreview`, `shareImportCourse`.
- **Fiel**: `desk/preload.cjs:325-330` (canais `backup-*`/`share-*`).
- **Efeito**: o painel de backup nasce morto —
  `desk/src/main.mjs:329` faz `(await window.desk.backupStatus()).settings`,
  que lança `TypeError` sobre `undefined` ao montar a config do painel;
  exportar/importar curso e restaurar snapshot resolvem `undefined` sem
  efeito nem erro. Nenhum item do PARIDADE registra backup/share como
  `[~]` com dono (o inventário da B.1 lista os hosts
  `study-backup-host.cjs`/`share-*` com dono chat, sem fatia cumprida).
- **Fatia sugerida**: hosts de backup/share no Rust sobre a pasta
  isolada (snapshot, verify, restore preview/apply, export/import),
  painel exercitado em GUI dos dois lados.

### R4 — P1 — Anexar PDF pela bandeja do chat nunca anexa

- **Porte**: `attachChatPDF` ausente → `undefined`.
- **Fiel**: `desk/preload.cjs:356-360` (`webUtils.getPathForFile` →
  canal `chat-attach-pdf`; o host classifica e valida o PDF).
- **Efeito**: `desk/src/chat/chat-attachments.mjs:75-77` e
  `desk/src/study/tutor-pdf-refs.mjs:66-68` tratam retorno `undefined`
  como ilegível e mostram o toast de erro — anexar um PDF **novo** pela
  bandeja sempre falha no porte. (Refs de PDF já aberto e imagens têm
  outros caminhos e funcionam.)
- **Fatia sugerida**: `attachChatPDF` reusando a validação Rust do drop
  (`openDroppedPDF`/`casca_abrir_pdf` já provados), com o mesmo contrato
  de retorno do host fiel.

### R5 — P1 — Menu nativo não retraduz ao trocar o idioma da UI

- **Porte**: `sincronizarMenuNativo` (`casca-real/shim-boot.mjs:194`)
  só roda no boot (`:2677`), no `saveConfig` (`:966`) e no `setKeymap`
  (`:994`). O `languageSet` real (`casca-real/config-metodos.mjs:343-358`)
  troca o idioma e persiste, mas nunca ressincroniza o menu.
- **Fiel**: `desk/main.cjs:330` — `languageHost` com
  `onChange: () => buildMenu()`; `desk/desk-menu.cjs:71` monta com
  `t()` do idioma corrente.
- **Efeito**: trocar pt→en em Configurações traduz a tela inteira e
  deixa o menu nativo (macOS) no idioma anterior até reiniciar ou salvar
  outra config. O fluxo do renderer (`desk/src/main.mjs:487`
  `chooseLanguage` → só `languageSet` + `setUiLanguage`) não passa por
  `saveConfig`, então não há carona que salve.
- **Fatia sugerida**: chamar a ressincronização no fim do `languageSet`
  (deps.aoTrocarIdioma no shim-boot), com captura de menu nos dois
  idiomas dos dois lados.

### R6 — P1 — Modo mini entra em tela cheia sem encolher a janela

- **Porte**: `miniMode` ausente → o host resolve `undefined`.
- **Fiel**: `desk/preload.cjs` (`miniMode` → host `mini-mode-host.cjs`,
  que encolhe a janela Electron) + `desk/src/mini-mode.mjs:31-56`
  (`createMiniFlow`): com retorno `undefined`,
  `state?.alwaysOnTop !== false` vira `pinned=true` e `on=true` — a UI
  acredita que minimizou.
- **Efeito**: o botão liga o "mini" (chat em tela cheia) **sem encolher
  a janela** no Tauri; sem nenhuma prova PARIDADE registra o modo mini.
- **Fatia sugerida**: comando Rust de mini (tamanho/posição/flag da
  fiel) + `miniMode` no shim, com par de captura dos dois lados.

### R7 — P1 — Link externo do GeoGebra sem o diálogo de confirmação (#81)

- **Porte**: `onLinkConfirm`/`linkConfirmRespond` ausentes (o
  `onLinkConfirm` é `registrarOuvinte` que nunca dispara,
  `casca-real/shim-boot.mjs:2588`); `ggb-quadro.mjs`/`ggb-shim.mjs` não
  tratam clique de link externo.
- **Fiel**: `desk/geogebra-host.cjs:36-40,127` (`guardPage` com
  `confirmExternal` — só links `https:` do applet, depois do diálogo da
  Mesa em `link-confirm-host.cjs`) +
  `desk/src/main.mjs:641-647` (ouvinte que confirma e responde).
- **Efeito**: no porte o clique num link do applet não passa pela
  confirmação da #81 (o destino exato — navegar no iframe × abrir fora —
  depende do handling padrão do WKWebView/Tauri e não foi exercitado em
  GUI nesta revisão; a ausência do guard é o fato).
- **Fatia sugerida**: interceptação de navegação/abertura no quadro
  GeoGebra chamando o ouvinte `onLinkConfirm` + `linkConfirmRespond`
  com a validação `https:` da fiel.

### R8 — P1 — Mídia local do histórico/conversa não carrega

- **Porte**: `readImage` e `historyMediaRead` ausentes.
- **Fiel**: `readImage` (asset local → data URL) em
  `desk/preload.cjs` (canal de imagem) e `historyMediaRead` em
  `desk/preload.cjs:433-437` (id `hm-<32 hex>` validado).
- **Efeito**: `desk/src/chat/chat-assets.mjs:26-28` recebe `!hit` e
  troca a figura gerada pelo **fallback quebrado**; imagens de tool do
  histórico local nunca aparecem. `historyMediaRead` cai em
  `responseError` (`desk/src/history/history-media.mjs:91-93`,
  "resposta de mídia inválida") — falha visível com "tentar de novo",
  mas a mídia (#121) nunca carrega no porte.
- **Fatia sugerida**: leitura de asset do histórico no Rust (mesma
  validação de caminho/teto da fiel) + os dois métodos no shim.

### R9 — P1 — "Abrir no quadro" a partir da peça não abre nada

- **Porte**: `quadroOpenFromCourse` ausente → `load` resolve `undefined`.
- **Fiel**: `desk/preload.cjs:484` + `desk/src/study/quadro/quadro-open.mjs:16`
  (`navigate(FREE, {load: () => desk.quadroOpenFromCourse(pieceId)})`).
- **Efeito**: navegar para a aba Livre com `load` vazio — a peça aberta
  da matéria nunca chega ao quadro. (Abrir a aba Livre e usar o quadro
  por outros caminhos funciona; só esta porta falha.)
- **Fatia sugerida**: método no shim delegando ao host do quadro já
  portado, com o estado pendente (`pendingState`) da fiel.

### R10 — P1 — Escritas fora do watchdog de save perdem dado em silêncio

- **Porte**: o save principal avisa após 3 falhas seguidas
  (`casca-real/shim-boot.mjs:2258-2272`, espelho do `onDeskSaveStuck`
  fiel), mas quatro escritas vizinhas engolem o erro com `.catch(() => {})`:
  patches de preferência via `aplicarPatchEstado`
  (`casca-real/shim-boot.mjs:748`, usado por idioma/tema/presets/etc.),
  a loja de sessões (`casca-real/apoio-shim.mjs:286-288`,
  `tutor-sessoes.json`), e os limites/estado do sidechat solto
  (`casca-real/shim-boot.mjs:2462,3627,3660,3666`).
- **Fiel**: toda escrita do estado passa pelo save com o aviso de stuck
  (`desk/preload.cjs:439` `onDeskSaveStuck`;
  `desk/renderer-save-host.cjs`); a persistência de sessão da fiel
  (`desk/session-library-host.cjs:38` `persist`) é o mesmo caminho.
- **Efeito**: com o disco cheio ou sem permissão, preferências mudadas,
  índice de sessões e limites da lateral somem no próximo boot **sem
  nenhum aviso** — exatamente a falha que o watchdog existe para não
  esconder.
- **Fatia sugerida**: rotear as quatro escritas pelo mesmo contador/
  aviso do save (ou propagar o erro ao chamador visível), com teste de
  falha de escrita injetada nos quatro pontos.

### R11 — P1 — Salvar nota sugerida gira e não salva (cartão #139)

- **Porte**: `noteCardSave` ausente → resolve `undefined`.
- **Fiel**: `desk/preload.cjs:497` (`note-card-save`, id validado por
  `asPlain`/`asString`) + `desk/src/chat/chat.mjs:62-63`
  ("só este clique grava em Notas/").
- **Efeito**: `desk/src/note-card-view.mjs:54-67` (`run`) faz
  `apply(await action())`; com `undefined`, `apply` ignora e o cartão
  volta ao estado inicial **sem erro e sem gravar** em `Notas/`.
- **Fatia sugerida**: gravação da nota no Rust sobre o vault isolado
  (mesma validação de id/título da fiel) + `noteCardSave` no shim.

### R12 — P2 — Cliques que caem no stub silencioso (sem erro, sem efeito)

Mesma causa-raiz do Proxy, efeitos menores, sem registro no PARIDADE:

| Método | Chamador fiel | Efeito no porte |
|---|---|---|
| `openXournal` | menu da nota/imagem (`study` menus) | clique não abre nada, sem toast |
| `openImage` | menu de imagem da conversa | idem |
| `phoneStart`/`phoneStop` | `desk/src/phone/phone-photo.mjs` | cast/moldura por foto inerte |
| `triageReport`/`triageOpenIssue` | `desk/src/triage.mjs` | triage não reporta nem abre issue |
| `updateSwitch`/`updateSwitchTarget` | `desk/src/installer-switch.mjs` | botão de troca de instalador nunca aparece |
| `openCodeInstall` | `desk/src/setup/first-run.mjs:437` (setup) | "instalar OpenCode" no setup não faz nada |
| `revealCourseFolder` | `desk/src/main.mjs` (menu da matéria) | stub **nomeado** (`shim-boot.mjs:2180`, só loga) — o único honesto do grupo; fiel abre o gerenciador de arquivos |

- **Fatia sugerida**: inventário por item — cada um vira real pequeno ou
  `registrarChamada` nomeado com dono no PARIDADE; nunca o stub mudo.

### R13 — P2 — Prova do `[x]` "Biblioteca de conversas": citações não provam

- **PARIDADE**: `fase-1/PARIDADE.md:125-126` marca
  "[x] Biblioteca de conversas, retomar, exportar conversa (B.8)".
- **Prova citada**: o par `capturas/153-b8-biblioteca-*.png` ×
  `capturas/casca-b8-biblioteca-*.png`.
- **Conferência**: li os dois PNGs — o lado 1.5.3 mostra a mesa **sem
  diálogo aberto**; o do porte mostra o seletor "Sessões da matéria"
  (método `conversations`, outro caminho). **Nenhum dos dois exercita o
  diálogo de biblioteca** (`conversation-library`, métodos do R2), que
  no porte nem lista. O `[x]` afirma mais do que a prova mostra; o
  comportamento real é o do R2.
- **Fatia sugerida**: corrigir o PARIDADE para `[~]` com dono até a
  fatia do R2 fotografar o diálogo dos dois lados.

### R14 — P2 — Prova do `[x]` "Anexos do envio": caminho `attachChatPDF` fora

- **PARIDADE**: `fase-1/PARIDADE.md:123-124` marca
  "[x] Anexos do envio (refs/contexto do PDF, imagens e PDFs no
  payload)".
- **Conferência**: o payload com refs de PDF já aberto e imagens está
  provado (B.8), mas **anexar arquivo PDF novo pela bandeja**
  (`attachChatPDF`, R4) não foi exercitado — e hoje sempre falha. A
  redação "imagens e PDFs no payload" cobre os dois "PDFs" sem
  distinguir o caminho quebrado.
- **Fatia sugerida**: junto da fatia do R4, recapturar o gesto de anexar
  dos dois lados e ajustar a redação do item.

### R15 — P2 — PARIDADE: estado/contagem do sidechat não fecha consigo

- `fase-1/PARIDADE.md:129` mantém o item do sidechat como `[~]` e
  `:168-179` diz que ele "só volta a `[x]` com os achados fechados"; a
  atualização da fatia 13 em `:641-642` afirma o contrário ("o sidechat
  permanece `[x]`"). Os dois não podem valer juntos.
- As contagens correntes (`:651` "**49 `[x]`, 16 `[~]`**") não são
  reproduzíveis pelos checkboxes do arquivo (**40 `[x]`, 11 `[~]`, 0
  `[ ]`** contados em `^- \[x\]`), apesar de `:652-654` prometer
  "contagem por checkboxes … mais os sub-itens nomeados" — não há mapa
  sub-item→origem legível para conferir os 9 `[x]` extras.
- **Fatia sugerida**: reconciliar o estado do sidechat (qual vale
  hoje?), publicar a lista dos sub-itens contados ou corrigir os
  números. Só documental; nenhum comportamento muda.

### R16 — P1 — Costuras de prova ativas SEM a variável (default = experimento)

- **Gate da casca**: sem `SUMMA_NATIVO_CASCA=1`, o binário **não** é o
  app — `casca_real_ligada()` (`src-tauri/src/lib.rs:653-655`) desliga o
  setup inteiro: sem `colocar_janela` (placeWindow), sem foco de
  notificação, sem barra de título (`src-tauri/src/lib.rs:1167-1180`) e
  **sem o flush de save ao fechar** (`:1154-1165`, o `CloseRequested`
  fecha direto). Quem roda o binário sem env embute a página-calço.
- **Pastas default de prova**: sem `SUMMA_NATIVO_CASCA_DIR`, tudo grava
  em `~/Library/Caches/summa-nativo/casca-b1`
  (`src-tauri/src/lib.rs:70-80`); sem `SUMMA_NATIVO_GGB_PACK`, o pack do
  GeoGebra vive em `…/summa-nativo/ggb-pack-b4`
  (`src-tauri/src/ggb.rs:29-41`). O app instalado, sem env, nunca lê a
  pasta real da Summa nem a do pack de produção.
- As demais `SUMMA_NATIVO_*` conferem **inertes sem a variável** (lista
  em "Conferido e bateu"). A transferência para produção precisa virar
  estes dois defaults — o PARIDADE já marca a busca no vault real como
  `[~]` dono transferência (`:925`), mas o gate da casca e o flush de
  fechamento não estão nomeados lá.
- **Fatia sugerida**: fatia transferência — default da casca real
  ligada, pastas de produção nomeadas, setup incondicional; provar
  boot/fechamento sem nenhuma `SUMMA_NATIVO_*` no ambiente.

### R17 — P3 — Stubs literais mortos no literal do `deskReal` (risco de edição)

- `casca-real/shim-boot.mjs:2274-2280` define `saveConfig`,
  `languageSet`, `layoutPresetsGet/Save` falsos (descartam/retornam
  dados sintéticos), mas o spread `...metodosConfig.metodos` (`:2362`)
  os sobrescreve pelos reais de `config-metodos.mjs:315-372` — hoje o
  comportamento está certo **por ordem de espalhamento**, e o trecho
  morto mente para quem lê/edita. Idem `firstRunDefaults` em `:2570`
  (morto; o real está em `config-metodos.mjs:403`) e o comentário de
  `:2583-2588` ("nunca dispara no B.1") já falso para os canais do
  tutor.
- **Fatia sugerida**: apagar os mortos do literal (o Proxy já loga
  ausência) ou comentar no ponto que o spread vence.

---

## Suspeitas (sem evidência completa dos dois lados)

- **S1 — `prompt` com tutor desligado**: sem `SUMMA_NATIVO_TUTOR_FAKE`,
  os métodos do tutor no porte (`apoio-shim.mjs`, `stubNomeado`)
  resolvem `undefined` em vez de recusar com o texto da fiel. Não fechei
  o comportamento da 1.5.3 com engine desligado (o renderer não envia
  prompt desconectado nos caminhos lidos), então não afirmo divergência
  visível — só que o stub mudo é o padrão errado se algum caminho UI
  chegar lá.
- **S2 — `expect` de trava no atalho global**: `src-tauri/src/conferir.rs:224,241,271`
  usa `.lock().expect(...)` onde o resto do Rust devolve erro nomeado de
  trava envenenada. Panic mataria a thread do atalho, não o app;
  inalcançável sem envenenamento prévio. Cosmético de consistência.

## Conferido e bateu (cobertura)

- **Renderer byte-fiel**: os 673 arquivos de `casca-real/src/` conferem
  sha256/bytes com `scripts/manifesto-fidelidade-renderer.json`
  **e** com `/tmp/summa-nativo-ref/desk/src` (cruzamento meu, 0
  divergências, 0 extras, 0 faltantes). `node scripts/verificar-
  fidelidade-renderer.mjs` → `ok — 673 arquivos`.
- **`casca.html` íntegro**: todos os 29 módulos irmãos embutidos estão
  verbatim no artefato e o `shim-boot` principal também; o hash do bloco
  bate com o CSP embutido (3 ocorrências, 1 hash distinto). Nenhum shim
  editado ficou fora do artefato.
- **Sintaxe**: `node --check` limpo em todos os `casca-real/*.mjs`.
  Testes baratos rodados nesta revisão (saída real):
  `verificar-fidelidade.test.mjs` + `casca-b11-fatia13.test.mjs` →
  12/12 pass; `casca-config.test.mjs` → 21/21 pass. Os `tear-*`
  (`tear-estado` incluso, prova do ESTADO-CRU) **não rodaram aqui** por
  falta de `node_modules` neste worktree (`@anomaly/tear` ausente) —
  ficam para a suíte do orquestrador, como mandado.
- **Citações do PARIDADE**: todos os caminhos `tauri/...` e
  `RESULTADO-*.md` citados pelos itens `[x]` existem em disco (os
  únicos basenames ausentes são arquivos de dados de runtime:
  `config.json`, `estado.json` etc.). As ressalvas estão nos R13–R15
  (existir ≠ provar).
- **Costuras inertes sem a variável** (lidas uma a uma):
  `SUMMA_NATIVO_TUTOR_FAKE`/`FAKE_OPENCODE` (gate + recusa nomeada em
  `tutor.rs:95-102,46-53`), `CASCA_ESCOLHA` (só caminho não-vazio e
  válido por tipo, `janela.rs:459-472`), `CASCA_CONFIRMAR` (só
  `sim|nao`, `janela.rs:527-533`), `NOTIFICAR_FORCAR`/
  `NOTIFICAR_PROVA` (`notificacao.rs:34,204`), `CASCA_ZEN_FAKE_URL`
  (`cofre.rs:316`), `CASCA_LOG_SEM_ABRIR` (`desklog.rs:104`),
  `ARXIV_BASE` (sem ela, bases de produção, `lib.rs:531-534`),
  `CASCA_PDF` (função pura com testes) e as sondas de medição da
  fatia 0 em `janela.rs` (só executam com o modo pedido). Os defaults
  **ativos** são o R16.
- **Rust de estudo**: allowlist fechada de nomes + teto de bytes + JSON
  válido + escrita atômica (`estudo.rs:22-33,107-124`), ids de livro
  sha256 estritos (`:64-80`); os nomes usados pelos shims estão todos
  na allowlist (os de fora — `config.json`/`estado.json`/
  `bookmarks.json` — têm comando próprio).
- **Timeouts do canal mesa**: 15 s/35 s/130 s por tipo de pedido
  (`mesa.rs:20-36`) — o `.catch` vazio ao responder degrada para o
  timeout nomeado, não para travamento eterno.
- **Menu**: validação de accelerators espelha a fiel com testes dos
  dois lados dos limites (`menu.rs:283-323` × `desk-menu.cjs:18-33`).
  A divergência do menu é só a retradução (R5).
- **Geometria**: `geometria.rs` espelha o `placeWindow` de
  `desk/lib.cjs:64` com testes espelhando os da fiel; os `[~]` de
  tamanho de abertura já estão registrados com dono (verificação
  final) — sem achado novo aqui.
- **Falsos alarmes resolvidos na leitura**: `desk.specs`
  (`state.mjs:525,565`) é objeto local de dados, não `window.desk`;
  o literal falso de `languageSet`/`saveConfig` está morto pelo spread
  (R17, não é comportamento); o modo "legado" sintético só entra se o
  Rust falhar ao ler a config — boot limpo real cai no setup virgem
  certo (`config.rs:88-94` → `vault_existe=false` → `needsSetup`).
- **Sem achado** (procurado e não confirmado): `unwrap/expect` de
  produção no Rust além do S2 são inalcançáveis por invariante local
  (resposta do protocolo, marker da main thread, chaves conferidas em
  `pending.rs:201-204`); o `catch` vazio de `relinkTutor`/
  `garantirTutor` cai em aviso visível no chamador seguinte.

## Não verificado nesta revisão

Suítes completas (`npm test`, `cargo test`, `verify:*` com bend,
`test:janela`, GUI Win/Linux e tutor real) — por instrução, ficam para
o orquestrador; `tear-*` idem (deps ausentes aqui). GUI além das fotos
citadas (abri as duas da B.8) não foi exercitada: nada foi executado
em janela. Disco interno conferido no início:
26.636.352 KiB livres (≥ 26.214.400 KiB exigidos).

