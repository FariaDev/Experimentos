# Rodada 4 · tarefa 10 · Linux

**Estado: parcial — preparação concluída; pares e medições em andamento.**

| Número no pedido e na auditoria | Item solicitado | Linha no `PARIDADE.md` da base `bb477bab` |
| --- | --- | --- |
| 24 | Coluna do Tutor desligado, compositor e faixa Formulário & apoio | 24 |
| 32 | Temas claro e escuro idênticos | 33 |
| 56 | Título e barra de janela do SO | 58 |

As numerações 32 e 56 vêm da auditoria anterior à inserção das notas de reabertura. Nesta base, a linha 32 é “Calculadora na faixa inferior (Bend calcview)” e a linha 56 começa “1100×700 teve 2 falhas/0 avisos nos 2 temas…”, no item de primeira abertura. A prova segue os itens nomeados no pedido.

Referência: cópia de leitura extraída da tag `v1.5.3` de `FariaDev/summa`, commit `4ff6c30692485c715875035b96467270b3e2a683`. Porte: build Linux de `bb477babf9840b037f56a7297fe3ec84dd073d02`, iniciado com `npx tauri build --debug --no-bundle`. Cada ensaio usa um perfil novo validado por `scripts/isolamento-captura.mjs` e um curso vazio sintético, no X11/Xvfb a DPR 1. Nenhum item de paridade foi alterado.
