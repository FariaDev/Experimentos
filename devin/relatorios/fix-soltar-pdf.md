# Correção — Windows: PDF solto na janela não abre

- Branch: `devin/fix-soltar-pdf` (base: `origin/summa-nativo/fase-1` em `a695f02a`)
- Referência: Summa `v1.5.3` (`FariaDev/summa`, tag `v1.5.3`)
- Ambiente desta execução: Windows Server 2022, Node `v24.22.2`

## Comportamento na referência (1.5.3)

Na Summa 1.5.3 (`desk/src/pdf/pdf.mjs:453-481`, `desk/src/pdf/pdfjs-loader.mjs:8,30`), soltar um PDF sobre o painel do leitor aciona `dropPDF` → `window.desk.openDroppedPDF` → `this.load(out.path)` → `cachedPdf` → `loadPdfjs()` → `pdfjs.getDocument(...)`, abrindo o documento na página 1 (confirmado na rodada 2 no Windows em `devin/fechados-cedo-windows`, onde o Electron 1.5.3 com Chromium `156.0.8078.129` abriu o PDF sintético em `1 / 3`). O Electron 1.5.3 usa o build padrão `pdfjs-dist/build/pdf.mjs` porque seu Chromium embutido já implementa `Uint8Array.prototype.toHex` (ES2025, Chromium 140+).

## Causa raiz (`arquivo:linha`)

O caminho de drag-and-drop nativo do porte no Windows entrega o arquivo ao leitor normalmente (`src-tauri/src/lib.rs` emite `casca-pdf-soltado`, `casca-real/shim-boot.mjs:7012-7069` despacha o `DragEvent('drop')` no painel, `casca-real/src/pdf/pdf.mjs:453-475` chama `openDroppedPDF` e valida o cabeçalho `%PDF-` em `src-tauri/src/janela.rs:1515-1559`).

A falha acontece dentro do `pdfjs-dist@6.5.438` ao abrir os bytes do PDF em WebView2 com Chromium anterior ao 140 (medido na rodada 2 em WebView2 `131.0.2903.86`): `node_modules/pdfjs-dist/build/pdf.worker.mjs:60423` chama `hashOriginal.toHex()` para montar `fingerprints`, lançando `TypeError: hashOriginal.toHex is not a function` (capturado em `casca-real/src/pdf/pdf.mjs:613` como `PDF não abriu: hashOriginal.toHex is not a function`).

O porte empacotava o build padrão (`pdfjs-dist/build/*`, sem polyfills) em vez do build legado (`pdfjs-dist/legacy/build/*`, que inclui o polyfill de `Uint8Array.prototype.toHex` em `legacy/build/pdf.worker.mjs:5268` e `legacy/build/pdf.mjs`):

- `summa-nativo/tauri/scripts/copiar-pdfjs.mjs:24,31` — copiava `node_modules/pdfjs-dist/build/pdf.worker.mjs` para `public/pdfjs-worker/pdf.worker.mjs` e `node_modules/pdfjs-dist/build/pdf.mjs` para `public/pdfjs-dist/build/pdf.mjs`.
- `summa-nativo/tauri/casca-real/pdfjs-porte.mjs:9,12` — importava e reexportava `../node_modules/pdfjs-dist/build/pdf.mjs`.
- `summa-nativo/tauri/vite.config.js:30-38` — `cascaNodeModules()` resolvia imports diretos de `casca-real/src/` (como `casca-real/src/study/free-study-pdf.mjs:278`) para `node_modules/pdfjs-dist/build/pdf.mjs`.
- `summa-nativo/tauri/src/pdf/pdfjs-loader.mjs:15,20,51` — importava `pdfjs-dist/build/pdf.mjs` e `pdfjs-dist/build/pdf.worker.mjs`.

`casca-real/src/` permaneceu intacto (cópia fiel da v1.5.3).

## O que mudou

1. `summa-nativo/tauri/casca-real/pdfjs-porte.mjs`: trocado o import e reexport para `../node_modules/pdfjs-dist/legacy/build/pdf.mjs`.
2. `summa-nativo/tauri/scripts/copiar-pdfjs.mjs`: trocadas as origens de `pdf.worker.mjs` e `pdf.mjs` para `node_modules/pdfjs-dist/legacy/build/`.
3. `summa-nativo/tauri/vite.config.js`: em `cascaNodeModules()`, redirecionados `node_modules/pdfjs-dist/build/pdf(.worker)?.mjs` para `node_modules/pdfjs-dist/legacy/build/$1` sem tocar em `casca-real/src/`.
4. `summa-nativo/tauri/src/pdf/pdfjs-loader.mjs`: trocados `WORKER_URL_FALLBACK`, o import `?url` do worker e o `load` padrão para `pdfjs-dist/legacy/build/`.
5. `summa-nativo/tauri/tests/pdfjs-webview-legado.test.mjs`: teste de regressão com 5 casos sintéticos reproduzindo ambiente sem `Uint8Array.prototype.toHex`/`toBase64`/`fromBase64`/`fromHex` e `Map.prototype.getOrInsertComputed` (incluindo escopo isolado do worker).

## Teste de regressão (falha antes → passa depois)

Comando:

```sh
cd summa-nativo/tauri && node --test tests/pdfjs-webview-legado.test.mjs
```

Antes da correção (`07e37b45`): 5 falhas (`0 pass / 5 fail`), reproduzindo exatamente `UnknownErrorException: hashOriginal.toHex is not a function` em `casca-real/pdfjs-porte.mjs`, `public/pdfjs-dist/build/pdf.mjs` e `src/pdf/pdfjs-loader.mjs`, ausência do polyfill de `toHex` em `public/pdfjs-worker/pdf.worker.mjs` em escopo isolado e resolução não-legada em `vite.config.js`.

Depois da correção (`778333cd`): 5/5 passando (`tests 5, pass 5, fail 0`), junto com `tests/pdf-altura-grade.test.mjs` (12/12 passando).

## Saída da suíte (Windows)

Executado em `summa-nativo/tauri`:

- `npm run build`: `✓ built in 3.30s` (pré-build executou `copiar-pdfjs` + `gerar-shim-casca` sem alterar `casca.html`).
- `npm run check`: `check: sintaxe ok em 732 arquivos.` + `guarda-sementes: ok (57 entradas na allowlist, 205 declarações)`.
- `npm run verify:fidelidade`: `ok — 673 arquivos conferem com desk/src v1.5.3 (nenhum byte divergiu)`.
- `npm run test:parity`: `3 verificadores de paridade ok` (60000 comparações core, 20000 find, worklog ok).
- `npm test`: `tests 2256, suites 9, pass 2240, fail 0, cancelled 0, skipped 16` (mesmos 16 skips POSIX da base).

## O que ficou sem verificar

- **Compilação/execução do binário Tauri no Windows (`cargo test` / arraste real no WebView2 131):** `cargo` e `rustc` não estão instalados nesta VM Windows, nem há runtime WebView2 `131.0.2903.86` instalado localmente; a reprodução e verificação foram feitas via build Vite + subprocessos Node isolados sem `Uint8Array.prototype.toHex` nos mesmos módulos e worker que o app empacota.
- **Suítes em macOS e Linux:** código JS/Vite compartilhado não foi rodado em hosts macOS nem Linux nesta sessão Windows.
- **`npm run test:proof`:** `bend` não está instalado nesta VM (provas ignoradas pelo próprio script).
