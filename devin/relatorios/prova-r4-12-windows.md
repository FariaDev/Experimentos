# Rodada 4 — tarefa 12 no Windows

**Estado: parcial; sem veredito para as linhas 341 e 993.** Somente Windows Server 2022; referência Summa 1.5.3, tag `v1.5.3` (commit `4ff6c306`), porte Tauri na base `bb477bab` de `summa-nativo/fase-1`.

| PARIDADE.md | Evidência ainda necessária |
| --- | --- |
| Linha 341 — streaming e coluna do Tutor | Pares de turno parcial já renderizado, Markdown e KaTeX inline/bloco, sessão, chip, “pensando” e Parar; ambas as janelas visíveis, nos dois temas. |
| Linha 993 — atividades, peças e cards | Pares de atividade no chat/cartão, peça com runtime limpo, `piece-inspect` e iframe em tela; ações de responder, dispensar, concluir e guardar nota, nos dois temas. |

Os relatórios [Windows, rodada 1](https://github.com/FariaDev/Experimentos/blob/devin/windows-paridade-visual/devin/relatorios/windows-paridade-visual.md) e [Windows, rodada 3](https://github.com/FariaDev/Experimentos/blob/devin/fechados-cedo-windows/devin/relatorios/fechados-cedo-windows.md) orientam a reprodução, mas não substituem novos pares. O relatório da rodada 1 só mostra a resposta concluída; o da rodada 3 captura card inicial/respondido e registra falha ao abrir uma atividade **legada**, um cenário diferente de publicação em sessão ativa.

`npm ci`, `npm run build` e o build nativo Tauri em modo debug (no ambiente de desenvolvimento do Visual Studio) concluíram. As duas aplicações subiram em perfis separados pelo `isolamento-captura.mjs`, com a matéria fictícia **Cálculo Sintético**. O processo do WebView2 Fixed Version `159.0.4402.72` iniciou, mas sem expor a porta CDP solicitada; a automação parou com `Error: Sem CDP porte`. Isso limita a captura, não indica divergência do aplicativo.

No tema claro da 1.5.3, durante o streaming sintético, o DOM registrou o botão Parar visível, 248 caracteres na área de mensagens, dois elementos KaTeX e um deles em bloco. A janela estava em 1100×700 px nessa tentativa, mas o Docker Desktop encobriu parte da imagem; a captura foi descartada. O monitor virtual só ofereceu 1600×1200 px, insuficiente para dispor lado a lado duas janelas com largura mínima de 900 px sem sobreposição.

Não há pares válidos, PNGs de diff nem percentuais de pixels divergentes. O streaming no tema escuro e os cenários de atividades, cards e peças seguem sem prova. Nenhum código do aplicativo, critério ou marcação de paridade foi alterado.
