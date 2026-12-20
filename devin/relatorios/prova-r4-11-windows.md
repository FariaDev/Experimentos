# Rodada 4 · tarefa 11 · Windows

**Estado: parcial.** Base do porte: `bb477babf9840b037f56a7297fe3ec84dd073d02` (`origin/summa-nativo/fase-1` no clone). Referência: `v1.5.3` (`4ff6c30692485c715875035b96467270b3e2a683`). VM Windows Server 2022.

| Item de PARIDADE.md | Critério da prova | Estado |
| --- | --- | --- |
| Dois painéis de leitura (linha 257 no pedido) | Par 1.5.3 × porte em ambos os temas, dois leitores, escala 1× medida e registro do residual de páginas de tamanho variável. | A medir. |
| Histórico legado (linha 265 no pedido) | Par em ambos os temas para listas de conversas, chat lateral e atividades; distinguir a leitura legada do comportamento pós-`74eda511`. | A medir. |

Protocolo: perfis isolados via `scripts/isolamento-captura.mjs`, dados sintéticos, mesma janela lógica, comparação sem realinhamento. Nenhum item fechado e nenhuma alteração de produto.
