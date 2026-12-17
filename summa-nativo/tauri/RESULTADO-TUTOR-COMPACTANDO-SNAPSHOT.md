# RESULTADO — tutor-compactando-snapshot: `compactando`/`isCompacting`/religação só com a compactação manual armada

Data: 2026-12-17. Worktree `/Volumes/Hd 1tb/summa-slices/tutor-compactacao`,
branch `t3/tutor-compactando-snapshot` (base `71db5064`), sem push.

Linha datada de progresso (2026-12-17): teste comportamental escrito antes da
produção; vermelho `node --test` 1/3 (as duas asserções da compactação
automática falham); verde 3/3 depois de tirar `compactandoAtivo`; gates
completos verdes.

## 1. Fiel lido (`~/Developer/summa/desk`, só leitura)

| Fiel | O que define |
|---|---|
| `src/agents/opencode-adapter.cjs:456-458` | `snapshot()` devolve `compacting: Boolean(this.compactions.current)`. |
| `src/agents/opencode-compaction.cjs:45-61,66-79,128-140` | `current` só é armado por `begin()` (`:50-61`), chamado por `runCompaction` no pedido manual (`:131-132`) antes do POST (`:135`); a automática sem waiter só dispara `onAuto` no `end`/`failed` (`:68-71`) e nunca chama `begin()`. |
| `src/agents/service.cjs:282,286,292` | `get_state` expõe `isCompacting: !!s.compacting` (só manual, `:292`); `isRunning(state)` (`:282`) e `isTurnActive(state)` (`:286`) incluem `state?.isCompacting` e `adapter.snapshot().compacting` — os dois também só manuais. |
| `tutor-session-ipc.cjs:130-131` | `pi-health` devolve `isRunning: live.bridge.isRunning(state)` e `isCompacting: !!state?.isCompacting`. |
| `src/tutor/tutor-health.mjs:16,21-44` | O renderer sonda `window.desk.health()` a cada 15 s; quando `S.busy`, `:41` testa `data.isRunning || data.isStreaming || data.isCompacting || data.pendingMessageCount` e, se verdadeiro, zera `S.busyStall` e sai. Só quando os quatro estão falsos por 60 s (`:42`) e 3 sondas (`:43-44`) é que a UI destrava (`setBusy(false)`) e mostra o toast `tutor.inactive`. Não há indicador visual dedicado a "compactando": `/compact` só usa `activity('compact.working')` enquanto aguarda o IPC (`src/chat/chat-compact.mjs:38-47`). |
| `send.cjs:104-110` | Depois do prompt aceito, `streaming: bridge.isRunning(current)` (ou fallback `current.isStreaming || current.isCompacting || pendingMessageCount`). Com compactação manual armada, `streaming` volta `true`; o renderer só solta o composer com `result.streaming === false` (`src/chat/chat.mjs:346-350`; mesmo padrão em `:387`), então a UI permanece ocupada. |
| `tutor-session-ipc.cjs:141-144` | `pi-settings` recusa com `err.model.busy` quando `live.bridge.isRunning(current)` está verdadeiro, inclusive durante a compactação manual (`snapshot().compacting`). Na UI, salvar ajustes de modelo/esforço nesse intervalo vira toast de erro. |
| `tutor-relink.cjs:15-24` + `main.cjs:332-337,349,430-432` | `createTutorRelink` só persiste e para a ponte se `toolHost().isBusy()` for falso; `toolHost.isBusy` é `assertIdle` (`tutor-bridge-host.cjs:95-99`), que lê `isTurnActive()` (`service.cjs:286`), incluindo `snapshot().compacting` (só manual). O relink do idioma (`main.cjs:332-337`) e o do login de provedor (`opencode-providers-host.cjs:176-182,220,244`) usam essa mesma decisão. |
| `src/main.mjs:476-484,492-493` | Renderer do relink de idioma: `{relinked:false,busy:true}` pinta `settings.tutorLanguage.note` ("Vale quando o tutor ligar."), não reconecta e rearma a tentativa no próximo `desk-busy` falso (`:492-493`); `{relinked:true}` pinta `settings.tutorLanguage.relinked` e reconecta. |
| `src/opencode-providers.mjs:133-141,256-258` + `src/study/free-models.mjs:58-60` | Login de provedor com `busy:true` fica no estado "concluído, mas ocupado" (`opencodeProviders.connectedButBusy`) e não reconecta a ponte (`:138-139`); a chave grátis só reconecta se `relink.relinked` (`:60`). |

**Conclusão do objetivo 1:** na fiel `snapshot().compacting`/`isCompacting` é
verdadeiro apenas durante o pedido manual armado (`compactions.current`). Quando
verdadeiro, a UI mantém o estado ocupado no health (`tutor-health.mjs:41`),
mantém `streaming` no retorno do envio (`send.cjs:110` → `chat.mjs:350`),
recusa ajustes de tutor (`tutor-session-ipc.cjs:144`) e faz o relink de
idioma/provedor devolver `busy` com o aviso de "na próxima vez" em vez de
derrubar a ponte (`tutor-relink.cjs:18` → `src/main.mjs:479-480` /
`opencode-providers.mjs:135-139,257`). Durante a compactação automática, na
fiel todos esses sinais são falsos (a não ser que haja turno/streaming em
curso, que já conta por si).

## 2. O que mudou no porte

- `casca-real/tutor-fake.mjs`:
  - removido `compactandoAtivo` (declaração e atribuições em
    `compactacaoComecou`/`compactacaoTerminou`/`compactacaoFalhou`);
  - removida `compactacaoComecou` (ela só ligava `compactandoAtivo`);
    `session.compaction.started` agora é ignorado como na fiel quando não há
    espera manual (`tratar`: `if (tipo === 'session.compaction.started') return;`);
  - `compactando()` passa a devolver só `esperaCompactacao !== null`, espelho de
    `Boolean(this.compactions.current)` (`opencode-adapter.cjs:457`). A espera
    continua sendo armada pelo `desk.compact` antes do POST
    (`aguardarCompactacao()`), e `compactacaoEmEspera()`/`desk.compact` já
    seguiam só a espera manual.
- `casca-real/shim-boot.mjs:855-859`: comentário do religamento atualizado para
  "compactação manual armada"; a fiação
  `tutorOcupado: () => tradutorTutor.ocupado() || tradutorTutor.compactando()`
  continua a mesma e agora só vê a manual.
- `casca-real/apoio-shim.mjs:785-795`: `health` não precisou mudar de código;
  `isCompacting` passou a vir de `compactando()` (agora só manual).
- Nada no porte dependia da automática contar em teste; o efeito de UI que
  existia por tabela era `casca-real/src/tutor/tutor-health.mjs:41` (cópia
  fiel) segurar `S.busyStall=0` durante a automática — agora, como na fiel,
  compactação automática sozinha não segura o destravamento por inatividade; se
  houver turno aberto, `ocupado()` continua contando.
- `casca.html` regenerado pelo gerador (CSP novo; bloco do shim com a remoção).
- Teste novo `tests/casca-tutor-compactando-snapshot.test.mjs` (144 linhas, 3
  casos comportamentais via `desk.health()`/`desk.languageRelink()` sobre o
  `shim-boot` real): automática → `isCompacting:false`; automática → relink
  ocioso `{relinked:true}` gravando estado e parando a ponte; manual armada →
  `isCompacting:true` e relink `{relinked:false,busy:true}` sem parar, e depois
  do `ended` volta a `false` e religa.
- `RESULTADO-TUTOR-COMPACTANDO-SNAPSHOT.md` novo.

## 3. Vermelho / verde (saídas reais, bash, worktree)

Vermelho no HEAD `71db5064` (testes escritos antes da produção):

```
✖ compactando: a compactação automática não marca isCompacting como na fiel (35.335042ms)
✖ compactando: a compactação automática não ocupa a religação como na fiel (9.204084ms)
✔ compactando: o pedido manual armado marca isCompacting e ocupa a religação como na fiel (8.792625ms)
ℹ tests 3
ℹ pass 1
ℹ fail 2
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0

compactando: a compactação automática não marca isCompacting como na fiel:
  AssertionError: snapshot().compacting fiel é Boolean(compactions.current): a automática não arma espera manual
  true !== false

compactando: a compactação automática não ocupa a religação como na fiel:
  AssertionError: durante a automática a ponte ociosa religa como na fiel (isTurnActive não vê compactação automática)
  + actual - expected
    {
  +   busy: true,
  +   relinked: false
  -   relinked: true
    }
```

Verde depois da produção (`node --test tests/casca-tutor-compactando-snapshot.test.mjs`):

```
✔ compactando: a compactação automática não marca isCompacting como na fiel (32.956916ms)
✔ compactando: a compactação automática não ocupa a religação como na fiel (7.389625ms)
✔ compactando: o pedido manual armado marca isCompacting e ocupa a religação como na fiel (7.9685ms)
ℹ tests 3
ℹ pass 3
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 216.514708
```

## 4. Gates (saídas reais, bash, worktree)

- Gerador 1: `gerar-shim-casca: CSP sha256-KR3jegDjaDiHpq9FakjMrRAQ4zAnk1ql2Ob+2ykMyhw= -> sha256-myE8yW8yviZ4UYZe5ghn6+HhsghENEPiouva6zvqtQs= (3 ocorrências)`
- Gerador 2: `gerar-shim-casca: shim inalterado (sha256-myE8yW8yviZ4UYZe5ghn6+HhsghENEPiouva6zvqtQs=)`
- `npm run check`: `check: sintaxe ok em 408 arquivos.`
- `npm run verify:fidelidade`: `verify:fidelidade: ok — 673 arquivos conferem com desk/src v1.5.3 (nenhum byte divergiu).`
- `npm test` (exit 0): `ℹ tests 1062 / ℹ suites 9 / ℹ pass 1059 / ℹ fail 0 / ℹ cancelled 0 / ℹ skipped 3 / ℹ todo 0 / ℹ duration_ms 74472.327666`
  (base `71db5064`: 1059/1056/0/3; +3 testes novos).
- `casca.html`: regenerado pelo gerador, CSP novo; `node_modules` permaneceu symlink; `package.json`/lock e `casca-real/src` intocados.
- Sem build, sem app/fiel, sem rede real, sem dados reais, sem `test:janela`.

## 5. Lacunas honestas

- **`health.isRunning`/`isStreaming`:** o porte continua mapeando os dois para
  `ocupado()` (`apoio-shim.mjs:787-791`); na fiel `isRunning` inclui
  `snapshot().compacting` (`service.cjs:282`), então durante a compactação
  manual a fiel devolve `isRunning:true, isStreaming:false, isCompacting:true`
  e o porte devolve só `isCompacting:true`. O renderer usa o OR dos campos
  (`tutor-health.mjs:41`), então o comportamento visível desta fatia é o mesmo;
  alinhar `isRunning` ficou fora do recorte.
- **`waiter.id`:** a fiel guarda `payload.id` do `compaction_start` no waiter
  (`opencode-compaction.cjs:73`), ainda não exposto pelo shim.
- **Automática com turno aberto:** continua ocupando a religação via
  `tradutorTutor.ocupado()` (`aberto` entre `abrirTurno` e `liquidar`), como na
  fiel por `_sending`/`snapshot().busy`; o teste cobre a automática com a ponte
  ociosa (sem turno), que é o caso em que a fiel diverge da contagem antiga.
- **Corrida POST × evento:** o teste da manual exercita a espera armada antes do
  POST e o `ended`; se o `ended`/`failed` chegar antes da resposta HTTP do POST
  o caminho é o mesmo (waiter já armado), sem caso dedicado.
- **Sem prova de app/fiel:** comportamento provado nos testes de nó do shim e
  na leitura da fiel; build, execução real do app/fiel e `test:janela` não
  rodados por ordem do pedido.
