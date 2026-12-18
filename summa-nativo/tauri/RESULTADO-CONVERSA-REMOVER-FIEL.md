# RESULTADO — remover conversa leva os anexos e adoção legada grava `importedPrefixLength` (conversa-remover-fiel)

Data: 17/12/2026. Worktree `/Volumes/Hd 1tb/summa-slices/descritor-lateral-fiel`, branch
`t3/conversa-remover-fiel` (base `8aeae1ba`, `t3/turno-anexos-fiel`). Pedido integral em
`/Volumes/Hd 1tb/summa-slices/orq5/pedido-conversa-remover-fiel.md`. Fiel só leitura em
`~/Developer/summa/desk`; sem dados reais; sem abrir app/fiel; sem rede real; sem build; sem
subagentes, sem stash, sem push, sem trailer. `ESTADO.md`, `PARIDADE.md`, `casca-real/src`,
`scripts/semente-*`, `scripts/guarda-sementes*`, `scripts/estado-travado/` e `testes-janela/` não
foram tocados; `casca.html` só pelo gerador (2 passagens + confirmação). `node_modules` continua o
symlink da fase-1 (`package.json`/lock sem mudança).

## 1. Linhas da fiel (`~/Developer/summa/desk`, arquivo:linha)

### 1.1 `removeConversation` — o que apaga, em que ordem e erros

- **Função e reexportação:** `src/agents/conversation-attachments.cjs:274-296`
  `removeConversation(descriptor, {runtime})`; `src/agents/conversations.cjs:500`
  `removeNativeConversation: attachments.removeConversation`.
- **O que apaga:** (1) a pasta `runtime/conversations/attachments/<engine>-<uuid>/` DAQUELA
  conversa (`:280,281-285`); (2) o descritor `.../<engine>-<uuid>.json` (`:286-294`); (3) o sidecar
  `.../<engine>-<uuid>.json.turn` (`:287-293`, sufixo `TURN_METADATA_SUFFIX = '.turn'` em
  `src/agents/conversation-turn.cjs:30`, caminho `${file}${TURN_METADATA_SUFFIX}` em `:86`).
  Devolve `{descriptor: boolean, attachments: boolean}` (`:295`): `descriptor` só é `true` se o
  `unlinkSync` do descritor teve sucesso; `attachments` só é `true` se a pasta existia
  (`existsSync`, `:282-285`).
- **O que NÃO apaga:** não mexe no índice (`sidechats/index.json`/`index.json` de lateral), não
  apaga nem encerra sessão nativa (nenhuma chamada a `DELETE /api/session` ou `stop`), não apaga
  outra conversa nem anexos órfãos de outra pasta — só `rmSync` recursivo da pasta da conversa
  (`:282-285`, teste fiel `tests/conversation-attachments.test.mjs:157-172` com anexo órfão da
  segunda conversa preservado).
- **Validação de caminho/id:** `conversationsRoot(runtime)` valida `runtime` string(1..) e resolve
  `runtime/conversations` (`:62-65`); `:277-279` recusa descritor fora de
  `runtime/conversations/` com `invalidValue('descritor da conversa', path.basename(target),
  'caminho dentro de runtime/conversations')`; `conversationAttachmentsDir` (`:74-83`) usa
  `conversationIdOf` (`:53-59`, regex `DESCRIPTOR_NAME_RE` em `:33`
  `^(?:claude|opencode)-<uuid>\.json$`), recusando qualquer outro nome/`..`/separador com
  `invalidValue('id da conversa', name, '"claude-<uuid>.json" ou "opencode-<uuid>.json"')`, e ainda
  confere `path.relative(root, dir)` sem `..`/absoluto (`:78-81`).
- **Ordem e erros:** valida caminho/id antes de tocar o disco; se a pasta de anexos existe,
  `fs.rmSync(dir, {recursive: true, force: true})` vem ANTES do descritor (`:281-285`) — erro nessa
  remoção propaga e deixa descritor/sidecar como estavam; depois percorre `[target,
  `${target}.turn`]` (`:287`), ignora somente `ENOENT` no `unlinkSync` (`:291-293`) e relança
  qualquer outro erro. Descritor ausente com sidecar presente sai com `descriptor: false` e o
  sidecar removido; chamada repetida devolve `{descriptor: false, attachments: false}`.

### 1.2 Adoção legada de sidechat e `importedPrefixLength`

- **Lateral nativo usa `connectSide`:** `opencode-tutor-host.cjs:178-213`
  `connectSide` cria o `nativePersistence` (`:180`) e o `NativeService` (`:201-207`) só com
  `messages: record.messages || []`, `onMessages: persistence.onMessages` etc.; **não** passa
  `importedPrefixLength` (diferente da conversa principal em `:159-160`, que passa
  `importedPrefixLength: record.importedPrefixLength || 0`).
- **Valor e quando grava:** `src/agents/service.cjs:64,72` o construtor recebe
  `importedPrefixLength=0` e normaliza para `Number.isInteger(...) ?
  Math.max(0, Math.min(messages.length, importedPrefixLength)) : 0`; no `flush()` (`:265-269`)
  chama `onMessages(messages, {importedPrefixLength: this.importedPrefixLength})`. Em
  `src/agents/native-persistence.cjs:55-57` `onMessages` faz
  `conversations.updateNativeConversation(descriptor, {messages, importedPrefixLength:
  meta.importedPrefixLength, preview: previewOf(messages, preview)}, {runtime})`; em
  `src/agents/conversations.cjs:327-329` o campo é validado/gravado
  (`integer(0..MAX_MESSAGE_COUNT)`) e em `:331-342` `messages` roda `storeMessages` + ajuste do
  prefixo pelas mensagens cortadas. Ou seja: no lateral o primeiro `onMessages` grava
  `importedPrefixLength: 0` junto com `messages`/`preview`; `sidechat-manager.cjs:434-452`
  `newDescriptor` cria o nativo via `createNativeConversation` sem esse campo. A exceção é a
  conversa PRINCIPAL em `tutor-engine-host.cjs:232-235` `prepareNative`, que carimba
  `importedTranscript` e `importedPrefixLength = record.messages.length` ao retomar opencode não
  estabelecido com mensagens; `prepareOpenCodeSide` (`:257-260`) não usa `prepareNative`.
- **No porte:** a adoção legada (`sidechat-shim.mjs` `adotarLateralLegado`, criação do nativo
  quando ele ainda não existe, e `normalizarDescritorLateralLegado`, migração do descritor
  antigo do porte) criava o descritor nativo com `messages` mas sem `importedPrefixLength`; só o
  `sincronizarNativo` (`:440`) gravaria `0` no próximo sync de turno. Agora grava
  `importedPrefixLength: 0` já no primeiro arquivo, igual ao primeiro `onMessages` fiel do
  lateral. A adoção que lê um nativo legado já existente no mesmo arquivo continua sem reescrever
  nada (arquivo legado byte a byte intacto).

## 2. O que mudou no porte

- **`casca-real/anexos-conversa.mjs` (+21):** novo `removerConversaNativa(invoke, idOuNome)`
  (`:198-217`), espelho de `removeConversation`: aceita UUID (vira `opencode-<uuid>.json`, como
  `nomeDeConversaNativa`) ou nome gerenciado `(opencode|claude)-<uuid>.json`; nome fora desse
  formato/`..`/separador é recusado antes do comando com `conversa nativa: recebido
  <valor>; esperado UUID ou (opencode|claude)-<uuid>.json.`; invoca
  `casca_conversa_remover` com `{nome}` e devolve `{descriptor, attachments}`.
- **`casca-real/loja-conversa.mjs` (2 linhas alteradas, 499 linhas):** passa a importar e
  reexportar `removerConversaNativa` (`:11-12`), como `conversations.cjs:500` reexporta a remoção
  de `conversation-attachments`. Continua abaixo de 500 linhas.
- **`src-tauri/src/anexos_conversa.rs` (+177) e `src-tauri/src/lib.rs` (+1):** novo
  `ConversaRemovida {descriptor, attachments}` (`:121-126`), `remover_conversa(dir, nome)`
  (`:133-209`) e comando `casca_conversa_remover(nome)` (`:213-217`), registrado em `lib.rs:1917`.
  Valida nome `<engine>-<uuid>.json` com recebido/esperado; exige que `conversations/` exista
  como o diretório real canônico de `<dir>/conversations`; a pasta de anexos só sai se
  `symlink_metadata` mostrar diretório regular (não link/arquivo), canônico igual a
  `<conversations real>/attachments/<id>`, na ordem fiel (anexos → descritor → `.turn`), ignorando
  `ENOENT` e devolvendo os booleanos. Erros de caminho/link e de remoção trazem nome/caminho
  recebido e o esperado.
- **`casca-real/sidechat-shim.mjs` (+10/-4):** `normalizarDescritorLateralLegado` (`:349-352`) e
  a criação do nativo em `adotarLateralLegado` (`:541-544`) gravam `importedPrefixLength: 0` antes
  de `messages` (ordem de chaves do patch fiel) quando há mensagens; `sincronizarNativo` segue
  igual.
- **`casca.html`:** regenerado pelo gerador.
- **Testes:** novo `tests/casca-conversa-remover-fiel.test.mjs` (3 testes comportamentais em
  diretório temporário apagado no fim): (1) remover a conversa apaga descritor, sidecar `.turn` e
  anexos alvo, preserva outra conversa/anexo órfão/sentinela fora de `conversations/`, devolve
  `{true,true}` e depois `{false,false}`; (2) remoção parcial (só anexos → `{false,true}`; só
  `.turn` → `{false,false}` e o sidecar sai) e nome gerenciado aceito; (3) id malicioso/fora do
  formato (`../escape.json`, `../../escape.json`, `opencode-../escape.json`, `.turn`, caminho com
  `/`, caminho absoluto, vazio) recusado com o valor recebido e o formato esperado, sem chamar o
  comando nem tocar o disco. Asserções de `importedPrefixLength === 0` no primeiro nativo foram
  acrescentadas em `tests/casca-loja-conversas-fiel.test.mjs:239,290` (migração do porte antigo e
  adoção legada) e `tests/casca-retomada-sidechat-legado.test.mjs:281` (adoção no boot real).
  Testes Rust novos em `anexos_conversa.rs:310-387`: remoção total só da conversa, parcial,
  recusa de nome malicioso com valor, e recusa de link de anexos para fora sem apagar anexos
  externos nem o descritor.

## 3. Vermelho → verde

- **Vermelho (base `8aeae1ba` + testes novos, produto intacto;
  `capturas-conversa-remover-fiel/vermelho.txt`):** `node --test
  tests/casca-conversa-remover-fiel.test.mjs tests/casca-loja-conversas-fiel.test.mjs
  tests/casca-retomada-sidechat-legado.test.mjs` → `ℹ tests 15`, `ℹ pass 9`, `ℹ fail 6`, exit 1:
  os 3 testes novos falharam com `TypeError: removerConversaNativa is not a function`, e os 3
  testes de adoção/migração falharam com `undefined !== 0` em `importedPrefixLength`.
- **Verde (produto implementado; `capturas-conversa-remover-fiel/verde.txt`):** mesmo comando →
  `ℹ tests 15`, `ℹ pass 15`, `ℹ fail 0`, exit 0.
- **Verde Rust (`capturas-conversa-remover-fiel/cargo-test.txt`):** `cargo test --manifest-path
  src-tauri/Cargo.toml anexos_conversa` pela trava `../comum/pesado.sh` com
  `CARGO_HOME="/Volumes/Hd 1tb/summa-slices/cargo-home"`,
  `CARGO_TARGET_DIR="$HOME/Library/Caches/summa-nativo/target-tauri"` e
  `CARGO_PROFILE_DEV_DEBUG=line-tables-only` → `running 7 tests` (`ok` nos 4 novos de remoção +
  3 antigos de anexo), `test result: ok. 7 passed; 0 failed; 0 ignored; 0 measured; 377 filtered
  out; finished in 0.01s`, `running 0 tests` no binário, exit 0.

## 4. Gates

- `npm test` inteiro em bash (`capturas-conversa-remover-fiel/npm-test.txt`): `ℹ tests 1066`,
  `ℹ suites 9`, `ℹ pass 1063`, `ℹ fail 0`, `ℹ cancelled 0`, `ℹ skipped 3`,
  `duration_ms 45506.240792`, exit 0.
- `npm run check` (`capturas-conversa-remover-fiel/check.txt`): `check: sintaxe ok em 414
  arquivos.`, exit 0.
- `npm run verify:fidelidade` (`capturas-conversa-remover-fiel/fidelidade.txt`):
  `verify:fidelidade: ok — 673 arquivos conferem com desk/src v1.5.3 (nenhum byte divergiu).`,
  exit 0.
- Gerador 2× (`capturas-conversa-remover-fiel/gerador-1.txt`, `gerador-2.txt`): primeira
  `gerar-shim-casca: CSP sha256-ttmydPHpg/N+wrNTAF69iu4iUk4lsgHR1q6IF7Dv/t4= ->
  sha256-mPrDSSlv6p8W3ZTza0Vrpq7m8ofhKk1zCQ8qBmL0HOw= (3 ocorrências)`; segunda
  `gerar-shim-casca: shim inalterado
  (sha256-mPrDSSlv6p8W3ZTza0Vrpq7m8ofhKk1zCQ8qBmL0HOw=)`; `shasum -a 256 casca.html` =
  `c790cd727bd9a6683aa92e3b20fb9d0413afbdfd549e0ccea79e874231fa7a5b`
  (`gerador-sha256.txt`); `casca.html` commitado.
- Rust: ver §3; só `cargo test anexos_conversa` pela trava, sem `cargo build` extra.
- Sem build `.app`, sem `test:janela`, sem abrir app/fiel, sem rede real. Disco livre em `/`
  ao fim: 20 GiB (`df -h /`: 228Gi total, 13Gi usados, 20Gi disponíveis, 39% de capacidade;
  acima do piso de 14648438 KiB).

## 5. Lacunas e observações

- **Sem prova com app real:** a fatia proíbe build/app/fiel/rede; o comando Rust novo foi
  provado por `cargo test` unitário sobre diretório temporário real e o wrapper JS pelo teste
  Node com fake do comando sobre diretório temporário. Não houve captura de tela nem
  `test:janela`.
- **Sem chamada de UI:** a fiel expõe `removeNativeConversation` só como API de módulo (o grep em
  `~/Developer/summa/desk` só acha a definição, a reexportação e o teste fiel); igualmente o porte
  agora expõe `removerConversaNativa` em `anexos-conversa.mjs`/`loja-conversa.mjs`, sem fluxo de
  botão de apagar conversa nesta fatia.
- **Mais estrito que a fiel em links:** `remover_conversa` recusa pasta de anexos que seja link
  simbólico ou arquivo regular, e recusa `conversations/` que não seja o diretório real esperado,
  antes de qualquer remoção; a fiel usa `rmSync` direto na pasta validada por nome. Para layouts
  normais o resultado (booleans, ordem, ENOENT ignorado) é o mesmo.
- **Adoção legada com mensagens vazias:** `importedPrefixLength: 0` é gravado apenas quando há
  `messages` a copiar (mesmo critério do `sincronizarNativo:440`); descritor novo fiel também
  nasce sem o campo. Adoção de legado cujo nativo já existe no mesmo arquivo continua sem
  reescrever o arquivo (campo só aparece no primeiro sync/gravação real, como antes).
- **Nativo legado existente fora do arquivo vivo:** quando o nativo legado já existe no caminho
  consultado, `adotarLateralLegado` o preserva como está; o `0` imediato cobre os casos em que o
  porte cria o primeiro descritor nativo da cópia adotada/migrada.
- Sem dados reais, sem subagentes, sem stash, sem push, sem trailer; nenhum arquivo proibido
  tocado. Os diretórios temporários próprios desta fatia foram apagados pelos `test.after`/testes
  Rust (restam dois `summa-anexos-conversa-46197-*` de 07:49, anteriores a esta execução, que não
  foram criados por este trabalho).
