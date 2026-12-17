# RESULTADO — tutor-dialogo-transporte-fiel: `err.dialog.notAccepted` no `desk.respond` e falha de transporte no `prompt` principal como a 1.5.3

Data: 2026-12-17. Worktree `/Volumes/Hd 1tb/summa-slices/tutor-compactacao`,
branch `t3/tutor-dialogo-transporte-fiel` (base `b7394780`, `t3/lateral-erros-finais`), sem push.

Progresso (2026-12-17): fiel lida em `~/Developer/summa/desk`; testes novos e
teste existente ajustado escritos antes da produção; vermelho real capturado
(3 falhas em 8 testes); produção corrigida em `casca-real/apoio-shim.mjs`;
verde novo (8/8) e relacionados (178/178); gerador 2× (`casca.html` commitado);
`npm test` inteiro, `npm run check` e `npm run verify:fidelidade` verdes; commit
local (hash na entrega). Nada em `casca-real/src`, `package.json`/lock,
`ESTADO.md`, `PARIDADE.md`, `scripts/`, `testes-janela/`, Rust,
`estudo/tutor-sessoes.json` ou `~/Developer/summa/desk` foi tocado;
`node_modules` seguiu symlink para `fase-1`. Sem build, sem app/fiel, sem rede
real, sem dados reais. Nenhum campo/escrita nova em `estudo/tutor-sessoes.json`
(a escrita pré-existente de `delivery.status='uncertain'` na falha de transporte
foi preservada; `respond` não grava a loja).

## 1. Fiel: linhas, canais, textos do catálogo e o que o usuário vê

### 1.1 `desk.respond` recusa com `err.dialog.notAccepted`

- **Onde nasce:** `tutor-session-ipc.cjs:177-188` (`pi-response`). Confere id
  pendente em `:179` (`err.dialog.noPending {received}` com `describeReceived`),
  monta `payload` em `:180-183`, chama `(await connect()).respond(payload)` em
  `:184` e, se `isNative(engine()) && result?.ok === false`, lança
  `Error(message('err.dialog.notAccepted'))` em `:185`. O `pendingDialogs.delete(id)`
  fica em `:186`, depois da checagem — recusa mantém o id pendente; sucesso
  apaga e devolve `result` (`:187`).
- **Catálogo (texto que o `uiText`/`text` resolve):**
  - pt-BR `src/locales/pt-BR.json:756`: “A resposta não foi aceita pelo pedido atual. Confira as opções e tente novamente.”
  - en `src/locales/en.json:756`: “The answer was not accepted by the current request. Check the options and try again.”
  - A mensagem sai marcada (`message()` de `src/i18n.mjs:103-123`), com chave
    `err.dialog.notAccepted` e `args:{}`.
- **Canal até o usuário:** rejeição do IPC `pi-response` (preload
  `preload.cjs:440` `respond:d=>invoke('pi-response',d)`). No renderer,
  `src/chat/chat-dialogs.mjs:14` (`respondDialog`) faz
  `window.desk.respond(data).catch(error=>console.warn('resposta ao tutor não entregue:',error?.message||error));currentDialog=null;nextDialog();`
  (`:66` chama `respondDialog` com `confirmed`/`value`/`cancelled`). **O que o
  usuário vê:** o diálogo fecha e o próximo da fila abre do mesmo jeito; a
  recusa só aparece como `console.warn` no console de desenvolvedor — não há
  toast nem frase no diálogo. Como no lateral
  (`src/sidechat/sidechat-requests.mjs:70-75`), o texto do catálogo é o que a
  tela mostra onde a mensagem marcada passa por `uiText`.

### 1.2 `prompt` principal numa falha de transporte

- **Onde nasce:** cliente HTTP `src/agents/opencode-http.cjs:60-69`
  (`unreachable`): `Error(message('err.opencode.unreachable'))` em `:63`, com
  `uncertain=true`, `notSent=false` (`:64-65`), `code` (`:66`) e `timeout`
  (`:67`). O erro cru do `invoke`/rede não vaza.
- **Entrega:** `src/agents/opencode-delivery.cjs:96-106` (`admitTurn`): no
  `catch` do `POST` (`:99-106`), se o envio não foi cancelado, chama
  `port.delivery('uncertain', id)` em `:104` e relança o erro em `:105`. O
  adaptador emite o evento `delivery` e persiste a fase no descritor em
  `src/agents/opencode-adapter.cjs:315-318` (`persistDelivery`, ligado em
  `opencode-tutor-host.cjs:149`, `:196`); `src/agents/native-persistence.cjs:52-53`
  grava `{delivery}` via `writeTurnMetadata`, validado como `{id, status}` em
  `src/agents/conversation-turn.cjs:171-178`. O serviço liga
  `this.uncertain=true` ao receber `delivery` `uncertain` em
  `src/agents/service.cjs:92`.
- **O que o `prompt` faz (resolve, não rejeita):** ramo nativo de
  `tutor-prompt-host.cjs:167-183`: `deliver` captura `b.request('prompt')` e
  devolve `{sent:false, retryable:error.notSent===true, error:error.message, uncertain:error.notSent!==true}`
  em `:182`; para a falha de transporte (`notSent=false`),
  `retryable:false`, `uncertain:true`, `error` = texto marcado de
  `err.opencode.unreachable`. O `pi-prompt` ainda acrescenta `passivity` quando
  há fatos (`:129`, `passivity?{...delivered,passivity}:delivered`). A falha de
  `connect()` antes do POST tem outro ramo (`:175-177`,
  `{sent:false,retryable:true,error:error.message}`); a incerteza já persistida
  é recusada antes de enviar em `:173` com
  `{sent:false,retryable:false,uncertain:true,error:'O envio anterior ficou incerto. Abra outra sessão para continuar sem repetir a mensagem.'}`.
- **Catálogo de `err.opencode.unreachable`:**
  - pt-BR `src/locales/pt-BR.json:925`: “Não deu para falar com o programa do tutor agora. Pode ter chegado; nada será reenviado sozinho.”
  - en `src/locales/en.json:925`: “Could not reach the tutor program right now. It may have arrived; nothing will be resent automatically.”
- **Canal até o usuário:** renderer `src/chat/chat.mjs:343-344`: vê
  `result.sent===false`, calcula `knownNotSent = result.retryable===true`
  (falso, pois a entrega é incerta) e lança `Error(result.error)`; o `catch` em
  `:353-362` não remove a bolha do aluno (`:356` só remove com
  `knownNotSent`), devolve o rascunho ao composer (`:357`), limpa o ocupado
  (`:359`) e chama `toastFailure(e)` (`:362` → `state.mjs:429-432`). O `toast`
  (`src/toast-queue.mjs:23-27`) traduz a mensagem marcada com `text` do
  catálogo (`:27`). **O que o usuário vê:** a bolha enviada fica na conversa,
  o texto volta ao composer e aparece o toast com a frase pt-BR/en de
  `err.opencode.unreachable`; a conversa fica com `delivery` incerta
  (`conversationStatus.uncertain=true`) e o próximo envio é recusado pelo texto
  de `:173` sem novo POST. No porte isso corresponde ao
  `marcarConversaIncertaTutor` já existente (`casca-real/shim-boot.mjs:1310-1323`),
  que grava a marca na entrada da sessão existente da loja.

## 2. O que mudou no porte

- `casca-real/apoio-shim.mjs`:
  - `prompt` (`:787-801`): o `catch` do `POST /prompt` deixou de relançar o erro
    de transporte e devolve, como `tutor-prompt-host.cjs:182`, `{sent:false,
    retryable: motivo?.notSent === true, error: motivo?.message ||
    String(erro), uncertain: motivo?.notSent !== true}` mais `passivity` quando
    há fatos (`tutor-prompt-host.cjs:129`). Reusa o classificador de transporte
    único já existente `erroDeTransporteTutor` (`casca-real/tutor-falhas.mjs:109-119`,
    chamado por `tutorHttp` em `shim-boot.mjs:923`), que já entrega a marca
    `err.opencode.unreachable`; mantém `tradutorTutor.recusar()` e
    `marcarEntregaIncerta()` (o `delivery` `uncertain` que a fiel grava em
    `opencode-delivery.cjs:104`).
  - `respond` (`:1115-1140`): usa `classificarRespostaHttp` (classificador HTTP
    único de `tutor-falhas.mjs:37-40`) para decidir o aceite do
    `POST .../permission/:id/reply` (aceita `status < 400`, mantendo a reserva
    `{reply}` em novo POST quando a primeira resposta é `>=400`); quando não
    aceita, lança `Error(mensagemTutor('err.dialog.notAccepted'))` (`:1136-1137`),
    o catálogo embutido já existente (sem texto novo/duplicado), e devolve
    `{ok:true}` no aceite (`:1139`).
- `casca.html`: regenerado pelo gerador; CSP final
  `sha256-xBuzAJfKxOSHut4RUQIdWGM75QJ4DfoWsCX6WEQX2jE=` (3 ocorrências),
  substituindo `sha256-A51Obv8C5leTErnLuqC5lxr8cs3LX/UAiYR6MSyemt0=`.
- `tests/casca-tutor-dialogo-transporte-fiel.test.mjs`: 2 testes
  comportamentais novos — `respond` recusado (status 500, duas tentativas
  `decision`/`reply`, chave e textos pt-BR/en do catálogo, aceite 204 devolve
  `{ok:true}` sem reserva, cancelamento manda `decision:'reject'`, loja
  `tutor-sessoes.json` virtual idêntica antes/depois) e falha de transporte no
  `prompt` (`deepEqual` com `{sent:false,retryable:false,uncertain:true,error:
  message('err.opencode.unreachable')}`, textos pt-BR/en, um só POST,
  tradutor livre, `conversationStatus.uncertain`, `delivery.status==='uncertain'`
  na entrada existente da loja e próximo envio recusado sem novo POST).

## 3. Teste existente alterado (asserção mudada → fiel)

1. `tests/casca-tutor-conversa-meta.test.mjs:206-216` — teste
   `'conversationStatus: incerteza de transporte marca uncertain, persiste na conversa e não vaza para a nova'`.
   - Antes (`:210-213`): `await assert.rejects(() => desk.prompt(...), erro => erro.uncertain === true && erro.notSent === false);`
   - Depois (`:210-216`): `const incerta = await desk.prompt(...);` e
     `assert.equal(incerta.sent, false); assert.equal(incerta.retryable, false); assert.equal(incerta.uncertain, true); assert.deepEqual(parseMessage(incerta.error), {key:'err.opencode.unreachable', args:{}});`
   - Fiel: `tutor-prompt-host.cjs:167-183` (ramo nativo; `:182` devolve
     `{sent:false,retryable:error.notSent===true,error:error.message,uncertain:error.notSent!==true}`
     em vez de rejeitar), `opencode-http.cjs:63-68` (`err.opencode.unreachable`
     com `uncertain:true, notSent:false`), `opencode-delivery.cjs:99-106`
     (`delivery('uncertain', id)` no catch do POST). As demais asserções do
     teste (`health`/`getConfig`/`connect`/`newSession` uncertain) ficaram
     iguais.

Nenhum outro teste existente foi alterado.

## 4. Vermelho / verde (saídas reais, bash, worktree)

Vermelho real antes da produção (testes novos e o existente ajustado contra a
produção da base, sem stash):

`node --test tests/casca-tutor-dialogo-transporte-fiel.test.mjs tests/casca-tutor-conversa-meta.test.mjs`:

```
✖ conversationStatus: incerteza de transporte marca uncertain, persiste na conversa e não vaza para a nova
  Error: err.opencode.unreachable ... { uncertain: true, notSent: false, code: 'timeout', timeout: true }
✖ respond: resposta recusada pelo servidor rejeita com err.dialog.notAccepted do catálogo e não grava a loja
  AssertionError [ERR_ASSERTION]: Missing expected rejection.
✖ prompt: falha de transporte resolve com err.opencode.unreachable marcado, incerta e persiste delivery como a fiel
  Error: err.opencode.unreachable ... { uncertain: true, notSent: false, code: 'timeout', timeout: true }
ℹ tests 8
ℹ suites 0
ℹ pass 5
ℹ fail 3
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 5467.215875
```

(Falhas reais: `respond` devolvia `{ok:false}` resolvido; `prompt` rejeitava o
erro de transporte em vez de resolver com o objeto marcado.)

Verde depois da produção:

- `node --test tests/casca-tutor-dialogo-transporte-fiel.test.mjs tests/casca-tutor-conversa-meta.test.mjs`:

```
✔ respond: resposta recusada pelo servidor rejeita com err.dialog.notAccepted do catálogo e não grava a loja
✔ prompt: falha de transporte resolve com err.opencode.unreachable marcado, incerta e persiste delivery como a fiel
ℹ tests 8
ℹ suites 0
ℹ pass 8
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 283.403291
```

- Testes relacionados (`node --test tests/casca-tutor*.test.mjs tests/casca-b11-fatia5.test.mjs tests/casca-b11-r3-backup.test.mjs tests/casca-retomada-legada.test.mjs`):
  `ℹ tests 178 / ℹ suites 0 / ℹ pass 178 / ℹ fail 0 / ℹ cancelled 0 / ℹ skipped 0 / ℹ todo 0 / ℹ duration_ms 21868.581791`.

## 5. Gates (saídas reais, bash, worktree)

- `node scripts/gerar-shim-casca.mjs` (1ª):
  `gerar-shim-casca: CSP sha256-A51Obv8C5leTErnLuqC5lxr8cs3LX/UAiYR6MSyemt0= -> sha256-xBuzAJfKxOSHut4RUQIdWGM75QJ4DfoWsCX6WEQX2jE= (3 ocorrências)`
- `node scripts/gerar-shim-casca.mjs` (2ª):
  `gerar-shim-casca: shim inalterado (sha256-xBuzAJfKxOSHut4RUQIdWGM75QJ4DfoWsCX6WEQX2jE=)`
- `npm run check`: `check: sintaxe ok em 416 arquivos.` (exit 0)
- `npm run verify:fidelidade`: `verify:fidelidade: ok — 673 arquivos conferem com desk/src v1.5.3 (nenhum byte divergiu).` (exit 0)
- `npm test` (inteiro, bash, exit 0):
  `ℹ tests 1108 / ℹ suites 9 / ℹ pass 1105 / ℹ fail 0 / ℹ cancelled 0 / ℹ skipped 3 / ℹ todo 0 / ℹ duration_ms 47125.565542`
  (base `b7394780` tinha 1106/1103/0/3; +2 testes novos em `tests/casca-tutor-dialogo-transporte-fiel.test.mjs`).

`node_modules` permaneceu symlink para `/Volumes/Hd 1tb/summa-slices/fase-1/summa-nativo/tauri/node_modules`; `package.json`/`package-lock.json` intocados. `casca-real/src`, `ESTADO.md`, `PARIDADE.md`, `scripts/semente-*`, `scripts/guarda-sementes*`, `scripts/estado-travado/`, `testes-janela/` intocados. Sem build, sem app/fiel, sem rede real, sem dados reais, sem `cargo`/Rust (nenhum Rust alterado); nenhum diretório temporário criado pelos testes (config usa `/tmp/casca-teste-dialogo-transporte-fiel` só como string; lojas em memória). Disco livre em `/`: 40 GiB.

## 6. Lacunas honestas

- **`pendingDialogs`/`err.dialog.noPending` no `respond` principal:** a fiel
  exige id em `pendingDialogs` (`tutor-session-ipc.cjs:179`) e só apaga depois
  do aceite (`:186`); o porte continua sem rastrear `pendingDialogs` no tutor
  principal (o OpenCode recusa permissões na hora em
  `opencode-adapter.cjs:292,300-311` / DECISÃO B.8 nº 2 e não emite
  `extension_ui_request`; o caminho genérico `desk.respond` da B11 fatia 5
  segue aceitando ids sem essa checagem). O silêncio do usuário na recusa
  (`console.warn` em `chat-dialogs.mjs:14`) é o comportamento fiel preservado,
  não um toast inventado.
- **Reserva do `reply`:** o porte mantém a condição pré-existente de nova
  tentativa com `{reply}` para qualquer `status >= 400` (mesmo padrão do
  `sidechatRespond`), enquanto `refusePermission` fiel só reenvia com `reply`
  em `status === 400` (`opencode-adapter.cjs:306-308`); não mudado nesta fatia.
- **Falha de `connect`/`garantirTutor` no `prompt`:** só o catch do
  `POST /api/session/:id/prompt` foi alinhado a `tutor-prompt-host.cjs:182`;
  falha de `garantirTutor()` anterior ao POST continua rejeitando, enquanto o
  fiel devolveria `{sent:false,retryable:true,error:error.message}` em
  `tutor-prompt-host.cjs:176-177`. Fora do caso de transporte no POST e sem
  teste novo nesta fatia.
- **`estudo/tutor-sessoes.json`:** nenhum campo/escrita nova no código;
  `respond` não grava a loja. A falha de transporte mantém a escrita
  pré-existente de `delivery.status='uncertain'` na entrada da sessão
  (`marcarConversaIncertaTutor`, `shim-boot.mjs:1310-1323`), que é a marca
  equivalente à persistência `delivery` da fiel
  (`native-persistence.cjs:52-53`); a migração para a loja fiel fica para a
  fatia própria.
- **Sem janela/app real:** tudo foi Node (shim + invoke/HTTP roteirizados em
  memória), sem build, sem Tauri, sem `test:janela`, sem dados reais, sem
  `cargo`; `casca.html` foi regenerado e commitado sem abrir a janela.
