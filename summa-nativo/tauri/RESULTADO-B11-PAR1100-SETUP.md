# RESULTADO B.11 — Par do Setup virgem a 1100×700 (fatia de viewport)

Terceiro item da fila de rebuild de 13/12: a Duet apontou que a
F4 mediu o viewport a 1200×700 e que o par a 1100×700 precisava
existir. Diagnóstico (b) no ESTADO: fiel e porte têm o mesmo
frame 1100×700 com o mesmo inset de 32pt, logo o mesmo
innerWidth×innerHeight (1100×668, dpr 2) — os dois lados caem no
`@media (max-width:1100px)` e empilham igual. Sem diferença de
código do produto; a fatia é de prova (scripts + capturas).

## Scripts

- `provar-tauri-b6.mjs` (porte): `SUMMA_B6_LARGURA=1100` já
  existia (bounds `janela-limites.json` pelo mecanismo F1);
  frações do clique de tema do assistente agora por largura —
  1100: Claro `0.30,0.49`, Escuro `0.36,0.49` (medidas na foto
  1100); 1200 inalterado (`0.476/0.525, 0.513`).
- `capturar-153-virgem.mjs` (fiel): novo `SUMMA153_LARGURA`
  (padrão 1200) no bounds do `desk.json` semeado e no aviso de
  geometria; o clique de tema já era por rótulo no DOM, sem
  mudança.

## Capturas (13/12, guarda de isolamento dos dois lados)

- Porte: `virgem claro/escuro` com `SUMMA_B6_LARGURA=1100`,
  bundle atual em `B6_BASE` no HD.
- Fiel: `SUMMA153_LARGURA=1100`, geometria conferida
  `49,50,1100,700` nos dois temas (o Electron ajusta x de 40 a
  49; largura idêntica).
- Quatro fotos em 2200×1400 (1100×700 @2x): tema pedido
  selecionado dos dois lados (Claro/Escuro destacados), idioma
  pt-BR, layout empilhado igual (cartões de idioma e de cor um
  ao lado do outro na largura do cartão, seletor de tema em
  `~0,49` da altura) — os dois lados empilham.
- Composites: `capturas/par-setup1100-{claro,escuro}.png`
  (fiel | porte). O par a 1200×700 da F4 fica como está.

## Diferenças medidas (AE, fuzz 8%, área de conteúdo sem titlebar)

| par | pixels diferentes |
|-----|-------------------|
| claro | 4.159 px (0,14% de 2.926.000) |
| escuro | 3.989 px (0,14%) |

Resíduo de borda de glifo (WebKit × Chromium) com as mesmas
caixas. A moldura da janela (titlebar escura da fiel × clara do
porte no tema claro) é diferença pré-existente da casca,
registrada no par da F4 e fora do painel desta fatia.

## Veredito

Sem correção de produto (diagnóstico (b) confirmado): na mesma
janela 1100×700 os dois lados têm o mesmo viewport e empilham
igual. Item Setup segue `[x]`, agora com os dois pares
(1200×700 da F4 + 1100×700 desta fatia) nos dois temas.
