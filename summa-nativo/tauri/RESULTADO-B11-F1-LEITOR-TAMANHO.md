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

## Falha interna do harness do porte: causa achada e corrigida

As duas primeiras corridas de `provar-tauri-b11f15.mjs` terminaram
com exit 1 por **uma** falha única, `menu-rects(2)`, apesar de as 7
fotos de cada tema terem sido gravadas e conferidas. Causa: depois
da volta da página escura, o script reabria o menu com **um clique
único** + espera de payload (`esperarPayload('menu-rects2', 30000)`);
sob contenção de GUI o clique perdia a janela do popover, o payload
nunca vinha, e a falha ficava grudada mesmo quando o fallback (o
loop `abrirMenu`) abria o menu em seguida e o sumário era clicado.

Correção no próprio harness: a reabertura usa o mesmo loop
`abrirMenu(fracMore, 'menu-rects2')` do menu-rects(1), e a falha só
é registrada se nem o caminho principal nem o fallback acharem os
retângulos (asserção preservada, não removida). Reexecução completa:
**exit 0**, `menu-rects(1): ok`, gestos escura idae volta, girar e
sumário confirmados nos dois temas; fotos do porte recapturadas
(2200×1400 conferido de novo; `tauri-claro-sumario-painel.png`
conferida visualmente com o outline aberto). O `[x]` do item não
depende mais de releitura tolerante: o harness sai 0 provando os
gestos dos dois lados nos dois temas.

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
orquestradora).
