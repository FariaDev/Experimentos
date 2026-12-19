# RESULTADO — Livros: placeholder do arXiv (livros-placeholder-arxiv)
Branch `t3/livros-placeholder-arxiv` (base `09bfefcf`); commits
`5a1a33a8b97f7ea3cfce8069e313230ebcf939f0` (shim+testes) e
`c7f273a2743914d61a16c0136e8fb5589a940c36` (casca.html). CI run
`50427373851` em `headSha` `c7f273a2…`: success nos 3 SOs (sem
instaladores, sem Mac suite).

## Causa medida (padding de UA, não avanço de glifo)
- 1.5.3: `desk/src/livros-estante.mjs:158-161` (`.livros-arxiv`,
  `input#livros-arxiv-link`, `placeholder=t('livros.arxiv.exemplo')`);
  texto em `desk/src/locales/pt-BR.json:2846` (`Link ou número, como
  1706.03762`); `desk/src/livros-estante.css:53-57` só tem
  `font-size:var(--fs-sm)` na form e `flex:1;min-width:0` no input — sem
  padding/fonte/letter-spacing; valem os UA. Base fiel: `desk/style.css:136`
  (`--fs-sm:12px`), `:178` (body `font-family:var(--font-sans)`), `:242`
  (`button,input,textarea,select{font:inherit;color:inherit}`); fonte em
  `desk/src/fonts.css:9` (@font-face IBM Plex Sans Regular woff2). Porte:
  cópias byte a byte (`verify:fidelidade` 673).
- Despejo 1100×700 (`capturas-aba-livros/{fiel,porte}-*.json`): caixa
  [562,397,198,30] × [562,398,198,29], border 2px inset, IBM Plex Sans
  12px peso 400, `::placeholder` rgb(117) iguais; sem `font-feature-settings`
  /`font-synthesis`/kerning próprio. Nenhum estilo do shim alarga o campo:
  o antigo `.livros-arxiv input{padding-left:4px;letter-spacing:-0.25px}`
  só o comprimia.
- Fotos 2200×1400 (`capturas/153-b7-livros-*`, `casca-b7-livros-*`,
  `par-livros-claro.png`) + hb-shape `--font-size=1200` no
  IBMPlexSans-Regular.woff2 (kern/liga): avanço 189,75px, tinta 187,83px.
  Caixa 198 − 2×border 2 = 194: Chromium fiel (padding 2px/lado) → conteúdo
  190 ≥ 189,75 (tinta 5,12..192,95; medido 5,0..192,5); WebKit (padding
  6px/lado) → conteúdo 182 e borda de conteúdo em 190: o '2' (191,38..196,95)
  fica fora e o '6' ainda cabe (189,75) — recorte "1706.0376".
- "Avanço 2,5% maior no WebKit" não se confirma: com `letter-spacing:-0.25px`
  a tinta medida é 180,5px × 180,33px previstos (mesmo avanço; 30 gaps).
  As fotos `casca-b7-livros-*` (`a85d5f23`, 13/12 11:39) são pré-override
  (`9f11bea9`, 17:24).

## Correção (só no shim; `casca-real/src` intocado)
- `casca-real/shim-boot.mjs` (`aplicarEstiloPlaceholderArxiv`):
  `.livros-arxiv input{padding-left:2px;padding-right:2px}` — devolve o
  padding do Chromium fiel; sai o `letter-spacing:-0.25px` (comprimia a
  tinta 7,5px, deslocava 2px à direita e comprimiria no WebView2/Linux,
  onde não há compensação). Texto/caixa/fonte/cores/line-height intocados.
- `casca.html` gerado 2×: 1ª CSP `sha256-ZAbefvc4…` → `sha256-fhjFpPxyubV69iKLk/8J64vGhRT/7ZKZQzeEdtFO4Qc=`, 2ª `shim inalterado`.
- Testes: novo `tests/casca-livros-arxiv-metrica.test.mjs` (geometria
  determinística) e `tests/casca-livros-arxiv.test.mjs` ajustado à regra
  nova (recusa o atalho antigo; sem afrouxar).

## Vermelho → verde
Vermelho antes (`node --test tests/casca-livros-arxiv-metrica.test.mjs`):
2 falhas — `override não comprime o texto com letter-spacing` (actual
'-0.25px', expected undefined) e `só padding horizontal na regra do campo
arXiv` (actual ['letter-spacing','padding-left'], expected
['padding-left','padding-right']); o teste da causa sem override já passa.
Verde depois (alvos): metrica, livros-arxiv, regenerar-indice, estudo,
altura-linha, tutor-bolhas: 65/65.

## Gates
- `git diff --check` exit 0; `npm run check`: sintaxe ok em 625 arquivos, guarda-sementes ok (57 allowlist; 149 declarações).
- `npm test`: tests 1891, suites 9, pass 1888, fail 0, skipped 3.
- `npm run verify:fidelidade` 673 arquivos; `npm run test:tear` 200/200 passed (2400 steps).
- CI run `50427373851` em `c7f273a2…`: todos os jobs `success` (`checagem rápida`/`testes` nos
  3 SOs, `dois monitores Linux`, `notificacao Linux`). Sem Rust tocado; sem app/captura; `casca-real/src` intocado.

## Lacunas / recaptura (orquestradora)
- Folga de avanço igual à fiel (190 − 189,75 = 0,25px; tinta do '2' acaba em 192,95 × borda de
  conteúdo 194, ~1px): confirmar o '2' inteiro nos dois temas (tinta ~188px, margens ~5/5 CSS, sem
  o deslocamento de 2px antigo) e atualizar `capturas/casca-b7-livros-*` (hoje pré-correção).
- Padding vertical e resíduo `dy=1/dh=1` (fiel 30 × porte 29) intocados.
- Duet decide se a regra nova aposenta a aprovada em 13/12 (run 82); o item
  Livros segue `[~]`.

## Diff do app (sem `casca.html`)
```diff
diff --git a/summa-nativo/tauri/casca-real/shim-boot.mjs b/summa-nativo/tauri/casca-real/shim-boot.mjs
index 0f2fcda8..a24a244c 100644
--- a/summa-nativo/tauri/casca-real/shim-boot.mjs
+++ b/summa-nativo/tauri/casca-real/shim-boot.mjs
@@ -1903,19 +1903,32 @@ async function reaplicarGlobalConferir() {
     registrarChamada('conferirGlobalReaplicar', `falha ao reaplicar o atalho salvo: ${erro}`));
 }
 
-/** Override de métrica do placeholder do arXiv (fatia Livros,
- *  13/12): medido nas fotos B.7, a string ocupa ~197px CSS no
- *  WebKit contra ~192,5px no Chromium (mesma IBM Plex Sans 12px) e
- *  o padding-left de UA é ~3px maior — o último dígito cortava
- *  nos dois temas. Só no shim; o CSS da fiel fica intocado. */
+/** Override de geometria do campo arXiv (fatia Livros, 13/12; causa
+ *  medida em 18/12 pela fatia livros-placeholder-arxiv): o CSS fiel não
+ *  tem padding/fonte para `.livros-arxiv input` (`livros-estante.css:
+ *  53-57`; `style.css:242` só `font:inherit`), então valem os UA dos
+ *  motores. Medido nas fotos B.7 e no despejo estrutural 1100×700:
+ *  mesma caixa de 198px CSS e mesmo border de 2px nos dois lados, mas
+ *  o padding horizontal do UA do WebKit é 6px por lado contra 2px do
+ *  Chromium — o conteúdo cai de 190px para 182px e a string "Link ou
+ *  número, como 1706.03762" (avanço moldado 189,75px em IBM Plex Sans
+ *  12px; tinta 187,83px) tem o '2' final cortado na borda de conteúdo
+ *  (190px a partir da esquerda externa). Não é avanço de glifo: o
+ *  WebKit molda com o mesmo avanço (com `letter-spacing:-0.25px` a
+ *  tinta mede 180,5px; prevista 180,33px). O override devolve o
+ *  padding horizontal do Chromium fiel (2px por lado), sem mexer em
+ *  texto, caixa, fonte nem letter-spacing — o `-0.25px` anterior
+ *  comprimia a tinta 7,5px e deslocava o texto 2px à direita (também
+ *  nos WebViews Chromium, onde não há compensação a fazer). Só no
+ *  shim; o CSS da fiel fica intocado. */
 function aplicarEstiloPlaceholderArxiv() {
   if (typeof document === 'undefined' || !document.head) return;
   if (document.getElementById('shim-livros-arxiv')) return;
   const estilo = document.createElement('style');
   estilo.id = 'shim-livros-arxiv';
-  estilo.textContent = '.livros-arxiv input{padding-left:4px;letter-spacing:-0.25px}';
+  estilo.textContent = '.livros-arxiv input{padding-left:2px;padding-right:2px}';
   document.head.appendChild(estilo);
-  registrarReal('livrosPlaceholderArxiv', 'override padding/letter-spacing do campo arXiv aplicado');
+  registrarReal('livrosPlaceholderArxiv', 'override de padding do campo arXiv aplicado (2px por lado, UA do Chromium fiel)');
 }
 
 /** Cor padrão do placeholder dos campos (varredura estrutural,
```
