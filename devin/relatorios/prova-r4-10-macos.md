# Rodada 4 · tarefa 10 · macOS

**Parcial — par inicial capturado e medido.** Nenhuma caixa em PARIDADE.md foi alterada.
Os números **24 / 32 / 56** abaixo são os da auditoria; as caixas no commit medido estão nas linhas **24 / 33 / 58**, respectivamente.

- **Fiel:** Electron 45.6.1, tag `v1.5.3` (`4ff6c306`), exportada por `git archive` do repositório somente leitura e preparada com `npm ci`.
- **Porte:** `bb477bab`, `npm ci` e `npm run tauri build -- --debug --bundles app`, executado pelo binário interno de `Summa.app`.
- **Ambiente:** macOS 26.6.2, monitor lógico 1600×1200 a 1×, aparência **clara do SO**, posição de janela (100,110), **1100×700 pt / 1100×700 px** nos dois apps e temas. Tema do app semeado, sem mudar a aparência do SO.
- **Isolamento:** `criarBaseIsolada`, `ambienteIsolado`, `conferirSementeSintetica` e `lancarAppIsolado` de `scripts/isolamento-captura.mjs` em cada lançamento; semente existente `mesa-limpa` com `OPCOES_TUTOR_DESLIGADO` e geometria comum. Matéria sintética »Estudo (B.1)«, Tutor sem OpenCode nem fake, sem PDF nem conversa real. Título lido pela árvore de acessibilidade; captura por ID da janela (`screencapture -x -o -l`), sem sombra.

## Pares da Mesa

| Tema do app | Fiel | Porte | Diff | Janela: pixels RGBA diferentes | Janela: Δ ≥ 32 |
| --- | --- | --- | --- | ---: | ---: |
| Claro | [PNG](prova-r4-10-macos-capturas/mesa-claro-fiel.png) | [PNG](prova-r4-10-macos-capturas/mesa-claro-porte.png) | [PNG](prova-r4-10-macos-capturas/mesa-claro-diff.png) | 12.952 / 770.000 (1,682%) | 4.796 |
| Escuro | [PNG](prova-r4-10-macos-capturas/mesa-escuro-fiel.png) | [PNG](prova-r4-10-macos-capturas/mesa-escuro-porte.png) | [PNG](prova-r4-10-macos-capturas/mesa-escuro-diff.png) | 12.939 / 770.000 (1,680%) | 4.707 |

Comparação sem deslocamento, reamostragem ou exclusão de antialiasing: para cada pixel, Δ é o maior delta absoluto dos quatro canais RGBA de 8 bits. Preto = igual; amarelo = Δ de 1 a 31; rosa = Δ ≥ 32. Recortes medidos no mesmo PNG, com limites superiores exclusivos:

| Recorte | Área, px | Claro: diferentes / fortes | Escuro: diferentes / fortes |
| --- | ---: | ---: | ---: |
| Barra nativa | 34.100 (y=0–30) | 12 / 0 (0,035%) | 0 / 0 |
| Mesa, abaixo da barra | 735.900 (y=31–699) | 12.940 / 4.796 (1,758%) | 12.939 / 4.707 (1,758%) |
| Entorno da faixa Formulário & apoio | 21.840 (x=675–709, y=76–699) | 786 / 595 (3,599%) | 785 / 593 (3,594%) |
| Entorno da coluna do Tutor | 243.360 (x=710–1099, y=76–699) | 6.254 / 2.214 (2,570%) | 6.253 / 2.187 (2,569%) |

### 24 · Tutor desligado

No estado inicial, os dois apps mostram »O tutor está desligado.«, o botão »Chamar o tutor«, o composer e o texto »Formulário & apoio«, nos dois temas. O controle Conferir aparece em ambos; o porte registrou `captureAvailable=true ambitusLinked=false` com Tutor desligado. Isso não certifica a geometria nem o gesto de captura do `#check`. Os pares após os gestos ainda estão em verificação.

### 32 · Temas

Não são pixel a pixel idênticos nesta Mesa. A amostra em (300,100) dá `#ffffff` no claro e `#161616` no escuro dos dois lados. O diff evidencia diferenças em glifos, ícones, traços do retângulo de soltar PDF e cantos de controles. Não foi demonstrado zero pixels fortes fora de glifos/traços nem equivalência estrutural da árvore; não há aceite de diferença de motor. Não é prova sobre todas as telas nem sobre persistência.

### 56 · Título e barra nativa

Os quatro lançamentos publicaram `Summa — Estudo (B.1)` em AX. Os três controles nativos aparecem dos dois lados. Com o SO claro a barra fica clara nos dois temas do app: (300,12) = `#ffffff`; a linha imediatamente inferior (300,31) = `#e6e6e6` nos quatro PNGs. Apenas o recorte da barra no tema escuro do app é exatamente igual. A verificação da troca para Livre está em andamento; aparência escura do SO, menus e controles da janela não estão cobertos por este par inicial.
