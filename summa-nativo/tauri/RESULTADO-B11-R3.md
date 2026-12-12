# B.11 R3 — Backup e compartilhar curso (revisão geral, achado R3)

## O que era

Os 16 métodos `desk.*` de backup/share não existiam no porte: o Proxy de
`casca-real/shim-boot.mjs` resolvia `undefined` para todos. Efeitos, no
renderer byte-fiel:

- o painel de backup nascia morto — `main.mjs:329` faz
  `(await window.desk.backupStatus()).settings`, que lança `TypeError`
  sobre `undefined` ao montar a config (`desk/src/main.mjs:329`);
- criar/verificar/restaurar snapshot, enviar ao git, exportar/importar
  matéria e abrir pasta resolviam `undefined` sem efeito nem erro.

## O fiel (1.5.3, `/tmp/summa-nativo-ref`, só leitura)

- Preload: `desk/preload.cjs:325-330` — os 16 métodos nos canais
  `backup-*`/`share-*`.
- Host: `desk/study-backup-host.cjs` — guarda de pasta por pick ou
  destino/raiz configurados (`:13`), `backup-pick-folder` (`:16`),
  guardas ao gravar destino/raiz git (`:22-23`), `backup-git-push`
  (`:52`), export (`:56`, curso ativo do host + `conversations===true`),
  import com preview (`:58`), `backup-open-folder` (`:61`).
- Serviços: `desk/src/study-data/backup-services.cjs` — `previewRestore`
  (`:334`) e `decoratePlan` (`:340`, decora cada material com
  `currentPath`/`currentExists`), `applyRestore` com materiais
  `keep`/`remap`/`auto`, timer automático por `autoDue()`.
- Restaurar config: checkbox do painel (`backup-panel.mjs:539,556`) →
  `restore-config.cjs:29` copia a config externa do snapshot quando
  `result.restoreConfig`.
- Renderer: `desk/src/main.mjs:332-346` — `verificar`,
  `previaRestauracao`, aplicar com `options`, `exportar(directory,
  options)`, `previaImportacao(file, directory)`, `importar` com
  `loadCourse(result.data)`, `abrirPasta(directory)`, `enviarGit()`;
  `desk/src/backup-panel.mjs:506` — prévia consome `plan.materials`,
  `plan.replaced`, `plan.materialsChanges`, `plan.configAvailable`.
- Textos: `desk/src/locales/pt-BR.json` (ex.:
  `err.backup.configBeforePush:676` "Configure a pasta do repositório
  de backup antes de enviar.", `err.backup.planMissing:697`
  "prévia não encontrada: {id}").

## O que foi entregue (porte)

Método a método (fiel → porte):

| Método desk.* | Fiel | Porte |
|---|---|---|
| backupStatus | preload.cjs:325, host backup-status | backup-metodos-shim.mjs `montarMetodosBackup:25` + Rust `copia.rs:781/849` (status/config em mesa-backup.json dentro do destino) |
| backupList | preload.cjs:325 | `casca_copia_listar` (copia.rs:612) |
| backupPickFolder | preload.cjs:325, host:16 | diálogo `casca_escolher tipo=pasta` (janela.rs:506) + conjunto de autorizadas na fábrica |
| backupConfig | preload.cjs:325, host:22-23 | `casca_copia_config_gravar` (copia.rs:859) + guardas `casca_copia_guardar_destino/git` (copia.rs:714/737); remoto sanitizado como no fiel |
| backupRun | preload.cjs:327 | `casca_copia_criar` (copiacria.rs:298) + `casca_copia_podar` (copia.rs:640); git via `casca_git_integrar` (copiagit.rs:938), erro do git no resultado sem derrubar a cópia |
| backupVerify | preload.cjs:327 | `casca_copia_conferir` (copia.rs:618) |
| backupRestorePreview | preload.cjs:327, services:334 | `casca_copia_preparar` (restauracao.rs:388) + decoração de materiais no shim (espelho de `decoratePlan`) |
| backupRestoreApply | preload.cjs:327 | confirmação nativa `casca_confirmar` (janela.rs) + `casca_copia_aplicar` (restauracao.rs:748), journal com rollback; cancelamento no diálogo não chama o Rust |
| backupRestoreCancel | preload.cjs:327 | `casca_copia_cancelar` (restauracao.rs:1069) |
| backupActiveCourse | preload.cjs:327 | resolve pela lista de cursos do estado, fallback Livre fiel |
| backupGitPush | preload.cjs:330, host:52 | `casca_git_enviar` (copiagit.rs:969); sem raiz → `err.backup.configBeforePush` fiel |
| sharePickFile | preload.cjs:330 | diálogo `casca_escolher tipo=mesa-materia` (janela.rs:470 filtro, :490 diálogo) |
| shareExportCourse | preload.cjs:330, host:56 | `casca_pacote_exportar` (pacote.rs:1316); curso ativo, `conversations===true` |
| shareImportPreview | preload.cjs:330, host:58 | `casca_pacote_preparar` (pacote.rs:772) |
| shareImportCourse | preload.cjs:330 | `casca_pacote_importar` (pacote.rs:1550) + adoção (registra curso e funde anotações no `pdf-notes.json` da casca) |
| backupOpenFolder | preload.cjs:330, host:61 | `casca_abrir_pasta` (janela.rs:556, `/usr/bin/open`, costura `SUMMA_NATIVO_CASCA_SEM_ABRIR=1`) |

Arquivos:

- `casca-real/backup-textos.mjs` (novo, 232 linhas) — tabelas pt-BR/en
  dos textos fiéis de backup/share.
- `casca-real/backup-regras.mjs` (novo, 381) — regras puras (sanitizar
  remoto, decisão do automático, nomes seguros, transcrições com teto).
- `casca-real/backup-shim.mjs` (novo, 455) — fábrica
  `criarBackupShim(deps):39` com dependências por parâmetro; estado de
  planos em cache, guardas de ocupado fiéis (`err.idle.operation`,
  `err.sidechat.busy`).
- `casca-real/backup-metodos-shim.mjs` (novo, 221) — os 16 métodos com
  as assinaturas do renderer fiel (`{directory, conversations}`,
  `{file, directory}`, id cru em verify/preview/apply/cancel).
- `casca-real/shim-boot.mjs` — import (`:46`) e fiação preguiçosa
  (`:3024` em diante): runtime = pasta isolada da casca, diálogos
  `casca_escolher` desembrulhando `{caminho, nativo}`, ocupado do tutor
  lateral, recuperação de restaurações interrompidas e timer de 60 s
  (`unref`) na primeira chamada; os 16 nomes escritos no `deskReal`.
- Rust confinado em `src-tauri/src/` (padrão `estudo.rs`: caminho
  absoluto, teto de tamanho, sintaxe de erro fiel, sem afrouxar listas
  fechadas): `zipmin.rs` (ZIP com CRC32 e SHA-256 em stream, limites de
  entradas/tamanho, `assert_safe_path`), `copia.rs` (manifesto,
  versões, status/config, guardas de destino/git),
  `copia_auxiliar.rs` (runtime em repouso), `copiacria.rs` (snapshot em
  staging `.tmp-<id>` atômico), `restauracao.rs` (plano, apply com
  journal e rollback, `restoreConfig`), `copiagit.rs` (repo `.mesa-git`
  interno, runner com timeout/buffer, remoto sanitizado),
  `pacote.rs` (export/import `.mesa-materia`, notas e conversas com
  tetos fiéis). Registrados em `lib.rs:10-25` (módulos) e no handler
  (`:1296` em diante, 26 comandos novos).
- `scripts/gerar-shim-casca.mjs` — os quatro módulos `backup-*.mjs`
  embutidos no bloco clássico; `casca.html` regenerado (CSP atualizada).
  Nenhum byte de `casca-real/src/` tocado.
- `tests/casca-b11-r3-backup.test.mjs` (novo, 11 testes) — fábrica
  sobre fakes nomeados de invoke/diálogos (cada método no caminho real
  chamável, guardas de ocupado, cancelamento na confirmação, plano
  desconhecido, automático) e fiação no `window.desk` real do
  shim-boot sobre invoke fake, com o formato real de `casca_escolher`.

## DECISÃOs

1. **Runtime do porte = pasta isolada da casca** (`dir_casca()`); o
   `config.json` dela é a referência externa `mesa-config.json`, sempre
   incluída no snapshot e fora da caminhada viva — preserva o opt-in
   `restoreConfig` fiel. Visível: não.
2. **Guarda de raízes do app** (destino/git dentro do app): lista
   explícita de raízes ou ancestrais do executável calculados no Rust.
   Visível: não (só nos textos de erro fiéis).
3. **Recuperação de restauração interrompida no boot**: o fiel lança no
   boot; o porte registra no log e continua (a inicialização da casca
   nunca é fatal), e a recuperação roda na primeira chamada de backup.
   Visível: não.
4. **Timer do automático no shim-boot** a cada 60 s com `unref`, como o
   `auto()` do `study-backup-host.cjs` fiel no `main.cjs`. Visível: não.
5. **Conversas importadas** viram descritores novos em
   `conversas/` da matéria importada; a listagem dessas conversas nas
   sessões do tutor é limite conhecido (o porte usa o tutor fake),
   não uma divergência de formato. Visível: sim, parcial.
6. **Prévia de transcrição do Claude é só texto**; anexos não são
   reexternalizados (no porte os anexos vivem inline no descritor).
   Visível: sim, parcial.
7. **Capturas**: a superfície visível nova são os diálogos nativos
   (pasta, arquivo `.mesa-materia`, confirmação de restauração) sobre o
   painel byte-fiel. Sem par 1.5.3 isolada × porte no mesmo tamanho e
   nos dois temas, nenhuma caixa nova no PARIDADE. Dono: fatia de
   capturas/sonda GUI. Visível: sim (pendente).

## Saídas reais dos portões

- `node --test tests/casca-b11-r3-backup.test.mjs` — 11 testes, 11
  pass, 0 fail (9 de fábrica + 2 de fiação no `window.desk`).
- `npm test` — 399 testes, 399 pass, 0 fail.
- `npm run check` — "sintaxe ok em 198 arquivos".
- `npm run verify:fidelidade` — "673 arquivos conferem com desk/src
  v1.5.3 (nenhum byte divergiu)".
- `cargo test` pela trava (a partir de `src-tauri`, com
  `CARGO_TARGET_DIR=~/Library/Caches/summa-nativo/target-tauri
  ../../comum/pesado.sh cargo test`, saída completa em log com exit
  código gravado à parte): exit 0 — "running 126 tests", "test result:
  ok. 125 passed; 0 failed; 1 ignored" (+ 2 suites vazias ok), só com
  os warnings pré-existentes.

## Limites honestos

- Os fluxos completos (snapshot → restaurar, git push real, export →
  import) foram provados no Rust por testes unitários e no JS por
  fakes nomeados; a ida-e-volta ponta a ponta no app Tauri rodando,
  com diálogos nativos reais, não foi exercitada nesta fatia.
- Conversas importadas não aparecem na lista de sessões do tutor do
  porte (DECISÃO nº 5); transcrições Claude sem anexos (nº 6).
- Superfície visível sem par de capturas mesmo-tamanho (DECISÃO nº 7):
  nenhum `[x]` novo no PARIDADE.

