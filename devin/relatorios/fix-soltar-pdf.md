# Correção — Windows: PDF solto na janela não abre (`devin/fix-soltar-pdf`)

**Status: pronta**

- Branch: `devin/fix-soltar-pdf` (rebased no topo atual de `origin/summa-nativo/fase-1` em `bb477bab`; código em `2bba08a5`).
- Referência: Summa `v1.5.3` (`FariaDev/summa`, commit `4ff6c30692485c715875035b96467270b3e2a683`, Electron `45.6.1` / Chromium `156.0.8078.129`).
- Fixture sintético único nos 3 sistemas: `summa-nativo/tauri/scripts/gerar-pdf-sintetico.mjs` (3 páginas, SHA-256 `51e60b1fc5003a7e1ad6c838672bdffad2e927b5696be28c087a1890dcff2f51`). Todos os testes usaram isolamento de captura (`scripts/isolamento-captura.mjs`) e apenas dados sintéticos.

## Comportamento na referência (1.5.3)

Na Summa 1.5.3 (`desk/src/pdf/pdf.mjs:453-481`, `desk/src/pdf/pdfjs-loader.mjs:8,30`), soltar um PDF sobre o painel do leitor aciona `dropPDF` → `window.desk.openDroppedPDF` → `this.load(out.path)` → `cachedPdf` → `loadPdfjs()` → `pdfjs.getDocument(...)`, abrindo o documento na página 1. O Electron 1.5.3 usa o build padrão `pdfjs-dist/build/pdf.mjs` porque seu Chromium embutido (`156.0.8078.129`) já implementa `Uint8Array.prototype.toHex` (ES2025, Chromium 140+).

## Causa raiz (`arquivo:linha`)

O caminho de drag-and-drop nativo do porte no Windows entrega o arquivo ao leitor normalmente (`src-tauri/src/lib.rs` emite `casca-pdf-soltado`, `casca-real/shim-boot.mjs:7012-7069` despacha o `DragEvent('drop')` no painel, `casca-real/src/pdf/pdf.mjs:453-475` chama `openDroppedPDF` e valida o cabeçalho `%PDF-` em `src-tauri/src/janela.rs:1515-1559`).

A falha ocorria dentro do `pdfjs-dist@6.5.438` ao abrir os bytes do PDF em WebView2 com Chromium anterior ao 140 (medido na rodada 2 em WebView2 `131.0.2903.86`): `node_modules/pdfjs-dist/build/pdf.worker.mjs:60423` chama `hashOriginal.toHex()` para montar `fingerprints`, lançando `TypeError: hashOriginal.toHex is not a function` (capturado em `casca-real/src/pdf/pdf.mjs:613`).

O porte empacotava o build padrão (`pdfjs-dist/build/*`, sem polyfills) em vez do build legado (`pdfjs-dist/legacy/build/*`, que inclui o polyfill de `Uint8Array.prototype.toHex` em `legacy/build/pdf.worker.mjs:5268` e `legacy/build/pdf.mjs`):

- `summa-nativo/tauri/scripts/copiar-pdfjs.mjs:24,31`
- `summa-nativo/tauri/casca-real/pdfjs-porte.mjs:9,12`
- `summa-nativo/tauri/vite.config.js:30-38`
- `summa-nativo/tauri/src/pdf/pdfjs-loader.mjs:15,20,51`

`casca-real/src/` permaneceu intacto (cópia fiel byte a byte da v1.5.3).

## O que mudou

1. `summa-nativo/tauri/casca-real/pdfjs-porte.mjs`: import e reexport trocados para `../node_modules/pdfjs-dist/legacy/build/pdf.mjs`.
2. `summa-nativo/tauri/scripts/copiar-pdfjs.mjs`: origens de `pdf.worker.mjs` e `pdf.mjs` trocadas para `node_modules/pdfjs-dist/legacy/build/`.
3. `summa-nativo/tauri/vite.config.js`: em `cascaNodeModules()`, redirecionados `node_modules/pdfjs-dist/build/pdf(.worker)?.mjs` para `node_modules/pdfjs-dist/legacy/build/$1` sem tocar em `casca-real/src/`.
4. `summa-nativo/tauri/src/pdf/pdfjs-loader.mjs`: `WORKER_URL_FALLBACK`, import `?url` do worker e `load` padrão trocados para `pdfjs-dist/legacy/build/`.
5. `summa-nativo/tauri/tests/pdfjs-webview-legado.test.mjs`: teste de regressão com 5 casos sintéticos removendo `Uint8Array.prototype.toHex`/`toBase64`/`fromBase64`/`fromHex` e `Map.prototype.getOrInsertComputed` em processo isolado (falhou 5/5 antes em `07e37b45`; passa 5/5 após a correção).

## Suítes completas nos 3 sistemas (após rebase em `bb477bab`, HEAD `2bba08a5`)

| Comando | Linux (Ubuntu 22.04, x86-64, WebKitGTK 2.50.4) | macOS (26.6.2, arm64, WebKit 21624.5.1.11.3) | Windows (Server 2022, x64, WebView2 159.0.4402.72) |
|---|---|---|---|
| `npm ci` | exit 0 (44 pkgs, 0 vuln) | exit 0 (45 pkgs, 0 vuln) | exit 0 |
| `npm run build` | exit 0 (`1.42s`) | exit 0 (520 módulos) | exit 0 (`1.14s`) |
| `npm run check` | exit 0 (732 arquivos) | exit 0 (732 arquivos; guarda 57/205) | exit 0 (732 arquivos) |
| `npm run verify:fidelidade` | exit 0 (673 arquivos idênticos à 1.5.3) | exit 0 (673 arquivos idênticos à 1.5.3) | exit 0 (673 arquivos idênticos à 1.5.3) |
| `npm run test:parity` | exit 0 (3/3) | exit 0 (3/3) | exit 0 (3/3) |
| `npm test` | 2252 pass, 0 fail, 5 skip (2 env-gated passam 2/2 isolados) | 2255 pass, 0 fail, 2 skip (com `SUMMA_153_DESK`) | 2241 pass, 0 fail, 16 skip (skips POSIX da base) |
| `npm run test:tear` | 200/200 pass (2400 steps) | 200/200 pass (2400 steps) | 200/200 pass (2400 steps, Bun 1.5.0) |
| `cargo test` | 577 pass, 0 fail, 2 ignored (`2.30s`) | 578 pass, 0 fail, 1 ignored (execução isolada) | 548 pass, 2 ignored + 2 falhas pré-existentes da `fase-1` no Server 2022 (ver abaixo) |
| Build Tauri | `tauri build --debug --no-bundle` exit 0 | `tauri build --debug --bundles app` exit 0 (`Summa.app`) | `tauri build --debug --no-bundle` exit 0 (`summa-nativo-tauri.exe`) |

Notas sobre execuções:
- **macOS:** na primeira execução paralela, `npm test` teve 1 falha intermitente em `encerrarArvoreDoFilho` (passou 2255/0 na repetição) e `cargo test` abortou no rustdoc por competir com o build do bundle (passou 578/0/1 isolado).
- **Windows (`cargo test`):** exatamente como diagnosticado em `devin/fix-rust-windows`, dois testes pré-existentes da `fase-1` não passam no Windows Server 2022 (build 20348) sem relação com `pdf.js`:
  1. `ggb_cache::testes_ggb_cache::ids_da_prova_da_153_gravam_e_leem_igual_em_cada_so` bloqueia acima de 60 s porque Win32 mapeia `con.b64` para o dispositivo de console `CON` no Server 2022 (filtrado com `--skip` para contabilizar os demais 548 aprovados).
  2. `opencode_orfaos::testes_orfaos_integracao::partida_seguinte_recolhe_so_o_orfao_do_ledger_e_preserva_o_vizinho` falha em `src/opencode_orfaos_integracao_testes.rs:154` (`CIM/PowerShell não respondeu em 2 s sob carga`), inclusive em execução isolada nesta VM.

## Prova 1 — Trocar o worker do `pdf.js` não muda a renderização (mesmo motor)

Comparação pixel a pixel entre worker **legado** (`pdfjs-dist/legacy/build/*`) e worker **moderno** (`pdfjs-dist/build/*`) da mesma versão `pdfjs-dist@6.5.438`, nas mesmas páginas 1–3 e temas claro/escuro:

| Sistema | Motor / método | Canvases comparados | Pixels alterados (`>0`) | Média RGB | Max diff | Bbox alterado |
|---|---|---|---|---|---|---|
| Linux | WebKitGTK `2.50.4` — dois builds completos do porte (`2bba08a5` legado × `eeadaac9` moderno) | 6 (`675×874`, p1–p3 × claro/escuro) | **0 (`0.0000%`)** | **0.0000** | **0** | nenhum |
| macOS | WKWebView / WebKit `21624.5.1.11.3` — WKWebView standalone com o `pdfjs-dist@6.5.438` exato do porte (workers reais) | 3 (`612×792`, p1–p3) | **0 (`0.0000%`)** | **0.0000** | **0** | nenhum |
| Windows | Edge WebView2 `159.0.4402.72` (Chromium `159.0.8154.113`) — dois builds completos de `summa-nativo-tauri.exe` (legado × moderno) | 6 (`662×617` visível, p1–p3 × claro/escuro) | **0 (`0.0000%`)** | **0.0000** | **0** | nenhum |

Resultado inequívoco nos 3 sistemas: a troca para o build legado do `pdf.js` altera **0,0000% dos pixels** renderizados no canvas PDF.

## Prova 2 — Comparação pixel a pixel Summa 1.5.3 × Porte (janela `1100×700`, 3 sistemas, 2 temas)

### Windows (`1100×700`, DPR 1 — Electron `45.6.1` / Chromium `156.0.8078.129` × Tauri WebView2 `159.0.4402.72`)

Recorte de canvas PDF: `[1, 82, 663, 699)` (`662×617` = `408.454` px, área pura do canvas sem barra superior nem scrollbar).

| Tema | Página | Área | Tamanho | Média RGB | `>0` | `>2` | `>10` | Max diff | Bbox |
|---|---|---|---|---|---|---|---|---|---|
| claro | 1 | janela | `1100×700` | 1.9593 | 1.9279% | 1.9230% | 1.9123% | 249 | `[152,8,1082,645]` |
| claro | 1 | canvas | `662×617` | **0.0000** | **0.0000%** | **0.0000%** | **0.0000%** | **0** | nenhum |
| claro | 2 | janela | `1100×700` | 1.7340 | 1.6034% | 1.5984% | 1.5899% | 241 | `[152,8,1082,643]` |
| claro | 2 | canvas | `662×617` | **0.0000** | **0.0000%** | **0.0000%** | **0.0000%** | **0** | nenhum |
| claro | 3 | janela | `1100×700` | 1.7340 | 1.6034% | 1.5984% | 1.5899% | 241 | `[152,8,1082,643]` |
| claro | 3 | canvas | `662×617` | **0.0000** | **0.0000%** | **0.0000%** | **0.0000%** | **0** | nenhum |
| escuro | 1 | janela | `1100×700` | 2.0980 | 1.9281% | 1.9227% | 1.9130% | 233 | `[152,8,1082,645]` |
| escuro | 1 | canvas | `662×617` | **0.0000** | **0.0000%** | **0.0000%** | **0.0000%** | **0** | nenhum |
| escuro | 2 | janela | `1100×700` | 1.8642 | 1.6035% | 1.5987% | 1.5906% | 233 | `[152,8,1082,643]` |
| escuro | 2 | canvas | `662×617` | **0.0000** | **0.0000%** | **0.0000%** | **0.0000%** | **0** | nenhum |
| escuro | 3 | janela | `1100×700` | 1.8642 | 1.6035% | 1.5987% | 1.5906% | 233 | `[152,8,1082,643]` |
| escuro | 3 | canvas | `662×617` | **0.0000** | **0.0000%** | **0.0000%** | **0.0000%** | **0** | nenhum |

No Windows, mesmo comparando motores distintos (Electron Chromium 156 × WebView2 Chromium 159), todas as 6 renderizações do canvas PDF são **bit a bit idênticas (`0.0000%`)**. Os `1.60%–1.93%` de diferença na janela inteira ficam 100% fora do canvas PDF (botões nativos de overlay `− □ ×` na barra superior, minuto do relógio da sessão e estado do tutor no painel direito).

### Linux (`1100×700`, DPR 1 — Electron `45.6.1` / Chromium `156` × Tauri WebKitGTK `2.50.4`)

| Tema | Página | Área | Tamanho | Média RGB | `>0` | `>10` | `>16` | `>64` | Bbox |
|---|---|---|---|---|---|---|---|---|---|
| claro | 1 | janela | `1100×700` | 3.244 | 3.663% | 3.293% | 3.108% | 1.807% | `[18,8,1088,696)` |
| claro | 1 | canvas | `663×616` | 4.104 | 3.252% | 3.035% | 2.948% | 2.290% | `[59,80,413,199)` |
| claro | 2 | janela | `1100×700` | 3.485 | 3.585% | 3.230% | 3.063% | 2.123% | `[18,8,1088,696)` |
| claro | 2 | canvas | `663×616` | 4.779 | 4.129% | 3.868% | 3.749% | 2.893% | `[60,79,441,407)` |
| claro | 3 | janela | `1100×700` | 2.150 | 2.340% | 2.070% | 1.921% | 1.233% | `[18,8,1088,696)` |
| claro | 3 | canvas | `663×616` | 2.246 | 1.717% | 1.607% | 1.555% | 1.216% | `[60,80,413,164)` |
| escuro | 1 | janela | `1100×700` | 4.768 | 3.923% | 3.470% | 3.339% | 2.570% | `[18,8,1088,700)` |
| escuro | 1 | canvas | `663×616` | 4.104 | 3.252% | 3.035% | 2.948% | 2.290% | `[59,80,413,199)` |
| escuro | 2 | janela | `1100×700` | 5.130 | 4.397% | 3.928% | 3.771% | 2.890% | `[18,8,1088,700)` |
| escuro | 2 | canvas | `663×616` | 4.779 | 4.129% | 3.868% | 3.749% | 2.893% | `[60,79,441,407)` |
| escuro | 3 | janela | `1100×700` | 3.794 | 3.133% | 2.760% | 2.626% | 2.001% | `[18,8,1088,700)` |
| escuro | 3 | canvas | `663×616` | 2.246 | 1.717% | 1.607% | 1.555% | 1.216% | `[60,80,413,164)` |

A diferença 1.5.3 × porte no Linux decorre do ajuste fit-to-width pela largura de scrollbar (`665×861` no Electron × `675×874` no WebKitGTK) e rasterização Skia × Cairo; zero pixels vêm da troca de worker (0,0000% na prova mesmo motor).

### macOS (`1100×700` lógico — Electron `45.6.1` / Chromium `156` × Tauri WKWebView / WebKit `21624.5.1.11.3`)

Recorte de canvas PDF: `[0, 116, 675, 700)` (`675×584`).

| Tema | Página | Área | Média RGB | `>0` | `>10` | `>16` | `>64` | Bbox |
|---|---|---|---|---|---|---|---|---|
| claro | 1 | janela | 1.1184 | 2.394% | 1.758% | 1.467% | 0.533% | `[20,40,1088,688)` |
| claro | 1 | canvas | 1.3749 | 2.537% | 1.885% | 1.628% | 0.713% | `[61,80,414,200)` |
| claro | 2 | janela | 1.1037 | 2.506% | 1.724% | 1.439% | 0.560% | `[20,40,1088,688)` |
| claro | 2 | canvas | 1.1760 | 2.666% | 1.730% | 1.487% | 0.680% | `[62,79,442,407)` |
| escuro | 1 | janela | 1.1110 | 2.392% | 1.755% | 1.463% | 0.532% | `[22,40,1088,688)` |
| escuro | 1 | canvas | 1.3749 | 2.537% | 1.885% | 1.628% | 0.713% | `[61,80,414,200)` |
| escuro | 2 | janela | 1.0966 | 2.505% | 1.721% | 1.435% | 0.559% | `[22,40,1088,688)` |
| escuro | 2 | canvas | 1.1760 | 2.666% | 1.730% | 1.487% | 0.680% | `[62,79,442,407)` |

A diferença no macOS concentra-se em antialiasing de glifos e borda do retângulo azul (Skia × CoreGraphics; interior e bounds do retângulo azul são idênticos, delta máximo de borda 19/255). Zero pixels vêm da troca de worker.

## Prova 3 — Arrastar real no WebView2 (Windows)

Executado no desktop real do Windows Server 2022 com o binário `summa-nativo-tauri.exe` compilado desta branch (WebView2 `159.0.4402.72`) e uma janela real do Windows Explorer aberta na pasta isolada contendo `sintetico.pdf`:

1. **Antes:** Explorer à esquerda mostrando `sintetico.pdf`; porte à direita com o leitor vazio exibindo `Drop a PDF here`.
2. **Gesto real:** arraste físico do mouse (`left_click_drag`) do ícone `sintetico.pdf` no Explorer até a área de soltura do WebView2.
3. **Depois:**
   - Evento de soltura entregue ao porte (`desk.pdfSoltado "painel=0 caminho=...\\drop-src\\sintetico.pdf"`).
   - Validação e leitura executadas (`desk.openDroppedPDF`, `desk.pdfPageLabelsGet`, `desk.readPDF`, `desk.pdfjsWorker`).
   - Toast exibido: `“sintetico.pdf” opened in Problems.`.
   - Cabeçalho atualizado para `sintetico.pdf` e `1 / 3`; página 1 (`Capitulo Um Fundamentos`) renderizada normalmente na tela.
   - Zero erros de console ou `hashOriginal.toHex is not a function`.

## Ressalvas registradas com transparência

- **Versão do WebView2 nesta VM Windows:** o runtime disponível é Edge WebView2 `159.0.4402.72` (que já possui `toHex` nativo). A ausência de `Uint8Array.prototype.toHex` de WebView2 `< 140` (como o `131.0.2903.86` da rodada 2) continua coberta pelo teste de regressão `tests/pdfjs-webview-legado.test.mjs` (5/5 passando após remoção explícita da API em processo isolado, confirmando o polyfill no `dist/pdfjs-worker/pdf.worker.mjs` empacotado).
- **macOS (mesmo motor):** a comparação legado × moderno foi executada em WKWebView standalone com o `pdfjs-dist@6.5.438` exato do porte (workers reais), não em dois bundles `Summa.app` separados; em Linux e Windows foi executada em dois builds completos do binário Tauri.
- **Windows (`cargo test`):** os 2 testes pré-existentes da `fase-1` no Server 2022 (`ggb_cache` CON e `opencode_orfaos` CIM 2s) permanecem documentados em `devin/fix-rust-windows` e não têm relação com esta branch.

## Comando para reproduzir

```sh
cd summa-nativo/tauri && npm run build && node --test tests/pdfjs-webview-legado.test.mjs
```
