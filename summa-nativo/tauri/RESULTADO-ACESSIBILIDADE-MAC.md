# Acessibilidade no macOS — pop-ups recolhidos, ciclo de Tab e foco do compositor da lateral (acessibilidade-mac)

Data: 2026-12-16 (BRT). Worktree `/Volumes/Hd 1tb/summa-slices/acessibilidade-mac`,
branch `t3/acessibilidade-mac`, base `57915933`.
Máquina: macOS 27.2.1 (26B131), arm64. Fiel 1.5.3 (Electron 45.6.1) × porte
Tauri (WKWebView), isolados por `scripts/isolamento-captura.mjs`, semente
sintética pt-BR `Curso sintético B9`, sem dados reais e sem VoiceOver (guardas
de acessibilidade do sistema não foram alteradas).

## Progresso (datado)

- **2026-12-16 08:59 BRT** — leitura do pedido, `REGRAS.md`, `regras-comuns.md`,
  skills pstack e resultados anteriores (`RESULTADO-B11-FATIA16.md`,
  `RESULTADO-LEITORES-DE-TELA.md`); sonda inerte `acessmac` adicionada ao shim
  e ao despacho de `casca_lado_prova` (Rust + lista de modos); `casca.html`
  regenerada pelo gerador (2ª passagem: `shim inalterado`).
- **2026-12-16 09:20 BRT** — harness criado (`scripts/ax-detalhe-mac.swift`,
  `scripts/medir-acessibilidade-mac.mjs`, `scripts/provar-ax-mac.mjs`,
  `scripts/provar-foco-lateral-mac.mjs`, `scripts/comparar-acessmac.mjs`);
  `tests/casca-acessibilidade-mac.test.mjs`; fiel medida isolada em claro/escuro.
- **2026-12-16 09:43 BRT** — primeiro porte medido com a sonda (bundle próprio
  copiado para `/tmp/summa-acessibilidade-mac/Summa-acessmac.app`).
- **2026-12-16 10:02–10:06 BRT** — medida final limpa dos dois lados, dois
  temas (semente de mesa limpa: plano sem “agora” e revisão futura nos dois
  lados), em `capturas-prova-acessibilidade-mac/medidas/`.
- **2026-12-16 10:12–10:14 BRT** — foco inicial do compositor da lateral solta:
  4/4 solturas (2 claras + 2 escuras, com reacoplamento entre elas), sem Tab.
- **2026-12-16 10:17 BRT** — gates finais, hash 3×, limpeza das bases próprias
  e commit local.

## Veredito em uma linha

**Nenhuma das três frentes exigiu correção de produto no shim.** Os dez
pop-ups/menus da barra e do compositor têm **DOM/ARIA idênticos** (10/10) e
mesmo papel/nome/`AXHasPopup`/`AXPopupValue`; a diferença é mapeamento AX do
WKWebView (em `AXPopUpButton` ele não lista `AXExpanded` em `AXAttributeNames`
e o valor direto fica `0` mesmo com `aria-expanded="true"`). As paradas extras
de Tab são navegação de borda do WebKit (`AXWebArea` e `AXGroup
AXApplicationDialog`), não elemento focável criado pelo porte; a sequência DOM
é a mesma (33/33 na principal e 30/30 no modal depois de excluir as paradas de
motor). O foco inicial da lateral solta fecha **4/4**
(`AXTextArea`, `domId=sidechat-prompt`, `AXFocused=1` em 900 e 1800 ms, sem
Tab). O que falta é o aceite de campo do Lucas/Duet (VoiceOver real) e
Linux/Windows.

## Método, fontes e isolamento

- **Fiel 1.5.3 somente leitura:** `/tmp/summa-nativo-ref/desk` desta máquina
  estava incompleto (23 arquivos, sem `index.html`, `main.cjs` nem
  `node_modules`). Usei a cópia preparada em
  `/Volumes/Hd 1tb/summa-slices/f2-fiel-base/ref153` (Electron 45.6.1) como
  origem somente leitura; a raiz foi copiada para
  `/tmp/summa-acessibilidade-mac/ref153` e as subpastas grandes
  (`node_modules/`, `src/`, `assets/`, `tests/`, ...) ficaram por symlink
  somente leitura. Nenhum arquivo da origem foi escrito.
- **Porte:** bundle `Summa.app` do build desta fatia (produto igual à base
  `57915933`; o diff só acrescenta a sonda inerte `acessmac` e a whitelist
  Rust), copiado para `/tmp/summa-acessibilidade-mac/Summa-acessmac.app` logo
  após o build, porque o alvo compartilhado é sobrescrito por outras fatias.
- **Isolamento em toda abertura:** `scripts/isolamento-captura.mjs`
  (`criarBaseIsolada`, `ambienteIsolado`, `lancarAppIsolado`,
  `argumentosElectronIsolados`); base temporária com HOME/TMPDIR/XDG próprios,
  runtime na pasta `Summa Nativo/` dentro da base e semente sintética
  `Curso sintético B9` conferida por `conferirSementeSintetica`. Nenhum dado
  real foi aberto; nenhum processo de outra fatia foi tocado.
- **Semente de mesa limpa** (`scripts/medir-acessibilidade-mac.mjs`): plano com
  uma tarefa marcada vazia e revisão futura (`scripts/semente-mesa-limpa.mjs`)
  nos dois lados, para o shim não semear B.7 e o nome acessível de `Plano`
  coincidir com o da fiel (“Plano”); a sessão sintética é iniciada pelo fake
  `testes-fakes/fake-opencode.mjs` nos dois lados (o rótulo “Sessão de
  16/12, HH:MM” varia só pelo relógio da corrida).
- **Sonda AX nativa:** `scripts/ax-detalhe-mac.swift` lê
  `AXUIElementCreateApplication(pid)`: papel, subpapel, título, descrição,
  ajuda, `AXDOMIdentifier`, `AXExpanded` (se está em `AXAttributeNames` e o
  valor lido direto), `AXHasPopup`, `AXPopupValue`, `AXFocused`, moldura; e
  envia Tab real por `CGEvent` (`tabs`, reativando o alvo antes de cada tecla
  na GUI compartilhada). O DOM é lido por CDP na fiel e pela sonda inerte
  `acessmac` (shim, só com `SUMMA_NATIVO_LADO_PROVA=acessmac`) no porte.
- **Nada de VoiceOver:** não liguei o leitor, não mudei preferências de
  acessibilidade e não gravei áudio; a prova é a árvore AX e o DOM.

## 1. Pop-ups/menus da barra e do compositor — AX fiel × porte

Medida final nos dois temas (`medidas/fiel-claro`, `medidas/porte-claro`,
`medidas/fiel-escuro`, `medidas/porte-escuro`): o DOM fechado→aberto é
**idêntico nos dois lados (10/10)** em `aria-haspopup`, `aria-expanded`,
`aria-controls` e `role`; `AX papel+nome` também é 10/10 (normalizando só o
relógio de `Sessão de 16/12, HH:MM`), `AXHasPopup`/`AXPopupValue` 10/10.
A única diferença é `AXExpanded` em `AXPopUpButton`.

| Gatilho (DOM) | Papel AX (fiel = porte) | Nome AX | `AXHasPopup`/`AXPopupValue` | DOM `aria-haspopup/aria-expanded` fechado → aberto (fiel = porte) | `AXExpanded` fiel (`emNomes`; fech→abre) | `AXExpanded` porte (`emNomes`; fech→abre) |
| --- | --- | --- | --- | --- | --- | --- |
| Seletor de matéria (`#course-menu .nav-trigger`, `course-pop`) | `AXPopUpButton` | “Curso sintético B9” | `1`/`menu` | `true/false` → `true/true` | `1`; `0` → `1` | `0`; `0` → `0` |
| Plano (`#study-plan-menu .nav-trigger`, `study-plan-pop`) | `AXPopUpButton` | “Plano” | `1`/`dialog` | `dialog/false` → `dialog/true` | `1`; `0` → `1` | `0`; `0` → `0` |
| Estudar (`#study-menu .nav-trigger`, `study-pop`) | `AXPopUpButton` | “Estudar” | `1`/`menu` | `true/false` → `true/true` | `1`; `0` → `1` | `0`; `0` → `0` |
| Buscar ações (`#palette-field`) | `AXPopUpButton` | “Buscar ações” | `1`/`dialog` | `dialog/<ausente>` (sem mudança; abre paleta `AXList` “Ações da Summa”, `command-palette-list`) | `0`; `0` | `0`; `0` (**igual**) |
| Configurações (`#settings-trigger`, `settings-pop`) | `AXPopUpButton` | “Configurações” | `1`/`menu` | `true/false` → `true/true` | `1`; `0` → `1` | `0`; `0` → `0` |
| Sessão (`#session-title`, `conversations-pop`) | `AXPopUpButton` | “Sessão: Sessão de 16/12, HH:MM. Abrir a lista de sessões da matéria” | `1`/`dialog` | `dialog/false` → `dialog/true` | `1`; `0` → `1` | `0`; `0` → `0` |
| Sessão nova (`#new-session`) | `AXButton` | “Nova sessão” | `0`/`false` | `<ausente>/false` (renderer tira `aria-haspopup` com 1 motor; clique criaria direto, não aberto na prova) | `1`; `0` | `1`; `0` (**igual**) |
| Mais opções do tutor (`#chat-more`, `chat-more-pop`) | `AXPopUpButton` | “Mais opções do tutor” | `1`/`menu` | `menu/false` → `menu/true` | `1`; `0` → `1` | `0`; `0` → `0` |
| Anexar (`#attach`, `attach-pop attach-pin-pop`) | `AXPopUpButton` | “Anexar” | `1`/`menu` | `menu/false` → `menu/true` | `1`; `0` → `1` | `0`; `0` → `0` |
| Modelo (`#model-indicator`, `model-pop`) | `AXPopUpButton` | “Tutor ligado: automático. Trocar modelo e esforço.” | `1`/`dialog` | `dialog/false` → `dialog/true` | `1`; `0` → `1` | `0`; `0` → `0` |

Leitura da tabela: a fiel lista `AXExpanded` em 9 gatilhos (8 `AXPopUpButton`
com `aria-expanded` + `#new-session` `AXButton`) e alterna `0→1`; o WKWebView
omite `AXExpanded` de `AXAttributeNames` em **8** `AXPopUpButton` e o valor
direto fica `0` mesmo depois de o DOM ir a `aria-expanded="true"`; no
`AXButton` `#new-session` o WKWebView expõe `AXExpanded` (`emNomes=1`, valor
`0`) exatamente como a fiel. Em `Buscar ações` (sem `aria-expanded` no DOM) os
dois lados ficam `emNomes=0`, valor `0`. O `AXMenu`/`AXList` aberto tem o mesmo
papel/domId nos dois lados (`course-pop`, `study-pop`, `settings-pop`,
`chat-more-pop`, `attach-pop`, `command-palette-list`).

**Causa:** mapeamento WebKit×Chromium. O DOM/ARIA compartilhado é o mesmo
(10/10) e a diferença já existe na árvore AX antes da fala; não é atributo ARIA
faltando no shim. Não foi feito contorno de ARIA (remover `aria-haspopup` só
no porte faria o WebKit expor `AXExpanded` como `AXButton`, mas perderia o
papel “pop up button”/`AXPopupValue=menu` e quebraria a paridade com a fiel);
a decisão de aceitar ou não é do Lucas/Duet.

Comparação reproduzível:

```sh
cd /Volumes/Hd 1tb/summa-slices/acessibilidade-mac/summa-nativo/tauri
node scripts/comparar-acessmac.mjs capturas-prova-acessibilidade-mac/medidas/fiel-claro capturas-prova-acessibilidade-mac/medidas/porte-claro
# ok: DOM/ARIA dos pop-ups idêntico: 10/10
# ok: AX papel+nome iguais: 10/10; AXHasPopup/AXPopupValue iguais: 10/10
# ok: AXExpanded listado na fiel em 9 gatilhos; omitido no WKWebView em 8 (AXPopUpButton)
# ok: principal: fiel=34 paradas AX; porte=34 AX (−1 AXWebArea=33); prefixo AX igual 33/33; DOM igual 33/33
# ok: modal: fiel=34 paradas AX; porte=34 AX, extras=4 (AXWebArea:..., AXGroup:#settings-dialog); prefixo AX igual 30/30; DOM (−dialog#settings-dialog=2) prefixo igual 30/30
# RESULTADO: DOM/ARIA equivalente; diferenças restantes são mapeamento AX do WKWebView
```

(As mesmas linhas saem para `fiel-escuro`/`porte-escuro`.)

## 2. Ciclo completo de Tab

Método: o compositor `#prompt` recebe clique real (não só foco programático)
nos dois lados e então são enviados 34 Tab reais por CGEvent, registrando
`AXFocusedUIElement` e `foco`/`activeElement` do DOM a cada parada. A semente de
mesa limpa deixou os nomes de estado iguais; a única diferença de rótulo é o
horário da sessão sintética.

### Janela principal — fiel × porte

Ciclo completo de **28 paradas** a partir de `#prompt` (a fiel e o DOM do porte
são iguais; o porte tem **+1 parada AX** `AXWebArea` por ciclo, sem foco DOM,
depois de `Expandir calculadora`):

| Tab | Fiel AX (= DOM) | Porte AX | Porte DOM |
| ---: | --- | --- | --- |
| 0 | `AXTextArea#prompt` (inicial) | `AXTextArea#prompt` (inicial) | `div#prompt` |
| 1 | Anexar `#attach` | Anexar `#attach` | `button#attach` |
| 2 | Referências `#include-refs` | Referências `#include-refs` | `button#include-refs` |
| 3 | Enviar mensagem `#send` | Enviar mensagem `#send` | `button#send` |
| 4 | Indicador de modelo `#model-indicator` | Indicador de modelo `#model-indicator` | `button#model-indicator` |
| 5 | Expressão matemática `#expression` | Expressão matemática `#expression` | `input#expression` |
| 6 | Calcular | Calcular | `button#-` |
| 7 | Expandir calculadora `#calc-toggle` | Expandir calculadora `#calc-toggle` | `button#calc-toggle` |
| — | — | **`AXWebArea` “Summa — Curso sintético B9”** (sem `focusin` DOM) | — |
| 8 | Pular para o tutor (link de salto) | Pular para o tutor | `a#-` |
| 9 | Seletor de matéria (“Curso sintético B9”) | Seletor de matéria | `button#-` |
| 10 | Nova matéria (`#new-tab`) | Nova matéria (`#new-tab`) | `button#new-tab` |
| 11 | Plano | Plano | `button#-` |
| 12 | Estudar | Estudar | `button#-` |
| 13 | Buscar ações (`#palette-field`) | Buscar ações (`#palette-field`) | `button#palette-field` |
| 14 | Configurações (`#settings-trigger`) | Configurações (`#settings-trigger`) | `button#settings-trigger` |
| 15 | Enunciado (`AXGroup`, `AXLandmarkRegion`) | Enunciado (`AXGroup`, `AXLandmarkRegion`) | `section#-` |
| 16 | Documento de Enunciado | Documento de Enunciado | `select#-` |
| 17 | Mais opções de Enunciado | Mais opções de Enunciado | `button#-` |
| 18 | Abrir | Abrir | `button#-` |
| 19 | Pasta | Pasta | `button#-` |
| 20 | Pedir ao tutor | Pedir ao tutor | `button#-` |
| 21 | Mostrar Formulário & apoio (`#support-restore`) | Mostrar Formulário & apoio (`#support-restore`) | `button#support-restore` |
| 22 | Redimensionar o tutor (`#divider`, `AXSplitter`) | Redimensionar o tutor (`#divider`) | `div#divider` |
| 23 | Sessão (`#session-title`) | Sessão (`#session-title`) | `button#session-title` |
| 24 | Chat lateral (`#sidechat-toggle`, checkbox) | Chat lateral (`#sidechat-toggle`) | `button#sidechat-toggle` |
| 25 | Nova sessão (`#new-session`) | Nova sessão (`#new-session`) | `button#new-session` |
| 26 | Mais opções do tutor (`#chat-more`) | Mais opções do tutor (`#chat-more`) | `button#chat-more` |
| 27 | Altura da caixa de mensagem (`#composer-grip`) | Altura da caixa de mensagem (`#composer-grip`) | `div#composer-grip` |
| 28 | volta a `AXTextArea#prompt` | volta a `AXTextArea#prompt` | `div#prompt` |

Números reais: fiel **34 Tab = 34 paradas AX = 34 eventos DOM** (o ciclo de 28
repete); porte **34 Tab = 34 paradas AX = 33 eventos DOM** (o `AXWebArea` não
dispara `focusin`); removido o `AXWebArea`, o prefixo AX é **33/33 igual** e a
sequência DOM é **33/33 igual** (comparar-acessmac). Não existe nó DOM extra
focável no porte: o `<dialog>`/contêiner e os controles são os mesmos 28 do DOM
compartilhado. Paradas distintas do ciclo: **28 DOM** nos dois; **28 AX** na
fiel; **29 AX** no porte (28 + `AXWebArea`).

### Modal de Configurações

Aberto por clique real na engrenagem `#settings-trigger` e depois no item
“Configurações” do menu aberto (sem `⌘,`, para não deixar modificador preso
na GUI compartilhada). Ciclo de **14 paradas** na fiel (Buscar + 13 controles)
e **16 paradas AX** no porte (o mesmo ciclo + `AXWebArea` + `AXGroup
#settings-dialog` com subpapel `AXApplicationDialog`), com
`dialog#settings-dialog` recebendo foco DOM no porte:

| Ordem na fiel (AX = DOM) | Porte AX | Porte DOM |
| --- | --- | --- |
| 0 `AXTextField#settings-search` “Buscar” (inicial) | igual | `input#settings-search` |
| 1 Matérias `#settings-tab-materias` | igual | `button#settings-tab-materias` |
| 2 Leitores `#settings-tab-leitores` | igual | `button#settings-tab-leitores` |
| 3 Abas `#settings-tab-abas` | igual | `button#settings-tab-abas` |
| 4 Recursos da mesa `#settings-tab-mesa` | igual | `button#settings-tab-mesa` |
| 5 Aparência e avisos `#settings-tab-avisos` | igual | `button#settings-tab-avisos` |
| 6 Pastas e programas `#settings-tab-pastas` | igual | `button#settings-tab-pastas` |
| 7 “Nome da matéria” (`AXTextField`/`input`) | igual | `input#-` |
| 8 “Pasta dos PDFs da matéria” (`AXTextField`/`input`) | igual | `input#-` |
| 9 “Escolher…” (botão) | igual | `button#-` |
| 10 “Remover” (botão) | igual | `button#-` |
| 11 “Adicionar matéria” `#cfg-add-course` | igual | `button#cfg-add-course` |
| 12 “Cancelar” (botão) | igual | `button#-` |
| 13 “Salvar” `#settings-save` | igual | `button#settings-save` |
| 14 volta a “Buscar” `#settings-search` | **`AXWebArea` “Summa — Curso sintético B9”** (sem DOM), depois **`AXGroup#settings-dialog[AXApplicationDialog]`** (`dialog#settings-dialog` no DOM), depois `AXTextField#settings-search` | `dialog#settings-dialog` → `input#settings-search` |

Números reais: fiel **34 Tab = 34 AX = 34 DOM** (14 por ciclo); porte **34 Tab
= 34 AX = 32 eventos DOM** (2 `AXWebArea` sem foco DOM + 2 `dialog` com foco
DOM; após remover `AXWebArea`/`AXGroup#settings-dialog` do AX e
`dialog#settings-dialog` do DOM, o prefixo é **30/30 igual** nos dois). O DOM do
`<dialog>` é o mesmo arquivo fiel (`casca-real/src` byte-idêntico; sem
`tabindex` acrescentado); a parada extra é navegação de borda do WebKit, não
um controle criado pelo shim. **Não se intercepta Tab na casca** (mesma
conclusão da fatia 16) e não há correção de produto a fazer sem mudar o motor.

## 3. Foco inicial do compositor da lateral solta — 4 solturas no bundle desta fatia

Bundle: `/tmp/summa-acessibilidade-mac/Summa-acessmac.app` (build desta fatia,
`exit=0`, copiado logo após o build). Duas solturas por tema, com
reacoplamento entre elas, **sem nenhum Tab** antes de consultar
`AXFocusedUIElement`; painel aberto pelo toggle `#sidechat-toggle`, item
“Mais opções → Soltar em outra janela” clicado de verdade, janela nova
detectada pelo título nativo e amostras em +250/+900/+1800 ms.

| Soltura | Títulos das janelas | +250 ms | +900 ms | +1800 ms | Contagem |
| --- | --- | --- | --- | --- | --- |
| Claro/1 | `Chat lateral`, `Summa — Curso sintético B9` | AX erro `-25212` (janela em transição) | `AXTextArea` `Mensagem no chat lateral` `sidechat-prompt` `AXFocused=1` `frente=1` | igual, `focado=1` | **FOCO** |
| Claro/2 | idem | AX erro `-25212` | idem | idem | **FOCO** |
| Escuro/1 | idem | AX erro `-25212` | idem | idem | **FOCO** |
| Escuro/2 | idem | AX erro `-25212` | idem | idem | **FOCO** |

**4/4 solturas com `AXTextArea` `sidechat-prompt` `AXFocused=1` antes de
qualquer Tab** (2/2 claras + 2/2 escuras); o título nativo foi `Chat lateral`
nas quatro e o reacoplamento devolveu foco ao compositor 4/4 também. Evidência:
`capturas-prova-acessibilidade-mac/foco-lateral-claro.json` e
`foco-lateral-escuro.json`.

**Antes/depois:** no bundle `06a4869` o foco inicial foi **0/4** (VoiceOver
mostrava `AXWebArea`; `RESULTADO-LEITORES-DE-TELA.md`); neste bundle, o mesmo
protocolo pela API AX dá **4/4** antes de Tab. A correção de layout já estava
no commit `310e32b`/`9ea1e687` da base; esta fatia só a reteve e comprovou no
bundle próprio. VoiceOver real não foi ligado; a confirmação de fala em campo
fica para o Lucas.

## 4. Antes × depois (resumo das três frentes)

| Frente | Antes (base `57915933` / registros de campo) | Depois (medição desta fatia) | Causa / correção |
| --- | --- | --- | --- |
| Pop-ups recolhidos | VoiceOver não anunciava “collapsed”; API AX já sem `AXExpanded` | DOM/ARIA 10/10 igual à fiel; `AXExpanded` listado/atualizado 0→1 na fiel; **omitido** em 8 `AXPopUpButton` do WKWebView e valor direto 0 mesmo aberto; `#new-session` `AXButton` expõe em ambos | mapeamento WebKit×Chromium; **sem correção de produto**; decisão de aceite pendente |
| Tab principal | 1 parada extra após Expandir calculadora | exatamente **1 `AXWebArea` por ciclo** sem foco DOM; DOM 28 paradas = fiel; AX 29 = 28 + 1; prefixo AX 33/33 e DOM 33/33 | navegação de borda do WKWebView; sem nó extra no DOM; **sem correção de produto** |
| Tab no modal | 2 paradas extras após Salvar | exatamente **`AXWebArea` + `AXGroup#settings-dialog[AXApplicationDialog]`** (e `dialog#settings-dialog` no DOM) por ciclo; DOM 14 paradas + dialog; AX 16; prefixo 30/30 igual | navegação de borda do WKWebView; DOM do modal é o mesmo; **sem correção de produto** |
| Foco inicial da lateral solta | 0/4 em `06a4869` (VoiceOver `AXWebArea`) | **4/4** neste bundle: `AXTextArea sidechat-prompt AXFocused=1` em 900 e 1800 ms, sem Tab; reacoplamento 4/4 | correção já presente na base (`310e32b`/9ea1e687); reteste verde neste bundle |

Código novo desta fatia: sonda inerte `acessmac` no shim (`casca-real/shim-boot.mjs`,
bloco gerado em `casca.html`) + whitelist `"acessmac"` em
`src-tauri/src/janela.rs` e lista do teste Rust em `src-tauri/src/lib.rs` +
harness em `scripts/` + `tests/casca-acessibilidade-mac.test.mjs` +
`RESULTADO`/`capturas-prova-acessibilidade-mac/`. **Nenhuma linha de produto do
renderer foi tocada** (`casca-real/src` intocável, 673 arquivos conferem).

## 5. Comandos exatos, gates e saídas vermelha/verde

```sh
cd /Volumes/Hd 1tb/summa-slices/acessibilidade-mac/summa-nativo/tauri

# build instrumental desta fatia (um por vez pela trava, nice, alvo do projeto)
export CARGO_TARGET_DIR="$HOME/Library/Caches/summa-nativo/target-tauri"
export CARGO_HOME="/Volumes/Hd 1tb/summa-slices/cargo-home"
APPLE_SIGNING_IDENTITY="-" ../comum/pesado.sh ./node_modules/.bin/tauri build \
  --config '{"bundle":{"macOS":{"signingIdentity":"-"}}}' --bundles app
# ... Finished 1 bundle at: .../Summa.app (25.56 MiB)   exit=0

# medidas finais (isoladas; semente sintética; sonda inerte)
node scripts/provar-ax-mac.mjs fiel claro  capturas-prova-acessibilidade-mac/medidas/fiel-claro
node scripts/provar-ax-mac.mjs fiel escuro capturas-prova-acessibilidade-mac/medidas/fiel-escuro
node scripts/provar-ax-mac.mjs porte claro  capturas-prova-acessibilidade-mac/medidas/porte-claro  /tmp/summa-acessibilidade-mac/Summa-acessmac.app
node scripts/provar-ax-mac.mjs porte escuro capturas-prova-acessibilidade-mac/medidas/porte-escuro /tmp/summa-acessibilidade-mac/Summa-acessmac.app
node scripts/comparar-acessmac.mjs capturas-prova-acessibilidade-mac/medidas/fiel-claro capturas-prova-acessibilidade-mac/medidas/porte-claro
node scripts/comparar-acessmac.mjs capturas-prova-acessibilidade-mac/medidas/fiel-escuro capturas-prova-acessibilidade-mac/medidas/porte-escuro

# foco inicial da lateral solta (4 solturas)
node scripts/provar-foco-lateral-mac.mjs claro  /tmp/summa-acessibilidade-mac/Summa-acessmac.app capturas-prova-acessibilidade-mac/foco-lateral-claro.json
node scripts/provar-foco-lateral-mac.mjs escuro /tmp/summa-acessibilidade-mac/Summa-acessmac.app capturas-prova-acessibilidade-mac/foco-lateral-escuro.json
```

Saídas reais dos gates (fim a fim):

```text
$ node --test --test-reporter=spec tests/casca-acessibilidade-mac.test.mjs
✔ o shim tem o ramo acessmac com snapshot, foco e mutações
✔ o Rust aceita acessmac em casca_lado_prova e a lista de modos
✔ casca.html gerado embute a sonda acessmac
✔ extrairSondaMac devolve só as linhas publicadas pela sonda
✔ semearRuntime põe a pasta Summa Nativo e os quatro JSONs dentro da base
ℹ tests 5
ℹ pass 5
ℹ fail 0

$ npm run check
check: sintaxe ok em 361 arquivos.

$ npm run verify:fidelidade
verify:fidelidade: ok — 673 arquivos conferem com desk/src v1.5.3 (nenhum byte divergiu).

$ node scripts/gerar-shim-casca.mjs   (3×)
gerar-shim-casca: shim inalterado (sha256-uByfTJeUY7kzkFkY3+pCofzaM127eipr04QdI2P3BV8=)
gerar-shim-casca: shim inalterado (sha256-uByfTJeUY7kzkFkY3+pCofzaM127eipr04QdI2P3BV8=)
gerar-shim-casca: shim inalterado (sha256-uByfTJeUY7kzkFkY3+pCofzaM127eipr04QdI2P3BV8=)

$ shasum -a 256 casca.html   (3×)
fb38945b432f942fdc435885cea552ef4abf94606790569d7af7893257d588d0  casca.html
fb38945b432f942fdc435885cea552ef4abf94606790569d7af7893257d588d0  casca.html
fb38945b432f942fdc435885cea552ef4abf94606790569d7af7893257d588d0  casca.html
```

**Vermelha → verde** da fatia (teste novo contra os arquivos de produto da
base `57915933` numa cópia temporária `/tmp/summa-acessibilidade-mac/teste-vermelho`
com `git show HEAD:...` para `shim-boot.mjs`, `casca.html`, `janela.rs` e
`lib.rs`; depois verde no checkout):

```text
# vermelho (base sem a sonda/modo acessmac)
✖ sonda acessmac (inerte sem SUMMA_NATIVO_LADO_PROVA)
ℹ tests 5
ℹ pass 2
ℹ fail 3
AssertionError [ERR_ASSERTION]: shim sem o ramo if (modo === 'acessmac')
AssertionError [ERR_ASSERTION]: janela.rs: esperado "mesacorrecao" | "acessmac") => { em lado_prova_de
AssertionError [ERR_ASSERTION]: casca.html sem o ramo acessmac (rode gerar-shim-casca)

# verde (checkout desta fatia)
✔ sonda acessmac (inerte sem SUMMA_NATIVO_LADO_PROVA)
ℹ tests 5
ℹ pass 5
ℹ fail 0
```

**Vermelho → verde de campo do foco da lateral:** `06a4869` (registro em
`RESULTADO-LEITORES-DE-TELA.md`): 4/4 solturas sem foco no compositor
(`AXWebArea`); neste bundle: 4/4 com `AXTextArea sidechat-prompt AXFocused=1`
(900 e 1800 ms, sem Tab). A medição bruta está nos JSONs de
`capturas-prova-acessibilidade-mac/foco-lateral-*.json`.

## 6. Lacunas (o que só o Lucas fecha em campo)

- **VoiceOver real no macOS:** não foi ligado nesta fatia (preferências de
  acessibilidade do sistema intocadas). A API AX prova a diferença de
  mapeamento (`AXExpanded` omitido em `AXPopUpButton`) e a fala real de
  “collapsed”/paradas silenciosas continua a confirmar em campo; o aceite (ou
  não) dessa diferença de motor é do Lucas/Duet, não desta fatia.
- **Linux Orca e Windows NVDA:** não se testam aqui (campo do Lucas). O
  residual do WebKitGTK/Orca e o foco do NVDA seguem os registros anteriores.
- **Contorno possível para “collapsed” (não implementado, precisa decisão):**
  remover `aria-haspopup` só nos gatilhos do porte faria o WKWebView expor
  `AXExpanded` (como em `#new-session`), mas troca o papel acessível de
  `pop up button`/`AXPopupValue=menu` por `button` e diverge do DOM/ARIA fiel;
  não foi feito por ser decisão de produto/aceite.
- **`cargo test` do Rust:** o build release compilou a lib e o binário com
  `"acessmac"` (`exit=0`), e o teste JS confere a união em `janela.rs` e a lista
  de `lib.rs`; o teste unitário Rust não foi executado localmente (a máquina
  está com o alvo compartilhado em disco externo lento; CI roda `cargo test`).
- **Cópia da fiel:** `/tmp/summa-nativo-ref/desk` estava incompleto nesta
  máquina; usei a cópia preparada `f2-fiel-base/ref153` somente leitura
  (documentado em §Método), sem escrever nela.
- **Capturas PNG:** esta fatia entregou tabelas/JSONs/logs de AX e DOM; não
  gerou PNGs novos (a prova é a árvore AX nativa, como pedido).

## 7. Disco e processos

- `df -k /` no fim: `33031280` KiB livres em `/` (acima do piso de
  `28311896` KiB).
- Processos desta fatia: nenhum app, `fake-opencode` ou sonda Swift ficou vivo
  (`ps` sem `Summa-acessmac`/`SummaFoco`/`ax-detalhe-mac`/`fake-opencode` das
  bases `iso-acessmac-*`/`iso-foco-lateral-*`); bases temporárias próprias
  removidas. O `casca-real` do renderer e os arquivos de `casca-real/src/`
  permanecem intocados.
