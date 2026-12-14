# Varredura funcional — Summa 1.5.3 × porte Tauri

Varredura funcional do porte Tauri (`summa-nativo/tauri`, commit `c091139`) contra a Summa Electron da tag `v1.5.3`, feita no Linux, no macOS e no Windows da nuvem. Nos três sistemas os dois apps rodaram com a mesma semente sintética, perfis isolados por `tauri/scripts/isolamento-captura.mjs` e o OpenCode fake. Nenhum dado real foi usado e nenhum código do app foi alterado por esta varredura. As evidências (PNGs, logs, runtimes) ficaram nas máquinas de cada rodada, nos caminhos citados em cada seção; não estão neste repositório.

Fora do recorte: o item A (migração de dados da 1.5.3), que tem PR próprio. Este relatório só registra: as correções dos bugs confirmados vão em PRs pequenos, um por bug.

## Resumo entre sistemas

Legenda: **sim** = reproduzido nesse sistema; **não** = exercitado e não ocorreu; **—** = não exercitado ou não relatado nessa rodada.

### Bugs da camada nativa e dos comandos `casca_*` / shim

| # | Achado | Linux | macOS | Windows | Local provável |
| --- | --- | --- | --- | --- | --- |
| 1 | Restaurar um backup mostra o assistente “Dê um nome à matéria”; a 1.5.3 fica na matéria. Reabrir o porte volta à matéria; sem perda de dados constatada. | sim | sim | — (backup não exercitado) | `casca-real/backup-shim.mjs` (`casca_copia_aplicar`) → `recarregarAposRestaurar` em `casca-real/shim-boot.mjs` devolve só `{courses,state}`; `aplicarRestauracao` passa isso a `loadCourse`/`syncFirstRun` |
| 2 | Notas Markdown da matéria: o porte lista, lê e grava em `dir_casca()/Notas` e ignora `<matéria>/Notas`; a nota da matéria fica invisível. No Windows a criação de nota nova falha com `note.error.badPath` e aparecem duas notas semeadas. Distinto do erro de argumento `rel` (já corrigido). | sim (destino diferente) | sim | sim | `src-tauri/src/estudo.rs`: `casca_curso_notas_listar`, `listar_notas`, `caminho_nota`; `casca-real/estudo-shim.mjs` descarta `courseId` |
| 3 | Um clique no botão de menu da barra de título (`#app-menu-button`) chama `desk.titleBarMenu` duas vezes e aborta o processo: `muda-0.22.2 … menu.rs:642:14: RefCell already borrowed`. | sim (3/3) | — | — | `title-bar.mjs` → `config-metodos.mjs` (`titleBarMenu`) → `casca_barra_menu` / `popup_menu_at` em `src-tauri/src/barra_titulo.rs` |
| 4 | Remover anotação: a 1.5.3 pede confirmação (Cancelar/OK). O porte remove sem confirmação visível (macOS, com “Desfazer”) ou registra `dialog.message not allowed` e não atualiza a lista (Linux). | sim | sim | — | `casca-real/src/pdf/pdf-notes.mjs` (`removeItem` usa `defaultView.confirm`); permissão do diálogo Tauri; `studyNotesSave` em `casca-real/estudo-shim.mjs` |
| 5 | No boot, o PDF da matéria ativa não abre: `SUMMA_CASCA_ERRO PDF não abriu: Escolha um PDF pela biblioteca ou pelo seletor`. No Windows `courseLibrary()` devolve `courseId: "curso-b1"` e biblioteca vazia; o leitor fica com 0 páginas até abertura explícita. | — | sim (candidato) | sim | `casca-real/shim-boot.mjs`: `bibliotecaDoCurso`, `cursoAtualB7`, `entregarBibliotecaDoCurso` |
| 6 | Pergunta aceita pelo tutor não entra nas estatísticas (`prompts` 2 → 3 na 1.5.3; 0 → 0 no porte). | — | sim | — | `casca-real/apoio-shim.mjs`: ramo de aceite em `prompt`; compare o hook `accepted` em `desk/src/study-data/services.cjs` |
| 7 | Seis comandos chamam `/usr/bin/open` sem condição e falham no Windows com `os error 3` (revelar pasta da matéria e das notas, Obsidian, log, links externos, abrir pasta). `casca_curso_pasta_abrir` ainda abre `runtime` em vez da pasta da matéria. | — | — | sim | `src-tauri/src/estudo.rs:826,857,893`, `desklog.rs:108`, `janela.rs:908,1215` |
| 8 | Ponte Ambitus não sobe no Windows: `/dev/urandom indisponível … (os error 3)`. `mesa.rs` e `pacote.rs` caem num fallback fraco de relógio+PID. | — (Unix tem `/dev/urandom`) | — (Unix tem `/dev/urandom`) | sim | `src-tauri/src/ambitus.rs:100-108`, `mesa.rs:89`, `pacote.rs:45` |
| 9 | MCP `mesa` não registra no Windows: `casca_mesa_registro … sem node no PATH`. `encontrar_node` divide o `PATH` por `:` e procura `node` sem `.exe`. | — | — | sim | `src-tauri/src/mesa.rs:100-112` (`std::env::split_paths`) |
| 10 | `getConfig().platform` é sempre `"darwin"`; a 1.5.3 devolve `"win32"` no Windows. O valor está fixo no shim, então vale também para o Linux. | — (fixo no código) | correto por acaso | sim | `casca-real/shim-boot.mjs:543,585,3331,3507` |
| 11 | Com a janela em foco, `desk.notify` devolve `true` no Windows (notificação não suprimida); a 1.5.3 devolve `false`. No Linux o porte suprime em foco. | não | — | sim | `src-tauri/src/notificacao.rs`: `janela_em_foco` (verificar o caminho do Windows) |

### A confirmar (resultado diverge entre sistemas ou causa não isolada)

| Achado | Linux | macOS | Windows | Observação |
| --- | --- | --- | --- | --- |
| Tema escuro não volta após fechar e reabrir | não (voltou) | não (voltou) | sim | No Windows o tema foi gravado com `desk.save` e o boot pode ter recebido `?tema=claro` do lançador; pela UI persistiu no Linux e no macOS. |
| Livro, revisão e estatísticas semeados num runtime limpo | — | explicado | sim | No macOS a opção do fake ativa as sementes de prova do porte; confirmar se o Windows rodou com o mesmo modo antes de tratar como bug. |
| ~54 erros `IPC custom protocol failed … Failed to fetch` no console do WebView2 | não | não | sim | O Tauri recai em `postMessage` e a função segue; erro de console a explicar (CSP ou protocolo `ipc.localhost`). |
| Prévia de PDF pedida ao tutor não abriu no porte | sim | — | — | Resposta textual do fake chegou; subfluxo não isolado. |
| `opencodeStatus.authFile.display` com separador misto (`…\opencode/auth.json`) | — | — | sim | Exibição apenas. |
| Biblioteca agrupada por caminho absoluto no porte; nomes diretos na 1.5.3 | — | sim | — | Seleção manual passou. |

### Só registrar (visual, dono thread no `ESTADO.md`, limite do fake ou do ambiente)

| Achado | Onde | Por que só registro |
| --- | --- | --- |
| Barra de título (cantos, cor no tema escuro), contorno de foco, steppers do backup | Linux, macOS | Visual; barra de título tem fatia própria (dono thread). |
| Densidade da Aparência, mensagens e provedores de Pastas, seção Matérias da paleta, spinner do “p.”, CAIXA de layout | todos | Dono thread no `ESTADO.md` (marcos G1–G4). |
| Ordem Restaurar/Cancelar no diálogo de backup | macOS | P2-13 já descrito no `ESTADO.md`. |
| Conversa fake não volta após reiniciar o porte | Linux, macOS | O fake guarda o histórico em memória; não prova perda com o OpenCode real. |
| Matéria retirada não entra em `hiddenCourses` no porte | Linux, macOS | Redescoberta da matéria não exercitada; impacto não medido. |
| Notificações recusadas pelo macOS no porte (sem banner na 1.5.3 também) | macOS | Autorização/identidade do bundle local; não é regressão demonstrada. |
| Captura de janela do Conferir “não disponível” no Windows | Windows | Mensagens de captura já registradas com dono thread (G4). |
| Método inexistente (`desk.createCourse`) resolve `undefined` pelo stub do porte; a 1.5.3 lança `TypeError` | Windows | Contrato do proxy da casca. |
| `STUB` para eventos de fundo sem produtor (instalação OpenCode, material do tutor, progresso de livros) | Linux | Limites declarados da casca. |
| Avisos AT-SPI e GTK accel (porte); D-Bus/GPU, `Indexing all PDF objects`, CSP insegura (1.5.3) | Linux, macOS | Ambiente/runtime; sem perda de função. |

### Lacunas de cobertura

- Backup e restauração e a importação de livro não foram exercitados no Windows: os seletores nativos não são automatizáveis pelo CDP usado lá.
- Exclusão de nota, livro e arquivo PDF não existe pela UI em nenhum dos dois apps; a exclusão foi feita fora do app.
- Persistência da construção do GeoGebra e de mudanças no plano após reabrir não foi verificada; o clique em notificação não foi exercitado.

## Linux

KDE/Plasma 5, X11, WebKitGTK 2.50.4; referência Electron da tag `v1.5.3`, porte debug no commit `c091139`. Perfis separados com `tauri/scripts/isolamento-captura.mjs`, mesma semente inicial sintética (`Materia Sintetica Varredura`, nota Markdown e `Sweep Zebra.pdf`) e OpenCode fake local. Os fluxos deixam os estados diferentes após as interações: as capturas não são pares travados para medir CSS. Caminhos de evidência relativos a `/home/ubuntu/shared_files/sweep-linux/`; `{fiel,porte}` indica um arquivo em cada lado.

| Função | Resultado, falha ou limite | Classificação | Evidência |
| --- | --- | --- | --- |
| Matéria | Criei `Ciclo Zebra`, abri, renomeei para `Ciclo Zebra Editada`, salvei e removi pelas Configurações nos dois apps. A matéria saiu da configuração ativa; as pastas permaneceram. A referência também guardou a entrada em `hiddenCourses`. | Ciclo de cadastro exercitado; remoção não destrutiva | `{fiel,porte}-claro/materia-ciclo-aberta.png`, `{fiel,porte}-claro/materia-ciclo-editada.png`, `{fiel,porte}-claro/materia-ciclo-removida.png`, `{fiel,porte}-claro/runtime/config.json` |
| Nota Markdown / editor | O fake sugeriu `Nota Zebra Criada` nos dois apps; cliquei em Guardar, abri pelo Caderno, editei e salvei. O Markdown revisado foi lido no disco. A criação pela UI foi verificada separadamente da rodada `Ciclo Zebra.md`, que usou arquivo previamente colocado no runtime do porte. A retirada desse arquivo da listagem foi exercitada removendo-o do disco: não encontrei botão de exclusão de nota no Caderno. | Criação, abertura, edição e gravação verificadas; exclusão interna não exercitada | `{fiel,porte}-note2/nota-proposta.png`, `{fiel,porte}-note2/nota-criada.png`, `{fiel,porte}-note2/nota-editada.png`, `{fiel,porte}-claro/nota-ciclo-removida.png` |
| Pasta da nota criada | A mesma ação Guardar gravou em `<matéria>/Notas` no Electron e em `<runtime>/Notas` no porte. Ambos reabriram a nota pelo Caderno. O comando nativo de notas opera sob `dir_casca()/Notas` em `src-tauri/src/estudo.rs`; o erro histórico de tipo no argumento `rel` não ocorreu em leitura/edição neste commit. | Diferença funcional de destino da camada `casca_*` | `fiel-note2/runtime/sweep-materia/Notas/Nota Zebra Criada.md`, `porte-note2/runtime/Notas/Nota Zebra Criada.md`, `porte-claro/app.log:1723–1724` |
| Livro | Importei o PDF sintético, confirmei as seções sugeridas, abri o leitor, marquei página e alterei o estado de leitura. Reabri em ambos na página 2 de 3 com 125%. Não validei edição de metadados nem encontrei uma ação de excluir livro; a remoção disponível é de marca. | Importação, leitura, marcas e persistência exercitadas; exclusão do livro não exercitada | `{fiel,porte}-claro/livro.png`, `{fiel,porte}-claro/livro-marca.png`, `{fiel,porte}-claro/livro-ciclo-editado.png`, `{fiel,porte}-claro/livro-ciclo-reaberto.png` |
| PDF: criar, editar e salvar | Em Livre → Mais opções da sessão → Montar PDF, escrevi e revisei o Markdown de `Ciclo PDF Zebra`, salvei e abri no leitor nos dois apps. A extração de texto dos dois PDFs confirmou o trecho revisado. No Electron, também editei e salvei uma prévia vinda do tutor. O pedido equivalente no porte teve resposta textual do fake, mas não abriu prévia nesta rodada; não isolei a causa desse subfluxo. Não encontrei exclusão de PDF pela UI nem editei os bytes de PDF existente. | Geração e edição da fonte exercitadas; exclusão e edição de PDF já gerado não exercitadas; prévia via tutor no porte inconclusiva | `{fiel,porte}-pdf-generate/pdf-livre-edicao.png`, `{fiel,porte}-pdf-generate/pdf-livre-resultado.png`, `{fiel,porte}-pdf-generate/pdf-geracao-resultado.png` |
| PDF: seletor nativo | No perfil Tauri dedicado, acionei Abrir PDF uma vez, selecionei apenas `Sweep Zebra.pdf` no único diálogo e o PDF apareceu no leitor. O log registra `abrir_pdf via=dialogo-nativo` e o caminho selecionado. A tentativa anterior com diálogos sobrepostos não foi reproduzida nessa condição. | Seletor único confirmado; nenhum bug de abertura isolado | `porte-single-picker/picker.png`, `porte-single-picker/pdf-aberto.png`, `porte-single-picker/app.log` |
| Leitor de PDF | Busca e zoom exercitados nos dois apps. Salvei o deslocamento de numeração impressa 10 e, após fechar/reabrir, a busca por 12 levou à página física 2 nos dois; no Tauri a consulta retornou `{offset:10}`. | Leitura e persistência verificadas | `{fiel,porte}-claro/pdf-busca.png`, `fiel-claro/pdf-busca-zoom.png`, `porte-claro/pdf-zoom.png`, `fiel-claro/pdf-reaberto.png`, `fiel-claro/pdf-pagina-impressa-12.png`, `porte-single-picker/pdf-reaberto.png`, `porte-single-picker/pdf-pagina-impressa-12.png`, `porte-single-picker/runtime/rotulos-pagina.json` |
| Anotação | Criei, reabri pela lista, editei e salvei `Anotacao Zebra Editada` nos dois apps. No Electron confirmei a remoção. No porte a tentativa registrou `studyNotesSave` com `mode:"remove"` seguido de `dialog.message not allowed` e a lista não refletiu a remoção naquele momento. Uma leitura posterior após reiniciar retornou apenas o item semeado, portanto não atribuí ao erro falha confirmada de gravação da remoção no disco. | Erro confirmado na integração do diálogo Tauri; ciclo de remoção pela UI não confirmado no porte | `{fiel,porte}-claro/anotacao.png`, `fiel-claro/anotacao-remover-confirmar.png`, `fiel-claro/anotacao-removida.png`, `porte-claro/app.log:1049,1272,1490–1491` |
| Tutor: mensagem manual | “Quanto vale 2 + 2? Zebra.” chegou ao fake e recebeu resposta nos dois apps. Para a referência, foquei `#prompt`, inseri texto com `document.execCommand("insertText", …)` e cliquei em Enviar. O `pi-connect: tutor.error.cancelled` anterior consta no log, mas não bloqueou esse envio. | Confirmado com fake; aviso anterior sem nexo demonstrado | `fiel-claro/tutor-manual.png`, `porte-claro/tutor.png`, `fiel-claro/runtime/fake-serve.jsonl`, `fiel-claro/app.log:27–31` |
| GeoGebra | O gráfico carregou e construí uma reta nos dois apps. A captura CDP do Electron não mostrou o conteúdo incorporado; a captura X11 mostrou. A persistência da construção não foi verificada após reabrir. | Interação confirmada; persistência não verificada | `fiel-claro/geogebra-desktop.png`, `porte-claro/geogebra-funcao.png` |
| Plano / estatísticas | Abri os dois diálogos nos dois apps e exercitei uma tarefa no plano. Li a estatística na UI, sem conferir o cálculo contra contagem independente. | Exercitado; sem auditoria de contagem | `{fiel,porte}-claro/plano.png`, `{fiel,porte}-claro/estatisticas.png` |
| Configurações / Pastas | Exercitei Leitores, seletores de arquivo/pasta e salvamento de alterações de matéria e tema. Não percorri todos os provedores de Pastas nem todas as opções. No backup, o porte rejeitou digitação direta com “Escolha a pasta pelo botão da Summa”; a seleção via diálogo funcionou. Não comparei a digitação direta no Electron. | Cobertura parcial; restrição de seleção, não bug confirmado | `{fiel,porte}-claro/pdf-impressa.png`, `fiel-chooser.png`, `porte-file-home.png`, `porte-claro/backup.png`, `porte-claro/app.log:1053` |
| Backup | Nos dois apps escolhi pasta sintética, executei o backup, conferi a prévia e confirmei a restauração. No perfil limpo de cada lado, o Electron restaurou 13 arquivos e o porte 17; não comparei os manifestos arquivo a arquivo. A UI indicou cópia do estado anterior. | Fluxo exercitado nos dois apps | `{fiel,porte}-clean-restore/backup-ok.png`, `{fiel,porte}-clean-restore/previa.png`, `{fiel,porte}-clean-restore/restaurar-confirmar.png` |
| Restauração: assistente indevido | Com a mesma semente em perfis limpos: Configurações → Backup → Restaurar → Ver versões → Conferir → Restaurar e confirmar. O Electron ficou na mesa; o Tauri mostrou “Restaurado: 17 arquivos” e “Dê um nome à matéria”. A instrumentação do evento `desk-workspace` no Tauri viu apenas `{courses,state}`, sem lista utilizável de matérias, embora `state.courseId` fosse `sweep-materia`; no Electron viu o payload completo, com a matéria `kind:"course"`. Em `casca-real/backup-shim.mjs`, `casca_copia_aplicar` termina antes de `recarregarAposRestaurar`; essa função em `shim-boot.mjs` devolve a lista do estado em memória. `aplicarRestauracao` (`src/main.mjs`) passa esse payload a `loadCourse` e `syncFirstRun`; `hasCourses` (`src/setup/first-run.mjs`) trata a lista ausente como vazia. O arquivo restaurado ainda tinha a matéria ativa e a mesa voltou após nova abertura. | Bug funcional da recarga de estado no shim JS, que aciona o onboarding; não há evidência de perda de dados ou falha de cópia no Rust | `restore-dispatch-evidence.log`, `{fiel,porte}-clean-restore/restore-result.png`, `porte-clean-restore/runtime/estado.json` |
| Paleta / atalhos | `Ctrl+K` abriu a paleta nos dois apps; `Esc` fechou e usei a paleta também para abrir Backup. O catálogo exibiu 20 ações nos dois apps; não executei cada combinação. | Paleta, atalho de abertura/fechamento e catálogo exercitados | `{fiel,porte}-claro/paleta.png`, `{fiel,porte}-claro/catalogo-atalhos.png` |
| Notificações | Acionei com a janela em foco e fora de foco. No Tauri o log registrou supressão em foco e houve chamada D-Bus `org.freedesktop.Notifications.Notify` fora de foco. O Electron retornou `false` no ensaio e não capturei entrega no D-Bus; não reduzi esse resultado a foco, suporte ou falha do host. Não exercitei clique no aviso. | Entrega confirmada no porte; entrega na referência inconclusiva | `porte-claro/app.log:1498–1503`, `notificacoes-dbus.log` |
| Tema escuro | Ativei nos dois apps e conferi que o tema voltou após reabrir; não comparei cada tela em modo escuro. | Aplicação e persistência verificadas | `{fiel,porte}-claro/tema-escuro.png`, `{fiel,porte}-claro/apos-reabrir.png` |
| Fechar e reabrir | Reiniciei com os mesmos perfis. Conferi tema, matéria sintética ativa, PDF reaberto e, nas rodadas específicas, posição/zoom do livro e numeração impressa. A resposta manual permaneceu visível no Electron; no perfil Tauri reiniciado, não estava visível a resposta específica procurada (a resposta em uso inicial está registrada separadamente). Não fiz inventário completo de todos os estados após o restart. | Persistência parcial verificada; persistência da conversa específica no porte não comprovada | `{fiel,porte}-claro/apos-reabrir.png`, `{fiel,porte}-claro/livro-ciclo-reaberto.png`, `fiel-claro/pdf-reaberto.png`, `porte-single-picker/pdf-reaberto.png` |
| Menu da barra de título | Em três perfis isolados, parti da mesa carregada e cliquei **uma única vez** no botão de menu no canto superior esquerdo (`#app-menu-button`), sem Alt ou segundo clique. Em 3/3, o log mostrou duas chamadas `desk.titleBarMenu "12,35.5"` e o processo abortou com `muda-0.22.2/src/items/menu.rs:642:14: RefCell already borrowed`. O caminho é `title-bar.mjs` → `titleBarMenu` (`config-metodos.mjs`) → `casca_barra_menu` / `popup_menu_at` (`src-tauri/src/barra_titulo.rs`) → menu GTK. Um clique basta; não foi demonstrado que uma única invocação nativa basta nem por que houve duplicação. | Aborto nativo/`casca_*` reproduzido, distinto da aparência da barra | `porte-menu-1/app.log:181–185`, `porte-menu-2/app.log:176–180`, `porte-menu-3/app.log:176–180` |
| Eventos de fundo | A casca logou `STUB` para `server.connected` fora de B.3 e para ouvintes sem produtor de progresso de instalação OpenCode, material do tutor e progresso de livros. Mensagem fake e importação local funcionaram; progresso/instalação real não validados. | Limites declarados da casca | `porte-claro/app.log:1070–1072,1176,1248,1288` |
| Barra de título / foco | A referência tem controles arredondados; o porte tem controles retos integrados à faixa. O contorno de foco também difere em Leitores. | Visual; registro somente | `fiel-claro/geogebra-desktop.png`, `porte-claro/geogebra-funcao.png`, `{fiel,porte}-claro/pdf-impressa.png` |
| Aparência, Pastas, paleta, editor, estatísticas e tutor | Densidade padrão invertida, mensagens/provedores de Pastas, seção Matérias ausente na paleta, spinner do campo “p.” e diferenças de layout constam do `ESTADO.md`. Não revalidei cada divergência individualmente nessa rodada. | Dono thread; registro somente | `ESTADO.md` (ao lado deste relatório), marcos G1–G4 |
| Diagnósticos de plataforma | Electron: tentativas iniciais sem X11, erros D-Bus/GPU na inicialização e `Warning: Indexing all PDF objects` no PDF sintético. Tauri: `AT-SPI: Error retrieving accessibility bus address` e GTK `no accelerator (…) installed in accel group`. Ambas as janelas abriram na sessão KDE. Não vinculei os avisos a uma perda de função. | Alertas de ambiente/runtime | `fiel-claro/app.log`, `fiel-claro/console.log`, `porte-claro/app.log:14–30,178` |

Migração de dados está fora deste recorte. Nenhuma edição no código do app nesta rodada. Os auxiliares da varredura (`run.mjs`, `control.mjs` e `paired.sh`) ficaram fora do repositório, junto das evidências.

## macOS

**Escopo.** macOS 26.6.2 (25G83), arm64; Summa Electron do tag `v1.5.3` contra o bundle Tauri release de `c09113956eee31f647f46563e66975350cbfbcce`. Janelas de 1100 × 700 pontos, pt-BR. O lançador `launch.mjs` usa `isolamento-captura.mjs`, com HOME, perfil, temporários e runtime separados. Matéria-base “Curso Sintético Varredura”, PDF e Markdown gerados localmente; tutor OpenCode fake nos dois. A opção de fake no porte também ativa sementes próprias de prova (livro, plano, notas/revisões); esses itens adicionais **não** são diferenças do perfil normal, e a prova não é um par visual de estado idêntico.

**Evidência local:** `/Users/devin/.devin-files/summa-macos/` (prefixos `electron-` e `tauri-` para PNGs; `electron.stdout.log`, `tauri.stdout.log`, `*.reopen.log`, `tauri.notify.log`). Build: `/Users/devin/.devin-files/summa-tauri-build-macos.log`; `npx tauri build --bundles app` terminou com `Finished 1 bundle`.

| Função | Resultado observado e evidência (PNG) |
| --- | --- |
| Matéria | Criada/aberta, renomeada, salva e retirada da lista nos dois; a pasta sintética não foi apagada por esse fluxo. O cadastro ativo voltou à matéria-base; Electron anotou a removida em `hiddenCourses`, Tauri não. Não foi testado se isso muda a redescoberta da matéria. `*-29-course-new`, `*-36-course-open`, `*-37-course-renamed`, `*-39-remove-saved`. |
| Nota Markdown/editor | Criação e exclusão do arquivo sintético `Sonda Markdown macOS.md` fora do app (não há controles correspondentes no Caderno em nenhum dos dois). O Electron leu a cópia na pasta da matéria; o Tauri só listou a mesma semente ao colocá-la em `runtime/Notas`. Depois disso, leitura, edição, salvar, reabrir e atualização da lista após exclusão passaram nos dois. `*-86-note-catalog` a `*-88-note-save`, `*-92-markdown-reopen`, `*-93-markdown-removed`. |
| PDF e anotação | PDFs sintéticos abertos; busca por `termoBuscavelZebra`, zoom e salto impressa 2 → física 2 nos dois. Anotação criada, editada, salva, removida e persistida em rodada de controle (novo registro presente e primeiro registro apagado), com diferença de confirmação abaixo. Não há controles de edição ou exclusão do **arquivo** PDF no leitor de nenhum dos dois; as operações de leitura e anotação não alteram o arquivo fonte. `*-16-search-results`, `*-17-zoom`, `electron-83-printed-nav`, `tauri-72-printed-nav`, `electron-21-edited`, `tauri-23-edited`, `*-97-annotation-persisted`, `*-105-library-repeat`. |
| Livro | Importado `Importacao.pdf`, confirmadas três seções, aberto e avançado à página 2 nos dois. Estado de leitura editado e salvo: `runtime/livros/<id>/leitura.json` manteve página 2 após reiniciar, e a estante mostrou capítulo 2. O cartão e os IPCs da estante não oferecem renomear ou excluir o cadastro; não confundir com editar progresso/blocos ou apagar uma marca. `*-61-books-import` a `*-64-book-page2`, `*-107-books-reopen`. |
| Tutor / GeoGebra | Mensagem “Pitagoras” enviada e resposta fake exibida nos dois; o POST está em `electron/runtime/fake-tutor.jsonl` e o despacho em `tauri.stdout.log`. GeoGebra carregou e a diagonal foi construída nos dois. `*-06-tutor-response`, `*-26-ggb-graph`. |
| Plano / estatísticas | Plano abriu nos dois; tarefas extras no Tauri são da semente de prova, não comparação de paridade. Estatísticas abriu nos dois: Electron registrou duas perguntas aceitas, Tauri não contou a sua mensagem respondida (ver abaixo). `*-27-plan-mesa`, `*-47-stats`. |
| Configurações / pastas / atalhos / paleta | Seções de pastas e avisos abertas, seletor usado para matéria e backup. `⌘,` abriu Configurações; `⌘K` abriu paleta, busca “Estat” achou Estatísticas e Esc fechou. Enter abriu Anotações pela paleta. Os atalhos da paleta com Configurações aberta foram ignorados nos dois. Troca de Claro para Escuro repintou Configurações nos dois sem reiniciar. `*-40-folders`, `*-43-alert-toggles`, `*-57-palette`, `*-66-settings-top`, `*-76-dark`, `*-78-annotation-list`. |
| Backup / restauração | Criada uma versão, aberta a prévia, confirmada a restauração pelo diálogo do SO; ambos informaram sucesso e preservação da cópia anterior (Electron: 18 arquivos; Tauri: 23, runtimes diferentes). Tauri apareceu no assistente de configuração imediatamente após aplicar, Electron ficou na matéria; ver abaixo. `*-52-backup-run`, `*-54-restore-preview`, `*-56-restore-complete` e `tauri-55-restore-screen`. |
| Fechar/reabrir | `⌘Q` terminou os dois processos com código 0. No relançamento de controle sem aplicar restauração, matéria, PDF/página 2, livro/progresso, Markdown editado, tema e anotações voltaram. A conversa fake voltou no Electron e não no Tauri; o rascunho voltou em ambos. Não verificada a persistência de cada configuração, construção GeoGebra ou mudança de plano. `*-91-reopen-control`, `*-92-markdown-reopen`, `*-97-annotation-persisted`, `*-107-books-reopen`. |
| Notificações | Conclusão de mensagem fake em segundo plano tentada nos dois; no porte o log confirma o caminho real até o macOS e a recusa do sistema. A sonda nativa também foi recusada. Nenhum dos dois apps isolados apareceu na lista de Ajustes → Notificações, nem foi exibido pedido de permissão que se pudesse aceitar. Banner/clique não provados nesta VM; preservado o HOME isolado exigido para a varredura. `mac-notification-settings.png`, `tauri.reopen.log:265–274`, `tauri.notify.log:138–141`. |

### Diferenças e erros

| Achado | Tauri × 1.5.3 | Classificação | Evidência local | Local provável |
| --- | --- | --- | --- | --- |
| PDF no boot e biblioteca | A rejeição `PDF não abriu: Escolha um PDF pela biblioteca ou pelo seletor` voltou com o perfil semeado. O controle com segundo PDF refutou “a biblioteca nunca descobre PDFs”: o menu **mostrou ambos**, mas agrupou por caminho absoluto no porte e mostrou nomes diretamente na fiel. A seleção manual passou. Ainda falta o controle com cadastro criado inteiramente pela UI. | Boot/concessão casca: candidata; agrupamento: registrar | `tauri.stdout.log:108`, `tauri.library2.log:108–110`, `*-105-library-repeat.png` | `casca-real/shim-boot.mjs`: `bibliotecaDoCurso`, `cursoAtualB7`, `entregarBibliotecaDoCurso`; `src/pdf/pdf.mjs`: `load` |
| Pasta Markdown da matéria | O mesmo arquivo colocado nos diretórios cadastrados apareceu apenas na fiel; no porte passou ao copiá-lo para `runtime/Notas`. Ler/gravar esse arquivo não reproduziu o erro de argumento `rel` já registrado em `ESTADO.md`; não tocar nesse item. | Bug casca de escopo, distinto do erro já atribuído | `*-86-note-catalog.png`, `*-87-note-editor.png`, `*-92-markdown-reopen.png` | `src-tauri/src/estudo.rs`: `casca_curso_notas_listar` usa `dir_casca()`, e `listar_notas`/`caminho_nota` usam `dir/Notas`; `casca-real/estudo-shim.mjs`: `semearNotasCurso` |
| Pergunta aceita não contada | Repetiu após resposta fake a “SondaEstatisticasMacOS”: Electron `prompts` 2 → 3; Tauri 0 → 0. Minutos/blocos não foram comparados, e o marcador/timer de F3 já está em `ESTADO.md`. | Bug casca na contagem de pergunta aceita | `*-47-stats.png`, `*-90-stats-prompt.png`, `tauri.reopen.log:265–274`, `electron/runtime/fake-tutor.jsonl`, os dois `study-stats.json` | `casca-real/apoio-shim.mjs`: ramo de aceite em `prompt` não registra a consulta na loja de estatísticas; compare o hook `accepted` em `desk/src/study-data/services.cjs` da fiel |
| Assistente reaparece após restauração | Repetiu com uma nova versão e opções extras desmarcadas: ambos confirmaram sucesso, a fiel ficou na matéria e o porte mostrou “Dê um nome à matéria”; reabrir o porte volta à matéria. Não foi constatada perda de dados. | Bug casca pós-restauração no perfil sintético | `*-56-restore-complete.png`, `*-104-restore-settled.png`, `tauri.reopen3.log` (`confirmado=true`) | `casca-real/shim-boot.mjs`: `recarregarAposRestaurar` retorna apenas `courses/state`; `casca-real/src/main.mjs`: passa `result.data` a `loadCourse`/`syncFirstRun` |
| Remoção de anotação sem confirmação visível | Repetiu com segunda anotação: a fiel mostrou Cancel/OK; o Tauri já mostrava “Anotação removida” e Desfazer. Não foi exercitado o Desfazer. | Bug de paridade na confirmação; origem no host nativo ainda não isolada | `*-79-annotation-delete.png`, `*-98-annotation-confirm-repeat.png` | `casca-real/src/pdf/pdf-notes.mjs`: `removeItem` depende de `defaultView.confirm`; `casca-real/estudo-shim.mjs`: `studyNotesSave` aplica remoção e retorna token de undo |
| Ordem da confirmação de backup | Fiel: Cancelar à esquerda, Restaurar à direita; porte: Restaurar à esquerda, Cancelar à direita, com foco azul em Cancelar na segunda rodada. Clique correto confirmado; Enter não foi testado. | Só registrar: P2-13 já descrito no `ESTADO.md` | `*-102-restore-dialog-repeat.png` | `src-tauri/src/janela.rs`: `casca_confirmar` |
| Conversa fake após reinício | O controle sem restaurar entre enviar e fechar também abriu o painel vazio no porte e com histórico na fiel. O servidor fake tem histórico em memória sem `FAKE_OPENCODE_SEED`; o controle não prova perda com OpenCode real. | Só registrar: limitação do fake ainda não descartada | `*-90-stats-prompt.png`, `*-91-reopen-control.png` | `testes-fakes/fake-opencode.mjs` (histórico/mensagens); `casca-real/apoio-shim.mjs` (loja e retomada de sessões) |
| Notificações | O macOS rejeitou autorização e entrega no porte tanto no disparo real de conclusão quanto na sonda; nenhum banner/clique foi observado na fiel. O sinal `prova entregou=true` indica agendamento, não apresentação. | Só registrar: bloqueio de autorização/identidade do bundle local; não inferir regressão | `mac-notification-settings.png`, `tauri.notify.log`, `tauri.reopen.log` | `src-tauri/src/notificacao.rs`: `entregar`/`casca_notificar`; fiel `desk-notify-host.cjs`: `showNotification` |
| Pasta de backup, materiais e matéria retirada | A fiel recusou `err.backup.destInApp` para a pasta sob a raiz da cópia Electron e aceitou outra; a pasta equivalente no porte não ficava sob a raiz do app Tauri. As opções da prévia de materiais diferem (R3). Ao retirar a matéria, só a fiel gravou `hiddenCourses`; redescoberta não foi exercitada. | Só registrar; raízes não equivalentes, R3 com dono thread, impacto da redescoberta não medido | `*-39-remove-saved.png`, `*-50-backup-config.png`, `*-54-restore-preview.png`, `electron.stdout.log` | Guardas de backup, `casca-real/backup-shim.mjs`, `casca-real/config-metodos.mjs` |
| Aparência e console | Bordas/foco e steppers no backup; barra de título clara na fiel e escura no porte no tema escuro (foco não travado). Electron fonte emitiu `Warning: Indexing all PDF objects` e `Electron Security Warning (Insecure Content-Security-Policy)`. | Só registrar: visual/thread ou referência fonte; sem fix de CSS/cromo/Aparência/Pastas/paleta | `*-48-backup.png`, `*-76-dark.png`, `electron.stdout.log` | Cromo nativo, WebKit/Chromium, PDF.js |

**Sem alterações de produto.** Esta rodada deixou lacunas explícitas na tabela; não vale como aceite de paridade nem como prova do item A (migração).

## Windows

**Varredura Funcional Windows — Porte Tauri (`c091139`) vs Summa 1.5.3**

- **Repositório / branch:** `FariaDev/Experimentos` (`summa-nativo/fase-1`), artefato Windows CI `c091139` (run `49282509660`, MSI instalado em `C:\Program Files\Summa Nativo Tauri\summa-nativo-tauri.exe`, WebView2 Runtime `159.0.4402.55`)
- **Referência:** Summa `v1.5.3` (Electron) com a mesma semente sintética (`Cálculo Sintético Win`, `apostila-sintetica.pdf`, `Notas/nota-inicial.md`, fake OpenCode via `fake-opencode.mjs`) e `scripts/isolamento-captura.mjs`
- **Suíte Node (`npm test` em `summa-nativo/tauri`):** 235/235 verdes no Windows (nenhuma falha na suíte Node)

### Falhas reais no porte Tauri no Windows (camada nativa e `casca_*` / shim)

1. **`ambitus.rs`: `/dev/urandom` derruba a ponte Ambitus no Windows (`os error 3`)**
   - **Erro observado no stderr:** `[casca-ambitus] ponte nao subiu: ambitus: /dev/urandom indisponível: The system cannot find the path specified. (os error 3)`
   - **Causa:** `src-tauri/src/ambitus.rs:100-108` abre `/dev/urandom` sem fallback Windows. (`src-tauri/src/mesa.rs:89` e `src-tauri/src/pacote.rs:45` também tentam `/dev/urandom`, caindo em fallback fraco de relógio+PID no Windows.)

2. **`mesa.rs`: `casca_mesa_registro` nunca encontra `node` no PATH no Windows (MCP `mesa` quebrado)**
   - **Erro observado no stderr:** `[summa-nativo-tauri] SUMMA_CASCA STUB desk.mcpMesa "registro do MCP mesa falhou: casca_mesa_registro: recebido pedido sem `node` no PATH; esperado Node para subir o servidor MCP mesa."`
   - **Causa:** `src-tauri/src/mesa.rs:100-112` (`encontrar_node`) divide `PATH` por `:` (no Windows é `;`, deveria usar `std::env::split_paths`) e procura `{dir}/node` sem `.exe` (além de o check de executável estar só sob `#[cfg(unix)]`).

3. **Seis comandos nativos chamam `/usr/bin/open` incondicionalmente e falham com `os error 3` no Windows**
   - **Reproduzido ao vivo no Windows:**
     - `revealCourseFolder()` (`casca_curso_pasta_abrir`, `src-tauri/src/estudo.rs:857`): `abrir "...\runtime" falhou: The system cannot find the path specified. (os error 3)` — e ainda tenta abrir `dir_casca()` (`runtime`) em vez da pasta da matéria ativa (`runtime\calc-win`).
     - `courseNotesReveal()` (`casca_curso_revelar`, `src-tauri/src/estudo.rs:826`): `abrir o Finder falhou: The system cannot find the path specified. (os error 3)`.
   - **Mesmo padrão `/usr/bin/open` incondicional encontrado no código Rust:**
     - `src-tauri/src/estudo.rs:893` (`casca_curso_abrir_obsidian`)
     - `src-tauri/src/desklog.rs:108` (`casca_abrir_log`)
     - `src-tauri/src/janela.rs:908` (`casca_abrir_externo` — links `http(s)` / `mailto`)
     - `src-tauri/src/janela.rs:1215` (`casca_abrir_pasta` — abrir pastas de backup/configuração)

4. **Boot não carrega a biblioteca nem abre o PDF da matéria ativa (`curso-b1` vaza no boot)**
   - **Fiel (1.5.3):** abre direto com título `Summa — Cálculo Sintético Win — p. 1`, `courseLibrary()` devolve `{courseId: "calc-win", library: [{name: "apostila-sintetica.pdf", ...}]}`, e renderiza 3 canvases em `#pdf-grid`.
   - **Porte (Tauri):** abre com título `Summa — Cálculo Sintético Win`, `0` canvases, `courseLibrary()` devolve `{courseId: "curso-b1", library: [], preferred: [null, null]}`, e loga `SUMMA_CASCA_ERRO PDF não abriu: Escolha um PDF pela biblioteca ou pelo seletor.`. Mesmo após `switchCourse('calc-win')`, `readPDF` e `pdfPageLabelsSave` passam a funcionar via API, mas o leitor continua com `0` canvases renderizados até abertura explícita.

5. **`platform: 'darwin'` hardcoded no shim em vez de `'win32'`**
   - **Fiel (1.5.3):** `getConfig().platform === "win32"`.
   - **Porte (Tauri):** `getConfig().platform === "darwin"` (`casca-real/shim-boot.mjs:543`), embora `navigator.platform === "Win32"`.

6. **`courseNotesList` / `Read` / `Write` ignoram `<matéria>/Notas/` e usam `dir_casca()/Notas` com 2 notas sintéticas**
   - **Fiel (1.5.3):** lista `Notas/nota-inicial.md` (criada na pasta `calc-win/Notas/`).
   - **Porte (Tauri):** `estudo-shim.mjs:1895-1917` descarta `request.courseId` e chama `casca_curso_notas_listar` (`src-tauri/src/estudo.rs:803`), que lê `dir_casca()/Notas` e semeia automaticamente `Notas/Aula 1 — funções.md` e `Notas/Aula 2 — derivadas.md`. A nota real da matéria fica invisível, e tentar criar nota nova (`courseNotesWrite` para `nota-nova-win.md`) falha com `note.error.badPath`.

7. **Estado sintético vaza em runtime limpo (Livros, Caderno/Revisão, Estatísticas)**
   - Com a mesma semente vazia de livros, cartões e histórico:
     - **Livros:** Fiel = `[]`; Porte = 1 livro sintético (`"Cálculo sintético — funções e limites"`).
     - **Caderno / Revisão:** Fiel = `Caderno 0`; Porte = `Caderno 1` (`reviewDueCount: 1`).
     - **Estatísticas (`studyStatsSummary`):** Fiel = `0 min / 0 sessões` em todos os dias; Porte = `2400 s / 3 sessões` pré-semeados em dia anterior.

8. **Persistência de tema ao fechar e reabrir falha no porte**
   - Após `window.desk.save({theme: 'dark'})`, fechar e reabrir na mesma pasta isolada:
     - **Fiel (1.5.3):** reabre com `data-theme="dark"`.
     - **Porte (Tauri):** reabre com `data-theme="light"` (provavelmente sobrescrito por `?tema=claro` na URL de boot da casca).
   - Persistência que **funcionou** nos dois apps após fechar e reabrir: cartões de revisão (`studyReviewToday`) e página impressa (`pdfPageLabelsGet` -> `{offset: 15}`).

9. **Flood de erros de protocolo IPC no console WebView2 no Windows**
   - **Fiel (1.5.3):** `0` erros/avisos de console.
   - **Porte (Tauri):** `26` avisos/erros de console e `54` entradas de erro no log: `IPC custom protocol failed, Tauri will now use the postMessage interface instead TypeError: Failed to fetch` (WebView2 no Windows usa `http://ipc.localhost/...` bloqueado pela CSP ou configuração de protocolo, caindo para `postMessage` a cada chamada).

10. **Diferenças adicionais observadas no Windows**
    - **Conferir Xournal++:** na paleta de comandos, Fiel tem captura disponível no Windows; Porte mostra `"A captura de janela não está disponível neste computador."` (captura de janela ainda não implementada no porte Windows).
    - **Separador misto em `opencodeStatus.authFile.display`:** Fiel = `...\xdg-data\opencode\auth.json`; Porte = `...\xdg-data\opencode/auth.json`.
    - **Notificações (`desk.notify`):** com a janela em foco, Fiel devolve `false` (suprime notificação quando focada); Porte devolve `true`.
    - **Contrato de `desk.settings` vs erro silencioso em stubs:** `desk.createCourse` (inexistente) lança `TypeError` na Fiel mas resolve `undefined` via proxy stub (`SUMMA_CASCA STUB`) no Porte.

### O que funcionou no porte Tauri no Windows

- **Boot e UI base:** abre com a semente sintética, abas principais, sem exceções JS não tratadas (`exceptions = 0`).
- **Matérias (`saveConfig` + `switchCourse`):** criar, renomear, alternar e apagar matéria salvando em `config.json`.
- **Tutor (fake OpenCode):** `connect()`, seleção de modelo gratuito (`settings({model: {provider, id}})`), `prompt({text})` e streaming até `agent_settled` gravando em `fake-serve.jsonl`.
- **Leitor de PDF (após `switchCourse`):** `readPDF`, `pdfPageLabelsSave`/`Get`, controles de zoom (`100% -> 120% -> 100%`), abertura da barra de busca.
- **Revisão (`reviewSave`, `studyReviewGrade`, `reviewRemove`):** salvar, editar, avaliar (`result: 'bom'`) e remover cartões (com persistência após reabrir).
- **Livros (no livro semeado):** `livrosAbrir`, `livrosSalvarLeitura`, `livrosMarcas`.
- **GeoGebra:** aba abre `#ggb-bar` e `ggbBoard()` responde `{kept: 0, canGoBack: false}` idêntico à Fiel.
- **Configurações, Paleta de Comandos (`Ctrl+K`) e Atalho (`Ctrl+,`):** abrem modal de configurações e paleta com filtro.

### O que ficou sem exercício completo (limitação de diálogo nativo / harness)

- **Backup e Restauração (ciclo completo `backupRun` -> `backupRestoreApply`):** tanto na Fiel quanto no Porte, `backupConfig`/`backupRun` exigem pasta concedida pelo diálogo nativo do SO (`Escolha a pasta pelo botão da Summa.` / `err.backup.pickBackupFolder`), não sendo possível automatizar o file picker nativo via CDP sem interação de OS dialog; `backupStatus` e `backupList` foram verificados em ambos.
- **Importação de Livro via diálogo de arquivo (`livrosImportar`):** mesma limitação do seletor nativo de arquivo.
- **Nota de harness Windows WebView2:** para habilitar `--remote-debugging-port=9223` no WebView2, foi necessário manter `USERPROFILE`/`APPDATA`/`LOCALAPPDATA` reais enquanto `SUMMA_NATIVO_CASCA_DIR`, `WEBVIEW2_USER_DATA_FOLDER`, `HOME` e `TMPDIR` permaneceram isolados via `isolamento-captura.mjs` + política WebView2 no registro (`HKLM\SOFTWARE\Policies\Microsoft\Edge\WebView2\AdditionalBrowserArguments`).
