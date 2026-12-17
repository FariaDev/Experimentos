# Resultado — limites-lateral-fiel (17/12/2026)

Worktree `/Volumes/Hd 1tb/summa-slices/limites-lateral-fiel`, branch
`t3/limites-lateral-fiel`, base `t3/restauro-estado-fiel` `25579627`
(empilhada em load-estado-fiel → save-estado-fiel → plano-pdfs-autorizados;
nenhuma mesclada).

## Fiel × porte: linhas

### 0. Restauro de backup: só `sanitizeState`, igual à fiel

- **Fiel**:
  - `desk/study-backup-host.cjs:35-47`: o `guarded` persiste antes; no
    `backup-restore-apply` chama `services.applyRestore` (`:45`) e logo
    `afterRestore(result)` (`:46`).
  - `desk/main.cjs:273-279` (`afterRestore`): linha `274` exata
    `state=sanitizeState(JSON.parse(fs.readFileSync(stateFile,'utf8')));` —
    só `sanitizeState`; depois `restoreConfiguration`, `mergeCourses` /
    `courseStates`, matéria alvo e `:278`
    `pdfDisk.clear();ggbCache.clear();lastPersist='';applyCourse(target);return initialData();`.
  - `desk/course-state-host.cjs:148-161` (`applyCourse`): normaliza o layout
    da matéria com `deskLayout({...saved,theme:live.state.theme})` (`:161`)
    sobre `sanitizeCourseState(courseStates[live.courseId])`; `initialData`
    (`:224`) só limpa/autoriza o `study` (`authorizeRestoredStudy`) e devolve
    `live.state`. Não há `sanitizePdfPageOffsets`, `deskLayout` do topo,
    `delete mascot`/`delete appIcon` no restauro.
  - `desk/src/boot-host.mts:112-121` (`loadBootState`): só no boot do
    processo aplica `sanitizeState` (`:113`), `sanitizePdfPageOffsets`
    (`:114`), `deskLayout` nos onze campos (`:116-118`) e
    `delete state.mascot; delete state.appIcon` (`:120`).
  - `desk/src/boot-ipc-host.mts:77-80`: o `init` devolve `deps.initialData()`
    (estado vivo), não relê `loadBootState`.
  - `desk/src/main.mjs:332-342`: depois de `window.desk.backupRestoreApply`
    o renderer faz `loadCourse(result.data)` / `syncFirstRun` / `connect`, sem
    recarregar o processo nem rodar a limpeza de boot completa.
  - **Exceção descartada**: a fiel não recarrega nem passa pela limpeza de
    boot completa logo após o restauro (`main.cjs:274` isolado; a limpeza só
    volta no próximo boot). Portanto o porte não mantém o inteiro no restauro.
- **Porte**:
  - Antes: `shim-boot.mjs:5511-5515` (`recarregarAposRestaurar`) chamava
    `normalizarEstadoCarregado` inteiro (`estado-shim.mjs:272-329` antigo).
  - Agora: `casca-real/estado-shim.mjs:274-334` ganhou
    `sanitizarEstadoFiel`, o espelho exato de `sanitizeState`
    (`desk/desk-state-sanitize.cjs:90-152`, mantendo as extensões já
    documentadas do porte `studyPlan` do topo e `free.workspaces`);
    `normalizarEstadoCarregado` (`:347-357`) passou a ser
    `sanitizarEstadoFiel` + `sanitizePdfPageOffsets` + `deskLayout`
    (`normalizarLayoutCarregado`) + `accent` + `normalizeDisplayChoices` +
    `delete mascot/appIcon` — a carga (`shim-boot.mjs:4111`) continua igual.
  - `casca-real/shim-boot.mjs:5516-5517` (`recarregarAposRestaurar`) agora
    chama só `sanitizarEstadoFiel(salvo)`, sem `deskLayout`/offsets/
    `delete mascot,appIcon`. O restauro segue com `livreSessoes.restaurar`,
    `carregarConfig(true)`, `reiniciarConcessoesLeitor`, `dadosMesaCorrente`
    (o `construirDadosIniciais` já normaliza o layout do topo em
    `config-metodos.mjs:243-245`, equivalente ao `deskLayout` do
    `applyCourse` fiel) e `restaurarPendentesDaMesa`.
  - Teste novo em `tests/casca-restauro-estado-fiel.test.mjs:249-305`:
    backup com `mascot: {foo:1}`, `appIcon: 'x'`, layout fora do padrão
    (`draft:42`, `theme:'roxo'`, `chatWidth:1000`, `calcHeight:5000`,
    `pdfSplit:.05`, `referenceVisible:'x'`) no topo e em
    `courseStates[target]` → estado vivo igual ao da fiel: `mascot`/`appIcon`
    vivos, layout normalizado pelo `deskLayout` (700/900/.2/''/'auto'/true),
    `accent`/leitura/offsets crus, `bounds` inválido fora, `sidechatBounds`
    inválido com legado presente cai fora e o nome antigo não sobrevive.

### 1. Limites da lateral solta com o nome da fiel: `sidechatBounds`

- **Fiel**:
  - `desk/desk-state-sanitize.cjs:147-148`:
    `const sidechatBounds=asBounds(source.sidechatBounds); if(sidechatBounds)out.sidechatBounds=sidechatBounds;else delete out.sidechatBounds;`
    (`asBounds` em `:35-41`).
  - `desk/sidechat-window-host.cjs:175` (debounce de mover/redimensionar grava
    `sidechatBounds`), `:187` (lê `asBounds(state.sidechatBounds)` para
    `resolveSidechatPlacement`), `:209` (fechar grava `sidechatBounds`).
  - `desk/main.cjs:209`: `loadState` devolve `sidechatBounds` e `saveState`
    faz `state={...state,...patch}` + `persist()`.
- **Porte (antes → agora)**:
  - `casca-real/estado-shim.mjs:267,318-321` antigos tratavam
    `sidechatBounds` e `sidechatDetachedBounds` no mesmo laço; agora o laço
    fica só com `bounds`/`miniBounds` (`:320-323`) e o bloco da lateral
    (`:324-333`) grava somente `sidechatBounds`, com a migração abaixo.
  - `casca-real/shim-boot.mjs:8484-8485` (`soltarLateralPorte`) lê
    `estadoEmMemoria.sidechatBounds` (antes `sidechatDetachedBounds`) para
    passar `largura`/`altura`/`x`/`y` a `casca_sidechat_soltar`.
  - `casca-real/shim-boot.mjs:8523` (evento `casca-sidechat-limites`, debounce
    de 600 ms) grava `sidechatBounds` (antes `sidechatDetachedBounds`).
  - Busca por `sidechatDetachedBounds` em `casca-real/*.mjs`, `scripts/`,
    `src-tauri/src` e testes: nenhum uso em Rust (o Rust só tem os comandos
    `casca_sidechat_soltar`/`fechar`/etc., sem nome de campo persistido) nem
    em `scripts/`; no código restam só a leitura de migração em
    `estado-shim.mjs:328-333` e os testes que exercitam o legado.

### 2. Migração do estado antigo do porte

- Em `casca-real/estado-shim.mjs:324-333`:
  - se o objeto tem a chave `sidechatBounds` (estado da fiel, ou ambos os
    nomes presentes), vale `sidechatBounds` (saneado por `comoBounds`, o
    mesmo `asBounds`; inválido cai fora e não há fallback para o legado);
  - se não tem `sidechatBounds` e tem `sidechatDetachedBounds` (estado antigo
    do porte), lê o legado como `sidechatBounds` pelo mesmo `comoBounds`;
  - `delete saida.sidechatDetachedBounds` sempre: o nome antigo sai do estado
    saneado em memória e não é regravado no próximo save.
- Estado da fiel só com `sidechatBounds` é lido sem mudança (teste de carga
  válido e teste da lateral solta).

## O que mudou

- `casca-real/estado-shim.mjs`: separação `sanitizarEstadoFiel` (espelho de
  `sanitizeState`, sem duplicação) × `normalizarEstadoCarregado` (espelho +
  `sanitizePdfPageOffsets` + `deskLayout` + `accent` + preferências de leitura
  + `mascot`/`appIcon` fora); `sidechatBounds` como único nome de saída com
  migração do legado.
- `casca-real/shim-boot.mjs`: importa `sanitizarEstadoFiel`; restauro usa só
  ele; leitura/criação/gravação de limites da lateral usam `sidechatBounds`.
- `casca.html`: somente regenerado pelo gerador (2 passagens finais; ver
  Gates).
- Testes: `tests/casca-load-estado-fiel.test.mjs` (nome novo prevalece com
  ambos; teste novo de migração legado→novo, some no save, ambos vencem,
  ambos com novo inválido não cai no legado, legado inválido cai),
  `tests/casca-restauro-estado-fiel.test.mjs` (expectativas do restauro só
  `sanitizeState` + teste novo mascot/layout fora do padrão igual à fiel) e
  `tests/casca-limites-lateral-fiel.test.mjs` (novo: evento de limites grava
  `sidechatBounds` e não o nome antigo, save seguinte mantém; estado da fiel
  `sidechatBounds` abre a lateral solta com `casca_sidechat_soltar`
  `{largura:400, altura:700, x:100, y:120}`).
- Nenhum arquivo Rust, `casca-real/src`, `ESTADO.md`, `PARIDADE.md`,
  `casca-real/tutor-mcp-shim.mjs` ou `src-tauri/src/cadernos*.rs` foi tocado.

## Vermelho → verde

- **Vermelho antes do produto** (`bash -c 'node --test
  tests/casca-limites-lateral-fiel.test.mjs
  tests/casca-restauro-estado-fiel.test.mjs
  tests/casca-load-estado-fiel.test.mjs'`): `ℹ tests 11`, `ℹ pass 5`,
  `ℹ fail 6`, `ℹ skipped 0`. Falhas reais: evento de limites gravava
  `sidechatDetachedBounds` (sem `sidechatBounds`); estado fiel abria com
  `casca_sidechat_soltar {largura:null, altura:null, x:null, y:null}`;
  carga válida mantinha o nome antigo; estado antigo não migrava
  (`sidechatBounds` undefined); restauro sujo ainda normalizava offsets/
  acento/leitura e apagava `mascot`/`appIcon`; backup com mascot/layout fora
  do padrão perdia `mascot`.
- **Verde após implementação** (`bash -c 'node --test
  tests/casca-limites-lateral-fiel.test.mjs
  tests/casca-restauro-estado-fiel.test.mjs
  tests/casca-load-estado-fiel.test.mjs
  tests/casca-save-estado-fiel.test.mjs'`): `ℹ tests 24`, `ℹ pass 24`,
  `ℹ fail 0`, `ℹ skipped 0`.
- **Adjacentes** (nova + load + save + restauro + `casca-b11-r10` +
  `casca-b11-r3-backup` + `casca-b11-r3-revisor-fixes` + `casca-b11-fatia4` +
  `casca-restaurar-curso` + `casca-retomada-sidechat-legado` +
  `tear-estado` + `casca-shim-bloco`): `ℹ tests 71`, `ℹ pass 71`, `ℹ fail 0`,
  `ℹ skipped 0`, duração `6990.7 ms`.
- **Diferencial local** (script temporário sem commit, contra
  `~/Developer/summa/desk/desk-state-sanitize.cjs` e `state-adapter.cjs`, só
  leitura): `sanitizarEstadoFiel` × `sanitizeState` em 3 casos (sujo, válido,
  vazio) excluídas as extensões já documentadas (`studyPlan` do topo,
  `free.workspaces`, migração `sidechatDetachedBounds`): `bad 0`,
  `keyDiff 0`; fiel para o backup mascot/layout fora do padrão com
  `courseStates[target]` sujo dá `deskLayout` 700/900/.2/''/'auto'/true,
  `mascot`/`appIcon` presentes, `accent`/`readingSize` crus e offsets crus —
  igual ao teste do porte.

## Gates

- `npm test` inteiro em bash (`bash -c 'npm test'`, log em
  `/private/var/folders/fm/lz1skly97bd4xw55p7hr9ytr0000gn/T/opencode/limites-npm-test.log`):
  exit 0; `ℹ tests 1031`, `ℹ suites 9`, `ℹ pass 1028`, `ℹ fail 0`,
  `ℹ cancelled 0`, `ℹ skipped 3`, `ℹ todo 0`, `ℹ duration_ms 52816.248125`.
- `npm run check`: `check: sintaxe ok em 396 arquivos.`
- `npm run verify:fidelidade`: `verify:fidelidade: ok — 673 arquivos conferem
  com desk/src v1.5.3 (nenhum byte divergiu).`
- Gerador 2× (`node scripts/gerar-shim-casca.mjs`, após a última edição de
  código):
  - 1ª passagem: `gerar-shim-casca: CSP
    sha256-QADif9ZlRi5XaYmMvAii5uFTffjWE6aNSN1rWbccots= ->
    sha256-dOrsSExbsZWxRNfDsnPeqsdnA6/eOxV5VVqfFcthL5Q= (3 ocorrências)`.
  - 2ª passagem: `gerar-shim-casca: shim inalterado
    (sha256-dOrsSExbsZWxRNfDsnPeqsdnA6/eOxV5VVqfFcthL5Q=)`.
  - `shasum -a 256 casca.html` =
    `a905de8b865934684861631e29ff54357c39af1286d797ecc3a38d6538e97056`.
- Rust: não alterado (nenhum nome de campo de estado no Rust), sem build nem
  cargo nesta fatia.
- Sem build, sem abrir app/fiel, sem rede, sem dados reais do Lucas.

## Progresso datado

- 17/12/2026 01:24 BRT — leitura das regras, da fiel (`main.cjs`,
  `desk-state-sanitize.cjs`, `sidechat-window-host.cjs`,
  `study-backup-host.cjs`, `boot-host.mts`, `course-state-host.cjs`) e do
  porte (`estado-shim.mjs`, `shim-boot.mjs`, testes); `node_modules`
  sincronizado do `fase-1`.
- 17/12/2026 01:31 BRT — testes novos/atualizados escritos; vermelho rodado
  (`tests 11`, `pass 5`, `fail 6`).
- 17/12/2026 01:35 BRT — `estado-shim.mjs` separado em
  `sanitizarEstadoFiel`/`normalizarEstadoCarregado` com migração
  `sidechatBounds`; `shim-boot.mjs` migrado; verde da fatia (`tests 24`,
  `pass 24`, `fail 0`) e vizinhos (`tests 71`, `pass 71`, `fail 0`).
- 17/12/2026 01:39 BRT — gates `npm test` inteiro, `check`,
  `verify:fidelidade`, gerador 2× e diferencial local.
- 17/12/2026 01:43 BRT — relatório datado e commit local (sem push).

## Lacunas / observações

- O restauro do porte continua montando `estadoEmMemoria` sobre
  `estadoSintetico()` (campos ausentes do backup herdam padrões sintéticos) e
  `dadosMesaCorrente` → `construirDadosIniciais` (`config-metodos.mjs:243-245`)
  normaliza o layout do topo com `normalizarLayoutCarregado`; a fiel, no
  `afterRestore`, aplica `deskLayout` sobre o `courseStates[target]`
  restaurado (`course-state-host.cjs:161`). O teste novo usa um backup no
  formato que a fiel persiste (layout fora do padrão no topo e em
  `courseStates[target]`), onde os dois caminhos dão o mesmo layout vivo;
  backup em que `courseStates[target]` falte ou divirja do topo ainda pode
  divergir nos campos de layout (a normalização de `construirDadosIniciais` é
  anterior a esta fatia e não foi mudada).
- `sanitizeStudyPlan` do topo e `free.workspaces` seguem como extensões do
  porte já documentadas; `sanitizeState` fiel não os tem.
- `sidechatDetachedBounds` só permanece como nome de entrada da migração em
  `estado-shim.mjs:328-333` e nos testes que exercitam o legado; relatórios
  antigos (`RESULTADO-LOAD-ESTADO-FIEL.md`, `RESULTADO-B11-FATIA5.md`,
  `RESULTADO-B11-R10.md`, `PLANO-B11-FATIA13.md`) não foram editados.
- Nada de build/app/fiel aberto/rede nesta fatia; a única leitura além do
  worktree foi `require` somente-leitura dos módulos CJS da fiel para o
  diferencial local. Disco `/` no fim: **38 GiB livres** (≥ 15 GB).
  `~/.local/share/opencode/auth.json` por `stat`: **2316 bytes, mtime em
  segundos 1789229617** (inalterado). `git status` limpo após o commit local
  (sem push).
