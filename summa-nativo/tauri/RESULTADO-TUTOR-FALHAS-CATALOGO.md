# RESULTADO — tutor-falhas-catalogo: frases antigas do catálogo e deliveryEpoch antes do POST

Data: 2026-12-17. Worktree `/Volumes/Hd 1tb/summa-slices/guarda-sementes-ci`,
branch `t3/tutor-falhas-catalogo` (base `060ed7fa`), sem push.

## 1. Fiel lido (`~/Developer/summa/desk`, só leitura)

| Fiel | O que define |
|---|---|
| `src/agents/opencode-failure.mts:18` | `providerFailureMessage`: conta recusada → `message('opencode.event.providerAuthNoProvider')` |
| `src/agents/opencode-failure.mts:17-27` | mesma ordem: freeLimit/freeTier/providerUnreachable/network; `:26` `providerFailed` vs `turnFailed` |
| `src/agents/opencode-failure.mts:37-43` | `turnErrorPayload`: `parseMessage(text)?.key === 'opencode.event.providerFailed'` decide o detalhe cru |
| `src/agents/opencode-provider-auth.mts:15,24-28` | `providerAuthMessage`: vazio → `providerAuthNoProvider`; senão `providerAuth` com `{provider: message('opencodeProviders.chatgpt'\|'opencodeProviders.grok')}` ou id cru |
| `src/locales/pt-BR.json:1944-1946,1950-1955,3341,3343` | frases `opencode.controls.*`/`opencode.event.*` e rótulos `opencodeProviders.chatgpt/grok` |
| `src/locales/en.json:1944-1946,1950-1955,3341,3343` | mesmas chaves em `en` |
| `src/agents/opencode-adapter.cjs:286` | recusa de modelo emite `message('opencode.controls.turnUnavailable')` |
| `src/agents/opencode-adapter-controls.mts:100` | aviso de recuperação: `savedUnavailableRetry` (aplicado) ou `savedUnavailablePick` (sem padrão) |
| `src/agents/opencode-adapter.cjs:99,385-386,408-409` | `selectionEpoch`/`deliveryEpoch`/`recoveryTurn`/`modelRecovery`; `deliverPrompt` incrementa `deliveryEpoch` antes do POST se `delivery !== 'steer'`; `deliverCommand` sempre incrementa antes do POST |
| `src/agents/opencode-adapter-controls.mts:61-66,116-171,214-229` | `sameRefusal` compara `selectionEpoch` e `deliveryEpoch`; `recoverSelection`/`recoverModelChoice`; `setControls` incrementa `selectionEpoch` antes de qualquer espera e espera `modelRecovery` |
| `src/agents/opencode-delivery.cjs:96-141` | `admitTurn`: recusa comprovada lança `notSent`; a época já foi incrementada no início da entrega e a recuperação em voo não completa |

Observação de chave: as frases de `MSG_MODELO_*` na fiel são `opencode.controls.turnUnavailable`,
`opencode.controls.savedUnavailableRetry` e `opencode.controls.savedUnavailablePick` (não
`opencode.event.*`); usei exatamente as chaves das linhas acima.

## 2. O que mudou no porte

- `casca-real/tutor-falhas.mjs:10-30`:
  - `marcaCatalogo(chave, args)` codifica o fio fiel (`U+E000` chave, `U+E001` pares, `U+E002` escape, inclusive argumento aninhado), como `message()` de `src/i18n.mjs:103`.
  - `MSG_PROVEDOR_FALHOU`/`MSG_TURNO_FALHOU`/`MSG_CONTA_SEM_PROVEDOR`/`MSG_MODELO_*`/`MSG_GRATIS_*`/`MSG_REDE`/`MSG_SERVICO_INALCANCAVEL` viram mensagens marcadas com as chaves fiéis.
  - `mensagemRecusaConta` (`:260`) devolve `opencode.event.providerAuth` com o rótulo aninhado (`opencodeProviders.grok`/`chatgpt`) ou id cru, e `providerAuthNoProvider` sem provedor.
- `casca-real/tutor-falhas.mjs:246-251`: `novaEntrega()` agora só incrementa a época de entrega (como `deliverPrompt`/`deliverCommand` antes do POST); `abrirTurno(turno)` registra o turno aceito (como `openTurn`), sem bump.
- `casca-real/apoio-shim.mjs:398,659-663,1056`: dependência `iniciarEntrega` chamada em `prompt` (quando não é `steer`) antes de qualquer espera/POST e em `retryLastTurn` antes do POST de reenvio; recusa antes do aceite não chama `abrirTurno`, mas a época já invalidou a recuperação em voo.
- `casca-real/shim-boot.mjs:818,4693`: `aoRecusarModelo` segue chamando `recuperar`; `aoAbrirTurno` chama `abrirTurno`; `settings` já usava `escolhaDoAluno()` antes das esperas e esperava a recuperação, agora coberto pelo teste pelo `shim-boot`.
- `casca.html` regenerado pelo gerador (CSP novo).
- Testes: novo `tests/casca-tutor-falhas-catalogo.test.mjs` (frases em `pt-BR`/`en`, recusa de envio invalidando recuperação, `settings` concorrente pelo `shim-boot`); ajustes de expectativa/API em `tests/casca-tutor-falhas.test.mjs`, `tests/casca-tutor-falhas-classes.test.mjs` e `tests/casca-tutor-b8.test.mjs`.

## 3. Vermelho / verde (saídas reais)

Vermelho (antes da implementação de produção, testes novos/ajustados no HEAD `060ed7fa`):

```
✖ falhas: frases antigas são marcadas do catálogo fiel e traduzem em pt-BR e en
  + actual: 'O OpenCode não respondeu neste turno. Envie de novo; se falhar outra vez, escolha outro modelo.'
  - expected: 'opencode.event.providerFailed'
✖ envio recusado antes do aceite invalida a recuperação de modelo em voo
  assert.equal(avisos.some((e) => e.code === 'OPENCODE_MODEL_UNAVAILABLE'), false)
  actual: true, expected: false
✖ recuperação: ... TypeError [Error]: c.recuperacao.abrirTurno is not a function (4 casos)
✖ falhas: classifica recusa de modelo... parseMessage(...).args.provider
  actual: undefined, expected: 'opencodeProviders.grok'
```

O caso `settings concorrente pelo shim-boot` já passava no HEAD (a espera existia desde a
fatia anterior; a lacuna era só a falta de caso npm que importasse o `shim-boot`); ele fica
como cobertura de regressão e passa no verde. `tests/casca-tutor-b8.test.mjs` falhou no
`npm test` cheio antes do ajuste de expectativa antiga (`actual 'opencode.event.providerFailed'`,
`expected 'O OpenCode não respondeu neste turno...'`) e foi alinhado à constante marcada.

Verde (targeted):

```
✔ falhas: frases antigas são marcadas do catálogo fiel e traduzem em pt-BR e en
✔ envio recusado antes do aceite invalida a recuperação de modelo em voo
✔ settings concorrente pelo shim-boot: escolha do aluno vence a recuperação em voo
... (demais casos das fatias 060ed7fa)
ℹ tests 18 / suites 0 / pass 18 / fail 0
```

`tests/casca-tutor.test.mjs`: `ℹ tests 24 / pass 24 / fail 0`.

## 4. Gates (saídas reais, bash, worktree)

- Gerador 1: `gerar-shim-casca: CSP sha256-2PYb4etbucUzYig0dJDKvWUOVNseuOqXh0Me4pUCh3E= -> sha256-tb8rhPL21go5oior+Wh1MBX4rMxucwWfMWRWfWU2HaQ= (3 ocorrências)`
- Gerador 2: `gerar-shim-casca: shim inalterado (sha256-tb8rhPL21go5oior+Wh1MBX4rMxucwWfMWRWfWU2HaQ=)`
- `npm run check`: `check: sintaxe ok em 404 arquivos.`
- `npm run verify:fidelidade`: `verify:fidelidade: ok — 673 arquivos conferem com desk/src v1.5.3 (nenhum byte divergiu).`
- `npm test`: `tests 1043 / suites 9 / pass 1040 / fail 0 / cancelled 0 / skipped 3 / duration_ms 38278.793458`
  (eram 1040/1037/0/3 na base; +3 testes novos).
- Tamanho: produção sem testes e sem `casca.html` `+32 / -16` (48 linhas alteradas, líquido +16);
  `casca.html` gerado `+33 / -17`; testes novos 159 linhas + ajustes em 3 arquivos (`+18/-15`).
- Sem `test:janela`, sem build, sem app/fiel, sem rede real e sem dados reais.

## 5. Lacunas honestas

- **`deliverCommand`:** a fiel incrementa `deliveryEpoch` em `opencode-adapter.cjs:409` (`deliverCommand`/POST `/api/session/:id/command`). O porte não tem esse caminho de entrega: só lista `GET /api/command` e entrega prompts por `POST /prompt` (`prompt` e `retryLastTurn`, ambos com `iniciarEntrega()`); quando/se existir entrega de comando no shim, precisa chamar `iniciarEntrega()` também.
- **`MSG_COMPACTACAO_FALHOU`/`MSG_COMPACTADA`:** continuam texto puro pt-BR do porte; não estavam na lista de frases do pedido (`MSG_PROVEDOR_FALHOU`, `MSG_TURNO_FALHOU`, `mensagemRecusaConta`, `MSG_MODELO_*`). Na fiel usam `opencode.compact.failed`/`opencode.compacted` (`opencode-events.cjs:258`, `opencode-compaction.cjs:78,107-109`).
- **Recusa de envio:** coberta no caminho real `desk.prompt` recusado (HTTP 503) com recuperação em voo; o `retryLastTurn` também chama `iniciarEntrega()`, mas não há caso npm específico de retry recusado durante recuperação.
- **`settings` concorrente:** o teste cobre a escolha durante a consulta do padrão (`GET /api/model/default` pendente) pelo `shim-boot`, verificando espera, ausência de aviso atrasado e seleção final; a escolha durante o POST do padrão continua coberta no teste unitário de `criarRecuperacaoModelo` (não há caso separado pelo `shim-boot` para esse segundo ponto).
- **`test:janela`, build e app/fiel:** não rodados por ordem do pedido; fica para a orquestradora.
