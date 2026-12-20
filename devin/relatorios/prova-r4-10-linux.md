# Rodada 4 · tarefa 10 · Linux

**Estado: provas Linux entregues — os três itens diferem nos cenários medidos; nenhum item foi fechado.**

| Número no pedido e na auditoria | Item solicitado | Linha no `PARIDADE.md` da base `bb477bab` |
| --- | --- | --- |
| 24 | Coluna do Tutor desligado, compositor e faixa Formulário & apoio | 24 |
| 32 | Temas claro e escuro idênticos | 33 |
| 56 | Título e barra de janela do SO | 58 |

As numerações 32 e 56 vêm da auditoria anterior à inserção das notas de reabertura. Nesta base, a linha 32 é “Calculadora na faixa inferior (Bend calcview)” e a linha 56 começa “1100×700 teve 2 falhas/0 avisos nos 2 temas…”, no item de primeira abertura. A prova segue os itens nomeados no pedido.

Referência: cópia de leitura extraída da tag `v1.5.3` de `FariaDev/summa`, commit `4ff6c30692485c715875035b96467270b3e2a683`, Electron 45.6.1. Porte: build Linux de `bb477babf9840b037f56a7297fe3ec84dd073d02`, `npx tauri build --debug --no-bundle`, WebKitGTK 2.50.4. Ubuntu 22.04.5, Openbox 3.6.1 em X11/Xvfb 1440×960; ambos os apps com janela e viewport 1100×700 a DPR 1, pt-BR e rede restrita ao loopback. Cada ensaio usa um perfil novo validado por `scripts/isolamento-captura.mjs` e o mesmo curso vazio sintético, sem OpenCode real ou simulado. Nenhum item de paridade foi alterado.

Os PNGs foram capturados da janela X11 com ImageMagick. O menu nativo foi capturado da tela no mesmo retângulo, para incluir a janela do popup. Nos diffs, vermelho marca qualquer canal RGB diferente (sem tolerância), branco marca igualdade; “fortes” conta os pixels com maior delta de canal acima de 32. Não se trata de aceite de diferença de motor. O relógio da sessão não foi travado; cabeçalho e diferenças transitórias também entram na contagem.

## Linha 24 — Tutor desligado: difere

No repouso, ambos mostram “O tutor está desligado.”, “Chamar o tutor”, o compositor e a faixa “Formulário & apoio” (pares Mesa abaixo). Em um perfil novo por gesto, cliquei no compositor; escrevi e enviei uma pergunta sintética; cliquei em **Chamar o tutor**; e cliquei em **+** para iniciar outra sessão. Os cliques e a digitação foram via X11; CDP/WebDriver leram o DOM, sem injetar gestos ou estado para obter o resultado.

- **Foco, envio e Ligar:** ambos mostram “O OpenCode não está instalado.” na coluna. A fiel oferece “Instalar o OpenCode”, “Ver o log” e “Configurações do tutor”; o porte oferece “Chamar de novo” e “Ver o log”. O envio conserva o texto na fila nos dois. Após Ligar, o foco ficou em `state-opencode-install` na fiel e `connect` no porte; as capturas incluem as ajudas que ficaram visíveis após o gesto.
- **Troca de sessão:** a fiel muda para o estado de recusa na coluna; o porte preserva o convite do Tutor desligado e mostra a recusa num toast. Não tratei essa diferença funcional como antialiasing.
- **Conferir (`#check`):** na bancada sem janela de escrita nem Ambitus ativo, ficou visível e desabilitado, com “Conferir Xournal++ indisponível neste computador” nos dois apps. A largura no repouso mediu 75,23 CSS px na fiel e 74,95 no porte, por 32 px de altura; a abertura do menu Anexar preservou esse estado nos dois temas. Isso não exercita Conferir com captura disponível e não resolve as 17 falhas por tema citadas na auditoria.

| Gesto | Tema | Fiel | Porte | Diff | Pixels diferentes / 770.000 | Fortes |
| --- | --- | --- | --- | --- | ---: | ---: |
| Foco | Claro | [1.5.3](prova-r4-10-linux-capturas/foco-fiel-claro.png) | [Tauri](prova-r4-10-linux-capturas/foco-porte-claro.png) | [PNG](prova-r4-10-linux-capturas/foco-diff-claro.png) | 22.324 (2,8992%) | 13.971 |
| Foco | Escuro | [1.5.3](prova-r4-10-linux-capturas/foco-fiel-escuro.png) | [Tauri](prova-r4-10-linux-capturas/foco-porte-escuro.png) | [PNG](prova-r4-10-linux-capturas/foco-diff-escuro.png) | 23.417 (3,0412%) | 15.946 |
| Enviar | Claro | [1.5.3](prova-r4-10-linux-capturas/enviar-fiel-claro.png) | [Tauri](prova-r4-10-linux-capturas/enviar-porte-claro.png) | [PNG](prova-r4-10-linux-capturas/enviar-diff-claro.png) | 24.470 (3,1779%) | 15.085 |
| Enviar | Escuro | [1.5.3](prova-r4-10-linux-capturas/enviar-fiel-escuro.png) | [Tauri](prova-r4-10-linux-capturas/enviar-porte-escuro.png) | [PNG](prova-r4-10-linux-capturas/enviar-diff-escuro.png) | 25.326 (3,2891%) | 17.062 |
| Ligar | Claro | [1.5.3](prova-r4-10-linux-capturas/ligar-fiel-claro.png) | [Tauri](prova-r4-10-linux-capturas/ligar-porte-claro.png) | [PNG](prova-r4-10-linux-capturas/ligar-diff-claro.png) | 28.306 (3,6761%) | 20.297 |
| Ligar | Escuro | [1.5.3](prova-r4-10-linux-capturas/ligar-fiel-escuro.png) | [Tauri](prova-r4-10-linux-capturas/ligar-porte-escuro.png) | [PNG](prova-r4-10-linux-capturas/ligar-diff-escuro.png) | 29.413 (3,8199%) | 21.911 |
| Troca | Claro | [1.5.3](prova-r4-10-linux-capturas/troca-fiel-claro.png) | [Tauri](prova-r4-10-linux-capturas/troca-porte-claro.png) | [PNG](prova-r4-10-linux-capturas/troca-diff-claro.png) | 42.349 (5,4999%) | 28.671 |
| Troca | Escuro | [1.5.3](prova-r4-10-linux-capturas/troca-fiel-escuro.png) | [Tauri](prova-r4-10-linux-capturas/troca-porte-escuro.png) | [PNG](prova-r4-10-linux-capturas/troca-diff-escuro.png) | 43.069 (5,5934%) | 30.057 |
| Anexar / Conferir | Claro | [1.5.3](prova-r4-10-linux-capturas/anexar-fiel-claro.png) | [Tauri](prova-r4-10-linux-capturas/anexar-porte-claro.png) | [PNG](prova-r4-10-linux-capturas/anexar-diff-claro.png) | 23.769 (3,0869%) | 11.343 |
| Anexar / Conferir | Escuro | [1.5.3](prova-r4-10-linux-capturas/anexar-fiel-escuro.png) | [Tauri](prova-r4-10-linux-capturas/anexar-porte-escuro.png) | [PNG](prova-r4-10-linux-capturas/anexar-diff-escuro.png) | 25.687 (3,3360%) | 12.828 |

## Linha 32 — temas claro e escuro: diferem

Comparação entre apps **dentro do mesmo tema**. O DOM confirmou `light`/`dark` nos dois, a faixa de topo mediu 1100×44 CSS, com RGB (255,255,255) no claro e (22,22,22) no escuro, e a coluna do Tutor mediu 390×616 CSS em ambos. Mesmo assim, os diffs também mostram diferenças nas caixas e nos botões do leitor vazio e nos controles da janela; o resultado não é identidade visual.

| Tema | Fiel | Porte | Diff | Pixels diferentes / 770.000 | Fortes |
| --- | --- | --- | --- | ---: | ---: |
| Claro | [1.5.3](prova-r4-10-linux-capturas/mesa-fiel-claro.png) | [Tauri](prova-r4-10-linux-capturas/mesa-porte-claro.png) | [PNG](prova-r4-10-linux-capturas/mesa-diff-claro.png) | 19.262 (2,5016%) | 11.253 |
| Escuro | [1.5.3](prova-r4-10-linux-capturas/mesa-fiel-escuro.png) | [Tauri](prova-r4-10-linux-capturas/mesa-porte-escuro.png) | [PNG](prova-r4-10-linux-capturas/mesa-diff-escuro.png) | 20.032 (2,6016%) | 12.716 |

## Linha 56 — título coincide; barra e menu diferem

O gerenciador de janelas confirmou `Summa — Curso sintético R4` → `Summa — Livre` após clique na aba nos dois apps e nos dois temas. O recorte da barra (1100×44) parte das capturas Mesa sem redimensionamento. Na fiel, os controles são os círculos nativos do Electron; no porte, a legenda HTML mede 113×43 CSS e os botões não têm círculos. O clique em ≡ abriu os mesmos cinco rótulos, mas a forma e o espaçamento do popup diferem. Não revalidei arrasto, minimizar, maximizar ou fechar nesta rodada, nem usei Wayland.

| Par | Tema | Fiel | Porte | Diff | Pixels diferentes | Fortes |
| --- | --- | --- | --- | --- | ---: | ---: |
| Barra (48.400 px) | Claro | [1.5.3](prova-r4-10-linux-capturas/barra-fiel-claro.png) | [Tauri](prova-r4-10-linux-capturas/barra-porte-claro.png) | [PNG](prova-r4-10-linux-capturas/barra-diff-claro.png) | 4.814 (9,9463%) | 2.000 |
| Barra (48.400 px) | Escuro | [1.5.3](prova-r4-10-linux-capturas/barra-fiel-escuro.png) | [Tauri](prova-r4-10-linux-capturas/barra-porte-escuro.png) | [PNG](prova-r4-10-linux-capturas/barra-diff-escuro.png) | 4.691 (9,6921%) | 2.106 |
| Menu (770.000 px) | Claro | [1.5.3](prova-r4-10-linux-capturas/menu-fiel-claro.png) | [Tauri](prova-r4-10-linux-capturas/menu-porte-claro.png) | [PNG](prova-r4-10-linux-capturas/menu-diff-claro.png) | 22.522 (2,9249%) | 13.564 |
| Menu (770.000 px) | Escuro | [1.5.3](prova-r4-10-linux-capturas/menu-fiel-escuro.png) | [Tauri](prova-r4-10-linux-capturas/menu-porte-escuro.png) | [PNG](prova-r4-10-linux-capturas/menu-diff-escuro.png) | 27.242 (3,5379%) | 19.043 |
| Livre (770.000 px) | Claro | [1.5.3](prova-r4-10-linux-capturas/livre-fiel-claro.png) | [Tauri](prova-r4-10-linux-capturas/livre-porte-claro.png) | [PNG](prova-r4-10-linux-capturas/livre-diff-claro.png) | 16.588 (2,1543%) | 9.984 |
| Livre (770.000 px) | Escuro | [1.5.3](prova-r4-10-linux-capturas/livre-fiel-escuro.png) | [Tauri](prova-r4-10-linux-capturas/livre-porte-escuro.png) | [PNG](prova-r4-10-linux-capturas/livre-diff-escuro.png) | 17.543 (2,2783%) | 10.718 |

## Verificação

`node --test tests/casca-r12-followup.test.mjs tests/isolamento-captura.test.mjs`: 30 passaram, 0 falharam. Foram alterados apenas o relatório e os PNGs; não foi executada a suíte completa.
