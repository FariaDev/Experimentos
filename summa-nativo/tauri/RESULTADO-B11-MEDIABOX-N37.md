# B.11 MediaBox n37 — PDF do material em A4 pt igual ao fiel

Fatia sobre a base `582eb9a` (branch `summa-nativo/fase-1`, worktree
`mediabox-n37`). Corrige a DECISÃO nº 37 do Duet (MediaBox): o porte
gerava o PDF do material com `/MediaBox [0 0 794 1123]` (px CSS tratados
como pt) enquanto a 1.5.3 gera A4 594,96×841,92 pt. O sub-item D2/D3 do
`PARIDADE.md` segue `[~]` — quem marca `[x]` é o orquestrador no merge;
esta fatia só acrescenta a nota datada com a prova.

## Veredito

- **MediaBox corrigido e provado nos dois lados isolados:** fiel e
  porte geram **594,96×841,92 pt (A4)** e **4 páginas** para a mesma
  matéria sintética (prova abaixo, `pdfinfo` dos dois arquivos).
- Folha única também sai em A4 (antes voltava crua em px); a altura de
  fatiamento agora é a de conteúdo do `@page` fiel (259 mm), não mais a
  altura inteira da folha — a contagem de páginas acompanha a geometria
  fiel em vez de coincidir por acaso.
- Visível: **não** — gerar PDF não tem gesto novo na tela; a prova é
  arquivo (`pdfinfo` + raster da pág. 1 olhado).

## Papel fiel × porte

### Fiel (1.5.3)

- Janela oculta 794×1123 px e `printToPDF` com `pageSize: 'A4'`,
  `preferCSSPageSize: true`, margens zero, tagged/outline:
  [material-pdf.cjs:349](/tmp/summa-nativo-ref/desk/material-pdf.cjs:349)
  (opções em :349-356; janela em :297-313).
- `@page` A4 com margens 18 mm (topo), 16 mm (lados), 20 mm (base), e
  coluna de conteúdo de 178 mm:
  [print.css:4](/tmp/summa-nativo-ref/desk/src/materials/print.css:4);
  tokens `--page-w:178mm` / `--page-h:259mm` (297−18−20) em
  [pdf-template.css:7](/tmp/summa-nativo-ref/desk/src/materials/pdf-template.css:7).
- O Chromium converte px CSS → pt a 72/96 e pagina o fluxo na caixa de
  conteúdo de 259 mm por folha; o MediaBox sai A4 cheio em todas as
  páginas.

### Porte (antes)

- A janela escondida media 794×1123 px e o `createPDFWithConfiguration:`
  do WKWebView devolvia uma página alta única em unidades px como pt;
  `paginar_pdf` fatiava em folhas de até 1123 px e escrevia
  `/MediaBox [0 0 794 alt_fatia]` e recorte `0 0 794 alt re W n` — a
  folha física saía ~33% maior que o A4 (medido no RESULTADO-B11-D2D3:
  `pdfinfo` 794×1118). Folha única (documento ≤1123 px) voltava sem
  transformação nenhuma.

### Porte (depois)

- Constantes da folha em pt, iguais ao MediaBox medido da fiel
  (594,96×841,92):
  [material_pdf.rs:24](/Volumes/Hd%201tb/summa-worktrees/mediabox-n37/summa-nativo/tauri/src-tauri/src/material_pdf.rs:24);
  altura de conteúdo 259 mm em px CSS (978,9) e margem de topo 18 mm em
  pt (51,02) logo abaixo.
- `medir_folhas` fatia em no máximo `ALTURA_CONTEUDO_PX` cortando na
  última borda de elemento que cabe:
  [material_pdf.rs:243](/Volumes/Hd%201tb/summa-worktrees/mediabox-n37/summa-nativo/tauri/src-tauri/src/material_pdf.rs:243).
- `paginar_pdf` emite cada folha com MediaBox A4 cheio e recorte da
  caixa cheia; o stream de cada folha sai com cada `cm` escalado por
  72/96 e deslocado para a fatia (topo encostado na margem de 18 mm):
  [material_pdf.rs:348](/Volumes/Hd%201tb/summa-worktrees/mediabox-n37/summa-nativo/tauri/src-tauri/src/material_pdf.rs:348).
- A escala e o deslocamento vão dentro dos blocos `cm` do próprio
  stream, como a translação que já existia (a forma prependida saía em
  branco, medida na prova D2D3):
  [material_pdf.rs:552](/Volumes/Hd%201tb/summa-worktrees/mediabox-n37/summa-nativo/tauri/src-tauri/src/material_pdf.rs:552).
- Folha única também passa por `paginar_pdf` (saiu o retorno direto do
  PDF alto):
  [material_pdf.rs:225](/Volumes/Hd%201tb/summa-worktrees/mediabox-n37/summa-nativo/tauri/src-tauri/src/material_pdf.rs:225).

## Prova pareada (mesma matéria, dois lados isolados)

A matéria é a da sonda `sondarProvaD2D3` do porte
([shim-boot.mjs:4410](/Volumes/Hd%201tb/summa-worktrees/mediabox-n37/summa-nativo/tauri/casca-real/shim-boot.mjs:4410)):
título "Aula de óptica", heading `# Aula de prova: óptica geométrica`,
4 partes e 60 parágrafos repetidos (12.254 caracteres). Cada lado gerou
o PDF **uma vez, isolado**, pelo roteiro
[provar-mediabox-n37.mjs](/Volumes/Hd%201tb/summa-worktrees/mediabox-n37/summa-nativo/tauri/scripts/provar-mediabox-n37.mjs)
(base de `isolamento-captura.mjs` nos dois lados: `--user-data-dir`
temporário e HOME/TMPDIR temporários na fiel, via
[sondar-fiel-material-pdf.cjs](/Volumes/Hd%201tb/summa-worktrees/mediabox-n37/summa-nativo/tauri/scripts/sondar-fiel-material-pdf.cjs)
chamando o `renderPdf` da fonte 1.5.3; runtime semeado sintético no
porte, com `exigirMateriaSintetica`/`conferirSementeSintetica` —
qualquer vazamento de matéria real abortaria antes da prova):

```
[fiel] FIEL_OK bytes=108430
[porte] [casca-material-pdf] alturaTotal=3450 cortes=66
[porte] [casca-material-pdf] folhas=4 bytes=27862
--- comparação (pdfinfo dos dois lados, mesma matéria) ---
fiel : páginas=4 tamanho=594.96 x 841.92 pts (A4) MediaBox=[0 0 594.95996 841.91998]
porte: páginas=4 tamanho=594.96 x 841.92 pts (A4) MediaBox=[0 0 594.96 841.92]
RESULTADO: mesmo número de páginas (4) e MediaBox igual
```

Validação independente sobre o PDF do porte
(`free/s1/materials/Aula de óptica.pdf` isolado, 27.862 bytes):

- `pdfinfo`: **4 páginas**, `Page size: 594.96 x 841.92 pts (A4)` em
  todas (MediaBox cru `594.96 841.92` ×4 no arquivo).
- Raster da pág. 1 (`pdftoppm`, olhado): título, heading e parágrafos
  recuados pela margem de topo/laterais, texto legível, sem repetição
  nem sobreposição; a quebra cai em fronteira de elemento (parágrafo
  15 fecha a pág. 1, `Parte 2` começa nela).
- Antes da correção, o mesmo porte gerava 794×1118 pt / 27.304 bytes
  (medição da prova D2D3 e desta fatia com o bundle velho).

Limite da prova: uma matéria só (texto corrido de parágrafos, sem
tabelas/imagens/fórmulas). Contagem igual aqui não garante contagem
igual para toda matéria — ver Limites.

## Testes

- `cargo test` do módulo pela trava (`comum/pesado.sh`, log completo
  em arquivo): **5 passed, 0 failed** — `script_gerar_…`,
  `traduzir_resultado_…`, `validar_pedido_…` e os dois novos de
  paginação em
  [material_pdf.rs:1095](/Volumes/Hd%201tb/summa-worktrees/mediabox-n37/summa-nativo/tauri/src-tauri/src/material_pdf.rs:1095)
  (3 folhas A4 com MediaBox/recorte/`cm` escalado e trailer válido;
  folha única A4).
- `npm test` (suíte do porte): **522 testes, 522 pass, 0 fail**.
- `node --check` dos dois roteiros novos: ok.

## Limites honestos

- A quebra do porte cai nas bordas dos filhos do documento (parágrafo,
  título, bloco), nunca no meio do parágrafo; a fiel quebra entre
  linhas (orphans/widows 3). Para matéria suficientemente longa a
  contagem pode divergir por essa granularidade — ver a prova: se
  divergir, a causa é esta, não a caixa.
- O stream de operadores continua duplicado por folha (comprimido;
  fontes compartilhadas), como antes.
- A escala é uniforme (×0,75) sobre a captura de 794 px: a largura
  útil (coluna de 178 mm centrada, como na tela da página de
  impressão) cai a 504,6 pt, igual à fiel; os 16 mm laterais de
  respiro vêm da própria captura. O MediaBox usa os valores crus
  medidos do Chromium (594,95996×841,91998 → 594,96×841,92), não o
  A4 normalizado em mm (595,28×841,89) — diferença sub-point,
  invisível, mas é o número que o `pdfinfo` da fiel imprime.
- Plataforma: o caminho continua macOS-only (WKWebView), como já era.

## Arquivos desta fatia

Novos: `scripts/provar-mediabox-n37.mjs`,
`scripts/sondar-fiel-material-pdf.cjs`, este RESULTADO.
Editado: `src-tauri/src/material_pdf.rs` (constantes A4 pt, fatiamento
de 259 mm, `transformar_cm` com escala, MediaBox/recorte A4, folha única
paginada, testes), `fase-1/PARIDADE.md` (nota datada, sem virar `[x]`).
`casca-real/src/` intocado.
