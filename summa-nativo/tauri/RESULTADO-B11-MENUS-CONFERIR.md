# Resultado B.11 — menus/Conferir (P0-1, P1-1, P1-4, P1-7)

Correção dos quatro achados da revisão da área menus/atalhos/i18n
(`REVISAO-B11-AREA-MENUS-I18N.md`, branch `t3/review-b11-menus-i18n`)
no porte Tauri (`summa-nativo/tauri`). Nada de P1-2/P1-3/P1-5/P1-6
(i18n/diálogos, fatia própria) nem P2 foi tocado. `casca-real/src/`
não foi editado (byte-fiel); o shim mudou e o `casca.html` foi
regenerado.

- Porte base: branch `t3/menus-conferir-paridade` @ `6e4f026`
  (mesma árvore de `summa-nativo/fase-1`).
- Fiel consultada (só leitura): `/tmp/summa-nativo-ref` (Summa 1.5.3).

## Reprodução antes da correção

Sonda nomeada `/tmp/sonda-menus-conferir.mjs` (invoke fake com
`desk.conferir=false`, sobre o shim-boot real) antes do fix:

```
BUG  P1-1 boot: pedido.conferir com desk.conferir=false :: pedido.conferir=true
BUG  P1-7 rebuild: captureChoose dispara novo pedido :: pedidos antes=1 depois=1
BUG  P1-1 global: definir envia deskConferir=false :: args={"enabled":true}
SONDA: 3 divergência(s)
```

Depois do fix, a mesma sonda: os três `OK` e `SONDA: sem divergências`.

## P0-1 · Windows: item habilitado e global registrando

- **Fiel:** `windowCaptureAvailable` é true no win32
  (`desk/src/boot-host.mts:238`); o global registra sem gate de
  plataforma (`desk/conferir-global-shortcut.cjs:44-68`, registro em
  `desk/main.cjs:403`).
- **Porte antes:** `capturar_disponivel()` só macOS
  (`src-tauri/src/conferir.rs:76-78`); `aplicar` fora do macOS ignorava
  o registro (`conferir.rs:233-246`); o item nascia desabilitado
  (`menu.rs:146` via `capturarDisponivel` do `casca_config`).
- **Porte depois:** `capturar_disponivel()` = macOS ou Windows
  (`conferir.rs`, mesma linha) — o que habilita o item no menu de boot
  e no sincronizado, o `captureAvailable` do status e os payloads da
  casca sem nenhuma outra mudança. O registro no Windows usa o plugin
  oficial `tauri-plugin-global-shortcut` (RegisterHotKey):
  `src-tauri/src/conferir/atalho_win.rs` (Ctrl+Shift+C; o tratador
  acorda a janela principal). O plugin é registrado no Builder
  (`src-tauri/src/lib.rs`, junto do dialog); sem capabilidade JS
  nova, porque quem registra é o Rust. No macOS o Carbon segue como
  estava.
- **Prova:** testes Rust `disponivel_no_macos_e_no_windows` e
  `atalho_windows_eh_ctrl_shift_c` em `conferir.rs` (o módulo
  `atalho_win` compila sob `cfg(test)` no macOS, então a API do plugin
  é conferida localmente; o binário Windows só o CI prova).
- **Limite honesto:** a captura de janela em si no Windows (listar/
  capturar pixels) **não** entrou nesta fatia — é da fatia conferir
  multiplataforma, como diz a revisão. No Windows o item agora nasce
  habilitado como na fiel e clicar chama o comando Rust, que ainda
  devolve o erro de plataforma (`ERRO_PLATAFORMA`, cujo texto já diz
  "macOS e Windows"). Sem GUI Windows real aqui: o registro do
  RegisterHotKey só se prova no build/runner Windows do CI.

## P1-1 · Flag `desk.conferir` manda no menu e no global

- **Fiel:** o item só entra com `live.config.desk?.conferir!==false`
  (`desk/desk-menu.cjs:78`; o comentário `:75-76` diz que o
  accelerator sai junto e o atalho deixa de ser registrado); salvar a
  config chama o `buildMenu` (`desk/src/boot-ipc-host.mts` via
  `main.cjs:228`).
- **Porte antes:** o Rust até respeitava o pedido (`menu.rs:145`,
  item omitido com `conferir:false`, sem accelerator), mas o shim lia
  a flag do payload `casca_config`, que não tem campo `desk`
  (`src-tauri/src/lib.rs:159-193`) — sempre `true`, inclusive no save
  (sonda acima). O global nem recebia a flag.
- **Porte depois:**
  - A config real guardada (carregada de `config.json` isolado pelo
    `config-metodos.mjs`) é a fonte: o `criarMetodosConfig` ganhou
    `carregarConfig` com promessa única compartilhada e o getter
    `configGuardadaAtual()` (o espelho do `live.config`).
  - `sincronizarMenuNativo` (`casca-real/shim-boot.mjs`) espera a
    carga e lê `deskConferirLigado()` da guardada; no legado (sem
    config isolada) o padrão é ligado, como o `desk.conferir:true`
    do `dadosIniciais`.
  - O global recebe a flag nos dois caminhos: `conferirGlobalSet`
    (em `casca-real/conferir-shim.mjs`) envia `deskConferir` ao Rust;
    o Rust só registra com chave + captura + flag
    (`deve_registrar_global`, testado nos 8 casos). O `start()` do
    boot aplica o salvo já com a flag, e salvar a config reaplica o
    global (`reaplicarGlobalConferir` no `aoSalvarConfig`): desligar
    a flag solta o registro na hora, religar registra de novo se a
    chave salva está ligada.
- **Prova:** `tests/casca-b11-menus-conferir.test.mjs` — boot com
  `desk.conferir=false` pede `conferir:false`; save on/off alterna o
  pedido e o `deskConferir` do definir; fábrica pura nos dois valores
  e sem a dependência (compatível com fakes antigos).

## P1-4 · Global acorda só a janela principal

- **Fiel:** `live.win.webContents.send('menu-check')` só na principal
  (`desk/main.cjs:403`).
- **Porte antes:** `app.emit("casca-menu-check")` broadcast
  (`conferir.rs`) — a lateral solta carrega a mesma casca e escutava
  o mesmo evento, rodando o Conferir nas duas janelas.
- **Porte depois:** `disparar_se_ligado` emite com
  `app.emit_to("principal", "casca-menu-check", ())` e só então
  mostra/foca a principal — o mesmo destino dos cliques de menu
  (`menu.rs`). O Carbon do macOS e o plugin do Windows chamam a
  mesma função.
- **Prova:** `cargo test` compila o caminho; o comportamento em
  runtime (lateral aberta) não tem GUI nesta máquina — fica para a
  sonda de janela/CI, declarado como limite.

## P1-7 · Rótulo reconstruído na escolha; Ambitus na regra

- **Fiel:** `setChoice` persiste e chama `buildMenu()`
  (`desk/main.cjs:377`); o nome sai de
  `live.state.conferirApp?.app || writingApp()`, com
  `writingApp()` = Ambitus quando a ponte está ligada
  (`main.cjs:153`).
- **Porte antes:** `gravarEscolha` persistia sem sincronizar o menu
  (sonda: nenhum pedido novo após `captureChoose`). Havia ainda um
  defeito vizinho provado no código: o pedido mandava
  `conferirApp: estadoEmMemoria.conferirApp` (objeto `{app,key}`),
  mas o Rust declara `conferir_app: Option<String>`
  (`menu.rs:100`) — com uma escolha salva, o `casca_menu_atualizar`
  falharia na desserialização e o menu nem atualizaria.
- **Porte depois:** `gravarEscolha` chama `sincronizarMenuNativo()`
  após gravar com sucesso (vale para `captureChoose` e
  `captureDefault`, que passam pelo mesmo ponto; em falha, reverte e
  não sincroniza). O pedido manda texto, resolvido pela pura
  `appDoRotuloConferir(escolhaApp, ambitusLigado)`
  (`casca-real/conferir-shim.mjs`): escolha manda; sem escolha,
  Ambitus se ligado, senão Xournal++.
- **DECISÃO (visível: sim, a regra):** a ponte Ambitus não existe no
  porte (`ambitusLinked()` é `false` em todos os payloads, como já
  estava), então hoje o ramo Ambitus nunca dispara — a regra está
  espelhada e testada para quando a ponte existir entrar pela fonte
  única `ambitusConferirLigado()` no shim. O `onLinkChange` fiel
  (rebuild + `capture-availability` + restart do global,
  `main.cjs:231`) virá com essa ponte.
- **Prova:** no teste do shim-boot, `captureChoose` no Ambitus gera
  pedido novo com `conferirApp:"Ambitus"`; `captureDefault` volta a
  `"Xournal++"`; a pura cobre a matriz (inclui objeto no lugar de
  texto → fallback).

## Saídas reais

- `node /tmp/sonda-menus-conferir.mjs` (antes/depois acima).
- `npm test` em `summa-nativo/tauri`: **415 pass, 0 fail**
  (inclui os 9 novos de `casca-b11-menus-conferir.test.mjs`).
- `npm run check`: `check: sintaxe ok em 198 arquivos.`
- `npm run verify:fidelidade`: `ok — 673 arquivos conferem com
  desk/src v1.5.3 (nenhum byte divergiu).`
- `cargo test` pela trava (`comum/pesado.sh`,
  `CARGO_TARGET_DIR=$HOME/Library/Caches/summa-nativo/target-tauri`):
  **120 passed; 0 failed; 1 ignored** (exit 0), incluindo
  `disponivel_no_macos_e_no_windows`,
  `global_registra_so_com_os_tres_ligados` e
  `atalho_windows_eh_ctrl_shift_c`. O primeiro run falhou a compilação
  (`register` com tratador não existe no plugin v2.4.1 resolvido —
  o caminho certo é `on_shortcut`, corrigido em `atalho_win.rs`); o
  `Cargo.lock` ganhou 8 pacotes e os `gen/schemas/*.json` foram
  regenerados pelo build com as permissões do plugin.
- `casca.html` regenerado com `node scripts/gerar-shim-casca.mjs`
  (hash CSP novo); `casca-real/src/` intocado (prova acima).

## Limites honestos

- Windows real (item clicável até a captura, RegisterHotKey com
  outra janela em foco, disputa de combinação): só o CI Windows e
  uma VM/runner com GUI provam. Aqui a prova é lógica pura + build.
- O clique no Conferir do Windows ainda devolve o erro de plataforma
  da captura (mundo Windows é da fatia conferir multiplataforma).
- O disparo com a lateral solta aberta não foi exercitado em GUI
  nesta máquina; o destino do evento está provado por construção
  (`emit_to("principal")`) e por compilação.
- O menu inicial do Rust (antes do shim sincronizar) segue com
  `conferir:true` fixo por instantes no boot, como já era para os
  demais campos; a sincronização do boot, agora com a config real
  carregada, corrige antes de qualquer interação realista.
- P1-2/P1-3/P1-5/P1-6 e os P2 ficaram fora, como pedido.
