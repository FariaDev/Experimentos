# RESULTADO — lojas de conversa em disco como a fiel (loja-conversas-fiel)

Data: 17/12/2026. Worktree `/Volumes/Hd 1tb/summa-slices/descritor-lateral-fiel`, branch
`t3/loja-conversas-fiel`, base `t3/descritor-lateral-fiel` `e4d5cf0a`. Pedido integral em
`/Volumes/Hd 1tb/summa-slices/orq5/pedido-loja-conversas-fiel.md`. Fiel só leitura em
`~/Developer/summa/desk`; sem dados reais do Lucas; sem abrir app/fiel nem fotografar janela; sem rede real;
sem subagentes, sem stash, sem push, sem trailer. `ESTADO.md`, `PARIDADE.md`, `casca-real/src`,
`casca-real/estado-shim.mjs`, `scripts/semente-estado-travado.mjs`, `scripts/guarda-sementes*` não foram
tocados; `casca.html` só pelo gerador.

## 1. Mapa fiel × porte (arquivo:linha) e estimativa

### 1.1 Loja do chat lateral

| | Fiel 1.5.3 (`~/Developer/summa/desk`) | Porte (base `e4d5cf0a`) |
|---|---|---|
| Caminho | `<runtime>/sidechats/` (`sidechat-store.cjs:81-88` `sidechatsDir`/`descriptorPath`/`indexFile`) | `<dirCasca>/estudo/sidechats.json` (`sidechat-shim.mjs:28` `NOME_LOJA`; `estudo.rs:22-34` `NOMES_ESTUDO`) |
| Arquivos | um descritor por chat `sidechats/sc-<uuid>.json` + índice `sidechats/index.json` (`sidechat-store.cjs:84-88,197-199,113-115`); Pi legado `sidechats/sc-<uuid>.jsonl` | um JSON único `{mapping, descriptors, counter}` (`sidechat-shim.mjs:264-289` `carregarLoja`, `:323-333` `gravarLoja`) |
| Formato do descritor | `sidechat-store.cjs:143-167` `validDescriptor`; `:169-179` `descriptorFromDisk`/`descriptorForDisk` (`claude` no disco ↔ `nativePath` em memória); `writeAtomic` tmp+rename sem newline (`:90-102`); teto 20 MiB (`:179-196` `readDescriptorRaw`); `saveDescriptor` (`:197-199`) | campos do descritor lateral fiel já espelhados por `conversa-lateral.mjs:116-151` (`montarDescritorLateralFiel`, `lateralParaDisco`, `lateralDoDisco`); o descritor nativo do lateral já mora em `<dirCasca>/conversations/opencode-<uuid>.json` (`sidechat-shim.mjs:309,380,1099`; `conversas.rs`) |
| Índice | `sidechats/index.json` = `{version:1,mapping}` (`sidechat-store.cjs:104-115`), chave = `mainSession` do descritor lateral, valor = `sc-<uuid>` | `loja.mapping` dentro de `estudo/sidechats.json` (`sidechat-shim.mjs:280,328`) |
| Quem grava/lê | `sidechat-manager.cjs:128-140` recover; `:142-168` resolve/readDescriptorRaw; `:232-262` routeEvent; `:312-330` storedMessages; `:434-455` `newDescriptor`/saveDescriptor; `:474-492` `open`/readIndex/writeIndex; `:600-655` prompt/recuperação; `src/study-data/search-sources.cjs:176-214` sidechatRecords/nativeSidechatFiles/sidechatMessages | `sidechat-shim.mjs:264-333` carga/gravação; `:335-369` nativoDe/nativoDeCache; `:370-430` gravarNativo/sincronizarNativo; `:431-445` salvarDescritor; `:453-504` adotarLateralLegado; `:683-735` garantirCanal (`loja.counter` p/ `ses_side_N`); `:1054-1125` sidechatOpen; `:1293-1308` rotaSseQuadro; `leitor-host.mjs:91-121` `nativosDeLaterais` (lê `sidechats.json` + varre `sidechats/` legado) |
| Migração/legado | `sidechats/` já existente é a própria loja; `sidechat-store.cjs:143-167` aceita `pi` legado somente leitura; `sidechat-manager.cjs:279-284` `recoverNativeConversation` no nativo | porte antigo: descritor embutido (`nativeId`/`nativeSessionId`/`serverId`/`registroId`/`model`) em `estudo/sidechats.json` migrado em `sidechat-shim.mjs:293-321`; legado fiel em `<dirCasca>/sidechats/` lido por `leitor-host.mjs:274-334` (`casca_legado_*`) e adotado em `sidechat-shim.mjs:453-504`; scripts `scripts/provar-tauri-b11f5.mjs:207,252` e `scripts/provar-tauri-b11f8.mjs:173` leem `estudo/sidechats.json` |

**Estimativa honesta do diff (produto fora de testes) — lateral:** novo `casca-real/loja-lateral.mjs`
(~130 linhas: espelho de `readIndex`/`writeIndex`/`readDescriptorRaw`/`saveDescriptor` + I/O via
`casca_lateral_*` + migração de `estudo/sidechats.json`), mudança em `sidechat-shim.mjs` (~100 linhas:
troca da loja única por arquivo+índice, sem `counter` persistido — derivado dos `ses_side_N` dos nativos),
`leitor-host.mjs` (~15 linhas: `nativosDeLaterais` lê a loja antiga só para migração/exclusão),
novo Rust `src-tauri/src/lateral.rs` (~100 linhas + testes, comandos `casca_lateral_listar/ler/gravar`
e `casca_lateral_antiga_ler/remover`, teto 20 MiB, recusa symlink/escape, atômico) + `lib.rs` (6 linhas)
+ `estudo.rs` (remover `sidechats.json` da lista fechada), `gerar-shim-casca.mjs` (2 linhas; `casca.html`
gerado), scripts de prova (~28 linhas). **Total ~380 linhas de produto fora de testes.**

### 1.2 Loja da conversa principal

| | Fiel 1.5.3 | Porte (base `e4d5cf0a`) |
|---|---|---|
| Caminho/formato | um descritor nativo por conversa em `<runtime>/conversations/opencode-<uuid>.json` (`conversations.cjs:90-100,230-266` `createNativeConversation`), `id` UUID = nome do arquivo, `nativeSessionId` à parte; lista de sessões e sessão corrente no `desk.json` (`course-state-host.cjs:63-80,89-93` `courseSessions`/`persist`, `sessions: [{path,started,preview}]`); retomada lê/atualiza o descritor (`tutor-engine-host.cjs:226-246` `prepareNative`, `opencode-tutor-host.cjs:152` `onSessionId`, `native-persistence.cjs:50-60`) | `estudo/tutor-sessoes.json` (`loja-tutor.mjs:11` `NOME_ARQUIVO`, `:95-112` `lerLojaTutor`; `apoio-shim.mjs:463-489` `lerLojaSessoes`/`gravarLojaSessoes`): `{counter,current,sessions[],selecao,resumos,...}`; entrada tem os campos do descritor (`id` UUID + `nativeSessionId` já normalizados em `loja-tutor.mjs:43-90`) mas **não** é gravada em `conversations/opencode-<uuid>.json`; metadados extras `label`, `path:tutor/<uuid>`, `engine`, `origin`, `model`, `instruida`, `digest`, `legadoRaiz`, `mensagensLegadas`, `importedTranscript` ficam no mesmo JSON |
| Quem grava/lê | `conversations.cjs:177-215` `readNativeConversation`, `:281-380` `updateNativeConversation`, `:383-386` `appendTurnMark`, `:457-477` `recoverNativeConversation`; `conversation-turn.cjs:70-83` `writeJsonAtomic`, `:171-195` `writeTurnMetadata`; `sidechat-store.cjs`/`sidechat-manager.cjs` para o lateral | `loja-tutor.mjs:95-112`; `apoio-shim.mjs:519-543` `novaDescricao`, `:545-568` `sessaoCorrenteCompleta`, `:850-905` `newSession`, `:908-936` `openSession`, `:942-975` `exportChat`; `shim-boot.mjs:655-704` sessão corrente, `:1140-1155` seleção, `:3960-4050` biblioteca, `:4702-4705` instruções, `:4986-5045` boot desligado, `:5047-5134` retomada legada, `:5177-5187` mescla, `:5272` seletor; `biblioteca-shim.mjs:226-282` |
| Turnos/marcas | `nativeTurns` no descritor (`native-turns.cjs:22-44`, `conversations.cjs:168,326,386`; `native-persistence.cjs:42-87`), `turnMarks` no topo (`turn-marks.mts:22-137`, `conversations.cjs:205-207,344-349`), sidecar `<descritor>.turn` (`conversation-turn.cjs:30,85-116,166-200` `writeTurnMetadata`/`turnMetadataPatch`/`pendingMessagesForRecovery`), recuperação leva o sidecar ao descritor (`conversations.cjs:457-477`) | `casca-real/src/agents/*` só existe como cópia do renderer/fidelidade; o shim não usa `native-persistence`/`conversation-turn` na conversa principal. O descritor nativo do lateral (`sidechat-shim.mjs:391-427` `sincronizarNativo`) espelha só `messages`, `preview`, `delivery`, `nativeEstablished`, `model`; `nativeTurns`/`turnMarks`/`.turn` **não são espelhados** em nenhuma loja |

**Estimativa honesta do diff — conversa principal + turnos:** mover a conversa principal para descritores
`conversations/opencode-<uuid>.json` + lista de sessões/`session` em `estado.json` (`courseStates`) exige
reescrever `loja-tutor.mjs` (~150 linhas), `apoio-shim.mjs` (~180 linhas), `shim-boot.mjs` (~250 linhas:
boot, biblioteca, retomada legada, Livre, seletor, sinais), `biblioteca-shim.mjs`/`livre-shim.mjs` (~40),
scripts de prova (~40) = **~660 linhas** só a loja principal; espelhar `nativeTurns`/`turnMarks`/`.turn`
(tanto principal quanto lateral) + `recoverNativeConversation` somaria **~180-220 linhas** (mais Rust se
precisar de comandos de sidecar `.turn`). **Soma total > ~1.100 linhas de produto fora de testes**, acima do
teto de ~600 do pedido.

**Decisão (Passo 1):** a soma passa de ~600; implemento só a **primeira loja (lateral, menor diff)** e paro,
relatando o plano das outras em unidades verificáveis na seção 7.

Linha datada (17/12/2026): mapa e estimativa concluídos; iniciando o vermelho da loja lateral.

## 2. O que mudou no porte (loja lateral)

- **Novo `casca-real/loja-lateral.mjs` (150 linhas):** espelhos puros do store fiel
  (`sidechat-store.cjs:104-115,179-199`): `validarIndiceLateral` (índice ausente/ilegível vira `{}`, só
  `sc-<uuid>`), `lerLojaLateral` (lê `sidechats/index.json` + todos os `sidechats/sc-<uuid>.json` válidos
  via `analisarDescritorLateral`, teto 20 MiB, corrompido pulado, legado bruto de caminho absoluto fica para o
  leitor legado), `gravarDescritorLateral` (`JSON.stringify(lateralParaDisco)` sem newline em
  `sidechats/sc-<uuid>.json`), `gravarIndiceLateral` (`{version:1,mapping}`), `lerLojaAntiga`/
  `removerLojaAntiga` (`estudo/sidechats.json`) e `maiorNumeroSessaoLateral` (deriva o contador do fake dos
  `ses_side_N` já existentes nos nativos, sem persistir `counter`).
- **`casca-real/sidechat-shim.mjs`:** `carregarLoja` lê a loja fiel; se existir `estudo/sidechats.json`
  (porte antigo), normaliza cada descritor (embutido → `conversations/opencode-<uuid>.json`; já fiel →
  direto), grava um `sidechats/sc-<uuid>.json` por chat, grava `sidechats/index.json` com o mapa mesclado e
  só então remove a loja antiga (se alguma gravação falhar, mantém tudo em memória e retenta na próxima
  carga sem perder conversa). `salvarDescritor` grava só o descritor do lateral (o índice só muda em
  abertura/adoção, como a fiel); `sidechatOpen` grava descritor + índice; `adotarLateralLegado` grava
  descritor + índice; `garantirCanal` cunha `ses_side_N` livre a partir dos nativos carregados, sem
  `gravarLoja`; `gravarLoja`/`NOME_LOJA` apagados.
- **`casca-real/leitor-host.mjs`:** `nativosDeLaterais` lê a loja antiga por `casca_lateral_antiga_ler`
  (só enquanto existir, para exclusão durante a primeira abertura) e segue varrendo `sidechats/` legado;
  `listarLateral` pula descritores vivos do porte (mesma pasta da fiel: `mainSession` não é caminho absoluto
  antigo) e limpa do mapa legado os ids vivos, sem mudar o caminho legado.
- **`casca-real/conversa-lateral.mjs`:** só comentário do cabeçalho atualizado para o novo caminho/índice.
- **Rust novo `src-tauri/src/lateral.rs` (214 linhas de produto + 77 de testes):** comandos
  `casca_lateral_listar`, `casca_lateral_ler`, `casca_lateral_gravar` (nome fechado `index.json` ou
  `sc-<uuid>.json`, recusa link simbólico e link para fora de `sidechats/`, teto 20 MiB, JSON válido,
  escrita atômica `gravar_atomico`, devolve caminho absoluto) e `casca_lateral_antiga_ler`/
  `casca_lateral_antiga_remover` (`estudo/sidechats.json`, recusa link/diretório, remove só arquivo).
  Registrados em `src-tauri/src/lib.rs:1914-1918`; `conversas.rs` expõe `uuid_valido` como `pub(crate)`;
  `estudo.rs` remove `"sidechats.json"` de `NOMES_ESTUDO` (a loja antiga sai da lista fechada de estudo).
- **Gerador:** `scripts/gerar-shim-casca.mjs` embute `loja-lateral.mjs` antes de `sidechat-shim.mjs`;
  `casca.html` regenerado pelo gerador (2 passagens, ver gates).
- **Scripts de prova:** `scripts/provar-tauri-b11f5.mjs` e `scripts/provar-tauri-b11f8.mjs` passam a ler
  os descritores em `runtime/sidechats/sc-*.json` em vez de `runtime/estudo/sidechats.json`.

**Diff real de produto fora de testes:** `casca-real` + scripts + Rust + gerador (sem `casca.html` gerado,
sem testes): **547 linhas** (183 alteradas em arquivos existentes + 150 do novo `loja-lateral.mjs` + 214 de
produto do novo `lateral.rs`). Cabe no teto; a soma com a loja principal/turnos continua >600, então só a
primeira loja foi implementada (decisão do Passo 1).

## 3. Migração e preservação da conversa

- **Porte antigo (`estudo/sidechats.json`):** na primeira carga (qualquer método do lateral ou
  `nativosDeLaterais`), cada descritor antigo é normalizado: descritor embutido (`nativeId`/`registroId`/
  `nativeSessionId`/`serverId`/`model`) cria/reusa `conversations/opencode-<uuid>.json` e vira descritor
  lateral fiel (`nativePath`/`claude`); entrada já fiel é convertida por `lateralDoDisco`. Os arquivos
  `sidechats/sc-<uuid>.json` são gravados primeiro, depois `sidechats/index.json` com o mapa mesclado (com
  eventual índice legado já existente em `sidechats/`), e só então `estudo/sidechats.json` é removido.
  Segunda carga lê só `sidechats/`, sem reescrever nada (idempotente). Se a gravação de algum descritor ou
  do índice falhar, nada é removido e a loja antiga continua em memória para retentar; se um descritor
  nativo não puder ser migrado, a loja antiga é preservada no disco.
- **Legado da fiel (`sidechats/` com `mainSession` absoluto antigo):** continua abrindo pelo leitor legado
  (`casca_legado_*` + `lerLateralLegado`), sem ser confundido com loja viva; a adoção retomável grava o
  descritor próprio em `sidechats/sc-<uuid>.json` e o nativo em `conversations/opencode-<uuid>.json`. Nos
  testes com FS legado virtual separado, o legado fica byte a byte intacto; no disco real, como a loja viva
  agora é a própria pasta `sidechats/` da fiel, a adoção reescreve o mesmo arquivo do lateral com os
  caminhos atuais (observação registrada nas lacunas).
- **Contador `ses_side_N`:** não é mais persistido; é derivado do maior `ses_side_(\d+)` dos descritores
  nativos carregados e a cunhagem seguinte pula ids já usados.

## 4. Vermelho → verde

- **Vermelho (produto do base `e4d5cf0a`, teste novo `tests/casca-loja-conversas-fiel.test.mjs`):**
  `ℹ tests 4, pass 0, fail 4`, exit 1 (`capturas-loja-conversas-fiel/vermelho.txt`). Falhas: lateral novo
  não gravava `sidechats/sc-<uuid>.json` nem `sidechats/index.json`; migração não criava arquivo por chat
  nem removia a loja antiga; legado não adotava em `sidechats/`; arquivo corrompido/índice novo não eram
  lidos.
- **Verde:** `ℹ tests 4, pass 4, fail 0`, exit 0 (`capturas-loja-conversas-fiel/verde.txt`): lateral novo
  grava descritor em `sidechats/sc-<uuid>.json` (campos/ordem fiéis, sem newline, `claude` = caminho nativo
  em `conversations/`) + `sidechats/index.json` `{version:1,mapping}` sem newline, sem nascer
  `estudo/sidechats.json`; salvar rascunho só reescreve o descritor; porte antigo migra uma vez, idempotente,
  remove a loja antiga e reabre com mensagens/modelo/rascunho preservados; legado fiel abre e adota arquivo
  próprio em `sidechats/`; corrompido é pulado e índice tolera entradas inválidas.
- Testes existentes de lateral/descritor/leitor atualizados para o novo contrato (fakes com
  `casca_lateral_*` e leitura dos arquivos em `sidechats/`): `casca-descritor-lateral-fiel` 3/3,
  `casca-descritor-conversa-fiel` 4/4, `casca-mcp-tinta-pasta-fiel` + `casca-pasta-por-conversa` 16/16,
  `casca-retomada-sidechat-legado` 7/7, `casca-leitor-conversas` 13/13.

## 5. Gates

- Testes da fatia: `ℹ tests 4, pass 4, fail 0`, exit 0 (`capturas-loja-conversas-fiel/verde.txt`).
- `npm test` inteiro em bash: `ℹ tests 1030, suites 9, pass 1027, fail 0, cancelled 0, skipped 3`,
  exit 0 (`capturas-loja-conversas-fiel/npm-test.txt`).
- `npm run check`: `check: sintaxe ok em 401 arquivos.`, exit 0
  (`capturas-loja-conversas-fiel/check.txt`).
- `npm run verify:fidelidade`: `verify:fidelidade: ok — 673 arquivos conferem com desk/src v1.5.3 (nenhum
  byte divergiu).`, exit 0 (`capturas-loja-conversas-fiel/fidelidade.txt`).
- Gerador 2×: `gerador-1.txt` trocou CSP
  `sha256-96eGsRaM1trrCxdn27zhRKQtXmMki5SkHIUldgZO/g0=` →
  `sha256-Uhisw1VFnds9pzxRcxdyoO3pm5pvDWnR6qBJT2+eoxc=` (3 ocorrências); `gerador-2.txt`:
  `gerar-shim-casca: shim inalterado (sha256-Uhisw1VFnds9pzxRcxdyoO3pm5pvDWnR6qBJT2+eoxc=)`;
  `shasum -a 256 casca.html` = `6c9ee2b0a65708fa074e236c9b3c2406295c2eaddfca56321e74df7da250718a`
  (`capturas-loja-conversas-fiel/gerador-sha256.txt`).
- Rust pela trava (`CARGO_HOME=/Volumes/Hd 1tb/summa-slices/cargo-home`,
  `CARGO_TARGET_DIR=$HOME/Library/Caches/summa-nativo/target-tauri`,
  `../comum/pesado.sh cargo test --offline --release --manifest-path src-tauri/Cargo.toml --lib lateral`):
  exit 0, `test result: ok. 10 passed; 0 failed; 0 ignored; 0 measured; 364 filtered out; finished in 0.02s`
  (`capturas-loja-conversas-fiel/rust-test-lateral.txt`; o filtro `lateral` casou os 3 testes novos de
  `lateral.rs` e 7 testes existentes com `lateral` no nome, todos verdes) — grava/lê/lista em
  `sidechats/`, recusa nome fora do padrão/JSON inválido/symlink e lê/remove `estudo/sidechats.json`.
- Sem build `.app` e sem `npm run test:janela` nesta fatia (pedido: a orquestradora roda depois, sozinha).

## 6. Plano do resto (unidades verificáveis, não implementadas nesta fatia)

1. **Loja da conversa principal — descritores em `conversations/`:** espelho puro
   (`loja-conversa.mjs`) de `readNativeConversation`/`createNativeConversation`/`updateNativeConversation`
   para a conversa principal, com teste vermelho/verde próprio; `novaDescricao` passa a criar
   `conversations/opencode-<uuid>.json` (campos/ordem fiéis, sem newline) e `sessaoCorrenteCompleta`/
   `newSession`/`openSession`/`exportChat` leem/gravam o descritor.
2. **Índice de sessões e sessão corrente como a fiel:** mover `sessions: [{path,started,preview}]`,
   `session` (corrente) e `courseStates` para o `estado.json` (equivalente ao `desk.json`), mantendo
   `selecao`/`resumos` no lugar que a fiel usa (`model` no descritor, `modelLast/modelDefault` no estado);
   migrar `tutor-sessoes.json` uma vez, idempotente, e apagar a loja antiga + entradas dela em
   `shim-boot.mjs`, `apoio-shim.mjs`, `biblioteca-shim.mjs`, `livre-shim.mjs` e scripts de prova.
3. **Turnos no descritor principal (`nativeTurns`/`turnMarks`):** espelhar `native-turns.cjs`/
   `turn-marks.mts` no descritor nativo (principal e lateral), com `appendTurnMark`/`upsertTurnMark`/
   `pruneTurnMarks` e `recoverNativeConversation` lendo `delivery`/`nativeTurns`; teste comportamental por
   operação.
4. **Sidecar `.turn`:** I/O de `<descritor>.turn` (`writeTurnMetadata`/`turnMetadataPatch`/`clear`/
   `pendingMessagesForRecovery`) com teto de 3 MiB e limpeza no `updateNativeConversation`, se preciso com
   comandos Rust próprios; teste de queda no meio do turno (transmitting/accepted → uncertain, pendentes
   levadas ao descritor).
5. **Provas/capturas e `test:janela`:** atualizar scripts restantes que leem `tutor-sessoes.json` e rodar
   a suíte Mac depois, sozinha, como manda o pedido.

## 7. Lacunas e observações

- Só a loja do chat lateral foi migrada (decisão do Passo 1: soma > ~600 linhas). A conversa principal
  continua em `estudo/tutor-sessoes.json` e `nativeTurns`/`turnMarks`/`.turn` continuam não espelhados;
  plano acima em unidades verificáveis.
- Sem build `.app`, sem `test:janela`, sem abrir app/fiel, sem capturar janela e sem rede real nesta fatia;
  scripts que lançam app/fiel não foram rodados.
- No disco real, a adoção de lateral legado da fiel grava o descritor próprio em
  `sidechats/sc-<uuid>.json`, que agora é o mesmo caminho da loja da fiel; o arquivo legado é atualizado
  com os caminhos atuais em vez de permanecer byte a byte (nos testes com FS legado virtual separado ele
  permanece intacto). O legado continua abrindo.
- `estudo/sidechats.json` sai da lista fechada de `estudo.rs`; só é lido pelo comando de migração
  `casca_lateral_antiga_ler` e removido por `casca_lateral_antiga_remover` após a migração.

Linha datada (17/12/2026): loja lateral migrada para `sidechats/sc-<uuid>.json` + `sidechats/index.json`;
vermelho/verde, `npm test`, `check`, `fidelidade`, gerador 2× e Rust pela trava verdes; commit local sem push.
