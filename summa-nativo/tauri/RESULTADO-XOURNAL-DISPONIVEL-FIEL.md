# Resultado — xournal-disponivel-fiel (Conferir Xournal++ no compositor)

- Data: 2026-12-17 (America/Sao_Paulo).
- Worktree/branch/base: `/Volumes/Hd 1tb/summa-slices/barra-titulo-fiel`, `t3/xournal-disponivel-fiel`, base `summa-nativo/fase-1` `eafc0256`.
- Pedido: `/Volumes/Hd 1tb/summa-slices/orq5/pedido-xournal-disponivel-fiel.md` + `summa-nativo/REGRAS.md` + `/Volumes/Hd 1tb/summa-slices/orq3/regras-comuns.md`.
  Skills lidas: `principle-fix-root-causes`, `principle-attack-the-premise`, `principle-test-behavior-not-implementation`, `deslop`.
- Fiel lida só em `~/Developer/summa/desk` e na cópia isolada do par em `~/Library/Caches/summa-nativo/ref153` (mesma árvore usada por `par-checkbox-real.sh`; sem `visual-check/windows` e sem `install-source.json`).
- Sem subagentes, sem stash, sem push, sem trailer, sem build, sem abrir app/fiel/rede; nenhum dado real tocado.
- Commit local de código/testes: `6b2b17db8b9528bb663128e4585a642960801445`
  ("summa-nativo: Conferir no macOS segue a regra fiel do helper visual-check/windows (xournal-disponivel-fiel)").
  Este RESULTADO vai no commit seguinte, só de documento; o hash final da branch é o `git log -1`.

## 1. Como a fiel decide e o que muda no botão (linhas lidas)

O botão do print é o `#check` (`id: "check"`, `aria-label: "Conferir Xournal++"` no despejo
`estado-travado-fiel-claro.json` e `estado-travado-porte-claro.json`). A disponibilidade dele na fiel é a
**disponibilidade de captura de janela**, não a detecção do executável do Xournal++:

- `desk/main.cjs:74` — `const deskDir=__dirname;` (na cópia isolada, `ref153`).
- `desk/main.cjs:90` — `TEST_MODE=process.env.DESK_TEST==='1'`.
- `desk/main.cjs:146` — `wireBootHosts({..., deskDir, testMode: TEST_MODE, ...})`.
- `desk/src/boot-host.mts:236` — `captureHelper()` procura, nesta ordem,
  `path.join(bootDeskDir,'..','visual-check','windows')` e `path.join(installRoot(),'visual-check','windows')`
  com `fs.existsSync`.
- `desk/config.cjs:33-36` — `installRoot()` lê `install-source.json` (se houver `path`) ou devolve `path.resolve(dir,'..')`
  (o pai de `desk/`). Não usa `HOME` nem `PATH`.
- `desk/src/boot-host.mts:239` — `windowCaptureAvailable()` =
  `(testMode && !!LEARNING_DESK_CAPTURE_FIXTURE) || process.platform==='win32' || (process.platform==='darwin' && !!captureHelper())`.
  Ou seja: no macOS, **exige o helper `visual-check/windows`**; no Windows, sempre pode (PowerShell do sistema);
  nos demais sistemas, não. A costura de teste da fiel só vale com `DESK_TEST=1` e fixture não vazia.
- `desk/src/boot-host.mts:244-245` — `captureAvailable()` = `windowCaptureAvailable() || ambitusLinked()`;
  `captureAvailabilityPayload()` leva `{captureAvailable, windowCaptureAvailable, ambitusLinked}`.
- `desk/src/boot-ipc-host.mts:107` — o payload inicial/sessão publica `captureAvailable: deps.captureAvailable()`.
- `desk/src/state.mjs:276` — `conferirEnabled()` = `S.captureOk && !S.busy`.
- `desk/src/state.mjs:290-291` e `:522` — `S.captureOk = !!data.captureAvailable` (no `applyCaptureAvailability` e no `loadCourse`).
- `desk/src/state.mjs:310` — `el.disabled = !conferirEnabled()`.
- `desk/src/state.mjs:316` — `el.title = S.captureOk ? conferirHintText(!!S.busy, app) : t('check.unavailable', {label: ...})`.
- `desk/src/locales/pt-BR.json:465` — `check.hint.default` = `"Anexar a captura do Xournal++ à mensagem ({shortcut})"`.
- `desk/src/locales/pt-BR.json:469` — `check.unavailable` = `"{label} indisponível neste computador"`.
- `desk/bundle-runtime.cjs:120-124` — o `.app` instalado copia `visual-check/windows` para
  `Contents/Resources/visual-check/windows`; `scripts/visual-helper.mjs` gera esse binário fora do git.

### Premissa testada e rejeitada (executável/PATH/plugins)

O pedido sugeria que o botão pudesse depender do executável do Xournal++ (PATH, pasta de plugins, `HOME`).
Testado no código da fiel: `src/state.mjs` não lê `xournalPath` para o `#check`; `S.captureOk` vem só de
`captureAvailable` (captura de janela ou Ambitus). O que existe de Xournal++ no código é outra coisa:

- `src/xournal-path.mts:12-20` — `linuxXournalPath` procura `xournalpp` em diretórios absolutos do `PATH` e
  em `/usr/local/bin`, `/usr/bin`, `/snap/bin`, `~/.local/share/flatpak/exports/bin/com.github.xournalpp.xournalpp`
  (o `home` vem de `os.homedir()`, então o `HOME` isolado muda só esse candidato) e `/var/lib/flatpak/...`,
  exigindo `X_OK` e arquivo comum. É chamado só no Linux por `src/desk-boot-config.mts:25-26`
  (`process.platform==='linux' && !config.xournalPath`).
- `src/study/xournal-menu.mjs:8-10` — `xournalMenuAvailable` só esconde o item de menu em `win32`/`linux` sem
  `xournalPath`; no `darwin` devolve `true` (salvo `config.desk.xournal===false`).
- `components.cjs:68-69` — `xournalTarget` usa `xournalPath` ou `/Applications/Xournal++.app` só para o painel
  de versão; `notebook-leftovers.cjs:221` (`xournalPluginDirs`) é limpeza de pastas de plugin, não o botão.
- O modo isolado de `scripts/isolamento-captura.mjs` isola `HOME`/`TMPDIR`/`XDG_*`/`--user-data-dir`, mas
  `captureHelper()` da fiel não consulta nada disso: consulta o pai de `deskDir` e `installRoot()`.

## 2. Como o porte decide (Rust e shim)

- `src-tauri/src/conferir.rs:97-164` (novo):
  - `raizes_helper_visual_check()` (`:103-116`) procura as duas raízes equivalentes às da fiel:
    a pasta irmã do código (`src-tauri/..`, como `desk/..` na fiel, via `CARGO_MANIFEST_DIR`) e a pasta de
    recursos do bundle macOS (`Contents/Resources`, irmã de `Contents/MacOS`, como no `.app` da fiel).
  - `helper_visual_check_em(raizes)` (`:118-122`) confere `exists()` de `<raiz>/visual-check/windows`
    (o `fs.existsSync` da fiel, inclusive pasta).
  - `capturar_disponivel_em(plataforma, fixture, helper_macos)` (`:132-150`) é a decisão pura: fixture
    `"0"`→false, `"1"`→true; `windows`→true; `macos`→`helper_macos`; demais→false.
  - `capturar_disponivel()` (`:152-154`) lê `SUMMA_NATIVO_CAPTURA_FIXTURE` e chama
    `capturar_disponivel_de(fixture)` (`:159-164`), que calcula `helper_macos` só no macOS e delega à
    decisão pura.
- `src-tauri/src/lib.rs:433` e `:482` — `ConfigCasca.capturar_disponivel = conferir::capturar_disponivel()`
  (exposto por `casca_config`); `:1825` — mesmo valor no menu nativo inicial.
- `src-tauri/src/conferir.rs:827` — `StatusGlobal.capture_available = capturar_disponivel()`; `:853` —
  `deve_registrar_global(..., capturar_disponivel(), ...)` para o atalho global.
- `casca-real/shim-boot.mjs:188,213,221` — guarda o `configCasca` lido de `casca_config`;
  `:606-607` — payload inicial `captureAvailable: tutor && (configCasca?.capturarDisponivel === true || ponteAmbitus.linked())`,
  `windowCaptureAvailable: configCasca?.capturarDisponivel === true`;
  `:4271-4272` e `:4367-4368` — mesmos campos nos payloads de sessão/connect;
  `:458` — `capturarDisponivel` no pedido de menu; `:1493-1504` e `:4679` — global e conferir-shim;
  `casca-real/conferir-shim.mjs:249,256` — status do atalho global usa `capturaDisponivel()`.
- O renderer é a cópia byte-fiel de `casca-real/src` (conferida por `verify:fidelidade`): `casca-real/src/state.mjs:276,291,310,316,522`
  tem a mesma regra de disabled/título. O shim só transporta o booleano; nenhuma mudança de shim/casca.html foi necessária.

## 3. Causa da divergência no par (mesma máquina, mesmo isolamento)

- **Fiel (17/12, árvore isolada `~/Library/Caches/summa-nativo/ref153`)**: `bootDeskDir` é `ref153`;
  `captureHelper()` testa `~/Library/Caches/summa-nativo/visual-check/windows` (pai de `ref153`) e
  `installRoot()/visual-check/windows`; sem `install-source.json`, `installRoot()` é o mesmo pai. O helper
  compilado não está nessa árvore (é binário fora do git, só copiado para `Contents/Resources` no `.app` da fiel):
  ambos os caminhos estão ausentes → `windowCaptureAvailable()` é `false` no macOS; sem Ambitus ligado,
  `captureAvailable()` é `false` → `S.captureOk=false` → `#check.disabled=true` e
  `title="Conferir Xournal++ indisponível neste computador"`, cor desabilitada `rgb(100,100,100)`.
  (Na árvore-fonte completa `~/Developer/summa/desk`, o pai `~/Developer/summa/visual-check/windows` existe,
  então lá a regra dá `true` — prova de que o `HOME`/`PATH` isolados não são a causa.)
- **Porte (binário antigo)**: `capturar_disponivel_de(None)` caía em `cfg!(any(target_os = "macos", target_os = "windows"))`
  = `true` no macOS, sem olhar o helper. O shim recebia `capturarDisponivel:true`, com tutor ativo
  (`SUMMA_NATIVO_TUTOR_FAKE=1`) publicava `captureAvailable:true` → `S.captureOk=true` →
  `#check` habilitado com `title="Anexar a captura do Xournal++ à mensagem (⌘⇧C)"` e cor `rgb(82,82,82)`.
- **Qual lado estava certo pela regra da fiel**: a fiel. Sem `visual-check/windows` na árvore, a captura de
  janela está indisponível e o botão deve ficar desabilitado com o título de indisponível. As causas sugeridas
  "porte procura em mais lugares" e "HOME/PATH escondem o app instalado" não se aplicam; a causa real é
  **o porte não aplicar a mesma regra do helper** (terceira hipótese). O porte agora aplica a regra no mesmo
  ambiente: árvore/bundle sem helper → `false` como a fiel isolada; árvore/bundle com helper → `true` como a
  fiel-fonte/empacotada; Windows continua `true` (PowerShell) e Linux `false`.

## 4. O que mudou

1. `summa-nativo/tauri/src-tauri/src/conferir.rs`
   - Nova decisão pura `capturar_disponivel_em(plataforma, fixture, helper_macos)` com a regra fiel.
   - `raizes_helper_visual_check()` + `helper_visual_check_em(raizes)` procuram `visual-check/windows` nas
     raízes equivalentes (`src-tauri/..` e `Contents/Resources` do bundle macOS).
   - `capturar_disponivel_de(fixture)` passa plataforma e `helper_macos` à decisão pura; sem fixture, macOS
     deixa de ser `true` fixo e passa a exigir o helper.
   - Testes Rust novos: `decisao_pura_segue_a_regra_da_fiel` (matriz com ambiente fake: macOS sem/com helper,
     Windows, Linux, fixture `0`/`1`/valor estranho), `helper_visual_check_em_raiz_falsa` (tempdir com e sem
     `visual-check/windows`), `sem_helper_macos_fica_indisponivel`; `fixture_forca_o_estado_anunciado` ajustado
     à nova regra.
2. `summa-nativo/tauri/tests/casca-b11-conferir-disponibilidade.test.mjs`
   - Fiação atualizada para a regra nova (sem o `cfg!(macos || windows)` antigo); texto de plataforma mantido.
3. `summa-nativo/tauri/tests/casca-fix-pastas-fixture.test.mjs`
   - Fiação de `_de`/decisão pura e do teste Rust `fixture_forca_o_estado_anunciado` atualizada.
4. `summa-nativo/tauri/scripts/provar-tauri-xournal-e2e.mjs`
   - A prova de app real do porte passa a semear `SUMMA_NATIVO_CAPTURA_FIXTURE: '1'` (o mesmo papel do
     `DESK_TEST=1` + `LEARNING_DESK_CAPTURE_FIXTURE` da `provar-fiel-xournal-e2e.mjs`), porque a árvore/app
     do porte sem helper agora segue a fiel e nasce indisponível no macOS.
5. Sem mudança em `casca-real/shim-boot.mjs`, `casca-real/conferir-shim.mjs`, `casca-real/src/` ou `casca.html`
   (renderer/shim já propagavam fielmente o booleano); sem `ESTADO.md`/`PARIDADE.md`.

## 5. Vermelho e verde reais (Rust pela trava)

Ambiente dos dois: `cd summa-nativo/tauri && CARGO_HOME="/Volumes/Hd 1tb/summa-slices/cargo-home" CARGO_TARGET_DIR="$HOME/Library/Caches/summa-nativo/target-tauri" ../comum/pesado.sh cargo test --manifest-path src-tauri/Cargo.toml conferir`.

- **Vermelho (antes da regra fiel, função pura só com a regra antiga de plataforma, teste novo já escrito)**
  - Log: `/private/var/folders/fm/lz1skly97bd4xw55p7hr9ytr0000gn/T/opencode/xournal-disponivel-vermelho.log`.
  - Saída: `test result: FAILED. 10 passed; 1 failed; 0 ignored; 0 measured; 347 filtered out; finished in 0.00s`
  - Falha: `decisao_pura_segue_a_regra_da_fiel ... FAILED`, panic
    `macOS sem helper visual-check/windows é indisponível como a árvore isolada da fiel`
    (`capturar_disponivel_em("macos", None, false)` devolvia `true`).
- **Verde (depois de aplicar a regra fiel)**
  - Log: `/private/var/folders/fm/lz1skly97bd4xw55p7hr9ytr0000gn/T/opencode/xournal-disponivel-verde.log`.
  - Saída: `test result: ok. 11 passed; 0 failed; 0 ignored; 0 measured; 347 filtered out; finished in 0.00s`
    (inclui `decisao_pura_segue_a_regra_da_fiel`, `helper_visual_check_em_raiz_falsa`,
    `sem_helper_macos_fica_indisponivel`, `fixture_forca_o_estado_anunciado`); binário `main.rs`:
    `0 passed; 0 failed`.
- Testes JS alvo (`node --test tests/casca-b11-conferir-disponibilidade.test.mjs tests/casca-fix-pastas-fixture.test.mjs`):
  `tests 7`, `pass 7`, `fail 0` (executado antes da rodada final do `npm test`).

## 6. Gates finais

- `bash -c 'npm test'` (em `summa-nativo/tauri`, symlink de `node_modules` da fase-1 preservado):
  log `/private/var/folders/fm/lz1skly97bd4xw55p7hr9ytr0000gn/T/opencode/xournal-disponivel-npm-test-final.log`;
  `tests 1057`, `suites 9`, `pass 1054`, `fail 0`, `cancelled 0`, `skipped 3`, `todo 0` (saída 0).
- `npm run check`: `check: sintaxe ok em 403 arquivos.` (saída 0).
- `npm run verify:fidelidade`: `verify:fidelidade: ok — 673 arquivos conferem com desk/src v1.5.3 (nenhum byte divergiu).` (saída 0).
- Rust: `cargo test --manifest-path src-tauri/Cargo.toml conferir` pela trava (acima): 11 passed, 0 failed
  (vermelho antes e verde depois reais registrados); `CARGO_TARGET_DIR=$HOME/Library/Caches/summa-nativo/target-tauri`,
  `CARGO_HOME=/Volumes/Hd 1tb/summa-slices/cargo-home`.
- Gerador de `casca.html`: **não rodado** porque o shim não mudou (nenhum arquivo de `casca-real/` ou `casca.html` alterado);
  a segunda passagem "shim inalterado" não se aplica.
- Carga/disco antes dos gates Rust: load 1 min 5.27 (< 7), `/` com 24.859.292 KiB livres (≥ 14.648.438 KiB);
  ao fim: `uptime` load 2.08, `df -k /` 24.788.736 KiB livres.
- Nenhum processo de app/fiel/build iniciado pela fatia; nenhum dado real aberto.

## 7. Lacunas e decisões

- **Recaptura do par não rodada** (proibido build/abrir app nesta fatia): a orquestradora precisa reconstruir o
  `.app` e repetir `capturar-par-plano-checkbox.mjs` para confirmar que o `#check` do porte ficou idêntico
  (`disabled`, título `"Conferir Xournal++ indisponível neste computador"`, cor `rgb(100,100,100)`).
- **As outras divergências do relatório do par não são desta fatia**: os 44 itens de
  `estado-travado-claro-estrutural.txt` incluem `input` do Plano (`appearance`/bordas/raio, 27 linhas de estilo),
  além do diff numérico `oklab` de 6 casas no 3º botão; `#check` era `1 ATTR + 15 ESTILO` (attr title/color e
  cor herdada de svg/svg paths/circle/span). Só a causa do `#check` foi tratada aqui; o restante é de outras fatias
  (checkbox do Plano/`oklab`), não tocado.
- **Helper no porte**: o porte substitui o helper por captura nativa em Rust, mas a paridade da fiel exige o
  arquivo `visual-check/windows`. Por isso, em árvore/bundle sem helper, o porte agora anuncia indisponível
  (igual à fiel isolada). Se uma prova de app real no macOS precisar do botão habilitado sem helper, use
  `SUMMA_NATIVO_CAPTURA_FIXTURE=1` (feito na `provar-tauri-xournal-e2e.mjs`) ou coloque o helper em
  `summa-nativo/tauri/visual-check/windows` / `Summa.app/Contents/Resources/visual-check/windows`.
  Em particular, o `.app` empacotado deste repo não inclui `visual-check/windows`; um porte instalado sem helper
  ficará indisponível no macOS pela regra paritária.
- A costura `SUMMA_NATIVO_CAPTURA_FIXTURE` mantém a semântica já existente no porte (`"0"` desliga, `"1"` liga,
  outro/ausente cai na regra), usada pelos harnesses G4/opencode; não foi trocada pela semântica truthy da
  `LEARNING_DESK_CAPTURE_FIXTURE` da fiel para não quebrar as sementes `'0'` existentes.
- Campo Windows/Linux não exercitado nativamente nesta máquina; a decisão pura cobre os dois e o CI compila
  os ramos por SO. `casca-real/src` e `casca.html` intocados; `ESTADO.md`, `PARIDADE.md`, `scripts/semente-*`,
  `scripts/guarda-sementes*` e `scripts/estado-travado/` intocados.
