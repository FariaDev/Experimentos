# RESULTADO B.11 R8-followup — registro de mídia do histórico populado ao abrir a conversa

Follow-up nomeado na R8 (`RESULTADO-B11-R8.md`, limites): a leitura
`casca_midia_historico_ler` existia com os tetos do host fiel, mas
ninguém populava o `history-media.json` — o porte abria a conversa com
as imagens inline, sem marcadores `hm-`. Esta fatia fecha esse caminho:
ao abrir a conversa, o payload de tela markeriza as imagens e o
registro é gravado no mesmo formato e com os mesmos tetos da fiel.

**Ordem de merge:** esta branch traz os dois commits da R8 por
cherry-pick (`997d40b`, `6f8f11c`, sobre `e97a052`) — o merge dela só
pode ir **depois** do merge da R8. No cherry-pick, `casca.html` foi
regenerada (`node scripts/gerar-shim-casca.mjs`) e o gerador ficou com
a união dos módulos embutidos (`midia-shim.mjs` da R8 junto de
`config-shim.mjs`/`pdf-grants-shim.mjs` que entraram depois).

## Fiel × porte antes × porte depois

| Peça | Fiel (Summa 1.5.3) | Porte antes | Porte depois (esta fatia) |
|---|---|---|---|
| Abertura que markeriza | `desk/tutor-session-ipc.cjs:81` (`screenMessages` do `pi-connect`); `desk/course-state-host.cjs:243` (`initialData`) | — (ninguém) | `historicoParaTela` no `connect`/`openSession` (`casca-real/apoio-shim.mjs:425,632`), fiado em `casca-real/shim-boot.mjs:2400,2703` |
| Corte de imagens antigas | `trimMessageImages` (`desk/prompt-images.cjs:98-107`): últimas 6 mensagens com imagem | sem corte: tudo inline | `cortarImagensAntigas` (`casca-real/midia-shim.mjs`), espelho regra por regra |
| Markerize | `markerize` (`desk/history-media-host.cjs:195-202`) → `markerizeMessage:174-193` → `markerizeImage:144-158` | — | `criarMarkerizadorHistorico` (`casca-real/midia-shim.mjs:145`) |
| Id opaco | `mediaId` (`history-media-host.cjs:44-46`): `hm-` + sha256(sessão\0kind\0conteúdo)[:32] | — | idêntico, sobre WebCrypto (`midia-shim.mjs`, `idMidiaHistorico`) |
| URL-marcador e parte | `markerUrl:55-60`, `markedImagePart:86-91` (`mesa-history-media:<id>?b=&m=&w=&h=`, `source`/`sourceUrl` preservados) | parte inline `{type:'image', data, mimeType, source}` do conversor | `parteImagemMarcada`, mesma forma |
| Registro | em memória, por conversa aberta (`register:129-141`), limpo na troca (`resetIfSessionChanged:120-126`) | arquivo vazio para sempre (nada gravava) | `history-media.json` regravado a cada abertura por `casca_midia_historico_gravar` (`src-tauri/src/midia_registro.rs:103,122`; comando em `src-tauri/src/lib.rs`), escrita atômica |
| Tetos do registro | `MAX_ENTRIES` 20000 e `MAX_TOTAL_BYTES` 128 MiB, despejo FIFO (`history-media-host.cjs:27-28,134-140`) | — | os mesmos, no writer Rust (`midia_registro.rs:15-16`, `monte_registro:78`) |
| Leitura | `read:204-231` (id da conversa aberta, tetos por tipo e de resposta) | R8: `ler_midia_historico` sobre o arquivo | inalterada — agora resolve de verdade |

Nada em `casca-real/src/` foi tocado (fidelidade 673 abaixo).
`carryFrom`, `exportChat` e `retryLastTurn` seguem lendo a fonte
convertida cheia por `historicoConvertido`, como a fiel lê o descritor
no que não é tela ("exportação e uso offline continuam lendo a fonte
completa", `history-media-host.cjs:7-11`); o `historicoPrincipal` do
lado (contexto de texto) também não markeriza.

## Reprodução antes da correção (sonda nomeada)

Sonda sobre o caminho real importável (`criarMetodosTutor.connect` com
fakes nomeados; conversa sintética com imagem de leitura de PDF), antes
da correção:

```
parte de imagem no payload: {"type":"image","data":"iVBORw0KGgo=","mimeType":"image/png","source":"mesa-pdf-mark:3:aula.pdf#call=call1"}
history-media.json existe? false
comando casca_midia_historico_gravar chamado? false
RESULTADO DA SONDA: FALHA — imagem inline sem marcador, registro vazio (comportamento atual)
```

Depois da correção, a mesma sonda (com a fiação do shim-boot):

```
parte de imagem no payload: {"type":"image","mimeType":"image/png","url":"mesa-history-media:hm-4b80f025280d4d57fb6c4e53a32a4d45?b=8&m=image%2Fpng","historyMedia":{"id":"hm-4b80f025280d4d57fb6c4e53a32a4d45","kind":"image","mime":"image/png","bytes":8},"source":"mesa-pdf-mark:3:aula.pdf#call=call1"}
history-media.json existe? true
comando casca_midia_historico_gravar chamado? true
historyMediaRead resolveu: {"id":"hm-4b80f025280d4d57fb6c4e53a32a4d45","kind":"image","mime":"image/png","bytes":8,"dataUrl":"data:image/png;base64,iVBORw0KGgo="}
bytes iguais? true
```

O id `hm-4b80f025280d4d57fb6c4e53a32a4d45` foi conferido fora do shim,
com o `crypto` do Node sobre a fórmula fiel
(`sessão=tutor/ses_local_1`, conteúdo `data:image/png;base64,iVBORw0KGgo=`):
o mesmo valor.

## Provas (saídas reais desta fatia)

- `node --test tests/casca-b11-r8-popular-historico.test.mjs` → 8/8:
  connect com imagem sintética → marcador no payload (sem base64),
  registro em disco na forma fiel `{id → {kind, mime, bytes, dataUrl}}`
  e `historyMediaRead` real resolvendo os mesmos bytes; troca de
  conversa substitui o registro (id anterior recusado, novo resolve,
  reabrir devolve o mesmo id); corte das 6 últimas (8 imagens → 6 no
  payload e no registro, fonte intacta); unidade das formas
  `data`/`url`, dimensões com/sem par, imagem sem byte inline intacta,
  `toolCall` intacto; falha de gravação → payload original + log
  nomeado; sessão vazia → corte sem marcador + registro `[]`.
- `node --test tests/casca-b11-r8-media.test.mjs` (R8) → 6/6.
- `npm test` completo → 422 testes, 422 passam, 0 falham.
- `npm run check` → sintaxe ok em 202 arquivos.
- `npm run verify:fidelidade` → 673 arquivos conferem (nenhum byte
  divergiu em `casca-real/src/`).
- `cargo test` pela trava (`../comum/pesado.sh`, redirect para arquivo)
  → 125 passam, 0 falham, 1 ignorado; filtrado `midia` → 8/8
  (`testes_midia::*`: os 5 da R8 + gravar→ler os mesmos bytes, recusa de
  entrada malformada sem gravar nada, despejo FIFO pelos tetos).

O par visual fiel × porte do histórico com imagem real **não** foi
exercitado em GUI nesta fatia (ver limites): a prova é o caminho real
importável nos dois lados — markerize/gravação (JS+Rust) e leitura
(R8) — sem captura de tela.

## DECISÃOs desta fatia

1. **Onde markeriza (shim JS, não Rust).** 1.5.3: host em memória no
   processo principal, sobre o payload do connect. Porte: o payload
   nasce no shim (conversor do apoio), sem host residente — o
   markerize mora no `midia-shim.mjs` (WebCrypto, o padrão da
   biblioteca R2 neste bloco embutido) e o Rust só valida/persiste/
   despeja. Recomendação: manter. Visível: **sim** no payload (marcador
   no lugar do base64; as imagens cortadas somem da tela como na fiel);
   na tela final, o loader pinta a mesma imagem.
2. **Registro substituído a cada abertura, sem campo de sessão em
   disco.** 1.5.3: `resetIfSessionChanged` limpa a memória e o `read`
   confere `entry.session`. Porte (DECISÃO R8-D1 estendida): cada
   abertura regrava só as suas entradas; o id embute a sessão no hash.
   Recomendação: manter. Visível: não.
3. **Só imagens; saída de ferramenta não é markerizada na abertura.**
   1.5.3: `toolResult` ≥ 16 KiB vira resumo + marcador
   (`MIN_TOOL_OUTPUT_BYTES`, `history-media-host.cjs:19`). Porte: o
   payload do connect não tem `toolResult` — o conversor embute o
   resultado no `toolCall.result` (teto próprio de 100000) e o diário
   vivo usa o `resultMarker` do SSE. A leitura R8 já aceita
   `tool-output` se um dia entrar. Recomendação: fatia própria se o par
   visual do diário cobrar; não inventar forma paralela agora.
   Visível: não.
4. **Falha de gravar o registro devolve o payload original inline.**
   1.5.3: sem esse modo de falha (memória). Porte: marcador sem
   registro quebraria o loader; o fallback loga nomeado
   (`midiaHistorico.gravar`) e degrada para o comportamento anterior.
   Recomendação: manter. Visível: não (na falha, a tela volta a mostrar
   inline como antes da fatia).
5. **Sessão do id é o `descricao.path` do porte** (`tutor/ses_local_N`),
   no papel do `live.session` fiel. Opaco e estável; o renderer nunca
   vê caminho. Recomendação: manter. Visível: não.
6. **Tetos divididos como na fiel:** contagem/total (20000 / 128 MiB,
   FIFO) na gravação; bytes por tipo (8 MiB / 4×400000) e resposta
   (12 MiB de caracteres) na leitura R8. Imagem sem byte inline ou com
   `data` vazio fica intacta no payload, como o `inlineImageOf` fiel
   devolve a parte. Recomendação: manter. Visível: não.

## Limites honestos

- **`openImage` segue stub** (fora de escopo, como na R8).
- **Par visual do histórico com imagem real pendente.** O caminho novo
  está provado por teste dos dois lados (abertura que popula + leitura
  que resolve), sem GUI. Dono: fatia de capturas/sonda GUI; o item de
  histórico no PARIDADE segue `[~]` pela regra b — só a nota mudou.
- **O conversor do porte não emite imagens do aluno** (mensagem `user`
  só com texto); o markerize cobre o papel `user` quando o conversor
  as trouxer (provado na unidade). Esse gap é do conversor, não desta
  fiação.
- **Boot sem histórico:** `init`/`getConfig` seguem com `messages: []`
  (o histórico chega pelo connect), então não há markerize no
  `initialData` do porte — correspondente fiel é o `pi-connect` desta
  fatia.
- **Uma janela, um registro:** abrir a mesma conversa em duas janelas
  não é cenário do porte; o arquivo é da pasta isolada, substituído a
  cada abertura.
