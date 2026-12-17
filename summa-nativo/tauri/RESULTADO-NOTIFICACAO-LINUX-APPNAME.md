# Resultado: app_name da notificação no Linux pelo `notify-rust` direto

Data: 2026-12-17. Branch `t3/notificacao-linux-appname`, base fase-1
`93fc7629` (`fixtures-ci-estado`). Worktree
`/Volumes/Hd 1tb/summa-slices/fix-paleta-2`. Commit local, sem push.
Nada em `ESTADO.md`, `PARIDADE.md`, `casca-real/src`, sementes ou
configuração do T3.

## Veredito curto

- Só no Linux, a notificação passa a sair direto pelo `notify-rust`
  declarado em `[target.'cfg(target_os = "linux")'.dependencies]` com a
  mesma versão do `Cargo.lock` (`4.19.0`), sem bump de nenhuma crate.
  A casca nova (`notificacao_linux.rs`) monta `appname = "Summa"`,
  `summary = "Summa"` e o `body` já normalizado por `corpo_valido`.
- macOS e Windows seguem exatamente pelas vias anteriores:
  `UNUserNotificationCenter` no macOS e `tauri-plugin-notification` no
  Windows. O handler `on_action` do plugin agora só é instalado fora de
  macOS/Linux.
- O clique no Linux continua focando a janela: a via direta acrescenta
  a ação `default` (a mesma que o plugin acrescentava com o handler
  registrado) e um ouvinte aguarda `NotificationResponse::Default` e
  chama o mesmo `focar_janela_principal` (B9#5).
- Teste Rust puro do montador com o fake nomeado `FakeViaNotificacao`
  (sem D-Bus, sem notificação real): vermelho 0/2 → verde 2/2; suíte
  Rust completa 357 passed, 0 failed, 1 ignored (o ignore já existente
  do cofre/Keychain real).

## Citações

- **Fiel 1.5.3** (só leitura em `~/Developer/summa`):
  - `desk/main.cjs:72` — `app.setName('Summa');` (o nome que o libnotify
    manda como `app_name`).
  - `desk/desk-notify-host.cjs:41` — `new Notification({title:'Summa',body,silent:true})`.
  - `desk/desk-notify-host.cjs:45` — clique no corpo foca a janela.
  - `desk/desk-notify-host.cjs:48` — `catch{return false;}` (recusa vira
    `false`, nunca erro ao renderer).
  - `desk/desk-notify-host.cjs:53` — corpo colapsa espaços, apara e corta
    em 200.
  - `desk/src/notify.mjs:15,154` — `const TITLE='Summa';` e
    `window.desk.notify({title:TITLE,body})`.
- **Plugin** (`tauri-plugin-notification` 2.8.1, fonte no cargo-home):
  - `src/desktop.rs:487-488` — `build()` cria
    `notify_rust::Notification::new()` sem definir `appname`.
  - `src/desktop.rs:500-504` — `show_tracked` só registra ação se houver
    listener; `src/desktop.rs:585-590` liga `on_action` ao `ActionInvoked`.
- **`notify-rust` 4.19.0** (fonte no cargo-home):
  - `src/notification.rs:25,608` — `exe_name()` como default de
    `appname`; sem `.appname(...)` o Linux manda o nome do executável
    (`summa-nativo-tauri`).
  - `src/notification.rs:157,165,275` — setters `appname`, `summary`,
    `body`; `:483` — `action`; `src/xdg/mod.rs:414` — `show` via zbus;
    `src/timeout.rs:59-61` — timeout padrão `-1`.
- **Prova de CI da outra fatia** (branch `t3/runner-linux-notificacao`,
  commit `dabece8f`, relatório
  `RESULTADO-RUNNER-LINUX-NOTIFICACAO.md`): o job `notificacao-linux`
  builda o porte em debug, dispara a sonda existente
  `SUMMA_NATIVO_NOTIFICAR_PROVA` com `FORCAR=1` e confere no
  `dbus-monitor` `app_name == "Summa"`, `summary == "Summa"` e o corpo
  normalizado. Antes desta fatia o observado era
  `app_name = "summa-nativo-tauri"`.

## O que mudou

- `src-tauri/Cargo.toml`: `notify-rust = "4.19.0"` em
  `[target.'cfg(target_os = "linux")'.dependencies]` (já era dependência
  transitiva do plugin; só virou direta). Nenhuma outra crate/feature.
- `src-tauri/Cargo.lock`: **+1 linha**, só a declaração direta no pacote
  raiz (numstat `1 0`; nenhuma versão/checksum/dependência de terceiro
  mudou):

```diff
diff --git a/summa-nativo/tauri/src-tauri/Cargo.lock b/summa-nativo/tauri/src-tauri/Cargo.lock
index 6af10d12..53aa6bd0 100644
--- a/summa-nativo/tauri/src-tauri/Cargo.lock
+++ b/summa-nativo/tauri/src-tauri/Cargo.lock
@@ -3990,6 +3990,7 @@ dependencies = [
  "gtk",
  "if-addrs",
  "keyring",
+ "notify-rust",
  "objc2",
  "objc2-app-kit",
  "objc2-core-foundation",
```

- `src-tauri/src/notificacao_linux.rs` (novo, 158 linhas):
  - `APPNAME_FIEL = "Summa"`, `TITULO_FIEL = "Summa"`,
    `PedidoNotificacao { appname, summary, body }`, `montar_pedido`.
  - Trait `ViaNotificacao` + casca `entregar_notificacao`: monta o
    pedido, entrega pela via injetada e converte recusa em
    `Ok(false)` logado (mesmo contrato do plugin/fiel).
  - `ViaNotifyRust` (só `cfg(target_os = "linux")`): chama
    `.appname(&pedido.appname).summary(&pedido.summary).body(&pedido.body)`
    + `.action("default", "")` e `.show()`; em caso de sucesso inicia a
    thread nomeada `notificacao-clique`, que escuta
    `wait_for_response` e chama `notificacao::focar_janela_principal`
    no `Default`.
  - Testes puros `entrega_direta_monta_appname_summa_titulo_e_corpo` e
    `recusa_da_via_vira_false_sem_erro_ao_renderer`, usando o fake
    nomeado `FakeViaNotificacao` (guarda o pedido e devolve a resposta
    combinada; não toca em D-Bus).
- `src-tauri/src/notificacao.rs`:
  - `entregar` no Linux chama `notificacao_linux::entregar_notificacao`:
    título/corpo continuam vindo de `mostrar` + `corpo_valido`; macOS e
    Windows mantêm os ramos existentes.
  - `via_plugin()` passa a ser `!cfg!(any(target_os = "macos", target_os = "linux"))`
    (teste atualizado).
  - `instalar_foco`: handler `on_action` do plugin só é registrado em
    `all(not(target_os = "macos"), not(target_os = "linux"))`; o
    `AppHandle` no `APP_NOTIFICACAO` continua sendo guardado para o
    clique focado. `focar_janela_principal` virou `pub(crate)`.
- `src-tauri/src/lib.rs`: `mod notificacao_linux;`.

## Testes vermelho → verde (saídas reais)

Comando (bash, a partir de `summa-nativo/tauri`, com
`CARGO_HOME="/Volumes/Hd 1tb/summa-slices/cargo-home"`,
`CARGO_TARGET_DIR="$HOME/Library/Caches/summa-nativo/target-tauri"`,
`CARGO_PROFILE_DEV_DEBUG=line-tables-only`, `CARGO_NET_OFFLINE=true`):

```sh
../comum/pesado.sh cargo test --manifest-path src-tauri/Cargo.toml notificacao_linux
```

Vermelho (antes da correção do `appname`, com o valor do executável
simulando o default do `notify-rust` sem `.appname`):

```text
running 2 tests
test notificacao_linux::testes_notificacao_linux::recusa_da_via_vira_false_sem_erro_ao_renderer ... FAILED
test notificacao_linux::testes_notificacao_linux::entrega_direta_monta_appname_summa_titulo_e_corpo ... FAILED

assertion `left == right` failed
  left: "summa-nativo-tauri"
 right: "Summa"

test result: FAILED. 0 passed; 2 failed; 0 ignored; 0 measured; 356 filtered out; finished in 0.00s
```

Verde (suíte completa pela mesma trava após `appname = APPNAME_FIEL`,
com os dois testes novos `ok`):

```sh
CARGO_HOME="/Volumes/Hd 1tb/summa-slices/cargo-home" \
CARGO_TARGET_DIR="$HOME/Library/Caches/summa-nativo/target-tauri" \
CARGO_PROFILE_DEV_DEBUG=line-tables-only CARGO_NET_OFFLINE=true \
../comum/pesado.sh cargo test --manifest-path src-tauri/Cargo.toml
```

```text
running 358 tests
...
test notificacao_linux::testes_notificacao_linux::entrega_direta_monta_appname_summa_titulo_e_corpo ... ok
test notificacao_linux::testes_notificacao_linux::recusa_da_via_vira_false_sem_erro_ao_renderer ... ok
...
test result: ok. 357 passed; 0 failed; 1 ignored; 0 measured; 0 filtered out; finished in 1.58s
running 0 tests  (src/main.rs)
running 0 tests  (Doc-tests)
```

O único ignore é o já existente
`cofre::testes_cofre::cofre_real_grava_le_apaga ... ignored, toca o Keychain real`.
`target-tauri/debug` foi apagado no fim pela trava
(`../comum/pesado.sh rm -rf "$HOME/Library/Caches/summa-nativo/target-tauri/debug"`);
`target-tauri/release` (1.7G) ficou intacto.

## Gates (bash)

- `npm test` → `saiu=0`; `tests 1150`, `suites 9`, `pass 1147`,
  `fail 0`, `cancelled 0`, `skipped 3`, `duration_ms 42989.05`.
  (Base fase-1 sem os 6 testes da branch `runner-linux-notificacao`.)
- `npm run check` →
  `check: sintaxe ok em 429 arquivos.` e
  `guarda-sementes: ok — nenhuma semente fora de scripts/semente-estado-travado.mjs nem de scripts/estado-travado/MODULO.txt; 62 entrada(s) na allowlist conferem; 148 declarações no módulo travado.`
- `npm run verify:fidelidade` →
  `verify:fidelidade: ok — 673 arquivos conferem com desk/src v1.5.3 (nenhum byte divergiu).`
- Nenhum `npm install`; `package.json`/`package-lock.json` intocados.
- Disco em `/` ao fim: 48.001.120 KiB livres (`df -k /`), acima do piso.

## Lacunas

- **Entrega real no Linux só será provada no CI depois de mesclar as
  duas fatias**: o job `notificacao-linux`, o script
  `scripts/prova-notificacao-linux.mjs`, as fixtures e o teste do parser
  estão na branch `t3/runner-linux-notificacao` (commit `dabece8f`), não
  nesta. Aqui não há Linux/WebKitGTK nem target Linux instalado (só
  `aarch64-apple-darwin` e `x86_64-pc-windows-msvc`) e a rede não foi
  usada: o ramo `cfg(target_os = "linux")` não foi compilado neste Mac.
  O lado Linux foi conferido contra o código-fonte 4.19.0 do
  `notify-rust` no cargo-home; a comprovação de build e do `Notify`
  (app_name/summary/body) no `dbus-monitor` fica para o job após o
  merge.
- O clique-para-focar no Linux foi portado para o `notify-rust`
  (`action("default", "")` + `wait_for_response`), mas não foi testado
  em campo aqui; o job de CI só confere os campos do `Notify`, não o
  clique (o clique real no Linux tem prova da fase anterior pelo plugin).
- O `app_icon` do `Notify` direto fica vazio (default do `notify-rust`);
  antes o plugin chamava `auto_icon()` (nome do executável). O pedido
  desta fatia fixa `appname`, título e corpo; a prova de CI confere só
  esses três campos. A fiel manda `"Summa"` também em `app_icon` na
  fixture do runner — divergência cosmética registrada, não tocada por
  não estar no escopo.
- Sem servidor de notificações no D-Bus, `notify-rust::show()` devolve
  erro e a casca loga `entrega recusada pelo notify-rust` devolvendo
  `false` (o plugin antigo devolvia `true` porque disparava em segundo
  plano e ignorava o erro); isso não impede o `Notify` de aparecer no
  `dbus-monitor` do CI.
- macOS e Windows não foram recompilados/rodados em campo aqui; os
  ramos foram mantidos por `cfg` e o teste `via_de_entrega_eh_a_do_so`
  cobre a escolha de via. A entrega real no macOS segue com o Lucas.
