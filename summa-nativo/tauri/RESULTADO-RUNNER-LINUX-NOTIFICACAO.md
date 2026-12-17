# Resultado: prova de notificação no Linux em CI via dbus-monitor

Data: 2026-12-17. Branch `t3/runner-linux-notificacao`, base fase-1 `93fc7629`.
Worktree `/Volumes/Hd 1tb/summa-slices/descritor-conversa-fiel`. Commit local, sem push.
Nada em `ESTADO.md`, `PARIDADE.md`, `casca-real/src`, `scripts/semente-*` ou `scripts/estado-travado/`.

## Veredito curto

- Job novo `notificacao-linux` no workflow: sobe `dbus-run-session`,
  `dbus-monitor "interface=org.freedesktop.Notifications"` em arquivo,
  `Xvfb`, builda o porte em debug (`npx tauri build --debug --no-bundle`)
  e roda `scripts/prova-notificacao-linux.mjs` na base isolada comum.
- O disparo usa a sonda de boot que já existia,
  `SUMMA_NATIVO_NOTIFICAR_PROVA` (`notificacao.rs:471-484`), pelo mesmo
  `mostrar` do comando `casca_notificar` (`notificacao.rs:489-491`) e da
  entrega pelo plugin (`notificacao.rs:118-130`); não criei atalho novo.
  `SUMMA_NATIVO_NOTIFICAR_FORCAR=1` (`notificacao.rs:30,36`) ignora o
  foco porque o Xvfb não tem WM; a supressão por foco já foi provada em
  campo no Linux (`RESULTADO-B11-NOTIFY-WIN-LINUX.md`).
- Script `scripts/prova-notificacao-linux.mjs` (`@ts-check`, JSDoc)
  parseia o log real do dbus-monitor, extrai `app_name`, `summary` e
  `body` do `Notify` e confere contra o que a fiel 1.5.3 mandaria,
  saindo ≠0 com valor recebido e esperado se faltar ou divergir.
- **Achado que o CI deve expor (não contornei):** o app_name esperado da
  fiel é `"Summa"`, mas o `tauri-plugin-notification` 2.8.1 não define
  `appname` (`desktop.rs:488`) e o `notify-rust` 4.19.0 usa o nome do
  executável (`notification.rs:25,608`), então o porte em debug envia
  `"summa-nativo-tauri"`. A checagem estrita reprova essa divergência;
  ver "Esperado × observado" e "Lacunas". Não alterei código de produto
  porque o plugin não expõe `appname` e trocar a via de entrega não é
  mínimo.

## Diff do workflow (só linhas `+` num bloco de job novo)

```diff
diff --git a/.github/workflows/summa-nativo-tauri-builds.yml b/.github/workflows/summa-nativo-tauri-builds.yml
index b9e6e4a2..8b8dd59b 100644
--- a/.github/workflows/summa-nativo-tauri-builds.yml
+++ b/.github/workflows/summa-nativo-tauri-builds.yml
@@ -542,3 +542,114 @@ jobs:
           name: capturas-ci-${{ matrix.label }}
           path: summa-nativo/tauri/capturas-ci/*.png
           if-no-files-found: warn
+
+  # Fatia runner-linux-notificacao: prova de entrega da notificação no
+  # Linux em CI. Sobe um barramento de sessão (dbus-run-session), grava o
+  # tráfego de org.freedesktop.Notifications com dbus-monitor e um Xvfb,
+  # builda o porte em debug, dispara a sonda de boot existente
+  # SUMMA_NATIVO_NOTIFICAR_PROVA (mesmo caminho mostrar -> plugin) numa
+  # base isolada e confere app_name/summary/body com
+  # scripts/prova-notificacao-linux.mjs contra o que a 1.5.3 mandaria.
+  notificacao-linux:
+    name: notificacao Linux (dbus-monitor)
+    needs: confirmar-verificado-em-t3
+    if: ${{ needs.confirmar-verificado-em-t3.outputs.pular != 'true' }}
+    runs-on: ubuntu-22.04
+    timeout-minutes: 60
+    steps:
+      - uses: actions/checkout@v4
+
+      - name: Dependencias Linux (WebKitGTK/GTK + dbus/Xvfb)
+        run: |
+          sudo apt-get update
+          sudo apt-get install -y \
+            libwebkit2gtk-4.1-dev \
+            libgtk-3-dev \
+            libayatana-appindicator3-dev \
+            librsvg2-dev \
+            libxdo-dev \
+            libssl-dev \
+            patchelf \
+            poppler-utils \
+            dbus \
+            xvfb
+
+      - name: Node
+        uses: actions/setup-node@v4
+        with:
+          node-version: "22"
+
+      - name: Rust (toolchain estavel padrao do runner)
+        uses: dtolnay/rust-toolchain@stable
+
+      - name: Cache Rust (cargo + target)
+        uses: Swatinem/rust-cache@v2
+        with:
+          workspaces: summa-nativo/tauri/src-tauri -> target
+          key: ubuntu-22.04-tauri
+          cache-bin: "false"
+          save-if: ${{ github.ref == 'refs/heads/summa-nativo/fase-1' || github.ref == 'refs/heads/t3/ci-rapido' }}
+
+      - name: Restaurar cache de node_modules
+        id: node-modules-cache
+        uses: actions/cache/restore@v4
+        with:
+          path: summa-nativo/tauri/node_modules
+          key: ubuntu-22.04-node-modules-${{ hashFiles('summa-nativo/tauri/package-lock.json') }}
+
+      - name: npm ci
+        working-directory: summa-nativo/tauri
+        shell: bash
+        env:
+          NODE_MODULES_CACHE_HIT: ${{ steps.node-modules-cache.outputs.cache-hit }}
+        run: |
+          if [ "$NODE_MODULES_CACHE_HIT" = "true" ] && [ -f node_modules/@tauri-apps/api/core.js ]; then
+            echo "node_modules restaurado do cache (npm ci pulado)"
+            exit 0
+          fi
+          npm ci
+          if [ ! -f node_modules/@tauri-apps/api/core.js ]; then
+            echo "npm ci incompleto: @tauri-apps/api/core.js ausente; reinstalando"
+            rm -rf node_modules
+            npm ci
+          fi
+          test -f node_modules/@tauri-apps/api/core.js
+
+      - name: Salvar cache de node_modules
+        if: steps.node-modules-cache.outputs.cache-hit != 'true' && (github.ref == 'refs/heads/summa-nativo/fase-1' || github.ref == 'refs/heads/t3/ci-rapido')
+        uses: actions/cache/save@v4
+        with:
+          path: summa-nativo/tauri/node_modules
+          key: ${{ steps.node-modules-cache.outputs.cache-primary-key }}
+
+      - name: Build debug do porte (Linux)
+        working-directory: summa-nativo/tauri
+        shell: bash
+        run: npx tauri build --debug --no-bundle
+
+      - name: Prova de notificação Linux (dbus-monitor)
+        working-directory: summa-nativo/tauri
+        shell: bash
+        run: |
+          BIN="$GITHUB_WORKSPACE/summa-nativo/tauri/src-tauri/target/debug/summa-nativo-tauri"
+          test -x "$BIN" || { echo "BLOQUEIO: binário debug ausente em $BIN"; exit 1; }
+          mkdir -p prova-notificacao-linux
+          export BIN
+          export LOG="$GITHUB_WORKSPACE/summa-nativo/tauri/prova-notificacao-linux/dbus-monitor.log"
+          : > "$LOG"
+          dbus-run-session -- bash -c '
+            set -euo pipefail
+            stdbuf -oL -eL dbus-monitor "interface=org.freedesktop.Notifications" > "$LOG" 2>&1 &
+            MONITOR_PID=$!
+            trap "kill $MONITOR_PID 2>/dev/null || true; wait $MONITOR_PID 2>/dev/null || true" EXIT
+            sleep 1
+            xvfb-run -a -s "-screen 0 1600x1200x24" node scripts/prova-notificacao-linux.mjs --binario "$BIN" --log "$LOG"
+          '
+
+      - name: Artefato prova notificação Linux (logs)
+        if: always()
+        uses: actions/upload-artifact@v4
+        with:
+          name: prova-notificacao-linux
+          path: summa-nativo/tauri/prova-notificacao-linux/
+          if-no-files-found: warn
```

`git diff --numstat` do workflow: `111	0`. Nenhum job, passo, matriz,
gatilho, permissão ou env existente foi tocado; sem secret novo. A
lista de apt do job Linux foi copiada e acrescentei `dbus` e `xvfb` só
no job novo; os caches Rust/node_modules usam as mesmas chaves do job
Linux (`ubuntu-22.04-tauri` e `ubuntu-22.04-node-modules-<hash>`) para
reaproveitar o cache já existente.

## Cenário

1. O job roda `dbus-run-session`, grava `dbus-monitor
   "interface=org.freedesktop.Notifications"` em
   `summa-nativo/tauri/prova-notificacao-linux/dbus-monitor.log` (com
   `stdbuf -oL`) e sobe `xvfb-run -a -s "-screen 0 1600x1200x24"`.
2. `scripts/prova-notificacao-linux.mjs` cria a base isolada comum
   (`criarBaseIsolada('notificacao-linux')`), semeia runtime sintético
   mínimo (curso `"Curso sintético notificacao-linux"`, `fake-opencode.mjs`,
   `config`/`desk`/`estado`/`janela-limites`, `conferirSementeSintetica`),
   lança o binário debug por `lancarAppIsolado` com o ambiente de
   `ambienteIsolado` e:
   - `SUMMA_NATIVO_NOTIFICAR_PROVA` = `"  Resumo da matéria \n pronto   para revisar.  "`;
   - `SUMMA_NATIVO_NOTIFICAR_FORCAR=1`;
   - `SUMMA_NATIVO_CASCA=1`, `SUMMA_NATIVO_CASCA_DIR=<runtime>`, tema claro,
     tutor fake (mesma semente de `scripts/prova-notify-linux.mjs`).
3. A sonda de boot dorme 2,5 s e chama `mostrar(&app, corpo)`
   (`notificacao.rs:471-484`); `corpo_valido` colapsa espaços, apara as
   pontas e corta em 200 (`notificacao.rs:17-26`); `mostrar` chama
   `entregar_plugin` (`notificacao.rs:118-130`), que entrega
   `title("Summa").body(corpo)` pelo plugin no D-Bus.
4. O script espera o `Notify` aparecer no log (timeout 45 s, padrão),
   encerra o app (`SIGTERM`/`SIGKILL`), grava o log do app em
   `prova-notificacao-linux/app.log` e confere com `conferirLog`; o
   artefato do job sobe os dois logs mesmo em falha (`if: always()`).

## Esperado com citação (fiel 1.5.3) × observado

- **summary (título): `"Summa"`** — fiel `desk/desk-notify-host.cjs:41`
  (`new Notification({title:'Summa',body,silent:true})`), com
  `const TITLE='Summa'` em `desk/src/notify.mjs:15` e a chamada
  `window.desk.notify({title:TITLE,body})` em `desk/src/notify.mjs:154`.
  Porte: `notificacao.rs:120` `.title("Summa")`.
- **body: `"Resumo da matéria pronto para revisar."`** — fiel normaliza o
  preview em `desk/src/notify.mjs:138-140` (remove tags, colapsa espaços,
  apara, corta 140) e o host em `desk/desk-notify-host.cjs:53`
  (`.replace(/\s+/g,' ').trim().slice(0,200)`); o porte faz o mesmo em
  `corpo_valido` (`notificacao.rs:17-26`). O texto curto do cenário fica
  idêntico nas duas normalizações.
- **quando:** a fiel só mostra fora de foco e nunca em modo de teste
  (`desk/desk-notify-host.cjs:37-38`; `desk/src/notify.mjs:163-171`). No
  CI não há gesto nem WM no Xvfb; uso o gancho de teste já existente
  (`SUMMA_NATIVO_NOTIFICAR_PROVA` + `SUMMA_NATIVO_NOTIFICAR_FORCAR=1`,
  `notificacao.rs:30,36,438-484`), que é o mesmo caminho de entrega do
  app, sem criar atalho novo.
- **app_name: `"Summa"` na fiel** — `desk/main.cjs:72` `app.setName('Summa')`;
  no Electron Linux o libnotify inicializa com
  `notify_init(GetApplicationName())` e manda esse nome no `Notify`.
  **No porte**, `tauri-plugin-notification` 2.8.1 `desktop.rs:488` cria
  `notify_rust::Notification::new()` sem `appname`, e o `notify-rust`
  4.19.0 usa `exe_name()` (`notification.rs:25,608`), isto é, o nome do
  executável; o binário debug é `summa-nativo-tauri`, então o `Notify`
  observado no CI deve trazer `app_name = "summa-nativo-tauri"`.
  `scripts/prova-notificacao-linux.mjs` confere `app_name === "Summa"` e
  sai ≠0 nomeando recebido/esperado; a fixture real
  `tests/fixtures/dbus-monitor-notify-porte.txt` reproduz essa saída e o
  teste `prova-notificacao-linux.test.mjs` exige a reprovação.
- **Fixtures:** `tests/fixtures/dbus-monitor-notify-fiel.txt` e
  `...-porte.txt` são saídas reais do `dbus-monitor` (capturadas com
  `dbus-daemon --session` + `gdbus call` com a assinatura
  `susssasa{sv}i` do `Notify`: app_name, replaces_id, app_icon, summary,
  body, actions `['default','']`, hints `{}`, timeout `-1`), uma com
  `app_name="Summa"` e outra com `"summa-nativo-tauri"`.

## Gates (bash, na worktree)

- `node --test tests/prova-notificacao-linux.test.mjs`: 6 testes, 6 pass,
  0 fail.
- `npm test`: 1156 testes, 1153 pass, 0 fail, 3 skipped.
- `npm run check`: `check: sintaxe ok em 431 arquivos.`; `guarda-sementes:
  ok — ... 62 entrada(s) na allowlist conferem; 148 declarações no módulo
  travado.`
- `npm run verify:fidelidade`: `ok — 673 arquivos conferem com desk/src
  v1.5.3 (nenhum byte divergiu).`
- Workflow: `git diff --numstat` = `111 0`; YAML carregado sem erro
  (`ruby -ryaml`). Testes de guarda (`tests/guardas-ci.test.mjs`,
  `tests/nome-app.test.mjs`, `tests/instalador-windows-aumid.test.mjs`)
  passaram dentro do `npm test`.

## Lacunas

- O job só roda no CI (este Mac não abre o app nem tem Linux/WebKitGTK);
  não foi executado aqui e o push é da orquestradora.
- **Divergência real de app_name a decidir:** pelo código do plugin/
  notify-rust, o job novo deve ficar vermelho no passo da prova por
  `app_name` recebido `"summa-nativo-tauri"` × esperado `"Summa"`, mesmo
  com `Notify` presente, summary e body corretos. Não contornei (não
  mudei o esperado para o nome do executável, não renomeei o binário no
  teste e não mexi no produto): o plugin não tem API de `appname` e
  trocar a entrega no Linux não é mínimo. Decisão pendente: aceitar a
  limitação do plugin documentada (ajustando o esperado do app_name) ou
  abrir fatia de produto para a via de entrega Linux.
- `dbus-monitor` sem servidor de notificação prova a mensagem `Notify` no
  barramento (app_name/summary/body), não o banner visual nem o clique;
  o clique-para-focar no Linux já tem prova de campo em
  `RESULTADO-B11-NOTIFY-WIN-LINUX.md`. Wayland e outros servidores não
  são exercitados.
- A entrega real no Mac (bundle/identidade/concessão de Notificações)
  segue com o Lucas.
- Disco livre em `/` no fim: 41474868 KiB (~39,6 GiB), acima do piso.
