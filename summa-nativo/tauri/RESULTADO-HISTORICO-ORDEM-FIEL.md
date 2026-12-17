# RESULTADO — histórico sem sinal inventado e em ordem cronológica como a fiel (historico-ordem-fiel)

Data: 17/12/2026. Worktree `/Volumes/Hd 1tb/summa-slices/turno-reabrir`, branch
`t3/historico-ordem-fiel` (criado de `a93b3d7b`, `t3/historico-paginas-fiel`). Pedido
integral em `/Volumes/Hd 1tb/summa-slices/orq5/pedido-historico-ordem-fiel.md`. Fiel só
leitura em `~/Developer/summa/desk`; sem dados reais, sem abrir app/fiel, sem rede real,
sem build, sem Rust/cargo, sem subagentes, sem stash, sem push, sem trailer.
`ESTADO.md`, `PARIDADE.md`, `casca-real/src`, `scripts/semente-*`,
`scripts/guarda-sementes*`, `scripts/estado-travado/`, `testes-janela/` e
`node_modules/package*.json` não foram tocados; `node_modules` é o symlink da fase-1
(nenhum `npm install`/`npm ci`); `casca.html` só pelo gerador (2 passagens).

## 1. Linhas da fiel (`~/Developer/summa/desk`, arquivo:linha)

- **(a) `allMessages` — `src/agents/opencode-history.cjs:143-167`:**
  - `HISTORY_MAX_PAGES = 200` (`:143`); laço `for (let page = 0; page < HISTORY_MAX_PAGES; page += 1)`
    (`:158`); primeira página `query = {order: 'asc'}` (`:157`).
  - `if (!response.ok) break;` (`:160`): resposta não-ok **para e devolve o parcial** já lido.
  - `items.push(...messageList(response.payload))` (`:161`); `nextCursor` (`:162-164`, `:30-34`);
    `return items` (`:166`). Não há try/catch: exceção de transporte propaga.
  - No teto de 200 páginas com `cursor.next` pendente, o laço termina e devolve os itens lidos
    **sem marca de incompleto** (`:166`). `historyComplete = false` não existe no adaptador
    OpenCode (`src/agents/opencode-adapter.cjs:429-433` só combina `normalizeHistory` +
    `visibleHistory` + `reinsertMarkedImages`).
- **(b) Ordenação — `src/agents/opencode-history.cjs:58-68, 91-109, 118-141`:**
  - `positiveStamp` (`:58-62`): `Number(value)` finito e `> 0`, senão `0` (0 não é instante).
  - `createdStamp` (`:64-68`): `positiveStamp(time.created) || positiveStamp(item.timestamp)`.
  - `chronological` (`:91-109`, chamada por `normalizeHistory` em `:120`):
    - percorre a lista na ordem do servidor guardando o último carimbo positivo (`anterior`);
    - item com carimbo atualiza `anterior` e usa o próprio carimbo; item **sem carimbo herda
      `anterior`** (fica colado no anterior; antes do primeiro carimbo, chave `0`);
    - `sort((left, right) => left.stamp - right.stamp || left.index - right.index)`: ordena por
      carimbo crescente e **empate mantém a ordem do servidor** (índice original);
    - `normalizeHistory` (`:118-141`) também usa `createdStamp` para o `timestamp` exibido
      (`:135-136`) — o carimbo próprio do item, não o herdado na ordenação.
- **(c) Guarda — `src/agents/service.cjs:294-295`:** `get_messages` faz
  `const list = await this.adapter.history().catch(() => [])` e só substitui `this.messages`
  com `list.length && (!this.messages.length || (this.adapter.historyComplete !== false && list.length >= this.messages.length))`.
  Como o adaptador OpenCode nunca marca `historyComplete = false`, a guarda real é: local vazio
  aceita; local não vazio só substitui com servidor **maior ou igual**; exceção de transporte vira
  `[]`.
- **(d) Leitores do porte (referência):** o fiel `sidechat-host.cjs:22-51` (`mainHistoryLines`)
  lê o descritor nativo da principal; `chat-export-host.cjs:56-65` também exporta do descritor.
  No porte, `historicoPrincipal` e o fallback do `exportChat` (quando o descritor não tem
  `messages`) continuam lendo o servidor paginado como antes; esta fatia os alinhou ao
  `allMessages`/`chronological` e lhes deu testes dedicados.

## 2. O que mudou no porte

Produto (fora testes/capturas/`casca.html`/este resultado): **50 linhas inseridas e 36
removidas** em 3 arquivos.

- **`casca-real/apoio-shim.mjs` (17 inseridas, 25 removidas):**
  - `lerHistoricoPaginadoTutor` (`:419-431`): agora devolve `Promise<unknown[]>` como
    `allMessages`; resposta não-ok faz `break` e devolve o parcial; exceção propaga; teto de 200
    faz o laço terminar e devolve os itens sem `completo`.
  - `historicoConvertido` (`:710-716`): sem `historicoServidorCompleto`; chama o paginador e
    converte; exceção vira `[]` (espelho de `adapter.history().catch(() => [])` em `get_messages`).
  - `historicoDaSessaoCompleto` (`:719-722`): mantém só o override opcional
    `deps.historicoCompleto` (default completo, como o adaptador OpenCode fiel); sem sinal de
    paginação.
  - Removido `historicoDoServidorCompleto` do objeto retornado.
  - Fallback do `exportChat` (`:1220-1226`): usa o paginador; resposta não-ok entra como parcial
    (sem recusa inventada por `completo:false`); exceção de transporte continua virando
    `registroIndisponivel` (comportamento anterior para servidor inalcançável).
- **`casca-real/shim-boot.mjs` (1 inserida, 9 removidas):**
  - `historicoPrincipal` (`:1043-1045`) convertido direto da lista devolvida pelo paginador.
  - Removidos `historicoCompletoDoTutorTela`, a injeção
    `historicoCompleto: () => historicoCompletoDoTutorTela()` em `criarMetodosTutor` e a
    atribuição final que ligava a guarda ao sinal de paginação.
- **`casca-real/tutor-fake.mjs` (32 inseridas, 2 removidas):**
  - Porte de `positiveStamp`/`createdStamp`/`chronological` como `carimboPositivo` (`:863-866`),
    `carimboDaCriacao` (`:869-872`) e `ordenarCronologicamente` (`:881-891`), com as linhas da
    fiel (`:58-68`, `:91-109`, `:120`): critério por carimbo, empate por índice original, sem
    carimbo herda o anterior (primeiro bloco em 0), `0` não é instante.
  - `converterHistoricoTutor` (`:908-910`): percorre `ordenarCronologicamente(lista)` e usa
    `carimboDaCriacao(bruto)` para o `timestamp` exibido (`time.created` com fallback
    `item.timestamp`), preservando o resto do formato que o renderer/descritor consomem.
- **Testes:**
  - `tests/casca-historico-paginas-fiel.test.mjs` (atualizado, 3 testes): o 2º agora prova que
    erro na 2ª página devolve o parcial e que, sem `historyComplete=false`, o parcial maior/igual
    substitui o local pequeno (e preserva local maior, e transport exception vira `[]`); o 3º
    prova que o teto de 200 devolve o parcial de 200 itens lidos sem marcar incompleto (substitui
    local de 1; local de 250 preserva). O fake ganhou `falharTransportePagina`.
  - `tests/casca-historico-ordem-fiel.test.mjs` (novo, 293 linhas, 4 testes comportamentais pelo
    `shim-boot`/`window.desk`):
    1. `histórico fora de ordem sai como chronological…`: 3 páginas com `J,A,B,C,D,E,F,G,H,I`,
       tempos fora de ordem, item com `timestamp`, itens sem tempo, `time.created: 0` e empate;
       espera `J,B,C,F,D,E,G,H,I,A` e timestamps próprios (sem herdar no campo exibido).
    2. `historicoPrincipal do lateral lê 3 páginas e ordena como chronological`: 105 mensagens em
       3 páginas, com `M000` (mais nova) na 1ª página; o digest do lateral (`sidechatOpen`)
       contém as 12 últimas em ordem cronológica (`M094..M104, M000`) e o servidor recebeu
       `?order=asc`, `?cursor=c2`, `?cursor=c3`.
    3. `fallback do exportChat pagina por cursor.next e exporta em ordem cronológica`: descritor
       sem `messages`, 6 mensagens em 3 páginas fora de ordem; o Markdown sai
       `P2,P5,P3,P4,P6,P1` e as 3 URLs foram pedidas.
    4. `fallback do exportChat com erro na 2ª página exporta o parcial…`: 1ª página lida, HTTP
       500 na 2ª → exporta `P1,P2` e para em 2 requisições; exceção de transporte mantém
       `registroIndisponivel`.
- **`casca.html`:** regenerado pelo gerador (2 passagens); sha256
  `9b408fc59961920ad1fe85d48cf3801e3ea3da46727a3d421ea15b8f45356fad`.

## 3. Vermelho → verde

- **Vermelho (produto ainda em `a93b3d7b`, só os testes novos/atualizados presentes;
  `capturas-historico-ordem-fiel/vermelho.txt`):**
  `node --test tests/casca-historico-ordem-fiel.test.mjs tests/casca-historico-paginas-fiel.test.mjs`
  → `ℹ tests 7`, `ℹ pass 1`, `ℹ fail 6`, `exit=1`:
  - cronológico: `actual ['J','A','B','C','D','E','F','G','H','I']` vs
    `expected ['J','B','C','F','D','E','G','H','I','A']` (sem `chronological`);
  - `historicoPrincipal`: digest trazia `M093..M104` em vez de `M094..M104, M000`;
  - fallback `exportChat` ordem: `['P1','P2','P3','P4','P5','P6']` vs
    `['P2','P5','P3','P4','P6','P1']`;
  - fallback `exportChat` erro na 2ª página: lançou `O registro desta sessão está indisponível…`
    (recusa inventada por `completo:false`);
  - erro na 2ª página: com local de 2 mensagens, devolveu `['L1 local','L2 local']` e preservou
    o local, em vez de substituir pelo parcial de 100 (marcação inventada de incompleto);
  - teto de 200: devolveu `['L local']` preservado, em vez de `['S paginado']` (parcial lido sem
    marca de incompleto, 200 >= 1).
- **Verde (`capturas-historico-ordem-fiel/verde.txt`):**
  `node --test tests/casca-historico-ordem-fiel.test.mjs tests/casca-historico-paginas-fiel.test.mjs`
  → `ℹ tests 7`, `ℹ pass 7`, `ℹ fail 0`, `ℹ duration_ms 3055.711792`, `exit=0`.
- **Regressão relacionada (`capturas-historico-ordem-fiel/regressao-relacionados.txt`):**
  `node --test` em `casca-historico-ordem-fiel`, `casca-historico-paginas-fiel`,
  `casca-turno-reabrir-fiel`, `casca-turno-historico-fiel`, `casca-b11-r8-popular-historico`,
  `casca-turno-entrega-principal`, `casca-turno-sidecar-fiel`, `casca-turnos-conversa-fiel`,
  `casca-b11-biblioteca-restante`, `casca-b11-exportchat`, `casca-descritor-lateral-fiel`,
  `casca-descritor-conversa-fiel`, `casca-tutor-b11` e `casca-loja-principal-fiel` →
  `ℹ tests 75`, `ℹ pass 75`, `ℹ fail 0`, `ℹ duration_ms 32342.809667`, `exit=0`.

## 4. Gates

- `npm test` inteiro em bash (`capturas-historico-ordem-fiel/npm-test.txt`): `ℹ tests 1070`,
  `ℹ suites 9`, `ℹ pass 1067`, `ℹ fail 0`, `ℹ cancelled 0`, `ℹ skipped 3`,
  `duration_ms 176690.059458`, `exit=0` (1066 anteriores + 4 do teste novo).
- `npm run check` (`capturas-historico-ordem-fiel/check.txt`): `check: sintaxe ok em 414
  arquivos.`, `exit=0` (413 anteriores + o teste novo).
- `npm run verify:fidelidade` (`capturas-historico-ordem-fiel/fidelidade.txt`):
  `verify:fidelidade: ok — 673 arquivos conferem com desk/src v1.5.3 (nenhum byte divergiu).`,
  `exit=0`.
- Gerador 2× (`node scripts/gerar-shim-casca.mjs`):
  `capturas-historico-ordem-fiel/gerador-1.txt`: `gerar-shim-casca: CSP
  sha256-QNcVa14+La8V14F0u7lZhLN6I7nLxkjHsIHC7H4fe0Q= ->
  sha256-yOkT5J+AXwsg1HWIdtzRBZrYRGkoe225BEEfy4EAMxo= (3 ocorrências)`, `exit=0`;
  `gerador-2.txt`: `gerar-shim-casca: shim inalterado
  (sha256-yOkT5J+AXwsg1HWIdtzRBZrYRGkoe225BEEfy4EAMxo=)`, `exit=0`;
  `gerador-sha256.txt`: `9b408fc59961920ad1fe85d48cf3801e3ea3da46727a3d421ea15b8f45356fad  casca.html`.
- Sem build `.app`, sem `test:janela`, sem abrir app/fiel, sem Rust tocado, sem cargo.
  Disco livre em `/` ao fim: 41 GiB (`df -h /`: 228Gi total, 13Gi usados, 41Gi disponíveis,
  24% de capacidade).

## 5. Lacunas e observações

- **Sem servidor real:** como o pedido proíbe rede, paginação, ordem cronológica e parcial
  foram provados só contra o servidor fake em memória; nenhum OpenCode real foi consultado.
- **`historicoPrincipal` e fallback do `exportChat` são caminhos do porte:** a fiel lê o
  descritor nativo para o digest do lateral (`sidechat-host.cjs:22-51`) e para exportar
  (`chat-export-host.cjs:56-65`); o porte mantém o fallback de ler o servidor paginado quando
  o descritor não tem `messages`. Ambos seguem `allMessages`/`chronological` e agora têm teste
  dedicado com várias páginas; não foram trocados para leitura de descritor nesta fatia.
- **Exceção no fallback do `exportChat`:** resposta HTTP não-ok devolve o parcial e exporta o
  que foi lido (como `allMessages`); exceção de transporte continua recusando com
  `registroIndisponivel`. Na fiel esse fallback de servidor não existe (o export lê o
  descritor), então esse tratamento de erro de rede é do porte.
- **`deps.historicoCompleto`:** o override opcional de `criarMetodosTutor` continua existindo
  (default completo; serve ao teste de `historyComplete=false` da fatia anterior e a um
  adaptador que marque `false`); o shim boot não o injeta mais e o adaptador OpenCode fiel
  nunca marca `false`.
- **Conversão:** `converterHistoricoTutor` aplica `chronological` à lista crua antes de montar
  as bolhas e usa o carimbo próprio (`createdStamp`) no `timestamp`; o `normalizeHistory` fiel
  completo (`casca-real/src/agents/opencode-history.cjs`) permanece intocado por ser espelho
  verificado por `verify:fidelidade`.
- **Tempo do `npm test`:** a execução levou 176,7 s na máquina compartilhada (outras worktrees
  rodando `npm test` em paralelo), acima dos ~43 s da fatia anterior; tudo passou (1070/1067/0/3).

Linha datada (17/12/2026): sinal inventado de incompleto removido (`lerHistoricoPaginadoTutor`
devolve parcial de `allMessages` sem `completo`; exceção → `[]` em `get_messages`; guarda
`historicoCompleto` sempre completa para OpenCode); `chronological` (`opencode-history.cjs:91-109`,
`:58-68`, `:120`) portado em `tutor-fake.mjs`; testes dedicados de `historicoPrincipal` (3
páginas) e fallback do `exportChat` (3 páginas + parcial na 2ª página); vermelho 1/6 → verde 7/7,
relacionados 75/75, `npm test` 1070/1067/0/3, `check` 414, `verify:fidelidade` 673, gerador 2×
inalterado (`shim inalterado`), `casca.html` sha256 `9b408fc5…`; commit local sem push.
