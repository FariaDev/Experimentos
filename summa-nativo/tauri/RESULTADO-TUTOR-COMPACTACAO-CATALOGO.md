# RESULTADO — tutor-compactacao-catalogo: frases de compactação do catálogo e casos npm de retry/settings

Data: 2026-12-17. Worktree `/Volumes/Hd 1tb/summa-slices/tutor-compactacao`,
branch `t3/tutor-compactacao-catalogo` (base `a9689984`), sem push.

## 1. Fiel lido (`~/Developer/summa/desk`, só leitura)

| Fiel | O que define |
|---|---|
| `src/agents/opencode-events.cjs:258` | `compactionFailed` emite `error` com `message: message('opencode.compact.failed')` (sem argumentos) |
| `src/agents/opencode-compaction.cjs:78` | falha da compactação manual: `Error(message('opencode.compact.failed'))` com `{notSent: false}` (sem argumentos) |
| `src/agents/opencode-compaction.cjs:107` | compactação automática concluída: `desk_warn` `OPENCODE_COMPACTED` com `message: message('opencode.compacted')` (sem argumentos) |
| `src/agents/opencode-compaction.cjs:109` | compactação automática falhou: `desk_error` `OPENCODE_COMPACT_FAILED` com `message: message('opencode.compact.failed')`, `fatal: false` (sem argumentos) |
| `src/chat/chat-compact.mjs:7,29,35,52` | `uiMessage` é `message` de `i18n.mjs`; o cartão usa `opencode.compact.failed`, o toast curto `opencode.compact.failedShort` e a identidade da falha compara com `uiMessage('opencode.compact.failed')` |
| `src/locales/pt-BR.json:1938,1941` / `src/locales/en.json:1938,1941` | frases de `opencode.compact.failed`/`opencode.compacted` nos dois idiomas |
| `src/agents/opencode-adapter.cjs:385-386` | `deliverPrompt` incrementa `deliveryEpoch` antes do POST (inclusive no caminho do retry) |
| `src/agents/opencode-delivery.cjs:96-117` | `admitTurn`: recusa comprovada lança `notSent`, depois da época já incrementada, invalidando a recuperação em voo |
| `src/agents/service.cjs:382-418,426-469` | `retryLastTurn` chama `_deliverPrompt` sem steer (o `streamingBehavior:'followUp'` não vira `delivery:'steer'` no adaptador), passando por `deliverPrompt` |
| `src/agents/opencode-adapter-controls.mts:116-133` | `recoverSelection`: aplica o padrão (`controls.selection` + `POST /model` via `applyFallback`); se a época mudou no meio, com padrão aplicado ainda emite o aviso (`:131`) e retorna |
| `src/agents/opencode-adapter-controls.mts:214-228` | `setControls`: incrementa `selectionEpoch` antes de qualquer espera (`:218`), espera `modelRecovery` (`:220`), e só depois aplica e persiste a escolha do aluno |

## 2. O que mudou no porte

- `casca-real/tutor-falhas.mjs:25-26`:
  - `MSG_COMPACTACAO_FALHOU = marcaCatalogo('opencode.compact.failed')`
  - `MSG_COMPACTADA = marcaCatalogo('opencode.compacted')`
  - Mesmas chaves, sem argumentos, como nos pontos fiéis acima (`opencode-events.cjs:258`,
    `opencode-compaction.cjs:78,107,109`).
- `casca.html` regenerado pelo gerador (2 linhas do shim + hash CSP em 3 ocorrências).
- Testes:
  - `tests/casca-tutor-falhas-catalogo.test.mjs`: chaves marcadas + tradução em `pt-BR` e `en`
    das duas frases; novo caso npm `retryLastTurn recusado antes do aceite invalida a recuperação
    de modelo em voo` (pelo `shim-boot`, stage 200 + POST `/prompt` 503); novo caso npm
    `settings durante o POST do padrão pelo shim-boot: espera a recuperação e a escolha prevalece`
    (bloqueia o POST `/model` do padrão, confere espera, aviso único `applied:true` com
    `MSG_MODELO_TROCADO` e modelo padrão, ordem dos POSTs e seleção final `grok-4.7`).
  - `tests/casca-tutor-falhas.test.mjs`: aviso de compactação concluída casa com `MSG_COMPACTADA`.
  - `tests/casca-tutor-falhas-classes.test.mjs`: expectativa antiga em texto puro passou a
    `MSG_COMPACTACAO_FALHOU`.
- Nenhuma divergência de produção nos dois casos npm novos: ambos já passavam no HEAD (só a
  marcação das frases ficou vermelha), e a implementação existente casa com os arquivos:linha
  fiéis (`apoio-shim.mjs:1056` + `shim-boot.mjs:4693` + `tutor-falhas.mjs:199-202,246-248`;
  `shim-boot.mjs:4400,4408,4445-4461` + `tutor-falhas.mjs:213-236`).
- Tamanho: produção sem testes e sem `casca.html` `+2 / -2` (4 linhas alteradas, líquido 0);
  `casca.html` gerado `+3 / -3`; testes `+76 / -8`.

## 3. Vermelho / verde (saídas reais, bash, worktree)

Linha datada de progresso (2026-12-17): testes escritos antes da produção; vermelho capturado.

Vermelho (produção ainda no HEAD, testes novos/ajustados; alvo
`node --test tests/casca-tutor-falhas-catalogo.test.mjs tests/casca-tutor-falhas.test.mjs tests/casca-tutor-falhas-classes.test.mjs`):

```
✖ falhas: frases antigas são marcadas do catálogo fiel e traduzem em pt-BR e en (0.985166ms)
  AssertionError [ERR_ASSERTION]: Expected values to be strictly equal:
  + actual - expected
  + 'O OpenCode não conseguiu compactar o contexto. Abra uma sessão nova para continuar.'
  - 'opencode.compact.failed'
  at tests/casca-tutor-falhas-catalogo.test.mjs:35:10
ℹ tests 20
ℹ suites 0
ℹ pass 19
ℹ fail 1
ℹ cancelled 0
ℹ skipped 0
```

Os dois casos npm novos já passavam no vermelho (comportamento correto no HEAD; eram lacuna de
cobertura). Depois da produção, o mesmo alvo:

```
✔ retryLastTurn recusado antes do aceite invalida a recuperação de modelo em voo (30.336875ms)
✔ settings durante o POST do padrão pelo shim-boot: espera a recuperação e a escolha prevalece (49.598166ms)
... (demais casos das fatias anteriores)
ℹ tests 20
ℹ suites 0
ℹ pass 20
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
```

## 4. Gates (saídas reais, bash, worktree)

- Gerador 1: `gerar-shim-casca: CSP sha256-tb8rhPL21go5oior+Wh1MBX4rMxucwWfMWRWfWU2HaQ= -> sha256-bR+by5au3jrsYPBf93QzViF1VQ31YwTZmtSEqgNGu/w= (3 ocorrências)`
- Gerador 2: `gerar-shim-casca: shim inalterado (sha256-bR+by5au3jrsYPBf93QzViF1VQ31YwTZmtSEqgNGu/w=)`
- `npm run check`: `check: sintaxe ok em 404 arquivos.`
- `npm run verify:fidelidade`: `verify:fidelidade: ok — 673 arquivos conferem com desk/src v1.5.3 (nenhum byte divergiu).`
- `npm test`: `ℹ tests 1045 / ℹ suites 9 / ℹ pass 1042 / ℹ fail 0 / ℹ cancelled 0 / ℹ skipped 3 / ℹ todo 0 / ℹ duration_ms 38360.102042`
  (eram 1043/1040/0/3 na base; +2 testes novos).
- Sem `test:janela`, sem build, sem app/fiel, sem rede real e sem dados reais. `node_modules`
  permaneceu symlink; `package.json`/lock intocados.

## 5. Lacunas honestas

- **`apoio-shim.mjs:997,999` (`compact`):** recusa HTTP imediata e timeout de 120 s do porte ainda
  lançam `MSG_COMPACTACAO_FALHOU`; a fiel (`opencode-compaction.cjs:115,143-144`) lança
  `opencode.compact.lost`, `err.opencode.refused`/`err.opencode.unconfirmed` (e o timeout fiel é
  240000 ms, `:20`). Fora do pedido desta fatia (só as duas frases do catálogo); fica registrado.
- **`testes-janela/executar.mjs:640-644`:** intocado por regra; compara o texto renderizado em
  português do cartão de compactação (o renderer traduz a mensagem marcada via `uiMessage`), mas
  `test:janela` não foi rodado por ordem do pedido.
- **`deliverCommand`:** continua sem caminho de entrega no porte (lacuna herdada da fatia
  anterior); `iniciarEntrega()` cobre `prompt` e `retryLastTurn`.
- **`test:janela`, build e app/fiel:** não rodados por ordem do pedido; fica para a orquestradora.
