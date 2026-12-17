# Prova do resíduo `oklab` (prova-oklab) — só análise, sem build

Branch `t3/prova-oklab`, base fase-1 `693ae566`. Escopo: provar, com
ferramenta rerorrável, que as falhas `ESTILO` `oklab(...)` que mantêm itens
`[~]` do `fase-1/PARIDADE.md` são (ou não) a **mesma cor efetiva** — o
critério do Lucas/Duet aceita serialização/motor quando a cor é a mesma, e
não aceita diferença de cor. Trabalho só sobre as capturas estruturais já
gravadas (`capturas-*` em JSON/TXT): sem build, sem abrir app/fiel, sem
recaptura. `casca-real/src` intocável (leitura só para achar a origem no
CSS). Nada aqui decide aceite: mede e propõe.

## Progresso

- 2026-12-16 — Regras lidas (`summa-nativo/REGRAS.md`,
  `orq3/regras-comuns.md`) e skills do pstack (explain-the-number,
  build-the-lever, prove-it-works, test-behavior-not-implementation,
  deslop). `node_modules` copiado por `rsync -a` da fase-1 (a worktree
  veio sem). Baseline `npm test` antes de qualquer mudança: 995 testes,
  992 pass, 0 fail, 3 skipped, 9 suítes.
- 2026-12-16 — Ferramenta `scripts/comparar-cor-efetiva.mjs` (445 linhas,
  sem dependência nova): converte oklab/oklch/color-mix/rgb/rgba/#hex para
  sRGB 8 bits com alfa pelas matrizes e curva da especificação CSS Color 4
  e classifica o par fiel×porte. Testes comportamentais em
  `tests/comparar-cor-efetiva.test.mjs`: primeira corrida **vermelha com 4
  falhas** — duas delas defeito real do parser achado pelo teste
  (`rgb(100%, 0%, 0%)` com vírgula+porcentagem dava 100 em vez de 255, e
  tolerância de ida e volta OKLab↔sRGB da amostra da especificação); depois
  **verde 12/12**.
- 2026-12-16 — Varredura sobre o inventário gravado: **98 ocorrências, 98
  (a) serializacao, 0 (b) correcao, 0 inconclusivo, 2 linhas truncadas**
  (reportadas, nunca contadas). Gates verdes (contagens abaixo).

## Método e critério

- Conversão: literal → componentes OKLab (oklch vira `a=C·cos H`,
  `b=C·sin H`; `color-mix` interpola no espaço pedido com as regras de
  porcentagem e escala de alfa da especificação) → LMS da amostra oficial
  (`l'=L+0,3963377774a+0,2158037573b`, cubos) → sRGB linear → curva sRGB
  → 8 bits. Zero dependência nova (`node:fs/path/url` só).
- Classificação por par: **(a) serializacao** = mesma cor efetiva (cada
  canal difere ≤ 1 unidade de 8 bits e o alfa ≤ 1/255); **(b) correcao** =
  cor diferente; **inconclusivo** quando algum lado não converte (nunca
  vira match). O valor não suportado lança erro com o valor recebido e o
  formato esperado.
- O número é aritmética pura sobre texto gravado: determinístico, sem
  dispersão entre execuções (1 execução basta; reexecutável com
  `node scripts/comparar-cor-efetiva.mjs`). O que limita a prova são as
  próprias capturas gravadas, não o instrumento.
- Controles: um par propositalmente diferente vira `correcao` no teste e
  na varredura de fixture (a ferramenta não responde "igual" constante);
  âncoras externas da especificação (branco/preto, cinza `oklab(0.6 0 0)`
  = `rgb(128,128,128)`) e pares reais do inventário.

## Inventário (todas as falhas ESTILO com oklab/oklch/color-mix em `capturas-*`)

Nenhum literal `oklch(` ou `color-mix(` existe nas falhas gravadas: todas
as 98 são `oklab(...) × oklab(...)` (o `color-mix` aparece como **origem**
no CSS, ver abaixo). Contagem bruta por pasta (inclui relatórios `antes`
e rodadas históricas, tudo gravado):

| pasta de capturas | ocorrências |
|---|---|
| capturas-tutor-pre-mono (antes/depois/rodada2) | 26 |
| capturas-caderno-anotacoes (antes/depois/logs) | 23 |
| capturas-tutor-real-tela-inteira (antes/depois) | 13 |
| capturas-opencode-paridade-estrutural (antes/final) | 12 |
| capturas-pre-linha-derivada (analise txt+json) | 6 |
| capturas-tutor-mesa-correcao (antes/depois) | 6 |
| capturas-altura-linha (curso/mesa, 2 temas) | 4 |
| capturas-plano-checkbox (antes/depois) | 4 |
| capturas-plano-inteiro (antes/depois) | 4 |
| **total** | **98** |

Pares únicos (6) — todos convertem para **o mesmo sRGB 8 bits nos dois
motores**, diferença exata 0 por canal e no alfa (não apenas ≤ 1):

| # | elemento (seletor do despejo) | fiel | porte | cor efetiva (os dois) | alfa | classe |
|---|---|---|---|---|---|---|
| 1 | botão do composer `button:nth-of-type(3)` (claro) | `oklab(0.309184 0.000014022 0.00000619888 / 0.11)` | `oklab(0.309186 0 0 / 0.11)` | `rgb(48, 48, 48)` | 28.05/255 | (a) |
| 2 | idem (escuro) | `oklab(0.924934 0.0000422001 0.000018537 / 0.11)` | `oklab(0.92494 0 0 / 0.11)` | `rgb(230, 230, 230)` | 28.05/255 | (a) |
| 3 | `span:nth-of-type(1)` do cartão anexado (claro) | `oklab(0.999994 0.0000455677 0.0000200868 / 0.86)` | `oklab(1 0 0 / 0.86)` | `rgb(255, 255, 255)` | 219.30/255 | (a) |
| 4 | idem (escuro) | `oklab(0.200192 0.00000908971 0.00000399351 / 0.86)` | `oklab(0.200193 0 0 / 0.86)` | `rgb(22, 22, 22)` | 219.30/255 | (a) |
| 5 | `span` do monograma no popover de modelos (claro) | `oklab(0.374134 -0.0590791 0.0671857 / 0.16)` | `oklab(0.374136 -0.059099 0.067183 / 0.16)` | `rgb(47, 74, 16)` | 40.80/255 | (a) |
| 6 | idem (escuro) | `oklab(0.849313 -0.130016 0.161481 / 0.16)` | `oklab(0.849315 -0.13006 0.161475 / 0.16)` | `rgb(163, 230, 53)` | 40.80/255 | (a) |

Duas linhas de `capturas-tutor-mesa-correcao/depois/decomposicao.txt`
vieram truncadas (o `porte=` cortado); reportadas como truncadas e o par
completo existe nos `mesa-*-escopo/cheio.txt` dos mesmos temas — nada
perdido, nada contado sem prova.

## A conta (2 exemplos, saída de `--conta`)

Exemplo 1 — botão do composer, claro (par 1):

```
valor: oklab(0.309184 0.000014022 0.00000619888 / 0.11)
  entrada OKLab: L=0.309184 a=0.000014022 b=0.00000619888
  LMS (Color 4): l'=0.309191 m'=0.309182 s'=0.309175 → cubos l=0.029558 m=0.029556 s=0.029554
  sRGB linear: r=0.029566 g=0.029553 b=0.029552 alfa=0.1100
  sRGB 8 bits: rgb(48, 48, 48) alfa=28.05/255
valor: oklab(0.309186 0 0 / 0.11)
  entrada OKLab: L=0.309186 a=0 b=0
  LMS (Color 4): l'=0.309186 m'=0.309186 s'=0.309186 → cubos l=0.029557 m=0.029557 s=0.029557
  sRGB linear: r=0.029557 g=0.029557 b=0.029557 alfa=0.1100
  sRGB 8 bits: rgb(48, 48, 48) alfa=28.05/255
  diferença: r=0 g=0 b=0 alfa=0.00/255
  classe: serializacao
```

Exemplo 2 — monograma do provedor, escuro (par 6, o de maior croma e
maior delta em OKLab):

```
valor: oklab(0.849313 -0.130016 0.161481 / 0.16)
  entrada OKLab: L=0.849313 a=-0.130016 b=0.161481
  LMS (Color 4): l'=0.832631 m'=0.852726 s'=0.652397 → cubos l=0.577242 m=0.620054 s=0.277674
  sRGB linear: r=0.366441 g=0.791218 b=0.035582 alfa=0.1600
  sRGB 8 bits: rgb(163, 230, 53) alfa=40.80/255
valor: oklab(0.849315 -0.13006 0.161475 / 0.16)
  entrada OKLab: L=0.849315 a=-0.13006 b=0.161475
  LMS (Color 4): l'=0.832614 m'=0.852733 s'=0.652411 → cubos l=0.577207 m=0.620069 s=0.277692
  sRGB linear: r=0.366253 g=0.791297 b=0.035601 alfa=0.1600
  sRGB 8 bits: rgb(163, 230, 53) alfa=40.80/255
  diferença: r=0 g=0 b=0 alfa=0.00/255
  classe: serializacao
```

Por que a diferença é 0 e não apenas ≤ 1: as divergências em OKLab são
dL ≤ 2e-6 e da/db ≤ 4,4e-5 (Chromium escreve mais casas que o WebKit),
que viram ≤ 0,04 unidade de 8 bits no pior caso — bem abaixo da fronteira
0,5 do arredondamento. Os dois lados caem na mesma casa de 0–255 em todos
os seis pares. O alfa é literalmente igual (mesma string) nos dois.

## Tabela por item `[~]` (capturas finais de cada fatia)

Contagens nas capturas finais (`depois`/rodada final/relatório corrente de
cada pasta; o histórico `antes`/logs/`analise` duplicado está no bruto de
98 acima):

| item `[~]` do PARIDADE.md | capturas finais usadas | (a) serializacao | (b) correcao | pares únicos |
|---|---|---|---|---|
| Tutor real sobre a casca (B.3) — mesa, desligado, lado | tutor-real-tela-inteira/depois (9), tutor-mesa-correcao/depois (4), tutor-pre-mono/rodada2 (6), pre-linha-derivada/analise (6), altura-linha curso+mesa (4) | **29** | **0** | 2 (pares 1 e 2) |
| Host OpenCode — popover de modelos e chip | opencode-paridade-estrutural `*-estrutural.txt` (6) | **6** | **0** | 4 (pares 1, 2, 5 e 6; o monograma aparece 2× por tema no mesmo arquivo: escopo e recorte visível) |
| Plano de estudo, revisões agendadas (B.7) | plano-inteiro/depois (2), plano-checkbox/depois (2) | **4** | **0** | 2 (pares 1 e 2) |
| Caderno e anotações de curso (B.7) | caderno-anotacoes `*-depois` (12) | **12** | **0** | 4 (pares 1–4) |
| **total nas finais** | | **51** | **0** | 6 |

Todos os itens `[~]` citados no pedido estão cobertos; o bruto 98 inclui
os 47 registros históricos (antes, logs de semente, `analise` txt+json
duplicados), todos também (a).

## Classe (b) — correcao

**Zero pares (b) em todo o inventário.** Não há elemento com cor efetiva
diferente entre fiel e porte nessas falhas `oklab`; nada para propor de
correção. Ainda assim, a origem no CSS (só leitura) dos três elementos
com (a), para o registro:

1. **Botão "Referências" ligado** (`.composer-actions
   #include-refs[aria-pressed="true"]`, o `button:nth-of-type(3)` dos
   despejos): `background:var(--tint)` em
   `casca-real/src/composer/composer.css:327`, com
   `--tint:color-mix(in oklab,var(--primary) 11%,transparent)` definido em
   `casca-real/style.css:101` — o `color-mix` pedido pela RESULTADO de
   opencode-paridade-estrutural. O mesmo `--tint` pinta os botões
   selecionados do model-picker (`model-picker.css:130/161`).
2. **Etiqueta "pág. N" do cartão de caderno anexado**
   (`.notebook-card .notebook-page`, o `span:nth-of-type(1)` do cartão):
   `background:color-mix(in oklab,var(--surface) 86%,transparent)` em
   `casca-real/src/composer/composer.css:282`.
3. **Monograma do provedor sem logo no popover de modelos**
   (`.provider-mono`, o `span` da linha do modelo):
   `background:color-mix(in oklab,var(--mono) 16%,transparent)` em
   `casca-real/src/model-picker.css:57`, com `--mono:var(--mesa-chart-N)`
   (paleta categórica da Mesa — por isso escuro `rgb(163,230,53)`).

Ou seja: os três casos são a mesma classe de fenômeno — o CSS fiel pede
`color-mix(in oklab, …)` e cada motor serializa o computado com suas
casas decimais. A leitura feita à mão nas RESULTADOs anteriores
("mesma cor, mais casas no Chromium"; "arredondamento de color-mix/oklab")
confirma com aritmética da especificação.

## Verificação do número

- Limiter: aritmética determinística sobre texto gravado; sem dispersão;
  1 execução, rerorrável (`node scripts/comparar-cor-efetiva.mjs` e
  `--json`). O instrumento não mede app vivo — mede as capturas que o
  repo já gravou.
- O que mais o número poderia ser e foi descartado: (i) parser aceitando
  qualquer coisa — controlado por teste com valor fora do formato (lança
  com o valor recebido) e par semeado diferente (vira `correcao`);
  (ii) linhas truncadas virando match — reportadas como truncadas, o par
  completo vive noutro arquivo; (iii) contagem dupla de `analise` txt+json
  — existe no bruto, separada da tabela por item (finais); (iv) falsa
  equivalência `oklab`↔`rgb` — as âncoras da especificação (branco, preto,
  cinza 0,6=128) prendem a conversão.
- Fronteiras: os deltas máximos em 8 bits são ≤ 0,04 unidade, longe da
  fronteira 0,5 do arredondamento; a tolerância ±1 do critério não é nem
  acionada (diferença exata 0 nos seis pares).

## Gates

- Testes novos (`node --test tests/comparar-cor-efetiva.test.mjs`):
  **12/12** (vermelho antes: 4 falhas na primeira corrida, duas delas
  defeito real do parser; verde depois).
- `npm test` inteiro: **1007 testes, 9 suítes, 1004 pass, 0 fail, 3
  skipped** (baseline 995/992/0/3 antes da fatia; +12 dos novos).
- `npm run check`: **sintaxe ok em 389 arquivos**.
- `npm run verify:fidelidade`: **ok — 673 arquivos conferem com desk/src
  v1.5.3, nenhum byte divergiu** (nada da cópia fiel foi tocado).

## Lacunas

- **Galeria da fase-1 fora do escopo do pedido** (o pedido manda varrer
  `tauri/capturas-*`): `fase-1/galeria-paridade/setup-virgem-*-estrutural.txt`
  tem 4 linhas `oklab` — os mesmos pares 1 e 2 (strings idênticas ⇒ mesma
  classificação (a) pela mesma aritmética), ligadas à classificação de
  `RESULTADO-CLASSIFICA-CAIXA.md`. Não entraram no bruto de 98.
- **G4 "Configurações › Leitores"** citou 2 ESTILO `oklab` no
  `RESULTADO-VARREDURA-G4.md`, mas o relatório corrente da galeria
  (`config-leitores-*-estrutural.txt`) não os contém mais (recaptura
  posterior) e o `g4-backup` não foi publicado — nada gravado para o
  ferramente reclassificar hoje.
- **Sem literal `oklch`/`color-mix` no inventário real**: a ferramenta os
  cobre (testes com misturas resolvidas), mas só há instâncias `oklab()`
  gravadas.
- **Sem prova no app vivo** (por pedido: sem build, sem abrir app): a
  prova vale para as capturas gravadas; não revalida comportamento novo.
- **2 linhas truncadas** em `decomposicao.txt` (porte cortado): par
  completo existe nos relatórios cheio/escopo dos mesmos temas.
- A ida e volta OKLab↔sRGB com as matrizes de 10 dígitos da amostra da
  especificação tem erro ~2e-5 — irrelevante em 8 bits (documento no
  teste com tolerância 1e-4).
- **Itens seguem `[~]`**: a decisão de aceite é do Lucas/Duet. A proposta
  medida é: todas as 98 falhas ESTILO `oklab` do inventário são classe
  (a) serialização de motor (mesma cor efetiva, diferença exata 0 em 8
  bits e no alfa), 0 classe (b).
