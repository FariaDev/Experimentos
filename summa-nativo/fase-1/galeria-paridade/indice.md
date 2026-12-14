# Galeria de paridade — varredura de tela inteira (primeiros 14 pares)

Pares fiel (1.5.3) × porte (Tauri) com a mesma semente sintética,
reduzidos para 1400×891 (o de lado pode ter esticada <1% para a
tela comum do diff). `*-diff.png` = diferença absoluta ×4.
Métrica AE = pixels diferentes no tamanho da galeria
(1.247.400 px). Gerada por
`summa-nativo/tauri/scripts/gerar-galeria-paridade.sh`
(requer ImageMagick). Vereditos lidos dos diffs em 14/12.

| tela | tema | AE % | resultado |
|---|---|---:|---|
| mesa (Caderno) | claro | 3,22% | **diferença de layout** — linhas da lista de revisão deslocadas alguns px nos dois lados |
| mesa (Caderno) | escuro | 1,14% | **diferença de layout** — idem |
| curso (cartão) | claro | 0,65% | só antialias provado |
| curso (cartão) | escuro | 2,87% | só antialias provado |
| leitor (estante) | claro | 0,29% | diferença localizada — capa do livro renderiza diversa (caixas iguais) |
| leitor (estante) | escuro | 2,88% | diferença localizada — capa do livro (caixas iguais) |
| editor (anotação) | claro | 5,49% | **diferença de layout** — posição da página/diálogo de anotação diversa entre os lados |
| editor (anotação) | escuro | 8,57% | **diferença de layout** — idem |
| estatísticas | claro | 9,65% | só antialias provado (+ valores ao vivo: 3 h 30×31 min, tooltip "Fechar" na fiel; barras e caixas iguais) |
| estatísticas | escuro | 2,09% | só antialias provado (+ ao vivo, idem) |
| configurações | claro | 3,02% | só antialias provado (caminhos da pasta de semente diferem por desenho) |
| configurações | escuro | 0,77% | só antialias provado (idem) |
| tutor (lateral) | claro | 3,11% | **diferença de layout** — painel lateral em posição/largura diversa; nome da matéria da semente difere nos scripts antigos |
| tutor (lateral) | escuro | 27,75% | **estados diferentes** — par inválido (fiel com resposta do fake sobre o PDF; porte com lateral vazio): recapturar alinhado |

Arquivos por par: `<tela>-<tema>-fiel.png`, `<tela>-<tema>-porte.png`,
`<tela>-<tema>-diff.png` nesta pasta. Fontes integrais em
`summa-nativo/tauri/capturas/` (mesa/editor/configurações
recapturados em 13–14/12 para esta varredura; demais pares das
fatias B.7/B.11, mesma semente sintética e mesmo tamanho lógico).

As diferenças de layout viram itens `[~]` com dono no ESTADO e
são corrigidas uma por fatia, na continuação da varredura
(inventário completo de telas/estados a partir do código da fiel).
