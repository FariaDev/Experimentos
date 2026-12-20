# Rodada 4 · tarefa 11 · Windows

**Estado: parcial.** Base do porte: `bb477babf9840b037f56a7297fe3ec84dd073d02` (`origin/summa-nativo/fase-1` no clone). Referência: `v1.5.3` (`4ff6c30692485c715875035b96467270b3e2a683`). VM Windows Server 2022.

| Item de PARIDADE.md | Critério da prova | Estado |
| --- | --- | --- |
| Dois painéis de leitura (linha 257 no pedido; linha 263 na base) | Par 1.5.3 × porte em ambos os temas, dois leitores, escala 1× medida e registro do residual de páginas de tamanho variável. | Lado 1.5.3 medido; porta e comparação pendentes. |
| Histórico legado (linha 265 no pedido) | Par em ambos os temas para listas de conversas, chat lateral e atividades; distinguir a leitura legada do comportamento pós-`74eda511`. | Lado 1.5.3 medido; porte e comparação pendentes. |

Protocolo: perfis isolados via `scripts/isolamento-captura.mjs`, dados sintéticos, mesma janela lógica, comparação sem realinhamento. Nenhum item fechado e nenhuma alteração de produto.

## Leitores — referência 1.5.3

Electron 45.6.1 / Chromium 156.0.8078.129. Capturas da área web a **1400×850 px CSS e físicos**, DPR 1 (96 DPI efetivos), sem borda nativa. Mesmos PDFs sintéticos, cada um com duas páginas de tamanhos distintos, e ambos os leitores simultâneos a **100%**, tanto no claro como no escuro. O 1× do leitor é ajuste à largura de cada página individualmente, não equivalência 1 px = 1 pt físico.

| Painel (px CSS) | Folha | MediaBox (pt) | Caixa da página (px CSS) | Canvas (px) |
| --- | --- | --- | --- | --- |
| Enunciado (504,5) | 1 | 595×842 | 495×700,484 | 495×701 |
| Enunciado (504,5) | 2 | 480×420 | 495×433,125 | 495×434 |
| Referência (503,5) | 1 | 612×792 | 494×639,281 | 494×640 |
| Referência (503,5) | 2 | 792×480 | 494×299,391 | 494×300 |

Capturas: [claro, folha 1](prova-r4-11-windows/fiel-claro-leitores-1x-p1.png) · [claro, folha 2](prova-r4-11-windows/fiel-claro-leitores-1x-p2.png) · [escuro, folha 1](prova-r4-11-windows/fiel-escuro-leitores-1x-p1.png) · [escuro, folha 2](prova-r4-11-windows/fiel-escuro-leitores-1x-p2.png). Sem veredito de paridade até medir o porte.

## Histórico — referência 1.5.3

Na mesma área web de 1400×850 e DPR 1, os dois temas mostraram “Frações e proporções (legado Claude)” na lista, restauraram a resposta “Uma metade equivale a duas partes de quatro.”, exibiram o cartão “Atividade: Contador legado R4” e recuperaram as falas sintéticas do lateral. A lista mediu **560×217 px**, a coluna de mensagens com a conversa aberta **390×560 px**, o cartão **366×80 px** e o lateral anexado **504×806 px** (caixas CSS iguais nos dois temas).

| Estado | Claro | Escuro |
| --- | --- | --- |
| Lista de sessões | [PNG](prova-r4-11-windows/fiel-claro-historico-lista.png) | [PNG](prova-r4-11-windows/fiel-escuro-historico-lista.png) |
| Conversa aberta | [PNG](prova-r4-11-windows/fiel-claro-historico-aberto.png) | [PNG](prova-r4-11-windows/fiel-escuro-historico-aberto.png) |
| Após acionar “Abrir” no cartão | [PNG](prova-r4-11-windows/fiel-claro-historico-atividade.png) | [PNG](prova-r4-11-windows/fiel-escuro-historico-atividade.png) |
| Lateral anexado | [PNG](prova-r4-11-windows/fiel-claro-historico-lateral.png) | [PNG](prova-r4-11-windows/fiel-escuro-historico-lateral.png) |

## Checagens e lacunas

- Build MSVC no ambiente do VS, `npm run tauri -- build --debug --no-bundle`: `Finished dev profile [unoptimized + debuginfo] target(s) in 3m 24s`; executável produzido e inicializado com WebView2 159.0.4402.72. A tentativa de acesso CDP por porta não abriu; a inicialização por si só não é evidência de paridade.
- `node --test tests/isolamento-captura.test.mjs tests/casca-atividades-legado-lugar.test.mjs tests/casca-atividades-legado-lugar-adocao.test.mjs`: `tests 20`, `pass 20`, `fail 0`. O Windows emitiu `AVISO_SERVE_NAO_VERIFICAVEL: sem lsof/ps para identificar o opencode serve pela base`; a sobrevivência do processo não foi verificada por esse diagnóstico.
- `scripts/provar-atividade-legado-153.mjs`: não passou (`ActivityStoreError: atividade ou versão não encontrada.`).
