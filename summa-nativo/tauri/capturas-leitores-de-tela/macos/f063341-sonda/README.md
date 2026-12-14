# Sonda de foco macOS — `f063341`

**O compositor recebeu foco no DOM nas duas solturas, mas o perdeu
antes da amostra seguinte.** A janela permaneceu key, o próprio WKWebView
permaneceu como primeiro respondente e `document.hasFocus()` continuou
`true`. O AX da janela solta expôs a área web, não o compositor.

## Método

- macOS 26.6.2 (25G83), arm64, VoiceOver 10 (993), **Curso sintético B9**,
  pt-BR, tema claro, runtime isolado. No Tauri, usei o checkout de
  `f063341c6f4ec281d947678225a2f52c69c0b1f6`.
- Build local não otimizada, com devtools habilitado:
  `npm run tauri build -- --debug --bundles app --features tauri/devtools`.
  O binário sem `.app` não inicia nesse macOS: o UserNotifications abortou
  com `bundleProxyForCurrentProcess is nil`. A sonda usou o executável
  dentro do bundle local, sem alterar esse código de inicialização.
- A [instrumentação local](instrumentacao.patch) é só observacional:
  um script de inicialização da janela filha registra `activeElement`
  (ID e tag), `document.hasFocus()`, eventos de `focus`/`blur`
  de `window` e de `#sidechat-prompt`, e amostras a cada ~100 ms
  por 5,2 s. A sonda AppKit executa na thread principal e lê
  `isKeyWindow`, a classe de `firstResponder` e se o objeto é o WKWebView
  ou um descendente (`NSView.isDescendantOf:`). Ela também amostra antes e
  depois da solicitação de foco nativo feita pelo shim.
- Acionei **Soltar em outra janela** com VO+Espaço. Registrei o instante
  da ação, AX logo após a tecla, VO+F4, AX após VO+F4 e outro AX ao fim
  da coleta. Não pressionei Tab na janela solta durante a coleta.
  Só então naveguei até **Trazer de volta à Mesa**, reacoplei e repeti
  a soltura. Os horários de AppKit e das marcações de teclado usam
  milissegundos Unix; no DOM, some `started` e `ms` para alinhar as séries.

Esta sonda compara o DOM, o primeiro respondente do AppKit e o foco
exposto ao VoiceOver. Uma amostra de DOM ou AppKit isolada não identifica
automaticamente o objeto AX que o VoiceOver vê.

## Primeira soltura e nova soltura no Tauri

Tempos em ms desde a marca imediatamente anterior ao VO+Espaço;
os tempos incluem o envio do atalho pelo System Events.

| Observação | Primeira soltura | Nova soltura |
|---|---:|---:|
| Primeira leitura AppKit: `key=true`, primeiro respondente = próprio WKWebView | +104 | +105 |
| Primeira leitura DOM: elemento ativo ainda indisponível, `hasFocus=true` | +154 | +156 |
| `DOMContentLoaded`: elemento ativo = `BODY`, sem ID | +302 | +296 |
| Solicitação de foco do shim: antes/depois com o mesmo respondente e `key=true` | +650 | +658 |
| Evento `focus` no compositor: `TEXTAREA#sidechat-prompt` ativo | +656 | +660 |
| Próxima amostra: elemento ativo = `BODY`, sem ID, `hasFocus=true` | +737 | +747 |
| Última leitura do DOM: ainda `BODY` e `hasFocus=true` | +5359 | +5359 |
| Última leitura AppKit: ainda key, primeiro respondente = próprio WKWebView | +5613 | +5605 |

- **Eventos:** cada série registrou um `prompt:focus`; nenhum
  `prompt:blur`, `window:focus` ou `window:blur` foi observado
  após a instalação dos listeners. A ausência de evento observado
  não significa que o elemento permaneceu ativo: as amostras mostram
  a volta ao `BODY`.
- **AppKit:** em todas as amostras da janela solta, o primeiro respondente
  era exatamente o WKWebView (a classe observada é a subclasse KVO de
  `WryWebView`), não apenas um descendente. Não houve perda de
  `document.hasFocus()` em nenhuma série.
- **VoiceOver/AX:** VO+F4 logo após a soltura anunciou
  `Summa — Curso sintético B9 web content has keyboard focus` nas duas
  séries. A primeira consulta AX, ainda durante a transição, retornou
  `-25212`. As consultas depois de VO+F4 e ao fim da coleta retornaram
  `AXWebArea`, descrição `Chat lateral`, sem ID DOM, nas duas.
  Ao reacoplar, VO+F4 e AX voltaram a identificar o compositor
  (`AXTextArea`, `sidechat-prompt`).

Dados brutos: [linha do tempo DOM/AppKit](tauri-timeline.log)
e [atalhos, fala e AX](tauri-vo-ax.txt).

## Checagem adicional: perda de foco sem trocar o textarea

Repeti a primeira soltura com a
[sonda complementar](instrumentacao-identidade.patch) aplicada sobre
a instrumentação inicial. Ela acompanha a identidade do textarea que
recebeu foco e observa os nós removidos de sua cadeia de ancestrais.
Em +657 ms, o textarea recebeu foco. Em +663 ms, o observador registrou
dois registros de remoção do ancestral `#sidechat`. Naquele momento
o textarea era **o mesmo nó**, continuava conectado e era localizado
pelo mesmo ID, mas o elemento ativo já era `BODY`. A janela seguiu
key, o WKWebView seguiu como primeiro respondente e `hasFocus=true`.
O AX ainda expôs a área web.

Isso descarta, neste teste, tanto a substituição do textarea quanto a
perda de foco nativo como explicação para o estado final. A perda de
foco no DOM coincide com a movimentação do painel; não foi registrada
a pilha das chamadas que alteraram o DOM. Pontos a conferir são
`mountSidechat` em `casca-real/src/sidechat/sidechat.mjs` (move o
painel existente ao contêiner) e `pintarSozinho` em
`casca-real/shim-boot.mjs` (move o painel solto para `document.body`).
Não atribuo os dois registros a essas funções sem uma pilha ou marcação
dos pontos de escrita.

Dados brutos: [identidade e mutações](tauri-identidade-timeline.log)
e [atalhos, fala e AX](tauri-identidade-vo-ax.txt).

## Comparação: Electron fiel v1.5.3

Usei `v1.5.3` de FariaDev/summa (commit
`4ff6c30692485c715875035b96467270b3e2a683`, extraído com `git archive`
e mantido sem alterações), Electron 45.6.1 e o mesmo cenário isolado.
Li o DOM pelo Chrome DevTools Protocol em loopback, sem abrir a janela
do Inspector. Na primeira soltura, as 50 amostras de +136 a +5258 ms
mostraram `TEXTAREA#sidechat-prompt` e `hasFocus=true`; na nova
soltura, as 50 amostras de +132 a +5272 ms mostraram o mesmo.
VO+F4 reportou `Mensagem no chat lateral text entry area has keyboard focus`
nas duas, e AX retornou o compositor. Não medi AppKit no Electron.

Dados brutos: [DOM, primeira soltura](electron-1-dom.jsonl),
[DOM, nova soltura](electron-2-dom.jsonl) e
[atalhos, fala e AX](electron-vo-ax.txt).
