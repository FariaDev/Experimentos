# RESULTADO — tutor-lateral-modelo-fiel: sidechatSetModel, err.sidechat.* do catálogo e nativeTurns do refazer

Data: 2026-12-17. Worktree `/Volumes/Hd 1tb/summa-slices/tutor-compactacao`,
branch `t3/tutor-lateral-modelo-fiel` (base `869324e8`), sem push.

Linha datada de progresso (2026-12-17): fiel lida em `~/Developer/summa/desk`;
tabela fiel × porte e testes novos escritos; vermelho real capturado sem stash
(arquivo novo: 10 de 11 falham; existentes alterados: 5 de 36 falham);
produção corrigida em `sidechat-shim.mjs` e `apoio-shim.mjs`; verde novo e
existente; gerador 2× (`casca.html` commitado); gates gerais; commit local
(hash na entrega). Nada em `casca-real/src`, `package.json`/lock, `ESTADO.md`,
`PARIDADE.md`, `scripts/`, `testes-janela/`, Rust ou `~/Developer/summa/desk`
foi tocado; `node_modules` seguiu symlink para `fase-1`. Sem build, sem
app/fiel, sem rede real, sem dados reais.

## 1. Tabela fiel × porte

| Ponto | Fiel (arquivo:linha) | Porte (arquivo:linha) | Situação |
|---|---|---|---|
| `err.sidechat.*` e demais erros do lateral com a marca do catálogo (`uiMsg`/`message`) | `sidechat-manager.cjs:108,114,146,149,151,281,295,416,453,488,543,548,556,559,577,585,632,646,675-685,716-719` (`uiMsg('err.sidechat.*')`, `err.model.notInTutor`, `err.dialog.notAccepted`); `sidechat-store.cjs:214-227` (`uiMsg('err.sidechat.refsMax/refRange')`, `err.ref.reselect`); `notebook-note.cjs:29,45` (`notebookRecorte`/`notebookUnknown`); `sidechat-engine.cjs:91` (`recordMissing`); `src/i18n.mjs:103-123` (`message`); textos `src/locales/{pt-BR,en}.json:756,888,894,1010,1028-1047,1943` | `casca-real/sidechat-shim.mjs:136-150` (`refsLimpasLateral` marca `refsMax`/`ref.reselect`/`refRange`), `:443-448` (`notFound`/`wrongSession`/`engineChanged`), `:482,595,642,660,667,675,699,703,708,711,721,724,858,865-866` (todas as mensagens `err.sidechat.*`), `:953-962,976-988,1043-1056` (`err.model.notInTutor`, `uncertain`, `waitTurn`, `opencode.svc.waitTurn`, `modelUnavailable`, `err.opencode.modelRefused`, `noPending`, `noDialog`, `err.dialog.notAccepted`); `TEXTOS_TUTOR` (`:33-77`) ficou só com textos de envelope/exibição/estudo (sem cópia plana dos erros) | **Corrigido nesta fatia**: todo `err.sidechat.*` do lateral e os erros de catálogo usados por ele saem marcados por `mensagemTutor`; o renderer resolve o idioma pelo catálogo fiel. `err.sidechat.recordMissing` não tem fluxo correspondente no porte (`garantirCanal` não lê descritor nativo com falha de registro) |
| `sidechatSetModel` fiel | `sidechat-manager.cjs:675-685`: `isPlainObject(input)` → `resolve` → `isPlainObject(input.model)` senão `err.model.notInTutor` → `uncertainOf` senão `err.sidechat.uncertain` → `ensureChannel` → `channel.setModel` (ou `err.model.notInTutor`) → `channel.isBusy()` senão `err.sidechat.waitTurn` → `channel.setModel(input.model)` → `payloadFor`; `sidechat-engine.cjs:98-104`: `get_controls`, `selectionFromChange`, `set_controls`, `setModel`; `src/agents/service.cjs:329-343`: `canChangeControls` (`opencode.svc.waitTurn`), `_configuring`, `adapter.setControls(..., {persistSelection})`; `src/agents/opencode-adapter-controls.mts:214-229`: busy → `opencode.svc.waitTurn`, `selectionEpoch`, espera `modelRecovery`, carrega catálogo se `!(catalog.length > 0 && modelApplied)`, `compile` contra catálogo, `switchModel`, `modelApplied`, `persistSelection({model, effort})`; `:178-186`: `POST /api/session/:id/model {model: ref}` e falha `err.opencode.modelRefused {model, status, notSent}`; `src/agents/opencode-controls.cjs:52-78` (`GET /api/model` em `readCatalog/load`, vazio não apaga catálogo), `:170-178` (`compile`: `opencode.controls.modelUnavailable`/`effortUnsupported` com `{model, effort, reason, notSent}`), `:190-202` (`selectionFromChange`: modelo inválido → `err.model.notInTutor {notSent}`); `src/agents/opencode-tutor-host.cjs:178-236` (`connectSide` com `selection` do descritor e `onSelection`); `src/agents/native-persistence.cjs:58-60` (`onSelection` grava `model`/`effort` no descritor nativo); `sidechat-manager.cjs:393` (`storedModel` no payload) | `casca-real/sidechat-shim.mjs:196-204` (`carregarCatalogoLateral`: `GET /api/model` via `tutorHttp`, `catalogoDoServe`, falha lista vazia); `:424-428` (entrada com `catalogoModelos`, `modeloAplicado`, `configurando`); `:944-997` (`sidechatSetModel`: objeto → resolve → legado → modelo objeto → incerta → `garantirCanal` → ocupada por tradutor/transmitting/`configurando` → incerta pós-canal `opencode.svc.waitTurn` → `selecaoDeMudanca` → `configurando=true` → carrega catálogo se `!(visto.length > 0 && modeloAplicado)` → `compilarSelecao` com `opencode.controls.modelUnavailable`/`effortUnsupported` `{model, effort}` e `{notSent, reason}` → `POST /api/session/:serverId/model {model: compilada.ref}` → `err.opencode.modelRefused {model}` `{notSent, status}` → `descritor.model = compilada.model`, `modeloAplicado=true`, `salvarDescritor` → `payloadPara`); `:609-611` e `:710-712` incluem `configurando` em `busy`/recusa de prompt (`podeEnviarLateral`) | **Corrigido nesta fatia**: `sidechatSetModel` agora valida forma/incerteza/ocupação na ordem fiel, lê o catálogo na primeira troca do canal, recusa modelo fora do catálogo sem escrever, faz `POST /model` na sessão do lateral e só persiste `descriptor.model` depois do aceite. A arquitetura do porte não tem `/get_controls`/`set_controls` HTTP: o equivalente é `selecaoDeMudanca` + `compilarSelecao` + `GET /api/model` + `POST /model`, os mesmos helpers do `settings` principal |
| `retryLastTurn` persiste `nativeTurns` e trata descritor antigo sem o campo | `src/agents/native-persistence.cjs:42-47` (`turns()` = `Array.isArray(record?.nativeTurns) ? record.nativeTurns : []`), `:52-56` (`persistDelivery` em sidecar), `:72-75` (`lastTurn()` devolve último ou `null`), `:78-86` (`onTurn`: exige `user`/`messageId` string; `retry:true` faz `pop`; `push`; `slice(-MAX_NATIVE_TURNS)`; `writeTurnMetadata({nativeTurns})`); `src/agents/native-turns.cjs:11-44` (`MAX_NATIVE_TURNS=200`, `validateNativeTurns`, `patchNativeTurns`); `src/agents/service.cjs:351-357` (`_lastTurnInfo`: memória do bridge vence, senão `_readTurn()` do descritor), `:387-389` (`!turn` → `RETRY_NO_TURN`; `!turn.messageId` → `RETRY_NO_ENGINE_ID`), `:390-393` (`_lastUserIndex()<0` → `RETRY_NO_TURN`; texto vazio → `RETRY_EMPTY`), `:399-408` (`_retrying`, `stageRevert(turn.messageId)`, `_deliverPrompt` sem reinterpretar), `:409-416` (`notSent` restaura histórico e desfaz revert; incerteza não desfaz), `:459-466` (aceite: `messageId`, `turn={user, messageId, retry?}`, memória, `onTurn`); `src/agents/native-persistence.cjs:70-75` (descritor antigo sem lista → `lastTurn()` `null` → `RETRY_NO_TURN`); `src/agents/conversations.cjs:168` (validação do campo persistido); `src/agents/conversation-turn.cjs:114,167` (`nativeTurns` no arquivo pequeno do turno) | `casca-real/apoio-shim.mjs:418-431` (`registrarTurnoMotor`: `nativeTurns` na entrada da sessão em `tutor-sessoes.json`, `retry:true` faz `pop`, teto 200, `{user, messageId}`); `:819-846` (aceite do prompt: calcula `idInterno`/`messageIdServidor`, grava `nativeTurns`, `gravarLojaSessoes`, aviso `opencode.svc.cacheFail` se falhar, só depois `abrirTurno`); `:1128-1200` (refazer: memória do bridge (`ultimoTurno`) ou último item de `descricao.nativeTurns`; sem lista/item → `RETRY_NO_TURN`; `messageId` vazio → `RETRY_NO_ENGINE_ID`; reaberto lê último usuário do histórico (`indice < 0` → `RETRY_NO_TURN`), usa o `messageId` do descritor no `stage`; vazio → `RETRY_EMPTY`); `:1201-1277` (stage, prompt, classificador HTTP único `classificarRespostaHttp` reusado de `tutor-falhas.mjs`, `undoRevert`/`DELETE /revert` em `notSent`, incerteza mantém revert, aceite faz `pop+push` em `nativeTurns` via `registrarTurnoMotor({retry:true})` e grava a loja) | **Corrigido nesta fatia**: o aceite do prompt e do refazer persistem `nativeTurns` na entrada da sessão (`tutor-sessoes.json`); conversa reaberta usa o `messageId` do `nativeTurns` (não re-deriva do histórico); descritor antigo sem o campo continua abrindo e o refazer devolve `RETRY_NO_TURN` em vez de cair no último usuário do histórico |
| `RETRY_UNSUPPORTED` e `index<0` | `src/agents/service.cjs:24-33` (`capabilities(engine).retryLastTurn = isOpenCode`), `:382-384` (`retryLastTurn` recusa `RETRY_UNSUPPORTED` quando capacidade falsa, antes de busy/incerto/escrita), `:358-359` (`_canRetryLastTurn` exige `retryLastTurn` e `_lastUserIndex() >= 0`), `:390-391` (`index<0` → `RETRY_NO_TURN`); `tutor-session-ipc.cjs:167-175` (erro com `notSent` e `code` volta `{refused:true, code}`) | `casca-real/apoio-shim.mjs:1131-1140` (motor da sessão no descritor/`sessaoAtualTutor`: diferente de `'opencode'` → `{refused:true, code:'RETRY_UNSUPPORTED'}` antes de `garantirTutor`/escrita); `:1151-1196` (ordem: sem turno/memória → `RETRY_NO_TURN`; `messageId` vazio → `RETRY_NO_ENGINE_ID`; último usuário do histórico ausente (`indice < 0`) → `RETRY_NO_TURN`; texto vazio → `RETRY_EMPTY`) | **Corrigido nesta fatia**: casos `RETRY_UNSUPPORTED` (descritor de motor não-OpenCode) e `index<0` (turno salvo em `nativeTurns` sem fala do usuário no histórico) com testes comportamentais próprios |

### 1.1 Chaves e textos do catálogo fiel usados nos pontos acima

Fontes: `desk/src/locales/pt-BR.json` e `desk/src/locales/en.json` (linhas entre parênteses).

| Chave | pt-BR | en | Linhas fiel (pt-BR / en) |
|---|---|---|---|
| `err.sidechat.attachInvalid` | Anexos inválidos no chat lateral: recebi {received}; esperava até 4 imagens e até 4 cadernos. | Invalid attachments in the side chat: got {received}; expected up to 4 images and up to 4 notebooks. | 1029 / 1029 |
| `err.sidechat.copyFail` | Não foi possível copiar o contexto da sessão principal. | Could not copy the context of the main session. | 1030 / 1030 |
| `err.sidechat.createFail` | Não foi possível criar o chat lateral. | Could not create the side chat. | 1031 / 1031 |
| `err.sidechat.engineChanged` | O programa do tutor desta sessão mudou; abra um novo chat lateral. | This session’s engine changed; open a new side chat. | 1032 / 1032 |
| `err.sidechat.interrupted` | O envio foi interrompido antes da confirmação; a mensagem não é repetida automaticamente. | The send was interrupted before confirmation; the message is not repeated automatically. | 1033 / 1033 |
| `err.sidechat.mainChanged` | A sessão principal mudou durante a abertura; tente de novo. | The main session changed while opening; try again. | 1034 / 1034 |
| `err.sidechat.noDialog` | Não há diálogo pendente para esta resposta neste chat lateral. | There is no pending dialog for this answer in this side chat. | 1035 / 1035 |
| `err.sidechat.noPending` | Nenhum pedido pendente neste chat lateral. | No pending request in this side chat. | 1036 / 1036 |
| `err.sidechat.notFound` | Chat lateral não encontrado. | Side chat not found. | 1037 / 1037 |
| `err.sidechat.notebookUnknown` | O caderno {received} não é um que a Summa conheça; mande a página de novo pelo Ambitus. | Summa does not know the notebook {received}; send the page again from Ambitus. | 1038 / 1038 |
| `err.sidechat.notebookRecorte` | O trecho {received} não tem x, y, largura e altura válidos; mande a página de novo pelo Ambitus. | The excerpt {received} does not have a valid x, y, width and height; send the page again from Ambitus. | 1039 / 1039 |
| `err.sidechat.pending` | O envio anterior ainda não foi confirmado; aguarde um instante. | The previous send has not been confirmed yet; wait a moment. | 1040 / 1040 |
| `err.sidechat.refRange` | Referência inválida: página fora do intervalo. | Invalid reference: page out of range. | 1042 / 1042 |
| `err.sidechat.refsMax` | Referências demais: no máximo duas páginas. | Too many references: at most two pages. | 1043 / 1043 |
| `err.sidechat.tooLong` | Mensagem grande demais para o chat lateral. | Message too long for the side chat. | 1044 / 1044 |
| `err.sidechat.uncertain` | A entrega anterior está incerta; abra um novo chat lateral para continuar sem repetir a mensagem. | The previous delivery is uncertain; open a new side chat to continue without repeating the message. | 1045 / 1045 |
| `err.sidechat.waitTurn` | Aguarde o turno atual antes de enviar outra mensagem. | Wait for the current turn before sending another message. | 1046 / 1046 |
| `err.sidechat.wrongSession` | Este chat lateral não pertence à sessão atual. | This side chat does not belong to the current session. | 1047 / 1047 |
| `err.sidechat.recordMissing` (não usado no porte) | O registro desta sessão está indisponível. O arquivo foi preservado; abra um novo chat lateral. | The record of this session is unavailable. The file was kept; open a new side chat. | 1041 / 1041 |
| `err.ref.reselect` | Referência inválida: selecione as páginas de novo. | Invalid reference: select the pages again. | 1010 / 1010 |
| `err.model.notInTutor` | Modelo não disponível no tutor. | Model not available in the tutor. | 888 / 888 |
| `err.dialog.notAccepted` | A resposta não foi aceita pelo pedido atual. Confira as opções e tente novamente. | The answer was not accepted by the current request. Check the options and try again. | 756 / 756 |
| `opencode.controls.modelUnavailable` | O modelo {model} não está no catálogo do OpenCode. | The model {model} is not in OpenCode's catalog. | 1943 / 1943 |
| `err.opencode.modelRefused` | O OpenCode recusou o modelo {model}. Escolha outro modelo e tente de novo. | OpenCode refused the {model} model. Pick another model and try again. | 894 / 894 |
| `opencode.svc.waitTurn` | Espere a resposta terminar antes de trocar o modelo ou o esforço. | Wait for the answer to finish before changing the model or effort. | 1976 / 1976 |
| `opencode.svc.cacheFail` | Não foi possível salvar o histórico neste computador. A conversa continua salva no OpenCode. | Could not save the history on this computer. The conversation stays saved in OpenCode. | 1969 / 1969 |

## 2. O que mudou no porte

- `casca-real/sidechat-shim.mjs`:
  - `TEXTOS_TUTOR` (`:33-77`) só mantém os textos de envelope/digest/estudo/exibição; os erros `err.sidechat.*` (e `err.ref.reselect`, `err.model.notInTutor`, `err.dialog.notAccepted`) saíram da tabela plana e passaram a usar `mensagemTutor(chave, args)` do catálogo embutido (`:136-150`, `:443-448`, `:482`, `:595`, `:642-675`, `:699-724`, `:858-866`, `:953-962`, `:976-988`, `:1043-1056`).
  - `carregarCatalogoLateral` (`:196-204`) lê `GET /api/model` pelo mesmo `tutorHttp` e sanitiza com `catalogoDoServe`; falha ou status ≠ 200 devolve lista vazia sem apagar catálogo anterior da entrada.
  - Entrada nova (`:424-428`) ganhou `catalogoModelos`, `modeloAplicado` e `configurando` (espelho do `OpenCodeControls`/`_configuring` fiel).
  - `sidechatSetModel` (`:944-997`) segue a ordem e os erros do manager/engine/adapter fiéis (ver tabela): valida forma de entrada/modelo, incerteza antes de subir canal, ocupado, `selectionFromChange` (`selecaoDeMudanca`), catálogo na primeira troca (`compilarSelecao`), `POST /api/session/:serverId/model {model: ref}`, `err.opencode.modelRefused` com `status/notSent`, grava `descriptor.model` só após o aceite e devolve `payloadPara`.
  - `payloadPara` (`:609-611`) e `enviarInterno` (`:710-712`) consideram `entrada.configurando` ocupado, como `service.isRunning`.
- `casca-real/apoio-shim.mjs`:
  - `registrarTurnoMotor` (`:418-431`) mantém `nativeTurns` na entrada da sessão de `tutor-sessoes.json` com `{user, messageId}`, `retry:true` faz `pop` antes do `push`, teto 200 (`native-turns.cjs:11`).
  - Aceite do prompt (`:819-846`) grava `nativeTurns` antes de abrir o turno e salva a loja (`gravarLojaSessoes`); falha de gravação avisa `desk_warn` com `opencode.svc.cacheFail` (`service.cjs:465`).
  - `retryLastTurn` (`:1128-1277`) reescrito: capacidade `RETRY_UNSUPPORTED` por motor da sessão (`:1131-1140`); ordem busy/incerto; turno da memória ou último `nativeTurns` do descritor (`:1151-1174`); descritor antigo sem o campo → `RETRY_NO_TURN`; `RETRY_NO_ENGINE_ID`; pacote do último usuário do histórico só para reaberta, com `indice < 0` → `RETRY_NO_TURN` (`:1175-1195`); `RETRY_EMPTY`; mantém o estágio/revert e o classificador HTTP único `classificarRespostaHttp` de `tutor-falhas.mjs` (sem duplicar); no aceite grava `nativeTurns` com `retry:true` (`:1262-1276`) e só retorna `messageId` vindo do servidor.
- `casca.html`: regenerado pelo gerador; CSP final
  `sha256-EI1K9l1xSqTgJoqfEDfxFWlo0FAU3fij4pRxomRuGdc=` → `sha256-dXazTeVisiefeZbPsh4lPRmVur0WDFZbBLi7oHInge8=` (3 ocorrências), 2ª execução “shim inalterado”; commitado.
- `tests/casca-tutor-lateral-modelo-fiel.test.mjs`: 11 testes novos (setModel fiel, recusa de POST /model, incerta/ocupada antes do canal/catálogo, marca do catálogo em `err.sidechat.*`, persistência/`pop` de `nativeTurns`, reaberta pelo descritor, descritor antigo sem campo, `index<0`, `RETRY_UNSUPPORTED`, `RETRY_NO_ENGINE_ID`/`RETRY_EMPTY` persistidos).

## 3. Testes existentes alterados (asserção/setup → fiel)

1. `tests/casca-b11-fatia5.test.mjs:286-287` — antes `assert.rejects(..., /não pertence à sessão atual/)`; depois `assert.deepEqual(parseMessage(erro.message), {key:'err.sidechat.wrongSession', args:{}})`.
   Fiel: `sidechat-manager.cjs:149` (`fail(uiMsg('err.sidechat.wrongSession'))`), `src/locales/pt-BR.json:1047`, `en.json:1047`.
2. `tests/casca-b11-fatia5.test.mjs:298-299` — antes `assert.match(ocupado.error, /turno atual/)`; depois `assert.deepEqual(parseMessage(ocupado.error), {key:'err.sidechat.waitTurn', args:{}})`.
   Fiel: `sidechat-manager.cjs:585` (`uiMsg('err.sidechat.waitTurn')`), `pt-BR.json:1046`, `en.json:1046`.
3. `tests/casca-b11-fatia5.test.mjs:329-330` — antes `assert.match(proximo.error, /incerta/)`; depois `assert.deepEqual(parseMessage(proximo.error), {key:'err.sidechat.uncertain', args:{}})`.
   Fiel: `sidechat-manager.cjs:559,577` (`uiMsg('err.sidechat.uncertain')`), `pt-BR.json:1045`, `en.json:1045`.
4. `tests/casca-b11-fatia5.test.mjs:165-176,339-344` — fixture de `montarLateral` ganhou `GET /api/model` (catálogo com `free-modelo`) e `POST .../model` 204, e nova asserção de `POST /api/session/ses_side_1/model {model:{providerID:'opencode', id:'free-modelo'}}`.
   Fiel: `sidechat-engine.cjs:98-104`, `opencode-adapter-controls.mts:214-229`, `opencode-controls.cjs:52-78`.
5. `tests/casca-tutor-falhas-final.test.mjs:234-235` — antes `assert.match(proximo.error, /incerta/)`; depois `assert.deepEqual(parseMessage(proximo.error), {key:'err.sidechat.uncertain', args:{}})`.
   Fiel: `sidechat-manager.cjs:559`, `pt-BR.json:1045`.
6. `tests/casca-tutor-falhas-final.test.mjs:284-297` — o caso `RETRY_EMPTY` agora semeia `nativeTurns: [{user:'u', messageId:'msg_vazio'}]` na sessão antes de `connect` (sem o campo, o mesmo caso recusa `RETRY_NO_TURN`, `service.cjs:387-389`); asserção `RETRY_EMPTY` mantida.
   Fiel: `service.cjs:387-393`, `native-persistence.cjs:70-85`.
7. `tests/casca-leitor-conversas.test.mjs:291-296` — antes `assert.rejects(desk.sidechatRead(...), /não encontrado|Chat lateral/i)`; depois `parseMessage(erro.message) === {key:'err.sidechat.notFound', args:{}}`.
   Fiel: `sidechat-manager.cjs:146` (`uiMsg('err.sidechat.notFound')`), `pt-BR.json:1037`, `en.json:1037`.
8. `tests/casca-retomada-sidechat-legado.test.mjs:163-166,369-370` — fixture `MODELOS_HTTP` ganhou o modelo `m2` e o mock direto ganhou `GET /api/model` + `POST .../model` 204; asserções existentes de `sidechatSetModel` (`trocado.model === 'opencode/m2'`) permaneceram.
   Fiel: `sidechat-engine.cjs:98-104`, `opencode-adapter-controls.mts:178-186,214-229`.

## 4. Vermelho / verde (saídas reais, bash, worktree)

Vermelho real antes da produção (worktree base, sem stash; backup vivo só em memória):

- `node --test tests/casca-tutor-lateral-modelo-fiel.test.mjs`:
  `✖ sidechatSetModel: não-objeto...`, `✖ sidechatSetModel: válido lê o catálogo...`, `✖ sidechatSetModel: POST /model recusado...`, `✖ sidechatSetModel: incerta...`, `✖ erros do lateral carregam a marca...`, `✖ retryLastTurn persiste nativeTurns...`, `✖ retryLastTurn reaberto...`, `✖ descritor antigo sem nativeTurns...`, `✖ retryLastTurn em motor sem revert...`, `✖ retryLastTurn com nativeTurns persistido...` (o teste `index<0` já passava na base);
  `ℹ tests 11 / ℹ suites 0 / ℹ pass 1 / ℹ fail 10 / ℹ cancelled 0 / ℹ skipped 0 / ℹ todo 0 / ℹ duration_ms 244.610958`.
- `node --test tests/casca-b11-fatia5.test.mjs tests/casca-tutor-falhas-final.test.mjs tests/casca-leitor-conversas.test.mjs tests/casca-retomada-sidechat-legado.test.mjs`:
  falhas em `fatias 5: escopo errado...` (`parseMessage` devolvia `null` para texto plano), `fatias 5: HTTP 400...` (`parseMessage` `null`), `fatias 5: rascunho...` (setModel não lia catálogo/POST `/model`), `sidechat histórico...` (`parseMessage` `null`), `classificação HTTP...` (`parseMessage` `null`);
  `ℹ tests 36 / ℹ suites 0 / ℹ pass 31 / ℹ fail 5 / ℹ cancelled 0 / ℹ skipped 0 / ℹ todo 0 / ℹ duration_ms 5211.013459`.

Verde depois da produção:

- `node --test tests/casca-tutor-lateral-modelo-fiel.test.mjs`:
  `ℹ tests 11 / ℹ suites 0 / ℹ pass 11 / ℹ fail 0 / ℹ cancelled 0 / ℹ skipped 0 / ℹ todo 0 / ℹ duration_ms 246.958917` (os 11 nomes acima com ✔).
- Gates completos abaixo, incluindo `npm test` inteiro em bash (todos os arquivos verdes; sem regressões).

## 5. Gates (saídas reais, bash, worktree)

- `node scripts/gerar-shim-casca.mjs` (1ª):
  `gerar-shim-casca: CSP sha256-EI1K9l1xSqTgJoqfEDfxFWlo0FAU3fij4pRxomRuGdc= -> sha256-dXazTeVisiefeZbPsh4lPRmVur0WDFZbBLi7oHInge8= (3 ocorrências)`
- `node scripts/gerar-shim-casca.mjs` (2ª):
  `gerar-shim-casca: shim inalterado (sha256-dXazTeVisiefeZbPsh4lPRmVur0WDFZbBLi7oHInge8=)`
- `npm run check`: `check: sintaxe ok em 414 arquivos.` (exit 0)
- `npm run verify:fidelidade`: `verify:fidelidade: ok — 673 arquivos conferem com desk/src v1.5.3 (nenhum byte divergiu).` (exit 0)
- `npm test` (inteiro, bash, exit 0):
  `ℹ tests 1097 / ℹ suites 9 / ℹ pass 1094 / ℹ fail 0 / ℹ cancelled 0 / ℹ skipped 3 / ℹ todo 0 / ℹ duration_ms 40114.59675`
  (base `869324e8` tinha 1086/1083/0/3; +11 testes novos em `tests/casca-tutor-lateral-modelo-fiel.test.mjs`).
- `node_modules` permaneceu symlink para `/Volumes/Hd 1tb/summa-slices/fase-1/summa-nativo/tauri/node_modules`; `package.json`/`package-lock.json` intocados. `casca-real/src`, `ESTADO.md`, `PARIDADE.md`, `scripts/semente-*`, `scripts/guarda-sementes*`, `scripts/estado-travado/`, `testes-janela/` intocados. Sem build, sem app/fiel, sem rede real, sem dados reais, sem `cargo` (nenhum Rust alterado). Disco livre em `/`: 45 GiB (`df -h /`: 45Gi disponíveis). Arquivos temporários de log em `/tmp` apagados ao fim; testes usaram lojas virtuais em memória (nenhum diretório temporário criado).

## 6. Lacunas honestas

- **`err.sidechat.recordMissing`:** o porte não tem o fluxo de `connectSide` que lê descritor nativo ausente (`sidechat-engine.cjs:91`); por isso a chave existe no catálogo fiel mas não é lançada por nenhum caminho do porte (não há caso a testar sem inventar fluxo).
- **`err.sidechat.interrupted`/`pending`/`copyFail`/`createFail`/`mainChanged`/`engineChanged`/`noDialog`/`err.dialog.notAccepted`:** todos passaram a usar `mensagemTutor(chave)` e as chaves/textos existem nos dois catálogos (tabela acima), mas os novos testes exercitam diretamente `notFound`, `wrongSession`, `tooLong`, `refsMax`, `refRange`, `err.ref.reselect`, `attachInvalid`, `notebookUnknown`, `notebookRecorte`, `noPending`, `uncertain`, `waitTurn`, `err.model.notInTutor`, `opencode.controls.modelUnavailable` e `err.opencode.modelRefused`; os demais são conversões mecânicas da mesma tabela (não têm prova comportamental dedicada nesta fatia). `interrupted`/`pending`/`mainChanged`/`copyFail`/`createFail` dependem de corridas/mocks de suspensão que não foram adicionados aqui.
- **`err.sidechat.busy` no backup:** `casca-real/backup-shim.mjs:72` continua usando o texto plano da tabela própria `backup-textos.mjs:86,198` (`err.sidechat.busy`), porque o pedido e a lacuna anterior apontam o `TEXTOS_TUTOR` do lateral; `backup-shim` é outro módulo (fora do recorte do chat lateral) e seu teste existente (`casca-b11-r3-backup.test.mjs:265`) espera a frase plana.
- **`sidechatSetModel` e o `get_controls`/`set_controls` do fake:** o fake do porte não tem rotas `/control`; o porte replica o efeito com `selecaoDeMudanca` + `compilarSelecao` + `GET /api/model` + `POST /api/session/:id/model`, reusando os helpers do `settings` (mesmos de `tutor-fake.mjs`). Não há `modelRecovery` concorrente específico do lateral no porte (a recuperação de modelo é a do tutor principal em `criarRecuperacaoModelo`); a espera/época de seleção do adapter lateral não foi adicionada porque o canal lateral do porte não tem `onSelection`/recuperação própria.
- **`nativeTurns` no lateral:** a persistência nova ficou no descritor da sessão principal (`tutor-sessoes.json`, que é o alvo do `retryLastTurn`); o `sidechats.json` do lateral não recebeu `nativeTurns` (o porte não tem IPC de refazer no lateral; `criarLateral` já guarda o histórico visível e o `delivery`).
- **Motores não-OpenCode:** `RETRY_UNSUPPORTED` é exercitado com descritor de sessão `engine:'pi'` em `tutor-sessoes.json` + `connect`; o porte só oferece `opencode` em `visibleEngines`/`metaTutor`, então o mesmo cenário não aparece pela UI (só pelo descritor legado). O payload de metadados do porte segue anunciando `engine:'opencode'`/`retryLastTurn:true` mesmo nesse descritor semeado.
- **Sem prova de janela/app real:** tudo foi Node (shim + fakes roteirizados), sem build, sem Tauri, sem `test:janela`, sem dados reais e sem Rust; `npm test` inteiro passou como acima. `casca.html` foi apenas regenerado e commitado, sem abrir a janela.
