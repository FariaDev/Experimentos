# Resultado — ggb-snapshot-origem (17/12/2026)

Worktree `/Volumes/Hd 1tb/summa-slices/restauro-curso-fiel`, branch
`t3/ggb-snapshot-origem`, base `t3/ggb-cache-fiel` `52896ab0` (cadeia de
estado; nada mesclado). Sem subagentes, sem stash, sem push, sem trailer, sem
build, sem app/fiel, sem rede, sem dados reais. `casca-real/src`,
`ESTADO.md`, `PARIDADE.md`, scripts de semente/estado travado e Rust intocados.

## Fiel: fluxo completo do snapshot e do reset

- `desk/course-state-host.cjs:123-139` `captureGgbSnapshotTarget()`: lê
  `{courseId, freeSessionId}=live` (`:124`) no momento do pedido e devolve
  `{key: JSON.stringify([courseId, inFree ? freeSessionId : '']), save(data)}`
  (`:126`). Em `save`: `:127` recusa sem matéria (ou Livre sem sessão);
  `:128-129` se ainda é a matéria/sessão viva, `live.state.ggbBase64=data;
  persist()`; `:131` se a matéria viva mudou (e não é Livre),
  `ggbCache.persist(courseId,data)` grava só o cache
  `runtime/ggb/<courseId>.b64` da matéria de origem; `:132-137` na Livre com
  outra sessão grava `ggbBase64` na entrada `live.state.free.sessions[freeSessionId]`
  (com `deferredPersist` ou `persistDeskPayload()`).
- `desk/src/boot-host.mts:220`: o host GeoGebra recebe
  `snapshotTarget: () => captureGgbSnapshotTarget()` e
  `courseKey: () => live.courseId===freeId ? 'free-'+live.freeSessionId : live.courseId`.
- `desk/geogebra-host.cjs:196-245` `captureGgbSnapshot()`: `:199`
  `const target=snapshotTarget()` é fixado ANTES do `await` de leitura do
  applet (`:206`); `:228` `target.save(data)` grava no alvo de origem mesmo
  que a matéria viva tenha trocado durante a leitura. `:223`/`:230` guardam
  `liveSnapshot={key:target.key,seq,data}` quando estoura o teto ou o destino
  recusa; `:217-218` descartam captura velha/stale (`seq<=settled` ou época
  lida diferente de `epochAtIssue`, `:200`). Chamadores: `:264-268`
  `captureGgbConstruction()` (resize), `:381` `service.run`, `:473`
  `ggb-snapshot`, `:475` `ggb-restore`.
- `desk/geogebra-host.cjs:78-80` `snapshotToRestore()`: `liveSnapshot` só vale
  quando `liveSnapshot.key===snapshotTarget().key`; senão usa
  `deskState().ggbBase64`. `:493-496` `resetRestored()`:
  `ggbRestored=false; restoreEpoch+=1; liveSnapshot=null; board.reset()` e
  carimba `window.__ggbEpoch=restoreEpoch` na página viva.
- **`resetRestored()` na troca normal de matéria: SIM.** `switch-course`
  (`desk/src/boot-ipc-host.mts:90-94`, linha `:93`) faz
  `persist(); ...; applyCourse(id); persist();`. `applyCourse(id)`
  (`desk/course-state-host.cjs:148-164`) termina em
  `ggb.resetRestored()` (`:163`) — logo roda em toda troca normal A→B e na ida
  para a Livre (`:149` `applyFreeCourse()` → `free-session-host.cjs:193-197`
  → `hydrateFreeRecord` → `:131 ggb.resetRestored()`). Também em
  `hydrateFreeRecord` (entrar/trocar/criar sessão Livre), no restauro
  (`main.cjs:273-278` → `applyCourse(target)`) e na promoção
  (`free-promotion-host.cjs:166` → `applyCourse(courseId)`). O porte só
  chamava o reset no restauro; foi portado junto (item 3).

## O que mudou no porte

- `summa-nativo/tauri/casca-real/ggb-quadro.mjs`:
  - dependência `gravarSnapshotPersistido` trocada por
    `alvoSnapshot: () => {chave, salvar(b64)}` (o `snapshotTarget` fiel);
  - `enfileirarSnapshot()` fixa `const alvo = deps.alvoSnapshot()` no momento
    do pedido (antes de entrar na fila/aguardar o applet) e
    `capturarSnapshot(alvo)` grava por `alvo.salvar(dados)`;
  - `snapshotVivo` passa a ser `{chave, dados}`: `aposPronto()` só usa o
    desenho vivo se a chave bater com o alvo atual (senão lê
    `snapshotPersistido()`), como `geogebra-host.cjs:78-80`; `aoQuaseSaindo`
    marca a chave do alvo corrente; `resetRestored()` continua limpando
    `snapshotVivo`.
- `summa-nativo/tauri/casca-real/shim-boot.mjs`:
  - novo `alvoSnapshotGgb()` (porte de `course-state-host.cjs:123-139`):
    chave `JSON.stringify([cursoId, sessaoLivre])`; se ainda na origem grava
    `estadoEmMemoria.ggbBase64` e chama `gravarEstadoDaMesa()` (estado + cache
    da matéria viva) com rollback em falha; matéria trocada grava só
    `ggbCache.persist(cursoId, b64)` no cache `ggb/<id>.b64` da origem (sem
    tocar no estado/cache da matéria viva); Livre trocada grava no layout da
    sessão de origem (`livreSessoes.definirGgbDaSessao`) e persiste desk com
    `gravarEstadoDaMesa(false)`;
  - `criarMetodosGgbQuadro` passa `alvoSnapshot: () => alvoSnapshotGgb()`;
  - `resetRestored` agora roda na troca normal de matéria em `aoAplicarCurso`
    (`config-metodos.mjs` `switchCourse`), em `trocarCursoLivre` ao voltar da
    Livre para matéria (mesma matéria ou outra), em `aplicarHidratacaoLivre`
    (toda hidratação/entrada/troca/criação de sessão Livre, inclusive boot e
    restauro; removida a chamada duplicada do restauro Livre) e em
    `adotarPromocao` (como `applyCourse` da promoção fiel).
- `summa-nativo/tauri/casca-real/livre-metodos.mjs`: novo
  `definirGgbDaSessao(id, ggbBase64)` para o ramo Livre do alvo de snapshot.
- Testes existentes que montam `criarMetodosGgbQuadro` à mão atualizados para
  a dependência `alvoSnapshot` (`casca-restauro-sessao-fiel.test.mjs`,
  `casca-fatia-janela.test.mjs`, `casca-ggb05-rede.test.mjs`).
- `summa-nativo/tauri/tests/casca-ggb-snapshot-origem.test.mjs` (novo): 2
  testes comportamentais pelo `desk` real com página/iframe fake e cache em
  memória — (1) troca A→B com `ggbSnapshot()` de A pendente e liberado depois
  da troca: A recebe no cache `ggb/<A>.b64`, B intacto em cache e estado, e
  voltar para A recupera o desenho atrasado; (2) troca normal A→B chama
  `resetRestored` e a próxima abertura do quadro reaplica o desenho de B
  (sem troca, quadro pronto não restaura de novo).
- `summa-nativo/tauri/casca.html` regenerado pelo gerador oficial.

## Vermelho → verde

- **Vermelho antes do produto** (`node --test tests/casca-ggb-snapshot-origem.test.mjs`;
  log `/private/var/folders/fm/lz1skly97bd4xw55p7hr9ytr0000gn/T/opencode/ggb-snapshot-vermelho.log`):
  exit 1; `ℹ tests 2`, `ℹ suites 0`, `ℹ pass 0`, `ℹ fail 2`, `ℹ cancelled 0`,
  `ℹ skipped 0`. Falhas reais: `A recebe o snapshot atrasado no cache
  ggb/<id>.b64`: atual `'QUFBQQ=='` (desenho antigo de A) vs esperado
  `'U05BUA=='` (snapshot atrasado); no teste do reset,
  `Error: tempo esgotado aguardando o quadro fake` porque a troca normal não
  reaplicava o desenho de B (não houve `ggbResetRestored`).
- **Verde do novo** (`ggb-snapshot-verde2.log`, após a última edição do
  produto): exit 0; `ℹ tests 2`, `ℹ suites 0`, `ℹ pass 2`, `ℹ fail 0`,
  `ℹ cancelled 0`, `ℹ skipped 0`, `ℹ duration_ms 178.3415`; log mostra
  `ggbResetRestored "época 2"` e `ggbRestoreSnapshot` do desenho de B na
  troca normal.
- **Verde vizinhos** (`ggb-snapshot-vizinhos1.log`; 12 arquivos: snapshot novo,
  ggb-cache-fiel, ggb, ggb01-shot, ggb05-rede, restauro-sessao-curso-estado-
  layout, fatia-janela, b11-fatia4, b11-fatia19): exit 0; `ℹ tests 89`,
  `ℹ pass 89`, `ℹ fail 0`, `ℹ skipped 0`, `duration_ms 25753.882583`
  (rodado antes do ajuste final do guarda `activeCourseId`; a suíte completa
  abaixo rodou depois da árvore final).

## Gates (árvore final)

- `npm test` inteiro em bash (`ggb-snapshot-npm-test.log`): exit 0;
  `ℹ tests 1052`, `ℹ suites 9`, `ℹ pass 1049`, `ℹ fail 0`, `ℹ cancelled 0`,
  `ℹ skipped 3`, `ℹ todo 0`, `ℹ duration_ms 42698.694917`.
- `npm run check` (`ggb-snapshot-check.log`): exit 0;
  `check: sintaxe ok em 402 arquivos.`
- `npm run verify:fidelidade` (`ggb-snapshot-fidelidade.log`): exit 0;
  `verify:fidelidade: ok — 673 arquivos conferem com desk/src v1.5.3 (nenhum byte divergiu).`
- Gerador 2× após a última edição do shim (`ggb-snapshot-gerador1.log` e
  `ggb-snapshot-gerador2.log`):
  - 1ª passagem: `gerar-shim-casca: CSP sha256-yweV3/tkkpMQfx98n/Gj1NVlfa9hXbcVHV367Mk+qqk= ->
    sha256-uPqdtrn7A0NkzkjoTMOsAh6ec+9EDqgVxcu4U/apSsk= (3 ocorrências)`;
  - 2ª passagem: `gerar-shim-casca: shim inalterado
    (sha256-uPqdtrn7A0NkzkjoTMOsAh6ec+9EDqgVxcu4U/apSsk=)`;
  - `shasum -a 256 casca.html` =
    `e9a044a15ae88af63881c622347d0726bd102bf38ff4d977fb07cfcfb97020ad`.
- Rust: não mudou nesta fatia; não rodado.
- Sem build, sem app/fiel, sem rede, sem dados reais.

## Lacunas / observações

- **Época/stale da captura fiel** (`geogebra-host.cjs:200,206,217-218`):
  a fiel lê `window.__ggbEpoch` da página e descarta a captura se a época
  mudou desde a emissão; o porte não tem esse protocolo no applet/`ggb-quadro`
  e usa só a chave do alvo + `snapshotVivo` chaveado. Uma captura cujo eval
  roda depois do reset mas cuja chave de origem ainda é a do alvo pode gravar
  na origem, enquanto a fiel a descartaria como stale.
- **Mapa `captures` por chave / `seq`/`settled`** (`geogebra-host.cjs:62-63,190-193,201-204,217,235`)
  não foi portado: o porte mantém a fila única `filaSnapshot` existente, sem
  descarte por `seq<=settled`.
- **Livre viva**: o snapshot da sessão Livre ainda atualiza só o estado de
  topo pelo `gravarEstadoDaMesa()` (comportamento anterior à fatia); não
  espelha o `ggbBase64` no layout `free.sessions[activeId]` como o
  `persistFreeSession` fiel faz na gravação viva. O ramo atrasado para outra
  sessão Livre foi portado (`definirGgbDaSessao`), mas não tem teste
  comportamental dedicado nesta fatia.
- **Ordem de pastas**: `id` do cache continua restrito no shim/Rust como na
  fatia anterior (`ggb-cache-fiel`); a fiel aceita qualquer id truthy.
- Disco `/` ao fim: `df -k /` 32.426.616 KiB livres (~31 GiB).

## Progresso datado

- 17/12/2026 04:49 BRT — leitura das regras, skills da fatia, fiel
  (`course-state-host.cjs`, `geogebra-host.cjs`, `boot-host.mts`,
  `boot-ipc-host.mts`, `free-session-host.cjs`, `free-promotion-host.cjs`,
  `main.cjs`) e porte (`ggb-quadro.mjs`, `shim-boot.mjs`, `livre-metodos.mjs`,
  `config-metodos.mjs`); teste novo escrito e vermelho rodado (`tests 2`,
  `pass 0`, `fail 2`).
- 17/12/2026 04:55 BRT — implementação JS (`ggb-quadro.mjs`, `shim-boot.mjs`,
  `livre-metodos.mjs`), testes vizinhos ajustados; verde do novo (`tests 2`,
  `pass 2`), vizinhos (`tests 89`, `pass 89`), gerador 2×.
- 17/12/2026 05:01 BRT — gates finais (`npm test` 1052/1049/0/3,
  `check` 402 arquivos, `verify:fidelidade` 673), relatório e commit local
  (sem push).
