# RESULTADO — config do MCP `mesa` sem `cwd` e erros fiéis da sessão da tinta (mcp-config-fiel)

Data: 17/12/2026. Worktree `/Volumes/Hd 1tb/summa-slices/mcp-config-fiel`, branch
`t3/mcp-config-fiel`, base `t3/tinta-sessao-fiel` `8082aca0`. Sem abrir app/fiel,
sem `opencode serve` real, sem rede real, sem subagentes, sem stash, sem push, sem
trailer. Fiel só leitura em `~/Developer/summa/desk`. `ESTADO.md`, `PARIDADE.md`,
`casca-real/src`, `src-tauri/src/cadernos*.rs` e `casca-real/estado-shim.mjs` não
foram tocados; `casca.html` só pelo gerador (2×).

## 1. Linhas da fiel lidas (1.5.3)

- **Config do MCP `mesa` sem `cwd`:** `opencode-tutor-host.cjs:41-61` (`mesaMcpConfig`)
  monta `{type: 'local', command: [execPath, MCP_SERVER], environment: {...}, enabled: true, codemode: false}`,
  nessa ordem, **sem `cwd`**; a pasta não entra no config. `opencode-adapter.cjs:246-252`
  (`registerMcp`) passa esse `config` direto ao `registerMesaMcp`;
  `opencode-mcp.cjs:91-101` (`registerMesaMcp`) faz `PUT /api/experimental/mcp/mesa`
  com `body: {config}` (`:94`) e `query: location()` (`:94`); `location()` em
  `opencode-adapter.cjs:129` é `{'location[directory]': this.options.directory}`.
  A pasta só vai em `location[directory]` (GET `opencode-mcp.cjs:27-36`, PUT/DELETE
  `:91-101`).
- **Erros da sessão descartável da tinta:** `opencode-adapter.cjs:204-211`
  (`admitSession`): `POST /api/session` com `location: {directory}` (`:206`), id por
  `wireItem(created.payload).id` (`:208`, `wireItem` em `opencode-http.cjs:151-154`),
  adota se `created.ok && !this.sessionId && WIRE_SESSION_RE.test(id)` (`:210`,
  regex em `opencode-ids.mts:10` = `/^ses[A-Za-z0-9_-]{1,80}$/`); senão loga
  `sessão não criada: HTTP ..., id recebido ...` e lança
  `failure(created.ok ? 'err.opencode.otherSession' : 'err.opencode.sessionRefused', {}, {notSent: true})`
  (`:211`). `failure` (`opencode-delivery.cjs:23`) é `Error(message(key, args))` com
  as flags; `message` (`src/i18n.mjs:103`) codifica a chave (`\uE000chave`).
  `created.ok` é `response.ok` (`opencode-http.cjs:88-93`). A tinta nasce com
  `sessionId: ''` (`notebook-ink-bridge.cjs:115-130`, `:118`), então cai nesse ramo:
  2xx com `ses_` válido adota; HTTP fora de 2xx → `err.opencode.sessionRefused`; 2xx
  sem id válido → `err.opencode.otherSession`.

## 2. O que mudou no porte

- **`casca-real/tutor-mcp-shim.mjs`:**
  - importa `mensagemTutor` de `./tutor-fake.mjs` e define `SESSAO_OPENCODE_RE`
    (`:14`, mesmo `/^ses[A-Za-z0-9_-]{1,80}$/` fiel);
  - `idDaSessaoCriada` (`:45-50`) lê `wireItem(payload).id` fiel (`payload.data ?? payload`);
    `sessaoDescartavelDaTinta` (`:61-69`) devolve o `ses_` em 2xx com id válido e,
    fora disso, lança `Error(mensagemTutor(chave))` com `notSent: true`, escolhendo
    `err.opencode.sessionRefused` quando o HTTP não é 2xx e `err.opencode.otherSession`
    quando é 2xx sem id válido;
  - `registrarMcpMesaNaPasta` (`:137-150`) aceita o registro `{command, environment}`
    sem `cwd` e manda `PUT /api/experimental/mcp/mesa?location[directory]=<pasta>`
    com `config: {type: 'local', command: registro.command, environment: registro.environment, enabled: true, codemode: false}`
    — campos, ordem e valores fixos do `mesaMcpConfig` fiel, sem `cwd`.
- **`casca-real/shim-boot.mjs:14,1279-1286`:** `lerTintaAmbitus` usa
  `sessaoDescartavelDaTinta(criada)` no lugar do id/erro próprios. O POST continua
  sem id, e a falha continua lançando antes do prompt e do DELETE; `ambitus-rotas`
  segue respondendo 500 `{error: 'A leitura falhou.'}`.
- **`src-tauri/src/mesa.rs:56-59,333-347,397`:** `RegistroMesa` deixou de carregar
  `cwd`; `casca_mesa_registro` segue validando `pasta` por
  `opencode_processo::pasta_conversa_de_caminho` (nunca a pasta da casca nem
  `notebook-ink`), mas devolve só `{command, environment}`, como o `mesaMcpConfig`
  fiel. `mesa-mcp.mjs`/`mesa-guias.mjs` não leem `cwd` (grep sem `cwd`), então o
  servidor MCP do porte não precisa da pasta para funcionar; a pasta segue no
  `location[directory]` do GET/PUT/DELETE.
- **`tests/casca-mcp-tinta-pasta-fiel.test.mjs`:** o fake de `casca_mesa_registro`
  devolve registro sem `cwd`; os testes de PUT conferem o JSON exato do config fiel
  (campos, ordem, valores, sem `cwd`) na primeira conversa, na segunda e no lateral;
  fake ganhou `postSessaoDaTintaIdInvalido`; novo teste de `/ler-tinta` com POST 2xx
  sem `ses_` válido (500, sem prompt, sem DELETE) e novo teste do contrato
  `sessaoDescartavelDaTinta` (sucesso 2xx com `data.id` ou id cru; `sessionRefused`
  fora de 2xx mesmo com id no corpo; `otherSession` em 2xx sem id ou fora da regex;
  `notSent: true` nos erros; chave decodificada por `parseMessage`).
- **`casca.html`:** regerado só pelo gerador, 2 passagens (ver gates).

## 3. Vermelho → verde (saídas reais)

- **Vermelho (produto do base `8082aca0` + testes finais):**
  `node --test tests/casca-mcp-tinta-pasta-fiel.test.mjs` →
  `ℹ tests 10, pass 4, fail 6, cancelled 0, skipped 0`
  (`capturas-mcp-config-fiel/vermelho-casca-mcp-tinta-pasta-fiel.txt`). Primeiras
  falhas: `PUT do MCP mesa com location[directory] = pasta da conversa` (o shim do
  base ainda exigia `registro.cwd`, e o fake já devolve o registro fiel sem `cwd`),
  `segunda conversa registrou o MCP na pasta2`, `lateral registrou o MCP na própria
  pasta ...`, `o shim valida a criação da sessão descartável como o admitSession
  fiel` (função ainda ausente), e os dois testes de nota de MCP dependiam do
  registro.
- **Verde:** `ℹ tests 10, pass 10, fail 0, cancelled 0, skipped 0` (3,8 s;
  `capturas-mcp-config-fiel/verde-casca-mcp-tinta-pasta-fiel.txt`), com o config
  exato `{"type":"local","command":[...],"environment":{...},"enabled":true,"codemode":false}`
  sem `cwd`, e o POST recusado/sem `ses_` virando `err.opencode.sessionRefused` /
  `err.opencode.otherSession` codificados com `notSent: true`.

## 4. Gates

- Testes da fatia: `ℹ tests 10, pass 10, fail 0`
  (`capturas-mcp-config-fiel/verde-casca-mcp-tinta-pasta-fiel.txt`).
- `npm test` inteiro em bash: `ℹ tests 1019, suites 9, pass 1016, fail 0,
  cancelled 0, skipped 3` (duração 142,0 s;
  `capturas-mcp-config-fiel/npm-test-full.txt`). +2 testes em relação ao base 1017;
  os 3 skipped são os mesmos do base.
- `npm run check`: `check: sintaxe ok em 394 arquivos.`
  (`capturas-mcp-config-fiel/check.txt`).
- `npm run verify:fidelidade`: `verify:fidelidade: ok — 673 arquivos conferem com
  desk/src v1.5.3 (nenhum byte divergiu).` (`capturas-mcp-config-fiel/fidelidade.txt`).
- Rust pela trava (`CARGO_HOME=/Volumes/Hd 1tb/summa-slices/cargo-home`,
  `CARGO_TARGET_DIR=$HOME/Library/Caches/summa-nativo/target-tauri`,
  `../comum/pesado.sh cargo test --offline --release --manifest-path
  src-tauri/Cargo.toml --lib`): `test result: ok. 367 passed; 0 failed; 1 ignored;
  0 measured; 0 filtered out; finished in 1.55s`
  (`capturas-mcp-config-fiel/rust-test-lib.txt`).
- Gerador 2×: 1ª passagem trocou o CSP
  `sha256-GVxLTdcGQC4xYkqLd9sX8aBsAYjy0o/1EgeUC29tD3w=` →
  `sha256-MBKyglk3Ychr3lgmx9dPm5HWnKTpr1Y0BcBV3QSS6zc=` (3 ocorrências)
  (`capturas-mcp-config-fiel/gerador-1.txt`); 2ª passagem
  `gerar-shim-casca: shim inalterado (sha256-MBKyglk3Ychr3lgmx9dPm5HWnKTpr1Y0BcBV3QSS6zc=)`
  (`capturas-mcp-config-fiel/gerador-2.txt`); `shasum -a 256 casca.html` =
  `35642a57d7dbc372b43d0044da755ae1b8fe130f89728fa21d10670a7818358d`
  (`capturas-mcp-config-fiel/gerador-sha256.txt`).

## 5. Lacunas

- Sem build, sem abrir app/fiel e sem `opencode serve` real (pedido): a prova é
  Node com o shim real e serve fake; a mudança Rust foi coberta pelos testes da lib.
- O corpo do `config` iguala o `mesaMcpConfig` fiel em campos, ordem e valores fixos
  (`type: 'local'`, `enabled: true`, `codemode: false`, sem `cwd`), mas os valores de
  `command` e `environment` seguem os do porte (`node` + `mesa-mcp.mjs` e
  `SUMMA_MESA_BRIDGE`/pontes do Rust), não o `execPath`/ambiente Electron da fiel;
  o servidor MCP do porte não usa `cwd`.
- O erro codificado da sessão descartável é observável no contrato
  `sessaoDescartavelDaTinta` (testado); via `/ler-tinta` o `ambitus-rotas` engole o
  erro e devolve 500 `A leitura falhou.`, igual à fiel. O log fiel
  `sessão não criada: HTTP ..., id recebido ...` do adaptador não foi portado (fora
  do pedido).
- `node_modules` veio por `rsync -a` de `/Volumes/Hd 1tb/summa-slices/fase-1/summa-nativo/tauri/node_modules/`
  para `summa-nativo/tauri/node_modules/` (ignorado pelo git, fora do commit).
