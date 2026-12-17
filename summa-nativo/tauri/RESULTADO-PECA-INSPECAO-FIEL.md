# Resultado — peca-inspecao-fiel (17/12/2026)

Worktree `/Volumes/Hd 1tb/summa-slices/navegacao-residual`, branch
`t3/peca-inspecao-fiel` criado de `773e4d5a` (`t3/navegacao-residual`),
sem mesclar. Sem subagentes, sem stash, sem push, sem trailer, sem build,
sem app/fiel, sem rede real, sem dados reais. Fiel só leitura em
`~/Developer/summa/desk`. `ESTADO.md`, `PARIDADE.md`, `casca-real/src`,
`scripts/semente-*`, `scripts/guarda-sementes*`, `scripts/estado-travado/`
e `testes-janela/` intocados. `node_modules` segue symlink (sem
`npm install`/`ci`); `package.json`/lock intocados. Rust não mudou; `cargo
test` não rodado. Diretórios temporários do vermelho (cópia do HEAD) e logs
de teste apagados.

## Linhas da fiel: o que `checkPiece`/`inspect` validam e em que ordem

### `inspect` — `desk/activity-host.cjs:92-104`

- `:93` sem `measure` (não é função) → `{}` (não valida nem mede).
- `:95` chama `await measure(spec)` (a janela oculta de
  `desk/activity-preview.cjs:283-306` mede o documento nas larguras do
  núcleo `view.measureWidths()` — `desk/src/activity-view.mjs:43`, valores
  `activityview.core.js:221-223` — e devolve `{heights: pares, consoleMessages}`,
  com `heights: undefined` se alguma largura não mediu).
- `:97-98` filtra `consoleMessages` com `level === 'error'`; qualquer erro →
  lança **`err.activity.publishConsoleErrors`** com `{count}` e `{first}` =
  texto do primeiro erro cortado em 300 caracteres
  (`desk/src/locales/pt-BR.json:657`: `O quadro tem {count} erro(s) no console
  e não foi publicado: {first} Corrija o html/js e rode a prévia de novo.`;
  `en.json:657`: `The board has {count} console error(s) and was not
  published: {first} Fix the html/js and run the preview again.`).
- `:99` devolve `{heights: Array.isArray(result.heights) ? result.heights :
  undefined, failed: !Array.isArray(result.heights)}`.
- `:100-103` falha da medição em si (janela, prazo, exceção comum) é engolida
  e vira `{failed: true}` — a publicação segue e o aviso `measureFailed: true`
  entra na atividade emitida/retornada (`:132`); só o erro de console é
  relançado (`:101`).

### `checkPiece` — `desk/activity-preview.cjs:174-236`

- `:229-236` `checkPiece(raw, entradas)` chama `inspectPiece(raw, {entradas,
  capture: false})` e devolve `result.passos`; se `result.bloqueante` →
  lança **`err.activity.pieceBlocked`** com `{reasons}` = textos dos avisos
  bloqueantes unidos por `; ` (`pt-BR.json:656`: `A peça não foi publicada por
  aviso bloqueante: {reasons}`; `en.json:656`: `The piece was not published
  due to a blocking warning: {reasons}`).
- `:174-223` `inspectPiece`: `:176` normaliza a spec (`previewSpec`, erros de
  campo antes de abrir a janela); `:182` abre a janela oculta sandboxada;
  `:186-194` lê o último estado `quadroReview`/`quadroReviewSteps` e o último
  evento `type:'error'`; se os passos não forem inteiro de 1 a 400 ou houver
  erro posterior à revisão → lança **`err.activity.pieceRecording`** com
  `{received: error || describeReceived(steps)}` (`pt-BR.json:655`: `A peça
  retornou {received}; esperadas duas gravações idênticas de 1 a 400 passos.`;
  `en.json:655`: `The piece returned {received}; expected two identical
  recordings with 1 to 400 steps.`); `:197` `bloqueante` = algum aviso com
  `bloqueante === true`; `:195-196` coleta `avisos`/`quadros`; `:200-210` sem
  captura quando `capture:false`. `received` usa `describeReceived` de
  `desk/src/error-detail.mjs` (texto curto seguro até 40 caracteres vira
  `"…"`, caminho/longo vira `string(n)`, objeto `{chave, …}` até 6 chaves).

### Ordem em `publish` — `desk/activity-host.cjs:105-137`

1. `:106` `contentFor(captured, spec)` resolve o rascunho da prévia antes de
   tudo; prévia desconhecida → `err.activity.previewMissing`.
2. `:107-110` **só se `resolved?.peca && scopeIsCurrent(captured)`**:
   - `:108` sem `checkPiece` configurado → `err.activity.pieceRecording` com
     `received: describeReceived(checkPiece)` (`null` por padrão);
   - `:109` `await checkPiece(resolved)` — `pieceBlocked`/`pieceRecording`
     sobem daqui, **antes** de `guard()`, de `mutate` e de qualquer gravação.
3. `:111` **recheca `scopeIsCurrent(captured)`** depois do `checkPiece`:
   se o escopo ainda vale, `await inspect(resolved)` (para peça e spec comum);
   `publishConsoleErrors` sobe aqui, também antes de `guard()`/mutação.
4. `:112-115` `guard()`: escopo mudou → `err.activity.sessionChangedNotPublished`
   (`pt-BR.json:660`/`en.json:660`, "A sessão mudou; a atividade não foi
   publicada."); `toolCallId` vazio → `err.activity.callerMissing`
   (`pt-BR.json:639`/`en.json:639`).
5. `:116-135` `publishResolved`: `guard()` de novo; `current()`; `:124` passa
   `heights: measured.heights` ao `store.publish`; `:125-128` `recordPiece`
   (revisão de peça) chama `checkPiece(resolved, entradas)` com erro das
   entradas engolido (`catch(()=>1)`) e escopo mudado →
   `err.activity.sessionChangedPublishing`; `:129` `commitPiece` só grava
   dentro de `mutate('activity-publish', async()=>{guard();return write()})`;
   `:130` escopo mudado depois do store →
   `err.activity.sessionChangedPublishing` (`pt-BR.json:662`/`en.json:662`);
   `:131` `runtime.remember` falso → `err.activity.documentInvalid`;
   `:132` `activity` inclui `measureFailed:true` se `measured.failed`.
6. `:136` peça (`resolved?.peca`) chama `publishResolved()` direto (sem o
   `mutate` externo; só o `commitPiece` interno muta); spec comum passa por
   `mutate('activity-publish', publishResolved)`. Durante navegação: peça cai
   no `guard()` → `err.activity.sessionChangedNotPublished`; spec comum cai
   no `activityMutate` (`desk-guards-host.cjs:42-44`) →
   `err.busy.operation`.

O `desk/src/boot-host.mts:368-369` liga `measure: spec =>
activityPreview.measure(spec)` e `checkPiece: (spec, entradas) =>
activityPreview.checkPiece(spec, entradas)` no `activityHost`.

## O que mudou no porte

- **`casca-real/cartao-atividades-shim.mjs`**:
  - `:232-248` `TEXTOS_ATIVIDADE` (pt-BR/en) com os textos exatos do catálogo
    fiel para `sessionChangedNotPublished`, `pieceRecording` e
    `publishConsoleErrors`, formatados por `textoAtividade`.
  - `:313-326` `normalizarAlturas` — porta de `normalizeHeights`
    (`desk/activity-store.cjs:145-155`: pares inteiros, 1..24, largura
    1..10000, altura 0..100000, ordenados por largura; fora disso descarta);
    `normalizarStoreAtividades` (`:335,347`) preserva `heights` do item.
  - `:461-469` `escopoVigentePara(scopeRef)` reusa `sessaoMudou()` e
    `escopoAtividade()` (o mesmo `scopeIsCurrent`/`captureScope` já portado,
    sem duplicar); a guarda de `publicarAtividade` passou a usá-lo (`:643-647`).
  - `:593-616` `inspecionarPublicacao` — porta de `inspect`
    (`activity-host.cjs:92-104`): sem `measure` devolve `{}`; erro de console
    → `publishConsoleErrors` com `count` e `first` cortado em 300 (marca
    `chaveCatalogo` para o relançamento, já que o shim fala texto plano e não
    o fio U+E000); falha da medição → `{failed:true}`; devolve
    `{heights, failed}`.
  - `:648-654` em `publicarAtividade`: com `spec.peca` e escopo vigente, sem
    `deps.checkPiece` lança `pieceRecording` com `descreverRecebido(null)`;
    senão `await deps.checkPiece(spec)`; depois **recheca** o escopo e só
    então `await inspecionarPublicacao(spec)` (tudo antes da guarda externa
    da peça e de `mutacaoDeAtividade`). `:673-675` grava `heights`
    normalizadas no item; `:686-688` devolve/emite a atividade com
    `measureFailed:true` quando `medido.failed`, sem gravá-lo no item.
- **`casca-real/peca-shim.mjs`**:
  - `:23,30-45` importa `descreverRecebido` de `figura-shim.mjs` (porta exata
    de `describeReceived`; remove o `valorRecebido` aproximado) e
    `mensagemErroPeca(idioma, chave, args)` com `TEXTOS_ERRO_PECA` pt-BR/en
    (`err.activity.pieceRecording`, `err.activity.pieceBlocked`).
  - `:314-342` `inspecionarRoteiro`: `funcaoRoteiro`/`analisar` dentro do
    mesmo `try` (roteiro com sintaxe inválida ou exceção vira
    `pieceRecording`), valida passos inteiro 1..400 como `inspectPiece`
    (`activity-preview.cjs:191-193`) e usa o catálogo no idioma.
  - `:345-352` `verificarRoteiro` usa `pieceBlocked` traduzido.
- **`casca-real/previsao-shim.mjs`**:
  - `:19-21` `LARGURAS_QUADRO` = `[320, 375, 430, 520, 640, 728, 860, 1000,
    1144]` (as `measureWidths` do núcleo fiel; documentado).
  - `:235-325` `medirAlturas(spec)` — equivalente do `measure` fiel
    (`activity-preview.cjs:283-306`): um iframe oculto via protocolo
    `mesa-activity:`, espera `ready` e assenta cada largura (quiet 300 ms,
    teto 3 s), devolve `{heights: pares, consoleMessages}` ou
    `heights: undefined` sem janela/falha, com o console mapeado como
    `consoleOf` (até 200 entradas de 2.000 caracteres). Sem janela (Node)
    devolve `{heights: undefined, consoleMessages: []}` sem tocar no DOM.
- **`casca-real/shim-boot.mjs`**:
  - `:44,3254-3264` `medirPublicacaoAtividade`: usa `medidor.medirAlturas`
    quando existe; no medidor falso antigo sem ele cai em `medidor.medir` e
    devolve `heights: [[360, altura]]` / `consoleMessages`.
  - `:3437-3458` `activity-publish`/`piece-publish`: **removida** a chamada
    antecipada `verificarPecaExecutor12(payload.spec.peca)` do `piece-publish`
    (que rodava antes do escopo); agora a validação/inspeção ocorre no
    `publicarAtividadeDaPonte` (`publish` da ponte fiel). Respostas incluem
    `measureFailed:true` quando aplicável.
  - `:4006,4020,4026-4035` `inspecionarPecaExecutor12`/`verificarPecaExecutor12`
    e `obterPeca12` usam `mensagemErroPeca`/`idiomaPeca12()` (pt-BR/en).
  - `:4148-4152` `obterCartaoB7` injeta `checkPiece: (spec) =>
    verificarPecaExecutor12(spec.peca)` e `measure: (spec) =>
    medirPublicacaoAtividade(spec)`.
- **`casca.html`**: regenerado 2× pelo gerador oficial (saídas nos gates).
- **Testes novos**:
  - `tests/casca-peca-inspecao-fiel.test.mjs` (389 linhas, 5 testes):
    `checkPiece` valida antes de gravar e devolve `pieceBlocked`/
    `pieceRecording` pt-BR/en (inclusive sintaxe inválida e host sem
    `checkPiece` = `received null`); `checkPiece`/`inspect` só rodam com
    escopo vigente (navegação e `scopeRef` velho pulam ambos), rechecam o
    escopo depois de `checkPiece`, recebem o spec resolvido da prévia e
    recusam prévia vencida antes de `checkPiece`; `inspect` recusa erro de
    console nos dois idiomas (conta só `level==='error'`, corta o primeiro em
    300, aceita log/warning) antes da mutação; falha de infraestrutura publica
    com `measureFailed:true` e item sem o aviso; alturas válidas normalizadas
    vão ao item e sobrevivem a `activityRead`; alturas inválidas → aviso;
    `peca-shim` com erro de sintaxe/execução e bloqueio nos dois idiomas.
  - `tests/casca-peca-inspecao-fiel-shim.test.mjs` (156 linhas, 1 teste):
    shim-boot real em Node com invoke/medidor falsos e `casca-mesa-pedido`:
    `piece-publish` de peça bloqueante durante navegação cai em
    `sessionChangedNotPublished` (não em `pieceBlocked` antes do escopo);
    erro de console do medidor recusa com `publishConsoleErrors` sem gravar;
    peça válida publica, grava documento, indexa `heights: [[360,400]]` e o
    aviso bloqueante fora da navegação devolve `pieceBlocked`.
- **Testes existentes alterados (nenhuma asserção mudou; só fakes/deps de
  preparação)** — motivo fiel:
  - `tests/casca-navegacao-residual.test.mjs:346-348` ganhou `checkPiece:
    async () => 1` no fake do cartão; fiel `desk/activity-host.cjs:107-110`
    recusa publicar peça sem `checkPiece` (`err.activity.pieceRecording`).
  - `tests/casca-b11-fatia12.test.mjs:135-137` ganhou `checkPiece: (spec) =>
    peca.verificarRoteiro(spec.peca, {})`; fiel `desk/activity-host.cjs:107-110`
    e `desk/activity-preview.cjs:229-236`.
  - `tests/casca-b11-r9-quadro.test.mjs:72-74` ganhou `checkPiece: async () =>
    1` (o roteiro fake do mundo R9 não é JS executável); fiel
    `desk/activity-host.cjs:107-110`.
  - `tests/casca-impressao-b11.test.mjs:87-92` o medidor falso ganhou
    `medirAlturas(_spec)` devolvendo `{heights:[[360,321]], consoleMessages}`
    sem mexer em `ultimaLargura`; fiel `desk/activity-host.cjs:111` e
    `desk/activity-preview.cjs:283-306` (o `inspect` do publish chama o
    `measure`, passo novo que o fake antigo não cobria).

## Vermelho / verde

Logs em `/private/var/folders/fm/lz1skly97bd4xw55p7hr9ytr0000gn/T/opencode/`:

- **Vermelho** (`peca-inspecao-fiel-vermelho.log`, 17/12 10:07, cópia
  temporária do HEAD `773e4d5a` em `mktemp` do SSD, com os dois arquivos
  finais de teste e `node_modules` por symlink; apagada no fim): exit 1;
  `ℹ tests 6`, `ℹ pass 0`, `ℹ fail 6`, `ℹ skipped 0`,
  `duration_ms 24276.217375`. Falhas reais: `checkPiece` não era chamado
  (0 != 1); mudança de escopo durante `checkPiece` não recusava; erro de
  console não recusava; `measureFailed` vinha `undefined`; `peca-shim` sem
  tradução/`pieceRecording` em inglês; no shim-boot a peça bloqueante durante
  navegação devolvia `pieceBlocked` em vez de `sessionChangedNotPublished`.
- **Verde fábrica** (`peca-inspecao-fiel-verde.log`, 17/12 10:06): exit 0;
  `ℹ tests 5`, `ℹ pass 5`, `ℹ fail 0`, `ℹ skipped 0`, `duration_ms
  183.151042`.
- **Verde shim-boot** (`peca-inspecao-fiel-shim-verde.log`, 17/12 10:05):
  exit 0; `ℹ tests 1`, `ℹ pass 1`, `ℹ fail 0`, `ℹ skipped 0`, `duration_ms
  24306.8235` (24 s pelo boot com tutor fake, como os testes de impressão).
- **Relacionados** (execução avulsa antes do gate completo):
  `casca-navegacao-residual` 8/8, `casca-navegacao-escopo-fiel` 5/5,
  `casca-b11-fatia12` 22/22, `casca-b11-r9-quadro` 7/7, `casca-estudo`
  49/49, `casca-impressao-b11` 38 testes (37 pass, 1 skipped, 0 fail),
  `casca-navegacao-guarda-fiel` 12/12 — todos exit 0.

## Gates

- **`npm test` inteiro em bash** (`peca-inspecao-fiel-npm-test.log`, 17/12
  10:09): exit 0; `ℹ tests 1110`, `ℹ suites 9`, `ℹ pass 1107`, `ℹ fail 0`,
  `ℹ cancelled 0`, `ℹ skipped 3`, `ℹ todo 0`, `duration_ms 42393.131583`
  (1104 anteriores + 6 novos).
- **`npm run check`** (`peca-inspecao-fiel-check.log`): exit 0; `check:
  sintaxe ok em 418 arquivos.` (416 anteriores + 2 testes novos).
- **`npm run verify:fidelidade`** (`peca-inspecao-fiel-fidelidade.log`): exit
  0; `verify:fidelidade: ok — 673 arquivos conferem com desk/src v1.5.3
  (nenhum byte divergiu).`
- **Gerador 2×** (`peca-inspecao-fiel-gerador1.log` e `…-gerador2.log`):
  1ª `gerar-shim-casca: CSP sha256-m3Rx0omGYYWNvn8Fv9AtIFc+IXi7iFMIS0oxrPAJSA4=
  -> sha256-iFGzU7kfiyj1pD8IxcSTj1C9oWIWl2f6yy3KA874rhA= (3 ocorrências)`;
  2ª `gerar-shim-casca: shim inalterado
  (sha256-iFGzU7kfiyj1pD8IxcSTj1C9oWIWl2f6yy3KA874rhA=)`. `casca.html`
  `sha256 af17a3540880499d288cc06f279fa5adcb826702d14a3a12d7ef928387f02e23`;
  bloco embutido conferido com `node -e "new Function(...)"` (1.765.193
  bytes).
- **`git diff --check`**: exit 0. Nenhum diretório temporário ficou.

## Lacunas / observações

- **Sem app/fiel/build/WebKit real por regra**: a prova é o shim real em Node
  com invoke/medidor falsos e a fábrica do cartão em Node; o iframe
  `medirAlturas` no WKWebView real (settle de cada largura e console do
  protocolo) não foi exercitado nesta fatia — o medidor falso cobre o
  contrato `{heights, consoleMessages}` e o caminho sem janela devolve
  `heights: undefined`.
- **`recordPiece` de revisão de peça** (`desk/activity-host.cjs:125-128`): o
  porte não tem o fluxo de revisão com estado carregado do store fiel
  (`activityId`/`revisedPieceState`); o `checkPiece` portado cobre a
  publicação de peça (e o callback `recordPiece` fica sem equivalente no
  `publicarCopiaAtividade`, que segue `publishCopy` sem validação, como
  antes).
- **`guard()` sem `callerMissing`**: `desk/activity-host.cjs:114`
  (`err.activity.callerMissing`) continua não portado (lacuna anterior à
  fatia; `publicarAtividade` aceita `toolCallId` vazio, e o caminho de prévia
  do renderer não sintetiza `previa:…` como a fiel).
- **Pós-store**: a revalidação `err.activity.sessionChangedPublishing` depois
  do store (`:127,130`) e o `err.activity.documentInvalid` do
  `runtime.remember` (`:131`) não foram adicionados nesta fatia; os passos
  pedidos (`checkPiece`/`inspect`) rodam antes da guarda/mutação/write como
  na fiel.
- **Alturas/legado**: `heights` é preservado nos itens próprios da loja do
  porte; itens legados (`lerAtividadesLegadas`) não copiam o campo. O
  medidor falso antigo sem `medirAlturas` cai em `medidor.medir` e reporta a
  largura sintética 360 (só para fakes; o medidor real usa as 9 larguras do
  núcleo).
- **Rust**: não mudou; `cargo test` não rodado e nenhum cache/target apagado.

## Progresso datado

- 17/12/2026 09:45 BRT — regras, skills, fiel e porte lidos; worktree
  conferida em `773e4d5a`.
- 17/12/2026 09:57 BRT — 6 testes comportamentais escritos; vermelho real
  0/6 na cópia do HEAD.
- 17/12/2026 10:05 BRT — passos `checkPiece`/`inspect`, catálogo bilíngue,
  alturas/`measureFailed` e fiação do shim-boot portados; verde 5/5 + 1/1.
- 17/12/2026 10:06 BRT — fakes dos testes existentes ajustados (sem mudar
  asserções); relacionados 7 arquivos verdes.
- 17/12/2026 10:08 BRT — `casca.html` regenerado 2× (2ª inalterada);
  `check` 418; `verify:fidelidade` 673.
- 17/12/2026 10:09 BRT — `npm test` 1110/1107/0/3; relatório e commit local
  sem push.
