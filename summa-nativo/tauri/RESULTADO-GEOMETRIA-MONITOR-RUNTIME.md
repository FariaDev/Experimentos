# RESULTADO — geometria-monitor-runtime: reação em runtime a remoção/escala de monitor

Data 2026-12-19. Worktree `/Volumes/Hd 1tb/summa-slices/geometria-monitor-runtime`, branch `t3/geometria-monitor-runtime`, base `549851c1`.
Commit de código `cb58d0304f46accc0fea75cc04533c15dd80c9af`; o commit deste relatório é o `headSha` do push
(run/CI dos 3 SOs conferido no `headSha` no retorno ao Duet).
Sem abrir app/captura, sem dados reais, sem subagentes, sem crate/dependência nova; `casca-real/src`, `DEVIN.md`,
`PARIDADE.md`, `ESTADO.md`, allowlist, guarda, critérios e workflow intocados.
Prosa curta (≤120 linhas); o diff exigido vai colado no §5.

## 1. Fiel × porte (file:line)

| Comportamento | Fiel 1.5.3 | Porte agora |
|---|---|---|
| Escuta dos eventos | `window-display-host.cjs:45-66` (`display-removed`/`display-metrics-changed`, ligação `:61-64`); `mini-mode-host.cjs:210-216` (`:227-228`); `sidechat-window-host.cjs:220-234` (`:232-233`); `main.cjs:182` liga `keepWindowOnDisplays` com `skip:()=>miniMode?.isOn()===true` | `monitores.rs:213-326` `instalar` por SO; `lib.rs:62` `mod monitores`; `lib.rs:2378-2380` instala no setup junto de `colocar_janela` (só com casca real ligada) |
| Principal: resgate | `window-display-host.cjs:46-59`: `skip` e destruída → nada; sem bounds → nada; `rescueBounds` (`:34-37`: visível em alguma tela fica; fora de todas `placeWindow([primary],…)`); `setBounds`; log `:53` `janela fora da tela; voltou para a primária (W×H)` | `geometria.rs:561-576` `resgatar_normal_runtime` (skip mini, `titulo_visivel`, `colocar` `:51`); `monitores.rs:34-62` despacho; `:75-80` linha fiel; `:192-195` grava área `janela` nível `info` via `desklog` |
| Mini: resgate | `mini-mode-host.cjs:210-216`: só com `on`/viva; `asBounds(getBounds)`; `primary()?.workArea`; se `bounds &&` visível em alguma tela fica; senão `cornerBounds(area)` (`:34-43`: 360×480, margem 16) | `geometria.rs:581-595` `resgatar_mini_runtime` (`canto_do_mini` `:465`); `monitores.rs:36-53`: com mini no principal só o mini roda e sem log |
| Lateral: resgate | `sidechat-window-host.cjs:220-234`: sem primária nada; por filha viva: `asBounds`; se `sidechatTitleVisible` (`:86-92`: topo na área, ≥120 px/min(largura)) em alguma tela fica; senão `setBounds(constrainSidechatBounds(bounds, primary.workArea))` (`:56-70`); sem log | `geometria.rs:551-555` `titulo_lateral_visivel`; `:601-618` `resgatar_lateral_runtime` (`limitar_lateral` `:357`); `monitores.rs:54-61` resgata a janela `mesa-sidechat` |
| Aplicar bounds | `win.setBounds` lógico (DIP) | `monitores.rs:130-158` `aplicar_limites_do_resgate`: lógico no macOS (desconta faixa opaca `delta_da_moldura`); físico pela escala da primária em Win/Linux (`posicao_para_aplicar`); lateral desconta externa−interna |
| Escuta por SO (sem crate nova) | Electron `screen` emite os dois eventos nos 3 SOs | macOS `monitores.rs:230-252`: `NSApplicationDidChangeScreenParametersNotification` (`objc2-app-kit`+`objc2-foundation`+`block2` já no Cargo.lock, mesmo padrão de `lib.rs:827-905`); Windows `:259-310`: subclasse da WndProc da principal (`SetWindowLongPtrW`/`CallWindowProcW`, janela `windows` 0.62 já no Cargo.toml) para `WM_DISPLAYCHANGE` e `WM_SETTINGCHANGE`/`SPI_SETWORKAREA`; Linux `:318-326`: `gdk::Display::connect_monitor_added/removed` + `Screen::connect_monitors_changed` (`gtk` 0.19 já é dep do SO e reexporta `gdk`) |

Porte antes: `geometria.rs:538-546` `resgatar_normais` só era chamado ao sair do mini (`janela.rs:751-806`); `on_window_event` (`lib.rs:2212-2324`) sem braço de monitor. Reuso sem refatorar: `colocar`, `titulo_visivel`, `canto_do_mini`, `limitar_lateral`, `posicao_para_aplicar`; `janela.rs:535` só ficou `pub(crate)` para o reconciliador.

## 2. Prova vermelho → verde (real)

Comando (trava `comum/pesado.sh`, alvo compartilhado): `cd summa-nativo/tauri/src-tauri && CARGO_TARGET_DIR=/Volumes/Hd 1tb/summa-slices/orq5/target-agentes ../../comum/pesado.sh cargo test --lib --offline`.

- **Vermelho** (funções puras como stub `None`/`false`, testes novos já presentes): `test result: FAILED. 550 passed; 6 failed; 1 ignored; 0 measured; 0 filtered out` — falham `geometria::testes_multimonitor_virtual::resgate_normal_em_runtime_volta_a_primaria_so_quando_a_barra_some` (`geometria_multimonitor_testes.rs:207`: left `None`, right `Some(Limites { x: 20.0, y: 20.0, width: 1500.0, height: 900.0 })`), `resgate_do_mini_em_runtime_vai_ao_canto_da_primaria_quando_a_tela_some` (`:247`: left `None`, right `Some({1544,544,360,480})`), `resgate_da_lateral_em_runtime_usa_a_folga_de_120px_da_primaria` (`:262`), `monitores::testes::remocao_do_monitor_resgata_principal_e_lateral_para_a_primaria` (`monitores.rs:410`), `mudanca_de_escala_e_metricas_recolhe_pela_area_nova` (`:431`), `mini_ligado_resgata_o_mini_para_o_canto_e_nao_a_mesa` (`:459`).
- **Verde** (implementação real): `test result: ok. 556 passed; 0 failed; 1 ignored; 0 measured; 0 filtered out; finished in 3.04s`; nenhum aviso novo (removido o `unsafe` redundante do bloco macOS).
- Cobertura nova: puros (`geometria_multimonitor_testes.rs:197` remoção do monitor externo/retorno à primária/área encolhida/DPI 1280×832/skip mini/sem primária; `:236` mini ao canto/sem mexer/se já visível; `:258` `titulo_lateral_visivel` ±120 px + resgate lateral/área encolhida) e costura de evento (`monitores.rs:401` remoção do monitor resgata principal+lateral e não mexe com externo ligado; `:425` mudança de escala/métricas; `:446` visível não mexe; `:457` mini ligado vai ao canto e não usa 900×650; `:471` mini já no canto/lateral ausente; `:481` linha de log fiel; `:493` varredura das 3 costuras de SO e do `monitores::instalar(` em `lib.rs`).

## 3. Gates

- `git diff --check`: limpo (exit 0, sem saída).
- `npm run check`: `sintaxe ok em 680 arquivos`; `guarda-sementes: ok — ... 57 entrada(s) na allowlist conferem; 196 declarações no módulo travado`.
- `npm test`: `tests 2023 / pass 2020 / fail 0 / cancelled 0 / skipped 3 / todo 0` (`duration_ms 82518`).
- `npm run verify:fidelidade`: `ok — 673 arquivos conferem com desk/src v1.5.3 (nenhum byte divergiu)`.
- `npm run test:tear`: `PASS test lateral-entrega — 200/200 passed, 0 failed (2400 steps)`.
- `cargo test --lib --offline` via `../comum/pesado.sh`: `556 passed; 0 failed; 1 ignored` (final, sem avisos novos).
- Sem app/captura/Mac suite; sem `casca.html`/`node_modules` alterados.

## 4. Lacunas e limites

1. **Windows**: compila/roda no CI dos 3 SOs (alvo local `x86_64-pc-windows-msvc` instalado, mas crates offline do alvo ausentes aqui); APIs conferidas nas docs oficiais do `windows` 0.62.2 (`SetWindowLongPtrW`, `CallWindowProcW`, `WM_DISPLAYCHANGE`, `WM_SETTINGCHANGE`, `SPI_SETWORKAREA`). Prova GUI física (2 monitores/DPI 100+150%) segue no roteiro manual `DEVIN §8`.
2. **Linux**: alvo não instalado localmente; sinais GDK 3.22 (`Display::monitor-added/removed`) e `Screen::monitors-changed` (o doc do GDK3 diz só X11/OS X; Wayland/DPI por monitor sem prova GUI); `dois-monitores-linux` continua cobrindo só o boot.
3. **macOS**: `NSApplicationDidChangeScreenParametersNotification` não distingue `display-removed` de `display-metrics-changed`; a fiel chama o mesmo `reconcile` nos dois (`window-display-host.cjs:46-59`), então a reação combinada é fiel. Nenhuma notificação real de tela foi disparada aqui (pedido proíbe abrir app).
4. **Escala mista**: os 3 resgates têm a primária como alvo; aplicação usa lógica no macOS e escala do monitor primário em Win/Linux (física); a criação/saída do mini e a lateral seguem o código existente. Desvio possível em DPI mista física continua sem prova de campo (mesma lacuna de `RESULTADO-JANELA-MULTIMONITOR-VIRTUAL`).
5. **Lateral com mini**: na fiel o mini é só da principal (`mini-mode-host` não envolve o filho lateral); o reconciliador aplica `rescueChildren` à lateral mesmo que o estado hipotético `mini` exista para ela no porte (inalcançável pelo shim).
6. **Erro de `setBounds`**: a fiel loga `ao conferir a tela da janela: …` se `setBounds` lança; o porte chama `set_size`/`set_position` e ignora erro sem linha nova (só `diag!` não usado); caso raro e sem dado.
7. **Hotplug físico/CI novo**: sem prova em hardware real nem novo job; sem dados reais. Sem merge (aguarda OK do Duet; ≤3 fatias de app por merge).

## 5. Diff do app (sem casca.html)

```diff
diff --git a/summa-nativo/tauri/src-tauri/src/geometria.rs b/summa-nativo/tauri/src-tauri/src/geometria.rs
index 15dd3442..0df295e2 100644
--- a/summa-nativo/tauri/src-tauri/src/geometria.rs
+++ b/summa-nativo/tauri/src-tauri/src/geometria.rs
@@ -545,6 +545,78 @@ pub fn resgatar_normais(bounds: Limites, areas: &[AreaUtil], primaria: Option<Ar
     }
 }
 
+/// A barra de título do chat lateral visível na área (o `sidechatTitleVisible`
+/// fiel de `desk/sidechat-window-host.cjs:86-92`): o topo dentro da área útil e
+/// ao menos 120 px (ou a largura da janela/área, se menor) na horizontal.
+pub fn titulo_lateral_visivel(bounds: Limites, area: AreaUtil) -> bool {
+    let visivel_largura = 120.0f64.min(area.width).min(bounds.width);
+    let horizontal = (bounds.x + bounds.width).min(area.x + area.width) - bounds.x.max(area.x);
+    bounds.y >= area.y && bounds.y < area.y + area.height && horizontal >= visivel_largura
+}
+
+/// Reação da janela principal ao evento de monitor (o `keepWindowOnDisplays`
+/// fiel, `desk/window-display-host.cjs:45-66`, com o `skip` de
+/// `desk/main.cjs:182`): com o mini ligado não mexe; bounds fora de toda tela
+/// voltam à primária pelo `colocar`; visível em alguma tela fica.
+pub fn resgatar_normal_runtime(
+    mini_ligado: bool,
+    bounds: Option<Limites>,
+    areas: &[AreaUtil],
+    primaria: Option<AreaUtil>,
+) -> Option<Limites> {
+    if mini_ligado {
+        return None;
+    }
+    let bounds = bounds?;
+    let area = primaria?;
+    if areas.iter().any(|a| titulo_visivel(bounds, *a)) {
+        return None;
+    }
+    Some(colocar(&[area], Some(bounds)))
+}
+
+/// Reação do modo mini ao evento de monitor (`desk/mini-mode-host.cjs:210-216`):
+/// só com o mini ligado; se a barra sumiu de toda tela, volta ao canto da
+/// primária (o `cornerBounds`, 360×480 com margem 16).
+pub fn resgatar_mini_runtime(
+    mini_ligado: bool,
+    bounds: Option<Limites>,
+    areas: &[AreaUtil],
+    primaria: Option<AreaUtil>,
+) -> Option<Limites> {
+    if !mini_ligado {
+        return None;
+    }
+    let area = primaria?;
+    if bounds.is_some_and(|b| areas.iter().any(|a| titulo_visivel(b, *a))) {
+        return None;
+    }
+    Some(canto_do_mini(area))
+}
+
+/// Reação do chat lateral solto (`desk/sidechat-window-host.cjs:220-234`):
+/// sem primária não há resgate; bounds ausente ou com a barra visível em
+/// alguma tela fica; fora de todas, limita à primária com a folga de 120 px
+/// do `constrainSidechatBounds`.
+pub fn resgatar_lateral_runtime(
+    bounds: Option<Limites>,
+    areas: &[AreaUtil],
+    primaria: Option<AreaUtil>,
+) -> Option<Limites> {
+    let area = primaria?;
+    let bounds = bounds?;
+    if areas.iter().any(|a| titulo_lateral_visivel(bounds, *a)) {
+        return None;
+    }
+    let colocada = limitar_lateral(bounds, area);
+    Some(Limites {
+        x: colocada.x?,
+        y: colocada.y?,
+        width: colocada.width,
+        height: colocada.height,
+    })
+}
+
 /// Os campos mini de um texto de estado (`miniBounds`/`miniAlwaysOnTop`,
 /// as chaves que o `saveState` do host fiel gravava no `desk.json`):
 /// bounds no formato do `asBounds` fiel e o booleano só quando presente.
diff --git a/summa-nativo/tauri/src-tauri/src/geometria_multimonitor_testes.rs b/summa-nativo/tauri/src-tauri/src/geometria_multimonitor_testes.rs
index 79fd76fe..a5e22831 100644
--- a/summa-nativo/tauri/src-tauri/src/geometria_multimonitor_testes.rs
+++ b/summa-nativo/tauri/src-tauri/src/geometria_multimonitor_testes.rs
@@ -191,3 +191,96 @@ fn resgate_em_runtime_so_age_quando_a_barra_some_de_toda_tela() {
     assert_eq!(resgatar_normais(no_externo, &areas, None), no_externo);
     assert_eq!(resgatar_normais(lim(9000.0, 9000.0, 900.0, 650.0), &areas, None), lim(9000.0, 9000.0, 900.0, 650.0));
 }
+
+
+#[test]
+fn resgate_normal_em_runtime_volta_a_primaria_so_quando_a_barra_some() {
+    let interna = interna(true).area;
+    let externa = externa(false).area;
+    let no_externo = lim(-1900.0, -272.0, 1500.0, 900.0);
+    // Visível no externo: display-metrics-changed não arrasta a janela.
+    assert_eq!(
+        resgatar_normal_runtime(false, Some(no_externo), &[interna, externa], Some(interna)),
+        None
+    );
+    // display-removed com a janela no externo: cai no fallback da primária.
+    assert_eq!(
+        resgatar_normal_runtime(false, Some(no_externo), &[interna], Some(interna)),
+        Some(lim(20.0, 20.0, 1500.0, 900.0))
+    );
+    // Área útil encolhida: o tamanho adapta à área nova (teste fiel de metrics-changed).
+    let encolhida = AreaUtil { x: 0.0, y: 0.0, width: 1600.0, height: 900.0 };
+    assert_eq!(
+        resgatar_normal_runtime(false, Some(lim(1500.0, 0.0, 1000.0, 900.0)), &[encolhida], Some(encolhida)),
+        Some(lim(20.0, 20.0, 1000.0, 860.0))
+    );
+    // Mudança de escala/DPI: a mesma tela física vira 1280×832 lógicos e a janela fica sem metade da barra.
+    let dpi_reduzido = AreaUtil { x: 0.0, y: 0.0, width: 1280.0, height: 832.0 };
+    assert_eq!(
+        resgatar_normal_runtime(false, Some(lim(900.0, 100.0, 900.0, 650.0)), &[dpi_reduzido], Some(dpi_reduzido)),
+        Some(lim(20.0, 20.0, 900.0, 650.0))
+    );
+    // Visível: não mexe; com o mini ligado o resgate normal pula (quem cuida é o mini).
+    let visivel = lim(120.0, 80.0, 1600.0, 1020.0);
+    assert_eq!(resgatar_normal_runtime(false, Some(visivel), &[interna], Some(interna)), None);
+    assert_eq!(
+        resgatar_normal_runtime(true, Some(lim(9000.0, 9000.0, 360.0, 480.0)), &[interna], Some(interna)),
+        None
+    );
+    // Sem bounds ou sem primária: nada a fazer.
+    assert_eq!(resgatar_normal_runtime(false, None, &[interna], Some(interna)), None);
+    assert_eq!(resgatar_normal_runtime(false, Some(no_externo), &[interna], None), None);
+}
+
+#[test]
+fn resgate_do_mini_em_runtime_vai_ao_canto_da_primaria_quando_a_tela_some() {
+    let primaria = AreaUtil { x: 0.0, y: 0.0, width: 1920.0, height: 1040.0 };
+    let externa = AreaUtil { x: 1920.0, y: 0.0, width: 1280.0, height: 900.0 };
+    let no_externo = lim(2800.0, 400.0, 360.0, 480.0);
+    let canto = lim(1544.0, 544.0, 360.0, 480.0);
+    // Mini visível no externo: display-metrics-changed não mexe.
+    assert_eq!(
+        resgatar_mini_runtime(true, Some(no_externo), &[primaria, externa], Some(primaria)),
+        None
+    );
+    // Monitor desconectado com o mini aberto: volta ao canto da primária (cornerBounds fiel).
+    assert_eq!(resgatar_mini_runtime(true, Some(no_externo), &[primaria], Some(primaria)), Some(canto));
+    // Já no canto da primária: nada a resgatar.
+    assert_eq!(resgatar_mini_runtime(true, Some(canto), &[primaria], Some(primaria)), None);
+    // Sem bounds legíveis mas com primária: o canto vale igual (o `(bounds && ...)` fiel).
+    assert_eq!(resgatar_mini_runtime(true, None, &[primaria], Some(primaria)), Some(canto));
+    // Mini desligado ou sem primária: o host não age.
+    assert_eq!(resgatar_mini_runtime(false, Some(no_externo), &[primaria], Some(primaria)), None);
+    assert_eq!(resgatar_mini_runtime(true, Some(no_externo), &[primaria], None), None);
+}
+
+#[test]
+fn resgate_da_lateral_em_runtime_usa_a_folga_de_120px_da_primaria() {
+    let interna = AreaUtil { x: 0.0, y: 0.0, width: 2560.0, height: 1664.0 };
+    let externa = AreaUtil { x: -1920.0, y: -292.0, width: 1920.0, height: 1080.0 };
+    // O `sidechatTitleVisible` fiel: topo dentro da área e 120 px (ou o menor) à vista.
+    assert!(titulo_lateral_visivel(lim(-1900.0, 100.0, 400.0, 800.0), externa));
+    assert!(!titulo_lateral_visivel(lim(-1900.0, 100.0, 400.0, 800.0), interna));
+    let na_borda = AreaUtil { x: 0.0, y: 0.0, width: 1000.0, height: 800.0 };
+    assert!(titulo_lateral_visivel(lim(880.0, 10.0, 400.0, 600.0), na_borda), "120 px à vista contam");
+    assert!(!titulo_lateral_visivel(lim(881.0, 10.0, 400.0, 600.0), na_borda), "119 px não contam");
+    assert!(!titulo_lateral_visivel(lim(100.0, -1.0, 400.0, 600.0), na_borda), "topo acima da área não conta");
+    // Lateral visível no externo: display-removed ainda não mexe (o externo está lá).
+    let da_lateral = lim(-1900.0, 100.0, 400.0, 800.0);
+    assert_eq!(resgatar_lateral_runtime(Some(da_lateral), &[interna, externa], Some(interna)), None);
+    // O externo sumiu: a filha volta com 120 px à vista na primária (o constrainSidechatBounds fiel).
+    assert_eq!(
+        resgatar_lateral_runtime(Some(da_lateral), &[interna], Some(interna)),
+        Some(lim(-280.0, 100.0, 400.0, 800.0))
+    );
+    // Área útil encolhida (escala/DPI): a filha na borda desliza para manter os 120 px.
+    let encolhida = AreaUtil { x: 0.0, y: 0.0, width: 1600.0, height: 900.0 };
+    assert_eq!(
+        resgatar_lateral_runtime(Some(lim(1500.0, 50.0, 400.0, 800.0)), &[encolhida], Some(encolhida)),
+        Some(lim(1480.0, 50.0, 400.0, 800.0))
+    );
+    // Na tela e sem bounds ou sem primária: nada a fazer.
+    assert_eq!(resgatar_lateral_runtime(Some(lim(120.0, 80.0, 400.0, 800.0)), &[interna], Some(interna)), None);
+    assert_eq!(resgatar_lateral_runtime(None, &[interna], Some(interna)), None);
+    assert_eq!(resgatar_lateral_runtime(Some(da_lateral), &[interna], None), None);
+}
diff --git a/summa-nativo/tauri/src-tauri/src/janela.rs b/summa-nativo/tauri/src-tauri/src/janela.rs
index 68fc1886..e991355c 100644
--- a/summa-nativo/tauri/src-tauri/src/janela.rs
+++ b/summa-nativo/tauri/src-tauri/src/janela.rs
@@ -530,8 +530,9 @@ fn minimo_padrao(rotulo: &str) -> (f64, f64) {
     }
 }
 
-/// Áreas úteis e primária agora (as entradas do `resolver_mini` fiel).
-fn areas_e_primaria(app: &AppHandle) -> (Vec<geometria::AreaUtil>, Option<geometria::AreaUtil>) {
+/// Áreas úteis e primária agora (as entradas do `resolver_mini` fiel e do
+/// reconciliador de eventos de monitor em runtime).
+pub(crate) fn areas_e_primaria(app: &AppHandle) -> (Vec<geometria::AreaUtil>, Option<geometria::AreaUtil>) {
     let areas: Vec<geometria::AreaUtil> = app
         .available_monitors()
         .map(|monitores| monitores.iter().map(crate::area_util).collect())
diff --git a/summa-nativo/tauri/src-tauri/src/lib.rs b/summa-nativo/tauri/src-tauri/src/lib.rs
index b8b4f652..42dd63fd 100644
--- a/summa-nativo/tauri/src-tauri/src/lib.rs
+++ b/summa-nativo/tauri/src-tauri/src/lib.rs
@@ -59,6 +59,7 @@ mod midia_registro;
 mod migracao;
 mod migracao_coleta;
 mod migracao_reescrita;
+mod monitores;
 mod notificacao;
 mod notificacao_linux;
 mod processo;
@@ -2374,6 +2375,9 @@ pub fn run() {
                     }
                 }
                 colocar_janela(app.handle(), &dir_casca());
+                // Reação em runtime a remoção/mudança de monitor/escala (fiel
+                // `display-removed`/`display-metrics-changed` dos três hosts).
+                monitores::instalar(app.handle().clone());
                     let inicial = menu::PedidoMenu {
                         mapa: Default::default(),
                         rotulos: menu::rotulos_do_idioma(idioma_resolvido_do_processo()),
diff --git a/summa-nativo/tauri/src-tauri/src/monitores.rs b/summa-nativo/tauri/src-tauri/src/monitores.rs
new file mode 100644
index 00000000..2aa8fb4a
--- /dev/null
+++ b/summa-nativo/tauri/src-tauri/src/monitores.rs
@@ -0,0 +1,508 @@
+//! Reação em runtime aos eventos de monitor do SO (remoção de tela, troca de
+//! escala/DPI e de área útil): porte fiel de `desk/window-display-host.cjs:45-66`
+//! (janela principal), `desk/mini-mode-host.cjs:210-216` (modo mini) e
+//! `desk/sidechat-window-host.cjs:220-234` (chat lateral solto) da 1.5.3. A
+//! geometria pura mora em `geometria.rs`; aqui ficam a costura de evento (na
+//! fiel os três hosts escutam os mesmos `display-removed` e
+//! `display-metrics-changed`) e o adaptador para as janelas do Tauri.
+
+use crate::geometria::{self, AreaUtil, Limites};
+use crate::janela::{EstadoMini, ROTULO_LATERAL, ROTULO_PRINCIPAL};
+use tauri::{AppHandle, Manager};
+
+/// O que o reconciliador precisa do sistema (telas e janelas): o mesmo
+/// contrato dos fakes de `desk/tests/window-display-host.test.mjs` e
+/// `fake-main-window.mjs`, exercitado pelo teste de costura sem abrir janela.
+pub trait SuperficieMonitor {
+    /// Áreas úteis agora e a primária (o `getAllDisplays`/`getPrimaryDisplay`).
+    fn areas(&self) -> (Vec<AreaUtil>, Option<AreaUtil>);
+    /// A janela com este rótulo está viva (o `isDestroyed()` fiel).
+    fn viva(&self, rotulo: &str) -> bool;
+    /// O mini está ligado nesta janela (o `miniMode.isOn()` do `skip` fiel).
+    fn mini_ligado(&self, rotulo: &str) -> bool;
+    /// Os limites lógicos atuais da janela (o `getBounds()`; `None` = ilegível).
+    fn limites(&self, rotulo: &str) -> Option<Limites>;
+    /// Aplica os limites (o `setBounds` fiel).
+    fn aplicar(&mut self, rotulo: &str, limites: Limites);
+    /// A linha do log fiel da janela principal resgatada
+    /// (`window-display-host.cjs:53`).
+    fn registrar_resgate_normal(&mut self, limites: Limites);
+}
+
+/// Reage a um evento de tela (`display-removed`/`display-metrics-changed`)
+/// como os três hosts da 1.5.3. Devolve `true` quando alguma janela se mexeu.
+pub fn reconciliar_evento<S: SuperficieMonitor + ?Sized>(superficie: &mut S) -> bool {
+    let (areas, primaria) = superficie.areas();
+    let mut mexeu = false;
+    if superficie.viva(ROTULO_PRINCIPAL) {
+        let mini = superficie.mini_ligado(ROTULO_PRINCIPAL);
+        let atuais = superficie.limites(ROTULO_PRINCIPAL);
+        let novos = if mini {
+            geometria::resgatar_mini_runtime(true, atuais, &areas, primaria)
+        } else {
+            geometria::resgatar_normal_runtime(false, atuais, &areas, primaria)
+        };
+        if let Some(limites) = novos {
+            superficie.aplicar(ROTULO_PRINCIPAL, limites);
+            if !mini {
+                superficie.registrar_resgate_normal(limites);
+            }
+            mexeu = true;
+        }
+    }
+    if superficie.viva(ROTULO_LATERAL) {
+        let atuais = superficie.limites(ROTULO_LATERAL);
+        if let Some(limites) = geometria::resgatar_lateral_runtime(atuais, &areas, primaria) {
+            superficie.aplicar(ROTULO_LATERAL, limites);
+            mexeu = true;
+        }
+    }
+    mexeu
+}
+
+/// Um número como o template literal do JS imprime (`1500`, não `1500.0`).
+fn numero_js(valor: f64) -> String {
+    if valor.is_finite() && valor.fract() == 0.0 && valor.abs() < 9_007_199_254_740_992.0 {
+        format!("{}", valor as i64)
+    } else {
+        format!("{valor}")
+    }
+}
+
+/// A linha que o `keepWindowOnDisplays` fiel grava
+/// (`window-display-host.cjs:53`: `janela fora da tela; voltou para a primária
+/// (${placed.width}×${placed.height})`) — área `janela`, nível `info`.
+pub(crate) fn mensagem_resgate_normal(limites: Limites) -> String {
+    format!(
+        "janela fora da tela; voltou para a primária ({}×{})",
+        numero_js(limites.width),
+        numero_js(limites.height)
+    )
+}
+
+struct SuperficieTauri<'a> {
+    app: &'a AppHandle,
+    dir: String,
+}
+
+fn limites_de_moldura(janela: &tauri::WebviewWindow) -> Option<Limites> {
+    let posicao = janela.outer_position().ok()?;
+    let tamanho = janela.outer_size().ok()?;
+    let escala = janela.scale_factor().unwrap_or(1.0);
+    if !escala.is_finite() || escala <= 0.0 || tamanho.width == 0 || tamanho.height == 0 {
+        return None;
+    }
+    Some(Limites {
+        x: posicao.x as f64 / escala,
+        y: posicao.y as f64 / escala,
+        width: tamanho.width as f64 / escala,
+        height: tamanho.height as f64 / escala,
+    })
+}
+
+fn delta_da_moldura_lateral(janela: &tauri::WebviewWindow) -> u32 {
+    let externa = janela.outer_size().map(|t| t.height).unwrap_or(0);
+    let interna = janela.inner_size().map(|t| t.height).unwrap_or(0);
+    externa.saturating_sub(interna)
+}
+
+fn escala_do_alvo(app: &AppHandle, janela: &tauri::WebviewWindow) -> f64 {
+    let da_primaria = app
+        .primary_monitor()
+        .ok()
+        .flatten()
+        .map(|monitor| monitor.scale_factor())
+        .filter(|escala| escala.is_finite() && *escala > 0.0);
+    da_primaria.unwrap_or_else(|| {
+        let da_janela = janela.scale_factor().unwrap_or(1.0);
+        if da_janela.is_finite() && da_janela > 0.0 {
+            da_janela
+        } else {
+            1.0
+        }
+    })
+}
+
+/// Aplica limites de moldura (o `setBounds` fiel) à janela: lógicos no macOS
+/// (com a faixa opaca descontada do conteúdo), físicos pela escala do monitor
+/// alvo nos outros SOs. A lateral com moldura nativa desconta a diferença
+/// externa−interna da própria janela em todas as plataformas.
+fn aplicar_limites_do_resgate(
+    janela: &tauri::WebviewWindow,
+    lateral: bool,
+    limites: Limites,
+    escala_do_alvo: f64,
+) {
+    let delta_fisico = if lateral {
+        delta_da_moldura_lateral(janela)
+    } else {
+        crate::delta_da_moldura(janela)
+    };
+    match geometria::posicao_para_aplicar(std::env::consts::OS, limites.x, limites.y, escala_do_alvo) {
+        geometria::PosicaoJanela::Logica(x, y) => {
+            let escala_janela = janela.scale_factor().unwrap_or(1.0);
+            let delta_logico = if escala_janela.is_finite() && escala_janela > 0.0 {
+                delta_fisico as f64 / escala_janela
+            } else {
+                0.0
+            };
+            let altura = (limites.height - delta_logico).max(1.0);
+            let _ = janela.set_size(tauri::LogicalSize::new(limites.width, altura));
+            let _ = janela.set_position(tauri::LogicalPosition::new(x, y));
+        }
+        geometria::PosicaoJanela::Fisica(x, y) => {
+            let largura = (limites.width * escala_do_alvo) as u32;
+            let altura = ((limites.height * escala_do_alvo) as u32).saturating_sub(delta_fisico);
+            let _ = janela.set_size(tauri::PhysicalSize::new(largura, altura));
+            let _ = janela.set_position(tauri::PhysicalPosition::new(x, y));
+        }
+    }
+}
+
+impl SuperficieMonitor for SuperficieTauri<'_> {
+    fn areas(&self) -> (Vec<AreaUtil>, Option<AreaUtil>) {
+        crate::janela::areas_e_primaria(self.app)
+    }
+
+    fn viva(&self, rotulo: &str) -> bool {
+        self.app.get_webview_window(rotulo).is_some()
+    }
+
+    fn mini_ligado(&self, rotulo: &str) -> bool {
+        self.app
+            .try_state::<std::sync::Arc<EstadoMini>>()
+            .is_some_and(|estado| estado.ligado(rotulo))
+    }
+
+    fn limites(&self, rotulo: &str) -> Option<Limites> {
+        let janela = self.app.get_webview_window(rotulo)?;
+        if rotulo == ROTULO_LATERAL {
+            limites_de_moldura(&janela)
+        } else {
+            crate::limites_logicos_da_janela(&janela.as_ref().window())
+        }
+    }
+
+    fn aplicar(&mut self, rotulo: &str, limites: Limites) {
+        let Some(janela) = self.app.get_webview_window(rotulo) else { return };
+        let escala = escala_do_alvo(self.app, &janela);
+        aplicar_limites_do_resgate(&janela, rotulo == ROTULO_LATERAL, limites, escala);
+    }
+
+    fn registrar_resgate_normal(&mut self, limites: Limites) {
+        let linha = mensagem_resgate_normal(limites);
+        crate::desklog::anexar_entrada(&self.dir, "janela", "info", &linha);
+    }
+}
+
+/// Reconciliador do porte, chamado pela costura de evento de cada SO.
+pub(crate) fn reconciliar_no_evento(app: &AppHandle) {
+    let mut superficie = SuperficieTauri { app, dir: crate::dir_casca() };
+    let _ = reconciliar_evento(&mut superficie);
+}
+
+/// Agenda a reconciliação na thread principal (`run_on_main_thread` executa na
+/// hora quando já está nela, como nos avisos de tela do SO).
+fn agendar_reconciliacao(app: &AppHandle) {
+    let app_evento = app.clone();
+    let _ = app.run_on_main_thread(move || reconciliar_no_evento(&app_evento));
+}
+
+/// Liga a escuta de eventos de tela do SO (equivalente aos eventos `screen`
+/// do Electron: `display-removed` e `display-metrics-changed`).
+pub(crate) fn instalar(app: AppHandle) {
+    #[cfg(target_os = "macos")]
+    instalar_macos(app);
+    #[cfg(target_os = "windows")]
+    instalar_windows(app);
+    #[cfg(target_os = "linux")]
+    instalar_linux(app);
+    #[cfg(not(any(target_os = "macos", target_os = "windows", target_os = "linux")))]
+    let _ = app;
+}
+
+/// macOS: `NSApplicationDidChangeScreenParametersNotification` (AppKit) é a
+/// notificação de mudança de telas — cobre desconexão, resolução, arranjo e
+/// escala (o `display-removed`/`display-metrics-changed` do Electron). Usa só
+/// crates já no Cargo.toml (`objc2-app-kit`, `objc2-foundation`, `block2`),
+/// como o observador de ciclo de estudo em `lib.rs`.
+#[cfg(target_os = "macos")]
+fn instalar_macos(app: AppHandle) {
+    use block2::RcBlock;
+    use objc2_app_kit::NSApplicationDidChangeScreenParametersNotification;
+    use objc2_foundation::{NSNotification, NSNotificationCenter};
+    use std::ptr::NonNull;
+
+    let centro = NSNotificationCenter::defaultCenter();
+    let bloco = RcBlock::new(move |_notificacao: NonNull<NSNotification>| {
+        agendar_reconciliacao(&app);
+    });
+    let observador = unsafe {
+        centro.addObserverForName_object_queue_usingBlock(
+            Some(NSApplicationDidChangeScreenParametersNotification),
+            None,
+            None,
+            &bloco,
+        )
+    };
+    /* O centro mantém o observador vivo enquanto o app roda; descartar o
+       token o removeria (mesma costura do ciclo de estudo). */
+    std::mem::forget(observador);
+}
+
+/// Windows: `WM_DISPLAYCHANGE` (mudança de resolução/arranjo/DPI, enviado a
+/// todas as janelas de topo) e `WM_SETTINGCHANGE` com `SPI_SETWORKAREA`
+/// (área útil, ex.: barra de tarefas) na janela principal, via subclasse da
+/// WndProc que devolve todas as mensagens à WndProc anterior. Sem handler
+/// global nem crate nova: as mensagens chegam na thread do evento do Tauri.
+#[cfg(target_os = "windows")]
+fn instalar_windows(app: AppHandle) {
+    use std::sync::atomic::{AtomicIsize, AtomicPtr, Ordering};
+    use windows::Win32::Foundation::{HWND, LPARAM, LRESULT, WPARAM};
+    use windows::Win32::UI::WindowsAndMessaging::{
+        CallWindowProcW, SetWindowLongPtrW, GWLP_WNDPROC, SPI_SETWORKAREA, WM_DISPLAYCHANGE,
+        WM_SETTINGCHANGE,
+    };
+
+    type Procedimento = unsafe extern "system" fn(HWND, u32, WPARAM, LPARAM) -> LRESULT;
+
+    static ANTERIOR: AtomicIsize = AtomicIsize::new(0);
+    /* Contexto e procedimento ficam vivos enquanto o app roda, como no
+       callback de energia em `lib.rs` (Box vazado pelo processo inteiro). */
+    static APP: AtomicPtr<AppHandle> = AtomicPtr::new(std::ptr::null_mut());
+
+    unsafe extern "system" fn ao_evento_de_tela(
+        hwnd: HWND,
+        msg: u32,
+        wparam: WPARAM,
+        lparam: LPARAM,
+    ) -> LRESULT {
+        if msg == WM_DISPLAYCHANGE
+            || (msg == WM_SETTINGCHANGE && wparam.0 == SPI_SETWORKAREA.0 as usize)
+        {
+            let ponteiro = APP.load(Ordering::SeqCst);
+            if !ponteiro.is_null() {
+                agendar_reconciliacao(unsafe { &*ponteiro });
+            }
+        }
+        let anterior = ANTERIOR.load(Ordering::SeqCst);
+        if anterior == 0 {
+            return LRESULT(0);
+        }
+        let procedimento: Procedimento = unsafe { std::mem::transmute(anterior) };
+        unsafe { CallWindowProcW(Some(procedimento), hwnd, msg, wparam, lparam) }
+    }
+
+    if !APP.load(Ordering::SeqCst).is_null() {
+        return;
+    }
+    let Some(janela) = app.get_webview_window(ROTULO_PRINCIPAL) else { return };
+    let Ok(hwnd) = janela.hwnd() else { return };
+    let procedimento: Procedimento = ao_evento_de_tela;
+    let anterior = unsafe {
+        SetWindowLongPtrW(hwnd, GWLP_WNDPROC, procedimento as *const () as isize)
+    };
+    if anterior == 0 {
+        diag!("[casca-monitor] SetWindowLongPtrW falhou; sem eventos de tela no Windows");
+        return;
+    }
+    ANTERIOR.store(anterior, Ordering::SeqCst);
+    APP.store(Box::into_raw(Box::new(app)), Ordering::SeqCst);
+}
+
+/// Linux: sinais do GDK (`GdkDisplay::monitor-added`/`monitor-removed` desde a
+/// 3.22 e `GdkScreen::monitors-changed`) — o equivalente GTK dos eventos
+/// `display-removed`/`display-metrics-changed` do Electron. O crate `gtk` já é
+/// dependência do SO e reexporta `gdk`; os handlers rodam no laço principal.
+#[cfg(target_os = "linux")]
+fn instalar_linux(app: AppHandle) {
+    use gtk::gdk;
+
+    let Some(display) = gdk::Display::default() else { return };
+    let app_adicionado = app.clone();
+    display.connect_monitor_added(move |_, _| agendar_reconciliacao(&app_adicionado));
+    let app_removido = app.clone();
+    display.connect_monitor_removed(move |_, _| agendar_reconciliacao(&app_removido));
+    let app_metricas = app;
+    let screen = display.default_screen();
+    screen.connect_monitors_changed(move |_| agendar_reconciliacao(&app_metricas));
+}
+
+#[cfg(test)]
+mod testes {
+    use super::*;
+    use std::collections::{HashMap, HashSet};
+
+    fn lim(x: f64, y: f64, w: f64, h: f64) -> Limites {
+        Limites { x, y, width: w, height: h }
+    }
+
+    fn area(x: f64, y: f64, w: f64, h: f64) -> AreaUtil {
+        AreaUtil { x, y, width: w, height: h }
+    }
+
+    struct SuperficieFake {
+        areas: Vec<AreaUtil>,
+        primaria: Option<AreaUtil>,
+        janelas: HashMap<String, Option<Limites>>,
+        mini: HashSet<String>,
+        aplicadas: Vec<(String, Limites)>,
+        resgates_normais: Vec<Limites>,
+    }
+
+    impl SuperficieFake {
+        fn nova(areas: Vec<AreaUtil>, primaria: Option<AreaUtil>) -> Self {
+            Self {
+                areas,
+                primaria,
+                janelas: HashMap::new(),
+                mini: HashSet::new(),
+                aplicadas: Vec::new(),
+                resgates_normais: Vec::new(),
+            }
+        }
+        fn com(mut self, rotulo: &str, limites: Option<Limites>) -> Self {
+            self.janelas.insert(rotulo.to_string(), limites);
+            self
+        }
+        fn com_mini(mut self, rotulo: &str) -> Self {
+            self.mini.insert(rotulo.to_string());
+            self
+        }
+        fn mudar_displays(&mut self, areas: Vec<AreaUtil>, primaria: Option<AreaUtil>) {
+            self.areas = areas;
+            self.primaria = primaria;
+        }
+    }
+
+    impl SuperficieMonitor for SuperficieFake {
+        fn areas(&self) -> (Vec<AreaUtil>, Option<AreaUtil>) {
+            (self.areas.clone(), self.primaria)
+        }
+        fn viva(&self, rotulo: &str) -> bool {
+            self.janelas.contains_key(rotulo)
+        }
+        fn mini_ligado(&self, rotulo: &str) -> bool {
+            self.mini.contains(rotulo)
+        }
+        fn limites(&self, rotulo: &str) -> Option<Limites> {
+            self.janelas.get(rotulo).copied().flatten()
+        }
+        fn aplicar(&mut self, rotulo: &str, limites: Limites) {
+            self.janelas.insert(rotulo.to_string(), Some(limites));
+            self.aplicadas.push((rotulo.to_string(), limites));
+        }
+        fn registrar_resgate_normal(&mut self, limites: Limites) {
+            self.resgates_normais.push(limites);
+        }
+    }
+
+    #[test]
+    fn remocao_do_monitor_resgata_principal_e_lateral_para_a_primaria() {
+        let interna = area(0.0, 0.0, 2560.0, 1664.0);
+        let externa = area(-1920.0, -292.0, 1920.0, 1080.0);
+        let mut sup = SuperficieFake::nova(vec![interna, externa], Some(interna))
+            .com(ROTULO_PRINCIPAL, Some(lim(-1900.0, -272.0, 1500.0, 900.0)))
+            .com(ROTULO_LATERAL, Some(lim(-1900.0, 100.0, 400.0, 800.0)));
+        // Com o externo ainda ligado, display-metrics-changed não mexe em ninguém.
+        assert!(!reconciliar_evento(&mut sup));
+        assert!(sup.aplicadas.is_empty());
+        assert!(sup.resgates_normais.is_empty());
+        // display-removed: o externo sumiu; principal e lateral voltam à primária.
+        sup.mudar_displays(vec![interna], Some(interna));
+        assert!(reconciliar_evento(&mut sup));
+        assert_eq!(
+            sup.aplicadas,
+            vec![
+                (ROTULO_PRINCIPAL.to_string(), lim(20.0, 20.0, 1500.0, 900.0)),
+                (ROTULO_LATERAL.to_string(), lim(-280.0, 100.0, 400.0, 800.0)),
+            ]
+        );
+        assert_eq!(sup.resgates_normais, vec![lim(20.0, 20.0, 1500.0, 900.0)]);
+    }
+
+    #[test]
+    fn mudanca_de_escala_e_metricas_recolhe_pela_area_nova() {
+        let interna = area(0.0, 0.0, 2560.0, 1664.0);
+        let mut sup = SuperficieFake::nova(vec![interna], Some(interna))
+            .com(ROTULO_PRINCIPAL, Some(lim(1500.0, 0.0, 1000.0, 900.0)))
+            .com(ROTULO_LATERAL, Some(lim(1500.0, 50.0, 400.0, 800.0)));
+        assert!(!reconciliar_evento(&mut sup));
+        // display-metrics-changed (escala/DPI 150%): a área útil lógica vira 1600×900.
+        let nova = area(0.0, 0.0, 1600.0, 900.0);
+        sup.mudar_displays(vec![nova], Some(nova));
+        assert!(reconciliar_evento(&mut sup));
+        assert_eq!(
+            sup.aplicadas,
+            vec![
+                (ROTULO_PRINCIPAL.to_string(), lim(20.0, 20.0, 1000.0, 860.0)),
+                (ROTULO_LATERAL.to_string(), lim(1480.0, 50.0, 400.0, 800.0)),
+            ]
+        );
+        assert_eq!(sup.resgates_normais, vec![lim(20.0, 20.0, 1000.0, 860.0)]);
+    }
+
+    #[test]
+    fn evento_normal_nao_mexe_quando_ja_esta_visivel() {
+        let interna = area(0.0, 25.0, 1920.0, 1055.0);
+        let mut sup = SuperficieFake::nova(vec![interna], Some(interna))
+            .com(ROTULO_PRINCIPAL, Some(lim(120.0, 80.0, 1600.0, 1020.0)))
+            .com(ROTULO_LATERAL, Some(lim(120.0, 80.0, 400.0, 800.0)));
+        assert!(!reconciliar_evento(&mut sup));
+        assert!(sup.aplicadas.is_empty());
+        assert!(sup.resgates_normais.is_empty());
+    }
+
+    #[test]
+    fn mini_ligado_resgata_o_mini_para_o_canto_e_nao_a_mesa() {
+        let primaria = area(0.0, 0.0, 1920.0, 1040.0);
+        let mut sup = SuperficieFake::nova(vec![primaria], Some(primaria))
+            .com_mini(ROTULO_PRINCIPAL)
+            .com(ROTULO_PRINCIPAL, Some(lim(9000.0, 9000.0, 360.0, 480.0)));
+        assert!(reconciliar_evento(&mut sup));
+        assert_eq!(
+            sup.aplicadas,
+            vec![(ROTULO_PRINCIPAL.to_string(), lim(1544.0, 544.0, 360.0, 480.0))]
+        );
+        assert!(sup.resgates_normais.is_empty(), "o resgate da Mesa não roda com o mini ligado");
+    }
+
+    #[test]
+    fn mini_ja_no_canto_e_lateral_ausente_nao_geram_acao() {
+        let primaria = area(0.0, 0.0, 1920.0, 1040.0);
+        let mut sup = SuperficieFake::nova(vec![primaria], Some(primaria))
+            .com_mini(ROTULO_PRINCIPAL)
+            .com(ROTULO_PRINCIPAL, Some(lim(1544.0, 544.0, 360.0, 480.0)));
+        assert!(!reconciliar_evento(&mut sup));
+        assert!(sup.aplicadas.is_empty());
+    }
+
+    #[test]
+    fn linha_do_resgate_normal_e_a_do_host_fiel() {
+        assert_eq!(
+            mensagem_resgate_normal(lim(20.0, 20.0, 1500.0, 900.0)),
+            "janela fora da tela; voltou para a primária (1500×900)"
+        );
+        assert_eq!(
+            mensagem_resgate_normal(lim(20.0, 20.0, 1000.0, 860.0)),
+            "janela fora da tela; voltou para a primária (1000×860)"
+        );
+    }
+
+    #[test]
+    fn eventos_de_monitor_ligados_nas_tres_plataformas() {
+        let fonte = include_str!("monitores.rs");
+        for marca in [
+            "NSApplicationDidChangeScreenParametersNotification",
+            "WM_DISPLAYCHANGE",
+            "SPI_SETWORKAREA",
+            "connect_monitor_added",
+            "connect_monitor_removed",
+            "connect_monitors_changed",
+            "monitores::instalar(",
+        ] {
+            let onde = if marca == "monitores::instalar(" { include_str!("lib.rs") } else { fonte };
+            assert!(onde.contains(marca), "falta a costura {marca}");
+        }
+    }
+}
```
