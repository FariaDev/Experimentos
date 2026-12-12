# RESULTADO B.11 — Ambitus (D27/D28): a ponte produtora da 1.5.3 no shim

Veredito: a 1.5.3 **tem ponte produtora real e funcionando por desenho** —
não é paridade de ausência. Um host HTTP em 127.0.0.1 (token em
`runtime/ambitus-bridge.json`, modo 0600) serve o cliente externo Ambitus:
long-poll de pedidos de página, entrega da página atual, envio de página ao
chat lateral e leitura de tinta (#105/#158). Nesta fatia a lógica inteira
foi portada 1:1 para o shim (`ambitus-{png,shim,rotas}.mjs` + fiação no
`shim-boot`/`conferir-shim`/`config-*`), provada com produtor fake nomeado
produtor → evento → ramo (Conferir e tinta) nos logs. **O que não foi
portado é o ouvinte TCP**: WebView não escuta porta, e o Rust desta árvore
não tem servidor de produção (`grep -rn TcpListener src-tauri/src/` só acha
fixtures de teste em `lib.rs:1389` e `tutor.rs:639`). Sem ouvinte, nenhum
poll chega em produção e `ambitusLinked` fica `false` — o mesmo valor dos
stubs de antes, agora por construção e não por constante. O ouvinte é o
limite nomeado com dono **transferência** (fatia Rust irmã da do celular,
D23); nenhum `[x]` desta fatia repousa sobre stub, e a caixa do item segue
`[~]` até o merge julgar (nota no `PARIDADE.md`).

Base: esta worktree em `9abf5e2` (pós-merge R6). Os ramos que a tarefa cita
como já espelhados vivem em branches ainda não mescladas — a fatia
menus/conferir `ce6b2e2` (`ambitusConferirLigado()`) e o followup R12
`a37bdb2` (stubs D27/D28 em `shim-boot`) — e foram lidos por
`git show` nessas commits; no merge, a fonte do "ligado" dessas duas é o
`ponteAmbitus.linked()` desta fatia, sem remoção de nenhum módulo embutido:
o gerador soma `ambitus-{png,shim,rotas}` à união que vier mesclada.

## 1. Quem produz na fiel (arquivo:linha, cópia `/tmp/summa-nativo-ref` 1.5.3)

| Peça | Produtor fiel | Consumidor fiel |
|---|---|---|
| Eventos ao renderer `ambitus-page`, `ambitus-page-thumb`, `capture-availability`; chamadas `ambitus-ink-status`, `ambitus-ink-set` | `desk/preload.cjs:530` (`onAmbitusPage`), `:541` (`onAmbitusPageThumb`), `:540` (`onCaptureAvailability`), `:377-378` (status/set) | `desk/src/main.mjs:83` assina os três e liga `createAmbitusPage`/`setTutorNotebookThumb`/`applyCaptureAvailability`; `desk/src/state.mjs:290` guarda `captureOk`/`ambitusLink` e move o botão Conferir |
| Host HTTP + token + tetos | `desk/ambitus-bridge-host.cjs:27` (`BRIDGE_NAME`), `:30` (`PNG_CAP` 8 MiB), `:38` (`ANSWER_CAP`), `:221` (`authorized`: Host loopback + `timingSafeEqual`), `:260` (`createAmbitusBridgeHost`), `:318` (`handle`), `:444` (token `randomBytes(32)`; arquivo 0600 no cabeçalho `:12`) | o cliente Ambitus externo (app Xournal++ modificado) lê o arquivo e fala as rotas |
| Rotas | `POST /ler-tinta` (achata #105, `pickModel`, `readText`, busy/teto de 90 s), `POST /mandar-pagina` (`parsePageRequest` `:173`), `GET /pedido-pagina` (long-poll), `POST /pagina-atual` (`parsePageAnswer` `:201`) — tudo em `ambitus-bridge-host.cjs:318-470` | broker e `sendPage` abaixo |
| Broker do long-poll | `desk/ambitus-page-broker.cjs:42` (`createPageBroker`): um poll por vez (o novo fecha o anterior com 409), graça de 3 s entre polls, resposta em 5 s, `onLinkChange` | `poll`/`answer`/`request` chamados pelo host e pelo wiring |
| Fiação e tinta | `desk/ambitus-bridge-wiring.cjs:129` (`registerAmbitusBridge`), `:169` (`inkStatus`), `:182` (`setInkReading` confere o modelo antes de gravar), `:28` (`currentSelection`), `:75` (`sendPageToSidechat`: existe → autoriza → emite `ambitus-page`/`ambitus-page-thumb`), `:105` (`requestAmbitusPage`) | IPC `ambitus-ink-status`/`ambitus-ink-set`; a tela liga/desliga em `desk/src/settings/settings-ink.mjs:47` |
| Modelo que pode ler | `desk/notebook-ink-model.cjs:39` (`selectInkModel`: visão pelo `input` do catálogo; grátis do Zen — custo 0/0 — recusado) | `pickReader` do wiring |
| Leitura da tinta | `desk/src/agents/notebook-ink-bridge.cjs:21` (`INK_PROMPTS`, prompt fixo por idioma), `:57` (`readInk`: sessão descartável, texto nunca logado) | `readText` do host `/ler-tinta` |
| Achatamento #105 | `desk/png-flatten.cjs:171` (`flattenPng`: compõe RGBA sobre branco; formato não tratado volta o original com log) | host (tinta e página), antes de motor/miniatura/disco |
| Liga o botão Conferir | `desk/src/boot-host.mts:241-244` (`ambitusLinkedSource` default `false`, `setAmbitusLinked`, `captureAvailable = windowCap \|\| linked`) + `desk/main.cjs:231` (`registerAmbitusBridge(...)` e `setAmbitusLinked(bridge.linked)`; `onLinkChange` liga o atalho global, refaz o menu e envia `capture-availability`) + `:380` (`ambitus:{linked,request}` do host do Conferir) + `:153` (`writingApp: () => ambitusLinked() ? 'Ambitus' : 'Xournal++'` em `desk-menu.cjs:78`) | payload inicial em `desk/src/boot-ipc-host.mts:107` |
| Ramo do Conferir | `desk/conferir-host.cjs:103` (`viaAmbitus = ambitus && !currentChoice() && ambitus.linked()`), `:105-116` (`ambitusPage`: sem página/sem resposta lançam `err.ambitus.noPage/noAnswer`; senão `{title, dataUrl, app:'Ambitus', ambitus:{caminho,pagina,nome,recorte?}}`) | `desk.captureReady` quando não há app escolhido |

Grep exaustivo que sustenta o mapa (só leitura na cópia; nenhum
`npm`/build rodado lá): termos `ambitusLinked`, `setAmbitusLinked`,
`ambitusInk`, `onAmbitus`, `ambitus-page`, `ambitus-bridge`,
`registerAmbitusBridge`, `capture-availability`, `writingApp` sobre
`desk/**/*.cjs|mjs|mts` e `core/**`, fora `node_modules`. O cliente externo
que faz o poll e posta `/pagina-atual` e `/ler-tinta` não está na cópia
(é o app Ambitus/Xournal++ modificado); a cópia é o servidor inteiro dele.

Quem escreve os ramos já espelhados no porte, antes desta fatia:
`ambitusLinked: false` constante nos três payloads do `shim-boot` (dados
iniciais, `getConfig`, disparo de boot de `onCaptureAvailability`),
`ambitusInkStatus`/`ambitusInkSet` devolvendo `{enabled:false}` cru e
`onAmbitusPage`/`onAmbitusPageThumb` na lista de ouvintes que registram e
nunca disparam; no Conferir, nenhum ramo Ambitus (só captura de janela). É
essa escrita que esta fatia substitui peça a peça abaixo.

## 2. Cotejo fiel × porte (arquivo:linha no porte)

| Peça | Porte |
|---|---|
| Broker (poll/409/graça/resposta) | `casca-real/ambitus-shim.mjs:55` `criarBrokerPaginaAmbitus` — mesmos padrões 25 s/5 s/3 s/2 s, vencíveis nos testes |
| Modelo da tinta | `ambitus-shim.mjs:181` `selecionarModeloTintaAmbitus` (visão = `input` contém `image`; custo 0/0 = grátis; esforço só se estiver nas `variants`) |
| Parsers de página | `ambitus-shim.mjs:288` `analisarPedidoPaginaAmbitus` e `:311` `analisarRespostaPaginaAmbitus` (path absoluto `.xopp`, página 1–100000, nome saneado, `recorte` validado, PNG achatado) |
| Rotas + auth + tetos | `casca-real/ambitus-rotas.mjs:43` `criarManipuladorRotasAmbitus`, `:21` token em tempo constante, `:65` `lerPaginaTintaAmbitus` (busy/teto/abort); fronteira `manipular({metodo,caminho,host,token,contentType,corpo,sinal})` |
| Fiação (estado, seleção, catálogo sob demanda) | `ambitus-shim.mjs:347` `criarPonteAmbitus`; `:387` `sendPage`, `:423` `requestPage`, `:451` `inkStatus`, `:464` `setInkReading` (mesma mensagem de erro da fiel) |
| Achatamento #105 | `casca-real/ambitus-png.mjs:236` `achatarPngSobreBrancoAmb` — mesma matemática do `png-flatten.cjs` fiel, com `DecompressionStream`/`CompressionStream` no lugar do `zlib` síncrono (por isso assíncrono) |
| Métodos `ambitusInkStatus`/`ambitusInkSet` | `casca-real/shim-boot.mjs:2882` e `:2887`, sobre o `inkReading` do estado isolado (patch + persistência como os demais) |
| Ouvintes `onAmbitusPage`/`onAmbitusPageThumb` | `shim-boot.mjs:3211-3212` reais (`registrarOuvinteReal`); quem dispara é `sendPage` pela fronteira `emitirPagina`/`emitirThumb` (`shim-boot.mjs:895`, ponte criada antes do Conferir) |
| Leitura de tinta em produção | `shim-boot.mjs:860` `lerTintaAmbitus`: sessão descartável `notebook-ink-*` no tutor, prompt fiel por idioma, texto por sondagem de `message?limit=10&order=desc`, sessão apagada no `finally`; texto nunca logado |
| Miniatura sem PNG | `shim-boot.mjs:1958` `lerPaginaCadernoComMundo` (o leitor da fatia 12 extraído do ramo `notebook-page`, um portão só) + `:1996` `renderThumbAmbitus` |
| Ramo Ambitus do Conferir | `casca-real/conferir-shim.mjs:302` (sem escolha + ligado → `ambitusPedido` → `{title, dataUrl, app:'Ambitus', ambitus:{...}}`; erros com os textos fiéis pt/EN) |
| `ambitusLinked`/`captureAvailable` | `shim-boot.mjs` dados iniciais, `getConfig` e disparo de boot com `ponteAmbitus.linked()` e a soma `janela \|\| linked`; `casca-real/config-metodos.mjs:238-239` idem via dependência opcional `ambitusLigado` |
| Virada do link | `aoMudarLink` da ponte (`shim-boot.mjs:926`): republica `onCaptureAvailability` com o payload fiel e ressincroniza o menu nativo |
| Menu «Conferir no Ambitus» | pedido do menu com `conferirApp` reserva `{app:'Ambitus'}` quando ligado e sem escolha (o `writingApp` fiel); fiação em `sincronizarMenuNativo` |

## 3. DECISÃOs (visível = produtor fake → evento/ramo observado em teste)

- **D1 — Broker 1:1.** Visível **sim** nos testes (poll do produtor fake
  recebe o pedido; segundo poll substitui com 409; queda só após a graça);
  em produção, **não** (ninguém faz poll sem o ouvinte).
- **D2 — Rotas, auth e tetos.** Visível **sim** (token/Host errados 403,
  corpo/tipo errado 400, rota estranha 404, teto de PNG); produção **não**
  (fronteira injetada, sem porta).
- **D3 — `mandar-pagina` → `onAmbitusPage`/`onAmbitusPageThumb`.** Visível
  **sim** (página e miniatura capturadas pelo fake; arquivo sumido →
  `not-found`); produção **não**.
- **D4 — Miniatura sem PNG pelo leitor do executor.** Visível **sim** com
  `renderizarThumb` fake na ponte (emite depois; falha vira log sem
  miniatura e não derruba a página); o `renderThumbAmbitus` de produção
  **não** foi exercitado ao vivo nesta fatia (exige app Tauri + `.xopp`
  sintético; o leitor por baixo é o mesmo já provado na fatia 12).
- **D5 — Interruptor da tinta conferido.** Visível **sim**: ligar com
  modelo pago de visão grava; `free`/`no-vision`/`no-model` não gravam e
  devolvem o motivo; desligado não lê catálogo; payload estranho lança a
  mensagem fiel. Ao vivo com catálogo real: **não** exercitado nesta fatia.
- **D6 — `/ler-tinta` (achata → modelo → texto; busy/teto).** Visível
  **sim** com `readText` fake (texto volta; concorrente `busy`; teto
  `timeout`; desligado `disabled`); a sessão descartável de produção
  (`lerTintaAmbitus`) **não** foi provada contra um OpenCode real — e hoje
  é inalcançável sem ouvinte.
- **D7 — Ramo Ambitus do Conferir.** Visível **sim**: produtor fake →
  `captureReady` devolve a página com `app:'Ambitus'`, título e recorte da
  fiel, sem tocar o invoke de captura; `sem-pagina` e timeout viram os
  textos fiéis; escolha salva volta ao caminho da janela. Produção: **não**
  até o ouvinte existir.
- **D8 — Disponibilidade e menu.** O payload carrega `ambitusLinked()` nos
  três lugares e a virada do link republica `onCaptureAvailability`
  (sequência `[true,false]` provada no fake). Em produção o link nunca
  sobe sem ouvinte, então o valor segue `false` — visível **não** ao vivo;
  a fiação está provada pelo fake e pelo boot da suíte.
- **D9 — Achatamento #105.** Visível **sim** em bytes: RGBA
  `(255,0,0,128)` compõe para RGB `(255,127,127)`; RGB e lixo voltam o
  original (o lixo com a linha de log da fiel).

## 4. Limites honestos

- **Transporte (o limite central).** A fiel escuta HTTP e escreve
  `ambitus-bridge.json`; o shim recebe pedidos já entregues por
  `manipular`. Falta o ouvinte Rust (porta efêmera, token de 32 bytes,
  arquivo 0600, teto aplicado **durante** a leitura do corpo — aqui o corpo
  já chega materializado e o teto é conferido sobre o tamanho). Dono:
  transferência, fatia irmã da do celular (D23). Até lá, `linked()` é
  sempre `false` em produção e os ramos D3/D6/D7 não disparam ao vivo —
  honestamente, o comportamento observável em produção é idêntico ao dos
  stubs anteriores; o que muda é que a lógica está portada e provada.
- **Identidade inerte.** A ponte de produção nasce com
  `{token:'', porta:0}`: o manipulador recusa tudo (token vazio nunca
  confere), então nada fica exposto enquanto o ouvinte não existir. O
  ouvinte futuro gera a identidade como a fiel e a injeta aqui.
- **Leitura de tinta de produção não provada** contra OpenCode real
  (sessão descartável + sondagem de mensagens é a tradução do desenho
  fiel sobre o `tutorHttp` do porte; o rastro SSE do turno principal não
  serve, porque a sessão é descartável). O motivo `quota` do
  `readInk` fiel não é espelhado: a leitura de produção devolve
  texto ou `timeout`.
- **`janelaPresente` sempre `true`.** A fiel recusa com `no-window` quando
  a janela Electron morreu; no Tauri a janela morta encerra o próprio
  shim, então o ramo é inalcançável por construção.
- **Caminho absoluto** aceita `/…` e `C:\…` (a fiel usa o `path.isAbsolute`
  da plataforma; no macOS é o mesmo `/…`).
- **Nada de GUI/captura nesta fatia**: nenhum dado real foi fotografado;
  toda a prova é sintética em teste (arquivo, catálogo, PNG e texto fake).

## 5. Testes (saídas reais)

`tests/casca-b11-ambitus.test.mjs` (novo, 10 testes; fakes nomeados
`criarMundoAmbitusFake`, `criarProdutorAmbitusFake`,
`criarConferirSobrePonteFake`):

```
✔ modelo da tinta: sem modelo, sem visão e grátis recusam; pago com visão (e esforço válido) passa
✔ Conferir pelo Ambitus: poll do produtor → resposta → página Ambitus, sem tocar a captura de janela
✔ Conferir pelo Ambitus: sem página e sem resposta viram os textos fiéis
✔ Conferir com escolha salva ignora o Ambitus e captura a janela como antes
✔ mandar-pagina: arquivo vivo emite página e miniatura; sumido responde not-found; inválido, 400
✔ mandar-pagina sem PNG: a miniatura é renderizada depois, sem segurar a resposta
✔ tinta: ligar confere o catálogo antes de gravar; motivo não grava; payload estranho lança o texto fiel
✔ ler-tinta: produtor → texto lido; token/Host errados 403; desligado disabled; concorrente busy; teto timeout
✔ link: poll novo substitui o anterior (409) e a queda só vale depois da graça
✔ achatamento #105: RGBA semitransparente compõe sobre branco; RGB e lixo passam com o original
ℹ tests 10 · pass 10 · fail 0
```

Suíte da fatia (via `summa-nativo/comum/pesado.sh`, saída integral em
arquivo, grep dos totais):

```
$ npm install --no-audit --no-fund   → added 45 packages in 1s (exit 0)
$ npm test                           → ℹ tests 469 · pass 469 · fail 0 (exit 0)
$ npm run check                      → check: sintaxe ok em 214 arquivos. (exit 0)
$ npm run verify:fidelidade          → verify:fidelidade: ok — 673 arquivos conferem com desk/src v1.5.3 (nenhum byte divergiu). (exit 0)
```

`casca.html` regenerado com `node scripts/gerar-shim-casca.mjs` (módulos
novos somados à união; nenhum removido) e o script embutido conferido com
`node --check`. Sem toque em Rust (destino `CARGO_TARGET_DIR` nem foi
acionado) e sem toque em `casca-real/src/` (os 673 da fidelidade seguem
verdes). `node_modules`/`dist` limpos ao fim; disco medido após a limpeza
e antes dos commits: 27.950.548 KiB livres (piso 26.214.400 KiB).

Comissão sugerida: (1) a ponte no shim + Conferir/config/boot; (2) este
RESULTADO + nota no PARIDADE.
