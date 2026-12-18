# Resultado — relógio-prova-src (hora real no renderer × relógio congelado da prova)

**Worktree:** `/Volumes/Hd 1tb/summa-slices/relogio-prova-src` · **branch:** `t3/relogio-prova-src` · **base:** `584ed8444a67b8eddca89007828dce9b627880b4`
**Topo final (código/CI):** `ae4e7a7da4b80bd640fb5dbf1b4d9572719f5d79` — run
[`50406893362`](https://github.com/FariaDev/Experimentos/actions/runs/50406893362)
(`summa-nativo-tauri-builds`) — `conclusion: success`, `headSha` conferido
`ae4e7a7da4b80bd640fb5dbf1b4d9572719f5d79`; 9/9 jobs verdes (checagem rápida e
instaladores nos 3 SOs, confirmar SHA, notificação Linux e dois monitores Linux).
Sem subagentes, sem abrir app/fiel, sem captura, sem dados reais; nenhum arquivo de
`casca-real/src` tocado (`verify:fidelidade` 673), sem allowlist/MODULO.txt/guarda/
updater/CSP/workflow. Commits (sem `Co-Authored-By`): `dbe0070d` (costura),
`dce16c8e` (testes + helper DOM), `ae4e7a7d` (assert de duração sem flake); este
relatório entra em commit próprio `[skip ci]`.

## O que era hora real e como ficou (citações 1.5.3:linha)

O porte já congelava o `agora` do estudo e derivados no shim (`relogioProvaMs`),
mas o renderer (`casca-real/src/**`, cópia byte a byte da 1.5.3) usava
`Date.now()`/`new Date()` reais nesses caminhos — a fiel 1.5.3 congela o main por
inspector e o renderer por CDP (`Date.now`), então o par não via o mesmo relógio:

- `desk/src/course-conversations.mjs:113,115`: `today = new Date()` e o `formatDate`
  que decide só hora × data+hora por `toDateString()`. **Ficou:** com prova o
  `Date` do renderer é congelado e `today` é o instante congelado (conversa da
  semente vira "hoje", só hora).
- `desk/src/chat/chat-conferir.mjs:64`: `capturedAt: Date.now()` no anexo. **Ficou:**
  `capturedAt = INSTANTE_CONGELADO_MS` com prova; hora real sem prova.
- `desk/src/chat/chat-events.mjs:130,152,210`: `setMessageTime(Date.now())`,
  fallback `Date.now()` de `message_end` sem timestamp e `finishTool(now: Date.now())`.
  **Ficou:** todos no instante congelado com prova; `message.timestamp` do
  tradutor (abaixo) alimenta o caso com timestamp.
- `desk/src/chat/chat-turn.mjs:174,186,215,335,348,373,385,422,431`:
  `createLog`, `openSegment`, `startTool`, `paintLive` (`Date.now()-startedAt`),
  `closeSegment`, `markStoppedTurn`, `finishLog`, `markRefusedTurn`. **Ficou:** com
  prova todos em `INSTANTE_CONGELADO_MS` (duração do diário vivo zero → "1s");
  sem prova na hora real.
- `desk/src/worklog/worklog.mjs:222,235,242,308,316,324,332,338` e
  `desk/src/worklog/worklog-view.mjs:183,395,417`: defaults `now = Date.now()`
  (`createLog`, `thinkingDelta`, `closeThinking`, `startTool`, `finishTool`,
  `addError`, `addCompactionError`, `finishLog`, `workRowFrom`, `paint`, `tick`;
  comentários de `worklog-head.mjs:4,7,13`). **Ficou:** idênticos ao resultado da
  fiel com `now` explícito em `INSTANTE`; `paint`/`tick` congelam a duração.
- `desk/src/agents/opencode-events.cjs:36,39,158,201,344` (espelho do
  `tradutorTutor` do porte em `casca-real/tutor-fake.mjs:500,533,622,705,712`):
  `now = () => Date.now()` default, `startedAt: this.now()`, `part.endedAt = this.now()`,
  `timestamp: entry.startedAt || this.now()`. **Ficou:** o shim passa
  `agora: () => relogioProvaMs ?? Date.now()` ao `criarTradutorTutor`; `message_end`
  e `toolCall.endedAt` saem iguais aos da fiel congelada.

## O que mudou (sem colar diff, conforme o pedido)

- `src-tauri/src/relogio_prova.rs` (novo) + `lib.rs:71,1882-1885`: plugin Tauri
  `relogio-prova` com `js_init_script` (preload do frame principal) que publica
  `globalThis.__SUMMA_NATIVO_RELOGIO_PROVA_MS__` **somente** quando
  `SUMMA_NATIVO_RELOGIO_PROVA` passa em `janela::relogio_prova_de` (mesma
  validação decimal/plausível já existente). Sem env/valor inválido, nenhum script
  é registrado — produção inerte. Teste puro `preload_so_com_instante_decimal_plausivel`.
- `casca-real/relogio-prova-renderer.mjs` (novo) importado como primeiro módulo
  de `casca-real/renderer.mjs`: lê o global (mesma validação) e, só quando
  presente, troca `Date` por um `Proxy` que congela `Date.now()`, `new Date()`
  sem argumento e `Date()` sem `new`; argumentos explícitos, `Date.parse`,
  `Date.UTC` e `instanceof Date` seguem o `Date` real. Sem o global, nada é
  alterado (teste de inércia).
- `casca-real/shim-boot.mjs:2` captura `const Date = globalThis.Date` no topo;
  `scripts/gerar-shim-casca.mjs:246-256` move essa linha para a 1ª linha do IIFE
  do shim em `casca.html`, cobrindo todos os módulos embutidos: os waits/sondas do
  shim continuam no relógio real mesmo com o `Date` do renderer congelado.
  `shim-boot.mjs:228-231` inicializa `relogioProvaMs` sincronamente do global;
  `:784` `inicioDaSessaoTutor = relogioProvaMs ?? Date.now()`; `:996` passa
  `agora` ao `criarTradutorTutor`.
- `casca.html` regenerado 2× pelo gerador oficial (2ª: `shim inalterado`,
  CSP `sha256-wsn80xGghF0vyWGFZqCia6168/jGElaRF7Zg5oBSMQ4=`, 3 ocorrências).
- Testes novos: `tests/relogio-prova-src.test.mjs` (relógio do renderer inerte/
  congelado, `worklog/*`, `worklog-view`, `course-conversations`, `chat-conferir`,
  `chat-events/chat-turn` via dispatcher real, prelude em `casca.html`,
  `verify:fidelidade` 673) e 3 casos novos em `tests/casca-relogio-prova-telas.test.mjs`
  (`tradutorTutor` congelado × fiel com `agora` fixo, `tradutorTutor` real, preload
  injetado sem invoke); helpers `tests/ajuda-renderer-prova-dom.mjs` (DOM mínimo +
  `__TAURI__.event.listen` fake) e `tests/apoio-loader-casca-node-modules.mjs`
  (resolve `../node_modules` do renderer no Node).

## Provas vermelho/verde

- **Vermelho na base `584ed844` (testes novos sobre o código sem a correção,
  `node --test` nos dois arquivos):** `tests 25 / pass 16 / fail 9` (exit 1):
  `relogio-prova-renderer.mjs` ausente (`ERR_MODULE_NOT_FOUND`);
  `worklog.mjs:222 createLog` real `1797634742470` × esperado `1797260400000`;
  `worklog-view.mjs:183` meta `'6239min 4s'` × `'1s'`; `course-conversations`
  `'14/12, 12:00'` × `'12:00'`; `chat-conferir.mjs:64` `1797634744168` ×
  `1797260400000`; `chat-turn.mjs:174` `1797634744215` × `1797260400000`;
  `tradutorTutor` `timestamp`/`endedAt` `1797634746056` × `1797260400000`;
  preload injetado `1797634746581` × `1797260400000`; prelude do IIFE ausente.
  Os 16 demais (casos sem prova, fidelidade 673 e os já existentes) verdes.
- **Verde após a correção:** os dois arquivos `tests 25 / pass 25 / fail 0`
  (exit 0).
- **Gates finais (árvore `ae4e7a7d`):** `npm test` → `tests 1899 / suites 9 /
  pass 1896 / fail 0 / skipped 3` (`EXIT=0`); `npm run check` → `sintaxe ok em
  628 arquivos` + guarda-sementes ok (57 entradas na allowlist, 149 declarações);
  `npm run verify:fidelidade` → `673 arquivos conferem com desk/src v1.5.3`;
  `npm run test:tear` → `200/200 passed, 0 failed (2400 steps)`; `git diff --check`
  → exit 0. **Rust:** `cargo test --manifest-path src-tauri/Cargo.toml --lib
  --offline` via `../comum/pesado.sh` (`CARGO_TARGET_DIR=/Volumes/Hd 1tb/summa-slices/orq5/target-agentes`)
  → `533 passed; 0 failed; 1 ignored` (inclui `relogio_prova::testes_relogio_prova::preload_so_com_instante_decimal_plausivel`
  e `janela::testes_janela::relogio_prova_so_aceita_instante_decimal_plausivel`).
  CI final 9/9 jobs verdes nos 3 SOs no `headSha` `ae4e7a7d`.

## Limitações e lacunas

- **Efeito colateral documentado (override global restrito à prova):** com o
  preload ativo, todo módulo do renderer (`casca-real/src/**` e entry) vê
  `Date.now()`/`new Date()` congelados — não só os caminhos listados (é o mesmo
  alcance do patch de `Date.now` que a fiel recebe por CDP); `performance.now()`,
  timers nativos e o shim clássico/embutidos seguem reais graças ao `Date`
  lexical do IIFE (`casca.html`). Em prova, `startup-marks.mjs` registra `epochMs`
  congelado (só consumido com `SUMMA_TEMPO=1`, que não roda na prova). Fora da
  prova o preload não é registrado e o renderer não troca `Date`: nada muda.
- **Fiel × `new Date()` na captura:** os scripts atuais da fiel (ex.
  `scripts/par-estrutural.mjs:133`, `scripts/capturar-par-tela.mjs:139,
  capturar-par-estatisticas-relogio.mjs:135`) patcham só `Date.now` via CDP;
  `new Date()` na fiel continua real. Para `course-conversations.mjs:113`
  (`today = new Date()`), a fiel fora da data de `INSTANTE_CONGELADO_MS` mostra
  data+hora (`14/12, 12:00` em 18/12) enquanto o porte congelado mostra só hora
  (`12:00`). A orquestradora precisa congelar `new Date` também na fiel (ex.
  `Emulation.setVirtualTimePolicy` ou override do construtor no renderer) antes
  de capturar telas com a lista de conversas; registrado como lacuna de captura.
- **Não aberto app nem captura (por pedido):** a injeção real do preload no
  WebView não foi observada em janela; a prova é unitária (Rust + script puro),
  gerador/`casca.html` e os módulos reais do renderer/shim no Node (DOM mínimo
  fake). O CI construiu o app nos 3 SOs e rodou `cargo test`/`npm test`.
- `inicioDaSessaoTutor` (`shim-boot.mjs:784`) não tem teste dedicado do rótulo
  inicial (só é usado até um descritor assumir o `sessaoAtualVar`); o caminho
  `tradutorTutor` foi provado ponta a ponta pelo SSE `casca-tutor-sse`.
- Demais `Date.now()` do renderer fora da lista (ex. `chat.mjs:312`, `queue`,
  `slash`) ficam congelados pelo mesmo override em prova, mas não têm assert
  próprio nesta fatia.
