# Resultado: recolher o `opencode serve` órfão da sessão morta

Sem crate, feature, workflow, CSP ou allowlist novos; `casca-real/src` e
`casca.html` intocados. Módulos: `opencode_orfaos.rs` (ledger e recolha),
`opencode_processo_so.rs` (leitura, existência e sinal), `opencode_dono_hora.rs`
(hora de início), `opencode_sinais.rs` (SIGHUP, SIGINT e SIGTERM no POSIX).

## O que foi portado

| 1.5.3 (`desk/src/agents/...`, `desk/main.cjs`) | Porte Rust | Observação |
|---|---|---|
| `opencode-orphans.cjs:37,39,41,44,48` constantes `LEDGER_FILE`, `MESA_SERVE_ARGS`, `ESCALATE_AFTER_MS=2000`, `PROCESS_INFO_TIMEOUT_MS=2000`, `TASKKILL_TIMEOUT_MS=1000` | `opencode_orfaos.rs` | mesmos valores e mesmos nomes de arquivo/args |
| `opencode-orphans.cjs:68-96` `ledgerPath`/`readEntry` (pid>1, pgid fallback, ownerPid positivo, campos ausentes viram texto vazio, `stopping===true`) | `caminho_ledger`, `ler_entrada` | mesmo `<runtime>/opencode-servers.json`; JSON de 1.5.3 lido pelo porte (inclusive `pid`/`pgid` como string, `pgid` estragado cai no pid) e vice-versa |
| `opencode-orphans.cjs:107-129` `writeEntry` (tmp + rename atômico, `<arquivo>.<pid>.tmp`, ordem das chaves, normalizações, pid<=1 recusa) | `gravar_entrada` | `serde_json` com `rename` explícito na ordem pid, pgid, binary, commandLine, startTime, ownerPid, ownerStartTime, stopping; o tmp leva o pid de quem grava |
| `opencode-orphans.cjs:132-134` `clearEntry` | `limpar_entrada` | remove ignorando ausência |
| `opencode-orphans.cjs:149-154` `markEntryStopping` (só mesmo pid + mesma hora) | `marcar_parando` | não toca registro de outra Mesa |
| `opencode-orphans.cjs:163-169` `clearEntryIfMatches` (pid e startTime quando dado; startTime vazio casa por pid) | `limpar_se_bate` | usado no stop, na escalada e no descarte |
| `opencode-orphans.cjs:172-291` `hasMesaArgs`, `baseName` (`.exe/.cmd/.bat`), `serveBinaryFromCommandLine`, `isMesaServe`, `shimTargetPath` (`opencode2`→`opencode`/`opencode.exe`), `sameProgramPath`, `headSuffix` (caminho com espaço), `isShimTargetServe`, `isAnnotatedServe` (mesma hora E comando/binário) | `partes_com_args`/`tem_args_mesa`, `nome_base`, `binario_do_serve`, `eh_serve_mesa`, `alvo_shim_path`, `normalizar_caminho`/`mesmo_caminho`, `sufixo_cabeca`, `eh_alvo_shim_serve`, `esta_anotado_serve` | cobre binário direto, script com shebang, shim `opencode2` e caminho com espaço; processo fora do ledger nunca entra |
| `opencode-orphans.cjs:293-334` `readWindowsProcessInfo` (PowerShell `Get-CimInstance Win32_Process`, `ToFileTimeUtc`, JSON) e `readProcessInfo` (POSIX `ps -p PID -o lstart= -o command=` com `LC_ALL=C`); timeout de 2000 ms; saída inválida vira null | `script_powershell`, `interpretar_powershell`, `interpretar_ps`, `ler_info_com`, `ler_info_processo`, `executar_com_prazo` | mesmos argumentos e mesmos limites de tempo; `executar_com_prazo` mata o leitor no estouro e não prende o app |
| `opencode-orphans.cjs:341-351` `processExists` (`process.kill(pid,0)`; EPERM conta vivo) | `processo_existe`/`existe_no_so` | POSIX `kill(pid,0)` + EPERM; Windows como o `uv_kill(pid,0)` do libuv: `OpenProcess(QUERY_LIMITED|SYNCHRONIZE)`, `GetExitCodeProcess == STILL_ACTIVE (259)` e `WaitForSingleObject(...,0) == WAIT_TIMEOUT (258)`; ACCESS_DENIED=5 conta vivo; pid<=1 nem chama OS |
| `opencode-orphans.cjs:353-386` `killGroup` (POSIX grupo `-pgid`, ESRCH ok; Windows `taskkill /PID /T /F` com prazo 1000 ms, `windowsHide`, erro silencioso; pid/pgid <=1 nunca sinaliza; `pgid` inválido cai no pid) | `matar_grupo`, `matar_grupo_com` | `matar_grupo_com` é testável por injeção do executor (`taskkill`); no POSIX `kill(-pgid, 15/9)` com guarda dupla; `sinalizar_direto` reproduz `signalServeChild` sem prova (`opencode-serve-stop.cjs:19-27`) |
| `opencode-orphans.cjs:388-411` `ownerStillRuns` (sem prova de hora: existe = viva; com hora: compara `startTimesMatch`; leitura falha cai em existe; na dúvida viva) | `dono_vivo` | mesmo critério; dono vivo nunca é tocado e registro fica |
| `opencode-orphans.cjs:413-446` `scheduleEscalation` (timer `unref`, re-lê identidade, `SIGKILL` no grupo se bateu, limpa só o próprio registro; sem leitura/`exists` falso guarda registro; pid reciclado não mata) | `agendar_escalada` | timer = thread destacada (`MundoReal::agendar`), não segura o processo; callback faz exatamente a mesma prova e limpeza |
| `opencode-orphans.cjs:448-492` `sweepOrphans` (sem ledger nem lê processo; dono vivo mantém; pid morto limpa; sem prova mantém; sem hora mantém; identidade errada descarta; SIGTERM já + escalada em timer; motivo de cada skip e listener `done`) | `recolher_orfas` com trait `Mundo` | mesmas ordens e mesmas frases de motivo (`a Mesa dona...`, `processo não existe mais`, `sem prova...`, `sem hora...`, `a linha de comando...`, `o SIGTERM não pôde ser enviado`) |
| `opencode-owner-time.cjs:48,54,57-111` `START_TIME_TOLERANCE_MS=3000`, âncora `BOOT_START_MS`, `formatLstart` (locale C/hora local), `processStartTime` (POSIX lstart / Windows FileTime UTC 100 ns), `startTimeMs`, `startTimesMatch` (tolerância 3 s) | `Relogio`, `marcar_inicio` (chamada em `lib.rs`), `ancora_boot`, `process_start_time`, `relogio_do_boot`, `formatar_lstart`, `partes_locais` (`localtime_r`/`mktime` no Unix), `start_time_ms`, `start_times_match` | âncora medida uma vez no arranque do processo (não na gravação), como o módulo 1.5.3; FileTime com o mesmo arredondamento `Math.round` em f64; tolerância de 3 s cobre o erro real do `ps` |
| `opencode-process.cjs:303-325` grava o registro logo após o spawn (pid, pgid, binary do comando real, commandLine, startTime da 1ª/2ª leitura, ownerPid, ownerStartTime da leitura do dono ou fallback de relógio, `stopping:false`), loga `ledger não gravado: ...` se falhar | `opencode_processo.rs` `iniciar` + `entrada_do_filho`, `relogio_do_boot` | 2 tentativas de leitura por processo (`PROCESS_INFO_ATTEMPTS=2`); fallback do dono nunca fica vazio; grava no runtime (`raiz_runtime`), mesmo arquivo; falha de gravação loga a frase fiel e o app segue |
| `opencode-process.cjs:330-335,431-438` limpa só o próprio registro na saída/erro/falha de spawn | `FilhoServe::vivo`/`limpar_ledger` em `opencode_processo.rs`; `Drop` | `limpar_se_bate` exige pid+hora; `iniciar` mantém `LedgerVivo` só com a entrada gravada |
| `opencode-process.cjs:342-406` `childIdentity`, `markStopping`, `requestStop` (SIGTERM; prova `ours`→grupo, `unproven`→filho direto), `stop` (SIGTERM, carência 2000 ms, re-prova, SIGKILL, 500 ms; ledger `stopping` fica sem saída confirmada; `not-ours` não sinaliza; limpa só registro próprio) | `FilhoServe::identidade`, `sinalizar`, `impl Drop for FilhoServe` (`opencode_processo.rs`) | `Drop` faz o mesmo roteiro de forma síncrona; no POSIX `sinalizar_direto` manda só ao pid quando não há prova; no Windows `taskkill /T /F` como a 1.5.3; sem saída confirmada o registro `stopping` fica para a próxima abertura |
| `opencode-serve-owner.cjs:402-412` `sweepAtBoot` (roda uma vez na partida; chama sweep; loga cada recolhido e cada skip; catch loga `recolha de órfãos falhou: ...` e devolve vazio) + `main.cjs:160` (`openCodeTutor.sweepAtBoot()` no `whenReady`) | `logar_recolha`, `recolher_e_logar`, `recolher_na_partida`; chamada em `lib.rs` no `setup` após a migração | só as 4 frases de log da 1.5.3 (`servidor órfão da Mesa recolhido (pid N)`, `registro velho não recolhido (pid N: motivo)`, `recolha de órfãos falhou: ...`, `ledger não gravado: ...`), área `opencode`, nível `info` pelo `desklog`; sem diag/`eprintln` novo |

## Segurança

- Só recebe sinal o pid anotado no nosso `<runtime>/opencode-servers.json`, com
  dono morto, hora de início igual e linha de comando do serve da Mesa. Pid e
  grupo <= 1 nunca chegam ao sistema. Não há busca por nome.
- O ledger não guarda senha nem chave: pids, caminhos, linha de comando, horas
  e `stopping`.
- O `desk.log` só recebe as quatro frases da 1.5.3.
- Os testes usam pasta temporária e só sinalizam processo que criaram.

## Sinais do sistema

Na 1.5.3 o Electron transforma SIGHUP, SIGINT e SIGTERM em `before-quit`, que
encerra o servidor com teto de 3 s (`desk/main.cjs:441-466`). O Tauri não
instala handler nenhum; o porte instala um que só escreve num pipe, e uma
thread normal para o servidor e pede a saída pelo `RunEvent::Exit`.

- Repetir o mesmo sinal derruba o app na hora, como no Electron.
- Um sinal diferente (SIGHUP e depois SIGTERM, no logout) não corta a parada.
  A primeira versão cortava e deixava o servidor vivo; a revisão corrigiu, com
  o teste `sinal_diferente_durante_encerramento_nao_corta_a_parada`.

## Outra correção da revisão

Ao parar com identidade "não nossa", o porte desistia depois da carência. A
1.5.3 confere a identidade outra vez e só então decide
(`opencode-process.cjs:386-398`). O `Drop` segue agora o mesmo roteiro.

## Diferenças que ficam

- Se o servidor morre sozinho com o app aberto, o registro some na checagem
  seguinte, não no evento `exit` do Node. A recolha descarta pid morto.
- SIGKILL no app e Windows não passam por handler; a recolha da partida cobre.

## Ressalva de execução

Na depuração do primeiro vermelho, o agente rodou uma vez
`pkill -f "fake-opencode.mjs serve …"`. O padrão não casa com o OpenCode real,
mas a regra é nunca encerrar por nome ou padrão. Não há `pkill` no código nem
nos testes desta fatia.
