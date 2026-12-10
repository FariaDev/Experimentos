# Leitor de PDF GPUI — protótipo da fase 0

Leitor de PDF nativo em GPUI + gpui-component sobre o PDF sintético de
1000 páginas: coluna rolável virtualizada, numeração impressa
(`/PageLabels`), ir-para pela página impressa, busca com destaque, tema
claro/escuro e o contrato de medição da fase 0.

## Como rodar

```sh
# gerar o PDF sintético (716 KB, 1000 páginas)
python3 -I summa-nativo/comum/gerar_pdf.py /tmp/summa-nativo-1000.pdf

export CARGO_TARGET_DIR=$HOME/Library/Caches/summa-nativo/target-gpui
export CARGO_PROFILE_DEV_DEBUG=line-tables-only
cd summa-nativo/gpui/leitor

# testes (rótulos, busca, texto, erro de leitura)
cargo test

# aplicativo (build pesado passa pela trava, como manda o REGRAS.md)
summa-nativo/comum/pesado.sh cargo build --release
./target/release/leitor-demo --pdf /tmp/summa-nativo-1000.pdf   # com CARGO_TARGET_DIR, o binário fica nele

# com medição
SUMMA_NATIVO_MEDIR=1 SUMMA_NATIVO_TEMA=escuro ./leitor-demo --pdf /tmp/summa-nativo-1000.pdf
# rolando o documento inteiro sozinho, do começo ao fim
SUMMA_NATIVO_MEDIR=1 SUMMA_NATIVO_ROLAR=1 ./leitor-demo --pdf /tmp/summa-nativo-1000.pdf
```

Variáveis:

| Variável | Efeito |
| --- | --- |
| `--pdf <caminho>` | PDF aberto na partida (erro claro com o caminho se não existir) |
| `SUMMA_NATIVO_MEDIR=1` | imprime os eventos JSON em stdout |
| `SUMMA_NATIVO_ROLAR=1` | rola o PDF inteiro após a primeira página e emite `rolagem_fim` |
| `SUMMA_NATIVO_TEMA=claro\|escuro` | força o tema da interface (a página fica sempre branca) |
| `SUMMA_LEITOR_IR_PARA` | gancho de captura: pula para a página impressa ao abrir |
| `SUMMA_LEITOR_BUSCAR` | gancho de captura: busca o termo ao abrir, com destaque |

## Escolha do motor

**Escolhido: hayro 0.10** (Rust puro, MIT/Apache-2.0), atrás da trait
`MotorPdf` (`src/motor_pdf.rs`) para poder trocar depois. Os números abaixo
são de benches locais de 20 páginas do PDF sintético a 1190×1684 px
(escala 2), 1 execução por motor, sob carga compartilhada da máquina —
suficientes para desempatar licença/distribuição, não como medição final.

### Comparação

| Critério | hayro 0.10 (escolhido) | pdfium-render 0.9.7 + libpdfium | gpui-pdf 0.8.3 | mupdf 0.8 |
| --- | --- | --- | --- | --- |
| Licença | MIT/Apache-2.0 | MIT/Apache (wrapper) + BSD-3 (libpdfium) | MIT | **AGPL-3.0 — descartado** |
| Texto com posição | sim, via `Device` próprio sobre hayro-interpret | sim, `chars()` + `loose_bounds()` | sim (sobre hayro) | sim |
| `/PageLabels` | sim, leitura direta do catálogo via hayro-syntax | sim, `FPDF_GetPageLabel` exposto em `PdfPage::label()` | não expõe na API pública | sim |
| Raster de 1 página A4 @2× (mediana de 20) | **2,09 ms** (1,91–4,35) | 2,26 ms (2,19–3,77) | = hayro (mesmo motor) | — |
| Abertura do PDF de 1000 páginas | 1,3 ms | 1,4 ms | = hayro | — |
| Extração de texto das 1000 páginas | 2,0 s sequencial (2,3 mi glifos) | não medida (chars sob demanda) | = hayro | — |
| Peso no binário | 5,4 MB num bench mínimo só-hayro | 2,1 MB + **`libpdfium.dylib` de 7,7 MB** ao lado | = hayro | lib C grande |
| Biblioteca dinâmica | **não precisa** | **precisa**: baixar, empacotar, assinar/notarizar por arch | não precisa | precisa/compila C |

Por que não o `gpui-pdf` pronto: ele pina `gpui-pre` 0.3.12 (crates.io),
enquanto o rev fixado do gpui-component usa o pacote `gpui` 0.3.0 — dois
grafos GPUI incompatíveis na mesma janela (os tipos `RenderImage` não se
misturam). Ele foi a referência de arquitetura (virtualização, Device de
texto), e o leitor aqui reimplementa o mesmo desenho sobre o GPUI fixado.

## O que funciona

- Abertura do PDF de 1000 páginas com coluna virtualizada: o layout monta
  só o esqueleto (tamanho certo, fundo branco) das 1000 páginas; o raster
  só é pedido para a faixa visível ±2, fora da thread de interface.
- Cache de rasterizadas com teto de **8 páginas** (`LIMITE_PAGINAS_RASTERIZADAS`):
  visível + vizinhos próximos cabem com folga, e o resto é despejado do
  mais distante do centro visível. A 1700×2400 px BGRA, cada imagem ocupa
  ~16 MB; 8 são o pior caso aceitável para não repintar em rolagem rápida.
- Numeração impressa do `/PageLabels` (i–x, depois 1, 2, 3…) na barra,
  junto de "física N de 1000".
- "Ir para a página" pela impressa: 700 salta para a física 710.
- Busca: `quaterniao` devolve as impressas 3, 350 e 700, com navegação
  anterior/próximo e o termo destacado sobre a página.
- Tema claro/escuro via `SUMMA_NATIVO_TEMA` na interface; página branca.
- Contrato de medição completo (ver abaixo).

## O que falta

- Zoom (a largura do slot segue a janela; redimensionar pede novo raster).
- Páginas com alturas muito diferentes funcionam (a coluna usa as
  dimensões reais), mas o layout monta 1000 slots por quadro — medido,
  não otimizado.
- Seleção de texto, links, outline, formulários, PDF protegido por senha.
- O `/PageLabels` cobre `/Nums` e `/Kids`; prefixo em PDFDocEncoding é
  lido como UTF-8 com perda (cosmético).

## Eventos de medição (onde e por quê)

| Evento | Emitido onde | Por que ali é a pintura de verdade |
| --- | --- | --- |
| `primeira_pintura` | `on_next_frame` registrado no primeiro `render` (`vista.rs`) | o GPUI roda os callbacks de próximo quadro **diretamente depois que o quadro é renderizado** (doc de `Window::on_next_frame` em window.rs) — não é "janela criada" nem "render começou" |
| `primeira_pagina_pdf` | idem, registrado no primeiro `render` em que a página 1 rasterizada está na faixa visível | o quadro que contém a imagem já foi renderizado quando o callback roda; o atraso é no máximo um quadro |
| `rolagem_fim` | fim da tarefa de rolagem automática, depois que a última faixa visível está rasterizada e pintada | a rolagem só termina quando a última tela apareceu de verdade |

## Medição preliminar (3 execuções, release)

Método: binário release (`cargo build --release` pela trava
`comum/pesado.sh`), PDF sintético de 1000 páginas. Cada execução lança o
processo, ativa a janela ~5 s depois (o link de quadros da plataforma só
anda com a janela visível; sem ativação a primeira pintura pode atrasar —
`.on_next_frame` não dispara com a janela oculta atrás de outras), lê os
`epoch_ms` dos eventos no stdout e amostra o RSS (`ps` somando a árvore do
processo) parado (3 s depois de `primeira_pagina_pdf`) e logo depois de
`rolagem_fim`. Três execuções em cada modo; reporto mediana e faixa.
O Mac é compartilhado com o outro agente (builds concorrentes), então os
tempos carregam essa carga.

Parado (`SUMMA_NATIVO_MEDIR=1`):

- `primeira_pintura` desde o lançamento: 164 ms (faixa 159–1044 ms; a leitura
  de 1044 ms foi a primeira execução, logo após compilar)
- `primeira_pagina_pdf` desde o lançamento: 2202 ms (faixa 973–3062 ms)
- RSS parado: 365 MB (faixa 364,8–365,7 MB — dispersão ≤ 0,3%: as mesmas
  páginas e o mesmo índice de texto são tocados nas três execuções)

O intervalo pintura→primeira página (mediana ~2,0 s) é dominado pela
serialização: rasterização e extração de texto dividem um `Mutex` no motor
(hayro não é `Sync`), e a extração percorre as 1000 páginas (2,3 milhões de
glifos, ~2 s sequencial isolado). Quem ganha a corrida muda por execução —
daí a faixa larga. Sem índice prévio, o primeiro raster espera a extração.

Rolagem automática completa (`SUMMA_NATIVO_ROLAR=1`, uma tela por passo de
16 ms, esperando cada faixa rasterizar; a rolagem só começa depois que a
página 1 pintou):

- `primeira_pagina_pdf` desde o lançamento: 2263 ms (faixa 2154–3116 ms)
- `rolagem_fim` desde o lançamento: 76,5 s (faixa 75,0–101,9 s)
- RSS depois da rolagem completa: 549 MB (faixa 547,7–579,9 MB)

A duração da rolagem tem piso estrutural: ~1760 passos × 16 ms ≈ 28 s só de
pausa contratual; o resto é espera de raster sob o mesmo `Mutex` e a carga
compartilhada. O RSS sobe ~180 MB depois da rolagem porque toda página foi
pintada uma vez (texturas sobem para a GPU e o pool do GPUI retém parte,
apesar do nosso cache de buffers limitar a 8 páginas) e porque as arenas do
hayro não devolvem memória ao sistema. O índice de texto retido (2,3M de
glifos com retângulos) é o maior componente provável dos 365 MB parado;
não fizemos decomposição por subsistema.

Limite destes números: preliminares, máquina compartilhada, RSS do macOS
(inclui compressão de páginas) e janela ativada por fora. A medição oficial
(REGRAS.md) roda isolada e com o processo de medição próprio.
