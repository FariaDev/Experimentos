# B.11 R6 — modo mini (janela encolhe de verdade)

Fatia R6 da revisão geral (`REVISAO-GERAL-B11.md` §R6, P1): no porte,
`miniMode` estava ausente e o host resolvia `undefined`; o
`createMiniFlow` fiel lia `pinned=true` sobre o vazio, a UI ligava o
"mini" (chat em tela cheia) e acreditava que tinha minimizado, mas a
janela nunca encolhia. Esta fatia porta o caminho fiel inteiro:
renderer fiel intocado → shim valida o contrato → comando Rust
aplica a geometria do host fiel. `verify:fidelidade` 673 verde
(`casca-real/src/` intocado).

## O caminho real, fiel × porte

| Etapa | Fiel 1.5.3 (arquivo:linha) | Porte (arquivo:linha) |
|---|---|---|
| Renderer: fluxo ligar/desligar/pinar; `pinned = state?.alwaysOnTop !== false` | `casca-real/src/mini-mode.mjs:31-89` (`createMiniFlow`), `:47-48` | o mesmo arquivo byte-fiel, sem mudança: o porte agora responde de verdade |
| Preload: `miniMode(payload) → ipcRenderer.invoke('mini-mode', asPlain(payload))` | `/tmp/summa-nativo-ref/desk/preload.cjs:545` | `casca-real/mini-shim.mjs:76` (`criarMiniMode`), ligado em `casca-real/shim-boot.mjs:2761` |
| Contrato do pedido (`parseRequest`: objeto simples, `on`/`alwaysOnTop` booleanos) | `desk/mini-mode-host.cjs:114` | `casca-real/mini-shim.mjs:35` (`validarPedidoMini`, mesmo erro) + serde no Rust |
| Contrato da resposta (`{on, alwaysOnTop}` sempre) | `desk/mini-mode-host.cjs:137-138`, `:230` | `casca-real/mini-shim.mjs:60` (`validarRespostaMini`) + `EstadoMiniResposta` em `src-tauri/src/janela.rs:252` |
| Host: encolher/restaurar/pinar/persistir | `desk/mini-mode-host.cjs:159` (`runEnter`), `:186` (`leave`) | `src-tauri/src/janela.rs:555` (`casca_mini_modo`), `:424`/`:498`; registrado em `src-tauri/src/lib.rs:1336` |
| Geometria (tamanho, canto, limites, resgate) | `mini-mode-host.cjs:25-28`, `:31-56`; resgate em `desk/window-display-host.cjs` | `src-tauri/src/geometria.rs:327` (constantes), `:377` (`canto_do_mini`), `:392` (`limitar_mini`), `:415` (`resolver_mini`), `:450` (`resgatar_normais`) |
| Persistência (`miniBounds`/`miniAlwaysOnTop` no estado) | `saveState` do host (`mini-mode-host.cjs`, `stored()`/`pinned()` em `:137`) sobre o `desk.json` | `estado.json` do porte: `src-tauri/src/geometria.rs:480` (`mesclar_mini_no_estado`), leitura em `janela.rs:396` (`mini_salvo`) |

## O que o host fiel faz

- Liga (`{on:true}`): fotografa a janela (`{bounds normais via
  getNormalBounds, maximizada, tela cheia, sempre-no-topo, mínimo,
  menuBar}`), sai de tela cheia/maximizada (espera os eventos com
  teto de 1500 ms), resolve a colocação — bounds salvos visíveis
  limitados à tela deles, senão o canto inferior direito da área
  útil da tela da janela principal (`cornerBounds`) —, baixa o
  mínimo para 300×360 **antes** do `setBounds` (com os 900×650 da
  Mesa a janela não encolhia), esconde a menu bar, aplica
  360×480 e o sempre-no-topo persistido (ligado por padrão: só o
  `false` explícito desliga).
- Alterna o pino (`{alwaysOnTop}`): grava no estado e, ligado,
  aplica na hora.
- Desliga (`{on:false}`): lembra os bounds atuais do mini
  (`miniBounds`), restaura topo e menu bar, devolve os bounds
  normais resgatados (fora de toda tela → `placeWindow` na
  primária), restaura o mínimo e reaplica maximizada/tela cheia.
- Durante o mini: mover/redimensionar lembra os bounds (debounce
  350 ms); fechar sai do mini antes de o `persist()` gravar (os
  bounds do estado são sempre os normais, `windowBounds()`); reload
  do renderer e remoção de monitor reconciliam a janela.

## O que o porte faz

- `desk.miniMode` real no shim (`mini-shim.mjs`): valida o pedido
  com o `parseRequest` fiel (inclusive o `asPlain` do preload:
  `null` → `{}`), invoca `casca_mini_modo` e devolve o estado
  estruturado — **rejeitando** qualquer resposta sem os dois
  booleanos. O `undefined` do stub antigo, que lia `pinned=true`
  no vazio, agora cai no rollback do `createMiniFlow` (desfaz a
  tela cheia, segue desligado).
- `casca_mini_modo` (Rust, na janela que chamou): mesma ordem do
  host — pino gravado antes de ligar; ao entrar, sai de
  fullscreen/maximizada, fotografa bounds/maximizada/fullscreen/
  topo, baixa o mínimo para 300×360, aplica a colocação do
  `resolver_mini` (salvo visível limitado, senão canto da tela da
  janela) e o topo; ao sair, lembra os bounds do mini no
  `estado.json`, restaura topo → tamanho/posição (com o resgate
  de tela do fiel) → mínimo da config → maximizada → fullscreen.
- Persistência nas mesmas chaves do `desk.json` fiel
  (`miniBounds`, `miniAlwaysOnTop` no `estado.json`): com o mini
  ligado, o save do renderer funde os bounds **normais**
  fotografados (não os do mini) e os campos mini já em disco são
  preservados sobre cada save; fechar no mini lembra os bounds
  dele antes de destruir a janela; mover/redimensionar no mini
  lembra a posição (throttle de 350 ms). Sem allowlist nova de
  modo de prova: nenhuma sonda GUI foi criada nesta fatia.

## Prova (saídas reais desta fatia)

- Teste novo `tests/casca-b11-r6-minimode.test.mjs` (11 casos, sem
  GUI, fakes nomeados): **11/11** — ligar pelo `createMiniFlow`
  fiel encolhe a janela falsa no canto {1544, 544, 360, 480} com
  mínimo [300, 360] e estado coerente; pino salvo desligado relê
  `pinned=false` da resposta; `togglePin` grava/aplica nos dois
  sentidos; desligar restaura limites/mínimo/topo, lembra o lugar
  arrastado e devolve o chat (inclusive o `wasFull=true`); a
  resposta `undefined` do stub antigo rejeita e o fluxo desfaz;
  pedido inválido rejeita com o texto fiel sem invocar; o
  `window.desk.miniMode` do shim-boot real liga/desliga e a falha
  do comando sobe como rejeição; o bloco embutido do `casca.html`
  expõe o mesmo caminho funcional.
- `npm test`: **399 pass / 0 fail** (11 novos sobre a base).
- `npm run check`: sintaxe ok em 195 arquivos.
- `verify:fidelidade`: **673 arquivos conferem** com `desk/src`
  v1.5.3 — `casca-real/src/` intocado.
- `cargo test` pela trava
  (`CARGO_TARGET_DIR=~/Library/Caches/summa-nativo/target-tauri
  ../../comum/pesado.sh cargo test --manifest-path
  src-tauri/Cargo.toml`): **124 passed / 0 failed / 1 ignored**
  (exit 0), com os 7 testes novos verdes — 5 em
  `geometria::testes_mini` (canto/limites nos exemplos fiéis,
  salvo-visível × fora-da-tela, resgate, merge mini no estado) e
  2 em `janela::testes_janela::mini_*` (pino padrão ligado e
  mínimo por janela; gravar/relêr bounds+topo no estado).

## Limites honestos / DECISÃOs

1. **Sem prova em GUI nesta fatia** (por desenho): a geometria é
   provada por testes puros do `geometria.rs` e pelo fake
   nomeado do JS; a foto do par mini fiel×porte e a sonda GUI
   ficam com a fatia de capturas/sonda GUI (registrado no item de
   geometria do `PARIDADE.md`, sem caixa nova; dono:
   orquestrador).
2. **Mínimo restaurado pela config, não por getter**: o Tauri não
   expõe o mínimo atual; o porte volta para 900×650 (principal)
   ou 240×240 (lateral solta), os únicos mínimos que o app define
   fora do mini. No fiel é o `getMinimumSize()` fotografado.
3. **Menu bar sem equivalente**: o fiel esconde a menu bar da
   janela; no Tauri/macOS o menu é do app e no Win/Linux a
   decoração é a barra de título do porte — nada a esconder por
   janela. Se um dia a barra de título precisar sumir no mini,
   é fatia própria com foto.
4. **Sem settle por evento**: o fiel espera os eventos de
   desmaximizar/desfullscreen (teto 1500 ms); o porte lê os
   bounds logo após as chamadas síncronas ao SO. Em SO lento a
   foto pode guardar bounds transitórios — o resgate ao sair
   cobre tela errada, não tamanho parcial.
5. **Reload e monitor removido não reconciliam**: o fiel sai do
   mini no reload do renderer e recoloca o mini quando a tela
   some durante o gesto; no porte, recarregar no mini deixa a
   janela pequena com o fluxo desligado (o próximo liga não
   refotografa — o host já está ligado — e o desligar restaura
   normal). Laços de tela são reavaliados a cada ligar/desligar.
6. **Debounce virou throttle**: o gesto no mini grava
   `miniBounds` no máximo 1×/350 ms durante o movimento (e sempre
   ao sair/fechar), em vez de 350 ms depois de parar. O arquivo
   final é o mesmo; só a cadência de escrita difere.
7. **Fechar no mini não restaura a geometria**: o fiel restaura
   e fecha em seguida; o porte lembra os bounds, solta a foto e
   destrói a janela — o save final já carrega os bounds normais,
   então o efeito observável é o mesmo.
