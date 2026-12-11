# RESULTADO B.11 — fatia 2: catálogo MCP `mesa` completo (B8#9) e rodada da prova (B8#10)

Fatia 2 do fechamento de paridade 1:1 com a Summa 1.5.3 (âncora fiel em
`/tmp/summa-nativo-ref`, só leitura). Fecha **B8#9** (catálogo MCP `mesa`) e
deixa **B8#10** provada por integração, com o par GUI pendente nomeado
(DECISÃO nº 11). Padrão do `RESULTADO-B11-CHAT.md` (fatia 1).

## 1. O que a 1.5.3 faz

### B8#9 — o catálogo do `mesa`

- O servidor `desk/src/extensions/summa-mcp/server.mjs:10` sobe
  `mesaTools(process.env)` (`tools.mjs:362-391`) e serve por stdio
  (`protocol.mjs`): `initialize` → `serverInfo{name:'mesa', version:'1'}`,
  `tools/list`, `tools/call`, `ping`.
- Na sessão principal (todas as concessões válidas), **17 ferramentas nesta
  ordem**: `calcular`, `quiz`, `perguntar`, `geogebra`,
  `previsualizar_atividade`, `criar_atividade`, `criar_peca`, `ver_peca`,
  `ver_figura`, `propor_revisao`, `ler_pdf`, `buscar_material`,
  `listar_materiais`, `ver_progresso`, `ler_caderno`, `criar_pdf`,
  `salvar_nota`. O gating é por ambiente: `SUMMA_BOOK_ONLY=1` →
  `calcular, ler_livro, ver_figura`; `LEARNING_DESK_PDF_ONLY=1` → núcleo PDF
  (+ cartão se `LEARNING_DESK_CARD_BRIDGE`); sem concessões sobra só
  `calcular`.
- Descrição, campos e texto de resultado de cada ferramenta moram nos
  `guide.mjs` das extensões (`mesa-calc`, `mesa-quiz`, `mesa-perguntar`,
  `mesa-geogebra`, `mesa-activity`, `mesa-peca`, `mesa-figure`,
  `mesa-review`, `mesa-search`, `mesa-materials`, `summa-progresso`,
  `mesa-notes`, `tutor-pdf`, `mesa-livro`) e em `summa-mcp/pdf-tool.mjs` /
  `notebook-tool.mjs`; o esquema sai do `jsonSchemaOf` de
  `tool-fields.mjs`. Cada cliente valida a concessão (URL loopback
  `/activity` ou `/pdf` + token), posta na ponte e exige a flag de sucesso
  (`published`, `previewed`, `viewed`, `proposed`, `read`, `searched`,
  `listed`, `progress`, `suggested`, `prepared`, `shown`); o GeoGebra usa
  o arquivo de ponte `{port, token}` com `/run`, `/state`, `/screenshot`.

### B8#10 — a rodada da prova

- `desk/src/study/no-hints-round.mjs:54`: `startExamRound` chama
  `newSession({roundExamId})` e depois `roundAction('generate')`.
- O host (`desk/no-hints-host.cjs`) atende `newSession` com `roundExamId`
  chamando `eligible` (prova a até 7 dias, `examOfferDays` em
  `study-plan.mjs:241`, e captura disponível) + `start`, gravando
  `{phase:'Tentando', exam}` escopado à sessão nova.
- `generate` pergunta ao tutor isolado (estágio `questions` de
  `no-hints-tutor.cjs`, JSON estrito de 1–8 itens de uma linha), grava as
  questões e o PDF do simulado. `capture` anexa a foto da página (teto de
  `maxImages`=4 do núcleo de anexos). `submit` só avança com PDF e
  capturas válidas; `grade` roda os estágios `key` e `grade` e expõe o
  resultado só depois de entregue.
- O painel recusa agir sem `exam.id` (`no-hints-round.mjs:140`): sem a
  rodada aberta na sessão, `generate` é um no-op silencioso — foi o estado
  do porte até esta fatia (`apoio-shim` ignorava o `roundExamId`).

## 2. O que o porte faz

### B8#9

- `src-tauri/src/mesa-guias.mjs` (novo, escrito ao lado do servidor pelo
  `mesa.rs`): as 17 descrições **byte-iguais** às dos guias fiéis — conferidas
  contra a âncora na fatia, caractere a caractere —, os campos no mesmo
  `jsonSchemaOf`, os textos de resultado dos guias e o avaliador de
  `calcular` embutido (com os erros do catálogo pt-BR inline).
- `src-tauri/src/mesa-mcp.mjs` reescrito como porta de `mesaTools` +
  `protocol.mjs`: gating idêntico (incl. validar a forma das concessões),
  clientes fiéis sobre as rotas da ponte do porte (`/activity`, `/preview`,
  `/peca`, `/ver-peca`, `/figure`, `/review-proposal`, `/pdf-page`,
  `/search`, `/materials`, `/progress`, `/notebook-page`, `/book-page`,
  `/pdf`, `/notes`, `/card`; GeoGebra pelo arquivo de ponte da B.8),
  `serverInfo.version='1'` e o envelope de erro do protocolo.
- `mesa.rs`: registra as concessões fiéis no envio
  (`LEARNING_DESK_ACTIVITY_BRIDGE`, `LEARNING_DESK_MATERIAL_BRIDGE`,
  `LEARNING_DESK_CARD_BRIDGE`) além das da B.8, escreve os guias e mapeia as
  rotas novas (aliases da B.8 mantidos) — teste Rust estendido.
- Executor da janela (`executarPedidoMesa` em `shim-boot.mjs`): cartão e
  nota pela fábrica B.7; prévia medida pelo medidor (publica sozinha sem
  erro, como o fiel) e publicação pela loja de atividades; busca no corpus
  isolado, materiais do livro sintético, progresso do Caderno e `ler_pdf`
  sobre o índice do livro/corpus isolados. Os buracos reais viraram
  DECISÃOs abaixo, nunca sucesso fingido.

### B8#10

- `apoio-shim.mjs`: `newSession({roundExamId})` abre a rodada na sessão
  recém-criada (dep `abrirRodadaProva` ligada em `shim-boot.mjs`); prova
  inelegível propaga o erro nomeado e o renderer mantém a sessão anterior.
- `estudo-shim.mjs`: `abrirRodada` fiel (`eligible`: prova a ≤7 dias +
  captura disponível) gravando escopado por `[curso, sessão]` em
  `exam-rounds.json` (formato B.7 migra na leitura); `generate` pergunta
  ao tutor isolado nos três estágios com o JSON estrito do host fiel
  (substituindo as questões sintéticas fixas da B.7 quando há tutor);
  `capture` com teto de 4 páginas e destino por sessão; `grade` em dois
  estágios (`key` → `grade`) validados. A captura de tela real liga nos
  comandos `casca_capturar_*` da B.9 (janela da Summa), com o erro nomeado
  quando não há janela capturável.

## 3. Provas (saídas reais desta fatia)

- `tests/casca-mesa-b11.test.mjs`: sobe o servidor copiado como o `mesa.rs`
  copia, com um fake determinístico da ponte; `tools/list` devolve os 17
  nomes na ordem fiel e **cada ferramenta é chamada uma vez** com o texto/
  imagem fiéis esperados (incl. `calcular` local e o gating
  livro/pdf-only/nada em processo). 2/2.
- `tests/casca-prova-b11.test.mjs`: integração `newSession({roundExamId})`
  → rodada `Tentando` escopada → `generate` com itens do tutor (estágio
  registrado) → `capture` registrada (teto de 4) → `submit` → `grade`
  `key`+`grade` visível só após entregar; prova fora da janela recusada
  pelo nome. 3/3. O teste B.7 do `generate` segue verde com o fake do
  teste ciente dos estágios.
- Suítes: `npm test` **143 pass / 0 fail** (138 anteriores + 5 desta fatia);
  `cargo test` pela trava **59 passed / 0 failed / 1 ignored** (o ignored é
  o Keychain real), com o teste de rotas estendido.
- Descrições: comparação programática porte × âncora fiel das 17
  descrições — 17/17 byte-iguais (rodada na fatia, fora da suíte).

## 4. DECISÕES desta fatia (continuando a numeração da B.11)

- **DECISÃO B.11 nº 6** — Os screenshots da prévia, da figura e da peça não
  saem do executor da janela: o medidor da casca mede altura e erros, não
  imprime PNG. O cliente MCP cai para o texto fiel sem imagem quando o
  print não vem (com imagem, o comportamento é o fiel). Dono: parte
  **chat/hosts** (impressão da janela escondida fora do medidor).
- **DECISÃO B.11 nº 7** — `criar_peca`/`ver_peca` recusam na janela com o
  erro nomeado (inspeção devolve o aviso bloqueante fiel): o runtime de
  peças (`roteiro`) é a DECISÃO B.7 nº 3 herdada, fora do recorte. Na
  camada MCP o comportamento é o fiel (provado contra o fake). Dono:
  parte **chat** (runtime activity/runner da 1.5.3).
- **DECISÃO B.11 nº 8** — `ver_figura` de `plot` não é desenhado pelo
  executor (aviso fiel de nada desenhado); SVG inline é medido pelo
  medidor. Dono: parte **chat/hosts** (renderer de figuras).
- **DECISÃO B.11 nº 9** — `propor_revisao` não abre o diálogo na casca: o
  executor devolve o pendente fiel (`pending`/`timeout`) e nada é gravado.
  Dono: parte **chat** (diálogo de revisão do host).
- **DECISÃO B.11 nº 10** — `ler_pdf` do executor lê o corpus isolado
  (índice do livro sintético e notas), não PDF binário via pdf.js;
  `ler_caderno` recusa nomeado (render Xournal++ fora do porte) e
  `ler_livro` devolve o mínimo fiel (a sessão `BOOK_ONLY` nunca é
  registrada pelo porte). Dono: parte **livro/caderno**.
- **DECISÃO B.11 nº 11** — O par GUI 1.5.3 × porte da rodada da prova nos
  dois temas não foi produzido nesta fatia: a superfície (painel do
  simulado) só se exercita com o fluxo completo e o `generate` real
  depende das respostas do tutor fake em GUI. A cadeia está provada por
  integração (`casca-prova-b11.test.mjs`); o par fica para a verificação
  do orquestrador no merge (`test:janela`/`test:atualizador`, fora do
  recorte do subagente). Dono: **orquestrador (merge)**. Sem o par, o
  B8#10 segue `[~]` na paridade.

## 5. Limites honestos

- Os erros de `calcular` saem em pt-BR também com tutor em inglês: o
  processo MCP não carrega o i18n da mesa (as descrições seguem fiéis nos
  dois idiomas declarados).
- `mesa-guias.mjs` passa de 500 linhas: é a cópia fiel das constantes dos
  guias (descrições longas por desenho da 1.5.3); a regra do projeto é
  meta, e fatiar a cópia criaria risco de deriva sem ganho.
- O PDF do simulado no porte segue o sintético da partida da B.7 (o
  `savePdf` fiel escreveria o simulado no material do curso); as questões,
  a captura, a entrega e a correção são as reais do fluxo.
- `test:janela` e `test:atualizador` não foram rodados (são do
  orquestrador no merge, pelo recorte da fatia).
