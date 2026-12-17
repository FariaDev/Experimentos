# RESULTADO — tutor-falhas-classes: classes restantes de falha do tutor como a fiel

Data: 2026-12-17. Worktree `/Volumes/Hd 1tb/summa-slices/guarda-sementes-ci`,
branch `t3/tutor-falhas-classes` (base `00bcac8c`), sem push.

## 1. Fiel lido (arquivo:linha, só leitura em `~/Developer/summa/desk`)

| Fiel | O que define |
|---|---|
| `src/agents/opencode-failure.mts:17-27` | `providerFailureMessage`: ordem auth → freeLimit → freeTier → unreachable → network → providerFailed/turnFailed |
| `src/agents/opencode-failure.mts:37-43` | `turnErrorPayload`: `detail` cru só na conta e no fallback sem classe |
| `src/agents/opencode-failure.mts:52-54` | `errorDetail` (texto cru, 400 chars) |
| `src/agents/opencode-failure.mts:65-75` | `MODEL_REFUSAL_RE`/`isModelRefusal` |
| `src/agents/opencode-failure.mts:94-101` | `isProviderAuthError` |
| `src/agents/opencode-failure.mts:105-110,120-165` | `NETWORK_CODES`/`UNREACHABLE_CODES`, `errorChain`/`errorCodes`/`errorMessageChain`/`errorSearchText` |
| `src/agents/opencode-failure.mts:172-194` | `isProviderUnreachableError` e `isNetworkError` |
| `src/agents/opencode-failure.mts:202-225` | `isFreeTierError` (403 + `FreeTierError`) e `isFreeLimitError` (`provider.free-limit`/429 `FreeUsageLimitError`/texto) |
| `src/agents/opencode-failure.mts:233-238` | `errorText` |
| `src/agents/opencode-events.cjs:220-226` | `execution('failed')`: não-recusa emite `error` com `turnErrorPayload('OPENCODE_TURN_FAILED')` |
| `src/agents/opencode-events.cjs:251-260` | `compactionFailed`: frase fixa, `error` cru fica no payload |
| `src/agents/opencode-events.cjs:293-302` | `sessionError`: recusa de modelo vai pelo mesmo `execution('failed')`; o resto é `turnErrorPayload('OPENCODE_SESSION_ERROR')` |
| `src/agents/opencode-provider-auth.mts:43-55,68-73,83-87` | `handleProviderAuth`/`handleProviderError`/`logCompactionFailure`: `erro do provedor: …` e `compactação falhou: …` no desk.log |
| `src/agents/opencode-delivery.cjs:126-137` | `redactErrorDetail`: `~` no home, `***` em token/chave, corte 400 |
| `src/agents/opencode-adapter.cjs:99,157-158` | `selectionEpoch`/`deliveryEpoch`/`recoveryTurn`/`modelRecovery` (zerados no bind) |
| `src/agents/opencode-adapter.cjs:282-289,293-294` | `fromReader`: recusa de modelo loga `JSON.stringify(error)` e chama `recoverModelChoice`; `error` auth vs genérico |
| `src/agents/opencode-adapter.cjs:386,409` | `deliveryEpoch += 1` em envio/comando novo |
| `src/agents/opencode-adapter-controls.mts:61-66` | `sameRefusal`: época de seleção, época de entrega, modelo ativo e turno recusado |
| `src/agents/opencode-adapter-controls.mts:91-114` | `emitRecoveryWarning`: `OPENCODE_MODEL_UNAVAILABLE` com seleção ativa |
| `src/agents/opencode-adapter-controls.mts:116-143` | `recoverSelection`: padrão otimista antes do POST, §657 (aplicado no meio da corrida ainda avisa), restaura salva se POST recusar |
| `src/agents/opencode-adapter-controls.mts:155-171` | `recoverModelChoice`: uma recuperação por turno, erro no log `modelo padrão não aplicado` |
| `src/agents/opencode-adapter-controls.mts:214-229` | `setControls`: `selectionEpoch += 1` antes de qualquer espera e espera `modelRecovery` |
| `src/locales/pt-BR.json:1947-1955` | frases `opencode.event.freeTier/freeLimit/network/providerUnreachable/providerFailed/turnFailed` |

## 2. O que mudou no porte

- `casca-real/tutor-falhas.mjs`:
  - `MSG_GRATIS_RECUSADO`/`MSG_GRATIS_LIMITE`/`MSG_REDE`/`MSG_SERVICO_INALCANCAVEL` (`:20-23`) como mensagem marcada do catálogo (`\uE000opencode.event.…`), igual ao `message(key)` fiel: o renderer traduz e o `freeLimitKey` de `chat-events.mjs:317` reconhece o 429 e cai no aviso de limite do grátis (`paintFreeLimitTurn`), como na fiel.
  - `ehGratisRecusado`/`ehGratisLimite`/`ehServicoInalcancavel`/`ehErroDeRede` (`:99-129`) e `mensagemFalhaProvedor` (`:132`) com a ordem e as regex/códigos da fiel.
  - `cargaDeErroDoTurno` (`:145`) = `turnErrorPayload`; `redigirDetalheDoErro` (`:157`) = `redactErrorDetail`.
  - `criarRecuperacaoModelo` (`:183`): `selectionEpoch`/`deliveryEpoch`/`recoveryTurn`/`modelRecovery`, `mesmoRecusado` = `sameRefusal`, recuperação com padrão otimista antes do POST, §657, restauração da salva e uma por turno.
- `casca-real/tutor-fake.mjs`:
  - `falhaDoTurno` (`:695`) unifica `session.execution.failed` e `session.error` (`:815-819`): recusa de modelo (inclusive via `session.error` = `model-not-found-session-error`) → log do erro cru + `turn_mark` + `aoRecusarModelo`; conta → log redigido + `turn_mark` com provedor; resto → `desk_error` não fatal com a frase da classe e `code` (`OPENCODE_TURN_FAILED`/`OPENCODE_SESSION_ERROR`); detalhe cru só no log (`aoRegistrarLog`).
  - `compactacaoFalhou` (`:674-677`) grava `compactação falhou: …` redigido no log.
  - `abrirTurno` chama `aoAbrirTurno(runId, modelo)` (`:838`) — a fronteira de `deliveryEpoch`.
  - `session.error` deixa de emitir o genérico antigo `'O tutor não conseguiu concluir a resposta.'` e segue a classe fiel; a exceção da permissão recusada no turno (`MSG_PERMISSAO_RECUSADA`) continua.
- `casca-real/shim-boot.mjs`:
  - `recuperacaoModeloTutor` (`:748-793`) liga `criarRecuperacaoModelo` ao `tutorHttp` (`GET /api/model/default`, `POST /api/session/:id/model`), `selecaoTutor`/`definirSelecaoTutor` e ao `desk_warn OPENCODE_MODEL_UNAVAILABLE`; `aoAbrirTurno`→`novaEntrega`, `aoRegistrarLog`→`registrarReal('opencode', linha, 440)` (detalhe cru redigido no desk.log, sem o corte de 160).
  - `deskReal.settings` (`:4395-4408`): escolha de modelo/esforço chama `escolhaDoAluno()` (bump da época) antes de qualquer `await` e espera a recuperação em voo antes de aplicar a escolha, como o `setControls`.
- `testes-fakes/fake-opencode.mjs`: `FAKE_OPENCODE_FAIL` ganhou `unreachable` (`:725,1276`), somando-se aos gatilhos já existentes `free-tier`, `free-limit`, `network`, `model-not-found`, `model-not-found-session-error`, `auth-invalid-grant`. (O `tutor-fake.mjs` do porte é puro, sem env; os gatilhos por env do fake do tutor moram aqui.)
- `scripts/gerar-shim-casca.mjs` não mudou (mesmos módulos embutidos); `casca.html` regenerado pelo gerador.
- `tests/casca-tutor-b8.test.mjs`: a asserção do `session.error` genérico foi alinhada à frase fiel (`providerFailed`), como a lacuna da fatia anterior pedia.

## 3. Vermelho / verde (saídas reais)

Vermelho 1 (implementação de produção revertida ao HEAD, testes novos):
```
=== VERMELHO ===
SyntaxError: The requested module '../casca-real/tutor-falhas.mjs' does not provide an export named 'MSG_GRATIS_LIMITE'
✖ tests/casca-tutor-falhas-classes.test.mjs (178.023041ms)
ℹ tests 1 / pass 0 / fail 1
```

Vermelho 2 (só `tutor-fake.mjs` revertido ao HEAD, classificador novo):
```
✖ tradutor (adendo B8c): sessão morta após recusa mostra o texto do catálogo, não o genérico
✖ tradutor: free-tier, free-limit, rede e inalcançável viram a frase da classe, sem texto cru
✖ tradutor: conta e fallback sem classe gravam o detalhe cru redigido só no log
✖ tradutor: session.error com recusa de modelo marca o turno e pede a recuperação
✖ tradutor: session.error classificado e compactação que falha seguem a frase fiel e o log
ℹ tests 17 / pass 12 / fail 5
AssertionError [ERR_ASSERTION]: Expected values to be strictly equal:
```

Verdeiro (arquivos restaurados, mesmos testes):
```
✔ falhas: free-tier, free-limit, rede e inalcançável têm a classe e a frase do catálogo fiel
✔ falhas: o detalhe do desk.log redige segredo e caminho pessoal e mantém o resto
✔ tradutor: free-tier, free-limit, rede e inalcançável viram a frase da classe, sem texto cru
✔ tradutor: conta e fallback sem classe gravam o detalhe cru redigido só no log
✔ tradutor: session.error com recusa de modelo marca o turno e pede a recuperação
✔ tradutor: session.error classificado e compactação que falha seguem a frase fiel e o log
✔ recuperação: escolha do aluno durante a consulta do padrão vence o aviso atrasado
✔ recuperação: escolha do aluno durante o POST do padrão não perde o aviso nem fica sobrescrita
✔ recuperação: envio novo cancela o atraso e cada turno recupera uma vez
✔ recuperação: padrão igual ao recusado não é saída e POST recusado restaura a salva
ℹ tests 22 / pass 22 / fail 0
```
(`tests/casca-tutor.test.mjs`, que importa `shim-boot.mjs`: `tests 24 / pass 24 / fail 0`.)

## 4. Gates (saídas reais, bash, worktree)

- Gerador 1: `gerar-shim-casca: CSP sha256-qexjge+/7Z3Fvf+jnkFtlAzkBdGvff/YzdxpQf2z7yk= -> sha256-2PYb4etbucUzYig0dJDKvWUOVNseuOqXh0Me4pUCh3E= (3 ocorrências)`
- Gerador 2: `gerar-shim-casca: shim inalterado (sha256-2PYb4etbucUzYig0dJDKvWUOVNseuOqXh0Me4pUCh3E=)`
- `npm run check`: `check: sintaxe ok em 403 arquivos.`
- `npm run verify:fidelidade`: `verify:fidelidade: ok — 673 arquivos conferem com desk/src v1.5.3 (nenhum byte divergiu).`
- `npm test`: `tests 1040 / suites 9 / pass 1037 / fail 0 / cancelled 0 / skipped 3 / duration_ms 152780.78`
  (eram 1030/1027/0/3 na base `00bcac8c`; +10 testes novos).
- Tamanho: produção (sem teste e sem `casca.html`) `+287 / -80` linhas (líquido 207); testes novos 307 linhas + 2/2 no B8c. Sem `test:janela`, sem build, sem app.

## 5. Lacunas honestas

- **Mensagens marcadas só nas classes novas:** `MSG_GRATIS_RECUSADO/LIMITE`, `MSG_REDE` e `MSG_SERVICO_INALCANCAVEL` são `\uE000opencode.event.…` como na fiel (necessário para o `freeLimitKey`); as frases antigas (`MSG_PROVEDOR_FALHOU`, `MSG_TURNO_FALHOU`, `mensagemRecusaConta`, `MSG_MODELO_*`) seguem texto puro em pt-BR do porte — comportamento preservado, divergente da fiel em idioma `en` para essas frases antigas.
- **`deliveryEpoch`:** no porte o bump acontece no `abrirTurno` do tradutor (aceite do turno) e no `settings` com modelo/esforço; a fiel incrementa em `deliverPrompt`/`deliverCommand` (antes do POST) e no `setControls`. A corrida coberta é a de escolha concorrente e de envio novo aceito; um envio recusado antes do aceite não invalida a recuperação (na fiel invalidaria).
- **`modelRecovery` no `settings`:** a espera é feita depois do `connect`/`POST /api/session` e antes de ler o catálogo, como a fiel; não há caso npm que importe `shim-boot` e dirija `settings` concorrente com a recuperação (os testes de corrida exercitam `criarRecuperacaoModelo`; o `casca-tutor.test.mjs` só prova que o shim carrega com a fiação nova).
- **Log do detalhe cru:** vai ao desk.log pelo `registrar_log` (`SUMMA_CASCA REAL desk.opencode "erro do provedor: …"`), redigido e cortado em 400 como a fiel; o `stderr` do Rust corta em 500 chars (o `desk.log` recebe a mensagem inteira). Como na fiel, classes conhecidas (free-tier/free-limit/rede/inalcançável) não levam detalhe ao log — só conta, fallback sem classe, recusa de modelo e compactação falha.
- **`test:janela`:** não rodado (fica para a orquestradora); o gatilho `FAKE_OPENCODE_FAIL=free-tier|free-limit|network|unreachable|model-not-found-session-error` está no fake executável, mas nenhum caso de janela novo foi escrito nesta fatia.
- **`session.error` genérico:** mudou de `'O tutor não conseguiu concluir a resposta.'` para a frase fiel da classe; o teste B8c foi atualizado. A exceção de permissão recusada no turno continua com `MSG_PERMISSAO_RECUSADA`.
