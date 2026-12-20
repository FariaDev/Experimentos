# Tarefa 5 — Atalhos no Linux (Summa 1.5.3 × porte Tauri)

**Estado: entregue (Linux).** Inventário completo de atalhos de teclado e menu extraído da tag `v1.5.3` (`c9f15cf8`) de `FariaDev/summa` e testado ao vivo no Linux nos dois apps (Electron 1.5.3 × porte Tauri `summa-nativo/fase-1`). Este relatório não fecha itens de `PARIDADE.md` e não afrouxa critérios.

## Resumo das diferenças encontradas no Linux

Foram encontradas **6 diferenças** entre a 1.5.3 e o porte Tauri no Linux (WebKitGTK 2.50.4 sob Xvfb + Openbox + `xdotool`):

1. **`Esc` em `<dialog open>` (`#settings-dialog`, `#help-dialog`, `#study-search-dialog`) — `diferente`:** na 1.5.3 (Chromium), `Esc` fecha todos os diálogos modais nativamente. No porte (WebKitGTK), `Esc` não fecha nenhum dos três, mesmo com o foco dentro do diálogo (`#settings-search`), porque `main.mjs:226` delega ao cancelamento nativo do `<dialog>`. (`#study-notes-dialog` fechou com `Esc` nos dois.)
2. **`Ctrl+Shift+Tab` (aba de matéria anterior) — `diferente`:** na 1.5.3, `Ctrl+Shift+Tab` entrega `e.key === "Tab"` e volta a aba (`Beta → Alfa → Livre`). No porte (WebKitGTK 2.50.4), `Ctrl+Shift+Tab` (`ISO_Left_Tab` e `Tab`) entrega `e.key === "Unidentified"` (`e.code === "Tab"`, `ctrlKey: true`, `shiftKey: true`), não casa com `e.key === 'Tab'` em `main.mjs:248`, e a aba não muda.
3. **`F11` (tela cheia) — `diferente`:** na 1.5.3, `F11` entra e sai de `_NET_WM_STATE_FULLSCREEN` (`1400×920 → 1440×960 → 1400×920`). No porte, `F11` não produz efeito (`1400×920` inalterado, sem `_NET_WM_STATE_FULLSCREEN`).
4. **`Ctrl+R` (recarregar) — `diferente`:** na 1.5.3, `Ctrl+R` recarrega a janela. No porte, `Ctrl+R` não recarrega nem com a barra de menu oculta nem com ela visível após `Alt`.
5. **`Ctrl+Q` (sair do app) — `diferente`:** na 1.5.3, `Ctrl+Q` encerra o processo com código `0` e fecha a janela. No porte, `Ctrl+Q` não encerra a janela nem com a barra de menu oculta nem com ela visível após `Alt`.
6. **`Alt` isolado (barra de menu no Linux) — `diferente`:** na 1.5.3 (`custom-titlebar`), `Alt` isolado não alterou `window.innerHeight` (`920`) nem a faixa superior da janela. No porte, o primeiro `Alt` isolado exibiu a barra de menu GTK (`innerHeight: 920 → 895`, −25 px), mas um segundo `Alt` isolado não a ocultou (`895 → 895`); ela só ocultou ao clicar na webview (`895 → 920`). Em ambos, `Alt+Shift` e `Alt+A` não alternaram a barra.

## Ambiente, commits e isolamento

- **SO / display:** Ubuntu 22.04 Linux, `Xvfb` `1440×960×24` + `openbox`, `pt_BR.UTF-8`, eventos reais de teclado X11 via `xdotool key --clearmodifiers`.
- **Referência (somente leitura):** `FariaDev/summa` tag `v1.5.3` (`c9f15cf8`), extraída com `git archive` em diretório temporário; inspecionada por CDP (`--remote-debugging-port`).
- **Porte:** `FariaDev/Experimentos`, base `summa-nativo/fase-1` (`6384810d`), binário debug (`npx tauri build --debug --no-bundle`, WebKitGTK `2.50.4`); inspecionado via `tauri-driver` + `WebKitWebDriver`.
- **Isolamento sintético:** toda execução usou `isolamento-captura.mjs` (`--user-data-dir`, `HOME`, `TMPDIR`, `XDG_*` e `SUMMA_NATIVO_CASCA_DIR` temporários) com duas matérias sintéticas (`Materia Sintetica Alfa` e `Materia Sintetica Beta`), PDF sintético de 3 páginas com texto pesquisável e nota Markdown sintética (`Nota Sintetica.md`). Sem dados reais, caminhos pessoais ou tokens.

## Tabela completa — Atalho × Linux (1.5.3 vs porte)

### 1. Menu nativo e barra de menu (Linux)

*(Papéis exclusivos do macOS em `desk-menu.cjs:83-92` — `Cmd+H`, `Cmd+Alt+H`, `Cmd+M`, `Cmd+W` — não existem no menu do Linux em nenhum dos apps.)*

| Atalho (Linux) | Ação (1.5.3) | Origem (`v1.5.3`) | 1.5.3 (Linux) | Porte (Linux) | Resultado |
| --- | --- | --- | --- | --- | --- |
| `Alt` (isolado) | Mostrar/esconder barra de menu | `desk-menu.cjs:123`, `title-bar.mjs:131` | `innerHeight` `920→920→920`; faixa superior inalterada | 1º `Alt` mostra barra GTK (`920→895`); 2º `Alt` não oculta (`895→895`); clique na webview oculta (`895→920`) | **diferente** |
| `Alt+Shift` / `Alt+A` | Não alternar barra de menu (desarma Alt) | `title-bar.mjs:133` | Não alterna (`920→920`, faixa inalterada) | Não alterna (`895→895` / `920→920`, faixa inalterada) | igual |
| `Ctrl+,` | Summa → Configurações… | `desk-menu.cjs:12,94`, `main.mjs:243` | Abre `#settings-dialog` | Abre `#settings-dialog` | igual |
| `Ctrl+Q` | Summa → Sair (`role: quit`) | `desk-menu.cjs:88,94` | Encerra processo (`exit 0`, janela fechada) | Não encerra janela (nem com menu oculto nem visível) | **diferente** |
| `Ctrl+Z` | Editar → Desfazer | `desk-menu.cjs:88,95` | Desfaz edição em `#prompt` | Desfaz edição em `#prompt` | igual |
| `Ctrl+Shift+Z` | Editar → Refazer | `desk-menu.cjs:88,95` | Refaz edição em `#prompt` (`"ab12"`) | Refaz edição em `#prompt` (`"ab12"`) | igual |
| `Ctrl+Y` | Editar → Refazer (alternativo Linux) | Chromium / WebKitGTK | Refaz edição em `#prompt` (`"ab12"`) | Refaz edição em `#prompt` (`"ab12"`) | igual |
| `Ctrl+X` | Editar → Recortar | `desk-menu.cjs:88,95` | Recorta seleção de `#prompt` | Recorta seleção de `#prompt` | igual |
| `Ctrl+C` | Editar → Copiar | `desk-menu.cjs:88,95` | Copia seleção de `#prompt` | Copia seleção de `#prompt` | igual |
| `Ctrl+V` | Editar → Colar | `desk-menu.cjs:88,95` | Cola `"ab12"` em `#prompt` | Cola `"ab12"` em `#prompt` | igual |
| `Ctrl+A` | Editar → Selecionar tudo | `desk-menu.cjs:88,95` | Seleciona `"ab12"` em `#prompt` | Seleciona `"ab12"` em `#prompt` | igual |
| `Ctrl+Shift+C` | Estudar → Conferir Xournal++ | `desk-menu.cjs:12,78`, `main.mjs:245` | Dispara Conferir (toast: indisponível neste computador) | Dispara Conferir (toast: indisponível neste computador) | igual |
| `Ctrl+Shift+G` | Estudar → Conferir GeoGebra | `desk-menu.cjs:12,79`, `main.mjs:246` | Dispara `conferirGeogebra` (toast sem tutor conectado) | Dispara `conferirGeogebra` (toast sem aba GeoGebra; tutor fake ligado) | igual |
| `Ctrl+\` | Estudar → Alternar tutor | `desk-menu.cjs:12,79`, `main.mjs:253` | Recolhe e restaura `#chat` (`390 → 0 → 390 px`) | Recolhe e restaura `#chat` (`390 → 0 → 390 px`) | igual |
| `Ctrl+K` | Visualizar → Buscar ações… (paleta) | `desk-menu.cjs:12,97`, `command-palette.mjs:335` | Abre paleta e foca input `"Buscar uma ação da Summa…"` | Abre paleta e foca input `"Buscar uma ação da Summa…"` | igual |
| `Ctrl+R` | Visualizar → Recarregar (`role: reload`) | `desk-menu.cjs:88,98` | Recarrega a página (sentinela JS limpa) | Não recarrega (nem com menu oculto nem visível) | **diferente** |
| `F11` | Visualizar → Tela cheia (`role: togglefullscreen`) | `desk-menu.cjs:88,98` | Entra e sai de fullscreen (`1400×920 → 1440×960 → 1400×920`) | Sem efeito (`1400×920`, sem `_NET_WM_STATE_FULLSCREEN`) | **diferente** |
| `Ctrl+/` | Ajuda → Guia da Summa | `desk-menu.cjs:12,100`, `main.mjs:244` | Abre `#help-dialog` | Abre `#help-dialog` | igual |

### 2. Atalho global do sistema

| Atalho (Linux) | Ação (1.5.3) | Origem (`v1.5.3`) | 1.5.3 (Linux) | Porte (Linux) | Resultado |
| --- | --- | --- | --- | --- | --- |
| `Ctrl+Shift+C` (global) | Conferir com outra janela em foco | `conferir-global-shortcut.cjs:17` | Não registrado no Linux (`capture.available() === false`) | Não registrado no Linux (`capturar_disponivel() === false`) | igual (indisponível no Linux) |

### 3. Atalhos da janela (renderer)

| Atalho (Linux) | Ação (1.5.3) | Origem (`v1.5.3`) | 1.5.3 (Linux) | Porte (Linux) | Resultado |
| --- | --- | --- | --- | --- | --- |
| `Ctrl+Shift+E` | Tutor em tela inteira / ao lado | `chat-full.mjs:62`, `keys.mjs:28` | Alterna `body.chat-full` (`on=true`, `off=true`) | Alterna `body.chat-full` (`on=true`, `off=true`) | igual |
| `Ctrl+Shift+M` | Modo mini do tutor | `mini-mode.mjs:187`, `keys.mjs:29` | Alterna `mini-mode` (`1400 → 360 → 1400 px`) | Alterna `mini-mode` (`1400 → 360 → 1400 px`) | igual |
| `Ctrl+F` (foco no PDF) | Busca no leitor de PDF focado | `main.mjs:252`, `keys.mjs:34` | Abre e foca `.pdf-find input` | Abre e foca `.pdf-find input` | igual |
| `Ctrl+F` (foco em `#chat`) | Busca na conversa do tutor | `main.mjs:252`, `keys.mjs:34` | Abre e foca `.chat-find input` (`"Buscar na sessão…"`) | Abre e foca `.chat-find input` (`"Buscar na sessão…"`) | igual |
| `Ctrl+Shift+F` | Busca global de estudo | `study-search*.mjs`, `main.mjs:348` | Abre `#study-search-dialog`; bloqueado com `#settings-dialog[open]` | Abre `#study-search-dialog`; bloqueado com `#settings-dialog[open]` | igual |
| `Ctrl+Shift+N` | Anotações de estudo | `pdf-notes*.mjs`, `main.mjs:348` | Abre `#study-notes-dialog`; bloqueado com `#settings-dialog[open]` | Abre `#study-notes-dialog`; bloqueado com `#settings-dialog[open]` | igual |
| `Ctrl+Shift+I` | Página escura / inverter no leitor PDF | `main.mjs:250`, `keys.mjs:35` | Alterna `.pdf-viewport.inverted` (`false → true → false`) | Alterna `.pdf-viewport.inverted` (`false → true → false`) | igual |
| `Ctrl+Shift+D` | Alternar densidade (modo compacto) | `main.mjs:251`, `keys.mjs:36` | Alterna `body.dense` (`false → true → false`) | Alterna `body.dense` (`false → true → false`) | igual |
| `Ctrl+T` | Nova matéria (abre Configurações) | `main.mjs:249`, `keys.mjs:40` | Abre `#settings-dialog` | Abre `#settings-dialog` | igual |
| `Ctrl+Tab` | Próxima aba de matéria | `main.mjs:248`, `keys.mjs:47` | `Materia Sintetica Alfa → Materia Sintetica Beta` | `Materia Sintetica Alfa → Materia Sintetica Beta` | igual |
| `Ctrl+Shift+Tab` | Aba de matéria anterior | `main.mjs:248` | `Beta → Alfa → Livre` (`e.key="Tab"`) | Não troca (`e.key="Unidentified"`, `e.code="Tab"`) | **diferente** |
| `Ctrl+1` … `Ctrl+9` | Ir para a matéria pelo número | `main.mjs:254`, `keys.mjs:48` | `Ctrl+2 → Beta`, `Ctrl+1 → Alfa` | `Ctrl+2 → Beta`, `Ctrl+1 → Alfa` | igual |
| `Ctrl+=` / `Ctrl+Shift+=` (`+`) | Zoom + no leitor PDF | `pdf-zoom.mjs:24` | `100% → 120% → 140%` | `100% → 120% → 140%` | igual |
| `Ctrl+-` | Zoom − no leitor PDF | `pdf-zoom.mjs:25` | `140% → 120%` | `140% → 120%` | igual |
| `Ctrl+0` | Zoom reset (com e sem PDF) | `pdf-zoom.mjs`, `atalhos-shim.mjs:143` | Com PDF: mantém `120%`; sem PDF: `w=1400, dpr=1` inalterados | Com PDF: mantém `120%`; sem PDF: `w=1400, dpr=1` inalterados | igual |
| `Ctrl+Alt+=` | Alt suprime zoom do leitor PDF | `pdf-zoom.mjs:22` | Ignorado (`120%` inalterado) | Ignorado (`120%` inalterado) | igual |
| `ArrowLeft` / `ArrowRight` | Página anterior / seguinte no PDF | `main.mjs:258`, `keys.mjs:46` | `2/3 → 3/3 → 2/3` | `2/3 → 3/3 → 2/3` | igual |
| `Esc` (paleta, busca PDF, busca chat) | Fechar camada aberta | `main.mjs:219-236` | Fecha paleta, `.pdf-find` e `.chat-find` (foco volta a `#prompt`) | Fecha paleta, `.pdf-find` e `.chat-find` (foco volta a `#prompt`) | igual |
| `Esc` (`<dialog open>`) | Fechar diálogo modal | `main.mjs:215-226` | Fecha `#settings-dialog`, `#help-dialog`, `#study-search-dialog` e `#study-notes-dialog` | Fecha só `#study-notes-dialog`; **não fecha** `#settings-dialog`, `#help-dialog` nem `#study-search-dialog` | **diferente** |

### 4. Atalhos contextuais e remapeamento (incluindo Shift e Alt/Option)

| Atalho (Linux) | Contexto / Ação (1.5.3) | Origem (`v1.5.3`) | 1.5.3 (Linux) | Porte (Linux) | Resultado |
| --- | --- | --- | --- | --- | --- |
| `Shift+Enter` | Composer `#prompt`: inserir nova linha | `composer-enter.mjs:17` | Insere quebra de linha (`"linha1\nlinha2"`) sem enviar | Insere quebra de linha (`"linha1\nlinha2\n\n"`) sem enviar | igual |
| `Enter` | Composer `#prompt`: enviar mensagem | `composer-enter.mjs:15`, `queue.mjs:339` | Limpa campo e despacha envio | Limpa campo e despacha envio | igual |
| `Ctrl+Enter` | Composer `#prompt`: enviar / `steer` | `composer-enter.mjs:16` | Limpa campo e despacha `steer`/envio | Limpa campo e despacha `steer`/envio | igual |
| `Enter` / `Shift+Enter` | Busca PDF: próxima / anterior ocorrência | `pdf.mjs:185` | `"Buscar" → Enter "1/2" → Shift+Enter "2/2"` | `"Buscar" → Enter "1/2" → Shift+Enter "2/2"` | igual |
| `Shift+F10` | Botão `#attach`: abrir menu de fixação | `chat-attachments.mjs:361` | Abre menu contextual (`#course-pop` / `nav-pop`) | Abre menu contextual (`#course-pop` / `nav-pop`) | igual |
| `ArrowLeft/Right/Home/End` | Barra `#course-tabs` (roving focus) | `main.mjs:256` | `Livre → Alfa → Livros (End) → Livre (Home)` | `Livre → Alfa → Livros (End) → Livre (Home)` | igual |
| `ArrowLeft` / `ArrowRight` | Divisor `#divider`: ajustar `--chat` | `main.mjs:168` | `390px → 410px → 390px` | `390px → 410px → 390px` | igual |
| `Ctrl+S` / `Esc` | Nota do caderno (`#notebook-notes textarea`) | `notebook-notes.mjs:210` | `Ctrl+S` salva no disco; `Esc` salva e fecha editor | `Ctrl+S` salva no disco; `Esc` salva e fecha editor | igual |
| Remap reservado (`Ctrl+C`) | `#keys-dialog`: rejeitar atalho reservado | `keys.mjs`, `preload.cjs` | Rejeita (`"Conflito: “Copiar” é reservado pelo app."`) | Rejeita (`"Conflito: “Copiar” é reservado pelo app."`) | igual |
| Remap com `Alt` (`Alt+H`) | `#keys-dialog`: remapear Guia para `Alt+H` | `keys.mjs`, `preload.cjs`, `atalhos-shim.mjs` | Grava `Alt+H`; engole antigo `Ctrl+/`; `Alt+H` abre `#help-dialog` | Grava `Alt+H`; engole antigo `Ctrl+/`; `Alt+H` abre `#help-dialog` | igual |
| Remap com `Alt+Shift` (`Alt+Shift+H`) | `#keys-dialog`: remapear Guia para `Alt+Shift+H` | `keys.mjs`, `preload.cjs`, `atalhos-shim.mjs` | Grava `Alt+Shift+H`; `Alt+Shift+H` abre `#help-dialog` | Grava `Alt+Shift+H`; `Alt+Shift+H` abre `#help-dialog` | igual |
| `Ctrl+D` / `Ctrl+Shift+D` | Seletor de modelos (favoritar / definir padrão) | `model-picker.mjs:353`, `model-picker-view.mjs:299` | não testado (requer lista de modelos de motor conectado) | não testado (requer lista de modelos de motor conectado) | não testado |
| `Enter` / `Shift+Enter` / `Ctrl+Shift+C` / `Alt` | Chat lateral embutido e destacado | `sidechat.mjs:133`, `sidechat-attach.mjs:318`, `sidechat-window-host.cjs:121` | não testado (janela destacada não aberta neste ensaio) | não testado (janela destacada não aberta neste ensaio) | não testado |
| `+` / `=` / `-` / `0` / `Arrow*` / `Shift+Arrow*` | Zoom/recorte de imagem e leitor da aba Livros | `image-zoom.mjs:113`, `image-tools.mjs:161`, `livros/leitor.mjs:448` | não testado (sem imagem anexada ou livro aberto neste ensaio) | não testado (sem imagem anexada ou livro aberto neste ensaio) | não testado |
| `ArrowUp` / `ArrowDown` | Divisor `#calc-divider` (calculadora) | `main.mjs:170` | não testado (painel da calculadora fechado neste ensaio) | não testado (painel da calculadora fechado neste ensaio) | não testado |
