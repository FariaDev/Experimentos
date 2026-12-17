# RESULTADO — MCP `mesa` e tinta nas pastas da fiel (mcp-tinta-pasta-fiel)

Data: 17/12/2026. Worktree `/Volumes/Hd 1tb/summa-slices/mcp-tinta-pasta-fiel`, branch
`t3/mcp-tinta-pasta-fiel`, base `t3/pasta-por-conversa` `2f0143b2`. Nenhuma cópia real nem
`opencode serve` real foi usada; `~/.local/share/opencode/auth.json` conferido só por `stat`:
**2316 bytes, mtime 1789229617** (idêntico antes/depois). `casca-real/src`, `ESTADO.md` e
`PARIDADE.md` não foram tocados; `casca.html` só pelo gerador (2×). **As diferenças abaixo
são medidas e propostas; o aceite é do Duet.**

## 1. Mapa da fiel (1.5.3, `~/Developer/summa/desk`, só leitura)

### MCP `mesa`: quando e por conversa, não uma vez por processo

- **Por conversa, no connect/preparo:** `opencode-tutor-host.cjs:133-157` (`connect`) lê a
  pasta da conversa (`prepareOpenCode`, `:138`) e cria um `OpenCodeAdapter` com
  `directory: cwd` (`:147`) e `mcpConfig` (`:153`); o lateral faz o mesmo em
  `connectSide` (`:178-199`, `directory: cwd` em `:194`, `mcpConfig` em `:198`).
- **Antes do `POST /api/session`:** `opencode-adapter.cjs:171-184` (`openSession`) dispara
  `const mcp = this.registerMcp()` em `:175` e espera `await mcp` em `:180` **antes** de
  `admitSession` (`:181`), que manda `POST /api/session` com
  `location: {directory: this.options.directory}` (`:204-206`). `registerMcp`
  (`:246-262`) chama `registerMesaMcp` com `location: () => this.location()`, e
  `location()` é `{'location[directory]': this.options.directory}` (`:129`).
- **Registro e consulta HTTP:** `opencode-mcp.cjs:27-36` (`mesaMcpStatus`) faz
  `GET /api/mcp` com `query: location()`; `:49-62` (`waitMesaMcp`) espera
  `connected`/`ready`, com 250 ms de folga depois de conectado (`:55`), e para em
  `failed`/`error`/timeout; `:91-101` (`registerMesaMcp`) faz
  `PUT /api/experimental/mcp/mesa` com `query: location()` e `body: {config}` (o
  `replace` faz `DELETE` antes, `:93`). O `config` é o `mesaMcpConfig`
  (`opencode-tutor-host.cjs:41-61`): `type: 'local'`, `command`, `environment`, `enabled:
  true`, `codemode: false`, **sem `cwd`** (o `cwd` do processo MCP não é fixado pela pasta
  da casca; a chave da sessão é `location[directory]`).
- **Antes de cada envio:** `opencode-adapter.cjs:391` (`deliverPrompt`) e `:411`
  (`deliverCommand`) chamam `ensureMesaMcp`; `opencode-mcp-recovery.cjs:25-37` faz um
  `GET /api/mcp` com o location da conversa (`:27`); se `connected`/`ready` retorna
  (`:28-32`), senão loga e chama `registerMcp({replace: true})` (`:34-37`), que faz
  `DELETE` + `PUT` na mesma pasta.
- **Conclusão:** o registro é **por conversa/pasta** (cada adaptador/conversa registra ao
  abrir/retomar/religar e o lateral idem), não uma vez por processo; a consulta é por
  pasta antes de cada envio, com religação em `failed`/`error`/sem resposta. A pasta é
  `runtime/opencode-workspaces/<record.id>` (`tutor-engine-host.cjs:226-237` principal,
  `:249-253` lateral).
- **Tinta (sem MCP):** `ambitus-bridge-wiring.cjs:149-158` (`inkTmpDir`) usa
  `path.join(runtime, 'opencode-workspaces', 'notebook-ink')` e `mkdirSync` recursivo;
  `:157` chama `inkBridge({cwd: inkTmpDir(), selection})`; `opencode-tutor-host.cjs:234-235`
  repassa `cwd` ao `createOpenCodeInkBridge`; `notebook-ink-bridge.cjs:115-129` monta o
  adaptador com `directory: cwd` (`:120`), `deleteSessionOnStop: true` (`:127`) e
  `mcpConfig: () => null` (`:129`).
- **Limpeza de sobras no boot:** `main.cjs:75-76` (`runtime` = `LEARNING_DESK_RUNTIME` ou
  `runtime` da config) e `:158-165`: `app.whenReady()` agenda
  `setImmediate(() => cleanNotebookLeftovers({fs, runtimeDir: runtime, pluginDirs:
  TEST_MODE ? [] : xournalPluginDirs(), log: line => appendLog('limpeza', line)}))`.
  `notebook-leftovers.cjs:20-29` define `MesaPagina`, `.mesa-instalado.json`,
  `.limpeza-cadernos-feita`, `.mesa-instalacao` e `RUNTIME_LEFTOVERS` (`notebook-ink`,
  `ink-convert-bridge.json`, `opencode-workspaces/notebook-ink`); `:125-139`
  (`removeRuntimeLeftover`) mantém symlink e caminho com symlink; `:141-153`
  (`cleanPlugin`) só apaga `MesaPagina` com manifesto válido/hashes/nenhum extra;
  `:164-211` (`cleanNotebookLeftovers`) roda uma vez pelo marcador, apaga as sobras do
  runtime, os plugins e `.mesa-instalacao`, grava o marcador `ok\n` (0600) mesmo com falha
  parcial e loga sem caminho pessoal; `:221-226` (`xournalPluginDirs`) resolve por SO.

## 2. Porte 1:1 — o que mudou

### MCP `mesa` na pasta da conversa

- **Novo módulo do shim `casca-real/tutor-mcp-shim.mjs`** (embutido pelo gerador em
  `scripts/gerar-shim-casca.mjs:31,107`): `statusMcpMesaNaPasta` (`:37`) faz
  `GET /api/mcp?location[directory]=<pasta>`; `esperarMcpMesaNaPasta` (`:49`) espera
  `connected`/`ready` com a folga de 250 ms (`:55`) e para em `failed`/`error`/timeout;
  `registrarMcpMesaNaPasta` (`:73`) chama o Rust com `{pasta}`, faz `DELETE` quando
  `replace`, `PUT /api/experimental/mcp/mesa?location[directory]=<pasta>` com
  `config` incluindo `cwd: registro.cwd` (que o Rust devolve = pasta da conversa),
  `enabled: true` e `codemode: false` (`:88`), e confere o `GET`; `garantirMcpMesaNaPasta`
  (`:114`) faz o `GET` de conferência antes do envio e religa com `replace: true`.
  Falha de MCP só loga (`registrarReal`/`registrarChamada`) e nunca derruba a conversa.
- **Rust:** `src-tauri/src/mesa.rs:338-348` agora recebe `pasta: String`; valida com
  `opencode_processo::pasta_conversa_de_caminho` (`src-tauri/src/opencode_processo.rs:266-278`)
  que a pasta é filha direta de `<runtime>/opencode-workspaces` com id seguro (nunca a
  pasta da casca nem `notebook-ink`); `src-tauri/src/mesa.rs:398` devolve `cwd` =
  pasta da conversa (não mais `dir` da casca). A ponte/script/guias continuam na pasta da
  casca; só o `cwd`/location do MCP vai para a pasta da conversa.
- **Chamadas (toda conversa):** principal nova (`apoio-shim.mjs:529-530` antes do POST de
  `novaDescricao`; `:855-856` no caminho fake de `newSession`), connect/retomada
  (`:543-562` `sessaoCorrenteCompleta`, com `:623` `connect` forçando o registro e
  `:556-557` registrando por pasta/geração quando o servidor mudou), `openSession`
  (`:895-896`), retomada legada (`shim-boot.mjs:5127` antes do GET/POST), e o envio
  principal (`:683-697`) e `retryLastTurn` (`:1054-1079`) conferem com
  `garantirMcpNaPasta` (GET; religa com DELETE+PUT se caiu). O lateral registra em
  `sidechat-shim.mjs:527-528` antes do admit/POST (inclusive legado adotado, antes do GET
  de sessão) e confere antes do envio em `:764-765`. O cache
  `mcpRegistradoPorPasta` (`apoio-shim.mjs:441-451`) é por pasta + geração do servidor
  (não global por processo), espelhando o registro por conversa da fiel.
- **Fake:** `testes-fakes/fake-opencode.mjs:1106-1114` passou a filtrar `GET /api/mcp` por
  `location[directory]` (como o servidor real já fazia no `mcpTurn`), devolvendo a lista
  da pasta consultada.

### Tinta/Ambitus em `runtime/opencode-workspaces/notebook-ink`

- **Rust:** `src-tauri/src/tutor.rs:553-562` (`preparar_pasta_tinta`) e `:565-568`
  (`casca_tutor_pasta_tinta`, registrado em `lib.rs:1860`) criam (idempotente) e devolvem
  `<runtime>/opencode-workspaces/notebook-ink`.
- **Shim:** `shim-boot.mjs:1271-1275` (`lerTintaAmbitus`) obtém a pasta pelo comando
  Rust (em vez de `configCasca.dir`), valida o retorno, manda `location: {directory:
  <pasta>}` no `POST /api/session` (`:1282`) e inclui
  `?location[directory]=<pasta>` no `DELETE` da sessão descartável (`:1304`), como o
  `deleteSessionOnStop` fiel; a tinta não registra MCP (`mcpConfig` nulo fiel).

### Limpeza de sobras no boot

- **Rust:** novo `src-tauri/src/cadernos.rs` (com testes em `cadernos_testes.rs`) é o porte
  de `notebook-leftovers.cjs`: marcador `.limpeza-cadernos-feita`, remoção de
  `runtime/notebook-ink`, `runtime/ink-convert-bridge.json` e
  `runtime/opencode-workspaces/notebook-ink`, `MesaPagina` só com manifesto
  `.mesa-instalado.json` válido + hashes + nenhum arquivo extra, remoção de
  `.mesa-instalacao` irmã, nunca segue symlink (`tem_pai_symlink`/`tipo_entrada`), cada
  passo falha sozinho e loga sem HOME, grava o marcador 0600; `xournal_plugin_dirs_de`
  (`:302-325`) resolve `XDG_CONFIG_HOME` absoluto > `LOCALAPPDATA` no Windows >
  `<home>/.config/xournalpp/plugins`. `casca_cadernos_limpar` (`:337-346`, registrado em
  `lib.rs:1861`) calcula o runtime igual ao serve, usa as pastas de plugin do ambiente e
  loga em `desk.log` área `limpeza`.
- **Boot do shim:** `shim-boot.mjs:4133-4139` (`desk.init`) dispara
  `casca_cadernos_limpar` sem bloquear o boot e registra `limpezaCadernos` com
  removidos/mantidos; erro é logado como stub, nunca derruba o init.

## 3. Vermelho → verde

- **Vermelho (produto do HEAD `2f0143b2` + teste novo; produto revertido com
  `git checkout --` e restaurado das cópias em `/tmp/mcp-tinta-produto`, sem stash):**
  `node --test tests/casca-mcp-tinta-pasta-fiel.test.mjs` → `ℹ tests 5, pass 0, fail 5`
  (`capturas-mcp-tinta-pasta-fiel/vermelho-casca-mcp-tinta-pasta-fiel.txt`). Primeiras
  falhas: `o boot chama casca_cadernos_limpar uma vez`, `casca_mesa_registro recebeu a
  pasta da conversa ...`, `segunda conversa registrou o MCP na pasta2`, `lateral
  registrou o MCP na própria pasta ...`, `casca_tutor_pasta_tinta chamado ...`.
- **Verde:** `ℹ tests 5, pass 5, fail 0`
  (`capturas-mcp-tinta-pasta-fiel/verde-casca-mcp-tinta-pasta-fiel.txt`), cobrindo: boot
  chama a limpeza; nova conversa registra o MCP com `cwd`/location na pasta da conversa e
  antes do `POST /api/session`; duas conversas → duas pastas, cada uma registra/consulta o
  próprio MCP, retomada registra na pasta retomada e `failed` religa com DELETE+PUT na
  pasta certa; lateral registra e consulta na própria pasta; `/ler-tinta` usa
  `runtime/opencode-workspaces/notebook-ink`, não a casca, e o DELETE leva a mesma pasta
  (e a tinta não registra MCP). O fake do teste guarda o MCP por pasta como o servidor
  real.

## 4. Gates

- Testes da fatia: `node --test tests/casca-mcp-tinta-pasta-fiel.test.mjs` →
  `ℹ tests 5, pass 5, fail 0` (`verde-casca-mcp-tinta-pasta-fiel.txt`).
- `casca-tutor`: `ℹ tests 24, pass 24, fail 0` (`verde-casca-tutor.txt`).
- `casca-pasta-por-conversa`: `ℹ tests 6, pass 6, fail 0`
  (`verde-casca-pasta-por-conversa.txt`).
- `casca-boot-catalogo`: `ℹ tests 2, pass 2, fail 0` (`verde-casca-boot-catalogo.txt`).
- `npm test` inteiro em bash: `ℹ tests 1014, suites 9, pass 1011, fail 0, cancelled 0,
  skipped 3` (`npm-test-full.txt`, duração 177,0 s). Os +5 testes são a fatia nova; os 3
  skipped são os mesmos do base (Linux/binário E2E).
- `npm run check`: `check: sintaxe ok em 394 arquivos.` (`check.txt`, 394 = 392 + 2 módulos
  novos do shim/teste? os dois `.mjs` novos).
- `npm run verify:fidelidade`: `verify:fidelidade: ok — 673 arquivos conferem com desk/src
  v1.5.3 (nenhum byte divergiu).` (`fidelidade.txt`).
- Rust pela trava (`CARGO_HOME=/Volumes/Hd 1tb/summa-slices/cargo-home`,
  `CARGO_TARGET_DIR=$HOME/Library/Caches/summa-nativo/target-tauri`,
  `../comum/pesado.sh cargo test --offline --release --manifest-path
  src-tauri/Cargo.toml --lib cadernos`): `test result: ok. 7 passed; 0 failed; 0 ignored;
  361 filtered out` (`rust-test-cadernos.txt`) — índice/ponte/workspace apagados e marcador,
  marcador impede 2ª execução, plugin modificado/extra/sem manifesto/inválido fica, symlink
  de plugin mantido, staging apagado e symlink de staging mantido, symlink no caminho da
  sobra mantido sem tocar o alvo, pastas de plugins por SO.
- Rust pela trava (`--lib test_tutor`): `test result: ok. 13 passed; 0 failed; 0 ignored;
  355 filtered out` (`rust-test-tutor.txt`) — inclui
  `pasta_da_tinta_cria_o_workspace_compartilhado_sob_opencode_workspaces` e
  `registro_mcp_aceita_so_pasta_de_conversa_sob_o_runtime`.
- Gerador 2×: 1ª passagem trocou o CSP
  `sha256-n9L0LIcjNQVTQEfpFuplwox5WJvCtuIH71MnziILmFA=` →
  `sha256-bdLu4w1fDRJ8/S26y3aIwSjGP9XYd5grtoLuSyEjBwg=` (3 ocorrências); 2ª passagem
  `gerar-shim-casca: shim inalterado (sha256-bdLu4w1fDRJ8/S26y3aIwSjGP9XYd5grtoLuSyEjBwg=)`
  (`gerador-1.txt`/`gerador-2.txt`); `shasum -a 256 casca.html` =
  `ee36e303d280c7be1d60e1a51914e3f325780c2b03dc2ee6aa176b344753a32a` (`gerador-sha256.txt`).
- Build `.app` pela trava (`CARGO_HOME=...`, `CARGO_TARGET_DIR=...`,
  `../comum/pesado.sh ./node_modules/.bin/tauri build --config
  '{"bundle":{"macOS":{"signingIdentity":"Learning Canvas Code Signing"}}}' --bundles app`):
  exit 0, `Summa.app` **25,75 MiB**, assinado com a identidade "Learning Canvas Code
  Signing", cópia em `/tmp/mcp-tinta-app/Summa.app`, md5 do binário
  `6a9fa84b6befd2a86b8b5a1db431b166` (`build-app.txt`, `app-md5.txt`); prebuild registrou
  `gerar-shim-casca: shim inalterado (sha256-bdLu4w1f...=)`.
- `npm run test:janela` **10/10** com essa cópia
  (`SUMMA_TESTE_BIN=/tmp/mcp-tinta-app/Summa.app/Contents/MacOS/summa-nativo-tauri
  SUMMA_TESTE_SAIDA=$TMPDIR/mcp-tinta-janela-saida npm run test:janela`):
  `10/10 casos passaram em 42.7 s` (`janela-10casos.log`, fotos copiadas em
  `capturas-mcp-tinta-pasta-fiel/janela-saida/`), incluindo `boot-eventos (3.2 s)
  pintura→página 100 ms`, `casca-livre (5.8 s) … livre_px media=255 desvio=8` (com
  `desk.livre.boot` e `tutor-sessoes.json` com `registroId`) e `casca-curso (5.5 s)
  linhas casca=152 … desvio=12`. A 1ª rodada completa deu **9/10**: só
  `primeira-pagina` estourou 30 s sem `primeira_pagina_pdf`/retrato (`eventos=[]`,
  `retrato=null`), o caso isolado passou em `0.8 s` e a rodada completa seguinte passou
  10/10; é o mesmo tipo de flake de subida sob I/O do Hd externo (as outras fatias também
  rodaram no mesmo período), registrado aqui sem esconder.

## 5. Isolamento, auth e limpeza

- Nenhum dado real do Lucas foi lido/escrito; `~/.local/share/opencode/auth.json` só por
  `stat`: **2316 bytes, mtime 1789229617** antes e depois. Nenhum `opencode serve` real
  iniciado pela fatia; os testes usam serve fake/invoke fake; o `test:janela` usa
  `SUMMA_NATIVO_SEM_REDE=1` do isolamento comum.
- Processos desta fatia: nenhum `summa-nativo-tauri`/`fake-opencode`/build/teste desta
  worktree vivo no `ps` final; `.app` de teste e saída do `test:janela` ficaram em `/tmp` e
  `$TMPDIR` (fora do Hd). Disco final em `/`: **42.638.420 KiB livres** (≥ 15 GB /
  14.648.438 KiB). Árvore limpa após o commit local (sem push).

## 6. Lacunas e propostas (não decido aceite)

1. **Porte sem `OpenCodeAdapter` no caminho do shim:** o porte mantém o adaptador copiado
   em `casca-real/src/agents/`, mas o tutor do shim fala HTTP direto; o registro por pasta
   foi portado no shim (`tutor-mcp-shim.mjs`) com o mesmo `PUT`/`GET`/`DELETE` + espera +
   folga de 250 ms + `replace` e `codemode: false`. O aviso de MCP indisponível no prompt
   (`mcpUnavailableNote` fiel) não existe no porte (já não existia antes); a falha continua
   só logada, sem derrubar o estudo.
2. **`config.cwd` no MCP do porte:** o `mesaMcpConfig` fiel não manda `cwd` (o OpenCode
   usa o location da pasta); o porte manda `cwd` igual à pasta da conversa (o `mesa.rs:398`
   devolve a pasta validada, não mais a casca) porque o registro do porte já carregava esse
   campo; `location[directory]` é sempre a pasta da conversa. `codemode: false` foi
   acrescentado para bater com o fiel (#70).
3. **Id da sessão descartável da tinta:** o porte segue cunhando
   `notebook-ink-<uuid>` e manda no `POST /api/session`; a fiel deixa o servidor cunhar o
   `ses_` (adapter com `sessionId: ''`). A pasta (`notebook-ink`), o `location.directory`
   do POST/DELETE e a ausência de MCP agora são iguais; o nome do id não foi mudado
   (fora do pedido, comportamento pré-existente).
4. **Limpeza de cadernos em Rust (equivalente ao main.cjs):** a fiel roda no processo
   main Node; o porte roda no Rust no boot do shim. O `TEST_MODE` fiel zera `pluginDirs`;
   no porte os testes usam `HOME`/`XDG_CONFIG_HOME` isolados (o app real mantém as pastas
   de plugin do usuário, como a fiel fora de teste). Código de erro no log é o do SO
   (`erro N`/kind), não a string Node (`ENOENT` etc.); o formato do log e os caminhos
   relativos são os mesmos, sem HOME.
5. **Sem nova captura da fiel ou do serve real:** o mapa fiel é leitura de código 1.5.3; o
   comportamento do porte foi medido com invoke fake e serve fake por pasta (o fake passou
   a filtrar `GET /api/mcp` por `location[directory]`); o `test:janela` segue com serve
   fake e sem rede.
6. **`node_modules` local:** a worktree não nasceu com `node_modules`; para rodar
   testes/build foi copiado o `node_modules` de uma worktree interna do mesmo projeto
   (ignorado pelo git, fora do commit).
