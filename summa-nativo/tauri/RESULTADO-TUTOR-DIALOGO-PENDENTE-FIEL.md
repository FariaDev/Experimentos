# RESULTADO — tutor-dialogo-pendente-fiel: diálogos pendentes, reenvio com reply e falha antes do POST como a 1.5.3

Data: 2026-12-17. Worktree `/Volumes/Hd 1tb/summa-slices/tutor-compactacao`,
branch `t3/tutor-dialogo-pendente-fiel` (base `1b8d5eaf`, `t3/tutor-dialogo-transporte-fiel`), sem push.

Progresso (2026-12-17): fiel lida em `~/Developer/summa/desk`; `pendingDialogs`,
`err.dialog.noPending`, condição do `reply` e falha antes do POST levantados com
arquivo:linha; testes novos e testes existentes ajustados escritos antes da
produção; vermelho real capturado (4 falhas em 5 testes); produção e gerador
corrigidos (`apoio-shim.mjs`, `shim-boot.mjs`, `sidechat-shim.mjs`,
`scripts/gerar-shim-casca.mjs`, `casca.html` regenerado); verde novo (5/5,
14/14 e 151/151 de tutor); `npm test` inteiro (1111/1108/0/3), `npm run check`
(417 arquivos) e `npm run verify:fidelidade` (673 arquivos) verdes; commit local
feito. Nada em `casca-real/src`, `package.json`/lock, `ESTADO.md`, `PARIDADE.md`,
`scripts/semente-*`, `scripts/guarda-sementes*`, `scripts/estado-travado/`,
`testes-janela/` ou `~/Developer/summa/desk` foi tocado; `node_modules` seguiu
symlink para `fase-1`. Sem build, sem app/fiel, sem rede real, sem dados reais,
sem Rust/`cargo`, sem `estudo/tutor-sessoes.json` novo (os testes usam loja
virtual em memória e nenhum diretório temporário foi criado).

## 1. Fiel: linhas, comportamento e o caso OpenCode

### 1.1 `pendingDialogs`: como enche, como limpa e quando `respond` recusa com `err.dialog.noPending`

- **Onde nasce:** `src/boot-host.mts:123` (`const pendingDialogs = new Set()`),
  entregue a `createTutorBridgeHost` em `src/boot-host.mts:228` e a
  `registerTutorSessionIpc` em `main.cjs:253`; recebido em
  `tutor-bridge-host.cjs:23` e `tutor-session-ipc.cjs:20,30`.
- **Preenchimento:** só no ouvinte de eventos da ponte,
  `tutor-bridge-host.cjs:66-88`: em `:70`, `agent_request_cancelled` faz
  `pendingDialogs.delete(e.id)`; em `:80-81`, `extension_ui_request` com
  `method` em `['select','confirm','input','editor','question']` e
  `typeof e.id === 'string'` faz `pendingDialogs.add(e.id)`. Teto de 32 em
  `:82-85`: despeja o mais antigo (`pendingDialogs.values().next().value`),
  apaga do conjunto e chama `b.respond({id:evicted,cancelled:true})` dentro de
  `try/catch` (a falha do `respond` não escapa). Nada mais preenche o conjunto.
- **Limpeza:** `stopBridge` em `tutor-bridge-host.cjs:104-121` faz
  `pendingDialogs.clear()` em `:121`; `parkBridge` em `:131-153` faz
  `pendingDialogs.clear()` em `:152`.
- **Recusa em `respond`:** `tutor-session-ipc.cjs:177-188` (`pi-response`):
  `const id = typeof data?.id==='string' ? data.id : ''` (`:178`);
  `if(!id||!pendingDialogs.has(id))throw Error(message('err.dialog.noPending',
  {received:describeReceived(data?.id)}))` (`:179`). O payload fiel é `{id}` mais
  `value` se string, `confirmed:true` e `cancelled:true` (`:180-183`); chama
  `(await connect()).respond(payload)` (`:184`); se nativo e
  `result?.ok===false`, lança `err.dialog.notAccepted` (`:185`); só no aceite
  faz `pendingDialogs.delete(id)` (`:186`) e devolve `result` (`:187`).
  Recusa mantém o id pendente.
- **Argumento `received`:** `describeReceived` de `src/error-detail.mjs:30-50`
  (`SAFE_TEXT` em `:15`, `MAX_KEYS` em `:16`, `describeKeys` em `:42-48`): nulo/
  ausente vira `String(value)` (`undefined`/`null`), string segura vira JSON
  (`"pedido-1"`), número/booleano vira `String`, array vira `array(N)`, objeto
  vira `{chave1, chave2…}`.
- **Catálogo:** pt-BR `src/locales/pt-BR.json:755` (“Não há diálogo pendente
  para esta resposta: recebido o id {received}.”); en `src/locales/en.json:755`
  (“There is no pending dialog for this answer: received id {received}.”).
  No renderer `src/chat/chat-dialogs.mjs:14`, a rejeição do IPC só vira
  `console.warn`; o diálogo fecha e o próximo abre.

### 1.2 Condição exata do reenvio com `{reply}`

- Único reenvio com `reply` na fiel: `src/agents/opencode-adapter.cjs:301-310`
  (`refusePermission`), chamado no evento `permission_request` em `:292`.
  Emite o aviso `warning` `OPENCODE_PERMISSION_REFUSED` com
  `message('opencode.permission.refused')` (`:304`). Em `:306-307` faz
  `POST /api/session/:id/permission/:permissionId/reply` com
  `{decision:'reject'}` (aqui `let response`); em `:308`, **somente se
  `response.status === 400`**, repete o POST com `{reply:'reject'}`. Qualquer
  outro status (200/204, 401/403/404/409, 500/503…) não reenvia; erro de rede
  cai no `catch` de `:309-310`, que só registra no log `opencode`.
- `pi-response` da fiel (`tutor-session-ipc.cjs:184`) apenas chama
  `(await connect()).respond(payload)`, sem HTTP próprio; e `OpenCodeAdapter`
  não tem método `respond` (`typeof OpenCodeAdapter.prototype.respond ===
  'undefined'`, conferido em leitura).

### 1.3 O que o `prompt` faz quando a engine/conexão falha antes do POST

- Ramo nativo de `tutor-prompt-host.cjs:167-183` (`deliver` em `:157-202`):
  - registro ausente: `:168-171` devolve
    `{sent:false,retryable:true,error:message('err.opencode.recordMissing')}`;
  - entrega anterior incerta (`recovered.delivery?.status==='uncertain'` ou
    `live.bridge?.uncertain`): `:172-173` devolve
    `{sent:false,retryable:false,uncertain:true,error:'O envio anterior ficou
    incerto. Abra outra sessão para continuar sem repetir a mensagem.'}`;
  - **falha de `connect()` antes do POST `/prompt`:** `:175-177`,
    `try{b=await connect();} catch(error){return {sent:false,retryable:true,
    error:error.message};}` — resolve, `retryable:true`, sem `uncertain`;
  - conversa trocada depois do connect: `:178` devolve `notSent()`
    (`{sent:false,retryable:true,error:live.languageHost.t('quiz.wrongConversation')}`,
    `:161-162`);
  - POST `/prompt` em `:179-181`; `catch` do POST em `:182` devolve
    `{sent:false,retryable:error.notSent===true,error:error.message,
    uncertain:error.notSent!==true}`.
  - A passividade é lida em `:120` **antes** de `deliver` (`:125`) e aplicada
    em `:129` a qualquer resultado entregue (`passivity?{...delivered,passivity}:delivered`),
    inclusive a falha de `connect()`.
- A falha de `garantirTutor()` no porte é o connect/bridge antes do POST: agora
  ela é capturada e devolve o mesmo objeto retryable/sem incerteza, levando a
  passividade quando há fatos.

### 1.4 OpenCode nunca emite diálogo (auto-recusa) — o que a fiel faz no mesmo caso

- No OpenCode, `permission_request` do leitor (`opencode-events.cjs:308`) é
  desviado em `opencode-adapter.cjs:292` para `refusePermission` (`:301-310`),
  que recusa na hora e emite só o aviso; o adaptador nunca emite
  `extension_ui_request` nem `agent_request_cancelled` (não há essas strings
  em `src/agents`; `rendererEvent` também não as gera).
- Portanto, com OpenCode a fiel mantém `pendingDialogs` vazio para sempre:
  `pi-response` sempre cai em `tutor-session-ipc.cjs:179` e rejeita com
  `err.dialog.noPending {received}`, sem chamar `connect()`, sem POST
  `/permission/:id/reply`, sem gravar loja. O `notAccepted` de `:185` e o
  `pendingDialogs.delete(id)` de `:186` são inalcançáveis nesse caso.
- O que a fiel **faz** com OpenCode é a auto-recusa de `:301-310`
  (`decision:'reject'`; só em 400 `reply:'reject'`).

## 2. O que mudou no porte

- `casca-real/apoio-shim.mjs`:
  - importa `describeReceived as descreverRecebidoFiel` de
    `./src/error-detail.mjs` (módulo fiel já copiado, reusado sem reescrever a
    regra);
  - `criarMetodosTutor` recebe `dialogosPendentes?: Set<string>` (`:386`) e
    `respond` (`:1129-1165`): valida `id`/`pendentes.has(id)` e, fora de
    `pendingDialogs`, lança `Error(mensagemTutor('err.dialog.noPending',
    {received: descreverRecebidoFiel(pedido?.id)}))` (`:1140`), sem HTTP e sem
    tocar a loja; o caminho já existente de resposta ao servidor ficou atrás do
    guarda e foi alinhado em `:1155-1161` (reenvio `{reply}` só em
    `status === 400`, `'reject'` no cancelamento, `pendingDialogs.delete(id)`
    só no aceite em `:1164`);
  - `prompt` (`:720-736`): `fatosPassividade` passou para antes do connect
    (como `tutor-prompt-host.cjs:120,125,129`); `garantirTutor()` ganhou
    `try/catch` que devolve `{sent:false, retryable:true, error:erro?.message ||
    String(erro), ...(passivity se houver)}` — sem `uncertain`, sem POST, sem
    gravar sessão nova; o catch do POST em `:806-819` permanece como estava.
- `casca-real/shim-boot.mjs`:
  - `dialogosPendentesTutor = new Set()` (`:667`), espelho de `pendingDialogs`;
  - em `emitirParaOuvintes` (`:756-774`): `agent_request_cancelled` apaga o id
    (`:762`); `extension_ui_request` dos cinco métodos com id string adiciona
    (`:766`) e, acima de 32, despeja o mais antigo (`:767-769`, como
    `tutor-bridge-host.cjs:80-86`); o despejo não chama `b.respond` porque o
    adaptador OpenCode não tem `respond` e o `try/catch` fiel de `:84` não tem
    efeito observável (`:770-772`);
  - limpa em troca efetiva de sessão (`trocarSessaoAtual`, `:701`) e em
    `pararPonte` (`:912`, o `stopBridge` do relink);
  - passa `dialogosPendentes: dialogosPendentesTutor` a `criarMetodosTutor`
    (`:4833`);
  - `aoRecusarPermissao` (`:847-855`): `status === 400` e `{reply:'reject'}`
    (era `>= 400` e `'deny'`), citando `opencode-adapter.cjs:306-308`.
- `casca-real/sidechat-shim.mjs`:
  - mesma correção do padrão de auto-recusa (`aoRecusarPermissao`, `:365-368`:
    `status === 400`, `{reply:'reject'}`);
  - `sidechatRespond` (`:1079-1082`) também passou a reenviar `{reply}` só em
    `status === 400` (`'reject'` no cancelamento), citando
    `opencode-adapter.cjs:306-308`; o guarda de `pending` do lateral já
    existia.
- `scripts/gerar-shim-casca.mjs`: inclui `src/error-detail.mjs` em
  `MODULOS_EMBUTIDOS` e o embrulha em escopo próprio (`corpoEmbutivelIsolado`,
  `:105-112`) expondo `descreverRecebidoFiel`: o módulo fiel também declara
  `describeReceived`, nome já usado com outra semântica em
  `backup-regras.mjs` no mesmo bloco clássico — sem o isolamento um sobrescreveria
  o outro no `casca.html`. `casca.html` regenerado pelo gerador.
- Testes: `tests/casca-tutor-dialogo-pendente-fiel.test.mjs` (novo, 3 testes
  comportamentais); `tests/casca-tutor-dialogo-transporte-fiel.test.mjs` e
  `tests/casca-tutor-lateral-erros-finais.test.mjs` (existentes, ajustes abaixo).

## 3. Testes existentes alterados (cada asserção mudada → fiel)

1. `tests/casca-tutor-dialogo-transporte-fiel.test.mjs`, teste
   `respond: sem diálogo pendente no OpenCode recusa com err.dialog.noPending do catálogo e não grava a loja`
   (antes `respond: resposta recusada pelo servidor rejeita com
   err.dialog.notAccepted do catálogo e não grava a loja`):
   - `assert.rejects` de `desk.respond({id:'pedido-1',confirmed:true})` deixou
     de esperar `{key:'err.dialog.notAccepted',args:{}}` com os textos de
     `pt-BR.json:756`/`en.json:756` e passou a esperar
     `{key:'err.dialog.noPending',args:{received:'"pedido-1"'}}` com os textos
     de `pt-BR.json:755`/`en.json:755`.
     Fiel: `tutor-session-ipc.cjs:177-179` (guarda `pendingDialogs` antes de
     `connect().respond`), `src/error-detail.mjs:30-50` (`describeReceived`),
     `tutor-bridge-host.cjs:80-86` (único preenchimento) e
     `opencode-adapter.cjs:292,301-310` (OpenCode auto-recusa e não emite
     `extension_ui_request`).
   - `assert.equal(tentativas.length, 2, ...)` e os `deepEqual` dos corpos
     `{decision:'once'}`/`{reply:'allow'}` foram substituídos por
     `assert.equal(postsPermissao('pedido-1').length, 0, ...)`.
     Fiel: `tutor-session-ipc.cjs:179` (a recusa acontece antes do
     `connect()`/`:184`, então não há POST).
   - O aceite `assert.deepEqual(await desk.respond({id:'pedido-1',confirmed:true}), {ok:true})`
     e o `assert.deepEqual(await desk.respond({id:'pedido-2',cancelled:true}), {ok:true})`
     viraram `assert.rejects` com `err.dialog.noPending` (`received`
     `'"pedido-1"'` e `'"pedido-2"'`) e
     `assert.equal(postsPermissao('pedido-2').length, 0, ...)`.
     Fiel: `tutor-session-ipc.cjs:177-179` + `opencode-adapter.cjs:292,301-310`.
   - A asserção de loja inalterada (`tutor-sessoes.json` idêntico antes/depois)
     permaneceu; o comentário do topo passou a citar
     `tutor-session-ipc.cjs:177-179`, `src/error-detail.mjs:30-50`,
     `pt-BR.json:755`/`en.json:755` e `opencode-adapter.cjs:292,301-310`.
2. `tests/casca-tutor-lateral-erros-finais.test.mjs`, teste
   `notAccepted: resposta a diálogo pendente que o servidor recusa mantém o pedido e aceita a nova tentativa`:
   - Nenhuma asserção mudou; o mock de `/permission/:id/reply` passou a recusar
     com `400` em vez de `500` (`:327`) para que a reserva `{reply}` seja
     exercitada na condição fiel.
     Fiel: `opencode-adapter.cjs:306-308` (só `status === 400` reenvia com
     `{reply:'reject'}`; `500` não reenviaria).

## 4. Vermelho / verde (saídas reais, bash, worktree)

Vermelho real antes da produção (testes novos e o existente ajustado contra a
produção da base, sem stash):

`node --test tests/casca-tutor-dialogo-pendente-fiel.test.mjs tests/casca-tutor-dialogo-transporte-fiel.test.mjs`:

```
✖ respond: sem diálogo pendente recusa com err.dialog.noPending do catálogo (received) e não chama o servidor nem grava a loja (423.019041ms)
  AssertionError [ERR_ASSERTION]: Missing expected rejection.
✖ permission auto-recusada: decision reject e reply reject só em HTTP 400, como refusePermission (9.305583ms)
  AssertionError [ERR_ASSERTION]: 500 não reenvia com reply
  2 !== 1
✖ prompt: falha de garantirTutor antes do POST resolve retryable true com error.message, sem incerteza e sem gravar a loja (7.768208ms)
  Error: casca_tutor_subir: binário do OpenCode ausente
✖ respond: sem diálogo pendente no OpenCode recusa com err.dialog.noPending do catálogo e não grava a loja (423.913292ms)
  + actual: { key: 'err.dialog.notAccepted', args: {} }
  - expected: { key: 'err.dialog.noPending', args: { received: '"pedido-1"' } }
ℹ tests 5
ℹ suites 0
ℹ pass 1
ℹ fail 4
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 2046.117417
```

Verde depois da produção:

- `node --test tests/casca-tutor-dialogo-pendente-fiel.test.mjs tests/casca-tutor-dialogo-transporte-fiel.test.mjs`:

```
✔ respond: sem diálogo pendente recusa com err.dialog.noPending do catálogo (received) e não chama o servidor nem grava a loja (32.634792ms)
✔ permission auto-recusada: decision reject e reply reject só em HTTP 400, como refusePermission (8.961166ms)
✔ prompt: falha de garantirTutor antes do POST resolve retryable true com error.message, sem incerteza e sem gravar a loja (8.351583ms)
✔ respond: sem diálogo pendente no OpenCode recusa com err.dialog.noPending do catálogo e não grava a loja (32.475417ms)
✔ prompt: falha de transporte resolve com err.opencode.unreachable marcado, incerta e persiste delivery como a fiel (9.511292ms)
ℹ tests 5
ℹ suites 0
ℹ pass 5
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 226.058125
```

- Depois do ajuste do lateral (3 arquivos): `node --test
  tests/casca-tutor-lateral-erros-finais.test.mjs
  tests/casca-tutor-dialogo-pendente-fiel.test.mjs
  tests/casca-tutor-dialogo-transporte-fiel.test.mjs`:
  `ℹ tests 14 / ℹ suites 0 / ℹ pass 14 / ℹ fail 0 / ℹ cancelled 0 /
  ℹ skipped 0 / ℹ todo 0 / ℹ duration_ms 2028.164542`.
- Todos os testes de tutor (`node --test tests/casca-tutor*.test.mjs`):
  `ℹ tests 151 / ℹ suites 0 / ℹ pass 151 / ℹ fail 0 / ℹ cancelled 0 /
  ℹ skipped 0 / ℹ todo 0 / ℹ duration_ms 12027.87025` (rodado antes do último
  ajuste do lateral; o `npm test` inteiro abaixo cobre todos com o ajuste).

## 5. Gates (saídas reais, bash, worktree)

- `node scripts/gerar-shim-casca.mjs` (após a primeira rodada de produção):
  1ª: `gerar-shim-casca: CSP sha256-xBuzAJfKxOSHut4RUQIdWGM75QJ4DfoWsCX6WEQX2jE= -> sha256-iADN5ArcKR7SzgQmD+tLT6OWZZRdDPt4JEaVeR1E1oI= (3 ocorrências)`
  2ª: `gerar-shim-casca: shim inalterado (sha256-iADN5ArcKR7SzgQmD+tLT6OWZZRdDPt4JEaVeR1E1oI=)`
- Após alinhar `sidechatRespond` (`status === 400`), rodado novamente 2×:
  1ª: `gerar-shim-casca: CSP sha256-iADN5ArcKR7SzgQmD+tLT6OWZZRdDPt4JEaVeR1E1oI= -> sha256-en+pRyswRlJ2719Yx7SBPoec3YgmeWRZvXLz2MhxDOI= (3 ocorrências)`
  2ª: `gerar-shim-casca: shim inalterado (sha256-en+pRyswRlJ2719Yx7SBPoec3YgmeWRZvXLz2MhxDOI=)`
  `casca.html` commitado; conferidas 3 ocorrências de
  `sha256-en+pRyswRlJ2719Yx7SBPoec3YgmeWRZvXLz2MhxDOI=` e parse do bloco shim
  (`new Function`, sem executar) OK (1 633 087 bytes).
- `npm run check`: `check: sintaxe ok em 417 arquivos.` (exit 0)
- `npm run verify:fidelidade`: `verify:fidelidade: ok — 673 arquivos conferem com desk/src v1.5.3 (nenhum byte divergiu).` (exit 0)
- `npm test` inteiro (bash, exit 0):
  `ℹ tests 1111 / ℹ suites 9 / ℹ pass 1108 / ℹ fail 0 / ℹ cancelled 0 / ℹ skipped 3 / ℹ todo 0 / ℹ duration_ms 49334.255792`
  (base `1b8d5eaf` tinha 1108/1105/0/3; +3 testes novos em
  `tests/casca-tutor-dialogo-pendente-fiel.test.mjs`).

`node_modules` permaneceu symlink para
`/Volumes/Hd 1tb/summa-slices/fase-1/summa-nativo/tauri/node_modules`;
`package.json`/`package-lock.json` intocados. Nenhum diretório temporário foi
criado pelos testes; nenhum `cargo`/Rust rodou (nada em Rust mudou).

## 6. Lacunas honestas

- **OpenCode nunca emite diálogo:** `pendingDialogs` fica vazio na fiel e no
  porte; portanto `desk.respond` sempre rejeita `err.dialog.noPending` e nem o
  ramo de resposta HTTP do `respond` (incluindo `err.dialog.notAccepted` e
  `pendingDialogs.delete` no aceite) nem o preenchimento por
  `extension_ui_request` são alcançáveis pelo OpenCode. O porte ganhou o
  rastreamento fiel e o guarda de `noPending`, mas não há teste comportamental
  público que insira um id em `pendingDialogs` (não existe evento OpenCode que
  o faça); por isso o ramo pós-guarda existe estruturalmente, alinhado em
  condição (`400`/`'reject'`) e deleção no aceite, sem cobertura de sucesso.
- **Despejo do teto 32:** só apaga o id mais antigo, como a fiel; a chamada
  `b.respond({id:evicted,cancelled:true})` de `tutor-bridge-host.cjs:84` não
  tem equivalente porque `OpenCodeAdapter` não define `respond` e o `try/catch`
  fiel engole a falha — não há efeito observável com OpenCode.
- **`sidechatRespond`:** o guarda de `noDialog`/`pending` do lateral já existia
  e não foi refeito; esta fatia alinhou a condição de reenvio `{reply}` para
  `400`/`'reject'` e o mock do teste existente. O caminho de diálogo pendente
  do lateral também é inalcançável com OpenCode (mesma auto-recusa).
- **Falha de `sessaoCorrenteCompleta()` antes do POST `/prompt`:** o escopo
  alinhado é a falha de `garantirTutor()`/connect (`tutor-prompt-host.cjs:176-177`).
  Se `sessaoCorrenteCompleta()` falhar depois disso (ex.: `POST /api/session`
  recusado), o `prompt` continua propagando a rejeição, como antes; não há
  teste novo para essa borda nesta fatia.
- **Sem janela/app real:** tudo foi Node (shim + invoke/HTTP roteirizados em
  memória), sem build, sem Tauri, sem `test:janela`, sem `cargo`, sem dados
  reais; `casca.html` foi regenerado e commitado sem abrir a janela.
