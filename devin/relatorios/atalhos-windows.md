# Tarefa 5 — atalhos no Windows: Summa 1.5.3 × porte Tauri

**Estado: em andamento.** Inventário extraído da tag; a comparação por gestos ainda não foi realizada.

- Sistema: **Windows Server 2022** (x64).
- Referência: `FariaDev/summa` `v1.5.3` @ `4ff6c30692485c715875035b96467270b3e2a683`.
- Porte: `FariaDev/Experimentos` `summa-nativo/fase-1` @ `6384810d4ce092569d96d52cf860602cc15726dd`.
- Escopo: Windows. Linux e macOS são coletados separadamente; referências ao menu macOS não são resultados Windows.

## Matriz

Fontes relativas a `desk/` na tag `v1.5.3`. `Ctrl` é o modificador padrão no Windows; no macOS é `Cmd`. Os itens de menu sem accelerator padrão (por exemplo, Parar e Sair no Windows) não são atalhos adicionais. As linhas de remapeamento e controles negativos distinguem configuração/ausência de um atalho de fábrica.

| Atalho | Ação (1.5.3) | Fonte (1.5.3) | 1.5.3 (Windows) | Porte Tauri (Windows) | Resultado (igual/diferente) | Notas |
| --- | --- | --- | --- | --- | --- | --- |
| `Ctrl+,` | Abrir Configurações (Summa) | `desk-menu.cjs:12,94`; `src/main.mjs:243` | pendente | pendente | pendente |  |
| `Ctrl+/` | Abrir Ajuda (Ajuda) | `desk-menu.cjs:12,100`; `src/main.mjs:244` | pendente | pendente | pendente |  |
| `Ctrl+K` | Abrir paleta de comandos (Exibir) | `desk-menu.cjs:12,97–98`; `src/command-palette.mjs:327–338`; `src/palette-boot.mjs:14–22` | pendente | pendente | pendente |  |
| `Ctrl+Shift+C (Mesa)` | Conferir (Estudar) | `desk-menu.cjs:78`; `src/main.mjs:245` | pendente | pendente | pendente | Tutor ocioso e captura disponível. |
| `Ctrl+Shift+C (chat lateral)` | Conferir para a bandeja lateral | `src/sidechat/sidechat-attach.mjs:315–322` | pendente | pendente | pendente | Focar o chat lateral. |
| `Ctrl+Shift+C (global)` | Conferir com outro app em foco | `conferir-global-shortcut.cjs:4–17,41–51`; `main.cjs:403–404` | pendente | pendente | pendente | Exercitar ligado e desligado, com captura disponível e registro real. |
| `Ctrl+Shift+G` | Conferir GeoGebra (Estudar) | `desk-menu.cjs:12,79`; `src/main.mjs:246` | pendente | pendente | pendente | Incluir foco no GeoGebra. |
| `Ctrl+\` | Mostrar/recolher Tutor (Estudar) | `desk-menu.cjs:12,79`; `src/main.mjs:253` | pendente | pendente | pendente |  |
| `Ctrl+Shift+E` | Alternar chat em tela inteira | `src/chat/chat-full.mjs:60–75` | pendente | pendente | pendente |  |
| `Ctrl+Shift+M` | Alternar modo mini | `src/mini-mode.mjs:182–190` | pendente | pendente | pendente |  |
| `Ctrl+F (PDF)` | Focar busca do PDF | `src/main.mjs:252` | pendente | pendente | pendente |  |
| `Ctrl+F (chat)` | Abrir busca da conversa | `src/main.mjs:252` | pendente | pendente | pendente |  |
| `Ctrl+Shift+F` | Abrir/fechar busca de estudo | `src/study/study-search-loader.mjs:42–54`; `src/study/study-search.mjs:576–583`; `src/main.mjs:348` | pendente | pendente | pendente | Incluir bloqueio com modal. |
| `Ctrl+Shift+N` | Abrir/fechar notas de PDF | `src/pdf/pdf-notes-loader.mjs:59–79`; `src/pdf/pdf-notes.mjs:537–544`; `src/main.mjs:348` | pendente | pendente | pendente | Incluir bloqueio com modal. |
| `Ctrl+Shift+I` | Inverter cores do PDF | `src/main.mjs:250` | pendente | pendente | pendente |  |
| `Ctrl+Shift+D` | Alternar densidade | `src/main.mjs:251` | pendente | pendente | pendente | Fora do seletor de modelos. |
| `Ctrl+Shift+D (seletor de modelos)` | Alternar modelo padrão | `src/model-picker-view.mjs:285–308` | pendente | pendente | pendente |  |
| `Ctrl+D (seletor de modelos)` | Alternar modelo favorito | `src/model-picker-view.mjs:305–308`; `src/model-picker.mjs:353–355` | pendente | pendente | pendente |  |
| `Ctrl+T` | Abrir Configurações | `src/main.mjs:249`; `src/keys.mjs:40` | pendente | pendente | pendente | ID new-course no catálogo; o handler abre Configurações. |
| `Ctrl+Tab` | Próxima aba | `src/main.mjs:248` | pendente | pendente | pendente |  |
| `Ctrl+Shift+Tab` | Aba anterior | `src/main.mjs:248` | pendente | pendente | pendente |  |
| `Ctrl+1` | Selecionar aba na posição 1, se existir | `src/main.mjs:254`; `src/keys.mjs:48` | pendente | pendente | pendente |  |
| `Ctrl+2` | Selecionar aba na posição 2, se existir | `src/main.mjs:254`; `src/keys.mjs:48` | pendente | pendente | pendente |  |
| `Ctrl+3` | Selecionar aba na posição 3, se existir | `src/main.mjs:254`; `src/keys.mjs:48` | pendente | pendente | pendente |  |
| `Ctrl+4` | Selecionar aba na posição 4, se existir | `src/main.mjs:254`; `src/keys.mjs:48` | pendente | pendente | pendente |  |
| `Ctrl+5` | Selecionar aba na posição 5, se existir | `src/main.mjs:254`; `src/keys.mjs:48` | pendente | pendente | pendente |  |
| `Ctrl+6` | Selecionar aba na posição 6, se existir | `src/main.mjs:254`; `src/keys.mjs:48` | pendente | pendente | pendente |  |
| `Ctrl+7` | Selecionar aba na posição 7, se existir | `src/main.mjs:254`; `src/keys.mjs:48` | pendente | pendente | pendente |  |
| `Ctrl+8` | Selecionar aba na posição 8, se existir | `src/main.mjs:254`; `src/keys.mjs:48` | pendente | pendente | pendente |  |
| `Ctrl+9` | Selecionar aba na posição 9, se existir | `src/main.mjs:254`; `src/keys.mjs:48` | pendente | pendente | pendente |  |
| `Ctrl+=` | Aumentar zoom do PDF | `src/pdf/pdf-zoom.mjs:20–26,62–69` | pendente | pendente | pendente |  |
| `Ctrl++` | Aumentar zoom do PDF | `src/pdf/pdf-zoom.mjs:20–26,62–69` | pendente | pendente | pendente | Incluir o gesto com Shift no layout em que produz +. |
| `Ctrl+-` | Diminuir zoom do PDF | `src/pdf/pdf-zoom.mjs:20–26,62–69` | pendente | pendente | pendente |  |
| `Ctrl+0` | Reservado no editor; não é ação de zoom de PDF | `src/keys.mjs:63–66`; `src/pdf/pdf-zoom.mjs:20–26` | pendente | pendente | pendente | Controle negativo; não presumir reset. |
| `Enter (composer, ocioso)` | Enviar | `src/composer/composer-enter.mjs:14–22` | pendente | pendente | pendente | Sem IME, tutor sintético. |
| `Enter (composer, ocupado)` | Enfileirar | `src/queue/queue.mjs:330–346` | pendente | pendente | pendente | Texto ou anexo sintético. |
| `Shift+Enter (composer)` | Inserir nova linha | `src/composer/composer-enter.mjs:14–18` | pendente | pendente | pendente |  |
| `Ctrl+Enter (composer)` | Redirecionar turno; enfileirar se o motor ocupado não oferece redirecionamento | `src/composer/composer-enter.mjs:14–22` | pendente | pendente | pendente | Exercitar os dois tipos de motor com fake. |
| `Enter / Shift+Enter (chat lateral)` | Enviar / inserir nova linha | `src/sidechat/sidechat.mjs:133–138` | pendente | pendente | pendente |  |
| `Esc (Mesa/Tutor)` | Fechar camada superior antes de parar/cancelar Tutor | `src/main.mjs:208–241` | pendente | pendente | pendente | Modal → paleta → menu → popover → citação → busca → Tutor. |
| `Ctrl+S (nota do Caderno)` | Salvar edição | `src/notebook-notes.mjs:209–211` | pendente | pendente | pendente |  |
| `Esc (nota do Caderno)` | Salvar e voltar à leitura | `src/notebook-notes.mjs:209–211` | pendente | pendente | pendente |  |
| `Shift+F10` | Abrir personalização das ações fixadas com Anexar em foco | `src/chat/chat-attachments.mjs:360–362` | pendente | pendente | pendente |  |
| `Tecla Menu` | Também abre personalização de Anexar | `src/chat/chat-attachments.mjs:360–362` | pendente | pendente | pendente |  |
| `Alt sozinho` | Abrir menu da barra personalizada ou revelar barra nativa, conforme o modo | `src/title-bar.mjs:74–79,124–144`; `desk-menu.cjs:113–124` | pendente | pendente | pendente |  |
| `Alt+Shift / AltGr` | Não abrir o menu acionado por Alt sozinho | `src/title-bar.mjs:124–144` | pendente | pendente | pendente | Controles negativos. |
| `Alt+F4` | Fechamento pelo Windows, não abrir o menu de Alt | `src/title-bar.mjs:124–144` | pendente | pendente | pendente | Atalho do SO; não é accelerator do app. |
| `Ctrl+Z` | Desfazer (Editar) | `desk-menu.cjs:87–95` | pendente | pendente | pendente |  |
| `Ctrl+Y` | Refazer (Editar) | `desk-menu.cjs:87–95` | pendente | pendente | pendente |  |
| `Ctrl+X` | Recortar (Editar) | `desk-menu.cjs:87–95` | pendente | pendente | pendente |  |
| `Ctrl+C` | Copiar (Editar) | `desk-menu.cjs:87–95` | pendente | pendente | pendente |  |
| `Ctrl+V` | Colar (Editar) | `desk-menu.cjs:87–95` | pendente | pendente | pendente |  |
| `Ctrl+A` | Selecionar tudo (Editar) | `desk-menu.cjs:87–95` | pendente | pendente | pendente |  |
| `Ctrl+R` | Recarregar (Exibir) | `desk-menu.cjs:87–98` | pendente | pendente | pendente |  |
| `F11` | Alternar tela cheia (Exibir) | `desk-menu.cjs:87–98` | pendente | pendente | pendente |  |
| `Cmd+H / Cmd+Option+H / Cmd+M / Cmd+W` | Ocultar, ocultar outras, minimizar, fechar (menu macOS) | `desk-menu.cjs:80–99`; `src/keys.mjs:51–62` | pendente | pendente | pendente | Papéis do menu macOS; fora da coleta Windows. |
| `Cmd+Q / Cmd+Shift+Z / Ctrl+Cmd+F` | Sair, refazer, tela cheia (combinações macOS dos papéis nativos) | `desk-menu.cjs:87–98`; `src/keys.mjs:51–62` | pendente | pendente | pendente | Combinações macOS fora da coleta Windows; equivalentes Windows de Refazer e Tela Cheia acima. |
| `Ctrl+Shift+K (exemplo de remap)` | Gravar, acionar, reiniciar e testar persistência | `src/keys.mjs:211–217,327–350,564–589`; `preload.cjs:242–284` | pendente | pendente | pendente | Não é padrão de fábrica. |
| `Alt+J (exemplo de remap)` | Gravar e sincronizar tecla e rótulo do item de menu | `src/keys.mjs:211–217,327–350,564–589`; `desk-menu.cjs:14–15,60–69,103–109` | pendente | pendente | pendente | Testar via tecla e menu. |
| `Alt+Shift+J (exemplo de remap)` | Gravar e sincronizar tecla e rótulo do item de menu | `src/keys.mjs:211–217,327–350,564–589`; `desk-menu.cjs:14–15,60–69,103–109` | pendente | pendente | pendente | Restaurar o padrão antes de trocar de caso. |
| `Remap conflitante, limpar e restaurar` | Recusar sobreposição/reservado, remover/restaurar combo e refletir no menu | `src/keys.mjs:51–67,398–407,564–589`; `desk-menu.cjs:60–69,103–109` | pendente | pendente | pendente |  |
| `Tab / Esc (gravador de remap)` | Cancelar gravação; Tab mantém navegação | `src/keys.mjs:623–643` | pendente | pendente | pendente |  |
| `← / → (Mesa/PDF)` | Página anterior/próxima | `src/main.mjs:257–258` | pendente | pendente | pendente |  |
| `← / →, Home / End (abas)` | Mover foco entre abas ou aos extremos | `src/main.mjs:256`; `src/study/quadro/quadro-tabs.mjs:12–24` | pendente | pendente | pendente |  |
| `Setas nas divisórias` | Redimensionar chat, calculadora, PDFs e composer | `src/main.mjs:168–170`; `src/pdf/pdf.mjs:798`; `src/composer/composer-resize.mjs:82–88` | pendente | pendente | pendente |  |
| `Enter / Shift+Enter (busca PDF)` | Ocorrência seguinte/anterior | `src/pdf/pdf.mjs:181–186` | pendente | pendente | pendente |  |
| `Enter / Shift+Enter, ↓ / ↑ (busca chat)` | Ocorrência seguinte/anterior | `src/chat/chat-search-view.mjs:113–117` | pendente | pendente | pendente |  |
| `Enter / Esc (campo de página)` | Ir à página digitada / descartar edição do campo | `src/pdf/pdf.mjs:223–235` | pendente | pendente | pendente |  |
| `+ / = / - / 0 (imagem ampliada)` | Aumentar/diminuir zoom ou ajustar à área | `src/chat/image-zoom.mjs:110–115` | pendente | pendente | pendente |  |
| `Setas / Shift+setas / Enter (recorte)` | Mover, redimensionar, confirmar | `src/chat/image-tools.mjs:161–170` | pendente | pendente | pendente |  |
| `+ / = / - / 0 (Livros)` | Aumentar/diminuir zoom ou restaurar escala | `src/livros/leitor.mjs:443–452` | pendente | pendente | pendente |  |
| `↓ / Espaço / PageDown (Livros)` | Revelar próximo passo / revelar até a próxima área | `src/livros/leitor.mjs:453–462` | pendente | pendente | pendente |  |
| `Enter / Shift+Enter (Livros)` | Enter envia exercício, nota ou pergunta; Shift+Enter permite nova linha em nota e pergunta | `src/livros/exercicio-view.mjs:79`; `src/livros/marcas-view.mjs:104`; `src/livros/tutor-view.mjs:160–167` | pendente | pendente | pendente |  |
| `↑ / ↓, Enter, Esc, Tab (paleta)` | Navegar, executar, fechar; Tab é interceptado | `src/command-palette.mjs:263–266,327–338` | pendente | pendente | pendente |  |
| `↑ / ↓, Tab, Enter, Esc (menus de / e @)` | Navegar, completar/confirmar ou fechar sugestão | `src/composer/slash.mjs:257–278`; `src/composer/mentions.mjs:190–197` | pendente | pendente | pendente |  |
| `↑ / ↓, Home / End, Tab / Shift+Tab, Esc, Enter / Espaço (menus e seletores)` | Abrir, percorrer, ativar, fechar ou sair da lista conforme o controle | `src/nav-menus.mjs:59–75`; `src/chat/chat-attachments.mjs:360–393`; `src/sidechat/sidechat-attach.mjs:293–308`; `src/sidechat/sidechat.mjs:144–150,194–205`; `src/material-picker-ui.mjs:325–380`; `src/model-picker-view.mjs:285–296`; `src/study/free-study.mjs:307–330` | pendente | pendente | pendente |  |
| `Setas, Home / End (controles de opções)` | Percorrer opções/tabs de cor, esforço, densidade, leitores, modelo, configuração e estatísticas conforme o controle | `src/accent-picker.mjs:55–61`; `src/effort-strip.mjs:189–206`; `src/settings/density.mjs:54–57`; `src/settings/layout-readers-count.mjs:54–61`; `src/material-models-ui.mjs:88–95`; `src/settings/settings.mjs:273–287`; `src/setup/setup-options.mjs:49–53`; `src/study/study-stats.mjs:285` | pendente | pendente | pendente |  |
| `Setas, PageUp / PageDown, Home / End, Espaço (mensagens)` | Teclas de rolagem tratadas no Tutor e chat lateral | `src/chat/chat-scroll-view.mjs:75,100–110`; `src/sidechat/sidechat-scroll.mjs:11,94–102` | pendente | pendente | pendente |  |
| `Setas, PageUp / PageDown, Home / End (tour)` | Pausar tour e navegar pelos quadros | `src/setup/first-run.mjs:380–387`; `src/setup/setup-flow.mjs:185–192` | pendente | pendente | pendente |  |
| `Enter (campos/formulários)` | Confirmar campo/etapa, executar ação ou evitar submissão implícita conforme o formulário | `src/setup/first-run.mjs:339–344,375–378`; `src/main.mjs:608–614`; `src/guide.mjs:217–219`; `src/settings/settings.mjs:246–253`; `src/opencode-providers.mjs:451–466`; `src/study/free-models.mjs:163–167,256–260`; `src/study/free-study.mjs:367–388`; `src/quadro/kit-roteiro/transporte.mjs:190–195`; `src/tutor/session-switcher.mjs:113` | pendente | pendente | pendente |  |
| `Enter, Espaço, Esc (fila)` | Editar item, confirmar edição ou cancelar | `src/queue/queue.mjs:126,139–140` | pendente | pendente | pendente |  |
| `Setas / Home / End (transporte de roteiro)` | Buscar posição na faixa do roteiro | `src/quadro/kit-roteiro/transporte.mjs:178–184` | pendente | pendente | pendente |  |
| `Esc (camadas contextuais)` | Fechar atividade em tela cheia, calculadora flutuante, backup, menus/painéis ou tooltip conforme a camada aberta | `src/activity-card-dom.mjs:269`; `src/activity.mjs:423`; `src/calc-float.mjs:47–49`; `src/backup-panel.mjs:718–723`; `src/context-dock.mjs:452–459`; `src/livros/leitor.mjs:438–442`; `src/tooltip.mjs:238–242` | pendente | pendente | pendente |  |

## Método da próxima etapa

Usar a mesma semente sintética, perfis isolados e o mesmo foco/estado inicial para cada gesto nos dois executáveis. Para ações visíveis, manter a mesma janela lógica e comparar nos dois temas. Separar o acionamento da tecla, a disponibilidade/legenda no menu e o resultado da ação; não inferir igualdade de um teste de mapa, da existência do menu ou de falha do ambiente. Nenhum item de `PARIDADE.md` é alterado por este relatório.
