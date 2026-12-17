# Resultado — divergências do tutor da fase-1 (17/12/2026)

Worktree: `/Volumes/Hd 1tb/summa-slices/descritor-conversa-fiel`
Branch: `t3/tutor-divergencias-fase1` (base `a03c3d41`)
Fiel conferida só leitura em `~/Developer/summa`, tag `v1.5.3` (`git show v1.5.3:<arquivo>`).

## Linha de progresso

- 17/12/2026: citações da 1.5.3 conferidas; 4 divergências corrigidas com testes vermelho→verde; gerador 2×, `npm test`, `npm run check` e `npm run verify:fidelidade` verdes; sem alteração em Rust, `casca-real/src`, ESTADO/PARIDADE/sementes.

## Citações conferidas na tag v1.5.3

Todas as linhas abaixo foram lidas com `git show v1.5.3:...` antes de qualquer mudança e batem com o pedido:

1. **`model` no corpo do `/prompt`**:
   - `desk/src/agents/opencode-adapter.cjs:396`: corpo do prompt é
     `{id: wireMessageId(id), text, resume: true, ...(steer), ...(files)}` — sem `model`.
   - `desk/src/agents/opencode-adapter-controls.mts:178-181`: `switchModel` faz
     `POST /api/session/<ses>/model` com `{body: {model: ref}}`.
   - `desk/src/agents/opencode-adapter.cjs:204-205`: criação da sessão monta
     `body` com `...(ref ? {model: ref} : {})`.
2. **Falha ao gravar a sessão nova**:
   - `desk/src/agents/opencode-session-record.mts:8-10`: “A falha da gravação não derruba a ligação: fica o log e a próxima chamada a `recordSessionId` tenta de novo”.
   - `desk/src/agents/opencode-session-record.mts:42-58`: `recordSessionId` envolve `onSessionId` em `try/catch` e só loga.
   - `desk/src/agents/opencode-adapter.cjs:385-400`: `deliverPrompt` segue para `admitTurn`/`POST /prompt` depois do `connect`, sem recusar por falha de registro.
   - `desk/tutor-prompt-host.cjs:168-171`: sem descritor, prompt devolve `{sent:false, retryable:true, error: message('err.opencode.recordMissing')}` (não existe a string “Não foi possível salvar a nova conversa” em `desk/`).
   - `desk/session-library-host.cjs:116-119`: `persist()` antes de `live.session = newSessionPath(...)` na nova conversa.
   - `desk/src/agents/conversations.cjs:230-276`: `createNativeConversation` escreve tmp e publica com `publishExclusive` (escrita em `:257-266`).
3. **Batimento de estudo**:
   - `desk/main.cjs:301`: um único `createStudyHeartbeat({... active: () => !!win && !win.isDestroyed() && (TEST_MODE || heartbeatActive({visible: ..., minimized: ...})), beat: ...})` no processo main.
   - `desk/src/study-heartbeat.mts:32-46`: `intervalMs = 15000`, `setTimer(tick, intervalMs)`, `unref`.
   - `desk/sidechat-window-host.cjs:139-142,191-211`: janela lateral é filha criada por `window.open`/`did-create-window`; não instala batimento.
   - `desk/src/sidechat/sidechat-detach.mjs:193-198`: `detachSidechat` abre a filha e adota o nó; sem timer de estudo.
4. **Estatísticas**:
   - `desk/src/study-data/statistics.cjs:277-279`: `isStableDuplicate` (dedupe) por `id` em `seen`/`seenStable`.
   - `desk/src/study-data/statistics.cjs:407-408`: `duplicate = flag(event.duplicate) || isStableDuplicate(store, id)` e `addsPrompt(flag(event.accepted), duplicate)`.
   - `desk/tutor-prompt-host.cjs:125`: `live.studyServices.accepted({id: crypto.randomUUID(), engine: kind, model: conversations.readNativeConversation(live.session, {runtime})?.model, ...attemptOf(payload.images)})` — `id` novo a cada aceite e modelo do descritor.
   - `desk/src/agents/service.cjs:427-440`: `attemptId` só alimenta `_cancelledAttempts`/`_activePrompts` (Parar); o id local do turno é `crypto.randomUUID()` em `:438`.

## Mudanças

### 1. `/prompt` sem `model` no corpo; modelo por `/model` ou na criação

- `casca-real/apoio-shim.mjs`:
  - O corpo do `POST /api/session/<ses>/prompt` do tutor principal deixou de montar `model`; ficou igual ao da 1.5.3 (`id`, `text`, `resume`, `files`, `delivery`), citando `opencode-adapter.cjs:396` no comentário.
  - O modelo usado em `ultimoTurno`/`abrirTurno`/estatísticas passou a ser o do descritor da conversa (`descricao.model`), com fallback para a seleção corrente (`tutor-prompt-host.cjs:125`).
  - `novaDescricao` passa a gravar `model` no descritor novo (vindo de `loja.selecao`) e a mandar `model: {providerID, id}` na criação real (`opencode-adapter.cjs:204-205`).
  - `retryLastTurn` também não manda mais `model` no corpo do `/prompt` (`opencode-adapter.cjs:396`).
- `casca-real/shim-boot.mjs`:
  - `definirSelecaoTutor` grava a escolha também no descritor da sessão corrente e em `sessaoAtualVar.model`, espelhando `persistSelection` (`opencode-adapter-controls.mts:227`; `native-persistence.cjs:55-57`).
- `casca-real/sidechat-shim.mjs`:
  - `enviarInterno` não manda `model` no corpo do `/prompt` (`opencode-adapter.cjs:396`).
  - `sidechatSetModel` aplica a troca por `POST /api/session/<ses>/model` com `{model: {providerID, id}}` e só persiste no descritor depois do 2xx (`opencode-adapter-controls.mts:178-181`, `:227`).
  - Criação da sessão lateral inclui `model` como ref quando o descritor tem modelo (`opencode-adapter.cjs:204-205`).

### 2. Falha ao gravar a sessão nova só loga e segue

- `casca-real/apoio-shim.mjs`:
  - `gravarNovaSessao` deixou de lançar `Não foi possível salvar a nova conversa do tutor. Tente novamente.`; agora só chama `gravarLojaSessoes` (que já loga via watchdog/`registrarChamada` e nunca lança, como o `persist` fiel).
  - Mantida a ordem do host fiel: grava o descritor antes de `trocarSessaoAtual` em `sessaoCorrenteCompleta` e `newSession` (`session-library-host.cjs:116-119`; `conversations.cjs:230-276`).

### 3. Batimento só na janela principal

- `casca-real/shim-boot.mjs`:
  - O `setInterval` de 15000 ms do batimento de estudo só é instalado quando `!ehLateralSoltado` (janela `mesa-sidechat` não instala timer nem registra `REAL desk.studyHeartbeat`), citando `main.cjs:301`, `study-heartbeat.mts:32-46`, `sidechat-window-host.cjs:139-142,191-211` e `sidechat-detach.mjs:193-198`.

### 4. Estatísticas por `id` novo por aceite, não por `attemptId`

- `casca-real/apoio-shim.mjs`:
  - `registrarPromptAceito` recebe `id: globalThis.crypto.randomUUID()` a cada aceite (`tutor-prompt-host.cjs:125`), mantendo `attemptId` apenas como `idInterno`/`runId` do turno e do Parar (`service.cjs:427-440`).
  - `model` enviado às estatísticas é o do descritor da conversa (`tutor-prompt-host.cjs:125`).

### `casca.html`

- Regenerado por `node scripts/gerar-shim-casca.mjs` (CSP atualizado; segunda execução: `shim inalterado`).

## Testes alterados antes → depois

1. `tests/casca-tutor.test.mjs` — “tutor real sem o fake sobe para listar provedores, envia id e modelo nativos e permite abortar”:
   - Antes: `assert.equal(corpo.model, 'openai/modelo-local')` no `/prompt`; prompt levava `model: 'modelo-local'`; não conferia criação com modelo.
   - Depois: prompt sem `model` (`Object.hasOwn(corpo, 'model') === false`, citando `opencode-adapter.cjs:396`); confere `POST /api/session/<ses>/model` com `modelo-local` (`opencode-adapter-controls.mts:178-181`); confere `criacoes[1].model` igual a `{providerID: 'openai', id: 'modelo-local'}` (`opencode-adapter.cjs:204-205`); `criacoes[0]` nasceu antes da escolha e não tem `model`.
2. `tests/casca-tutor.test.mjs` — “tutor real só loga a falha ao gravar a sessão nova e segue sem recusar o prompt” (antes: “tutor real não envia turno nem troca de conversa antes de gravar a sessão nova”):
   - Antes: esperava `assert.rejects(real.prompt(...), /Não foi possível salvar a nova conversa/)`, `assert.rejects(real.newSession(), ...)`, `prompts === []` e `loja === ''`.
   - Depois: com a gravação falhando, o prompt devolve `streaming: true`, envia `/api/session/ses_servidor1/prompt`, a falha aparece no log nomeado (`tutorSessoes.gravar`) e `newSession` segue devolvendo `tutor/ses_servidor2` tentando gravar o descritor antes de trocar a conversa (contagem de falhas aumenta em 1; citação `opencode-session-record.mts:8-10,42-58`, `opencode-adapter.cjs:385-400`, `tutor-prompt-host.cjs:168-171`, `session-library-host.cjs:116-119`, `conversations.cjs:230-276`). Depois com gravação boa, `loja.current === 'ses_servidor3'` e os prompts são `ses_servidor1` e `ses_servidor3`.
3. `tests/casca-tutor.test.mjs` — “estatísticas da matéria contam só o prompt aceito e não guardam seu texto”:
   - Antes: prompt carregava `model: 'opencode/deepseek-v4.1-flash-free'` e o teste esperava `registro.model === prompt.model`; reenviar o mesmo `attemptId` mantinha `antes + 1` (dedupe por `attemptId`).
   - Depois: o descritor da sessão corrente recebe o modelo no fixture da loja (`tutor-prompt-host.cjs:125`; `opencode-adapter.cjs:396`); `registro.model` é o do descritor; `registro.id` é UUID novo diferente de `attemptId` (`tutor-prompt-host.cjs:125`, `service.cjs:427-440`); o mesmo `attemptId` reenviado conta de novo (`antes + 2`) e ganha outro id (`statistics.cjs:277-279,407-408`).
4. `tests/casca-shim.test.mjs` — “só a janela principal instala o batimento de estudo; a lateral solta não instala timer próprio” (antes: “a janela principal e a janela lateral solta instalam o batimento de estudo”):
   - Antes: exigia `setInterval(..., 15000)` na janela `mesa-sidechat`.
   - Depois: janela principal continua com `REAL desk.studyHeartbeat`; na `mesa-sidechat` não há chamada de 15000 ms nem registro de batimento (`main.cjs:301`, `study-heartbeat.mts:32-46`, `sidechat-window-host.cjs:139-142,191-211`, `sidechat-detach.mjs:193-198`).
5. `tests/casca-b11-fatia5.test.mjs` — “fatias 5: rascunho tem teto, modelo do lateral vai por /model, abortar só interrompe o lateral”:
   - Antes: esperava `corpo.model === 'opencode/free-modelo'` no `/prompt` do lateral.
   - Depois: espera `POST /api/session/ses_side_1/model` com `{model: {providerID: 'opencode', id: 'free-modelo'}}` (`opencode-adapter-controls.mts:178-181`) e corpo do `/prompt` sem `model` (`opencode-adapter.cjs:396`).
6. `tests/casca-xournal-id-fio.test.mjs` — só a mensagem da asserção de `idInterno` foi corrigida para dizer que o `attemptId` interno serve ao `runId` (estatísticas usam id novo, `tutor-prompt-host.cjs:125`); a regex não mudou.

## Vermelho → verde

Comando (bash, no diretório `summa-nativo/tauri`):

```sh
node --test tests/casca-tutor.test.mjs tests/casca-shim.test.mjs tests/casca-b11-fatia5.test.mjs tests/casca-xournal-id-fio.test.mjs
```

- **Vermelho (antes das correções)**: exit 1, com as falhas esperadas das 4 divergências:
  - `AssertionError: modelo do lateral aplicado por POST /model (opencode-adapter-controls.mts:178-181)` (actual `undefined`);
  - `AssertionError: janela lateral solta não instala batimento...` → `janela lateral solta não instala batimento de estudo próprio (sidechat-detach.mjs:193-198)` (actual `false`);
  - `AssertionError: The input did not match ... UUID` com `actual: 'pergunta-stats'` (id era o `attemptId`);
  - `AssertionError: corpo do /prompt sem model (opencode-adapter.cjs:396)` (`true !== false`);
  - `Error: Não foi possível salvar a nova conversa do tutor. Tente novamente.` em `gravarNovaSessao` → `sessaoCorrenteCompleta` → `prompt`.
  - A rodada vermelha inicial também acusou um efeito colateral do primeiro rascunho do teste de estatísticas (ele chamava `desk.settings` e mudava a seleção do teste seguinte de status); o fixture do teste foi trocado por escrita direta do modelo no descritor da loja antes do verde, sem afrouxar nenhuma asserção.
- **Verde (depois das correções)**: exit 0, `tests 45`, `pass 45`, `fail 0`.

## Gates (todos em bash, em `summa-nativo/tauri`)

- Gerador 2×:
  - 1ª: `gerar-shim-casca: CSP sha256-RHvOe9T0Lp4xwEilJrvibifOAkOH8THA8cdI98LruaI= -> sha256-NVotNp0ajPmBTTegx0eGi1O4kw6EVpIRVfsrBOw/oJU= (3 ocorrências)`
  - 2ª: `gerar-shim-casca: shim inalterado (sha256-NVotNp0ajPmBTTegx0eGi1O4kw6EVpIRVfsrBOw/oJU=)`
- `npm test`: exit 0 — `tests 1155`, `pass 1152`, `fail 0`, `skipped 3`.
- `npm run check`: exit 0 — `check: sintaxe ok em 430 arquivos.`; `guarda-sementes: ok — ... 62 entrada(s) na allowlist conferem; 148 declarações no módulo travado.`
- `npm run verify:fidelidade`: exit 0 — `verify:fidelidade: ok — 673 arquivos conferem com desk/src v1.5.3 (nenhum byte divergiu).`
- `cargo test`: não executado — nenhum arquivo Rust foi alterado nesta fatia.

## Lacunas e observações

- A nota da revisão citava só `apoio-shim.mjs:728` para `model` no `/prompt`; o `sidechat-shim.mjs:784` também mandava `model` no corpo do `/prompt` e foi corrigido junto (com `sidechatSetModel` passando a usar `/model`, como o `switchModel` fiel).
- `retryLastTurn` também enviava `model` no corpo do `/prompt`; removido pelo mesmo motivo (`opencode-adapter.cjs:396`).
- Sem app, sem rede real, sem escrita em `estudo/tutor-sessoes.json` ou `activities.json` (testes usam mapa fake/loja injetada); `node_modules` symlink não foi tocado; `casca-real/src`, ESTADO/PARIDADE e sementes não foram tocados.
- O porte ainda mantém sua forma própria de criar a sessão sob demanda no prompt quando a loja está vazia (a 1.5.3 devolve `err.opencode.recordMissing` sem descritor); a divergência pedida era a recusa por falha de gravação, que foi removida, mantendo a ordem de gravação antes da troca.
