# RESULTADO B.11 — correções da revisão somente-leitura R3+attach

Base: tip de `summa-nativo/fase-1` (`75823ce`) + o documento da revisão
(`REVISAO-MERGES-R3-ATTACH.md`, commit `57b6a63`, que vivia só na fatia
`t3/revisao-merges-r3-attach` e entrou nesta árvore para a referência
resolver). Fiel: cópia somente-leitura 1.5.3 em `/tmp/summa-nativo-ref`.
Cada achado tem teste nomeado vermelho antes e verde depois, no caminho
real (Rust em `restauracao.rs`/`janela.rs`, JS em
`tests/casca-b11-r3-revisor-fixes.test.mjs`). Nada em `casca-real/src/`.

## P1-1 — `restoreConfig` instalava o snapshot sem a guarda fiel

- **Fiel** (`desk/src/study-data/restore-config.cjs:75-165`): a config
  externa restaurada passa por `keepSavedExecutables` (os executáveis
  salvos — `claudePath`/`xournalPath`/`opencodePath` de
  `executable-host.cjs` e o legado `piPath` — voltam ao valor de antes,
  vazio inclusive), o `piPath` sai do arquivo fundido, o alvo simbólico é
  recusado, as matérias são remapeadas também na config externa, a
  gravação é temporário exclusivo 0600 + rename e qualquer falha vira
  **aviso** (`Configurações pessoais preservadas: …` /
  `Não foi possível atualizar as matérias nas configurações: …`), com os
  bytes de antes da config restaurados quando a fusão falha. Nunca
  derruba o restore.
- **Antes** (`restauracao.rs`, bloco `restoreConfig` do `aplicar_passos`):
  copiava `external/mesa-config.json` verbatim para o `config.json` do
  runtime; staging ausente virava `Err` com o prefixo de rollback na
  própria mensagem (`a restauração falhou e foi desfeita: configuração
  externa…`), que o `aplicar_internos` embrulhava de novo — rollback
  total e prefixo duplicado.
- **Depois**: `restaurar_config_externa` reproduz a guarda — staging
  ausente/ilegível, config atual ilegível e alvo simbólico voltam como
  avisos fiéis (`restoreWarnings` no resultado, somados aos da prévia no
  shim), sem rollback; executáveis salvos preservados e `piPath` fora do
  arquivo final; matérias remapeadas na config externa; fusão
  `{...bruto, ...conhecida}` com `desk`/`courses` fundidos e escrita
  0600 por temporário exclusivo. A cópia prévia da config não sobrescreve
  um backup já feito no diário (o rollback continua vendo o original).
- **Testes**: Rust `revisor_p1_restore_config_preserva_executaveis_salvos_e_tira_pi_path`
  (snapshot hostil não planta executável; vazio salvo fica vazio; extra
  do snapshot fica; matéria remapeada; modo 0600),
  `revisor_p1_restore_config_sem_staging_vira_aviso_e_aplica_o_resto`,
  `revisor_p1_restore_config_ilegivel_vira_aviso_sem_tocar_o_alvo`,
  `revisor_p1_restore_config_recusa_alvo_simbolico_com_aviso` (unix) e,
  no JS, `revisor P1-1: restoreWarnings do Rust … voltam junto dos da
  prévia`.

## P2-1 — EN de `err.zip.inflate` divergente

- **Fiel** (`desk/src/locales/en.json`): `corrupted zip (inflate of
  {name}): {detail}`. **Antes**: `zip corrupted (inflate of {name}):
  {detail}`. **Depois**: o texto fiel nas duas tabelas conferidas
  (pt-BR já estava certo). Teste: `revisor P2-1: err.zip.inflate em
  inglês é o texto fiel (corrupted zip)`.

## P2-2 — Paráfrases nas falhas de restore do Rust

- **Fiel** (`err.backup.restoreRolledBack`/`restoreRollbackPartial`/
  `planMissing`): `restauração falhou e foi revertida: {error}`,
  `… (rollback incompleto: {error})`, `prévia não encontrada: {plan}`.
- **Antes**: `a restauração falhou e foi desfeita: {causa}`,
  `a restauração falhou e o rollback foi parcial: {causa}; rollback:
  {detalhe}`, `prévia não encontrada: {plan_id} (prepare de novo)`.
- **Depois**: `frase_falha_restauracao` emite as frases fiéis e
  `ler_plano` perdeu o sufixo inventado. O painel fiel embrulha com
  `backup.msg.restoreFail`, como na 1.5.3 — sem duplicar. Testes:
  `revisor_p2_falha_de_apply_usa_a_frase_fiel_de_rollback`,
  `revisor_p2_rollback_parcial_usa_a_frase_fiel_completa` (unix, via
  permissão de leitura),
  `revisor_p2_plano_ausente_usa_o_texto_fiel_sem_sufixo`.

## P2-3 — Diálogo de pasta sem criar-pasta-nova; rótulo do filtro fora do locale

- **Fiel**: `backup-pick-folder` abre com `createDirectory` e o filtro
  `.mesa-materia` sai de `backup.fileFilter` (`Matéria da Summa` /
  `Summa course`).
- **Antes**: o tipo `pasta` (único) não criava pasta nova e o rótulo era o
  texto fixo e inexistente `Summa matéria`.
- **Depois**: tipo novo `pasta-criar` só para o backup
  (`set_can_create_directories(true)`), a costura
  `SUMMA_NATIVO_CASCA_ESCOLHA` aceita o tipo como pasta, e
  `casca_escolher` ganhou o parâmetro opcional `filtro`;
  `rotulo_filtro_materia` usa o rótulo do locale que o shim passa
  (`idioma` do `shim-boot`) com default pt-BR fiel. Os dois chamadores
  Rust internos (`casca_abrir_pdf` em `lib.rs`) passam `None`.
- **Testes**: `revisor P2-3: pasta de backup pede tipo que cria pasta
  nova; filtro da matéria usa o rótulo do locale` (JS, caminho real do
  `window.desk`),
  `revisor_p2_costura_aceita_pasta_criar_como_pasta` e
  `revisor_p2_rotulo_do_filtro_da_materia_vem_do_locale_com_default_pt`
  (Rust). O painel nativo em si (criar pasta no macOS, nome do filtro)
  não roda headless — a prova local cobre o contrato JS→comando e os
  seletores puros.

## P2-4 — Quatro chaves de `err.pkg` fora da tabela

- **Fiel**: `err.pkg.localInvalid`, `err.pkg.localSymlink`,
  `err.pkg.localUnreadable` e `err.pkg.sessionOutside` nos dois locales
  (pt-BR e en, com os mesmos identificadores).
- **Antes**: ausentes das duas tabelas de `backup-textos.mjs`
  (mensagem virava a própria chave).
- **Depois**: as 8 entradas fiéis, nas duas tabelas. Teste:
  `revisor P2-4: as 4 chaves err.pkg.local*/sessionOutside entram na
  tabela pt/en` (valores exatos com argumentos).

## P2-5 — Texto residual contraditório no PARIDADE sob o `[x]`

- **Antes** (`fase-1/PARIDADE.md`, item `attachChatPDF` já `[x]`):
  restavam `Segue `[~]` só pela foto…` e `a caixa NÃO foi flipada
  aqui…` sob a caixa virada.
- **Depois**: os dois resíduos saíram, o texto passou a registrar a
  virada no merge da fatia de capturas attach e entrou nota datada
  2026-12-12 da revisão (P2-5) — **nenhuma caixa mudou**. Teste:
  `revisor P2-5: PARIDADE do attachChatPDF [x] sem o texto residual
  contraditório` (afirma o `[x]` e a ausência dos resíduos).

## P2-6 — Entrada duplicada no diário do restore

- **Antes**: o bloco `restoreConfig` empurrava `config.json` no diário
  sem conferir; com o arquivo também no plano principal, o journal
  gravava a entrada duas vezes.
- **Depois**: `registrar_no_diario` (usado no laço principal e na devolução
  da config) só empurra se o caminho ainda não está no diário, e a
  devolução consulta as duas listas antes de registrar ou recopiar o
  backup prévio. Teste:
  `revisor_p2_journal_restore_config_nao_duplica_config_json`.

## Suítes e gates (vermelho → verde)

- Vermelho inicial: 5/5 testes Node novos falhando e 9/9 testes Rust
  `revisor_*` falhando (`cargo test revisor` via `pesado.sh`, exit 101
  lido do arquivo). O teste do rótulo do filtro foi escrito junto com a
  correção (vermelho dele é o teste JS do P2-3, que falhou antes).
- Verde final: `npm test` completo **569/569** (564 + 5 novos);
  `cargo test` completo via `summa-nativo/comum/pesado.sh`
  (saída e exit em arquivo): **188 passed, 0 failed, 1 ignored**
  (10 testes `revisor_*` novos). Gates locais do CI também verdes:
  `verify:fidelidade` (673 arquivos), `check` (sintaxe, 246 arquivos),
  `test:parity`, `test:proof` e `test:tear` (200/200).
- `casca.html` regenerado pelo gerador depois de tocar os shims
  (`backup-shim.mjs`, `backup-textos.mjs`, `shim-boot.mjs`; CSP
  recalculado, 3 ocorrências); o fake do teste R3 passou a aceitar o
  tipo `pasta-criar` (nenhum assert mudou). `npm run test:janela` não
  rodou: exige o `.app` release empacotado e GUI, fora do escopo desta
  fatia sem app.

## Limites honestos

- A fusão da config reproduz o contrato observável da fiel (executáveis
  preservados, `piPath` fora, extras do bruto ficam, `desk`/`courses`
  fundidos, 0600, remapeio), mas **sem o `normalize` do núcleo** da fiel
  (`configCore` com cursos conhecidos, limites e coerções): chaves da
  conhecida que o normalize descartaria ou coagiria podem divergir em
  snapshots patológicos. O `runtimePath` é o caminho do runtime como
  string, sem a forma absoluta normalizada do host fiel.
- As frases do Rust são o texto **pt-BR** fiel (convenção já registrada
  no porte para o costura Rust); em locale en o painel mostra o pt-BR
  embutido, como na 1.5.3 o host lançava o texto do locale vigente.
- Fora do escopo, como na revisão: as frases curtas de `copia.rs`
  (`copia.rs:25,44,774`) seguem paráfrases do porte — o achado P2-2
  cobria as falhas de restore.
- Disco: durante as compilações o livre caiu a ~57 MB do piso de
  26.214.400 KiB; os caches regeneráveis desta worktree
  (`target/debug/incremental` e `target/debug/build/summa-nativo-tauri`)
  foram removidos ao fim de cada rodada e o livre voltou a ~800 MB
  acima do piso. `node_modules` foi symlink para a worktree irmã com o
  mesmo lockfile (hash conferido) e o symlink saiu na limpeza final.

