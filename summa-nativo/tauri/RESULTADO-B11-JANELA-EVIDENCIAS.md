# RESULTADO B.11 — Evidências pré-condição da fatia janela (Duet 22:22 UTC)

Base: merge de `t3/summa-nativo-janela-enquadramento` (`65f7bc6`) sobre a
main `acaa628`, nesta worktree `t3/summa-b11-janela-evidencias`. Nenhuma
caixa do PARIDADE foi tocada — a decisão é do orquestrador/Duet depois do
merge. Este arquivo só junta as três evidências pedidas antes de qualquer
`[x]` nos itens GeoGebra da fatia janela.

Correção necessária no merge, registrada já: o conflito em `casca.html`
era só a linha do CSP. Resolvi mantendo o hash da mainline
(`80eU5KDx…`), mas o bloco do shim mesclado tem outro hash
(`GtMDx/ChPMYn5oSDIuQolhVAh7xGGLYs41rvITFCcf0=`; o da branch janela era
`aVH1hdqR…`). Com o hash velho, o WKWebView bloqueava o shim inteiro
(sem `window.desk`, a sonda nem rodava). O hash do CSP agora é o do bloco
mesclado, conferido byte a byte (`gerar-shim-casca.mjs` diz "shim
inalterado" e o hash do bloco embutido é o mesmo do CSP).

## 1. PIXELS — onde estão os 3,97% diferentes, e o que são

Método: os dois exports foram **regenerados** nesta sessão, tema claro,
gesto ⌘⇧G, figura A=(1,2), B=(4,1), f=Line(A,B), janela lógica
1100×700 dos dois lados:

- fiel isolada (`/tmp` própria, pack 5.4.938.0 com sha conferido —
  `b4bd7317…6979`, o mesmo pin da fatia): `153-claro-atalho.png`,
  1418×1168, 75221 B, MD5 `5b359ddbdff961ea9b82a47fd148899f`; log
  `bounds-finais desk.json: {"x":49,"y":50,"width":1100,"height":700}`.
- porte no bundle recém-buildado (captura da vista via
  `casca_ggb_capturar_vista`, log `ggbShot-vista "vista inteira de
  192 KB rect=709x584"`, `natural=1418x1168`): `tauri-claro-atalho.png`,
  1418×1168, 147071 B, MD5 `b20acc207003e89f0a0bd1b59e56859d`; log
  `colocada x=40 y=50 w=1100 h=700 guardados=true fonte=estado`.

Os dois achados de regeneração estão em `capturas-prova-janela/`
sobrescrevendo os arquivos do par claro anterior (os do par escuro não
foram tocados). A comparação pixel a pixel (RGB achatado sobre branco,
delta = maior diferença entre canais):

- **64.617 / 1.656.224 px diferentes = 3,901%** (96,099% idênticos);
  delta médio global 0,890, sobre os diferentes 22,82. O par anterior
  media 65.835 (3,975%, 96,025%, delta 0,916) — a mesma grandeza.
- Histograma do delta máximo por canal, sobre os diferentes:
  1–8: 42.329 (65,5%) · 9–32: 5.397 (8,4%) · 33–128: 14.374 (22,2%) ·
  129–255: 2.517 (3,9%). Fortes (>32): 16.891; fracos (≤32): 47.726.

Por região (percentual dentro da região):

| região | diferentes | % da região |
|---|---|---|
| painel Álgebra (x<440) | 37.759 / 513.920 | 7,347% |
| gráfico (x≥440) | 26.858 / 1.142.304 | 2,351% |
| ponto A (caixa 100×100) | 790 / 10.000 | 7,900% |
| ponto B (caixa 100×100) | 824 / 10.000 | 8,240% |
| rótulo f (60×60) | 761 / 3.600 | 21,139% |
| faixa da linha f | 10.683 / 361.860 | 2,952% |
| números do eixo x | 1.080 / 48.900 | 2,209% |
| números do eixo y | 1.133 / 38.850 | 2,916% |
| grade inferior | 11.984 / 550.614 | 2,176% |
| grade superior | 1.576 / 66.000 | 2,388% |

Overlay em `capturas-prova-janela/diff-153-tauri-claro.png` (fundo = fiel
esmaecida; vermelho = delta>32, fuça = delta 1–32), conferido olhando:

- **Gráfico, grade, eixos, linha f, pontos A/B e números: antialias de
  rasterizador, sem deslocamento.** No gráfico, só 674 dos 26.858
  pixels diferentes têm delta>32 (2,5%); 97,5% são fracos (≤32). No
  overlay, grade, linha f e eixos aparecem como traço único fuça — sem
  cópia fantasma deslocada. Os números dos dois mapas anteriores são
  *idênticos* pixel a pixel nas duas medições (26.858; 674 fortes),
  ou seja: determinístico, é a diferença Chromium × WKWebView no
  raster do mesmo desenho. Os pontos A/B diferem só na borda do círculo
  (anel no overlay), e o rótulo f idem na tinta da letra.
- **Painel Álgebra: layout instável entre capturas, não conteúdo.**
  O painel concentra 58% dos pixels diferentes e 96% dos fortes
  (16.217 de 16.891). Medindo os separadores de linha e os centros dos
  círculos dos objetos, as fileiras estão deslocadas uma em relação à
  outra com deriva acumulada de ~12 px por fileira: neste par,
  separadores em y=105/212/412 na fiel contra 96/194/370 no porte
  (centros de A 52,5 vs 47,5; B 159,5 vs 145,5; f 312,5 vs 282,5; fila
  de entrada 461,5 vs 419,5 — deriva de +5 até +42 px). **Na medição
  anterior, o sinal era o inverso** (porte +6/+12/+18/+24/+36/+48),
  com os valores absolutos trocados de lado (a fiel de hoje está onde o
  porte de ontem estava). Ou seja: a altura de fileira do painel varia
  entre cargas do applet (timing de layout), e não é uma diferença
  estável de rasterizador nem de conteúdo — os objetos, textos e
  ordem são os mesmos nos dois lados (A, B, f:, Entrada:), só a altura
  de cada fileira muda de uma captura para outra.

**Resposta com número:** dos 3,90% diferentes, a parte do gráfico
(~1,6 p.p. do total) é antialias/fonte Chromium × WKWebView, sem
deslocamento e sem diferença de geometria ou rótulos (A=(1,2), B=(4,1),
reta f e escalas iguais nos dois). A parte do painel Álgebra
(~2,3 p.p., 96% dos deltas fortes) é deriva de layout do próprio applet
entre capturas — ~12 px/fileira, até ~42–48 px no fim da lista, com o
sinal invertido entre as duas regenerações medidas. Não é conteúdo:
nenhum rótulo, objeto ou posição de gráfico difere.

## 2. ABERTURA PADRÃO — virgem dos dois lados, sem bounds salvos

Par de capturas em estado virgem (matéria sintética "Cálculo ILucas",
tema claro, **sem a chave bounds em nenhum dos dois estados** e sem
`janela-limites.json`):

- `capturas-prova-janela/abertura-153-claro.png` — 2382×1526 px,
  MD5 `196ff637a7c2dfe9fbef63c37df72dad`. Geometria medida na janela
  (CoreGraphics): **69,49,1191,763**; `desk.json` final:
  `{"x":69,"y":49,"width":1191,"height":763}`.
- `capturas-prova-janela/abertura-tauri-claro.png` — 2382×1526 px,
  MD5 `4f065e13b9fe3dd41cf8af203fdf9811`. Geometria idêntica:
  **69,49,1191,763**; log do porte:
  `[casca-janela] colocada x=69 y=49 w=1191 h=763 guardados=false
  fonte=nenhum`; `estado.json` final com os mesmos bounds.

**Os tamanhos resultantes são iguais dos dois lados: 1191×763 lógicos**
na mesma posição (69,49), nascidos do clamp `placeWindow` sem bounds —
nesta tela a área útil é 1231×803, então o corte área−40
(1191 = 1231−40, 763 = 803−40) manda sobre o teto 1600×1020, dos dois
lados. Não há divergência de abertura padrão para registrar; nada foi
forçado a igualar (nenhum bounds semeado). As fotos foram conferidas
olhando: mesma janela vazia do curso sintético; diferenças visíveis
entre elas são de outro escopo (faixa de título, rótulos de sessão),
não de geometria.

## 3. TESTES placeWindow — as 4 semânticas e a cobertura

Fonte fiel: `desk/lib.cjs` da 1.5.3 (`titleBarVisible` :50-61;
`placeWindow` :64-77). Espelho no porte:
`src-tauri/src/geometria.rs` (`titulo_visivel` :36, `colocar` :51) e
`colocar_janela` em `lib.rs:744`.

| semântica do fiel | teste(s) no porte | cobre |
|---|---|---|
| bounds salvos visíveis restaurados como estão | `guardados_visiveis_ficam`; `alvo_guarda_os_guardados_visiveis_na_tela_escolhida` | sim |
| sem bounds (ou invisíveis): x/y = área útil + 20 | `estado_sem_bounds_validos_cai_no_clamp_com_offset` (x=20, y=45 s/ área y=25); `guardados_fora_da_tela_nascem_20px_dentro_com_teto` | sim |
| corte na área útil menos 40 | `sem_guardados_nasce_1600x1020_adaptado_a_area` (área 1000×700 → 960×660); altura 1015 = 1055−40 em `guardados_fora…` | sim |
| tetos 1600×1020 (e pisos 900×650 no clamp) | `guardados_fora…` (3000→1600); `sem_guardados…` (1600); `sem_monitores_vale_o_reserva_fiel` ((1600,1020) sem área) | sim |

De apoio, já existentes e verdes: `encostar_alguns_pixels_nao_conta`
(metade da faixa de título), `bounds_do_estado_exige_xy_e_tamanho_positivo`
(o `asBounds` fiel), `mesclar_bounds_preserva_o_estado_e_sobrescreve_os_bounds`,
`guarda_e_rele_os_limites`, e os cinco de escolha de monitor
(`alvo_*`, `externos_primeiro_primario_por_ultimo`,
`sem_primario_mantem_a_ordem…`).

**Lacuna encontrada e fechada:** "restaurados como estão" só era testado
com bounds dentro das faixas (1400×900) — um clamp indevido sobre
visíveis passaria. Teste novo
`guardados_visiveis_ficam_como_estao_sem_teto_nem_piso`: bounds visíveis
3000×2000 e 500×400 voltam intactos (nem teto nem piso tocam o visível,
como o `return savedBounds` fiel).

Saídas reais (travas e ambiente desta sessão):

- `cargo test` (pela trava `comum/pesado.sh`, `CARGO_TARGET_DIR` …/target-tauri):
  **93 passed; 0 failed; 1 ignored** (94 no total; o módulo
  `geometria::testes_geometria` fecha com 16 testes, incluindo o novo).
- `npm test`: **278 pass; 0 fail**.

## Arquivos desta entrega

- `capturas-prova-janela/153-claro-{atalho,menu,janela-atalho,janela-menu,menu-so}.png`
  e `tauri-claro-{atalho,menu,janela-atalho,janela-menu}.png` — par claro
  regenerado (gesto ⌘⇧G e item de menu, tema claro).
- `capturas-prova-janela/diff-153-tauri-claro.png` — overlay da diferença.
- `capturas-prova-janela/abertura-{153,tauri}-claro.png` — abertura virgem.
- `src-tauri/src/geometria.rs` — teste novo das semânticas visíveis.
- `casca.html` — hash CSP do shim mesclado (correção do merge, acima).

Fora do escopo, nomeado: o par escuro não foi regenerado (o claro basta
para a evidência pedida; nos exports, claro e escuro são byte-idênticos
dentro de cada lado, como já registrado na fatia). A deriva de fileira
do painel Álgebra é do applet entre cargas — não foi corrigida aqui
porque não é divergência do porte (inverte de sinal entre capturas do
mesmo lado).
