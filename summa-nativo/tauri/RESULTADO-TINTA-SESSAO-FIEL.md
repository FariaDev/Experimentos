# RESULTADO — id `ses_` da tinta e nota de MCP indisponível (tinta-sessao-fiel)

Data: 17/12/2026. Worktree `/Volumes/Hd 1tb/summa-slices/tinta-sessao-fiel`, branch
`t3/tinta-sessao-fiel`, base `t3/mcp-tinta-pasta-fiel` `a82a7fcc`. Pedido integral em
`/Volumes/Hd 1tb/summa-slices/orq5/pedido-tinta-sessao-fiel.md`. Sem build, sem abrir app/fiel,
sem rede real, sem subagentes, sem stash, sem push, sem trailer; `casca-real/src`, `ESTADO.md` e
`PARIDADE.md` não foram tocados. Fiel só leitura em `~/Developer/summa/desk/src`.

## 1. Linhas da fiel lidas (1.5.3)

- **Tinta / id `ses_`:** `notebook-ink-bridge.cjs:115-130` (`createOpenCodeInkBridge` monta o
  `OpenCodeAdapter` com `sessionId: ''` em `:118`, `deleteSessionOnStop: true` em `:127` e
  `mcpConfig: () => null` em `:129`); `readInk` em `:57-104` (`finish` chama `bridge.stop()` em
  `:74` também no erro; `bridge.request('prompt', …)` em `:99-102` propaga a rejeição).
- **POST /api/session da fiel:** `opencode-adapter.cjs:191-212` (`admitSession`): corpo sem `id`
  quando `this.sessionId` é vazio (`:204-205`), `POST /api/session` em `:206`, id lido por
  `wireItem(created.payload).id` em `:208`, adoção do `ses_` em `:210` (`adoptSession`), senão
  loga `sessão não criada: HTTP …, id recebido …` e lança `err.opencode.sessionRefused` (HTTP não
  ok) ou `err.opencode.otherSession` em `:211` — nada de prompt nem `DELETE` depois. `bind`
  limpa lease/client e relança em `:159-168`. `openSession` em `:171-189` roda `registerMcp`
  antes do admit (`:175-184`) e `publishTutorPrompt` depois (`:186`). `route()` usa
  `encodeURIComponent(this.sessionId)` em `:124-127`; `deliverPrompt` usa `this.route('/prompt')`
  em `:391-400`; `deleteTemporarySession` em `:489-500` só apaga com `deleteSessionOnStop`,
  `sessionId` e `client` (`:490`) e manda `query: this.location()` no `DELETE`
  (`/api/session/<id>` em `:494-495`). `WIRE_SESSION_RE` em `opencode-ids.mts:10` =
  `/^ses[A-Za-z0-9_-]{1,80}$/`.
- **Nota de MCP indisponível:** `opencode-adapter.cjs:222-229` (`tutorPrompt`): base trimada em
  `:224`; se `!this.mcpUnavailable` devolve só a base (`:225`); senão `note` vem de
  `options.mcpUnavailableNote?.()` trimado (`:227`, erro engolido) e o retorno é
  `[prompt, note].filter(Boolean).join('\n\n')` (`:228`). Estado `mcpUnavailable`: nasce
  `false` (`:83`), `registerMcp` (`:246-262`) zera antes (`:248`), devolve cedo se `config` nulo
  (`:249-250`) e grava `this.mcpUnavailable = !outcome.connected` (`:259`); `waitMesaMcp` em
  `opencode-mcp.cjs:45-62` espera `connected`/`ready` com 250 ms de folga e para em
  `failed`/`error`/timeout. `publishTutorPrompt` (`opencode-adapter.cjs:233-239`) publica
  `tutorPrompt()` em `PUT …/instructions/entries` e cai em `instructionMode = 'prefix'` se o canal
  recusar; `deliverPrompt` (`:391-400`) chama `ensureMesaMcp` (`:391`) e usa `tutorPrompt()`
  como prefixo marcado (`markTutorPrompt`) quando o modo é prefixo e ainda não armado (`:393`).
  `ensureMesaMcp` em `opencode-mcp-recovery.cjs:18-38`: no `connected`/`ready`, se estava
  indisponível volta a `false` e republica (`:28-32`); fora disso religa com
  `registerMcp({replace:true, notify:!wasUnavailable})` e republica se a disponibilidade mudou
  (`:34-37`). Origem do texto/condição: `opencode-tutor-host.cjs:156` (principal) e `:199`
  (lateral) `mcpUnavailableNote: () => live.languageHost.tutorT('opencode.mcp.unavailableTutor')`
  (idioma do tutor resolvido por `language-host.cjs:45-46`, `follow` → UI); catálogos
  `src/locales/pt-BR.json:1963` = “As ferramentas da Summa não estão disponíveis nesta sessão.
  Diga isso ao aluno em vez de tentar `read` ou `skill`.” e `src/locales/en.json:1963` =
  “The Summa tools are unavailable in this session. Tell the student that instead of trying
  `read` or `skill`.”.
- **Fake do serve:** `testes-fakes/fake-opencode.mjs:1130-1134` já devolve `{data: {id, model}}`
  no `POST /api/session` (id do corpo ou `ses_…` cunhado; `SEC`/regex aceita `ses_`), então não
  precisou de ajuste. O fake do teste da fatia também já devolvia `id`; foi só estendido para
  registrar instruções e simular MCP que nunca conecta / falha do POST da tinta.

## 2. O que mudou

- **`casca-real/shim-boot.mjs` (`lerTintaAmbitus:1271-1316`):** o `POST /api/session` vai só com
  `{location: {directory: diretorio}}` (sem `id` inventado), lê o `ses_` do envelope
  `payload.data.id` (ou `payload.id`) e exige HTTP 2xx + `/^ses[A-Za-z0-9_-]{1,80}$/`; falha
  lança antes do `try` (sem prompt e sem `DELETE`, igual ao `admitSession` fiel; `/ler-tinta`
  responde 500 `A leitura falhou.` pelo tratador comum). O prompt, a sondagem
  `GET …/message` e o `DELETE …?location[directory]=…` usam o id devolvido pelo servidor.
- **`casca-real/tutor-mcp-shim.mjs`:** novos `notaMcpMesaIndisponivel(idioma)` com os textos
  exatos de `opencode.mcp.unavailableTutor` dos dois catálogos e `comporPromptTutor(prompt,
  {mcpIndisponivel, idioma})` que reproduz `[base.trim(), nota].filter(Boolean).join('\n\n')`
  (conectado devolve só a base trimada).
- **`casca-real/apoio-shim.mjs`:** estado por pasta (`mcpIndisponivelPorPasta`) alimentado pelo
  resultado de `registrarMcpNaPasta`/`garantirMcpNaPasta` (conectado limpa, não conectado marca);
  `montarPromptTutor(serverId, pasta)` monta o texto de `instrucoes-tutor.mjs` e aplica
  `comporPromptTutor` com o idioma do tutor (`idiomaTutor`, escolhido explícito ou UI quando
  `follow`); `sincronizarPromptTutor` publica o prompt no canal de instruções (ou devolve o
  prefixo com o mesmo texto quando o canal recusa) quando a sessão ainda não foi instruída,
  quando a disponibilidade do MCP mudou ou quando este processo não registrou a última
  publicação (equivale ao `publishTutorPrompt` no `openSession`/`ensureMesaMcp` fiel), usado no
  envio principal (`prompt`) e no `retryLastTurn` (que também passa a levar o prefixo quando o
  canal cai). `idiomaTutor` foi fiado em `shim-boot.mjs:4654-4661` (`normalizarIdiomaTutor` +
  fallback UI).
- **`tests/casca-mcp-tinta-pasta-fiel.test.mjs`:** fake do teste com registro das instruções
  publicadas, conjunto de pastas com MCP sempre `failed`, flag de falha do `POST /api/session` da
  tinta e ids de sessões da tinta; 3 testes novos + teste da tinta atualizado (8 no total):
  POST sem `id` devolve `ses_x` e prompt/sondagem/`DELETE` usam `ses_x` (nenhum `DELETE` com
  `notebook-ink-`); POST falhando → 500 `A leitura falhou.` sem prompt nem `DELETE`; MCP
  `failed` → `PUT …/instructions/entries/mesa` com prompt base + `\n\n` + nota fiel do catálogo
  pt-BR, e ao reconectar o próximo envio republica sem a nota; sem canal de instruções, o
  prefixo do `POST …/prompt` leva a nota no `failed` e fica sem ela no `connected`.
- **`casca.html`:** regerado só pelo gerador (2 passagens, ver gates).

## 3. Vermelho → verde (saídas reais)

- **Vermelho (produto do base `a82a7fcc` + testes novos):**
  `node --test tests/casca-mcp-tinta-pasta-fiel.test.mjs` → `ℹ tests 8, pass 4, fail 4,
  cancelled 0, skipped 0` (`capturas-tinta-sessao-fiel/vermelho-casca-mcp-tinta-pasta-fiel.txt`).
  Falhas: `a tinta não cunha id no POST: o servidor devolve o ses_ como na fiel`;
  `resposta do /ler-tinta com POST recusado: {…status:0…}` (produto antigo seguia tentando o
  prompt com id inventado);
  `MCP failed: o prompt enviado termina com a nota fiel`;
  `MCP failed sem canal: o prompt enviado contém a nota fiel`.
- **Verde:** `ℹ tests 8, pass 8, fail 0, cancelled 0, skipped 0` (5,5 s;
  `capturas-tinta-sessao-fiel/verde-casca-mcp-tinta-pasta-fiel.txt`).

## 4. Gates

- Testes da fatia: `ℹ tests 8, pass 8, fail 0`
  (`capturas-tinta-sessao-fiel/verde-casca-mcp-tinta-pasta-fiel.txt`).
- `npm run check`: `check: sintaxe ok em 394 arquivos.`
  (`capturas-tinta-sessao-fiel/check.txt`).
- `npm run verify:fidelidade`: `verify:fidelidade: ok — 673 arquivos conferem com desk/src
  v1.5.3 (nenhum byte divergiu).` (`capturas-tinta-sessao-fiel/fidelidade.txt`).
- Gerador 2×: 1ª passagem trocou o CSP
  `sha256-bdLu4w1fDRJ8/S26y3aIwSjGP9XYd5grtoLuSyEjBwg=` →
  `sha256-GVxLTdcGQC4xYkqLd9sX8aBsAYjy0o/1EgeUC29tD3w=` (3 ocorrências); 2ª passagem
  `gerar-shim-casca: shim inalterado (sha256-GVxLTdcGQC4xYkqLd9sX8aBsAYjy0o/1EgeUC29tD3w=)`
  (`capturas-tinta-sessao-fiel/gerador-1.txt`, `gerador-2.txt`); `shasum -a 256 casca.html` =
  `0f0ebd4d210f21db64a3e7bebad7c54ef091f58ebb4f6ef90104a69eaeb1a6e0`
  (`capturas-tinta-sessao-fiel/gerador-sha256.txt`).
- `npm test` inteiro em bash: `ℹ tests 1017, suites 9, pass 1014, fail 0, cancelled 0,
  skipped 3` (duração 79,5 s; `capturas-tinta-sessao-fiel/npm-test-full.txt`). Os +3 testes são
  os desta fatia (8 na suíte da tinta contra 5 do base); os 3 skipped seguem os mesmos do base.

## 5. Lacunas

- Sem build, sem abrir app/fiel e sem `opencode serve` real (pedido): a prova é Node com o shim
  real e serve fake; nenhuma captura nova.
- O chat lateral no porte não publica prompt base no canal de instruções (lacuna pré-existente,
  fora desta fatia); a nota foi portada no envio principal (`prompt` e `retryLastTurn`), onde o
  prompt do tutor é montado/publicado. No lateral o `registrarMcpMesaNaPasta`/
  `garantirMcpMesaNaPasta` seguem apenas registrando/conferindo o MCP.
- No POST da tinta que falha, o erro lançado pelo shim é a mensagem descritiva do porte com
  HTTP/id recebidos (o adaptador fiel lança `err.opencode.sessionRefused`/`otherSession`
  codificados); para quem chama `/ler-tinta` o desfecho observado é o mesmo da fiel: 500
  `A leitura falhou.`, sem prompt e sem `DELETE`.
- A nota é aplicada ao prompt do tutor republicado; o histórico do porte não usa
  `markTutorPrompt`/`visibleHistory` (comportamento pré-existente do prefixo de instruções),
  então a remoção do prefixo marcado na leitura não foi alterada.
