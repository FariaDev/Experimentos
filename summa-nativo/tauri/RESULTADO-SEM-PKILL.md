# RESULTADO — sem-pkill (encerramento só do pid lançado)

- Worktree `/Volumes/Hd 1tb/summa-slices/sem-pkill`, branch `t3/sem-pkill`, base `96b05bd1da6f778802902ed8abb16338c6ef36e5`.
- Commit do código (verificado no CI): `91b35d21846da7c736b1e7c3f84323824035a6a4` (sobre `5fbc31a8eb5131e5b3b5189292a37662e5488f79`, que só falhou no teste do Windows: o resultado do `taskkill /T` só conhece o pid raiz, e a asserção exigia o neto em `alvos`; a morte real do neto já era conferida por `process.kill(pid, 0)`).
- HEAD final: commit deste relatório (`[skip ci]`), logo depois do commit do código.
- Pedido lido (`orq5/pedido-sem-pkill.md`, `orq5/comum-regras.md`); nenhum `pkill`/`killall`/`kill` por nome usado em shell, depuração ou teste.

## Mudança (sem tocar código do app)

- Novo módulo `summa-nativo/tauri/scripts/encerrar-arvore.mjs`: `encerrarArvoreDoFilho(filho, opcoes)` assíncrono encerra só a árvore do `ChildProcess` lançado pelo roteiro.
  - POSIX: lê `ps -eo pid=,ppid=,stat=,lstart=` (LC_ALL=C), monta a árvore em pós-ordem partindo **só** do `filho.pid` (descendo por `ppid`), nunca busca nome/linha de comando.
  - Antes de sinalizar relê o `ps` e só sinaliza pid cujo `inicio` (lstart normalizado) ainda é o da leitura que o pôs na árvore: pid reciclado não recebe sinal. Descendentes antes do pai; SIGTERM, espera `tetoMs` (padrão 2 s), depois SIGKILL com nova conferência de `inicio` (espera padrão 1 s).
  - `pid <= 1`, o próprio processo e filho já saído (`exitCode`/`signalCode`) nunca recebem sinal; `ps` ausente/falhando devolve `erro: 'ps indisponível'` sem sinalizar.
  - Windows: `taskkill /PID <pid> /T /F` (só pelo pid lançado; sem `/IM`).
- Reaproveitamento: os 11 roteiros lançam por `lancarAppIsolado` (`scripts/isolamento-captura.mjs:598-605`), que devolve o `ChildProcess` usado como raiz; `criarBaseIsolada` e o gancho de saída (`:82-101`, `:198-200`) já encerram `opencode serve`/apagam webview (`encerrar-captura.mjs`) e ficaram intactos. `captura-cdp.mjs:230` já tem `derrubarArvore` por grupo `detached`; estes roteiros não usam `detached`, então o módulo novo usa a árvore por `ps` a partir do pid lançado.
- 11 roteiros trocados (`capturar-153-{b4,b5,b6,g4,b11f3,b11f5,b11f8,b11f10,b11f12,tutormesa,tutorreal}.mjs`): import de `encerrar-arvore.mjs` e `derrubar()` virou `await encerrarArvoreDoFilho(filho)`; saíram os 11 `pkill` (incluindo o `-P filho.pid` do tutormesa).
- Guarda nova `tests/sem-pkill.test.mjs`: varre todo arquivo de código versionado sob `summa-nativo/` (fora `casca-real/src/` e a própria guarda) tirando comentários (respeita strings/regex; comentário que proíbe passa) e falha em `pkill`, `killall` ou `taskkill /IM`; autoteste com casos que devem pegar e comentários que devem passar.
- Teste novo `tests/encerrar-arvore.test.mjs` (processos criados pelo teste): filho + neto caem, vizinho com a MESMA linha de comando (conferida por `ps -o command=` no POSIX) e o neto do vizinho sobrevivem; depois o vizinho cai pela mesma função no cleanup. Unitários injetados: `pid <= 1`/próprio/exited nunca sinalizam (nem listam); pid com `lstart` trocado (reciclado) não é sinalizado; teimoso leva SIGKILL depois do teto e na ordem descendente→pai.
- Nenhuma mudança em `casca-real/src`, workflow, Rust, allowlist/MODULO.txt, updater, CSP ou código do app. Resumo do commit: 14 arquivos, 1 módulo novo, 2 testes novos, 11 roteiros (sem diff colado, por pedido).

## Prova vermelho → verde

`node --test tests/sem-pkill.test.mjs tests/encerrar-arvore.test.mjs` na base, antes de trocar os roteiros:

```
✖ nenhum código nosso em summa-nativo/ chama pkill, killall ou taskkill /IM
  summa-nativo/tauri/scripts/capturar-153-b11f10.mjs:186: pkill
  summa-nativo/tauri/scripts/capturar-153-b11f12.mjs:178: pkill
  summa-nativo/tauri/scripts/capturar-153-b11f3.mjs:157: pkill
  summa-nativo/tauri/scripts/capturar-153-b11f5.mjs:164: pkill
  summa-nativo/tauri/scripts/capturar-153-b11f8.mjs:209: pkill
  summa-nativo/tauri/scripts/capturar-153-b4.mjs:134: pkill
  summa-nativo/tauri/scripts/capturar-153-b5.mjs:144: pkill
  summa-nativo/tauri/scripts/capturar-153-b6.mjs:157: pkill
  summa-nativo/tauri/scripts/capturar-153-g4.mjs:135: pkill
  summa-nativo/tauri/scripts/capturar-153-tutormesa.mjs:208: pkill
  summa-nativo/tauri/scripts/capturar-153-tutorreal.mjs:180: pkill
ℹ tests 6   ℹ pass 5   ℹ fail 1
```

Depois da troca: `tests 6, pass 6, fail 0` (inclui o teste real de árvore/vizinho e a varredura verde).

## Varredura fora dos 11 roteiros (só relato; o que é por pid ficou)

- Sem nenhum `killall` ou `taskkill /IM` ativo em `summa-nativo/`; achados só em documentos (`RESULTADO-*.md`, `fase-1/ESTADO.md`) e comentário (`casca-real/src/agents/opencode-orphans.cjs:13` "Nada de `pkill`", `:7` `kill -9`).
- `taskkill /PID <pid> /T /F` (por pid, não nome): `scripts/captura-cdp.mjs:233`, `scripts/prova-instalador-windows.mjs:179`, `scripts/prova-notify-windows.mjs:135`, `src-tauri/src/opencode_processo.rs:143-144` (app Rust), `casca-real/src/agents/opencode-orphans.cjs:377`, `casca-real/src/proc-tree.cjs:31` — mantidos.
- `.github/workflows/summa-nativo-tauri-builds.yml`: sem `pkill`/`killall`/`taskkill`; não alterado.
- Nenhum equivalente `pgrep`/`xargs kill`/`kill` por padrão em código nosso (`casca-real/src/agents/opencode-orphans.cjs:7` só comentário).

## Citações 1.5.3 (comportamento)

- Nunca por nome: `desk/src/agents/opencode-orphans.cjs:13` ("Nada de `pkill`").
- PID/grupo 1 são init; nenhum sinal aceita alvo <= 1: `desk/src/agents/opencode-orphans.cjs:62-64` (`killable` > 1) e `:369`; árvore só com `pid > 0`: `desk/src/proc-tree.cjs:28-31`.
- Hora de início antes de decidir: `desk/src/agents/opencode-orphans.cjs:321-326` (`ps ... -o lstart= -o command=`, locale C), `:287` (`info.startTime !== entry.startTime`), `desk/src/agents/opencode-owner-time.cjs:41-46` (reuso de pid).
- Windows por pid, árvore: `desk/src/proc-tree.cjs:31` e `desk/src/agents/opencode-orphans.cjs:377` (`taskkill /PID ... /T /F`).

## Gates locais (em `summa-nativo/tauri`; sem mudança Rust, cargo não rodou)

- `npm run check`: `check: sintaxe ok em 604 arquivos.`; guarda-sementes ok (58 entradas, 149 declarações).
- `npm test`: 1851 testes, 1848 pass, 0 fail, 3 skip (104 s).
- `npm run verify:fidelidade`: 673 arquivos conferem com desk/src v1.5.3.
- `npm run test:tear`: 200/200 passed (2400 steps).
- `git diff --check`: limpo.

## CI

- Run `50343331060` — https://github.com/FariaDev/Experimentos/actions/runs/50343331060 — `conclusion: success`, `headSha` `91b35d21846da7c736b1e7c3f84323824035a6a4` (branch `t3/sem-pkill`, workflow `summa-nativo-tauri-builds`), lido com `gh run watch 50343331060 --exit-status --interval 60`.
- `checagem rápida (macos|windows|linux)`: success (inclui `npm test` nos 3 SOs).
- `instaladores (macos|windows|linux)` e demais jobs: success (builds, `npm test`, tear, comparador, capturas).
- 1º run `50342009060` no mesmo branch falhou só em `checagem rápida (windows)` (nosso teste); corrigido em `91b35d21` e o run novo acima saiu verde.

## Lacunas

- Se `ps` faltar/falhar no POSIX, a função não sinaliza nada (lado seguro); se o filho já saiu antes do `derrubar`, descendentes reparentados não são atribuíveis pelo pid lançado e não são tocados (nada de busca por nome).
- Roteiros de captura não foram executados (regras: sem captura, sem abrir o app); a prova é a suíte + testes novos.
- Commit deste relatório é `[skip ci]`; o CI cobre o commit de código acima (`headSha` do run).
