# B.11 fatia 16 — auditoria de acessibilidade do porte contra a 1.5.3

Escopo: árvore AX da janela principal, ordem e visibilidade do foco
por Tab, nomes acessíveis dos controles principais (abas, composer,
ações, leitor, configurações), armadilha de foco em modal/diálogo e
contraste do anel de foco nos dois temas — 1.5.3 isolada (cópia
própria em `/tmp/summa-b11f16-prova/ref153`, runtime/HOME isolados,
matéria sintética "Cálculo ILucas", tutor fake) contra o porte no
bundle da trava. O renderer dos dois lados é o mesmo arquivo fiel
(transplante byte-a-byte verificado), então o método separa três
superfícies: o DOM/CSS estático, o motor (Chromium × WKWebView) e as
costuras do porte (shim/Rust), que são o único lugar corrigível sem
tocar `casca-real/src/`.

Scripts desta fatia (todos em `summa-nativo/tauri/scripts/`):
`capturar-153-b11f16.mjs` (fiel via CDP + CGEvent),
`provar-tauri-b11f16.mjs` (porte: sonda `acess16` do shim + CGEvent),
`provar-tauri-b11f16-lateral.mjs` (título da lateral solta) e
`ax-arvore.swift` (dump AX por pid). Saídas guardadas em
`capturas-prova-b11f16/` (`*-sonda16.log`, `*-ax.txt`, PNGs).

## 1. Estático: DOM e CSS idênticos à 1.5.3

Comparação mecânica entre `/tmp/summa-nativo-ref/desk/index.html`
(fiel) e `casca.html` (porte gerado), fora os blocos de script:

- 315 ids nos dois lados, nenhum só de um lado; 0 divergências de
  atributo acessível (`role`, `aria-label`, `aria-labelledby`,
  `aria-haspopup`, `aria-expanded`, `aria-controls`, `aria-pressed`,
  `tabindex`, `title`) entre os ids comuns.
- A ordem dos 315 ids no documento é a mesma nos dois lados.
- 0 `tabindex` positivo nos dois lados: a ordem de Tab é a ordem do
  DOM (com o roving tabindex das abas resolvido pelo renderer).
- 14 `<dialog>` nos dois lados, todos com `aria-labelledby` (um alvo,
  `#review-dialog-title`, é montado pelo renderer fiel em tempo de
  execução via `attrId` em `src/generated/review.core.js:2339`).
- `desk/style.css` da fiel e `casca-real/style.css` são byte-iguais
  (20.386 caracteres): `:focus-visible{outline:2px solid
  var(--ring);outline-offset:1px}` (`style.css:271`) e
  `--ring:var(--accent-text)` (`style.css:63`) são os mesmos nos dois
  lados. O anel não pode divergir por CSS; só por motor (§3, §4).

Nomes dos controles principais na casca (pt-BR cometido; o en troca
pelo catálogo do renderer, igual nos dois lados):
`#course-tabs` `role=tablist` `aria-label="Matérias"`;
`#palette-field` `aria-label="Buscar ações"` `aria-haspopup="dialog"`;
`#settings-trigger` `aria-label="Configurações"`
`aria-controls="settings-pop"` `aria-haspopup="true"`;
`#composer-field` `aria-label="Mensagem para o tutor"`;
`#send` `aria-label="Enviar mensagem"`;
`#sidechat-toggle` `aria-label="Chat lateral"` `aria-pressed="false"`;
`#chat` `tabindex="-1"` é o alvo do link de salto, que é o primeiro
focável do documento (`<a class="skip-link" href="#chat">Pular para o
tutor</a>`, `casca.html:35`).

## 2. Contraste do anel de foco (WCAG, os dois temas × dois acentos)

O anel é `--ring` = `--accent-text` do acento escolhido
(`style.css:39-41,63,217-218`). Razões medidas sobre o CSS cometido
(os mesmos números valem para os dois lados, §1):

| acento/tema | cor do anel | menor contraste | maior contraste |
|---|---|---|---|
| graphite claro | `#303030` | 12,0 (`--stage`) | 13,2 |
| graphite escuro | `#e6e6e6` | 9,25 (`--raised`) | 14,5 |
| violet claro | `#8044ca` | 5,31 (`--stage`) | 5,84 |
| violet escuro | `#b89cea` | 4,94 (`--raised`) | 7,74 |

Mínimo absoluto 4,94:1, acima do piso de 3:1 para indicadores de
foco (WCAG 1.4.11/2.4.11) em todos os combos. O texto `--fg` sobre
`--bg` mede 18,1:1 no claro e 16,45:1 no escuro. O teste
`tests/casca-b11-fatia16.test.mjs` recomputa estas razões do CSS a
cada `npm test`.

## 3. Runtime na 1.5.3 (Chromium): Tab, anel, modal e árvore AX

`scripts/capturar-153-b11f16.mjs claro|escuro` (saídas em
`capturas-prova-b11f16/153-<tema>-sonda16.log` e `153-<tema>-ax.txt`;
as duas sequências dos temas são idênticas fora a cor do anel):

- Inventário: 26 tabbables visíveis com a mesa aberta na matéria
  sintética (o link de salto, a aba da matéria, `#new-tab`, Plano,
  Estudar, `#palette-field`, `#settings-trigger`, o miolo do leitor,
  divisores `role=separator`, `#sidechat-toggle`, ações do tutor,
  `#attach`, `#include-refs`, `#send`, `#model-indicator`, a
  calculadora). Os 14 diálogos anunciam o mesmo `aria-labelledby`
  do estático.
- 30 Tab reais (CGEvent) percorrem, nesta ordem: link de salto →
  aba da matéria → `#new-tab` → Plano → Estudar → `#palette-field`
  → `#settings-trigger` → painel do leitor (`section`) → select do
  documento → ações do leitor → `#support-restore` → divisor →
  `#session-title` → `#sidechat-toggle` → `#new-session` →
  `#chat-more` → divisor do composer → `#prompt` (o miolo editável
  do `summa-composer`) → `#attach` → `#include-refs` → `#send` →
  `#model-indicator` → expressão → Calcular → `#calc-toggle` →
  volta ao link de salto (28 paradas distintas, laço fechado).
- Anel computado em cada parada: `solid/2px` na cor do tema
  (`rgb(48,48,48)` no claro, `rgb(230,230,230)` no escuro) em todos
  os botões; `none` (sem anel, com o indicador próprio do elemento)
  no `section` do leitor, nos dois divisores, no `#prompt` e nos
  inputs de texto — comportamento do CSS fiel, para o porte repetir.
- Modal: Configurações aberta pelo alternador e pelo item
  `#settings` do menu (cliques reais) com
  `#settings-dialog.matches(':modal') === true`; 20 Tab seguintes
  ficam todos dentro do diálogo e laçam de Salvar para a busca —
  armadilha do `<dialog>` nativo funcionando no Chromium.
- Árvore AX (268 nós no teto de 500): `AXWindow` →
  `AXGroup`×5 → `AXScrollArea` → `AXWebArea` "Summa — Cálculo
  ILucas" → `AXLink` do salto, `AXTabGroup` "Matérias" com
  `AXRadioButton` por matéria, `AXPopUpButton` para Plano/Estudar/
  Buscar/Configurações (o renderer fiel marca esses botões com
  `aria-haspopup`, e o Chromium os expõe como popup), grupos do
  leitor com `AXButton` Abrir/Pasta/Pedir ao tutor nomeados, e a
  coluna do tutor com sessão, alternador do lateral e ações — tudo
  com `titulo`/`desc`/`ajuda` preenchidos a partir dos
  `aria-label`/`title`.
- Fotos: `153-claro-anel-tab3.png` (anel no `#new-tab` após 3 Tab,
  com o tooltip do renderer), `153-claro-dialogo.png` /
  `153-escuro-dialogo.png` (busca focada com anel) e as
  `*-dialogo-tab20.png` após os 20 Tab presos.

## 4. Runtime no porte (WKWebView): a mesma ordem, o mesmo anel

`scripts/provar-tauri-b11f16.mjs claro|escuro` (bundle preservado
em `/tmp` durante a prova; saídas em `capturas-prova-b11f16/
tauri-<tema>-sonda16.log`, `tauri-<tema>-ax.txt` e PNGs):

- Claro: 30 Tab reais percorrem 30 paradas na mesma ordem da fiel
  (§3), com o divisor extra do segundo leitor intercalado (ver
  divergências abaixo) e o anel `solid/2px/rgb(48, 48, 48)` nos
  botões; sem anel no `section` do leitor, no divisor do composer e
  no `#prompt`, como na fiel. A foto `tauri-claro-anel-tab3.png`
  mostra o anel no `#new-tab` com o tooltip do renderer.
- Escuro: 27 paradas até o `#prompt` (a sonda abre o diálogo aos
  25 s e corta a fila antes de Anexar/Enviar/modelo, provados no
  claro), anel `solid/2px/rgb(230, 230, 230)` — a cor do tema —
  nas mesmas paradas; `tauri-escuro-anel-tab3.png` idêntica em
  composição à do claro.
- Modal nos dois temas: Configurações aberta por cliques reais na
  engrenagem e no item `#settings`,
  `#settings-dialog.matches(':modal') === true`, e os 20 Tab
  seguintes ficam todos dentro do diálogo (busca → abas → campos →
  Salvar → …). Diferença de motor: no WKWebView a volta de Salvar
  pousa uma parada no próprio `dialog#settings-dialog` antes de
  voltar à busca; no Chromium volta direto. A armadilha fecha dos
  dois lados.
- Árvore AX (porte 237 linhas no claro, teto 500): `AXWindow`
  "Summa — Cálculo ILucas" → `AXScrollArea` → `AXWebArea` →
  `AXLink` do salto, `AXTabGroup` "Matérias" com os mesmos
  `AXRadioButton`, `AXPopUpButton` de Plano/Estudar/Buscar/
  Configurações, `AXSplitter` dos divisores nomeados, sessão como
  `AXPopUpButton`, alternador do lateral como `AXCheckBox`,
  `AXTextArea` "Mensagem para o tutor", Anexar, Enviar, modelo e
  calculadora nomeados — a mesma subárvore da fiel (§3). O
  WKWebView só monta essa subárvore depois que um cliente AX pede
  o elemento focado; o dump sem esse toque parava na casca da
  janela (o `scripts/ax-arvore.swift` agora toca o foco antes de
  andar). Diferenças de mapeamento do motor, sem perda de nome:
  o título do documento aparece como `desc` da `AXWebArea` (na
  fiel, como `titulo`), e o link de salto vem só com `titulo`
  (na fiel, `titulo`+`desc`).
- Lateral solta (`scripts/provar-tauri-b11f16-lateral.mjs`,
  `tauri-lateral-ax.txt`): com o painel solto, a AX mostra
  `JANELA 0 AXWindow titulo=Chat lateral`, `AXWebArea` com o
  mesmo nome, "Fechar o chat lateral", "Fora da sessão principal"
  e "Atualizar contexto" nomeados — e a janela principal segue
  "Summa — Cálculo ILucas", sem o título da lateral escrito nela.
  É o comportamento corrigido no §5.

Divergências de estado-semente (não são da casca; o renderer é o
mesmo arquivo e decide por estes fatos nos dois lados):

- Inventário 32 (porte) × 26 (fiel): a mesa sintética do porte
  nasce com dois leitores abertos (`dadosIniciais` em
  `casca-real/shim-boot.mjs:259-262`, `referenceVisible: true` em
  `estadoSintetico`, `shim-boot.mjs:215`); a fiel isolada nasceu
  com um leitor e a referência recolhida (`#support-restore`
  "Mostrar Formulário & apoio"). As 7 paradas extras são o
  segundo leitor (divisor, `section`, select e as três ações) e
  somem as do atalho de restauração; a ordem dos stops comuns é a
  mesma nos dois temas.
- Linha do composer: no porte aparece "Conferir Xournal++"
  (fixado por `composerPins: ['check']` do
  `estadoSintetico`, e desabilitado sem Xournal++ no fato do
  shim); na fiel isolada aparece o "Referências" (`#include-refs`,
  decisão de `deskflags.core.js:255` sobre o fato `refsToggle`
  de `state.mjs:488`). Os dois nomes estão corretos onde cada
  botão aparece; quem decide é o estado, igual nos dois lados.
- Nomes variáveis de sessão/plano ("Conversa 1" × "Sessão de
  11/12…", "Plano · agora: Fazer o exercício 1.2 (f(3))" × "Plano")
  vêm do estado semeado de cada prova, não do porte.
- TRANSIENTE sob contenção de GUI: na 1ª corrida do escuro no
  porte, a busca de Configurações registrou anel `none` (o foco
  programático sob janela roubada não acende `:focus-visible` no
  WebKit); nas corridas limpas seguintes, `solid/2px/
  rgb(230, 230, 230)` como na fiel. Registrado como artefato de
  prova, não como divergência.

## 5. Correções só nas costuras do porte

Nada em `casca-real/src/` (renderer byte-fiel intocado); três
superfícies, todas com teste em `tests/casca-b11-fatia16.test.mjs`
(12/12) e suíte `npm test` verde (250/250):

1. Título e zoom por janela chamadora (Rust).
   `casca_titulo`/`casca_zoom` escreviam sempre na janela
   principal; na fiel são por `webContents` (`document.title` do
   próprio frame, zoom via `webFrame.setZoomFactor` em
   `/tmp/summa-nativo-ref/desk/preload.cjs:324`, título da lateral
   em `desk/src/sidechat/sidechat-detach.mjs:150,172`). Agora
   `rotulo_para_comando` (`src-tauri/src/janela.rs:162`) roteia
   pela janela chamadora (`mesa-sidechat` → lateral; resto →
   principal, `janela.rs:154,176`), com teste unitário
   `comando_de_titulo_e_zoom_respeita_a_janela_chamadora`
   (`janela.rs:426`). Sem isto, o título da lateral solta
   pintava sobre o da principal — quem lê a janela pelo nome
   (VoiceOver, ⌘Tab) ouvia o nome errado.
2. Título da lateral solta no idioma da UI (shim).
   `tituloJanelaLateralSoltado` (`casca-real/shim-boot.mjs:2642`)
   espelha a fiel (`sidechat-detach.mjs:150,172`): texto de
   `#sidechat-title` ou o rótulo `sidechat.toggle.aria` do idioma
   ("Chat lateral"/"Side chat"); `publicarTituloLateralSoltado`
   (`shim-boot.mjs:2650`, chamada em `pintarSozinho:2746`)
   publica na janela da lateral, e o observador de título da
   principal ignora a lateral (`chamadoraEhLateral`,
   `shim-boot.mjs:2105-2112`). Antes nascia fixo em pt-BR. A prova
   é a AX da lateral no §4.
3. Rótulos da barra própria no idioma (shim).
   `rotulosBarraPropria` (`shim-boot.mjs:2862`) devolve
   minimizar/maximizar/fechar/menu no idioma da UI, aplicados em
   `title`+`aria-label` (`shim-boot.mjs:2876-2877,2893`) em vez do
   pt-BR fixo. A barra própria só existe no overlay Win/Linux:
   sem GUI Windows aqui, fica por teste de texto (§6).

A sonda `acess16` (`shim-boot.mjs`, ramo `modo==='acess16'`) é
inerte sem a env `SUMMA_NATIVO_LADO_PROVA=acess16` (união em
`janela.rs:33`), no mesmo padrão das fatias anteriores; ela limpa
uma vez a chave `mesa.support` do store do WKWebView (que não
segue o HOME isolado) para o inventário nascer com o painel
recolhido como o da fiel.

## 6. Limites honestos ([~] verificação final)

- Leitor de tela real (VoiceOver anunciando nome/papel/estado,
  navegação por elemento) NÃO foi exercitado: a prova é a árvore
  AX crua dos dois lados e os nomes computados no DOM. Dono =
  **verificação final (Lucas/máquina)**.
- Barra própria do Windows/Linux (rótulos do §5.3) sem prova
  visual: não há GUI Windows/Linux nesta máquina; a prova é o
  teste de texto e a injeção nomeada. Dono = verificação final
  (build Win/Linux).
- A sequência escura do porte fecha até o `#prompt`; os stops
  finais do composer (Anexar/Enviar/modelo) foram provados no
  tema claro, com o mesmo CSS e o mesmo motor — o escuro prova a
  cor do anel e a armadilha do modal.
- A prova visual sob GUI compartilhada sofreu contenção (outras
  apps roubaram levas de Tab em 2 corridas); os números acima são
  das corridas completas guardadas em `capturas-prova-b11f16/`.
- O teste unitário Rust de `janela.rs` rodou mirrado pela trava
  (`cargo test --release comando_de_titulo_e_zoom`, fila da
  `pesado.sh`): `1 passed; 0 failed`. Os testes JS da fatia rodam
  no `npm test` local (250/250).
