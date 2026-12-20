# Rodada 4 · tarefa 11 · Windows

**Estado: parcial.** Base do porte: `bb477babf9840b037f56a7297fe3ec84dd073d02` (`origin/summa-nativo/fase-1` no clone). Referência: `v1.5.3` (`4ff6c30692485c715875035b96467270b3e2a683`). VM Windows Server 2022.

| Item de PARIDADE.md | Critério da prova | Estado |
| --- | --- | --- |
| Dois painéis de leitura (linha 257 no pedido; linha 263 na base) | Par 1.5.3 × porte em ambos os temas, dois leitores, escala 1× medida e registro do residual de páginas de tamanho variável. | **Diferente:** conteúdo da primeira folha idêntico no recorte dos leitores; segunda folha tem 83 pixels diferentes por tema. |
| Histórico legado (linha 265 no pedido; linha 272 na base) | Par em ambos os temas para listas de conversas, chat lateral e atividades; distinguir a leitura legada do comportamento pós-`74eda511`. | **Diferente:** conversa e lateral recuperados; o porte não encontra a atividade legada que abre na 1.5.3. |

Protocolo: perfis isolados via `scripts/isolamento-captura.mjs`, dados sintéticos, mesma janela lógica, comparação sem realinhamento. Nenhum item fechado e nenhuma alteração de produto.

## Leitores — referência 1.5.3

Electron 45.6.1 / Chromium 156.0.8078.129. Capturas da área web a **1400×850 px CSS e físicos**, DPR 1 (96 DPI efetivos), sem borda nativa. Mesmos PDFs sintéticos, cada um com duas páginas de tamanhos distintos, e ambos os leitores simultâneos a **100%**, tanto no claro como no escuro. O 1× do leitor é ajuste à largura de cada página individualmente, não equivalência 1 px = 1 pt físico.

| Painel (px CSS) | Folha | MediaBox (pt) | Caixa da página (px CSS) | Canvas (px) |
| --- | --- | --- | --- | --- |
| Enunciado (504,5) | 1 | 595×842 | 495×700,484 | 495×701 |
| Enunciado (504,5) | 2 | 480×420 | 495×433,125 | 495×434 |
| Referência (503,5) | 1 | 612×792 | 494×639,281 | 494×640 |
| Referência (503,5) | 2 | 792×480 | 494×299,391 | 494×300 |

## Leitores — pares Windows

Porte: Tauri 2.13.0 / WebView2 159.0.4402.72. Captura física da área cliente **1400×850 a 96 DPI**, conferida com Win32. No porte, o menu do leitor direito mostrou **100%**; os contornos e conteúdos dos dois leitores nas imagens coincidiram com a geometria 1× da referência. Os valores fracionários e o tamanho dos canvases acima são sondas DOM da referência, não medições DOM do porte.

Comparação RGB exata, sem realinhamento, pelo `compare.py` do relatório da rodada anterior (`origin/devin/windows-paridade-visual`). Δ é o maior delta dos canais; caixas são `[x0,y0,x1,y1)`. A janela tem 1.190.000 pixels; o recorte dos leitores `[0,83,1009,850)` tem 773.903.

| Estado | 1.5.3 · Porte · Diff | Janela Δ>0 | Janela Δ>64 | Caixa Δ>0 | Leitores Δ>0 |
| --- | --- | ---: | ---: | --- | ---: |
| Claro, folha 1 | [1.5.3](prova-r4-11-windows/fiel-claro-leitores-1x-p1.png) · [porte](prova-r4-11-windows/porte-claro-leitores-1x-p1.png) · [diff](prova-r4-11-windows/diff-claro-leitores-1x-p1.png) | 3.011 (0,2530%) | 2.103 | [57,8,1383,791) | 0 |
| Claro, folha 2 | [1.5.3](prova-r4-11-windows/fiel-claro-leitores-1x-p2.png) · [porte](prova-r4-11-windows/porte-claro-leitores-1x-p2.png) · [diff](prova-r4-11-windows/diff-claro-leitores-1x-p2.png) | 3.094 (0,2600%) | 2.145 | [57,8,1383,843) | 83 (0,0107%) |
| Escuro, folha 1 | [1.5.3](prova-r4-11-windows/fiel-escuro-leitores-1x-p1.png) · [porte](prova-r4-11-windows/porte-escuro-leitores-1x-p1.png) · [diff](prova-r4-11-windows/diff-escuro-leitores-1x-p1.png) | 3.010 (0,2529%) | 2.290 | [57,8,1383,791) | 0 |
| Escuro, folha 2 | [1.5.3](prova-r4-11-windows/fiel-escuro-leitores-1x-p2.png) · [porte](prova-r4-11-windows/porte-escuro-leitores-1x-p2.png) · [diff](prova-r4-11-windows/diff-escuro-leitores-1x-p2.png) | 5.481 (0,4606%) | 4.720 | [57,8,1400,850) | 83 (0,0107%) |

Na folha 2, os 83 pixels ficam em `[483,834,994,843)` nos dois temas, junto aos marcadores inferiores dos leitores. As diferenças restantes são fora das páginas: a faixa superior, metadados/controles da mesa e, no escuro/folha 2, a área de foco após fechar o menu de zoom. Isso não prova igualdade da janela toda nem atribui as diferenças a rasterização.

## Histórico — referência 1.5.3

Na mesma área web de 1400×850 e DPR 1, os dois temas mostraram “Frações e proporções (legado Claude)” na lista, restauraram a resposta “Uma metade equivale a duas partes de quatro.”, exibiram o cartão “Atividade: Contador legado R4” e recuperaram as falas sintéticas do lateral. A lista mediu **560×217 px**, a coluna de mensagens com a conversa aberta **390×560 px**, o cartão **366×80 px** e o lateral anexado **504×806 px** (caixas CSS iguais nos dois temas).

| Estado | Claro | Escuro |
| --- | --- | --- |
| Lista de sessões | [PNG](prova-r4-11-windows/fiel-claro-historico-lista.png) | [PNG](prova-r4-11-windows/fiel-escuro-historico-lista.png) |
| Conversa aberta | [PNG](prova-r4-11-windows/fiel-claro-historico-aberto.png) | [PNG](prova-r4-11-windows/fiel-escuro-historico-aberto.png) |
| Após acionar “Abrir” no cartão | [PNG](prova-r4-11-windows/fiel-claro-historico-atividade.png) | [PNG](prova-r4-11-windows/fiel-escuro-historico-atividade.png) |
| Lateral anexado | [PNG](prova-r4-11-windows/fiel-claro-historico-lateral.png) | [PNG](prova-r4-11-windows/fiel-escuro-historico-lateral.png) |

## Histórico — pares Windows

Com a mesma matéria e os mesmos registros sintéticos da 1.5.3, o porte encontrou e abriu a conversa Claude em leitura, com a mesma pergunta e resposta. Nos dois apps, o seletor mostrou “Buscar sessões” e a entrada antiga com data e modelo. O lateral recuperou a pergunta “Pergunta lateral antiga: como comparar as frações?” e a resposta “Resposta lateral antiga: compare os denominadores.” O recorte interior do lateral em ambos os apps, `[506,44,1009,850)` (503×806 px), deu **0/405.418 pixels diferentes** em cada tema. O recorte não inclui a coluna da conversa principal.

A atividade é uma divergência funcional: após abrir a mesma conversa, a 1.5.3 exibe o cartão e, ao acioná-lo, “Atividade antiga: 1/2 = 2/4”. O porte exibe “Atividade não encontrada nesta sessão.”; não há botão equivalente para abrir. Portanto a linha “atividade aberta × ausente” compara os resultados disponíveis, não duas atividades abertas. O mesmo cartão foi publicado no formato da 1.5.3 pelo seu próprio `activity-store.cjs`. Após `74eda511`, a loja resolve `legado:<rel>` para o caminho dentro da casca e consulta o índice da pasta original por conversa, em vez de fundir a atividade na lista genérica; esta prova não confirma edição, persistência ou a causa da ausência no Windows.

| Estado | Tema | 1.5.3 · Porte · Diff | Janela Δ>0 | Janela Δ>64 | Caixa Δ>0 |
| --- | --- | --- | ---: | ---: | --- |
| Lista | Claro | [1.5.3](prova-r4-11-windows/fiel-claro-historico-lista.png) · [porte](prova-r4-11-windows/porte-claro-historico-lista.png) · [diff](prova-r4-11-windows/diff-claro-historico-lista.png) | 25.581 (2,1497%) | 7.487 | [57,8,1383,791) |
| Lista | Escuro | [1.5.3](prova-r4-11-windows/fiel-escuro-historico-lista.png) · [porte](prova-r4-11-windows/porte-escuro-historico-lista.png) · [diff](prova-r4-11-windows/diff-escuro-historico-lista.png) | 29.329 (2,4646%) | 6.987 | [57,8,1383,791) |
| Conversa aberta | Claro | [1.5.3](prova-r4-11-windows/fiel-claro-historico-aberto.png) · [porte](prova-r4-11-windows/porte-claro-historico-aberto.png) · [diff](prova-r4-11-windows/diff-claro-historico-aberto.png) | 5.109 (0,4293%) | 3.744 | [57,8,1383,791) |
| Conversa aberta | Escuro | [1.5.3](prova-r4-11-windows/fiel-escuro-historico-aberto.png) · [porte](prova-r4-11-windows/porte-escuro-historico-aberto.png) · [diff](prova-r4-11-windows/diff-escuro-historico-aberto.png) | 5.107 (0,4292%) | 4.127 | [57,8,1383,791) |
| Atividade aberta × ausente | Claro | [1.5.3](prova-r4-11-windows/fiel-claro-historico-atividade.png) · [porte](prova-r4-11-windows/porte-claro-historico-aberto.png) · [diff](prova-r4-11-windows/diff-claro-historico-atividade-ausente.png) | 7.912 (0,6649%) | 6.210 | [57,8,1400,850) |
| Atividade aberta × ausente | Escuro | [1.5.3](prova-r4-11-windows/fiel-escuro-historico-atividade.png) · [porte](prova-r4-11-windows/porte-escuro-historico-aberto.png) · [diff](prova-r4-11-windows/diff-escuro-historico-atividade-ausente.png) | 9.685 (0,8139%) | 6.570 | [57,8,1400,850) |
| Lateral após tentativa de atividade | Claro | [1.5.3](prova-r4-11-windows/fiel-claro-historico-lateral.png) · [porte](prova-r4-11-windows/porte-claro-historico-lateral.png) · [diff](prova-r4-11-windows/diff-claro-historico-lateral.png) | 4.952 (0,4161%) | 3.686 | [57,8,1383,791) |
| Lateral após tentativa de atividade | Escuro | [1.5.3](prova-r4-11-windows/fiel-escuro-historico-lateral.png) · [porte](prova-r4-11-windows/porte-escuro-historico-lateral.png) · [diff](prova-r4-11-windows/diff-escuro-historico-lateral.png) | 4.951 (0,4161%) | 4.046 | [57,8,1383,791) |

## Checagens e lacunas

- Build MSVC no ambiente do VS, `npm run tauri -- build --debug --no-bundle`: `Finished dev profile [unoptimized + debuginfo] target(s) in 3m 24s`; executável produzido e inicializado com WebView2 159.0.4402.72. A tentativa de acesso CDP por porta não abriu; a inicialização por si só não é evidência de paridade.
- `node --test tests/isolamento-captura.test.mjs tests/casca-atividades-legado-lugar.test.mjs tests/casca-atividades-legado-lugar-adocao.test.mjs`: `tests 20`, `pass 20`, `fail 0`. O Windows emitiu `AVISO_SERVE_NAO_VERIFICAVEL: sem lsof/ps para identificar o opencode serve pela base`; a sobrevivência do processo não foi verificada por esse diagnóstico.
- `scripts/provar-atividade-legado-153.mjs`: não passou (`ActivityStoreError: atividade ou versão não encontrada.`).
- `node --test tests/casca-leitor-conversas.test.mjs`: `tests 12`, `pass 12`, `fail 0`. Esse teste não substitui a abertura no WebView2.
- 34 imagens PNG de 1400×850, incluindo 12 mapas de diferenças. Não medidos por DOM no porte: canvases, caixas CSS fracionárias e painel esquerdo no menu de zoom. Não exercitados: outros motores de conversa, edição da atividade e persistência. Nenhum item foi marcado como fechado.
