# Paridade visual no Windows — tarefa 1

**Estado: parcial; ao menos um estado de cada um dos 8 itens explícitos medido nos dois temas, sem fechar nenhum item.** Base do porte: `fd7790e5a38ffacbb1bd07a22828a9bff5834b37` (`summa-nativo/fase-1` no início da tarefa), build local Tauri debug/MSVC com WebView2 159.0.4402.72. Referência: Summa Electron `v1.5.3` (`4ff6c306`, Electron 45.6.1 / Chromium 156.0.8078.129). Plataforma: Windows Server 2022, tela 1600×1200 e 96 DPI (100%).

## Itens explícitos [~] na base

| PARIDADE.md | Item | Claro | Escuro |
| --- | --- | --- | --- |
| L64 | Menu nativo do SO e atalhos (B.9) | Menu raiz medido | Menu raiz medido |
| L132 | Geometria de janela do SO (B.9) | Maximizar/restaurar em um monitor | Maximizar/restaurar em um monitor |
| L230 | Seleção de texto e tinta | Seleção no PDF; tinta pendente | Seleção no PDF; tinta pendente |
| L269 | Tutor real sobre a casca (B.3) | Resposta Markdown concluída via fake | Resposta Markdown concluída via fake |
| L286 | Host OpenCode | Popover de modelos com fake | Popover de modelos com fake |
| L367 | Foto por celular (subitem) | Popover parado, sem QR/URL | Popover parado, sem QR/URL |
| L489 | Sidechat e passividade | Lateral anexado vazio | Lateral anexado vazio |
| L1001 | Caderno e anotações de curso (B.7) | Revisão e Notas vazias | Revisão e Notas vazias |

Entradas complementares fora da listagem de caixas: indexação de PDF/arXiv (L1731), revisão “vencendo hoje” (L1764) e fullscreen (L1955), ainda sem captura nesta etapa; cofre real (L1614) e equivalência dos testes `verify:flow` × `test:janela` (L2077) não têm uma tela própria para comparar.

## Menu nativo (B.9) — menu raiz pelo botão ≡

As janelas tinham **1100×700 px**, mesma origem visível (63,62), com um curso sintético e sem a semente B.7. O foco estava na janela de destino. O caminho da 1.5.3 foi a cópia de trabalho isolada da tag; os dois hosts usaram tutor fake, sem conta real.

| Tema | Fiel | Porte | Heatmap da janela / região do menu | Janela, Δ>0 | Região, Δ>0 | Região, Δ>64 |
| --- | --- | --- | --- | ---: | ---: | ---: |
| Claro | [menu](windows-paridade-visual/fiel-claro-menu.png) | [menu](windows-paridade-visual/porte-claro-menu.png) | [janela](windows-paridade-visual/diff-claro-menu.png) / [região](windows-paridade-visual/diff-claro-menu-recorte.png) | 29.038/770.000 (3,7712%) | 23.713/65.535 (36,1837%) | 1.895 |
| Escuro | [menu](windows-paridade-visual/fiel-escuro-menu.png) | [menu](windows-paridade-visual/porte-escuro-menu.png) | [janela](windows-paridade-visual/diff-escuro-menu.png) / [região](windows-paridade-visual/diff-escuro-menu-recorte.png) | 32.865/770.000 (4,2682%) | 27.455/65.535 (41,8936%) | 9.687 |

`Δ` é o maior delta absoluto dos três canais RGB, sem realinhamento nem tolerância para `Δ>0`; a região fixa do menu é `[x=0..254, y=28..284]`. No heatmap, vermelho significa pixel diferente; o fundo é a referência escurecida. A comparação da janela toda também inclui a moldura e o relógio da sessão (minutos diferentes), não só o menu.

No escuro, o contorno do fundo claro do popup (mínimo RGB > 180 dentro da vizinhança do menu) mede **122×164 px** na fiel (`x=13..134, y=36..199`) e **139×116 px** no porte (`x=13..151, y=36..151`): mesmo topo/esquerda, **+17 px de largura e −48 px de altura**. O popup permanece claro nos dois temas e tem cantos arredondados e sombra mais extensa na fiel, contra contorno retangular e espaçamento vertical mais compacto no porte. Os cinco rótulos — Summa, Editar, Estudar, Visualizar, Ajuda — são iguais, na mesma ordem e sem quebra de linha. O primeiro rótulo começa 13 px acima no porte; “Ajuda” começa 40 px acima (primeiros pixels escuros dos rótulos no escuro). Não é só diferença na borda de glifo. Submenus e aceleradores ainda não exercitados.

Controles de Mesa com menu fechado, para distinguir resíduos fora do popup: claro [fiel](windows-paridade-visual/fiel-claro-mesa.png), [porte](windows-paridade-visual/porte-claro-mesa.png), [diff](windows-paridade-visual/diff-claro-mesa.png), 8.743/770.000; escuro [fiel](windows-paridade-visual/fiel-escuro-mesa.png), [porte](windows-paridade-visual/porte-escuro-mesa.png), [diff](windows-paridade-visual/diff-escuro-mesa.png), 11.381/770.000. Esse controle não mede restauração de janela.

## Geometria, Caderno, Sidechat e OpenCode

Capturas e heatmaps em [`windows-paridade-visual/`](windows-paridade-visual/): para cada sufixo abaixo, `fiel-{claro,escuro}-<sufixo>.png`, `porte-{claro,escuro}-<sufixo>.png` e `diff-{claro,escuro}-<sufixo>[-recorte].png`. Coordenadas das regiões em pixels da janela, com limites finais exclusivos.

| Estado (sufixo) | Janela claro / escuro: Δ>0 | Recorte claro / escuro: Δ>0 | Onde aparece e efeito no texto |
| --- | ---: | ---: | --- |
| Geometria `maximizada` | 7.185 / 7.269 de 1.856.000 | — | Ambas passaram de `(63,62) 1100×700` a `(0,0) 1600×1160` ao clicar maximizar: **0 px** de diferença de posição/tamanho. Resíduo visual inclui barra, moldura e hora de sessão não congelada; sem nova quebra observada. |
| Geometria `restaurada` | 8.238 / 8.323 de 770.000 | — | Clique em restaurar trouxe as quatro janelas de volta a `(63,62) 1100×700`, **0 px** de diferença. Não é prova de reabertura, arraste, hotplug ou DPI misto. |
| Caderno, Revisão vazia (`caderno`) | 5.248 / 5.333 de 770.000 | 137 / 137 de 462.480 | Recorte `[1,43,706,699]`; diferenças dos contadores “0” no cabeçalho (`[549,56,644,69]`, 95×13 px). Mensagem “Nada guardado ainda”, texto abaixo e quebras iguais. |
| Caderno, Notas vazias (`caderno-notas`) | 5.242 / 5.327 de 770.000 | 131 / 131 de 462.480 | Mesmo recorte; contadores (`[548,56,644,69]`, 96×13 px). A instrução sobre guardar uma nota fica em uma linha nos dois. Sem criação, tinta, reabertura ou itens para revisar. |
| Sidechat anexado e vazio (`sidechat`) | 5.108 / 5.195 de 770.000 | **0 / 0** de 233.536 | Recorte `[352,43,708,699]`: título “Chat lateral”, chip “OpenCode”, placeholder e controles pixel a pixel iguais. Os resíduos da janela estão fora do lateral. Sem teste da janela solta, troca de sessão ou aviso de passividade. |
| OpenCode, seletor de modelos (`opencode`) | 14.811 / 13.447 de 770.000 | 9.221 / 7.033 de 151.620 | Recorte `[710,101,1090,500]`, diferença limitada a `[710,101,1090,291]`, 380×190 px: topo do popover, busca, aviso de conta, cartão “Automático” e cabeçalho “OpenCode Zen”. As três linhas de modelo têm os mesmos nomes e quebras (descrição do GPT 5.5 em duas linhas). Provedores, conexão de conta e cancelamento ainda não medidos. |

Os contadores da janela inteira incluem a moldura e o minuto do título da sessão; não são uma medida isolada do componente. Para reproduzir os números, use [`compare.py`](windows-paridade-visual/compare.py) com Pillow: `python compare.py FIEL.png PORTE.png DIFF.png [--crop X0 Y0 X1 Y1]`.

## Seleção no PDF e foto por celular

| Estado (sufixo) | Janela claro / escuro: Δ>0 | Recorte claro / escuro: Δ>0 | Onde aparece e efeito no texto |
| --- | ---: | ---: | --- |
| Página sintética antes da seleção (`pdf`) | 6.658 / 5.915 de 770.000 | — | Controle com o mesmo PDF de teste na página 1. |
| Seleção por arraste (`selecao`) | 6.048 / 6.050 de 770.000 | 135 / 136 de 58.110 | Recorte `[55,118,445,267]`, diferença limitada a `[377,258,438,263]` (61×5 px), na sombra abaixo de “Citar”. O destaque e as quebras das linhas do PDF são iguais nesse recorte. Fora dele, a prévia “Vai junto” no porte lista o nome da fonte novamente em forma truncada; na fiel o nome aparece uma vez. Sem teste de tinta, gesto de citação ou reabertura. |
| Foto por celular após “Parar” (`phone`) | 14.751 / 15.449 de 770.000 | 8.150 / 8.059 de 52.124 | Recorte `[730,416,1044,582]`; mudanças no topo do contorno, glifos da instrução/aviso/estado e botão “Ligar de novo”, limitadas a `[730,416,1044,565]`. Mesmo conteúdo e mesmas quebras visíveis (instrução em 2 linhas, estado em 1, aviso em 3). Nenhum QR, URL ou endereço de rede publicado; os demais estados e a página móvel não foram comparados. |

## Tutor na casca

| Estado (sufixo) | Janela claro / escuro: Δ>0 | Recorte claro / escuro: Δ>0 | Onde aparece e efeito no texto |
| --- | ---: | ---: | --- |
| Turno concluído com resposta fixa do fake (`tutor-final`) | 6.979 / 5.537 de 770.000 | **0 / 0** de 61.790 | Recorte `[720,153,1090,320]`: título “Limite de teste”, parágrafo e lista de dois exemplos sem diferenças de texto, quebra ou posição. O balão da pergunta está fora do recorte: a entrada automatizada deixou “??” na fiel clara e “?” nas demais, portanto o total claro da janela inclui essa diferença de entrada. |

O recorte só mede a resposta após o turno. Tutor desligado, transição de streaming, histórico, fórmulas e blocos de código ficam sem par neste relatório.

## Protocolo

Executar ambos os apps na mesma máquina, com perfis isolados, dados exclusivamente sintéticos, mesma janela lógica e o mesmo estado visível em cada tema. Comparar pixels das imagens de mesma dimensão sem realinhar; registrar número de pixels diferentes, região/dimensões, textos e quebras de linha por estado. Lacunas de hardware, serviço ou automação serão registradas separadamente de diferenças visuais. Nenhum item será fechado por este relatório.
