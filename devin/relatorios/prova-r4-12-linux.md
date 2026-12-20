# Rodada 4 · tarefa 12 · Linux

**Parcial.** Linha 341 medida nos dois temas, com divergências; linha 993 ainda pendente. Não alterei os critérios nem as caixas de `PARIDADE.md`.

## Linha 341 — streaming e coluna do Tutor

Referência à numeração da auditoria; o item está em `summa-nativo/fase-1/PARIDADE.md:349–352` na base `bb477babf9840b037f56a7297fe3ec84dd073d02`. Fiel: `v1.5.3` / `4ff6c30692485c715875035b96467270b3e2a683`, Electron 45.6.1. Porte: binário Tauri debug, WebKitGTK 2.50.4, tauri-driver 2.2.0, Ubuntu/X11.

### Método

- Fiel arquivada da tag, sem escrita em `FariaDev/summa`. Cada app/tema iniciou com perfil próprio de `isolamento-captura.mjs`, semente `plano-congelado` e matéria sintética `Estudo (B.1)`. Sem PDFs ou dados reais. Os dois hosts rodaram o mesmo fake OpenCode local, via SSE, com o mesmo prompt sintético digitado pelo X11: `Mostre um stream longo.` O fake espera 3.500 ms antes de iniciar os deltas de texto, configurados com 850 ms entre eles, e envia a mesma resposta de 12 passos.
- Captura do desktop Xvfb 2460×800; fiel (esquerda, x=20) e porte (direita, x=1240), ambos em y=30. Ambas as janelas estavam `IsViewable` no X11 e `visible` no DOM, sem sobreposição, a **1190×731 px lógicos e físicos**, DPR 1. Sem faixa artificial, emulação de viewport ou janela oculta. Cada par é recortado do **mesmo** PNG do desktop. Foco X11 no app que recebeu o último gesto (porte), ponteiro fora das janelas durante a captura.
- Cada tema registra o turno ativo antes da resposta, o começo do streaming e a resposta concluída com a conversa rolada para o topo. As fotos de streaming foram gatilhadas quando os dois DOMs continham a primeira etapa parcial e ainda não mostravam “Passo 2”; não foram forçadas a coincidir no mesmo offset do SSE nem no mesmo ciclo de pintura. A segunda série escolhe DeepSeek V4.1 Flash Free e esforço Alto pela interface e captura ainda um quadro parcial após pelo menos quatro fórmulas em bloco nos dois DOMs.
- As coordenadas das caixas DOM foram coletadas via CDP (fiel) e WebDriver (porte); mostram o DOM no momento da sonda, não uma garantia de que a pintura correspondente já chegou ao X11. Todos os valores brutos ficam nos arquivos `*-medidas.json`.

```sh
# Em summa-nativo/tauri, após npm ci e com a cópia 1.5.3 instalada.
source "$HOME/.nvm/nvm.sh"
npx tauri build --debug --no-bundle
base="$PWD/../../devin/relatorios/prova-r4-12-linux-capturas/linha-341"
for tema in claro escuro; do
  xvfb-run -a -s '-screen 0 2460x800x24' node scripts/capturar-r4-341-linux.mjs \
    "$tema" /tmp/summa-153/desk "$PWD/src-tauri/target/debug/summa-nativo-tauri" "$base"
  xvfb-run -a -s '-screen 0 2460x800x24' node scripts/capturar-r4-341-linux.mjs \
    "$tema" /tmp/summa-153/desk "$PWD/src-tauri/target/debug/summa-nativo-tauri" "$base/esforco-alto" --esforco
done
python3 "$base/comparar-pixels.py" "$base" > "$base/pixels.json"
python3 "$base/comparar-pixels.py" "$base/esforco-alto" > "$base/esforco-alto/pixels.json"
```

### PNGs e diferenças pixel a pixel

[Diretório de evidências](prova-r4-12-linux-capturas/linha-341/): `<tema>-<estado>-{fiel,porte,x11,diff}.png`. Estados: `pensando`, `streaming`, `concluido`; na série `esforco-alto/`, também `streaming-avancado`. Fotos por app e mapas: **1190×731** (869.890 pixels); desktop simultâneo: **2460×800**. Nos mapas, preto = idêntico, roxo = delta 1–2, laranja = 3–32 e branco = >32.

Delta em cada pixel: `max(|ΔR|, |ΔG|, |ΔB|)`, na escala 0–255, sem normalização de cor/fonte e sem exclusão do antialiasing. A região do Tutor é o recorte fixo x=800…1189, y=43…730 (268.320 pixels). Os JSONs [da janela e recorte](prova-r4-12-linux-capturas/linha-341/pixels.json) incluem contagem de pixels não idênticos e caixas envolventes para delta >32. As caixas desse recorte são relativas à origem do recorte. Esta prova usa comparação RGB direta; o CLI de comparação de imagens da base exige um metadado específico de estado travado que este roteiro ao vivo não produz.

| Automático | Janela Δ>2 | Janela Δ>32 | Δ médio / máx. | Tutor Δ>2 | Tutor Δ>32 |
| --- | ---: | ---: | ---: | ---: | ---: |
| Claro, pensando | 28.368 (3,261%) | 13.401 (1,541%) | 1,708 / 241 | 6,228% | 2,259% |
| Claro, streaming inicial | 61.052 (7,018%) | 19.810 (2,277%) | 3,132 / 248 | 18,381% | 4,645% |
| Claro, concluído | 29.796 (3,425%) | 18.966 (2,180%) | 2,651 / 241 | 6,760% | 4,333% |
| Escuro, pensando | 19.257 (2,214%) | 13.098 (1,506%) | 1,626 / 233 | 2,781% | 1,896% |
| Escuro, streaming inicial | 53.215 (6,117%) | 21.503 (2,472%) | 3,188 / 233 | 15,444% | 5,025% |
| Escuro, concluído | 29.982 (3,447%) | 20.738 (2,384%) | 2,902 / 233 | 6,778% | 4,743% |

| [DeepSeek / Alto](prova-r4-12-linux-capturas/linha-341/esforco-alto/pixels.json) | Janela Δ>2 | Janela Δ>32 | Δ médio / máx. | Tutor Δ>2 | Tutor Δ>32 |
| --- | ---: | ---: | ---: | ---: | ---: |
| Claro, pensando | 28.521 (3,279%) | 12.463 (1,433%) | 1,596 / 241 | 6,257% | 1,907% |
| Claro, streaming inicial | 56.115 (6,451%) | 21.725 (2,497%) | 3,322 / 248 | 16,564% | 5,361% |
| Claro, streaming avançado | 81.376 (9,355%) | 21.649 (2,489%) | 3,760 / 248 | 25,956% | 5,330% |
| Claro, concluído | 29.845 (3,431%) | 19.007 (2,185%) | 2,642 / 241 | 6,778% | 4,348% |
| Escuro, pensando | 28.636 (3,292%) | 13.209 (1,518%) | 1,684 / 233 | 6,277% | 1,937% |
| Escuro, streaming inicial | 56.678 (6,516%) | 24.406 (2,806%) | 3,756 / 233 | 16,752% | 6,110% |
| Escuro, streaming avançado | 81.656 (9,387%) | 25.828 (2,969%) | 4,408 / 233 | 26,022% | 6,631% |
| Escuro, concluído | 30.222 (3,474%) | 20.730 (2,383%) | 2,890 / 233 | 6,824% | 4,731% |

### Medidas e divergências

Caixas em px CSS `(x, y, largura, altura)`, na ordem fiel × porte, caso automático; as medidas abaixo repetiram nos dois temas, salvo onde indicado:

| Elemento | Fiel | Porte |
| --- | --- | --- |
| Coluna do Tutor | (800,44,390,687) | (800,44,390,687) |
| Controle de sessão | (812,52,274,24) | (812,52,274,24) |
| Chip automático | (1071,11;659;106,89;24) | (1072,11;659;105,89;24) |
| Parar (turno ativo) | (1105,34;618;67,66;32) | (1103,23;618;69,77;32) |
| Ícone integral (pensando) | (812,167,18,18) | ausente no quadro inicial |
| Faixa de atividade | (800,487,390,18), vazia no quadro inicial | (800,487,390,18), “O tutor está pensando…” |
| Título Markdown concluído | (812;162;356;21,59) | (812;162;366;21) |
| Primeira lista concluída | (812;252,59;356;72) | (812;252;366;72) |
| Primeiro KaTeX inline concluído | (972,61;190,59;108,44;21) | (977,85;190;108,03;21) |
| Primeiro KaTeX em bloco concluído | (812;339,59;356;52,94) | (812;339;366;52,94) |
| Primeiro bloco de código concluído | (813;469,53;354;48,25) | (813;468,94;364;47,50) |

- **Antes do texto:** a fiel exibe “O tutor está pensando…” com a integral, relógio e controle de expansão no histórico. No mesmo quadro o porte ainda exibe “Pergunte aqui.” centralizado e põe “O tutor está pensando…” na faixa inferior, sem relógio ali. `Parar` aparece nos dois, mas difere 2,11 px em largura. Não foi acionado: o mesmo turno precisava concluir.
- **Streaming inicial:** a fiel já pinta lista, KaTeX e código; o porte ainda não pinta a resposta naquele PNG X11, embora o DOM já tenha o início do texto. Rolagem interna: 109 × 69 px no claro; 109 × 93 px no escuro. KaTeX inline/bloco nesse DOM: fiel 1/1; porte 0/0 no claro e 1/0 no escuro. Os quadros medem a diferença observada de progresso e pintura, **não** isolam atraso do transporte SSE, da renderização ou do gatilho da captura.
- **Concluído:** ambos chegaram ao mesmo marcador final e renderizaram 12 fórmulas inline e 12 em bloco; título “Passo 1”, lista e integral aparecem nas duas fotos. A largura de Markdown/lista/bloco é 356 × 366 px; código 354 × 364 px. A fórmula inline começa 5,24 px mais à direita no porte. A barra de rolagem está em posições/aparências distintas. Essas diferenças não se limitam ao antialiasing.
- **Conexão e elementos fora do Tutor:** em automático o chip diz `automático` com ponto verde e aria “Tutor ligado”, sem `.mi-level` separado. Não houve `r.models` no texto visível em nenhum quadro. O título da sessão mede igual, mas a fiel escreve “Sessão de 14/12, 15:00” e o porte “Sessão de 14/12 15:00”. Fora da coluna, a fiel mostra selo “4” no Caderno, controles de janela circulares e diferenças de estilo/texto no formulário e estado sem material; o porte não tem o selo e usa controles de janela sem os círculos. O foco do composer e os relógios em movimento podem contribuir para a diferença global.
- **Modelo e esforço explícitos:** os dois chips mostram `DeepSeek V4.1 Flash Free · alto` e estado `on` nos quatro quadros, com o logotipo no lugar do ponto verde. Nas duas cores, o chip mede `(954,75;659;223,25;24)` × `(953,39;659;224,61;24)` e o esforço `(1122,92;662;30,08;18)` × `(1123,09;662;29,91;18)`. Com esse chip a área restante encurta o título do estudo nos dois apps.
- **Streaming avançado com alto:** os dois PNGs mostram resposta parcial, fórmulas, “pensando” e `Parar`. Ambos chegaram a “Passo 5”, mas a fiel já pinta a frase, a lista e um `$` ainda incompleto; o porte está em “A ideia”, com a fórmula e o código do passo anterior mais abaixo na tela. Rolagem 1.410 × 1.254 px e KaTeX inline/bloco 5/4 × 4/4 nos dois temas. O relógio da fiel marca 11 s no claro e 12 s no escuro, contra 10 s no porte. O fim do turno volta a 12/12 e à mesma posição de rolagem. Isso confirma pintura incremental nos dois, não igualdade do andamento ou dos pixels.

Checks do porte: `npm run check` (732 arquivos), `npm test` (2.247 aprovados, 0 falhas, 5 pulados), `npm run test:parity` (3 verificadores) e `REQUIRE_BEND=1 npm run test:proof` com Bend no PATH (`ALL PROOFS CHECK`). Sem alterações no produto.

## Linha 993 — atividades, peças e cards

Pendente nesta etapa; sem capturas ou conclusão para esse item.
