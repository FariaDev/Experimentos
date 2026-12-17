# RESULTADO — prompt de sistema/base do chat lateral e `mcpUnavailableNote` como a 1.5.3 (lateral-prompt-fiel)

Data: 17/12/2026. Worktree `/Volumes/Hd 1tb/summa-slices/descritor-conversa-fiel`, branch
`t3/lateral-prompt-fiel`, base `1b919f07` (`t3/opencode-lateral-id`). Sem build, sem app/fiel,
sem `opencode serve` real, sem rede real, sem dados reais, sem `~/.local/share/opencode`; fiel
só leitura em `~/Developer/summa/desk`; sem subagentes, sem `git stash`, sem push, sem trailer.
`casca-real/src`, `ESTADO.md`, `PARIDADE.md`, `scripts/semente-*`, `scripts/guarda-sementes*`,
`scripts/estado-travado/` e `testes-janela/` não foram tocados; nenhum arquivo Rust foi alterado
(nenhum `cargo test`/build rodado). `summa-nativo/tauri/node_modules` não foi reinstalado nem
`package.json`/lock alterados; `casca.html` só pelo gerador (2× por rodada, ver gates). O único
diretório novo é `capturas-lateral-prompt-fiel/` (logs versionados); o teste novo apaga o
`mkdtemp` no `test.after`.

## 1. Fiel 1.5.3 × porte: arquivo:linha da fiel

### 1.1 Prompt do chat lateral: texto, montagem, quando é enviado e por que canal

| Ponto | Fiel 1.5.3 (`~/Developer/summa/desk`, só leitura) |
|---|---|
| Texto próprio do lateral | `src/agents/desk-prompts.cjs:141` `OPENCODE_SIDECHAT_PROMPT` = `Este chat lateral só lê e busca nos PDFs, lista materiais, calcula e mostra quiz/perguntas com mesa_quiz/mesa_perguntar: não mostra quadro nem figura.` (o MCP do lateral é `pdfOnly`, só `ler_pdf`/`buscar_material`; ver comentário `:137-140`). |
| Montagem (dono único) | `src/agents/desk-prompts.cjs:182-186` `openCodePrompt({profile, transcript, sidechat, review, web, tutorLanguage, writingApp})`: `sessao = sidechat ? OPENCODE_SIDECHAT_PROMPT : mainSessionPrompt({review})` (`:183`); `texto = deskBasePrompt(tutorLanguage, writingApp) + '\n\n' + OPENCODE_ENGINE_PROMPT + '\n\n' + sessao + (!sidechat && web ? '\n\n' + webRule('websearch') : '')` (`:184`); `withProfile(texto, profile, transcript)` (`:185`, `:165-169`). |
| Base e motor (reusados) | `src/agents/desk-prompts.cjs:69-92` `deskBasePrompt` (`FIGURE_RULES` em `:68`/`:91`; `TUTOR_LANGUAGE_LINES` em `:18-22`; `TOOL_DESCRIPTIONS_ENGLISH_LINE` em `:28`; `:36-38` idioma desconhecido cai em `follow`) e `:100-101` `OPENCODE_ENGINE_PROMPT`. |
| Chamada do lateral | `tutor-engine-host.cjs:257-260` `prepareOpenCodeSide(record, bookId)`: `openCodePrompt({profile: studyProfile(), sidechat: true, tutorLanguage: live.languageHost.tutor(), writingApp: live.state?.conferirApp?.app})` — sem `transcript`, `web` nem `review` (defaults; `review` é ignorado no ramo `sidechat`). `studyProfile()` é o mesmo `resolveTutorContract` do principal (`tutor-engine-host.cjs:221-224`). |
| Quem consome | `sidechat-engine.cjs:87-95` cria o serviço com `connectSide` (`opencode-tutor-host.cjs:178-200`): `prepareOpenCodeSide` (`:179`), `systemPrompt` no `OpenCodeAdapter` (`:194-195`) e `mcpUnavailableNote: () => live.languageHost.tutorT('opencode.mcp.unavailableTutor')` (`:199`); a principal usa o mesmo par em `:146-157` (`:156` a nota). |
| Quando é enviado | `src/agents/opencode-adapter.cjs:171-189` `openSession`: `const mcp = this.registerMcp()` (`:175`) é aguardado antes do admit (`:180-181`); depois do `admitSession`, `await this.publishTutorPrompt()` (`:186`) antes do `init`/primeiro envio. `connect()`→`bind()`→`openSession` (`:133-169`); o lateral sobe o serviço no `createOpenCodeSideEngine` e liga no primeiro `warm`/pedido. |
| Por que canal | O OpenCode v2 tem o canal de instruções da sessão (`src/agents/opencode-instructions.cjs:4-7`: `PUT /api/experimental/session/{id}/instructions/entries/{key}`, 204, entrada ~8 KiB, 413 `InstructionEntryValueTooLargeError`; rota nasceu depois do `serve` 2.0.32; 404 cai no prefixo). `publishTutorPrompt` (`opencode-adapter.cjs:233-239`) chama `publishSessionInstructions` (`opencode-instructions.cjs:85-103`: fatia em até 7000 bytes UTF-8, chaves `mesa`, `mesa.1`…, corpo `{value: parte}`, repete `{value:{text: parte}}` em 400, apaga `mesa.*` obsoletos via `deleteStale` `:60-73`, reduz o teto em 413 `:93-97`). Sem o canal (404/413/rede), `instructionMode = 'prefix'` (`:238`): `deliverPrompt` (`:391-400`) prefixa `tutorPrompt()` na primeira mensagem com `markTutorPrompt` (`src/agents/tutor-prompt-text.mjs:40-42`) e desarma em recusa (`onRefused`, `:400`); `visibleHistory` (`tutor-prompt-text.mjs:118-129`) tira o marcador na leitura. |

### 1.2 Onde `mcpUnavailableNote` entra no prompt do lateral

| Ponto | Fiel 1.5.3 |
|---|---|
| Texto e escolha de idioma | `opencode-tutor-host.cjs:199` (lateral; principal `:156`): `mcpUnavailableNote: () => live.languageHost.tutorT('opencode.mcp.unavailableTutor')`. `tutorT` usa `tutorLanguage()` (`language-host.cjs:43-46`): escolha explícita `pt-BR`/`en`, ou a UI quando `follow`. Textos exatos: pt-BR `src/locales/pt-BR.json:1963` = `As ferramentas da Summa não estão disponíveis nesta sessão. Diga isso ao aluno em vez de tentar \`read\` ou \`skill\`.`; en `src/locales/en.json:1963` = `The Summa tools are unavailable in this session. Tell the student that instead of trying \`read\` or \`skill\`.` |
| Composição | `src/agents/opencode-adapter.cjs:222-229` `tutorPrompt()`: base = `systemPrompt` trimado (`:224`); se `!this.mcpUnavailable` devolve só a base (`:225`); senão `note = String(this.options.mcpUnavailableNote?.() || '').trim()` (`:227`, erro engolido) e `[prompt, note].filter(Boolean).join('\n\n')` (`:228`). |
| Estado e quando liga/desliga | `mcpUnavailable` nasce `false` (`opencode-adapter.cjs:83`); `registerMcp` (`:246-262`) zera antes (`:248`), devolve cedo sem `config` (`:249-250`) e grava `this.mcpUnavailable = !outcome.connected` (`:259`); `openSession` registra o MCP antes do admit (`:175-181`), logo o `publishTutorPrompt` (`:186`) já leva a nota se o MCP falhou. Antes de cada envio (`deliverPrompt` `:391`, `deliverCommand` `:411`), `ensureMesaMcp` (`src/agents/opencode-mcp-recovery.cjs:25-38`) faz `GET /api/mcp` da pasta: se `connected`/`ready` e estava indisponível, limpa (`:30`) e republica (`:31`) sem a nota; se não conectou, loga (`:34`), `registerMcp({replace:true, notify:!wasUnavailable})` (`:36`) e, se a disponibilidade mudou, `publishTutorPrompt()` (`:37`), com ou sem a nota. |

### 1.3 O que mudou no porte

- **`casca-real/instrucoes-tutor.mjs`**: `PROMPT_DO_CHAT_LATERAL` (`:67`, texto exato de
  `desk-prompts.cjs:141`); `instrucoesCompletasTutor` (`:108-118`) ganhou `sidechat` como o
  `openCodePrompt` fiel (`desk-prompts.cjs:182-186`): base (`baseComumDoDesk`) + motor
  (`PROMPT_DO_MOTOR_OPENCODE`) + `PROMPT_DO_CHAT_LATERAL` (sem citação/ofertas da principal e
  sem regra da web), depois perfil/transcrição (`withProfile`); `montarInstrucoesTutor`
  (`:129-146`) repassa `sidechat`. O montador é o mesmo da principal (dono único), como na fiel.
- **`casca-real/apoio-shim.mjs`**: `publicarInstrucoesTutor` (`:432-457`) extraído do
  `publicarInstrucoes` interno (`:690-692`) como dono único do canal de instruções para
  principal e lateral (mesmo fatiamento 7000 bytes/`mesa.N`/fallback 400 já existente).
- **`casca-real/sidechat-shim.mjs`**: `montarPromptDoLateral` (`:280-290`) monta via
  `montarInstrucoesTutor({...fatos, sidechat:true, transcript:''})` e aplica
  `comporPromptTutor` (`tutor-mcp-shim.mjs:55-59`) com `mcpIndisponivelPorLateral` e
  `idiomaTutor`; `publicarPromptDoLateral` (`:293-307`) publica no canal de instruções da sessão
  do lateral e guarda `promptLateral`/`instrucoesModo`/`prefixoArmado`; `garantirCanal`
  (`:616-663`) chama `publicarPromptDoLateral` depois de `abrirConversaNoServe` (MCP antes do
  `POST /api/session` + admit, ordem da fiel `:175-186`); `garantirMcpDoLateral` (`:320-345`)
  espelha `ensureMesaMcp` (`opencode-mcp-recovery.cjs:25-38`), republicando só quando a
  disponibilidade do MCP mudou; `enviarInterno` (`:852-...)` usa o prefixo do `tutorPrompt` só
  quando o canal falhou (`instrucoesModo === 'prefix' && !prefixoArmado`, `opencode-adapter.cjs:393-394`),
  desarmando em recusa (`:924-926`), sem poluir a bolha guardada no descritor; `novaEntrada`
  (`:568-573`) nasce com `instrucoesModo:''`, `prefixoArmado:false`, `promptLateral:''`.
- **`casca-real/shim-boot.mjs`**: `fatosDasInstrucoesTutor` (`:1029-1040`) e `idiomaTutorAtual`
  (`:1042-1046`) são a fonte única dos fatos/idioma; ligados ao lateral (`:1080-1081`: mesmos
  `tutorLanguage`, `writingApp`, `courseId`, `casca_tutor_perfil`) e à principal (`:4698`,
  `:4719`), que segue com `transcript` próprio.
- **`casca.html`**: regenerado pelo gerador (2×; ver gates).

### 1.4 Asserção existente alterada (e linha da fiel)

| Arquivo de teste | Asserção alterada | Fiel |
|---|---|---|
| `tests/casca-retomada-sidechat-legado.test.mjs:288-294` | O fake desse teste não tem a rota de instruções (404) nem MCP; o primeiro envio do lateral adotado deixou de começar direto em `[Contexto do chat lateral]` e passou a começar pelo prompt (`Você é o tutor da Summa:`), com o envelope logo depois (`includes('[Contexto do chat lateral]')`); o `endsWith('continua daí')` ficou igual. | `src/agents/opencode-adapter.cjs:233-239` (`publishTutorPrompt` cai em `prefix` quando o canal não existe/recusa) e `:391-400` (primeiro `deliverPrompt` prefixa `tutorPrompt()` antes do texto; `prefixArmed` desarma na recusa). |

## 2. Testes novos e vermelho → verde (saídas reais)

- **Teste novo:** `tests/casca-lateral-prompt-fiel.test.mjs` (358 linhas), com o shim-boot real
  e serve fake em memória por rota (`casca_tutor_http` fake; sem rede):
  1. `instrucoesCompletasTutor`/`montarInstrucoesTutor` com `sidechat:true`: base + motor +
     texto lateral exato + perfil, sem citação/ofertas da principal nem regra web; idioma `en`
     na base; chama `casca_tutor_perfil`.
  2. Canal do lateral: publica no `PUT /api/experimental/session/<ses>/instructions/entries/mesa`
     depois do `POST /api/session` (e do MCP antes do admit) e antes do `POST .../prompt`; texto
     publicado tem base + motor + texto lateral + perfil; corpo da fala não leva o prompt.
  3. MCP indisponível no lateral: prompt publicado termina com `\n\n` + nota pt-BR exata do
     catálogo; o envio não leva nota no corpo; MCP volta → republica sem nota antes do envio
     (`ensureMesaMcp`); MCP cai de novo → republica com a nota antes do envio.
  4. Canal de instruções ausente no lateral: primeiro envio leva prefixo com base + texto
     lateral + nota + envelope, a bolha lida fica sem o prompt; segundo envio não repete o
     prefixo (`prefixArmed` fiel).
  5. Idioma `en` (`desk.languageSet({tutor:'en'})`): base com a frase em inglês e nota exata do
     catálogo `en` (`opencode.mcp.unavailableTutor`), sem a nota pt-BR.
- **Vermelho (produto da base `1b919f07` restaurado por cópia em `$TMPDIR` + `git checkout --`
  nos 4 arquivos de produto, sem stash; testes finais mantidos; cópias restauradas depois):**
  - `node --test tests/casca-lateral-prompt-fiel.test.mjs` → `ℹ tests 5, pass 0, fail 5`
    (`capturas-lateral-prompt-fiel/vermelho.txt`). Falharam os 5 (montador ainda sem
    `sidechat`, canal não publicado, sem nota/republicação, sem prefixo, sem nota `en`).
  - `node --test tests/casca-retomada-sidechat-legado.test.mjs` → `ℹ tests 7, pass 6, fail 1`
    (`capturas-lateral-prompt-fiel/vermelho-relacionado.txt`): falhou a asserção alterada
    (`startsWith('Você é o tutor da Summa:')`), pois o produto base não tinha o prefixo.
- **Verde:**
  - `node --test tests/casca-lateral-prompt-fiel.test.mjs` → `ℹ tests 5, pass 5, fail 0`
    (`capturas-lateral-prompt-fiel/verde-foco.txt`).
  - `node --test` dos 8 arquivos relacionados (`casca-mcp-tinta-pasta-fiel`,
    `casca-b11-fatia5`, `casca-descritor-conversa-fiel`, `casca-pasta-por-conversa`,
    `casca-retomada-sidechat-legado`, `casca-tutor-b11`, `casca-b11-fatia10`,
    `casca-b11-r10`) → `ℹ tests 66, pass 66, fail 0`
    (`capturas-lateral-prompt-fiel/verde-relacionados.txt`).
  - `npm test` inteiro em bash → `ℹ tests 1035, suites 9, pass 1032, fail 0, cancelled 0,
    skipped 3` (duração 52,8 s; `capturas-lateral-prompt-fiel/npm-test-full.txt`). +5 testes
    sobre os 1030/1027/0/3 da base (`1b919f07`); os 3 skipped são os mesmos (Linux/E2E).

## 3. Gates

- `npm test` inteiro em bash: **1035 testes, 9 suites, 1032 pass, 0 fail, 0 cancelled, 3
  skipped** (`capturas-lateral-prompt-fiel/npm-test-full.txt`).
- `npm run check`: `check: sintaxe ok em 397 arquivos.`
  (`capturas-lateral-prompt-fiel/check.txt`; 396 da base + o teste novo).
- `npm run verify:fidelidade`: `verify:fidelidade: ok — 673 arquivos conferem com desk/src
  v1.5.3 (nenhum byte divergiu).` (`capturas-lateral-prompt-fiel/fidelidade.txt`).
- Gerador 2× (rodada final, após a última edição do shim):
  - 1ª passagem: `gerar-shim-casca: CSP sha256-Hfyjt3xi+m6btM+L6tEfkhGJ9VGKZem86Q8+97+D3w0= ->
    sha256-Qc/K5hFrrA8TteB5uuIgnjjeOmSble99o7KmzVcvSgA= (3 ocorrências)`
    (`capturas-lateral-prompt-fiel/gerador-1.txt`).
  - 2ª passagem: `gerar-shim-casca: shim inalterado
    (sha256-Qc/K5hFrrA8TteB5uuIgnjjeOmSble99o7KmzVcvSgA=)` (`gerador-2.txt`).
  - `shasum -a 256 casca.html` = `421d2d79c52f68405acf3915a5f83e470a17e532ca32808ce73bdf9177f6c7b3`
    (`capturas-lateral-prompt-fiel/gerador-sha256.txt`).
- Rust: nenhum arquivo de `src-tauri/src` alterado; nenhum `cargo test`/build/app rodado
  (conforme regra). Sem processos ou diretórios temporários dos testes deixados para trás.

## 4. Lacunas e pontos de parada

1. **Sem build, sem app/fiel e sem `opencode serve` real (pedido):** a prova é Node com o shim
   real e serve fake em memória; nenhuma captura nova. O canal de instruções, a nota e a
   republicação são observados pelos `PUT`/`POST` do fake.
2. **Prefixo de fallback sem marcador:** quando a rota de instruções não existe, o porte usa o
   prefixo plano já existente da principal (`${texto}\n\n`), não o `markTutorPrompt`
   (`[[mesa-tutor-prompt]]`, `src/agents/tutor-prompt-text.mjs:40-42`) + `visibleHistory` fiel;
   a bolha do lateral fica limpa porque o descritor guarda a mensagem sem o prefixo, mas o
   histórico do servidor antigo não recebe o par de marcadores. Divergência pré-existente da
   principal, preservada aqui; fica registrada.
3. **Canal de instruções reaproveita o dono da principal sem 413/`deleteStale`:** o
   `publicarInstrucoesTutor` extraído mantém o comportamento já portado (fatia 7000 bytes,
   `mesa`/`mesa.N`, `{value}` e `{value:{text}}` em 400, sucesso 200/204); não implementa a
   redução em 413 (`opencode-instructions.cjs:93-97`) nem o `deleteStale` (`:60-73`) da fiel.
   Pré-existente da principal, não alterado nesta fatia.
4. **Valores do MCP `mesa`** (`command`/`environment`) seguem os do porte (`node` +
   `mesa-mcp.mjs`, ponte do Rust), não o Electron/`server.mjs` da fiel; o prompt/nota agora
   iguais independem disso. Permanece a lacuna já registrada em
   `RESULTADO-OPENCODE-PASTA-MCP-FINAL.md`.
5. **`mcpUnavailableNote` no lateral fechado** (lacuna 2 de
   `RESULTADO-OPENCODE-PASTA-MCP-FINAL.md` e lacuna 3 de `RESULTADO-OPENCODE-LATERAL-ID.md`):
   prompt base do lateral, canal de instruções e nota agora têm um dono só no porte.
6. **Fora do escopo:** id do lateral novo e arquivo de descritor nativo separado seguem o já
   decidido nas fatias anteriores (`t3/opencode-lateral-id` / dívida A12); `mcpUnavailableNote`
   no principal não mudou.

Linha datada (17/12/2026): fatia concluída; vermelho 5/0/5 e relacionado 7/6/1; verde foco
5/5/0 e relacionados 66/66/0; gates `npm test` 1035/9/1032/0/0/3, `check` 397,
`verify:fidelidade` 673, gerador 2× com 2ª "shim inalterado"; commit local sem push; árvore
limpa.

## Correção 17/12 (Duet 12:22)

Worktree `/Volumes/Hd 1tb/summa-slices/fix-pastas-2`, branch `t3/lateral-prompt-fiel`, base
`b3e650d0`. Fecham as lacunas 2 e 3 da seção 4 anterior: o prefixo de reserva e a leitura do
lateral passam a usar o tratamento fiel de `tutor-prompt-text.mjs` (`markTutorPrompt` /
`visibleHistory`), e `publicarInstrucoesTutor` ganha o HTTP 413 e o `deleteStale` de
`opencode-instructions.cjs`. `casca-real/src` intocável (`verify:fidelidade` 673); sem Rust,
sem app/fiel/`opencode serve` real, sem dados reais; sem subagentes, `git stash`, push ou
trailer; `ESTADO.md`, `PARIDADE.md`, `scripts/semente-*`, `scripts/estado-travado/`,
`estudo/tutor-sessoes.json` e `activities.json` não foram tocados.

### Citações da fiel 1.5.3 (`~/Developer/summa/desk`, só leitura)

| Ponto | Fiel |
|---|---|
| Marcador e prefixo de reserva | `src/agents/opencode-adapter.cjs:41` importa `{markTutorPrompt, visibleHistory}` de `./tutor-prompt-text.mjs`; `:393-394` `const prefix = this.instructionMode === 'prefix' && !this.prefixArmed ? this.tutorPrompt() : ''`; `if (prefix) { this.prefixArmed = true; text = markTutorPrompt(prefix, text); }`; `:400` `onRefused` desarma `prefixArmed` (já portado). `src/agents/tutor-prompt-text.mjs:7-8` `OPEN_MARK`/`CLOSE_MARK` (`[[mesa-tutor-prompt]]` / `[[/mesa-tutor-prompt]]`); `:40-42` `markTutorPrompt` = `${OPEN_MARK}\n${prompt.trim()}\n${CLOSE_MARK}\n\n${text}`. |
| Leitura (`visibleHistory`) | `src/agents/opencode-adapter.cjs:429-431` `history()` = `visibleHistory(normalizeHistory(await allMessages(...)), this.tutorPrompt())`; `src/agents/service.cjs:294-295` `get_messages` guarda essa lista limpa no descritor; `src/agents/tutor-prompt-text.mjs:102-108` `withoutTutorPrompt` (marcador + texto exato + bloco de instruções), `:118-129` `visibleHistory` (tira a bolha que fica vazia), `:132-143` `userContentWithoutPrompt`; depois `sidechat-store.cjs:45-58` `displayUserText` corta o envelope (e `:60-81` `displayMessages`). O lateral usa o mesmo adaptador via `sidechat-engine.cjs:87-93` + `opencode-tutor-host.cjs:178-199`. |
| Canal de instruções | `src/agents/opencode-instructions.cjs:11-12` `DEFAULT_MAX_BYTES = 7000` e `MESA_KEY = /^mesa(?:\.\d+)?$/`; `:21-34` `chunksOf`; `:37-39` `instructionKey` (`mesa`, `mesa.N`); `:42-44` `instructionRoute`; `:52-58` `putChunk` (`{value}`; 400 repete `{value:{text: value}}`); `:60-73` `deleteStale` (GET `/instructions/entries`; só apaga `MESA_KEY` fora de `keep`; DELETE engole erro); `:85-103` `publishSessionInstructions`; `:93-97` 413 com `maxBytes > 512`: `reported = Number(isPlainObject(payload) ? payload.maxBytes : 0)`, `next = reported >= 512 && reported < maxBytes ? reported : Math.floor(maxBytes / 2)` e recursão; `:98` `!response.ok` → false; `:101` `deleteStale` ao final. `opencode-adapter.cjs:233-239` `publishTutorPrompt` usa o canal ou cai em `prefix` (`:237-238`). |

### O que mudou

- `casca-real/sidechat-shim.mjs`: importa `markTutorPrompt, visibleHistory` de
  `./src/agents/tutor-prompt-text.mjs` (`:7`); no envio em modo prefixo,
  `textoDoFio = prefixo ? markTutorPrompt(prefixo, mensagem) : mensagem` (`:905`), com envelope/fala
  dentro do texto e a bolha guardada limpa como antes (`falaUsuario` com `mensagem`, `:909-911`);
  `mensagensVisiveis(descritor, prompt)` (`:460-473`) aplica primeiro `visibleHistory(lista, prompt)`
  e depois `textoVisivelLateral` (corte do envelope), na ordem fiel adapter→`displayUserText`;
  `payloadPara` passa `entrada.promptLateral || ''` (`:783`).
- `casca-real/apoio-shim.mjs`: `publicarInstrucoesTutor` (`:515`) delega a
  `publicarInstrucoesEmFatias` (`:479`) e `apagarInstrucoesObsoletas` (`:460`), com
  `fatiarInstrucaoEmBytes` (`:438`), `CHAVE_MESA_INSTRUCAO` (`:424`) e `instrucaoAceita` 2xx
  (`:427`); `{value}`/400 `{value:{text}}`, 413 com `maxBytes` informado ou metade (`:491-497`),
  piso `limiteBytes > 512`, `deleteStale` no fim (`:500`); 413 que não cabe até 512 devolve false
  (quem chama usa o prefixo marcado).
- `scripts/gerar-shim-casca.mjs`: `src/agents/tutor-prompt-text.mjs` entra em
  `MODULOS_EMBUTIDOS` (`:30`) porque `sidechat-shim` importa o módulo fiel; `casca.html` regenerado
  pelo gerador (2×).
- Testes:
  - `tests/casca-lateral-prompt-fiel.test.mjs` (499 linhas, 9 testes): leitura com descritor
    semeado e mensagens marcada/antiga/só-prompt → `visibleHistory` (`:224`); prefixo marcado
    `[[mesa-tutor-prompt]] … [[/mesa-tutor-prompt]]\n\n` com envelope/fala fora do marcador e
    segundo envio sem repetir (`:355`); 413 com `maxBytes` no payload refazendo em fatias
    `mesa`/`mesa.N` (`:429`); 413 sem `maxBytes` caindo pela metade 7000→3500→1750 (`:460`);
    `deleteStale` apagando `mesa.2` antiga, preservando `outro` e mantendo `mesa` nova (`:483`).
    O serve fake em memória ganhou GET/PUT/DELETE de `instructions/entries`, 413 com teto
    configurável e sementes de entradas antigas.
  - `tests/casca-retomada-sidechat-legado.test.mjs:289-296`: asserção do primeiro envio sem canal
    atualizada para exigir `[[mesa-tutor-prompt]]\nVocê é o tutor da Summa:` e
    `\n[[/mesa-tutor-prompt]]\n\n[Contexto do chat lateral]` (fiel
    `tutor-prompt-text.mjs:40-42`; `opencode-adapter.cjs:393-394`).

### Vermelho → verde (saídas reais)

- Vermelho (produto da base `b3e650d0` restaurado temporariamente por cópia em `$TMPDIR` +
  `git checkout --` nos 3 arquivos de produto, sem stash; testes finais mantidos; cópias
  restauradas depois):
  - `node --test tests/casca-lateral-prompt-fiel.test.mjs` → `ℹ tests 9`, `pass 4`, `fail 5`
    (`capturas-lateral-prompt-fiel/correcao-vermelho-foco.txt`); falharam leitura
    `visibleHistory`, prefixo marcado, 413 com `maxBytes`, 413 sem `maxBytes` e `deleteStale`.
  - `node --test tests/casca-retomada-sidechat-legado.test.mjs` → `ℹ tests 7`, `pass 6`, `fail 1`
    (`capturas-lateral-prompt-fiel/correcao-vermelho-relacionado.txt`): a asserção que esperava
    começar direto em `Você é o tutor da Summa:` (base sem marcador).
- Verde:
  - `node --test tests/casca-lateral-prompt-fiel.test.mjs` → `ℹ tests 9`, `pass 9`, `fail 0`
    (`capturas-lateral-prompt-fiel/correcao-verde-foco.txt`).
  - 8 arquivos relacionados (`casca-mcp-tinta-pasta-fiel`, `casca-b11-fatia5`,
    `casca-descritor-conversa-fiel`, `casca-pasta-por-conversa`, `casca-retomada-sidechat-legado`,
    `casca-tutor-b11`, `casca-b11-fatia10`, `casca-b11-r10`) → `ℹ tests 66`, `pass 66`,
    `fail 0` (`capturas-lateral-prompt-fiel/correcao-verde-relacionados.txt`).

### Gates

- Gerador 2× (rodada final): 1ª `gerar-shim-casca: CSP
  sha256-TAsupCO/xKNylyh97VRG7s4NDXkea2fctlYQSJx8f/0= ->
  sha256-ZfXlon9SeqgTl+QhTiR8w1kYfK4ZqLdI6YwMJay8ktA= (3 ocorrências)`
  (`correcao-gerador-1.txt`); 2ª `gerar-shim-casca: shim inalterado
  (sha256-ZfXlon9SeqgTl+QhTiR8w1kYfK4ZqLdI6YwMJay8ktA=)` (`correcao-gerador-2.txt`);
  `shasum -a 256 casca.html` = `7f5f08feff275d149d437bd71634424fc50ea358804d39f345b7a6cb208b343e`
  (`correcao-gerador-sha256.txt`). O bloco embutido do shim parseia (`new Function`).
- `npm test` (bash): `ℹ tests 1039`, `suites 9`, `pass 1036`, `fail 0`, `cancelled 0`,
  `skipped 3`, duração 56897 ms (`correcao-npm-test-resumo.txt`; +4 testes sobre os
  1035/1032/0/3 da base; falha 0).
- `npm run check`: `check: sintaxe ok em 397 arquivos.` (`correcao-check.txt`).
- `npm run verify:fidelidade`: `verify:fidelidade: ok — 673 arquivos conferem com desk/src v1.5.3
  (nenhum byte divergiu).` (`correcao-fidelidade.txt`).
- Rust: nenhum arquivo de `src-tauri/src` alterado; nenhum `cargo test`/build rodado;
  `target-tauri/release` intocado; `target-tauri/debug` já estava ausente ao fim (outro agente
  estava com `cargo test` via `pesado.sh` durante a fatia; nada foi apagado por esta fatia).

### Lacunas

1. **Sem build, app, fiel ou `opencode serve` real (pedido):** a prova é Node com o shim-boot real
   e serve fake em memória; nenhuma captura nova. 413, `deleteStale`, marcador e `visibleHistory`
   são observados nos `PUT`/`GET`/`DELETE`/`POST` do fake.
2. **Leitura não busca `GET /api/session/<ses>/message`:** o porte mantém o histórico do lateral
   no descritor (como nas fatias anteriores); `visibleHistory` é aplicado na projeção
   `mensagensVisiveis`, então mensagem marcada/antiga guardada no descritor sai limpa na leitura,
   mas o descritor não é ressincronizado com o histórico do servidor. Na fiel o `get_messages`
   (`service.cjs:294-295`) atualiza o cache a partir de `adapter.history()`
   (`opencode-adapter.cjs:429-431`). Divergência estrutural pré-existente do porte, não introduzida
   aqui.
3. **`prompt` para `visibleHistory`:** vem de `entrada.promptLateral` (último prompt publicado na
   entrada); em leitura sem canal (descritor só em disco) vai `''` e valem os reconhecimentos do
   próprio fiel (`markTutorPrompt`, abertura estável `TUTOR_OPENING` e bloco de instruções); o
   prompt atual sempre abre por `TUTOR_OPENING`.
4. **Mudança compartilhada com a principal:** `publicarInstrucoesTutor` é o dono único do canal
   para principal e lateral; 413 e `deleteStale` passam a valer também para a principal (mesmo
   fiel `opencode-instructions.cjs:85-103`). O prefixo plano da principal não foi alterado nesta
   fatia (fora do pedido); os testes relacionados da principal seguem verdes (66/66).
5. **Fora do escopo:** `mcpUnavailableNote` no principal, id do lateral e demais itens das seções
   anteriores; `node_modules` por symlink não reinstalado; nenhum arquivo Rust alterado.

Linha datada (17/12/2026): correção do Duet 12:22 concluída; vermelho foco 9/4/5 e relacionado
7/6/1; verde foco 9/9/0 e relacionados 66/66/0; gates `npm test` 1039/9/1036/0/0/3, `check` 397,
`verify:fidelidade` 673, gerador 2× com 2ª "shim inalterado"; commit local sem push; árvore
limpa.

## Residual 17/12

Worktree `/Volumes/Hd 1tb/summa-slices/fix-pastas-2`, branch `t3/lateral-prompt-fiel`, base
`a4b04ed3`. Fecham as duas lacunas restantes da correção anterior: a conversa principal passa a
usar o prefixo marcado e a leitura visível da fiel (pelo mesmo
`casca-real/src/agents/tutor-prompt-text.mjs` que o lateral já usa), e a leitura do lateral passa
a buscar o histórico do servidor com `visibleHistory` e o tratamento de erro de `service.cjs`.
Sem build, app, fiel ou `opencode serve` real; serve fake em memória; sem Rust, dados reais,
subagentes, `git stash`, push ou trailer; `casca-real/src`, `ESTADO.md`, `PARIDADE.md`,
`scripts/semente-*`, `scripts/estado-travado/`, `estudo/tutor-sessoes.json` e `activities.json`
não foram tocados (o fake de estudo dos testes é memória).

### Citações da fiel 1.5.3 (`~/Developer/summa/desk`, só leitura)

| Ponto | Fiel |
|---|---|
| Prefixo da principal | `src/agents/opencode-adapter.cjs:393-394` `const prefix = this.instructionMode === 'prefix' && !this.prefixArmed ? this.tutorPrompt() : ''; if (prefix) { this.prefixArmed = true; text = markTutorPrompt(prefix, text); }` (na fiel `markTutorPrompt`); `:400` `onRefused` desarma `prefixArmed`; `src/agents/tutor-prompt-text.mjs:7-8` `OPEN_MARK`/`CLOSE_MARK`, `:40-42` `markTutorPrompt` = `${OPEN_MARK}\n${prompt.trim()}\n${CLOSE_MARK}\n\n${text}`. |
| Leitura da principal e do lateral | `src/agents/opencode-adapter.cjs:429-431` `history()` = `visibleHistory(normalizeHistory(await allMessages(...)), this.tutorPrompt())`; `src/agents/service.cjs:294-295` `get_messages`: `const list=await this.adapter.history().catch(()=>[]); if(list.length&&(!this.messages.length||(this.adapter.historyComplete!==false&&list.length>=this.messages.length))){this.messages=list;this._saveMessages();} return {messages:this.markedMessages()};`; `sidechat-engine.cjs:87-93` e `opencode-tutor-host.cjs:178-199` criam o serviço do lateral via `connectSide` com o mesmo adaptador. |
| `visibleHistory` e prefixo plano antigo | `src/agents/tutor-prompt-text.mjs:102-108` `withoutTutorPrompt` tira marcador (`stripMarks`), prompt exato e roda de instruções (`stripInstructionRun`, `:84-92`) reconhecida por `TUTOR_OPENING`/`INSTRUCTION_STARTS` (`:10-30`); `:118-129` `visibleHistory` tira a bolha que fica vazia. O prefixo plano antigo (sem marcador) continua legível na fiel pelo `stripInstructionRun`; preservado e testado nos dois lados. |

### O que mudou

- `casca-real/tutor-fake.mjs`: importa `visibleHistory` do mesmo módulo fiel
  (`src/agents/tutor-prompt-text.mjs`); novos `historicoVisivelDoPayload` (converte
  `GET /message` com `converterHistoricoTutor` e aplica `visibleHistory`) e
  `lerHistoricoVisivelTutor` (`GET /api/session/<id>/message?limit=100`, só status 200,
  falha de rede/HTTP vira `[]`, espelho de `adapter.history().catch(() => [])` de
  `service.cjs:294-295`). Um dono só para a leitura visível do principal e do lateral.
- `casca-real/apoio-shim.mjs`: `sincronizarPromptTutor` ganha `modoInstrucoesPorSessao`,
  `mcpEstadoSincronizadoPorSessao`, `prefixoArmadoPorSessao` e `promptPorSessao` espelhando
  `instructionMode`/`prefixArmed`/`tutorPrompt` (`opencode-adapter.cjs:233-239,393-394,400`);
  `prompt` e `retryLastTurn` montam o texto final e aplicam `markTutorPrompt(prefixo, texto)`
  (a recusa desarma o prefixo); `historicoConvertido` e `exportChat` passam pela leitura
  visível com o último prompt montado; sai o prefixo plano `${texto}\n\n`.
- `casca-real/shim-boot.mjs`: `historicoPrincipal` (digest do lateral) usa
  `lerHistoricoVisivelTutor`, então também não vê o prefixo/marcador da principal.
- `casca-real/sidechat-shim.mjs`: `sincronizarHistoricoDoLateral` chamado no `sidechatRead`:
  para lateral opencode não legado com `nativeSessionId`, lê o histórico do servidor com
  `visibleHistory`; substitui as mensagens do descritor só quando a lista é não vazia e
  (descritor vazio ou `lista.length >= atuais.length`) e salva o descritor, como
  `service.cjs:295`; falha HTTP/rede ou lista vazia mantém o descritor local.
- `casca.html`: regenerado pelo gerador (2×; ver gates).
- Testes novos em `tests/casca-lateral-prompt-fiel.test.mjs` (o fake ganhou
  `GET /message` por sessão e falha 500 por sessão): (1) principal sem canal abre com
  `[[mesa-tutor-prompt]]\nVocê é o tutor da Summa:` e o segundo envio não repete (`prefixArmed`);
  (2) leitura da principal via `openSession` tira marcador, prefixo plano antigo e bolha só-prompt
  com `visibleHistory`; (3) leitura do lateral vem de `GET /api/session/<ses>/message` com
  `visibleHistory`, ressincroniza o descritor e, em HTTP 500, mantém o descritor local.

### Vermelho → verde (saídas reais)

- Vermelho (produto da base `a4b04ed3` restaurado temporariamente por cópia em `$TMPDIR` +
  `git checkout --` nos 4 arquivos de produto, sem stash; testes finais mantidos; cópias
  restauradas depois):
  - `node --test tests/casca-lateral-prompt-fiel.test.mjs` → `ℹ tests 12`, `pass 9`, `fail 3`
    (`capturas-lateral-prompt-fiel/residual-vermelho-foco.txt`); falharam os 3 testes novos
    (prefixo plano sem marcador na principal, leitura da principal sem `visibleHistory`, leitura
    do lateral sem `GET /message`).
- Verde:
  - `node --test tests/casca-lateral-prompt-fiel.test.mjs` → `ℹ tests 12`, `pass 12`, `fail 0`
    (`capturas-lateral-prompt-fiel/residual-verde-foco.txt`).
  - 8 arquivos relacionados (`casca-mcp-tinta-pasta-fiel`, `casca-b11-fatia5`,
    `casca-descritor-conversa-fiel`, `casca-pasta-por-conversa`,
    `casca-retomada-sidechat-legado`, `casca-tutor-b11`, `casca-b11-fatia10`,
    `casca-b11-r10`) → `ℹ tests 66`, `pass 66`, `fail 0`
    (`capturas-lateral-prompt-fiel/residual-verde-relacionados.txt`).

### Gates

- Gerador 2× (rodada final): 1ª `gerar-shim-casca: CSP
  sha256-ZfXlon9SeqgTl+QhTiR8w1kYfK4ZqLdI6YwMJay8ktA= ->
  sha256-1+30epqB7VgM+9Muym+oLX5RXLf49o/Jf2EyLziC0iQ= (3 ocorrências)`
  (`capturas-lateral-prompt-fiel/residual-gerador-1.txt`); 2ª `gerar-shim-casca: shim inalterado
  (sha256-1+30epqB7VgM+9Muym+oLX5RXLf49o/Jf2EyLziC0iQ=)` (`residual-gerador-2.txt`);
  `shasum -a 256 casca.html` = `2b0485e153d14d9963494d2f22f71bfc9337d37df93cd28ec1cec18e6d671bd5`
  (`residual-gerador-sha256.txt`).
- `npm test` (bash): `ℹ tests 1042`, `suites 9`, `pass 1039`, `fail 0`, `cancelled 0`,
  `skipped 3`, duração 41667 ms (`capturas-lateral-prompt-fiel/residual-npm-test-full.txt`;
  +3 testes sobre os 1039/1036/0/3 da base).
- `npm run check`: `check: sintaxe ok em 397 arquivos.`
  (`capturas-lateral-prompt-fiel/residual-check.txt`).
- `npm run verify:fidelidade`: `verify:fidelidade: ok — 673 arquivos conferem com desk/src v1.5.3
  (nenhum byte divergiu).` (`capturas-lateral-prompt-fiel/residual-fidelidade.txt`).
- Rust: nenhum arquivo de `src-tauri/src` alterado; nenhum `cargo test`/build/app rodado;
  sem processos ou diretórios temporários deixados para trás.

### Lacunas

1. **Sem build, app, fiel ou `opencode serve` real (pedido):** a prova é Node com o shim-boot
   real e serve fake em memória; nenhuma captura nova.
2. **Ponto da leitura do lateral:** na fiel 1.5.3 o `get_messages` que chama
   `adapter.history()` é acionado no `pi-connect` (`tutor-session-ipc.cjs:64`), enquanto o
   `sidechat-manager.read` lê o canal/descritor; neste porte, por pedido, o `sidechatRead`
   busca `GET /api/session/<ses>/message` com `visibleHistory` e a condição/erro de
   `service.cjs:294-295`, ressincronizando o descritor. A leitura offline (tutor desligado) e
   o lateral legado não adotado seguem locais.
3. **Paginação:** `lerHistoricoVisivelTutor` usa `?limit=100` como o restante do porte, não o
   laço de `cursor.next` de `allMessages` (`opencode-history.cjs:154-167`); permanece a
   diferença de conversas longas já existente na principal.
4. **`prompt` da leitura:** a principal usa o último prompt montado por sessão quando existe;
   sem ele (leitura antes de qualquer envio) vale `''` e os reconhecimentos do próprio fiel
   (`markTutorPrompt`, `TUTOR_OPENING` e bloco de instruções), como já era no lateral.
5. **Fora do escopo:** os demais itens das seções anteriores; `node_modules` por symlink não
   reinstalado.

Linha datada (17/12/2026): residual concluído; vermelho foco 12/9/3; verde foco 12/12/0 e
relacionados 66/66/0; gates `npm test` 1042/9/1039/0/0/3, `check` 397, `verify:fidelidade` 673,
gerador 2× com 2ª "shim inalterado"; commit local sem push; árvore limpa.

## Cursor 17/12

Worktree `/Volumes/Hd 1tb/summa-slices/fix-pastas-2`, branch `t3/lateral-prompt-fiel`, base
`085834f0`. Fecham as duas lacunas restantes do Residual 17/12: `lerHistoricoVisivelTutor` passa
a percorrer todas as páginas pelo `cursor.next` como `allMessages`, e a sincronização do histórico
do lateral sai do `sidechatRead` e vai para o connect do tutor (ponto equivalente ao `pi-connect`
da fiel), com a condição e o erro de `service.cjs:294-295`. Sem build, app, fiel ou `opencode
serve` real; serve fake em memória; sem Rust, dados reais, subagentes, `git stash`, push ou
trailer; `casca-real/src`, `ESTADO.md`, `PARIDADE.md`, `scripts/semente-*`,
`scripts/estado-travado/`, `estudo/tutor-sessoes.json` e `activities.json` não foram tocados (o
fake de estudo dos testes é memória). `node_modules` por symlink não reinstalado.

### Citações da fiel 1.5.3 (`~/Developer/summa/desk`, só leitura)

| Ponto | Fiel |
|---|---|
| Paginação `allMessages` | `src/agents/opencode-history.cjs:143` `const HISTORY_MAX_PAGES = 200;`; `:154-167` `allMessages`: `let query = {order: 'asc'}` (`:157`), `request('GET', route, {query})` (`:159`), `if (!response.ok) break;` (`:160`), `items.push(...messageList(response.payload))` (`:161`), `nextCursor` (`:162`), `if (!next) break;` (`:163`), `query = {cursor: next};` (`:164`), teto de 200 páginas no `for` (`:158`). `messageList` `:17-22` (`Array` ou `payload.data`); `nextCursor` `:30-34` (`payload.cursor.next` string, senão `''`). |
| Leitura do histórico | `src/agents/opencode-adapter.cjs:429-431` `history()` = `visibleHistory(normalizeHistory(await allMessages(this.http().request, this.route('/message'))), this.tutorPrompt())`; `src/agents/service.cjs:294-295` `get_messages`: `const list=await this.adapter.history().catch(()=>[]); if(list.length&&(!this.messages.length||(this.adapter.historyComplete!==false&&list.length>=this.messages.length))){this.messages=list;this._saveMessages();} return {messages:this.markedMessages()};`. |
| `get_messages` no `pi-connect` | `tutor-session-ipc.cjs:46` `registrar.handle('pi-connect', ...)`; `:56` `b=await connect();`; `:62-69` `Promise.all` com `:64` `step(b.request('get_messages'))`. O `b` é a ponte principal; o serviço do lateral nasce em `sidechat-engine.cjs:87-93` + `opencode-tutor-host.cjs:178-212` (`connectSide`) e compartilha o mesmo `service.cjs:294-295`. `sidechat-manager.cjs:499-503` `read()` só resolve/ativa e devolve o payload, sem tocar no motor. No porte, o `connect` equivalente ao `pi-connect` é `apoio-shim.mjs:839-860` (comentário `shim-boot.mjs:5351-5354`: "Connect como o `pi-connect` fiel"). |

### O que mudou

- `casca-real/tutor-fake.mjs`: `HISTORY_MAX_PAGES = 200` (`:961`), `listaDeMensagensDoHistorico`
  (`:969`, espelho de `messageList` `opencode-history.cjs:17-22`), `proximoCursorDoHistorico`
  (`:980`, espelho de `nextCursor` `:30-34`); `lerHistoricoVisivelTutor` (`:998-1015`) agora
  acumula todas as páginas: primeira consulta `?order=asc` (`:1001`), seguintes `?cursor=<next>`
  (`:1009`), para em status ≠ 200 (`:1005`), cursor vazio (`:1008`) ou 200 páginas (`:1003`);
  erro de rede vira `[]` como `adapter.history().catch(() => [])` (`service.cjs:294-295`), e
  `historicoVisivelDoPayload` é aplicado à lista acumulada (`:1014`).
- `casca-real/sidechat-shim.mjs`: `sincronizarHistoricoDoLateral` (`:482-492`) ganha o
  `.catch(() => [])` explícito e mantém a condição fiel de `service.cjs:295` (`lista` vazia ou
  menor que `descritor.messages` não troca; senão troca e salva); `sidechatRead` (`:1061-1075`)
  volta a ser leitura pura, sem tocar no motor (`sidechat-manager.cjs:499-503`); novo
  `sincronizarHistoricoNoConnect` (`:1288-1292`) sincroniza os laterais abertos (`entradas`)
  quando o connect do tutor roda.
- `casca-real/apoio-shim.mjs`: nova dep opcional `sincronizarHistoricoLateral` (`:559`), chamada
  dentro do voo compartilhado de `connect` depois de `cargaDaSessao` (`:854-856`), com a citação
  de `tutor-session-ipc.cjs:62-65`/`service.cjs:294-295`.
- `casca-real/shim-boot.mjs`: liga `sincronizarHistoricoLateral: () => lateral.sincronizarHistoricoNoConnect()`
  (`:4658`) ao `criarMetodosTutor`.
- `tests/casca-lateral-prompt-fiel.test.mjs`: o serve fake ganhou paginação por sessão
  (`tamanhoPaginaPorSessao`, `:78`, handler `/message` em `:156-166`, cursor `p2`/`p4`… e
  `cursor: {next}`); `partesDaRota` expõe `consulta` (`:91-96`). Testes novos/atualizados:
  - `:562` `lerHistoricoVisivelTutor lê todas as páginas pelo cursor como allMessages`: 3
    mensagens em 2 páginas, primeira com `order=asc` sem cursor, segunda com `cursor=p2`, as 3
    na carga de `desk.connect` (`opencode-history.cjs:157-164`; `opencode-adapter.cjs:429-431`).
  - `:591` `lerHistoricoVisivelTutor para no teto HISTORY_MAX_PAGES=200 ...`: cursor repetido
    para em 200 pedidos (`opencode-history.cjs:143,158`) e status 500 para na primeira
    (`:160`).
  - `:609` `connect do tutor aciona o get_messages do lateral como o pi-connect; a leitura não
    toca o servidor`: `desk.connect` faz `GET /api/session/<ses>/message` do lateral com
    `visibleHistory` e ressincroniza o descritor; `desk.sidechatRead` não faz `GET`; lista menor
    que a guardada mantém o descritor (`service.cjs:295`); HTTP 500 no connect mantém o
    descritor local (`service.cjs:294-295`).
- `casca.html`: regenerado pelo gerador (2×; ver gates).

### Vermelho → verde (saídas reais)

- Vermelho (produto da base `085834f0` restaurado temporariamente por cópia em `$TMPDIR` +
  `git checkout --` nos 4 arquivos de produto, sem stash; testes finais mantidos; cópias
  restauradas depois):
  - `node --test tests/casca-lateral-prompt-fiel.test.mjs` → `ℹ tests 14`, `pass 11`, `fail 3`
    (`capturas-lateral-prompt-fiel/cursor-vermelho-foco.txt`); falharam os 3 testes de cursor
    (paginação em 2 páginas, teto 200/não-ok, connect acionando o `get_messages` do lateral).
- Verde:
  - `node --test tests/casca-lateral-prompt-fiel.test.mjs` → `ℹ tests 14`, `pass 14`, `fail 0`
    (`capturas-lateral-prompt-fiel/cursor-verde-foco.txt`).
  - 8 arquivos relacionados (`casca-mcp-tinta-pasta-fiel`, `casca-b11-fatia5`,
    `casca-descritor-conversa-fiel`, `casca-pasta-por-conversa`,
    `casca-retomada-sidechat-legado`, `casca-tutor-b11`, `casca-b11-fatia10`,
    `casca-b11-r10`) → `ℹ tests 66`, `pass 66`, `fail 0`
    (`capturas-lateral-prompt-fiel/cursor-verde-relacionados.txt`).

### Gates

- Gerador 2× (rodada final): 1ª `gerar-shim-casca: CSP
  sha256-1+30epqB7VgM+9Muym+oLX5RXLf49o/Jf2EyLziC0iQ= ->
  sha256-ay+a2PDfmXAqrFbP9WZUV5i02x5hYHvL6Q7K7gLwo38= (3 ocorrências)`
  (`capturas-lateral-prompt-fiel/cursor-gerador-1.txt`); 2ª `gerar-shim-casca: shim inalterado
  (sha256-ay+a2PDfmXAqrFbP9WZUV5i02x5hYHvL6Q7K7gLwo38=)` (`cursor-gerador-2.txt`);
  `shasum -a 256 casca.html` = `ed67b1d0fae1217c28dbf0cf16ff963742ca96eacad359fae38e1cfd75ca3ae9`
  (`cursor-gerador-sha256.txt`).
- `npm test` (bash): `ℹ tests 1044`, `suites 9`, `pass 1041`, `fail 0`, `cancelled 0`,
  `skipped 3`, duração 41451.494333 ms (`capturas-lateral-prompt-fiel/cursor-npm-test-full.txt`;
  +2 testes sobre os 1042/1039/0/3 da base).
- `npm run check`: `check: sintaxe ok em 397 arquivos.`
  (`capturas-lateral-prompt-fiel/cursor-check.txt`).
- `npm run verify:fidelidade`: `verify:fidelidade: ok — 673 arquivos conferem com desk/src v1.5.3
  (nenhum byte divergiu).` (`capturas-lateral-prompt-fiel/cursor-fidelidade.txt`).
- Rust: nenhum arquivo de `src-tauri/src` alterado; nenhum `cargo test`/build/app rodado; sem
  processos ou diretórios temporários deixados para trás.

### Lacunas

1. **Sem build, app, fiel ou `opencode serve` real (pedido):** a prova é Node com o shim-boot
   real e serve fake em memória; nenhuma captura nova.
2. **O `get_messages` da fiel é do `pi-connect` da ponte principal:** em 1.5.3 a única chamada de
   `get_messages` está em `tutor-session-ipc.cjs:64` (`b` = ponte principal); `sidechat-manager.read`
   (`sidechat-manager.cjs:499-503`) não toca no motor e o serviço do lateral
   (`connectSide`) não chama `get_messages`. O porte mantém, por pedido, a leitura do lateral no
   servidor e agora a aciona no `desk.connect` (`apoio-shim.mjs:854-856`), o ponto equivalente ao
   `pi-connect` (`shim-boot.mjs:5351-5354`), apenas para laterais abertos nesta execução
   (`entradas`); lateral só em disco (nunca aberto) segue lido do descritor.
3. **`exportChat` ainda lê `?limit=100` direto:** `apoio-shim.mjs:1132` mantém a chamada própria
   de `exportChat` fora de `lerHistoricoVisivelTutor` (fora do pedido); as leituras de connect,
   openSession, `historicoPrincipal` do lateral e `retryLastTurn` passam pelo laço paginado.
4. **Fora do escopo:** os demais itens das seções anteriores; `node_modules` por symlink não
   reinstalado.

Linha datada (17/12/2026): cursor concluído; vermelho foco 14/11/3; verde foco 14/14/0 e
relacionados 66/66/0; gates `npm test` 1044/9/1041/0/0/3, `check` 397, `verify:fidelidade` 673,
gerador 2× com 2ª "shim inalterado"; commit local sem push; árvore limpa.
