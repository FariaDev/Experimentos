# RESULTADO — unidade 3 da loja da conversa principal: `nativeTurns`/`turnMarks` (turnos-conversa-fiel)

Data: 17/12/2026. Worktree `/Volumes/Hd 1tb/summa-slices/descritor-lateral-fiel`, branch
`t3/turnos-conversa-fiel` (base `t3/loja-principal-fiel` `acf8a8b7`). Pedido integral em
`/Volumes/Hd 1tb/summa-slices/orq5/pedido-turnos-conversa-fiel.md`. Fiel só leitura em
`~/Developer/summa/desk`; sem dados reais do Lucas; sem abrir app/fiel nem fotografar janela;
sem rede real; sem build; sem subagentes, sem stash, sem push, sem trailer. `ESTADO.md`,
`PARIDADE.md`, `casca-real/src`, `casca-real/estado-shim.mjs`, `scripts/semente-estado-travado.mjs`,
`scripts/guarda-sementes*`, `scripts/estado-travado/` e o índice `tutor-sessoes.json` (unidade 2)
não foram tocados; `casca.html` só pelo gerador.

## 1. Mapa da fiel (arquivo:linha) — principal e lateral

Campos e operações no descritor nativo (`conversations/opencode-<uuid>.json`; o lateral usa o
mesmo módulo pelo descritor próprio em `nativePath`):

| Operação | Fiel (`~/Developer/summa/desk`) | O que faz |
|---|---|---|
| `nativeTurns` validação/leitura | `src/agents/conversations.cjs:168`; `src/agents/native-turns.cjs:11-13,22-28` | `validateNativeTurns`: array até 200 de `{user, messageId}` strings ≤ 200; `validDescriptor` recusa inválido |
| `nativeTurns` patch/escrita | `src/agents/conversations.cjs:326`; `src/agents/native-turns.cjs:37-44` | `patchNativeTurns`: `null` remove, inválido lança `PATCH_ERROR`, cópia só `{user, messageId}` na ordem `user, messageId` |
| `turnMarks` sanitização/leitura | `src/agents/conversations.cjs:203-207`; `src/agents/turn-marks.mts:8-11,22-38` | `sanitizeTurnMarks`: teto 200, `turnKey` ≤ 200 aparado, `text` ≤ 400 aparado, `at` finito > 0, estado `pending/fallback/pick` (default `pending`), campo `{turnKey,text,state,at}`, última da mesma chave vence no mesmo lugar; marcas malformadas são descartadas sem invalidar o descritor (`validDescriptor` não valida `turnMarks`) |
| `turnMarks` patch/poda | `src/agents/conversations.cjs:344-349`; `src/agents/turn-marks.mts:137-145` | `pruneTurnMarks` quando há `messages`: casa chave com `uuid`/`serverId` de `role:'user'`; sem perguntas ou sem chaves preserva; `turnMarks: null` remove |
| `appendTurnMark` / `upsertTurnMark` | `src/agents/conversations.cjs:383-387`; `src/agents/turn-marks.mts:48-53` | `appendTurnMark` lê (ausente/corrompido → null) e atualiza `{turnMarks: upsertTurnMark(...)}`; `upsertTurnMark` preserva o `at` da recusa original; marca inválida não apaga a anterior |
| Injeção/leitura de `turnMarks` | `src/agents/turn-marks.mts:61-63,73-80,90-101`; `src/agents/native-persistence.cjs:66-69`; `src/agents/service.cjs:279` | `injectTurnMarks` injeta `{role:'assistant', content:[], timestamp, turnMark}` depois da pergunta dona (`uuid`/`serverId`); `markedMessages` usa `readTurnMarks` do descritor |
| Gravação da marca por evento | `src/agents/service.cjs:64-67,115-116`; `src/agents/turn-marks.mts:109-126`; `src/agents/native-persistence.cjs:63-65` | `model_refusal`/`provider_auth`/aviso `OPENCODE_MODEL_UNAVAILABLE` → `saveTurnMark` → `persistTurnMark` → `appendTurnMark` |
| Leitura de `nativeTurns`/último turno | `src/agents/native-persistence.cjs:44-47,72-75`; `src/agents/service.cjs:351-357,382-393,461-465` | `lastTurn` lê o último `nativeTurns` do descritor; retry usa `turn.messageId`; aceite chama `onTurn` |
| `recoverNativeConversation` | `src/agents/conversations.cjs:457-477`; leitura de `delivery` em `:463`; patch do sidecar `.turn` em `:201-202` e `src/agents/conversation-turn.cjs:108-116` (`delivery` `:112`, `nativeEstablished` `:113`, `nativeTurns` `:114`) | lê descritor (com patch do `.turn` se houver), `transmitting`/`accepted` → `delivery.status='uncertain'` e regrava via `updateNativeConversation` (leva `nativeTurns` do patch/descrição); corrompido existente lança; ausente → null; projeção em memória para motor fora da vista |
| Sidecar `.turn` (unidade 4, fora) | `src/agents/conversation-turn.cjs:30-37,85-116,171-196,284-296`; `src/agents/conversations.cjs:369-373` | `writeTurnMetadata`/`turnMetadataPatch`/`clearTurnMetadata`/`pendingMessagesForRecovery` (teto 3 MiB; `onTurn` grava `nativeTurns` em `native-persistence.cjs:78-86`; `persistDelivery` em `:52-53`) |

Pontos na conversa principal:

- `opencode-tutor-host.cjs:137` chama `recoverNativeConversation` no `connect`; `:161-166` liga
  `persistTurnMark`, `readTurnMarks`, `lastTurn`, `onTurn` do `nativePersistence`.
- `tutor-prompt-host.cjs:172` recupera antes de entregar sem bridge;
  `tutor-engine-host.cjs:201` recupera ao ler mensagens sem bridge e `:208` injeta `record.turnMarks`;
  `chat-export-host.cjs:59` recupera no export sem bridge e `:64` passa `record.turnMarks` ao
  `exportConversationMarkdown`; `session-handoff-host.cjs:94` recupera para motor fora da vista.
- `src/livros/tutor-host.cjs:63,142` usa o mesmo `injectTurnMarks`/`recoverNativeConversation` no
  descritor nativo dos livros (reusa o `connectSide`).

Pontos no chat lateral:

- `opencode-tutor-host.cjs:180,205-207` (`connectSide`) liga o mesmo `nativePersistence`
  (`persistTurnMark`, `readTurnMarks`, `lastTurn`, `onTurn`).
- `sidechat-engine.cjs:89` chama `recoverNativeConversation` ao criar o motor lateral; `:69-74`
  (`messages()`) usa `service.markedMessages()` (marcas do descritor nativo).
- `sidechat-manager.cjs:279` chama `recoverNativeConversation` no `ensureChannel`;
  `:346-360` (`hydrateNativeUncertainty`) chama `recoverNativeConversation` (`:353`) e, se o
  descritor nativo ficou `uncertain`, grava `descriptor.delivery` incerto no descritor lateral;
  `:323` (`storedMessages`) injeta `record.turnMarks` nas mensagens do nativo;
  `:128-140` (`recover`) converte `delivery` do descritor lateral (`transmitting` → `uncertain`).

## 2. O que mudou no porte

Produto fora de testes/capturas/`casca.html`: **204 linhas inseridas e 33 removidas** (237 linhas
de diff), incluindo o novo `marcas-turno.mjs` (54 linhas); `loja-conversa.mjs` fica com 490 linhas
(< 500, como o teto do projeto; a fiel também deixa `turn-marks.mts` fora de `conversations.cjs`).

- **Novo `casca-real/marcas-turno.mjs` (54 linhas):** espelho puro de `turn-marks.mts`:
  `normalizarMarcasTurno` (campos/ordem/tetos, default `pending`, última vence no lugar),
  `atualizarMarcaTurno` (`at` original preservado), `podarMarcasTurno` (poda por `uuid`/`serverId`,
  preserva sem chaves/perguntas), `injetarMarcasTurno` (marca depois da pergunta dona).
- **`casca-real/loja-conversa.mjs` (490 linhas):**
  - `analisarConversaNativa` sanitiza `turnMarks` e remove se vazio (como `readNativeConversation`
    `:203-207`), mantendo `turnMarks` malformado sem invalidar o descritor.
  - `aplicarPatchConversa` trata `turnMarks`/`messages` como `updateNativeConversation:344-349`:
    `turnMarks` normaliza, `messages` poda por `uuid`/`serverId`, `messages + turnMarks` usa as
    marcas do patch podadas, vazio remove.
  - `acrescentarMarcaTurno` (`appendTurnMark`) e `recuperarConversaNativa`
    (`recoverNativeConversation` sem sidecar `.turn`): `transmitting`/`accepted` → `uncertain`
    preservando `nativeTurns`/`turnMarks`; ausente → null; corrompido existente lança
    `Descritor de sessão inválido` sem regravar; demais status não regravam.
  - `nativeTurns` já era validado/copiado no patch/leitura (mantido), agora exportado o teto
    `LOJA_CONVERSA_MAX_TURNOS`.
- **`casca-real/apoio-shim.mjs` (principal):**
  - `garantirDescritorSessao` usa `recuperarConversaNativa` (cobre `connect`/`sessaoCorrenteCompleta`,
    `openSession`, `exportChat` e `prompt`; corrompido continua tratado como sem registro no shim).
  - `cargaDaSessao` e `openSession` injetam `registro.turnMarks` nas mensagens
    (`injetarMarcasTurno`, como `tutor-engine-host.cjs:208`); `exportChat` passa `registro.turnMarks`
    a `corpoMarkdownExportacao`, que emite a marca como `## <motor>\n\n> <texto>` depois da pergunta
    dona (como `exportConversationMarkdown`/`withTurnMarks`).
  - `prompt` aceito grava `nativeTurns` no descritor (`{user, messageId}`, teto 200; como o
    `onTurn`/`nativePersistence` fiel, sem sidecar nesta unidade); `retryLastTurn` usa o último
    `nativeTurns.messageId` do descritor (preferido à memória/histórico) e troca a última entrada
    (`pop` + `push`) ao aceitar.
  - `marcaDeTurnoDoEvento`/`registrarMarcaDeTurno`: `model_refusal`/`turn_mark` → `pending`,
    `provider_auth` → `pick`, `desk_warn OPENCODE_MODEL_UNAVAILABLE` → `fallback` (aplicado) ou
    `pick`; `registrarMarcaDeTurno` chama `acrescentarMarcaTurno` no descritor dono.
- **`casca-real/shim-boot.mjs`:** `emitirParaOuvintes` chama `registrarMarcaDeTurno` para o
  descritor da sessão corrente (ponto `service.cjs:115-116`).
- **`casca-real/sidechat-shim.mjs` (lateral):**
  - `normalizarNativoLido` sanitiza `turnMarks` ao ler o descritor nativo (`nativoDe` e adoção
    legada); `conversa-lateral.mjs` valida `nativeTurns` no `validarDescritorNativo` (teto 200).
  - `recuperarDescritor` espelha `recover` + `hydrateNativeUncertainty` (`sidechat-manager.cjs:342-360`):
    converte o lateral `transmitting` → `uncertain` e, sem canal, chama `recuperarConversaNativa`
    no nativo e leva `uncertain` ao descritor lateral; `garantirCanal` chama `recuperarConversaNativa`
    no nativo (como `sidechat-engine.cjs:89`).
  - `sincronizarNativo` poda `nativo.turnMarks` ao sincronizar `messages` (como
    `updateNativeConversation:344-349`); `mensagensVisiveis`/`payloadPara` injetam `nativo.turnMarks`;
    `rotaEvento` chama `registrarMarcaDeTurno` para o descritor nativo do lateral; `enviarInterno`
    acrescenta `{user: promptId, messageId}` a `nativo.nativeTurns` no aceite (teto 200).
- **`scripts/gerar-shim-casca.mjs`:** embute `marcas-turno.mjs` antes de `loja-conversa.mjs`;
  `casca.html` regenerado pelo gerador (2 passagens).

## 3. Vermelho → verde

- **Vermelho (base `acf8a8b7`, código de produto intacto, teste final copiado para arquivo
  temporário do mesmo `HEAD` via `git archive`, sem alterar a worktree):**
  `node --test tests/casca-turnos-conversa-fiel.test.mjs` → `ℹ tests 10, pass 0, fail 10`, exit 1
  (`capturas-turnos-conversa-fiel/vermelho.txt`). Falhas: funções
  `normalizarMarcasTurno`/`atualizarMarcaTurno`/`podarMarcasTurno`/`injetarMarcasTurno`/
  `acrescentarMarcaTurno`/`recuperarConversaNativa` inexistentes; descritor não preservava
  `turnMarks`/`nativeTurns`; shim principal não recuperava entrega em voo, não injetava marca nas
  mensagens, não exportava marca, não gravava `nativeTurns` no prompt/retry; lateral não gravava
  `nativeTurns`, não sanitizava/injetava/podava `turnMarks` no nativo e não recuperava entrega em
  voo do nativo.
- **Verde:** `node --test tests/casca-turnos-conversa-fiel.test.mjs` → `ℹ tests 10, pass 10, fail 0`,
  exit 0 (`capturas-turnos-conversa-fiel/verde.txt`): descritor grava `nativeTurns`/`turnMarks`
  com campos/ordem/tetos e lê sanitizando (200 marcas, descarte de malformadas, `pending` default,
  imutabilidade de `nativeTurns` inválido); `upsert` preserva `at`, `prune` poda por
  `uuid`/`serverId`, `append` grava/atualiza e devolve null para ausente/corrompido, `inject`
  injeta depois da pergunta; `recover` converte `transmitting`/`accepted` em `uncertain`
  preservando `nativeTurns`/`turnMarks` e não regrava terminais/ausentes, lança corrompido; shim
  principal recupera no `openSession`, injeta marca nas mensagens, grava marca de evento, grava
  `nativeTurns` no prompt e troca a última no retry, exporta a marca em Markdown; shim lateral
  grava `nativeTurns` no prompt, sanitiza/injeta `turnMarks` e poda no sync, abre recuperando
  `accepted` do nativo e `garantirCanal` recupera `transmitting` do nativo.

## 4. Gates

- Testes da fatia: `ℹ tests 10, pass 10, fail 0`, exit 0 (`capturas-turnos-conversa-fiel/verde.txt`).
- `npm test` inteiro em bash: `ℹ tests 1046, suites 9, pass 1043, fail 0, cancelled 0, skipped 3`,
  exit 0 (`capturas-turnos-conversa-fiel/npm-test.txt`).
- `npm run check`: `check: sintaxe ok em 405 arquivos.`, exit 0
  (`capturas-turnos-conversa-fiel/check.txt`).
- `npm run verify:fidelidade`: `verify:fidelidade: ok — 673 arquivos conferem com desk/src v1.5.3
  (nenhum byte divergiu).`, exit 0 (`capturas-turnos-conversa-fiel/fidelidade.txt`).
- Gerador 2× (`node scripts/gerar-shim-casca.mjs`): `gerador-1.txt` trocou o CSP
  `sha256-e6QtD5eHE8MX7uDPlwZYQxakQiIcvZUHAE+dZKgk9ZY=` →
  `sha256-fAGG1mOqYGdaD9zg4Xik0IiUxDWUG8LtKDfVX4ZArwE=` (3 ocorrências); `gerador-2.txt`:
  `gerar-shim-casca: shim inalterado (sha256-fAGG1mOqYGdaD9zg4Xik0IiUxDWUG8LtKDfVX4ZArwE=)`;
  `shasum -a 256 casca.html` = `03537c4d7b30542369a94a3a5b4f553279d4ad0d0f5ef49fc638c4d434f2c303`
  (`capturas-turnos-conversa-fiel/gerador-sha256.txt`).
- Rust: não mudou (nenhum comando Rust rodado). Sem build `.app` e sem `npm run test:janela`
  (pedido: a orquestradora roda depois, sozinha).

## 5. Lacunas e observações

- **Sidecar `.turn` (unidade 4, fora):** `writeTurnMetadata`/`turnMetadataPatch`/
  `clearTurnMetadata`/`pendingMessagesForRecovery`, teto 3 MiB, limpeza no
  `updateNativeConversation` e a leitura de `delivery`/`nativeEstablished`/`nativeTurns`/
  `pendingMessages` do `.turn` não foram portados. Por isso o `prompt`/`retry` principal grava
  `nativeTurns` direto no descritor (interinamente, até a unidade 4), e o `recover` desta fatia não
  leva mensagens pendentes do `.turn` ao descritor.
- **`messages`/`delivery` da conversa principal nos turnos** continuam fora (unidades 4–5); a
  injeção de `turnMarks` no principal incide sobre o histórico do servidor/descritor lido e a
  exportação usa as mensagens do descritor quando existem (fallback do servidor como antes).
- **Gatilho ao vivo de `turn_mark`:** o shim trata eventos `turn_mark`/`desk_warn
  OPENCODE_MODEL_UNAVAILABLE` e o helper aceita `model_refusal`/`provider_auth`, mas o tradutor
  fake do porte ainda não produz `model_refusal`/`turn_mark`/aviso de modelo indisponível
  (não há o fluxo de controles/recusa de modelo da fiel); por isso a gravação ao vivo a partir de
  uma recusa real do motor não foi exercitada de ponta a ponta (coberto o mapeamento do evento e o
  `acrescentarMarcaTurno`; a leitura/injeção/exportação/poda de marcas e a recuperação são
  exercitadas no shim).
- **Identidade das mensagens do lateral:** o descritor lateral do porte não anexa `uuid` local/
  `serverId` às falas do aluno criadas no envio (o `service.cjs` fiel preenche no descritor
  nativo); a injeção de marcas no lateral casa quando a mensagem tem `uuid`/`serverId` (como nas
  mensagens legadas/semeadas e nos testes), e a poda preserva marcas quando não há chaves (regra
  fiel `pruneTurnMarks`). O teste de injeção/poda lateral usa pergunta com `serverId`.
- **`conversa-lateral.mjs`:** a validação do descritor nativo lateral segue sendo o subconjunto do
  porte (agora com `nativeTurns`); `turnMarks` é sanitizado no shim (`normalizarNativoLido`). O
  parser legado `leitor-legado.mjs` não foi alterado.
- `marcas-turno.mjs` foi separado de `loja-conversa.mjs` para respeitar o teto de 500 linhas, do
  mesmo modo que a fiel mantém `turn-marks.mts` fora de `conversations.cjs`; o gerador embute o
  novo módulo antes de `loja-conversa.mjs`.
- Nenhum arquivo proibido foi tocado; sem dados reais, sem abrir app/fiel, sem rede, sem Rust, sem
  build, sem `test:janela`, sem subagentes, sem stash, sem push.

Linha datada (17/12/2026): unidade 3 (`nativeTurns`/`turnMarks` + recovery da entrega em voo)
implementada em `marcas-turno.mjs` + `loja-conversa.mjs` e usada no shim principal e lateral;
vermelho 0/10 → verde 10/10, `npm test` 1046/1043/0/3, `check` 405, `fidelidade` 673, gerador 2×
com 2ª passagem inalterada; commit local sem push.
