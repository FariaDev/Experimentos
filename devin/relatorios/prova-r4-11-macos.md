# Rodada 4, tarefa 11 — macOS

**Dois leitores: parcial** — há pares e medições nos dois temas, a 1×, mas não identidade pixel a pixel. **Histórico: parcial** — ensaio em andamento.

- Base do porte: `bb477babf9840b037f56a7297fe3ec84dd073d02` (`origin/summa-nativo/fase-1` no início).
- As referências do pedido, linhas 257 e 265, são os itens **dois painéis de leitura** e **histórico legado**, nas linhas 263 e 272 desta base. O diálogo de PDF não faz parte desta tarefa.
- A tela do macOS retornou `1600 × 1200` pontos e `NSScreen.backingScaleFactor = 1.0`; a fotografia a 1× pode ser nativa, sem redimensionamento.
- `orq5/plano-reabertos-20-12.md` não existe nesta base. Nenhum item foi marcado como fechado.

## Linha 257 — dois leitores

macOS 26.6.2 arm64. Referência: DMG oficial [Summa 1.5.3](https://github.com/FariaDev/summa/releases/download/v1.5.3/Summa-1.5.3.dmg), SHA-256 `32b210c8669f87c0371c68bc35c0d60454b194f8222196fb6a13ea4b80dddd20`. Porte: bundle debug compilado na base acima. Janela inteira fotografada sem sombra por `screencapture -x -o -l`, 1100 × 700 pt **e** 1100 × 700 px; nenhuma emulação, escala de screenshot ou alinhamento posterior. Zoom dos PDFs semeado em 1, com o ajuste normal dos leitores à largura do painel. Os dois apps exibiram Enunciado e Formulário simultaneamente, ambos em 1/3.

| Caso | Tema | 1.5.3 | Porte | Diff | Pixels diferentes |
| --- | --- | --- | --- | --- | ---: |
| Duas páginas iniciais 612 × 792 pt | Claro | [PNG](../provas/r4-11-macos/leitores-claro-fiel.png) | [PNG](../provas/r4-11-macos/leitores-claro-porte.png) | [diff](../provas/r4-11-macos/leitores-claro-diff.png) | 30.445 / 770.000 (3,9539%) |
| Duas páginas iniciais 612 × 792 pt | Escuro | [PNG](../provas/r4-11-macos/leitores-escuro-fiel.png) | [PNG](../provas/r4-11-macos/leitores-escuro-porte.png) | [diff](../provas/r4-11-macos/leitores-escuro-diff.png) | 30.451 / 770.000 (3,9547%) |
| Formulário: página 1 de 460 × 760 pt, demais 612 × 792 pt | Claro | [PNG](../provas/r4-11-macos/variavel-claro-fiel.png) | [PNG](../provas/r4-11-macos/variavel-claro-porte.png) | [diff](../provas/r4-11-macos/variavel-claro-diff.png) | 28.316 / 770.000 (3,6774%) |
| Formulário: página 1 de 460 × 760 pt, demais 612 × 792 pt | Escuro | [PNG](../provas/r4-11-macos/variavel-escuro-fiel.png) | [PNG](../provas/r4-11-macos/variavel-escuro-porte.png) | [diff](../provas/r4-11-macos/variavel-escuro-diff.png) | 28.334 / 770.000 (3,6797%) |

O AX mediu o primeiro painel em 355 × 624 pt nos dois apps e, no segundo, 354 × 624 na 1.5.3 contra 355 × 624 no porte. O título da primeira página do Formulário mede 149 × 15 pt em ambos no caso uniforme e 197 × 19 pt em ambos no variável. No caso variável, o início da página 2 aparece só no Enunciado, dos dois lados. Os diffs mostram resíduos sobre o texto dos PDFs, a interface e o compositor; a captura não demonstra que sejam apenas antialiasing, nem repete a seleção da linha “A matriz A e …” já aceita. Não foi ensaiada a passagem para a página 2 do PDF de tamanho variável.
