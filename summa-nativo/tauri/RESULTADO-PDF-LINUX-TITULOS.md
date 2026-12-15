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
- 2026-12-15 — Depois intermediário (CI `49561600096`, verde nos
  3): com h2 a 13,57 pt, Linux h1 215,98×22,79 pt (−0,7%/−0,0%)
  e h2 40,25×19,65 pt (+1,8%/0,0%); quebras 15/32/49 e corpo
  idênticos ao depois da fatia pdf-escala. macOS e Windows com
  títulos e corpo idênticos ao antes, número a número.
- 2026-12-15 — Refinamento do h2 para o ponto balanceado
  interpolado entre as duas medições reais (14,5 pt → 42,25×21,00
  e 13,57 pt → 40,25×19,65): **13,43 pt**. CI final
  (`49564345533`, verde nos 3): o h2 imprimiu a mesma caixa de
  13,57 pt (40,25×19,65) — a resposta do WebKitGTK anda em
  degrau de tamanho, e esta faixa cai no mesmo degrau; o h1
  variou ~1% entre os dois runs com o mesmo CSS
  (215,98×22,79 → 215,10×22,56; 18,72 pt = 24,96 px, na borda do
  degrau de 25 px), dentro da tolerância nos dois. Fica o
  13,43 pt com a altura exata e a largura +1,8% (resíduo do
  arredondamento de avanço neste degrau); perseguir ±1% nas
  duas dimensões esbarra no degrau e no jitter entre runs.

## Números (pt; medidor sobre o PDF de verdade, CI)

| | h1 largura×altura | h2 "Parte" largura×altura | Último por folha |
|---|---|---|---|
| Fiel 1.5.3 (meta) | 217,54×22,80 | 39,54×19,65 | 15/32/49 |
| Linux antes | 230,07×24,36 (+5,8%/+6,8%) | 42,25×21,00 (+6,9%/+6,9%) | 15/32/49 |
| Linux depois | 215,10×22,56 (−1,1%/−1,0%) | 40,25×19,65 (+1,8%/0,0%) | 15/32/49 |
| macOS antes = depois | 217,58×14,50 | 39,55×12,50 | 17/34/52 |
| Windows antes = depois | 217,46×14,49 | 39,52×12,49 | 15/32/49 |

- Linux: corpo depois idêntico ao da fatia pdf-escala (passos
  23,23/40,04/56,86/174,20 pt; pitch 16,82 pt; "Óptica" 31,08 pt;
  início X 45,35 pt), sem faltando, duplicados ou título
  sozinho no pé, antes e depois.
- **Quebras 15/32/49/60 confirmadas nos 60 parágrafos originais:** o
  medidor ganhou o campo `quebrasDos60` (último parágrafo ≤60 por
  folha), travado em `[15,32,49,60]` na referência do Linux/Windows e
  `[17,34,52,60]` no macOS (duplicados de fragmentação pré-existentes
  do WKWebView), e a extração direta `pdftotext -layout` do PDF Linux
  do CI confirma folhas 1–4 com 1–15 / 16–32 / 33–49 / 50–60. A
  calibração 101–112 acrescentada depois do §60 continua nas folhas
  4–5, então o `ultimoPorFolha` do PDF inteiro é 15/32/49/107/112
  (Linux/Windows) e 17/34/52/109/112 (macOS) — também travado agora
  na referência, além dos três primeiros que já estavam.
- **macOS e Windows idênticos antes × depois:** os JSONs de medição de
  `titulos-antes` e `titulos-depois` de `macos` e `windows` são
  byte-idênticos no conteúdo (diff de JSON ordenado vazio; títulos,
  corpo, quebras, passos e pitch iguais campo a campo).
- macOS/Windows: títulos e corpo depois **idênticos** ao antes
  no JSON do medidor (conferido campo a campo) — a correção
  está atrás do atributo que só o Rust Linux define. As
  larguras deles estão a ±0,1% da fiel; as alturas são baseline
  própria de cada combinação produtor/extrator (PDF WKWebView
  via poppler no macOS; PDF WebView2 via pdfminer no Windows),
  versionada em `porSO` — a altura de bbox não é comparável
  entre produtores, a largura é.
- Runs: antes `49557575217` (só medidor estendido, verde 3/3);
  depois `49561600096` (h2 13,57 pt) e `49564345533` (final,
  h2 13,43 pt), ambos verdes nos 3 SOs com o passo "Medidor
  PDF do material" comparando os 3 contra a referência nova.
  Artefatos `pdf-escala-medicao-<so>` de cada run; cópias em
  `pdf-escala-medicao/titulos-antes/` e `titulos-depois/`.

## Causa

Os títulos h1/h2/h3 do template têm `font-size` fixo em pt
(20/14,5/12,5 pt em `pdf-template.css`) e não herdam o corpo —
por isso a correção de 10,64 pt da fatia pdf-escala não os
alcançava. No WebKitGTK a escala impressa dos glifos dos
títulos é ×1,068 (altura do h1 ×1,0684, do h2 ×1,0687, largura
do h2 ×1,0685; a largura do h1 ×1,0576 carrega o resíduo do
arredondamento de avanço, que pesa menos em corpos maiores).
Não é o degrau de pixel da entrelinha do corpo: no h1 o
produto fonte×1,2 já é inteiro (32 px) e ainda assim imprime
6,8% maior; e a resposta a 13,43 vs 13,57 pt ser a mesma caixa
mostra degrau na escala da fonte, não na entrelinha. Correção:
inverso da escala medida sobre os tamanhos do template
(18,72/13,57/11,70 pt), h2 ajustado pela resposta medida para
13,43 pt, só sob `[data-margens-no-fluxo]` em
`material-print.html`. O medidor trava as caixas h1/h2 nos 3
SOs (tolerância 2%) junto das quebras 15/32/49.

## Para o ESTADO.md

> **PDF do material no Linux: títulos h1/h2 corrigidos**
> (fatia pdf-linux-titulos, 15/12/2026). Os títulos têm
> `font-size` fixo em pt (20/14,5 pt) e não herdavam os
> 10,64 pt do corpo; o WebKitGTK os imprimia ×1,068 maiores
> que a 1.5.3 (h1 230,07×24,36 pt × fiel 217,54×22,80 pt; h2
> "Parte" 42,25×21,00 pt × 39,54×19,65 pt). Correção só no
> caminho Linux (`[data-margens-no-fluxo]` em
> `material-print.html`): h1 18,72 pt, h2 13,43 pt, h3 11,70 pt
> — o inverso da escala medida. Depois (CI `49564345533`):
> Linux h1 215,10×22,56 pt e h2 40,25×19,65 pt (alturas a
> −1,0% e 0,0% da fiel; larguras a −1,1% e +1,8%), quebras
> 15/32/49 e corpo inalterados; macOS e Windows com títulos e
> corpo idênticos ao antes, medidos no mesmo CI. O medidor
> (`scripts/medir-pdf-material.mjs`) agora mede e trava as
> caixas h1/h2 com seção por SO na referência.
> Antes: `pdf-escala-medicao/titulos-antes/linux/folha-1.png`;
> depois: `pdf-escala-medicao/titulos-depois/linux/folha-1.png`
> (folha 1 termina no §15 nos dois; o título encolhe para o
> tamanho da fiel).

## Arquivos alterados

- `scripts/medir-pdf-material.mjs` — mede caixas h1/h2
  (`titulosMedidos`/`titulosOcorrencias`) e confere contra
  `titulosPt` (tolerância `toleranciaTituloRelativa`).
- `scripts/pdf-escala-referencia.json` — `titulosPt` da fiel no
  topo (meta do Linux), baseline própria em `porSO.macos` e
  seção `porSO.windows` nova (alturas do extrator pdfminer).
- `material-print.html` — regras h1/h2/h3 só Linux sob
  `[data-margens-no-fluxo]`, com a derivação em comentário.
- `tests/medir-pdf-material.test.mjs` — medição das caixas e
  conferência verde/vermelha de títulos.
- `tests/casca-b11-d2d3.test.mjs` — teste D2 Linux trava as
  três regras novas.
- `pdf-escala-medicao/titulos-antes|depois/` — JSONs dos 3 SOs
  e PNGs das folhas 1–2 (Linux/macOS) dos runs do CI.
- Este RESULTADO. Nada em `casca-real/src`, `ESTADO.md` ou
  `PARIDADE.md`; `casca.html` não mudou (nenhuma fonte da casca
  foi tocada).

## Testes reais

- Vermelho: com a referência nova sobre o PDF Linux antes,
  o medidor reprova só nos títulos — `titulo h1 largura:
  230.07 vs ~217.54 (5.76%)`, `h1 altura (6.84%)`, `h2Parte
  largura (6.85%)`, `h2Parte altura (6.87%)`, todos > 2%.
  macOS e Windows (via pdfminer, como no CI) aprovam o antes.
- Verde: CI `49564345533` verde nos 3 SOs (metade intermediária
  `49561600096` também). Local: `node --test
  tests/medir-pdf-material.test.mjs tests/casca-b11-d2d3.test.mjs`
  17/17; `npm run check` (sintaxe ok, 331 arquivos);
  `npm run verify:fidelidade` (ok, 673 arquivos). A suíte
  completa e o `cargo test` rodam no CI (vermelho neles seria
  barrado pelo job). Nenhum build local foi necessário: a
  mudança é CSS de impressão + medidor, provada pelo PDF real
  no CI.
- Commits (sem trailer): `284a5ef` (medidor), `d434571`
  (correção + referência), `6dc0026` (h2 13,43 pt); este
  RESULTADO vai no commit seguinte, de docs.

## Lacunas

- h3 (11,70 pt) é extrapolação do fator medido no h1/h2 — a
  sonda não tem h3 e o medidor não o mede.
- Títulos de modelos não foram corrigidos: as regras perdem
  de propósito para `.pdf-model` (h1.pdf-title 17 pt, resumo
  19 pt, apostila em-based etc. seguem como estavam no Linux,
  com os tamanhos de modelo impressos na escala do WebKitGTK).
  A sonda é modelo livre; medir/corrigir por modelo é outra
  fatia se a PARIDADE pedir.
- h4–h6 do template (11 pt) não foram tratados.
- A resposta em degrau: 13,43 e 13,57 pt imprimem a mesma
  caixa de h2, e o h1 variou ~1% entre runs (borda do degrau
  de 25 px). A largura do h2 fechou em +1,8% contra a
  tolerância de 2% — margem estreita; um WebKitGTK futuro que
  mude o degrau reprova no medidor e pede recalibração pela
  mesma derivação (inverso da escala medida).
- A fiel só é medida no Mac (poppler sobre PDF Chromium);
  as larguras conferem nos três produtores, as alturas são
  baseline por SO na referência.
- Item `[~]` da PARIDADE segue `[~]` até o merge (não editei
  a PARIDADE, por instrução).

## Disco

- `df -k /` ao fim: 58.531.720 KiB livres (~55,8 GiB), acima
  do mínimo de 28.311.896 KiB. Nenhum build pesado local;
  pdfminer instalado só em `/tmp/pdfminer-lib` para conferir
  o backend do Windows.
