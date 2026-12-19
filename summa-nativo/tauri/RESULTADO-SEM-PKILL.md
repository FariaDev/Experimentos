# RESULTADO — sem-pkill (encerramento só do pid lançado)

- Worktree `/Volumes/Hd 1tb/summa-slices/sem-pkill`, branch `t3/sem-pkill`, base `96b05bd1da6f778802902ed8abb16338c6ef36e5`; commit do código `b11b978bd75be28c3b85ba2431ce673f8fa83601` (sobre `91b35d21`/`5fbc31a8`); HEAD final = este relatório `[skip ci]`.
- Pedido e revisão lidos; nenhum `pkill`/`killall`/`kill` por nome ou padrão foi executado (só leitura `ps`/`pgrep`).

## Mudança — roteiros (commits 5fbc31a8..91b35d21)

- `scripts/encerrar-arvore.mjs`: `encerrarArvoreDoFilho(filho)` encerra só a árvore do `ChildProcess` lançado. POSIX lê `ps -eo pid=,ppid=,stat=,lstart=` (LC_ALL=C), pós-ordem a partir só de `filho.pid`; relê `ps` antes de cada sinal e compara `inicio` (lstart) com o da leitura que pôs o pid na árvore; descendentes antes do pai, SIGTERM→espera→SIGKILL reconferido; `pid <= 1`/próprio/já saído nunca sinalizam; Windows `taskkill /PID <pid> /T /F` (sem `/IM`).
- 11 roteiros `capturar-153-{b4,b5,b6,g4,b11f3,b11f5,b11f8,b11f10,b11f12,tutormesa,tutorreal}.mjs`: `derrubar()` → `await encerrarArvoreDoFilho(filho)` (reaproveita o filho de `lancarAppIsolado`, `isolamento-captura.mjs:598-605`; gancho de `criarBaseIsolada` intacto).
- Testes: `tests/encerrar-arvore.test.mjs` (filho+neto caem, vizinho com a MESMA linha de comando sobrevive; pid<=1/exited; pid reciclado; SIGKILL após teto) e guarda `tests/sem-pkill.test.mjs` (pkill/killall/`taskkill /IM`; comentário que proíbe passa).

## Revisão (commit b11b978b)

- `encerrar-arvore.mjs` ganhou `caminhosExatosDaCopia`/`listarProcessosDaCopia`/`encerrarProcessosDaCopia`: `ps -eo pid=,lstart=,comm=` (LC_ALL=C), compara `comm === absoluto` ou `=== realpath` da cópia (sem prefixo/regex); nascimento depois do lançamento (lstart 1 s: mesmo segundo só aceita o `pidLancado` original do spawn; demais exigem segundo posterior, comentado); reconfere caminho exato e início logo antes de cada sinal; SIGTERM→espera→SIGKILL só no mesmo pid reconferido; registra `pid`+`caminho`+`inicio` a cada sinal; sobra não é morta: falha com `pid=... caminho=... inicio=...`.
- `updater-teste/executar.mjs` e `scripts/provar-atualizador-local.mjs`: sem `pgrep`; `matarTudo` usa o módulo pelo caminho exato/lstart (o relaunch pelo `open`/LaunchServices nasce fora do grupo do filho detached); `provar-atualizador-local` guarda `desdeMs` e `pidGrupo` original (`this.pid` muda no relaunch); asserções do pid novo usam a mesma leitura exata; servidor fecha no finally interno.
- `scripts/provar-tauri-b11f6.mjs`: finally `await encerrarArvoreDoFilho(filho)` + grava stdout; sem `pgrep -f`/kill.
- `scripts/provar-tauri-openimage.mjs` e `scripts/capturar-153-openimage.mjs`: nunca encerram o Preview; `fecharPreviewAberto` só manda ⌘W na janela quando o Preview não rodava antes (`pidAntes === null`, conferido por tema em `pidAntesPreview`) e deixa o Preview aberto; se já rodava, não fecha; cleanup do app via `encerrarArvoreDoFilho`. `provar-tauri-g4.mjs` trocou `filho.kill` por `encerrarArvoreDoFilho`; `pgrep -x Finder` só leitura.
- Guarda `tests/sem-pkill.test.mjs`: novo scanner de `pgrep -f`/`pgrep -x` (argumentos de API + opções de shell; não confunde `pgrep -P` nem `grep -qx`): fora da lista explícita reprova; em arquivo listado, `.kill`/`process.kill` no mesmo arquivo reprova; entrada podre reprova; `pgrep -P <pid lançado>` é permitido. Lista de leitura com motivo por linha: `capturar-153-b6.mjs` e `provar-tauri-g4.mjs` (`pgrep -x Finder` só foco da foto) e os dois openimage (`pgrep -x Preview` só localiza janela para fotografar).
- `tests/encerrar-copia.test.mjs`: caminho parecido não casa; nascido antes não recebe sinal; mesmo segundo só `pidLancado`; pid reciclado entre leitura e sinal não recebe; teimoso recebe TERM+KILL, logs com pid/caminho e sobra falha com pid/caminho/início. Sem mudança em código do app, workflow, Cargo ou `casca-real/src`.

## Prova vermelho → verde

Guarda inicial (base + 2 testes novos, antes dos 11 roteiros): `✖` listando 11× `pkill` (`b11f10:186, b11f12:178, b11f3:157, b11f5:164, b11f8:209, b4:134, b5:144, b6:157, g4:135, tutormesa:208, tutorreal:180`); `tests 6 pass 5 fail 1` → depois `tests 6 pass 6 fail 0`.

Guarda da revisão na base (antes das correções; `node --test tests/sem-pkill.test.mjs`):

```
✖ nenhum código nosso em summa-nativo/ chama pkill, killall, taskkill /IM ou pgrep -f/-x com kill
  summa-nativo/tauri/scripts/capturar-153-openimage.mjs:104: pgrep -f/-x com kill no mesmo arquivo ('/usr/bin/pgrep', ['-x', 'Preview'])
  summa-nativo/tauri/scripts/provar-atualizador-local.mjs:299: pgrep -f/-x fora da lista de leitura ('pgrep', ['-f', padrao])
  summa-nativo/tauri/scripts/provar-tauri-b11f6.mjs:168: pgrep -f/-x fora da lista de leitura ('pgrep', ['-f', BASE])
  summa-nativo/tauri/scripts/provar-tauri-g4.mjs:75: pgrep -f/-x com kill no mesmo arquivo ('pgrep', ['-x', 'Finder'])
  summa-nativo/tauri/scripts/provar-tauri-openimage.mjs:105: pgrep -f/-x com kill no mesmo arquivo ('/usr/bin/pgrep', ['-x', 'Preview'])
  summa-nativo/tauri/updater-teste/executar.mjs:198: pgrep -f/-x fora da lista de leitura ('pgrep', ['-f', padrao])
ℹ tests 3   ℹ pass 2   ℹ fail 1
```

Depois: `node --test tests/sem-pkill.test.mjs tests/encerrar-copia.test.mjs tests/encerrar-arvore.test.mjs` → `tests 12 pass 12 fail 0`.

## Varredura e citações 1.5.3

- A frase anterior ("nenhum equivalente pgrep/kill por padrão") era falsa; os casos de `pgrep -f`/`-x` alimentando kill foram corrigidos na Revisão acima. Sem `killall` ou `taskkill /IM` ativo em `summa-nativo/` (só docs e comentário `casca-real/src/agents/opencode-orphans.cjs:13`). `taskkill /PID ... /T /F` por pid mantido: `scripts/captura-cdp.mjs:233`, `scripts/prova-instalador-windows.mjs:179`, `scripts/prova-notify-windows.mjs:135`, `src-tauri/src/opencode_processo.rs:143-144`, `casca-real/src/agents/opencode-orphans.cjs:377`, `casca-real/src/proc-tree.cjs:31`. Workflow sem pkill/killall/taskkill, não alterado.
- 1.5.3: nunca por nome `desk/src/agents/opencode-orphans.cjs:13`; pid/grupo <=1 barrado `:62-64`/`:369` e `desk/src/proc-tree.cjs:28-31`; `ps lstart` locale C `:321-326`, comparação de início `:287` e `desk/src/agents/opencode-owner-time.cjs:41-46`; Windows por pid `proc-tree.cjs:31`/`opencode-orphans.cjs:377`.

## Gates locais (em `summa-nativo/tauri`; sem Rust, cargo não rodou)

- `npm run check`: `check: sintaxe ok em 605 arquivos.`; guarda-sementes ok (58 entradas, 149 declarações).
- `npm test`: 1857 testes, 1854 pass, 0 fail, 3 skip (137 s).
- `npm run verify:fidelidade`: 673 arquivos conferem com desk/src v1.5.3.
- `npm run test:tear`: 200/200 passed (2400 steps). `git diff --check`: limpo.

## CI

- Run `50357412040` — https://github.com/FariaDev/Experimentos/actions/runs/50357412040 — `conclusion: success`, `headSha` `b11b978bd75be28c3b85ba2431ce673f8fa83601` (branch `t3/sem-pkill`, workflow `summa-nativo-tauri-builds`), lido com `gh run watch 50357412040 --exit-status --interval 60`.
- `checagem rápida (macos|windows|linux)`: success (inclui `npm test` nos 3 SOs). `instaladores (macos|windows|linux)` e demais jobs: success.
- Histórico no branch: run `50342009060` falhou só no teste do Windows (corrigido em `91b35d21`); run `50343331060` verde em `91b35d21`.

## Lacunas

- `ps` ausente/falhando: função não sinaliza (lado seguro); filho já saído antes do `derrubar`: descendentes reparentados não são atribuíveis pelo pid lançado e ficam intocados (nada de busca por nome).
- Roteiros de captura, `provar-atualizador-local` e `test:atualizador` não foram executados (regras do pedido): a prova é a suíte e os testes com fakes; a suíte do Mac fica com a orquestradora.
- Commit deste relatório é `[skip ci]`; o CI cobre o commit de código acima (`headSha` do run).
