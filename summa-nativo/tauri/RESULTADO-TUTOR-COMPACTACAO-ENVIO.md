# RESULTADO — tutor-compactacao-envio: `opencode.compact.busy`, `err.opencode.unreachable`, corpo e `tokensBefore` do `/compact`

Data: 2026-12-17. Worktree `/Volumes/Hd 1tb/summa-slices/tutor-compactacao`,
branch `t3/tutor-compactacao-envio` (base `ea011169`), sem push.

## 1. Fiel lido (`~/Developer/summa/desk`, só leitura)

| Fiel | O que define |
|---|---|
| `src/agents/opencode-compaction.cjs:129` | `const id = wireMessageId(input.id)` (`src/agents/opencode-ids.mts:50-52`: id `msg_` válido fica, senão cunha um novo) |
| `src/agents/opencode-compaction.cjs:130-131` | com espera manual em curso (`port.compactions.current`), lança `message('opencode.compact.busy')` com `{notSent: true}` antes do POST |
| `src/agents/opencode-compaction.cjs:135` | corpo do POST `/api/session/:id/compact`: `{id, delivery: 'steer'}` (só esses dois campos) |
| `src/agents/opencode-http.cjs:60-68,89` | falha de transporte no `fetch` vira `Error(message('err.opencode.unreachable'))` com `uncertain: true`, `notSent: false`, `code`/`timeout` (timeout só quando a causa é `TimeoutError`) |
| `src/agents/opencode-compaction.cjs:113-119` | `settledResult` devolve `tokensBefore: 0` (inclusive no `timeout`, com `pending: true`) |
| `tutor-session-ipc.cjs:132-139` | `pi-compact` entrega `{summary: result.summary.slice(0, 300), tokensBefore: Number(result.tokensBefore) || 0}`: na fiel o IPC sempre devolve `tokensBefore: 0` |
| `src/locales/pt-BR.json:925,1937` / `en.json:925,1937` | frases de `err.opencode.unreachable` e `opencode.compact.busy` |

O `pi-compact` fiel recebe só `customInstructions`, então `runCompaction` chama
`wireMessageId(undefined)` e cunha um `msg_…` novo por pedido; o texto de
instruções não entra no corpo do `/compact`.

## 2. O que mudou no porte (58 linhas de produto, sem testes/`casca.html`)

- `casca-real/tutor-falhas.mjs:26,30,84-97`:
  - `MSG_COMPACTACAO_OCUPADA = marcaCatalogo('opencode.compact.busy')`
  - `MSG_OPENCODE_INALCANCAVEL = marcaCatalogo('err.opencode.unreachable')`
  - `erroDeTransporteTutor(causa)` espelha `unreachable` fiel: mensagem marcada
    do catálogo, `uncertain: true`, `notSent: false`, `code`/`timeout`
    (`timeout: true`/`code: 'timeout'` quando a causa é `TimeoutError` ou o
    detalhe do invoke diz `timeout`/`timed out`; senão preserva `code` se vier
    objeto e devolve `code: ''`, `timeout: false`).
- `casca-real/tutor-fake.mjs:874,877`:
  - `compactacaoEmEspera()` expõe `esperaCompactacao !== null` (o
    `compactions.current` fiel; só espera manual, não a compactação automática).
  - `aguardarCompactacao()` com espera já armada rejeita com
    `opencode.compact.busy` e `{notSent: true}` (antes: `opencode.compact.failed`).
- `casca-real/apoio-shim.mjs:994-1033`:
  - `compact` checa `compactacaoEmEspera()` logo depois de `garantirTutor()` e
    antes de armar a espera/POST; concorrente lança `MSG_COMPACTACAO_OCUPADA`
    com `{notSent: true}` sem POST `/compact`.
  - a espera é armada junto do POST e abandonada em qualquer falha de
    `sessaoCorrenteCompleta`/`tutorHttp`, como o `catch` do `runCompaction` fiel.
  - corpo do POST: `{id: idDoFioDeMensagem(), delivery: 'steer'}` (antes:
    `{id: randomUUID()}`).
  - removido `usoTutor()` do caminho do compact; sucesso e timeout devolvem
    `{summary, tokensBefore: 0}`.
- `casca-real/shim-boot.mjs:17,892-905`:
  - `tutorHttp` embrulha a rejeição do `invoke('casca_tutor_http')` em
    `erroDeTransporteTutor`; é o ponto único do transporte (raiz), então vale
    para todo pedido HTTP do tutor e não só o `/compact`.
- `casca.html` regenerado pelo gerador (CSP novo).
- Teste novo `tests/casca-tutor-compactacao-envio.test.mjs` (175 linhas, 4 casos):
  1. compactação concorrente → `opencode.compact.busy`, `{notSent: true}`, sem
     segundo POST `/compact`, primeira espera preservada e próxima liberada;
  2. falha de transporte no POST → `err.opencode.unreachable`, `uncertain: true`,
     `notSent: false`, `timeout: false`, `code: ''`, erro cru do invoke não
     vaza, sem reenvio e próxima tentativa funciona;
  3. corpo do POST com exatamente `id` (`msg_` 12 hex + 14 base62) e
     `delivery: 'steer'`;
  4. `tokensBefore: 0` com uso medido no `/message` (1100 tokens) no sucesso e
     no timeout de 240000 ms (relógio fake).

## 3. Vermelho / verde (saídas reais, bash, worktree)

Linha datada de progresso (2026-12-17): teste novo escrito antes da produção;
vermelho no HEAD `ea011169`:

```
✖ compact: concorrência recusa com opencode.compact.busy antes do POST e preserva a primeira espera
  + actual: 'opencode.compact.failed'
  - expected: 'opencode.compact.busy'
✖ compact: falha de transporte no POST vira err.opencode.unreachable com incerteza, sem reenvio
  + actual: undefined
  - expected: 'err.opencode.unreachable'
✖ compact: corpo do POST é {id: msg_…, delivery: steer} como a fiel
  actual keys: ['id']; expected: ['delivery', 'id']
✖ compact: pi-compact devolve tokensBefore 0 como a fiel, mesmo com uso medido e no timeout
  actual: {summary: 'Resumo com uso.', tokensBefore: 1100}
  expected: {summary: 'Resumo com uso.', tokensBefore: 0}
ℹ tests 4 / pass 0 / fail 4 / cancelled 0 / skipped 0 / todo 0 / duration_ms 21308.39025
```

Verde depois da produção (2026-12-17):

```
✔ compact: concorrência recusa com opencode.compact.busy antes do POST e preserva a primeira espera (31.766625ms)
✔ compact: falha de transporte no POST vira err.opencode.unreachable com incerteza, sem reenvio (7.318625ms)
✔ compact: corpo do POST é {id: msg_…, delivery: steer} como a fiel (7.956625ms)
✔ compact: pi-compact devolve tokensBefore 0 como a fiel, mesmo com uso medido e no timeout (8.977625ms)
ℹ tests 4 / pass 4 / fail 0 / cancelled 0 / skipped 0 / todo 0 / duration_ms 220.482917
```

## 4. Gates (saídas reais, bash, worktree)

- Gerador 1: `gerar-shim-casca: CSP sha256-sQA/Go1ZIuMKgYu2jwfom2oH8cvqUdDrMYLvmQhCtTk= -> sha256-R6EZBTz66qoVfhQ57+ZLrOgSozdrHeNIQv0y262WipU= (3 ocorrências)`
- Gerador 2: `gerar-shim-casca: shim inalterado (sha256-R6EZBTz66qoVfhQ57+ZLrOgSozdrHeNIQv0y262WipU=)`
- `npm run check`: `check: sintaxe ok em 406 arquivos.`
- `npm run verify:fidelidade`: `verify:fidelidade: ok — 673 arquivos conferem com desk/src v1.5.3 (nenhum byte divergiu).`
- `npm test` (exit 0): `ℹ tests 1054 / ℹ suites 9 / ℹ pass 1051 / ℹ fail 0 / ℹ cancelled 0 / ℹ skipped 3 / ℹ todo 0 / ℹ duration_ms 87647.735583`
  (base `ea011169`: 1050/1047/0/3; +4 testes novos).
- `casca.html`: `+42 / -12` gerados; `node_modules` permaneceu symlink;
  `package.json`/lock e `casca-real/src` intocados.
- Sem `test:janela`, sem build, sem app/fiel, sem rede real, sem dados reais.

## 5. Lacunas honestas

- **`code`/`timeout` do transporte:** o `invoke` do Rust rejeita com string, sem
  `cause.code`/`Error.name`; o porte detecta timeout por `timeout`/`timed out`
  no texto (e por `name === 'TimeoutError'`/`code` se vier objeto). Para as
  demais falhas de transporte fica `code: ''` e `timeout: false`, como um
  `fetch failed` sem código na fiel.
- **Escopo do mapeamento:** `tutorHttp` cobre todo o transporte HTTP do tutor
  (`/compact`, prompt, comandos, catálogo etc.), como o `request` do cliente
  fiel; chamadas que já engoliam o erro com `.catch` continuam engolindo.
- **`opencode.compact.busy` só olha a espera manual:** a compactação automática
  em andamento (`compactandoAtivo`/`isCompacting`) não bloqueia o `/compact`,
  pois na fiel o teste é `compactions.current`; a compactação automática só
  aparece no `health`/religamento.
- **Lacunas herdadas fora do recorte:** `action` como string simples em
  `err.opencode.refused`/`err.opencode.unconfirmed` (ver
  `RESULTADO-TUTOR-COMPACTACAO-ERROS.md`); `session.compaction.delta` no
  tradutor ainda troca `esperaCompactacao.texto` pelo último delta em vez de
  acumular texto.
- **Sem prova de app/fiel:** o comportamento foi provado nos testes de nó do
  shim; `test:janela`, build e execução real do app/fiel não rodados por ordem
  do pedido.
