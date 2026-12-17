# RESULTADO — tutor-conversa-meta: metadados de `conversationData` e janela `_configuring` do `set_controls` como a fiel

Data: 2026-12-17. Worktree `/Volumes/Hd 1tb/summa-slices/tutor-compactacao`,
branch `t3/tutor-conversa-meta` (base `1b88de41`), sem push.

Linha datada de progresso (2026-12-17): fiel lida em `~/Developer/summa/desk`;
teste comportamental novo escrito antes da produção; vermelho `node --test`
6/0 (6 falhas: `caps`, OpenCode antigo, `conversationStatus` inválido/incerto e
as duas janelas de `_configuring`); verde 6/6 depois do porte; `casca.html`
regenerado pelo gerador (`CSP sha256-OH8… -> sha256-3Yl…`, 2ª execução
"shim inalterado"); gates completos verdes (`npm test` 1073/1070/0/3,
`check` 410, `verify:fidelidade` 673).

## 1. Fiel lido (`~/Developer/summa/desk`, só leitura)

### 1.1 Janela `_configuring` (`set_controls`)

| Fiel | O que define |
|---|---|
| `src/agents/service.cjs:280` | `_busy() = _sending \|\| _retrying \|\| _configuring \|\| snapshot().busy`. |
| `src/agents/service.cjs:282` | `isRunning(state)` inclui `_busy()` (logo `_configuring`), `state.isStreaming`, `state.isCompacting` e `snapshot().compacting`. |
| `src/agents/service.cjs:286` | `isTurnActive(state)` **não** inclui `_configuring` nem `_retrying` (navegação/religamento não esperam por configuração). |
| `src/agents/service.cjs:293,329-343` | `request('initialize_controls'\|'set_controls')` chama `_controls`: primeiro `canChangeControls(_busy(), false, false, uncertain)` (`:330`; recusa com `opencode.svc.waitTurn`); `initialize_controls` só faz `connect()` + `initializeControls` sem marcar `_configuring`; `set_controls` marca `this._configuring=true` (`:337`), faz `await adapter.connect()` (`:339`), `await adapter.setControls(selection, {persistSelection})` (`:341`) e solta no `finally` (`:342`). |
| `src/agents/opencode-adapter-controls.mts:214-229` | `setControls`: recusa `adapter.busy` com `opencode.svc.waitTurn` (`:215`), incrementa `selectionEpoch` (`:217`), `await adapter.connect()` (`:218`), espera `adapter.modelRecovery` (`:219`), confere no catálogo corrente (`:220-223`), faz `POST /api/session/:id/model` (`:224`), atualiza seleção/modelApplied (`:225-226`) e só então chama `persistSelection` (`:227`). |
| `src/agents/opencode-adapter.cjs:466` | `adapter.setControls` delega ao `setControls` acima; `connect()` interno já é no-op quando a ponte subiu. |
| `src/agents/service.cjs:433-434` | `_deliverPrompt`: `steering = wantsSteer && canSteer(snapshot.busy, _sending, _configuring, uncertain)`; se não é steer, `canBegin(_busy(), uncertain)` recusa com `opencode.svc.busy` (ou `uncertain`) e `notSent:true`. Logo, durante `_configuring`: envio normal e steer são recusados com `opencode.svc.busy`; `retryLastTurn` (`:385`) recusa `RETRY_BUSY`. |
| `tutor-session-ipc.cjs:141-160` | `pi-settings` faz `connect()` + `get_state` e, se `live.bridge.isRunning(current)` (inclui `_configuring`), lança `err.model.busy` (`:144`); só então chama `openCodeSettings` (`:152-160`). `openCodeSettings` só chama `set_controls` quando `change` tem `model`/`level` (`:157`); `settings({})` só chama `initialize_controls({refresh:true})` (`:155`). Depois do `set_controls` voltam `get_state`, `get_controls`, `conversationData({messages:false})` e `statsUsage()` já **fora** de `_configuring`. |
| `tutor-bridge-host.cjs:95-98` / `tutor-engine-host.cjs` | `assertIdle` usa `live.bridge.isTurnActive()` (sem `_configuring`), então troca de matéria/sessão e `pi-compact` (`tutor-session-ipc.cjs:135`) não são bloqueados por `_configuring`; `pi-settings` é. |
| `src/tutor/tutor-health.mjs:17-45` | O renderer sonda `health()`; com `S.busy`, `:41` testa `isRunning \|\| isStreaming \|\| isCompacting \|\| pendingMessageCount` para não destravar a UI; `:40` atualiza o medidor por `contextUsage`. `_configuring` aparece só como `isRunning:true` (`isStreaming`/`isCompacting` falsos). |

Resumo da janela: `_configuring` dura do início de `service._controls('set_controls')`
(antes do `connect` do adaptador, incluindo `selectionEpoch`, espera de
`modelRecovery`, conferência no catálogo, `POST /model` e
`persistSelection`) até o `finally` logo após `adapter.setControls` resolver ou
rejeitar. Não cobre `initialize_controls`/refresh, nem `get_state`,
`get_controls`, `statsUsage` e `conversationData` posteriores do
`openCodeSettings`. Marca `health.isRunning=true` (com `isStreaming=false` e
`isCompacting=false`); bloqueia `prompt` e `steer` (`opencode.svc.busy`),
`retryLastTurn` (`RETRY_BUSY`), `initialize_controls`/`set_controls` diretos
(`opencode.svc.waitTurn`) e um segundo `pi-settings` (`err.model.busy`); não
entra em `isTurnActive` (navegação e `assertIdle` de compactação não esperam).

### 1.2 Campos de `conversationData` (`tutor-engine-host.cjs:192-210`)

| Campo | Cálculo na fiel (arquivo:linha) | Quem lê na UI |
|---|---|---|
| `engine` | `engine()` da sessão corrente (`:196`), passado a `agentMetadata(kind, controls)` (`src/agents/service.cjs:34`). | `state.mjs:93-99` (`applyEngineData` grava `S.engine`; chamado por `connect-flight.mjs:151,188`, `session-labels.mjs:74`, `state.mjs:340,648`, `tutor/tutor-state.mjs:30`); gate de controle `state.mjs:117-123`, `engine-facts.mjs:53,67`, `new-session-menu.mjs:22-23`, `tutor-header.mjs:343`. |
| `caps` / `capabilities` | `agentMetadata` devolve `{engine, caps, capabilities:caps}` com o **mesmo objeto** (`service.cjs:34`). `capabilities(engine, controls)` (`:25-33`): OpenCode com `controlsSnapshot()` usa `opencodeControlCaps(modelSelection===true, effort===true)`; sem controls (ponte nula) `opencodeCaps()`; outro motor `unknownCaps()`; tira `$` e acrescenta `retryLastTurn: isOpenCode`. `opencodeCaps` = `images/permissions/steer/compact/commands/geogebra/quiz/contextUsage:true`, `autoCompaction/modelSelection/effort:false`, `reviewDraft:true`; `opencodeControlCaps(true, effort)` liga `modelSelection:true` e `effort` pelo 2º argumento (`src/generated/agentcaps.core.js:14-30`). `snapshot()` do adaptador (`src/agents/opencode-controls.cjs:155-159`) define `modelSelection: models.length>0`, `effort: models.length>0 && levels.length>0`. | `state.mjs:91-100` (`normalizeCapabilities(data.capabilities||data.caps, S.engine)`: `capabilities` é o nome congelado, `caps` é o fallback); `state.mjs:82-83,110-133` (`applyEngineFacts`: esconde `#model-field`, `#effort-field`, `#auto-compact`, trava seletores e zera medidor); `state.mjs:328,367-368,397-401`; `tutor-health.mjs:23,40`; `context-meter.mjs:34,89,101`; `chat/chat-retry.mjs:57,135,192`; `chat/chat.mjs:291` (steer). |
| `conversationStatus` | Nativo: `{uncertain: record?.delivery?.status==='uncertain' \|\| !!live.bridge?.uncertain, invalid: !record}`; não nativo/legado: `null` (`tutor-engine-host.cjs:209`). `record` é o descritor nativo lido pelo `descriptorCache` (`:197-201`; registro nulo/corrompido vira `invalid:true`; ausência de ponte com `delivery.status` `accepted`/`transmitting` chama `recoverNativeConversation`, que pode virar `uncertain`). `live.bridge.uncertain` nasce de `record.delivery?.status==='uncertain'` (`opencode-tutor-host.cjs:159,201`) e vira `true` em `delivery uncertain` ou `turn_end uncertain` (`service.cjs:92`). | `state.mjs:101-106` grava `S.conversationStatus` e `S.uncertain = !!conversationStatus.uncertain`; `connect-flight.mjs:160` toasta `tutor.uncertainDelivery`; `state.mjs:396` bloqueia troca de modelo/esforço incerta; `state.mjs:89` (`mayAdvanceQueue`); `chat/chat-events.mjs:255` também marca `S.uncertain` em `agent_settled.uncertain`; `tutor/tutor-header.mjs:317` não relê catálogo incerto. `invalid` não tem leitor no renderer; é contrato do payload (conferido em `tests/descriptor-cache-ipc.test.mjs:51,88`). |
| `detectedOpenCode` | `openCodeBinary()` (`tutor-engine-host.cjs:98-105`): env `LEARNING_DESK_OPENCODE` ou configurado ou runtime; `found && !oldOpenCode(readOpenCodeVersionSync(found)) ? found : ''` (1.x confirmado zera; versão ilegível não bloqueia). | `state.mjs:95-96` grava `S.detected.opencode` (connect/init); lido por `engine-facts.mjs:53,67` via `tutor-state.mjs:31`, `new-session-menu.mjs:22-23`, `tutor-header.mjs:343`; `setup/first-run.mjs:255-259,284-285,444`; `release-notes-ui.mjs:144-145,278`. |
| `detectedOpenCodeOldVersion` | `facts.opencodeOld \|\| ''` (`tutor-engine-host.cjs:209`); `detectTutorEngines` (`tutor-default-engine.cjs:61-62`) devolve `opencodeOld: oldOpenCode(...).text` e `opencode: ''` para 1.x. | `setup/first-run.mjs:255-259,284-285,421-444` (fatos da primeira abertura/instalador); `release-notes-ui.mjs:145,271-284`. `state.mjs:93-108` não grava esse campo em `applyEngineData`; ele vem nos payloads de setup/update além de `conversationData`. |
| `visibleEngines` | `visible()` = `visibleEngines({testMode, env})` (`tutor-engine-host.cjs:127`), e `visible-engines.cjs:19-22` devolve sempre `['opencode']` no release. | `state.mjs:522` grava `S.visibleEngines` em `applyCourseData`; `visible-engines-ui.mjs:13-14` (`S.visibleEngines` ou `['opencode']`); `setup/first-run.mjs:91`, `new-session-menu.mjs:21-23`, `tutor-header.mjs:343`, `course-conversations.mjs:106`, `main.mjs:280`. |
| `cards` | `live.cardHost ? live.cardHost.list(live.session) : []` (`tutor-engine-host.cjs:209`); `card-session.cjs:93-95` lista os cartões públicos da sessão (nota/quiz/perguntar). | `connect-flight.mjs:161`, `state.mjs:560` e `course-conversations.mjs:61,102` chamam `showHistory(messages, cards, identity)` quando há cartões; `chat/chat.mjs:86-123` filtra/ordena e desenha; `pi-connect` usa `cards` também na identidade do histórico (`tutor-session-ipc.cjs:82-88`). `health`/`settings` não têm leitor de `cards` no renderer, mas a fiel os devolve por `conversationData`. |
| `messages` | Só quando `messages:true` (default): nativo `markedMessages` (`:208-209`), legado Pi `legacyHistory` (`:203,209`); nunca em `{messages:false}` (health/settings/getConfig/pi-connect metadados). | `connect-flight.mjs:161`, `state.mjs:560`, `course-conversations.mjs:61,102`, `chat/chat.mjs:86-123`. |

## 2. Tabela campo × porte

| Campo | Fiel | Porte antes (`1b88de41`) | Porte agora |
|---|---|---|---|
| `engine` | `engine()` (`opencode` no release) | `'opencode'` em `metaTutor`; init/getConfig com `'opencode'` | mantido `'opencode'`; init/legado também com `caps`/metadados fieis. |
| `caps` | presente, mesmo objeto de `capabilities` | **ausente** em `metaTutor`/init/legado | presente em `metaTutor` (connect/health/settings/new/open/getConfig/init), mesmo objeto de `capabilities`; `caps:null` quando `capabilities:null` (`config-metodos`/`dadosIniciais`/legado). |
| `capabilities` | `capabilities(engine, controlsSnapshot)` (`opencodeCaps`/`opencodeControlCaps`) | `capacidadesTutor(niveisTutor(modelos).length > 0)` (sempre `modelSelection:true`, `effort` pelos níveis do modelo) | mantido o cálculo existente do porte (teste prévio de init exige `modelSelection:true`); `caps` agora é o mesmo objeto com `retryLastTurn:true`. Diferença residual anotada em Lacunas. |
| `conversationStatus` | `{uncertain: record.delivery==='uncertain' \|\| bridge.uncertain, invalid: !record}`; `null` não nativo | fixo `{uncertain:false, invalid:false}` em `metaTutor`/init; legado já dinâmico | `uncertain` dinâmico por conversa (memória + `delivery.status='uncertain'` no descritor/loja; marcado em erro de transporte incerto e `agent_settled uncertain`, e o envio é recusado incerto); `invalid` derivado da validade da loja/descritor (`tutor-sessoes.json`; corrompido ou sem a sessão corrente = `invalid:true`); legado mantém `{uncertain,invalid}` do leitor. |
| `detectedOpenCode` | binário achado, zerado se 1.x | `configCasca.tutorBinario` cru (inclusive 1.x) em `metaTutor`/comMeta | `''` quando `tutorVersaoAntiga` está preenchida; senão `tutorBinario`. |
| `detectedOpenCodeOldVersion` | `facts.opencodeOld \|\| ''` | **ausente** em `metaTutor`/connect/health/settings/getConfig (só init/config base) | `String(configCasca.tutorVersaoAntiga \|\| '')` em todo `metaTutor`/init/getConfig/connect/health/settings/new/open/legado base. |
| `visibleEngines` | `['opencode']` sempre | **ausente** em connect/health/settings/new/open (init/getConfig tinham) | `['opencode']` em todo `metaTutor`, init (inclusive tutor off em `dadosIniciais`/config base) e getConfig. |
| `cards` | lista pública da sessão (`cardHost.list`) | **ausente** em health/settings/getConfig; connect/new/open devolviam `Promise` (não awaited) de `capasDeSessao`; init já tinha array via `enriquecerB7` | `metaTutor` async resolve `cardList()` da conversa corrente; connect/new/open aguardam `cartoesDaSessao`; health/settings/getConfig/init devolvem array resolvido; nueva sessão não herda cartões; reabrir a sessão devolve os dela. |
| `messages` | só em `{messages:true}` | comportamento existente | inalterado (não entra em health/settings/getConfig). |

## 3. O que mudou no porte

- `casca-real/shim-boot.mjs`:
  - estado compartilhado `estadoEnviosTutor` (`_sending`/`_retrying`), `configuracoesTutorEmCurso` (`_configuring`) e `conversasComEntregaIncertaTutor`;
  - `lerLojaSessoesBrutaTutor`, `marcarConversaIncertaTutor`, `estadoConversacaoTutor`, `entregaIncertaNaConversaAtualTutor` e `cartoesDaConversaTutor`;
  - `metaTutor` agora async e devolve `engine`, `caps` (alias de `capabilities`), `capabilities`, `conversationStatus`, `detectedOpenCode`, `detectedOpenCodeOldVersion`, `visibleEngines` e `cards` resolvidos;
  - `comMetaTutorB6` usa `metaTutor([])` e preserva `session`/`sessions` existentes (Livre com caminho `tutor/ses_local_1` continua intacto); `dadosIniciais` e `config-metodos` base ganham `caps`/`detectedOpenCode` antigo/`visibleEngines`;
  - `getConfig`/`settings`/`comMetaTutorB6` aguardam `metaTutor`; `settings` marca `configuracoesTutorEmCurso` só na troca de modelo/esforço, cobrindo `escolhaDoAluno`/espera da recuperação, catálogo/compilação, `POST /model` e `definirSelecaoTutor`, e recusa um segundo `settings` concorrente com `err.model.busy` (como `pi-settings` fiel); refresh `{}` fica fora da janela;
  - `emitirParaOuvintes` marca incerteza em `agent_settled.uncertain`;
  - `montarCargaLegada` recebe `caps:null` alinhado a `capabilities:null`.
- `casca-real/apoio-shim.mjs`:
  - `metaDaConversa` aguarda `metaTutor` em connect/health/newSession/openSession; `cartoesDaSessao` aguarda `capasDeSessao` (corrige `cards` Promise);
  - `health`: `isRunning` inclui `configurandoTutor()`; log ganha `configurando=`;
  - `prompt`: recusa entrega incerta com `{sent:false, retryable:false, uncertain:true}`; recusa `configurando`/outro envio em curso com `opencode.svc.busy` (normal e steer); só manda `delivery:'steer'`/interrupt quando o steer é efetivo (turno aberto, sem envio/configuração); em erro de transporte `uncertain:true` chama `marcarEntregaIncerta` (e `tradutorTutor.recusar()`);
  - `retryLastTurn`: recusa `RETRY_BUSY` durante `_configuring` e `RETRY_UNCERTAIN` quando a conversa está incerta;
  - `enviosEmCurso` passou a usar o objeto compartilhado vindo do shim-boot.
- `casca-real/config-metodos.mjs`: o ramo legado de `construirDadosIniciais` passa por `deps.comMetaTutor` (init/getConfig/switchCourse legados com os mesmos metadados); base com `caps:null` e `visibleEngines:['opencode']`.
- `casca.html`: regenerado pelo gerador (CSP novo; shim embutido).
- `tests/casca-tutor-conversa-meta.test.mjs` novo (6 casos): metadados em init/connect/getConfig/health/settings/newSession/openSession; OpenCode antigo; `conversationStatus.invalid` com loja corrompida e recuperação; `uncertain` em erro de transporte com persistência/reabertura/nova sessão; `_configuring` marca health e bloqueia prompt/steer/segundo settings; falha do `POST /model` fecha a janela.

## 4. Vermelho / verde (saídas reais, bash, worktree)

Vermelho no HEAD `1b88de41` (teste escrito antes da produção; `node --test tests/casca-tutor-conversa-meta.test.mjs`):

```
ℹ tests 6
ℹ suites 0
ℹ pass 0
ℹ fail 6
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 235.949875
```

Falhas reais (trechos das asserções):

```
✖ metadados: caps, visibleEngines, detectedOpenCodeOldVersion e cards em todo payload de conversa
  AssertionError [ERR_ASSERTION]: connect: caps presente
  actual: undefined, expected: true
✖ metadados: OpenCode antigo zera detectedOpenCode e preserva detectedOpenCodeOldVersion como a fiel
  AssertionError [ERR_ASSERTION]: init: oldOpenCode tira o binário de detectedOpenCode
  + '/fake/opencode' - ''
✖ conversationStatus: invalid acompanha o descritor da loja e volta ao normal quando ele volta
  AssertionError [ERR_ASSERTION]: descritor corrompido: invalid
  actual: { uncertain: false, invalid: false }, expected: { uncertain: false, invalid: true }
✖ conversationStatus: incerteza de transporte marca uncertain, persiste na conversa e não vaza para a nova
  AssertionError [ERR_ASSERTION]: health: uncertain da entrega
  actual: { invalid: false, uncertain: false }, expected: { invalid: false, uncertain: true }
✖ configurando: set_controls marca isRunning até o POST /model e bloqueia envio e controles como a fiel
  AssertionError [ERR_ASSERTION]: isRunning inclui _configuring
  false !== true
✖ configurando: falha no POST /model fecha a janela de configuração
  AssertionError [ERR_ASSERTION]: Expected values to be strictly equal: false !== true
```

Verde depois da produção (`node --test tests/casca-tutor-conversa-meta.test.mjs`):

```
✔ metadados: caps, visibleEngines, detectedOpenCodeOldVersion e cards em todo payload de conversa
✔ metadados: OpenCode antigo zera detectedOpenCode e preserva detectedOpenCodeOldVersion como a fiel
✔ conversationStatus: invalid acompanha o descritor da loja e volta ao normal quando ele volta
✔ conversationStatus: incerteza de transporte marca uncertain, persiste na conversa e não vaza para a nova
✔ configurando: set_controls marca isRunning até o POST /model e bloqueia envio e controles como a fiel
✔ configurando: falha no POST /model fecha a janela de configuração
ℹ tests 6
ℹ suites 0
ℹ pass 6
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 264.084167
```

Adjacentes (tutor, transporte, compactação, notecard, exportchat, retomada legada, i18n):
`ℹ tests 157 / ℹ pass 157 / ℹ fail 0 / ℹ cancelled 0 / ℹ skipped 0 / ℹ todo 0 / ℹ duration_ms 21269.328`.

## 5. Gates (saídas reais, bash, worktree)

- Gerador 1: `gerar-shim-casca: CSP sha256-OH8FoLHKGfPz32zpUjtncg8gH+M195Sp3bA24HB7TnU= -> sha256-3Ylguz1bMzwDij4MjyadduksmppkgcJ5pB1HHYYdqN0= (3 ocorrências)`
- Gerador 2: `gerar-shim-casca: shim inalterado (sha256-3Ylguz1bMzwDij4MjyadduksmppkgcJ5pB1HHYYdqN0=)`
- `npm run check`: `check: sintaxe ok em 410 arquivos.`
- `npm run verify:fidelidade`: `verify:fidelidade: ok — 673 arquivos conferem com desk/src v1.5.3 (nenhum byte divergiu).`
- `npm test` (exit 0): `ℹ tests 1073 / ℹ suites 9 / ℹ pass 1070 / ℹ fail 0 / ℹ cancelled 0 / ℹ skipped 3 / ℹ todo 0 / ℹ duration_ms 38363.627125`
  (base `1b88de41`: 1067/1064/0/3; +6 testes novos).
- `casca.html` regenerado pelo gerador e commitado; `node_modules` permaneceu symlink; `package.json`/lock e `casca-real/src` intocados; sem build, sem app/fiel, sem rede real, sem dados reais, sem `test:janela`, sem cargo/Rust.

## 6. Lacunas honestas

- **`_configuring` × demais estados de `pi-settings`:** o porte agora bloqueia um segundo `settings` quando `configuracoesTutorEmCurso>0` (janela pedida), mas continua permitindo `settings` durante turno aberto, envio em curso ou compactação manual — a fiel recusa todos via `pi-settings` `live.bridge.isRunning(current)` (`tutor-session-ipc.cjs:144`). Manter a recusa em turno aberto quebraria testes existentes que chamam `settings` depois de um `prompt` aceito sem `settled` em `tests/casca-tutor.test.mjs`; a divergência fica registrada.
- **`prompt` durante turno aberto sem `_configuring`:** o porte mantém o comportamento anterior (aceita novo envio normal/steer enquanto o turno está aberto sem `settled`), enquanto a fiel recusa envio não-steer por `canBegin(_busy())` (`service.cjs:434`). A fatia cobre a recusa durante `_configuring` e envio em curso (`estadoEnviosTutor`), não a regra geral de turno aberto (também necessária para a suíte existente).
- **`conversationStatus.uncertain`:** no porte a incerteza nasce de erro de transporte (`uncertain:true`, p.ex. `err.opencode.unreachable`) e de `agent_settled.uncertain` (observado em `emitirParaOuvintes`, incluindo queda de SSE), persistida em `delivery.status='uncertain'` na entrada da loja e mantida em memória por conversa. Resposta HTTP não-aceita (ex. 503) continua devolvendo `{sent:false, retryable:true}` sem marcar incerteza, como os testes existentes exigem; a fiel classificaria `unconfirmed`/incerto (`opencode-delivery.cjs:113-116`) e persistiria a fase `delivery`. Também não há a máquina completa de `transmitting/accepted/settled/refused` no descritor da loja, só o suficiente para `uncertain`.
- **`conversationStatus.invalid`:** a fiel valida o descritor JSON nativo (`conversations/opencode-<uuid>.json`); o porte valida a loja/descritor próprio (`tutor-sessoes.json`: JSON parseável, `current` presente com entrada `id` e `path` válidos). Em `connect`, `sessaoCorrenteCompleta` ainda cria uma sessão nova quando a loja está ausente/corrompida, então `connect` cura para `invalid:false`; `init`/`getConfig`/`health`/`settings` expõem `invalid:true` antes disso. Sessão legada em escopo somente leitura usa o `{uncertain,invalid}` do `leitor-legado` (já existente).
- **`capabilities`:** o cálculo de valores continua o do porte (`capacidadesTutor(niveisTutor(modelos).length > 0)`: `modelSelection` sempre `true`, `effort` pelos níveis do modelo selecionado). A fiel (`agentcaps.core.js:14-30` + `opencode-controls.cjs:155-159`) devolve `opencodeCaps()` (`modelSelection:false`, `effort:false`) sem `controlsSnapshot` (ponte ainda não subiu) e só liga `modelSelection` quando o catálogo tem modelos. Não alterado para não quebrar o contrato coberto pelos testes existentes de init; a fatia adicionou apenas o alias `caps` idêntico a `capabilities`.
- **`detectedOpenCodeOldVersion`:** vem de `configCasca.tutorVersaoAntiga` (o Rust calcula com `opencode --version` em `src-tauri/src/lib.rs:463-464`); sem esse dado devolve `''`, como a fiel sem `opencodeOld`. O porte não reexecuta o binário no shim.
- **`cards`:** resolvido da loja de cartões do porte (`cards.json`) pela sessão corrente (`sessaoB7()`/`sessaoAtualVar.path`); no boot antes do connect a sessão sintética `summa-nativo-b3` é a chave (como o descritor inicial B.3), então cartões de uma sessão salva só aparecem depois de `connect`/`openSession` sincronizar a sessão. `health`/`settings` não têm leitor de `cards` no renderer, apenas a fiel os inclui no payload; `historyIdentity`/omissão de `cards` em connect inalterado não foi portado (fora da fatia).
- **`conversationStatus` legado:** `montarCargaLegada` ganhou `caps:null` alinhado a `capabilities:null` (o leitor legado ainda entrega `capabilities:null`, não um objeto de caps).
- **Sem prova de app/fiel:** comportamento provado nos testes de nó do shim e na leitura da fiel; build, execução real do app/fiel e `test:janela` não rodados por ordem do pedido; nenhum Rust alterado, então nenhum `cargo test`.
