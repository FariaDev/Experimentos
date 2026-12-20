# Rodada 4 — tarefa 10 · Windows

**Resultado:** a prova encontra divergências nos três itens. O texto do título coincide; os dois apps conservaram o escuro na reabertura observada. Isso não equivale a paridade visual nem fecha nenhum item.

| Referência no pedido | Item no `PARIDADE.md` da base avaliada | Veredito no Windows |
|---|---|---|
| Linha 24 | L24: Tutor desligado | Diverge depois de enviar/chamar: a mensagem de erro coincide, mas as ações oferecidas não. |
| Linha 32 | L33: Tema claro e escuro idênticos | Diverge nos pares de mesa e nas Configurações, apesar de coincidir nas amostras de fundo e conservar o escuro neste ensaio. |
| Linha 56 | L58: Título e barra de janela do SO | O título coincide em Matéria e Livre; barra e popup divergem. |

## Ambiente e método

- Windows Server 2022 Standard, build 20348, DPI 96 (100%), WebView2 159.0.4402.72. Referência: executável do instalador oficial Windows Summa 1.5.3 (não renderer de desenvolvimento). Porte: executável Tauri de depuração da base `bb477babf9840b037f56a7297fe3ec84dd073d02`, com a casca real.
- Só dados sintéticos: matéria **Curso sintético R4-10**, sem PDFs, provedores ou credenciais; mensagem **Mensagem sintetica R4-10**. [`lancar.mjs`](prova-r4-10-windows/lancar.mjs) semeia e abre ambos via [`isolamento-captura.mjs`](../../summa-nativo/tauri/scripts/isolamento-captura.mjs), com runtime e perfis separados. O Tutor foi exercitado sem OpenCode, não com um provedor real.
- [`capturar.ps1`](prova-r4-10-windows/capturar.ps1) captura a janela visível, incluindo o popup quando aberto, e mede título/retângulos Win32/DWM. As duas áreas cliente são **1100×700**, origem **(1,0)** relativa à moldura. PNGs **1102×701**; origens de tela **(79,80)** na 1.5.3 e **(87,80)** no porte. Comparação alinhada pela origem de cada janela, sem redimensionar.
- [`comparar.mjs`](prova-r4-10-windows/comparar.mjs): pixel diferente = pelo menos um canal RGB diferente; Δ máx. = maior diferença absoluta em um canal, 0–255. Sem limiar ou máscara; vermelho no diff indica mudança. Cada célula abaixo informa **pixels diferentes / porcentagem / Δ máx.**. Horários de sessão gerados durante os testes e contornos de foco podem diferir nos PNGs; por isso o total bruto não mede só o comportamento do item. Os recortes e a inspeção visual distinguem diferenças localizadas.

## Imagens e números — janelas inteiras (772.502 pixels por par)

| Estado | Claro: imagens | Claro: medida | Escuro: imagens | Escuro: medida |
|---|---|---:|---|---:|
| Mesa, tutor desligado | [1.5.3](prova-r4-10-windows/fiel-claro-mesa.png) · [Porte](prova-r4-10-windows/porte-claro-mesa.png) · [Diff](prova-r4-10-windows/diff-claro-mesa.png) | 8293 / 1,0735% / 241 | [1.5.3](prova-r4-10-windows/fiel-escuro-mesa.png) · [Porte](prova-r4-10-windows/porte-escuro-mesa.png) · [Diff](prova-r4-10-windows/diff-escuro-mesa.png) | 5623 / 0,7279% / 233 |
| Composer focado com texto | [1.5.3](prova-r4-10-windows/fiel-claro-foco.png) · [Porte](prova-r4-10-windows/porte-claro-foco.png) · [Diff](prova-r4-10-windows/diff-claro-foco.png) | 8893 / 1,1512% / 241 | [1.5.3](prova-r4-10-windows/fiel-escuro-foco.png) · [Porte](prova-r4-10-windows/porte-escuro-foco.png) · [Diff](prova-r4-10-windows/diff-escuro-foco.png) | 8877 / 1,1491% / 233 |
| Depois de enviar | [1.5.3](prova-r4-10-windows/fiel-claro-envio.png) · [Porte](prova-r4-10-windows/porte-claro-envio.png) · [Diff](prova-r4-10-windows/diff-claro-envio.png) | 10692 / 1,3841% / 241 | [1.5.3](prova-r4-10-windows/fiel-escuro-envio.png) · [Porte](prova-r4-10-windows/porte-escuro-envio.png) · [Diff](prova-r4-10-windows/diff-escuro-envio.png) | 10673 / 1,3816% / 233 |
| Depois de Chamar o tutor | [1.5.3](prova-r4-10-windows/fiel-claro-ligar.png) · [Porte](prova-r4-10-windows/porte-claro-ligar.png) · [Diff](prova-r4-10-windows/diff-claro-ligar.png) | 8953 / 1,1590% / 241 | [1.5.3](prova-r4-10-windows/fiel-escuro-ligar.png) · [Porte](prova-r4-10-windows/porte-escuro-ligar.png) · [Diff](prova-r4-10-windows/diff-escuro-ligar.png) | 8892 / 1,1511% / 233 |
| Troca para Livre | [1.5.3](prova-r4-10-windows/fiel-claro-livre.png) · [Porte](prova-r4-10-windows/porte-claro-livre.png) · [Diff](prova-r4-10-windows/diff-claro-livre.png) | 35354 / 4,5766% / 241 | [1.5.3](prova-r4-10-windows/fiel-escuro-livre.png) · [Porte](prova-r4-10-windows/porte-escuro-livre.png) · [Diff](prova-r4-10-windows/diff-escuro-livre.png) | 35356 / 4,5768% / 233 |
| Menu aberto | [1.5.3](prova-r4-10-windows/fiel-claro-menu.png) · [Porte](prova-r4-10-windows/porte-claro-menu.png) · [Diff](prova-r4-10-windows/diff-claro-menu.png) | 33111 / 4,2862% / 255 | [1.5.3](prova-r4-10-windows/fiel-escuro-menu.png) · [Porte](prova-r4-10-windows/porte-escuro-menu.png) · [Diff](prova-r4-10-windows/diff-escuro-menu.png) | 36847 / 4,7698% / 255 |

| Ensaio adicional de tema | Imagens | Medida |
|---|---|---:|
| Claro → Escuro em Configurações → Aparência e avisos | [1.5.3](prova-r4-10-windows/fiel-claro-para-escuro.png) · [Porte](prova-r4-10-windows/porte-claro-para-escuro.png) · [Diff](prova-r4-10-windows/diff-claro-para-escuro.png) | 49288 / 6,3803% / 233 |
| Reaberto em escuro, na aba Livre | [1.5.3](prova-r4-10-windows/fiel-escuro-reaberto.png) · [Porte](prova-r4-10-windows/porte-escuro-reaberto.png) · [Diff](prova-r4-10-windows/diff-escuro-reaberto.png) | 7279 / 0,9423% / 222 |

## Recortes (coordenadas do PNG, limite final exclusivo)

| Região | Recorte `x0,y0,x1,y1` | Total | Claro: diff e medida | Escuro: diff e medida |
|---|---|---:|---|---|
| Tutor + faixa, mesa em repouso | `676,44,1101,700` | 278800 | [diff](prova-r4-10-windows/diff-claro-tutor.png) · 761 / 0,2730% / 241 | [diff](prova-r4-10-windows/diff-escuro-tutor.png) · 748 / 0,2683% / 233 |
| Barra, mesa em repouso | `0,0,1102,43` | 47386 | [diff](prova-r4-10-windows/diff-claro-barra.png) · 2458 / 5,1872% / 233 | [diff](prova-r4-10-windows/diff-escuro-barra.png) · 2459 / 5,1893% / 222 |
| Região do popup | `0,30,254,240` | 53340 | [diff](prova-r4-10-windows/diff-claro-menu-recorte.png) · 23666 / 44,3682% / 255 | [diff](prova-r4-10-windows/diff-escuro-menu-recorte.png) · 27408 / 51,3836% / 255 |

## Linha 24 — Tutor desligado

A mesa de ambos exibe “O tutor está desligado”, “Chamar o tutor”, o composer e a faixa “Formulário & apoio”. Medidas da 1.5.3 em coordenadas cliente CSS `[x,y,largura,altura]`: coluna `[710,44,390,616]`, composer `[710,476,390,184]`, entrada `[731,507,346,72]`, faixa `[675,44,34,656]`; “Conferir” `[767,587,75.23,32]` (largura arredondada). No PNG dos dois apps, a borda superior do campo aparece em `y=498` em `x=950` e o divisor Tutor/faixa em `x=710` em `y=150`, nos dois temas. A geometria DOM do porte não foi medida: esses pontos são amostras do PNG, não uma comparação de todas as caixas.

Focar e digitar conserva o estado desligado. Enviar deixa a mensagem na fila — “Guardada. Vai quando ele atender.” — e tanto enviar como chamar levam a “O tutor não atendeu. O OpenCode não está instalado.” Nos pares de erro, a 1.5.3 oferece **Instalar o OpenCode**, **Ver o log** e **Configurações do tutor**; o porte oferece **Chamar de novo** e **Ver o log**. “Conferir” aparece em ambos, mas não foi acionado com Xournal++ nem foi repetido o gate histórico de 17 falhas por tema. Os pares de troca para Livre mostram a aba e o título; não isolam a recusa ao trocar entre duas matérias mantendo o Tutor desligado.

## Linha 32 — temas

Nos pares de mesa o fundo amostrado em `(600,200)` é **#FFFFFF** no claro e **#161616** no escuro em ambos; em `(500,43)` a linha inferior da barra é **#E0E0E0** e **#393939**, respectivamente. A 1.5.3 mede texto base **#161616** no claro e **#F4F4F4** no escuro pelo DOM. Isso não torna os PNGs idênticos (ver mesa e barra). Não houve validação de equivalência da árvore nem de todos os tokens CSS do WebView2.

Partindo de claro, o clique em **Escuro** seleciona a opção e repinta imediatamente em ambos. Após fechar e reabrir a mesma base isolada de cada app, ambos voltaram escuros na aba Livre. Na 1.5.3, `desk.json` ficou `dark` e o DOM reaberto reportou `colorScheme: dark`; no porte, `estado.json` ficou `dark` e a captura e o log de aparência reabertos mostram o escuro. Os arquivos alternativos semeados pelo lançador continuaram `light` (`estado.json` no Electron e `desk.json` no Tauri); não são evidência de regressão, nem esta prova estabelece precedência entre arquivos. A tela de Configurações também difere nos controles de janela no canto superior direito.

## Linha 56 — título, barra e popup

O título retornado pelo Win32 coincide nos dois temas: **Summa — Curso sintético R4-10** e, após troca de aba, **Summa — Livre**. O título Win32 não é pintado como uma legenda separada nesses PNGs: a faixa de **43 px** é o overlay superior, com os botões e o rótulo de matéria. Os fundos amostrados no overlay em `(500,1)` são **#FFFFFF** (claro) e **#161616** (escuro), iguais entre apps; o recorte da barra ainda diverge em cerca de **5,19%** nos dois temas. Na captura com o menu aberto, o popup da 1.5.3 é arredondado e mais alto; o do porte é retangular e mais compacto. Em `(18,45)` o fundo do popup é **#FFFFFF** na 1.5.3 × **#F0F0F0** no porte, nos dois temas. A porcentagem do recorte mede a região inteira, inclusive o fundo exposto pela diferença de geometria, não só a cor dos pixels do menu.

Não foram exercitados todos os botões da janela, arrasto, maximização, submenu/atalhos, outros DPIs, modo de tema do sistema nem a persistência do sentido inverso (escuro → claro). O aviso do isolamento `AVISO_SERVE_NAO_VERIFICAVEL: sem lsof/ps para identificar o opencode serve pela base` impede afirmar que o guard verificou processos remanescentes; a sessão de prova usou runtime sintético sem OpenCode. Sem alterações em produção ou na lista de paridade.
