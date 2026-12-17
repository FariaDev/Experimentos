# Resultado — salvar-cor-icone-fiel (17/12/2026)

Worktree `/Volumes/Hd 1tb/summa-slices/restauro-curso-fiel`, branch
`t3/salvar-cor-icone-fiel`, base `b4e1d5c4` (`t3/estado-carga-residual`).
Commit local, sem push. Fatia só de leitura na fiel (`~/Developer/summa/desk`);
sem build, sem app/fiel, sem rede, sem dados reais.

## Linhas da fiel: cor e ícone no save e no boot

### Cor de fundo da janela (`window.setBackgroundColor`)

- `desk/desk-state-host.cjs:33-52` (`save` do `save-state`):
  - `:40-42`: `layout = saveState(live.state, value)`; `live.state` recebe
    `theme = layout.theme` e `accent = layout.accent`. `desk/state-adapter.cjs:19-22,101-112`:
    `theme` vem de `value.theme` se for `auto`/`light`/`dark`, senão o corrente;
    `accent` só `graphite`/`violet`, senão o corrente. Ou seja, a cor **não** vem
    do acento: vem só do tema já saneado.
  - `desk/desk-state-host.cjs:43,49`: com janela viva (`!window.isDestroyed?.()`),
    `window.setBackgroundColor(theme === 'dark' ? '#191919' : '#f7f7f7')`.
    `auto`, `light`, ausente e tema inválido caem no claro `#f7f7f7`.
- **O que o usuário vê**: é o fundo nativo da janela atrás do conteúdo
  (`BrowserWindow.backgroundColor`/`setBackgroundColor` do Electron). Ao trocar
  o tema, o fundo acompanha (`#191919` escuro, `#f7f7f7` claro) e não há flash
  branco ao redimensionar ou antes de o conteúdo pintar a área exposta. No
  macOS medido na fiel (G4), a faixa de título do sistema continua 45,45,45
  nos dois temas: este `setBackgroundColor` pinta o conteúdo, não a faixa.
- **No boot fiel** (`desk/main.cjs:181`): `BrowserWindow` nasce com
  `backgroundColor: state.theme === 'dark' ? '#191919' : '#f7f7f7'` (a mesma
  regra, inclusive `auto` → claro). `titleBarOptions`
  (`title-bar-host.cjs:21-35`) devolve `{}` no macOS; no Windows/Linux usa
  `titleBarOverlay` próprio.

### Ícone (`appIcon.apply`)

- `desk/main.cjs:92,175-177,233`: `appIcon` nasce de
  `createAppIcon({app, platform: process.platform, assetsDir: assets,
  dockEnabled: !TEST_MODE, systemDark: () => !!nativeTheme.shouldUseDarkColors,
  iconTheme: systemIconTheme})` e é passado ao `createDeskStateHost`.
- `desk/desk-state-host.cjs:50-51`: no mesmo save, depois da cor e antes de
  `persist()`, `appIcon()?.apply(window, live.state.accent, live.state.theme)`.
- `desk/app-icon-host.cjs:67-70` (`iconVariant`):
  `dark = theme === 'dark' || ((theme === 'auto' || theme === 'system') && systemDark())`;
  variante `${dark ? 'dark' : 'light'}-${accent === 'violet' ? 'violet' : 'graphite'}`
  (qualquer acento que não seja `violet` cai em grafite; tema desconhecido cai
  em claro).
- `desk/app-icon-host.cjs:78-84` (`appIconPaths`): arquivos
  `assets/app-icon/integral-<variante>-dock.png` (Dock, 512×512) e
  `assets/app-icon/integral-<variante>-256.png` (janela, 256×256). Se algum
  dos dois faltar, cai no pacote: `assets/mesa-1024.png` (dock) e
  `assets/mesa.ico` (janela).
- `desk/app-icon-host.cjs:95-118` (`createAppIcon.apply`): guarda `applied`
  (começa `''`; só age quando a variante/ação muda):
  - **macOS (`darwin`)**: `:103-107` quando `tintedIconMode(iconTheme)`
    (`AppleIconAppearanceTheme` começando com `Tinted` ou `Clear`,
    `:44-57`) ou a variante é a do pacote `dark-graphite` (`:14`): não aplica
    PNG; vindo de um PNG próprio, chama `app.dock.setIcon(emptyIcon())`
    (`nativeImage.createEmpty()`, `:32-37`, vira `nil` no AppKit) para
    restaurar o ícone do pacote; marca `package`. `:110-112` nos demais casos:
    `app.dock.setIcon(files.dock)`. **O que se vê**: o ícone do Dock (e o do
    app no Cmd+Tab) muda ao vivo para o PNG integral da combinação
    tema×acento; o ícone do bundle no Finder/Launchpad não muda.
  - **Windows (`win32`)**: `:114-115` `win.setIcon(files.window)` com o PNG
    256 — inclusive a variante `dark-graphite`, que só é “pacote” no macOS;
    se `win` for nulo/destruído, sai sem marcar `applied`. **O que se vê**:
    ícone da janela/barra de tarefas/Alt+Tab.
  - **Linux e demais**: `:108-117` o `apply` do save **não tem efeito** (só
    confere o cache e sai). O ícone inicial no boot vem de
    `startupWindowIcon` (`:23-30`): Windows `assets/mesa.ico`; Linux
    `assets/app-icon/integral-dark-graphite-256.png` se existir, senão
    `assets/mesa-1024.png`; macOS `mesa-1024.png`.
- **No boot fiel**: `desk/main.cjs:175-176` chama
  `appIcon.apply(null, state.accent, state.theme)` antes da janela (no macOS
  já ajusta o Dock); `:177` registra
  `nativeTheme.on('updated', () => appIcon.apply(win, state.accent, state.theme))`
  para reaplicar quando o tema do sistema muda (afeta `auto`/`system`);
  `:181` a janela nasce com `icon: startupWindowIcon(...)`; no Windows
  `:196-203` chama `win.setAppDetails({appId, appIconPath: assets/mesa.ico,
  appIconIndex: 0, ...})` e depois `appIcon.apply(win, state.accent, state.theme)`.

## O que mudou no porte

- `src-tauri/src/aparencia.rs` (novo, 428 linhas):
  - decisão pura espelhando a fiel: `cor_de_fundo` (`dark` → `#191919`, resto
    → `#f7f7f7`), `variante_icone` (`auto`/`system` seguem `system_dark`;
    `violet` é a única tinta violeta), `modo_tingido_icones` (`Tinted*`/`Clear*`)
    e `decisao_icone` (cache `applied`, transições do Dock do macOS incluindo
    pacote/tingido/restauração, janela do Windows com PNG 256 inclusive
    `dark-graphite`, e Linux sem efeito no save).
  - comando `casca_aparencia_janela(app, theme, accent)`: chamado pelo shim no
    save; aplica a cor e o ícone e não mexe no estado persistido.
- `src-tauri/src/lib.rs`: `mod aparencia;` e
  `aparencia::casca_aparencia_janela` no `generate_handler!`.
- `src-tauri/Cargo.toml`/`Cargo.lock`: dependência direta `ico = "0.6"` (crate
  já no grafo/lock via tauri-utils; o lock só ganhou a aresta direta). Serve
  para decodificar os PNGs embutidos em RGBA para o `tauri::image::Image` do
  `Window::set_icon` no Windows (sem a feature `image-png` do Tauri, que não
  está ligada e traria crate novo).
- `casca-real/assets/app-icon/`: 8 PNGs copiados da fiel v1.5.3
  (`integral-{light,dark}-{graphite,violet}-{dock,256}.png`; os `-128.png` já
  existiam). Embutidos por `include_bytes!` em `aparencia.rs`.
- `casca-real/shim-boot.mjs:4827-4836`: no `deskReal.save`, antes de
  `gravarEstadoComAviso('save')`, chama
  `await invoke('casca_aparencia_janela', {theme: estadoEmMemoria.theme, accent: estadoEmMemoria.accent}).catch(() => undefined);`
  — mesmo ponto e ordem do fiel (`desk-state-host.cjs:49-51`), com o tema e o
  acento já saneados por `normalizarEstadoAoGravar`; falha de aparência não
  impede a gravação do estado. Saiu o comentário que registrava a lacuna.
- `casca.html`: somente regenerado por `node scripts/gerar-shim-casca.mjs`.
- Mecanismo por SO no comando:
  - **macOS**: cor pela camada da webview (`Webview::set_background_color`,
    `underPageBackgroundColor`/`drawsBackground` do WKWebView) para **não**
    sobrescrever a `NSWindow` que pinta a faixa de título escura 45,45,45 da
    fiel travada em `barra_titulo.rs:148-171,183-202`; ícone do Dock via
    `NSApplication::sharedApplication().setApplicationIconImage(Some(NSImage))`
    (bytes do PNG da variante) ou `None` para restaurar o pacote; tema de
    ícones em `NSUserDefaults` (`AppleIconAppearanceTheme`); tema escuro do
    sistema por `janela.theme()`.
  - **Windows**: cor por `WebviewWindow::set_background_color` (camada janela +
    webview; alfa 255); ícone por `Window::set_icon(Image::new_owned(rgba,
    256, 256))` com o PNG da variante.
  - **Linux/demais**: cor por `WebviewWindow::set_background_color`; ícone sem
    efeito no save (a decisão pura devolve `Nenhuma` e não altera o cache),
    como o `apply` fiel.
- `tests/casca-aparencia-janela-fiel.test.mjs` (novo, 2 testes) e testes
  unitários Rust em `src-tauri/src/aparencia.rs` (8 testes). **Nenhum teste
  existente foi alterado** (nenhuma asserção existente mudou; a linha fiel de
  cada requisito novo está citada no próprio teste e acima).

## Vermelho → verde

- **JS vermelho antes do produto** (`node --test tests/casca-aparencia-janela-fiel.test.mjs`
  contra o `shim-boot.mjs` da base): exit 1; `ℹ tests 2`, `ℹ pass 0`,
  `ℹ fail 2`. Falhas: `o save chama casca_aparencia_janela uma vez
  (desk-state-host.cjs:49-50)` — `0 !== 1`; e `casca_aparencia_janela chamado
  no save` (false). Log da execução vermelha não persistido em arquivo (saída
  acima); verde em
  `/private/var/folders/fm/lz1skly97bd4xw55p7hr9ytr0000gn/T/opencode/salvar-cor-icone-js-verde.log`:
  - `node --test tests/casca-aparencia-janela-fiel.test.mjs` → exit 0;
    `ℹ tests 2`, `ℹ pass 2`, `ℹ fail 0`, `ℹ skipped 0`, duração 46,0 s (Mac
    compartilhado).
  - vizinhos (`casca-aparencia-janela-fiel`, `casca-save-estado-fiel`,
    `casca-estado-carga-residual`) → `ℹ tests 17`, `ℹ pass 17`, `ℹ fail 0`
    (log `.../salvar-cor-icone-js-vizinhos.log`).
- **Rust vermelho antes da implementação** (funções puras como stub que
  devolviam claro/`LightGraphite`/`Nenhuma`), pela trava `../comum/pesado.sh`
  (`CARGO_HOME=/Volumes/Hd 1tb/summa-slices/cargo-home`,
  `CARGO_TARGET_DIR=$HOME/Library/Caches/summa-nativo/target-tauri`,
  `--offline`, `CARGO_PROFILE_DEV_DEBUG=line-tables-only`):
  `cargo test --manifest-path src-tauri/Cargo.toml --offline aparencia::` →
  `test result: FAILED. 2 passed; 6 failed; 0 ignored; 0 measured; 360 filtered
  out` (log `.../salvar-cor-icone-rust-vermelho.log`; falharam fundo, modo
  tingido, variante, transições macOS e Windows; passaram só o no-op do Linux e
  a decodificação dos PNGs).
- **Rust verde** (implementação real, mesma trava):
  `cargo test --manifest-path src-tauri/Cargo.toml --offline aparencia::` →
  `test result: ok. 8 passed; 0 failed; 0 ignored; 0 measured; 360 filtered
  out`; doc-tests `0 passed; 0 failed` (log
  `.../salvar-cor-icone-rust-verde.log`).

## Gates

- `npm test` inteiro em bash (`bash -c 'npm test'`, log em
  `/private/var/folders/fm/lz1skly97bd4xw55p7hr9ytr0000gn/T/opencode/salvar-cor-icone-npm-test.log`):
  exit 0; `ℹ tests 1102`, `ℹ suites 9`, `ℹ pass 1099`, `ℹ fail 0`,
  `ℹ cancelled 0`, `ℹ skipped 3`, `ℹ todo 0`, `ℹ duration_ms 60750.65`.
- `npm run check`: `check: sintaxe ok em 416 arquivos.`
- `npm run verify:fidelidade`: `verify:fidelidade: ok — 673 arquivos conferem
  com desk/src v1.5.3 (nenhum byte divergiu).`
- Gerador 2× após a última edição do shim (`node scripts/gerar-shim-casca.mjs`):
  - 1ª passagem: `gerar-shim-casca: CSP sha256-8mxC84h+MDdlLZ8nTzh33HfwkVZPtbAV9glukmLyyzQ= -> sha256-AMkUNmtut/PMNYM/cwO8BAzm4uVdjo4AlOf4m798WJw= (3 ocorrências)`.
  - 2ª passagem e confirmação (2 passagens): `gerar-shim-casca: shim inalterado
    (sha256-AMkUNmtut/PMNYM/cwO8BAzm4uVdjo4AlOf4m798WJw=)`.
  - `shasum -a 256 casca.html` = `f086ec0a2bd4330e025684572d5bacac636579f8c34d11e2b065228e283777a8`.
- Rust: `cargo test` do módulo pela trava `../comum/pesado.sh` (acima);
  `target-tauri/debug` apagado pela mesma trava ao fim (`../comum/pesado.sh rm
  -rf "$HOME/Library/Caches/summa-nativo/target-tauri/debug"`), sem `target/`
  na worktree. Sem build de app, sem abrir app/fiel/captura, sem rede real, sem
  dados reais. Disco `/` no fim: **45 GiB livres** (≥ 15 GB).

## Lacunas / observações

- **Boot do porte**: o comando cobre o `save-state` (mesmo ponto do fiel). No
  boot o porte segue como antes: o tema do conteúdo é aplicado pelo renderer e
  a faixa escura do macOS pelo Rust (`barra_titulo.rs`); não há aplicação de
  `background_color`/ícone do Dock/janela a partir do estado salvo antes do
  primeiro save (o fiel faz em `main.cjs:175-177,181,196-203`, e reaplica o
  ícone em `nativeTheme.on('updated')`). O ícone inicial do Linux/Windows do
  fiel (`startupWindowIcon`) também não foi portado; o ícone/cores de partida
  continuam os do bundle/config do Tauri.
- **macOS e a faixa escura**: para não regredir a faixa de título 45,45,45
  medida na fiel (e travada em `barra_titulo.rs:148-171,183-202`), a cor do tema
  no save vai só para a camada da webview (`Webview::set_background_color`),
  não para a `NSWindow`. No macOS 11 (mínimo do bundle) o wry não define
  `underPageBackgroundColor` (só macOS 12+), então o fundo sob a página nesse
  SO continua o da `NSWindow` (45,45,45); não houve como provar visualmente
  sem build/app (proibido nesta fatia).
- **Fallback de arquivo ausente** (`assets/mesa-1024.png`/`mesa.ico` em
  `app-icon-host.cjs:82-83`) não é exercido no porte: os 8 PNGs das variantes
  são embutidos por `include_bytes!` (se faltarem, não compila). O `setIcon`
  do Windows nunca usa `.ico` neste caminho; a decodificação de PNG foi testada
  nos 8 arquivos embutidos.
- **Sem prova visual**: a fatia não podia rodar build nem o app/fiel; a cor e o
  ícone ficam provados pela decisão pura em Rust, pelo teste JS do ponto de
  chamada e pelos gates. O efeito real no Dock/na janela só se confirma num
  build com app.
- **Isolamento / limpeza**: testes usam só `invoke` fake e caminhos
  sintéticos (`/tmp/casca-aparencia-*` é só string de config; nenhum diretório
  criado). Logs em
  `/private/var/folders/fm/lz1skly97bd4xw55p7hr9ytr0000gn/T/opencode/` (fora
  da worktree). `git status` limpo após o commit local (sem push). Nenhum
  processo da fatia ficou vivo.
