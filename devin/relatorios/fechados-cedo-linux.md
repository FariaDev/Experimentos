# Itens fechados cedo — Linux

**Parcial — os dois fluxos de PDF foram comparados.** Esta rodada não altera o app, o critério nem as marcas de paridade. Windows fica em outra sessão.

Base: porte `6384810d` (`summa-nativo/fase-1`); fiel `v1.5.3` (`4ff6c306`), exportada por `git archive` sem alterar o repositório de origem. Escopo conforme a [auditoria da primeira rodada](https://github.com/FariaDev/Experimentos/blob/devin/auditoria-fechados/devin/relatorios/auditoria-fechados.md): diálogo nativo de PDF, soltar PDF, atividades/cards e histórico legado.

Ambiente: Ubuntu 22.04, X11/Xvfb + Openbox, WebKitGTK 2.50.4, janela de 1100 × 700 CSS a 1×. Electron real da tag e Tauri real compilado com `npx tauri build --debug --no-bundle`; ambos em pt-BR com a mesma semente de curso e perfis independentes pelo `scripts/isolamento-captura.mjs`. Os pares PNG têm 2200 × 700: 1.5.3 à esquerda, porte à direita.

| Item | Claro | Escuro |
| --- | --- | --- |
| Diálogo nativo de PDF | **Diferente** — [diálogo](capturas-fechados-cedo-linux/par-dialogo-claro.png) · [PDF aberto](capturas-fechados-cedo-linux/par-dialogo-aberto-claro.png) | **Diferente** — [diálogo](capturas-fechados-cedo-linux/par-dialogo-escuro.png) · [PDF aberto](capturas-fechados-cedo-linux/par-dialogo-aberto-escuro.png) |
| Soltar PDF na janela | **Diferente visualmente** — [par](capturas-fechados-cedo-linux/par-soltar-claro.png) | **Diferente visualmente** — [par](capturas-fechados-cedo-linux/par-soltar-escuro.png) |
| Atividades e cards | A medir | A medir |
| Histórico antigo | A medir | A medir |

### PDF

- **Diálogo:** cliquei em **Abrir** no leitor Enunciado, alinhei os seletores a 850 × 510 para comparar os controles, indiquei o mesmo PDF sintético e confirmei com Enter. Ambos abriram o PDF e mantiveram o filtro `PDF`. O seletor ficou claro nos dois temas do app; a fiel mostrou **Open**, o porte **Select** e a opção **Open files read-only**, ausente na fiel. Locais laterais do seletor variaram nesta VM; isso não prova uma diferença inerente do app, ao contrário dos controles exibidos nas mesmas condições. A fiel usa `dialog.showOpenDialog` em `desk/pdf-host.cjs`; no porte, `casca_abrir_pdf` vai ao seletor de `src-tauri/src/janela.rs`, com diagnóstico `abrir_pdf via=dialogo-nativo` nos dois temas.
- **Drop:** após abrir o primeiro PDF, arrastei um segundo PDF sintético de uma janela GTK externa (`text/uri-list`, XDND real com mouse) para o centro do leitor Enunciado, sem injetar evento DOM ou chamar IPC. Ambos trocaram para `sintetico-soltar.pdf` e renderizaram a página; o porte registrou `solto caminhos=1`. O resultado funcional deste gesto é igual, mas não o tamanho: canvas de 665 px na fiel e 675 px no porte, a 1×, em ambos os temas. O handler nativo do porte está em `src-tauri/src/lib.rs` (`WindowEvent::DragDrop`); a rotina de abertura no renderer compartilhado está em `casca-real/src/pdf/pdf.mjs`. A origem da diferença de escala não foi isolada.
