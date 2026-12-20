# Relatório — Causa raiz dos 2 testes que falham sempre no macOS (`fix-flaky-macos`)

- **Data:** 2026-12-20
- **Branch:** `devin/fix-flaky-macos` (baseada em `summa-nativo/fase-1`)
- **Ambiente:** macOS 26.6.2 (arm64, build `25G83`), `defaults read -g AppleShowScrollBars` ausente (padrão overlay), Node 22, Cargo/rustc, Tauri CLI 2, dados 100% sintéticos e isolados.
- **Escopo:** Investigar a causa raiz das duas falhas determinísticas reportadas no macOS em `devin/relatorios/flaky-macos.md` (`provar-pdf-escala.mjs` e `boot-sem-regravar` em `npm run test:janela`). Corrigir nesta branch apenas o que for problema de teste/harness; relatar passo a passo o que for bug do app.

## Resumo executivo

| Teste | Classificação | Causa raiz | Ação tomada nesta branch |
|---|---|---|---|
| `provar-pdf-escala.mjs` (`VIOLACAO inicio X: 45.47 pt vs ~39.84 pt`) | **Bug do app no macOS** (mais baseline do CI gravada com o deslocamento) | O `WKWebView` oculto de impressão (`material_pdf.rs` + `material-print.html`) não suprime a barra de rolagem vertical (`overflow: hidden`), então a margem esquerda do PDF exportado muda conforme `AppleShowScrollBars` do macOS (39,09–39,84 pt com barra clássica vs 45,47 pt com barra overlay). A referência do CI (`porSO.macos.inicioXMedianoPt = 39.84`) foi capturada num runner headless com barra clássica de 15 px. | **Somente relatado** (código do app e critérios intactos). |
| `boot-sem-regravar` (`npm run test:janela`) | **Problema do teste / harness e doc de build** (não é bug do app) | Builds de release normais desativam intencionalmente `casca_relogio_prova()` (`#[cfg(any(feature = "prova-relogio", debug_assertions))]`, commit `0172b035`), fazendo o shim sair sem emitir `desk.caderno.boot`. O `testes-janela/README.md` omitia `--features prova-relogio` e o `executar.mjs` não detectava `desk.relogioProva "congelado=inativo"`, travando 60 s até dar timeout. | **Corrigido no harness e no README** (`testes-janela/executar.mjs` e `testes-janela/README.md`, commit `4a31e029`). Verificado 3/3 verde com `--features prova-relogio` e falha rápida (2,8 s) sem a feature. |

---

## 1. `provar-pdf-escala.mjs` — `VIOLACAO inicio X: 45.47 pt vs ~39.84 pt`

### Classificação
**Bug do app no macOS** (não corrigido nesta branch, conforme regra da rodada).

### Causa raiz no código
1. Em `summa-nativo/tauri/src-tauri/src/material_pdf.rs` (`LARGURA_FOLHA_PX = 794.0`, `gerar()` linhas 997–1025 e `criar_pdf()` linhas 300–330), o macOS cria uma `WebviewWindow` oculta de `794 × 1123 px` carregando `material-print.html` e exporta o PDF com `WKWebView.createPDFWithConfiguration:` usando `CGRect(0, y, 794.0, altura)`.
2. `createPDFWithConfiguration:` captura o documento em **layout de tela** (não `@media print`). Em `summa-nativo/tauri/casca-real/src/materials/pdf-template.css` (linhas 6–20), `.pdf-doc` define `width: 178mm` (`672,76 px` a 96 dpi) e `margin: 0 auto`.
3. `summa-nativo/tauri/material-print.html` não define `overflow: hidden` (nem `overflow-y: hidden`) em `html, body`. Como o documento de 5 páginas ultrapassa a altura da janela (`1123 px`), o `WKWebView` decide se reserva ou não um gutter vertical para a barra de rolagem à direita conforme a preferência `AppleShowScrollBars` do macOS (e o dispositivo apontador conectado quando em `Automatic`):
   - **Barra overlay (`WhenScrolling`, ou `Automatic` com trackpad / padrão desta VM macOS 26.6.2):** gutter de `0 px` → viewport CSS de `794 px` → margem esquerda = `(794 - 672,76) / 2 × 72 / 96` = **45,47 pt** (`16,04 mm`). Margens simétricas que batem com a fiel Electron 1.5.3 (`45,0 pt`, `@page { margin: 18mm 16mm 20mm }`), Windows (`45,0 pt`) e Linux (`45,0 pt`).
   - **Barra clássica de 15 px (runner headless do CI macOS, `run 49428007019`):** viewport CSS encolhe para `779 px` → margem esquerda = `(779 - 672,76) / 2 × 72 / 96` = **39,84 pt** (`14,05 mm`), deixando `52,28 pt` (`18,44 mm`) à direita (PDF deslocado para a esquerda com margens assimétricas).
   - **Barra clássica de 17 px (macOS 26.6.2 com `-AppleShowScrollBars Always`):** viewport CSS encolhe para `777 px` → margem esquerda = `(777 - 672,76) / 2 × 72 / 96` = **39,09 pt** (`13,79 mm`), deixando `53,03 pt` (`18,71 mm`) à direita.
4. A referência versionada em `summa-nativo/tauri/scripts/pdf-escala-referencia.json` (`porSO.macos.inicioXMedianoPt = 39.84`, tolerância `±3 pt`) foi capturada no runner headless do CI macOS com barra clássica de 15 px. Por isso, em qualquer Mac onde o `WKWebView` usa barra overlay, o app gera a margem correta (`45,47 pt`) e o teste falha 100% das vezes por desvio de `+5,63 pt > 3 pt`. Por outro lado, em qualquer Mac de usuário com barra clássica (`AppleShowScrollBars = Always` ou mouse externo em `Automatic`), o **app realmente gera PDFs com margens assimétricas** (~14 mm à esquerda vs ~18,5 mm à direita), divergindo da fiel 1.5.3 (`45 pt`).

### Passo a passo de reprodução (experimento controlado)
A partir de `summa-nativo/tauri`, com o bundle release assinado ad-hoc (`Summa.app`):

1. **Build release no macOS:**
   ```sh
   cd summa-nativo/tauri
   npx tauri build --config '{"bundle":{"macOS":{"signingIdentity":"-"}}}' --bundles app
   ```
2. **Rodar a prova oficial com o padrão do sistema (overlay scrollbars):**
   ```sh
   node scripts/provar-pdf-escala.mjs \
     --binario src-tauri/target/release/bundle/macos/Summa.app/Contents/MacOS/summa-nativo-tauri \
     --saida /tmp/pdf-escala-padrao \
     --ref scripts/pdf-escala-referencia.json
   ```
   **Resultado observado:** falha determinística (`exit 1`):
   - `VIOLACAO inicio X: 45.47 pt vs ~39.84 pt (desvio > 3 pt)`
   - Todas as demais métricas (passos, pitch, `larguraUtil=502.84`, `ultimoPorFolha=[17, 34, 52, 109, 112]`, títulos) passam.
3. **Experimento controlado no mesmo binário, alternando apenas `-AppleShowScrollBars` na linha de comando do processo macOS (`NSUserDefaults`):**
   - Com `-AppleShowScrollBars Always`:
     ```text
     Always        inicioX= 39.09 pt  fimX= 541.94 pt  larguraUtil= 502.84 pt  ultimoPorFolha= [ 17, 34, 52, 109, 112 ]
     ```
   - Com `-AppleShowScrollBars WhenScrolling`:
     ```text
     WhenScrolling inicioX= 45.47 pt  fimX= 548.31 pt  larguraUtil= 502.84 pt  ultimoPorFolha= [ 17, 34, 52, 109, 112 ]
     ```
   Mesmo binário, mesma semente sintética, diferença exata de `6,38 pt` (`8,5 px`, metade do gutter de `17 px` do macOS 26.6.2).

### Direção de correção (para quando o app puder ser alterado)
Suprimir a barra de rolagem na página de impressão no macOS (ex.: `html, body { overflow: hidden }` em `material-print.html` ou ocultando os scrollers do `WKWebView` na janela oculta de `material_pdf.rs`) para que o PDF gerado tenha sempre `inicioX ≈ 45,47 pt` (16 mm simétricos, igual à fiel 1.5.3) independente de `AppleShowScrollBars`; só então atualizar `porSO.macos.inicioXMedianoPt` em `scripts/pdf-escala-referencia.json` de `39.84` para `45.47`.

---

## 2. `boot-sem-regravar` em `npm run test:janela`

### Classificação
**Problema do teste / harness e documentação de build** (corrigido nesta branch; o comportamento do app está correto por desenho).

### Causa raiz no código
1. O commit `0172b035` (`relogio-prova-src: gate de compilacao (prova-relogio/debug); release nao le env nem injeta`) condicionou `casca_relogio_prova()` (`summa-nativo/tauri/src-tauri/src/janela.rs:105-115`) e o preload do relógio congelado (`src-tauri/src/relogio_prova.rs:32-43`) a `#[cfg(any(feature = "prova-relogio", debug_assertions))]` (`src-tauri/Cargo.toml:36`).
2. Em um build release normal (sem `--features prova-relogio`), o binário:
   - retorna `None` em `casca_relogio_prova()`;
   - emite imediatamente no stderr: `[summa-nativo-tauri] SUMMA_CASCA REAL desk.relogioProva "congelado=inativo"`.
3. Em `summa-nativo/tauri/casca-real/shim-boot.mjs:8867-8883`, o autoteste do Caderno exige `typeof congelado === 'number' && congelado > 0`. Com `None`, ele retorna em silêncio — sem clicar `#review-tab` e sem publicar `SUMMA_CASCA REAL desk.caderno.boot`.
4. O caso `boot-sem-regravar` precisa obrigatoriamente do relógio congelado (`INSTANTE_CONGELADO_MS`) tanto para manter os `due` da semente `plano-congelado` em `hoje=2` / `selo=2` quanto para que o primeiro batimento de 15 s tenha `delta = 0` em `study-stats.json`.
5. Contudo:
   - `summa-nativo/tauri/testes-janela/README.md:22` instruía compilar com `../comum/pesado.sh npm run tauri build` (sem `--features prova-relogio`), garantindo falha 10/10 em `boot-sem-regravar` para quem segue o README;
   - `summa-nativo/tauri/testes-janela/executar.mjs:538-542` não verificava `REAL desk.relogioProva "congelado=inativo"` (ao contrário de `scripts/par-telas/selecao-apoio.mjs:337-340`), travando por 60 s até dar timeout genérico esperando `REAL desk.caderno.boot`.

### Correção aplicada nesta branch (`devin/fix-flaky-macos`, commit `4a31e029`)
- **`summa-nativo/tauri/testes-janela/executar.mjs`:** em `boot-sem-regravar`, ao detectar `REAL desk.relogioProva "congelado=inativo"` em `casacaLinhas`, falha imediatamente com `FalhaCaso` explicando que o caso exige build compilado com `--features prova-relogio` (`npm run tauri build -- --features prova-relogio` ou `SUMMA_TAURI_FEATURES=prova-relogio`). Nenhuma asserção foi afrouxada.
- **`summa-nativo/tauri/testes-janela/README.md`:** atualiza o comando de build da suíte para `../comum/pesado.sh npm run tauri build -- --features prova-relogio` e documenta `SUMMA_TAURI_FEATURES=prova-relogio` para `scripts/build-macos-assinado.sh`.

### Verificação antes / depois
- **Antes (build release normal sem `--features prova-relogio`):**
  - `✗ boot-sem-regravar (60.9 s): após 60 s sem linha SUMMA_CASCA REAL desk.caderno.boot no stderr...`
- **Depois (build release normal sem `--features prova-relogio` — falha rápida):**
  - `✗ boot-sem-regravar (2.8 s): relógio de prova inativo no binário ([summa-nativo-tauri] SUMMA_CASCA REAL desk.relogioProva "congelado=inativo"); boot-sem-regravar exige build compilado com --features prova-relogio (ex.: npm run tauri build -- --features prova-relogio ou SUMMA_TAURI_FEATURES=prova-relogio)`
- **Depois (build release com `--features prova-relogio` — 3 rodadas consecutivas):**
  - Rodada 1: `✓ boot-sem-regravar (17.5 s) lojas do boot: review-schedule inalterado (1604 B), study-stats igual salvo voláteis (1666 B); caderno total=4 hoje=2 selo=2 seen=2`
  - Rodada 2: `✓ boot-sem-regravar (17.5 s) ...`
  - Rodada 3: `✓ boot-sem-regravar (17.0 s) ...`
  - **3/3 passaram (0 falhas).**
- **Checagens adicionais:**
  - `npm run check`: `sintaxe ok em 729 arquivos`, `guarda-sementes: ok`.
  - `node --test tests/lojas-boot.test.mjs tests/casca-boot-sem-regravar.test.mjs tests/selecao-recaptura.test.mjs`: `23/23 pass` (`0 fail`).

---

## O que ficou fora de escopo / não alterado
- Nenhum arquivo de código de produção do app (`src-tauri/`, `material-print.html`, `casca-real/`, `scripts/pdf-escala-referencia.json`) foi alterado.
- Nenhum item de `ESTADO.md` ou `PARIDADE.md` foi alterado ou marcado como fechado.
- `summa-nativo/fase-1` permanece intacta; nenhum PR, issue ou comentário foi aberto.
