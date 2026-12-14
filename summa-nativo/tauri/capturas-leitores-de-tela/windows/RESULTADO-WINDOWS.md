# Prova de campo — Windows / NVDA

**Item 13 [~]: a lateral solta do porte ficou em branco, sem título localizado nem controles nos dois temas.** A fiel abriu uma janela funcional na mesma VM. O NVDA anunciou “Tauri App” no porte, não “Chat lateral”. Não foi feita correção.

- Windows Server 2022 Standard x64, build 20348.5622. NVDA 2026.3.2 AMD64, configuração e verbosidade iguais nas quatro combinações, sintetizador OneCore (en-US). O sistema não tinha dispositivo de áudio disponível para o NVDA; os anúncios abaixo vêm do Visualizador de Fala e das linhas `Speaking` do NVDA, não de áudio ouvido nem de uma árvore de acessibilidade. “Portuguese (not supported)” apareceu nos dois apps; não é um rótulo do app.
- Porte **instalado** por NSIS x64 0.1.0, [CI 49199455153](https://github.com/FariaDev/Experimentos/actions/runs/49199455153), commit `bfbe5e8`, WebView2 159.0.4402.55. SHA-256 do instalador: `9a7c18746be72566c8fe523eb8ce66bec6f3a9b78ff4836faabc22d2495c5edb`.
- Fiel `v1.5.3` (`4ff6c30692485c715875035b96467270b3e2a683`, Electron 45.6.1) arquivada da tag fora do clone. Mesma semente do roteiro, `Curso sintético B9`, pt-BR, 1100 × 700 lógicos, nenhum PDF aberto. Título nativo confirmado antes das capturas.
- `scripts/prova-barra-janela.mjs` + `scripts/isolamento-captura.mjs` em todos os lançamentos. Na fiel, o lançador foi executado por stdin alterando somente a resolução das importações e o caminho do fake, para um `.cmd` externo que chama `node "<tauri>/testes-fakes/fake-opencode.mjs" %*`. Evitou o `spawn EFTYPE` original sem editar os apps. Os dois anunciaram “Tutor ligado: automático” e usaram somente o tutor local de teste.
- Usei NVDA+T, Tab/Shift+Tab, Ctrl+Home e navegação rápida de browse (B/F/D, conforme a superfície). No modal, o ciclo de foco foi testado sem preencher ou salvar. Gestos de objeto pelo numpad em algumas passagens foram interpretados como dígitos (Num Lock); não usei esse eco como evidência de nome, papel ou silêncio. Os PNGs mostram Summa e o Visualizador de Fala; os excertos registram os gestos e a saída do NVDA em ordem. Caminhos locais foram omitidos dos excertos; o caminho visível nos PNGs é o runtime da semente sintética.

## Anúncios e ordem de navegação

Para abreviar, **principal** abaixo significa: título → link “Pular para o tutor” → “Menu da Summa” → matéria (menu recolhido) → abas e ações, incluindo “Buscar ações” (botão que abre diálogo) → “Configurações” (menu) → leitor “Documento de Enunciado” (combo recolhido, “Nenhum material”), “Mais opções”, “Abrir”, “Pasta”, “Pedir ao tutor” → sessão, abrir lateral, nova sessão e mais opções do tutor → “Mensagem para o tutor” (campo multilinha com autocomplete), Anexar, Conferir, Referências, Enviar, seletor de modelo e Calculadora. O foco inicial pode começar no leitor; a sequência registra a volta pelo início do documento.

**Modal** significa: “Configurações” (diálogo) → “Buscar” (edit) → “Matérias” (botão, página atual), Leitores, Abas, Recursos da mesa, Aparência e avisos, Pastas e programas → “Nome da matéria” e “Pasta dos PDFs da matéria” (edit) → Escolher, Remover, Adicionar matéria, Cancelar, Salvar → Buscar. Shift+Tab percorreu de volta os controles finais. Escape fechou o modal nas quatro combinações.

| App | Tema | Superfície | Falado e ordem | Divergência / evidência |
| --- | --- | --- | --- | --- |
| Fiel | Claro | Principal | Ordem **principal**; “Sessão de 14/12” na seleção de sessão, tutor ligado. | Sem área muda observada nesse percurso. [PNG](fiel-claro-principal.png) |
| Fiel | Claro | Lateral solta | “Chat lateral” (window/document/region), compositor inicialmente focado; ciclo incluiu Anexar, Chat lateral novo, Mais opções, Trazer de volta à Mesa, Fechar o chat lateral, Fora da sessão principal, Atualizar contexto e voltou ao campo multilinha. B alcançou Anexar/Enviar; Enviar indisponível com campo vazio. | A lateral carregou. [PNG](fiel-claro-lateral.png) |
| Fiel | Claro | Configurações | Ordem **modal**, incluindo Salvar → Buscar. Escape voltou ao documento. | NVDA não anunciou retorno ao botão Configurações. [PNG](fiel-claro-modal.png) |
| Fiel | Claro | Barra própria | “Menu da Summa” (botão); Tab/Shift+Tab atravessaram o limite do documento entre o link inicial e a calculadora. | Minimize/maximize/close visíveis, mas não anunciados nesse ciclo. Não significa que não exista outra rota de acesso aos controles nativos. [PNG](fiel-claro-barra.png) |
| Fiel | Escuro | Principal | Ordem **principal**; leitor, Busca, campo multilinha e seletor do tutor anunciados como no claro. | Sem área muda observada nesse percurso. [PNG](fiel-escuro-principal.png) |
| Fiel | Escuro | Lateral solta | “Chat lateral” (window/document/region), campo multilinha e mesmo ciclo de ações da fiel clara, inclusive Trazer de volta à Mesa. | A lateral carregou. [PNG](fiel-escuro-lateral.png) |
| Fiel | Escuro | Configurações | Ordem **modal**, incluindo Salvar → Buscar. Após Escape: documento → Tab “Pular para o tutor” → Shift+Tab “Expandir calculadora”. | Não foi anunciado retorno ao botão Configurações. [PNG](fiel-escuro-modal.png) |
| Fiel | Escuro | Barra própria | “Menu da Summa” (botão); Tab/Shift+Tab passaram pelo link inicial e controles finais do documento. | Mesmo resultado do claro quanto aos três controles de janela. [PNG](fiel-escuro-barra.png) |
| Porte | Claro | Principal | Ordem **principal**; sessão “Conversa 1”, editor multilinha de tutor e seletor de modelo. | “Configurações” foi anunciado após “Buscar ações”; não reproduziu o silêncio visto no Orca. [PNG](porte-claro-principal.png) |
| Porte | Claro | Lateral solta | Docada: toggle pressionado, região e campo multilinha falados. Após “Soltar em outra janela”: “Tauri App”; o ciclo de Tab/Shift+Tab não anunciou ações nem compositor na filha. | Janela filha branca, com menu nativo, sem conteúdo do chat. [PNG](porte-claro-lateral.png) |
| Porte | Claro | Configurações | Ordem **modal**, incluindo Salvar → Buscar; Escape → documento → Tab “Minimizar” → Shift+Tab “Expandir calculadora”. | Retorno ao documento, mas não ao botão que abriu o diálogo; o primeiro Tab difere da fiel. Conferido em lançamento novo (log separado). [PNG](porte-claro-final-modal.png) |
| Porte | Claro | Barra própria | “Menu da Summa”, “Minimizar”, “Maximizar ou restaurar”, “Fechar” como botões. Tab: calculadora → Minimizar → Maximizar ou restaurar → Fechar → link inicial; Shift+Tab inverteu. | Três controles a mais no ciclo de teclado que na fiel; não foram acionados durante esse percurso. [PNG](porte-claro-barra.png) |
| Porte | Escuro | Principal | Ordem **principal**; sessão “Conversa 1”, Busca, Configurações, leitor e tutor anunciados. | Sem silêncio persistente após Busca. [PNG](porte-escuro-reteste-principal.png) |
| Porte | Escuro | Lateral solta | Docada: rótulos e campo multilinha anunciados; depois de soltar: “Tauri App”. Tab e Shift+Tab sem anúncios do conteúdo da filha. | Mesmo bloqueio da lateral clara; até no tema escuro o conteúdo da filha ficou branco. [PNG](porte-escuro-reteste-lateral.png) |
| Porte | Escuro | Configurações | Ordem **modal**, incluindo Salvar → Buscar; Escape → documento → Tab “Minimizar” → Shift+Tab “Expandir calculadora”. | Mesmo resultado do claro, inclusive o primeiro Tab diferente da fiel. [PNG](porte-escuro-reteste-modal.png) |
| Porte | Escuro | Barra própria | “Menu da Summa” e os três botões na mesma ordem do claro, também em sentido inverso. | Mesma diferença de ordem em relação à fiel. [PNG](porte-escuro-reteste-barra.png) |

Excertos do NVDA: [fiel claro](fiel-claro-nvda.txt), [fiel escuro](fiel-escuro-nvda.txt), [porte claro](porte-claro-nvda.txt), [reteste do modal claro](porte-claro-final-nvda.txt), [porte escuro](porte-escuro-reteste-nvda.txt).

## Regressão reproduzida: “Soltar em outra janela” no porte Windows

1. Abra o NSIS instalado pelo lançador isolado e confirme o título da principal. No tutor, abra **Chat lateral** → **Mais opções do chat lateral** → **Soltar em outra janela**.
2. No porte, abre uma segunda janela à direita com o título nativo **Tauri App** e o menu **Summa / Editar / Estudar / Visualizar / Ajuda**. A área de conteúdo permanece branca; o chat ainda aparece docado na principal. No claro a filha continuou assim por mais de 20 segundos. No escuro, os mesmos sintomas persistiram durante toda a passagem de teclado.
3. NVDA+T falou “Tauri App”; as passagens de Tab e Shift+Tab não falaram os controles ou o compositor da filha. Na fiel, a mesma ação carregou e anunciou “Chat lateral” e permitiu percorrer os controles nos dois temas. O resultado não é apenas um nome errado no NVDA: o conteúdo da janela também não carregou na tela.

No código correspondente ao artefato, `casca_sidechat_soltar` chama `WebviewWindowBuilder` e a publicação de “Chat lateral” depende do bootstrap da filha (`publicarTituloLateralSoltado`). A janela nativa chegou a ser criada; não foi verificado se a construção do WebView terminou, se a URL carregou ou se o bootstrap foi executado. Isso não comprova deadlock nem defeito do NVDA. Próximo passo: instrumentar a criação/carregamento da filha no Windows instalado e repetir a soltura com e sem NVDA para isolar o bloqueio.

## Reteste da lateral solta: NSIS de `5dcc2f7`

NSIS do run [49203912248](https://github.com/FariaDev/Experimentos/actions/runs/49203912248) (`5dcc2f7`, `t3/leitores-de-tela`), instalado no lugar do anterior. SHA-256 do instalador: `246F8DBCCC8632805C7F0F46EBC1747AE942B8C76E4DD52A60B4CE5597DDEE21`. SHA-256 do executável instalado: `959A2291F0376CB2F881FCD0F01E960FCCFCF7A93E801A1C5C3C22A42653F3DE`. Mesmo lançador isolado, curso sintético B9, Windows Server 2022 (20348.5622) e NVDA 2026.3.2 AMD64. Apenas o fluxo da lateral foi reavaliado.

| Tema / leitor | Primeira soltura | Retorno à Mesa | Segunda soltura |
|---|---|---|---|
| Claro / NVDA | A lateral sai da principal; a filha carrega com título nativo “Chat lateral”. NVDA+T fala “Chat lateral”; Tab alcança ações e o compositor. [PNG](5dcc2f7/claro-nvda-solta-1.png) | A filha fecha, a lateral volta a ficar docada e NVDA+T fala “Summa — Curso sintético B9”. [PNG](5dcc2f7/claro-nvda-retorno.png) | Mesmo resultado da primeira soltura. [PNG](5dcc2f7/claro-nvda-solta-2.png) · [Fala e teclas](5dcc2f7/claro-nvda.txt) |
| Escuro / NVDA | A lateral sai da principal; a filha carrega em tema escuro com título nativo “Chat lateral”. NVDA+T fala “Chat lateral”; Tab alcança ações e o compositor. [PNG](5dcc2f7/escuro-nvda-solta-1.png) | A filha fecha, a lateral volta a ficar docada e NVDA+T fala “Summa — Curso sintético B9”. [PNG](5dcc2f7/escuro-nvda-retorno.png) | Mesmo resultado da primeira soltura. [PNG](5dcc2f7/escuro-nvda-solta-2.png) · [Fala e teclas](5dcc2f7/escuro-nvda.txt) |
| Claro / sem NVDA | Da lateral [docada](5dcc2f7/claro-sem-nvda-docado.png) para a filha “Chat lateral” com conteúdo e compositor visíveis, sem duplicar a lateral na principal. [PNG](5dcc2f7/claro-sem-nvda-solta-1.png) | “Trazer de volta à Mesa” fecha a filha e restaura a lateral na principal. [PNG](5dcc2f7/claro-sem-nvda-retorno.png) | A filha “Chat lateral” carrega novamente; o processo do NVDA estava ausente antes e depois do ciclo. [PNG](5dcc2f7/claro-sem-nvda-solta-2.png) |

Nos dois temas, Tab/Shift+Tab percorreram as ações da filha, incluindo “Chat lateral novo”, “Mais opções do chat lateral”, “Trazer de volta à Mesa”, “Fechar o chat lateral”, “Atualizar contexto” e “Anexar”. Ao alcançar o compositor por teclado, NVDA anunciou “Mensagem no chat lateral”, `edit`, `multi line`, “Pergunte no lateral…” e `blank`. Isso comprova o acesso ao campo focado por teclado, não que ele receba foco automaticamente ao abrir.

A regressão de janela branca persistente não se reproduziu. O NVDA ainda registrou o anúncio transitório “Tauri App” durante a abertura; depois do carregamento, o título nativo e NVDA+T indicaram “Chat lateral”, com conteúdo e controles acessíveis. A fala foi conferida pelo Speech Viewer e pelo log, não por áudio.

## Reteste do anúncio de abertura e do foco: NSIS de `8047e43`

NSIS do run [49206698509](https://github.com/FariaDev/Experimentos/actions/runs/49206698509) (`8047e43`). SHA-256 do instalador conferido antes da instalação: `313c04b4385b6f75af5a056fb9d85e94532c232aa6849f06c26208552640670d`. Mesmo Windows, NVDA e lançador isolado com o curso sintético B9 do reteste anterior.

| Tema / leitor | Primeira soltura | Retorno à Mesa | Segunda soltura |
|---|---|---|---|
| Claro / NVDA | “Chat lateral” anunciado na abertura; NVDA+Tab não anunciou o compositor. [abertura](8047e43/claro-nvda-solta-1-abertura.png), [foco](8047e43/claro-nvda-solta-1-foco.png), [foco após espera](8047e43/claro-nvda-solta-1-foco-estabilizado.png) | A lateral voltou para a principal; NVDA+T anunciou “Summa — Curso sintético B9”. [PNG](8047e43/claro-nvda-retorno.png) | “Chat lateral” anunciado novamente; NVDA+Tab continuou sem anunciar o compositor como foco. [abertura](8047e43/claro-nvda-solta-2-abertura.png), [foco](8047e43/claro-nvda-solta-2-foco.png), [foco após espera](8047e43/claro-nvda-solta-2-foco-estabilizado.png) · [Log](8047e43/claro-nvda.txt) |
| Escuro / NVDA | “Chat lateral” anunciado na abertura; NVDA+Tab não anunciou o compositor. [abertura](8047e43/escuro-nvda-solta-1-abertura.png), [foco](8047e43/escuro-nvda-solta-1-foco.png), [foco após espera](8047e43/escuro-nvda-solta-1-foco-estabilizado.png) | A lateral voltou para a principal; NVDA+T anunciou “Summa — Curso sintético B9”. [PNG](8047e43/escuro-nvda-retorno.png) | “Chat lateral” anunciado novamente; NVDA+Tab continuou sem anunciar o compositor como foco. [abertura](8047e43/escuro-nvda-solta-2-abertura.png), [foco](8047e43/escuro-nvda-solta-2-foco.png), [foco após espera](8047e43/escuro-nvda-solta-2-foco-estabilizado.png) · [Log](8047e43/escuro-nvda.txt) |
| Claro / sem NVDA | Da lateral [docada](8047e43/claro-sem-nvda-docado.png) para a janela “Chat lateral”, com conteúdo visível e sem duplicar a lateral na principal. [PNG](8047e43/claro-sem-nvda-solta-1-abertura.png) | “Trazer de volta à Mesa” fechou a filha e restaurou a lateral na principal. [PNG](8047e43/claro-sem-nvda-retorno.png) | A filha “Chat lateral” carregou novamente; o processo do NVDA estava ausente antes e depois do ciclo. [PNG](8047e43/claro-sem-nvda-solta-2-abertura.png) |

O anúncio transitório “Tauri App” não apareceu em nenhum dos quatro logs completos (dois ciclos por tema). “Chat lateral” foi anunciado ao abrir, antes de NVDA+Tab.

O foco automático no compositor não foi observado. A primeira consulta com NVDA+Tab anunciou um documento focado, por vezes ainda identificado como “Summa — Curso sintético B9” ou “Summa”. Na repetição após a janela estabilizar, NVDA+Tab anunciou “Chat lateral, document, focused, read only” na primeira e na segunda soltura, nos dois temas. Não houve Tab simples nem clique dentro do compositor antes das consultas. Anúncios espontâneos do campo durante transições não foram contados como resposta a NVDA+Tab.

## Referência de foco automático: Electron fiel v1.5.3

Tag `v1.5.3` (`4ff6c30692485c715875035b96467270b3e2a683`), Electron 45.6.1, Windows Server 2022 (20348.5622), NVDA 2026.3.2 AMD64 e mesmo lançador isolado com o curso sintético B9.

| Tema | Primeira soltura | Retorno à Mesa | Segunda soltura |
|---|---|---|---|
| Claro | “Chat lateral, window” na abertura; NVDA+Tab confirmou foco no compositor. [abertura](fiel-v1.5.3-foco/claro-solta-1-abertura.png), [foco](fiel-v1.5.3-foco/claro-solta-1-foco.png) | A lateral voltou à principal; NVDA+T anunciou “Summa — Curso sintético B9”. [PNG](fiel-v1.5.3-foco/claro-retorno.png) | Mesmo título e foco. [abertura](fiel-v1.5.3-foco/claro-solta-2-abertura.png), [foco](fiel-v1.5.3-foco/claro-solta-2-foco.png) · [Log](fiel-v1.5.3-foco/claro-nvda.txt) |
| Escuro | “Chat lateral, window” na abertura; NVDA+Tab confirmou foco no compositor. [abertura](fiel-v1.5.3-foco/escuro-solta-1-abertura.png), [foco](fiel-v1.5.3-foco/escuro-solta-1-foco.png) | A lateral voltou à principal; NVDA+T anunciou “Summa — Curso sintético B9”. [PNG](fiel-v1.5.3-foco/escuro-retorno.png) | Mesmo título e foco. [abertura](fiel-v1.5.3-foco/escuro-solta-2-abertura.png), [foco](fiel-v1.5.3-foco/escuro-solta-2-foco.png) · [Log](fiel-v1.5.3-foco/escuro-nvda.txt) |

Nas quatro solturas, sem Tab simples nem clique no campo, NVDA+Tab respondeu “Mensagem no chat lateral”, `edit`, `focused`, `multi line`, “Pergunte no lateral…” e `blank`. Ao contrário da fiel, o porte `8047e43` já anunciava “Chat lateral” na abertura, mas NVDA+Tab reportava foco no documento, não no compositor.
