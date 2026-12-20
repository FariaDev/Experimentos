# Margem esquerda do PDF no macOS — Parte A, tarefa 7 (rodada 4)

- **Branch:** `devin/fix-margem-pdf-macos`, rebase sobre `origin/summa-nativo/fase-1` em `bb477bab`.
- **Antes:** `33c9f39e` (correção da barra de rolagem da rodada 3, já rebaseada). **Correção:** `e75eda3b`.
- **Veredito: parcial** — margem exata comprovada no macOS; suítes completas Node e Rust aprovadas nos três sistemas (macOS local, Linux e Windows no CI). Para confirmar a matriz completa do CI, falta apenas o job macOS, ainda na fila ao fim da espera.

## Causa e correção

No porte, `summa-nativo/tauri/src-tauri/src/material_pdf.rs:23,311–343,1015` abre um WKWebView de 794 px e captura o layout de tela. A regra fiel `.pdf-doc { width: 178mm; margin: 0 auto }` (`casca-real/src/materials/pdf-template.css:7,18–26`) deixa (794 − ≈672,75) / 2 = 60,625 px à esquerda. O fatiador converte por 72/96 (`material_pdf.rs:364–375,419–441`): 60,625 px → **45,468750 pt**, a origem medida no PDF.

Na 1.5.3, o caminho é `printToPDF` com `preferCSSPageSize: true` e margens de API zeradas (`desk/material-pdf.cjs:349–356`); o CSS de impressão define A4 e margem lateral de 16 mm (`desk/src/materials/print.css:5–8`). O stream do PDF do Chromium já coloca o conteúdo em X = 187,5 × 0,24 = **45,00 pt**, com escala de conteúdo 3,125 × 0,24 = 0,75 pt/px. O `xMin` bruto do mesmo parágrafo foi 44,999998 pt na fiel e 45,468750 pt no porte anterior. A escala é a mesma, e as caixas A4 medem 594,96 × 841,92 pt nos dois; a diferença vem da origem X do layout, não da escala ou da caixa do PDF.

Em `summa-nativo/tauri/material-print.html:58–66`, só a captura de tela marcada por `data-sem-barra-rolagem` (macOS) ancora o documento em 60 px CSS, produzindo X = **45,000000 pt**. A barra continua suprimida. Não há mudança no vendorizado, no fatiador, na largura do documento nem no caminho `@media print` do Windows/Linux.

## Medição e regressão

macOS arm64 26.6.2, Electron 45.6.1, Poppler 26.12.0. Lancei o serviço real de PDF da tag `v1.5.3` (commit `4ff6c306`) em uma cópia isolada e o release ad-hoc do porte pela sonda `pdfescala`, usando o mesmo Markdown sintético. A coluna de margem é a mediana de X do início dos parágrafos medida no PDF, com duas casas decimais.

| Exportação | `Always` | `WhenScrolling` | Folhas | Último marcador por folha |
| --- | ---: | ---: | ---: | --- |
| Electron 1.5.3 | 45,00 pt | 45,00 pt | 5 | 15 / 32 / 49 / 107 / 112 |
| Porte antes | 45,47 pt | 45,47 pt | 5 | 17 / 34 / 52 / 109 / 112 |
| Porte depois | **45,00 pt** | **45,00 pt** | 5 | 17 / 34 / 52 / 109 / 112 |

Na medição completa do porte, somente o X inicial e o X final mudaram (fim 548,31 → 547,84 pt). A largura útil permaneceu em 502,84 pt. A diferença de paginação em relação à fiel é anterior e não mudou; não se declara paridade total do PDF.

- `tests/material-pdf-margem-macos.test.mjs`: exige X exato nos dois modos mantendo as asserções de estabilidade e paginação. Antes: `actual: [ 45.47, 45.47 ], expected: [ 45, 45 ]`; depois: regressão passou na suíte Node com `E2E_PDF_MARGEM_EXIGIR=1`.
- `scripts/pdf-escala-referencia.json`: só a tolerância de X para macOS passa de 3 a 0 pt na medição à centésima. O PDF anterior viola o critério (`inicio X: 45.47 pt vs ~45 pt (desvio > 0 pt)`); o novo resulta em `[pdf-escala] dentro da referência`. A mesma sonda roda após o build na matriz de CI.

## Suítes da rodada 4

| Sistema | Node | Rust |
| --- | --- | --- |
| macOS local | 2.254 testes, 2.251 aprovados, 0 falhas, 3 skips | 581 aprovados, 0 falhas, 1 ignorado (`cargo test --locked --release --features tauri/custom-protocol`) |
| macOS (CI) | Checagem rápida: 2.254 testes, 2.250 aprovados, 0 falhas, 4 skips | Job completo na fila |
| Linux ([CI](https://github.com/FariaDev/Experimentos/actions/runs/50653303772/job/156311340106)) | 2.254 testes, 2.248 aprovados, 0 falhas, 6 skips | 579 aprovados, 0 falhas, 2 ignorados |
| Windows ([CI](https://github.com/FariaDev/Experimentos/actions/runs/50653303772/job/156311340013)) | 2.254 testes, 2.237 aprovados, 0 falhas, 17 skips | 552 aprovados, 0 falhas, 2 ignorados |

No macOS: `verify:fidelidade` (673 arquivos), `check` (732 arquivos e guarda de sementes), `test:parity` (3 verificadores), `test:proof` (`ALL PROOFS CHECK`, 77 módulos, 75 artefatos), `test:tear` (200/200) e prova real de escala aprovados. Dos três skips do Node, a migração sintética e o B16 com a fiel passaram isoladamente (1/1 cada); o terceiro é exclusivo do Linux.

`test:janela`: 17/17 (inclusive `boot-sem-regravar`, com build `--features prova-relogio`); o MD5 da cópia externa do binário ficou inalterado. `test:atualizador`: `RESULTADO: 4/4 PASS`, com artefatos sintéticos e chave descartável fora do repo; chave removida após o build.

### Investigação da fila do CI

- [Run 50653303772](https://github.com/FariaDev/Experimentos/actions/runs/50653303772), commit de código `e75eda3b`: o [job rápido macOS](https://github.com/FariaDev/Experimentos/actions/runs/50653303772/job/156299603851) ficou em `queued` até o setup no runner hospedado `macos-15` às 17:26:11 UTC e passou sem intervenção. A causa interna da espera não é exposta. Não foi o grupo de concorrência do workflow: para `devin/*` ele inclui o `run_id` e não cancela outras execuções; os jobs rápidos Linux e Windows da mesma execução já tinham terminado. Assim que a checagem macOS passou, a dependência `needs: [confirmar-verificado-em-t3, checagem-rapida]` liberou a matriz completa. Linux e Windows concluíram Node e Rust; às 17:58 UTC, após cerca de 40 minutos de acompanhamento, o [job completo macOS](https://github.com/FariaDev/Experimentos/actions/runs/50653303772/job/156311340038) ainda estava em `queued`, sem resultado de CI. A comprovação completa no macOS é a execução local acima.
- `55b5a88` só altera este relatório, fora do filtro de caminhos do push; não tem run próprio. O código, dependências, testes e workflows são idênticos aos de `e75eda3b`. `gh run rerun` e `gh workflow run` retornaram código 4 sem autenticação; a tentativa autenticada de rerun foi rejeitada pelo GitHub com `HTTP 401: Bad credentials`. Além disso, `main`, a branch padrão, não contém este arquivo de workflow; o GitHub só aceita `workflow_dispatch` para um workflow presente na branch padrão.

Nenhum item de `PARIDADE.md` foi fechado.

---

## Histórico da rodada 3 — margem deslocada pela barra do WKWebView (tarefa 6)

- **Branch:** `devin/fix-margem-pdf-macos` (a partir de `origin/summa-nativo/fase-1` em `a695f02a`)
- **Commits:**
  - `5bc2e9db` — `test(macos-pdf): adiciona testes de regressão para margem do PDF com barra de rolagem WKWebView` (testes falhando antes da correção)
  - `bc60a802` — `fix(macos-pdf): suprime barra de rolagem do WKWebView na captura de PDF` (correção mínima + baseline macOS)
- **Ambiente de verificação:** macOS (Apple Silicon `arm64`), Node `v25.x`, Rust release local (`Summa.app` assinado ad-hoc `signingIdentity="-"`), dados 100% sintéticos (semente `pdfescala` / `Cálculo ILucas`).

---

## 1. Comportamento confirmado na 1.5.3 (`FariaDev/summa`, tag `v1.5.3` / `c9f15cf8`)

A fiel gera o PDF via Chromium `webContents.printToPDF` (`desk/material-pdf.cjs:169-177`) em `@media print` (`desk/src/materials/print.css:5-14`), onde a barra de rolagem do sistema não existe.

Rodando a 1.5.3 no mesmo macOS com a mesma semente sintética `pdfescala` nos dois modos do sistema (`-AppleShowScrollBars Always` e `-AppleShowScrollBars WhenScrolling`):

| Modo `-AppleShowScrollBars` | `inicioXMedianoPt` | `fimXMedianoPt` | `larguraUtilPt` | `folhas` | `ultimoPorFolha` |
| --- | ---: | ---: | ---: | ---: | --- |
| `Always` | **45,00 pt** | 547,61 pt | 502,61 pt | 5 | `[15, 32, 49, 107, 112]` |
| `WhenScrolling` | **45,00 pt** | 547,61 pt | 502,61 pt | 5 | `[15, 32, 49, 107, 112]` |

A margem esquerda da 1.5.3 é **45,00 pt** (`16 mm ≈ 45,35 pt` de `@page` / `(210 - 178) / 2 mm`) e **não varia** com a configuração de barra de rolagem do macOS (delta `0,00 pt`).

---

## 2. Causa raiz (`arquivo:linha`)

1. `summa-nativo/tauri/src-tauri/src/material_pdf.rs:51-52` e `material_pdf.rs:313-343`: no macOS, o porte abre uma janela oculta de `794 × 1123` px CSS e captura o PDF com `WKWebView.createPDFWithConfiguration:` (`criar_fatia`), que renderiza em **layout de tela** (`@media screen`), não em `@media print`.
2. `summa-nativo/tauri/casca-real/src/materials/print.css:15` (vendored da 1.5.3): o documento usa `.pdf-doc { width: 178mm; margin: 0 auto }`.
3. `summa-nativo/tauri/material-print.html:12-64` e `summa-nativo/tauri/src-tauri/src/material_pdf.rs:212-221`: como não havia supressão da barra de rolagem no layout de tela antes de `createPDFWithConfiguration:`, quando o macOS exibia barra de rolagem clássica (`AppleShowScrollBars=Always` ou mouse externo conectado), o WKWebView reservava ~15–17 px CSS para a calha da barra, encolhendo a viewport útil de `794 px` para `~777–779 px` e deslocando o `.pdf-doc` centralizado em `~6,4 pt` para a esquerda:
   - Antes da correção com `-AppleShowScrollBars Always`: `inicioXMedianoPt = 39,09 pt`
   - Antes da correção com `-AppleShowScrollBars WhenScrolling`: `inicioXMedianoPt = 45,47 pt`
   - Deslocamento reproduzido: **6,38 pt**.
4. `summa-nativo/tauri/scripts/pdf-escala-referencia.json:39-47`: a baseline `porSO.macos.inicioXMedianoPt` havia sido fixada em `39,84 pt` (valor capturado no CI headless sob barra clássica), mascarando o desvio de ~5,2 pt em relação aos `45 pt` da 1.5.3.

---

## 3. O que mudou

Correção mínima, restrita ao caminho de captura em tela do macOS (Windows e Linux continuam sem o atributo e imprimindo via `@media print`):

1. **`summa-nativo/tauri/src-tauri/src/material_pdf.rs:199-221`**: no módulo `#[cfg(target_os = "macos")] mod nativo`, adicionada `script_gerar_macos(carga)` que define `document.documentElement.dataset.semBarraRolagem = ''` antes de chamar `window.__summaGerarMaterialPdf(...)`, usada por `disparar_render`.
2. **`summa-nativo/tauri/material-print.html:53-63`**: adicionada regra CSS `@media screen` para `html[data-sem-barra-rolagem], html[data-sem-barra-rolagem] body { overflow: hidden; }`. Não toca `casca-real/src/` (fidelidade intacta) nem `@media print`.
3. **`summa-nativo/tauri/scripts/pdf-escala-referencia.json:40,49`**: atualizada `porSO.macos.inicioXMedianoPt` de `39.84` para `45` (valor da 1.5.3; tolerância mantida em `±3 pt`, sem afrouxar critérios) e anotada a origem.

### Medição depois da correção (porte macOS release)

| Modo `-AppleShowScrollBars` | `inicioXMedianoPt` | `fimXMedianoPt` | `larguraUtilPt` | `folhas` | `ultimoPorFolha` |
| --- | ---: | ---: | ---: | ---: | --- |
| `Always` | **45,47 pt** | 548,31 pt | 502,84 pt | 5 | `[17, 34, 52, 109, 112]` |
| `WhenScrolling` | **45,47 pt** | 548,31 pt | 502,84 pt | 5 | `[17, 34, 52, 109, 112]` |

- Delta `Always` vs `WhenScrolling`: **0,00 pt** (antes: `6,38 pt`).
- Diferença em relação à 1.5.3 (`45,00 pt`): **+0,47 pt** (dentro de `±3 pt`).
- Largura útil (`502,84 pt`), paginação (`5` folhas) e `ultimoPorFolha` (`[17, 34, 52, 109, 112]`) idênticos nos dois modos.

---

## 4. Testes adicionados (falha antes → passa depois)

1. **E2E macOS real (`summa-nativo/tauri/tests/material-pdf-margem-macos.test.mjs`)**: inicia o binário release isolado duas vezes com a semente sintética `pdfescala`, passando `-AppleShowScrollBars Always` e `-AppleShowScrollBars WhenScrolling`, mede o PDF gerado com `medir-pdf-material.mjs` e exige delta `< 0,5 pt`, ambas dentro da tolerância da 1.5.3 (`45 ± 3 pt`) e paginação idêntica.
   - **Antes da correção (commit `5bc2e9db`):**
     ```
     ✖ macOS WKWebView: margem esquerda do PDF não muda com -AppleShowScrollBars Always vs WhenScrolling
       AssertionError: barra de rolagem deslocou a margem esquerda: Always=39.09 pt vs WhenScrolling=45.47 pt (delta=6.38 pt)
     ```
   - **Depois da correção (commit `bc60a802`):**
     ```
     ✔ macOS WKWebView: margem esquerda do PDF não muda com -AppleShowScrollBars Always vs WhenScrolling (10368.359125ms)
     ℹ tests 1 · pass 1 · fail 0
     ```
2. **Regressão estrutural (`summa-nativo/tauri/tests/casca-b11-d2d3.test.mjs`)**: `D2 macOS: página de impressão suprime barra de rolagem na captura de tela e mantém margem fiel à 1.5.3` — falhou antes da correção por ausência de `dataset.semBarraRolagem` e passou após a correção.
3. **Teste unitário Rust (`summa-nativo/tauri/src-tauri/src/material_pdf.rs`, `#[cfg(target_os = "macos")]`)**: `script_macos_marca_sem_barra_rolagem_antes_do_render` — garante que o atributo é definido antes de `window.__summaGerarMaterialPdf(`.

---

## 5. Saída da suíte inteira no macOS

Todos os comandos executados em `summa-nativo/tauri/` (e `src-tauri/` para `cargo test`):

| Comando | Resultado | Resumo da saída |
| --- | --- | --- |
| `E2E_PDF_MARGEM_EXIGIR=1 npm test` | **PASSOU** | `tests 2253, suites 9, pass 2250, fail 0, skipped 3 (59,6 s)` |
| `npm run verify:fidelidade` | **PASSOU** | `verify:fidelidade: ok — 673 arquivos conferem com desk/src v1.5.3 (nenhum byte divergiu).` |
| `npm run check` | **PASSOU** | `check: sintaxe ok em 732 arquivos.` / `guarda-sementes: ok` |
| `npm run test:parity` | **PASSOU** | `test:parity: 3 verificadores de paridade ok.` |
| `npm run test:proof` | **PASSOU** | `ALL PROOFS CHECK — provas verdes (77 módulos vendored, 75 artefatos conferidos).` |
| `npm run test:tear` | **PASSOU** | `PASS test lateral-entrega — 200/200 passed, 0 failed (2400 steps)` |
| `cargo test --locked --release` | **PASSOU** | `test result: ok. 581 passed; 0 failed; 1 ignored` |
| `node scripts/provar-pdf-escala.mjs --binario ... --ref scripts/pdf-escala-referencia.json` | **PASSOU** | `inicioXMedianoPt: 45.47, fimXMedianoPt: 548.31, larguraUtilPt: 502.84, folhas: 5` — `[pdf-escala] dentro da referência` |
| `SUMMA_TESTE_BIN=... npm run test:janela` | **16/17** | 16 casos passaram; única falha: `boot-sem-regravar` (corrida de abertura B7 do Caderno, pré-existente e fora de escopo — outra equipe está corrigindo) |

---

## 6. O que ficou sem verificar

- **Windows e Linux:** a regra CSS em `material-print.html` é compartilhada entre os 3 SOs, porém está estritamente condicionada a `@media screen` + atributo `html[data-sem-barra-rolagem]`, que só é escrito pelo módulo `#[cfg(target_os = "macos")]` em `material_pdf.rs`. A suíte completa não foi executada em Windows nem em Linux nesta máquina macOS.
- **`npm run test:atualizador`:** exige artefato pré-construído `pacote-0.1.0.app` em `~/Library/Caches/summa-nativo/atualizador-teste-work/` (ausente neste ambiente).
- **`test:janela` — `boot-sem-regravar`:** falhou por timeout esperando `desk.caderno.boot` (corrida B7 já atribuída a outra equipe, não tocada).
- **Artefato histórico `pdf-escala-medicao/titulos-depois/macos/medicao-porte.json`:** mantido inalterado por ser registro histórico da rodada anterior (`titulos-depois`).
