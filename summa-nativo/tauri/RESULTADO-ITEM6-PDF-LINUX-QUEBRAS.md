# Item 6 — prova de campo das quebras do PDF do Material no Linux

**Não igualou.** O CSS de `a7f0336` (`orphans: 1; widows: 1` na
impressão Linux) não alterou nenhuma das quatro páginas renderizadas
em relação à base. A regra e o teste que só conferia sua presença
foram retirados da fatia porque a regra não teve efeito. O sub-item
Linux segue `[~]`, sem outro ajuste de CSS, para decisão do Duet.

## Prova

Ubuntu 22.04.5 x86-64, X11 (`:0`), WebKitGTK 2.50.4. A base
`9ea1e68` e o candidato `7cb596a` (merge da fase 1 em
`t3/item6-pdf-linux-quebras`) foram compilados com
`npm run tauri build -- --no-bundle`. A 1.5.3 veio de uma cópia
somente leitura de `desk` da tag `v1.5.3` (Electron 45.6.1).

O launcher Linux adaptou o preparo isolado de
`scripts/provar-tauri-b11d2d3.mjs`: HOME, TMPDIR, XDG e runtime
novos por execução, conferência da semente e lançamento do binário
Linux com `SUMMA_NATIVO_LADO_PROVA=d2d3`. A sonda original gerou
`Aula de óptica.pdf` com `D2 ok` e 94.970 bytes nos três
lançamentos do porte. Na fiel, `scripts/sondar-fiel-material-pdf.cjs`
usou o `printToPDF` A4 da 1.5.3 com a mesma semente de 60
parágrafos numerados, `--user-data-dir` isolado e `FIEL_OK`
(107.949 bytes).

| PDF | Folha 1 | Folha 2 | Folha 3 | Folha 4 | Último parágrafo por folha | `pdfinfo` |
|---|---|---|---|---|---|---|
| Fiel 1.5.3 | 1–15 (15) | 16–32 (17) | 33–49 (17) | 50–60 (11) | 15/32/49/60 | 594,96 × 841,92 pt (A4) |
| Porte base, claro | 1–15 (15) | 16–31 (16) | 32–48 (17) | 49–60 (12) | 15/31/48/60 | 595 × 842 pt (A4) |
| Porte candidato, claro e escuro | 1–15 (15) | 16–31 (16) | 32–48 (17) | 49–60 (12) | 15/31/48/60 | 595 × 842 pt (A4) |

`pdftotext -layout`: todos os 60 identificadores aparecem uma vez e
em ordem; os inícios e fins conferem na mesma folha. Comparando a
fiel com o porte, o **§32 passa da folha 2 à 3** e o **§49 passa da
folha 3 à 4**. A rasterização com `pdftoppm -r 96 -png` confirmou
visualmente as quebras nas folhas 2 e 3. A diferença absoluta de
pixels foi zero em todas as folhas entre a base e o candidato
(claro), e entre os dois temas do candidato. A ligadura `fl` em
“reflexão” ainda sai como “re exão” no texto extraído do porte;
os textos correntes do porte continuam no fluxo.

## Evidência e limites

Na VM, em `/home/ubuntu/item6-evidence/`: `fiel-153.pdf`,
`porte-base-claro.pdf`, `porte-candidato-claro.pdf`,
`porte-candidato-escuro.pdf`, seus PNGs de folhas 1–4 e os
textos extraídos. Para o comparativo, usar
`fiel-153-{2,3,4}.png` e `porte-candidato-claro-{2,3,4}.png`.
`contagem.log` lista inícios e fins por página; `provar-linux.mjs`
e `contar.py` são os auxiliares usados nesta VM.

Suíte Linux: npm 705 passaram, 1 pulado; fidelidade 673 arquivos;
sintaxe 290 arquivos; paridade 3 verificadores; `ALL PROOFS CHECK`
(77 módulos, 75 artefatos); Tear 200/200; Rust release 278 passaram,
2 ignorados. Não foram executados `test:janela` (CoreGraphics e
`screencapture`) nem `test:atualizador` (bundle `.app`); nenhuma
chave foi usada. Os PRs #6 e #9 reportaram 3/3 no macOS com chave
descartável; #7 explicitou a exclusão na VM Linux e #8 não
reportou esse teste (a fatia não mudou código). Não foi medida a
paginação no macOS ou no Windows, nem em outra matéria ou modelo.
