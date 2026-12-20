# Rodada 4 · tarefa 10 · macOS

**Provas entregues no macOS; paridade parcial.** Dez pares capturados e medidos. Nenhuma caixa em PARIDADE.md foi alterada.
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

No estado inicial, os dois apps mostram »O tutor está desligado.«, o botão »Chamar o tutor«, o composer e o texto »Formulário & apoio«, nos dois temas. Na linha y=200 as divisórias estão em x=675 e x=709 nos quatro PNGs. O controle Conferir aparece em ambos; o porte registrou `captureAvailable=true ambitusLinked=false` com Tutor desligado. O recorte de Conferir e entorno (x=770–849, y=580–622) difere em 372 pixels (190 fortes) no claro e 370 (206 fortes) no escuro. Não reexecutei o comparador estrutural das 17 falhas/tema da auditoria nem acionei a captura de escrita; estes PNGs não substituem essas verificações.

**Divergência nos quatro gestos, nos dois temas:** ambos chegam a »O tutor não atendeu. / O OpenCode não está instalado.«, mas a fiel oferece **Instalar o OpenCode · Ver o log · Configurações do tutor** e o porte oferece **Chamar de novo · Ver o log**. Em Enviar ambos guardam »Teste sintetico« sob »Guardada. Vai quando ele atender.« sem mensagem enviada; no porte aparece ainda a borda de foco do botão de envio. No clique em Chamar o tutor, a fiel também mostrou a dica de instalação no estado fotografado; essa dica entra na contagem do diff.

Não é só diferença de motor: o log da fiel registra `pi-connect` com a chave `err.opencode.notFound` (`desk/src/agents/opencode-process.cjs:290`); o porte registra `STUB desk.connect "tutor desligado"` e rejeita com texto já localizado (`casca-real/apoio-shim.mjs:27,1291`). O renderer encaminha `error.message` (`casca-real/src/connect-flight.mjs:190`), e o núcleo escolhe os botões pela presença da **chave** (`casca-real/src/generated/tutorstate.core.js:474–479,515–534`), não pela frase em português. Por isso o teste que verifica apenas a frase passa mesmo com ações visualmente diferentes. Nenhum código foi alterado nesta tarefa de prova.

| Gesto | Tema | Fiel | Porte | Diff | Janela: diferentes / 770.000 | Δ ≥ 32 |
| --- | --- | --- | --- | --- | ---: | ---: |
| Focar composer | Claro | [PNG](prova-r4-10-macos-capturas/foco-claro-fiel.png) | [PNG](prova-r4-10-macos-capturas/foco-claro-porte.png) | [PNG](prova-r4-10-macos-capturas/foco-claro-diff.png) | 16.256 (2,111%) | 7.379 |
| Focar composer | Escuro | [PNG](prova-r4-10-macos-capturas/foco-escuro-fiel.png) | [PNG](prova-r4-10-macos-capturas/foco-escuro-porte.png) | [PNG](prova-r4-10-macos-capturas/foco-escuro-diff.png) | 16.260 (2,112%) | 7.749 |
| Enviar | Claro | [PNG](prova-r4-10-macos-capturas/enviar-claro-fiel.png) | [PNG](prova-r4-10-macos-capturas/enviar-claro-porte.png) | [PNG](prova-r4-10-macos-capturas/enviar-claro-diff.png) | 17.651 (2,292%) | 8.209 |
| Enviar | Escuro | [PNG](prova-r4-10-macos-capturas/enviar-escuro-fiel.png) | [PNG](prova-r4-10-macos-capturas/enviar-escuro-porte.png) | [PNG](prova-r4-10-macos-capturas/enviar-escuro-diff.png) | 17.658 (2,293%) | 8.551 |
| Chamar o tutor | Claro | [PNG](prova-r4-10-macos-capturas/chamar-claro-fiel.png) | [PNG](prova-r4-10-macos-capturas/chamar-claro-porte.png) | [PNG](prova-r4-10-macos-capturas/chamar-claro-diff.png) | 24.909 (3,235%) | 16.535 |
| Chamar o tutor | Escuro | [PNG](prova-r4-10-macos-capturas/chamar-escuro-fiel.png) | [PNG](prova-r4-10-macos-capturas/chamar-escuro-porte.png) | [PNG](prova-r4-10-macos-capturas/chamar-escuro-diff.png) | 24.914 (3,236%) | 16.877 |
| Trocar da matéria sintética para Livre | Claro | [PNG](prova-r4-10-macos-capturas/livre-claro-fiel.png) | [PNG](prova-r4-10-macos-capturas/livre-claro-porte.png) | [PNG](prova-r4-10-macos-capturas/livre-claro-diff.png) | 13.324 (1,730%) | 5.837 |
| Trocar da matéria sintética para Livre | Escuro | [PNG](prova-r4-10-macos-capturas/livre-escuro-fiel.png) | [PNG](prova-r4-10-macos-capturas/livre-escuro-porte.png) | [PNG](prova-r4-10-macos-capturas/livre-escuro-diff.png) | 13.315 (1,729%) | 6.235 |

Roteiro: `scripts/gestos.swift` com eventos CGEvent reais, não cliques injetados no DOM. Em coordenadas de tela, foco no composer (890,635), digitação e seta de envio (1167,713), clique separado em depósito novo no botão Chamar o tutor (1021,439) e troca para Livre (248,163) após a tentativa de uso do Tutor. Comparação com o `pngjs` já instalado no porte.

### 32 · Temas

Não são pixel a pixel idênticos nesta Mesa. A amostra em (300,100) dá `#ffffff` no claro e `#161616` no escuro dos dois lados. O diff evidencia diferenças em glifos, ícones, traços do retângulo de soltar PDF e cantos de controles. Só na linha superior do tracejado (y=284, x=54–619) são 453 pixels diferentes por tema, dos quais 306/291 fortes no claro/escuro. Não foi demonstrado zero pixels fortes fora de glifos/traços nem equivalência estrutural da árvore; não há aceite de diferença de motor. Não é prova sobre todas as telas nem sobre persistência.

### 56 · Título e barra nativa

Os quatro lançamentos iniciais publicaram `Summa — Estudo (B.1)` em AX; após clicar na aba Livre, AX publicou `Summa — Livre` nos dois apps e temas. Os três controles nativos aparecem dos dois lados. Com o SO claro a barra fica clara nos dois temas do app: (300,12) = `#ffffff`; a linha imediatamente inferior (300,31) = `#e6e6e6` nos quatro PNGs iniciais. A barra inicial do claro difere em 12 pixels junto aos controles, todos com Δ=1; no escuro do app, e em todos os pares de gestos, o recorte é exatamente igual. Não exercitei a aparência escura do SO, arrasto, menus ou cliques nos três controles nativos.

## Verificações

- Build Tauri: `Finished 1 bundle at:` → `Summa.app` (67.38 MiB).
- `node --test tests/casca-r12-followup.test.mjs tests/isolamento-captura.test.mjs`: `ℹ tests 30`, `ℹ pass 30`, `ℹ fail 0`.
- Inspeção dos pares e dimensões: 10 pares de 1100×700; sem alteração de código, sem PR e sem execução de suítes completas (parte A não compõe esta tarefa).
