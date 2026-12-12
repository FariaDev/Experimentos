# Fixtures do comparador de capturas

PNGs minúsculos e determinísticos para `scripts/comparar-capturas.mjs`,
gerados por `scripts/gerar-fixtures-capturas.mjs` (regenerar:
`node scripts/gerar-fixtures-capturas.mjs` a partir de `summa-nativo/tauri/`).

- `iguais-a.png` × `iguais-b.png` (10×10): pixels idênticos → 0%.
- `dif-a.png` × `dif-b.png` (10×10): bloco preto 2×2 em (3,2)..(4,3)
  em `dif-b.png` → 4 de 100 = 4,000%, bbox `3,2..4,3`.
- `tamanho-menor.png` (5×5): par com qualquer 10×10 →
  `ERRO_TAMANHOS_DIFERENTES`.

Os testes comparam pixels decodificados, nunca bytes do arquivo
(a compressão PNG pode variar entre versões do zlib).
