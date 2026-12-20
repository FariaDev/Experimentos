# Rodada 4 — Parte B, tarefa 13 — Linux

**Estado: parcial — Configurações medidas, com divergências; atalhos pendentes.** Nenhum item de `PARIDADE.md` foi fechado.

## Base e ambiente

- Porte: `FariaDev/Experimentos`, base `origin/summa-nativo/fase-1` no commit `bb477babf9840b037f56a7297fe3ec84dd073d02`, branch `devin/prova-r4-13-linux`.
- Fiel: `FariaDev/summa`, tag `v1.5.3`, commit `4ff6c30692485c715875035b96467270b3e2a683`, Electron 45.6.1. A pasta `desk` foi exportada com `git archive` para fora dos repos; a referência reutilizou as dependências instaladas, com lockfile idêntico ao da tag. Nada foi escrito no checkout da fiel.
- Ubuntu 22.04.5 LTS, X11/Xvfb com tela 1440 × 960 × 24 e Openbox 3.6.1, WebKitGTK 2.50.4, GTK 3.24.33, tauri-driver 2.2.0, Node 22.24.0, npm 10.9.9 e Rust/Cargo 1.100.0.
- `npm ci` e `npx tauri build --debug --no-bundle` concluíram. O binário ficou em `summa-nativo/tauri/src-tauri/target/debug/summa-nativo-tauri`.
- O roteiro `scripts/prova-barra-janela.mjs` abriu os dois apps em perfis independentes via `scripts/isolamento-captura.mjs`, com fake OpenCode e o curso sintético B9. O título X11 “Summa — Curso sintético B9” foi observado no PID lançado em cada lado, em janela de 1100 × 700 px no tema claro; ambos fecharam com código 0 após Alt+F4. É só uma prova de abertura, não um par de paridade. O portal do ambiente sem PipeWire/RealtimeKit emitiu avisos não fatais; a acessibilidade com Orca ainda não foi testada.

## Escopo da auditoria

| Linha na auditoria | Seção no commit-base | Prova pendente no Linux |
| --- | --- | --- |
| 1148 | [`PARIDADE.md:1160–1163`](../../summa-nativo/fase-1/PARIDADE.md#L1160-L1163) — Tela de configurações inteira | Pares de todas as seções em claro e escuro, incluindo Aparência e Pastas no regime clássico, Leitores em claro e gravação de provedor sintético pela interface. Registrar diferenças e situação da prova de acessibilidade com Orca. |
| 1177 | [`PARIDADE.md:1190–1193`](../../summa-nativo/fase-1/PARIDADE.md#L1190-L1193) — Atalhos da 1.5.3 | Inventário e gestos Linux, pares do menu nativo sem semente B.7 e do editor, incluindo captura, conflito e persistência de combinações com Shift e Alt (Option no macOS). |

As linhas 1148 e 1177 do commit-base não são os cabeçalhos desses itens; os números do pedido referem-se à auditoria de 20/12.

## Linha 1148 — Configurações inteiras no Linux

**Paridade não demonstrada.** Capturados 22 pares de Configurações (11 estados × 2 temas), 8 pares da gravação em Provedores (4 estados × 2 temas) e 3 pares complementares do botão Zen em claro. Todos os 33 pares têm diferenças RGB; nenhuma marca do checklist foi alterada.

### Método e medidas

- Xvfb/Openbox a 1440 × 960, tema claro/escuro, pt-BR, mesma janela X11 e mesmo viewport de **1100 × 700, DPR 1**. Perfis separados montados com `scripts/isolamento-captura.mjs`, uma matéria sintética idêntica, sem material ou chaves reais. Configurações aberta com Ctrl+, e navegada por cliques X11; CDP/WebDriver conferiram a seção ativa, dimensões e geometria. Os recortes de fim foram feitos no final da rolagem de cada lado; não se ajustou o layout do porte para casar. PNGs X11 via ImageMagick, sem redimensionar, sem recortar diferenças. Conferência visual dos estados principais e de gravação nos dois temas.
- Todas as seis seções que a 1.5.3 oferece: Matérias (`materias`), Leitores (`leitores`), Abas (`abas`), Recursos da mesa (`mesa`), Aparência e avisos (`avisos`) e Pastas e programas (`pastas`). O alvo Provedores é o bloco dentro de Pastas, não uma sétima aba. Com a janela usada, alinhar Provedores ao topo parou no limite de rolagem: `provedores` e `pastas-fim` resultaram no mesmo estado/imagem em cada lado.
- Tentativa de selecionar barras clássicas com mouse X11, Chromium `--disable-features=OverlayScrollbar` e `GTK_OVERLAY_SCROLLING=0`. Nas seções que rolam, **a fiel exibiu barra clássica com 10 px reservados; o porte não reservou espaço**. Não é um par clássico×clássico. O corpo começa em x=288, mede 812 × 636 px e tem `padding-right: 48px` e `overflow-y: auto; scrollbar-width: thin` nos dois. Nas quatro seções com rolagem, o `clientWidth` foi 802 × 812 px (fiel × porte); a largura da seção foi 706 × 716 px. Matérias e Abas não rolaram e tiveram `clientWidth=812` nos dois. As medidas foram idênticas entre os temas para cada motor.

| Seção | Altura rolável fiel × porte | `scrollTop` no fim fiel × porte | Reserva da barra fiel × porte |
| --- | ---: | ---: | ---: |
| Matérias | 636 × 636 | 0 × 0 | 0 × 0 |
| Leitores | 898 × 908 | 262 × 272 | 10 × 0 |
| Abas | 636 × 636 | 0 × 0 | 0 × 0 |
| Recursos da mesa | 876 × 873 | 240 × 237 | 10 × 0 |
| Aparência e avisos | 1057 × 1058 | 421 × 422 | 10 × 0 |
| Pastas e programas | 864 × 868 | 228 × 232 | 10 × 0 |

Outras diferenças observadas: nos exemplos revisados, os três controles circulares da janela aparecem no canto superior direito sobre as Configurações na fiel, mas não nas mesmas posições/estado no porte. Os mapas mostram diferenças em contornos de campos e botões, divisórias e blocos de texto, não só nas bordas dos glifos. Em Abas, a linha Caderno mede 53,80 × 53 px e o topo de Livros está em y=253,59 × 252 px (fiel × porte). Em Aparência, o topo de Idioma está em y=111 × 112 px. Em Pastas, o topo do campo do vault está em y=111 × 112 px e seu texto contém caminhos temporários diferentes por desenho do isolamento; isso contribui para o diff e não é um defeito do produto. O PNG claro de Leitores do porte é uma captura nova e separada; não foi derivado de dump nem substituiu o arquivo de outra rodada.

### Provedores — gravação pela UI

Para ChatGPT/OpenAI, cliquei em **Usar uma chave de API**, digitei uma chave sintética no campo de senha, cliquei no botão do formulário **Usar uma chave de API** e voltei a Pastas depois de outra aba. Em seguida, fechei e relancei o app com o **mesmo perfil isolado** e conferi novamente. Os quatro ensaios (2 apps × 2 temas) registraram **exatamente um** `POST /api/integration/openai/connect/key` autenticado no fake OpenCode em loopback, com correspondência exata do valor enviado. Nenhuma chave foi mostrada ou versionada em texto.

| Estado (mesmo resultado nos dois temas) | Fiel 1.5.3 | Porte |
| --- | --- | --- |
| Antes de salvar | “Não conectado” | “Não conectado” |
| Após clicar e a resposta assentar | “Conectado” + “Pronto. O tutor já pode usar esta conta.” | “Não conectado” + a mesma mensagem de sucesso; botões de entrada ainda disponíveis |
| Após sair e voltar ao painel | “Conectado” | “Não conectado” |
| Após reiniciar com o mesmo perfil | “Não conectado” | “Não conectado” |
| Gravação no perfil | `config.json`, `estado.json` e `desk.json` não mudaram entre antes e após salvar; valor sintético não encontrado nos arquivos do perfil sondados (exceto o log do fake, excluído da busca) | Mesmo resultado |

O fake guarda a conexão em memória (`testes-fakes/fake-opencode.mjs`, `integrationRoute`); houve dois inícios do fake por ensaio na fiel e três no porte, para dois lançamentos explícitos do app. Isso limita a prova de persistência do OpenCode real. A divergência verificada é o estado da interface com o mesmo fake, **não** perda comprovada de uma credencial real. O texto da UI indica que contas ficam no OpenCode, não na Summa.

**Prova complementar do armazenamento local, tema claro:** testei também **Modelos gratuitos (OpenCode Zen) → Testar e guardar**, com o fake de catálogo em loopback e outra chave sintética válida para ele. Usei `DESK_TEST=1` só na fiel para apontar o endpoint local e mostrei a janela pelo inspetor; a cifra não foi substituída. O fake registrou GET autenticado válido para `/inference/v1/models` nos dois lados. Neste Xvfb sem cofre de sessão utilizável, a fiel mostrou “O cofre do sistema não está disponível; a chave não foi guardada.”; o porte mostrou a **chave de idioma crua** `freeModels.save.noVault`. Nenhum `opencode-key.bin` ou `opencode-key.salva` foi criado; após reiniciar, o campo permaneceu editável nos dois. Não há prova positiva de gravação no cofre nesta sessão.

### Comparação pixel a pixel

Cada PNG tem **1100 × 700 (770.000 pixels)**. RGB diferente = pelo menos um canal mudou; forte = maior delta de canal **>32**. Os mapas mostram deltas fracos em amarelo e fortes em vermelho; as caixas são `x0,y0,x1,y1`, com fim exclusivo. A contagem abrange a janela inteira, inclusive barra, foco, textos sintéticos, e os estados funcionais diferentes. Não é o comparador com metadados de estado travado nem critério de aceite.

| Estado e tema | PNGs | RGB diferente | % | Fortes | Caixa RGB | Caixa forte |
| --- | --- | ---: | ---: | ---: | --- | --- |
| `abas-claro` | [fiel](../evidencias/prova-r4-13-linux/1148/abas-claro-fiel.png) · [porte](../evidencias/prova-r4-13-linux/1148/abas-claro-porte.png) · [diff](../evidencias/prova-r4-13-linux/1148/abas-claro-diff.png) | 25131 | 3.2638% | 12202 | `16,9,1090,689` | `17,18,1082,689` |
| `abas-escuro` | [fiel](../evidencias/prova-r4-13-linux/1148/abas-escuro-fiel.png) · [porte](../evidencias/prova-r4-13-linux/1148/abas-escuro-porte.png) · [diff](../evidencias/prova-r4-13-linux/1148/abas-escuro-diff.png) | 25068 | 3.2556% | 17946 | `16,9,1090,689` | `17,18,1082,689` |
| `avisos-claro` | [fiel](../evidencias/prova-r4-13-linux/1148/avisos-claro-fiel.png) · [porte](../evidencias/prova-r4-13-linux/1148/avisos-claro-porte.png) · [diff](../evidencias/prova-r4-13-linux/1148/avisos-claro-diff.png) | 52527 | 6.8217% | 20411 | `16,7,1098,636` | `17,7,1098,636` |
| `avisos-escuro` | [fiel](../evidencias/prova-r4-13-linux/1148/avisos-escuro-fiel.png) · [porte](../evidencias/prova-r4-13-linux/1148/avisos-escuro-porte.png) · [diff](../evidencias/prova-r4-13-linux/1148/avisos-escuro-diff.png) | 52389 | 6.8038% | 32081 | `16,6,1098,636` | `17,7,1098,636` |
| `avisos-fim-claro` | [fiel](../evidencias/prova-r4-13-linux/1148/avisos-fim-claro-fiel.png) · [porte](../evidencias/prova-r4-13-linux/1148/avisos-fim-claro-porte.png) · [diff](../evidencias/prova-r4-13-linux/1148/avisos-fim-claro-diff.png) | 46908 | 6.0919% | 20772 | `16,0,1098,632` | `17,0,1098,632` |
| `avisos-fim-escuro` | [fiel](../evidencias/prova-r4-13-linux/1148/avisos-fim-escuro-fiel.png) · [porte](../evidencias/prova-r4-13-linux/1148/avisos-fim-escuro-porte.png) · [diff](../evidencias/prova-r4-13-linux/1148/avisos-fim-escuro-diff.png) | 46856 | 6.0852% | 30281 | `16,0,1098,632` | `17,0,1098,632` |
| `leitores-claro` | [fiel](../evidencias/prova-r4-13-linux/1148/leitores-claro-fiel.png) · [porte](../evidencias/prova-r4-13-linux/1148/leitores-claro-porte.png) · [diff](../evidencias/prova-r4-13-linux/1148/leitores-claro-diff.png) | 34469 | 4.4765% | 23830 | `16,7,1098,689` | `17,7,1098,689` |
| `leitores-escuro` | [fiel](../evidencias/prova-r4-13-linux/1148/leitores-escuro-fiel.png) · [porte](../evidencias/prova-r4-13-linux/1148/leitores-escuro-porte.png) · [diff](../evidencias/prova-r4-13-linux/1148/leitores-escuro-diff.png) | 34492 | 4.4795% | 26639 | `16,6,1098,689` | `17,7,1098,689` |
| `leitores-fim-claro` | [fiel](../evidencias/prova-r4-13-linux/1148/leitores-fim-claro-fiel.png) · [porte](../evidencias/prova-r4-13-linux/1148/leitores-fim-claro-porte.png) · [diff](../evidencias/prova-r4-13-linux/1148/leitores-fim-claro-diff.png) | 35430 | 4.6013% | 25065 | `16,0,1098,689` | `17,0,1098,689` |
| `leitores-fim-escuro` | [fiel](../evidencias/prova-r4-13-linux/1148/leitores-fim-escuro-fiel.png) · [porte](../evidencias/prova-r4-13-linux/1148/leitores-fim-escuro-porte.png) · [diff](../evidencias/prova-r4-13-linux/1148/leitores-fim-escuro-diff.png) | 35389 | 4.5960% | 27993 | `16,0,1098,689` | `17,0,1098,689` |
| `materias-claro` | [fiel](../evidencias/prova-r4-13-linux/1148/materias-claro-fiel.png) · [porte](../evidencias/prova-r4-13-linux/1148/materias-claro-porte.png) · [diff](../evidencias/prova-r4-13-linux/1148/materias-claro-diff.png) | 14562 | 1.8912% | 9349 | `16,9,1090,689` | `17,18,1082,689` |
| `materias-escuro` | [fiel](../evidencias/prova-r4-13-linux/1148/materias-escuro-fiel.png) · [porte](../evidencias/prova-r4-13-linux/1148/materias-escuro-porte.png) · [diff](../evidencias/prova-r4-13-linux/1148/materias-escuro-diff.png) | 14608 | 1.8971% | 9749 | `16,9,1090,689` | `17,18,1082,689` |
| `mesa-claro` | [fiel](../evidencias/prova-r4-13-linux/1148/mesa-claro-fiel.png) · [porte](../evidencias/prova-r4-13-linux/1148/mesa-claro-porte.png) · [diff](../evidencias/prova-r4-13-linux/1148/mesa-claro-diff.png) | 51040 | 6.6286% | 26226 | `16,7,1098,689` | `17,7,1098,689` |
| `mesa-escuro` | [fiel](../evidencias/prova-r4-13-linux/1148/mesa-escuro-fiel.png) · [porte](../evidencias/prova-r4-13-linux/1148/mesa-escuro-porte.png) · [diff](../evidencias/prova-r4-13-linux/1148/mesa-escuro-diff.png) | 51180 | 6.6468% | 39939 | `16,6,1098,689` | `17,7,1098,689` |
| `mesa-fim-claro` | [fiel](../evidencias/prova-r4-13-linux/1148/mesa-fim-claro-fiel.png) · [porte](../evidencias/prova-r4-13-linux/1148/mesa-fim-claro-porte.png) · [diff](../evidencias/prova-r4-13-linux/1148/mesa-fim-claro-diff.png) | 62286 | 8.0891% | 34027 | `16,0,1098,689` | `17,0,1098,689` |
| `mesa-fim-escuro` | [fiel](../evidencias/prova-r4-13-linux/1148/mesa-fim-escuro-fiel.png) · [porte](../evidencias/prova-r4-13-linux/1148/mesa-fim-escuro-porte.png) · [diff](../evidencias/prova-r4-13-linux/1148/mesa-fim-escuro-diff.png) | 62368 | 8.0997% | 50971 | `16,0,1098,689` | `17,0,1098,689` |
| `pastas-claro` | [fiel](../evidencias/prova-r4-13-linux/1148/pastas-claro-fiel.png) · [porte](../evidencias/prova-r4-13-linux/1148/pastas-claro-porte.png) · [diff](../evidencias/prova-r4-13-linux/1148/pastas-claro-diff.png) | 50938 | 6.6153% | 24662 | `16,7,1098,689` | `17,7,1098,689` |
| `pastas-escuro` | [fiel](../evidencias/prova-r4-13-linux/1148/pastas-escuro-fiel.png) · [porte](../evidencias/prova-r4-13-linux/1148/pastas-escuro-porte.png) · [diff](../evidencias/prova-r4-13-linux/1148/pastas-escuro-diff.png) | 50714 | 6.5862% | 36672 | `16,6,1098,689` | `17,7,1098,689` |
| `pastas-fim-claro` | [fiel](../evidencias/prova-r4-13-linux/1148/pastas-fim-claro-fiel.png) · [porte](../evidencias/prova-r4-13-linux/1148/pastas-fim-claro-porte.png) · [diff](../evidencias/prova-r4-13-linux/1148/pastas-fim-claro-diff.png) | 52625 | 6.8344% | 27637 | `16,2,1098,689` | `17,17,1098,689` |
| `pastas-fim-escuro` | [fiel](../evidencias/prova-r4-13-linux/1148/pastas-fim-escuro-fiel.png) · [porte](../evidencias/prova-r4-13-linux/1148/pastas-fim-escuro-porte.png) · [diff](../evidencias/prova-r4-13-linux/1148/pastas-fim-escuro-diff.png) | 52279 | 6.7895% | 40851 | `16,2,1098,689` | `17,2,1098,689` |
| `provedores-claro` | [fiel](../evidencias/prova-r4-13-linux/1148/provedores-claro-fiel.png) · [porte](../evidencias/prova-r4-13-linux/1148/provedores-claro-porte.png) · [diff](../evidencias/prova-r4-13-linux/1148/provedores-claro-diff.png) | 52625 | 6.8344% | 27637 | `16,2,1098,689` | `17,17,1098,689` |
| `provedores-escuro` | [fiel](../evidencias/prova-r4-13-linux/1148/provedores-escuro-fiel.png) · [porte](../evidencias/prova-r4-13-linux/1148/provedores-escuro-porte.png) · [diff](../evidencias/prova-r4-13-linux/1148/provedores-escuro-diff.png) | 52279 | 6.7895% | 40851 | `16,2,1098,689` | `17,2,1098,689` |
| `salvar-antes-claro` | [fiel](../evidencias/prova-r4-13-linux/1148/salvar-antes-claro-fiel.png) · [porte](../evidencias/prova-r4-13-linux/1148/salvar-antes-claro-porte.png) · [diff](../evidencias/prova-r4-13-linux/1148/salvar-antes-claro-diff.png) | 58366 | 7.5800% | 31773 | `16,7,1098,689` | `17,18,1098,689` |
| `salvar-antes-escuro` | [fiel](../evidencias/prova-r4-13-linux/1148/salvar-antes-escuro-fiel.png) · [porte](../evidencias/prova-r4-13-linux/1148/salvar-antes-escuro-porte.png) · [diff](../evidencias/prova-r4-13-linux/1148/salvar-antes-escuro-diff.png) | 58146 | 7.5514% | 42082 | `16,6,1098,689` | `17,18,1098,689` |
| `salvar-depois-claro` | [fiel](../evidencias/prova-r4-13-linux/1148/salvar-depois-claro-fiel.png) · [porte](../evidencias/prova-r4-13-linux/1148/salvar-depois-claro-porte.png) · [diff](../evidencias/prova-r4-13-linux/1148/salvar-depois-claro-diff.png) | 59251 | 7.6949% | 28934 | `16,0,1098,689` | `17,0,1098,689` |
| `salvar-depois-escuro` | [fiel](../evidencias/prova-r4-13-linux/1148/salvar-depois-escuro-fiel.png) · [porte](../evidencias/prova-r4-13-linux/1148/salvar-depois-escuro-porte.png) · [diff](../evidencias/prova-r4-13-linux/1148/salvar-depois-escuro-diff.png) | 59019 | 7.6648% | 45661 | `16,0,1098,689` | `17,0,1098,689` |
| `salvar-reaberto-claro` | [fiel](../evidencias/prova-r4-13-linux/1148/salvar-reaberto-claro-fiel.png) · [porte](../evidencias/prova-r4-13-linux/1148/salvar-reaberto-claro-porte.png) · [diff](../evidencias/prova-r4-13-linux/1148/salvar-reaberto-claro-diff.png) | 50345 | 6.5383% | 24262 | `16,7,1098,689` | `17,7,1098,689` |
| `salvar-reaberto-escuro` | [fiel](../evidencias/prova-r4-13-linux/1148/salvar-reaberto-escuro-fiel.png) · [porte](../evidencias/prova-r4-13-linux/1148/salvar-reaberto-escuro-porte.png) · [diff](../evidencias/prova-r4-13-linux/1148/salvar-reaberto-escuro-diff.png) | 48758 | 6.3322% | 34455 | `16,6,1098,689` | `17,7,1098,689` |
| `salvar-reinicio-claro` | [fiel](../evidencias/prova-r4-13-linux/1148/salvar-reinicio-claro-fiel.png) · [porte](../evidencias/prova-r4-13-linux/1148/salvar-reinicio-claro-porte.png) · [diff](../evidencias/prova-r4-13-linux/1148/salvar-reinicio-claro-diff.png) | 51422 | 6.6782% | 24848 | `16,7,1098,689` | `17,7,1098,689` |
| `salvar-reinicio-escuro` | [fiel](../evidencias/prova-r4-13-linux/1148/salvar-reinicio-escuro-fiel.png) · [porte](../evidencias/prova-r4-13-linux/1148/salvar-reinicio-escuro-porte.png) · [diff](../evidencias/prova-r4-13-linux/1148/salvar-reinicio-escuro-diff.png) | 52554 | 6.8252% | 36756 | `16,6,1098,689` | `17,7,1098,689` |
| `zen-antes-claro` | [fiel](../evidencias/prova-r4-13-linux/1148/zen-antes-claro-fiel.png) · [porte](../evidencias/prova-r4-13-linux/1148/zen-antes-claro-porte.png) · [diff](../evidencias/prova-r4-13-linux/1148/zen-antes-claro-diff.png) | 52609 | 6.8323% | 29222 | `16,2,1098,689` | `17,17,1098,689` |
| `zen-depois-claro` | [fiel](../evidencias/prova-r4-13-linux/1148/zen-depois-claro-fiel.png) · [porte](../evidencias/prova-r4-13-linux/1148/zen-depois-claro-porte.png) · [diff](../evidencias/prova-r4-13-linux/1148/zen-depois-claro-diff.png) | 54808 | 7.1179% | 28924 | `16,2,1098,689` | `17,17,1098,689` |
| `zen-reinicio-claro` | [fiel](../evidencias/prova-r4-13-linux/1148/zen-reinicio-claro-fiel.png) · [porte](../evidencias/prova-r4-13-linux/1148/zen-reinicio-claro-porte.png) · [diff](../evidencias/prova-r4-13-linux/1148/zen-reinicio-claro-diff.png) | 52586 | 6.8294% | 27636 | `16,2,1098,689` | `17,17,1098,689` |

**Pendências:** não foi reproduzido o regime clássico nos dois lados, não foi testado Orca e não foi comprovada a persistência positiva com OpenCode/cofre reais. A prova completa de atalhos (linha 1177) continua pendente.
