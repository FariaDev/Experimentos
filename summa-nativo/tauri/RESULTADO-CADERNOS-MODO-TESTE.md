# RESULTADO — limpeza de cadernos em modo de teste/cópia isolada (cadernos-modo-teste)

Data: 19/12/2026 (implementação original em `9f9f89ae`, 17/12; revalidação no topo atual).
Worktree `/Volumes/Hd 1tb/summa-slices/cadernos-modo-teste`, branch `t3/cadernos-modo-teste`,
base de integração `origin/summa-nativo/fase-1` `38d9a963` (merge `8fb735e8`). Sem subagentes,
sem `git stash`, sem abrir app/captura, sem rede real e sem dados reais; a fiel foi só leitura
em `~/Developer/summa/desk`. `ESTADO.md`, `PARIDADE.md` e `casca-real/src` não foram tocados.

## Progresso

- 17/12 00:39-01:41 — leitura da fiel, teste vermelho, correção em `cadernos.rs`, verde Rust,
  gates JS e commit `9f9f89ae` (relatório/capturas originais).
- 19/12 00:36 — sync com `origin/summa-nativo/fase-1` (topo `38d9a963`), merge sem conflito
  (`8fb735e8`); o topo renomeou `semear_runtime` para `preparar_runtime`, ajuste só nos dois
  chamados novos do teste.
- 19/12 00:38 — revisão do commit contra o código atual e vermelho/verde regravados no topo.
- 19/12 00:44 — gates JS, capturas e este relatório; commit, push e CI 3 SOs.

## 1. Linhas lidas

### Fiel (1.5.3, só leitura)

- `~/Developer/summa/desk/main.cjs:89-90`: `TEST_MODE=process.env.DESK_TEST==='1'`.
- `~/Developer/summa/desk/main.cjs:164-165`: `cleanNotebookLeftovers({fs, runtimeDir: runtime,
  pluginDirs: TEST_MODE ? [] : xournalPluginDirs(), log: ...})` — em teste, lista vazia de
  pastas de plugin.
- `~/Developer/summa/desk/notebook-leftovers.cjs:25-28` (`RUNTIME_LEFTOVERS`), `:164-211`
  (`cleanNotebookLeftovers`; o laço de `pluginDirs` remove `MesaPagina` e `.mesa-instalacao`),
  `:221-226` (`xournalPluginDirs`: `XDG_CONFIG_HOME` absoluto > `LOCALAPPDATA` >
  `<home>/.config/xournalpp/plugins`).

### Porte (topo `38d9a963`)

- `src-tauri/src/cadernos.rs:360-367`: `casca_cadernos_limpar` (registrado em `lib.rs:2122`)
  passa as pastas de `xournal_plugin_dirs_do_ambiente` a `limpar_sobras_cadernos`;
  `casca-real/shim-boot.mjs:5298` chama o comando no `desk.init`.
- Sinais já existentes de teste/prova/cópia isolada:
  - `src-tauri/src/tutor.rs:383-389`: `SUMMA_NATIVO_SEM_REDE=1` (só o valor exato) isola a
    conferência ao vivo; o CI e `scripts/isolamento-captura.mjs` o põem.
  - `src-tauri/src/isolamento_webview.rs:55-78` e `src-tauri/src/lib.rs:205-226`:
    `SUMMA_NATIVO_CASCA_DIR` não vazia é a base da cópia isolada.
  - `scripts/isolamento-captura.mjs:264-273`: `ambienteIsolado` põe `HOME`/`TMPDIR`/
    `XDG_CONFIG_HOME` temporários, `SUMMA_NATIVO_SEM_REDE=1` e `SUMMA_NATIVO_CASCA_DIR`
    (salvo `semCascaDir` explícito em prova de migração).

## 2. O que mudou

- `src-tauri/src/cadernos.rs:327-355`: `em_teste_ou_copia_isolada(sem_rede, casca_dir)` (pura)
  devolve verdadeiro com `SUMMA_NATIVO_SEM_REDE == "1"` ou `SUMMA_NATIVO_CASCA_DIR` não vazia;
  `xournal_plugin_dirs_do_ambiente` devolve `Vec::new()` nesse modo, espelhando
  `TEST_MODE ? [] : xournalPluginDirs()`. Fora dos sinais, `xournal_plugin_dirs_de` segue
  exatamente como antes: o app normal continua limpando as pastas do Xournal do usuário.
- `src-tauri/src/cadernos_testes.rs:189-319`: comportamento pelo comando real
  `casca_cadernos_limpar` em processo filho (ambiente isolado por processo):
  - `limpeza_em_modo_de_teste_preserva_plugin_em_home_falso_fora_da_base`: três cenários —
    guarda completa (`SEM_REDE=1` + `CASCA_DIR`), prova sem casca (`SEM_REDE=1` +
    `LEARNING_DESK_RUNTIME`) e cópia isolada sem `SEM_REDE` (`CASCA_DIR`). Nos três, a
    `MesaPagina` válida (manifesto/hashes) num HOME falso fora da base fica intacta; as sobras
    do runtime saem, o marcador é gravado e, nos cenários com casca, o log não cita
    `MesaPagina`.
  - `limpeza_normal_apaga_plugin_e_sobras_sem_marcador_de_teste`: sem os sinais, o plugin
    válido e as sobras são apagados e o marcador é gravado, como antes.
  - Os 7 testes Rust anteriores de `cadernos` continuam verdes.
- Ajustes do topo: só `semear_runtime` → `preparar_runtime` nos dois chamados novos e as
  citações de linha do comentário de `em_teste_ou_copia_isolada`. Comportamento inalterado.
- `casca-real/shim-boot.mjs`/`casca.html` não mudaram; gerador não foi rodado.

## 3. Vermelho → verde (topo `38d9a963`, 19/12)

Comando pela trava: `CARGO_TARGET_DIR=/Volumes/Hd 1tb/summa-slices/orq5/target-agentes
../../comum/pesado.sh cargo test --lib --offline cadernos` (perfil debug).

- **Vermelho** (com o `cadernos.rs` do merge-base, sem a correção):
  `test cadernos::testes_cadernos::limpeza_em_modo_de_teste_preserva_plugin_em_home_falso_fora_da_base ... FAILED`,
  pânico em `src/cadernos_testes.rs:241` lendo `main.lua` do plugin: `NotFound` — a limpeza
  apagou o plugin válido do HOME falso em modo de teste. Resultado:
  `test result: FAILED. 8 passed; 1 failed; 0 ignored; 0 measured; 530 filtered out`
  (`orq5/arquivo-cadernos-modo-teste/ (HD) vermelho-rust-cadernos.txt`).
- **Verde** (correção restaurada): `test result: ok. 9 passed; 0 failed; 0 ignored; 0 measured;
  530 filtered out; finished in 0.04s` (`orq5/arquivo-cadernos-modo-teste/ (HD) verde-rust-cadernos.txt`).

## 4. Gates (19/12, árvore final)

- `git diff --check`: sem saída, `EXIT=0`.
- Rust (acima): **9 passed; 0 failed**; vermelho 8 passed / 1 failed.
- `npm run check`: `check: sintaxe ok em 633 arquivos.` e `guarda-sementes: ok`; `EXIT=0`
  (`orq5/arquivo-cadernos-modo-teste/ (HD) check.txt`).
- `npm test`: `ℹ tests 1911`, `ℹ pass 1908`, `ℹ fail 0`, `ℹ skipped 3`, `85516 ms`, `EXIT=0`
  (`orq5/arquivo-cadernos-modo-teste/ (HD) npm-test-full.txt`).
- `npm run verify:fidelidade`: `ok — 673 arquivos conferem com desk/src v1.5.3 (nenhum byte
  divergiu)`, `EXIT=0` (`orq5/arquivo-cadernos-modo-teste/ (HD) fidelidade.txt`).
- `npm run test:tear`: `PASS test lateral-entrega — 200/200 passed, 0 failed (2400 steps)`,
  `EXIT=0` (`orq5/arquivo-cadernos-modo-teste/ (HD) tear.txt`).
- Suíte Mac/capturas não rodada (fica com a orquestradora); CI 3 SOs no `headSha` da entrega.

## 5. Lacunas e observações

1. **Sinais aceitos**: `SUMMA_NATIVO_SEM_REDE=1` (teste/prova) ou `SUMMA_NATIVO_CASCA_DIR` não
   vazia (cópia isolada). O app normal não define nenhum dos dois e segue limpando as pastas do
   Xournal do usuário; restringir a só `SEM_REDE` seria uma linha em
   `em_teste_ou_copia_isolada`.
2. **Fiel não executada**: o mapa é leitura de código 1.5.3; nenhuma captura nova da fiel ou do
   app. A prova é o comando Rust real rodado em processo filho sobre diretórios temporários.
3. **Windows/Linux**: não rodados nesta máquina; o teste usa `XDG_CONFIG_HOME` absoluto, que
   vence nos três SOs, e `APPDATA`/`HOME` caem no temporário. Confirmação pelo CI.
4. **Suíte Rust completa**: só `--lib cadernos` localmente (fatia); o resto fica no CI.
5. **Disco/processos**: nenhum processo iniciado ficou vivo; testes usam `tempfile` e filho de
   teste próprio.
6. **PARIDADE**: caixa do item 11/9 não foi flipada; nenhum dado real do Lucas foi tocado.

## 6. Branch enxuta, logs e prova de ambiente de produção (Duet 19/12 02:2x)

- Logs de execução (`check.txt`, `fidelidade.txt`, `npm-test-full.txt`, `tear.txt`, `vermelho-rust-cadernos.txt`, `verde-rust-cadernos.txt`) arquivados no HD em `/Volumes/Hd 1tb/summa-slices/orq5/arquivo-cadernos-modo-teste/` e **fora desta branch** (repo público): o diff traz só `cadernos.rs` (+21), `cadernos_testes.rs` (+132) e este relatório.
- **Prova `git grep` (base `424f6e84`) em produção** (`src-tauri/**`, `scripts/build-macos-assinado.sh`, `scripts/publicar-atualizador.mjs`, `tauri.updater*.conf.json`, `updater-teste/**`, workflows de builds/instaladores): nenhum caminho define/exporta `SUMMA_NATIVO_CASCA_DIR` ou `SUMMA_NATIVO_SEM_REDE`; as ocorrências são leitura (`isolamento_webview.rs:67,74`, `lib.rs:206,229`, `tutor.rs:419`), `set_var` só em testes (`tutor.rs:831,845`) e `unset` no `cargo test` (`builds.yml:420`); instaladores e updater não citam as variáveis; o app normal não ativa os sinais e segue limpando o Xournal.
