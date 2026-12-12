# B.11 R12 + S1 — Inventário de stubs restantes e tutor desligado

Fatia de inventário/investigação sobre o HEAD com R4+R5+R1+R2 em merge
(branch `summa-nativo/fase-1`). Nenhuma feature nova; duas correções
pontuais de stub com machinery já pronta (DECISÃO 18). Leitura fiel só em
`/tmp/summa-nativo-ref` (1.5.3); nada de `~/Developer/summa`.

## Método (três superfícies enumeradas na prática)

1. **Fiel**: `desk/preload.cjs` carregado em `vm` com `electron` fake;
   `contextBridge` capturou `deskApi` → **251 chaves**. Cada método foi
   chamado com payload genérico para mapear método → canal IPC (saída em
   `/tmp/r12-fiel-mapa.tsv`, reproduzida nas tabelas).
2. **Renderer**: grep `desk.<nome>` nos 574 arquivos de `casca-real/src`
   (byte-fiel) → **216 métodos chamados**; conferido idêntico nos 574 de
   `desk/src` da referência (mesmo conjunto, zero diferença).
3. **Porte**: composição estática da superfície — literal `deskReal`
   (`shim-boot.mjs`, 49 chaves) + spreads das fábricas (biblioteca, tutor,
   ggb, conferir, config, atalhos, provedores, lateral), delegados B.7
   (livros/estudo/cartão) e registros dinâmicos `on*` — cruzada com (1);
   cada ausente conferido por grep `\<nome\>` nos 39 shims (zero
   ocorrências, salvo falsos amigos anotados). Execução real do porte via
   sonda Node com loader fake para `@tauri-apps/api/core` (sem
   `node_modules` neste worktree) — saídas no fim.

**Como um stub aparece**: `deskReal` é envolto em
`new Proxy(deskReal, …)` ([shim-boot.mjs:3037](/Users/would/.t3/worktrees/Experimentos/t3-19a7e85d-79301dd95ddaeddd/summa-nativo/tauri/casca-real/shim-boot.mjs:3037));
leitura de chave ausente devolve `stubNomeado(nome)`
([shim-boot.mjs:309](/Users/would/.t3/worktrees/Experimentos/t3-19a7e85d-79301dd95ddaeddd/summa-nativo/tauri/casca-real/shim-boot.mjs:309)),
que loga `STUB desk.<nome>` via `registrarChamada`
([shim-boot.mjs:72](/Users/would/.t3/worktrees/Experimentos/t3-19a7e85d-79301dd95ddaeddd/summa-nativo/tauri/casca-real/shim-boot.mjs:72))
e resolve **`undefined`**. Efeito colateral decisivo: `typeof
desk.<ausente> === 'function'` é **sempre true** — guardas do renderer
tomam o caminho “existe” e quebram depois, no uso do retorno.

## Resumo (pós-correções desta fatia)

| Grupo | Qtd | Classe (i) dono parte/fatia | Classe (ii) morto | Classe (iii) sem dono |
|---|---|---|---|---|
| Proxy (ausente → `undefined`) | 36 | 29 | 1 | 6 |
| Presente, corpo constante stub | 5 | 2 | 0 | 3 |
| Ouvinte registrado, nunca dispara | 6 | 1 | 0 | 5 |
| **Corrigidos nesta fatia** | 2 | — | — | — |

(i) = parte nomeada no inventário B.1 (`RESULTADO-B1.md`) ou fatia do
PARIDADE, **sem fatia entregue**. (iii) = bucket “resto” do B.1 ou nenhum
dono localizado; fatia proposta na DECISÃO correspondente. Nenhum dos 36+5+6
consta como `[~]` com dono no `fase-1/PARIDADE.md` (grep por tema: zero
ocorrências — backup, miniMode, readImage, triage, phone, ambitus etc.).

## Tabela 1 — Proxy: método ausente no porte, fiel existe

`Porte` = Proxy em `shim-boot.mjs:3037` → `stubNomeado` resolve `undefined`
(salvo indicado). `Fiel` = `desk/preload.cjs:<linha>` (canal). Chamador =
renderer byte-fiel (`casca-real/src/…` = `desk/src/…` da 1.5.3).

| Método | Porte · chamador | Fiel | Classe/dono · visível |
|---|---|---|---|
| `backupStatus` | Proxy · `main.mjs:328` (obterConfig faz `.settings` → TypeError) | `preload:325` `study-backup-status` | (i) chat/OpenCode (B.1) · **sim** |
| demais `backup*` (11): `backupActiveCourse`, `backupConfig`, `backupGitPush`, `backupList`, `backupOpenFolder`, `backupPickFolder`, `backupRestoreApply`, `backupRestoreCancel`, `backupRestorePreview`, `backupRun`, `backupVerify` | Proxy · `main.mjs:328-346` (getters do painel) | `preload:325-330` `study-backup-*` | (i) chat/OpenCode · **sim** |
| `shareExportCourse`, `shareImportCourse`, `shareImportPreview`, `sharePickFile` | Proxy · `main.mjs:341-345` (import: `result.data` → TypeError) | `preload:330` `course-share-*` | (i) chat/OpenCode · **sim** |
| `historyMediaRead` | Proxy · `history/history-media.mjs:115` (hit `undefined` → placeholder) | `preload:433` `history-media-read` | (i) chat (`history-media-host`) · **sim** |
| `readImage` | Proxy · `chat/chat-assets.mjs:26` (hit falsy → `assetFallback`) | `preload:431` `read-image` (`pdf-host.cjs:91`) | (i) PDF (`pdf-host`) · **sim** |
| `openImage` | Proxy · `chat/chat-assets.mjs:119` (`.catch(toast)` nunca dispara) | `preload:431` `open-image` (`pdf-host.cjs:95`) | (i) PDF · não |
| `openXournal` | Proxy · `main.mjs:87` (`.catch(toast)` nunca dispara; item morto) | `preload:450` `open-xournal` (handler não localizado nos `desk/*.cjs`) | (iii) propor fatia · não |
| `triageReport` | Proxy · `triage.mjs:87` (`answer?.ok` falsy → “falhou” sem tentar) | `preload:429` `triage-report` | (i) chat (`triage-host`) · **sim** |
| `triageOpenIssue` | Proxy · `triage.mjs:119` (idem, erro vazio) | `preload:430` `triage-open-issue` | (i) chat · **sim** |
| `updateSwitchTarget` | Proxy · `installer-switch.mjs:33` (falsy → botão nunca aparece) | `preload:583` `update-switch-target` | (i) boot/casca · não |
| `updateSwitch` | Proxy · `installer-switch.mjs:44` (inalcançável sem o alvo) | `preload:583` `update-switch` | (i) boot/casca · não |
| `openCodeInstallSupported` | Proxy → `false` · `release-notes-ui.mjs:277`, `setup/first-run.mjs:442` (botão oculto) | `preload:549` `opencode-install-supported` | (i) chat (`opencode-install-host`) · **sim** (ausência) |
| `openCodeInstall` | Proxy · `release-notes-ui.mjs:141`, `setup/first-run.mjs:246` (inalcançável c/ botão oculto; se oferecido, erro genérico) | `preload:549` `opencode-install` | (i) chat · **sim** (ausência) |
| `phoneStart` | Proxy · `phone/phone-photo.mjs:101` (status `undefined`, sem QR/toast) | `preload:554` `phone-start` | (iii) resto phone · **sim** |
| `phoneStop` | Proxy · `phone/phone-photo.mjs:110` (status `undefined` pintado) | `preload:554` `phone-stop` | (iii) resto phone · **sim** |
| `phoneStatus` | Proxy · **nenhum chamador** em todo `desk/src` (grep: só o preload) | `preload:554` `phone-status` | (ii) **morto na fiel** · não |
| `miniMode` | Proxy · `mini-mode.mjs:211` (`state?.alwaysOnTop` → entra no mini sem encolher a janela) | `preload:545` `mini-mode` | (i) boot/casca (`mini-mode-host`) · **sim** |
| `quadroOpenFromCourse` | Proxy · `study/quadro/quadro-open.mjs:16` (estado do quadro `undefined` → vazio) | `preload:484` `quadro-open-from-course` | (iii) resto (`quadro-open-host`) · **sim** |
| `readNotebookPage` | Proxy · `notebook-send.mjs:29` (guarda `typeof` passa; `image=''` → fallback miniatura) | `preload:533` `notebook-page-read` | (iii) resto; receita na DECISÃO 10 · **sim** (degradação) |
| `linkConfirmRespond` | Proxy · `main.mjs:645` (só via `onLinkConfirm`, mudo — inalcançável) | `preload:577` `link-confirm-respond` | (iii) resto (`link-confirm-host`) · não |
| `autoCompaction` | Proxy · `context-meter.mjs:122` (gate `capabilities()` barra antes; caps off = false) | `preload:440` `pi-auto-compaction` (host fiel lança sempre p/ opencode) | (i) chat · não |
| `materialPreview` | Proxy · `study/free-study-pdf.mjs:328` **via indireto** `materialPreviewApi()` (`typeof` no Proxy = function) → erro pintado | `preload:498` `material-preview` (`material-preview-host` → `material-pdf` printToPDF) | (i) fatia-19 D2 · **sim** |
| `materialPreviewCancel` | Proxy · `study/free-study-pdf.mjs:61` (cancel fire-and-forget, sem efeito) | `preload:502` `material-preview-cancel` | (i) fatia-19 D2 · não |
| `noteCardSave` | **CORRIGIDO** (DECISÃO 18) | `preload:497` `note-card-save` | resolvido · era sim |
| `reviewUndo` | **CORRIGIDO** (DECISÃO 18) | `preload:383` `review-undo` | resolvido · era sim (latente) |

Contagem: pré-correção eram 38 nomes fiel−porte (34 chamados via
`desk.<nome>`, 3 indiretos — par `materialPreview` + `reviewUndo` — e 1
morto, `phoneStatus`). Corrigidos `noteCardSave` e `reviewUndo`. Restam
**36 Proxy**: 33 diretos + 2 indiretos (`materialPreview` par) + 1 morto
(`phoneStatus`).

## Tabela 2 — Presentes no porte, corpo constante (stub silencioso ou nomeado)

| Método | Porte | Fiel | Classe/dono · visível |
|---|---|---|---|
| `revealCourseFolder` | `shim-boot.mjs:2439` loga STUB e devolve `{ok:true}` | `preload:375` `course-reveal-folder` (`pdf-host.cjs:24` abre a pasta) | (i) PDF · não (clique sem efeito; chamador `pdf/pdf.mjs:281` só toasta em erro) |
| `ambitusInkStatus` | `shim-boot.mjs:2602` `{enabled:false}` **sem log nomeado** | `preload:377` `ambitus-ink-status` | (iii) resto ambitus · **sim** (switch nunca liga) |
| `ambitusInkSet` | `shim-boot.mjs:2603` `{enabled:false}` sem log (falta `ok`) | `preload:378` `ambitus-ink-set` (`ambitus-bridge-wiring.cjs:161` gate nomeado + persiste) | (iii) · **sim** (toggle reverte + erro genérico `settings-ink.mjs`) |
| `tutorContract` | `shim-boot.mjs:2604` `[]` sem log | `preload:548` `tutor-contract` (`tutor-contract.cjs`) | (i) chat · **sim** (seção Contratos sempre vazia, `context-dock.mjs:227`) |
| `components` | `shim-boot.mjs:2685` `{}` sem log | `preload:584` `components` (`components.cjs` lista rows) | (iii) resto · **sim** (Sobre sem linhas de componentes, `about-update.mjs:157`) |

Nota: `reviewDraftCancel` (`estudo-shim.mjs:1813`, `async () => undefined`)
**não** entra como lacuna visível: o único chamador fiel faz
fire-and-forget com `.catch(()=>{})` e ignora o retorno; no porte o draft
não alimenta `reviewSave`. Registrado por completude; visível não.

## Tabela 3 — Ouvintes `on*` registrados que nunca disparam

Registro em `shim-boot.mjs:2892` via `registrarOuvinte`
([shim-boot.mjs:122](/Users/would/.t3/worktrees/Experimentos/t3-19a7e85d-79301dd95ddaeddd/summa-nativo/tauri/casca-real/shim-boot.mjs:122)):
a função **é** guardada, mas **não há produtor** (`dispararOuvintes` sem
chamadas para o canal — grep nos 39 shims). Exceção provada abaixo.

| Ouvinte | Assinante fiel | Fiel (canal) | Classe/dono · visível |
|---|---|---|---|
| `onAmbitusPage` | `main.mjs:83` (página Ambitus → bandeja do tutor) | `preload:530` | (iii) resto ambitus · não* |
| `onAmbitusPageThumb` | `main.mjs:83` (miniatura da página) | `preload:541` | (iii) · não* |
| `onOpenCodeInstallProgress` | `release-notes-ui.mjs` (progresso instalar) | `preload:550` | (i) chat (par do install) · não |
| `onPhoneEvent` | `phone/phone-photo.mjs:211` | `preload:555` | (iii) resto phone · **sim** c/ phoneStart |
| `onTutorMaterial` | `study/free-study.mjs:412` | `preload:508` `tutor-material` | (iii) resto; produtor = fluxo Livre (D2 adjacente) · **sim** (material do tutor nunca aparece na Livre) |
| `onLinkConfirm` | `main.mjs:641` (diálogo confirma link externo do GGB, #81) | `preload:578` | (iii) resto link-confirm · não |
| `onLivrosProgresso` | `main.mjs` (livros) | `preload:479` | **funcional**: produtor ligado em `shim-boot.mjs:1308` ← `livros-shim.mjs:1036`; o log STUB mente, o evento dispara · não |

\* Ausência da feature inteira (Ambitus não existe no porte): invisível
para quem nunca a teve; visível para quem manda página do Ambitus.

Conferidos **com produtor** (não são stub): `onMenu*` (menu nativo SO),
`onGgbOpen/onGgbBoard/onGgbReady/onGgbLoading` (`ggb-quadro.mjs`),
`onMenuCheck` (`conferir-shim.mjs:400`), `onLivrosTutor`
(`shim-boot.mjs:1305`), `onUpdateAvailable` (`shim-boot.mjs:2148`),
`onUpdateProgress`/`onCaptureAvailability` (eventos Tauri),
`onReviewProposal/Cancel`, `onEvent` (produtor `emitirParaOuvintes`
`shim-boot.mjs:500`, alimentado pelo tradutor do turno).

## Corrigidos nesta fatia (DECISÃO 18)

Duas lacunas cujo miolo já estava portado sob outro nome/contrato:

1. **`reviewUndo`** — o porte guardava o desfazer em
   `reviewUndoRemoved(token)` ([estudo-shim.mjs:533](/Users/would/.t3/worktrees/Experimentos/t3-19a7e85d-79301dd95ddaeddd/summa-nativo/tauri/casca-real/estudo-shim.mjs:533)),
   mas `reviewSave` em modo remove devolvia só o array, sem `undoToken` —
   o renderer fiel (`review.mjs:229`) só mostra o aviso Desfazer com
   `{items, undoToken, undoExpiresAt}`. Agora o remove responde esse
   objeto e `desk.reviewUndo({token, courseId})` restaura uma vez só,
   escopo do payload como no host fiel (`study-records-host.cjs:130`).
2. **`noteCardSave`** — porta fiel de `saveNote` existia como
   `cardSaveNote`; o renderer chama `desk.noteCardSave({id})`
   (`chat.mjs:63`). Alias de uma linha sobre a mesma implementação +
   entrada nos delegados B.7.

Evidência: `casca-estudo.test.mjs` 22/22 (asserções novas nos dois
caminhos, lado a lado com o contrato fiel) e `casca-shim.test.mjs` 5/5;
`casca.html` regenerado (`gerar-shim-casca.mjs`, diff só do fix + hash CSP).
Sonda Node: `desk.reviewUndo` registra `REAL desk.reviewUndo "B.7"` (antes,
Proxy STUB). Nenhum outro comportamento alterado.

## S1 — Tutor desligado (sem fake, sem serve)

### Gate do porte

Com `SUMMA_NATIVO_TUTOR_FAKE` desligado, `tutorLigado()` é false
([shim-boot.mjs:447](/Users/would/.t3/worktrees/Experimentos/t3-19a7e85d-79301dd95ddaeddd/summa-nativo/tauri/casca-real/shim-boot.mjs:447))
e os 16 métodos do tutor em `apoio-shim.mjs` (mais `sidechat*` em
`sidechat-shim.mjs`) caem em `stubNomeado` → **`undefined`**
([apoio-shim.mjs:423](/Users/would/.t3/worktrees/Experimentos/t3-19a7e85d-79301dd95ddaeddd/summa-nativo/tauri/casca-real/apoio-shim.mjs:423),
ramo `:428`). Sonda real (tutorFake=0): `connect/prompt/conversations/
commands/newSession/openSession/exportChat/compact/retryLastTurn/health/
tutorWarm/abort/connectCancel/sidechatPrompt/sidechatOpen =>
undefined | STUB`; `settings => {}`; `opencodeStatus`/`opencodeProviders`
estruturados de verdade (`provedores-shim`, REAL). `init`/`getConfig` off:
`detectedOpenCode=""`, `session=""`, `capabilities=null`.

### O que a UI faz nos dois lados

- **Partida limpa**: o renderer fiel só conecta no boot com
  `engineReady` (`detectedOpenCode` não-vazio, `main.mjs:787`); o porte
  off tem `detectedOpenCode=""` sempre → coluna desligada com composer e
  faixa, **paridade** (item `[x]` do PARIDADE segue válido).
- **Primeiro foco no composer, “Ligar”, enviar ou trocar de matéria**:
  o fiel voa `desk.connect()`; o host sobe o serve ou falha nomeado
  (`err.opencode.notFound` “O OpenCode não está instalado.”,
  `startExit`, timeout — `pt-BR.json:899,921,3069`) e a coluna mostra
  “Tutor sem resposta” + essa mensagem. O porte resolve `undefined`:
  o voo marca conectado, quebra em `result.models`
  (`connect-flight.mjs:155`) com **`Cannot read properties of undefined
  (reading 'models')`** em inglês cru, e a coluna mostra esse TypeError.
  No envio, o mesmo erro vira toast via `toastFailure`.
- **`prompt` desconectado NÃO acontece nos dois lados**: o envio fiel
  corre `connect()` antes (`chat.mjs:324`) e só chama `desk.prompt`
  depois do sucesso; no porte a promessa de connect rejeita no voo, então
  `prompt` nunca é alcançado pelo caminho de envio. A suspeita da revisão
  se confirma para `prompt` — a divergência mora no `connect`.

### Método a método (tutor desligado)

| Método | Porte off | Fiel off | Alcançável off? · visível |
|---|---|---|---|
| `connect` | `undefined` → TypeError no voo | lança nomeado (host) | sim (foco/Ligar/enviar/troca) · **sim** |
| `prompt` | `undefined` (nunca chamado) | `{sent:false,…}` estruturado se chamado | não (envio conecta antes) · não |
| `settings` | `{}` (tolerado por `updateSettings`) | lança nomeado (`pi-settings` conecta antes) | troca de modelo · **sim** (porte silencia; fiel toasta) |
| `conversations` | `undefined` → fallback `S.sessions` (vazio) | lista local persistida do host | sim (seletor de sessões) · **sim** |
| `newSession` | `undefined` → `data.workspace` TypeError → toast | cria sessão local + voa connect | sim (Nova conversa) · **sim** |
| `openSession` | `undefined` → TypeError → toast | abre histórico local | sim · **sim** |
| `exportChat` | `undefined` → guarda `r?.saved` → silêncio | exporta do registro local ou erro nomeado | sim · **sim** (ausência) |
| `compact` / `retryLastTurn` / `autoCompaction` | `undefined` | nomeado / `{refused}` | não — gate `capabilities()` false off nos dois · não |
| `commands` | `undefined` → guarda `Array.isArray` → lista local | lança → lista local | sim · não (paridade) |
| `health` | `undefined` | estado via ponte | não (só polling conectado) · não |
| `tutorWarm` | `undefined` (resultado ignorado, `.catch(){}`) | `{warmed}` mesmo off | sim (foco) · não |
| `abort` / `respond` | `undefined` | no-op nomeado | não (só com turno) · não |
| `connectCancel` | `undefined` (ignorado) | `false` | sim · não |
| `sidechatPrompt` | `undefined` aceito como enviado (bolha presa) | `{sent:false,error}` → restaura rascunho + toast | sim · **sim** |
| `sidechatOpen` | `undefined` → `adopt({})` painel vazio | payload local/engine | sim · **sim** (suave) |
| `sidechat*` (restante: Read/Warm/Abort/Save/SetModel/Context/Card*) | `undefined` | maioria lê/escreve loja local (funciona off) | sim · **provável**, não dissecado método a método (ver Limites) |
| `opencodeStatus` / `opencodeProviders` | estruturado real (provedores) | estruturado (host) | sim · não (paridade de forma) |
| `livrosTutor*` | throw nomeado do Rust (`tutor.rs:95` recusa o fake desligado) | throw nomeado da ponte | sim · não (forma igual, texto do dono) |

**Conclusão S1: divergência visível — sim.** O boot desligado é paridade,
mas qualquer gesto que voe `connect` mostra TypeError cru em vez da
mensagem nomeada; `newSession`/`openSession` toastam TypeError;
`sidechatPrompt` finge envio aceito; `conversations`/`exportChat` somem
em silêncio. Dono proposto: fatia “tutor desligado” sobre
`apoio-shim.mjs`/`sidechat-shim.mjs` — trocar o `stubNomeado`-`undefined`
por recusas fiéis por método (connect/new/open/conversations/exportChat
lançando os textos catalogados; `sidechatPrompt` respondendo
`{sent:false,error}`; `settings` mantendo `{}` só onde o chamador tolera).

## DECISÃOs

- **D1 (Proxy backup+share, 16 métodos)** — visível **sim**. Dono parte
  chat/OpenCode (B.1) sem fatia. Propor fatia backup/share (Rust: zip,
  git push, restore com preview) ou arquivar a feature por DECISÃO.
- **D2 (Proxy readImage/openImage/openXournal)** — visível **sim/não/não**
  (fallback de imagem no chat; aberturas mudas). Dono read/openImage:
  parte PDF (`pdf-host`). `openXournal`: sem dono localizado (handler não
  achado nos `desk/*.cjs`). Fatia pequena PDF: `readableImage` + `shell.openPath`
  equivalentes no Rust.
- **D3 (Proxy phoneStart/phoneStop + onPhoneEvent mudo)** — visível **sim**.
  Bucket resto (phone-* fora do B.1). Propor fatia telefone ou DECISÃO de
  arquivar a feature no porte.
- **D4 (Proxy triageReport/triageOpenIssue)** — visível **sim** (diálogo diz
  “falhou” sem ter tentado). Dono chat (`triage-host`). Fatia pequena.
- **D5 (Proxy updateSwitchTarget/updateSwitch)** — visível não (botão do
  Sobre nunca aparece). Dono boot/casca (`installer-switch`). Fatia pequena
  junto do atualizador.
- **D6 (Proxy openCodeInstallSupported/openCodeInstall + onOpenCodeInstallProgress mudo)** — visível **sim** por ausência (sem botão de instalar;
  setup cai no link oficial). Dono chat (`opencode-install-host`). Fatia
  própria (download+install com progresso) ou DECISÃO de não oferecer.
- **D7 (Proxy miniMode)** — visível **sim** (meio-estado: UI mini sem
  encolher). Dono boot/casca (`mini-mode-host`). Fatia de janela (Rust).
- **D8 (par link-confirm: Proxy linkConfirmRespond + onLinkConfirm mudo)** — visível não (feature inteira ausente; link externo do GGB sem diálogo). Sem dono de fatia (resto; issue fiel #81). Propor fatia pequena (canal Rust→JS + resposta) ou arquivar por DECISÃO.
- **D9 (Proxy quadroOpenFromCourse)** — visível **sim** (quadro vazio ao
  abrir peça da matéria na Livre). Sem dono (resto `quadro-open-host`).
  Propor fatia pequena sobre o executor de quadro já portado.
- **D10 (Proxy readNotebookPage)** — visível **sim** (degradação silenciosa
  para miniatura). Sem dono nomeado. Receita pronta: expor
  `lerPaginaCaderno` (`caderno-shim.mjs:431`, deps já montadas em
  `shim-boot.mjs:1732`) como `desk.readNotebookPage({caminho,pagina}) →
  {image}`; não trivial só pela fiação de deps — fatia pequena própria.
- **D11 (Proxy materialPreview/materialPreviewCancel)** — visível
  **sim/não**. Dono fatia-19 D2 (mesmo `printToPDF` do `material-pdf.cjs`
  fiel). Entram na fatia do material PDF, sem fatia separada.
- **D12 (Proxy historyMediaRead)** — visível **sim** (mídia do histórico
  vira placeholder). Dono chat (`history-media-host`). Fatia pequena.
- **D13 (Proxy autoCompaction)** — visível não (gateado; fiel lança sempre
  no engine opencode). Dono chat. Sem fatia: registrar recusa nomeada
  junto da fatia S1 se o gate mudar.
- **D14 (presente-stub revealCourseFolder `{ok:true}`)** — visível não.
  Dono parte PDF (host em `pdf-host.cjs:24`). Mínimo futuro: opener do SO
  via Rust/ `tauri-plugin-opener` com o caminho da pasta do curso.
- **D15 (presente-stub ambitusInkStatus/Set + onAmbitusPage/Thumb mudos)** — visível **sim** no toggle (reverte + erro genérico), não nas páginas. Sem dono (resto ambitus). Mínimo: `ambitusInkSet` responder recusa nomeada `{ok:false,reason}` em vez de constante muda; bridge completa é fatia própria.
- **D16 (presente-stub tutorContract `[]`)** — visível **sim** (Contratos
  sempre vazio). Dono chat. Fatia pequena (lista de contratos do curso).
- **D17 (presente-stub components `{}`)** — visível **sim** (Sobre sem
  componentes). Sem dono (resto `components.cjs`). Derivar rows do
  atualizador real na fatia do atualizador.
- **D18 (CORRIGIDO: reviewUndo + undoToken; noteCardSave)** — visível era
  **sim** (Desfazer de revisão nunca aparecia; salvar nota era no-op
  mudo). Corrigido nesta fatia sobre machinery existente; testes
  `casca-estudo` 22/22 + `casca-shim` 5/5; `casca.html` regenerado.
- **D19 (S1 tutor desligado)** — visível **sim**. Propor fatia “recusas
  nomeadas do tutor desligado” (apoio/sidechat): connect/new/open/
  conversations/exportChat com erros catalogados fiéis; sidechatPrompt
  `{sent:false,error}`; manter paridades provadas (commands, settings{}).
- **D20 (anexos sem ação)** — `phoneStatus`: (ii) morto na fiel, visível
  não. `onLivrosProgresso`: funcional apesar do log STUB. `updateCancel`/
  `updateRestart` ([shim-boot.mjs:2718](/Users/would/.t3/worktrees/Experimentos/t3-19a7e85d-79301dd95ddaeddd/summa-nativo/tauri/casca-real/shim-boot.mjs:2718))
  e `freeSaveMaterial`/`courseSaveMaterial`/`freePromote`/`freeAddMaterial`
  ([livre-materiais.mjs:169](/Users/would/.t3/worktrees/Experimentos/t3-19a7e85d-79301dd95ddaeddd/summa-nativo/tauri/casca-real/livre-materiais.mjs:169))
  **não são stubs silenciosos**: recusam com throw nomeado e dono
  (B.10-D9; fatia-19 D2/D3) — fora do inventário de lacunas.

## Anexos

- **Extras só do porte (8, nenhum chamado pelo renderer)**: superfície
  morta inofensiva — `__atalhosParaTeste` (hook de teste),
  `cardSaveNote`/`reviewRemove`/`reviewUndoRemoved`/`studyStatsEvent`/
  `courseNotesOpenObsidian` (delegados B.7 sem contraparte fiel;
  `reviewUndoRemoved` virou miolo do fix D18), `ggbTutorRun`/`ggbTutorState`.
- **Falsos positivos do grep do renderer (11)**: `calculator`, `conferir`,
  `endDay`, `geogebraTab`, `json`, `log`, `notebookTab`, `panels`,
  `sidechat`, `specs`, `two` — são `desk` local (`appConfig.desk`,
  `main.mjs:684`), comentários ou parâmetros, **não** `window.desk`.
  Provado por contexto em cada um.
- **PARIDADE**: nenhum item muda de descrição (os temas acima não constam
  do checklist; `reviewUndo`/`noteCardSave` também não constam — grep
  zero). Nenhuma caixa mexida, nenhuma nota adicionada.
- **Limites de verificação**: (a) hosts fiéis foram lidos, não executados
  (Electron ausente) — retornos off da fiel vêm do código do host +
  handling do renderer, não de rodada da 1.5.3; (b) `sidechat*` restante
  fora de Open/Prompt não foi dissecado método a método; (c) sonda do
  porte usa invoke fake em `/tmp` — comandos Rust fora do fake devolvem
  `undefined` (ruído `init.review indisponível` no boot da sonda, sem
  relação com o porte real) e os núcleos Bend não são semeados nela
  (a lógica dos dois fixes é provada pelo teste de fábrica com núcleos
  reais, 22/22); (d) handler de `open-xournal` não localizado por grep
  nos `desk/*.cjs` (só o preload) — dono marcado (iii) por isso.

## Saídas reais

Sonda do porte, tutor desligado (`R12_TUTOR_FAKE=0`, loader fake):

```text
tutorFake=0 binario=""
init.detectedOpenCode="" init.engine="opencode" init.session="" init.capabilities=null
getConfig.detectedOpenCode="" getConfig.session="" getConfig.capabilities=null
connect() => undefined | log: STUB desk.connect
prompt(...) => undefined | log: STUB desk.prompt {"text":"olá","refs":[]}
settings(...) => {} | log: (sem log nomeado)
conversations() => undefined | log: STUB desk.conversations
commands() => undefined | log: STUB desk.commands
newSession() => undefined | log: STUB desk.newSession
openSession(...) => undefined | log: STUB desk.openSession "/tmp/sessao-sintetica.jsonl"
exportChat() => undefined | log: STUB desk.exportChat
compact(...) => undefined | log: STUB desk.compact
retryLastTurn() => undefined | log: STUB desk.retryLastTurn
health() => undefined | log: STUB desk.health
tutorWarm(...) => undefined | log: STUB desk.tutorWarm
abort() => undefined | log: STUB desk.abort
connectCancel() => undefined | log: STUB desk.connectCancel
sidechatPrompt(...) => undefined | log: STUB desk.sidechatPrompt {"id":"x","text":"olá"}
sidechatOpen(...) => undefined | log: STUB desk.sidechatOpen {"refs":[]}
opencodeStatus() => {"saved":false,…} | log: REAL desk.opencodeStatus "cofre + autenticação da máquina"
opencodeProviders() => {"state":"missing","binary":"","platform":"darwin"} | log: REAL desk.opencodeProviders "missing: nenhum opencode achado"
backupStatus() => undefined | log: STUB desk.backupStatus
miniMode() => undefined | log: STUB desk.miniMode
revealCourseFolder() => {"ok":true} | log: STUB desk.revealCourseFolder "stub: gerenciador de arquivos fora do B.2"
ambitusInkStatus() => {"enabled":false} | log: (sem log nomeado)
ambitusInkSet(...) => {"enabled":false} | log: (sem log nomeado)
tutorContract() => [] | log: (sem log nomeado)
components(...) => {} | log: (sem log nomeado)
openXournal(...) => undefined | log: STUB desk.openXournal "/tmp/x.xopp"
phoneStart(...) => undefined | log: STUB desk.phoneStart {}
metodoQueNaoExisteR12() => undefined | log: STUB desk.metodoQueNaoExisteR12
```

Cruzamento mecânico (fiel 251 × porte composto × renderer 216):
pré-correção `FALTANTES: 38`; pós-correção `porte composto: 223 chaves`,
`FALTANTES: 36`. Testes: `casca-estudo.test.mjs` 22/22 pass;
`casca-shim.test.mjs` 5/5 pass (com loader fake `/tmp` no lugar do
`@tauri-apps/api` ausente neste worktree). Regen:
`gerar-shim-casca: CSP sha256-… (3 ocorrências)`.

