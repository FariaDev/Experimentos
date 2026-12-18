# RESULTADO — descritor do side chat em arquivo próprio como a fiel (descritor-lateral-fiel)

Data: 17/12/2026. Worktree `/Volumes/Hd 1tb/summa-slices/descritor-lateral-fiel`, branch
`t3/descritor-lateral-fiel`, base `t3/descritor-conversa-fiel` `7907f561`. Pedido integral em
`/Volumes/Hd 1tb/summa-slices/orq5/pedido-descritor-lateral-fiel.md`. Fiel só leitura em
`~/Developer/summa/desk`; sem dados reais do Lucas; sem rede real; sem subagentes, sem stash,
sem push, sem trailer. `ESTADO.md`, `PARIDADE.md`, `casca-real/src`, `casca-real/estado-shim.mjs`,
`scripts/semente-estado-travado.mjs` e `scripts/guarda-sementes*` não foram tocados;
`casca.html` só pelo gerador (2×).

## 1. Mapa da fiel (arquivo:linha)

### Onde nasce e onde é gravado o descritor nativo do side chat

- **Lugar:** `<runtime>/conversations/opencode-<uuid>.json` (`src/agents/conversations.cjs:90-92`
  `conversationsDir`, `:94-100` `descriptorName`/`descriptorPath`, `:235-236`
  `fs.mkdirSync(dir,{recursive:true})`). `runtime` é a pasta de runtime do app
  (`config.runtimePath` ou `<Mesa de Estudos>/runtime`); na migração do porte o conteúdo do runtime
  vira a raiz de `Summa Nativo/` (`src-tauri/src/migracao_coleta.rs:58-68` `mapear_relativo_runtime`),
  por isso o mesmo lugar no porte é `<dirCasca>/conversations/opencode-<uuid>.json`.
- **Quem cria:** `createNativeConversation` (`conversations.cjs:230-266`), chamado pelo lateral em
  `sidechat-manager.cjs:434-455` `newDescriptor` (`:451`, com `courseId`, `engine` e o `model` da
  principal quando houver; sem `effort` no caminho do lateral). `id = crypto.randomUUID()`
  (`conversations.cjs:240`) é o UUID local e o nome do arquivo; `nativeSessionId` nasce `null`
  para `opencode` (`:246`, o `ses_` vem do servidor depois — `native-identity.cjs`).
- **Formato exato (criação):** `JSON.stringify(descriptor)` (`:257`), sem newline final, UTF-8,
  campos nesta ordem (`:243-256`): `schemaVersion: 1`, `engine: 'opencode'`, `id: '<uuid>'`,
  `nativeSessionId: null`, `nativeEstablished: false`, `courseId` (string cortada em 400),
  `started` (epoch ms), `preview: ''`; opcionais no fim: `model` (cortado em 400, quando a
  principal tem modelo), `effort`, `importedTranscript`, `origin`, `handoff`.
- **Permissões e atomicidade:** cria `tmp` vizinho `${file}.tmp-${process.pid}-${4 bytes hex}`
  (`:258`), `fs.writeFileSync(tmp, payload)` (`:259`) com modo padrão `0666 & umask` (0644 no
  ambiente), publica com link exclusivo e fallback `wx` (`publishExclusive`, `:214-227`), apaga o
  tmp (`:260-265`) e devolve o caminho absoluto do arquivo (`:261`). Atualizações posteriores usam
  `writeJsonAtomic` (`src/agents/conversation-turn.cjs:70-83`: tmp + rename, sem newline) via
  `updateNativeConversation` (`conversations.cjs:281-380`), que mescla só campos permitidos e
  mantém `nativeSessionId` imutável depois do primeiro `ses_`.
- **O que a fiel grava depois no nativo:** `nativeSessionId` no `onSessionId` do `connectSide`
  (`opencode-tutor-host.cjs:197`); `model`/`effort` em `onSelection`; `delivery` e
  `nativeEstablished` no sidecar `.turn` (`native-persistence.cjs:39-48`,
  `conversation-turn.cjs:171-195`) e no descritor ao gravar mensagens; `messages`, `preview`,
  `nativeTurns`, `turnMarks` (`native-persistence.cjs:50-72`).

### O que a entrada do lateral guarda além disso

- **Descritor lateral** (`runtime/sidechats/sc-<uuid>.json`, `sidechat-store.cjs:143-180`):
  `schemaVersion: 1`, `id: 'sc-<uuid>'`, `engine`, `courseId`, `mainSession`, `createdAt`,
  `updatedAt`, `draft`, `messages`, `delivery`, `context`, `contextDeliveredKey`, `session`
  (`null` no motor nativo) e o caminho do nativo — em memória `nativePath`, no disco `claude`
  (`descriptorFromDisk` `:169-173`, `descriptorForDisk` `:174-179`; `claude` é gravado por último).
  `newDescriptor` (`sidechat-manager.cjs:434-455`) monta esses campos e chama
  `saveDescriptor` (`sidechat-store.cjs:197-199`, `writeAtomic` JSON.stringify + tmp/rename sem
  newline). Não guarda `nativeSessionId`, `nativeId` nem `model`: isso mora no descritor nativo.
- **Leitura/retomada:** `createOpenCodeSideEngine` (`sidechat-engine.cjs:87-96`) chama
  `recoverNativeConversation` e `readNativeConversation` no `descriptor` nativo; `connectSide`
  (`opencode-tutor-host.cjs:178-200`) usa `record.nativeSessionId || ''` e
  `resume: record.nativeEstablished` (`:194`), prepara a pasta própria em `prepareSide`
  (`tutor-engine-host.cjs:249-253`: `runtime/opencode-workspaces/<record.id>`) e grava o `ses_`
  devolvido em `onSessionId` (`:197`). `storedMessages` (`sidechat-manager.cjs:312-329`) lê as
  mensagens do descritor nativo e tira o envelope de contexto; `storedModel` (`:331-336`) lê o
  `model` do nativo; `ensureChannel` (`:274-283`) recupera/lê o nativo; `hydrateNativeUncertainty`
  (`:347-364`) lê a entrega do nativo; o `prompt` grava o descritor lateral antes do motor
  (`:600-611`).

## 2. O que mudou no porte

- **Novo `casca-real/conversa-lateral.mjs`:** espelhos puros do formato fiel —
  `criarDescritorNativo` (campos/ordem da criação, `nativeSessionId: null`, `model` opcional),
  `validarDescritorNativo`/`analisarDescritorNativo` (schema e identidade do arquivo),
  `montarDescritorLateralFiel`/`lateralParaDisco`/`lateralDoDisco` (campos e ordem do lateral,
  `nativePath` ↔ `claude`), `previaDeMensagens` (`previewOf`) e `nativoDeLateralAntigo` (migração
  do descritor embutido do porte).
- **Novo Rust `src-tauri/src/conversas.rs`:** comandos `casca_conversa_ler` e
  `casca_conversa_gravar` (registrados em `src-tauri/src/lib.rs:1911-1912`) para
  `<dirCasca>/conversations/<nome>`; nome fechado `(opencode|claude)-<uuid minúsculo>.json`, recusa
  link simbólico e link para fora de `conversations/`, teto 13 MiB (`MAX_DESCRIPTOR_BYTES` fiel),
  JSON válido e escrita atômica (`gravar_atomico`, tmp + rename), devolvendo o caminho absoluto.
- **`casca-real/sidechat-shim.mjs`:**
  - lateral novo (`sidechatOpen`): cria o descritor nativo com `criarDescritorNativo` e grava via
    `casca_conversa_gravar`; a entrada em `sidechats.json` passa a ter só os campos do descritor
    lateral fiel, com `claude` = caminho absoluto do nativo (sem `nativeId`, `nativeSessionId`,
    `model`, `serverId` ou `registroId`);
  - o nativo é lido/gravado por `nativoDe`/`gravarNativo`/`sincronizarNativo`: `nativeSessionId`
    (o fake cunha `ses_side_N` no nativo), `model`, `messages`, `preview`, `delivery` e
    `nativeEstablished` moram lá; `payload`/prompt/modelo/SSE/permissão/abort/resposta leem o
    nativo; `nativeEstablished === true` faz o `GET` antes do `POST` idempotente, como
    `admitSession` fiel;
  - `garantirCanal` e o envio usam o `id` do descritor nativo para a pasta da conversa
    (`opencode-workspaces/<record.id>`), nunca `sc-`/`ses_`.
- **`casca-real/leitor-host.mjs`:** `retomadaLegada` expõe também `nativeEstablished`, `started` e
  `preview` do nativo legado; `nativosDeLaterais` tira do seletor de conversas principais os
  descritores nativos referenciados por laterais (loja própria `estudo/sidechats.json` ou
  `sidechats/` legado), como a fiel não os lista em `courseSessions`.
- **`scripts/gerar-shim-casca.mjs`:** embute `conversa-lateral.mjs` antes de `sidechat-shim.mjs`;
  `casca.html` regenerado pelo gerador (2 passagens, ver gates).
- **`scripts/provar-tauri-b11f5.mjs`:** a linha de intendência do lateral passa a ler `model` do
  descritor nativo (`claude`) em vez do descritor lateral.
- **Rust:** `src-tauri/src/conversas.rs` novo + registro em `lib.rs`; sem mudança de formato de
  `tutor-sessoes.json` (conversa principal segue na fatia anterior).

## 3. Migração e preservação da conversa

- **Lateral antigo do porte (descritor embutido):** ao carregar `sidechats.json`, entrada com
  `nativeId`/`nativeSessionId`/`serverId`/`registroId`/`model` (ou sem `claude`) migra uma vez:
  `nativeId` (ou `registroId`, ou UUID determinístico do `sc-` se faltarem) vira `id` do descritor
  nativo; `nativeSessionId` (ou `serverId`) vai para o nativo; `nativeEstablished` é preservado ou
  inferido de haver `ses_`; `model`, `messages`, `preview` e `delivery` vão para o nativo; a
  entrada lateral é reescrita só com os campos fiéis e `claude` apontando para
  `conversations/opencode-<uuid>.json`. A migração persiste nativo e loja uma vez; reler a loja já
  migrada não reescreve nenhum dos dois (idempotente) e as mensagens/contexto/rascunho continuam
  abrindo. Se a gravação do nativo falhar, a entrada antiga fica em memória e é retentada na
  próxima carga (não perde a conversa).
- **Lateral legado da fiel:** continua abrindo pelo leitor legado; na adoção retomável o porte cria
  (ou reusa, se já existir em `conversations/`) o descritor nativo próprio
  `conversations/opencode-<record.id>.json` com `nativeSessionId`, `nativeEstablished`, `model`,
  `messages` e `preview` do nativo legado, e grava a entrada lateral fiel. O mapa/arquivos legados
  (`legado:...`, `sidechats/` e `conversations/` legados) ficam byte a byte intactos; pi/claude
  legados seguem somente leitura.

## 4. Vermelho → verde

- **Vermelho (produto do base `7907f561` + teste novo `tests/casca-descritor-lateral-fiel.test.mjs`;
  produto salvo em `/tmp` e restaurado, sem stash):** `ℹ tests 3, pass 0, fail 3`, exit 1
  (`capturas-descritor-lateral-fiel/vermelho.txt`). Falhas: lateral novo não tinha entrada com os
  campos/ordem da fiel (apareciam `nativeId`, `nativeSessionId`, `legadoRaiz`, `model` etc.);
  migração do antigo não criava `conversations/opencode-<uuid>.json`; adoção legada não batia os
  campos fiéis.
- **Verde:** `ℹ tests 3, pass 3, fail 0`, exit 0 (`capturas-descritor-lateral-fiel/verde.txt`):
  lateral novo grava `conversations/opencode-<uuid>.json` igual ao `createNativeConversation` fiel
  (campos, ordem, sem newline, 0644, `nativeSessionId: null`, `nativeEstablished: false`), entrada
  só com os campos do lateral fiel, `ses_`/modelo/mensagens/prévia/entrega no nativo, pasta pelo
  `record.id`, seletor sem fantasma; lateral antigo do porte migra uma vez, idempotente, reabre e
  retoma com `GET` 404 → `POST` mesmo `ses_`; lateral legado da fiel abre, adota nativo próprio e
  mantém os arquivos legados byte a byte.

## 5. Gates

- Testes da fatia: `ℹ tests 3, pass 3, fail 0` (`capturas-descritor-lateral-fiel/verde.txt`).
- `npm test` inteiro em bash: `ℹ tests 1026, suites 9, pass 1023, fail 0, cancelled 0, skipped 3`,
  exit 0 (`capturas-descritor-lateral-fiel/npm-test.txt`).
- `npm run check`: `check: sintaxe ok em 398 arquivos.`, exit 0
  (`capturas-descritor-lateral-fiel/check.txt`).
- `npm run verify:fidelidade`: `verify:fidelidade: ok — 673 arquivos conferem com desk/src v1.5.3
  (nenhum byte divergiu).`, exit 0 (`capturas-descritor-lateral-fiel/fidelidade.txt`).
- Gerador 2×: `gerador-1.txt` trocou CSP
  `sha256-0KoC8HnUvxd5EY7SlB2q3zz2Ya6yWrnGQWic5IZWDHg=` →
  `sha256-G3OVh0pqwLTHDaMXNWQVP1thdNjQf/Apf9P8W+X9sXY=` (3 ocorrências); `gerador-2.txt`:
  `gerar-shim-casca: shim inalterado (sha256-G3OVh0pqwLTHDaMXNWQVP1thdNjQf/Apf9P8W+X9sXY=)`;
  `shasum -a 256 casca.html` = `719ef409059532bd780b8a4131649d33a38c354eebb5b41adc11001aeb959bed`.
- Rust pela trava (`CARGO_HOME=/Volumes/Hd 1tb/summa-slices/cargo-home`,
  `CARGO_TARGET_DIR=$HOME/Library/Caches/summa-nativo/target-tauri`,
  `../comum/pesado.sh cargo test --offline --release --manifest-path src-tauri/Cargo.toml --lib conversas`):
  `test result: ok. 3 passed; 0 failed; 0 ignored; 0 measured; 368 filtered out`, exit 0
  (`capturas-descritor-lateral-fiel/rust-test-conversas.txt`) — grava/lê no lugar e formato fiel,
  recusa nome fora do padrão/JSON inválido e recusa link simbólico para fora.
- Build `.app` pela trava (`CARGO_HOME=/Volumes/Hd 1tb/summa-slices/cargo-home`,
  `CARGO_TARGET_DIR=$HOME/Library/Caches/summa-nativo/target-tauri`,
  `../comum/pesado.sh ./node_modules/.bin/tauri build --config '{"bundle":{"macOS":{"signingIdentity":"Learning Canvas Code Signing"}}}' --bundles app`):
  exit 0, `Summa.app` **25.71 MiB**, assinado com "Learning Canvas Code Signing", prebuild
  `gerar-shim-casca: shim inalterado (sha256-G3OVh0pqwLTHDaMXNWQVP1thdNjQf/Apf9P8W+X9sXY=)`
  (`capturas-descritor-lateral-fiel/build-app.txt`); cópia temporária no SSD (`$TMPDIR`), md5 do
  binário `2cc61dfafd7289cfe11b46e93bb2d398` (`app-md5.txt`), apagada no fim.
- `npm run test:janela` com `SUMMA_TESTE_BIN` na cópia temporária do `.app` e `SUMMA_TESTE_SAIDA`
  em pasta temporária do SSD interno: **10/10 casos passaram em 60.1 s**, exit 0
  (`capturas-descritor-lateral-fiel/janela.log`), incluindo `boot-eventos (17.9 s)`,
  `casca-livre (7.5 s) … livre_px media=255 desvio=8` e `casca-curso (5.5 s) linhas casca=152 …
  desvio=12`; pastas temporárias do `.app` e da saída apagadas no fim; `casca.html` e
  `casca-real` finais; disco final em `/`: **35 GiB livres**.

## 6. Scripts de captura afetados pelo descritor (conversa principal e lateral)

- **Porte (lado que executa o shim e lê o descritor do lateral):**
  `scripts/provar-tauri-b11f5.mjs` (lê `estudo/sidechats.json`; atualizado para ler `model` do
  nativo em `claude`), `scripts/provar-tauri-b11f8.mjs` (lê `messages` em `sidechats.json`),
  `scripts/provar-tauri-b11r2.mjs` (log de `libraryChats`/`conversations`),
  `scripts/provar-tauri-b11f16-lateral.mjs` (título/janela solta do lateral),
  `scripts/provar-tauri-tutorreal.mjs` (sonda lateral/tutor real),
  `scripts/provar-opencode-real-copia.mjs`, `scripts/provar-tauri-opencode-estrutural.mjs` e
  `scripts/provar-tauri-opencode-catalogo.mjs` (cópia real do login/serve).
- **Fiel (criam/lem descritor nativo lateral via `createNativeConversation`/`sidechats/`):**
  `scripts/capturar-153-b11*.mjs`, `scripts/capturar-153-b3..b9.mjs`,
  `scripts/capturar-153-{tutormesa,tutorreal,opencode-estrutural,fullscreen,g4,cdp,
  fatia-janela,caderno-anotacoes}.mjs`, `scripts/capturar-fiel-153-opencode-rotulos.mjs`,
  `scripts/capturar-par-estatisticas-relogio.mjs`, `scripts/capturar-par-plano-checkbox.mjs`,
  `scripts/provar-fiel-opencode-{catalogo,real-copia}.mjs`, `scripts/provar-fiel-xournal-e2e.mjs`.
- **Rodados:** nenhum. Todos os scripts afetados listados acima lançam o app/fiel
  (`lancarAppIsolado`/`argumentosElectronIsolados`/`spawn`) e/ou fotografam janela
  (`screencapture`/`fotografarJanela`) ou usam a cópia real do OpenCode; não há sonda/despejo
  afetado que rode sem janela. Os que fotografam janela ficam para a orquestradora rodar sozinha.
- **Conferência sem janela desta fatia:** o teste comportamental
  `tests/casca-descritor-lateral-fiel.test.mjs` roda o shim real com base isolada temporária
  (`fs.mkdtempSync`), fake de servidor sem rede e FS real de `conversations/`; não abre app/fiel.

## 7. Lacunas e observações

- Scripts de captura que fotografam janela (portes e fiel) não foram rodados nesta fatia; os que
  dependem da cópia real do OpenCode/login também não (rede real proibida). Ficam listados para a
  orquestradora rodar sozinha.
- O descritor nativo do lateral agora mora em `<dirCasca>/conversations/opencode-<uuid>.json`, mas
  a loja lateral do porte continua sendo `estudo/sidechats.json` (índice + descritores no formato
  fiel, com `claude`), não `sidechats/sc-<uuid>.json` + `sidechats/index.json` arquivo por arquivo;
  isso não foi pedido nesta fatia (o problema apontado era o descritor nativo embutido).
- A conversa principal segue com `id`/`nativeSessionId` em `estudo/tutor-sessoes.json` (fatia
  anterior); esta fatia não mudou o armazenamento da principal.
- O porte espelha no nativo os campos que o shim controla (`nativeSessionId`, `model`, `messages`,
  `preview`, `delivery`, `nativeEstablished`); `nativeTurns`, `turnMarks`, `effort` e o sidecar
  `.turn` da fiel não são gravados pelo fake de serve do porte.
- O payload do lateral continua lendo `messages`/`delivery` do cache do descritor lateral (como
  antes, e como a fiel também persiste no descritor lateral); `model` e a sessão vêm do descritor
  nativo. As mensagens espelhadas no nativo carregam o envelope de contexto, e a prévia segue
  `previewOf` (primeira fala do aluno, cortada em 160).
- Adoção legada: se já existir `conversations/opencode-<uuid>.json` na pasta própria do porte, ele
  é reusado; na prova a base legada virtual fica separada da pasta própria, então o nativo próprio
  é criado e o legado permanece byte a byte intacto.
- Sem nova captura da fiel ou de `opencode serve` real; `test:janela` segue com serve fake
  (`SUMMA_NATIVO_SEM_REDE=1`).
