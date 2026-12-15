# Retomada de sidechat legado da 1.5.3 (retomada-sidechat-legado) — progresso e entrega

## Progresso datado

- 2026-12-15 07:41 — Inventário da fiel 1.5.3 (só leitura em `f1-ref153-base/ref153`): o descritor lateral (`sidechats/sc-<uuid>.json`, `sidechat-store.cjs`) guarda `engine`, `mainSession`, `courseId`, `messages` (cache de exibição), `context`/`contextDeliveredKey`, `delivery` e o caminho nativo no campo em disco `claude` (em memória `nativePath`); **não** carrega `nativeEstablished`/`nativeSessionId`. O `ses_` mora no descritor nativo apontado pelo `nativePath` (`conversations/opencode-<uuid>.json`, criado em `newDescriptor` do `sidechat-manager.cjs` via `createNativeConversation`): na retomada, `ensureChannel`/`createOpenCodeSideEngine` (`sidechat-engine.cjs`) leem esse registro e `connectSide` (`opencode-tutor-host.cjs:178-213`) cria o adaptador com `sessionId: record.nativeSessionId` e `resume: record.nativeEstablished` — o mesmo `admitSession` da principal (`src/agents/opencode-adapter.cjs:191`: `GET /api/session/<ses>`; 404 → `POST /api/session {id: <mesmo ses_>}`). A fiel grava de volta **nos dois** descritores: turnos/modelo/entrega no nativo (`nativePersistence`: `onMessages`/`onSelection`/`persistDelivery`/`onSessionId`) e fala visível/assistant/`delivery` no lateral (`appendMessage`/`saveDescriptor` do manager); a exibição sem canal lê o registro nativo (`storedMessages`). Decisão A do Duet aplicada ao porte: só lateral `opencode` com nativo `nativeEstablished: true` + `ses_` válido retoma; adoção copia o descritor lateral para a loja própria `sidechats.json` com `serverId` = `ses_` legado (fonte viva pós-adoção, como o `onMessages` da retomada principal na loja `tutor-sessoes.json`); arquivos legados nunca são escritos.
- 2026-12-15 07:42 — Vermelho: `node --test tests/casca-retomada-sidechat-legado.test.mjs` falha por export ausente (`ehRetomavelLateralLegado`); com o predicado criado, a unidade passa e a fiação falha no comportamento: lateral retomável segue recusado em leitura e `sidechatWarm` de não-retomável devolve `{warmed: true}` (cunhava sessão efêmera no servidor — vazamento que a guarda nova fecha).
- 2026-12-15 07:43 — Implementação JS (sem Rust): predicado `ehRetomavelLateralLegado` em `leitor-legado.mjs`; resolução do nativo (`nativePath` → `conversations/<base>` → `retomadaLegada {nativeSessionId, model, token}`) na fronteira `leitor-host.mjs`; adoção idempotente + guarda de canal + `GET`→`POST` do `ses_` adotado + recusas nomeadas em `sidechat-shim.mjs`; `casca.html` regenerado pelo gerador. Verde da fatia 5/5; adjacentes leitor+retomada-legada+fatia5 30/30; tutor+tutor-B8 24/24 (pós-regeneração o leitor de novo 13/13, incluindo o bloco embutido); `npm run check` 330 arquivos; `verify:fidelidade` 673 ok. Nenhum `.rs` tocado — `pesado.sh` não usado; nenhum lançamento de app (testes sobre FS virtual + servidor fake; sonda HTTP isolada abaixo).
- 2026-12-15 07:44 — Sonda real (`opencode` v2.5.1, `serve` em porta efêmera com HOME/XDG/config temporários e senha própria, script descartável em `/tmp`): `GET /api/session/ses_lateral_sonda1` → 404; `POST /api/session {id}` → 200 com o mesmo id; `GET` → 200; `POST` repetido → 200 mesmo id; `GET /message` → 200 com `[]` (recriada vazia, como a fiel prevê). Filho encerrado (SIGTERM, exit 143) e base temporária apagada.

## Entrega (2026-12-15)

Fecha o `[~]` do lateral da retomada: lateral legado `opencode` com nativo estabelecido abre adotado na loja própria, garante o `ses_` no `opencode serve` do porte e envia turno pelo canal de sempre (fake nos testes, real em produção), com histórico antigo + novos turnos persistidos só em `sidechats.json`. Pi/Claude/não-estabelecido seguem somente leitura, recusando envio nomeadamente.

### O que a fiel faz (resumo da etapa 1, com as fontes)

- Descritor lateral: `sidechat-store.cjs` — em disco `sidechats/sc-<uuid>.json` + `sidechats/index.json`; campo `claude` em disco = `nativePath` em memória; sem `ses_` no lateral. `validDescriptor`: motor `pi` pede `session`, `claude`/`opencode` pedem `nativePath` (o descritor nativo em `conversations/`).
- Criação: `sidechat-manager.cjs:newDescriptor` cria o descritor nativo próprio do lateral (`createNativeConversation`) e aponta `nativePath` para ele; o `ses_` nasce no servidor e é gravado uma vez no nativo (`native-identity.cjs`, como na principal).
- Retomada: `ensureChannel` recupera/lê o nativo (`recoverNativeConversation`/`readNativeConversation`; sem registro, `recordMissing`) e `createOpenCodeSideEngine` (`sidechat-engine.cjs`) chama `connectSide` (`opencode-tutor-host.cjs:178-213`) com `sessionId`/`resume` do registro — o `admitSession` fiel (`src/agents/opencode-adapter.cjs:191`) faz `GET`; 404 vira `POST {id: <mesmo ses_>}` (recria vazio com o mesmo id).
- Escritas da fiel ao retomar: **os dois** arquivos — turnos/modelo/entrega/`ses_` no nativo via `nativePersistence` (`onMessages`/`onSelection`/`persistDelivery`/`onSessionId`) e fala visível/assistant/`delivery` no lateral via `appendMessage`/`saveDescriptor`; a exibição sem canal lê o registro nativo (`storedMessages`), o modelo sai do nativo (`storedModel`).

### Desenho adotado no porte

| Peça | Desenho |
|---|---|
| Quem retoma | `ehRetomavelLateralLegado` (`leitor-legado.mjs`): lateral `engine==='opencode'` **e** `ehRetomavelLegada(nativo)` (`nativeEstablished===true` + `ses_` válido + não inválido). Resolvido na fronteira: `leitor-host.mjs` lê o `conversations/<base-do-nativePath>` e anexa `retomadaLegada {nativeSessionId, model, token}`; nativo ausente/corrompido = sem campo = somente leitura |
| Onde mora o vínculo | **Loja própria `sidechats.json`** (Decisão A): cópia única do descritor lateral com `serverId` = `ses_` legado, `model` do nativo, `legadoRaiz` = token do nativo, sem marca `legado`; arquivo lateral e nativo legados ficam byte a byte intactos (provado por SHA-256). Índice (`mapping[ctx.path]`) só é apontado se não apontar para outro lateral próprio |
| Servidor | `garantirCanal` do adotado readmite como o `admitSession`: `GET /api/session/<ses>`; 2xx reaproveita, senão `POST {id, location}` — depois disso o turno é o do lateral próprio de sempre (prompt, aceite, SSE roteado por `serverId` na loja, Parar) |
| Histórico | Retrato inicial = `messages` do descritor lateral legado (a mesma lista que o porte já exibia em leitura; projeção corta o envelope). Turnos novos (fala do aluno no envio, assistant no `message_end` do SSE) appendam na cópia adotada e persistem em `sidechats.json` — nunca nos arquivos legados |
| Métodos próprios | Pós-adoção, `prompt`/`save`/`setModel`/`context`/`warm`/`abort` funcionam sobre a cópia (sem "somente leitura" falso). Não adotado: `prompt` e texto de cartão recusam nomeados (retryable false), `save`/`setModel`/`context` lançam nomeado, `warm` devolve `{warmed:false}` **sem** criar sessão no servidor (guarda em `garantirCanal` fecha o vazamento anterior) |
| Escopo | O adotado só resolve no escopo conferido (`mainSession` = token da conversa legada aberta + `courseId`), como o `scoped` fiel; fora dele, `wrongSession` de sempre |

### Arquivos

- `casca-real/leitor-legado.mjs` (+16): `ehRetomavelLateralLegado` e export.
- `casca-real/leitor-host.mjs` (+20/-): `listarLateral` resolve o nativo do `nativePath` e anexa `retomadaLegada` quando retomável.
- `casca-real/sidechat-shim.mjs` (+76/-): `adotarLateralLegado`, adoção na primeira resolução, guarda de canal para legado não adotado, `GET`→`POST` do adotado, recusas em `warm`/texto de cartão, log de abertura retomada.
- `tests/casca-retomada-sidechat-legado.test.mjs` (novo, 5 testes): unidade do predicado + fiação boot real (leitor→adoção→servidor fake com estado) + canal direto (SSE, save, modelo).
- `casca.html` regenerado por `scripts/gerar-shim-casca.mjs` (CSP nova). `casca-real/src` intocado; nenhum `.rs`; `shim-boot.mjs` intocado (a fiação existente `lerLateralLegado`/`sessaoPrincipal` já bastava).

### Testes (vermelho/verde reais)

- Vermelho 1: `SyntaxError` — módulo não provê `ehRetomavelLateralLegado`. Vermelho 2 (só o predicado criado): unidade verde; boot falha — adotado não existe (prompt recusado permanece) e `sidechatWarm({id: sc-não-estabelecido})` devolve `{warmed: true}` em vez de `false` (sessão efêmera cunhada para chat somente leitura).
- Verde da fatia: 5/5 — predicado (8 casos); abrir adota (payload com modelo do nativo e falas antigas sem envelope; `sidechats.json` com `serverId`/`legadoRaiz`, sem marca `legado`; **único** arquivo próprio alterado; SHA-256 de todos os legados antes=depois); aquecer+enviar (`GET` 404 antes do `POST {id}` registrados, turno aceito no `ses_`, primeiro envio com envelope congelado, leitura antigo+novo sem duplicar, `delivery: accepted` persistido, só `sidechats.json` mudou, SHA-256 intacto); não-retomáveis (leitura preservada; prompt pi/opencode-não-estabelecido/claude recusado `/somente leitura/i`; warm `false` sem criar sessão; `save` rejeita; nenhum dos três copiado para a loja); direto (turno SSE completa e persiste com `settled`, `save` e `setModel` persistem na loja mantendo o `serverId`).
- Adjacentes: `casca-leitor-conversas` + `casca-retomada-legada` + `casca-b11-fatia5` → 30/30; `casca-tutor` + `casca-tutor-b8` → 24/24; leitor pós-regeneração → 13/13 (bloco embutido incluso). `npm run check` → 330 arquivos; `verify:fidelidade` → 673 ok, nenhum byte divergiu.
- Sonda real isolada (serve v2.5.1): 404 → POST mesmo id 200 → GET 200 → POST repetido 200 → mensagens `[]`; filho encerrado e base apagada. O turno ponta a ponta no app Tauri compilado não foi rodado nesta fatia (sem build: nenhum `.rs` mudou; o caminho JS é o do lateral próprio já provado na fatia 5 e o fake cobre a fiação leitor→shim→servidor).
- Isolamento/limpeza: nenhum lançamento com dados reais; testes sobre FS virtual e servidor fake em memória; sonda com HOME/XDG/config temporários apagados e filho encerrado; `node_modules` emprestado por symlink removido antes do commit. Suíte completa fica para o CI, por regra.

### Lacunas e decisão

- **Nenhuma DECISÃO PARA O DUET bloqueante:** a guarda de escrita afrouxada é somente a da loja própria `sidechats.json` para o adotado (nasce sem a marca `legado`), exatamente o teto da Decisão A. Arquivos legados (`sidechats/`, `conversations/`) seguem sem nenhum caminho de escrita — provado por SHA-256.
- A fiel grava a retomada nos **dois** descritores legados; o porte grava só a loja própria (Decisão A). Consequência registrada: se a 1.5.3 reabrir os mesmos dados, verá o cache pré-adoção congelado — a migração é unidirecional, então o limite é de ida, não de perda no porte.
- Retrato inicial do adotado = cache `messages` do lateral legado (o que o porte já exibia). A fiel sem canal exibe o registro nativo; se os dois divergirem num dado real (turno só no nativo), o porte não o importa — e também não relê `GET /message` do `ses_` já conhecido no servidor (o fluxo próprio do lateral nunca releu). Turnos novos entram por SSE na loja.
- `delivery` do registro nativo (ex.: `uncertain` só no nativo) não é cruzada na adoção — vale a `delivery` do lateral, como na leitura de hoje; o `hydrateNativeUncertainty` fiel cruza os dois.
- Cartões (`cardAnswer`/`cardDraft`/`cardDismiss`/`cardConclude`) sobre legado não adotado mantêm o comportamento atual (store própria de cartões por `sc-id`, sem escrita legada); só o envio de texto do cartão ganhou a recusa nomeada de somente leitura.
- Loja `sidechats.json` acima do teto do `casca_estudo_gravar` (8 MiB): a gravação falha com log nomeado (`sidechatGravar`) e a adoção vale só na memória da sessão — mesmo teto prático da retomada principal.

### Fechamento

- Commits locais na branch `t3/retomada-sidechat-legado`, sem push, sem trailer: implementação `cb704807e89d9b9c4b87e60b5d607f10ee1f6ff2`; este registro de fechamento vai no commit/docs seguinte.
- Disco no fim: `df -k /` = 45.044.136 KiB disponíveis (23% usado).
