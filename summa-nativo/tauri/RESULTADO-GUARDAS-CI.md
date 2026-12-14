# Resultado — guardas no CI (guardas-ci)

Base `74c2d0e`, branch `t3/guardas-ci`. Sem push (o orquestrador empurra).

## Progresso

- 2026-12-14 18:53 -03 — leitura das regras comuns, do pedido e das cinco skills do pstack; inventário dos pontos de lançamento (82 locais em `scripts/` + medidas/testes-janela/updater), dos caminhos reais no Rust (`dir_casca_de` em `lib.rs`) e dos furos concretos (roteiros legados com env manual; `capturar-153-b11editor` sem `--user-data-dir`; `medir-summa` sem `--user-data-dir`).
- 2026-12-14 — acréscimo do orquestrador: (b) inclui a pasta `runtimePath` do `config.json` real em "Application Support/Mesa de Estudos" (só essa chave; runtimePath inexistente falha com erro claro); `cargo test` do CI roda com HOME/APPDATA/XDG temporários (preservando CARGO_HOME/RUSTUP_HOME) porque o PR #29 faz `dir_casca()` copiar para a pasta padrão sem a variável — guarda estática pega teste Rust que chame `dir_casca()` sem `SUMMA_NATIVO_CASCA_DIR`.
- 2026-12-14 19:07 -03 — implementação: (a) `validarAmbienteDeLancamento` + `lancarAppIsolado`/`executarAppIsoladoSincrono` no módulo comum, 90 lançamentos migrados (5 roteiros com env manual corrigidos pelo módulo comum, `capturar-153-b11editor` e `provar-ambitus-real-b11` ganharam `--user-data-dir`, `medir-summa`/`rodada-generica` corrigidos com exceções explícitas). (b) `caminhosDeDadosReais` com `runtimePath` + `scripts/retrato-dados-reais.mjs` (lstat, vazio reprova, sentinelas só-CI). (c) sobrevivente reprova com PID/base no `finally` e no gancho de saída (`exitCode=1`, provado em probe); Windows = lacuna declarada (`AVISO_SERVE_NAO_VERIFICAVEL`). (d) workflow com `cargo test --locked` completo e retrato antes/depois. Suíte nova `tests/guardas-ci.test.mjs`: 25/25 verde.
- 2026-12-14 19:10 -03 — capturas reais com a guarda ligada: fiel por CDP (`capturar-153-cdp.mjs claro`, 1600×1020, curso sintético "Cálculo ILucas" visível) e porte real por `prova-isolamento-webview.mjs` (7/7 PASS, bundle lançado com o ambiente validado a cada subida); retrato real antes/depois das capturas idêntico (3608 entradas, mesmo hash).
- 2026-12-14 19:11 -03 — cargo por `comum/pesado.sh` com HOME temporário e CARGO_HOME/RUSTUP_HOME preservados: módulos `isolamento_webview` (4 ok) e `pasta_sem_env_e_a_de_producao_fiel` (1 ok); retrato real conferido de novo, intacto.

## Onde cada regra falha

| Regra | Guarda | Onde falha |
|---|---|---|
| (a) Todo lançamento do app pelo isolamento, com o ambiente isolado | `lancarAppIsolado`/`executarAppIsoladoSincrono` validam HOME/TMPDIR/casca/userData em tempo de execução (`validarAmbienteDeLancamento`); varredura git completa em `tests/guardas-ci.test.mjs` proíbe spawn-family cru mirando o app (Electron, porte, driver WebDriver, `process.execPath`+cli.js) e exige `criarBaseIsolada(`. Lançamento cru só passa com env demonstrável: import + base própria + `env` vindo de `ambienteIsolado(iso)` inline ou por variável rastreável (+ `--user-data-dir` da base se Electron) — é o caso do `provar-fix-livros-progresso.mjs` da fatia `fix-livros-progresso`, aceito como está (conferido contra o arquivo real). Exceções explícitas com motivo; exceção podre reprova | `npm test` (varredura + validador) e runtime de cada roteiro |
| (a) Janela secundária sem perfil isolado | Varredura Rust: todo `WebviewWindowBuilder::new` embrulhado em `isolamento_webview::aplicar` ou aplicado antes do `.build()` | `npm test` |
| (b) Nenhum teste toca dados reais | Validador recusa Application Support/Summa e Mesa de Estudos, %APPDATA%, ~/.config e o `runtimePath` do config real — inclusive por symlink (`caminhoRealResolvido`); `criarBaseIsolada` recusa base informada dentro deles. Retrato por `lstat` (path/tamanho/mtime) antes/depois; vazio reprova; sentinelas sintéticas só-CI (só se a pasta não existir) | `npm test` (validador, retrato com fakes, semeadura) e CI (retrato real do runner) |
| (b/cargo) `cargo test` não toca o padrão | Passo do CI com HOME/APPDATA/LOCALAPPDATA/USERPROFILE/XDG temporários, `CARGO_HOME`/`RUSTUP_HOME` preservados e `SUMMA_NATIVO_CASCA_DIR` desfeita; varredura Rust reprova teste que chame `dir_casca()` sem definir a variável no mesmo teste | `npm test` (varredura) e CI (`cargo test`) |
| (c) `opencode serve` morto após cada captura | Pós-limpeza em `encerrarCapturaIsolada[Sincrono]`: sobrevivente da base lança `ERRO_SERVE_SOBREVIVENTE` com PID e base; no gancho de saída vira stderr + `exitCode=1`. Serve alheio (`--service`, `~/.local/share` real, outra base) nunca conta | `npm test` (fakes nomeados) e runtime de cada roteiro |
| (d) `cargo test` completo no CI | Um passo `cargo test --locked --release --features tauri/custom-protocol` nos 3 SOs, antes dos builds; removidos os filtros `processo::…` e `abrir_so::` | CI |

## O que mudou nos roteiros que reprovavam

- Env manual (`{...process.env, HOME}`) trocado por `ambienteIsolado(iso, …)` preservando as chaves de cada prova: `capturar-153-b11editor`, `capturar-153-b11pend`, `provar-tauri-b11editor`, `provar-tauri-b11pend`, `provar-tauri-b11porte`.
- `capturar-153-b11editor`: ganhou `...argumentosElectronIsolados(iso)` (antes lançava a fiel sem `--user-data-dir`).
- `capturar-153-b11pend`: `--user-data-dir` temporário agora é incondicional (antes só no modo diálogo de export).
- `provar-ambitus-real-b11`: Ambitus (Electron) ganhou `--user-data-dir=${isoAmbitus.userDataDir}` (antes só HOME isolado; no macOS o Electron ignora HOME para userData).
- `medidas/medir-summa.mjs`: ganhou `--user-data-dir` temporário. `medidas/rodada-generica.mjs`: HOME/TMPDIR/XDG temporários próprios. Os dois seguem fora da função única como exceções explícitas com motivo (medição histórica fase-0).
- `captura-cdp.mjs`: `capturarViaCdp` lança pela função única com `baseIsolada` do chamador; exceção explícita (quem cria a base é o chamador). `capturar-153-cdp.mjs` passa `iso`.
- `ambienteIsolado` passou a definir `XDG_CONFIG_HOME=<base>/xdg-config` (o herdado apontaria para o `~/.config` real, de onde o porte lê a config global do opencode).
- Demais 90 locais: `spawn(` → `lancarAppIsolado(isoVar, ` (e 2 `execFileSync` → `executarAppIsoladoSincrono(iso, `), mesmo comando/args/env/opções — só validação nova antes do processo nascer. O roteiro da fatia `fix-livros-progresso` (`provar-fix-livros-progresso.mjs`, `spawn(BINARIO, [], {env: ambienteIsolado(iso, …)})`) é aceito como está pela guarda (env rastreável até `ambienteIsolado(iso)`; conferido contra o arquivo real da outra worktree: zero problemas) — sem migração na hora do merge.

## Saídas reais

Verde (depois de `npm ci` — sem ele, 56 arquivos de teste morriam com `Cannot find package '@tauri-apps/api'`, pré-existente desta worktree nova):

```text
$ npm test
ℹ tests 801
ℹ pass 800
ℹ fail 0
ℹ skipped 1

$ npm run check
check: sintaxe ok em 312 arquivos.

$ npm run verify:fidelidade
verify:fidelidade: ok — 673 arquivos conferem com desk/src v1.5.3 (nenhum byte divergiu).
```

Vermelho da guarda com violação real inserida (`scripts/provar-violacao-guardas.mjs` com `spawn(BIN_ELECTRON, …, {env: process.env})`, `git add`), depois removida:

```text
$ node --test tests/guardas-ci.test.mjs   (com a violação)
✖ varredura real: todo arquivo versionado que lança o app passa pela função única
  + 'summa-nativo/tauri/scripts/provar-violacao-guardas.mjs:3 lançamento de app fora de lancarAppIsolado/executarAppIsoladoSincrono (spawn BIN_ELECTRON)',
  + 'summa-nativo/tauri/scripts/provar-violacao-guardas.mjs: sem criarBaseIsolada( (base isolada e limpeza comuns)'
ℹ pass 24 / fail 1        (exit=1)

$ node --test tests/guardas-ci.test.mjs   (após remover)
ℹ pass 25 / fail 0        (exit=0)
```

Retrato real local (só contagem e hash, como manda a guarda):

```text
$ node scripts/retrato-dados-reais.mjs tirar
{"ok":true,"modo":"tirar","entradas":3608,"hash":"e7594d5ea178e293ed595b237eec99532cc1c6f99bfc4becf983b876f959f165"}
$ node scripts/retrato-dados-reais.mjs conferir   (depois das capturas e dos testes cargo)
{"ok":true,"modo":"conferir","entradas":3608,"hash":"e7594d5ea178e293ed595b237eec99532cc1c6f99bfc4becf983b876f959f165"}
```

Capturas/provas reais com a guarda ligada:

```text
$ node scripts/capturar-153-cdp.mjs claro --desk /tmp/guardas-capturas/ref153 --saida /tmp/guardas-capturas/fiel-claro.png
{"ok":true,"tema":"claro","saida":".../fiel-claro.png","largura":1600,"altura":1020,"bytes":47826}

$ node scripts/prova-isolamento-webview.mjs
PASSO 1 A grava a chave … PASSO 7 limpeza apagou os dois armazenamentos (serves encerrados: 0)
RESULTADO: 7/7 PASS

$ cargo test --locked isolamento_webview   (via comum/pesado.sh, HOME temporário)
test result: ok. 4 passed; 0 failed; 304 filtered out
$ cargo test --locked pasta_sem_env
test test_costuras_inertes::pasta_sem_env_e_a_de_producao_fiel ... ok
```

YAML do workflow válido (ruby Psych: 29 steps) e o script do passo `cargo test` com `bash -n` limpo.

## O que não ficou coberto

- **Windows, sobrevivência do serve (lacuna declarada):** sem `lsof`, e o filho não anuncia PID ao roteiro (o porte lê só a porta no stdout), a identificação pela base não é verificável no Windows. O comportamento é declarar (`AVISO_SERVE_NAO_VERIFICAVEL` no stderr + `serveNaoVerificavel` no resumo), nunca passar em silêncio — não finjo que passou. A própria morte do serve no Windows continua sendo do `FilhoServe::drop` do porte (`taskkill` da árvore). O mesmo vale para Linux sem `lsof`/`ps` no PATH.
- **PNG do porte no macOS:** tentados `provar-tauri-b8.mjs virgem claro` e `provar-tauri-b11f10.mjs rodada claro` — ambos param antes do lançamento por fixtures de fatias anteriores ausentes neste Mac (`casca-b7-prova/virgem`, `casca-b11f8-prova/casca-lado-claro`), alheio a esta fatia. O lado porte ficou provado com o bundle real (`prova-isolamento-webview`, 7/7), sem PNG.
- **`cargo test` completo nos 3 SOs e o retrato no CI:** só valem quando o orquestrador empurrar a branch. Localmente rodei só os dois módulos da fatia. Se algum teste falhar em Windows/Linux por defeito do teste, o passo novo o expõe (nada escondido com `cfg`/`ignore`); se for defeito de produto, aparecerá na primeira rodada do CI para o orquestrador decidir.
- **PR #29 (fase-1) não mesclado aqui:** a guarda estática de `dir_casca()` e o HOME temporário do passo foram escritos contra o comportamento descrito (copiar para o padrão sem a variável). Depois do merge, a varredura roda sobre o código novo; se o PR renomear a função, o padrão `/dir_casca\(\)/` precisa acompanhar.
- **Os 90 roteiros migrados mecanicamente** não foram reexecutados um a um (são roteiros manuais de captura/prova de fatias passadas); a migração preserva comando/args/env/opções e só acrescenta a validação — sintaxe conferida no `check` inteiro, e dois caminhos reais executados de ponta a ponta (CDP da fiel e bundle do porte). Um roteiro cujo env legítimo escape das regras do validador (ex.: casca fora da base/tmp/cache/registrada) vai reprovar na primeira execução dele, com a mensagem nomeando valor e formato esperado — é o comportamento desejado, mas fica o risco de falso positivo em roteiro antigo não reexecutado.
- **`process.exit(n)` explícito em roteiro:** se um roteiro chamar `process.exit(0)` depois da limpeza, o gancho ainda roda e marca `exitCode=1` na sobrevivência (provado em probe para o fim natural; o `exit(0)` explícito não foi exercitado).
- Disco livre em `/` ao fim: ~31,5 GB (acima do piso de 28311896 KiB).
