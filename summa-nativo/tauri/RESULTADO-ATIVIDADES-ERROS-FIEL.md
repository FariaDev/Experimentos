# Resultado — atividades-erros-fiel (18/12/2026)

Worktree `/Volumes/Hd 1tb/summa-slices/tutor-blocos`, branch
`t3/atividades-erros-fiel` criada de `origin/t3/ggb-bloco-6` (`9cc6d60d`).
Sem subagentes, sem `git stash`, sem `git fetch` pendente ao final (branch base
conferida antes dos gates finais: não andou), sem trailer `Co-Authored-By`, sem
`npm install`, sem app/fiel rodando, sem captura, sem dados reais, sem
`casca-real/src` editado. Rust não foi alterado. Logs em
`/private/var/folders/fm/lz1skly97bd4xw55p7hr9ytr0000gn/T/opencode/`.

## 1. Defeito 1 — erros de campo como `ActivityStoreError` da 1.5.3

- `textoSpec`, `normalizarSpecAtividade` e `validarEstadoAtividade` agora
  lançam erro com `name = 'ActivityStoreError'`, `code` (`BAD_SPEC`,
  `BAD_INPUT`, `TOO_BIG`) e `details = null`, com `descreverRecebido`
  equivalente ao `describeReceived` fiel e `string(0|1..N)`:
  - `textoSpec`: `BAD_SPEC` + `err.activity.field`
    (`desk/activity-store.cjs:74,77-82,116-125`).
  - `normalizarSpecAtividade`: `BAD_SPEC` para spec/campo não conforme
    (`desk/activity-store.cjs:116-125`), `BAD_SPEC` + `specEmpty` quando html
    e js vêm vazios e não há peça (`:133-135`), `TOO_BIG` + `specTooBig` acima
    de 64 KiB UTF-8 somados (`:136-138`).
  - `validarEstadoAtividade`: `BAD_INPUT` + `err.activity.field` (`expected:
    'object'` / `'JSON object'`) para estado inválido/não serializável
    (`desk/activity-store.cjs:208-216`); `TOO_BIG` + `stateTooBig` para
    envelope > 21504 (`:217-220`); `TOO_BIG` + `partTooBig` para `values`
    > 16384 e `attempt` > 4096 (`:221-234`).
  - `peca-shim.mjs`: `normalizarPeca`/`textoPeca` usam `BAD_SPEC` +
    `err.activity.field` nos dois idiomas (`desk/activity-store.cjs:59-66,
    74,77-112`), e os picks usam `BAD_INPUT` com `invalidValue` fiel
    (`desk/activity-piece.cjs:16-62`; `desk/src/error-detail.mjs:64-66`).
  - Textos exatos dos catálogos pt-BR/en:
    `desk/src/locales/pt-BR.json:646,650,660-667` e
    `desk/src/locales/en.json:646,650,660-667`.
- Idioma: as funções exportadas aceitam idioma opcional (padrão pt-BR) e a
  fábrica (`deps.idiomaAtividade`) e `criarMetodosPeca({idioma})` injetam o
  idioma atual em todas as chamadas.
- Testes novos: `tests/casca-atividades-erros-fiel.test.mjs` — um teste por
  código (`BAD_SPEC`, `BAD_INPUT`, `TOO_BIG`) em pt-BR e en com a mensagem
  exata da 1.5.3 (inclui título inválido, `specEmpty`, peça inválida,
  `state` null/BigInt, `specTooBig`, `stateTooBig`, `partTooBig` de `values` e
  `attempt`).

## 2. Defeito 2 — `requireScope` nos canais do renderer

### Quem chama os três canais no renderer (`casca-real/src`, só leitura)

- `activityRead`: **um** chamador, `casca-real/src/activity.mjs:265`
  (`desk.activityRead({id, version, scopeRef: chosen.scopeRef})`).
  - `chosen` vem de evento publicado (`scopeRef` de `event.activity.scopeRef`
    ou `event.scope.scopeRef`, `:226`), de `activityList` (que devolve o
    `scopeRef` atual, `cartao-atividades-shim.mjs:1008-1015`), ou de `item`; se
    ainda faltar, `:231` preenche com `host.scope.scopeRef`. `host.scope` vem
    de `refreshScope` (`activity.mjs:98-120`), que consulta `desk.activityScope`;
    eventos de escopo trocado são filtrados em `:314-328`. Logo manda o
    `scopeRef` atual (ou um antigo que o host recusa de propósito).
- `activityStateGet`: **um** chamador, `casca-real/src/activity.mjs:283`
  (`scopeRef: resolvedItem.scopeRef`). `resolvedItem` é
  `{...chosen, ...read.item, scopeRef: read.item.scopeRef || chosen.scopeRef}` (`:273`);
  `read.item.scopeRef` é o `scopeRef` atual devolvido pelo `activityRead`
  (`cartao-atividades-shim.mjs:1026-1029`). Logo manda o atual.
- `activityStateSave`: **um** chamador,
  `casca-real/src/activity-frame.mjs:107-113`
  (`scopeRef: ctl.scopeRef`). `ctl.scopeRef = item.scopeRef || ''` em
  `casca-real/src/activity-card-dom.mjs:149`; `item` é o `resolvedItem`/`chosen`
  de `hydrateSlot` (`activity.mjs:292,294`), com o `scopeRef` atual de
  `activityRead`/evento/lista (como acima). Logo manda o atual; se o card
  guardou um `scopeRef` de escopo que mudou, o host recusa de propósito.
- Não há outro chamador dos três em `casca-real/src` (grep só acha esses).
- Ajuste de fiação fora do renderer: `casca-real/shim-boot.mjs:3970-3971`
  (`piece-inspect` por id) passou a capturar o escopo e mandar `scopeRef` no
  `activityRead` interno.

### Correção

- Novo `requireScopeAtividade` (`cartao:976-988`), equivalente a
  `desk/activity-host.cjs:49-52`: recusa `payload` ausente, `scopeRef` não
  string ou diferente do atual, e sessão em navegação/encerramento, com
  `err.activity.sessionChangedReopen` nos dois idiomas
  (`desk/src/locales/pt-BR.json:663` / `en.json:663`).
- `activityRead` (`cartao:1017-1030`) e `activityStateGet`
  (`cartao:1079-1104`) chamam `requireScopeAtividade` antes de ler.
- `activityStateSave` (`cartao:1106-1133`) chama `requireScopeAtividade` antes
  da mutação; dentro da exclusão revalida o escopo e recusa com
  `err.activity.sessionChangedNotSaved` (`desk/activity-host.cjs:176-181`).
- `activityPublishPreview` (`cartao:1352-1364`) também passou a usar o mesmo
  helper (mesmo `requireScope` de `desk/activity-host.cjs:141-148`).
- Testes novos no mesmo arquivo: um teste por canal
  (`activityRead`, `activityStateGet`, `activityStateSave`) cobrindo
  `scopeRef` ausente, velho e atual nos dois idiomas; ausente/velho recusam
  com a mensagem exata e não gravam estado; atual lê/grava normalmente.

### Testes existentes atualizados (lista completa)

1. `tests/casca-b11-fatia12.test.mjs:87-90` — fixava o texto errado do pick de
   peça (`pecaId recebeu "xyz"`); trocado pelo `BAD_INPUT` + `invalidValue`
   fiel (`pecaId inválido: recebido "xyz"; esperado act-[a-z0-9-]{3,64}`,
   `desk/activity-piece.cjs:16-20`).
2. `tests/casca-b11-fatia12.test.mjs:164` — chamada existente de
   `activityRead` sem `scopeRef`; adaptada ao contrato novo (`scopeRef` do
   escopo já capturado no teste).
3. `tests/casca-leitor-conversas.test.mjs:337-340` — chamadas existentes de
   `activityRead`/`activityStateGet` sem `scopeRef`; adaptadas para capturar
   `desk.activityScope()` e mandar o `scopeRef` atual.

Nenhum outro teste existente foi alterado; os textos pt-BR que já batiam com
a 1.5.3 (ex.: `casca-atividades-loja-fiel.test.mjs:251` e `:517`) ficaram
intactos.

## 3. Comparação dos arquivos inteiros com a 1.5.3 (outras diferenças, NÃO corrigidas)

Linhas do porte são as pós-correção. Referências só leitura em
`~/Developer/summa` `v1.5.3`.

### `cartao-atividades-shim.mjs` × `activity-store.cjs` / `activity-host.cjs`

1. **Escopo persistente/random UUID × hash determinístico**:
   `activity-host.cjs:36,40-45,53,168` guarda `scope`/`scopeRef` e gera
   `crypto.randomUUID()` em `current()` quando ausente/não vigente, com
   `invalidate()` limpando ambos; `boot-host.mts:261` valida `courseId`,
   `conversationId`, `freeSessionId` (na Livre), `generation`, `!quitting`,
   `!navInFlight`. O porte (`cartao:952-965`) calcula
   `scopeRef = sha256(identidade).slice(0,40)` com `generation = 1` fixo e,
   fora da Livre, identidade só com `conversationId + generation` (não inclui
   `courseId`); não há `invalidate`, `current()` nem estado persistente
   (`cartao:990-997,970-974`). Um `scopeRef` antigo pode voltar a valer ao
   voltar para a mesma conversa/geração, e troca de curso com mesma conversa
   não muda o hash.
2. **Mensagens de escopo de `activityScope`/`activityList`**:
   `activity-host.cjs:40-45,167` lança `err.session.changed` via catálogo;
   porte lança texto fixo pt-BR `'A sessão mudou.'` em `cartao:990-997,1008-1015`.
3. **Fusão com atividades legadas**: 1.5.3 lista/lê só a loja em disco
   (`activity-store.cjs:427-446`; `activity-host.cjs:167-174`). O porte funde
   `lerAtividadesLegadas` em list/read/stateGet/revisionTarget
   (`cartao:847-941,912-934,1008-1029,1079-1103,1300`), com `scopeRef: ''`
   nos itens legados (`cartao:887`).
4. **Sem `dirCache`**: 1.5.3 cacheia diretório por identidade
   (`activity-store.cjs:313,365-390`); o porte relê o índice a cada operação
   (`cartao:657-677`).
5. **Runtime do store não validado e resolução de caminho própria**:
   1.5.3 exige `runtime` string absoluto e lança `BAD_INPUT`/`invalidValue`
   (`activity-store.cjs:309-310`) e usa `path.resolve` (`:173-182`); o porte
   aceita `diretorioCasca` vazio e usa `resolverCaminhoAtividade` manual
   (`cartao:558-592`).
6. **Sem `stateOverlay`**: 1.5.3 mantém overlay em memória no `stateGet`/
   `stateSave`, teto 512 e remoção em falha de escrita
   (`activity-store.cjs:314-317,538-539,557-564`); o porte lê/grava só o
   arquivo via comandos (`cartao:1079-1103,1106-1132`).
7. **Forma do estado lido**: 1.5.3 devolve `entry.state`/`entry.updatedAt`
   crus (`activity-store.cjs:540-542`); o porte usa `estadoDeItemArquivo`
   (`cartao:733-740`), trocando estado não-objeto por `null`, `updatedAt`
   não finito por 0 e clonando com `structuredClone`; no legado aplica
   `itemLeve` (`cartao:1102`).
8. **`stateSave` ignora `updatedAt` do chamador**: 1.5.3 aceita
   `updatedAt = Date.now()` e usa `Number(updatedAt) || Date.now()`
   (`activity-store.cjs:546,555`); o host não passa (`activity-host.cjs:180`);
   o porte sempre carimba com `agora()` (`cartao:1123-1130`).
9. **`publish` normaliza antes da guarda/medição/mutação**: 1.5.3 resolve
   prévia, chama `checkPiece`/`inspect`, `guard()`, `current()`, alvo de
   revisão e só então `store.publish` normaliza o spec
   (`activity-host.cjs:105-129`; `activity-store.cjs:453`). O porte normaliza
   spec e valida `activityId` no começo de `publicarAtividade`
   (`cartao:1232-1286`), antes da guarda e da mutação; em navegação um spec
   inválido pode falhar antes do erro de escopo/busy.
10. **Alvo de revisão usa lista com legado**: 1.5.3 usa `store.list(captured)`
    (`activity-host.cjs:75-85,123`); porte usa
    `itensDaConversaAtividade` (`cartao:1300`), que inclui legado.
11. **Interface do publish e item do evento**: 1.5.3 recebe
    `(captured, spec, caller)` e emite `{...scoped(item), ...}`
    (`activity-host.cjs:105,132-133`); porte recebe `entrada` plano com
    `scopeRef` e monta `itemLeve(item)` com fallback de título/objetivo
    (`cartao:999-1006,1232,1324-1334`).
12. **`runtime.remember` não guarda o documento**: 1.5.3 registra spec
    normalizado e documento no registro em memória (`activity-runtime.cjs:49-66`;
    `activity-host.cjs:131`); o porte só valida id/versão/hash
    (`cartao:1193-1206`) e grava HTML por comando Rust (`cartao:1210-1216`).
13. **`publishPreview` valida padrão de `previaId`**: 1.5.3 só exige
    `previaId` string (senão `''`) e rascunho ausente vira `previewMissing`
    com `describeReceived` (`activity-host.cjs:141-148`); o porte chama
    `validarPreviaIdAtividade`, que lança `err.activity.previewIdInvalid` para
    `previaId` malformado (`cartao:547-553,1352-1364`).
14. **`publishPreviewResult` com assinatura/retorno diferentes**: 1.5.3 recebe
    `(captured, result)`, confere console errors e devolve
    `{...previewed, activity:{...}}` ou `{...previewed, publishError}`
    (`activity-host.cjs:152-166`); o porte recebe `{previaId, scopeRef}`
    (`publicarResultadoPreviaAtividade`) e devolve o item/atividade direto ou
    `null`, com o chamador fazendo o envelope (`cartao:1369-1376`).
15. **Ordem de validação id/versão × índice**: 1.5.3 carrega/localiza o
    índice antes de `requireItem` validar id/versão em `read`/`stateGet`
    (`activity-store.cjs:437-445,533-537`); o porte valida id/versão em
    `itemComIndiceAtividade` antes de carregar o índice (`cartao:697-712`),
    mudando o erro quando o índice está corrompido e o id/versão é inválido.
16. **`activityColumn` sem clamp/retorno**: 1.5.3 `setColumn` arredonda, exige
    largura 200..2000 (senão mantém a anterior, default 360) e devolve
    `{width}` (`activity-host.cjs:183-187`); o porte aceita qualquer número
    finito > 0, não limita e devolve `undefined` (`cartao:1435-1439`).
17. **`register` sem `allowSender`**: 1.5.3 registra os canais com guarda de
    remetente confiável e `err.ipc.senderDenied` (`activity-host.cjs:188-197`);
    o porte registra via `registrarReal(nome, 'B.7')`/`registrarEvento` sem
    checar remetente aqui (`cartao:1801-1811`).
18. **`viewPiece` não existe no cartão**: 1.5.3 implementa `viewPiece` com
    `pickPieceViewPayload`, `store.list`/`read`, checagem de entradas
    desconhecidas (`BAD_INPUT` `invalidValue`) e `inspectPiece`
    (`activity-host.cjs:198-214`). No porte o caminho `piece-inspect` fica em
    `casca-real/shim-boot.mjs:3955-3978`, usa `montarPayloadVerPeca` e lança
    `Error` simples com `Atividade: pecaId recebeu ...; esperado id de peça
    publicada.` (`shim-boot.mjs:3968,3974`) em vez de
    `ActivityStoreError('MISSING', invalidValue('pecaId', ...))`; não valida
    entradas desconhecidas contra a peça declarada.
19. **`invalidate`/`columnWidth()` ausentes no retorno**: 1.5.3 expõe
    `invalidate` e `columnWidth:()=>columnWidth` (`activity-host.cjs:215`); o
    objeto retornado pelo porte (`cartao:1780-1824`) não os expõe.
20. **Mensagem marcada × texto já renderizado**: 1.5.3 lança
    `Error(message('chave', ...))` (marcador U+E000) e o preload/renderer
    traduz; o porte guarda strings já localizadas nos catálogos inline
    (`cartao:109-186,1144-1165`), inclusive `inspecionarPublicacao` com
    `chaveCatalogo` próprio (`cartao:1152-1163`).
21. **Revisão de estado por implementação manual**: 1.5.3 usa
    `quadro.revisePiece` (`activity-store.cjs:242-255`); o porte usa
    `revisarEstadoPeca` (`peca-shim.mjs:94-109`) — ver item de peça abaixo.
22. **Detalhes de `publicarNaLojaAtividade`**:
    - `bytes` fiel recalcula `canonicalSpec(clean)` (`activity-store.cjs:481,513`);
      porte usa `JSON.stringify(clean)` (`cartao:759`);
    - predecessor de revisão fiel compara `entry.version === version - 1`
      estrito e pressupõe existir (`activity-store.cjs:485-486`); porte
      compara `Number(entry.version)` e devolve `BAD_INPUT pecaId` se faltar
      (`cartao:790-796`);
    - escrita atômica fiel em fs temp+fsync+rename
      (`activity-store.cjs:267-287`) é delegada aos comandos Rust
      `casca_atividade_loja_*` (`cartao:639-650`, `atividade_loja.rs`).

### `peca-shim.mjs` × `activity-store.cjs` / `activity-piece.cjs`

1. **`ehObjetoPeca` mais restrito que `isPlainObject`**:
   `peca-shim.mjs:72` exige protótipo `Object.prototype`/`null` (usado em
   `normalizarPeca:113,118,123` e `revisarEstadoPeca:102`); 1.5.3 usa
   `isPlainObject` simples (`activity-store.cjs:70`; `desk/src/plain-object.mts:7-8`),
   aceitando instâncias de classe em `peca`/`peca.entradas`/entradas do estado.
2. **`montarPayloadPeca` monta spec à mão em vez de `normalizeSpec`**:
   1.5.3 `pickPiecePayload` chama
   `normalizeSpec({title, objective, alternativeMarkdown, peca})`
   (`activity-piece.cjs:21`), na ordem title/objective/alternative/peca,
   com trim de title/objective (`activity-store.cjs:119-120`), teto total de
   64 KiB (`:136-138`) e erros de campo nomeados `title`/`objective`; o porte
   valida peca primeiro, usa `peca.titulo` sem trim como title/objective,
   valida `alternativeMarkdown` depois e não aplica o teto total (`peca-shim.mjs:155-170`).
   Em whitespace ou spec >64 KiB o spec/hash/erro divergem.
3. **`montarPayloadVerPeca` inline monta spec à mão**: 1.5.3 usa
   `normalizeSpec` (`activity-piece.cjs:53-55`); porte usa `normalizarPeca` e
   `textoPeca` na ordem peca→alternative, sem trim de title/objective e sem
   teto total (`peca-shim.mjs:200-207`).
4. **`revisarEstadoPeca` manual × `revisedPieceState`/`quadro.revisePiece`**:
   `peca-shim.mjs:94-109` replica a lógica com `ehObjetoPeca` (protótipo
   estrito em `valores.entradas`), comparação de kit `!==` em vez de
   `String_eq(str_in(...))` do núcleo (`activity-store.cjs:242-255`); para
   kits normais `'roteiro'` e passos inteiros seguros coincide, diverge em
   entradas com protótipo não padrão/strings exóticas.
5. **`hashOf` não exportado**: `activity-piece.cjs:8-10,64` exporta `hashOf`;
   `peca-shim.mjs` não o exporta (só usa `sha256HexTexto` internamente).
6. **Idioma global × parâmetro**: 1.5.3 usa o i18n global do main
   (`uiMsg`); as funções exportadas de `peca-shim.mjs` recebem idioma opcional
   com padrão pt-BR (`peca-shim.mjs:112,155,177`), e só as fábricas injetam o
   idioma (`:403-418`).
7. **Restante do arquivo fora das três referências**: `peca-shim.mjs:217-400`
   (documento do roteiro, `checkPiece`/`inspectPiece`, análise headless)
   corresponde a `activity-preview.cjs`/`activity-document.cjs`, não
   comparados aqui.

## 4. Prova vermelho → verde

- **Vermelho** (`atividades-erros-fiel-vermelho.log`), `node --test
  tests/casca-atividades-erros-fiel.test.mjs` antes da correção: exit 1;
  `ℹ tests 6`, `ℹ pass 0`, `ℹ fail 6`. Trechos:

```
✖ BAD_SPEC: campo inválido, spec vazio e peça inválida nos dois idiomas (activity-store.cjs:74,77-114,116-140)
✖ BAD_INPUT: estado não-objeto e estado não serializável nos dois idiomas (activity-store.cjs:74,208-216)
✖ TOO_BIG: spec, estado e partes values/attempt nos dois idiomas (activity-store.cjs:136-138,217-234)
✖ scopeRef no canal activityRead: ausente, velho e atual nos dois idiomas (activity-host.cjs:49-52,169-174)
✖ scopeRef no canal activityStateGet: ausente, velho e atual nos dois idiomas (activity-host.cjs:49-52,175)
✖ scopeRef no canal activityStateSave: ausente, velho e atual nos dois idiomas (activity-host.cjs:49-52,176-181)
ℹ tests 6
ℹ pass 0
ℹ fail 6

  AssertionError: title inválido [pt-BR]: texto exato do catálogo da 1.5.3
  + actual: 'Atividade: title recebeu 5; esperado texto de 1 a 160 caracteres.'
  - expected: 'Atividade: title recebeu 5; esperado string(1..160).'

  AssertionError: state null [pt-BR]: texto exato do catálogo da 1.5.3
  + actual: 'Atividade: state recebeu null; esperado objeto {values, attempt}.'
  - expected: 'Atividade: state recebeu null; esperado object.'

  AssertionError: spec grande [pt-BR]: classe do store fiel (activity-store.cjs:59-66)
  + actual: 'Error'
  - expected: 'ActivityStoreError'

  AssertionError: Missing expected rejection: activityRead sem scopeRef recusa [pt-BR]
  AssertionError: Missing expected rejection: activityStateGet sem scopeRef recusa [pt-BR]
  AssertionError: Missing expected rejection: activityStateSave sem scopeRef recusa [pt-BR]
```

- **Verde** (`atividades-erros-fiel-verde.log`), mesmo comando depois da
  correção: exit 0; `ℹ tests 6`, `ℹ pass 6`, `ℹ fail 0`, `ℹ cancelled 0`,
  `ℹ skipped 0`, `ℹ todo 0`, `duration_ms 191.047291`.

```
✔ BAD_SPEC: campo inválido, spec vazio e peça inválida nos dois idiomas (activity-store.cjs:74,77-114,116-140) (1.94575ms)
✔ BAD_INPUT: estado não-objeto e estado não serializável nos dois idiomas (activity-store.cjs:74,208-216) (6.902458ms)
✔ TOO_BIG: spec, estado e partes values/attempt nos dois idiomas (activity-store.cjs:136-138,217-234) (2.404958ms)
✔ scopeRef no canal activityRead: ausente, velho e atual nos dois idiomas (activity-host.cjs:49-52,169-174) (2.104667ms)
✔ scopeRef no canal activityStateGet: ausente, velho e atual nos dois idiomas (activity-host.cjs:49-52,175) (2.106041ms)
✔ scopeRef no canal activityStateSave: ausente, velho e atual nos dois idiomas (activity-host.cjs:49-52,176-181) (1.328875ms)
ℹ tests 6
ℹ pass 6
ℹ fail 0
```

## 5. Citações da 1.5.3

- `ActivityStoreError` / códigos: `desk/activity-store.cjs:59-66`.
- `fieldError`/`requireString`: `desk/activity-store.cjs:74,77-82`.
- `normalizePeca` (BAD_SPEC/err.activity.field): `desk/activity-store.cjs:88-114`.
- `normalizeSpec` (campos, `specEmpty`, `specTooBig`): `desk/activity-store.cjs:116-140`.
- `normalizeState` (`BAD_INPUT`, `stateTooBig`, `partTooBig`): `desk/activity-store.cjs:208-236`.
- `err.activity.field/specEmpty/specTooBig/stateTooBig/partTooBig/sessionChangedReopen/sessionChangedNotSaved/pieceRecording/pieceBlocked`:
  `desk/src/locales/pt-BR.json:646,650,655-656,661,663-667`;
  `desk/src/locales/en.json:646,650,655-656,661,663-667`.
- `requireScope` e canais `read`/`stateGet`/`stateSave`:
  `desk/activity-host.cjs:49-52,169-181`.
- `pickPiecePayload`/`pickPieceViewPayload`/`hashOf`:
  `desk/activity-piece.cjs:8-10,16-26,32-62`;
  `invalidValue`: `desk/src/error-detail.mjs:64-66`.

## 6. Gates

- **Gerador 2×**: 1ª `gerar-shim-casca: CSP
  sha256-Z59MMbfwo4QhowVUfNAaFn1ENHQoMlr5w1m+pO2G/SE= ->
  sha256-EOjitL1eoI2Qc2SVQyPx+2qYIGSWBUIZhT+hLv3YdL0= (3 ocorrências)`;
  2ª `gerar-shim-casca: shim inalterado
  (sha256-EOjitL1eoI2Qc2SVQyPx+2qYIGSWBUIZhT+hLv3YdL0=)`. `casca.html`
  regenerado e commitado.
- **`npm run check`** (`atividades-erros-fiel-check.log`): exit 0;
  `check: sintaxe ok em 547 arquivos.`; `guarda-sementes: ok — ...`.
- **`npm test`** (`atividades-erros-fiel-test.log`): exit 0; `ℹ tests 1582`,
  `ℹ suites 9`, `ℹ pass 1579`, `ℹ fail 0`, `ℹ cancelled 0`, `ℹ skipped 3`,
  `ℹ todo 0`, `duration_ms 65844.003958`.
- **`npm run verify:fidelidade`** (`atividades-erros-fiel-fidelidade.log`):
  exit 0; `verify:fidelidade: ok — 673 arquivos conferem com desk/src v1.5.3
  (nenhum byte divergiu).`
- **`npm run test:tear`** (`atividades-erros-fiel-tear.log`): exit 0;
  `PASS test lateral-entrega — 200/200 passed, 0 failed (2400 steps)`.
- **`git diff --check`**: exit 0.
- **Rust**: não alterado; `cargo test` não rodado.

## 7. Lacunas / observações

- Sem app, WebKit real, build ou captura por regra; a prova é o shim real em
  Node e os testes/gates acima.
- A comparação do item 3 foi feita por leitura dos três arquivos fiéis e dos
  dois shims; as diferenças listadas ficaram **sem correção** de propósito.
- O `scopeRef` do porte continua determinístico (não UUID persistente como a
  1.5.3) e a fusão com legado permanece; ambos estão relatados acima, não
  corrigidos por não fazerem parte dos dois defeitos pedidos.
- `casca.html` foi regenerado pelo script oficial; `git diff --stat` o inclui,
  e o diff do app abaixo o omite conforme a regra comum.

## 8. Diff do app (casca-real, sem casca.html)

```diff
diff --git a/summa-nativo/tauri/casca-real/cartao-atividades-shim.mjs b/summa-nativo/tauri/casca-real/cartao-atividades-shim.mjs
index caa59604..52627bc0 100644
--- a/summa-nativo/tauri/casca-real/cartao-atividades-shim.mjs
+++ b/summa-nativo/tauri/casca-real/cartao-atividades-shim.mjs
@@ -106,6 +106,85 @@ const invalidoRascunho = (campo, valor, esperado) => new Error(
   `${campo} inválido: recebido ${descreverRecebido(valor)}; esperado ${esperado}`,
 );
 
+/* Textos dos catálogos fiéis (`desk/src/locales/{pt-BR,en}.json:638-667`):
+   `err.activity.*` usados pelo cartão, pela loja e pelos canais do host. */
+const TEXTOS_ATIVIDADE = {
+  'pt-BR': {
+    naoPublicada: 'A sessão mudou; a atividade não foi publicada.',
+    pieceRecording: 'A peça retornou {received}; esperadas duas gravações idênticas de 1 a 400 passos.',
+    publishConsoleErrors: 'O quadro tem {count} erro(s) no console e não foi publicado: {first} Corrija o html/js e rode a prévia de novo.',
+    callerMissing: 'A chamada do tutor veio sem identidade: recebido {received}; esperado toolCallId não vazio.',
+    sessionChangedPublishing: 'A sessão mudou durante a publicação.',
+    sessionChangedNotSaved: 'A sessão mudou; o estado não foi salvo.',
+    sessionChangedReopen: 'A sessão mudou; reabra a atividade.',
+    documentInvalid: 'O documento da atividade {id} (versão {version}) não pôde ser aberto.',
+    reviewMissing: 'atividade de revisão não encontrada nesta sessão.',
+    limitReview: 'a sessão já tem {max} itens; não é possível publicar a revisão.',
+    limitActivities: 'a sessão já tem {max} atividades; não é possível publicar mais nesta sessão.',
+    missing: 'atividade ou versão não encontrada.',
+    stale: 'versão da atividade mudou; reabra antes de salvar.',
+    corruptFile: 'Arquivo de atividade ilegível: {name}.',
+    corruptIndex: 'O índice de atividades não confere com esta sessão.',
+    corruptState: 'O estado das atividades está ilegível.',
+    docMissing: 'O documento da atividade {id} (versão {version}) não foi encontrado.',
+    docMismatch: 'O documento da atividade {id} (versão {version}) não confere com o índice.',
+    previewConflict: 'Mande previaId sozinho ou html/css/js completos, não os dois: a prévia já carrega o conteúdo. Nada foi publicado.',
+    previewIdInvalid: 'Prévia: previaId recebeu {received}; esperado um id de prévia desta conversa (prv-…).',
+    previewMissing: 'A prévia {received} não existe mais ou é de outra conversa; envie html/css/js completos ou rode a prévia de novo.',
+    field: 'Atividade: {field} recebeu {received}; esperado {expected}.',
+    specEmpty: 'A atividade precisa de html ou js: os dois vieram vazios.',
+    specTooBig: 'A atividade tem {bytes} bytes e passa do teto de {max}.',
+    stateTooBig: 'O estado da atividade tem {bytes} bytes e passa do teto de {max}.',
+    partTooBig: '{field} do estado tem {bytes} bytes e passa do teto de {max}.',
+    badRevision: 'Atividade de revisão inválida: recebido {received}; esperado o id de uma atividade desta sessão.',
+  },
+  en: {
+    naoPublicada: 'The session changed; the activity was not published.',
+    pieceRecording: 'The piece returned {received}; expected two identical recordings with 1 to 400 steps.',
+    publishConsoleErrors: 'The board has {count} console error(s) and was not published: {first} Fix the html/js and run the preview again.',
+    callerMissing: 'The tutor call has no identity: received {received}; expected a non-empty toolCallId.',
+    sessionChangedPublishing: 'The session changed while publishing.',
+    sessionChangedNotSaved: 'The session changed; the state was not saved.',
+    sessionChangedReopen: 'The session changed; reopen the activity.',
+    documentInvalid: 'The document for activity {id} (version {version}) could not be opened.',
+    reviewMissing: 'review activity not found in this session.',
+    limitReview: 'the session already has {max} items; the review cannot be published.',
+    limitActivities: 'the session already has {max} activities; no more can be published in this session.',
+    missing: 'activity or version not found.',
+    stale: 'the activity version changed; reopen it before saving.',
+    corruptFile: 'Unreadable activity file: {name}.',
+    corruptIndex: 'The activity index does not match this session.',
+    corruptState: 'The activity state is unreadable.',
+    docMissing: 'The document for activity {id} (version {version}) was not found.',
+    docMismatch: 'The document for activity {id} (version {version}) does not match the index.',
+    previewConflict: 'Send previaId alone or the full html/css/js, not both: the preview already carries the content. Nothing was published.',
+    previewIdInvalid: 'Preview: previaId received {received}; expected a preview id from this conversation (prv-…).',
+    previewMissing: 'Preview {received} no longer exists or belongs to another conversation; send the full html/css/js or run the preview again.',
+    field: 'Activity: {field} received {received}; expected {expected}.',
+    specEmpty: 'The activity needs html or js: both came empty.',
+    specTooBig: 'The activity has {bytes} bytes, over the cap of {max}.',
+    stateTooBig: 'The activity state has {bytes} bytes, over the cap of {max}.',
+    partTooBig: 'State {field} has {bytes} bytes, over the cap of {max}.',
+    badRevision: 'Invalid revision activity: received {received}; expected the id of an activity in this session.',
+  },
+};
+const textoAtividadeEm = (idioma, chave, variaveis = {}) => {
+  const tabela = TEXTOS_ATIVIDADE[idioma === 'en' ? 'en' : 'pt-BR'];
+  return tabela[chave].replace(/\{(\w+)\}/g, (_marca, nome) => String(variaveis[nome] ?? `{${nome}}`));
+};
+
+/* `ActivityStoreError` fiel (`desk/activity-store.cjs:59-66`): name, code,
+   details (null quando ausente). */
+function erroLojaAtividade(codigo, mensagem, detalhes) {
+  const erro = new Error(mensagem);
+  erro.name = 'ActivityStoreError';
+  // @ts-ignore campo de erro do store fiel
+  erro.code = codigo;
+  // @ts-ignore campo de erro do store fiel
+  erro.details = detalhes || null;
+  return erro;
+}
+
 /**
  * @param {{ttlMs?: number, max?: number, now?: () => number}} [opcoes]
  * @returns {{remember: (scope: {conversationId?: string} | undefined, spec: object) => string,
@@ -207,38 +286,45 @@ function criarRascunhosPreviaAtividade({
   };
 }
 
-function textoSpec(valor, campo, max, {allowEmpty = false, trim = true} = {}) {
-  if (typeof valor !== 'string' || (!allowEmpty && valor.trim() === '') || valor.length > max) {
-    throw invalido(campo, typeof valor === 'string' ? `${valor.length} caracteres` : valor, `texto de 1 a ${max} caracteres`);
+function textoSpec(valor, campo, max, {allowEmpty = false, trim = true, idioma = 'pt-BR'} = {}) {
+  const esperado = `string(${allowEmpty ? 0 : 1}..${max})`;
+  if (typeof valor !== 'string' || valor.length > max || (!allowEmpty && valor.trim() === '')) {
+    throw erroLojaAtividade('BAD_SPEC', textoAtividadeEm(idioma, 'field', {
+      field: campo, received: descreverRecebido(valor), expected: esperado,
+    }));
   }
   return allowEmpty || !trim ? valor : valor.trim();
 }
 
-/** Porta de `normalizeSpec` (activity-store.cjs), com o campo `peca` do
-    quadro (`normalizarPeca` de peca-shim.mjs, B.11 fatia 12 nº 7). */
-function normalizarSpecAtividade(bruto) {
-  if (!ehObjetoCartao(bruto)) throw invalido('spec', bruto, 'object');
+/** Porta de `normalizeSpec` (`desk/activity-store.cjs:116-140`), com o campo
+    `peca` do quadro (`normalizarPeca` de peca-shim.mjs, B.11 fatia 12 nº 7). */
+function normalizarSpecAtividade(bruto, idioma = 'pt-BR') {
+  if (!ehObjetoCartao(bruto)) {
+    throw erroLojaAtividade('BAD_SPEC', textoAtividadeEm(idioma, 'field', {
+      field: 'spec', received: descreverRecebido(bruto), expected: 'object',
+    }));
+  }
   const spec = {
-    title: textoSpec(bruto.title, 'title', MAX_TITULO_SPEC),
-    objective: textoSpec(bruto.objective, 'objective', MAX_OBJETIVO_SPEC),
+    title: textoSpec(bruto.title, 'title', MAX_TITULO_SPEC, {idioma}),
+    objective: textoSpec(bruto.objective, 'objective', MAX_OBJETIVO_SPEC, {idioma}),
     /* `normalizeSpec` 1.5.3: só title e objective levam `.trim()`; o texto alternativo vai cru. */
-    alternativeMarkdown: textoSpec(bruto.alternativeMarkdown, 'alternativeMarkdown', MAX_ALTERNATIVA_SPEC, {trim: false}),
-    html: textoSpec(bruto.html === undefined ? '' : bruto.html, 'html', MAX_HTML_SPEC, {allowEmpty: true}),
-    css: textoSpec(bruto.css === undefined ? '' : bruto.css, 'css', MAX_CSS_SPEC, {allowEmpty: true}),
-    js: textoSpec(bruto.js === undefined ? '' : bruto.js, 'js', MAX_JS_SPEC, {allowEmpty: true}),
+    alternativeMarkdown: textoSpec(bruto.alternativeMarkdown, 'alternativeMarkdown', MAX_ALTERNATIVA_SPEC, {trim: false, idioma}),
+    html: textoSpec(bruto.html === undefined ? '' : bruto.html, 'html', MAX_HTML_SPEC, {allowEmpty: true, idioma}),
+    css: textoSpec(bruto.css === undefined ? '' : bruto.css, 'css', MAX_CSS_SPEC, {allowEmpty: true, idioma}),
+    js: textoSpec(bruto.js === undefined ? '' : bruto.js, 'js', MAX_JS_SPEC, {allowEmpty: true, idioma}),
     katex: bruto.katex === true,
-    ...(bruto.peca === undefined ? {} : {peca: normalizarPeca(bruto.peca)}),
+    ...(bruto.peca === undefined ? {} : {peca: normalizarPeca(bruto.peca, idioma)}),
     ...(bruto.kind === 'visualizacao' ? {kind: 'visualizacao'} : {}),
     ...(bruto.charts === true ? {charts: true} : {}),
   };
   if (!spec.peca && spec.html.trim() === '' && spec.js.trim() === '') {
-    throw new Error('A atividade precisa de html ou js: os dois vieram vazios.');
+    throw erroLojaAtividade('BAD_SPEC', textoAtividadeEm(idioma, 'specEmpty'));
   }
   const bytes = bytesUtf8(spec.title) + bytesUtf8(spec.objective) + bytesUtf8(spec.alternativeMarkdown)
     + bytesUtf8(spec.html) + bytesUtf8(spec.css) + bytesUtf8(spec.js)
     + (spec.peca ? bytesUtf8(JSON.stringify(spec.peca)) : 0);
   if (bytes > MAX_SPEC_BYTES) {
-    throw new Error(`A atividade tem ${bytes} bytes e passa do teto de ${MAX_SPEC_BYTES}.`);
+    throw erroLojaAtividade('TOO_BIG', textoAtividadeEm(idioma, 'specTooBig', {bytes, max: MAX_SPEC_BYTES}));
   }
   return spec;
 }
@@ -339,64 +425,8 @@ function criarMetodosCartaoAtividades(deps) {
   const mutacaoAtivaPorta = typeof deps.mutacaoAtiva === 'function' ? deps.mutacaoAtiva : () => false;
   const esperarMutacaoPorta = typeof deps.esperarMutacao === 'function' ? deps.esperarMutacao : null;
   const comMutacaoPorta = typeof deps.comMutacao === 'function' ? deps.comMutacao : null;
-  /* Textos dos catálogos fiéis (`desk/src/locales/{pt-BR,en}.json`):
-     `err.activity.sessionChangedNotPublished`, `err.activity.pieceRecording`,
-     `err.activity.publishConsoleErrors`, `err.activity.callerMissing`,
-     `err.activity.sessionChangedPublishing`, `err.activity.documentInvalid`,
-     `err.activity.reviewMissing`, `err.activity.limitReview`,
-     `err.activity.field` e `err.bridge.badRevision`. */
-  const TEXTOS_ATIVIDADE = {
-    'pt-BR': {
-      naoPublicada: 'A sessão mudou; a atividade não foi publicada.',
-      pieceRecording: 'A peça retornou {received}; esperadas duas gravações idênticas de 1 a 400 passos.',
-      publishConsoleErrors: 'O quadro tem {count} erro(s) no console e não foi publicado: {first} Corrija o html/js e rode a prévia de novo.',
-      callerMissing: 'A chamada do tutor veio sem identidade: recebido {received}; esperado toolCallId não vazio.',
-      sessionChangedPublishing: 'A sessão mudou durante a publicação.',
-      documentInvalid: 'O documento da atividade {id} (versão {version}) não pôde ser aberto.',
-      reviewMissing: 'atividade de revisão não encontrada nesta sessão.',
-      limitReview: 'a sessão já tem {max} itens; não é possível publicar a revisão.',
-      limitActivities: 'a sessão já tem {max} atividades; não é possível publicar mais nesta sessão.',
-      missing: 'atividade ou versão não encontrada.',
-      stale: 'versão da atividade mudou; reabra antes de salvar.',
-      corruptFile: 'Arquivo de atividade ilegível: {name}.',
-      corruptIndex: 'O índice de atividades não confere com esta sessão.',
-      corruptState: 'O estado das atividades está ilegível.',
-      docMissing: 'O documento da atividade {id} (versão {version}) não foi encontrado.',
-      docMismatch: 'O documento da atividade {id} (versão {version}) não confere com o índice.',
-      previewConflict: 'Mande previaId sozinho ou html/css/js completos, não os dois: a prévia já carrega o conteúdo. Nada foi publicado.',
-      previewIdInvalid: 'Prévia: previaId recebeu {received}; esperado um id de prévia desta conversa (prv-…).',
-      previewMissing: 'A prévia {received} não existe mais ou é de outra conversa; envie html/css/js completos ou rode a prévia de novo.',
-      field: 'Atividade: {field} recebeu {received}; esperado {expected}.',
-      badRevision: 'Atividade de revisão inválida: recebido {received}; esperado o id de uma atividade desta sessão.',
-    },
-    en: {
-      naoPublicada: 'The session changed; the activity was not published.',
-      pieceRecording: 'The piece returned {received}; expected two identical recordings with 1 to 400 steps.',
-      publishConsoleErrors: 'The board has {count} console error(s) and was not published: {first} Fix the html/js and run the preview again.',
-      callerMissing: 'The tutor call has no identity: received {received}; expected a non-empty toolCallId.',
-      sessionChangedPublishing: 'The session changed while publishing.',
-      documentInvalid: 'The document for activity {id} (version {version}) could not be opened.',
-      reviewMissing: 'review activity not found in this session.',
-      limitReview: 'the session already has {max} items; the review cannot be published.',
-      limitActivities: 'the session already has {max} activities; no more can be published in this session.',
-      missing: 'activity or version not found.',
-      stale: 'the activity version changed; reopen it before saving.',
-      corruptFile: 'Unreadable activity file: {name}.',
-      corruptIndex: 'The activity index does not match this session.',
-      corruptState: 'The activity state is unreadable.',
-      docMissing: 'The document for activity {id} (version {version}) was not found.',
-      docMismatch: 'The document for activity {id} (version {version}) does not match the index.',
-      previewConflict: 'Send previaId alone or the full html/css/js, not both: the preview already carries the content. Nothing was published.',
-      previewIdInvalid: 'Preview: previaId received {received}; expected a preview id from this conversation (prv-…).',
-      previewMissing: 'Preview {received} no longer exists or belongs to another conversation; send the full html/css/js or run the preview again.',
-      field: 'Activity: {field} received {received}; expected {expected}.',
-      badRevision: 'Invalid revision activity: received {received}; expected the id of an activity in this session.',
-    },
-  };
-  const textoAtividade = (chave, variaveis = {}) => {
-    const tabela = TEXTOS_ATIVIDADE[deps.idiomaAtividade?.() === 'en' ? 'en' : 'pt-BR'];
-    return tabela[chave].replace(/\{(\w+)\}/g, (_marca, nome) => String(variaveis[nome] ?? `{${nome}}`));
-  };
+  const idiomaAtividade = () => (deps.idiomaAtividade?.() === 'en' ? 'en' : 'pt-BR');
+  const textoAtividade = (chave, variaveis = {}) => textoAtividadeEm(idiomaAtividade(), chave, variaveis);
   const textoNaoPublicada = () => textoAtividade('naoPublicada');
   /**
    * O `activityMutate` fiel (`desk-guards-host.cjs:42-44`): `while(freeMutation)`
@@ -496,7 +526,7 @@ function criarMetodosCartaoAtividades(deps) {
   function registrarPreviaMedida(escopo, previaId, spec) {
     if (typeof previaId !== 'string' || !PATTERN_PREVIA_ATIVIDADE.test(previaId)) return false;
     try {
-      rascunhosPrevia.registrar(escopo, previaId, normalizarSpecAtividade(spec));
+      rascunhosPrevia.registrar(escopo, previaId, normalizarSpecAtividade(spec, idiomaAtividade()));
       return true;
     } catch {
       return false;
@@ -509,15 +539,6 @@ function criarMetodosCartaoAtividades(deps) {
     return typeof valor === 'string' ? valor : '';
   };
 
-  function erroLojaAtividade(codigo, mensagem, detalhes) {
-    const erro = new Error(mensagem);
-    erro.name = 'ActivityStoreError';
-    // @ts-ignore campo de erro do store fiel
-    erro.code = codigo;
-    // @ts-ignore campo de erro do store fiel
-    erro.details = detalhes || null;
-    return erro;
-  }
   function erroCampoAtividade(campo, valor, esperado) {
     return erroLojaAtividade('BAD_INPUT', textoAtividade('field', {
       field: campo, received: descreverRecebido(valor), expected: esperado,
@@ -707,7 +728,7 @@ function criarMetodosCartaoAtividades(deps) {
         field: 'spec', received: descreverRecebido(doc.spec), expected: 'object',
       }));
     }
-    return {item, spec: normalizarSpecAtividade(doc.spec)};
+    return {item, spec: normalizarSpecAtividade(doc.spec, idiomaAtividade())};
   }
   function estadoDeItemArquivo(arquivo, item) {
     const entrada = arquivo.items[chaveEstadoAtividade(item)];
@@ -732,7 +753,7 @@ function criarMetodosCartaoAtividades(deps) {
       conversationId, generation = 0, toolCallId = '', callRef = '', spec: specBruta,
       activityId = '', heights, createdAt = agora(), recordPiece, commitPiece = (write) => write(),
     } = opcoes;
-    const clean = normalizarSpecAtividade(specBruta);
+    const clean = normalizarSpecAtividade(specBruta, idiomaAtividade());
     const measured = normalizarAlturas(heights);
     const hash = hashCanonicoAtividade(clean);
     const bytes = bytesUtf8(JSON.stringify(clean));
@@ -783,7 +804,7 @@ function criarMetodosCartaoAtividades(deps) {
             const entradas = carregado.values.entradas;
             if (recordPiece && JSON.stringify(entradas) !== recorded) return {recordInputs: entradas};
             atual.items[chaveEstadoAtividade(item)] = {
-              state: validarEstadoAtividade(carregado),
+              state: validarEstadoAtividade(carregado, idiomaAtividade()),
               updatedAt: previa.updatedAt,
             };
             await gravarStateAtividade(pasta, atual);
@@ -853,7 +874,7 @@ function criarMetodosCartaoAtividades(deps) {
       if (item.conversationId !== conversationId) continue;
       /** @type {any} */
       let spec;
-      try { spec = normalizarSpecAtividade(item.spec); } catch { continue; }
+      try { spec = normalizarSpecAtividade(item.spec, idiomaAtividade()); } catch { continue; }
       saida.push({
         id: item.id,
         version: Number.isInteger(item.version) && item.version >= 1 ? item.version : 1,
@@ -952,6 +973,20 @@ function criarMetodosCartaoAtividades(deps) {
     return scopeRef === escopo.scopeRef ? escopo : null;
   }
 
+  /* O `requireScope` fiel (`desk/activity-host.cjs:49-52`): `scopeRef` tem
+     de ser string e igual ao escopo atual, e a sessão não pode estar mudando.
+     Recusa com `err.activity.sessionChangedReopen` nos dois idiomas. */
+  async function requireScopeAtividade(consulta) {
+    if (!consulta || typeof consulta.scopeRef !== 'string') {
+      throw new Error(textoAtividade('sessionChangedReopen'));
+    }
+    const escopo = await escopoAtividade();
+    if (sessaoMudou() || consulta.scopeRef !== escopo.scopeRef) {
+      throw new Error(textoAtividade('sessionChangedReopen'));
+    }
+    return escopo;
+  }
+
   async function activityScope() {
     /* `activeScope` fiel (`activity-host.cjs:47-48` via `current()`): com a
        navegação em voo o `activityScopeIsCurrent` é falso e o canal recusa
@@ -980,10 +1015,9 @@ function criarMetodosCartaoAtividades(deps) {
   }
 
   async function activityRead(consulta = {}) {
-    /* `requireScope` fiel (`activity-host.cjs:50`): navegação em voo invalida
-       o escopo antes de qualquer leitura. */
-    if (sessaoMudou()) throw new Error('A sessão mudou; reabra a atividade.');
-    const escopo = await escopoAtividade();
+    /* `requireScope` fiel (`activity-host.cjs:49-52,170`): confere o
+       `scopeRef` recebido antes de qualquer leitura. */
+    const escopo = await requireScopeAtividade(consulta);
     const resultado = await lerAtividadeComLegado(escopo.conversationId, consulta.id, consulta.version);
     const lembrar = typeof deps.lembrarDocumento === 'function' ? deps.lembrarDocumento : lembrarDocumentoAtividade;
     if (!resultado.spec || !lembrar(resultado.item, resultado.spec)) {
@@ -997,36 +1031,53 @@ function criarMetodosCartaoAtividades(deps) {
 
   /* Validação do estado (tetos fiéis, `activity-store.cjs:208-236`):
      o envelope é o JSON inteiro do estado; devolve cópia JSON preservando as chaves. */
-  function validarEstadoAtividade(estadoBruto) {
+  function validarEstadoAtividade(estadoBruto, idioma = 'pt-BR') {
     const estado = ehObjetoCartao(estadoBruto) ? estadoBruto : null;
-    if (!estado) throw invalido('state', estadoBruto, 'objeto {values, attempt}');
+    if (!estado) {
+      throw erroLojaAtividade('BAD_INPUT', textoAtividadeEm(idioma, 'field', {
+        field: 'state', received: descreverRecebido(estadoBruto), expected: 'object',
+      }));
+    }
     let texto;
-    try { texto = JSON.stringify(estado); } catch { throw invalido('state', estadoBruto, 'objeto JSON'); }
-    if (typeof texto !== 'string') throw invalido('state', estadoBruto, 'objeto JSON');
+    try { texto = JSON.stringify(estado); } catch {
+      throw erroLojaAtividade('BAD_INPUT', textoAtividadeEm(idioma, 'field', {
+        field: 'state', received: descreverRecebido(estadoBruto), expected: 'JSON object',
+      }));
+    }
+    if (typeof texto !== 'string') {
+      throw erroLojaAtividade('BAD_INPUT', textoAtividadeEm(idioma, 'field', {
+        field: 'state', received: descreverRecebido(estadoBruto), expected: 'JSON object',
+      }));
+    }
     const bytesEnvelope = bytesUtf8(texto);
     if (bytesEnvelope > MAX_ENVELOPE_ESTADO) {
-      throw new Error(`O estado da atividade tem ${bytesEnvelope} bytes e passa do teto de ${MAX_ENVELOPE_ESTADO}.`);
+      throw erroLojaAtividade('TOO_BIG', textoAtividadeEm(idioma, 'stateTooBig', {
+        bytes: bytesEnvelope, max: MAX_ENVELOPE_ESTADO,
+      }));
     }
     if (estado.values !== undefined && estado.values !== null) {
       let valores;
       try { valores = JSON.stringify(estado.values); } catch { valores = undefined; }
       if (typeof valores !== 'string' || bytesUtf8(valores) > MAX_VALORES_ESTADO) {
-        throw new Error(`values do estado tem ${typeof valores === 'string' ? bytesUtf8(valores) : '?'} bytes e passa do teto de ${MAX_VALORES_ESTADO}.`);
+        throw erroLojaAtividade('TOO_BIG', textoAtividadeEm(idioma, 'partTooBig', {
+          field: 'values', bytes: typeof valores === 'string' ? bytesUtf8(valores) : '?', max: MAX_VALORES_ESTADO,
+        }));
       }
     }
     if (estado.attempt !== undefined && estado.attempt !== null) {
       let tentativa;
       try { tentativa = JSON.stringify(estado.attempt); } catch { tentativa = undefined; }
       if (typeof tentativa !== 'string' || bytesUtf8(tentativa) > MAX_TENTATIVA_ESTADO) {
-        throw new Error(`attempt do estado tem ${typeof tentativa === 'string' ? bytesUtf8(tentativa) : '?'} bytes e passa do teto de ${MAX_TENTATIVA_ESTADO}.`);
+        throw erroLojaAtividade('TOO_BIG', textoAtividadeEm(idioma, 'partTooBig', {
+          field: 'attempt', bytes: typeof tentativa === 'string' ? bytesUtf8(tentativa) : '?', max: MAX_TENTATIVA_ESTADO,
+        }));
       }
     }
     return JSON.parse(texto);
   }
 
   async function activityStateGet(consulta = {}) {
-    if (sessaoMudou()) throw new Error('A sessão mudou; reabra a atividade.');
-    const escopo = await escopoAtividade();
+    const escopo = await requireScopeAtividade(consulta);
     try {
       const {pasta, item} = await itemComIndiceAtividade(escopo.conversationId, consulta.id, consulta.version);
       if (typeof consulta.hash !== 'string' || consulta.hash !== item.hash) {
@@ -1053,14 +1104,15 @@ function criarMetodosCartaoAtividades(deps) {
   }
 
   async function activityStateSave(consulta = {}) {
-    if (sessaoMudou()) throw new Error('A sessão mudou; reabra a atividade.');
+    await requireScopeAtividade(consulta);
     return mutacaoDeAtividade('activity-state', async () => {
-      /* `stateSave` fiel (`activity-host.cjs:168-173`): o escopo é revalidado
-         dentro da exclusão, depois da espera — a navegação que começou no
-         meio recusa com `err.activity.sessionChangedNotSaved`. */
-      if (sessaoMudou()) throw new Error('A sessão mudou; o estado não foi salvo.');
-      const escopo = await escopoAtividade();
-      const limpo = validarEstadoAtividade(consulta.state);
+      /* `stateSave` fiel (`activity-host.cjs:176-181`): `requireScope` roda
+         antes da mutação; dentro da exclusão, depois da espera, o escopo
+         capturado é revalidado e a sessão que mudou recusa com
+         `err.activity.sessionChangedNotSaved`. */
+      const escopo = await escopoVigentePara(consulta.scopeRef);
+      if (!escopo) throw new Error(textoAtividade('sessionChangedNotSaved'));
+      const limpo = validarEstadoAtividade(consulta.state, idiomaAtividade());
       const identidade = identidadePortatilAtividade(escopo.conversationId);
       return comTravaLojaAtividade(identidade.key, async () => {
         const {pasta, item} = await itemComIndiceAtividade(escopo.conversationId, consulta.id, consulta.version);
@@ -1144,7 +1196,7 @@ function criarMetodosCartaoAtividades(deps) {
     if (!Number.isInteger(version) || version < 1) return null;
     let normalizada;
     try {
-      normalizada = normalizarSpecAtividade(spec);
+      normalizada = normalizarSpecAtividade(spec, idiomaAtividade());
     } catch {
       return null;
     }
@@ -1208,7 +1260,7 @@ function criarMetodosCartaoAtividades(deps) {
       }
       brutoSpec = {...brutoSpec, ...conteudo};
     }
-    const spec = normalizarSpecAtividade(brutoSpec);
+    const spec = normalizarSpecAtividade(brutoSpec, idiomaAtividade());
     const activityIdBruto = brutoSpec?.activityId;
     let activityId = '';
     if (activityIdBruto !== undefined && activityIdBruto !== null && activityIdBruto !== '') {
@@ -1298,13 +1350,9 @@ function criarMetodosCartaoAtividades(deps) {
    * @param {Record<string, any>} entrada {scopeRef, previaId}
    */
   async function activityPublishPreview(entrada = {}) {
-    if (sessaoMudou()) throw new Error('A sessão mudou; reabra a atividade.');
     /* `requireScope` fiel (`desk/activity-host.cjs:49-52,141`): confere o
        `scopeRef` antes de validar/resolver o rascunho. */
-    const escopo = await escopoAtividade();
-    if (entrada.scopeRef !== escopo.scopeRef) {
-      throw new Error('A sessão mudou; reabra a atividade.');
-    }
+    const escopo = await requireScopeAtividade(entrada);
     const previaBruta = entrada.previaId !== undefined && entrada.previaId !== null && entrada.previaId !== ''
       ? entrada.previaId : '';
     const previaId = validarPreviaIdAtividade(previaBruta);
@@ -1344,7 +1392,7 @@ function criarMetodosCartaoAtividades(deps) {
   }
 
   async function gravarEstadoItem(item, estadoBruto, updatedAt) {
-    const limpo = validarEstadoAtividade(estadoBruto);
+    const limpo = validarEstadoAtividade(estadoBruto, idiomaAtividade());
     const conversationId = typeof item?.conversationId === 'string' ? item.conversationId : '';
     const {pasta, item: atual} = await itemComIndiceAtividade(conversationId, item.id, item.version);
     if (atual.hash !== item.hash) throw erroLojaAtividade('STALE', textoAtividade('stale'));
@@ -1366,7 +1414,7 @@ function criarMetodosCartaoAtividades(deps) {
    * `onActivity`, como o `store.publish` direto.
    */
   async function publicarCopiaAtividade({conversationId, toolCallId, activityId, spec: brutoSpec, heights}) {
-    const spec = normalizarSpecAtividade(brutoSpec);
+    const spec = normalizarSpecAtividade(brutoSpec, idiomaAtividade());
     const recordPiece = spec.peca && typeof deps.checkPiece === 'function'
       ? (/** @type {Record<string, string>} */ entradas) => Promise.resolve().then(() => deps.checkPiece(spec, entradas)).catch(() => 1)
       : undefined;
diff --git a/summa-nativo/tauri/casca-real/peca-shim.mjs b/summa-nativo/tauri/casca-real/peca-shim.mjs
index 0f5815d1..f5fba278 100644
--- a/summa-nativo/tauri/casca-real/peca-shim.mjs
+++ b/summa-nativo/tauri/casca-real/peca-shim.mjs
@@ -25,37 +25,57 @@ import {descreverRecebido} from './figura-shim.mjs';
 const MAX_TITULO_PECA = 160;
 const MAX_ROTEIRO_PECA = 32768;
 
-/* Textos dos catálogos fiéis (`desk/src/locales/{pt-BR,en}.json`):
-   `err.activity.pieceRecording` e `err.activity.pieceBlocked`. */
+/* Textos dos catálogos fiéis (`desk/src/locales/{pt-BR,en}.json:646,655-656`):
+   `err.activity.field`, `err.activity.pieceRecording` e `err.activity.pieceBlocked`. */
 const TEXTOS_ERRO_PECA = {
   'pt-BR': {
+    field: 'Atividade: {field} recebeu {received}; esperado {expected}.',
     pieceRecording: 'A peça retornou {received}; esperadas duas gravações idênticas de 1 a 400 passos.',
     pieceBlocked: 'A peça não foi publicada por aviso bloqueante: {reasons}',
   },
   en: {
+    field: 'Activity: {field} received {received}; expected {expected}.',
     pieceRecording: 'The piece returned {received}; expected two identical recordings with 1 to 400 steps.',
     pieceBlocked: 'The piece was not published due to a blocking warning: {reasons}',
   },
 };
 
-/** @param {string} idioma @param {'pieceRecording'|'pieceBlocked'} chave @param {Record<string, unknown>} [variaveis] @returns {string} */
+/** @param {string} idioma @param {'field'|'pieceRecording'|'pieceBlocked'} chave @param {Record<string, unknown>} [variaveis] @returns {string} */
 export function mensagemErroPeca(idioma, chave, variaveis = {}) {
   const tabela = TEXTOS_ERRO_PECA[idioma === 'en' ? 'en' : 'pt-BR'];
   return tabela[chave].replace(/\{(\w+)\}/g, (_marca, nome) => String(variaveis[nome] ?? `{${nome}}`));
 }
 
+/** `ActivityStoreError` fiel (`desk/activity-store.cjs:59-66`). */
+function erroAtividadePeca(codigo, mensagem) {
+  const erro = new Error(mensagem);
+  erro.name = 'ActivityStoreError';
+  // @ts-ignore campo de erro do store fiel
+  erro.code = codigo;
+  // @ts-ignore campo de erro do store fiel
+  erro.details = null;
+  return erro;
+}
+
 /** Mensagem fiel de campo inválido (`err.activity.field`). */
-function erroCampoPeca(campo, valor, esperado) {
-  return new Error(`Atividade: ${campo} recebeu ${descreverRecebido(valor)}; esperado ${esperado}.`);
+function erroCampoPeca(campo, valor, esperado, codigo = 'BAD_SPEC', idioma = 'pt-BR') {
+  return erroAtividadePeca(codigo, mensagemErroPeca(idioma, 'field', {
+    field: campo, received: descreverRecebido(valor), expected: esperado,
+  }));
+}
+
+/** `invalidValue` fiel (`desk/src/error-detail.mjs:64-66`): texto pt-BR, sem ponto final. */
+function valorInvalidoPeca(campo, valor, esperado) {
+  return `${campo} inválido: recebido ${descreverRecebido(valor)}; esperado ${esperado}`;
 }
 
 const ehObjetoPeca = (v) => !!v && typeof v === 'object' && !Array.isArray(v) && [Object.prototype, null].includes(Object.getPrototypeOf(v));
 
 /** Texto obrigatório com o teto e o formato do host (`requireString`). */
-function textoPeca(valor, campo, max, {allowEmpty = false} = {}) {
+function textoPeca(valor, campo, max, {allowEmpty = false, idioma = 'pt-BR'} = {}) {
   const esperado = `string(${allowEmpty ? 0 : 1}..${max})`;
   if (typeof valor !== 'string' || valor.length > max || (!allowEmpty && valor.trim() === '')) {
-    throw erroCampoPeca(campo, valor, esperado);
+    throw erroCampoPeca(campo, valor, esperado, 'BAD_SPEC', idioma);
   }
   return valor;
 }
@@ -88,32 +108,32 @@ export function revisarEstadoPeca(estado, pecaAnterior, pecaNova, total) {
   return {values: {passo: passoRevisado, entradas}};
 }
 
-/** Porta 1:1 de `normalizePeca` (activity-store.cjs). */
-export function normalizarPeca(bruto) {
-  if (!ehObjetoPeca(bruto)) throw erroCampoPeca('peca', bruto, 'object');
-  if (bruto.kit !== 'roteiro') throw erroCampoPeca('peca.kit', bruto.kit, `'roteiro'`);
+/** Porta 1:1 de `normalizePeca` (activity-store.cjs:88-114). */
+export function normalizarPeca(bruto, idioma = 'pt-BR') {
+  if (!ehObjetoPeca(bruto)) throw erroCampoPeca('peca', bruto, 'object', 'BAD_SPEC', idioma);
+  if (bruto.kit !== 'roteiro') throw erroCampoPeca('peca.kit', bruto.kit, `'roteiro'`, 'BAD_SPEC', idioma);
   if (!Array.isArray(bruto.codigo) || bruto.codigo.length < 1 || bruto.codigo.length > 400) {
-    throw erroCampoPeca('peca.codigo', bruto.codigo, 'string[1..400]');
+    throw erroCampoPeca('peca.codigo', bruto.codigo, 'string[1..400]', 'BAD_SPEC', idioma);
   }
   if (!ehObjetoPeca(bruto.entradas) || Object.keys(bruto.entradas).length > 16) {
-    throw erroCampoPeca('peca.entradas', bruto.entradas, '{[name]: {valor: string, rotulo: string}} (0..16)');
+    throw erroCampoPeca('peca.entradas', bruto.entradas, '{[name]: {valor: string, rotulo: string}} (0..16)', 'BAD_SPEC', idioma);
   }
   const entradas = Object.fromEntries(Object.entries(bruto.entradas).map(([nome, entrada]) => {
-    if (!nome.trim() || nome.length > 80) throw erroCampoPeca('peca.entradas', nome, 'key(1..80)');
-    if (!ehObjetoPeca(entrada)) throw erroCampoPeca(`peca.entradas.${nome}`, entrada, '{valor: string, rotulo: string}');
+    if (!nome.trim() || nome.length > 80) throw erroCampoPeca('peca.entradas', nome, 'key(1..80)', 'BAD_SPEC', idioma);
+    if (!ehObjetoPeca(entrada)) throw erroCampoPeca(`peca.entradas.${nome}`, entrada, '{valor: string, rotulo: string}', 'BAD_SPEC', idioma);
     return [nome, {
-      valor: textoPeca(entrada.valor, `peca.entradas.${nome}.valor`, 512, {allowEmpty: true}),
-      rotulo: textoPeca(entrada.rotulo, `peca.entradas.${nome}.rotulo`, 80),
+      valor: textoPeca(entrada.valor, `peca.entradas.${nome}.valor`, 512, {allowEmpty: true, idioma}),
+      rotulo: textoPeca(entrada.rotulo, `peca.entradas.${nome}.rotulo`, 80, {idioma}),
     }];
   }));
   return {
     kit: 'roteiro',
-    titulo: textoPeca(bruto.titulo, 'peca.titulo', MAX_TITULO_PECA),
-    arquivo: textoPeca(bruto.arquivo, 'peca.arquivo', MAX_TITULO_PECA),
-    linguagem: textoPeca(bruto.linguagem, 'peca.linguagem', 80),
-    codigo: Array.from(bruto.codigo, (linha, indice) => textoPeca(linha, `peca.codigo[${indice}]`, 512, {allowEmpty: true})),
+    titulo: textoPeca(bruto.titulo, 'peca.titulo', MAX_TITULO_PECA, {idioma}),
+    arquivo: textoPeca(bruto.arquivo, 'peca.arquivo', MAX_TITULO_PECA, {idioma}),
+    linguagem: textoPeca(bruto.linguagem, 'peca.linguagem', 80, {idioma}),
+    codigo: Array.from(bruto.codigo, (linha, indice) => textoPeca(linha, `peca.codigo[${indice}]`, 512, {allowEmpty: true, idioma})),
     entradas,
-    roteiro: textoPeca(bruto.roteiro, 'peca.roteiro', MAX_ROTEIRO_PECA),
+    roteiro: textoPeca(bruto.roteiro, 'peca.roteiro', MAX_ROTEIRO_PECA, {idioma}),
   };
 }
 
@@ -132,15 +152,15 @@ function specCanonicoPeca(titulo, alternativa, peca) {
  * Porta de `pickPiecePayload` (activity-piece.cjs).
  * @param {any} bruto @returns {{spec: any, toolCallId: string, callRef: string, paramsHash: string, activityId: string}}
  */
-export function montarPayloadPeca(bruto) {
+export function montarPayloadPeca(bruto, idioma = 'pt-BR') {
   const activityId = typeof bruto?.pecaId === 'string' ? bruto.pecaId : (bruto?.pecaId ?? '');
   if (activityId !== '' && !idAtividadeSeguro(activityId)) {
-    throw erroCampoPeca('pecaId', activityId, 'act-[a-z0-9-]{3,64}');
+    throw erroAtividadePeca('BAD_INPUT', valorInvalidoPeca('pecaId', activityId, 'act-[a-z0-9-]{3,64}'));
   }
-  const peca = normalizarPeca(bruto);
+  const peca = normalizarPeca(bruto, idioma);
   const spec = {
     title: peca.titulo, objective: peca.titulo,
-    alternativeMarkdown: textoPeca(bruto?.alternativeMarkdown, 'alternativeMarkdown', 8000),
+    alternativeMarkdown: textoPeca(bruto?.alternativeMarkdown, 'alternativeMarkdown', 8000, {idioma}),
     html: '', css: '', js: '', katex: false, peca,
   };
   const toolCallId = typeof bruto?.toolCallId === 'string' ? bruto.toolCallId.slice(0, 160) : '';
@@ -154,9 +174,9 @@ export function montarPayloadPeca(bruto) {
  * das entradas embutidas da definição inline.
  * @param {any} bruto
  */
-export function montarPayloadVerPeca(bruto) {
-  if (!ehObjetoPeca(bruto) && !(bruto && typeof bruto === 'object')) {
-    throw erroCampoPeca('ver_peca', bruto, 'objeto com pecaId ou peca');
+export function montarPayloadVerPeca(bruto, idioma = 'pt-BR') {
+  if (!bruto || typeof bruto !== 'object' || Array.isArray(bruto)) {
+    throw erroAtividadePeca('BAD_INPUT', valorInvalidoPeca('ver_peca', bruto, 'objeto com pecaId ou peca'));
   }
   const inlineSource = bruto.peca && typeof bruto.peca === 'object' && !Array.isArray(bruto.peca)
     ? bruto.peca
@@ -168,18 +188,18 @@ export function montarPayloadVerPeca(bruto) {
     && Object.values(entradasBrutas).some((v) => v && typeof v === 'object');
   if (entradasBrutas !== undefined && !embutidasComoDefinicao) {
     if (!entradasBrutas || typeof entradasBrutas !== 'object' || Array.isArray(entradasBrutas)) {
-      throw erroCampoPeca('entradas', entradasBrutas, 'objeto de strings');
+      throw erroAtividadePeca('BAD_INPUT', valorInvalidoPeca('entradas', entradasBrutas, 'objeto de strings'));
     }
     for (const [chave, valor] of Object.entries(entradasBrutas)) {
       if (typeof valor !== 'string' || valor.length > 512) {
-        throw erroCampoPeca(`entradas.${chave}`, valor, 'string de até 512 caracteres');
+        throw erroAtividadePeca('BAD_INPUT', valorInvalidoPeca(`entradas.${chave}`, valor, 'string de até 512 caracteres'));
       }
       entradas[chave] = valor;
     }
   }
   if (inlineSource) {
-    const peca = normalizarPeca(inlineSource);
-    const alternativa = textoPeca(inlineSource.alternativeMarkdown || inlineSource.titulo || 'Peça', 'alternativeMarkdown', 8000);
+    const peca = normalizarPeca(inlineSource, idioma);
+    const alternativa = textoPeca(inlineSource.alternativeMarkdown || inlineSource.titulo || 'Peça', 'alternativeMarkdown', 8000, {idioma});
     return {
       pecaId: '', entradas,
       spec: {title: peca.titulo, objective: peca.titulo, alternativeMarkdown: alternativa, html: '', css: '', js: '', katex: false, peca},
@@ -188,7 +208,7 @@ export function montarPayloadVerPeca(bruto) {
   }
   const pecaId = typeof bruto.pecaId === 'string' ? bruto.pecaId.trim() : '';
   if (!idAtividadeSeguro(pecaId)) {
-    throw erroCampoPeca('pecaId', bruto.pecaId, 'act-[a-z0-9-]{3,64}');
+    throw erroAtividadePeca('BAD_INPUT', valorInvalidoPeca('pecaId', bruto.pecaId, 'act-[a-z0-9-]{3,64}'));
   }
   return {pecaId, spec: null, entradas, theme: bruto.tema ?? bruto.theme, width: bruto.largura ?? bruto.width};
 }
@@ -383,18 +403,18 @@ export function verificarRoteiro(peca, entradas, idioma) {
 export function criarMetodosPeca(deps = {}) {
   const idioma = () => (deps.idioma?.() === 'en' ? 'en' : 'pt-BR');
   return {
-    normalizarPeca,
-    montarPayloadPeca,
-    montarPayloadVerPeca,
+    normalizarPeca: (bruto) => normalizarPeca(bruto, idioma()),
+    montarPayloadPeca: (bruto) => montarPayloadPeca(bruto, idioma()),
+    montarPayloadVerPeca: (bruto) => montarPayloadVerPeca(bruto, idioma()),
     textosRoteiro: () => textosRoteiroShim(idioma()),
     montarLibRoteiro,
     cssRoteiro: () => CSS_ROTEIRO,
-    montarCorpoPeca: (peca) => montarCorpoPeca(normalizarPeca(peca), idioma()),
-    montarCorpoAnalisePeca: (peca, entradas = {}) => montarCorpoAnalisePeca(normalizarPeca(peca), entradas, idioma()),
-    montarCodigoAnalisePeca: (peca, entradas = {}) => montarCodigoAnalisePeca(normalizarPeca(peca), entradas, idioma()),
+    montarCorpoPeca: (peca) => montarCorpoPeca(normalizarPeca(peca, idioma()), idioma()),
+    montarCorpoAnalisePeca: (peca, entradas = {}) => montarCorpoAnalisePeca(normalizarPeca(peca, idioma()), entradas, idioma()),
+    montarCodigoAnalisePeca: (peca, entradas = {}) => montarCodigoAnalisePeca(normalizarPeca(peca, idioma()), entradas, idioma()),
     idiomaPeca: idioma,
-    inspecionarRoteiro: (bruta, entradas = {}) => inspecionarRoteiro(normalizarPeca(bruta), entradas, idioma()),
-    verificarRoteiro: (bruta, entradas = {}) => verificarRoteiro(normalizarPeca(bruta), entradas, idioma()),
+    inspecionarRoteiro: (bruta, entradas = {}) => inspecionarRoteiro(normalizarPeca(bruta, idioma()), entradas, idioma()),
+    verificarRoteiro: (bruta, entradas = {}) => verificarRoteiro(normalizarPeca(bruta, idioma()), entradas, idioma()),
   };
 }
 
diff --git a/summa-nativo/tauri/casca-real/shim-boot.mjs b/summa-nativo/tauri/casca-real/shim-boot.mjs
index 88b968cb..10da9747 100644
--- a/summa-nativo/tauri/casca-real/shim-boot.mjs
+++ b/summa-nativo/tauri/casca-real/shim-boot.mjs
@@ -3967,7 +3967,8 @@ async function executarPedidoMesa(pedido) {
       if (!ultima) {
         throw new Error(`Atividade: pecaId recebeu ${JSON.stringify(montado.pecaId)}; esperado id de peça publicada.`);
       }
-      const lido = await cartao.metodos.activityRead({id: ultima.id, version: ultima.version});
+      const escopoLeitura = await cartao.capturarEscopoAtividade();
+      const lido = await cartao.metodos.activityRead({id: ultima.id, version: ultima.version, scopeRef: escopoLeitura.scopeRef});
       definicao = lido?.spec?.peca;
       if (!definicao) {
         throw new Error(`Atividade: pecaId recebeu ${JSON.stringify(montado.pecaId)}; esperado id de peça publicada.`);
```
