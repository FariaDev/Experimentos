# Pergunta salva no Caderno — reprodução no Windows

**Estado: parcial.** Escopo: Windows Server 2022, porte Tauri na base `6384810d` e Electron da tag `v1.5.3` (`4ff6c306`). Sem mudança no aplicativo ou nos critérios de paridade.

A primeira rodada (`devin/funcoes-windows`, §8.6) registrou confirmação de salvamento nos dois apps e a pergunta no arquivo `estudo/review.json` do porte, mas `Review 0` após reabrir; na 1.5.3 a pergunta reapareceu. Este é o resultado anterior, ainda não reproduzido nesta rodada.

### Electron 1.5.3 — claro e escuro

1. Lancei a tag com `isolamento-captura.mjs`, perfil próprio, matéria `Materia Sintetica Violeta` pré-cadastrada e OpenCode fake local (sem conta externa). Não semeei revisões.
2. Após o tutor responder, abri **Save for review** no marcador da resposta, preenchi **The question** com `Questao sintetica violeta: quanto e 2 + 2?` e cliquei em **Save**. O fake não forneceu uma sugestão estruturada; preenchi a pergunta manualmente.
3. Abri **Notebook**. Antes de fechar o processo, havia `Notebook 1`, `For today 1 of 1` e a pergunta. O arquivo `review.json` do runtime da 1.5.3 continha o item sob `materia-sintetica`.
4. Fechei a janela (processo saiu com código `0`), relancei com o mesmo perfil, sem ressemear, e abri **Notebook**: `Notebook 1`, `For today 1 of 1` e a mesma pergunta.

Capturas da área renderizada (1560 × 1020): claro [antes](capturas/repro-caderno-windows/electron-claro-antes.png) / [após relançar](capturas/repro-caderno-windows/electron-claro-depois.png); escuro [antes](capturas/repro-caderno-windows/electron-escuro-antes.png) / [após relançar](capturas/repro-caderno-windows/electron-escuro-depois.png). As duas execuções usaram perfis independentes.

O ensaio do porte está pendente.
