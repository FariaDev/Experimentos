# Resultado B.7 — Livros, estudo e revisão (Tauri)

A aba **Livros** é funcional de verdade sobre dados isolados: estante
com o livro sintético semeado, leitura no leitor real (B.2), índice
de exercícios/figuras derivados do `indice.json`, correções do
índice, marcas e o exercício/quiz/prova do capítulo pelo núcleo
Bend. O **plano de estudo** (tarefas, observações, provas), as
**revisões agendadas** do Caderno e as **estatísticas** têm telas e
hosts reais com dados sintéticos semeados no isolado. As
**atividades do tutor** (`activity-*`) e os **cards de estudo** vão
até a persistência isolada com o texto da 1.5.3. O **Caderno** e as
**anotações de curso** persistem no isolado, e a **tinta do leitor**
(`studyNotesRead`/`studyNotesSave`) está real: anotar, salvar,
matar o processo e reabrir mostra a anotação — fecha o destino da
DECISÃO B.2 nº 4, que apontava para esta etapa.

Não há stub novo sem dono nesta etapa: o que esbarra em host de
agente/playground fora do recorte vira DECISÃO numerada abaixo,
no mesmo padrão das etapas B.1–B.6.

## O caminho real seguido

A arquitetura é a das etapas anteriores: o Rust
([estudo.rs](src-tauri/src/estudo.rs)) é dono só do I/O isolado;
a semântica fiel mora nos shims JS, que chamam os mesmos núcleos
Bend da casca real pela injeção `deps.nucleos`/`deps.ajudantes`
([nucleos-casca.mjs](casca-real/nucleos-casca.mjs), 83 linhas).
Os núcleos devolvem chaves de i18n; o shim localiza com `textoBend`,
como os shims da B.6.

- **Rust isolado** ([estudo.rs](src-tauri/src/estudo.rs), 914
  linhas): loja JSON de estudo sob `<casca>/estudo/` com lista
  fechada de nomes (`casca_estudo_ler`/`casca_estudo_gravar`,
  [estudo.rs:125](src-tauri/src/estudo.rs:125)); livros sob
  `<casca>/livros/<sha256-hex>/` (`casca_livro_ler`,
  [estudo.rs:210](src-tauri/src/estudo.rs:210), com o mesmo
  contrato de recusa da 1.5.3: caminho fora da lista fechada ou
  `..` é erro nomeado, nunca leitura); PDF sintético de 12 páginas
  gerado em Rust (`casca_livro_pdf_sintetico`,
  [estudo.rs:351](src-tauri/src/estudo.rs:351)); notas de curso em
  Markdown sob a pasta isolada, com revisão otimista
  (`casca_curso_notas_gravar`,
  [estudo.rs:600](src-tauri/src/estudo.rs:600)), revelar no Finder
  via `/usr/bin/open -R`
  ([estudo.rs:611](src-tauri/src/estudo.rs:611)) e abrir no
  Obsidian se o app existir
  ([estudo.rs:631](src-tauri/src/estudo.rs:631)); documentos de
  atividade (`casca_atividade_doc_gravar`,
  [estudo.rs:738](src-tauri/src/estudo.rs:738)) servidos pelo
  esquema `mesa-activity://` registrado ao lado do `mesa-ggb` em
  [lib.rs:503](src-tauri/src/lib.rs:503). SHA-256 interno para o
  id do livro (sem dependência nova).
- **Livros** ([livros-shim.mjs](casca-real/livros-shim.mjs)):
  estante, leitor, correções do índice, marcas, exercício, quiz da
  seção, prova do capítulo e tutor do livro. As marcas são porte
  fiel do `marcas-host.mts` da 1.5.3: forma
  `{paginas:[{pagina}], trechos:[...]}`, operações
  `pagina|trecho|remover` e o portão `leuAte` via
  `livrosCore.depois` — o primeiro rascunho inventou outra forma e
  o leitor travou; o teste de contrato em
  [casca-estudo.test.mjs](tests/casca-estudo.test.mjs) trava a
  forma certa.
- **Estudo** ([estudo-shim.mjs](casca-real/estudo-shim.mjs)):
  notas de estudo do material (a tinta), revisão de hoje com
  notas de nota, agendamento, busca, estatísticas, rodadas de
  prova (`examRound`) e notas de curso. O plano semeado entra em
  `enriquecerB7` quando ausente **ou vazio**
  (`semearPlanoSeVazio`,
  [shim-boot.mjs:158](casca-real/shim-boot.mjs:158)); plano com
  conteúdo nunca é substituído (DECISÃO nº 8).
- **Atividades e cards**
  ([cartao-atividades-shim.mjs](casca-real/cartao-atividades-shim.mjs)):
  criação de atividade com spec semeada publicada direto
  (DECISÃO nº 3), estado por escopo, coluna; cards com
  responder/dispensar/concluir/guardar nota reais sobre o
  `cards.json` isolado (criação via ponte do tutor é do chat —
  DECISÃO nº 6).
- **Boot** ([shim-boot.mjs](casca-real/shim-boot.mjs)): três
  fábricas preguiçosas (`obterEstudoB7`
  [shim-boot.mjs:568](casca-real/shim-boot.mjs:568),
  `obterLivrosB7` [shim-boot.mjs:614](casca-real/shim-boot.mjs:614),
  `obterCartaoB7` [shim-boot.mjs:647](casca-real/shim-boot.mjs:647))
  e os delegados `NOMES_LIVROS_B7` (19 nomes,
  [shim-boot.mjs:683](casca-real/shim-boot.mjs:683)),
  `NOMES_ESTUDO_B7` (27) e `NOMES_CARTAO_B7` (13) via `delegarB7`
  ([shim-boot.mjs:672](casca-real/shim-boot.mjs:672)). Os módulos
  entram no `casca.html` pelo gerador
  ([gerar-shim-casca.mjs](scripts/gerar-shim-casca.mjs)), nunca à
  mão; a suíte `casca-shim-bloco.test.mjs` trava as colisões de
  nome top-level do bloco concatenado. Os scripts da página de
  atividade (`activity-page-script.mjs`,
  `activity-lockdown-script.mjs`) são gerados dos `.cjs` da fonte
  1.5.3 pelo mesmo gerador.
- **Tinta do leitor — a injeção de escopo.** O cabeçalho do host
  1.5.3 diz que o host injeta o escopo corrente; o diálogo do
  leitor de livros manda `ref.path` vazio. O shim preenche o
  primeiro caminho real autorizado (ou `livro:<id>` → nome
  `sintetico.pdf`) antes da checagem fiel `assertAutorizado`.
  Sem isso o salvar respondia "O material desta anotação não está
  na biblioteca autorizada desta matéria." — dois testes da suíte
  travam o comportamento.
- **Prova** ([provar-tauri-b7.mjs](scripts/provar-tauri-b7.mjs)):
  cenários `virgem`, `preparar`, `livros`, `plano`, `caderno` e
  `tinta` em dois boots (matar e reabrir com a tinta lida do disco,
  `pdf-notes.json` conferido no isolado). Lado 1.5.3:
  [capturar-153-b7.mjs](scripts/capturar-153-b7.mjs) sobe a cópia
  isolada (ditto para o cache próprio, HOME/TMPDIR/
  `LEARNING_DESK_RUNTIME` próprios, `env -u
  ELECTRON_RUN_AS_NODE`), semeia o runtime a partir das lojas da
  prova Tauri (livros, `review.json`, `review-schedule.json`,
  `pdf-notes.json`, notas), fecha o modal de Novidades pelo × real
  dele (`#release-close`) e clica nas abas reais por CDP — o clique
  prefere o botão **visível**, porque a casca tem duplicatas
  invisíveis em menus fechados (foi o que travou as três primeiras
  tentativas). O plano semeado vai nos três lugares que a 1.5.3 lê:
  raiz do `desk.json`, topo de `courseStates[cid]` e
  `data.state.studyPlan`.

## Chamadas `desk.*` de Livros/estudo/cartões: reais × stub

| Chamadas | No porte Tauri |
|---|---|
| `livrosListar` / `livrosAbrir` / `livrosSalvarLeitura` | REAL — estante e leitura sobre o `indice.json` isolado; o livro sintético é semeado na primeira listagem |
| `livrosImportar` / `livrosImportarArxiv` / `livrosConfirmar` | REAL parcial — o diálogo de escolha é real e o erro nomeado da DECISÃO nº 2 volta quando o arquivo não é o sintético (indexar PDF arbitrário fora do recorte) |
| `livrosCorrigirBlocos` | REAL — o núcleo Bend de ajuste de blocos sobre o índice semeado |
| `livrosMarcas` / `livrosMarcar` | REAL — forma e operações fiéis ao `marcas-host.mts`, com o portão `leuAte` |
| `livrosExercicio` / `livrosQuiz*` / `livrosProva*` | REAL — perguntas determinísticas do índice; a resposta do quiz volta erro nomeado quando o fake não devolve JSON (DECISÃO nº 4) |
| `livrosTutorAbrir` / `livrosTutorEnviar` / `livrosTutorParar` / `livrosTutorSelecao` | REAL sobre o transporte fake da B.3 (DECISÃO nº 1) — formato e erros fiéis, texto gerado é o do fake |
| `studyNotesRead` / `studyNotesSave` / `studyNotesUndo` | REAL — a tinta do leitor sobre o `pdf-notes.json` isolado, com a injeção de escopo descrita acima |
| `studyReviewToday` / `studyReviewGrade` / `studyReviewKind` | REAL — fila do dia, notas de tentativa e agendamento no `review-schedule.json` isolado |
| `reviewSave` / `reviewDraft` / `reviewDraftCancel` / `reviewProposalRespond` / `reviewRemove` / `reviewUndoRemoved` | REAL — edição, rascunho e desfazer sobre o `review.json` isolado |
| `studySearch` / `studySearchCatalog` / `studySearchResolve` / `studySearchOpen` | REAL sobre o corpus isolado semeado (DECISÃO nº 5) |
| `studyStatsSummary` / `studyStatsControl` / `studyStatsReset` / `studyStatsEvent` | REAL — resumo semeado e eventos no isolado; a tela foi unit-testada, não fotografada |
| `examRound` | REAL — preparação de prova do plano; geração de itens pelo fake (DECISÃO nº 4) |
| `courseNotesList` / `courseNotesRead` / `courseNotesWrite` | REAL — notas de curso em Markdown no isolado, com revisão otimista |
| `courseNotesReveal` | REAL — `/usr/bin/open -R` no arquivo isolado (DECISÃO nº 7) |
| `courseNotesObsidian` / `courseNotesOpenObsidian` | REAL — existência do app e abertura pela URL do Obsidian (DECISÃO nº 7) |
| `activityList` / `activityRead` / `activityStateGet` / `activityStateSave` / `activityScope` / `activityColumn` | REAL sobre o `activities.json` isolado |
| `activityPublishPreview` | REAL parcial — a medição de preview da 1.5.3 está fora (DECISÃO nº 3); a spec semeada é publicada direto e o erro `previewMissing` conserva a forma |
| `cardAnswer` / `cardDismiss` / `cardConclude` / `cardSaveNote` / `cardList` | REAL sobre o `cards.json` isolado |
| `cardDraft` | REAL parcial — criação via ponte do tutor é do chat (DECISÃO nº 6); responder, dispensar, concluir e guardar nota são inteiros |

Nenhum nome novo entra como STUB silencioso: os parciais acima
apontam para a DECISÃO que os dona.

## DECISÃOs numeradas

1. **Geração do tutor sobre o transporte fake da B.3.** Formatos,
   erros e o fluxo de streaming são fiéis; o texto gerado é o do
   fake determinístico. Dono: etapa do chat/hosts de agente, como
   nas etapas B.3–B.6.
2. **Indexação de PDF arbitrário e arXiv fora do recorte.**
   `livrosImportar` abre o diálogo real e devolve o erro nomeado
   em vez de inventar um índice; o caminho funcional da prova é o
   livro sintético semeado (PDF, capa e `indice.json` gerados).
3. **`activityPublishPreview` sem a medição real.** A 1.5.3 mede o
   preview renderizado antes de publicar; aqui a spec semeada é
   publicada direto, conservando a forma do erro `previewMissing`.
   Dono: etapa das atividades/playground.
4. **Captura de prova indisponível; itens sintéticos.** A captura
   da página da prova para gerar itens é do host de agente; as
   perguntas do exercício/quiz/prova são determinísticas a partir
   do índice, e a resposta do quiz devolve o erro nomeado de parse
   quando o fake não retorna JSON.
5. **Busca limitada ao corpus isolado semeado.** Catálogo, resolve
   e abrir operam sobre os dados sintéticos do isolado; buscar no
   vault real do usuário é vedado pelo recorte (nunca o vault nem
   a config do usuário).
6. **Criação de card via ponte do tutor é do chat.** `cardDraft`
   conserva a forma; responder, dispensar, concluir e guardar
   nota (`cardSaveNote`) são inteiros sobre o isolado.
7. **Notas de curso: revelar e Obsidian fiéis ao possível.**
   Revelar usa `/usr/bin/open -R` de verdade; Obsidian segue a
   checagem de existência da 1.5.3 e abre pela URL — sem app
   instalado, o comportamento é o erro nomeado dos dois lados.
8. **Plano semeado quando ausente ou vazio.** O renderer persiste
   `{tasks:[],notes:'',exams:[]}` no primeiro boot; semear só na
   ausência deixaria o popover vazio na prova. Semeia-se quando
   ausente ou vazio; plano com conteúdo nunca é substituído.

## Paridade item a item (Livros/estudo/revisão do `PARIDADE.md`)

- **Aba Livros: estante, leitura, índice de exercícios/figuras**
  — feito: estante com o livro sintético, leitura no leitor real,
  índice `indice.json` com capítulos/blocos/figuras derivados
  pelos núcleos Bend; pares claro/escuro em
  `capturas/*-b7-livros-*`.
- **Plano de estudo, revisões agendadas, estatísticas** — feito:
  popover do plano com tarefas/observações/provas semeadas e
  persistidas, fila do Caderno com agendamento real, resumo de
  estatísticas unit-testado; pares em `capturas/*-b7-plano-*` e
  `capturas/*-b7-caderno-*`.
- **Atividades e peças (activity-*), cards de estudo** — feito
  até a persistência isolada: documentos servidos por
  `mesa-activity://`, estado por escopo, cards
  responder/dispensar/concluir/guardar nota reais; criação via
  tutor e medição de preview nas DECISÃOs nº 3 e nº 6.
- **Caderno e anotações de curso** — feito: revisão e notas no
  isolado; a tinta do leitor (`studyNotesRead`/`studyNotesSave`)
  salva, mata o processo e reabre com a anotação
  (`capturas/casca-b7-tinta-reaberta-*`), fechando o destino da
  DECISÃO B.2 nº 4.

## Capturas lado a lado (1.5.3 × Tauri)

Quatro telas × dois temas × dois lados, em `capturas/`:
`153-b7-livros-*` × `casca-b7-livros-*`,
`153-b7-tinta-*` × `casca-b7-tinta-*` (diálogo de anotações sobre
o leitor; o par Tauri extra `casca-b7-tinta-reaberta-*` é a prova
do reabrir após matar o processo),
`153-b7-caderno-*` × `casca-b7-caderno-*` e
`153-b7-plano-*` × `casca-b7-plano-*`. O lado 1.5.3 é sempre a
cópia isolada em bundle próprio, tema pela semente `theme` do
`desk.json`, lojas semeadas a partir da prova Tauri — os dois
lados leem os mesmos arquivos sintéticos. O lado Tauri é o
binário de release copiado para a pasta de prova própria
(`summa-nativo-tauri`, nome exato). Divergências honestas entre
os pares, nos dois lados com os mesmos dados: a fila do dia —
a 1.5.3 mostra os 3 itens vencendo hoje (badge 3) e a primeira
pergunta é a do teorema; a casca Tauri mostra badge 1, com a
derivada primeiro, porque o agendamento semeado escalona as
datas e a interpretação do `review-schedule.json` consolidado
difere da leitura da 1.5.3 (ver Limites). O arrastar-seleção de
texto no leitor não registrou sob eventos sintéticos nos dois
lados; a tinta provada é a anotação digitada, com o trecho
pré-preenchido pela semente.

## Regressão (saídas reais desta rodada)

- `npm test`: **99/99** (inclui `tests/casca-estudo.test.mjs`, 19
  testes da semântica portada — marcas, escopo da tinta, plano,
  revisão, estatísticas — e a trava de colisões do bloco em
  `casca-shim-bloco.test.mjs`).
- `cargo test` pela trava
  (`CARGO_TARGET_DIR=$HOME/Library/Caches/summa-nativo/target-tauri`):
  **25 passed, 1 ignored, 0 failed** — o ignorado é o teste real
  de Keychain da B.6, provado à parte naquela etapa.
- `npm run test:janela`: **8/8**.
- `npm run test:atualizador`: **3/3**.
- Boots de prova com o binário final do bundle: 0 linhas
  `SUMMA_CASCA_ERRO` no boot virgem da B.7 e no cenário `config`
  da B.6 rodado sobre o binário da B.7 (o harness
  [provar-tauri-b6.mjs](scripts/provar-tauri-b6.mjs) com o binário
  copiado para o bundle dele) — a superfície de config/setup da
  B.6 e o leitor/tutor fake das B.2/B.3 seguem de pé. No boot
  virgem da B.7, os hosts novos aparecem como `REAL` no log
  (livros, estudo, cards, atividades, notas de curso).
- Persistência provada ponta a ponta: anotação de tinta digitada
  num boot, processo morto, reaberta no boot seguinte com o
  `pdf-notes.json` conferido no isolado; plano, revisão e notas
  idem pelo harness
  [provar-tauri-b7.mjs](scripts/provar-tauri-b7.mjs).

## Limites honestos

- **Lojas consolidadas.** Cards e atividades vivem em
  `cards.json`/`activities.json` únicos no isolado; a 1.5.3
  guarda por sessão (`cards/<sessão>.json`). A forma servida ao
  renderer é a mesma; a divisão por sessão é do porte completo.
- **Agendamento consolidado.** O `review-schedule.json` do porte
  é um arquivo único; a leitura cruzada pelos dois lados mostra
  a divergência de "vencendo hoje" descrita nas Capturas — o
  dado é o mesmo, a interpretação do vencimento difere. Corrigir
  a paridade exata do escalonamento é trabalho do porte completo
  do host de revisão.
- **Loja corrompida sem `.bak`.** A 1.5.3 guarda cópia `.bak` ao
  detectar corrupção; o porte devolve o erro nomeado e não grava
  por cima, mas não mantém o `.bak` — dono: porte completo.
- **Estatísticas sem fotografia.** O resumo é unit-testado com a
  forma da 1.5.3; a tela de estatísticas não entrou nos pares
  desta rodada.
- **Iframe de atividade em WKWebView não provado em tela.** O
  esquema `mesa-activity://<id>--v<n>` está registrado e os
  documentos persistem; a renderização da peça dentro da casca
  não foi fotografada nesta rodada.
- **Arrastar-seleção no leitor** não registrou sob eventos
  sintéticos (CGEvent) dos dois lados; o fluxo de tinta provado
  é a observação digitada, e o "citar a seleção" segue sem prova
  por gesto real.

