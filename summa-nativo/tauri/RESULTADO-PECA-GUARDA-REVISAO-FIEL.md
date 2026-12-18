# Resultado — peca-guarda-revisao-fiel (17/12/2026)

Worktree `/Volumes/Hd 1tb/summa-slices/navegacao-residual`, branch
`t3/peca-guarda-revisao-fiel` (criada de `aad0b2e2`, sem mesclar). Sem
subagentes, sem stash, sem push, sem trailer, sem build, sem app/fiel, sem rede
real, sem dados reais. Fiel só leitura em `~/Developer/summa/desk`.
`ESTADO.md`, `PARIDADE.md`, `casca-real/src`, `scripts/semente-*`,
`scripts/guarda-sementes*`, `scripts/estado-travado/` e `testes-janela/`
intocados. `node_modules` segue symlink (sem `npm install`/`ci`);
`package.json`/lock intocados. Rust não mudou; `cargo test` não rodado; nenhum
cache/target apagado. Disco em `/`: 43 GiB livres. Logs em
`/private/var/folders/fm/lz1skly97bd4xw55p7hr9ytr0000gn/T/opencode/`; os
arquivos temporários de teste (`/tmp/...`) foram apagados.

## Linhas da fiel

### `err.activity.callerMissing` — `desk/activity-host.cjs:112-115`

- Nasce em `guard()` (`activity-host.cjs:112-115`): primeiro
  `if(!scopeIsCurrent(captured)) throw Error(message('err.activity.sessionChangedNotPublished'))`
  (`:113`); só depois
  `if(typeof caller?.toolCallId!=='string'||!caller.toolCallId.trim()) throw Error(message('err.activity.callerMissing',{received:describeReceived(caller?.toolCallId)}))`
  (`:114`). `describeReceived` (`desk/src/error-detail.mjs:34-49`) dá `"…”`
  para texto curto seguro, `string(n)` para longo/caminho, `undefined` para
  ausente; `""` e `"   "` saem como `""`/`"   "`.
- Chave: `err.activity.callerMissing`.
  - pt-BR (`pt-BR.json:639`): `A chamada do tutor veio sem identidade: recebido {received}; esperado toolCallId não vazio.`
  - en (`en.json:639`): `The tutor call has no identity: received {received}; expected a non-empty toolCallId.`
- Ordem: `guard()` roda em `publishResolved` (`:117`) depois de
  `contentFor` (`:106`), `checkPiece` (`:107-110`) e `inspect` (`:111`); para
  peça (`resolved?.peca`) `publishResolved()` é chamado direto (`:136`), então
  a guarda externa vem antes do `mutate`; para spec comum
  `mutate('activity-publish', publishResolved)` (`:136`) envolve a guarda. A
  guarda roda de novo dentro de `commitPiece`
  (`write=>mutate('activity-publish', async()=>{guard();return write();})`,
  `:129`) antes de cada gravação do store. `current()` (`:119`) e
  `revisionTarget` (`:123`) vêm depois da guarda.
- Quem fornece identidade: a ponte monta `caller={toolCallId,callRef,paramsHash,engine}`
  (`activity-bridge.cjs:320-322`); `createActivityService.identify`
  (`activity-bridge.cjs:413-427`) e `boot-host.mts:374` chamam
  `openCodeTutor.identifyCaller` (`opencode-tutor-host.cjs:254-257`), que
  reivindica o id do `session.tool.called` pelo hash dos argumentos ou cai em
  `opencode-mcp:<uuid>` (`src/agents/opencode-activity-calls.cjs:33-71`);
  prévias sintetizam `previa:<previaId>` (`activity-host.cjs:147,161`).

### `err.activity.sessionChangedPublishing` — pós-store e `recordPiece`

- Duas origens no host:
  - `activity-host.cjs:125-128`: dentro do `recordPiece` da revisão de peça,
    depois de `const total=await checkPiece(resolved,entradas).catch(()=>1)`
    (`:126`, erros causados pelas entradas do aluno viram `total=1`), recheca
    `if(!scopeIsCurrent(captured)) throw Error(message('err.activity.sessionChangedPublishing'))`
    (`:127`) antes de devolver `total` (`:128`). O `recordPiece` roda no laço
    do store (`activity-store.cjs:522-529`) entre passes do `commitPiece`,
    fora da trava de mutação; o passe que só calcula `recordInputs` não grava
    nada (`:494`).
  - `activity-host.cjs:130`: depois de `await store.publish(...)` (`:124-129`)
    e antes de `runtime.remember` (`:131`) e do `emit` (`:132-133`):
    `if(!scopeIsCurrent(captured)) throw Error(message('err.activity.sessionChangedPublishing'))`.
    Nesse ponto o store já gravou item/documento/estado; a atividade não é
    emitida nem devolvida.
- A ponte ainda tem uma terceira checagem depois do host: se o token da
  concessão mudou, recusa a resposta HTTP 409 com a mesma chave
  (`activity-bridge.cjs:323-326`).
- Chave: `err.activity.sessionChangedPublishing`.
  - pt-BR (`pt-BR.json:662`): `A sessão mudou durante a publicação.`
  - en (`en.json:662`): `The session changed while publishing.`

### `err.activity.documentInvalid` — `desk/activity-host.cjs:131`

- `if(!runtime.remember(item,resolved))throw Error(message('err.activity.documentInvalid',{id:item.id,version:item.version}))`
  (`activity-host.cjs:131`), depois do store (`:130`) e antes do `emit`
  (`:133`); o mesmo acontece no `read` (`:172`).
- `runtime.remember` (`desk/activity-runtime.cjs:49-66`) valida `item.id`
  string (`:50`), `version` inteira ≥ 1 (`:51-52`), `normalizeSpec(spec)`
  (catch → `null`, `:53-58`), compara `item.hash` com `specHash(normalized)`
  (`:59-60`), registra em memória por `id@version` (máx. 200, `:61-64`) e
  devolve `{id,version,hash}`; qualquer falha devolve `null`.
- Chave: `err.activity.documentInvalid`.
  - pt-BR (`pt-BR.json:645`): `O documento da atividade {id} (versão {version}) não pôde ser aberto.`
  - en (`en.json:645`): `The document for activity {id} (version {version}) could not be opened.`

### Revisão de peça (`recordPiece`) — o que grava, arquivo e quem chama

- `activity-host.cjs:121-124`: `activityId`/`previaId` saem do spec resolvido
  (`resolved`); `revisionTarget` (`:75-85`) consulta `store.list(captured)`:
  - com `activityId`: pega o item de maior versão com `item.id===activityId`;
    se o `toolCallId` dele começa com `previa:` (`previewIdOfCall`, `:68-69`),
    devolve `{activityId, previaId: derivado, toolCallId: previa:<derivado>}`;
    senão `{activityId}`;
  - sem `activityId` e com `previaId`: acha o item publicado com
    `toolCallId===previa:<previaId>` e devolve
    `{activityId: publicado.id, previaId, toolCallId: previa:<previaId>}`;
    senão `{}`.
  - `store.publish` recebe `activityId: target.activityId||''`,
    `toolCallId: target.toolCallId||caller.toolCallId`,
    `callRef: caller.callRef||''`, `heights: measured.heights`,
    `recordPiece` (`:125-128`) e `commitPiece` (`:129`); o resultado ganha
    `previaId` quando há `target.previaId` (`:132`).
- `store.publish` (`activity-store.cjs:452-529`), layout em `:5-10`:
  - valida/normaliza `spec` (`:453`) e `heights` (`:454`), `hash=specHash(clean)`
    (`:455`), corta `toolCallId` em 160 e `callRef` em 64 (`:456-457`);
    `total=400` inicial (`:459`).
  - dentro da trava (`:460-521`): dedupe idempotente por `(toolCallId|callRef)+hash`
    devolve o mesmo item `reused:true` (`:465-469`) — antes da revisão;
  - revisão (`:471-503`): `activityId` inválido → `BAD_INPUT` campo
    `activityId` (`:472`); sem item com o id na conversa → `MISSING`
    `err.activity.reviewMissing` (`:473`, pt-BR `atividade de revisão não encontrada nesta sessão.`
    `pt-BR.json:658` / en `review activity not found in this session.`
    `en.json:658`); teto de 200 itens → `LIMIT` `err.activity.limitReview`
    (`:475`, `pt-BR.json:648`/`en.json:648`); `version=max(versões)+1`
    (`:476`); item novo (`:477-483`): `{id: activityId, version, hash,
    conversationId, generation, toolCallId, callRef, kind:'activity', title,
    objective, createdAt, bytes, katex, ...(kind?view), ...(heights)}`.
    Se `clean.peca` (`:484-498`): lê a peça da versão anterior
    (`:485-486`); sem peça anterior → `BAD_INPUT` `pecaId` esperado
    `id de peça` (`:487`; `err.activity.field`, `pt-BR.json:646`/`en.json:646`);
    carrega `pieceCallId: previous.pieceCallId || previous.toolCallId` quando
    `recordPiece || previous.pieceCallId` (`:488`); lê `state.json` pela chave
    `id@v@hash` (`:489-490`, `:401-402`); se há `prior.state.values`,
    `carried=revisedPieceState(prior.state, old, clean.peca, total)`
    (`:492`, função em `:242-255` → `quadro.revisePiece` mantém o passo em
    `min(passo, total-1)` e só as entradas cujos nomes a peça nova declara;
    kit diferente zera passo/entradas): se `recordPiece` e as entradas
    filtradas diferem de `recorded`, devolve `{recordInputs: entradas}` sem
    gravar nada (`:494`); senão grava `state.json` com a chave nova
    `id@version@hash`, `state: normalizeState(carried)` e `updatedAt` da
    versão anterior (`:495-496`, `:254`); grava
    `docs/<id>-v<version>.json` `{schema:1, hash, spec: clean}` (`:9`, `:400`,
    `:499`); empurra o item no índice e grava `index.json` (`:500-501`);
    devolve `{...item, reused:false, revision:true}` (`:502`).
  - primeira publicação (`:504-520`): teto `limitActivities` (`:504`), id
    `act-<hex>` (`:505-508`), item `:509-516` com `pieceCallId: cleanToolCall`
    só se `clean.peca && recordPiece` (`:515`); documento `:517`, índice
    `:518-519`, `{...item, reused:false, revision:false}` (`:520`).
  - laço (`:522-529`): sem `recordPiece` faz `write()` direto; com
    `recordPiece`: `while(true){ const result=await commitPiece(write);
    if(!result.recordInputs) return result;
    total=await recordPiece(result.recordInputs);
    recorded=JSON.stringify(result.recordInputs); }` (`:524-529`). No host,
    `commitPiece` é `mutate('activity-publish', async()=>{guard();return write();})`
    (`activity-host.cjs:129`): cada passe espera/entra na mutação e roda a
    guarda; entre passes a trava é liberada (o aluno pode salvar estado, que
    é relido no passe seguinte; teste fiel `mesa-activity-host.test.mjs:38-58`).
- Quem chama (chamador visível ao usuário):
  - tutor `criar_peca` com `pecaId`: `mesa-peca/guide.mjs:14,24,73` manda
    revisar com `pecaId`; `activity-piece.cjs:16-26` transforma `pecaId` em
    `activityId`; `activity-bridge.cjs:320-322` publica `{...spec,activityId}`;
    o tutor `criar_atividade` com `activityId`/`previaId` segue o mesmo
    caminho (`mesa-activity/guide.mjs:33,41,64-65,93,147-150`;
    `activity-bridge.cjs:438,476`). A revisão é visível: o quadro/peça é
    trocado no lugar (`piecePublishedText` em `mesa-peca/guide.mjs:73` e
    `activity.mjs/guide.mjs:148` dizem ao tutor para revisar com `pecaId`/
    `activityId`).
  - “Abrir no quadro” da matéria: `quadro-open-host.cjs:134-139`
    `publishCopy` chama `store.publish` com `activityId: found?found.copy.id:''`,
    `heights: source.item.heights` e
    `recordPiece: entradas => checkPiece(source.spec, entradas).catch(()=>1)`;
    o host é acionado por `quadro-open-from-course` (`:159-180`), visível ao
    aluno ao clicar na peça da matéria.
- Prévia com id sintético: `publishPreview` (`activity-host.cjs:141-148`)
  publica com `toolCallId: previa:<previaId>` (`:147`) e
  `publishPreviewResult` (`:152-166`) com `previa:<previaId>` (`:161`),
  preservando `previaId` no resultado (`:132`).

## O que mudou no porte

- **`casca-real/peca-shim.mjs`**:
  - `:74-91` `revisarEstadoPeca(estado, pecaAnterior, pecaNova, total)` —
    porta de `revisedPieceState` (`activity-store.cjs:242-255`) e do
    `revisePiece` do núcleo: passo limitado a `total-1` (negativo/kit diferente
    → 0), entradas filtradas pelos nomes da peça nova (texto ≤ 512), saída
    `{values:{passo, entradas}}` sem `attempt`.
- **`casca-real/cartao-atividades-shim.mjs`**:
  - `:232-261` `TEXTOS_ATIVIDADE` pt-BR/en com os textos exatos do catálogo
    fiel para `callerMissing`, `sessionChangedPublishing`, `documentInvalid`,
    `reviewMissing`, `limitReview`, `field` e `bridge.badRevision`.
  - `:636-670` `previaIdDaChamada` (`activity-host.cjs:69`), `alvoDaRevisao`
    (`:75-85`) sobre os itens da conversa, e `lembrarDocumentoAtividade`
    (`activity-runtime.cjs:49-66`): valida id/versão/spec normalizada e hash;
    pode ser trocado por `deps.lembrarDocumento` (equivalente ao `runtime`
    injetável da fiel).
  - `:690-856` `publicarAtividade` reescrito como `publish` fiel reusando
    `escopoVigentePara`/`sessaoMudou`, `inspecionarPublicacao` e o
    `mutacaoDeAtividade` já portados, sem duplicar: `checkPiece` sob escopo
    (`:735-740`), `inspect` sob escopo (`:741`), `guard()` com escopo e depois
    `callerMissing` (`:714-721`), `recordPiece` com `checkPiece(spec, entradas)`
    engolindo erro em `1` e rechecando o escopo (`sessionChangedPublishing`,
    `:743-751`), laço de passes com `mutacaoDeAtividade('activity-publish',
    async()=>{ const escopo=await guarda(); return escrever(escopo); })`
    (`:823-834`), escrita com revisão (mesmo id, versão +1, `hash` novo,
    `pieceCallId` carregado, `toolCallId` do alvo/caller, `heights`, estado
    revisado em `activities.json` sob `id@version@hash` com `updatedAt`
    anterior sem `attempt`, documento novo via `casca_atividade_doc_gravar`)
    ou primeira publicação (`:774-816`), pós-store
    `sessionChangedPublishing` (`:844-846`), remember equivalente
    `documentInvalid` (`:848-850`), `previaId` no resultado (`:855`) e `emit`
    (`:856`).
  - `:861-871` `activityPublishPreview` sintetiza `toolCallId:
    previa:<previaId>` quando o canal do renderer manda só `previaId`
    (`activity-host.cjs:147`) e mantém `toolCallId` explícito quando vem de
    teste/ponte.
  - `:915-993` `publicarCopiaAtividade` porta `publishCopy`
    (`quadro-open-host.cjs:134-139`): aceita `heights`, revisa com
    `recordPiece` (`deps.checkPiece(spec, entradas).catch(()=>1)`), carrega
    `pieceCallId` só quando há peça (`activity-store.cjs:488`), grava estado
    revisado/`heights`/documento e usa `reviewMissing`/`field` do catálogo;
    sem `onActivity`, como o store direto.
- **`casca-real/shim-boot.mjs`**:
  - `:3332-3427` livro de chamadas de atividade do tutor
    (`opencode-activity-calls.cjs:33-71`): `observarChamadaAtividadeSse`
    escuta `session.tool.called` para `criar_atividade`/`criar_peca`,
    `hashParamsAtividade` porta `pickPayload`/`previewHashFields`
    (`activity-bridge.cjs:116-122,155-183`), `hashParamsPeca` reusa
    `montarPayloadPeca`, e `identificarChamadaAtividade` reivindica o id do
    SSE ou cai em `opencode-mcp:<uuid>` depois de 3000 ms (`:3355-3366`).
  - `:3520-3525` `activity-preview` limpo publica `{...spec, previaId}` com
    `toolCallId: previa:<previaId>` (`publishPreviewResult`,
    `activity-host.cjs:152-166`).
  - `:3530-3556` `activity-publish` resolve a chamada do MCP, leva
    `activityId`/`previaId` do plano ao spec e devolve `previaId` do
    resultado (`activity-bridge.cjs:336`).
  - `:3557-3576` `piece-publish` resolve a chamada pelo `payload.paramsHash`
    (reivindicando o id do SSE quando `toolCallId` vem vazio) e passa
    `activityId` de `pecaId` no spec.
  - `:4130-4138` `verificarPecaExecutor12(definicao, entradas = {})` leva as
    entradas da revisão a `inspecionarPecaExecutor12`; `:4266` `checkPiece`
    do cartão passa `(spec, entradas)`.
- **`casca-real/apoio-shim.mjs`**: `:1086,1090,1107-1108`
  `criarTransporteTutor` aceita `aoQuadroSse` e entrega cada quadro
  `casca-tutor-sse` ao observador antes do tradutor/rota lateral.
- **`casca-real/quadro-abrir-shim.mjs`**: `:220` `publicarCopia` passa
  `heights: fonte.item.heights` (`quadro-open-host.cjs:138`).
- **`casca.html`**: regenerado 2× pelo gerador oficial (saídas nos gates).

## Testes

- **Novos**:
  - `tests/casca-peca-guarda-revisao-fiel.test.mjs` (9 testes, 482 linhas):
    `callerMissing` depois do escopo e antes da mutação/gravação nos dois
    idiomas; `publishPreview` com `previa:…` e revisão por
    `previaId`/`activityId`; revisão grava item/documento/estado revisado
    (passo limitado, entradas filtradas, `pieceCallId`, `updatedAt`, sem
    `attempt`); `recordPiece` engole erro das entradas do aluno (=1 → passo 0);
    `recordPiece` libera a mutação entre passes e relê o estado salvo pelo
    aluno; recusa de revisão ausente/peça sobre atividade comum/`activityId`
    inválido (pt/en); pós-store escopo mudado → `sessionChangedPublishing` sem
    emitir (pt/en); `recordPiece` escopo mudado → `sessionChangedPublishing`
    sem gravar v2; `documentInvalid` com id/versão (pt/en).
  - `tests/casca-peca-revisao-copia-fiel.test.mjs` (1 teste, 88 linhas):
    `publicarCopiaAtividade` revisa a peça com `recordPiece`, estado revisado,
    `pieceCallId`, `heights`, documento v2 e preserva v1/estado anterior.
  - `tests/casca-peca-guarda-revisao-fiel-shim.test.mjs` (1 teste, 178 linhas):
    shim-boot real em Node com invoke/medidor/impressora falsos e quadro
    `session.tool.called` do SSE: prévia limpa em `previa:prv-fake-shim`;
    `piece-publish` sem `toolCallId` reivindica `call-sse-1` pelo hash;
    `pecaId` revisa o mesmo item com `pieceCallId` carregado, estado filtrado
    (passo 4 → 1 com total 2), documento v2; `pecaId` inexistente →
    `reviewMissing`; `activity-publish` com `activityId` revisa id/versão.
- **Teste existente alterado**: `tests/casca-b11-fatia12.test.mjs:146-150`
  ganhou `toolCallId: payload.toolCallId || 'tc-fatia12'` na chamada de
  `activityPublishPreview` (nenhuma asserção mudou). Motivo fiel:
  `desk/activity-host.cjs:114` (`guard()` recusa `toolCallId` vazio com
  `err.activity.callerMissing`) e `desk/activity-bridge.cjs:320-322` (a
  identidade da chamada vem do `toolCallId`/`callRef`).
- **Vermelho** (17/12 10:32 BRT): `peca-guarda-revisao-fiel-vermelho.log`
  (fábrica, antes de separar o teste de cópia em arquivo próprio): exit 1,
  `tests 10`, `pass 0`, `fail 10`, `skipped 0`, `duration_ms 3297.055`;
  `peca-guarda-revisao-fiel-shim-vermelho.log`: exit 1, `tests 1`, `pass 0`,
  `fail 1` (`item.toolCallId` era `''` em vez de `previa:prv-fake-shim`).
- **Verde** (17/12 10:50 BRT): `peca-guarda-revisao-fiel-verde.log` (fábrica +
  cópia): exit 0, `tests 10`, `pass 10`, `fail 0`, `skipped 0`,
  `duration_ms 1695.462583`; `peca-guarda-revisao-fiel-shim-verde.log`:
  exit 0, `tests 1`, `pass 1`, `fail 0`, `skipped 0`, `duration_ms
  24295.982541`.

## Gates

- **`npm test` inteiro em bash** (`peca-guarda-revisao-fiel-npm-test.log`,
  17/12 10:50): exit 0; `ℹ tests 1121`, `ℹ suites 9`, `ℹ pass 1118`,
  `ℹ fail 0`, `ℹ cancelled 0`, `ℹ skipped 3`, `ℹ todo 0`, `duration_ms
  76982.878625` (1110 anteriores + 11 novos).
- **`npm run check`** (`peca-guarda-revisao-fiel-check.log`): exit 0;
  `check: sintaxe ok em 421 arquivos.` (418 anteriores + 3 testes novos).
- **`npm run verify:fidelidade`** (`peca-guarda-revisao-fiel-fidelidade.log`):
  exit 0; `verify:fidelidade: ok — 673 arquivos conferem com desk/src v1.5.3
  (nenhum byte divergiu).`
- **Gerador 2×** (`peca-guarda-revisao-fiel-gerador1.log` e `…-gerador2.log`):
  1ª `gerar-shim-casca: CSP sha256-d5JTvzdk3KBpTkozsf+QUXJxDoj4zwK07tVvGHQMYAQ=
  -> sha256-/5nVfxm/smRR9a9HmtVOiHgGgyrqItc/qvhDOaJ8RDI= (3 ocorrências)`;
  2ª `gerar-shim-casca: shim inalterado
  (sha256-/5nVfxm/smRR9a9HmtVOiHgGgyrqItc/qvhDOaJ8RDI=)`. `casca.html`
  `sha256 0eff02f217a186f378e5d6d1e33655fe93b753b04c8b29d613cd521d9c0b766c`;
  bloco embutido conferido com `node -e "new Function(...)"` (1.792.619 bytes).
- **`git diff --check`**: exit 0.

## Lacunas / observações

- **Sem app/fiel/build/WebKit real por regra**: a prova é o shim real em Node
  com invoke/medidor/impressora/SSE falsos e a fábrica do cartão; o claim do
  `session.tool.called` foi exercitado com o quadro sintético no formato do
  tradutor (`data.input`), incluindo o caminho reivindicado; o fallback de
  3000 ms (`opencode-mcp:<uuid>`) não foi esperado em teste (só exercitado
  como caminho de código; no vermelho o teste antigo o viu). O livro de
  chamadas do porte é único por boot e limitado a 64 entradas consumidas uma
  vez; a fiel cria um livro por conversa e o esquece na troca
  (`opencode-tutor-host.cjs:259-280`) — em teoria duas conversas com o mesmo
  conteúdo poderiam casar um id já observado antes de consumido.
- **`hashParamsAtividade`**: o porte não tem `activity-bridge.cjs`; o hash do
  `pickPayload`/`previewHashFields` foi portado em `shim-boot.mjs:3375-3398`
  (`normalizarSpecAtividade` + `sha256HexTexto`), reusando `montarPayloadPeca`
  para peças. `previaId` não é validado pelo padrão `prv-…` da fiel (as
  prévias semeadas do porte usam `previa-b7-1` e o medidor gera id próprio).
- **`documentInvalid`**: o porte não tem o registro em memória do
  `activity-runtime.cjs` (o documento é gravado por `casca_atividade_doc_gravar`
  e servido pelo protocolo Rust `mesa-activity://`); o equivalente é
  `lembrarDocumentoAtividade` (valida id/versão/spec/hash como `:49-66`) com
  costura `deps.lembrarDocumento` para o teste de recusa. A falha real de
  gravação do documento continua rejeitando antes do store (invoke), e o
  `activityRead` ainda usa a mensagem própria “não encontrado” para item sem
  `spec` em vez de `documentInvalid`.
- **Arquivos da revisão no porte**: o store do porte guarda itens+estados em
  `activities.json` (não o diretório `activities/<hash>/{index.json,docs,state.json}`
  da fiel); a revisão grava o item novo em `activities.json` sob o mesmo id e
  versão +1, o estado revisado sob `id@version@hash` no mesmo arquivo e o
  documento de renderização em `activity-docs/<id>-v<versao>.html` pelo comando
  Rust. `publicarCopiaAtividade` não valida o formato de `activityId` como o
  store fiel (`:472`); o `quadro-abrir-shim` sempre manda id de item existente.
- **`callerMissing` no caminho MCP**: `mesa-mcp.mjs` continua mandando
  `toolCallId: ''` e `callRef: opencode-…`; a resolução para um `toolCallId`
  não vazio ficou no executor (`identificarChamadaAtividade`), como
  `identifyCaller` da fiel; chamadas diretas a `publicarAtividadeDaPonte` sem
  `toolCallId` (e `activityPublishPreview` de spec direto sem `previaId`)
  recusam com `callerMissing`.
- **Rust**: não mudou; `cargo test` não rodado; nenhum cache/target apagado.

## Progresso datado

- 17/12/2026 10:20 BRT — regras, skills, fiel e porte lidos; worktree
  conferida limpa em `aad0b2e2`.
- 17/12/2026 10:32 BRT — 11 testes comportamentais escritos; vermelho real
  0/10 na fábrica e 0/1 no shim.
- 17/12/2026 10:44 BRT — guarda `callerMissing`, pós-store
  `sessionChangedPublishing`/`documentInvalid`, revisão de peça/estado/cópia,
  prévia `previa:…`, identidade SSE do executor e entradas do `checkPiece`
  portados; verde 10/10 + 1/1.
- 17/12/2026 10:46 BRT — teste existente `casca-b11-fatia12` ajustado (só
  preparação, `toolCallId` explícito); relacionados verdes.
- 17/12/2026 10:47 BRT — `casca.html` regenerado 2× (2ª inalterada).
- 17/12/2026 10:50 BRT — `npm test` 1121/1118/0/3; `check` 421;
  `verify:fidelidade` 673; relatório e commit local sem push.
