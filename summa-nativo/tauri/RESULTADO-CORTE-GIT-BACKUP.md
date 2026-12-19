# Resultado — corte #6 parcial: Backup sem "Versionar no Git" (.mesa-git)

**Worktree:** `/Volumes/Hd 1tb/summa-slices/corte-git-backup` · **branch:** `t3/corte-git-backup` · **base:** `a46d7ea8`
**Código/CI (headSha):** `c3ecc9b3e01a0cd0787193edc0d01a2b94a65a66`
**CI:** run `50423578520`, attempt 2 — https://github.com/FariaDev/Experimentos/actions/runs/50423578520 — `conclusion: success`, `headSha: c3ecc9b3e01a0cd0787193edc0d01a2b94a65a66` (conferido). Verdes: `confirmar SHA`, `checagem rápida` (macos/windows/linux), `testes` (macos/windows/linux), `dois monitores Linux`, `notificacao Linux`.
**Corte:** decisão do Lucas (Duet 18/12): cortar só "Versionar no Git" do Backup; backup próprio, destino, prévia, lista de versões/restauração/compartilhar e validações de caminho FICAM 1:1. Nenhum app/captura aberto, sem subagentes, sem dados reais, `casca-real/src/*` intocado (fidelidade 673), `.mesa-git` existente e dados do usuário intactos.
**Commits (sem `Co-Authored-By`):** `0c95c80f` shim/gerador/`casca.html`; `a948930a` Rust; `ae93307d` testes; `c3ecc9b3` PARIDADE. Este relatório entra em commit próprio `[skip ci]` no topo (mesmo código de `c3ecc9b3`).

## O que saiu do porte

- 1.5.3 cortados: `desk/src/backup-panel.mjs:193-205,426-427,584-585`, `desk/src/main.mjs:346`, `desk/src/study-data/backup-services.cjs:17,147,182-183,206-207,237-250,308,520-521`, `desk/src/study-data/git-backup.cjs` (arquivo inteiro).
- JS (`casca-real/`): `backup-metodos-shim.mjs` (`sanitizarRemoto`, `gitStatus`/`casca_git_estado`, `git`/`gitRoot`/`gitRemote` em `status.settings` e `backupConfig`, `backupGitPush`); `backup-shim.mjs` (`guardarGit`, `versaoNoGit`/`casca_git_integrar`, `enviarGit`/`casca_git_definir_remoto`/`casca_git_enviar`, `casca_git_recuperar` em `recuperar`, fallback `gitError`/`gitAt`); `backup-regras.mjs` (campos `git`/`gitRoot`/`gitRemote` e env `MESA_BACKUP_GIT_REMOTE`); `backup-textos.mjs` (`err.git.*`, `err.backup.git*`, `configBeforePush`, `configGit`, `pickRepoFolder`, `versionsNotChild` nos dois idiomas).
- Painel sem editar `casca-real/src/*`: novo `casca-real/corte-git-backup.mjs` (embutido pelo gerador) injeta CSS `#shim-corte-git-backup`, remove do DOM `#mesa-bkp-git` (com o rótulo), `[data-bkp-git-fields]`, `[data-bkp-act="pasta-git"]` e `[data-bkp-act="git-push"]`, e observa `document.body` para podar de novo a cada repintura do diálogo; `shim-boot.mjs` instala no boot e retira `backupGitPush` dos métodos `desk.*`.
- Rust: `src-tauri/src/copiagit.rs` apagado (1036 linhas: `.mesa-git`, integrar/enviar/definir remoto/estado/recuperar); `lib.rs` sem `mod copiagit` e sem os 5 comandos `casca_git_*` nem `casca_copia_guardar_git`; `copia.rs` sem `casca_copia_guardar_git`/`parece_repo_app` e sem `gitError`/`gitAt` no `casca_copia_status_ler` (só leitura; ledger existente não é alterado); `relacao_caminho` virou o booleano de sobreposição que restou.
- Testes: `casca-b11-r3-backup.test.mjs` só perdeu os casos de Git do backup (15 métodos reais; `backupGitPush` ausente; backup/poda/status/verify/restore/share/auto/openFolder preservados); falsos `casca_git_estado` órfãos removidos de `casca-adocao-pacote-fiel.test.mjs` e `scripts/provar-adocao-pacote-153.mjs`; novo `tests/casca-corte-git-backup.test.mjs` (6 testes).

## O que ficou (1.5.3, preservado)

- `desk/src/study-data/backup-services.cjs:152-196` status do backup; `:197-211` configure sem Git; `:213-230` `guardDestination`; `:281-297` run/poda; `:322-331` lista/verify; `:334-355` prévia; `:358-425` aplicar; `:429-444` automático; `:456-480` exportar; `:483-508` prévia/importar.
- `desk/src/backup-panel.mjs:117-165` `buildBackupPanelView`; `:169-258` render (abas Backup/Restaurar/Compartilhar, lista `[data-bkp-versions]`, prévia `[data-bkp-preview]`); `:506-547` prévia/aplicar restauração. O item `[~]` "Prévia e lista de versões do Backup" do PARIDADE foi preservado sem fechar/remover; a nota R3 foi anotada (Git/`.mesa-git` cortado em 18/12).

## Diff do app (sem `casca.html`)

`git diff --stat a46d7ea8..c3ecc9b3 -- summa-nativo/tauri ':(exclude)summa-nativo/tauri/casca.html'` (14 arquivos, +610/−1358; inclui o teste novo e a remoção de `copiagit.rs`; diff unificado completo em `git diff a46d7ea8..c3ecc9b3 -- summa-nativo/tauri ':(exclude)summa-nativo/tauri/casca.html'`):

```
 .../tauri/casca-real/backup-metodos-shim.mjs       |   68 +-
 summa-nativo/tauri/casca-real/backup-regras.mjs    |    6 +-
 summa-nativo/tauri/casca-real/backup-shim.mjs      |   90 +-
 summa-nativo/tauri/casca-real/backup-textos.mjs    |   38 -
 summa-nativo/tauri/casca-real/corte-git-backup.mjs |   61 ++
 summa-nativo/tauri/casca-real/shim-boot.mjs        |   15 +-
 summa-nativo/tauri/scripts/gerar-shim-casca.mjs    |    3 +-
 .../tauri/scripts/provar-adocao-pacote-153.mjs     |    2 +-
 summa-nativo/tauri/src-tauri/src/copia.rs          |   94 +-
 summa-nativo/tauri/src-tauri/src/copiagit.rs       | 1036 --------------------
 summa-nativo/tauri/src-tauri/src/lib.rs            |    7 -
 .../tauri/tests/casca-adocao-pacote-fiel.test.mjs  |    1 -
 .../tauri/tests/casca-b11-r3-backup.test.mjs       |   56 +-
 .../tauri/tests/casca-corte-git-backup.test.mjs    |  491 ++++++++++
 14 files changed, 610 insertions(+), 1358 deletions(-)
```

`casca.html` regenerado com `node scripts/gerar-shim-casca.mjs` 2×: 1ª `CSP sha256-ZAbefvc4... -> sha256-/oL4c9HgM... (3 ocorrências)`; 2ª `shim inalterado (sha256-/oL4c9HgMiQ+1GdRsvzTDlUkzBrYsx0gSc5naHs13lQ=)`.

## Prova vermelho → verde

- **Vermelho** (antes da correção, `node --test tests/casca-corte-git-backup.test.mjs`): `tests 6 / pass 0 / fail 6`. Falhas: `ERR_MODULE_NOT_FOUND .../casca-real/corte-git-backup.mjs` (2 primeiros); `backupGitPush saiu da fábrica` (`[Function: backupGitPush]` vs `undefined`); `resolverConfigBackup` devolvia `[..., 'git','gitRemote','gitRoot', ...]`; `status real sem Git` falso (`.mesa-git`/status); `copiagit.rs removido: true !== false`.
- **Verde** (`node --test tests/casca-corte-git-backup.test.mjs`): `tests 6 / pass 6 / fail 0`, cobrindo: (1) todo controle de Git do painel vendorizado coberto pelo corte no shim/`casca.html`; (2) remoção do DOM, repoda em repintura (MutationObserver) e preservação de destino/rodar/pasta; (3) status/settings sem Git, `backupConfig` ignora `git*` e preserva o `mesa-backup.json` existente, `backupRun` sem `git`, sem `casca_git_*`, lista/prévia/verify/recuperar funcionando; (4) `resolverConfigBackup` sem campos Git e textos Git removidos só das tabelas do porte; (5) pasta temporária com `.mesa-git` pré-existente (HEAD/config/hooks) e `ledger.json` intactos após status/run/list/preview/cancel/config/recuperar, com chaves Git do `mesa-backup.json` preservadas; (6) `copiagit.rs`/registros Rust ausentes e nenhum resíduo `casca_git_`/`backupGitPush`/`err.git.` no código do porte.
- **Outros gates:** `npm test` → `1893 tests / 1890 pass / 0 fail / 3 skipped`; `npm run check` → `sintaxe ok em 626 arquivos` + `guarda-sementes: ok`; `npm run verify:fidelidade` → `673 arquivos conferem com desk/src v1.5.3`; `npm run test:tear` → `200/200 passed, 0 failed (2400 steps)`; `npm run test:parity` → `3 verificadores ok`; `cargo test --lib --offline` via `../comum/pesado.sh` (`CARGO_TARGET_DIR=/Volumes/Hd 1tb/summa-slices/orq5/target-agentes`) → `530 passed; 0 failed; 1 ignored`; `git diff --check` → 0.
- **CI:** attempt 1 passou `checagem rápida` (3 SOs), `testes (macos)` e `testes (linux)`; `testes (windows)` falhou no flake documentado em `ESTADO.md:5956` (`opencode_orfaos::testes_orfaos_integracao::partida_seguinte_recolhe_so_o_orfao_do_ledger_e_preserva_o_vizinho`, `src/opencode_orfaos_integracao_testes.rs:149`, `start_time` vazio — sem relação com este corte; o mesmo flake já tinha ocorrido no run `50407608578` e passado no attempt 2). Um `gh run rerun 50423578520 --failed` deixou attempt 2 verde nos 3 SOs (sem mais reruns).

## Lacunas / ressalvas

- Mac suite e capturas não rodaram nesta fatia (orquestradora). A tela Backup perdeu os controles de Git visíveis por decisão do corte: recaptura/parecer visual do Backup ficam para a orquestradora; o item `[~]` de prévia/lista segue aberto.
- `casca-real/src/backup-panel.mjs` e os catálogos vendorizados (`casca-real/src/locales/*.json`; `src/locales/*.json` idem) seguem contendo markup/textos de Git porque `casca-real/src` é intocável; o shim esconde/remove os controles em runtime (CSS + DOM) e `casca.html` regenerada não carrega comandos Git do backup.
- `mesa-backup.json` existente com chaves `git`/`gitRoot`/`gitRemote` e `.mesa-git`/`ledger.json` do destino Git existentes são preservados (não apagados nem alterados); backups antigos deixam de ser versionados/enviados, mas as versões em snapshot continuam listáveis/restauráveis.
- `desk.backupGitPush` saiu dos métodos reais; o Proxy de fallback do shim ainda devolve stub nomeado para propriedade desconhecida (sem efeito; o botão foi removido do DOM).
- Prova de `.mesa-git` intacto é JS com pasta temporária e `invoke` fake em fs (o Rust não possui mais código Git); o lado Rust fica coberto por `cargo test --lib` e pelo `cargo test --release` do CI nos 3 SOs. Teste de captura/sonda `backuppar` do shim não toca controles de Git e permanece válido para os fluxos mantidos.
