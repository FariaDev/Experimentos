# RESULTADO — KaTeX/código e bloco `pre` da mesa do tutor (fatia tutor-pre-mono)

16/12/2026. Item 3 da PARIDADE (segue `[~]`, aguarda Duet). Branch
`t3/tutor-pre-mono`, base `57915933` (fase-1 atual). Sem push. `casca-real/src`
intocado (`verify:fidelidade` 673/673).

## Veredito em uma linha

As três causas de produto do residual foram medidas no par travado e
corrigidas só no shim: (1) `font-weight:600` do `const` caía em negrito
sintético no WebKit e alargava o avanço 45→47,083px — declarada a face 600
com a IBM Plex Mono Medium da fiel (avanço 45px); (2) o `pre` usado na fiel
tem linha de 23,75px (caixa 71,5px) e no WebKit 23,682px com o `monospace`
padrão (Courier New) — fixada a família Plex Mono e `line-height:23.75px`
(caixa 71,5px, posição a 0,008px da fiel); (3) a linha com KaTeX inline
cresce 0,2734px na fiel (base misto KaTeX_Main×KaTeX_Math de 23,2734px) e
não crescia no WebKit — `padding-bottom:0.296875px` no `.katex-base` inline
devolve o excedente; o bloco display do `lim` (37,5078px fiel × 37,6094px
WebKit) foi ajustado pelo medido `0.1015625px`. **Visíveis: 0 CAIXA/ESTILO
fora de glifo e 0 CAIXA de código/pre nos dois temas**; o residual estrutural
é 71/71 (70 linhas da subárvore MathML oculta + 1 `oklab` de serialização) e o
pixel diff do markdown visível caiu 5120→3760 (claro) e 5003→3571 (escuro),
com **pixels fortes fora de glifo = 0**; restam 6/9 pixels de antialias fraco
(contraste ≤35) nos 4 cantos arredondados do `.codeblock` (lacuna de
rasterização de canto, raio 4px igual). Não decido aceite de diferença.

## Método

- Par travado existente da mesa (`scripts/capturar-153-tutormesa.mjs` para a
  fiel 1.5.3 somente-leitura e `scripts/provar-tauri-tutormesa.mjs` para o
  porte; semente sintética pt-BR "Estudo (B.1)", `started`
  1797346800000, bounds 1190×763, turno real pelo composer, `TUTORMESA_TRAVADO=1`,
  `mesacorrecao`, tema claro e escuro, isolamento por
  `scripts/isolamento-captura.mjs`). A fiel foi lida de
  `f1-ref153-base/ref153` por um espelho próprio em cache
  (`casca-tutor-pre-mono-prova/fiel153`, só links para o original e o
  `Electron.app` copiado para o disco interno — o volume externo estava
  lento e o Electron levava >45 s para anunciar o CDP). O porte rodou de
  `.app` próprio copiado do build (`SummaTauriFix2.app`, nunca
  `/Applications`). `MEDICAO_SAIDA` grava a medição nova nos dois harnesses
  (fiel via CDP; porte pela sonda no `ggb-kept/sonda-pre-mono.kept.json`).
- A medição (`medirPreMono`, entre `INICIO/FIM-MEDICAO-PRE-MONO` no shim,
  extraída por `scripts/estrutural.mjs#extrairFonteMedicaoPreMono`) lê
  `document.fonts`, canvas/DOM de largura e altura das fontes, retângulos
  fracionários de `pre`/`code`, linha usada (topos de `Range`), folhas e
  estrutura do `.katex-html`. PNGs e despejos por tema em
  `capturas-tutor-pre-mono/{antes,depois}/`.
- Análise reprodutível: `node scripts/analisar-tutor-pre-mono.mjs --dir
  capturas-tutor-pre-mono/antes|depois [--json]` (saídas em `analise.txt` e
  `analise.json` de cada pasta; `mesa-*-escopo/cheio.txt` por
  `estrutural-comparar.mjs`).
- Correção de coordenada do PNG: a janela de 763px tem viewport de 731px
  (`body` do despejo) e a barra de título ocupa 32px CSS; a região do
  markdown visível em coordenadas do DOM é x 812..1178, y 84..432 (até o fim
  do bloco de código, antes da hora/ações em y≈440) e é lida no PNG somando
  32px CSS (device 168..928). A região antiga y 84..429 cortava metade do
  `pre`; a nova inclui as bordas superior e inferior do `.codeblock`.

## Medições (fiel × porte antes × porte depois; idênticas nos dois temas)

| Medida (DOM, px CSS) | Fiel | Porte antes | Porte depois |
| --- | --- | --- | --- |
| Fontes carregadas (`document.fonts`) | Plex Sans 400/500/600, Plex Mono 400/500, KaTeX_Main 400, KaTeX_Math 400 itálico | as mesmas (sem Plex Mono 600) | as mesmas + Plex Mono 600 |
| Mono resolvida (canvas/DOM; `Menlo` 45,154; `monospace` WebKit 45,007, subida 8,859) | Plex Mono 45,000 | Plex Mono 45,000; `const` 600 = **47,083** (sem síntese: 45) | Plex Mono 45,000; `const` 600 = **45,000** (face 600 carregada) |
| KaTeX fontes carregadas / canvas | Main 400 + Math 400 itálico; `lim` 25,210; `x` 10,382 | Main 400 + Math 400 itálico; `lim` 25,210; `x` 10,382 | as mesmas; `lim` 25,210; `x` 10,382 |
| `pre` caixa `[x,y,w,h]` | `[813, 356,6484, 364, 71,5]` | `[813, 356,2031, 364, 71,3594]` | `[813, 356,6563, 364, 71,5]` |
| `pre` `font-family` / `font-size` | `monospace` (padrão Chromium = Menlo) / 15px | `monospace` (padrão WebKit = Courier New) / 15px | `IBM Plex Mono, …` / 15px |
| `pre` line-height computado / **usado** (passo das linhas) | 23,25px / **23,75px** (topos 370,148 → 393,898) | 23,25px / **23,682px** (370,078 → 393,760) | 23,75px / **23,75px** (370,781 → 394,531) |
| `pre` padding / borda / margem | 12 / 0 / 0 | 12 / 0 / 0 | 12 / 0 / 0 |
| `pre > code` caixa | `[825, 370,1484, 270, 43,25]` | `[825, 370,0782, 272,0834, 43,1819]` | `[825, 370,7813, 270, 43,2498]` |
| `code` inline `quadrado(2)` / `4` | 99×19,5 / 9×19,5 | 99×19,4998 / 9×19,4998 | 99×19,4998 / 9×19,4998 |
| token `const` (`font-weight:600`) | `[825, 370,1484, 45, 19,5]` | `[825, 370,0782, 47,0833, 19,4998]` | `[825, 370,7813, 45, 19,4998]` |
| KaTeX `katex-base` misto inline | altura 23,2734 | 22,9453 (não excede a linha) | 23,25 (linha cresce 24→24,2813; fiel 24,2734) |
| `p` 1ª altura / `li` 1ª altura / `ul` altura | 72,2734 / 24,2734 / 72,2734 | 72 / 24 / 72 | 72,2813 / 24,2813 / 72,2813 |
| `p` display `lim` y/altura | `[115,8672, 37,5078]` (`katex` root 29,5078) | `[115,5938, 37,6094]` (`29,6094`) | `[115,875, 37,5]` (`29,6094`) |
| `p` "Em código…" y; `.codeblock` y/altura | 294,6484; `[326,6484, 102,5]` | 294,2031; `[326,2031, 102,3594]` | 294,6563; `[326,6563, 102,5]` |
| KaTeX visível `katex` #0 root | `[888,297, 29,594, 77,203, 21,5]` | `[888,290, 29,829, 77,188, 21,326]` | igual ao antes (`21,326`, Δ0,174 de altura, Δ0,015 largura; caixa dentro de 1px) |
| KaTeX folhas (largura×altura) `f`/`x`/`lim` | 8,898×17 / 10,383×17 / 25,211×21,5 | 8,893×16,97 / 10,382×16,97 / 25,210×21,326 | idem antes (larguras iguais; altura 0,17 menor por métrica de fonte do WebKit) |
| `htmlEstrutura` KaTeX: base misto e strut | base 23,2734; strut 18,148 (1em, va −0,25em) | — | base 23,25; mesmos deslocamentos (`vertical-align`) |

## Causas → correções (só no shim; `casca-real/src` intocado)

1. **Token `const` 45→47,083px (6 CAIXA de código/pre)**: `fonts.css` da
   fiel declara IBM Plex Mono 400 Regular e 500 Medium; `[data-hl=kw]` pede
   600. No Chromium da fiel o 600 usa a Medium com negrito sintético sem
   alargar o avanço (45px); no WebKit o negrito sintético alarga
   47,083px (sonda 600 sem síntese = 45px). Correção:
   `aplicarFonteMonoPeso600` (`casca-real/shim-boot.mjs:1916`) acha a regra
   `@font-face` 500 do Plex Mono nas folhas, absolutiza o `src` contra a URL
   da folha (`absolutizarUrlsFonte`, `casca-real/apoio-shim.mjs:28`) e
   declara uma face `font-weight:600` com a mesma Medium num `<style
   id="shim-fonte-mono-600">`; `document.fonts` passa a carregar
   `IBM Plex Mono|600` e `const` mede 45px. Sem `letter-spacing` mágico.
2. **`pre`/código (borda e caixa 1px acima/menor, linha 23,682px)**: o
   `pre` da fiel não declara `font-family` (usa o `monospace` padrão do
   Chromium = Menlo) e tem filho `code` com Plex Mono; o strut Menlo + a
   caixa da Plex Mono dão linha **usada** 23,75px (2 linhas = 47,5px, caixa
   71,5px). No WebKit o `monospace` padrão é Courier New (canvas 45,007,
   subida 8,859 contra Menlo 45,154/10,531) e a linha usada é 23,682px
   (caixa 71,359px; o `pre` e tudo abaixo deslocava −0,445px acumulado).
   Correção: `aplicarEstiloPreMono` (`casca-real/shim-boot.mjs:1963`) fixa
   `.message pre,.message .codeblock pre{font-family:var(--font-mono);
   line-height:23.75px}`. Caixa do `pre` 71,5px igual à fiel; o texto do
   código fica 0,63px abaixo do da fiel (metade do leading 2,125×1,5), só
   deslocamento de glifo; bordas e fundo alinham em subpixel (y 356,656 ×
   356,648).
3. **KaTeX inline (crescimento de linha de 0,2734px que empurrava p/ul/pre)**:
   na fiel o `.katex-base` inline-block misto (KaTeX_Main + KaTeX_Math)
   mede 23,2734px (excede a linha de 24px para 24,2734px e desce o fluxo
   seguinte); no WebKit mede 22,9453px e não excede. `padding-bottom:
   0.296875px` só em `.message .katex-html .katex-base` (display zerado)
   devolve o excedente nos bases mistos; bases de uma fonte ficam com
   1,2px de folga e não crescem (medido: p1 72,2813 × 72,2734; li1 24,2813
   × 24,2734; ul 72,2813 × 72,2734 — Δ0,008px). O `p` do `lim` display
   media 37,6094px no WebKit contra 37,5078px na fiel (métrica de fonte do
   WebKit no strut/vlist); `padding-bottom:calc(var(--space-1) -
   0.1015625px)` no `.message .katex-display` deixa a caixa em 37,5px
   (Δ0,008px).
4. **Instrumentação e prova**: sonda `medirPreMono` no shim (`INICIO/FIM-
   MEDICAO-PRE-MONO`, `casca-real/shim-boot.mjs:5749`) e
   `gravarMetricasPreMono` (`:6147`, chamada em `sondarProvaMesaCorrecao`),
   `MEDICAO_SAIDA` nos dois harnesses (`scripts/capturar-153-tutormesa.mjs`,
   `scripts/provar-tauri-tutormesa.mjs`), extração
   `extrairFonteMedicaoPreMono` (`scripts/estrutural.mjs:40`), analisador
   `scripts/analisar-tutor-pre-mono.mjs`, teste
   `tests/casca-tutor-pre-mono.test.mjs`. `casca.html` regenerado pelo
   gerador (hash abaixo).

## Estrutural antes × depois (escopo da mesa; contagens de `analise.txt`)

| Par | Antes | Depois | O que saiu |
| --- | --- | --- | --- |
| claro | 78 falhas: CAIXA 30 (KaTeX 24 + código 6), ESTILO 48 (display 41 + font-size 6 + oklab 1) | **71**: CAIXA 23 (todas MathML oculto), ESTILO 48 (display 41 + font-size 6 + oklab 1) | 6 CAIXA de código/pre + 1 CAIXA MathML |
| escuro | 79 falhas: idem + 1 ATTR transitório (`title` do botão "Vai junto") | **71**: idem claro | idem + ATTR |
| janela cheia | 102 claro / 103 escuro | **95 / 95** | −7 / −8 |

Decomposição depois (igual nos dois temas): **visíveis 1** — `oklab` do
fundo do botão (fiel `oklab(0.309184 …)` × porte `oklab(0.309186 0 0 / 0.11)`,
serialização de cor); **MathML oculto 70** — 23 CAIXA + 41 `display:
fiel=block math|math × porte=block|inline` + 6 `font-size: fiel=12.8865px ×
porte=12.705px` dentro de `.katex-mathml` (recorte `width:1px;height:1px;
overflow:hidden;clip-path:inset(50%)`, invisível; o `<math>` do KaTeX em
WebKit não tem o mesmo layout MathML do Chromium). O ATTR do escuro antes
era estado de hover da captura (não reproduziu no depois nem no claro).

## Pixel diff (markdown visível DOM y 84..432; DPR 2; threshold 0.1, AA fora)

| Tema | Antes total | Antes perto de glifo / fora | Depois total | Depois perto / fora |
| --- | --- | --- | --- | --- |
| claro | 5120 | 3672 / **1448** (linha topo 716 px + linha base 724 px + cantos) | 3760 | 3754 / **6** (cantos) |
| escuro | 5003 | 3553 / **1450** (716 + 724 + cantos) | 3571 | 3562 / **9** (cantos) |

Os 6 (claro) / 9 (escuro) pixels fora da vizinhança de 2 px de tinta de glifo
depois estão todos nos 4 cantos arredondados (raio 4px) da borda do
`.codeblock` (3 topo + 3 base no claro; 4 topo + 5 base no escuro), com
contraste 31–35 contra o fundo (ex.: claro fiel 224 × porte 254/255; escuro
fiel 57 × porte 22/23) — são antialias fraco (abaixo do limiar de tinta
forte 80) da curvatura de canto, que WebKit e Blink rasterizam diferente
apesar do mesmo `border-radius:4px` computado; **nenhum pixel forte fora de
glifo**. Bancos de linha do topo/base do `pre`/`.codeblock` que antes
divergiam (716/724 px por linha) sumiram: `pre` e `.codeblock` agora têm
caixas e bordas na mesma posição subpixel (Δ0,008px).

## Vermelho → verde

`tests/casca-tutor-pre-mono.test.mjs` (6 testes) na árvore base (`HEAD`,
sem o shim/medição): **1 verde, 5 vermelhos** — `TypeError:
absolutizarUrlsFonte is not a function`, `extrairFonteMedicaoPreMono is not a
function` e 3 asserts de fiação/regras (`função da face 600 definida`,
`função do override definida`, `bloco embutido tem a face 600`) — saída em
`capturas-tutor-pre-mono/saida-vermelha-testes.txt`. Na árvore da fatia:
**6/6 verdes** (`capturas-tutor-pre-mono/saida-verde-testes.txt`).

## Gates reais

- Fatia + adjacentes (23 arquivos): **137/137** (inclui `casca-tutor-pre-mono`,
  `casca-tutor-mesa-correcao`, `casca-tutor*`, `casca-estrutural`,
  `casca-altura-linha`, `casca-materias-2px`, `casca-mesa-b11`,
  `tear-tutor`, guardas de whitelist `casca-b11-*` e `casca-shim*`).
- Extras: **41/41** (`casca-r12-followup`, `-xournal`, `casca-conferir`,
  `casca-b10`).
- `npm run check`: `check: sintaxe ok em 358 arquivos.`
- `npm run verify:fidelidade`: `verify:fidelidade: ok — 673 arquivos
  conferem com desk/src v1.5.3 (nenhum byte divergiu).`
- `casca.html` sha256 (3×):
  `ad9203d1c64854915a800e952e20cfde103eab1922c3d6bbd380cd9cc48d4e0a`
- Análise antes/depois: `node scripts/analisar-tutor-pre-mono.mjs --dir
  capturas-tutor-pre-mono/antes|depois` (tabelas acima; `analise.txt/json`
  em cada pasta).

## Bloqueio de ambiente resolvido (fora do commit)

O `node_modules` clonado da worktree vizinha `tutor-mesa-correcao` trouxe um
link ignorado `node_modules/node_modules -> .../notificacoes-instalador-win/.../node_modules`;
o Vite/Rolldown resolvia `@codemirror/state`/`view`/`commands` duas vezes
(`casca` e `node_modules/node_modules`), o bundle duplicava ~200 KB e o
`SummaComposer` não subia (`Unrecognized extension value …
multiple instances of @codemirror/state are loaded`; sonda enviava sem
efeito, despejo saía com 144 linhas). Removido o link no `node_modules`
desta worktree (ignorado, sem mudança de fonte); bundle caiu 636→438 KB e o
turno real passou a renderizar 318/320 linhas como na fiel. Registro porque
qualquer recaptura nesta base precisa do mesmo cuidado.

## Lacunas (honestas; não decido aceite)

- Subárvore MathML oculta do KaTeX: 70 linhas por tema (23 CAIXA + 41
  display + 6 font-size) dentro de `.katex-mathml` recortado/invisível.
  Mesmo caso da decisão de motor anterior; não mascarado (mascarar CSS
  mudaria o DOM/estilos e o comparador marcaria FALTA). Proposta ao Duet:
  manter como decisão de motor ou excluir subárvore com `clip-path`/1×1
  oculta do despejo estrutural (fora desta fatia).
- 6 px (claro) / 9 px (escuro) de antialias fraco nos cantos arredondados
  do `.codeblock` (borda 1px, raio 4px; contraste ≤35): rasterização de
  canto WebKit×Blink; boxes e raio computados iguais; pixels fortes fora de
  glifo = 0. Trocar o raio no shim quebraria a paridade de estilo; fica
  registrado como lacuna de rasterização.
- `oklab` do fundo do botão do composer: diferença de serialização de ponto
  flutuante (fiel `0.309184 0.000014…` × porte `0.309186 0 0`), mesma cor
  visual; fora do escopo.
- O token `const` depois usa a face Medium real (600 declarado), sem o
  negrito sintético que o WebKit aplicava; o desenho de glifo segue mais
  leve que o sintético da fiel, mas avanços/caixas são os mesmos (45px) —
  diferença confinada à tinta do glifo.
- Medições do fiel em `antes/` foram recapturadas com a sonda nova (mesmos
  valores; fiel não carrega shim).

## Hash, disco e limpeza

- Commit de implementação: `053542d7360c54ce07322dfaaa0f18b8ea756bcd`
  (este RESULTADO entra no commit de documentação seguinte).
- `df -k /` ao fim: 32.773.232 KiB livres (30% usado).
- Processos próprios (fiel/porte/build) encerrados; bases próprias e
  espelhos de cache removidos após as capturas.
