# RESULTADO — tutor-compactacao-erros: recusa, perda e timeout do `/compact` como a fiel

Data: 2026-12-17. Worktree `/Volumes/Hd 1tb/summa-slices/tutor-compactacao`,
branch `t3/tutor-compactacao-erros` (base `f17333d2`), sem push.

## 1. Fiel lido (`~/Developer/summa/desk`, só leitura)

| Fiel | O que define |
|---|---|
| `src/agents/opencode-compaction.cjs:20` | `COMPACT_TIMEOUT_MS = 240000` |
| `src/agents/opencode-compaction.cjs:57,113-119` | timeout do `CompactionTracker` termina `timeout`; `settledResult` devolve `{id, accepted: true, summary, tokensBefore: 0, pending: true}` (não lança) |
| `src/agents/opencode-compaction.cjs:78` | `compaction_failed` no pedido manual rejeita com `message('opencode.compact.failed')` e `{notSent: false}` |
| `src/agents/opencode-compaction.cjs:115` | `abandoned` (SSE caiu ou `stop`) lança `message('opencode.compact.lost')` com `{uncertain: true, notSent: false}` |
| `src/agents/opencode-compaction.cjs:130-131` | `ensureEvents`/compactação em voo: `opencode.compact.busy` `{notSent: true}` antes do POST |
| `src/agents/opencode-compaction.cjs:135` | corpo do POST `/compact`: `{id: wireMessageId(input.id), delivery: 'steer'}` |
| `src/agents/opencode-compaction.cjs:140` | só `status === 200 && wireItem(payload).type === 'compaction'` é aceite |
| `src/agents/opencode-compaction.cjs:141-144` | abandona a espera; `isRefusal(status)` → `message('err.opencode.refused', {action: 'opencode.action.compact'})` com `{notSent: true, status}`; senão `message('err.opencode.unconfirmed', {action})` com `{uncertain: true, notSent: false, status}` |
| `src/agents/opencode-http.cjs:21,142-144` | `REFUSAL_STATUSES = new Set([400, 401, 404, 409])`; `isRefusal` |
| `src/agents/opencode-adapter.cjs:351,478` | `streamClosed`/`stop` chamam `compactions.abandon(current)` → linha 115 (`opencode.compact.lost`) |
| `src/agents/opencode-adapter.cjs:277` + `opencode-provider-auth.mts:83-86` | só `compaction_failed` grava `compactação falhou: <redigido>` no desk.log; recusa/perda/timeout não gravam linha de falha |
| `tutor-session-ipc.cjs:132-139` | `pi-compact` entrega `{summary: result.summary.slice(0, 300), tokensBefore: Number(result.tokensBefore) || 0}` (o `pending` do núcleo não atravessa o IPC) |
| `src/chat/chat-compact.mjs:44-55` | sucesso/timeout → `toast(uiMessage('compact.done'))` ("Contexto compactado."); falha com `opencode.compact.failed` → cartão no histórico; demais erros → `toast(e.message)` (o toast traduz a mensagem marcada via `toast-queue.mjs`) |
| `src/locales/pt-BR.json:495,918,924,1935,1940` / `en.json:495,918,924,1935,1940` | frases de `compact.done`, `err.opencode.refused`, `err.opencode.unconfirmed`, `opencode.action.compact`, `opencode.compact.lost` |

O que a conversa/log mostram na fiel, por caso (conferido no código e com
`createI18n`/`message` da própria fiel em Node):

- **Recusa HTTP (400/401/404/409):** `desk.compact` rejeita com a mensagem marcada
  `err.opencode.refused` (`action: 'opencode.action.compact'`, string simples — ver
  lacuna) e flags `notSent: true`, `status`; sem linha de falha no desk.log. O renderer
  cai no `toast(e.message)`: em pt-BR, `Não deu para opencode.action.compact agora; nada
  foi escrito e dá para tentar de novo.` (en: `Could not opencode.action.compact right
  now; nothing was written and you can try again.`).
- **Status incerto (qualquer outro não aceite, inclusive 202 ou 200 sem item
  `compaction`):** rejeita com `err.opencode.unconfirmed` e flags `uncertain: true`,
  `notSent: false`, `status`; sem linha de falha no desk.log; toast em pt-BR: `Não deu
  para confirmar opencode.action.compact agora. Pode ter entrado; nada será reenviado
  sozinho.`.
- **Perda do SSE depois do aceite:** `streamClosed` abandona a espera e `settledResult`
  lança `opencode.compact.lost` (`uncertain: true`, `notSent: false`); sem linha de
  falha no desk.log; toast em pt-BR: `A conexão com o OpenCode caiu durante a
  compactação.`.
- **Timeout (240000 ms):** não lança; resolve com o resumo parcial e `tokensBefore: 0`
  (o IPC entrega `{summary, tokensBefore}`). O renderer mostra `toast("Contexto
  compactado.")`, limpa a atividade e relê o medidor — não aparece cartão de falha nem
  aviso.
- **Evento `compaction.failed` (regressão):** o desk.log recebe `compactação falhou:
  …` redigido; a espera manual rejeita com `opencode.compact.failed` e `{notSent:
  false}`; o renderer mostra o cartão do histórico (e o toast curto só fora da tela).

## 2. O que mudou no porte

- `casca-real/tutor-falhas.mjs:26-28`:
  - `MSG_COMPACTACAO_RECUSADA = marcaCatalogo('err.opencode.refused', {action: 'opencode.action.compact'})`
  - `MSG_COMPACTACAO_INCONFIRMADA = marcaCatalogo('err.opencode.unconfirmed', {action: 'opencode.action.compact'})`
  - `MSG_COMPACTACAO_PERDIDA = marcaCatalogo('opencode.compact.lost')`
  - Mesmos bytes de fio da fiel (`message()`), inclusive `action` como string simples.
- `casca-real/tutor-fake.mjs`:
  - `fecharSse()` (`:860-867`) rejeita a espera manual com `MSG_COMPACTACAO_PERDIDA`
    e `{uncertain: true, notSent: false}` (antes: `MSG_COMPACTACAO_FALHOU` sem flags).
  - `compactacaoFalhou()` (`:679-681`) rejeita com `MSG_COMPACTACAO_FALHOU` e
    `{notSent: false}`, como `opencode-compaction.cjs:78`.
  - `abandonarCompactacao()` (`:879-889`) solta a espera manual (`current` do tracker),
    resolve o waiter com o resumo parcial acumulado e o devolve; usado em recusa,
    incerteza, falha do POST e timeout.
- `casca-real/apoio-shim.mjs`:
  - `:12-19`: constantes `TEMPO_LIMITE_COMPACTACAO = 240000`, `STATUS_RECUSA_COMPACTACAO
    = new Set([400, 401, 404, 409])`, sentinela `COMPACTACAO_ESGOTOU`.
  - `compact` (`:993-1035`) segue a ordem da fiel: arma a espera antes do POST; espera o
    POST; rejeição do transporte abandona e repassa o erro; só `200` com item
    `compaction` é aceite (`wireItem`); recusa comprovada lança `MSG_COMPACTACAO_RECUSADA`
    com `{notSent: true, status}`; o resto lança `MSG_COMPACTACAO_INCONFIRMADA` com
    `{uncertain: true, notSent: false, status}`; no aceite corre a espera contra o timer
    de 240000 ms, limpa o timer no `finally`; no timeout abandona a espera e devolve
    `{summary: parcial.slice(0, 300), tokensBefore}` (mesma forma do `pi-compact`).
  - Removidos o timeout de 120000 ms e o `throw Error(MSG_COMPACTACAO_FALHOU)` das
    linhas antigas 997/999.
- `casca.html` regenerado pelo gerador (hash CSP novo).
- Testes novos em `tests/casca-tutor-compactacao-erros.test.mjs` (220 linhas, 5 casos):
  1. recusa HTTP nos 4 status de `REFUSAL_STATUSES` → `err.opencode.refused`, flags,
     sem aviso no histórico, e o compact seguinte funciona (espera liberada);
  2. status 500/503/202 e 200 sem item `compaction` → `err.opencode.unconfirmed`,
     flags, um único POST por tentativa (sem reenvio);
  3. queda do SSE (`casca-tutor-sse-fim`) durante a espera → `opencode.compact.lost`,
     `uncertain: true`, `notSent: false`;
  4. timeout com relógio fake (`node:test mock.timers`, só `setTimeout`): não estoura em
     120 s nem em 239999 ms, resolve em 240000 ms com `{summary: '', tokensBefore: 0}`,
     sem avisos, e o compact seguinte funciona;
  5. tradutor: `compaction.failed` rejeita a espera com `MSG_COMPACTACAO_FALHOU` e
     `notSent: false`, sem emitir `desk_error` (pedido manual).
  Todos os casos de `desk.compact` usam relógio fake para o timer de 240 s não segurar
  o processo nem mascarar vazamento em teste.

## 3. Vermelho / verde (saídas reais, bash, worktree)

Linha datada de progresso (2026-12-17 06:22 -03): testes escritos antes da produção;
vermelho com a produção ainda no HEAD `f17333d2`:

```
✖ compact: recusa HTTP comprovada rejeita com err.opencode.refused, flags e libera a próxima
  + actual: 'opencode.compact.failed'
  - expected: 'err.opencode.refusedactionopencode.action.compact'
✖ compact: resposta sem aceite e status fora da recusa rejeita com err.opencode.unconfirmed, sem reenviar
  + actual: 'opencode.compact.failed'
  - expected: 'err.opencode.unconfirmedactionopencode.action.compact'
✖ compact: perda do SSE durante a espera rejeita com opencode.compact.lost e flags de incerteza
  + actual: 'opencode.compact.failed'
  - expected: 'opencode.compact.lost'
✖ compact: timeout de 240000 ms resolve como a fiel (relógio fake) e libera a espera
  AssertionError: não estoura em 120 s
  + Error: opencode.compact.failed at casca-real/apoio-shim.mjs:999:64
✖ tradutor: compactação que falha rejeita a espera com a frase fiel e notSent false
  + actual: undefined
  - expected: false
ℹ tests 5 / pass 0 / fail 5 / cancelled 0 / skipped 0 / duration_ms 372.554334
```

Verde depois da produção (mesmo arquivo, 2026-12-17 06:26 -03):

```
✔ compact: recusa HTTP comprovada rejeita com err.opencode.refused, flags e libera a próxima (34.337292ms)
✔ compact: resposta sem aceite e status fora da recusa rejeita com err.opencode.unconfirmed, sem reenviar (7.520291ms)
✔ compact: perda do SSE durante a espera rejeita com opencode.compact.lost e flags de incerteza (8.4835ms)
✔ compact: timeout de 240000 ms resolve como a fiel (relógio fake) e libera a espera (8.8815ms)
✔ tradutor: compactação que falha rejeita a espera com a frase fiel e notSent false (0.633333ms)
ℹ tests 5 / suites 0 / pass 5 / fail 0 / cancelled 0 / skipped 0 / todo 0 / duration_ms 229.721166
```

Alvo combinado das fatias de compactação/falhas (`casca-tutor-b8`,
`casca-tutor-falhas`, `casca-tutor-falhas-classes`,
`casca-tutor-falhas-catalogo`, `casca-tutor-compactacao-erros`):
`ℹ tests 32 / pass 32 / fail 0 / duration_ms 10572.228667`.

## 4. Gates (saídas reais, bash, worktree)

- Gerador 1: `gerar-shim-casca: CSP sha256-bR+by5au3jrsYPBf93QzViF1VQ31YwTZmtSEqgNGu/w= -> sha256-sQA/Go1ZIuMKgYu2jwfom2oH8cvqUdDrMYLvmQhCtTk= (3 ocorrências)`
- Gerador 2: `gerar-shim-casca: shim inalterado (sha256-sQA/Go1ZIuMKgYu2jwfom2oH8cvqUdDrMYLvmQhCtTk=)`
- `npm run check`: `check: sintaxe ok em 405 arquivos.`
- `npm run verify:fidelidade`: `verify:fidelidade: ok — 673 arquivos conferem com desk/src v1.5.3 (nenhum byte divergiu).`
- `npm test` (exit 0): `ℹ tests 1050 / ℹ suites 9 / ℹ pass 1047 / ℹ fail 0 / ℹ cancelled 0 / ℹ skipped 3 / ℹ todo 0 / ℹ duration_ms 81724.929667`
  (base da fatia: 1045/1042/0/3; +5 testes novos).
- Tamanho: produção sem testes e sem `casca.html` `+63 / -19` (82 linhas alteradas,
  abaixo de ~100); `casca.html` gerado `+62 / -18`; teste novo 220 linhas.
- Sem `test:janela`, sem build, sem app/fiel, sem rede real e sem dados reais.
  `node_modules` permaneceu symlink; `package.json`/lock intocados.

## 5. Lacunas honestas

- **`action` em `err.opencode.refused`/`err.opencode.unconfirmed`:** a fiel 1.5.3 passa
  `action: 'opencode.action.compact'` como string simples dentro de `message()`, então
  `text()` não traduz o argumento e o toast mostra o literal `opencode.action.compact`
  na frase (verificado com `createI18n`/`message` da fiel). O porte copia os mesmos bytes
  da fiel de propósito; se a fiel aninhar `message('opencode.action.compact')` depois, o
  porte deve acompanhar.
- **Timeout:** o núcleo fiel devolve `{pending: true}` (`opencode-compaction.cjs:119`),
  mas o IPC `pi-compact` (`tutor-session-ipc.cjs:137-139`) entrega só `{summary,
  tokensBefore}`; o shim resolve na mesma forma para o renderer (que mostra
  `compact.done`, sem cartão de falha). O `tokensBefore` do shim continua vindo de
  `usoTutor()` (comportamento anterior do porte), enquanto o núcleo fiel devolve `0` no
  `settledResult` — divergência pré-existente fora do recorte.
- **Falha de transporte no POST `/compact`:** a fiel rejeita o `request` com
  `err.opencode.unreachable` (`opencode-http.cjs:72-77`, flags `uncertain: true,
  notSent: false`); no porte o `tutorHttp` rejeita com o erro cru do invoke e o shim o
  repassa sem marcar catálogo (lacuna herdada, não citada no pedido).
- **Compactação concorrente:** com uma espera já armada, o shim ainda rejeita com
  `opencode.compact.failed` e dispara o POST antes de perceber; a fiel lança
  `opencode.compact.busy` com `{notSent: true}` antes do POST
  (`opencode-compaction.cjs:131`). Fora do recorte desta fatia.
- **Corpo do POST:** o shim mantém `{id: randomUUID}` (o `shim-boot` troca por `msg_…`
  no modo `tutorReal`) sem `delivery: 'steer'`; a fiel envia `{id: wireMessageId(...),
  delivery: 'steer'}` (`opencode-compaction.cjs:135`). Lacuna herdada não alterada.
- **`test:janela`, build, app/fiel:** não rodados por ordem do pedido; o timeout foi
  provado com relógio fake, sem esperar 240 s reais.
