# RESULTADO B.11 — fatia 3: índice de PDF arbitrário/arXiv (B7#2) e o par do "vencendo hoje" (B7a)

Fatia 3 do fechamento de paridade 1:1 com a Summa 1.5.3 (âncora fiel em
`/tmp/summa-nativo-ref`, só leitura). Fecha **B7#2** (importação e
indexação de PDF arbitrário e arXiv, antes o erro nomeado do diálogo
real) e **B7a** (o par visual do "vencendo hoje" com os mesmos dados
nos dois lados e nos dois temas). Padrão do `RESULTADO-B11-FATIA2.md`.

## 1. O que a 1.5.3 faz

### B7#2 — importar, indexar, confirmar/publicar

- O host (`desk/livros-host.cjs:60`, `registerLivrosHost` com a dep
  `indexar` injetada) recebe `livros-importar` pela ponte e chama
  `importarDe` (`livros-host.cjs:78`): se `ocupado||pendente` devolve
  `{estado:'ocupado'}`; cria pasta temporária `.importando-` sob
  `livros/`; o `obter` grava `livro.pdf` e devolve o título — título
  nulo é `{estado:'cancelado'}`.
- O id do livro é o sha256 do arquivo: livro completo já presente →
  `{estado:'concluido', livro}` sem reindexar (dedupe); com índice
  restaurável, renomeia PDF e capa e conclui. Senão chama
  `indexar(arquivo, progresso)` (`:92`) — a janela escondida
  (`src/livros/indice-janela.cjs:35`, `window.montarIndiceLivro()`)
  roda o `montarIndice` (`src/livros/indice-livro.mjs:50`) com
  pdf.js/canvas e rasteriza a página 1 como capa.
- Se o sumário veio de títulos do texto (`origemSumario==='titulos'`,
  `indice-livro.mjs:38`), guarda o candidato em `pendente` e devolve
  `{estado:'confirmar', ...}`; `confirmar` (`livros-host.cjs:140`)
  exige id e booleano: aceito publica, senão cancela e apaga a
  temporária. Sem sumário de títulos, publica direto.
- O diálogo (`livros-host.cjs:112`): `showOpenDialog` com filtro PDF;
  cancelar é `cancelado`; o título é o nome do arquivo sem a
  extensão; o progresso sai como `{titulo, pagina:0, total:0}` e
  depois por página durante a indexação.
- arXiv (`livros-host.cjs:131` → `src/livros/arxiv.cjs`): `idDoArxiv`
  (`arxiv.cjs:21`) aceita link `arxiv.org/abs|pdf|html`, `arXiv:…` ou
  número novo/antigo — qualquer outra coisa é `{estado:'invalido'}`
  sem baixar nada. `baixarArxiv` (`arxiv.cjs:45`) faz GET
  `{base}/pdf/{id}` (base `https://arxiv.org`, UA `Summa`, timeout
  120 s), recusando HTTP não-ok (`arxiv: HTTP <status>`), mais de
  100 MB (`arxiv: PDF grande demais`) e resposta sem `%PDF-`
  (`arxiv: a resposta não é um PDF`). `tituloArxiv` (`arxiv.cjs:69`)
  busca o título na API (`export.arxiv.org/api/query`, XML
  desescapado) em paralelo com o download. Em teste,
  `DESK_TEST=1` + `DESK_ARXIV_BASE` apontam as duas consultas para um
  servidor local (`livros-host.cjs`, comentário das bases).

### B7a — a fila do dia e a identidade dos itens

- `studyReviewToday` (`desk/preload.cjs:342` →
  `desk/study-host.cjs:104` → `reviewToday` em
  `src/study-data/services.cjs:121`) monta a fila: itens com
  `due <= hoje` vencem hoje; o badge da aba e o "Para hoje" saem do
  mesmo `dueCount` do núcleo de agenda.
- A identidade do item é `sha1(keySource(item)).slice(0, ID_LENGTH)`
  (`src/study-data/review-schedule-identity.cjs:34-43`); item com id
  legado (de `legacyKeySource`) é migrado na leitura (`:54`), e o
  histórico legado é mesclado por `mergeHistory` (`:10`, com replay
  da nota quando o legado tem mais reps). Item novo nasce com
  `due` = hoje no núcleo gerado.

## 2. O que o porte faz

### B7#2

- `casca-real/livros-shim.mjs`: `idDoArxiv` portado de `arxiv.cjs`
  (exportado e testado); `importarDe`/`existeLivroCompleto`/
  `publicarLivroImportado`/`confirmacaoPendente` fiéis ao host —
  `ocupado`, temporária `.importando-`, dedupe por sha256, índice
  restaurado, `pendente` guardado e visível em `livrosListar` até a
  confirmação. `livrosImportar` usa o diálogo real da casca
  (`escolherPdf` + `ler_pdf`); `livrosImportarArxiv` valida o id no
  renderer e baixa pelo comando Rust novo; `livrosConfirmar` fecha o
  ciclo. O progresso emite `onLivrosProgresso` (fiação em
  `shim-boot.mjs`: deps `indexar`, `emitirProgressoLivro`).
- A indexação roda no documento da própria casca (WKWebView):
  `ajudantes.indexarLivro` em `casca-real/nucleos-casca.mjs` é o
  mesmo `montarIndice` + `rasterizarPagina` + `loadPdfjs` da janela
  escondida fiel — só muda a janela anfitriã, invisível ao usuário
  (DECISÃO nº 16).
- `src-tauri/src/lib.rs`: comando `casca_arxiv_baixar` com reqwest
  (rustls, mesmo grafo do updater): valida o id (`id_arxiv_valido`,
  espelho de `idDoArxiv`), GET `{base}/pdf/{id}` com UA `Summa` e
  timeout de 120 s, teto de 100 MB, conferência `%PDF-`, título pela
  API (`extrair_titulo_arxiv`, com `desescapar_xml` fiel) — os
  textos de erro são os do `arxiv.cjs`. A base configurável
  `SUMMA_NATIVO_ARXIV_BASE` espelha o `DESK_ARXIV_BASE` fiel (uma
  base para pdf e API, como no host); fora dela, arxiv.org. O
  download é Rust e não `fetch` do renderer porque o CSP da casca é
  `connect-src 'self'` (`casca.html`, `#637`).
- `casca.html` regenerado por `scripts/gerar-shim-casca.mjs`
  (idempotência conferida na fatia: "shim inalterado").

### B7a

- `casca-real/estudo-shim.mjs`: item novo nasce com `due` = hoje
  (dia local do núcleo); a migração legada fiel entrou no porte —
  `sha1(legacyKeySource(item))` reconhece o id legado e
  `mesclarHistoricoAgenda`/`replayGradeAgenda` portam o
  `mergeHistory`/`replayGrade` de `review-schedule-identity.cjs`;
  o teto de exercícios da fila foi de 80 para os 40 do núcleo, e o
  `dueLabel` passou a sair do `scheduleCore.dueCount` do núcleo
  gerado (a mesma fonte do badge). A causa da divergência da B.7
  era do porte (vencimento/identidade), nunca da semente.

## 3. Provas (saídas reais desta fatia)

- `tests/casca-b11-fatia3.test.mjs` (12 testes): o PDF sintético de
  3 páginas (gerado por `scripts/gerar-pdf-sintetico.mjs`, títulos
  20 pt e corpo 11 pt) entra pelo caminho real com pdf.js de Node,
  é indexado, publicado e o texto `termoBuscavelZebra` aparece na
  busca do corpus; dedupe por sha256 sem reindexar; cancelar limpa
  a temporária; `ocupado` com importação em curso; arXiv com fake
  (id inválido recusa sem baixar); agenda: item novo vence hoje,
  migração do id legado com merge de histórico, e a fila semeada
  dos dois lados com `vencendoHoje=2`.
- Rust: 6 testes novos do arXiv (validação do id nos formatos
  fiel, codificação da query, teto/erros fiéis) incluindo um
  servidor HTTP loopback de fixture servindo API e PDF — a rede
  real nunca foi exercitada.
- Suítes na árvore final, agora: `npm test` **155 pass / 0 fail**
  (143 anteriores + 12 desta fatia, 10,7 s); `cargo test` pela
  trava **65 passed / 0 failed / 1 ignored** (59 anteriores + 6
  desta fatia; o ignored é o Keychain real).
- GUI no `.app` empacotado (build pela trava `pesado.sh`):
  importação real do PDF sintético pela costura configurada
  (DECISÃO nº 14) → tela de confirmação com as 3 seções sugeridas →
  publicação na estante com a capa real da página 1. Fotos
  conferidas uma a uma em `tauri/capturas/`:
  `casca-b11f3-caderno-{claro,escuro}.png`,
  `casca-b11f3-confirmacao-{claro,escuro}.png`,
  `casca-b11f3-estante-antes-{claro,escuro}.png`,
  `casca-b11f3-estante-depois-{claro,escuro}.png`.
- Lado fiel 1.5.3 isolado (fonte copiada por ditto para cache
  próprio, runtime/HOME próprios, Electron do pacote — DECISÃO
  nº 13): `studyReviewToday` sobre a MESMA semente devolveu
  `due=2, total=4` (teorema 20797 atrasado, derivada 20798 hoje;
  amanhã e +3 dias fora). Os pares mostram o mesmo número dos dois
  lados nos dois temas: badge "Caderno 2", "Revisão 2", fila
  "Para hoje 1 de 2" — `153-b11f3-caderno-{claro,escuro}.png` ×
  `casca-b11f3-caderno-{claro,escuro}.png`. E a estante do lado
  fiel, semeada com a pasta `livros/` que o porte montou na
  importação, lista o "importado-teste" com a mesma capa e os
  mesmos contadores — `153-b11f3-estante-{claro,escuro}.png` ×
  `casca-b11f3-estante-depois-{claro,escuro}.png`.
- Script da prova fiel: `scripts/capturar-153-b11f3.mjs`
  (CDP na porta anunciada pelo DevTools, clique real na aba por
  `data-id`, aviso "Novidades" dispensado pelo "Entendi");
  semente compartilhada em `scripts/semente-b11f3.mjs`.

## 4. DECISÕES desta fatia (continuando a numeração da B.11)

- **DECISÃO B.11 nº 12** — O par visual da tela de confirmação da
  1.5.3 não foi produzido: o caminho fiel começa no diálogo nativo
  do Electron (`showOpenDialog`), que não é dirigível por CDP na
  prova isolada. A confirmação do porte foi fotografada nos dois
  temas e o resultado publicado tem par nos dois temas dos dois
  lados (a estante). Dono: **orquestrador (merge)**, via
  `test:janela`. Visível: sim (a superfície existe dos dois lados;
  falta só a foto do lado fiel).
- **DECISÃO B.11 nº 13** — O lado fiel rodou a fonte 1.5.3
  desempacotada sob o Electron 45.6.1 do próprio pacote (cópia em
  cache isolado): a Summa.app instalada é 1.5.2 e nenhum bundle
  1.5.3 restava nos caches desta máquina. O conteúdo é o da 1.5.3;
  difere o invólucro (janela maior, sem a assinatura do produto).
  Dono: **verificação final em máquina com a 1.5.3 empacotada**.
  Visível: não.
- **DECISÃO B.11 nº 14** — A importação em GUI no porte usou a
  costura `SUMMA_NATIVO_CASCA_PDF` (`casca_abrir_pdf` devolve o PDF
  configurado sem painel quando a env de costura está posta); o
  painel nativo real — o mesmo comando — foi provado na B.6 e não
  foi reexercitado nesta fatia. Dono: parte **livro/hosts**.
  Visível: não.
- **DECISÃO B.11 nº 15** — O caminho arXiv real nunca foi
  exercitado contra a rede: provado com fixture HTTP local
  (loopback nos testes Rust; `SUMMA_NATIVO_ARXIV_BASE` espelha o
  `DESK_ARXIV_BASE` fiel). Dono: parte **livro** (prova em rede na
  verificação final, com o Lucas). Visível: não.
- **DECISÃO B.11 nº 16** — A indexação do porte roda no documento
  visível da casca; a fiel roda numa janela escondida. O índice, a
  capa e o progresso são os mesmos `montarIndice`/pdf.js/canvas; a
  diferença de anfitrião não aparece ao usuário. Dono: parte
  **livro**. Visível: não.

## 5. Limites honestos

- Assimetria menor de semente nas fotos da estante: o runtime do
  porte carregava o subtítulo do Plano ("agora: Fazer o exercício
  1.2 (f(3))") e o "— p. 1" no título, ausentes no runtime fiel
  semeado só com revisão e livros. O par do Plano já existe da B.7
  (`153-b7-plano-*` × `casca-b7-plano-*`); o número do B7a e a
  estante são idênticos dos dois lados.
- A pasta `livros/` compartilhada na prova já continha o livro
  sintético pré-semeado "Cálculo sintético — funções e limites"
  (12 páginas, de prova anterior de livros): aparece igual dos
  dois lados, antes e depois da importação.
- A semente do B7a é relativa ao relógio da máquina (hoje = dia
  corrente; vencimentos −1/0/+1/+3 dias): os dois motores leem o
  mesmo "hoje" na prova, como leem para o usuário real.
- `test:janela` e `test:atualizador` não foram rodados (são do
  orquestrador no merge, pelo recorte da fatia).
- O PDF sintético da prova tem texto embutido simples (3 páginas,
  3 títulos): a indexação real de PDFs com camadas/OCR é a do
  `montarIndice` fiel, herdada sem mudança; esta fatia prova o
  caminho de importação, não o motor de índice.
