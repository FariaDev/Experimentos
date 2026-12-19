# Resultado — piece-inspect-captura (captura da folha no `piece-inspect` como a 1.5.3)

**Worktree:** `/Volumes/Hd 1tb/summa-slices/piece-inspect-captura` · **branch:** `t3/piece-inspect-captura` · **base:** `584ed844`
**Commits (sem `Co-Authored-By`):**
- `747c5e12f44ce2211a454ba10bd8175fee9434f5` — Rust: modo de prova `pecainspect` em `MODOS_PROVA` e prazo de imagem (35 s) para `piece-inspect`.
- `6ff5c42c…` — captura da folha no shim (`peca-shim`/`impressao-shim`/`shim-boot`), `casca.html` regerado 2×, testes.
- `4e2b1e331ae992a1957d179751a48ada4be2ec37` — **código final (sha do CI):** citações exatas da 1.5.3 nos comentários + `casca.html` regerado 2× (hash CSP `sha256-xGZHj+W1zixD/z2vZ7/j4QOGV1+iPgWwgfAI4gp+q8E=`, 2ª geração “shim inalterado”).
- Este relatório entra em commit próprio `[skip ci]` (tip após o CI).

**CI:** run `50410353682` — https://github.com/FariaDev/Experimentos/actions/runs/50410353682 — `conclusion: success` (attempt 1), `headSha: 4e2b1e331ae992a1957d179751a48ada4be2ec37` (conferido). Jobs verdes: `confirmar SHA`, `dois monitores Linux`, `notificacao Linux`, `checagem rápida` (macos/windows/linux) e `instaladores` (macos/windows/linux).

## 1.5.3: linhas exatas

- `desk/activity-host.cjs:198-214` (`viewPiece`): `:200` pick (`pecaId/inline/entradas/theme/width`); `:202-207` `store.list`/`store.read` + `MISSING` (`invalidValue`); `:209-211` `BAD_INPUT` para entrada não declarada; `:212` `inspectPiece(spec,{entradas,theme,width,capture:true})`; `:213` devolve `pecaId` quando veio por id.
- `desk/activity-preview.cjs:170-223` (`inspectPiece`): `:177` `capture = options.capture !== false`; `:178` `cleanTheme`; `:179` `accent` padrão `graphite`; `:180` `cleanWidth(..., 800)`; `:182` `state: {quadroReview:true, quadroSheet:capture, entradas}`; `:184` `contentHeight = await settle(win)`; `:186-197` review/avisos/quadros/bloqueante; `:200-210` captura: `:201` `captured = Math.min(MAX_CAPTURE, Math.max(120, contentHeight || 360))`, `:202` `iframe.style.height`, `:203` `win.setContentSize(width, captured)`, `:204` `sleep(160)`, `:205` `capturePage({x:0,y:0,width,height:captured})`, `:206-207` `resize({width,height:captured})` se `size.width > width`, `:209` `screenshot = {mimeType:'image/png', data: toPNG().toString('base64'), width: shot.width, height: shot.height}`.
- Constantes/limpeza: `:32-34` `MIN_WIDTH 240`/`MAX_WIDTH 1600`/`MAX_CAPTURE 4000`; `:55-59` `cleanWidth` (arredonda; ≤0/NaN → fallback; 240..1600); `:61-63` `cleanTheme` (`'escuro'|'dark'` → `dark`, resto `light`); `:36-37` `QUIET_MS 300`/`SETTLE_MAX_MS 3000`; `:137-156` `settle` (poll 40 ms `:154`, quiet 300 ms `:151`, teto 3000 `:142`, altura por `size-changed` ou `ready` `:144-147`).
- Janela oculta: `desk/activity-preview.cjs:106` `createWindow({width, height: 900})`; hostPage `:49` iframe `width:100%;height:900px`.
- `checkPiece`: `desk/activity-preview.cjs:229-236` — `:230` `inspectPiece(raw,{entradas, capture:false})`; `:233` `err.activity.pieceBlocked`; `:235` devolve `passos` (sem screenshot).
- Folha pintada: `desk/src/quadro/kit-roteiro/transporte.mjs:210-214` (no `init` com `quadroReview`, `quadroSheet===true` chama `inspecionar.pintarFolha` `:213` e `mesa.state` `:214`); `desk/src/quadro/kit-roteiro/inspecionar.mjs:79-133` (`pintarFolha`: seção `.qr.qr-sheet`, até 6 quadros-chave, SVG/pilha/texto/legenda); `desk/activity-page-script.cjs:204-215` (`measure`: body + margens, `scrollHeight` do root quando maior, `Math.ceil`); `desk/src/activity-view.mjs:67-70` (`documentThemeCss`).
- Fixture fiel da captura: `desk/tests/fixtures/pecas-inspect-main.cjs:37-45` (`preview.inspectPiece(spec, {capture:true})`).

## Mudanças no porte

- `casca-real/peca-shim.mjs`: `larguraVerPeca`/`temaVerPeca`/`alturaCapturaPeca` (fieis a `cleanWidth`/`cleanTheme`/clamp `:201`); `partesAnalisePeca` leva `kit/titulo/arquivo/linguagem/codigo/entradas/textos` no `def` e opção `{folha:true}` → corredor chama `__summaAnalisarRoteiro(..., true)` e devolve `payload.folhaHtml`; `__summaAnalisarRoteiro` pinta com `inspecionar.pintarFolha` no documento sandboxado e mede a altura (mesmo `measure`); `inspecionarRoteiro` aceita opções e, com DOM, pinta num nó solto devolvendo `folhaHtml`; `criarMetodosPeca` repassa opções.
- `casca-real/impressao-shim.mjs`: `montarQuadroOculto` (extraído do `imprimir`, sem mudar comportamento); novo `medirFolha(documentoHtml, largura)` — iframe oculto `largura×900`, espera load/fontes/rAF+80 ms, mede body+margens/`scrollHeight` com settle (40/300/3000 ms) e devolve a altura; rasterização segue pelo `imprimir` existente (SVG `foreignObject` → `casca_mesa_imprimir`, normaliza Retina para `largura×altura`).
- `casca-real/shim-boot.mjs`: `piece-inspect` passa `{capture:true, theme, width}`; `inspecionarPecaExecutor12` limpa tema/largura, no fallback `mesa-activity://` monta a análise com `CSS_ROTEIRO`, tema limpo e largura (e `folha: capture`), depois monta o documento estático da folha (`montarDocumentoAtividade` estático com `data-theme` + tema + HOST_CSS + roteiro), `medirFolha` → `alturaCapturaPeca` → `imprimir` → `saida.screenshot = {mimeType:'image/png', data, width, height}`; `verificarPecaExecutor12` (`checkPiece`) usa `{capture:false}` sem screenshot; sonda `SUMMA_NATIVO_LADO_PROVA=pecainspect` (`registrarReal('sondaPI', ...)`, verifica assinatura PNG, exibe o PNG real em tamanho natural em `#sonda-peca-inspect`/`#sonda-peca-inspect-png`).
- `src-tauri/src/janela.rs`: `pecainspect` em `MODOS_PROVA`. `src-tauri/src/mesa.rs`: `piece-inspect` na rota `PRAZO_IMAGEM` (35 s, como prévia/figura) + assert.
- Testes: novo `tests/casca-piece-inspect-captura.test.mjs` (5 testes); `tests/casca-atividades-lacunas-2-shim.test.mjs` ganhou o falso nomeado `__summaImpressora` (mesma costura dos outros testes de impressão; asserções existentes intactas). Sem tocar `casca-real/src`, critérios/tolerâncias, allowlist/MODULO, guarda, updater, workflow.

## Vermelho/verde

- **Vermelho** (`node --test tests/casca-piece-inspect-captura.test.mjs` antes da correção): `SyntaxError: The requested module '../casca-real/peca-shim.mjs' does not provide an export named 'alturaCapturaPeca'` → `tests 1 / pass 0 / fail 1`.
- **Verde** (depois): novo arquivo `5/5` (`tests 5 / pass 5 / fail 0`).
- `npm test`: `tests 1893 / pass 1890 / fail 0 / skipped 3` (baseline era 1888; +5 novos).
- `npm run check`: `sintaxe ok em 625 arquivos`; `guarda-sementes: ok — 57 entrada(s) na allowlist, 149 declarações no módulo travado`.
- `npm run verify:fidelidade`: `673 arquivos conferem com desk/src v1.5.3`.
- `npm run test:tear`: `200/200 passed, 0 failed (2400 steps)`.
- `git diff --check`: exit 0.
- Rust: `CARGO_TARGET_DIR=/Volumes/Hd 1tb/summa-slices/orq5/target-agentes CARGO_HOME=/Volumes/Hd 1tb/summa-slices/cargo-home ../comum/pesado.sh cargo test --manifest-path src-tauri/Cargo.toml --lib --offline` → `532 passed; 0 failed; 1 ignored`.

## O que a orquestradora deve capturar depois

1. **Porte** (nos dois temas, base isolada, sem dados reais): subir o bundle com `SUMMA_NATIVO_CASCA=1`, `SUMMA_NATIVO_CASCA_DIR=<runtime>`, `SUMMA_NATIVO_TEMA=claro|escuro`, `SUMMA_NATIVO_TUTOR_FAKE=1`, `SUMMA_NATIVO_LADO_PROVA=pecainspect` e `SUMMA_NATIVO_DEBUG=1` (o `ambienteIsolado` já põe DEBUG=1). Esperar no `desk.log`: `sondaPI inicio da sonda do piece-inspect` → `sondaPI captura ok 800x<H> tema=claro|escuro bytes=<n> png=ok passos=2 quadros=2` → `sondaPI folha na tela`; fotografar a janela (a folha é exibida 1:1 em `#sonda-peca-inspect` sobre `#808080`). A sonda chama o mesmo `executarPedidoMesa('piece-inspect')` do `/ver-peca`.
2. **Fiel**: gerar o PNG equivalente pelo `inspectPiece` da 1.5.3 isolada (fixture `desk/tests/fixtures/pecas-inspect-main.cjs:37-45`/`global.__inspectPiece(spec)` com a mesma peça sintética “Busca linear”, `entradas:{alvo:'5'}`, `width:800`, `theme` claro/escuro) e comparar dimensões (800×H; H = conteúdo da folha no clamp 120..4000) e aparência lado a lado.

## Lacunas

- **Não abri o app nem rodei captura** (conforme pedido): a pintura real da folha no iframe sandboxado `mesa-activity://`, o `medirFolha` no WebView e o PNG do `casca_mesa_imprimir` ficam provados pela sonda/captura da orquestradora; o Node/CI cobre regras, contrato, corredor gerado, documento estático e medição com falsos nomeados.
- No Node (teste) `folhaHtml` não é pintado (sem DOM); o documento enviado à falsa impressora carrega tema/CSS/raiz vazios e as asserções verificam CSS do kit, tema, largura/altura/tema e contrato de `screenshot`. A prova do HTML pintado de verdade é a sonda.
- Fallback de impressão em 2× (Retina) reusa a normalização do `imprimir` (canvas para CSS px) como a prévia/figura da fatia 11; comparação pixel a pixel fica para a captura.
- Nada gravado fora da worktree; nenhum processo de outros agentes sinalizado (a `/Volumes/Hd 1tb` teve I/O concorrente de outros testes, só alongou os comandos).
