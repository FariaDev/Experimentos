# RESULTADO — caderno-recaptura (semente sem B.7, Caderno vazio e prévia com materiais)

Worktree `/Volumes/Hd 1tb/summa-slices/caderno-recaptura`, branch `t3/caderno-recaptura`, base `be13ae52`. Sem subagentes, sem abrir app/captura, sem dados reais; `casca-real/src`, `casca.html`, Rust, allowlist, `MODULO.txt`, guarda, critérios, tolerâncias, workflow e PARIDADE (`[~]` continua) intocados. Commits sem `Co-Authored-By`.

## SHA / CI
- **Código/testes/CI:** `f0421d5735498d790769dd19ead13f7c280438bc` — run [`50457627968`](https://github.com/FariaDev/Experimentos/actions/runs/50457627968) (`summa-nativo-tauri-builds`), `headSha` conferido `f0421d5735498d790769dd19ead13f7c280438bc`, `conclusion: success`; 9/9 jobs verdes (`testes (linux|macos|windows)`, `checagem rápida` ×3, dois monitores Linux, notificação Linux, confirmar SHA t3/*); sem Mac suite. Este relatório vai em commit próprio `[skip ci]`.

## O que foi criado
- `scripts/estado-travado/nucleo.mjs`:
  - preset `caderno-vazio` em `NOMES_ESTADO_TRAVADO`: `studyPlan` vazio (`tasks/notes/exams` vazios), sem `review.json`/`review-schedule.json`, `pdf-notes.json` `{}` e `study-stats.json` **vazio congelado** (`montarStoreStatsVazioCongelado`/`textoStoreStatsVazioCongelado`: `activity/prompts/usage` vazios, timer congelado no curso do instante). O boot grava `study-stats.json` no `show` e o batimento de 15 s inicia o cronômetro; sem a loja vazia congelada a projeção mudaria e o hash declarado reprovaria — teste novo prova a invariância depois de `recordLifecycle('show')` + 2 `recordActivity`.
  - `BACKUP_PREVIA_MATERIAL`/`BACKUP_PREVIA_MATERIAL_PATH`: snapshot recente ganha matéria `courses/Estudo (B.1)/Aula-sintetica.md` (`kind: 'material'`, `courseId: 'curso-b1'`, bytes/sha reais; `.md` fica fora do passeio `.pdf`/`.xopp` da projeção, então o staging da prévia em `.backup/staging` não muda o hash), `manifest.materials` com `archiveBase`, `sourceDir/sourceReal = /sintetico/Estudo (B.1)` (origem sintética ausente → `stale` nos dois lados) e `config.json` do snapshot citando a origem (`materialsChanges = ['config.json']`). Versão antiga sem materiais; `policy.externalAllowlist: 0`.
- `scripts/par-telas/caderno-vazio.mjs` (novo): tela `caderno-vazio` (estado `caderno-vazio`, escopo `#references`); fiel abre `#review-tab` por CDP e espera barra/quadro vazios (sem `0 itens`), porte clica `0.243,0.075`. `validarCadernoVazio`: ids `review-bar`/`review-view`, textos (`Caderno de revisão`, `Estudo (B.1)`, `Fechar o Caderno`, `Revisão`, `Notas`, `Nada guardado ainda`, corpo do vazio), aria-label/title do fechar, duas contagens `0`, ausência de `review-today`/`review-list`/`notebook-notes` e de `Todos os itens`/`Nada para hoje`/`Para hoje`/`Vence hoje`/`Próximos`; `validarSemMarcadoresB7` em `todas`.
- `scripts/par-telas/backup-compartilhar.mjs` (novo): tela da aba Compartilhar (`caderno-vazio` + `backupPrevia`, escopo `#mesa-backup-panel`); `validarBackupCompartilhar`: section aria-label `Compartilhar`, `Compartilhar matéria`, `Matéria ativa: Estudo (B.1)`, `Pasta de exportação`, input `#mesa-bkp-share-dest` (aria-label/placeholder, valor …`/backup-destino`), `#mesa-bkp-conv`, botões `Exportar matéria…`/`Importar arquivo…`, `Cancelar`, prévia de importação oculta e `validarSemMarcadoresB7`.
- `scripts/par-telas/backup-apoio.mjs`: `abrirPainelBackupFiel` reutilizado pelas abas; `abrirBackupNaAbaCompartilharFiel`; `validarBackupPrevia` passa a exigir `Materiais da versão (as pastas originais são preservadas):`, `Estudo (B.1)`, `1 arquivo`, `origem ausente`, `#mesa-bkp-remap` e `Usar as cópias restauradas (a pasta original não é tocada)` (recusa a caixa de restaurar configurações: `configAvailable=false` nos dois lados) e `TROCA_PREVIA` calculada (2 substituídos · 2 novos; 4 arquivos / 195 B). `validarBackupRestaurar`/`validarBackupPrevia`/`validarBackupCompartilhar` chamam `validarSemMarcadoresB7`.
- `scripts/par-telas/backup-previa.mjs`/`backup-restaurar.mjs`: estado passa de `plano-congelado` (B.7) para `caderno-vazio` + `backupPrevia` (sem B.7); fração da aba Restaurar recalibrada para o diálogo do porte pós-corte Git (conteúdo 393, diálogo 532, topo 100 na janela 1100×700 → centro (284, 217) = `0.2582, 0.3100`); `backup-compartilhar` usa `0.2582, 0.3557` (centro (284, 249)); `caderno-vazio` usa `0.243, 0.075`. `index.mjs` registra as duas telas novas.
- Testes: `tests/caderno-recaptura.test.mjs` (novo, 6 testes: definições, hash/estado vazio nos dois temas, material/staging, invariância ao boot show+batimento, validadores); `tests/par-telas.test.mjs` (ESPERADAS +2); `tests/backup-previa-estado.test.mjs` (material/config/estado/validador).
- Diff do app: vazio — 0 arquivos em `casca-real/`, `casca.html` ou `src-tauri/` (só `scripts/`, `tests/` e este relatório; `verify:fidelidade` 673).

## Vermelho → verde
- **Vermelho (base `be13ae52`, cópia em scratch com os testes finais):** `node --test tests/caderno-recaptura.test.mjs tests/backup-previa-estado.test.mjs tests/par-telas.test.mjs` → `tests 16 / pass 6 / fail 10` (exit 1): `estado sem semente B.7 (caderno-vazio)` (atual `'plano-congelado'`), `montarEstadoTravado: nome="caderno-vazio"; esperado um de mesa-limpa, ...`, `caderno-vazio: tela ausente em scripts/par-telas/index.mjs`, `backupPrevia: snapshot recente sem courses/Estudo (B.1)/Aula-sintetica.md`, ESPERADAS sem as 2 telas.
- **Verde:** mesmo comando → `tests 16 / pass 16 / fail 0`; adjacentes `semente-estado-travado`, `estado-par-captura`, `sidechat-recaptura`, `menu-recaptura` → `tests 32 / pass 32 / fail 0`.
- **Prova no domínio 1.5.3 (sem app, só leitura):** `prepareRestore`/`verifySnapshot` do `desk/src/study-data/backup.cjs` v1.5.3 sobre a semente `caderno-vazio`+`backupPrevia` → `verify ok=true checked=4 bytes=195`, `entries=4`, `bytes=195`, `replaced=[config.json, mesa-backup.json]`, `created=[backup-sintetico/nota.txt, courses/Estudo (B.1)/Aula-sintetica.md]`, `external=[]`, `materials=[{courseId:'curso-b1', name:'Estudo (B.1)', files:1, bytes:58, stale:true}]`, `materialsChanges=['config.json']`, `binariesIncluded=true`.

## Gates (saída exata)
- `git diff --check` → exit 0.
- `npm run check` → `check: sintaxe ok em 651 arquivos.` + `guarda-sementes: ok — ... 57 entrada(s) na allowlist conferem; 163 declarações no módulo travado.`
- `npm test` → `tests 1970 / suites 9 / pass 1967 / fail 0 / cancelled 0 / skipped 3 / todo 0`.
- `npm run verify:fidelidade` → `ok — 673 arquivos conferem com desk/src v1.5.3 (nenhum byte divergiu).`
- `npm run test:tear` → `200/200 passed, 0 failed (2400 steps)`.
- Sem Rust/`casca.html` (cargo test não se aplica); sem captura/Mac suite.

## Comandos da orquestradora (em `summa-nativo/tauri`)
```
export SUMMA153_REF_DESK=<ref153>
export SUMMA_PORTE_BIN=<binário do porte com prova-relogio/debug ou cópia no cache>
node scripts/capturar-par-tela.mjs caderno-vazio claro
node scripts/capturar-par-tela.mjs caderno-vazio escuro
node scripts/capturar-par-tela.mjs backup-previa claro
node scripts/capturar-par-tela.mjs backup-previa escuro
node scripts/capturar-par-tela.mjs backup-restaurar claro
node scripts/capturar-par-tela.mjs backup-restaurar escuro
node scripts/capturar-par-tela.mjs backup-compartilhar claro
node scripts/capturar-par-tela.mjs backup-compartilhar escuro
```
Cada comando monta a mesma semente nos dois lados (`INSTANTE_CONGELADO_MS`, tema; `precisaDestinoBackup` cria destino temporário compartilhado e o remove no `finally`), valida o despejo por texto/aria/role/ids e grava em `capturas-prova-altura-linha/` `<tela>-<tema>-{fiel,porte,porte-renorm}.json`, PNGs, `<tema>-estrutural.txt` e `<tema>-estado.json`.

## Citações 1.5.3 (arquivo:linha)
- Caderno: `desk/src/review.mjs:105-115,121-135,164-180,185-195` (barra/board/refresh/activateReview); `desk/src/generated/review.core.js:1889-1926,2284-2304` (`review.empty.title/body` "Nada guardado ainda", `countLine` vazio com total 0, `reviewBar`/`reviewBoard`); `desk/src/notebook-notes.mjs:110-123,286-300,339-352` (segmento Revisão/Notas com `due`/`entries`, `sync`, `attach`); `desk/src/header-tabs.mjs:65-76` e `desk/src/conversations-dividers.css:58-65` (selo só com revisões devidas); `desk/src/locales/pt-BR.json` (`review.empty.*`, `review.title`, `review.close`, `tabs.review`, `backup.preview.*`).
- Prévia/restauração: `desk/src/backup-panel.mjs:50-61,232-258,506-547,549-575,608-657` (prévia com `materials`/`stale`/`remap`/`configAvailable`/resumo/Detalhes/`Restaurar agora`, aplicar com confirmação nativa, exportar/importar com pickers nativos); `desk/study-backup-host.cjs:28,35-48,53-60` (`configAvailable`, apply/`confirmDestructive`, pickers, export/import); `desk/main.cjs:272` (`external` só com config fora do runtime — na semente `config.json` mora no runtime, `configAvailable=false`); `desk/src/study-data/backup.cjs:64-191` (`prepareRestore`: `replaced/created/entries/bytes/external/materials/materialsChanges`), `backup-relocate.cjs:28,39,66-122` (`materialGroupsOf`, `stale`, `pathPrefixIn`/`remapRuntimePaths`), `backup-services.cjs:322-355` (`decoratePlan`: `currentPath/currentExists`).
- Boot/estatísticas: `desk/main.cjs:195,290-301` (`show` → `lifecycle('show')`; batimento 15 s), `desk/src/study-data/statistics.cjs:97-115,151-235,241-258,345-396,483-499` (`freshStore`, `readStore`, `writeStore`, `recordActivity`, `recordLifecycle('show')` grava `study-stats.json`), `desk/src/study-data/services.cjs:51-57,157-158` (`followCourse`/`beat`/`lifecycle`).

## Lacunas / o que pode falhar na primeira execução
- **Confirmar/aplicar restauração:** a fiel abre diálogo nativo (`confirmDestructive`, `study-backup-host.cjs:35-48`) e o porte `casca_confirmar` (Rust); aplicar grava arquivos no runtime (muda a projeção/hash). O runner `capturar-par-tela` é CDP na fiel + gesto único no porte + hash exato; exigiria dirigir diálogo nativo na fiel e modo pós-gesto — parado e reportado (sem app/shim/Rust/infra nova).
- **Exportar matéria:** clicar `Exportar matéria…` grava `.mesa-materia` no destino (dentro de `mesaBackup.destinoConteudo`) e o pacote tem `created`/host/caminhos voláteis entre motores; o texto `Arquivo pronto: <file> (<size>)` diverge entre lados. A tela `backup-compartilhar` cobre a aba e os botões; a ação fica para modo pós-gesto/normalização.
- **Importar arquivo:** fiel abre dois pickers nativos (`study-backup-host.cjs:53,15`) e o porte lê um único caminho de `SUMMA_NATIVO_CASCA_ESCOLHA` (janela.rs:1133-1154, 2º tipo pasta impossível no mesmo env) — exigiria costura nova/allowlist (proibido); segue lacuna da `previa-backup-estado`.
- **Gestos do porte (não capturados):** Restaurar `(0.2582, 0.3100)` e Compartilhar `(0.2582, 0.3557)` derivados do desenho medido (`capturas-recaptura-isolada/fiel-backup-claro-estrutura.json`: diálogo 720, nav 148×30, barra 32, viewport 1100×668; conteúdo 393 = 411 − 36 (Git cortado) + 18 (status 2 linhas), diálogo 532, topo 100, nav 170); Prévia `(0.7675, 0.5532)` herdada da slice anterior; Caderno `(0.243, 0.075)` medido no roteiro B.7. Se o WebKit divergir, `validar` nomeia recebido/esperado e o ajuste é só em `porte.ops`.
- **`caderno-vazio`:** a loja `study-stats.json` vazia congelada é proposital (o boot grava `study-stats` no `show`; sem ela o hash exato reprovaria); Caderno sem revisão/notas/plano como pedido. `backup-previa`/`backup-restaurar` deixaram `plano-congelado` (B.7) e agora usam `caderno-vazio`+`backupPrevia`.
- Item 9 segue `[~]`; captura, revisão visual e flip de caixa ficam com a orquestradora/Duet.
