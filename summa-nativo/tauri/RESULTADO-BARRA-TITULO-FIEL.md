# Barra de título do macOS fiel à aparência (barra-titulo-fiel) — 17/12/2026

Worktree `/Volumes/Hd 1tb/summa-slices/barra-titulo-fiel`, branch
`t3/barra-titulo-fiel` (de `summa-nativo/fase-1` `2eb2c9dc`). Sem build do app,
sem abrir app/fiel, sem rede, sem dados reais. Fiel só leitura em
`~/Developer/summa/desk`.

## Progresso

- 17/12/2026 — li pedido, REGRAS, regras comuns e skills; confirmei as linhas
  da fiel e do porte e o commit que fixou a barra escura.
- 17/12/2026 — teste Rust novo da decisão pura escrito e rodado vermelho
  (1 falha: `Escura` ≠ `Sistema`).
- 17/12/2026 — implementação sem cor/aparência fixas no macOS; Rust verde
  (11/11), `npm test`, `npm run check` e `npm run verify:fidelidade` verdes.

## Linhas da fiel e do porte

### Fiel (`~/Developer/summa/desk`, só leitura)

- `title-bar-host.cjs:21-24` — `usesOverlayTitleBar(platform, env)` devolve
  `false` no `darwin` (o overlay próprio é só Windows/Linux, ou
  `SUMMA_SYSTEM_TITLEBAR=1`).
- `title-bar-host.cjs:33-34` — `titleBarOptions('darwin', {})` devolve `{}`:
  sem `titleBarStyle`, sem `titleBarOverlay`, sem `vibrancy`.
- `main.cjs:181` — a janela principal nasce com
  `...titleBarOptions(process.platform, process.env)` (nada no macOS) e
  `backgroundColor` por tema (`#191919`/`#f7f7f7`), que pinta o fundo do
  conteúdo, não a faixa do sistema.
- `main.cjs:175-177` — `nativeTheme` só é lido para o ícone do Dock/janela
  (`systemDark`/`updated`); `themeSource`/`setAppearance` não aparecem no
  código da fiel fora de `node_modules`.
- `src/state.mjs:407-413` — o tema claro/escuro das Configurações só troca
  `document.documentElement.dataset.theme` (e o `color-scheme` do CSS,
  `style.css:8,200-201`). Não muda a aparência nativa da janela.

Conclusão sobre o tema do app na fiel: o tema escolhido nas Configurações
**não** muda o `nativeTheme` nem a barra nativa. A barra padrão do Electron
(`{}`) segue a aparência do **sistema**: na varredura G4 local (sistema Dark)
ela apareceu 45,45,45 nos dois temas web; na revisão de campo do Devin (VM com
sistema Light, `REVISAO-DEVIN-PARIDADE.md:50`) apareceu branca nos dois temas
web, inclusive no escuro. O que se vê depende da aparência do sistema, não do
`data-theme` da página.

### Porte (antes desta fatia, commit `59f7462e`)

- `src-tauri/src/barra_titulo.rs:72` — `COR_BARRA_MACOS_ESCURA = (45,45,45)`.
- `src-tauri/src/barra_titulo.rs:77-79` — `barra_escura_fixa` só no
  `macos`/`darwin`.
- `src-tauri/src/barra_titulo.rs:155-171` — `aplicar_barra_escura_mac` chamava
  `fixar_aparencia_escura` e `set_background_color(45,45,45)`.
- `src-tauri/src/barra_titulo.rs:184-201` — `fixar_aparencia_escura` tirava o
  `FullSizeContentView`, punha `titlebarAppearsTransparent(true)` e
  `NSAppearanceNameDarkAqua` na `NSWindow`.
- `src-tauri/src/lib.rs` e `janela.rs` — a geometria descontava a delta da
  moldura introduzida por essa barra opaca.

## Por que o porte tinha fixado a barra escura

O commit `59f7462e` (14/12/2026, `RESULTADO-FIX-BARRA-TITULO.md`) leu a
varredura G4, feita com o sistema em Dark, e concluiu que a fiel era "sempre
45,45,45 nos dois temas web". O próprio relatório registrava a divergência da
VM do Devin (sistema Light: fiel branca nos dois temas) e deixava explícito que
a troca do sistema para Light no G4 não foi relida por nenhuma das engines.
A inferência correta das linhas da fiel é a oposta: a fiel não define cor nem
aparência; a barra é a padrão do sistema e segue a aparência do SO.

Além disso, o Tauri liga `FullSizeContentView` por padrão
(`TitleBarStyle::Visible`), o que deixava a faixa translúcida sobre a página e
fazia o porte seguir o tema web. A correção anterior "resolveu" isso fixando
`DarkAqua` e fundo 45, o que quebrava no sistema Light (barra escura no porte
contra barra clara da fiel, como no par de 17/12 no tema claro).

## O que mudou

- `src-tauri/src/barra_titulo.rs`
  - Removidos `COR_BARRA_MACOS_ESCURA`, `aplicar_barra_escura_mac` e
    `fixar_aparencia_escura` (nada de cor 45, `DarkAqua` ou
    `set_background_color`).
  - `barra_do_sistema(plataforma)` (linha 73) substitui `barra_escura_fixa`:
    só diz que o macOS usa a barra padrão do SO (fora do conteúdo), para a
    geometria.
  - Decisão pura nova `aparencia_da_barra(plataforma, tema_do_app, sistema)`
    (linhas 82-98): `Sistema` no macOS (em qualquer tema do app e com ou sem
    `SUMMA_SYSTEM_TITLEBAR=1`) e `Overlay` no Windows/Linux sem a variável;
    com `SUMMA_SYSTEM_TITLEBAR=1` fora do macOS também `Sistema`. O tema do
    app não altera a decisão, como o `nativeTheme` da fiel.
  - `aplicar_barra_do_sistema_mac` / `fixar_barra_padrao` (linhas 173-209):
    tira o `FullSizeContentView` e mantém `titlebarAppearsTransparent(false)`;
    **não** chama `setAppearance` nem pinta fundo — a `NSWindow` herda a
    aparência do sistema, como o Electron `{}` da fiel. O conteúdo web segue
    com o seu `data-theme`.
  - `aplicar_decoracoes` (linha 214) mantém o caminho Windows/Linux
    (`set_decorations(false)` no overlay; `SUMMA_SYSTEM_TITLEBAR=1` não mexe).
- `src-tauri/src/lib.rs` e `src-tauri/src/janela.rs`: só renomeação de
  `barra_escura_fixa` para `barra_do_sistema` e comentários; a geometria da
  janela com a barra padrão opaca (moldura maior que o conteúdo) continua
  igual, agora sem o nome "escura".
- `tests/casca-fatia-janela.test.mjs`: acompanha o nome
  `barra_titulo::barra_do_sistema`.
- Windows/Linux: comportamento inalterado (overlay próprio, cores/altura
  mandadas pelo renderer e validadas por `overlay_de`).

## Testes Rust (vermelho antes, verde depois)

Comando pela trava (`../comum/pesado.sh`, a partir de `summa-nativo/tauri`,
`CARGO_TARGET_DIR=~/Library/Caches/summa-nativo/target-tauri`,
`CARGO_HOME=/Volumes/Hd 1tb/summa-slices/cargo-home`):

```sh
../comum/pesado.sh cargo test --manifest-path src-tauri/Cargo.toml barra_titulo::testes_barra_titulo
```

Vermelho (decisão antiga ainda devolvendo barra escura no macOS):

```text
running 10 tests
test barra_titulo::testes_barra_titulo::macos_usa_barra_do_sistema_sem_aparencia_nem_cor_fixas_em_nenhum_tema ... FAILED

thread '...macos_usa_barra_do_sistema_sem_aparencia_nem_cor_fixas_em_nenhum_tema' panicked at src/barra_titulo.rs:400:13:
assertion `left == right` failed
  left: Escura
 right: Sistema

test result: FAILED. 9 passed; 1 failed; 0 ignored; 0 measured; 347 filtered out; finished in 0.00s
```

Verde (depois da correção):

```text
running 11 tests
test barra_titulo::testes_barra_titulo::barra_do_sistema_so_no_macos ... ok
test barra_titulo::testes_barra_titulo::macos_usa_barra_do_sistema_sem_aparencia_nem_cor_fixas_em_nenhum_tema ... ok
test barra_titulo::testes_barra_titulo::windows_e_linux_mantem_overlay_por_so_e_ambiente_sem_depender_do_tema ... ok
...
test result: ok. 11 passed; 0 failed; 0 ignored; 0 measured; 347 filtered out; finished in 0.00s
```

## Gates

Rodados em bash a partir de `summa-nativo/tauri` (worktree com
`node_modules` por symlink, sem `npm install`/`npm ci`):

- `npm test`:

  ```text
  ℹ tests 1039
  ℹ suites 9
  ℹ pass 1036
  ℹ fail 0
  ℹ cancelled 0
  ℹ skipped 3
  ℹ todo 0
  ```

- `npm run check`:

  ```text
  check: sintaxe ok em 402 arquivos.
  ```

- `npm run verify:fidelidade`:

  ```text
  verify:fidelidade: ok — 673 arquivos conferem com desk/src v1.5.3 (nenhum byte divergiu).
  ```

- Rust pela trava: 11 passed / 0 failed (acima).

## Lacunas

- A captura do par nos dois temas não foi feita nesta fatia (a orquestradora
  roda depois, sozinha, conforme o pedido); sem build e sem abrir app/fiel.
- Não verifiquei ao vivo a troca de aparência do sistema (Light/Dark) no app
  do porte nem na fiel; a leitura de que a barra segue o sistema vem das linhas
  da fiel, da revisão do Devin (VM Light) e da varredura G4 (sistema Dark),
  além do mecanismo do `NSWindow` sem `setAppearance`/fundo fixos.
- A independência do tema do app em relação à barra nativa foi verificada por
  leitura de código (`nativeTheme` só no ícone; tema só em `data-theme`), não
  por nova captura local nos dois temas.
- Windows/Linux não foram executados nesta máquina; o código do overlay e a
  decisão pura foram mantidos e cobertos por teste, sem mudança de
  comportamento.
- A barra da janela lateral desanexada (`mesa-sidechat`) não foi tocada, como
  antes; esta fatia é da janela principal.
- A troca de aparência do sistema no ato já era um limite de ambiente da G4
  (nem Electron nem WKWebView releram a preferência a tempo); não foi
  reavaliada aqui.
