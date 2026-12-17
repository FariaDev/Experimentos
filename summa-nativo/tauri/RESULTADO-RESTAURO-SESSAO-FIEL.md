# Resultado — restauro-sessao-fiel (17/12/2026)

Worktree `/Volumes/Hd 1tb/summa-slices/restauro-curso-fiel`, branch
`t3/restauro-sessao-fiel`, base `t3/restauro-curso-fiel` `466621be`
(cadeia de estado; nada mesclado). Sem subagentes, sem stash, sem push, sem
trailer, sem build, sem app/fiel, sem rede, sem dados reais.

## Fiel: o que o restauro faz com sessão, GeoGebra e materiais

### `afterRestore` (`desk/main.cjs:273-279`)

- `:274` `state = sanitizeState(JSON.parse(fs.readFileSync(stateFile,'utf8')))`.
- `:275-277` `restoreConfiguration`, `mergeCourses`, `courseStates` e o `target`
  da matéria (ou `FREE_ID`).
- `:278` `pdfDisk.clear(); ggbCache.clear(); lastPersist=''; applyCourse(target); return initialData();`.
  O `ggbCache.clear()` (`desk/ggb-cache.cjs:35`) só limpa o mapa em memória
  `written`; o cache em disco continua legível por `ggbCache.read(id)`.

### `applyCourse(id)` — matéria (`desk/course-state-host.cjs:148-163`)

- `:153` `const saved = sanitizeCourseState(courseStates[live.courseId]);`
- `:157` `if(live.courseId) live.session = resumeSession(saved.session, live.courseId);`
  - `desk/tutor-engine-host.cjs:149-153` `resumeSession(file, course)`:
    `if(!file) return newSessionPath(course); const kind = engine(file);
    return visible().includes(kind) && isNative(kind) ? file : newSessionPath(course);`
  - `:79-86` `engine(file)`: nome gerenciado casa
    `MANAGED_DESCRIPTOR_RE = /^(claude|opencode)-[0-9a-f-]{36}\.json$/`
    (`:30`) → motor pelo nome; senão `conversations.conversationEngine(file,{runtime})`.
  - `desk/src/agents/conversations.cjs:394-401` `conversationEngine`: sem uuid
    gerenciado é `pi`; dentro de `runtime/conversations` lê o descritor nativo
    (`claude`/`opencode`); arquivo gerenciado ausente cai em `pi`; existente
    inválido lança. `:53` `NATIVE_ENGINES = ['claude','opencode']`.
  - `desk/tutor-engine-host.cjs:127` `visible()` →
    `desk/visible-engines.cjs:16-18` devolve sempre `['opencode']`;
    `:32` `isNative = kind => conversations.NATIVE_ENGINES.includes(kind)`.
    Assim sessão válida = opencode visível/nativo; `!file`, Pi antigo, Claude
    fora da vista ou nome gerenciado ausente → `newSessionPath(course)`.
  - `:142-145` `newSessionPath(course, chosen=defaultEngine(), extra={})`:
    escolhe o motor visível/default (`opencode`) e chama
    `conversations.createNativeConversation({runtime, courseId: course, engine: pick, ...})`
    (`conversations.cjs:230-...`), que grava um descritor novo
    `opencode-<uuid>.json` sem tocar nas sessões antigas.
- `:158` `const restoredStudy = cleanStudy(saved.sessionStudies?.[live.session] || saved.study);`
  — usa a sessão NOVA (já resolvida na linha `:157`).
- `:159` `const ggbSaved = ggbCache.read(live.courseId) || saved.ggbBase64 || '';`
  - `desk/ggb-cache.cjs:28-34` `read(id)` lê `runtime/ggb/<id>.b64`, faz
    `trim()` e só aceita base64 de até `MAX_GGB_CHARS = 400000` (`:10`);
    `:21-27` `persist` grava o mesmo arquivo; `:35` `remember(id, value)` só
    anota em `written`.
- `:160` `ggbCache.remember(live.courseId, ggbSaved);`
- `:162` `live.state = {..., ggbBase64: ggbSaved, study: restoredStudy, ...}`.
- `:163` `ggb.resetRestored();`
  - `desk/geogebra-host.cjs:493-495`: `resetRestored(){ ggbRestored=false;
    restoreEpoch+=1; liveSnapshot=null; board.reset(); ... }` — a próxima
    abertura do quadro reaplica o snapshot da matéria nova (não pula pela
    época já restaurada), descarta o snapshot vivo de outra matéria e reseta os
    marcadores do quadro guardado.
- `:131-132` (`free-session-host.cjs`) `hydrateFreeRecord` também chama
  `ggb.resetRestored()` no fim do ramo Livre.

### `freeWorkspacePayload(record)` (`desk/free-session-host.cjs:174-180`)

- `:176` `const workspace = free.workspacePayload(record);`
  (`free-workspaces.cjs:73-86`: `materials` com `{id,name,path,kind}`).
- `:177` `return {...workspace, materials: availableFreeMaterials(workspace.materials), quadroOpen: ...};`
- `:22-24` `availableFreeMaterials(materials)` =
  `materials.filter(material => fs.existsSync(material.path))`.
- Usado em `initialData` (`desk/course-state-host.cjs:227-235`): em Livre a
  `library` é `(freeWorkspace?.materials || []).map(({name,path}) => ({name,path}))`
  — só materiais existentes entram no `workspace` e na biblioteca do payload.
- `desk/free-session-host.cjs:109-116` usa a mesma lista filtrada no
  `restoreFreeQuadro` e na troca/limpeza do primeiro leitor.

## O que mudou no porte

- `summa-nativo/tauri/casca-real/estado-shim.mjs`:
  - `aplicarCursoDoRestauroFiel(estadoBruto, idAlvo, sessaoResolvida)` aceita o
    retorno do equivalente de `resumeSession` e escolhe
    `saved.sessionStudies[sessaoResolvida] || saved.study` (linha `:158` fiel
    usa a sessão já resolvida). Sem o 3º argumento vale `saved.session`
    (chamada das fatias anteriores preservada).
- `summa-nativo/tauri/casca-real/shim-boot.mjs`:
  - Sessão da matéria no restauro: novos helpers
    `resolverSessaoDoRestauroFiel`, `novaSessaoDaLojaTutor` e
    `descritorSessaoTutorDaLoja`, reusando a loja do tutor
    (`lerLojaTutorRetomada`/`gravarLojaTutorRetomada`), `trocarSessaoAtual` e
    `rotuloDataHoraTutor`. Caminho salvo que existe na loja com motor visível
    (`opencode`) é retomado (vira `current` e sessão viva, `sessaoAtualVar`);
    caminho ausente/desconhecido/vazio ou engine fora da vista (`pi`/`claude`)
    ganha entrada nova `tutor/ses_local_N` (id `ses_local_N`, engine
    `opencode`, rótulo data/hora) sem apagar nem reescrever as antigas. O
    `recarregarAposRestaurar` resolve a sessão salva de
    `courseStates[alvo]` antes de aplicar o curso.
  - `comMetaTutorB6` passa a devolver `sessaoAtualVar.path` quando definido
    (fallback `DESCRITOR_TUTOR`), então o payload de matéria com tutor ligado
    também entrega a sessão resolvida; `popularSessoesDesligado` procura
    `loja.current` por `path` ou `id` (corrige o payload desligado com mais de
    uma sessão na loja: antes caía sempre em `sessions[0].path`).
  - GeoGebra no restauro: o shim chama `resetarGgbRestored` (o
    `resetRestored` de `ggb-quadro.mjs`, retirado do spread do `deskReal` como
    o `quadroGuardado`) depois de `aplicarCursoDoRestauroFiel` (matéria) e de
    `aplicarHidratacaoLivre` (Livre), nas linhas equivalentes a
    `course-state-host.cjs:163` e `free-session-host.cjs:131`.
  - Materiais da Livre: `materiaisLivresDisponiveis` (stat por
    `statExecutor12`/`casca_stat_simples`, mesmo teste de existência do
    `fs.existsSync` fiel) e `payloadLivreComMateriaisDisponiveis` filtram o
    payload nos três caminhos: `livrePayload` (agora assíncrono no deps do
    `config-metodos`), `dadosIniciais` (agora assíncrono, usado no legado e no
    fallback do init) e `aplicarHidratacaoLivre` (reusa o helper no lugar do
    laço próprio). `reiniciarConcessoesLeitor` agora é assíncrono e usa a
    mesma lista disponível para a biblioteca da Livre (chamadas passaram a
    `await`). `config-metodos.mjs` faz `await deps.livrePayload()` (compatível
    com fakes síncronos).
- `summa-nativo/tauri/casca-real/ggb-quadro.mjs`:
  - novo método `resetRestored()` no objeto da fábrica: zera
    `restauradoNaEpoca` e `snapshotVivo`, chama `quadroGuardado.resetar()`,
    avança `epoca` e loga `REAL desk.ggbResetRestored` — espelho de
    `geogebra-host.cjs:493`.
  - `ggbShow` com quadro já pronto e `!restauradoNaEpoca` aguarda
    `aposPronto()` antes de seguir, então a abertura após o restauro reaplica o
    snapshot novo sem recarregar o documento.
- `summa-nativo/tauri/casca.html`: regenerado pelo gerador (2×, abaixo).
- Testes:
  - novo `summa-nativo/tauri/tests/casca-restauro-sessao-fiel.test.mjs`
    (5 casos comportamentais pelo `desk.backupRestoreApply` real e pelo host
    GeoGebra real):
    1. matéria com sessão salva cujo caminho não existe (e `sessionStudies` da
       sessão antiga) → nova `tutor/ses_local_2`, `data.state.session` e
       `data.session` novos, `study` cai no `saved.study` (prova a ordem
       `:157`→`:158`), loja do tutor com `current=ses_local_2` e a sessão
       antiga intacta;
    2. matéria com sessão salva válida `tutor/ses_valida` na loja (havendo
       outra ativa e topo com outra sessão) → retomada: `session` e
       `data.session` = `tutor/ses_valida`, `current=ses_valida`, nenhuma
       sessão nova, `study` de `sessionStudies[tutor/ses_valida]`;
    3. matéria com sessão salva de motor fora da vista (`pi`) → nova
       `tutor/ses_local_2` e a entrada Pi preservada;
    4. Livre com materiais existente + ausente → `data.workspace.materials` e
       `data.library` só com o existente (o `casca_stat_simples` fake responde
       apenas o caminho existente);
    5. `criarMetodosGgbQuadro` com página fake: restaura o snapshot antigo na
       primeira abertura, não repete em `ggbShow` já pronto, e após
       `resetRestored()` + `ggbShow` reaplica o snapshot novo (`restaurados =
       ['QUJD','Tk9WTw==']`).
  - `tests/casca-restauro-curso-fiel.test.mjs`: helper com loja do tutor e o
    cenário de matéria passou a usar sessão válida `tutor/ses_alvo` na loja
    (continua provando `study` de `sessionStudies[session]` e os demais campos
    de `courseStates[target]`).
  - `tests/casca-restauro-estado-fiel.test.mjs`: helper com loja do tutor
    opcional; caso sujo (session 42 → `""`) espera a nova `tutor/ses_local_1`;
    caso válido usa `tutor/ses_ok` com a entrada correspondente na loja.
  - `tests/casca-b11-biblioteca-restante.test.mjs`: o fake de invoke ganhou
    `casca_stat_simples` para os materiais gravados no teste (nenhuma asserção
    mudou). `tests/casca-b11-fatia4.test.mjs` já tinha o handler.

## Vermelho → verde

- **Vermelho antes do produto** (log em
  `/private/var/folders/fm/lz1skly97bd4xw55p7hr9ytr0000gn/T/opencode/restauro-sessao-vermelho.log`):
  `node --test tests/casca-restauro-sessao-fiel.test.mjs` → exit 1;
  `ℹ tests 5`, `ℹ pass 0`, `ℹ fail 5`, `ℹ skipped 0`. Falhas reais:
  sessão inexistente ficava `'/sintetico/sessoes/pi-sumiu.jsonl'` (não ganhava
  `tutor/ses_local_2`); sessão válida não trocava a loja (`data.session` ficava
  `'tutor/ses_antiga'`); engine `pi` era mantido (`'tutor/ses_pi'`); payload
  Livre continha o material ausente `m2`; `metodos.resetRestored` não existia.
- **Verde do novo** (log em
  `/private/var/folders/fm/lz1skly97bd4xw55p7hr9ytr0000gn/T/opencode/restauro-sessao-verde1.log`):
  `node --test tests/casca-restauro-sessao-fiel.test.mjs` → exit 0;
  `ℹ tests 5`, `ℹ pass 5`, `ℹ fail 0`, `ℹ skipped 0`.
- **Verde fatia + vizinhos** (log em
  `/private/var/folders/fm/lz1skly97bd4xw55p7hr9ytr0000gn/T/opencode/restauro-sessao-vizinhos1.log`):
  `casca-restauro-sessao-fiel`, `casca-restauro-curso-fiel`,
  `casca-restauro-estado-fiel`, `casca-restauro-layout-fiel`,
  `casca-restaurar-curso`, `casca-b11-fatia4`,
  `casca-b11-biblioteca-restante`, `casca-b11-fatia19`, `casca-ggb`,
  `casca-config`, `casca-boot-catalogo`, `casca-r12-followup`,
  `casca-tutor` → exit 0; `ℹ tests 143`, `ℹ pass 143`, `ℹ fail 0`,
  `ℹ skipped 0`, `ℹ duration_ms 62072.266916`.

## Gates (árvore final)

- `npm test` inteiro em bash
  (log `/private/var/folders/fm/lz1skly97bd4xw55p7hr9ytr0000gn/T/opencode/restauro-sessao-npm-test-final2.log`):
  exit 0; `ℹ tests 1045`, `ℹ suites 9`, `ℹ pass 1042`, `ℹ fail 0`,
  `ℹ cancelled 0`, `ℹ skipped 3`, `ℹ todo 0`,
  `ℹ duration_ms 40036.675833`.
- `npm run check`
  (log `/private/var/folders/fm/lz1skly97bd4xw55p7hr9ytr0000gn/T/opencode/restauro-sessao-check-final.log`):
  `check: sintaxe ok em 399 arquivos.`
- `npm run verify:fidelidade`
  (log `/private/var/folders/fm/lz1skly97bd4xw55p7hr9ytr0000gn/T/opencode/restauro-sessao-fidelidade-final.log`):
  `verify:fidelidade: ok — 673 arquivos conferem com desk/src v1.5.3 (nenhum byte divergiu).`
- Gerador 2× após a última edição de código
  (`node scripts/gerar-shim-casca.mjs`; logs
  `/private/var/folders/fm/lz1skly97bd4xw55p7hr9ytr0000gn/T/opencode/restauro-sessao-gerador1-final.log`
  e `...-gerador2-final.log`):
  - 1ª passagem: `gerar-shim-casca: CSP
    sha256-dVTF6k1rfNGgr8vIvw4VW9It79HTs/N6a3mIYzYRFG0= ->
    sha256-X7Gelu3KYD1L6D7+lqTG+P+eOhHR+GpysrraDqUG4LI= (3 ocorrências)`.
  - 2ª passagem: `gerar-shim-casca: shim inalterado
    (sha256-X7Gelu3KYD1L6D7+lqTG+P+eOhHR+GpysrraDqUG4LI=)`.
  - `shasum -a 256 casca.html` =
    `e23d7e4940bb2f957bd7a23692d5b61e460e18789fba7b3e776129034669e783`.
- Rust: não alterado; sem build, sem cargo, sem abrir app/fiel, sem rede, sem
  dados reais do Lucas. (O Mac estava com compilação de outro thread no HD; os
  gates rodaram mesmo assim, só mais lentos no início.)

## Lacunas / observações

- **`ggbCache.read(id)` / cache em disco por matéria**: o porte não tem
  equivalente do `ggbCache` (`runtime/ggb/<id>.b64`): não há comandos Rust nem
  escrita por matéria; o estado do porte guarda um `ggbBase64` no topo (ou em
  `free.sessions[id]` na Livre) e o restauro de matéria usa
  `courseStates[target].ggbBase64` (`:159` fiel sem o `|| ggbCache.read(id)`).
  Enquanto o cache não existe, o resultado é o mesmo da fiel com cache vazio
  (os testes usam `courseStates[target].ggbBase64`). Consequência real: um
  backup antigo da fiel cuja construção da matéria esteja só em
  `runtime/ggb/<id>.b64` não recupera o desenho no restauro; e um backup
  gerado pelo próprio porte (que grava `ggbBase64` no topo, não em
  `courseStates[target]`) também não o recupera pela linha fiel. Plano
  (fora desta fatia, ~100–150 linhas Rust+JS): comandos confinados
  `casca_ggb_cache_ler/gravar/apagar` em `<casca>/ggb/<courseId>.b64` com a
  mesma validação do `ggb-cache.cjs:28-34` (`trim`, base64, teto 400000) e
  escrita no save/snapshot da matéria; então o restauro faz
  `ggbCache.read(target) || saved.ggbBase64 || ''` + `remember`, e o
  `clear()` só limpa memória como na fiel. Até lá, `ggbCache.remember` não tem
  equivalente e não foi chamado.
- **`ggb.resetRestored()`**: portado no host GeoGebra do porte
  (`ggb-quadro.mjs` `resetRestored` + `ggbShow` reaplicando `aposPronto`);
  chamado só no restauro (matéria e Livre), como pedido — os outros caminhos
  que a fiel chama `resetRestored` (`applyCourse` na troca normal de matéria,
  `hydrateFreeRecord` na troca de sessão Livre, promoção) continuam sem o
  reset (fora do escopo desta fatia).
- **Sessão da matéria no porte**: a loja do tutor (`tutor-sessoes.json`) é a
  fonte de sessões; sessão válida é entrada da loja com `engine` `opencode`
  (a vista do porte é fixa em `opencode`), não um descritor em disco como na
  fiel. A alocação nova é local (`ses_local_N`/`tutor/ses_local_N`) e não
  sobe servidor na hora do restauro (a fiel também só grava descritor em
  `createNativeConversation`); com `tutorReal`, o connect seguinte faz o
  `POST /api/session {id: ses_local_N}` como a retomada legada já faz. Sessões
  legadas em `<casca>/conversations/` não são adotadas no restauro (ficam
  somente leitura na biblioteca, como antes); `ensureFreeRecord` do ramo Livre
  segue a DECISÃO f19-D4 (sem `usableNativePath`, escolhe ativo/mais recente),
  não alterada nesta fatia.
- **`data.session` da matéria**: com tutor desligado vem da loja via
  `popularSessoesDesligado` (corrigido para achar `current` por id ou path);
  com tutor ligado `comMetaTutorB6` agora usa `sessaoAtualVar.path` quando
  definido, senão o descritor inicial (`DESCRITOR_TUTOR`, mantendo o init
  antigo). `getConfig` continua com o `session` fixo da B.3 (não tocado).
- **`reiniciarConcessoesLeitor` assíncrono**: a filtragem de existência da
  biblioteca Livre passa pelo `casca_stat_simples`; em produção é um invoke a
  mais por material no reset do leitor, e os testes que chamam `init`/
  `switchCourse` continuam aguardando a Promise normalmente. `dadosIniciais`
  virou assíncrono (chamado só por `dadosLegadosB1` e pelo fallback do init,
  ambos já assíncronos).

## Progresso datado

- 17/12/2026 03:20 BRT — leitura das regras e da fiel (`main.cjs`,
  `course-state-host.cjs`, `tutor-engine-host.cjs`, `conversations.cjs`,
  `visible-engines.cjs`, `ggb-cache.cjs`, `geogebra-host.cjs`,
  `free-session-host.cjs`, `free-workspaces.cjs`) e do porte (`estado-shim`,
  `shim-boot`, `config-metodos`, `ggb-quadro`, `livre-metodos`); teste novo
  escrito e vermelho rodado (`tests 5`, `pass 0`, `fail 5`).
- 17/12/2026 03:35 BRT — implementação em `estado-shim.mjs`,
  `shim-boot.mjs`, `config-metodos.mjs` e `ggb-quadro.mjs`; testes vizinhos
  ajustados; verde do novo (`tests 5`, `pass 5`), vizinhos (`tests 143`,
  `pass 143`, `fail 0`), gerador 2×, `check`, `verify:fidelidade`; árvore
  final com `npm test` (`tests 1045`, `pass 1042`, `fail 0`, `skipped 3`),
  relatório e commit local (sem push). Disco `/` no fim: **33 GiB livres**
  (33Gi avail).
