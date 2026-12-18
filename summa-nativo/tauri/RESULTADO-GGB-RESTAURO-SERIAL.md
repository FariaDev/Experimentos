# Resultado — ggb-restauro-serial (17/12/2026)

Worktree `/Volumes/Hd 1tb/summa-slices/restauro-curso-fiel`, branch
`t3/ggb-restauro-serial`, base `t3/ggb-captura-epoca` `3fb03b47` (cadeia de
estado; nada mesclado). Sem subagentes, sem stash, sem push, sem trailer, sem
build, sem app/fiel, sem rede, sem dados reais. `casca-real/src`, `ESTADO.md`,
`PARIDADE.md`, `scripts/semente-*`, `scripts/guarda-sementes*`,
`scripts/estado-travado/` e `testes-janela/` intocados. Fiel só leitura em
`~/Developer/summa/desk`.

## Fiel: linhas (arquivo:linha)

- **`withoutSnapshots`/`snapshotsSuspended`**: `geogebra-host.cjs:53`
  (`snapshotsSuspended`), `:198` (captura devolve `unavailable` sem ler a
  página), `:253-259` (`withoutSnapshots`: suspende, `captures.clear()`,
  `liveSnapshot=null`, `try/finally`), `:491` expõe `withoutSnapshots`.
  Quem usa: `main.cjs:271` (`withRestore: ggb.withoutSnapshots`) →
  `study-backup-host.cjs:9,42` (`withRestore` envolvendo `services.applyRestore`
  + `afterRestore` na restauração de backup).
- **`restoreInFlightEpoch`/serialização**: `geogebra-host.cjs:70`
  (`restoreEpoch`, `restoreInFlightEpoch`), `:84` (guarda
  `ggbRestored || restoreInFlightEpoch === restoreEpoch`), `:91-109` (`epoch`
  fixada, `restoreInFlightEpoch=epoch`, fila `restoring=restoring...`, epoch
  rechecada antes de aplicar, snapshot relido na aplicação `:96-98`, script de
  restauro `:99`, epoch rechecada no fim `:101-106`, re-carimbo da época
  corrente na página `:104`, `restoreInFlightEpoch=-1` e `ggbRestored=true` só
  no sucesso `:107-108`), `:131-141` (`did-finish-load` zera `ggbRestored`,
  soma `restoreEpoch`), `:368-369` (`ensureReady` agenda o restauro e espera
  `restoring`), `:493-496` (`resetRestored` zera `ggbRestored`, soma
  `restoreEpoch`, limpa `liveSnapshot`, `board.reset()` e re-carimba a página).
- **`persistFreeSession`**: `course-state-host.cjs:123-139`
  (`captureGgbSnapshotTarget`), `:128-130` (ainda na origem:
  `live.state.ggbBase64=data; persist()`), `:84-87` (`persist()` na Livre
  chama `persistFreeSession()`), `:145-146` (`deskPayload` omite `ggbBase64`
  de topo), `free-session-host.cjs:135-156` (`persistFreeSession`: `:140-148`
  regrava rascunho/caminho no workspace com STALE relendo, `:151-153` refaz
  `quadro[free:<id>]`, `:154-155` regrava a entrada do layout com `nativePath`,
  `engine`, `draft`, `pdfs`, `pdfRotations`, `study`, `referenceVisible`,
  `chatWidth`, `calcHeight`, `pdfSplit`, `ggbBase64`).

## Ordem dos passos no porte (`casca-real/ggb-quadro.mjs`)

1. `aoCarregarDocumento` (load do iframe): `epoca += 1`, `pronto=false`,
   `restaurado=false`, `comandoDeProvaFeito=false`, rejeita pendências da
   ponte, avisa carregando se ativo e religa prazo/sonda de pronto.
2. `aoPronto`: `pronto=true`, limpa timers, loga, dispara `onGgbReady`, chama
   `restaurarConstrucao()` (que já agenda a fila), resolve `esperasDePronto` e
   encadeia o comando de prova (`executarComandoDeProva`) depois do restauro.
3. `restaurarConstrucao` (porte de `restoreGgbConstruction`): exige
   `quadroEl && ponte && pronto`; sai se `restaurado` ou
   `restaurandoEmVooNaEpoca === epoca`; lê o alvo (`snapshotParaRestaurar`:
   `snapshotVivo` válido da mesma chave vence `snapshotPersistido`); sem alvo
   marca `restaurado=true`; fixa `epocaDoRestauro = epoca` e
   `restaurandoEmVooNaEpoca = epocaDoRestauro`; encadeia o passo em
   `restaurando` (passo anterior assenta antes).
4. Passo da fila: recheca `epocaDoRestauro === epoca` e ponte; relê o snapshot
   na hora de aplicar (`snapshotParaRestaurar`); envia `restaurar`
   `{b64, epoca: epocaDoRestauro}` pela ponte (a página carimba
   `window.__ggbEpoch=epoca` antes do `setBase64`). Resposta recebida: se a
   época mudou, envia `epoca` corrente à página (re-carimbo, sem marcar
   restaurado nem apagar `restaurandoEmVooNaEpoca`); se é a corrente,
   `restaurandoEmVooNaEpoca=-1` e marca `restaurado=true` só no sucesso (falha
   registra `falha ao restaurar` e permite nova tentativa).
5. `resetRestored`: `restaurado=false`, `snapshotVivo=null`,
   `quadroGuardado.resetar()`, `epoca += 1` e envia `epoca` à página pela
   ponte (`postMessage` FIFO, sem `executeJavaScript`).
6. `ggbShow` (com pronto) e `esperarPronto` aguardam `restaurarConstrucao()`;
   `ggbShow` também guarda o snapshot em mudança de tamanho como antes.
7. `withoutSnapshots(restaurar)`: `snapshotsSuspensos=true`,
   `capturas.clear()`, `snapshotVivo=null`, `try { return await restaurar(); }
   finally { snapshotsSuspensos=false; }`. `capturarSnapshot` devolve
   `{saved:false, reason:'unavailable'}` antes de consultar a página.

## O que mudou no porte

- `casca-real/ggb-quadro.mjs`: `restauradoNaEpoca`/`aposPronto` saíram;
  entraram `restaurado`, `restaurandoEmVooNaEpoca`, `restaurando`,
  `snapshotParaRestaurar`, `restaurarConstrucao` (fila por época com re-leitura
  do snapshot e re-carimbo), `executarComandoDeProva` separado,
  `snapshotsSuspensos`/`withoutSnapshots` (exposto no objeto de métodos e no
  `desk`), guarda da captura e `resetRestored` atualizado.
- `casca-real/shim-boot.mjs`: no ramo origem da Livre de `alvoSnapshotGgb`, o
  `salvar` agora chama `livreSessoes.persistirSessao(snapshotEstadoLivre())`
  (workspace/rascunho + layout + quadroOpen, desk omitindo o `ggbBase64` de
  topo igual ao layout) em vez de só `definirGgbDaSessao`; falha de escrita
  mantém rollback do `ggbBase64` e retorna `false`. `backupPreguicoso` passa
  `withRestore: (run) => metodosGgbQuadro.withoutSnapshots(run)` ao
  `criarBackupShim`.
- `casca-real/backup-shim.mjs`: nova dependência opcional `withRestore`
  (padrão `run => run()`), envolvendo `casca_copia_aplicar` +
  `recarregarAposRestaurar` em `aplicarRestauracao`
  (`study-backup-host.cjs:42`).
- `casca.html`: regenerado pelo gerador oficial (`scripts/gerar-shim-casca.mjs`);
  CSP `sha256-X7MxDwzOZqdpain8+g+dI4KqDTnmNc+ey3E7/Syx9cg=` →
  `sha256-KSi3K4wxkfiv8rFMoCI4gicuvE3mSKLSNNSJVsiSYnI=` (3 ocorrências);
  arquivo `sha256 212ee60f5fd50df7384ff22d158d9d5e374e327d641cb22718c863d4969d8e37`.
- `tests/casca-ggb-restauro-serial.test.mjs`: 4 testes comportamentais novos
  (suspensão de snapshots + captura em voo stale + `finally`; restauros
  seguidos por época com só o último aplicando; Livre gravando rascunho do
  workspace e campos do layout; backup restaurando com snapshots suspensos).

## Vermelho → verde

- **Vermelho antes do produto** (`node --test
  tests/casca-ggb-restauro-serial.test.mjs`; log
  `/private/var/folders/fm/lz1skly97bd4xw55p7hr9ytr0000gn/T/opencode/ggb-restauro-vermelho.log`,
  17/12 05:43): exit 1; `ℹ tests 4`, `ℹ pass 0`, `ℹ fail 4`. Falhas reais:
  1. `withoutSnapshots`: não existia no `desk` (stub do Proxy devolveu
     `undefined`, callback nem rodou);
  2. restauros seguidos: os 3 restauros foram enviados de uma vez à página
     (`restaurados.length` 3 em vez de 1) — sem fila nem época em voo;
  3. Livre: registro do workspace ficou com `draft: 'rascunho velho'` em vez
     de `'rascunho do layout'`;
  4. backup: snapshot pedido dentro do `casca_copia_aplicar` devolveu
     `{saved:true,size:8}` em vez de `{saved:false,reason:'unavailable'}`.
- **Verde do novo** (`ggb-restauro-verde.log`, 17/12 05:46): exit 0;
  `ℹ tests 4`, `ℹ pass 4`, `ℹ fail 0`, `duration_ms 180.36625`.
- **Vizinhos** (`ggb-restauro-vizinhos.log`, 17/12 05:47): 13 arquivos
  (novo + `casca-ggb-captura-epoca`, `casca-ggb-snapshot-origem`,
  `casca-ggb-cache-fiel`, `casca-ggb`, `casca-ggb01-shot`, `casca-ggb05-rede`,
  `casca-restauro-curso-fiel`, `casca-restauro-estado-fiel`,
  `casca-restauro-layout-fiel`, `casca-restauro-sessao-fiel`,
  `casca-restaurar-curso`, `casca-b11-r3-backup`): exit 0; `ℹ tests 69`,
  `ℹ pass 69`, `ℹ fail 0`, `duration_ms 24421.422625`.

## Gates (árvore final)

- `npm test` inteiro em bash (`ggb-restauro-npm-test.log`, 17/12 05:49):
  exit 0; `ℹ tests 1061`, `ℹ suites 9`, `ℹ pass 1058`, `ℹ fail 0`,
  `ℹ cancelled 0`, `ℹ skipped 3`, `ℹ todo 0`, `duration_ms 45531.3105`
  (1057 anteriores + 4 novos).
- `npm run check` (`ggb-restauro-check.log`): exit 0;
  `check: sintaxe ok em 404 arquivos.` (403 + 1 teste novo).
- `npm run verify:fidelidade` (`ggb-restauro-fidelidade.log`): exit 0;
  `verify:fidelidade: ok — 673 arquivos conferem com desk/src v1.5.3 (nenhum byte divergiu).`
- Gerador 2× após a última edição do shim (`ggb-restauro-gerador1.log` e
  `ggb-restauro-gerador2.log`, 17/12 05:48):
  - 1ª: `gerar-shim-casca: CSP sha256-X7MxDwzOZqdpain8+g+dI4KqDTnmNc+ey3E7/Syx9cg=
    -> sha256-KSi3K4wxkfiv8rFMoCI4gicuvE3mSKLSNNSJVsiSYnI= (3 ocorrências)`;
  - 2ª: `gerar-shim-casca: shim inalterado
    (sha256-KSi3K4wxkfiv8rFMoCI4gicuvE3mSKLSNNSJVsiSYnI=)`.
- `git diff --check`: exit 0. Rust não mudou; não rodado. Disco `/` ao fim:
  `df -k /` 28.388.724 KiB livres (~27,1 GiB).

## Lacunas / observações

- **Sem app/fiel/build por regra**: a prova são os fakes de página/ponte e o
  `desk` real do shim; o applet GeoGebra real em WKWebView não foi exercitado.
  O porte não usa `executeJavaScript`: a espera até o applet ficar pronto fica
  na sonda/`aoPronto` do port (o `RESTORE_SCRIPT` fiel espera dentro da página)
  e o re-carimbo de época vai por `postMessage` (`epoca`), FIFO na mesma janela.
- **`persistFreeSession`**: o snapshot da Livre viva regrava registro
  (rascunho/caminho) e layout via `livreSessoes.persistirSessao`, mas não refaz
  `quadro[free:<id>]` com `restoreQuadro`/atividades como
  `free-session-host.cjs:151-153`; isso segue na hidratação e nos métodos de
  material/abertura. O teste cobre rascunho/rev do workspace e os campos do
  layout; `pdfs`/quadro vindos de `aoMaterialLivreGerado` não têm teste
  dedicado nesta fatia.
- **`withoutSnapshots`**: `captures.clear()` foi provado pela captura em voo
  que vira `stale`; a limpeza de `snapshotVivo` (`liveSnapshot=null`) está
  portada, mas não tem teste dedicado de `saveRefused`/`tooBig`.
- **`restauroInFlightEpoch`**: o porte mantém `restaurandoEmVooNaEpoca === epoca`
  para deduplicar o mesmo epoch; `restaurando` sobrevive a `aoCarregarDocumento`
  e `resetRestored`, como no fiel. O caso de restauro que falha e é reaberto
  continua tentando de novo (não marca `restaurado` antes do sucesso).
- **Tamanho**: `casca-real/ggb-quadro.mjs` passou de 498 para 551 linhas (+53
  líquidas; o diff de produto somou 111 inserções/46 remoções nos três scripts,
  abaixo de ~150 linhas). Fica acima da diretriz de 500 linhas de arquivo do
  REGRAS.md; registrado aqui em vez de comprimir o código.

## Progresso datado

- 17/12/2026 05:42 BRT — leitura das regras, skills, fiel (`geogebra-host.cjs`,
  `course-state-host.cjs`, `free-session-host.cjs`, `study-backup-host.cjs`,
  `main.cjs`) e porte (`ggb-quadro.mjs`, `shim-boot.mjs`, `backup-shim.mjs`,
  `livre-metodos.mjs`).
- 17/12/2026 05:43 BRT — 4 testes novos escritos e vermelho rodado (exit 1;
  4/4 falham por comportamento ausente).
- 17/12/2026 05:46 BRT — implementação do restauro serializado por época,
  `withoutSnapshots` (snapshots + backup) e `persistFreeSession` no snapshot da
  Livre; verde novo (4/4) e vizinhos (69/69).
- 17/12/2026 05:50 BRT — `casca.html` regenerado 2× (2ª inalterada), gates
  finais (`npm test` 1061/1058/0/3, `check` 404, `verify:fidelidade` 673),
  relatório e commit local sem push.
