# RESULTADO — preview, importedPrefixLength e anexos externalizados como a fiel (turno-anexos-fiel)

Data: 17/12/2026. Worktree `/Volumes/Hd 1tb/summa-slices/descritor-lateral-fiel`, branch
`t3/turno-anexos-fiel` (base `t3/turno-historico-fiel` `4a6708cb`). Pedido integral em
`/Volumes/Hd 1tb/summa-slices/orq5/pedido-turno-anexos-fiel.md`. Fiel só leitura em
`~/Developer/summa/desk`; sem dados reais; sem abrir app/fiel; sem rede; sem build; sem
subagentes, sem stash, sem push, sem trailer. `ESTADO.md`, `PARIDADE.md`, `casca-real/src`,
`scripts/semente-*`, `scripts/guarda-sementes*`, `scripts/estado-travado/` e `testes-janela/`
não foram tocados; `casca.html` só pelo gerador (2 passagens + confirmação). `node_modules`
continua o symlink da fase-1 (`package.json`/lock sem mudança).

## 1. Linhas da fiel (`~/Developer/summa/desk`, arquivo:linha)

- **Três campos no `onMessages`:** `src/agents/native-persistence.cjs:23-28` `previewOf(messages,
  fallback)` devolve o `fallback` se existir, senão a primeira mensagem `user`, primeira parte
  `text`, `String(text).slice(0,160)`; `:55-57` `onMessages(messages, meta)` chama
  `conversations.updateNativeConversation(descriptor, {messages, importedPrefixLength:
  meta.importedPrefixLength, preview: previewOf(messages, preview)}, {runtime})`. O `preview` de
  `nativePersistence` vem de `record.preview` (`opencode-tutor-host.cjs:139,160-166`).
- **Patch de mensagens no descritor:** `src/agents/conversations.cjs:327-329` valida/grava
  `importedPrefixLength` (`integer(0..MAX_MESSAGE_COUNT)`); `:331-342` em `messages`: `null`
  remove as mensagens e zera o prefixo (`:332`); array normaliza com
  `history.normalizeClaudeMessages` (`:335`), passa por
  `attachments.storeMessages(normalized, {runtime, descriptor: file})` (`:338`) — externaliza
  **antes** do teto `boundMessages` para não perder imagem pelo tamanho do base64 — e reajusta
  `importedPrefixLength` pelo número de mensagens cortadas (`:339`); `:344-349` poda
  `turnMarks`; `:364-366` qualquer atualização **sem** `messages` também roda
  `storeMessages(next.messages)` e migra descritor antigo com `data` inline; validação do campo
  em `:171`.
- **Formato do anexo:** `src/agents/conversation-attachments.cjs:37-44` `EXTENSION_BY_MIME`
  (`image/png→png`, `image/jpeg`/`image/jpg→jpg`, `image/webp→webp`, `image/gif→gif`,
  `image/svg+xml→svg`); `:85-87` `extensionOf` cai em `bin` para mime desconhecido;
  `:53-59` id da conversa é o basename do descritor sem `.json` (`opencode-<uuid>` /
  `claude-<uuid>`); `:74-83` pasta
  `runtime/conversations/attachments/<claude|opencode>-<uuid>/`; `:91-93` `attachmentNameOf`
  = `<sha256 hex dos bytes>.<ext>`; `:96-111` `writeAttachment` grava atômico (tmp + rename) e
  só quando o arquivo ainda não existe (dedupe por conteúdo); `:113-124` `externalizedPart`
  decodifica base64 (bytes vazios ficam como estão), mime ausente vira `image/png`, grava o
  arquivo e troca a parte por `{type:'image', attachment, mimeType, source?, bytes:
  bytes.length}` (sem `data`); `:155-182` `externalizeMessages` devolve a mesma lista quando
  não há `data` inline e cópia nova quando migra; `:185-187` `storeMessages` = externalizar +
  `boundMessages`; forma válida do descritor em `:128-144` (`attachment` casa
  `history.ATTACHMENT_NAME_RE` = `^[0-9a-f]{64}\.[a-z0-9]{1,8}$` de `history.cjs:54`, sem
  `data`, com `bytes` inteiro > 0 e ≤ 8 MiB).
- **Quem lê de volta:** `conversation-attachments.cjs:191-201` `attachmentBytes` confere o
  nome, lê `<runtime>/conversations/attachments/<conversa>/<arquivo>` e devolve `null` para
  nome inválido/ausente/falha; `:203-212` `resolvedImagePart` devolve `{type:'image', data:
  base64, mimeType, source?}`; `:223-241` `resolveMessages` deixa `data` inline antigo como
  está, resolve `attachment` e troca anexo ausente por `{type:'text', text:'[imagem
  indisponível]'}` sem derrubar a abertura; `:252-263` `resolveImageParts` (retry) usa os
  mesmos bytes e omite anexo ausente. Consumidores: `tutor-session-ipc.cjs:76-78` (`pi-connect`/
  `get_messages` resolve antes da identidade e do markerize), `tutor-engine-host.cjs:205`,
  `chat-export-host.cjs:62`, `sidechat-manager.cjs:317-323` (`storedMessages`).
- **Recuperação do sidecar:** teste fiel `tests/conversation-attachments.test.mjs:176-189`
  prova que a fala pendente com imagem entra no descritor como anexo na recuperação e
  `resolveMessages` devolve os bytes; o sidecar `.turn` pode guardar a imagem inline até a
  gravação completa (mesmo regime de `conversation-turn.cjs`).

## 2. O que mudou no porte

- **`casca-real/anexos-conversa.mjs` (novo, 196 linhas):** espelho ESM da fiel para o shim
  embutido: `externalizarMensagensDaConversa` (sha256 via WebCrypto, extensão por mimeType,
  comando Rust de escrita, referência `{type:'image', attachment, mimeType, source?, bytes}`),
  `resolverMensagensDaConversa` (`resolveMessages`: inline antigo intacto, anexo lido por
  `casca_legado_ler_base64`, ausente/inválido vira `[imagem indisponível]`),
  `prepararPatchComAnexos` (externaliza o patch de `messages` só depois da validação e, em
  patch sem `messages`, migra as imagens inline já existentes sem mudar o regime do sidecar,
  como `conversations.cjs:366`) e `previaDaConversaNativa` (`previewOf` fiel).
- **`casca-real/loja-conversa.mjs` (4 inseridas, 2 removidas; 499 linhas):** `atualizarConversaNativa`
  passa por `prepararPatchComAnexos` antes de `aplicarPatchConversa`; em `messages`,
  `importedPrefixLength` é reajustado pelo número de mensagens cortadas (`conversations.cjs:339`).
- **`casca-real/turno-principal.mjs` (20 inseridas, 6 removidas):** `aceitar` guarda
  `importedPrefixLength` e `preview` do registro; `patchDeMensagens` grava os três campos da
  fiel tanto na inserção imediata de página marcada quanto no `agent_settled`.
- **`casca-real/apoio-shim.mjs` (15 inseridas, 2 removidas):** `get_messages` de
  connect/openSession grava `{messages, importedPrefixLength, preview:
  previaDaConversaNativa(...)}`; `abrirHistoricoDaSessao` resolve anexos com
  `resolverMensagensDaConversa` antes do `historicoParaTela`/markerize (tela resolve bytes);
  `exportChat` resolve o descritor antes do Markdown; `prompt` e `retryLastTurn` levam
  `importedPrefixLength`/`preview` ao aceite.
- **`casca-real/sidechat-shim.mjs` (10 inseridas, 4 removidas):** `sincronizarNativo` externaliza
  as mensagens do lateral antes de gravar o descritor nativo e grava `importedPrefixLength: 0`
  junto (como `onMessages` do `connectSide` fiel); `payloadPara` resolve referências de anexo
  nas mensagens do lateral (descritor antigo inline continua igual); adoção legada também
  externaliza as mensagens ao criar o descritor nativo.
- **`src-tauri/src/anexos_conversa.rs` (novo, 211 linhas) + `src-tauri/src/lib.rs` (+2):**
  comando `casca_conversa_anexo_gravar(nome, anexo, base64)` grava atômico em
  `<casca>/conversations/attachments/<opencode|claude>-<uuid>/<anexo>`; valida nome do
  descritor, nome do anexo (`<sha256>.<ext 1..8>`), base64, tamanho 1..=8 MiB, sha256 do
  conteúdo contra o nome, recusa link para fora via canonicalização e não reescreve arquivo
  existente (dedupe). Testes Rust de ida/volta, dedupe, recusas nomeadas e symlink.
- **`scripts/gerar-shim-casca.mjs` (+1):** `anexos-conversa.mjs` na lista de módulos embutidos
  antes de `loja-conversa.mjs`/`turno-principal.mjs`/`apoio-shim.mjs`.
- **Testes:** novo `tests/casca-turno-anexos-fiel.test.mjs` (3 testes comportamentais em pasta
  temporária apagada no fim): (1) turno pelo shim grava três campos, externaliza a imagem em
  `<sha>.png` e reabrir resolve os mesmos bytes via `historyMediaRead`; (2) loja externaliza
  por conteúdo/deduplica/`jpeg→jpg`/bytes, migra descritor antigo em gravação sem `messages` e
  recupera pendente do sidecar como anexo; (3) abertura resolve referência, mantém `data`
  inline antigo e vira `[imagem indisponível]` para anexo ausente sem regravar o descritor.
  Testes existentes ajustados ao comportamento fiel: `casca-turno-historico-fiel.test.mjs` e
  `casca-turno-mensagens-fiel.test.mjs` (fake ganha `casca_conversa_anexo_gravar`; imagem
  marcada agora espera referência `{attachment, mimeType, source, bytes}` e arquivo em disco).
- **`casca.html`:** regenerado pelo gerador.

## 3. Vermelho → verde

- **Vermelho (base `4a6708cb`, antes de implementar; `capturas-turno-anexos-fiel/vermelho.txt`):**
  `node --test tests/casca-turno-anexos-fiel.test.mjs` → `ℹ tests 3`, `ℹ pass 0`, `ℹ fail 3`,
  exit 1: (1) `Object.hasOwn(descritor, 'importedPrefixLength')` era `false` (e havia `data`
  inline); (2) `JSON.stringify(salvo.messages).includes('"data"')` era `true` (sem
  externalização/migração/recuperação); (3) imagem por referência não tinha `historyMedia`
  (`undefined !== true`, abertura não resolvia anexo).
- **Verde (`capturas-turno-anexos-fiel/verde.txt`):** `node --test
  tests/casca-turno-anexos-fiel.test.mjs` → `ℹ tests 3`, `ℹ pass 3`, `ℹ fail 0`,
  `duration_ms 3228.994833`, exit 0.
- **Regressão relacionada (`capturas-turno-anexos-fiel/regressao-relacionados.txt`):** 11
  arquivos de turno/descritor/loja/R8 → `ℹ tests 52`, `ℹ pass 52`, `ℹ fail 0`, exit 0.

## 4. Gates

- `npm test` inteiro em bash (`capturas-turno-anexos-fiel/npm-test.txt`): `ℹ tests 1063`,
  `ℹ suites 9`, `ℹ pass 1060`, `ℹ fail 0`, `ℹ cancelled 0`, `ℹ skipped 3`,
  `duration_ms 79615.1585`, exit 0.
- `npm run check` (`capturas-turno-anexos-fiel/check.txt`): `check: sintaxe ok em 413
  arquivos.`, exit 0.
- `npm run verify:fidelidade` (`capturas-turno-anexos-fiel/fidelidade.txt`):
  `verify:fidelidade: ok — 673 arquivos conferem com desk/src v1.5.3 (nenhum byte divergiu).`,
  exit 0.
- Gerador 2× (`capturas-turno-anexos-fiel/gerador-1.txt`, `gerador-2.txt`):
  `gerar-shim-casca: CSP sha256-Eg5BgF5/yvJE5uF19pYRrH9yigZDSvM8AKQbUcLIwgI= ->
  sha256-ttmydPHpg/N+wrNTAF69iu4iUk4lsgHR1q6IF7Dv/t4= (3 ocorrências)`; segunda:
  `gerar-shim-casca: shim inalterado
  (sha256-ttmydPHpg/N+wrNTAF69iu4iUk4lsgHR1q6IF7Dv/t4=)`; confirmação extra
  (`gerador-3.txt`) também `shim inalterado`; `shasum -a 256 casca.html` =
  `5d79f26431d91d346c523db61f82d446487f66d51250f7400765b9b5dba92fdd`
  (`capturas-turno-anexos-fiel/gerador-sha256.txt`); `casca.html` commitado.
- `cargo test` pela trava `../comum/pesado.sh` com `CARGO_HOME="/Volumes/Hd 1tb/summa-slices/
  cargo-home"` e `CARGO_TARGET_DIR="$HOME/Library/Caches/summa-nativo/target-tauri"`
  (`capturas-turno-anexos-fiel/cargo-test.txt`): `cargo test --manifest-path
  src-tauri/Cargo.toml anexos_conversa` → `running 3 tests`, `test result: ok. 3 passed; 0
  failed; 0 ignored; 0 measured; 377 filtered out`, exit 0. (A 1ª execução falhou 2 testes do
  próprio módulo novo por caminho canonicalizado `/private/var` vs `/var` e fixture de anexo
  inválido no lugar errado; corrigido e reexecutado verde.)
- Sem build `.app`, sem `test:janela`, sem abrir app/fiel, sem rede real. Disco livre em `/`
  ao fim: 23 GiB (`df -h /`: 228Gi total, 13Gi usados, 23Gi disponíveis, 36% de capacidade;
  acima do piso de 14648438 KiB).

## 5. Lacunas e observações

- **Sem prova com app real:** a fatia proíbe build/app/fiel/rede; o comando Rust novo foi
  provado por `cargo test` unitário e o fluxo JS pelos shims em Node (descritor e anexo em
  diretório temporário real). Não houve captura de tela nem `test:janela`.
- **`removeConversation`:** apagar conversa e a pasta de anexos correspondente não foi portado
  (não há chamada de exclusão no recorte desta fatia); criar/gravar/ler/migrar ficaram iguais
  à fiel.
- **Sidechat:** o sync do descritor nativo agora externaliza anexos e grava
  `importedPrefixLength: 0` quando as mensagens mudam; a adoção legada externaliza anexos ao
  criar o nativo, mas não grava `importedPrefixLength` nesse primeiro arquivo (o próximo sync
  de turno grava `0`). O descritor lateral (`sidechats/sc-*.json`) continua com a forma fiel
  do store lateral, e `payloadPara` resolve referências na leitura.
- **Sidecar `.turn`:** `pendingMessages` segue inline até a gravação completa/recuperação
  (como a fiel; o teto de 3 MiB tira imagens antes da pergunta). A recuperação externaliza o
  anexo e limpa o sidecar — coberto no teste 2.
- **Descritor antigo:** abrir só lê e resolve o `data` inline; a migração para arquivo
  acontece na gravação seguinte (inclusive gravação sem `messages`), como
  `conversations.cjs:366`; o teste 3 confirma que `openSession` não regrava o descritor antigo.
- **Validação extra no Rust:** `casca_conversa_anexo_gravar` confere que o prefixo sha256 do
  nome do anexo casa com os bytes recebidos (a fiel calcula o nome no JS e `writeAttachment`
  confia no nome); para produtores corretos o formato gravado é idêntico e chamadas erradas
  falham com recebido/esperado.
- **Lacuna herdada do histórico:** a guarda `historyComplete !== false` de `get_messages`
  continua ausente (não há adaptador no porte), igual ao RESULTADO anterior; `importedPrefixLength`
  segue a regra da fiel de manter o valor corrente (ajustado só quando o teto corta mensagens).
- Sem dados reais, sem subagentes, sem stash, sem push, sem trailer; nenhum arquivo proibido
  tocado.

Linha datada (17/12/2026): teste comportamental novo criado e vermelho real na base (0/3);
`anexos-conversa.mjs` + comando Rust `casca_conversa_anexo_gravar` + três campos em
`get_messages`/turno + resolução na abertura/export/sidechat implementados; verde 3/3,
relacionados 52/52, `npm test` 1063/1060/0/3, `check` 413, `fidelidade` 673, gerador 2×
inalterado (`sha256-ttmyd…`), `cargo test anexos_conversa` 3/3; commit local sem push.
