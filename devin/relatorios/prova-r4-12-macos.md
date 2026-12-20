# Rodada 4 — Parte B, tarefa 12 — macOS

**Pares publicados; paridade não demonstrada.** Base do porte: `bb477babf9840b037f56a7297fe3ec84dd073d02` (`origin/summa-nativo/fase-1`). Referência somente leitura: `FariaDev/summa`, tag `v1.5.3` (commit `4ff6c306`).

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

Pares em 900 × 650 px, com um runtime limpo por lado e cenário:

| Cenário | Claro | Escuro |
| --- | ---: | ---: |
| Atividade **Explorar o MRUV** no chat | 40.011 (6,8395%) | 42.971 (7,3455%) |
| Card de pergunta no chat (antes da ação) | 21.340 (3,6479%) | 21.401 (3,6583%) |
| Card após **Responder** | 20.986 (3,5874%) | 20.979 (3,5862%) |
| Card após **Concluir** | 52.024 (8,8930%) | 52.022 (8,8926%) |
| Card após **Dispensar** | 22.120 (3,7812%) | 22.088 (3,7757%) |
| Card após **Guardar nota** | 16.632 (2,8431%) | 16.594 (2,8366%) |
| Peça **Busca linear** no iframe em tela cheia | 9.247 (1,5807%) | 9.994 (1,7084%) |
| Folha de `piece-inspect` exibida na janela | 9.833 (1,6809%) | 12.190 (2,0838%) |

A pergunta foi semeada com `opcoesEstadoDosCartoes`; os dois apps exibiram as opções e os botões **Responder** e **Dispensar**. A peça foi publicada pela loja da fiel e por `piece-publish` no porte (sonda `peca12`); o iframe mostra código, vetor, controles e quadro 1/2. É a superfície do documento em tela cheia, não a prova do gesto para expandi-lo pelo card.

A folha de `piece-inspect` veio da fixture fiel `pecas-inspect-main.cjs` e da sonda `pecainspect` do porte, exibida em tamanho natural no mesmo fundo cinza. Nos dois temas a fiel reportou **800 × 156 px** e o porte **800 × 158 px**; as duas folhas mostram dois quadros. O diff compara as janelas, não redimensiona nem recorta os PNGs brutos para igualar suas alturas. A diferença de 2 px permanece observada, sem aceitar paridade.

Nos pares `atividade-chat`, o mesmo pedido acionou `criar_atividade` com a fixture de movimento. A 1.5.3 mostrou o enunciado, o campo de previsão, o controle de aceleração e **Registrar previsão**. Nos dois temas o fake registrou que a chamada criou a atividade no porte, mas a interface mostrou **Atividade não encontrada nesta sessão.** Portanto, o cartão e seus controles não ficaram disponíveis no porte nesse ensaio. O par registra a falha observada, não sua causa.

**Responder** registrou a opção “Por partes” nos dois apps, e **Dispensar** exibiu “Dispensado.” em ambas as janelas. **Concluir** trocou os botões por “Respostas enviadas ao tutor.” nos dois. A resposta subsequente do fake divergiu (“Recebi o resultado do cartão.” na fiel; “Resposta do OpenCode falso:” no porte); o diff também inclui esse texto e a posição de rolagem, não é uma medida isolada do card.

**Guardar nota** mostrou a confirmação “Guardada em Notas/Nota sintética da captura.md.” e o link **Abrir no Caderno** nos dois apps. A prova termina nessa confirmação: não inclui abrir o link, reabrir o app ou comparar o arquivo persistido.

## Checagens

- Build: `Finished 1 bundle at:` … `Summa.app (67.38 MiB)`.
- `node --test tests/isolamento-captura.test.mjs tests/capturar-par-cartoes.test.mjs tests/casca-piece-inspect-captura.test.mjs`: `tests 22` · `pass 22` · `fail 0`. Não é a suíte integral.
