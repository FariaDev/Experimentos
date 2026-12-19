# RESULTADO — Correção Linux/WebKitGTK do pre/line-height (fatia tutor-linux-correcao)

19/12/2026. Worktree `/Volumes/Hd 1tb/summa-slices/tutor-linux-correcao`, branch `t3/tutor-linux-correcao`, base `c0b4dfdb`.
Código/CI: `5784676ec2e95628c829df4821fa49358151b2a6`, run `50498915632` (3 SOs verdes). Sem app/Rust/workflow/`casca-real/src`/
allowlist/`PARIDADE.md` (`[~]` sem flip), dados reais intocados, sem captura/Mac suite/probe novo. Este relatório é um commit docs
em cima do código; o CI do head roda no mesmo push.

## Causa (artefato 50489287546 + código WebKit/1.5.3)

1. **`pre` 23,75→23 px, altura 70 vs 71,5, h2 21,6→21**: o layout inline legado do WebKit pisa (floor) todo `line-height`
   fracionário para o inteiro de baixo (WebKit 261463 "Line height rounding compounds in element height", 225695: 9,9px→9px;
   só o subpixel inline layout do WebKit ToT/2026 corrige — o WKWebView macOS já tem, o WebKitGTK do Ubuntu do CI não). O shim
   derivava 23,75px para o macOS (`pre-mono-shim.mjs` `derivarLinhaPre`: line box misto Menlo×Plex do Blink); no Linux vira
   23px/linha → 2×23+24=70; h2 16×1,35=21,6 vira 21 (fiel 21,59375) e h1/h2/h3/h4 (22,95/21,6/20,25) idem. O conteúdo do
   markdown encolhe 3,148px; a lista rolada ao fundo ancora o rodapé → o artigo sobe +3px, a borda do `.codeblock` sai de
   326,648 para 328 (yDevice 717/718→720/721: os 1468 px fora de glifo são essa borda) e KaTeX/inline/pre sobem +2px em y.
2. **KaTeX Δx até 6px e inline code Δx 2px (não corrigível no shim)**: no Linux as larguras de texto são inteiras
   (`canvas.measureText`: KaTeX_Main "f" 6 vs 5,55; Times "const" 38 vs 38,31); Plex Sans "Em código, " mede 78,52 = 79 (avanços
   arredondados) − 0,47 de kerning, contra 77,24 = 77,715 − 0,47 da fiel (CoreText fracionário). É hint metrics do
   Cairo/FreeType: WebKitGTK 2.44/2.46 fixa `TextRenderingMode::AutoTextRendering` no `FontPlatformData` e avança por
   `cairo_scaled_font_glyph_extents` (`TextShaperHarfBuzz.cpp`; `SimpleFontDataFreeType.cpp:60,186` com hint metrics ligado).
   Deriva acumulada +1,28px antes do `quadrado(2)` e +1,64/+3,44/+5,34px nas 3 fórmulas inline. Sem chave CSS; letter-spacing
   não é linear e depende de fontconfig → **DECISÃO do Duet**: aceitar como diferença de motor ou fatia app/Rust (desligar hint
   metrics do webview, fora do shim).
3. **KaTeX não cresce a linha (p1/ul 72 vs 72,2734; display 37 vs 37,5078; base 22 vs 23,2734) e Plex Mono 19 vs 19,5**:
   métricas de fonte do FreeType inteiras (`m_fontMetrics.setLineSpacing(lroundf(...)+lroundf(...))`,
   `SimpleFontDataFreeType.cpp:134-156`). Depois do ajuste o resíduo vertical é ≤0,906px.
4. **Menlo ausente** (`canvas.menlo.const` 41 vs 45,15): no Linux a derivação de `Menlo` usa o fallback do fontconfig; no runner
   deu 23,75 (Δ métricas 0,5 vs Plex), mas não é garantido em outra distro (lacuna).

## Correção candidata (só shim, gate `linux`; macOS/win32 intactos)

`casca-real/pre-mono-shim.mjs`: `derivarAjustePreWebKitGtk(linhaComputada, linhaUsada, linhasTitulos)` (pura, exportada) dá:
`pre` com a linha computada da fiel (23,25px — o computado da fiel), `code` filho (box inline que forma as linhas) com
`linhaInteira = round(linhaUsada)` (24px; erro ≤0,5px/linha, usado sempre inteiro), `padding-top/bottom` deslocados por
`deltaPadding = linhaUsada − linhaInteira` (−0,25px, `calc(var(--space-5) ± delta)` → caixa 2×24+2×11,75=71,5px; em N linhas o
desvio é `(N−2)×(linhaInteira−linhaUsada)`), e títulos cujo arredondamento sobe o inteiro (h1 22,95→23, h2 21,6→22; 20,25 não
sobe). `lerLinhasTitulosFiel` sonda h1..h4 na folha fiel com o `<style>` do shim suspenso; o observador de
`data-reading-size`/`data-code-size` re-deriva tudo. Regra emitida em Linux (15px):
`.message pre,.message .codeblock pre{font-family:var(--font-mono);line-height:23.25px;padding-top:calc(var(--space-5) - 0.25px);padding-bottom:calc(var(--space-5) - 0.25px)}.message pre code{line-height:24px}.message h1{line-height:23px}.message h2{line-height:22px}.message [data-hl="kw"]{-webkit-text-stroke:0.5px currentColor}`

Diff essencial do app (`git show 5784676e -- summa-nativo/tauri/casca-real/pre-mono-shim.mjs`; sem `casca.html`/testes):
```
+export function derivarAjustePreWebKitGtk(linhaComputadaPx, linhaUsadaPx, linhasTitulos) {
+  const linhaInteiraPx = Math.round(usada);
+  const deltaPaddingPx = arredondar4(usada - linhaInteiraPx);
+  for (const [nome, seletor] of [['h1','.message h1'],['h2','.message h2'],['h3','.message h3'],['h4','.message h4']]) {
+    if (Math.round(valorTitulo) !== Math.floor(valorTitulo)) titulos.push({seletor, linhaPx: Math.round(valorTitulo)});
+  }
+  return {linhaComputadaPx: arredondar4(computada), linhaInteiraPx, deltaPaddingPx, titulos};
+}
-async function derivarLinhaPreDoDocumento(documento) { ... return derivarLinhaPre(...); }
+async function derivarLinhaPreDoDocumento(documento, plataforma) {
+  const linhaUsadaPx = derivarLinhaPre(linhaComputadaPx, metricas.menlo, metricas.plex);
+  if (plataforma !== 'linux') return {linhaUsadaPx};
+  const linhasTitulos = suspenderEstiloShimPre(documento, () => lerLinhasTitulosFiel(documento));
+  return {linhaUsadaPx, linhaComputadaPx, linhasTitulos};
+}
 function montarRegrasPreMono(plataforma, derivacao) {
+  if (plataforma !== 'linux') return `.message pre,...{...line-height:${derivacao.linhaUsadaPx}px}` + kw; // darwin idêntico
+  const ajuste = derivarAjustePreWebKitGtk(derivacao.linhaComputadaPx, derivacao.linhaUsadaPx, derivacao.linhasTitulos);
+  return `.message pre,...{...line-height:${ajuste.linhaComputadaPx}px${padding}}` + `.message pre code{line-height:${ajuste.linhaInteiraPx}px}` + titulos + kw;
+}
```
`tests/casca-tutor-pre-mono.test.mjs` (+94): 2 testes novos Linux (ajuste puro 15/16px, erros nomeados, regra emitida, darwin
byte-idêntico, troca de degrau relê títulos com o shim suspenso) + fake h1..h4 + asserts do bloco gerado. `casca.html` gerado 2×
(`gerar-shim-casca`: 1ª `CSP sha256-n5Nv... -> sha256-vCzv/XiWe4NZf1zQP6vJVvaT0X9JVykBFmVm/u3S9l4=`, 2ª `shim inalterado`).

## Vermelho → verde

- Vermelho (base `c0b4dfdb`, antes do shim): `node --test tests/casca-tutor-pre-mono.test.mjs` → 8 pass / 3 fail: os 2 testes
  Linux falham (`função de ajuste Linux exportada`: `undefined`; `boot Linux em 15px`: regra sai `...line-height:23.75px}`) e o
  teste do bloco gerado (`bloco gerado embute o ajuste do WebKitGTK/Linux`).
- Verde: 11/11 no arquivo; `npm run check` 684 arquivos + guarda-sementes ok; `npm test` 2046 testes (2043 pass / 0 fail / 3
  skip); `npm run verify:fidelidade` 673 arquivos; `npm run test:tear` 200/200; `git diff --check` limpo.

## Citações

- fiel 1.5.3: `desk/src/tutor/tutor-chat.css:214-218` (`.message pre{line-height:1.55}`, `code` Plex Mono), `:201`
  (`h1..h4{line-height:1.35}`), `:203-206` (h1/h2/h3/h4); medição fiel `capturas-pre-linha-derivada/medicao-fiel-*.json`
  (pre lineHeight 23.25px, rect 71.5, codePre 23.25, padding 12).
- WebKitGTK: bugs 261463/225695 (floor de line-height); `SimpleFontDataFreeType.cpp:60,186` (hint metrics ON; largura/lineSpacing
  inteiros), `TextShaperHarfBuzz.cpp` (avanços por `cairo_scaled_font_glyph_extents`), `FontPlatformDataFreeType.cpp:67-109,120`
  (`TextRenderingMode::AutoTextRendering` fixo; hint style do fontconfig).
- shim: `pre-mono-shim.mjs` `derivarLinhaPre` (77), `derivarAjustePreWebKitGtk`, `lerLinhasTitulosFiel`, `montarRegrasPreMono`,
  `aplicarCorrecoesPreMonoWebKit` (470); `shim-boot.mjs:5415` chama com `plataformaAtual()`.

## O que a nova medição (mesmo dispatch 50489287546) deve mostrar

- resumo: `face600=true`, `check600=true`, `avancoConst=45`, **`linhaPre=23.25px`**, **`alturaPre=71.5`**, `linhasPre=2`.
- medição: `pre.rect` [813, 356.5, 364, 71.5]; `pre.lineHeight` 23.25px; `pre.padding` [12,12,11.75,11.75]; `codePre.lineHeight`
  24px (novo; fiel 23.25px é o computado), `codePre.rect` [825, 370.75, 270, 43]; `preTexto` y 370.75/394.75; blocos y: h2 1.5/h22,
  p1 29.5, p2 116.5, p3 168.5, ul 207.5, p8 294.5, inline code 296.5, codeblock 326.5, pre 356.5.
- `analise-katex-codigo`: KaTeX 7/7 texto/quebras iguais, Δcaixa máx **[6,1,1,1]** (antes [6,2,1,1]; y/w/h ≤1, x 2/4/6 de motor);
  inline 2/2 **[2,0,0,1]** (antes [2,1,0,1]); pre 1/1 **[0,1,0,1]** (token [0,1,0,1]; antes caixa [0,2,0,2]/token [0,2,0,1]).
- pixels: borda superior do `.codeblock` em yDevice 717/718 igual à fiel (pintada em 326,5 CSS, como o Blink); `foraDeGlifo` deve
  cair de 1468/tema para ~10–16 px fracos de canto (0 fortes); tinta/stroke inalterados (759,4/4,581 vs fiel 757/4,369).
- Riscos de previsão (±0,5px): a âncora do scroll do WebKitGTK é inteira e a altura do conteúdo tem 0,5px fracionário (padding
  11,75) — se o `scrollTop` fechar em outro meio-pixel o conjunto anda ±0,5px (ainda ≤1px).

## Riscos e lacunas

- Não verificável sem dispatch Linux: a verificação é a nova medição no mesmo dispatch após OK/merge do workflow
  (`t3/tutor-linux-workflow`, `e9c11639`); se o WebKitGTK não pisar/arredondar como medido, o dispatch mostra e o ponto de
  parada é este.
- `linhaUsada` no Linux vem da derivação que mede "Menlo" no canvas; Menlo não existe e o canvas cai no fallback do fontconfig
  (deu 23,75 no runner; outra distro pode mudar o delta e, com ele, linhaInteira/padding — alvo 24/71,5 assume o fallback do CI).
- `<pre>` sem `<code>` filho (não existe no markdown do tutor) seguiria na linha pisada 23px; `.message pre code` cobre o
  renderer real.
- WebKitGTK futuro com subpixel inline layout (WebKit ToT 2026) deixaria de pisar e a regra Linux ficaria +0,5px alta; aposentar
  (ou detectar capacidade) quando o CI atualizar.
- `codePre.lineHeight`/`constSpan.lineHeight` computados viram 24px (fiel 23.25px): campos da medição, não critério; caixas e
  linha usada batem.
- x do KaTeX/inline segue 2/4/6px (hint metrics Cairo/FreeType): sem decisão do Duet (aceitar motor ou fatia app/Rust) o critério
  `Δcaixa ≤1px` não fecha em x; y/w/h fecham.
- `PARIDADE.md`/`ESTADO.md` intocados (`[~]`); `#check`/`.code-lang` intocados (outra fatia).
