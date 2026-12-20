# Paridade visual no Linux — Summa 1.5.3 × Tauri

**Estado: parcial — seis recortes comparados nos dois temas.** Esta medição não altera o app, os critérios nem as marcas de paridade.

## Ambiente e método

- Porte: `FariaDev/Experimentos` em `fd7790e5`, topo de `summa-nativo/fase-1` na abertura do trabalho.
- Fiel: `FariaDev/summa`, tag `v1.5.3` (`4ff6c306`), exportada com `git archive` para fora do repositório original.
- Ubuntu 22.04/X11; WebKitGTK 2.50.4; GTK 3.24.33; Node 22.24.0. Dependências nativas do workflow instaladas.
- Usar janelas de mesmo tamanho lógico, nos temas claro e escuro. Usar exclusivamente dados sintéticos isolados. Separar diferença de pixels de diferença de texto, de quebra ou de caixa; não inferir aceite a partir de um percentual.

## Escopo do PARIDADE.md no commit medido

| Item aberto | Evidência Linux desta sessão |
| --- | --- |
| Menu nativo e atalhos | [Menu ≡](linux-paridade-visual-capturas/menu/): 18.263 px no claro, 23.155 no escuro. Os cinco rótulos coincidem sem quebra; o popup permanece claro, mas largura, margens e contorno diferem. Não cobre atalhos. |
| Geometria de janela | [Janela antes de mover](linux-paridade-visual-capturas/janela/): 15.711 px no claro, 16.653 no escuro. O título reportado por X11 é igual nos dois apps; os controles da moldura diferem. Não observei quebra de linha nesse estado; o relógio da sessão pode variar entre capturas. Nos dois temas, ambas as janelas mantiveram 1100×700 ao mover de (80,80) para (180,150) via X11. Não prova arrasto, restauração, hotplug, Wayland ou DPI misto. |
| Seleção de texto e tinta | Sem par Linux. Os roteiros dedicados `capturar-153-b11sel.mjs` e `provar-tauri-b11sel.mjs` dependem de `screencapture` do macOS; falta capturar a seleção, Citar e a anotação com gestos e captura X11 equivalentes. |
| Tutor real | [Turno sintético da Mesa](linux-paridade-visual-capturas/tutor/): 121.981 px no claro, 125.762 no escuro. Os 7 blocos KaTeX e o código mantêm texto e número de linhas neste turno; o cabeçalho do porte perde a vírgula em `Sessão de 14/12, …`. O `pre` mede 72,5 px CSS na fiel e 71,5 no porte; passo de linha 23,25 nos dois. |
| Host OpenCode | [Seletor de modelos](linux-paridade-visual-capturas/modelo/): 78.978 px no claro, 84.578 no escuro. Os três modelos visíveis coincidem, mas o painel começa mais acima no porte e as descrições de DeepSeek e GPT quebram antes. Não mede processo, catálogo completo, scrollbar ou cancelamento. |
| Foto por celular | Sem par Linux validado. A tentativa de captura por coordenadas não abriu o popover no estado esperado. Faltam imagens dos mesmos estados nos dois apps, sem expor QR ou endereço da sessão. |
| Sidechat e passividade | [Chat lateral vazio](linux-paridade-visual-capturas/sidechat/), aberto por clique sem semente de dados de curso: 17.335 px no claro, 18.167 no escuro. Rótulos e quebras do painel coincidem visualmente; há diferenças de contorno e foco, e o alvo de PDF adjacente desloca-se à direita no porte. Passividade por inatividade não medida. |
| Caderno e anotações | [Caderno vazio](linux-paridade-visual-capturas/caderno/): 48.284 px no claro, 45.648 no escuro. O porte mostra um toast de erro de agenda ausente na fiel; “para” passa para a primeira linha do parágrafo vazio. Origem do toast não apurada; edição de notas não medida. |

## Diferenças de pixels

RGB: conta um pixel quando qualquer canal difere. A coluna forte usa o maior delta de canal >32; o mapa marca esses pixels em vermelho. Bounding boxes em pixels, no formato `(x0,y0,x1,y1)` com fim exclusivo. Os números são da janela inteira: incluem diferenças da faixa de título, posicionamento, tipografia e, quando visíveis, relógio, foco e toasts.

| Tela / tema | Tamanho em px | RGB diferente | Caixa RGB | Forte | Caixa forte |
| --- | --- | ---: | --- | ---: | --- |
| Janela / claro | 1100×700 | 15.711 (2,0404%) | (13,8,1090,688) | 8.761 | (14,14,1088,687) |
| Janela / escuro | 1100×700 | 16.653 (2,1627%) | (13,8,1090,688) | 10.143 | (14,14,1088,687) |
| Menu / claro | 1100×700 | 18.263 (2,3718%) | (12,8,1090,688) | 11.072 | (12,14,1088,687) |
| Menu / escuro | 1100×700 | 23.155 (3,0071%) | (12,8,1090,688) | 16.470 | (12,14,1088,687) |
| Caderno / claro | 1100×700 | 48.284 (6,2706%) | (12,8,1100,688) | 26.995 | (13,14,1088,687) |
| Caderno / escuro | 1100×700 | 45.648 (5,9283%) | (12,8,1100,688) | 28.134 | (12,14,1088,687) |
| Tutor / claro | 2380×1526 | 121.981 (3,3586%) | (26,79,2378,1501) | 76.180 | (29,92,2376,1501) |
| Tutor / escuro | 2380×1526 | 125.762 (3,4627%) | (26,79,2380,1501) | 84.335 | (29,79,2376,1501) |
| Seletor de modelos / claro | 1100×700 | 78.978 (10,2569%) | (13,8,1099,688) | 35.348 | (14,14,1088,687) |
| Seletor de modelos / escuro | 1100×700 | 84.578 (10,9842%) | (13,8,1099,688) | 38.837 | (14,14,1088,687) |
| Chat lateral / claro | 1100×700 | 17.335 (2,2513%) | (13,8,1090,688) | 9.863 | (14,14,1088,687) |
| Chat lateral / escuro | 1100×700 | 18.167 (2,3594%) | (13,8,1090,688) | 10.427 | (14,14,1088,687) |

Menu e Caderno: `prova-barra-janela.mjs`, curso sintético vazio em Xvfb, cliques via X11 e captura do retângulo via ImageMagick. Tutor: `capturar-153-tutormesa-linux.mjs` e `provar-tauri-tutormesa-linux.mjs`, resposta fixa do fake OpenCode, 1190×731 CSS, DPR 2, com faixa de 32 CSS adicionada pelos dois roteiros. No porte o harness padrão leu o tamanho inicial de 3200×2040 antes da aplicação dos bounds; o par medido usou uma cópia local que esperou 1,2 s antes dessa leitura, sem mudar o app.

O analisador do Tutor contou 343/342 pixels fora de glifos no Markdown visível (claro/escuro), incluindo 13 em cada tema na linha física 716; não é diferença restrita a bordas. O comparador estrutural reportou 133 caixas acima de 2 px e 1 texto diferente por tema no recorte que compara. Nas fotos, o indicador “Copiado” junto às ações da resposta aparece só na fiel; o toast “Mensagem copiada.” aparece nos dois. Essa diferença de estado transitório não foi isolada do tempo de captura.

O comparador oficial de PNG exige metadados de estado travado e recusou os PNGs avulsos (`ERRO_ESTADO_TRAVADO`). A tabela usa uma contagem RGB independente, não um aceite ou substituição do gate de paridade.

GeoGebra, itens reservados ao Lucas e verificações exclusivamente de outros sistemas ficam fora deste recorte.
