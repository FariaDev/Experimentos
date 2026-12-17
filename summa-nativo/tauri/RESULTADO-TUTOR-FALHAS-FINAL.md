# RESULTADO — tutor-falhas-final: err.model.uncertain, retryLastTurn, HTTP do lateral e session.error como a fiel

Data: 2026-12-17. Worktree `/Volumes/Hd 1tb/summa-slices/tutor-compactacao`,
branch `t3/tutor-falhas-final` (base `3c16fe82`), sem push.

Linha datada de progresso (2026-12-17): fiel lida em `~/Developer/summa/desk`;
verificação dos seis itens contra a base; testes novos escritos; vermelho real
com a produção da base restaurada sem stash (7 falhas); produção corrigida;
verde novo e existente; gerador 2×; gates completos; commit local (hash no fim).

## 1. Tabela fiel × porte

| Item | Fiel (arquivo:linha) | Porte (arquivo:linha) | Situação |
|---|---|---|---|
| `session.error` com `model-not-found-session-error` | `src/agents/opencode-events.cjs:293-302` (`sessionError` manda recusa de modelo para `execution('failed')`); `:220-226` (`execution` faz `flush()`, não emite `error` em recusa de modelo, emite `execution`); `src/agents/opencode-adapter.cjs:282-289` (loga `erro do provedor`, emite `model_refusal` com `opencode.controls.turnUnavailable`, chama `recoverModelChoice`, liquida o turno); `src/agents/opencode-failure.mts:65-75` (`isModelRefusal`); `:37-43` (`turnErrorPayload` sem `fatal`); `src/agents/opencode-provider-auth.mts:68-73` (`handleProviderError` emite `error` sem `fatal`); `src/agents/opencode-events.cjs:301` (`OPENCODE_SESSION_ERROR` sem `fatal`) | `casca-real/tutor-fake.mjs:696-729` (`falhaDoTurno`: flush antes da marca na recusa de modelo, `turn_mark`, `aoRecusarModelo`, `liquidar({isError:true})`, `desk_error` sem `fatal` em `OPENCODE_SESSION_ERROR` e com `fatal:false` só em `OPENCODE_TURN_FAILED` em `:721-725`); `:825-829` (`session.error` pelo mesmo caminho); `casca-real/tutor-falhas.mjs:124-128` (`ehRecusaDeModelo`) | Recusa de modelo já estava fechada pela base `3c16fe82` (testes `casca-tutor-falhas-classes` e `casca-tutor-compactacao-final`); esta fatia alinhou o `fatal` ausente do `session.error` genérico (`opencode-events.cjs:301`, `agent-service-events.mts:25`) e acrescentou teste de janela com `session.error` + `MODEL_NOT_FOUND_400` |
| `err.model.uncertain` (quando nasce, texto do catálogo) | `tutor-session-ipc.cjs:141-147`: depois de `isRunning` (`err.model.busy`, `:144`), se a mudança tem `model` ou `level` e `b.uncertain` ou descritor com `delivery.status === 'uncertain'`, lança `message('err.model.uncertain')` (`:145`); refresh `{}` cai em `openCodeSettings` → `initialize_controls` (`:155`) → `service.cjs:329-330` (`canChangeControls(_busy,false,false,uncertain)` falso → `opencode.svc.waitTurn`); `src/locales/pt-BR.json:889` / `en.json:889` ("A entrega anterior está incerta; comece outra sessão para mudar os controles." / "The previous delivery is uncertain; start another session to change the controls.") | `casca-real/shim-boot.mjs:4514-4524`: `err.model.busy` primeiro; depois `entregaIncertaNaConversaAtualTutor()` (`:1352-1354`, lê memória + descritor/loja) → `err.model.uncertain` para `model`/`level` e `opencode.svc.waitTurn` para refresh; textos vêm do catálogo fiel embutido (`casca-real/src/locales/{pt-BR,en}.json:889`) | **Corrigido nesta fatia** (faltava no porte) |
| `retryLastTurn` (o que reenvia e quando recusa) | `src/agents/service.cjs:382-418`: recusa `RETRY_UNSUPPORTED` (capacidade), `RETRY_BUSY` (`_busy()` inclui envio/refazer/configuração/turno), `RETRY_UNCERTAIN`, `RETRY_NO_TURN` (sem turno ou sem fala do aluno), `RETRY_NO_ENGINE_ID` (turno sem `messageId`), `RETRY_EMPTY` (texto vazio); marca `_retrying=true` antes do `stageRevert`; `:404` corta o histórico local; `:407` reenvia o MESMO pacote via `_deliverPrompt(...,{retry:true})` (texto montado + imagens + modelo, sem reinterpretar `/`); `:412-416` se `error.notSent===true` restaura histórico e chama `undoRevert()` (aviso `desk_warn` se o undo falhar); incerteza (`notSent:false`) NÃO desfaz o revert; `src/agents/opencode-revert.cjs:24-31` (`POST /revert/stage`, erro `OPENCODE_REVERT_REFUSED` `notSent:true`), `:39-45` (`DELETE /revert`, erro `OPENCODE_REVERT_UNDO_REFUSED`); `tutor-session-ipc.cjs:167-175` devolve `{refused:true, code}` só para `notSent` com `code` (ex.: `OPENCODE_REVERT_REFUSED`), senão relança o erro (recusa de reenvio `err.opencode.refused` sem `code` e incerteza `err.opencode.unconfirmed`); `src/agents/opencode-delivery.cjs:108-116`; `src/retry-text.mjs:5-12` | `casca-real/apoio-shim.mjs:1105-1198`: ordem de recusa `RETRY_BUSY` (`emCurso > 1`/turno/configuração), `RETRY_UNCERTAIN`, `RETRY_NO_TURN`, `RETRY_NO_ENGINE_ID`, `RETRY_EMPTY`; `:1141-1144` stage e `OPENCODE_REVERT_REFUSED`; `:1145-1152` época de entrega e mesmo corpo (`text`, `files`, `model`, `resume:true`); `:1161-1193` classifica resposta (recusa → `DELETE /revert`, aviso em falha do undo, relança `err.opencode.refused` `notSent:true`; incerteza → `marcarEntregaIncerta`, mantém revert, relança `err.opencode.unconfirmed` `uncertain:true`); `:805-809` guarda o `messageId` do aceite para o stage; `:1194-1197` devolve `{streaming, retried:true, messageId}` | **Corrigido nesta fatia** (porte não tinha `RETRY_NO_ENGINE_ID`/`RETRY_EMPTY`, não recusava segundo clique/envio durante o stage, não desfazia revert em falha antes do aceite, não marcava incerteza nem usava o catálogo no reenvio) |
| Classificação de erro HTTP no side chat | `src/agents/opencode-http.cjs:21,142-144` (`REFUSAL_STATUSES = {400,401,404,409}`, `isRefusal`); `src/agents/opencode-delivery.cjs:96-116` (`admitTurn`: aceito → abre turno; `Refused` → `err.opencode.refused {notSent:true,status}`; resto → `err.opencode.unconfirmed {uncertain:true,notSent:false,status}`); `sidechat-manager.cjs:628-644` (catch: `refused = error.notSent===true`; tira a fala só se recusado; `delivery.status` `refused`/`uncertain`; devolve `{sent:false, retryable:refused, uncertain:!refused, error:error.message}`); `sidechat-engine.cjs:41-44` (mesmo `service.request('prompt')`) | Classificador único em `casca-real/tutor-falhas.mjs:19-40` (`STATUS_RECUSA_HTTP`, `ehRecusaHttp`, `classificarRespostaHttp`), usado por `casca-real/apoio-shim.mjs:783` (prompt principal), `:1071` (compactação), `:1163` (refazer) e `casca-real/sidechat-shim.mjs:793-812` (lateral: recusa tira bolha, marca `refused`, devolve `err.opencode.refused`; incerteza mantém bolha, marca `uncertain`, devolve `err.opencode.unconfirmed`; sem `agent_settled` sintético no pré-aceite) | **Corrigido nesta fatia** (o lateral tratava TODO status não aceito como recusa e devolvia texto pt-BR `"O tutor recusou a mensagem (HTTP N)."`; agora usa o mesmo classificador e o catálogo do principal) |
| `deliveryEpoch` em envio recusado antes do aceite | `src/agents/opencode-adapter.cjs:386` (`deliverPrompt`: `if (input.delivery !== 'steer') this.deliveryEpoch += 1` antes do `connect`/POST), `:409` (`deliverCommand`), `:99` (zerado no bind); `src/agents/opencode-adapter-controls.mts:61-66` (`sameRefusal` compara `deliveryEpoch`); `service.cjs:407` (refazer passa pelo mesmo `deliverPrompt`) | `casca-real/apoio-shim.mjs:702` (prompt chama `iniciarEntrega` antes de `garantirTutor`/POST, fora do steer), `:1145` (refazer chama antes do POST), `casca-real/shim-boot.mjs:4837` (`iniciarEntrega → recuperacaoModeloTutor.novaEntrega()`), `casca-real/tutor-falhas.mjs:295-297` (`epocaEntrega += 1`), `:248-251` (`mesmoRecusado` compara a época de entrega) | Já fechado na base (`a9689984` / `casca-tutor-falhas-catalogo.test.mjs:127-146,171-198`); testes existentes continuam verdes, inclusive o refazer recusado com 503 |
| Escolha concorrente de modelo durante recuperação | `src/agents/opencode-adapter-controls.mts:116-143` (`recoverSelection`: `sameRefusal` depois do padrão e do POST; §657 emite aviso aplicado se o padrão entrou mesmo com escolha concorrente); `:155-171` (`recoverModelChoice`: uma recuperação por turno, `modelRecovery`); `:214-229` (`setControls`: `selectionEpoch += 1` antes de qualquer espera e espera `modelRecovery`); `service.cjs:329-343` (`_configuring` em volta do `set_controls`) | `casca-real/tutor-falhas.mjs:239-303` (`criarRecuperacaoModelo`: `mesmoRecusado`, `recuperar` com padrão otimista antes do POST, aviso aplicado em corrida, restauração da salva se POST falhar, uma por turno, `escolhaDoAluno` incrementa época e espera, `novaEntrega`, `abrirTurno`); `casca-real/shim-boot.mjs:768-812` (fiação), `:4546-4551` (`_configuring` + `escolhaDoAluno` espera a recuperação antes de aplicar a escolha), `:837-838` (`aoRecusarModelo`/`aoAbrirTurno`) | Já fechado na base (`a9689984`); coberto por `casca-tutor-falhas-catalogo.test.mjs:148-169,200-230` (escolha durante consulta do padrão, durante o POST do padrão, e escolha prevalece) |

## 2. O que mudou no porte

- `casca-real/tutor-falhas.mjs`:
  - `STATUS_RECUSA_HTTP` (`:23`), `ehRecusaHttp` (`:26-28`) e `classificarRespostaHttp` (`:37-40`): um classificador só para principal, refazer, compactação e lateral, espelhando `isRefusal` + `outcome` da fiel.
- `casca-real/apoio-shim.mjs`:
  - prompt principal (`:781-799`) usa `classificarRespostaHttp` (refusal → `err.opencode.refused`; resto → `marcarEntregaIncerta` + `err.opencode.unconfirmed`);
  - compactação (`:1071`) usa o mesmo classificador;
  - aceite guarda `messageId` do servidor em `ultimoTurno` (`:805-809`);
  - `retryLastTurn` (`:1105-1198`) reescrito conforme a fiel: recusas `RETRY_BUSY`/`RETRY_UNCERTAIN`/`RETRY_NO_TURN`/`RETRY_NO_ENGINE_ID`/`RETRY_EMPTY`; `OPENCODE_REVERT_REFUSED`; reenvio do mesmo pacote; recusa HTTP antes do aceite desfaz o revert (`DELETE /revert`) e relança `err.opencode.refused`; incerteza marca `uncertain`, mantém o revert e relança `err.opencode.unconfirmed`; erro de transporte marca incerteza e relança.
- `casca-real/shim-boot.mjs`:
  - `settings` (`:4519-4524`) recusa com `err.model.uncertain` troca de modelo/esforço em conversa incerta e com `opencode.svc.waitTurn` o refresh, depois do `err.model.busy`.
- `casca-real/sidechat-shim.mjs`:
  - importa `mensagemTutor`/`classificarRespostaHttp` (`:1-3`); o pré-aceite (`:791-812`) separa recusa provada de incerteza com as mesmas mensagens do catálogo e o mesmo estado de descritor da fiel; removeu o `agent_settled` sintético do catch de transporte (a fiel não emite terminal antes do aceite).
- `casca-real/tutor-fake.mjs`:
  - `falhaDoTurno` (`:721-725`) só põe `fatal:false` em `OPENCODE_TURN_FAILED`; `OPENCODE_SESSION_ERROR` sai sem `fatal`, como `opencode-events.cjs:301`.
- `casca.html`: regenerado pelo gerador (`CSP sha256-GFbBjok… -> sha256-zWyQ8W+cauChdUGPoSOvNps7KmomdmmmutR6RitFtP0=`, 3 ocorrências; 2ª execução "shim inalterado"), commitado.

## 3. Testes existentes alterados (asserção antes → depois → fiel)

1. `tests/casca-b11-fatia5.test.mjs` — `'fatias 5: HTTP 400 tira a bolha; exceção vira incerto que trava o próximo'`
   - Antes: `assert.match(envioRec.error, /HTTP 400/);`
   - Depois: `assert.equal(envioRec.uncertain, false); assert.deepEqual(parseMessage(envioRec.error), {key: 'err.opencode.refused', args: {action: 'opencode.action.prompt'}});`
   - Justificativa fiel: `sidechat-manager.cjs:634-643` (devolve `error.message` do serviço), `opencode-delivery.cjs:108-113` (`err.opencode.refused` com `action: 'opencode.action.prompt'`), `opencode-http.cjs:21,142-144` (400 é `isRefusal`).
2. `tests/casca-tutor-falhas-catalogo.test.mjs` — `'retryLastTurn recusado antes do aceite invalida a recuperação de modelo em voo'`
   - Antes: `await assert.rejects(() => desk.retryLastTurn(), /reenvio recusado pelo tutor \(HTTP 503\)/);`
   - Depois: `assert.rejects(..., erro => parseMessage(erro.message) === {key:'err.opencode.unconfirmed', args:{action:'opencode.action.prompt'}} && erro.uncertain === true && erro.notSent === false)`.
   - Justificativa fiel: `opencode-delivery.cjs:115-116` (503 fora de `isRefusal` é `Uncertain` → `err.opencode.unconfirmed {uncertain:true, notSent:false, status}`), `tutor-session-ipc.cjs:169-174` (erro sem `code` é relançado, não vira `{refused}`).
3. `tests/casca-tutor-falhas-classes.test.mjs` — `'tradutor: session.error classificado e compactação que falha seguem a frase fiel e o log'`
   - Antes: `assert.equal(erro.fatal, false);`
   - Depois: `assert.equal(Object.hasOwn(erro, 'fatal'), false);`
   - Justificativa fiel: `opencode-events.cjs:301` (`session.error` emite `turnErrorPayload('OPENCODE_SESSION_ERROR', ...)` sem `fatal`), `opencode-failure.mts:37-43` (`turnErrorPayload` só devolve `code`, `message`, `auth?`, `detail?`), `opencode-provider-auth.mts:68-73` (repassa `visible` sem `fatal`), `agent-service-events.mts:25` (só inclui `fatal` se booleano); `opencode-events.cjs:224` só põe `fatal:false` em `OPENCODE_TURN_FAILED`.

Nenhuma outra asserção existente foi mudada; o teste B8c (`tests/casca-tutor-b8.test.mjs:183-201`) já estava com as expectativas fiéis na base `3c16fe82` e permaneceu intocado.

## 4. Vermelho / verde (saídas reais, bash, worktree)

Vermelho real com a produção da base restaurada temporariamente (backup em pasta temporária apagada depois, sem stash; `tutor-falhas.mjs` manteve só o export novo do classificador para os testes carregarem), `node --test tests/casca-tutor-falhas-final.test.mjs tests/casca-b11-fatia5.test.mjs tests/casca-tutor-falhas-catalogo.test.mjs tests/casca-tutor-falhas-classes.test.mjs`:

```
✖ fatias 5: HTTP 400 tira a bolha; exceção vira incerto que trava o próximo
✖ retryLastTurn recusado antes do aceite invalida a recuperação de modelo em voo
✖ tradutor: session.error classificado e compactação que falha seguem a frase fiel e o log
✖ settings recusa troca de modelo/esforço com err.model.uncertain em conversa incerta, como pi-settings
✖ classificação HTTP é uma só e o side chat segue refused/uncertain da fiel com o catálogo
✖ retryLastTurn reenvia o mesmo pacote, usa o messageId do aceite e recusa ocupado/sem turno/id/texto
✖ retryLastTurn: 409 desfaz o revert e relança err.opencode.refused; 503 marca uncertain e mantém o revert
ℹ tests 31
ℹ suites 0
ℹ pass 24
ℹ fail 7
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 339.699417
```

(Destaques: `settings` devolvia `{key:'opencode.controls.modelUnavailable', args:{model:'opencode/gpt-6.2-astra', effort:''}}` em vez de `err.model.uncertain`; o side chat devolvia `uncertain: undefined` e texto HTTP; o refazer não retornava `retried`/`messageId`, não rejeitava o 409 e não marcava incerteza no 503.)

Verde depois da produção, `node --test tests/casca-tutor-falhas-final.test.mjs tests/casca-tutor-falhas-catalogo.test.mjs tests/casca-b11-fatia5.test.mjs tests/casca-tutor-falhas-classes.test.mjs tests/casca-tutor-ocupado-recusa.test.mjs tests/casca-tutor-compactacao-final.test.mjs tests/casca-tutor-b8.test.mjs tests/casca-tutor-conversa-meta.test.mjs`:

```
✔ fatias 5: HTTP 400 tira a bolha; exceção vira incerto que trava o próximo
✔ falhas: frases antigas são marcadas do catálogo fiel e traduzem em pt-BR e en
✔ envio recusado antes do aceite invalida a recuperação de modelo em voo
✔ settings concorrente pelo shim-boot: escolha do aluno vence a recuperação em voo
✔ retryLastTurn recusado antes do aceite invalida a recuperação de modelo em voo
✔ settings durante o POST do padrão pelo shim-boot: espera a recuperação e a escolha prevalece
✔ tradutor: session.error com recusa de modelo marca o turno e pede a recuperação
✔ tradutor: session.error classificado e compactação que falha seguem a frase fiel e o log
✔ settings recusa troca de modelo/esforço com err.model.uncertain em conversa incerta, como pi-settings
✔ classificação HTTP é uma só e o side chat segue refused/uncertain da fiel com o catálogo
✔ retryLastTurn reenvia o mesmo pacote, usa o messageId do aceite e recusa ocupado/sem turno/id/texto
✔ retryLastTurn: 409 desfaz o revert e relança err.opencode.refused; 503 marca uncertain e mantém o revert
✔ session.error com model-not-found-session-error marca o turno e recupera o modelo como a fiel
✔ settings recusa com err.model.busy em turno aberto, envio em curso e compactação como pi-settings/isRunning
✔ prompt não-steer durante turno aberto é recusado com opencode.svc.busy; steer segue aceito como canSteer
✔ prompt: resposta HTTP não aceita segue o outcome da fiel e marca conversationStatus.uncertain fora das recusas provadas
✔ capabilities segue opencodeCaps sem catálogo e opencodeControlCaps com modelo/esforço do snapshot como a fiel
ℹ tests 52
ℹ suites 0
ℹ pass 52
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 10242.208959
```

## 5. Gates (saídas reais, bash, worktree)

- `node scripts/gerar-shim-casca.mjs` (1ª):
  `gerar-shim-casca: CSP sha256-GFbBjokhsnMeSFyZaJrec6T61kWVBIEg3tepRzlhCDE= -> sha256-zWyQ8W+cauChdUGPoSOvNps7KmomdmmmutR6RitFtP0= (3 ocorrências)`
- `node scripts/gerar-shim-casca.mjs` (2ª):
  `gerar-shim-casca: shim inalterado (sha256-zWyQ8W+cauChdUGPoSOvNps7KmomdmmmutR6RitFtP0=)`
- `npm run check`: `check: sintaxe ok em 413 arquivos.` (exit 0)
- `npm run verify:fidelidade`: `verify:fidelidade: ok — 673 arquivos conferem com desk/src v1.5.3 (nenhum byte divergiu).` (exit 0)
- `npm test` (inteiro, bash, exit 0): `ℹ tests 1086 / ℹ suites 9 / ℹ pass 1083 / ℹ fail 0 / ℹ cancelled 0 / ℹ skipped 3 / ℹ todo 0 / ℹ duration_ms 39474.971625`
  (eram 1081/1078/0/3 na base `3c16fe82`; +5 testes novos em `tests/casca-tutor-falhas-final.test.mjs`).
- `node_modules` permaneceu symlink para `fase-1`; `package.json`/lock, `casca-real/src`, `ESTADO.md`, `PARIDADE.md`, `scripts/semente-*`, `scripts/guarda-sementes*`, `scripts/estado-travado/` e `testes-janela/` intocados. Sem build, sem app/fiel, sem rede real, sem dados reais, sem `test:janela`, sem `cargo` (nenhum Rust alterado). Backup temporário de red apagado.

## 6. Lacunas honestas

- **`retryLastTurn` sem descritor `nativeTurns`:** o porte não persiste a lista `nativeTurns` no descritor/sidecar como `native-persistence.cjs:72-89`; na conversa reaberta ele cai no último usuário do histórico do servidor. O fiel recusa `RETRY_NO_TURN` em descritor antigo sem `nativeTurns` (`service.cjs:387-388`), enquanto o porte ainda consegue refazer se o histórico tiver um usuário com id. Também não há restauração do histórico local (`service.messages`) no caso de incerteza pós-aceite porque o porte lê o histórico do servidor; o revert pendente e o `delivery.status='uncertain'` ficam iguais à fiel.
- **Códigos não exercitados no porte:** `RETRY_UNSUPPORTED` (só OpenCode no porte, `retryLastTurn` sempre suportado) e `RETRY_NO_TURN` para `index<0` com turno existente continuam sem caso dedicado; `retryLastTurn` com tutor desligado segue o stub nomeado.
- **Lateral fora do recorte:** `sidechatSetModel` do porte continua simplificado (grava `descriptor.model` sem `set_controls`/POST `/model`/catálogo) e as mensagens `err.sidechat.*` do lateral ainda usam `TEXTOS_TUTOR` em texto plano, não a marca do catálogo; a classificação HTTP do envio, que era o pedido, usa o mesmo classificador e as mesmas mensagens marcadas do principal.
- **Transporte do prompt principal:** falha de transporte no `prompt` principal continua rejeitando (`casca-tutor-conversa-meta.test.mjs:205-230` espera rejeição com `uncertain:true`), enquanto o ramo nativo do `tutor-prompt-host.cjs:182` devolveria `{sent:false,uncertain:true,error}`; divergência anterior a esta fatia, preservada para não mudar contrato fora do pedido.
- **Sem prova de janela:** `test:janela` não rodado; a prova desta fatia é unitária/integração Node (shim + fake roteirizado) e o teste de `session.error` de recusa de modelo usa o `MODEL_NOT_FOUND_400` do fake, não o servidor real.
