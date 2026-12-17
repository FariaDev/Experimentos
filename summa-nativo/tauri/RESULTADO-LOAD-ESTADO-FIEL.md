# Resultado — load-estado-fiel (17/12/2026)

Worktree `/Volumes/Hd 1tb/summa-slices/save-estado-fiel`, branch
`t3/load-estado-fiel`, base `41f4615e` (`t3/save-estado-fiel`).

## Tabela campo a campo — carga do estado fiel × porte

Na fiel a carga do `desk.json` é `loadBootState` (`desk/src/boot-host.mts:112-121`):
`state = sanitizeState(state)` (`:113`), `state.pdfPageOffsets =
sanitizePdfPageOffsets(state.pdfPageOffsets)` (`:114`), `saved = deskLayout(state)`
aplicado aos onze campos de layout/tema/acento/leitura (`:116-118`) e
`delete state.mascot; delete state.appIcon` (`:120`). A restauração de backup
repete `sanitizeState` em `desk/main.cjs:274`. O `study` restaurado ainda
passa por `authorizeRestoredStudy` (`desk/course-state-host.cjs:234` +
`desk/study.cjs:9-23`) no `initialData` — no porte, o equivalente é
`limparEAutorizarRestaurado` (`casca-real/shim-boot.mjs:4121`).

No porte, a carga agora chama `normalizarEstadoCarregado(salvo ?? estadoSintetico(),
{plataforma})` em `casca-real/shim-boot.mjs:4106-4121`; a função está em
`casca-real/estado-shim.mjs:272-329` e reusa os saneadores fiéis de
`casca-real/src` (embutidos pelo gerador) e os já ligados na save-estado-fiel
(`normalizarLayoutCarregado`, `normalizarViewLayout`, `sanitizarRotacoesPdf`,
`comoAlturaComposer`, `acentoValido`).

Fiel `sanitizeState` = `desk/desk-state-sanitize.cjs:90-152` (campos abaixo
citam a linha do campo dentro dela; `...source` em `:92` preserva campos
desconhecidos).

| Campo | Fiel (função:arquivo:linha) | Porte antes | Porte agora (arquivo:linha) |
| --- | --- | --- | --- |
| `pdfs` | `sanitizeState`/`asArray(source.pdfs)`: `desk-state-sanitize.cjs:28,93` | merge cru `shim-boot.mjs:4129` (base `41f4615e`); `dadosIniciais` só checava `Array.isArray` `:554` | `normalizarEstadoCarregado`: `estado-shim.mjs:277` (`listaOuVazia`, `:180-182`) |
| `session` | `asString(source.session)`: `desk-state-sanitize.cjs:27,94` | merge cru `:4129` | `estado-shim.mjs:278` (`textoOuVazio`, `:175-177`) |
| `study` (tipo e `cleanStudy`/xopp) | `isPlainObject(source.study)?source.study:{}`: `desk-state-sanitize.cjs:95`; `authorizeRestoredStudy`/`cleanStudy`: `study.cjs:9-23` via `course-state-host.cjs:234` | `limparEAutorizarRestaurado` `shim-boot.mjs:4145` só depois do merge cru `:4129` | `estado-shim.mjs:279`; `limparEAutorizarRestaurado` `shim-boot.mjs:4121` |
| `pdfRotations` | `sanitizePdfRotations`: `desk-state-sanitize.cjs:50-59` (chamada `:96`); `sanitizeRotation`: `:46-49` | `sanitizarLeitorRestaurado` `shim-boot.mjs:528` (só com `estadoJson`) | `estado-shim.mjs:280` → `sanitizarRotacoesPdf` `:99-109` (mesmo do save) |
| `materialFolders` | `normalizeMaterialFolders`: `desk/src/material-picker.mjs:51-60` (chamada `:97`) | merge cru `:4129` | `estado-shim.mjs:281` |
| `ggbBase64` | `asString(source.ggbBase64)`: `desk-state-sanitize.cjs:27,98` | merge cru `:4129` | `estado-shim.mjs:282` |
| `viewLayout` | `layoutPolicy.normalizeViewLayout`: `desk/layout-presets.cjs:165-181` (chamada `:99`) | merge cru `:4129` | `estado-shim.mjs:283` → `normalizarViewLayout` `:137-156` (mesmo do save) |
| `layoutPresets` | `layoutPolicy.normalizeStore`: `desk/layout-presets.cjs:129-153` (chamada `:100`; `name` no núcleo `mesaqollayout`) | merge cru `:4129` | `estado-shim.mjs:284` → `sanitizarLojaPresetsConfig` `config-shim.mjs:424-440` (já usado no host de presets); `nomePresetConfig` `config-shim.mjs:358-361` alinhado ao `String_trim`/corte por ponto de código do núcleo |
| `free` (activeId, sessions, studies) | `sanitizeFreeState`: `desk-state-sanitize.cjs:70-75` (chamada `:101`) → `sanitizeFreeSessions` `:60-69` → `sanitizeCourseState` `:76-89` | merge cru `:4129`; `livreSessoes.restaurar(estadoEmMemoria.free)` `:4148` validava só a loja em memória | `estado-shim.mjs:285` → `sanitizarEstadoLivre` `:232-241` (`sanitizarSessoesLivres` `:219-229`, `sanitizarEstadoCurso` `:200-216`); `livreSessoes.restaurar` `shim-boot.mjs:4124` |
| `conferirApp` | `normalizeChoice`: `desk/conferir-host.cjs:34-42` (chamada `desk-state-sanitize.cjs:102`) | merge cru `:4129` (chave não recalculada) | `estado-shim.mjs:286` → `normalizarEscolhaConferir` `conferir-shim.mjs:220-229` (mantém `processId` válido do Windows; o fluxo vivo do Conferir segue recusando `Electron`, `conferir-shim.mjs:237-240`) |
| `conferirGlobal` | `source.conferirGlobal===true`: `desk-state-sanitize.cjs:104` | merge cru `:4129` | `estado-shim.mjs:287` |
| `uiLanguage` | `normalizeUi`: `desk/language-host.cjs:25` (chamada `desk-state-sanitize.cjs:106`; `core/language.bend` `storedUi`) | merge cru `:4129` | `estado-shim.mjs:288` → `idiomaSalvoNormalizado` `config-shim.mjs:71-73` |
| `tutorLanguage` | `normalizeTutor`: `desk/language-host.cjs:27` (chamada `:107`) | merge cru `:4129` | `estado-shim.mjs:289` → `normalizarIdiomaTutor` `config-shim.mjs:96-98` |
| `opencodeModel` | `asString(source.opencodeModel).slice(0,120)`: `desk-state-sanitize.cjs:27,109` | merge cru `:4129` | `estado-shim.mjs:290` |
| `opencodePaidOk` | `source.opencodePaidOk===true`: `desk-state-sanitize.cjs:110` | merge cru `:4129` | `estado-shim.mjs:291` |
| `pdfModels` | `materialModel.sanitizeMemory`: `desk/src/materials/model.mjs:154-165` (chamada `desk-state-sanitize.cjs:111`; wrapper `desk/material-model.cjs`) | merge cru `:4129` | `estado-shim.mjs:292` → `sanitizeMemory` fiel embutido via `scripts/gerar-shim-casca.mjs:115-119` |
| `quadro` | `sanitizeQuadro`: `desk/src/study/quadro/quadro-state.mjs:13-19` (chamada `desk-state-sanitize.cjs:112`) | merge cru `:4129`; `estadoSintetico` nascia `quadro:null` | `estado-shim.mjs:293` → `sanitizeQuadro` fiel embutido via `scripts/gerar-shim-casca.mjs:113` |
| `modelRecents` | `normalizeRecents`: `desk/src/model-picker.mjs:414-416` (chamada `desk-state-sanitize.cjs:114`) | merge cru `:4129` | `estado-shim.mjs:294` |
| `modelFavorites` | `normalizeFavorites`: `desk/src/model-picker.mjs:424-426` (chamada `desk-state-sanitize.cjs:116`) | merge cru `:4129` | `estado-shim.mjs:295` |
| `modelDefault` | `normalizeModelDefault`: `desk/src/model-default.mjs:14-22` (chamada `desk-state-sanitize.cjs:118`) | merge cru `:4129` | `estado-shim.mjs:296` |
| `modelLast` | `normalizeModelDefault`: `desk/src/model-default.mjs:14-22` (chamada `desk-state-sanitize.cjs:120`) | merge cru `:4129` | `estado-shim.mjs:297` |
| `sidechatDetached` | `source.sidechatDetached===true`: `desk-state-sanitize.cjs:123` | merge cru `:4129` | `estado-shim.mjs:298` |
| `sidechatAlwaysOnTop` | `source.sidechatAlwaysOnTop===true`: `desk-state-sanitize.cjs:124` | merge cru `:4129`; `estadoSintetico` nascia `true` (`shim-boot.mjs:489` antigo) | `estado-shim.mjs:299`; `estadoSintetico` agora `false` (`shim-boot.mjs:489`), como `sanitizeState({})` |
| `miniAlwaysOnTop` | `source.miniAlwaysOnTop!==false`: `desk-state-sanitize.cjs:126` | merge cru `:4129` | `estado-shim.mjs:300` |
| `inkReading` | `source.inkReading===true`: `desk-state-sanitize.cjs:128` | merge cru `:4129` | `estado-shim.mjs:301` |
| `passivityNotice` | `source.passivityNotice!==false`: `desk-state-sanitize.cjs:129` | merge cru `:4129` | `estado-shim.mjs:302` |
| `webSearch` | `source.webSearch===true`: `desk-state-sanitize.cjs:131` | merge cru `:4129` | `estado-shim.mjs:303` |
| `composerPins` | `loadedComposerPins`: `desk/src/composer/composer-pins.mjs:25-27,44-57` (chamada `desk-state-sanitize.cjs:133`) | merge cru `:4129` | `estado-shim.mjs:304`; `loadedComposerPins` adicionado ao bloco embutido `scripts/gerar-shim-casca.mjs:109` |
| `a11y` | `normalizeAccessibility`: `desk/src/settings/accessibility-preferences.mjs:34-46` (chamada `desk-state-sanitize.cjs:135`) | merge cru `:4129` | `estado-shim.mjs:305` |
| `composerAlong` | `source.composerAlong!==false`: `desk-state-sanitize.cjs:137` | merge cru `:4129` | `estado-shim.mjs:306` |
| `releaseNotesSeen` | `asString(source.releaseNotesSeen).slice(0,24)`: `desk-state-sanitize.cjs:27,139` | merge cru `:4129` | `estado-shim.mjs:307` |
| `courseStates` | `sanitizeCourseState` por matéria, `__proto__` fora: `desk-state-sanitize.cjs:140-142,76-89` | merge cru `:4129` | `estado-shim.mjs:308,311-315` → `sanitizarEstadoCurso` `:200-216` |
| `composerHeight` | `asComposerHeight`, só presente se válido: `desk-state-sanitize.cjs:31-34,143-144` | merge cru `:4129` | `estado-shim.mjs:316-317` (`comoAlturaComposer` `:159-162`, mesmo do save) |
| `bounds` | `asBounds`, só presente se válido: `desk-state-sanitize.cjs:35-41,145-146` | merge cru `:4129` | `estado-shim.mjs:318-321` (`comoBounds` `:185-192`) |
| `sidechatBounds` | `asBounds`, só presente se válido: `desk-state-sanitize.cjs:35-41,147-148` | merge cru `:4129` | `estado-shim.mjs:318-321` |
| `miniBounds` | `asBounds`, só presente se válido: `desk-state-sanitize.cjs:35-41,149-150` | merge cru `:4129` | `estado-shim.mjs:318-321` |
| `draft`, `theme`, `referenceVisible`, `chatWidth`, `calcHeight`, `pdfSplit` (layout) | `deskLayout`: `desk/state-adapter.cjs:92-96` sobre `core/state.bend` (aplicado em `boot-host.mts:116-118`) | `normalizarLayoutCarregado` `shim-boot.mjs:4144,550` | `estado-shim.mjs:323` → `normalizarLayoutCarregado` `:55-65` (mesmo do save) |
| `accent` | `deskLayout`: `desk/state-adapter.cjs:22,94` sobre `core/accent.bend` (`normalizeAccent`; padrão `graphite`) | merge cru `:4129` | `estado-shim.mjs:324` (`acentoValido` `:195-197`, compartilhado com o save `:355`) |
| `readingSize`, `readingWidth`, `codeSize`, `pdfDark` | `displayChoices(source,source)`: `desk/state-adapter.cjs:30-38,95` (listas de `desk/src/settings/display-preferences.mjs`) | `pdfDark` só em `sanitizarLeitorRestaurado` `shim-boot.mjs:527`; os outros três crus `:4129` | `estado-shim.mjs:325` → `normalizeDisplayChoices` (fiel já embutido) |
| Campos desconhecidos | `...source`: `desk-state-sanitize.cjs:92` | merge `{...estadoSintetico(), ...salvo}` `:4129` | `...fonte` em `estado-shim.mjs:275-276` |
| `pdfPageOffsets` | `sanitizePdfPageOffsets`: `desk-state-sanitize.cjs:155-161` (chamada `boot-host.mts:114`) | cru `:4129` | `estado-shim.mjs:322` → `sanitizarDeslocamentosPaginaPdf` `:250-261` (regra de `path.isAbsolute` conforme plataforma, `:243-247`) |
| `mascot`, `appIcon` (remoção) | `delete state.mascot; delete state.appIcon`: `boot-host.mts:120` | não removidos | `delete saida.mascot/appIcon`: `estado-shim.mjs:326-327` |
| `studyPlan` do topo (extensão do porte) | `sanitizeState` fiel não tem `studyPlan` no topo; cada matéria/sessão livre sanea em `sanitizeCourseState`: `desk-state-sanitize.cjs:86` | `sanitizarLeitorRestaurado` `shim-boot.mjs:532` + `dadosIniciais` `:547` | `estado-shim.mjs:309` mantém `sanitizeStudyPlan(fonte.studyPlan)` (sem `allowed`, como a leitura do disco) |
| `sidechatDetachedBounds` (extensão do porte) | a fiel usa `sidechatBounds` (`desk-state-sanitize.cjs:147-148`; `sidechat-window-host.cjs:175,209`) | gravado cru `shim-boot.mjs:8503-8504,8542` | `estado-shim.mjs:318-321` sanea o mesmo formato `asBounds`; nome do campo mantido (ver Lacunas) |
| `free.workspaces` (extensão do porte) | na fiel os workspaces ficam no store externo, fora do `desk.json`; `sanitizeFreeState` devolve só `{activeId,sessions}` (`desk-state-sanitize.cjs:70-75`) | `free` inteiro cru `:4129` | `estado-shim.mjs:239` preserva `workspaces` quando objeto simples; a loja em memória valida os registros em `livre-metodos.mjs:50-66` |
| `limits`/janela de efeitos (`window.setBackgroundColor`, `appIcon.apply`) | não são campos do estado; `save-state` fiel cuida em `desk-state-host.cjs:49-50` | fora da carga | fora da carga (não persistido) |

## O que mudou

- `casca-real/estado-shim.mjs`: ganhou os espelhos dos saneadores da leitura
  (`asString`/`asArray`/`asBounds`/`asComposerHeight`/`sanitizePdfRotations`/
  `sanitizeCourseState`/`sanitizeFreeState`/`sanitizePdfPageOffsets`/
  `sanitizeState`) e `normalizarEstadoCarregado`, que aplica `sanitizeState` +
  `sanitizePdfPageOffsets` + `deskLayout` + `delete mascot/appIcon`. Reusa os
  saneadores fiéis já embutidos/ligados pela save-estado-fiel; o acento virou
  `acentoValido`, compartilhado com `normalizarEstadoAoGravar`, e
  `comoAlturaComposer`/`sanitizarRotacoesPdf`/`normalizarViewLayout`/
  `normalizarLayoutCarregado` agora servem save e carga. Manteve o
  `sanitizeStudyPlan` do topo que o porte já fazia na leitura e preserva
  `free.workspaces` (extensão da aba Livre).
- `casca-real/shim-boot.mjs`: `init` deixou de fazer o merge cru e passou a
  carregar `normalizarEstadoCarregado(salvo ?? estadoSintetico(), {plataforma})`
  antes de `limparEAutorizarRestaurado`/`livreSessoes.restaurar`; saiu o
  `sanitizarLeitorRestaurado` mínimo (`PDF_DARK_VALIDOS`/rotations/studyPlan)
  e o `normalizarLayoutCarregado` duplicado do `init`. O `estadoSintetico`
  passou a nascer com `sidechatAlwaysOnTop: false`, como `sanitizeState({})`.
- `casca-real/conferir-shim.mjs`: expõe `normalizarEscolhaConferir` fiel
  (`key` recalculada, `processId` do Windows validado); `escolhaNormalizadaConferir`
  delega e mantém a recusa do `Electron` do porte (DECISÃO B.5 nº 4).
- `casca-real/config-shim.mjs`: `nomePresetConfig` agora replica o
  `String_trim` (só espaço/controle ASCII) e o corte por pontos de código do
  `name` do núcleo `mesaqollayout`.
- `scripts/gerar-shim-casca.mjs`: `MODULOS_EM_ESCOPO` ganhou `loadedComposerPins`,
  `sanitizeQuadro` (`quadro-state.mjs` + `quadroview.core.js`), `cleanDismissals`
  (`passivity-calibration.mjs` + `passivity.core.js`) e `sanitizeMemory`
  (`materials/model.mjs` + `materialmodel.core.js`, com os prelúdios fiéis
  `i18n.mjs`/`error-detail.mjs`/`bend-nat.mjs`); `moduloEmEscopo` resolve
  núcleos gerados (`corpoCoreEmbutivel`) e imports default correspondentes.
- `casca.html`: somente escrito pelo gerador (2 passagens finais; ver Gates).
- Teste novo `tests/casca-load-estado-fiel.test.mjs` (5 casos comportamentais
  pelo `desk.init()` real): inválidos de todos os campos, estado válido
  preservado, ausentes com padrões da fiel, `free.workspaces` preservado,
  `study`/xopp autorizado.

## Vermelho → verde

- **Vermelho** (teste novo antes do produto, `bash -c 'node --test
  tests/casca-load-estado-fiel.test.mjs'`): `ℹ tests 5`, `ℹ pass 1`,
  `ℹ fail 4`, `ℹ skipped 0`. Falhavam `pdfs` (string crua), `conferirApp`
  (chave forjada mantida), `layoutPresets` (`null` em vez do store vazio) e
  `free.sessions` (`pdfs` cru); o caso de `study`/xopp já passava pelo
  `limparEAutorizarRestaurado` existente.
- **Verde** (após implementação, `bash -c 'node --test
  tests/casca-load-estado-fiel.test.mjs tests/casca-save-estado-fiel.test.mjs
  tests/tear-estado.test.mjs tests/casca-shim-bloco.test.mjs'`): `ℹ tests 26`,
  `ℹ pass 26`, `ℹ fail 0`, `ℹ skipped 0`.
- **Diferencial local** (script temporário, sem commit, contra os módulos
  reais de `~/Developer/summa/desk`): `normalizarEstadoCarregado` ×
  `sanitizeState` + `sanitizePdfPageOffsets` + `deskLayout` + deleções em 578
  casos (campos com 12 valores imundos cada + caso composto): `bad 0`,
  `keyDiff 0` (excluído só o `studyPlan` topo, que é extensão já existente do
  porte; `free.workspaces` e `sidechatDetachedBounds` idem). `sanitizarLojaPresetsConfig`
  × `layout-presets.normalizeStore` (incluindo nome com 61 emojis/NBSP):
  `0` divergências; `normalizarEscolhaConferir` × `normalizeChoice`: `0`;
  `sanitizarDeslocamentosPaginaPdf` × `sanitizePdfPageOffsets` em `darwin` e
  `win32`: `0`.

## Gates

- Testes da fatia + `casca-save-estado-fiel` + `tear-estado` +
  `casca-shim-bloco`: `tests 26`, `pass 26`, `fail 0`, `skipped 0`.
- `npm test` inteiro em bash (`bash -c 'npm test'`): `ℹ tests 1025`,
  `ℹ suites 9`, `ℹ pass 1022`, `ℹ fail 0`, `ℹ cancelled 0`, `ℹ skipped 3`,
  `ℹ todo 0`, duração `38736.8 ms`.
- `npm run check`: `check: sintaxe ok em 394 arquivos.`
- `npm run verify:fidelidade`: `verify:fidelidade: ok — 673 arquivos
  conferem com desk/src v1.5.3 (nenhum byte divergiu).`
- Gerador 2× (após a última edição de código): 1ª passagem
  `gerar-shim-casca: CSP sha256-g4K1Ot+GerTQPCPsbMU22ArltBfceM/rAd4fEMCfsUo= ->
  sha256-IFCGeKhfvxqbslvqKueZ7laIPZZCqlqN2ApQ/kcVENQ= (3 ocorrências)`;
  2ª passagem `gerar-shim-casca: shim inalterado
  (sha256-IFCGeKhfvxqbslvqKueZ7laIPZZCqlqN2ApQ/kcVENQ=)`.
  `shasum -a 256 casca.html` =
  `4808091341566eb8ce80d3d3923600fdaa55c20f3e6f4ebdeb0043534968d24b`.
- Build `.app` pela trava (`CARGO_HOME=/Volumes/Hd 1tb/summa-slices/cargo-home`,
  `CARGO_TARGET_DIR=$HOME/Library/Caches/summa-nativo/target-tauri`,
  `../comum/pesado.sh` — comando exato abaixo): o prebuild registrou
  `copiar-pdfjs: cmaps, standard_fonts e wasm em public/pdfjs-dist/; worker em
  public/pdfjs-worker/; pdf.mjs em public/pdfjs-dist/build/; app-icon em
  public/assets/app-icon/` e `gerar-shim-casca: shim inalterado
  (sha256-IFCGeKhfvxqbslvqKueZ7laIPZZCqlqN2ApQ/kcVENQ=)`; terminou com
  `Finished \`release\` profile [optimized] target(s) in 7m 50s` e
  `Finished 1 bundle at: .../Summa.app (25.76 MiB)`, assinado com a
  identidade `Learning Canvas Code Signing` (`codesign -dv`: Authority
  `Learning Canvas Code Signing`). Cópia própria em pasta temporária interna
  (`$TMPDIR/load-fiel-janela.ysho/Summa.app`, 26M; md5 do binário
  `c0b699de3b034ecebf8faadf7b04087c`), removida depois do `test:janela`.
  Comando exato:
  `CARGO_HOME="/Volumes/Hd 1tb/summa-slices/cargo-home" CARGO_TARGET_DIR="$HOME/Library/Caches/summa-nativo/target-tauri" ../comum/pesado.sh ./node_modules/.bin/tauri build --config '{"bundle":{"macOS":{"signingIdentity":"Learning Canvas Code Signing"}}}' --bundles app`
  (o log trouxe 41 warnings de código morto do Rust; nenhum arquivo Rust foi
  tocado nesta fatia).
- `npm run test:janela` com a cópia própria (`SUMMA_TESTE_BIN` e
  `SUMMA_TESTE_SAIDA` em pasta temporária interna; `scripts/isolamento-captura.mjs`
  guarda cada abertura): `10/10 casos passaram em 46.0 s` — `boot-eventos`,
  `primeira-pagina`, `salto-impressa-700`, `busca-contador`, `chat-formulas`,
  `geogebra-carregado`, `tema-claro`, `casca-livre`, `casca-curso`,
  `tema-escuro`.

## Lacunas / observações

- `sidechatDetachedBounds` é o nome do porte para os limites da janela lateral
  solta; a fiel grava `sidechatBounds` (`desk-state-sanitize.cjs:147-148`).
  Esta fatia saneia os dois nomes (`sidechatBounds` e `sidechatDetachedBounds`)
  com o mesmo `asBounds`, mas não renomeia o campo do porte para não quebrar o
  fluxo atual (`shim-boot.mjs:8503-8504,8542`); o fiel não tem o nome
  `sidechatDetachedBounds`.
- `free.workspaces` é extensão do porte (B.11); a fiel guarda workspaces em
  store separado e `sanitizeFreeState` devolve só `{activeId,sessions}`. A carga
  do porte preserva `workspaces` quando objeto simples e sanea `sessions` como
  a fiel; os registros de `workspaces` continuam validados por
  `normalizarRegistroLivre` em `livre-metodos.mjs:50-66` no boot.
- `studyPlan` do topo: a fiel não o inclui em `sanitizeState` (só em
  `sanitizeCourseState`, `desk-state-sanitize.cjs:86`); o porte já saneava o
  plano do topo na leitura (teste existente `casca-plano-pdfs-autorizados`) e
  isso foi mantido em `normalizarEstadoCarregado`, sem `allowed`.
- `main.cjs:274` da fiel reaplica `sanitizeState` depois de restaurar backup;
  o caminho equivalente de restauração de backup do porte não foi alterado
  nesta fatia.
- `mascot`/`appIcon` são removidos na carga como na fiel; nenhum dos dois é
  usado pelo porte.
- Desvio de processo observado em `verify:fidelidade`: o script fica aguardando
  I/O no HD compartilhado quando outro build está rodando; terminou normal.
- Isolamento / limpeza: `test:janela` abriu o app pelo harness com
  `scripts/isolamento-captura.mjs`; cópia temporária do `.app` e saída do
  `test:janela` removidas (`load-fiel-janela.ysho` apagada); nenhum processo da
  fatia vivo; `git status` limpo após o commit local (sem push).
  `~/.local/share/opencode/auth.json` por `stat`: **2316 bytes, mtime em
  segundos 1789229617** (mesmo valor do registro anterior; não foi tocado).
  Disco final `/` (17/12/2026 00:36 BRT): **42.087.524 KiB livres** (≥ 15 GB).
