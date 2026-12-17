# RESULTADO — pasta de trabalho por conversa no tutor opencode (pasta-por-conversa)

Data: 16/12/2026. Worktree `/Volumes/Hd 1tb/summa-slices/pasta-por-conversa`, branch
`t3/pasta-por-conversa`, base fase-1 `5787f815`. Nenhuma cópia real nem `opencode serve` real
foi usada; `~/.local/share/opencode/auth.json` conferido só por `stat`. `casca-real/src`,
`ESTADO.md` e `PARIDADE.md` não foram tocados; `casca.html` só pelo gerador. **As diferenças
abaixo são medidas e propostas; o aceite é do Duet.**

## 1. Mapa da fiel (1.5.3, `~/Developer/summa/desk`, só leitura)

### Quem cria a pasta da conversa, quando e com qual id

- **Pasta:** `<runtime>/opencode-workspaces/<record.id>` (`runtime` = pasta de runtime do app,
  `config.runtimePath` ou `<Mesa de Estudos>/runtime`). Irmã do `cwd` do dono do `opencode serve`.
- **Conversa principal:** `tutor-engine-host.cjs:226-236` `prepareNative()` lê o descritor da
  conversa (`conversations.readNativeConversation(live.session,{runtime})`, `:227`), confere a
  matéria (`:228`) e em **`:230`** faz
  `const cwd=path.join(runtime,'opencode-workspaces',record.id);fs.mkdirSync(cwd,{recursive:true})`.
  `prepareOpenCode()` (`:241-246`) devolve `{cwd, systemPrompt, record}`; o `connect()` do host
  (`opencode-tutor-host.cjs:133-138`) chama `prepareOpenCode()` a **cada connect** e passa
  `directory: cwd` ao adaptador (`opencode-tutor-host.cjs:147`).
- **Quando:** no **connect/preparo do motor** (abrir a conversa, retomar, trocar de matéria,
  enviar o primeiro turno), não na criação do descritor. `createNativeConversation`
  (`src/agents/conversations.cjs:230-266`) só grava o descritor `conversations/opencode-<uuid>.json`
  com `id = crypto.randomUUID()` (`:240`) e `nativeSessionId: null` para opencode (`:246`); não
  cria pasta. Chamadas: `tutor-engine-host.cjs:144` (`newSessionPath`, conversa nova de matéria),
  `free-session-host.cjs:58` (Livre), `sidechat-manager.cjs:451` (descritor nativo do chat
  lateral), `free-boot-recovery.cjs:26`, `src/livros/tutor-host.cjs:86`,
  `src/study-data/adopt-package.cjs:60` e `package-import.cjs:201`.
- **Retomada:** `resumeSession` (`tutor-engine-host.cjs:149-153`) devolve o mesmo descritor
  nativo; `prepareNative` usa o mesmo `record.id` e `mkdirSync(...,{recursive:true})` é
  idempotente. Conversa legada opencode retomada (`conversations/opencode-<uuid>.json`) tem
  `record.id` = UUID do descritor (igual ao nome do arquivo, validado em
  `conversations.cjs:154-176`), logo a pasta é `opencode-workspaces/<uuid>` — a mesma da fiel.
  Pi/Claude antigos são somente leitura (`tutor-engine-host.cjs:150-152`), não preparam pasta.
- **Sidechat:** `sidechat-manager.cjs:451` cria um descritor **nativo** próprio
  (`conversations/opencode-<outro-uuid>.json`) para o lateral; `sidechat-engine.cjs:88-96` lê
  esse `record` e chama `connect({descriptor, record, id})` → `opencode-tutor-host.cjs:178-179`
  `connectSide` → `prepareOpenCodeSide` → `prepareSide(record,bookId)`
  (`tutor-engine-host.cjs:249-253`): **`:251`**
  `const cwd=path.join(runtime,'opencode-workspaces',record.id);fs.mkdirSync(cwd,{recursive:true})`.
  Ou seja, o id da pasta do lateral é o `record.id` do descritor nativo do lateral (UUID), não o
  `id` `sc-<uuid>` do descritor lateral nem o `ses_`.
- **O que vai dentro:** a pasta nasce **vazia**; é só o diretório de trabalho da sessão (o
  opencode pode gravar nela o que as ferramentas criarem; o app não escreve nada nela).
- **Quando é apagada:** **nunca**. Não há `rm`/`unlink` de `opencode-workspaces/<record.id>` em
  `conversations.cjs`, `sidechat-*.cjs` nem `tutor-engine-host.cjs`; os descritores e as pastas
  ficam no disco.

### O que o `location.directory` muda no opencode

- O adaptador monta o corpo do `POST /api/session` em `src/agents/opencode-adapter.cjs:204`:
  `{...(this.sessionId ? {id: this.sessionId} : {}), title, location: {directory: this.options.directory}, ...(ref ? {model: ref} : {})}`
  e o envia em `:206`. Conversa nova (`nativeSessionId: null`) **não leva `id`** (o servidor cunha
  o `ses_`, `tutor-engine-host.cjs:155` `onSessionId` grava no descritor); retomada com
  `nativeSessionId` manda `id` depois do `GET` da sessão (`admitSession`, `:191-209`).
- O `directory` vira o `location[directory]` da sessão no `opencode serve` (`location()` em
  `opencode-adapter.cjs:129`): é o diretório de trabalho daquela sessão e a chave de pasta do
  servidor. A mesma chave é usada no registro do MCP `mesa` (`PUT/GET /api/experimental/mcp/mesa?location[directory]=…`,
  `opencode-adapter.cjs:250-252`, `opencode-mcp.cjs:91-101`), na lista de comandos (`:437`) e no
  `DELETE /api/session/:id?location[directory]=…` (`:495`). O `cwd` do **processo** servidor
  continua sendo a pasta-mãe `runtime/opencode-workspaces` (`opencode-tutor-host.cjs:114`).
- Prova da fiel: `tests/opencode-ui.mjs:70-72` exige `created.body.id === undefined` e
  `created.body.location.directory.endsWith(path.join('opencode-workspaces', record.id))`;
  `tests/tutor-engine-host.test.mjs:74-77` exige `prepared.cwd === path.join(runtime,
  'opencode-workspaces', prepared.record.id)` e pasta existente.

### Pastas que NÃO são de conversa (para não confundir)

- `runtime/opencode-workspaces` (a mãe): `cwd` do dono do `opencode serve`
  (`opencode-tutor-host.cjs:114`), criada pelo owner (`tests/opencode-serve-owner.test.mjs:102-112`).
  No porte, o Rust já faz o mesmo: `opencode_processo.rs:252-254` cria
  `<runtime>/opencode-workspaces` e roda o serve com `current_dir` nela.
- `runtime/opencode-workspaces/notebook-ink`: workspace **compartilhado** da leitura de tinta
  (`ambitus-bridge-wiring.cjs:150` `inkTmpDir()`, `opencode-tutor-host.cjs:234` `inkBridge({cwd})`,
  `src/agents/notebook-ink-bridge.cjs:115-120` `directory: cwd`), apagado uma vez pela limpeza de
  restos (`notebook-leftovers.cjs:28,156-160`; testes em `tests/notebook-leftovers.test.mjs:52-72,161,178`).
  Não é pasta por conversa.

## 2. Porte 1:1 — o que mudou

- **Registro da conversa com id próprio (`registroId`):** na fiel o `record.id` é um UUID local
  anterior ao POST (o `ses_` é cunhado depois). No porte a entrada de `tutor-sessoes.json` não
  tinha id local (o `id` é o `ses_`/`ses_local_N`). `novaDescricao`
  (`casca-real/apoio-shim.mjs:506-525`) agora cunha `registroId = crypto.randomUUID()` e grava na
  entrada; entradas antigas da loja sem o campo usam o próprio `id` como chave
  (`pastaDaConversa`, `apoio-shim.mjs:365-385`).
- **Comando Rust novo `casca_tutor_pasta_conversa(id)`** (`src-tauri/src/tutor.rs:530-548`,
  registrado em `src-tauri/src/lib.rs:1858`): valida o id como um único segmento seguro (letras,
  dígitos, `-`, `_`, `.`; até 100; sem `..`; recusa o nome reservado `notebook-ink`) em
  `opencode_processo.rs:236-260` `pasta_conversa()`, calcula o runtime pela mesma
  `raiz_runtime` do serve (`opencode_processo.rs:14-19`, agora `pub(crate)`) e faz
  `create_dir_all` em `<runtime>/opencode-workspaces/<id>`, devolvendo o caminho absoluto.
  Idempotente e nunca apaga (a fiel também não apaga).
- **Criação nos mesmos momentos:** `pastaDaConversa(invoke, descricao)` é chamada antes de cada
  `POST /api/session` do tutor principal (`apoio-shim.mjs:516` conversa nova real; `:541` sessão
  corrente/connect; `:863` newSession fake; `:901` openSession; `:936` exportChat), do legado
  (`shim-boot.mjs:5115` `garantirSessaoLegadaNoServidor`, antes do GET/POST, como o
  `prepareNative` antes do `admitSession`) e do lateral (`sidechat-shim.mjs:535` `garantirCanal`).
- **`location.directory` em todos os POSTs do tutor:** substitui `deps.dirCasca()` (a pasta da
  casca) pela pasta da conversa; `dirCasca` deixou de ser dependência de `criarMetodosTutor` e
  `criarLateral` (só ficou na JSDoc removida). Os POSTs idempotentes com `id` também passaram a
  mandar `title: "Summa"`, como o `admitSession` fiel (`opencode-adapter.cjs:204`).
- **Retomada de conversa legada opencode:** `leitor-host.mjs:225-229` devolve `id` (o `record.id`
  UUID do descritor legado) e `shim-boot.mjs:5053-5075` grava `registroId` na entrada adotada
  (`...`), então a pasta é `opencode-workspaces/<uuid>` — o mesmo `record.id` da fiel, não o
  `ses_` nem o token `legado:...`. Pi/Claude legados (somente leitura) não chamam
  `garantirSessaoLegadaNoServidor` e não criam pasta nem POST.
- **Sidechat:** lateral novo usa `registroId || id` = `sc-<uuid>` do próprio descritor
  (`sidechat-shim.mjs:535`); lateral legado adotado ganha `registroId` do descritor nativo
  (`leitor-host.mjs:290`, `sidechat-shim.mjs:309-312`) e usa `opencode-workspaces/<uuid nativo>`
  — o `record.id` da fiel. O `POST /api/session` do lateral manda
  `{id: serverId, title: "Summa", location: {directory: <pasta do lateral>}}`.
- **Intocados:** `shim-boot.mjs:1278` (tinta/Ambitus, workspace compartilhado — no porte ainda
  usa a pasta da casca, fora do pedido; ver lacunas), `:2630` e `:4341` (POSTs sem `location`
  do tutor fake/B.7 e do settings fake).

### Corpo do `POST /api/session` — fiel × porte

| Lado | Corpo (chaves e valores; caminho normalizado) | Fonte |
|---|---|---|
| Fiel 1.5.3 | `{"title":"Summa","location":{"directory":"<BASE>/runtime153/opencode-workspaces/e7972879-610a-4ddf-b122-45dc3520cd4d"}}` (sem `id`; `directory` = `opencode-workspaces/<record.id>`) | `capturas-pasta-por-conversa/post-session-fiel.json` (de `capturas-opencode-catalogo/rodada3/fiel-rotulos-completo.json`, `fakeLog`) |
| Porte depois | `{"title":"Summa","location":{"directory":"<DIR>/runtime/opencode-workspaces/f7cd0fdd-fb39-4e4a-8271-73c77982ae44"}}` (sem `id`; pasta vazia criada antes; `registroId` = UUID local) | `capturas-pasta-por-conversa/post-session-porte.json` (shim real, invoke fake, `tutorReal=true`, sem rede) |
| Porte antes | `{"title":"Summa","location":{"directory":"/tmp/casca-teste-tutor-real"}}` (pasta da casca) | `capturas-opencode-catalogo/rodada4/post-session-comparacao.json` |

`capturas-pasta-por-conversa/post-session-comparacao.json`: mesmas chaves (`location`, `title`),
mesmo `title`, mesma estrutura de `location.directory` (`<runtime>/opencode-workspaces/<id do
registro>`); a diferença que sobra é o nome do id (UUID do registro da loja do porte), que é
local e estável como o `record.id` fiel. Na retomada o porte manda
`{"id":"<ses>","title":"Summa","location":{"directory":"<runtime>/opencode-workspaces/<registroId>"}}`
(com `id`, como o `admitSession` fiel quando `sessionId` existe).

## 3. Vermelho → verde

- **Vermelho (produto do HEAD `5787f815` + testes novos; sem stash, produto revertido com
  `git checkout --` e restaurado das cópias):**
  `node --test tests/casca-pasta-por-conversa.test.mjs` → `ℹ tests 6, pass 0, fail 6`
  (`capturas-pasta-por-conversa/vermelho-casca-pasta-por-conversa.txt`). Primeira falha:
  `AssertionError: o registro da conversa tem id próprio (UUID), como o descritor da fiel`
  (o produto antigo não tinha `registroId` nem comando de pasta; os POSTs iam para `dirCasca`).
- **Verde:** `ℹ tests 6, pass 6, fail 0`
  (`capturas-pasta-por-conversa/verde-casca-pasta-por-conversa.txt`), cobrindo: nova conversa
  cria a pasta vazia com o `registroId` e manda esse `location.directory` (corpo exato
  `{title, location}`); duas conversas → duas pastas e dois corpos; retomada (`openSession`)
  usa/recria a pasta da conversa retomada e o connect mantém a mesma pasta; legado opencode usa
  `opencode-workspaces/<UUID do descritor>` (não o `ses_`) e pi legado não cria pasta/POST;
  lateral novo tem pasta `sc-<uuid>` própria e a retomada usa a do registro; lateral legado
  adotado usa `opencode-workspaces/<UUID nativo>` (não o `sc-`).

## 4. Gates

- Testes da fatia: `node --test tests/casca-pasta-por-conversa.test.mjs` → `ℹ tests 6, pass 6, fail 0`.
- `casca-tutor`: `ℹ tests 24, pass 24, fail 0` (`capturas-pasta-por-conversa/verde-casca-tutor.txt`).
- `casca-boot-catalogo`: `ℹ tests 2, pass 2, fail 0`
  (`capturas-pasta-por-conversa/verde-casca-boot-catalogo.txt`).
- `npm test` inteiro em bash: `ℹ tests 1009, suites 9, pass 1006, fail 0, cancelled 0, skipped 3`
  (`capturas-pasta-por-conversa/npm-test-resumo.txt`). Os harnesses de teste com `invoke` fake
  ganharam o handler de `casca_tutor_pasta_conversa` (16 arquivos de teste; mecânico, sem
  mudança de asserção).
- `npm run check`: `check: sintaxe ok em 392 arquivos.`
  (`capturas-pasta-por-conversa/check.txt`).
- `npm run verify:fidelidade`: `ok — 673 arquivos conferem com desk/src v1.5.3 (nenhum byte
  divergiu).` (`capturas-pasta-por-conversa/fidelidade.txt`).
- Rust pela trava (`CARGO_HOME=/Volumes/Hd 1tb/summa-slices/cargo-home`,
  `CARGO_TARGET_DIR=~/Library/Caches/summa-nativo/target-tauri`,
  `../comum/pesado.sh cargo test --offline --release --manifest-path src-tauri/Cargo.toml --lib pasta_da_conversa`):
  `test result: ok. 3 passed; 0 failed; 0 ignored; 356 filtered out`
  (`capturas-pasta-por-conversa/rust-test-pasta.txt`) — `pasta_da_conversa_fica_sob_opencode_workspaces_e_recusa_id_inseguro`,
  `pasta_da_conversa_cria_uma_pasta_por_registro_no_runtime_do_diretorio` (pasta vazia,
  idempotente, duas irmãs, recusa `notebook-ink`) e
  `pasta_da_conversa_segue_o_runtime_path_do_config`.
- Gerador: 1ª passagem trocou o CSP (`sha256-dh6RCtg…` → `sha256-n9L0LIcjNQVTQEfpFuplwox5WJvCtuIH71MnziILmFA=`,
  3 ocorrências); 2ª e 3ª passagens `gerar-shim-casca: shim inalterado
  (sha256-n9L0LIcjNQVTQEfpFuplwox5WJvCtuIH71MnziILmFA=)` (`gerador-1/2/3.txt`); `shasum -a 256
  casca.html` = `4da63e79723904eda487b624316c1248f0d18a3e0fb98688b64de503278eb797`
  (`gerador-sha256.txt`).
- Build `.app` pela trava (`CARGO_HOME=/Volumes/Hd 1tb/summa-slices/cargo-home`,
  `CARGO_TARGET_DIR=~/Library/Caches/summa-nativo/target-tauri`,
  `../comum/pesado.sh ./node_modules/.bin/tauri build --config '{"bundle":{"macOS":{"signingIdentity":"Learning Canvas Code Signing"}}}' --bundles app`):
  exit 0, `Summa.app` **25,71 MiB**, assinado com a identidade "Learning Canvas Code Signing",
  cópia em `/tmp/pasta-por-conversa-app/Summa.app`, md5 do binário
  `0545dc4c4c5176d090091df15c29eede` (`build-app.txt`, `app-md5.txt`); prebuild registrou
  `gerar-shim-casca: shim inalterado (sha256-n9L0LIcj…=)`.
- `npm run test:janela` **10/10** com essa cópia
  (`SUMMA_TESTE_BIN=/tmp/pasta-por-conversa-app/Summa.app/Contents/MacOS/summa-nativo-tauri
  SUMMA_TESTE_SAIDA=/tmp/pasta-por-conversa-janela-saida npm run test:janela`):
  `10/10 casos passaram em 45.9 s` (`capturas-pasta-por-conversa/janela-10casos-final.log`,
  fotos em `capturas-pasta-por-conversa/janela-saida/`), incluindo `boot-eventos (5.4 s)
  pintura→página 115 ms`, `casca-livre (6.8 s) … livre_px media=255 desvio=8` (com a pasta
  `opencode-workspaces/<registroId>` criada no boot Livre: `tutor-sessoes.json` com
  `registroId`) e `casca-curso (5.5 s) linhas casca=150 … desvio=13`. A 1ª rodada com o
  `SUMMA_TESTE_SAIDA` padrão (`testes-janela/saida` no Hd externo, sob builds de outras fatias)
  deu **8/10**: `boot-eventos` (30,3 s, `eventos=[]`) e `casca-livre` (60,4 s, sem
  `desk.livre.boot`) estouraram por I/O do Hd — o `desk.log` do caso mostra ~1 s por escrita
  síncrona de `registrar_log` no Hd (`janela-hd-contendido-desklog-tempos.txt`), o mesmo efeito
  de volume da rodada 2; com o `SUMMA_TESTE_SAIDA` no SSD interno (variável do próprio harness)
  passou 10/10.

## 5. Isolamento, auth e limpeza

- Nenhum dado real do Lucas foi lido/escrito; `~/.local/share/opencode/auth.json` só por `stat`:
  **2316 bytes, mtime 1789229617** antes e depois (idêntico). Nenhum `opencode serve` real
  iniciado pela fatia; os testes usam serve fake/invoke fake.
- Processos da fatia: nenhum `summa-nativo-tauri`/`fake-opencode` desta fatia vivo no `ps`
  final; o `.app` de teste e as bases temporárias ficaram em `/tmp` (fora da worktree; cópia do
  `.app` em `/tmp/pasta-por-conversa-app`). `testes-janela/saida` é ignorado pelo git. Disco
  final em `/`: **45.558.616 KiB livres** (≥ 15 GB / 14.648.438 KiB). Árvore limpa após o
  commit local (sem push).

## 6. Lacunas e propostas (não decido aceite)

1. **Nome do id da pasta não é idêntico ao da fiel para conversas novas do porte:** a fiel usa o
   UUID do descritor (`record.id`) e guarda o `ses_` à parte (`nativeSessionId`); o porte mantém
   o `id` da loja como `ses_...`/`ses_local_N` e acrescenta `registroId` (UUID) para a pasta.
   Estrutura e momento são os mesmos (`<runtime>/opencode-workspaces/<id local>`), mas o porte
   não tem descritor de conversa nativo separado. Para conversa legada e lateral legado adotados
   o id é literalmente o `record.id` da fiel (UUID do descritor legado/nativo).
2. **Lateral novo usa `sc-<uuid>`** como id da pasta (o descritor nativo separado da fiel não
   existe no porte); o lateral legado adotado usa o UUID nativo da fiel. Proposta: se o Duet
   quiser paridade literal também no lateral novo, criar um `registroId` próprio para ele (o
   `sc-` já é único e estável).
3. **MCP `mesa` no porte continua registrado na pasta da casca** (`casca_mesa_registro` devolve
   `cwd: dir`, `mesa.rs:390`; `registrarMcpMesa`, `apoio-shim.mjs:594-618`), enquanto a fiel
   registra com `location[directory]` = pasta da conversa (`opencode-adapter.cjs:129,250-252`).
   Não foi mudado nesta fatia (o pedido é o `POST /api/session`); fica como proposta de
   alinhamento seguinte (o comando Rust teria de receber a pasta da conversa e o cache
   `mcpRegistradoNaGeracao` passaria a ser por pasta).
4. **Tinta/Ambitus (`shim-boot.mjs:1278`) ainda manda `location.directory` = pasta da casca**,
   não `runtime/opencode-workspaces/notebook-ink` como a fiel (`ambitus-bridge-wiring.cjs:150`).
   É workspace compartilhado, não pasta por conversa; fora do escopo, registrado para não
   confundir.
5. **Entradas antigas de `tutor-sessoes.json` sem `registroId`** usam `id` como nome da pasta
   (determinístico e único); não são reescritas no disco. Conversas já abertas por versões
   anteriores do porte ganham a pasta no próximo connect/retomada.
6. **Sem nova captura da fiel ou do serve real nesta fatia:** o corpo fiel comparado é o da
   captura da rodada 3 (`fiel-rotulos-completo.json`, Electron 1.5.3 isolado com o fake da
   própria 1.5.3); o porte foi medido no shim real com invoke fake e `tutorReal=true`; o
   `test:janela` segue com serve fake (`SUMMA_NATIVO_SEM_REDE=1`).
