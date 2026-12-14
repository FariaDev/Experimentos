# Fatia pdf-escala — PDF do material no Linux com as quebras da 1.5.3

## Progresso

- 2026-12-14 — Medidor versionado `scripts/medir-pdf-material.mjs` (lê o PDF
  de verdade via `pdftotext -bbox-layout`: último parágrafo por folha,
  título sozinho no pé, início X, largura útil, passo vertical e pitch
  interno por classe de linhas, faltando/duplicados) + runner isolado
  `scripts/provar-pdf-escala.mjs` (pasta temporária, sonda
  `SUMMA_NATIVO_LADO_PROVA=pdfescala`) + testes do medidor
  (`tests/medir-pdf-material.test.mjs`, 4/4). Semente ampliada sem tocar
  no caso dos 60: depois do §60, "Calibração de linhas" com 3 parágrafos
  por classe alvo (1, 2, 3 e 10 linhas), numerados 101–112, nas duas
  sondas (porte em `shim-boot.mjs`, fiel em `sondar-fiel-material-pdf.cjs`).
  `casca.html` regenerada pelo gerador.
- 2026-12-14 — Referência da fiel medida no Mac pelo mesmo medidor
  (Electron 45.6.1 da cópia somente leitura `/tmp/summa-nativo-ref`,
  tag v1.5.3; PDF de 124.229 bytes isolado): folhas 15/32/49 (60 casos),
  passos 1/2/3/10 linhas = 23,25/40,50/57,75/176,25 pt, pitch interno
  17,25/17,06/17,08 pt, largura útil 502,61 pt, início X 45 pt.
  Versionada em `scripts/pdf-escala-referencia.json` com a origem.
  O CI não baixa a fiel (repo privado sem token; o passo existente de
  checkout já registra esse bloqueio), então a referência por SO do
  porte macOS/Windows sai da medida do CI (antes/depois).
- 2026-12-14 — Premissa sob ataque: "mesmo CSS ⇒ mesmo layout" já falhou
  duas vezes (orfãs/viúvas sem efeito; entrelinha 1.48 acerta a contagem
  e erra o título). O medidor separa as causas: pitch interno mede a
  altura de linha impressa; passo de 1 linha mede só margens; largura
  útil e início X medem margens horizontais; passo por classe mostra
  se o desvio é por linha (escala de fonte) ou fixo (margens).
- 2026-12-14 — Disco do Mac: 13 GiB livres em `/` (abaixo dos 25 GiB das
  regras): builds pesados só no CI; no Mac só testes da fatia e a medida
  da fiel (Electron em `/tmp`, já preparada).
