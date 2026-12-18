# Resultado — atividades-lacunas-2 (18/12/2026)
Worktree `/Volumes/Hd 1tb/summa-slices/restauro-layout-fiel`, branch `t3/atividades-lacunas-2`
criada de `7d26ee69c647ecc214952eb15cd3f3deb97b13c8`. Sem subagentes, `npm install`,
app/captura, dados reais, `casca-real/src` editado ou Rust alterado; sem trailer.
Commits (um por grupo): A `c93e0c24` (escopo); B `96f7ebab` (ordem do publish/
`previewMissing`); C `3e1d467f` (overlay/ordem id×índice); D
`31f568d47f2a06d6d1b122ca4b5d20312e38832e` (coluna, `piece-inspect`, picks).
Lista do §3 do RESULTADO-ATIVIDADES-ERROS-FIEL conferida em `git -C ~/Developer/summa
show v1.5.3:desk/...`: itens 1, 2, 6, 9, 13, 15, 16, 18, peça 2 e peça 3 corretos.
## A. Escopo (cartões 1, 2)
- `cartao-atividades-shim.mjs`: escopo estabelecido guarda snapshot + `scopeRef`
  `crypto.randomUUID()` como `current()`/`invalidate()` (`desk/activity-host.cjs:40-53,215`);
  `requireScope` valida `scopeRef` e escopo vigente (`:49-52`); conversa, curso,
  `freeSessionId` (Livre) ou geração nova invalidam; `activityScope`/`activityList`
  lançam `err.session.changed` pt/en (`desk/src/locales/{pt-BR,en}.json:1024`).
- Quem chama `invalidate()` na 1.5.3: `desk/main.cjs:450` (before-quit),
  `desk/tutor-bridge-host.cjs:109` (`stopBridge`, geração++ `:110`) e `:141`
  (`parkBridge`). Pontos no porte: `descarregarEFechar` (sem geração++),
  `trocarSessaoAtual`, `trocarCursoLivre`, `aplicarHidratacaoLivre`, `abrirLegado`,
  `adotarPromocao`, `aoSalvarConfig` (`boot-ipc-host.mts:153`), `pararPonte` do relink
  (`tutor-relink.cjs:22`) e `geracaoAtividade` injetada no cartão.
- Prova dos chamadores do renderer (`casca-real/src` intocável): `activity.mjs:98-120`
  zera `host.scope` e consulta `desk.activityScope()` em `refreshScope()`, chamado em
  `attach()` (`:407`), `desk-history-rendered` (`:385-397`), `desk-conversation-changed`/
  `desk-workspace` (`:376-380,407-412`); `handleActivityEvent` relê `getScope()` (`:301-310`).
  Eventos disparados por `state.mjs:530,599`, `session-labels.mjs:79`, `chat.mjs:188`.
  `activityList` é fresco em `quadro-pieces.mjs:45` e `chat.mjs:196`; `hydrateSlot` usa
  evento/lista/`host.scope`, `activityRead` (`activity.mjs:265`) devolve
  `read.item.scopeRef` (`:273`) usado por `activityStateGet` (`:283`);
  `chat-preview-fallback.mjs:67,77` pede `activityScope()` fresco por chamada e checa
  `stillHere()` antes/depois. Único cache é `ctl.scopeRef` do cartão aberto
  (`activity-card-dom.mjs:149`) para `activityStateSave` (`activity-frame.mjs:107-113`):
  cartões antigos são limpos/parados no `desk-history-rendered` após o refresh
  (`activity.mjs:385-397`); save atrasado do antigo falha no host e vira retry de erro
  (`activity-frame.mjs:63-94`), nunca grava na conversa nova.
## B. Publicação (cartões 9, 13)
- `publicarAtividade`: prévia (`contentFor`/`resolveDraft`, `activity-host.cjs:57-64,106`)
  → medição (`checkPiece`/`inspect`, `:107-111`) → guarda (`:112-115`) → escopo
  (`current()`, `:119`) → alvo de revisão (`:121-123`) → normalização
  (`desk/activity-store.cjs:453`). Spec inválido em navegação/console/guarda cai no erro
  de escopo/medição/guarda antes do `BAD_SPEC`; `activityId` inválido continua
  `badRevision` depois da guarda e antes do alvo.
- `publishPreview` (`activity-host.cjs:141-148`): só aceita `previaId` string (senão
  `''`); malformado/ausente vira `err.activity.previewMissing` com `describeReceived`
  pt/en (`previewIdInvalid` fica só na ponte, `activity-bridge.cjs:102-107`).
## C. Estado (cartões 6, 15)
- `stateOverlay` em memória (`activity-store.cjs:314-317,538-539,559-565`) em
  `activityStateGet`/`activityStateSave` e na loja do quadro (`estadoDeItem`/
  `gravarEstadoItem`): save publica no overlay antes da escrita, teto 512 descarta o
  mais antigo, falha de `gravar_state` remove a entrada e `stateGet` prefere o overlay.
- `itemComIndiceAtividade` carrega o índice antes de validar id/versão
  (`activity-store.cjs:437-440,533-537,550-553`): índice corrompido vence `BAD_INPUT`.
## D. Coluna e peça (cartões 16, 18; peça 2, 3)
- `activityColumn`: default 360, `Math.round(Number(...))`, aceita só 200..2000 (fora
  mantém) e devolve `{width}` (`activity-host.cjs:183-187`); aceita número do renderer
  do porte e `{width}` do host fiel.
- `piece-inspect`: por id lê `lojaAtividades.listar`/`ler`; peça ausente/sem `peca` é
  `ActivityStoreError('MISSING', invalidValue('pecaId', ...))`; entrada não declarada é
  `ActivityStoreError('BAD_INPUT', invalidValue('entradas', ...))` antes do roteiro;
  `pecaId` volta no resultado por id (`activity-host.cjs:198-214`).
- `montarPayloadPeca`/`montarPayloadVerPeca` usam `normalizarSpecAtividade`
  (`activity-piece.cjs:16-26,53-55`; `activity-store.cjs:116-140`): trim de
  title/objective, ordem title→objective→alternativeMarkdown→peca, nomes de campo e
  teto 64 KiB. Hash de título sem espaços nas pontas provado igual ao JSON/sha256
  canônicos anteriores (`activity-piece.cjs:24`).
## Testes novos e prova vermelho → verde
Novos: `tests/casca-atividades-lacunas-2-{escopo,publicacao,estado,peca,shim}.test.mjs`
(10 unitários + 1 shim). Vermelho em `7d26ee69` (`atividades-lacunas-2-vermelho.log`):
```
✖ escopo A: scopeRef novo por escopo; antigo não volta à mesma conversa/curso; invalidar e geração
✖ escopo A: err.session.changed nos dois idiomas em activityScope e activityList durante navegação/encerramento
✖ publicação B: ordem prévia → medição → guarda → escopo → alvo de revisão → normalização
✖ publicação B: publishPreview com previaId malformado ou não-string vira previewMissing nos dois idiomas
✖ estado C: overlay em memória no stateGet/stateSave (em voo, falha de escrita e leitura do disco)
✖ estado C: overlay em memória tem teto 512 (descarta o mais antigo)
✖ estado C: índice é carregado antes de id/versão em read/stateGet/stateSave
✖ coluna D: activityColumn arredonda, limita 200..2000, mantém default 360 e devolve {width}
✖ peça D: piece-inspect recusa peça ausente (MISSING) e entradas desconhecidas (BAD_INPUT)
✖ peça D: montarPayloadPeca/VerPeca por normalizarSpecAtividade (trim, 64 KiB, ordem/nomes e hash preservado)
ℹ tests 10 / ℹ pass 0 / ℹ fail 10
```
Shim em `7d26ee69` (`-shim-vermelho.log`): `1 test, 0 pass, 1 fail` (`saveConfig
invalida o escopo`). Verde (`-verde.log`): `tests 10, pass 10, fail 0`;
`-shim-verde.log`: `tests 1, pass 1, fail 0`. (O assert de hash preservado é guarda
de regressão e passa nos dois lados; o restante do teste quebra em `7d26ee69` pelo trim.)
## Testes existentes ajustados (fixavam comportamento errado)
1. `tests/casca-atividades-loja-fiel.test.mjs:335-340` esperava `previewIdInvalid` em
   `activityPublishPreview` malformado; agora `previewMissing`
   (`desk/activity-host.cjs:141-148`; locales `pt-BR.json:653`/`en.json:653`).
2. `tests/casca-navegacao-escopo-fiel.test.mjs:242-250` reusava `scopeRef` antes de
   navegação/`saveConfig`; agora prova recusa do antigo e publicação com escopo novo
   (`desk/activity-host.cjs:40-46,53`; `boot-ipc-host.mts:153`; `tutor-bridge-host.cjs:109-110`).
3. `tests/casca-sem-semente-porte.test.mjs:152` usava `scopeRef` de outro host em
   cartão reaberto; agora obtém escopo do host reaberto e exige `scopeRef` novo
   (`desk/activity-host.cjs:36,40-48`).
Adicionado teste em `tests/casca-navegacao-residual.test.mjs` (volta à mesma sessão
Livre + `saveConfig`).
## Gates
- Gerador 2×: `shim inalterado (sha256-NM0Yy3jRg/DDbczzQbT9meVO3QsCoB4XnpC4vJ20Rbg=)`;
  `casca.html` regenerado no commit D.
- `npm run check`: exit 0; sintaxe 556 arquivos; `guarda-sementes: ok` (58 allowlist,
  148 declarações).
- `npm test`: exit 0; `tests 1615`, `pass 1612`, `fail 0`, `skipped 3`, `69754 ms`.
- `verify:fidelidade`: exit 0; `673 arquivos conferem com desk/src v1.5.3`.
- `test:tear`: exit 0; `200/200 passed, 0 failed (2400 steps)`.
- `git diff --check`: exit 0. Rust não alterado; `cargo test` não rodado.
- CI: run `50237291367` (`https://github.com/FariaDev/Experimentos/actions/runs/50237291367`),
  commit `a3bf51b44ff15df07cc200ade969e1469186e1dc`: `conclusion: success`
  (todos os jobs verdes; o run anterior `50235843522` foi substituído pelo concurrency).
## Lacunas
- Sem app/WebKit/captura por regra; prova é o shim real em Node e os testes.
- `piece-inspect` mantém a limitação existente de não capturar a folha (sem janela
  oculta); devolve passos/avisos/quadros/entradas e agora `pecaId` por id.
- Itens do §3 fora do pedido (fusão com legado, `dirCache`, formato dos comandos Rust,
  textos marcados, `allowSender`, `stateGet` sem clone) ficaram intactos de propósito.

## Resync sobre `bca9d4a7` (orquestradora 5, 18/12)
- A seção A listava pontos de `invalidate()` um a um. Com `ses_local_N` mesclado, o porte já zera o connect em cada
  `stopBridge`; agora o mesmo ponto derruba o escopo de atividade (`aoPararPonte`, `apoio-shim.mjs`), como
  `tutor-bridge-host.cjs:104-110`. As chamadas avulsas saíram; resta só a do `before-quit` (`main.cjs:450`).
- Isso cobre dois pontos que faltavam: cancelar a chamada ao tutor (`tutor-session-ipc.cjs:101-109`) e restaurar backup
  (`main.cjs:271`). Teste: `casca-atividades-lacunas-2-shim.test.mjs`, vermelho só com o merge.
