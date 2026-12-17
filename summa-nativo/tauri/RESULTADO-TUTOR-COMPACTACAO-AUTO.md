# RESULTADO — tutor-compactacao-auto: `/compact` manual durante a compactação automática como a fiel

Data: 2026-12-17. Worktree `/Volumes/Hd 1tb/summa-slices/tutor-compactacao`,
branch `t3/tutor-compactacao-auto` (base `1eadb6d4`), sem push.

Linha datada de progresso (2026-12-17): teste comportamental escrito antes da
produção; vermelho npm 2/3 no HEAD `1eadb6d4`; verde npm 5/5 depois de desfazer
a parte divergente do busy; gates completos verdes.

## 1. Fiel lido (`~/Developer/summa/desk`, só leitura)

| Fiel | O que define |
|---|---|
| `src/agents/opencode-compaction.cjs:46,50-61` | `this.current = null`; só `begin()` arma `current` (e devolve o mesmo waiter se já houver um). |
| `src/agents/opencode-compaction.cjs:66-79` | `receive`: sem waiter (`current` nulo), `compaction_end`/`compaction_failed` chamam `onAuto('auto-ended'/'auto-failed', payload)`; `compaction_start`/`compaction_delta` são ignorados. Com waiter, `compaction_start` só preenche `waiter.id`; `compaction_delta` acumula `waiter.summary += payload.text` (`:74`); `compaction_end` encerra com `payload.text` ou o resumo acumulado (`:75`); `compaction_failed` encerra com a frase fixa do catálogo e `notSent: false` (`:78`); em nenhum desses ramos `onAuto` é chamado. |
| `src/agents/opencode-compaction.cjs:128-140` | `runCompaction`: `ensureEvents` (`:130`), teste único de ocupado `if (port.compactions.current)` (`:131`), `begin()` (`:132`), POST `/compact` (`:135`); se 200 + item `compaction`, retorna `settledResult(await waiter.promise, id)` (`:140`). A compactação automática nunca chama `begin()`, logo nunca arma `current`. |
| `src/agents/opencode-compaction.cjs:63-64` | Comentário do `onAuto`: compactação automática sem pedido nosso avisa pelo `onAuto`; o evento de pedido manual não duplica aviso — o aviso só existe quando `receive` cai no ramo sem waiter. |
| `src/agents/opencode-adapter.cjs:277-279,418-421,457` | Todo evento `compaction_*` do leitor passa por `this.compactions.receive(type, payload)`; `compact()` chama `runCompaction`; `snapshot().compacting = Boolean(this.compactions.current)`. |
| `tests/opencode-parsers.test.mjs:79-88,113-125` | Casos fiéis: deltas acumulam até o `end`; a automática só avisa pelo `onAuto` quando não há waiter, e o manual não duplica aviso. |

## 2. Conclusão (resposta ao objetivo 1)

Um `/compact` manual pedido enquanto a compactação AUTOMÁTICA está em curso
**não recebe `busy`**: na fiel `compactions.current` é nulo (a automática não
chama `begin()`), então `runCompaction` arma o waiter manual (`begin()`),
faz o POST `/compact` e espera o fim pelo SSE (`opencode-compaction.cjs:131-140`).

A automática não tem espera nem buffer de texto próprios: antes do `begin()`
manual, seus `compaction_start`/`compaction_delta` são ignorados (o texto não é
guardado) e seu `end`/`failed` vai para `onAuto` (aviso). Depois que o manual
arma `current`, os eventos que chegarem enquanto o waiter existir são
capturados por ele: os `delta` da automática acumulam em `waiter.summary`, o
`ended` da automática resolve o pedido manual (com o `text` do evento se não
vazio, senão o resumo acumulado) e o `failed` rejeita o manual com a frase
fixa `opencode.compact.failed`/`notSent: false`; nesse caso `onAuto` não é
chamado, então não sai o aviso automático (`OPENCODE_COMPACTED` /
`OPENCODE_COMPACT_FAILED`). Se o POST manual falhar/for recusado, `abandon`
limpa `current` e a próxima automática volta a avisar pelo `onAuto`.

O porte divergia disso desde `1eadb6d4`: `compactacaoEmEspera()` e
`aguardarCompactacao()` passavam por `compactacaoEmCurso()` =
`compactandoAtivo || esperaCompactacao !== null`, então a automática em curso
recusava o `/compact` com `opencode.compact.busy` antes do POST. A fatia
anterior já tinha documentado em `RESULTADO-TUTOR-COMPACTACAO-ENVIO.md` §5 que
a automática não bloqueia o `/compact` (só aparece no `health`/religamento), e
`1eadb6d4` contrariou isso ao mapear `compactions.current` ↔ `compactandoAtivo`.

## 3. O que mudou no porte

- `casca-real/tutor-fake.mjs:519-520,872-877`:
  - removido `compactacaoEmCurso()`;
  - `compactacaoEmEspera()` volta a expor só `esperaCompactacao !== null` (o
    `compactions.current` fiel, só espera manual);
  - `aguardarCompactacao()` só rejeita com `opencode.compact.busy`/`{notSent: true}`
    quando já há espera manual armada; durante a automática arma a espera e o
    `desk.compact` segue para o POST;
  - `compactando()` volta a `compactandoAtivo || esperaCompactacao !== null`
    (mesmo comportamento anterior a `1eadb6d4`; alimenta `health.isCompacting`
    e a religação, não o `/compact`).
  - Mantido o acúmulo de `session.compaction.delta` em `esperaCompactacao.texto`
    (`:803-804`), que já era fiel.
- `tests/casca-tutor-transporte-fiel.test.mjs:143-210`:
  - o caso antigo que exigia `opencode.compact.busy` durante a automática foi
    substituído por dois casos comportamentais do cenário fiel:
    1. automática em curso + `/compact` manual → não recusa, faz o POST, delta
       anterior ao pedido é ignorado, deltas posteriores acumulam na espera
       manual, `ended` da automática resolve o manual com o resumo acumulado e
       não emite `OPENCODE_COMPACTED`; depois, automática sem espera manual
       emite o aviso `OPENCODE_COMPACTED`;
    2. automática que falha durante a espera manual → rejeita o manual com
       `opencode.compact.failed`/`notSent: false` e não emite
       `OPENCODE_COMPACT_FAILED`; depois, sem espera manual, a falha emite o
       cartão `OPENCODE_COMPACT_FAILED`.
- `casca.html` regenerado pelo gerador (`+5 / -6` no bloco do shim/CSP).
- `RESULTADO-TUTOR-COMPACTACAO-AUTO.md` novo.

## 4. Vermelho / verde (saídas reais, bash, worktree)

Vermelho npm no HEAD `1eadb6d4` (testes escritos antes da produção):

```
✖ compact: falha da automática durante o pedido manual rejeita o manual e não emite o aviso automático (9.925209ms)
  + actual: 'opencode.compact.busy'
  - expected: 'opencode.compact.failed'
✖ compact: pedido manual durante a compactação automática faz POST e a espera recebe o texto e o fim da automática como a fiel (10.107709ms)
  AssertionError [ERR_ASSERTION]: a automática em curso não ocupa o /compact manual: faz o POST
  1 !== 2
ℹ tests 5
ℹ pass 3
ℹ fail 2
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
```

Verde depois da produção (`node --test tests/casca-tutor-transporte-fiel.test.mjs`):

```
✔ compact: pedido manual durante a compactação automática faz POST e a espera recebe o texto e o fim da automática como a fiel
✔ compact: falha da automática durante o pedido manual rejeita o manual e não emite o aviso automático (11.787833ms)
✔ compact: session.compaction.delta acumula o resumo no tradutor como a fiel (8.73475ms)
ℹ tests 5
ℹ pass 5
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 287.385125
```

Testes adjacentes (`envio`, `erros`, `falhas`, `falhas-catalogo`, `b8`):
`ℹ tests 26 / ℹ pass 26 / ℹ fail 0 / ℹ cancelled 0 / ℹ skipped 0`.

## 5. Gates (saídas reais, bash, worktree)

- Gerador 1: `gerar-shim-casca: CSP sha256-O2sJEYkYPIPVy2116B01un/r8bRIwZaDh+9ghjqA5RA= -> sha256-KR3jegDjaDiHpq9FakjMrRAQ4zAnk1ql2Ob+2ykMyhw= (3 ocorrências)`
- Gerador 2: `gerar-shim-casca: shim inalterado (sha256-KR3jegDjaDiHpq9FakjMrRAQ4zAnk1ql2Ob+2ykMyhw=)`
- `npm run check`: `check: sintaxe ok em 407 arquivos.`
- `npm run verify:fidelidade`: `verify:fidelidade: ok — 673 arquivos conferem com desk/src v1.5.3 (nenhum byte divergiu).`
- `npm test` (exit 0): `ℹ tests 1059 / ℹ suites 9 / ℹ pass 1056 / ℹ fail 0 / ℹ cancelled 0 / ℹ skipped 3 / ℹ todo 0 / ℹ duration_ms 58903.950125`
  (base `1eadb6d4`: 1058/1055/0/3; +1 teste: um caso virou dois).
- `casca.html`: regenerado pelo gerador, CSP novo; `node_modules` permaneceu
  symlink; `package.json`/lock e `casca-real/src` intocados.
- Sem build, sem app/fiel, sem rede real, sem dados reais, sem `test:janela`.

## 6. Lacunas honestas

- **`compactando()`/`health.isCompacting` e religação:** continuam verdadeiros
  durante a compactação automática (`compactandoAtivo`), como antes de
  `1eadb6d4` e documentado em `RESULTADO-TUTOR-COMPACTACAO-ENVIO.md` §5;
  na fiel `snapshot().compacting` é `Boolean(compactions.current)`, ou seja,
  falso na automática. Não foi alterado porque não bloqueia o `/compact` e o
  `health`/religamento do shim usa esse sinal de propósito; se a paridade do
  `isCompacting` for exigida, é uma fatia própria.
- **`waiter.id`:** a fiel guarda `payload.id` do `compaction_start` no waiter
  (`opencode-compaction.cjs:73`), mas esse id não é exposto em nenhum retorno
  do shim; não foi portado.
- **Corrida POST × evento:** o teste cobre o evento da automática chegando
  depois do POST manual aceito; se o `ended`/`failed` da automática chegar
  enquanto o POST manual ainda está em voo, o código segue o mesmo caminho
  (waiter já armado), mas esse entrelaçamento não tem caso dedicado.
- **Sem prova de app/fiel:** comportamento provado nos testes de nó do shim e
  na leitura da fiel; build, execução real do app/fiel e `test:janela` não
  rodados por ordem do pedido.
