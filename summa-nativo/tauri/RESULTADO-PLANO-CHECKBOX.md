# RESULTADO — checkbox do Plano igual à 1.5.3 (plano-checkbox)

16/12/2026, branch `t3/plano-checkbox` (base `d66c3f5`). Entrega local,
sem push e sem trailer `Co-Authored-By`; `ESTADO.md`/`PARIDADE.md`,
`casca-real/src` e CSS vendorizado intocados.

## Progresso (datado)

- 2026-12-16 07:49 — Leitura do pedido, de `REGRAS.md`, das regras
  comuns, das skills pstack da situação e do
  `RESULTADO-PLANO-INTEIRO.md`/recortes `capturas-plano-inteiro/`.
  Medição preliminar nos PNGs do par `plano-inteiro`: caixa 28×28 dev
  px nos dois lados; marca do porte (L de bordas rotacionado 45°)
  deslocada para baixo/direita (centróide local ≈ (15,8;17,4) dev ×
  (14,2;14,1) da fiel) e com outra forma; contorno desmarcado da fiel
  com raio ≈5 dev px (2,5 px CSS) contra ≈4 dev px (2 px CSS) do porte;
  cor escura da marca/interior divergente (`#3B3B3B` × `#262626`/
  `--raised #393939`).
- 2026-12-16 07:59–08:11 — Build release da base pela trava
  `comum/pesado.sh` via `scripts/build-macos-assinado.sh` (log
  `build-antes.log`; `.app` copiado para base própria, md5 do binário
  `73917b462895076744c758b67cee6603`). Disco inicial
  35.241.644–36.345.048 KiB livres; carga 2–4.
- 2026-12-16 08:13–08:20 — Par **antes** congelado (claro/escuro) em
  bases isoladas próprias via `capturar-par-plano-checkbox.mjs`
  (semente sintética `Estudo (B.1)`, pt-BR, janela 1100×700, rota
  Caderno → Plano, relógio congelado): 28 falhas por tema = 27 ESTILO
  do computado da checkbox (UA × override) + 1 ESTILO `oklab` de
  serialização atrás; 0 CAIXA/TEXTO/ATTR/FALTA/SOBRA/ERROVISIVEL.
  Medições por pixels e 8 recortes ampliados de `antes`.
- 2026-12-16 08:20–08:26 — Correção no shim
  (`aplicarEstiloCheckboxPlano`), teste comportamental novo (vermelho
  3/3 contra a base; verde 3/3 depois), `casca.html` só pelo gerador
  (1ª passagem CSP `eZcT5I2…` → `3j2v+aLx…`; 2ª passagem `shim
  inalterado`). Novo build pela trava (app-only; `.app` copiado para a
  base própria logo após o build, md5 do binário
  `e81f00e1abbcd45ebd66ee3eec71ed2f`, log de boot do porte confirma o
  novo texto `checkboxPlano ... raio 2.5/2px, marca de 6 vertices
  medida`; log do build confirma `gerar-shim-casca: shim inalterado`).
  Gates `check` (359 arquivos), `verify:fidelidade` (673 iguais),
  bateria 26/26 e guardas 27/27; `sha256` da casca 3× idêntico.
- 2026-12-16 08:27–08:31 — Par **depois** congelado (claro/escuro) nas
  mesmas condições: 28 falhas (mesmos 27 ESTILO da checkbox + o
  `oklab`; 0 CAIXA/TEXTO/ATTR). Medições depois e 8 recortes de
  `depois`; limpeza das bases/apps temporários e commit local.

## Contexto e causa

A fiel (Chromium 1.5.3) pinta a checkbox nativa de 14×14 px CSS
(28×28 dev a 2×). O override anterior (`aplicarEstiloCheckboxPlano`)
já desligava o squircle do WebKit (`appearance:none`), mas:

1. usava caixa de borda 1px com `border-radius:2px` nos **dois**
   estados e `background:var(--raised)` (#393939 no escuro);
2. desenhava a marca com `::after` de borda direita/inferior 2px
   (4×8 px) rotacionada 45° — um L de 90° com outra geometria;
3. pintava a marca escura com `rgb(38,38,38)` (#262626).

Medido por pixels na fiel (dois temas): a caixa desmarcada tem
contorno externo de raio **≈5,0 dev px (2,5 px CSS)**, borda de 1px
#767676/#858585, interior #FFFFFF no claro e **#3B3B3B (59,59,59)** no
escuro (não #393939 do `--raised`); a marcada tem preenchimento
`--accent-fill` (#303030/#E6E6E6) com raio **≈3,9 dev px (2 px CSS)**
— a borda nativa de 1px centrada no arco deixa raio interno 1,5 px —
e marca **branca no claro e #3B3B3B no escuro** (não #262626);
a marca é um check de bbox local 10×9,5 px CSS (20×19 dev),
centróide no centro da caixa, área ≈117,8 dev px², traço perpendicular
≈2,26 px CSS; o L rotacionado 45° antigo ficava centrado em
(15,8;17,2) dev, 1,6–3,2 dev px fora e ±2 px no bbox, com espessura
de 4,0 dev (≈2 px CSS) e braços a 90°/45°.

## Método do par travado

- **Harness** `scripts/capturar-par-plano-checkbox.mjs <tema> <etapa>`
  (novo): semente sintética própria (matéria `Estudo (B.1)`, plano
  B.7 com 3 tarefas — 1 marcada + 2 desmarcadas — e 1 prova em +3
  dias), pt-BR forçado por processo (`--lang=pt-BR`, `LANG`/`LC_ALL`
  pt_BR.UTF-8, `-AppleLanguages (pt-BR)`), tema claro/escuro, bounds
  1100×700, **relógio congelado em `2026-12-14T15:00:00.000Z`**
  (`INSTANTE_CONGELADO_MS = 1797260400000`) do mesmo jeito nos dois
  lados: fiel com `Date.now` do main via inspector Node e do renderer
  via CDP; porte com `SUMMA_NATIVO_RELOGIO_PROVA` (costura do Rust/shim)
  e a sessão do tutor pré-semeada com o rótulo do mesmo instante
  (`14/12, 12:00`) para o fundo não carimbar relógio real.
- **Isolamento em toda abertura**: os dois lados usam
  `scripts/isolamento-captura.mjs` (`criarBaseIsolada`,
  `ambienteIsolado`, `lancarAppIsolado`, `conferirSementeSintetica`/
  `exigirMateriaSintetica`); dados só na base temporária
  `~/Library/Caches/summa-nativo/iso-capturar-par-plano-*`; nunca
  dados reais, nunca `/Applications`; `~/Developer/summa` e
  `~/Library/Application Support` reais intocados.
- **Fluxo**: Caderno → Plano (mesmo popover e mesma linha de tarefas;
  o ponteiro real é movido para fora da janela antes da foto/despejo,
  `hover=0` conferido nos dois lados). Fiel clica por CDP; porte clica
  por HID (`gestos.swift`) e a sonda `estrutura` despeja com DOM
  quieto. Cada lado fotografa a janela 2200×1400 (`screencapture -x -o
  -l`) e despeja a estrutura compacta (266 linhas, locale pt-BR);
  `scripts/estrutural-comparar.mjs` compara a página inteira, sem
  escopo, sem normalização nova.
- **Medição** `scripts/medir-plano-checkbox.mjs <etapa>` (novo): acha
  a caixa preenchida e os dois anéis de borda (28×28 dev), amostra a
  cor da linha e do interior, ajusta o raio por retângulo arredondado
  contra a cor média dos 4 cantos 4×4 (anel de 2 dev no caso
  desmarcado; interior próprio no cálculo), mede a marca por cobertura
  no interior da caixa (bbox, centróide ponderado, área, espessura
  perpendicular do braço direito pelas fatias horizontais e ângulo),
  e gera os 16 recortes ampliados 6× (vizinho mais próximo) em
  `capturas-plano-checkbox/`. Alinhamento das duas janelas medido pela
  caixa desmarcada da linha "agora" (mesmo rect CSS 544,169 nos dois
  despejos): deslocamento constante **fiel − porte = (−2, +1) dev px**
  nos dois temas e nas duas etapas; todos os deltas abaixo são
  `fiel − porte` com o porte alinhado por esse offset.

### Medidas por tema (dev px a 2×; `px CSS = dev / 2`)

Caixa: 28×28 dev nos dois lados/estados/temas. Bbox bruto da caixa
marcada/desmarcada normal: fiel `[1087,259,1115,287]` /
`[1087,545,1115,573]`; porte `[1089,258,1117,286]` /
`[1089,544,1117,572]`; alinhado pelo offset (−2,+1) os bboxes são
idênticos (delta 0). Cores de fundo da linha: branco (255) no claro,
57 (#393939) no escuro; na linha "agora" 244 no claro e 38 no escuro.
Na tabela, o par de cores é `preenchimento / marca` da marcada e
`interior / borda` da desmarcada.

**Claro**

| lado/etapa | raio desmarcada (dev) | raio marcada (dev) | bbox marca local (dev) | centróide marca local (dev) | área marca (dev²) | espessura (dev) | cores: preench./marca; interior/borda |
|---|---|---|---|---|---|---|---|
| fiel | 5,02 | 3,90 | [4, 4, 24, 23] | (14,159; 14,086) | 117,81 | 4,62 | 48 / 255; 255 / 118 |
| porte antes | 3,70 | 3,78 | [2, 1,8, 26, 25,8] | (15,783; 17,238) | 112,24 | 4,16 | 48 / 255; 255 / 118 |
| porte depois | 5,02 | 3,78 | [3,9, 4, 23,9, 23] | (14,078; 14,100) | 115,44 | 4,57 | 48 / 255; 255 / 118 |

**Escuro**

| lado/etapa | raio desmarcada (dev) | raio marcada (dev) | bbox marca local (dev) | centróide marca local (dev) | área marca (dev²) | espessura (dev) | cores: preench./marca; interior/borda |
|---|---|---|---|---|---|---|---|
| fiel | 5,00 | 3,88 | [4, 4, 24, 23] | (14,157; 14,087) | 117,70 | 4,62 | 230 / 59; 59 / 133 |
| porte antes | 3,70 | 3,78 | [2, 1,8, 26, 25,8] | (15,787; 17,235) | 112,29 | 4,16 | 230 / 38; 57 / 133 |
| porte depois | 5,02 | 3,78 | [3,9, 4, 23,9, 23] | (14,077; 14,100) | 115,45 | 4,57 | 230 / 59; 59 / 133 |

Cores em RGB: 48 = #303030 (`--accent-fill` claro), 230 = #E6E6E6
(`--accent-fill` escuro), 255 = #FFFFFF, 59 = #3B3B3B, 57 = #393939
(`--raised` escuro), 38 = #262626 (valor antigo), 118 = #767676,
133 = #858585. Linha "agora" (desmarcada com fundo `--code`, conferida
à parte): raios fiel×porte antes 5,02×3,70 (claro) e 4,94×3,78
(escuro); depois 5,02×5,06 e 4,94×5,02 (todos ≤0,08 dev).

**Deltas fiel − porte (alinhados; dev px; cores = distância Chebyshev)**

| tema/etapa | Δbbox caixa | Δraio desc./marc. | Δcentróide marca | Δbbox marca (x0,y0,x1,y1) | Δárea (dev²) | Δespessura (dev) | Δcores marca/int./borda |
|---|---|---|---|---|---|---|---|
| claro antes | 0 | 1,32 / 0,12 | (−1,624; −3,152) | (2; 2,2; −2; −2,8) | 5,57 | 0,46 | 0 / 0 / 0 |
| claro depois | 0 | 0,00 / 0,12 | (0,081; −0,015) | (0,1; 0; 0,1; 0) | 2,37 | 0,05 | 0 / 0 / 0 |
| escuro antes | 0 | 1,30 / 0,10 | (−1,630; −3,149) | (2; 2,2; −2; −2,8) | 5,42 | 0,46 | 21 / 2 / 0 |
| escuro depois | 0 | −0,02 / 0,10 | (0,080; −0,014) | (0,1; 0; 0,1; 0) | 2,25 | 0,05 | 0 / 0 / 0 |

Depois: bbox da caixa e da marca ≤0,1 dev px, centróide ≤0,08 dev px
e raio ≤0,12 dev px (todos dentro da tolerância de ≤1 px device;
a área residual de ≈2% e a espessura −0,05 dev são subpixel e da
quantização de cobertura 4× MSAA da fiel, registradas sem máscara).
Recortes ampliados 6× versionados em `capturas-plano-checkbox/`:
`crop-{antes,depois}-{fiel,porte}-{claro,escuro}-{marcada,desmarcada}.png`
(16 arquivos, lidos nos dois temas; depois conferem com a fiel).

### Estrutural (par travado, página inteira)

| tema/etapa | linhas | falhas | CAIXA | TEXTO | ATTR | ESTILO |
|---|---|---|---|---|---|---|
| claro antes | 266×266 | 28 | 0 | 0 | 0 | 28 |
| escuro antes | 266×266 | 28 | 0 | 0 | 0 | 28 |
| claro depois | 266×266 | 28 | 0 | 0 | 0 | 28 |
| escuro depois | 266×266 | 28 | 0 | 0 | 0 | 28 |

**Os 27 ESTILO do computado da checkbox** (3 inputs × 9 propriedades,
nos dois temas) divergem por construção — pintura externa do override
× pintura interna do UA:
`appearance` auto×none; `border-top-width` 0×1px; `border-top-style`
none×solid; `background-color` transparente×rgb(48,48,48) (marcada
claro) / rgb(230,230,230) (marcada escuro) / rgb(255,255,255)
(desmarcadas claro) / rgb(59,59,59) (desmarcadas escuro);
`border-top-color` rgb(22,22,22)/rgb(244,244,244) da fiel ×
rgb(118,118,118) (desmarcada) / rgba(0,0,0,0) (marcada transparente);
e os 4 `border-*-radius` 0px×2px (marcada) / 2,5px (desmarcadas).
**Algum ESTILO restante vem de outra coisa?** Sim: os **dois ESTILO
restantes (1 por tema)** vêm de um botão do fundo Caderno — mesma cor,
serialização diferente do motor (`oklab`):
claro `oklab(0.309184 0.000014022 0.00000619888 / 0.11)` (fiel) ×
`oklab(0.309186 0 0 / 0.11)` (porte); escuro
`oklab(0.924934 0.0000422001 0.000018537 / 0.11)` ×
`oklab(0.92494 0 0 / 0.11)`. Nenhum ATTR/TEXTO/CAIXA/FALTA/SOBRA/
ERROVISIVEL nos dois temas; `avisos de métrica: 0`. (Os 2 ATTR/TEXTO
de minuto/data da sessão do par `plano-inteiro` anterior não aparecem:
a semente congelada semeia a mesma sessão e o mesmo relógio nos dois
lados.)

## Correção (shim, geometria e cores medidas)

Em `casca-real/shim-boot.mjs`, `aplicarEstiloCheckboxPlano` (escopada
a `.study-plan-row>input[type=checkbox]`, idempotente, id
`shim-checkbox-plano`):

- caixa: `border:1px solid light-dark(rgb(118,118,118),rgb(133,133,133))`;
  `border-radius:2.5px` (contorno externo 5 dev; interno 1,5 px=3 dev);
  `background:light-dark(rgb(255,255,255),rgb(59,59,59))` (o
  `--raised` do app é #393939 no escuro e não o #3B3B3B medido no
  interior da fiel; o claro coincide com o token);
- marcada: `background:var(--accent-fill)` (token do acento),
  `border-color:transparent` (sem costura de AA entre borda e fundo;
  o fundo pinta o retângulo arredondado de uma camada),
  `border-radius:2px` (4 dev, medido);
- marca: `::after` do tamanho da caixa (`left:-1px; top:-1px;
  width:14px; height:14px` sobre a caixa de conteúdo, cobrindo o
  border-box 14×14), `background:light-dark(rgb(255,255,255),rgb(59,59,59))`,
  `-webkit-clip-path`/`clip-path: polygon(2.03px 7.83px,5.69px
  11.5px,12px 3.55px,10.24px 2.15px,5.5px 8.11px,3.63px 6.23px)`
  (6 vértices do check medido; traço perpendicular geométrico 4,52 dev
  ≈2,26 px CSS; braços ≈45°/51,5° no ajuste; bbox contínuo
  4,06..24,0 × 4,30..23,0 dev);
- `:focus-visible` mantido (`outline:2px solid var(--accent-fill);
  outline-offset:1px`).

Sem token novo, classe nova ou CSS vendorizado alterado: usa o token
`--accent-fill` e os literais medidos de UA no mesmo padrão do border
já existente (`light-dark(rgb(...),rgb(...))`); `casca-real/src` e
`scripts/verificar-fidelidade-renderer.mjs` intactos. `casca.html` só
pelo gerador: 1ª passagem `CSP sha256-eZcT5I2… -> sha256-3j2v+aLx…`
(3 ocorrências), 2ª passagem `gerar-shim-casca: shim inalterado
(sha256-3j2v+aLxuU/w6lQRQVeuOcEUPWGWkGLyt74iqTx67VY=)`.

## Testes e gates (saídas reais)

Teste comportamental novo `tests/casca-plano-checkbox.test.mjs`: roda a
função real `aplicarEstiloCheckboxPlano` do shim com DOM falso
(idempotência/escopo/casca regenerada), interpreta as declarações CSS
injetadas e calcula a geometria pintada — raio da caixa por estado
(suporta `border-radius` base e override) e polígono da marca (suporta
`clip-path: polygon` e o L de borda rotacionado antigo), conferindo
bbox, centróide, área e espessura contra as medidas da fiel; qualquer
raio/marca errada reprova sem depender de procurar texto no CSS.

Vermelho (teste final contra os arquivos da base `HEAD`, cópia em
diretório temporário, `node --test .../casca-plano-checkbox.test.mjs`):

```
✖ override da checkbox do Plano: escopo, idempotência e casca regenerada
  AssertionError: interior desmarcado com o branco/#3B3B3B medidos na fiel (o --raised do app é #393939 no escuro)
  + 'var(--raised)'  - 'light-dark(rgb(255,255,255),rgb(59,59,59))'
✖ geometria da caixa: 14×14 px da fiel e raios medidos (desmarcada 2,5 px; marcada 2,0 px)
  AssertionError: raio do contorno desmarcado: recebido 4 dev px; esperado 5 dev px (2,5 px CSS, medido na fiel; o L/raio 2px/.squircle antigo reprova)
✖ geometria da marca: bbox, centróide, área e espessura da fiel (não o L rotacionado antigo)
  AssertionError: bbox da marca[1]: recebido 8.34 dev px; esperado 4 (±1 px; polígono [[24.49,8.34],...])
ℹ tests 3  ℹ pass 0  ℹ fail 3
```

Verde (depois da correção e do gerador, `node --test
tests/casca-plano-checkbox.test.mjs`):

```
✔ override da checkbox do Plano: escopo, idempotência e casca regenerada
✔ geometria da caixa: 14×14 px da fiel e raios medidos (desmarcada 2,5 px; marcada 2,0 px)
✔ geometria da marca: bbox, centróide, área e espessura da fiel (não o L rotacionado antigo)
ℹ tests 3  ℹ pass 3  ℹ fail 0
```

Bateria da fatia e estrutural (`node --test
tests/casca-plano-checkbox.test.mjs tests/casca-estrutural.test.mjs
tests/casca-webkit-controls.test.mjs`): **26/26**. Guardas de CI
(`node --test tests/guardas-ci.test.mjs`): **27/27**. Contrato antigo
de `tests/casca-estrutural.test.mjs` atualizado (raio 2px → 2,5/2px +
polígono medido; nada mais).

```
npm run check            → check: sintaxe ok em 359 arquivos.
npm run verify:fidelidade→ verify:fidelidade: ok — 673 arquivos conferem com desk/src v1.5.3 (nenhum byte divergiu).
sha256sum casca.html (3×)→ 5bc5ba69df1e5cd8bb0c01ca0dc541de48cab24e5999259cb852aa7a65fe1781
```

Comandos exatos principais:

```sh
cd /Volumes/Hd 1tb/summa-slices/plano-checkbox/summa-nativo/tauri
CARGO_HOME="/Volumes/Hd 1tb/summa-slices/cargo-home" \
CARGO_TARGET_DIR="/Users/would/Library/Caches/summa-nativo/target-tauri" \
./scripts/build-macos-assinado.sh        # antes (escrita pela trava; log build-antes.log)
# depois (app-only pela mesma trava, com a identidade do script):
# env ... APPLE_SIGNING_IDENTITY="Learning Canvas Code Signing" ../comum/pesado.sh sh -c \
#   'cd "$0" && ./node_modules/.bin/tauri build --config "$1" --bundles app' "$PWD" '{"bundle":{"macOS":{"signingIdentity":"Learning Canvas Code Signing"}}}'
# cp -cR target-tauri/release/bundle/macos/Summa.app .../plano-checkbox-prova/app-depois/Summa.app
SUMMA_PORTE_BIN=.../plano-checkbox-prova/app-antes/Summa.app/Contents/MacOS/summa-nativo-tauri \
  node scripts/capturar-par-plano-checkbox.mjs claro antes
SUMMA_PORTE_BIN=.../plano-checkbox-prova/app-antes/Summa.app/Contents/MacOS/summa-nativo-tauri \
  node scripts/capturar-par-plano-checkbox.mjs escuro antes
SUMMA_PORTE_BIN=.../plano-checkbox-prova/app-depois/Summa.app/Contents/MacOS/summa-nativo-tauri \
  node scripts/capturar-par-plano-checkbox.mjs claro depois
SUMMA_PORTE_BIN=.../plano-checkbox-prova/app-depois/Summa.app/Contents/MacOS/summa-nativo-tauri \
  node scripts/capturar-par-plano-checkbox.mjs escuro depois
node scripts/gerar-shim-casca.mjs   # 2×: 1ª atualiza CSP; 2ª "shim inalterado"
node scripts/medir-plano-checkbox.mjs antes
node scripts/medir-plano-checkbox.mjs depois
node --test tests/casca-plano-checkbox.test.mjs tests/casca-estrutural.test.mjs tests/casca-webkit-controls.test.mjs
node --test tests/guardas-ci.test.mjs
npm run check
npm run verify:fidelidade
```

## Lacunas e não verificado

- 27 ESTILO do computado da checkbox são divergência por construção
  (UA pinta internamente; override externo pinta em CSS) — registrados
  acima sem normalização/máscara; mais 1 ESTILO `oklab` do fundo
  Caderno, de serialização do motor (não da checkbox). Não há como
  zerá-los sem remover `appearance:none` (volta o squircle) ou mexer
  no comparador.
- Raio medido pelo ajuste de cantos tem precisão de ±0,1–0,2 dev px;
  raio marcado do porte (3,78) × fiel (3,90/3,88) = 0,10–0,12 dev px
  (subpixel, mesma CSS 2px). Área da marca −2,0% (≈2,3 dev²) e
  espessura −0,05 dev px (≈2%) residuais do polígono de 6 vértices
  ajustado à cobertura quantizada 4× MSAA da fiel; bbox/centróide
  ≤0,1 dev px. **Proposta**: aceitar como paridade de pixels (muito
  abaixo da tolerância de 1 px); se o Duet quiser área exata, expandir
  o polígono em ~0,05 px CSS e recentralizar +0,05 px CSS em x.
- Não medidos por pixels: estado desabilitado, `:focus-visible` (só o
  CSS mantido), hover da linha e acentos não-grafite (o override usa
  `--accent-fill` para o preenchimento; a marca clara/escura foi
  medida só no grafite padrão). O `:focus-visible` não entra no par de
  captura.
- A checkbox do Backup (`.mesa-bkp-check`, 13px) segue com o override
  anterior de 2px e marca em L; ficou fora do escopo desta fatia (o
  pedido é a checkbox do Plano) — mesma família de causa, sem foto de
  caixa marcada no par desta fatia.
- O par desta fatia usa a semente sintética sem livro/leitor (rota
  Caderno → Plano; mesmo popover e mesmas linhas), não a rota completa
  Livros → Caderno → Plano do `plano-inteiro`; o estado vazio puro não
  foi capturado (fora do pedido; no porte o plano sintético é reposto
  quando vazio, DECISÃO B.7 nº 8).
- Suíte completa/CI não rodada no Mac (regras comuns); só testes da
  fatia, guardas, `check`, `verify:fidelidade` e os dois builds pela
  trava. Nada em `ESTADO.md`, `PARIDADE.md`, `casca-real/src` ou CSS
  vendorizado; nenhum push, stash ou trailer.

## Arquivos

- `casca-real/shim-boot.mjs` — `aplicarEstiloCheckboxPlano` (medidas,
  raios 2,5/2px, cores #3B3B3B, polígono da marca, comentário).
- `casca.html` — regenerado pelo gerador (CSP `sha256-3j2v…`).
- `scripts/capturar-par-plano-checkbox.mjs` — harness do par congelado
  (isolado, pt-BR, dois temas, despejo + comparador).
- `scripts/medir-plano-checkbox.mjs` — medição por pixels, crops 6× e
  JSON de medidas/ deltas.
- `tests/casca-plano-checkbox.test.mjs` — teste comportamental novo;
  `tests/casca-estrutural.test.mjs` — contrato de raio novo.
- `capturas-plano-checkbox/` — PNGs e JSONs dos 4 lados/etapas (266
  linhas), relatórios `*-estrutural.txt` (28 falhas cada), medidas
  `antes-medicoes.json`/`depois-medicoes.json` e 16 crops ampliados.
- `RESULTADO-PLANO-CHECKBOX.md` — este relatório.

## Commit, limites e limpeza

- Commit local único (código, testes, harness, medição, capturas e
  este relatório); hash na resposta de entrega; árvore limpa, sem
  push.
- Processos: após a última captura/limpeza,
  `ps -axo pid,ppid,etime,command | grep -E
  "capturar-par-plano-checkbox|medir-plano-checkbox|iso-capturar-par-plano|plano-checkbox-prova"
  | grep -v grep` → vazio (código 1); apps `.app` de antes/depois e
  bases `iso-capturar-par-plano-*` removidos do cache; `pesado.trava`
  livre. Nenhum processo meu vivo.
- Disco final: `df -k /` → **35.031.900 KiB livres** (≥28.311.896);
  carga 1,65–2,66; nenhum `.app` em `/Applications`, nenhum dado real
  aberto.
