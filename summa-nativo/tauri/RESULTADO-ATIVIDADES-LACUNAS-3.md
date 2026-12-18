# Resultado — atividades-lacunas-3 (18/12/2026)

Worktree `/Volumes/Hd 1tb/summa-slices/xournal-captura-fix`, branch
`t3/atividades-lacunas-3` criada em `2535b1f1`. Sem subagentes, `npm install`,
app/captura, dados reais, `casca-real/src` editado, PARIDADE/ESTADO alterados
ou trailer. `allowSender` ficou como aceito; `shim-boot.mjs` (motivos do
`invalidarConnect`) e a linha de `cardConclude` não foram tocados (as únicas
edições em `shim-boot.mjs` são imports/tradução de erro em `aoPedidoMesa`,
`publishPreviewResult` e as duas fábricas de erro de peça).

## Commits (um por item com mudança)

- `35c7e62b51ba742fa0955b4659c6fd025db74c58` — fusão com o legado fiel (ordem,
  metadados do item, hash estrito, estado e revisão sem tocar no legado).
- `ab637a49481cceef65a4a306f6329c6f5d7d4ed2` — formato de erro da leitura dos
  comandos Rust: UTF-8 lossy como Node e sem teto de leitura (erro vira
  `ActivityStoreError('CORRUPT')` `err.activity.corruptFile`).
- `2d391c2cf345a6a02900ebf72da0ba95024281a4` — textos de catálogo traduzidos no
  boundary do tutor (idioma do tutor), sem mudar os canais já localizados da UI.
- `648c247b034121902491f8d2025e8f815396b1df` — `casca.html` regenerado pelo
  gerador oficial 2×: 1ª `CSP sha256-j3nOuI47y5ZuBA6EAiTJvRmXJaVIIPOFDkImFzEoIB4=
  -> sha256-Q1cNRMhYmYuLWoeanwui/UgWiaoPM5hlt4xR3wj6Ljw= (3 ocorrências)`; 2ª
  `shim inalterado (sha256-Q1cNRMhYmYuLWoeanwui/UgWiaoPM5hlt4xR3wj6Ljw=)`.
- Relatório: `atividades-lacunas-3: relatório` (este arquivo; sha registrado no
  fechamento).

## Tabela de itens

| item | 1.5.3 arquivo:linha | diferença real? | feito / sem mudança / lacuna |
|---|---|---|---|
| fusão com o legado | `desk/activity-store.cjs:427-446` (`list` ordena `createdAt` desc, `read`), `:452-530` (`publish`/revisão), `:533-568` (`stateGet`/`stateSave`, hash estrito), `:257-287,338-347,396-410` (arquivos/erros); `desk/activity-host.cjs:75-85,105-136,167-181` | **sim** (dado/ordem/erro): itens legados vinham na ordem do índice, sem `heights`/`callRef` e com `courseId`/`scopeRef` extras; `stateGet` aceitava hash ausente; `stateSave` e revisão de item legado falhavam `MISSING` | **feito** (`35c7e62b`; corrigido em `atividades-legado-lugar`): loja única na pasta original da 1.5.3, ordenada `createdAt` desc; metadados do índice preservados; `stateGet` exige hash string igual (`STALE`); a loja traduz `legado:<rel>` para `<casca>/<rel>` (identidade `rel:<rel>`) e grava `state.json`/`docs/*.json`/`index.json` na pasta original, sem cópia nem fusão e sem tocar em `activities.json`; detalhes e prova byte a byte em `RESULTADO-ATIVIDADES-LEGADO-LUGAR.md` |
| `dirCache` | `desk/activity-store.cjs:313,365-390` | **não** observável | **sem mudança**: cache hit revalida `existsSync(cached)` + `indexMatches` (`:370-373`), a ordem canônica→legada→varredura é a mesma do porte (`cartao-atividades-shim.mjs:709-732,605-616`); só muda quantidade de leituras. Prova abaixo |
| formato de erro dos comandos Rust | `desk/activity-store.cjs:257-263` (`readJson`: JSON inválido → `ActivityStoreError CORRUPT corruptFile`; `fs.readFileSync(...,'utf8')` lossy), `:267-287,338-347,396-410` | **sim** em arquivo ilegível: UTF-8 inválido/tamanho viravam erro cru do comando Rust (sem `code`, texto `casca_atividade_loja_ler_index: …`) em vez de `CORRUPT corruptFile` | **feito** (`ab637a49`): `atividade_loja.rs:85-90` decodifica UTF-8 lossy e não aplica teto de leitura; `JSON.parse` do shim devolve o `ActivityStoreError('CORRUPT')` do catálogo. Validações do Rust (`casca_atividade_loja: recebido …; esperado …`) seguem o formato dos outros módulos e são inalcançáveis pelo JS (pasta 24hex, id/versão validados no shim, escrita por `JSON.stringify`); erro cru de SO em falha de I/O continua texto do SO/Rust, sem contrato de código usado pelo chamador (mesma classe de falha da 1.5.3, mensagem crua do SO varia por plataforma) — ressalva registrada |
| textos marcados | `desk/activity-bridge.cjs:341` (`tutorText(error.message)`), `desk/language-host.cjs:48`, `desk/tests/activity-bridge.test.mjs:319-340` (#43), `desk/src/i18n.mjs:258-262` (renderer traduz marcada), `desk/src/activity.mjs:266-270`; `boot-host.mts:259` (documento/avisos da peça usam idioma da UI) | **sim** para o tutor quando `tutorLanguage` difere do idioma da UI: o porte pré-localizava pelo idioma da UI e o tutor recebia o erro no idioma errado (ex.: tutor `en` recebia pt-BR) | **feito** (`2d391c2c`): erros de catálogo de atividade/peça guardam chave+argumentos e `traduzirErroAtividade` re-renderiza no idioma do tutor em `aoPedidoMesa` (`shim-boot.mjs:4285`) e `publishError` (`:4021`); argumentos que na 1.5.3 são texto já renderizado (motivos do kit em `pieceBlocked`, `reasons`) seguem no idioma da UI (`boot-host.mts:259`); canais do renderer continuam no idioma da UI. Texto visível é o mesmo; a representação interna crua continua pré-localizada (não observável por usuário/tutor) |
| `stateGet` sem clone | `desk/activity-store.cjs:533-542,314-317,394-410,257-263`; `desk/src/activity.mjs:281-284` | **não** observável no fluxo normal | **sem mudança**: prova abaixo |
| `piece-inspect` sem captura da folha | `desk/activity-host.cjs:198-214` (`viewPiece` chama `inspectPiece(..., capture:true)`); `desk/activity-preview.cjs:174-236` (janela oculta, `quadroReview`/`quadroSheet`, `quadrosChave`, `capturePage`, `screenshot`); `desk/src/extensions/summa-mcp/tools.mjs:125-135` (devolve imagem + texto) | **sim** (tutor não recebe o PNG da folha de quadros-chave; `ver_peca` só devolve texto) | **lacuna** (só descrita, não implementada, conforme pedido): abaixo |
| `allowSender` | `desk/activity-host.cjs:188-197` | já aceito como diferença técnica | **não mexido** |

## 1. Fusão com o legado (`35c7e62b`)

- 1.5.3: `list` ordena `createdAt` desc (`desk/activity-store.cjs:427-433`);
  `read` devolve item do índice + spec do doc (`:437-446`); `stateGet` exige
  `typeof hash === 'string' && hash === item.hash` (`:533-535`); `stateSave`
  grava `state.json` (`:546-568`); `publish` revisa no mesmo índice
  (`:476-498`).
- **Correção (`atividades-legado-lugar`, prova em `RESULTADO-ATIVIDADES-LEGADO-LUGAR.md`)**:
  a cópia em `activities/<hash(id:legado:…)>/` descrita em `35c7e62b` foi
  removida. A loja traduz `legado:<rel>` num ponto só para `<casca>/<rel>`
  antes de calcular a identidade portátil (`rel:<rel>`); lista, leitura,
  estado e revisão usam a mesma pasta original da 1.5.3, sem fusão de listas e
  sem `lerAtividadesLegadas` na fiação do cartão.
- Teste de `35c7e62b` (histórico; ajustado em `atividades-legado-lugar`):
  `tests/casca-atividades-lacunas-3-legado.test.mjs` com loja legada
  sintética (`criarLojaAtividadesFake`): índice corrompido em outra pasta, doc
  ilegível no mesmo diretório, conflito de id, `heights`/`callRef`, ordem,
  hash, estado e revisão. **Vermelho** (`atividades-lacunas-3-legado-vermelho.log`): `tests 6`,
  `pass 0`, `fail 6` — `heights`/`callRef` ausentes, ordem
  `['act-novo1','act-legado2','act-legado1','act-conflito1']` em vez de
  `createdAt` desc, `stateGet` sem hash não rejeitou, `stateSave` e revisão
  `MISSING`, e conflito/ilegível fora da ordem esperada. **Verde** dos novos +
  vizinhos de atividades/peça/leitor (`atividades-lacunas-3-legado-verde-parcial.log`):
  `tests 71`, `pass 71`, `fail 0`.

## 2. `dirCache` (sem mudança)

- 1.5.3: `dirCache` (`desk/activity-store.cjs:313`) só é consultado com
  `existsSync(cached) && indexMatches(cached, …)` (`:365-373`); na ausência
  testa canônica (`sessionKey`), legada (`legacyKey`) e varredura limitada
  (`:374-392`), exatamente a ordem do porte (`localizarPastaAtividade`,
  `cartao-atividades-shim.mjs:709-732`; `matchesIndiceAtividade`,
  `:647-658`). `indexMatches` lê/valida o índice a cada uso também no cache hit,
  então caminho escolhido, itens lidos, ordem e erros (`CORRUPT`/`empty`) são
  os mesmos; a diferença é só a quantidade de comandos `ler_index`/
  `listar_pastas`. Único caso teórico divergente é outro escritor criar a pasta
  canônica durante a mesma vida do processo com a pasta em cache ainda válida
  (o cache 1.5.3 manteria a antiga até `indexMatches` falhar); não é fluxo de
  usuário/tutor nem é produzido pela loja (single writer). Não implementado.

## 3. Formato de erro dos comandos Rust (`ab637a49`)

- 1.5.3 `readJson` (`desk/activity-store.cjs:257-263`) lê com
  `fs.readFileSync(file,'utf8')` (bytes inválidos viram U+FFFD), e JSON inválido
  vira `ActivityStoreError('CORRUPT', err.activity.corruptFile, {file,cause})`.
  O Rust lia UTF-8 estrito e tinha teto de 8 MiB na leitura (`atividade_loja.rs`
  antigo 79-96), devolvendo `Err` cru
  `casca_atividade_loja_ler_index: … não é UTF-8 …`/`recebido N bytes…`.
- Teste Rust novo `atividade_loja::testes::le_utf8_invalido_como_node_e_sem_teto_de_leitura`
  (`atividade_loja.rs:304`). **Vermelho**
  (`atividades-lacunas-3-rust-vermelho.log`): `FAILED`,
  `called Result::unwrap() on an Err value: "casca_atividade_loja_ler_index: index.json não é UTF-8; esperado JSON em texto."`
  (`4 passed; 1 failed`). **Verde**
  (`atividades-lacunas-3-rust-verde.log`): `5 passed; 0 failed`.
- Correção: `ler_texto` usa `String::from_utf8_lossy` e devolve o texto
  completo (sem teto de leitura); o `lerJsonAtividade` do shim já lança o
  `CORRUPT corruptFile` fiel. `MAX_ARQUIVO_ATIVIDADE_BYTES` fica só na escrita
  (inalcançável pelo JS: tetos de spec/estado e `JSON.stringify`).
  Validações de pasta/id/versão/JSON do Rust seguem o formato
  `casca_atividade_loja: recebido {valor}; esperado {formato}` dos módulos
  irmãos (`estudo.rs:57-60`, `conversas.rs:57-61`) e são inalcançáveis a partir
  do shim (pasta é hash 24hex, `validarIdVersaoAtividade` valida antes,
  `JSON.stringify` gera JSON válido). Em falha de I/O do SO o Rust devolve a
  mensagem crua do SO (`Permission denied (os error 13)`) como a 1.5.3 devolve
  a crua do Node (`EACCES: permission denied, open '…'`): mesmo erro de
  operação, texto de SO plataforma-dependente; nenhum chamador usa `code` de
  erro de I/O.

## 4. Textos marcados (`2d391c2c`)

- 1.5.3 lança `message(...)`/`uiMsg(...)` (U+E000) e traduz no consumo: o
  renderer com `t()`/`text()` pelo catálogo da UI (`desk/src/i18n.mjs:258-262`;
  `desk/src/activity.mjs:266-270` põe `reason` marcado em
  `t('activity.error.open', ...)`), e a ponte do tutor com `tutorText` no idioma
  do tutor (`desk/activity-bridge.cjs:341`; `desk/language-host.cjs:48`; teste
  #43 em `desk/tests/activity-bridge.test.mjs:319-340`). O documento da peça e
  os textos do kit (avisos de `pieceBlocked`) usam o idioma da UI
  (`desk/src/boot-host.mts:259`).
- Diferença real encontrada: o porte pré-localizava todos os erros por
  `idiomaAtividade` (= `idiomaPeca12` = UI). Com `uiLanguage: 'pt-BR'` e
  `tutorLanguage: 'en'`, `criar_atividade`/`criar_peca` recebiam o erro em
  pt-BR (o tutor em inglês, e vice-versa). O renderer continuava correto.
- Teste novo `tests/casca-atividades-lacunas-3-textos.test.mjs` no shim real em
  Node (dois boots: UI pt/tutor en e UI en/tutor pt-BR), exercitando
  `activity-publish`, `piece-publish` (campo e bloqueante), `activityRead` do
  renderer. **Vermelho** (`atividades-lacunas-3-textos-vermelho.log`):
  `actual: 'Atividade: title recebeu 5; esperado string(1..160).'`,
  `expected: 'Activity: title received 5; expected string(1..160).'` (`fail 1`).
  **Verde** (`atividades-lacunas-3-textos-verde.log`): `tests 1`, `pass 1`,
  `fail 0`; relacionados 88/88
  (`atividades-lacunas-3-textos-verde-relacionados.log`).
- Correção: `marcarErroCatalogo` guarda `chaveAtividade`/`argumentosAtividade`
  em todos os erros de catálogo de `cartao-atividades-shim.mjs` e `peca-shim.mjs`
  (inclusive `erroMensagemPeca` para `pieceRecording`/`pieceBlocked`);
  `traduzirErroAtividade(erro, idiomaTutorAtual())` re-renderiza no boundary do
  tutor (`shim-boot.mjs:4285`, `publishError` em `:4021`). Erros fora do
  catálogo (`invalidValue`, Rust/SO) passam intactos como o `tutorText` fiel.
  O motivo do `pieceBlocked` continua no idioma da UI (o wrapper vai no idioma
  do tutor), como a 1.5.3 (`boot-host.mts:259`).

## 5. `stateGet` sem clone (sem mudança)

- 1.5.3 `readStateFile` relê/parseia `state.json` por chamada
  (`desk/activity-store.cjs:394-410,257-263`) e `stateGet` devolve
  `entry.state`/`entry.updatedAt` (`:533-542`); no overlay devolve o objeto
  guardado (`:538-539`). O porte relê/parseia por chamada
  (`carregarStateAtividade`, `cartao-atividades-shim.mjs:744-760`) e faz
  `structuredClone` em `estadoDeItemArquivo` (`:788-794`); no overlay devolve o
  objeto guardado sem clone (`:1279-1283`).
- Prova de não observabilidade: o valor do disco é recém-criado por
  `JSON.parse` nas duas versões; `structuredClone` produz valor JSON
  profundamente igual (mesmas chaves/ordem/protótipos simples, `JSON.stringify`
  idêntico), só muda identidade de referência — e ninguém compara identidade: o
  renderer lê `result.state` (`desk/src/activity.mjs:281-284`) e o payload do
  iframe é reserializado (`JSON.parse(JSON.stringify(value))` em
  `activity-page-script.mjs`). Mutar o retorno não persiste em nenhum dos dois
  (o próximo get relê o disco). Só em `state.json` editado à mão fora do store
  (estado não-objeto/`updatedAt` não finito, impossível por `normalizeState`
  `activity-store.cjs:208-236`) o porte normaliza para `null`/`0`; o renderer
  já trata estado não-objeto/ausente como sem estado (`saved = result.state ?
  result.state : null` e `statePayload` descarta não-objeto). Nenhuma mudança.

## 6. `piece-inspect` sem captura da folha (lacuna descrita)

- 1.5.3 `viewPiece` (`desk/activity-host.cjs:198-214`) valida `pecaId`/inline/
  entradas e chama `inspectPiece(spec,{entradas,theme,width,capture:true})`
  (`:212`). `inspectPiece` (`desk/activity-preview.cjs:174-236`) abre a janela
  oculta com `{quadroReview:true, quadroSheet:capture, entradas}` (`:182`),
  espera `settle`, lê `quadroReview.passos/avisos/quadros`, e com `capture`
  redimensiona o iframe para a altura do conteúdo (teto `MAX_CAPTURE` 4000,
  mínimo 120), fixa `win.setContentSize(width, captured)`, espera 160 ms,
  `capturePage({x:0,y:0,width,height:captured})`, redimensiona se preciso e
  devolve `screenshot: {mimeType:'image/png', data: base64, width, height}`
  (`:199-218`). `theme`/`width` chegam por `pickPieceViewPayload`
  (`desk/activity-piece.cjs:53-62`; default width 800 em `:180`). A ferramenta
  `ver_peca` do MCP anexa `{type:'image', data, mimeType}` antes do texto
  (`desk/src/extensions/summa-mcp/tools.mjs:125-135`), e o descritor promete
  “um PNG com até 6 quadros-chave”
  (`desk/src/extensions/mesa-peca/guide.mjs:53-59`).
- O porte (`shim-boot.mjs:4074-4099`, `peca-shim.mjs:387-416`) roda o kit puro
  em Node (`inspecionarRoteiro`) e devolve `passos`, `avisos`, `quadros`,
  `entradas`, `bloqueante` (+ `pecaId`), sem DOM/janela oculta, sem a folha de
  quadros-chave e sem captura; `tema`/`largura` são lidos em
  `montarPayloadVerPeca`/shim mas não chegam a renderizar nada. O MCP do porte
  já aceita `r.screenshot` (`src-tauri/src/mesa-mcp.mjs:335-341`), então o
  caminho fica só sem o produtor.
- O que faltaria implementar (fora do pedido): montar um documento da folha de
  quadros-chave (ou abrir uma janela/iframe oculto Tauri/WebKit com
  `mesa-activity://` e o documento da peça já existente, estados
  `quadroReview`/`quadroSheet`, `quadros`/`entradas` no init), medir a altura e
  capturar PNG (por `casca_mesa_imprimir`/canvas/`capturePage` equivalente)
  respeitando `tema`/`largura` (default 800, faixa 280–1200 do campo
  `largura`), e anexar `{screenshot:{mimeType:'image/png',data,width,height}}`
  ao resultado de `piece-inspect`/`ver_peca`. Nada disso foi implementado.

## Gravações em disco do código novo

- `35c7e62b` (corrigido em `atividades-legado-lugar`) — somente quando
  `activityStateSave` ou revisão (`activityId`) atinge item legado:
  `casca_atividade_loja_gravar_doc` em
  `<casca>/activities/<pasta original achada>/docs/<id>-v<versao>.json`,
  `casca_atividade_loja_gravar_state` em
  `<casca>/activities/<pasta original achada>/state.json` e
  `casca_atividade_loja_gravar_index` em
  `<casca>/activities/<pasta original achada>/index.json`. Nenhuma pasta nova
  é criada; a pasta `id:legado:` antiga (se existir em dado de teste) fica
  intacta, e `activities.json` recebe **zero** escrita. A prova byte a byte
  está em `RESULTADO-ATIVIDADES-LEGADO-LUGAR.md`.
- `ab637a49` (leitura Rust) e `2d391c2c` (tradução de erro): nenhuma gravação
  nova; `2d391c2c` só altera texto de erro e o `casca.html` gerado.
- Operações já existentes (publicar/salvar estado) continuam gravando
  `docs/...json`, `state.json`, `index.json` da loja viva e o HTML em
  `casca_atividade_doc_gravar` (`activity-docs/<id>-v<versao>.html`).

## Gates

- Gerador 2× (`atividades-lacunas-3-gerador{1,2}.log`): 1ª CSP
  `sha256-j3nOuI47y5ZuBA6EAiTJvRmXJaVIIPOFDkImFzEoIB4=` →
  `sha256-Q1cNRMhYmYuLWoeanwui/UgWiaoPM5hlt4xR3wj6Ljw=`; 2ª `shim inalterado`.
- `npm run check` (`atividades-lacunas-3-check.log`): exit 0; sintaxe ok em 571
  arquivos; `guarda-sementes: ok` (58 allowlist, 148 declarações).
- `npm test` (`atividades-lacunas-3-test.log`): exit 0; `tests 1736`,
  `suites 9`, `pass 1733`, `fail 0`, `cancelled 0`, `skipped 3`,
  `duration_ms 75523.309209`. Inclui `casca-atividades-lacunas-3-{legado,textos}`.
- `npm run verify:fidelidade` (`atividades-lacunas-3-fidelidade.log`): exit 0;
  `673 arquivos conferem com desk/src v1.5.3 (nenhum byte divergiu)`.
- `npm run test:tear` (`atividades-lacunas-3-tear.log`): exit 0;
  `200/200 passed, 0 failed (2400 steps)`.
- `git diff --check`: exit 0.
- Rust (`cargo test --lib --offline` via `../comum/pesado.sh`, `CARGO_TARGET_DIR=~/Library/Caches/summa-nativo/target-tauri`,
  `atividades-lacunas-3-cargo-test.log`): exit 0; `test result: ok. 440 passed;
  0 failed; 1 ignored; 0 measured; 0 filtered out` (inclui
  `atividade_loja::testes::le_utf8_invalido_como_node_e_sem_teto_de_leitura`).
- CI: run `50262692918` (`https://github.com/FariaDev/Experimentos/actions/runs/50262692918`),
  commit `648c247b034121902491f8d2025e8f815396b1df`: `conclusion: success`
  (todos os jobs verdes; `Exit: 0` no `gh run watch --exit-status --interval 60`).

## Diff do app (sem `casca.html`)

```diff
diff --git a/summa-nativo/tauri/casca-real/cartao-atividades-shim.mjs b/summa-nativo/tauri/casca-real/cartao-atividades-shim.mjs
index 72490673..6a28917d 100644
--- a/summa-nativo/tauri/casca-real/cartao-atividades-shim.mjs
+++ b/summa-nativo/tauri/casca-real/cartao-atividades-shim.mjs
@@ -112,6 +112,7 @@ const TEXTOS_ATIVIDADE = {
   'pt-BR': {
     naoPublicada: 'A sessão mudou; a atividade não foi publicada.',
     pieceRecording: 'A peça retornou {received}; esperadas duas gravações idênticas de 1 a 400 passos.',
+    pieceBlocked: 'A peça não foi publicada por aviso bloqueante: {reasons}',
     publishConsoleErrors: 'O quadro tem {count} erro(s) no console e não foi publicado: {first} Corrija o html/js e rode a prévia de novo.',
     callerMissing: 'A chamada do tutor veio sem identidade: recebido {received}; esperado toolCallId não vazio.',
     sessionChangedPublishing: 'A sessão mudou durante a publicação.',
@@ -142,6 +143,7 @@ const TEXTOS_ATIVIDADE = {
   en: {
     naoPublicada: 'The session changed; the activity was not published.',
     pieceRecording: 'The piece returned {received}; expected two identical recordings with 1 to 400 steps.',
+    pieceBlocked: 'The piece was not published due to a blocking warning: {reasons}',
     publishConsoleErrors: 'The board has {count} console error(s) and was not published: {first} Fix the html/js and run the preview again.',
     callerMissing: 'The tutor call has no identity: received {received}; expected a non-empty toolCallId.',
     sessionChangedPublishing: 'The session changed while publishing.',
@@ -187,6 +189,43 @@ function erroLojaAtividade(codigo, mensagem, detalhes) {
   return erro;
 }

+/* A 1.5.3 lança mensagens marcadas (`message`/`uiMsg`) e quem exibe traduz
+   pelo seu catálogo: o renderer pelo idioma da UI (`desk/src/i18n.mjs:258`) e
+   a ponte do tutor por `tutorText` no idioma do tutor
+   (`desk/activity-bridge.cjs:341`; `desk/language-host.cjs:48`). O porte
+   pré-localiza pelo idioma recebido; guardamos a chave e os argumentos no
+   próprio erro para o boundary do tutor re-renderizar no idioma dele
+   (`traduzirErroAtividade`), sem mudar o texto dos canais já localizados. */
+function marcarErroCatalogo(erro, chave, variaveis = {}) {
+  // @ts-ignore campos de tradução do erro de catálogo fiel
+  erro.chaveAtividade = chave;
+  // @ts-ignore campos de tradução do erro de catálogo fiel
+  erro.argumentosAtividade = variaveis;
+  return erro;
+}
+function erroCatalogoEm(codigo, idioma, chave, variaveis = {}, detalhes) {
+  return marcarErroCatalogo(
+    erroLojaAtividade(codigo, textoAtividadeEm(idioma, chave, variaveis), detalhes),
+    chave,
+    variaveis,
+  );
+}
+function erroMensagemCatalogoEm(idioma, chave, variaveis = {}) {
+  return marcarErroCatalogo(new Error(textoAtividadeEm(idioma, chave, variaveis)), chave, variaveis);
+}
+/* Boundary do tutor (`aoPedidoMesa`): re-renderiza um erro de catálogo
+   atividade/peça no idioma do tutor (pt-BR ou en); erros fora do catálogo
+   (invalidValue/fs/Rust, já em texto plano na 1.5.3) passam intactos, como
+   o `tutorText` fiel. */
+function traduzirErroAtividade(erro, idioma) {
+  const alvo = idioma === 'en' ? 'en' : 'pt-BR';
+  const chave = erro && typeof erro === 'object' ? /** @type {any} */ (erro).chaveAtividade : '';
+  if (typeof chave === 'string' && chave && TEXTOS_ATIVIDADE[alvo] && Object.hasOwn(TEXTOS_ATIVIDADE[alvo], chave)) {
+    return textoAtividadeEm(alvo, chave, /** @type {any} */ (erro).argumentosAtividade || {});
+  }
+  return erro instanceof Error ? erro.message : String(erro ?? '');
+}
+
 /**
  * @param {{ttlMs?: number, max?: number, now?: () => number}} [opcoes]
  * @returns {{remember: (scope: {conversationId?: string} | undefined, spec: object) => string,
@@ -291,9 +330,9 @@ function criarRascunhosPreviaAtividade({
 function textoSpec(valor, campo, max, {allowEmpty = false, trim = true, idioma = 'pt-BR'} = {}) {
   const esperado = `string(${allowEmpty ? 0 : 1}..${max})`;
   if (typeof valor !== 'string' || valor.length > max || (!allowEmpty && valor.trim() === '')) {
-    throw erroLojaAtividade('BAD_SPEC', textoAtividadeEm(idioma, 'field', {
+    throw erroCatalogoEm('BAD_SPEC', idioma, 'field', {
       field: campo, received: descreverRecebido(valor), expected: esperado,
-    }));
+    });
   }
   return allowEmpty || !trim ? valor : valor.trim();
 }
@@ -302,9 +341,9 @@ function textoSpec(valor, campo, max, {allowEmpty = false, trim = true, idioma =
     `peca` do quadro (`normalizarPeca` de peca-shim.mjs, B.11 fatia 12 nº 7). */
 function normalizarSpecAtividade(bruto, idioma = 'pt-BR') {
   if (!ehObjetoCartao(bruto)) {
-    throw erroLojaAtividade('BAD_SPEC', textoAtividadeEm(idioma, 'field', {
+    throw erroCatalogoEm('BAD_SPEC', idioma, 'field', {
       field: 'spec', received: descreverRecebido(bruto), expected: 'object',
-    }));
+    });
   }
   const spec = {
     title: textoSpec(bruto.title, 'title', MAX_TITULO_SPEC, {idioma}),
@@ -320,13 +359,13 @@ function normalizarSpecAtividade(bruto, idioma = 'pt-BR') {
     ...(bruto.charts === true ? {charts: true} : {}),
   };
   if (!spec.peca && spec.html.trim() === '' && spec.js.trim() === '') {
-    throw erroLojaAtividade('BAD_SPEC', textoAtividadeEm(idioma, 'specEmpty'));
+    throw erroCatalogoEm('BAD_SPEC', idioma, 'specEmpty');
   }
   const bytes = bytesUtf8(spec.title) + bytesUtf8(spec.objective) + bytesUtf8(spec.alternativeMarkdown)
     + bytesUtf8(spec.html) + bytesUtf8(spec.css) + bytesUtf8(spec.js)
     + (spec.peca ? bytesUtf8(JSON.stringify(spec.peca)) : 0);
   if (bytes > MAX_SPEC_BYTES) {
-    throw erroLojaAtividade('TOO_BIG', textoAtividadeEm(idioma, 'specTooBig', {bytes, max: MAX_SPEC_BYTES}));
+    throw erroCatalogoEm('TOO_BIG', idioma, 'specTooBig', {bytes, max: MAX_SPEC_BYTES});
   }
   return spec;
 }
@@ -429,7 +468,10 @@ function criarMetodosCartaoAtividades(deps) {
   const comMutacaoPorta = typeof deps.comMutacao === 'function' ? deps.comMutacao : null;
   const idiomaAtividade = () => (deps.idiomaAtividade?.() === 'en' ? 'en' : 'pt-BR');
   const textoAtividade = (chave, variaveis = {}) => textoAtividadeEm(idiomaAtividade(), chave, variaveis);
-  const textoNaoPublicada = () => textoAtividade('naoPublicada');
+  const erroCatalogo = (codigo, chave, variaveis = {}, detalhes) => (
+    erroCatalogoEm(codigo, idiomaAtividade(), chave, variaveis, detalhes)
+  );
+  const erroTexto = (chave, variaveis = {}) => erroMensagemCatalogoEm(idiomaAtividade(), chave, variaveis);
   /**
    * O `activityMutate` fiel (`desk-guards-host.cjs:42-44`): `while(freeMutation)`
    * espera TODA gravação Livre em curso terminar (mesmo com navegação em voo
@@ -550,14 +592,14 @@ function criarMetodosCartaoAtividades(deps) {
   };

   function erroCampoAtividade(campo, valor, esperado) {
-    return erroLojaAtividade('BAD_INPUT', textoAtividade('field', {
+    return erroCatalogo('BAD_INPUT', 'field', {
       field: campo, received: descreverRecebido(valor), expected: esperado,
-    }));
+    });
   }
   function validarPreviaIdAtividade(valor) {
     if (valor === undefined || valor === null || valor === '') return '';
     if (typeof valor !== 'string' || !PATTERN_PREVIA_ATIVIDADE.test(valor)) {
-      throw new Error(textoAtividade('previewIdInvalid', {received: descreverRecebido(valor)}));
+      throw erroTexto('previewIdInvalid', {received: descreverRecebido(valor)});
     }
     return valor;
   }
@@ -634,7 +676,7 @@ function criarMetodosCartaoAtividades(deps) {
   }
   function lerJsonAtividade(texto, nome) {
     try { return JSON.parse(texto); } catch (erro) {
-      throw erroLojaAtividade('CORRUPT', textoAtividade('corruptFile', {name: nome}), {file: nome, cause: String(erro?.message || erro)});
+      throw erroCatalogo('CORRUPT', 'corruptFile', {name: nome}, {file: nome, cause: String(erro?.message || erro)});
     }
   }
   async function lerIndexAtividade(pasta) {
@@ -690,7 +732,7 @@ function criarMetodosCartaoAtividades(deps) {
     if (texto == null) return {schema: 1, conversationId, portableId: identidade.key, items: []};
     const data = lerJsonAtividade(texto, 'index.json');
     if (!matchesIndiceAtividade(data, conversationId, identidade)) {
-      throw erroLojaAtividade('CORRUPT', textoAtividade('corruptIndex'), {file: 'index.json'});
+      throw erroCatalogo('CORRUPT', 'corruptIndex', {}, {file: 'index.json'});
     }
     if (typeof data.portableId !== 'string') data.portableId = identidade.key;
     return data;
@@ -700,7 +742,7 @@ function criarMetodosCartaoAtividades(deps) {
     if (texto == null) return {schema: 1, items: {}};
     const data = lerJsonAtividade(texto, 'state.json');
     if (!ehObjetoCartao(data) || !ehObjetoCartao(data.items)) {
-      throw erroLojaAtividade('CORRUPT', textoAtividade('corruptState'), {file: 'state.json'});
+      throw erroCatalogo('CORRUPT', 'corruptState', {}, {file: 'state.json'});
     }
     return data;
   }
@@ -720,7 +762,7 @@ function criarMetodosCartaoAtividades(deps) {
     const data = await carregarIndiceAtividade(pasta, conversationId, identidade);
     const normalizada = validarIdVersaoAtividade(id, version);
     const item = data.items.find((entry) => entry && entry.id === id && Number(entry.version) === normalizada) || null;
-    if (!item) throw erroLojaAtividade('MISSING', textoAtividade('missing'));
+    if (!item) throw erroCatalogo('MISSING', 'missing');
     return {pasta, identidade, data, item: {...item}};
   }
   async function lerAtividadeDaLoja(conversationId, id, version) {
@@ -728,18 +770,18 @@ function criarMetodosCartaoAtividades(deps) {
     const nome = `${item.id}-v${item.version}.json`;
     const texto = await lerDocAtividade(pasta, item.id, Number(item.version));
     if (texto == null) {
-      throw erroLojaAtividade('CORRUPT', textoAtividade('docMissing', {id: item.id, version: item.version}), {
+      throw erroCatalogo('CORRUPT', 'docMissing', {id: item.id, version: item.version}, {
         file: `docs/${nome}`, id: item.id, version: item.version,
       });
     }
     const doc = lerJsonAtividade(texto, nome);
     if (!ehObjetoCartao(doc) || doc.hash !== item.hash) {
-      throw erroLojaAtividade('CORRUPT', textoAtividade('docMismatch', {id: item.id, version: item.version}), {file: `docs/${nome}`});
+      throw erroCatalogo('CORRUPT', 'docMismatch', {id: item.id, version: item.version}, {file: `docs/${nome}`});
     }
     if (!ehObjetoCartao(doc.spec)) {
-      throw erroLojaAtividade('BAD_SPEC', textoAtividade('field', {
+      throw erroCatalogo('BAD_SPEC', 'field', {
         field: 'spec', received: descreverRecebido(doc.spec), expected: 'object',
-      }));
+      });
     }
     return {item, spec: normalizarSpecAtividade(doc.spec, idiomaAtividade())};
   }
@@ -776,21 +818,42 @@ function criarMetodosCartaoAtividades(deps) {
     let total = 400;
     let recorded;
     const write = () => comTravaLojaAtividade(identity.key, async () => {
-      const {pasta} = await localizarPastaAtividade(conversationId);
-      const data = await carregarIndiceAtividade(pasta, conversationId, identity);
+      const {pasta, identidade} = await localizarPastaAtividade(conversationId);
+      /** @type {Record<string, any>} */
+      let data = await carregarIndiceAtividade(pasta, conversationId, identidade);
       const gen = Number.isFinite(Number(generation)) ? Number(generation) : 0;
       const sameCall = data.items.find((item) => (
         (cleanToolCall && item.toolCallId === cleanToolCall && item.hash === hash)
         || (cleanCallRef && item.callRef === cleanCallRef && item.hash === hash)
       ));
       if (sameCall) return {...sameCall, reused: true};
-      const revision = activityId ? data.items.filter((entry) => entry.id === activityId) : [];
+      const legados = await itensLegadosDaConversa(conversationId);
+      const mesmoChamadoLegado = legados.find((item) => (
+        (cleanToolCall && item.toolCallId === cleanToolCall && item.hash === hash)
+        || (cleanCallRef && item.callRef === cleanCallRef && item.hash === hash)
+      ));
+      if (mesmoChamadoLegado) return {...itemDeLojaDeLegado(mesmoChamadoLegado), reused: true};
       if (activityId && !idAtividadeSeguro(activityId)) throw erroCampoAtividade('activityId', activityId, 'act-[a-z0-9-]{3,64}');
-      if (activityId && !revision.length) throw erroLojaAtividade('MISSING', textoAtividade('reviewMissing'));
-      if (revision.length) {
-        if (data.items.length >= MAX_ITENS_ATIVIDADE) {
-          throw erroLojaAtividade('LIMIT', textoAtividade('limitReview', {max: MAX_ITENS_ATIVIDADE}));
+      const itensMesclados = [...data.items];
+      for (const legado of legados) {
+        if (!itensMesclados.some((entry) => entry && entry.id === legado.id && Number(entry.version) === Number(legado.version))) {
+          itensMesclados.push(legado);
+        }
+      }
+      const totalMesclado = itensMesclados.length;
+      if (activityId) {
+        const existeRevisao = itensMesclados.some((entry) => entry && entry.id === activityId);
+        if (!existeRevisao) throw erroCatalogo('MISSING', 'reviewMissing');
+        if (totalMesclado >= MAX_ITENS_ATIVIDADE) {
+          throw erroCatalogo('LIMIT', 'limitReview', {max: MAX_ITENS_ATIVIDADE});
         }
+        const adotado = await adotarItensLegadosNaLoja(
+          conversationId, {id: activityId, todos: true, legados}, {pasta, identidade, data},
+        );
+        if (adotado?.data) data = adotado.data;
+      }
+      const revision = activityId ? data.items.filter((entry) => entry.id === activityId) : [];
+      if (revision.length) {
         const version = Math.max(...revision.map((entry) => Number(entry.version) || 0)) + 1;
         const item = {
           id: activityId, version, hash, conversationId, generation: gen,
@@ -828,8 +891,8 @@ function criarMetodosCartaoAtividades(deps) {
         await gravarIndexAtividade(pasta, conversationId, identity, data.items);
         return {...item, reused: false, revision: true};
       }
-      if (data.items.length >= MAX_ITENS_ATIVIDADE) {
-        throw erroLojaAtividade('LIMIT', textoAtividade('limitActivities', {max: MAX_ITENS_ATIVIDADE}));
+      if (totalMesclado >= MAX_ITENS_ATIVIDADE) {
+        throw erroCatalogo('LIMIT', 'limitActivities', {max: MAX_ITENS_ATIVIDADE});
       }
       let id;
       do {
@@ -888,19 +951,25 @@ function criarMetodosCartaoAtividades(deps) {
       /** @type {any} */
       let spec;
       try { spec = normalizarSpecAtividade(item.spec, idiomaAtividade()); } catch { continue; }
+      const version = Number.isInteger(item.version) && item.version >= 1 ? item.version : 1;
       saida.push({
         id: item.id,
-        version: Number.isInteger(item.version) && item.version >= 1 ? item.version : 1,
+        version,
         hash: typeof item.hash === 'string' ? item.hash : '',
         conversationId: item.conversationId,
         generation: Number.isInteger(item.generation) ? item.generation : 1,
-        courseId: typeof item.courseId === 'string' ? item.courseId : '',
         toolCallId: typeof item.toolCallId === 'string' ? item.toolCallId : '',
+        ...(typeof item.callRef === 'string' ? {callRef: item.callRef} : {}),
         ...(typeof item.pieceCallId === 'string' && item.pieceCallId ? {pieceCallId: item.pieceCallId} : {}),
-        scopeRef: '', createdAt: Number.isFinite(item.createdAt) ? item.createdAt : 0,
-        title: spec.title, objective: spec.objective, kind: 'activity',
-        bytes: bytesUtf8(JSON.stringify(spec)), katex: spec.katex === true,
-        ...(spec.kind ? {view: spec.kind} : {}), spec,
+        ...(typeof item.kind === 'string' ? {kind: item.kind} : {}),
+        createdAt: Number.isFinite(item.createdAt) ? item.createdAt : 0,
+        title: typeof item.title === 'string' ? item.title : spec.title,
+        objective: typeof item.objective === 'string' ? item.objective : spec.objective,
+        ...(Number.isFinite(item.bytes) ? {bytes: item.bytes} : {bytes: bytesUtf8(JSON.stringify(spec))}),
+        ...(typeof item.katex === 'boolean' ? {katex: item.katex} : {katex: spec.katex === true}),
+        ...(typeof item.view === 'string' ? {view: item.view} : (spec.kind ? {view: spec.kind} : {})),
+        ...(Array.isArray(item.heights) ? {heights: item.heights} : {}),
+        spec,
       });
     }
     return saida;
@@ -917,21 +986,78 @@ function criarMetodosCartaoAtividades(deps) {
     if (entrada.attempt !== undefined) state.attempt = entrada.attempt;
     return {state, updatedAt: Number.isFinite(entrada.updatedAt) ? entrada.updatedAt : 0};
   }
+  function itemDeLojaDeLegado(item) {
+    const {spec: _spec, ...resto} = item;
+    return resto;
+  }
   async function listarItensDaLoja(conversationId) {
     const {pasta, identidade} = await localizarPastaAtividade(conversationId);
     const data = await carregarIndiceAtividade(pasta, conversationId, identidade);
     return data.items.slice().sort((a, b) => (Number(b.createdAt) || 0) - (Number(a.createdAt) || 0)).map((item) => ({...item}));
   }
+  /* Fusão fiel (`activity-store.cjs:427-446`): lista da loja viva (já
+     ordenada por createdAt desc) + itens legados sem duplicar id+versão,
+     reordenada como o `store.list` (createdAt desc), sem truncar a lista
+     (o teto de 200 é só da publicação, `:476-481,503-505`). */
   async function itensDaConversaAtividade(conversationId) {
     const proprios = await listarItensDaLoja(conversationId);
     const legados = await itensLegadosDaConversa(conversationId);
     const itens = [...proprios];
     for (const item of legados) {
-      if (itens.length >= MAX_ITENS_ATIVIDADE) break;
       if (itens.some((proprio) => proprio.id === item.id && proprio.version === item.version)) continue;
       itens.push(item);
     }
-    return itens;
+    return itens.sort((a, b) => (Number(b.createdAt) || 0) - (Number(a.createdAt) || 0));
+  }
+  /* Adota itens legados na loja viva ao gravar estado/revisar: a pasta
+     legada (`casca_legado_*`) fica somente leitura e byte a byte; os novos
+     arquivos (`docs/<id>-v<versao>.json`, `state.json`, `index.json`) vão
+     para a pasta da loja viva (`activities/<hash(id:legado:…)>/`), nunca
+     para `activities.json` (`activity-store.cjs:267-287,452-568`). Em
+     conflito de id+versão a loja viva vence e o arquivo legado é preservado. */
+  async function adotarItensLegadosNaLoja(conversationId, filtro = {}, lojaAtual = null) {
+    const id = typeof filtro.id === 'string' ? filtro.id : '';
+    if (!idAtividadeSeguro(id)) return null;
+    const versaoPedida = filtro.versao === undefined ? null : Number(filtro.versao);
+    if (!filtro.todos && (!Number.isInteger(versaoPedida) || versaoPedida < 1 || versaoPedida > 1000000)) return null;
+    const legados = Array.isArray(filtro.legados) ? filtro.legados : await itensLegadosDaConversa(conversationId);
+    const candidatos = legados.filter((item) => (
+      item.id === id && (filtro.todos || Number(item.version) === versaoPedida)
+    ));
+    if (!candidatos.length) return null;
+    const {pasta, identidade} = lojaAtual || await localizarPastaAtividade(conversationId);
+    const data = lojaAtual?.data || await carregarIndiceAtividade(pasta, conversationId, identidade);
+    if (filtro.hash !== undefined && !data.items.some((entry) => entry && entry.id === id && Number(entry.version) === versaoPedida)) {
+      const alvo = candidatos.find((item) => Number(item.version) === versaoPedida);
+      if (alvo && (typeof filtro.hash !== 'string' || filtro.hash !== alvo.hash)) {
+        throw erroCatalogo('STALE', 'stale');
+      }
+    }
+    const estados = candidatos.map((item) => ({item, estado: estadoLegadoDeItem(item)}));
+    const precisaEstado = estados.some(({estado}) => estado.state !== null && ehObjetoCartao(estado.state));
+    const estadoArquivo = precisaEstado ? await carregarStateAtividade(pasta) : null;
+    /** @type {Record<string, any>[]} */
+    const novos = [];
+    let mudouEstado = false;
+    for (const {item, estado} of estados) {
+      const existe = data.items.some((entry) => entry && entry.id === item.id && Number(entry.version) === Number(item.version));
+      if (existe) continue;
+      const lojaItem = itemDeLojaDeLegado(item);
+      await gravarDocAtividade(pasta, lojaItem, {schema: 1, hash: lojaItem.hash, spec: item.spec});
+      if (estadoArquivo && estado.state !== null && ehObjetoCartao(estado.state)) {
+        const chave = chaveEstadoAtividade(lojaItem);
+        if (!ehObjetoCartao(estadoArquivo.items[chave])) {
+          estadoArquivo.items[chave] = {state: estado.state, updatedAt: estado.updatedAt};
+          mudouEstado = true;
+        }
+      }
+      novos.push(lojaItem);
+    }
+    if (!novos.length) return {pasta, identidade, data};
+    if (mudouEstado && estadoArquivo) await gravarStateAtividade(pasta, estadoArquivo);
+    const itens = [...data.items, ...novos];
+    await gravarIndexAtividade(pasta, conversationId, identidade, itens);
+    return {pasta, identidade, data: {...data, items: itens}};
   }
   async function lerAtividadeComLegado(conversationId, id, version) {
     try {
@@ -941,14 +1067,17 @@ function criarMetodosCartaoAtividades(deps) {
       const normalizada = validarIdVersaoAtividade(id, version);
       const legado = (await itensLegadosDaConversa(conversationId))
         .find((item) => item.id === id && item.version === normalizada) || null;
-      if (legado) return {item: legado, spec: legado.spec};
+      if (legado) {
+        const {spec: _spec, ...item} = legado;
+        return {item, spec: legado.spec};
+      }
       throw erro;
     }
   }
   async function lerAtividadeParaQuadro(conversationId, id, version) {
     const {item, spec} = await lerAtividadeComLegado(conversationId, id, version);
     if (!spec) {
-      throw erroLojaAtividade('CORRUPT', textoAtividade('docMissing', {id: item.id, version: item.version}));
+      throw erroCatalogo('CORRUPT', 'docMissing', {id: item.id, version: item.version});
     }
     return {item, spec: structuredClone(spec)};
   }
@@ -1000,7 +1129,7 @@ function criarMetodosCartaoAtividades(deps) {
       scopeRefEstabelecido = uuid();
     }
     if (!escopoContinuaVigente(escopoEstabelecido)) {
-      throw new Error(textoAtividade('sessionChanged'));
+      throw erroTexto('sessionChanged');
     }
     return {...escopoEstabelecido, scopeRef: scopeRefEstabelecido};
   }
@@ -1039,10 +1168,10 @@ function criarMetodosCartaoAtividades(deps) {
       mudando. Recusa com `err.activity.sessionChangedReopen` nos dois idiomas. */
   async function requireScopeAtividade(consulta) {
     if (!consulta || typeof consulta.scopeRef !== 'string') {
-      throw new Error(textoAtividade('sessionChangedReopen'));
+      throw erroTexto('sessionChangedReopen');
     }
     if (!escopoEstabelecido || consulta.scopeRef !== scopeRefEstabelecido || !escopoContinuaVigente(escopoEstabelecido)) {
-      throw new Error(textoAtividade('sessionChangedReopen'));
+      throw erroTexto('sessionChangedReopen');
     }
     return {...escopoEstabelecido, scopeRef: scopeRefEstabelecido};
   }
@@ -1082,7 +1211,7 @@ function criarMetodosCartaoAtividades(deps) {
     const resultado = await lerAtividadeComLegado(escopo.conversationId, consulta.id, consulta.version);
     const lembrar = typeof deps.lembrarDocumento === 'function' ? deps.lembrarDocumento : lembrarDocumentoAtividade;
     if (!resultado.spec || !lembrar(resultado.item, resultado.spec)) {
-      throw new Error(textoAtividade('documentInvalid', {id: resultado.item.id, version: resultado.item.version}));
+      throw erroTexto('documentInvalid', {id: resultado.item.id, version: resultado.item.version});
     }
     return {
       item: {...itemLeve(resultado.item), scopeRef: escopo.scopeRef},
@@ -1095,43 +1224,43 @@ function criarMetodosCartaoAtividades(deps) {
   function validarEstadoAtividade(estadoBruto, idioma = 'pt-BR') {
     const estado = ehObjetoCartao(estadoBruto) ? estadoBruto : null;
     if (!estado) {
-      throw erroLojaAtividade('BAD_INPUT', textoAtividadeEm(idioma, 'field', {
+      throw erroCatalogoEm('BAD_INPUT', idioma, 'field', {
         field: 'state', received: descreverRecebido(estadoBruto), expected: 'object',
-      }));
+      });
     }
     let texto;
     try { texto = JSON.stringify(estado); } catch {
-      throw erroLojaAtividade('BAD_INPUT', textoAtividadeEm(idioma, 'field', {
+      throw erroCatalogoEm('BAD_INPUT', idioma, 'field', {
         field: 'state', received: descreverRecebido(estadoBruto), expected: 'JSON object',
-      }));
+      });
     }
     if (typeof texto !== 'string') {
-      throw erroLojaAtividade('BAD_INPUT', textoAtividadeEm(idioma, 'field', {
+      throw erroCatalogoEm('BAD_INPUT', idioma, 'field', {
         field: 'state', received: descreverRecebido(estadoBruto), expected: 'JSON object',
-      }));
+      });
     }
     const bytesEnvelope = bytesUtf8(texto);
     if (bytesEnvelope > MAX_ENVELOPE_ESTADO) {
-      throw erroLojaAtividade('TOO_BIG', textoAtividadeEm(idioma, 'stateTooBig', {
+      throw erroCatalogoEm('TOO_BIG', idioma, 'stateTooBig', {
         bytes: bytesEnvelope, max: MAX_ENVELOPE_ESTADO,
-      }));
+      });
     }
     if (estado.values !== undefined && estado.values !== null) {
       let valores;
       try { valores = JSON.stringify(estado.values); } catch { valores = undefined; }
       if (typeof valores !== 'string' || bytesUtf8(valores) > MAX_VALORES_ESTADO) {
-        throw erroLojaAtividade('TOO_BIG', textoAtividadeEm(idioma, 'partTooBig', {
+        throw erroCatalogoEm('TOO_BIG', idioma, 'partTooBig', {
           field: 'values', bytes: typeof valores === 'string' ? bytesUtf8(valores) : '?', max: MAX_VALORES_ESTADO,
-        }));
+        });
       }
     }
     if (estado.attempt !== undefined && estado.attempt !== null) {
       let tentativa;
       try { tentativa = JSON.stringify(estado.attempt); } catch { tentativa = undefined; }
       if (typeof tentativa !== 'string' || bytesUtf8(tentativa) > MAX_TENTATIVA_ESTADO) {
-        throw erroLojaAtividade('TOO_BIG', textoAtividadeEm(idioma, 'partTooBig', {
+        throw erroCatalogoEm('TOO_BIG', idioma, 'partTooBig', {
           field: 'attempt', bytes: typeof tentativa === 'string' ? bytesUtf8(tentativa) : '?', max: MAX_TENTATIVA_ESTADO,
-        }));
+        });
       }
     }
     return JSON.parse(texto);
@@ -1142,7 +1271,7 @@ function criarMetodosCartaoAtividades(deps) {
     try {
       const {pasta, item} = await itemComIndiceAtividade(escopo.conversationId, consulta.id, consulta.version);
       if (typeof consulta.hash !== 'string' || consulta.hash !== item.hash) {
-        throw erroLojaAtividade('STALE', textoAtividade('stale'));
+        throw erroCatalogo('STALE', 'stale');
       }
       /* Overlay de leitura-depois-escrita (`desk/activity-store.cjs:314-317,
          538-539`): o último save em voo/recém-gravado vale sobre o disco. */
@@ -1160,8 +1289,8 @@ function criarMetodosCartaoAtividades(deps) {
       const legado = (await itensLegadosDaConversa(escopo.conversationId))
         .find((item) => item.id === consulta.id && item.version === normalizada) || null;
       if (!legado) throw erro;
-      if (consulta.hash !== undefined && consulta.hash !== legado.hash) {
-        throw erroLojaAtividade('STALE', textoAtividade('stale'));
+      if (typeof consulta.hash !== 'string' || consulta.hash !== legado.hash) {
+        throw erroCatalogo('STALE', 'stale');
       }
       const estado = estadoLegadoDeItem(legado);
       return {item: itemLeve({...legado}), state: estado.state, updatedAt: estado.updatedAt};
@@ -1176,13 +1305,16 @@ function criarMetodosCartaoAtividades(deps) {
          capturado é revalidado e a sessão que mudou recusa com
          `err.activity.sessionChangedNotSaved`. */
       const escopo = await escopoVigentePara(consulta.scopeRef);
-      if (!escopo) throw new Error(textoAtividade('sessionChangedNotSaved'));
+      if (!escopo) throw erroTexto('sessionChangedNotSaved');
       const limpo = validarEstadoAtividade(consulta.state, idiomaAtividade());
       const identidade = identidadePortatilAtividade(escopo.conversationId);
       return comTravaLojaAtividade(identidade.key, async () => {
+        await adotarItensLegadosNaLoja(escopo.conversationId, {
+          id: consulta.id, versao: consulta.version, hash: consulta.hash,
+        });
         const {pasta, item} = await itemComIndiceAtividade(escopo.conversationId, consulta.id, consulta.version);
         if (typeof consulta.hash !== 'string' || consulta.hash !== item.hash) {
-          throw erroLojaAtividade('STALE', textoAtividade('stale'));
+          throw erroCatalogo('STALE', 'stale');
         }
         const arquivo = await carregarStateAtividade(pasta);
         const carimbo = agora();
@@ -1223,16 +1355,17 @@ function criarMetodosCartaoAtividades(deps) {
       const erros = (Array.isArray(resultado.consoleMessages) ? resultado.consoleMessages : [])
         .filter((/** @type {any} */ entrada) => entrada && entrada.level === 'error');
       if (erros.length) {
-        const erro = new Error(textoAtividade('publishConsoleErrors', {
+        const erro = erroTexto('publishConsoleErrors', {
           count: erros.length,
           first: String(erros[0].text || '').slice(0, 300),
-        }));
+        });
         /** @type {any} */ (erro).chaveCatalogo = 'err.activity.publishConsoleErrors';
         throw erro;
       }
       return {heights: Array.isArray(resultado.heights) ? resultado.heights : undefined, failed: !Array.isArray(resultado.heights)};
     } catch (erro) {
       if (erro && (/** @type {any} */ (erro).chaveCatalogo === 'err.activity.publishConsoleErrors'
+        || /** @type {any} */ (erro).chaveAtividade === 'publishConsoleErrors'
         || String(/** @type {any} */ (erro).message || '').includes('err.activity.publishConsoleErrors'))) throw erro;
       return {failed: true};
     }
@@ -1316,7 +1449,7 @@ function criarMetodosCartaoAtividades(deps) {
        recusa o conflito; o host do renderer/publicação de prévia resolve o
        rascunho e usa o conteúdo guardado (`activity-preview.cjs:315-322`). */
     if (opcoes.daPonte && previaId && temConteudoAtividade(brutoSpec)) {
-      throw erroLojaAtividade('BAD_INPUT', textoAtividade('previewConflict'));
+      throw erroCatalogo('BAD_INPUT', 'previewConflict');
     }
     /* 1. Prévia (`desk/activity-host.cjs:57-64,106`): resolve o rascunho antes
        de medir, guardar ou normalizar; ausente/vencido vira previewMissing. */
@@ -1324,7 +1457,7 @@ function criarMetodosCartaoAtividades(deps) {
     if (brutoSpec === undefined && previaId) {
       const rascunho = rascunhosPrevia.draftSpec(escopoRascunho, previaId);
       if (!rascunho) {
-        throw new Error(textoAtividade('previewMissing', {received: descreverRecebido(entrada.previaId)}));
+        throw erroTexto('previewMissing', {received: descreverRecebido(entrada.previaId)});
       }
       brutoSpec = rascunho;
     } else if (brutoSpec === undefined) {
@@ -1332,7 +1465,7 @@ function criarMetodosCartaoAtividades(deps) {
     } else if (previaId) {
       const conteudo = rascunhosPrevia.resolve(escopoRascunho, previaId);
       if (!conteudo) {
-        throw new Error(textoAtividade('previewMissing', {received: descreverRecebido(previaBruta)}));
+        throw erroTexto('previewMissing', {received: descreverRecebido(previaBruta)});
       }
       brutoSpec = {...brutoSpec, ...conteudo};
     }
@@ -1342,9 +1475,9 @@ function criarMetodosCartaoAtividades(deps) {
     const temPeca = !!(specResolvido && typeof specResolvido === 'object' && specResolvido.peca);
     const guarda = async () => {
       const escopo = await escopoVigentePara(entrada.scopeRef);
-      if (!escopo) throw new Error(textoNaoPublicada());
+      if (!escopo) throw erroTexto('naoPublicada');
       if (typeof entrada.toolCallId !== 'string' || !entrada.toolCallId.trim()) {
-        throw new Error(textoAtividade('callerMissing', {received: descreverRecebido(entrada.toolCallId)}));
+        throw erroTexto('callerMissing', {received: descreverRecebido(entrada.toolCallId)});
       }
       return escopo;
     };
@@ -1353,7 +1486,7 @@ function criarMetodosCartaoAtividades(deps) {
        com o spec ainda cru (a normalização é o último passo, no store). */
     if (temPeca && await escopoVigentePara(entrada.scopeRef)) {
       if (typeof deps.checkPiece !== 'function') {
-        throw new Error(textoAtividade('pieceRecording', {received: descreverRecebido(deps.checkPiece ?? null)}));
+        throw erroTexto('pieceRecording', {received: descreverRecebido(deps.checkPiece ?? null)});
       }
       await deps.checkPiece(specResolvido);
     }
@@ -1362,7 +1495,7 @@ function criarMetodosCartaoAtividades(deps) {
       ? async (/** @type {Record<string, string>} */ entradas) => {
         const total = await Promise.resolve().then(() => deps.checkPiece(specResolvido, entradas)).catch(() => 1);
         if (!await escopoVigentePara(entrada.scopeRef)) {
-          throw new Error(textoAtividade('sessionChangedPublishing'));
+          throw erroTexto('sessionChangedPublishing');
         }
         return total;
       }
@@ -1382,7 +1515,7 @@ function criarMetodosCartaoAtividades(deps) {
       let activityId = '';
       if (activityIdBruto !== undefined && activityIdBruto !== null && activityIdBruto !== '') {
         if (typeof activityIdBruto !== 'string' || !idAtividadeSeguro(activityIdBruto)) {
-          throw new Error(textoAtividade('badRevision', {received: descreverRecebido(activityIdBruto)}));
+          throw erroTexto('badRevision', {received: descreverRecebido(activityIdBruto)});
         }
         activityId = activityIdBruto;
       }
@@ -1415,10 +1548,10 @@ function criarMetodosCartaoAtividades(deps) {
       });
       if (!item.reused) await gravarDocumentoHtmlAtividade(item, spec);
       if (!await escopoVigentePara(escopoAtual.scopeRef)) {
-        throw new Error(textoAtividade('sessionChangedPublishing'));
+        throw erroTexto('sessionChangedPublishing');
       }
       if (!lembrar(item, spec)) {
-        throw new Error(textoAtividade('documentInvalid', {id: item.id, version: item.version}));
+        throw erroTexto('documentInvalid', {id: item.id, version: item.version});
       }
       const atividade = {
         ...itemLeve(item),
@@ -1460,7 +1593,7 @@ function criarMetodosCartaoAtividades(deps) {
     const previaId = entrada && typeof entrada.previaId === 'string' ? entrada.previaId : '';
     const rascunho = previaId ? rascunhosPrevia.draftSpec(escopo, previaId) : null;
     if (!rascunho) {
-      throw new Error(textoAtividade('previewMissing', {received: descreverRecebido(previaId)}));
+      throw erroTexto('previewMissing', {received: descreverRecebido(previaId)});
     }
     return publicarAtividade({...entrada, spec: rascunho, previaId, toolCallId: `previa:${previaId}`});
   }
@@ -1499,7 +1632,7 @@ function criarMetodosCartaoAtividades(deps) {
     const limpo = validarEstadoAtividade(estadoBruto, idiomaAtividade());
     const conversationId = typeof item?.conversationId === 'string' ? item.conversationId : '';
     const {pasta, item: atual} = await itemComIndiceAtividade(conversationId, item.id, item.version);
-    if (atual.hash !== item.hash) throw erroLojaAtividade('STALE', textoAtividade('stale'));
+    if (atual.hash !== item.hash) throw erroCatalogo('STALE', 'stale');
     const arquivo = await carregarStateAtividade(pasta);
     const carimbo = Number.isFinite(updatedAt) ? updatedAt : agora();
     arquivo.items[chaveEstadoAtividade(atual)] = {
@@ -1942,5 +2075,5 @@ function criarMetodosCartaoAtividades(deps) {
   };
 }

-export {criarMetodosCartaoAtividades, criarRascunhosPreviaAtividade, normalizarSpecAtividade, montarDocumentoAtividade, sha256HexTexto};
+export {criarMetodosCartaoAtividades, criarRascunhosPreviaAtividade, normalizarSpecAtividade, montarDocumentoAtividade, sha256HexTexto, marcarErroCatalogo, traduzirErroAtividade};

diff --git a/summa-nativo/tauri/casca-real/leitor-legado.mjs b/summa-nativo/tauri/casca-real/leitor-legado.mjs
index 0ed484fe..2f4d484d 100644
--- a/summa-nativo/tauri/casca-real/leitor-legado.mjs
+++ b/summa-nativo/tauri/casca-real/leitor-legado.mjs
@@ -312,21 +312,38 @@ function montarAtividadesLegadas(arquivos, tokenPorUuid = new Map()) {
         hash: typeof itemBruto.hash === 'string' ? itemBruto.hash : '',
         conversationId,
         generation: Number.isInteger(itemBruto.generation) && itemBruto.generation >= 1 ? itemBruto.generation : 1,
-        courseId: '',
         toolCallId: typeof itemBruto.toolCallId === 'string' ? itemBruto.toolCallId : '',
+        ...(typeof itemBruto.callRef === 'string' ? {callRef: itemBruto.callRef} : {}),
         ...(typeof itemBruto.pieceCallId === 'string' && itemBruto.pieceCallId ? {pieceCallId: itemBruto.pieceCallId} : {}),
-        scopeRef: '',
         createdAt: Number.isFinite(itemBruto.createdAt) ? itemBruto.createdAt : 0,
+        ...(typeof itemBruto.title === 'string' ? {title: itemBruto.title} : {}),
+        ...(typeof itemBruto.objective === 'string' ? {objective: itemBruto.objective} : {}),
+        ...(typeof itemBruto.kind === 'string' ? {kind: itemBruto.kind} : {}),
+        ...(Number.isFinite(itemBruto.bytes) ? {bytes: itemBruto.bytes} : {}),
+        ...(typeof itemBruto.katex === 'boolean' ? {katex: itemBruto.katex} : {}),
+        ...(typeof itemBruto.view === 'string' ? {view: itemBruto.view} : {}),
+        ...(Array.isArray(itemBruto.heights) ? {heights: itemBruto.heights} : {}),
         spec: doc.spec,
       });
       const chave = `${itemBruto.id}@${versao}@${itemBruto.hash}`;
       const entradaEstado = estadosDoDir[chave];
       if (ehObjetoLegado(entradaEstado) && ehObjetoLegado(entradaEstado.state)) {
         states[chave] = {
+          state: entradaEstado.state,
           values: ehObjetoLegado(entradaEstado.state.values) ? entradaEstado.state.values : {},
           attempt: entradaEstado.state.attempt ?? null,
           updatedAt: Number.isFinite(entradaEstado.updatedAt) ? entradaEstado.updatedAt : 0,
         };
+      } else if (ehObjetoLegado(entradaEstado) && (entradaEstado.values !== undefined || entradaEstado.attempt !== undefined)) {
+        const state = {};
+        if (entradaEstado.values !== undefined) state.values = entradaEstado.values;
+        if (entradaEstado.attempt !== undefined) state.attempt = entradaEstado.attempt;
+        states[chave] = {
+          state,
+          values: ehObjetoLegado(state.values) ? state.values : {},
+          attempt: state.attempt ?? null,
+          updatedAt: Number.isFinite(entradaEstado.updatedAt) ? entradaEstado.updatedAt : 0,
+        };
       }
     }
   }
diff --git a/summa-nativo/tauri/casca-real/peca-shim.mjs b/summa-nativo/tauri/casca-real/peca-shim.mjs
index 19cda24c..bc4e932e 100644
--- a/summa-nativo/tauri/casca-real/peca-shim.mjs
+++ b/summa-nativo/tauri/casca-real/peca-shim.mjs
@@ -19,7 +19,7 @@ import {palco} from './src/quadro/kit-roteiro/palco.mjs';
 import {pergunta} from './src/quadro/kit-roteiro/pergunta.mjs';
 import {transporte} from './src/quadro/kit-roteiro/transporte.mjs';
 import {QUADRO_CORE_TEXTO, CSS_ROTEIRO, TEXTOS_ROTEIRO_PT, TEXTOS_ROTEIRO_EN} from './peca-lib-gerada.mjs';
-import {sha256HexTexto, normalizarSpecAtividade} from './cartao-atividades-shim.mjs';
+import {sha256HexTexto, normalizarSpecAtividade, marcarErroCatalogo} from './cartao-atividades-shim.mjs';
 import {descreverRecebido} from './figura-shim.mjs';

 const MAX_TITULO_PECA = 160;
@@ -59,9 +59,18 @@ function erroAtividadePeca(codigo, mensagem) {

 /** Mensagem fiel de campo inválido (`err.activity.field`). */
 function erroCampoPeca(campo, valor, esperado, codigo = 'BAD_SPEC', idioma = 'pt-BR') {
-  return erroAtividadePeca(codigo, mensagemErroPeca(idioma, 'field', {
-    field: campo, received: descreverRecebido(valor), expected: esperado,
-  }));
+  const variaveis = {field: campo, received: descreverRecebido(valor), expected: esperado};
+  return marcarErroCatalogo(
+    erroAtividadePeca(codigo, mensagemErroPeca(idioma, 'field', variaveis)),
+    'field',
+    variaveis,
+  );
+}
+
+/** Erro de catálogo da peça com chave/argumentos guardados para o boundary do
+ *  tutor (`activity-bridge.cjs:341`; `language-host.cjs:48`). */
+export function erroMensagemPeca(idioma, chave, variaveis = {}) {
+  return marcarErroCatalogo(new Error(mensagemErroPeca(idioma, chave, variaveis)), chave, variaveis);
 }

 /** `invalidValue` fiel (`desk/src/error-detail.mjs:64-66`): texto pt-BR, sem ponto final. */
@@ -389,11 +398,11 @@ export function inspecionarRoteiro(peca, entradasBrutas, idioma) {
     resultado = inspetor.analisar(definicao, valores);
   } catch (erro) {
     const recebido = erro instanceof Error ? erro.message : String(erro);
-    throw new Error(mensagemErroPeca(idioma, 'pieceRecording', {received: recebido}));
+    throw erroMensagemPeca(idioma, 'pieceRecording', {received: recebido});
   }
   const passos = resultado.passos;
   if (!(typeof passos === 'number' && Number.isInteger(passos) && passos >= 1 && passos <= 400)) {
-    throw new Error(mensagemErroPeca(idioma, 'pieceRecording', {received: descreverRecebido(passos)}));
+    throw erroMensagemPeca(idioma, 'pieceRecording', {received: descreverRecebido(passos)});
   }
   const avisos = resultado.avisos;
   return {
@@ -410,7 +419,7 @@ export function verificarRoteiro(peca, entradas, idioma) {
   const resultado = inspecionarRoteiro(peca, entradas, idioma);
   if (resultado.bloqueante) {
     const motivos = resultado.avisos.filter((aviso) => aviso.bloqueante).map((aviso) => aviso.texto).join('; ');
-    throw new Error(mensagemErroPeca(idioma, 'pieceBlocked', {reasons: motivos}));
+    throw erroMensagemPeca(idioma, 'pieceBlocked', {reasons: motivos});
   }
   return resultado.passos;
 }
diff --git a/summa-nativo/tauri/casca-real/shim-boot.mjs b/summa-nativo/tauri/casca-real/shim-boot.mjs
index e4920002..dc48456f 100644
--- a/summa-nativo/tauri/casca-real/shim-boot.mjs
+++ b/summa-nativo/tauri/casca-real/shim-boot.mjs
@@ -49,8 +49,8 @@ import {idiomaDoLocaleSistema, idiomaSalvoNormalizado, normalizarIdiomaTutor, re
 import {criarMetodosProvedores} from './provedores-shim.mjs';
 import {criarMetodosLivros} from './livros-shim.mjs';
 import {criarMetodosEstudo} from './estudo-shim.mjs';
-import {criarMetodosCartaoAtividades, criarRascunhosPreviaAtividade, montarDocumentoAtividade, normalizarSpecAtividade, sha256HexTexto} from './cartao-atividades-shim.mjs';
-import {criarMetodosPeca, erroPecaIdAusente, idAtividadeSeguro, mensagemErroPeca, validarEntradasVerPeca} from './peca-shim.mjs';
+import {criarMetodosCartaoAtividades, criarRascunhosPreviaAtividade, montarDocumentoAtividade, normalizarSpecAtividade, sha256HexTexto, traduzirErroAtividade} from './cartao-atividades-shim.mjs';
+import {criarMetodosPeca, erroMensagemPeca, erroPecaIdAusente, idAtividadeSeguro, validarEntradasVerPeca} from './peca-shim.mjs';
 import {criarLeitorPaginasPdf, renderizarPaginaPdf} from './pdfpagina-shim.mjs';
 import {lerPaginaCaderno, descomprimirGzipCaderno} from './caderno-shim.mjs';
 import {criarMedidorDePrevia} from './previsao-shim.mjs';
@@ -4018,7 +4018,7 @@ async function executarPedidoMesa(pedido) {
           };
         }
       } catch (erro) {
-        resultado.publishError = erro instanceof Error ? erro.message : String(erro);
+        resultado.publishError = traduzirErroAtividade(erro, idiomaTutorAtual());
       }
     }
     return resultado;
@@ -4282,7 +4282,7 @@ async function aoPedidoMesa(pedido) {
   try {
     resultado = await executarPedidoMesa(pedido);
   } catch (erro) {
-    resultado = {error: erro instanceof Error ? erro.message : String(erro)};
+    resultado = {error: traduzirErroAtividade(erro, idiomaTutorAtual())};
   }
   registrarReal('mesaPedido', `${pedido.kind} -> ${resultado?.error ? `erro: ${String(resultado.error).slice(0, 120)}` : 'ok'}`);
   await invoke('casca_mesa_responder', {id: pedido.id, resultado}).catch(() => {});
@@ -4614,7 +4614,7 @@ async function inspecionarPecaExecutor12(definicao, entradas) {
     (document.body || document.documentElement).appendChild(quadro);
   }).finally(() => quadro.remove());
   if (resultado?.erro) {
-    throw new Error(mensagemErroPeca(idiomaPeca12(), 'pieceRecording', {received: resultado.erro}));
+    throw erroMensagemPeca(idiomaPeca12(), 'pieceRecording', {received: resultado.erro});
   }
   const avisos = resultado?.avisos || [];
   return {
@@ -4628,7 +4628,7 @@ async function verificarPecaExecutor12(definicao, entradas = {}) {
   const resultado = await inspecionarPecaExecutor12(definicao, entradas);
   if (resultado.bloqueante) {
     const motivos = resultado.avisos.filter((aviso) => aviso.bloqueante).map((aviso) => aviso.texto).join('; ');
-    throw new Error(mensagemErroPeca(idiomaPeca12(), 'pieceBlocked', {reasons: motivos}));
+    throw erroMensagemPeca(idiomaPeca12(), 'pieceBlocked', {reasons: motivos});
   }
   return resultado.passos;
 }
diff --git a/summa-nativo/tauri/src-tauri/src/atividade_loja.rs b/summa-nativo/tauri/src-tauri/src/atividade_loja.rs
index 903ee575..245d367c 100644
--- a/summa-nativo/tauri/src-tauri/src/atividade_loja.rs
+++ b/summa-nativo/tauri/src-tauri/src/atividade_loja.rs
@@ -10,7 +10,11 @@ use serde_json::Value;

 use crate::config::{gravar_atomico, ler_bytes_com_retry};

-/// Teto de um arquivo da loja (o estado da 1.5.3 soma no máximo ~4,3 MiB).
+/// Teto de escrita de um arquivo da loja (o estado da 1.5.3 soma no máximo ~4,3 MiB).
+/// A leitura não tem teto e decodifica UTF-8 de forma tolerante, como o
+/// `fs.readFileSync(file, 'utf8')` da 1.5.3: bytes inválidos viram U+FFFD e o
+/// `JSON.parse` do shim devolve o `ActivityStoreError('CORRUPT')` do catálogo
+/// (`err.activity.corruptFile`), nunca um erro cru deste comando.
 pub const MAX_ARQUIVO_ATIVIDADE_BYTES: usize = 8 * 1024 * 1024;
 /// Teto da versão (o mesmo `normalizeVersion` de `activity-store.cjs:200-206`).
 pub const MAX_VERSAO_ATIVIDADE: u64 = 1_000_000;
@@ -80,17 +84,7 @@ fn caminho_doc(dir: &Path, pasta: &str, id: &str, versao: u64) -> Result<PathBuf

 fn ler_texto(caminho: &Path, comando: &str, etiqueta: &str) -> Result<Option<String>, String> {
     match ler_bytes_com_retry(caminho) {
-        Ok(bytes) => {
-            if bytes.len() > MAX_ARQUIVO_ATIVIDADE_BYTES {
-                return Err(format!(
-                    "{comando}: recebido {} bytes em {etiqueta}; esperado no máximo {MAX_ARQUIVO_ATIVIDADE_BYTES}.",
-                    bytes.len()
-                ));
-            }
-            String::from_utf8(bytes).map(Some).map_err(|_| {
-                format!("{comando}: {etiqueta} não é UTF-8; esperado JSON em texto.")
-            })
-        }
+        Ok(bytes) => Ok(Some(String::from_utf8_lossy(&bytes).into_owned())),
         Err(e) if e.kind() == std::io::ErrorKind::NotFound => Ok(None),
         Err(e) => Err(format!("{comando}: leitura de {etiqueta} falhou: {e}")),
     }
@@ -306,6 +300,29 @@ mod testes {
         let _ = std::fs::remove_dir_all(&dir);
     }

+    #[test]
+    fn le_utf8_invalido_como_node_e_sem_teto_de_leitura() {
+        let dir = dir_teste("utf8");
+        let pasta = pasta_ok();
+        let arquivo = dir.join("activities").join(&pasta).join("index.json");
+        std::fs::create_dir_all(arquivo.parent().unwrap()).unwrap();
+        /* `fs.readFileSync(file, 'utf8')` da 1.5.3 decodifica com U+FFFD e o
+           JSON.parse do shim vira ActivityStoreError CORRUPT corruptFile; não
+           pode virar erro cru do comando Rust. */
+        std::fs::write(&arquivo, [b'{', 0xff, b'}']).unwrap();
+        assert_eq!(
+            ler_index_atividade(&dir, &pasta).unwrap().as_deref(),
+            Some("{\u{FFFD}}")
+        );
+        let grande = "a".repeat(MAX_ARQUIVO_ATIVIDADE_BYTES + 16);
+        std::fs::write(&arquivo, &grande).unwrap();
+        assert_eq!(
+            ler_index_atividade(&dir, &pasta).unwrap().as_deref(),
+            Some(grande.as_str())
+        );
+        let _ = std::fs::remove_dir_all(&dir);
+    }
+
     #[test]
     fn validacao_recusa_pasta_id_versao_e_json_ruins() {
         let dir = dir_teste("validacao");
```
