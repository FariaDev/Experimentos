# Tarefa 5 — Atalhos no Linux (Summa 1.5.3 × porte Tauri)

**Estado: etapa 1 (inventário completo extraído da tag `v1.5.3` em `FariaDev/summa` e binários prontos no Linux); ensaios ao vivo em execução.** Este relatório mede a paridade de atalhos no Linux; não fecha itens de `PARIDADE.md`.

## Ambiente e commits

- SO: Linux Ubuntu 22.04 (Xvfb + Openbox, `pt_BR.UTF-8`).
- Referência: `FariaDev/summa` tag `v1.5.3` (`c9f15cf8`), extraída por `git archive` em diretório isolado (somente leitura no repositório de origem).
- Porte: `FariaDev/Experimentos`, base `summa-nativo/fase-1` (`6384810d`), binário debug (`npx tauri build --debug --no-bundle`).

## Inventário completo de atalhos da Summa 1.5.3 (Linux)

Extraído do código da tag `v1.5.3` (`desk/desk-menu.cjs`, `desk/conferir-global-shortcut.cjs`, `desk/preload.cjs`, `desk/src/keys.mjs`, `desk/src/main.mjs`, `desk/src/command-palette.mjs`, `desk/src/palette-boot.mjs`, `desk/src/chat/chat-full.mjs`, `desk/src/mini-mode.mjs`, `desk/src/study/study-search*.mjs`, `desk/src/pdf/pdf-notes*.mjs`, `desk/src/pdf/pdf-zoom.mjs`, `desk/src/pdf/pdf.mjs`, `desk/src/title-bar.mjs`, `desk/src/composer/composer-enter.mjs`, `desk/src/queue/queue.mjs`, `desk/src/chat/chat-attachments.mjs`, `desk/src/chat/chat-search-view.mjs`, `desk/src/chat/image-zoom.mjs`, `desk/src/chat/image-tools.mjs`, `desk/src/model-picker-view.mjs`, `desk/src/model-picker.mjs`, `desk/src/sidechat/sidechat.mjs`, `desk/src/sidechat/sidechat-attach.mjs`, `desk/src/notebook-notes.mjs`, `desk/src/livros/leitor.mjs`).

### 1. Menu nativo e barra de menu (Linux)

| Atalho (Linux) | Ação (1.5.3) | Origem (`v1.5.3`) | 1.5.3 (Linux) | Porte (Linux) | Resultado |
| --- | --- | --- | --- | --- | --- |
| `Alt` (isolado) | Mostrar/esconder barra de menu (`autoHideMenuBar`) | `desk-menu.cjs:123`, `title-bar.mjs:131` | pendente | pendente | pendente |
| `Alt+Shift` / `Alt+<tecla>` | Não alternar a barra de menu (desarma Alt) | `title-bar.mjs:133` | pendente | pendente | pendente |
| `Ctrl+,` | Summa → Configurações… | `desk-menu.cjs:12,94`, `main.mjs:243` | pendente | pendente | pendente |
| `Ctrl+Q` | Summa → Sair da Summa (`role: quit`) | `desk-menu.cjs:88,94` | pendente | pendente | pendente |
| `Ctrl+Z` | Editar → Desfazer (`role: undo`) | `desk-menu.cjs:88,95` | pendente | pendente | pendente |
| `Ctrl+Shift+Z` / `Ctrl+Y` | Editar → Refazer (`role: redo`) | `desk-menu.cjs:88,95` | pendente | pendente | pendente |
| `Ctrl+X` | Editar → Recortar (`role: cut`) | `desk-menu.cjs:88,95` | pendente | pendente | pendente |
| `Ctrl+C` | Editar → Copiar (`role: copy`) | `desk-menu.cjs:88,95` | pendente | pendente | pendente |
| `Ctrl+V` | Editar → Colar (`role: paste`) | `desk-menu.cjs:88,95` | pendente | pendente | pendente |
| `Ctrl+A` | Editar → Selecionar tudo (`role: selectAll`) | `desk-menu.cjs:88,95` | pendente | pendente | pendente |
| `Ctrl+Shift+C` | Estudar → Conferir Xournal++ | `desk-menu.cjs:12,78`, `main.mjs:245` | pendente | pendente | pendente |
| `Ctrl+Shift+G` | Estudar → Conferir GeoGebra | `desk-menu.cjs:12,79`, `main.mjs:246` | pendente | pendente | pendente |
| `Ctrl+\` | Estudar → Alternar tutor | `desk-menu.cjs:12,79`, `main.mjs:253` | pendente | pendente | pendente |
| `Ctrl+K` | Visualizar → Buscar ações… (paleta) | `desk-menu.cjs:12,97`, `command-palette.mjs:335` | pendente | pendente | pendente |
| `Ctrl+R` | Visualizar → Recarregar (`role: reload`) | `desk-menu.cjs:88,98` | pendente | pendente | pendente |
| `F11` | Visualizar → Tela cheia (`role: togglefullscreen`) | `desk-menu.cjs:88,98` | pendente | pendente | pendente |
| `Ctrl+/` | Ajuda → Guia da Summa | `desk-menu.cjs:12,100`, `main.mjs:244` | pendente | pendente | pendente |

*(Nota: os papéis `hide` (`Cmd+H`), `hideOthers` (`Cmd+Alt+H`), `unhide` e o submenu `Janela` (`Cmd+M`, `Cmd+W`) só existem no macOS em `desk-menu.cjs:83-92`.)*

### 2. Atalho global do sistema

| Atalho (Linux) | Ação (1.5.3) | Origem (`v1.5.3`) | 1.5.3 (Linux) | Porte (Linux) | Resultado |
| --- | --- | --- | --- | --- | --- |
| `Ctrl+Shift+C` (global) | Conferir com outra janela em foco (quando ligado e captura disponível) | `conferir-global-shortcut.cjs:17` | pendente | pendente | pendente |

### 3. Atalhos da janela (renderer)

| Atalho (Linux) | Ação (1.5.3) | Origem (`v1.5.3`) | 1.5.3 (Linux) | Porte (Linux) | Resultado |
| --- | --- | --- | --- | --- | --- |
| `Ctrl+Shift+E` | Tutor em tela inteira / ao lado | `chat-full.mjs:62`, `keys.mjs:28` | pendente | pendente | pendente |
| `Ctrl+Shift+M` | Modo mini do tutor | `mini-mode.mjs:187`, `keys.mjs:29` | pendente | pendente | pendente |
| `Ctrl+F` (foco no PDF) | Busca no leitor de PDF focado | `main.mjs:252`, `keys.mjs:34` | pendente | pendente | pendente |
| `Ctrl+F` (foco em `#chat`) | Busca na conversa do tutor | `main.mjs:252`, `keys.mjs:34` | pendente | pendente | pendente |
| `Ctrl+Shift+F` | Busca global de estudo (bloqueado com `dialog[open]`) | `study-search*.mjs`, `main.mjs:348` | pendente | pendente | pendente |
| `Ctrl+Shift+N` | Anotações de estudo (bloqueado com `dialog[open]`) | `pdf-notes*.mjs`, `main.mjs:348` | pendente | pendente | pendente |
| `Ctrl+Shift+I` | Página escura / inverter no leitor de PDF | `main.mjs:250`, `keys.mjs:35` | pendente | pendente | pendente |
| `Ctrl+Shift+D` | Alternar densidade (modo compacto) | `main.mjs:251`, `keys.mjs:36` | pendente | pendente | pendente |
| `Ctrl+T` | Nova matéria (abre Configurações) | `main.mjs:249`, `keys.mjs:40` | pendente | pendente | pendente |
| `Ctrl+Tab` | Próxima aba de matéria | `main.mjs:248`, `keys.mjs:47` | pendente | pendente | pendente |
| `Ctrl+Shift+Tab` | Aba de matéria anterior | `main.mjs:248` | pendente | pendente | pendente |
| `Ctrl+1` … `Ctrl+9` | Ir para a matéria pelo número | `main.mjs:254`, `keys.mjs:48` | pendente | pendente | pendente |
| `Ctrl+=` / `Ctrl+Shift+=` (`+`) | Zoom + no leitor selecionado (ou zoom + da janela sem leitor) | `pdf-zoom.mjs:24` | pendente | pendente | pendente |
| `Ctrl+-` | Zoom − no leitor selecionado (ou zoom − da janela sem leitor) | `pdf-zoom.mjs:25` | pendente | pendente | pendente |
| `Ctrl+0` | Resetar zoom da janela | Chromium / `atalhos-shim.mjs:143` | pendente | pendente | pendente |
| `ArrowLeft` / `ArrowRight` | Página anterior / seguinte no leitor PDF | `main.mjs:258`, `keys.mjs:46` | pendente | pendente | pendente |
| `Esc` | Fechar camadas na ordem (modal → paleta → menu → popover → citação → busca → parar tutor) | `main.mjs:219-241`, `keys.mjs:45` | pendente | pendente | pendente |

### 4. Atalhos contextuais e remapeamento

| Atalho (Linux) | Contexto / Ação (1.5.3) | Origem (`v1.5.3`) | 1.5.3 (Linux) | Porte (Linux) | Resultado |
| --- | --- | --- | --- | --- | --- |
| `Enter` | Composer: enviar mensagem (ou enfileirar com `S.busy`) | `composer-enter.mjs:15`, `queue.mjs:339` | pendente | pendente | pendente |
| `Shift+Enter` | Composer: inserir nova linha | `composer-enter.mjs:17` | pendente | pendente | pendente |
| `Ctrl+Enter` | Composer: enviar / interromper resposta (`steer`) | `composer-enter.mjs:16` | pendente | pendente | pendente |
| `Shift+F10` | Botão `#attach`: abrir menu de fixação do clipe | `chat-attachments.mjs:361` | pendente | pendente | pendente |
| `Enter` / `Shift+Enter` | Busca PDF e Busca conversa: próxima / anterior ocorrência | `pdf.mjs:185`, `chat-search-view.mjs:115` | pendente | pendente | pendente |
| `Ctrl+D` | Seletor de modelos: favoritar / desfavoritar modelo | `model-picker.mjs:353` | pendente | pendente | pendente |
| `Ctrl+Shift+D` | Seletor de modelos: definir padrão (sem alternar densidade) | `model-picker-view.mjs:299` | pendente | pendente | pendente |
| `Enter` / `Shift+Enter` | Chat lateral: enviar / nova linha | `sidechat.mjs:133` | pendente | pendente | pendente |
| `Ctrl+Shift+C` | Chat lateral focado: Conferir para a bandeja do lateral | `sidechat-attach.mjs:318` | pendente | pendente | pendente |
| `Alt` (isolado) | Chat lateral destacado: mostrar/esconder barra de menu | `sidechat-window-host.cjs:121,198` | pendente | pendente | pendente |
| `Ctrl+S` / `Esc` | Nota do caderno: salvar / salvar e fechar | `notebook-notes.mjs:210` | pendente | pendente | pendente |
| `+` / `=` / `-` / `0` | Zoom de imagem e leitor da aba Livros | `image-zoom.mjs:113`, `livros/leitor.mjs:448` | pendente | pendente | pendente |
| `Arrow*` / `Shift+Arrow*` | Recorte de imagem: mover / redimensionar | `image-tools.mjs:161` | pendente | pendente | pendente |
| `ArrowLeft/Right/Home/End` | Barra `#course-tabs` e divisores (`#divider`, `.pdf-divider`, `#calc-divider`) | `main.mjs:168,170,256`, `pdf.mjs:798` | pendente | pendente | pendente |
| Remap (`Alt+<tecla>` / `Ctrl+Shift+<tecla>`) | Editor de atalhos: gravar combo novo, engolir antigo, rejeitar reservados, restaurar | `keys.mjs`, `preload.cjs:259` | pendente | pendente | pendente |
