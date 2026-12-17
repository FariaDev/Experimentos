# RESULTADO — unidade 4 da loja da conversa: sidecar `<descritor>.turn` (turno-sidecar-fiel)

Data: 17/12/2026. Worktree `/Volumes/Hd 1tb/summa-slices/descritor-lateral-fiel`, branch
`t3/turno-sidecar-fiel` (base `t3/turnos-conversa-fiel` `33f11025`). Pedido integral em
`/Volumes/Hd 1tb/summa-slices/orq5/pedido-turno-sidecar-fiel.md`. Fiel só leitura em
`~/Developer/summa/desk`; sem dados reais do Lucas; sem abrir app/fiel nem fotografar janela;
sem rede real; sem build; sem subagentes, sem stash, sem push, sem trailer. `ESTADO.md`,
`PARIDADE.md`, `casca-real/src`, `casca-real/estado-shim.mjs`, `scripts/semente-*`,
`scripts/guarda-sementes*`, `scripts/estado-travado/` e o índice `tutor-sessoes.json` não foram
tocados; `casca.html` só pelo gerador (2 passagens).

## 1. Mapa da fiel (`~/Developer/summa/desk`, arquivo:linha)

- **`src/agents/conversation-turn.cjs`**
  - sufixo `.turn` e teto 3 MiB (`MAX_TURN_METADATA_BYTES`), status de entrega e patch error:
    `:23-37`;
  - `validateDelivery`: `:53-58`; `writeJsonAtomic` (tmp + rename atômico sem newline):
    `:70-83`; `turnMetadataPath` (`<descritor>.turn`): `:85-87`;
  - `readTurnMetadata` (stat regular, `> 3 MiB` → null, JSON objeto simples ou null): `:89-103`;
  - `turnMetadataPatch`: `:108-116` — só `delivery` (id/status), `nativeEstablished` (boolean) e
    `nativeTurns` (até 200 `{user,messageId}` reordenado); `pendingMessages` fica fora da leitura
    comum; `turnMetadataExists`: `:118-120`; `clearTurnMetadata` (unlink silencioso): `:122-126`;
  - `pendingMessages` normaliza por `history.normalizeClaudeMessages` e filtra `role==='user'`:
    `:130-132`; `withoutImages`: `:134-137`; `metadataBytes`: `:139-141`;
  - `fitPendingMessages`: `:146-158` — acima de 3 MiB tira imagens primeiro, depois descarta as
    falas mais antigas e, se uma única fala ainda estourar, apaga `pendingMessages`;
  - `writeTurnMetadata`: `:171-196` — patch objeto, `null` remove (`delivery`, `nativeEstablished`,
    `nativeTurns`, `pendingMessages`), validação com recebido/esperado, ordem de processamento
    `delivery → nativeEstablished → nativeTurns → pendingMessages`, normalize/fit e gravação atômica;
  - `appendPendingMessage`: `:207-218` — só com descritor existente, acrescenta a fala aceita ao
    `pendingMessages` corrente; `pendingMessagesOf`: `:226-231`;
  - `recordedDelivery`: `:238-247`; `recordedTerminalDelivery`: `:252-255`; `shown`: `:233`;
    `pendingContentMatches`: `:260-270` (sem identidade de entrega compara a cauda pelo
    `{role, content}`; com identidade compara só perguntas); `pendingMessagesForRecovery`: `:284-296`
    (identidade conhecida + mesma entrega + terminal ou conteúdo já gravado → null; senão
    `[...current, ...pending]`).
- **`src/agents/conversations.cjs`**
  - `readNativeConversation`: valida descritor cru em `:177-199`, aplica `turnMetadataPatch` do
    sidecar em `:200-202` e sanitiza `turnMarks` em `:203-207`;
  - `updateNativeConversation`: `:281-375`; depois de `writeDescriptorAtomic` (`:368`) lê
    `pendingMessagesOf` se o patch não tem `messages` (`:371`), chama `clearTurnMetadata` (`:372`) e
    só reescreve `pendingMessages` num `.turn` novo (`:373`);
  - `recoverNativeConversation`: `:457-477` — lê descritor já com overlay do sidecar (`:458`),
    `transmitting`/`accepted` → `uncertain` (`:463`), `pendingMessagesForRecovery` (`:464`),
    `recorded` (`:465`), `recordedTerminalDelivery` (`:466`), projeção/update de delivery+messages
    (`:468-474`) e, se existe metadado de turno válido (`:475`), `updateNativeConversation(file,{})`
    para dobrar o sidecar no descritor e limpá-lo.
- **`src/agents/native-persistence.cjs`**
  - `lastTurn` lê `nativeTurns` do descritor (`:44-47`); `persistDelivery` grava
    `{delivery, nativeEstablished:true}` no `.turn` (`:52-54`); `onTurn` grava
    `{nativeTurns: lista.slice(-200)}` no `.turn` (`:78-86`; `turns()` em `:44-47`).
- **`src/agents/service.cjs`**
  - `_acceptUser` (`:233-244`) marca `serverId` vindo do `turn_start` no usuário local e chama
    `_rememberPendingUser` (`:245-250`), que faz `appendPendingMessage(file,user)`;
  - `_deliverPrompt` cria `{role:'user', content, uuid:id}` em `:446-447`, chama `onTurn` no aceite
    em `:463-465`; `_pendingUsers`/`_pendingServerIds`: `:88-95, 233-242`.
- **`src/agents/opencode-adapter.cjs` / `src/agents/opencode-delivery.cjs`**
  - `delivery(status,id)` emite o evento e chama `persistDelivery` (`opencode-adapter.cjs:315-319`);
    `openTurn` emite `turn_start {id, messageId}` antes de `delivery('accepted')`
    (`opencode-delivery.cjs:82-84`), e `admitTurn` grava `refused`/`uncertain` (`:104-115`).
- **Lateral:** `sidechat-manager.cjs` `recover` (`:128-140`), `hydrateNativeUncertainty`
  (`:342-360`), `ensureChannel` (`:279`), `storedMessages` (`:323`); `opencode-tutor-host.cjs`
  `connectSide` liga `nativePersistence` no descritor nativo (`:180,196-207`).

## 2. O que mudou no porte

- **Novo `casca-real/turno-sidecar.mjs` (190 linhas):** espelho puro + I/O do
  `conversation-turn.cjs` no mesmo arquivo `<nome>.turn`:
  - `TURNO_LADO_SUFIXO='.turn'`, `TURNO_LADO_MAX_BYTES=3*1024*1024`, status/limites fiéis;
  - `entregaLadoValida`, `turnosLadoValidos`, `aplicarPatchTurno` (ordem `delivery`,
    `nativeEstablished`, `nativeTurns`, `pendingMessages`; `null` remove; erro com recebido/esperado;
    `pendingMessages` normalizado por `leitor-mensagens.mjs` e só `role:'user'`; corte de imagens e
    antigas em 3 MiB);
  - `patchDoTurno` (`turnMetadataPatch`, sem `pendingMessages`), `mensagensPendentesDoLado`
    (`pendingMessagesOf`), `entregaTerminalGravada`, `mensagensPendentesParaRecuperacao`
    (`pendingMessagesForRecovery` com identidade de entrega, terminal e cauda de conteúdo);
  - `lerLadoTurno` lê `casca_conversa_ler` com `<nome>.turn` (ausente/corrompido/>3 MiB → null),
    `escreverMetadadosTurno` grava atômico via `casca_conversa_gravar` (`JSON.stringify` sem newline),
    `limparLadoTurno` chama `casca_conversa_turno_remover` (falha silenciosa como o unlink fiel),
    `anexarMensagemPendenteTurno` só anexa se o descritor existe.
- **`casca-real/loja-conversa.mjs` (497 linhas):** reutiliza validadores do sidecar; `lerConversaNativa`
  faz overlay do patch do `.turn` sem incluir `pendingMessages`; `atualizarConversaNativa` lê o
  sidecar, aplica o patch sobre o descritor com overlay, grava o descritor, e limpa o `.turn`
  preservando só `pendingMessages` quando o patch não tem `messages`; `recuperarConversaNativa` lê
  `delivery`/`nativeEstablished`/`nativeTurns` e `pendingMessages` do sidecar, converte entrega em voo
  para `uncertain`, dobra pendências no descritor (sem duplicar já gravada; terminal do descritor
  prevalece), limpa o sidecar e mantém descritor corrompido lançando sem apagar o `.turn`.
- **`casca-real/apoio-shim.mjs` (principal):**
  - `prompt` aceito separa `textoPendente` (sem o prefixo de instruções do adaptador), gera `uuid`
    local, grava `pendingMessages` com `{role, content, uuid, serverId}` e `nativeTurns`
    `{user: uuid, messageId}` **no sidecar** (não mais em `atualizarConversaNativa`/descritor cru);
  - `retryLastTurn` gera novo `uuid`, substitui a última entrada e grava pendente + `nativeTurns` no
    sidecar (não grava `nativeTurns` direto no descritor);
  - a leitura/recuperação existente (`openSession`, `connect`, `sessaoCorrenteCompleta`, export)
    passa a ver o overlay e dobrar o pendente ao recuperar.
- **`casca-real/sidechat-shim.mjs` (lateral):** `falaUsuario` nasce com `uuid: promptId`; no aceite
  recebe `serverId: messageIdMotor` (o mesmo `messageId` de `nativo.nativeTurns`); o descritor
  lateral e o nativo sincronizado passam a carregar a identidade local/do motor na fala do aluno.
- **`scripts/gerar-shim-casca.mjs`:** embute `turno-sidecar.mjs` antes de `loja-conversa.mjs`;
  `casca.html` regenerado pelo gerador.
- **`src-tauri/src/conversas.rs` + `lib.rs`:** nomes gerenciados aceitam `<descritor>.json.turn`
  (limite de 3 MiB para `.turn`, 13 MiB para `.json`), novo comando
  `casca_conversa_turno_remover` remove `<nome>.turn` e é registrado no `invoke_handler`; os comandos
  existentes `casca_conversa_ler`/`gravar` seguem valendo para descritor e sidecar.

## 3. Vermelho → verde

- **Vermelho (base `33f11025`, produto intacto):**
  `node --test tests/casca-turno-sidecar-fiel.test.mjs` → `ℹ tests 6`, `ℹ pass 0`, `ℹ fail 6`,
  exit 1 (`capturas-turno-sidecar-fiel/vermelho.txt`). Falhas: `turno-sidecar.mjs` ausente;
  `nativeTurns` ainda ia para o descritor no envio; sidecar não era lido/limpo na recuperação; teto
  3 MiB e `pendingMessages` ausentes; lateral sem `uuid`/`serverId` na fala do aluno.
- **Verde (produto implementado):**
  `node --test tests/casca-turno-sidecar-fiel.test.mjs` → `ℹ tests 6`, `ℹ pass 6`, `ℹ fail 0`,
  exit 0 (`capturas-turno-sidecar-fiel/verde.txt`): campos/ordem/validação/normalização do
  `writeTurnMetadata`; overlay só de `delivery`/`nativeEstablished`/`nativeTurns`; update completo
  limpa o `.turn` e preserva só `pendingMessages` sem `messages`; recuperação lê/dobra/limpa
  `delivery`/`nativeTurns`/`pendingMessages` (inclui terminal já gravado e corrompido); teto 3 MiB
  (imagem sai primeiro, falas antigas cortadas, fala única gigante descartada, sidecar >3 MiB
  ignorado); shim principal grava sidecar no prompt/retry e recupera pendente na abertura; lateral
  com `uuid`/`serverId` iguais aos do `nativeTurns`.
- **Teste anterior da unidade 3 (`tests/casca-turnos-conversa-fiel.test.mjs`)** foi ajustado ao novo
  contrato: fake aceita nome `.turn` e o comando removedor; asserts de `nativeTurns` após prompt/retry
  leem o sidecar e verificam que o descritor não recebe o turno novo direto (só o dobra na
  recuperação seguinte). Os 10 testes continuam verdes (`verde` junto no `npm test`).

## 4. Gates

- Testes da fatia: `ℹ tests 6, pass 6, fail 0`, exit 0
  (`capturas-turno-sidecar-fiel/verde.txt`).
- `npm test` inteiro em bash: `ℹ tests 1052, suites 9, pass 1049, fail 0, cancelled 0, skipped 3`,
  exit 0 (`capturas-turno-sidecar-fiel/npm-test.txt`).
- `npm run check`: `check: sintaxe ok em 407 arquivos.`, exit 0
  (`capturas-turno-sidecar-fiel/check.txt`).
- `npm run verify:fidelidade`: `verify:fidelidade: ok — 673 arquivos conferem com desk/src v1.5.3
  (nenhum byte divergiu).`, exit 0 (`capturas-turno-sidecar-fiel/fidelidade.txt`).
- Gerador 2× (`node scripts/gerar-shim-casca.mjs`): `gerador-1.txt` trocou o CSP
  `sha256-fAGG1mOqYGdaD9zg4Xik0IiUxDWUG8LtKDfVX4ZArwE=` →
  `sha256-ePtTgtDrsds7UO1ibLGS7413MAsS/XIbtbcQUKmoPxw=` (3 ocorrências); `gerador-2.txt`:
  `gerar-shim-casca: shim inalterado (sha256-ePtTgtDrsds7UO1ibLGS7413MAsS/XIbtbcQUKmoPxw=)`;
  `shasum -a 256 casca.html` = `1b6bfda284291c69d1263f6f6f58ec55cf4cc6db11b884f90cdfd3d7ea7273a0`
  (`capturas-turno-sidecar-fiel/gerador-sha256.txt`).
- Rust: não compilado nem rodado (`cargo`/build fora do pedido); alteração de `conversas.rs`/`lib.rs`
  não verificada por compilador nesta fatia.
- Sem build `.app`, sem `npm run test:janela`, sem abrir app/fiel. Disco livre em `/` ao fim:
  27 GiB (`df -h /`: 228Gi total, 13Gi usados, 27Gi disponíveis).

## 5. Lacunas e observações

- **`delivery`/`nativeEstablished`/`messages` do principal:** o shim principal grava no sidecar
  apenas `pendingMessages` + `nativeTurns` no envio/retry; ainda não há no shim o ciclo
  `persistDelivery` (accepted/settled/uncertain/refused) nem o espelho de `messages` no
  `updateNativeConversation` ao fim do turno (unidades 3–5). A leitura/recuperação já entende
  `delivery`/`nativeEstablished` no `.turn` (testado com sidecar semeado); sem esses escritores no
  shim principal, a recuperação de entrega em voo do principal só foi exercitada nessa injeção.
- **Retry + pendência sem identidade de entrega:** como o shim não espelha `messages`/`delivery` no
  descritor nem remove a fala antiga no retry, duas perguntas com o mesmo texto podem fazer
  `pendingContentMatches` (fallback por conteúdo) considerar a pendência do retry já gravada quando
  não há `delivery` nos dois lados. O teste cobre o sidecar do retry antes dessa próxima recuperação;
  a solução completa depende de espelhar `messages`/`delivery` (unidade 5).
- **Lateral:** a identidade local foi adicionada; o descritor nativo lateral continua sendo gravado
  pelo caminho próprio (`sincronizarNativo`/`casca_conversa_gravar`) e não passou a escrever
  `delivery`/`nativeTurns`/`pendingMessages` no `.turn` (a recuperação existente lê o sidecar se ele
  estiver presente e o limpa ao dobrar).
- **Contagem de produto:** novo módulo `turno-sidecar.mjs` com 190 linhas (~153 de código) mais ~60
  linhas líquidas em arquivos de produto existentes (Rust/shim/loja; `casca.html` gerado à parte),
  ~250 linhas com comentários e ~208 de código — passou um pouco do alvo de ~200 linhas de produto;
  escopo congelado e registrado aqui.
- Sem dados reais, sem abrir app/fiel, sem rede, sem build, sem `test:janela`, sem subagentes, sem
  stash, sem push; nenhum arquivo proibido tocado.

Linha datada (17/12/2026): unidade 4 (sidecar `<descritor>.turn`, teto 3 MiB, limpeza no update,
recovery de delivery/nativeTurns/pendingMessages) portada em `turno-sidecar.mjs` + `loja-conversa.mjs`
e usada no shim principal (prompt/retry); fala do lateral ganhou `uuid`/`serverId`; vermelho 0/6 →
verde 6/6, `npm test` 1052/1049/0/3, `check` 407, `fidelidade` 673, gerador 2× com 2ª passagem
inalterada; commit local sem push.
