# RESULTADO — mensagens da conversa principal como `_rememberMessage` da fiel (turno-mensagens-fiel)

Data: 17/12/2026. Worktree `/Volumes/Hd 1tb/summa-slices/descritor-lateral-fiel`, branch
`t3/turno-mensagens-fiel` (base `t3/turno-entrega-principal` `effa7910`). Pedido integral em
`/Volumes/Hd 1tb/summa-slices/orq5/pedido-turno-mensagens-fiel.md`. Fiel só leitura em
`~/Developer/summa/desk`; sem dados reais do Lucas; sem abrir app/fiel; sem rede real; sem build;
sem subagentes, sem stash, sem push, sem trailer. `ESTADO.md`, `PARIDADE.md`, `casca-real/src`,
`casca-real/estado-shim.mjs`, `scripts/semente-*`, `scripts/guarda-sementes*`,
`scripts/estado-travado/` e o índice `tutor-sessoes.json` não foram tocados; `casca.html` só pelo
gerador (2 passagens).

## 1. Linhas da fiel (`~/Developer/summa/desk`, arquivo:linha)

- `src/agents/service.cjs:37-46` `samePart` (toolCall por `id`, toolResult por `toolCallId`, texto
  por `text`, thinking por `thinking ?? text`, imagem por `source ?? data ?? attachment`).
- `src/agents/service.cjs:97-107` `tool_end`: imagens marcadas de `ler_pdf` com `marcas` viram
  `images` do evento e entram em `_rememberMarkedImages`.
- `src/agents/service.cjs:126-140` `_rememberMessage`: `findLastIndex` por `uuid`; sem achado,
  empurra; com achado, converte `content` texto puro em parte de texto, adiciona partes
  desconhecidas e atualiza `result`/`isError`/`endedAt` da `toolCall` conhecida.
- `src/agents/service.cjs:143-180` `_rememberMarkedImages`, `_attachPendingMarkedImages`,
  `_flushPendingMarkedImages`, `_isMarkedImageMessage`, `_insertMarkedImageMessage` (página marcada
  é mensagem própria do assistente, depois da chamada ou no fim; dedupe por chamada+fontes; pula
  mensagens marcadas já existentes na mesma posição).
- `src/pdf/marked-pages.mjs:37-41` `markOf` (`mesa-pdf-mark:<página>:<arquivo>` com `#call=` no
  fim); `:137-145` `markedImageMessage` (`role:'assistant'`, `content` de imagens com `source`
  `#call=<id>`, `timestamp`, `toolCallId`).
- `src/agents/service.cjs:294-295` `get_messages`: histórico do servidor popula `this.messages`
  quando vazio (ou quando o histórico é completo e maior/igual); `:382-405` `retryLastTurn` corta
  `previous.slice(0, index)` antes da última pergunta do aluno.

## 2. O que mudou no porte

Produto (fora testes/capturas/`casca.html`/este resultado): **132 inseridas e 16 removidas**
(148 linhas de diff) em 2 arquivos, abaixo de ~150.

- **`casca-real/turno-principal.mjs` (119 inseridas, 13 removidas):** o turno guarda
  `mensagens` (base do descritor/histórico + fala aceita) em vez de `base`/`fala`/`respostas`.
  Novos espelhos puros `mesmaParte` (`service.cjs:37-46`), `ehMarcaPdf`, `mensagemDeImagemMarcada`
  (`marked-pages.mjs:137-145`), `ehMensagemDeImagemMarcada`, `inserirImagemMarcada`,
  `lembrarMensagem` (`_rememberMessage`), `anexarImagensPendentes`.
  `aoEvento`: `tool_execution_end` com `images` marcadas guarda/insere a página marcada por
  `toolCallId` (pendente se a chamada ainda não está nas mensagens); `message_end` do assistente
  funde pelo mesmo `uuid` e anexa imagens pendentes; `agent_settled` descarrega pendentes no fim,
  grava a fase terminal e dobra `messages` no descritor, limpando o sidecar.
- **`casca-real/apoio-shim.mjs` (13 inseridas, 3 removidas):** `retryLastTurn` lê o histórico do
  servidor uma vez (lazy, antes do `revert/stage`) e, quando o descritor não tem `messages`
  (ausente ou vazio), usa esse histórico convertido como base em memória, como o `get_messages`
  fiel; depois corta antes da última pergunta do aluno como antes. Com descritor e histórico
  vazios, a base fica vazia como na fiel.
- **`tests/casca-turno-mensagens-fiel.test.mjs` (novo, 2 testes comportamentais pelo shim):**
  1. `message_end` com o mesmo `uuid` funde texto + `toolCall`, atualiza `result`/`isError`/
     `endedAt` e insere uma única mensagem de página marcada (`source` com `#call=call_1`) mesmo
     com `tool_end` repetido; 2. retry sem `messages` no descritor usa o histórico do servidor
     (Q1/A1/Q2/A2 → `stage` em Q2, base Q1/A1, descarta A2 antiga, grava Q2 refeita + A2 nova).
- **`casca.html`:** regenerado pelo gerador (2 passagens).

## 3. Vermelho → verde

- **Vermelho (produto da base `effa7910`, antes de implementar; `capturas-turno-mensagens-fiel/vermelho.txt`):**
  `node --test tests/casca-turno-mensagens-fiel.test.mjs` → `ℹ tests 2`, `ℹ pass 0`, `ℹ fail 2`,
  exit 1:
  - fusão/imagem marcada: `AssertionError [ERR_ASSERTION]: fala do aluno, mensagem fundida do
    assistente e página marcada` — `4 !== 3` (segundo `message_end` com mesmo uuid virava mensagem
    nova; nenhuma página marcada);
  - retry sem `messages`: `histórico anterior + pergunta refeita + resposta nova` — `2 !== 4`
    (base ficava vazia; descritor perdia Q1/A1).
- **Verde (produto implementado; `capturas-turno-mensagens-fiel/verde.txt`):**
  `node --test tests/casca-turno-mensagens-fiel.test.mjs` → `ℹ tests 2`, `ℹ pass 2`, `ℹ fail 0`,
  exit 0.
- Testes relacionados: `node --test tests/casca-turno-entrega-principal.test.mjs
  tests/casca-turno-sidecar-fiel.test.mjs tests/casca-turnos-conversa-fiel.test.mjs` → `ℹ tests 19`,
  `ℹ pass 19`, `ℹ fail 0`, exit 0 (`capturas-turno-mensagens-fiel/regressao-relacionados.txt`).

## 4. Gates

- `npm test` inteiro em bash (depois do gerador; `capturas-turno-mensagens-fiel/npm-test.txt`):
  `ℹ tests 1057`, `ℹ suites 9`, `ℹ pass 1054`, `ℹ fail 0`, `ℹ cancelled 0`, `ℹ skipped 3`,
  `duration_ms 121203.451541`, exit 0.
- `npm run check` (`capturas-turno-mensagens-fiel/check.txt`): `check: sintaxe ok em 410 arquivos.`,
  exit 0.
- `npm run verify:fidelidade` (`capturas-turno-mensagens-fiel/fidelidade.txt`):
  `verify:fidelidade: ok — 673 arquivos conferem com desk/src v1.5.3 (nenhum byte divergiu).`, exit 0.
- Gerador 2× (`node scripts/gerar-shim-casca.mjs`):
  `capturas-turno-mensagens-fiel/gerador-1.txt`: `gerar-shim-casca: CSP
  sha256-VDIsO4T0lBnuEnpSRLiB7oVJ4HDboPpsoEG4/uXfy5o= -> sha256-vX4JMx5SXYyf6baUxTxAYOiWS4P/AFaSlRzf3F+YNEM=
  (3 ocorrências)`; `gerador-2.txt`: `gerar-shim-casca: shim inalterado
  (sha256-vX4JMx5SXYyf6baUxTxAYOiWS4P/AFaSlRzf3F+YNEM=)`; `shasum -a 256 casca.html` =
  `a5ce4d28d79e32a65908f6ce78d32df0a58970ade6b37200d7ef4849a0bd31a3`
  (`capturas-turno-mensagens-fiel/gerador-sha256.txt`); `casca.html` commitado.
- Sem build `.app`, sem `test:janela`, sem abrir app/fiel, sem Rust tocado. Disco livre em `/` ao
  fim: 24 GiB (`df -h /`: 228Gi total, 13Gi usados, 24Gi disponíveis, 35% de capacidade; acima do
  piso de 14648438 KiB).

## 5. Lacunas e observações

- **Fallback do retry só quando o descritor não tem `messages`:** o porte não porta o efeito
  colateral de `get_messages` (`service.cjs:294-295`) de gravar o histórico do servidor no
  descritor no connect/openSession; o histórico do servidor é usado como base do retry quando
  `registro.messages` está ausente/vazio. Se o descritor já tem `messages`, a base continua sendo
  a do descritor (a fiel pode substituí-la pelo histórico do servidor quando `historyComplete !==
  false` e o histórico tem tamanho maior/igual; esse ramo não foi exercitado).
- **Descritor e histórico do servidor ambos vazios:** a base fica vazia e o retry recusa com
  `RETRY_NO_TURN`, como a fiel (`_lastUserIndex() < 0` em `service.cjs:359,390-391`).
- **Gravação imediata da imagem marcada:** a fiel chama `_saveMessages()` dentro de
  `_insertMarkedImageMessage` (`service.cjs:179`), gravando o descritor no meio do turno; o porte
  mantém as mensagens em memória e grava o descritor uma vez no `agent_settled`, como o desenho
  anterior desta fatia. O conjunto de dedupe das imagens marcadas é por turno no porte (na fiel é
  do serviço).
- **Anexos no retry a partir do histórico:** o caminho de retry reconstruído pelo histórico do
  servidor não resolve imagens/anexos da pergunta antiga (usa `files: []`), como já acontecia
  antes; só o texto/base de mensagens foi coberto.
- Sem dados reais, sem abrir app/fiel, sem rede, sem build, sem `test:janela`, sem subagentes,
  sem stash, sem push; nenhum arquivo proibido tocado.

Linha datada (17/12/2026): mensagens da conversa principal como `_rememberMessage` da fiel
(fusão por `uuid`, `samePart`, atualização de `toolCall`, imagens marcadas com pendências/dedupe)
e retry sem `messages` usando histórico do servidor implementados em `turno-principal.mjs` +
`apoio-shim.mjs`; vermelho 0/2 (`4 !== 3` e `2 !== 4`) → verde 2/2; `npm test` 1057/1054/0/3,
`check` 410, `fidelidade` 673, gerador 2× com 2ª passagem inalterada; commit local sem push.
