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
