# RESULTADO B.11 — fatia 6: par GUI da rodada da prova (B8#10)

Fatia de prova: produz o par GUI 1.5.3 isolada × porte Tauri da rodada
do simulado (aba Plano → "Rodada sem dicas" → painel → Conferir →
Entregar → correção), nos dois temas (claro e escuro), com cliques em
botões reais e leitura do DOM pintado dos dois lados. Fecha o item
**B8#10** do `PARIDADE.md`: o que faltava era o par visível (DECISÃO
B.11 nº 11, fatia 2) — a cadeia generate/capture/submit/grade já era
provada por integração em `casca-prova-b11.test.mjs`.

## 1. O que a 1.5.3 faz (a rodada, no renderer transplantado)

- O botão "Rodada sem dicas" (`data-action="exam-round"`) só aparece
  no popover do Plano para prova a ≤7 dias
  (`src/study/study-plan-view.mjs:202`); o clique chama
  `startExamRound(id)` (`src/study/no-hints-round.mjs:53`): abre uma
  **sessão nova com `roundExamId`** (`newSession` recusa enquanto o
  boot conecta — `S.connecting` em `src/course-conversations.mjs:35`)
  e só então roda `generate`, que pergunta ao tutor em estágios e
  pinta o painel `#exam-round` ("Sem dicas até você entregar",
  Abrir simulado / Conferir Xournal++ / Entregar / Sair da rodada).
- `capture` ("Conferir Xournal++") registra a folha da janela do
  Xournal++ pela costura do conferir-host; `submit` entrega e o
  estágio `grade` corrige pergunta a pergunta ("Rodada entregue",
  1. Correto / 2–3 com "Guardar para revisar").
- Na 1.5.3 os estágios vão ao tutor só com o **contexto JSON**
  (a instrução mora no prompt do worker); no porte, instrução +
  contexto vão na mesma mensagem (`coletarTextoTutor`,
  `casca-real/shim-boot.mjs:745`) — os dois formatos são disjuntos e
  o fake os distingue pela instrução **ou** pela forma exata do
  contexto (DECISÃO nº 30).

## 2. O que o porte faz

- Modo de sonda novo `prova` (`SUMMA_NATIVO_LADO_PROVA=prova`):
  [janela.rs:15](/Users/would/.t3/worktrees/Experimentos/t3-ee2bb6a3-8622afc021285731/summa-nativo/tauri/src-tauri/src/janela.rs:15)
  (`casca_lado_prova` aceita `prova`) →
  `sondarProvaLateral`
  ([shim-boot.mjs:1833](/Users/would/.t3/worktrees/Experimentos/t3-ee2bb6a3-8622afc021285731/summa-nativo/tauri/casca-real/shim-boot.mjs:1833))
  clica os botões reais (aba Plano → Rodada → Conferir → Entregar),
  lê o DOM pintado e registra os marcos `sondaProva` no `desk.log`
  que ritmam as fotos do script externo — o mesmo desenho da fatia 5
  (DECISÃO nº 29).
- Correção de coleta (`coletarTextoTutor`,
  [shim-boot.mjs:745](/Users/would/.t3/worktrees/Experimentos/t3-ee2bb6a3-8622afc021285731/summa-nativo/tauri/casca-real/shim-boot.mjs:745)
  e `textosDoAssistente` em
  [tutor-fake.mjs:701](/Users/would/.t3/worktrees/Experimentos/t3-ee2bb6a3-8622afc021285731/summa-nativo/tauri/casca-real/tutor-fake.mjs:701)):
  a leitura aceita o formato do serve real (`info.role` +
  `parts`) e o do fake (`type` + `content`), e pede a lista sem
  `order=desc` — com `desc`, o "último texto" era o mais antigo e o
  segundo estágio nunca via a resposta nova. Sem isso, generate
  pendurava depois da rota `/message` existir.
- A captura do porte é **real**: o Conferir captura a própria janela
  do porte (ScreenCaptureKit, costura `casca_capturar_*`) — a
  miniatura recursiva aparece sobre os botões na foto de captura.

## 3. Real × stub do que entrou

- **Real**: painel, generate, capture (porte), submit, grade,
  sessão nova com `roundExamId` (os dois lados), temas.
- **Fake em estágios** (cache compartilhado, fora do repo —
  DECISÃO nº 30): questões/correção determinísticas do turno da
  prova (`QUESTOES_PROVA_FAKE` etc.), rota `POST /message` no serve
  do fake e ramo precoce de estágios no `runTurn` (sem ele, o texto
  fixo de teorema respondia à correção). Backup do fake anterior em
  `/tmp/fake-opencode-antes-b11f6.mjs`.
- **Costura de teste do produto** (fiel): a captura da 1.5.3 isolada
  usa `DESK_TEST=1` + `LEARNING_DESK_CAPTURE_FIXTURE` (janela
  Xournal++ sintética no runtime) — sem ela, `captureAvailable()`
  é falso nesta máquina (não há janela do Xournal++) e a rodada nem
  abre. É a folha sintética que aparece na miniatura fiel, quase
  branca sobre o tema claro.
- Renderer transplantado **byte-fiel**: nenhum arquivo do renderer
  foi tocado (a fatia só mexe em `shim-boot.mjs`, `tutor-fake.mjs`,
  `janela.rs`, `casca.html` regerado e scripts/testes/docs novos).

## 4. Provas (saídas reais desta fatia)

Scripts no padrão da fatia 5:

- Porte: [scripts/provar-tauri-b11f6.mjs](/Users/would/.t3/worktrees/Experimentos/t3-ee2bb6a3-8622afc021285731/summa-nativo/tauri/scripts/provar-tauri-b11f6.mjs:1)
  (169 linhas) — cópia do bundle em
  `~/Library/Caches/summa-nativo/casca-b11f6-prova/`, runtime/semente
  próprios (`config.json` com a matéria `curso-b1` +
  `estado.json` com `releaseNotesSeen: '1.5.3'`, sem os quais o
  assistente de boas-vindas e o modal "Novidades" cobrem a mesa),
  marcos do `desk.log`, foto da janela via
  `scripts/janela.swift` + `screencapture -l`.
- Fiel: [scripts/capturar-153-b11f6.mjs](/Users/would/.t3/worktrees/Experimentos/t3-ee2bb6a3-8622afc021285731/summa-nativo/tauri/scripts/capturar-153-b11f6.mjs:1)
  (300 linhas) — cópia isolada `ref153` (ditto de
  `/tmp/summa-nativo-ref/desk` + `npm ci` + install do electron),
  HOME/runtime próprios, `env -u ELECTRON_RUN_AS_NODE`, sessão
  nativa pela fábrica do produto (como na fatia 5), cliques por
  coordenada CDP nos centros dos botões medidos no DOM, com a espera
  do `#status-dot.online` antes da rodada (o `S.connecting` acima).

Rodadas (vereditos impressos pelos dois scripts): porte claro,
porte escuro, fiel claro e fiel escuro — os quatro "rodada completa
em GUI (painel, captura, resultado)". Log do porte (escuro), do
`desk.log` da rodada:

```json
{"area":"casca","level":"info","msg":"SUMMA_CASCA REAL desk.sondaLado \"modo=prova\"","ts":1796997563440}
{"area":"casca","level":"info","msg":"SUMMA_CASCA REAL desk.sondaProva \"painel da prova aberto (simulado gerado)\"","ts":1796997564243}
{"area":"casca","level":"info","msg":"SUMMA_CASCA REAL desk.sondaProva \"captura da prova registrada\"","ts":1796997568151}
{"area":"casca","level":"info","msg":"SUMMA_CASCA REAL desk.sondaProva \"resultado da prova visível\"","ts":1796997572263}
```

Log do fiel (claro), saída do script:

```text
clique por coordenada em "aba Plano" @ (603, 22)
clique por coordenada em "Rodada sem dicas" @ (763, 382)
clique por coordenada em "Conferir Xournal++" @ (988, 468)
clique por coordenada em "Entregar" @ (977, 499)
painel final (DOM pintado): Rodada entregue Abrir simulado 1. Correto: a derivada está certa. 2. Rever o enunciado do teorema. Guardar para revisar 3. Rever autovalores e autovetores. Guardar para revisar
veredito fiel 1.5.3 b11f6 (claro): rodada completa em GUI (painel, captura, resultado)
```

### As 12 capturas (conferidas olhando cada imagem)

Porte claro (`casca-b11f6-*-claro.png`):

- **painel**: mesa clara, painel da rodada aberto à direita —
  "Sem dicas até você entregar", Abrir simulado / Conferir
  Xournal++ / Entregar (desabilitado) / Sair da rodada, toast "Nova
  sessão iniciada.".
- **captura**: miniatura da própria janela do porte sobre os
  botões (captura real recursiva) e Entregar habilitado.
- **resultado**: "Rodada entregue", 1. Correto / 2–3 "Rever …" com
  botões "Guardar para revisar".

Porte escuro (`casca-b11f6-*-escuro.png`): os mesmos três estados
no tema escuro (transplante idêntico, tema do porte via
`SUMMA_NATIVO_TEMA=escuro`).

Fiel claro (`153-b11f6-*-claro.png`): os mesmos três estados na
1.5.3 isolada (matéria "Cálculo 1", sessão "Sessão de 11/12,
11:05"); na captura, a miniatura é a folha sintética da fixture
(quase branca, com o texto alternativo "Conferir Xournal++"
visível) e o Entregar liberado.

Fiel escuro (`153-b11f6-*-escuro.png`): os mesmos três estados na
1.5.3 isolada no tema escuro.

### Testes novos

[tests/casca-prova-fake-b11f6.test.mjs](/Users/would/.t3/worktrees/Experimentos/t3-ee2bb6a3-8622afc021285731/summa-nativo/tauri/tests/casca-prova-fake-b11f6.test.mjs:1)
(151 linhas, 6 testes): respostas dos estágios nos dois formatos
(porte e fiel, com contagens do contexto), chat/quiz inalterados,
`textosDoAssistente` nos dois formatos em ordem ascendente e a
ida-e-volta do serve (`/prompt` de correção e `POST /message`).

## 5. DECISÕES desta fatia (continuando a numeração da B.11)

- **DECISÃO B.11 nº 30** — O fake em estágios da prova mora no
  **cache compartilhado**
  (`~/Library/Caches/summa-nativo/fakes/fake-opencode.mjs`, backup
  em `/tmp/fake-opencode-antes-b11f6.mjs`), como o fake do chat da
  fatia 1: estágios `questions`/`key`/`grade` detectados por
  instrução **ou** forma exata do contexto (os dois formatos,
  porte e fiel, são disjuntos), rota `POST /message` e ramo precoce
  no `runTurn`. A captura fiel usa a costura de teste do próprio
  produto (`DESK_TEST=1` + fixture), não uma janela Xournal++
  real. Dono: **orquestrador no merge** (levar os estágios para
  onde o fake de integração morar; testes npm em
  `casca-prova-fake-b11f6.test.mjs` cobrem o contrato).
  Visível: sim (painel/captura/resultado nos dois lados).
  Resolvido na fatia 9 da B.11: os fakes moram no repo em
  `summa-nativo/tauri/testes-fakes/` (byte-idênticos aos do cache;
  hashes e prova sem cache no `RESULTADO-B11-FATIA9.md`), com
  `SUMMA_NATIVO_FAKE_OPENCODE` por cima do default do repo.

## 6. Limites honestos

- **Captura fiel é fixture, não janela real**: sem Xournal++
  aberto nesta máquina, o Conferir da 1.5.3 registra a folha
  sintética da costura `DESK_TEST` (miniatura branca, texto
  alternativo visível na foto). O porte captura a própria janela —
  comportamento do desenho B.2, não da rodada.
- **Respostas do fake são fixas**: as 3 questões e a correção
  (1 correta, 2 "rever") são determinísticas para exercitar a GUI;
  o conteúdo pedagógico continua provado por integração
  (`casca-prova-b11.test.mjs`), não por estas fotos.
- **O painel não mostra as perguntas**: o renderer pinta o
  simulado no PDF aberto pelo "Abrir simulado" (fora desta prova);
  as fotos mostram o painel da conversa, como no uso com o PDF
  fechado.
- `shim-boot.mjs` segue >500 linhas (2204) — arquivo pré-existente
  e coeso da casca; esta fatia só acrescentou a sonda `prova` e a
  correção de coleta.
