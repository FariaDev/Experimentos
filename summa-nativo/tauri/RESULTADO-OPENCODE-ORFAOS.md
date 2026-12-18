# RESULTADO — opencode-orfaos: recolher o `opencode serve` órfão da sessão morta

Data: 18/12/2026. Worktree `/Volumes/Hd 1tb/summa-slices/turno-reabrir`, branch
`t3/opencode-orfaos`, base fase-1 `15f0f13f0c5ac928d8606e5ba258787fe9c8f95a`.
Commits de código: `6ec61683fdcdde040f48e251627702e042f7643c` (porte),
`2b266e1c3d674adecd6b812740e745eb51cf0e53` (teste de integração sem supor segundo
diferente no `ps` e diagnóstico de retry) e
`d0fd9aa57d9e3b11d3079286b33def41cbf8e7a0` (existência no Windows como o
`uv_kill(pid, 0)` do libuv, achado do 2º run de CI).
**CI verde no SHA de código `d0fd9aa57d9e3b11d3079286b33def41cbf8e7a0`: run
[50318517918](https://github.com/FariaDev/Experimentos/actions/runs/50318517918)** —
jobs `instaladores (macos)`, `instaladores (windows)`, `instaladores (linux)`,
`checagem rápida` nos 3 SOs, `notificacao Linux`, `dois monitores Linux` e
`confirmar SHA` todos `success`. O commit deste relatório é só Markdown
(`[skip ci]`), sem mudar código.
Nenhuma crate/feature nova; `casca-real/src`, isolamento, CSP, updater, allowlist,
`MODULO.txt` e workflow intocados; `casca.html` não foi gerado/mexido.

## O que foi portado (1.5.3 só leitura → porte)

Módulo novo `summa-nativo/tauri/src-tauri/src/opencode_orfaos.rs` (499 linhas,
sem testes) + testes em `opencode_orfaos_testes.rs`; `opencode_processo.rs` ganhou
o ciclo de registro/limpeza/stop; `lib.rs` só ganhou `mod`, a medição da âncora no
`run()` e a chamada única de `sweepAtBoot` no `setup` (4 linhas).

| 1.5.3 (`desk/src/agents/...`, `desk/main.cjs`) | Porte Rust | Observação |
|---|---|---|
| `opencode-orphans.cjs:37,39,41,44,48` constantes `LEDGER_FILE`, `MESA_SERVE_ARGS`, `ESCALATE_AFTER_MS=2000`, `PROCESS_INFO_TIMEOUT_MS=2000`, `TASKKILL_TIMEOUT_MS=1000` | `opencode_orfaos.rs:16-23` | mesmos valores e mesmos nomes de arquivo/args |
| `opencode-orphans.cjs:68-96` `ledgerPath`/`readEntry` (pid>1, pgid fallback, ownerPid positivo, campos ausentes viram texto vazio, `stopping===true`) | `caminho_ledger`, `ler_entrada` (`:32,50`) | mesmo `<runtime>/opencode-servers.json`; JSON de 1.5.3 lido pelo porte (inclusive `pid`/`pgid` como string, `pgid` estragado cai no pid) e vice-versa |
| `opencode-orphans.cjs:107-129` `writeEntry` (tmp + rename atômico, `<arquivo>.<pid>.tmp`, ordem das chaves, normalizações, pid<=1 recusa) | `gravar_entrada` (`:65`) | `serde_json` com `rename` explícito na ordem pid, pgid, binary, commandLine, startTime, ownerPid, ownerStartTime, stopping; o tmp leva o pid de quem grava |
| `opencode-orphans.cjs:132-134` `clearEntry` | `limpar_entrada` (`:80`) | remove ignorando ausência |
| `opencode-orphans.cjs:149-154` `markEntryStopping` (só mesmo pid + mesma hora) | `marcar_parando` (`:87`) | não toca registro de outra Mesa |
| `opencode-orphans.cjs:163-169` `clearEntryIfMatches` (pid e startTime quando dado; startTime vazio casa por pid) | `limpar_se_bate` (`:81`) | usado no stop, na escalada e no descarte |
| `opencode-orphans.cjs:172-291` `hasMesaArgs`, `baseName` (`.exe/.cmd/.bat`), `serveBinaryFromCommandLine`, `isMesaServe`, `shimTargetPath` (`opencode2`→`opencode`/`opencode.exe`), `sameProgramPath`, `headSuffix` (caminho com espaço), `isShimTargetServe`, `isAnnotatedServe` (mesma hora E comando/binário) | `partes_com_args`/`tem_args_mesa`, `nome_base`, `binario_do_serve`, `eh_serve_mesa`, `alvo_shim_path`, `normalizar_caminho`/`mesmo_caminho`, `sufixo_cabeca`, `eh_alvo_shim_serve`, `esta_anotado_serve` (`:96-157`) | cobre binário direto, script com shebang, shim `opencode2` e caminho com espaço; processo fora do ledger nunca entra |
| `opencode-orphans.cjs:293-334` `readWindowsProcessInfo` (PowerShell `Get-CimInstance Win32_Process`, `ToFileTimeUtc`, JSON) e `readProcessInfo` (POSIX `ps -p PID -o lstart= -o command=` com `LC_ALL=C`); timeout de 2000 ms; saída inválida vira null | `script_powershell`, `interpretar_powershell`, `interpretar_ps`, `ler_info_com`, `ler_info_processo`, `executar_com_prazo` (`:165-225`) | mesmos argumentos e mesmos limites de tempo; `executar_com_prazo` mata o leitor no estouro e não prende o app |
| `opencode-orphans.cjs:341-351` `processExists` (`process.kill(pid,0)`; EPERM conta vivo) | `processo_existe`/`existe_no_so` (`opencode_orfaos.rs:348-365`) | POSIX `kill(pid,0)` + EPERM; Windows como o `uv_kill(pid,0)` do libuv: `OpenProcess(QUERY_LIMITED|SYNCHRONIZE)`, `GetExitCodeProcess == STILL_ACTIVE (259)` e `WaitForSingleObject(...,0) == WAIT_TIMEOUT (258)`; ACCESS_DENIED=5 conta vivo; pid<=1 nem chama OS |
| `opencode-orphans.cjs:353-386` `killGroup` (POSIX grupo `-pgid`, ESRCH ok; Windows `taskkill /PID /T /F` com prazo 1000 ms, `windowsHide`, erro silencioso; pid/pgid <=1 nunca sinaliza; `pgid` inválido cai no pid) | `matar_grupo`, `matar_grupo_com` (`:367-404`) | `matar_grupo_com` é testável por injeção do executor (`taskkill`); no POSIX `kill(-pgid, 15/9)` com guarda dupla; `sinalizar_direto` (`:405`) reproduz `signalServeChild` sem prova (`opencode-serve-stop.cjs:19-27`) |
| `opencode-orphans.cjs:388-411` `ownerStillRuns` (sem prova de hora: existe = viva; com hora: compara `startTimesMatch`; leitura falha cai em existe; na dúvida viva) | `dono_vivo` (`:433-441`) | mesmo critério; dono vivo nunca é tocado e registro fica |
| `opencode-orphans.cjs:413-446` `scheduleEscalation` (timer `unref`, re-lê identidade, `SIGKILL` no grupo se bateu, limpa só o próprio registro; sem leitura/`exists` falso guarda registro; pid reciclado não mata) | `agendar_escalada` (`:442-454`) | timer = thread destacada (`MundoReal::agendar`), não segura o processo; callback faz exatamente a mesma prova e limpeza |
| `opencode-orphans.cjs:448-492` `sweepOrphans` (sem ledger nem lê processo; dono vivo mantém; pid morto limpa; sem prova mantém; sem hora mantém; identidade errada descarta; SIGTERM já + escalada em timer; motivo de cada skip e listener `done`) | `recolher_orfas` (`:455-475`) com trait `Mundo` (`:414-431`) | mesmas ordens e mesmas frases de motivo (`a Mesa dona...`, `processo não existe mais`, `sem prova...`, `sem hora...`, `a linha de comando...`, `o SIGTERM não pôde ser enviado`) |
| `opencode-owner-time.cjs:48,54,57-111` `START_TIME_TOLERANCE_MS=3000`, âncora `BOOT_START_MS`, `formatLstart` (locale C/hora local), `processStartTime` (POSIX lstart / Windows FileTime UTC 100 ns), `startTimeMs`, `startTimesMatch` (tolerância 3 s) | `Relogio`, `marcar_inicio` (chamada em `lib.rs:1844`), `ancora_boot`, `process_start_time`, `relogio_do_boot`, `formatar_lstart`, `partes_locais` (`localtime_r`/`mktime` no Unix), `start_time_ms`, `start_times_match` (`:228-337`) | âncora medida uma vez no arranque do processo (não na gravação), como o módulo 1.5.3; FileTime com o mesmo arredondamento `Math.round` em f64; tolerância de 3 s cobre o erro real do `ps` |
| `opencode-process.cjs:303-325` grava o registro logo após o spawn (pid, pgid, binary do comando real, commandLine, startTime da 1ª/2ª leitura, ownerPid, ownerStartTime da leitura do dono ou fallback de relógio, `stopping:false`), loga `ledger não gravado: ...` se falhar | `opencode_processo.rs:337-376` `iniciar` + `entrada_do_filho` (`opencode_orfaos.rs:338-349`), `relogio_do_boot` | 2 tentativas de leitura por processo (`PROCESS_INFO_ATTEMPTS=2`); fallback do dono nunca fica vazio; grava no runtime (`raiz_runtime`), mesmo arquivo; falha de gravação loga a frase fiel e o app segue |
| `opencode-process.cjs:330-335,431-438` limpa só o próprio registro na saída/erro/falha de spawn | `FilhoServe::vivo`/`limpar_ledger` em `opencode_processo.rs:154-161`; `Drop` | `limpar_se_bate` exige pid+hora; `iniciar` mantém `LedgerVivo` só com a entrada gravada |
| `opencode-process.cjs:342-406` `childIdentity`, `markStopping`, `requestStop` (SIGTERM; prova `ours`→grupo, `unproven`→filho direto), `stop` (SIGTERM, carência 2000 ms, re-prova, SIGKILL, 500 ms; ledger `stopping` fica sem saída confirmada; `not-ours` não sinaliza; limpa só registro próprio) | `FilhoServe::identidade`, `sinalizar`, `impl Drop for FilhoServe` (`opencode_processo.rs:129-259`) | `Drop` faz o mesmo roteiro de forma síncrona; no POSIX `sinalizar_direto` manda só ao pid quando não há prova; no Windows `taskkill /T /F` como a 1.5.3; sem saída confirmada o registro `stopping` fica para a próxima abertura |
| `opencode-serve-owner.cjs:402-412` `sweepAtBoot` (roda uma vez na partida; chama sweep; loga cada recolhido e cada skip; catch loga `recolha de órfãos falhou: ...` e devolve vazio) + `main.cjs:160` (`openCodeTutor.sweepAtBoot()` no `whenReady`) | `logar_recolha`, `recolher_e_logar`, `recolher_na_partida` (`opencode_orfaos.rs:476-498`); chamada em `lib.rs:2032` no `setup` após a migração | só as 4 frases de log da 1.5.3 (`servidor órfão da Mesa recolhido (pid N)`, `registro velho não recolhido (pid N: motivo)`, `recolha de órfãos falhou: ...`, `ledger não gravado: ...`), área `opencode`, nível `info` pelo `desklog`; sem diag/`eprintln` novo |

## Segurança e o que grava em disco

- Só encerra pid que está no NOSSO `<runtime>/opencode-servers.json`, com dono morto, hora de
  início igual (ou nos 3 s do `startTimesMatch` só para julgar o dono) e linha de comando/binário
  provados por `esta_anotado_serve`; `pid`/`pgid` <= 1 nunca chegam ao OS (`sinalizavel` em todas
  as portas), nunca há busca por nome e nenhum `pkill`.
- Para os testes, os fakes nomeados entram por parâmetro: `MundoFalso` (ler/existe/matar/agendar,
  com estado em `Mutex`), `LeituraFalsa` (duas tentativas/relógio), `Relogio` injetado (agora,
  uptime, bootStartMs e plataforma) e executor falso de `ps`/PowerShell/`taskkill`. A integração
  sobe um processo falso criado pelo próprio teste no `tempfile::tempdir()` (runtime temporário
  `<tmp>/runtime`), com `LEARNING_DESK_RUNTIME` removido do ambiente dos filhos; nenhum teste lista
  processos, abre `~/.local/share/opencode` ou sinaliza processo que não criou. A guarda de limpeza
  do teste só mata o pid anunciado pelo ajudante/`vizinho` e confere identidade/linha de comando.
- **Ledger dentro da casca isolada nos testes:** o teste de integração confere
  `runtime.starts_with(&dir)` e lê `<tmp>/runtime/opencode-servers.json`; a chamada real
  `recolher_na_partida(<tmp>)` escreve o log em `<tmp>/desk.log` e o assert confere que só há uma
  linha `area=opencode` (a frase da recolha). Nenhuma prova usa `SUMMA_NATIVO_CASCA_DIR` real nem
  a home real. O fake `fake-opencode.mjs` não recebe `FAKE_OPENCODE_LOG` nos testes (não grava
  arquivo); o teste do servidor teimoso escreve só `<tmp>/orfao-ignora-sigterm.cjs` e apaga o
  `tempdir` no fim. Testes unitários usam `std::env::temp_dir()/summa-orfaos-<nome>-<pid>` e
  apagam no fim (`fs::remove_dir_all`).
- Escritas em produção: `<runtime>/opencode-servers.json` (rename atômico de
  `<runtime>/opencode-servers.json.<pid>.tmp`), remoção do mesmo; `<dir_casca>/desk.log` só quando
  `recolher_na_partida` loga (frases acima) ou falha de ledger; não há senha/chave no ledger
  (só pid/pgid/caminhos/commandLine/startTime/datas/stopping). `opencode-workspaces` continua como
  antes em `iniciar`.

## Reprodução, prova vermelha/verde e gates

- **Vermelho na base (primeiro passo):** com o módulo stub `recolher_na_partida` no-op e o
  `iniciar` da base (sem ledger/recolha), o teste de integração subiu `fake-opencode.mjs` pelo
  ajudante dono, matou o dono com SIGKILL e a partida seguinte não recolheu:
  ```
  running 1 test
  thread 'opencode_orfaos::testes_orfaos::partida_seguinte_recolhe_so_o_orfao_do_ledger_e_preserva_o_vizinho' (78000273) panicked at src/opencode_orfaos_testes.rs:110:5:
  a partida seguinte deveria recolher o órfão 529
  test result: FAILED. 0 passed; 1 failed; 0 ignored; 0 measured; 0 filtered out; finished in 5.14s
  ```
  O servidor falso (`pid 529`) continuou vivo depois do SIGKILL do dono; o vizinho fora do ledger
  também. (O stub e a prova vermelha não foram commitados; a árvore final tem a implementação.)
- **Verde depois:** `CARGO_TARGET_DIR=/Volumes/Hd 1tb/summa-slices/orq5/target-agentes
  /Volumes/Hd 1tb/summa-slices/turno-reabrir/summa-nativo/comum/pesado.sh cargo test --lib --offline`
  → `test result: ok. 468 passed; 0 failed; 1 ignored; 0 measured; 0 filtered out; finished in 3.32s`.
  Os 27 testes de `opencode_orfaos::testes_orfaos` cobrem: linha de comando/shebang/shim
  `opencode2`/extensões Windows; prova de identidade; EXE/CMD/BAT; leitura `ps`/PowerShell com
  argumentos, `LC_ALL=C` e prazos; parsers; servidor encerrado com SIGTERM e registro apagado;
  SIGTERM que não basta escala para SIGKILL depois da carência; escalada atrasada não apaga ledger
  novo; processo que não é serve/usuário em outra porta não é tocado; PID reutilizado com hora
  diferente; Mesa irmã viva mantém ledger; `stopping` só mesmo pid+hora, dono morto recolhe, dono
  vivo não toca; dono com PID reutilizado; registro sem hora/`ps` estourado guardam; pid
  inexistente limpa; ledger corrompido/ausente não lê processo; JSON/chaves sem senha e ida/volta
  com ledger manual da 1.5.3; pid/pgid <=1 recusados; `taskkill /PID /T /F` prazo 1000 ms;
  `processStartTime`/`match` com tolerância; duas tentativas + relógio/boot; frases de log exatas e
  falha sem lançar; integração com SIGKILL no dono + vizinho de mesma linha de comando vivo; e o
  servidor teimoso que ignora SIGTERM (`cfg(unix)`), que só morre no SIGKILL depois de 2 s e tem o
  ledger limpo em seguida.
- **CI (histórico real):**
  1. run `50302969810` em `6ec61683`: Linux/macOS falharam só na suposição do teste
     (`startTime` do `ps` tem resolução de 1 s: vizinho e servidor nasceram no mesmo segundo);
     Windows falhou na recolha.
  2. run `50314372788` em `2b266e1c`: Linux e macOS verdes; Windows falhou com diagnóstico
     explícito `recolha=Recolha { recolhidos: [], pulados: [Pulado { pid: 8800, motivo: "a Mesa
     dona do servidor ainda está viva" }], ... }`. Causa: no Windows eu usava só
     `OpenProcess(...)`; um handle de processo já terminado continua abrindo, e o dono morto
     parecia vivo. Conferi o `uv_kill(pid, 0)` do Node/libuv (`libuv/src/win/process.c`):
     exige `GetExitCodeProcess == STILL_ACTIVE (259)` **e** `WaitForSingleObject == WAIT_TIMEOUT
     (258)`. Corrigido em `d0fd9aa5` (`existe_no_so` Windows com `OpenProcess(QUERY_LIMITED|
     SYNCHRONIZE)` + os dois checks; ACCESS_DENIED=5 continua "existe", como o EPERM do POSIX).
  3. run `50318517918` em `d0fd9aa5`: **verde nos 3 SOs** (cargo test completo release
     passando, instaladores, gates e provas). O teste também ficou sem `assert_ne!` de segundo,
     com espera de identidade real antes da queda e retry limitado só para `sem prova`/`dona`,
     imprimindo `recolha={...}` em falha.
- **Gate final local no HEAD de código `d0fd9aa5`:** `cargo test --lib --offline` via
  `comum/pesado.sh` com `CARGO_TARGET_DIR=/Volumes/Hd 1tb/summa-slices/orq5/target-agentes`:
  `test result: ok. 468 passed; 0 failed; 1 ignored; 0 measured; 0 filtered out; finished in
  3.05s` (os 2 testes de integração `partida_seguinte_...` passam; 27 testes no módulo).
- Gates locais no HEAD: `git diff --check` ok; `npm run check` (`check: sintaxe ok em 572
  arquivos; guarda-sementes ok`); `npm run verify:fidelidade` (`673 arquivos conferem com
  desk/src v1.5.3`); `npm test` (`tests 1748`, `pass 1745`, `fail 0`, `skipped 3`,
  `duration_ms 179649`); `npm run test:tear` (`200/200 passed, 0 failed (2400 steps)`).

## SIGTERM no app (1.5.3 × porte)

- **1.5.3 (Electron ^45.6.1, `desk/package.json:57`):** o app liga `app.on('before-quit',
  ...)` (`desk/main.cjs:441-466`), que chama `openCodeTutor.stop()` e espera com teto de 3 s
  (`main.cjs:462-466`). No Electron v45.6.1, `shell/browser/electron_browser_main_parts.cc`
  `PostCreateMainMessageLoop()` (bloco `#if BUILDFLAG(IS_POSIX)`) instala
  `InstallShutdownSignalHandlers(base::BindOnce(&Browser::Quit, ...))` para "SIGINT, SIGTERM,
  etc."; logo, em POSIX (macOS/Linux) SIGTERM → `Browser::Quit` → `before-quit` → stop gracioso
  do serve (com o `stopping` no ledger se o app sair antes do fim do teto). No Windows não há
  SIGTERM POSIX; `TerminateProcess`/`taskkill /F` não passa por handler algum.
- **Porte (Tauri 2 / tao 0.38):** `RunEvent::Exit` (`lib.rs:2275-2278`) chama
  `EstadoTutor::parar()`; isso só roda na saída normal do event loop. Tauri/tao/`tauri-runtime-wry`
  não instalam handler de SIGTERM (varredura no código das crates em `~/.cargo/registry` não achou
  `SIGTERM`/`signal_hook`); assim como no Windows, SIGTERM/SIGKILL no POSIX derruba o processo sem
  passar por `Exit`. Não mudei esse caminho: a 1.5.3 não tem handler próprio de sinal (o
  comportamento dela vem do handler POSIX do Electron) e mexer nisso exigiria instalar handler de
  sinal no processo Rust (provável crate nova/`unsafe` de sinal, fora do pedido); a correção do
  órfão é o ledger + recolha na partida, que cobre também SIGKILL, que nenhum handler pega.

## Lacunas / observações honestas

- Não abri o app nem fiz captura (conforme regras); a prova de execução real é o teste de
  integração Rust com o fake criado pelo teste (runtime temporário), mais CI nos três SOs.
- A limpeza imediata do ledger quando o filho morre sozinho com o app ainda aberto não tem um
  watcher de `exit` como no `child.on('exit')` do Node; o registro é limpo na próxima checagem
  (`FilhoServe::vivo()`/`Drop`/próxima partida, que descarta pid morto sem tocar em ninguém). O
  `stopping` e a saída real no stop (`Drop`/`RunEvent::Exit`) estão cobertos.
- `opencode-serve-owner.cjs` tem toda a máquina de concorrência de `acquire`/`cancelStarting`/
  weaken/chaves da 1.5.3; o porte já tinha o dono do servidor em `tutor.rs` (`EstadoTutor`), e o
  pedido delimitou portar `sweepAtBoot` e o registro/limpeza (`opencode-process.cjs`). O ledger e
  o `sweepAtBoot` foram integrados ao `iniciar`/`EstadoTutor` existentes, sem trazer de volta a
  máquina JS de espera por conversa.
- `ps`/PowerShell têm timeout de 2 s como a 1.5.3; se um estouro transitório deixar a recolha sem
  prova, o ledger fica para a próxima abertura por desenho (o teste de integração faz retry
  limitado só para esse caso e para "dona viva", imprimindo `recolha={...}` se falhar). No
  Windows o achado real de CI não era timeout: era `OpenProcess` sozinho considerar vivo handle
  de processo terminado; a correção `d0fd9aa5` aplica o health check do libuv e o run final
  passou nos 3 SOs.
- **Ressalva de execução (processo):** durante a depuração do primeiro vermelho, uma vez, no
  shell, rodei `pkill -f "fake-opencode.mjs serve --hostname 127.0.0.1 --port 0"` para o fake que
  um teste manual meu tinha deixado. O padrão não casa o `opencode serve` real do usuário (o real
  não tem `fake-opencode.mjs` na linha), mas poderia casar fake de teste de outro worktree; não
  usei `pkill` em código nem em teste, e a regra de ouro dos testes é matar somente pid/processo
  criado pelo próprio teste e conferido por identidade/linha de comando (guarda `GuardaOrfao`).
  Fica registrado como falha de execução pontual minha, não repetida.
- O `cargo test --lib --offline` local rodou com
  `CARGO_TARGET_DIR=/Volumes/Hd 1tb/summa-slices/orq5/target-agentes` via `comum/pesado.sh`, como
  pedido (o disco interno não foi usado); a suíte completa de CI (`--locked --release` nos 3 SOs)
  rodou no workflow.

## Diff do app (sem `casca.html`)

```diff
diff --git a/summa-nativo/tauri/src-tauri/src/lib.rs b/summa-nativo/tauri/src-tauri/src/lib.rs
index 6ac59248..b1f883f7 100644
--- a/summa-nativo/tauri/src-tauri/src/lib.rs
+++ b/summa-nativo/tauri/src-tauri/src/lib.rs
@@ -70,6 +70,7 @@ mod retomada;
 mod sobre;
 mod tutor;
 mod opencode_config;
+mod opencode_orfaos;
 mod opencode_processo;
 mod vista;
 
@@ -1840,6 +1841,7 @@ fn reiniciar_atualizacao(
 }
 
 pub fn run() {
+    opencode_orfaos::marcar_inicio();
     // Espelho terminal do `npm run geogebra:offline` fiel
     // (GGB-04-consentimento, DECISÃO nº 1): com `--geogebra-offline`,
     // a oferta de consentimento roda antes da janela e o processo sai
@@ -2026,6 +2028,8 @@ pub fn run() {
             // própria, antes de qualquer uso dela; falha mostra
             // diálogo e encerra sem criar o destino.
             migrar_pasta_propria_uma_vez(app.handle());
+            // `sweepAtBoot` fiel (`desk/main.cjs:160`, `opencode-serve-owner.cjs:402-412`).
+            let _ = opencode_orfaos::recolher_na_partida(&dir_casca());
             use tauri::Manager as _;
             // B.11 phone (DECISÃO D23): o host de celular publica os
             // eventos `phone-event` na janela principal (o `send` da fiel).
diff --git a/summa-nativo/tauri/src-tauri/src/opencode_orfaos.rs b/summa-nativo/tauri/src-tauri/src/opencode_orfaos.rs
new file mode 100644
index 00000000..f4296690
--- /dev/null
+++ b/summa-nativo/tauri/src-tauri/src/opencode_orfaos.rs
@@ -0,0 +1,499 @@
+//! Ledger e recolha do `opencode serve` órfão (1.5.3: `opencode-orphans.cjs`,
+//! `opencode-owner-time.cjs`, `opencode-process.cjs`, `opencode-serve-owner.cjs`): só encerra
+//! pid do NOSSO ledger com comando+hora batendo e dono morto; nunca por nome/pkill, nunca
+//! pid/grupo <= 1. Processo, existência, sinal, relógio e timer entram por parâmetro.
+use std::fs;
+use std::io::Read;
+use std::path::{Path, PathBuf};
+use std::process::{Command, Stdio};
+use std::sync::{Arc, OnceLock};
+use std::time::{Duration, Instant};
+use serde_json::Value;
+pub(crate) const ARQUIVO_LEDGER: &str = "opencode-servers.json";
+pub(crate) const ARGS_SERVE: [&str; 5] = ["serve", "--hostname", "127.0.0.1", "--port", "0"];
+pub(crate) const CARENCIA_MS: u64 = 2000;
+const PRAZO_INFO_MS: u64 = 2000;
+const PRAZO_TASKKILL_MS: u64 = 1000;
+const TOLERANCIA_MS: f64 = 3000.0;
+const OFFSET_WINDOWS_MS: f64 = 11_644_473_600_000.0;
+#[derive(Debug, Clone, PartialEq, Eq, serde::Serialize)]
+pub(crate) struct Entrada {
+    pub pid: u32, pub pgid: u32, pub binary: String,
+    #[serde(rename = "commandLine")] pub command_line: String,
+    #[serde(rename = "startTime")] pub start_time: String,
+    #[serde(rename = "ownerPid")] pub owner_pid: u32,
+    #[serde(rename = "ownerStartTime")] pub owner_start_time: String,
+    pub stopping: bool,
+}
+#[derive(Debug, Clone, PartialEq, Eq)] pub(crate) struct Chave { pub pid: u32, pub start_time: String }
+#[derive(Debug, Clone, PartialEq, Eq)] pub(crate) struct InfoProcesso { pub command_line: String, pub start_time: String }
+#[derive(Debug, Clone, Copy, PartialEq, Eq)] pub(crate) enum Sinal { Term, Kill }
+#[derive(Debug, Clone, PartialEq, Eq)] pub(crate) struct AlvoSinal { pub pid: u32, pub pgid: u32, pub sinal: Sinal }
+#[derive(Debug, Clone, PartialEq, Eq)] pub(crate) struct Recolhido { pub pid: u32, pub pgid: u32 }
+#[derive(Debug, Clone, PartialEq, Eq)] pub(crate) struct Pulado { pub pid: u32, pub motivo: String }
+#[derive(Debug, Clone, Default, PartialEq, Eq)] pub(crate) struct Recolha {
+    pub recolhidos: Vec<Recolhido>, pub pulados: Vec<Pulado>, pub entrada: Option<Entrada>,
+}
+fn sinalizavel(v: i64) -> bool { v > 1 && v <= i32::MAX as i64 }
+fn caminho_ledger(dir: &Path) -> PathBuf { dir.join(ARQUIVO_LEDGER) }
+fn texto(v: Option<&Value>) -> String { v.and_then(Value::as_str).unwrap_or("").to_string() }
+fn inteiro(v: Option<&Value>) -> Option<i64> {
+    let numero = |f: f64| (f.is_finite() && f.fract() == 0.0).then(|| f.clamp(i64::MIN as f64, i64::MAX as f64) as i64);
+    match v? {
+        Value::Number(n) => n.as_i64().or_else(|| numero(n.as_f64()?)),
+        Value::String(s) => { let t = s.trim(); if t.is_empty() { Some(0) } else { numero(t.parse().ok()?) } }
+        Value::Bool(b) => Some(i64::from(*b)),
+        _ => None,
+    }
+}
+/// O registro gravado, ou None sem ledger/JSON inválido/pid <= 1 (`opencode-orphans.cjs:78-96`).
+pub(crate) fn ler_entrada(dir: &Path) -> Option<Entrada> {
+    let parsed: Value = serde_json::from_str(&fs::read_to_string(caminho_ledger(dir)).ok()?).ok()?;
+    let obj = parsed.as_object()?;
+    let pid = inteiro(obj.get("pid"))?;
+    if !sinalizavel(pid) { return None; }
+    let pid = pid as u32;
+    let pgid = inteiro(obj.get("pgid")).filter(|n| sinalizavel(*n)).map(|n| n as u32).unwrap_or(pid);
+    let owner_pid = inteiro(obj.get("ownerPid")).filter(|n| *n > 0 && *n <= i32::MAX as i64).map(|n| n as u32).unwrap_or(0);
+    Some(Entrada {
+        pid, pgid, binary: texto(obj.get("binary")), command_line: texto(obj.get("commandLine")),
+        start_time: texto(obj.get("startTime")), owner_pid, owner_start_time: texto(obj.get("ownerStartTime")),
+        stopping: obj.get("stopping") == Some(&Value::Bool(true)),
+    })
+}
+/// Grava (tmp + rename atômico) na mesma ordem de chaves de `writeEntry` (:107-129).
+pub(crate) fn gravar_entrada(dir: &Path, entrada: &Entrada) -> Result<(), String> {
+    if !sinalizavel(entrada.pid as i64) {
+        return Err(format!("registro de servidor do OpenCode inválido: pid {}, esperado inteiro maior que 1", entrada.pid));
+    }
+    let mut record = entrada.clone();
+    if !sinalizavel(record.pgid as i64) { record.pgid = record.pid; }
+    let json = serde_json::to_string(&record).map_err(|e| e.to_string())?;
+    fs::create_dir_all(dir).map_err(|e| e.to_string())?;
+    let file = caminho_ledger(dir);
+    let mut tmp = file.as_os_str().to_os_string();
+    tmp.push(format!(".{}.tmp", std::process::id()));
+    let tmp = PathBuf::from(tmp);
+    fs::write(&tmp, json).map_err(|e| e.to_string())?;
+    fs::rename(&tmp, &file).map_err(|e| e.to_string())
+}
+pub(crate) fn limpar_entrada(dir: &Path) { let _ = fs::remove_file(caminho_ledger(dir)); }
+pub(crate) fn limpar_se_bate(dir: &Path, chave: &Chave) -> bool {
+    let Some(current) = ler_entrada(dir) else { return false };
+    if current.pid != chave.pid || (!chave.start_time.is_empty() && current.start_time != chave.start_time) { return false; }
+    limpar_entrada(dir);
+    true
+}
+pub(crate) fn marcar_parando(dir: &Path, chave: &Chave) -> bool {
+    let Some(mut current) = ler_entrada(dir) else { return false };
+    if current.pid != chave.pid || current.start_time != chave.start_time { return false; }
+    current.stopping = true;
+    gravar_entrada(dir, &current).is_ok()
+}
+fn termina_com_ascii(texto: &str, sufixo: &str) -> bool {
+    let (b, s) = (texto.as_bytes(), sufixo.as_bytes());
+    b.len() >= s.len() && b[b.len() - s.len()..].eq_ignore_ascii_case(s)
+}
+fn nome_base(valor: &str) -> String {
+    let mut nome = valor.trim_end_matches(['/', '\\']).rsplit(['/', '\\']).next().unwrap_or("");
+    for ext in [".exe", ".cmd", ".bat"] {
+        if termina_com_ascii(nome, ext) { nome = &nome[..nome.len() - 4]; break; }
+    }
+    nome.to_lowercase()
+}
+fn normalizar_caminho(valor: &str) -> String {
+    let mut v = valor.strip_prefix(['"', '\'']).unwrap_or(valor);
+    if v.ends_with('"') || v.ends_with('\'') { v = &v[..v.len() - 1]; }
+    let (mut out, mut barra) = (String::new(), false);
+    for c in v.chars() {
+        let c = if c == '\\' { '/' } else { c };
+        if c == '/' { if !barra { out.push('/'); barra = true; } } else { out.push(c); barra = false; }
+    }
+    if out.ends_with('/') { out.pop(); } out
+}
+fn mesmo_caminho(observado: &str, esperado: &str) -> bool {
+    !observado.is_empty() && !esperado.is_empty() && normalizar_caminho(observado) == normalizar_caminho(esperado)
+}
+fn partes_com_args(command_line: &str) -> Option<Vec<&str>> {
+    let partes: Vec<&str> = command_line.trim().split_whitespace().collect();
+    let n = ARGS_SERVE.len();
+    if partes.len() <= n || partes[partes.len() - n..] != ARGS_SERVE { return None; }
+    Some(partes[..partes.len() - n].to_vec())
+}
+fn tem_args_mesa(command_line: &str) -> bool { partes_com_args(command_line).is_some() }
+fn sufixo_cabeca(head: &[&str], target: &str) -> Option<String> {
+    if target.is_empty() { return None; }
+    (0..head.len()).find(|i| mesmo_caminho(&head[*i..].join(" "), target)).map(|_| target.to_string())
+}
+pub(crate) fn binario_do_serve(command_line: &str, fallback: &str) -> String {
+    let Some(head) = partes_com_args(command_line) else { return fallback.to_string() };
+    sufixo_cabeca(&head, fallback).or_else(|| head.last().map(|s| (*s).to_string())).unwrap_or_else(|| fallback.to_string())
+}
+fn eh_serve_mesa(command_line: &str, binary: &str) -> bool {
+    let Some(head) = partes_com_args(command_line) else { return false };
+    let esperado = if binary.is_empty() { "opencode".to_string() } else { nome_base(binary) };
+    head.iter().any(|parte| nome_base(parte) == esperado)
+}
+fn alvo_shim_path(binary: &str) -> String {
+    if binary.is_empty() { return String::new(); }
+    let unified = binary.replace('\\', "/");
+    let nome = unified.rsplit('/').next().unwrap_or("");
+    if nome_base(nome) != "opencode2" { return String::new(); }
+    let dir = unified.rfind('/').map(|i| &unified[..=i]).unwrap_or("");
+    let target = if termina_com_ascii(nome, ".cmd") || termina_com_ascii(nome, ".bat") { "opencode.exe" } else { "opencode" };
+    format!("{dir}{target}")
+}
+fn eh_alvo_shim_serve(command_line: &str, binary: &str) -> bool {
+    let Some(head) = partes_com_args(command_line) else { return false };
+    let target = alvo_shim_path(binary);
+    !target.is_empty() && sufixo_cabeca(&head, &target).is_some()
+}
+/// Prova de identidade (`isAnnotatedServe`, :285-291): mesma hora E args/binário.
+pub(crate) fn esta_anotado_serve(entrada: &Entrada, info: &InfoProcesso) -> bool {
+    if entrada.start_time.is_empty() || info.start_time != entrada.start_time { return false; }
+    if !entrada.command_line.is_empty() && info.command_line == entrada.command_line { return true; }
+    if entrada.binary.is_empty() { return tem_args_mesa(&info.command_line); }
+    eh_serve_mesa(&info.command_line, &entrada.binary) || eh_alvo_shim_serve(&info.command_line, &entrada.binary)
+}
+struct SaidaComando { sucesso: bool, stdout: Vec<u8> }
+fn ler_tudo<R: Read + Send + 'static>(mut r: R) -> std::thread::JoinHandle<Vec<u8>> {
+    std::thread::spawn(move || { let mut b = Vec::new(); let _ = r.read_to_end(&mut b); b })
+}
+fn executar_com_prazo(programa: &str, args: &[&str], ambiente: &[(&str, &str)], prazo: Duration) -> Option<SaidaComando> {
+    let mut comando = Command::new(programa);
+    comando.args(args).stdin(Stdio::null()).stdout(Stdio::piped()).stderr(Stdio::piped());
+    for (nome, valor) in ambiente { comando.env(nome, valor); }
+    crate::processo::sem_console(&mut comando);
+    let mut filho = comando.spawn().ok()?;
+    let out = ler_tudo(filho.stdout.take()?);
+    let err = ler_tudo(filho.stderr.take()?);
+    let limite = Instant::now() + prazo;
+    let status = loop {
+        match filho.try_wait() {
+            Ok(Some(status)) => break Some(status),
+            Ok(None) if Instant::now() < limite => std::thread::sleep(Duration::from_millis(5)),
+            _ => { let _ = filho.kill(); let _ = filho.wait(); break None; }
+        }
+    };
+    let stdout = out.join().unwrap_or_default();
+    let _ = err.join();
+    status.map(|status| SaidaComando { sucesso: status.success(), stdout })
+}
+fn script_powershell(pid: u32) -> String {
+    format!("$p=Get-CimInstance Win32_Process -Filter \"ProcessId={pid}\"; if($p){{[pscustomobject]@{{commandLine=$p.CommandLine;startTime=[string]$p.CreationDate.ToFileTimeUtc()}}|ConvertTo-Json -Compress}}")
+}
+fn interpretar_ps(bruto: &str) -> Option<InfoProcesso> {
+    let mut linha = bruto;
+    if let Some(sem) = linha.strip_suffix('\n') { linha = sem.strip_suffix('\r').unwrap_or(sem); }
+    let bytes = linha.as_bytes();
+    if bytes.len() < 25 { return None; }
+    let b = &bytes[..24];
+    let (maius, minus, dig) = (|c: u8| c.is_ascii_uppercase(), |c: u8| c.is_ascii_lowercase(), |c: u8| c.is_ascii_digit());
+    let digits4 = |s: &[u8]| s.iter().all(|c| dig(*c));
+    let ok = maius(b[0]) && minus(b[1]) && minus(b[2]) && b[3] == b' ' && maius(b[4]) && minus(b[5]) && minus(b[6]) && b[7] == b' '
+        && (b[8] == b' ' || dig(b[8])) && dig(b[9]) && b[10] == b' ' && dig(b[11]) && dig(b[12]) && b[13] == b':'
+        && dig(b[14]) && dig(b[15]) && b[16] == b':' && dig(b[17]) && dig(b[18]) && b[19] == b' ' && digits4(&b[20..24]);
+    if !ok || !bytes[24].is_ascii_whitespace() { return None; }
+    let command_line = linha[24..].trim();
+    (!command_line.is_empty()).then(|| InfoProcesso { command_line: command_line.to_string(), start_time: linha[..24].to_string() })
+}
+fn interpretar_powershell(bruto: &str) -> Option<InfoProcesso> {
+    let texto = bruto.trim();
+    if texto.is_empty() { return None; }
+    let parsed: Value = serde_json::from_str(texto).ok()?;
+    let command_line = parsed.get("commandLine")?.as_str()?;
+    let start_time = match parsed.get("startTime")? {
+        Value::String(s) if !s.is_empty() => s.clone(),
+        Value::Number(n) if n.as_f64().unwrap_or(0.0) != 0.0 => n.to_string(),
+        _ => return None,
+    };
+    Some(InfoProcesso { command_line: command_line.trim().to_string(), start_time })
+}
+type Executor<'a> = dyn Fn(&str, &[&str], &[(&str, &str)], Duration) -> Option<SaidaComando> + 'a;
+fn ler_info_com(pid: u32, windows: bool, executar: &Executor<'_>) -> Option<InfoProcesso> {
+    if pid == 0 { return None; }
+    let prazo = Duration::from_millis(PRAZO_INFO_MS);
+    if windows {
+        let script = script_powershell(pid);
+        let saida = executar("powershell", &["-NoProfile", "-Command", &script], &[], prazo)?;
+        return saida.sucesso.then(|| interpretar_powershell(&String::from_utf8_lossy(&saida.stdout)))?;
+    }
+    let alvo = pid.to_string();
+    let saida = executar("ps", &["-p", &alvo, "-o", "lstart=", "-o", "command="], &[("LC_ALL", "C")], prazo)?;
+    saida.sucesso.then(|| interpretar_ps(&String::from_utf8_lossy(&saida.stdout)))?
+}
+pub(crate) fn ler_info_processo(pid: u32) -> Option<InfoProcesso> { ler_info_com(pid, cfg!(windows), &executar_com_prazo) }
+#[derive(Debug, Clone, Copy, PartialEq, Eq)] pub(crate) enum Plataforma { Posix, Windows }
+#[derive(Debug, Clone, Default)] pub(crate) struct Relogio {
+    pub agora_ms: Option<f64>, pub uptime_ms: Option<f64>, pub boot_start_ms: Option<f64>, pub plataforma: Option<Plataforma>,
+}
+static ANCORA_BOOT_MS: OnceLock<i64> = OnceLock::new();
+fn agora_ms() -> i64 {
+    std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).map(|d| d.as_millis() as i64).unwrap_or(0)
+}
+/// Mede a âncora de parede no boot (`BOOT_START_MS`, `opencode-owner-time.cjs:54`); chamar em `run()`.
+pub(crate) fn marcar_inicio() { let _ = ANCORA_BOOT_MS.set(agora_ms()); }
+fn ancora_boot() -> i64 { *ANCORA_BOOT_MS.get_or_init(agora_ms) }
+#[cfg(unix)]
+#[repr(C)]
+struct Tm {
+    sec: i32, min: i32, hour: i32, mday: i32, mon: i32, year: i32, wday: i32, yday: i32, isdst: i32,
+    gmtoff: std::ffi::c_long, zone: *const std::ffi::c_char,
+}
+#[cfg(unix)]
+extern "C" {
+    fn kill(pid: i32, sig: i32) -> i32;
+    fn localtime_r(t: *const i64, tm: *mut Tm) -> *mut Tm;
+    fn mktime(tm: *mut Tm) -> i64;
+}
+#[cfg(unix)]
+fn partes_locais(ms: i64) -> (i64, i32, i32, i32, i32, i32, i32) {
+    let mut tm: Tm = unsafe { std::mem::zeroed() };
+    let t = ms.div_euclid(1000);
+    if unsafe { !localtime_r(&t, &mut tm).is_null() } {
+        (tm.year as i64 + 1900, tm.mon + 1, tm.mday, tm.hour, tm.min, tm.sec, tm.wday)
+    } else { (1970, 1, 1, 0, 0, 0, 4) }
+}
+#[cfg(not(unix))]
+fn partes_locais(ms: i64) -> (i64, i32, i32, i32, i32, i32, i32) {
+    let (dias, resto) = (ms.div_euclid(86_400_000), ms.rem_euclid(86_400_000) / 1000);
+    let z = dias + 719_468;
+    let era = (if z >= 0 { z } else { z - 146_096 }) / 146_097;
+    let doe = z - era * 146_097;
+    let yoe = (doe - doe / 1460 + doe / 36_524 - doe / 146_096) / 365;
+    let doy = doe - (365 * yoe + yoe / 4 - yoe / 100);
+    let mp = (5 * doy + 2) / 153;
+    let (dia, mes) = (doy - (153 * mp + 2) / 5 + 1, if mp < 10 { mp + 3 } else { mp - 9 });
+    (yoe + era * 400 + i64::from(mes <= 2), mes as i32, dia as i32, (resto / 3600) as i32, ((resto % 3600) / 60) as i32, (resto % 60) as i32, (dias + 4).rem_euclid(7) as i32)
+}
+fn formatar_lstart(ms: i64) -> String {
+    let (ano, mes, dia, hora, min, seg, wday) = partes_locais(ms);
+    let dias = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]; let meses = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
+    format!("{} {} {:2} {:02}:{:02}:{:02} {}", dias[wday.rem_euclid(7) as usize], meses[(mes - 1).rem_euclid(12) as usize], dia, hora, min, seg, ano)
+}
+/// `processStartTime` (`opencode-owner-time.cjs:74-85`) sem consultar `ps`/CIM.
+pub(crate) fn process_start_time(relogio: &Relogio) -> String {
+    let plataforma = relogio.plataforma.unwrap_or(if cfg!(windows) { Plataforma::Windows } else { Plataforma::Posix });
+    let start_ms = match relogio.boot_start_ms {
+        Some(b) => b,
+        None if relogio.agora_ms.is_none() && relogio.uptime_ms.is_none() => ancora_boot() as f64,
+        None => relogio.agora_ms.unwrap_or_else(|| agora_ms() as f64) - relogio.uptime_ms.unwrap_or(0.0),
+    };
+    if plataforma == Plataforma::Windows { return format!("{:.0}", ((start_ms + OFFSET_WINDOWS_MS) * 10_000.0).round()); }
+    formatar_lstart(((start_ms / 1000.0).round() * 1000.0) as i64)
+}
+pub(crate) fn relogio_do_boot() -> Relogio {
+    let plataforma = if cfg!(windows) { Plataforma::Windows } else { Plataforma::Posix };
+    Relogio { boot_start_ms: Some(ancora_boot() as f64), plataforma: Some(plataforma), ..Relogio::default() }
+}
+fn nome_mes(token: &str) -> Option<i64> {
+    let m = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
+    m.iter().position(|x| *x == token.to_ascii_lowercase()).map(|i| i as i64 + 1)
+}
+fn start_time_ms(valor: &str) -> Option<f64> {
+    let texto = valor.trim();
+    if texto.is_empty() { return None; }
+    if texto.len() >= 15 && texto.bytes().all(|b| b.is_ascii_digit()) {
+        let ft: f64 = texto.parse().ok()?;
+        return ft.is_finite().then(|| ft / 10_000.0 - OFFSET_WINDOWS_MS);
+    }
+    let tokens: Vec<&str> = texto.split_whitespace().collect();
+    let (mes_tok, dia_tok, hora_tok, ano_tok) = match tokens.len() {
+        5 if tokens[0].len() == 3 && tokens[0].bytes().all(|b| b.is_ascii_alphabetic()) => (tokens[1], tokens[2], tokens[3], tokens[4]),
+        4 => (tokens[0], tokens[1], tokens[2], tokens[3]), _ => return None,
+    };
+    let mes = nome_mes(mes_tok)?;
+    let (dia, ano): (i32, i64) = (dia_tok.parse().ok()?, ano_tok.parse().ok()?);
+    let partes: Vec<&str> = hora_tok.split(':').collect();
+    if partes.len() != 3 || !(1..=31).contains(&dia) || !(1000..=9999).contains(&ano) { return None; }
+    let (hora, min, seg): (i32, i32, i32) = (partes[0].parse().ok()?, partes[1].parse().ok()?, partes[2].parse().ok()?);
+    if !(0..=23).contains(&hora) || !(0..=59).contains(&min) || !(0..=59).contains(&seg) { return None; }
+    #[cfg(unix)]
+    {
+        let mut tm: Tm = unsafe { std::mem::zeroed() };
+        tm.sec = seg; tm.min = min; tm.hour = hora; tm.mday = dia; tm.mon = (mes - 1) as i32; tm.year = (ano - 1900) as i32; tm.isdst = -1;
+        let s = unsafe { mktime(&mut tm) };
+        return (s != -1).then(|| s as f64 * 1000.0);
+    }
+    #[cfg(not(unix))]
+    {
+        let y = if mes <= 2 { ano - 1 } else { ano };
+        let era = (if y >= 0 { y } else { y - 399 }) / 400;
+        let yoe = y - era * 400;
+        let doy = (153 * ((mes + 9) % 12) + 2) / 5 + i64::from(dia) - 1;
+        let dias = era * 146_097 + yoe * 365 + yoe / 4 - yoe / 100 + doy - 719_468;
+        Some((dias * 86_400_000 + i64::from(hora) * 3_600_000 + i64::from(min) * 60_000 + i64::from(seg) * 1000) as f64)
+    }
+}
+/// `startTimesMatch` (`opencode-owner-time.cjs:106-111`), tolerância de 3000 ms.
+pub(crate) fn start_times_match(left: &str, right: &str) -> bool {
+    if left == right { return true; }
+    match (start_time_ms(left), start_time_ms(right)) {
+        (Some(l), Some(r)) => (l - r).abs() <= TOLERANCIA_MS,
+        _ => false,
+    }
+}
+pub(crate) fn entrada_do_filho(filho_pid: u32, binario_configurado: &str, ler: &dyn Fn(u32) -> Option<InfoProcesso>, relogio: &Relogio) -> Entrada {
+    let duas = |pid| (0..2).find_map(|_| ler(pid));
+    let filho = duas(filho_pid);
+    let dono = duas(std::process::id());
+    let command_line = filho.as_ref().map(|i| i.command_line.clone()).unwrap_or_default();
+    let start_time = filho.as_ref().map(|i| i.start_time.clone()).unwrap_or_default();
+    let owner_start_time = dono.map(|i| i.start_time).filter(|s| !s.is_empty()).unwrap_or_else(|| process_start_time(relogio));
+    Entrada {
+        pid: filho_pid, pgid: filho_pid, binary: binario_do_serve(&command_line, binario_configurado), command_line, start_time,
+        owner_pid: std::process::id(), owner_start_time, stopping: false,
+    }
+}
+pub(crate) fn processo_existe(pid: u32) -> bool { sinalizavel(pid as i64) && existe_no_so(pid) }
+#[cfg(unix)] fn existe_no_so(pid: u32) -> bool {
+    let Ok(p) = i32::try_from(pid) else { return false };
+    if unsafe { kill(p, 0) } == 0 { return true; }
+    std::io::Error::last_os_error().raw_os_error() == Some(1)
+}
+#[cfg(windows)] #[link(name = "kernel32")] extern "system" {
+    fn OpenProcess(acesso: u32, herdar: i32, pid: u32) -> *mut std::ffi::c_void;
+    fn CloseHandle(h: *mut std::ffi::c_void) -> i32; fn GetLastError() -> u32;
+    fn GetExitCodeProcess(h: *mut std::ffi::c_void, codigo: *mut u32) -> i32;
+    fn WaitForSingleObject(h: *mut std::ffi::c_void, ms: u32) -> u32;
+}
+#[cfg(windows)] fn existe_no_so(pid: u32) -> bool {
+    let h = unsafe { OpenProcess(0x0010_1000, 0, pid) };
+    if h.is_null() { return unsafe { GetLastError() == 5 }; }
+    let mut codigo = 0u32; let vivo = unsafe { GetExitCodeProcess(h, &mut codigo) != 0 } && codigo == 259 && unsafe { WaitForSingleObject(h, 0) } == 258;
+    unsafe { CloseHandle(h) };
+    vivo
+}
+pub(crate) fn matar_grupo(alvo: &AlvoSinal) -> Result<(), String> {
+    matar_grupo_com(alvo, cfg!(windows), |prog, args, prazo| {
+        let mut comando = Command::new(prog);
+        comando.args(args).stdin(Stdio::null()).stdout(Stdio::null()).stderr(Stdio::null());
+        crate::processo::sem_console(&mut comando);
+        if let Ok(mut filho) = comando.spawn() {
+            let limite = Instant::now() + prazo;
+            loop {
+                if matches!(filho.try_wait(), Ok(Some(_))) { break; }
+                if Instant::now() >= limite { let _ = filho.kill(); let _ = filho.wait(); break; }
+                std::thread::sleep(Duration::from_millis(10));
+            }
+        }
+    })
+}
+fn matar_grupo_com<F>(alvo: &AlvoSinal, windows: bool, taskkill: F) -> Result<(), String>
+where F: FnOnce(&str, &[&str], Duration) {
+    let pid = alvo.pid;
+    if !sinalizavel(pid as i64) { return Ok(()); }
+    let pgid = if sinalizavel(alvo.pgid as i64) { alvo.pgid } else { pid };
+    if windows {
+        let _ = (pgid, alvo.sinal);
+        let pid_txt = pid.to_string();
+        taskkill("taskkill", &["/PID", &pid_txt, "/T", "/F"], Duration::from_millis(PRAZO_TASKKILL_MS));
+        return Ok(());
+    }
+    #[cfg(unix)]
+    {
+        let Ok(g) = i32::try_from(pgid) else { return Ok(()) };
+        let sig = match alvo.sinal { Sinal::Term => 15, Sinal::Kill => 9 };
+        if unsafe { kill(-g, sig) } == 0 { return Ok(()); }
+        let erro = std::io::Error::last_os_error();
+        if erro.raw_os_error() == Some(3) { Ok(()) } else { Err(erro.to_string()) }
+    }
+    #[cfg(not(unix))]
+    { let _ = (pgid, alvo.sinal); Ok(()) }
+}
+/// `signalServeChild` sem prova (`opencode-serve-stop.cjs:19-27`): POSIX no pid; Windows taskkill.
+pub(crate) fn sinalizar_direto(pid: u32, sinal: Sinal) {
+    if !sinalizavel(pid as i64) { return; }
+    #[cfg(windows)] { let _ = matar_grupo(&AlvoSinal { pid, pgid: pid, sinal }); }
+    #[cfg(unix)]
+    {
+        let Ok(p) = i32::try_from(pid) else { return };
+        let sig = match sinal { Sinal::Term => 15, Sinal::Kill => 9 };
+        unsafe { kill(p, sig) };
+    }
+}
+pub(crate) trait Mundo: Send + Sync {
+    fn ler(&self, pid: u32) -> Option<InfoProcesso>;
+    fn existe(&self, pid: u32) -> bool;
+    fn matar(&self, alvo: &AlvoSinal) -> Result<(), String>;
+    fn agendar(&self, atraso: Duration, tarefa: Box<dyn FnOnce() + Send>);
+}
+struct MundoReal;
+impl Mundo for MundoReal {
+    fn ler(&self, pid: u32) -> Option<InfoProcesso> { ler_info_processo(pid) }
+    fn existe(&self, pid: u32) -> bool { processo_existe(pid) }
+    fn matar(&self, alvo: &AlvoSinal) -> Result<(), String> { matar_grupo(alvo) }
+    fn agendar(&self, atraso: Duration, tarefa: Box<dyn FnOnce() + Send>) {
+        let _ = std::thread::Builder::new().name("opencode-orfao".to_string()).spawn(move || {
+            if !atraso.is_zero() { std::thread::sleep(atraso); }
+            tarefa();
+        });
+    }
+}
+fn dono_vivo(entrada: &Entrada, mundo: &dyn Mundo) -> bool {
+    if entrada.owner_pid == 0 { return false; }
+    if entrada.owner_start_time.is_empty() { return mundo.existe(entrada.owner_pid); }
+    mundo.ler(entrada.owner_pid).map_or_else(|| mundo.existe(entrada.owner_pid), |i| start_times_match(&i.start_time, &entrada.owner_start_time))
+}
+fn descartar(dir: &Path, entrada: &Entrada, motivo: &str) -> Recolha {
+    limpar_se_bate(dir, &Chave { pid: entrada.pid, start_time: entrada.start_time.clone() });
+    Recolha { pulados: vec![Pulado { pid: entrada.pid, motivo: motivo.to_string() }], entrada: Some(entrada.clone()), ..Recolha::default() }
+}
+fn agendar_escalada(dir: PathBuf, entrada: Entrada, mundo: Arc<dyn Mundo>, carencia_ms: u64) {
+    let chave = Chave { pid: entrada.pid, start_time: entrada.start_time.clone() };
+    let tarefa_mundo = Arc::clone(&mundo);
+    mundo.agendar(Duration::from_millis(carencia_ms), Box::new(move || match tarefa_mundo.ler(entrada.pid) {
+        None => { if !tarefa_mundo.existe(entrada.pid) { limpar_se_bate(&dir, &chave); } }
+        Some(info) if esta_anotado_serve(&entrada, &info) => {
+            let _ = tarefa_mundo.matar(&AlvoSinal { pid: entrada.pid, pgid: entrada.pid, sinal: Sinal::Kill });
+            limpar_se_bate(&dir, &chave);
+        }
+        Some(_) => { limpar_se_bate(&dir, &chave); }
+    }));
+}
+/// `sweepOrphans` (`opencode-orphans.cjs:456-492`): SIGTERM já; SIGKILL no timer após a carência.
+pub(crate) fn recolher_orfas(dir: &Path, mundo: Arc<dyn Mundo>, carencia_ms: u64) -> Recolha {
+    let Some(entrada) = ler_entrada(dir) else { return Recolha::default() };
+    if dono_vivo(&entrada, &*mundo) {
+        let motivo = "a Mesa dona do servidor ainda está viva".to_string();
+        return Recolha { pulados: vec![Pulado { pid: entrada.pid, motivo }], entrada: Some(entrada), ..Recolha::default() };
+    }
+    let Some(info) = mundo.ler(entrada.pid) else {
+        if !mundo.existe(entrada.pid) { return descartar(dir, &entrada, "processo não existe mais"); }
+        let motivo = "sem prova de identidade (não foi possível ler o processo); o registro fica para a próxima abertura".to_string();
+        return Recolha { pulados: vec![Pulado { pid: entrada.pid, motivo }], entrada: Some(entrada), ..Recolha::default() };
+    };
+    if entrada.start_time.is_empty() {
+        let motivo = "registro sem hora de início; sem prova, o registro fica para a próxima abertura".to_string();
+        return Recolha { pulados: vec![Pulado { pid: entrada.pid, motivo }], entrada: Some(entrada), ..Recolha::default() };
+    }
+    if !esta_anotado_serve(&entrada, &info) { return descartar(dir, &entrada, "a linha de comando ou a hora de início não é o serve da Mesa"); }
+    let alvo = AlvoSinal { pid: entrada.pid, pgid: entrada.pid, sinal: Sinal::Term };
+    if mundo.matar(&alvo).is_err() { return descartar(dir, &entrada, "o SIGTERM não pôde ser enviado"); }
+    agendar_escalada(dir.to_path_buf(), entrada.clone(), Arc::clone(&mundo), carencia_ms);
+    Recolha { recolhidos: vec![Recolhido { pid: entrada.pid, pgid: entrada.pid }], entrada: Some(entrada), ..Recolha::default() }
+}
+pub(crate) fn logar_recolha(recolher: impl FnOnce() -> Result<Recolha, String>, log: &mut dyn FnMut(&str)) -> Recolha {
+    match recolher() {
+        Ok(resultado) => {
+            for item in &resultado.recolhidos { log(&format!("servidor órfão da Mesa recolhido (pid {})", item.pid)); }
+            for item in &resultado.pulados { log(&format!("registro velho não recolhido (pid {}: {})", item.pid, item.motivo)); }
+            resultado
+        }
+        Err(erro) => { log(&format!("recolha de órfãos falhou: {erro}")); Recolha::default() }
+    }
+}
+pub(crate) fn recolher_e_logar(dir: &Path, mundo: Arc<dyn Mundo>, carencia_ms: u64, log: &mut dyn FnMut(&str)) -> Recolha {
+    logar_recolha(|| Ok(recolher_orfas(dir, mundo, carencia_ms)), log)
+}
+/// `sweepAtBoot` (`opencode-serve-owner.cjs:402-412`), chamado em `main.cjs:160`.
+pub(crate) fn recolher_na_partida(dir_casca: &str) -> Recolha {
+    let dir = Path::new(dir_casca);
+    let runtime = crate::opencode_processo::raiz_runtime(dir, &crate::opencode_processo::arquivo_config(dir));
+    let mundo: Arc<dyn Mundo> = Arc::new(MundoReal);
+    let mut log = |linha: &str| crate::desklog::anexar_entrada(dir_casca, "opencode", "info", linha);
+    recolher_e_logar(&runtime, mundo, CARENCIA_MS, &mut log)
+}
+#[cfg(test)]
+#[path = "opencode_orfaos_testes.rs"]
+mod testes_orfaos;
diff --git a/summa-nativo/tauri/src-tauri/src/opencode_orfaos_testes.rs b/summa-nativo/tauri/src-tauri/src/opencode_orfaos_testes.rs
new file mode 100644
index 00000000..8b0f7f92
--- /dev/null
+++ b/summa-nativo/tauri/src-tauri/src/opencode_orfaos_testes.rs
@@ -0,0 +1,679 @@
+use super::*;
+use std::collections::{HashMap, VecDeque};
+use std::io::{BufRead, BufReader, Write};
+use std::sync::Mutex;
+
+const SERVE: &str = "/Users/alguem/.opencode/bin/opencode serve --hostname 127.0.0.1 --port 0";
+const USER_SERVE: &str = "/Users/alguem/.opencode/bin/opencode serve --hostname 127.0.0.1 --port 4096";
+const BINARY: &str = "/Users/alguem/.opencode/bin/opencode";
+const START: &str = "Wed Nov  4 15:00:00 2026";
+const OWNER_START: &str = "Wed Nov  4 14:59:00 2026";
+const OWNER_PID: u32 = 7000;
+const CHILD_PID: u32 = 4242;
+
+fn entrada_base() -> Entrada {
+    Entrada {
+        pid: CHILD_PID, pgid: CHILD_PID, binary: BINARY.to_string(), command_line: SERVE.to_string(),
+        start_time: START.to_string(), owner_pid: OWNER_PID, owner_start_time: OWNER_START.to_string(),
+        stopping: false,
+    }
+}
+fn info(command_line: &str, start_time: &str) -> InfoProcesso {
+    InfoProcesso { command_line: command_line.to_string(), start_time: start_time.to_string() }
+}
+fn runtime(nome: &str) -> PathBuf {
+    let dir = std::env::temp_dir().join(format!("summa-orfaos-{nome}-{}", std::process::id()));
+    let _ = fs::remove_dir_all(&dir);
+    dir
+}
+
+struct EstadoFalso {
+    filho_vivo: bool,
+    filho_info: Option<InfoProcesso>,
+    dono_info: Option<InfoProcesso>,
+    sinais: Vec<AlvoSinal>,
+    leituras: Vec<u32>,
+    falhar_term: bool,
+    morrer_no_term: bool,
+    tarefas: Vec<Box<dyn FnOnce() + Send>>,
+}
+
+struct MundoFalso(Mutex<EstadoFalso>);
+
+impl MundoFalso {
+    fn novo(filho_info: Option<InfoProcesso>, dono_info: Option<InfoProcesso>, morrer_no_term: bool) -> Arc<Self> {
+        Arc::new(Self(Mutex::new(EstadoFalso {
+            filho_vivo: true, filho_info, dono_info, sinais: Vec::new(), leituras: Vec::new(),
+            falhar_term: false, morrer_no_term, tarefas: Vec::new(),
+        })))
+    }
+    fn estado(&self) -> MutexGuard<'_, EstadoFalso> { self.0.lock().unwrap() }
+    fn sinais(&self) -> Vec<AlvoSinal> { self.estado().sinais.clone() }
+    fn leituras(&self) -> Vec<u32> { self.estado().leituras.clone() }
+    fn disparar(&self) {
+        let tarefas: Vec<_> = { let mut e = self.estado(); std::mem::take(&mut e.tarefas) };
+        for tarefa in tarefas { tarefa(); }
+    }
+    fn definir_filho(&self, info: Option<InfoProcesso>, vivo: bool) {
+        let mut e = self.estado(); e.filho_info = info; e.filho_vivo = vivo;
+    }
+}
+use std::sync::MutexGuard;
+
+impl Mundo for MundoFalso {
+    fn ler(&self, pid: u32) -> Option<InfoProcesso> {
+        let mut e = self.estado();
+        e.leituras.push(pid);
+        if pid == OWNER_PID { return e.dono_info.clone(); }
+        if pid == CHILD_PID { return if e.filho_vivo { e.filho_info.clone() } else { None }; }
+        None
+    }
+    fn existe(&self, pid: u32) -> bool {
+        let e = self.estado();
+        if pid == OWNER_PID { return e.dono_info.is_some(); }
+        if pid == CHILD_PID { return e.filho_vivo; }
+        false
+    }
+    fn matar(&self, alvo: &AlvoSinal) -> Result<(), String> {
+        let mut e = self.estado();
+        e.sinais.push(alvo.clone());
+        if alvo.pid == CHILD_PID {
+            if alvo.sinal == Sinal::Term && e.falhar_term { return Err("falha falsa".into()); }
+            if alvo.sinal == Sinal::Kill || e.morrer_no_term { e.filho_vivo = false; }
+        }
+        Ok(())
+    }
+    fn agendar(&self, _atraso: Duration, tarefa: Box<dyn FnOnce() + Send>) {
+        self.estado().tarefas.push(tarefa);
+    }
+}
+
+struct LeituraFalsa(Mutex<HashMap<u32, VecDeque<Option<InfoProcesso>>>>);
+impl LeituraFalsa {
+    fn nova() -> Self { Self(Mutex::new(HashMap::new())) }
+    fn programar(&self, pid: u32, respostas: Vec<Option<InfoProcesso>>) {
+        self.0.lock().unwrap().insert(pid, respostas.into());
+    }
+    fn ler(&self, pid: u32) -> Option<InfoProcesso> {
+        let mut mapa = self.0.lock().unwrap();
+        let fila = mapa.get_mut(&pid)?;
+        if fila.len() > 1 { fila.pop_front().unwrap() } else { fila.front().cloned().flatten() }
+    }
+}
+
+#[test]
+fn linha_de_comando_aceita_binario_direto_e_script_com_shebang() {
+    assert!(eh_serve_mesa(SERVE, BINARY));
+    assert!(eh_serve_mesa(&format!("node {BINARY} serve --hostname 127.0.0.1 --port 0"), BINARY), "script com shebang");
+    assert!(eh_serve_mesa(SERVE, ""), "sem binário no ledger, o nome opencode serve");
+    assert!(!eh_serve_mesa("/usr/bin/python3 servidor.py", BINARY));
+    assert!(!eh_serve_mesa("/Users/alguem/.opencode/bin/opencode run", BINARY), "outro subcomando");
+    assert!(!eh_serve_mesa("/Users/alguem/.opencode/bin/opencode serve", BINARY), "sem os argumentos da Mesa");
+    assert!(!eh_serve_mesa("/Users/alguem/.opencode/bin/opencode serve --port 5555", BINARY), "serve do usuário");
+    assert!(!eh_serve_mesa("", BINARY));
+}
+
+#[test]
+fn prova_de_identidade_exige_binario_quando_registro_tem() {
+    let comando = format!("node {BINARY} serve --hostname 127.0.0.1 --port 0");
+    let info_bom = info(&comando, START);
+    let mut e = entrada_base(); e.binary = BINARY.to_string(); e.command_line = String::new();
+    assert!(esta_anotado_serve(&e, &info_bom), "script com shebang");
+    let outro = info("/usr/local/bin/outro-opencode serve --hostname 127.0.0.1 --port 0", START);
+    assert!(!esta_anotado_serve(&e, &outro), "mesmo sufixo, outro binário");
+    let mut antigo = entrada_base(); antigo.binary = String::new(); antigo.command_line = String::new();
+    assert!(esta_anotado_serve(&antigo, &outro), "registro antigo sem binário mantém a regra");
+}
+
+#[test]
+fn prova_de_identidade_aceita_alvo_do_shim_opencode2() {
+    let shim = "/Users/alguem/.opencode/bin/opencode2";
+    let comando = format!("node {BINARY} serve --hostname 127.0.0.1 --port 0");
+    let info_bom = info(&comando, START);
+    let mut e = entrada_base(); e.binary = shim.to_string(); e.command_line = comando.clone();
+    assert!(esta_anotado_serve(&e, &info_bom), "o ledger registra a linha real");
+    let mut sem_linha = entrada_base(); sem_linha.binary = shim.to_string(); sem_linha.command_line = String::new();
+    assert!(esta_anotado_serve(&sem_linha, &info_bom), "o shim executa o opencode irmão");
+    let mut outra_hora = sem_linha.clone(); outra_hora.start_time = "Thu Nov  5 09:00:00 2026".to_string();
+    assert!(!esta_anotado_serve(&outra_hora, &info_bom), "hora diferente não é o mesmo processo");
+    let outro = info("/usr/local/bin/outro-opencode serve --hostname 127.0.0.1 --port 0", START);
+    assert!(!esta_anotado_serve(&sem_linha, &outro), "outro binário com o mesmo sufixo não é o alvo");
+}
+
+#[test]
+fn binario_do_serve_devolve_o_alvo_executado_e_cobre_extensoes_windows() {
+    assert_eq!(binario_do_serve(&format!("node {BINARY} serve --hostname 127.0.0.1 --port 0"), ""), BINARY);
+    assert_eq!(binario_do_serve(SERVE, "/atalho/opencode2"), BINARY);
+    assert_eq!(binario_do_serve("node outro.js", "/atalho/opencode2"), "/atalho/opencode2");
+    for ext in [".exe", ".cmd", ".bat"] {
+        let bin = format!("C:\\tools\\opencode{ext}");
+        assert!(eh_serve_mesa("C:\\tools\\opencode serve --hostname 127.0.0.1 --port 0", &bin), "{ext}");
+    }
+}
+
+#[test]
+fn ler_info_tem_prazo_e_usa_ps_ou_powershell_com_os_mesmos_argumentos() {
+    let chamadas = Mutex::new(Vec::new());
+    let estouro = |prog: &str, args: &[&str], env: &[(&str, &str)], prazo: Duration| -> Option<SaidaComando> {
+        chamadas.lock().unwrap().push((prog.to_string(), args.iter().map(|s| s.to_string()).collect::<Vec<_>>(), env.iter().map(|(a, b)| (a.to_string(), b.to_string())).collect::<Vec<_>>(), prazo));
+        None
+    };
+    assert!(ler_info_com(4242, false, &estouro).is_none());
+    {
+        let c = chamadas.lock().unwrap();
+        assert_eq!(c[0].0, "ps");
+        assert_eq!(c[0].1, vec!["-p", "4242", "-o", "lstart=", "-o", "command="]);
+        assert_eq!(c[0].2, vec![("LC_ALL".to_string(), "C".to_string())]);
+        assert!(c[0].3 <= Duration::from_millis(3000) && !c[0].3.is_zero());
+    }
+    chamadas.lock().unwrap().clear();
+    assert!(ler_info_com(4242, true, &estouro).is_none());
+    {
+        let c = chamadas.lock().unwrap();
+        assert_eq!(c[0].0, "powershell");
+        assert_eq!(&c[0].1[..2], ["-NoProfile", "-Command"]);
+        assert!(c[0].1[2].contains("ProcessId=4242"));
+        assert_eq!(c[0].1[2], script_powershell(4242));
+        assert!(c[0].3 <= Duration::from_millis(5000) && !c[0].3.is_zero());
+    }
+}
+
+#[test]
+fn interpretadores_de_ps_e_powershell_precisam_dos_campos() {
+    let linha = "Wed Nov  4 15:00:00 2026 node /x/opencode serve --hostname 127.0.0.1 --port 0\n";
+    let lido = interpretar_ps(linha).unwrap();
+    assert_eq!(lido.start_time, START);
+    assert_eq!(lido.command_line, format!("node /x/opencode serve --hostname 127.0.0.1 --port 0"));
+    assert!(interpretar_ps("lixo\n").is_none());
+    assert!(interpretar_ps("Wed Nov  4 15:00:00 2026    \n").is_none());
+    let json = r#"{"commandLine":"  node /x/opencode serve  ","startTime":"116444736000000000"}"#;
+    let lido = interpretar_powershell(json).unwrap();
+    assert_eq!(lido.command_line, "node /x/opencode serve");
+    assert_eq!(lido.start_time, "116444736000000000");
+    assert!(interpretar_powershell(r#"{"commandLine":null,"startTime":"123"}"#).is_none());
+    assert!(interpretar_powershell(r#"{"commandLine":"x","startTime":""}"#).is_none());
+}
+
+#[test]
+fn servidor_do_ledger_e_encerrado_com_sigterm_e_o_registro_some() {
+    let dir = runtime("sigterm");
+    let mundo = MundoFalso::novo(Some(info(SERVE, START)), None, true);
+    gravar_entrada(&dir, &entrada_base()).unwrap();
+    let res = recolher_orfas(&dir, mundo.clone(), 0);
+    assert_eq!(res.recolhidos, vec![Recolhido { pid: CHILD_PID, pgid: CHILD_PID }]);
+    assert_eq!(mundo.sinais(), vec![AlvoSinal { pid: CHILD_PID, pgid: CHILD_PID, sinal: Sinal::Term }]);
+    mundo.disparar();
+    assert!(ler_entrada(&dir).is_none(), "o registro é apagado depois da recolha");
+    let _ = fs::remove_dir_all(&dir);
+}
+
+#[test]
+fn sigterm_nao_bastou_escala_para_sigkill_depois_da_carencia() {
+    let dir = runtime("escala");
+    let mundo = MundoFalso::novo(Some(info(SERVE, START)), None, false);
+    gravar_entrada(&dir, &entrada_base()).unwrap();
+    let res = recolher_orfas(&dir, mundo.clone(), 0);
+    assert_eq!(res.recolhidos.len(), 1);
+    assert_eq!(mundo.sinais().len(), 1, "SIGTERM sai antes da carência");
+    mundo.disparar();
+    let sinais: Vec<_> = mundo.sinais().into_iter().map(|a| a.sinal).collect();
+    assert_eq!(sinais, vec![Sinal::Term, Sinal::Kill]);
+    assert!(ler_entrada(&dir).is_none());
+    let _ = fs::remove_dir_all(&dir);
+}
+
+#[test]
+fn escalada_atrasada_nao_apaga_ledger_de_servidor_novo() {
+    let dir = runtime("escala-nova");
+    let mundo = MundoFalso::novo(Some(info(SERVE, START)), None, false);
+    gravar_entrada(&dir, &entrada_base()).unwrap();
+    let _ = recolher_orfas(&dir, mundo.clone(), 0);
+    let nova = Entrada { pid: 5151, pgid: 5151, start_time: "Wed Nov  4 16:00:00 2026".to_string(), ..entrada_base() };
+    gravar_entrada(&dir, &nova).unwrap();
+    mundo.disparar();
+    assert_eq!(ler_entrada(&dir).unwrap().pid, 5151, "o registro do servidor novo fica");
+    let _ = fs::remove_dir_all(&dir);
+}
+
+#[test]
+fn linha_que_nao_e_serve_da_mesa_nao_e_tocada() {
+    let dir = runtime("nao-serve");
+    let mundo = MundoFalso::novo(Some(info("/usr/bin/python3 meu-servidor.py", START)), None, true);
+    gravar_entrada(&dir, &entrada_base()).unwrap();
+    let res = recolher_orfas(&dir, mundo.clone(), 0);
+    assert!(mundo.sinais().is_empty());
+    assert_eq!(res.skipped_reason(), Some("a linha de comando ou a hora de início não é o serve da Mesa"));
+    assert!(ler_entrada(&dir).is_none());
+    let dir2 = runtime("nao-serve-2");
+    let mundo2 = MundoFalso::novo(Some(info(USER_SERVE, START)), None, true);
+    gravar_entrada(&dir2, &entrada_base()).unwrap();
+    let _ = recolher_orfas(&dir2, mundo2.clone(), 0);
+    assert!(mundo2.sinais().is_empty(), "serve do usuário continua vivo");
+    assert!(ler_entrada(&dir2).is_none());
+    let _ = fs::remove_dir_all(&dir);
+    let _ = fs::remove_dir_all(&dir2);
+}
+
+#[test]
+fn pid_reutilizado_com_mesma_linha_e_hora_diferente_nao_basta() {
+    let dir = runtime("pid-reutilizado");
+    let mundo = MundoFalso::novo(Some(info(SERVE, "Thu Nov  5 09:00:00 2026")), None, true);
+    gravar_entrada(&dir, &entrada_base()).unwrap();
+    let res = recolher_orfas(&dir, mundo.clone(), 0);
+    assert!(mundo.sinais().is_empty());
+    assert!(res.skipped_reason().unwrap().contains("hora de início"));
+    assert!(ler_entrada(&dir).is_none());
+    let _ = fs::remove_dir_all(&dir);
+}
+
+#[test]
+fn mesa_irma_viva_nao_e_tocada_e_o_ledger_fica() {
+    let dir = runtime("dona-viva");
+    let mundo = MundoFalso::novo(Some(info(SERVE, START)), Some(info("electron .", OWNER_START)), true);
+    gravar_entrada(&dir, &entrada_base()).unwrap();
+    let res = recolher_orfas(&dir, mundo.clone(), 0);
+    assert!(mundo.sinais().is_empty());
+    assert!(res.skipped_reason().unwrap().contains("dona do servidor ainda está viva"));
+    assert!(ler_entrada(&dir).is_some());
+    let _ = fs::remove_dir_all(&dir);
+}
+
+#[test]
+fn marcando_encerrando_so_vale_para_o_mesmo_pid_e_hora_e_recolhe_com_dono_morto() {
+    let dir = runtime("encerrando");
+    gravar_entrada(&dir, &entrada_base()).unwrap();
+    let chave = Chave { pid: CHILD_PID, start_time: START.to_string() };
+    assert!(marcar_parando(&dir, &chave));
+    assert!(ler_entrada(&dir).unwrap().stopping);
+    let nova = Entrada { pid: 5151, pgid: 5151, start_time: "Wed Nov  4 16:00:00 2026".to_string(), ..entrada_base() };
+    gravar_entrada(&dir, &nova).unwrap();
+    assert!(!marcar_parando(&dir, &chave), "registro de outra Mesa não é tocado");
+    assert_eq!(ler_entrada(&dir).unwrap().pid, 5151);
+    assert!(!ler_entrada(&dir).unwrap().stopping);
+    gravar_entrada(&dir, &Entrada { stopping: true, ..entrada_base() }).unwrap();
+    let mundo = MundoFalso::novo(Some(info(SERVE, START)), None, true);
+    let res = recolher_orfas(&dir, mundo.clone(), 0);
+    assert_eq!(res.recolhidos.len(), 1, "encerrando com dono morto é recolhido");
+    mundo.disparar();
+    assert!(ler_entrada(&dir).is_none());
+    let _ = fs::remove_dir_all(&dir);
+}
+
+#[test]
+fn encerrando_com_dono_vivo_e_nao_tocado() {
+    let dir = runtime("encerrando-vivo");
+    gravar_entrada(&dir, &Entrada { stopping: true, ..entrada_base() }).unwrap();
+    let mundo = MundoFalso::novo(Some(info(SERVE, START)), Some(info("electron .", OWNER_START)), true);
+    let res = recolher_orfas(&dir, mundo.clone(), 0);
+    assert!(mundo.sinais().is_empty());
+    assert!(res.skipped_reason().unwrap().contains("dona do servidor ainda está viva"));
+    assert!(ler_entrada(&dir).unwrap().stopping);
+    let _ = fs::remove_dir_all(&dir);
+}
+
+#[test]
+fn dono_com_pid_reutilizado_por_outro_programa_nao_conta_como_vivo() {
+    let dir = runtime("dono-reutilizado");
+    gravar_entrada(&dir, &entrada_base()).unwrap();
+    let mundo = MundoFalso::novo(Some(info(SERVE, START)), Some(info("outro programa", "Thu Nov  5 08:00:00 2026")), true);
+    let res = recolher_orfas(&dir, mundo.clone(), 0);
+    assert_eq!(res.killed_len(), 1);
+    assert_eq!(mundo.sinais()[0].sinal, Sinal::Term);
+    let _ = fs::remove_dir_all(&dir);
+}
+
+#[test]
+fn registro_sem_hora_ou_ps_estourado_nao_mata_e_mantem_registro() {
+    let dir = runtime("sem-prova");
+    gravar_entrada(&dir, &Entrada { command_line: String::new(), start_time: String::new(), ..entrada_base() }).unwrap();
+    let mundo = MundoFalso::novo(Some(info(SERVE, START)), None, true);
+    let res = recolher_orfas(&dir, mundo.clone(), 0);
+    assert!(mundo.sinais().is_empty());
+    assert!(res.skipped_reason().unwrap().contains("sem hora de início"));
+    assert!(ler_entrada(&dir).is_some());
+    let dir2 = runtime("ps-estourado");
+    gravar_entrada(&dir2, &entrada_base()).unwrap();
+    let mundo2 = MundoFalso::novo(None, None, true);
+    let res2 = recolher_orfas(&dir2, mundo2.clone(), 0);
+    assert!(mundo2.sinais().is_empty());
+    assert!(res2.skipped_reason().unwrap().contains("sem prova"));
+    assert!(ler_entrada(&dir2).is_some());
+    let _ = fs::remove_dir_all(&dir);
+    let _ = fs::remove_dir_all(&dir2);
+}
+
+#[test]
+fn pid_inexistente_limpa_ledger_e_ledger_corrompido_ou_ausente_nao_le_processo() {
+    let dir = runtime("inexistente");
+    let mundo = MundoFalso::novo(None, None, true);
+    mundo.definir_filho(None, false);
+    gravar_entrada(&dir, &entrada_base()).unwrap();
+    let res = recolher_orfas(&dir, mundo.clone(), 0);
+    assert!(mundo.sinais().is_empty());
+    assert_eq!(res.skipped_reason(), Some("processo não existe mais"));
+    assert!(ler_entrada(&dir).is_none());
+    fs::create_dir_all(&dir).unwrap();
+    fs::write(caminho_ledger(&dir), "{\"pid\": 4242, \"startTime\":").unwrap();
+    let mundo2 = MundoFalso::novo(Some(info(SERVE, START)), None, true);
+    let res2 = recolher_orfas(&dir, mundo2.clone(), 0);
+    assert_eq!(res2, Recolha::default());
+    assert!(mundo2.leituras().is_empty());
+    let dir2 = runtime("ausente");
+    let mundo3 = MundoFalso::novo(Some(info(SERVE, START)), None, true);
+    assert_eq!(recolher_orfas(&dir2, mundo3.clone(), 0), Recolha::default());
+    assert!(mundo3.leituras().is_empty(), "sem registro, nem se procura processo");
+    let _ = fs::remove_dir_all(&dir);
+    let _ = fs::remove_dir_all(&dir2);
+}
+
+#[test]
+fn ledger_nao_guarda_senha_e_mesmo_json_e_entendido_nos_dois_sentidos() {
+    let dir = runtime("formato");
+    gravar_entrada(&dir, &entrada_base()).unwrap();
+    let bruto = fs::read_to_string(caminho_ledger(&dir)).unwrap();
+    let valor: Value = serde_json::from_str(&bruto).unwrap();
+    let mut chaves: Vec<&String> = valor.as_object().unwrap().keys().collect();
+    chaves.sort();
+    assert_eq!(chaves, ["binary", "commandLine", "ownerPid", "ownerStartTime", "pgid", "pid", "startTime", "stopping"]);
+    assert!(!bruto.contains("password") && !bruto.contains("senha"));
+    let manual = r#"{"pid":"4242","pgid":1,"binary":"/x/opencode2","commandLine":"node /x/opencode serve --hostname 127.0.0.1 --port 0","startTime":"Wed Nov  4 15:00:00 2026","ownerPid":7000,"ownerStartTime":"Wed Nov  4 14:59:00 2026","stopping":true}"#;
+    fs::write(caminho_ledger(&dir), manual).unwrap();
+    let lido = ler_entrada(&dir).unwrap();
+    assert_eq!(lido.pid, 4242);
+    assert_eq!(lido.pgid, 4242, "pgid estragado cai no grupo do pid conferido");
+    assert!(lido.stopping);
+    let mundo = MundoFalso::novo(Some(info("node /x/opencode serve --hostname 127.0.0.1 --port 0", START)), None, true);
+    let res = recolher_orfas(&dir, mundo.clone(), 0);
+    assert_eq!(mundo.sinais(), vec![AlvoSinal { pid: 4242, pgid: 4242, sinal: Sinal::Term }]);
+    assert_eq!(res.killed_len(), 1);
+    let _ = fs::remove_dir_all(&dir);
+}
+
+#[test]
+fn pid_menor_igual_1_e_recusado_na_leitura_gravacao_e_existencia() {
+    let dir = runtime("pid-1");
+    fs::create_dir_all(&dir).unwrap();
+    fs::write(caminho_ledger(&dir), r#"{"pid":1,"pgid":1}"#).unwrap();
+    assert!(ler_entrada(&dir).is_none());
+    let mut zero = entrada_base(); zero.pid = 0;
+    let mut um = entrada_base(); um.pid = 1;
+    assert!(gravar_entrada(&dir, &zero).unwrap_err().contains("pid 0"));
+    assert!(gravar_entrada(&dir, &um).unwrap_err().contains("pid 1"));
+    assert!(!processo_existe(0));
+    assert!(!processo_existe(1));
+    let mut chamou = false;
+    let _ = matar_grupo_com(&AlvoSinal { pid: 1, pgid: 1, sinal: Sinal::Kill }, true, |_, _, _| chamou = true);
+    assert!(!chamou, "init/grupo 1 ficam fora");
+    let _ = fs::remove_dir_all(&dir);
+}
+
+#[test]
+fn taskkill_windows_leva_prazo_e_argumentos_da_153() {
+    let mut chamada: Option<(String, Vec<String>, Duration)> = None;
+    let res = matar_grupo_com(&AlvoSinal { pid: 4242, pgid: 1, sinal: Sinal::Term }, true, |prog, args, prazo| {
+        chamada = Some((prog.to_string(), args.iter().map(|s| s.to_string()).collect(), prazo));
+    });
+    assert!(res.is_ok());
+    let (prog, args, prazo) = chamada.unwrap();
+    assert_eq!(prog, "taskkill");
+    assert_eq!(args, vec!["/PID", "4242", "/T", "/F"]);
+    assert_eq!(prazo, Duration::from_millis(1000));
+}
+
+#[test]
+fn tempo_de_inicio_segue_ps_lstart_e_filetime_com_tolerancia() {
+    let win_zero = process_start_time(&Relogio { boot_start_ms: Some(0.0), plataforma: Some(Plataforma::Windows), ..Relogio::default() });
+    assert_eq!(win_zero, "116444736000000000");
+    let rel = Relogio { agora_ms: Some(5_000_000.0), uptime_ms: Some(2000.0), plataforma: Some(Plataforma::Windows), ..Relogio::default() };
+    let esperado = (((5_000_000.0 - 2000.0 + OFFSET_WINDOWS_MS) * 10_000.0).round()) as i128;
+    assert_eq!(process_start_time(&rel), esperado.to_string());
+    let posix = process_start_time(&Relogio { boot_start_ms: Some(1_700_000_000_123.0), plataforma: Some(Plataforma::Posix), ..Relogio::default() });
+    let ms = start_time_ms(&posix).unwrap();
+    assert!((ms - 1_700_000_000_000.0).abs() < 1.0, "arredonda ao segundo: {posix}");
+    let ft1 = process_start_time(&Relogio { boot_start_ms: Some(1_700_000_000_000.0), plataforma: Some(Plataforma::Windows), ..Relogio::default() });
+    let ft2 = process_start_time(&Relogio { boot_start_ms: Some(1_700_000_002_000.0), plataforma: Some(Plataforma::Windows), ..Relogio::default() });
+    let ft3 = process_start_time(&Relogio { boot_start_ms: Some(1_700_000_004_000.0), plataforma: Some(Plataforma::Windows), ..Relogio::default() });
+    assert!(start_times_match(&ft1, &ft2), "2 s de folga real do ps");
+    assert!(!start_times_match(&ft1, &ft3), "4 s já é outro processo");
+    assert!(start_times_match(START, START));
+    assert!(start_times_match(START, "Wed Nov  4 15:00:02 2026"));
+    assert!(!start_times_match(START, "Wed Nov  4 15:00:04 2026"));
+    assert!(!start_times_match("lixo", "lixo2"));
+}
+
+#[test]
+fn entrada_do_filho_tenta_duas_vezes_e_usa_relogio_no_dono_sem_ps() {
+    let pai = std::process::id();
+    let leitura = LeituraFalsa::nova();
+    leitura.programar(CHILD_PID, vec![None, Some(info(&format!("node {BINARY} serve --hostname 127.0.0.1 --port 0"), START))]);
+    leitura.programar(pai, vec![Some(info("app", OWNER_START))]);
+    let e = entrada_do_filho(CHILD_PID, "/atalho/opencode2", &|p| leitura.ler(p), &Relogio::default());
+    assert_eq!(e.pid, CHILD_PID);
+    assert_eq!(e.pgid, CHILD_PID);
+    assert_eq!(e.start_time, START, "a segunda leitura preenche a prova");
+    assert_eq!(e.command_line, format!("node {BINARY} serve --hostname 127.0.0.1 --port 0"));
+    assert_eq!(e.binary, BINARY);
+    assert_eq!(e.owner_pid, pai);
+    assert_eq!(e.owner_start_time, OWNER_START);
+    assert!(!e.stopping);
+    let leitura2 = LeituraFalsa::nova();
+    leitura2.programar(CHILD_PID, vec![Some(info(SERVE, START))]);
+    leitura2.programar(pai, vec![None]);
+    let rel = Relogio { boot_start_ms: Some(0.0), plataforma: Some(Plataforma::Windows), ..Relogio::default() };
+    let e2 = entrada_do_filho(CHILD_PID, BINARY, &|p| leitura2.ler(p), &rel);
+    assert_eq!(e2.owner_start_time, "116444736000000000", "fallback tira a hora da âncora de boot");
+}
+
+#[test]
+fn log_de_recolha_usa_so_as_frases_da_153_e_falha_nao_lanca() {
+    let mut linhas = Vec::new();
+    let res = logar_recolha(|| Ok(Recolha {
+        recolhidos: vec![Recolhido { pid: 11, pgid: 11 }],
+        pulados: vec![Pulado { pid: 12, motivo: "processo não existe mais".into() }],
+        entrada: None,
+    }), &mut |linha| linhas.push(linha.to_string()));
+    assert_eq!(res.recolhidos.len(), 1);
+    assert_eq!(linhas, vec![
+        "servidor órfão da Mesa recolhido (pid 11)".to_string(),
+        "registro velho não recolhido (pid 12: processo não existe mais)".to_string(),
+    ]);
+    let mut linhas = Vec::new();
+    let falha = logar_recolha(|| Err("falha falsa".to_string()), &mut |linha| linhas.push(linha.to_string()));
+    assert_eq!(falha, Recolha::default());
+    assert_eq!(linhas, vec!["recolha de órfãos falhou: falha falsa".to_string()]);
+}
+
+#[test]
+fn recolher_e_logar_com_fake_loga_as_frases_exatas() {
+    let dir = runtime("log");
+    gravar_entrada(&dir, &entrada_base()).unwrap();
+    let mundo = MundoFalso::novo(Some(info(SERVE, START)), Some(info("electron .", OWNER_START)), true);
+    let mut linhas = Vec::new();
+    let res = recolher_e_logar(&dir, mundo.clone(), 0, &mut |l| linhas.push(l.to_string()));
+    assert_eq!(res.skipped_len(), 1);
+    assert_eq!(linhas, vec![format!("registro velho não recolhido (pid {CHILD_PID}: a Mesa dona do servidor ainda está viva)")]);
+    let _ = fs::remove_dir_all(&dir);
+}
+
+// Helpers de resultado para testes legíveis sem alterar a API pública.
+impl Recolha {
+    fn skipped_reason(&self) -> Option<&str> { self.pulados.first().map(|p| p.motivo.as_str()) }
+    fn skipped_len(&self) -> usize { self.pulados.len() }
+    fn killed_len(&self) -> usize { self.recolhidos.len() }
+}
+
+// ---------- Integração Rust: processo falso criado pelo teste, runtime temporário ----------
+
+fn script_falso() -> PathBuf {
+    PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("..").join("testes-fakes").join("fake-opencode.mjs")
+}
+
+fn esperar_ate(cond: impl Fn() -> bool, prazo: Duration) -> bool {
+    let limite = Instant::now() + prazo;
+    while Instant::now() < limite {
+        if cond() { return true; }
+        std::thread::sleep(Duration::from_millis(25));
+    }
+    cond()
+}
+
+#[test]
+fn ajudante_dono_falso() {
+    let Ok(dir) = std::env::var("SUMMA_TESTE_ORFAOS_DONO") else { return };
+    let fake = std::env::var("SUMMA_TESTE_ORFAOS_FAKE").expect("fake");
+    let (filho, _base, _senha) = crate::opencode_processo::iniciar(Path::new(&dir), Some(&fake)).expect("subir fake");
+    println!("ORFAO_PID {}", filho.pid());
+    let _ = std::io::stdout().flush();
+    loop { std::thread::sleep(Duration::from_secs(60)); }
+}
+
+struct GuardaOrfao {
+    dir: PathBuf,
+    pid: u32,
+    marcador: String,
+    dono: Option<std::process::Child>,
+    vizinho: Option<std::process::Child>,
+}
+impl Drop for GuardaOrfao {
+    fn drop(&mut self) {
+        if let Some(mut dono) = self.dono.take() {
+            let _ = dono.kill();
+            let _ = dono.wait();
+        }
+        if let Some(mut vizinho) = self.vizinho.take() {
+            let _ = vizinho.kill();
+            let _ = vizinho.wait();
+        }
+        if self.pid > 1 && processo_existe(self.pid) {
+            let runtime = self.dir.join("runtime");
+            let provado = ler_entrada(&runtime).is_some_and(|e| e.pid == self.pid)
+                || ler_info_processo(self.pid).is_some_and(|i| i.command_line.contains(&self.marcador) && tem_args_mesa(&i.command_line));
+            if provado {
+                let _ = matar_grupo(&AlvoSinal { pid: self.pid, pgid: self.pid, sinal: Sinal::Kill });
+            }
+        }
+    }
+}
+
+fn subir_dono_falso(dir: &Path, fake: &Path) -> (std::process::Child, u32) {
+    let exe = std::env::current_exe().unwrap();
+    let (_, modulo) = module_path!().split_once("::").unwrap();
+    let nome = format!("{modulo}::ajudante_dono_falso");
+    let mut dono = Command::new(exe)
+        .args(["--exact", &nome, "--nocapture"])
+        .env("SUMMA_TESTE_ORFAOS_DONO", dir)
+        .env("SUMMA_TESTE_ORFAOS_FAKE", fake)
+        .env("FAKE_OPENCODE_IGNORE_PARENT_DEATH", "1")
+        .env_remove("LEARNING_DESK_RUNTIME")
+        .env_remove("MESA_TEST_OWNER_PID")
+        .stdout(Stdio::piped())
+        .stderr(Stdio::inherit())
+        .spawn()
+        .unwrap();
+    let mut leitor = BufReader::new(dono.stdout.take().unwrap());
+    let mut linha = String::new();
+    let pid: u32 = loop {
+        linha.clear();
+        let lido = leitor.read_line(&mut linha).unwrap_or(0);
+        if lido == 0 {
+            let _ = dono.kill();
+            let _ = dono.wait();
+            panic!("o pai falso terminou sem anunciar o servidor: {linha:?}");
+        }
+        if let Some(resto) = linha.trim().strip_prefix("ORFAO_PID ") {
+            match resto.parse() {
+                Ok(pid) => break pid,
+                Err(_) => {
+                    let _ = dono.kill();
+                    let _ = dono.wait();
+                    panic!("pid inválido do pai falso: {linha:?}");
+                }
+            }
+        }
+    };
+    (dono, pid)
+}
+
+fn matar_dono_e_esperar(guarda: &mut GuardaOrfao) {
+    if let Some(mut dono) = guarda.dono.take() {
+        dono.kill().unwrap();
+        let _ = dono.wait();
+    }
+}
+
+#[test]
+fn partida_seguinte_recolhe_so_o_orfao_do_ledger_e_preserva_o_vizinho() {
+    let tmp = tempfile::tempdir().unwrap();
+    let dir = tmp.path().to_path_buf();
+    let fake = script_falso();
+    let (dono, pid) = subir_dono_falso(&dir, &fake);
+    let vizinho = Command::new("node")
+        .arg(&fake)
+        .args(ARGS_SERVE)
+        .env("FAKE_OPENCODE_IGNORE_PARENT_DEATH", "1")
+        .env_remove("MESA_TEST_OWNER_PID")
+        .stdout(Stdio::null())
+        .stderr(Stdio::null())
+        .spawn()
+        .unwrap();
+    let vizinho_pid = vizinho.id();
+    let mut guarda = GuardaOrfao { dir: dir.clone(), pid, marcador: "fake-opencode.mjs".into(), dono: Some(dono), vizinho: Some(vizinho) };
+    let runtime = dir.join("runtime");
+    assert!(runtime.starts_with(&dir), "ledger fica dentro da casca isolada");
+    let entrada = ler_entrada(&runtime).expect("ledger gravado no runtime do teste");
+    assert_eq!(entrada.pid, pid);
+    assert_eq!(entrada.owner_pid, guarda.dono.as_ref().unwrap().id());
+    assert!(!entrada.start_time.is_empty(), "a hora de início foi anotada");
+    assert!(processo_existe(pid), "o fake está vivo antes da queda");
+    assert!(esperar_ate(|| ler_info_processo(vizinho_pid).is_some_and(|i| i.command_line.contains("fake-opencode.mjs")), Duration::from_secs(10)));
+    let vizinho_info = ler_info_processo(vizinho_pid).unwrap();
+    assert_eq!(vizinho_info.command_line, entrada.command_line, "o vizinho tem a mesma linha de comando");
+    assert_ne!(vizinho_pid, pid);
+    assert!(esperar_ate(|| ler_info_processo(pid).is_some_and(|i| esta_anotado_serve(&entrada, &i)), Duration::from_secs(10)),
+        "a leitura real do SO prova a identidade antes da queda");
+    matar_dono_e_esperar(&mut guarda);
+    assert!(processo_existe(pid), "o serve sobrou vivo depois do SIGKILL no dono");
+    /* ps/PowerShell podem estourar sob carga: sem prova, a recolha guarda o
+       registro para a próxima abertura; o atributo prova que ele é nosso. */
+    let dir_txt = dir.to_str().unwrap();
+    let mut recolha = recolher_na_partida(dir_txt);
+    let limite = Instant::now() + Duration::from_secs(10);
+    while recolha.recolhidos.is_empty() && Instant::now() < limite
+        && !recolha.pulados.is_empty()
+        && recolha.pulados.iter().all(|p| p.motivo.contains("sem prova") || p.motivo.contains("dona"))
+    {
+        std::thread::sleep(Duration::from_millis(500));
+        recolha = recolher_na_partida(dir_txt);
+    }
+    assert_eq!(recolha.recolhidos, vec![Recolhido { pid, pgid: pid }], "recolha={recolha:?}");
+    assert!(recolha.pulados.is_empty(), "recolha={recolha:?}");
+    assert!(esperar_ate(|| !processo_existe(pid) && ler_entrada(&runtime).is_none(), Duration::from_secs(12)), "a partida seguinte recolhe o órfão e limpa o ledger");
+    assert!(processo_existe(vizinho_pid), "o vizinho fora do ledger continua vivo");
+    let log = fs::read_to_string(dir.join("desk.log")).unwrap_or_default();
+    let linhas: Vec<Value> = log.lines().filter_map(|l| serde_json::from_str(l).ok()).collect();
+    let opencode: Vec<&Value> = linhas.iter().filter(|l| l["area"] == "opencode").collect();
+    assert_eq!(opencode.len(), 1, "só a linha da recolha no log do opencode: {log}");
+    assert_eq!(opencode[0]["msg"].as_str(), Some(format!("servidor órfão da Mesa recolhido (pid {pid})").as_str()));
+}
+
+#[cfg(unix)]
+#[test]
+fn partida_seguinte_escala_para_sigkill_num_servidor_que_ignora_sigterm() {
+    let tmp = tempfile::tempdir().unwrap();
+    let dir = tmp.path().to_path_buf();
+    let fake = dir.join("orfao-ignora-sigterm.cjs");
+    fs::write(&fake, "process.on('SIGTERM',()=>{});process.on('SIGINT',()=>{});process.stdout.write('server listening on http://127.0.0.1:43210\\n');setInterval(()=>{},1<<30);\n").unwrap();
+    let (dono, pid) = subir_dono_falso(&dir, &fake);
+    let mut guarda = GuardaOrfao { dir: dir.clone(), pid, marcador: "orfao-ignora-sigterm.cjs".into(), dono: Some(dono), vizinho: None };
+    let runtime = dir.join("runtime");
+    assert!(ler_entrada(&runtime).is_some());
+    assert!(processo_existe(pid));
+    matar_dono_e_esperar(&mut guarda);
+    assert!(processo_existe(pid), "o serve teimoso sobrou vivo");
+    let recolha = recolher_na_partida(dir.to_str().unwrap());
+    assert_eq!(recolha.recolhidos.len(), 1);
+    assert!(esperar_ate(|| ler_info_processo(pid).is_some(), Duration::from_secs(2)));
+    assert!(processo_existe(pid), "SIGTERM sozinho não derruba o teimoso");
+    assert!(ler_entrada(&runtime).is_some(), "ledger fica até a escalada");
+    assert!(esperar_ate(|| !processo_existe(pid) && ler_entrada(&runtime).is_none(), Duration::from_secs(12)), "depois da carência o SIGKILL recolhe e limpa o ledger");
+}
diff --git a/summa-nativo/tauri/src-tauri/src/opencode_processo.rs b/summa-nativo/tauri/src-tauri/src/opencode_processo.rs
index ddc261c9..b2a71b6d 100644
--- a/summa-nativo/tauri/src-tauri/src/opencode_processo.rs
+++ b/summa-nativo/tauri/src-tauri/src/opencode_processo.rs
@@ -108,7 +108,28 @@ fn buscar_na_plataforma() -> Option<PathBuf> {
     None
 }
 
-pub(crate) struct FilhoServe(Child);
+struct LedgerVivo {
+    runtime: PathBuf,
+    entrada: crate::opencode_orfaos::Entrada,
+}
+
+impl LedgerVivo {
+    fn chave(&self) -> crate::opencode_orfaos::Chave {
+        crate::opencode_orfaos::Chave { pid: self.entrada.pid, start_time: self.entrada.start_time.clone() }
+    }
+}
+
+#[derive(PartialEq, Eq)]
+enum Identidade {
+    Nossa,
+    NaoNossa,
+    SemProva,
+}
+
+pub(crate) struct FilhoServe {
+    filho: Child,
+    ledger: Option<LedgerVivo>,
+}
 
 impl FilhoServe {
     fn subir(comando: &mut Command) -> std::io::Result<Self> {
@@ -117,36 +138,55 @@ impl FilhoServe {
             use std::os::unix::process::CommandExt;
             comando.process_group(0);
         }
-        crate::processo::sem_console(comando).spawn().map(Self)
+        crate::processo::sem_console(comando).spawn().map(|filho| Self { filho, ledger: None })
+    }
+
+    fn esta_vivo(&mut self) -> bool {
+        matches!(self.filho.try_wait(), Ok(None))
+    }
+
+    fn limpar_ledger(&self) {
+        if let Some(ledger) = &self.ledger {
+            crate::opencode_orfaos::limpar_se_bate(&ledger.runtime, &ledger.chave());
+        }
     }
 
     pub(crate) fn vivo(&mut self) -> bool {
-        matches!(self.0.try_wait(), Ok(None))
+        let vivo = self.esta_vivo();
+        if !vivo {
+            self.limpar_ledger();
+        }
+        vivo
     }
-}
 
-#[cfg(unix)]
-fn sinal_grupo(pid: u32, sinal: i32) {
-    extern "C" {
-        fn kill(pid: i32, sig: i32) -> i32;
+    #[cfg(test)]
+    pub(crate) fn pid(&self) -> u32 {
+        self.filho.id()
     }
-    if let Ok(pid) = i32::try_from(pid) {
-        if pid > 1 {
-            // O grupo foi criado no spawn e o filho ainda não foi recolhido.
-            unsafe { kill(-pid, sinal) };
+
+    fn identidade(&mut self) -> Identidade {
+        if !self.esta_vivo() {
+            return Identidade::NaoNossa;
+        }
+        let Some(ledger) = &self.ledger else { return Identidade::Nossa };
+        if ledger.entrada.start_time.is_empty() {
+            return Identidade::Nossa;
+        }
+        match crate::opencode_orfaos::ler_info_processo(ledger.entrada.pid) {
+            None => Identidade::SemProva,
+            Some(info) if crate::opencode_orfaos::esta_anotado_serve(&ledger.entrada, &info) => Identidade::Nossa,
+            Some(_) => Identidade::NaoNossa,
         }
     }
-}
 
-#[cfg(windows)]
-fn encerrar_arvore(pid: u32) {
-    let mut comando = Command::new("taskkill.exe");
-    comando.args(["/PID", &pid.to_string(), "/T", "/F"])
-        .stdin(Stdio::null()).stdout(Stdio::null()).stderr(Stdio::null());
-    if let Ok(mut processo) = crate::processo::sem_console(&mut comando).spawn() {
-        if !esperar_saida(&mut processo, Duration::from_secs(1)) {
-            let _ = processo.kill();
-            let _ = processo.wait();
+    fn sinalizar(&mut self, sinal: crate::opencode_orfaos::Sinal, prova: Identidade) {
+        let pid = self.filho.id();
+        match prova {
+            Identidade::Nossa => {
+                let _ = crate::opencode_orfaos::matar_grupo(&crate::opencode_orfaos::AlvoSinal { pid, pgid: pid, sinal });
+            }
+            Identidade::SemProva => crate::opencode_orfaos::sinalizar_direto(pid, sinal),
+            Identidade::NaoNossa => {}
         }
     }
 }
@@ -164,28 +204,45 @@ fn esperar_saida(filho: &mut Child, prazo: Duration) -> bool {
     }
 }
 
+/// `stop()` de `opencode-process.cjs:371-406`: marca `stopping`, SIGTERM, carência
+/// de 2000 ms, confere identidade e escala para SIGKILL; o ledger só some com a
+/// saída confirmada (ou com pid reciclado).
 impl Drop for FilhoServe {
     fn drop(&mut self) {
-        if !self.vivo() {
+        use crate::opencode_orfaos::{Sinal, CARENCIA_MS};
+        if !self.esta_vivo() {
+            self.limpar_ledger();
             return;
         }
-        #[cfg(unix)]
-        {
-            sinal_grupo(self.0.id(), 15);
-            if esperar_saida(&mut self.0, Duration::from_secs(2)) {
-                return;
-            }
-            sinal_grupo(self.0.id(), 9);
+        if let Some(ledger) = &self.ledger {
+            let _ = crate::opencode_orfaos::marcar_parando(&ledger.runtime, &ledger.chave());
+        }
+        let prova = self.identidade();
+        if prova == Identidade::NaoNossa {
+            let _ = esperar_saida(&mut self.filho, Duration::from_millis(CARENCIA_MS));
+            self.limpar_ledger();
+            return;
+        }
+        self.sinalizar(Sinal::Term, prova);
+        if esperar_saida(&mut self.filho, Duration::from_millis(CARENCIA_MS)) {
+            self.limpar_ledger();
+            return;
+        }
+        let prova = self.identidade();
+        if prova == Identidade::NaoNossa {
+            self.limpar_ledger();
+            return;
+        }
+        self.sinalizar(Sinal::Kill, prova);
+        let saiu = esperar_saida(&mut self.filho, Duration::from_millis(500));
+        if saiu || self.identidade() == Identidade::NaoNossa {
+            self.limpar_ledger();
         }
-        #[cfg(windows)]
-        encerrar_arvore(self.0.id());
-        let _ = self.0.kill();
-        esperar_saida(&mut self.0, Duration::from_millis(500));
     }
 }
 
 fn drenar_stdout(filho: &mut FilhoServe) -> mpsc::Receiver<String> {
-    let stdout = filho.0.stdout.take().expect("stdout piped");
+    let stdout = filho.filho.stdout.take().expect("stdout piped");
     let (tx, rx) = mpsc::sync_channel(16);
     std::thread::spawn(move || {
         for linha in BufReader::new(stdout).split(b'\n').map_while(Result::ok) {
@@ -279,8 +336,11 @@ pub(crate) fn pasta_conversa_de_caminho(runtime: &Path, pasta: &str) -> Result<P
 
 pub(crate) fn iniciar(dir: &Path, fake: Option<&str>) -> Result<(FilhoServe, String, String), String> {
     let senha = senha_nova()?;
+    let runtime = raiz_runtime(dir, &arquivo_config(dir));
+    let binario: String;
     let mut comando = match fake {
         Some(script) => {
+            binario = script.to_string();
             let mut comando = Command::new("node");
             comando.arg(script);
             comando
@@ -290,8 +350,8 @@ pub(crate) fn iniciar(dir: &Path, fake: Option<&str>) -> Result<(FilhoServe, Str
             if let Some(versao) = versao_antiga(&caminho) {
                 return Err(format!("OpenCode {versao} não é compatível. Atualize para a 2: opencode upgrade --major"));
             }
+            binario = caminho.to_string_lossy().into_owned();
             let mut comando = Command::new(caminho);
-            let runtime = raiz_runtime(dir, &arquivo_config(dir));
             let workspace = runtime.join("opencode-workspaces");
             std::fs::create_dir_all(&workspace).map_err(|e| format!("Não foi possível preparar o workspace do OpenCode: {e}"))?;
             comando.current_dir(workspace);
@@ -303,6 +363,14 @@ pub(crate) fn iniciar(dir: &Path, fake: Option<&str>) -> Result<(FilhoServe, Str
         .stdin(Stdio::null()).stdout(Stdio::piped()).stderr(Stdio::null());
     let mut filho = FilhoServe::subir(&mut comando)
         .map_err(|e| format!("Não foi possível iniciar o OpenCode: {e}"))?;
+    let pid = filho.filho.id();
+    let entrada = crate::opencode_orfaos::entrada_do_filho(
+        pid, &binario, &|p| crate::opencode_orfaos::ler_info_processo(p), &crate::opencode_orfaos::relogio_do_boot(),
+    );
+    if let Err(erro) = crate::opencode_orfaos::gravar_entrada(&runtime, &entrada) {
+        crate::desklog::anexar_entrada(&dir.to_string_lossy(), "opencode", "info", &format!("ledger não gravado: {erro}"));
+    }
+    filho.ledger = Some(LedgerVivo { runtime, entrada });
     let linhas = drenar_stdout(&mut filho);
     let limite = Instant::now() + Duration::from_secs(30);
     let base = loop {
```
