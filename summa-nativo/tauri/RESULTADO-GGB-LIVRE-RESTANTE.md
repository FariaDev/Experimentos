# Resultado — ggb-livre-restante (17/12/2026)

Worktree `/Volumes/Hd 1tb/summa-slices/restauro-curso-fiel`, branch
`t3/ggb-livre-restante` criado de `93ffd471` (`t3/ggb-persistir-livre`), sem
mesclar. Sem subagentes, sem stash, sem push, sem trailer, sem build, sem
app/fiel, sem rede, sem dados reais. `casca-real/src`, `ESTADO.md`,
`PARIDADE.md`, `scripts/semente-*`, `scripts/guarda-sementes*`,
`scripts/estado-travado/` e `testes-janela/` intocados. `node_modules` segue
como estava (sem `npm install`/`ci`); `package.json`/lock intocados. Fiel só
leitura em `~/Developer/summa/desk`. Rust não mudou; `cargo test` não rodado.

## Linhas da fiel × porte anterior

### 1. `free-rename`

- **Fiel** `desk/free-host.cjs:102-112`: `freeMutate('rename')` confere
  sessão Livre, `free.renameWorkspace(runtime, record.id, title)` (`:108`) e
  `persist()` (`:109`). Como está dentro de `freeMutate`
  (`desk/desk-guards-host.cjs:34-38`), o `persist()` só marca
  `deferredPersist` (`desk/course-state-host.cjs:83`); `endFreeMutation`
  (`desk-guards-host.cjs:29-33`) roda o `persist()` no fim: no ramo Livre
  (`course-state-host.cjs:84-87`) chama `persistFreeSession()`
  (`desk/free-session-host.cjs:135-156`), que regrava rascunho/caminho no
  registro, refaz `quadro[free:<id>]` com `restoreFreeQuadro` (`:95-103`,
  materiais disponíveis + peças em ordem reversa + `restoreQuadro`) e grava o
  layout da sessão em `live.state.free.sessions[<id>]`; depois grava o desk.
- **Porte anterior** `casca-real/shim-boot.mjs:5035-5038` chamava
  `livreSessoes.renomear` (`casca-real/livre-metodos.mjs:464-474`), que só
  gravava o título/rev na loja livre (`gravarEstado`), sem refazer o quadro
  nem atualizar o layout da sessão.

### 2. `rememberPdfModel`

- **Fiel** `desk/course-state-host.cjs:200-213`: `pdfModelKey()` (`:203`,
  `free:<freeSessionId>` na Livre, `course:<courseId>` na matéria),
  `lastPdfModel()` (`:204`), `rememberPdfModel({model,options})` (`:206-213`)
  ignora modelo desconhecido (`materialModel.isKnownModel`), normaliza id e
  opções, tira e repõe a chave em `live.state.pdfModels` e chama `persist()`
  (`:212`). `initialData()` devolve `pdfModel: lastPdfModel()` (`:254`).
  Chamadores: `free-host.cjs:74` (`free-save-material`) e `:89`
  (`course-save-material`).
- **Porte anterior** `shim-boot.mjs:2259-2262` gravava um `pdfModel` singular
  no topo do estado, sem validar/normalizar e com `gravarEstadoImediato19()`
  (sem o `persist()` da Livre); `config-metodos.mjs:289` devolvia sempre
  `pdfModel: null`; `livre-materiais.mjs:315,359` só chamavam
  `deps.lembrarModeloPdf`.

### 3. Promoção Livre → matéria

- **Fiel** `desk/free-host.cjs:113-133` envolve `runFreePromotion` em
  `freeMutate('promote')`. `desk/free-promotion-host.cjs:74-173`: monta o
  `courseState` a partir do layout da Livre (`freeEntryOf`, `:87-88`) e do
  estado vivo (`:89-119`), mapeando `pdfs`/`pdfRotations` para os caminhos
  novos (`:82-101`), com `sessions`, `sessionStudies`, `study`, `draft`,
  layout e `ggbBase64`; prepara palco/diário, grava config + desk snapshot
  (`deskSnapshotForCourse`, `:139`) e faz commit do store; depois adota
  (`:155-168`): atualiza config/cursos/`courseStates[courseId]`, chama
  `applyCourse(courseId)` (`:166`, `course-state-host.cjs:148-164`:
  `sanitizeCourseState`, `resumeSession`, `sessionStudies[session] ||
  study`, `ggbCache.read || saved.ggbBase64`, `deskLayout` no `live.state`,
  `ggb.resetRestored`), `ggbCache.persist(courseId,
  courseState.ggbBase64)` (`:167`) e `persist()` (`:168`). Esse `persist()`
  fica adiado pelo `freeMutate('promote')` e, no `endFreeMutation`, já com
  `live.courseId` na matéria nova, cai no ramo de curso
  (`course-state-host.cjs:88-95`): grava `courseStates[<novo>]` com layout,
  `sessionStudies`, `sessionLayouts`, `sessions`, `ggbCache.persist` e desk.
- **Porte anterior** `casca-real/livre-materiais.mjs:426-508` pegava o
  `courseState` de `desk0.courseStates[desk0.courseId]` (na Livre, vazio em
  vez do layout/estado vivo), `aplicarConfigEDeskPromocao` não aplicava o
  layout do `courseState` no topo do desk e `adotarPromocao`
  (`shim-boot.mjs:2308-2322`) só trocava `courseId`/`courseStates` e gravava
  `gravarEstadoImediato19()` dentro da mutação, sem aplicar o `courseState`
  ao estado vivo, sem `ggbCache.persist` explícito e sem o persist adiado.

### 4. `quadro-open-from-course`

- **Fiel** `desk/quadro-open-host.cjs:159-178`: dentro de `withHostNav`,
  lê a peça da matéria, `persist()` antes de sair (`:169`, ainda no ramo de
  curso de `course-state-host.cjs:88-95`), troca para a Livre, hidrata ou cria
  a sessão Livre (`:171`), publica/carrega a cópia (`:172-173`), `selectCopy`
  (`:151-157`: `linked` + `quadro[free:<id>]` com a aba da cópia aberta) e
  `persist()` (`:175`, agora no ramo Livre → `persistFreeSession` refaz o
  quadro com `restoreFreeQuadro` e grava o layout).
- **Porte anterior** `casca-real/quadro-abrir-shim.mjs:244-262` chamava
  `deps.persistir` = `gravarEstadoImediato19` (`shim-boot.mjs:2392`) nas
  duas pontas, `quadro.gravar` persistia na hora (`:2399-2402`) e
  `vincularSessao` persistia na hora (`livre-metodos.mjs:421-427`); o
  `persist()` final não refazia o quadro nem gravava o layout da Livre. Usava
  `comMutacao('quadro-open')` no lugar de `withHostNav`.

### 5. Persist adiado

- **Fiel** `desk/desk-guards-host.cjs:23-38`: `persist(force=false)` em
  `course-state-host.cjs:82-84` só marca `deferredPersist` quando
  `freeMutation` está ativo; `endFreeMutation` (`desk-guards-host.cjs:29-33`)
  limpa a flag, chama `persist()` em `try/catch` (falha loga
  `persist adiado falhou` e não derruba a operação) e só então libera
  `releaseFreeMutation`. Em `free-save-material` (`free-host.cjs:74-80`), o
  `persist()` adiado roda antes de o handler devolver `initialData()`.
- **Porte anterior** `casca-real/livre-metodos.mjs:179-190`: `comMutacao`
  limpava o rótulo e acordava os esperadores sem persist adiado; os
  caminhos chamados dentro da mutação (`aoMaterialLivreGerado`,
  `lembrarModeloPdf`, `adotarPromocao`) gravavam estado imediatamente, e uma
  falha nessa gravação rejeitava a operação. `salvarMaterial` devolvia
  `data` dentro do callback (antes do fim da mutação).

## O que mudou

- **`casca-real/livre-metodos.mjs`**:
  - `comMutacao` (`:180-199`) chama `deps.aoEncerrarMutacao` antes de acordar
    `esperasMutacao` (como `endFreeMutation`), com `try/finally` para nunca
    deixar esperadores presos.
  - `comNavegacao` (`:206-216`) espelha `withHostNav` (recusa mutação/nav
    concorrente, não adia persist); `navEmCurso` também faz
    `esperarMutacao()` esperar a navegação acabar.
  - `vincularSessao(..., persistirAgora = true)` (`:447-455`) permite ao
    `quadro-open` só mutar `linked` em memória até o persist final.
  - `renomear` (`:484-502`) chama `deps.aoRenomearSessao` dentro da mutação
    depois de gravar o título, reproduzindo o `persist()` adiado do fiel.
- **`casca-real/shim-boot.mjs`**:
  - `persistirMesa(force)` (`:2604-2612`): equivalente do `persist()` fiel —
    durante mutação Livre só marca `persistirAdiadoLivre`; na Livre chama
    `persistirSessaoLivre()` (reusa `atualizarSessaoLivre`/
    `refazerQuadroLivre`); na matéria chama `persistirCursoDaMesa()`
    (`:2563-2601`, ramo de curso com `courseStates`, `sessionStudies`,
    `sessionLayouts` via `capturarLayoutSessaoCurso` `:2547-2561`, `ggbCache`
    e desk).
  - `encerrarMutacaoLivre()` (`:2615-2625`): hook `aoEncerrarMutacao`
    (`:2150`), executa o persist adiado uma vez e loga falha em
    `registrarChamada('free', 'persist adiado falhou: ...')` sem lançar.
  - `focarEPersistirMaterialLivre` (`:2630-2633`) usa `persistirMesa()`.
  - `freeRename` usa o hook `aoRenomearSessao` (`:2151`); `salvarMaterial`
    (`livre-materiais.mjs:277-324`) passou a devolver `data` depois de
    `comMutacao` (fiel `free-host.cjs:77-80`).
  - `rememberPdfModel` (`:2266-2283`): valida/normaliza com
    `isKnownModel/modelId/normalizeOptions/sanitizeMemory` (importados de
    `src/materials/model.mjs` no shim e expostos no escopo do gerador),
    grava `pdfModels[<chave>]` (`chaveModeloPdf` `:2534-2538`,
    `ultimoModeloPdf` `:2541-2544`) e chama `persistirMesa()`. O antigo
    `pdfModel` singular sumiu. `desk.save` preserva `pdfModels` do host
    (`:4789`); `dadosIniciais` legado (`:643`) e
    `config-metodos.mjs:221-226,298` devolvem `pdfModel` pelo
    `lastPdfModel` fiel.
  - Promoção: deps `lerEstadoLivrePromocao`/`limparEstudoPromocao`/
    `previaSessaoPromocao` (`:2289-2301`); `adotarPromocao` (`:2339-2357`)
    sanitiza o `courseState`, aplica o layout/estudo/ggb via
    `aplicarCursoDoRestauroFiel`, grava `courseStates[novo]`, chama
    `ggbCache.persist` e `persistirMesa()` (adiado pelo `promote`).
  - `quadro-open`: `obterAbridorQuadro9` (`:2425-2441`) passa
    `comNavegacao`, `persistir: () => persistirMesa()`, `vincularSessao(...,
    false)` e `quadro.gravar` só em memória; o persist final refaz quadro e
    layout.
- **`casca-real/livre-materiais.mjs`**:
  - `construirEstadoCursoPromocao` (`:422-462`): `courseState` fiel da Livre
    (layout + estado vivo + mapa de materiais/paths/rotações, `sessions`,
    `sessionStudies`, `study` limpo por `conjuntoXopp.limparEstudo` via dep,
    `draft`, layout, `ggbBase64`). `promover` monta `materialMap`
    (`:525-529`) e usa o `courseState` no diário/snapshot/adoção (`:538`).
  - `aplicarConfigEDeskPromocao` (`:384-414`) grava o desk snapshot com o
    layout do `courseState` novo (como `deskSnapshotForCourse`).
  - `salvarMaterial` (`:277-324`) devolve `data` após a mutação.
- **`casca-real/quadro-abrir-shim.mjs:244-265`**: usa
  `deps.livre.comNavegacao` quando existe (fallback `comMutacao` para os
  testes unitários antigos).
- **`scripts/gerar-shim-casca.mjs`**: `src/materials/model.mjs` passa a
  expor `isKnownModel/modelId/normalizeOptions/sanitizeMemory` no escopo
  embutido e o import é removido do bloco clássico.
- **`tests/casca-b11-d2d3.test.mjs:142,151`**: fake do plano de promoção
  corrigido para o campo `materials` (nome do `PlanoPromocao` no Rust/fiel;
  estava `materiais` e não era exercitado antes).
- **`tests/casca-ggb-livre-restante.test.mjs`** (novo, 379 linhas): 5 testes
  comportamentais no shim real em Node com invoke fake e estado/atividades
  sintéticos, um por caminho:
  1. `freeRename`: título/rev, quadro refeito com atividade nova e layout
     `quadroOpen`;
  2. `rememberPdfModel` via `freeSaveMaterial`: `pdfModels['free:s1']`
     normalizado, `data.pdfModel`, modelo desconhecido não sobrescreve;
  3. `freePromote`: `courseState` com `pdfs`/rotações remapeados, estudo,
     rascunho, sessão, ggb, cache, config e desk persistidos;
  4. `quadroOpenFromCourse`: persiste `courseStates['curso-b1']` ao sair,
     refaz `quadro['free:s1']` com material + peças e grava layout
     (`quadroOpen`, `linked`, campos normalizados);
  5. persist adiado: `freeSaveMaterial` com falha na 2ª gravação resolve
     `saved: true` e tentou a gravação adiada no fim da mutação.
- **`casca.html`** regenerado 2× pelo gerador oficial. 1ª:
  `gerar-shim-casca: CSP sha256-N8JBgV6VfjiLyTpCC1PS01x5wzAFTvNJPq4KkTQZkkA= ->
  sha256-rvXo6C9X0HMtxHGRqwguh050I7GsvcJVxdMfjr+9rh4= (3 ocorrências)`; 2ª:
  `gerar-shim-casca: shim inalterado
  (sha256-rvXo6C9X0HMtxHGRqwguh050I7GsvcJVxdMfjr+9rh4=)`. Arquivo
  `sha256 cb864d6d7be5ab3404be3342dc42c30de1de12d70d4fd83df53c3365f03aeeb5`.

## Vermelho / verde

Logs em `/private/var/folders/fm/lz1skly97bd4xw55p7hr9ytr0000gn/T/opencode/`:

- **Vermelho** (`ggb-livre-restante-vermelho.log`, 17/12 07:52, shim do
  HEAD `93ffd471` com os testes finais): exit 1; `ℹ tests 5`, `ℹ pass 0`,
  `ℹ fail 5`, `ℹ cancelled 0`, `ℹ skipped 0`, `duration_ms 878.180916`.
  Falhas reais: rename sem quadro/layout; `pdfModel` `null` e `pdfModels`
  ausente; promoção com `pdfs` ainda em `/sintetico/free/s1/...` em vez do
  caminho novo; `quadroOpen` do layout `undefined`; `freeSaveMaterial`
  rejeitando com `gravação recusada (sintético)` na gravação imediata.
- **Verde** (`ggb-livre-restante-verde.log`, 17/12 07:58): exit 0;
  `ℹ tests 5`, `ℹ pass 5`, `ℹ fail 0`, `ℹ cancelled 0`, `ℹ skipped 0`,
  `ℹ todo 0`, `duration_ms 253.087709`.
- **Relacionados** (`ggb-livre-restante-relacionados2.log`):
  `casca-ggb*`, `casca-save-estado-fiel`, `casca-b11-r9-quadro`,
  `casca-b11-d2d3`, `casca-b11-fatia19`, `casca-notas-args`,
  `casca-r12-followup`, `casca-load-estado-fiel`,
  `casca-restauro-estado-fiel`: exit 0; `ℹ tests 150`, `ℹ pass 150`,
  `ℹ fail 0`.

## Gates

- **`npm test` inteiro em bash** (`ggb-livre-restante-npm-test.log`,
  17/12 08:00): exit 0; `ℹ tests 1077`, `ℹ suites 9`, `ℹ pass 1074`,
  `ℹ fail 0`, `ℹ cancelled 0`, `ℹ skipped 3`, `ℹ todo 0`,
  `duration_ms 41775.954791` (1072 anteriores + 5 novos).
- **`npm run check`** (`ggb-livre-restante-check.log`): exit 0;
  `check: sintaxe ok em 409 arquivos.` (408 anteriores + 1 teste novo).
- **`npm run verify:fidelidade`** (`ggb-livre-restante-fidelidade.log`):
  exit 0; `verify:fidelidade: ok — 673 arquivos conferem com desk/src v1.5.3
  (nenhum byte divergiu).`
- **Gerador 2×** (`ggb-livre-restante-gerador1.log` e `…-gerador2.log`):
  saídas acima, exit 0 em ambas.
- **`git diff --check`**: exit 0. Rust não mudou; `cargo test` não rodado.
  Disco `/` ao fim: `df -k /` 23.979.916 KiB livres (~22,9 GiB); `uptime`
  com carga 1 min 2,26. Nenhum diretório temporário criado pelos testes.

## Lacunas / observações

- **Sem app/fiel/build/rede por regra**: a prova é o `shim-boot` real em
  Node com invoke fake e estado/atividades sintéticos; WKWebView, applet
  GeoGebra real, diálogo nativo e o app da fiel não foram exercitados.
- **Promoção**: o ramo de curso do `persist()` fiel foi portado com
  `capturarLayoutSessaoCurso` próprio (o `chatState.capture` fiel é CJS em
  `casca-real/src/study-data/chat-state.cjs`, não importável pelo shim
  clássico) e `sessions` aproxima o `courseSessions()` fiel sem o
  `fs.existsSync`/`sessionInfo`/`previewFile` síncronos do Electron; a
  sessão viva é acrescentada à lista anterior. O descritor Claude/OpenCode
  continua ausente no porte (limite já registrado em D2D3); o journal
  protege config/desk como antes. `previaSessaoPromocao` usa a prévia viva
  do tutor fake ou a última prévia do layout, não um `previewFile` de
  arquivo.
- **Guarda de navegação**: `comNavegacao` foi portado para o
  `quadro-open` e `esperarMutacao` agora espera navegação; os demais
  handlers de navegação do porte (`newSession`, `openSession`,
  `switchCourse`) continuam com as guardas que já tinham, sem
  `assertNoNav` completo do fiel em `save-state`/atalhos.
- **`rememberPdfModel`**: o mesmo caminho vale para matéria
  (`course:<id>`) porque a chave e o `initialData` são os mesmos; os testes
  novos exercitam o ramo Livre (`free:<id>`).
- **`tests/casca-b11-d2d3.test.mjs`**: a correção de `materiais` para
  `materials` foi no fake do plano; o código de produção lê
  `plano.materials` como o Rust (`PlanoPromocao` serializa `materials`).
- **`casca.html`**: alteração é só o shim embutido regenerado (CSP novo);
  nenhum outro arquivo do renderer mudou.

## Progresso datado

- 17/12/2026 07:51 BRT — regras, skills, fiel e porte anterior lidos; branch
  `t3/ggb-livre-restante` criado de `93ffd471`.
- 17/12/2026 07:52 BRT — 5 testes comportamentais escritos; vermelho real
  5/5 no shim do HEAD.
- 17/12/2026 07:56 BRT — persist adiado (`persistirMesa`/
  `encerrarMutacaoLivre`), rename, `rememberPdfModel`, promoção e
  `quadro-open` portados; verde 5/5; relacionados 150/150.
- 17/12/2026 07:58 BRT — `casca.html` regenerado 2× (2ª inalterada);
  `check` 409, `verify:fidelidade` 673.
- 17/12/2026 08:00 BRT — `npm test` 1077/1074/0/3; relatório e commit
  local sem push.
