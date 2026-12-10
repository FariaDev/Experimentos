# Summa Nativo — protótipo Rune

Protótipo de medição da fase 0 (`summa-nativo/REGRAS.md`): a mesma fatia
da Summa 1.5.3 — leitor de PDF com busca, chat com LaTeX em streaming e
GeoGebra embutido — rodando em **Rune** (framework de UI em Rust
desenhado na GPU, pré-lançamento), o terceiro candidato ao lado de GPUI
e Tauri 2. Não é migração; nada vai para o repo da Summa.

Pin fixado antes do primeiro build e não trocado no meio: ver
[REGRAS-RUNE.md](REGRAS-RUNE.md) (`dev` @
`358872b72cc6ca70f1db09f2eb87984421728a24`, sem tags no repo).

## Como rodar

```sh
python3 -I ../comum/gerar_pdf.py /tmp/summa-nativo-rune-1000.pdf
cd summa-nativo/rune
export CARGO_TARGET_DIR=$HOME/Library/Caches/summa-nativo/target-rune
export CARGO_PROFILE_DEV_DEBUG=line-tables-only
../comum/pesado.sh cargo test     # busca (Bend), chat e leitor
../comum/pesado.sh cargo build    # depuração (o --snap headless só existe aqui)
BIN=$CARGO_TARGET_DIR/debug/summa-nativo-rune
"$BIN" --pdf /tmp/summa-nativo-rune-1000.pdf          # janela
```

Contrato aceito (o mesmo dos outros protótipos): `--pdf <caminho>`,
`SUMMA_NATIVO_MEDIR=1` (linhas `{"evento":…,"epoch_ms":…}` no stdout),
`SUMMA_NATIVO_ROLAR=1` (avança página a página até a última e emite
`rolagem_fim`), `SUMMA_NATIVO_TEMA=claro|escuro`. Apoios de captura:
`SUMMA_NATIVO_CAPTURA_ABA=geogebra|chat`,
`SUMMA_NATIVO_IR_IMPRESSA=700`, `SUMMA_NATIVO_BUSCAR=quaterniao` e as
cenas headless `leitor-700`, `busca`, `chat-meio`, `chat-fim`,
`geogebra` (`--scene … --snap … --at N --realtime`; o GeoGebra em
`--snap` mostra só o slot — a prova dele é a janela, ver abaixo).

## Veredito do teste de corte

Os três itens passaram, nesta ordem, com o binário de depuração:

1. **GeoGebra — PASSA.** O Rune não embute webview: `El::native_view`
   hospeda uma `NSView` do app e o app traz a sua `WKWebView`
   (documentado em `ELECTRON.md` do Rune, parcial, issue #412 — sem
   backend Linux e sem exemplo). A `WKWebView` aqui é criada por FFI
   mínimo (`AnyClass` + `msg_send!`, framework WebKit do sistema) e
   carrega o mesmo `ggb.html` da Summa em modo online. A Suíte abre e
   desenha inteira dentro da janela do Rune (capturas
   `geogebra-claro/escuro`, janela capturada com `screencapture -l`).
   Por que FFI e não `objc2-web-kit`? O grafo do Rune já traz duas
   gerações do objc2 (0.6 no núcleo, 0.5 no AccessKit/winit) e os
   bindings de WebKit disponíveis são da geração 0.5, incompatíveis com
   o `NSView` do núcleo — ver o comentário no `Cargo.toml`.
2. **LaTeX em streaming — PASSA.** O painel de chat usa o `Markdown`
   do `rune-kit` com a feature `math`: RaTeX como guest
   `ratex-math.wasm` em `wasmi`, numa thread fora da UI. As cinco
   fórmulas da fatia (inline: Euler, fração, matriz, soma; bloco:
   integral) renderizam, chegando em pedaços de 20 caracteres a cada
   30 ms (`chat.rs`). Diferença para a Summa: com o `$$` aberto o kit
   mostra a fonte TeX até renderizar (`chat-meio-*`); na Summa o bloco
   aberto fica quieto.
3. **PDF de 1000 páginas — PASSA.** Abrir, primeira página pintada,
   pular para a impressa 700 (física 710, pelo `/PageLabels`) e buscar
   `quaterniao` com o contador "1 de 3" do Bend funcionam (capturas
   `leitor-*`, `leitor-700-*`, `busca-*`). Motor: renderização por
   CoreGraphics via `PdfPreview` do `rune-image` (a feature
   `pdf-preview` do Rune); texto e rótulos por extrator próprio dos
   content streams (`leitor.rs` — infla `FlateDecode` com
   `miniz_oxide`). Custo: uma dependência nova pequena (`miniz_oxide`,
   já compilada pelo kit) e ~430 linhas de extrator; a limitação é
   real — fontes codificadas/`ToUnicode` de PDFs de verdade não são
   cobertos (pediriam `lopdf` ou PDFKit). A vista do leitor é mínima:
   uma página por vez (sem rolagem contínua virtualizada como o
   Tauri); a rolagem automática da medição avança página a página
   esperando cada raster.

## Bend

A regra `find.bend` (contador/"próximo" da busca) está reimplementada
em Rust em `src/busca.rs`, função a função, com as leis concretas de
`core/laws/find.bend` viradas em testes (17 testes no total do crate,
incluem o ciclo da fatia nas físicas 13/360/710 e o caso TASK-179 de
três ocorrências numa página). O contador e o alvo do "Próximo" saem
dessa reimplementação de verdade no app.

## Onde cada evento de medição é emitido

O app imprime as linhas JSON no stdout dele mesmo (processo único,
sem IPC). Só com `SUMMA_NATIVO_MEDIR=1`.

- **`primeira_pintura`** — no primeiro quadro do gancho
  `App::on_frame_presented`: o Metal confirmou o drawable na tela
  (a doc do Rune separa apresentação de submissão; em headless o
  gancho nunca chama, por isso a medição é com janela).
- **`primeira_pagina_pdf`** — no primeiro quadro apresentado depois
  que a página 1 foi rasterizada fora da UI e aplicada ao `Pixels`
  da vista (`aplicar_pagina` em `main.rs`).
- **`rolagem_fim`** — idem para a última página da rolagem automática.

## Capturas

Em `capturas/`: `leitor`, `leitor-700`, `busca`, `chat`, `geogebra`
em claro e escuro, mais `chat-meio-claro/escuro` (o meio do streaming,
com `$$` aberto). As de painel são `--snap` headless do binário de
depuração; as do GeoGebra são da janela real (`screencapture -l`,
janela localizada por `scripts/janela.swift` pelo pid), porque em
headless o slot nativo desenha só o fundo. Todas foram abertas e
conferidas PNG a PNG.

## Medição (ferramenta comum, 7 rodadas válidas + 1 aquecimento)

Sessão em `resultados/rune.json`, rodada pela API exportada de
`../medidas/medir.mjs` (`executarSessaoMedicao`, alvo `rune`) porque a
CLI da ferramenta só aceita `gpui|tauri|summa` — o núcleo e o contrato
são os mesmos, sem tocar a ferramenta compartilhada. Números contra a
linha de base de `../medidas/RESULTADOS.md` (medianas):

| Medida (ferramenta comum, medianas) | Summa 1.5.3 | GPUI (leitor) | Tauri 2 | **Rune** |
|---|---|---|---|---|
| `spawn` → 1ª pintura (ms) | 1133 [1112–1247] | 160 [156–173] | 443 [435–458] | **141 [126–154]** |
| `spawn` → 1ª página (ms) | 1171 [1148–1285] | 2180 [645–2223] (bimodal) | 543 [536–559] | **196 [183–208]** |
| Rolagem — parede | 69,8 s (driver CDP, não comparável) | 31,8 s (piso do contrato) | 36,1 s (piso do contrato) | **1,499 s (vinda página a página sem compasso — não comparável)** |
| Footprint parado | 455,9 MB | 331,8 MB* | 249,0 MB* | **100,4 MB†** |
| RSS parado | 768,4 MB | 374,3 MB* | 437,2 MB* | **123,2 MB†** |
| CPU na rolagem | 74,1 s (106%, piso) | 13,1 s (41%) | 28,7 s (80%) | **1,33 s (89% durante o passeio)** |
| Executável | .app 333.328.384 B | 26.290.288 B (solto, sem .app) | .app 15.200.256 B | **45.524.384 B (43,4 MiB, solto)** |

\* GPUI/Tauri: idle da sonda `--sem-rolar` (o checkpoint da sessão principal cai no meio da rolagem).
† Rune: a rolagem leva ~1,5 s, então o checkpoint "parado" (+13 s) cai **depois** do fim da rolagem —
parado e pós-rolagem são idênticos nos JSONs (100.352 KB de footprint nas 7 rodadas). O número vale como
memória do app com uma página retida (o leitor é uma-página-por-vez, sem cache), não como idle pré-rolagem
comparável. Sessão com `cargaVariou: true` (7 válidas, 0 inválidas); as faixas são apertadas mesmo assim.
Correção do orquestrador (19:41): as colunas Summa/GPUI/Tauri desta tabela traziam valores de outra base
que não batia com RESULTADOS.md; substituídos pelas medianas das sessões comuns verificadas.

Leitura honesta: arranque e 1ª página são os mais rápidos dos quatro
(pintura 141 ms, página 196 ms), e a memória medida é a menor (uma
página rasterizada por vez, sem cache de documento — ver †). Mas a
"rolagem" aqui **não é comparável**: o passeio rasteriza as 1000
páginas em sequência, sem o compasso de quadros dos outros (CPU ≈89%
de um núcleo durante ~1,5 s, contra 41% do GPUI e 80% do Tauri em
parede de ~32–36 s): a parede curta é trabalho despejado sem respiro
numa vista de uma página por vez, não rolagem contínua eficiente.
Não há `.app`/DMG (o `rune bundle` não existe ainda); os 43,4 MiB são o
binário de release solto, sem assinatura nem runtime separado.

## Limites honestos deste protótipo

- **Pré-lançamento com `dev` andando rápido**: o HEAD do Rune mudou
  entre o `ls-remote` e o clone (minutos). O pin congela um rev; bump
  exige realinhar os cinco patches do `[patch.crates-io]`.
- **Sem backend Linux para `native_view`** (issue #412 do Rune): o
  GeoGebra aqui é macOS; no Linux o slot desenharia só o fundo.
- **Sem instalador**: não há `rune bundle` ainda (o `rune-cli` do Rune
  tem `new`/`dev`/`check`); a medição roda o binário solto de release
  (43,4 MiB medidos; o de depuração tem ~200 MB com símbolos).
- **Leitor mínimo**: sem zoom/rotação/notas/divisor — uma página por
  vez, rasterizada sob demanda (memória baixa por construção, mas
  também sem a rolagem contínua do Tauri).
- **GeoGebra só online**: sem o pacote offline `mesa-ggb://`, sem
  sessão própria e sem snapshot do tutor (como no Tauri).
