# RESULTADO B.11 — capturar-Windows (Conferir no Windows)

Fatia enfileirada após a F2 (decisão do Duet 07:25 BRT, 13/12): o
A1 (disponibilidade/texto só-macOS) era provisório — a captura no
Windows não é impossível, só faltava portar. Esta fatia porta o
`desk/capture-win.cjs` da 1.5.3 e restaura texto e disponibilidade
fiéis.

## O que foi feito (`src-tauri/src/conferir.rs`)

- Novo `mod nativo_win` (cfg windows), nativo em Rust — sem
  PowerShell: `EnumWindows` lista as janelas visíveis com título
  (`id` = PID, como no listing fiel; `app` = nome do executável;
  `bounds` do `GetWindowRect`), e a captura renderiza a maior
  janela do PID com `PrintWindow(PW_RENDERFULLCONTENT)` sobre um
  bitmap de memória (`GetDIBits` 32bpp top-down, BGRA→RGBA),
  DPI-aware como o script fiel (`SetProcessDPIAware`).
- Erros pelas situações do script fiel, com os textos do catálogo
  (`err.capture.*`, pt/en): processo vivo sem janela → "Abra o
  {app} primeiro…" (`abrir_primeiro`); processo morto → o
  `janela_sumiu` que o porte já usava; minimizada ou retângulo
  vazio → `minimizada` ("A janela do {app} parece minimizada…");
  `PrintWindow` recusou → `render` ("Não foi possível capturar
  {app}: a janela não desenhou o próprio conteúdo…"). O `{app}`
  é o nome do executável do PID (a API do porte recebe só o id; o
  rótulo de exibição fiel, ex. "Xournal++", não viaja nela — a
  diferença fica nestes toasts, registrada aqui).
- `png_codificar`: encoder PNG próprio (RGBA, filtro 0, DEFLATE
  armazenado) — sem crate nova no grafo. Provado byte a byte no
  macOS contra o dourado de 1×1 gerado por Python/zlib.
- Restaurado o fiel: `ERRO_PLATAFORMA` = "Conferir está
  disponível no macOS e no Windows." (en idem) e
  `capturar_disponivel()` = macOS ou Windows, como o
  `windowCaptureAvailable` de `boot-host.mts:239`. Menu e atalho
  global voltam a valer no Windows com captura de verdade atrás.

## Prova

- Local (macOS): `cargo test conferir` 8/8 (inclui o dourado PNG,
  o texto restaurado e a disponibilidade); o código Windows não
  compila no macOS, então a compilação Win/Linux é provada pelo
  CI da branch antes do merge (mesmo padrão da fatia Rust A4).
- Campo Windows/Linux não exercitado nesta máquina — declarado
  como limite, sem `[x]` novo por isto. O item `[~]` Conferir da
  PARIDADE segue aberto pelo envio a provedor real não
  exercitado (B.3, já registrado), agora também pela ausência de
  campo Win/Linux; dono orquestradora.

## Fora do escopo

- Linux segue erro de plataforma nomeado (a fiel também não
  captura no Linux: `windowCaptureAvailable` é win32||darwin).
- Consentimento/screen-recording não existe no Windows; a lista
  devolve `permission: true`, como o `captureAvailable=true` fiel.
