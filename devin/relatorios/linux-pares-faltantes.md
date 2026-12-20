# Pares que faltavam no Linux — Summa 1.5.3 × porte Tauri

**Estado: parcial.** Oito pares e duas capturas da 1.5.3 sem equivalente no porte, nos temas claro e escuro. O diálogo de anotação do porte abre com erro e a foto aceita pelo servidor não aparece no compositor do porte. Nenhum item de `PARIDADE.md` foi fechado.

| Área | Estado | Diferença no claro | Diferença no escuro | Resultado |
| --- | --- | ---: | ---: | --- |
| Seleção de texto | Arrastar no PDF | 2,8819% | 3,5255% | Mesmo trecho, botão flutuante **Citar** nos dois apps |
| Seleção de texto | Citar no compositor | 2,8181% | 3,4284% | Mesma citação, com fonte e página |
| Tinta | Diálogo de anotação | 8,5868% | 45,1070% | Diálogo abre nos dois; o porte exibe erro |
| Foto pelo celular | Menu antes de ligar | 3,3930% | 4,1018% | **Foto do celular** disponível nos dois apps |
| Foto pelo celular | Anexo recebido | — | — | Miniatura só na 1.5.3; sem par comparável |

## Ambiente e método

- Ubuntu 22.04.5 LTS, Xvfb 1440 × 960 com Openbox; janela e viewport de 1100 × 700 a DPR 1 nos dois apps, como nos recortes principais da primeira rodada. Interface em português.
- Fiel: tag `v1.5.3`, commit `4ff6c30692485c715875035b96467270b3e2a683`, Electron 45.6.1. Porte: base `6384810d4ce092569d96d52cf860602cc15726dd`, build `npx tauri build --debug --no-bundle`, WebKitGTK 2.50.4 e tauri-driver 2.2.0.
- Perfis independentes criados com `isolamento-captura.mjs`, rede restrita ao loopback. O único material era o PDF de uma página `Orion.pdf`, gerado para este teste e aberto pelo seletor de materiais da Mesa no curso sintético. Não foi semeada seleção, anotação ou conteúdo do tutor.
- Seleção real com press/move/release no texto do PDF: CDP Input na fiel (o arraste X11 não selecionou nesta montagem) e xdotool no porte. Os cliques e o atalho foram feitos via X11; CDP/WebDriver conferiram o estado do DOM sem inserir a citação ou a anotação.
- PNGs da janela capturados com ImageMagick `import`; os 26 PNGs foram conferidos visualmente, incluindo os mapas. Não há QR, URL de sessão, token ou caminho pessoal nas imagens. Os mapas vêm de `compare -metric AE -fuzz 0 -highlight-color red -lowlight-color white`: contam qualquer diferença de canal, inclusive de um nível. Denominador: 770.000 pixels por par. A comparação é descritiva da janela inteira, não substitui o comparador com estado travado nem prova aceite de paridade.

## Seleção de texto

- **Seleção:** o mesmo trecho, “Capitulo 1 Fundamentos”, ficou integralmente destacado. Nos dois apps o botão flutuante expõe apenas **Citar**; **Anotar** não aparece nesse controle. No porte, o destaque termina mais à direita e o botão Citar fica um pouco mais abaixo e à direita.
- **Citar:** o clique inseriu o mesmo trecho no compositor, seguido de `(Orion.pdf, p. 1)`. Após a citação, `Ctrl+Home` trouxe o início do rascunho para a área visível antes da captura. Não foi enviada mensagem ao tutor. Além das diferenças de desenho do PDF, aparecem diferenças no peso do texto, na barra de rolagem e nos controles de janela.

| Estado | Tema | Fiel | Porte | Mapa | Pixels diferentes |
| --- | --- | --- | --- | --- | ---: |
| Seleção | Claro | [1.5.3](linux-pares-faltantes-capturas/selecao-texto/fiel-claro.png) | [Tauri](linux-pares-faltantes-capturas/selecao-texto/porte-claro.png) | [Diff](linux-pares-faltantes-capturas/selecao-texto/diff-claro.png) | 22.191 (2,8819%) |
| Seleção | Escuro | [1.5.3](linux-pares-faltantes-capturas/selecao-texto/fiel-escuro.png) | [Tauri](linux-pares-faltantes-capturas/selecao-texto/porte-escuro.png) | [Diff](linux-pares-faltantes-capturas/selecao-texto/diff-escuro.png) | 27.146 (3,5255%) |
| Citar | Claro | [1.5.3](linux-pares-faltantes-capturas/selecao-citar/fiel-claro.png) | [Tauri](linux-pares-faltantes-capturas/selecao-citar/porte-claro.png) | [Diff](linux-pares-faltantes-capturas/selecao-citar/diff-claro.png) | 21.699 (2,8181%) |
| Citar | Escuro | [1.5.3](linux-pares-faltantes-capturas/selecao-citar/fiel-escuro.png) | [Tauri](linux-pares-faltantes-capturas/selecao-citar/porte-escuro.png) | [Diff](linux-pares-faltantes-capturas/selecao-citar/diff-escuro.png) | 26.399 (3,4284%) |

## Tinta — anotação do PDF

O mesmo trecho foi selecionado de novo e `Ctrl+Shift+N` abriu **Anotações do material** com o trecho já preenchido e a página 1 nos dois apps. Segue o estado `tinta-dialogo` dos roteiros `capturar-153-b11sel.mjs` e `provar-tauri-b11sel.mjs`, com o atalho Linux. Não é tinta do Ambitus/Xournal++.

**Diferença funcional, nos dois temas:** a fiel exibe “Nenhuma anotação ainda. Selecione um trecho no PDF para anotar.” O porte exibe `undefined is not an object (evaluating 'annotCore.scopeOf')` no mesmo espaço; o trecho e os campos ainda aparecem. A captura cobre o diálogo, não a gravação, reabertura ou desenho de marca sobre a página. A diferença de pixels no escuro inclui grandes áreas de fundo quase iguais: por exemplo, no chat em (950, 300), RGB (9, 9, 9) na fiel e (10, 10, 10) no porte.

No porte, `studyNotesSave` passa pela mesma resolução de escopo que falhou na leitura (`escopoAtual` → `scopeOf` em `estudo-shim.mjs`), antes de gravar. Esse erro bloqueia a gravação nesse cenário pelo fluxo do código; não foi acionado **Salvar anotação** na sessão de captura.

| Estado | Tema | Fiel | Porte | Mapa | Pixels diferentes |
| --- | --- | --- | --- | --- | ---: |
| Diálogo de anotação | Claro | [1.5.3](linux-pares-faltantes-capturas/tinta-anotacao/fiel-claro.png) | [Tauri](linux-pares-faltantes-capturas/tinta-anotacao/porte-claro.png) | [Diff](linux-pares-faltantes-capturas/tinta-anotacao/diff-claro.png) | 66.118 (8,5868%) |
| Diálogo de anotação | Escuro | [1.5.3](linux-pares-faltantes-capturas/tinta-anotacao/fiel-escuro.png) | [Tauri](linux-pares-faltantes-capturas/tinta-anotacao/porte-escuro.png) | [Diff](linux-pares-faltantes-capturas/tinta-anotacao/diff-escuro.png) | 347.324 (45,1070%) |

## Foto pelo celular

**Menu antes de ligar (`celular-popover`).** Clique em **Anexar**, com o ponteiro sobre **Foto do celular**, sem clicar nessa opção até depois da captura. O menu e a dica são legíveis nos dois apps. A caixa ocupa a mesma região; há diferenças de sombra, de peso no rótulo escuro e nos controles e na rolagem da janela.

**Recepção (`celular-anexo-recebido`).** Após a captura do menu, o clique abriu o servidor real em loopback, num namespace de rede sem interface externa. Nos dois apps e temas, o GET da página retornou HTTP 200 e o POST de um JPEG sintético de 320 × 240 retornou HTTP 201 com uma foto aceita. Na 1.5.3, a miniatura apareceu na bandeja do compositor; `Esc` fechou o popover e a miniatura permaneceu visível. Nenhuma mensagem foi enviada ao tutor.

**Falha do porte, nos dois temas.** O renderer recebeu o evento da foto e o estado `received`, mas a bandeja ficou sem miniatura. O evento chega como um `Array` de números via `phone.rs` e `shim-boot.mjs`; `uprightFile` em `phone-photo.mjs` passa esse valor diretamente a `Blob`. Uma sonda no mesmo WebKitGTK, sem alterar o evento nem inserir anexo, reproduziu `InvalidStateError` na decodificação desse `Blob`; os mesmos bytes como `Uint8Array` decodificaram para 320 × 240. Não foi publicada uma bandeja vazia como captura de anexo recebido, nem gerado um mapa para esse estado.

| Estado | Tema | Fiel | Porte | Mapa | Pixels diferentes |
| --- | --- | --- | --- | --- | ---: |
| Menu antes de ligar | Claro | [1.5.3](linux-pares-faltantes-capturas/celular-popover/fiel-claro.png) | [Tauri](linux-pares-faltantes-capturas/celular-popover/porte-claro.png) | [Diff](linux-pares-faltantes-capturas/celular-popover/diff-claro.png) | 26.126 (3,3930%) |
| Menu antes de ligar | Escuro | [1.5.3](linux-pares-faltantes-capturas/celular-popover/fiel-escuro.png) | [Tauri](linux-pares-faltantes-capturas/celular-popover/porte-escuro.png) | [Diff](linux-pares-faltantes-capturas/celular-popover/diff-escuro.png) | 31.584 (4,1018%) |
| Anexo recebido | Claro | [1.5.3](linux-pares-faltantes-capturas/celular-anexo-recebido/fiel-claro.png) | Sem miniatura | — | — |
| Anexo recebido | Escuro | [1.5.3](linux-pares-faltantes-capturas/celular-anexo-recebido/fiel-escuro.png) | Sem miniatura | — | — |

**Lacunas:** celular físico, câmera, leitura de QR e tráfego pela LAN não foram testados; o POST em loopback exercitou a transferência e a entrega ao renderer, não a conectividade entre aparelhos. A página móvel e o popover com o servidor ativo não foram capturados.
