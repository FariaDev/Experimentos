# Resultado — restauro-layout-fiel (17/12/2026)

Worktree `/Volumes/Hd 1tb/summa-slices/restauro-layout-fiel`, branch
`t3/restauro-layout-fiel`, base `t3/limites-lateral-fiel` `4f90a0d4`
(empilhada em restauro → load → save → plano-pdfs-autorizados; nenhuma mesclada).

## Sequência fiel pós-restauro (`afterRestore` → `applyCourse(target)` → `initialData()`)

1. `desk/study-backup-host.cjs:42-47`: o `guarded` persiste antes (`:14`),
   aplica o backup (`services.applyRestore`, `:45`) e chama `afterRestore(result)`
   (`:46`).
2. `desk/main.cjs:273-279` (`afterRestore`):
   - `:274` `state=sanitizeState(JSON.parse(fs.readFileSync(stateFile,'utf8')));`
     — só `sanitizeState`; **não** roda `loadBootState`
     (`desk/src/boot-host.mts:113-121`: `sanitizePdfPageOffsets`, `deskLayout` do
     topo com acento/leitura, `delete mascot/appIcon`).
   - `:275` `restoreConfiguration(...)`; `:276` `mergeCourses` + zera
     `courseStates` e `Object.assign(courseStates,state.courseStates)`.
   - `:277` `target=state.courseId===FREE_ID?FREE_ID:(courses.find(c=>c.id===state.courseId)?.id||courses[0]?.id||FREE_ID)`.
   - `:278` `pdfDisk.clear();ggbCache.clear();lastPersist='';applyCourse(target);return initialData();`.
3. `desk/course-state-host.cjs:148-164` (`applyCourse(target)`):
   - `:149` se `target===FREE_ID`: `applyFreeCourse()` →
     `desk/free-session-host.cjs:193-197` (`ensureFreeRecord` +
     `hydrateFreeRecord`, `:104-132`). Em `hydrateFreeRecord`:
     `entry=freeEntryOf(record.id)` (`:105`), `saved=sanitizeCourseState(entry)`
     (`:106`), `layout=deskLayout({...saved,theme:live.state.theme})` (`:107`),
     `live.state={...live.state,pdfs,quadro,pdfRotations,
     referenceVisible:layout.referenceVisible (:118), chatWidth:layout.chatWidth
     (:119), calcHeight:layout.calcHeight (:120), pdfSplit:layout.pdfSplit
     (:121), draft:typeof entry.draft==='string'?entry.draft:(record.draft||'')
     (:122), theme:layout.theme (:123), study, ggbBase64}`.
   - Senão: `saved=sanitizeCourseState(courseStates[live.courseId])` (`:153`);
     `layout=deskLayout({...saved,theme:live.state.theme})` (`:161`);
     `live.state={...live.state,pdfs:saved.pdfs||[],materialFolders,
     pdfRotations, referenceVisible:layout.referenceVisible,
     chatWidth:layout.chatWidth, calcHeight:layout.calcHeight,
     pdfSplit:layout.pdfSplit, draft:layout.draft, theme:layout.theme,
     ggbBase64:ggbSaved, study:restoredStudy, studyPlan:saved.studyPlan}` (`:162`).
4. `desk/course-state-host.cjs:224-273` (`initialData()`): só autoriza o
   `study` restaurado (`authorizeRestoredStudy`, `:234`) e devolve
   `state:live.state` (`:249`); não recalcula layout.
5. `desk/state-adapter.cjs:92-96`: `deskLayout(source)` =
   `layoutOf(deskState(source))` (`:80-87`: `draft`, `theme`,
   `referenceVisible`, `chatWidth`, `calcHeight`, `pdfSplit`) + `accent`
   (`:94`) + `displayChoices` (`:95`: `readingSize`, `readingWidth`, `codeSize`,
   `pdfDark`), com os fatos/limites do núcleo (`:22-79`).

### Fonte por campo no `initialData` devolvido

| Campo | Fonte fiel (arquivo:linha) |
| --- | --- |
| `draft` | Matéria: `layout.draft` de `deskLayout({...sanitizeCourseState(courseStates[target]),theme:live.state.theme})` (`course-state-host.cjs:153,161,162`). Livre: cru da entrada `free.sessions[idAtivo].draft` quando string, senão `record.draft` (`free-session-host.cjs:105,122`). |
| `theme` | Sempre `layout.theme` do `deskLayout` cujo `theme` é o **do topo** (`live.state.theme`, cru do `sanitizeState`): matéria `course-state-host.cjs:161-162`; Livre `free-session-host.cjs:107,123`. Tema do topo inválido/ausente → `auto`; o `theme` salvo em `courseStates[target]`/entrada Livre é ignorado. |
| `referenceVisible`, `chatWidth`, `calcHeight`, `pdfSplit` | `layout` de `deskLayout` sobre `sanitizeCourseState(courseStates[target])` (`course-state-host.cjs:153,161,162`); na Livre, sobre `sanitizeCourseState(free.sessions[idAtivo])` (`free-session-host.cjs:106,107,118-121`). |
| `accent` | Do topo, **cru** do `sanitizeState` (`main.cjs:274`; preservado por `...source` em `desk-state-sanitize.cjs:92`). O `deskLayout` calcula `accent` (`state-adapter.cjs:94`) mas o `applyCourse`/`hydrateFreeRecord` não o atribui. Acento inválido fica cru; ausente no backup continua ausente (o restauro não roda o `deskLayout` do topo do `loadBootState`). |
| `readingSize`, `readingWidth`, `codeSize`, `pdfDark` | Do topo, **crus** do `sanitizeState` (`main.cjs:274`; `...source` em `desk-state-sanitize.cjs:92`); `deskLayout` calcula `displayChoices` (`state-adapter.cjs:95`) mas `applyCourse`/`hydrateFreeRecord` não os atribuem. Ausentes no backup continuam ausentes. |

## O que mudou

- `summa-nativo/tauri/casca-real/estado-shim.mjs`: novo export
  `aplicarLayoutDoRestauroFiel(estadoBruto, idAlvo, idLivre='mesa-free')`
  espelhando o trecho de layout do `applyCourse(target)` (`course-state-host.cjs:153,161-162`)
  e do `hydrateFreeRecord` (`free-session-host.cjs:105-107,118-123`): aplica
  `normalizarLayoutCarregado` (o `deskLayout` dos seis campos) sobre
  `sanitizeCourseState(courseStates[target])` — ou sobre a entrada Livre ativa,
  com o rascunho cru de `entry.draft`/`record.draft` — usando `theme` do topo e
  sem reescrever `accent`/leitura.
- `summa-nativo/tauri/casca-real/shim-boot.mjs` (`recarregarAposRestaurar`,
  `:5506-5553`):
  - `estadoEmMemoria = sanitizarEstadoFiel(salvo)` direto, **sem**
    `{...estadoSintetico(), ...carregado}` (a fiel não tem equivalente; sem
    isso, campos ausentes herdavam padrões sintéticos);
  - recarrega a config (`metodosConfig.carregarConfig(true)`) e resolve o
    `target` como `main.cjs:277` (matéria de `courseId` da config ou primeira
    matéria ou a Livre);
  - aplica `aplicarLayoutDoRestauroFiel(estadoEmMemoria, alvo, ID_LIVRE)` e
    grava `courseId`/`activeCourseId` do alvo;
  - manteve o fallback de `ggbBase64` da Livre, o `livreSessoes.restaurar`,
    `reiniciarConcessoesLeitor`, `dadosMesaCorrente` (que autoriza o estudo) e
    `restaurarPendentesDaMesa`. O restauro só-`sanitizeState` não foi mexido.
- Testes:
  - novo `tests/casca-restauro-layout-fiel.test.mjs` (5 casos pelo
    `desk.backupRestoreApply` real): (a) backup sem `courseStates[target]`
    (layout default 390/220/.5/''/tema do topo e sem campos sintéticos como
    `accent`/`readingSize`/`bookmarksVisible`); (b) layout do topo diferente do
    de `courseStates[target]` (seis campos da matéria, tema normalizado do
    topo, acento/leitura crus do topo); (b2) tema inválido no topo vence o tema
    de `courseStates[target]` e vira `auto`; (Livre) layout da sessão ativa do
    `free` e tema do topo; (c) caso já coberto (layout fora do padrão no topo e
    em `courseStates[target]`) continua 700/900/.2/''/`auto`/true com
    `mascot`/`appIcon` e acento/leitura crus. Valores esperados derivados em
    Node das funções puras da fiel (`desk-state-sanitize.cjs` +
    `state-adapter.cjs`).
  - `tests/casca-restauro-estado-fiel.test.mjs`: teste 1 atualizado para o
    resultado fiel com `courseStates[target]` ausente (layout default
    390/220/.5); teste 3 (estado válido) com backup realista que também traz o
    layout em `courseStates[CURSO.id]` igual ao topo, então continua igual.
  - `tests/casca-restaurar-curso.test.mjs`: backup com
    `courseStates[restaurada.id].draft` (estado realista da fiel) para manter
    `draft: 'Rascunho no backup'` no retorno.
- `summa-nativo/tauri/casca.html`: somente regenerado pelo gerador (2×).

## Vermelho → verde

- **Vermelho antes do produto** (`bash -c 'node --test
  tests/casca-restauro-layout-fiel.test.mjs
  tests/casca-restauro-estado-fiel.test.mjs
  tests/casca-restaurar-curso.test.mjs'`, log em
  `/private/var/folders/fm/lz1skly97bd4xw55p7hr9ytr0000gn/T/opencode/restauro-layout-vermelho.log`):
  exit 1; `ℹ tests 8`, `ℹ pass 5`, `ℹ fail 3`, `ℹ skipped 0`. Falhas reais:
  (a) devolvia o layout do topo `draft:'Rascunho do topo'/chatWidth:480/
  calcHeight:320/pdfSplit:.6/refs:false` em vez dos defaults da matéria vazia
  `''/390/220/.5/true`; (b) devolvia o layout do topo em vez do de
  `courseStates[target]` (`'rascunho da matéria'/520/300/.55/true`); (b2)
  devolvia 390/220/.5 do topo normalizado em vez de 520/300/.55 da matéria.
- **Verde após implementação** (`bash -c 'node --test
  tests/casca-restauro-layout-fiel.test.mjs
  tests/casca-restauro-estado-fiel.test.mjs
  tests/casca-restaurar-curso.test.mjs
  tests/casca-load-estado-fiel.test.mjs tests/casca-save-estado-fiel.test.mjs
  tests/casca-limites-lateral-fiel.test.mjs tests/casca-b11-fatia4.test.mjs
  tests/casca-b11-r3-backup.test.mjs
  tests/casca-b11-r3-revisor-fixes.test.mjs tests/tear-estado.test.mjs'`, log em
  `/private/var/folders/fm/lz1skly97bd4xw55p7hr9ytr0000gn/T/opencode/restauro-layout-verde2.log`):
  exit 0; `ℹ tests 62`, `ℹ pass 62`, `ℹ fail 0`, `ℹ skipped 0`, duração
  `1058.752875 ms`.
- **Diferencial local** (script temporário sem commit, só leitura de
  `~/Developer/summa/desk/desk-state-sanitize.cjs` e `state-adapter.cjs`):
  `aplicarLayoutDoRestauroFiel(sanitizarEstadoFiel(backup), alvo)` ×
  `sanitizeState` + `applyCourse`/`hydrateFreeRecord` no recorte dos onze
  campos de layout/acento/leitura (incluindo presença/ausência) em 800 casos
  aleatórios de matéria e Livre: `total 800`, `bad 0`.

## Gates

- `npm test` inteiro em bash (`bash -c 'npm test'`, log em
  `/private/var/folders/fm/lz1skly97bd4xw55p7hr9ytr0000gn/T/opencode/restauro-layout-npm-test.log`):
  exit 0; `ℹ tests 1036`, `ℹ suites 9`, `ℹ pass 1033`, `ℹ fail 0`,
  `ℹ cancelled 0`, `ℹ skipped 3`, `ℹ todo 0`,
  `ℹ duration_ms 671918.849417` (a duração alta foi I/O do HD externo: dois
  workers ficaram minutos em leitura de arquivos da worktree, sem falha).
- `npm run check`: `check: sintaxe ok em 397 arquivos.`
- `npm run verify:fidelidade`: `verify:fidelidade: ok — 673 arquivos conferem
  com desk/src v1.5.3 (nenhum byte divergiu).`
- Gerador 2× (`node scripts/gerar-shim-casca.mjs`, após a última edição de
  código):
  - 1ª passagem: `gerar-shim-casca: CSP
    sha256-dOrsSExbsZWxRNfDsnPeqsdnA6/eOxV5VVqfFcthL5Q= ->
    sha256-cFADOfb261ElNFMpz+v2+WZYXdQmI5Oz21GHw+Hiiws= (3 ocorrências)`.
  - 2ª passagem: `gerar-shim-casca: shim inalterado
    (sha256-cFADOfb261ElNFMpz+v2+WZYXdQmI5Oz21GHw+Hiiws=)`.
  - `shasum -a 256 casca.html` =
    `f50e216511b3620e196a3e7b3456336a9af0c221026cc97fc7a31fd63f894336`.
- Rust: não alterado; sem build, sem cargo, sem abrir app/fiel, sem rede, sem
  dados reais do Lucas.

## Progresso datado

- 17/12/2026 02:09 BRT — leitura das regras, da fiel (`main.cjs`,
  `course-state-host.cjs`, `free-session-host.cjs`, `desk-state-sanitize.cjs`,
  `state-adapter.cjs`, `boot-host.mts`) e do porte (`estado-shim.mjs`,
  `shim-boot.mjs`, `config-metodos.mjs`, testes); `node_modules` sincronizado
  do `fase-1`; teste novo escrito e vermelho rodado (`tests 8`, `pass 5`,
  `fail 3`).
- 17/12/2026 02:11 BRT — `estado-shim.mjs` com
  `aplicarLayoutDoRestauroFiel`; `shim-boot.mjs` sem base sintética e com
  `applyCourse(target)` no layout; testes antigos ajustados; verde da fatia e
  vizinhos (`tests 62`, `pass 62`, `fail 0`).
- 17/12/2026 02:17 BRT — gerador 2× e `casca.html` regenerado; `check`,
  `verify:fidelidade` e diferencial local em 800 casos.
- 17/12/2026 02:24 BRT — `npm test` inteiro em andamento (I/O lento do HD
  externo); relatório datado.
- 17/12/2026 02:30 BRT — `npm test` inteiro verde (`tests 1036`, `pass 1033`,
  `fail 0`, `skipped 3`); relatório fechado e commit local.

## Lacunas / observações

- Esta fatia cobre **layout** (os seis campos + tema + acento/leitura), que era
  a lacuna registrada em `RESULTADO-LIMITES-LATERAL-FIEL.md`. O `applyCourse`
  fiel também troca `pdfs`, `materialFolders`, `pdfRotations`, `ggbBase64`,
  `study`, `studyPlan` e `session` por `courseStates[target]`
  (`course-state-host.cjs:157-162`); o porte continua trazendo esses campos do
  topo já saneado pelo `sanitizeState` (comportamento travado pela fatia
  restauro-estado-fiel), não do `courseStates[target]`. A divergência de layout
  pedida está fechada; os demais campos ficam registrados como fora desta fatia.
- `aplicarLayoutDoRestauroFiel` não chama `ensureFreeRecord`/`hydrateFreeRecord`
  completos na Livre: usa o `free.activeId` saneado e o layout da entrada/registro
  do `free` do porte (extensão `free.workspaces`), sem hidratar quadro/materiais
  nesse ponto (fluxo Livre existente preservado).
- `accent`/leitura ausentes no backup ficam ausentes no estado restaurado, como
  no `initialData` fiel (o `deskLayout` do topo é pulado no `afterRestore`); a
  carga (`init`/`normalizarEstadoCarregado`) continua aplicando os defaults da
  fiel e a base `estadoSintetico` do `init` não foi alterada.
- Campos sintéticos só do porte (ex.: `bookmarksVisible`) deixam de nascer no
  restauro por não haver mais a base `estadoSintetico`; não há uso em
  `casca-real/` nem em testes.
- Nada de build, app/fiel aberto, rede ou dados reais nesta fatia; a única
  leitura além da worktree foi `require` somente-leitura dos módulos CJS da fiel
  para o diferencial local. Disco `/` no fim: **37 GiB livres** (≥ 15 GB).
  `~/.local/share/opencode/auth.json` por `stat`: **2316 bytes, mtime em
  segundos 1789229617** (inalterado). `git status` limpo após o commit local
  (sem push).
