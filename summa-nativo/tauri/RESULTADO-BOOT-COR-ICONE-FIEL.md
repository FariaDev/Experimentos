# Resultado — boot-cor-icone-fiel (17/12/2026)

Worktree `/Volumes/Hd 1tb/summa-slices/restauro-curso-fiel`, branch
`t3/boot-cor-icone-fiel`, base `b17bb012` (`t3/salvar-cor-icone-fiel`).
Commit local, sem push. Leitura só da fiel (`~/Developer/summa/desk`); sem
build, sem app/fiel, sem rede real, sem dados reais, sem subagentes, sem
`git stash`. `barra_titulo.rs` não foi alterado.

## 1. O que o boot fiel aplica, e quando

### Ordem no main fiel

- `desk/main.cjs:86,88`: `loadBootState(...)` lê e sanea o estado (`state`)
  antes de `app.whenReady()` (`desk/main.cjs:158`). Em
  `desk/src/boot-host.mts:111-122`, `state` vem do `desk.json` passado por
  `sanitizeState` + `deskLayout`: `theme` só `auto`/`light`/`dark` (resto vira
  `auto`; `desk/state-adapter.cjs:14,16,92-96`) e `accent` só
  `graphite`/`violet` (resto vira `graphite`; `state-adapter.cjs:16,18,92-96`).
- **Antes de o `BrowserWindow` existir** (`desk/main.cjs:174-177`):
  - `:175` cria `appIcon = createAppIcon({..., systemDark: () => !!nativeTheme?.shouldUseDarkColors, iconTheme: systemIconTheme})`
    (`systemIconTheme` lê `AppleIconAppearanceTheme` em
    `desk/app-icon-host.cjs:44-48`);
  - `:176` chama `appIcon.apply(null, state.accent, state.theme)` — no macOS
    isso aplica o ícone do Dock antes da janela (`app-icon-host.cjs:95-113`);
    no Windows `win` nulo sai sem marcar `applied` (`:114-115`); no Linux não
    tem efeito (`:108-117`);
  - `:177` registra `nativeTheme?.on?.('updated', () => appIcon?.apply(win, state.accent, state.theme))`,
    que reaplica o ícone (com `win` já preenchido depois) quando o tema do
    sistema muda, afetando `auto`/`system` (`app-icon-host.cjs:67-70`).
- `desk/main.cjs:179-180`: `placeWindow(displays, ..., state.bounds)`.
- **Na criação da `BrowserWindow`** (`desk/main.cjs:181`):
  `icon: startupWindowIcon(path.join(__dirname, 'assets'), process.platform)`
  e `backgroundColor: state.theme === 'dark' ? '#191919' : '#f7f7f7'` (a
  janela já nasce com a cor; `auto`/`light`/ausente caem no claro), com
  `show: !TEST_MODE`. `startupWindowIcon` (`desk/app-icon-host.cjs:23-30`):
  - `win32` → `assets/mesa.ico`;
  - `linux` → `assets/app-icon/integral-dark-graphite-256.png` se existir,
    senão `assets/mesa-1024.png`;
  - demais (inclusive `darwin`) → `assets/mesa-1024.png`.
- `desk/main.cjs:196-203`: depois de criar a janela, no Windows chama
  `win.setAppDetails({appId, appIconPath: assets/mesa.ico, appIconIndex: 0, ...})`
  (`:196-202`) e, em todas as plataformas, `appIcon.apply(win, state.accent, state.theme)`
  (`:203`): no Windows aplica o PNG `integral-<variante>-256.png` na janela
  (`app-icon-host.cjs:108-115`); no macOS repete a variante já aplicada e o
  cache `applied` evita novo `setIcon` (`:96,103-112`); no Linux não tem
  efeito (`:108-117`).
- `titleBarOptions('darwin', env)` devolve `{}` (`desk/title-bar-host.cjs:21-24,33-36`):
  no macOS a `BrowserWindow` fiel usa a barra de título nativa.

### `nativeTheme.themeSource`

- **A fiel 1.5.3 não usa `nativeTheme.themeSource`**: não há nenhuma
  ocorrência de `themeSource` em `~/Developer/summa` (fora de
  `node_modules`/`.git`); `nativeTheme` só aparece em `desk/main.cjs:2` (import),
  `:175` (`shouldUseDarkColors` dentro de `systemDark`) e `:177`
  (`nativeTheme.on('updated', ...)`). O boot fiel não define `themeSource` nem
  o tema do SO (default `system` do Electron). O porte também não o define.

## 2. O que mudou no porte

- `casca-real/shim-boot.mjs` (`init`, perto da carga do estado):
  - depois de `estadoEmMemoria = {...estadoSintetico(), ...carregado}` (estado
    já saneado por `normalizarEstadoCarregado` e com o override `?tema=`), o
    boot chama `await invoke('casca_aparencia_janela', {theme: estadoEmMemoria.theme, accent: estadoEmMemoria.accent}).catch(() => undefined)`
    — o **mesmo comando/dono único** da fatia anterior (`aparencia.rs`), agora
    também no boot (`desk/main.cjs:175-181,196-203`). Falha de aparência não
    impede o boot, como no save.
  - o `save` continua chamando o mesmo comando antes de persistir; nenhum
    teste existente mudou.
- `src-tauri/src/aparencia.rs`:
  - `IconeInicial` + `startup_icone(plataforma, compacto_existe)` puro,
    espelhando `startupWindowIcon` (`desk/app-icon-host.cjs:23-30`): `mesa.ico`
    no Windows, `integral-dark-graphite-256.png` no Linux com a compacta
    presente, `mesa-1024.png` nos demais.
  - assets do pacote da fiel copiados para `casca-real/assets/mesa.ico` e
    `casca-real/assets/mesa-1024.png` (como os PNGs da fatia anterior), embutidos
    por `include_bytes!`; `decodificar_ico` lê o `mesa.ico` e usa a maior
    entrada (256×256, byte a byte o PNG `integral-dark-graphite-256.png`) para
    o `tauri::image::Image` RGBA de `Window::set_icon`.
  - `aplicar_icone_inicial` aplica o `startupWindowIcon` na janela principal
    no Windows/Linux; no macOS não toca o ícone da janela (o Electron ignora
    `icon` da `BrowserWindow` no macOS; o Dock é o `appIcon.apply`, feito em
    `aplicar_aparencia`).
  - `tema_e_acento_do_boot(estado_json, tema_forcado)` puro: lê `theme` só
    `auto`/`light`/`dark` (resto `auto`) e `accent` só `violet` (resto
    `graphite`), com `SUMMA_NATIVO_TEMA=claro|escuro` por cima — o mesmo
    saneamento do boot/override do shim.
  - `configurar_fundo_inicial(&mut Contexto)`: escolhe o
    `WindowConfig.background_color` da janela `principal` pelo tema salvo/forçado
    **antes de a janela nascer** (o `backgroundColor` da `BrowserWindow` fiel em
    `desk/main.cjs:181`). Não mexe em `themeSource`.
  - `aplicar_no_boot(app)`, chamado no fim do `setup` (depois de
    `barra_titulo::aplicar_decoracoes`): lê o estado salvo, guarda
    `APARENCIA_ATUAL`, aplica o ícone inicial e chama
    `aplicar_aparencia` (mesma cor+ícone do comando `casca_aparencia_janela`,
    dono único).
  - `reaplicar_icone_no_tema_do_sistema(app)`: lê o último par
    `(theme, accent)` guardado e reaplica o ícone pelo `decisao_icone` com o
    tema do sistema corrente (`janela.theme()`), espelhando
    `nativeTheme.on('updated', () => appIcon.apply(win, state.accent, state.theme))`
    (`desk/main.cjs:177`); não altera fundo nem `themeSource`.
  - `casca_aparencia_janela` passa a guardar `APARENCIA_ATUAL` e usa o mesmo
    `aplicar_aparencia`; o comportamento do save da fatia anterior não mudou.
- `src-tauri/src/lib.rs`:
  - `aparencia::configurar_fundo_inicial(&mut contexto)` antes do build do
    app (`:1660`);
  - `WindowEvent::ThemeChanged(_) if janela.label() == "principal"` chama
    `aparencia::reaplicar_icone_no_tema_do_sistema` no `on_window_event`
    (`:1786-1789`);
  - `aparencia::aplicar_no_boot(app.handle())` no `setup` (`:1838`).
- `casca.html`: regenerado por `node scripts/gerar-shim-casca.mjs` (só o bloco
  embutido e o hash do CSP mudaram).
- Testes novos: `tests/casca-boot-cor-icone-fiel.test.mjs` (2 testes) e 4
  testes unitários novos no módulo `aparencia::testes_aparencia`, cujo corpo
  mora em `src-tauri/src/aparencia_testes.rs` (anexado por `#[path]`; 229
  linhas; `aparencia.rs` ficou com 470 linhas, abaixo do teto de 500; total de
  12 testes no módulo, os 8 anteriores preservados). **Nenhum teste existente
  foi alterado** (nenhuma asserção existente mudou).

## macOS: NSWindow × webview, faixa de título

- **Fiel** (`desk/title-bar-host.cjs:21-24,33-36` + G4): `titleBarOptions`
  devolve `{}` no macOS; a barra é a nativa e foi medida em **45,45,45**
  (`RESULTADO-VARREDURA-G4.md`, cromo nativo) nos dois temas. O
  `backgroundColor`/`setBackgroundColor` (`desk/main.cjs:181`,
  `desk-state-host.cjs:49`) pinta o fundo do conteúdo atrás do `webContents`
  (`#191919` escuro / `#f7f7f7` claro), não a faixa de título.
- **Porte**: `barra_titulo.rs:148-172,184-202` tira o `FullSizeContentView`,
  fixa `NSWindow` com `DarkAqua` e `titlebarAppearsTransparent(true)` e
  `janela.set_background_color(45,45,45)` — a `NSWindow` fica 45,45,45.
  `aparencia.rs` (`aplicar_cor_de_fundo`) manda a cor do tema **só para a
  camada da webview** (`Webview::set_background_color`), tanto no boot quanto
  no save. No boot, `configurar_fundo_inicial` põe a cor do tema no
  `WindowConfig.background_color` da criação; `barra_titulo` depois fixa
  janela+webview em 45,45,45; `aplicar_no_boot` reaplica a cor do tema só na
  webview. Resultado final: faixa de título 45,45,45 e conteúdo/atrás da
  webview no tema, como a fiel medida. **Não foi preciso mudar
  `barra_titulo.rs`**; não há DECISÃO pedindo mudança de faixa.
- Observação: no macOS 11 o wry não define `underPageBackgroundColor` (só
  12+), então o fundo sob a página nesse SO continua o da `NSWindow`
  (45,45,45), como já registrado na fatia anterior; sem build/app não houve
  prova visual.

## Vermelho → verde

- **JS vermelho** antes do produto (`node --test tests/casca-boot-cor-icone-fiel.test.mjs`
  contra o shim da base): exit 1; `ℹ tests 2`, `ℹ pass 0`, `ℹ fail 2`
  (log `.../boot-cor-icone-js-vermelho.log`): `o init chama
  casca_aparencia_janela uma vez` — `0 !== 1`; e o mesmo `0 !== 1` no teste de
  saneamento/override.
- **JS verde** (log `.../boot-cor-icone-js-verde.log`): exit 0; `ℹ tests 2`,
  `ℹ pass 2`, `ℹ fail 0`, `ℹ skipped 0`; testes
  `boot aplica cor e ícone do estado salvo pelo comando uma vez, como a fiel` e
  `boot aplica o tema e o acento efetivos após sanear o estado e o override da URL`.
- **Rust vermelho** (stubs de `startup_icone` e `tema_e_acento_do_boot`), pela
  trava `../comum/pesado.sh` (log `.../boot-cor-icone-rust-vermelho.log`):
  `test result: FAILED. 9 passed; 2 failed; 0 ignored; 0 measured; 360 filtered
  out` — falharam `icone_inicial_espelha_startup_window_icon_da_fiel` e
  `tema_e_acento_do_boot_segue_a_carga_saneada_e_o_tema_forcado`; o teste de
  `decisao_icone` do `nativeTheme` (`auto_reaplica...`) já passava (decisão
  pura existente) e os 8 testes anteriores passaram.
- **Rust verde** (implementação real, mesma trava, log
  `.../boot-cor-icone-rust-verde-final.log`): `test result: ok. 12 passed; 0 failed;
  0 ignored; 0 measured; 360 filtered out`; `src/main.rs` `0 passed; 0 failed`
  (4 testes novos no módulo: `icone_inicial_espelha_startup_window_icon_da_fiel`,
  `tema_e_acento_do_boot_segue_a_carga_saneada_e_o_tema_forcado`,
  `auto_reaplica_o_icone_quando_o_tema_do_sistema_muda_como_o_updated_da_fiel`
  e `icones_do_pacote_embutidos_decodificam_como_startup_window_icon`; os 8
  anteriores seguem verdes). Repetido depois de mover o corpo dos testes para
  `src-tauri/src/aparencia_testes.rs` (para `aparencia.rs` ficar com 470
  linhas): mesmo `12 passed; 0 failed; 360 filtered out` e exit 0.

## Gates

- `npm test` inteiro em bash (`bash -c 'npm test'` via `nohup`, log
  `.../boot-cor-icone-npm-test.log`): exit 0; `ℹ tests 1104`, `ℹ suites 9`,
  `ℹ pass 1101`, `ℹ fail 0`, `ℹ cancelled 0`, `ℹ skipped 3`, `ℹ todo 0`,
  `ℹ duration_ms 48423.334916` (2 testes novos).
- `npm run check`: `check: sintaxe ok em 417 arquivos.`
- `npm run verify:fidelidade`: `verify:fidelidade: ok — 673 arquivos conferem
  com desk/src v1.5.3 (nenhum byte divergiu).`
- Gerador (`node scripts/gerar-shim-casca.mjs`, 2×):
  - 1ª: `gerar-shim-casca: CSP sha256-AMkUNmtut/PMNYM/cwO8BAzm4uVdjo4AlOf4m798WJw= -> sha256-qbscDYscD+ZkfjxtZePGTV7aHVwgMegGCr82por3j0A= (3 ocorrências)`.
  - 2ª: `gerar-shim-casca: shim inalterado (sha256-qbscDYscD+ZkfjxtZePGTV7aHVwgMegGCr82por3j0A=)`.
  - `shasum -a 256 casca.html` = `c741ab7a61cd393e974a2c3b6c94ca8bc5b17e9a9b9ce3807762a6570ee213bb`.
- Rust: `cargo test` do módulo pela trava `../comum/pesado.sh` (verde acima);
  `target-tauri/debug` apagado pela mesma trava ao fim
  (`../comum/pesado.sh rm -rf "$HOME/Library/Caches/summa-nativo/target-tauri/debug"`),
  sem `target/` na worktree. Sem build de app, sem abrir app/fiel/captura, sem
  rede real, sem dados reais. Disco `/` no fim: **42 GiB livres** (1 KiB blocks
  do `df -h /`: 42Gi free; ≥ 15 GB do piso).

## Lacunas / observações

- `nativeTheme.themeSource` não existe na fiel 1.5.3 (ver §1); o porte não o
  define (não há equivalente a portar). O que a fiel tem do `nativeTheme` é
  `shouldUseDarkColors` (`desk/main.cjs:175`) e `on('updated')`
  (`desk/main.cjs:177`), ambos cobertos pela decisão pura com `janela.theme()` e
  pelo `WindowEvent::ThemeChanged` da principal.
- `nativeTheme.on('updated')` no porte escuta `WindowEvent::ThemeChanged` do
  Tauri; no macOS `barra_titulo.rs` fixa `NSWindow` em `DarkAqua`, e não foi
  possível provar sem build/app que o evento continua chegando nesse modo (ou
  que o tema do sistema seja relido corretamente com a janela pinada). A
  decisão pura `auto`/`system` segue o `systemDark` como na fiel.
- `startupWindowIcon` no Windows: `mesa.ico` da fiel tem 7 tamanhos (16..256);
  o `Window::set_icon` do Tauri recebe uma única `Image` RGBA, então o porte
  usa a maior entrada (256×256, o mesmo PNG da variante compacta). O ícone
  final do boot no Windows é o `integral-<variante>-256.png` aplicado por
  `aplicar_aparencia` (ordem fiel: `icon` na criação e `appIcon.apply(win)`
  depois). No macOS o `icon` de `BrowserWindow` é ignorado pelo Electron; o
  porte não chama `set_icon` no boot por esse caminho.
- O Rust lê `estado.json` antes da janela nascer para o `background_color` da
  criação e para o `aplicar_no_boot`; com `SUMMA_NATIVO_CASCA_DIR` definida a
  pasta já é a isolada. Na primeira migração de pasta (sem a env), o
  `estado.json` ainda não existe no destino no momento do `WindowConfig`; o
  `setup` roda a migração e o `aplicar_no_boot` em seguida, antes do laço de
  eventos. O `init` do shim reaplica o estado efetivo saneado pelo mesmo
  comando (inclusive override `?tema=`), fechando qualquer diferença de
  saneamento/ordem.
- Sem prova visual: a fatia não podia rodar build nem o app/fiel; cor e ícone
  ficam provados pela decisão pura em Rust, pelo teste JS do ponto de chamada
  no boot e pelos gates. O efeito real no Dock/na janela/na faixa só se
  confirma num build com app.
- Isolamento / limpeza: testes usam só `invoke` fake e caminhos sintéticos
  (`/tmp/casca-boot-aparencia-*` é só string; nenhum diretório criado). Logs em
  `/private/var/folders/fm/lz1skly97bd4xw55p7hr9ytr0000gn/T/opencode/` (fora
  da worktree). `git status` limpo após o commit local (sem push). Nenhum
  processo da fatia ficou vivo.
