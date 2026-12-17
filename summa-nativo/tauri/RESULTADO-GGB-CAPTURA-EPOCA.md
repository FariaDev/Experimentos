# Resultado — ggb-captura-epoca (17/12/2026)

Worktree `/Volumes/Hd 1tb/summa-slices/restauro-curso-fiel`, branch
`t3/ggb-captura-epoca`, base `t3/ggb-snapshot-origem` `621cf0f7` (cadeia de
estado; nada mesclado). Sem subagentes, sem stash, sem push, sem trailer, sem
build, sem app/fiel, sem rede, sem dados reais. `casca-real/src`, `ESTADO.md`,
`PARIDADE.md`, scripts de semente/estado travado, `testes-janela/` e Rust
intocados. Fiel só leitura em `~/Developer/summa/desk`.

## Fiel: fluxo completo (arquivo:linha)

- `geogebra-host.cjs:59` teto de 400000 caracteres; `:60-63` `liveSnapshot`
  (`key, seq, data`) e `captures` (`Map<key, {started, settled, pending}>`);
  `:64-71` `restoreEpoch`/`restoreInFlightEpoch` e `RESTORE_SCRIPT(b64, epoch)`
  que carimba `window.__ggbEpoch=epoch` antes do `setBase64`; `:76-81`
  `snapshotToRestore()` usa `liveSnapshot` só se `key` é o alvo atual, senão
  `deskState().ggbBase64`.
- `geogebra-host.cjs:131-141` `did-finish-load` zera `ggbRestored`, soma
  `restoreEpoch+=1`, anuncia carregando e restaura; `:190-193` `staleCapture`
  (log debug e `{saved:false, reason:'stale'}`).
- `geogebra-host.cjs:196-245` `captureGgbSnapshot()`: `:198` suspenso/sem
  view/sem visível → `unavailable`; `:199` fixa `target=snapshotTarget()`;
  `:200` `epochAtIssue=restoreEpoch`; `:201-204` obtém/cria `capture` por
  `target.key`, `seq=++started`, `pending+=1`; `:206` eval lê
  `{data, epoch}` da página do applet e, se `window.__ggbEpoch` ainda é
  `undefined`, grava `epochAtIssue` antes de ler `getBase64()`;
  `:217` descarta (`stale`) se a entrada do mapa mudou ou `seq<=settled`;
  `:218` descarta (`stale`) se `read.epoch!==epochAtIssue`;
  `:221-226` acima do teto assenta `settled=seq` e guarda `liveSnapshot`
  (`key,seq,data`); `:228-234` `target.save` recusou assenta `settled=seq` e
  guarda `liveSnapshot`; `:235-236` sucesso assenta `settled=seq` e limpa
  `liveSnapshot` mais antigo da mesma chave; `:238-243` erro vira
  `unavailable`; `:244` `pending--` e apaga a entrada do mapa quando zera.
- `geogebra-host.cjs:78-80` `snapshotToRestore`; `:253-259` `withoutSnapshots`
  suspende (`snapshotsSuspended`), zera `captures` e `liveSnapshot`;
  `:264-268` `captureGgbConstruction` (resize); `:375-383` `service.run`
  captura depois do comando; `:473-475` handlers `ggb-snapshot` e
  `ggb-restore` (captura depois de `board.restore()`).
- `geogebra-host.cjs:493-496` `resetRestored()`: `ggbRestored=false;
  restoreEpoch+=1; liveSnapshot=null; board.reset()` e grava
  `window.__ggbEpoch=restoreEpoch` na página viva
  (`liveContents().executeJavaScript`, sem esperar).
- `course-state-host.cjs:123-139` `captureGgbSnapshotTarget()`: `:124-126`
  fixa `{courseId, freeSessionId}` e `key=JSON.stringify([courseId,
  inFree?freeSessionId:''])`; `:127` recusa sem matéria/Livre sem sessão;
  `:128-129` ainda na origem faz `live.state.ggbBase64=data; persist()`; `:131`
  matéria de origem trocada grava `ggbCache.persist(courseId,data)`; `:132-137`
  Livre de origem trocada grava `entry.ggbBase64=data` em
  `live.state.free.sessions[freeSessionId]` e persiste o desk (ou adia em
  `freeMutation`). `:82-96` `persist()` na Livre chama `persistFreeSession()` e
  `persistDeskPayload()`; em matéria chama `ggbCache.persist(live.courseId,
  ggbBase64)`; `:145-147` `deskPayload` remove `ggbBase64` do topo do JSON.
  `:148-164` `applyCourse(id)` termina em `ggb.resetRestored()` (`:163`).
- `free-session-host.cjs:104-132` `hydrateFreeRecord(record)` monta o estado da
  sessão e termina em `ggb.resetRestored()` (`:131`); `:135-156`
  `persistFreeSession()` monta a entrada da sessão ativa com `ggbBase64` do
  topo e regrava `live.state.free.activeId/sessions[activeId]`; `:193-197`
  `applyFreeCourse()` → `ensureFreeRecord()` → `hydrateFreeRecord()`.
- `boot-host.mts:220,231` `snapshotTarget: () => captureGgbSnapshotTarget()`;
  `boot-ipc-host.mts:90-94` `switch-course` persiste, `applyCourse(id)`,
  persiste; `free-promotion-host.cjs:166` promoção chama `applyCourse(courseId)`.

## Registro arquivo:linha do fluxo no porte

- `public/ggb.html:280-300` ponte da página: `:280-286` `base64` lê
  `window.__ggbEpoch` (se `undefined`, carimba `argumentos.epoca` da emissão) e
  devolve `{data, epoch}`; `:288-293` `restaurar` carimba
  `argumentos.epoca` antes de `setBase64`; `:295-300` `epoca` grava a época
  nova na página (o `resetRestored` fiel).
- `casca-real/ggb-quadro.mjs:69-72` `epoca`; `:78` `snapshotVivo`
  (`{chave,seq,dados}`); `:80` `capturas` por chave
  (`{started,settled,pending}`); `:151-154` `capturaVelha` (loga
  `captura <seq> descartada: stale`, devolve `{saved:false, reason:'stale'}`);
  `:157-194` `capturarSnapshot()`: `:160-163` filtra indisponível, fixa
  `alvo=deps.alvoSnapshot()` e `epocaNaEmissao=epoca`, cria a captura por
  `alvo.chave`, `seq=++started`, `pending+=1`; `:165-170` pede `base64` com
  `{epoca: epocaNaEmissao}` (erro → `unavailable`); `:171` descarta se a
  entrada mudou ou `seq<=settled`; `:172` descarta se
  `resposta.epoch!==epocaNaEmissao`; `:173-193` vazio → `unavailable`,
  `tooBig` assenta `settled=seq` e guarda `snapshotVivo` com `seq`,
  `alvo.salvar` falso (`saveRefused`) assenta `settled=seq` e guarda
  `snapshotVivo`, sucesso assenta `settled=seq`, limpa `snapshotVivo` mais
  antigo da mesma chave e loga; `finally` decrementa `pending` e apaga a
  entrada do mapa ao zerar.
- `casca-real/ggb-quadro.mjs:205` `aposPronto` restaura com
  `{b64: alvo, epoca}`; `:220` comando de prova captura; `:241-242`
  `aoCarregarDocumento` soma `epoca+=1` (documento novo do applet);
  `:284-285` `aoQuaseSaindo` guarda `snapshotVivo` com `seq:0`;
  `:356` resize do `ggbShow` captura; `:363` `ggbSnapshot`; `:420`
  `ggbRestore` captura depois de voltar; `:490-496` `resetRestored` zera
  `restauradoNaEpoca`/`snapshotVivo`, `quadroGuardado.resetar()`, soma
  `epoca+=1` e manda `epoca` à página pela ponte (fire-and-forget com catch),
  como `geogebra-host.cjs:493-496`.
- `casca-real/shim-boot.mjs:314-367` `alvoSnapshotGgb()` (o
  `captureGgbSnapshotTarget` fiel): `:323-325` `aindaNaOrigem`; `:326-348`
  ainda na origem: `:328-330` na Livre espelha `ggbBase64` no layout via
  `livreSessoes.definirGgbDaSessao` (recusa → `false`), `:331-337` atualiza
  `estadoEmMemoria.ggbBase64` (topo) e `free` com o layout novo, `:338-340`
  grava desk, `:341-347` rollback do topo e do layout em falha;
  `:350-352` matéria de origem trocada grava `ggbCache.persist`; `:354-364`
  Livre de origem trocada grava no layout de `free.sessions[sessaoLivre]` via
  `definirGgbDaSessao` e `gravarEstadoDaMesa(false)`, com rollback do layout.
  `:369-375` `gravarEstadoDaMesa`: `:370` persiste cache da matéria viva
  (`persistirGgbDaMateriaAtual`, `:302-306`), `:373-374` `copiaAtiva` omite o
  `ggbBase64` de topo do JSON quando igual ao layout ativo (o topo em memória
  segue atualizado).
- `casca-real/shim-boot.mjs:1288-1296` liga `criarMetodosGgbQuadro` com
  `snapshotPersistido` (`:1295`) e `alvoSnapshot: () => alvoSnapshotGgb()`
  (`:1296`);
  `resetarGgbRestored` (o `resetRestored` do quadro) é chamado em
  `adotarPromocao` (`:2318`), `aplicarHidratacaoLivre` (`:2467`),
  `trocarCursoLivre` (`:2596`), `aoAplicarCurso` (`:2613`) e restauro
  (`:5811`).
- `casca-real/livre-metodos.mjs:278-305` `hidratar` (patch da sessão com
  `ggbBase64`), `:312-317` `definirGgbDaSessao(id, ggbBase64)`, `:325-369`
  `atualizarSessao` e `:372-376` `persistirSessao` (persistência viva da
  Livre).

## O que mudou no porte

- `public/ggb.html`: protocolo de época `window.__ggbEpoch` na ponte
  (`base64`, `restaurar`, `epoca`), sem tocar no applet GeoGebra.
- `casca-real/ggb-quadro.mjs`: saiu a fila única `filaSnapshot`; entrou o mapa
  `capturas` por chave com `seq`/`settled`/`pending`, a época da emissão
  comparada com a época lida da página, o descarte `stale` e o carimbo de
  `epoca` em `resetRestored` e `restaurar` (o resto do fluxo de captura e os
  chamadores são os mesmos).
- `casca-real/shim-boot.mjs`: na Livre com sessão ainda na origem, o snapshot
  vivo espelha o desenho em `free.sessions[activeId]` (como
  `persistFreeSession`), mantendo o `ggbBase64` de topo e o rollback; o ramo
  atrasado da Livre já portado foi preservado.
- `casca-real/casca.html`: regenerado pelo gerador oficial por causa do shim.
- Testes: novo `tests/casca-ggb-captura-epoca.test.mjs` (5 testes) e fake de
  `tests/casca-ggb-snapshot-origem.test.mjs` atualizado para o protocolo de
  época da página (restaurar/base64 devolvem e carimbam `epoch`).

## Vermelho → verde

- **Vermelho antes do produto** (`node --test
  tests/casca-ggb-captura-epoca.test.mjs`; log
  `/private/var/folders/fm/lz1skly97bd4xw55p7hr9ytr0000gn/T/opencode/ggb-captura-vermelho.log`,
  17/12 05:18): exit 1; `ℹ tests 5`, `ℹ pass 1`, `ℹ fail 4`. Falhas reais:
  1. captura iniciada antes do restauro devolveu `{saved:true, size:8}` em vez
     de `{saved:false, reason:'stale'}` (a leitura rodou depois do restauro e
     não havia época lida para descartar);
  2. duas capturas da mesma chave: `Error: tempo esgotado aguardando o quadro
     fake` porque a fila única não deixava a 2ª leitura ser pedida antes de a
     1ª assentar;
  3. Livre viva: `free.sessions.s1.ggbBase64` ficou `'UzFBQQ=='` (desenho
     antigo) em vez de `'Tk9WTw=='` (o snapshot);
  4. ponte real do `ggb.html`: `base64` devolveu `{data:'QUJD'}` sem `epoch`
     (faltava o protocolo de época na página).
  O teste do ramo atrasado da Livre já passava na base (o ramo foi portado em
  `ggb-snapshot-origem`; faltava o teste comportamental dedicado).
- **Verde do novo** (`ggb-captura-verde.log`, 17/12 05:20): exit 0;
  `ℹ tests 5`, `ℹ pass 5`, `ℹ fail 0`, `ℹ cancelled 0`, `ℹ skipped 0`,
  `duration_ms 8189.476958` (inclui a leitura fria do shim no HD).
- **Verde vizinhos** (`ggb-captura-vizinhos.log`, 17/12 05:21): 8 arquivos
  (novo, `ggb-snapshot-origem`, `ggb`, `restauro-sessao-fiel`, `fatia-janela`,
  `ggb05-rede`, `ggb01-shot`, `ggb-cache-fiel`): exit 0; `ℹ tests 48`,
  `ℹ pass 48`, `ℹ fail 0`, `ℹ skipped 0`, `duration_ms 24687.974958`.

## Gates (árvore final)

- `npm test` inteiro em bash (`ggb-captura-npm-test-final.log`, 17/12 05:25):
  exit 0; `ℹ tests 1057`, `ℹ suites 9`, `ℹ pass 1054`, `ℹ fail 0`,
  `ℹ cancelled 0`, `ℹ skipped 3`, `ℹ todo 0`, `duration_ms 39406.360792`
  (1052 anteriores + 5 novos).
- `npm run check` em bash (`ggb-captura-check-final.log`): exit 0;
  `check: sintaxe ok em 403 arquivos.` (402 + 1 teste novo).
- `npm run verify:fidelidade` em bash (`ggb-captura-fidelidade-final.log`,
  17/12 05:27): exit 0; `verify:fidelidade: ok — 673 arquivos conferem com
  desk/src v1.5.3 (nenhum byte divergiu).`
- Gerador 2× após a última edição do shim (`ggb-captura-gerador1.log` e
  `ggb-captura-gerador2.log`, 17/12 05:24):
  - 1ª: `gerar-shim-casca: CSP sha256-uPqdtrn7A0NkzkjoTMOsAh6ec+9EDqgVxcu4U/apSsk=
    -> sha256-X7MxDwzOZqdpain8+g+dI4KqDTnmNc+ey3E7/Syx9cg= (3 ocorrências)`;
  - 2ª: `gerar-shim-casca: shim inalterado
    (sha256-X7MxDwzOZqdpain8+g+dI4KqDTnmNc+ey3E7/Syx9cg=)`;
  - `shasum -a 256 casca.html` =
    `be84291b509426ef0caf1b6160a6a08d9d1de9b9ade927acad0a588f8cdc9dd2`.
- Rust: não mudou nesta fatia; não rodado. Sem build, sem app/fiel, sem rede,
  sem dados reais. `git diff --check` limpo.

## Lacunas / observações

- **`withoutSnapshots`/`snapshotsSuspended`** (`geogebra-host.cjs:253-259`):
  continua sem porte; o backup do porte não zera `capturas`/`snapshotVivo` por
  esse mecanismo (o snapshot da matéria viva segue pelo `alvoSnapshotGgb` e o
  cache por matéria).
- **`restoreInFlightEpoch`** (`geogebra-host.cjs:70,84,92-109`): o porte segue
  com `restauradoNaEpoca` booleano/`aposPronto` e não porta a serialização da
  restauração por época; esta fatia portou o carimbo `epoca`, o mapa
  `capturas` e o descarte de captura velha.
- **Livre viva**: o snapshot espelha `ggbBase64` em `free.sessions[activeId]`
  via `definirGgbDaSessao` (campos de layout restantes já entram no
  `desk.save`/`openSession` por `snapshotEstadoLivre`/`atualizarSessao`); o
  `persistFreeSession` fiel também regrava o registro/workspace (rascunho,
  motor) na mesma chamada de `persist()`, o que o alvo do snapshot não repete.
  Como no `deskPayload` fiel, o JSON do desk omite o `ggbBase64` de topo
  quando igual ao layout ativo (`shim-boot.mjs:373-374`); em memória ele é
  atualizado e serve ao `snapshotPersistido`.
- **Ponte de época**: no porte a página recebe `epoca` por `postMessage` na
  ponte (`public/ggb.html:295-300`), não por `executeJavaScript` como no
  Electron; a ordem das mensagens para a mesma janela é FIFO. Sem build/app
  por regra, o applet GeoGebra real/WKWebView não foi exercitado: a prova são
  os fakes de página e o bloco real de `public/ggb.html` rodado em `vm`.
- **Disco** `/` ao fim: `df -k /` 30.060.284 KiB livres (~28,7 GiB).

## Progresso datado

- 17/12/2026 05:00 BRT — leitura das regras, skills da fatia, fiel
  (`geogebra-host.cjs`, `course-state-host.cjs`, `free-session-host.cjs`,
  `boot-host.mts`, `boot-ipc-host.mts`) e porte (`ggb-quadro.mjs`,
  `shim-boot.mjs`, `livre-metodos.mjs`, `public/ggb.html`).
- 17/12/2026 05:18 BRT — 5 testes novos escritos e vermelho rodado (5 testes,
  1 verde, 4 falhas reais); fake vizinho de `ggb-snapshot-origem` atualizado.
- 17/12/2026 05:20 BRT — implementação do protocolo de época, mapa `capturas`,
  espelho da Livre viva e `casca.html` regenerado; novo verde (5/5) e vizinhos
  (48/48).
- 17/12/2026 05:27 BRT — gates finais (`npm test` 1057/1054/0/3, `check` 403,
  `verify:fidelidade` 673, gerador 2× inalterado), relatório e commit local
  (sem push).
