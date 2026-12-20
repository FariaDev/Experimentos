# Rodada 4 · tarefa 11 · Linux

**Estado: parcial.** Os 12 pares 1.5.3 × porte foram capturados e medidos nos dois temas. Os dois leitores funcionam a 1× e o histórico sintético aparece na lista, na conversa, no cartão de atividade e no chat lateral em ambos os apps, mas as imagens não são idênticas e as medidas dos PDFs divergem. Nenhum item de paridade foi alterado.

## Método

- Escopo: linhas 257 e 265 da lista da auditoria. Na base usada, os itens correspondentes de `summa-nativo/fase-1/PARIDADE.md` começam nas linhas 263 (dois leitores) e 272 (histórico legado); a linha 257 atual pertence ao item de diálogo nativo. O plano `orq5/plano-reabertos-20-12.md` não está versionado nesta base.
- Fiel: `v1.5.3` (`4ff6c30692485c715875035b96467270b3e2a683`), exportada sem alterar o repositório de origem, Electron 45.6.1. Porte: `bb477babf9840b037f56a7297fe3ec84dd073d02`, build concluído com `npx tauri build --debug --no-bundle`, WebKitGTK 2.50.4.
- Ubuntu 22.04.5 LTS, Xvfb/Openbox a 96 dpi. Mesma área útil de janela nos dois apps: **1320 × 820 px**, `devicePixelRatio = 1`; PNGs com a mesma dimensão, sem moldura externa do sistema. Electron capturado por CDP e Tauri por WebDriver. Só dados sintéticos, em perfis independentes via `isolamento-captura.mjs` e com rede isolada (apenas loopback).
- ImageMagick `compare -metric AE -fuzz 0 -highlight-color red -lowlight-color white` compara a área útil inteira, sem recorte, redimensionamento ou tolerância. Vermelho marca diferença, branco marca igualdade. A porcentagem usa 1.082.400 pixels por imagem. O total inclui toda a interface visível e não isola a causa das diferenças. [Medidas brutas por captura (JSON)](prova-r4-11-linux-capturas/medidas/).

## Pares e diferenças pixel a pixel

| Cena | Tema | Capturas | Pixels diferentes |
| --- | --- | --- | ---: |
| Dois leitores: início | claro | [fiel](prova-r4-11-linux-capturas/dois-leitores-inicio-fiel-claro.png) · [porte](prova-r4-11-linux-capturas/dois-leitores-inicio-porte-claro.png) · [diff](prova-r4-11-linux-capturas/dois-leitores-inicio-diff-claro.png) | 106.841 (9,871%) |
| Dois leitores: início | escuro | [fiel](prova-r4-11-linux-capturas/dois-leitores-inicio-fiel-escuro.png) · [porte](prova-r4-11-linux-capturas/dois-leitores-inicio-porte-escuro.png) · [diff](prova-r4-11-linux-capturas/dois-leitores-inicio-diff-escuro.png) | 120.588 (11,141%) |
| Dois leitores: p. 900 | claro | [fiel](prova-r4-11-linux-capturas/dois-leitores-p900-fiel-claro.png) · [porte](prova-r4-11-linux-capturas/dois-leitores-p900-porte-claro.png) · [diff](prova-r4-11-linux-capturas/dois-leitores-p900-diff-claro.png) | 109.410 (10,108%) |
| Dois leitores: p. 900 | escuro | [fiel](prova-r4-11-linux-capturas/dois-leitores-p900-fiel-escuro.png) · [porte](prova-r4-11-linux-capturas/dois-leitores-p900-porte-escuro.png) · [diff](prova-r4-11-linux-capturas/dois-leitores-p900-diff-escuro.png) | 123.204 (11,382%) |
| Dois leitores: formatos mistos | claro | [fiel](prova-r4-11-linux-capturas/dois-leitores-formatos-fiel-claro.png) · [porte](prova-r4-11-linux-capturas/dois-leitores-formatos-porte-claro.png) · [diff](prova-r4-11-linux-capturas/dois-leitores-formatos-diff-claro.png) | 110.389 (10,199%) |
| Dois leitores: formatos mistos | escuro | [fiel](prova-r4-11-linux-capturas/dois-leitores-formatos-fiel-escuro.png) · [porte](prova-r4-11-linux-capturas/dois-leitores-formatos-porte-escuro.png) · [diff](prova-r4-11-linux-capturas/dois-leitores-formatos-diff-escuro.png) | 124.082 (11,464%) |
| Histórico: lista | claro | [fiel](prova-r4-11-linux-capturas/legado-lista-fiel-claro.png) · [porte](prova-r4-11-linux-capturas/legado-lista-porte-claro.png) · [diff](prova-r4-11-linux-capturas/legado-lista-diff-claro.png) | 54.347 (5,021%) |
| Histórico: lista | escuro | [fiel](prova-r4-11-linux-capturas/legado-lista-fiel-escuro.png) · [porte](prova-r4-11-linux-capturas/legado-lista-porte-escuro.png) · [diff](prova-r4-11-linux-capturas/legado-lista-diff-escuro.png) | 941.446 (86,978%) |
| Histórico: conversa e atividade | claro | [fiel](prova-r4-11-linux-capturas/legado-atividade-fiel-claro.png) · [porte](prova-r4-11-linux-capturas/legado-atividade-porte-claro.png) · [diff](prova-r4-11-linux-capturas/legado-atividade-diff-claro.png) | 37.894 (3,501%) |
| Histórico: conversa e atividade | escuro | [fiel](prova-r4-11-linux-capturas/legado-atividade-fiel-escuro.png) · [porte](prova-r4-11-linux-capturas/legado-atividade-porte-escuro.png) · [diff](prova-r4-11-linux-capturas/legado-atividade-diff-escuro.png) | 37.995 (3,510%) |
| Histórico: chat lateral | claro | [fiel](prova-r4-11-linux-capturas/legado-lateral-fiel-claro.png) · [porte](prova-r4-11-linux-capturas/legado-lateral-porte-claro.png) · [diff](prova-r4-11-linux-capturas/legado-lateral-diff-claro.png) | 19.896 (1,838%) |
| Histórico: chat lateral | escuro | [fiel](prova-r4-11-linux-capturas/legado-lateral-fiel-escuro.png) · [porte](prova-r4-11-linux-capturas/legado-lateral-porte-escuro.png) · [diff](prova-r4-11-linux-capturas/legado-lateral-diff-escuro.png) | 20.971 (1,937%) |

## Dois leitores em 1×

Os dois painéis mantêm a mesma geometria externa, nos dois temas: viewport esquerdo em `(0; 84)` com **464,5 × 736 px CSS** e direito em `(465,5; 84)` com **463,5 × 736 px CSS**. O esquerdo abre um PDF sintético de 1.000 páginas uniformes, gerado por `summa-nativo/comum/gerar_pdf.py`; o direito abre um PDF sintético de apoio de 3 páginas e permanece na página 1 ao saltar para a 900 no esquerdo.

| Medida (px CSS; iguais nos dois temas) | 1.5.3 | Porte |
| --- | ---: | ---: |
| Página pintada do PDF esquerdo (p. 1 e 900), largura × altura | 455 × 643,875 | 465 × 658,03125 |
| Altura rolável total do PDF esquerdo (`scrollHeight`) | 649.869 | 664.025 |
| Posição de rolagem ao pintar a página 900 (`scrollTop`) | 584.238 | 596.964 |
| Página 1 do PDF direito, largura × altura | 454 × 587,515625 | 464 × 600,46875 |
| Altura rolável total do PDF direito | 1.775 | 1.813 |
| Largura do trecho na camada de texto “A matriz A e …” (p. 1 e 900) | 251,392 | 258,881 |

O PDF esquerdo pintado fica **10 px mais largo e 14,15625 px mais alto por página** no porte; a posição da página 900 difere em **12.726 px**. A largura acima é da camada de texto, **não** do destaque de seleção: não foi comparada com os 3 px de diferença aceitos anteriormente para o destaque.

### Residual de PDF com tamanhos diferentes

No mesmo arranjo, o PDF esquerdo alterna páginas de **595 × 842 pt** e **612 × 792 pt**, confirmadas por `pdfinfo`. A largura das páginas 1–4 é de 455 px na fiel e 465 px no porte. As primeiras páginas foram pintadas nos dois leitores antes das capturas.

| Medida (px CSS; iguais nos dois temas) | 1.5.3 | Porte |
| --- | ---: | ---: |
| Altura da p. 1 (595 × 842 pt) | 643,875 | 658,03125 |
| Altura da p. 2 (612 × 792 pt) | 588,8125 | 601,75 |
| Posição vertical da p. 4 em relação à p. 1 | 1.894,5625 | 1.935,8125 |

Já na p. 4 a diferença acumulada é de **41,25 px**. A altura total dos 1.000 placeholders ainda variava entre as tomadas; os valores brutos estão nos JSONs, mas não são usados como medida estável nesse caso.

## Histórico legado

- **Lista:** a sessão atual e duas entradas legadas sintéticas aparecem nos quatro registros (1.5.3 e porte, claro e escuro): “Revisão sintética de eclipses” (OpenCode) e “Revisão sintética de órbitas” (Claude). A fiel mostra `13/12, 15:00`; o porte, `13/12 15:00`. Na lista escura, **902.273** pixels diferem em exatamente um nível no maior desvio entre canais RGB; eles contam no AE sem tolerância.
- **Conversa e atividade:** a conversa Claude exibe o turno recuperado e o cartão “Contador sintético de órbitas” com “Quadro fechado” e os botões “Abrir” e “Levar ao tutor”; `activityList()` retorna **1** item com o mesmo `toolCallId` nos quatro registros. A captura prova exibição no histórico e retorno pela API, não escrita ou fusão de arquivos de atividades. O cabeçalho da sessão, o compositor e o aviso visível na fiel também contribuem para o diff de tela inteira.
- **Chat lateral:** ao selecionar a sessão OpenCode legada com lateral salvo, a interface mostra **2** mensagens recuperadas nos quatro registros: “Pergunta lateral sintética” e “Resposta lateral sintética”. A prova é da exibição do histórico, não de continuar o turno com um motor conectado.

**Falta para paridade:** reproduzir a geometria e a rolagem da 1.5.3 nos dois leitores a 1×, inclusive no PDF misto, e eliminar as diferenças visuais observadas no histórico. Nenhuma diferença nova foi tratada como aceita.
