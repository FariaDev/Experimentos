# Resultado — caderno-r3 (conteúdo R3 do Caderno/backup-share, item 9)

19/12/2026. Worktree `/Volumes/Hd 1tb/summa-slices/caderno-r3`, branch `t3/caderno-r3`,
base `6462725bdf22a29d08d86e2c3a2a10f994fa7ae1`. Pedido `orq5/pedido-caderno-r3.md` +
`comum-regras.md` (`CARGO_TARGET_DIR=/Volumes/Hd 1tb/summa-slices/orq5/target-agentes`).
Sem subagentes, sem abrir app/captura, sem dados reais, sem `npm install`, sem
`pkill/killall/kill` por nome; `casca-real/src` intocado; `casca.html` pelo gerador oficial
2× (2ª `shim inalterado`, `sha256-rFDnpOZy7fQe0Jr4e3cGA9XMzc6u4kT4lyhYv6UUXVU=`).
- Implementação: `27bb26c47f4d3697a05c8c845d65df4a355b28ee` (shim, Rust, testes, PARIDADE)
  + `5916499663898df09b728f04ae9d2bdf555b7900` (só testes Rust: expectativas com `Path::join`,
  portáveis no Windows).
- CI run `50436619556` — `success`, `headSha` `5916499663898df09b728f04ae9d2bdf555b7900` —
  https://github.com/FariaDev/Experimentos/actions/runs/50436619556 — `testes (windows|linux|macos)`,
  `checagem rápida` ×3, monitores Linux, notificação Linux e `confirmar SHA` verdes.
- Run `50433981007` (`27bb26c4`) falhou só no `cargo test release` do Windows porque os 3
  testes Rust novos comparavam `...\Aula-sintetica.pdf` (produção) com `.../Aula-sintetica.pdf`
  (`/` fixo); causa raiz lida no log e corrigida no commit `59164996` (test-only).
- Relatório: este arquivo (`[skip ci]`, commit posterior).

## 1. Prévia de restauração do Backup (conteúdo fiel)
- A causa da captura de 12/12 (prévia sem `materials` nem a caixa “Usar as cópias restauradas”)
  era o shim passar `cursos: estadoEmMemoria.courses` (vazio no boot), já fechado em base por
  `352e2797`/`e18e13e1` (`cursosBackup` = `live.courses` da config + adotadas; teste A17 em
  `tests/casca-plano-residuos.test.mjs`). Com a semente `r3par` a prévia recebe `materials` do
  Rust e `configAvailable` (`desk/src/backup-panel.mjs:506-541`), pinado em `R3 prévia: com a
  semente r3par` (`tests/casca-caderno-r3.test.mjs`).
- Faltava no porte (`src-tauri/src/restauracao.rs:164-176`): `eh_material_remap` agora inclui
  `estado.json` (= `desk.json` fiel) e `exam-rounds.json` (= `exam-rounds/<hash>.json` fiel),
  como `desk/src/study-data/backup-relocate.cjs:28,39` — efeito na prévia (`materialsChanges`,
  `relocation.files`, `backup.cjs:64-183`) e no aplicar (`backup.cjs:218-303`).
- Testes Rust novos (`src-tauri/src/restauracao_caderno_testes.rs`): prévia lista materiais
  (`name`/`files`/`stale`/`to`) + `external` (`mesa-config.json`) + `materialsChanges`/
  `relocation`; aplicar (`auto`) reescreve `estado.json`/`estudo/exam-rounds.json`; fluxo real
  do Rust em processo filho (`casca_copia_criar` → `casca_copia_preparar` →
  `casca_copia_aplicar`) com curso/PDF sintéticos e origem/destino diferentes: manifesto grava
  `materials`, prévia traz 1 grupo (`Estudo (B.1)`, `files=1`, `stale=true`), `configAvailable`
  sai de `external`, aplicar deixa o PDF em `courses/Estudo (B.1)/` e `estado.json`/sessão
  apontando para a cópia restaurada.

## 2. Confirmar/aplicar, exportar e importar (backup/share R3)
- Os 16 `desk.*` e os fluxos apply/export/import já existiam (fábrica, shim real e Rust:
  `casca-b11-r3-backup`, `casca-restauro-*`, `casca-materias-descoberta-cofre-shim`,
  `restauracao_153_testes`, `pacote.rs`). Faltava do host fiel (`study-backup-host.cjs:9-10`
  `guarded` = `mutate('backup', async()=>{await idle(...);if(persistState)persist();return fn();})`,
  `main.cjs:270-271` `mutate:freeMutate`, `persist:()=>persist(true)`):
  - `casca-real/backup-shim.mjs`: `guarded(fn,{persistState=true})` = `mutar('backup')`
    (`livreSessoes.comMutacao`, `err.busy.operation`, `desk/desk-guards-host.cjs:34-40`) →
    `assertOidioso()` → `persistir()` → `fn()`; falha do persist da Livre só loga
    (`desk/course-state-host.cjs:82-87`); em prévia, aplicar (só após o “sim”, `:33-42`),
    git push e auto (`persistState:false`, `:62-65`).
  - `casca-real/backup-metodos-shim.mjs`: `backupRun`, `backupRestorePreview`, `backupGitPush`,
    `shareExportCourse`, `shareImportCourse` via `guarded`; `backupVerify`/`backupList`/
    `shareImportPreview`/`sharePickFile` sem guarda (`study-backup-host.cjs:14-31,56-58`).
  - `casca-real/shim-boot.mjs`: fia `mutar: livreSessoes.comMutacao` e
    `persistir: ()=>persistirMesa(true)` na fábrica do backup.
- Testes novos `tests/casca-caderno-r3.test.mjs` (6): ordem `mutar(backup) → persistir →
  operação`; métodos sem guarda; recusa no diálogo sem mutar; ocupado dentro da mutação;
  `mutar` recusando sem invoke; shim real Livre (rename em curso barra backup; backup em curso
  barra a Livre; “Aguarde a operação em andamento terminar.”).
- Ajuste test-only (8 testes) pelo persist fiel antes da operação:
  `tests/casca-adocao-pacote-fiel.test.mjs` (6; retrato da adoção exclui o `estado.json` da
  guarda + confere que a adoção que falha não gravou `courseStates` do curso importado) e
  `tests/casca-materias-descoberta-cofre-shim.test.mjs` (2; `gravacoesEstado=1` da guarda, sem
  estado do curso importado). Rollback/recusa da adoção seguem provados.

## 3. Estado vazio puro do Caderno / shim sem semente
- Sem shim novo: `sem-semente-revisao`/`sem-semente-porte`
  (`tests/casca-sem-semente-revisao.test.mjs`, `casca-sem-semente-porte.test.mjs`) já tiraram
  semente de Caderno/notas/plano; `enriquecerB7` só lê o persistido
  (`desk/course-state-host.cjs:191-196,263`); `sincronizarAgenda` só grava quando `mudou`
  (`desk/src/study-data/review-schedule.cjs:275-323`); vazio devolve `items/all=[]` e
  `summary` zerado sem criar `review.json`/`review-schedule.json` (`review.cjs:119-138`).
- Fica para captura da orquestradora (sem nova sonda): Caderno vazio real nos dois temas, com
  semente sem plano/notas/revisões.

## 4. Vermelho → verde e gates
- JS vermelho (base `6462725b`, `node --test tests/casca-caderno-r3.test.mjs`, exit 1):
  `tests 6 / pass 1 / fail 5` (os 5 de `guarded` falharam: `mutar`/`persistir` inexistentes; o
  shim real não recusou a Livre; o teste da prévia `r3par` já passava em base).
- JS verde: `tests 6 / pass 6 / fail 0`; adjacentes ajustados (2 arquivos): `14/14`.
- Rust vermelho (`cargo test --lib --offline testes_caderno_r3`, `eh_material_remap` original,
  exit 101): `0 passed; 3 failed` — `materialsChanges inclui estado.json:
  [String("estudo/review.json")]`, `materialsChanges inclui estado.json: []`, `estado.json
  remapeia com a cópia restaurada` (ficou `/velho/curso-sintetico/Aula-sintetica.pdf`). Verde
  com o fix: `3 passed; 0 failed`.
- Gates (`summa-nativo/tauri`): `npm test` — `tests 1898 / pass 1895 / fail 0 / skipped 3`;
  `npm run check` — `sintaxe ok em 625 arquivos`, `guarda-sementes: ok` (57 entradas, 149
  declarações); `verify:fidelidade` — 673 arquivos; `test:tear` — `200/200 passed, 0 failed
  (2400 steps)`; `git diff --check` limpo; `cargo test --lib --offline` via
  `../comum/pesado.sh` — `538 passed; 0 failed; 1 ignored`.

## 5. Diff do app (sem `casca.html`, numstat `6462725b..59164996`)
- `casca-real/backup-shim.mjs` (+61/−36): `mutar`/`persistir` opcionais, `guarded`.
- `casca-real/backup-metodos-shim.mjs` (+10/−13): 5 métodos via `guarded`.
- `casca-real/shim-boot.mjs` (+5): `mutar`/`persistir` na fiação do backup.
- `src-tauri/src/restauracao.rs` (+8/−1): `eh_material_remap` + registro dos testes.
- `src-tauri/src/restauracao_caderno_testes.rs` (+429): 3 testes.
- `tests/casca-caderno-r3.test.mjs` (+360): 6 testes.
- `tests/casca-adocao-pacote-fiel.test.mjs` (+30/−12) e
  `tests/casca-materias-descoberta-cofre-shim.test.mjs` (+16/−4): test-only.
- `summa-nativo/fase-1/PARIDADE.md` (+19): nota datada 19/12 no item 9; segue `[~]`.

## 6. Lacunas
- Item 9 segue `[~]`; sem `[x]` (captura/revisão da orquestradora): par da prévia com
  materiais + caixa “Usar as cópias restauradas”; confirmar/aplicar, exportar e importar
  (roteiros `scripts/capturar-153-r3par.mjs`/`provar-tauri-r3par.mjs` e sonda `backuppar`
  prontos, não executados); estado vazio puro do Caderno; 2 ESTILO `oklab` por par.
- `eh_material_remap` casa por basename (DECISÃO B.11-R3 nº 4) pelo `estudo/` do porte;
  restauração de snapshot rico da 1.5.3 (`desk.json`/`estudo/` na raiz) não é traduzida para o
  layout do porte (fora do escopo; fixture `backup-153.json` cobre `external/mesa-config.json`
  + config, como antes). Sem Mac suite/abrir app/captura, conforme pedido.
