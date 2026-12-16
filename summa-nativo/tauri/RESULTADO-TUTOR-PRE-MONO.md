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

## Rodada 2 (16/12/2026) — revisão da orquestradora

Revisão `orq5/revisao-tutor-pre-mono.md` sobre o HEAD `f948ac3`. Branch
`t3/tutor-pre-mono`; sem push; `casca-real/src` intocado
(`verify:fidelidade` 673/673). Esta seção mede e entrega a prova pedida;
não decido aceite de diferença.

### 1. Gate por motor (achado 1)

- Novo módulo `casca-real/pre-mono-shim.mjs` (embutido pelo gerador
  depois de `apoio-shim.mjs`): `plataformaUsaCorrecoesWebKit(plataforma)`
  devolve `true` em `darwin`/`linux` e `false` em `win32` (recusa
  plataforma vazia nomeadamente);
  `aplicarCorrecoesPreMonoWebKit(documento, plataforma, registrarReal)`
  retorna antes de tocar no DOM em `win32` e só então aplica
  `aplicarFonteMonoPeso600` + `aplicarEstiloPreMono`.
- O shim chama
  `aplicarCorrecoesPreMonoWebKit(..., plataformaAtual(), registrarReal)`
  no boot (mesma fonte de `resolverPlataforma`: `casca_config().platform`
  com fallback `navigator.platform`), depois de `lerConfigCasca()`.
  Nenhum `<style>` dos dois overrides é inserido em `win32`; em
  `darwin`/`linux` entram `shim-fonte-mono-600` e `shim-pre-mono`.
- Teste comportamental em `tests/casca-tutor-pre-mono.test.mjs`: documento
  falso com `CSSFontFaceRule` falsa e `styleSheets`; prova 0 `<style>` e 0
  eventos em `win32` (inclusive via `resolverPlataforma('windows', ...)`),
  2 `<style>` idempotentes em `darwin` e `linux`, conteúdo da face 600
  (Medium absolutizada contra a folha) e regras emitidas. Saída vermelha
  contra `f948ac3`: 3/6 vermelhos (módulo ausente, regras e
  chamada no boot); verde: 6/6.

### 2. Traço do `const` (achado 2)

Método em `scripts/analisar-traco-pre-mono.mjs`: recorte de 104×51 px de
dispositivo em volta de `constSpan.rect` (DPR 2; +32 px CSS da barra de
título na foto da janela); área de tinta = soma da cobertura subpixel
projetada da cor do fundo para a cor da tinta (cores lidas do recorte);
largura média do traço = 2 × distância chamfer média no esqueleto
Zhang-Suen da máscara de cobertura ≥ 0,5. Recortes ampliados 6× (nearest)
em `capturas-tutor-pre-mono/rodada2/traco/`, com `traco-{claro,escuro}.png`
na ordem **fiel | porte antes (`f948` base) | porte r1 (`depois`) | porte
rodada 2**. Números idênticos nos dois temas (claro / escuro):

| Fonte | Área de tinta px² | Máscara ≥0,5 px² | Esqueleto px | Largura média do traço px | Caixa da tinta | Avanço CSS |
| --- | --- | --- | --- | --- | --- | --- |
| Fiel 1.5.3 | 757,0 / 756,6 | 764 / 764 | 178 / 178 | **4,369 / 4,369** | [8,15,93,37] | 45,000 |
| Porte antes (`f948`) | 701,7 / 701,5 | 701 / 699 | 167 / 168 | 4,161 / 4,160 | [8,16,97,37] | 47,0833 |
| Porte r1 (face 600 sem síntese) | 545,5 / 545,2 | 539 / 539 | 184 / 184 | 3,250 / 3,250 | [8,15,93,35] | 45,000 |
| **Porte rodada 2** (`-webkit-text-stroke:0.5px`) | **758,2 / 757,7** | 768 / 769 | 173 / 173 | **4,400 / 4,405** | [8,15,93,36] | **45,000** |

O r1 confirmou o achado: a face 600 com a Medium tirou a síntese e devolveu
o avanço 45 px, mas o traço caiu para 3,250 px de dispositivo (área 545,5
contra 757 da fiel). A causa do número: `-webkit-text-stroke` é centrado no
contorno e expande a espessura em ~a própria largura CSS; a primeira sonda
com 0,3 px mediu 675,2 px² / 4,084 px (claro) e a inclinação medida em
WKWebView (≈402 px² por px CSS) levou a 0,5 px. O valor final fica a
+1,2 px² (+0,16%, claro) / +1,1 px² (+0,15%, escuro) de área e
+0,031/+0,036 px de dispositivo (+0,7%/+0,8%) de largura média, com o
mesmo avanço 45 px e a mesma caixa [8,15,93,36] (o último px de altura da
caixa de tinta é o antialias do topo/limiar; a largura e o topo batem).
Sem `letter-spacing` mágico; a regra é
`.message [data-hl="kw"]{-webkit-text-stroke:0.5px currentColor}` e só
entra no WebKit pelo gate do item 1. O porte final foi capturado
com o `.app` próprio copiado de
`target-tauri/release/bundle/macos/Summa.app`
(`casca-tutor-pre-mono-prova/SummaTauriPreMonoR2.app`), par travado da
mesma semente (`scripts/provar-tauri-tutormesa.mjs`, ISOs deletadas ao
sair; fiel de `capturas-tutor-pre-mono/rodada2/` conferida byte a byte
igual à do par travado de `depois/`); o estado r1 é o das capturas já
versionadas em `capturas-tutor-pre-mono/depois/` (HEAD `f948ac3`).

### 3. Paddings fracionários do KaTeX (achado 3)

Os dois paddings (`0.296875px` em `.katex-base` inline e
`calc(var(--space-1) - 0.1015625px)` em `.katex-display`) foram
**removidos** da rodada 2. A causa dos números: `0.296875 = 19/64 px` era
um chute empírico de unidade de layout para forçar o `.katex-base` misto
do WebKit (22,9453 px de altura, sem crescer a linha) a produzir o
excedente de linha da fiel (23,2734 px; o valor final com o padding dava
base 23,25 e p 72,2813 contra 72,2734); `0.1015625 = 13/128 px` é
exatamente a diferença medida `37,609375 − 37,5078125 px` da caixa do
`p` display do `lim`. Ambos são quanta de layout do motor, não regra de
produto; removidos, o residual medido no par final (idêntico nos dois
temas) é:

| Medida CSS | Fiel | Porte rodada 2 | Δ |
| --- | --- | --- | --- |
| `p` inline (1º) altura | 72,2734 | 72,0000 | −0,2734 |
| `li` 1º altura | 24,2734 | 24,0000 | −0,2734 |
| `ul` altura | 72,2734 | 72,0000 | −0,2734 |
| `p` display do `lim` altura | 37,5078 | 37,6094 | +0,1016 |
| `codeblock` / `pre` y | 326,6484 / 356,6484 | 326,2031 / 356,2031 | −0,4453 |
| `pre` altura / passo de linha | 71,5 / 23,75 | 71,5 / 23,75 | 0 |
| `codePre` / `const` y | 370,1484 | 370,3282 | +0,1798 |
| raízes KaTeX, máximo \|Δ(x,y,w,h)\| | — | — | 0,030 / 0,2734 / 0,0156 / 0,1737 |
| blocos DOM, máximo \|Δ(x,y,w,h)\| | — | — | 0,0115 / 0,4453 / 0 / 0,2734 |

Residual do KaTeX máximo **0,2734 px ≤ 1 px** e cascata máxima até o
código **0,4453 px ≤ 1 px** (o pedido dizia ≤ 2 px; fica abaixo de 1).
Prova do critério do Duet (16/12 09:13):

- **Mesma fonte resolvida**: `document.fonts` carrega nos dois motores as
  mesmas `KaTeX_Main|400|normal` e `KaTeX_Math|400|italic` (mais as faces
  Plex Mono; a face 600 do porte usa o mesmo woff2 Medium e o traço do
  item 2); larguras em canvas `katexMainLim` 25,210342 × 25,210350 CSS px e
  `katexMathX` 10,381790 × 10,381800 CSS px; largura máxima de folha KaTeX
  difere 0,0069 CSS px; `pre`/`code` usam a Plex Mono carregada (avanço 45
  px nos dois).
- **Mesmo texto e quebras**: `scripts/analisar-tutormesa-katex-codigo.mjs
  --dir capturas-tutor-pre-mono/rodada2` (saída em
  `rodada2/analise-katex-codigo.txt`): KaTeX 7/7 blocos, linhas
  `[1,1,1,1,1,1,1]` iguais, `textoIgual=true`, `maxDeltaCaixa=[0,1,0,1]`,
  `maxDeltaToken=[1,1,0,1]`; código inline 2/2, texto igual,
  `maxDeltaCaixa=[0,1,0,1]`, `maxDeltaToken=[0,1,0,1]`; `pre` 1/1,
  2 linhas iguais, texto igual, `maxDeltaCaixa=[0,0,0,1]`,
  `maxDeltaToken=[0,0,0,1]`.
- **Tinta no mesmo lugar / pixel diff** (`analise.txt` de `rodada2`,
  região do markdown visível x 812..1178, y 84..432 CSS, DPR 2, threshold
  0.1, AA fora): claro **3073** pixels diferentes (1623 perto de glifo /
  **1450 fora**), escuro **2974** (1524 / **1450 fora**); em ambos
  `forcaMaximaFora=31` (claro) / `35` (escuro), ou seja, **0 pixel forte
  (contraste >80) fora de glifo**. Os 1450 pixels fora são as linhas de
  borda do `.codeblock`: 716 px em `yDevice=716` (topo), 724 px em
  `yDevice=921` (base) e 10 px nos cantos/base (y917–920); a cascata de
  −0,4453 px arredonda a borda para o pixel de dispositivo vizinho
  (contraste máximo 31/35, abaixo do limiar de tinta forte). Comparado
  ao r1 (3760/3571 totais, 6/9 fora), o total caiu pelo traço do código e
  as linhas de borda de 716/724 px voltaram por causa da remoção dos
  paddings; **registro o trade-off honestamente para o Duet decidir**, sem
  esconder os 1450 px fracos de borda. Não acrescentei offset mágico para
  cancelar a cascata.

### 4. Strut do `pre` e correção pela família (achado 4)

O `pre` da fiel não declara família: o `monospace` padrão do Chromium no
macOS resolve para **Menlo** (canvas 45,1538; `monospace` 45,1538); o
`<code>` filho usa IBM Plex Mono (canvas 45,000), ambos com line-height
1,55 = 23,25 px computado, mas a linha **usada** mede **23,75 px** (caixa do
`pre` 71,5) porque o line box misto do Blink soma as métricas do strut
Menlo e da caixa Plex Mono. No WebKit o `monospace` padrão é **Courier
New** (canvas 45,0073, subida 8,859 contra Menlo 10,531): o `pre` media
71,359 e passo 23,682 (antes). Teste intermediário com
`font-family:Menlo,monospace` e sem line-height explícito deu o mesmo
71,359 / passo 23,682 (Menlo não mudou o usado no WebKit) — portanto a
**família sozinha não é a causa raiz**: a causa é a resolução diferente do
genérico `monospace` por motor e a forma como o WebKit mede o line box
misto. A correção que reproduz a caixa da fiel é a do r1, mantida e agora
**só no WebKit**:
`.message pre,.message .codeblock pre{font-family:var(--font-mono);line-height:23.75px}`:
igualar o strut à família do `code` faz o WebKit obedecer ao line-height
23,75 px medido (caixa 71,5 e passo 23,75 exatos); sem os paddings do
KaTeX a cascata desloca o topo do `pre` −0,4453 px e o texto do código
+0,1798 px (≤1 px). No `win32` essa regra não é inserida.

### 5. Estrutural: contagens e o que saiu/ficou

Contagens de `analise.txt` (escopo `aside>section` da mesa):

| Estado | Claro | Escuro |
| --- | --- | --- |
| Antes do r1 (`capturas-tutor-pre-mono/antes`) | 78 (CAIXA 30, ESTILO 48; KaTeX 71, código/pre 6, oklab 1) | 79 (+1 ATTR transitório de hover; mesma decomposição) |
| r1 (`capturas-tutor-pre-mono/depois`) | 71 (CAIXA 23, ESTILO 48; MathML 70 + oklab 1) | 71 (idem) |
| **Rodada 2 (final)** | **72** (CAIXA 24, ESTILO 48; MathML 71 + oklab 1) | **72** (idem) |

No final, janela cheia = **96** nos dois temas. O que saiu: os 6 CAIXA de
código/pre já saíram no r1; na rodada 2 saíram os paddings fracionários e o
traço do `const` passou a bater (0,15% de área). O que ficou: **71 falhas
de MathML oculto** (23 CAIXA iguais às do r1 + 1 CAIXA nova no `munder >
mrow > mn` oculto, cuja caixa oculta andou 2 px com a cascata −0,445 e
passou de Δ1 para Δ2 px; invisível no `clip-path` 1×1) + 41 `display` +
6 `font-size` em `.katex-mathml` oculto, e 1 `oklab` de serialização de
fundo do botão. **0 FALTA/SOBRA/TEXTO/ATTR** no escopo nos dois temas.

### 6. Saídas e gates da rodada 2

- Testes novos (`tests/casca-tutor-pre-mono.test.mjs`): vermelho contra
  `f948ac3` em `capturas-tutor-pre-mono/rodada2/saida-vermelha-testes.txt`
  (**3 pass / 3 fail**: gate, overrides e chamada no boot/módulo ausente);
  verde em `saida-verde-testes.txt` (**6/6**).
- Fatia + adjacentes (23 arquivos em bash, incluindo `casca-tutor*`,
  `casca-estrutural`, `casca-altura-linha`, `casca-materias-2px`,
  `casca-mesa-b11`, `casca-platform`, `casca-shim*`, `tear-tutor` e as 7
  guardas de whitelist): **146/146** (`saida-verde-fatia-adjacentes.txt`).
- Extras (9 arquivos: `casca-r12-followup*`, `casca-conferir`, `casca-b10`,
  `guardas-ci`, `verificar-fidelidade`, `migracao-pasta-shims`,
  `relogio-estatisticas`, `apoio-node-modules`): **78/78**
  (`saida-verde-extras.txt`).
- `npm run check`: `check: sintaxe ok em 360 arquivos.`
- `npm run verify:fidelidade`: `verify:fidelidade: ok — 673 arquivos
  conferem com desk/src v1.5.3 (nenhum byte divergiu).`
- Análises da rodada 2: `scripts/analisar-tutor-pre-mono.mjs --dir
  capturas-tutor-pre-mono/rodada2` (`analise.txt/json`),
  `scripts/analisar-traco-pre-mono.mjs` (`traco.txt/json` e recortes),
  `scripts/analisar-tutormesa-katex-codigo.mjs --dir
  capturas-tutor-pre-mono/rodada2` (`analise-katex-codigo.txt/json`).
- `casca.html` sha256 (3×):
  `a8d85ab44058ff5dd176774507c61ce9c978f45a9e939b82dee85865de840924`.
- Builds pela `../comum/pesado.sh` (um por vez; log de build em cache):
  `SummaTauriPreMonoExp1` (sonda intermediária 0,3 px/Menlo) e
  `SummaTauriPreMonoR2` (final) copiados para a pasta própria
  `casca-tutor-pre-mono-prova`; nenhum `.app` em `/Applications`.

### 7. Commit, disco e lacunas da rodada 2

- Commit de implementação desta rodada:
  `45d67d6030d5c1d918c557101791f86127242921` (código, testes, scripts e
  capturas/provas em `rodada2/`; esta seção entra no commit de documentação
  seguinte).
- `df -k /` ao fim: **31.962.248 KiB** livres (30% usado).
- Processos próprios (app/porte/fiel/build) encerrados; `.tmp-*`,
  `rodada2-exp1`, bases próprias (`casca-tutor-pre-mono-prova`,
  `casca-tutormesa-prova`) e ISO temporárias recentes removidos; nenhum
  processo `SummaTauriPreMono*` vivo (`ps` conferido).
- Lacunas honestas: não rodei Windows (WebView2) nem Linux (WebKitGTK)
  reais — o gate é provado pelo teste comportamental com plataforma
  `win32`/`darwin`/`linux` e pelo wiring em `plataformaAtual()`; o par
  fiel de `rodada2/` é cópia byte a byte do par travado de `depois/`
  (mesma semente/relógio/rota; conferido com `cmp`); a linha de borda
  fraca de 1450 px e o CAIXA oculto extra de MathML são consequência da
  remoção dos paddings exigida pelo critério e ficam para decisão do
  Duet; o residual estrutural de MathML oculto (71) e o `oklab` (1)
  seguem como decisão de motor/serialização registrada no r1.

