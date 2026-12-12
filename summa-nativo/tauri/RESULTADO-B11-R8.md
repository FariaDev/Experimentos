# RESULTADO B.11 R8 — mídia local do histórico/conversa

Fatia R8 da revisão geral (`REVISAO-GERAL-B11.md`): no porte, `readImage`
e `historyMediaRead` não existiam — caíam no stub do Proxy do shim.
`chat-assets.mjs` recebia `!hit` e trocava a figura gerada pelo fallback
quebrado; `historyMediaRead` resolvia `undefined` e o `history-media.mjs`
recusava com "resposta de mídia inválida". As imagens de tool do histórico
local (#121) nunca apareciam.

## Papel fiel × porte

| Peça | Fiel (Summa 1.5.3) | Porte (esta fatia) |
|---|---|---|
| `readImage` (preload) | `desk/preload.cjs:431` — `readImage:p=>invoke('read-image',p)` | `casca-real/midia-shim.mjs` `criarMetodosMidia.readImage` → comando `casca_midia_imagem_ler` |
| canal da imagem | `desk/pdf-host.cjs:91-94` — hit devolve `{name, dataUrl}`, recusa devolve `null` (nunca lança) | `src-tauri/src/midia.rs` `ler_imagem`/`casca_midia_imagem_ler` — mesma forma, `None` = `null` |
| candidatos | `desk/lib.cjs:17-39` `imageCandidates` (trim, `<...>`, `file://`, teto 4096, prefixo local, extensão) | `candidatos_imagem` em `midia.rs`, regra por regra |
| leitura sob a raiz | `desk/prompt-images.cjs:24-41` `readableImage` (realpath sob `learningRoot`, ≤25 MiB, mapa de mimes) | `ler_imagem` (raiz = pasta isolada, ver DECISÃO R8-D1) |
| `historyMediaRead` (preload) | `desk/preload.cjs:433-437` — valida `hm-<32 hex>` e lança antes de invocar | `validarIdMidiaHistorico` em `midia-shim.mjs` — mesma recusa antes do invoke |
| canal do histórico | `desk/history-media-host.cjs:200-221` `read(id)` sobre o registro em memória da conversa aberta | `ler_midia_historico` sobre `history-media.json` da pasta isolada |
| consumidores | `desk/src/chat/chat-assets.mjs:26-31`, `desk/src/history/history-media.mjs:91-115` | os mesmos arquivos em `casca-real/src/`, intactos (fidelidade 673) |

Comandos registrados em `src-tauri/src/lib.rs` (`mod midia;` +
`generate_handler!`): `casca_midia_imagem_ler {dirCasca, caminho}` →
`{name, dataUrl} | null`; `casca_midia_historico_ler {dirCasca, id}` →
`{id, kind, mime, bytes, width?, height?, dataUrl? | text?}` ou erro com
recebido e esperado. Fiação no shim: `...metodosMidia` em
`casca-real/shim-boot.mjs` (ao lado da biblioteca R2). `casca.html`
regenerada por `scripts/gerar-shim-casca.mjs` (novo módulo embutido
`midia-shim.mjs`), commitada junto. Nada em `casca-real/src/` foi tocado.

## Validação do id nos dois lados

- **Formato** (idêntico): `^hm-[0-9a-f]{32}$` — minúsculas apenas.
  Fiel: `HISTORY_MEDIA_ID` (`preload.cjs:5`) + `MARKER_ID`
  (`history-media-host.cjs:15`). Porte: `validarIdMidiaHistorico` no shim
  (lança antes do invoke, como o preload fiel) e `id_historico_valido`
  no Rust (segunda barreira, para chamada direta ao comando).
- **Recusa de id malformado**: fiel lança `err.preload.historyMedia`
  (mensagem marcada) / `invalidRequest(... "string(hm-<32 hex>)")`;
  porte lança texto plano pt-BR com o recebido e o esperado
  (`mídia do histórico inválida: recebido …; esperado "hm-<32 hex>".`),
  a convenção do porte.
- **Fora do registro**: fiel recusa id que não é da conversa aberta
  (`history-media-host.cjs:209-211`, com checagem de remetente
  `mainFrame` no IPC). Porte recusa id fora do `history-media.json` da
  pasta isolada; a checagem de remetente não tem equivalente (o Tauri só
  entrega o invoke à webview da janela principal).
- **Tetos**: imagem 8 MiB de bytes, saída de ferramenta 4×400.000,
  resposta 12 MiB de caracteres — os mesmos do host fiel
  (`MAX_IMAGE_BYTES`, `MAX_TOOL_OUTPUT_BYTES`, `MAX_RESPONSE_CHARS`).
  O porte ainda exige `dataUrl` começar com `data:image/` (o registro em
  disco pode ser editado; o `responseError` do renderer exigiria o mesmo).

## DECISÃO R8-D1 — raiz e registro no porte

A raiz permitida do porte é a pasta isolada da casca (`dirCasca`), no
papel da `learningRoot` fiel; raízes de candidatos relativos:
`[pasta-pai, pasta]`, no papel de `[dirname(deskDir), deskDir, runtime]`
(sem runtime separado no porte). O registro do histórico mora em disco
(`<dirCasca>/history-media.json`) porque o porte ainda não markeriza o
payload ao abrir a conversa — ver limites.

## Saídas reais desta fatia

- `node --test tests/casca-b11-r8-media.test.mjs` → 6/6: hit de
  `readImage` com os bytes exatos do PNG sintético (gerado no teste:
  crc32 + zlib locais, 1×1), `null` fora da raiz/ausente/não-string,
  formas de `historyMediaRead` (imagem e saída), recusas de id
  malformado (sem invoke) e desconhecido (no comando), e o loader do
  `history-media.mjs` pintando o `img` com a data URL vinda do `desk`
  real montado pelo shim-boot — sem o estado de falha.
- `npm test` completo → 394 testes, 394 passam, 0 falham.
- `npm run verify:fidelidade` → 673 arquivos conferem (nenhum byte
  divergiu em `casca-real/src/`).
- `npm run check` → sintaxe ok em 195 arquivos.
- `cargo test` (trava `comum/pesado.sh`,
  `CARGO_TARGET_DIR=~/Library/Caches/summa-nativo/target-tauri`) →
  122 passam, 0 falham, 1 ignorado; filtrado `midia` → os 5 testes do
  módulo (`testes_midia::*`) passam por nome.

## Limites honestos

- **Quem popula o registro ainda não existe no porte.** O host fiel
  markeriza o payload na abertura (`markerize` sobre as mensagens da
  conversa aberta) e guarda as entradas no registro em memória. O porte
  não tem esse passo: hoje o histórico do tutor chega inline pelo
  conversor do shim, sem marcadores `hm-`. Esta fatia entrega a leitura
  completa dos dois canais na forma fiel; a população do
  `history-media.json` (markerize no caminho de abertura da conversa)
  é a fatia seguinte, com este dono: fiação do payload do histórico.
- **Raiz por pasta isolada, não por matéria.** Asset fora da
  `dirCasca` devolve `null` mesmo existindo no disco do usuário — é a
  fronteira atual do porte (não há `learningRoot` por curso).
- **`openImage` segue stub.** Fora do escopo R8; o diálogo de imagem
  chama `desk.openImage(file)` ao clicar em abrir e hoje recebe o stub
  nomeado do Proxy.
- **Par visual com imagem real do histórico pendente.** O caminho novo
  está provado por teste (shim → fake nomeado sobre fixture real →
  loader do renderer pintando), mas nenhuma captura compara fiel × porte
  com uma imagem real do histórico na tela. Dono: fatia de
  capturas/sonda GUI.
