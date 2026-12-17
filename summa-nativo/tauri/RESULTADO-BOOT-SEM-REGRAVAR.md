# RESULTADO — boot não regrava as lojas (boot-sem-regravar)

17/12/2026. Worktree `/Volumes/Hd 1tb/summa-slices/boot-sem-regravar`, branch
`t3/boot-sem-regravar`, base `9f00a094`. Pedido:
`/Volumes/Hd 1tb/summa-slices/orq5/pedido-boot-sem-regravar.md`.

## 1. Fiel (`~/Developer/summa/desk`, só leitura): quando o boot grava cada loja

Conferido também rodando os módulos vendorizados
`casca-real/src/study-data/{statistics,review-schedule}.cjs` em node sobre um
runtime temporário com o preset `plano-congelado` (sem app, sem tocar em
`desk/`).

### `review-schedule.json`

- **Boot do Caderno**: o renderer chama `studyReviewToday()` no
  `desk-layout-ready` (`src/header-tabs.mjs:73`; também `src/review.mjs:126`).
  No main: `src/study-data/services.cjs:121-135` (`reviewToday`) →
  `syncReview` (`:58`) → `schedule.sync(runtime, {courseId, today, exists,
  allowed, items: review.readItems(...)})`; `syncBookReviews` (`:59-63`) para
  livros (vazio no preset).
- **Quem grava**: só `review-schedule.cjs:316-321` (`if (changed)
  writeStore`). `readStore` (`:164-189`) normaliza em memória (`normalizeItem`
  `:142-162`: ordem `id, question, attempt, [solution], difficulty, errorKind,
  ref, interval, reps, lapses, due, lastResult, history, createdAt,
  updatedAt, active`; `lastResult` nulo vira `''`; `ref` só
  `{name, page, path, [exercise]}` — **sem `refState`**, que é campo de
  exibição em `viewOf` `:236-245`; `errorKind` normalizado para `'none'`).
- **Quando NÃO grava**: `sync` (`:275-323`) só marca `changed` se (a) entrou
  item novo (`itemFromChecklist` `:249-271`, vencendo hoje), (b) algum campo
  do checklist mudou (`question, attempt, solution, difficulty, ref,
  errorKind, active`, `:291-296`) ou (c) um item ativo saiu do Caderno
  (`:309-314`). No preset `plano-congelado` os 4 itens já batem em todos esses
  campos: **não grava** (bytes intactos). `writeStore` (`:191-203`) usa
  `JSON.stringify(store, null, 1) + '\n'`.
- `sync` não persiste id legado migrado nem normalização em memória quando
  nada do checklist mudou (o `readStore` migra/normaliza em memória e o
  arquivo fica como está).

### `study-stats.json`

- **Gatilho do boot (janela visível)**: `main.cjs:195`
  `win.on('show'/'restore', () => studyServices.lifecycle('show'))` →
  `services.cjs:158` → `statistics.cjs:483-499` (`recordLifecycle`). É essa a
  gravação de boot que vira `meta.frozen: true → false`:
  `:492-493` (`if (kind === 'resume' || kind === 'show') store.meta.frozen =
  false`) e `:497` (`writeStore`). O `recordLifecycle` também move todos os
  `meta.beats` para `at` (`:491`), grava `meta.lifecycle = {kind, at}`
  (`:494`), troca `meta.boot` para `{id: PROCESS.id, at: PROCESS.at}`
  (`claimBoot`, `:292`) e acrescenta um id aleatório em `meta.seen` (`:496`).
- **O que é gravado**: `readStore` (`statistics.cjs:151-237`) normaliza para
  `freshStore()` (`:97-115`), que tem `version: 1`, `activity`, `prompts`,
  `usage`, `meta {createdAt, activeAt, resetAt, frozen, beats, timer, boot,
  seen, seenStable}` nessa ordem; `prompts` são refeitos com
  `{id, day, courseId, engine, model, ...cleanAttempt(raw)}` (`:186-193`) e
  `cleanAttempt` (`stats-attempts.cjs:31-35`) só guarda `attempt: 1` e
  `exercise` — **não** cria `question:""`, `correct:false`, `errorKind:""`.
  Para o preset, o arquivo normalizado mantém os mesmos campos e a mesma
  ordem; os bytes só mudam em `meta.frozen`, `beats`, `boot`, `seen` e o
  `meta.lifecycle` acrescentado (voláteis ignorados pela projeção do par).
- **Batimento**: `main.cjs:301` (`createStudyHeartbeat`, 15 s, janela visível,
  sistema acordado e idle < 120 s) → `services.cjs:157` (`beat`) →
  `followCourse` (`:51-57`) e, se o cronômetro está rodando,
  `stats.recordActivity` (`statistics.cjs:345-396`). A linha `:359` só força
  `frozen=false` quando `booted` (`meta.boot.id` de **outro** processo); no
  preset `boot.id` é `''`, então é o `recordLifecycle('show')` que grava
  `frozen:false` — o batimento depois preserva esse valor. `recordActivity`
  grava a loja normalizada (mesma forma acima) quando roda; sem sessão rodando
  `services.beat` retorna antes e **não grava** (`services.cjs:157`).
- **Leituras que não gravam**: `statsSummary`/`summary` só leem
  (`services.cjs:147-154`, `statistics.cjs:601-760`); abrir Estatísticas não
  escreve.

## 2. Causa no porte

- **`review-schedule.json`** (`casca-real/estudo-shim.mjs`, antes):
  `sincronizarAgenda` (linhas ~791-822) comparava
  `JSON.stringify(proximos) !== JSON.stringify(atuais)` depois de
  `normalizarItemAgenda` (`:647-682`) reordenar chaves e preencher
  `errorKind:'none'`, e o próprio `sincronizarAgenda` gravava
  `ref: {...base.ref, refState:'ok'}` dentro do item persistido (campo de
  visão). O arquivo da fiel (sem `refState`, com outra ordem) sempre parecia
  diferente → gravava em todo boot via `studyReviewToday` do renderer.
- **`study-stats.json`** (`casca-real/estudo-shim.mjs`, antes):
  - `storeStatsVazio()` (`:1256-1265`) não tinha `version` (a projeção lia
    `version: null`) e punha `meta.boot` antes de `meta.timer` (ordem da fiel
    é `timer` antes de `boot`).
  - `tentativaLimpa` (`:1216-1227`) acrescentava `question:""`,
    `correct:false`, `errorKind:""` aos prompts.
  - `studyStatsEvent` (`:1648-1652`) ignorava ciclos de vida (`show/hide/...`);
    o `shim-boot.mjs:8765-8772` só tinha o batimento de 15 s, que chamava
    `registrarAtividadeStats` (`:1654-1678`) e regravava a loja **sempre**
    (mesmo sem sessão rodando/janela escondida), sem aplicar o `show` do boot
    → `meta.frozen` ficava `true`.
- **Rust**: não regrava essas lojas no boot. `estudo.rs` só expõe
  `casca_estudo_ler`/`casca_estudo_gravar` (`src-tauri/src/lib.rs:1900-1902`),
  chamados pelo shim; `copia.rs:584` só lê `study-stats.json` para achar o
  `activeAt` mais novo. Nada em Rust mudou.

## 3. O que mudou

- `casca-real/estudo-shim.mjs`:
  - agenda: `normalizarRefAgenda`/`normalizarLogAgenda`/`normalizarItemAgenda`
    seguem `normalizeRef`/`normalizeLog`/`normalizeItem` da fiel (sem
    `refState` persistido, `lastResult` texto `''`, ordem da fiel);
    `lerAgendaStore` preserva `meta {createdAt, lastSync}`; `sincronizarAgenda`
    porta `schedule.sync` (só grava quando checklist mudou, entrou item novo
    ou ativo saiu; `meta.createdAt/lastSync` como a fiel).
  - estatísticas: `storeStatsVazio` com `version: 1` e ordem da fiel
    (`meta.timer` antes de `meta.boot`, `boot: {id:'', at:0}`); `tentativaLimpa`
    porta `cleanAttempt` (sem campos padrão); `studyStatsEvent` passa a tratar
    `freeze/suspend/resume/hide/show` com `registrarCicloVidaStats` (porta de
    `recordLifecycle`: `frozen`, `beats`, `lifecycle`, `boot`, `seen`, grava);
    `registrarAtividadeStats` não grava quando o `followCourse` não deixa
    sessão rodando (como `services.beat`), marca `frozen=false` se `boot` é de
    outro processo e preserva `frozen` caso contrário.
- `casca-real/shim-boot.mjs`: no boot, com a página visível, emite o ciclo
  `show` (`studyStatsEvent({kind:'show'})`) e acompanha
  `visibilitychange` (`hide`/`show`) — equivalente renderer do
  `win.on('show')` da fiel, gravando `meta.frozen:false` no mesmo momento do
  boot.
- `casca.html`: regenerado só pelo gerador (2×; 2ª “shim inalterado”).
- `tests/casca-boot-sem-regravar.test.mjs`: teste comportamental novo (bytes
  antes/depois do boot nos dois lados; fiel via `casca-real/src/study-data/`
  vendorizado em runtime temporário, porte via shim com invoke fake).
- `tests/casca-estudo.test.mjs`: dois fixtures de volume >4 MiB usavam o campo
  `question` em prompts (que a fiel não preserva — `cleanAttempt`); passaram a
  inflar com campo preservado (`engine`/`model`), sem mudar a asserção de poda.
- `PROPOSTA-SUITE-BOOT.diff`: proposta de passo da suíte (ver seção 6).

## 4. Vermelho / verde (saídas reais)

Comando: `node --test tests/casca-boot-sem-regravar.test.mjs`

**Vermelho (antes, arquivos originais de `HEAD`, saída em
`capturas-boot-sem-regravar/vermelho.txt`), exit 1:**

```
✖ boot plano-congelado: porte não regrava review-schedule e grava study-stats como a fiel
✖ batimento sem sessão rodando e janela escondida não regrava study-stats
ℹ tests 2
ℹ pass 0
ℹ fail 2
```

Trechos da falha (o que o teste pegou):
```
AssertionError [ERR_ASSERTION]: porte não regrava review-schedule no boot
  +   '     "id": "f4648ed7be354aee",\n' ...
  +   '     "errorKind": "none",\n'
  +   '      "path": "",\n'
  +   '      "refState": "ok"\n'
  -   '     "id": "f4648ed7be354aee",\n'
  ...
  +   '   "question": "",\n'
  +   '   "correct": false,\n'
  +   '   "errorKind": "",\n'
  ...
  - ' "version": 1,\n'          (sumiu no arquivo do porte)
  - '  "frozen": true,\n'        (ficou true; fiel grava false)
  - '  "timer": {... "boot": ...' (ordem trocada)
```
e o segundo teste (batimento com sessão parada e janela escondida) também
falhou porque `study-stats.json` foi regravado (sem `version`, com campos
padrão e chaves reordenadas).

**Verde (depois, saída em `capturas-boot-sem-regravar/verde.txt`), exit 0:**

```
✔ boot plano-congelado: porte não regrava review-schedule e grava study-stats como a fiel (12.933875ms)
✔ batimento sem sessão rodando e janela escondida não regrava study-stats (como a fiel) (1.409459ms)
ℹ tests 2
ℹ suites 0
ℹ pass 2
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
```

O teste compara: (1) depois de `studyReviewToday`, `review-schedule.json` e
`study-stats.json` byte a byte iguais ao preset nos dois lados; (2) depois do
`show`, `review-schedule.json` inalterado e `study-stats.json` do porte com os
mesmos bytes da fiel (mascarando só os voláteis `meta.boot`, `meta.seen`,
valores de `meta.beats` e `meta.lifecycle.at`), com `version:1`, `frozen:false`
e `prompts` idênticos ao preset; (3) depois do primeiro batimento, idem
(inclusive `version:1`, `frozen:false`, prompts iguais e `review-schedule.json`
intacto).

## 5. Gates

- **`npm test`** (bash, `capturas-boot-sem-regravar/npm-test.txt`), exit 0:
  `tests 1037 / suites 9 / pass 1034 / fail 0 / cancelled 0 / skipped 3 /
  todo 0`, `duration_ms 57067.015708`.
- **`npm run check`** (`check.txt`), exit 0:
  `check: sintaxe ok em 402 arquivos.`
- **`npm run verify:fidelidade`** (`fidelidade.txt`), exit 0:
  `verify:fidelidade: ok — 673 arquivos conferem com desk/src v1.5.3 (nenhum byte divergiu).`
- **Gerador 2×** (`gerador-1.txt`/`gerador-2.txt`), exit 0:
  1ª `gerar-shim-casca: CSP sha256-oCUdgQX6gg0balkFTWKMR2Q6okbwnv4bKwSlEJ0Ut3s= -> sha256-i92OyqFHRjC6hPh0A6CfhK2Za2h5WxSnI9JUdhNjHD8= (3 ocorrências)`;
  2ª `gerar-shim-casca: shim inalterado (sha256-i92OyqFHRjC6hPh0A6CfhK2Za2h5WxSnI9JUdhNjHD8=)`;
  `casca.html` sha256 `ba3f128d06f8e932fd40eeebf19de82d086f61e9ad9a515234e3c639c6a86643`.
- **Rust**: não foi alterado; nenhum `cargo`/build foi rodado (sem build do
  app, sem abrir app, sem rede, conforme pedido).

## 6. Por que a suíte do Mac não pegou e proposta

`orq3/suite-mac.sh:19-23,43-45` monta um manifesto
(`caminho|tamanho|mtime`) de `~/Library/Application Support/Mesa de Estudos`,
`~/Library/Application Support/Summa` e do `runtimePath` real do Lucas, e
compara antes/depois (`reais: 3283 arquivos, md5 ...`). Os testes isolados
(`scripts/isolamento-captura.mjs`, `criarBaseIsolada`, `test:janela` com
`SUMMA_TESTE_SAIDA` em `$TMP_SSD/saida`) rodam numa pasta temporária e nunca
tocam a pasta real do Lucas — então a conferência de dados reais passa mesmo
quando o boot do porte regrava as lojas na pasta isolada. A suíte também não
confere bytes das lojas da pasta isolada.

Proposta sem editar `orq3/`: `summa-nativo/tauri/PROPOSTA-SUITE-BOOT.diff`
(para aplicar da raiz do repo com `git apply summa-nativo/tauri/PROPOSTA-SUITE-BOOT.diff`)
adiciona ao `testes-janela/executar.mjs` o caso `boot-sem-regravar`, que já roda
dentro de `npm run test:janela` chamado por `suite-mac.sh:38`:
semeia o preset `plano-congelado` na pasta isolada, guarda os bytes antes do
launch, espera o boot + o primeiro batimento (15 s) e falha se
`review-schedule.json` mudar de bytes, se `study-stats.json` perder
`version:1`, se `meta.frozen` não for `false` ou se os prompts ganharem
campos padrão. O patch não foi aplicado nem executado aqui (exigiria build/run
do app, fora do pedido).

## 7. Lacunas

- O patch da suíte é proposta; não foi aplicado nem provado contra o `.app`.
- A comparação de bytes do `study-stats.json` com a fiel mascara os voláteis
  aleatórios por boot (`boot.id/at`, itens de `seen`, valores de `beats`,
  `lifecycle.at`); sem máscara os bytes diferem só nesses valores gerados a
  cada processo. O `show` da fiel também grava esses voláteis além de
  `meta.frozen` — a projeção do par os ignora, por isso o relato de 17/12
  falava só em `meta.frozen`.
- O batimento do porte continua sem acrescentar id aleatório em `meta.seen`
  (a fiel acrescenta em `recordActivity`); fora do escopo desta fatia, por
  isso `seen` é mascarado no teste.
- O ciclo de vida no renderer usa `document.visibilityState`/`visibilitychange`
  como equivalente de `win.on('show'/'hide'/'restore')`; minimizar/restaurar
  do Tauri e `powerMonitor` (suspend/resume) não foram verificados sem app.
- `casca-real/src`, `ESTADO.md`, `PARIDADE.md` e `orq3/` não foram tocados;
  sem push, sem trailer `Co-Authored-By`, sem config do T3 alterada.
