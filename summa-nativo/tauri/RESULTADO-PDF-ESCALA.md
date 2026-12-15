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
- 2026-12-14 — CI de `d4ce773` reprovou por três motivos da fatia, todos
  corrigidos: (1) `pdfescala` fora da whitelist de `janela.rs`
  (`lado_prova_de`) — acrescentado no fim da lista, com as regexes dos
  testes JS que prendem o fim da lista ajustadas; provado no Mac:
  build debug pela trava + `.app` montado em `/tmp`, sonda isolada
  chegou ao fim (`sondaPdfEscala fim`, PDF de 5 folhas medido).
  (2) Runner com `spawn` cru — reescrito com `criarBaseIsolada` +
  `lancarAppIsolado` + `ambienteIsolado` de `isolamento-captura.mjs`
  (limpeza comum pelo gancho de saída), sem exceção. (3) Guarda de
  workflow: `test -x "$BIN"` era falso positivo — conferência de
  arquivo e texto de `echo` não contam mais; `test -x "$BIN" && "$BIN"`
  continua reprovando, com casos verde e vermelho em
  `tests/guardas-ci.test.mjs` (54/54 após `npm ci` local).
- 2026-12-14 — Porte macOS ANTES (mesma sonda, Mac): quebra
  16/34/51 com parágrafos duplicados nas bordas das folhas
  (15,16,32,33,34,49,50,51,107,108 — conferido no PNG: a folha 1
  termina no meio do §17 e a 2 começa na 2ª linha do §15). É o
  comportamento pré-existente do fatiador WKWebView, não desta fatia:
  virou a referência `porSO.macos` versionada (o medidor aceita
  `duplicadosAceitos` por SO); o Linux usa a referência da fiel no
  topo do JSON. Passos macOS: 40,13 (2 linhas) vs 40,50 da fiel.
- 2026-12-14 — Linux ANTES (CI experimento `49420150646`, artefato
  baixado): quebra 15/31/48, pitch interno 17,62 pt nas três classes
  (fiel ~17,1 pt: +3,3%), passos 24,03/41,65/59,27/182,61 pt
  (+3,4%/+2,8%/+2,6%/+3,6%), início X 45,35 pt (= 16 mm, igual à
  fiel: sem margem dupla), largura útil 496,06 pt. Largura dos mesmos
  glifos: "Óptica" 33,67 pt no Linux contra 30,79 pt na fiel e no
  porte macOS (+9,4%); "óptica" +10,4%. Mesma STIX Two Text embutida
  nos três PDFs (`pdffonts`). Logo não é escala uniforme (o vertical
  sobe 3,3% e o horizontal ~10%) nem margem: é o hinting/avanços do
  WebKitGTK. Rodada R2: `text-rendering: geometricPrecision` só na
  impressão Linux.
- 2026-12-14 — Rodada R2 (`49420988751`): `geometricPrecision` não
  mudou NENHUM número (medição idêntica à baseline, glifos idênticos):
  a regra é ignorada pela impressão do WebKitGTK. Rodada R3 (várias
  hipóteses num run só, switches temporários por env em
  `material_pdf.rs`, removidos no commit final): baseline, hinting
  GTK none/slight, `gtk-xft-dpi` 96, escala GTK 97%, CSS
  `line-height:1.5` e CSS `font-size:10.65pt` (estas duas últimas
  separam efeito: se o pitch segue o line-height/font-size, o desvio
  é de layout; se não, é dos glifos).
- 2026-12-14 — Rodada R3 (`49421772474`, matriz; a primeira tentativa
  `8809df3` morreu no compile por trait, corrigido em `1c9c38a`):
  baseline = ANTES acima. `hintslight` (GTK): "Óptica" 32,87 pt,
  vertical intacto. `hintnone`: o app morreu ao aplicar (sem
  medição). `gtk-xft-dpi` 96: nada. Escala GTK 97%: pitch 17,10 e
  passo 40,43 certos, mas quebra 15/32/**50** e duplicado [50] —
  reproduz o descarte anterior ("reduzir a escala mudou o recuo e
  duplicou"): escala é o alavanca errada. CSS `line-height:1.5`:
  quebra 15/32/49 certa, pitch 16,82, glifos intactos (+9,4%).
  CSS `font-size:10.65pt`: quebra certa, pitch 16,82, "Óptica"
  31,09 pt (+1,0%). Modelo: fonte efetiva ~3,3% maior no WebKitGTK
  (pitch 17,62 = 17,05 teórico × 1,033) mais avanços com hinting
  (~+6,5% no horizontal). A largura útil por fimX de linha ragged
  mostrou-se proxy frágil (varia com a quebra, não com a caixa):
  a conferência horizontal passou a usar a largura direta de
  "Óptica" (medida, reportada; `larguraUtilPt` segue no JSON).
  Rodada R4: fator de fonte 0,975 (10,725 pt) sozinho e combinado
  com hintslight, e 0,985 com hintslight.
- 2026-12-14 — Rodada R4 (`49422368236`): fonte 10,725 pt (fator
  0,975) sozinha e com hintslight mexeu nos glifos ("Óptica"
  32,73/32,06 pt) mas o pitch ficou 17,62 pt e a quebra 15/31/48 —
  enquanto 10,65 pt (R3) deu pitch 16,82 e quebra certa. Leitura:
  o pitch impresso anda em degrau — produto fonte×entrelinha de
  17,05 pt (22,73 px) e de 16,62 pt (22,16 px) imprimem 17,62 pt;
  16,5 pt (22,0 px) imprime 16,82 pt — consistente com teto
  (ceil) da altura de linha em pixel inteiro no layout de
  impressão do WebKitGTK (23 px → 17,25 pt + ~0,37 pt de topo de
  glifo; 22 px → 16,5 + ~0,32). Conferido recomputando o pitch
  direto dos PDFs, fora do medidor. Rodada R5: fator derivado da
  razão medida 17,05/17,62 = 0,9676 → fonte 10,64 pt (produto
  16,49 pt = 21,99 px, abaixo do degrau), sozinho e com
  hintslight, mais repetição de 10,65 pt. Tolerância do pitch
  interno separada em 3% (a fiel varia 1,1% entre classes; o porte
  macOS pré-existente já desvia −2,1% na classe de 2 linhas).
- 2026-12-14 — Rodada R5 (`49422898930`): fonte 10,64 pt (e a repetida
  10,65 pt) certa em tudo (quebra 15/32/49, passos −0,1% a −1,5%,
  pitch −1,4% a −2,5%, "Óptica" +0,9%), MENOS o título: "Parte 2"
  sozinho no pé da folha 1 (conferido no PNG `folha-1.png` da
  variante) — o `break-after: avoid` do template não segura o
  título no WebKitGTK do CI (ubuntu-22.04). hintslight junto piorou
  os glifos (31,79 pt): fora. Rodada R6: fonte 10,64 + reforço de
  `break-after` e fonte 10,64 + agrupamento DOM título+parágrafo
  seguinte em bloco `break-inside: avoid` (o wrap, se funcionar,
  vai para `material-print.mjs` só no caminho Linux).
- 2026-12-14 — Rodadas R6/R7: reforço de `break-after`, wrap DOM
  (intervalo) e wrap precoce com outline (MutationObserver) e
  variante tabela — todos idênticos: título sozinho persiste no
  WebKitGTK 2.50.4 do CI (`2.50.4-0ubuntu0.22.04.1` no log). Sem
  evidência de que o wrap tenha rodado/ser honrado na impressão.
- 2026-12-14 — Condição do Duet registrada: fonte 10,64 pt só no
  Linux é número mágico por SO enquanto a causa do fator não for
  provada. Rodada R8 de causa: (1) `hintnone` de verdade — o crash
  da R3 era tipo errado (`gtk-xft-hinting` espera gint, o código
  passou boolean e o processo morreu com panic); (2) troca de
  fonte (IBM Plex Sans) para separar escala global de métrica da
  STIX; (3) fonte 8,25 pt para discriminar degrau (ceil) de escala;
  (4) log temporário de GtkSettings (dpi/hint*/antialias) e da
  resolução da tela no CI. Também corrigida a forma do
  `let script` em `disparar_render` (helper), que tinha quebrado o
  teste `D2 Linux` do CI completo nos 3 sistemas.
- 2026-12-14 — Rodada R8 (`49424948921`, matriz de causa; R8/R8b/R8c
  morreram em compile/panic dos switches temporários — helper no
  módulo errado, `gint`/`property_value` — corrigidos sem tocar no
  comportamento): **pitch independente da fonte** (IBM Plex Sans na
  mesma matéria: 17,62 pt, idêntico à STIX — não é métrica da fonte);
  **fonte 8,25 pt: pitch 13,62 pt** (escala global de 3,34% preveria
  13,22 pt; o degrau de pixel inteiro prevê 13,5 pt + topo de glifo
  ≈ 13,62 ✓). Pontos de degrau em pixel (96 dpi): produto
  fonte×1,55 de 22,73 px → 17,62 pt; 22,16 px → 17,62 pt; 22,0 px →
  16,82 pt; 17,05 px → 13,62 pt. **Causa vertical provada: o layout
  de impressão do WebKitGTK arredonda a altura da linha para cima em
  pixel inteiro.** Horizontal: `hintnone` de verdade (gint 0) =
  `hintslight` (32,87 pt nos dois) — os avanços continuam +6,8%:
  arredondamento de avanço para inteiro no caminho de impressão,
  sem knob GTK/CSS que o desligue (`geometricPrecision` ignorado,
  R2). Derivação do tamanho: o maior tamanho cuja entrelinha não
  passa do degrau de 22 px é 22/1,55 px = 14,19 px = **10,64 pt**;
  nesse tamanho o pitch cai para o degrau de 22 px (16,82 pt,
  −1,5% vs fiel) e os avanços medem +0,9% vs fiel. Não é o valor
  ajustado à mão: é o teto do degrau, com os dois efeitos medidos.
- 2026-12-14 — Rodada R7 relida: o wrap precoce por
  MutationObserver (`fonte1064-wrap2`, run `49423894095`) já tinha
  zerado o título sozinho com quebra 15/32/49 certa — o wrap por
  intervalo da R6 não rodava a tempo do print. **Correção final**:
  (1) `material-print.html`: `font-size: 10.64pt` sob
  `[data-margens-no-fluxo]` (só Linux) e `.pdf-keep{break-inside:
  avoid}`; removido o `geometricPrecision` morto da R2.
  (2) `material-print.mjs`: após as medições, agrupa cada título com
  o bloco seguinte em `div.pdf-keep`, só quando o atributo do Linux
  está presente — macOS/Windows intactos por construção.
  (3) `material_pdf.rs` de volta ao original (switches removidos;
  diff zero vs `d4ce773`), o que restaura a forma de uma linha do
  `let script` e o teste `D2 Linux` no CI completo.
  (4) Teste D2 estendido (regra da fonte, `.pdf-keep`, wrap);
  o comportamento segue provado pelo medidor no CI.
- 2026-12-15 — CI principal `49425684429`: Linux verde por completo
  (medidor incluso). Windows/macOS falharam no `cargo test` com 8+1
  testes de caminhos do Windows (`\\?\C:\...`, separadores mistos) —
  corrigidos em `ebc7034` da guardas-ci, trazido por merge
  (`dd25f37`); a falha do macOS era o teste de retry do `sobre`.
- 2026-12-15 — CI `49428007019` (pós-merge): Linux verde; macOS e
  Windows passaram do `cargo test` e falharam só no passo do
  medidor, por dois motivos da infra da fatia, não do porte:
  (1) o runner comparava com a referência da fiel em todos os SOs
  (a seleção `porSO` existia só no CLI do medidor) — corrigido, com
  a seção `macos` refeita dos números de release do CI
  (17/34/52, pitch 16,5 pt — o debug local media 16/34/51 porque o
  bundle debug fatia diferente; o caminho macOS não recebe nada da
  correção, então vale antes/depois por construção);
  (2) o `pdftotext` do Chocolatey é o do Xpdf, sem `-bbox-layout` —
  o medidor ganhou fallback pdfminer
  (`scripts/medir-pdf-material-bbox.py`), que reproduz a medição da
  fiel via poppler número a número (conferido localmente), e o
  workflow instala `pdfminer.six` no Windows.
- 2026-12-15 — CI `49430656668`: Linux e macOS verdes por completo.
  Windows passou do `cargo test` e mediu igual à fiel número a
  número (15/32/49; passos 23,24/40,48/57,72/176,17; pitch
  17,24/17,05/17,08; "Óptica" 30,77 pt) — falhou só depois, no
  `pdftoppm` dos PNGs extras (ausente no Windows). PNG vira
  opcional no runner (falha nomeada, medição já escrita) e o
  workflow temporário de experimento é removido neste commit.
- 2026-12-15 — **CI principal `49433806314` VERDE nos 3 sistemas**
  (com o passo permanente "Medidor PDF do material" em cada job;
  macOS 11m57, Windows 13m32, Linux 6m05). Experimento removido.
  No código anterior ao conserto, o mesmo medidor reprova o Linux
  (exit 1: quebra 32/49, passos +2,6% a +3,6%, pitch +3,2/+3,3%,
  palavra +9,35%) — conferido localmente sobre o PDF baseline.

## Números finais (pt; medidor sobre o PDF de verdade)

| | Último por folha (1–3) | Passo 1/2/3/10 linhas | Pitch 2/3/10 | "Óptica" | Início X |
|---|---|---|---|---|---|
| Fiel 1.5.3 (Mac, Electron) | 15/32/49 | 23,25 / 40,50 / 57,75 / 176,25 | 17,25 / 17,06 / 17,08 | 30,79 | 45 |
| Linux antes | 15/31/48 | 24,03 / 41,65 / 59,27 / 182,61 | 17,62 / 17,62 / 17,62 | 33,67 | 45,35 |
| Linux depois | 15/32/49 | 23,23 / 40,04 / 56,86 / 174,20 | 16,82 / 16,82 / 16,82 | 31,08 | 45,35 |
| Windows (antes = depois) | 15/32/49 | 23,24 / 40,48 / 57,72 / 176,17 | 17,24 / 17,05 / 17,08 | 30,77 | 45 |
| macOS (antes = depois) | 17/34/52 | 22,50 / 39,00 / 55,50 / 171,38 | 16,50 / 16,50 / 16,50 | 30,80 | 39,84 |

Sem título sozinho no pé, sem marcador faltando/duplicado no Linux
e no Windows (antes e depois). No macOS os duplicados nas bordas
(15,16,17,33,34,51,52,109) são o fatiador WKWebView pré-existente —
a correção é toda atrás do atributo que só o Rust Linux define,
então macOS/Windows não mudam por construção, e o CI os mede
contra as seções próprias/fiel. PNG das 4 folhas do Linux depois:
[capturas-prova-b11d2d3/pdf-escala/linux-4folhas-depois.png](capturas-prova-b11d2d3/pdf-escala/linux-4folhas-depois.png)
(folha 1 termina no §15; folha 2 abre com "Parte 2").

## Causa (provada por eliminação, rodadas R1–R8)

1. Vertical: o pitch é o mesmo (17,62 pt) trocando a fonte (STIX →
   IBM Plex Sans) e anda em degraus de pixel inteiro (17,62 pt para
   produto fonte×entrelinha de 22,73 px e de 22,16 px; 16,82 pt para
   22,0 px; 13,62 pt para 17,05 px a 8,25 pt — o degrau prevê
   13,5+topo, a escala global uniforme preveria 13,22 pt). O layout
   de impressão do WebKitGTK arredonda a altura de linha para cima
   em pixel (grade de 96 dpi). Nem `geometricPrecision` (ignorado),
   nem DPI do GTK (96 já era o padrão), nem escala de página
   (97% corrige o pitch mas erra a folha 3 e duplica na quebra —
   reproduz o descarte anterior) são a alavanca.
2. Horizontal: avanços arredondados para inteiro no mesmo caminho
   (+6,8% mesmo com hinting none/slight do GTK; o `hintnone` da R3
   morreu por tipo errado e refeito na R8 deu o mesmo 32,87 pt).
3. Título: `break-after: avoid` não é honrado pela fragmentação de
   impressão do WebKitGTK 2.50.4; o agrupamento precoce do título
   com o bloco seguinte (R7) resolve, o tardio (R6) não chega.

Correção (só caminho Linux): fonte 10,64 pt = 22/1,55 px, o maior
tamanho cuja entrelinha não passa do degrau de 22 px (pitch cai
para o degrau de 22 px, −1,5% vs fiel; avanços a +0,9%), e o wrap
título+bloco em `material-print.mjs`. Não é constante ajustada ao
caso dos 60: é o teto do degrau, e o medidor reprova qualquer
desvio de quebra/escala/título em qualquer matéria futura.

## Lacunas

- A fiel só foi medida no Mac (CI não baixa o repo privado): o
  Windows do porte casa com ela número a número, então a
  referência única serve para Linux/Windows; se a fiel por SO
  divergir, as seções `porSO` absorvem.
- A fonte 10,64 pt também reduz os títulos impressos no Linux em
  3,3% (o medidor não mede glifo de título; conferido visualmente
  nas folhas). Um WebKitGTK futuro sem o arredondamento deixaria a
  fonte 3,3% menor — o medidor reprova e a derivação acima permite
  recalibrar.
- `larguraUtilPt` (fimX de linha irregular) sai 476,67 pt no Linux
  contra 502,61 pt da fiel: é proxy do fim de linha ragged, não da
  caixa (início X e margens batem; PNG confere) — segue reportada,
  fora da conferência; a largura conferida é a da palavra de
  referência.
- Título seguido de bloco maior que uma folha e títulos
  encadeados não são cobertos pela semente; outros modelos
  (lista/formulário com rodapé no fluxo) não foram medidos.
- O passo do medidor usa `pdftotext` do poppler no Linux/macOS e
  pdfminer no Windows (o Chocolatey só traz o pdftotext do Xpdf);
  os dois backends reproduzem a mesma medição na fiel.

## Correção pós-merge (15/12/2026 — revisão da orquestradora/Duet)

- A frase anterior de que "a fonte 10,64 pt também reduz os títulos
  impressos no Linux em 3,3%" **não confere**: h1/h2 do template têm
  `font-size` fixo em pt (20 pt e 14,5 pt) e não herdam os 10,64 pt do
  corpo. Medido por `pdftotext -bbox` em PDFs reais (fiel do Mac gerada
  pelo `sondar-fiel-material-pdf.cjs`, 124.229 B × Linux depois no
  artefato do CI `49449847532`): h2 "Parte" fiel **39,54×19,65 pt** ×
  porte Linux **42,25×21,00 pt** (+6,9% largura e altura); h1 "Aula de
  prova: óptica geométrica" fiel **217,54×22,80 pt** × porte
  **230,07×24,36 pt** (+5,8% × +6,8%). Os títulos saem ~6,8% maiores
  no porte, não menores — por arredondamento do WebKitGTK. Registrado
  como `[~]` para o Lucas na PARIDADE ("PDF Linux: títulos com caixa
  ~6,8% maiores..."). Quebras e escala do corpo seguem iguais à fiel.
