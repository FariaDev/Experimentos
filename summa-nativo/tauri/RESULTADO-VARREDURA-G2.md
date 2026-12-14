# Varredura G2 — leitor/editor com estado travado (14/12)

Branch `t3/varredura-g2-leitor` (base `fad602b`), só captura, comparação
e proposta — nenhuma correção de produto implementada. Fotos e relatórios
em `summa-nativo/fase-1/galeria-paridade/`; linhas leitor/editor do
`indice.md` atualizadas.

## Inventário da área (código da fiel 1.5.3, ref153)

- **Estante**: `src/livros-estante.mjs` — cartão do livro com
  `img.livros-capa` (`capa.src = livro.capa`, alt vazio; :82-84), título,
  progresso, achados (Páginas/Capítulos) e botão Começar/Continuar
  (:91-100); tile "Adicionar livro" e formulário "Paper do arXiv"
  (`input#livros-arxiv-link`, placeholder `livros.arxiv.exemplo`;
  :155-168). Grade e capa em `src/livros-estante.css`: grid
  `repeat(auto-fit,minmax(min(100%,220px),260px))`, capa
  `aspect-ratio:20/27;object-fit:cover`, campo arXiv `flex:1;min-width:0`.
- **Leitor**: `src/livros/leitor.mjs` (468 linhas) — cabeçalho (voltar,
  seção, `p. N / 12`, zoom, toggle Leitura ativa), página em canvas
  pdf.js (`getDocument({data})` com bytes do host; :133-135), barra de
  passo inferior (Revelar, faixa de segmentos, contagem, Guardar trecho,
  Perguntar aqui; :93-105). Contagem do passo: `totais`/`cumulativo` por
  página (:140-147) e `vistos = cumulativo[pagina-1] + passo` com título
  `livros.passoTitulo` ("Passo {n} de {total} nesta seção"; :206-209).
  Os módulos do leitor no porte (`casca-real/src/livros/leitor.mjs`,
  `leitura-dados.mjs`, `leitura-pagina.mjs`, `leitura-texto.mjs`,
  `blocos-view.mjs`) são **idênticos** à fiel (diff vazio) — a
  divergência de passo medida vem do core/host de leitura, não do renderer.
- **Editor de anotação**: `src/pdf/pdf-notes.mjs` — `dialog.study-notes-dialog`
  com lista, compose ("Nova anotação") e formulário; campo da página
  `input#study-note-page` tipo `number` (:394, largura 64px pela regra do
  diálogo :107), citação, textarea da nota (placeholder
  `annot.notePlaceholder`), tipo, Cancelar/Salvar (:388-420). CSS do
  diálogo embutido no mesmo arquivo (:78-116).

## Método

- **Semente (mesma dos dois lados, por tema)**: o porte `livros` gera a
  semente sintética em `B7_SEED_DIR` (livro "Cálculo sintético — funções
  e limites", 12 páginas, capa.png, `estudo/`); snapshot
  `semente-<tema>`; a fiel copia `livros/`, `estudo/{review,review-schedule,pdf-notes,study-stats}.json`
  e `Notas/*.md` desse runtime para o seu (`runtime153-b7-<tema>`, via
  `capturar-153-b7`); o porte `editorpar` roda numa cópia do snapshot.
  Bases só em `/Volumes/Hd 1tb/summa-slices/varredura-g2-base` (fiel via
  symlink `/tmp/g2base` para o mesmo destino, ver Limites), scripts com
  `criarBaseIsolada`, nenhum dado real. App do porte: bundle pronto de
  14/12 04:07 copiado para a base (sem cargo).
- **Locale travado**: fiel com `LANG/LC_ALL=pt_BR.UTF-8` + `--lang=pt-BR`;
  porte com `-AppleLanguages (pt-BR)` + `LANG/LC_ALL` + semente
  `uiLanguage: pt-BR`. Os quatro despejos saíram `locale pt-BR`; fiel e
  porte recusam locale ≠ pt-BR no despejo (`estrutural-do-log` /
  hook da fiel, exit ≠ 0).
- **Janela/tema/rota**: bounds 1100×700 dos dois lados (viewport
  1100×668), tema pela semente/env. Leitor: aba Livros (estante). Editor:
  Livros → Começar (leitor p. 1) → seleção → ⌘⇧N → formulário aberto,
  **sem digitar nem salvar**, mesmo fundo (livro aberto na p. 1) dos dois
  lados. O despejo do editor inclui o leitor atrás do diálogo — o par
  "leitor aberto" está coberto estruturalmente nele.
- **Despejo estrutural**: porte pela sonda `SUMMA_NATIVO_LADO_PROVA=estrutura`
  (passthrough novo no `provar-tauri-b7`, análogo ao b6; canal
  `sonda-estrutura.kept.json`, decodificado por `estrutural-do-log.mjs`);
  fiel por CDP evaluate da fonte entre `INICIO/FIM-ESTRUTURAL`
  (hook novo `ESTRUTURA_SAIDA_LIVROS`/`ESTRUTURA_SAIDA_TINTA` no
  `capturar-153-b7`, análogo ao b6). Relatório por
  `scripts/estrutural-comparar.mjs`. **Escopo: nenhum** nos quatro pares
  (página inteira comparada; `ESTRUTURA_ESCOPO` não usado).
- **Fotos**: janela fotografada ao estado do despejo, reduzidas a
  1400×891; diffs por diferença ×4 sobre as reduzidas. Nenhum veredito
  por porcentagem — leitura visual das oito fotos abaixo.

## Números (despejos e falhas do comparador)

| par | linhas fiel×porte | falhas | composição |
|---|---|---|---|
| leitor-claro | 73×73 | 16 | 15 CAIXA (2–4 px) + 1 ESTILO (borda arXiv) |
| leitor-escuro | 73×73 | 17 | 15 CAIXA + 2 ESTILO (fundo e borda arXiv) |
| editor-claro | 125×125 | 18 | 2 CAIXA canvas + 3 CAIXA faixa + 2 FALTA + 2 SOBRA + 5 TEXTO/ATTR passo + 1 ESTILO opacity + 2 ESTILO placeholder textarea + 1 ATTR title passo |
| editor-escuro | 125×125 | 18 | idem (placeholder textarea 168×117) |

Avisos de métrica: 0 nos quatro. Relatórios completos:
`leitor-{claro,escuro}-estrutural.txt`, `editor-{claro,escuro}-estrutural.txt`
na galeria.

## Diffs estruturais

- **Leitor (os dois temas, iguais salvo o campo arXiv)**: textos,
  atributos, presença e cores do restante iguais. Restam 15 CAIXA no
  corpo do cartão: conteúdo do porte 2–3 px acima (progresso [295,508]
  ×[295,510], linhas do `dl` 2–3 px acima e 1 px mais baixas, botão
  Começar [295,585,29] ×[295,588,30], cartão 555×559 porte ×[32,76,1036,559]
  fiel), tile "Adicionar" 2 px mais alto no porte e, em cadeia, o
  formulário arXiv 2 px abaixo. Campo arXiv: borda
  `rgb(118,118,118)` fiel × `rgb(128,128,128)` porte (claro) e
  `rgb(133,133,133)`×`rgb(128,128,128)` mais fundo `rgb(59,59,59)` ×
  `rgb(32,32,32)` (escuro).
- **Editor — diálogo**: posição, textos, atributos e estilos iguais,
  **exceto** a cor do placeholder dos dois textareas (nota e chat
  lateral): fiel `rgb(100,100,100)` claro / `rgb(168,168,168)` escuro ×
  porte `rgb(117,117,117)` nos dois temas (o override genérico do shim
  vence as regras fiéis de textarea; ver Correções).
- **Editor — barra de passo**: fiel `"6 / 6"` com título "Passo 6 de 6
  nesta seção", dica "Este passo não tem texto para guardar." no Guardar
  trecho e título vazio no Perguntar; porte `"0 / 2"` com "Passo 0 de 2
  nesta seção", dicas "Avance um passo para liberar." nos dois botões e
  `opacity` 0,45 no Perguntar (fiel 1). Segmentos da faixa medem
  diferente (fiel [82,82,163] × porte [73,73,181] px) por causa do total.
- **Editor — fundo (leitor atrás do diálogo)**: canvas da página em
  scroll diverso — fiel `[64,-228,620,877]` × porte `[64,112,620,877]`
  (340 px), mesma página p. 1. Overlays dentro do contêiner da página:
  fiel tem `span:nth-of-type(1)` (com `i` dentro do segmento da faixa)
  que falta no porte; porte tem dois `div` extras no mesmo contêiner.
- **Campo "p."**: caixa idêntica [343,309,64,30], `appearance: auto` dos
  dois lados, nenhum diff de texto/atributo/estilo no despejo — a
  diferença é só a pintura do spinner (abaixo).

## Verificações pedidas

- **(a) Campo número "p."**: pelo despejo, `appearance` é `auto` nos dois
  lados e nos dois temas, com a mesma caixa [343,309,64,30] — o comparador
  não reprova nada nesse elemento. Pela foto, o porte (WebKit) pinta as
  setinhas do spinner dentro do campo nos dois temas; a fiel (Chromium)
  não pinta nenhuma. É diferença de pintura de UA, não de CSS medido.
- **(b) Placeholder do arXiv**: texto idêntico ("Link ou número, como
  1706.03762", atributo `placeholder`) e `::placeholder` computado
  `rgb(117,117,117)` dos dois lados **nos dois temas** (o override do shim
  segue valendo para o input). Caixa do campo igual em largura (198 px;
  altura 30 fiel × 29 porte). Na foto do porte o último dígito (`2`) está
  visível nos dois temas — o corte da galeria antiga não se repete; o
  override de métrica (padding/letter-spacing) do shim resolve junto.
  Divergem só fundo/borda do campo no escuro (acima).
- **(c) Capa do livro**: mesma caixa nos dois lados e temas
  ([279,77,258,348], sem diff de CAIXA) e **mesmo conteúdo**: amostras de
  pixel em 6 pontos da capa (cantos/centro) são idênticas fiel×porte nos
  dois temas (ex.: topo `rgb(38,59,106)`, base `rgb(126,99,110)`). A fiel
  exibe o mesmo `capa.png` da semente copiada — por construção do par
  travado, não é prova sobre a geração de capa de um PDF novo.

## Diferenças visíveis (leitura das fotos publicadas)

- **Leitor claro**: conteúdo visivelmente igual (cartão, capa em
  gradiente, "Adicionar livro", campo arXiv com placeholder completo,
  Baixar). Única diferença visível: a barra de título da fiel aparece
  escura no tema claro (cromo nativo, fora do DOM — já listada no índice
  como `[~]` à parte); o deslocamento de 2–3 px do corpo do cartão não é
  discernível a olho, só pela medida estrutural.
- **Leitor escuro**: idem; título claro dos dois lados e conteúdo igual.
- **Editor claro**: o diálogo é o mesmo (posição, textos, campo "p.",
  textarea, botões); as setas do spinner aparecem só no porte. O fundo
  diverge: no porte a página p. 1 está pintada com o texto do livro; na
  fiel a página aparece em branco acinzentado, sem o texto (só os
  contornos azuis dos blocos) — o canvas da fiel não pinta neste harness
  (ver Limites; o DOM do fundo foi comparado no despejo e o scroll difere
  340 px). Na barra inferior, fiel "6 / 6" × porte "0 / 2" com o primeiro
  segmento bem mais cheio na fiel. Barra de título escura na fiel (cromo).
- **Editor escuro**: mesmo conjunto — diálogo igual com setas só no
  porte, fundo da fiel em cinza sem texto × página pintada no porte,
  "6 / 6" × "0 / 2". Pela foto, o interruptor "Leitura ativa" parece
  desligado na fiel (bolinha à esquerda, escura) e ligado no porte
  (bolinha à direita, clara); o despejo não captura `checked` desse
  controle, então fica como diferença visual a confirmar na correção.

## Vereditos propostos (para a orquestradora)

| par | veredito proposto |
|---|---|
| leitor-claro | `[~]` — travado; 15 CAIXA 2–4 px + borda arXiv |
| leitor-escuro | `[~]` — travado; 15 CAIXA + fundo/borda arXiv |
| editor-claro | `[~]` — travado (página/scroll com ressalva); passo, scroll, overlays, placeholder textarea, setas "p." |
| editor-escuro | `[~]` — idem |

Nenhum par fecha como "só antialias": todos têm lista de diferenças
não vazia, estrutural e/ou visível.

## Correções propostas (não implementadas)

1. **Spinner do campo "p."**: esconder o spin-button do WebKit no shim,
   escopado ao campo (`#study-note-page::-webkit-inner-spin-button` /
   `::-webkit-outer-spin-button{display:none}`), igualando a pintura da
   fiel sem tocar no CSS fiel. Conferir se mais algum `input[type=number]`
   da casca tem a mesma pintura.
2. **Placeholder de textarea**: o override genérico
   `input::placeholder,textarea::placeholder{color:rgb(117)}` do shim
   vence as regras fiéis de textarea (fiel mede 100 claro / 168 escuro;
   porte 117 nos dois temas) — inclusive o campo de observação do
   diálogo. Proposta: limitar o override a inputs sem regra fiel
   específica, ou reproduzir por tema a cor medida das regras de
   textarea da fiel. Recapturar os dois temas (o par configurações
   mediu só inputs).
3. **Campo arXiv**: borda/fundo do porte seguem o padrão de campo do
   WebKit (128; fundo escuro 32) contra os tokens da fiel (claro 118;
   escuro borda 133, fundo 59). Proposta: `border-color`/`background`
   explícitos no override `.livros-arxiv input` do shim com as cores das
   variáveis fiéis por tema.
4. **CAIXA de 2–4 px do cartão** (os dois temas): linhas do `dl` medem
   14 px no porte × 15 px na fiel e o corpo inteiro sobe 2–3 px
   (progresso, linhas, botão). Proposta: medir a métrica (line-height/
   fonte) das linhas `dl`/corpo no WebKit e ajustar no shim na fatia de
   correção; o tile "Adicionar" também anda 2 px em cadeia.
5. **Passo inicial (6/6 × 0/2)**: o renderer do leitor é idêntico; a
   divergência está no core/host de leitura (fiel abre revelando até o
   fim da seção do capítulo, porte abre em 0/2 sem revelar). Proposta:
   comparar o `revelarNaSecao`/default de leitura do core gerado da fiel
   com o núcleo do porte (`livros-shim`/`leitura-dados`) e alinhar o
   passo inicial e o total da seção.
6. **Scroll do canvas ao abrir**: fiel abre a página rolada −228 px,
   porte no topo (+112). Proposta: alinhar o scroll-into-view do passo
   revelado na abertura do livro (provável causa dos 340 px).
7. **Overlays da página**: fiel monta `span` (+`i` na faixa) onde o porte
   monta dois `div` no contêiner da página. Proposta: alinhar a marcação
   dos overlays de blocos/seleção do porte à da fiel na fatia de correção.

## Edições de harness (só estas; nenhum código de produto tocado)

- `scripts/provar-tauri-b7.mjs`: passthrough de
  `SUMMA_NATIVO_LADO_PROVA` (análogo ao b6); suporte a
  `-AppleLanguages`/locale pt-BR nos cenários do par; espera do fim da
  sonda contando ocorrências novas no `desk.log` (boot repetido não
  aceita o "fim" do boot anterior — erro que invalidou a primeira
  captura escura do leitor); cenário novo `editorpar` (leitor p. 1 →
  seleção → ⌘⇧N → formulário, sem salvar) com até 4 tentativas
  conferindo diálogo+leitor+p.1 no despejo (a corrida sonda×gestos
  perdeu por 0,13 s; clique na aba via `dragativado` quando o foco está
  disputado).
- `scripts/capturar-153-b7.mjs`: locale pt-BR forçado
  (`LANG/LC_ALL` + `--lang=pt-BR`); hooks `ESTRUTURA_SAIDA_LIVROS` /
  `ESTRUTURA_SAIDA_TINTA` com recusa de locale ≠ pt-BR; ativação da
  janela antes de abrir o livro e espera da página pintada (10 s,
  pixels escuros no canvas) com diagnóstico de canvases no log.

## Limites

- **Canvas da fiel não pinta neste harness**: nos dois temas a espera
  por pixels escuros no canvas falhou (10 s; antes, 20–30 s), mesmo com
  janela ativada por HID, `Page.bringToFront`, emulação de foco, clique
  na página e base via symlink sem espaços. Diagnóstico CDP no instante
  "Leitura ativa": canvas 1190×1684 ainda com `clientWidth` 0; o canvas
  monta depois, sem pintar na foto. As fotos da fiel no par editor têm
  por isso o fundo em branco — artefato de captura declarado, não
  veredito de produto; o fundo foi comparado pelo despejo (caixas do
  canvas e overlays), que é onde o scroll de 340 px aparece.
- A corrida sonda×gestos no porte é sensível a foco/tempo; o `editorpar`
  repete até o despejo casar com a foto (diálogo + leitor + p.1), e a
  foto final é do boot aceito.
- Barra de título nativa (fora do DOM) segue como na seção de cromo do
  índice — fiel escura em tema claro nas fotos deste par.
- `npm ci` não foi necessário (os scripts usam só stdlib; conferido com
  `node --check`); cargo não foi rodado (bundle pronto). Sem push.
