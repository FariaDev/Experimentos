# Paridade visual no Linux — Summa 1.5.3 × Tauri

**Estado: parcial — preparação registrada.** Esta medição não altera o app, os critérios nem as marcas de paridade.

## Ambiente e método

- Porte: `FariaDev/Experimentos` em `fd7790e5`, topo de `summa-nativo/fase-1` na abertura do trabalho.
- Fiel: `FariaDev/summa`, tag `v1.5.3` (`4ff6c306`), exportada com `git archive` para fora do repositório original.
- Ubuntu 22.04/X11; WebKitGTK 2.50.4; GTK 3.24.33; Node 22.24.0. Dependências nativas do workflow instaladas.
- Usar janelas de mesmo tamanho lógico, nos temas claro e escuro. Usar exclusivamente dados sintéticos isolados. Separar diferença de pixels de diferença de texto, de quebra ou de caixa; não inferir aceite a partir de um percentual.

## Escopo do PARIDADE.md no commit medido

| Item aberto | Evidência Linux desta sessão |
| --- | --- |
| Menu nativo e atalhos | Pendente |
| Geometria de janela | Pendente; monitor físico e Wayland não são reproduzidos por Xvfb |
| Seleção de texto e tinta | Pendente |
| Tutor real | Pendente |
| Host OpenCode | Pendente |
| Foto por celular | Pendente |
| Sidechat e passividade | Pendente |
| Caderno e anotações | Pendente |

GeoGebra, itens reservados ao Lucas e verificações exclusivamente de outros sistemas ficam fora deste recorte.
