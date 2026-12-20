# Paridade visual no Windows — tarefa 1

**Estado: parcial; referência capturada, 0 pares medidos nesta etapa.** Base do porte: `fd7790e5a38ffacbb1bd07a22828a9bff5834b37` (`summa-nativo/fase-1` no início da tarefa). Referência: Summa Electron `v1.5.3` (`4ff6c306`, Electron 45.6.1). Plataforma: Windows Server 2022, tela 1600×1200 e 96 DPI (100%).

## Itens explícitos [~] na base

| PARIDADE.md | Item | Claro | Escuro |
| --- | --- | --- | --- |
| L64 | Menu nativo do SO e atalhos (B.9) | Menu raiz na fiel | Menu raiz na fiel |
| L132 | Geometria de janela do SO (B.9) | Pendente | Pendente |
| L230 | Seleção de texto e tinta | Pendente | Pendente |
| L269 | Tutor real sobre a casca (B.3) | Pendente | Pendente |
| L286 | Host OpenCode | Pendente | Pendente |
| L367 | Foto por celular (subitem) | Pendente | Pendente |
| L489 | Sidechat e passividade | Pendente | Pendente |
| L1001 | Caderno e anotações de curso (B.7) | Pendente | Pendente |

Entradas complementares fora da listagem de caixas: indexação de PDF/arXiv (L1731), revisão “vencendo hoje” (L1764) e fullscreen (L1955), ainda sem captura nesta etapa; cofre real (L1614) e equivalência dos testes `verify:flow` × `test:janela` (L2077) não têm uma tela própria para comparar.

## Capturas da referência

- Claro: [Mesa](windows-paridade-visual/fiel-claro-mesa.png) e [menu raiz aberto](windows-paridade-visual/fiel-claro-menu.png).
- Escuro: [Mesa](windows-paridade-visual/fiel-escuro-mesa.png) e [menu raiz aberto](windows-paridade-visual/fiel-escuro-menu.png).

As quatro capturas têm **1100×700 px**. A 1.5.3 foi executada de um arquivo da tag, com perfil isolado e apenas um curso sintético, sem a semente B.7. O menu foi aberto pelo botão ≡. Os submenus e aceleradores não foram exercitados nesta etapa.

## Protocolo

Executar ambos os apps na mesma máquina, com perfis isolados, dados exclusivamente sintéticos, mesma janela lógica e o mesmo estado visível em cada tema. Comparar pixels das imagens de mesma dimensão sem realinhar; registrar número de pixels diferentes, região/dimensões, textos e quebras de linha por estado. Lacunas de hardware, serviço ou automação serão registradas separadamente de diferenças visuais. Nenhum item será fechado por este relatório.
