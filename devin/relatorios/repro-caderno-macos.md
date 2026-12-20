# Pergunta salva no Caderno — reprodução macOS

**Não reproduzido no macOS no cenário testado.** A questão apareceu no Caderno imediatamente após salvar e voltou depois de encerrar e reabrir o app, tanto no porte quanto na 1.5.3, nos temas claro e escuro.

## Ambiente e roteiro

- macOS 26.6.2 arm64, interface pt-BR, janela lógica de 1100 × 700.
- **1.5.3:** checkout local da tag `v1.5.3` (`4ff6c30692485c715875035b96467270b3e2a683`), Electron 45.6.1, sem alteração de código.
- **Porte:** `6384810d4ce092569d96d52cf860602cc15726dd` de `summa-nativo/fase-1`. Com Node 24.21.0 e Rust 1.99.0, executei `npm ci` e `npm run tauri build -- --debug --bundles app` em `summa-nativo/tauri`. O build terminou com `Finished 1 bundle at:`, e o ensaio lançou `Summa.app/Contents/MacOS/summa-nativo-tauri` de dentro do bundle debug.

1. Para cada combinação app × tema, criei um perfil separado com `scripts/isolamento-captura.mjs` e o preset `caderno-vazio` para **Curso Sintético Orion**, sem semear itens de revisão. Conferi o marcador sintético antes dos lançamentos e nas janelas capturadas.
2. Na matéria, enviei “Quanto é 2 + 2?” ao tutor local simulado (`testes-fakes/fake-opencode.mjs`), que retornou “Resposta sintética Orion: 2 + 2 = 4.” Na resposta, acionei **Guardar para revisar**, digitei “Questão sintética Orion: quanto é 2 + 2?” em **A questão** e acionei **Salvar**. A sugestão automática do fake não era válida; o texto da questão foi preenchido manualmente, sem referência.
3. Abri **Caderno**. Encerrei pelo ⌘Q, confirmei a saída do processo (código 0) e relancei o mesmo binário em outro processo, com o mesmo perfil, sem replantar a semente. Na mesma matéria, abri **Caderno** novamente.

## Resultado e evidências

Nos quatro ensaios, o app confirmou **Guardado no Caderno de revisão.**; a aba mostrou **Caderno 1** e a revisão mostrou a pergunta. O arquivo de revisão, inicialmente ausente, passou a conter exatamente uma questão em `curso-sintetico-orion` e manteve esse item depois da reabertura: `review.json` na 1.5.3 e `estudo/review.json` no porte, relativos a seus runtimes isolados.

| App / tema | Logo após salvar | Após reabrir |
| --- | --- | --- |
| Electron 1.5.3 / claro | [Caderno 1 e questão](capturas-repro-caderno-macos/fiel-claro-salvo.png) | [Caderno 1 e questão](capturas-repro-caderno-macos/fiel-claro-reaberto.png) |
| Electron 1.5.3 / escuro | [Caderno 1 e questão](capturas-repro-caderno-macos/fiel-escuro-salvo.png) | [Caderno 1 e questão](capturas-repro-caderno-macos/fiel-escuro-reaberto.png) |
| Tauri / claro | [Caderno 1 e questão](capturas-repro-caderno-macos/porte-claro-salvo.png) | [Caderno 1 e questão](capturas-repro-caderno-macos/porte-claro-reaberto.png) |
| Tauri / escuro | [Caderno 1 e questão](capturas-repro-caderno-macos/porte-escuro-salvo.png) | [Caderno 1 e questão](capturas-repro-caderno-macos/porte-escuro-reaberto.png) |

As oito capturas são da janela do app, sem a área de trabalho, a 1100 × 700 px. O ensaio é de persistência funcional, não de equivalência de pixels.

## Relação com a primeira rodada

Em `fd7790e5`, o relatório [Linux](https://github.com/FariaDev/Experimentos/blob/devin/funcoes-linux/devin/relatorios/funcoes-linux.md) registrou Caderno vazio e erros em `reviewCore.maxItems` e `statsCore.dayNumber`; o [Windows](https://github.com/FariaDev/Experimentos/blob/devin/funcoes-windows/devin/relatorios/funcoes-windows.md) registrou a questão gravada no disco, mas não mostrada após reabrir o release. Nenhum desses sintomas foi observado nos quatro ensaios macOS.

Para a investigação: `casca-real/shim-boot.mjs` (`obterEstudoB7`) guarda a instância que recebe os núcleos publicados pelo renderer; o commit `49971fd9` adiou o ciclo inicial de visibilidade até `DOMContentLoaded` para evitar guardar núcleos vazios. Esse commit **já é ancestral tanto de `fd7790e5` quanto de `6384810d`**, portanto sua presença não explica a diferença observada entre as rodadas. Não há causa nova confirmada com este ensaio.

Não foram testados o bundle release/DMG no macOS, dados migrados, provedor real nem outros sistemas. Sem correção, novo teste automatizado ou alteração de `PARIDADE.md`.
