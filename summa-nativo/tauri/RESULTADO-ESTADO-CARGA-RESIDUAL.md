# Resultado — estado-carga-residual (17/12/2026)

Worktree `/Volumes/Hd 1tb/summa-slices/restauro-curso-fiel`, branch
`t3/estado-carga-residual`, base `0e0a24e7` (`t3/ggb-offline-fiel`, sobre
`restauro-curso-completo` `1590baf2`). Commit local sem push.

## Tabela fiel × porte por resíduo

| Resíduo | Fiel (arquivo:linha) | Porte (arquivo:linha) | Situação nesta fatia |
| --- | --- | --- | --- |
| `sidechatDetachedBounds` × `sidechatBounds` | `desk-state-sanitize.cjs:35-41,147-148` (`asBounds`/`sidechatBounds`); `desk/sidechat-window-host.cjs:175,187,209`; `desk/main.cjs:209` | `casca-real/estado-shim.mjs:328-333` (lê `sidechatBounds`; se só houver o legado `sidechatDetachedBounds`, lê uma vez pelo mesmo `comoBounds`; apaga o nome antigo); `casca-real/shim-boot.mjs:9037-9038,9076` (lateral lê/grava `sidechatBounds`) | **Fechado** (limites-lateral-fiel). A migração do nome antigo era necessária para não perder a posição da lateral solta já gravada por versões do porte; o estado novo não regrava o nome antigo. Testes: `casca-load-estado-fiel` (migração, ambos os nomes, legado inválido), `casca-restauro-estado-fiel`, `casca-limites-lateral-fiel`; novo `casca-estado-carga-residual` prova que o snapshot do `save-state` não reintroduz `sidechatDetachedBounds` nem sobrescreve `sidechatBounds` do host. |
| `free.workspaces` | `desk-state-sanitize.cjs:70-75` (`sanitizeFreeState` devolve só `{activeId,sessions}`); workspaces ficam no store externo `desk/free-workspaces.cjs:8-12,32-42` (`<runtime>/free/<id>/workspace.json`) | `casca-real/estado-shim.mjs:231-241` (preserva `workspaces` quando objeto simples); `casca-real/livre-metodos.mjs:35-39,52-66` (valida cada registro por `normalizarRegistroLivre` no boot) | **Extensão do porte, sem equivalente fiel no `desk.json`**. Mantido para não quebrar a aba Livre; os campos que a fiel tem (`activeId`, `sessions`) saem do mesmo `sanitizeFreeState`. Testes: `casca-load-estado-fiel` ("free.workspaces do porte é preservado..."), `casca-restauro-curso-fiel` (Livre), novo `casca-estado-carga-residual` (save não apaga `free` vivo). |
| `studyPlan` do topo com `allowed` | `desk/desk-state-sanitize.cjs:86` (`sanitizeCourseState` → `sanitizeStudyPlan(source.studyPlan)` sem `allowed` na leitura/restauro); `desk/desk-state-host.cjs:42` (`sanitizeStudyPlan(value.studyPlan,{allowed})` no save); a fiel não tem `studyPlan` no topo do `sanitizeState` | `casca-real/estado-shim.mjs:311` (topo é extensão do porte; carga/restauro sem `allowed`, como a leitura do disco fiel); `casca-real/estado-shim.mjs:441` (`normalizarEstadoAoGravar` passa `allowed` no save) | **Fechado / extensão**: o topo do porte segue a mesma regra fiel (disco sem `allowed`, save com `allowed`). Testes verdes: `casca-plano-pdfs-autorizados` (leitura mantém PDF do plano; save filtra por `allowed`; `value.pdfs` não autoriza). Sem mudança nesta fatia. |
| `sanitizeState` após restaurar backup | `desk/main.cjs:273-279` (`afterRestore`: `state=sanitizeState(...)` em `:274`, `applyCourse(target)` em `:278`); `desk/desk-state-sanitize.cjs:90-152` | `casca-real/shim-boot.mjs:5998-6002` (`recarregarAposRestaurar` usa `sanitizarEstadoFiel(salvo)`, espelho do `sanitizeState` em `casca-real/estado-shim.mjs:274-334`, sem a limpeza completa de `loadBootState`); depois aplica matéria/Livre como a fiel (`:6013-6036`) | **Fechado** (restauro-estado-fiel/limites-lateral-fiel). Testes: `casca-restauro-estado-fiel` (sujo, mascot/layout, válido), `casca-restauro-curso-fiel`, `casca-restauro-layout-fiel`, `casca-restauro-sessao-fiel`, `casca-restauro-curso-completo`. Sem mudança nesta fatia. |
| `setBackgroundColor`/`appIcon.apply` no `save-state` | `desk/desk-state-host.cjs:49-50` (`window.setBackgroundColor(theme==='dark'?'#191919':'#f7f7f7')`; `appIcon().apply(window,accent,theme)`) | `casca-real/shim-boot.mjs:4800-4837` (save não chama equivalente; comentário em `:4827-4830`); Rust só tem `set_background_color` fixo da faixa escura do macOS em `src-tauri/src/barra_titulo.rs:168`, sem comando de ícone do Dock/janela | **Lacuna aberta**: não há comando Tauri equivalente no shim; não são campos persistidos (tema/acento aplicados pelo renderer; barra pelo Rust). Ver Lacunas. |
| Carga saneando todos os campos como `desk-state-sanitize.cjs:90-151` (porte antigo `shim-boot.mjs:527-532,547`) | `desk/src/boot-host.mts:112-121` (`sanitizeState` + `sanitizePdfPageOffsets` + `deskLayout` + `delete mascot/appIcon`); `desk/desk-state-sanitize.cjs:90-152` | `casca-real/shim-boot.mjs:4519-4526` (init chama `normalizarEstadoCarregado(salvo ?? estadoSintetico(),{plataforma})`); `casca-real/estado-shim.mjs:347-357` (`sanitizarEstadoFiel` + offsets + layout + acento + preferências de leitura + remove `mascot`/`appIcon`) | **Fechado** (load-estado-fiel). Testes: `casca-load-estado-fiel` (inválidos, válidos, ausentes, legado `sidechat`, `free.workspaces`, xopp); novo `casca-estado-carga-residual` cobre a carga Livre com materiais existentes/ausentes. |
| Merge de campos extras do snapshot | `desk/desk-state-host.cjs:42` (só os campos listados entram em `live.state`; `courseId`, `courseName`, `session`, `ggbBase64`, `free`, `pdfModels`, `sidechat*`, desconhecidos ficam fora); `:44-48` (`quadroPiece`); `:36-37` (`study`) | **Antes:** `casca-real/shim-boot.mjs:4812` fazia `{...estadoEmMemoria, ...campos, ...camposSanados}` e mesclava o snapshot cru inteiro. **Agora:** `casca-real/shim-boot.mjs:4800-4837` aplica só `normalizarEstadoAoGravar` (`casca-real/estado-shim.mjs:421-445`) + `study` (`conjuntoXopp.cercearNaoAutorizado`) + `quadroPiece`; nada de `...campos` | **Corrigido nesta fatia**. Vermelho→verde novo `tests/casca-estado-carga-residual.test.mjs`. |
| `data.workspace.materials` sem filtro de existência | `desk/free-session-host.cjs:22-24` (`availableFreeMaterials`: `fs.existsSync`); `:174-180` (`freeWorkspacePayload` filtra `materials`); `:104-111` (`hydrateFreeRecord`) | `casca-real/shim-boot.mjs:2454-2464` (`materiaisLivresDisponiveis` via `casca_stat_simples`); `:2641-2646` (`payloadLivreComMateriaisDisponiveis`), usado em `:674` (carga legada) e `:2840` (`livrePayload` da config); `:2660-2675` hidratação/quadro com disponíveis | **Fechado** (restauro-sessao-fiel). Testes: `casca-restauro-sessao-fiel` ("payload da sessão ativa omite material inexistente...") e novo `casca-estado-carga-residual` (carga Livre filtra `workspace.materials` e `library`). |
| `resetRestored`/`ensureFreeRecord` — DECISÃO f19-D4 | `desk/geogebra-host.cjs:493-496` (`resetRestored`); `desk/free-session-host.cjs:86-92` (`ensureFreeRecord` com `usableNativePath` e fallback por `live.state.session`); chamadas em `course-state-host.cjs:163` e `free-session-host.cjs:131` | `casca-real/ggb-quadro.mjs:444-449` + `casca-real/ggb-restauro-epoca.mjs:76-82` (resetRestored porta a época/página); chamado em `shim-boot.mjs:2365,2678,2751`. `casca-real/livre-metodos.mjs:287-301` (`garantirAtivo` mantém a DECISÃO f19-D4: sem `usableNativePath`, escolhe ativa/mais recente/nova) | **Só descrito** (não alterado): `resetRestored` já foi portado por restauro-curso-completo; `ensureFreeRecord` segue a decisão f19-D4 registrada no próprio código. |

## O que mudou

- `casca-real/shim-boot.mjs`: o `save` deixou de mesclar o snapshot cru
  (`...campos`) e aplica só o resultado de `normalizarEstadoAoGravar`
  (`...camposSanados`), mais `study`/`quadroPiece` como na fiel
  (`desk-state-host.cjs:36-48`). Saíram as guardas que existiam só por causa
  do merge cru (`ggbGuardado`, `freeGuardado19`, restauração de `pdfModels`);
  `ggbBase64`, `free`, `pdfModels`, `courseId`, `session`, `sidechat*` e
  campos desconhecidos agora ficam intactos por ausência, como no
  `{...live.state,...}` fiel. Comentário registra que
  `setBackgroundColor`/`appIcon.apply` (`desk-state-host.cjs:49-50`) não têm
  equivalente Tauri no porte. Comentários de `ggbBase64`/`conferirApp`
  atualizados para refletir isso.
- `casca.html`: somente regenerado pelo gerador (2 passagens finais; ver
  Gates).
- `tests/casca-estado-carga-residual.test.mjs` (novo): 2 casos
  comportamentais pelo `desk.init()`/`desk.save()` reais: (1) `save-state`
  ignora extras do snapshot e preserva os campos do host (`courseId`,
  `courseName`, `session`, `ggbBase64`, `free.workspaces`, `pdfModels`,
  `sidechat*`, desconhecido do disco); (2) carga Livre filtra
  `workspace.materials`/`library` por existência.
- Testes existentes ajustados (sem mudar o comportamento esperado; a
  asserção mudada/ajuste cita a linha fiel):
  - `tests/casca-b11-editor-p1-recheck.test.mjs:133`: troca de matéria por
    `desk.switchCourse('mesa-free')` em vez de `save({courseId:'mesa-free'})`
    — `desk-state-host.cjs:42` não carrega `courseId`; `switch-course` é
    `desk/src/boot-ipc-host.mts:87-94`. Asserções inalteradas.
  - `tests/casca-impressao-b11.test.mjs:53,811-833`: o estado inicial do
    teste B14 nasce com `courseId:'curso-b14-teste'`/`courseName` no
    `estadoJson` em vez de `save({courseId,courseName})` — `desk-state-host.cjs:42`
    não carrega `courseId`/`courseName` (o curso vem do estado/config no
    boot, `desk/src/boot-host.mts:112-127`). Asserções do balde inalteradas.
  - `tests/casca-ggb.test.mjs:383,431-440`: o snapshot inicial vem no
    `estadoJson` e o teste passa a afirmar que `save-state` ignora
    `ggbBase64` do snapshot e mantém o guardado pelo host —
    `desk-state-host.cjs:42` (não copia `ggbBase64`);
    `desk/course-state-host.cjs:128-130` (quem guarda o snapshot é o host).
    Expectativa final (`'QUJDREVGRw=='`) inalterada.
  - `tests/casca-ggb-cache-fiel.test.mjs:100-220`: o caso de boot/save/troca
    agora usa quadro fake e snapshot real; a asserção mudada de
    `save({draft,ggbBase64:'Tk9WTw=='})` gravar o cache vira: `save-state`
    ignora `ggbBase64` (`desk-state-host.cjs:42`) e o cache é gravado pelo
    snapshot/persist do host (`desk/course-state-host.cjs:93,128-130`).
  - `tests/casca-b11-fatia19.test.mjs:502`: o teste estático procura
    `normalizarEstadoAoGravar` no lugar de `freeGuardado19` (a guarda do
    merge cru saiu; `desk-state-host.cjs:42` ignora extras e o `free` é da
    loja externa, `desk/free-workspaces.cjs:8-12`). Asserção de fiação
    ajustada ao código novo.

## Vermelho → verde

- **Vermelho antes do produto** (só o teste novo contra o `shim-boot.mjs`
  da base, log em
  `/private/var/folders/fm/lz1skly97bd4xw55p7hr9ytr0000gn/T/opencode/estado-residual-vermelho.log`):
  `node --test tests/casca-estado-carga-residual.test.mjs` → exit 1;
  `ℹ tests 1`, `ℹ pass 0`, `ℹ fail 1`, `ℹ skipped 0`. Falha:
  `courseId do snapshot é ignorado` — actual `'mesa-free'`, expected
  `'curso-b1'`.
- **Verde do novo** (após a correção): `node --test
  tests/casca-estado-carga-residual.test.mjs` → exit 0; `ℹ tests 2`,
  `ℹ pass 2`, `ℹ fail 0`, `ℹ skipped 0`. O caso de carga Livre já passava na
  base (ponto fechado por restauro-sessao-fiel); fica como regressão da
  carga.
- **Fatia + vizinhos** (log em
  `/private/var/folders/fm/lz1skly97bd4xw55p7hr9ytr0000gn/T/opencode/estado-residual-verde.log`):
  `node --test` em `casca-estado-carga-residual`, `casca-save-estado-fiel`,
  `casca-load-estado-fiel`, `casca-restauro-estado-fiel`,
  `casca-restauro-curso-fiel`, `casca-restauro-sessao-fiel`,
  `casca-restauro-layout-fiel`, `casca-restauro-curso-completo`,
  `casca-limites-lateral-fiel`, `casca-plano-pdfs-autorizados`,
  `casca-b11-editor-p1-recheck`, `casca-impressao-b11`, `casca-ggb`,
  `casca-ggb-cache-fiel` → `ℹ tests 109`, `ℹ pass 108`, `ℹ fail 0`,
  `ℹ skipped 1` (B16 pula porque a cópia 1.5.3 não está em
  `/tmp/summa-nativo-ref/desk`), duração `25104.5 ms`.
- **Diferencial local** (script efêmero em Node, sem commit, contra os
  módulos reais de `~/Developer/summa/desk`): `sanitizarEstadoFiel` ×
  `sanitizeState` em estado sujo/válido/ausente deu `bad 0` (excluídas as
  extensões `studyPlan` topo, `free.workspaces` e migração
  `sidechatDetachedBounds`); `normalizarEstadoCarregado` × `sanitizeState` +
  `sanitizePdfPageOffsets` + `deskLayout` + deletes deu `bad 0` (mesmas
  extensões); `normalizarEstadoAoGravar` × `createDeskStateHost.save` em dois
  casos comparou todos os campos copiados e extras preservados: `bad 0`.

## Gates

- `npm test` inteiro em bash (`bash -c 'npm test'`, log em
  `/private/var/folders/fm/lz1skly97bd4xw55p7hr9ytr0000gn/T/opencode/estado-residual-npm-test.log`):
  exit 0; `ℹ tests 1100`, `ℹ suites 9`, `ℹ pass 1097`, `ℹ fail 0`,
  `ℹ cancelled 0`, `ℹ skipped 3`, `ℹ todo 0`,
  `ℹ duration_ms 45589.367542`.
- `npm run check`: `check: sintaxe ok em 415 arquivos.`
- `npm run verify:fidelidade`: `verify:fidelidade: ok — 673 arquivos
  conferem com desk/src v1.5.3 (nenhum byte divergiu).`
- Gerador 2× (`node scripts/gerar-shim-casca.mjs`, após a última edição de
  código):
  - 1ª passagem após a edição: `gerar-shim-casca: CSP
    sha256-4MJ5hxjqbCW0BLawNRfVJlGzwH4h8zoJ9jLYy/N8e1k= ->
    sha256-8mxC84h+MDdlLZ8nTzh33HfwkVZPtbAV9glukmLyyzQ= (3 ocorrências)`.
  - 2ª passagem: `gerar-shim-casca: shim inalterado
    (sha256-8mxC84h+MDdlLZ8nTzh33HfwkVZPtbAV9glukmLyyzQ=)`.
  - Confirmação final (2 passagens após os últimos ajustes de teste):
    `gerar-shim-casca: shim inalterado
    (sha256-8mxC84h+MDdlLZ8nTzh33HfwkVZPtbAV9glukmLyyzQ=)` nas duas.
  - `shasum -a 256 casca.html` =
    `f40de5faef4b6fe50b392f7d7d7c916542da117a7a19310d5905c30c6fb34665`.
- Rust: não alterado; sem `cargo`, sem build, sem abrir app/fiel, sem rede,
  sem dados reais do Lucas.

## Lacunas / observações

- `setBackgroundColor`/`appIcon.apply` do `save-state` fiel
  (`desk-state-host.cjs:49-50`) continuam sem equivalente no porte: o shim
  não tem comando Tauri para fundo de janela por tema nem para o ícone do
  Dock/janela (o Rust só fixa o fundo escuro da faixa do macOS em
  `barra_titulo.rs:168`). Não são campos persistidos; o renderer aplica
  tema/acento e a barra é tratada no Rust. Portar exigiria comando novo e
  prova com app real, fora desta fatia.
- `free.workspaces` é extensão do porte (a fiel guarda workspaces no store
  externo, `free-workspaces.cjs:8-12`); preservado e validado pela loja no
  boot, não removido para não quebrar a aba Livre.
- `studyPlan` do topo é extensão do porte (a fiel não tem no `sanitizeState`);
  carga/restauro saneiam sem `allowed` como a leitura fiel
  (`desk-state-sanitize.cjs:86`) e o save com `allowed`
  (`desk-state-host.cjs:42`). Sem divergência nos campos que a fiel tem.
- `resetRestored`/`ensureFreeRecord`: só descrito; `ensureFreeRecord` do
  porte segue a DECISÃO f19-D4 (sem `usableNativePath`, escolhe
  ativa/mais recente/nova em `livre-metodos.mjs:287-301`).
- Isolamento / limpeza: os testes usam só `invoke` fake e caminhos
  sintéticos; nenhum diretório temporário foi criado pelos testes da fatia.
  Logs e patch efêmero ficaram em
  `/private/var/folders/fm/lz1skly97bd4xw55p7hr9ytr0000gn/T/opencode/`
  (fora da worktree). `git status` limpo após o commit local (sem push).
  Disco `/` no fim: **45 GiB livres** (≥ 15 GB). Nenhum processo da fatia
  vivo.
