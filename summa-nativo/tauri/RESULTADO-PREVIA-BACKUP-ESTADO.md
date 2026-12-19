# Prévia/lista de versões do Backup — estado travado e roteiros (1.5.3 × porte)
Branch `t3/previa-backup-estado`, base `584ed844`. Semente `plano-congelado` +
`backupPrevia` e telas `backup-restaurar`/`backup-previa` do
`capturar-par-tela.mjs`. Nada foi capturado (a orquestradora roda). Sem tocar
`casca-real/src`, `casca.html`, allowlist, `MODULO.txt`, guarda, Rust,
critérios ou workflow.

## Mudanças
- `scripts/estado-travado/nucleo.mjs`: `BACKUP_PREVIA_SNAPSHOTS`,
  `resumoSnapshotBackupPrevia` e `escreverSementeBackupPrevia`; opções
  `backupPrevia` + `destinoBackup` em `montarEstadoTravado` (fallback
  `<pai da raiz>/backup-destino`). Semeia `mesa-backup.json`
  (`{destination}`) na raiz dos dois layouts, `ledger.json`,
  `snapshots/<id>/{manifest.json,excluded.json,data/...}`: ids
  `snap-20261214T145900000Z-a1b2c3` (manual, 3 entradas) e
  `snap-20261213T120000000Z-b4c5d6` (auto, 2 entradas), bytes/sha256 reais.
  `config.json` e `mesa-backup.json` são substituídos e
  `backup-sintetico/nota.txt` é novo nos dois layouts (mesma prévia: 3
  arquivos, 2 substituídos, 1 novo).
- `scripts/estado-travado-projecao.mjs` (módulo estado-travado importado pelo
  núcleo): `projetarMesaBackup` troca `destination` por `<destino:basename>`
  (caminho absoluto da base isolada é volátil) e inclui `destinoConteudo`
  (sha256 canônico dos arquivos do destino); ausente continua `null`.
- `scripts/capturar-par-tela.mjs`: `precisaDestinoBackup` cria destino em
  `os.tmpdir()` (`.../backup-destino`, fora do cache/app roots do guard Rust),
  compartilhado pelos dois lados e removido no `finally`.
- `scripts/par-telas/backup-apoio.mjs`, `backup-restaurar.mjs`,
  `backup-previa.mjs` e registro em `par-telas/index.mjs`:
  `backup-restaurar` abre menu Estudar → Backup → aba Restaurar com as 2
  versões (`aria-label="Versões do backup"`) e prévia oculta; `backup-previa`
  adiciona o clique na primeira Prévia (`.mesa-bkp-preview` aberta, região
  `Prévia da restauração`, resumo, Detalhes, Restaurar agora). `validar`
  nomeia recebido/esperado (sem `data-*` no despejo: usa texto, `aria-label`
  e `role`).
- `tests/par-telas.test.mjs` (+2 telas) e novo
  `tests/backup-previa-estado.test.mjs`.

## Vermelho → verde e gates
- Vermelho (antes da implementação):
  `node --test tests/par-telas.test.mjs tests/backup-previa-estado.test.mjs`
  → `tests 10 / pass 6 / fail 4` (telas ausentes, `mesaBackup` null,
  validadores sem telas, ESPERADAS diferentes).
- Verde (depois): mesmo comando → `tests 10 / pass 10 / fail 0` (hash igual
  com raízes temporárias diferentes, manifest/sha/bytes/ledger, validadores).
- `npm run check`: sintaxe 628 arquivos; guarda-sementes ok (57 allowlist, 154
  declarações no módulo). `npm test`: 1891 testes, 1888 pass, 3 skipped, 0
  fail. `npm run verify:fidelidade`: 673 arquivos, 0 byte divergiu.
  `npm run test:tear`: 200/200. `git diff --check`: ok.

## Comandos para a orquestradora (em `summa-nativo/tauri`)
```
node scripts/capturar-par-tela.mjs backup-restaurar claro
node scripts/capturar-par-tela.mjs backup-restaurar escuro
node scripts/capturar-par-tela.mjs backup-previa claro
node scripts/capturar-par-tela.mjs backup-previa escuro
```
`SUMMA_PORTE_BIN` aponta o bundle novo (ou cópia de prova no cache); a fiel
vem de `SUMMA153_REF_DESK` (padrão `.../f1-ref153-base/ref153`). Saída em
`capturas-prova-altura-linha/`; o par confere o mesmo hash e o digest do
destino.

## O que pode falhar na primeira execução
- Gestos do porte derivados de desenhos medidos
  (`capturas-recaptura-isolada/fiel-backup-claro-estrutura.json`: diálogo 720,
  nav 148×30, barra de título 32 px, viewport 1100×668): Restaurar em
  (0.2591, 0.2839) supõe o diálogo de Backup com status de 2 linhas (~568 px);
  Prévia em (0.7675, 0.5532) supõe a meta quebrando em 2 linhas (coluna 514
  px). Se o WebKit medir diferente, o clique erra o alvo e `validar` nomeia o
  recebido/esperado; ajustar `porte.ops`.
- `formatWhen` usa `new Date()` (não congelado por `Date.now = ...`): o rótulo
  relativo ("hoje"/"há N dias") pode diferir se a captura cruzar a virada do
  dia entre fiel e porte (mesma máquina).
- Elementos sem `line-height` fixado (h3, p, botões, `strong`/`span`/
  `details` da prévia) podem acusar CAIXA no comparador; é medição a triar.
- A prévia na fiel passa por `guarded()`/`persist()`; mudança projetada no
  boot acusa hash diferente em `conferirEstadoTravado`.
- O guard Rust recusa destino dentro do runtime/ancestrais do exe; se
  `SUMMA_PORTE_BIN` e `TMPDIR` caírem no mesmo ancestral, trocar
  `destinoBackup`.

## Citações 1.5.3 (arquivo:linha)
- `desk/src/backup-panel.mjs:43,169-258,431-451,494-504,506-547,623-640,736-743`
  (`mesa-backup-panel`, abas, `data-bkp-versions`, `Conferir`/`Prévia`,
  `.mesa-bkp-preview`, `Restaurar agora`, `refresh`, `loadVersions`,
  `previewRestore`, `importCourse` com dois diálogos nativos, `abrir`).
- `desk/study-backup-host.cjs:12,15,17-18,28,53,59` (`<runtime>/mesa-backup.json`,
  `pickFolder`/`share-pick-file` nativos, `backup-status`/`backup-list`,
  `backup-restore-preview` + `configAvailable`, `share-import-preview`).
- `desk/src/study-data/backup-services.cjs:152-193,322-355,456-499`
  (`status`/`versions`, `listVersions`/`previewRestore`/`decoratePlan`,
  `exportCourse`/`previewImport`).
- `desk/src/study-data/backup-snapshot.cjs:108-135,162-191,195-241,243-267`
  (manifesto/`counts`/`policy`, `list` por `SNAPSHOT_ID_RE` desc,
  `verifySnapshot` hash/bytes strict, `readStatus`/`writeStatus` em
  `ledger.json`); `backup-files.cjs:16-22,199-205` (`snapshots/<id>`,
  `manifest.json`, `excluded.json`); `backup-config.cjs:10-15,30-54,63-69`
  (`mesa-backup.json`, defaults 24/30/10).
- `desk/src/study-data/backup.cjs:64-189` (`prepareRestore`: verify strict,
  `replaced`/`created`/`bytes`, staging em `.backup/restore`).
- Porte: `casca-real/backup-metodos-shim.mjs:37-96,132-136,153`,
  `casca-real/backup-shim.mjs:276-292`; `src-tauri/src/copia.rs:347-400`
  (`listar_versoes`), `:413-499` (`conferir_versao`), `:777-815`
  (`status_ler`), `:845-871` (`config_ler/gravar`);
  `src-tauri/src/restauracao.rs:1013-1056,1299-1337`
  (`casca_copia_preparar`/plano).

## Lacunas / falta de captura
- **Prévia de importação (não viável aqui)**: a fiel abre dois diálogos
  nativos (`study-backup-host.cjs:15,53`) que o fluxo CDP do
  `capturar-par-tela.mjs` não dirige; o porte lê um único caminho de
  `SUMMA_NATIVO_CASCA_ESCOLHA` (`src-tauri/src/janela.rs:1133-1154`) com
  validação por tipo — 1º arquivo `mesa-materia` (`shim-boot.mjs:6835-6842`),
  2º pasta `pasta-criar`, impossível no mesmo env. Cobrir exige costura nova
  (2º caminho), modo `LADO_PROVA` na allowlist `MODOS_PROVA` (proibido) ou
  painéis nativos dirigidos por gestos-AX (`provar-tauri-r3par.mjs:179-189`);
  falta semente `.mesa-materia`.
- Aba Compartilhar sem importação, `Ver versões` e `Conferir` (integridade)
  não têm tela própria; o estado já suporta.
- PNGs/despejos/comparador ficam para a orquestradora; `casca.html` não
  precisou de regeneração (shim intacto).
