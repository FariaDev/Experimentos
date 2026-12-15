# Fatia pdf-linux-titulos — títulos do PDF do material no Linux

## Progresso

- 2026-12-15 — Medidor `scripts/medir-pdf-material.mjs` estendido:
  mede as caixas dos títulos impressos (união bbox da linha em pt)
  por tipo — `h1` ("Aula de prova: óptica geométrica") e `h2Parte`
  ("Parte N") — com mediana, ocorrências e conferência contra
  `titulosPt` da referência (tolerância própria
  `toleranciaTituloRelativa`). Testes do medidor 6/6 (2 novos:
  medição das caixas e reprovação/aprovação na conferência).
- 2026-12-15 — Método conferido sobre o PDF Linux antigo do CI
  `49449847532` (artefato baixado): h1 230,07×24,36 pt e h2 "Parte"
  42,25×21,00 pt — idênticos à medição manual da correção
  pós-merge da fatia pdf-escala (fiel: 217,54×22,80 e 39,54×19,65;
  +5,8%/+6,8% no h1 e +6,9%/+6,9% no h2).
- 2026-12-15 — CI antes da branch (run `49557575217`, verde nos 3)
  com o medidor estendido: Linux h1 230,07×24,36 pt e h2 42,25×21,00
  pt (quebras 15/32/49, "Óptica" 31,08 pt); macOS h1 217,58×14,50 e
  h2 39,55×12,50; Windows h1 217,46×14,49 e h2 39,52×12,49
  (extrator pdfminer no CI Windows). Larguras do macOS/Windows a
  ±0,1% da fiel; as alturas variam por produtor/extrator (bbox do
  PDF WKWebView/pdfminer ≠ bbox do poppler sobre PDF Chromium),
  então a referência ganhou baseline própria por SO para as
  alturas, e a meta da fiel no topo para o Linux. Com a
  referência nova, o PDF Linux antes reprova só nos 4 números de
  título (5,76%–6,87% > 2%); macOS e Windows (pdfminer) aprovam.
  Evidência em `pdf-escala-medicao/titulos-antes/`.
- 2026-12-15 — Causa: h1/h2/h3 têm `font-size` fixo em pt no
  template (20/14,5/12,5 pt, `pdf-template.css`) e não herdam os
  10,64 pt do corpo. A escala impressa dos glifos no WebKitGTK é
  ×1,068 nas duas alturas (1,0684 no h1, 1,0687 no h2) e na
  largura do h2 — um fator de escala de fonte, não o degrau de
  pixel da entrelinha (no h1 o produto fonte×1,2 já é inteiro,
  32 px, e ainda assim imprime 6,8% maior; no corpo o degrau
  explicava o pitch, medido na fatia pdf-escala). Correção só
  Linux: inverso da escala medida (1/1,0685 ≈ 0,9358) sobre os
  tamanhos do template → h1 18,72 pt, h2 13,57 pt, h3 11,70 pt
  sob `[data-margens-no-fluxo]` em `material-print.html`
  (especificidade 0,2,1: vence o template, perde para os
  modelos; macOS/Windows não recebem o atributo).
