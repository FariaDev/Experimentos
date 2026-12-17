# RESULTADO — limpeza de cadernos em modo de teste/cópia isolada (cadernos-modo-teste)

Data: 17/12/2026. Worktree `/Volumes/Hd 1tb/summa-slices/cadernos-modo-teste`, branch
`t3/cadernos-modo-teste`, base `t3/mcp-tinta-pasta-fiel` `a82a7fcc`. Sem subagentes, sem
`git stash`, sem push. `ESTADO.md`, `PARIDADE.md`, `casca-real/src` e
`casca-real/tutor-mcp-shim.mjs` não foram tocados. Nenhum app/fiel foi aberto, sem rede real e
sem dados reais do Lucas; a fiel foi só leitura em `~/Developer/summa/desk`.

## Progresso

- 17/12 00:39 — Leitura do pedido, `REGRAS.md`, `regras-comuns.md`, `RESULTADO-MCP-TINTA-PASTA-FIEL.md`
  e skills `principle-boundary-discipline`, `principle-test-behavior-not-implementation`, `deslop`.
- 17/12 00:45 — Teste de comportamento escrito em `cadernos_testes.rs`; vermelho rodado pela trava.
- 17/12 01:33 — Correção em `cadernos.rs`, cenários extras de sinal único, verde Rust; gates JS.
- 17/12 01:41 — RESULTADO, conferência da árvore e commit local.

## 1. Linhas lidas

### Fiel (1.5.3, só leitura)

- `~/Developer/summa/desk/main.cjs:89-90`: `require('./notebook-leftovers.cjs')` e
  `TEST_MODE=process.env.DESK_TEST==='1'`.
- `~/Developer/summa/desk/main.cjs:164-165`: no `app.whenReady`, `setImmediate(() =>
  cleanNotebookLeftovers({fs, runtimeDir: runtime, pluginDirs: TEST_MODE ? [] :
  xournalPluginDirs(), log: line => appendLog('limpeza', line)}))` — em teste a limpeza recebe
  lista vazia de pastas de plugin.
- `~/Developer/summa/desk/notebook-leftovers.cjs:25-28` (`RUNTIME_LEFTOVERS`), `:164-211`
  (`cleanNotebookLeftovers`, laço de `pluginDirs` e remoção de `MesaPagina` +
  `.mesa-instalacao`), `:221-226` (`xournalPluginDirs`, `XDG_CONFIG_HOME` absoluto >
  `LOCALAPPDATA` > `<home>/.config/xournalpp/plugins`).

### Porte

- `src-tauri/src/cadernos.rs:325-344` (antes): `xournal_plugin_dirs_do_ambiente` resolvia
  `XDG_CONFIG_HOME`/`LOCALAPPDATA`/`HOME` sem olhar o modo; `casca_cadernos_limpar` (registrado
  em `lib.rs:1861`) passa essas pastas a `limpar_sobras_cadernos`. `shim-boot.mjs:4133-4139` chama
  `casca_cadernos_limpar` no `desk.init`.
- **Como o porte sabe que está em teste/prova/cópia isolada** (sinais já existentes no código):
  - `src-tauri/src/tutor.rs:278-290`: `SUMMA_NATIVO_SEM_REDE=1` é o marcador de "execução
    isolada de teste/prova (`scripts/isolamento-captura.mjs` e o workflow do CI põem
    `SUMMA_NATIVO_SEM_REDE=1`)"; só o valor exato `"1"` vale (`zen_ao_vivo_sem_rede`).
  - `src-tauri/src/isolamento_webview.rs:56-68` e `src-tauri/src/lib.rs:183-199`:
    `SUMMA_NATIVO_CASCA_DIR` não vazia é a base da cópia isolada ("isola nas provas").
  - `scripts/isolamento-captura.mjs:232-264` (`ambienteIsolado`): toda execução isolada pela
    guarda comum põe `HOME`/`TMPDIR`/`XDG_CONFIG_HOME` temporários, `SUMMA_NATIVO_SEM_REDE=1` e
    `SUMMA_NATIVO_CASCA_DIR` (salvo `semCascaDir` explícito em provas de migração).
  - O porte, portanto, reconhece teste/prova/cópia isolada por `SUMMA_NATIVO_SEM_REDE == "1"` ou
    `SUMMA_NATIVO_CASCA_DIR` não vazia; nenhuma variável nova foi inventada. Fora dos dois
    sinais (app normal), nada muda.

## 2. O que mudou

- `src-tauri/src/cadernos.rs:325-353`: nova função pura `em_teste_ou_copia_isolada(sem_rede,
  casca_dir)` (mesmos critérios dos sinais acima). `xournal_plugin_dirs_do_ambiente` devolve
  `Vec::new()` nesse modo, espelhando `TEST_MODE ? [] : xournalPluginDirs()` da fiel; fora dele
  chama `xournal_plugin_dirs_de` exatamente como antes.
- `src-tauri/src/cadernos_testes.rs:189-319`: testes de comportamento pelo comando real
  `casca_cadernos_limpar` em processo filho (ambiente isolado por processo, sem mutar o
  ambiente dos outros testes):
  - `limpeza_em_modo_de_teste_preserva_plugin_em_home_falso_fora_da_base`: roda três cenários
    — guarda completa (`SUMMA_NATIVO_SEM_REDE=1` + `SUMMA_NATIVO_CASCA_DIR`), prova sem casca
    (`SEM_REDE=1` + `LEARNING_DESK_RUNTIME`) e sonda que tira `SEM_REDE` mas mantém a cópia
    isolada (`CASCA_DIR`). Nos três, uma pasta `MesaPagina` válida (manifesto/hashes) num HOME
    falso fora da base isolada continua intacta depois da limpeza; as sobras do runtime
    (`notebook-ink`, `ink-convert-bridge.json`, `opencode-workspaces/notebook-ink`) saem, o
    marcador é gravado e (nos cenários com casca) o log não cita `MesaPagina`.
  - `limpeza_normal_apaga_plugin_e_sobras_sem_marcador_de_teste`: sem os sinais de teste, o
    plugin válido e as sobras são apagados e o marcador é gravado, como antes.
  - Os 7 testes Rust anteriores de `cadernos` continuam verdes.
- `casca-real/shim-boot.mjs`/`casca.html` não mudaram; gerador não foi rodado (não havia shim a
  regenerar).

## 3. Vermelho → verde

Comando pela trava (`CARGO_HOME=/Volumes/Hd 1tb/summa-slices/cargo-home`,
`CARGO_TARGET_DIR=$HOME/Library/Caches/summa-nativo/target-tauri`,
`../comum/pesado.sh cargo test --offline --release --manifest-path src-tauri/Cargo.toml --lib
cadernos`):

- **Vermelho** (antes da correção, só com o cenário inicial do teste de modo de teste):
  `test cadernos::testes_cadernos::limpeza_em_modo_de_teste_preserva_plugin_em_home_falso_fora_da_base ... FAILED`;
  pânico em `src/cadernos_testes.rs:243:79` lendo `main.lua` do plugin: `NotFound` — a limpeza
  havia apagado o plugin válido do HOME falso em modo de teste. Resultado:
  `test result: FAILED. 8 passed; 1 failed; 0 ignored; 0 measured; 361 filtered out`
  (`capturas-cadernos-modo-teste/vermelho-rust-cadernos.txt`).
- **Verde** (depois da correção; o teste de modo de teste foi ampliado com os dois cenários de
  sinal único e rerodado): `test result: ok. 9 passed; 0 failed; 0 ignored; 0 measured; 361
  filtered out; finished in 0.03s` (`capturas-cadernos-modo-teste/verde-rust-cadernos.txt`).

## 4. Gates

- Rust pela trava (`--lib cadernos`): **9 passed; 0 failed; 361 filtered out** (verde acima;
  vermelho 8 passed / 1 failed).
- `npm test` inteiro em bash (`bash -c '… npm test'`): `ℹ tests 1014`, `ℹ suites 9`,
  `ℹ pass 1011`, `ℹ fail 0`, `ℹ cancelled 0`, `ℹ skipped 3`, duração `78421 ms`, `EXIT=0`
  (`capturas-cadernos-modo-teste/npm-test-full.txt`).
- `npm run check`: `check: sintaxe ok em 394 arquivos.`, `EXIT=0`
  (`capturas-cadernos-modo-teste/check.txt`).
- `npm run verify:fidelidade`: `verify:fidelidade: ok — 673 arquivos conferem com desk/src v1.5.3
  (nenhum byte divergiu).`, `EXIT=0` (`capturas-cadernos-modo-teste/fidelidade.txt`).
- Gerador 2×: não rodado porque `casca-real/shim-boot.mjs` e `casca.html` não mudaram.

## 5. Lacunas e observações

1. **Sinais aceitos**: além de `SUMMA_NATIVO_SEM_REDE=1` (teste/prova), a limpeza também não toca
   plugins quando `SUMMA_NATIVO_CASCA_DIR` está definida (cópia isolada, inclusive sondas que
   removem `SEM_REDE`). O app normal não define nenhum dos dois e segue limpando as pastas do
   Xournal do usuário; se o Duet preferir só `SUMMA_NATIVO_SEM_REDE=1`, a restrição é uma linha
   em `em_teste_ou_copia_isolada`.
2. **Fiel não executada**: o mapa é leitura de código 1.5.3; nenhuma captura nova da fiel ou do
   app, nenhum `test:janela`/build `.app` (não pedidos nesta fatia). A prova de comportamento é
   o comando Rust real rodado em processo filho sobre diretórios temporários.
3. **Só macOS nesta máquina**: os testes novos usam `XDG_CONFIG_HOME` absoluto (que vence em
   todos os SOs no `xournal_plugin_dirs_de`), mas não foram executados em Windows/Linux aqui;
   `npm test` e `check`/`fidelidade` foram rodados inteiros no macOS.
4. **Suíte Rust completa**: rodei só `--lib cadernos` (fatia), não a suíte Rust inteira no Mac
   (regra comum: CI). `node_modules` não veio na worktree; copiado com `rsync -a` de
   `/Volumes/Hd 1tb/summa-slices/fase-1/summa-nativo/tauri/node_modules/` (ignorado pelo git).
5. **Disco/processos**: nenhum processo iniciado ficou vivo ao fim; os testes usam `tempfile` e
   filho de teste próprio. Disco livre em `/` no fechamento registrado na entrega.
