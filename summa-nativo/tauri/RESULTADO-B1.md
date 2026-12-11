# Resultado B.1 — Casca e boot (renderer real 1.5.3 no Tauri)

## O que funciona (provado)

- O build normal (sem feature) pela trava boota o **renderer real da Summa
  1.5.3** — `desk/index.html` + `desk/src/` copiados para `casca-real/`
  (só leitura da origem `/tmp/summa-nativo-ref`; gerados Bend incluídos em
  `casca-real/src/generated/`, 69 artefatos) — até a primeira pintura da
  mesa reconhecível: abas de matéria (Livre, Estudo (B.1), Caderno,
  GeoGebra, Livros, Plano), leitores vazios ("Nenhum material" / "Solte um
  PDF aqui"), faixa "Formulário & apoio", coluna do tutor desligado com
  composer e calculadora. A fatia continua intacta sem a variável.
- Como ligar: `SUMMA_NATIVO_CASCA=1` (+ `SUMMA_NATIVO_TEMA=claro|escuro`).
  A fatia (`src/main.js`) lê `config_inicial`, vê `cascaReal` e redireciona
  para `casca.html` preservando o tema. Sem a variável, nada muda.
- Evidência de boot (stderr, boot claro): 44 linhas `SUMMA_CASCA`, zero
  `SUMMA_CASCA_ERRO`. Primeiras: `STUB desk.onCaptureKey`,
  `STUB desk.setKeymap {...}`, `desk.init "real: dados iniciais sintéticos"`.
  O `estado.json` da casca foi gravado pelo `save` real do renderer.
- Capturas abertas e conferidas por mim:
  - `capturas/casca-claro.png` — mesa clara completa (foto acima na entrega).
  - `capturas/casca-escuro.png` — mesma mesa em escuro.

## Caminho de boot seguido (evidência, não chute)

`main.cjs` (Electron) cria a janela com `preload.cjs` e chama
`loadRenderer` (`renderer-entry.cjs:47`): sem `ELECTRON_RENDERER_URL` e sem
build electron-vite, carrega `desk/index.html` com `?lang=`. O HTML termina
com `<script type="module" src="renderer.mjs">` (index.html:856).
`renderer.mjs` importa, nesta ordem: `startup-marks`, `chat/chat.mjs`,
`pdf/pdf.mjs`, `ggb.mjs`, `tutor-health`, `notify`, `keys`,
`settings/density`, `tooltip`, `main.mjs`; depois `startTutorHealthPolling()`.

Em `src/main.mjs`, até a primeira pintura o caminho exercita:

1. Topo dos módulos importados (ouvintes `on*` registrados em dezenas de
   pontos: evidência no log — `onAmbitusPage`, `onGgbReady`, `onMenuCheck`,
   `onEvent`, `onSaveFlush`, `onCaptureKey`...).
2. `await uiTextReady` (catálogo pt-BR via `locale-loader`, idioma de
   `window.desk.initialLanguage` — preload.cjs:386 lê `--mesa-language=`).
3. `initInkSettings` (lazy: `ambitusInkStatus` só ao abrir o painel).
4. Rodapé: `await window.desk.init()` → `firstRunBoot.prepare(data)` →
   `syncFirstRun` → `layoutPresetsUi.refresh()` → `loadCourse(data)` →
   `renderTabsView()`/`renderMenus()` → `applyTabChoice()` → marcas
   `summa:interactive` / `summa:first-paint`. `connect()` só roda se
   `engineReady(data)`: com `detectedOpenCode: ''` não roda (sem tutor).

O formato de `init` vem de `boot-ipc-host.mts:77` (`initialData()` de
`course-state-host.cjs:224`): `{library, state, course, courseId, courses,
workspace, session, sessions, ...conversationData, messages, pending,
resume, bookmarks, review, config, preferred, needsSetup,
captureAvailable, platform, language, deskVersion, ...}`. O shim devolve
esse formato com 1 curso sintético.

### Chamadas `window.desk` do caminho de boot (do log real, boot claro)

Reais no shim: `init`, `initialLanguage` (propriedade), `getConfig`,
`settings`, `save` (grava isolado), `languageGet`/`languageSet`,
`layoutPresetsGet/Save`, `ambitusInkStatus/Set`, `testMode`, `logError`.
Stub nomeado e logado (nunca dispara / resolve `undefined`): todos os
`on*` registrados no boot — `onCaptureKey`, `onGgbReady`, `onGgbLoading`,
`onGgbBoard`, `gbBoard`, `onSaveFlush`, `onDeskSaveStuck`, `onEvent`,
`onCard`, `onAmbitusPage(Thumb)`, `onCaptureAvailability`, `onMenuCheck`,
`onMenuGeogebra`, `onMenuStop`, `onMenuChatToggle`, `onMenuHelp`,
`onMenuAbout`, `onMenuPalette`, `onMenuSettings`, `onUpdateAvailable`,
`onUpdateProgress`, `onOpenCodeInstallProgress`, `onPhoneEvent`,
`onTutorMaterial`, `onReviewProposal(Cancel)`, `onLinkConfirm`,
`onLivrosProgresso`, `onLivrosTutor`, `setKeymap`, `setUiScale`,
`activityColumn`, `activityList`, `conferirGlobalGet`, `examRound`,
`studyReviewToday`, `updateProgressState`, `updateResult`,
`openCodeInstallSupported`, `firstRunDefaults` (retorna vazio logado).
Total: 44 linhas `SUMMA_CASCA` por boot, 0 erros.

## O shim (casca-real/shim-boot.mjs, embutido em casca.html)

- Script clássico inline no fim do `<body>` (hash SHA-256 no CSP do
  `casca.html`, como o script inline de i18n da 1.5.3): garante
  `window.desk` **antes** do módulo do renderer. Como módulo separado ele
  não rodava a tempo — provado: primeira tentativa pintou só o HTML
  estático, sem nenhuma linha no log.
- Tauri via `window.__TAURI_INTERNALS__.invoke` (o `casca.html` não passa
  pelo Vite como módulo do shim; o renderer continua 100% o arquivo real).
- `Proxy` sobre o objeto real: propriedade desconhecida vira stub nomeado
  que loga em `window.__deskChamadasBoot` + stderr (`registrar_log`) e
  resolve `undefined`. Símbolos devolvem `undefined`.
- Config isolada: comandos Rust `casca_config` / `casca_gravar_estado`
  leem/gravam `~/Library/Caches/summa-nativo/casca-b1/estado.json`
  (override `SUMMA_NATIVO_CASCA_DIR`). Nunca a config real da Summa.
- Teste do comportamento: `tests/casca-shim.test.mjs` (4 casos: init com
  curso sintético e tema da URL, stub logado, ouvinte que não dispara,
  save na pasta isolada).

## Paridade com a 1.5.3 no recorte de boot

| Item da casca | Na 1.5.3 (Electron) | No porte B.1 | Evidência |
|---|---|---|---|
| Janela, abas de matéria, menus Estudar/Buscar/Config | renderTabsView/renderMenus (Bend tabsview) | igual, mesma árvore | capturas casca-claro/escuro.png |
| Leitores vazios (2 painéis) | PdfPanel vazio "Solte um PDF aqui" | igual, sem PDF | capturas; library vazia no init |
| Coluna do tutor desligado + composer | S.link off, composer | igual ("Tutor desligado", "Chamar o tutor") | capturas; detectedOpenCode='' |
| Calculadora (Bend calcview) | initCalculator | igual, visível na faixa | captura rodapé |
| Tema claro/escuro | state.theme + light-dark() | igual via ?tema= (env) | 2 capturas; log endereco tema=claro |
| Idioma pt-BR (catálogo antes do paint) | uiTextReady + initialLanguage | igual (--mesa-language vira ?lang→initialLanguage) | log; textos PT sem chave crua |
| Primeira abertura (setup) | firstrun quando sem matéria curso | **stub**: curso sintético kind=course pula o setup | log firstRunDefaults stub; ver DECISÃO |
| Novidades (release notes) | abre 1x por versão | **stub por estado**: releaseNotesSeen=1.5.3 semeado | boot3 abriu o diálogo real; boot4 limpo |
| Tutor/conexão OpenCode | connect() no boot se engineReady | **stub**: engineReady falso, chamadas viram stub logado | log: tutorWarm/connect ausentes |
| PDF/chat/GeoGebra funcionais | hosts completos | **stub**: ggbBoard etc. logados, nada dispara | log de boot |
| Menu nativo do SO (⌘K etc.) | desk-menu.cjs + onMenu* | **stub**: ouvintes registrados, nunca disparam | log onMenu* |
| Atualizador da Summa | update-host | **stub** (o da fatia A.4 continua atrás da feature) | log onUpdate*; test:atualizador 3/3 |
| Geometria/tema da janela SO | BrowserWindow + placeWindow | Tauri conf da fatia (1280x800) | tauri.conf.json inalterado |

## DECISÃO (bloqueios nomeados, sem inventar sucesso)

1. **Setup de primeira abertura não é exercitado**: `wantsFirstRunScreen`
   (`first-run-boot.mjs:15-17`) exige curso com `kind==='course'`; o shim
   semeia esse curso para a mesa pintar direto. Exercitar o fluxo completo
   (criar matéria via `saveConfig`/`firstRunPrepare`) é trabalho de
   config/i18n, fora do recorte de boot. O diálogo real do setup **foi**
   visto pintando (boot2, antes do `kind`), então o caminho renderiza.
2. **Sem WebContentsView do GeoGebra**: o applet real usa view nativa por
   cima do DOM (`ggb.mjs`/`geogebra-host.cjs`); no B.1 as chamadas
   `ggb*` são stub logado. A fatia mantém o iframe `ggb.html`.
3. **Renderer copiado, não gerado**: `casca-real/` é cópia fiel da tag
   v1.5.3 (src/ inteiro, 673 arquivos + generated). Divergências futuras
   da Summa não entram sozinhas — recópia manual a cada bump.
4. **CSP**: o `casca.html` mantém o CSP real + 1 hash (o do shim inline).
   O `connect-src 'self'` não bloqueia o IPC do Tauri (internals).

## Regressão (tudo verde ao fim)

- `npm test` — 13 + 4 (shim) = **17 pass**, 0 fail.
- `cargo test` (pela trava) — **2 pass** (base64), 0 fail.
- `npm run test:janela` — **8/8** em 38,5 s (boot-eventos, primeira-pagina,
  salto-700, busca-contador, chat-formulas, geogebra, tema-claro/escuro).
  Nenhum caso mudou: o alvo de boot continua a fatia (sem `SUMMA_NATIVO_CASCA`).
- `npm run test:atualizador` — **3/3 PASS** (feature `atualizador-teste`
  compila e o harness baixa/instala/recusa assinatura como antes).
- Build normal (sem feature) pela trava: `.app` 15,74 MiB + dmg, EXIT=0.

## Como reproduzir

```sh
cd summa-nativo/tauri
npm ci            # só na primeira vez
export CARGO_TARGET_DIR=$HOME/Library/Caches/summa-nativo/target-tauri
../comum/pesado.sh npm run tauri build
SUMMA_NATIVO_CASCA=1 SUMMA_NATIVO_TEMA=claro \
  "$CARGO_TARGET_DIR/release/summa-nativo-tauri" 2>/tmp/boot.log
# stderr: linhas SUMMA_CASCA (stubs nomeados) — 44 por boot, 0 SUMMA_CASCA_ERRO
```

## Inventário — os 172 hosts `desk/*.cjs` por área do porte

Contagem: boot/casca 15 · PDF 12 · chat/OpenCode 53 · GeoGebra 5 ·
Conferir 2 · config/i18n 9 · atualizador 18 · resto 58. Critério: nome do
arquivo + papel no `main.cjs`/preload; área = etapa futura dona do porte.

| Host | Área | Motivo |
|---|---|---|
| `activity-bridge.cjs` | resto | peças e prévias de atividade (fora do recorte B.1) |
| `activity-document.cjs` | resto | peças e prévias de atividade (fora do recorte B.1) |
| `activity-host.cjs` | resto | peças e prévias de atividade (fora do recorte B.1) |
| `activity-lockdown-script.cjs` | resto | peças e prévias de atividade (fora do recorte B.1) |
| `activity-page-script.cjs` | resto | peças e prévias de atividade (fora do recorte B.1) |
| `activity-piece.cjs` | resto | peças e prévias de atividade (fora do recorte B.1) |
| `activity-preview-drafts.cjs` | resto | peças e prévias de atividade (fora do recorte B.1) |
| `activity-preview.cjs` | resto | peças e prévias de atividade (fora do recorte B.1) |
| `activity-protocol.cjs` | resto | peças e prévias de atividade (fora do recorte B.1) |
| `activity-runtime.cjs` | resto | peças e prévias de atividade (fora do recorte B.1) |
| `activity-store.cjs` | resto | peças e prévias de atividade (fora do recorte B.1) |
| `ambitus-bridge-host.cjs` | resto | funcionalidade fora do recorte B.1 |
| `ambitus-bridge-wiring.cjs` | resto | funcionalidade fora do recorte B.1 |
| `ambitus-page-broker.cjs` | resto | funcionalidade fora do recorte B.1 |
| `app-icon-host.cjs` | boot/casca | janela, partida e casca do app |
| `badge-image.cjs` | resto | funcionalidade fora do recorte B.1 |
| `bookmarks.cjs` | config/i18n | configuração, idioma e estado |
| `bundle-electron.cjs` | atualizador | atualização do app |
| `bundle-runtime.cjs` | resto | funcionalidade fora do recorte B.1 |
| `calculator-host.cjs` | resto | funcionalidade fora do recorte B.1 |
| `capture-mac.cjs` | resto | funcionalidade fora do recorte B.1 |
| `capture-win.cjs` | resto | funcionalidade fora do recorte B.1 |
| `card-host.cjs` | chat/OpenCode | tutor, sessões e estudo |
| `card-session.cjs` | chat/OpenCode | tutor, sessões e estudo |
| `card-store.cjs` | chat/OpenCode | tutor, sessões e estudo |
| `chat-export-host.cjs` | chat/OpenCode | tutor, sessões e estudo |
| `chat-pdf-grants.cjs` | PDF | leitor e materiais em PDF |
| `chat-pdf-host.cjs` | PDF | leitor e materiais em PDF |
| `compile-cache.cjs` | boot/casca | janela, partida e casca do app |
| `components.cjs` | resto | funcionalidade fora do recorte B.1 |
| `conferir-global-shortcut.cjs` | Conferir | captura e conferência de tela |
| `conferir-host.cjs` | Conferir | captura e conferência de tela |
| `config-write.cjs` | config/i18n | configuração, idioma e estado |
| `config.cjs` | config/i18n | configuração, idioma e estado |
| `course-notes-host.cjs` | chat/OpenCode | tutor, sessões e estudo |
| `course-state-host.cjs` | chat/OpenCode | tutor, sessões e estudo |
| `courses.cjs` | chat/OpenCode | tutor, sessões e estudo |
| `deletion-undo.cjs` | resto | funcionalidade fora do recorte B.1 |
| `desk-guards-host.cjs` | resto | funcionalidade fora do recorte B.1 |
| `desk-log.cjs` | resto | funcionalidade fora do recorte B.1 |
| `desk-menu.cjs` | boot/casca | janela, partida e casca do app |
| `desk-notify-host.cjs` | resto | funcionalidade fora do recorte B.1 |
| `desk-state-host.cjs` | config/i18n | configuração, idioma e estado |
| `desk-state-sanitize.cjs` | config/i18n | configuração, idioma e estado |
| `executable-host.cjs` | resto | funcionalidade fora do recorte B.1 |
| `figure-preview.cjs` | chat/OpenCode | tutor, sessões e estudo |
| `file-guard.cjs` | resto | funcionalidade fora do recorte B.1 |
| `file-scan.cjs` | resto | funcionalidade fora do recorte B.1 |
| `first-run.cjs` | boot/casca | janela, partida e casca do app |
| `free-boot-recovery.cjs` | boot/casca | janela, partida e casca do app |
| `free-host.cjs` | chat/OpenCode | tutor, sessões e estudo |
| `free-promotion-host.cjs` | chat/OpenCode | tutor, sessões e estudo |
| `free-promotion.cjs` | chat/OpenCode | tutor, sessões e estudo |
| `free-session-host.cjs` | chat/OpenCode | tutor, sessões e estudo |
| `free-workspace-materials.cjs` | chat/OpenCode | tutor, sessões e estudo |
| `free-workspace-promotion.cjs` | chat/OpenCode | tutor, sessões e estudo |
| `free-workspace-record.cjs` | chat/OpenCode | tutor, sessões e estudo |
| `free-workspace-store.cjs` | chat/OpenCode | tutor, sessões e estudo |
| `free-workspaces.cjs` | chat/OpenCode | tutor, sessões e estudo |
| `geogebra-host.cjs` | GeoGebra | applet e quadro GeoGebra |
| `geogebra-pack.cjs` | GeoGebra | applet e quadro GeoGebra |
| `ggb-board.cjs` | GeoGebra | applet e quadro GeoGebra |
| `ggb-cache.cjs` | GeoGebra | applet e quadro GeoGebra |
| `ggb-pack-protocol.cjs` | GeoGebra | applet e quadro GeoGebra |
| `history-media-host.cjs` | chat/OpenCode | tutor, sessões e estudo |
| `ink-bridge-lifecycle.cjs` | resto | funcionalidade fora do recorte B.1 |
| `install-location.cjs` | boot/casca | janela, partida e casca do app |
| `installed-app-redirect.cjs` | boot/casca | janela, partida e casca do app |
| `installer-switch.cjs` | boot/casca | janela, partida e casca do app |
| `json-file.cjs` | config/i18n | configuração, idioma e estado |
| `language-host.cjs` | config/i18n | configuração, idioma e estado |
| `layout-presets.cjs` | resto | sem dono no recorte B.1 (verificar na etapa dona) |
| `legacy-bundle.cjs` | boot/casca | janela, partida e casca do app |
| `lib.cjs` | resto | funcionalidade fora do recorte B.1 |
| `link-confirm-host.cjs` | resto | funcionalidade fora do recorte B.1 |
| `linux-appimage-update.cjs` | atualizador | atualização do app |
| `linux-desktop.cjs` | atualizador | atualização do app |
| `livros-host.cjs` | resto | funcionalidade fora do recorte B.1 |
| `macos-dmg-update.cjs` | atualizador | atualização do app |
| `macos-dmg-worker.cjs` | atualizador | atualização do app |
| `macos-release.cjs` | resto | sem dono no recorte B.1 (verificar na etapa dona) |
| `macos-switch-backfill.cjs` | resto | sem dono no recorte B.1 (verificar na etapa dona) |
| `main.cjs` | boot/casca | janela, partida e casca do app |
| `material-model.cjs` | resto | funcionalidade fora do recorte B.1 |
| `material-pdf.cjs` | PDF | leitor e materiais em PDF |
| `material-preview-host.cjs` | chat/OpenCode | tutor, sessões e estudo |
| `mentions-host.cjs` | chat/OpenCode | tutor, sessões e estudo |
| `mini-mode-host.cjs` | boot/casca | janela, partida e casca do app |
| `no-hints-host.cjs` | resto | funcionalidade fora do recorte B.1 |
| `no-hints-tutor.cjs` | resto | funcionalidade fora do recorte B.1 |
| `notebook-ink-model.cjs` | resto | funcionalidade fora do recorte B.1 |
| `notebook-leftovers.cjs` | resto | funcionalidade fora do recorte B.1 |
| `notebook-note.cjs` | resto | funcionalidade fora do recorte B.1 |
| `opencode-host.cjs` | chat/OpenCode | tutor, sessões e estudo |
| `opencode-install-host.cjs` | chat/OpenCode | tutor, sessões e estudo |
| `opencode-key-store.cjs` | chat/OpenCode | tutor, sessões e estudo |
| `opencode-providers-host.cjs` | chat/OpenCode | tutor, sessões e estudo |
| `opencode-tutor-host.cjs` | chat/OpenCode | tutor, sessões e estudo |
| `passivity-host.cjs` | chat/OpenCode | tutor, sessões e estudo |
| `pdf-drop-host.cjs` | PDF | leitor e materiais em PDF |
| `pdf-grants.cjs` | PDF | leitor e materiais em PDF |
| `pdf-host.cjs` | PDF | leitor e materiais em PDF |
| `pdf-page-glyphs.cjs` | PDF | leitor e materiais em PDF |
| `pdf-page-render.cjs` | PDF | leitor e materiais em PDF |
| `pdf-page-text.cjs` | PDF | leitor e materiais em PDF |
| `pdf-page-view.cjs` | PDF | leitor e materiais em PDF |
| `pdf-read-path.cjs` | PDF | leitor e materiais em PDF |
| `pdf-render-preload.cjs` | PDF | leitor e materiais em PDF |
| `pending.cjs` | resto | funcionalidade fora do recorte B.1 |
| `phone-cast.cjs` | resto | funcionalidade fora do recorte B.1 |
| `phone-host.cjs` | resto | funcionalidade fora do recorte B.1 |
| `phone-image.cjs` | resto | funcionalidade fora do recorte B.1 |
| `phone-look.cjs` | resto | funcionalidade fora do recorte B.1 |
| `phone-network.cjs` | resto | funcionalidade fora do recorte B.1 |
| `phone-page.cjs` | resto | funcionalidade fora do recorte B.1 |
| `phone-qr.cjs` | resto | funcionalidade fora do recorte B.1 |
| `phone-upload.cjs` | resto | funcionalidade fora do recorte B.1 |
| `piece-ask-host.cjs` | chat/OpenCode | tutor, sessões e estudo |
| `png-flatten.cjs` | resto | funcionalidade fora do recorte B.1 |
| `preload.cjs` | resto | sem dono no recorte B.1 (verificar na etapa dona) |
| `prompt-images.cjs` | chat/OpenCode | tutor, sessões e estudo |
| `quadro-open-host.cjs` | resto | funcionalidade fora do recorte B.1 |
| `renderer-entry.cjs` | boot/casca | janela, partida e casca do app |
| `renderer-save-host.cjs` | boot/casca | janela, partida e casca do app |
| `resume.cjs` | resto | funcionalidade fora do recorte B.1 |
| `review-draft.cjs` | chat/OpenCode | tutor, sessões e estudo |
| `review-proposal-host.cjs` | chat/OpenCode | tutor, sessões e estudo |
| `review.cjs` | chat/OpenCode | tutor, sessões e estudo |
| `send.cjs` | resto | funcionalidade fora do recorte B.1 |
| `session-handoff-host.cjs` | chat/OpenCode | tutor, sessões e estudo |
| `session-library-host.cjs` | chat/OpenCode | tutor, sessões e estudo |
| `sidechat-engine.cjs` | chat/OpenCode | tutor, sessões e estudo |
| `sidechat-host.cjs` | chat/OpenCode | tutor, sessões e estudo |
| `sidechat-manager.cjs` | chat/OpenCode | tutor, sessões e estudo |
| `sidechat-store.cjs` | chat/OpenCode | tutor, sessões e estudo |
| `sidechat-window-host.cjs` | chat/OpenCode | tutor, sessões e estudo |
| `state-adapter.cjs` | config/i18n | configuração, idioma e estado |
| `study-backup-host.cjs` | chat/OpenCode | tutor, sessões e estudo |
| `study-host.cjs` | chat/OpenCode | tutor, sessões e estudo |
| `study-records-host.cjs` | chat/OpenCode | tutor, sessões e estudo |
| `study.cjs` | chat/OpenCode | tutor, sessões e estudo |
| `studycontext.cjs` | chat/OpenCode | tutor, sessões e estudo |
| `switch-alias-cleanup.cjs` | resto | funcionalidade fora do recorte B.1 |
| `title-bar-host.cjs` | boot/casca | janela, partida e casca do app |
| `triage-host.cjs` | chat/OpenCode | tutor, sessões e estudo |
| `tutor-bridge-host.cjs` | chat/OpenCode | tutor, sessões e estudo |
| `tutor-contract.cjs` | chat/OpenCode | tutor, sessões e estudo |
| `tutor-default-engine.cjs` | chat/OpenCode | tutor, sessões e estudo |
| `tutor-engine-host.cjs` | chat/OpenCode | tutor, sessões e estudo |
| `tutor-materials.cjs` | chat/OpenCode | tutor, sessões e estudo |
| `tutor-prompt-host.cjs` | chat/OpenCode | tutor, sessões e estudo |
| `tutor-relink.cjs` | chat/OpenCode | tutor, sessões e estudo |
| `tutor-session-ipc.cjs` | chat/OpenCode | tutor, sessões e estudo |
| `update-download.cjs` | atualizador | atualização do app |
| `update-host.cjs` | atualizador | atualização do app |
| `update-lock-refusal.cjs` | atualizador | atualização do app |
| `update-origin.cjs` | atualizador | atualização do app |
| `updater-check.cjs` | atualizador | atualização do app |
| `updater-core.cjs` | atualizador | atualização do app |
| `updater-files.cjs` | atualizador | atualização do app |
| `updater-npm-ci.cjs` | atualizador | atualização do app |
| `updater-signature.cjs` | atualizador | atualização do app |
| `updater-worker.cjs` | atualizador | atualização do app |
| `updater.cjs` | atualizador | atualização do app |
| `user-data.cjs` | config/i18n | configuração, idioma e estado |
| `visible-engines.cjs` | chat/OpenCode | tutor, sessões e estudo |
| `web-guards.cjs` | resto | funcionalidade fora do recorte B.1 |
| `window-display-host.cjs` | boot/casca | janela, partida e casca do app |
| `windows-install.cjs` | atualizador | atualização do app |
| `windows-installer-update.cjs` | atualizador | atualização do app |
| `windows-shortcut.cjs` | resto | sem dono no recorte B.1 (verificar na etapa dona) |
| `xopp-authorization.cjs` | resto | funcionalidade fora do recorte B.1 |

## Inventário — áreas de `desk/src/` (673 arquivos)

| Área de `desk/src/` | Área do porte | Motivo (1 linha) |
|---|---|---|
| `main.mjs`, `state.mjs`, `view-host.mjs`, `header-tabs.mjs`, `nav*.mjs`, `dialogs.mjs`, `layout-*.mjs`, `menu-roving.mjs`, `title-bar.mjs`, `mini-mode.*`, `escape-policy.mjs`, `pointer-drag.mjs`, `startup-marks.mjs` | boot/casca | esqueleto da mesa e do boot |
| `boot-*.mts`, `boot-host.mts`, `boot-ipc-host.mts`, `ipc-registrar.mts`, `desk-boot-config.mts`, `desk-version.mts`, `boot-cofre-host.mts`, `cofre-real.mts`, `config-salvage.mts` | boot/casca (main) | partida do processo principal |
| `pdf/` (pdf.mjs, pdfjs-loader, zoom, rotations...) + `materials/` + `notebook-xopp.mjs` | PDF | leitores, materiais e anotações |
| `chat/`, `composer/`, `queue/`, `tutor/`, `sidechat/`, `cards/`, `agents/`, `connect-flight.mjs`, `engine-facts.mjs`, `model-*.mjs`, `effort-strip.mjs`, `session-*.mjs`, `course-conversations.mjs`, `visible-engines-ui.mjs`, `context-*.mjs`, `meter-usage.mjs` | chat/OpenCode | conversa, fila e motor |
| `ggb.mjs` | GeoGebra | ponte com o applet |
| `conferir.mjs`, `conferir-global.mjs`, `capture-*.mjs` | Conferir | captura e conferência |
| `i18n.mjs`, `ui-text.mjs`, `locale-loader.mjs`, `locales/`, `settings/` (parte), `accent-*.mjs`, `layout-save.mjs` | config/i18n | idioma, tema e preferências |
| `setup/`, `first-run` (via generated), `release-notes*`, `installer-switch.mjs`, `about-update.mjs`, `update-progress-ui.mjs` | atualizador/setup | primeira abertura e update |
| `study/`, `study-data/`, `worklog/`, `activities/`, `activity*.mjs/css`, `ambitus-page.mjs`, `quadro/`, `livros/`, `phone/`, `mascote/`, `history/`, `figures/`, `extensions/`, `generated/` (69 artefatos Bend) | resto (fatia própria futura) | estudo, peças, livros e Bend |
| `fonts/`, `fonts.css`, `*-qol.css`, `motion.css`, `icon-motion.*`, `summa-qol.css`, `study/*.css` | boot/casca (visual) | folhas e fontes da casca |

Nota: `study-data/` e `agents/*.cjs` são lado-main (CommonJS) e entram na
cópia, mas não no grafo do renderer — o Vite só empacota o alcançável.
