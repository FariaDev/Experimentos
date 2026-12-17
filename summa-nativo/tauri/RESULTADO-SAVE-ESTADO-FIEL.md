# Resultado — save-estado-fiel (16/12/2026)

Worktree `/Volumes/Hd 1tb/summa-slices/save-estado-fiel`, branch
`t3/save-estado-fiel`, base `t3/plano-pdfs-autorizados` (`27f7c3ab`).

## Tabela campo a campo — `save-state` fiel × porte

Fiel: `~/Developer/summa/desk/desk-state-host.cjs:33-52` (`save`), com os
saneadores de `desk/desk-state-sanitize.cjs`, `desk/state-adapter.cjs`,
`desk/layout-presets.cjs`, `desk/study.cjs` e os módulos puros de `desk/src`
(os mesmos copiados em `casca-real/src`).

| Campo | Fiel (função:arquivo:linha) | Porte antes | Porte agora (arquivo:linha) |
| --- | --- | --- | --- |
| `pdfs` | `(value.pdfs\|\|[]).slice(0,2).filter(p=>!p?.path\|\|allowed.has(p.path)).map(...)`: `desk-state-host.cjs:34`; `sanitizeRotation`: `desk-state-sanitize.cjs:46-49`; `allowed` do leitor: `boot-host.mts:132-133` + `pdf-grants.cjs:57-107` | `shim-boot.mjs` antigo `:4426-4427` fazia merge cru de `estado.pdfs` (sem `slice(0,2)`, sem filtro `allowed`, sem normalizar campos) | `estado-shim.mjs:160-168` (`normalizarPdfsAoGravar`) + `:179-202` (`normalizarEstadoAoGravar`); `shim-boot.mjs:4407` calcula `allowed` antes do merge e `:4413-4414` aplica o patch |
| `pdfRotations` | `sanitizePdfRotations(value.pdfRotations)`: `desk-state-host.cjs:35`; `desk-state-sanitize.cjs:50-59` | merge cru `:4427`; só a carga sanitizava (`shim-boot.mjs` antigo `:545-547`) | `estado-shim.mjs:94-105` (`sanitizarRotacoesPdf`, também usado na carga) e `:190` no patch |
| `study` | `cleanStudy(value.study)`: `desk-state-host.cjs:36` + `desk/study.cjs:10-16` + `core/study.bend`; `if(study.xopp&&!allowedXopp.has(study.xopp))study.xopp=''`: `desk-state-host.cjs:37` | `shim-boot.mjs` antigo `:4446` chamava `cercearNaoAutorizado(estadoEmMemoria.study \|\| {})` depois do merge cru (preservava o estudo corrente quando `study` faltava) | `shim-boot.mjs:4424` passa `estado?.study \|\| {}` a `cercearNaoAutorizado` (`xopp-shim.mjs:124-131,169-173`, já espelhava `cleanStudy`/`allowedXopp`) |
| `draft` | `saveState` (`desk/state-adapter.cjs:101-112` sobre `core/state.bend`): string cortada em 100000; não-string/ausente vira `''` | `estado-shim.mjs` antigo `:70-85` preservava o corrente quando o campo faltava | `estado-shim.mjs:72-85` (agora `recebido.draft` direto, fallback `''` como o `oldSave`/fiel) |
| `theme` | `saveState`: whitelist `auto/light/dark`; inválido/ausente mantém o corrente normalizado | já normalizava em `estado-shim.mjs` antigo `:78-85` | `estado-shim.mjs:72-85` |
| `referenceVisible` | `saveState`: `!!value.referenceVisible` (ausente é `false`) | `estado-shim.mjs` antigo `:81` preservava o corrente quando ausente | `estado-shim.mjs:72-85` |
| `chatWidth` | `saveState`: `clamp(Number(v)\|\|390, 300, 700)` (ausente cai em 390) | `estado-shim.mjs` antigo `:82` preservava o corrente quando ausente | `estado-shim.mjs:72-85` |
| `calcHeight` | `saveState`: `clamp(Number(v)\|\|current\|\|220, 72, 900)` | já igual no `estado-shim.mjs` antigo `:83` | `estado-shim.mjs:72-85` |
| `pdfSplit` | `saveState`: `clamp(Number(v)\|\|current\|\|.5, .2, .8)` com `splitCanonico` | já igual no `estado-shim.mjs` antigo `:84` | `estado-shim.mjs:72-85` |
| `accent` | `saveState`: `accentOrDefault(accentFact(value?.accent), normalizeAccent(current))`: `desk/state-adapter.cjs:104-106` + `core/accent.bend` (só `graphite`/`violet`) | merge cru `:4427` | `estado-shim.mjs:183-185` usando `ACCENT_IDS` de `src/accent-picker.mjs:8` |
| `readingSize`, `readingWidth`, `codeSize`, `pdfDark` | `displayChoices(value,current)`: `desk/state-adapter.cjs:32-38,110` (listas de `desk/src/settings/display-preferences.mjs`) | merge cru `:4427` | `estado-shim.mjs:188` via `normalizeDisplayChoices` de `src/settings/display-preferences.mjs:41-48` |
| `viewLayout` | `layoutPolicy.normalizeViewLayout(value?.viewLayout) ?? live.state.viewLayout ?? null`: `desk-state-host.cjs:42` + `desk/layout-presets.cjs:165-181` | merge cru `:4427` | `estado-shim.mjs:132-151` (`normalizarViewLayout`) + `:191` |
| `composerHeight` | `asComposerHeight(value?.composerHeight) ?? live.state.composerHeight`: `desk-state-host.cjs:42` + `desk-state-sanitize.cjs:31-34` | merge cru `:4427` | `estado-shim.mjs:154-157` (`comoAlturaComposer`) + `:192` |
| `modelRecents` | `value?.modelRecents===undefined ? live.state.modelRecents : sanitizeModelRecents(value.modelRecents)`: `desk-state-host.cjs:42`; `sanitizeModelRecents=normalizeRecents`: `desk-state-sanitize.cjs:164` + `desk/src/model-picker.mjs:414-416` | merge cru `:4427` | `estado-shim.mjs:193` via `normalizeRecents` de `src/model-picker.mjs:414-416` |
| `modelFavorites` | idem com `normalizeFavorites`: `desk-state-host.cjs:42`, `desk-state-sanitize.cjs:165`, `desk/src/model-picker.mjs:424-426` | merge cru `:4427` | `estado-shim.mjs:194` via `normalizeFavorites` de `src/model-picker.mjs:424-426` |
| `modelDefault` | `value?.modelDefault===undefined ? current : normalizeModelDefault(value.modelDefault)`: `desk-state-host.cjs:42`, `desk-state-sanitize.cjs:166`, `desk/src/model-default.mjs:14-22` | merge cru `:4427` | `estado-shim.mjs:195` via `normalizeModelDefault` de `src/model-default.mjs:14-22` |
| `modelLast` | idem `normalizeModelDefault`: `desk-state-host.cjs:42`, `desk-state-sanitize.cjs:167` | merge cru `:4427` | `estado-shim.mjs:196` via `normalizeModelDefault` |
| `composerPins` | `savedComposerPins(live.state.composerPins, value?.composerPins)`: `desk-state-host.cjs:42`, `desk/src/composer/composer-pins.mjs:79-81` | merge cru `:4427` | `estado-shim.mjs:197` via `savedComposerPins` de `src/composer/composer-pins.mjs:79-81` |
| `composerAlong` | `typeof value?.composerAlong==='boolean' ? value.composerAlong : live.state.composerAlong!==false`: `desk-state-host.cjs:42` | merge cru `:4427` | `estado-shim.mjs:198` |
| `a11y` | `value?.a11y===undefined ? live.state.a11y : normalizeAccessibility(value.a11y, live.state.a11y)`: `desk-state-host.cjs:42`, `desk/src/settings/accessibility-preferences.mjs:34-46` | merge cru `:4427` | `estado-shim.mjs:199` via `normalizeAccessibility` de `src/settings/accessibility-preferences.mjs:34-46` |
| `studyPlan` | `value?.studyPlan===undefined ? live.state.studyPlan : sanitizeStudyPlan(value.studyPlan,{allowed})`: `desk-state-host.cjs:42`, `desk/src/study/study-plan.mjs:267-287` | já portado na fatia anterior em `shim-boot.mjs` antigo `:4443-4445` | `estado-shim.mjs:200` (mesmo `sanitizeStudyPlan` com o `allowed` calculado antes do merge; `shim-boot.mjs:4413`) |
| `materialFolders` | `value?.materialFolders===undefined ? live.state.materialFolders : sanitizeMaterialFolders(value.materialFolders)`: `desk-state-host.cjs:42`, `desk-state-sanitize.cjs:169`, `desk/src/material-picker.mjs:51-60` | merge cru `:4427` | `estado-shim.mjs:201` via `normalizeMaterialFolders` de `src/material-picker.mjs:51-60` |
| `releaseNotesSeen` | `typeof value?.releaseNotesSeen==='string' ? value.releaseNotesSeen.slice(0,24) : live.state.releaseNotesSeen`: `desk-state-host.cjs:42` | merge cru `:4427` | `estado-shim.mjs:202` |
| `quadroPiece` | `if(live.courseId===freeId&&live.freeSessionId&&selection?.session===live.session&&(selection.id===''\|\|isSafeId(selection.id))) live.state.quadro[key]={tabs:...,open:selection.id}`: `desk-state-host.cjs:44-48` (`isSafeId`: `activity-store.cjs:196-198`) | merge cru: persistia `quadroPiece` cru e nunca atualizava `quadro[free:<id>]` | `shim-boot.mjs:4425-4436` (usa `idAtividadeSeguro` de `peca-shim.mjs:84`); `quadroPiece` é retirado do merge em `:4408-4409` |
| Efeitos de janela/ícone (não são campos do estado) | `window.setBackgroundColor(theme==='dark'?'#191919':'#f7f7f7')` e `appIcon().apply(window,accent,theme)`: `desk-state-host.cjs:49-50` | porte não tem chamada equivalente no `save` (tema/acento aplicados pelo renderer; barra do Rust à parte) | não portado (sem comando Tauri equivalente no shim; ver Lacunas) |

Canais irmãos fora do `save-state`: `passivity-preference` e
`web-search-preference` (`desk-state-host.cjs:55-60`) já têm espelho no porte
(`config-metodos.mjs:471-480`), com a mesma coerção booleana.

## O que mudou

- `casca-real/estado-shim.mjs`: importa os saneadores fiéis de
  `casca-real/src` (`model-picker`, `material-picker`, `model-default`,
  `composer-pins`, `accessibility-preferences`, `display-preferences`,
  `accent-picker`, `study-plan`) e exporta `normalizarEstadoAoGravar`, que
  aplica o `save-state` fiel campo a campo sobre o estado antigo; ganhou
  `normalizarViewLayout` (espelho de `desk/layout-presets.cjs:165-181`),
  `sanitizarRotacaoLeitor`/`sanitizarRotacoesPdf` (movidos de `shim-boot`) e
  `comoAlturaComposer`. O layout ao gravar passou a seguir o `saveState` fiel
  também nos campos omitidos (`draft`/`referenceVisible`/`chatWidth` caem no
  fallback, como o `oldSave` de `state-parity.mjs`).
- `casca-real/shim-boot.mjs`: o `save` calcula `allowed` antes do merge
  (`:4407`), chama `normalizarEstadoAoGravar` (`:4413`) e aplica o patch
  (`:4414`); `study` usa `estado?.study || {}` (`:4424`); `quadroPiece` na
  Livre atualiza `quadro[free:<id>]` (`:4425-4436`) e não vira campo do
  estado. Os helpers locais de rotação saíram (usam os de `estado-shim`).
- `scripts/gerar-shim-casca.mjs`: `MODULOS_EM_ESCOPO` embute os módulos fiéis
  usados pelo estado-shim em blocos próprios com os nomes exportados, porque
  `model-picker` e `material-picker` repetem `const NAME_ORDER`/`byName` no
  topo e não podem ser concatenados no mesmo escopo clássico.
- `casca.html`: escrito apenas pelo gerador (2 passagens finais).
- Testes: `tests/casca-save-estado-fiel.test.mjs` (novo, 13 casos
  comportamentais); `tests/casca-tutor.test.mjs` atualizado para a forma fiel
  de `modelRecents`/`modelFavorites` (pares `[provider, id]`, que a fiel já
  exigia em `model-picker.mjs`); `tests/tear-estado.test.mjs` atualizado para
  o fallback fiel de campo omitido no layout.

## Vermelho → verde

- **Vermelho** (teste novo antes do produto, `bash -c 'node --test
  tests/casca-save-estado-fiel.test.mjs'`): `ℹ tests 13`, `ℹ pass 1`,
  `ℹ fail 12`. Falhavam os 12 campos ainda crus (`pdfs`, `pdfRotations`,
  `layout/tema/acento/leitura`, `viewLayout`, `composerHeight`, `modelRecents`/
  `modelFavorites`, `modelDefault`/`modelLast`, `composerPins`/`composerAlong`,
  `a11y`, `materialFolders`, `releaseNotesSeen`, `quadroPiece`); o caso
  `study` já passava com `xopp` presente (o `cercearNaoAutorizado` existente já
  cobria `cleanStudy` + `allowedXopp`) e ganhou também o caso ausente.
- **Verde** (`bash -c 'node --test tests/casca-save-estado-fiel.test.mjs
  tests/casca-plano-pdfs-autorizados.test.mjs tests/casca-tutor.test.mjs
  tests/casca-shim-bloco.test.mjs tests/tear-estado.test.mjs'`): `ℹ tests 49`,
  `ℹ pass 49`, `ℹ fail 0`, `ℹ skipped 0`.
- **Diferencial local** (script temporário, sem commit, contra os módulos
  reais de `~/Developer/summa/desk`): `normalizarEstadoAoGravar` ×
  `createDeskStateHost.save` em 10 casos × 25 campos: `ok`; `saveState` ×
  layout/acento/leitura em todos os valores imundos: `ok`; `normalizarViewLayout`
  × `desk/layout-presets.cjs` e `comoAlturaComposer` × `asComposerHeight`:
  `ok`.

## Gates

- Fatia + adjacentes (acima): `tests 49`, `pass 49`, `fail 0`.
- `npm test` inteiro em bash (`bash -c 'npm test'`): `ℹ tests 1020`,
  `ℹ suites 9`, `ℹ pass 1017`, `ℹ fail 0`, `ℹ cancelled 0`, `ℹ skipped 3`,
  `ℹ todo 0`, duração `189291.5 ms` (rodada final após o ajuste do layout
  omitido; a rodada anterior, antes desse ajuste, também deu 1020/1017/0/3).
- `npm run check`: `check: sintaxe ok em 393 arquivos.`
- `npm run verify:fidelidade`: `verify:fidelidade: ok — 673 arquivos
  conferem com desk/src v1.5.3 (nenhum byte divergiu).`
- Gerador 2× (após a última edição): 1ª passagem
  `gerar-shim-casca: CSP sha256-y7BPKJAGHuNHW+wx9b34aAFQe8+JsIbWwgcJ9/XARV8=
  -> sha256-d3+ytd8C5psOtza6VeRCzaE/PnKeAzLAUY2GxFkcWVQ= (3 ocorrências)`;
  2ª passagem `gerar-shim-casca: shim inalterado
  (sha256-d3+ytd8C5psOtza6VeRCzaE/PnKeAzLAUY2GxFkcWVQ=)`.
  `shasum -a 256 casca.html` =
  `1feebb03c6b6cfa979c6069b7ab498ce3a065f36fdaf2168dbe225b66ec90e48`.
- Build `.app` pela trava (`CARGO_HOME=/Volumes/Hd 1tb/summa-slices/cargo-home`,
  `CARGO_TARGET_DIR=$HOME/Library/Caches/summa-nativo/target-tauri`,
  `../comum/pesado.sh` — ver comando exato abaixo): o prebuild registrou
  `copiar-pdfjs: cmaps, standard_fonts e wasm em public/pdfjs-dist/...` e
  `gerar-shim-casca: shim inalterado
  (sha256-d3+ytd8C5psOtza6VeRCzaE/PnKeAzLAUY2GxFkcWVQ=)`; terminou sem erro
  com `Finished \`release\` profile [optimized] target(s) in 8m 30s` e
  `Finished 1 bundle at: .../Summa.app (25.74 MiB)`, assinado com a
  identidade `Learning Canvas Code Signing` (`codesign -dv`: Authority
  `Learning Canvas Code Signing`). Cópia própria em pasta temporária interna
  (`$TMPDIR/save-estado-fiel-app.X7hGRt/Summa.app`, 26M; md5 do binário
  `85818ee0c3360bf98caa7e4aeeda83df`), removida depois do `test:janela`.
  Comando exato:
  `CARGO_HOME="/Volumes/Hd 1tb/summa-slices/cargo-home" CARGO_TARGET_DIR="$HOME/Library/Caches/summa-nativo/target-tauri" ../comum/pesado.sh ./node_modules/.bin/tauri build --config '{"bundle":{"macOS":{"signingIdentity":"Learning Canvas Code Signing"}}}' --bundles app`
  (o log trouxe um `warning: unused variable: \`e\`` do Rust; nenhum arquivo
  Rust foi tocado nesta fatia).
- `npm run test:janela` com a cópia própria (`SUMMA_TESTE_BIN` e
  `SUMMA_TESTE_SAIDA` em pasta temporária interna; `scripts/isolamento-captura.mjs`
  guarda cada abertura): `10/10 casos passaram em 71.9 s` — `boot-eventos`,
  `primeira-pagina`, `salto-impressa-700`, `busca-contador`, `chat-formulas`,
  `geogebra-carregado`, `tema-claro`, `casca-livre`, `casca-curso`,
  `tema-escuro`.

## Lacunas / observações

- `window.setBackgroundColor`/`appIcon.apply` do `save-state` fiel
  (`desk-state-host.cjs:49-50`) não têm chamada equivalente no shim do porte
  (o renderer aplica tema/acento; a barra do macOS é tratada no Rust em
  `barra_titulo.rs`). Não são campos persistidos.
- A carga do estado no porte continua saneando só `pdfDark`/`pdfRotations`/
  `studyPlan`/layout/xopp (`shim-boot.mjs:527-532,547` etc.); o
  `sanitizeState` fiel (`desk-state-sanitize.cjs:90-151`) sanea todos os
  campos na leitura também. Fora do escopo desta fatia (save-state); o
  próximo save regrava os campos sanados.
- `allowed` do porte segue o mesmo limite já registrado em
  `RESULTADO-PLANO-PDFS-AUTORIZADOS.md`: `pdfsAutorizadosLeitor` considera os
  caminhos dos painéis restaurados em memória/config sem `fs.existsSync`
  síncrono (na fiel `pdf-grants.cjs` filtra restaurados por existência).
- O porte continua fazendo merge dos campos extras do snapshot que na fiel
  pertencem a outros hosts/main (`courseId`, `courseName`, `ggbBase64`,
  `free`, `session` etc.); `quadroPiece` deixou de ser persistido cru. O
  `save-state` fiel ignora campos desconhecidos.
- Observação de linha: no fiel desta máquina `save` é `:33-52`, `pdfs` é
  `:34` e a atribuição grande é `:42` (o pedido citava `:30-45` e `:40`); o
  restante confere com o código.
- Isolamento / limpeza: `test:janela` abriu o app pelo harness com
  `scripts/isolamento-captura.mjs`; cópia temporária do `.app` e saída do
  `test:janela` removidas; nenhum processo da fatia vivo; `git status` limpo
  após o commit local (sem push). `~/.local/share/opencode/auth.json` por
  `stat`: **2316 bytes, mtime em segundos 1789229617** (mesmo valor do
  registro anterior; não foi tocado). Disco final `/` (16/12/2026 23:39 BRT):
  **43.187.044 KiB livres** (≥ 15 GB).
