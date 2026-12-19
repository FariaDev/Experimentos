# RESULTADO — tutor-isrunning-fiel: `health.isRunning`/`isStreaming`/`isCompacting`/`contextUsage` como a fiel

Data: 2026-12-17. Worktree `/Volumes/Hd 1tb/summa-slices/tutor-compactacao`,
branch `t3/tutor-isrunning-fiel` (base `db215bce`), sem push.

Linha datada de progresso (2026-12-17): teste comportamental escrito antes da
produção; vermelho `node --test` 5/2 (3 falhas: `isRunning` no envio e na
compactação manual, `contextUsage` em turno com compactação automática); verde
5/5 depois do porte; gates completos verdes (`npm test` 1067/1064/0/3).

## 1. Fiel lido (`~/Developer/summa/desk`, só leitura)

| Fiel | O que define |
|---|---|
| `tutor-session-ipc.cjs:130-131` | `pi-health` lê `state = request('get_state')` agora e devolve `{...conversationData({messages:false}), ok:true, isRunning: bridge.isRunning(state), isCompacting: !!state?.isCompacting, isStreaming: !!state?.isStreaming, pendingMessageCount: Number(state?.pendingMessageCount)||0, contextUsage: await statsUsage()}`. Não existe campo `isTurnActive` no `health`. |
| `tutor-session-ipc.cjs:121-128` | `statsUsage()` pede `get_session_stats` ao serviço (`:123`); usa `stats.contextUsage` ou converte `tokens/contextWindow`, e devolve `null` sem número. Chamado em todo `pi-health`, sem condição de ocupado. |
| `src/agents/service.cjs:302` | `get_session_stats`: se `capabilities('opencode').contextUsage` (verdadeiro), `adapter.sessionUsage()` e `{contextUsage}` ou `{}`. |
| `src/agents/service.cjs:280,282` | `_busy() = _sending \|\| _retrying \|\| _configuring \|\| snapshot().busy`; `isRunning(state) = _busy() \|\| state.isStreaming \|\| state.isCompacting \|\| snapshot().compacting`. |
| `src/agents/service.cjs:283-286` | `isTurnActive(state) = _sending \|\| snapshot().busy \|\| state.isStreaming \|\| state.isCompacting \|\| snapshot().compacting`; é método do serviço (usado por `tutor-bridge-host.cjs:97` e `tutor-prompt-host.cjs:147`), não campo do `health`. |
| `src/agents/service.cjs:292` | `get_state`: `await adapter.connect()`, depois `{..., isStreaming: !!s.busy, isCompacting: !!s.compacting, pendingMessageCount: 0, ...}`. |
| `src/agents/service.cjs:399-406,435` | `_retrying` fica verdadeiro durante o `stageRevert` do refazer (`:399-403`) e cai antes do `_deliverPrompt` (`:406`), que liga `_sending` (`:435`) até o fim do envio. `_configuring` (`:337-343`) cobre `set_controls`. |
| `src/agents/opencode-adapter.cjs:456-458` | `snapshot()` devolve `{busy: this.busy, compacting: Boolean(this.compactions.current), ...controls}`. |
| `src/agents/opencode-delivery.cjs:74-76` + `src/agents/opencode-adapter.cjs:322-327` | `busy` é verdadeiro de `openTurn` (aceite do prompt, `:75`) até `endTurn` (`:327`; também `:480` no fechamento/parada); antes do aceite (POST em voo) `busy` é falso. |
| `src/agents/opencode-compaction.cjs:46,50-61,68-71,130-140` | `compacting` é `Boolean(compactions.current)`, armado só por `begin()` (`:50-61`) no pedido manual (`:132`, antes do POST `:135`); a compactação automática sem waiter só dispara `onAuto` (`:68-71`) e nunca chama `begin()`. |
| `src/agents/service.cjs:30-34` + `tutor-engine-host.cjs:192-209` | `conversationData({messages:false})` traz `engine`, `caps`, `capabilities` (`agentMetadata`), `conversationStatus`, `detectedOpenCode`, `detectedOpenCodeOldVersion`, `visibleEngines`, `cards`. |
| `src/tutor/tutor-health.mjs:21-44` | O renderer sonda `window.desk.health()`; com `S.busy`, `:41` testa `isRunning \|\| isStreaming \|\| isCompacting \|\| pendingMessageCount`; `:40` atualiza o medidor com `contextUsage` em qualquer estado. |

### Cálculo campo a campo (fiel, motor opencode)

| Campo | Fórmula na fiel |
|---|---|
| `ok` | constante `true` (`tutor-session-ipc.cjs:131`). |
| `isRunning` | `_sending \|\| _retrying \|\| _configuring \|\| snapshot().busy \|\| snapshot().compacting` (`service.cjs:280,282,292`; `state.isStreaming`/`state.isCompacting` repetem os dois campos do snapshot). |
| `isStreaming` | `!!state.isStreaming = !!snapshot().busy` (`service.cjs:292`; `opencode-adapter.cjs:457`; `tutor-session-ipc.cjs:131`). É só turno aberto/streaming, não envio antes do aceite nem compactação. |
| `isCompacting` | `!!state.isCompacting = !!snapshot().compacting = Boolean(compactions.current)` (`service.cjs:292`; `opencode-adapter.cjs:457`; `opencode-compaction.cjs:50-61,132`). Só compactação manual armada. |
| `isTurnActive` | **não é campo do `health`**. Método `service.isTurnActive(state)` (`service.cjs:283-286`) usado em `assertIdle`/religação; inclui `_sending` e `snapshot().busy`, não inclui `_retrying`/`_configuring`. |
| `pendingMessageCount` | `Number(state?.pendingMessageCount) \|\| 0` (`tutor-session-ipc.cjs:131`), e `get_state` devolve `0` (`service.cjs:292`): sempre `0` no opencode. |
| `contextUsage` | `await statsUsage()` (`tutor-session-ipc.cjs:131` → `:121-128`): `get_session_stats` → `adapter.sessionUsage()` (`service.cjs:302`); objeto de uso ou `null`, sem condição de ocupado. |
| demais (`engine`, `caps`, `capabilities`, `conversationStatus`, `detectedOpenCode`, `detectedOpenCodeOldVersion`, `visibleEngines`, `cards`) | spread de `conversationData({messages:false})` (`tutor-engine-host.cjs:192-209`). |

## 2. Tabela estado × campo

Valores da fiel (opencode; `contextUsage` = uso real quando o servidor responde, `null` quando não há número):

| Estado | `isRunning` | `isStreaming` | `isCompacting` | `isTurnActive` (método, não campo) | `pendingMessageCount` | `contextUsage` |
|---|---|---|---|---|---|---|
| ocioso | `false` | `false` | `false` | `false` | `0` | `statsUsage()` |
| envio em curso (POST do prompt antes do aceite, `_sending`/`_retrying`) | `true` | `false` | `false` | `true` | `0` | `statsUsage()` |
| turno aberto (streaming, `snapshot().busy`) | `true` | `true` | `false` | `true` | `0` | `statsUsage()` |
| compactação manual armada (`compactions.current`, ocioso) | `true` | `false` | `true` | `true` | `0` | `statsUsage()` |
| compactação automática (ponte ociosa, sem waiter) | `false` | `false` | `false` | `false` | `0` | `statsUsage()` |
| compactação automática com turno aberto | `true` | `true` | `false` | `true` | `0` | `statsUsage()` |

No porte **antes** (`apoio-shim.mjs:785-795`): `isRunning = isStreaming = ocupado()`
(`aberto`, turno aceito), `isCompacting = compactando()` (manual),
`contextUsage = ocupado ? null : usoTutor()`. Divergia na compactação manual
(`isRunning:false` em vez de `true`), no envio em curso (`isRunning:false` em
vez de `true`; `isStreaming` já era `false`) e no `contextUsage` durante turno
(`null` em vez do uso lido).

## 3. O que mudou no porte

- `casca-real/apoio-shim.mjs:426-433,667,1067`: `enviosEmCurso` +
  `contandoEnvio(trabalho)` em volta de `desk.prompt` e `desk.retryLastTurn`
  (`_sending`/`_retrying` fiéis); `enviosEmCurso` entra só em `isRunning`.
- `casca-real/apoio-shim.mjs:793-803`:
  - `isRunning = enviosEmCurso > 0 || ocupado || compactando` (`ocupado()` =
    turno aberto = `snapshot().busy`; `compactando()` = espera manual =
    `snapshot().compacting`; `enviosEmCurso` = `_sending`/`_retrying`);
  - `isStreaming = ocupado` (inalterado; já era só turno aberto);
  - `isCompacting = compactando` (inalterado; já era só manual depois de
    `tutor-compactando-snapshot`);
  - `contextUsage: await usoTutor()` sem o `ocupado ? null :` (fiel lê
    `statsUsage()` em qualquer estado);
  - log `health` agora registra `isRunning`, `isStreaming` e `isCompacting`.
- Teste novo `tests/casca-tutor-isrunning-fiel.test.mjs` (5 casos, tabela
  estado × campo via `desk.health()` sobre o `shim-boot` real):
  1. ocioso (após compactação manual de aquecimento);
  2. envio em curso (POST `/prompt` adiado) → turno aberto → fim (`session.execution.succeeded`);
  3. compactação manual armada (POST `/compact` adiado) → `ended` → ocioso;
  4. compactação automática na ponte ociosa (`started`/`delta`/`ended`);
  5. compactação automática com turno aberto → `settled` → ocioso.
- `casca.html` regenerado pelo gerador (CSP novo).
- `RESULTADO-TUTOR-ISRUNNING-FIEL.md` novo.

## 4. Vermelho / verde (saídas reais, bash, worktree)

Vermelho no HEAD `db215bce` (teste escrito antes da produção; saída real de
`node --test tests/casca-tutor-isrunning-fiel.test.mjs`):

```
✔ health: ocioso devolve isRunning/isStreaming/isCompacting falsos e o uso lido como a fiel (31.810667ms)
✖ health: envio em curso e turno aberto como a fiel (8.73775ms)
✖ health: compactação manual armada marca isCompacting e isRunning, sem isStreaming (7.218708ms)
✔ health: compactação automática na ponte ociosa não marca nenhum campo (8.433083ms)
✖ health: compactação automática com turno aberto mantém isStreaming e não marca isCompacting (8.833708ms)
ℹ tests 5
ℹ suites 0
ℹ pass 2
ℹ fail 3
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 230.925167
```

Falhas reais:

```
✖ health: envio em curso e turno aberto como a fiel
  AssertionError [ERR_ASSERTION]: antes do aceite: _sending conta em isRunning, não em isStreaming
  +   isRunning: false,
  -   isRunning: true,

✖ health: compactação manual armada marca isCompacting e isRunning, sem isStreaming
  AssertionError [ERR_ASSERTION]: compactions.current armado: isRunning inclui compacting, isStreaming fica falso
  +   isRunning: false,
  -   isRunning: true,

✖ health: compactação automática com turno aberto mantém isStreaming e não marca isCompacting
  AssertionError [ERR_ASSERTION]: o turno aberto continua mandando em isStreaming; a automática não vira isCompacting
  +   contextUsage: null,
```

Verde depois da produção (`node --test tests/casca-tutor-isrunning-fiel.test.mjs`):

```
✔ health: ocioso devolve isRunning/isStreaming/isCompacting falsos e o uso lido como a fiel (31.810375ms)
✔ health: envio em curso e turno aberto como a fiel (9.331334ms)
✔ health: compactação manual armada marca isCompacting e isRunning, sem isStreaming (7.159542ms)
✔ health: compactação automática na ponte ociosa não marca nenhum campo (8.085ms)
✔ health: compactação automática com turno aberto mantém isStreaming e não marca isCompacting (7.359ms)
ℹ tests 5
ℹ suites 0
ℹ pass 5
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 226.440292
```

Testes adjacentes (`compactando-snapshot`, `transporte-fiel`, `tutor`):
`ℹ tests 32 / ℹ suites 0 / ℹ pass 32 / ℹ fail 0 / ℹ cancelled 0 / ℹ skipped 0 / ℹ todo 0 / ℹ duration_ms 10704.146292`.

## 5. Gates (saídas reais, bash, worktree)

- Gerador 1: `gerar-shim-casca: CSP sha256-myE8yW8yviZ4UYZe5ghn6+HhsghENEPiouva6zvqtQs= -> sha256-OH8FoLHKGfPz32zpUjtncg8gH+M195Sp3bA24HB7TnU= (3 ocorrências)`
- Gerador 2: `gerar-shim-casca: shim inalterado (sha256-OH8FoLHKGfPz32zpUjtncg8gH+M195Sp3bA24HB7TnU=)`
- `npm run check`: `check: sintaxe ok em 409 arquivos.`
- `npm run verify:fidelidade`: `verify:fidelidade: ok — 673 arquivos conferem com desk/src v1.5.3 (nenhum byte divergiu).`
- `npm test` (exit 0): `ℹ tests 1067 / ℹ suites 9 / ℹ pass 1064 / ℹ fail 0 / ℹ cancelled 0 / ℹ skipped 3 / ℹ todo 0 / ℹ duration_ms 135214.62875`
  (base `db215bce`: 1062/1059/0/3; +5 testes novos).
- `casca.html`: regenerado pelo gerador, CSP novo; `node_modules` permaneceu
  symlink; `package.json`/lock e `casca-real/src` intocados; sem build, sem
  app/fiel, sem rede real, sem dados reais, sem `test:janela`.

## 6. Lacunas honestas

- **Janela de `_configuring`:** o `isRunning` fiel inclui `_configuring`
  (`service.cjs:280,337-343`) durante `set_controls`; o `desk.settings` do
  porte não tem contador equivalente no `health` (fora dos quatro estados
  pedidos). A janela de `_sending`/`_retrying` foi coberta por
  `enviosEmCurso`, que abrange o handler `desk.prompt`/`desk.retryLastTurn`
  inteiro (inclusive a preparação de contexto/MCP antes do POST e a leitura
  de histórico antes do `stageRevert`), um pouco mais larga que `_sending`/
  `_retrying` fiéis; não há teste dedicado para a diferença de fronteira.
- **Metadados do `conversationData` no `health`:** a fiel devolve também
  `caps` (alias de `capabilities`), `detectedOpenCodeOldVersion`,
  `visibleEngines` e `cards`, e `conversationStatus` dinâmico
  (`uncertain`/`invalid` do descritor); o porte mantém o `metaTutor` anterior
  (`engine`, `capabilities`, `detectedOpenCode`, `conversationStatus` fixo
  `{uncertain:false, invalid:false}`). Lacuna anterior a esta fatia, não
  alterada aqui.
- **`isTurnActive` não existe no `health`:** o porte também não o expõe; o
  religamento usa `tradutorTutor.ocupado() || tradutorTutor.compactando()`
  (`shim-boot.mjs:862`), que nos quatro estados da tabela coincide com o
  `service.isTurnActive` fiel, mas não inclui `_sending` (envio antes do
  aceite).
- **Compactação manual + turno simultâneos:** a fiel recusa `/compact` com
  `assertIdle` (`tutor-session-ipc.cjs:135`), então essa combinação não é um
  estado alcançável pelo IPC; a fórmula portada devolveria `isRunning:true`,
  `isStreaming:true`, `isCompacting:true`, mas não há caso de teste.
- **`retryLastTurn`:** foi envolvido em `contandoEnvio`, mas a tabela não tem
  caso próprio de refazer em curso (só prompt); o caminho usa o mesmo contador.
- **Sem prova de app/fiel:** comportamento provado nos testes de nó do shim e
  na leitura da fiel; build, execução real do app/fiel e `test:janela` não
  rodados por ordem do pedido.
