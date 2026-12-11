# Resultado B.3 — tutor/chat sobre a casca (Tauri)

O tutor real da casca 1.5.3 roda sobre o porte Tauri, no mesmo renderer e
nos mesmos fluxos: o boot liga sozinho (`engineReady` com o binário
anunciado), o `connect` devolve estado/modelos/níveis/medidor nos formatos
do host real, e um envio vira um turno em streaming de verdade — aceite do
servidor, `agent_start`, deltas de markdown com KaTeX inline e bloco
pintando ao vivo, `message_end` e `agent_settled` — sem o erro
`r.models` vazando na coluna em nenhuma abertura (Configurações inclusa,
provada aberta). O backend do turno é determinístico e isolado: o mesmo
`fake-opencode.mjs` da medição, no protocolo `opencode serve` que o host
real exercita (HTTP Basic + SSE), dos dois lados da paridade. Nenhum
provedor real foi chamado; nenhuma credencial/config real tocada.

## O caminho real seguido

Provado no log do boot claro com tutor (`boot-claro2.log`, 63 linhas
`SUMMA_CASCA`, 0 `SUMMA_CASCA_ERRO`), nesta ordem:

1. **Boot anuncia o motor.** `casca_config` (Rust) devolve
   `tutorFake`/`tutorBinario` quando `SUMMA_NATIVO_TUTOR_FAKE=1`
   ([lib.rs:115](src-tauri/src/lib.rs:115),
   [tutor.rs:91](src-tauri/src/tutor.rs:91) para a subida). O
   `dadosIniciais` do shim põe esse binário em `detectedOpenCode`, o
   descritor local em `session`/`sessions` e as capacidades do OpenCode
   ([shim-boot.mjs:122](casca-real/shim-boot.mjs:122)) — o `engineReady`
   do renderer liga o `connect` do boot sem clique, como na 1.5.3.
2. **`connect` de verdade.** `REAL desk.connect` → o Rust sobe o fake
   (`node fake-opencode.mjs serve --hostname 127.0.0.1 --port 0`, senha
   gerada local, URL lida do anúncio `server listening on`), abre o SSE e
   o shim fala com o servidor pelo comando HTTP do Rust: `POST
   /api/session`, `GET /api/model` (catálogo pelo mesmo saneamento do
   `catalogModels`), `GET /api/model/default` (seleção), `GET
   /api/session/:id/message` (medidor). Devolve `{state, models, levels,
   session, sessions, messages: [], cards: [], captureAvailable: false,
   contextUsage, engine, capabilities, detectedOpenCode,
   conversationStatus}` ([apoio-shim.mjs:127](casca-real/apoio-shim.mjs:127),
   [tutor-fake.mjs:53](casca-real/tutor-fake.mjs:53),
   [tutor-fake.mjs:152](casca-real/tutor-fake.mjs:152)). A coluna pinta a
   sessão e o chip do modelo; nada de erro.
3. **Envio e aceite.** `REAL desk.prompt` → `POST
   /api/session/:id/prompt {id: attemptId, text, resume: true}` pelo
   transporte do Rust ([tutor.rs:348](src-tauri/src/tutor.rs:348),
   cliente HTTP loopback em [tutor.rs:279](src-tauri/src/tutor.rs:279)).
   O fake aceita com o item `user` (a mesma caixa de aceite do host real,
   `inboxUser`); o shim abre o turno com esse id como `runId` e devolve
   `{streaming: true}` ([apoio-shim.mjs:150](casca-real/apoio-shim.mjs:150)).
   Recusa (HTTP não-200 ou item que não é `user`) devolve
   `{sent: false, retryable: true, error}` e solta a fila do tradutor
   sem abrir turno.
4. **Streaming SSE → renderer.** A thread do Rust lê `GET /api/event`
   (chunked decodificado, blocos SSE parseados —
   [tutor.rs:212](src-tauri/src/tutor.rs:212),
   [tutor.rs:247](src-tauri/src/tutor.rs:247),
   [tutor.rs:403](src-tauri/src/tutor.rs:403)) e emite cada quadro como
   evento Tauri `casca-tutor-sse`; o shim escuta pelos internals
   ([apoio-shim.mjs:278](casca-real/apoio-shim.mjs:278), capability
   `core:event` em `src-tauri/capabilities/default.json`) e o tradutor
   ([tutor-fake.mjs:192](casca-real/tutor-fake.mjs:192)) emite o
   vocabulário Pi na ordem do host real: `agent_start` (no aceite,
   quadros adiantados saem da fila depois dele), `message_start`,
   `message_update` com `text_delta`/`thinking_delta` (o `ended` traz o
   texto inteiro e só o sufixo segue como delta), `message_end` no fecho
   do passo com `contentIndexes` e os campos do modelo, `agent_settled`
   no desfecho da execução. Log do turno claro:
   `REAL desk.eventoTutor "agent_start runId=124fea0c-…"`,
   `REAL desk.health "isStreaming=true"`, `agent_settled` com o mesmo
   runId. `health` segue o poll de 15 s do renderer com
   `isRunning`/`isStreaming` do tradutor e o medidor recalculado.
5. **Providers/status/settings.** Abrir Configurações disparou
   `REAL desk.opencodeProviders` (`GET /api/integration` → a visão do
   reducer real do renderer, embutido no shim) e
   `REAL desk.opencodeStatus` (formato completo com `saved: false` —
   isolamento sem cofre, DECISÃO 14) no boot escuro, 0 erros; `settings`
   troca o modelo com `POST /api/session/:id/model` e relê catálogo e
   níveis (provado em teste Node, DECISÃO no caminho).

## Chamadas `desk.*` do chat: reais × stub

Reais só com `SUMMA_NATIVO_TUTOR_FAKE=1`; desligado, tudo volta ao stub
nomeado do caminho B.1/B.2 (provado nos boots de regressão).

| Chamada | Na B.3 ligada | Prova |
|---|---|---|
| `init`/`getConfig` (fatos do motor) | REAL | boot claro/escuro, log |
| `connect` | REAL | log + chip do modelo na tela |
| `connectCancel` | REAL (retorna `true`, sem voo) | código; DECISÃO 11 |
| `prompt` | REAL (texto) | log + turno na tela |
| `prompt.refs`/`imagens`/`pdfs` | STUB nomeado | log `STUB desk.prompt.refs` no turno com PDF aberto |
| `onEvent` (ouvintes) | REAL por Eventos Tauri | deltas pintando |
| `health` | REAL | log `isStreaming=true/false` |
| `settings` (modelo/nível, refresh) | REAL | teste Node; Configurações abre limpa |
| `opencodeStatus` | REAL (formato, sem cofre) | log escuro |
| `opencodeProviders` | REAL (visão do reducer real) | log escuro + teste Node |
| `tutorWarm` | REAL (`{warmed: true}`) | log do boot |
| `abort` | REAL (`POST …/interrupt`) | código; não exercitado em GUI (DECISÃO 11) |
| `commands` | REAL (`GET /api/command`) | código + teste Node do formato |
| `compact` | REAL no POST, STUB no resumo | código; DECISÃO 10 |
| `respond` | STUB nomeado | nunca chamado (diálogos fora) |
| `retryLastTurn` | STUB nomeado (`refused`) | DECISÃO 8 |
| `onCard` e demais `on*` | STUB (como B.1) | cards fora do recorte |

## Capturas lado a lado (conferidas uma a uma)

Pares (esquerda 1.5.3 × direita Tauri, mesma pergunta, mesmo fake, mesmo
texto de resposta longa com KaTeX inline/bloco e código):

- [par-b3-meio-claro.png](capturas/par-b3-meio-claro.png) — meio do
  streaming (1.5.3 no Passo 4, palavra cortada; Tauri no Passo 6);
  crus: [ref153-meio-claro.png](capturas/ref153-meio-claro.png),
  [meio-claro.png](capturas/meio-claro.png).
- [par-b3-completo-claro.png](capturas/par-b3-completo-claro.png) —
  turno completo (`Fim da resposta longa do tutor.`, ∫x¹², código final).
- [par-b3-meio-escuro.png](capturas/par-b3-meio-escuro.png) e
  [par-b3-completo-escuro.png](capturas/par-b3-completo-escuro.png) —
  idem no escuro.

Method 1.5.3 (isolado, nunca a instalada 1.5.2 nem a consulta `/tmp`):
cópia do `desk` da tag em `~/Library/Caches/summa-nativo/ref153-b3/desk`
com `npm ci` próprio (e `install.js` do Electron na cópia, porque o
`npm ci` bloqueou postinstall), runtime próprio por tema sob o mesmo
cache (`LEARNING_DESK_RUNTIME`/`HOME`/`TMPDIR` isolados), matéria com
`path` + conversa nativa semeada como o harness dos testes do desk,
`env -u ELECTRON_RUN_AS_NODE`, binário do tutor = wrapper para o fake
compartilhado via `LEARNING_DESK_OPENCODE`. Captura por CDP
([scripts/capturar-153-b3.mjs](scripts/capturar-153-b3.mjs)): janela
oculta `DESK_TEST=1`, lista pública do Zen apontada para
`http://127.0.0.1:9` (morta — zero tráfego de provedor), composer dirigido
por mouse/`insertText` reais, quadros do screencast salvos no meio
(bolha com 887–900 chars) e no completo. O log do fake no runtime
1.5.3 claro registra o caminho completo do host real: `POST
/api/session`, `PUT …/mcp/mesa`, `GET /api/model`, `GET /api/event`,
`POST …/prompt`, `GET …/message` (medidor), tudo autorizado.

Lado Tauri: binário copiado para canto próprio
(`casca-b3-prova/bin/`, DECISÃO B.2 nº 10), janela visível dirigida por
`gestos.swift` (clique, digitação, envio), `screencapture` por janela.

Diferenças visíveis honestas nos pares: título da sessão (“Sessão de
10/12, 22:15” × “Sessão do tutor (fake B.3)” — DECISÃO 7), botão
“Conferir” só na 1.5.3 (captura de janela fora do recorte), ícone de
retry só na 1.5.3 (DECISÃO 8), chip do modelo à mostra no Tauri ×
“automático” de esforço na 1.5.3 (DECISÃO 17), linha de refs truncada
diferente. O texto do turno, o markdown, o KaTeX e o estado “pensando… ·
Parar” são os mesmos nos dois lados.

## Paridade dos itens de chat (PARIDADE.md)

| Item | Estado B.3 | Nota |
|---|---|---|
| Tutor (OpenCode) real sobre a casca | [~] | host real sobre o fake determinístico (DECISÃO 1); o caminho é o do binário real |
| Streaming deltas ao vivo | [x] | meio/completo nos pares; teste Node contra o fake servindo |
| Markdown no chat | [x] | headings/listas/código do texto longo nos pares |
| KaTeX inline | [x] | `$f(x)=x^{12}+11$` etc. nos pares |
| KaTeX bloco | [x] | `∫₀¹ x¹² dx = 1/13` nos pares |
| Estado da conexão do tutor | [x] | online sem erro; Configurações abre limpa (era o `r.models`) |
| Coluna do tutor com estado | [x] | sessão, chip, “pensando…”, Parar |
| Providers/status do host | [~] | formatos reais (visão do reducer real); sem cofre de chave (DECISÃO 14) |
| Compactação automática | [ ] | segue fora; manual vira stub nomeado (DECISÃO 10) |
| Cartões de revisão/study cards | [ ] | segue fora (`onCard` stub) |
| Análise de imagem simulada | [ ] | segue fora; verificador de janela segue stub (B.1) |

## DECISÃOs para o Duet (consolidação)

1. **Backend determinístico fake dos dois lados.** O turno inteiro roda
   contra o `fake-opencode.mjs` compartilhado (modo listen/stream do
   executável), nunca contra provedor real — regra do experimento. O
   host exercitado é o real nos dois lados (o da 1.5.3 na captura foi o
   da própria Summa falando com o fake; o do Tauri é o porte mínimo).
   Produção troca o processo filho pelo binário real, pelo mesmo caminho
   do dono do serve.
2. **Transporte no Rust, tradução no shim.** O Rust fala HTTP/SSE por TCP
   loopback com `std` (sem dependência nova, sem abrir o CSP para
   `127.0.0.1`); a tradução SSE→Pi mora em `tutor-fake.mjs`, espelhando a
   divisão `opencode-http`/`opencode-events` do host real. Portar a
   tradução para o Rust fica para a etapa dos hosts de agente — o módulo
   puro já está isolado e testado para migrar.
3. **Eventos Tauri pelos internals.** A escuta usa
   `__TAURI_INTERNALS__.transformCallback` + `plugin:event|listen` com
   `target: {kind: 'Any'}` e capability `core:event` nova
   (`src-tauri/capabilities/default.json`). Sem ela o Tauri recusa a
   escuta (medido: `missing required key target`).
4. **Subconjunto SSE de texto.** Traduzidos: `session.text/reasoning.delta`
   + `.ended` (sufixo), `session.step.started/ended`, `message.updated`
   (modelo), `session.execution.succeeded/interrupted/failed`,
   `session.idle` e `session.error` como falha genérica. Ignorados e
   logados uma vez por tipo (`STUB desk.sseIgnorado`): ferramentas e o
   diário delas, `message.part_updated` de versões antigas, permissões,
   compactação por SSE, `server.connected`. A recusa de modelo vira
   `desk_error` genérico, não a frase detalhada do host (DECISÃO 4 cobre
   também esse corte).
5. **Sem MCP `mesa` nem instruções no envio.** O host real registra o MCP
   (o log do fake na captura 1.5.3 mostra o `PUT …/mcp/mesa` e o canal de
   instruções); o porte B.3 não — o fake responde texto sem ferramentas,
   então o turno não muda. Registrar exige o caminho do `server.mjs` do
   MCP no porte, etapa própria.
6. **Anexos do envio não encaminhados.** `refs` (contexto do PDF),
   `images` e `pdfs` do payload do `prompt` são logados como stub
   nomeado e não entram no POST; só o texto vai (`resume: true`, steer
   vai como `delivery: 'steer'`). Nas capturas o PDF está aberto e a
   linha “Vai junto” aparece dos dois lados, mas o servidor fake só
   recebe o texto nos dois casos — a paridade da bolha não depende disso.
7. **Sessão única fixa, sem histórico.** Id `ses_sumnativo-b3` no fake e
   descritor local `summa-nativo-b3` no renderer; o `connect` devolve
   sempre `messages: []` (sessão nova no servidor, nada a restaurar).
   Trocar/atualizar sessão e recarregar histórico ficam stubs do caminho
   B.1 — o `GET …/message` é usado só pelo medidor.
8. **`retryLastTurn: false` nas capacidades.** O revert é maquinaria do
   host (`opencode-revert.cjs`); sem ele o ícone de retry não aparece
   (diferença visível nos pares) e `desk.retryLastTurn` é stub nomeado
   que devolve `refused`. A 1.5.3 com o fake anuncia `true`.
9. **Marca de grátis sem frases.** `free: {is, policy: '', tail: []}` —
   o `is` segue a regra do custo zero provado (Zen) e `:free`
   (OpenRouter); política/cauda de frases são a tabela do Zen no host
   completo e ficam para o porte dela. No seletor, a nota de grátis não
   aparece; o selo Z do chip aparece (custo zero).
10. **Compactação manual pela metade.** O POST ao fake é real, mas os
    quadros `compaction.*` do SSE são ignorados (DECISÃO 4) e o retorno é
    `{summary: '', tokensBefore: 0}` — o toast de sucesso aparece sem
    resumo nenhum entrar na conversa. Nomeado aqui para não passar por
    silêncio.
11. **Diálogos e cancelamentos nomeados.** `respond` é stub logado
    (permissões do subconjunto não geram diálogo); `abort` chama o
    interrupt de verdade, mas não foi exercitado interativamente na B.3
    (só código e o caminho do interrupt no fake); `connectCancel`
    devolve `true` sem cancelar subida em voo.
12. **Sem reconexão do SSE.** Caiu o fluxo no meio do turno, o tradutor
    fecha as partes e liquida como incerto (`agent_settled`
    `uncertain: true`), como o corte do host para desconexão; reabrir
    automaticamente a cada `ensureEvents` do adaptador real fica para o
    porte do adapter.
13. **Steer mínimo.** Envio durante o turno vai com `delivery: 'steer'`
    no POST e o aceite reabre a leitura na fila do tradutor; a fila de
    volta local do host real (steer-then-followUp) não foi portada.
14. **Sem cofre de chave (de propósito).** `opencodeStatus` devolve o
    formato completo com `saved: false`: isolamento total, nenhuma
    credencial real pode ser lida. Consequência visível: modelo pago no
    seletor pede confirmação a cada escolha (o caminho existe e está
    formatado), e a lista viva do Zen não é buscada nos dois lados
    (base morta na captura 1.5.3; DECISÃO 9 no Tauri).
15. **Captura 1.5.3 por screencast CDP, não por janela.** Janela oculta
    de teste não tem `screencapture -l`; os quadros do screencast
    (1600 px) são a prova, dirigidos por input real do CDP. A semente
    precisou de dois ajustes medidos: config na raiz do runtime
    (`boot-host.mts`) e matéria pelo campo `path` com conversa nativa —
    sem isso a janela cai no setup e o tutor nem liga.
16. **Fake sobe via `node` do PATH.** O spawn de desenvolvimento usa o
    Node da máquina para rodar o `.mjs`; o porte de produção spawna o
    binário real pelo caminho do dono do serve (já existe na Summa).
    Matar o app derruba o fake (vigia de ppid dele) — conferido sem
    processos vivos ao fim.
17. **Chip do modelo preenchido no `connect`.** O porte resolve a
    seleção do `/api/model/default` já no connect e o chip mostra o
    modelo com selo Z; na 1.5.3 capturada o rodapé mostra o esforço
    “automático” (o `state.model` da subida vem `null` na medição por
    CDP). Manter o preenchido é a leitura mais útil do estado; alinhar
    ao `null` da subida é cosmético para a etapa dos hosts.

## Limites honestos

- Turno provado é o de texto com markdown/KaTeX em streaming; raciocínio
  (`thinking_delta`) está traduzido e testado na unidade, não capturado.
- Ferramentas do tutor (mesa, GeoGebra, web) não existem no porte B.3:
  quadro de ferramenta é ignorado e logado (DECISÃO 4/5).
- Histórico, troca de sessão, retry, cards, diálogos, imagens/PDFs
  anexados e compactação com resumo seguem fora, todos nomeados acima —
  nenhum virou corte silencioso.
- O fake é um programa de teste da Summa, não o OpenCode real: formato
  de catálogo/modelos medido contra ele pode divergir do servidor real
  em campos que o fake não emite (aí o saneamento descarta, como no
  host).
- A captura 1.5.3 é de janela oculta de teste (`DESK_TEST`): fiel no
  conteúdo, mas sem barra de título do Electron e em resolução de
  screencast — os pares comparam o miolo, não a moldura.

## Regressão zero (saídas reais desta sessão)

- `npm test` — **32/32** (22 anteriores + 10 novos em
  [tests/casca-tutor.test.mjs](tests/casca-tutor.test.mjs): tradutor
  puro, catálogo/medidor, turno contra o fake servindo em processo e os
  formatos `desk.*` do shim com invoke fakeado).
- `cargo test` (pela trava, `CARGO_TARGET_DIR` compartilhado) — **7/7**
  (3 anteriores + 4 do transporte: chunked, bloco SSE, base loopback,
  Basic auth).
- `npm run test:janela` — **8/8** (boot-eventos, primeira-página,
  salto-impressa-700, busca-contador, chat-formulas, geogebra-carregado,
  tema-claro, tema-escuro).
- `npm run test:atualizador` — **3/3 PASS**.
- Boot B.1 sem PDF e sem tutor fake: 44 linhas `SUMMA_CASCA`, 0 erros,
  `Tutor desligado` na tela (mesma contagem da B.1).
- Boot B.2 com PDF e sem tutor fake: 47 linhas, 0 erros, `REAL
  desk.readPDF`, página 1 pintada, tutor desligado.
- Boots B.3 com tutor (as capturas): claro 63 linhas, 0 erros; escuro
  com Configurações aberta, 0 erros e nenhum `r.models`.

## Reproduzir

```sh
cd summa-nativo/tauri
npm ci            # primeira vez nesta worktree
npm test          # 32/32
npm run tauri build   # binário em ~/Library/Caches/summa-nativo/target-tauri/release/
# boot com o tutor fake e turno em streaming:
env SUMMA_NATIVO_CASCA=1 SUMMA_NATIVO_TUTOR_FAKE=1 \
  FAKE_OPENCODE_STREAM=long SUMMA_NATIVO_CASCA_PDF=<pdf> \
  SUMMA_NATIVO_CASCA_DIR=~/Library/Caches/summa-nativo/casca-b3-prova/claro-1 \
  <binário> 2>log   # digitar "stream longo: …" e enviar
# captura 1.5.3 isolada (cópia própria do desk, nunca /tmp de consulta):
node scripts/capturar-153-b3.mjs claro <meio.png> <completo.png>
```
