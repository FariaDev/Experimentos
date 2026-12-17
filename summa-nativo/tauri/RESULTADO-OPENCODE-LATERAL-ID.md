# RESULTADO — id da sessão lateral e aviso `OPENCODE_MCP_FAILED` como a 1.5.3 (opencode-lateral-id)

Data: 17/12/2026. Worktree `/Volumes/Hd 1tb/summa-slices/descritor-conversa-fiel`, branch
`t3/opencode-lateral-id`, base `63576f0f` (`t3/opencode-pasta-mcp-final`). Sem build, sem
app/fiel, sem `opencode serve` real, sem rede real, sem dados reais, sem
`~/.local/share/opencode`; fiel só leitura em `~/Developer/summa/desk`. `casca-real/src`,
`ESTADO.md`, `PARIDADE.md`, `scripts/semente-*`, `scripts/guarda-sementes*`,
`scripts/estado-travado/` e `testes-janela/` não foram tocados. `summa-nativo/tauri/node_modules`
não foi reinstalado nem `package.json`/lock alterados. `casca.html` só pelo gerador (2×).
Nenhum arquivo Rust alterado; nenhum `cargo test`/build rodado. Nenhum subagente, stash, push
ou trailer. Diretórios temporários dos testes apagados pelo `test.after`; o diretório de
capturas desta fatia é `capturas-opencode-lateral-id/` (logs versionados).

## 1. Fiel × porte: arquivo:linha da fiel

### 1.1 Id da sessão lateral

| Ponto | Fiel 1.5.3 (`~/Developer/summa/desk`, só leitura) | Porte depois desta fatia |
|---|---|---|
| Descritor lateral novo | `sidechat-manager.cjs:434-455`: `id = sc-<uuid>` (`:435`) e `nativePath` do descritor nativo próprio via `createNativeConversation` (`:451`). | `sidechat-shim.mjs:964-970` mantém `id: sc-<uuid>` e `nativeId: uuid()` (pasta/record nativo). |
| Descritor nativo opencode | `src/agents/conversations.cjs:230-266`: `id = crypto.randomUUID()` (`:240`) e `nativeSessionId: engine === 'opencode' ? null : ...` (`:246`) — o `ses_` vem do servidor (`native-identity.cjs:7-13`). | Lateral novo nasce com `nativeSessionId: null` (não cunha mais `ses_side_N`). |
| Leitura/connect do lateral | `sidechat-engine.cjs:87-95` lê o descritor nativo e chama `connectSide`; `tutor-engine-host.cjs:249-253` (`prepareSide`) usa `record.id` (UUID) como pasta; `opencode-tutor-host.cjs:178-200` passa `sessionId: record.nativeSessionId || ''` (`:194`) e grava o id devolvido por `onSessionId: (id) => conversations.updateNativeConversation(descriptor, {nativeSessionId: id}, {runtime})` (`:197`). | `sidechat-shim.mjs:573-617` usa `abrirConversaNoServe` (dono único já existente) com `idConversa: descritor.nativeId` e `sessaoAtual: String(descritor.nativeSessionId || '')`. |
| Quem cunha o `ses_` / corpo do POST | `src/agents/opencode-adapter.cjs:191-212` (`admitSession`): corpo `{...(this.sessionId ? {id: this.sessionId} : {}), title, location:{directory}}` (`:204-205`), `POST /api/session` (`:206`), id por `wireItem(created.payload).id` (`:208`); em conversa nova (`!this.sessionId`) 2xx com `ses_` válido chama `adoptSession(id)` (`:210`). `adoptSession` grava no descritor (`opencode-session-record.mts:16-21`). | `abrirConversaNoServe` (`apoio-shim.mjs:405-421`) manda `POST /api/session` **sem `id`** quando `sessaoAtual` é vazio e `admitirSessaoDaResposta` (`tutor-mcp-shim.mjs:65-78`, dono único) devolve o `ses_` do envelope. `sidechat-shim.mjs:610-614` adota o `idSessao` e grava em `descritor.nativeSessionId` (como `onSessionId` fiel), salvando a loja só quando mudou. |
| Lateral já gravado com `ses_side_N` | O adaptador fiel não migra nem recunha id antigo: quando `this.sessionId` existe, o POST leva `{id: this.sessionId}` (`opencode-adapter.cjs:204`), a resposta só é aceita se `id === this.sessionId` (`:209`); `adoptSession` só roda quando `!this.sessionId` (`:210`); se vier outro id, loga `sessão não criada: HTTP ..., id recebido ...` e lança `err.opencode.otherSession` (`:211`). Em retomada (`resume`), faz GET antes (`:193-200`). | O `ses_side_N` gravado em `nativeSessionId` é passado como `sessaoAtual`: `abrirConversaNoServe` manda o POST **com** esse `id`; `admitirSessaoDaResposta` exige o mesmo `id` e o valor fica intacto no descritor (sem migração inventada). Se o servidor devolver outro id, loga a linha fiel e lança `err.opencode.otherSession`/`notSent`. Teste de regressão cobre `ses_side_7`. |
| `antesDoPost` do adotado legado | `opencode-adapter.cjs:193` só faz GET quando `resume`; com `nativeSessionId` nulo não há GET. | `sidechat-shim.mjs:603-608`: `antesDoPost` devolve `false` sem `nativeSessionId` (não consulta `/api/session/null`); com `ses_` legado continua GET → 404 → POST com o mesmo id. |

### 1.2 `OPENCODE_MCP_FAILED` (aviso de MCP falho)

| Ponto | Fiel 1.5.3 | Porte depois desta fatia |
|---|---|---|
| Quando o aviso nasce | `opencode-adapter.cjs:246-262` (`registerMcp`): `mcpUnavailable = !outcome.connected` (`:259`); se `outcome.connected` ou `notify === false` retorna (`:260`); senão `emitEvent('warning', {code: 'OPENCODE_MCP_FAILED', message: mcpFailureMessage(outcome.status)})` (`:261`). `openSession` chama `registerMcp()` antes do admit (`:175-181`) — vale para connect, conversa nova, openSession e lateral. | `apoio-shim.mjs:493-512`: `registrarMcpNaPasta` avisa quando `notificar` (connect/new/openSession/legado = `true`); `garantirMcpNaPasta` (envio/retry) avisa só se **não** estava indisponível antes (`notify: !wasUnavailable`). `shim-boot.mjs:5150-5160` avisa também na retomada legada principal. `sidechat-shim.mjs:261-296` avisa no canal lateral (registro e conferência antes do envio). |
| Não repete quando já indisponível | `opencode-mcp-recovery.cjs:25-37` (`ensureMesaMcp`): GET antes do envio; se `failed`/`error`/vazio, `wasUnavailable = adapter.mcpUnavailable` (`:35`) e `registerMcp({replace: true, notify: !wasUnavailable})` (`:36`). Se GET conecta, zera `mcpUnavailable` e republica o prompt (`:28-32`). | `apoio-shim.mjs:508-512` guarda `eraIndisponivel` antes de `garantirMcpMesaNaPasta` e só avisa se `!eraIndisponivel`; `anotarMcpDaPasta` (`:482-490`) limpa/marca por pasta. `sidechat-shim.mjs:285-296` faz o mesmo por lateral. |
| Texto (catálogo fiel) | `opencode-mcp.cjs:73-79` (`mcpFailureMessage`): `/^\d{3}$/` → `opencode.mcp.failed.http` com `{status}`; `timeout` → `opencode.mcp.failed` + `opencode.mcp.reason.timeout`; `failed`/`error` → `...reason.refused`; resto → `...reason.noAnswer`. Textos exatos: pt-BR `src/locales/pt-BR.json:1958-1962`; en `src/locales/en.json:1958-1962`. | `tutor-mcp-shim.mjs:39-45` (`mensagemFalhaMcp`) devolve a **mensagem marcada** com as mesmas chaves (`mensagemTutor`), sem texto duplicado; o renderer traduz pelo catálogo fiel (`casca-real/src/locales/{pt-BR,en}.json`). |
| Onde chega ao usuário | `opencode-adapter.cjs:268` emite `{type:'warning', conversationId, ...}`; `src/agents/agent-service-events.mts:23` traduz para `{type:'desk_warn', message, code}`; no chat principal `src/chat/chat-events.mjs:283-285` faz `console.warn('Tutor:', ...)` e `if (code === 'OPENCODE_MCP_FAILED') toast(e.message)` (`:285`). No lateral `src/sidechat/sidechat.mjs:584-587` só faz `console.warn('Chat lateral:', event.message)` — **não há toast no lateral na fiel**. | Chat principal: `apoio-shim.mjs:496-501` (e `shim-boot.mjs:5154-5156` no legado) emite `desk_warn` com `code:'OPENCODE_MCP_FAILED'`, `conversationId` da conversa e `message` marcada; o renderer fiel transplantado (`chat-events.mjs:283-285`) toasta. Lateral: `sidechat-shim.mjs:266-270` emite o mesmo `desk_warn` no evento lateral; o renderer lateral só loga (`sidechat.mjs:584-587`). |
| Quando some | Toast é efêmero (`src/toast-queue.mjs:23-40`): fica 3200 ms (`:36-40`), entra em fechamento e sai em mais 600 ms (`:39`); um toast novo remove/substitui o anterior na hora (`:28`); não persiste em estado. | Renderer é o mesmo transplantado (`casca-real/src/toast-queue.mjs:23-40`, byte a byte do fiel); nenhum estado novo no shim. |

Textos exatos do catálogo fiel (conferidos por teste):

- pt-BR `opencode.mcp.failed` (`pt-BR.json:1958`): `As ferramentas da Summa não entraram nesta sessão (PDF, GeoGebra, atividades): {reason:key}. Abra a sessão de novo para tentar.`
- pt-BR `opencode.mcp.failed.http` (`:1959`): `As ferramentas da Summa não entraram nesta sessão (PDF, GeoGebra, atividades): o servidor recusou o registro (HTTP {status}). Abra a sessão de novo para tentar.`
- pt-BR motivos (`:1960-1962`): `o servidor não respondeu` / `o servidor recusou` / `o servidor não respondeu a tempo`.
- en `opencode.mcp.failed` (`en.json:1958`): `The Summa tools did not load in this session (PDF, GeoGebra, activities): {reason:key}. Open the session again to retry.`
- en `opencode.mcp.failed.http` (`:1959`): `The Summa tools did not load in this session (PDF, GeoGebra, activities): the server refused the setup (HTTP {status}). Open the session again to retry.`
- en motivos (`:1960-1962`): `the server did not answer` / `the server refused` / `the server did not answer in time`.

## 2. O que mudou nesta fatia

- **`casca-real/tutor-mcp-shim.mjs`**: novo `mensagemFalhaMcp(status)` (`:39-45`) com o mapeamento
  fiel de `opencode-mcp.cjs:73-79`, usando `mensagemTutor` (chaves do catálogo fiel, nada
  hard-coded de outro catálogo). `admitirSessaoDaResposta` segue dono único (não duplicado).
- **`casca-real/sidechat-shim.mjs`**:
  - `garantirCanal` (`:580-614`) não incrementa mais `loja.counter` nem cunha `ses_side_N`;
    novo lateral nasce `nativeSessionId: null`, o `POST /api/session` vai sem `id`, e o
    `idSessao` devolvido por `admitirSessaoDaResposta` é adotado e gravado no descritor (como
    `onSessionId` fiel). Lateral antigo com `ses_side_N` continua mandando o mesmo `id` no POST
    e fica com o valor intacto. `antesDoPost` não faz GET quando não há `nativeSessionId`.
  - aviso lateral (`:261-296`): `registrarMcpDoLateral`/`garantirMcpDoLateral` emitem
    `desk_warn`/`OPENCODE_MCP_FAILED` ao renderer lateral (que só loga, como a fiel), com
    `mcpIndisponivelPorLateral` para não repetir enquanto indisponível; limpo em
    `ativar`/`suspender`.
- **`casca-real/apoio-shim.mjs`**: `avisarMcpFalho` (`:496-501`) emite o `desk_warn` do chat
  principal com `conversationId` da conversa (`descricao.path`/`tutor/<id>`), `message` marcada
  e `code: 'OPENCODE_MCP_FAILED'`; `registrarMcpNaPasta` (`:503-507`) com `notificar` e
  `garantirMcpNaPasta` (`:508-512`) com `notify = !eraIndisponivel`, como `registerMcp`/
  `ensureMesaMcp` fiéis. `sessaoCorrenteCompleta` passa `notificar = registrarMcp===true ||
  criadaAgora || !mcpIndisponivelNaPasta(pasta)` para não repetir toast no envio.
- **`casca-real/shim-boot.mjs`**: retomada legada principal (`:5147-5160`) usa o mesmo aviso
  `OPENCODE_MCP_FAILED` no `registrarMcp` da conversa.
- **Testes**: ver seção 3; cada asserção existente alterada cita abaixo a linha da fiel.
- **`casca.html`**: regenerado pelo gerador (2 passagens; ver gates).

### 2.1 Asserções existentes alteradas e a linha da fiel que as justifica

| Arquivo de teste | Asserção alterada | Fiel |
|---|---|---|
| `tests/casca-descritor-conversa-fiel.test.mjs` | lateral novo: `descritor.nativeSessionId` deixou de casar `^ses_side_\d+$` e passa a casar `^ses_servidor_\d+$`, sem prefixo `ses_side_`, existindo no servidor fake. | `src/agents/conversations.cjs:246` (`nativeSessionId: null` no opencode), `src/agents/opencode-adapter.cjs:204-210` (servidor cunha e `adoptSession`), `src/agents/opencode-session-record.mts:16-21`. |
| idem | POST do lateral novo deixou de ser `{id: descritor.nativeSessionId, ...}` e passa a ser `{title:'Summa', location:{directory:pasta}}` (sem `id`). | `src/agents/opencode-adapter.cjs:204-206`. |
| idem | novo teste de regressão: lateral antigo `nativeSessionId:'ses_side_7'` manda `{id:'ses_side_7', ...}` no POST e mantém `ses_side_7` no descritor. | `src/agents/opencode-adapter.cjs:204-210` (retomada com `sessionId` existente; sem adoção/migração), `opencode-tutor-host.cjs:194`. |
| `tests/casca-pasta-por-conversa.test.mjs` | lateral 1: `nativeSessionId === 'ses_side_1'` virou `^ses_servidor_\d+$`, `startsWith('ses_side_') === false` e `servidorSessoes.has(...)`; POST deixou de filtrar por `corpo.id === 'ses_side_1'` e passou a ser `{title, location}` sem `id`. | `src/agents/conversations.cjs:246`, `src/agents/opencode-adapter.cjs:204-210`. |
| idem | lateral 2: ganhou checagem de `^ses_servidor_\d+$` e diferente do lateral 1; POST deixou de ter `id:'ses_side_2'` e passou a ser `{title, location}` sem `id`. | `src/agents/opencode-adapter.cjs:204-206`, `src/agents/opencode-session-record.mts:16-21`. |
| idem | retomada do lateral 1: `postRetomada.corpo` deixou de ser `{id:'ses_side_1', ...}` e passou a ser `{id: descritor1.nativeSessionId, ...}`. | `src/agents/opencode-adapter.cjs:204-209` (id já gravado vai no POST e precisa voltar igual). |
| `tests/casca-retomada-sidechat-legado.test.mjs` | lateral não estabelecido adotado: `nativeSessionId` deixou de casar `^ses_side_\d+$` e passa a `^ses_fake_\d+$`; a checagem de POST com `id === adotado2.nativeSessionId` virou POST com `title:'Summa'` e sem `id` na pasta do nativo. | `src/agents/conversations.cjs:246`, `src/agents/opencode-adapter.cjs:204-206`. |
| idem | fake direto de `POST /api/session` deixou de devolver `corpo?.id` (undefined quando sem id) e passou a cunhar `ses_direto_N` quando não há `id`, como o serve real; o teste "adotado sem ses_" passou a esperar `^ses_direto_\d+$` e POST sem `id` (em vez de `^ses_side_\d+$` e POST com `id === serverId`). | `src/agents/opencode-adapter.cjs:204-210` (o POST sem id recebe do servidor um `ses_` válido). |
| `tests/tear-lateral.tear.ts` | fake de `POST /api/session` passou a devolver `{data:{id: ses_tear_N}}` quando o corpo não traz `id` (antes devolvia `{}`). | `src/agents/opencode-adapter.cjs:206-210` (serve real cunha o `ses_`). |
| `tests/casca-mcp-tinta-pasta-fiel.test.mjs` | nenhuma asserção existente afrouxada; entrou `desk.onEvent` para capturar eventos e 2 testes novos (texto exato/mapa de `mensagemFalhaMcp`; `desk_warn`/`OPENCODE_MCP_FAILED` no openSession, sem repetição enquanto indisponível, volta após recuperar e cair). | `opencode-adapter.cjs:246-261`, `opencode-mcp.cjs:73-79`, `opencode-mcp-recovery.cjs:25-37`, `agent-service-events.mts:23`, `chat-events.mjs:283-285`, `locales/{pt-BR,en}.json:1958-1962`. |
| `tests/casca-b11-fatia5.test.mjs` | nenhuma asserção existente alterada; teste novo de `desk_warn`/`OPENCODE_MCP_FAILED` uma vez no lateral. | `opencode-adapter.cjs:261`, `sidechat.mjs:584-587`. |

## 3. Vermelho → verde (saídas reais)

- **Vermelho** (produto de `63576f0f` restaurado por cópia em `$TMPDIR` + `git checkout --` nos
  quatro arquivos de produto, sem stash; testes finais mantidos; cópias restauradas depois):
  `node --test tests/casca-descritor-conversa-fiel.test.mjs tests/casca-pasta-por-conversa.test.mjs tests/casca-retomada-sidechat-legado.test.mjs tests/casca-mcp-tinta-pasta-fiel.test.mjs tests/casca-b11-fatia5.test.mjs`
  → `ℹ tests 45, pass 38, fail 7` (`capturas-opencode-lateral-id/vermelho.txt`).
  Falharam: `MCP falho no lateral emite desk_warn...` (sem evento), `lateral novo: descritor
  nativo...` (`ses_side_1` em vez de `ses_servidor_N`, POST com id), `mensagemFalhaMcp fiel...`
  (função ausente), `OPENCODE_MCP_FAILED: openSession...` (0 avisos em vez de 1), `chat lateral
  novo...` (`ses_side_1`), `lateral opencode não estabelecido...` (`ses_side_1`),
  `adotado sem ses_...` (`ses_side_1`). O teste de regressão do lateral antigo já passava no
  produto anterior (o comportamento de retomada com `ses_side_N` era preservado).
- **Verde foco**:
  `node --test` dos mesmos 5 arquivos → `ℹ tests 45, pass 45, fail 0`
  (`capturas-opencode-lateral-id/verde-foco.txt`).
- **Verde `npm test` inteiro em bash**: `ℹ tests 1030, suites 9, pass 1027, fail 0,
  cancelled 0, skipped 3` (duração 42,3 s; `capturas-opencode-lateral-id/npm-test-full.txt`).
  +4 testes sobre os 1026/1023/0/3 da base; os 3 skipped são os mesmos (Linux/binário E2E).

## 4. Gates

- `npm test` inteiro em bash: **1030 testes, 9 suites, 1027 pass, 0 fail, 0 cancelled, 3 skipped**
  (`capturas-opencode-lateral-id/npm-test-full.txt`).
- `npm run check`: `check: sintaxe ok em 396 arquivos.`
  (`capturas-opencode-lateral-id/check.txt`).
- `npm run verify:fidelidade`: `verify:fidelidade: ok — 673 arquivos conferem com desk/src
  v1.5.3 (nenhum byte divergiu).` (`capturas-opencode-lateral-id/fidelidade.txt`).
- Gerador 2×: 1ª passagem `gerar-shim-casca: CSP sha256-emW3lAF47IWe9uAGhl5VObReAldAhGLjX7w24FL+FnI= ->
  sha256-k9m1EtFd4qdF7dvlW6+tIvDl/bRRGg39l+4jBg4VDz8= (3 ocorrências)`
  (`capturas-opencode-lateral-id/gerador-1.txt`); 2ª passagem
  `gerar-shim-casca: shim inalterado (sha256-k9m1EtFd4qdF7dvlW6+tIvDl/bRRGg39l+4jBg4VDz8=)`
  (`gerador-2.txt`); `shasum -a 256 casca.html` =
  `dce77c4622456963cb021862ab109c55f3dbb35beea17d96e14c1217cf495945`
  (`gerador-sha256.txt`).
- Rust: nenhum arquivo de `src-tauri/src` alterado; nenhum `cargo test`/build/app rodado
  (conforme regra). `capturas-opencode-lateral-id/` é o único diretório novo.

## 5. Lacunas e pontos de parada

1. **Sem build, sem app/fiel e sem serve real (pedido):** a prova é Node com o shim real e
   serve fake; nenhuma captura nova. O toast em si (`toast-queue.mjs:23-40`) é o renderer fiel
   transplantado, não exercitado em DOM real nesta fatia; o teste prova o evento
   `desk_warn`/`OPENCODE_MCP_FAILED` e a mensagem marcada resolvida pelo catálogo fiel.
2. **Toast no lateral:** a fiel emite `desk_warn`/`OPENCODE_MCP_FAILED` também no lateral, mas
   `src/sidechat/sidechat.mjs:584-587` só faz `console.warn` (não há toast lateral); o porte
   emite o mesmo evento ao renderer lateral e mantém o toast visível só no chat principal
   (`chat-events.mjs:283-285`). Criar toast lateral seria divergência da fiel/decisão de produto.
3. **`mcpUnavailableNote` no lateral** continua não portado (lacuna pré-existente registrada em
   `RESULTADO-OPENCODE-PASTA-MCP-FINAL.md`, lacuna 2): o lateral do porte não publica prompt
   base nem canal de instruções; esta fatia não inventou prompt/nota lateral.
4. **Id da conversa principal (caminho fake `tutorReal:false`)** continua com o placeholder
   `ses_local_N` de `novaDescricao` (`apoio-shim.mjs:579-587`); fora do pedido (o pedido é o
   lateral novo), e o caminho real já usa `abrirConversaNoServe`/`admitirSessaoDaResposta`.
5. **`npm run test:tear` não rodado** (fora dos gates pedidos); o fake de
   `tests/tear-lateral.tear.ts` foi ajustado para cunhar `ses_tear_N`, mas o tear não foi
   executado nesta fatia. `npm test` completo (que não inclui o tear) ficou verde.
6. **Aviso de MCP falho no legado principal:** o wrapper foi ligado em
   `garantirSessaoLegadaNoServidor` (`shim-boot.mjs:5150-5160`), mas não há teste específico
   desse caminho legado com MCP falho; o teste de integração cobre connect/openSession/envio
   da conversa principal e o teste unitário cobre o mapeamento de todas as mensagens.

Linha datada (17/12/2026): fatia concluída; vermelho 45/38/7 e verde foco 45/45/0; gates
`npm test` 1030/1027/0/3, `check` 396, `verify:fidelidade` 673, gerador 2× com 2ª
"shim inalterado"; commit local sem push; árvore limpa.
