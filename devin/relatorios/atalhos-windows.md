# Tarefa 5 — atalhos no Windows: Summa 1.5.3 × porte Tauri

**Estado: parcial.** Resultados observados do Batch A; os casos sem evidência conclusiva e o Batch B continuam pendentes.

- Sistema: **Windows Server 2022** (x64).
- Referência: `FariaDev/summa` `v1.5.3` @ `4ff6c30692485c715875035b96467270b3e2a683`.
- Porte: `FariaDev/Experimentos` `summa-nativo/fase-1` @ `6384810d4ce092569d96d52cf860602cc15726dd`.
- Escopo: Windows. Linux e macOS são coletados separadamente; referências ao menu macOS não são resultados Windows.

## Matriz

Fontes relativas a `desk/` na tag `v1.5.3`. `Ctrl` é o modificador padrão no Windows; no macOS é `Cmd`. Os itens de menu sem accelerator padrão (por exemplo, Parar e Sair no Windows) não são atalhos adicionais. As linhas de remapeamento e controles negativos distinguem configuração/ausência de um atalho de fábrica.

| Atalho | Ação (1.5.3) | Fonte (1.5.3) | 1.5.3 (Windows) | Porte Tauri (Windows) | Resultado (igual/diferente) | Notas |
| --- | --- | --- | --- | --- | --- | --- |
| `Ctrl+,` | Abrir Configurações (Summa) | `desk-menu.cjs:12,94`; `src/main.mjs:243` | Abriu Configurações | Abriu Configurações | igual | Foco em `settings-search`. |
| `Ctrl+/` | Abrir Ajuda (Ajuda) | `desk-menu.cjs:12,100`; `src/main.mjs:244` | Abriu o guia | Abriu o guia | igual | Foco em `guide-search`. |
| `Ctrl+K` | Abrir paleta de comandos (Exibir) | `desk-menu.cjs:12,97–98`; `src/command-palette.mjs:327–338`; `src/palette-boot.mjs:14–22` | Abriu a paleta | Abriu a paleta | igual | Foco no primeiro item. |
| `Ctrl+Shift+C (Mesa)` | Conferir (Estudar) | `desk-menu.cjs:78`; `src/main.mjs:245` | pendente | pendente | pendente | Tutor ocioso e captura disponível. |
| `Ctrl+Shift+C (chat lateral)` | Conferir para a bandeja lateral | `src/sidechat/sidechat-attach.mjs:315–322` | pendente | pendente | pendente | Focar o chat lateral. |
| `Ctrl+Shift+C (global)` | Conferir com outro app em foco | `conferir-global-shortcut.cjs:4–17,41–51`; `main.cjs:403–404` | pendente | pendente | pendente | Exercitar ligado e desligado, com captura disponível e registro real. |
| `Ctrl+Shift+G` | Conferir GeoGebra (Estudar) | `desk-menu.cjs:12,79`; `src/main.mjs:246` | pendente | pendente | pendente | Incluir foco no GeoGebra. |
| `Ctrl+\` | Mostrar/recolher Tutor (Estudar) | `desk-menu.cjs:12,79`; `src/main.mjs:253` | Recolheu e reabriu o Tutor | Recolheu e reabriu o Tutor | igual | Composer sumiu e voltou. |
| `Ctrl+Shift+E` | Alternar chat em tela inteira | `src/chat/chat-full.mjs:60–75` | Expandiu e restaurou o chat | Expandiu e restaurou o chat | igual | Leitor ocultado; composer passou de 346 para 700 pixels de largura. |
| `Ctrl+Shift+M` | Alternar modo mini | `src/mini-mode.mjs:182–190` | Janela mini de 376×488; restaurou | Janela mini de 376×488; restaurou | igual | Medição Win32 inclui bordas. |
| `Ctrl+F (PDF)` | Focar busca do PDF | `src/main.mjs:252` | Sem modal: UIA manteve foco anunciado no botão Buscar em Enunciado. Com Ajuda: conservou foco no guia. | Sem modal: UIA manteve foco anunciado no botão Buscar em Enunciado. Com Ajuda: focou **Find on page** do WebView2. | diferente | Foco inicial no botão do leitor; sem modal não foi possível confirmar o campo da busca PDF. |
| `Ctrl+F (chat)` | Abrir busca da conversa | `src/main.mjs:252` | Sem modal: abriu a busca da conversa. Com Ajuda aberta: conservou foco na busca do guia. | Sem modal: abriu a busca da conversa. Com Ajuda aberta: focou a barra **Find on page** do WebView2. | diferente | Início no composer `prompt`; sem modal, foco em `chat-find-input` nos dois. |
| `Ctrl+Shift+F` | Abrir/fechar busca de estudo | `src/study/study-search-loader.mjs:42–54`; `src/study/study-search.mjs:576–583`; `src/main.mjs:348` | Abriu busca; com Ajuda aberta, conservou foco no guia. | Abriu busca; com Ajuda aberta, conservou foco no guia. | pendente | Foco no campo `study-search-input`; segundo gesto não confirmou fechamento. |
| `Ctrl+Shift+N` | Abrir/fechar notas de PDF | `src/pdf/pdf-notes-loader.mjs:59–79`; `src/pdf/pdf-notes.mjs:537–544`; `src/main.mjs:348` | Abriu notas; com Ajuda aberta, conservou foco no guia. | Abriu notas; com Ajuda aberta, conservou foco no guia. | pendente | Foco no campo `study-note-note`; segundo gesto não confirmou fechamento. |
| `Ctrl+Shift+I` | Inverter cores do PDF | `src/main.mjs:250` | pendente | pendente | pendente |  |
| `Ctrl+Shift+D` | Alternar densidade | `src/main.mjs:251` | Alterou o espaçamento do composer | Alterou o espaçamento do composer | igual | Fora do seletor; Anexar passou de y=872 para y=866 nos dois. |
| `Ctrl+Shift+D (seletor de modelos)` | Alternar modelo padrão | `src/model-picker-view.mjs:285–308` | pendente | pendente | pendente |  |
| `Ctrl+D (seletor de modelos)` | Alternar modelo favorito | `src/model-picker-view.mjs:305–308`; `src/model-picker.mjs:353–355` | pendente | pendente | pendente |  |
| `Ctrl+T` | Abrir Configurações | `src/main.mjs:249`; `src/keys.mjs:40` | Abriu Configurações | Abriu Configurações | igual | Foco em `settings-search`; ID new-course no catálogo. |
| `Ctrl+Tab` | Próxima aba | `src/main.mjs:248` | De S9, abriu Livre | De S9, permaneceu em S9 | diferente | Reproduzido a partir do mesmo título inicial; não estabelece o comportamento em todas as posições. |
| `Ctrl+Shift+Tab` | Aba anterior | `src/main.mjs:248` | De S9, abriu S8 | De S9, abriu S8 | igual | Mesmo título inicial nos dois. |
| `Ctrl+1` | Selecionar aba na posição 1, se existir | `src/main.mjs:254`; `src/keys.mjs:48` | De S2, abriu S1 | De S2, abriu S1 | igual | Observado no tema escuro. |
| `Ctrl+2` | Selecionar aba na posição 2, se existir | `src/main.mjs:254`; `src/keys.mjs:48` | Abriu S2 | Abriu S2 | igual | Título da janela mudou para S2. |
| `Ctrl+3` | Selecionar aba na posição 3, se existir | `src/main.mjs:254`; `src/keys.mjs:48` | Abriu S3 | Abriu S3 | igual | Título da janela mudou para S3. |
| `Ctrl+4` | Selecionar aba na posição 4, se existir | `src/main.mjs:254`; `src/keys.mjs:48` | Abriu S4 | Abriu S4 | igual | Título da janela mudou para S4. |
| `Ctrl+5` | Selecionar aba na posição 5, se existir | `src/main.mjs:254`; `src/keys.mjs:48` | Abriu S5 | Abriu S5 | igual | Título da janela mudou para S5. |
| `Ctrl+6` | Selecionar aba na posição 6, se existir | `src/main.mjs:254`; `src/keys.mjs:48` | Abriu S6 | Abriu S6 | igual | Título da janela mudou para S6. |
| `Ctrl+7` | Selecionar aba na posição 7, se existir | `src/main.mjs:254`; `src/keys.mjs:48` | Abriu S7 | Abriu S7 | igual | Título da janela mudou para S7. |
| `Ctrl+8` | Selecionar aba na posição 8, se existir | `src/main.mjs:254`; `src/keys.mjs:48` | Abriu S8 | Abriu S8 | igual | Título da janela mudou para S8. |
| `Ctrl+9` | Selecionar aba na posição 9, se existir | `src/main.mjs:254`; `src/keys.mjs:48` | Abriu S9 | Abriu S9 | igual | Título da janela mudou para S9. |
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
| `Ctrl+S (nota do Caderno)` | Salvar edição | `src/notebook-notes.mjs:209–211` | Gravou a edição Markdown | Gravou a edição Markdown | igual | Conferido no arquivo sintético. |
| `Esc (nota do Caderno)` | Salvar e voltar à leitura | `src/notebook-notes.mjs:209–211` | Gravou a segunda edição | Gravou a segunda edição e voltou ao botão Editar | pendente | Salvamento provado nos dois; retorno à leitura não foi confirmado separadamente no Electron. |
| `Shift+F10` | Abrir personalização das ações fixadas com Anexar em foco | `src/chat/chat-attachments.mjs:360–362` | Abriu Fixar na caixa de mensagem | Abriu Fixar na caixa de mensagem | igual | Foco em `attach` antes do gesto. |
| `Tecla Menu` | Também abre personalização de Anexar | `src/chat/chat-attachments.mjs:360–362` | Abriu Fixar na caixa de mensagem | Abriu Fixar na caixa de mensagem | igual | Tecla Win32 `VK_APPS`; foco em `attach`. |
| `Alt sozinho` | Abrir menu da barra personalizada ou revelar barra nativa, conforme o modo | `src/title-bar.mjs:74–79,124–144`; `desk-menu.cjs:113–124` | Abriu o menu personalizado (itens Summa, Editar, Estudar, Visualizar e Ajuda). | Revelou o menu nativo (identificador Win32 não nulo e modo de menu ativo). | diferente | Mesmo acesso ao menu por Alt; superfície diferente. |
| `Alt+Shift / AltGr` | Não abrir o menu acionado por Alt sozinho | `src/title-bar.mjs:124–144` | Alt+Shift não abriu; AltGr pendente. | Alt+Shift não abriu; AltGr pendente. | pendente | Alt direito virtual abriu menu nos dois; não equivale a AltGr sem validar o layout. |
| `Alt+F4` | Fechamento pelo Windows, não abrir o menu de Alt | `src/title-bar.mjs:124–144` | Fechou a janela | Fechou a janela | igual | Atalho do SO; não é accelerator do app. |
| `Ctrl+Z` | Desfazer (Editar) | `desk-menu.cjs:87–95` | Desfez a colagem | Desfez a colagem | igual | Busca em Configurações voltou a vazio. |
| `Ctrl+Y` | Refazer (Editar) | `desk-menu.cjs:87–95` | Refez a colagem | Refez a colagem | igual | Texto sintético reapareceu. |
| `Ctrl+X` | Recortar (Editar) | `desk-menu.cjs:87–95` | Esvaziou o campo e deixou o texto no clipboard | Esvaziou o campo e deixou o texto no clipboard | igual | Depois de selecionar o texto. |
| `Ctrl+C` | Copiar (Editar) | `desk-menu.cjs:87–95` | Copiou o texto sem alterar o campo | Copiou o texto sem alterar o campo | igual | Substituiu o marcador prévio no clipboard. |
| `Ctrl+V` | Colar (Editar) | `desk-menu.cjs:87–95` | Colou o texto sintético | Colou o texto sintético | igual | Observado no campo de busca em Configurações. |
| `Ctrl+A` | Selecionar tudo (Editar) | `desk-menu.cjs:87–95` | Selecionou todo o texto | Selecionou todo o texto | igual | Cursor posto no fim antes do gesto; Ctrl+C subsequente copiou o texto inteiro. |
| `Ctrl+R` | Recarregar (Exibir) | `desk-menu.cjs:87–98` | Recarregou a Mesa | Recarregou a Mesa | igual | Configurações fechou; foco saiu do campo preenchido e voltou ao documento. |
| `F11` | Alternar tela cheia (Exibir) | `desk-menu.cjs:87–98` | Expandiu para 1600×1200 e restaurou com segundo F11. | Retângulo da janela não mudou. | diferente | Medição Win32, com a Mesa em foco e sem modal. |
| `Cmd+H / Cmd+Option+H / Cmd+M / Cmd+W` | Ocultar, ocultar outras, minimizar, fechar (menu macOS) | `desk-menu.cjs:80–99`; `src/keys.mjs:51–62` | N/A Windows | N/A Windows | igual | Inspeção de vínculos: o modelo Electron pode expor metadados Command para Ocultar, mas não são tecla Ctrl no Windows; o submenu Janela e os papéis Ocultar do porte são condicionais ao macOS (`src-tauri/src/menu.rs`). |
| `Cmd+Q / Cmd+Shift+Z / Ctrl+Cmd+F` | Sair, refazer, tela cheia (combinações macOS dos papéis nativos) | `desk-menu.cjs:87–98`; `src/keys.mjs:51–62` | N/A Windows | N/A Windows | igual | Sem vínculo Windows para os gestos Cmd de macOS. Sair sem accelerator Windows; equivalentes Ctrl+Y e F11 avaliados acima. |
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

## Método e limites da coleta

Janelas reais, com perfis separados criados por `scripts/isolamento-captura.mjs`, matérias e PDF sintéticos, teclado Win32 `SendInput` com verificação do processo em primeiro plano e leitura de foco, controles, clipboard ou geometria via UI Automation/Win32. Os resultados são funcionais; não há verificação visual por capturas. Nenhum item de `PARIDADE.md` foi alterado.

O WebView2 nem sempre retornou uma árvore UIA completa e as tentativas de leitura via Edge WebDriver e CDP não forneceram uma sessão utilizável. A checagem foi limitada aos sinais observáveis. Alt direito virtual sem confirmar o layout e a sequência de AltGr real não foi aceito como prova de AltGr.

Outros casos ainda sem prova pareada: Conferir na Mesa, no chat lateral e fora da janela (global desligado/ligado); Conferir GeoGebra; modelo padrão e favorito; inversão (classe do leitor mudou no Electron, sem sinal equivalente no porte) e zoom de PDF; envio, quebra de linha, fila e redirecionamento no composer e no chat lateral (incluindo Ctrl+Enter); Esc com Tutor ocupado; remapeamento com Shift/Alt, conflitos, limpeza/restauração, persistência e rótulo do accelerator nativo. Nas abas numeradas, a troca S1–S9 foi observada no tema escuro; a leitura do título no porte não foi estável para os primeiros dígitos na repetição em tema claro. As linhas contextuais do Batch B não foram atualizadas.
