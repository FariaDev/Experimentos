# Pares que faltavam no Linux — Summa 1.5.3 × porte Tauri

**Estado: parcial.** Seis pares de seleção, citação e diálogo de anotação nos temas claro e escuro. O diálogo do porte abre com erro. Foto pelo celular fica para a próxima etapa. Nenhum item de `PARIDADE.md` foi fechado.

## Ambiente e método

- Ubuntu 22.04.5 LTS, Xvfb 1440 × 960 com Openbox; janela e viewport de 1100 × 700 a DPR 1 nos dois apps, como nos recortes principais da primeira rodada. Interface em português.
- Fiel: tag `v1.5.3`, commit `4ff6c30692485c715875035b96467270b3e2a683`, Electron 45.6.1. Porte: base `6384810d4ce092569d96d52cf860602cc15726dd`, build `npx tauri build --debug --no-bundle`, WebKitGTK 2.50.4 e tauri-driver 2.2.0.
- Perfis independentes criados com `isolamento-captura.mjs`, rede restrita ao loopback. O único material era o PDF de uma página `Orion.pdf`, gerado para este teste e aberto pelo seletor de materiais da Mesa no curso sintético. Não foi semeada seleção, anotação ou conteúdo do tutor.
- Seleção real com press/move/release no texto do PDF: CDP Input na fiel (o arraste X11 não selecionou nesta montagem) e xdotool no porte. Os cliques e o atalho foram feitos via X11; CDP/WebDriver conferiram o estado do DOM sem inserir a citação ou a anotação.
- PNGs da janela capturados com ImageMagick `import`; todos os 18 PNGs conferidos visualmente, incluindo os mapas. Os mapas vêm de `compare -metric AE -fuzz 0 -highlight-color red -lowlight-color white`: contam qualquer diferença de canal, inclusive de um nível. Denominador: 770.000 pixels por par. A comparação é descritiva da janela inteira, não substitui o comparador com estado travado nem prova aceite de paridade.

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

| Estado | Tema | Fiel | Porte | Mapa | Pixels diferentes |
| --- | --- | --- | --- | --- | ---: |
| Diálogo de anotação | Claro | [1.5.3](linux-pares-faltantes-capturas/tinta-anotacao/fiel-claro.png) | [Tauri](linux-pares-faltantes-capturas/tinta-anotacao/porte-claro.png) | [Diff](linux-pares-faltantes-capturas/tinta-anotacao/diff-claro.png) | 66.118 (8,5868%) |
| Diálogo de anotação | Escuro | [1.5.3](linux-pares-faltantes-capturas/tinta-anotacao/fiel-escuro.png) | [Tauri](linux-pares-faltantes-capturas/tinta-anotacao/porte-escuro.png) | [Diff](linux-pares-faltantes-capturas/tinta-anotacao/diff-escuro.png) | 347.324 (45,1070%) |

## Foto pelo celular

Pendente nesta etapa.
