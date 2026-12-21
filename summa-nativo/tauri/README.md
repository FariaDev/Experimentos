# Summa Nativo — protótipo Tauri 2

Protótipo de medição da fase 0 (`summa-nativo/REGRAS.md`): a mesma fatia da
Summa 1.5.3 — leitor de PDF com busca, chat com LaTeX em streaming e
GeoGebra embutido — rodando em Tauri 2 (Rust + WKWebView no macOS), para
medir partida e memória contra Electron e GPUI. Não é migração; nada vai
para o repo da Summa.

## Como rodar

Pré-requisitos: Node ≥ 22, Rust estável, macOS. O PDF de teste é só o
sintético de 1000 páginas:

```sh
python3 -I ../comum/gerar_pdf.py /tmp/summa-nativo-1000.pdf
cd summa-nativo/tauri
npm install
npm test                                   # calço + ponte do Bend (Node)
npm run tauri dev                          # desenvolvimento (Vite na porta 1420)

# release de produção (pela trava de build pesado, como manda REGRAS.md):
export CARGO_TARGET_DIR=$HOME/Library/Caches/summa-nativo/target-tauri
../comum/pesado.sh npm run tauri build

# .app local de harness (meta-feature prova-harness + SUMMA_SHIM_PROVA=1):
sh scripts/construir-prova-harness.sh

# medição (eventos JSON no stdout, precisa do build de harness):
SUMMA_NATIVO_MEDIR=1 SUMMA_NATIVO_ROLAR=1 \
  "$CARGO_TARGET_DIR/release/bundle/macos/Summa.app/Contents/MacOS/summa-nativo-tauri" \
  --pdf /tmp/summa-nativo-1000.pdf
```

Contrato aceito (o mesmo dos outros protótipos): `--pdf <caminho>`,
`SUMMA_NATIVO_MEDIR=1` (linhas `{"evento":…,"epoch_ms":…}` no stdout),
`SUMMA_NATIVO_ROLAR=1` (rola o PDF inteiro e emite `rolagem_fim`),
`SUMMA_NATIVO_TEMA=claro|escuro`. Apoio de captura, só para montar os
estados das fotos: `SUMMA_NATIVO_IR_IMPRESSA`, `SUMMA_NATIVO_BUSCAR`,
`SUMMA_NATIVO_CAPTURA_ABA=geogebra` (ou `?irParaImpressa=`, `?buscar=`,
`?aba=` no dev). `--pdf`, `SUMMA_NATIVO_MEDIR` e `SUMMA_NATIVO_CASCA_DIR`
valem no release; as demais (`SUMMA_NATIVO_ROLAR`, `TEMA`, `IR_IMPRESSA`,
`BUSCAR`, `CAPTURA_ABA`, `CASCA=0`) são costuras de prova e só existem no
build de harness acima (`prova-harness`) ou em debug — no release normal
ficam inertes. Scripts: `scripts/medir-preliminar.sh` (a medição
preliminar daqui, também exige o build de harness) e `scripts/capturar.sh`
(as fotos em `capturas/`).

## O que a fatia faz

- **Leitor de PDF** (`src/leitor.js`, novo e mínimo): abre o PDF sintético
  de 1000 páginas pelo pdf.js 6.5.438 (a versão da Summa 1.5.3), com caixas
  virtualizadas para todas as páginas e canvas + camada de texto só na
  banda visível (±1 viewport acima, +2 abaixo, teto de canvases retidos),
  numeração impressa do próprio PDF (`/PageLabels`), ir para a página
  **impressa** 700 (física 710) e busca de `quaterniao` com destaque e
  contador "1 de 3".
- **Chat em streaming** (`src/chat-fatia.js`): texto fixo com parágrafos,
  negrito, lista e código inline chegando em pedaços de ~20 caracteres a
  cada 30 ms, pintado pelo `markupLive` copiado (marked + DOMPurify +
  KaTeX). Fórmulas: inline `$e^{i\pi} + 1 = 0$` e `$\frac{a}{b}$`; em
  bloco a integral, o `pmatrix` e a soma — as mesmas do protótipo GPUI.
  Durante o stream, fórmula aberta vira marcador quieto, como na Summa.
- **Bend** (`src/ponte-find.js`): o contador e o alvo do "próximo" saem do
  `find.core.js` gerado (`core/find.bend`), importado pelo renderer —
  caminho Tauri de BEND.md. A extração do texto e o destaque ficam no
  `pdf-find.mjs` copiado.
- **GeoGebra** (aba lateral): o mesmo `ggb.html` da Summa, em iframe, modo
  online (`deployggb.js` da web). Ver "GeoGebra" abaixo.
- **Tema** claro/escuro por `SUMMA_NATIVO_TEMA` (variáveis CSS em
  `src/estilo.css`).

Não entra na fatia, de propósito: zoom, rotação, notas no PDF, capturas de
página para o tutor, divisor de leitores, segundo leitor, menu "Mais
opções", atalhos e o resto da Mesa. O `pdf.mjs` da Summa (800 linhas
acopladas ao `state.mjs` global e a chat/nav/seletor de materiais) ficou de
fora; o leitor novo compõe os módulos-folha copiados (ver conta abaixo).

## Reaproveitamento: a conta

Conferido com `diff` contra `/tmp/summa-nativo-ref/desk` (cópia da 1.5.3).
A estrutura de pastas foi espelhada (`desk/src/...` → `tauri/src/...`), então
os caminhos de import dos módulos copiados não mudaram:

| grupo | linhas na Summa | linhas aqui | estado |
|---|---|---|---|
| `src/pdf/` (7 arquivos) | 1.169 | 1.190 | 6 idênticos; `pdfjs-loader.mjs` mudado (+26/−5) |
| `src/generated/` (find, pdfpageview, pdfview, readersheet, talkview) | 4.205 | 4.205 | idênticos |
| resto do JS (`markdown`, `figures/`, `view-host`, i18n, `highlight`, `icons`…) | 4.468 | 4.468 | idênticos |
| catálogos `locales/*.json` | 6.802 | 6.802 | idênticos |
| **copiado** | **16.644** | **16.665** | |
| calço `src/calco-electron.js` | — | 89 | novo |
| ponte `src/ponte-find.js` | — | 61 | novo |
| leitor/chat/main/tema/index (novo) | — | 883 | novo |
| Rust (`src-tauri/src/lib.rs` + `main.rs`) | — | 181 | novo |

Ou seja: **~99% das linhas do renderer da fatia entraram sem mudança** —
16.665 linhas copiadas, das quais só 31 linhas diferem num arquivo
(`pdfjs-loader.mjs`). O preço foi o calço (89 linhas) e o leitor mínimo
(leitor 433 + chat 52 + main 138) que substitui o `pdf.mjs` inteiro.

O único arquivo mudado, `pdfjs-loader.mjs`, precisou de três adaptações:

1. **Worker**: a URL sai de `import('pdfjs-dist/build/pdf.worker.mjs?url')`
   do Vite, resolvida só quando o pdf.js carrega (o caminho
   `../../node_modules/...` de `import.meta.url` vira reserva). No Electron
   o caminho relativo ao fonte resolvia sozinho; no build do Vite o chunk
   não mora mais sob `node_modules/`.
2. **Módulo**: `import('pdfjs-dist/build/pdf.mjs')` pela dependência, em vez
   do caminho relativo — mesmo motivo.
3. **Dados**: `pdfjsDataUrls` monta `pdfjs-dist/<pasta>/` na raiz em vez de
   `node_modules/pdfjs-dist/<pasta>/`, porque o Tauri **recusa** a pasta
   `node_modules/` dentro do `frontendDist` (erro no `tauri build`). As
   pastas são copiadas para `public/pdfjs-dist/` por
   `scripts/copiar-pdfjs.mjs`, no mesmo espírito do `RUNTIME_COPIES` do
   `electron.vite.config.mjs` da Summa.

Calço fino (`src/calco-electron.js`, único arquivo novo na fronteira): finge
o `window.desk` do preload — `readPDF` (comando Rust `ler_pdf`, base64 →
bytes), `pdfPageLabelsGet/Save` (mapa em memória), `logError` e os campos de
idioma que o `ui-text.mjs` lê com encadeamento opcional. O `invoke` entra por
parâmetro (testável sem Tauri). O `pdf.mjs` chamaria ainda `openPDF`,
`courseLibrary`, `revealCourseFolder`, `openDroppedPDF` e `save` — como ele
não entrou, o calço não os finge.

## Onde cada evento de medição é emitido

O frontend não imprime no stdout do processo (no app empacotado o console JS
vai para o inspetor, não para o terminal); ele chama o comando Rust
`emitir_evento {evento, epochMs}` com `Date.now()` do ponto exato, e o Rust
valida o nome e imprime a linha JSON. Só imprime com `SUMMA_NATIVO_MEDIR=1`.

- **`primeira_pintura`** — em `src/main.js`, dois `requestAnimationFrame`
  depois do primeiro conteúdo (barra, palco e bolha do chat já no DOM).
  O WKWebView não tem gancho público de "primeiro quadro apresentado" que a
  gente possa assinar antes da página carregar; o rAF duplo é o proxy
  padrão: o primeiro rAF agenda para o instante do próximo desenho do
  navegador, e só o que foi desenhado nesse quadro dispara o segundo — o
  carimbo sai depois que o quadro com o conteúdo foi composto. Basta para
  comparar partida entre protótipos porque os três medem "primeiro quadro
  com conteúdo", não "janela criada" (a janela do Tauri existe antes do
  WebKit carregar a página).
- **`primeira_pagina_pdf`** — em `src/leitor.js`, em `pintarPagina(1)`,
  depois que o canvas da página 1 terminou de renderizar **e** foi anexado
  ao DOM (com a camada de texto), outra vez em rAF duplo.
- **`rolagem_fim`** — no fim de `rolarAutomaticamente()` em
  `src/leitor.js`, depois de o último passo encostar no fundo da rolagem;
  cada passo espera as páginas visíveis pintarem, então o evento sai com a
  rolagem de fato completa, não só com o `scrollTop` no fim.

## Medição preliminar (3 execuções do release)

`scripts/medir-preliminar.sh` sobre o `.app` da release, PDF sintético de
1000 páginas. Tempos: instante do spawn (relógio do shell) contra o
`epoch_ms` dos eventos. Memória: soma do RSS (`ps`) do processo do app, dos
filhos e dos processos `com.apple.WebKit.*` com pid ausente no retrato de
antes da partida — os WebKit pré-existentes são de outros apps e ficam fora;
"parado" é 2 s depois de `primeira_pagina_pdf`.

| partida | spawn→`primeira_pintura` | spawn→`primeira_pagina_pdf` | memória parado |
|---|---|---|---|
| 1 | 430 ms | 530 ms | 347 MB |
| 2 | 423 ms | 523 ms | 424 MB |
| 3 | 417 ms | 535 ms | 372 MB |
| **mediana (faixa)** | **423 ms (417–430)** | **530 ms (523–535)** | **372 MB (347–424)** |

Rolagem automática (1 partida com `SUMMA_NATIVO_ROLAR=1`):
`primeira_pagina_pdf`→`rolagem_fim` em **34,4 s** (o piso dos passos de
16 ms já é ~22 s; o resto é renderização esperada de cada tela), memória de
321 MB parado → **523 MB** depois da rolagem completa.

O que limita estes números (ler antes de comparar): a máquina estava sob
carga durante toda a série (load de 1 min entre 8,8 e 12,5 — outra thread
buildando e medindo GPUI/Summa), então os tempos são teto, não piso. O RSS
somado conta as páginas compartilhadas em cada processo: numa sonda,
o app marcou 119 MB de RSS contra 37 MB de footprint (dirty) do `footprint`,
e o WebContent 275 MB de RSS — a soma infla o uso real, mas é a conta que
REGRAS.md pede (todos os processos do app); a oficial pode preferir
footprint. A série mediu o binário antes do fix de ancoragem do "ir para a
página" (abaixo); o fix não toca a partida — a primeira montagem usa a mesma
largura disponível (802 px, ainda sem scrollbar) — então estes números
valem para o binário final. A medição oficial, com repetições e controle de
carga, é de outro agente contra os mesmos eventos.

Tamanhos da release: `.app` **14,50 MiB** (14.844 KiB em disco), `.dmg`
**6,30 MiB** (6.606.111 bytes).

## Medição com a ferramenta comum (fase 0)

`../medidas/medir.mjs` sobre o mesmo `.app` release, 1 aquecimento + 7 medidas
(0 inválidas, carga de 1 min 3,3–5,1 registrada por rodada, janela visível).
Amostras em `../medidas/resultados/tauri.json`; tabela completa, divergências
contra a sonda preliminar acima e ressalvas em
[RESULTADO-MEDICAO.md](RESULTADO-MEDICAO.md). Manchetes (mediana morna):

| Medida | Tauri (comum) | Summa 1.5.3 (comum) |
|---|---|---|
| spawn → primeira pintura | 443 ms [435–458] | 1133 ms [1112–1247] |
| spawn → 1ª página do PDF de 1000 pp. | 543 ms [536–559] | 1171 ms [1148–1285] |
| Memória parado (idle) — footprint | 249,0 MB (sonda sem rolar, n=3) | 455,9 MB |
| Memória pós-rolagem — footprint | 638,1 MB [616,5–653,5] | 804,9 MB [789,5–821,3] |
| CPU na rolagem | 28,7 s (79,7%) | 74,1 s (106,1%) |

Atenção ao "parado" da sessão principal: no contrato genérico o app rola
sozinho e o checkpoint de 10 s cai no meio da rolagem (footprint transitório
do WebContent de 1,7 GB, liberado ao fim da passada) — o idle que vale é o da
sonda `--sem-rolar`. Detalhe, causa e por-PID em RESULTADO-MEDICAO.md. A
preliminar acima concorda com a comum na partida (±5%), na rolagem e no RSS
pós-rolagem (523 × 529 MB); diverge no parado porque media a 2 s da página,
com RSS, sem aquecimento descartado.

## O que quebrou no WKWebView (contra o Chromium do Electron)

Verificado rodando (com foto em `capturas/` onde coube):

- **Worker do pdf.js**: o worker de módulo (`pdf.worker.mjs` emitido pelo
  Vite como asset) **funcionou** no WKWebView — a primeira página e a
  rolagem pintam. Sem ele o `getDocument` cairia para o modo fake-worker,
  lento; a captura da página 1 e a rolagem completa são a prova.
- **Canvas 2D e `Intl.Segmenter`**: renderização de página no canvas DPR e
  o segmentador do `pdf-find.mjs` copiado funcionaram (busca acha e destaca
  as 3 ocorrências).
- **CSS**: o layout flex/grid, variáveis por tema e a camada de texto do
  pdf.js foram sem tropeço. O CSS do leitor aqui é mínimo e novo; o
  `style.css` da Summa inteira não foi portado, então classes que a Summa
  estiliza em dezenas de folhas não foram exercitadas — lacuna declarada,
  não evidência de quebra.
- **KaTeX/marked/DOMPurify**: o pipeline copiado pintou as cinco fórmulas
  (inline e bloco, incluindo `pmatrix`) no WKWebView; o marcador de
  fórmula aberta no stream aparece durante a digitação.
- **Scrollbar clássica reserva largura**: no WKWebView a scrollbar do
  viewport ocupou 17 px (`clientWidth` 802 → 785 quando ela apareceu). A
  primeira versão media a largura disponível pelo `clientWidth`, remontava
  as casca quando a scrollbar surgia e o "ir para a impressa 700" parava
  **16 páginas adiante** (física 726), com o modelo certo no instante do
  salto — a deriva vinha da remontagem posterior. Correção no código novo:
  largura disponível pela largura externa (`offsetWidth`, imune à
  scrollbar) e remontagem reancora na página atual. Verificado por sonda
  com log: impressa 700 cai exatamente na física 710 (foto
  `leitor-700-*`), e a impressa 3 na física 13 já caía certo antes.
- **Destaque da busca**: o fundo do `.pdf-hl` precisa ser translúcido
  neste tema mínimo — sólido, ele cobria o termo, que vem do canvas sob a
  camada de texto transparente. Nas fotos o destaque cobre o termo
  legível, com a última letra (`o` de `quaterniao`) fora da marca — é a
  saída do fatiamento por spans do `pdf-find.mjs` copiado, observada e não
  investigada além.
- **GeoGebra**: ver abaixo.

Não verificado (só leitura de documentação ou fora da fatia): impressão,
acessibilidade por teclado/leitor de tela (ver "falta"), `backdrop-filter` e
`:popover-open` do Electron (não portados), notificações, câmera/microfone.

## GeoGebra no WKWebView

A Summa embute o applet numa `WebContentsView` nativa **por cima** do DOM
(`geogebra-host.cjs`), com retângulo sincronizado por `sendGgbRect`, sessão
própria com guardas de permissão/rede e — com o pacote baixado — o protocolo
`mesa-ggb://` servindo os arquivos offline (`geogebra-pack.cjs`).

No Tauri/WKWebView o `ggb.html` copiado roda **num iframe da página**, em
modo online. O que mudou:

- **Overlay nativo → iframe.** Não há segunda WKWebView sobreposta: o iframe
  é o embed natural aqui, então somem a sincronia de retângulo, o congelamento
  em foto durante arrasto do divisor e a lista de overlays que escondem a
  view. O resize é do layout, sem o reload do applet que a view nativa exige.
- **Offline não portado.** O `mesa-ggb://` (protocolo que serve o Math Apps
  Bundle baixado com consentimento) não existe; sem pacote, a Summa cai para
  a web, e aqui é só a web. Portar exigiria um esquema URI customizado no
  Rust servindo a pasta do pacote + o fluxo de download/hash — fora da fatia.
- **Sessão e guardas não portadas.** Sem `partition` própria nem
  `guardPermissions`/`guardPage`; o iframe usa `sandbox` mínimo e o CSP do
  protótipo é aberto (documentado no `index.html`).
- **Snapshot/tutor não portados.** Nada de `setBase64` de restauração, ponte
  HTTP do tutor nem quadro por matéria: o applet abre limpo.

O applet **carrega e desenha inteiro no WKWebView**: as fotos
`geogebra-claro/escuro` em `capturas/` mostram a Suíte (grade com eixos,
campo de entrada, Álgebra/Ferramentas/Tabela/Planilha) na aba de 430 px —
UI do applet sempre clara, nos dois temas do app. O estado "Carregando…"
do `ggb.html` (20 s de prazo) é a falha conhecida quando não há rede na
primeira abertura; sem rede o iframe mostraria esse estado, não o applet.

## Testes

- `npm run test:janela` (Etapa A.2): 8 casos contra o `.app` release
  empacotado — eventos do contrato, salto para a impressa 700 (física
  710), contador de busca `1 de 3`, streaming do chat com as fórmulas,
  GeoGebra carregado e temas; fotos em `testes-janela/saida/`. Ver
  `testes-janela/README.md` (e `TENTATIVA-DRIVER.md` para o driver que
  o macOS não tem).
- `npm test` (Node, sem Tauri): 13 testes de comportamento do calço
  (`readPDF`, labels, erros com recebido/esperado) e da ponte com o
  `find.core.js` (contador "1 de 3", ciclo/nextHit do Bend nas páginas
  físicas 13/360/710, termo novo e recuo). Esperados derivados da regra de
  `BEND.md`, não da saída do código.
- `cargo test` no Rust: 2 testes do base64 do `ler_pdf` (vetores conhecidos
  e comprimento sobre os 256 bytes).
- O resto é prova por execução: app release rodando, eventos no stdout e
  capturas olhadas uma a uma.

## O que falta para o Tauri chegar na Summa de hoje

Só leitura de documentação, salvo onde está marcado **[verificado]**:

- **Atualizador assinado**: o Tauri tem plugin de updater com assinatura
  (chave pública no config, artefato assinado no release) — existe, mas o
  fluxo da Summa (zip de `git archive`, chave própria, rehearsal) teria de
  ser reescrito; nada foi exercitado aqui.
- **Instalador nos três sistemas**: etapa A.3 em
  [RESULTADO-INSTALADORES.md](RESULTADO-INSTALADORES.md) — macOS agora tem
  `.app`/`.dmg` **assinados e verificados** (`codesign --verify` ok) com a
  identidade local, boot provado a partir da cópia saída do `.dmg`;
  notarização continua sem credencial (o que falta está provado lá).
  Windows (NSIS/MSI) e Linux (AppImage/deb/rpm) foram tentados em cross
  daqui e bloquearam na toolchain (saídas exatas lá); o caminho é o
  workflow `.github/workflows/summa-nativo-tauri-builds.yml`. SmartScreen
  no Windows segue não testado.
- **Acessibilidade**: o HTML copiado já traz `aria-*` das molduras do Bend,
  e o WKWebView expõe a árvore ao VoiceOver — mas sem medição de teclado,
  foco e leitor de tela tela a tela (o equivalente ao `accessibility` que a
  Summa exercita); não verificado além das fotos.
- **i18n PT/EN**: os catálogos copiados são os mesmos da Summa e o
  `ui-text.mjs` troca em runtime; aqui o idioma inicial é pt-BR fixo pelo
  calço (`initialLanguage`), sem a resolução pelo SO/preload da Summa. A
  troca em si é o código copiado, exercitado só em pt-BR.
- **Testes de janela**: a Summa usa Playwright dirigindo o Electron
  (`desk/tests/*-ui.mjs`). No Tauri/macOS **não há driver**: o
  `tauri-driver` 2.2.0 responde "not supported on this platform" (só
  serve Linux/Windows) — tentativa real com saídas em
  `testes-janela/TENTATIVA-DRIVER.md`. A cobertura mínima do janela
  empacotado é o harness de `testes-janela/` (`npm run test:janela`):
  processo/env/eventos/screenshots com espelho de estado em debug.
  Gestos, teclado e acessibilidade continuam fora — ver limites no
  README do harness.
- **Linux (WebKitGTK)**: o Tauri no Linux usa WebKitGTK — outro motor, com
  suas diferenças de CSS/API e de worker; não verificado (só macOS aqui).
  A declaração completa do que foi/não foi verificado está em
  [RESULTADO-INSTALADORES.md](RESULTADO-INSTALADORES.md) §5.
- **Etapa B.1 (casca/boot)**: a janela abre o
  renderer real 1.5.3 (`casca.html` + `casca-real/`, cópia de
  `desk/index.html`+`desk/src/`) sobre o shim mínimo de `window.desk`
  (`casca-real/shim-boot.mjs`, stub nomeado para o resto) até a primeira
  pintura da mesa, com config na pasta de dados de produção
  (`Mesa de Estudos` por plataforma; R16). No release de produção a casca
  real é sempre ligada; em build de harness (`prova-harness`/debug) só
  `SUMMA_NATIVO_CASCA=0` explícito abre a fatia/calço, e
  `SUMMA_NATIVO_CASCA_DIR` isola a pasta nas provas. Detalhes, inventário dos 172 hosts e paridade em
  [RESULTADO-B1.md](RESULTADO-B1.md).
- **Fora da fatia, sem porte**: o resto do renderer (`pdf.mjs` completo com
  notas/zoom/rotação/divisor, chat real com IPC do tutor, MCP, agentes),
  upload/download, impressão, notificações, always-on-top, menus nativos,
  `mesa-ggb://` offline e o snapshot do GeoGebra. O calço teria de crescer
  para cada um — a conta de reaproveitamento acima é da **fatia**, não da
  Mesa inteira.
