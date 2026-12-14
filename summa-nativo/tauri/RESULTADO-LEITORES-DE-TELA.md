# Prova de campo — leitores de tela (B.11, item 13)

## Linux — Orca

**[~] Não há paridade completa com Orca.** Ubuntu 22.04.5 LTS (amd64),
Plasma/KWin 5.24.7, X11/TigerVNC, Orca 42.0, AT-SPI 2.44.0,
Speech Dispatcher 0.11.1 e WebKitGTK 2.50.4. Porte instalado pelo
`.deb` do [CI 49198085940](https://github.com/FariaDev/Experimentos/actions/runs/49198085940)
(`fc31f1b`, sem diferença de código para `bfbe5e8`);
SHA-256 `2049c1e356418582dbc4de32eeec30df506bc88efbc6baa2e5152eba27700f68`.
Fiel `v1.5.3` (`4ff6c306`, Electron 45.6.1), executada de uma cópia
somente leitura. As quatro combinações usaram o mesmo curso sintético,
pt-BR, 1100 × 700 na principal, sem PDF carregado.

| Superfície | Fiel 1.5.3 | Porte Tauri | Evidência (claro / escuro) |
| --- | --- | --- | --- |
| Principal | Orca passou por título/abas, Busca, leitor, tutor e compositor. | Anunciou título, Menu da Summa, matéria, Plano, Estudar e Buscar ações. Ao avançar por Tab de Buscar ações a Configurações, houve foco na tela, mas o anúncio faltou e os Tabs seguintes só ecoaram a tecla. Isso ocorreu nos dois temas. Em percurso reverso separado, o Orca anunciou controles do tutor e da calculadora. | Fiel: [claro](capturas-prova-leitores/linux/fiel-claro-principal.png) / [escuro](capturas-prova-leitores/linux/fiel-escuro-principal.png). Porte: [claro](capturas-prova-leitores/linux/porte-claro-principal.png) / [escuro](capturas-prova-leitores/linux/porte-escuro-principal.png); [foco sem anúncio](capturas-prova-leitores/linux/porte-claro-foco-configuracoes.png). |
| Lateral solta | Título, ações e compositor anunciados nos dois temas. | Título final “Chat lateral” (antes, “Tauri App frame”), ações e compositor anunciados nos dois temas nas repetições. O silêncio da primeira corrida clara não se repetiu. “Mensagem no chat lateral” ainda foi anunciada como `embedded`, não `entry`. | Fiel: [claro](capturas-prova-leitores/linux/fiel-claro-lateral.png) / [escuro](capturas-prova-leitores/linux/fiel-escuro-lateral.png). Porte: [claro](capturas-prova-leitores/linux/porte-claro-lateral.png) / [escuro](capturas-prova-leitores/linux/porte-escuro-lateral.png). |
| Modal Configurações | Título, Busca, seções, campos e ações anunciados. | Título e sequência de rótulos correspondem; ambos os temas passaram de Salvar novamente para Buscar sem sair do modal e Escape fechou. O Orca chamou Buscar, Nome da matéria e Pasta dos PDFs de `embedded`, em vez de `entry`. | Fiel: [claro](capturas-prova-leitores/linux/fiel-claro-modal.png) / [escuro](capturas-prova-leitores/linux/fiel-escuro-modal.png). Porte: [claro](capturas-prova-leitores/linux/porte-claro-modal.png) / [escuro](capturas-prova-leitores/linux/porte-escuro-modal.png). |
| Barra própria | “Menu da Summa” foi anunciado; não ouvi os três botões de janela no ciclo de Tab/Shift+Tab comparado. | “Menu da Summa” foi anunciado ao avançar. Shift+Tab no início do ciclo anunciou “Fechar” → “Maximizar ou restaurar” → “Minimizar”; Tab percorreu na ordem inversa. Os três nomes aparecem nos dois temas. Não acionei os botões de janela nesta prova. | [Transcrição](capturas-prova-leitores/linux/orca-fala.txt), seções `barra` e `principal`. |

O [eco de fala do Orca](capturas-prova-leitores/linux/orca-fala.txt)
preserva horário e sequência de `SPEECH OUTPUT`, contagens de envios
ao Speech Dispatcher e os erros AT-SPI pertinentes; omite os ecos de
tecla e o caminho temporário da semente. As capturas mostram o estado
da janela, não a fala. Usei o Orca de fato no display, com
`Orca+KP_Enter`, `B`/Shift+B, Tab/Shift+Tab e Escape conforme a superfície.

### Diagnóstico — janela principal

Quatro lançamentos do porte instalado, cada um com processo e HOME
isolado novos, na ordem **escuro → claro → escuro → claro**. Na mesma
sessão Orca, executei `Orca+KP_Enter`, B/Shift+B e 24 Tabs. Nas quatro
corridas, depois de “Buscar ações”, o Orca recebeu o foco de
“Configurações” (`combo box`) mas não o anunciou. A fiel clara com os
mesmos gestos anunciou “Configurações collapsed push button” e seguiu.
O controle GTK nativo também falou na mesma sessão.

| Porte (ordem de lançamento) | Orca: início da inferência | Apport: PID do WebKitWebProcess abortado | Dump após o silêncio |
| --- | --- | --- | --- |
| 1 — escuro | 02:48:20.633683 | 27746, 02:48:20, sinal 6 | 32 nós, 0,01 s |
| 2 — claro | 02:48:33.136615 | 28204, 02:48:33, sinal 6 | 32 nós, 0,01 s |
| 3 — escuro | 02:48:45.625593 | 28673, 02:48:45, sinal 6 | 32 nós, 0,01 s |
| 4 — claro | 02:48:58.118802 | 29068, 02:48:58, sinal 6 | 32 nós, 0,02 s |

Em 4/4, a inferência de rótulo do Orca 42 (`WebKitGtk.speech_generator`
→ `label_inference.inferFromTextLeft`) consulta o texto da linha via
`Atspi.Text.get_text_at_offset` e recebe
`atspi_error: Message recipient disconnected from message bus without replying (1)`.
Cada PID da tabela é o filho WebKit identificado antes dos Tabs; o
processo Tauri ainda estava aberto. O dump `python3-pyatspi` chega à
moldura GTK e ao menu nativo, mas falha ao entrar na árvore web:
`The name org.webkit.app-….Sandboxed.WebProcess-… was not provided by any .service files (1)`.
Portanto, nas quatro repetições o silêncio não foi só demora na fala:
o processo que atendia a árvore web abortou antes de responder.

Num core de uma corrida anterior do porte, o GDB com o ddeb correspondente
(`libwebkit2gtk-4.1-0-dbgsym 2.50.4-0ubuntu0.22.04.1`) mostrou a cadeia
simbolizada:

```
SIGABRT
WTF::CrashOnOverflow::crash()
WTF::Vector<unsigned int, 128>::at(unsigned long)
UTF16OffsetToUTF8()
WebCore::AccessibilityObjectAtspi::textAtOffset(...)
AccessibilityObjectTextAtspi.cpp:114 (handler AT-SPI)
```

Os frames relevantes são as linhas 257 e 482 de
`AccessibilityObjectTextAtspi.cpp`; o processo é
`/usr/lib/x86_64-linux-gnu/webkit2gtk-4.1/WebKitWebProcess 4 17 21`.
O runtime é GTK `3.24.33-1ubuntu2.2`, WebKitGTK
`2.50.4-0ubuntu0.22.04.1`, build ID
`5453dc26598bc698bee8376a0266f979a653dac7`, pyatspi
`2.38.2-1`, Orca `42.0-1ubuntu2` e AT-SPI `2.44.0-3`.
Isso confirma o aborto dentro da conversão de offsets de texto da ponte
AT-SPI do WebKit, não em Rust, Tauri ou na casca. O core otimizado não
conservou o valor do índice inválido nem permitiu atribuí-lo a um nó
DOM específico.

O histórico upstream descreve a mesma classe causal em
[WebKit #318228](https://bugs.webkit.org/show_bug.cgi?id=318228):
com `user-select:none`, `VisiblePosition` podia ignorar texto que
continuava exposto pela árvore AT-SPI, desalinhando o texto UTF-16 da
conversão UTF-8 e levando a `mapping[offset]`. O fix upstream é o
commit
[`7902ef28ba5376e186e22936f4f814046830b417`](https://github.com/WebKit/WebKit/commit/7902ef28ba5376e186e22936f4f814046830b417).
Esse commit está na tag `webkitgtk-2.54.0`, mas não em
`webkitgtk-2.52.6`. Não confirmei um pacote Ubuntu 22.04 com o
backport. A tentativa de comparar binários Debian em contêiner não foi
válida: o AppArmor impediu a conexão ao barramento de acessibilidade
do desktop. Ainda não foi demonstrado que o fix resolve este caso.

### Redução do DOM real

Capturei `document.documentElement.outerHTML` e as folhas de estilo
renderizadas do WebView Tauri por avaliação JavaScript, sem dados de
curso real, e os replayei em um controle GTK3/WebKitGTK fora da casca.
O trecho real continha os controles adjacentes **Estudar → Buscar ações →
Configurações**, o ícone SVG, `title`, `aria-label`,
`aria-haspopup`, `aria-expanded`, `aria-controls`, o menu oculto e
as regras CSS da página. A reprodução standalone também abortou o
`WebKitWebProcess` ao Orca inferir o rótulo de Configurações nos
recortes `full`, `header`, `actions`, `pair`, `single`,
`select-header`, `select-palette`, `no-title`, `no-label`,
`no-controls`, `no-expanded` e `no-kbd`. Nos recortes
`select`, `select-settings`, `no-haspopup`, `no-icon` e
`no-settings-pop`, o processo permaneceu vivo durante a verificação
registrada. Só em `no-haspopup` houve confirmação de que o Orca chegou
ao gatilho, anunciou “Configurações collapsed push button” e continuou
para “Abrir arquivo”; nas outras quatro corridas não houve confirmação
de que o Orca chegou ao gatilho. Em `no-icon`, o registrador AT-SPI
caiu durante o percurso.

No menor recorte que abortou (`single-0`, PID 38404, sinal 6 no
Apport), não havia Estudar, Buscar ações nem o conteúdo do curso:
restaram o gatilho com seu SVG e menu oculto, a estrutura do cabeçalho
e as folhas de estilo originais, mais um botão de controle “Abrir
arquivo”. Não havia scripts da página, inclusive a troca de `title`
no foco. Isso não isola a regra CSS ou o nó que produz o índice
inválido; forçar seleção apenas no cabeçalho não evitou o aborto, e os
controles simples com `aria-haspopup` não reproduziram a falha.

Para testar sem a casca, executei dois controles GTK3 com a mesma
biblioteca WebKitGTK. Botões simples com `aria-haspopup` passaram.
Um cabeçalho reduzido com o mesmo trecho Estudar → Buscar ações →
Configurações (grupos flex, menus ocultos, ícone, rótulo ARIA e troca de
`title` no foco) reproduziu a falta de anúncio em Configurações e
`Did not receive a reply` na mesma consulta do Orca. Nesse controle o
WebKitWebProcess ainda existia; não equiparo esse timeout ao aborto
do porte. O controle não usa Tauri, `shim-boot.mjs`, janela lateral nem
overlay próprio. No porte e nos filhos não encontrei `WEBKIT_DISABLE_*`,
`GTK_A11Y`, `NO_AT_BRIDGE`, `GTK_MODULES`, `AT_SPI_BUS_ADDRESS` ou
`GDK_BACKEND` definidos. Herdavam `DISPLAY` e `DBUS_SESSION_BUS_ADDRESS`;
`org.a11y.Bus.GetAddress` respondia e `toolkit-accessibility` era
`true`. Nenhuma desativação da ponte encontrada na casca.

### Diagnóstico — lateral solta

Cinco outros lançamentos limpos na ordem **escuro → claro → escuro →
claro → claro**, destacando e ativando a janela “Chat lateral” antes de
repetir os 24 Tabs. Em **3/3 claras e 2/2 escuras**, o Orca anunciou
ações, compositor e Anexar, sem exceção AT-SPI no percurso. O dump
retornou 148 nós em 0,11–0,19 s, com os dois documentos web, incluindo
`embedded: 'Mensagem no chat lateral'`. Na fiel clara, a árvore da
lateral e a fala mostram `entry`. O rótulo coincide; o papel, não.

Na corrida clara original, o Apport registrou `SIGABRT` de
`at-spi2-registryd` às 02:42:43, durante os Tabs, e em seguida o Orca
registrou `The application no longer exists (0)` ainda recebendo foco
do compositor. Houve outro aborto do registrador no fim da segunda
corrida escura da lateral, sem perda do percurso nem do dump nessa
corrida. Não há evidência de que o silêncio inicial da lateral fosse
o mesmo aborto de WebKit reproduzido na principal.

### Contorno proposto (não implementado)

Num lançamento novo, `Ctrl+,` abre Configurações sem passar pelo
gatilho com Tab.
Confirmei a árvore do modal e a fala de Busca e das seções nos dois
temas; abrir direto com o ponteiro também funcionou. Isso não repara a
árvore após o aborto nem permite aceitar a navegação da principal.
Para quem precisa do percurso de teclado completo, usar a fiel até
revalidar com WebKitGTK 2.54.0 ou posterior e Orca. Se for necessário
suportar o runtime afetado, testar na casca Linux, sem editar o
renderer vendorizado, a remoção de `aria-haspopup` só no gatilho de
Configurações e só nas versões comprovadamente afetadas. É o contorno
mais localizado observado, mas perde o anúncio de que o botão abre um
menu. Antes de adotar, repetir no app instalado e verificar anúncio,
abertura e retorno de foco do menu nos dois temas. Nada foi
implementado. GNOME/Wayland, outros leitores e gravação de áudio não
foram verificados.

Para reproduzir no Plasma/X11, instalar `orca at-spi2-core
speech-dispatcher speech-dispatcher-espeak-ng`, herdar o D-Bus e o
`DISPLAY` do desktop e exportar `XAUTHORITY` antes de isolar HOME.
Executar `gsettings set org.gnome.desktop.interface toolkit-accessibility true`,
iniciar `orca --debug-file=/caminho/orca.debug` nessa sessão, e de
`summa-nativo/tauri` executar:

```sh
node scripts/prova-barra-janela.mjs fiel claro /caminho/fiel/desk
node scripts/prova-barra-janela.mjs porte claro /usr/bin/summa-nativo-tauri
```

Fechar entre corridas e repetir com `escuro`. Confirmar “Curso
sintético B9” no título antes de capturar. Usar os gestos do roteiro
abaixo e filtrar `SPEECH OUTPUT` e `SPEECH DISPATCHER: Speaking` do
log, não apenas eventos da árvore AT-SPI.

### Volta do ciclo de Tab — WebKitGTK × Chromium

No mesmo porte instalado (`fc31f1b`), com WebKitGTK
`2.50.4-0ubuntu0.22.04.1`, e na fiel Electron v1.5.3, a automação
enviou Tab real via X11 e registrou `document.activeElement` e
`document.hasFocus()` a cada tecla. A janela nativa reteve o foco
X11 em todo o percurso. Os traços abaixo foram iguais nos dois
temas. O Orca ficou pausado para evitar o abort descrito acima;
esta sonda mede foco do teclado, não fala.

| Borda do ciclo | Porte (WebKitGTK), um passo por seta | Fiel (Chromium) |
| --- | --- | --- |
| Principal | Expandir calculadora (`#calc-toggle`) → Minimizar → Maximizar ou restaurar → Fechar → `BODY` sem foco no documento → Pular para o tutor | Expandir calculadora → Pular para o tutor |
| Lateral solta | Anexar (`#sidechat-attach`) → `BODY` sem foco no documento → Chat lateral novo (`#sidechat-new`) | Anexar → Chat lateral novo |
| Modal Configurações | Salvar (`#settings-save`) → `BODY` sem foco no documento → `dialog#settings-dialog` → Buscar (`#settings-search`) | Salvar → Buscar |

Na lateral e no modal, Shift+Tab repetiu a mesma sequência em
ordem inversa. Nas linhas com `BODY`, `document.hasFocus()` era
`false`; no diálogo, era `true`. Nenhum desses nós tinha
`tabindex` explícito, estava oculto, tinha dimensão zero ou
apresentava conteúdo que excedesse sua área de rolagem.
As quatro paradas batem com o sintoma observado no VoiceOver:
o WebKitGTK deixa o foco sair do documento na volta do ciclo e,
no modal, passa pelo diálogo antes de retomar os controles. A
barra própria desloca a primeira parada no Linux para depois de
Fechar. Não se mediu o DOM do WKWebView neste ensaio, portanto não
se presume que os nós reportados pelo VoiceOver sejam idênticos.
Não será adicionada interceptação de Tab na casca.

## macOS — VoiceOver

**[~] Paridade parcial.** VoiceOver 10 (993) no macOS 26.6.2
(25G83), arm64, WKWebView 21624.5.1.11.3. Porte instalado do
[CI 49198085940](https://github.com/FariaDev/Experimentos/actions/runs/49198085940)
(`fc31f1b`), comparado à fiel v1.5.3 (Electron 45.6.1) com o mesmo
curso sintético nos dois temas. Principal, lateral solta e modal
foram percorridos sem região inteira muda nem rótulo trocado.
[Ambiente, transcrições e capturas dos dois temas](capturas-leitores-de-tela/macos/README.md).

| Divergência no porte instalado | Diagnóstico e decisão |
| --- | --- |
| **Lateral solta:** VO+F4 anunciou “nothing has keyboard focus”; a fiel focou “Mensagem no chat lateral”. | A janela nova já expunha seu conteúdo ao VoiceOver e Tab chegava ao compositor. A 1.5.3 foca explicitamente janela **e** compositor em `detachSidechat()`; o porte abre outra janela Tauri, pinta o painel no shim e não reproduzia a segunda operação. A casca agora foca o compositor após a pintura inicial se o foco ainda não está no painel. Falta verificar a entrega do foco ao VoiceOver no bundle corrigido. |
| **Principal:** Configurações, seletor de matéria, Plano, Estudar, Sessão e menus do tutor não anunciaram “collapsed”. | Os botões mantêm `aria-haspopup` e `aria-expanded="false"` no HTML compartilhado; no menu de navegação, `nav-menus.mjs` alterna o estado na abertura e no fechamento. O VoiceOver disse “menu pop up button” nos dois motores, mas só disse “collapsed” na fiel. Isso aponta para a exposição ou anúncio de estado em WKWebView versus Chromium, não para um atributo ausente. Não se mediu a árvore AX nativa em ambos os motores para separar os dois elos. Sem alteração de ARIA. |
| **Volta do ciclo de Tab:** uma parada após Expandir calculadora, uma entre Anexar e Chat lateral novo, e duas entre Salvar e Buscar. | VO+F4 identificou o conteúdo web raiz na principal e, no modal, o conteúdo web e o formulário, nas duas direções. O modal da 1.5.3 e do porte é o mesmo `<dialog>` aberto via `showModal()`; o formulário não tem `tabindex` e nenhum controle atrás do modal recebeu foco. Isso aponta para a navegação de borda do WebKit/VoiceOver, não para um botão oculto identificado. A parada na lateral ocorre na mesma posição do ciclo, mas não foi identificada com VO+F4. Sem interceptar Tab na casca. |

**Reteste do [CI 49203912248](https://github.com/FariaDev/Experimentos/actions/runs/49203912248)
(`5dcc2f7`).** [Registros de fala e da API AX](capturas-leitores-de-tela/macos/5dcc2f7/README.md).

- **Foco inicial:** 4/4 solturas (duas por tema) terminaram com
  “Chat lateral web content has keyboard focus” antes de Tab.
  A API nativa apontou para o `AXWebArea`, não para o compositor.
  Tab chegou ao campo; ao voltar à Mesa, VO+F4 identificou o
  compositor já docado. O foco após a pintura não bastou. A
  hipótese é que ele rodava antes da ativação da janela; não se
  mediu a ordem dos eventos DOM/nativos nesse bundle. Agora a
  casca pede foco nativo da filha no macOS e, após pintar, espera
  o foco do documento antes de focar o compositor. A tentativa
  não toma foco de um controle já focado no painel.
- **Estado recolhido:** WKWebView não lista `AXExpanded` em
  `settings-trigger`; Chromium lista o atributo com valor `0`
  (recolhido), e o VoiceOver o anuncia. A consulta direta de
  atributo retornou `0` mesmo no porte, mas isso não equivale à
  exposição pela API. A diferença existe na árvore AX antes da
  fala. Sem contorno de ARIA.
- **Paradas de Tab:** a API nativa identificou `AXWebArea` na
  principal e na lateral solta. No modal, identificou
  `AXWebArea` → `AXGroup` com subpapel `AXApplicationDialog`
  (`settings-dialog`), em ordem inversa com Shift+Tab. Isso
  corresponde ao ciclo observado no WebKitGTK, não a controles
  ocultos nem só ao cursor virtual do VoiceOver. Sem interceptar
  Tab na casca.

**Reteste do [CI 49206698509](https://github.com/FariaDev/Experimentos/actions/runs/49206698509)
(`8047e43`).** [Fala, API AX e capturas](capturas-leitores-de-tela/macos/8047e43/README.md).
A janela ficou ativa e teve o título “Chat lateral” em 4/4
tentativas; reacoplar restaurou o foco no compositor em 2/2.
Mesmo assim, o foco inicial da janela solta continuou no
`AXWebArea` em 4/4, inclusive após esperar sem pressionar Tab
na segunda tentativa clara. Ativar a janela e esperar foco do
documento não bastaram. A hipótese de primeiro respondente do
AppKit não foi medida nesse bundle; a API AX não prova onde
estava o foco no DOM.

**Última tentativa na casca (três SOs):** a janela filha pede
`Webview::set_focus` na thread principal se já estiver em
primeiro plano. No Wry, isso chama `makeFirstResponder` sobre a
WKWebView, `MoveFocus` no WebView2 ou `grab_focus` no WebKitGTK.
Se o documento ainda não tem foco e o pedido não foi enviado,
a casca tenta de novo no primeiro evento de foco do documento.
Ao voltar do comando, se o documento tem foco, a casca renova
o foco do compositor (`blur` + `focus` se ele já estiver ativo)
sem substituir o foco de outro controle do painel. A chamada
nativa atesta o pedido, não a mudança de foco na API AX.

**Reteste do [CI 49209354728](https://github.com/FariaDev/Experimentos/actions/runs/49209354728)
(`f063341`).** [Fala, API AX e capturas](capturas-leitores-de-tela/macos/f063341/README.md).
O título “Chat lateral”, o reacoplamento e a nova soltura
funcionaram. Apesar da tentativa de foco nativo na webview, o
foco inicial continuou no `AXWebArea` raiz em 4/4 solturas.

A [sonda macOS de `f063341`](capturas-leitores-de-tela/macos/f063341-sonda/README.md)
registrou foco no compositor em +657 ms, seguido de duas
remoções do painel `#sidechat` em +663 ms, já com `BODY` ativo.
O textarea era o mesmo nó; a janela continuava chave, com a
WKWebView como primeiro respondente e `document.hasFocus()`
verdadeiro. No Electron, o campo apareceu ativo nas 50 amostras
de cada soltura. A sonda não registrou quem fez cada remoção.
O renderer pode recolocar o painel no apoio (`placeFullSidechat`,
`attachPanels` e `ensureSlot`); a casca o retira de lá e o move
de volta para o corpo (`pintarSozinho`). A casca agora devolve o
foco depois de assentar o painel, só se o mesmo compositor tinha
foco e a movimentação deixou o corpo ativo. Não refoca outro
controle nem repete o pedido de foco nativo.

**Reteste do [CI 49212555210](https://github.com/FariaDev/Experimentos/actions/runs/49212555210)
(`06a4869`).** [VoiceOver, API AX e sonda DOM/AppKit](capturas-leitores-de-tela/macos/06a4869/README.md).
O foco inicial voltou a falhar nas quatro solturas. Na sonda do
build de depuração, desta vez não houve evento de foco no
compositor: `activeElement` ficou em `BODY` desde
`DOMContentLoaded` até o fim da coleta (~5,2 s). A janela
continuou chave, a WKWebView continuou como primeiro respondente
e `document.hasFocus()` permaneceu verdadeiro.

**Correção provada no bundle local do Mac:** a
[sonda e o reteste](capturas-leitores-de-tela/macos/06a4869-correcao/README.md)
mostraram que, na base, `focus()` encontrou o textarea conectado
e habilitado, mas sem `offsetParent`. Com pintura → layout →
nova pintura → foco, o bundle local otimizado anunciou o
compositor em 4/4, antes de Tab, e passou `test:janela` 10/10.
A integração mantém o foco independente da espera pela sessão,
observa o layout do próprio textarea e cobre a remoção de um
ancestral do painel durante a recarga da matéria.

**Reteste no [bundle de CI `310e32b`](capturas-leitores-de-tela/macos/310e32b/README.md):**
VO+F4, antes de qualquer Tab, anunciou “Mensagem no chat lateral
text entry area has keyboard focus” em **4/4 solturas** (primeira e
segunda nos dois temas). A API nativa confirmou `AXTextArea`
com `AXDOMIdentifier=sidechat-prompt` e `AXFocused=1`. O título
foi “Chat lateral” nas quatro solturas; o retorno à Mesa devolveu o
foco ao campo reacoplado nos dois temas.
[Painel de Legendas](capturas-leitores-de-tela/macos/310e32b/claro-detach-2.png).

A principal e o modal não ganharam paradas de Tab. Escape no
modal devolveu o foco a “Mensagem para o tutor”. As paradas
silenciosas e a falta do anúncio de “collapsed” nos pop-ups já
registrados permanecem. No escuro, “Nova sessão” foi anunciado
como “collapsed button” em vez de “pop up button”; o nome
“Anexar” foi falado em Shift+Tab, não no avanço, sem mudança
na ordem do foco.

## Windows — NVDA

**[~] Lateral solta e título inicial confirmados; foco no
compositor confirmado, mas mais tarde que na fiel.** Na primeira
prova, a lateral do NSIS ficou em branco nos dois temas.
Windows Server 2022 x64 (20348.5622), NVDA 2026.3.2 e
WebView2 159.0.4402.55; porte do
[CI 49199455153](https://github.com/FariaDev/Experimentos/actions/runs/49199455153)
(`bfbe5e8`), comparado à fiel Electron v1.5.3.
[Visualizador de Fala, capturas e percurso](capturas-leitores-de-tela/windows/RESULTADO-WINDOWS.md).

- Na principal, NVDA anunciou Configurações após Buscar ações, sem
  o silêncio do Orca. Anunciou também “Minimizar”, “Maximizar ou
  restaurar” e “Fechar” da barra própria nos dois temas.
- No modal, Salvar voltou a Buscar. Escape fechou e não devolveu o
  foco ao botão que abriu o diálogo em nenhum dos apps; o primeiro
  Tab depois de fechar alcançou Minimizar no porte, devido à barra
  própria, e “Pular para o tutor” na fiel.
- Ao soltar o chat no porte, NVDA anunciou “Tauri App”: a janela
  nativa tinha menu, mas nenhum conteúdo ou controle; o chat
  continuou docado. A fiel abriu “Chat lateral”, com o compositor
  focado. As provas B.11 fatias 5/13/16 não estabeleciam o
  funcionamento da lateral no instalador Windows; a fatia 5
  excluía explicitamente GUI Win/Linux.

**Diagnóstico e correção.** Na versão testada o clique interceptado
pela casca invocava `casca_sidechat_soltar`, um comando síncrono que
esperava `WebviewWindowBuilder::build()` antes de recolher o painel
docado. O [Tauri 2.13.0 documenta bloqueio no Windows](https://docs.rs/tauri/2.13.0/tauri/webview/struct.WebviewWindowBuilder.html#method.new)
ao criar WebViews em IPC síncrono ([Wry #583](https://github.com/tauri-apps/wry/issues/583)).
A janela nativa apareceu, mas nem o bootstrap da filha (que
publica o título) nem a continuação na principal ficaram visíveis,
como seria esperado nesse bloqueio. O código usa a URL de app
resolvida pelo Tauri e a capability padrão já inclui
`mesa-sidechat`; o menu herdado e o título inicial não explicam
o chat ainda docado. A causa é a hipótese principal amparada pelo
caminho executado e pelo defeito documentado; não houve trace do
WebView2 para distinguir bloqueio de falha de carregamento no
instalador antigo. O comando agora roda como IPC assíncrono, como
recomenda o Tauri, com teste que exige esse contrato. Nenhuma
mudança de protocolo, permissões, CSP ou renderer vendorizado.

**Reteste no NSIS [49203912248](https://github.com/FariaDev/Experimentos/actions/runs/49203912248)
(`5dcc2f7`).** A janela branca persistente não voltou. Em ambos os
temas, a lateral saiu da principal, carregou “Chat lateral” e pôde
voltar à Mesa e ser solta novamente. NVDA percorreu as ações e o
compositor; o reteste prova que Tab chega ao compositor, não que
ele receba o foco inicial. No claro, o mesmo ciclo funcionou sem
NVDA. [Fala no claro](capturas-leitores-de-tela/windows/5dcc2f7/claro-nvda.txt)
· [Fala no escuro](capturas-leitores-de-tela/windows/5dcc2f7/escuro-nvda.txt).

O NVDA ainda anunciou brevemente “Tauri App” durante a abertura,
antes de a casca publicar o título do painel. A janela agora
nasce com “Chat lateral” ou “Side chat”, usando o mesmo idioma
resolvido da sua URL e o mesmo rótulo que o shim usa quando ainda
não tem texto do painel. O shim continua publicando o título
definitivo. A configuração já identifica o produto como “Summa
Nativo Tauri” e a janela principal como “Summa”; as demais
janelas da casca já recebem título explícito.

**Reteste no NSIS `8047e43`:** “Chat lateral” foi o primeiro título
anunciado nas quatro solturas (dois temas), sem “Tauri App”.
Retorno e nova soltura funcionaram nos dois temas com NVDA e
no claro também sem NVDA. Após a janela estabilizar, NVDA+Tab
anunciou “Chat lateral, document, focused, read only” em 4/4,
não o compositor. [Logs e capturas](capturas-leitores-de-tela/windows/RESULTADO-WINDOWS.md#reteste-do-anúncio-de-abertura-e-do-foco-nsis-de-8047e43).
Na [fiel Electron v1.5.3](capturas-leitores-de-tela/windows/RESULTADO-WINDOWS.md#referência-de-foco-automático-electron-fiel-v153),
com o mesmo Windows e NVDA, a mesma consulta antes de Tab anunciou
“Mensagem no chat lateral, edit, focused, multi line” em 4/4.
O anúncio em inglês não foi medido.

**Reteste no NSIS `f063341`:** título “Chat lateral”, retorno e
nova soltura funcionaram. A primeira consulta NVDA+Tab, cerca
de 1,2–1,3 s após iniciar a soltura, nunca confirmou foco no
compositor (0/4). Na segunda soltura do escuro, uma consulta
cerca de 17 s depois da primeira encontrou o compositor focado,
sem Tab simples nem clique nele. O intervalo entre consultas
não estabelece quando o foco mudou. A divergência inicial
permanece.
[Logs e capturas](capturas-leitores-de-tela/windows/RESULTADO-WINDOWS.md#reteste-do-foco-no-porte-nsis-de-f063341).

A espera pela sessão do tutor (até 20 s) acontecia antes do
pedido de foco, mesmo quando o compositor já existia. A casca
agora pinta e pede foco assim que o compositor é montado,
sem esperar a sessão; a espera original segue no restante
da inicialização. No [NSIS `06a4869`](capturas-leitores-de-tela/windows/RESULTADO-WINDOWS.md#reteste-do-foco-no-porte-nsis-de-06a4869),
o título, o retorno e a nova soltura funcionaram, mas o NVDA+Tab
não confirmou foco no compositor em nenhuma das quatro tentativas
(1,18–1,30 s após iniciar a soltura). A fiel confirmou o campo
nas quatro tentativas com o mesmo intervalo. Esse reteste
não fez consulta tardia.

**Reteste no [NSIS `310e32b`](capturas-leitores-de-tela/windows/RESULTADO-WINDOWS.md#reteste-de-foco-em-dois-tempos-nsis-de-310e32b):**
título “Chat lateral”, retorno e nova soltura funcionaram nos
dois temas. O NVDA confirmou o foco no compositor até ~3 s em
4/4 solturas, mas não a ~1,2 s, quando a fiel Electron já o confirmava.
As consultas foram feitas com NVDA+Tab, sem Tab simples nem
clique no campo. O porte inicializa uma nova janela WebView2 com o
renderer inteiro; a fiel adota o painel já montado. As consultas do
NVDA não permitem atribuir o atraso a uma etapa específica.

## Suíte local — `test:janela`

O [harness de janela](testes-janela/README.md) prova a pintura do
`.app` de release no macOS/WKWebView, com Swift e
`screencapture` em sessão gráfica. No Linux, `spawn swift ENOENT`
é esperado; não se pulam as capturas para declarar a suíte verde.

Na repetição isolada com `SUMMA_TESTE_SO=casca-livre` no Linux, o
snapshot do CI voltou a registrar `após 60 s sem linha SUMMA_CASCA
REAL desk.livre.boot`. O `desk.log` mostrou a falha ao iniciar o
OpenCode falso no caminho do runner embutido no binário. Repetindo
com `SUMMA_NATIVO_FAKE_OPENCODE` apontado para o caminho absoluto
de `testes-fakes/fake-opencode.mjs` no checkout local, apareceu
`SUMMA_CASCA REAL desk.livre.boot` e o caso avançou até
`spawn swift ENOENT` na sonda de pintura. O boot da Livre foi
verificado; a prova de pintura e a suíte completa exigem macOS.

No macOS, no checkout `5dcc2f7`, a
[reprova dos gates macOS](capturas-leitores-de-tela/macos/5dcc2f7/README.md#suítes-locais-no-checkout-5dcc2f7)
registrou `10/10 casos passaram em 49.8 s` em `test:janela`
com o fake local, e `RESULTADO: 3/3 PASS` em `test:atualizador`
com chave descartável de teste, sem a chave de produção.
No checkout `8047e43`, os mesmos gates foram repetidos:
[relatório do Mac](capturas-leitores-de-tela/macos/8047e43/README.md#suítes-de-teste-no-macos),
`10/10 casos passaram em 51.1 s` com o fake local e
`RESULTADO: 3/3 PASS` novamente com chave descartável.
No checkout `f063341`, a
[reprova dos gates](capturas-leitores-de-tela/macos/f063341/README.md#suítes-de-teste-no-macos)
registrou `10/10 casos passaram em 50.7 s` com o fake local e
`RESULTADO: 3/3 PASS` com uma nova chave descartável de teste.
No checkout `06a4869`, a
[reprova dos gates](capturas-leitores-de-tela/macos/06a4869/README.md#suítes-no-macos)
registrou `10/10 casos passaram em 50.3 s` e
`RESULTADO: 3/3 PASS` com chave descartável de teste.

Em `310e32b`, a [reprova final](capturas-leitores-de-tela/macos/310e32b/README.md#suítes)
registrou `10/10 casos passaram em 60.1 s` no bundle instalado
do CI e `RESULTADO: 3/3 PASS` em pacotes locais do mesmo
commit com chave descartável de teste.

## Roteiro: VoiceOver e NVDA

1. Baixe o artefato `summa-nativo-tauri-macos` ou `summa-nativo-tauri-windows`
   do [CI verde 49198085940](https://github.com/FariaDev/Experimentos/actions/runs/49198085940)
   (commit `fc31f1b`, mesmo código do HEAD `bfbe5e8`, que acrescentou
   documentação e capturas). Use `gh run download 49198085940 --repo
   FariaDev/Experimentos --name summa-nativo-tauri-<so> --dir artifacts`
   ou peça a transferência do artefato se a VM não tiver acesso ao Actions.
   Instale o `.app` do DMG em Aplicativos no macOS; no Windows, instale
   pelo NSIS (`.exe`) ou MSI, sem usar um build `--no-bundle`.
2. Obtenha a fiel **somente leitura** de `FariaDev/summa`, tag
   `v1.5.3` (`4ff6c306`): `git -C <clone-summa> archive -o fiel.zip
   v1.5.3 desk`. Extraia o ZIP num diretório de trabalho fora do clone.
   Na cópia de `desk`, rode `npm ci --ignore-scripts` e
   `node node_modules/electron/install.js`. Não abra o app por atalho
   sem o isolamento abaixo.
3. Lance uma versão/tema por vez, com a mesma matéria sintética
   (`Curso sintético B9`), idioma pt-BR e janela lógica de 1100 × 700.
   No Windows, a partir de `summa-nativo/tauri`:

   ```powershell
   node scripts/prova-barra-janela.mjs fiel claro "C:\caminho\fiel\desk"
   node scripts/prova-barra-janela.mjs porte claro "C:\caminho\instalado\summa-nativo-tauri.exe"
   ```

   No macOS, a partir de `summa-nativo/tauri/scripts`, use a mesma
   semente e o mesmo lançador isolado, trocando na entrada padrão a
   guarda de plataforma e o caminho do executável Electron (sem editar
   o script no repositório):

   ```sh
   lancar() {
     sed -e '/^if (!windows && process.platform/d' \
         -e "s/'dist', windows ? 'electron.exe' : 'electron'/'dist', 'Electron.app', 'Contents', 'MacOS', 'Electron'/" \
         prova-barra-janela.mjs | node --input-type=module - "$@"
   }
   lancar fiel claro "/caminho/fiel/desk"
   lancar porte claro "/Applications/Summa Nativo Tauri.app/Contents/MacOS/summa-nativo-tauri"
   ```

   Repita cada comando com `escuro`. O lançador usa
   `scripts/isolamento-captura.mjs` para separar HOME e runtime;
   passa `--user-data-dir` ao Electron e isola o WebView2. Para
   WKWebView, use conta de teste limpa: nem todo estado do sistema
   segue HOME. Antes de
   capturar, confira no título da janela do PID lançado que aparece
   `Curso sintético B9`. Se o marcador não estiver presente, pare.
4. Ative VoiceOver (`⌘F5`; abra o **Painel de Legendas** no Utilitário
   VoiceOver → Visuais) ou NVDA (menu NVDA → Ferramentas →
   **Visualizador de Fala**). Use o mesmo leitor, idioma e verbosidade
   em cada par. Percorra na janela principal o título, abas, Busca,
   controles do leitor e do tutor, inclusive o compositor e, no
   Windows, menu/minimizar/maximizar/fechar da barra (não encerre o
   app antes dos demais casos). Abra **Chat lateral**, solte-o pelo
   controle próprio e percorra título, ações e compositor da janela
   solta. Volte à principal, abra o modal **Configurações**, percorra
   seus controles, confirme a contenção do foco e o retorno ao fechar.
   Use tanto a navegação por elemento do leitor quanto Tab/Shift+Tab
   para os controles acionáveis. Não use uma árvore AX como substituto
   do leitor real.
5. Guarde o que foi efetivamente anunciado (rótulo, papel, estado e
   sequência) e capturas ou gravação com o painel/visualizador na tela.
   Compare a navegação dos dois apps em cada tema. Registre SO/versão,
   leitor/versão, commit/run, instalador e evidência sem dados reais.
   Para qualquer área muda, nome errado, diferença de ordem ou
   bloqueio, indique app, tema, superfície, passo e leitor usado.
