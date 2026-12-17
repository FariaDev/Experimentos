# RESULTADO — Caderno de revisão vazio no porte (revisao-vazia-porte)

17/12/2026. Worktree `/Volumes/Hd 1tb/summa-slices/revisao-vazia-porte`, branch
`t3/revisao-vazia-porte` (base `8148692b`). Pedido:
`/Volumes/Hd 1tb/summa-slices/orq5/pedido-revisao-vazia-porte.md`.
Sem subagentes, sem push, sem build do app, sem abrir app/fiel, sem rede,
sem dados reais. Material do par só lido em
`/Volumes/Hd 1tb/summa-slices/orq5/par-plano-8148692b/`.

## 1. Causa raiz

**Sim, a `boot-sem-regravar` causou** — mas não em `sincronizarAgenda` nem na
lógica de `estudo-shim.mjs`: foi o bloco novo de ciclo de vida em
`casca-real/shim-boot.mjs` que passou a chamar `obterEstudoB7()` **síncrono
durante a avaliação do shim clássico**, antes de o módulo do renderer
publicar `globalThis.__summaB7`.

### Cadeia no porte (antes da correção)

- `casca.html` carrega o shim clássico (bloco `<script>` gerado de
  `casca-real/shim-boot.mjs`) antes do `<script type="module"
  src="./casca-real/renderer.mjs">`; o `renderer.mjs:8` importa
  `./nucleos-casca.mjs`, que é quem publica `globalThis.__summaB7` no fim do
  módulo.
- A mudança da `boot-sem-regravar` (`f3921b13`) acrescentou em
  `casca-real/shim-boot.mjs:8774-8791` (linhas do HEAD antes desta fatia) a
  emissão do ciclo `show` no boot. Com a página visível, a linha **8785**
  chamava `avisarCicloEstudo('show')` imediatamente; `avisarCicloEstudo`
  (`:8780-8784`) chama `obterEstudoB7()`.
- `obterEstudoB7()` (`shim-boot.mjs:2739-2743`) pega
  `nucleosB7()` (`:2716-2717`), que devolve
  `globalThis.__summaB7 || {nucleos: {}, ajudantes: {}}`. Como o renderer
  ainda não rodou, `nucleos` e `ajudantes` vêm vazios e são **capturados e
  cacheados** na instância única `estudoB7`.
- `criarMetodosEstudo` (`casca-real/estudo-shim.mjs:151-159`) guarda
  `reviewCore = nucleos.review`, `scheduleCore = nucleos.reviewschedule`,
  `kindCore`, `statsCore` etc. como `undefined`. Depois, quando o renderer
  chama `window.desk.studyReviewToday()`:
  - `estudo-shim.mjs:884` → `sincronizarAgenda` → `lerAgendaStore`
    (`:775`) → `normalizarItemAgenda` (`:672`) usa
    `reviewCore.maxQuestion()` → **TypeError** (`Cannot read properties of
    undefined (reading 'maxQuestion')`); em `lerItensReview`
    (`:531-532`) o mesmo acontece em `normalizarListaReview`
    (`:510`, `reviewCore.maxItems()`).
- Consequências visíveis, exatamente as da captura:
  - `casca-real/src/header-tabs.mjs:70-76` (cópia fiel) chama
    `studyReviewToday()` em `desk-layout-ready`, `.catch(() => {})` engole o
    erro e `dueReviews` fica 0 → aba "Caderno" sem selo;
  - `casca-real/src/review.mjs:121-135` (cópia fiel) também chama
    `studyReviewToday()`; o `catch` (`:132-134`) só mostra toast e
    `board.data` fica `null`; o fallback `items()` (`S.reviewItems`) está
    vazio → "Nada guardado ainda" e "0 itens";
  - `shim-boot.mjs:3784-3794` (`enriquecerB7`) chama `lerItensReview` dentro
    de `try/catch`, registra `init.review` e deixa `dados.review` vazio → a
    página de estudo mostra "0 itens";
  - `review-schedule.json` não é regravado porque o erro acontece antes de
    qualquer escrita; por isso o hash de dados do par continuou idêntico
    (`1b5ce580…`) e `valido=true`. `study-stats.json` continuou sendo
    gravado no `show` (o `registrarCicloVidaStats` não depende dos núcleos),
    então `meta.frozen:false` e o campo de boot do par bateram.

### Fiel (só leitura, `~/Developer/summa/desk`)

- Não existe shim clássico antes do renderer nem dependência de
  `globalThis.__summaB7`: o `reviewToday` roda no processo principal, com os
  módulos já carregados:
  `src/study-data/services.cjs:121-135` (`reviewToday` → `syncReview` em
  `:58` → `review-schedule.cjs:275-323` `sync`), exposto por IPC.
- O renderer fiel só chama a API depois do boot: `src/header-tabs.mjs:70-76`
  (`desk-layout-ready` → `studyReviewToday`) e `src/review.mjs:121-135`;
  ambos recebem `{items, all, summary}` com 2 vencendo hoje e 4 no total.
- O `show` do boot fiel é no main: `main.cjs:195`
  (`win.on('show'/'restore')` → `studyServices.lifecycle('show')`), sem
  passar pelo renderer.

## 2. Hipóteses descartadas (com prova)

- **(a) `sincronizarAgenda`/`estudo-shim.mjs` da `boot-sem-regravar`**:
  descartada como causa direta. Chamando `criarMetodosEstudo` com
  `{nucleos, ajudantes}` reais sobre o estado montado por
  `montarEstadoTravado('plano-congelado', {lado:'porte'})`, o mesmo
  `studyReviewToday` devolve `items=2, all=4, summary.total=4, due=2`, sem
  gravar `review-schedule.json`. O teste da própria `boot-sem-regravar`
  (`tests/casca-boot-sem-regravar.test.mjs`) segue verde. O defeito veio da
  outra mudança de `f3921b13`, o bloco de ciclo de vida em
  `shim-boot.mjs:8774-8791`, que criou `estudoB7` cedo demais. Em
  `bd969bc8` esse bloco não existia e `obterEstudoB7` só era chamado depois
  do renderer publicar `__summaB7`.
- **(b) outro caminho/curso (`cursoId`, `estudo/` vs raiz)**: descartada. O
  estado montado pelo harness tem `review.json` e `review-schedule.json` em
  `<raiz>/estudo/` sob `curso-b1` (4 itens, `due` 20800..20803); o mesmo
  `invoke('casca_estudo_ler')` fake usado no teste lê esses arquivos e
  `lerItensReview('curso-b1')` devolve 4 quando os núcleos existem. O erro
  do porte era exceção por `reviewCore`/`scheduleCore` indefinidos, não
  leitura de outro caminho.
- **(c) relógio/"hoje" diferente**: descartada. No teste o relógio do estudo
  é o congelado (`invoke('casca_relogio_prova')` → `INSTANTE_CONGELADO_MS`,
  dia local 20801): os 4 itens aparecem em `all` e 2 em `items` (due 20800 e
  20801). Além disso, "Nada guardado ainda" é o estado de lista vazia
  (`board.data` nulo), não filtro de vencimento; com o relógio real de
  17/12 o filtro daria 4, não 0.
- **(d) formato do item rejeitado pela validação**: descartada. Os itens do
  preset passam por `normalizarItemReview`/`normalizarItemAgenda` quando os
  núcleos estão presentes (repro direto acima); o vermelho do teste falha
  antes, em `estudo-shim.mjs:672` (`reviewCore.maxQuestion` undefined),
  não em `keepItem`/validação.

## 3. O que mudou

- `summa-nativo/tauri/casca-real/shim-boot.mjs`: o bloco de ciclo de vida do
  boot agora adia a emissão inicial do `show` e o registro de
  `visibilitychange` para depois de `DOMContentLoaded` quando
  `document.readyState === 'loading'` (em documento já carregado roda na
  hora). O `DOMContentLoaded` ocorre depois de o módulo do renderer
  (`casca-real/renderer.mjs`, que importa `nucleos-casca.mjs` primeiro)
  executar; assim `obterEstudoB7()` encontra `__summaB7` publicado. O
  `show` continua sendo emitido no boot, gravando `meta.frozen:false` como
  na fiel.
- `summa-nativo/tauri/tests/casca-revisao-vazia-porte.test.mjs`: teste
  comportamental novo. Monta o estado `plano-congelado` com
  `montarEstadoTravado` (import de `scripts/semente-estado-travado.mjs`, sem
  copiar semente), simula a ordem real do boot (shim clássico importado sem
  `__summaB7` e com `document.visibilityState='visible'`, depois o renderer
  publica `__summaB7`, depois `DOMContentLoaded`) e chama o caminho do
  Caderno `window.desk.studyReviewToday()`; exige 4 itens em `all`, 2 em
  `items`, `summary.total=4`, `summary.due=2` e `study-stats.json` com
  `meta.frozen:false`.
- `summa-nativo/tauri/tests/casca-boot-sem-regravar.test.mjs`: só a linha de
  import do preset, que no merge `8148692b` apontava para
  `scripts/semente-estatisticas-congelada.mjs` (arquivo removido pela
  `sem-semente-porte`, consolidado em `scripts/semente-estado-travado.mjs`);
  sem isso `npm test` quebrava por `ERR_MODULE_NOT_FOUND` antes mesmo dos
  testes. Os exports usados (`INSTANTE_CONGELADO_MS`, `diaCongelado`,
  `textoStoreStatsCongelado`) são os mesmos.
- `summa-nativo/tauri/casca.html`: regenerado só pelo gerador (2×; 2ª "shim
  inalterado"), CSP atualizado de `sha256-i92Oy…` para
  `sha256-POaKx75Gkmj5bh6FzQha3t/Z44aoKa388CSLe9F12To=`; sha256 do arquivo
  `f655b4c12b01c146fb086842ba5ad8fe54c8b79561d8325e5cdffd21980b9036`.
- Não toquei em `casca-real/src`, `scripts/semente-*`, `scripts/estado-travado/`,
  `scripts/guarda-sementes*`, `ESTADO.md`, `PARIDADE.md`, Rust ou
  `package.json`/lock. `node_modules` continua symlink.

## 4. Vermelho / verde (saídas reais)

Comando: `node --test tests/casca-revisao-vazia-porte.test.mjs`
(saídas em `capturas-revisao-vazia-porte/vermelho.txt` e `verde.txt`).

**Vermelho (antes da correção do shim-boot), exit 1:**

```
✖ boot clássico antes do renderer: studyReviewToday devolve 4 itens / 2 para hoje no plano-congelado (33.110417ms)
ℹ tests 1
ℹ pass 0
ℹ fail 1
```

Trecho da falha:

```
TypeError [Error]: Cannot read properties of undefined (reading 'maxQuestion')
    at normalizarItemAgenda (.../casca-real/estudo-shim.mjs:672:61)
    at .../casca-real/estudo-shim.mjs:775:55
    at lerAgendaStore (.../casca-real/estudo-shim.mjs:775:42)
    at async sincronizarAgenda (.../casca-real/estudo-shim.mjs:823:19)
    at async Object.studyReviewToday (.../casca-real/estudo-shim.mjs:884:63)
```

**Verde (depois), exit 0:**

```
✔ boot clássico antes do renderer: studyReviewToday devolve 4 itens / 2 para hoje no plano-congelado (39.83425ms)
ℹ tests 1
ℹ pass 1
ℹ fail 0
```

Também verde: `node --test tests/casca-boot-sem-regravar.test.mjs`
(`capturas-revisao-vazia-porte/boot-sem-regravar.txt`), exit 0, 2 pass / 0
fail.

## 5. Gates

- **`npm test`** inteiro em bash (`capturas-revisao-vazia-porte/npm-test.txt`),
  exit 0:
  `tests 1051 / suites 9 / pass 1048 / fail 0 / cancelled 0 / skipped 3 /
  todo 0 / duration_ms 55807.506208`.
- **`npm run check`** (`capturas-revisao-vazia-porte/check.txt`), exit 0:
  `check: sintaxe ok em 402 arquivos.`
- **`npm run verify:fidelidade`**
  (`capturas-revisao-vazia-porte/fidelidade.txt`), exit 0:
  `verify:fidelidade: ok — 673 arquivos conferem com desk/src v1.5.3 (nenhum byte divergiu).`
- **Gerador 2×** (`gerador-1.txt`/`gerador-2.txt`), exit 0:
  1ª `gerar-shim-casca: CSP sha256-i92OyqFHRjC6hPh0A6CfhK2Za2h5WxSnI9JUdhNjHD8= -> sha256-POaKx75Gkmj5bh6FzQha3t/Z44aoKa388CSLe9F12To= (3 ocorrências)`;
  2ª `gerar-shim-casca: shim inalterado (sha256-POaKx75Gkmj5bh6FzQha3t/Z44aoKa388CSLe9F12To=)`;
  `casca.html` sha256 `f655b4c12b01c146fb086842ba5ad8fe54c8b79561d8325e5cdffd21980b9036`.
- **Rust**: não foi alterado; nenhum `cargo`/build foi rodado (sem build do
  app, sem abrir app, sem rede, conforme pedido).

## 6. Barra de título escura no claro (não corrigida nesta fatia)

A diferença é do **código nativo do porte**, não do CSS da casca nem do SO:

- Porte: `src-tauri/src/barra_titulo.rs:72` fixa
  `COR_BARRA_MACOS_ESCURA = (45,45,45)`, `:77-79` (`barra_escura_fixa`) vale
  para `macos`/`darwin`, e `:208-211` (`aplicar_decoracoes`) chama
  `aplicar_barra_escura_mac` (`:155-171`), que pinta o fundo da janela e
  `:184-201` (`fixar_aparencia_escura`) remove `FullSizeContentView`,
  `setTitlebarAppearsTransparent(true)` e fixa `NSAppearanceNameDarkAqua` na
  `NSWindow`. Isso é independente do tema web (claro/escuro). O renderer só
  desenha overlay próprio no Windows/Linux (`casca-real/src/title-bar.mjs:75`
  retorna `null` fora de `overlay`; `shim-boot.mjs:8923-8934` só age em
  `overlay`).
- Fiel: `main.cjs:181` usa `...titleBarOptions(process.platform, process.env)`;
  `title-bar-host.cjs:21-22` (`usesOverlayTitleBar` devolve `false` no
  `darwin`) e `:33-34` (`titleBarOptions` devolve `{}` no macOS), então a
  faixa é a padrão do Electron/macOS e segue a aparência do sistema — na
  captura (sistema em aparência clara) sai clara. Registrado conforme
  `RESULTADO-FIX-BARRA-TITULO.md` (a trava escura do porte foi uma decisão
  anterior baseada em outra medição; fora do escopo desta fatia).

## 7. Lacunas

- Não houve build nem execução do `.app`/fiel (proibidos no pedido); o
  vermelho/verde é o teste Node com `invoke` fake, não uma nova captura do
  WebKit. A prova contra o `.app` fica para a suíte do Mac.
- A correção adia o `show` inicial para `DOMContentLoaded`; o instante exato
  do `recordLifecycle` no boot real não foi medido com app, só modelado no
  teste (o efeito no arquivo, `meta.frozen:false`, foi verificado).
- O teste da `boot-sem-regravar` foi ajustado só no import do preset por causa
  do conflito semântico do merge (arquivo removido pela `sem-semente-porte`);
  a lógica dos testes dele não mudou.
- Barra de título não foi corrigida (fora do escopo, só relatada acima).
- Sem push, sem trailer, sem config do T3 alterada; `node_modules` segue
  symlink.
