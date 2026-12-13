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

## Adendo 13/12 — prova de campo no CI Windows: limitação do runner

Decisão do Duet (09:25 BRT): compilação não prova captura; era
preciso um teste real no job Windows do CI (listar/capturar
nativos + PNG conferido, com log). O que foi medido lá, em três
tentativas sobre o mesmo código de produção:

1. Alvo Bloco de Notas: janela encontrada e listada; bitmap
   preto por 15 s de sonda (pixels não-pretos nunca apareceram).
2. Alvo janela própria pintada de vermelho (thread com message
   loop): `wm_paint=46 wm_print=0` — a janela pinta na tela,
   mas o `PrintWindow` nunca entrega `WM_PRINT`.
3. Diagnóstico no `renderizar`: DC/bitmap/select válidos e
   `PrintWindow=true` em todas as sondas (84×, erro residual
   `WIN32_ERROR(6)` é lixo de chamada anterior), nos dois flags
   (`PW_RENDERFULLCONTENT`=2 e `PW_CLIENTONLY`=1 sondados);
   `wm_print=0` nos dois.

Hipótese registrada na época: limitação da composição do runner,
pois `PrintWindow` devolvia `true` sem vermelho no bitmap nem
`WM_PRINT`. A prova de campo abaixo verificou um defeito no
pipeline; não reavaliou a composição do runner. Conforme a decisão,
o teste de campo virou `#[ignore]` com o comando exato
(`cargo test captura_real_janela_do_sistema -- --ignored --nocapture`),
o passo saiu do workflow, e a prova de campo no Windows ficou
com **dono Devin** (máquina Windows com tela), passo registrado
no `DEVIN.md` (item 9) e no `[~]` Conferir da PARIDADE. A
produção mantém a flag fiel (PW_RENDERFULLCONTENT) — no desktop
real é o caminho do `capture-win.cjs`.

## Adendo 13/12 — prova de campo no desktop Windows (Devin)

Windows Server 2022 Standard, build `20348.5622`, console interativo
(sessão 1), Rust estável `rustc 1.100.1 (20ddd0171 2026-11-25)`,
alvo `x86_64-pc-windows-msvc`. Base testada:
`02d39106c655b1559ee35b9efdd880a797b8a4b5`. Mesma máquina e
comando nos dois lados, em `src-tauri`:
`cargo test captura_real_janela_do_sistema -- --ignored --nocapture`.

Antes (base sem alterações; exit 101):

```text
captura_real diag: wm_paint=87 wm_print=0
PrintWindow tinha de renderizar o vermelho da janela em 15 s
test result: FAILED. 0 passed; 1 failed; 0 ignored; 0 measured; 267 filtered out; finished in 15.29s
```

Causa: `CreateCompatibleBitmap` usava o DC de memória recém-criado,
que começa com um bitmap monocromático. Numa sonda com janela
vermelha visível no desktop ativo, `PrintWindow` retornou `true`
nos dois casos: com o bitmap criado a partir do DC de memória, o
centro ficou preto; com o bitmap criado a partir do DC da tela,
o centro teve o vermelho esperado (`RGB C81E1E`). Não houve
`WM_PRINT` em nenhum dos dois casos; sua ausência não implica falta
de pixels. A correção cria o bitmap a partir do DC da tela
(`GetDC(None)`, liberado com `ReleaseDC`) e o seleciona no DC de
memória para a captura. A flag de produção continua sendo 2.

Depois (base + correção; exit 0):

```text
captura_real diag: wm_paint=2 wm_print=0
captura_real: retangulo=400x300 amostra_rgba=[0, 0, 0, 255, 0, 0, 0, 255, 0, 0, 0, 255, 0, 0, 0, 255]
test conferir::nativo_win::testes::captura_real_janela_do_sistema ... ok
test result: ok. 1 passed; 0 failed; 0 ignored; 0 measured; 267 filtered out; finished in 0.13s
```

A amostra do log são os quatro primeiros pixels, não a amostra
do vermelho: o teste só chega a essa linha depois de encontrar
vermelho no buffer; depois, confere assinatura e dimensões do PNG
capturado pelo PID. Isso fecha a lacuna de captura nativa no
Windows, não a de envio ponta a ponta a provedor real.

## Fora do escopo

- Linux segue erro de plataforma nomeado (a fiel também não
  captura no Linux: `windowCaptureAvailable` é win32||darwin).
- Consentimento/screen-recording não existe no Windows; a lista
  devolve `permission: true`, como o `captureAvailable=true` fiel.
