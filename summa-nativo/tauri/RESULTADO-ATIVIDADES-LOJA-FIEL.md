# Resultado — atividades-loja-fiel (17/12/2026)

Worktree `/Volumes/Hd 1tb/summa-slices/navegacao-residual`, branch
`t3/atividades-loja-fiel` (criada de `fb173f52`, sem mesclar). Sem subagentes,
sem `git stash`, sem push, sem trailer, sem mudar config do T3, sem build, sem
app/fiel rodando, sem rede real, sem dados reais. Fiel só leitura em
`~/Developer/summa/desk`. `node_modules` segue symlink (sem
`npm install`/`npm ci`); `package.json`/lock intocados. `ESTADO.md`,
`PARIDADE.md`, `casca-real/src`, `scripts/semente-*`, `scripts/guarda-sementes*`,
`scripts/estado-travado/` e `testes-janela/` intocados. Rust mudou (novo módulo
`atividade_loja.rs` + registro em `lib.rs`); `cargo test` pela trava
`../comum/pesado.sh`; `target-tauri/debug` apagado pela trava ao fim. Logs em
`/private/var/folders/fm/lz1skly97bd4xw55p7hr9ytr0000gn/T/opencode/`; os
diretórios temporários dos testes foram apagados.

## 1. Loja de atividades da 1.5.3: caminho, formato, quem lê/grava, validações

### Arquivos e caminho (`desk/activity-store.cjs`)

- Raiz: `<runtime>/activities/` (`activity-store.cjs:6-10,309-311`).
- Diretório da conversa: `activities/<sha256(identidadePortátil.key)[0:24]>/`
  (`:186-188,309-311,369`). `portableIdentity(runtime, conversationId)`
  (`:169-184`): conversa dentro do runtime vira `rel:<relativo com />`
  (`:175-180`), id opaco/relativo vira `id:<texto>` (`:183`), absoluto fora do
  runtime vira `abs:<resolvido>` (`:181`). Há compat com diretório legado pelo
  hash do `conversationId` absoluto (`legacyKey`, `:190-194`, procurado em
  `:374-378`) e varredura limitada a 500 diretórios se o índice não tem
  `portableId` (`:379-392`; `MAX_SCAN_DIRS=500`, `:57`).
- `index.json` (`:8,338-347,396-398`): `{schema:1, conversationId, portableId,
  items:[…]}`. `items` guarda metadados do item da atividade (`id`, `version`,
  `hash`, `conversationId`, `generation`, `toolCallId`, `callRef`,
  `kind:'activity'`, `title`, `objective`, `createdAt`, `bytes`, `katex`,
  `view` quando há tipo, `heights` quando medido, `pieceCallId` quando peça);
  **não** guarda `spec`, `scopeRef` nem `courseId` (`:477-483,488,509-516`).
- `docs/<id>-v<versao>.json` (`:9,400,499,517`): `{schema:1, hash, spec}`; o
  documento de uma versão nunca muda (`:21`, `:8`). `hash` é
  `specHash(spec)` = `sha256:` + 64 hex do `canonicalSpec` (`:158-164`), e
  `bytes` é o tamanho UTF-8 desse JSON canônico (`:136-138`, `:481,513`).
- `state.json` (`:10,401-410,495-496,556,561`): `{schema:1,
  items:{"<id>@<version>@<hash>": {state, updatedAt}}}`; `state` é o envelope
  normalizado (`values` ≤16 KiB, `attempt` ≤4 KiB, envelope ≤21 KiB, `:46-52`,
  `:208-236`); `updatedAt` da revisão é o da versão anterior (`:495`).
- Escrita atômica fiel `writeJsonAtomic` (`:267-287`: temporário no mesmo
  diretório + fsync + rename); no porte quem faz o I/O é o Rust
  `atividade_loja.rs`, com `gravar_atomico` (que usa `renomear_com_retry` de
  `src-tauri/src/config.rs:89-...)`.
- Trava por identidade: `withLock(identity.key, …)` (`:319-332`, `:458-460`,
  `:549`).

### Quem lê e grava (fiel)

- `activity-host.cjs`: `publish` (`:105-137`) lê prévia/escopo, valida
  `checkPiece` (`:107-110`), mede (`:111`), chama `guard()` (`:112-115`),
  calcula alvo de revisão com `store.list` (`revisionTarget`, `:75-85`), chama
  `store.publish` (`:124-129`), recheca escopo (`:130`), registra no runtime e
  emite (`:131-133`). `list` (`:167`), `read` (`:169-174`), `stateGet`
  (`:175`), `stateSave` (`:176-182`), `publishPreview` (`:141-148`) e
  `publishPreviewResult` (`:152-166`).
- `activity-store.cjs`: `publish` (`:452-530`), `list` (`:427-434`), `read`
  (`:437-446`), `stateGet` (`:533-542`), `stateSave` (`:546-568`),
  `directoryFor` (`:580-583`); `requireItem` valida id e versão (`:414-420`).
- `activity-runtime.cjs`: registro em memória `remember` (`:49-66`: valida
  `id`, `version` inteira ≥1, normaliza spec, confere `item.hash` com
  `specHash` e devolve `{id,version,hash}`; falha → `null`); serve o documento
  HTML montado do registro (`:79-85,112-118`), não lê os JSONs da loja.
- `activity-preview-drafts.cjs`: rascunhos só em memória do main, teto 32 e
  TTL 30 min (`:22-24`), `isDraftId` (`:24,33-34`), `entryOf` (`:85-95`),
  geração `prv-`+12 hex (`:103`).
- `activity-bridge.cjs`: valida `previaId` na entrada (`:29,102-107,144-152`,
  `:313-318`), valida `activityId` (`:109-112`), resolve `caller` e chama
  `publish` (`:320-322`), recheca token após publicar (`323-326`).
- `quadro-open-host.cjs:134-139`: `publishCopy` chama `store.publish` com
  `activityId`, `spec`, `heights` e `recordPiece`; o estado é copiado por
  `carryState` (`:142-...`).
- `preload.cjs:51-56`: `previewArgs` exige `previaId` em `/^prv-[a-z0-9]{8,24}$/`
  (erro `err.preload.preview`).

### Validações de id e `documentInvalid`

- **`activityId`**: o store valida `isSafeId` =
  `/^act-[a-z0-9][a-z0-9-]{2,63}$/` (`activity-store.cjs:196-198`); em
  `publish`, depois de montar a revisão, `if (activityId && !isSafeId(activityId))`
  lança `ActivityStoreError('BAD_INPUT', err.activity.field {field:'activityId',
  received, expected:'act-[a-z0-9-]{3,64}'})` (`:471-473`); sem `activityId`
  inexistente na conversa → `MISSING` `err.activity.reviewMissing` (`:473`).
  Na ponte, `activityIdOf` (`activity-bridge.cjs:109-112`) recusa id inválido
  antes com `err.bridge.badRevision`. `publicarCopiaAtividade` no porte
  chamava `reviewMissing` sem validar; agora chama o store e recebe o field
  error fiel.
- **`prv-…`**: `PREVIEW_ID_PATTERN = /^prv-[a-z0-9]{8,24}$/`
  (`activity-bridge.cjs:29`); `previewIdOf` aceita ausente/null/'' como vazio
  e lança `ActivityStoreError('BAD_INPUT', err.activity.previewIdInvalid
  {received})` para qualquer outro valor que não case (`:102-107`); os
  rascunhos usam o mesmo padrão (`activity-preview-drafts.cjs:24,33-34`) e o
  preload também (`preload.cjs:52-56`). O porte passou a validar em
  `publicarAtividade` e `activityPublishPreview`, com o texto
  `err.activity.previewIdInvalid` nos dois idiomas; o medidor do porte gera
  id no padrão (`previsao-shim.mjs`).
- **`documentInvalid` / item sem `spec`**: o item do índice não tem `spec`; o
  spec vem de `docs/<id>-v<versao>.json`. `read` do host chama
  `runtime.remember(result.item, result.spec)` (`activity-host.cjs:171-172`);
  `remember` devolve `null` para id/versão inválidos, `normalizeSpec` que
  falhe ou `item.hash` diferente de `specHash` (`activity-runtime.cjs:49-66`);
  aí o host lança `err.activity.documentInvalid {id,version}`
  (`activity-host.cjs:172`). No store, arquivo de doc ausente é
  `CORRUPT` `err.activity.docMissing` (`activity-store.cjs:442`), doc com hash
  diferente do índice é `CORRUPT` `err.activity.docMismatch` (`:444`), JSON
  ilegível é `err.activity.corruptFile` (`:257-263`), índice de outra conversa
  é `err.activity.corruptIndex` (`:341-343`) e estado ilegível é
  `err.activity.corruptState` (`:408`). No porte, `activityRead` agora usa
  `remember` e lança `err.activity.documentInvalid` (pt/en) quando o documento
  ou o spec falta/o hash não confere; os erros de corrupção de JSON/hash de
  doc continuam vindo do catálogo fiel (`docMismatch`, `corruptFile` etc.).
- Textos novos usados no porte vieram de
  `desk/src/locales/{pt-BR,en}.json:638-667` (activity) e `:54`
  (`err.preload.preview` já existente no port; usamos
  `err.activity.previewIdInvalid` na validação do shim).

## 2. O que mudou no porte

- **Rust**:
  - Novo `summa-nativo/tauri/src-tauri/src/atividade_loja.rs`: comandos
    `casca_atividade_loja_ler_index`, `casca_atividade_loja_gravar_index`,
    `..._ler_state`, `..._gravar_state`, `..._ler_doc`, `..._gravar_doc`,
    `..._listar_pastas`, confinados a `<casca>/activities/<pasta-24hex>/...`;
    validam pasta (24 hex minúsculo), id (`act-[a-z0-9][a-z0-9-]{2,63}`),
    versão (1..1.000.000), teto 8 MiB e JSON parseável; escrita por
    `gravar_atomico` (temporário + fsync + `renomear_com_retry` de
    `config.rs:89`). Testes unitários de layout/validação/atomicidade/listagem.
  - `src-tauri/src/lib.rs`: `mod atividade_loja;` e os 7 comandos registrados
    em `generate_handler!`.
- **`casca-real/cartao-atividades-shim.mjs`**:
  - Deixou de ler/gravar `activities.json`; toda a loja de atividades usa os
    comandos `casca_atividade_loja_*` no layout fiel (`index.json`/`docs/`/
    `state.json`) com `portableIdentity`/`sessionKey`/`legacyKey`, varredura,
    trava por identidade, hash `sha256:`+64 hex, `bytes`, item sem `spec`,
    docs separados, revisão com versão+1, `pieceCallId`, `recordPiece` e
    `commitPiece` no laço fiel (`activity-store.cjs:522-529`).
  - `publicarAtividade` passou a delegar a escrita/revisão ao store fiel
    (`publicarNaLojaAtividade`) e mantém só o que é do host: prévia,
    `checkPiece`/`inspect`, `guard` (`callerMissing`), escopo pós-store
    (`sessionChangedPublishing`), `remember`/`documentInvalid`, evento.
  - `activityRead` lê o doc e valida com `lembrarDocumentoAtividade`
    (`documentInvalid`); `activityList`/`activityStateGet`/`activityStateSave`
    usam o diretório fiel; `state.json` grava `{state,updatedAt}` por
    `id@versao@hash`, preservando as chaves recebidas no `state`.
  - `publicarCopiaAtividade` delega ao store (valida `activityId` como
    `activity-store.cjs:471-473`, preserva `pieceCallId`, `heights`, estado
    revisado e docs v2; continua gravando o HTML da cópia no protocolo).
  - `activityPublishPreview` e `publicarAtividade` validam `previaId` com
    `err.activity.previewIdInvalid`; prévias continuam em memória (mapa
    `previasAtividade`, semeado com `prv-contadorb7`, id válido no padrão).
    `deps.previews` permite injetar prévias nos testes.
  - `lerAtividadesLegadas` continua sendo fundido só em memória para tokens
    `legado:…` (itens históricos do leitor legado), sem gravar no disco.
  - Documento HTML continua indo para `casca_atividade_doc_gravar` (fora da
    loja JSON); na publicação ele é renderizado após o store devolver o item.
- **`casca-real/shim-boot.mjs`**: passa `diretorioCasca` (`configCasca.dir`)
  ao cartão para `portableIdentity` com caminhos absolutos.
- **`casca-real/quadro-abrir-shim.mjs`**: `lerPecaDaMateria` usa
  `loja.ler(conversationId, id, version)` (store.read fiel) em vez de esperar
  `spec` inline na lista.
- **`casca-real/previsao-shim.mjs`**: id gerado pelo medidor agora é
  `prv-` + 8..16 alfanuméricos minúsculos (antes `prv-<hex>-<n>` com hífen,
  inválido no padrão fiel).
- **`casca.html`**: regenerado 2× pelo gerador oficial; 2ª execução
  “shim inalterado” (sha256 do bloco `qmcxJVmr9OHnG+t6Luh2UFLe2J7f8vhkHPStVwmxf/M=`);
  `casca.html` sha256 `69e760bbf8503f4ea6d321cac9b9324272add02ceba3e41f5874bd09a9b43227`.

### O que fica em `activities.json`

Não foi migrado, lido nem apagado. O arquivo antigo do porte (se existir no
disco) continua no lugar com o conteúdo antigo (`items` com `spec` inline,
`states` plano, `previews`/`generations`). O porte deixou de consultá-lo para
listar, ler, publicar ou salvar estado; portanto atividades antigas que só
existam nele deixam de aparecer, e novas publicações não o alteram (teste
comportamental em `tests/casca-atividades-loja-fiel.test.mjs`).

## 3. Testes comportamentais (vermelho → verde)

- **Vermelho** (17/12 11:31 BRT,
  `atividades-loja-fiel-vermelho.log`): `node --test
  tests/casca-atividades-loja-fiel.test.mjs` exit 1, `ℹ tests 7`, `ℹ pass 0`,
  `ℹ fail 7`, `ℹ skipped 0` (7 novos testes falhando na implementação antiga:
  layout fiel, `state.json`, revisão em docs v2, `documentInvalid`, validação
  de `activityId` em `publicarCopia`, validação de `previaId`, preservação de
  `activities.json`).
- **Verde** (17/12 11:53 BRT, `atividades-loja-fiel-novos-verde.log`): exit 0,
  `ℹ tests 7`, `ℹ pass 7`, `ℹ fail 0`, `ℹ skipped 0`, `duration_ms
  3937.616875`.
- **Verde relacionados** (17/12 11:51 BRT, `atividades-loja-fiel-verde.log`):
  48 testes (novos + cartão/peça/GGB/leitor/R9) exit 0, `tests 48`, `pass 48`,
  `fail 0`, `skipped 0`. Rodada final de `casca-atividades-loja-fiel` +
  `casca-estudo` após limpeza (`atividades-loja-fiel-verde-final.log`):
  exit 0, `tests 56`, `pass 56`, `fail 0`, `skipped 0`.

### Testes existentes alterados (cada asserção mudada cita a fiel)

- `tests/casca-b11-r9-quadro.test.mjs`: seed do boot passou de
  `activities.json` para a loja fiel; hash da peça passou a `sha256:`+64 hex
  (`activity-store.cjs:162-164`); asserções de estado mudaram de
  `loja.states[chave].values.passo` para
  `estadoItens(...)[chave].state.values.passo` (`activity-store.cjs:477-483,
  541-542,556`). O `itens()` passou a ler `index.json` (`:477-483,500-501`).
- `tests/casca-ggb-persistir-livre.test.mjs`: ordem esperada das abas
  `TABS_ESPERADAS` mudou para a ordem fiel de `store.list` (createdAt
  decrescente, `activity-store.cjs:427-433`) invertida por
  `restoreFreeQuadro` (`desk/free-session-host.cjs:99-100`): de
  `[m_antigo1,m_antigo2,act-recem,act-nova,act-velha]` para
  `[m_antigo1,m_antigo2,act-nova,act-velha,act-recem]`.
- `tests/casca-ggb-livre-restante.test.mjs`: mesma mudança de ordem em
  `TABS_ESPERADAS` e na asserção do quadro de `quadroOpenFromCourse`: de
  `[m_antigo,act-copia,act-velha]` para `[m_antigo,act-velha,act-copia]`
  (`activity-store.cjs:427-433`; `free-session-host.cjs:99-100`); hash de
  fixture em `sha256:`+64 (`activity-store.cjs:162-164`).
- `tests/casca-peca-guarda-revisao-fiel.test.mjs`: `previaId`/`toolCallId`
  passaram de `previa-b7-1` para `prv-guardarev1` (`activity-bridge.cjs:29,
  102-107`; `activity-preview-drafts.cjs:24,33-34`; `preload.cjs:52-56`);
  spec da v1/v2 passou a ser lido em `docs/<id>-v<versao>.json`
  (`activity-store.cjs:8-9,437-446,499`); estado passou de
  `loja.states[chave].values` a `estados[chave].state.values`, e a entrada
  revisada de `{values,updatedAt}` plano para `{state:{values},updatedAt}`
  (`activity-store.cjs:489-496,541-542,556`).
- `tests/casca-peca-guarda-revisao-fiel-shim.test.mjs`: id da prévia de
  `previa:prv-fake-shim` para `previa:prv-fakeshim12` (`activity-bridge.cjs:
  29,102-107`; `preload.cjs:52-56`); spec da v2 lido de `docs/` via
  `specDeItem` (`activity-store.cjs:8-9,499`); estado revisado conferido em
  `{state:{values},updatedAt}` (`activity-store.cjs:495-496,541-542,556`).
- `tests/casca-peca-inspecao-fiel.test.mjs`: ids de prévia de `prv-peca` /
  `prv-outra` para `prv-pecaok01` / `prv-outra001` (`activity-bridge.cjs:29,
  102-107`); alturas lidas em `itens()[0].heights` do índice em vez de
  `activities.json` (`activity-store.cjs:482,514`).
- `tests/casca-peca-inspecao-fiel-shim.test.mjs`: id da prévia de
  `prv-fake` para `prv-fake0123` (`activity-bridge.cjs:29,102-107`); item de
  alturas lido do índice fiel (`activity-store.cjs:482,514`).
- `tests/casca-peca-revisao-copia-fiel.test.mjs`: estado revisado conferido
  em `{state:{values},updatedAt}` (`activity-store.cjs:495-496,541-542,556`);
  adicionada conferência do doc v1 em `docs/<id>-v1.json`
  (`activity-store.cjs:8-9,499`).
- `tests/casca-leitor-conversas.test.mjs`: hash da atividade legada de
  `sha256:fracao` para `sha256:`+64 hex real do spec (`activity-store.cjs:
  162-164,444`), usado no índice, no doc e na chave de estado
  (`activity-store.cjs:402,541-542`); `activityStateGet` passa o hash real.
- `tests/casca-impressao-b11.test.mjs`: id da prévia do medidor falso de
  `prv-fake-executor` para `prv-fakeexec12` (`activity-bridge.cjs:29,
  102-107`).
- `tests/casca-estudo.test.mjs`: `previaId` `previa-b7-1` →
  `prv-contadorb7` e `previa-que-nao-existe` → `prv-naoexiste12`
  (`activity-bridge.cjs:29,102-107`; `preload.cjs:52-56`); fake de invoke
  ganhou comandos da loja fiel.
- `tests/casca-b11-fatia12.test.mjs`, `casca-navegacao-escopo-fiel.test.mjs`,
  `casca-navegacao-residual.test.mjs`, `casca-peca-inspecao-fiel.test.mjs`,
  `casca-peca-revisao-copia-fiel.test.mjs`, `casca-save-estado-fiel.test.mjs`,
  `casca-restauro-curso-fiel.test.mjs`, `casca-ggb-quadro-livre.test.mjs`,
  `casca-ggb-persistir-livre.test.mjs`, `casca-ggb-livre-restante.test.mjs`:
  fixtures/fakes passaram a semear e servir a loja fiel
  (`tests/apoio-loja-atividades-fake.mjs`); nenhuma asserção desses arquivos
  fora das citadas acima mudou.

## 4. Gates

- **`npm test` inteiro em bash** (`atividades-loja-fiel-npm-test2.log`,
  17/12 11:59 BRT, rodado depois das últimas edições): exit 0; `ℹ tests
  1128`, `ℹ suites 9`, `ℹ pass 1125`, `ℹ fail 0`, `ℹ cancelled 0`, `ℹ skipped
  3`, `ℹ todo 0`, `duration_ms 98861.791792` (1121 anteriores + 7 novos; a
  primeira rodada às 11:55, `atividades-loja-fiel-npm-test.log`, tinha os
  mesmos números com `duration_ms 65479.050333`).
- **`npm run check`** (`atividades-loja-fiel-check.log`, 11:53): exit 0;
  `check: sintaxe ok em 423 arquivos.` (421 anteriores + 2 novos:
  `tests/apoio-loja-atividades-fake.mjs` e
  `tests/casca-atividades-loja-fiel.test.mjs`; os `.rs` não entram no check
  JS).
- **`npm run verify:fidelidade`** (`atividades-loja-fiel-fidelidade.log`,
  11:54): exit 0; `verify:fidelidade: ok — 673 arquivos conferem com desk/src
  v1.5.3 (nenhum byte divergiu).`
- **Gerador 2×** (`atividades-loja-fiel-gerador1.log` e `...-gerador2.log`,
  11:53): 1ª `gerar-shim-casca: CSP
  sha256-/5nVfxm/smRR9a9HmtVOiHgGgyrqItc/qvhDOaJ8RDI= ->
  sha256-qmcxJVmr9OHnG+t6Luh2UFLe2J7f8vhkHPStVwmxf/M= (3 ocorrências)`;
  2ª `gerar-shim-casca: shim inalterado
  (sha256-qmcxJVmr9OHnG+t6Luh2UFLe2J7f8vhkHPStVwmxf/M=)`;
  bloco embutido conferido com `new Function(...)` (`bloco OK 1796500`).
  `casca.html` commitado.
- **`cargo test` pela trava** (`atividades-loja-fiel-cargo-test.log`, 11:57):
  exit 0; `running 363 tests`; `test result: ok. 362 passed; 0 failed; 1
  ignored; 0 measured; 0 filtered out; finished in 1.63s` (+ 0 testes em
  `main.rs` e 0 doc-tests). Os 4 novos testes de `atividade_loja::testes`
  passaram (`grava_e_le_index_doc_e_state_no_layout_fiel`,
  `validacao_recusa_pasta_id_versao_e_json_ruins`,
  `escrita_atomica_substitui_e_nao_deixa_temporario`,
  `listar_pastas_ignora_arquivo_solto_e_nome_invalido`). `target-tauri/debug`
  apagado pela trava `../comum/pesado.sh rm -rf
  "$HOME/Library/Caches/summa-nativo/target-tauri/debug"` ao fim (exit 0;
  `DEBUG_APAGADO`; disco em `/`: 39 GiB livres).
- **`git diff --check`**: exit 0.

## 5. Lacunas / observações

- Sem app, build ou fiel rodando por regra; a prova é o shim real em Node com
  invoke/Rust em memória nos testes e os testes unitários Rust da loja. O
  bloco embutido de `casca.html` foi verificado sintaticamente, não executado
  numa WebView real.
- O documento HTML servido em `mesa-activity://` continua vindo de
  `casca_atividade_doc_gravar` (`activity-docs/<id>-v<versao>.html`), fora da
  loja JSON; a fiel monta o HTML do registro em memória
  (`activity-runtime.cjs:79-85`), então o porte mantém esse arquivo extra de
  renderização (não faz parte da loja de atividades da 1.5.3 e não foi
  removido).
- `activityRead` converte doc ausente/sem spec em `err.activity.documentInvalid`
  (pedido), enquanto o `store.read` fiel lançaria `err.activity.docMissing`
  antes do host (`activity-store.cjs:442`); `docMismatch`, `corruptFile`,
  `corruptIndex`, `corruptState` continuam erros de catálogo.
- Prévia/rascunhos: a fiel guarda em `activity-preview-drafts.cjs` (TTL 30 min,
  teto 32, conteúdo separado dos textos); o porte mantém um `Map` em memória
  semeado com `prv-contadorb7` e `deps.previews`, sem TTL nem poda de 32 (a
  prévia real do porte continua vindo do medidor em `previsao-shim.mjs`).
  `resolvePreview`/`conflict` da ponte fiel não foram todos portados; a
  validação de formato `prv-…` foi.
- `activityStateGet` do porte devolve `{state}` (interface anterior do
  renderer do porte); o store fiel devolve `{item,state,updatedAt}`. O
  `updatedAt` é persistido e usado na revisão, e `stateGet` interno do
  `lojaAtividades` não foi exposto como no fiel.
- `lerAtividadesLegadas`: em runtime real o leitor legado lista a mesma pasta
  `<casca>/activities/`; passar a gravar a loja fiel ali significa que a
  varredura legada também enxerga os diretórios novos (mapeados para tokens
  `legado:id:…`, fora das conversas normais). Tokens `legado:…` continuam
  lendo os históricos via fusão em memória; não há migração de
  `activities.json`.
- Índice/estado do porte usam comandos novos no Rust; qualquer fake externo
  que só conheça `casca_estudo_ler/gravar` precisa tratar
  `casca_atividade_loja_*` (os testes do repositório foram atualizados com o
  fake comum `tests/apoio-loja-atividades-fake.mjs`).
- O `activities.json` pode conter dados antigos do porte; eles ficam
  preservados no disco, mas não são mais lidos nem migrados.

## Correção 17/12 (Duet 12:22)

Worktree `/Volumes/Hd 1tb/summa-slices/fix-paleta-2`, branch
`t3/atividades-loja-fiel` (HEAD de partida `07fcd51a`). Sem subagentes, sem
`git stash`, sem push, sem trailer, sem mudar config do T3, sem build, sem
app/fiel rodando, sem dados reais. `casca-real/src` intocado; Rust intocado
(não houve `cargo test`). Logs em
`/private/var/folders/fm/lz1skly97bd4xw55p7hr9ytr0000gn/T/opencode/`.

### As 3 citações fiéis (1.5.3)

1. **Documento ausente/sem spec** — `desk/activity-store.cjs:437-446`:
   `read` lança `ActivityStoreError('CORRUPT', uiMsg('err.activity.docMissing',
   {id, version}))` quando o arquivo `docs/<id>-v<versao>.json` não existe
   (`:442`), `docMismatch` quando o hash do doc difere do índice (`:444`) e
   devolve `spec: normalizeSpec(doc.spec)` (`:445`); `normalizeSpec` não-objeto
   é `BAD_SPEC` `err.activity.field` (`:116-117`). Só depois o host
   `desk/activity-host.cjs:169-174` chama `runtime.remember` e lança
   `err.activity.documentInvalid` se o `specHash(spec)` não bater com
   `item.hash` (`:171-172`; `desk/activity-runtime.cjs:49-66`).
2. **Prévias/rascunhos** — `desk/activity-preview-drafts.cjs:22-30,70-120`:
   `DRAFT_TTL_MS = 30 * 60 * 1000` (`:22`), `MAX_DRAFTS = 32` (`:23`), id
   `prv-[a-z0-9]{8,24}` gerado como `prv-` + 12 hex (`:24,103-105`), poda de
   vencidos e do mais antigo acima de 32 (`:77-80`), escopo pela conversa e
   expiração na leitura (`:85-95`), conteúdo separado dos textos
   (`:25,30,39-53`). Conflito da ponte:
   `desk/activity-bridge.cjs:140-153` (`hasContent` `:140-142`,
   `assertActivityArgsFit` `:146-153`, `err.activity.previewConflict` em
   `:149`; texto em `desk/src/locales/pt-BR.json:651` e `en.json:651`). O host
   resolve o rascunho e mescla só o conteúdo (`desk/activity-preview.cjs:315-322`;
   `desk/activity-host.cjs:57-64`), e `publishPreview`/`publishPreviewResult`
   usam `draftFor`/`draftSpec` e o id sintético `previa:<previaId>`
   (`desk/activity-host.cjs:141-148,152-166`).
3. **`activityStateGet`** — `desk/activity-store.cjs:533-542`: `stateGet`
   devolve `{item: {...item}, state, updatedAt}` (overlay ou `state.json`;
   `state: null, updatedAt: 0` sem entrada). O host devolve o resultado do
   store direto (`desk/activity-host.cjs:175`). O renderer da 1.5.3 lê
   `result.state` (`desk/src/activity.mjs:281-284`; contrato documentado em
   `:11`), então o triplo fiel mantém o renderer funcionando.

### O que mudou

- **Documento ausente/sem spec** (`casca-real/cartao-atividades-shim.mjs`):
  `lerAtividadeDaLoja` agora lança `CORRUPT` `err.activity.docMissing` quando
  o doc não existe (`activity-store.cjs:442`) e `BAD_SPEC`
  `err.activity.field` (`spec` recebeu …; esperado `object`) quando
  `doc.spec` não é objeto (`:445,116-117`), nos dois idiomas; `docMismatch`
  continua em `:444`; `activityRead` segue com `remember` →
  `documentInvalid` só para spec com hash diferente do item
  (`activity-host.cjs:171-172`). `normalizarSpecAtividade` passou a dizer
  `object` como o `fieldError` fiel (`activity-store.cjs:117`).
- **Prévias** (`cartao-atividades-shim.mjs`, `previsao-shim.mjs`,
  `shim-boot.mjs`):
  - Novo `criarRascunhosPreviaAtividade` (exportado) com TTL 30 min, teto 32,
    escopo pela conversa, id `prv-`+12 hex, `remember`/`resolve`/`draftSpec`
    (cópia; conteúdo separado dos textos) e `registrar` (costura do porte para
    sementes/medidor). Substitui o `Map` sem TTL/teto do cartão.
  - `previsao-shim` deixou de ter o `Map` próprio `previas`/`specDaPrevia`
    (sem TTL/teto); `shim-boot` compartilha os rascunhos entre o medidor e o
    cartão, registra a prévia medida no escopo da conversa
    (`activity-preview.cjs:268`) e publica o resultado por
    `publicarResultadoPreviaAtividade` (`activity-host.cjs:152-166`).
  - `publicarAtividadeDaPonte` recusa `previaId` + html/css/js com
    `err.activity.previewConflict` (`activity-bridge.cjs:140-153`) nos dois
    idiomas; com `previaId` sem conteúdo, resolve o rascunho no escopo da
    conversa e mescla o conteúdo guardado (`activity-preview.cjs:315-322`),
    recusando vencido/outra conversa com `previewMissing`.
  - `activityPublishPreview` com `previaId` usa `draftSpec` e o id
    `previa:<previaId>` (`activity-host.cjs:141-148`); sem `previaId` mantém o
    caminho de spec direto que o renderer/testes do porte já usavam.
  - `shim-boot` em `activity-publish` com `previaId` manda os textos crus +
    `previaId` (sem pescar o conteúdo do medidor), deixando o conflito e a
    resolução do rascunho iguais à ponte fiel.
  - Textos novos no catálogo local: `err.activity.previewConflict`
    (`locales/pt-BR.json:651`, `en.json:651`).
- **`activityStateGet`**: devolve `{item, state, updatedAt}` no caminho normal
  e no legado (item leve), como `activity-store.cjs:533-542`; o renderer
  (`casca-real/src/activity.mjs`, intocado) segue lendo `result.state`.
- **`casca.html`**: regenerado 2× pelo gerador oficial; CSP/`casca.html`
  atualizados. `activities.json` antigo continua intocado e não é lido,
  migrado nem apagado.

### Testes (vermelho → verde)

- **Vermelho** (`atividades-loja-correcao-vermelho.log`, 17/12): `node --test
  tests/casca-atividades-loja-fiel.test.mjs
  tests/casca-peca-guarda-revisao-fiel.test.mjs` exit 1; `ℹ tests 18`, `ℹ pass
  12`, `ℹ fail 6`: `activityStateGet` sem `item/updatedAt`, `docMissing` real
  virando `documentInvalid`, prévia válida sem resolução do rascunho,
  rascunhos fiéis ausentes, `previewConflict` não recusado e revisão por
  `previaId` sem conteúdo no rascunho.
- **Verde** (`atividades-loja-correcao-verde.log`, 17/12): exit 0; `ℹ tests
  18`, `ℹ pass 18`, `ℹ fail 0`, `ℹ skipped 0`, `duration_ms 1703.685291`.
- **Verde relacionados** (`atividades-loja-correcao-relacionados.log`): 154
  testes (loja, estudo, peça/guarda/inspeção, impressão B11, fatia12, leitor,
  R9) exit 0; `pass 153`, `fail 0`, `skipped 1`.
- Testes existentes alterados com citação fiel:
  `tests/casca-peca-guarda-revisao-fiel.test.mjs` (revisão por `previaId` via
  ponte com textos da chamada + conteúdo do rascunho,
  `activity-host.cjs:57-64,120-129`; `activity-preview.cjs:315-322`) e
  `tests/casca-atividades-loja-fiel.test.mjs` (novos casos e ajustes citando
  `activity-store.cjs:442,444,445,533-542`; `activity-bridge.cjs:140-153`;
  `activity-preview-drafts.cjs:22-30,70-120`; `activity-host.cjs:57-64,141-148,
  152-166,171-172,175`; `activity-preview.cjs:315-322`;
  `desk/src/activity.mjs:281-284`).

### Gates

- **Gerador 2×** (`atividades-loja-correcao-gerador1.log`,
  `...-gerador2.log`): 1ª `gerar-shim-casca: CSP
  sha256-qmcxJVmr9OHnG+t6Luh2UFLe2J7f8vhkHPStVwmxf/M= ->
  sha256-MdQQWUgwJsDPCKvtj9uHDKW9ckcSzit1Fgtv7rJ62Xo= (3 ocorrências)`;
  2ª `gerar-shim-casca: shim inalterado
  (sha256-MdQQWUgwJsDPCKvtj9uHDKW9ckcSzit1Fgtv7rJ62Xo=)`. `casca.html`
  commitado.
- **`npm test`** (`atividades-loja-correcao-npm-test.log`): exit 0; `ℹ tests
  1130`, `ℹ suites 9`, `ℹ pass 1127`, `ℹ fail 0`, `ℹ cancelled 0`, `ℹ skipped
  3`, `ℹ todo 0`, `duration_ms 47698.686125`.
- **`npm run check`** (`atividades-loja-correcao-check.log`): exit 0;
  `check: sintaxe ok em 423 arquivos.`
- **`npm run verify:fidelidade`** (`atividades-loja-correcao-fidelidade.log`):
  exit 0; `verify:fidelidade: ok — 673 arquivos conferem com desk/src v1.5.3
  (nenhum byte divergiu).`
- **`cargo test`**: não rodado; nenhum arquivo Rust foi alterado nesta
  correção.
- **`git diff --check`**: exit 0.

### Lacunas / observações desta correção

- `RASCUNHO_PREVIA_CAMPOS_CONTEUDO` inclui `peca` além da lista literal de
  `activity-preview-drafts.cjs:25` porque o `previewSpec` fiel carrega
  `peca: raw.peca` (`activity-preview.cjs:70`) e a prévia de peça do porte
  (`casca-peca-inspecao-fiel.test.mjs:234-246`) precisa do kit para publicar;
  o `contentOf` fiel, lido ao pé da letra, descartaria `peca`. Registrado como
  diferença consciente para não quebrar a prévia de peça.
- `activityPublishPreview` sem `previaId` continua aceitando `spec` direto
  (compatibilidade com o caminho de peça/renderer do porte; o `preload` fiel
  exige `previaId`, `preload.cjs:51-56`). Com `previaId`, segue o `draftSpec`
  fiel.
- `activityStateSave` continua devolvendo `{ok: true}` (o store fiel devolve
  `{saved: true, updatedAt}` em `activity-store.cjs:559-566`); o pedido do Duet
  era só `activityStateGet`/formato do renderer, então não foi alterado.
- Sem app, build ou fiel rodando por regra; a prova é o shim real em Node com
  invoke/Rust em memória nos testes e os testes unitários dos rascunhos. O
  bloco embutido de `casca.html` foi verificado pelo gerador e pelo `check`,
  não executado numa WebView real.
- O item legado de `activityStateGet` devolve `item: itemLeve(legado)` (fusão
  só em memória do porte; item pode carregar `scopeRef: ''` do leitor legado);
  o renderer lê apenas `result.state`.

## Residual 17/12

Worktree `/Volumes/Hd 1tb/summa-slices/fix-paleta-2`, branch
`t3/atividades-loja-fiel` (HEAD de partida `f66e45a3`). Sem subagentes, sem
`git stash`, sem push, sem trailer, sem mudar config do T3, sem build, sem
app/fiel rodando, sem dados reais. Fiel só leitura em `~/Developer/summa/desk`.
`casca-real/src`/`scripts/semente-*`/`scripts/estado-travado/`/`testes-janela/`
intocados; `node_modules` intocado. Rust intocado (não houve `cargo test`). Logs
em `/private/var/folders/fm/lz1skly97bd4xw55p7hr9ytr0000gn/T/opencode/`.

### As 3 citações fiéis (1.5.3)

1. **`activityStateSave` devolve `{saved, updatedAt}`** —
   `desk/activity-store.cjs:546-568`: `stateSave` usa
   `const stamp = Number(updatedAt) || Date.now()` (`:555`), grava
   `{state: clean, updatedAt: stamp}` (`:556`) e devolve
   `{saved: true, updatedAt: stamp}` (`:566`). O host passa o retorno do store
   direto (`desk/activity-host.cjs:176-181`). No renderer fiel o único caller é
   `desk/src/activity-frame.mjs:107-113`: `Promise.resolve(...).then(() =>
   finish(false)).catch(() => finish(true))` — ele **não lê** campos do retorno,
   só sucesso/falha; o contrato documentado em `desk/src/activity.mjs:11-12`
   lista `activityStateSave({id,version,hash,scopeRef,state})` sem formato de
   retorno. O porte agora devolve `{saved: true, updatedAt: carimbo}` com o
   mesmo `carimbo` persistido em `state.json` (`casca-real/cartao-atividades-shim.mjs:1083-1091`).
2. **`activityPublishPreview` exige `previaId` e só publica o rascunho** —
   `desk/preload.cjs:51-56` (`previewArgs`): lê `raw.previaId` como string de
   até 80, exige `/^prv-[a-z0-9]{8,24}$/` (erro `err.preload.preview`) e devolve
   só `{previaId, scopeRef}` (descarta `spec`/`html`/`css`/`js`).
   `desk/activity-host.cjs:141-148` (`publishPreview`): `requireScope` →
   `draftFor(captured, previaId)` → `previewMissing` se não houver rascunho →
   `publish(captured, {...spec, previaId}, {toolCallId: previa:<previaId>})`.
   O único caller fiel no renderer é
   `desk/src/chat/chat-preview-fallback.mjs:77` com `{scopeRef, previaId}`.
   No porte, `activityPublishPreview` deixou de aceitar `spec` direto:
   `previaId` é obrigatório, resolve só `rascunhosPrevia.draftSpec` no escopo
   da conversa e publica com `previa:${previaId}`
   (`casca-real/cartao-atividades-shim.mjs:1300-1324`); sem `previaId` (ou
   ausente o rascunho) lança `err.activity.previewMissing` com o recebido
   (`""` quando ausente), como o host em `:143-146`. O caller do renderer do
   porte (`casca-real/src/chat/chat-preview-fallback.mjs:77`) já era fiel.
3. **Rascunho de prévia não guarda `peca`; a peça chega ao kit pelo spec
   direto** — `desk/activity-preview-drafts.cjs:25` define
   `CONTENT_FIELDS = ['html', 'css', 'js', 'katex', 'kind', 'charts']`;
   `contentOf` (`:39-45`) copia só essa lista e `textsOf` (`:47-53`) só os
   textos; `resolve`/`draftSpec` (`:114-119`) devolvem conteúdo+textos. `peca`
   entra no spec normalizado pelo `previewSpec` (`desk/activity-preview.cjs:67-81`,
   `peca: raw.peca` em `:79`), usado por `preview` (`:243`), `inspectPiece`
   (`:176`) e `measure` (`:285`); `normalizeSpec` preserva `peca`
   (`desk/activity-store.cjs:126`) e o construtor do documento consome
   `clean.peca` para montar corpo/CSS/CSP do roteiro
   (`desk/activity-document.cjs:66-97`). A publicação de peça também é spec
   direto: `criar_peca` (`desk/src/extensions/summa-mcp/tools.mjs:116-121`;
   `desk/src/extensions/mesa-activity/client.mjs:36-39`) vai para a rota
   `/peca` (`desk/activity-bridge.cjs:216,320`), `pickPiecePayload` normaliza
   com `peca: raw` (`desk/activity-piece.cjs:16-26`) e o host publica com
   `resolved?.peca` chamando `checkPiece` e `measure`
   (`desk/activity-host.cjs:105-137`); `contentFor`/`resolveDraft` sem
   `previaId` devolvem o spec intacto (`desk/activity-preview.cjs:314-316`).

### O que mudou

- **`casca-real/cartao-atividades-shim.mjs`**:
  - `RASCUNHO_PREVIA_CAMPOS_CONTEUDO` voltou à lista literal fiel
    `['html','css','js','katex','kind','charts']` (sem `peca`), com comentário
    citando o caminho fiel do spec direto ao kit (`:96-102`).
  - `activityStateSave` persiste e devolve `{saved: true, updatedAt: carimbo}`
    (`:1083-1091`), igual a `desk/activity-store.cjs:546-568,566`.
  - `activityPublishPreview` exige `previaId`, não lê `spec.previaId` nem
    aceita `spec` direto, resolve `draftSpec` no escopo da conversa e recusa
    ausência com `previewMissing` (`:1300-1324`), como
    `desk/preload.cjs:51-56` + `desk/activity-host.cjs:141-148`.
- **`casca-real/shim-boot.mjs`**: em `obterMedidorPrevia` (`:3233-3260`),
  `montarDocumento`/`montarDocumentoEstatico` passam `corpoPeca`, `cssPeca` e
  `idioma` a `montarDocumentoAtividade`, para o `spec.peca` normalizado chegar
  ao kit na medição oculta como o `previewSpec` fiel
  (`desk/activity-preview.cjs:67-81`; `desk/activity-document.cjs:66-97`).
- **Callers de `activityPublishPreview` e de prévia de peça**:
  - Renderer: `casca-real/src/chat/chat-preview-fallback.mjs:77` já passa
    `{scopeRef, previaId}`; o teste `tests/casca-navegacao-escopo-fiel.test.mjs:184,192`
    passou a usar o rascunho padrão semeado `previaId: 'prv-contadorb7'`.
  - **Callers de peça relatados com arquivo:linha**:
    `tests/casca-b11-fatia12.test.mjs` (antes em `:153` chamava
    `cartao.activityPublishPreview({scopeRef, spec: payload.spec, toolCallId})`;
    agora `:154-157` usa `publicarAtividadeDaPonte`) e
    `tests/casca-b11-r9-quadro.test.mjs` (antes em `:126` o helper
    `publicarPecaDaMateria` chamava
    `cartao.metodos.activityPublishPreview({scopeRef, spec: specPecaQuadroR9(), toolCallId})`;
    agora `:126-130` usa `publicarAtividadeDaPonte`).
    Eles **não têm equivalente como chamada de `activityPublishPreview` na
    1.5.3**: o fiel não publica peça por esse canal nem por rascunho de prévia
    (`desk/preload.cjs:51-56`; `desk/activity-host.cjs:141-148`;
    `desk/activity-preview-drafts.cjs:25`). O equivalente fiel de publicar peça
    é o spec direto de `criar_peca` → `/peca`
    (`desk/src/extensions/summa-mcp/tools.mjs:116-121`;
    `desk/src/extensions/mesa-activity/client.mjs:36-39`;
    `desk/activity-bridge.cjs:216,320`; `desk/activity-piece.cjs:16-26`;
    `desk/activity-host.cjs:105-137`), que o porte já tinha em
    `publicarAtividadeDaPonte` (`tests/casca-b11-fatia12.test.mjs:154-157`,
    `tests/casca-b11-r9-quadro.test.mjs:126-130`; equivalente ao `piece-publish`
    de `casca-real/shim-boot.mjs:3562-3581`). Os dois testes foram para esse
    caminho direto, sem inventar rascunho de peça.
  - `tests/casca-peca-inspecao-fiel.test.mjs:229-256` contava com o rascunho
    carregando `peca` (`previews: [{previaId, spec: pecaDe(...)}]` + publish por
    `previaId`); agora afirma o fiel: rascunho de prévia não carrega `peca`
    (`desk/activity-preview-drafts.cjs:25,39-45`), então publicar só o rascunho
    falha em `err.activity.specEmpty` (`desk/activity-store.cjs:133-135`) antes
    do `checkPiece`; a peça segue pelo spec direto (já testado no mesmo
    arquivo e na fatia 12/R9).
- **Testes novos/ajustados com citação fiel**:
  - `tests/casca-atividades-loja-fiel.test.mjs:142-147` verifica o retorno
    `{saved: true, updatedAt: 1000}` de `activityStateSave`
    (`desk/activity-store.cjs:546-568,566`; `desk/activity-host.cjs:176-181`;
    `desk/src/activity-frame.mjs:107-113`).
  - `tests/casca-atividades-loja-fiel.test.mjs:334-348` (novo) verifica que
    `activityPublishPreview` recusa `spec` direto sem `previaId` com
    `previewMissing` e nada grava, e que o `previaId` válido publica o
    conteúdo do rascunho com `toolCallId` `previa:<id>`
    (`desk/preload.cjs:51-56`; `desk/activity-host.cjs:141-148`;
    `desk/activity-preview.cjs:315-322`).
  - `tests/casca-atividades-loja-fiel.test.mjs:350-363` inclui `peca` no spec
    do rascunho e afirma que `resolve`/`draftSpec` devolvem só os seis campos
    do `contentOf` fiel (`desk/activity-preview-drafts.cjs:25,39-45,114-116`),
    citando o caminho direto ao kit (`desk/activity-preview.cjs:67-81`;
    `desk/activity-document.cjs:66-97`).
  - `tests/casca-peca-inspecao-fiel.test.mjs:229-256` afirma que o rascunho
    de prévia não entrega `peca` ao `checkPiece`
    (`desk/activity-preview-drafts.cjs:25`; `desk/activity-store.cjs:133-135`;
    `desk/activity-piece.cjs:16-26`; `desk/activity-bridge.cjs:320`).

### Vermelho → verde

- **Vermelho** (`atividades-loja-residual-vermelho.log`): `node --test
  tests/casca-atividades-loja-fiel.test.mjs
  tests/casca-peca-inspecao-fiel.test.mjs tests/casca-b11-fatia12.test.mjs
  tests/casca-b11-r9-quadro.test.mjs tests/casca-navegacao-escopo-fiel.test.mjs`
  exit 1; `ℹ tests 49`, `ℹ pass 45`, `ℹ fail 4`. Falhas reais:
  `activityStateSave` devolveu `{ok:true}` em vez de
  `{saved:true,updatedAt:1000}`; `activityPublishPreview` aceitou `spec` direto
  sem `previaId` e publicou; `resolve` do rascunho devolveu `peca` extra; e a
  prévia semeada com peça publicou chamando `checkPiece` em vez de recusar.
- **Verde** (`atividades-loja-residual-verde.log`): exit 0; `ℹ tests 49`,
  `ℹ pass 49`, `ℹ fail 0`, `ℹ cancelled 0`, `ℹ skipped 0`, `ℹ todo 0`,
  `duration_ms 3241.190459`.

### Gates

- **Gerador 2×** (`atividades-loja-residual-gerador1.log`,
  `...-gerador2.log`): 1ª exit 0, `gerar-shim-casca: CSP
  sha256-MdQQWUgwJsDPCKvtj9uHDKW9ckcSzit1Fgtv7rJ62Xo= ->
  sha256-fcw2JUnn0+5t7qQ+3fhMkR/dHWDtO/b0V8UMjNdE8ow= (3 ocorrências)`; 2ª exit
  0, `gerar-shim-casca: shim inalterado
  (sha256-fcw2JUnn0+5t7qQ+3fhMkR/dHWDtO/b0V8UMjNdE8ow=)`. `casca.html`
  regenerado e commitado.
- **`npm test`** (`atividades-loja-residual-npm-test.log`): exit 0; `ℹ tests
  1131`, `ℹ suites 9`, `ℹ pass 1128`, `ℹ fail 0`, `ℹ cancelled 0`, `ℹ skipped
  3`, `ℹ todo 0`, `duration_ms 46856.6725`.
- **`npm run check`** (`atividades-loja-residual-check.log`): exit 0;
  `check: sintaxe ok em 423 arquivos.`
- **`npm run verify:fidelidade`** (`atividades-loja-residual-fidelidade.log`):
  exit 0; `verify:fidelidade: ok — 673 arquivos conferem com desk/src v1.5.3
  (nenhum byte divergiu).`
- **`cargo test`**: não rodado; nenhum arquivo Rust foi alterado.
- **`git diff --check`**: exit 0.

### Lacunas / observações desta rodada

- Sem app, build, WebKit real ou fiel rodando por regra; a prova é o shim real
  em Node com invoke/medidor falsos nos testes e o bloco embutido de
  `casca.html` conferido pelo gerador/`check` (não executado numa WebView
  real). A fiação nova de `corpoPeca`/`cssPeca` no medidor oculto
  (`shim-boot.mjs:3236-3260`) é o equivalente estrutural do `previewSpec` fiel,
  mas não foi exercitada com DOM/WebKit real (o medidor falso dos testes
  substitui `montarDocumento`).
- `activityPublishPreview` sem `previaId` responde `err.activity.previewMissing`
  com recebido `""` (comportamento do host `desk/activity-host.cjs:143-146`);
  o preload fiel cortaria antes com `err.preload.preview` ("Prévia inválida.").
  Como no porte a validação do preload e o host moram no mesmo shim, mantive
  `err.activity.previewIdInvalid` para `previaId` malformado (texto já usado
  pela correção anterior) e `previewMissing` para ausente/vencido.
- Os testes de peça do porte não usam mais `activityPublishPreview` nem
  rascunho de prévia com `peca`; usam o spec direto (`publicarAtividadeDaPonte`
  / rota `/peca` da 1.5.3). O caminho de peça de produção já era o
  `piece-publish` direto (`casca-real/shim-boot.mjs:3562-3581`), sem chamada a
  `activityPublishPreview`.
- `activityStateSave` agora devolve o objeto fiel, mas o renderer fiel não lê
  seus campos (só resolve/rejeita, `desk/src/activity-frame.mjs:107-113`); não
  há outro consumidor do retorno em `desk/src`.
