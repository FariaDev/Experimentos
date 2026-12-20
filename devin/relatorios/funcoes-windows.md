# Funções no Windows — Summa 1.5.3 × porte Tauri

**Estado: parcial.** Escopo: `summa-nativo/fase-1/DEVIN.md` §8, apenas Windows, com dados sintéticos. Base: `fd7790e5a38ffacbb1bd07a22828a9bff5834b37`; VM Windows Server 2022, idioma do sistema `en-US`. Nenhuma mudança no aplicativo nem no checklist de paridade.

## Contagem

- Comparei a primeira abertura (§8.1), as duas formas de informar a pasta dos PDFs durante a criação de matéria (§8.2), a troca para o tema escuro (§8.4, parcial) e a Busca de ações (§8.7). **1 passo divergente, com 2 comportamentos distintos**; a persistência da matéria ainda não foi comparada.
- Capturas: [Electron 1.5.3, PDF aberto na página 1](capturas/funcoes-windows/electron-153-pdf-pagina-1.png), 1560 × 1020 px, 43.138 bytes (área renderizada); [Tauri, etapa PDFs antes de acionar o seletor](capturas/funcoes-windows/tauri-antes-seletor-pasta.png), 1576 × 1028 px, 56.311 bytes.

## Passo divergente — §8.2, escolher a pasta dos PDFs

Com perfil novo, inicie o assistente, pule a explicação, digite `TesouraVioleta`, avance a **PDFs** e clique em **Solte PDFs ou uma pasta aqui ou clique para escolher a pasta…**.

| Summa 1.5.3 instalada | Porte Tauri instalado (NSIS debug) |
| --- | --- |
| Abriu o seletor nativo `Select Folder` (janela Win32 `#32770`, do processo Electron). Cancelei e a primeira abertura continuou na etapa PDFs, ainda com `TesouraVioleta`. | O processo encerrou **2/2** vezes com `app exit: 3221225477` (`0xC0000005`), antes de selecionar uma pasta. Reproduzi em dois perfis novos: por UI Automation em pt-BR e por clique de mouse em en-US. |

Não identifiquei a causa. A captura do porte documenta o controle acionado; a saída do processo, e não a captura, comprova o encerramento.

**Alternativa por arraste, na mesma etapa:** arrastei `TesouraVioleta.pdf` do Explorer para o centro da área de soltar, com mouse, nos dois builds instalados. A 1.5.3 exibiu `1 PDF encontrado · TesouraVioleta.pdf` e habilitou **Continuar**. No porte a janela permaneceu aberta, mas `The PDF folder is missing.` e **Continue** desabilitado permaneceram; o log registrou `solto caminhos=1` e `desk.pdfSoltado "fora dos leitores …"`. O log confirma que o arraste chegou ao porte; não é prova de que a importação pelo leitor da matéria também falhe.

**Release NSIS:** `npm.cmd run tauri -- build --bundles nsis` concluiu o perfil otimizado em 2 min 35 s; instalador de 10,87 MiB, instalação `/S` com retorno `0`. O executável instalado foi distinto do debug (27.174.912 contra 38.869.504 bytes). Em **2/2** perfis virgens isolados, o release encerrou na primeira abertura, antes de qualquer clique, com `app exit: 3221225477` (`0xC0000005`); a última mensagem da casca foi `desk.firstRunDefaults`. Esse resultado **não** confirma que os gestos de seletor/arraste reproduzam em release: não cheguei à etapa PDFs nessas duas aberturas. A causa do encerramento na abertura não foi determinada.

## Execução inicial

- **§8.1 — Electron:** instalei `Summa-Setup-1.5.3.exe` da release `v1.5.3` (`/S` retornou `0`; pacote instalado confirma `1.5.3`). Abri o executável instalado com `isolamento-captura.mjs`, `--user-data-dir` e runtime novo, sem `DESK_TEST`. O assistente abriu em inglês nesta VM `en-US`; mostrou `Português`/`English` e `System`/`Light`/`Dark`. Em perfil isolado novo com `config.json` vazio (`{}`), confirmei que escolher português mudou o texto para `Boas-vindas à Summa.`, como no porte.
- **§8.2 — Electron:** criei `TesouraVioleta` pelo assistente. O nome aparece como aba; persistência após reabrir não medida. A referência usa `LEARNING_DESK_RUNTIME` para isolamento e nesse modo o código desativa a gravação da configuração (`desk/main.cjs`, `persistConfig`); perda de configuração nesse perfil não é um defeito medido da 1.5.3.
- **§8.2 — Release NSIS, persistência com contorno:** cadastrei `TesouraVioleta` via `config.json` em um perfil isolado e incluí o PDF de teste na pasta da matéria. Abriu a aba e a página 1. Fechei pelo botão do app (`app exit: 0`) e reabri a mesma instalação e perfil sem semear novamente; a aba, o PDF e a conversa da matéria voltaram. Isso não valida criar e salvar uma matéria pelo assistente. Em um perfil Electron separado, removi o override de runtime, mas precisei apontar a configuração sintética para o diretório selecionado no segundo boot; não contei esse contorno como teste de persistência de criação na referência.
- **§8.3 — Ambos:** no Electron, o leitor rendeu o texto real da folha 1 (`1 / 4`) e, após rolar, mostrou `4 / 4` e o título da folha 4. No Tauri debug, contornei o assistente com uma matéria `TesouraVioleta` cadastrada em `config.json` isolado e o mesmo PDF sintético na pasta da matéria. A aba e `Page 1 of 4` apareceram com o texto real; no controle de página, digitei `4` e confirmei com Enter: `Page 4 of 4` e `SUMMA WINDOWS - FOLHA 4`. A abertura ocorreu pelo cadastro, não pelo botão **Abrir**; a rolagem no Tauri ainda não foi conferida. Este PDF de entrada não é prova do PDF exportado do item 9.
- **§8.4–5 — Electron:** em Ajustes, trocar de claro para escuro mudou o fundo renderizado para `rgb(22, 22, 22)` na sessão aberta. Caderno e Livros abriram com o estado vazio; GeoGebra mostrou sua barra e carregou um alvo de renderização secundário, mas não conferi a conclusão do carregamento do applet. Plano abriu os controles de tarefas, notas e provas. Ainda sem comparação pareada para esses passos.
- **§8.7 — Ambos:** `Ctrl+K` abriu a Busca, `notebook` retornou a ação `Review notebook` e `Esc` fechou a paleta. No Electron conferi via CDP com a matéria ativa; no porte, na sessão sem matéria, por teclado e UI Automation. Não testei busca de conteúdo na matéria no porte.
- **Porte:** `npm ci` instalou 45 pacotes e reportou 0 vulnerabilidades. WebView2 instalado (retorno `0`). Após provisionar SDK/MSVC e Rust, `npm.cmd run tauri -- build --debug --bundles nsis` sob `VsDevCmd` concluiu (`Finished 1 bundle`); `Summa_0.1.0_x64-setup.exe` instalado com `/S` (retorno `0`). Teste feito com o binário instalado, não `cargo run`.
- **§8.1 — Tauri:** perfil virgem e isolado, `Welcome to Summa` em `en-US`, igual ao idioma inicial observado na 1.5.3. Selecionei `Português do Brasil` e o texto mudou para `Boas-vindas à Summa.`; o controle `Claro` confirmou a seleção.
- **§8.4 — Tauri:** em `Settings → Appearance and notices → Dark`, Ajustes e a aba Livros passaram a escuro sem reiniciar. [Captura do porte, Livros em escuro](capturas/funcoes-windows/tauri-livros-escuro.png), 1576 × 1028 px, 35.364 bytes. Não conferi a volta para claro nem todas as superfícies em ambos.
- **§8.5 — Tauri, sem matéria:** acionei Caderno, GeoGebra e Livros. GeoGebra ficou selecionado na árvore de acessibilidade; Livros mostrou `No books yet`. Não verifiquei o conteúdo do Caderno/GeoGebra nem o Plano, nem concluí a comparação na matéria.
- **§8.10 — Tauri:** o botão Minimizar ocultou a janela e o Windows a restaurou com o conteúdo de Livros intacto. A tela cheia e a comparação com o Electron não foram concluídas.

## A conferir

- **§8.14 — Release NSIS, migração parcial:** sem `SUMMA_NATIVO_CASCA_DIR`, criei uma origem sintética em `%APPDATA%\Mesa de Estudos` sob o perfil isolado. O porte registrou `migração da primeira abertura: 3 arquivos copiados`, criou `Summa Nativo` ao lado e abriu `TesouraVioleta`, página 1. Conferi `config.json`, `estado.json` e `livros/TesouraVioleta.pdf` no destino; o SHA-256 do livro coincidiu e os três arquivos da origem mantiveram seus hashes. A origem era um fixture, não um perfil completo criado pela interface do Electron: ainda falta validar revisões, sessões livres e o teste de edição seguido de reabertura na 1.5.3.
- **§8.15 — Release NSIS:** neguei somente a criação de subpastas no `%APPDATA%` do perfil sintético. O diálogo `Summa Nativo — your data could not be copied` informou que nada foi removido e detalhou `Access is denied. (os error 5)`. Após confirmar o diálogo, `app exit: 1`; não havia pasta `Summa Nativo`. Removi a restrição e reli o resultado da nova abertura: `3 arquivos copiados`, `config.json` no destino e nenhuma pasta temporária restante. Não simulei disco cheio (o roteiro aceita permissão ou espaço).

- 2–6 e 8–11: criação persistente de matéria, comparação de leitura/rolagem de PDF após o assistente, tema, abas, questão no Caderno, tutor/exportação, PDF A4, janela e persistência.
- 12–16: notificações, acessibilidade (NVDA no Windows), migração, falha de cópia, multimonitor e DPI. A VM expõe um monitor (1600 × 1200); isso não substitui o teste com dois monitores físicos e DPI misto.
- 17–21: publicação e atualização de produção (fora de execução nesta VM), notificações e NVDA no instalado, linhas de componentes no Sobre.
- 22: suspensão/retomada e ociosidade. 23: específico de macOS, não se aplica.
