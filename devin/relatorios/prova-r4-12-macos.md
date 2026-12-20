# Rodada 4 — Parte B, tarefa 12 — macOS

**Parcial.** Base do porte: `bb477babf9840b037f56a7297fe3ec84dd073d02` (`origin/summa-nativo/fase-1`). Referência somente leitura: `FariaDev/summa`, tag `v1.5.3` (commit `4ff6c306`).

Os números 341 e 993 são os da auditoria; na base usada, as entradas correspondentes estão em `summa-nativo/fase-1/PARIDADE.md:349` e `:1004`. A documentação de repasse e os resumos das rodadas 1–3 foram consultados; `orq5/plano-reabertos-20-12.md` não está versionado nesta base. Nenhum item foi marcado como fechado.

## Método

macOS 26.6.2 (25G83), arm64. Tela 1600 × 1200, escala 1×. Porte executado de `Summa.app`, gerado por `npm run tauri build -- --debug --bundles app`, sem alterações no app. Fiel executada a partir de uma cópia de `desk` da tag, com Electron 45.6.1. Runtimes e perfis descartáveis separados via `isolamento-captura.mjs`, com a matéria sintética **Estudo (B.1)** e fake OpenCode local, sem provedor real.

Os PNGs de janela foram obtidos pelo WindowServer (`screencapture -x -o -l`), sem redimensionar nem recortar. Cada comparação usa janelas de **900 × 650 pontos = 900 × 650 px**, 585.000 pixels. A contagem é exata em RGBA decodificado: qualquer canal diferente marca o pixel em rosa no diff. Não há tolerância, descarte de antialiasing ou alinhamento posterior. A imagem simultânea é uma captura da tela inteira útil para verificar o momento, não entra na contagem.

## Linha 341 — streaming e coluna do Tutor

A mesma pergunta sintética acionou a mesma resposta longa pelo SSE, com Markdown, código e KaTeX inline e em bloco. As duas janelas aparecem na mesma captura durante o turno: fiel acima à direita (inativa) e porte abaixo à esquerda (ativo). Nas duas, são visíveis o título da sessão, o chip `automático`, o estado de pensamento, a resposta em formação e o botão **Parar**. Em ambos os temas os dois fakes registraram a pergunta.

| Tema | Antes do envio | Durante o streaming | Resposta concluída | Prova simultânea |
| --- | ---: | ---: | ---: | --- |
| Claro | 10.727 (1,8337%) | 65.095 (11,1274%) | 21.816 (3,7292%) | [duas janelas](prova-r4-12-macos/341-claro-stream-simultaneo.png) |
| Escuro | 10.718 (1,8321%) | 64.658 (11,0526%) | 21.751 (3,7181%) | [duas janelas](prova-r4-12-macos/341-escuro-stream-simultaneo.png) |

**Diferenças nos dois temas.** A amostra em voo não força o mesmo token nem o mesmo segundo: ambos mostram o Passo 3, mas em pontos diferentes. Também entram na conta título ativo/inativo, foco do compositor e tooltip na fiel. Os pares concluídos reduzem a diferença mas não atingem 0%. O botão **Parar** foi observado, não acionado.

## Linha 993 — atividades, peças e cards

Pares nos dois temas em andamento; ainda não há resultado.
