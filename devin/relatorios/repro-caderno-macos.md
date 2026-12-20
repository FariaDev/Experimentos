# Pergunta salva no Caderno — reprodução macOS

## Resultado parcial: Summa 1.5.3 (Electron), tema claro

No macOS 26.6.2 arm64, usei a tag `v1.5.3` (`4ff6c30692485c715875035b96467270b3e2a683`, Electron 45.6.1), sem alteração de código. Base do porte: `6384810d4ce092569d96d52cf860602cc15726dd` de `summa-nativo/fase-1`.

1. Criei um perfil descartável usando `scripts/isolamento-captura.mjs` e o preset `caderno-vazio` para a matéria **Curso Sintético Orion**, sem itens de revisão. Janela lógica 1100 × 700, interface pt-BR, tema claro.
2. Na matéria, enviei “Quanto é 2 + 2?” ao tutor local simulado. Na resposta, cliquei em **Guardar para revisar**, digitei “Questão sintética Orion: quanto é 2 + 2?” em **A questão** e cliquei em **Salvar**. A sugestão automática do fake não era válida; o texto da questão foi digitado manualmente.
3. O Electron informou **Guardado no Caderno de revisão.** e mostrou **Caderno 1** e a questão na revisão. Encerrei pelo ⌘Q e reabri outro processo com o mesmo perfil (sem replantar a semente); ao clicar em **Caderno**, a questão continuava visível. O `review.json` desse runtime, inicialmente ausente, continha a questão na chave do curso após a saída.

Capturas: [logo após salvar](capturas-repro-caderno-macos/fiel-claro-salvo.png) · [após reabrir](capturas-repro-caderno-macos/fiel-claro-reaberto.png).

## Pendente

Porte Tauri e tema escuro; o build do bundle macOS está em andamento. Não houve correção, teste automatizado nem alteração de `PARIDADE.md`.
