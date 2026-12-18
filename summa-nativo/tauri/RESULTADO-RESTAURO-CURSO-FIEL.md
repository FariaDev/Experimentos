# Resultado — restauro-curso-fiel (17/12/2026)

Worktree `/Volumes/Hd 1tb/summa-slices/restauro-curso-fiel`, branch
`t3/restauro-curso-fiel`, base `t3/restauro-layout-fiel` `8a0b0bd5`
(empilhada em limites-lateral → restauro → load → save → plano-pdfs-autorizados;
nenhuma mesclada).

## Fiel: o que `applyCourse(target)` copia e o que a Livre hidrata

### `afterRestore` (`desk/main.cjs:273-279`)

- `:274` `state=sanitizeState(JSON.parse(fs.readFileSync(stateFile,'utf8')))`.
- `:275-277` `restoreConfiguration`, `mergeCourses`, `courseStates` e
  `target=state.courseId===FREE_ID?FREE_ID:(courses.find(c=>c.id===state.courseId)?.id||courses[0]?.id||FREE_ID)`.
- `:278` `pdfDisk.clear();ggbCache.clear();lastPersist='';applyCourse(target);return initialData();`.

### Ramo de matéria — `desk/course-state-host.cjs:148-163` (`applyCourse`)

- `:149` `target===FREE_ID` → `applyFreeCourse()` (abaixo).
- `:150-152` `selected=live.courses.find(c=>c.id===id)`; `live.courseId=selected?id:''`;
  `live.course=selected?.path||''`.
- `:153` `const saved=sanitizeCourseState(courseStates[live.courseId]);`
- `:157` `if(live.courseId)live.session=resumeSession(saved.session,live.courseId);`
- `:158` `const restoredStudy=cleanStudy(saved.sessionStudies?.[live.session]||saved.study);`
- `:159` `const ggbSaved=ggbCache.read(live.courseId)||saved.ggbBase64||'';`
- `:160` `ggbCache.remember(live.courseId,ggbSaved);`
- `:161` `const layout=deskLayout({...saved,theme:live.state.theme});`
- `:162` `live.state={...live.state,pdfs:saved.pdfs||[],materialFolders:saved.materialFolders||{},pdfRotations:saved.pdfRotations||{},referenceVisible:layout.referenceVisible,chatWidth:layout.chatWidth,calcHeight:layout.calcHeight,pdfSplit:layout.pdfSplit,draft:layout.draft,theme:layout.theme,ggbBase64:ggbSaved,study:restoredStudy,studyPlan:saved.studyPlan};`
- `:163` `ggb.resetRestored();`

### Ramo Livre — `desk/free-session-host.cjs:193-197`, `:86-132`, `:95-103`

- `applyFreeCourse` (`:193-197`): `live.courseId=FREE_ID;live.course='';`
  `const record=ensureFreeRecord();hydrateFreeRecord(record);`.
- `ensureFreeRecord` (`:86-102`): lista workspaces não promovidos; escolhe o de
  `live.state.free?.activeId`, senão o de `nativePath === live.state.session`,
  senão o primeiro; garante `nativePath`; sem registro usável cria um novo
  (`createFreeRecord`, `:74-84`).
- `hydrateFreeRecord` (`:104-132`):
  - `:105` `entry=freeEntryOf(record.id)` (`live.state.free.sessions[id]||{}`);
  - `:106` `saved=sanitizeCourseState(entry)`;
  - `:107` `layout=deskLayout({...saved,theme:live.state.theme})`;
  - `:108` `pdfs=(saved.pdfs||[]).slice()`;
  - `:109-111` `key=free:${record.id}`; `materials=availableFreeMaterials(record.materials)`
    (`:49-51`: filtra `fs.existsSync(material.path)`);
  - `:112-113` `remembered=live.state.quadro?.[key]`;
    `quadro=restoreFreeQuadro(record,materials,remembered?undefined:pdfs[0]?.path)`;
  - `:95-102` `restoreFreeQuadro`: lê `remembered=quadro[key]?.open||''`;
    `pieces=[...new Set(listActivities(record.nativePath).reverse().filter(i=>i.pieceCallId).map(i=>i.id))].map(id=>({id}))`;
    `restoreQuadro([...materials,...pieces],remembered,remembered.startsWith('act-')?undefined:readerPath)`;
  - `:114-116` `selected=materials.find(m=>m.id===quadro.open)`;
    se `selected` e `selected.path!==pdfs[0]?.path` → `pdfs[0]={path:selected.path,page:1,zoom:1}`;
    senão, se `!selected && pdfs[0]?.path && !fs.existsSync(pdfs[0].path)` →
    `pdfs[0]={path:'',page:1,zoom:1}`;
  - `:117-125` `live.state={...live.state,pdfs,quadro:{...live.state.quadro,[key]:quadro},pdfRotations:saved.pdfRotations||{},referenceVisible:layout.referenceVisible,chatWidth:layout.chatWidth,calcHeight:layout.calcHeight,pdfSplit:layout.pdfSplit,draft:typeof entry.draft==='string'?entry.draft:(record.draft||''),theme:layout.theme,study:cleanStudy(saved.study||{}),ggbBase64:typeof saved.ggbBase64==='string'?saved.ggbBase64:''}`;
  - `:126-131` `live.state.free={...activeId:record.id,sessions:{...,[record.id]:{...entry,nativePath:record.nativePath||entry.nativePath||'',engine:entry.engine||kind}}}`, `live.freeSessionId=record.id`,
    `live.session=record.nativePath||live.session`, `ggb.resetRestored()`.
- `restoreQuadro` (`desk/src/study/quadro/quadro-state.mjs:32-37`): `tabs` na
  ordem dos materiais/peças; `preferred=(readerPath&&materials.find(m=>m.path===readerPath)?.id)||open`;
  `open=restoreTab(tabs,preferred)` (preferido se estiver em `tabs`, senão a
  última aba ou `''`).

### Tabela campo a campo no estado vivo após o restauro

| Campo | Fiel (arquivo:linha) | Porte agora |
| --- | --- | --- |
| `pdfs` | `course-state-host.cjs:153,162` (matéria); `free-session-host.cjs:108,114-116` (Livre, com troca/limpeza do 1º painel) | `estado-shim.mjs` `aplicarCursoDoRestauroFiel`; `shim-boot.mjs` `aplicarHidratacaoLivre` |
| `materialFolders` | `course-state-host.cjs:153,162` (só matéria; `sanitizeCourseState` normaliza) | `aplicarCursoDoRestauroFiel`; na Livre permanece o do topo saneado |
| `pdfRotations` | `course-state-host.cjs:153,162`; Livre `free-session-host.cjs:119` | `aplicarCursoDoRestauroFiel`; `livreSessoes.hidratar` (sanitizado) |
| `ggbBase64` | `course-state-host.cjs:159-162` (`save` da matéria); Livre `free-session-host.cjs:125` (só entrada) | `aplicarCursoDoRestauroFiel`; `livreSessoes.hidratar` (sanitizado) |
| `study` | `course-state-host.cjs:158,162` (`sessionStudies[live.session]||study` + `cleanStudy`); Livre `free-session-host.cjs:124` (`cleanStudy(saved.study)`) | `aplicarCursoDoRestauroFiel` escolhe a fonte; `construirDadosIniciais` limpa/autoriza (equivalente a `authorizeRestoredStudy`); Livre `aplicarHidratacaoLivre` limpa/autoriza |
| `studyPlan` | `course-state-host.cjs:153,162` (só matéria; Livre não atribui, fica o do topo saneado) | `aplicarCursoDoRestauroFiel`; na Livre permanece o do topo |
| `session` | `course-state-host.cjs:157` (`live.session=resumeSession(saved.session,id)`); Livre `live.state.session` fica o do topo e `live.session=record.nativePath` (`free-session-host.cjs:127-128`) | matéria: `aplicarCursoDoRestauroFiel` copia `saved.session` para `estadoEmMemoria.session` (no porte o campo `session` do estado também é a sessão viva; ver Lacunas); Livre: `data.session` continua o `nativePath` do registro ativo (`livrePayload`) |
| layout (`draft`,`theme`,`referenceVisible`,`chatWidth`,`calcHeight`,`pdfSplit`) | `course-state-host.cjs:161-162`; Livre `free-session-host.cjs:107,118-123` (rascunho cru de `entry.draft`/`record.draft`) | `aplicarCursoDoRestauroFiel` (matéria); `livreSessoes.hidratar` + `aplicarHidratacaoLivre` (Livre) |
| `accent`, `readingSize`, `readingWidth`, `codeSize`, `pdfDark` | do topo cru do `sanitizeState` (`main.cjs:274`); `applyCourse`/`hydrateFreeRecord` não atribuem | preservados crus do topo |
| `quadro` (Livre) | `free-session-host.cjs:95-103,113,118` (`restoreFreeQuadro` + `restoreQuadro`) | `aplicarHidratacaoLivre` reusa `restoreQuadro` fiel, materiais disponíveis e peças com `pieceCallId` |
| `free.activeId/sessions` (Livre) | `free-session-host.cjs:126-131` (entrada ativa com `nativePath`/`engine`) | `livreSessoes.hidratar` + `aplicarHidratacaoLivre` (`brutoEstado()`) |

## O que mudou

- `summa-nativo/tauri/casca-real/estado-shim.mjs`:
  - `sanitizarEstadoCurso` virou export (reuso por `livre-metodos.mjs`).
  - `aplicarLayoutDoRestauroFiel` deu lugar a `aplicarCursoDoRestauroFiel`
    (arquivo com 441 linhas; < 500), que reproduz o ramo de matéria do
    `applyCourse` fiel: sanea `courseStates[id]` pelo mesmo
    `sanitizeEstadoCurso`, escolhe `study` de
    `saved.sessionStudies[sessão] || saved.study`, calcula `deskLayout` sobre
    `{...saved, theme: estado.theme}`, copia `pdfs`, `materialFolders`,
    `pdfRotations`, `ggbBase64`, `studyPlan`, `session` e os seis campos de
    layout; `accent`/leitura ficam os do topo cru.
- `summa-nativo/tauri/casca-real/livre-metodos.mjs`:
  - `hidratar(registro, theme='auto')` agora espelha
    `hydrateFreeRecord` (`free-session-host.cjs:105-107,118-125`): sanea a
    entrada com `sanitizeCourseState`, aplica `normalizarLayoutCarregado`
    (o `deskLayout` do porte) com o tema do topo, usa rascunho cru de
    `entrada.draft`/`registro.draft`, devolve `theme`, `study` e `ggbBase64`
    saneados e atualiza `nativePath`/`engine` da entrada ativa nos layouts.
    Reusa os mesmos saneadores já existentes (sem duplicar).
- `summa-nativo/tauri/casca-real/shim-boot.mjs`:
  - `aplicarHidratacaoLivre` completa o `hydrateFreeRecord`:
    `livreSessoes.hidratar` + `free` vivo (`brutoEstado`), limpeza/autorização
    do `study`, `availableFreeMaterials` via `statExecutor12`
    (`casca_stat_simples`; I/O assíncrono do porte no lugar do `fs.existsSync`
    fiel), peças com `pieceCallId` de
    `obterCartaoB7().lojaAtividades.listar(nativePath)` em ordem reversa,
    `restoreQuadro` fiel (`src/study/quadro/quadro-state.mjs`, sem cópia), e a
    troca/limpeza do primeiro leitor (`selected`/`pdfs[0]`).
  - `recarregarAposRestaurar` usa `livreSessoes.garantirAtivo()` +
    `aplicarHidratacaoLivre(registro)` quando o alvo é `mesa-free`
    (`ensureFreeRecord`/`hydrateFreeRecord`), e
    `aplicarCursoDoRestauroFiel(estadoEmMemoria, alvo)` no ramo de matéria;
    saiu o antigo fallback particular de `ggbBase64` da Livre (a hidratação
    agora copia da entrada ativa como a fiel). O restauro de `free` antes da
    config (`livreSessoes.restaurar`) e `reiniciarConcessoesLeitor` foram
    mantidos.
- `summa-nativo/tauri/scripts/gerar-shim-casca.mjs`:
  - `restoreQuadro` incluído no bloco embutido de `quadro-state.mjs` e o novo
    import `./src/study/quadro/quadro-state.mjs` retirado do bloco do
    `shim-boot` no `casca.html` gerado.
- `summa-nativo/tauri/casca.html`: somente regenerado pelo gerador (2×).
- Testes:
  - novo `summa-nativo/tauri/tests/casca-restauro-curso-fiel.test.mjs` (4 casos
    pelo `desk.backupRestoreApply` real):
    1. matéria com `pdfs`/`session`/`study`/`studyPlan`/`pdfRotations`/
       `materialFolders`/`ggbBase64` diferentes no topo e em
       `courseStates[target]` → estado vivo com os do alvo (`study` escolhido
       de `sessionStudies[sessão-do-alvo]` e cortado em 240 como `cleanStudy`),
       layout/tema da matéria com tema normalizado do topo (alvo `light`/topo
       `dark` → `dark`), `accent`/leitura do topo crus, `mascot`/`appIcon`
       preservados; valores derivados das funções puras da fiel em Node
       (`desk-state-sanitize.cjs`, `state-adapter.cjs`, `study.cjs`);
    2. Livre com registro ativo, material existente + ausente, peças com
       `pieceCallId` (incluindo id repetido e peça de outra conversa) e quadro
       lembrado aberto em material → `pdfs[0]` vira o material aberto
       (`1/1`), `quadro['free:s1']` = `{tabs:['m1','act-aaa','act-bbb'],open:'m1'}`,
       `m2` ausente fica fora do quadro, `study`/`ggbBase64`/rotações/layout
       vêm da entrada ativa, `materialFolders`/`studyPlan` do topo ficam como
       na fiel, `data.workspace`/`data.session` do registro ativo;
    3. Livre sem quadro lembrado, com PDF aberto igual ao material existente →
       `readerPath` escolhe a aba desse material e preserva página/zoom;
    4. Livre com peça aberta no quadro lembrado (não é material) e primeiro PDF
       ausente → `pdfs[0]` vira `{path:'',page:1,zoom:1}`.
  - `tests/casca-restauro-estado-fiel.test.mjs`: fixtures realistas de backup
    (save fiel grava os campos ativos também em `courseStates[target]`) para o
    caso sujo e o caso válido continuarem provando o saneamento do `sanitizeState`
    no estado vivo; comentário do layout sem `courseStates[target]` ajustado.
  - `tests/casca-b11-fatia4.test.mjs`: o fake de invoke do caso Livre ganhou
    `casca_stat_simples` para o material importado existente (necessário agora
    que a hidratação confere disponibilidade como `availableFreeMaterials`);
    nenhuma asserção mudou.

## Vermelho → verde

- **Vermelho antes do produto** (diff de produto revertido temporariamente sem
  stash; log em
  `/private/var/folders/fm/lz1skly97bd4xw55p7hr9ytr0000gn/T/opencode/restauro-curso-vermelho.log`):
  `node --test tests/casca-restauro-curso-fiel.test.mjs` → exit 1;
  `ℹ tests 4`, `ℹ pass 0`, `ℹ fail 4`, `ℹ skipped 0`. Falhas reais: matéria
  devolvia campos do topo (pdfs/studyPlan/session/study) e Livre não hidratava
  quadro/materiais (pdfs vazio/quadro antigo).
- **Verde do novo** (log em
  `/private/var/folders/fm/lz1skly97bd4xw55p7hr9ytr0000gn/T/opencode/restauro-curso-verde1.log`):
  `node --test tests/casca-restauro-curso-fiel.test.mjs` → exit 0;
  `ℹ tests 4`, `ℹ pass 4`, `ℹ fail 0`, `ℹ skipped 0`.
- **Verde fatia + vizinhos** (log em
  `/private/var/folders/fm/lz1skly97bd4xw55p7hr9ytr0000gn/T/opencode/restauro-curso-vizinhos2.log`):
  `casca-restauro-curso-fiel`, `casca-restauro-estado-fiel`,
  `casca-restauro-layout-fiel`, `casca-restaurar-curso`,
  `casca-load-estado-fiel`, `casca-save-estado-fiel`,
  `casca-limites-lateral-fiel`, `casca-b11-fatia4`, `casca-b11-fatia19`,
  `casca-b11-r9-quadro`, `casca-b11-r3-backup`,
  `casca-b11-r3-revisor-fixes`, `tear-estado` → exit 0; `ℹ tests 99`,
  `ℹ pass 99`, `ℹ fail 0`, `ℹ skipped 0`.
- **Diferencial local em Node** (scripts temporários sem commit, só leitura de
  `~/Developer/summa/desk/desk-state-sanitize.cjs`, `state-adapter.cjs`,
  `study.cjs` e `src/study/quadro/quadro-state.mjs`): cenário de matéria e
  cenário Livre do teste novo (material existente em pasta temporária)
  reproduzem os campos esperados: `liveState` da matéria (pdfs/study/studyPlan/
  session/rotations/folders/ggb/layout/acento/leitura) e, na Livre, `layout`,
  `pdfs` (material escolhido vira 1/1), `quadro` (`m1`, `act-aaa`, `act-bbb`),
  `pdfRotations`, `study`, `ggbBase64`, `materialFolders` e `studyPlan` do topo.

## Gates

- `npm test` inteiro em bash (`bash -c 'npm test'`, log final em
  `/private/var/folders/fm/lz1skly97bd4xw55p7hr9ytr0000gn/T/opencode/restauro-curso-npm-test-final.log`):
  exit 0; `ℹ tests 1040`, `ℹ suites 9`, `ℹ pass 1037`, `ℹ fail 0`,
  `ℹ cancelled 0`, `ℹ skipped 3`, `ℹ todo 0`,
  `ℹ duration_ms 42868.252208`.
- `npm run check`: `check: sintaxe ok em 398 arquivos.`
- `npm run verify:fidelidade`: `verify:fidelidade: ok — 673 arquivos conferem
  com desk/src v1.5.3 (nenhum byte divergiu).`
- Gerador 2× (`node scripts/gerar-shim-casca.mjs`, após a última edição de
  código):
  - 1ª passagem: `gerar-shim-casca: CSP
    sha256-cFADOfb261ElNFMpz+v2+WZYXdQmI5Oz21GHw+Hiiws= ->
    sha256-xjWqpksrPjUzd/rVKQZjwtbdlV8m8Uh5lTma+JxAfzw= (3 ocorrências)`.
  - 2ª passagem: `gerar-shim-casca: shim inalterado
    (sha256-xjWqpksrPjUzd/rVKQZjwtbdlV8m8Uh5lTma+JxAfzw=)`.
  - Passagens extras de confirmação: `shim inalterado
    (sha256-xjWqpksrPjUzd/rVKQZjwtbdlV8m8Uh5lTma+JxAfzw=)`.
  - `shasum -a 256 casca.html` =
    `5c85fd82461d4ba3b3b1237803b5847a2fa3947a5e0d29d8fe44ae9c28ceec6b`.
- Rust: não alterado; sem build, sem cargo, sem abrir app/fiel, sem rede, sem
  dados reais do Lucas.

## Progresso datado

- 17/12/2026 03:06 BRT — leitura das regras e da fiel (`main.cjs`,
  `course-state-host.cjs`, `free-session-host.cjs`, `desk-state-sanitize.cjs`,
  `state-adapter.cjs`, `study.cjs`, `quadro-state.mjs`) e do porte (`estado-shim`,
  `livre-metodos`, `shim-boot`, `livre-shim`, `gerar-shim-casca`); `node_modules`
  sincronizado do `fase-1`; teste novo escrito e vermelho rodado (`tests 4`,
  `pass 0`, `fail 4`).
- 17/12/2026 03:06 BRT — implementação em `estado-shim.mjs`,
  `livre-metodos.mjs`, `shim-boot.mjs` e `gerar-shim-casca.mjs`; verde do novo
  (`tests 4`, `pass 4`, `fail 0`), vizinhos ajustados (`tests 99`, `pass 99`,
  `fail 0`), diferencial local em Node, gerador 2×, `check`,
  `verify:fidelidade` e `npm test` inteiro (`tests 1040`, `pass 1037`,
  `fail 0`, `skipped 3`); relatório e commit local (sem push).

## Lacunas / observações

- **`session` na matéria**: a fiel chama `resumeSession(saved.session, id)`
  (`course-state-host.cjs:157`), que pode alocar uma sessão nova quando o
  caminho falta ou é de motor fora da vista; o `live.state.session` fiel não é
  tocado por `applyCourse` (só `live.session`). O porte não tem equivalente de
  `resumeSession` no restauro e usa `estadoEmMemoria.session` como estado e
  sessão viva; a fatia copia `saved.session` (saneada de
  `courseStates[target]`) para esse campo, como pedido. `data.session` de
  matéria segue o comportamento já existente do payload (loja do tutor/`''`
  desligado), sem mudança nesta fatia.
- **`ggbCache.read(id)`**: a fiel lê `runtime/ggb/<id>.b64` depois do
  `ggbCache.clear()` e só então cai em `saved.ggbBase64` (`:159`). O porte não
  tem o cache em disco do GeoGebra nesse ponto; copia o `ggbBase64` saneado da
  matéria/entrada Livre (igual à fiel quando o cache está vazio, como nos
  testes). `ggb.resetRestored()` (`course-state-host.cjs:163` e
  `free-session-host.cjs:131`) não tem equivalente no host GeoGebra do porte e
  não foi chamado.
- **`ensureFreeRecord` do porte**: reusa `livreSessoes.garantirAtivo()`, que
  mantém a DECISÃO f19-D4 (sem `usableNativePath` e sem o fallback fiel por
  `nativePath === live.state.session`; escolhe o ativo/mais recente).
- **`data.workspace.materials`**: a hidratação e o quadro usam os materiais
  disponíveis (`statExecutor12`/`casca_stat_simples`), mas o
  `livreSessoes.payloadAtivo()`/`data.workspace.materials` existente continua
  listando o registro do porte sem o filtro `fs.existsSync` do
  `freeWorkspacePayload` fiel (`free-session-host.cjs:175-183`). O escopo desta
  fatia foi a hidratação do estado (`pdfs`/`quadro`/demais campos), preservando
  o fluxo Livre existente.
- `free` vivo no estado do porte inclui a extensão `workspaces` além de
  `{activeId,sessions}`; `aplicarHidratacaoLivre` atualiza o `free` pelo
  `brutoEstado()` da loja (registros normalizados), como o fluxo Livre já
  fazia nas escritas.
- Nada de build, app/fiel aberto, rede ou dados reais nesta fatia; a única
  leitura fora da worktree além das regras foi `require` somente-leitura dos
  módulos CJS/ESM da fiel para derivar os valores esperados. Disco `/` no fim:
  **35 GiB livres** (35Gi avail). `git status` limpo após o commit local (sem
  push).
