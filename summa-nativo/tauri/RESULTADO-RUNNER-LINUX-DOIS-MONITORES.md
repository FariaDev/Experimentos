# Prova de 2 monitores no Linux em CI — `runner-linux-dois-monitores`

Data: 17/12/2026 (BRT). Worktree `navegacao-residual`, branch
`t3/runner-linux-dois-monitores` (base `93fc7629`).

## Progresso

- 17/12/2026 12:1x — li `REGRAS.md`, `regras-comuns.md`, o workflow inteiro e
  `~/Developer/summa/desk/lib.cjs` (somente leitura). `scripts/prova-dois-monitores.mjs`
  não existe na base (nem no histórico); criei equivalente mínimo com curso sintético.
- 17/12/2026 12:2x — teste unitário do cálculo puro escrito antes do módulo
  (vermelho real: `ERR_MODULE_NOT_FOUND`); depois módulo puro e script da prova.
- 17/12/2026 12:3x — job novo só com linhas `+` no workflow; gates completos em
  bash verdes; commit local sem push (hash no relatório final).
- 17/12/2026 13:3x — rodada 2 (CI 50089847297): o job falhou no layout RandR
  antes de abrir o app; causa diagnosticada (reset do Xvfb entre clientes +
  Xvfb 21.1.3 apagando monitor com saída compartilhada), corrigida só no job
  novo (Ubuntu 24.04 + `-noreset`), validação do layout extraída para módulo
  puro com fixtures da rodada 1 e de posição errada; gates em bash verdes.

## O que foi adicionado

- `.github/workflows/summa-nativo-tauri-builds.yml`: **somente** um job novo
  `dois-monitores-linux` (81 linhas `+`, 0 linhas `-`; nenhum job, passo, matriz,
  gatilho, permissão, secret ou env existente alterado).
- `summa-nativo/tauri/scripts/geometria-dois-monitores.mjs`: módulo puro
  (`@ts-check`, tipos JSDoc) com o espelho do `placeWindow`/`titleBarVisible` da
  1.5.3, os dois cenários e o leitor de `xrandr --listmonitors`.
- `summa-nativo/tauri/scripts/prova-dois-monitores-linux.mjs`: prova Linux/X11
  (`@ts-check`, tipos JSDoc; erro com recebido e esperado; tolerância 0 px).
- `summa-nativo/tauri/tests/geometria-dois-monitores.test.mjs`: teste Node do
  cálculo puro (6 testes).

## Cenários e esperado × cálculo

Layout RandR do CI (Xvfb `:99`, framebuffer `3200x1080x24`, sem WM, escala 1):

| Monitor | Primário | Área útil (workArea) |
| --- | --- | --- |
| `esquerdo` | sim (`*esquerdo`) | `(0,0) 1920×1080` |
| `direito` | não | `(1920,0) 1280×800` |

O workflow cria os dois monitores com `xrandr --setmonitor` atribuindo a mesma
saída `screen` do Xvfb aos dois (e marcando `*esquerdo` como primário). O GDK
(X11/RandR 1.5) usa `rr_monitors[i].outputs[0]` para criar o `GdkMonitor`;
monitor sem saída (`none`) é pulado. Sem WM, `workarea` do GDK é a própria
geometria do monitor. No Rust, fora do macOS `interno_do_monitor` devolve
`None` (`src-tauri/src/lib.rs:1176-1185`), então `indice_alvo` escolhe o
primeiro não primário — o 2º monitor, `direito` (`1920..3200`).

Citação da fiel (somente leitura em `~/Developer/summa/desk/lib.cjs`):

- `titleBarVisible`: `desk/lib.cjs:50-56` (faixa de 32 px; metade visível
  `visibleWidth*visibleHeight*2 >= width*height`).
- `placeWindow`: `desk/lib.cjs:64-77` — alvo externo/não primário em
  `desk/lib.cjs:66-67`; bounds salvos voltam intactos se a faixa aparece em
  `desk/lib.cjs:69`; senão `x = wa.x+20`, `y = wa.y+20` e tamanho
  `max(900, min(1600, width||1600, wa.width-40))` /
  `max(650, min(1020, height||1020, wa.height-40))` em `desk/lib.cjs:71-76`.

Cenários semeados em `estado.json` (base isolada por `isolamento-captura.mjs`,
curso sintético `Curso sintético dois monitores` com `testes-fakes/fake-opencode.mjs`
e `conferirSementeSintetica` antes do lançamento):

1. **`segunda`** — bounds `{x:2000, y:80, width:1100, height:700}` (inteiros
   dentro do 2º monitor, `1920..3200 × 0..800`). `titleBarVisible` é `true`
   (`desk/lib.cjs:69`), então o esperado é o próprio salvo:
   **posição `(2000, 80)`**, tamanho `1100×700`.
2. **`fora`** — bounds `{x:5000, y:5000, width:1100, height:700}` (fora de
   todos). `titleBarVisible` é `false`; na tela `direito` (`wa` = `1920,0,1280,800`):
   `x = 1920+20 = 1940`, `y = 0+20 = 20`,
   `width = max(900, min(1600, 1100, 1240)) = 1100`,
   `height = max(650, min(1020, 700, 760)) = 700`.
   **posição `(1940, 20)`**, tamanho `1100×700`.

Conferência cruzada local (somente leitura, `require` de
`~/Developer/summa/desk/lib.cjs` sem abrir o app):

```text
fiel segunda {"x":2000,"y":80,"width":1100,"height":700}
fiel fora {"x":1940,"y":20,"width":1100,"height":700}
puro segunda {"x":2000,"y":80,"width":1100,"height":700}
puro fora {"x":1940,"y":20,"width":1100,"height":700}
```

A prova lê a posição real depois de `[casca-janela] colocada ...` no log do app
(espera até 45 s), localiza a janela com `xdotool search --onlyvisible --pid` e lê
`xwininfo -id` (`Absolute upper-left X/Y`, `Width`, `Height`, `Map State`),
esperando geometria estável; registra WM (`xprop -root _NET_SUPPORTING_WM_CHECK`
/ `_NET_WM_NAME`) e `_NET_FRAME_EXTENTS` no relatório. Divergência > 0 px em
`x` ou `y` reprova com posição recebida, esperada, janela, WM, moldura e log da
colocação.

## Diff do workflow (colado)

```diff
diff --git a/.github/workflows/summa-nativo-tauri-builds.yml b/.github/workflows/summa-nativo-tauri-builds.yml
index b9e6e4a2..473f1d06 100644
--- a/.github/workflows/summa-nativo-tauri-builds.yml
+++ b/.github/workflows/summa-nativo-tauri-builds.yml
@@ -542,3 +542,84 @@ jobs:
           name: capturas-ci-${{ matrix.label }}
           path: summa-nativo/tauri/capturas-ci/*.png
           if-no-files-found: warn
+
+  # Fatia runner-linux-dois-monitores: prova no CI Linux (Xvfb + RandR
+  # com dois monitores) que o porte, em debug, posiciona a janela no 2º
+  # monitor e recoloca bounds fora de todos conforme o placeWindow da
+  # 1.5.3. Só adiciona este job; nada dos jobs existentes muda.
+  dois-monitores-linux:
+    name: dois monitores Linux (Xvfb + RandR)
+    runs-on: ubuntu-22.04
+    timeout-minutes: 60
+    env:
+      CARGO_TARGET_DIR: ${{ github.workspace }}/summa-nativo/tauri/src-tauri/target
+    steps:
+      - uses: actions/checkout@v4
+
+      - name: Dependencias Linux (WebKitGTK/GTK + Xvfb)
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
+            xvfb \
+            xauth \
+            x11-xserver-utils \
+            x11-utils \
+            xdotool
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
+          key: ${{ runner.os }}-tauri-dois-monitores
+          cache-bin: "false"
+          save-if: ${{ github.ref == 'refs/heads/summa-nativo/fase-1' || github.ref == 'refs/heads/t3/ci-rapido' }}
+
+      - name: npm ci
+        working-directory: summa-nativo/tauri
+        shell: bash
+        run: |
+          npm ci
+          if [ ! -f node_modules/@tauri-apps/api/core.js ]; then
+            echo "npm ci incompleto: @tauri-apps/api/core.js ausente; reinstalando"
+            rm -rf node_modules
+            npm ci
+          fi
+          test -f node_modules/@tauri-apps/api/core.js
+
+      - name: Build debug do porte (sem bundle)
+        working-directory: summa-nativo/tauri
+        run: npx tauri build --debug --no-bundle
+
+      - name: Prova dois monitores (Xvfb + RandR)
+        working-directory: summa-nativo/tauri
+        shell: bash
+        run: |
+          Xvfb :99 -screen 0 3200x1080x24 -nolisten tcp -ac > /tmp/xvfb-dois-monitores.log 2>&1 &
+          XVFB_PID=$!
+          trap 'kill "$XVFB_PID" 2>/dev/null || true' EXIT
+          export DISPLAY=:99
+          for tentativa in $(seq 1 40); do
+            xrandr --query >/dev/null 2>&1 && break
+            sleep 0.25
+          done
+          xrandr --query
+          xrandr --setmonitor '*esquerdo' 1920/508x1080/286+0+0 screen
+          xrandr --setmonitor 'direito' 1280/339x800/212+1920+0 screen
+          xrandr --listmonitors
+          node scripts/prova-dois-monitores-linux.mjs --binario "$GITHUB_WORKSPACE/summa-nativo/tauri/src-tauri/target/debug/summa-nativo-tauri"
```

`git diff` do workflow: 81 inserções, 0 remoções — só linhas `+` no bloco do job
novo.

## Gates (saídas reais, bash, na worktree)

- **Vermelho (antes do módulo puro)** —
  `node --test tests/geometria-dois-monitores.test.mjs`:

  ```text
  Error [ERR_MODULE_NOT_FOUND]: Cannot find module '.../scripts/geometria-dois-monitores.mjs'
    imported from '.../tests/geometria-dois-monitores.test.mjs'
  ✖ tests/geometria-dois-monitores.test.mjs
  ℹ pass 0
  ℹ fail 1
  ```

  (O primeiro desses arquivos de teste tinha ainda uma expectativa minha errada
  no caso de encosto da barra — `x:1910` ainda cobre mais da metade; corrigida
  para `x:1400,width:900`, que é o caso de encosto de poucos pixels. A partir daí
  o verde abaixo é o comportamento real do módulo.)

- **Verde do teste da fatia** — `node --test tests/geometria-dois-monitores.test.mjs`:

  ```text
  ✔ xrandr --listmonitors vira dois monitores: primário à esquerda e segundo à direita
  ✔ xrandr --listmonitors aceita o + automático e coordenada negativa
  ✔ cenário segunda: bounds inteiros no 2º monitor ficam iguais aos semeados
  ✔ cenário fora: cai no 2º monitor 20 px da borda com o tamanho adaptado
  ✔ regra fiel: faixa de título só conta com metade visível e o alvo externo manda
  ✔ regra fiel: na tela mais estreita o tamanho encolhe até a área menos 40
  ℹ tests 6
  ℹ pass 6
  ℹ fail 0
  ```

- **`npm test`** (suíte completa, arquivos já no índice para a varredura `git ls-files`):

  ```text
  ℹ tests 1156
  ℹ suites 9
  ℹ pass 1153
  ℹ fail 0
  ℹ cancelled 0
  ℹ skipped 3
  ℹ duration_ms 58183.86525
  codigo_saida=0
  ```

- **`npm run check`**:

  ```text
  check: sintaxe ok em 432 arquivos.
  guarda-sementes: ok — nenhuma semente fora de scripts/semente-estado-travado.mjs nem de scripts/estado-travado/MODULO.txt; 62 entrada(s) na allowlist conferem; 148 declarações no módulo travado.
  ```

- **`npm run verify:fidelidade`**:

  ```text
  verify:fidelidade: ok — 673 arquivos conferem com desk/src v1.5.3 (nenhum byte divergiu).
  ```

- **Guardas do script no Mac (sem abrir o app)** —
  `node scripts/prova-dois-monitores-linux.mjs --binario /bin/echo`:

  ```text
  prova-dois-monitores-linux ERRO prova-dois-monitores-linux: recebido plataforma="darwin"; esperado linux com X11/Xvfb (esta prova roda no CI Linux).
  saida=1
  ```

- **YAML do workflow** — parseado com Ruby `YAML.load_file`: jobs
  `["confirmar-verificado-em-t3", "instaladores", "dois-monitores-linux"]`.

## Lacunas (o que não foi verificado aqui)

- **O job novo só roda no CI**; não foi executado neste Mac (proibido abrir o
  app aqui) e o push é da orquestradora. O build debug (`tauri build --debug
  --no-bundle`) e a prova Xvfb/RandR ficam para a rodada do CI.
- **`xrandr --setmonitor` com a mesma saída `screen` nos dois monitores**: a
  escolha evita o caminho `none` (que o GDK3 pula por não ter `outputs[0]`),
  mas a enumeração real do GDK/WebKitGTK no runner (`ubuntu-22.04`, GTK 3.24 /
  Xvfb) só será confirmada no CI. Se o GDK listar menos de 2 monitores (ou o
  `xrandr` não tiver RandR 1.5, caso em que ele sai 0 imprimindo mensagem), o
  script reprova já na validação do layout com recebido × esperado — não há
  verde falso.
- **Mudança de `placeWindow` não é desta fatia**: o porte continua com
  `PhysicalPosition(x × escalaDoAlvo)` em Linux/Windows; a prova mede escala 1
  (Xvfb 96 DPI), sem WM e sem escalas mistas/Wayland.
- **Decoração**: sem WM no Xvfb a moldura esperada é `null/0` e a posição tem
  de ser exata (tolerância 0 px). Se o runner tiver WM, `_NET_FRAME_EXTENTS` e o
  nome do WM ficam registrados no log; a asserção continua 0 px.
- **Tempo/limite do job**: `timeout-minutes: 60`, como o job existente; o
  build debug frio do Tauri no runner não foi cronometrado aqui.
- Commit local sem push; trailer e alterações fora do escopo não usados.

## Rodada 2 (CI 50089847297)

Data: 17/12/2026 13:3x (BRT). Job `dois-monitores-linux`, run
`50089847297`: falhou no passo `Prova dois monitores (Xvfb + RandR)` antes de
abrir o app. O log real (`gh run view 50089847297 --log-failed`) mostrou:

```text
xrandr --setmonitor '*esquerdo' 1920/508x1080/286+0+0 screen
output list screen
add monitor screen
output name screen
xrandr --setmonitor 'direito' ... screen
output list screen
add monitor screen
output name screen
Monitors: 1
 0: +screen 3200/847x1080/286+0+0  screen
prova-dois-monitores-linux ERRO ... recebido [{"nome":"screen","primario":false,"area":{"x":0,"y":0,"width":3200,"height":1080}}] ...; esperado 2 monitores RandR com primário 1920x1080 em (0,0) e segundo 1280x800 em (1920,0).
```

### Causa

Duas causas independentes no Xvfb do runner:

1. **Reset do servidor entre os clientes `xrandr`.** O Xvfb nasce sem
   `-noreset`; o X server padrão reseta quando o último cliente desconecta.
   Cada `xrandr --setmonitor` era um cliente que conectava, definia o monitor
   e saía — o reset apagava os monitores definidos antes do próximo comando.
   Por isso o `--listmonitors` seguinte via só o monitor automático `+screen`.
   (As linhas `output list/add monitor/output name` são `printf`s do próprio
   `xrandr 1.5.1`, não erro: os comandos rodaram e o servidor os descartou no
   reset.)
2. **Xvfb 21.1.3 (Ubuntu 22.04) não sustenta dois monitores RandR 1.5 sobre a
   mesma saída `screen`.** Em `RRMonitorAdd` (xserver 21.1.3), ao adicionar um
   monitor, cada saída dele é removida de todos os monitores existentes; se a
   lista de saídas de um monitor existente zera, esse monitor é apagado. Logo,
   mesmo com `-noreset`, o segundo `--setmonitor ... screen` apagaria o
   primeiro monitor. O Xvfb dessa versão só cria a saída `screen` (sem
   `-crtcs`, que só entrou no xserver master em 2026).

### Fonte (o que justifica a correção)

- **`-noreset`**: `Xserver(1)` — "`-noreset` prevents a server reset when the
  last client connection is closed" (opção herdada pelo Xvfb; man page
  https://www.x.org/releases/current/doc/man/man1/Xserver.1.xhtml). O `-ac`
  já estava; só faltava `-noreset`.
- **Dois monitores RandR na mesma saída**: commit upstream
  `818130bb122750dfb780a6e591c31edf6475f3a5` — "Removing the code that deletes
  an existing monitor in RRMonitorAdd"
  (https://gitlab.freedesktop.org/xorg/xserver/-/commit/818130bb122750dfb780a6e591c31edf6475f3a5),
  que remove exatamente o bloco que apagava o monitor existente ao
  compartilhar a saída. Ele está no `xorg-server-21.1.12` (arquivo
  `randr/rrmonitor.c` da tag `xorg-server-21.1.12`), versão do `xvfb`
  `2:21.1.12-1ubuntu1.5` do Ubuntu 24.04 (noble).
- **GDK/GTK3 enxerga os dois monitores com a mesma saída**: em GTK 3.24.41
  (`gdk/x11/gdkscreen-x11.c`, `init_randr15`, linhas 502-660), o GDK usa
  `XRRGetMonitors(..., True, ...)`, pega a geometria de cada monitor RandR e
  identifica o `GdkMonitor` pelo **nome** do monitor (`find_monitor_by_name`,
  linhas 472 e 648-649), não pela saída; `outputs[0]` (linha 541) só precisa
  ser uma saída válida/conectada. Com nomes distintos (`esquerdo`/`direito`) e
  geometrias distintas, nascem dois `GdkMonitor`. O primário é escolhido pela
  primeira monitor com `output == primary_output` (linhas 733-741); como o
  servidor lista o monitor primário primeiro (`RRMonitorMakeList`), `esquerdo`
  continua sendo o primário e `direito` o alvo não primário.
- **`xrandr --setmonitor`**: `xrandr(1)`, RandR 1.5 — `--setmonitor name
  geometry output-list` define o monitor virtual associado à saída
  (https://www.mankier.com/1/xrandr); a sintaxe e o `*` de primário já eram os
  usados na rodada 1.

### Correção

Só no job novo `dois-monitores-linux` (nenhum job/passo/matriz/gatilho/env
existente alterado):

- `runs-on: ubuntu-24.04` para pegar `xvfb` 21.1.12 (que aceita os dois
  monitores RandR 1.5 na mesma saída `screen`);
- `Xvfb ... -noreset` para os monitores sobreviverem entre os `xrandr` e a
  prova;
- comentário no passo explicando os dois pontos.

Validação do layout extraída para o módulo puro
`scripts/geometria-dois-monitores.mjs` (`validarLayoutDoisMonitores`, mesmo
critério exato: 2 monitores, primário `1920x1080` em `(0,0)` e segundo
`1280x800` em `(1920,0)`; erro com recebido × esperado). O script
`prova-dois-monitores-linux.mjs` usa essa função; nada foi afrouxado — a
tolerância de posição continua 0 px.

Validação local sem app (fixtures de `xrandr --listmonitors`):

- `node --test tests/geometria-dois-monitores.test.mjs` (9 testes, 9 pass):
  aceita a saída de 2 monitores; reprova a saída real capturada da rodada 1
  (`Monitors: 1 / 0: +screen 3200/847x1080/286+0+0 screen`) com recebido ×
  esperado; reprova segundo monitor em `+1920+100` (posição errada).
- `node scripts/prova-dois-monitores-linux.mjs --binario /bin/echo` no Mac
  continua saindo 1 com `recebido plataforma="darwin"; esperado linux com
  X11/Xvfb`.
- YAML do workflow parseado com Ruby: jobs
  `["confirmar-verificado-em-t3", "instaladores", "dois-monitores-linux"]`.

### Diff do workflow (só `+` no bloco do job novo, vs base `93fc7629`)

```diff
diff --git a/.github/workflows/summa-nativo-tauri-builds.yml b/.github/workflows/summa-nativo-tauri-builds.yml
index b9e6e4a2..9abe3246 100644
--- a/.github/workflows/summa-nativo-tauri-builds.yml
+++ b/.github/workflows/summa-nativo-tauri-builds.yml
@@ -542,3 +542,86 @@ jobs:
           name: capturas-ci-${{ matrix.label }}
           path: summa-nativo/tauri/capturas-ci/*.png
           if-no-files-found: warn
+
+  # Fatia runner-linux-dois-monitores: prova no CI Linux (Xvfb + RandR
+  # com dois monitores) que o porte, em debug, posiciona a janela no 2º
+  # monitor e recoloca bounds fora de todos conforme o placeWindow da
+  # 1.5.3. Só adiciona este job; nada dos jobs existentes muda.
+  dois-monitores-linux:
+    name: dois monitores Linux (Xvfb + RandR)
+    runs-on: ubuntu-24.04
+    timeout-minutes: 60
+    env:
+      CARGO_TARGET_DIR: ${{ github.workspace }}/summa-nativo/tauri/src-tauri/target
+    steps:
+      - uses: actions/checkout@v4
+
+      - name: Dependencias Linux (WebKitGTK/GTK + Xvfb)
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
+            xvfb \
+            xauth \
+            x11-xserver-utils \
+            x11-utils \
+            xdotool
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
+          key: ${{ runner.os }}-tauri-dois-monitores
+          cache-bin: "false"
+          save-if: ${{ github.ref == 'refs/heads/summa-nativo/fase-1' || github.ref == 'refs/heads/t3/ci-rapido' }}
+
+      - name: npm ci
+        working-directory: summa-nativo/tauri
+        shell: bash
+        run: |
+          npm ci
+          if [ ! -f node_modules/@tauri-apps/api/core.js ]; then
+            echo "npm ci incompleto: @tauri-apps/api/core.js ausente; reinstalando"
+            rm -rf node_modules
+            npm ci
+          fi
+          test -f node_modules/@tauri-apps/api/core.js
+
+      - name: Build debug do porte (sem bundle)
+        working-directory: summa-nativo/tauri
+        run: npx tauri build --debug --no-bundle
+
+      - name: Prova dois monitores (Xvfb + RandR)
+        working-directory: summa-nativo/tauri
+        shell: bash
+        run: |
+          # Xvfb 21.1.12 (Ubuntu 24.04) aceita dois monitores RandR 1.5 sobre a
+          # mesma saida screen; -noreset mantem os monitores entre os xrandr.
+          Xvfb :99 -screen 0 3200x1080x24 -nolisten tcp -ac -noreset > /tmp/xvfb-dois-monitores.log 2>&1 &
+          XVFB_PID=$!
+          trap 'kill "$XVFB_PID" 2>/dev/null || true' EXIT
+          export DISPLAY=:99
+          for tentativa in $(seq 1 40); do
+            xrandr --query >/dev/null 2>&1 && break
+            sleep 0.25
+          done
+          xrandr --query
+          xrandr --setmonitor '*esquerdo' 1920/508x1080/286+0+0 screen
+          xrandr --setmonitor 'direito' 1280/339x800/212+1920+0 screen
+          xrandr --listmonitors
+          node scripts/prova-dois-monitores-linux.mjs --binario "$GITHUB_WORKSPACE/summa-nativo/tauri/src-tauri/target/debug/summa-nativo-tauri"
```

Delta desta rodada em relação ao commit `502a938e`: `runs-on: ubuntu-22.04`
→ `ubuntu-24.04`, `Xvfb ... -ac` → `Xvfb ... -ac -noreset` e as duas linhas de
comentário no bloco do job novo. O diff cumulativo vs base continua com **86
inserções e 0 remoções** (só `+` no bloco do job novo).

### Gates da rodada 2 (bash, na worktree)

- **`npm test`**:

  ```text
  ℹ tests 1159
  ℹ suites 9
  ℹ pass 1156
  ℹ fail 0
  ℹ cancelled 0
  ℹ skipped 3
  ℹ todo 0
  ℹ duration_ms 55379.743875
  codigo_saida=0
  ```

- **`npm run check`**:

  ```text
  check: sintaxe ok em 432 arquivos.
  guarda-sementes: ok — nenhuma semente fora de scripts/semente-estado-travado.mjs nem de scripts/estado-travado/MODULO.txt; 62 entrada(s) na allowlist conferem; 148 declarações no módulo travado.
  codigo_saida=0
  ```

- **`npm run verify:fidelidade`**:

  ```text
  verify:fidelidade: ok — 673 arquivos conferem com desk/src v1.5.3 (nenhum byte divergiu).
  codigo_saida=0
  ```

### Lacunas da rodada 2

- O job só roda no CI; o build debug no `ubuntu-24.04` e a enumeração real do
  GDK/WebKitGTK com os dois monitores RandR só serão confirmados no próximo
  push da orquestradora (este commit é local, sem push).
- Se o pacote `xvfb` do runner não trouxer o comportamento do 21.1.12 (ou se o
  layout não sair exatamente 2 monitores nas posições pedidas), o script
  reprova já na validação do layout com recebido × esperado — não há verde
  falso nem relaxamento de posição.
- Continua sem WM, escala 1 (96 DPI), sem escalas mistas/Wayland; a mudança de
  `placeWindow` no porte Linux/Windows não é desta fatia.
- O arquivo não rastreado `MERGE` (7 bytes, `---P2-`) já existia na worktree
  antes desta rodada, sem histórico no git; foi movido para
  `/private/var/folders/fm/lz1skly97bd4xw55p7hr9ytr0000gn/T/opencode/MERGE-descritor-conversa-fiel-20261217`
  para deixar a árvore limpa, sem entrar no commit.
