# Atalhos no Windows — rodadas 3 e 4 (parcial)

Branch `devin/fix-atalhos-windows`, iniciada em `origin/summa-nativo/fase-1` (`bb477bab`). Referência somente leitura: `FariaDev/summa` `v1.5.3` (`4ff6c306`). As medições comparativas abaixo vêm da [rodada 2](https://github.com/FariaDev/Experimentos/blob/devin/atalhos-windows/devin/relatorios/atalhos-windows.md). Os caminhos de código são relativos a `summa-nativo/tauri/`.

## Ctrl+F com Ajuda aberta no PDF ou chat — `c184cba4`, `c1f06d26`

A 1.5.3 manteve o foco na busca do Guia; o porte abriu **Find on Page**. O renderer retorna com o diálogo aberto sem cancelar a tecla (`casca-real/src/main.mjs:215–217`), deixando o padrão do WebView2 disponível. O listener adicionado em `casca-real/shim-boot.mjs:3636–3641` roda no Windows, na fase de propagação até `window`, e chama `casca-real/atalhos-shim.mjs:148–152`: somente Ctrl+F sem outros modificadores, com diálogo aberto e evento ainda não cancelado, tem o padrão bloqueado. O commit de compatibilidade protege a instalação em ambientes de teste com DOM parcial.

Regressão em `tests/casca-atalhos-windows.test.mjs`, antes da implementação:

```text
SyntaxError: The requested module '../casca-real/atalhos-shim.mjs' does not provide an export named 'bloquearBuscaWebviewNoDialogo'
```

Depois, incluindo o teste existente de boot:

```text
✔ Ctrl+F não abre a busca do WebView2 quando um diálogo está aberto
✔ sem diálogo ou com outra combinação, a busca do WebView2 não é interceptada
✔ Ctrl+F já consumido pelo app não é interceptado de novo
ℹ tests 4
ℹ pass 4
ℹ fail 0
```

## Alt sozinho — `decf6f62`

A 1.5.3 abriu o menu da barra própria; o porte revelou a barra nativa. O renderer só instala a barra própria em `overlay` (`casca-real/src/title-bar.mjs:74–79`), mas o shim também repassava Alt ao Rust. `casca-real/menu-alt-shim.mjs:71–73` agora não envia o evento nativo em `overlay`; `casca-real/shim-boot.mjs:7090` fornece o mesmo `deskReal.titleBarMode` consultado pelo renderer. O caminho nativo continua disponível em `system`.

Regressão em `tests/casca-b11-n36-menu-alt.test.mjs:63`: antes, o esperado era `[]`, mas o teste recebeu `casca_menu_alt` para `keydown`, `keyup` e `click` em `overlay`. Depois:

```text
✔ Alt isolado não revela o menu nativo com a barra própria ativa
✔ N36: bloco embutido do casca.html liga o Alt isolado a casca_menu_alt no modo system
ℹ tests 19
ℹ pass 19
ℹ fail 0
```

Nas mudanças dos shims, a segunda execução de `node scripts/gerar-shim-casca.mjs` confirmou `shim inalterado`. `casca.html` é gerado; `casca-real/src/` não foi editado.

## F11 — `1e7ac5cd`

A 1.5.3 expandiu e restaurou a janela; o porte não mudou a geometria. `PredefinedMenuItem::fullscreen` é documentado como não suportado no Windows pelo Muda 0.22.2. `src-tauri/src/menu.rs:559–565` preserva o item predefinido fora do Windows; `:578–587` cria o item ativo F11 no Windows com id `menu:fullscreen`. O fluxo existente em `src-tauri/src/lib.rs:2210–2212` encaminha ao toggle de `src-tauri/src/menu.rs:677–684`.

Regressão Rust em `src-tauri/src/menu.rs:1009`. Antes:

```text
o papel fullscreen não é suportado no Windows
test visualizar_windows_tem_f11_e_despacha_tela_cheia ... FAILED
test result: FAILED. 0 passed; 1 failed
```

Depois, executando isoladamente com `rustc --test` os dois testes Rust que inspecionam o código-fonte do menu:

```text
test visualizar_tem_dois_tela_cheia_no_macos ... ok
test visualizar_windows_tem_f11_e_despacha_tela_cheia ... ok
test result: ok. 2 passed; 0 failed; 0 ignored; 0 measured; 0 filtered out; finished in 0.00s
```

Isso verifica a configuração e o caminho de despacho no fonte, não o binário Tauri nem a entrega do acelerador pelo Windows.

## Suíte e pendências

- Windows Server 2022, `npm test`: `ℹ tests 2256`, `ℹ pass 2240`, `ℹ fail 0`, `ℹ skipped 16`.
- `npm run verify:fidelidade`: `verify:fidelidade: ok — 673 arquivos conferem com desk/src v1.5.3 (nenhum byte divergiu).`
- `npm run check`: `check: sintaxe ok em 732 arquivos.` A guarda de sementes conferiu 57 entradas e 205 declarações.
- `npm run test:parity`: `test:parity: 3 verificadores de paridade ok.`
- `cargo test`: bloqueado no Windows GNU. Inicialmente `error calling dlltool 'dlltool.exe': program not found`; após incluir o diretório da toolchain no PATH, `dlltool.exe: CreateProcess` impediu compilar `getrandom`.
- `npm run test:proof`: `bend não encontrado; provas ignoradas (instale: https://bend-lang.com)`.
- `npm run test:tear`: `error: can't run bun for TypeScript tests: program not found`.
- Não executados: testes de janela/atualizador, reprodução visual das três correções, suítes macOS/Linux, demais diferenças e resolução das 19 linhas inconclusivas da rodada 2.
- A primeira correção exigiu um segundo commit para corrigir a compatibilidade com testes de boot; o histórico publicado não foi reescrito. As três correções estão na branch indicada, sem PR ou alteração na base.

## Continuação — paleta remapeada e Ctrl+Enter

**Ctrl+Shift+K — `b4f1df80`.** A 1.5.3 ignora Shift ao comparar o remapeamento ao padrão no preload (`desk/preload.cjs:249–269`) e também registra o acelerador e o clique da paleta no menu Electron (`desk/desk-menu.cjs`). No porte, o renderer restaura `mesa.keys` e reaplica o mapa no boot (`casca-real/src/keys.mjs:256–285,329–347,670–685`); o mapa alimenta o menu nativo (`casca-real/shim-boot.mjs:587–608,3595–3606`, `src-tauri/src/menu.rs:495–501,556,647`). O teste de boot confirma que o override chega ao menu como `CmdOrCtrl+Shift+K`.

Esconder a barra não apaga a tabela de aceleradores: o Muda 0.22.2 usa `SetMenu(hwnd, NULL)` em `src/platform_impl/windows/mod.rs:351–360`; o hook do Tauri 2.13.0 ainda tenta `TranslateAcceleratorW` usando a tabela dos menus gerenciados (`src/app.rs:2553–2569`). Isso não prova que a tecla específica, com foco no WebView2, gerou o clique nativo na rodada 2. Sem entrega nativa, o transdutor antes descartava a diferença de Shift e o handler da paleta rejeitava Shift. `casca-real/atalhos-shim.mjs:110–125,228` passa a distinguir Shift **só para a paleta no Windows**, reenvia o padrão quando a tecla chega ao DOM e desativa o combo antigo.

- Antes (`tests/casca-atalhos-windows.test.mjs:32`): `AssertionError [ERR_ASSERTION]: o transdutor reenvia Ctrl+K ao handler da paleta`, `0 !== 1`, após confirmar o mapa restaurado.
- Depois: `ℹ tests 50`, `ℹ pass 50`, `ℹ fail 0`. O teste simula o armazenamento de um boot anterior e não injeta clique nativo.

**Ctrl+Enter com Tutor ocupado.** Assim como `opencode-steer-now.cjs:44–58` e `opencode-turn-guard.cjs:35–59` na 1.5.3, `casca-real/apoio-shim.mjs:1575–1584` arma o eco antes do POST `/interrupt?resume=true` e o descarta se a resposta não confirma a interrupção. `casca-real/tutor-fake.mjs:822–830,855–860` consome um eco da sessão esperada sem emitir `agent_settled`; o fim real do turno continua chegando ao renderer. O vigia de retomada da referência não faz parte desta correção.

- Antes (`tests/casca-tutor-ocupado-recusa.test.mjs:195`): `AssertionError [ERR_ASSERTION]: o eco não cancela a resposta nem esconde Parar`; o SSE entregue durante o POST emitiu `agent_settled` com `cancelled: true`.
- Depois: `ℹ tests 49`, `ℹ pass 49`, `ℹ fail 0`, incluindo retomada bem-sucedida e cancelamento real após resposta de interrupção recusada.

Nos dois ajustes, o segundo passe da geração de `casca.html` confirmou `shim inalterado`. No Windows, a suíte Node final registrou `ℹ tests 2259`, `ℹ pass 2243`, `ℹ fail 0`, `ℹ skipped 16`; sintaxe e os três verificadores de paridade também passaram. Sem verificação em janela do foco da paleta, do botão Parar ou da entrega do acelerador nativo. O caminho da sessão Livre não foi alterado.

## Rodada 2 — Lote A

Comparação com a tag `v1.5.3` da referência (`desk/`); os caminhos do porte abaixo são relativos a `summa-nativo/tauri/`. **Igual** nesta tabela significa paridade no código e no nível exercitado pelos testes, não uma observação da entrega Win32 do acelerador.

| Caso | Resultado e evidência |
|---|---|
| **Ctrl+Shift+C — Mesa** | **Igual.** Referência: `desk/desk-menu.cjs:12,78` → `desk/preload.cjs:613` → `desk/src/main.mjs:148`. Porte: `src-tauri/src/menu.rs:26,508–511,641–644` → `casca-real/shim-boot.mjs:6990–7005` → `casca-real/src/main.mjs:148`. Os dois chamam `conferir()` sem destino lateral. A sonda capturou um PNG sintético e verificou um anexo na bandeja do Tutor em cada renderer: `ref Mesa shape + tray ok`, `port Mesa shape + tray ok`. A suíte do porte também registrou `✔ menu-check assina pela escuta oficial injetada e dispara o canal`. |
| **Ctrl+Shift+C — chat lateral** | **Igual.** `desk/src/sidechat/sidechat-attach.mjs:251,315–322` e `casca-real/src/sidechat/sidechat-attach.mjs:251,315–322` interceptam a tecla no root do chat e passam um destino próprio para `chat-conferir.mjs:60–64`. A sonda enviou o keydown ao campo lateral, verificou um anexo na bandeja lateral e nenhum anexo adicional na Mesa: `ref Sidechat keyboard + tray ok`, `port Sidechat keyboard + tray ok`. |
| **Ctrl+Shift+C — global** | **Igual no contrato testado.** A referência registra/solta por `globalShortcut` (`desk/conferir-global-shortcut.cjs:34–58`) e, quando dispara, envia `menu-check`, restaura e foca a Mesa (`desk/main.cjs:403–404`). No porte, `casca-real/shim-boot.mjs:1900–1916` reaplica a preferência; `src-tauri/src/conferir.rs:827–854,887–905` condiciona o registro à preferência, disponibilidade de captura e `desk.conferir`, emite apenas para `principal` e restaura/foca a janela. O plugin está instalado em `src-tauri/src/lib.rs:2194`; `src-tauri/src/conferir/atalho_win.rs:12–37` registra Ctrl+Shift+C, dispara somente no pressionamento e desregistra ao desligar. Referência: `ℹ tests 7`, `ℹ pass 7`, `ℹ fail 0`. Porte: `✔ global: desk.conferir=false vai ao Rust e nada registra lá` e `✔ global: desk.conferir=true registra; sem a dependência vale true` (IPC simulado). Não foi pressionado com outro app em foco. |
| **Ctrl+Shift+G — Conferir GeoGebra** | **Diferença corrigida em `e30a7424`.** O menu da referência (`desk/desk-menu.cjs:12,79`) chama `conferirGeogebra` (`desk/src/main.mjs:149`); o IPC rejeita com `ggb.err.openFirst` quando a aba está fechada (`desk/geogebra-host.cjs:476–479`). O porte encaminha ao mesmo handler (`src-tauri/src/menu.rs:511,644`; `casca-real/src/main.mjs:149`; `casca-real/src/chat/chat.mjs:369–388`), mas ocultar a aba preserva o iframe. O teste reproduziu que, depois de abrir e fechar, o porte ainda entrava na captura porque exigia apenas iframe e ponte. `casca-real/ggb-quadro.mjs:419–423` exige agora aba ativa para o renderer. `casca-real/shim-boot.mjs:4193–4197,6177–6178` mantém separado o pedido de imagem do Tutor, que pode abrir a aba. Antes: `AssertionError [ERR_ASSERTION]: Missing expected rejection.` Depois: `✔ ggbShot não captura o retângulo da Mesa depois que a aba GeoGebra é fechada`, `ℹ tests 27`, `ℹ pass 27`, `ℹ fail 0`. |
| **Alt+Shift / AltGr** | **Igual.** `desk/src/title-bar.mjs:124–144` e `casca-real/src/title-bar.mjs:124–144` só abrem no Alt isolado. No porte, `casca-real/menu-alt-shim.mjs:25–34,70–101` não envia ao menu nativo em overlay; no modo system, Ctrl+Alt não arma e `key === 'AltGraph'` não conta como Alt, desarmando um Alt prévio como outra tecla. A sonda enviou as duas representações de AltGr, Alt+Shift e o controle de Alt isolado: `ref Alt+Shift and both AltGr forms ok`, `port Alt+Shift and both AltGr forms ok`. Não foi usado um teclado/layout físico AltGr. |
| **Alt+J — remap** | **Igual.** `desk/src/keys.mjs:317–347,570–580` e `casca-real/src/keys.mjs:317–347,570–580` gravam o override e publicam o mapa; `desk/preload.cjs:249–305,596–611` e `casca-real/atalhos-shim.mjs:110–125,215–267` reenviam Ctrl+K para abrir a paleta. A sonda gravou o atalho pelo editor, conferiu o armazenamento, abriu a paleta e verificou `Alt+J` na entrada da paleta: `ref Alt+J ok`, `port Alt+J ok`, `Electron menu template Alt+J Alt+J`. A reconstrução do item no porte é `casca-real/shim-boot.mjs:587–608,3601–3604` → `src-tauri/src/menu.rs:467–501,556`, com rótulo localizado separado do acelerador. Não foi lido o rótulo em um menu Win32 aberto. |
| **Alt+Shift+J — remap** | **Igual.** Mesmo caminho do Alt+J; Shift permanece gravado, integra o mapa e a tecla remapeada abre a paleta. Saída: `ref Alt+Shift+J ok`, `port Alt+Shift+J ok`, `Electron menu template Alt+Shift+J Alt+Shift+J`. |
| **Remap conflitante, limpar e restaurar** | **Igual.** `desk/src/keys.mjs` e `casca-real/src/keys.mjs:400–410,570–620` recusam colisão e combo reservado antes de gravar; restaurar remove o override e monta o mapa de novo. A sonda tentou Ctrl+Shift+G e Ctrl+C sem alterar o mapa, limpou o override persistido, verificou que Alt+Shift+J não abre mais e Ctrl+K voltou a abrir: `ref Conflict, clear and restore ok`, `port Conflict, clear and restore ok`, `Electron menu template reset CmdOrCtrl+K`. No porte, `src-tauri/src/menu.rs:91–112,467–501` valida o mapa e aplica o acelerador restaurado ao item nativo. |

**Verificações no Windows.** Referência: `node --test desk/tests/desk-menu.test.mjs`: `ℹ tests 17`, `ℹ pass 17`, `ℹ fail 0`; `node --test desk/tests/title-bar.test.mjs`: `ℹ tests 5`, `ℹ pass 5`, `ℹ fail 0`; teste global acima: `node --test desk/tests/conferir-global-shortcut.test.mjs`. A sonda local `node probe.mjs` rodou em Edge headless com os módulos reais dos dois renderers, formulário original, eventos DOM sintéticos e uma captura PNG sintética; testou o molde do menu Electron e o mapa enviado pelo shim Tauri, não os menus nativos em janela. O porte executou `node --test tests/casca-b9.test.mjs tests/casca-b11-menus-conferir.test.mjs tests/casca-conferir.test.mjs tests/casca-b11-n36-menu-alt.test.mjs tests/casca-atalhos-windows.test.mjs`: `ℹ tests 46`, `ℹ pass 46`, `ℹ fail 0`.

**GeoGebra.** `node --test tests/casca-fatia-janela.test.mjs tests/casca-ggb.test.mjs tests/casca-ggb01-shot.test.mjs`: 27/27; `npm test`: `ℹ tests 2260`, `ℹ pass 2244`, `ℹ fail 0`, `ℹ skipped 16`. `npm run check`: `check: sintaxe ok em 732 arquivos.` `npm run test:parity`: `test:parity: 3 verificadores de paridade ok.` O segundo `node scripts/gerar-shim-casca.mjs` retornou `shim inalterado`. Não houve verificação visual, suíte Cargo (bloqueio anterior: `dlltool.exe: CreateProcess`) ou execução em macOS/Linux. `livre-shim.mjs` e o renderer versionado não foram alterados.

## Rodada 2 — Lote B

`verify:fidelidade` confirmou 673 arquivos idênticos à tag `v1.5.3` (`4ff6c30692485c715875035b96467270b3e2a683`). Na tabela, `src/…` significa a mesma linha de `desk/src/…` na referência e de `casca-real/src/…` no porte; os demais caminhos do porte são relativos a `summa-nativo/tauri/`. A coluna de resultado distingue a reprodução por eventos DOM da inspeção de caminhos e dos testes de host com IPC simulado. Nenhuma diferença adicional foi reproduzida no Lote B; não houve novo commit de código.

| Caso | Renderer e caminho até o host | Resultado e limite da evidência |
|---|---|---|
| **9. Setas nas divisórias** | `src/main.mjs:168–170`, `src/pdf/pdf.mjs:793–799` e `src/composer/composer-resize.mjs:82–88` alteram a dimensão e salvam o layout; `src/layout-save.mjs:12–17` chama `desk.save`. Electron: `desk/preload.cjs:437` → `desk/desk-state-host.cjs:33`. Porte: `casca-real/shim-boot.mjs:5871` → `src-tauri/src/lib.rs:1296` (`casca_gravar_estado`). | **Igual no recorte testado**: mudança da divisória PDF e do compositor na sonda. A divisória principal e a escrita no disco real não foram reproduzidas na sonda. |
| **10. Enter/Esc no número da página** | `src/pdf/pdf.mjs:223–235,646`: Enter navega e salva o estado de leitura por `desk.save`; Esc restaura o campo. Rótulos têm IPC independente: `desk/preload.cjs:379–380` ↔ `casca-real/shim-boot.mjs:5685–5695`. | **Igual** no campo sintético: Enter, Esc e change; teste separado `tests/casca-pdf.test.mjs`: `✔ pdfPageLabelsGet/Save fazem roundtrip pelo comando de rótulos`. |
| **11. Enter/Shift+Enter em Livros** | `src/livros/exercicio-view.mjs:79`, `src/livros/marcas-view.mjs:104`, `src/livros/tutor-view.mjs:160–167`: conferir exercício, gravar nota, enviar ao Tutor. Electron: `desk/preload.cjs:458–474`, `desk/livros-host.cjs:162–165`. Porte: `casca-real/livros-shim.mjs:135–145,297,418,523,826,872`; leitura/gravação por `src-tauri/src/estudo.rs:417–427`, envio pelo host de Livros. | **Igual no despacho DOM**: Enter acionou os três métodos com conteúdo sintético; Shift+Enter não enviou nota ou pergunta e não foi cancelado. A sonda não enviou ao Tutor real. |
| **12. Menus e seletores** | `src/nav-menus.mjs:59–75`, `src/chat/chat-attachments.mjs:360–393`, `src/sidechat/sidechat-attach.mjs:293–308`, `src/sidechat/sidechat.mjs:144–150,194–205`, `src/material-picker-ui.mjs:325–380`, `src/model-picker-view.mjs:285–296`, `src/study/free-study.mjs:307–330`. Mover foco e fechar são ações DOM; aceitar pode abrir PDF/anexo, escolher material/modelo ou salvar estado: `casca-real/shim-boot.mjs:5674,5753,5871,6008,6293`, `casca-real/sidechat-shim.mjs:1365,1489–1553` (comparar `desk/preload.cjs:431,516`). | **Igual no recorte testado**: navegação, fechamento e foco do menu de navegação. A combinação inteira de teclas em cada seletor, o ciclo de foco nativo e os diálogos reais de anexos não foram reproduzidos. |
| **13. Controles de opções** | `src/accent-picker.mjs:55–61`, `src/effort-strip.mjs:189–206`, `src/settings/density.mjs:54–57`, `src/settings/layout-readers-count.mjs:54–61`, `src/material-models-ui.mjs:88–95`, `src/settings/settings.mjs:273–287`, `src/setup/setup-options.mjs:49–55`, `src/study/study-stats.mjs:285–299,331,382`. Preferências passam pelo save de interface; seleção de modelo/esforço de Tutor usa settings; período das estatísticas consulta `studyStatsSummary`: `desk/preload.cjs:345,431,437` ↔ `casca-real/shim-boot.mjs:5145,5753,5871` e `casca-real/estudo-shim.mjs:1273`. | **Igual no recorte testado**: setas mudaram o acento e o foco; Home/End não atuam no seletor de acento de nenhum dos dois, embora atuem em outros grupos, como período e abas de Configurações. Os demais grupos foram comparados pelo código. |
| **14. Rolagem de mensagens** | `src/chat/chat-scroll-view.mjs:75,100–110` e `src/sidechat/sidechat-scroll.mjs:11,94–102` registram gesto do usuário; a rolagem padrão é do navegador, sem chamada IPC no keydown. | **Igual no reconhecimento testado** no chat lateral. Deslocamento real, auto-rolagem e entrega das teclas de rolagem no WebView2 não medidos. |
| **15. Tour** | `src/setup/first-run.mjs:380–387` chama `src/setup/setup-flow.mjs:185–192`; trocar quadro no tour ativo é uma transição local, sem IPC. O boot do fluxo consulta `firstRunDefaults` (`src/setup/first-run.mjs:437`; `casca-real/config-metodos.mjs:666` no porte). | **Igual**: setas, PageDown, Home e End no estado da sequência; Home e End no DOM montado do tour. |
| **16. Enter em campos/formulários** | `src/setup/first-run.mjs:339–344,375–378` e `src/main.mjs:554–558,608–614` podem preparar e salvar a configuração (`casca-real/config-metodos.mjs:529,681`); `src/guide.mjs:217–219` e `src/settings/settings.mjs:246–249` só cancelam Enter na busca. `src/opencode-providers.mjs:189–204,451–466` e `src/study/free-models.mjs:163–167,256–260` chamam login por chave/código ou salvam chave (`casca-real/provedores-shim.mjs:329,475,548`; referência `desk/preload.cjs:407–424`). `src/study/free-study.mjs:367–388` usa os mesmos fluxos de renomear, salvar material/PDF ou promover da Livre que os botões (`casca-real/shim-boot.mjs:6293–6310`). `src/tutor/session-switcher.mjs:113–119` clica a sessão selecionada → `src/course-conversations.mjs:93` → `desk/preload.cjs:450` / `casca-real/shim-boot.mjs:6427,6899`. O campo do roteiro usa o mesmo host do item 18. | **Igual no recorte testado**: Enter no roteiro e no seletor de sessão (incluindo composição ignorada neste último); Node exercitou preparação/configuração e respostas do host de provedores separadamente. Não foram submetidos todos os formulários nem feita autenticação real na sonda. |
| **17. Enter, Espaço, Esc na fila** | `src/queue/queue.mjs:120–140,295–310`: abrir edição → confirmar grava; Esc cancela. `desk/preload.cjs:552` ↔ `casca-real/shim-boot.mjs:5941–5950` → `src-tauri/src/pending.rs:643–650` (`casca_fila_gravar`). | **Igual** na edição sintética: confirmar/cancelar; `tests/casca-b9.test.mjs:54`: `✔ traySave e pendingSave persistem pela sessão corrente`. |
| **18. Transporte do roteiro** | `src/quadro/kit-roteiro/transporte.mjs:60,178–195` limita o passo e envia o estado via `mesa.state`; `src/activity-frame.mjs:61–107` persiste por `activityStateSave`. Electron: `desk/preload.cjs:489` → `desk/activity-host.cjs:190`; porte: `casca-real/cartao-atividades-shim.mjs:731,1157,1485`. | **Igual** no avanço e salto de passos e no despacho do estado sintético. Teste de host: `✔ estado C: overlay em memória no stateGet/stateSave`; não gravação pelo binário Rust real. |
| **19. Esc nas camadas contextuais** | `src/activity-card-dom.mjs:268–274`, `src/activity.mjs:421–423`, `src/calc-float.mjs:47–53`, `src/context-dock.mjs:452–455`, `src/livros/leitor.mjs:438–442`, `src/tooltip.mjs:238–240`: fechamento/foco no DOM. Esc fecha a calculadora flutuante localmente; `setCalculatorVisible` é outro comando (`src/calc-commands.mjs:18–19,43`). Em backup, `src/backup-panel.mjs:717–723,744` fecha conforme a camada; se houver plano de restauração, `src/main.mjs:343` chama `backupRestoreCancel` (`desk/study-backup-host.cjs:29` ↔ `casca-real/backup-metodos-shim.mjs:121` → `casca-real/backup-shim.mjs:353`). | **Igual no fechamento exercitado** da calculadora; `tests/casca-b11-r3-backup.test.mjs`: `✔ R3: restaurar — prévia decora materiais, cancelamento na confirmação não aplica, aplicação recarrega`. Sequência/foco das demais camadas simultâneas não reproduzidos em janela. |

A sonda local `$env:LOTE_B='1'; node probe.mjs` usou Edge headless, módulos dos dois renderers e uma ponte `desk` sintética. Ela mede despacho do renderer, não IPC real. Saída de cada lado (uma vez com prefixo `ref`, outra com `port`):

```text
9 PDF and composer dividers ok
10 PDF page Enter, Esc, change ok
12 menus: navigation, close and focus ok
13 option controls: accent ok
11 Books exercise, note and tutor ok
14 lateral scroller recognizes keyboard gesture ok
15 tour keyboard state transitions ok
16 session switcher Enter dispatch ok
17 queue confirm and cancel ok
18 timeline and 16 roteiro input ok
19 Esc closes floating calculator ok
```

Em separado, a seleção de testes `node --test` do porte incluiu os contratos de configuração, boot virgem, backup, atividades, PDF, Livros, estado, provedores, fila e restauração: `ℹ tests 104`, `ℹ pass 104`, `ℹ fail 0`, `ℹ skipped 0`. Nenhum teste de host com invoke injetado demonstra que o comando Rust executou na máquina.

## Fechamento das oito diferenças observadas na rodada 2

| Observação | Destino |
|---|---|
| Ctrl+F no PDF com Ajuda | Corrigido por `c184cba4` + `c1f06d26` (`casca-real/atalhos-shim.mjs:148`, `casca-real/shim-boot.mjs:3636`). |
| Ctrl+F no chat com Ajuda | Mesma causa e mesma correção do PDF. |
| Ctrl+Tab a partir de S9 | Pendente, fora do escopo desta branch: seleção de Livre passa por `casca-real/src/header-tabs.mjs:245–269` e `casca-real/src/state.mjs:632–645`, que chama `switchCourse` → `casca-real/shim-boot.mjs:3464–3477` → `casca-real/livre-metodos.mjs:303–337`. O validador `casca-real/livre-shim.mjs:205–214` rejeitou isoladamente um caminho sintético com unidade Windows. Não reexecutei o gesto com um perfil que abra Livre; o bug do caminho está com outra equipe. |
| Home na barra de abas | Mesmo limite do Ctrl+Tab: o código da navegação é fiel; o caminho Livre não foi alterado e o gesto não foi reexecutado em janela. |
| Ctrl+Enter com Tutor ocupado | Corrigido em `648fb1d8` (`casca-real/apoio-shim.mjs:1575–1584` e `casca-real/tutor-fake.mjs:822–830,855–860`). |
| Alt sozinho | Corrigido em `decf6f62` (`casca-real/menu-alt-shim.mjs:72`, `casca-real/shim-boot.mjs:7090`). |
| F11 | Corrigido em `1e7ac5cd` (`src-tauri/src/menu.rs:578–587`). |
| Ctrl+Shift+K remapeado | Corrigido em `b4f1df80` (`casca-real/atalhos-shim.mjs:110–125,228`, `casca-real/shim-boot.mjs:3597`). |

## Suíte final — Windows Server 2022

Comandos em `summa-nativo/tauri/`, usando `npm.cmd` no PowerShell. Saídas finais, com o detalhe de cada teste individual omitido:

```text
> npm.cmd test
ℹ tests 2260
ℹ suites 9
ℹ pass 2244
ℹ fail 0
ℹ cancelled 0
ℹ skipped 16
ℹ todo 0
ℹ duration_ms 89932.0255

> npm.cmd run verify:fidelidade
verify:fidelidade: ok — 673 arquivos conferem com desk/src v1.5.3 (nenhum byte divergiu).

> npm.cmd run check
check: sintaxe ok em 732 arquivos.
guarda-sementes: ok — nenhuma semente fora de scripts/semente-estado-travado.mjs nem de scripts/estado-travado/MODULO.txt; 57 entrada(s) na allowlist conferem; 205 declarações no módulo travado.

> npm.cmd run test:parity
test:parity: 3 verificadores de paridade ok.

> npm.cmd run test:proof
bend não encontrado; provas ignoradas (instale: https://bend-lang.com)

> npm.cmd run test:tear
error: can't run bun for TypeScript tests: program not found
```

`cargo test --manifest-path src-tauri/Cargo.toml` saiu com 101 após colocar Cargo e o diretório da toolchain GNU no PATH: `dlltool.exe: CreateProcess`, seguido de ``error: could not compile `getrandom` (lib) due to 1 previous error``. Não foram verificados a GUI/Win32/UIA em janela real, o atalho global com outro aplicativo em foco, os diálogos nativos, a reinicialização real do app nem as suítes macOS/Linux. Os 19 casos estão discriminados acima no nível de evidência disponível; o relatório não fecha os gestos não medidos nem as duas diferenças ligadas à Livre.

## Rodada 4 — Parte A, tarefa 5

- `git fetch origin` e `git rebase origin/summa-nativo/fase-1`: a base atual `bb477babf9840b037f56a7297fe3ec84dd073d02` já era ancestral de `b4f21c872b03e33d90cef1250f791841babb79e0`. Sem conflitos; o push da branch informou `Everything up-to-date`.
- Windows Server 2022, Node 24.22.2: `npm.cmd test` — `2260 tests; 2244 pass; 0 fail; 16 skipped`. `npm.cmd run build` — `built in 2.47s`. Sintaxe, guarda de sementes, fidelidade dos 673 arquivos e os três verificadores de paridade passaram. Com Bun 1.4.2, Tear passou (`200/200 passed, 0 failed`); com a revisão fixada do Bend e o patch Windows do CI, `npm.cmd run test:proof` imprimiu `ALL PROOFS CHECK` (77 módulos, 75 artefatos).
- `cargo build --locked --release --features tauri/custom-protocol` no Windows, em MSVC: ``Finished `release` profile [optimized] target(s) in 4m 00s``. A suíte Rust completa local não terminou: um teste de órfãos do OpenCode falhou e a execução foi interrompida após o teste de cache GeoGebra `ids_da_prova_da_153_gravam_e_leem_igual_em_cada_so` ficar bloqueado. O teste de órfãos voltou a falhar sozinho com `opencode_orfaos_integracao_testes.rs:154:13`, `a hora de início foi anotada (4 tentativas; CIM/PowerShell não respondeu em 2 s sob carga)` e `test result: FAILED. 0 passed; 1 failed; 0 ignored; 0 measured; 554 filtered out; finished in 33.34s`. Os módulos e testes envolvidos são iguais aos da base atual; os mesmos sintomas já estão registrados na tarefa de tela cheia, e o nome reservado do cache é tratado separadamente em `devin/fix-nomes-reservados`.
- O [CI do código `e30a7424`](https://github.com/FariaDev/Experimentos/actions/runs/50648638944), idêntico neste código e nos workflows ao topo desta tarefa, mostra `Testes npm (suíte Node nos três sistemas)` com `success` nos três jobs de checagem rápida. Na matriz pesada, o passo `cargo test completo (Rust, perfil release)` registrou `success` no [Linux](https://github.com/FariaDev/Experimentos/actions/runs/50648638944/job/156299300955#step:21:1) e no [Windows](https://github.com/FariaDev/Experimentos/actions/runs/50648638944/job/156299300906#step:21:1). O job [macOS](https://github.com/FariaDev/Experimentos/actions/runs/50648638944/job/156299300893) ainda estava na fila na consulta.
- Referência: release Windows 1.5.3, perfil sintético criado com `scripts/isolamento-captura.mjs`. Em primeiro plano confirmado por `GetForegroundWindow`, com foco UIA em `prompt`, F11 via `SendInput` mudou o retângulo Win32 de `[27,40,1143,748]` para `[0,0,1600,1200]`; outro F11 restaurou `[27,40,1143,748]`. Ctrl+/ focou `guide-search`; Ctrl+F manteve o foco nesse campo; Esc devolveu o foco a `prompt`.

- Porte: com o mesmo perfil sintético, `SendInput` e foco confirmado no Tutor (UIA `prompt`, janela em primeiro plano antes e depois), **F11 não alternou a tela cheia**: o retângulo permaneceu `[35,40,1151,748]`. A referência alternou nas mesmas condições; corrigir F11 com foco dentro da WebView é o escopo da tarefa 4. No porte, Ctrl+/ → `guide-search`, Ctrl+F manteve esse foco e Esc voltou a `prompt`, como na referência. Também foram observados no porte Ctrl+, → `settings-search`, Ctrl+K → `command-palette-item-1` e Ctrl+Shift+M alternando o retângulo de `[35,40,1151,748]` para `[1224,664,1600,1152]` e de volta. Essas três últimas observações não foram pareadas com a 1.5.3 nesta rodada. A observação de Alt pela árvore UIA expirou; não conta como aprovada.

### Continuação — Rust local e CI

- GeoGebra: `1b99ceca`, `d392d09b` e `48072f43` trouxeram o teste de nomes reservados, a abertura literal do cache no Windows e o ajuste de caminho da fixture. O teste do hang inclui `con`; sem o prefixo literal, `CON.b64` pode resolver para o dispositivo do console em vez de um arquivo. Isso explica o risco de bloqueio, mas não foi colhida uma pilha do hang original. Com a correção, o teste isolado terminou com `1 passed; 0 failed`; ele e `nomes_reservados_usam_arquivos_literais_em_vez_de_dispositivos` também saíram como `ok` na execução serial completa.
- Windows MSVC: `cargo test --locked --release --features tauri/custom-protocol --manifest-path summa-nativo/tauri/src-tauri/Cargo.toml -- --test-threads=1` terminou em `553 passed; 1 failed; 2 ignored; 0 measured; 0 filtered out; finished in 58.15s`. A única falha, também reproduzida isoladamente, foi `partida_seguinte_recolhe_so_o_orfao_do_ledger_e_preserva_o_vizinho`: `a hora de início foi anotada (4 tentativas; CIM/PowerShell não respondeu em 2 s sob carga)`. O teste falhou ao montar a entrada do ledger, antes de verificar a coleta do órfão. Sondas separadas do PowerShell/CIM levaram aproximadamente 2354, 2036 e 2164 ms, acima de `PRAZO_INFO_MS = 2000`. A execução serial e a isolada descartam dependência da concorrência da suíte; não provam que a causa da lentidão seja carga. A implementação e o teste do OpenCode não diferem da base. Classificação: falha de tempo reproduzível nesta VM, não regressão introduzida pela branch. O prazo também limita a inspeção em produção, mas não foi alterado nesta tarefa.
- Na consulta ao [CI de `48072f43`](https://github.com/FariaDev/Experimentos/actions/runs/50655645673), o passo Node mostrou `success` no [Windows](https://github.com/FariaDev/Experimentos/actions/runs/50655645673/job/156306903509) e no [Linux](https://github.com/FariaDev/Experimentos/actions/runs/50655645673/job/156306903528); a [checagem rápida do macOS](https://github.com/FariaDev/Experimentos/actions/runs/50655645673/job/156306903605) estava `queued`. O [Rust macOS da execução pedida](https://github.com/FariaDev/Experimentos/actions/runs/50648638944/job/156299300893) também estava `queued`. Os resultados Rust Windows/Linux acima são da execução anterior às mudanças de GeoGebra, não do código `48072f43`. O commit deste relatório não altera o código nem o workflow.

### Continuação — gestos reais no Windows

Perfis e PDF sintéticos; teclas via Win32 `SendInput`, primeiro plano conferido por `GetForegroundWindow` e foco por UI Automation. As capturas citadas ficaram em `C:/Users/Administrator/repos/`, fora do repositório.

| Gesto | Resultado pareado |
|---|---|
| Alt isolado, foco no Tutor | A 1.5.3 abriu o menu (`gestos-6384-alt.png`). No porte o foco UIA saiu do Tutor para um `Pane` sem nome, e Esc o devolveu. O menu não aparece em `gestos-8808-alt.png`, mas a captura da janela principal não prova ausência de um popup nativo separado. A paridade visual do menu fica em aberto. |
| Alt+Shift, Alt direito e Ctrl+Alt | Alt+Shift manteve o foco no Tutor nos dois. Alt direito sozinho manteve o foco na 1.5.3 e o deslocou para o `Pane` no porte. Alt direito por código virtual não equivale a provar AltGr em um layout que o produz; falta essa prova. |
| Ctrl+Shift+M | Os dois reduziram a janela para `[1216,664,1592,1152]` e devolveram o retângulo normal com o segundo gesto. O foco ao restaurar não foi pareado em estado limpo. |
| Remapes da paleta | Alt+J, Alt+Shift+J e Ctrl+Shift+K foram gravados pela interface e cada combinação abriu a paleta, focando `command-palette-item-1` nos dois. Depois de “Restaurar padrões”, Ctrl+K voltou a abrir a paleta. Conflito, limpeza individual e rótulo do menu Win32 não foram medidos em janela real. |
| PDF e Ctrl+F | Na página 1 de 12 do mesmo PDF sintético, Ctrl+F focou “Buscar em Enunciado” nos dois; Esc voltou ao painel Enunciado. Na 1.5.3 também há a captura `gestos-ref-pdf.png`. |
| Chat lateral | Com foco em `sidechat-prompt`, Ctrl+F abriu “Buscar em Enunciado” nos dois. Ctrl+Shift+C divergiu no perfil sem Xournal++: a 1.5.3 manteve o foco no lateral e não mostrou a mensagem na Mesa; no porte a mensagem para abrir o Xournal++ apareceu na Mesa e “Escolher outro programa…” tomou o foco (`gestos-ref-sidecheck-final.png` e `gestos-porte-sidecheck.png`). Não foi verificado o destino de um anexo real com uma janela de escrita sintética disponível. |
| Ctrl+Shift+C global | Com a preferência ligada separadamente e o Bloco de Notas sintético em primeiro plano, ambos registraram `beforeWasExternal:true, afterWasSumma:true, afterWasExternal:false`. Isso prova a entrega fora da Summa e a ativação da Mesa, não a captura de um anexo. |
| Ctrl+Tab de S9 | Com foco no Tutor e cabeçalho compacto, ambos permaneceram em S9 (`gestos-ref-s9-ctrltab.png`, `gestos-porte-s9-ctrltab.png`). Não prova o percurso até Livre; a lista percorrida depende das abas visíveis. |
| Home na barra de abas | Partindo de S9 com Livros aberto e foco em `livros-tab` nos dois, a 1.5.3 mudou para “Summa — Livre”; o porte ficou em S9 (`gestos-ref-home.png`, `gestos-porte-s9-home.png`). O erro do validador de caminho de Livre já foi reproduzido separadamente; não foi confirmado como causa deste gesto. |

**F11 é dependência da tarefa 4.** A diferença medida acima foi mantida e não houve correção de F11 nesta branch.

**Veredito: parcial.** Faltam a suíte Rust macOS e os resultados Rust Windows/Linux do código com a correção GeoGebra; a suíte local Windows permanece com a falha de tempo do OpenCode. Na janela real, falta fechar a paridade visual de Alt e provar AltGr em layout apropriado, completar as variantes Shift não verificadas de ponta a ponta (incluindo GeoGebra e chat), testar conflito/limpeza e o rótulo Win32 do remapeamento, resolver a divergência de Ctrl+Shift+C no chat lateral e verificar o anexo com janela de escrita disponível (inclusive no atalho global), resolver a divergência de Home e demonstrar Ctrl+Tab de S9 até Livre com abas expandidas. F11 segue na tarefa 4.

### Nova verificação — Home, Conferir lateral e Alt

- **Home — corrigido em `fed37670c25eed2447b35a8a947e6969b245069b`.** O evento em `src/main.mjs` já encaminhava Home de dentro de `#course-tabs` para `focusEdgeTab('first')`. A troca pedia uma sessão Livre em `trocarCursoLivre()` → `garantirAtivo()` → alocação e gravação do caminho nativo. O porte rejeitava caminhos que não começassem com `/` (exceto tokens e caminhos da loja), emitindo “caminho nativo da sessão inválido”; a 1.5.3 usa `path.isAbsolute` em `desk/free-workspace-record.cjs`. A correção aceita caminhos absolutos Windows com unidade ou UNC sem aceitar `C:sessao.json`. O teste em `casca-b11-fatia19.test.mjs` verifica a primeira entrada, persistência e restauração; a casca embarcada foi regenerada.
- **Prova de Home:** partindo de S9, Livros aberto e foco UIA em `livros-tab`, ambas as janelas de 1116 × 708 px estavam em primeiro plano antes e depois de Home via `SendInput`. Ambas terminaram em “Summa — Livre”. No porte, o log registrou `desk.newSession`, `desk.livre.criarSessao` e `desk.switchCourse "mesa-free"`. Capturas: `followup-ref-home-livre.png` e `followup-porte-home-livre.png`.
- **Ctrl+Shift+C lateral — a 1.5.3 não abre Livre neste caso.** O código da tag em `desk/src/sidechat/sidechat-attach.mjs` intercepta a tecla e chama `conferir()` com destino no próprio chat lateral, sem troca de aba. Com o mesmo Bloco de Notas sintético selecionado como programa de escrita, `SendInput` com foco em `sidechat-prompt` anexou `notepad.png` ao lateral nos dois apps; o foco e o primeiro plano permaneceram no lateral e o título permaneceu na matéria. O porte foi medido antes da mudança do validador, que não altera esse fluxo. Capturas: `sidechat-ref-notepad-final.png` e `sidechat-old-notepad.png`. Não foi introduzida uma navegação que contrariaria a referência. A diferença anterior sem alvo válido não foi reproduzida com configuração equivalente; o caso sem alvo ainda não está encerrado.
- **Alt isolado:** com foco no campo do Tutor do porte, `SendInput` mudou o foco para um `Pane` e a captura de toda a área de trabalho exibiu o menu nativo (Summa, Editar, Estudar, Visualizar, Ajuda). A captura anterior restrita à janela não mostrava o popup. Evidência: `followup-porte-alt-desktop.png`; referência: `gestos-6384-alt.png`. Isso prova a abertura; não a equivalência visual pixel a pixel. Ctrl+Tab com abas expandidas não foi comprovado; com os nove nomes sintéticos, a janela maximizada continuou a apresentar o seletor compacto.

Windows local: `npm.cmd test` — `2261 tests; 2245 pass; 0 fail; 16 skipped`; Vite — `built in 1.58s`; Rust MSVC `cargo build --locked --release --features tauri/custom-protocol` — `Finished release profile [optimized] target(s) in 1m 00s`. A suíte Rust completa local não foi repetida nesta etapa, que não alterou Rust; vale o resultado serial anterior, com a falha de prazo do OpenCode.

CI no [commit que altera o código](https://github.com/FariaDev/Experimentos/commit/fed37670c25eed2447b35a8a947e6969b245069b), após aguardar a checagem macOS:

| SO | Node (suíte completa na checagem rápida) | Rust (suíte completa) |
|---|---|---|
| Windows | Passou, job 156315249056 | Sem resultado: job pesado ainda não listado |
| Linux | Passou, job 156315249088 | Sem resultado: job pesado ainda não listado |
| macOS | Pendente, job 156315249100 | Sem resultado: job pesado ainda não listado |

A matriz pesada depende da matriz rápida. A conferência macOS continuou pendente no limite da espera. O job separado “dois monitores Linux (Xvfb + RandR)” falhou (`156315201767`): `menu Alt (Alt solto mostra)`, com `taxa:0.0625` contra 90% exigidos pela comparação. A mesma mensagem e taxa já ocorreram em `48072f43` (job `156306847421`), antes da correção de Livre; o job da base `bb477bab` passou. A causa dessa diferença Linux não foi investigada nesta etapa. O push apenas deste relatório não dispara esse workflow pelos filtros de caminhos e não muda o código testado.

**Veredito: parcial.** Faltam Node macOS e Rust nos três SOs no commit de código, resolver a falha CI de Alt no Linux com dois monitores e a falha de prazo do Rust Windows local. Na prova real ainda faltam Ctrl+Tab até Livre com abas expandidas, AltGr em layout apropriado, as variantes Shift não verificadas (inclusive GeoGebra e chat), conflito/limpeza individual e rótulo Win32 dos remapes, o anexo pelo atalho global e o pareamento do Conferir lateral sem alvo válido. F11 segue na tarefa 4, sem alteração aqui.
