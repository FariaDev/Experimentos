# RESULTADO — Dossiê: Geometria de janela do SO (item 13 do plano-14 / PARIDADE L123)

Data 2026-12-19. Worktree `/Volumes/Hd 1tb/summa-slices/geometria-dossie`, branch `t3/geometria-dossie`, base `4931efde`.
Análise somente leitura: nenhum app/shim/Rust/PARIDADE/casca/scripts editado; só este relatório.
Fontes: `PARIDADE.md` L123-160, L1462-1469, L1849-1868; `orq5/plano-14-abertos.md:21`; `RESULTADO-*`/código/testes do worktree; fiel 1.5.3 via `git -C ~/Developer/summa show v1.5.3:desk/...`.

## 1. Veredito curto

- Item 13 segue `[~]`: implementação fechada e lógica pura provada em testes/CI; resta prova de campo/GUI com 2 monitores físicos
  (Windows multimonitor, Wayland/outros DPIs, `CGDisplayIsBuiltin` com 2 monitores no macOS) e a lacuna de evento de monitor em runtime (§3).
- Correção de premissa: o CI não "só prova compilação". Em `4931efde` o workflow roda `npm test` e `cargo test` completo nos 3 SOs
  e o job `dois-monitores-linux` (app real em Xvfb+RandR, posição com 0 px de tolerância), verde nos runs 50459560639 (9/9) e 50461613501 (fase-1); não substitui hardware físico/GUI real.

## 2. O que já está provado (teste/CI e campo)

### 2.1 Lógica pura (Rust, no `cargo test` dos 3 SOs)
- `src-tauri/src/geometria.rs`: 29 `#[test]` inline + `geometria_multimonitor_testes.rs:33-193` (9 testes; módulo em `geometria.rs:1020-1021`).
- Cobre `titulo_visivel`/`ALTURA_TITULO=32` e metade da faixa (`geometria.rs:29,36-45,626-669`); `colocar` 20px/clamp/máx 1600×1020/mín 900×650/reserva 1200×800 (`:62-88,626-677`); `asBounds`/zerados/inválidos (`:232-256,680-706`; `geometria_multimonitor_testes.rs:104-125`); alvo externo→interno→primário→primeiro e externo-primário (`geometria.rs:108-120,791-854`; `geometria_multimonitor_testes.rs:85-101`);
  escala do alvo e `posicao_para_aplicar` macOS=lógico × Win/Linux=físico×escala do alvo (`geometria.rs:135-161,601-613,128-142`); save transitório/mini (`geometria.rs:168-178`; `geometria_multimonitor_testes.rs:145-170`); `resgatar_normais` (`geometria.rs:538-546,980-991`; `geometria_multimonitor_testes.rs:173-192`);
  lateral (`:391-411,869-924`); mini 360×480/margem 16/mín 300×360 (`:415-532,926+`); cenários virtuais (`geometria_multimonitor_testes.rs:33-83`: tela removida, encosto 20px, parcialmente fora, totalmente fora 4 direções).
- Persistência: `mesclar_bounds_no_estado`/`gravar_bounds_no_estado` e fechamento preservando o resto do estado (`geometria.rs:262-292,709-744`);
  fiel `asBounds` (`desk-state-sanitize.cjs:35-41`), `titleBarVisible`/`placeWindow` (`desk/lib.cjs:48-77`), `deskPayload` (`course-state-host.cjs:146`).

### 2.2 Testes Node (`npm test` nos 3 SOs)
- `tests/geometria-dois-monitores.test.mjs:30-115` (9 testes): espelho puro de `placeWindow`/`titleBarVisible`,
  parser/validação `xrandr --listmonitors`, cenários `segunda`/`fora` (`scripts/geometria-dois-monitores.mjs:17-19,49-76,90-140`).
- `tests/casca-b11-r6-minimode.test.mjs` (11 testes); `tests/casca-fatia-janela.test.mjs:156-195` (contratos de fonte:
  bounds no fechamento e delegação a `bounds_para_salvar`).

### 2.3 CI (`.github/workflows/summa-nativo-tauri-builds.yml`)
- Trigger push em `summa-nativo/tauri/**` (`:25-31`); `checagem-rapida` 3 SOs com `npm test` (`:107-186`); `testes`
  3 SOs com `npm test`, build e `cargo test --locked --release` completo (`:188-431`).
- `dois-monitores-linux` (`:677-754`, ubuntu-24.04): build debug; Xvfb 3200×1080×24 `-noreset`; `xrandr --setmonitor` cria 2 monitores RandR 1.5 sobre `screen` (esquerdo 1920×1080 primário + direito 1280×800);
  `scripts/prova-dois-monitores-linux.mjs` abre o porte real com base sintética isolada, lê posição via xdotool/xwininfo e compara ao `placeWindow` com 0 px (`:2-9,234-288`, `:280-282`).
  Cenários `segunda` (2000,80,1100×700 mantém) e `fora` (5000,5000→1940,20,1100×700) (`scripts/geometria-dois-monitores.mjs:17-19`); verde nos runs 50459560639 (9/9) e 50461613501 (fase-1, job sucesso).
- Limites do job: Xvfb sem WM, escala 1 (96 DPI), X11, só colocação de boot (sem reabertura/remoção/mini/Wayland)
  (`RESULTADO-RUNNER-LINUX-DOIS-MONITORES.md:36-49,86-92,522-523`).

### 2.4 Prova de campo (fora do CI)
- Linux/X11 2 saídas virtuais (Ubuntu 22.04, Xvnc/Openbox, 1600×1000 @96 DPI): fechar/reabrir restaura exato no 2º
  monitor `(1800,140) 1120×720`; fechar, desligar a 2ª saída e reabrir cai `(20,20)` na primária; dois temas; a 1.5.3
  falha (correção deliberada) (`RESULTADO-SEGUNDO-MONITOR.md:11-52,63-103`).
- macOS físico, escalas mistas (Retina 1470×956 @2× + LG TV 1920×1080 @1×): `tv` nasce -1800,-265 e `fora` -1845,-315,
  iguais à 1.5.3 nos dois temas; `posicao_para_aplicar` macOS lógico (`RESULTADO-DOIS-MONITORES-MAC.md:6-52`;
  `scripts/prova-dois-monitores.mjs:53-99`; `provas-dois-monitores/antes|depois/*.json`).
- Abertura padrão sem bounds no macOS: 1191×763 idênticos dos dois lados (`capturas-prova-janela/abertura-*`); 4
  semânticas de `placeWindow` cobertas (`RESULTADO-B11-JANELA-EVIDENCIAS.md:98-157`).
- Mini: par fiel×porte 720×960 pixel-idêntico ligado/desligado nos 2 temas (DECISÃO nº 2; `PARIDADE.md:153-159`);
  geometria pura em teste (`RESULTADO-B11-R6.md:73-99`).
- GUI 1 monitor Win/Linux: overlay/gestos provados em Windows Server 2022 (1600×1200, 96 DPI) e Linux KWin/X11 (VNC
  2560×1920, escala 1) (`RESULTADO-barra-janela.md:7-52,80-108`); sem 2º monitor/outros DPIs/Wayland (`:143-144,249-250`).
- `test:janela` 16/16 local macOS (`RESULTADO-JANELA-FLUXOS.md:114-119`); não roda no CI (Aqua+a11y, `:121-127`;
  `package.json:15`; sem passo no workflow).

## 3. Só prova em hardware físico/GUI real + riscos/limites

- **Windows multimonitor** (2 telas, escalas mistas, restauração, mini/overlay na 2ª tela): zero prova; só 1 monitor
  100% (`RESULTADO-barra-janela.md:80-84,143-144`) e compilação/cargo test. Caminho não-macOS aplica física pela escala
  do alvo (`geometria.rs:156-161`; `lib.rs:1750-1763`), não exercitado em GUI real; sem prova (dono Lucas) em `PARIDADE.md:1858`.
- **macOS**: prova física cobre só o nascimento (boot) `tv`/`fora`, não o ciclo arrastar→fechar→desligar TV→reabrir do
  `DEVIN.md:552-557` (passo 16 não registrado); `CGDisplayIsBuiltin` só foi logada ao vivo em 1 monitor
  (`RESULTADO-B11-FATIA4.md:159-166`: `monitores=1 fichas=[(Some(true),...)]`) e por matriz Rust (`lib.rs:1637-1697`;
  `geometria.rs:791-854`; `PARIDADE.md:1859`). Casamento `CGDisplayBounds`×[escala,1.0] ±1,5 pos/±2,5 tam devolve `None`
  se ambíguo (fallback não-primário); buffer 16 displays (`lib.rs:1664,1681-1696`). Externo-como-primário não visto em tela física.
- **Evento de monitor em runtime (lacuna de código, não só prova):** fiel escuta `display-removed`/`display-metrics-changed`
  (`window-display-host.cjs:45-66`; mini `mini-mode-host.cjs:210-216`; lateral `sidechat-window-host.cjs:231-234`).
  Porte tem `resgatar_normais` puro, só chamado ao sair do mini (`janela.rs:751-806`, `:764`); `on_window_event` sem braço
  de monitor (`lib.rs:2212-2324`). Reconhecido em `RESULTADO-JANELA-MULTIMONITOR-VIRTUAL.md:144-150` e `RESULTADO-B11-R6.md:123-128`.
- **Wayland/outros DPIs:** sem prova; `set_decorations(false)` pode ser ignorado pelo compositor
  (`RESULTADO-B11-FATIA4.md:225-236`), CI é Xvfb sem WM/escala 1 (`RESULTADO-RUNNER-LINUX-DOIS-MONITORES.md:522-523`),
  provas anteriores excluem Wayland/DPI/2º monitor (`RESULTADO-barra-janela.md:9-11,143-144`;
  `RESULTADO-SEGUNDO-MONITOR.md:100-103`; `PARIDADE.md:1858,1865`).
- **DPI em mini/lateral de escala diferente:** mini converte com `alvo.scale_factor()` da janela em `PhysicalSize/Position`
  (`janela.rs:699,710-723,765-783`); lateral usa tamanho/posição lógicos do builder e ajuste por escala
  (`janela.rs:333-343,355-362`); desvio possível reconhecido (`RESULTADO-JANELA-MULTIMONITOR-VIRTUAL.md:151-160`).
- **Divergência deliberada:** maximizada/minimizada ao salvar guarda bounds normais no porte × frame corrente na fiel
  (`f80ee87`; `RESULTADO-JANELA-MULTIMONITOR-VIRTUAL.md:72-79,161-163`; `geometria.rs:168-178`; `lib.rs:1214-1244`);
  acessibilidade igual, retângulo difere.
- **Documentação desatualizada:** `PARIDADE.md:123-130` ainda diz "falta prova com monitores físicos" embora
  `:1849-1860` (B9#2) marque macOS físico com escalas mistas `[x]`; `ESTADO.md:5089` diz "o build do CI só prova
  compilação", mas o workflow roda cargo test 3 SOs + job dois-monitores verde. Só o Duet/PARIDADE corrige a nota.

## 4. DECISÃO PARA O DUET (opções e custo em fatias)

- **(A) Roteiro manual por SO no `DEVIN.md §8`/Roteiro do Lucas — SEM CÓDIGO (recomendado).** Custo: 1 fatia baixa
  (docs-only, editar `DEVIN.md §8` passo 16; não toca app/shim/Rust/PARIDADE/casca/scripts). Esforço Lucas: 1 sessão por
  SO com 2º monitor físico + perfil isolado/sintético, build instalado (`.dmg` macOS, NSIS/MSI Windows, Linux instalado):
  - macOS: TV estendida; arrastar para a TV; fechar; desligar TV; reabrir e conferir janela inteira na tela do Mac
    (esperado `placeWindow` 20,20/clamp 900×650–1600×1020 na primária); repetir com TV ligada (reabre nos bounds da
    TV); com `SUMMA_NATIVO_DEBUG=1` conferir log `monitores=2 fichas=[(Some(false),...),(Some(true),...)]`; mini na TV e
    fechar maximizada.
  - Windows: monitores estendidos (100% + 150% DPI); mover para o 2º, fechar, desconectar/reconectar e reabrir; conferir
    posição/tamanho (visíveis intactos, senão +20/clamp 900×650–1600×1020 na tela escolhida externo→não-primário), mini
    e overlay/arrasto/menu na 2ª tela; reportar desvios com foto.
  - Linux: Wayland (GNOME/KDE) e X11 com 2 monitores e DPI 125%/150%; conferir posição inicial (Wayland pode não honrar
    `set_position` — registrar), barra overlay/sem decoração, fechar/desligar/reabrir e retorno à primária; comparar com
    a 1.5.3 lado a lado. Registrar esperado×obtido por SO.
- **(B) Sonda/harness novo para subconjunto automatizável — custo médio/alto.**
  - Linux CI (médio): estender `dois-monitores-linux` para reabertura/remoção da 2ª saída entre partidas (e opcional
    WM/escala) — mexe em workflow+script+testes, exige DECISÃO prévia de CI; continua sem Wayland/DPI por monitor/hotplug
    físico e não substitui o hardware.
  - macOS (baixo/médio): `scripts/prova-dois-monitores.mjs` já existe; estender para gravar `[casca-janela] monitores/fichas`
    e o ciclo fechar/desligar/reabrir — continua dependendo da TV física do Lucas.
  - Windows/Wayland (alto): enumerar monitores/DPI, compositor Wayland e hotplug sem infra nova usada só por este item;
    pela regra de custo, parar antes de lançar e apresentar estimativa ao Duet.
- **(C) Manter `[~]` sem novos testes.** Custo zero agora; honesto, mas deixa o item aberto indefinidamente com lacunas
  reais (runtime, Windows, Wayland/DPI) sem prova e a nota principal do PARIDADE contrária ao B9#2; não gastar fatia.
- **Recomendação: (A)** — caminho mais barato honesto; só documenta passos exatos por SO e deixa o Lucas fechar com
  evidência. Se o Duet quiser cobertura extra de CI, um subconjunto pequeno de (B) só no Linux (reabertura/remoção) vale
  como decisão explícita de CI, mas não fecha os SOs.

## 5. Entrega

- Sem código de app/shim/Rust/PARIDADE/casca/scripts; sem abrir app/captura/build; sem dados reais. Docs-only: push em
  `t3/geometria-dossie` dispara `summa-nativo-tauri-builds.yml` (path `summa-nativo/tauri/**`, `:25-31`), não o workflow
  de instaladores (paths próprios).
- Run de CI: disparado pelo push desta branch (id/resultado no retorno ao Duet).
