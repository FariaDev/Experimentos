# RESULTADO — reabrir conversa fiel: historyComplete, dedupe por serviço e anexos na exibição (turno-reabrir-fiel)

Data: 17/12/2026. Worktree `/Volumes/Hd 1tb/summa-slices/turno-reabrir`, branch
`t3/turno-reabrir-fiel` (base `4a6708cb`, `t3/turno-historico-fiel`). Pedido integral em
`/Volumes/Hd 1tb/summa-slices/orq5/pedido-turno-reabrir-fiel.md`. Fiel só leitura em
`~/Developer/summa/desk`; sem dados reais, sem abrir app/fiel, sem rede, sem build, sem
subagentes, sem stash, sem push, sem trailer. `ESTADO.md`, `PARIDADE.md`, `casca-real/src`,
`scripts/semente-*`, `scripts/guarda-sementes*`, `scripts/estado-travado/`, `testes-janela/`
e `node_modules/package*.json` não foram tocados; `casca.html` só pelo gerador (2 passagens).

## 1. Linhas da fiel (`~/Developer/summa/desk`, arquivo:linha)

- **(a) `historyComplete`:** `src/agents/service.cjs:294-295` `get_messages` lê
  `this.adapter.history()` e só substitui `this.messages` com
  `list.length && (!this.messages.length || (this.adapter.historyComplete !== false && list.length >= this.messages.length))`.
  O campo é declarado opcional em `types/agent.d.ts:10`; `tests/fake-agent-adapter.mjs:15`
  nasce com `true`; `tests/agent-service.test.mjs:133-139` prova que prefixo incompleto
  (`historyComplete = false`) não substitui a conversa recente mesmo com 200 mensagens; o
  `OpenCodeAdapter` não marca `false` (`src/agents/opencode-adapter.cjs:429-433` só combina
  `normalizeHistory` + `visibleHistory` + `reinsertMarkedImages`).
- **(b) dedupe por serviço:** `src/agents/service.cjs:77` cria `this._markedMessages = new Set()`
  no construtor do serviço; `:172-180` `_insertMarkedImageMessage` usa a chave
  `` `${id}|${images.map(i=>i.source).join(',')}` `` e sai se já existe. `tutor-bridge-host.cjs:104-117`
  `stopBridge` chama `live.bridge?.stop(...)` e zera `live.bridge = null`; a navegação de
  sessão chama `stopBridge` (`session-library-host.cjs:79` para a aba Livre e `:87` para abrir
  conversa da matéria; `:112` e `:116` em nova conversa). O próximo `connect()` cria um `NativeService`
  novo (`opencode-tutor-host.cjs:132-168`, `new NativeService` em `:159`), portanto um
  `_markedMessages` novo. (Na fiel `openSessionWithinNav` faz early-return em `:82` quando o
  arquivo é o `live.session`; o porte mantém um único `turnoPrincipal` no shim e agora o
  recria/reseta no `openSession`, cobrindo a reabertura pedida.)
- **(c) anexos na exibição:** `tutor-session-ipc.cjs:74-81` resolve as mensagens de
  `get_messages` com `attachments.resolveMessages(..., {runtime, descriptor: live.session})`
  antes do `historyMedia.markerize(originalMessages)`; `src/agents/conversation-attachments.cjs:223-242`
  `resolveMessages` mantém `data` inline, lê `attachment` para base64 e devolve
  `{type:'text', text: MISSING_IMAGE_TEXT}` quando o arquivo falta (`MISSING_IMAGE_TEXT` em
  `:32` = `[imagem indisponível]`); `attachmentBytes` em `:191-201` valida o nome
  `ATTACHMENT_NAME_RE` e lê o arquivo. O retry usa `resolveImageParts` (`:252-264`, omite
  ausente), diferente da exibição.

## 2. O que mudou no porte

Produto (fora testes/capturas/`casca.html`/este resultado): **63 linhas inseridas e 6
removidas** em 2 arquivos.

- **`casca-real/apoio-shim.mjs` (57 inseridas, 6 removidas):**
  - `historicoDaSessaoCompleto` (`:673-677`): aceita a dependência opcional
    `historicoCompleto` (função ou booleano; ausente = completo, como o adaptador OpenCode
    fiel) e devolve `valor !== false`; documentada no JSDoc de `criarMetodosTutor` (`:427`).
  - `abrirHistoricoDaSessao` (`:722-734`): a condição passou a ser
    `doServidor.length > 0 && (!locais.length || (historicoDaSessaoCompleto() && doServidor.length >= locais.length))`
    — a mesma regra da fiel `service.cjs:295` (local vazio substitui mesmo incompleto;
    local não vazio só substitui com histórico completo e servidor maior/igual).
  - `resolverAnexosDaExibicao` (`:684-719`): espelho de `resolveMessages` fiel
    (`conversation-attachments.cjs:223-242`) sobre a pasta
    `conversations/attachments/opencode-<id>/<anexo>` via `casca_legado_ler_base64`
    (validando `^[0-9a-f]{64}\.[a-z0-9]{1,8}$`); anexo resolvido vira parte `image` com
    `data`, `mimeType` e `source` preservado; ausente/inválido vira `{type:'text', text:'[imagem indisponível]'}`.
  - `historicoParaTela` (`:766-771`): resolve anexos antes de `deps.markerizarHistorico`
    (mesma ordem da fiel: `resolveMessages` → `markerize`) para todo connect/openSession.
    A externalização de anexos não foi tocada.
  - `openSession` (`:1114-1118`): após `await turnoPrincipal.aguardar()`, chama
    `turnoPrincipal.reiniciarServico?.()` antes de recarregar a conversa.
- **`casca-real/turno-principal.mjs` (6 inseridas):** método `reiniciarServico` (`:166-170`)
  zera `marcadas = new Set()` e `conversaDasMarcadas = ''`, espelhando o serviço novo do
  `stopBridge` fiel (o dedupe deixa de herdar chaves do serviço anterior).
- **`tests/casca-turno-reabrir-fiel.test.mjs` (novo, 322 linhas, 3 testes comportamentais):**
  1. `historyComplete=false não deixa o histórico do servidor substituir o local` (`:206`):
     `criarMetodosTutor` com `historicoCompleto: () => false` e servidor maior/igual preserva
     o local e o descritor; local vazio ainda recebe o servidor; `historicoCompleto` verdadeiro
     volta a substituir.
  2. `reabrir a mesma conversa zera o dedupe de imagens marcadas` (`:244`): turno 1 grava uma
     imagem marcada; `desk.openSession` na mesma conversa; turno 2 com a mesma chamada
     `call_1` e mesma fonte grava a segunda imagem (antes ficava na primeira por herdar a
     chave do serviço anterior).
  3. `openSession resolve anexos por referência na exibição e marca anexo ausente` (`:284`):
     descritor local com anexo existente e anexo ausente, servidor vazio/servidor menor;
     `openSession` devolve o anexo resolvido (id `historyMedia` derivado dos bytes do
     arquivo, sem `attachment` cru) e `[imagem indisponível]` para o ausente.
- **`casca.html`:** regenerado pelo gerador (2 passagens); sha256
  `e5a670cd80520163b7db834bb9f7177743dc442886462ee1a76a470b255af40f`.

## 3. Vermelho → verde

- **Vermelho (produto da base `4a6708cb`, restaurando só os 2 arquivos de produto
  temporariamente, sem stash; `capturas-turno-reabrir-fiel/vermelho.txt`):**
  `node --test tests/casca-turno-reabrir-fiel.test.mjs` → `ℹ tests 3`, `ℹ pass 0`,
  `ℹ fail 3`, exit 1:
  - item 1: `AssertionError: servidor maior/igual com historyComplete=false preserva o local`,
    actual `['S1 do servidor','S2 do servidor','S3 do servidor']`, expected `['L1 local','L2 local']`;
  - item 2: `AssertionError: serviço recriado ao reabrir não herda a chave call_1|source do serviço anterior`,
    `1 !== 2`;
  - item 3: `AssertionError: a referência de anexo não vai crua para a tela`, actual
    `'cccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccc.png'`, expected `undefined`.
- **Verde (`capturas-turno-reabrir-fiel/verde.txt`):**
  `node --test tests/casca-turno-reabrir-fiel.test.mjs` → `ℹ tests 3`, `ℹ pass 3`,
  `ℹ fail 0`, exit 0.
- **Regressão relacionada (`capturas-turno-reabrir-fiel/regressao-relacionados.txt`):**
  `node --test tests/casca-turno-reabrir-fiel.test.mjs tests/casca-turno-historico-fiel.test.mjs
  tests/casca-b11-r8-popular-historico.test.mjs tests/casca-turno-entrega-principal.test.mjs
  tests/casca-turno-sidecar-fiel.test.mjs tests/casca-turnos-conversa-fiel.test.mjs
  tests/casca-b11-biblioteca-restante.test.mjs` → `ℹ tests 39`, `ℹ pass 39`, `ℹ fail 0`, exit 0.

## 4. Gates

- `npm test` inteiro em bash (`capturas-turno-reabrir-fiel/npm-test.txt`): `ℹ tests 1063`,
  `ℹ suites 9`, `ℹ pass 1060`, `ℹ fail 0`, `ℹ cancelled 0`, `ℹ skipped 3`,
  `duration_ms 44760.629458`, exit 0.
- `npm run check` (`capturas-turno-reabrir-fiel/check.txt`): `check: sintaxe ok em 412
  arquivos.`, exit 0 (411 anteriores + o teste novo).
- `npm run verify:fidelidade` (`capturas-turno-reabrir-fiel/fidelidade.txt`):
  `verify:fidelidade: ok — 673 arquivos conferem com desk/src v1.5.3 (nenhum byte divergiu).`, exit 0.
- Gerador 2× (`node scripts/gerar-shim-casca.mjs`):
  `capturas-turno-reabrir-fiel/gerador-1.txt`: `gerar-shim-casca: CSP
  sha256-Cew4RTXAn+iV90YbuDTkXRHjkbTOnn7/r5QiA2FMQ6s= -> sha256-0RYsaegufu10szaUueQ5Q89JYKWG5CwHKpkf6cmIApg=
  (3 ocorrências)`, exit 0; `gerador-2.txt`: `gerar-shim-casca: shim inalterado
  (sha256-0RYsaegufu10szaUueQ5Q89JYKWG5CwHKpkf6cmIApg=)`, exit 0;
  `gerador-sha256.txt`: `e5a670cd80520163b7db834bb9f7177743dc442886462ee1a76a470b255af40f  casca.html`.
- Sem build `.app`, sem `test:janela`, sem abrir app/fiel, sem Rust tocado, sem cargo.
  Disco livre em `/` ao fim: 23 GiB (`df -h /`: 228Gi total, 13Gi usados, 23Gi disponíveis,
  36% de capacidade), acima do piso de 15 GB.

## 5. Lacunas e observações

- **`historyComplete` no porte:** não há adaptador; a guarda vive na dependência opcional
  `historicoCompleto` de `criarMetodosTutor` (default completo, como o adaptador OpenCode
  fiel que nunca marca `false`). O shim boot não passa essa dependência hoje; se surgir uma
  fonte real de histórico incompleto no porte, ela precisa ser fiada nessa opção.
- **Reset do serviço:** `reiniciarServico` é chamado no `openSession`. Outros caminhos que
  na fiel também passam pelo `stopBridge` (ex.: relink da ponte, salvamento de config) não
  recriam o serviço do shim no porte; se algum deles precisar zerar o dedupe, deve chamar o
  mesmo método.
- **Resolução de anexos:** `resolveMessages` foi portado só para a exibição
  (`historicoParaTela` de connect/openSession), como pedido; a externalização de anexos e a
  leitura para exportação continuam como estavam (fatia de externalização em curso).
  `resolverImagensDaPergunta` do retry segue com o comportamento fiel de `resolveImageParts`
  (omite anexo ausente).
- **Paginação do histórico:** `historicoConvertido` continua lendo `GET /message?limit=100`
  numa página (comportamento anterior, fora desta fatia); a fiel `allMessages`
  (`opencode-history.cjs:143-167`) segue `cursor.next`. Não alterado aqui.

Linha datada (17/12/2026): os três comportamentos da fiel confirmados por arquivo:linha e
portados (`historyComplete !== false`, dedupe zerado ao reabrir via `reiniciarServico`,
anexos resolvidos em `historicoParaTela`); vermelho 0/3 → verde 3/3; `npm test`
1063/1060/0/3, `check` 412, `verify:fidelidade` 673, gerador 2× inalterado; commit local sem
push.
