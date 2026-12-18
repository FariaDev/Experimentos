# RESULTADO — contrato único para pasta/MCP/tinta do OpenCode como a 1.5.3 (opencode-pasta-mcp-final)

Data: 17/12/2026. Worktree `/Volumes/Hd 1tb/summa-slices/descritor-conversa-fiel`, branch
`t3/opencode-pasta-mcp-final`, base `ee62981c` (contém `pasta-por-conversa` `2f0143b2`,
`mcp-tinta-pasta-fiel` `a82a7fcc`/`5a4e2984`, `tinta-sessao-fiel` `8082aca0`/`7f01893c`,
`mcp-config-fiel` `1046c78f` e `descritor-conversa-fiel` `7907f561`). Sem build, sem app/fiel,
sem `opencode serve` real, sem rede real, sem dados reais, sem `~/.local/share/opencode`;
fiel só leitura em `~/Developer/summa/desk`; `casca-real/src`, `ESTADO.md`, `PARIDADE.md`,
`scripts/semente-*`, `scripts/guarda-sementes*`, `scripts/estado-travado/` e `testes-janela/`
não foram tocados; `casca.html` só pelo gerador (2×). `summa-nativo/tauri/node_modules` é o
symlink da fase-1; nenhum `npm install`/`npm ci` foi rodado.

## 1. Tabela fiel × porte (este branch, depois desta fatia)

| Ponto | Fiel 1.5.3 (`~/Developer/summa/desk`, só leitura) | Porte agora (`summa-nativo/tauri`) | RESULTADO certo / divergência |
|---|---|---|---|
| **Pasta da conversa — principal** | `conversations.cjs:230-266` (`createNativeConversation`): `id = crypto.randomUUID()` em `:240`, `nativeSessionId: null` para opencode em `:246`; `tutor-engine-host.cjs:226-238` `prepareNative` faz `cwd = runtime/opencode-workspaces/<record.id>` e `mkdirSync` em `:230`; `opencode-tutor-host.cjs:147` passa `directory: cwd` e `:145` `sessionId: record.nativeSessionId`; pasta criada no connect/preparo, nunca apagada. | `apoio-shim.mjs:377-385` `pastaDaConversa` é a única dona do caminho (invoca `casca_tutor_pasta_conversa`); `:556-578` `novaDescricao` cunha `id = crypto.randomUUID()` (UUID local) e guarda o `ses_` do servidor à parte em `nativeSessionId`; `:405-421` `abrirConversaNoServe` compõe pasta + MCP + POST; Rust `tutor.rs:534-549` (`preparar_pasta_conversa`/`casca_tutor_pasta_conversa`) e `opencode_processo.rs:248-264` (`pasta_conversa`) criam `<runtime>/opencode-workspaces/<id>`, idempotente, nunca apaga; comandos em `lib.rs:1859-1862`. | **Nenhum dos três igualava a fiel**; `pasta-por-conversa` estava certo ao registrar a lacuna 1 (`registroId` + `id` = `ses_`/`ses_local_N`). `descritor-conversa-fiel` (`7907f561`, já na base) corrigiu; agora é o UUID fiel. |
| **Pasta da conversa — lateral** | `sidechat-manager.cjs:434-455`: descritor lateral `id: sc-<uuid>` em `:435`, `nativePath` para descritor nativo próprio (`createNativeConversation`) em `:451`; `sidechat-engine.cjs:87-95` lê o `record` nativo; `tutor-engine-host.cjs:249-253` `prepareSide` faz `opencode-workspaces/<record.id>` em `:251`; `opencode-tutor-host.cjs:194` `sessionId: record.nativeSessionId || ''`. | `sidechat-shim.mjs:925-929` cria lateral `id: sc-<uuid>` com `nativeId: uuid()` (o `record.id` nativo) e `nativeSessionId` à parte; `:534-575` `garantirCanal` usa `abrirConversaNoServe` com `idConversa: descritor.nativeId`; `:788-790` usa a mesma pasta no `garantirMcpMesaNaPasta`. | **`pasta-por-conversa` estava certo** ao registrar a lacuna 2 (`sc-<uuid>` como pasta); `mcp-tinta-pasta-fiel`/`mcp-config-fiel` não mexeram. Corrigido por `descritor-conversa-fiel` (`7907f561`), já na base; agora usa o UUID nativo como a fiel. |
| **MCP `mesa`: onde/como, corpo, `cwd`, `command`** | Por conversa/pasta, no connect/preparo: `opencode-tutor-host.cjs:133-157` (`:147` directory, `:153` `mcpConfig`; lateral `:178-199`, `:194`, `:198`); `opencode-adapter.cjs:171-184` `openSession` chama `registerMcp` em `:175`, espera em `:180` e só então `admitSession` em `:181`; `registerMcp` `:246-262` usa `location: () => this.location()` (`:252`), e `location()` `:129` = `{'location[directory]': directory}`; `opencode-mcp.cjs:91-101` `registerMesaMcp` faz `DELETE` (se `replace`, `:93`) + `PUT /api/experimental/mcp/mesa` com `query: location()` e `body: {config}` (`:94`); espera `waitMesaMcp` `:45-62` (`connected`/`ready`, 250 ms de folga em `:55`; `failed`/`error`/timeout param); status `mesaMcpStatus` `:27-36`; `mesaMcpConfig` `opencode-tutor-host.cjs:41-61`: `{type:'local', command:[execPath, MCP_SERVER], environment:{...}, enabled:true, codemode:false}`, **sem `cwd`**; `MCP_SERVER` em `:29` = `src/extensions/summa-mcp/server.mjs`; antes de cada envio `opencode-adapter.cjs:391` (`deliverPrompt`) e `:411` (`deliverCommand`) chamam `ensureMesaMcp`; `opencode-mcp-recovery.cjs:25-37` faz GET, se `connected`/`ready` retorna, senão loga e `registerMcp({replace:true})`. | `tutor-mcp-shim.mjs`: `statusMcpMesaNaPasta` `:114-122` GET `/api/mcp?location[directory]=<pasta>`; `esperarMcpMesaNaPasta` `:126-144` espera `connected`/`ready` com 250 ms e para em `failed`/`error`/timeout; `registrarMcpMesaNaPasta` `:150-182` valida `casca_mesa_registro`, faz `DELETE` se `replace`, `PUT` com `body: {config: {type:'local', command: registro.command, environment: registro.environment, enabled:true, codemode:false}}` (campos/ordem iguais, **sem `cwd`**, `:167`) e `?location[directory]=<pasta>`; `garantirMcpMesaNaPasta` `:193-207` GET antes do envio e religa com `replace:true`. `mesa.rs:337-397` `casca_mesa_registro` valida a pasta com `pasta_conversa_de_caminho` (`opencode_processo.rs:266-280`, `:347`) e devolve `{command, environment}` (`mesa.rs:391-397`). `abrirConversaNoServe` (`apoio-shim.mjs:405-421`) garante pasta → MCP → POST em principal (`:569`, `:596`, `:918`, `:958`), lateral (`sidechat-shim.mjs:557`) e legado (`shim-boot.mjs:5145-5165`); envio principal confere em `apoio-shim.mjs:769`/`:1142`, lateral em `sidechat-shim.mjs:788-793`. | **`mcp-tinta-pasta-fiel` estava certo** no essencial: registro por pasta com `location[directory]`, antes do admit e conferido antes do envio, não na pasta da casca; **`mcp-config-fiel` estava certo** no corpo sem `cwd` e na ordem/campos do `mesaMcpConfig` (supera o `cwd: registro.cwd` que `mcp-tinta` dizia mandar no config). **`pasta-por-conversa` só estava certo sobre a própria base** (MCP ainda na pasta da casca, lacuna 3, e a proposta de alinhar). **Parada/relato:** os *valores* de `command`/`environment` seguem os do porte (`node` + `mesa-mcp.mjs`, `SUMMA_MESA_BRIDGE`/pontes do Rust, `LEARNING_DESK_TUTOR_LANGUAGE` fixo `pt-BR` em `mesa.rs:396`) e não o `execPath` Electron + `server.mjs`/`ELECTRON_RUN_AS_NODE`/idioma dinâmico/`pdfOnly`/`bookOnly` da fiel (`opencode-tutor-host.cjs:29,41-61,153,198`): o porte não tem o runtime Electron nem o servidor MCP fiel; não foi inventado equivalente. |
| **`location.directory` da tinta/Ambitus** | `ambitus-bridge-wiring.cjs:149-158` `inkTmpDir()` = `path.join(runtime,'opencode-workspaces','notebook-ink')` (`:150`) e `inkBridge({cwd: inkTmpDir(), selection})` (`:157`); `opencode-tutor-host.cjs:234-235` repassa `cwd`; `notebook-ink-bridge.cjs:115-130` monta adapter com `directory: cwd` (`:120`), `deleteSessionOnStop: true` (`:127`), `mcpConfig: () => null` (`:129`). | `shim-boot.mjs:1285-1300` `lerTintaAmbitus` chama `casca_tutor_pasta_tinta` (`:1287`), valida o caminho e manda `POST /api/session` com `location: {directory: diretorio}` (`:1299`), sem MCP; `DELETE` leva `?location[directory]=<diretorio>` (`:1322`). Rust `tutor.rs:553-568` (`preparar_pasta_tinta`/`casca_tutor_pasta_tinta`) e `opencode_processo.rs:239` (`PASTA_TINTA = "notebook-ink"`) criam/validam `<runtime>/opencode-workspaces/notebook-ink`. | **`mcp-tinta-pasta-fiel` estava certo** (workspace compartilhado `notebook-ink`, `mcpConfig` nulo, DELETE com a mesma pasta). `pasta-por-conversa` só registrou a lacuna 4 da própria base; `tinta-sessao-fiel` herdou. Agora igual à fiel. |
| **Quem cunha o id da sessão da tinta** | `notebook-ink-bridge.cjs:118` nasce com `sessionId: ''`; `opencode-adapter.cjs:191-212` `admitSession`: corpo sem `id` quando `this.sessionId` é vazio (`:204-205`), `POST /api/session` (`:206`), id por `wireItem(created.payload).id` (`:208`), adota se `created.ok && !this.sessionId && WIRE_SESSION_RE.test(id)` (`:210`); senão loga `sessão não criada: HTTP ..., id recebido ...` e lança `err.opencode.otherSession`/`err.opencode.sessionRefused` com `notSent:true` (`:211`); regex `opencode-ids.mts:10` = `/^ses[A-Za-z0-9_-]{1,80}$/`. | `shim-boot.mjs:1295-1300` manda `POST /api/session` só com `{location: {directory}}` (sem `id`); `tutor-mcp-shim.mjs:65-77` `admitirSessaoDaResposta` é a dona única do contrato (2xx + `ses_` válido; adota id do envelope `data ?? payload`; senão loga e lança chave codificada com `notSent:true`); `sessaoDescartavelDaTinta` `:86-88` é atalho de `sessaoAtual: ''`; prompt/sondagem/DELETE usam o id devolvido (`shim-boot.mjs:1302-1322`). | **`tinta-sessao-fiel` e `mcp-config-fiel` estavam certos** (servidor cunha o `ses_`; validação/erros codificados). `mcp-tinta-pasta-fiel` estava certo sobre a própria base (lacuna 3: id `notebook-ink-<uuid>` inventado); `pasta-por-conversa` já apontava a tinta fora de escopo. A parte que faltava era o **log** (linha abaixo), agora portado. |
| **`mcpUnavailableNote` — texto e quando entra** | Textos exatos: `src/locales/pt-BR.json:1963` = “As ferramentas da Summa não estão disponíveis nesta sessão. Diga isso ao aluno em vez de tentar `read` ou `skill`.”; `src/locales/en.json:1963` = “The Summa tools are unavailable in this session. Tell the student that instead of trying `read` or `skill`.”; escolha por `live.languageHost.tutorT` (`language-host.cjs:46`; `follow` → UI). `opencode-adapter.cjs:222-229` `tutorPrompt`: base trimada (`:224`); se `!this.mcpUnavailable` devolve só a base (`:225`); senão nota = `options.mcpUnavailableNote?.()` trimada (`:227`, erro engolido) e retorno `[prompt, note].filter(Boolean).join('\n\n')` (`:228`). Estado: nasce `false` (`:83`); `registerMcp` zera (`:248`), devolve cedo sem config (`:249-250`), grava `!outcome.connected` (`:259`); `openSession` registra antes do admit (`:175-181`) e publica o prompt depois (`:186`); `publishTutorPrompt` `:233-239` (canal de instruções; falha → prefixo em `deliverPrompt` `:391-393`); `ensureMesaMcp` `opencode-mcp-recovery.cjs:28-37` limpa ao reconectar e republica quando a disponibilidade muda; nota passada na principal `opencode-tutor-host.cjs:156` e no lateral `:199`. | `tutor-mcp-shim.mjs:20-42`: `NOTA_MCP_INDISPONIVEL_POR_IDIOMA` com os dois textos exatos de `opencode.mcp.unavailableTutor`; `notaMcpMesaIndisponivel` `:26-28`; `comporPromptTutor` `:38-42` faz `base.trim()` e `[base, nota].filter(Boolean).join('\n\n')` só com `mcpIndisponivel`; estado por pasta `apoio-shim.mjs:477-497` (`anotarMcpDaPasta` limpa/marca), `montarPromptTutor` `:630-637` escolhe `idiomaTutor` (fiação em `shim-boot.mjs:4674-4678`) e compõe; `sincronizarPromptTutor` `:670-686` publica no canal `PUT …/instructions/entries` e devolve prefixo se o canal cair; usado no `prompt` `:769-770` e no `retryLastTurn` `:1142-1143`. Testes novos conferem os textos exatos pt-BR/en e a composição. | **`tinta-sessao-fiel` estava certo** no texto/composição/principal (e já está na base). `mcp-tinta-pasta-fiel` estava certo que a nota não existia na própria base (lacuna 1), mas não a portou; `mcp-config-fiel` não mexeu. **Parada/relato:** o **lateral** da fiel também recebe `mcpUnavailableNote` (`opencode-tutor-host.cjs:179,195,199`), mas o porte não tem no lateral o prompt de sistema/base nem canal de instruções (`sidechat-shim.mjs` envia só digest+texto; `tutor-engine-host.cjs:257-260`/`desk-prompts.cjs:182-186` não têm equivalente lateral no porte): não foi inventado prompt; fica relatado. |
| **Log fiel de sessão não criada** | `opencode-adapter.cjs:211`: `this.log('opencode', \`sessão não criada: HTTP ${created.status}, id recebido ${JSON.stringify(id)}\`)` antes de lançar `failure(created.ok ? 'err.opencode.otherSession' : 'err.opencode.sessionRefused', {}, {notSent:true})`. Vale para principal, lateral, legado e tinta (todos passam por `admitSession`). | `tutor-mcp-shim.mjs:65-77` `admitirSessaoDaResposta` (dona única, chamada por `abrirConversaNoServe` em principal/lateral/legado e por `lerTintaAmbitus` em `shim-boot.mjs:1300`): na falha chama `registrarChamada('opencode', \`sessão não criada: HTTP ${resposta.status}, id recebido ${JSON.stringify(id)}\`)` em `:73` e lança a chave codificada com `notSent:true` em `:74-75`. `abrirConversaNoServe` (`apoio-shim.mjs:405-421`) é a dona única de pasta + MCP antes do admit + POST + admissão para principal (`:569`, `:596`, `:918`, `:958`), lateral (`sidechat-shim.mjs:557-575`) e legado (`shim-boot.mjs:5145-5165`). | **`mcp-config-fiel` estava certo** ao apontar a lacuna 3 (log fiel não portado) e `tinta-sessao-fiel` ao registrar a diferença de erro descritivo × codificado. Antes desta fatia o porte não logava `sessão não criada` em lugar nenhum e principal/lateral tinham mensagens genéricas próprias (`A sessão do tutor/lateral foi recusada`); agora a decisão/log/erro têm uma dona só. |

### Fora do escopo (A13 — aviso Zen “Pode ter saído do plano gratuito”)

Só descrição, sem código: a fiel dispara `opencodeHost.refreshLive()` em `main.cjs:371`; `opencode-host.cjs:101-111` (`fetchLiveIds`, `MODELS_PATH = '/inference/v1/models'` em `:40`, timeout `LIVE_TIMEOUT_MS = 4000` em `:43`) busca a lista pública sem chave, `:113-117` `refreshLive` guarda `liveIds` (ou `null` sem rede), `:119-123` `liveReady(1500)` é aguardado pelo connect em `tutor-session-ipc.cjs:68`, e `:137-152` `annotate` calcula `left = core.mayHaveLeft(free, known, known && liveIds.has(model.id))` (`:147`); a cauda da opção acrescenta `freeModels.maybeLeft` em `src/generated/freemodels.core.js:336`; textos em `src/locales/pt-BR.json:1420` (“Pode ter saído do plano gratuito”) e `src/locales/en.json:1420` (“May have left the free plan”). O porte já tem `casca_zen_ao_vivo` (`src-tauri/src/tutor.rs:289-305`, timeout 4 s) e `tutor-fake.mjs:186,217-218`, mas em prova isolada `SUMMA_NATIVO_SEM_REDE=1` força `None` (`tutor.rs:282-292`) e o aviso não existe. **Decisão necessária (Duet):** manter a consulta de rede no app normal e definir se as provas isoladas podem continuar sem o aviso (ou se precisam de um fake de lista Zen para o par), sem transformar o aviso em CAIXA/estado de produto.

## 2. O que mudou nesta fatia

- **`casca-real/tutor-mcp-shim.mjs`**: `admitirSessaoDaResposta(criada, {sessaoAtual, registrarChamada})`
  (`:65-77`) é a única dona do contrato de admissão do `admitSession` fiel: 2xx com id `ses_`
  igual ao já aberto (`sessaoAtual`) ou `ses_` válido cunhado pelo servidor em conversa nova;
  senão registra a linha fiel na área `opencode` e lança `err.opencode.otherSession`/`sessionRefused`
  codificada com `notSent:true`. `sessaoDescartavelDaTinta` (`:86-88`) virou atalho de
  `sessaoAtual:''`. `registrarMcpMesaNaPasta`/`garantirMcpMesaNaPasta` seguem donos do PUT/GET/DELETE,
  espera de 250 ms, `replace` e config sem `cwd`.
- **`casca-real/apoio-shim.mjs`**: `abrirConversaNoServe` (`:405-421`) é a única dona da sequência
  “pasta própria (`pastaDaConversa`) → registra MCP na pasta antes do admit → `POST /api/session`
  (sem `id` nova, com `id` retomada) → `admitirSessaoDaResposta`”; `antesDoPost` cobre a retomada
  adotada que faz GET antes. Passou a ser usada por `novaDescricao` (`:569`), `sessaoCorrenteCompleta`
  (`:596`), `newSession` no caminho fake (`:918`) e `openSession` (`:958`); antes cada um repetia
  pasta/MCP/POST e validação própria. `registrarMcpNaPasta`/`garantirMcpNaPasta` continuam só
  anotando o estado por pasta/geração para a nota de MCP indisponível.
- **`casca-real/sidechat-shim.mjs`**: `garantirCanal` (`:534-575`) usa `abrirConversaNoServe`
  com `idConversa: descritor.nativeId` e `antesDoPost` para o GET do lateral adotado; some a
  cópia própria de pasta+MCP+POST. `enviarInterno` (`:788-793`) segue conferindo o MCP da pasta
  antes do envio. Import de `tituloSessaoServidorTutor` removido por ficar sem uso.
- **`casca-real/shim-boot.mjs`**: `lerTintaAmbitus` (`:1300`) usa `admitirSessaoDaResposta`
  passando `registrarChamada` (loga a falha de criação da sessão descartável);
  `garantirSessaoLegadaNoServidor` (`:5145-5165`) usa `abrirConversaNoServe` com `antesDoPost`
  (GET; achou → sem POST; não achou → POST com o mesmo `ses_`), sem pasta/MCP/POST duplicados.
- **Testes**: `tests/casca-mcp-tinta-pasta-fiel.test.mjs` ganhou 3 testes (log/contrato na tinta
  e na principal; `admitirSessaoDaResposta` com retomada idêntica e log; textos exatos pt-BR/en
  e composição de `mcpUnavailableNote`), passando de 10 para 13 testes. Fakes de `casca_tutor_http`
  que respondiam `{}`/sem id a `POST /api/session` foram ajustados para ecoar o id do corpo (ou
  cunhar um `ses_` em conversa nova), como o serve real: `casca-b11-biblioteca-restante`,
  `casca-b11-fatia5`, `casca-b11-fatia10`, `casca-b11-i18n-p1`, `casca-b11-r8-popular-historico`,
  `casca-b11-r10`, `casca-boot-catalogo`, `casca-notas-args`, `casca-prova-b11`, `casca-tutor`,
  `casca-xournal-e2e-sonda`, `tear-rodada`. Nenhuma asserção existente foi afrouxada.
- **`casca.html`**: regenerado pelo gerador (2 passagens; ver gates).

## 3. Vermelho → verde (saídas reais)

- **Vermelho** (produto de `ee62981c` restaurado por cópia em `$TMPDIR` + `git checkout --` nos
  quatro arquivos de produto, sem stash; testes finais mantidos; cópias restauradas depois):
  `node --test tests/casca-mcp-tinta-pasta-fiel.test.mjs` →
  `ℹ tests 13, pass 9, fail 4` (`capturas-opencode-pasta-mcp-final/vermelho-casca-mcp-tinta-pasta-fiel.txt`).
  Falharam: `tinta: se o POST /api/session falhar…` (sem log), `tinta: POST /api/session 2xx sem ses_ válido…`
  (sem log), `POST /api/session recusado na conversa principal…` (erro genérico e sem log),
  `admitirSessaoDaResposta: retomada exige o mesmo id…` (função ainda ausente).
- **Verde**:
  - `node --test tests/casca-mcp-tinta-pasta-fiel.test.mjs` → `ℹ tests 13, pass 13, fail 0`
    (`capturas-opencode-pasta-mcp-final/verde-casca-mcp-tinta-pasta-fiel.txt`).
  - `node --test tests/casca-descritor-conversa-fiel.test.mjs tests/casca-pasta-por-conversa.test.mjs`
    → `ℹ tests 10, pass 10, fail 0` (`capturas-opencode-pasta-mcp-final/verde-descritor-pasta.txt`)
    — cobre pasta principal/lateral UUID, MCP por pasta e tinta em `notebook-ink`.
  - Pontos já corrigidos na base (`pasta-por-conversa`, `descritor-conversa-fiel`, `mcp-tinta-pasta-fiel`,
    `tinta-sessao-fiel`, `mcp-config-fiel`) já estavam verdes em `ee62981c`; os testes novos
    acrescentam a cobertura de log/contrato único e do texto exato da nota.
  - `npm test` inteiro em bash: `ℹ tests 1026, suites 9, pass 1023, fail 0, cancelled 0, skipped 3`
    (duração 51,4 s; `capturas-opencode-pasta-mcp-final/npm-test-full.txt`). +3 testes em relação
    aos 1023 da base; os 3 skipped são os mesmos (Linux/binário E2E).

## 4. Gates

- `npm test` inteiro em bash: **1026 testes, 9 suites, 1023 pass, 0 fail, 0 cancelled, 3 skipped**
  (`capturas-opencode-pasta-mcp-final/npm-test-full.txt`).
- `npm run check`: `check: sintaxe ok em 396 arquivos.`
  (`capturas-opencode-pasta-mcp-final/check.txt`).
- `npm run verify:fidelidade`: `ok — 673 arquivos conferem com desk/src v1.5.3 (nenhum byte divergiu).`
  (`capturas-opencode-pasta-mcp-final/fidelidade.txt`).
- Gerador 2×: 1ª passagem `gerar-shim-casca: CSP sha256-0KoC8HnUvxd5EY7SlB2q3zz2Ya6yWrnGQWic5IZWDHg= -> sha256-emW3lAF47IWe9uAGhl5VObReAldAhGLjX7w24FL+FnI= (3 ocorrências)`
  (`capturas-opencode-pasta-mcp-final/gerador-1.txt`); 2ª passagem
  `gerar-shim-casca: shim inalterado (sha256-emW3lAF47IWe9uAGhl5VObReAldAhGLjX7w24FL+FnI=)`
  (`gerador-2.txt`); `shasum -a 256 casca.html` =
  `fe851c069de9c772b3421b113e2bd3aff5c67c57260100c1f5a4352fa809795e` (`gerador-sha256.txt`).
- Rust: nenhum arquivo de `src-tauri/src` foi alterado nesta fatia; nenhum `cargo test`/build/app
  rodado (conforme regra). Nenhum diretório temporário de teste ficou na worktree; `capturas-opencode-pasta-mcp-final/`
  é o único diretório novo (logs versionados como nas fatias anteriores).

## 5. Lacunas e pontos de parada

1. **MCP `mesa` — valores de `command`/`environment` (parada):** a fiel monta
   `command: [execPath, src/extensions/summa-mcp/server.mjs]` com `ELECTRON_RUN_AS_NODE:'1'`,
   `LEARNING_DESK_TUTOR_LANGUAGE` dinâmico e `pdfOnly`/`bookOnly` (`opencode-tutor-host.cjs:29,41-61,153,198`);
   o porte monta `[node, <dir>/mesa-mcp.mjs]` e ambiente próprio do Rust (`mesa.rs:391-397`,
   `LEARNING_DESK_TUTOR_LANGUAGE` fixo `pt-BR`, sem `pdfOnly`/`bookOnly`). O corpo/ordem/campos
   (`type`, `command`, `environment`, `enabled`, `codemode`), a ausência de `cwd` e o
   `location[directory]` da pasta estão iguais; os valores dependem do servidor MCP/Electron que
   o porte não tem. Decisão necessária: portar/adaptar `mesa.rs` (idioma do tutor, `PDF_ONLY`/
   `BOOK_ONLY` para lateral/livros) ou aceitar a diferença como identidade do servidor do porte.
2. **`mcpUnavailableNote` no lateral (parada):** a fiel aplica a nota também no lateral
   (`opencode-tutor-host.cjs:179,195,199`), mas o porte não tem no lateral o prompt de sistema
   (`openCodePrompt(..., sidechat:true)` em `tutor-engine-host.cjs:257-260`/`desk-prompts.cjs:182-186`)
   nem publica instruções na sessão lateral (`sidechat-shim.mjs` envia só digest+contexto+texto).
   Portar a nota no lateral exigiria portar antes o prompt base do lateral e o canal de
   instruções; não foi inventado texto/prefixo parcial. (O `mcpIndisponivel` do lateral também
   não é rastreado hoje; sem prompt base não há onde a nota entre.)
3. **Lateral novo ainda cunha `ses_side_N` localmente e manda `id` no POST:** a fiel cria o
   descritor nativo com `nativeSessionId: null` (`conversations.cjs:246`) e deixa o servidor cunhar
   o `ses_` no POST sem `id` (`opencode-adapter.cjs:204-210`); o porte mantém o `ses_side_N` da
   loja lateral (`sidechat-shim.mjs:542-547,925`) e testes existentes fixam esse nome
   (`casca-descritor-conversa-fiel`, `casca-pasta-por-conversa`, `casca-retomada-sidechat-legado`).
   Fora do ponto “tinta” desta fatia; fica relatado como divergência residual de id do lateral.
4. **`OPENCODE_MCP_FAILED` (toast/aviso) não portado:** a fiel emite `warning` com
   `mcpFailureMessage(outcome.status)` quando o MCP não conecta (`opencode-adapter.cjs:259-261`,
   `opencode-mcp.cjs:73-80`); o porte só registra no log e usa a nota no prompt. Pré-existente,
   fora da lista A15.
5. **Momento da publicação do prompt principal:** a fiel publica o prompt no `openSession`/connect
   (`opencode-adapter.cjs:186,233-239`); o porte publica no primeiro `prompt`/`retryLastTurn`
   (`apoio-shim.mjs:769-770,1142-1143`), com o mesmo texto (incluindo a nota) antes de o modelo
   receber a mensagem. Diferença de momento, não de conteúdo; mantida para não alterar o
   fluxo/testes de connect.
6. **Descritor nativo do lateral em arquivo separado:** a fiel guarda `conversations/opencode-<uuid>.json`
   próprio do lateral (`sidechat-manager.cjs:451`); o porte guarda `nativeId`/`nativeSessionId` no
   descritor lateral `sc-<uuid>` (`sidechat-shim.mjs:925-929`). O nome da pasta já é o UUID nativo;
   o arquivo separado pertence à dívida A12 (`descritor-lateral-fiel`), não foi tocado.
7. **A13 (aviso Zen):** fora do escopo por depender de rede; descrito acima com arquivo:linha e
   decisão necessária, sem código.

Linha datada (17/12/2026): fatia concluída; gates acima verdes; commit local sem push; árvore limpa.
