# Resultado — instaladores (Etapa A.3, Tauri 2)

O que foi gerado e verificado de verdade em cada sistema, com as saídas dos
comandos. Build pesado só pela trava `../comum/pesado.sh`, com
`CARGO_TARGET_DIR=$HOME/Library/Caches/summa-nativo/target-tauri`.
Nenhuma credencial foi inventada e nenhuma chave/identidade nova foi gerada.

| Sistema | Instalador gerado aqui | Verificado rodando |
|---|---|---|
| macOS (arm64) | `.app` + `.dmg` **assinados** com a identidade local | Sim: cópia saída do `.dmg`, `primeira_pintura` + `primeira_pagina_pdf` |
| Windows | Não (cross bloqueado, §2) | Não |
| Linux | Não (cross bloqueado, §3) | Não (declaração no §5) |

## 1. macOS: assinado daqui, notarização provadamente ausente

Pré-condições conferidas na máquina (10 dez 2026, carga ~2,4–3,3):

```text
$ security find-identity -v -p codesigning
  1) 0F13219B23654DB91ACE73FD6DD4B0DF1E85BEF8 "Learning Canvas Code Signing"
     1 valid identities found
```

Notarização não pôde rodar — ausência provada, não suposta:

```text
$ xcrun notarytool history
Error: Must provide credentials.
See the 'store-credentials' command, App Store Connect API arguments for
Team Keys (--key, --key-id, --issuer), and Individual Keys (--key, --key-id),
or app-specific password arguments (--apple-id, --password, --team-id).

$ security find-generic-password -a "notarytool" -s "AC_PASSWORD"
security: SecKeychainSearchCopyNext: The specified item could not be found in the keychain.
```

E o próprio bundler confirmou no build (§1.2): `Warn skipping app
notarization, no APPLE_ID & APPLE_PASSWORD & APPLE_TEAM_ID or APPLE_API_KEY &
APPLE_API_ISSUER & APPLE_API_KEY_PATH environment variables found`.

**O que falta exatamente para notarizar** (nenhum dos três existe aqui):
uma conta Apple ID inscrita no Apple Developer Program; uma
*app-specific password* dessa conta para o `notarytool` (ou, no caminho
alternativo, a chave `.p8` da App Store Connect com key-id e issuer);
e o Team ID (10 caracteres) dessa conta. Falta também um certificado
*Developer ID Application* emitido pela Apple no keychain: a identidade
local não tem `TeamIdentifier` (ver `codesign -dv` abaixo), então mesmo
com a credencial o `spctl` tende a rejeitar até assinar com Developer ID.
Com as variáveis `APPLE_ID`/`APPLE_PASSWORD`/`APPLE_TEAM_ID` presentes no
ambiente, o mesmo script abaixo notariza e faz staple sem mudar código.

### 1.1 Configuração de assinatura

- `src-tauri/tauri.macos.conf.json` (arquivo de plataforma, mesclado
  automaticamente no macOS): `bundle.macOS.signingIdentity` =
  `"Learning Canvas Code Signing"`, `minimumSystemVersion` `"11.0"` e
  `entitlements` → `src-tauri/Entitlements.plist` (só
  `com.apple.security.network.client`, para a saída https do GeoGebra sob
  hardened runtime; validado com `plutil -lint`).
- `src-tauri/tauri.conf.json`: `bundle.targets` `"all"` (no macOS =
  app+dmg; no Windows = NSIS/MSI; no Linux = deb/AppImage/rpm),
  `category`/`publisher`, e `bundle.windows.webviewInstallMode`
  `downloadBootstrapper` silencioso para o CI Windows.
- `scripts/build-macos-assinado.sh`: resolve a identidade
  (`$APPLE_SIGNING_IDENTITY` > identidade local se existir > `"-"` ad-hoc),
  confere o disco (para abaixo de 25 GB livres), lista o que falta para
  notarizar, limpa variáveis vazias vindas de CI e roda o `tauri build`
  pela trava com `--config` de override. É o mesmo script no Mac local e
  no runner macOS do workflow (§4).

### 1.2 Build e verificações (saídas reais)

Comando: `scripts/build-macos-assinado.sh` (disco 27.130.784 KiB livres,
identidade resolvida, notarização pulada pelos motivos acima). Trechos:

```text
assinatura: APPLE_SIGNING_IDENTITY=Learning Canvas Code Signing
notarizacao: NAO executada; faltam no ambiente: APPLE_ID APPLE_PASSWORD APPLE_TEAM_ID
    Finished `release` profile [optimized] target(s) in 25.21s
     Signing with identity "Learning Canvas Code Signing"
Signing /.../release/bundle/macos/Summa Nativo Tauri.app: replacing existing signature
    Warn skipping app notarization, no APPLE_ID & APPLE_PASSWORD & APPLE_TEAM_ID or APPLE_API_KEY & APPLE_API_ISSUER & APPLE_API_KEY_PATH environment variables found
     Signing with identity "Learning Canvas Code Signing"
Signing /.../release/bundle/dmg/Summa Nativo Tauri_0.1.0_aarch64.dmg
    Finished 2 bundles at:
        .../bundle/macos/Summa Nativo Tauri.app (14.42 MiB)
        .../bundle/dmg/Summa Nativo Tauri_0.1.0_aarch64.dmg (6.24 MiB)
```

`.dmg` novo: 6.541.784 bytes, sha256
`1953e64330b07b0fa6dd2b440e5b600314137ef7ba93076d62d03b554cbad7a6`
(antes, sem assinatura: 6.606.975 bytes, `c7d9c08c…`).

`scripts/verificar-macos.sh` sobre os artefatos (exit 0 no portão
`codesign --verify`):

```text
.../Summa Nativo Tauri.app: valid on disk
.../Summa Nativo Tauri.app: satisfies its Designated Requirement   (exit=0)
.../Summa Nativo Tauri_0.1.0_aarch64.dmg: valid on disk
.../Summa Nativo Tauri_0.1.0_aarch64.dmg: satisfies its Designated Requirement (exit=0)

codesign -dvvv app:  Authority=Learning Canvas Code Signing
                     Signed Time=10 Dec 2026 at 20:41:55
                     flags=0x10000(runtime)   TeamIdentifier=not set
codesign -dvvv dmg:  Authority=Learning Canvas Code Signing
                     Signed Time=10 Dec 2026 at 20:42:15
                     TeamIdentifier=not set

spctl -a -t exec/--context context:primary-signature app:
  ... rejected    origin=Learning Canvas Code Signing   (exit=3)
spctl -a -t open/--context context:primary-signature dmg:
  ... rejected    origin=Learning Canvas Code Signing   (exit=3)
xcrun stapler validate app/dmg:
  does not have a ticket stapled to it.                   (exit=65)
```

Leitura honesta: assinatura íntegra e verificável (app e dmg), mas
Gatekeeper rejeita porque não há notarização — e a identidade local não é
um certificado Developer ID da Apple (`TeamIdentifier=not set`). Este
`.app`/`.dmg` abre no próprio Mac que assinou; num terceiro, o usuário
precisaria do fluxo de quarentena (abrir mesmo assim) ou da notarização.

### 1.3 Prova do `.dmg`: montar, copiar, lançar a cópia

`scripts/provar-dmg.sh` monta o `.dmg` somente-leitura, copia o `.app`
para uma pasta temporária nova, desmonta, lança **o binário da cópia**
(com o PDF sintético, `SUMMA_NATIVO_MEDIR=1`) e mata o processo que ele
abriu. Saída real:

```text
dmg: .../target-tauri/release/bundle/dmg/Summa Nativo Tauri_0.1.0_aarch64.dmg
app copiado do dmg: /tmp/summa-dmg-prova.SCP184/copia/Summa Nativo Tauri.app
binario lancado: /tmp/summa-dmg-prova.SCP184/copia/Summa Nativo Tauri.app/Contents/MacOS/summa-nativo-tauri
--- stdout do binario copiado
{"evento":"primeira_pintura","epoch_ms":1796946159732}
{"evento":"primeira_pagina_pdf","epoch_ms":1796946159848}
prova ok: primeira_pintura emitido pelo binario copiado do dmg
```

O app que rodou é o extraído do `.dmg` (caminho `/tmp/summa-dmg-prova.…`),
não o da pasta de build. Depois da prova: pasta temporária removida,
`pgrep -fl summa-nativo-tauri` vazio, nenhum dmg do Summa montado
(`hdiutil info`). A linha no stderr
(`sandbox_extension_issue_file_to_process failed … Operation not permitted`)
é aviso do ambiente ao lançar app copiado em `/tmp`; não impediu o boot
nem os dois eventos do contrato.

## 2. Windows: cross tentado daqui, bloqueado no recurso/linker

Sondas antes de tentar (`command -v`): `link.exe`, `clang-cl`, `lld-link`,
`llvm-mingw`, `cargo-xwin`, `xwin`, `x86_64-w64-mingw32-gcc` e `llvm-rc`
todos **ausentes**; só há o clang da Apple. Instalei o alvo Rust
(`rustup target add x86_64-pc-windows-msvc`, custo medido: 141.500 KiB de
espaço livre, 121.284 KiB em disco) e rodei pela trava:

```sh
CARGO_TARGET_DIR=.../target-tauri ../comum/pesado.sh \
  cargo check --target x86_64-pc-windows-msvc --manifest-path src-tauri/Cargo.toml
```

Resultado (exit 101): o grafo do alvo resolveu e compilou até o build
script do próprio crate falhar ao gerar o recurso Windows:

```text
error: failed to run custom build command for `summa-nativo-tauri v0.1.0`
  thread 'main' panicked at tauri-winres-0.3.7/src/lib.rs:598:14:
  called `Result::unwrap()` on an `Err` value: NotAttempted("llvm-rc")
```

E o bundler, neste host, nem aceita os alvos (exit 2):

```sh
./node_modules/.bin/tauri build --target x86_64-pc-windows-msvc --bundles nsis msi
# error: invalid value 'msi' for '--bundles [<BUNDLES>...]'
#   [possible values: ios, app, dmg]
```

Mesmo com `llvm-rc`, faltariam `link.exe` + bibliotecas do Windows SDK
(MSVC ou `cargo-xwin`/`xwin`, que baixam o SDK — GBs). O `cargo check`
ainda derrubou o disco livre a 25.624.600 KiB (24,43 GiB, abaixo do piso
de 25 GB): parei, apaguei a subpasta cross (188 MiB) e os subdiretórios de
`debug/build` criados só por esta tentativa, removi o alvo do rustup e
restaurei 26.863.160 KiB livres antes de seguir. **Nenhum `.exe`/NSIS/MSI
foi gerado aqui.** O caminho que produz é o runner Windows do workflow
(§4), já com `webviewInstallMode: downloadBootstrapper` no config;
assinatura lá exige o secret `WINDOWS_CERTIFICATE_THUMBPRINT` com
certificado instalado — sem ele, sai sem assinar e o SmartScreen avisará
(fluxo não executado).

## 3. Linux: cross tentado daqui, bloqueado no sysroot GTK/WebKitGTK

Sondas: `x86_64-linux-gnu-gcc`/`-cc` ausentes;
`pkg-config --modversion webkit2gtk-4.1` → `Package 'webkit2gtk-4.1' not
found` (exit 1). O `gtk+-3.0` que o Homebrew expõe neste Mac
(3.24.52) é biblioteca macOS, não sysroot do alvo — não serve de base
para o cross. Instalei o alvo (`rustup target add
x86_64-unknown-linux-gnu`, custo medido: 164.396 KiB de espaço livre,
164.300 KiB em disco) e rodei pela trava:

```sh
CARGO_TARGET_DIR=.../target-tauri ../comum/pesado.sh \
  cargo check --target x86_64-unknown-linux-gnu --manifest-path src-tauri/Cargo.toml
```

Resultado (exit 101), nos build scripts `-sys` do GTK, antes de qualquer
link:

```text
warning: glib-sys@0.22.11: pkg-config has not been configured to support cross-compilation.
error: failed to run custom build command for `glib-sys v0.22.11`
  cargo:warning=pkg-config has not been configured to support cross-compilation.
  Install a sysroot for the target platform and configure it via
  PKG_CONFIG_SYSROOT_DIR and PKG_CONFIG_PATH, or install a
  cross-compiling wrapper for pkg-config and set it via PKG_CONFIG environment variable.
(igual em gobject-sys@0.22.9)
```

E o bundler neste host: `tauri build --target x86_64-unknown-linux-gnu
--bundles deb appimage rpm` → exit 2, `invalid value 'deb' …
[possible values: ios, app, dmg]`. Limpeza igual à do Windows: subpasta
cross e artefatos de `debug/build` da tentativa removidos, alvo removido
do rustup, disco restaurado a 26.787.520 KiB livres. **Nenhum
AppImage/deb/rpm foi gerado aqui**; o caminho é o runner Linux do
workflow (§4), onde o sysroot é o do próprio Ubuntu.

## 4. Workflow de CI (pronto, não disparado)

Arquivo: `.github/workflows/summa-nativo-tauri-builds.yml` (único arquivo
novo na raiz; **nenhum push foi feito**). Gatilhos: `workflow_dispatch` e
push tocando `summa-nativo/tauri/**`, `comum/pesado.sh` ou o próprio
workflow. Matriz `fail-fast: false`, cache do target por SO/chave do
`Cargo.lock`, upload de artefatos com `if-no-files-found: error`:

| Runner | Bundles | Artefatos |
|---|---|---|
| `macos-14` | `app dmg` (via `scripts/build-macos-assinado.sh`) | `.app`, `.dmg` |
| `windows-latest` | `nsis msi` | `*.exe` (NSIS), `*.msi` |
| `ubuntu-24.04` | `deb appimage rpm` | `*.deb`, `*.AppImage`, `*.rpm` |

O passo Linux instala o sysroot que faltou aqui
(`libwebkit2gtk-4.1-dev`, `libgtk-3-dev`, `libayatana-appindicator3-dev`,
`librsvg2-dev`, `libxdo-dev`, `libssl-dev`, `patchelf`). Assinatura fica
documentada no cabeçalho do workflow e num passo que só imprime os
secrets ausentes: macOS assina/notariza com
`APPLE_SIGNING_IDENTITY`/`APPLE_ID`/`APPLE_PASSWORD`/`APPLE_TEAM_ID`
(certificado Developer ID importado antes do build, passo que não
escrevi porque exige a credencial que não existe); Windows assina com
`WINDOWS_CERTIFICATE_THUMBPRINT`. Variável de secret vazia é removida do
ambiente antes do build, para o bundler pular a assinatura em vez de
tentar com valor vazio — mesmo cuidado no script macOS.

Validação sem rodar: `actionlint` **não está disponível** nesta máquina
(sonda: `command -v actionlint` → ausente); a sintaxe foi conferida com
`ruby -ryaml` (`YAML.load_file` OK; matriz com os 3 rótulos macos/windows/
linux, 14 passos) e por revisão cuidadosa das chaves e dos `if:` por SO.
Declarado como limite: nada foi executado em CI nem disparado por push —
a primeira execução real pode expor ajustes de runner (ex.: importação
de certificado, nomes de artefato), que só aparecem rodando.

## 5. Declaração Linux/WebKitGTK (o que vale e o que não vale)

**Foi verificado:**

- O mesmo frontend e o mesmo Rust compilam e rodam no macOS em WKWebView
  (build §1, boot §1.3, e a medição da fase 0 no README).
- Para o alvo Linux, o grafo de dependências resolveu e os build scripts
  `-sys` do GTK rodaram até o ponto exato da §3 — ou seja, as crates
  (`webkit2gtk-sys 3.1.0`, `gtk-sys`, `soup3-sys`…) baixaram e o erro não
  é de versão de crate, é de sysroot ausente neste host.
- Da etapa A.2 (não re-testado aqui): o `tauri-driver` responde
  "not supported on this platform" no macOS e só serve Linux/Windows —
  ver `testes-janela/TENTATIVA-DRIVER.md`. Se um dia houver um binário
  Linux, o WebDriver é o caminho de teste de janela que falta no Mac.

**Não foi verificado (nada disto pode ser lido dos números do macOS):**

- **Nenhum binário Linux rodou aqui** — nem compilou/linkou (§3), nenhum
  instalador Linux foi gerado, nenhuma janela WebKitGTK abriu. Os tempos
  de partida/memória do README são do WKWebView e não transferem.
- O WebKitGTK (webkit2gtk-4.1 + JavaScriptCore) é **outro motor** que o
  WKWebView, embora da mesma família WebKit: CSS, APIs JS, workers e
  canvas podem divergir em versão e em comportamento. O precedente
  concreto é a scrollbar: no WKWebView a scrollbar clássica ocupou 17 px
  e derrubou o salto "impressa 700" por 16 páginas até o fix (README,
  §"O que quebrou no WKWebView"); no WebKitGTK as scrollbars overlay do
  ambiente Linux podem dispensar essa reserva ou quebrá-la de outro
  jeito. O worker de módulo do pdf.js, `Intl.Segmenter`, KaTeX e o
  iframe do GeoGebra (https, sandbox) só foram exercitados no WKWebView.
- Pelo mesmo motivo, o Windows (WebView2/Chromium) também não está
  verificado por execução: só o bloqueio de toolchain da §2 está provado.

## 6. Arquivos desta etapa e reprodução

Novos: `scripts/build-macos-assinado.sh`, `scripts/verificar-macos.sh`,
`scripts/provar-dmg.sh`, `src-tauri/tauri.macos.conf.json`,
`src-tauri/Entitlements.plist`, `RESULTADO-INSTALADORES.md` e
`.github/workflows/summa-nativo-tauri-builds.yml`. Alterado:
`src-tauri/tauri.conf.json` (bundle `all` + `windows.webviewInstallMode`).

Reproduzir o macOS assinado (Mac com a identidade no keychain):

```sh
cd summa-nativo/tauri && npm ci
./scripts/build-macos-assinado.sh   # assina .app + .dmg pela trava
./scripts/verificar-macos.sh        # codesign --verify (portao) + spctl/stapler
./scripts/provar-dmg.sh             # monta o .dmg, copia, lanca a copia, exige primeira_pintura
```

Os artefatos ficam fora do repo, em
`$HOME/Library/Caches/summa-nativo/target-tauri/release/bundle/`, como
mandam as REGRAS. Alvos rustup temporários (Windows/Linux) foram removidos
ao fim de cada tentativa; só `aarch64-apple-darwin` permanece instalado.
