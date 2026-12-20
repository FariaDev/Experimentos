# Rodada 4 — tarefa 12 no Windows

**Estado: parcial (checkpoint de preparação).** Somente Windows Server 2022; referência Summa 1.5.3, tag `v1.5.3` (commit `4ff6c306`), porte Tauri na base `bb477bab` de `summa-nativo/fase-1`.

| PARIDADE.md | Evidência ainda necessária |
| --- | --- |
| Linha 341 — streaming e coluna do Tutor | Pares de turno parcial já renderizado, Markdown e KaTeX inline/bloco, sessão, chip, “pensando” e Parar; ambas as janelas visíveis, nos dois temas. |
| Linha 993 — atividades, peças e cards | Pares de atividade no chat/cartão, peça com runtime limpo, `piece-inspect` e iframe em tela; ações de responder, dispensar, concluir e guardar nota, nos dois temas. |

Os relatórios [Windows, rodada 1](https://github.com/FariaDev/Experimentos/blob/devin/windows-paridade-visual/devin/relatorios/windows-paridade-visual.md) e [Windows, rodada 3](https://github.com/FariaDev/Experimentos/blob/devin/fechados-cedo-windows/devin/relatorios/fechados-cedo-windows.md) orientam a reprodução, mas não substituem novos pares. O relatório da rodada 1 só mostra a resposta concluída; o da rodada 3 captura card inicial/respondido e registra falha ao abrir uma atividade **legada**, um cenário diferente de publicação em sessão ativa.

`npm ci` e `npm run build` produziram o frontend Tauri. A VM não tinha Cargo/MSVC nem o runtime WebView2 pronto; preparando o ambiente para a execução nativa. Não há medições pixel a pixel nem veredito de paridade neste checkpoint. Nenhum código do aplicativo, critério ou marcação de paridade foi alterado.
