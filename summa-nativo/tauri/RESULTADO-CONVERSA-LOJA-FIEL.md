# Resultado — conversa principal na mesma loja da fiel 1.5.3 (`conversa-loja-fiel`)

Data: **17/12/2026**
Worktree: `/Volumes/Hd 1tb/summa-slices/turno-reabrir` — branch `t3/conversa-loja-fiel` (base `a6897b82`)
Fiel lida só em leitura: `~/Developer/summa/desk`.

## 1. Onde a fiel 1.5.3 guarda a conversa principal

Um dono por decisão:

| Decisão / campo | Fiel (arquivo:linha) | Quem lê | Quem grava |
|---|---|---|---|
| Caminho do descritor: `runtime/conversations/(opencode\|claude)-<uuid>.json`; nome e UUID do descritor | `src/agents/conversations.cjs:90-101` (`conversationsDir`, `descriptorName`, `descriptorPath`) | `readNativeConversation` `src/agents/conversations.cjs:177-209`; `conversationEngine`; `sessionInfo` `tutor-engine-host.cjs:211-214` | `createNativeConversation` `src/agents/conversations.cjs:230-276` (tmp + publicação exclusiva; nunca sobrescreve; devolve o caminho); `updateNativeConversation` `:281-...` (patch válido atômico, `null` remove opcionais) |
| Campos do descritor (metadados, `messages`, `importedPrefixLength`, `model`, `effort`, `preview`, `origin`, `handoff`, `nativeSessionId`, `nativeEstablished`, `turnMarks`) | `src/agents/conversations.cjs:242-256` (criação); `:288-...` (patch: `nativeSessionId` imutável depois do 1º, `model`/`effort`/`preview` etc.) | `readNativeConversation` / `descriptorCache` `tutor-engine-host.cjs:154,211-214`; `previewFile` `tutor-engine-host.cjs:261-263` | `native-persistence.cjs:55-60` (`onMessages` grava `messages`/`importedPrefixLength`/`preview`; `onSelection` grava `model`/`effort` no descritor); `service.cjs:265-269` (`flush` → `onMessages`); `conversations.cjs:457-477` (`recoverNativeConversation`: sidecar `.turn` → `messages`/`delivery.uncertain`); `conversation-turn.cjs:284-296` |
| Identidade `ses_` do OpenCode: nasce `nativeSessionId: null`, servidor cunha no `POST /api/session` sem `id`, grava uma vez | `src/agents/native-identity.cjs:7-13`; `opencode-adapter.cjs:191-213` (`admitSession`: GET se `resume`; POST com `id` para readotar ou sem `id` para cunhar; `adoptSession` grava) | `sessionInfo` (`nativeSessionId`/`engine`/`preview`/`model`/`origin`/`handoff`) `tutor-engine-host.cjs:211-214` | `updateNativeConversation` (`nativeSessionId`/`nativeEstablished`) `src/agents/conversations.cjs:289-293` |
| Pasta da conversa: `runtime/opencode-workspaces/<record.id>` (`record.id` = UUID do descritor), `location.directory` do `POST /api/session` | `tutor-engine-host.cjs:226-238` (`prepareNative`, `:230` pasta), `:249-253` (`prepareSide`, `:251` pasta), `:142-144` (`newSessionPath` devolve descritor) | `prepareOpenCode` / `prepareOpenCodeSide` | `admitSession` `opencode-adapter.cjs:204` (`location.directory`) |
| Transcrição importada (`importedTranscript` / `importedPrefixLength`) ao retomar opencode não estabelecido com mensagens | `tutor-engine-host.cjs:232-235` (`prepareNative`) | `openCodePrompt` `tutor-engine-host.cjs:241-243` (`transcript`) | `updateNativeConversation` no próprio descritor `:235` |
| Lista e corrente da matéria: `desk.json` (`estado.json` no porte) tem `session`, `courseId`, `courseStates[curso].session` e `courseStates[curso].sessions = [{path, started, preview}]` | `course-state-host.cjs:63-75` (`courseSessions` lê `courseStates[id].sessions` + `live.session`, filtra `existsSync`, mescla `sessionInfo`, ordena por `started` desc); `:76-80` (`rememberSession`); `:82-96` (`persist`: grava `courseStates[c].session = live.session` e `.sessions = courseSessions()`); `:143-147` (`deskPayload`: `session`, `courseId`, `courseStates`); `:148-164` (`applyCourse`: `live.session = resumeSession(saved.session, live.courseId)`) | boot `src/boot-host.mts:111-134` (`state = desk.json`; `let session = state.session || ''`), `:225` (`live.session = resumeSession(live.session, live.courseId)`); `courseSessions`; `sessionInfo` `tutor-engine-host.cjs:211-214` | `persist` / `deskPayload` (grava `desk.json` atômico; falha conta no watchdog `course-state-host.cjs:97-118`); `applyCourse` / `persist` na troca de matéria e `open-session`/`new-session` (`session-library-host.cjs:87-90,102-123`) |
| Boot: lê `state.session`, valida/retoma pelo motor visível e nativo; sem sessão válida cria descritor novo (`newSessionPath`); matéria nova usa `courseStates[id].session` | `src/boot-host.mts:134,225`; `tutor-engine-host.cjs:149-153` (`resumeSession`: `!file` ou motor invisível/não nativo → `newSessionPath`); `course-state-host.cjs:148-164` (`applyCourse`) | `initialData` / `connect` / `conversations` | `newSessionPath` → `createNativeConversation`; `persist` |
| Exportação: lê o descritor da sessão corrente (ou `recoverNativeConversation` sem ponte); ausente/corrompido → `recordMissing` / erro de descritor inválido; nunca busca servidor | `chat-export-host.cjs:55-64` (`:59` read/recover de `live.session`; `:60` `err.opencode.recordMissing`; `:62` resolve anexos; `:64` markdown) | `chat-export-host.cjs` | só o arquivo de exportação |
| Biblioteca de conversas: autorizadas = `courseSessions()` da matéria viva + `courseStates[c].sessions` das outras + índice livre não promovido; `preview`/`engine` vêm de `sessionInfo` ou `previewFile` (descritor); identidade `chat-<sha256([courseId, rel])[:32]>`; rótulos em `chat-library.json` | `session-library-host.cjs:46-61` (`libraryAuthorizedChats`), `:82-90` (`openSessionWithinNav`: só `courseSessions`, `live.session = file`, `persist`), `:94-101` (`library-chats`/`library-chat-update`/`library-chat-open`); `src/study-data/chat-library.cjs:13-19` (`identity`), `:34-50` (`list`), `:52-56` (`resolve`), `:58-71` (`update`, atômico) | `desk.libraryChats/Open/Update` no porte | `chat-library.cjs:update` grava `chat-library.json`; `open-session`/`new-session` persistem estado |
| Chat lateral escopado pela sessão principal (caminho do descritor) + matéria | `sidechat-manager.cjs:148` (`resolve`), `:223` (`activate`), `:236` (`routeEvent`), `:473-476` (`open` procura `mapping[ctx.session]` e confere `mainSession`/`courseId`) | `sidechat-manager` | descritor/index em `sidechats/` |

No porte, `estado.json` é o equivalente isolado do `desk.json`; a UI/renderer e o Rust já falam por `casca_gravar_estado` (`estadoJson`) e `casca_conversa_*`.

## 2. O que mudou

- **Novo dono da lista/corrente** `casca-real/loja-sessoes.mjs`: fábrica `criarLojaDeSessoes` com
  `caminhoAtualDoCurso`, `sessaoSalvaDoCurso`, `estadoDoCurso`, `listaDoCurso`, `lembrarSessaoAtual`,
  `gravarSessaoAtual`, `definirCorrenteDoCurso`, `novaSessao`, `resumirSessao`, `proximoNumeroLocal`,
  `infoDaSessao`, `previewDaSessao`, `publicoDeCaminho`, `atualizarDescritor`, `lerRegistro`,
  `existeNoDisco`; helpers de caminho/UUID/rótulo (`caminhoDoDescritorConversa`,
  `ehCaminhoDeConversaNativa`, `uuidDoCaminhoConversa`, `rotuloDaSessao`, `sessaoPublica`).
  - Descritor em `conversations/opencode-<uuid>.json` é dono dos metadados
    (`id`, `nativeSessionId`, `nativeEstablished`, `engine`, `courseId`, `started`, `preview`,
    `model`, `effort`, `origin`, `handoff`, `messages`, `importedTranscript`, `importedPrefixLength`,
    `turnMarks`, `delivery`), lido/gravado via `loja-conversa.mjs` (`lerConversaNativa`/`recuperarConversaNativa`/`gravarConversaNativa`/`atualizarConversaNativa`).
  - `estado.json` guarda só `session` e `courseStates[curso].session`/`.sessions = [{path, started, preview}]`
    (forma fiel `course-state-host.cjs:63-96,146-164`), sem `sessions`/`current` em `tutor-sessoes.json`.
  - Caminho de sessão agora é **absoluto**: `${dirCasca}/conversations/opencode-<uuid>.json`; o token antigo
    `tutor/<uuid>` só é aceito na compatibilidade de leitura de `openSession`/`resumirSessao`.
- **`apoio-shim.mjs`**:
  - removidas `lerLojaTutor`/`lerLojaSessoes`/`gravarLojaSessoes`/`garantirDescritorSessao`/`sincronizarDescritorSessao`;
  - `sessaoCorrenteCompleta`, `connect`, `newSession`, `openSession`, `conversations`, `exportChat`,
    `retryLastTurn`, `compact`, `sessoes` passam pela loja nova;
  - `sessaoCorrenteCompleta`/`openSession` leem descritor com `{recuperar:true}` (sidecar `.turn` →
    `uncertain`, `pendingMessages` dobrados no descritor, forma fiel `conversations.cjs:457-477`);
  - `openSession` admite/retoma pelo descritor; `newSession` cria descritor novo via
    `criarConversaNativa`/`gravarConversaNativa` (inclusive `alocarCaminho:true` para a Livre, sem trocar
    corrente/lista de matéria); `carryFrom` grava `importedTranscript`/`origin`/`handoff` já na criação
    (`conversations.cjs:230-256`);
  - `exportChat` lê o descritor da corrente (`chat-export-host.cjs:55-64`), ausente → `recordMissing`;
  - `selecaoSalvaTutor`/`definirSelecaoTutor` leem/gravam `model`/`effort` no descritor da corrente
    (`native-persistence.cjs:58-60`), não mais `selecao` em `tutor-sessoes.json`.
- **`shim-boot.mjs`**:
  - instância `sessoes` sobre `estadoEmMemoria` (ler/aplicar/gravar estado via `gravarEstadoComAviso`);
  - boot `sincronizarSessaoDoBoot`: lê `estado.session`, valida/retoma por `resumirSessao` (se ausente,
    inválida ou invisível, cria descritor novo e grava `session`/`courseStates` só quando mudou); `popularSessoesDoEstado`
    monta `session`/`sessions` do payload pelo estado + descritores;
  - `trocarCursoLivre`: persiste corrente/lista no curso antigo, escolhe `courseStates[id].session` validado
    por `resumirSessao`, aplica em `sessaoAtualVar` e grava estado; na Livre guarda/restaura o retrato da matéria;
  - `autorizadasBiblioteca` reescrita sobre `sessoes.listaDoCurso` + índice livre + legado não adotado;
    `conversations()` da Livre lê prévia do descritor (`previewDaSessao`), sem `tutor-sessoes.json`;
  - retomada legada: `adotarConversaLegadaOpencode` copia o descritor validado para
    `conversations/opencode-<uuid>.json` se ainda não existe (não sobrescreve), adota `nativeSessionId` existente
    ou cunha `ses_local_N`, carimba `importedTranscript` só em não estabelecida (`tutor-engine-host.cjs:226-238`);
    estado/corrente via `definirCorrenteDoCurso`; `mesclarCargaRetomada` grava a mescla no descritor vivo;
    `leitorLegado` recebe `dirCasca` para distinguir `sidechats/` vivos de legados;
  - `settings`: garante sessão admitida (`nativeSessionId` no descritor; `admitSession` fiel
    `opencode-adapter.cjs:191-213`) antes de ler `serverId`/aplicar modelo;
  - `instrucoesFatos`/prompt leem `importedTranscript` do descritor atual; `sincronizarPromptTutor` publica
    uma vez por sessão/condição de MCP.
- **Outros módulos**:
  - `loja-conversa.mjs`: `nomeDeConversaNativa` aceita caminho absoluto/relativo (usa o basename gerenciado);
  - `loja-lateral.mjs` + `sidechat-shim.mjs`: aceitam `mainSession` absoluto quando está em
    `<dirCasca>/conversations/` (conversa principal viva); caminho absoluto de outra raiz continua legado;
  - `leitor-host.mjs`: mesma distinção por `dirCasca` ao separar `sidechats/` vivos de legados;
  - `biblioteca-shim.mjs`: comentário atualizado (autorizadas vêm do estado + descritores);
  - `scripts/gerar-shim-casca.mjs`: embute `loja-sessoes.mjs` (após `loja-conversa.mjs`) e o remove da lista de
    imports; `casca.html` regenerado (shim novo embutido).
- **Testes**:
  - novo `tests/casca-conversa-loja-fiel.test.mjs` (4 testes comportamentais);
  - novo helper `tests/ajuda-estado-loja.mjs` (captura `casca_gravar_estado`, embrulha `invoke` fake e monta visão
    `{current, sessions}` a partir do estado + descritores para os testes existentes);
  - testes existentes adaptados conforme seção 6; nenhum teste grava ou exige escrita nova em `tutor-sessoes.json`.

## 3. `estudo/tutor-sessoes.json`: o que fica parado e o que uma futura migração precisa

Nesta fatia **não foi migrado nem apagado**. O porte não o lê nem grava mais para a conversa principal; os
testes novos/adaptados verificam que o arquivo permanece byte a byte igual quando existe (inclusive como
isca em `casca-conversa-loja-fiel`, `casca-descritor-conversa-fiel` e `casca-retomada-legada`).

O que pode ficar nele (formato antigo do porte):
- `counter`, `current` (id `ses_local_N` ou antigo `ses_`), `sessions[]` com
  `{id, path: "tutor/<uuid>", label, preview, started, engine, origin, model, courseId, instruida,
  nativeSessionId?, legadoRaiz?, mensagensLegadas?, importedTranscript?, importedPrefixLength?}`;
- `selecao` (modelo/esforço), `resumos` (resumo/compactação antigos), `sondaSinal` (sinal de sonda de estrutura).

O que uma fatia futura de migração precisa fazer (sem perder dados):
1. Para cada `sessions[]`/`current` antigo: resolver o UUID do descritor (`id` UUID ou derivar de
   `path`/`legadoRaiz`), garantir `conversations/opencode-<uuid>.json` (copiar de `legadoRaiz`/leitor legado ou
   criar descritor novo com `createNativeConversation`), levando `preview`, `started`, `courseId`, `engine`,
   `origin`, `model`; mover `mensagensLegadas`/`importedTranscript` para `messages`/`importedTranscript` do
   descritor (e `importedPrefixLength`); converter `nativeSessionId` (ou cunhar/validar `ses_local_N`) no
   descritor; `selecao` → `model`/`effort` no descritor da corrente (e/ou `modelLast`/`modelDefault` no estado,
   conforme a fiel `native-persistence.cjs:58-60` e `tutor-engine-host.cjs:137-138`).
2. Reescrever `estado.json`: `session = <dirCasca>/conversations/opencode-<uuid>.json`;
   `courseStates[curso].session` e `.sessions = [{path, started, preview}]` por matéria (curso derivado do
   descritor ou do registro legado; preservar todas as sessões de cada matéria); atualizar `activeCourseId` se
   necessário. Não indexar Livre na lista de matéria.
3. Tratar colisões/idempotência: descritor já existente não é sobrescrito; repetir a migração tem que produzir o
   mesmo estado; arquivo antigo só é removido/arquivado depois de verificação byte a byte dos descritores e do
   estado, preservando backup.
4. `resumos`/`instruida`/`digest` antigos não têm campo equivalente direto na fiel (resumo é compactação do
   serviço; `transcript` já vive no descritor) — decidir descarte documentado ou conversão para
   `messages`/`importedTranscript` só quando houver conteúdo de conversa real.
5. `sondaSinal` é sinal de sonda de estrutura (`scripts/provar-tauri-opencode-estrutural.mjs`), não conversa:
   migrar o sinal para outro arquivo/canal antes de remover `tutor-sessoes.json`; até lá `shim-boot.mjs` mantém
   só essa leitura de sinal (sem escrita).

## 4. Vermelho / verde

- **Novo teste comportamental** `tests/casca-conversa-loja-fiel.test.mjs`:
  - **vermelho**: rodado contra a árvore base (`git archive HEAD` de `casca-real` em diretório temporário
    apagado em seguida) → `tests 4 / pass 0 / fail 4` (boot lia `summa-nativo-b3`, `newSession` devolvia
    `tutor/<uuid>`, sem descritor/estado da fiel);
  - **verde** nesta árvore → `tests 4 / pass 4 / fail 0` (boot escolhe corrente do estado e ignora
    `tutor-sessoes.json`; boot sem sessão válida cria descritor e grava `session`/`courseStates`; nova conversa
    entra na loja e mantém a anterior, export e retomada; troca de matéria restaura a corrente de cada matéria).
- Durante a adaptação, os testes existentes que ainda liam a loja antiga ou assumiam `tutor/<uuid>` ficaram
  vermelhos (ex.: `casca-loja-principal-fiel` 4 falhas de asserção antiga, `casca-b11-r10` 1, `casca-retomada-legada` 4,
  `casca-tutor` 7, `casca-b11-biblioteca-restante` 3, `casca-b11-r2-biblioteca` 3, `casca-b11-exportchat` 3,
  `casca-leitor-conversas` 2, `casca-xournal-e2e-sonda` 2, `casca-pasta-por-conversa` 2, além de regressões reais
  corrigidas no caminho: `loja-lateral` rejeitando `mainSession` absoluto vivo, `openSession` regravando descritor
  antigo e falha de import de `ehCaminhoDeConversaNativa`/`caminhoDoDescritorConversa`). Todos verdes ao fim.
- Suíte completa verde: ver seção 5.

## 5. Gates

Todos rodados em bash no worktree (`cd /Volumes/Hd 1tb/summa-slices/turno-reabrir/summa-nativo/tauri`):

- `npm test`: **exit 0** — `tests 1088`, `pass 1085`, `fail 0`, `cancelled 0`, `skipped 3`, `todo 0`
  (`skipped 3` são testes pré-existentes marcados skip; nenhum novo).
- `npm run check`: **exit 0** — `check: sintaxe ok em 422 arquivos.`
- `npm run verify:fidelidade`: **exit 0** — `verify:fidelidade: ok — 673 arquivos conferem com desk/src v1.5.3
  (nenhum byte divergiu).`
- Gerador `node scripts/gerar-shim-casca.mjs` 2×:
  - 1ª: CSP `sha256-IvCEf9PDMgV3G9liFf3X4SSzYMZY9u5EaE5KASmwB8s=` → `sha256-/zMAV7iM4heGohyI9/e9XelsUEMmBlwJE15g16EtFho=` (3 ocorrências);
  - 2ª: **`gerar-shim-casca: shim inalterado (sha256-/zMAV7iM4heGohyI9/e9XelsUEMmBlwJE15g16EtFho=)`**;
  - `shasum -a 256 casca.html`: `91d25afd66757c5a6dbaf22281ada34b96bbf3f8227cd747a09ff6833ae2a74f`.
- Rust não foi tocado; `cargo test` não rodado; sem build/app/fiel/rede; `node_modules` (symlink) e
  `package.json`/lock intocados.
- Commit local sem push; hash e árvore limpa informados na resposta final.

## 6. Testes existentes alterados — cada asserção mudada com a linha da fiel

Legenda das citações repetidas (sempre `~/Developer/summa/desk/`):
- **P** — descritor/caminho/estado: `src/agents/conversations.cjs:90-101` (dir/nome/caminho do descritor),
  `:177-209` (leitura), `:230-276` (criação atômica/exclusiva), `:281-...` (patch);
  `src/boot-host.mts:111-134,225` (`state.session`/`live.session = resumeSession(...)`);
  `tutor-engine-host.cjs:142-153` (`newSessionPath`/`resumeSession`), `:230` (pasta `record.id`),
  `:251` (pasta lateral `record.id`); `course-state-host.cjs:63-75` (`courseSessions`),
  `:76-80` (`rememberSession`), `:82-96` (`persist`: `session`/`sessions`), `:146` (`deskPayload`: `session`,
  `courseStates`), `:148-164` (`applyCourse`: `courseStates[id].session`);
  `src/agents/native-persistence.cjs:55-60` (`onMessages`/`onSelection`: `messages`/`model`/`effort`);
  `src/agents/conversations.cjs:242-256` (campos do descritor, `nativeSessionId`, `model`/`effort`);
  `tutor-engine-host.cjs:211-214` (`sessionInfo` lê descritor), `:261-263` (`previewFile` lê descritor);
  `tutor-engine-host.cjs:226-238` (`prepareNative`: `importedTranscript`/prefixo);
- **A** — `opencode-adapter.cjs:191-213` (`admitSession`: GET/POST com id ou sem id, servidor cunha/grava);
  `src/agents/native-identity.cjs:7-13` (`nativeSessionId` nasce `null` e o servidor cunha uma vez);
- **E** — `chat-export-host.cjs:55-64` (export lê/recover descritor; ausente → `err.opencode.recordMissing`);
- **L** — `session-library-host.cjs:46-61` (autorizadas por `courseSessions`/`courseStates[c].sessions`/livre;
  `preview`/`engine` de `sessionInfo`/`previewFile`), `:82-90` (`openSessionWithinNav` só `courseSessions`),
  `:94-101` (`library-chats`/`update`/`open`); `src/study-data/chat-library.cjs:13-19` (`identity`),
  `:34-50` (`list`), `:58-71` (`update` atômico);
- **R** — `src/agents/conversations.cjs:457-477` (`recoverNativeConversation` funde sidecar `.turn` em
  `messages`/`delivery.uncertain`), `src/agents/conversation-turn.cjs:284-296`; `service.cjs:265-269`
  (`flush` → `onMessages`), `:294-295` (`get_messages`: servidor só substitui com `historyComplete` e
  `list.length >= this.messages.length`);
- **S** — `sidechat-manager.cjs:148,223,236,473-476` (escopo `mainSession` = sessão principal e matéria);
- **W** — `course-state-host.cjs:97-118` (contador `deskSaveFailures`/`onDeskSaveStuck`: aviso na 3ª falha,
  limpa no primeiro sucesso);
- **H** — `src/history-identity.cjs:80` (identidade/registro do histórico usa `session`).

Arquivos alterados:

- **`tests/casca-b11-biblioteca-restante.test.mjs`**
  - `caminhoCriado` passou de `loja.sessions[0].path` (tutor-sessoes) para `dados.session` (estado/descritor),
    mantendo a asserção de que a sessão de partida está em `conversations()` — **P**.
  - prévia Livre: em vez de `sessions[].preview` em `tutor-sessoes.json`, altera `preview` no descritor da
    conversa livre e relista; `previa` vem do descritor (`previewDaSessao`/`previewFile`) — **P**
    (`tutor-engine-host.cjs:261-263`, `session-library-host.cjs:53`).
  - conversa livre vs. matéria: caminho da conversa da matéria vem de `estado.courseStates['curso-b1'].session`/
    `.sessions`, e `openSession` da Livre continua recusado fora da matéria — **P** (`course-state-host.cjs:63-75,146,148-164`;
    `session-library-host.cjs:82-90`) e **L** (`:46-61`).
  - título do teste ajustado de "prévia da loja do tutor" para "prévia do descritor da conversa".
- **`tests/casca-b11-exportchat.test.mjs`**
  - "exportChat sem conversa na loja": remove `tutor-sessoes.json` → passa a remover o descritor
    `opencode-<uuid>.json` da corrente; continua esperando o texto fiel de `recordMissing` (pt e en) — **E**
    (`chat-export-host.cjs:59-60`).
  - "window.desk.exportChat sem sessão corrente": idem, remove/restaura descritor (não `tutor-sessoes.json`) — **E**.
  - fake do boot ganhou `estadoJson` com `session`/`courseStates` e `casca_gravar_estado`; asserções de
    exportação (cabeçalho, Markdown, `saved/file`) inalteradas — **E** e **P** (`course-state-host.cjs:146-147`).
- **`tests/casca-b11-r10.test.mjs`**
  - teste da loja de sessões reescrito: antes `newSession` com `casca_estudo_gravar(tutor-sessoes.json)` falhando
    checava `falhas=['tutorSessoes.gravar',...]`/`sucessos`; agora usa `shim-boot` real com `casca_gravar_estado`
    falhando e verifica `avisos=[true]` após 3 falhas, `estadoJson=null`, `avisos=[true,false]` no 1º sucesso,
    `salvo.session === quarta.session` e `courseStates['curso-b1'].sessions.length === 4`; caminho regex
    `^tutor/...` → `/conversations/opencode-...json$` — **W** (`course-state-host.cjs:97-118`) e **P**
    (`course-state-host.cjs:63-75,146`, `src/boot-host.mts:134,225`, `tutor-engine-host.cjs:142-153`).
  - título/comentário do arquivo atualizados de `tutor-sessoes.json` para `session`/`courseStates`.
- **`tests/casca-b11-r2-biblioteca.test.mjs`**
  - antes semeava `tutor-sessoes.json` com 2 sessões (`ses_local_1/2`) e `desk.libraryChats()` lia esses campos;
    agora semeia `estado` (`session`/`courseStates['curso-b1'].session/sessions`) + 2 descritores
    `conversations/opencode-<uuid>.json`, com `desk.init()` antes; contagem/listagem (2 linhas, títulos das
    prévias, `update` grava `chat-library.json`, `open` desligado rejeita) verificadas contra estado/descritores —
    **L** (`session-library-host.cjs:46-61,94-101`; `chat-library.cjs:13-19,34-50,58-71`) e **P**
    (`course-state-host.cjs:63-75,146`, `src/agents/conversations.cjs:242-256`).
  - fake de estudo fechado passou de `['tutor-sessoes.json','chat-library.json']` para só `chat-library.json`
    (o estado agora vai por `casca_gravar_estado`) — **L** (`session-library-host.cjs:94-95`).
  - bloco embutido do `casca.html`: semeia `estadoJson` + descritores e chama `deskEmbutido.init()`; a asserção
    (`linhas.length === 2`, sem ReferenceError) permanece — **L**/**P**.
- **`tests/casca-b11-r8-popular-historico.test.mjs`**
  - troca de conversa: `idEsperado('tutor/ses_local_N', ...)` → `idEsperado(caminhoN, ...)` com
    `caminhoN = <raiz>/conversations/opencode-<uuid>.json`; `openSession('tutor/...')` → `openSession(caminho)`;
    `openSession(SESSAO)` → `openSession(caminho1)`; ids de mídia/histórico passam a usar o caminho do descritor —
    **H** (`history-identity.cjs:80`) e **P** (`conversations.cjs:90-101,177-209,230-241`; `src/boot-host.mts:134,225`;
    `tutor-engine-host.cjs:142-153`).
- **`tests/casca-biblioteca-boot.test.mjs`**
  - teste de anotações/rodadas legadas: a chave de `exam-rounds.json` deixou de ser literal
    `sha1(['curso-b1','sessao-b7'])` e passou a `sha1(['curso-b1', inicial.session])` (a sessão bootada pelo
    estado/descritor); asserções de `studyNotesRead`/`examRound` inalteradas — **P** (`src/boot-host.mts:134,225`;
    `tutor-engine-host.cjs:149-153`).
- **`tests/casca-boot-catalogo.test.mjs`**
  - `dados.session` regex `^tutor/<uuid>$` → `/conversations/opencode-<uuid>.json$` (Livre com tutor aloca
    descritor nativo) — **P** (`tutor-engine-host.cjs:142-144`, `src/boot-host.mts:225`, `conversations.cjs:90-101,230-241`).
- **`tests/casca-caderno-anotacoes.test.mjs`**
  - primeira leitura de `pendingInit`: esperado `'tutor/ses_local_1'` → caminho absoluto do descritor
    `CAMINHO_SESSAO`; fake passa a servir `estadoJson` + descritor via `casca_conversa_ler` — **P**
    (`src/boot-host.mts:134,225`; `tutor-engine-host.cjs:149-153`).
- **`tests/casca-conversa-descritor-leitura.test.mjs`**
  - nenhuma asserção mudou de texto; `lojaTutor()` deixou de ler `tutor-sessoes.json` e passa a ler
    `estado` + descritores via `lojaTutorDaFila` (e `invoke` embrulhado para capturar `casca_gravar_estado`) —
    **P** (`course-state-host.cjs:63-75,146`; `src/boot-host.mts:134,225`).
- **`tests/casca-conversa-turno-final.test.mjs`**
  - idem: asserções inalteradas, fonte `lojaTutor()` agora estado+descritor — **P**/**S** (`course-state-host.cjs:63-75,146`;
    `conversations.cjs:90-101`; `sidechat-manager.cjs:148,223,236,473-476`).
- **`tests/casca-descritor-conversa-fiel.test.mjs`**
  - `carga.session`: `` `tutor/${registro.id}` `` → `registro.path` + `registro.path === caminhoDoDescritor(registro.id)`
    — **P** (`conversations.cjs:90-101,230-241`; `tutor-engine-host.cjs:142-153`; `src/boot-host.mts:134,225`).
  - teste de migração de entrada antiga reescrito: removidas as asserções de que `tutor-sessoes.json` migrava
    (UUID, `nativeSessionId`, `path tutor/...`, `current`, `registroId`, readmissão do `ses_antigo_1`) e de
    idempotência de reescrita; agora afirma que `connect` usa descritor/estado, que a entrada antiga de
    `tutor-sessoes.json` não aparece, e que `tutor-sessoes.json` fica byte a byte parado — **P**
    (`src/boot-host.mts:134,225`; `tutor-engine-host.cjs:149-153`; `conversations.cjs:99-101,230-276`).
  - lateral antigo do porte (`sidechats` antigo): mapping/`mainSession`/`context.mainSession` passam de
    `'tutor/ses_antigo_1'` para `carga.session` (caminho do descritor) e o lateral migrado à parte continua
    abrindo — **S** (`sidechat-manager.cjs:148,223,236,473-476`) + **P**.
  - retomada legada: busca da adotada muda de `s.legadoRaiz === ...` para `s.id === U_LEGADO`; `adotada.path` e
    `carga.session` de `tutor/<uuid>` para `caminhoDoDescritor(U_LEGADO)` — **P** (`tutor-engine-host.cjs:230`;
    `conversations.cjs:99-101,230-241`; `src/boot-host.mts:134,225`).
- **`tests/casca-historico-ordem-fiel.test.mjs`** — asserções inalteradas; `lojaTutor()` lê estado+descritores — **P**.
- **`tests/casca-historico-paginas-fiel.test.mjs`** — idem — **P**.
- **`tests/casca-leitor-conversas.test.mjs`**
  - seletor: `lista.some(l => String(l.path).startsWith('tutor/'))` → `lista.some(l => l.path === CAMINHO_PORTE)`
    e `!lista.some(l => l.path.startsWith('tutor/'))` — **P** (`course-state-host.cjs:63-75`, `conversations.cjs:90-101`,
    `src/boot-host.mts:134,225`).
  - asserções de biblioteca/legado (títulos, engines, ordem, corrompido, abertura) inalteradas; fixtures
    `estadoPorte`/`descritorPorte`, `activities.conversationId`, `sidechats` vivo (`mapping`, `mainSession`,
    `context.mainSession`) passam ao caminho absoluto do descritor; `desk.init()` roda antes — **P**/**L**
    (`session-library-host.cjs:46-61`; `tutor-engine-host.cjs:211-214,261-263`) e **S**
    (`sidechat-manager.cjs:148,223,236,473-476`).
- **`tests/casca-loja-principal-fiel.test.mjs`**
  - `loja.sessions.length === 1` com mensagem "índice em tutor-sessoes.json" → "estado guarda a lista do curso
    (`courseStates[curso].sessions`)" — **P** (`course-state-host.cjs:63-75,82-96,146`).
  - `carga.session` e `nova.session`: `` `tutor/${id}` `` → `arquivoDescritor(id)` — **P**
    (`tutor-engine-host.cjs:142-153`; `conversations.cjs:99-101,230-241`; `src/boot-host.mts:134,225`).
  - `openSession` com `nativeSessionId` nulo: antes esperava regravar o `ses_` antigo e `POST /api/session`
    com `id`; agora espera o servidor cunhar novo `ses_servidor_N` (POST sem `id`, pasta do `record.id`) e o
    descritor gravar esse `nativeSessionId` — **A** (`opencode-adapter.cjs:191-213`;
    `native-identity.cjs:7-13`), **P** (`tutor-engine-host.cjs:230`; `conversations.cjs:177-209,281-...`).
  - demais asserções de export/descritor inalteradas — **E**/**P**.
- **`tests/casca-mcp-tinta-pasta-fiel.test.mjs`**
  - asserções de caminho: `carga.session`/`nova.session` `` `tutor/<uuid>` `` → `registro.path`/`segunda.path`;
    todos os `openSession('tutor/<id>')` → `openSession(<path>)` — **P** (`conversations.cjs:90-101,230-241`;
    `tutor-engine-host.cjs:142-153,230`; `src/boot-host.mts:134,225`).
- **`tests/casca-pasta-por-conversa.test.mjs`**
  - mesmas trocas de caminho (`carga.session`, `nova.session`, `openSession`, `carga.session === primeira.path`) —
    **P** (`conversations.cjs:90-101,230-241`; `tutor-engine-host.cjs:142-153,230,251`;
    `src/boot-host.mts:134,225`).
  - retomada legada: `carga.session` de `` `tutor/${U_LEGADO}` `` → `path.join(CONVERSAS, 'opencode-<uuid>.json')` — **P**
    (`tutor-engine-host.cjs:230`; `conversations.cjs:99-101,230-241`).
- **`tests/casca-prova-b11.test.mjs`**
  - `dados.session` regex `^tutor/<uuid>$` → `/conversations/opencode-<uuid>.json$` — **P**
    (`tutor-engine-host.cjs:142-144`; `conversations.cjs:90-101,230-241`).
- **`tests/casca-r12-followup.test.mjs`**
  - boot desligado: `dados.session` esperado `'tutor/ses_local_1'` → caminho absoluto do descritor; `started`
    vem do estado/descritor; módulo fresco `?boot-desligado` para ler o `estadoJson` semeado (mesma forma fiel);
    fixtures descritor/estado substituem `tutor-sessoes.json` — **P** (`src/boot-host.mts:111-134,225`;
    `course-state-host.cjs:63-75,149-157`; `tutor-engine-host.cjs:149-153`; `conversations.cjs:177-209`).
- **`tests/casca-retomada-legada.test.mjs`**
  - `carga.session` da legada: `` `tutor/${U_OPENCODE}` `` → `CAMINHO_OPENCODE` — **P**
    (`tutor-engine-host.cjs:230`; `conversations.cjs:90-101,230-241`; `src/boot-host.mts:134,225`).
  - `eventos` de `agent_start`: `conversationId` `` `tutor/${U_OPENCODE}` `` → `CAMINHO_OPENCODE` — **P**
    (`src/boot-host.mts:134,225`; `conversations.cjs:90-101`).
  - para o turno liquidar como no app, o teste agora emite os quadros SSE `session.text.ended` e
    `session.execution.succeeded`; a resposta é dobrada no descritor pelo turno (antes o teste dependia de
    `tutor-sessoes`/mescla indireta) — **R** (`service.cjs:265-269`; `native-persistence.cjs:55-56`;
    `conversations.cjs:457-477`).
  - persistência: asserções que liam `tutor-sessoes.json` (`adotadas`, `adotadas[0].id/nativeSessionId/path/
    mensagensLegadas/courseId`, `loja.current`, sessão própria `ses_local_1`/`tutor/ses_local_1`) trocadas por:
    descritor adotado `opencode-U_OPENCODE.json` com `id`, `nativeSessionId`, `messages.length === 4`,
    `courseId === 'calculo-legado-real'`; `estado.session === CAMINHO_OPENCODE`; lista
    `courseStates['calculo-legado-real'].sessions` com uma entrada adotada e a sessão própria preservada;
    `tutor-sessoes.json` antigo intacto; seletor/biblioteca filtram por `CAMINHO_OPENCODE`/título; legado intacto —
    **P** (`tutor-engine-host.cjs:226-238`; `native-persistence.cjs:55-60`; `conversations.cjs:230-256,457-477`;
    `course-state-host.cjs:63-75,82-96,146`; `src/boot-host.mts:134,225`) e **L** (`session-library-host.cjs:46-61`).
  - não estabelecida sem `ses_`: adotada lida do descritor (não de `loja.sessions`), `carga.session ===
    CAMINHO_NAO_ESTABELECIDA`; continuam `id`, `nativeSessionId` cunhado, `importedTranscript`/prefixo e prompt —
    **P**/**R** (`tutor-engine-host.cjs:226-238`; `native-identity.cjs:7-13`; `opencode-adapter.cjs:191-213`).
- **`tests/casca-turno-anexos-fiel.test.mjs`**, **`casca-turno-entrega-principal.test.mjs`**,
  **`casca-turno-historico-fiel.test.mjs`**, **`casca-turno-mensagens-fiel.test.mjs`**,
  **`casca-turno-reabrir-fiel.test.mjs`**, **`casca-turno-sidecar-fiel.test.mjs`**,
  **`casca-turnos-conversa-fiel.test.mjs`** — nenhuma asserção mudou de texto; `lojaTutor()` e o `invoke` fake
  passaram a ler o estado (`session`/`courseStates`) e os descritores; em `casca-turno-reabrir-fiel` o
  `criarMetodosTutor` direto ganhou `lerEstado`/`aplicarEstado`/`gravarEstado` para a sessão corrente — **P**
  (`course-state-host.cjs:63-75,146`; `src/boot-host.mts:134,225`; `conversations.cjs:90-101,177-209,230-241`).
- **`tests/casca-tutor.test.mjs`**
  - `init`: `dados.session === 'summa-nativo-b3'` → regex `/conversations/opencode-<uuid>.json$` — **P**
    (`tutor-engine-host.cjs:142-153`; `conversations.cjs:90-101,230-241`; `src/boot-host.mts:134,225`).
  - `connect`: leitura de `tutor-sessoes.json` → descritor `opencode-<uuid>.json`; `nativeSessionId` esperado
    `'ses_local_1'` → `'ses_sumnativo-b3'` (o servidor cunha/grava no `admitSession`, não o id local antigo);
    `resultado.session`/`sessions[0].path` `` `tutor/<uuid>` `` → caminho do descritor — **A**
    (`opencode-adapter.cjs:191-213`; `native-identity.cjs:7-13`), **P** (`tutor-engine-host.cjs:230`;
    `src/boot-host.mts:134,225`).
  - `prompt`: `vistos[0].conversationId` `` `tutor/<uuid>` `` → `estado.session` (caminho do descritor) — **P**
    (`src/boot-host.mts:134,225`; `conversations.cjs:90-101`).
  - "tutor real sem o fake": asserções de `lojaSalva.sessions[0].nativeSessionId/id/current` e
    `lojaDepois.sessions.find(...)`/`nova.session` migradas para: `estado.session` + descritor
    (`registroSalvo.nativeSessionId === primeiraSessao`, `idSalvo` UUID, `model === 'openai/modelo-local'`,
    `registroSegunda.nativeSessionId === 'ses_abc0123456SegundaSessao'`, `nova.session === estadoDepois.session`);
    removido o ramo de erro 400 do id antigo `ses_sumnativo-b3`; `criacoes` continua 2 e `title === 'Summa'` —
    **P**/**A** (`opencode-adapter.cjs:191-213`; `native-persistence.cjs:58-60`; `conversations.cjs:242-256`;
    `course-state-host.cjs:146`; `src/boot-host.mts:134,225`).
  - "tutor real não troca a conversa antes de gravar o descritor da nova": renomeado; remove a expectativa antiga
    de erro `/Não foi possível salvar a nova conversa/` em `prompt`/`newSession` com `tutor-sessoes` falhando;
    agora boot cria a sessão inicial (`conversations/opencode-...json`), `casca_conversa_gravar` falhando faz
    `newSession` rejeitar (`disco cheio de mentira`), o estado continua na sessão inicial (sem enviar prompt),
    e após recuperar `newSession` grava descritor/estado novos e o prompt vai a
    `/api/session/ses_servidor1/prompt` — **P** (`conversations.cjs:230-276` — criação atômica/exclusiva que
    lança em falha; `tutor-engine-host.cjs:142-153` — `newSessionPath`; `course-state-host.cjs:82-96,146`) e **A**
    (`opencode-adapter.cjs:204-210`).
  - "connect com catálogo aquecendo": seleção salva deixa de ser semeada em `tutor-sessoes.json` (`selecao`) e
    passa a `model: 'opencode/gpt-5.5'` no descritor + estado, com `deskFresco.init()`; asserções
    `state.model.id === 'gpt-5.5'`, `name === 'GPT 5.5'` e leituras de catálogo mantidas — **P**
    (`native-persistence.cjs:58-60`; `tutor-engine-host.cjs:211-214`; `src/boot-host.mts:134,225`).
- **`tests/casca-xournal-e2e-sonda.test.mjs`**
  - `openSession('tutor/ses_1')` → `openSession(conexao.session)` (caminho do descritor); asserções
    `captureAvailable` mantidas; fake mínimo com `estado`/descritores/`lerEstado`/`aplicarEstado`/`gravarEstado` —
    **P** (`tutor-engine-host.cjs:142-153`; `conversations.cjs:90-101,230-241`; `src/boot-host.mts:134,225`).
  - connect concorrente: `sessaoId` extraído do caminho do descritor (`/conversations/opencode-<uuid>.json`);
    novas asserções `estado.session === um.session`, `courseStates['curso-b1'].sessions` com uma sessão no
    caminho correto e `nativeSessionId === 'ses_conc_1'` no descritor (em vez de `lojaFinal.sessions`) — **P**
    (`course-state-host.cjs:63-75,82-96,146`; `conversations.cjs:242-256`; `src/boot-host.mts:134,225`).
- **`tests/tear-rodada.test.mjs`**
  - nenhuma asserção alterada; o `invoke` do tutor principal passou a compartilhar o fake de descritores/estado
    de `montarLoja()` (sem isso o novo `novaDescricao`/`admitSession` não encontrava o descritor criado) — **P**
    (`tutor-engine-host.cjs:142-153`; `conversations.cjs:177-209,230-241`).

Novos testes/harness (não são alterações de asserção existente):
- `tests/casca-conversa-loja-fiel.test.mjs` — 4 testes comportamentais novos (seção 4), citando no próprio arquivo
  `course-state-host.cjs:63-96,146-164` e `src/boot-host.mts:111-134,223-225`.
- `tests/ajuda-estado-loja.mjs` — helper de teste; não fixa regra de produto.

## 7. Lacunas

- **`tutor-sessoes.json` não migrado** (fora do escopo por pedido): fica parado; futura migração conforme seção 3.
  O único leitor restante no shim é `lerSinalPronto` (sinal `sondaSinal` da sonda `estrutura`, `shim-boot.mjs:6344-6347`),
  que não lê dados de conversa; scripts de sonda (`scripts/provar-tauri-opencode-estrutural.mjs`) ainda semeiam
  `tutor-sessoes.json` com `sondaSinal` e `selecao` — migrar sinal/sonda numa fatia futura.
- `casca-real/loja-tutor.mjs` permanece com utilitários antigos da loja (normalização/leitura/escrita de
  `tutor-sessoes.json`) sem uso no runtime novo; só `uuidDeterministicoDe` é importado (adoção legada e testes).
  Pode ser removido/enxugado quando a migração de `tutor-sessoes.json` for concluída.
- Retomada legada copia o descritor legado para `conversations/` quando o arquivo ainda não existe (em disco real,
  montagem legada e pasta viva podem ser o mesmo arquivo; nesse caso não sobrescreve). Cópia de `sidechats/`/legado
  com `mainSession` de raiz antiga continua sendo classificada como legado, e só o caminho sob
  `<dirCasca>/conversations/` é tratado como conversa principal viva.
- Nada de Rust foi alterado; `cargo test` não foi executado (gate dispensado por não tocar Rust).
- Sem build/app/fiel/rede real; os testes usam fakes nomeados e FS temporário apagado em `test.after`.
