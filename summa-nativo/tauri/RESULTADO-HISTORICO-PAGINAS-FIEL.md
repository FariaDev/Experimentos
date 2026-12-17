# RESULTADO — histórico do servidor paginado como a fiel (historico-paginas-fiel)

Data: 17/12/2026. Worktree `/Volumes/Hd 1tb/summa-slices/turno-reabrir`, branch
`t3/historico-paginas-fiel` (criado de `a4704bb1`, `t3/turno-reabrir-fiel`). Pedido integral em
`/Volumes/Hd 1tb/summa-slices/orq5/pedido-historico-paginas-fiel.md`. Fiel só leitura em
`~/Developer/summa/desk`; sem dados reais, sem abrir app/fiel, sem rede real, sem build, sem
Rust/cargo, sem subagentes, sem stash, sem push, sem trailer. `ESTADO.md`, `PARIDADE.md`,
`casca-real/src`, `scripts/semente-*`, `scripts/guarda-sementes*`, `scripts/estado-travado/`,
`testes-janela/` e `node_modules/package*.json` não foram tocados; `casca.html` só pelo gerador
(2 passagens).

## 1. Linhas da fiel (`~/Developer/summa/desk`, arquivo:linha)

- **(a) Paginação — `src/agents/opencode-history.cjs:143-167` (`allMessages`):**
  - `HISTORY_MAX_PAGES = 200` (`:143`); `for (page = 0; page < HISTORY_MAX_PAGES; page++)` (`:158`).
  - Primeira página: `query = {order: 'asc'}` (`:157`) — **sem `limit` na query**; o
    `queryString` (`src/agents/opencode-http.cjs:55-58`) filtra valores vazios e codifica com
    `URLSearchParams`, então a URL é `?order=asc`.
  - Páginas seguintes: `query = {cursor: next}` (`:164`) — `order` não é repetido; a URL é
    `?cursor=<next codificado>`. `next` sai de `payload.cursor.next` (`nextCursor`, `:30-34`),
    só quando é string; vazio/ausente/não-string para a paginação.
  - `messageList` (`:17-22`) aceita lista crua ou `{data: [...]}`; itens das páginas são
    concatenados em ordem (`items.push(...messageList(response.payload))`, `:161`) e depois
    `normalizeHistory` (`src/agents/opencode-adapter.cjs:431`) ordena cronologicamente
    (`chronological`, `opencode-history.cjs:100-114`: por `time.created`, empate mantém a ordem
    do servidor, item sem carimbo fica colado no anterior).
  - Condição de parada: resposta não-`ok` (`if (!response.ok) break;`, `:160`), `next` vazio
    (`:163`) ou fim do laço nas 200 páginas (`:158`). No teto de 200 o laço sai e devolve os itens
    já lidos mesmo com `cursor.next` pendente; não há marca de incompleto.
  - Erro no meio: resposta HTTP não-ok (`response.ok === false`) **para e devolve o parcial** já
    acumulado; exceção de transporte em `request` **propaga** (não há try/catch em `allMessages`),
    `history()` rejeita e `get_messages` (`src/agents/service.cjs:294-295`) faz
    `adapter.history().catch(() => [])`, ficando com lista vazia (local preservado). O
    `OpenCodeAdapter` **não marca `historyComplete = false`** em lugar nenhum
    (`opencode-adapter.cjs:429-433` só combina `normalizeHistory` + `visibleHistory` +
    `reinsertMarkedImages`).
- **(b) Guarda — `src/agents/service.cjs:294-295` (`get_messages`):** só substitui
  `this.messages` quando `list.length && (!this.messages.length || (this.adapter.historyComplete
  !== false && list.length >= this.messages.length))`.
- **(c) No porte:** `historicoConvertido` (`apoio-shim.mjs:668-671` antes) lia uma página só
  (`GET /message?limit=100`); a mesma leitura de uma página existia no fallback do `exportChat`
  (`apoio-shim.mjs:1175`) e no `historicoPrincipal` do lateral (`shim-boot.mjs:1044`).

## 2. O que mudou no porte

Produto (fora testes/capturas/`casca.html`/este resultado): **70 linhas inseridas e 9
removidas** em 2 arquivos.

- **`casca-real/apoio-shim.mjs` (60 inseridas, 6 removidas):**
  - `lerHistoricoPaginadoTutor(tutorHttp, serverId)` exportado (`:393-432`): espelho de
    `allMessages` — primeira página `order=asc`, seguintes `cursor=<next>` via
    `URLSearchParams`, `messageList`/`nextCursor` fiéis, teto `LIMITE_PAGINAS_HISTORICO = 200`
    (`:393`). Devolve `{itens, completo}`; resposta não-200 para e devolve parcial com
    `completo: false`; teto com `cursor.next` pendente devolve `completo: false`.
  - `historicoConvertido` (`:710-720`): usa o paginador, guarda
    `historicoServidorCompleto` (`:707`) e converte `{data: itens}` uma vez; exceção de
    transporte vira `[]` com `completo: false` (como o `catch(() => [])` do `get_messages` fiel).
  - `historicoDaSessaoCompleto` (`:723-727`): agora exige `historicoServidorCompleto` além do
    `deps.historicoCompleto` (o override da fatia anterior continua valendo).
  - Método `historicoDoServidorCompleto` (`:908`) exposto para o shim boot fiar a guarda.
  - Fallback do `exportChat` (`:1227-1234`) usa o mesmo paginador e recusa exportar com
    paginação incompleta/erro (`registroIndisponivel`), em vez de ler uma página só.
- **`casca-real/shim-boot.mjs` (10 inseridas, 3 removidas):**
  - Importa `lerHistoricoPaginadoTutor` (`:13`); `historicoPrincipal` do lateral (`:1043-1046`)
    pagina pelo mesmo helper.
  - Passa `historicoCompleto: () => historicoCompletoDoTutorTela()` a `criarMetodosTutor`
    (`:4647`), com o sinal exposto pelo tutor ligado depois de criar o `deskReal`
    (`:4159`, `:4895`).
- **`tests/casca-historico-paginas-fiel.test.mjs` (novo, 252 linhas, 3 testes comportamentais
  pelo `shim-boot`/`window.desk` com `casca_tutor_http` fake em memória):**
  1. `connect lê 250 mensagens em 3 páginas seguindo cursor.next com order=asc na primeira`:
     confere 250 mensagens na tela, ordem `M001…M250` igual à concatenação ascendente da fiel,
     descritor com 250 e as 3 URLs recebidas pelo servidor (`?order=asc`, `?cursor=c2`,
     `?cursor=c3`).
  2. `erro na 2ª página devolve o parcial com local vazio e o histórico incompleto preserva o
     local`: 1ª página 100 + erro HTTP 500 na 2ª; com local vazio devolve o parcial de 100 e para
     em 2 requisições; com 2 mensagens locais, o parcial de 100 não substitui nem grava no
     descritor (guarda `historicoCompleto`); quando o servidor volta a responder as 3 páginas, a
     leitura completa substitui o local e zera o sinal.
  3. `teto de 200 páginas corta cursor.next repetido e marca histórico incompleto`: cursor
     repetido faz exatamente 200 requisições (`order=asc`, depois `cursor=loop`), corta no teto,
     marca incompleto e preserva 1 mensagem local contra o parcial maior.
- **`casca.html`:** regenerado pelo gerador (2 passagens); sha256
  `01d84c7304db65d71c32b4d4eaeeeaa2e882dfc3e5be9d22e4734ea691f943c8`.

## 3. Vermelho → verde

- **Vermelho (produto da base `a4704bb1`, só o teste novo presente;
  `capturas-historico-paginas-fiel/vermelho.txt`):**
  `node --test tests/casca-historico-paginas-fiel.test.mjs` → `ℹ tests 3`, `ℹ pass 0`,
  `ℹ fail 3`, exit 1:
  - item 1: `AssertionError [ERR_ASSERTION]: as 3 páginas chegam inteiras à tela`,
    `100 !== 250`;
  - item 2: `AssertionError [ERR_ASSERTION]: para no erro da 2ª página, sem pedir a 3ª`,
    `1 !== 2` (a base lia uma página só);
  - item 3: `AssertionError [ERR_ASSERTION]: para no teto de HISTORY_MAX_PAGES da fiel (200
    páginas)`, `1 !== 200`.
- **Verde (`capturas-historico-paginas-fiel/verde.txt`):**
  `node --test tests/casca-historico-paginas-fiel.test.mjs` → `ℹ tests 3`, `ℹ pass 3`,
  `ℹ fail 0`, `ℹ duration_ms 2271.131625`, exit 0.
- **Regressão relacionada (`capturas-historico-paginas-fiel/regressao-relacionados.txt`):**
  `node --test` em `casca-historico-paginas-fiel`, `casca-turno-reabrir-fiel`,
  `casca-turno-historico-fiel`, `casca-b11-r8-popular-historico`,
  `casca-turno-entrega-principal`, `casca-turno-sidecar-fiel`, `casca-turnos-conversa-fiel`,
  `casca-b11-biblioteca-restante`, `casca-b11-exportchat`, `casca-descritor-lateral-fiel` e
  `casca-descritor-conversa-fiel` → `ℹ tests 56`, `ℹ pass 56`, `ℹ fail 0`, exit 0.

## 4. Gates

- `npm test` inteiro em bash (`capturas-historico-paginas-fiel/npm-test.txt`): `ℹ tests 1066`,
  `ℹ suites 9`, `ℹ pass 1063`, `ℹ fail 0`, `ℹ cancelled 0`, `ℹ skipped 3`,
  `duration_ms 42802.608584`, exit 0.
- `npm run check` (`capturas-historico-paginas-fiel/check.txt`): `check: sintaxe ok em 413
  arquivos.`, exit 0 (412 anteriores + o teste novo).
- `npm run verify:fidelidade` (`capturas-historico-paginas-fiel/fidelidade.txt`):
  `verify:fidelidade: ok — 673 arquivos conferem com desk/src v1.5.3 (nenhum byte divergiu).`,
  exit 0.
- Gerador 2× (`node scripts/gerar-shim-casca.mjs`):
  `capturas-historico-paginas-fiel/gerador-1.txt`: `gerar-shim-casca: CSP
  sha256-0RYsaegufu10szaUueQ5Q89JYKWG5CwHKpkf6cmIApg= -> sha256-QNcVa14+La8V14F0u7lZhLN6I7nLxkjHsIHC7H4fe0Q=
  (3 ocorrências)`, exit 0; `gerador-2.txt`: `gerar-shim-casca: shim inalterado
  (sha256-QNcVa14+La8V14F0u7lZhLN6I7nLxkjHsIHC7H4fe0Q=)`, exit 0;
  `gerador-sha256.txt`: `01d84c7304db65d71c32b4d4eaeeeaa2e882dfc3e5be9d22e4734ea691f943c8  casca.html`.
- Sem build `.app`, sem `test:janela`, sem abrir app/fiel, sem Rust tocado, sem cargo. Disco
  livre em `/` ao fim: 20 GiB (`df -h /`: 228Gi total, 13Gi usados, 20Gi disponíveis, 39% de
  capacidade), acima do piso de 15 GB.

## 5. Lacunas e observações

- **Sinal de incompleto:** a fiel não marca `historyComplete = false` (nem em erro de página
  nem no teto de 200); ela devolve o parcial em resposta não-ok e o serviço decide só por
  tamanho. O porte, como pedido, liga o sinal de paginação incompleta à guarda `historicoCompleto`:
  em erro não-ok/transporte ou teto com cursor pendente, `completo` vira `false` e um local não
  vazio não é substituído pelo parcial. Com local vazio o parcial continua sendo aceito, como na
  fiel. Essa é a única divergência deliberada de comportamento em relação ao adaptador fiel.
- **Ordem:** a paginação preserva a ordem recebida nas páginas (`order=asc` + concatenação),
  coberta pelo teste de 250 mensagens. A reordenação cronológica de `normalizeHistory`
  (`chronological`, para ids fora de ordem antigos) não foi portada nesta fatia; o
  `converterHistoricoTutor` continua convertendo na ordem recebida.
- **Outros leitores de histórico:** `historicoPrincipal` (digest do lateral) e o fallback do
  `exportChat` usam o mesmo paginador; `usoTutor` (`limit=50&order=desc`), a sonda de tinta
  (`limit=10&order=desc`) e `coletarTextoTutor` (`limit=50`, só fake) mantêm suas queries
  específicas, iguais às respectivas rotas fiéis. Não há teste novo dedicado a exportChat/lateral
  com múltiplas páginas; a regressão relacionada cobriu os fluxos existentes desses caminhos.
- **Sem prova real de servidor:** como o pedido proíbe rede real, a paginação foi provada só
  contra o servidor fake em memória; nenhum OpenCode real foi consultado.

Linha datada (17/12/2026): fiel `allMessages` (`opencode-history.cjs:143-167`) lida e portada
(`order=asc` + `cursor.next`, 200 páginas, parcial em não-ok, sem `historyComplete=false` na
fiel); porte liga o incompleto à guarda `historicoCompleto` via shim boot; 3 testes com servidor
fake (250 em 3 páginas, erro na 2ª página, teto de 200) vermelho 0/3 → verde 3/3; `npm test`
1066/1063/0/3, `check` 413, `verify:fidelidade` 673, gerador 2× inalterado; commit local sem
push.
