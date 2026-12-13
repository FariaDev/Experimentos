# RESULTADO B.11 — F1 (paridade): par da fatia 15 com tamanho único

Achado F1 da revisão de paridade (13/12, alta): o item do zoom/girar/
sumário/página escura estava `[x]` com par de tamanhos lógicos
diferentes — fiel 1600×803 × porte ~1193×763 —, o que fura a regra
"[x] visível só com par nos dois temas" no requisito de mesma janela.

## O que foi feito

- As 28 fotos de `capturas-prova-b11f15/` (7 estados × 2 temas ×
  2 lados: antes, escura, girar, sumário-painel, sumário-depois,
  zoom-roda, zoom-tecla) foram recapturadas dos dois lados com a
  **mesma janela lógica de 1100×700**, que a 2× dá **2200×1400 px**
  em todas as 28 (conferido por `sips`/IHDR em cada arquivo).
- Tamanho único dos dois lados, porque a tela lógica é 1280×832 e o
  `placeWindow` da 1.5.3 grampeia a largura à borda do display:
  pedido de 1600 de largura saiu medido em 2460 px (clamp medido na
  recaptura fiel). 1100×700 é o precedente da fatia de janela e cabe
  folgado dos dois lados.
- Scripts: `scripts/capturar-153-b11f15.mjs` grava bounds 1100×700 no
  `estado.json` e no `desk.json` (arquivo que a 1.5.3 lê; o
  `estado.json` fica em espelho) e aceita base por `B11F15_BASE`;
  `scripts/provar-tauri-b11f15.mjs` semeia 1100×700 e inclui `pdfs[]`
  na semente do porte (o portão do leitor das fatias P1/P2 exige o
  conjunto concedido, senão o canvas nunca aparece — "Choose a PDF…"
  no log do desk).
- Semente sintética idêntica dos dois lados: mesmo PDF sintético,
  mesmo estudo, mesmo estado inicial. A foto
  `tauri-claro-sumario-painel.png` foi conferida visualmente com o
  painel do sumário aberto.

## Falha interna honesta do harness do porte

As duas corridas de `provar-tauri-b11f15.mjs` terminaram com exit 1
por **uma** falha interna única, `menu-rects(2)` (retângulos do menu
ausentes para o sumário), apesar de as 7 fotos de cada tema terem
sido gravadas e conferidas. A sonda alternativa do porte (zoom 100%,
inner 1100×668) passou pronta. O exit 1 fica registrado aqui de
propósito: a recaptura prova os pixels do par, mas o harness do
porte ainda tem esse ponto frágil na leitura de retângulos do menu —
não foi mascarado nem tratado como verde.

## Isolamento

Toda a recaptura passou pela guarda `isolamento-captura.mjs`
(user-data-dir temporário) dos dois lados. A 1.5.3 veio de
`git archive v1.5.3 desk` só-leitura de `~/Developer/summa` para
`/Volumes/Hd 1tb/summa-slices/f1-ref153-base/ref153`, com
`npm ci` + `node node_modules/electron/install.js` manuais (o
postinstall do Electron foi bloqueado pelo ambiente).

## Caixa

O item continua `[x]`; só ganhou a nota datada acima da prova.
Nenhuma caixa nova, nenhuma caixa mexida além dessa nota.

## Pendente declarado

Mescla na fase-1 com suíte completa + CI ×3 (a cargo da
orquestradora). O `menu-rects(2)` do harness do porte segue como
ponto aberto nomeado, sem dono novo além desta nota.
