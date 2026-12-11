# B.11 fatia 12 — runtime de peças (nº 7) e `ler_pdf`/`ler_caderno`/`ler_livro` completos (nº 10)

Fecha duas DECISÃOs devolvidas pelo Duet como trabalho de porte (nenhuma é
diferença aceita): nº 7 (runtime de peças: `criar_peca`/`ver_peca` recusavam
na janela) e nº 10 (`ler_pdf` só lia o corpus isolado, `ler_caderno`
recusava nomeado, `ler_livro` devolvia o mínimo sem registrar a sessão
`BOOK_ONLY`). Renderer fiel em `casca-real/src/` intacto: nenhuma edição.

## 1. Nº 7 — peças executam o roteiro de verdade

O kit de roteiro vendorizado (`src/quadro/kit-roteiro/`, byte-fiel) tem
fábricas puras de DOM (`estruturas`/`gravador`/`inspecionar`/`palco`), então
o executor roda o roteiro com o kit puro: mesma gravação dupla, mesmos
avisos e mesmos bloqueios da 1.5.3. Onde o CSP da casca bloqueia o
`new Function` local (webview), a gravação roda num documento de análise
temporário servido pelo protocolo `mesa-activity://` (lib inline, roteiro
como código literal) e volta por postMessage — o mesmo conceito da janela
oculta sandboxada da fiel (`activity-preview.cjs`), fora da loja de
atividades (`casca-real/shim-boot.mjs:1349`, `inspecionarPecaExecutor12`).

| Superfície | 1.5.3 (`/tmp/summa-nativo-ref/desk/`) | Porte |
|---|---|---|
| `normalizePeca` | `activity-store.cjs:88` | `casca-real/peca-shim.mjs:56` |
| `pickPiecePayload` | `activity-piece.cjs:16` | `casca-real/peca-shim.mjs:99` |
| `pickPieceViewPayload` | `activity-piece.cjs:32` | `casca-real/peca-shim.mjs:121` |
| `checkPiece`/`inspectPiece` | `activity-preview.cjs:229`/`:174` | `casca-real/peca-shim.mjs:283`/`:256` |
| `roteiroBody`/`libRoteiro` | `activity-document.cjs:103` | `casca-real/peca-shim.mjs:236` (+ `montarLibRoteiro`) |
| rota do executor | host Electron (janela oculta) | `casca-real/shim-boot.mjs:1030` (publicar), `:1047` (ver) |

- Publicar: pick fiel → `verificarRoteiro` (gravação dupla; recusa com os
  avisos bloqueantes juntos, o mesmo texto) → `activityPublishPreview` na
  loja com o documento do kit (lib do roteiro embutida inline no documento
  em vez de servida por `mesa-activity://lib/quadro-roteiro.js` — transporte
  do porte; o resultado visível é o mesmo).
- Ver: por `pecaId` lê a última versão publicada da loja; inline aceita a
  peça inteira ou `{peca, entradas}` no formato fiel (entradas-objeto são a
  definição; entradas-string são o override). Devolve passos/avisos/quadros
  do `inspecionar` do kit.
- Determinismo fiel do kit: `Math.random` e `Date` são semeados pelo
  gravador (`gravar.mjs:14-34`), então roteiro com `Math.random()` roda igual
  nas duas gravações nos dois lados; a divergência vem de estado fora do
  roteiro (o teste usa um contador no `globalThis`).

## 2. Nº 10 — os três `ler_*` completos

### `ler_pdf` (binário via pdf.js)

Autorização no Rust (`casca_pdf_resolver`, `src-tauri/src/estudo.rs:876`)
espelhando `resolveTutorPdf` (`pdf-read-path.cjs:199`): caminhos exatos só
por inteiro; a biblioteca libera a pasta irmã. Os bytes vêm pelo `ler_pdf`
existente e o texto/páginas saem do pdf.js da janela
(`casca-real/pdfpagina-shim.mjs:563`), porta de `pdf-page-glyphs.cjs`,
`pdf-page-view.cjs` e `pdf-page-text.cjs` da fiel: composição de acentos
OT1, classificação da página (texto/scan/figura/fórmula), cortes e a visão
(girar/recorte/ampliar/marcas validados no mesmo formato). Rota:
`shim-boot.mjs:1088`.

### `ler_caderno` (parser do `.xopp` + Xournal++)

A fiel lê o `.xopp` por parser próprio e renderiza a página pelo CLI do
Xournal++ (`src/extensions/summa-mcp/notebook-tool.mjs:58`, 120 DPI, prazo
de 15 s com kill, stderr descartado). O porte espelha: parser e lista
branca do fundo no JS (`caderno-shim.mjs:84` páginas/textos/latex,
`:294` higienização, `:431` fluxo completo com as recusas fiéis — lista
conhecida, página inválida/inexistente, DOCTYPE/ENTITY, fundo PDF não
autorizado virando branco); gzip/stat/leitura/spawn nos comandos Rust
(`estudo.rs:1007`, `:1023`, `:1040`, `:1083`). Rota: `shim-boot.mjs:1140`.
Caminhos POSIX (o porte é macOS).

### `ler_livro` (portão completo + BOOK_ONLY)

`livroLeituraTutor` (`livros-shim.mjs:915`) porta `criarLeituraTutor`
(`src/livros/tutor-leitura.cjs:36`): `podeLer`/`podeLerResposta` do núcleo,
motivos `pagina`/`adiantada`/`resposta`, sumário sempre, tentativas =
`attempts.length`, marca de fórmulas. O `livrosTutorAbrir` registra a
sessão `BOOK_ONLY` no executor (`registrarSessaoLivroBookOnly`); sem ela, a
rota `book-page` (`shim-boot.mjs:1174`) devolve a recusa fiel da ponte
(`err.bridge.notAuthorized`). A camada MCP honra o `error` da ponte no
`ler_livro` (uma linha em `mesa-mcp.mjs`, ver conflito abaixo). A sessão
opencode do livro continua o transporte fake da B.3 (DECISÃO B.7 nº 1,
fora deste recorte).

## 3. Sondas e saídas reais

Suítes finais (saída real, após a última edição de código):

- `npm test`: **206 pass / 0 fail** (baseline da fatia: 185; +21 testes
  novos em `tests/casca-b11-fatia12.test.mjs`).
- `cargo test` pela trava
  (`CARGO_TARGET_DIR=$HOME/Library/Caches/summa-nativo/target-tauri ../../comum/pesado.sh cargo test`
  a partir de `src-tauri/`): **84 passed / 0 failed / 1 ignored**
  (baseline: 83 passed; +1 teste novo `pdf_sem_decoracao_casos` em
  `src-tauri/src/estudo.rs`).

Capturas lado a lado da peça sintética publicada pela rota real de cada
lado (`capturas-prova-b11f12/`):

- Fiel isolada (`scripts/capturar-153-b11f12.mjs`): peça semeada na loja
  da cópia isolada com a API do próprio host (`activity-store.cjs`) e
  registrada pelo `desk.activityRead` do preload no escopo do boot;
  documento `mesa-activity://` em tela cheia nos dois temas,
  conferido olhando: título, código-fonte, vetor com notas, slider
  `1 / 2`, entrada `alvo=5`. Limite da fixture: a publicação da fiel
  não passa pela medição `prv-` da janela oculta (o preload não expõe
  publicar spec direto), então o documento publicado é o da mesma
  loja/`activity-document.cjs` que o card embute, sem o `recordPiece`
  da prévia.
- Porte (`scripts/provar-tauri-b11f12.mjs`, sonda `peca12`): a sonda
  publica a peça sintética pela rota real `piece-publish` do executor
  (análise da peça pela moldura `mesa-activity://` temporária, ver §2)
  e abre o documento gravado em tela cheia nos dois temas, conferido
  olhando: o par é visualmente idêntico ao da fiel (título, código,
  vetor, nota, slider `1 / 2`, entrada `alvo=5`). Arquivos:
  `153-b11f12-peca-{claro,escuro}.png` ×
  `casca-b11f12-peca-{claro,escuro}.png` em `capturas-prova-b11f12/`.

## 4. Testes

Arquivo novo `tests/casca-b11-fatia12.test.mjs` (21 testes, todos verdes
na suíte final acima):

- Nº 7: `normalizarPeca` fiel (kit, tetos, campos nomeados com
  valor+formato); `criar_peca` publica e executa de verdade;
  `ver_peca` inspeciona (passos/avisos/quadros determinísticos);
  negativos fiéis bloqueantes (roteiro não determinístico, erro de
  execução, linha fora do código) nos mesmos casos do kit
  (`inspecionar.mjs`/`gravar.mjs`); integração criar → inspecionar
  pelo executor com o fake da ponte.
- Nº 10 `ler_pdf`: texto de página do PDF binário pelo caminho pdf.js
  do porte (glifos, faixa de páginas, visão), autorização do caminho
  no Rust espelhando `resolveTutorPdf`, negativos sem decoração.
- Nº 10 `ler_caderno`: parser do XML do `.xopp` (gzip via leitura
  Rust), textos e LaTeX das páginas, recusa de DOCTYPE, lista branca
  de fundos higienizada — os mesmos casos da fiel.
- Nº 10 `ler_livro`: portão completo de `criarLeituraTutor` (um a um),
  sessão `BOOK_ONLY` registrada por `livrosTutorAbrir`, recusa
  `err.bridge.notAuthorized` sem ela, `ler_livro` honrando o `error`
  da ponte na camada MCP.

Rust: +1 teste (`pdf_sem_decoracao_casos`, 84 passed/0 failed/1
ignored no total).

## 5. Limites honestos

- `ver_peca` não devolve captura: a fiel fotografa a folha na janela oculta;
  o executor não tem janela oculta para a folha. O resultado textual
  (passos/avisos/quadros) é o do mesmo `inspecionar`.
- A lib do roteiro vai embutida inline no documento da peça em vez de
  servida por `mesa-activity://lib/quadro-roteiro.js` (transporte do porte).
- `ler_caderno` usa caminhos POSIX e o binário `xournalpp` do PATH quando
  nenhum caminho é configurado (como na fiel no macOS).
- Correção adjacente medida nesta fatia: a fábrica do cartão
  (`cartao-atividades-shim.mjs`) capturava `ajudantes` na criação; criada
  pela semente do boot antes de o ESM do renderer publicar
  `__summaB7`, guardava o fallback vazio e o publish derrubava em
  `documentThemeCss`. Agora resolve tardiamente (Proxy sobre o global).
  A sonda `peca12` também repete o invoke inicial enquanto ele lançar
  (corrida de boot conhecida da fatia 5).
- Conflito nomeado com a fatia 11: a linha do `ler_livro` em
  `src-tauri/src/mesa-mcp.mjs` (honrar `dados.error`) pode colidir no merge;
  é uma linha, sem reescrita de área alheia. As DECISÃOs nº 6/8/9 da fatia
  11 não foram tocadas.

## 6. Marcação proposta no PARIDADE

- B8#9 (catálogo MCP `mesa` completo) continua **[~]**: a fatia 12
  fecha as DECISÃOs nº 7 (runtime de peças) e nº 10 (`ler_pdf`,
  `ler_caderno`, `ler_livro` completos) com testes verdes e capturas
  lado a lado nos dois temas conferidas; restam nº 6 (screenshots do
  medidor), nº 8 (figura do plot) e nº 9 (diálogo de revisão), da
  fatia 11. B8#9 só vira `[x]` com as três `ler_*` completas provadas
  **e** o executor das 17 ferramentas inteiro.
- Item "Atividades e peças" já `[x]`: a DECISÃO B.7 nº 3 herdada (o
  runtime de peças no executor) fica fechada por esta fatia; a
  contagem do PARIDADE não muda (39 `[x]`, 10 `[~]`).
