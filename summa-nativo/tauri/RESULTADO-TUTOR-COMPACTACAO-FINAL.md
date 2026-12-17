# RESULTADO — tutor-compactacao-final: timeout/catálogo da compactação, mensagens traduzidas e session.error como a fiel

Data: 2026-12-17. Worktree `/Volumes/Hd 1tb/summa-slices/tutor-compactacao`,
branch `t3/tutor-compactacao-final` (base `196bb5e0`), sem push.

Linha datada de progresso (2026-12-17): fiel lida em `~/Developer/summa/desk`;
revisão das mudanças não commitadas da execução interrompida contra a fiel;
testes novos/ajustados; vermelho real contra a produção do HEAD capturado;
produção completada; verde novo e existente; gerador 2×; gates completos;
commit local no branch `t3/tutor-compactacao-final` (sem push; hash no fim).

## 1. Fiel lida (`~/Developer/summa/desk`, só leitura)

### 1.1 A4 — timeout, catálogo e `action` da compactação manual

| Fiel | O que define |
|---|---|
| `src/agents/opencode-compaction.cjs:20` | `COMPACT_TIMEOUT_MS = 240000`. |
| `src/agents/opencode-compaction.cjs:50-61` | `begin()` cria o waiter e arma `setTimeout(() => finish(waiter, 'timeout'), timeoutMs)` em `:57` (`unref` em `:58`), antes de qualquer POST. |
| `src/agents/opencode-compaction.cjs:131-135` | recusa concorrente `opencode.compact.busy` com `{notSent:true}` antes do POST (`:131`); `begin()` em `:132`; `POST /compact` com `{id, delivery:'steer'}` em `:135`. |
| `src/agents/opencode-compaction.cjs:57,75-78,82-94` | `finish` limpa o timer; `ended` resolve com `text` ou resumo parcial; `failed` rejeita `opencode.compact.failed` com `{notSent:false}`; `abandon` (SSE caiu/stop/recusa) encerra como `abandoned`. |
| `src/agents/opencode-compaction.cjs:113-119` | `settledResult`: `failed` lança `settled.error`; `abandoned` lança `opencode.compact.lost` com `{uncertain:true, notSent:false}`; `timeout` devolve `{id, accepted:true, summary: slice(0,4000), tokensBefore:0, pending:true}`; `ended` devolve o mesmo sem `pending`. |
| `src/agents/opencode-compaction.cjs:140-144` | só `200` com item `compaction` é aceite; senão abandona e `isRefusal(status)` → `err.opencode.refused` `{action:'opencode.action.compact'}` com `{notSent:true, status}`; qualquer outro status → `err.opencode.unconfirmed` com `{uncertain:true, notSent:false, status}`. |
| `src/agents/opencode-http.cjs:21,142-144` | `REFUSAL_STATUSES = new Set([400,401,404,409])`; `isRefusal` só é verdadeiro neles. |
| `tutor-session-ipc.cjs:132-139` | `pi-compact` espera até `240000` ms e entrega `{summary: slice(0,300), tokensBefore: Number(result?.tokensBefore)||0}`; o `pending` do núcleo não atravessa o IPC. |
| `src/agents/opencode-events.cjs:251-260` | `compactionFailed` emite `message('opencode.compact.failed')` e mantém o erro cru no payload para o log. |
| `src/agents/opencode-compaction.cjs:107-109` | avisos automáticos: `OPENCODE_COMPACTED` com `opencode.compacted`; `OPENCODE_COMPACT_FAILED` com `opencode.compact.failed` e `fatal:false`. |
| `src/locales/pt-BR.json:918,924,1935,1937-1938,1940-1941` / `en.json:918,924,1935,1937-1938,1940-1941` | frases de `err.opencode.refused`, `err.opencode.unconfirmed`, `opencode.action.compact`, `opencode.compact.busy`, `opencode.compact.failed`, `opencode.compact.lost`, `opencode.compacted`. |

Valores/chaves, quando valem e texto nos dois idiomas:

- **Timeout:** `240000` ms contados do `begin()` antes do POST (`opencode-compaction.cjs:20,57,132-135`). Em timeout não há erro nem cartão: resolve com o resumo parcial acumulado (inclusive deltas recebidos com o POST ainda pendente), cortado em 300 no `pi-compact` e `tokensBefore: 0`; um `compaction.ended` tardio depois do timeout já não tem waiter e vira aviso automático `OPENCODE_COMPACTED` (`opencode.compacted`).
- **`opencode.compact.busy`:** "O OpenCode já está compactando esta sessão." / "OpenCode is already compacting this session." Vale com uma espera manual já armada (`compactions.current`), antes do POST, com `{notSent:true}`.
- **`opencode.compact.failed`:** "O OpenCode não conseguiu compactar o contexto. Abra uma sessão nova para continuar." / "OpenCode could not compact the context. Start a new session to continue." Vale em `session.compaction.failed` do pedido manual (rejeita a espera com `{notSent:false}`, log `compactação falhou: …` redigido) e no aviso automático `OPENCODE_COMPACT_FAILED` (`desk_error`, `fatal:false`).
- **`opencode.compact.lost`:** "A conexão com o OpenCode caiu durante a compactação." / "The connection to OpenCode dropped during compaction." Vale quando a espera manual é abandonada (SSE caiu/`fecharSse`), com `{uncertain:true, notSent:false}` e sem `status`.
- **`opencode.compacted`:** "A sessão foi resumida para caber no contexto." / "The session was summarized to fit the context." Vale no `compaction.ended` sem waiter manual (compactação automática ou fim tardio), aviso `OPENCODE_COMPACTED`.
- **`err.opencode.refused` com `{action:'opencode.action.compact'}`:** pt-BR "Não deu para opencode.action.compact agora; nada foi escrito e dá para tentar de novo."; en "Could not opencode.action.compact right now; nothing was written and you can try again." O `action` é string simples na fiel (`opencode-compaction.cjs:142-143`), então o literal `opencode.action.compact` aparece na frase; vale para resposta não aceita com status `400/401/404/409` (`isRefusal`), com `{notSent:true, status}`.
- **`err.opencode.unconfirmed` com `{action:'opencode.action.compact'}`:** pt-BR "Não deu para confirmar opencode.action.compact agora. Pode ter entrado; nada será reenviado sozinho."; en "Could not confirm opencode.action.compact right now. It may have gone through; nothing will be resent automatically." Vale para qualquer outra resposta não aceita (500/503/202/200 sem item `compaction`), com `{uncertain:true, notSent:false, status}` e um único POST (sem reenvio automático).

### 1.2 A5 — mensagens antigas traduzidas pelo catálogo

| Fiel | O que define |
|---|---|
| `src/agents/opencode-failure.mts:17-27` | `providerFailureMessage`: auth → freeLimit → freeTier → unreachable → network → `providerFailed` (`:26`, com detalhe) ou `turnFailed` (`:26`, sem detalhe). |
| `src/agents/opencode-failure.mts:37-43` | `turnErrorPayload`: `message` marcada e `detail` cru só na conta e no fallback `providerFailed`. |
| `src/agents/opencode-provider-auth.mts:15,24-28` | `providerAuthMessage`: sem provedor → `opencode.event.providerAuthNoProvider`; com provedor → `opencode.event.providerAuth` com `{provider: message('opencodeProviders.chatgpt'\|'opencodeProviders.grok')}` ou id cru. |
| `src/agents/opencode-adapter.cjs:282-287` | recusa de modelo: log do erro cru redigido, `model_refusal` com `message('opencode.controls.turnUnavailable')` e recuperação. |
| `src/agents/opencode-adapter-controls.mts:91-114` | aviso `OPENCODE_MODEL_UNAVAILABLE`: `savedUnavailableRetry` (padrão aplicado) ou `savedUnavailablePick` (sem padrão). |
| `src/agents/opencode-adapter.cjs:304` | permissão inesperada recusada: aviso `OPENCODE_PERMISSION_REFUSED` com `message('opencode.permission.refused')`. |
| `src/locales/pt-BR.json:1944-1946,1950-1951,1954-1955,1964,3341,3343` / `en.json:1944-1946,1950-1951,1954-1955,1964,3341,3343` | frases `opencode.controls.*`, `opencode.event.*`, `opencode.permission.refused` (chave correta `opencode.permission.refused`) e rótulos `opencodeProviders.chatgpt`/`grok`. |

Valores/chaves, quando valem e texto nos dois idiomas:

- **`MSG_PROVEDOR_FALHOU` = `opencode.event.providerFailed`:** pt-BR "O OpenCode não respondeu neste turno. Envie de novo; se falhar outra vez, escolha outro modelo."; en "OpenCode did not answer on this turn. Send again; if it fails again, pick another model." Vale na falha de turno sem classe conhecida **com** detalhe cru (`cargaDeErroDoTurno`); o detalhe vai só ao desk.log redigido.
- **`MSG_TURNO_FALHOU` = `opencode.event.turnFailed`:** pt-BR "O OpenCode falhou neste turno."; en "OpenCode failed on this turn." Vale na falha de turno sem classe e sem detalhe.
- **`mensagemRecusaConta`:** sem provedor → `opencode.event.providerAuthNoProvider`, pt-BR "Reconecte a conta em Configurações → Pastas e programas e envie de novo.", en "Reconnect the account in Settings → Folders and programs, then send again."; com provedor → `opencode.event.providerAuth` com `{provider}` aninhado (`opencodeProviders.chatgpt` = "ChatGPT"/"ChatGPT", `opencodeProviders.grok` = "Grok"/"Grok") ou id cru: pt-BR "Reconecte o {provider} em Configurações → Pastas e programas e envie de novo.", en "Reconnect {provider} in Settings → Folders and programs, then send again." Exemplo `xai/grok-4.7`: pt-BR "Reconecte o Grok em Configurações → Pastas e programas e envie de novo."; en "Reconnect Grok in Settings → Folders and programs, then send again." Vale na marca `turn_mark` de conta recusada no turno.
- **`MSG_MODELO_INDISPONIVEL` = `opencode.controls.turnUnavailable`:** pt-BR "Modelo indisponível."; en "Model unavailable." Vale na marca `turn_mark` da recusa de modelo.
- **`MSG_MODELO_TROCADO` = `opencode.controls.savedUnavailableRetry`:** chave correta `opencode.controls.savedUnavailableRetry`; pt-BR "Modelo indisponível; troquei para o padrão. Envie de novo."; en "Model unavailable; I switched to the default. Send again." Vale no aviso `OPENCODE_MODEL_UNAVAILABLE` com `applied:true`.
- **`MSG_MODELO_ESCOLHA` = `opencode.controls.savedUnavailablePick`:** pt-BR "Modelo indisponível; escolha outro."; en "Model unavailable; choose another." Vale no aviso `OPENCODE_MODEL_UNAVAILABLE` com `applied:false`.
- **`MSG_PERMISSAO_RECUSADA` = `opencode.permission.refused`:** pt-BR "O OpenCode pediu uma permissão inesperada; a chamada foi recusada."; en "OpenCode asked for an unexpected permission; the call was refused." Vale no aviso `desk_warn OPENCODE_PERMISSION_REFUSED` de `permission.asked` e no `desk_error` do turno cuja permissão foi recusada. Antes era literal pt-BR em `tutor-fake.mjs`; agora é mensagem marcada em `tutor-falhas.mjs:25`.

### 1.3 A34 — `session.error` de recusa de modelo (`model-not-found-session-error`)

| Fiel | O que define |
|---|---|
| `src/agents/opencode-events.cjs:220-226` | `execution(status, data)`: `this.flush()` em `:221` **antes** de emitir `error` (`:224`, só quando `status === 'failed' && !isModelRefusal(failure)`) e `execution` (`:225`). |
| `src/agents/opencode-events.cjs:293-302` | `sessionError`: se `isModelRefusal(data.error ?? error)` chama `this.execution('failed', {error, reason})` (`:298`), logo herda o `flush()` antes da marca; o erro genérico (`:301`) emite `error` com `turnErrorPayload('OPENCODE_SESSION_ERROR', …)` sem flush. |
| `src/agents/opencode-adapter.cjs:282-289` | `execution` falha com recusa de modelo: loga `erro do provedor: …` redigido, emite `model_refusal` com `opencode.controls.turnUnavailable` e chama `recoverModelChoice`; sem `error` cru na conversa; liquida o turno com erro. |
| `src/agents/opencode-failure.mts:65-75` | `isModelRefusal`: regex `provider.no-route`/`Model unavailable`/`model_not_found`/`model is not supported`/`does not exist`/`is not found` ou `modelRefusal:true`. |

Valores/mensagens: a recusa de modelo (inclusive `session.error` com `model-not-found-session-error`) emite `message_end` do texto parcial antes do `turn_mark` `MSG_MODELO_INDISPONIVEL` (`opencode.controls.turnUnavailable`: pt-BR "Modelo indisponível.", en "Model unavailable.") e fecha com `agent_settled` `isError:true`; grava `erro do provedor: …` redigido no log e chama `aoRecusarModelo`; não emite `desk_error`. O `session.error` genérico (não recusa) segue sem flush antes do erro, como `:301`.

## 2. Testes existentes ajustados (antes → depois → linha da fiel)

1. `tests/casca-tutor-b8.test.mjs` — `'tradutor B.8: permission.asked é auto-recusada com aviso fiel'`
   - Antes: `assert.ok(String(aviso.message).includes('permissão'));`
   - Depois: `assert.equal(aviso.message, MSG_PERMISSAO_RECUSADA);` (importada de `tutor-falhas.mjs`).
   - Justificativa fiel: `src/agents/opencode-adapter.cjs:304` (`message('opencode.permission.refused')`) + `src/locales/pt-BR.json:1964` / `en.json:1964`. O teste antigo só casava texto pt-BR literal e não provava a mensagem marcada do catálogo.

2. `tests/casca-tutor-b8.test.mjs` — `'tradutor (adendo B8c): sessão morta após recusa mostra o texto do catálogo, não o genérico'`
   - Antes: `assert.equal(erro.message, 'O OpenCode pediu uma permissão inesperada; a chamada foi recusada.');`
   - Depois: `assert.equal(erro.message, MSG_PERMISSAO_RECUSADA);`
   - Justificativa fiel: `src/agents/opencode-adapter.cjs:304` + `src/locales/pt-BR.json:1964` / `en.json:1964` (mesma mensagem marcada do catálogo, traduzível em `en`).

3. `tests/casca-tutor.test.mjs` — `'tradutor: execução falhada vira desk_error não fatal + agent_settled isError'`
   - Antes: `assert.deepEqual(eventos.map((e) => e.type), ['agent_start', 'message_start', 'message_update', 'desk_error', 'message_end', 'agent_settled']);`
   - Depois: `assert.deepEqual(eventos.map((e) => e.type), ['agent_start', 'message_start', 'message_update', 'message_end', 'desk_error', 'agent_settled']);`
   - Justificativa fiel: `src/agents/opencode-events.cjs:220-226` — `this.flush()` em `:221` emite o `message_end` do texto parcial **antes** do `error` em `:224`; o teste antigo codificava a ordem inversa do fake antigo.

## 3. O que mudou no porte

- `casca-real/tutor-fake.mjs`:
  - `TEMPO_LIMITE_COMPACTACAO = 240000` (`:34`) com o timer do waiter armado em `aguardarCompactacao()` (`:883-895`), antes do POST, como `CompactionTracker.begin()` (`opencode-compaction.cjs:57,132-135`); `unref` como `:58`; o timeout solta o waiter e resolve o resumo parcial acumulado (`:888-893`).
  - helper `limparTemporizadorCompactacao` (`:655-658`) chamado em `compactacaoTerminou` (`:666`), `compactacaoFalhou` (`:681`), `fecharSse` (`:871`) e `abandonarCompactacao` (`:905`), para não vazar timer em fim/falha/perda/abandono.
  - `falhaDoTurno` (`:696-707`): `if (recusa || codigo === 'OPENCODE_TURN_FAILED') fecharPartes();` antes do log/`turn_mark`/`liquidar`, espelhando `flush()` de `execution()` (`opencode-events.cjs:220-226`) e o caminho de `sessionError` (`:293-302`).
  - `MSG_PERMISSAO_RECUSADA` importada de `tutor-falhas.mjs` (`:22`) em vez de literal pt-BR; aviso e erro do turno usam a mensagem marcada (`:651,:720`).
- `casca-real/tutor-falhas.mjs`: `MSG_PERMISSAO_RECUSADA = marcaCatalogo('opencode.permission.refused')` (`:25`). As demais frases do pedido (`MSG_PROVEDOR_FALHOU`, `MSG_TURNO_FALHOU`, `MSG_MODELO_*`, `mensagemRecusaConta`, `MSG_COMPACTACAO_*`) já estavam marcadas no HEAD por fatias anteriores (`a9689984`, `f17333d2`, `ea011169`, `48cdfc96`); esta fatia confirmou o comportamento em `pt-BR` e `en`.
- `casca-real/apoio-shim.mjs`: `compact` (`:1050-1085`) não tem mais timer próprio/sentinela `COMPACTACAO_ESGOTOU`; arma a espera do tradutor antes do POST e no aceite só aguarda `espera` (`:1083`), devolvendo `{summary: slice(0,300), tokensBefore:0}` como `pi-compact` (`tutor-session-ipc.cjs:137-139`); `STATUS_RECUSA_HTTP` segue classificado em `:16,1072-1075`.
- `casca.html`: regenerado pelo gerador a partir do shim novo (`CSP sha256-SFrW+b9… -> sha256-GFbBjokhsnMeSFyZaJrec6T61kWVBIEg3tepRzlhCDE=`, 3 ocorrências), commitado.
- `tests/casca-tutor-compactacao-final.test.mjs`: novo, 4 testes comportamentais (A4 timeout, A4 catálogo/action, A5 mensagens antigas + permissão, A34 `session.error`/`execution.failed`), com `pt-BR` e `en` onde há texto.

## 4. Vermelho / verde (saídas reais, bash, worktree)

Vermelho real contra o HEAD `196bb5e0` (produção revertida temporariamente sem stash; backup apagado depois), `node --test tests/casca-tutor-compactacao-final.test.mjs`:

```
SyntaxError: The requested module '../casca-real/tutor-falhas.mjs' does not provide an export named 'MSG_PERMISSAO_RECUSADA'
✖ tests/casca-tutor-compactacao-final.test.mjs
ℹ tests 1
ℹ pass 0
ℹ fail 1
```

Vermelho comportamental com o export novo de `tutor-falhas.mjs` presente e `apoio-shim.mjs`/`tutor-fake.mjs` no HEAD (para os 4 testes carregarem):

```
✖ compact: timeout de 240000 ms conta desde o begin antes do POST e resolve pendente como a fiel
  actual: null / expected: { summary: 'Resumo parcial.', tokensBefore: 0 }
✔ compact: mensagens de perda, recusa, incerteza, ocupada e falha traduzem em pt-BR e en com action literal
✖ falhas: mensagens antigas e aviso de permissão recusada saem marcadas e traduzem em pt-BR e en
  actual: 'O OpenCode pediu uma permissão inesperada; a chamada foi recusada.'
  expected: '\uE000opencode.permission.refused'
✖ tradutor: session.error de recusa de modelo segue execution.failed com flush antes da marca (pt-BR e en)
  AssertionError: session.error: o flush vem antes da marca como o execution() fiel
ℹ tests 4
ℹ pass 1
ℹ fail 3
```

Observação honesta: o teste de catálogo/action (A4 mensagens) e as asserções das frases antigas de A5 já passavam no HEAD porque essas chaves/valores já tinham sido portados nas fatias anteriores; o vermelho desta fatia ficou no timer desde o `begin`, na mensagem de permissão marcada e no flush do `session.error`.

Verde depois da produção, `node --test tests/casca-tutor-compactacao-final.test.mjs`:

```
✔ compact: timeout de 240000 ms conta desde o begin antes do POST e resolve pendente como a fiel (443.011458ms)
✔ compact: mensagens de perda, recusa, incerteza, ocupada e falha traduzem em pt-BR e en com action literal (10.197792ms)
✔ falhas: mensagens antigas e aviso de permissão recusada saem marcadas e traduzem em pt-BR e en (2.71ms)
✔ tradutor: session.error de recusa de modelo segue execution.failed com flush antes da marca (pt-BR e en) (0.428542ms)
ℹ tests 4
ℹ suites 0
ℹ pass 4
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 1266.264375
```

Alvo das fatias de tutor/compactação/falhas (`casca-tutor-b8`, `-compactacao-erros`, `-compactacao-envio`, `-falhas-catalogo`, `-falhas-classes`, `-falhas`, `-compactacao-final`):

```
ℹ tests 40
ℹ suites 0
ℹ pass 40
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 54715.359875
```

## 5. Gates (saídas reais, bash, worktree)

- `node scripts/gerar-shim-casca.mjs` (1ª):
  `gerar-shim-casca: shim inalterado (sha256-GFbBjokhsnMeSFyZaJrec6T61kWVBIEg3tepRzlhCDE=)` (exit 0; a execução anterior já tinha gerado `casca.html`, cujo diff contra o HEAD troca o CSP `sha256-SFrW+b9…` pelo hash novo em 3 ocorrências)
- `node scripts/gerar-shim-casca.mjs` (2ª):
  `gerar-shim-casca: shim inalterado (sha256-GFbBjokhsnMeSFyZaJrec6T61kWVBIEg3tepRzlhCDE=)` (exit 0)
- `npm run check`: `check: sintaxe ok em 412 arquivos.` (exit 0)
- `npm run verify:fidelidade`: `verify:fidelidade: ok — 673 arquivos conferem com desk/src v1.5.3 (nenhum byte divergiu).` (exit 0)
- `npm test` (inteiro, bash, exit 0): `ℹ tests 1081 / ℹ suites 9 / ℹ pass 1078 / ℹ fail 0 / ℹ cancelled 0 / ℹ skipped 3 / ℹ todo 0 / ℹ duration_ms 163348.897041`

## 6. Lacunas honestas

- A maior parte do inventário A4/A5 já estava no HEAD `196bb5e0` por commits anteriores (`a9689984`, `f17333d2`, `ea011169`, `48cdfc96`, `060ed7fa`): timeout 240000, catálogo `opencode.compact.*`/`err.opencode.refused`/`err.opencode.unconfirmed`, `action` literal, frases antigas marcadas. O residual real desta fatia foi o timer desde o `begin` antes do POST (`opencode-compaction.cjs:57,132-135`), `MSG_PERMISSAO_RECUSADA` marcada (`opencode-adapter.cjs:304`) e o flush das partes antes do erro/marca em `execution.failed`/`session.error` de recusa de modelo (`opencode-events.cjs:220-226,293-302`).
- O timeout foi provado com relógio fake (`node:test mock.timers`, só `setTimeout`), sem esperar 240 s reais.
- Não mexi no "busy" da compactação automática (decisão da fiel em `71db5064`, manual durante a automática faz POST), como pedido.
- `MSG_COMPACTACAO_FALHOU` continua existindo como `marcaCatalogo('opencode.compact.failed')` apenas onde a fiel usa `opencode.compact.failed` (`compaction.failed` manual e aviso automático `OPENCODE_COMPACT_FAILED`), não nos casos de perda/recusa/incerteza.
- Sem build, app/fiel rodando, rede real, dados reais, `test:janela` ou `cargo`/Rust (nenhum Rust alterado — `cargo test` não rodado). `node_modules` permaneceu symlink para `fase-1`; `package.json`/lock e `casca-real/src` intocados. Backup temporário de red e log de teste apagados.
