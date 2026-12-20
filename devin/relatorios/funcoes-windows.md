# Funções no Windows — Summa 1.5.3 × porte Tauri

**Estado: parcial.** Escopo: `summa-nativo/fase-1/DEVIN.md` §8, apenas Windows, com dados sintéticos. Base: `fd7790e5a38ffacbb1bd07a22828a9bff5834b37`; VM Windows Server 2022, idioma do sistema `en-US`. Nenhuma mudança no aplicativo nem no checklist de paridade.

## Contagem

- Comparações concluídas: **0**. Diferenças observadas: **0** (ainda não medido; não implica paridade).
- Capturas: [Electron 1.5.3, PDF aberto na página 1](capturas/funcoes-windows/electron-153-pdf-pagina-1.png), 1560 × 1020 px, 43.138 bytes (área renderizada, sem moldura do SO).

## Execução inicial

- **§8.1 — Electron:** instalei `Summa-Setup-1.5.3.exe` da release `v1.5.3` (`/S` retornou `0`; pacote instalado confirma `1.5.3`). Abri o executável instalado com `isolamento-captura.mjs`, `--user-data-dir` e runtime novo, sem `DESK_TEST`. O assistente abriu com texto em inglês nesta VM `en-US`; mostrou `Português`/`English` e `System`/`Light`/`Dark`. Não uso como divergência sem comparação no porte e sem confirmar a persistência da configuração sob o isolamento.
- **§8.2 — Electron:** criei `TesouraVioleta` pelo assistente. O nome aparece como aba; persistência após reabrir não medida. A referência usa `LEARNING_DESK_RUNTIME` para isolamento e nesse modo o código desativa a gravação da configuração (`desk/main.cjs`, `persistConfig`); perda de configuração nesse perfil não é um defeito medido da 1.5.3.
- **§8.3 — Electron:** arrastei `TesouraVioleta.pdf` (sintético) ao assistente pelo CDP. O leitor rendeu o texto real da folha 1, exibiu `1 / 4` e, após rolar, mostrou `4 / 4` e o título da folha 4. Este PDF de entrada não é prova do PDF exportado do item 9.
- **§8.7 — Electron:** clicar no campo `Search…` e digitar `notebook` retornou `Commands → Review notebook`. O fechamento por `Esc` e o atalho `Ctrl+K` ainda não confirmados.
- **Porte:** `npm ci` instalou 45 pacotes e reportou 0 vulnerabilidades. WebView2 instalado (retorno `0`). Após provisionar SDK/MSVC e Rust, `npm.cmd run tauri -- build --debug --bundles nsis` sob `VsDevCmd` concluiu (`Finished 1 bundle`); `Summa_0.1.0_x64-setup.exe` instalado com `/S` (retorno `0`). Teste feito com o binário instalado, não `cargo run`.
- **§8.1 — Tauri:** perfil virgem e isolado, `Welcome to Summa` em `en-US`, igual ao idioma inicial observado na 1.5.3. Selecionei `Português do Brasil` e o texto mudou para `Boas-vindas à Summa.`; o controle `Claro` confirmou a seleção.
- **§8.2 — Tauri (observação preliminar):** após digitar `TesouraVioleta` no assistente e avançar até a etapa PDFs, acionei `Solte PDFs ou uma pasta aqui ou clique para escolher a pasta…` via UI Automation do Windows. O processo saiu com **3221225477 (`0xC0000005`)**, antes da criação da matéria; causa não determinada. Não conto ainda como diferença pareada: a 1.5.3 concluiu por arraste, não pelo mesmo seletor de pasta.

## A conferir

- 1–11: instalação/assistente, matéria, PDF, tema, abas, Caderno, Busca, tutor/exportação, PDF A4, janela e persistência.
- 12–16: notificações, acessibilidade (NVDA no Windows), migração, falha de cópia, multimonitor e DPI.
- 17–21: publicação e atualização de produção (fora de execução nesta VM), notificações e NVDA no instalado, linhas de componentes no Sobre.
- 22: suspensão/retomada e ociosidade. 23: específico de macOS, não se aplica.
