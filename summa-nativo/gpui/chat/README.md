# GPUI — chat com fórmula LaTeX em streaming

**Veredito: viável com ressalvas: o RaTeX rasterizado funciona (inline na baseline, bloco centrado, matriz e limites legíveis, nos dois temas), mas é imagem e não vetor, o `$$` aberto some até fechar, e o gpui-pre 0.3.0 exige rustc ≥ 1.100.1.**

Protótipo da fase 0 (`summa-nativo/REGRAS.md`): um painel de chat GPUI + gpui-component
mostrando uma resposta fixa do tutor em markdown que chega em streaming
(pedaços de ~20 caracteres a cada 30 ms), com fórmulas `$...$` inline e
`$$...$$` em bloco. Nada de PDF aqui (é de outro agente).

## O que o gpui-component já entrega (rev `38686fcf`)

Lendo o código no checkout do rev fixado, não só a doc:

- O `TextView` (gpui-base) já parseia markdown com os constructs `math_text`
  e `math_flow` do markdown-rs **ligados por padrão**:
  `crates/base/src/text/format/markdown.rs` transforma `$x$` em
  `Node::InlineMath` e `$$...$$` em `Node::Math`.
- **Sem plugin, matemática não é renderizada**: o inline reivindicado cai
  para o texto cru com os cifrões (`Node::InlineMath` em
  `crates/base/src/text/format/markdown.rs`), e o bloco `Node::Math` vira um
  bloco de código com o LaTeX dentro.
- A costura para plugar um motor é o `MarkdownPlugin`
  (`crates/base/src/text/markdown_ext.rs`): `parse` reivindica o nó,
  `render_inline` recebe `InlineRenderContext` (tamanho da fonte e estilo do
  texto no ponto) e devolve um `InlineElement` com
  `with_baseline(...)` — ou seja, **alinhamento à linha de base do texto é
  API de primeira classe**, não gambiarra.
- O exemplo `examples/markdown` do upstream já traz um plugin de matemática,
  mas ele roda **MathJax-full num subprocesso `node` por fórmula**
  (lê `GPUI_MATHJAX_ROOT` do `website/node_modules`), converte para SVG e
  desenha com `Image::from_bytes(ImageFormat::Svg, ...)`, com renderização
  inline assíncrona e fallback de texto enquanto o node não volta. Funciona
  no GPUI, mas exige node + a árvore do MathJax em runtime.
- `TextViewState::push_str` já re-parseia incrementalmente — o exemplo
  `examples/stream-markdown` faz streaming exatamente assim.

Não há renderizador de LaTeX embutido na biblioteca. A escolha do motor é nossa.

## A casca

Toda a dependência do motor fica atrás de `src/formula.rs`:

```rust
pub trait MotorFormula                       // ponto de troca
pub fn renderizar_formula(latex, modo, cor, tamanho_px, dpr) -> Result<FormulaRenderizada, ErroFormula>
pub struct CacheDeFormulas                   // chave: (latex, modo, cor, tamanho, dpr)
```

`FormulaRenderizada` devolve a imagem (`RenderImage` do GPUI) e as métricas
lógicas: largura, altura e **baseline a partir do topo**. O motor atual é o
RaTeX puro em Rust: `parse` → `layout` (estilo Text ou Display conforme o
modo) → display list → PNG (`ratex-render`, fontes KaTeX embutidas) →
decodifica e recolori pelo luminoso (o RaTeX rasteriza preto sobre branco;
branco vira transparente e o preto vira a cor do tema, preservando o
antialiasing nos meios-tons). A baseline vem de `height` da display list (em),
então o inline senta na linha de base do texto.

Erros carregam o LaTeX recebido e o que era esperado, por exemplo:
`nao consegui renderizar a formula ` + `` `\frac{a}{` `` + `: ParseError at … (esperado LaTeX matematico valido, ex.: \frac{a}{b})`.

A vista (`src/chat.rs`) só fala com a casca: dois plugins reivindicam
`InlineMath` e `Math` e desenham `img(...)` — inline via `InlineElement`
com baseline, bloco centrado num `div` flex. Se o motor falha, o inline
devolve `None` (o TextView mostra o `$...$` cru) e o bloco mostra o
`$$...$$` cru; nunca quebra a tela. O streaming é uma tarefa com timer de
30 ms que faz `push_str` de pedaços de ~20 caracteres no
`TextViewState` e rola para o fim.

## Comparação de motores

As cinco fórmulas de referência são as do enunciado: `e^{i\pi} + 1 = 0` e
`\frac{a}{b}` inline; `\int_0^1 x^2\,dx = \frac{1}{3}`,
`\begin{pmatrix} a & b \\ c & d \end{pmatrix}` e
`\sum_{k=1}^{n} k = \frac{n(n+1)}{2}` em bloco. Bancadas em `/tmp`
(`bench-formulas`, `bench-mitex`, `mathjax-bench`), binários de release
compartilhando o `target-gpui`; números abaixo com método.

| Critério | RaTeX → PNG (escolhido) | MathJax via node → SVG | mitex + Typst → SVG |
|---|---|---|---|
| Fidelidade nas 5 | 5/5, incl. matriz | 4/5: `pmatrix` vira caixa de erro | 5/5 com helper nosso |
| Inline na baseline | Sim, pela altura da caixa | Sim, via depth do SVG (padrão do exemplo) | Não provado: SVG do Typst é página, sem depth |
| Tempo por fórmula | 0,022–0,146 ms (mediana) | 220–421 ms (subprocesso) | 0,011 ms conversão + 62–128 ms compilar* |
| Peso | Bancada 6.048.496 B; app 26.601.392 B | 0 no binário; runtime: node + 41 MB | CLI Typst 44.728.976 B; conversor 844.752 B |
| Licença | MIT; fontes KaTeX OFL 1.1 | MIT (MathJax e node) | Apache-2.0 (os dois) |

\* A compilação do Typst foi medida com o CLI `typst` 0.15.1 (`compile --format svg`,
mediana de 5 por fórmula, incluindo spawn do processo e init de fontes).
Em processo, via crate, seria menos — mas a ordem de grandeza fica milhares
de vezes acima do RaTeX inteiro. O conversor mitex sozinho não entrega
imagem: ele cospe código Typst e deixa helpers (`pmatrix`, `\sqrt` e cia.)
para o integrador definir; aqui precisei de `#let pmatrix(..cells) =
math.mat(delim: "(", ..cells)` para a matriz compilar.

Detalhes de cada medida:

- **RaTeX (PNG e SVG)**: release, fonte 20 px, DPR 2, n=20 por fórmula,
  mediana e p90 na bancada. PNG: euler 0,036 ms, fração 0,022 ms, integral
  0,130 ms, matriz 0,069 ms, soma 0,146 ms. SVG (glifos embutidos) ficou na
  mesma faixa (0,040–0,149 ms) e foi medido, mas o caminho do app é PNG:
  a baseline sai direto da display list e não dependemos do renderizador
  SVG do GPUI aceitar tudo que o `ratex-svg` emite. Máquina com carga
  1 min ~3–4 nessa bancada. O limitador nem é o RaTeX: é o decode do PNG.
- **MathJax via node**: config igual à do exemplo upstream (`TeX` com
  pacotes `base`+`ams`, `SVG fontCache:"none"`). Por subprocesso, mediana
  de 5 por fórmula entre 220 ms (integral) e 421 ms (euler) — máquina
  carregada (carga 14–18 de outra thread), então é teto, não piso; num
  único processo node, as 5 fórmulas + startup custaram 181 ms no total.
  O gargalo é subir o node, não converter. Fidelidade: a matriz saiu como
  texto de erro `Unknown environment 'pmatrix'` com 39,367 ex de largura —
  a config do exemplo não cobre ambientes de matriz.
- **mitex + Typst**: conversão medida em release, n=30 rodadas × 5 fórmulas,
  mediana 0,011 ms/fórmula. A saída é Typst (`frac(a ,b)`,
  `integral _(0 )^(1 ) …`, `pmatrix( a zws , b zws ; c zws , d )`) — legível
  e correta para as cinco, com o helper de matriz acima. O peso é o motor
  Typst inteiro; e o SVG dele é documento paginado: sem API de baseline
  pronta para fórmula inline no meio do texto.

Por que o RaTeX venceu: é o único dos três que é Rust puro, entrega as
cinco fórmulas certas **com** baseline inline provada na tela, roda em
~0,1 ms sem subprocesso/runtime externo, e o custo de binário cabe num
app GPUI que já tem 26 MB. O `ratex-gpui` (wrapper terceiro que
também existe no crates.io) foi preterido: ele só devolve a imagem sem as
métricas de baseline que precisamos, e o núcleo do RaTeX direto na nossa
casca é menos superfície de terceiro.

## O que ficou feio ou errado

Visto nas capturas (`summa-nativo/gpui/capturas/`), com os olhos:

- **Espaçamento lateral do inline**: a imagem tem 6 px lógicos de margem de
  cada lado (protege glifo itálico de vazar). Em volta da fórmula inline
  sobra um respiro um pouco maior que o KaTeX daria. Aceitável, mas é o
  defeito visual mais constante.
- **`$$` aberto some até fechar**: no meio do streaming, com a integral em
  bloco pela metade, o parser não emite nada para aquele trecho — a tela
  mostra o texto até ali e um vão em branco onde o bloco vai nascer
  (ver `chat-meio-streaming.png`). Não quebra, e o enunciado permite
  “o texto cru ou nada”; o `$` inline não fechado aparece cru por um
  instante, como manda a regra.
- **Cor interna de LaTeX é achatada**: recolorimos o raster preto pela cor
  do tema no ponto do texto. Um `\color{red}` dentro da fórmula sairia na
  cor do texto, não vermelho. Para respostas de tutor, aceitável; é limitação
  real do caminho PNG-preto-no-branco.
- **Raster, não vetor**: ao trocar tamanho de fonte, DPR ou tema, a fórmula
  é re-rasterizada (o cache chaveia os três, então não há imagem errada
  servida). Em tela comum ficou nítido nas capturas (renderizamos no
  `scale_factor` da janela), mas quem comparar com SVG em zoom alto vai
  notar.
- **Janela inativa pausa o streaming no macOS**: com o app atrás de outra
  janela, o App Nap segura as tarefas e o texto para no meio (foi o que
  vimos na primeira rodada). Ativar a janela destrava. Num chat real a
  janela está ativa; fica registrado porque mordeu a captura.
- Faixa de título do macOS: com o tema escuro, o chrome padrão abria uma
  faixa branca no topo; corrigido com `TitlebarOptions { appears_transparent: true }`
  e respiro superior na vista. Sem título de janela (o nome do binário
  aparece no menu, não na barra).

## Como rodar

Pré-requisito que mordeu: o gpui-pre 0.3.0 que o rev pede usa
`std::mem::DropGuard` (e o gpui-macros usa `trim_prefix` instável), então
**rustc ≥ 1.100.1** é obrigatório — com o 1.99.1 que estava na máquina o
build morre em `E0658` dentro do `gpui`/`gpui-macros` do registro, antes
do nosso código. `rustup update stable` resolveu.

```sh
export CARGO_TARGET_DIR=$HOME/Library/Caches/summa-nativo/target-gpui
export CARGO_PROFILE_DEV_DEBUG=line-tables-only
cd summa-nativo/gpui/chat
rustup update stable   # se rustc < 1.100.1
../../comum/pesado.sh cargo build --release
$CARGO_TARGET_DIR/release/chat-demo
```

Variáveis:

| Variável | Efeito |
|---|---|
| `SUMMA_NATIVO_TEMA=claro\|escuro` | Força o tema (contrato da fase 0). |
| `SUMMA_NATIVO_MEDIR=1` | Imprime `{"evento":"primeira_pintura","epoch_ms":…}` no stdout. |
| `SUMMA_NATIVO_STREAM_LIMITE=N` | Stream só dos primeiros N caracteres (capturas no meio). |
| `SUMMA_NATIVO_CONGELAR_NO_DOLAR_ABERTO=1` | Para o stream assim que um `$$` abre sem fechar. |
| `SUMMA_NATIVO_STREAM_DEBUG=1` | Loga cada pedaço no stderr. |

`primeira_pintura` é emitida no primeiro `render` da vista: o GPUI não
expõe um gancho de “quadro apresentado” aqui, então o tempo é o do primeiro
quadro montado, a um frame de distância da apresentação real. Os eventos
`primeira_pagina_pdf` e `rolagem_fim` são do contrato do leitor de PDF e
não se aplicam a esta crate de chat.

Testes (casca de fórmula: fração com métricas/baseline coerentes, LaTeX
inválido devolvendo erro com o texto recebido, cache que não re-renderiza,
chaves distintas por cor/modo/tamanho; streaming: pedaços que reconstroem o
texto, limite, `$$` aberto detectado):

```sh
cargo test
```

## Capturas

- `summa-nativo/gpui/capturas/chat-claro.png` — fim do streaming, tema claro: inline na baseline, integral/soma/matriz em bloco centrados e legíveis.
- `summa-nativo/gpui/capturas/chat-escuro.png` — idem no escuro; fórmulas na cor do texto (brancas), legíveis.
- `summa-nativo/gpui/capturas/chat-meio-streaming.png` — congelado com `$$\int_0^1 x^2\,dx` aberta: nada do bloco na tela, resto íntegro.

Cada PNG foi aberto e conferido depois da captura (`screencapture -x -o -l`
na janela do app).
