# Paridade visual no Linux — Summa 1.5.3 × Tauri

**Estado: parcial — primeiros pares Linux registrados.** Esta medição não altera o app, os critérios nem as marcas de paridade.

## Ambiente e método

- Porte: `FariaDev/Experimentos` em `fd7790e5`, topo de `summa-nativo/fase-1` na abertura do trabalho.
- Fiel: `FariaDev/summa`, tag `v1.5.3` (`4ff6c306`), exportada com `git archive` para fora do repositório original.
- Ubuntu 22.04/X11; WebKitGTK 2.50.4; GTK 3.24.33; Node 22.24.0. Dependências nativas do workflow instaladas.
- Usar janelas de mesmo tamanho lógico, nos temas claro e escuro. Usar exclusivamente dados sintéticos isolados. Separar diferença de pixels de diferença de texto, de quebra ou de caixa; não inferir aceite a partir de um percentual.

## Escopo do PARIDADE.md no commit medido

| Item aberto | Evidência Linux desta sessão |
| --- | --- |
| Menu nativo e atalhos | [Menu ≡, claro](linux-paridade-visual-capturas/menu/): 18.263 pixels RGB diferentes em 1100×700; 11.072 com delta de canal >32. Os cinco rótulos coincidem; largura, margens e contorno diferem. Não cobre atalhos. |
| Geometria de janela | X11: no claro, ambas as janelas mantiveram 1100×700 ao mover de (80,80) para (180,150). Não prova restauração, hotplug, Wayland ou DPI misto. |
| Seleção de texto e tinta | Pendente |
| Tutor real | [Turno sintético da Mesa, claro](linux-paridade-visual-capturas/tutor/): 121.981 pixels RGB diferentes em 2380×1526; 76.180 com delta >32. O `pre` mede 72,5 px CSS na fiel e 71,5 no porte; step de linha 23,25 nos dois. |
| Host OpenCode | Pendente |
| Foto por celular | Pendente |
| Sidechat e passividade | Pendente |
| Caderno e anotações | [Caderno vazio, claro](linux-paridade-visual-capturas/caderno/): 48.284 pixels RGB diferentes em 1100×700; 26.995 com delta >32. O porte mostra um toast de erro de agenda ausente na fiel, e o parágrafo vazio tem outra quebra. Origem do toast ainda não apurada. |

GeoGebra, itens reservados ao Lucas e verificações exclusivamente de outros sistemas ficam fora deste recorte.
