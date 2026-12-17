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
