# Atalhos no Windows — rodada 3 (parcial)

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
