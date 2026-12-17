# Resultado — restauro-estado-fiel (17/12/2026)

Worktree `/Volumes/Hd 1tb/summa-slices/restauro-estado-fiel`, branch
`t3/restauro-estado-fiel`, base `3c525226` (`t3/load-estado-fiel`).

## Fiel × porte: onde o estado restaurado é saneado

- **Fiel** (`desk/main.cjs:270-280`, `registerBackupHost`):
  - `study-backup-host.cjs:14` (`guarded`): `persist()` (o `persist:()=>persist(true)`
    de `main.cjs:270`) roda **antes** de `fn()`.
  - `study-backup-host.cjs:42-47`: `stop()`, `services.applyRestore(...)`
    (restaura os arquivos, inclusive `desk.json`), e só então `await afterRestore(result)`.
  - `main.cjs:273-279` (`afterRestore`): linha **274** exata:
    `state=sanitizeState(JSON.parse(fs.readFileSync(stateFile,'utf8')));`
    — estado relido do `desk.json` restaurado e saneado em memória; linha 275
    `restoreConfiguration` (config); 276 `mergeCourses` + `courseStates`; 277
    matéria alvo; 278 `lastPersist='';applyCourse(target);return initialData();`
    (recarrega o renderer). Não há `persist()` depois do saneamento dentro de
    `afterRestore`: a ordem é **persistir (antes, no guard) → restaurar arquivos
    → sanear (memória) → config/matérias/`applyCourse` → `initialData`
    (recarregar)**; `lastPersist=''` (`main.cjs:278`) garante que o próximo
    `persist()` regrave o estado já saneado. O `study` restaurado é limpo e
    autorizado no `initialData` (`course-state-host.cjs:234`,
    `authorizeRestoredStudy`/`cleanStudy`).
- **Porte**:
  - Rust `src-tauri/src/restauracao.rs:1394` (`casca_copia_aplicar`) →
    `aplicar_passos` (`:1469`) copia os arquivos do staging para o runtime
    (inclusive `estado.json`); `restaurar_config_externa` (`:847`) já espelha o
    `restoreConfiguration` fiel para `mesa-config.json`/`config.json`. O Rust não
    sanea estado.
  - JS `casca-real/backup-shim.mjs:309-318`: após `invoke('casca_copia_aplicar')`
    (`:310-316`), chama `recarregarAposRestaurar({...resultado, restoreConfig})`
    (`:318`), que é o equivalente porte do `afterRestore` fiel.
  - `casca-real/shim-boot.mjs:5506-5535` (`recarregarAposRestaurar`, dep de
    `criarBackupShim` em `backup-shim.mjs:55`): relê `casca_config.estadoJson`
    (o `estado.json` restaurado), aplica `normalizarEstadoCarregado`
    (`casca-real/estado-shim.mjs:272-329`) — o mesmo caminho do `init`
    (`shim-boot.mjs:4111`) —, restaura `livreSessoes`, recarrega config
    (`metodosConfig.carregarConfig(true)`), reinicia concessões e devolve
    `dadosMesaCorrente()` + pendentes (o `construirDadosIniciais` limpa/autoriza
    o `study` via `restaurarEstudoXopp`, `config-metodos.mjs:239-241`).
    Antes desta fatia o caminho fazia merge cru
    `estadoEmMemoria = {...estadoSintetico(), ...salvo}` + `sanitizeStudyPlan`
    duplicado.

## O que mudou

- `casca-real/shim-boot.mjs:5511-5524`: `recarregarAposRestaurar` passou a
  aplicar `normalizarEstadoCarregado(salvo, {plataforma: plataformaAtual()})`
  antes de montar `estadoEmMemoria`; saiu o `sanitizeStudyPlan` duplicado
  (`normalizarEstadoCarregado` já o aplica, `estado-shim.mjs:309`). O fallback
  de `ggbBase64` da Livre lê o `free` já saneado (`carregado.free`).
- `tests/casca-restauro-estado-fiel.test.mjs` (novo, 355 linhas, 2 casos pelo
  `desk.backupRestoreApply` real): estado sujo do backup (mesmos valores
  imundos da `casca-load-estado-fiel`, `pdfs` não-array, `conferirApp` com
  chave forjada, `mascot`/`appIcon` presentes, `layoutPresets:null`, layout,
  `free`, `courseStates`, bounds/offsets inválidos etc.) volta com os mesmos
  valores saneados da carga fiel, campo desconhecido intacto; caso par com
  estado válido preserva os valores (inclusive `conferirApp.key` recalculada,
  como `normalizeChoice`).
- `casca.html`: somente regenerado pelo gerador (2 passagens; ver Gates).
- Nenhum outro arquivo tocado (sem `backup-*.mjs`, `config-shim.mjs` ou Rust:
  `config-shim.mjs` já é consumido pelo `estado-shim.mjs`; o Rust não sanea
  estado).

## Progresso datado

- 17/12/2026 00:44 BRT — leitura da fiel (`main.cjs:270-280`,
  `desk-state-sanitize.cjs`, `study-backup-host.cjs`, `restore-config.cjs`) e do
  porte (`backup-shim.mjs`, `shim-boot.mjs:5506`, `restauracao.rs`); teste novo
  escrito.
- 17/12/2026 00:52 BRT — vermelho do teste novo (`tests 2`, `pass 0`, `fail 2`);
  correção em `shim-boot.mjs:5511-5524`.
- 17/12/2026 00:53 BRT — verde do teste novo (`tests 2`, `pass 2`, `fail 0`) e
  da fatia + vizinhos (`tests 53`, `pass 53`, `fail 0`).
- 17/12/2026 00:55 BRT — gates `npm run check`, `npm run verify:fidelidade`,
  gerador 2× e `npm test` inteiro em bash.
- 17/12/2026 00:56 BRT — relatório e commit local.

## Vermelho → verde

- **Vermelho antes do produto** (`bash -c 'node --test
  tests/casca-restauro-estado-fiel.test.mjs'`): `ℹ tests 2`, `ℹ pass 0`,
  `ℹ fail 2`, `ℹ skipped 0`. Falhas reais: estado sujo restaurado devolvia
  `pdfs: 'não é lista'` (esperado `[]`); estado válido devolvia
  `conferirApp.key: 'forjada'` (esperado `'xournal++'`).
- **Verde após a correção** (`bash -c 'node --test
  tests/casca-restauro-estado-fiel.test.mjs tests/casca-load-estado-fiel.test.mjs
  tests/casca-save-estado-fiel.test.mjs tests/tear-estado.test.mjs
  tests/casca-restaurar-curso.test.mjs tests/casca-b11-r3-backup.test.mjs
  tests/casca-b11-r3-revisor-fixes.test.mjs tests/casca-b11-fatia4.test.mjs'`):
  `ℹ tests 53`, `ℹ pass 53`, `ℹ fail 0`, `ℹ cancelled 0`, `ℹ skipped 0`,
  `ℹ duration_ms 6573.468291`.

## Gates

- `npm test` inteiro em bash (`bash -c 'npm test'`, log em
  `/private/var/folders/fm/lz1skly97bd4xw55p7hr9ytr0000gn/T/opencode/restauro-npm-test.log`):
  exit 0; `ℹ tests 1027`, `ℹ suites 9`, `ℹ pass 1024`, `ℹ fail 0`,
  `ℹ cancelled 0`, `ℹ skipped 3`, `ℹ todo 0`,
  `ℹ duration_ms 161105.365708`.
- `npm run check`: `check: sintaxe ok em 395 arquivos.`
- `npm run verify:fidelidade`: `verify:fidelidade: ok — 673 arquivos conferem
  com desk/src v1.5.3 (nenhum byte divergiu).`
- Gerador 2× (`node scripts/gerar-shim-casca.mjs`):
  - 1ª passagem: `gerar-shim-casca: CSP
    sha256-IFCGeKhfvxqbslvqKueZ7laIPZZCqlqN2ApQ/kcVENQ= ->
    sha256-QADif9ZlRi5XaYmMvAii5uFTffjWE6aNSN1rWbccots= (3 ocorrências)`.
  - 2ª passagem: `gerar-shim-casca: shim inalterado
    (sha256-QADif9ZlRi5XaYmMvAii5uFTffjWE6aNSN1rWbccots=)`.
  - `shasum -a 256 casca.html` =
    `3d1bf68d71c2e615266c35f864f1d3f3df9cbe14d3582c0276cf4382744cc0db`.

## Lacunas / observações

- A linha exata da fiel (`main.cjs:274`) chama só `sanitizeState`; o
  `loadBootState` (`src/boot-host.mts:113-120`) é quem também aplica
  `sanitizePdfPageOffsets`, `deskLayout` e remove `mascot`/`appIcon`. Seguindo o
  pedido, o porte aplica no restauro o mesmo `normalizarEstadoCarregado` da
  carga (mais estrito que a linha 274 isolada: também normaliza layout/offsets
  e tira `mascot`/`appIcon` já no restauro). Não há divergência em nenhum campo
  do `sanitizeState`.
- Como na fiel, o `estado.json` restaurado não é regravado imediatamente após o
  saneamento: o estado saneado vive em memória e o próximo `persist`/`save` o
  grava. O restore na aba Livre segue o caminho existente
  (`livreSessoes.restaurar` + fallback de `ggbBase64`), sem
  `aplicarHidratacaoLivre` neste ponto; `casca-b11-fatia4` cobre esse fluxo e
  passou.
- Nada de build, app/fiel aberto, rede ou dados reais foi usado nesta fatia
  (somente Node tests e scripts locais). Disco em `/` no fim: 39 GiB livres.
- `git status` limpo após o commit local (sem push).
