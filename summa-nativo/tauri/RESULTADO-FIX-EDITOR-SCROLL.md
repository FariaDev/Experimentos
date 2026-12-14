# Fix editor-scroll — scroll de abertura e overlays do editor de anotação (14/12)

Branch `t3/fix-editor-scroll` (base `19e4a07`). Escopo: as 5 falhas de
`fase-1/galeria-paridade/editor-{claro,escuro}-estrutural.txt` ligadas ao
canvas da página atrás do diálogo — 2 CAIXA (folha e canvas:
fiel `[64,-228,620,877]` × porte `[64,112,620,877]`), 1 FALTA
(`span:nth-of-type(1)` na folha) e 2 SOBRA (`div:nth-of-type(1..2)` na
folha), idênticas nos dois temas. As demais 13 falhas por tema são a
barra de passo (fatia irmã `t3/fix-editor-passo`) e o placeholder de
textarea (fatias irmãs próprias) — intocadas aqui.

**Veredito: não há divergência de produto independente no scroll nem na
montagem dos overlays — a montagem é a mesma nos dois lados (renderer
byte-idêntico, provado abaixo); scroll e overlays divergem como
consequência direta do índice que cada host entrega na abertura.**
A divergência real é uma só: falta no `livrosAbrir` do porte o ramo
`versao < VERSAO_INDICE` que a fiel tem e que regenera o índice dos
bytes ao abrir. Sem ele, o porte mantém o índice da semente (versão 2,
página 1 com corpo) e abre no passo 0/2; a fiel regenera (versão 7,
página 1 em linhas curtas = capa) e abre no passo 6/6. O passo muda o
`scrollIntoView`, a opacidade dos véus e a visibilidade do acento no
despejo — os três sintomas desta fatia. **Correção implementada
nesta fatia**: espelho do ramo fiel em `livros-shim.mjs` (com
`VERSAO_INDICE` publicado em `nucleos-casca.mjs`), `casca.html`
regenerado pelo gerador e teste novo em `tests/` que falha sem o fix.
Recaptura do par editor segue pendência declarada (build via
`pesado.sh`/trava não executados aqui).

## Progresso

- 14/12 — mapeados despejo G2, renderer do leitor e hosts dos dois lados; cadeia scroll/overlays provada por números do índice.
- 14/12 — `npm ci --cache .npm-cache` (45 pacotes), `npm test` 729/729, `verify:fidelidade` 673 ok, `check` sintaxe ok em 301 arquivos (base sem alteração).
- 14/12 — este RESULTADO (diagnóstico completo por item, linhas dos dois lados).
- 14/12 — fix implementado: ramo `versao < VERSAO_INDICE` em `livrosAbrir` (espelho de `leitura-host.cjs:129-132` + `guardarIndice`), `VERSAO_INDICE` em `ajudantes`, `casca.html` pelo gerador, teste novo `casca-livros-regenerar-indice` (falha sem o fix, provado via stash); suíte 732/732, fidelidade 673, sintaxe 302.

## Item 1 — scroll de abertura do canvas (y −228 × +112)

Onde monta (idêntico nos dois lados):

- `leitor.mjs` `navegar()`: `inicial` vem de `leuAte` (:258), a folha
  entra com `c.vista.scrollTop=0` (:263) e fecha com
  `nova.pintar(passo, passo>0&&ativa)` (:267). Fiel:
  `ref153/src/livros/leitor.mjs:258,263,267`. Porte:
  `casca-real/src/livros/leitor.mjs` — mesmo arquivo (diff vazio;
  `verify:fidelidade` 673 confere).
- `leitura-pagina.mjs` `pintar(proximo,rolar)`: com `rolar`, faz
  `atual.scrollIntoView({block:'nearest',…})` no bloco do passo
  revelado (:73-86; o `scrollIntoView` é a linha 85). Fiel:
  `ref153/src/livros/leitura-pagina.mjs:85`. Porte:
  `casca-real/src/livros/leitura-pagina.mjs:85` — sha256 idêntico
  (`efa011de…c28` dos dois lados).

Cadeia: fiel abre com passo 6 → `rolar=true` → o bloco do passo 6 (base
da folha) rola para dentro da vista → folha/canvas a y −228. Porte
abre com passo 0 → `rolar=false`, vale o `scrollTop=0` → folha no topo
da vista, y +112 (a vista começa em 112 nos dois despejos). Os 340 px
são a distância do topo da folha ao bloco do passo 6 já revelado — não
constante de CSS nem offset do shim: com o mesmo passo inicial, o
mesmo código produz o mesmo scroll (ressalva de timing do smooth na
recaptura, em Limites).

Por que o passo inicial difere (a divergência real, na irmã):

- Fiel: `leitura-host.cjs` `abrir()` regenera o índice quando
  `livro.base.versao < VERSAO_INDICE` (7) — `ref153/src/livros/leitura-host.cjs:129-132`
  chama `indexar`, persiste com `guardarIndice` (:76-85) e só então
  normaliza a leitura. O índice regenerado da semente no runtime da
  fiel (`runtime153-b7-claro/livros/a506f3…/indice.json`) tem
  `versao 7`, 72 blocos e 6 na página 1 (passos 1–6, textos de
  66/47/62/43 caracteres, 2 figuras).
- Porte: `livrosAbrir` (`casca-real/livros-shim.mjs:402-408`) lê o
  `indice.json` gravado e devolve — o ramo de versão não existe.
  `prepararLivro` (:310-313) só deriva seções/correções. O índice da
  semente tem `versao 2` (`indiceSementeLivro`, :205), 26 blocos e
  2 na página 1 (passo 1 texto de 221 caracteres, passo 2 figura).
- O resto é o mesmo `normalizar`/`pisoLido` dos dois lados
  (fiel `leitura-host.cjs:26-28,38`; porte `livros-shim.mjs:234-236`,
  `:250-263`): página 1 com texto ≥160 (`temCorpo`, fiel :44-45;
  porte :243) não é capa → piso 0 (porte: passo 0/2); página 1 sem
  parágrafo de corpo é capa → piso = maior passo da página (fiel pós-
  regeneração: passo 6/6). A aritmética fecha com os dois índices
  medidos, sem resto.

## Item 2 — overlays da página (span que falta, dois divs que sobram)

Onde monta (idêntico nos dois lados), em `montarPagina`
(`leitura-pagina.mjs:28`):

- um `div.livros-velo` por bloco (:40-47), revelado conforme o passo
  (`pintar` :73-78 alterna `is-revealed`);
- um `span.livros-passo-atual` (o "acento", :69-72), visível quando há
  bloco no passo atual, copiando `top/height/left` dele (:79-84);
  `width:3px` fixo no CSS (`leitor.css:28`).

O despejo não lista todos os elementos do DOM: `despejarEstrutura`
(`casca-real/shim-boot.mjs:4559`, mesma fonte nos dois lados — na fiel
roda via CDP extraída do shim, `scripts/estrutural.mjs:20`) pula
`display:none`, `visibility:hidden` e `opacity:'0'`. E
`.livros-velo.is-revealed{opacity:0}` (`leitor.css:27`). Logo:

- Fiel (passo 6): os 6 véus estão revelados (`opacity:0`) → fora do
  despejo; o acento está visível → `span` presente, medido
  `[108,592,3,15]` no JSON do G2 (3 px = a largura do CSS).
- Porte (passo 0): os 2 véus estão por revelar (véu visível com blur)
  → os dois `div` do despejo (`[120,789,504,71]` e `[187,266,213,98]`
  no JSON); o acento segue `hidden` (`display:none`) → fora do despejo.

FALTA/SOBRA são portanto a leitura, pelo walker, do mesmo estado de
passo do Item 1 — não marcação divergente. Com o passo alinhado, os
dois lados produzem a mesma folha visível: véus revelados fora do
despejo e acento presente. A proposta 7 do G2 ("alinhar a marcação dos
overlays") fica sem objeto: a marcação já é a mesma.

## O que é artefato de harness (com prova)

- **Foto da fiel sem a página pintada** (`editor-{claro,escuro}-fiel.png`):
  artefato declarado do G2 (`RESULTADO-VARREDURA-G2.md`, Limites): a
  espera por pixels escuros no canvas falhou (10 s) e o canvas montou
  sem pintar na foto. Não afeta o despejo — o registro do canvas está
  nos dois JSON com caixa completa (`[64,-228,620,877]` fiel). Nada
  aqui é veredito de produto sobre pintura.
- **Walker que filtra invisíveis** (acima): converte estado de passo
  em presença/ausência no despejo. É desenho da sonda, igual dos dois
  lados; o diff FALTA/SOBRA mede estado, não montagem.
- **Semente com `versao:2`**: a semente do par é gerada pelo porte
  (índice sintético de 2 passos/página). É ela que dispara, só na
  fiel, o ramo de regeneração. Metade "harness" (a escolha da
  semente), metade produto: o ramo de regeneração em si é comportamento
  fiel de produto (livro antigo em disco é refeito na abertura), e o
  porte é que não o tem — para um livro real com índice velho, o porte
  hoje abre com o índice velho sem regenerar.

## Divergência real de produto — corrigida nesta fatia

Era: falta no `livros-shim.mjs` do porte o ramo `versao < VERSAO_INDICE`
do `abrir()` fiel. Consequência neste par: índice velho mantido →
total da seção 2 (×6) e piso de capa 0 (×6) → passo, scroll e overlays
divergem em cascata. É também a correção do passo inicial/total
(proposta 5 do G2) — a fatia irmã `fix-editor-passo` persegue o mesmo
sintoma; se ela implementar o mesmo ramo, o merge deve ficar com uma
cópia só (espelhos semânticos um do outro).

Implementado (molde fiel → porte):

- `casca-real/livros-shim.mjs`: `regenerarIndiceSeAntigo` chamado por
  `livrosAbrir` com os bytes já lidos — guarda `deps.indexar` +
  `livro.base.versao < ajudantes.VERSAO_INDICE` (a mesma guarda
  `indexar && versao < VERSAO_INDICE` do fiel), `deps.indexar(bytes)`
  (o indexador real, já usado na importação :1046-1047), remontagem
  por `indiceRemontado` (porta de `leitura-host.cjs:87-91`: sumário de
  títulos, título e operações do anterior), remapeamento do `leuAte`
  e gravação — persistência espelhada de `guardarIndice` (:76-85),
  com o molde já existente em `livrosCorrigirBlocos`. Em seguida
  `livrosAbrir` normaliza a leitura sobre o índice novo, como o fiel.
- `casca-real/nucleos-casca.mjs`: `VERSAO_INDICE` importado do renderer
  (`src/livros/indice-versao.mjs:4` = 7, fonte única) e publicado em
  `ajudantes`. O indexador já emite essa versão
  (`indice-livro.mjs:38`), então o ramo converge num aberto só.
- `casca.html`: regenerado só pelo gerador (`gerar-shim-casca.mjs`,
  hash CSP atualizado nos 3 lugares).
- `tests/casca-livros-regenerar-indice.test.mjs` (novo, 3 casos):
  versão antiga regenera dos bytes, grava a versão nova e abre no
  passo 6 (página refeita é capa); versão atual não chama o indexador;
  sem indexador, abre com o gravado. Provado falho sem o fix: com o
  ramo guardado via `git stash`, o 1º caso quebra em
  `indexador.chamadas() 0 !== 1`; com o fix, 3/3.

Alternativa só de fixture (semente já em `versao:7` com 6 passos)
verdearia o par, mas deixaria o produto sem a regeneração fiel para
livros reais antigos — descartada.

## Mudança desta fatia

- `casca-real/livros-shim.mjs` — ramo de regeneração em `livrosAbrir` (+30 linhas).
- `casca-real/nucleos-casca.mjs` — `VERSAO_INDICE` em `ajudantes` (+2 linhas).
- `casca.html` — só pelo gerador.
- `tests/casca-livros-regenerar-indice.test.mjs` — novo.
- Este RESULTADO.

Arquivos da fiel intocados (leitura apenas); renderer vendorizado
intocado (`verify:fidelidade` 673); `casca_curso_notas_ler`,
`casca_barra_menu` e `popup_menu_at` intocados; ESTADO/PARIDADE/galeria
intocados. A barra de passo em si (`leitor.mjs`) não foi tocada: seus
números passam a alinhar porque o host entrega o índice regenerado —
se a irmã trocar o mesmo ramo no merge, dedupe esperado (acima).

## Prova rodada (base `19e4a07` + fix)

- `npm ci --cache .npm-cache` — 45 pacotes (não havia `node_modules`).
- `npm test` — 732 testes, 732 pass, 0 fail (729 da base + 3 novos).
- `npm run verify:fidelidade` — ok, 673 arquivos conferem com
  `desk/src` v1.5.3, nenhum byte divergiu.
- `npm run check` — sintaxe ok em 302 arquivos.
- Teste novo sem o fix (via `git stash` do shim): falha em
  `indexador.chamadas() 0 !== 1`; com o fix, 3/3.
- Conferência direta: sha256 de `leitura-pagina.mjs` idêntico fiel ×
  espelho; `leitor.mjs`/`leitor.css` sem diff; contagens de blocos da
  semente × runtime da fiel medidas nos JSON do G2 (2×221 × 6×≤66).

## Pendências

- **Recaptura do par editor travado (dois temas): pendência declarada.**
  Com o fix, passo 6/6 nos dois lados deve zerar as 2 CAIXA de canvas e
  os FALTA/SOBRA de overlays (restando barra/placeholder das fatias
  próprias). Não executada aqui: exige rebuild do bundle via
  `comum/pesado.sh` com trava livre (não verificada nesta sessão) e
  `CARGO_HOME` isolado. Disco em 14/12: 301.856.464 KiB livres em
  `/Volumes/Hd 1tb` (acima do mínimo de 28.311.896 KiB); falta só a
  trava/build.

## Limites

- Não rodei o app nem recapturei: a cadeia do host (regeneração →
  passo) foi provada pelo teste novo e por código (linhas dos dois
  lados, JSON do despejo G2, índices em disco); a cadeia visual
  (scrollIntoView → caixa final) segue sem execução do par. O comportamento do `scrollIntoView`
  suave no WKWebView do porte sob passo>0 não foi exercido aqui; na
  recaptura, uma caixa intermediária pode ser só animação em curso
  (o harness `editorpar` já repete até o despejo casar com a foto).
- A foto da fiel segue sem pintar a página neste harness (artefato
  declarado no G2); a comparação pós-fix continua estrutural para o
  canvas, não por pixel.
