# RESULTADO — Fatia B.11 editor P2 (achados 8–17 da revisão da área editor/tinta)

Porte Tauri em `summa-nativo/` (branch `summa-nativo/fase-1`). Base:
`edce230` + merge local da fatia P1 (`befd73a`+`4798920`, merge `ae0db43`
nesta branch de trabalho) — a P1 não foi mesclada à `fase-1` antes desta
fatia; o orquestrador mescla P1 → `fase-1`, depois esta branch. Host de
referência: Summa 1.5.3 em `/tmp/summa-nativo-ref` (só leitura, intocado).
Revisão conferida: `REVISAO-B11-AREA-EDITOR-TINTA.md` (branch
`t3/revisao-b11-editor-tinta`, `b0a75e6`), achados 8–17 — lida por
`git show`, não mesclada, mesmo padrão da P1.

**Veredito geral:** dos 10 achados, **8 eram divergência real e foram
corrigidos** (8, 9, 10, 12, 13, 14-chat, 15-porte, 16, 17); **2 eram
não-divergência no cotejo com a 1.5.3** (11 e a metade «painel» do 14) e
ficaram só pinados em teste; o 15 tinha metade fiel (anotações) que a
revisão mandava «canonicalizar tudo» e foi pinada igual. Nenhum arquivo
de `casca-real/src/` tocado; `verify:fidelidade` verde. Prova visual/GUI
não foi feita (pendência com dono no §Limites).

## Escopo e método

- Sonda antes/depois (`/tmp/probe-editor-p2.mjs`, descartável) com boot
  real do shim e fakes nomeadas para o invoke Tauri (arquivo em
  `/tmp/probe-…`, fora do repo): 9 de 10 linhas JS viraram; achado 11
  inalterado (paridade). A sonda é evidência, não teste comprometido.
- Regressões comprometidas no padrão das fatias: o novo
  `tauri/tests/casca-b11-editor-p2.test.mjs` (boot real + fábrica do
  estudo, fakes nomeadas em `Map` por comando), ajuste do fake em
  `tauri/tests/casca-pdf.test.mjs` (o «configurado» não responde mais) e
  testes Rust em `lib.rs`/`estudo.rs`.
- Arquivos tocados: `casca-real/estudo-shim.mjs`, `casca-real/shim-boot.mjs`,
  `src-tauri/src/lib.rs`, `src-tauri/src/estudo.rs`, `casca.html`
  (regenerado por `scripts/gerar-shim-casca.mjs`).

## Achado a achado

### 8 — «Abrir PDF…» responde sintético sem diálogo · CONFIRMADO, corrigido

`casca_abrir_pdf` tinha ramo `sintetico-configurado` que devolvia o caminho
configurado sem abrir diálogo — comportamento inexistente na fiel, onde
`dialog.showOpenDialog` é sempre chamado (`pdf-host.cjs:37`). Corrigido:
sempre `janela::casca_escolher` (diálogo nativo); o rótulo da origem vem
da fn pura `via_abertura_pdf` (`dialogo`/`dialogo-costura`). A costura de
prova `SUMMA_NATIVO_CASCA_ESCOLHA` segue *dentro* de `casca_escolher`
(`janela.rs`/`escolha_da_costura`, intocados) — só é exercida quando o
diálogo roda com a variável posta. Teste Rust `origem_eh_sempre_dialogo`
pina a fn pura; teste Node (`casca-pdf.test.mjs`) prova que a escolha do
diálogo (≠ configurado) é a que o boot concede e lê. Limite: o diálogo
nativo real não foi exercido (ver §Limites).

### 9 — Rótulos de página sem teto, escrita não-atômica, corrupção silenciosa · CONFIRMADO, corrigido

Três metades, espelhando `pdf-page-labels.cjs` da fiel:

- **Portão e teto:** `pdfPageLabelsSave` agora exige o caminho concedido
  no conjunto do leitor (conjunto `validPdf` fiel; vive no JS do boot) —
  caminho nunca aberto recusa `err.pdf.pick` antes de descer; teto de
  **2000 chaves novas** no Rust (`ROTULOS_MAX_ENTRADAS`), com a mesma
  recusa nomeada (`rotulos: mapa acima de 2000 entradas novas (recebido
  N)`) — chave já existente não conta, como na fiel
  (`if (!has && size >= 2000) throw`).
- **Corrupção:** arquivo ilegível não é mais tratado como vazio limpo em
  silêncio: `mapa_rotulos_de` devolve `(mapa, corrompido)`; o *get* segue
  vazio (leitura da fiel também engole), e o *save* quarentena para
  `rotulos-pagina.corrupt-<millis>.json` antes de regravar, espelhando a
  loja de notas da fiel.
- **Escrita:** via `config::gravar_atomico` (tmp + rename, como a fiel).

Regressões: Rust (teto, corrupto→quarentena, get limpo) e Node (portão do
save recusa não-aberto; save válido grava e relê).

### 10 — Salvar/desfazer sem conferir o escopo lido · CONFIRMADO, corrigido (com desvio pinado)

A fiel captura `noteScope`/`state.pdfPath` na leitura e recusa
salvar/desfazer se o escopo corrente divergir
(`annotations.cjs:22,281,294`). O porte capturava nada. Corrigido no
espelho: `studyNotesRead` captura `escopoCapturado`; `Save`/`Undo`
conferem e recusam com mensagem nova traduzível
(`err.study.sessionChangedSave/Undo`) quando divergir. Dep nova opcional
`textosSessaoMudou` no boot (fallback pt; o boot real injeta os dois
idiomas de `strings.mjs`). Desvio honesto: antes da primeira leitura a
captura é vazia e o porte é **leniente** (a fiel recusaria) — pinado em
teste (`leniente antes da leitura`) e registrado como DECISÃO 1: o
renderer real lê no painel antes de salvar, e recusar de fábrica
quebraria saves legítimos de `casca-estudo`/`casca-selecao-tinta` sem
ganho alcançável hoje. Regressões: ler→trocar sessão→recusa nos dois
(idiomas); token vivo desfaz.

### 11 — Evicção de escopos por `persistedAt` · NÃO-DIVERGÊNCIA, pinado

A revisão alegou que o porte evicta por tempo e a fiel por ordem de chave.
Cotejo: `persistedAt` **não existe** na fiel (busca na árvore toda: zero
ocorrências); o `persistScope` fiel (`annotations.cjs:258-275`) evicta por
ordem de `Object.keys(...)` pulando a chave corrente — exatamente o que o
porte faz (`chavesEscopo.slice(0, excedente)` em `estudo-shim.mjs`); o teto
`MAX_SCOPES=500` é o dos dois lados. Sem mudança de código; teste
`eviccao por ordem de chave e teto 500` pina a paridade (a mais antiga sai,
a corrente fica mesmo sendo a mais nova no mapa).

### 12 — `revealCourseFolder` sem efeito · CONFIRMADO, corrigido

Era stub `() => {}` no boot. Espelho fiel: `shell.openPath(pdfDir)`
(`pdf-host.cjs:28-35`). Corrigido com comando Rust real
`casca_curso_pasta_abrir` (`/usr/bin/open`, status checado, recusa nomeada
de pasta ausente/não-diretório via `pasta_abrir_validar`) chamado com
`configCasca.dir` — o espelho do `courses[0].path` do porte (DECISÃO P1
nº 1: a raiz real do curso é fatia própria, fora do escopo). Sem pasta
configurada, o JS recusa com `err.pdf.noFolder` (pt/en) antes de descer.
Regressões: Rust (`pasta_abrir_validar_recusas_nomeadas`) e Node (invoke
recebe a pasta; sem pasta recusa sem invocar). Limite: o Finder real não
foi aberto — dono «fatia de capturas» (§Limites).

### 13 — Restauração sem sanitizar `pdfDark`/`pdfRotations` · CONFIRMADO, corrigido

A fiel sanitiza no `init` (`desk-state-sanitize.cjs`:
`pdfDark ∈ {invert,soft}` senão `'invert'`; rotações só entradas simples
com `__proto__`/vazia barradas e giro ∈ {0,90,180,270}, normalizado ≠ 0).
O porte restaurava cru. Corrigido no `init` do boot, logo após o restore,
com o composto fiel (sanitize + `rotationNormalize` do núcleo,
`pdfpageview.core.js:601-609`) em `sanitizarLeitorRestaurado`. Regressão
no boot real: mundo com `pdfDark:'sepia'`, rotações com `__proto__`,
giro 45, giro -90 e 0 → restaurado `{invert, {a:270}}`. Cobertura
comprometida é de **um mundo de boot** (a sonda teve o mesmo caso); o
ramo suite completo fica pinado pelo desenho, não por matriz de testes.

### 14 — Drop: mapa por nome colide homônimos · PARCIAL (chat sim, painel não)

A revisão afirmou que a fiel faz loop sobre todos os arquivos nos dois
superfícies. Cotejo: **no painel a fiel pega só o primeiro** —
`pdf-drop.mjs:66 onDrop(files[0])`; o loop da fiel existe só no chat
(`chat-drop.js` itera e resolve cada arquivo). Então:

- **Painel: mantido e pinado** (primeiro arquivo vence; o segundo nem é
  lido) — não-divergência, contra o texto da revisão.
- **Chat: corrigido.** O mapa por basename perdia homônimos e o segundo
  lia o arquivo do primeiro. Agora fila FIFO por nome
  (`pendentesChatPdf`, `pendenteSolto` = primeiro da fila), com consumo
  de slot também no caminho carimbado — a ordem de entrega vence.
  Regressões: dois `a.pdf` de pastas distintas no chat leem seus bytes
  na ordem; abrir de novo via fila também.

### 15 — Portão do leitor tolerante (`../`, `//`, NFD) · CONFIRMADO no porte, corrigido por superfície

Cotejo por superfície (a revisão sugeria canonicalizar tudo; a fiel não):

- **Anotações:** a fiel compara só com `path.resolve` — sem realpath, sem
  NFC (`annotations.cjs:241-246`). O léxico do porte é equivalente para
  caminhos absolutos. **Sem mudança; pinado igual** (variante `../`
  resolve para o aberto e é aceita nos dois lados).
- **Tutor:** a fiel usa realpath + NFC/NFD (`pdf-read-path.cjs`); o porte
  já espelha via `casca_pdf_resolver` (canonicalize dos dois lados) —
  sem mudança.
- **Portão do porte (o achado):** `readPDF` aceitava variante lexical
  (`/curso/../curso/a.pdf`, `//`, NFD) do caminho aberto, onde a fiel
  exige o caminho **exato** (`validPdf`, `boot-host.mts:247`). Corrigido:
  portão exato-após-NFC (`chaveLeitorPdf`/`caminhoLeitorAutorizado`, usos
  em `readPDF` e nos rótulos), com a mesma chave dos conjuntos concedidos
  (`normalizeKey`). Variante lexical agora recusa `err.pdf.pick` nos dois
  lados do portão. Fecha a DECISÃO P1 nº 3 (convergência do portão).

### 16 — Loja de notas: teto e link tratados diferente · CONFIRMADO, corrigido (com resíduo)

- **Teto 4 MiB:** a leitura JS agora espelha o `MAX_STORE_BYTES` fiel —
  acima de 4 MiB classifica corrupção (quarentena + revarredura), em vez de
  deixar o Rust devolver erro cru. Fecha a DECISÃO P1 nº 6 no lado da
  leitura.
- **Link simbólico:** `ler_estudo` recusa **só** `pdf-notes.json` quando é
  link (erro nomeado com «link simbólico»); os demais arquivos seguem sem
  a checagem (o `config.rs` fiel recusa qualquer arquivo por link, mas o
  porte só tem o caso da loja na superfície tocada — escopo mínimo).
  Regressão Rust: link na loja recusa; link em `config.json` lê.
- **Resíduo honesto:** o teto Rust de **escrita** (8 MiB) fica como guarda
  externa. A fiel escreve acima de 8 MiB e corrompe na leitura seguinte;
  o porte recusa a escrita. Inalcançável sob os tetos normais
  (500 escopos × 500 notas) — registrado como DECISÃO 2.

### 17 — Id de anotação sem prefixo `n-` · CONFIRMADO, corrigido

A fiel gera `n-${randomUUID()}`; o porte gravava o UUID cru. Corrigido no
`add` do estudo (`novoIdAnotacao()`). Regressão: id criado casa
`/^n-[0-9a-f-]{36}$/`.

## DECISÕES

1. **Achado 10 leniente pré-leitura** (captura vazia antes do primeiro
   `read`): desvio pinado, não espelho estrito da fiel. Dono: revisão
   seguinte da área, se quiser fechar.
2. **Achado 16, teto de escrita do Rust (8 MiB)** como guarda externa:
   resíduo inalcançável sob os tetos normais. Dono: revisão seguinte.
3. **Convergência do portão (DECISÃO P1 nº 3) — fechada** pelo achado 15:
   um portão só, exato após NFC, nas três superfícies do porte
   (leitor, rótulos, anotações equivalentes por `resolve`).
4. **Teto único da loja (DECISÃO P1 nº 6) — fechada na leitura** (4 MiB ⇒
   corrupção); a guarda de escrita é a DECISÃO 2 acima.
5. **Numeração P2 diverge entre documentos**: o §«P2 da revisão» do
   `RESULTADO-B11-EDITOR-P1.md` lista itens de outra leva (i18n do boot,
   Undo, sessions pré-P0…); esta fatia seguiu a numeração da
   `REVISAO-B11-AREA-EDITOR-TINTA.md` (8–17), que é a da tarefa. Os itens
   da lista da P1 não foram tratados aqui — ficam registrados para a
   fatia dona deles, se ainda couberem.

## Limites honestos

- **Prova visual/GUI não feita** — dono: **fatia de capturas/sonda GUI da
  B.11**: diálogo nativo real do achado 8, Finder real do 12, drop real
  no WKWebView do 14 (os testes entram pelo ouvinte Tauri sintético, não
  pelo gesto), par abrir→anotar nos dois temas.
- **Achado 8 sem teste Rust de integração do diálogo**: a prova Rust é a
  fn pura `via_abertura_pdf` + o teste Node de que a escolha do diálogo
  (≠ configurado) é honrada e concedida. O diálogo nativo real só a sonda
  GUI exercita.
- **Achado 13 com um mundo de boot** comprometido: matriz completa de
  entradas (chave vazia, `constructor`, giro não-numérico) ficou no
  desenho espelhado, não em teste.
- **Achado 12, ramo sem-pasta no boot** coberto só no Rust
  (`pasta_abrir_validar`); no shim, o mundo de boot sempre tem `dir`
  configurado, então o ramo JS `err.pdf.noFolder` não tem regressão
  comprometida (a sonda pré-fix nem o alcançava).
- **Merge com a P1**: esta branch já traz a P1 mesclada; as regiões
  tocadas aqui (Save/Undo do estudo, gets de `shim-boot`) são vizinhas às
  da P1 — conflito pequeno é possível na hora do merge pelo orquestrador.
- **Achado 18 da REVISAO** (lacunas de teste) ficou fora do escopo desta
  fatia, conforme a tarefa (8–17); os testes novos cobrem parte dele de
  tabela.

## Verificação (saídas reais)

- `node --test tests/casca-b11-editor-p2.test.mjs` (novo) + suíte alvo
  P1/casca-pdf: 25 testes, 25 pass, 0 fail.
- `npm test` completo: **428 tests, 4 suites, 428 pass, 0 fail**.
- `npm run check`: exit 0 (sintaxe ok em 201 arquivos).
- `npm run verify:fidelidade`: exit 0 (**673 arquivos conferem** —
  `casca-real/src/` byte-fiel intocado).
- Sonda antes/depois: 9 linhas JS viraram (8 diálogo via fake≠configurado,
  9 teto/corrupção, 10 recusa, 12 invoke, 13 sanitize, 14 homônimos,
  15 portão, 16 4 MiB, 17 prefixo); achado 11 inalterado (paridade).
- `cargo test` (via `../comum/pesado.sh`, `CARGO_TARGET_DIR` no symlink
  `target-tauri`): **124 passed, 0 failed, 1 ignored** (`cargo-exit=0`;
  duas primeiras rodadas pegaram um erro de tipo em `casca_abrir_pdf` e
  um caminho errado no teste novo do link — corrigidos e reverdes).
