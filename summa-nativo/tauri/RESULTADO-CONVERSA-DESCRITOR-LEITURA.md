# RESULTADO — lateral e exportChat leem o descritor nativo como a fiel (conversa-descritor-leitura)

Data: 17/12/2026. Worktree `/Volumes/Hd 1tb/summa-slices/turno-reabrir`, branch
`t3/conversa-descritor-leitura` (já existente com checkout; base `ce267dec`,
`t3/historico-ordem-fiel`). Pedido integral em
`/Volumes/Hd 1tb/summa-slices/orq5/pedido-conversa-descritor-leitura.md`. Fiel só
leitura em `~/Developer/summa/desk`; sem dados reais, sem abrir app/fiel, sem rede
real, sem build, sem Rust/cargo, sem subagentes, sem stash, sem push, sem trailer.
`ESTADO.md`, `PARIDADE.md`, `casca-real/src`, `scripts/semente-*`,
`scripts/guarda-sementes*`, `scripts/estado-travado/`, `testes-janela/` e
`node_modules/package*.json` não foram tocados; `node_modules` é o symlink da fase-1
(nenhum `npm install`/`npm ci`); `casca.html` só pelo gerador (2 passagens).

## 1. Linhas da fiel (`~/Developer/summa/desk`, arquivo:linha)

### (a) Histórico do lateral — `sidechat-host.cjs:22-51` (`mainHistoryLines`)

- **De onde lê:** para motores nativos (`NATIVE_ENGINES`, linha 30) lê o
  **descritor nativo** da conversa principal, nunca o arquivo cru nem o servidor:
  - `bridge()?.flush?.();` (`:33`): grava antes o turno em voo (#116);
  - `const record=(bridge()?descriptorCache.get(session(),{messages:true}):conversations.readNativeConversation(session(),{runtime}))||null;`
    (`:34`). `descriptorCache` é só cache do mesmo leitor
    (`tutor-engine-host.cjs:154`, `:197-199`); sem ponte chama
    `readNativeConversation` direto.
  - `for(const message of (record?.messages||[]).slice(-limit))` (`:35`), com
    `limit=12` (`:22`): só partes `type === 'text'` (`:36`), `roleLabel` para
    `user` e o resto como assistente (`:37`), `push` limpa espaços, corta 800 e
    descarta vazio (`:24-27`), devolve `lines.slice(-limit)` (`:50`).
  - Para motor não nativo (`Pi`) lê o JSONL cru `session()` (`:39-48`, últimos
    200000 bytes, últimas `limit` linhas).
- **Descritor ausente ou corrompido:** `readNativeConversation` devolve `null`
  para arquivo ausente, JSON inválido, tamanho inválido ou descritor inválido
  (`src/agents/conversations.cjs:177-199`); `record?.messages || []` vira lista
  vazia e o digest sai sem bloco de histórico, **sem erro**. Se algo lançar, o
  `catch` (`:49`) registra `histórico do principal ilegível: ${error.message}` e
  devolve as linhas já lidas.
- **Sidecar `.turn`:** `readNativeConversation` funde o patch do turno em voo
  (`conversations.cjs:200-202`, `turnMetadataPatch`).

### (b) Exportação — `chat-export-host.cjs:56-65`

- **De onde lê:** para motor nativo (`NATIVE_ENGINES`, linha 56):
  - `live.bridge?.flush?.();` (`:58`, #116);
  - `const record=live.bridge?conversations.readNativeConversation(live.session,{runtime}):conversations.recoverNativeConversation(live.session,{runtime});`
    (`:59`): com ponte lê o descritor (`readNativeConversation`); sem ponte usa a
    recuperação (`recoverNativeConversation`, `conversations.cjs:457-477`);
  - `if(!record)throw Error(message('err.opencode.recordMissing'));` (`:60`;
    texto em `src/locales/pt-BR.json:897` e `src/locales/en.json:897`:
    `O registro desta sessão está indisponível. O arquivo foi preservado; comece outra sessão.`);
  - `attachments.resolveMessages(record.messages||[],{runtime,descriptor:live.session})`
    (`:62`; `src/agents/conversation-attachments.cjs:223-242`): anexo vira
    `data` inline; anexo ausente/inválido/leitura falha vira
    `{type:'text', text:'[imagem indisponível]'}` (`:191-201`, `:32`, `:235`);
  - `exportConversationMarkdown({courseName,engine:kind,messages:stored,turnMarks:record.turnMarks||[],...})`
    (`:64`; corpo em `src/agents/history.cjs:405-428`).
  - Para não nativo (`Pi`) o corpo inicial vem do JSONL cru (`:36-54`).
  - **Não existe fallback de servidor** no export fiel.
- **Descritor ausente ou corrompido / erro mostrado:**
  - com ponte: `readNativeConversation` devolve `null` para ausente **ou**
    corrompido (`conversations.cjs:177-199`) → `:60` lança
    `err.opencode.recordMissing` (texto acima);
  - sem ponte: `recoverNativeConversation` devolve `null` se ausente → `:60`
    lança `recordMissing`; se o arquivo gerenciado existe mas está corrompido,
    lança `corruptError` (`conversations.cjs:84-88`, `:460`): mensagem
    `Descritor de sessão inválido: <nome-do-arquivo>` e
    `code = 'CLAUDE_DESCRIPTOR_INVALID'` (propaga, não vira `recordMissing`);
  - **Sidecar `.turn` / flush:** o `service.flush()` fiel (`src/agents/service.cjs:265-273`)
    grava o que ficou pendente do turno em voo via `onMessages`
    (`src/agents/native-persistence.cjs:55-57`), que faz
    `updateNativeConversation(descriptor, {messages, ...})`; o descritor funde
    o sidecar `.turn` ao ler (`conversations.cjs:200-202`).

## 2. O que mudou no porte

Produto (fora testes/capturas/`casca.html`/este resultado): **71 linhas inseridas e
29 removidas** em 4 arquivos.

- **`casca-real/apoio-shim.mjs` (18 inseridas, 22 removidas):**
  - `exportChat` (`:1190-1234`): removido o fallback inventado de servidor
    (`POST /api/session`, `lerHistoricoPaginadoTutor`, `converterHistoricoTutor`,
    `sincronizarDescritorSessao`); agora faz `await turnoPrincipal.flush()` antes
    de ler (`chat-export-host.cjs:58`), escolhe
    `lerConversaNativa`/`recuperarConversaNativa` pela ponte viva
    (`ponteTutorSubida`, `chat-export-host.cjs:59`), lança
    `rotulos.registroIndisponivel` quando `lido` é nulo (`:60`), resolve anexos
    com `resolverAnexosDaExibicao` (`:62`; leitor já portado de
    `resolveMessages`) e passa `lido.turnMarks` (`:64`).
  - `deps.ponteTutorSubida` documentado e usado; `shim-boot` passa
    `() => ponteTutorSubida`.
- **`casca-real/shim-boot.mjs` (26 inseridas, 5 removidas):**
  - `historicoDoDescritorPrincipal` (`:1043-1053`), ligado a
    `historicoPrincipal` do lateral (`:1065`): no escopo legado só-leitura usa
    `leitorLegado.abrirConversa` (linhas da fiel `sidechat-host.cjs:39-48`);
    nos nativos/retomados chama `await turnoPrincipal.flush()` (`:33`), lê
    `lerConversaNativa(invoke, sessaoAtualVar.id)` (`:34`) e devolve
    `registro.messages` ou `[]` se ausente/corrompido (sem cair no legado);
  - removidos imports `lerHistoricoPaginadoTutor` e `converterHistoricoTutor`
    (não usados mais nesse caminho).
- **`casca-real/turno-principal.mjs` (17 inseridas):**
  - `flush()` (`:174-181`): sem turno ativo é no-op; com turno ativo enfileira
    `atualizarConversaNativa(..., {messages})` com as mensagens já recebidas
    (inclui parciais do `message_end`), espelho do `service.flush()` fiel
    (`service.cjs:265-273`) chamado por `sidechat-host.cjs:33` e
    `chat-export-host.cjs:58`.
- **`casca-real/loja-conversa.mjs` (10 inseridas, 2 removidas):**
  - `erroDescritorInvalido` (`:43-48`) centraliza o erro de descritor corrompido
    com mensagem e `code = 'CLAUDE_DESCRIPTOR_INVALID'`, espelho de
    `corruptError` (`conversations.cjs:84-88`), usado em
    `atualizarConversaNativa` (`:464`) e `recuperarConversaNativa` (`:488`).
- **`casca.html`:** regenerado pelo gerador (2 passagens); sha256
  `94b636ab8215b4e19407f173fde9cfe141f922554f90b9c1ae961af030e52a59`.

## 3. Testes mudados e resultados

### Novos

- **`tests/casca-conversa-descritor-leitura.test.mjs` (novo, 280 linhas, 4 testes
  comportamentais pelo `shim-boot`/`window.desk`):**
  1. `lateral lê o histórico do descritor nativo, não do servidor`: descritor
     com texto + imagem/anexo e servidor com mensagem-armadilha; o digest do
     lateral (`sidechatOpen`) tem o texto do descritor, ignora o servidor, não
     pede `/message` e não resolve anexos (lê só partes de texto,
     `sidechat-host.cjs:30-38`).
  2. `exportChat lê o descritor nativo e resolve anexos externalizados`:
     descritor com imagem marcada, imagem comum e imagem ausente externalizadas;
     o Markdown sai com `![Página 2 de Aula 1.pdf com marcas do tutor](data:...QUJD)`,
     `[imagem anexada]` e `[imagem indisponível]`; não chama `/message` nem o
     tutor (`chat-export-host.cjs:56-65`).
  3. `turno em voo: lateral e exportChat gravam o descritor antes de ler`: após
     `prompt` + `session.text.delta`/`session.step.ended` (parcial ainda sem
     `agent_settled`), o descritor não tinha `messages`; `sidechatOpen` e
     `exportChat` chamam o flush e mostram pergunta + resposta parcial, sem
     `/message` (`sidechat-host.cjs:31-33`, `chat-export-host.cjs:57-58`).
  4. `descritor ausente ou corrompido: lateral sem histórico e exportChat recusa
     com recordMissing`: apagado o descritor e depois gravado `{corrompido`, o
     digest não traz histórico nem a armadilha do servidor e `exportChat`
     rejeita com o texto fiel de `err.opencode.recordMissing`; zero `/message`
     (`sidechat-host.cjs:34-38`, `chat-export-host.cjs:59-60`).

### Existentes alterados (cada um com linha da fiel)

- **`tests/casca-b11-exportchat.test.mjs`:**
  - fixture passou de histórico do servidor para descritor nativo com anexo
    externalizado, e o teste do bloco embutido/`window.desk` também usa o
    descritor (`chat-export-host.cjs:56-65`: export lê o descritor, não o
    servidor; `resolveMessages` em `:62`); o fixture mantém `thinking` e
    `toolCall` para o `doesNotMatch` de ferramenta/pensamento continuar
    significativo;
  - novo teste `exportChat sem ponte usa recoverNativeConversation...`:
    ausente → `recordMissing`; corrompido → `Descritor de sessão inválido` com
    `code === 'CLAUDE_DESCRIPTOR_INVALID'` (`chat-export-host.cjs:59-60`,
    `conversations.cjs:84-88`, `:457-462`).
- **`tests/casca-historico-ordem-fiel.test.mjs`:**
  - removidos os 3 testes que codificavam o fallback inventado de servidor em
    `historicoPrincipal` e no `exportChat` (o pedido manda remover o fallback
    que a fiel não tem: `sidechat-host.cjs:22-51`, `chat-export-host.cjs:56-65`);
    o teste de `chronological` pelo `connect`/descritor permanece e o arquivo
    aponta para o novo teste do descritor.
- **`tests/casca-turnos-conversa-fiel.test.mjs`:**
  - no teste de `prompt`/retry/export com marca, o turno do retry é assentado
    antes de trocar o descritor pelo cenário da marca, porque o export agora
    chama o flush e gravaria o turno em voo por cima do fixture
    (`chat-export-host.cjs:58`, `service.cjs:265-273`).

### Vermelho → verde

- **Vermelho (produto de `HEAD`, só os testes novos/alterados presentes;
  `capturas-conversa-descritor-leitura/vermelho.txt`):**
  `node --test tests/casca-conversa-descritor-leitura.test.mjs tests/casca-historico-ordem-fiel.test.mjs tests/casca-b11-exportchat.test.mjs tests/casca-turnos-conversa-fiel.test.mjs`
  → `ℹ tests 23`, `ℹ pass 17`, `ℹ fail 6`, `exit=1`. Falhas:
  `exportChat grava o Markdown fiel...` (imagem marcada virava
  `[imagem anexada]`), `exportChat sem ponte...` (não rejeitava ausente),
  `lateral lê o histórico do descritor...` (digest trazia a armadilha do
  servidor), `exportChat lê o descritor...` (3 imagens `[imagem anexada]`),
  `turno em voo...` (faltava `assistente: Resposta parcial`), `descritor ausente
  ou corrompido...` (digest trazia `Servidor não deve ser lido`).
- **Verde (`capturas-conversa-descritor-leitura/verde.txt`):** mesmo comando →
  `ℹ tests 23`, `ℹ pass 23`, `ℹ fail 0`, `ℹ duration_ms 19043.3285`, `exit=0`.
- **Regressão relacionada (`capturas-conversa-descritor-leitura/regressao-relacionados.txt`):**
  20 arquivos (`casca-conversa-descritor-leitura`, `casca-historico-ordem-fiel`,
  `casca-historico-paginas-fiel`, `casca-turno-reabrir-fiel`,
  `casca-turno-historico-fiel`, `casca-b11-r8-popular-historico`,
  `casca-turno-entrega-principal`, `casca-turno-sidecar-fiel`,
  `casca-turno-mensagens-fiel`, `casca-turnos-conversa-fiel`,
  `casca-b11-biblioteca-restante`, `casca-b11-exportchat`,
  `casca-descritor-lateral-fiel`, `casca-descritor-conversa-fiel`,
  `casca-tutor-b11`, `casca-loja-principal-fiel`,
  `casca-retomada-sidechat-legado`, `casca-b11-fatia5`,
  `casca-loja-conversas-fiel`, `casca-pasta-por-conversa`) →
  `ℹ tests 108`, `ℹ pass 108`, `ℹ fail 0`, `ℹ duration_ms 33728.355708`, `exit=0`.

## 4. Gates

- `npm test` inteiro em bash (`capturas-conversa-descritor-leitura/npm-test.txt`):
  `ℹ tests 1072`, `ℹ suites 9`, `ℹ pass 1069`, `ℹ fail 0`, `ℹ cancelled 0`,
  `ℹ skipped 3`, `duration_ms 67202.584208`, `exit=0`.
- `npm run check` (`capturas-conversa-descritor-leitura/check.txt`):
  `check: sintaxe ok em 415 arquivos.`, `exit=0`.
- `npm run verify:fidelidade` (`capturas-conversa-descritor-leitura/fidelidade.txt`):
  `verify:fidelidade: ok — 673 arquivos conferem com desk/src v1.5.3 (nenhum byte divergiu).`,
  `exit=0`.
- Gerador 2× (`node scripts/gerar-shim-casca.mjs`):
  `capturas-conversa-descritor-leitura/gerador-1.txt`: `gerar-shim-casca: CSP
  sha256-9G9J5T8KySlcYKcRzouZDDluFTaJa5BvkcWIGcvrpNg= ->
  sha256-hPMernkAc+8AqWsXo8yOffhI+r9SIMhAJK6DPmuV/Bk= (3 ocorrências)`, `exit=0`;
  `gerador-2.txt`: `gerar-shim-casca: shim inalterado
  (sha256-hPMernkAc+8AqWsXo8yOffhI+r9SIMhAJK6DPmuV/Bk=)`, `exit=0`;
  `gerador-sha256.txt`: `94b636ab8215b4e19407f173fde9cfe141f922554f90b9c1ae961af030e52a59  casca.html`.
- Sem build `.app`, sem `test:janela`, sem abrir app/fiel, sem Rust tocado, sem
  cargo. Disco livre em `/` ao fim: 46 GiB (`df -h /`: 228Gi total, 13Gi usados,
  46Gi disponíveis, 22%).

## 5. Lacunas e observações

- **Sem servidor real:** como o pedido proíbe rede, leitura do descritor,
  anexos externalizados, flush do turno em voo e ausência/corrupção foram
  provados contra fakes em memória; nenhum OpenCode real foi consultado.
- **`flush()` grava sempre que há turno ativo**, mesmo se repetido sem mensagem
  nova (o `service.flush()` fiel só grava com `_messagesPending`, `service.cjs:267`);
  o conteúdo gravado é o mesmo e sem turno ativo não toca no disco. É uma
  escrita a mais possível, não uma divergência de mensagens.
- **Cache de descritor:** a fiel usa `descriptorCache.get` quando há ponte
  (`sidechat-host.cjs:34`); o porte não tem esse cache e relê pelo comando
  `casca_conversa_ler` (`lerConversaNativa`), o mesmo leitor por baixo. Sem
  diferença de conteúdo, só de leitura de disco.
- **Legado somente-leitura (`Pi`):** o porte usa `leitorLegado.abrirConversa`
  já portado em vez de reler o JSONL cru (`sidechat-host.cjs:39-48`); conversa
  legada opencode adotada/retomada segue o caminho nativo (descritor) e não cai
  mais no legado se o descritor faltar.
- **Erro do descritor corrompido sem ponte:** `recuperarConversaNativa` agora
  carrega `code = 'CLAUDE_DESCRIPTOR_INVALID'` como `corruptError` fiel
  (`conversations.cjs:84-88`); a mensagem já era a mesma.

Linha datada (17/12/2026): `historicoPrincipal` e `exportChat` alinhados à fiel
(`sidechat-host.cjs:22-51`, `chat-export-host.cjs:56-65`): leem o descritor
nativo, fazem flush do turno em voo (`service.cjs:265-273`), resolvem anexos com
o leitor portado (`conversation-attachments.cjs:223-242`) e não caem no servidor;
descritor ausente/corrompido segue `readNativeConversation`/`recoverNativeConversation`
(`recordMissing` ou `Descritor de sessão inválido` + `CLAUDE_DESCRIPTOR_INVALID`).
Vermelho 17/23 (6 falhas) → verde 23/23, relacionados 108/108, `npm test`
1072/1069/0/3, `check` 415, `verify:fidelidade` 673, gerador 2× inalterado
(`shim inalterado`), `casca.html` sha256 `94b636ab…`; commit local sem push.
