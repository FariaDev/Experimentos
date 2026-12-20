# Paridade visual no Windows — tarefa 1

**Estado: parcial; menu raiz medido nos dois temas.** Base do porte: `fd7790e5a38ffacbb1bd07a22828a9bff5834b37` (`summa-nativo/fase-1` no início da tarefa), build local Tauri debug/MSVC com WebView2 159.0.4402.72. Referência: Summa Electron `v1.5.3` (`4ff6c306`, Electron 45.6.1 / Chromium 156.0.8078.129). Plataforma: Windows Server 2022, tela 1600×1200 e 96 DPI (100%).

## Itens explícitos [~] na base

| PARIDADE.md | Item | Claro | Escuro |
| --- | --- | --- | --- |
| L64 | Menu nativo do SO e atalhos (B.9) | Menu raiz medido | Menu raiz medido |
| L132 | Geometria de janela do SO (B.9) | Pendente | Pendente |
| L230 | Seleção de texto e tinta | Pendente | Pendente |
| L269 | Tutor real sobre a casca (B.3) | Pendente | Pendente |
| L286 | Host OpenCode | Pendente | Pendente |
| L367 | Foto por celular (subitem) | Pendente | Pendente |
| L489 | Sidechat e passividade | Pendente | Pendente |
| L1001 | Caderno e anotações de curso (B.7) | Pendente | Pendente |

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

## Protocolo

Executar ambos os apps na mesma máquina, com perfis isolados, dados exclusivamente sintéticos, mesma janela lógica e o mesmo estado visível em cada tema. Comparar pixels das imagens de mesma dimensão sem realinhar; registrar número de pixels diferentes, região/dimensões, textos e quebras de linha por estado. Lacunas de hardware, serviço ou automação serão registradas separadamente de diferenças visuais. Nenhum item será fechado por este relatório.
