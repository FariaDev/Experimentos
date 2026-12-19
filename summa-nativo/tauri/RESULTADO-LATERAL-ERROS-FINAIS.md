# RESULTADO — lateral-erros-finais: recordMissing, busy do backup e prova das chaves finais

Data: 2026-12-17. Worktree `/Volumes/Hd 1tb/summa-slices/tutor-compactacao`,
branch `t3/lateral-erros-finais` (base `5d095355`, `t3/tutor-lateral-modelo-fiel`), sem push.

Progresso (2026-12-17): fiel lida em `~/Developer/summa/desk`; tabela fiel × porte
e testes novos escritos; vermelho real capturado sem stash (arquivo novo: 9 testes,
6 passam e 3 falham; backup existente alterado: 1 falha de 12); produção corrigida
em `sidechat-shim.mjs`, `backup-shim.mjs` e `backup-textos.mjs`; verde novo (9/9),
backup (12/12) e relacionados (44/44); gerador 2× (`casca.html` commitado);
`npm test` inteiro, `npm run check` e `npm run verify:fidelidade` verdes; commit
local (hash na entrega). Nada em `casca-real/src`, `package.json`/lock, `ESTADO.md`,
`PARIDADE.md`, `scripts/`, `testes-janela/`, Rust, `estudo/tutor-sessoes.json` ou
`~/Developer/summa/desk` foi tocado; `node_modules` seguiu symlink para `fase-1`.
Sem build, sem app/fiel, sem rede real, sem dados reais.

## 1. Onde cada erro nasce na fiel, canal até o usuário e textos do catálogo

Todos os erros abaixo nascem como mensagem marcada (`message`/`uiMsg` de
`src/i18n.mjs:103-123`, `parseMessage` no renderer) e só viram frase no idioma
da interface pelo catálogo (`src/locales/pt-BR.json` / `en.json`).

| Erro | Nasce na fiel (arquivo:linha) | Canal até o usuário | pt-BR / en (linha) | Porte (arquivo:linha) |
|---|---|---|---|---|
| `err.sidechat.recordMissing` | `sidechat-manager.cjs:278-282` (`ensureChannel`: motor nativo, `recoverNativeConversation`/`readNativeConversation` devolve `null` → `Promise.reject(Error(uiMsg('err.sidechat.recordMissing')))` em `:281`); `sidechat-engine.cjs:89-91` (`createOpenCodeSideEngine`: mesma leitura nula → `throw Error(message('err.sidechat.recordMissing'))` em `:91`) | `prompt` captura a rejeição de `ensureChannel` em `sidechat-manager.cjs:567-573` e devolve `{sent:false, retryable:true, error: String(error.message)}` (IPC `sidechat-prompt` → renderer mostra o catálogo); `setModel` rejeita em `:680` (IPC `sidechat-set-model`); `warm` engole e devolve `{warmed:false}` em `:517-525` | pt: “O registro desta sessão está indisponível. O arquivo foi preservado; abra um novo chat lateral.” (1041) / en: “The record of this session is unavailable. The file was kept; open a new side chat.” (1041) | `sidechat-shim.mjs:242-252` (`registroPersistidoLateral`, lê o registro persistido em `sidechats.json`), `:502-503` (`garantirCanal` lança a chave antes de cunhar `serverId`/subir canal); `prompt` devolve o erro em `enviarInterno` (`:736-741`), `setModel` rejeita no `garantirCanal` |
| `err.sidechat.busy` | `main.cjs:270`: `idle: async reason => { if (sidechatManager.isBusy()) throw Error(message('err.sidechat.busy')); await assertIdle(reason); }`; chamado por `study-backup-host.cjs:14` (`guarded` → `await idle(uiMsg('err.idle.operation'))`) nos IPC de backup/share (`:26,28,42,52,54,60,64`) | promessa rejeitada do método IPC `desk.backup*`/`desk.share*` → renderer resolve a mensagem marcada pelo catálogo e mostra o erro | pt: “Pare a resposta do chat lateral antes desta operação.” (1028) / en: “Stop the side chat reply before this operation.” (1028) | `backup-shim.mjs:13,73-75`: `assertOidioso` lança `mensagemTutor('err.sidechat.busy')` (mesmo catálogo embutido; import de `tutor-fake.mjs`); chaves planas duplicadas removidas de `backup-textos.mjs:86,198` |
| `err.sidechat.interrupted` | `sidechat-manager.cjs:295-296` (`ensureChannel`: canal órfão após suspend/troca → erro com `.interrupted=true` e mensagem); `:543` (`interrupted()` do `prompt`); `:554,571,575` (antes/depois do `ensureChannel`/erro interrompido); `:632` (falha de `channel.prompt` com `!stillCurrent()`); `:646` (retorno de `channel.prompt` com `!stillCurrent()`) | resultado de `manager.prompt` (`error` marcado; `appended:false` antes do anexo, `true` depois) → IPC `sidechat-prompt` → renderer mostra o catálogo e decide restaurar rascunho | pt: “O envio foi interrompido antes da confirmação; a mensagem não é repetida automaticamente.” (1033) / en: “The send was interrupted before confirmation; the message is not repeated automatically.” (1033) | `sidechat-shim.mjs:723` (`interrompido(anexada)`), `:736-741`/`:783-784`/`:797-798`/`:814-818`; no caminho de aceite tardio, `:814-818` agora checa `aindaVivo()` antes de `abrirTurno` e chama `recusar()` |
| `err.sidechat.pending` | `sidechat-manager.cjs:555-556` (`prompt`: `descriptor.delivery?.status === 'transmitting'` → `{sent:false, retryable:true, error: uiMsg('err.sidechat.pending')}`) | resultado de `manager.prompt` → IPC `sidechat-prompt` → renderer mostra o catálogo | pt: “O envio anterior ainda não foi confirmado; aguarde um instante.” (1040) / en: “The previous send has not been confirmed yet; wait a moment.” (1040) | `sidechat-shim.mjs:732` (mesma checagem em `enviarInterno`) |
| `err.sidechat.copyFail` | `sidechat-manager.cjs:411-417` (`snapshotOrFail`: snapshot não-objeto, `mainSession` diferente de `current()` ou `digest`/`key` não-string → `fail(uiMsg('err.sidechat.copyFail'))` em `:416`); chamado por `open` (`:487`) e `context` (`:703`) | rejeição do IPC `sidechat-open`/`sidechat-context` → renderer mostra o erro traduzido | pt: “Não foi possível copiar o contexto da sessão principal.” (1030) / en: “Could not copy the context of the main session.” (1030) | `sidechat-shim.mjs:619` (`snapshotOuFalha`), chamado por `sidechatOpen` (`:884`) e `sidechatContext` |
| `err.sidechat.createFail` | `sidechat-manager.cjs:434-455` (`newDescriptor`: `validDescriptor(descriptor, id)` falso → `fail(uiMsg('err.sidechat.createFail'))` em `:453`); chamado por `open` (`:489`) | rejeição do IPC `sidechat-open` → renderer mostra o catálogo | pt: “Não foi possível criar o chat lateral.” (1031) / en: “Could not create the side chat.” (1031) | `sidechat-shim.mjs:885-893` (`sidechatOpen`: id fora de `ID_LATERAL_RE` e loja ausente → `createFail` em `:892-893`) |
| `err.sidechat.mainChanged` | `sidechat-manager.cjs:487-488` (`open`: após `snapshotOrFail`, `snap.mainSession !== ctx.session` → `fail(uiMsg('err.sidechat.mainChanged'))`) | rejeição do IPC `sidechat-open` → renderer mostra o catálogo | pt: “A sessão principal mudou durante a abertura; tente de novo.” (1034) / en: “The main session changed while opening; try again.” (1034) | `sidechat-shim.mjs:885` (`sidechatOpen`, depois do snapshot) |
| `err.sidechat.engineChanged` | `sidechat-manager.cjs:151` (`resolve`: `descriptor.engine !== ctx.engine` → `fail(uiMsg('err.sidechat.engineChanged'))`) | rejeição de qualquer IPC do lateral que resolve o descritor (`sidechat-read`, `-prompt`, `-set-model`, etc.) → renderer mostra o catálogo | pt: “O programa do tutor desta sessão mudou; abra um novo chat lateral.” (1032) / en: “This session’s engine changed; open a new side chat.” (1032) | `sidechat-shim.mjs:469` (`resolverEntrada`; no porte o motor corrente é `opencode`, descritor não-legado de outro motor cai aqui) |
| `err.sidechat.noDialog` | `sidechat-manager.cjs:716-717` (`respond`: sem canal → `err.sidechat.noPending` em `:716`; com canal mas `!entry.pending.has(response.id)` → `err.sidechat.noDialog` em `:717`) | rejeição do IPC `sidechat-respond` → `src/sidechat/sidechat-requests.mjs:70-75` captura e pinta `requestError` com `uiText` no cartão do pedido | pt: “Não há diálogo pendente para esta resposta neste chat lateral.” (1035) / en: “There is no pending dialog for this answer in this side chat.” (1035) | `sidechat-shim.mjs:1071-1072` (`sidechatRespond`: sem canal → `noPending`; `pending` sem o id → `noDialog`) |
| `err.dialog.notAccepted` | `sidechat-manager.cjs:718-719` (`respond`: `entry.channel.respond(response)` devolve `{ok:false}` → `fail(uiMsg('err.dialog.notAccepted'))` em `:719`); também `tutor-session-ipc.cjs:185` (`pi-response` nativo com `result?.ok === false`) | no lateral, rejeição do IPC `sidechat-respond` → `sidechat-requests.mjs:70-75` mostra no cartão via `uiText`; no tutor principal, rejeição de `pi-response` (renderer `chat-dialogs.mjs:14` só loga) | pt: “A resposta não foi aceita pelo pedido atual. Confira as opções e tente novamente.” (756) / en: “The answer was not accepted by the current request. Check the options and try again.” (756) | `sidechat-shim.mjs:1083` (`sidechatRespond`: HTTP de `/permission/:id/reply` recusado após a reserva `reply` → `notAccepted`; `pending.delete` só depois do aceite em `:1084`) |

## 2. O que mudou no porte

- `casca-real/sidechat-shim.mjs`:
  - `registroPersistidoLateral` (`:242-252`): lê `sidechats.json` pelo `invoke` e devolve o descritor persistido só se for objeto com `id` igual; parse/erro/ausente → `null`.
  - `garantirCanal` (`:502-503`): depois de `carregarLoja()`, exige o registro persistido antes de cunhar `serverId` ou fazer `POST /api/session`; ausente → `Error(mensagemTutor('err.sidechat.recordMissing'))`, como `ensureChannel` fiel (`sidechat-manager.cjs:278-282`) e `createOpenCodeSideEngine` (`sidechat-engine.cjs:90-91`). O `prompt` já devolve `{sent:false, retryable:true, error}` no catch de `garantirCanal`; `setModel` rejeita.
  - `enviarInterno` (`:814-817`): o aceite tardio checa `aindaVivo()` antes de abrir turno no tradutor e chama `tradutorLateral.recusar()` quando interrompido — não deixa `tradutorLateral.ocupado()` preso em `true` depois de `suspend`/troca, espelhando `stillCurrent` fiel (`sidechat-manager.cjs:645-647`).
  - `sidechatRespond` (`:1071-1084`): `pending.delete` saiu de antes do `POST` e ficou depois do aceite (`sidechat-manager.cjs:718-720`); recusa do servidor lança `err.dialog.notAccepted` e o pedido continua pendente para nova tentativa.
  - Dep opcional `criarTradutorLateral` (`:177,354`): permite injetar o tradutor no contrato de `criarLateral` (o mesmo papel do `createEngine` injetado da fiel) para o teste comportamental de `err.dialog.notAccepted`; o padrão continua `criarTradutorTutor` e a fiação do shim-boot não passou a depender dela.
- `casca-real/backup-shim.mjs`:
  - importa `mensagemTutor` de `./tutor-fake.mjs` (`:13`); `assertOidioso` (`:73-75`) lança `mensagemTutor('err.sidechat.busy')`, como `message('err.sidechat.busy')` em `main.cjs:270`.
- `casca-real/backup-textos.mjs`: removidas as cópias planas de `err.sidechat.busy` em pt-BR e en (não é chave do catálogo de backup; a fonte única é o catálogo embutido do tutor).
- `casca.html`: regenerado pelo gerador; CSP final
  `sha256-A51Obv8C5leTErnLuqC5lxr8cs3LX/UAiYR6MSyemt0=` (3 ocorrências), substituindo
  `sha256-dXazTeVisiefeZbPsh4lPRmVur0WDFZbBLi7oHInge8=`; segunda execução “shim inalterado”; commitado.
- `tests/casca-tutor-lateral-erros-finais.test.mjs`: 9 testes comportamentais novos (um por chave listada, mais recordMissing), dirigindo `criarLateral` pelo gesto da fiel: registro persistido apagado antes do prompt/setModel; segundo envio com `delivery.transmitting`; `suspender()` com envio em voo; mudança de principal durante o snapshot (`copyFail`); troca de principal entre a abertura e o snapshot (`mainChanged`); `uuid` fora do formato (`createFail`); descritor de outro motor (`engineChanged`); resposta a id sem diálogo com canal pronto (`noDialog`); diálogo anunciado por `extension_ui_request` e resposta recusada pelo servidor, com nova tentativa aceita (`err.dialog.notAccepted`).

## 3. Testes existentes alterados (asserção mudada → fiel)

1. `tests/casca-b11-r3-backup.test.mjs:276-282` (antes `:265`: `assert.rejects(..., /Pare a resposta do chat lateral antes desta operação/)`; depois valida `parseMessage(erro.message)` igual a `{key:'err.sidechat.busy', args:{}}` e o texto resolvido pelo catálogo em pt-BR/en). Também ganhou imports/helpers de catálogo em `:11-22` (sem mudar asserção existente).
   Fiel: `main.cjs:270` (`message('err.sidechat.busy')` no `idle` do backup), `study-backup-host.cjs:14` (`guarded` chama `idle`), `src/locales/pt-BR.json:1028`, `src/locales/en.json:1028`.

Nenhum outro teste existente foi alterado.

## 4. Vermelho / verde (saídas reais, bash, worktree)

Vermelho real antes da produção (sem stash; worktree base):

- `node --test tests/casca-tutor-lateral-erros-finais.test.mjs`:
  `✖ recordMissing: registro persistido ausente barra prompt e setModel antes de subir canal`,
  `✔ pending: segundo envio enquanto o anterior está transmitting devolve a chave fiel`,
  `✖ interrupted: suspender com envio em voo devolve a chave fiel, appended:true e não deixa turno aberto`,
  `✔ copyFail: principal muda durante o snapshot da abertura e a cópia recusa com a chave fiel`,
  `✔ mainChanged: principal troca entre a abertura e o snapshot e recusa com a chave fiel`,
  `✔ createFail: id de lateral fora do formato recusa a abertura com a chave fiel`,
  `✔ engineChanged: descritor de outro motor recusa a resolução com a chave fiel`,
  `✔ noDialog: resposta com canal pronto e id sem pedido pendente recusa com a chave fiel`,
  `✖ notAccepted: resposta a diálogo pendente que o servidor recusa mantém o pedido e aceita a nova tentativa`;
  `ℹ tests 9 / ℹ suites 0 / ℹ pass 6 / ℹ fail 3 / ℹ cancelled 0 / ℹ skipped 0 / ℹ todo 0 / ℹ duration_ms 1960.816417`.
  (recordMissing: prompt devolvia `sent:true` sem registro; interrupted: `tradutorOcupado()` ficava `true`; notAccepted: dep de tradutor ainda não existia no contrato e o diálogo não era injetado.)
- `node --test tests/casca-b11-r3-backup.test.mjs`:
  `✖ R3: guardas de ocupado — operação e lateral barram fiéis antes do Rust` (`parseMessage` devolvia `null` para a frase plana);
  `ℹ tests 12 / ℹ suites 0 / ℹ pass 11 / ℹ fail 1 / ℹ cancelled 0 / ℹ skipped 0 / ℹ todo 0 / ℹ duration_ms 7783.850917`.
- (Os 6 testes já verdes acima — `pending`, `copyFail`, `mainChanged`, `createFail`, `engineChanged`, `noDialog` — já estavam convertidos pela fatia anterior; agora têm prova comportamental e continuam verdes.)

Verde depois da produção:

- `node --test tests/casca-tutor-lateral-erros-finais.test.mjs`:
  `ℹ tests 9 / ℹ suites 0 / ℹ pass 9 / ℹ fail 0 / ℹ cancelled 0 / ℹ skipped 0 / ℹ todo 0 / ℹ duration_ms 260.501042` (os 9 nomes acima com ✔).
- `node --test tests/casca-b11-r3-backup.test.mjs`:
  `ℹ tests 12 / ℹ suites 0 / ℹ pass 12 / ℹ fail 0 / ℹ cancelled 0 / ℹ skipped 0 / ℹ todo 0 / ℹ duration_ms 287.92475`.
- Testes relacionados (`casca-b11-fatia5`, `casca-tutor-lateral-modelo-fiel`, `casca-tutor-falhas-final`, `casca-retomada-sidechat-legado`, `casca-b11-fatia10`, `casca-b11-r3-revisor-fixes`):
  `ℹ tests 44 / ℹ suites 0 / ℹ pass 44 / ℹ fail 0 / ℹ cancelled 0 / ℹ skipped 0 / ℹ todo 0 / ℹ duration_ms 6234.429375`.

## 5. Gates (saídas reais, bash, worktree)

- `node scripts/gerar-shim-casca.mjs` (1ª):
  `gerar-shim-casca: CSP sha256-dXazTeVisiefeZbPsh4lPRmVur0WDFZbBLi7oHInge8= -> sha256-A51Obv8C5leTErnLuqC5lxr8cs3LX/UAiYR6MSyemt0= (3 ocorrências)`
- `node scripts/gerar-shim-casca.mjs` (2ª):
  `gerar-shim-casca: shim inalterado (sha256-A51Obv8C5leTErnLuqC5lxr8cs3LX/UAiYR6MSyemt0=)`
- `npm run check`: `check: sintaxe ok em 415 arquivos.` (exit 0)
- `npm run verify:fidelidade`: `verify:fidelidade: ok — 673 arquivos conferem com desk/src v1.5.3 (nenhum byte divergiu).` (exit 0)
- `npm test` (inteiro, bash, exit 0):
  `ℹ tests 1106 / ℹ suites 9 / ℹ pass 1103 / ℹ fail 0 / ℹ cancelled 0 / ℹ skipped 3 / ℹ todo 0 / ℹ duration_ms 120943.712041`
  (base `5d095355` tinha 1097/1094/0/3; +9 testes novos em `tests/casca-tutor-lateral-erros-finais.test.mjs`).

`node_modules` permaneceu symlink para `/Volumes/Hd 1tb/summa-slices/fase-1/summa-nativo/tauri/node_modules`; `package.json`/`package-lock.json` intocados. `casca-real/src`, `ESTADO.md`, `PARIDADE.md`, `scripts/semente-*`, `scripts/guarda-sementes*`, `scripts/estado-travado/`, `testes-janela/` intocados. Sem build, sem app/fiel, sem rede real, sem dados reais, sem `cargo` (nenhum Rust alterado); `estudo/tutor-sessoes.json` não recebeu escrita nova. Log temporário em `$TMPDIR/opencode` apagado; testes novos usaram lojas virtuais em memória (nenhum diretório temporário criado por eles). Disco livre em `/`: 40 GiB (`df -h /`: 40Gi disponíveis).

## 6. Lacunas honestas

- **`err.sidechat.recordMissing` sem arquivo nativo separado no porte:** a fiel lê o descritor nativo `conversations/opencode-<uuid>.json` (`sidechat-manager.cjs:278-282`, `sidechat-engine.cjs:90-91`); o porte não tem esse arquivo separado do lateral, então o equivalente é o registro do descritor em `sidechats.json` lido pelo mesmo ponto (`garantirCanal`). Descritor ausente na resolução continua `err.sidechat.notFound` (`sidechat-manager.cjs:146`), como na fiel; registro persistido ausente/ilegível depois de resolvido vira `recordMissing` sem criar sessão no servidor.
- **`err.sidechat.notAccepted` no tutor principal:** a chave também nasce em `tutor-session-ipc.cjs:185` (`pi-response` nativo); o `respond` do tutor principal do porte (`apoio-shim.mjs:1108-1126`) não rastreia `pendingDialogs` nem lança essa chave — fora do recorte do chat lateral, não foi alterado nesta fatia.
- **Diálogos no lateral OpenCode:** o tradutor do porte recusa permissões na hora (DECISÃO B.8 nº 2) e nunca emite `extension_ui_request`; assim como na fiel OpenCode (`opencode-adapter.cjs:292,300-311`), `pending` do lateral é caminho defensivo/legado. O caso de `err.dialog.notAccepted` usa a dep opcional `criarTradutorLateral` para anunciar um diálogo pendente, o mesmo gesto do canal fake da fiel; a produção padrão não mudou de comportamento.
- **Sem janela/app real:** tudo foi Node (shim + fakes roteirizados), sem build, sem Tauri, sem `test:janela`, sem dados reais e sem Rust; `casca.html` foi regenerado e commitado sem abrir a janela.
