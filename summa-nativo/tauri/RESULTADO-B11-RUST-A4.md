# B.11 Rust A4 — `casca_material_gerar_pdf` no Windows (PDF do material)

Achado alto da revisão Rust (21/12): fora do macOS o comando devolvia
erro, embora a fiel gere o PDF do material em qualquer sistema
(`printToPDF` do Electron, `desk/material-pdf.cjs:349`).

## O que mudou (`material_pdf.rs`, só acréscimos + despacho)

- Novo `mod nativo_win` (`#[cfg(windows)]`) com o mesmo fluxo do
  macOS (`gerar`: janela escondida → carga → pronto → render →
  resultado → PDF, com o mesmo guarda de uma impressão por vez e o
  mesmo `traduzir_resultado`):
  - textos via `eval_with_callback` do Tauri (o resultado volta
    serializado em JSON; string é desembrulhada aqui);
  - carga esperada por `document.readyState === 'complete'`;
  - PDF pelo `PrintToPdf` do WebView2 (`ICoreWebView2_7`) a arquivo
    temporário (lido e apagado no fim, sucesso ou erro), com ajustes
    fiéis à opção da fiel: A4, margens do `@page` (18/16/20 mm)
    explícitas porque o WebView2 não tem `preferCSSPageSize`,
    fundos ligados, cabeçalho/rodapé desligados, escala 1.
  - o WebView2 pagina pelo `@page` da página de impressão, então não
    há `medir_folhas`/`paginar_pdf` neste caminho (esses continuam só
    no macOS, intocados).
- Despacho do comando: macOS → `nativo::gerar` (como antes);
  Windows → `spawn_blocking(nativo_win::gerar)`; outros (Linux) →
  erro nomeado preciso, sem prometer motor WKWebView:
  "ainda não tem motor silencioso nesta plataforma (Linux)".
- O caminho macOS não mudou uma linha (o módulo `nativo` inteiro
  segue como estava; o despacho só ganhou o braço cfg(windows)).

## Provas

- macOS (nesta máquina): `cargo test material_pdf` 8/8 com o código
  novo presente (o módulo Windows é cfg-fora aqui); `npm test`
  683/683; `check` 283.
- Windows: a compilação é provada pelo CI da fusão (×3). As APIs
  foram conferidas contra as fontes locais que existem aqui
  (`tauri::WebviewWindow::eval_with_callback` em tauri-2.13,
  `wry::Webview2Webview::environment`, e o padrão
  `pv.controller().CoreWebView2()` já usado em `vista.rs`); o
  `PrintToPdf`/`PrintToPdfCompletedHandler` seguem o uso publicado
  para webview2-com com Tauri 2.
- Comportamento em campo no Windows NÃO foi exercitado (sem máquina
  Windows aqui): margens `@page` vs ajustes explícitos, quebra de
  página do Chromium e o arquivo temporário são prova de campo
  pendente, registrada como limite — nada de `[x]` novo por isto.

## O que fica

- Linux: continua recusando com nome claro. O análogo silencioso no
  WebKitGTK (operação de impressão para arquivo) não está ligado —
  fatia futura com dono (orquestradora), com prova GUI no Linux.
  O achado entra portanto como parcial: sai do "só macOS" para
  "macOS + Windows (compilação provada, campo pendente)".
