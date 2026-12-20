# Tarefa 5 — atalhos no macOS: Summa 1.5.3 × porte Tauri

O relatório separa os pares observados com teclas reais, os bloqueios externos e os casos sem par confirmado. Nenhum item de paridade foi fechado.

- Referência: `FariaDev/summa`, tag `v1.5.3`, commit `4ff6c30692485c715875035b96467270b3e2a683`.
- Porte: `summa-nativo/fase-1`, commit `6384810d4ce092569d96d52cf860602cc15726dd`.
- A auditoria da primeira rodada registrou prova incompleta para Shift/Option. `PARIDADE.md:64–67` reabre B.9 pela semente anterior; `:1177–1179` registra os casos de Configurações, Guia e remapeamento, não uma matriz completa. `ESTADO.md:1292–1301` registra que a revisão anterior não cobriu a matriz em runtime. `DEVIN.md:155–185,672–695` exige perfis isolados, dados sintéticos e nenhuma escrita na referência.
- O primeiro quadro é o inventário estático; consulte a matriz de execução para ver os vereditos por contexto. Valores `igual`/`diferente` dependem de observar o mesmo gesto nos dois apps, não de ver código semelhante. ⌘ = Command; ⌥ = Option; ⇧ = Shift; ⌃ = Control. Fora do Mac, `Mod` do catálogo vira Ctrl; vários handlers DOM aceitam tanto Meta como Ctrl. Isso não muda o significado de ⌃⌘F ou ⌘Tab para o sistema.

## Atalhos de aplicação, menu e captura

O quadro abaixo é o inventário inicial. Os vereditos atualizados e os contextos que ainda faltam estão na matriz de execução.

| Atalho no macOS | Ação e contexto da 1.5.3 | Fonte na tag | macOS (Electron × Tauri) |
| --- | --- | --- | --- |
| ⌘K | Buscar ações; testar com o documento principal e com GeoGebra focado, quando só o menu recebe o gesto | `desk/desk-menu.cjs:12,97–98`; `desk/src/palette-boot.mjs:13–23`; `desk/src/command-palette.mjs:326–340`; `desk/src/main.mjs:772–774` | Pendente |
| ⌘, | Abrir Configurações | `desk/desk-menu.cjs:12,94`; `desk/src/main.mjs:243,529` | Pendente |
| ⌘/ | Abrir Guia | `desk/desk-menu.cjs:12,100`; `desk/src/main.mjs:244,378` | Pendente |
| ⌘⇧C | Conferir o app de escrita; testar menu, foco na Mesa, foco no chat lateral (bandeja própria) e captura global com outro app focado | `desk/desk-menu.cjs:12,72–79`; `desk/src/main.mjs:148,245`; `desk/src/sidechat/sidechat-attach.mjs:315–322`; `desk/conferir-global-shortcut.cjs:4–17,34–51`; `desk/main.cjs:403` | Pendente |
| ⌘⇧G | Conferir GeoGebra | `desk/desk-menu.cjs:12,79`; `desk/src/main.mjs:149,246` | Pendente |
| ⌘\ | Recolher/mostrar Tutor | `desk/desk-menu.cjs:12,79`; `desk/src/main.mjs:151,253` | Pendente |
| ⌘⇧E | Alternar Tutor em tela inteira (não é fullscreen da janela) | `desk/src/chat/chat-full.mjs:10,56–75` | Pendente |
| ⌘⇧M | Alternar modo mini do Tutor | `desk/src/mini-mode.mjs:182–190,209–214` | Pendente |
| ⌘⇧I | Inverter cores no PDF focado (ou primeiro leitor) | `desk/src/main.mjs:250` | Pendente |
| ⌘⇧D | Alternar densidade compacta; no seletor de modelos, alterna o modelo padrão da linha ativa | `desk/src/main.mjs:251`; `desk/src/model-picker-view.mjs:297–303` | Pendente |
| ⌘D | Favoritar/desfavoritar a linha ativa do seletor de modelos | `desk/src/model-picker-view.mjs:305–308`; `desk/src/model-picker.mjs:353–355` | Pendente |
| ⌘F | Buscar no chat se o foco está no chat; caso contrário, abrir busca do PDF | `desk/src/main.mjs:252` | Pendente |
| ⌘⇧F | Abrir busca geral de estudos | `desk/src/study/study-search-loader.mjs:40–44`; `desk/src/study/study-search.mjs:576–587` | Pendente |
| ⌘⇧N | Abrir Anotações do PDF | `desk/src/pdf/pdf-notes-loader.mjs:59–64`; `desk/src/pdf/pdf-notes.mjs:537–548` | Pendente |
| ⌘T | Abrir Configurações (fluxo documentado de nova matéria) | `desk/src/main.mjs:249`; `desk/src/keys.mjs:40` | Pendente |
| ⌘1, ⌘2, ⌘3, ⌘4, ⌘5, ⌘6, ⌘7, ⌘8, ⌘9 | Selecionar a enésima aba visível numerável; o código exclui Livre e Caderno. Diferente da descrição do README, ⌘1 não seleciona Livre pelo código da tag | `desk/src/main.mjs:254`; `desk/src/header-tabs.mjs:258–264`; texto em `desk/README.md:35` | Pendente |
| ⌘Tab, ⌘⇧Tab | Próxima/anterior aba visível; o seletor de apps do macOS pode tomar o gesto antes do app | `desk/src/main.mjs:247–248`; `desk/src/header-tabs.mjs:258–269` | Pendente |
| ⌘⌥←, ⌘⌥→ | Só aparecem em comentário como navegação de abas; o ramo de navegação com modificador exclui Option. Verificar como controle negativo sem inferir da ausência de handler qual ação nativa o SO fará | `desk/src/header-tabs.mjs:254–257`; `desk/src/main.mjs:247–258` | Pendente |
| ⌘=, ⌘+, ⌘− | Zoom do último PDF usado quando o handler encontra leitor; testar também sem leitor | `desk/src/main.mjs:218`; `desk/src/pdf/pdf-zoom.mjs:20–26,59–70`; `desk/src/keys.mjs:63–65` | Pendente |
| ⌘0 | Reservado pelo editor, mas não tratado pelo handler PDF; verificar efeito sobre o zoom da janela | `desk/src/pdf/pdf-zoom.mjs:20–26`; `desk/src/keys.mjs:66` | Pendente |
| ⌘/⌃ + roda | Zoom do leitor de PDF (gesto híbrido) | `desk/src/pdf/pdf.mjs:246`; `desk/README.md:46` | Pendente |
| ⌘S | Salvar edição de nota de Caderno; Esc sai do editor pelo caminho de salvamento | `desk/src/notebook-notes.mjs:209–212` | Pendente |
| Enter, ⇧Enter, ⌘Enter | Composer principal: enviar/enfileirar, inserir linha, interromper e enviar se o motor permite (senão enfileirar quando ocupado). No lateral Shift preserva linha, demais Enter enviam; não presumir steer no lateral | `desk/src/main.mjs:105–117`; `desk/src/composer/composer-enter.mjs:14–22`; `desk/src/queue/queue.mjs:333–346`; `desk/src/sidechat/sidechat.mjs:133–141` | Pendente |
| Esc | Fecha camada por prioridade (modal, paleta, menu, popover, seleção de citação, busca); sem camada, pode parar resposta ou cancelar conexão. O item de menu Parar **não** tem accelerator | `desk/src/main.mjs:208–241`; `desk/desk-menu.cjs:12,79` | Pendente |
| ⌘Z, ⌘⇧Z | Editar → Desfazer / Refazer | `desk/desk-menu.cjs:87–88,95` (papéis Electron) | Pendente |
| ⌘X, ⌘C, ⌘V, ⌘A | Editar → Recortar / Copiar / Colar / Selecionar tudo; testar separadamente ⌘V de imagem (anexa à bandeja, inclusive no lateral quando no campo dele) | `desk/desk-menu.cjs:87–88,95`; `desk/src/chat/chat-attachments.mjs:413–426`; `desk/src/sidechat/sidechat-attach.mjs:308–313` | Pendente |
| ⌘H, ⌘⌥H, ⌘Q | Summa → Ocultar / Ocultar Outros / Sair | `desk/desk-menu.cjs:87–94` (papéis Electron); reserva explícita em `desk/src/keys.mjs:53–56` | Pendente |
| ⌘M | Janela → Minimizar (submenu fornecido pelo Electron) | `desk/desk-menu.cjs:80–92,99` | Pendente |
| ⌘R, ⌃⌘F | Visualizar → Recarregar / Alternar tela cheia nativa | `desk/desk-menu.cjs:87–88,97–98` (papéis Electron) | Pendente |
| ⌘W | Controle: o papel `windowMenu` da versão Electron pinada não criou item Fechar; o menu Tauri instala `close_window`. Verificar se o gesto realmente fecha, não inferir só do item | `desk/desk-menu.cjs:92,99`; porte `summa-nativo/tauri/src-tauri/src/menu.rs:588–593` | Pendente |
| Alt sozinho | Revela/abre menu fora do macOS; Alt+Shift, AltGr ou Alt junto a outra tecla não acionam a versão customizada | `desk/title-bar-host.cjs:21–23`; `desk/src/title-bar.mjs:74–79,121–145`; `desk/desk-menu.cjs:118–123`; `desk/sidechat-window-host.cjs:115–121,196–199` | Não aplicável à barra nativa do Mac |

**Papéis sem accelerator na referência:** o submenu Janela forneceu Minimizar, Zoom, separador e Trazer Tudo para Frente no Electron 45.6.1, dos quais só Minimizar tinha accelerator; Mostrar Tudo, Sobre e Parar também não têm tecla por definição. A lista veio de `Menu.buildFromTemplate` no REPL Electron 45.6.1 em macOS, sem abrir Summa. O REPL mediu os defaults dos papéis, não a execução da tecla.

## Atalhos contextuais e navegação de controles

Inventário de contextos. Uma linha pode agrupar gestos simétricos, enviados separadamente na execução. Resultados não listados na matriz de execução seguem pendentes.

| Contexto e teclas | Ação | Fonte na 1.5.3 |
| --- | --- | --- |
| PDF — ←/→ | Página anterior/seguinte, fora de campos e separadores | `desk/src/main.mjs:256–258` |
| PDF — Enter / ⇧Enter na busca; Esc | Avançar/voltar ocorrência; fechar camada da busca | `desk/src/pdf/pdf.mjs:181–186,502–525`; `desk/src/main.mjs:235–236` |
| PDF — Enter / Esc no campo da página; Esc em seleção/material/mais | Ir à página / sair do campo; fechar popovers | `desk/src/pdf/pdf.mjs:110–117,221–236` |
| Separadores — ←/→ (chat e PDFs), ↑/↓ (calculadora e composer) | Redimensionar painéis/campo | `desk/src/main.mjs:168–170`; `desk/src/pdf/pdf.mjs:798`; `desk/src/composer/composer-resize.mjs:82–87` |
| Abas de matérias e Quadro — ←/→/Home/End | Mover foco às abas anterior/seguinte/primeira/última | `desk/src/main.mjs:256`; `desk/src/study/quadro/quadro-tabs.mjs:11–21,59` |
| Busca do Tutor — Enter/⇧Enter/↓/↑ | Próxima/anterior ocorrência | `desk/src/chat/chat-search-view.mjs:113–117` |
| Anexar — ⇧F10 ou ContextMenu; ↓ | Abre o menu de fixar ações; ↓ abre o menu de anexos | `desk/src/chat/chat-attachments.mjs:360–363` |
| Menus de anexos (principal/lateral) — ↑/↓/Home/End/Tab/Esc | Navegar, sair ou fechar/restaurar foco; no lateral, ↓ no botão abre | `desk/src/chat/chat-attachments.mjs:368–392`; `desk/src/sidechat/sidechat-attach.mjs:293–306` |
| Recorte de imagem — setas / ⇧+setas / Enter / Esc | Mover / redimensionar / aceitar / cancelar só o recorte | `desk/src/chat/image-tools.mjs:161–173` |
| Prévia de imagem — + ou = / − / 0 | Aumentar / diminuir / ajustar imagem | `desk/src/chat/image-zoom.mjs:110–116` |
| Paleta — ↑/↓/Enter/Tab/Esc | Navegar, executar, manter Tab na paleta, fechar | `desk/src/command-palette.mjs:262–266,326–333` |
| Sugestões de menções e comandos `/` — ↑/↓/Tab/Enter/Esc | Navegar, completar/escolher ou fechar; Shift e demais modificadores não são intercambiáveis | `desk/src/composer/mentions.mjs:190–202`; `desk/src/composer/slash.mjs:254–283` |
| Fila — Enter/Espaço e Enter/Esc na edição | Editar item; salvar ou cancelar edição | `desk/src/queue/queue.mjs:125–140` |
| Seletores de modelo, sessão e material — ↓ no gatilho (modelo/material), ↑/↓/Enter na busca; Home/End e Esc no material; Espaço/Enter/↑/↓ também abrem material | Abrir/navegar/escolher/fechar conforme controle | `desk/src/model-picker-surface.mjs:95–102,172–178,204–210`; `desk/src/model-picker-view.mjs:285–308`; `desk/src/tutor/session-switcher.mjs:113–125`; `desk/src/material-picker-ui.mjs:324–374` |
| Menus internos (navegação superior, Tutor, lateral, Livre) — Enter/Espaço (gatilho da navegação), ↑/↓/Home/End conforme menu, Tab/⇧Tab e Esc | Abrir, mover foco, sair e fechar; Tab e reverso seguem a regra da borda na navegação superior | `desk/src/nav-menus.mjs:59–74`; `desk/src/nav.mjs:261–263`; `desk/src/tutor/tutor-header.mjs:361–391`; `desk/src/sidechat/sidechat.mjs:144–150,191–220`; `desk/src/study/free-study.mjs:307–333` |
| Leitor de Livros — + ou = / − / 0; ↓/Espaço/PageDown; Esc | Zoom, revelar conteúdo e fechar menu/sumário/marcas | `desk/src/livros/leitor.mjs:438–463` |
| Livros — Enter no exercício, notas e tutor; ⇧Enter em notas/tutor; Esc no pop do tutor | Conferir, enviar/salvar, quebra de linha e fechar | `desk/src/livros/exercicio-view.mjs:79`; `desk/src/livros/marcas-view.mjs:104`; `desk/src/livros/tutor-view.mjs:160–168` |
| Plano — Enter/Backspace | Inserir tarefa após a atual / apagar tarefa vazia | `desk/src/study/study-plan-view.mjs:452–465` |
| Estatísticas, Configurações e grupos de opções — setas; Home/End onde delegados a `effortKeyTarget` e nas abas | Navegar e/ou escolher a opção. Enter salva em campos de Configurações (não no campo Buscar); Enter da busca do Guia também não envia | `desk/src/study/study-stats.mjs:285–298`; `desk/src/settings/settings.mjs:244–249,273–290`; `desk/src/main.mjs:608–617`; `desk/src/guide.mjs:217–219`; `desk/src/effort-strip.mjs:189–205`; `desk/src/settings/density.mjs:49–61`; `desk/src/settings/layout-readers-count.mjs:54–61`; `desk/src/accent-picker.mjs:35–40,55–61`; `desk/src/material-models-ui.mjs:88–98`; `desk/src/setup/setup-options.mjs:49–56` |
| Primeira abertura — Enter (nome e etapa final); setas/PageUp/PageDown/Home/End durante passeio | Avançar/criar e navegar; outra tecla não modificadora para a execução automática | `desk/src/setup/first-run.mjs:339–342,375–387` |
| Livre, chat lateral e provedores — Enter em campos específicos | Salvar nome do chat/PDF, promover matéria, enviar resposta livre do lateral ou confirmar campo de provedor | `desk/src/study/free-study.mjs:367–391`; `desk/src/sidechat/sidechat.mjs:156`; `desk/src/study/free-models.mjs:163–168,256–261`; `desk/src/opencode-providers.mjs:451–466` |
| Roteiro do Quadro — ←/→/Home/End no transporte, Enter no campo | Passo anterior/seguinte, primeiro/último e confirmar digitação | `desk/src/quadro/kit-roteiro/transporte.mjs:178–195` |
| Atividade em tela cheia, calculadora flutuante, detalhe de contexto, backup e tooltip — Esc | Sair da tela cheia, fechar ou cancelar a camada específica | `desk/src/activity-card-dom.mjs:268–275`; `desk/activity-page-script.cjs:166–171`; `desk/src/calc-float.mjs:47–53`; `desk/src/context-dock.mjs:452–458`; `desk/src/backup-panel.mjs:717–723`; `desk/src/tooltip.mjs:238–240` |
| Rolagem do chat — setas, PageUp/PageDown, Home/End e Espaço quando a conversa tem foco | Marca rolagem manual para não seguir automaticamente as mensagens | `desk/src/chat/chat-scroll-view.mjs:75,100–105`; `desk/src/sidechat/sidechat-scroll.mjs:11,94–97` |

### Teclas delegadas e casos de conflito

- O editor de atalhos usa `desk/src/keys.mjs:25–49` (catálogo), `:52–77` (reservas e teclas aceitas) e `:634–643` (Esc cancela a gravação). O preload captura antes do renderer, suprime o padrão antigo e redispara o padrão da ação: `desk/preload.cjs:204–315,597–608`. Option e Shift podem integrar um **remapeamento**, não uma lista finita de defaults; testar o mesmo remap sintético nas duas versões, incluindo tecla com `code` estável que produza outro `key` com Option, persistência, conflito e restauração. O grupo `Mod+Plus/=/−/0` no editor é uma reserva; não prova que o menu real cria esses itens.
- Em `desk/src/composer/composer-field-element.mjs:8–18,60–66`, a Mesa instala o `standardKeymap` (sem Enter) e `historyKeymap` do CodeMirror 6.11.2. No macOS, o conjunto herdado inclui setas para movimento e com Shift para seleção; ⌥←/→ por palavras, ⌘←/→ por linha, ⌘↑/↓ por documento, ⌃↑/↓ por página (cada um com variante Shift), PageUp/PageDown, Home/End e ⌘Home/End (também com Shift), ⌘A, Backspace/⇧Backspace/Delete, ⌥Backspace/Delete por palavras, ⌘Backspace/Delete até o limite da linha. Histórico: ⌘Z, ⌘⇧Z, ⌘U, ⌘⇧U. O conjunto Emacs do macOS acrescenta ⌃B/F/P/N/A/E (e com Shift para selecionar), ⌃D/H/K, ⌃⌥H, ⌃O/T/V. Fontes da dependência pinada: `@codemirror/commands/dist/index.js:569–575,1695–1709,1743–1769`. Não incluir `defaultKeymap`, que não é instalado. Testar com o campo do tutor focado, especialmente conflitos entre edição e atalhos da Mesa.
- O app não define `accesskey`, `aria-keyshortcuts` ou `before-input-event` próprios na tag; exemplos de teste, protótipos em `docs/design/`, teclas internas de páginas de terceiros e navegação/browser genérica não são novos atalhos do Summa. `desk/index.html:504–530` mostra o subconjunto do Guia, e `desk/src/platform-key-text.mjs:6–10` troca glifos em outros sistemas.

## Onde comparar no porte

- Renderer vendorizado em `summa-nativo/tauri/casca-real/src/`; os handlers de renderer ficam nos mesmos caminhos relativos do inventário. `npm run verify:fidelidade` verifica a cópia vendorizada; não é um teste de teclas.
- Remapeamento e zoom residual de janela: `summa-nativo/tauri/casca-real/atalhos-shim.mjs:91–145,203–257`, ligado em `casca-real/shim-boot.mjs:3595–3635`. O mapa do menu cruza a ponte `casca_menu_atualizar` em `casca-real/shim-boot.mjs:488–611`.
- Menus/accelerators: `summa-nativo/tauri/src-tauri/src/menu.rs:467–625`; redistribuição de eventos `:629–677` e ouvintes em `casca-real/shim-boot.mjs:6946–6988`. Alt fora de macOS: `src-tauri/src/menu.rs:117–119,142–200,294–347`; testar fora deste recorte.
- Global Conferir: `summa-nativo/tauri/src-tauri/src/conferir.rs:773–913` e registro Carbon em `src-tauri/src/conferir/mundo.rs:525–576`. Na referência, `DESK_TEST` simula o registro (`desk/main.cjs:403`), então essa modalidade não prova a tecla global.
- Insumos de verificação já no porte: `scripts/capturar-153-b9.mjs`, `scripts/provar-tauri-b9.mjs`, `scripts/clicar-menu-ax.swift`, `scripts/clicar-item-menu-real.swift`, `tests/casca-b9.test.mjs`, `tests/casca-b11-menus-conferir.test.mjs`. Os precedentes de setup e automação AX estão em `origin/devin/base-fase2-macos:devin/relatorios/base-fase2-macos.md`; usar código/estado sintético, registrar foco e distinguir tecla enviada, papel nativo e resultado observado.

## Preparação das duas instalações no macOS

- **Porte:** `npm ci` e `npm run tauri build -- --debug --bundles app` em `summa-nativo/tauri`. O build terminou com 52 avisos de compilação e produziu o executável `src-tauri/target/debug/bundle/macos/Summa.app/Contents/MacOS/summa-nativo-tauri` (relativo a esse diretório). A abertura chegou à janela nativa e registrou `primeira_pintura` e `primeira_pagina_pdf`, sem falha de runtime no log.
- **Referência:** `git archive v1.5.3` extraído fora do repositório de origem, com dependências copiadas para `desk/node_modules`. O binário `desk/node_modules/electron/dist/Electron.app/Contents/MacOS/Electron` (45.6.1) abriu o `desk/` extraído. Sem `DESK_TEST`, chegou à janela nativa e registrou `summa:first-paint` e `summa:pdf-page-rendered` no curso sintético `Estudo (B.9)`, sem falha de runtime no log.
- As duas aberturas passaram por `scripts/isolamento-captura.mjs`, com perfis independentes e PDF sintético. Os processos de verificação foram encerrados depois da abertura; para os testes da tecla global, executar um app por vez. As marcas confirmam abertura e renderização, não a paridade dos atalhos.

## Execução da matriz macOS

Eventos de teclado foram enviados ao macOS via `CGEvent` no tap HID, com verificação do PID em primeiro plano antes de cada atalho. As observações abaixo usam a árvore de acessibilidade (AX) e a geometria da janela antes e depois do evento. O perfil da referência era sintético e estava sem `DESK_TEST`. Nenhum veredito foi atribuído sem a observação correspondente no porte.

| Atalho | Contexto | Electron v1.5.3 | Tauri | Veredito |
| --- | --- | --- | --- | --- |
| ⌘K | Mesa, documento principal | Abriu a paleta «Buscar ações da Summa». | Abriu a mesma paleta. | igual |
| ⌘, | Mesa | Abriu o painel Configurações, com campo Buscar. | Abriu o mesmo painel. | igual |
| ⌘/ | Mesa | Abriu o Guia da Summa, com campo Buscar no guia. | Abriu o mesmo guia. | igual |
| ⌘⇧G | Mesa sem GeoGebra aberto | A chamada `ggb-shot` retornou «openFirst»; nenhuma captura. | Registrou aviso de indisponibilidade da captura do applet; nenhuma captura. | diferente — o diagnóstico registrado é diferente; com GeoGebra focado, o teste está bloqueado pelo HTTP 404 abaixo. |
| ⌘\ | Mesa, Tutor visível | Recolheu o Tutor; o segundo toque o restaurou. | Recolheu o Tutor; leitores voltaram a ocupar o espaço. | igual |
| ⌘⇧E | Mesa, Tutor visível | O leitor saiu da árvore AX ao alternar para Tutor em tela inteira. | O leitor também saiu da árvore AX. | igual |
| ⌘⇧M | Mesa | A janela passou de 1100×700 para 360×480 e mostrou «Voltar à Mesa». | A mesma transição de tamanho, com «Voltar à Mesa». | igual |
| ⌘F | Mesa com PDF, fora do composer | Abriu o campo de busca «Buscar em Enunciado». | Abriu o mesmo campo. | igual |
| ⌘⇧F | Mesa | Abriu o painel «Buscar nos estudos». | Abriu o mesmo painel. | igual |
| ⌘⇧N | Mesa, com PDF | Abriu «Anotações do material», com grupo Nova anotação. | Abriu o mesmo painel. | igual |
| ⌘T | Mesa | Abriu Configurações, com campo Buscar. | Abriu o mesmo painel. | igual |
| Esc | Campo Buscar das Configurações | Fechou Configurações e retornou à Mesa. | O painel e o campo permaneceram abertos; foi necessário clicar Cancelar para continuar. | diferente — o Esc não fechou o painel no porte. |
| Esc | Campo Buscar no Guia | Fechou o Guia e retornou à Mesa. | O campo e o painel permaneceram no foco após Esc; o botão Fechar o guia fechou o painel. | diferente — o Esc não fechou o Guia no porte. |
| ⌘1–⌘9 | Nove matérias visíveis, janela de 1550 px | Cada tecla foi enviada separadamente e selecionou a matéria de mesmo número, de Estudo (B.9) a Estudo 9. | As nove teclas selecionaram as mesmas matérias. | igual |
| ⌘1 | Controle negativo, Livre | Com Livre ativo, foi para a primeira matéria; não selecionou Livre. | Saiu de Livre e selecionou a primeira matéria. | igual |
| ⌘Tab | Mesa | O macOS mudou o app em primeiro plano; nenhuma aba mudou. | O macOS também mudou o app em primeiro plano; nenhuma aba mudou. | igual — o seletor de apps do macOS interceptou a tecla nos dois. |
| ⌘⇧Tab | Mesa | O macOS mudou o app em primeiro plano; nenhuma aba mudou. | O macOS também mudou o app em primeiro plano; nenhuma aba mudou. | igual — o seletor de apps do macOS interceptou a tecla nos dois. |
| ⌘⌥← | Controle negativo, matéria com PDF na página 1 | Nenhuma mudança de aba; PDF permaneceu na página 1. | Nenhuma mudança de aba; PDF permaneceu na página 1. | igual |
| ⌘⌥→ | Controle negativo, matéria com PDF na página 1 | Nenhuma mudança de aba; PDF mudou da página 1 para 2. | Nenhuma mudança de aba; PDF também mudou para a página 2. | igual |
| ⌥ sozinho | Mesa | Não abriu menu customizado nem mudou a matéria/página. | Não abriu menu customizado nem mudou a matéria/página. | igual |
| ⌘⇧I | PDF focado | A inversão passou de desligada para ligada no primeiro leitor, com mudança nos pixels; o segundo leitor não inverteu. | Mesmo resultado nos dois leitores. | igual |
| ⌘⇧D | Mesa, fora do seletor de modelo | A posição vertical do campo do Tutor mudou de 557 para 551 px; o PDF não mudou. | Mesma mudança na geometria do campo, sem alteração no PDF. | igual |
| ⌘= / ⌘+ / ⌘− | PDF focado | Zoom registrado em sequência: 100% → 120% → 140% → 120%, com mudança nos pixels. | Mesmos valores, com mudança nos pixels. | igual |
| ⌘0 | PDF focado, zoom do leitor em 120% | Zoom do leitor permaneceu em 120%, sem alteração nos pixels amostrados. | Mesmo resultado. | igual — o teste não verifica o reset partindo de zoom nativo da janela diferente de 100%. |
| ⌘ + roda / ⌃ + roda | Cursor sobre o PDF | ⌘ + roda passou de 120% a 100%; ⌃ + roda passou de 100% a 80%. | Mesmos valores registrados para cada gesto. | igual |
| ← / → | PDF, fora de campo | A seta direita avançou da pág. 1 para 2; a esquerda retornou à pág. 1. | Mesmas transições registradas no título e no controle de página. | igual |
| ⌘⌥H | Mesa com segunda janela sintética visível | A outra aplicação passou de visível a oculta; Summa continuou em primeiro plano. | Mesmo resultado; o processo da outra aplicação continuou vivo. | igual |
| ⌘H | Mesa | Electron ficou oculto e Finder assumiu primeiro plano. | Tauri ficou oculto e Finder assumiu primeiro plano. | igual |
| ⌘M | Mesa | A janela deixou de estar na lista de janelas visíveis; o PID permaneceu vivo. | A janela também sumiu da lista de janelas visíveis, com `AXMinimized=true`; o PID permaneceu vivo. | igual |
| ⌘W | Janela restaurada e visível | A janela da Mesa continuou visível e o processo permaneceu vivo. | A janela fechou e o processo encerrou. | diferente — só o porte fechou a janela. |
| ⌘Q | Mesa | Processo encerrou após a tecla. | Depois da tecla, o PID já não estava vivo e a lista AX tinha zero janelas. | igual |
| ⌘⇧C | Global, janela de escrita sintética em primeiro plano, sem `DESK_TEST` | Registro nativo confirmado (`registered: true`); Electron assumiu o primeiro plano e o DOM mostrou um anexo e «Captura de SyntheticWriting anexada — escreva e envie.» | Tauri assumiu o primeiro plano; o log registrou o retorno da captura nativa e a mesma confirmação de anexo. | igual |
| ⌘R | Mesa | A árvore de leitores foi reconstruída com o PDF ainda na página 2. | A árvore dos leitores foi reconstruída e o log registrou nova `primeira_pintura`. | igual |
| ⌃⌘F | Mesa | A janela não mudou de geometria após o gesto. | A janela também não mudou de geometria; AX informou `AXFullScreen=false`. | igual — a tela cheia não foi observada com essa combinação na sessão. |
| ⌘⌥I | Mesa, controle de DevTools | Nenhuma janela de DevTools apareceu na árvore AX. | Nenhuma janela de Web Inspector apareceu na árvore AX. | igual — nenhum inspetor abriu pelo gesto testado. |
| ⌘⌥J | Mesa, controle de console de DevTools | Nenhuma janela de console apareceu na árvore AX. | Nenhuma janela de console apareceu na árvore AX. | igual — nenhum console abriu pelo gesto testado. |
| ⌘⇧R | Mesa, controle de recarga forçada | Nenhuma reconstrução de leitores foi observada na sonda. | Nenhuma reconstrução de leitores nem nova primeira pintura nessa sonda. | igual — nenhum efeito de recarga confirmado para essa variante. |
| ↑ / ↓ | Paleta sem texto, partindo de «Abrir PDF no leitor em foco» | ↓ seguido de Enter abriu Conferir (foco em «Escolher outro programa…»); ↓ e ↑ seguidos de Enter abriram o diálogo nativo de PDF. | As mesmas sequências abriram Conferir e o diálogo de PDF, respectivamente; o foco AX ficou no campo enquanto a paleta estava aberta. | igual — mesmas ações selecionadas, embora a opção ativa não seja exposta da mesma forma na árvore AX. |
| Tab | Paleta | O foco permaneceu na paleta. | O foco permaneceu na paleta. | igual |
| Enter | Paleta, após buscar por «config» | Executou Configurações. | Executou Configurações. | igual |
| Esc | Paleta | Fechou a paleta e devolveu foco ao Tutor. | Fechou a paleta e devolveu foco ao Tutor. | igual |
| ⌘A / ⌘C / ⌘X / ⌘V | Composer, texto sintético | ⌘A selecionou os 16 caracteres. ⌘C manteve a seleção; ⌘X deixou o campo vazio e ⌘V restaurou o texto. | Mesma sequência de seleção, corte e colagem do texto. | igual |
| ⌘Z / ⌘⇧Z | Composer, após colagem | Desfazer esvaziou o campo e refazer restaurou o texto. | Mesma sequência de alterações no campo. | igual |
| ⌘F | Composer do Tutor | Focou «Buscar na sessão». | Focou «Buscar na sessão». | igual |
| ⇧Enter | Composer, texto sintético | Inseriu quebra de linha antes da última palavra; não enviou. | Inseriu quebra de linha no mesmo ponto; não enviou. | igual |
| Enter / ⌘Enter | Composer principal, texto curto | O rascunho saiu do campo nos dois gestos. | O rascunho saiu do campo nos dois gestos. | igual — somente o efeito no rascunho; fila em sessão ocupada e steer continuam pendentes. |
| Esc | PDF, campo do número de página | Saiu do campo numérico sem mudar a página. | Saiu do campo sem mudar a página. | igual |
| Enter | PDF, campo do número de página | Confirmou o valor 3 digitado, mudou da página 2 para 3 e saiu do campo. | Mesma transição 2 → 3, com saída do campo. | igual |
| Enter / ⇧Enter | PDF, busca por termo presente nas páginas 1 e 2 | Enter manteve a página 1 nessa sequência; ⇧Enter foi para a página 2. Ambos mantiveram foco na busca. | Mesmas transições no título da janela e no controle de página. | igual |
| Esc | PDF, campo de busca aberto | Fechou a busca mantendo a página 2. | Fechou a busca mantendo a página 2. | igual |
| ← / → e ⇧← / ⇧→ | CodeMirror do Tutor, meio da segunda linha | Moveu uma posição; Shift selecionou um caractere (« » ou «d»). | Mesmos movimentos relativos e mesmos caracteres selecionados. | igual |
| ↑ / ↓ | CodeMirror do Tutor, rascunho com três linhas | Moveu da segunda linha para a mesma coluna da primeira/terceira linha. | Moveu entre as mesmas linhas e colunas; o offset AX conta as quebras de linha de outro modo. | igual |
| Home / End e ⇧Home / ⇧End | CodeMirror do Tutor, meio da segunda linha | Foi ao começo/fim da linha; as variantes Shift selecionaram «gamma » / «delta». | Mesmos limites e mesmos trechos selecionados. | igual |
| ⌥← / ⌥→ e ⇧⌥← / ⇧⌥→ | CodeMirror do Tutor, entre palavras | Foi ao limite da palavra à esquerda/direita, selecionando «gamma » / «delta» com Shift. | Mesmos limites e trechos selecionados. | igual |
| ⌘← / ⌘→ e ⇧⌘← / ⇧⌘→ | CodeMirror do Tutor, meio da linha | Foi ao começo/fim da linha; com Shift selecionou «gamma » / «delta». | Mesmos limites e trechos selecionados. | igual |
| ⇧↑ / ⇧↓ | CodeMirror do Tutor | Estendeu a seleção à primeira/terceira linha. O texto da seleção AX omitiu a quebra entre linhas. | Estendeu às mesmas linhas e colunas; o texto da seleção AX incluiu a quebra. | igual — mesma seleção visual inferida pelos limites; a representação AX da quebra é diferente. |
| PageUp / PageDown e ⇧PageUp / ⇧PageDown | CodeMirror do Tutor, rascunho de três linhas | Foi ao início/fim do rascunho; com Shift, estendeu a seleção até o limite correspondente. | Mesmos limites; a representação AX inclui quebras que o Electron omite do trecho selecionado. | igual |
| ⌘↑ / ⌘↓ / ⌘Home / ⌘End, com e sem ⇧ | CodeMirror do Tutor | Início/fim do rascunho; com Shift, seleção até o limite correspondente. | Mesmos destinos e extensões de seleção, descontada a representação AX das quebras. | igual |
| ⌃↑ / ⌃↓, com e sem ⇧ | CodeMirror do Tutor, rascunho curto | Início/fim do rascunho; com Shift, seleção até o destino. | Mesmos destinos e extensões de seleção. | igual |
| ⌃B / ⌃F / ⌃⇧B | CodeMirror do Tutor | Moveu um caractere para trás/frente; com ⌃⇧B selecionou um espaço. | Mesmos movimentos relativos e mesma seleção. | igual |
| ⌃⇧F | CodeMirror do Tutor | Abriu a busca geral de estudos em vez de estender a seleção do editor. | Também abriu a busca geral de estudos. | igual — o atalho da Mesa tomou precedência nos dois. |
| ↓ / Home / Esc | Menu Anexar, com «Imagem ou PDF» focado | ↓ focou «Foto do celular»; Home manteve o primeiro item; Esc fechou o menu e devolveu foco a Anexar. | Mesmas transições de foco nos três gestos. | igual |
| Tab | Menu Anexar, com «Imagem ou PDF» focado | O menu fechou e o foco foi para o campo de expressão. | O menu fechou e o foco AX passou à área web, não ao campo de expressão. | diferente — mesmo fechamento, destino do foco diferente. |
| ⇧F10 | Botão Anexar focado | Abriu «Fixar na caixa de mensagem» e focou o primeiro item. | Mesmo menu, com a mesma opção focada. | igual |
| ← / Home | Primeira aba de matéria focada | Mudou a seleção e o foco para Livre. | Mesma mudança em ambas as teclas. | igual |
| Enter | Plano, campo da primeira tarefa vazio e focado | O painel passou de um a dois campos «Tarefa»; o segundo apareceu abaixo do primeiro. | Mesma mudança na árvore AX. | igual |
| Backspace | Plano, segundo campo de tarefa vazio e focado | Removeu a tarefa vazia; o painel voltou de dois campos a um, que recebeu o foco. | Mesma mudança de dois campos para um, com retorno do foco. | igual |
| ⌘S | Caderno → Notas, edição Markdown de nota sintética | Gravou o texto acrescentado no arquivo, voltou à leitura e focou «Editar». | Gravou no arquivo, voltou à leitura e focou o mesmo botão. | igual |
| Esc | Caderno → Notas, nova edição da mesma nota | Gravou a segunda alteração no arquivo, saiu do editor e focou «Editar». | Gravou a segunda alteração, saiu do editor e focou o mesmo botão. | igual |
| ⌘V | Tutor principal, PNG sintético na área de transferência | A bandeja ganhou «Abrir prévia: Anexo: image.png». | Ganhou o mesmo anexo. | igual |
| ← / → / ↑ / ↓ | Área do recorte de imagem focada | Moveu a moldura nos quatro sentidos (por exemplo, → deslocou x de 304 para 317 px). | Mesmos sentidos e deslocamento horizontal; arredondamento de até 1 px nas dimensões AX. | igual |
| ⇧← / ⇧→ / ⇧↑ / ⇧↓ | Área do recorte de imagem focada | Alterou largura com as setas horizontais e altura com as verticais, sem deslocar a origem. | Mesmas alterações; dimensões AX arredondadas em até 1 px. | igual |
| Esc | Recorte de imagem ativo | Removeu a área de recorte e focou «Recortar a imagem»; a prévia permaneceu aberta, com o mesmo quadro. | Mesmo cancelamento, foco e prévia aberta. | igual |
| Enter | Recorte de imagem ativo, após aumentar a largura | Aplicou o recorte: a área de recorte sumiu, o botão voltou ao foco e a geometria da prévia mudou. | Mesmas alterações de foco e geometria. | igual |
| = / + / − / 0 | Prévia de imagem aberta | = mudou de ajuste para 200%; + manteve 200% nessa sequência; − voltou ao ajuste e 0 o manteve. | Mesma sequência dos níveis expostos na árvore AX. | igual |
| = / + / − / 0 | Livros, leitor de livro sintético | Indicador de zoom: 100% → 125% → 150% → 125% → 100%. | Mesma sequência de níveis. | igual |
| ↓ / Espaço / PageDown | Livros, leitura ativa no primeiro passo, com um perfil novo por tecla | Cada tecla avançou e gravou o passo 2 da página 1. | Cada tecla gravou o mesmo avanço. | igual |
| Esc | Livros, Sumário aberto | Fechou o sumário e devolveu foco a «Sumário». | Mesmo fechamento e foco. | igual |
| Esc | Livros, menu Marcas aberto | Fechou o menu e devolveu foco a «Marcas». | Mesmo fechamento e foco. | igual |
| Esc | Livros, Mais opções aberto | Fechou as opções e devolveu foco a «Mais opções do livro». | Mesmo fechamento e foco. | igual |
| ⇧Enter | Livros, campo da nota de um trecho | Acrescentou uma quebra de linha sem fechar o editor. | Mesma quebra de linha e editor aberto. | igual |
| Enter | Livros, nota de trecho preenchida | Gravou a nota de duas linhas, fechou o editor e devolveu o foco ao controle de marca da página. | Mesmo texto gravado, fechamento e foco. | igual |
| ⇧Enter | Livros, campo «Pergunte…» do tutor com contexto do livro | Acrescentou uma quebra de linha, mantendo o texto e o contexto no composer. | Mesmo texto com quebra e contexto preservado. | igual |
| Enter | Livros, campo «Pergunte…» do tutor com texto e contexto do livro | Esvaziou o campo, retirou o contexto do rascunho e manteve o foco no composer. | Mesmas alterações no composer. | igual — não avalia a resposta do tutor. |
| Esc | Livros, popover de contexto do tutor aberto em «p. 1 · passo 1» | O popover e a imagem «Recorte» sumiram; o chip «p. 1 · passo 1» ficou focado. | Mesmo fechamento e destino de foco. | igual |
| Enter | Livros, resposta sintética «12» no exercício 1.2 | Limpou o campo, desativou «Conferir» e gravou a tentativa. | O campo manteve «12», «Conferir» continuou ativo e não houve tentativa gravada. | diferente — resultado da conferência após Enter. |
| ⇧Enter | Composer do chat lateral, com rascunho sintético | Inseriu quebra de linha e manteve o texto no campo. | Mesma quebra, mesmo foco. | igual |
| Enter / ⌘Enter | Composer do chat lateral, com rascunho sintético | Cada gesto esvaziou o campo mantendo o foco nele. | Mesmo comportamento do campo; não foi testada interrupção de resposta no lateral. | igual |
| ⌘V | Composer do chat lateral, PNG sintético | Criou a prévia do anexo na bandeja lateral. | Criou a mesma prévia na bandeja lateral. | igual |
| ↓ / ↑ / Home / End | Anexar do chat lateral | ↓ no gatilho abriu o menu em «Imagem»; ↑ e End, a partir de «Imagem», focaram «Conferir Xournal++»; Home manteve «Imagem». | Mesmas opções e destinos do foco. | igual |
| Tab | Menu Anexar do chat lateral aberto em «Imagem» | Fechou o menu e focou «Redimensionar o tutor». | Fechou o menu e retornou à área web, sem focar o separador. | diferente — destino do foco no fechamento. |
| Esc | Menu Anexar do chat lateral aberto em «Imagem» | Fechou o menu e restaurou o foco em «Anexar». | Mesmo fechamento e foco. | igual |
| ↓ / Home | Gatilho «Mais opções» do chat lateral | Abriu o menu e focou a primeira opção, de contexto. | Mesma abertura e foco. | igual |
| ↑ / End | Gatilho «Mais opções» do chat lateral | Abriu o menu e focou a última opção, de destacar o chat. | Mesma abertura e foco. | igual |
| Esc | Menu «Mais opções» do chat lateral aberto | Fechou o menu e devolveu o foco ao gatilho. | Mesmo fechamento e foco. | igual |
| Tab | Menu «Mais opções» do chat lateral aberto na primeira opção | Fechou o menu e focou o botão de fechar o chat lateral. | Mesmo fechamento e foco. | igual |
| Enter | Seletor de sessões, com a sessão atual como única opção | Confirmou a sessão, fechou a lista e devolveu o foco ao título. | Mesmo fechamento e foco. | igual |
| ↓ / ↑ | Seletor de sessões aberto, com duas sessões sintéticas | A opção ativa mudou para a segunda sessão e voltou à primeira. | Mesma mudança da opção ativa; o AX reportou a busca como foco e a seleção na linha da sessão. | igual |
| Esc | Seletor de sessões aberto | Fechou a lista e devolveu foco ao título. | Mesmo fechamento e foco. | igual |
| ↓ | Gatilho do seletor de modelos | Abriu o seletor na primeira opção. | Abriu o seletor, com o foco AX na busca. | igual — mesma abertura; opção inicial não comparada por esse gesto. |
| ↓, depois Enter | Busca de modelos, começando em Big Pickle | Avançou para DeepSeek V4.1 Flash Free; Enter selecionou esse modelo. | Enter selecionou o mesmo modelo após ↓; o AX manteve o foco na busca. | igual |
| ↑, depois Enter | Busca de modelos, partindo da primeira opção após selecionar DeepSeek V4.1 Flash Free | Foi à última opção (GPT 5.5); Enter abriu a etapa com o botão «Voltar». | Após ↑ e Enter, abriu a etapa com o botão «Voltar». | igual — mesma transição; rótulo da opção ativa não confirmado no AX do porte. |
| ↓ / ↑ / End, cada um seguido de Enter | Busca de material, partindo do PDF sintético, com duas opções | Cada tecla moveu para «Abrir PDF…»; Enter abriu o diálogo de arquivo. | Enter abriu o diálogo após cada tecla; o AX manteve o foco na busca até a confirmação. | igual |
| Home, depois Enter | Busca de material, partindo de «Abrir PDF…» | Voltou ao PDF sintético; Enter o confirmou e devolveu o foco ao gatilho. | Confirmou o mesmo PDF e devolveu o foco ao gatilho após Home e Enter. | igual |
| Espaço / Enter / ↑ / ↓ | Seletor de material fechado, foco em «Documento de Enunciado» | Cada tecla abriu a lista com o PDF sintético como opção inicial. | Cada tecla abriu a mesma lista; o AX apontou para a busca, não para a opção ativa. | igual — mesma abertura; a representação AX difere. |
| Esc | Seletor de material aberto | Fechou a lista e devolveu foco a «Documento de Enunciado». | Mesmo fechamento e foco. | igual |
| Enter | Busca do seletor de material, filtrada para o PDF sintético | Confirmou o PDF da lista e retornou ao gatilho. | Mesmo fechamento e foco, com o mesmo PDF no seletor. | igual |
| ⌘D | Seletor de modelos, Big Pickle ativo | Marcou Big Pickle como favorito, sem trocar o modelo da sessão. | Marcou o mesmo favorito, sem trocar o modelo da sessão. | igual |
| ⌘⇧D | Seletor de modelos, Big Pickle ativo e já favoritado | Salvou Big Pickle como modelo padrão; na amostra AX imediata, ainda não mostrava a marca «Padrão». | Salvou o mesmo modelo padrão; a marca já aparecia na amostra AX imediata. | igual — mesmo padrão persistido; a indicação AX imediata não coincidiu. |
| Enter | Seletor de modelos, Big Pickle ativo | Selecionou Big Pickle e manteve a lista aberta. | Selecionou o mesmo modelo e manteve a lista aberta. | igual |
| Esc | Seletor de modelos aberto | Fechou a lista e devolveu o foco ao indicador de modelo. | Mesmo fechamento e foco. | igual |
| Esc | Remapeamento, gravação de Modo mini ativa | Cancelou a gravação sem trocar ⌘⇧M nem fechar o editor. | Mesmo cancelamento e atalho preservado. | igual |
| ⌘K | Remapeamento, tentativa de atribuir à ação Modo mini | Não concluiu a gravação e não abriu a paleta. | Também manteve a gravação ativa, sem abrir a paleta. | igual |
| ⌃⌥⇧M | Remapeamento, gravação de Modo mini ativa | Encerrou a gravação e exibiu ⌃⌥⇧M como atalho atual. | Mesma alteração exibida no editor. | igual |
| Esc | Remapeamento, editor aberto sem gravação ativa | Fechou o editor. | Também fechou o editor. | igual |
| ⌃⌥⇧M | Modo mini remapeado, foco no composer | Encolheu a janela de 1100×700 para 360×480. | Mesma transição para a janela mini. | igual |
| ⌘⇧M | Modo mini já ativo, após remapeamento para ⌃⌥⇧M | O atalho antigo não desativou o modo mini. | Também permaneceu em modo mini. | igual |
| ⌃⌥⇧M | Modo mini remapeado, após reiniciar com o perfil sintético preservado | Abriu o modo mini; repetir a tecla restaurou a janela. | Mesmas duas transições após reiniciar. | igual |
| ⌘⇧M | Modo mini depois de restaurar os padrões por teclado | Voltou a abrir o modo mini; «Restaurar padrões» havia ficado desativado. | Voltou a abrir o modo mini, com o mesmo estado do botão. | igual |
| Enter / Espaço | Botão de edição do item sintético na fila | As duas teclas abriram a edição e focaram o campo com o texto do item. | Mesmo resultado para as duas teclas. | igual |
| Enter | Fila, campo de edição com texto alterado | Salvou «segundo item sintetico», fechou a edição e voltou ao composer. | Mesmo texto persistido e mesmo destino de foco. | igual |
| Esc | Fila, campo de edição com nova alteração não confirmada | Fechou a edição, voltou ao composer e preservou «segundo item sintetico» em disco. | Mesmo descarte da edição, foco e texto persistido. | igual |
| Enter | Buscar das Configurações, com consulta digitada | Manteve o campo focado e a consulta, sem confirmar o painel. | Mesmo resultado. | igual |
| Tab / ⇧Tab | Buscar das Configurações, com consulta digitada | Tab avançou até a aba Matérias; ⇧Tab voltou à busca. | Mesma ordem de foco. | igual |
| Esc | Buscar das Configurações, com consulta digitada e selecionada | Limpou a consulta e manteve o painel e o foco na busca. | Mesmo resultado. | igual — com consulta; os casos de campo vazio estão separados. |
| ⌃⇧P / ⌃N | CodeMirror do Tutor | ⌃⇧P estendeu a seleção à linha de cima; ⌃N moveu à linha de baixo. | Mesmos destinos e seleção, descontada a representação AX da quebra. | igual |
| ⌃⇧N | CodeMirror do Tutor | Abriu «Anotações do material» e transferiu o foco ao editor da anotação. | Abriu o mesmo painel e focou o editor da anotação. | igual — a ação da Mesa tomou precedência sobre a seleção do CodeMirror nos dois. |
| ⌃A / ⌃E | CodeMirror do Tutor, meio da segunda linha | Foi ao início e ao fim da linha, respectivamente. | Mesmos destinos. | igual |
| ⌃⇧A / ⌃⇧E | CodeMirror do Tutor, meio da segunda linha | ⌃⇧A selecionou «gamma »; ⌃⇧E não alterou a seleção ou o cursor. | Mesma seleção de seis caracteres com ⌃⇧A e nenhuma mudança com ⌃⇧E. | igual |
| Backspace / ⇧Backspace / Delete | CodeMirror do Tutor, cursor antes de «delta» | Backspace e ⇧Backspace removeram o espaço anterior; Delete removeu o «d». | Mesmas alterações de texto e posição relativa do cursor. | igual |
| ⌥Backspace / ⌥Delete | CodeMirror do Tutor, cursor antes de «delta» | ⌥Backspace removeu «gamma »; ⌥Delete removeu «delta». | Mesmos trechos removidos. | igual |
| ⌘Backspace / ⌘Delete | CodeMirror do Tutor, cursor antes de «delta» | Apagou até o começo/fim da linha, respectivamente. | Mesmos trechos removidos. | igual |
| ⌘U / ⌘⇧U | CodeMirror do Tutor, seleção de um caractere | ⌘U desfez a seleção; ⌘⇧U a restaurou. Nenhuma alteração no texto. | Mesma sequência. | igual |
| ⌃D / ⌃H / ⌃K / ⌃⌥H | CodeMirror do Tutor, cursor antes de «delta» | Apagou o «d» seguinte, o espaço anterior, o restante da linha e a palavra anterior, respectivamente. | Mesmos trechos removidos. | igual |
| ⌃O / ⌃T / ⌃V | CodeMirror do Tutor, cursor antes de «delta» | Inseriu quebra sem avançar o cursor; trocou o espaço com o «d» seguinte; foi ao fim do rascunho curto. | Mesmas alterações ou destinos, respectivamente. | igual |
| ← / → / ↑ / ↓ | Passeio da primeira abertura | → e ↓ avançaram um quadro; ← e ↑ voltaram um quadro. | Mesma sequência de títulos do passeio. | igual |
| PageUp / PageDown | Passeio da primeira abertura | PageDown avançou de «Abra o material» para «Resolva do seu jeito»; PageUp voltou. | Mesmas transições. | igual |
| Home / End | Passeio da primeira abertura, a partir do primeiro quadro | Home manteve «Abra o material»; End foi para «Onde está o quê». | Mesmos quadros. | igual |
| Enter | Primeira abertura, campo Nome da matéria preenchido | Avançou para a etapa de escolher a pasta. | Avançou para a mesma etapa. | igual |
| ← / → | Roteiro «Busca linear» do Quadro, linha do tempo focada | Moveu de 1 para 2 com → e de 2 para 1 com ←. | Mesmas mudanças nos dois sentidos. | igual |
| Home | Mesmo roteiro, último passo | Voltou do passo 2 ao 1. | Mesma mudança até o primeiro passo. | igual |
| End | Mesmo roteiro, primeiro passo | Foi do passo 1 ao 2. | Mesma mudança até o último passo. | igual |
| Enter | Campo «alvo» do roteiro, alterado de 5 para 4 | Manteve 4 no campo depois do Enter. | Manteve 4 no campo depois do Enter, com 4 também no estado da peça. | igual — só o valor visível foi comparado nos dois apps. |
| ← / → / Home / End | Barra de abas do Quadro, com uma única peça | Cada tecla manteve «Busca linear» selecionada e focada. | Mesma aba mantida nas quatro teclas. | igual — controle com uma aba; não demonstra troca entre duas peças. |

### Bloqueios externos — GeoGebra

| Atalho | Contexto | Electron v1.5.3 | Tauri | Veredito |
| --- | --- | --- | --- | --- |
| ⌘K | GeoGebra focado | Não executado: pacote 5.4.932.1 fixado na referência retorna HTTP 404. | Sem par com o GeoGebra fixado. | bloqueado — HTTP 404 externo |
| ⌘⇧G | GeoGebra focado | Não executado: mesmo pacote fixado retorna HTTP 404. | Sem par com o GeoGebra fixado. | bloqueado — HTTP 404 externo |

O pacote do GeoGebra não foi substituído.

### Casos sem par confirmado

Estes casos não entram na contagem da matriz e não são bloqueios externos:

- **Quadro:** a guarda da sonda passou a esperar a configuração ativa de «Estudo (B.1)» e sua aba selecionada. A atividade «Busca linear» abriu pelo host do Quadro na aba Livre do porte; o botão do card não apareceu na sonda. Falta exercitar a navegação entre duas peças.
- **Remapeamento:** nas duas versões, Espaço desativou «Restaurar padrões» após o remapeamento. O AX do Electron reportou outro elemento focado imediatamente antes da tecla nessa rodada, portanto essa tentativa não confirma o mesmo foco inicial.
- **Chat lateral:** anexos, rascunho e abertura/fechamento de «Mais opções» pareados acima; faltam navegação dentro de «Mais opções», Enter de resposta livre, rolagem manual e interrupção durante resposta.
- **Primeira abertura:** a letra A manteve o quadro nos dois no instante da sonda, mas não se mediu a pausa do avanço automático. O Enter de criação não foi exercitado com a etapa final pronta.
- **Demais casos:** ainda falta terminar os menus internos, sugestões de comandos/menções, opções e campos de configurações/Livre/provedores, camadas específicas de Esc, rolagem do chat e as variantes do CodeMirror que não aparecem na matriz.
