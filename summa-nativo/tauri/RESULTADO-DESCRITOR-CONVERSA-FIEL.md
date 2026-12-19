# RESULTADO — descritor de conversa como a fiel (descritor-conversa-fiel)

Data: 17/12/2026. Worktree `/Volumes/Hd 1tb/summa-slices/descritor-conversa-fiel`, branch
`t3/descritor-conversa-fiel`, base `t3/mcp-config-fiel` `60c91394`. Lacunas 1, 2 e 5 da
pasta-por-conversa. Nenhuma cópia real do app/fiel nem `opencode serve` real foi aberta;
`~/Developer/summa/desk` só leitura; sem dados reais do Lucas; `casca-real/src`, `estado-shim.mjs`,
`ESTADO.md`, `PARIDADE.md` e `src-tauri/src/cadernos*.rs` não foram tocados. Rust não mudou.

## 1. Mapa fiel × porte (antes da fatia)

### Fiel 1.5.3 (`~/Developer/summa/desk`, só leitura)

- **Formato do descritor nativo** (`src/agents/conversations.cjs:154-176` `validDescriptor`):
  JSON em `runtime/conversations/opencode-<uuid>.json` (ou `claude-<uuid>.json`) com
  `schemaVersion: 1`, `engine`, `id` = UUID local (`record.id`, igual ao nome do arquivo),
  `nativeSessionId` separado (`null` no OpenCode até o servidor cunhar o `ses_`),
  `nativeEstablished`, `courseId`, `started`, `preview`, opcionais `model`, `effort`,
  `messages`, `delivery`, `importedTranscript`, etc.
- **Onde nasce/é gravado** (`conversations.cjs:230-266` `createNativeConversation`): sorteia
  `id = crypto.randomUUID()` (`:240`), grava `nativeSessionId: null` para opencode (`:246`) e
  publica com link exclusivo (tmp + rename/link); não cria pasta. Quem chama: conversa nova do
  tutor (`tutor-engine-host.cjs:144`), Livre (`free-session-host.cjs:58`), lateral
  (`sidechat-manager.cjs:451`), retomada/recovery e livros/pacotes.
- **Leitura/escrita** (`conversations.cjs:177-215` `readNativeConversation` valida schema e
  devolve o record; `updateNativeConversation` mescla campos permitidos; `nativeSessionId` é
  imutável depois do primeiro `ses_`, `src/agents/native-identity.cjs`).
- **Retomada principal** (`tutor-engine-host.cjs:226-246` `prepareNative`): lê o descritor,
  confere a matéria e em `:230` faz `mkdirSync(path.join(runtime,'opencode-workspaces',record.id))`;
  `opencode-tutor-host.cjs:133-152` passa `sessionId: record.nativeSessionId` ao adaptador
  (`:145`) e grava o `ses_` devolvido pelo servidor com `updateNativeConversation(..., {nativeSessionId})`
  (`:152`). O `POST /api/session` novo não leva `id` (`opencode-adapter.cjs:204-206`); a retomada
  manda `id: sessionId` depois do GET (`admitSession`, `:191-209`).
- **Lateral** (`sidechat-manager.cjs:434-455` `newDescriptor`): descritor lateral tem
  `id: sc-<uuid>` (`:435`) e `nativePath` apontando para um descritor nativo próprio criado por
  `createNativeConversation` (`:451`). `sidechat-engine.cjs:84-96` lê o descritor nativo e chama
  `connectSide`; `opencode-tutor-host.cjs:178-198` usa `prepareOpenCodeSide` →
  `tutor-engine-host.cjs:249-253` `prepareSide`: pasta `opencode-workspaces/<record.id>` (`:251`),
  `sessionId: record.nativeSessionId` e `onSessionId` grava no descritor nativo (`:197`).
- **Legado**: descritores opencode da 1.5.3 já têm o mesmo schema (`id` UUID + `nativeSessionId`);
  retomada usa `record.id` para a pasta e `record.nativeSessionId` para readmitir o `ses_`.

### Porte antes desta fatia

- **`tutor-sessoes.json`** (loja do tutor; `apoio-shim.mjs:463-475` `lerLojaSessoes`,
  `:481` gravar): cada entrada era o “descritor” do porte, mas com `id` = `ses_...`/`ses_local_N`
  (id do servidor/fake) e um `registroId` UUID extra só para a pasta
  (`apoio-shim.mjs:519-543` `novaDescricao`, `:535` `crypto.randomUUID()`); `path` era
  `tutor/<id do servidor>`; entradas antigas sem `registroId` usavam o próprio `id` como pasta
  (`pastaDaConversa`, `:377-385`). `sessaoCorrenteCompleta` (`:545-568`), `prompt` (`:715`),
  `newSession` (`:850-905`), `openSession` (`:908-936`), `exportChat` (`:942-975`), `compact`,
  `retryLastTurn` e `abort`/`respond` falavam com o servidor pelo `descricao.id`.
- **Shim (`shim-boot.mjs`)**: `sessaoAtualVar.id` era o id do servidor
  (`:661-667`, `:679` `trocarSessaoAtual`, `:754` permissão recusada, `:1007` lateral,
  `:4353-4398` `settings`/`/model`, `:4684` `instrucoesFatos`); a retomada legada adotava
  `id = ses_` ou `ses_local_N` e guardava `registroId` do descritor nativo
  (`:5053-5123` `adotarConversaLegadaOpencode`), `garantirSessaoLegadaNoServidor` (`:5138-5155`)
  usava `pastaDaConversa(invoke, entrada)`, `abrirLegado` (`:5208-5260`) e `mesclarCargaRetomada`
  (`:5168`) procuravam a entrada por `s.id === ses`.
- **Lateral (`sidechat-shim.mjs`)**: descritor lateral `id: sc-<uuid>` (`:902`) com
  `serverId` (`ses_side_N`) para o servidor; lateral novo usava o próprio `sc-<uuid>` como pasta
  (`:527`), e o adotado guardava `registroId` do nativo (`:310-313`). `garantirCanal`
  (`:534-583`), `enviarInterno` (`:792-806`), `sidechatAbort`, `sidechatRespond`,
  `rotaSseQuadro` usavam `descriptor.serverId`.
- **Leitor legado (`leitor-host.mjs:286-292`)**: devolvia `registroId` do descritor nativo do
  lateral; `id` e `nativeSessionId` já vinham do descritor fiel.
- **Rust (`src-tauri/src/tutor.rs:530-548`, `opencode_processo.rs:236-260`)**: só valida um
  segmento seguro e cria `<runtime>/opencode-workspaces/<id>`; aceita UUID sem mudança.

## 2. Estimativa e decisão

Estimativa antes de codar: ~350 linhas de produto escritas à mão fora de testes (fora o
`casca.html` gerado), cabendo no teto de ~600; a ambiguidade do lateral foi resolvida guardando
o descritor lateral como na fiel (`id` `sc-<uuid>` + descritor nativo com `nativeId` UUID e
`nativeSessionId` separado, sem `serverId`/`registroId`). Diff real de produto fora de testes
(`casca-real/` + `scripts/gerar-shim-casca.mjs`, sem contar o gerado `casca.html`):
**351 linhas alteradas** (194 adições + 157 remoções em arquivos existentes, mais 112 linhas do
novo `casca-real/loja-tutor.mjs` = 463 linhas de diff). Caberia; implementado integralmente.

## 3. O que mudou

- **Novo `casca-real/loja-tutor.mjs`**: normaliza a loja do tutor no formato do descritor da
  fiel (`id` UUID, `nativeSessionId` separado, sem `registroId`). Entrada antiga (`id` =
  `ses_`/`ses_local_N`, com ou sem `registroId`) é migrada ao ser lida: usa o `registroId` se
  houver, senão deriva um UUID determinístico do id antigo (idempotente entre leituras);
  `nativeSessionId` recebe o id antigo; `current` acompanha o novo `id`; o `path` antigo
  (`tutor/<ses>`) é preservado para não quebrar pendências, cartões, lateral e índice Livre.
  Leitura pura não escreve no disco; caminhos mutantes (`connect`/`newSession`/`openSession`)
  persistem a migração uma única vez (`lerLojaTutor(invoke, {persistir})`).
- **`apoio-shim.mjs`**: `novaDescricao` cunha `id = crypto.randomUUID()` e grava o `ses_` do
  servidor (ou `ses_local_N` no fake) em `nativeSessionId`; `path = tutor/<id UUID>`; POST novo
  continua sem `id` (servidor cunha o `ses_`); retomada/POST idempotente, histórico, prompt,
  compactação, retry, export e `abort`/`respond` usam `nativeSessionId`; `pastaDaConversa` usa
  o `id` do descritor (UUID); `descritorPublico` leva `nativeSessionId` para a sessão corrente.
- **`shim-boot.mjs`**: `idServidorSessaoAtual()` resolve o `ses_` corrente (inclusive Livre,
  pelo caminho); `settings`, `/model`, permissão recusada, `instrucoesFatos` e lateral usam
  `nativeSessionId`; adoção legada usa `id` = UUID do descritor (`dados.id`) e
  `nativeSessionId` = `ses_` (ou `ses_local_N` cunhado), `path = tutor/<UUID>`, sem
  `registroId`; `garantirSessaoLegadaNoServidor` cria a pasta pelo UUID e readmite o `ses_`;
  `abrirLegado`/`mesclarCargaRetomada`/biblioteca procuram por `nativeSessionId`/`id` e mantêm
  o arquivo legado intacto; `lerLojaTutorRetomada`/`gravarLojaTutorRetomada` usam o normalizador.
- **`sidechat-shim.mjs`**: descritor lateral mantém `id: sc-<uuid>` (como o descritor lateral
  da fiel) e ganha descritor nativo com `nativeId` UUID (pasta da conversa) e
  `nativeSessionId` (antes `serverId`); `serverId` e `registroId` apagados; lateral antigo
  migra em memória (persiste no próximo save); adotado da 1.5.3 usa `nativeId` do descritor
  nativo e `nativeSessionId` do `ses_`; todas as chamadas ao servidor e o SSE usam
  `nativeSessionId`.
- **`leitor-host.mjs`**: `retomadaLegada` do lateral expõe `nativeId` em vez de `registroId`.
- **Gerador**: `scripts/gerar-shim-casca.mjs` embute `loja-tutor.mjs` e remove o novo import;
  `casca.html` regenerado (1ª passagem troca CSP `sha256-MBKyglk3…` → `sha256-0KoC8HnU…`, 3
  ocorrências; 2ª `shim inalterado (sha256-0KoC8HnUvxd5EY7SlB2q3zz2Ya6yWrnGQWic5IZWDHg=)`,
  `shasum -a 256 casca.html` = `d2414afba2d82a7060fcad7532d03da11110c09ef4b59812b5fc36bfcb4be083`).
- **Rust**: intocado (o comando `casca_tutor_pasta_conversa` já aceita UUID).

## 4. Migração e preservação da conversa

- Entrada antiga do porte sem `nativeSessionId`: `id` vira UUID (`registroId` se existia, senão
  UUID determinístico do id antigo), `nativeSessionId` recebe o id antigo (`ses_`/`ses_local_N`),
  `registroId` é removido, `current` é remapeado e o `path` antigo é preservado; a sessão é
  readmitida no servidor pelo `nativeSessionId` e o turno segue indo ao mesmo `ses_`.
- Descritor lateral antigo: `serverId` → `nativeSessionId`, `nativeId` UUID (do `registroId`
  se havia, senão determinístico do `sc-`), sem `serverId`/`registroId`; mensagens e vínculo
  com a sessão principal preservados.
- Retomada legada da fiel: descritor legado nunca é escrito; `id` = `record.id` UUID,
  `nativeSessionId` = `ses_` legado, pasta = `opencode-workspaces/<UUID>`, GET/POST idempotente
  pelo `ses_`, mensagens antigas + novas mescladas como antes.

## 5. Vermelho → verde

- **Vermelho** (produto do HEAD `60c91394` restaurado por patch salvo, sem stash; teste novo
  `tests/casca-descritor-conversa-fiel.test.mjs`): `ℹ tests 4, pass 0, fail 4`
  (`capturas-descritor-conversa-fiel/vermelho.txt`). Primeira falha: `o descritor tem id
  próprio (UUID), como o record.id da fiel` (produto antigo só tinha `registroId`).
- **Verde**: `ℹ tests 4, pass 4, fail 0` (`capturas-descritor-conversa-fiel/verde.txt`):
  conversa nova (id UUID, `nativeSessionId` `ses_` separado, pasta UUID, POST sem id, turno no
  `ses_`); lateral novo (`nativeId` UUID, `nativeSessionId` `ses_side_N`, pasta `nativeId`, não
  `sc-`); entrada antiga migra e continua abrindo (idempotente, path preservado, turno no
  `ses_` antigo, lateral antigo abre); retomada legada da fiel inalterada (mesmo `ses_`, pasta
  UUID, arquivo intacto).

## 6. Gates

- `npm test` inteiro em bash: `ℹ tests 1023, suites 9, pass 1020, fail 0, cancelled 0,
  skipped 3` (`capturas-descritor-conversa-fiel/npm-test.txt`).
- `npm run check`: `check: sintaxe ok em 396 arquivos.`
  (`capturas-descritor-conversa-fiel/check.txt`).
- `npm run verify:fidelidade`: `ok — 673 arquivos conferem com desk/src v1.5.3 (nenhum byte
  divergiu).` (`capturas-descritor-conversa-fiel/fidelidade.txt`).
- Gerador 2×: `gerador-1.txt` (CSP trocado, 3 ocorrências), `gerador-2.txt` (`shim inalterado
  (sha256-0KoC8HnUvxd5EY7SlB2q3zz2Ya6yWrnGQWic5IZWDHg=)`), `gerador-sha256.txt` (hash acima).
- Rust: não mudou (nenhum arquivo em `src-tauri/src` alterado).
- Build `.app` pela trava (`CARGO_HOME=/Volumes/Hd 1tb/summa-slices/cargo-home`,
  `CARGO_TARGET_DIR=~/Library/Caches/summa-nativo/target-tauri`,
  `../comum/pesado.sh ./node_modules/.bin/tauri build --config '{"bundle":{"macOS":{"signingIdentity":"Learning Canvas Code Signing"}}}' --bundles app`):
  exit 0, `Summa.app` **25,72 MiB**, assinado com "Learning Canvas Code Signing", prebuild
  registrou `gerar-shim-casca: shim inalterado (sha256-0KoC8HnU…=)`
  (`capturas-descritor-conversa-fiel/build-app.txt`); cópia temporária em `$TMPDIR`, md5 do
  binário `307dea706c9eebe0c9a95e6e516b07d0` (`app-md5.txt`), apagada no fim.
- `npm run test:janela` com `SUMMA_TESTE_BIN` na cópia temporária do `.app` e
  `SUMMA_TESTE_SAIDA` em pasta temporária do SSD interno: **10/10 casos passaram em 45.7 s**
  (`capturas-descritor-conversa-fiel/janela.log`), incluindo `boot-eventos (4.8 s)`,
  `casca-livre (6.1 s) … livre_px media=255 desvio=8` (com caminho nativo
  `tutor/6118a0cd-73ab-40d4-8ca9-5ee7d048d5a2`, UUID do descritor) e `casca-curso (5.5 s)
  linhas casca=152 … desvio=12`. Pastas temporárias do `.app` e da saída apagadas no fim;
  `casca.html` e `casca-real` finais; disco final em `/`: **37 GiB livres**.
- Linha datada (17/12/2026): fatia concluída, gates acima verdes, commit local sem push.

## 7. Lacunas e observações

- `path` de entradas antigas migradas permanece `tutor/<id antigo>` (não `tutor/<UUID>`) para
  não perder pendências/cartões/índice Livre/laterais que referenciam o caminho; conversas novas
  usam `tutor/<UUID>` como a fiel usa o UUID do descritor.
- O lateral guarda o descritor nativo como campos `nativeId` (UUID) e `nativeSessionId` no
  próprio descritor `sc-<uuid>` (não há arquivo `conversations/opencode-<uuid>.json` separado
  no porte); `nativeId` é o nome adotado para o `record.id` do descritor nativo da fiel.
- Leitura pura da loja lateral migra em memória e só persiste no próximo save (para não
  escrever em leitura, como o teste de integridade exige); leitura da loja do tutor idem, e
  `connect`/`newSession`/`openSession` persistem a migração.
- Scripts de prova/captura não foram rodados nem atualizados nesta fatia (fora dos gates);
  fixtures antigas neles continuam aceitas pela migração.
- Sem nova captura da fiel ou do serve real; o `test:janela` segue com serve fake
  (`SUMMA_NATIVO_SEM_REDE=1`).
