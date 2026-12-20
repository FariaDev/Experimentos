# Rodada 4 · tarefa 12 · Linux

**Parcial.** As linhas 341 e 993 foram auditadas no Linux nos temas claro e escuro. A linha 341 tem divergências na posição de “pensando”, no andamento do streaming e no layout. A linha 993 tem divergências nos cartões de atividade/peça no chat e na captura de `piece-inspect`. Não alterei os critérios nem as caixas de `PARIDADE.md`.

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

Referência: `summa-nativo/fase-1/PARIDADE.md:1004–1012` na mesma base da linha 341. `capturar-par-cartoes.mjs` fornece a semente dos cartões, mas só captura o boot; os scripts `*-b7.mjs` cobrem outras telas B.7 e o par `*-b11f12.mjs` é específico do macOS e fotografa a peça em tela cheia. `provar-atividade-legado-153.mjs` compara a loja offline, não a janela. Nenhum desses resultados substitui o par ao vivo abaixo.

### Método e repetição

- `scripts/capturar-r4-993-linux.mjs`: perfis novos via `isolamento-captura.mjs`, matéria sintética `Estudo (B.1)` e cartões crus inicialmente pendentes. CDP/WebDriver medem e rolam para os alvos; os cliques de responder, dispensar, guardar nota e concluir são eventos X11 reais. Os dois apps recebem as mesmas três chamadas do fake OpenCode via MCP: publicar “Soma de teste”, publicar “Busca linear” e inspecionar a definição da peça com `ver_peca` (800 px, entrada `alvo=5`).
- Mesmo enquadramento que na linha 341: Xvfb **2460×800**, janelas à esquerda e à direita, visíveis no X11 e no DOM, **1190×731 lógicos e físicos**, DPR 1. A comparação valida que os dois recortes são idênticos às regiões correspondentes no quadro X11.
- O teste de iframe isolado segue o precedente B.11: registra o documento pelo `activityRead` real de cada host, abre a URL do protocolo `mesa-activity:` em molduras de tamanho idêntico e fotografa. Isso testa o documento e o runtime da peça, não substitui a prova do cartão nativo. A folha da inspeção, quando retornada pelo MCP, é exibida como imagem no tamanho natural para fotografar; não é um painel nativo voltado ao aluno.

```sh
cd /home/ubuntu/repos/Experimentos/summa-nativo/tauri
source "$HOME/.nvm/nvm.sh"
out="$HOME/r4-993-linux-final"
for tema in claro escuro; do
  xvfb-run -a -s '-screen 0 2460x800x24' node scripts/capturar-r4-993-linux.mjs "$tema" \
    /tmp/summa-153/desk "$PWD/src-tauri/target/debug/summa-nativo-tauri" "$out"
done
cd ../../devin/relatorios/prova-r4-12-linux-capturas/linha-993
cp "$out/"*.png "$out/"*.json .
python3 comparar-pixels.py . > pixels.json
```

### Evidência e divergências

- **Atividade no chat:** na fiel, “Soma de teste” abriu automaticamente, com `2 + 3 = 5` e **Levar ao tutor**. Caixa do cartão `(812;254,47;356;117)`, iframe `(812;254,47;356;85)`, controle `112,11×28` px. O porte publicou a atividade no MCP, mas o chat exibe **“Atividade não encontrada nesta sessão.”** no lugar do quadro; sem cartão ou iframe correspondente. Na fiel a resposta do fake ecoa o contexto do exercício; no porte ecoa só o prompt. Os tempos de trabalho e a rolagem também diferem (651 × 535 px nestes quadros).
- **Peça no chat:** na fiel, cartão inicial `(812;315,47;356;80)`, com **Abrir** `64,47×28` e **Abrir no quadro** `121,88×28`. **Abrir** monta um iframe nativo `(24;52;1142;655)` dentro do palco em tela cheia `1190×731`; Escape fecha a exibição. O porte retorna publicação bem-sucedida mas mostra o mesmo aviso de atividade não encontrada, sem os botões nem iframe. Nos dois temas, o log do porte registra `atividadeSemToolCalled` (“hash sem session.tool.called em 3000 ms; id próprio opencode-mcp:…”) junto da publicação. Isso comprova que a associação esperada não foi encontrada nesse fluxo; não identifica, por si só, qual etapa perdeu a associação.
- **Peça em iframe isolado:** a leitura pela loja e a pintura do documento funcionaram em ambos os apps. Caixas DOM `(0;0;1190;731)` nos dois; conteúdo visível com código de duas linhas, vetor `[3, 1, 5]` e passo inicial 1/2. O campo **alvo** é mais largo no porte, deslocando **E se…** à direita; há diferenças de bordas, fontes, realce do código, posições do trilho e dos elementos do vetor. Os controles redondos da janela fiel continuam sobre o documento; não aparecem no quadro do porte. Não é uma equivalência do encaixe no chat.
- **`piece-inspect`:** a fiel devolveu **2 passos, 2 quadros-chave (#1, #2), sem avisos**, e um PNG **800×156**, exibido em `(0;0;800;156)`. No porte o pedido chegou à impressão e retornou ``casca_mesa_imprimir: a janela escondida não abriu (invalid window url: data URLs are not supported without the `webview-data-url` feature.).`` Não houve folha do porte; os pares `piece-inspect` mostram essa folha da fiel ao lado do chat ainda visível no porte, não uma comparação entre duas folhas. Os retornos constam em [claro-mcp.json](prova-r4-12-linux-capturas/linha-993/claro-mcp.json) e [escuro-mcp.json](prova-r4-12-linux-capturas/linha-993/escuro-mcp.json); as folhas brutas da fiel são [claro-folha-fiel.png](prova-r4-12-linux-capturas/linha-993/claro-folha-fiel.png) e [escuro-folha-fiel.png](prova-r4-12-linux-capturas/linha-993/escuro-folha-fiel.png).
- **Cards de estudo:** nos dois temas e apps, clicar na opção sintética 2 produz “Incorreta.” e revela a explicação; **Concluir** muda para “Resultado do quiz enviado ao tutor.”; **Dispensar** em outro quiz produz “Dispensado.” sem responder; **Guardar** grava `Notas/Nota sintética da captura.md` e oferece “Abrir no Caderno”. O gabarito sintético não é uma avaliação matemática: o estado “Incorreta” é o que a semente executada produziu nos dois. Caixas iguais entre temas dentro de cada app, mas diferentes entre motores (fiel × porte):

| Medida DOM (px: x; y; largura; altura) | 1.5.3 | Porte |
| --- | --- | --- |
| Quiz respondido | 812; 145,94; 356; 279,47 | 812; 147; 366; 277 |
| Opção 2 selecionada | 825; 252,28; 330; 35,75 | 825; 252; 340; 35 |
| Concluir no quiz respondido | 825; 376,41; 77,64; 38 | 825; 375; 79; 38 |
| Dispensar antes da ação | 902,86; 411,91; 89,41; 38 | 903; 412; 90; 38 |
| Quiz dispensado | 812; 296,41; 356; 164,69 | 812; 298; 366; 163 |
| Quiz concluído | 812; 151,31; 356; 268,66 | 812; 152; 366; 266 |
| Guardar antes da ação | 825; 248,94; 76,59; 38 | 825; 248; 77,92; 38 |
| Card da nota guardada | 812; 94; 356; 218,31 | 812; 94; 366; 217 |

Os quadros `responder-antes` e `concluir-antes` registram também uma diferença de rolagem no porte: topo do quiz em y=−34 e y=−563 respectivamente, contra 172,94 e 145,31 na fiel. Esses quadros não comparam o mesmo recorte interno; o alvo foi rolado novamente para o clique real. `responder-depois` mostra **Concluir** visível nos dois e `concluir-depois` mostra o resultado nos dois. A diferença global também inclui tipografia/contraste, barra de rolagem, separador do tutor e as diferenças de título/controles e área sem material já registradas na linha 341. Coordenadas negativas nos JSONs são caixas de elementos fora do recorte visível, não artefatos apagados da imagem.

### Comparação RGB

28 pares, 869.890 pixels por janela. Delta = máximo das diferenças absolutas de R, G e B por pixel, sem ajuste de alinhamento. [pixels.json](prova-r4-12-linux-capturas/linha-993/pixels.json) inclui contagens Δ>0, Δ>2 e Δ>32, média, máximo, caixa dos pixels Δ>32 e medição separada do recorte Tutor (x=800…1189, y=43…730). Os mapas `*-diff.png` usam roxo (Δ>0), laranja (Δ>2) e branco (Δ>32). Coordenadas e estados brutos: [claro-medidas.json](prova-r4-12-linux-capturas/linha-993/claro-medidas.json) e [escuro-medidas.json](prova-r4-12-linux-capturas/linha-993/escuro-medidas.json).

| Estado | PNGs | Δ>2 | Δ>32 | Δ médio / máx. |
| --- | --- | ---: | ---: | ---: |
| claro-responder-antes | [fiel](prova-r4-12-linux-capturas/linha-993/claro-responder-antes-fiel.png) · [porte](prova-r4-12-linux-capturas/linha-993/claro-responder-antes-porte.png) · [X11](prova-r4-12-linux-capturas/linha-993/claro-responder-antes-x11.png) | 83671 (9.619%) | 22510 (2.588%) | 4.217 / 241 |
| claro-responder-depois | [fiel](prova-r4-12-linux-capturas/linha-993/claro-responder-depois-fiel.png) · [porte](prova-r4-12-linux-capturas/linha-993/claro-responder-depois-porte.png) · [X11](prova-r4-12-linux-capturas/linha-993/claro-responder-depois-x11.png) | 32567 (3.744%) | 15913 (1.829%) | 2.385 / 241 |
| claro-dispensar-antes | [fiel](prova-r4-12-linux-capturas/linha-993/claro-dispensar-antes-fiel.png) · [porte](prova-r4-12-linux-capturas/linha-993/claro-dispensar-antes-porte.png) · [X11](prova-r4-12-linux-capturas/linha-993/claro-dispensar-antes-x11.png) | 36163 (4.157%) | 18413 (2.117%) | 2.919 / 241 |
| claro-dispensar-depois | [fiel](prova-r4-12-linux-capturas/linha-993/claro-dispensar-depois-fiel.png) · [porte](prova-r4-12-linux-capturas/linha-993/claro-dispensar-depois-porte.png) · [X11](prova-r4-12-linux-capturas/linha-993/claro-dispensar-depois-x11.png) | 36061 (4.145%) | 18388 (2.114%) | 2.921 / 241 |
| claro-guardar-nota-antes | [fiel](prova-r4-12-linux-capturas/linha-993/claro-guardar-nota-antes-fiel.png) · [porte](prova-r4-12-linux-capturas/linha-993/claro-guardar-nota-antes-porte.png) · [X11](prova-r4-12-linux-capturas/linha-993/claro-guardar-nota-antes-x11.png) | 34875 (4.009%) | 17217 (1.979%) | 2.641 / 241 |
| claro-guardar-nota-depois | [fiel](prova-r4-12-linux-capturas/linha-993/claro-guardar-nota-depois-fiel.png) · [porte](prova-r4-12-linux-capturas/linha-993/claro-guardar-nota-depois-porte.png) · [X11](prova-r4-12-linux-capturas/linha-993/claro-guardar-nota-depois-x11.png) | 37495 (4.310%) | 20124 (2.313%) | 3.238 / 241 |
| claro-atividade-chat | [fiel](prova-r4-12-linux-capturas/linha-993/claro-atividade-chat-fiel.png) · [porte](prova-r4-12-linux-capturas/linha-993/claro-atividade-chat-porte.png) · [X11](prova-r4-12-linux-capturas/linha-993/claro-atividade-chat-x11.png) | 63228 (7.269%) | 19403 (2.231%) | 3.250 / 241 |
| claro-atividade-aberta | [fiel](prova-r4-12-linux-capturas/linha-993/claro-atividade-aberta-fiel.png) · [porte](prova-r4-12-linux-capturas/linha-993/claro-atividade-aberta-porte.png) · [X11](prova-r4-12-linux-capturas/linha-993/claro-atividade-aberta-x11.png) | 63252 (7.271%) | 19427 (2.233%) | 3.257 / 241 |
| claro-peca-chat | [fiel](prova-r4-12-linux-capturas/linha-993/claro-peca-chat-fiel.png) · [porte](prova-r4-12-linux-capturas/linha-993/claro-peca-chat-porte.png) · [X11](prova-r4-12-linux-capturas/linha-993/claro-peca-chat-x11.png) | 40957 (4.708%) | 18822 (2.164%) | 2.644 / 241 |
| claro-peca-aberta | [fiel](prova-r4-12-linux-capturas/linha-993/claro-peca-aberta-fiel.png) · [porte](prova-r4-12-linux-capturas/linha-993/claro-peca-aberta-porte.png) · [X11](prova-r4-12-linux-capturas/linha-993/claro-peca-aberta-x11.png) | 58796 (6.759%) | 24891 (2.861%) | 4.114 / 241 |
| claro-concluir-antes | [fiel](prova-r4-12-linux-capturas/linha-993/claro-concluir-antes-fiel.png) · [porte](prova-r4-12-linux-capturas/linha-993/claro-concluir-antes-porte.png) · [X11](prova-r4-12-linux-capturas/linha-993/claro-concluir-antes-x11.png) | 126287 (14.518%) | 32394 (3.724%) | 5.101 / 241 |
| claro-concluir-depois | [fiel](prova-r4-12-linux-capturas/linha-993/claro-concluir-depois-fiel.png) · [porte](prova-r4-12-linux-capturas/linha-993/claro-concluir-depois-porte.png) · [X11](prova-r4-12-linux-capturas/linha-993/claro-concluir-depois-x11.png) | 33435 (3.844%) | 16436 (1.889%) | 2.451 / 241 |
| claro-peca-iframe | [fiel](prova-r4-12-linux-capturas/linha-993/claro-peca-iframe-fiel.png) · [porte](prova-r4-12-linux-capturas/linha-993/claro-peca-iframe-porte.png) · [X11](prova-r4-12-linux-capturas/linha-993/claro-peca-iframe-x11.png) | 17596 (2.023%) | 8825 (1.014%) | 1.713 / 230 |
| claro-piece-inspect | [fiel](prova-r4-12-linux-capturas/linha-993/claro-piece-inspect-fiel.png) · [porte](prova-r4-12-linux-capturas/linha-993/claro-piece-inspect-porte.png) · [X11](prova-r4-12-linux-capturas/linha-993/claro-piece-inspect-x11.png) | 750064 (86.225%) | 740708 (85.150%) | 106.074 / 233 |
| escuro-responder-antes | [fiel](prova-r4-12-linux-capturas/linha-993/escuro-responder-antes-fiel.png) · [porte](prova-r4-12-linux-capturas/linha-993/escuro-responder-antes-porte.png) · [X11](prova-r4-12-linux-capturas/linha-993/escuro-responder-antes-x11.png) | 83953 (9.651%) | 26443 (3.040%) | 4.670 / 233 |
| escuro-responder-depois | [fiel](prova-r4-12-linux-capturas/linha-993/escuro-responder-depois-fiel.png) · [porte](prova-r4-12-linux-capturas/linha-993/escuro-responder-depois-porte.png) · [X11](prova-r4-12-linux-capturas/linha-993/escuro-responder-depois-x11.png) | 32786 (3.769%) | 18852 (2.167%) | 2.467 / 233 |
| escuro-dispensar-antes | [fiel](prova-r4-12-linux-capturas/linha-993/escuro-dispensar-antes-fiel.png) · [porte](prova-r4-12-linux-capturas/linha-993/escuro-dispensar-antes-porte.png) · [X11](prova-r4-12-linux-capturas/linha-993/escuro-dispensar-antes-x11.png) | 36327 (4.176%) | 20591 (2.367%) | 3.008 / 233 |
| escuro-dispensar-depois | [fiel](prova-r4-12-linux-capturas/linha-993/escuro-dispensar-depois-fiel.png) · [porte](prova-r4-12-linux-capturas/linha-993/escuro-dispensar-depois-porte.png) · [X11](prova-r4-12-linux-capturas/linha-993/escuro-dispensar-depois-x11.png) | 36191 (4.160%) | 20561 (2.364%) | 3.010 / 233 |
| escuro-guardar-nota-antes | [fiel](prova-r4-12-linux-capturas/linha-993/escuro-guardar-nota-antes-fiel.png) · [porte](prova-r4-12-linux-capturas/linha-993/escuro-guardar-nota-antes-porte.png) · [X11](prova-r4-12-linux-capturas/linha-993/escuro-guardar-nota-antes-x11.png) | 35030 (4.027%) | 19085 (2.194%) | 2.685 / 233 |
| escuro-guardar-nota-depois | [fiel](prova-r4-12-linux-capturas/linha-993/escuro-guardar-nota-depois-fiel.png) · [porte](prova-r4-12-linux-capturas/linha-993/escuro-guardar-nota-depois-porte.png) · [X11](prova-r4-12-linux-capturas/linha-993/escuro-guardar-nota-depois-x11.png) | 37715 (4.336%) | 21728 (2.498%) | 3.231 / 233 |
| escuro-atividade-chat | [fiel](prova-r4-12-linux-capturas/linha-993/escuro-atividade-chat-fiel.png) · [porte](prova-r4-12-linux-capturas/linha-993/escuro-atividade-chat-porte.png) · [X11](prova-r4-12-linux-capturas/linha-993/escuro-atividade-chat-x11.png) | 63416 (7.290%) | 22313 (2.565%) | 3.726 / 233 |
| escuro-atividade-aberta | [fiel](prova-r4-12-linux-capturas/linha-993/escuro-atividade-aberta-fiel.png) · [porte](prova-r4-12-linux-capturas/linha-993/escuro-atividade-aberta-porte.png) · [X11](prova-r4-12-linux-capturas/linha-993/escuro-atividade-aberta-x11.png) | 63440 (7.293%) | 22337 (2.568%) | 3.732 / 233 |
| escuro-peca-chat | [fiel](prova-r4-12-linux-capturas/linha-993/escuro-peca-chat-fiel.png) · [porte](prova-r4-12-linux-capturas/linha-993/escuro-peca-chat-porte.png) · [X11](prova-r4-12-linux-capturas/linha-993/escuro-peca-chat-x11.png) | 41110 (4.726%) | 20525 (2.359%) | 3.037 / 233 |
| escuro-peca-aberta | [fiel](prova-r4-12-linux-capturas/linha-993/escuro-peca-aberta-fiel.png) · [porte](prova-r4-12-linux-capturas/linha-993/escuro-peca-aberta-porte.png) · [X11](prova-r4-12-linux-capturas/linha-993/escuro-peca-aberta-x11.png) | 209906 (24.130%) | 32425 (3.727%) | 6.380 / 233 |
| escuro-concluir-antes | [fiel](prova-r4-12-linux-capturas/linha-993/escuro-concluir-antes-fiel.png) · [porte](prova-r4-12-linux-capturas/linha-993/escuro-concluir-antes-porte.png) · [X11](prova-r4-12-linux-capturas/linha-993/escuro-concluir-antes-x11.png) | 127089 (14.610%) | 36530 (4.199%) | 5.958 / 233 |
| escuro-concluir-depois | [fiel](prova-r4-12-linux-capturas/linha-993/escuro-concluir-depois-fiel.png) · [porte](prova-r4-12-linux-capturas/linha-993/escuro-concluir-depois-porte.png) · [X11](prova-r4-12-linux-capturas/linha-993/escuro-concluir-depois-x11.png) | 33385 (3.838%) | 18873 (2.170%) | 2.465 / 233 |
| escuro-peca-iframe | [fiel](prova-r4-12-linux-capturas/linha-993/escuro-peca-iframe-fiel.png) · [porte](prova-r4-12-linux-capturas/linha-993/escuro-peca-iframe-porte.png) · [X11](prova-r4-12-linux-capturas/linha-993/escuro-peca-iframe-x11.png) | 18396 (2.115%) | 9467 (1.088%) | 1.666 / 217 |
| escuro-piece-inspect | [fiel](prova-r4-12-linux-capturas/linha-993/escuro-piece-inspect-fiel.png) · [porte](prova-r4-12-linux-capturas/linha-993/escuro-piece-inspect-porte.png) · [X11](prova-r4-12-linux-capturas/linha-993/escuro-piece-inspect-x11.png) | 821177 (94.400%) | 740591 (85.136%) | 88.698 / 222 |

O roteiro sai com status 1 nos dois temas porque o porte não retorna a folha de inspeção. Os pares com o aviso no chat e sem folha são evidência de divergência, não de paridade. Sem alterações no produto.

Validação: `npm run check` (733 arquivos), `npm test` (2.247 aprovados, 0 falhas, 5 pulados), `npm run test:parity` (3 verificadores) e `REQUIRE_BEND=1 npm run test:proof` (`ALL PROOFS CHECK`). A varredura de isolamento inicialmente interpretou `.exec(app.log)` como execução de processo nos dois roteiros da rodada; a leitura da mesma expressão regular passou a usar `app.log.match(...)`. O lançamento continua via `lancarAppIsolado`.
