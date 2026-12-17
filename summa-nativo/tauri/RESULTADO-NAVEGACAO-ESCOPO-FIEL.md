# Resultado — navegacao-escopo-fiel (17/12/2026)

Worktree `/Volumes/Hd 1tb/summa-slices/restauro-curso-fiel`, branch
`t3/navegacao-escopo-fiel` criado de `07bcd6c2` (`t3/navegacao-guarda-fiel`),
sem mesclar. Sem subagentes, sem stash, sem push, sem trailer, sem build, sem
app/fiel, sem rede real, sem dados reais. `ESTADO.md`, `PARIDADE.md`,
`casca-real/src`, `scripts/semente-*`, `scripts/guarda-sementes*`,
`scripts/estado-travado/` e `testes-janela/` intocados. `node_modules` segue
como estava (sem `npm install`/`ci`); `package.json`/lock intocados. Rust não
mudou; `cargo test` não rodado. Fiel só leitura em `~/Developer/summa/desk`.

## Premissa que não bateu (registrada antes do porte)

O RESULTADO anterior dizia que `activityScopeIsCurrent` e o `scopeIsCurrent` do
`materialPreviewHost` "não têm hosts correspondentes completos no porte". Na
verdade:

- **Atividade**: o host existe (`casca-real/cartao-atividades-shim.mjs`), só
  não consultava a navegação nem tinha o `activityMutate` fiel. Portado.
- **Prévia do material**: o `materialPreviewHost` **não existia** no porte —
  `desk.materialPreview`/`materialPreviewCancel` caíam no Proxy/stub nomeado
  (D11 do R12, dono: fatia-19 D2; `free-study-pdf.mjs` chamava o stub e o
  `verifyPdf` retornava em silêncio). Para haver o que portar, o host mínimo
  foi criado em `casca-real/material-previa-shim.mjs` (porta de
  `desk/material-preview-host.cjs`) sobre o MESMO gerador do save
  (`casca_material_gerar_pdf` via `gerarRelatorioPdf`, extraído de
  `livre-materiais.mjs` sem duplicar).

## Linhas da fiel: o que verifica, quando e o que acontece se falhar

### (a) Escopos falsos durante `live.navInFlight`

**`activityScopeIsCurrent` — `desk/src/boot-host.mts:261`** (usado em
`:274,277` pela proposta de revisão — já portado em `revisao-shim.mjs:205-212`
— e em `:368` pelo `activityHost`):
`!live.quitting && !live.navInFlight && courseId && conversationId &&
(freeSessionId só na Livre) && generation`.

- **`current()` — `desk/activity-host.cjs:40-46`**: toda chamada a
  `activity-scope` (`:168` `activeScope`) e `activity-list` (`:167` `list`)
  captura o escopo e revalida. Navegação em voo → `scopeIsCurrent` falso →
  **erro** `err.session.changed` ("A sessão mudou.").
- **`requireScope(payload)` — `desk/activity-host.cjs:49-53`**: canais
  `activity-read` (`:163`), `activity-state-get` (`:175`) e o começo de
  `activity-state-save` (`:177`) e `publishPreview` (`:142`). Escopo não
  vigente (inclusive navegação) → **erro** `err.activity.sessionChangedReopen`
  ("A sessão mudou; reabra a atividade.").
- **`stateSave` — `desk/activity-host.cjs:176-182`**: depois do `requireScope`,
  `mutate('activity-state', …)` = `activityMutate`
  (`desk-guards-host.cjs:42-44`): espera `freeMutation` terminar (**adiamento**,
  sem erro) e então `freeMutate`/`beginFreeMutation` (`:23-28`), que recusa
  `navInFlight` com **erro** `err.busy.operation` ("Aguarde a operação em
  andamento terminar."). Dentro da exclusão revalida o escopo
  (`:179`): mudou → **erro** `err.activity.sessionChangedNotSaved` ("A sessão
  mudou; o estado não foi salvo.").
- **`publish` — `desk/activity-host.cjs:105-138`**: `contentFor` primeiro;
  `inspect`/`checkPiece` só se o escopo ainda vale; `guard()` (`:112-114`)
  lança `err.activity.sessionChangedNotPublished` ("A sessão mudou; a atividade
  não foi publicada."); depois do store, `:127/:130` lançam
  `err.activity.sessionChangedPublishing` ("A sessão mudou durante a
  publicação."). Para spec comum, `mutate('activity-publish', publishResolved)`
  = `activityMutate` → durante navegação **erro** `err.busy.operation` (do
  `beginFreeMutation`), durante mutação Livre **adiamento** até ela acabar.
  Peça (`resolved?.peca`) não passa pelo `activityMutate` (só o `commitPiece`).
- **`publishPreview` — `desk/activity-host.cjs:141-150`**: `requireScope` →
  navegação em voo **erro** `err.activity.sessionChangedReopen`. **`publishPreviewResult`
  — `:152-166`**: chama `publish`; erro vira `publishError` no resultado
  (**erro devolvido**, a prévia não some).

**`scopeIsCurrent` do `materialPreviewHost` — `desk/src/boot-host.mts:381-388`**
(`:384`: `!live.quitting && !live.navInFlight && courseId && session &&
freeSessionId`):

- **`preview` — `desk/material-preview-host.cjs:54-69`**: valida o payload
  (`assertPreviewPayload` `:28-34`, campos `:13-20`); captura o escopo e checa
  em `:59` → navegação em voo (ou curso/sessão/Livre mudados) **erro**
  `err.session.changed` ("A sessão mudou."). Depois do `renderPdf`, `:64`
  recheca (pedido superado, `signal` abortado ou escopo mudou durante o
  render) → **erro** `err.preview.cancelled` ("Prévia cancelada; gere
  novamente."). Cancelar (`material-preview-cancel`, `:71-78`) é **silêncio**
  para o pedido em voo (ele cai no `err.preview.cancelled`) e devolve
  `{cancelled}`.

### (b) Timer de backup — `desk/main.cjs:287-289`

`setInterval(…, 60000)` com `if(freeMutation||navInFlight||quitting)return;`
antes de `backupHost.auto()`. Durante mutação Livre ou navegação: **silêncio**
(não chama `auto()`, não lança, não loga — o adiamento é só para o próximo
tique). Fora disso chama `auto()`, cujos erros (salvo "Pare a resposta"/"Aguarde")
vão para o log de backup. O `auto()` fiel roda em `guarded`/`freeMutate`.

### (c) `review.bookReferenceExists` antes das guardas — `desk/study-records-host.cjs:107-128`

- `:117`: `if(addingBook && !review.bookReferenceExists(runtime,bookRef)) throw
  Error(message('review.error.bookMissing'))` — só no `add` de livro
  (`mode==='add' && courseId===ref.path`); **antes** de `assertNoFreeMutation`
  (`:119`) e `assertNoNav` (`:120`). Falha → **erro** "O livro deste cartão não
  está mais no Livros. Nada foi gravado." (pt-BR; en "This card's book is no
  longer in Books. Nothing was saved."), mesmo com navegação/mutação em voo.
- `bookReferenceExists` (`desk/review.cjs:150-158`): `isBookKey` (`:140`,
  `^livro:[a-f0-9]{64}$`) e, em `runtime/livros/<id>`, pasta + `livro.pdf` +
  `indice.json` regulares (`lstatSync`).
- `edit`/`remove` de livro **não** exigem o livro (continuam e caem só nas
  guardas de mutação/navegação, como a fiel).

## O que mudou no porte

- **`casca-real/cartao-atividades-shim.mjs`**:
  - `:234` `mutacaoDeAtividade` — porta do `activityMutate`
    (`desk-guards-host.cjs:42-44`) reusando a loja já portada:
    `mutacaoAtiva`/`esperarMutacao`/`comMutacao` de `livre-metodos.mjs`
    (injetados pelo shim-boot; fakes antigos sem eles ficam como antes).
    Navegação em voo pula a espera e deixa o `comMutacao` recusar com
    `err.busy.operation` (o fiel recusa no `beginFreeMutation`, não espera a
    troca); mutação Livre em voo espera e conclui.
  - `:411` `activityScope` e `:430` `activityList`: navegação em voo →
    `A sessão mudou.` (`err.session.changed`).
  - `:460` `activityRead` e `:502` `activityStateGet`: navegação em voo →
    `A sessão mudou; reabra a atividade.` (`requireScope`).
  - `:510` `activityStateSave`: checagem de entrada (`requireScope`) e, dentro
    de `mutacaoDeAtividade('activity-state')`, revalidação → `A sessão mudou; o
    estado não foi salvo.` (`err.activity.sessionChangedNotSaved`).
  - `:539` `publicarAtividade`: porta do `publish` fiel — `guard()` dentro de
    `mutacaoDeAtividade('activity-publish')` (escopo recapturado e comparado
    com o `scopeRef` do chamador; store relido dentro da exclusão).
  - `:602` `activityPublishPreview` (canal do renderer = `publishPreview`
    fiel): `requireScope` antes de resolver o rascunho (navegação →
    `A sessão mudou; reabra a atividade.`).
  - `:1047` `capturarEscopoAtividade` (escopo cru = `captureActivityScope`
    fiel) e `:1050` `publicarAtividadeDaPonte` (o `publish` da ponte, sem o
    `requireScope` do canal do renderer).
- **`casca-real/material-previa-shim.mjs`** (novo, 130 linhas): porta de
  `material-preview-host.cjs` — `PREVIEW_FIELDS`/`assertPreviewPayload`
  (`:13-34`), `previa` (`:98`: escopo antes do render → `A sessão mudou.`;
  depois do render/cancelamento/superado → `Prévia cancelada; gere
  novamente.`), `cancelar` e `cancelamento` (`:122`, valida `requestId`
  `string(0..64)`), mensagens pt-BR/en.
- **`casca-real/livre-materiais.mjs`**: `:231` `gerarRelatorioPdf` extraído de
  `gerarBytesPdf` (`:253`) e exportado (`:701`) — save e prévia usam o mesmo
  caminho de `casca_material_gerar_pdf` (mesmas conferências de relatório,
  teto e assinatura).
- **`casca-real/shim-boot.mjs`**:
  - `:2134` `sha256HexBytes` (reusado em `:2204` e na prévia `:6161`).
  - `:3125` `textoLivroSumiu` e `:3131` `livroReferenciaExiste` injetados em
    `criarMetodosEstudo`: `casca_livros_listar` (índice) + `casca_stat_simples`
    de `<dir>/livros/<id>/livro.pdf`.
  - `:4074` `obterCartaoB7` injeta `emNavegacao`/`mutacaoAtiva`/
    `esperarMutacao`/`comMutacao` de `livreSessoes`.
  - `executarPedidoMesa` (`activity-preview`/`activity-publish`/
    `piece-publish`) usa `capturarEscopoAtividade` + `publicarAtividadeDaPonte`
    (o `publish` da ponte fiel; no `activity-preview` o erro continua virando
    `publishError`).
  - `:6117` timer de backup (`backupPreguicoso`) pula em silêncio quando
    `livreSessoes.mutacaoAtiva() || livreSessoes.navegacaoAtiva()`.
  - `:6141-6179` `escopoPreviaMaterial`/`escopoPreviaMaterialVigente` e
    `deskReal.materialPreview`/`materialPreviewCancel` ligados ao host novo
    (`escopoVigente`: `!navegacaoAtiva()` e igualdade de curso/sessão/sessão
    Livre; `renderPdf` sobre `livreMateriais.gerarRelatorioPdf`).
- **`casca-real/estudo-shim.mjs`**: `:130` `MSG.bookMissing`; `:2051-2055`
  checagem de `livroReferenciaExiste` no `add` de livro antes de
  `afirmarSemMutacao`/`afirmarSemNavegacao` (com `textoLivroSumiu`).
- **`scripts/gerar-shim-casca.mjs`**: `material-previa-shim.mjs` na lista de
  módulos embutidos e no regex de remoção de import; `MODEL_IDS` exposto do
  bloco `src/materials/model.mjs`.
- **`tests/casca-navegacao-escopo-fiel.test.mjs`** (novo, 363 linhas): 5
  testes comportamentais no shim real em Node com invoke fake (um por item; o
  item (a) tem dois — atividade e prévia do material — mais o da ponte com
  `activityMutate`):
  1. atividade durante navegação (`activityScope`/`activityList` →
     "A sessão mudou."; `activityPublishPreview` → reabrir; depois publica);
  2. atividade da ponte com a `criarSessoesLivres` real: navegação recusa
     `err.busy.operation`; mutação Livre espera e publica depois;
  3. prévia do material durante navegação → "A sessão mudou."; fora devolve
     `pdf`/`sha256`/eco; navegação começando durante o render → "Prévia
     cancelada; gere novamente.";
  4. timer de backup (callback de 60 s capturado) não chama `auto()` durante
     navegação nem mutação Livre, e chama fora;
  5. `review-save` de livro: `add` sem livro → "O livro deste cartão não está
     mais no Livros. Nada foi gravado." (inclusive durante navegação, antes de
     `assertNoNav`); `remove` sem livro segue; com livro no Livros grava e,
     durante navegação, recusa `err.busy.switch`.
- **`tests/casca-navegacao-guarda-fiel.test.mjs`**: o fake ganhou `livros` e o
  teste de exceções da mutação Livre passou a ter o livro no Livros (com a
  checagem fiel nova, `review-save` de livro sem livro recusa antes das
  guardas; o teste continua provando que o livro pula `assertNoFreeMutation`).
- **`casca.html`** regenerado 2× pelo gerador oficial. 1ª:
  `gerar-shim-casca: CSP sha256-crrJKtkG+bU1Q+SfLHJVeZhHYjYw63j8ml2v9cXCLLQ= ->
  sha256-wTVdgW/lLgHnOBVdnjAZjdF2gJHz+V3qKDSejpVYT3U= (3 ocorrências)`; 2ª:
  `gerar-shim-casca: shim inalterado
  (sha256-wTVdgW/lLgHnOBVdnjAZjdF2gJHz+V3qKDSejpVYT3U=)`. Arquivo
  `sha256 14eded34a118372c9fa1cdbe7b6500aec3a7b39962f14a4cf3eeb8d2ca123752`;
  bloco embutido conferido com `node --check` (1.754.316 bytes).

## Vermelho / verde

Logs em `/private/var/folders/fm/lz1skly97bd4xw55p7hr9ytr0000gn/T/opencode/`:

- **Vermelho** (`navegacao-escopo-fiel-vermelho.log`, 17/12 08:17, shim do HEAD
  `07bcd6c2` antes das mudanças, com o arquivo final de testes): exit 1;
  `ℹ tests 5`, `ℹ pass 0`, `ℹ fail 5`, `ℹ cancelled 0`, `ℹ skipped 0`,
  `duration_ms 574.958417`. Falhas reais: atividade (sem recusa), ponte
  (`capturarEscopoAtividade` ausente), prévia (stub não rejeita), timer
  (chamou `casca_copia_config_ler` 1 vez durante a navegação), livro
  (`review-save` sem livro não rejeitou).
- **Verde** (`navegacao-escopo-fiel-verde.log`, 17/12 08:23): exit 0;
  `ℹ tests 5`, `ℹ pass 5`, `ℹ fail 0`, `ℹ cancelled 0`, `ℹ skipped 0`,
  `ℹ todo 0`, `duration_ms 407.032792`.
- **Relacionados** (`navegacao-escopo-fiel-relacionados.log`, 17/12 08:23): 26
  arquivos (guarda-fiel, ggb-livre-restante, r9-quadro, r2/r4/r5/r10/r11/r12/
  r12-followup/r16, biblioteca-restante, fatia10/12/19, editor p0/p1/p2,
  config, estudo, notas-args, menus-conferir, i18n-p1, b9, r3-backup,
  impressao-b11): exit 0; `ℹ tests 332`, `ℹ pass 331`, `ℹ fail 0`,
  `ℹ skipped 1`.

## Gates

- **`npm test` inteiro em bash** (`navegacao-escopo-fiel-npm-test.log`,
  17/12 08:25): exit 0; `ℹ tests 1094`, `ℹ suites 9`, `ℹ pass 1091`,
  `ℹ fail 0`, `ℹ cancelled 0`, `ℹ skipped 3`, `ℹ todo 0`,
  `duration_ms 82881.421708` (1089 anteriores + 5 novos).
- **`npm run check`** (`navegacao-escopo-fiel-check.log`): exit 0;
  `check: sintaxe ok em 412 arquivos.` (410 anteriores + módulo novo + teste
  novo).
- **`npm run verify:fidelidade`** (`navegacao-escopo-fiel-fidelidade.log`):
  exit 0; `verify:fidelidade: ok — 673 arquivos conferem com desk/src v1.5.3
  (nenhum byte divergiu).`
- **Gerador 2×** (`navegacao-escopo-fiel-gerador1.log` e `…-gerador2.log`):
  saídas acima, exit 0 em ambas.
- **`git diff --check`**: exit 0. Rust não mudou; `cargo test` não rodado.

## Lacunas / observações

- **Sem app/fiel/build/rede por regra**: a prova é o shim real em Node com
  invoke fake e estado sintético; o WKWebView/janela escondida real
  (`casca_material_gerar_pdf`), o renderer `free-study-pdf.mjs` desenhando as
  páginas da prévia com pdf.js e o app da fiel não foram exercitados.
- **`quitting`**: fiel `activityScopeIsCurrent` (`boot-host.mts:261`),
  `scopeIsCurrent` do material (`:384`) e o timer (`main.cjs:287`) também
  consideram `live.quitting`; o shim do porte não tem estado de encerramento
  equivalente — vale só `navegacaoAtiva`/`mutacaoAtiva`.
- **Atividade — identidade do escopo**: o port segue comparando
  `conversationId`+`generation` via `scopeRef`; `freeSessionId` não entra no
  escopo de atividade do port (como antes). A navegação em voo agora é
  consultada em todos os canais de atividade.
- **Atividade — peça**: no fiel, `publish` de peça (`resolved?.peca`) não passa
  pelo `activityMutate` (só o `commitPiece`); no port a peça publica pela mesma
  `mutacaoDeAtividade('activity-publish')`. Durante navegação a peça recusa
  `err.busy.operation` no port; na fiel (sem mutate) o `guard()` lançaria
  `err.activity.sessionChangedNotPublished`. Fora da navegação o resultado é o
  mesmo (espera mutação Livre e publica).
- **Atividade — espera da mutação**: `esperarMutacao` do port acorda no fim de
  mutação OU de navegação (`acordarEsperasMutacao` nos dois `finally`). Com
  mutação E navegação ativas ao mesmo tempo, o fiel espera a mutação e então
  recusa com `err.busy.operation`; o port recusa `err.busy.operation` na hora
  (mesmo erro, sem esperar). Se a navegação começar no meio da espera de uma
  mutação, o despertar pode ocorrer no fim da navegação com a mutação ainda
  ativa e o `comMutacao` recusa `err.busy.operation` em vez de continuar
  esperando (o `while(freeMutation)` fiel).
- **Prévia do material**: `templateHash` volta `null` (o relatório da página de
  impressão do porte não expõe `MATERIAL_TEMPLATE_VERSION`; o renderer aceita
  ausente em `free-study-pdf.mjs:342`); `allowSender`/`err.ipc.senderDenied`
  não existe no shim (não há IPC a validar; `desk` é o preload); o shaping do
  relatório aceita `model`/`options` (chaves reais de `material-print.mjs:138-139`)
  e `modelo`/`opcoes` (falsos dos testes). A prévia não passa por
  `freeMutate` (como a fiel: bytes transitórios), só pelo `scopeIsCurrent`.
- **`bookReferenceExists`**: fiel usa `lstatSync` (symlink não conta); o port
  confere `casca_livros_listar` (exige `indice.json`) + `casca_stat_simples`
  de `livro.pdf` (metadata segue symlink). A diferença de symlink não foi
  exercitada. `edit`/`remove` de livro seguem sem exigir o livro, como a fiel.
- **`casca.html`**: alteração é só o shim embutido regenerado (CSP novo);
  nenhum outro arquivo do renderer mudou.

## Progresso datado

- 17/12/2026 08:15 BRT — regras, skills, fiel e porte anterior lidos; branch
  `t3/navegacao-escopo-fiel` criado de `07bcd6c2`; premissa do
  `materialPreviewHost` ausente registrada.
- 17/12/2026 08:17 BRT — 5 testes comportamentais escritos; vermelho real 0/5
  no shim do HEAD.
- 17/12/2026 08:23 BRT — escopos de atividade, prévia do material, timer de
  backup e `bookReferenceExists` portados; verde 5/5; relacionados 331/331.
- 17/12/2026 08:25 BRT — `npm test` 1094/1091/0/3; `check` 412;
  `verify:fidelidade` 673; `casca.html` regenerado 2× (2ª inalterada).
- 17/12/2026 08:27 BRT — relatório e commit local sem push.
