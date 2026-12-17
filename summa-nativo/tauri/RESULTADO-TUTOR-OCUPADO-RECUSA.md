# RESULTADO — tutor-ocupado-recusa: settings/prompt ocupados, incerteza HTTP e capabilities do controlsSnapshot

Data: 2026-12-17. Worktree `/Volumes/Hd 1tb/summa-slices/tutor-compactacao`,
branch `t3/tutor-ocupado-recusa` (base `97d5f830`), sem push.

Linha datada de progresso (2026-12-17): fiel lida em `~/Developer/summa/desk`;
testes novos escritos antes da produção; vermelho `node --test
tests/casca-tutor-ocupado-recusa.test.mjs` 4/0 (4 falhas); produção portada;
verde 4/4; testes existentes ajustados com justificativa fiel; gerador 2×
(`casca.html` commitado); gates completos; commit local no branch
`t3/tutor-ocupado-recusa` (sem push; hash no relatório final).

## 1. Fiel lida (`~/Developer/summa/desk`, só leitura)

### 1.1 `settings` recusado quando ocupado (`pi-settings`/`isRunning`)

| Fiel | O que define |
|---|---|
| `tutor-session-ipc.cjs:141-148` | `pi-settings`: conecta, lê `get_state` e, em `:144`, `if(live.bridge.isRunning(current)) throw Error(message('err.model.busy'))`; a recusa vale para qualquer `change` (inclusive `{}`/refresh) e acontece antes de `openCodeSettings` (`:152-160`), logo antes de `initialize_controls`/`set_controls`/`get_state`/`get_controls`. |
| `src/agents/service.cjs:280,282` | `_busy() = _sending \|\| _retrying \|\| _configuring \|\| adapter.snapshot().busy`; `isRunning(state) = _busy() \|\| state?.isStreaming \|\| state?.isCompacting \|\| adapter.snapshot().compacting`. |
| `src/agents/service.cjs:292` | `get_state` devolve `isStreaming: !!s.busy` e `isCompacting: !!s.compacting` do `snapshot()`. |
| `src/agents/opencode-adapter.cjs:456-457` | `snapshot()` = `{busy: this.busy, compacting: Boolean(this.compactions.current), ...}`; `:390-400` o turno/prompt e steer. |
| `src/agents/opencode-compaction.cjs:128-132` | compactação manual arma `compactions.current` (`begin()`) antes do `POST /compact`; fica até `ended`/`failed`/`abandon`. |

Mensagem e código: `err.model.busy` (`src/locales/pt-BR.json:886` — "Aguarde ou pare a resposta antes de mudar o modelo."), sem campo `code`; lançado como `Error`. Vale com: envio/retry em curso (`_sending`/`_retrying`), configuração de controles em curso (`_configuring`), turno aberto (`snapshot().busy`/`state.isStreaming`) e compactação manual armada (`snapshot().compacting`/`state.isCompacting`). Não vale para compactação automática sozinha nem para `err.model.uncertain` (`:145`, fora desta fatia — ver Lacunas).

Porte: em `casca-real/shim-boot.mjs` (`settings`), depois de `garantirTutor()` e antes de criar sessão ou chamar controles, `ocupadoAgora = estadoEnviosTutor.emCurso > 0 || tradutorTutor.ocupado() || tradutorTutor.compactando() === true || configuracoesTutorEmCurso > 0`; se verdadeiro, lança `Error(mensagemTutor('err.model.busy'))`.

### 1.2 `prompt` não-steer recusado durante turno aberto (`canBegin(_busy())`)

| Fiel | O que define |
|---|---|
| `src/agents/service.cjs:426-435` | `_deliverPrompt`: `wantsSteer = args.streamingBehavior === 'steer'`; `steering = wantsSteer && deliveryCore.canSteer(!!adapter.snapshot().busy, !!this._sending, !!this._configuring, !!this.uncertain)` (`:433`); `if(!steering && !deliveryCore.canBegin(this._busy(), !!this.uncertain)) throw this._refuse(this.uncertain ? this._t('uncertain') : this._t('busy'))` (`:434`). |
| `src/generated/agentdelivery.core.js:49-51,73-75` | `canBegin(busy, uncertain) = !busy && !uncertain`; `canSteer(turnInFlight, sending, configuring, uncertain) = turnInFlight && !sending && !configuring && !uncertain`. |
| `src/agents/service.cjs:142,288` | `_t(key)` = `uiMsg('opencode.svc.' + key)`; `_refuse(text)` marca `notSent: true`. |
| `tutor-prompt-host.cjs:173,179-182` | conversa incerta (`delivery.status === 'uncertain'`/`bridge.uncertain`) retorna `{sent:false, retryable:false, uncertain:true, error:...}`; no caminho nativo, `b.request('prompt', {...streamingBehavior: steer ? 'steer' : 'followUp'})`; erro de `notSent:true` volta como `{sent:false, retryable:true, error:error.message, uncertain:false}`. |

Mensagem e código: `this._t('busy')` = `opencode.svc.busy` (`src/locales/pt-BR.json:1968` — "O OpenCode já está respondendo a outra mensagem."), sem `code`; `notSent:true` / `retryable:true`. Vale quando já há turno aberto (`snapshot().busy`) e o envio não é steer efetivo (`wantsSteer` + `canSteer`); steer continua aceito com turno aberto e sem envio/configuração/incerteza. `_busy()` inclui envio/retry/configuração, então durante esses estados nem steer passa. Compactação manual sozinha não entra em `_busy()` (o `isRunning` de `settings` inclui; `service.cjs:280,282`).

Porte: em `casca-real/apoio-shim.mjs` (`prompt`), `steering = payload?.steer === true && turnoAberto && !outrosEnvios && !configurando`; agora recusa com `{sent:false, retryable:true, error: mensagemTutor('opencode.svc.busy')}` quando `configurando || outrosEnvios || (turnoAberto && !steering)`.

### 1.3 Resposta HTTP não aceita fora da recusa provada marca `conversationStatus.uncertain`

| Fiel | O que define |
|---|---|
| `src/agents/opencode-http.cjs:21,142-144` | `REFUSAL_STATUSES = new Set([400, 401, 404, 409])`; `isRefusal(status)` só é verdadeiro para eles. |
| `src/agents/opencode-delivery.cjs:96-116` | `admitTurn`: `accepted = accepts(response)` (`:99` no adaptador = status 200 + item `user`); `verdict = outcome(accepted, !accepted && !isRefusal(response.status))`; aceito abre turno (`openTurn`); `Refused` chama `onRefused`, `port.delivery('refused', id)` e lança `err.opencode.refused` com `{action, notSent:true, status}` (`:110-113`); o resto (`Uncertain`, p.ex. 503/500) chama `port.delivery('uncertain', id)` e lança `err.opencode.unconfirmed` com `{action, uncertain:true, notSent:false, status}` (`:115-116`). |
| `tutor-prompt-host.cjs:182` | o erro de `admitTurn` chega ao renderer como `{sent:false, retryable:error.notSent===true, error:error.message, uncertain:error.notSent!==true}`. |
| `tutor-engine-host.cjs:209` | `conversationStatus` nativo = `{uncertain: record?.delivery?.status === 'uncertain' || !!live.bridge?.uncertain, invalid: !record}`; a fase `delivery` é persistida (`src/agents/opencode-adapter.cjs:315-317`). |
| `src/agents/opencode-adapter.cjs:398-400` | `accepts` do prompt: `response.status === 200 && inboxUser(response.payload)`; `action: 'opencode.action.prompt'`. |

Mensagem e código: em recusa provada `err.opencode.refused` com `{action:'opencode.action.prompt'}` (`src/locales/pt-BR.json:918`, `:1936`), `retryable:true`, `uncertain:false`; em incerteza `err.opencode.unconfirmed` com o mesmo `action` (`:924`), `retryable:false`, `uncertain:true`, e `delivery.status='uncertain'` persistido na entrada da loja/descritor. Vale para qualquer resposta HTTP não aceita: 400/401/404/409 são recusa provada (não marcam incerteza); o resto (ex. 503) é incerteza.

Porte: em `casca-real/apoio-shim.mjs` (`prompt`), resposta não aceita com status em `STATUS_RECUSA_HTTP` (`400,401,404,409`) devolve `{sent:false, retryable:true, uncertain:false, error: mensagemTutor('err.opencode.refused', {action:'opencode.action.prompt'})}`; qualquer outro status chama `deps.marcarEntregaIncerta()` e devolve `{sent:false, retryable:false, uncertain:true, error: mensagemTutor('err.opencode.unconfirmed', {action:'opencode.action.prompt'})}` (os dois preservam `passivity` quando existe).

### 1.4 `capabilities` dinâmico por `opencodeCaps()`/`controlsSnapshot`

| Fiel | O que define |
|---|---|
| `tutor-engine-host.cjs:209` | `conversationData` passa `agentMetadata(kind, native ? live.bridge?.adapter?.controlsSnapshot?.() : null)`. |
| `src/agents/service.cjs:25-34` | `capabilities(engine, controls)`: `opencode` com controles usa `capsCore.opencodeControlCaps(controls.modelSelection === true, controls.effort === true)`; sem controles usa `capsCore.opencodeCaps()`; outro motor usa `unknownCaps()`; retira `$` e acrescenta `retryLastTurn: isOpenCode`. `metadata` devolve `{engine, caps, capabilities: caps}` com o **mesmo** objeto. |
| `src/generated/agentcaps.core.js:14-22` | `opencodeCaps()` = `modelSelection:false, effort:false` (demais caps fixos); `opencodeControlCaps(catalogReady, effortSupported)` devolve `opencodeCaps()` se `!catalogReady`, senão `modelSelection:true, effort:effortSupported`. |
| `src/agents/opencode-controls.cjs:155-159` | `snapshot()`: `modelSelection = models.length > 0`; `effort = models.length > 0 && levels.length > 0`; `levels = levelsFor(catalog, selection.model)` (`:189-194` = variantes do modelo escolhido). |
| `src/agents/opencode-adapter.cjs:460` | `controlsSnapshot() { return this.controls.snapshot(); }`. |

Mensagem/código: não há erro; são campos booleanos do payload (`caps` e `capabilities`, além de `engine`). Vale em todo `conversationData`: no init sem controles o resultado é `opencodeCaps()` (`modelSelection:false`, `effort:false`); com catálogo lido (`models.length > 0`) liga `modelSelection:true`; `effort` só liga quando há níveis/variantes do modelo escolhido.

Porte: `casca-real/tutor-fake.mjs` `capacidadesTutor(esforco, modelSelection = true)` devolve `modelSelection: comControles` e `effort: comControles && esforco === true` (sem controles = `opencodeCaps()`); `casca-real/shim-boot.mjs` usa `capacidadesTutor(false, false)` no init sem bridge e, em `metaTutor(modelos)`, `temModelos = Array.isArray(modelos) && modelos.length > 0`, `capacidadesTutor(temModelos && niveisTutor(modelos).length > 0, temModelos)` (equivalente ao `controlsSnapshot` com catálogo carregado; `caps` continua o mesmo objeto de `capabilities`).

## 2. Testes existentes ajustados (antes → depois → linha da fiel)

Nenhum teste teve asserção afrouxada; as mudanças são de estado/evento ausente no fake ou correção de expectativa que codificava o comportamento antigo.

1. `tests/casca-tutor.test.mjs` — `'init com tutor ligado anuncia o binário do fake e a sessão local'`
   - Antes: `assert.equal(dados.capabilities.modelSelection, true);`
   - Depois: `assert.equal(dados.capabilities.modelSelection, false); assert.equal(dados.capabilities.effort, false);`
   - Justificativa fiel: `tutor-engine-host.cjs:209` (`live.bridge?.adapter?.controlsSnapshot?.()` é nulo no init) + `src/agents/service.cjs:25-34` (`opencodeCaps()`) + `src/generated/agentcaps.core.js:14-16` (`modelSelection:false, effort:false`).

2. `tests/casca-tutor.test.mjs` — `'estatísticas da matéria contam só o prompt aceito e não guardam seu texto'`
   - Antes: `recusarPrompt = true` (fake respondia HTTP 503) e, na mesma conversa, o próximo prompt aceito era aceito (`streaming:true`); dois prompts aceitos seguidos sem fim de turno.
   - Depois: `recusarPrompt = 409` (recusa provada) e restauração para `0`; `emitirSseTutorSettled()` após cada prompt aceito. As asserções de contagem/streaming permanecem.
   - Justificativa fiel: `src/agents/opencode-http.cjs:21,142-144` + `src/agents/opencode-delivery.cjs:108-116` (503 é `Uncertain` e persiste incerteza; 400/401/404/409 são `Refused`); `tutor-prompt-host.cjs:173` (conversa incerta recusa novo envio); `src/agents/service.cjs:433-434` + `src/generated/agentdelivery.core.js:49-51` (prompt não-steer só com `_busy()` falso). Adicionado no módulo o listener fake de `casca-tutor-sse` (`globalThis.__TAURI__`) para o teste conseguir emitir o fim de turno que o Tauri real entrega.

3. `tests/casca-tutor.test.mjs` — `'prompt aceito abre o turno no ouvinte onEvent e devolve streaming'`
   - Nenhuma asserção mudou; adicionado `emitirSseTutorSettled();` no fim para liquidar o turno nos testes seguintes (antes ficava aberto e o `settings` seguinte passava pelo comportamento antigo).
   - Justificativa fiel: `src/agents/service.cjs:280,433-434` + `tutor-session-ipc.cjs:141-145` (turno aberto ocupa `isRunning` e recusa novo prompt não-steer).

4. `tests/casca-retomada-legada.test.mjs` — `'enviar na conversa legada retomada vai ao tutor no mesmo ses_ e volta no recarregar'`
   - Nenhuma asserção mudou; adicionado listener fake de `casca-tutor-sse` e `emitirSse('session.execution.succeeded', {})` no fim do teste (o teste seguinte abre outro turno; sem o fim de turno, o novo `prompt` não-steer é recusado com `opencode.svc.busy`).
   - Justificativa fiel: `src/agents/service.cjs:433-434` + `src/generated/agentdelivery.core.js:49-51` (turno aberto não aceita novo `prompt` não-steer; o fake de Node não entregava o SSE de fim de turno que o app real entrega).

## 3. O que mudou no porte

- `casca-real/apoio-shim.mjs`:
  - `STATUS_RECUSA_COMPACTACAO` → `STATUS_RECUSA_HTTP` (`400,401,404,409`), compartilhado entre prompt e compactação manual, com comentário das linhas fiéis;
  - `prompt`: recusa `opencode.svc.busy` quando `configurando || outrosEnvios || (turnoAberto && !steering)` (antes só os dois primeiros);
  - `prompt`: resposta HTTP não aceita classifica `400/401/404/409` como `err.opencode.refused` (`retryable:true, uncertain:false`) e o resto como `err.opencode.unconfirmed` (`retryable:false, uncertain:true`), chamando `marcarEntregaIncerta` antes de devolver;
  - compactação usa o mesmo `STATUS_RECUSA_HTTP`.
- `casca-real/shim-boot.mjs`:
  - `dadosIniciais`: `capsTutor = capacidadesTutor(false, false)` quando há tutor (init sem controlsSnapshot = `opencodeCaps()`);
  - `metaTutor(modelos)`: calcula `caps` por `capacidadesTutor(temModelos && niveis>0, temModelos)`;
  - `settings`: recusa com `err.model.busy` quando `estadoEnviosTutor.emCurso > 0 || tradutorTutor.ocupado() || tradutorTutor.compactando() || configuracoesTutorEmCurso > 0` (mesma fórmula de `health.isRunning`).
- `casca-real/tutor-fake.mjs`:
  - `capacidadesTutor(esforco, modelSelection = true)` modela `opencodeControlCaps`/`opencodeCaps` (`modelSelection`/`effort` falsos sem controles).
- `casca.html`: regenerado pelo gerador (`CSP sha256-3Ylguz1b… -> sha256-SFrW+b9…`, 3 ocorrências; 2ª execução "shim inalterado"), commitado.
- `tests/casca-tutor-ocupado-recusa.test.mjs`: novo, 4 testes comportamentais (um por item), sem tocar em helpers privados.

## 4. Vermelho / verde (saídas reais, bash, worktree)

Vermelho antes da produção (`node --test tests/casca-tutor-ocupado-recusa.test.mjs`):

```
✖ settings recusa com err.model.busy em turno aberto, envio em curso e compactação como pi-settings/isRunning
✖ prompt não-steer durante turno aberto é recusado com opencode.svc.busy; steer segue aceito como canSteer
✖ prompt: resposta HTTP não aceita segue o outcome da fiel e marca conversationStatus.uncertain fora das recusas provadas
✖ capabilities segue opencodeCaps sem catálogo e opencodeControlCaps com modelo/esforço do snapshot como a fiel
ℹ tests 4
ℹ suites 0
ℹ pass 0
ℹ fail 4
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 253.590572
```

Falhas reais: `Missing expected rejection (erroModelBusy): turno aberto recusa refresh`; `actual: undefined, expected: false` (prompt não-steer devolveu `{streaming:true}`); `uncertain: undefined !== false`; `modelSelection: true !== false`.

Verde depois da produção (`node --test tests/casca-tutor-ocupado-recusa.test.mjs`):

```
✔ settings recusa com err.model.busy em turno aberto, envio em curso e compactação como pi-settings/isRunning
✔ prompt não-steer durante turno aberto é recusado com opencode.svc.busy; steer segue aceito como canSteer
✔ prompt: resposta HTTP não aceita segue o outcome da fiel e marca conversationStatus.uncertain fora das recusas provadas
✔ capabilities segue opencodeCaps sem catálogo e opencodeControlCaps com modelo/esforço do snapshot como a fiel
ℹ tests 4
ℹ suites 0
ℹ pass 4
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 230.101167
```

Depois dos ajustes nos testes existentes:

- `node --test tests/casca-tutor.test.mjs`: `ℹ tests 24 / ℹ pass 24 / ℹ fail 0 / ℹ duration_ms 10246.294375` (antes dos ajustes: 5 falhas — init `false !== true`, estatísticas `streaming undefined`, 3 `settings` com `err.model.busy`).
- `node --test tests/casca-retomada-legada.test.mjs`: `ℹ tests 7 / ℹ pass 7 / ℹ fail 0 / ℹ duration_ms 161.628875` (antes do ajuste: 1 falha — `prompt` não-estabelecida devolvia `{sent:false,retryable:true,error:opencode.svc.busy}`).
- `node --test tests/casca-tutor*.test.mjs`: `ℹ tests 117 / ℹ pass 117 / ℹ fail 0 / ℹ skipped 0 / ℹ todo 0 / ℹ duration_ms 11013.004416`.

## 5. Gates (saídas reais, bash, worktree)

- `node scripts/gerar-shim-casca.mjs` (1ª):
  `gerar-shim-casca: CSP sha256-3Ylguz1bMzwDij4MjyadduksmppkgcJ5pB1HHYYdqN0= -> sha256-SFrW+b9w44aXwbC2K9U0KKbd5u8IWXoSeZX5jFLICVQ= (3 ocorrências)`
- `node scripts/gerar-shim-casca.mjs` (2ª):
  `gerar-shim-casca: shim inalterado (sha256-SFrW+b9w44aXwbC2K9U0KKbd5u8IWXoSeZX5jFLICVQ=)`
- `npm run check`: `check: sintaxe ok em 411 arquivos.` (exit 0)
- `npm run verify:fidelidade`: `verify:fidelidade: ok — 673 arquivos conferem com desk/src v1.5.3 (nenhum byte divergiu).` (exit 0)
- `npm test` (inteiro, bash, exit 0): `ℹ tests 1077 / ℹ suites 9 / ℹ pass 1074 / ℹ fail 0 / ℹ cancelled 0 / ℹ skipped 3 / ℹ todo 0 / ℹ duration_ms 397179.847542`

## 6. Lacunas honestas

- O ramo `err.model.uncertain` de `pi-settings` (`tutor-session-ipc.cjs:145`: modelo/esforço com entrega incerta) não foi portado nesta fatia; os quatro itens pedidos cobrem `isRunning`/`opencode.svc.busy`/resposta HTTP incerta/`capabilities`. Não há teste novo para esse ramo.
- `retryLastTurn` mantém a classificação antiga da resposta HTTP não aceita (`reenvio recusado pelo tutor (HTTP 503)`, teste `casca-tutor-falhas-catalogo.test.mjs:184`) e não persiste `uncertain` nesse caminho; a fatia aplicou a classificação fiel ao `prompt` principal (`opencode-delivery.cjs:113-116`).
- O chat lateral (`casca-real/sidechat-shim.mjs:806-812`) ainda trata qualquer resposta não aceita como recusa provada; fora do escopo pedido, os testes atuais passam.
- Persistência de incerteza continua no recorte da fatia anterior: `delivery.status === 'uncertain'` em memória + `tutor-sessoes.json`; não há a máquina completa `transmitting/accepted/refused/settled` do descritor fiel (`opencode-delivery.cjs`/`conversations.cjs`), nem separação de arquivo nativo `conversations/opencode-<uuid>.json`.
- Sem build, app real, fiel rodando, rede real, dados reais, `test:janela` ou `cargo`/Rust (por ordem do pedido; nenhum Rust alterado — `cargo test` não foi rodado).
- `node_modules` permaneceu symlink para `fase-1`; `package.json`/lock e `casca-real/src` intocados; nenhum diretório temporário de teste em disco (testes usam `/tmp/casca-teste-*` como string de config, sem criar pasta).
