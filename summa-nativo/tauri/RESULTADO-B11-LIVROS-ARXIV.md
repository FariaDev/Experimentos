# RESULTADO B.11 — Livros: placeholder do arXiv (prova visual do override)

Adendo de prova visual ao commit `9f11bea` (override só no shim:
`padding-left:4px; letter-spacing:-0.25px` em
`aplicarEstiloPlaceholderArxiv()`, CSS vendorizado da 1.5.3
intocado; casca.html regenerado pelo gerador).

## Par recapturado (13/12, mesmo disco destravado)

- Fiel 1.5.3 isolada (Electron do ref153, guarda
  `isolamento-captura.mjs`, semente B7 compartilhada):
  `153-b7-livros-{claro,escuro}.png`.
- Porte (bundle reconstruído da fatia, `provar-tauri-b7.mjs
  livros <tema>`, mesma semente via `B7_SEED_DIR`):
  `tauri-b7-livros-{claro,escuro}.png`.
- Os quatro em 2200×1400 (1100×700 @2x), mesma janela lógica.
- Composites versionados: `capturas/par-livros-{claro,escuro}.png`
  (fiel | porte) e recortes do campo
  `capturas/par-livros-campo-{fiel,porte}-{claro,escuro}.png`.

## Medida do campo (recorte 480×140 em x=1070,y=810, @2x)

| | caixa (corrida do topo) | tinta do placeholder | margens E/D |
|---|---|---|---|
| fiel (2 temas) | 390 fis = 195,0 CSS | 376 fis = 188,0 CSS | 3,5 / 3,5 CSS |
| porte (2 temas) | 380 fis = 190,0 CSS | 361 fis = 180,5 CSS | 3,0 / 6,5 CSS |

- String inteira dos dois lados, nos dois temas: "Link ou
  número, como 1706.03762" com o último dígito `2` visível e
  inteiro (antes do override o porte cortava o `2` nos dois
  temas — diagnóstico no ESTADO de 13/12).
- A caixa do campo é a mesma no painel (cartão do livro, caixa
  tracejada, rótulo, campo e botão Baixar nas mesmas posições);
  a corrida do topo lê 5 CSS a menos no porte pelo raio de canto
  maior do WebKit (borda externa coincide nas laterais).
- A tinta do porte ficou 7,5 CSS mais estreita que a da fiel
  (188,0 × 180,5): é o `letter-spacing:-0.25px` do override
  aprovado somando sobre ~31 glifos. Nenhum outro deslocamento
  no painel.
- Cor do placeholder mais clara no porte nos dois temas
  (renderização do motor WebKit × Chromium sobre o mesmo CSS);
  caixas e quebras iguais.

## Veredito

Critério da DECISÃO DO DUET (run 82) cumprido: par nos dois
temas com a mesma string inteira, mesma caixa e nenhum outro
deslocamento no painel. Item Livros volta a `[x]` no merge
desta fatia (adendo no PARIDADE), com estes números.
