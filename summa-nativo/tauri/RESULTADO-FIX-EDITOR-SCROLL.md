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
montagem dos overlays.** A montagem é a mesma nos dois lados (renderer
byte-idêntico, provado abaixo); scroll e overlays divergem como
consequência direta do índice que cada host entrega na abertura —
fiel regenera o índice, porte mantém o da semente — o que muda o passo
inicial (6 × 0) e, por ele, o `scrollIntoView` e a visibilidade dos
véus/marcador no despejo. A correção é a regeneração no `livrosAbrir`
do porte, que é o cerne da fatia irmã do passo; por fronteira desta
fatia ("não tocar no passo da barra"), **nenhum código de produto foi
alterado aqui**. Fica a causa completa por item, com arquivo/linha dos
dois lados, a correção esperada na irmã e a pendência de recaptura
pós-merge declarada.

## Progresso

- 14/12 — mapeados despejo G2, renderer do leitor e hosts dos dois lados; cadeia scroll/overlays provada por números do índice.
- 14/12 — `npm ci --cache .npm-cache` (45 pacotes), `npm test` 729/729, `verify:fidelidade` 673 ok, `check` sintaxe ok em 301 arquivos (base sem alteração).
- 14/12 — este RESULTADO; recaptura adiada para pós-merge da irmã (sem fix aqui, recapturar só reproduziria o mesmo despejo).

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

## Divergência real de produto — e por que não foi corrigida aqui

Real: falta no `livros-shim.mjs` do porte o ramo
`versao < VERSAO_INDICE` do `abrir()` fiel. Consequência neste par:
índice velho mantido → total da seção 2 (×6) e piso de capa 0 (×6) →
passo, scroll e overlays divergem em cascata. É também a correção do
passo inicial/total (proposta 5 do G2), ou seja, o miolo da fatia irmã
`fix-editor-passo`, que já existe em branch própria sobre a mesma base
`19e4a07` (conferido em 14/12: limpa, sem commits). Implementá-la aqui
duplicaria a fatia irmã e colidiria no mesmo `livrosAbrir` no merge.

Correção esperada (molde fiel → porte, para a irmã aplicar):

- em `livrosAbrir` (`livros-shim.mjs:402`), após `prepararLivro` e com
  os bytes já lidos (:404), se `livro.base.versao < VERSAO_INDICE`:
  `deps.indexar(bytes, ()=>{})` (já existe e é usado na importação,
  :1046-1047), remontar preservando sumário de títulos/título/operacoes
  como `indiceRemontado` (fiel `leitura-host.cjs:87-91`), remapear
  `leuAte` e persistir — o molde de persistência já existe no porte em
  `livrosCorrigirBlocos` (:427-439). `VERSAO_INDICE` já está no espelho
  (`casca-real/src/livros/indice-versao.mjs:4` = 7) e o indexador já
  emite essa versão (`indice-livro.mjs:38`), então o ramo converge num
  aberto só.
- teste em `tests/` na mesma fatia: abrir livro com `indice.json`
  `versao<7` chama `deps.indexar`, persiste a versão nova e devolve
  leitura normalizada sobre o índice regenerado (hoje esse teste
  falharia: o indexador nunca é chamado na abertura).

Alternativa só de fixture (semente já em `versao:7` com 6 passos)
verdearia o par, mas deixaria o produto sem a regeneração fiel para
livros reais antigos — não recomendada como única correção.

## Mudança desta fatia

Nenhum arquivo de produto. Só este RESULTADO. Arquivos da fiel
intocados (leitura apenas); `casca.html` não regenerado (nenhum módulo
do shim mudou); `casca_curso_notas_ler`, `casca_barra_menu` e
`popup_menu_at` intocados; ESTADO/PARIDADE/galeria intocados.

## Prova rodada (base `19e4a07`, sem alteração de código)

- `npm ci --cache .npm-cache` — 45 pacotes (não havia `node_modules`).
- `npm test` — 729 testes, 729 pass, 0 fail.
- `npm run verify:fidelidade` — ok, 673 arquivos conferem com
  `desk/src` v1.5.3, nenhum byte divergiu.
- `npm run check` — sintaxe ok em 301 arquivos.
- Conferência direta: sha256 de `leitura-pagina.mjs` idêntico fiel ×
  espelho; `leitor.mjs`/`leitor.css` sem diff; contagens de blocos da
  semente × runtime da fiel medidas nos JSON do G2 (2×221 × 6×≤66).

## Pendências

- **Recaptura do par editor travado (dois temas): pendência de merge.**
  Só faz sentido após a irmã pousar a regeneração: aí passo 6/6 nos
  dois lados deve zerar as 2 CAIXA de canvas e os FALTA/SOBRA de
  overlays (restando barra/placeholder das fatias próprias). Disco em
  14/12: 301.856.464 KiB livres em `/Volumes/Hd 1tb` (acima do mínimo
  de 28.311.896 KiB); trava/build via `comum/pesado.sh` a conferir no
  momento da recaptura.
- **Teste de regressão da regeneração**: junto da correção, na irmã
  (asserções no item da divergência real, acima). Nesta fatia, sem
  correção de produto, não há teste novo que falhe sem ela.

## Limites

- Não rodei o app nem recapturei: toda a cadeia foi provada por código
  (linhas dos dois lados), pelos JSON do despejo G2 e pelos índices em
  disco — sem execução do par. O comportamento do `scrollIntoView`
  suave no WKWebView do porte sob passo>0 não foi exercido aqui; na
  recaptura, uma caixa intermediária pode ser só animação em curso
  (o harness `editorpar` já repete até o despejo casar com a foto).
- A foto da fiel segue sem pintar a página neste harness (artefato
  declarado no G2); a comparação pós-fix continua estrutural para o
  canvas, não por pixel.
