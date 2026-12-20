# Task 3 — Funções no Linux

**Estado: comparação Linux dos passos 1–23, com diferenças e medições parciais indicadas abaixo.** Este relatório mede a paridade; não encerra itens de `PARIDADE.md`.

## Ambiente e verificações

- Ubuntu 22.04; porte no topo de `summa-nativo/fase-1` em `fd7790e5`; referência da tag `v1.5.3`, commit `4ff6c306`.
- Porte: `npm ci` e `npx tauri build --debug --no-bundle` concluídos com Node 22.24.0 e Rust 1.100.0. Binário executável em `summa-nativo/tauri/src-tauri/target/debug/summa-nativo-tauri` (390.090.376 bytes; nenhuma biblioteca faltante no `ldd`). O build emitiu 51 avisos de Rust, sem erro.
- Referência: `git archive v1.5.3` da cópia local de `FariaDev/summa` para um diretório isolado, acessível nesta máquina por `/tmp/summa-153/desk`. `npm ci` instalou o binário `node_modules/electron/dist/electron`; o pacote informou Summa 1.5.3 e `electron --version` sob Xvfb informou `v45.6.1`. Nenhuma biblioteca faltante no `ldd`. O npm informou 5 vulnerabilidades moderadas na árvore histórica; as dependências da referência não foram alteradas.
- WebKitGTK / `WebKitWebDriver` 2.50.4 e `tauri-driver` 2.2.0 disponíveis; driver nativo sob Xvfb respondeu `{"value":{"ready":true,"message":"No sessions"}}`. `xvfb-run` executou com código 0, `pdftotext` informou 22.02.0 e `xdotool`, 3.20211022.1.
- A instalação do sistema precisou de `libxdo-dev` (e sua dependência `libxdo3`); os demais pré-requisitos de build já estavam disponíveis.

## Roteiro Linux — DEVIN.md §8, passos 1–23

- Electron por CDP; Tauri por `tauri-driver` e `WebKitWebDriver`. Ambos sob Xvfb (1440 × 960), Openbox e locale `pt_BR.UTF-8`, com perfis temporários separados criados pelos helpers de `isolamento-captura.mjs`. Cada repetição de persistência reutilizou o perfil do respectivo app. Não foi testada instalação de pacote: este ensaio usou o binário debug e a cópia da tag como solicitado.
- Dados sintéticos: `Curso Sintetico Orion`, `Orion.pdf` (3 páginas numeradas), uma questão de revisão e um material de óptica com 60 parágrafos numerados. As perguntas ao tutor usaram o fixture `testes-fakes/fake-opencode.mjs`, não um provedor real.
- Capturas abaixo em `devin/relatorios/capturas-funcoes-linux/`. As imagens foram verificadas visualmente, reduzidas quando necessário e tiveram trechos de chat com caminhos do ambiente ocultados. As medidas de janela e canvas são anteriores ao redimensionamento das imagens.

| Passo | Summa Electron 1.5.3 | Porte Tauri | Evidência |
| --- | --- | --- | --- |
| 1. Primeira abertura | `Boas-vindas à Summa.`, `Português (Brasil)` e tema `Claro` selecionável. | Mesmo fluxo e opção de tema. | [1.5.3](capturas-funcoes-linux/fiel-01-boas-vindas.png) · [Tauri](capturas-funcoes-linux/porte-01-boas-vindas.png) |
| 2. Criar curso | A aba apareceu com o nome completo e voltou ativa após fechar e reabrir. | Mesmo resultado. | [1.5.3](capturas-funcoes-linux/fiel-11-reaberto.png) · [Tauri](capturas-funcoes-linux/porte-11-reaberto.png) |
| 3. Ler PDF | Três páginas renderizadas com conteúdo; rolagem e troca de página funcionaram. Canvas de ~495 px na amostra. | Mesmas três páginas, rolagem e troca de página; canvas de ~505 px na mesma janela de teste. | [1.5.3](capturas-funcoes-linux/fiel-03-leitor.png) · [Tauri](capturas-funcoes-linux/porte-03-leitor.png) |
| 4. Trocar tema | Claro ↔ escuro sem reiniciar; chrome da aplicação acompanhou a escolha. | Mesmo resultado; o fundo branco da página do PDF foi preservado nos dois. | [1.5.3](capturas-funcoes-linux/fiel-04-escuro.png) · [Tauri](capturas-funcoes-linux/porte-04-escuro.png) |
| 5. Caderno, GeoGebra, Livros, Plano | Quatro abas responderam. GeoGebra passou de `Carregando…` para a grade; Livros e Plano exibiram seus estados iniciais. | Grade e estados iniciais também renderizaram, sem congelar; no Caderno houve erro ao carregar a agenda (ver passo 6). | GeoGebra: [1.5.3](capturas-funcoes-linux/fiel-05-geogebra.png) · [Tauri](capturas-funcoes-linux/porte-05-geogebra.png) |
| 6. Salvar questão | A pergunta digitada foi salva; `Caderno 1` e a pergunta voltaram após reabrir o app. | A confirmação fechou o formulário sem guardar a questão: Caderno continuou vazio também após reabrir. | [Questão na 1.5.3](capturas-funcoes-linux/fiel-06-questao.png) · [Caderno reaberto no porte](capturas-funcoes-linux/porte-06-erro-reaberto.png) |
| 7. Buscar | `Buscar` e `Ctrl+K` abriram a paleta; `GeoGebra` encontrou uma ação homônima; `Esc` fechou. | Mesmo resultado. `Orion` não retornou ação em nenhum dos apps. | [1.5.3](capturas-funcoes-linux/fiel-07-comando-positivo.png) · [Tauri](capturas-funcoes-linux/porte-07-comando-positivo.png) |
| 8. Tutor Livre e Montar PDF | Recebeu a resposta do fake; salvou `Material Sintetico Orion.pdf`; arquivo abriu no MuPDF fora do app. | Recebeu a resposta do fake e exportou o mesmo material; arquivo abriu no mesmo visor externo. | Página 1 no MuPDF: [1.5.3](capturas-funcoes-linux/fiel-09-externo.png) · [Tauri](capturas-funcoes-linux/porte-09-externo.png) |
| 9. Inspecionar PDF | 4 folhas A4; título e 60 parágrafos presentes. `reflexão` extraído em 60 ocorrências. | Mesmos título, contagem e quebras de página; `pdftotext -layout` extraiu `re exão` nas 60 ocorrências. | Números abaixo. |
| 10. Estado da janela | Minimizou/restaurou; entrou e saiu da tela cheia sem corte ou segunda barra observada. | Mesmo resultado. | Tela cheia: [1.5.3](capturas-funcoes-linux/fiel-10-tela-cheia.png) · [Tauri](capturas-funcoes-linux/porte-10-tela-cheia.png) |
| 11. Fechar/reabrir | Curso ativo e tema escuro voltaram, mas a janela voltou a `(20, 20; 1400 × 920)` em vez de `(110, 120; 1130 × 730)`. | Curso ativo, tema escuro e geometria `(110, 120; 1130 × 730)` voltaram. | [1.5.3](capturas-funcoes-linux/fiel-11-reaberto.png) · [Tauri](capturas-funcoes-linux/porte-11-reaberto.png) |
| 12. Aviso fora de foco | Entregou no D-Bus; ação padrão `Mostrar` trouxe a janela ao foco. | Entregou e trouxe a janela ao foco; rótulo da ação padrão vazio. | Duas entregas por app, uma por tema; ver 18. |
| 13. Acessibilidade da janela principal | AT-SPI expôs documento web, abas e controles rotulados. | AT-SPI expôs documento texto, controles da webview e menu nativo. | Papéis e percurso abaixo; ver 19. |
| 14. Primeira migração | Leu curso, questão, livro e sessão Livre em cópia isolada da origem. | Criou pasta irmã, copiou 10 arquivos, abriu curso e PDF, mas revisão e biblioteca ficaram vazias. | 10/10 MD5 da origem inalterados, inclusive após salvar tema. |
| 15. Migração sem permissão | Não se aplica à referência (é a origem). | Erro explícito em `0555`, sem pasta parcial; após restaurar `0755`, houve cópia bem-sucedida. | Encerramento sob erro discriminado abaixo. |
| 16. Geometria X11 | Openbox conteve o deslocamento fora da tela; reabriu dentro da área útil. | Mesmo resultado neste ensaio; duas saídas independentes não foram demonstradas. | Xvfb, Xvnc e coordenadas abaixo. |
| 17. Publicar atualizador | N/A Linux / SÓ O LUCAS. | N/A Linux / SÓ O LUCAS. | Não executado. |
| 18. Notificações Linux | Mesmo ensaio D-Bus do passo 12. | Mesmo ensaio D-Bus do passo 12. | Entrega, clique e supressão discriminados abaixo. |
| 19. Configurações e chat lateral | Modal e chat destacado têm árvore AT-SPI legível. | Modal exposto com papel diferente para Buscar; chat destacado abriu, árvore parcial. | [1.5.3](capturas-funcoes-linux/fiel-19-lateral.png) · [Tauri](capturas-funcoes-linux/porte-19-lateral.png) |
| 20. Atualizador em produção | N/A Linux / SÓ O LUCAS. | N/A Linux / SÓ O LUCAS. | Não executado. |
| 21. Sobre | 540 × ~398 px CSS; Node presente, Xournal++ detectado. | 540 × 359 px CSS; sem linha Node e sem versão instalada do Xournal++ no perfil medido. | Capturas claro/escuro e clique abaixo. |
| 22. Estudo ocioso | Cronômetro avançou a 226 s e parou após o limiar; heartbeat continuou. | Cronômetro ativo no arquivo, mas permaneceu a 0 s antes e depois do limiar; evento de atividade retornou erro. | 170 s sem entrada, medições abaixo. |
| 23. Barra de título escura | N/A Linux / específico do macOS. | N/A Linux / específico do macOS. | Não executado. |

### Notas dos ensaios

- **Leitor (3):** `Orion - pagina 1`, `2` e `3` apareceram em canvases não vazios. A diferença de ~10 px é uma medida do canvas nessa sessão em janelas de 1400 × 920, não uma comparação pixel a pixel do layout.
- **Abas e Caderno (5–6):** o carregamento inicial do GeoGebra apareceu nos dois, mas foi substituído pela grade em nova observação; não foi testado editar/salvar uma construção. Livros exibiu `Nenhum livro ainda` e Plano exibiu `Plano de estudo` com `Nova tarefa` nos dois. No porte, o Caderno exibiu `Nada guardado ainda` onde a referência mostrou a questão salva. O porte registrou `undefined is not an object (evaluating 'reviewCore.maxItems')` e `undefined is not an object (evaluating 'statsCore.dayNumber')`; o segundo também apareceu no aviso da agenda.
- **Busca (7):** foi verificada uma ação conhecida e um termo sem resultado. A paleta se identifica como busca de ações; a ausência de `Orion` nela não demonstra falha de indexação de PDFs ou cursos.
- **Livre (8):** depois de exportar, a aba com o nome do material apareceu nos dois. Na amostra do retorno à sessão Livre, o porte já mostrava a página 1 no leitor interno, enquanto a referência ainda mostrava o estado de escolha de PDF; não foi medido se era atraso ou um estado persistente. A geração foi comprovada separadamente pela abertura de ambos os arquivos no MuPDF (página 1 legível, sem corte visível) e pela extração das quatro páginas.
- **Janela (10–11):** a tela cheia foi acionada e conferida pelo gerenciador de janelas (1440 × 960), assim como minimizar/restaurar; não equivale a validar um atalho ou menu nativo específico. Na referência, a geometria diferente ao reabrir foi reproduzida com processo novo após o anterior terminar, inclusive fechando com `Alt+F4`, mas somente sob este ambiente Xvfb/Openbox. No porte, o curso e o PDF voltaram para a página 1; não foi demonstrada retomada de uma página arbitrária.

### PDF gerado — `pdfinfo` e `pdftotext -layout`

| Medida | 1.5.3 | Porte |
| --- | --- | --- |
| Título (`Title`) | `Material Sintetico Orion` | `Material Sintetico Orion` |
| Páginas | 4 | 4 |
| Tamanho A4, em pontos | 594,96 × 841,92 | 595 × 842 |
| Tamanho em bytes | 108.062 | 92.642 |
| Parágrafos por página | 1–15; 16–32; 33–49; 50–60 | 1–15; 16–32; 33–49; 50–60 |
| Marcadores por página | 15 / 17 / 17 / 11 | 15 / 17 / 17 / 11 |
| `reflexão` / `re exão` | 60 / 0 | 0 / 60 |

Os 60 marcadores ocorreram em ordem nas mesmas páginas. O texto por página coincide após normalizar espaços/quebras de linha e a diferença `reflexão` → `re exão`; não há igualdade literal do texto extraído. O teste não determina se a diferença vem do mapeamento de glifos, do gerador ou do extrator.

### Notificações Linux (12 e 18)

Um daemon de teste implementou `org.freedesktop.Notifications` sob Xvfb/Openbox. Com outro app em primeiro plano, `desk.notify` entregou quatro chamadas `Notify` no total (uma por tema em cada app), todas com app e título `Summa`. A ação foi `["default","Mostrar"]` na 1.5.3 e `["default",""]` no porte. Em todas, emitir `ActionInvoked` para a ação padrão devolveu o foco X11 ao app emissor. Isso não verifica aparência, som ou clique com um daemon de desktop real.

Com a janela principal confirmada como ativa pelo X11, `desk.notify` retornou `false` nos dois apps e o daemon ficou nas mesmas quatro entregas: supressão em foco observada nos dois.

### Acessibilidade Linux (13 e 19)

Orca 42.0, AT-SPI2 e `pyatspi` estavam disponíveis. A coleta usa AT-SPI e foco do teclado sob Xvfb; a fala do Orca não foi validada nesta sessão headless.

- **Principal:** a 1.5.3 expôs `document web`, abas `Livre` e `Curso Sintetico Orion`, botão `Buscar ações` e toggles `Buscar em Enunciado` e `Chat lateral`. O porte expôs `document text` e itens do menu nativo, entre eles `Sobre a Summa`, `Configurações…` e `Buscar ações…`. Tab focou `Anexar`, `Referências`, `Enviar mensagem` e controles da calculadora nos dois; `Vai junto` apareceu no percurso da 1.5.3 e não na amostra do porte. As janelas não estavam no mesmo curso durante toda a coleta.
- **Configurações:** ambos expuseram `dialog Configurações` e botão `Salvar`. O foco inicial foi `Buscar` nos dois: papel `entry` na 1.5.3 e `embedded` no porte. Tab avançou a `Matérias` e `Leitores`, Shift+Tab voltou a `Matérias`, Esc fechou. Após Esc, foco na aba do curso na 1.5.3 e em `Pular para o tutor` no porte, nos respectivos contextos.
- **Chat lateral destacado:** a 1.5.3 expôs frame/documento `Chat lateral`, cabeçalho `Chat lateral OpenCode`, botões de novo chat, opções e fechar, e `Mensagem no chat lateral` (`entry`). Tab chegou a `Anexar` e o campo voltou a receber foco. O porte abriu a janela, mas a consulta `pyatspi` excedeu o tempo limite nessa superfície; papéis, rótulos e percurso de teclado completo não foram confirmados. Capturas: [1.5.3](capturas-funcoes-linux/fiel-19-lateral.png) · [Tauri](capturas-funcoes-linux/porte-19-lateral.png).

### Primeira abertura e recuperação da cópia (14 e 15)

- **Origem:** `XDG_CONFIG_HOME/Mesa de Estudos` continha 10 arquivos sintéticos: configuração, estado do curso, revisão e agenda, PDF do curso, PDF/capa/índice do livro e workspace/PDF da sessão Livre. O porte criou a pasta irmã `Summa Nativo` e registrou 10 cópias. O manifesto MD5 recursivo da origem coincidiu em 10/10 arquivos após a abertura e após salvar a mudança de tema escuro → claro no destino. A origem permaneceu escura.
- **Leitura:** uma cópia da mesma origem, com caminhos ajustados ao perfil de controle, abriu na 1.5.3 com `Curso Sintetico Orion`, a questão, `Livro Sintetico Orion` e `Livre Sintetico Orion`. O Tauri abriu curso e PDF, mas a revisão veio vazia e `livrosListar` devolveu zero livros. A aba Livre abriu e retornou uma sessão; o título e o PDF da sessão migrada não foram confirmados. Cópia no disco não equivale a leitura equivalente.
- **Falha:** com o pai em `0555` e execução sem privilégios, o stderr informou que nada foi copiado e registrou `Permission denied (os error 13)` na trava. A única entrada no pai era `Mesa de Estudos`, sem destino parcial nem trava. A automação não encontrou o diálogo para dispensá-lo e encerrou o processo após a espera; não confirmou saída espontânea nem após fechar o diálogo. Restaurar `0755` e relançar no mesmo perfil criou o destino com `estado.json`.

### Geometria X11 (16)

O Xvfb/Openbox apresentou uma tela de 1440 × 960. O Xvnc estava disponível e RandR listou duas regiões de 720 × 960 criadas por `--setmonitor` (`SyntheticLeft` e `SyntheticRight`), além da saída `VNC-0`. Isso não criou duas saídas independentes nem comprovou que os apps reconhecem dois monitores; as medições abaixo são de tela única.

Nos dois apps, pedir via X11 `(2300,1700; 1100 × 700)` resultou em `(1330,890; 1100 × 700)` pelo `wmctrl`: contenção no Openbox, não prova de clamp por aplicativo. Ao relançar após semear bounds `(4100,3300; 1980 × 1300)`, os dois foram observados em `(20,20; 1400 × 920)`. Isso comprova o resultado visível, não que ambos leram os bounds semeados (a 1.5.3 voltou à geometria padrão também no passo 11). Resgate por aplicativo entre saídas independentes ficou aberto.

### Sobre em claro e escuro (21)

| App | Claro | Escuro | Medida (px CSS) |
| --- | --- | --- | --- |
| Electron 1.5.3 | [Captura](capturas-funcoes-linux/fiel-21-recorte-claro.png) | [Captura](capturas-funcoes-linux/fiel-21-recorte-escuro.png) | 540 × 397,8 |
| Tauri | [Captura](capturas-funcoes-linux/porte-21-recorte-claro.png) | [Captura](capturas-funcoes-linux/porte-21-recorte-escuro.png) | 540 × 359 |

Ambos exibiram `Versão 1.5.3 · licença GPL-3.0` e OpenCode 2.2.4 `em dia`. A 1.5.3 mostrou Node (sistema) 22.24.0, ausente no porte. O porte ficou 38,8 px mais baixo, acrescentou `Versão oficial` e informou que não conseguiu verificar a atualização; a 1.5.3 mostrou `Atualizada` com horário de verificação. São estados desses perfis, não uma validação do atualizador de produção.

A 1.5.3 detectou Xournal++ 1.1.1; no clique em `Procurar atualização`, passou de `não dá para conferir daqui` a `→ v1.3.8 disponível`. No porte, a linha mostrava `—` e `Não configurado (Summa → Configurações)` e não apresentou uma versão instalada ou atualização após o clique. Foi encontrado um caminho no arquivo de configuração do perfil Tauri depois do ensaio, mas `desk.init` retornou o caminho vazio. O comportamento com a configuração efetivamente carregada no renderer não foi confirmado.

### Cronômetro após 120 s sem entrada (22)

Os dois cronômetros estavam ativos no começo da amostra (`timer.running: true`). Após um movimento inicial do mouse, não houve entrada por 170 s no Xvfb compartilhado. A consulta nativa de ociosidade do porte subiu de 7 ms a 170.145 ms, sem reinício entre as amostras.

| Tempo sem entrada (s, aproximado) | Segundos no cronômetro 1.5.3 | Segundos no cronômetro Tauri |
| --- | --- | --- |
| 0 | 106 | 0 |
| 45 | 151 | 0 |
| 112 | 211 | 0 |
| 138 | 226 | 0 |
| 155 | 226 | 0 |
| 170 | 226 | 0 |

Na 1.5.3, `study-stats.json` continuou a atualizar o horário do batimento, mas `activeAt` e os segundos não mudaram nas três amostras após o limiar. A parada foi observada; o literal `visible:false` não foi registrado no JSON amostrado. No porte, nem os segundos nem o horário do último batimento persistido avançaram, mesmo antes do limiar. Em uma chamada separada a `desk.studyStatsEvent` com `visible:false`, o porte rejeitou o evento com `undefined is not an object (evaluating 'statsCore.dayNumber')`. Isso não comprova que o batimento automático após o limiar chegou ao armazenamento; o cronômetro já estava a 0 s. Suspensão e retomada físicas: N/A na VM.
