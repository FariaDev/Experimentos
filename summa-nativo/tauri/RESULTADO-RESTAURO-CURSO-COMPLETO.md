# Resultado — restauro-curso-completo (17/12/2026)

Worktree `/Volumes/Hd 1tb/summa-slices/restauro-curso-fiel`, branch
`t3/restauro-curso-completo`, base `85ced392` (`t3/navegacao-escopo-fiel`;
pilha já contém `restauro-curso-fiel` `466621be` e as fatias de GeoGebra).
Commit local sem push.

## Fiel: o que o restauro de matéria aplica e em que ordem

### Troca normal (`switch-course`)

`desk/src/boot-ipc-host.mts:87-94`:

1. `:91` valida `id` (Livre ou matéria de `live.courses`) e `assertIdle`.
2. `:93` `deps.persist()` **antes** de trocar: na matéria grava o estado vivo
   em `courseStates[live.courseId]`, persiste o cache do GeoGebra e o desk
   (`desk/course-state-host.cjs:82-96`; `:88-95` monta
   `{pdfs,materialFolders,referenceVisible,chatWidth,calcHeight,pdfSplit,draft,study,pdfRotations,studyPlan,passivityDismissals,sessionStudies,sessionLayouts,session,sessions}`;
   `:93` `ggbCache.persist`; `:94` `persistDeskPayload`). Na Livre chama
   `persistFreeSession` (`:84-87`).
3. `:93` para a ponte do tutor e chama `deps.applyCourse(id)`.
4. `:93` `deps.persist()` **depois** de `applyCourse`: grava a matéria nova
   em `courseStates[id]`, cache e desk.
5. `:93` devolve `deps.initialData()`.

### `applyCourse(id)` — ramo de matéria (`desk/course-state-host.cjs:148-163`)

- `:149` `id === FREE_ID` → `applyFreeCourse()` (`free-session-host.cjs:193-197`).
- `:150-152` `selected = live.courses.find(c => c.id === id)`;
  `live.courseId = selected ? id : ''`; `live.course = selected?.path || ''`.
- `:153` `saved = sanitizeCourseState(courseStates[live.courseId])`.
- `:157` `if (live.courseId) live.session = resumeSession(saved.session, live.courseId)`
  (`tutor-engine-host.cjs:149-153`: caminho vazio/ausente ou motor fora da
  vista ganha `newSessionPath(course)`; nativo visível retoma o arquivo).
- `:158` `restoredStudy = cleanStudy(saved.sessionStudies?.[live.session] || saved.study)`.
- `:159` `ggbSaved = ggbCache.read(live.courseId) || saved.ggbBase64 || ''`.
- `:160` `ggbCache.remember(live.courseId, ggbSaved)`.
- `:161` `layout = deskLayout({...saved, theme: live.state.theme})` (tema é o
  corrente do topo, não o `theme` salvo da matéria).
- `:162` `live.state = {...live.state, pdfs: saved.pdfs || [],
  materialFolders: saved.materialFolders || {}, pdfRotations:
  saved.pdfRotations || {}, referenceVisible: layout.referenceVisible,
  chatWidth: layout.chatWidth, calcHeight: layout.calcHeight, pdfSplit:
  layout.pdfSplit, draft: layout.draft, theme: layout.theme, ggbBase64:
  ggbSaved, study: restoredStudy, studyPlan: saved.studyPlan}`.
- `:163` `ggb.resetRestored()`.

`accent`, `readingSize`, `readingWidth`, `codeSize`, `pdfDark` não são
atribuídos por `applyCourse`; ficam os do topo.

### Época, `withoutSnapshots` e `resetRestored`

- `desk/geogebra-host.cjs:493-496` `resetRestored()`:
  `ggbRestored=false; restoreEpoch+=1; liveSnapshot=null; board.reset();`
  e re-carimba `window.__ggbEpoch=restoreEpoch` na página (`:495`).
  Chamado por `applyCourse` (`course-state-host.cjs:163`) e por
  `hydrateFreeRecord` (`free-session-host.cjs:131`). Portanto **toda** troca
  normal A→B→A fecha a época e a próxima abertura do quadro restaura o
  desenho da matéria nova (`geogebra-host.cjs:82-111`).
- `desk/geogebra-host.cjs:253-259` `withoutSnapshots(restore)`:
  `snapshotsSuspended=true; captures.clear(); liveSnapshot=null; try restore()
  finally snapshotsSuspended=false`. Só é usado no restauro de backup:
  `main.cjs:271` passa `withRestore: ggb.withoutSnapshots` e
  `study-backup-host.cjs:42-47` envolve `applyRestore` + `afterRestore`.
  A troca normal **não** suspende snapshots.
- `afterRestore` (`main.cjs:273-279`) faz `sanitizeState`, restaura config,
  `courseStates`, escolhe `target` (`:277`) e chama `pdfDisk.clear();
  ggbCache.clear(); lastPersist=''; applyCourse(target); return initialData()`
  (`:278`).

### Tabela campo × porte

| Campo | Fiel (arquivo:linha) | Porte (reuso, sem duplicar) |
| --- | --- | --- |
| `pdfs` | `course-state-host.cjs:153,162` | `estado-shim.mjs:376-401` `aplicarCursoDoRestauroFiel` via `shim-boot.mjs` `aplicarCursoDeMateriaFiel` (troca normal e restauro de backup) |
| `materialFolders` | `course-state-host.cjs:153,162` (`sanitizeCourseState`) | idem, saneado por `sanitizarEstadoCurso` |
| `pdfRotations` | `course-state-host.cjs:153,162` | idem |
| `ggbBase64` | `course-state-host.cjs:159-160` (`ggbCache.read(id) \|\| saved.ggbBase64 \|\| ''` + `remember`) | `aplicarCursoDeMateriaFiel` lê `ggbCache.read(id)` e passa a `aplicarCursoDoRestauroFiel`; `remember` do valor resolvido; `persistirCursoDaMesa` grava o cache da matéria |
| `study` | `course-state-host.cjs:157-158` (`sessionStudies[sessão] \|\| study` + `cleanStudy`) | `resolverSessaoDoRestauroFiel` + `aplicarCursoDoRestauroFiel` escolhe a fonte; `conjuntoXopp.limparEstudo` (equivalente `cleanStudy`) e `construirDadosIniciais` autoriza (`authorizeRestoredStudy`) |
| `studyPlan` | `course-state-host.cjs:153,162` | `aplicarCursoDoRestauroFiel` com `sanitizeStudyPlan` de `sanitizarEstadoCurso` |
| `session` | `course-state-host.cjs:157` (`resumeSession(saved.session,id)`) | `resolverSessaoDoRestauroFiel` (já usado no restauro) + `estado.session`; loja do tutor atualizada |
| layout (`draft`,`theme`,`referenceVisible`,`chatWidth`,`calcHeight`,`pdfSplit`) | `course-state-host.cjs:161-162` (`deskLayout({...saved, theme: live.state.theme})`) | `normalizarLayoutCarregado` dentro de `aplicarCursoDoRestauroFiel`, com `estado.theme` corrente |
| `accent`, leitura (`readingSize`/`readingWidth`/`codeSize`/`pdfDark`) | não atribuídos por `applyCourse` (`course-state-host.cjs:162` usa `...live.state`) | preservados do topo |
| `persist()` antes/depois | `boot-ipc-host.mts:93`; `course-state-host.cjs:82-96` | `trocarCursoLivre` chama `persistirCursoDaMesa` (ou `persistirSessaoLivre` saindo da Livre) antes, `aplicarCursoDeMateriaFiel`, `persistirCursoDaMesa` depois |
| época/`resetRestored` | `course-state-host.cjs:163`; `geogebra-host.cjs:493-496` | `aplicarCursoDeMateriaFiel` chama `resetarGgbRestored()` (limpa snapshot vivo/quadro guardado, soma época e re-carimba a página); Livre já chama em `aplicarHidratacaoLivre` |
| `withoutSnapshots` | `geogebra-host.cjs:253-259`; `main.cjs:271`; `study-backup-host.cjs:42` | `backup-shim` continua envolvendo o restauro de backup com `metodosGgbQuadro.withoutSnapshots`; troca normal não suspende |

## O que mudou

- `summa-nativo/tauri/casca-real/shim-boot.mjs`:
  - novo `aplicarCursoDeMateriaFiel(id)` reúne o ramo de matéria de
    `applyCourse` reusando `sanitizarEstadoCurso`, `resolverSessaoDoRestauroFiel`,
    `aplicarCursoDoRestauroFiel`, `ggbCache.read/remember`,
    `conjuntoXopp.limparEstudo` e `resetarGgbRestored` (antes o helper só
    copiava `ggbBase64` e o restauro de backup repetia o trecho manualmente).
  - `trocarCursoLivre`: a troca normal de matéria persiste a matéria que sai
    (`persistirCursoDaMesa`, ou `persistirSessaoLivre` quando vem da Livre),
    aplica a matéria inteira de `courseStates[target]` e persiste a nova
    (`persistirCursoDaMesa`), na ordem do `switch-course` fiel; validação de
    matéria desconhecida e retorno `initialData` preservados. Saiu o retrato
    particular `cursoAntesDoLivre`/`CAMPOS_SNAPSHOT_CURSO19`/`snapshotCursoAtual19`
    (guarda só `{courseId}` para o fallback de navegação legada) e o antigo
    `aplicarGgbDoCursoNoEstado`; `aoAplicarCurso` deixou de ser injetado na
    fábrica de config (o `window.desk.switchCourse` real sempre foi
    `trocarCursoLivre`).
  - ao entrar na Livre por `switchCourse` ou pelo abridor do quadro
    (`criarSessao`/`hidratarSessao`), a matéria que sai é persistida inteira
    em `courseStates` (`persistirCursoDaMesa`), então voltar da Livre lê
    `courseStates[target]` pelo mesmo helper em vez do retrato em memória.
  - `recarregarAposRestaurar` (ramo matéria) passou a reusar
    `aplicarCursoDeMateriaFiel(alvo)` (mesmo resultado do trecho anterior,
    sem duplicação).
- `summa-nativo/tauri/casca.html`: regenerado pelo gerador (2×, 2ª
  `shim inalterado`).
- novo teste `summa-nativo/tauri/tests/casca-restauro-curso-completo.test.mjs`
  (2 casos comportamentais no shim real com invoke fake):
  1. A→B→A: B vem de `courseStates[B]` (pdfs, folders saneados, rotações,
     `study` de `sessionStudies[sessão-de-B]` cortado em 240, `studyPlan`,
     `ggbBase64` de `saved`, `session`, layout de B com tema corrente, acento/
     leitura do topo); `persist()` antes guarda A em `courseStates[A]`; voltar
     para A restaura os campos de A (não os de B) e persiste B.
  2. A→B→A no GeoGebra fake com época: restaura desenhos em época 1, 2 e 3
     (`resetRestored` em cada troca), snapshot de B grava no cache B durante a
     troca normal (não há `withoutSnapshots`), `persist()` antes de A guarda o
     desenho atualizado de B no desk e o snapshot de A grava no cache A.

## Vermelho → verde

- **Vermelho antes do produto** (log em
  `/private/var/folders/fm/lz1skly97bd4xw55p7hr9ytr0000gn/T/opencode/restauro-curso-completo-vermelho.log`):
  `node --test tests/casca-restauro-curso-completo.test.mjs` → exit 1;
  `ℹ tests 2`, `ℹ pass 0`, `ℹ fail 2`, `ℹ skipped 0`.
  - caso 1: em B o estado devolvia `pdfs` de A (`/a/aula.pdf`, página 2)
    em vez dos de `courseStates[B]` (`/b/aula.pdf`, página 4);
  - caso 2: o `persist()` antes de `applyCourse(A)` não guardava o desenho
    atualizado de B no desk (`undefined` × `Qk5PVk8=`), ainda que a época já
    fosse reiniciada pela pilha anterior.
- **Verde do novo** (log em
  `/private/var/folders/fm/lz1skly97bd4xw55p7hr9ytr0000gn/T/opencode/restauro-curso-completo-verde1.log`):
  `node --test tests/casca-restauro-curso-completo.test.mjs` → exit 0;
  `ℹ tests 2`, `ℹ pass 2`, `ℹ fail 0`, `ℹ skipped 0`.
- **Vizinhos** (log em
  `/private/var/folders/fm/lz1skly97bd4xw55p7hr9ytr0000gn/T/opencode/restauro-curso-completo-vizinhos.log`):
  primeira rodada acusou 1 falha em `casca-b11-biblioteca-restante` (modo
  legado ficou na Livre ao delegar ao `switchCourse` do config); corrigido
  com o `switchCourse` próprio em `trocarCursoLivre`; nova rodada isolada
  `casca-b11-biblioteca-restante` + `casca-restauro-curso-completo` (log em
  `.../restauro-curso-completo-bib2.log`): exit 0; `ℹ tests 8`, `ℹ pass 8`,
  `ℹ fail 0`, `ℹ skipped 0`; `npm test` inteiro abaixo cobre todos os
  vizinhos.

## Gates

- `npm test` inteiro em bash (`bash -c 'npm test'`, log em
  `/private/var/folders/fm/lz1skly97bd4xw55p7hr9ytr0000gn/T/opencode/restauro-curso-completo-npm-test.log`):
  exit 0; `ℹ tests 1096`, `ℹ suites 9`, `ℹ pass 1093`, `ℹ fail 0`,
  `ℹ cancelled 0`, `ℹ skipped 3`, `ℹ todo 0`,
  `ℹ duration_ms 175152.450959`.
- `npm run check` (log em `.../restauro-curso-completo-check.log`): exit 0;
  `check: sintaxe ok em 413 arquivos.`
- `npm run verify:fidelidade` (log em
  `/private/var/folders/fm/lz1skly97bd4xw55p7hr9ytr0000gn/T/opencode/restauro-curso-completo-fidelidade.log`):
  exit 0;
  `verify:fidelidade: ok — 673 arquivos conferem com desk/src v1.5.3 (nenhum byte divergiu).`
- Gerador 2× (`node scripts/gerar-shim-casca.mjs`, após a última edição de
  código):
  - 1ª passagem: `gerar-shim-casca: CSP
    sha256-wTVdgW/lLgHnOBVdnjAZjdF2gJHz+V3qKDSejpVYT3U= ->
    sha256-4MJ5hxjqbCW0BLawNRfVJlGzwH4h8zoJ9jLYy/N8e1k= (3 ocorrências)`.
  - 2ª passagem: `gerar-shim-casca: shim inalterado
    (sha256-4MJ5hxjqbCW0BLawNRfVJlGzwH4h8zoJ9jLYy/N8e1k=)`.
  - `shasum -a 256 casca.html` =
    `778b63f999433d06a4fcaa88fd7f2dbeaa59c50888503bb394dfe1086fa400e9`.
- Rust: não alterado; sem `cargo`, sem build, sem app/fiel abertos, sem rede,
  sem dados reais; nenhum diretório temporário criado pelos testes.

## Progresso datado

- 17/12/2026 08:20 BRT — leitura das regras, da fiel (`boot-ipc-host.mts`,
  `course-state-host.cjs`, `geogebra-host.cjs`, `main.cjs`,
  `study-backup-host.cjs`, `tutor-engine-host.cjs`) e do porte; teste novo
  escrito e vermelho real (`tests 2`, `pass 0`, `fail 2`).
- 17/12/2026 08:35 BRT — implementação em `shim-boot.mjs` (helper reutilizado
  e troca normal com persist antes/depois), verde do novo (`tests 2`, `pass 2`,
  `fail 0`), ajuste do modo legado na Livre, gerador 2×, `check`,
  `verify:fidelidade` e `npm test` inteiro (`tests 1096`, `pass 1093`,
  `fail 0`, `skipped 3`); relatório e commit local (sem push).

## Lacunas / observações

- `persistirCursoDaMesa` continua sendo o `persist()` já existente do porte:
  a lista `sessions`/`sessionStudies`/`sessionLayouts` não replica
  `courseSessions()` fiel com `fs.existsSync`/`sessionInfo`/`previewFile` e
  ordenação (lacuna pré-existente de load/save, não introduzida aqui; agora
  ele roda também antes/depois da troca normal, na ordem fiel).
- `resolverSessaoDoRestauroFiel` continua a equivalência do porte para
  `resumeSession` (consulta a loja `tutor-sessoes.json`; sessão existente de
  motor `opencode` é retomada, ausente/outra engine ganha sessão nova). Na
  troca normal agora também roda, como o `applyCourse` fiel; a checagem fiel
  por descritor de arquivo/motor não foi trocada nesta fatia.
- `courseStates[id]` gravado pelo `persist()` fiel não carrega `ggbBase64`
  (`course-state-host.cjs:88-95`): o desenho vive no cache por matéria; o
  fallback `saved.ggbBase64` continua para estados antigos/backup. O teste
  novo confirma o cache e o fallback.
- `config-metodos.mjs` mantém o método de fábrica `switchCourse` para
  chamadores hipotéticos/testes; o `window.desk.switchCourse` real é
  `trocarCursoLivre` e não passa por ele.
- Sem prova visual/app/fiel por regra da fatia; a prova é o shim real em Node
  com invoke fake e os testes existentes do restauro de backup
  (`casca-ggb-restauro-serial`, `casca-ggb-captura-epoca`).
- Disco `/` no fim: **41 GiB livres** (`df -h /` → `41Gi avail`; 42Gi na
  conferência intermediária).
