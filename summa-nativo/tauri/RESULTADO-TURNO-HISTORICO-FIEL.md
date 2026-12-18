# RESULTADO — histórico do servidor no descritor, imagem marcada salva na hora e retry com anexos (turno-historico-fiel)

Data: 17/12/2026. Worktree `/Volumes/Hd 1tb/summa-slices/descritor-lateral-fiel`, branch
`t3/turno-historico-fiel` (base `t3/turno-mensagens-fiel` `a3539f00`). Pedido integral em
`/Volumes/Hd 1tb/summa-slices/orq5/pedido-turno-historico-fiel.md`. Fiel só leitura em
`~/Developer/summa/desk`; sem dados reais do Lucas; sem abrir app/fiel; sem rede; sem build;
sem subagentes, sem stash, sem push, sem trailer. `ESTADO.md`, `PARIDADE.md`, `casca-real/src`,
`casca-real/estado-shim.mjs`, `scripts/semente-*`, `scripts/guarda-sementes*`,
`scripts/estado-travado/` e o índice `tutor-sessoes.json` não foram tocados; `casca.html` só pelo
gerador (2 passagens).

## 1. Linhas da fiel (`~/Developer/summa/desk`, arquivo:linha)

- `src/agents/service.cjs:294-295` `get_messages`: `list = adapter.history()`; substitui
  `this.messages` e chama `_saveMessages()` quando `list.length` e
  (`!this.messages.length` ou (`adapter.historyComplete !== false` e `list.length >= this.messages.length`)).
  **A regra é maior OU igual** (`>=`); o adaptador OpenCode não marca `historyComplete === false`.
  Devolve `{messages: this.markedMessages()}` — as locais quando não substitui.
- `src/agents/opencode-adapter.cjs:429-433` `history()`: servidor (`normalizeHistory` +
  `visibleHistory`) é a base e `reinsertMarkedImages(native, this._priorMessages)` devolve do
  descritor anterior só as páginas marcadas (`src/pdf/marked-pages.mjs:187-219`), depois da
  chamada do mesmo `toolCallId` ou no fim, sem duplicar por chamada+fontes+timestamp sem chamada.
- `src/agents/native-persistence.cjs:55-57` `onMessages`: grava `messages`, `importedPrefixLength`
  e `preview` no descritor nativo.
- `src/agents/service.cjs:77` `_markedMessages = new Set()` no construtor do serviço (dedupe por
  serviço, não por turno); `:172-180` `_insertMarkedImageMessage`: chave
  `` `${id}|${sources.join(',')}` ``, insere depois das mensagens marcadas já existentes e chama
  `_saveMessages()` na hora; `:181-184` `_saveMessages = _rememberMessages() + flush()`;
  `:97-107` `tool_end` guarda imagens marcadas; `:143-168` `_attachPendingMarkedImages` /
  `_flushPendingMarkedImages`; `:169-171` `_isMarkedImageMessage`.
- `src/agents/service.cjs:363-373` `_retryPackage`: tira texto e imagens de `this.messages[index]`;
  se `this._lastPrompt.text === text` usa a memória (`images`); senão resolve as partes de imagem
  com `_resolveImages` (`opencode-tutor-host.cjs:159-166` liga a
  `conversation-attachments.cjs:252-264` `resolveImageParts`, que devolve `data` inline ou lê o
  anexo de `conversations/attachments/<conversa>/<arquivo>` e omite anexo ausente). `:382-405`
  `retryLastTurn` corta antes da última pergunta do aluno e reenvia o mesmo pacote.
- `src/agents/opencode-history.cjs:118-140` `normalizeHistory`: partes de usuário só viram
  texto/pensamento/ferramenta (`displayPartOf`, `:84`); imagens/anexos do aluno não voltam no
  histórico normalizado do servidor.

## 2. O que mudou no porte

Produto (fora testes/capturas/`casca.html`/este resultado): **150 linhas de diff — 118 inseridas
e 32 removidas** em 3 arquivos (limite ~150).

- **`casca-real/apoio-shim.mjs` (60 inseridas, 11 removidas):**
  - `abrirHistoricoDaSessao` (usado em `cargaDaSessao`/connect e `openSession`): lê
    `historicoConvertido`, reinsere as páginas marcadas do descritor com
    `reinserirPaginasMarcadas`, aplica a regra `list.length > 0 && (!locais.length || list.length >=
    locais.length)`, grava `{messages}` via `atualizarConversaNativa` quando substitui (lendo de volta
    os `turnMarks` podados) e devolve as locais quando o servidor é menor/vazio, como o `get_messages`
    fiel. A regra **inclui igualdade** (servidor do mesmo tamanho substitui).
  - `resolverImagensDaPergunta`: resolve imagens da última pergunta local para o retry — `data`
    inline passa; `attachment` lê base64 em `conversations/attachments/opencode-<id>/<anexo>` via
    `casca_legado_ler_base64`; anexo ausente é omitido (como `resolveImageParts`).
  - Prompt grava as imagens da fala como partes `{type:'image', data, mimeType}` no conteúdo da
    fala pendente (via `imagensDosArquivosDaFala` sobre os arquivos de `partesDeImagem`), e o retry
    reconstrói texto/files/imagens da fala a partir da última pergunta local (`_retryPackage`),
    usando a memória (`ultimoTurno.files`) quando o texto coincide e resolvendo o descritor quando
    não coincide/reaberto. O corpo do POST `/prompt` leva `files` `{type:'file', mime, uri:data:…}`.
- **`casca-real/turno-principal.mjs` (55 inseridas, 18 removidas):**
  - `reinserirPaginasMarcadas` (espelho de `reinsertMarkedImages`, `marked-pages.mjs:187-219`).
  - `marcadas` passou do turno para o closure de `criarTurnoPrincipal` (serviço), resetando só ao
    trocar de conversa; chave de dedupe é a mesma da fiel (`id|sources`).
  - `inserirEGravar` salva o descritor na hora via `atualizarConversaNativa(invoke, nome, {messages})`
    em toda inserção nova de página marcada (no `tool_execution_end` com chamada já nas mensagens,
    no `message_end` que anexa pendências e no `agent_settled` que descarrega pendências), não só
    no `agent_settled`; `aoEvento` devolve a promessa da gravação para o erro ser logado pelo shim.
    A gravação imediata sobrepõe delivery/nativeEstablished/nativeTurns do sidecar no descritor e
    limpa o sidecar, como `updateNativeConversation`.
- **`casca-real/tutor-fake.mjs` (3 inseridas, 3 removidas):** `converterHistoricoTutor` só inclui
  `timestamp` quando `criado > 0` (como `normalizeHistory`: `if (stamp) message.timestamp = stamp`),
  senão o descritor rejeitaria `timestamp: 0` ao gravar histórico do servidor.
- **Testes existentes ajustados ao comportamento fiel do item 1:** em
  `tests/casca-turno-entrega-principal.test.mjs` e `tests/casca-turno-sidecar-fiel.test.mjs`, as
  asserções de mensagens do descritor após `openSession` passam a esperar o histórico normalizado do
  servidor (uuid/id do motor, sem `serverId` local) porque o `get_messages` agora substitui quando
  o servidor é maior/igual; as identidades de entrega (`delivery.id`, `pendingMessages.uuid`,
  `nativeTurns`) continuam verificadas.
- **`tests/casca-turno-historico-fiel.test.mjs` (novo, 3 testes comportamentais pelo shim):**
  1. `get_messages` em connect/openSession: grava histórico do servidor com local vazio, devolve
     locais e não apaga com servidor menor/vazio, substitui com tamanho igual (maior/igual);
  2. imagem marcada grava o descritor antes do `agent_settled` (3 mensagens no meio do turno,
     sidecar dobrado/limpo) e o dedupe persiste entre turnos do mesmo serviço;
  3. retry pelo histórico resolve imagem inline e anexo do descritor, omite anexo ausente, e a
     fala refeita no sidecar leva as imagens resolvidas.
- **`casca.html`:** regenerado pelo gerador (2 passagens).

## 3. Vermelho → verde

- **Vermelho (produto da base `a3539f00`, antes de implementar; `capturas-turno-historico-fiel/vermelho.txt`):**
  `node --test tests/casca-turno-historico-fiel.test.mjs` → `ℹ tests 3`, `ℹ pass 0`, `ℹ fail 3`,
  exit 1:
  - get_messages: `deepStrictEqual` `[]` vs `['Q1 do servidor', 'A1 do servidor']` (connect não
    gravava messages no descritor);
  - imagem marcada: `AssertionError: descritor gravado no meio do turno, antes do agent_settled`;
  - retry: `files` `undefined` vs as duas imagens resolvidas (inline + anexo).
- **Verde (`capturas-turno-historico-fiel/verde.txt`):**
  `node --test tests/casca-turno-historico-fiel.test.mjs` → `ℹ tests 3`, `ℹ pass 3`, `ℹ fail 0`,
  exit 0.
- Testes relacionados (`capturas-turno-historico-fiel/regressao-relacionados.txt`): `node --test
  tests/casca-turno-historico-fiel.test.mjs tests/casca-turno-mensagens-fiel.test.mjs
  tests/casca-turno-entrega-principal.test.mjs tests/casca-turno-sidecar-fiel.test.mjs
  tests/casca-turnos-conversa-fiel.test.mjs` → `ℹ tests 24`, `ℹ pass 24`, `ℹ fail 0`, exit 0.

## 4. Gates

- `npm test` inteiro em bash (`capturas-turno-historico-fiel/npm-test.txt`): `ℹ tests 1060`,
  `ℹ suites 9`, `ℹ pass 1057`, `ℹ fail 0`, `ℹ cancelled 0`, `ℹ skipped 3`,
  `duration_ms 108181.882667`, exit 0.
- `npm run check` (`capturas-turno-historico-fiel/check.txt`): `check: sintaxe ok em 411 arquivos.`,
  exit 0.
- `npm run verify:fidelidade` (`capturas-turno-historico-fiel/fidelidade.txt`):
  `verify:fidelidade: ok — 673 arquivos conferem com desk/src v1.5.3 (nenhum byte divergiu).`, exit 0.
- Gerador 2× (`node scripts/gerar-shim-casca.mjs`):
  `capturas-turno-historico-fiel/gerador-1.txt`: `gerar-shim-casca: CSP
  sha256-vX4JMx5SXYyf6baUxTxAYOiWS4P/AFaSlRzf3F+YNEM= -> sha256-Cew4RTXAn+iV90YbuDTkXRHjkbTOnn7/r5QiA2FMQ6s=
  (3 ocorrências)`; `gerador-2.txt`: `gerar-shim-casca: shim inalterado
  (sha256-Cew4RTXAn+iV90YbuDTkXRHjkbTOnn7/r5QiA2FMQ6s=)`; `shasum -a 256 casca.html` =
  `b4a7455d27fc24f46e4ea26a1726d032088fff4ba2e5db4eaeaee60fd1abc4a3`
  (`capturas-turno-historico-fiel/gerador-sha256.txt`); `casca.html` commitado.
- Sem build `.app`, sem `test:janela`, sem abrir app/fiel, sem Rust tocado. Disco livre em `/` ao
  fim: 20 GiB (`df -h /`: 228Gi total, 13Gi usados, 20Gi disponíveis, 39% de capacidade; acima do
  piso de 14648438 KiB).

## 5. Lacunas e observações

- **`historyComplete`:** não há adaptador no porte; a fiel só substitui com
  `historyComplete !== false` (`service.cjs:295`). O adaptador OpenCode não marca `false`, então a
  condição implementada é `list.length > 0 && (local vazio || list.length >= locais.length)`; se
  algum dia existir histórico incompleto, a guarda precisa ser adicionada.
- **`preview`/`importedPrefixLength` no `onMessages`:** `get_messages`/`_saveMessages` fiéis gravam
  `messages`, `importedPrefixLength` e `preview` (`native-persistence.cjs:55-57`); o porte grava só
  `{messages}` (o `preview` continua pelo caminho existente do prompt/sincronização). A gravação
  imediata da imagem marcada também grava só `{messages}`.
- **Anexos no descritor:** o porte guarda imagens do envio inline (`data`/`mimeType`) no descritor e
  no sidecar; a fiel externaliza para `conversations/attachments/<conversa>/<sha>.<ext>` via
  `storeMessages`/`externalizeMessages` (`conversations.cjs:331-342`,
  `conversation-attachments.cjs:155-187`). `resolverImagensDaPergunta` cobre os dois formatos
  (inline e `attachment` por `casca_legado_ler_base64`); a externalização em si não foi portada.
- **Retry pelo histórico quando o servidor vence o descritor:** no caminho em que o descritor não
  tem `messages` (ou foi substituído pelo histórico do servidor), o servidor normalizado não
  devolve imagens do aluno (`opencode-history.cjs:118-140` descarta partes não texto/thinking/tool),
  então o retry cai sem `files` — a fiel também perde nesse caminho (o porte mantém a resolução para
  `data` inline e `attachment` quando a pergunta local está no descritor; quando há memória do mesmo
  turno, reusa `ultimoTurno.files`).
- **`openSession` com histórico do servidor:** a resposta de tela de `connect`/`openSession` agora
  devolve as `messages` locais quando o servidor é menor/vazio (regra do `get_messages`), ainda sem
  resolver anexos por referência na exibição (a fiel resolve com `resolveMessages` no
  `tutor-session-ipc.cjs:76-78`; `historicoParaTela` só marca mídia).
- **Dedupe por serviço no porte:** o `criarTurnoPrincipal` é único no shim; o reset do set acontece
  ao trocar `nomeConversa` (equivalente ao serviço por conversa da fiel). Reabrir a mesma conversa
  não zera o set no porte até a próxima troca de conversa; a fiel recria o serviço no `stopBridge`.
- Sem dados reais, sem abrir app/fiel, sem rede, sem build, sem `test:janela`, sem subagentes,
  sem stash, sem push; nenhum arquivo proibido tocado.

Linha datada (17/12/2026): `get_messages` de connect/openSession grava o histórico do servidor no
descritor com a regra maior/igual, `_insertMarkedImageMessage` grava na hora com dedupe por serviço,
retry pelo histórico resolve imagens inline/anexos (`resolveImageParts`); vermelho 0/3 → verde 3/3;
`npm test` 1060/1057/0/3; `check` 411, `fidelidade` 673, gerador 2× inalterado; commit local sem push.
