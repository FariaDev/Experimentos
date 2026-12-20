# Pergunta salva no Caderno — reprodução no Windows

**Resultado: não reproduzido nas condições verificadas.** No Windows Server 2022 Standard x64 (build 20348), a pergunta reapareceu após fechar e reabrir os dois apps, tanto em claro quanto em escuro. Porte Tauri na base `6384810d` e Electron da tag `v1.5.3` (`4ff6c306`). Sem mudança no aplicativo ou nos critérios de paridade.

A primeira rodada (`devin/funcoes-windows`, §8.6) registrou confirmação de salvamento nos dois apps e a pergunta no arquivo `estudo/review.json` do porte, mas `Review 0` após reabrir; na 1.5.3 a pergunta reapareceu. Este é o resultado anterior, ainda não reproduzido nesta rodada.

### Electron 1.5.3 — claro e escuro

1. Lancei a tag com `isolamento-captura.mjs`, perfil próprio, matéria `Materia Sintetica Violeta` pré-cadastrada e OpenCode fake local (sem conta externa). Não semeei revisões.
2. Após o tutor responder, abri **Save for review** no marcador da resposta, preenchi **The question** com `Questao sintetica violeta: quanto e 2 + 2?` e cliquei em **Save**. O fake não forneceu uma sugestão estruturada; preenchi a pergunta manualmente.
3. Abri **Notebook**. Antes de fechar o processo, havia `Notebook 1`, `For today 1 of 1` e a pergunta. O arquivo `review.json` do runtime da 1.5.3 continha o item sob `materia-sintetica`.
4. Fechei a janela (processo saiu com código `0`), relancei com o mesmo perfil, sem ressemear, e abri **Notebook**: `Notebook 1`, `For today 1 of 1` e a mesma pergunta.

Capturas da área renderizada (1560 × 1020): claro [antes](capturas/repro-caderno-windows/electron-claro-antes.png) / [após relançar](capturas/repro-caderno-windows/electron-claro-depois.png); escuro [antes](capturas/repro-caderno-windows/electron-escuro-antes.png) / [após relançar](capturas/repro-caderno-windows/electron-escuro-depois.png). As duas execuções usaram perfis independentes.

### Porte Tauri — claro e escuro

- Compilei o executável Windows otimizado com `npm.cmd run tauri -- build --no-bundle` sob `VsDevCmd` x64, Windows SDK 10.0.26100.0, e rodei com WebView2 159.0.4402.72. O primeiro build, iniciado ainda durante a instalação do SDK, falhou com `LINK : fatal error LNK1181: cannot open input file 'kernel32.lib'`. Com o SDK disponível: ``Finished `release` profile [optimized] target(s) in 3m 23s``.
- Repeti o fluxo da 1.5.3 em dois perfis isolados, um por tema, usando UI Automation no aplicativo real. O porte registrou `Saved to the Review notebook.` e mostrou `Notebook 1`, `Review 1` e a pergunta na fila. Saí com Alt+F4 (o log registrou `desk.casca-save-flush`), relancei no mesmo perfil sem ressemear e abri **Notebook**: a mesma contagem e a mesma pergunta apareceram.
- `estudo/review.json` conservou o item sob `materia-sintetica` e seu conteúdo byte a byte em ambos os perfis. `estudo/review-schedule.json` também ficou byte a byte idêntico antes e depois dentro de cada perfil.

Capturas da área cliente (1560 × 1020): claro [antes](capturas/repro-caderno-windows/tauri-claro-antes.png) / [após relançar](capturas/repro-caderno-windows/tauri-claro-depois.png); escuro [antes](capturas/repro-caderno-windows/tauri-escuro-antes.png) / [após relançar](capturas/repro-caderno-windows/tauri-escuro-depois.png).

### Porte Tauri instalado via NSIS — claro e escuro

- Compilei também o instalador `Summa_0.1.0_x64-setup.exe` da mesma base (`6384810d`); o empacotamento terminou com `Finished 1 bundle` (10,86 MiB). Instalei-o em uma pasta isolada e executei o binário instalado, não o executável da pasta de build.
- Em dois novos perfis sintéticos, repeti o salvamento no Caderno, fechei com Alt+F4 e relancei sem ressemear. Nos dois temas, a UI Automation encontrou `Open the Review notebook — 1 item` no novo processo e a mesma pergunta ao abrir o Caderno. Os hashes de `estudo/review.json` e `estudo/review-schedule.json` permaneceram iguais antes e depois em cada perfil.

Capturas da área cliente (1560 × 1020): claro [antes](capturas/repro-caderno-windows/tauri-nsis-claro-antes.png) / [após relançar](capturas/repro-caderno-windows/tauri-nsis-claro-depois.png); escuro [antes](capturas/repro-caderno-windows/tauri-nsis-escuro-antes.png) / [após relançar](capturas/repro-caderno-windows/tauri-nsis-escuro-depois.png).

### Histórico e limites

- O relatório Windows anterior usou o instalador NSIS release da base `fd7790e5` e registrou a questão no disco, mas não na UI. Nesta rodada, o item reapareceu também com NSIS, o que descarta a presença do instalador como condição suficiente para o sintoma na base atual e nos perfis testados. A diferença de base e de perfil impede afirmar que a divergência anterior foi corrigida.
- No porte atual, `casca-real/src/review.mjs` (`saveReview`) passa o ID da matéria ao host; `casca-real/estudo-shim.mjs` (`reviewSaveOp` / `escreverItensReview`) grava nesse escopo. O boot em `casca-real/shim-boot.mjs` (`init` → `enriquecerB7`) lê pelo ID da matéria; ao abrir o Caderno, `refresh` consulta `studyReviewToday`, que sincroniza a agenda da matéria atual. Nesta execução o log confirmou a matéria sintética e as chamadas a `studyReviewToday`, e a UI e o disco concordaram. **Causa da divergência anterior não confirmada.**
- Não testei migração de perfis, provedor real, Linux ou macOS nesta sessão. O isolamento usou perfis distintos e dados sintéticos; a verificação automática de processos remanescentes do tutor não estava disponível no Windows (`AVISO_SERVE_NAO_VERIFICAVEL`). Nenhum item de paridade foi fechado. Não houve correção, teste de regressão nem suíte de código nesta fatia de reprodução.
