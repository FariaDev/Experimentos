# Rodada 4 — tarefa 12 no Windows

**Estado: parcial; sem veredito para as linhas 341 e 993.** Somente Windows Server 2022; referência Summa 1.5.3, tag `v1.5.3` (commit `4ff6c306`), porte Tauri na base `bb477bab` de `summa-nativo/fase-1`.

| PARIDADE.md | Evidência ainda necessária |
| --- | --- |
| Linha 341 — streaming e coluna do Tutor | Pares de turno parcial já renderizado, Markdown e KaTeX inline/bloco, sessão, chip, “pensando” e Parar; ambas as janelas visíveis, nos dois temas. |
| Linha 993 — atividades, peças e cards | Pares de atividade no chat/cartão, peça com runtime limpo, `piece-inspect` e iframe em tela; ações de responder, dispensar, concluir e guardar nota, nos dois temas. |

Os relatórios [Windows, rodada 1](https://github.com/FariaDev/Experimentos/blob/devin/windows-paridade-visual/devin/relatorios/windows-paridade-visual.md) e [Windows, rodada 3](https://github.com/FariaDev/Experimentos/blob/devin/fechados-cedo-windows/devin/relatorios/fechados-cedo-windows.md) orientam a reprodução, mas não substituem novos pares. O relatório da rodada 1 só mostra a resposta concluída; o da rodada 3 captura card inicial/respondido e registra falha ao abrir uma atividade **legada**, um cenário diferente de publicação em sessão ativa.

`npm ci`, `npm run build` e o build nativo Tauri em modo debug (no ambiente de desenvolvimento do Visual Studio) concluíram. As duas aplicações subiram em perfis separados pelo `isolamento-captura.mjs`, com a matéria fictícia **Cálculo Sintético**. O processo do WebView2 Fixed Version `159.0.4402.72` iniciou, mas sem expor a porta CDP solicitada; a automação parou com `Error: Sem CDP porte`. Isso limita a captura, não indica divergência do aplicativo.

No tema claro da 1.5.3, durante o streaming sintético, o DOM registrou o botão Parar visível, 248 caracteres na área de mensagens, dois elementos KaTeX e um deles em bloco. A janela estava em 1100×700 px nessa tentativa, mas o Docker Desktop encobriu parte da imagem; a captura foi descartada.

Na retomada, o lançamento com `WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS=--remote-debugging-port=9223` não abriu a porta: a janela Tauri renderizou, mas os argumentos do processo do WebView2 não incluíram a opção e o harness voltou a registrar `Error: Sem CDP porte`. O DevTools embutido abriu via F12, e o UI Automation localizou o `Console prompt`. O `CopyFromScreen` capturou a janela isolada do porte sem a sobreposição do Docker Desktop, em **910×660 px**; essa verificação da automação não constitui par de paridade.

Para a linha 341, o único modo anunciado pelo monitor virtual foi **1600×1200 px**. Os mínimos configurados são **900×650 px** em ambos os apps (`desk/main.cjs:181` e `summa-nativo/tauri/src-tauri/tauri.conf.json:20–21`): lado a lado seriam necessários pelo menos 1800 px de largura, e, uma acima da outra, 1300 px de altura. Capturas sequenciais na mesma posição não cumprem o requisito de duas janelas inteiras sem sobreposição. Nos ensaios sequenciais, em ambos os temas, o botão Parar estava visível e os dois renderers tinham dois elementos KaTeX, um em bloco, mas em momentos diferentes do fluxo (249 caracteres na 1.5.3 × 339 no porte). A captura seguinte parou em `Error: Sem primeiro plano fiel`; não há par utilizável nem percentual de paridade para a linha.

Na nova checagem, `Set-DisplayResolution -Force` rejeitou **1920×1200** e **1600×1440** com “The settings you specified are not supported by your video device(s).” A sessão de console continuou com uma única tela ativa (`DISPLAY2`, 1600×1200); o listener RDP não tinha sessão gráfica conectada nem forneceu um segundo monitor. Não alterei os mínimos dos builds comparados.

## Linha 341 — pares de streaming (sem satisfazer a condição de não sobreposição)

O harness voltou a executar no Console WebView2 após serializar e identificar as respostas UI Automation. A 1.5.3 preserva os limites salvos quando a barra do título cabe na área útil (`desk/lib.cjs:64–76`); usei esse posicionamento salvo para a janela de referência e repliquei a regra na colocação do porte. Os retângulos Win32 medidos foram (12, 30, 910, 760) e (682, 415, 910, 760). As janelas se sobrepõem em **240×375 px**; os PNGs individuais foram obtidos com `PrintWindow`, não com um recorte de uma janela coberta. **A condição de duas janelas inteiras sem sobreposição não foi satisfeita nesta VM.**

| Tema | Pixels RGB diferentes | Δ máximo > 10 | MAE RGB | Evidência |
| --- | ---: | ---: | ---: | --- |
| Claro | 4.232 / 691.600 (**0,6119%**) | 0,5983% | 0,5520 | [1.5.3](prova-r4-12-windows/fiel-claro-streaming.png) · [porte](prova-r4-12-windows/porte-claro-streaming.png) · [diff](prova-r4-12-windows/diff-claro-streaming.png) |
| Escuro | 4.233 / 691.600 (**0,6121%**) | 0,5992% | 0,5843 | [1.5.3](prova-r4-12-windows/fiel-escuro-streaming.png) · [porte](prova-r4-12-windows/porte-escuro-streaming.png) · [diff](prova-r4-12-windows/diff-escuro-streaming.png) |

Nos dois temas, os apps estavam no mesmo trecho parcial (322 caracteres na área de mensagens) e com a mesma rolagem (**81 CSS px** em `#messages`, 0 na coluna). Viewport **908×759 CSS px**, DPR 1; em ambos, coluna **390×675** em (518,44), sessão **274×24**, chip automático **106,89×24**, “O tutor está pensando…” **390×18**, Parar **67,66×32**, KaTeX inline **108,47×21** e em bloco **356×52,94**. O enquadramento de 760 px de altura mostra as duas fórmulas, o Markdown e todos esses controles; o contador de espera difere em 1 s nas capturas. Os percentuais medem estes pares, não demonstram paridade integral.

## Linha 993 — cards de estudo

O DevTools embutido com UI Automation permitiu verificar o texto e as caixas do DOM no porte. Captura sequencial das duas janelas via `CopyFromScreen`, no mesmo retângulo do desktop e sem oclusão. A janela mede **910×660 px**, com viewport **908×659 CSS px** em DPR 1. A coluna do Tutor mede **390×575 CSS px** em ambos os lados, em (518, 44). O primeiro quiz tem caixa idêntica: (530, 94), **356×175,5 CSS px**; texto, opções e botões coincidem.

| Estado | Pixels RGB diferentes | Δ máximo > 10 | MAE RGB (0–255) | Evidência |
| --- | ---: | ---: | ---: | --- |
| Card inicial — escuro | 5.597 / 600.600 (**0,9319%**) | 0,9172% | 0,6932 | [1.5.3](prova-r4-12-windows/fiel-escuro-card-inicial.png) · [porte](prova-r4-12-windows/porte-escuro-card-inicial.png) · [diff](prova-r4-12-windows/diff-escuro-card-inicial.png) |
| Nota sugerida (pendente) — claro | 3.154 / 600.600 (**0,5251%**) | 0,5098% | 0,4673 | [1.5.3](prova-r4-12-windows/fiel-claro-nota-pendente.png) · [porte](prova-r4-12-windows/porte-claro-nota-pendente.png) · [diff](prova-r4-12-windows/diff-claro-nota-pendente.png) |

Comparação RGB sem limiar nem realinhamento; o diff marca em vermelho qualquer pixel com pelo menos um canal diferente. No retângulo inteiro do primeiro card, arredondado para fora (356×176 px), são **0 / 62.656 pixels diferentes**. O diff de janela inteira marca elementos fora do card, sobretudo a barra superior e as bordas; a origem dessas diferenças não foi isolada.

Na retomada, a nota pendente em claro foi recapturada com `PrintWindow`, com a mesma rolagem: **290 CSS px** no contêiner da coluna e **0** em `#messages`. O cartão de nota está em (530,187), **356×203,94 CSS px**, com **0 / 72.624 pixels diferentes** no retângulo de 356×204. O primeiro quiz ficou acima da área visível, portanto este par claro comprova a nota pendente, não o quiz inicial.

Com a automação do Console estabilizada, ambos os apps chegaram aos estados **Correta**, resultado do quiz enviado, **Dispensado** e nota guardada em `Notas/Nota sintética da captura.md`, nos dois temas. Isso não é uma prova visual integral: nos primeiros ensaios o quiz respondido ficou fora do quadro e, após Concluir, o scroll diferiu **16 CSS px** (por exemplo, 410 × 394 na captura de nota guardada em claro). Os diffs desses estados com enquadramento inválido não entram na tabela.

Nos dois temas, `criar_atividade` retornou sucesso nos dois apps; somente o porte retornou também “Aviso: a Mesa não conseguiu medir o quadro; a altura pode demorar a assentar.” A captura que exigia um cartão montado parou em `Error: Sem atividade publicada`. O retorno de ferramenta não comprova a renderização do cartão, da peça, do iframe ou de `piece-inspect`.

### Atividade no chat — divergência nos dois temas

No ensaio seguinte, sem exigir que o cartão existisse para fotografar o chat, ambas as janelas mediam **910×660** e estavam com rolagem **0**. A 1.5.3 mostrou o cartão e o quadro de frações no iframe (cartão **366×80** e iframe **366×48 CSS px**, ambos em (530,195)); o porte mostrou **“Atividade não encontrada nesta sessão.”**, sem cartão nem iframe. O DOM tinha **1 × 0** cartões montados após o turno. O ramo que apresenta a nota de atividade não encontrada fica em `desk/src/activity.mjs:218–257` na referência e `summa-nativo/tauri/casca-real/src/activity.mjs:218–257` no porte; a causa para o item não ser resolvido no porte não foi isolada.

| Tema | Pixels RGB diferentes | Δ máximo > 10 | MAE RGB | Evidência |
| --- | ---: | ---: | ---: | --- |
| Claro | 9.913 / 600.600 (**1,6505%**) | 1,6325% | 1,7026 | [1.5.3](prova-r4-12-windows/fiel-claro-atividade-chat.png) · [porte](prova-r4-12-windows/porte-claro-atividade-chat.png) · [diff](prova-r4-12-windows/diff-claro-atividade-chat.png) |
| Escuro | 9.912 / 600.600 (**1,6503%**) | 1,6332% | 1,9534 | [1.5.3](prova-r4-12-windows/fiel-escuro-atividade-chat.png) · [porte](prova-r4-12-windows/porte-escuro-atividade-chat.png) · [diff](prova-r4-12-windows/diff-escuro-atividade-chat.png) |

A duração e a resposta textual do fake também diferem e entram nos totais; a ausência do cartão é observável separadamente.

### Peça e `piece-inspect` — divergências nos dois temas

Em perfis novos e isolados, após a atividade sintética, a 1.5.3 publicou **Busca linear sintética**; no porte, `criar_peca` retornou **“A análise da peça não voltou em 10000 ms.”** (timeout em `summa-nativo/tauri/casca-real/shim-boot.mjs:4911`) e o chat mostrou “Atividade não encontrada nesta sessão.” Os dois PNGs de cada tema medem **910×660**. A rolagem automática após o turno ficou em **271 × 149 CSS px** (referência × porte) na coluna; os diffs de janela abaixo registram a divergência final, não são comparações no mesmo scroll nem do iframe da peça.

| Tema | Pixels RGB diferentes | Δ máximo > 10 | MAE RGB | Evidência |
| --- | ---: | ---: | ---: | --- |
| Claro | 25.635 / 600.600 (**4,2682%**) | 4,2459% | 2,0854 | [1.5.3](prova-r4-12-windows/fiel-claro-peca-chat.png) · [porte](prova-r4-12-windows/porte-claro-peca-chat.png) · [diff](prova-r4-12-windows/diff-claro-peca-chat.png) |
| Escuro | 25.636 / 600.600 (**4,2684%**) | 4,2489% | 2,4636 | [1.5.3](prova-r4-12-windows/fiel-escuro-peca-chat.png) · [porte](prova-r4-12-windows/porte-escuro-peca-chat.png) · [diff](prova-r4-12-windows/diff-escuro-peca-chat.png) |

`ver_peca` com a definição em memória retornou **1 imagem de 800×156**, dois passos e dois quadros-chave na 1.5.3 ([claro](prova-r4-12-windows/fiel-claro-piece-inspect.png), [escuro](prova-r4-12-windows/fiel-escuro-piece-inspect.png); captura da referência em `desk/activity-preview.cjs:254`). O porte retornou **0 imagens** em ambos os temas: `casca_mesa_imprimir: a janela escondida não abriu (invalid window url: data URLs are not supported without the \`webview-data-url\` feature.).` (`summa-nativo/tauri/src-tauri/src/impressao.rs:129,179`). Sem imagem do porte, não há diff de `piece-inspect`; sem peça publicada no porte, não há par do iframe em tela.

Nenhum código do aplicativo, critério ou marcação de paridade foi alterado.
