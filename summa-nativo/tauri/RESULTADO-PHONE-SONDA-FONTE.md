# RESULTADO — Sonda de fonte do popover do QR (fatia phone-sonda-fonte)

Data: 16/12/2026. Worktree `/Volumes/Hd 1tb/summa-slices/phone-sonda-fonte`,
branch `t3/phone-sonda-fonte`, base `a7ba692`. Sem push, sem subagentes,
sem `git stash`; `casca-real/src`, `ESTADO.md` e `PARIDADE.md` intocados.

## Progresso

- 2026-12-16 13:44 — Sonda autônoma `medirFontePopover` no shim (marcadores
  `INICIO/FIM-SONDA-FONTE-POPOVER`), modo `phonesonda` em `MODOS_PROVA`,
  extração em `scripts/estrutural.mjs`, roteiros fiel/porte e teste
  comportamental criados; gerador 2× (`shim inalterado`).
- 2026-12-16 13:45 — Testes da fatia (6/6) + phone/estrutural (34/34) verdes;
  `check` 384 arquivos; `verify:fidelidade` 673 arquivos.
- 2026-12-16 13:51 — Build do porte enfileirado na trava (`pesado.sh` ocupada
  por outro build); aguardando para medir ao vivo.
- 2026-12-16 14:04 — Build release assinado concluído (`Summa.app` 25,71 MiB,
  dmg 11,48 MiB; binário md5 `583268524a4ec356f1aa06ef14cc7940`), `.app`
  copiado para pasta temporária da prova antes das medições.
- 2026-12-16 14:07 — Fiel medido ao vivo nos dois temas (popover waiting
  assentado): `check=true`, face 400 carregada de
  `fonts/IBMPlexSans-Regular.woff2`; claro e escuro idênticos.
- 2026-12-16 14:20 — Vermelho/verde da allowlist: sem `"phonesonda"` em
  `MODOS_PROVA` o teste novo falhou (`lado_prova_de aceita phonesonda`,
  actual=false, expected=true); recolocado, verde.
- 2026-12-16 14:25 — `bash -c 'npm test'` completo: 986 testes, 983 pass,
  0 fail, 0 cancelled, 3 skipped, 0 todo (285571 ms).
- 2026-12-16 14:41 — Porte medido ao vivo nos dois temas pelo modo
  `phonesonda` (binário `5832685…`, cópia isolada): `check=true`, face 400
  carregada de `./IBMPlexSans-Regular-BiEB_oxT.woff2`; claro e escuro
  idênticos.
- 2026-12-16 14:43 — `node scripts/comparar-phone-sonda-fonte.mjs` gravou
  `capturas-phone-sonda-fonte/comparacao.txt`; tabela e veredito abaixo.
- 2026-12-16 15:01 — `cargo test --lib test_costuras_inertes::` pela trava
  (log `/tmp/phone-sonda-fonte-cargo.log`): 10 passed, 0 failed, 346
  filtrados; `check` final 385 arquivos; testes da fatia 6/6 e vizinhos
  34/34 verdes; entrega e commit local.

## 1. Método

- **Sonda única nos dois lados**: `medirFontePopover()` em
  `casca-real/shim-boot.mjs` (marcadores `INICIO/FIM-SONDA-FONTE-POPOVER`),
  extraída por `extrairFonteSondaFontePopover` de `scripts/estrutural.mjs`.
  No fiel roda via CDP (`Runtime.evaluate`, `awaitPromise`); no porte roda
  dentro do webview pelo modo de prova `phonesonda` (só em `MODOS_PROVA`,
  `src-tauri/src/janela.rs`; dispatch
  `else if (modo === 'phonesonda') await sondarProvaPhonePop(false, true);`).
- **Estado travado do par phonepar**: mesma semente sintética (fiel:
  `Estudo (B.1)`, `desk-ui.json {sidebarWidth:392}`, `desk.json` tema/bounds
  `20/40/1191×763`, locale pt-BR; porte: semente mesa-limpa, `estado.json`
  com bounds `20/40/1191×763`, `SUMMA_NATIVO_PHONE_HOST` = LAN en0). Clique
  real em `#phone-photo`, espera do QR (`#phone-qr svg`), popover assentado
  (`opacity === '1'` e `transform === 'none'`); no porte a sonda grava a
  medição em `ggb-kept/sonda-phone-fonte.kept.json` e o roteiro decodifica.
- **Roteiros**: `scripts/capturar-153-phone-sonda-fonte.mjs` (fiel 1.5.3
  isolada, Electron `f1-ref153-base/ref153`, CDP) e
  `scripts/provar-tauri-phone-sonda-fonte.mjs` (porte Tauri isolado, bundle
  copiado para a base via `SUMMA_D23_BUNDLE_APP`), ambos pela guarda
  `isolamento-captura.mjs` (`criarBaseIsolada`, `ambienteIsolado`,
  `lancarAppIsolado`, `conferirSementeSintetica`, `exigirMateriaSintetica`),
  sem dados reais. Saídas: `capturas-phone-sonda-fonte/fiel-{claro,escuro}.json`
  e `porte-{claro,escuro}.json`; comparador
  `scripts/comparar-phone-sonda-fonte.mjs` → `comparacao.txt`.
- **Repetição/estabilidade**: uma captura por lado e tema. Em cada lado o
  JSON de claro e de escuro é **idêntico byte a byte** (`fiel claro==escuro:
  true`; `porte claro==escuro: true`); não há dispersão entre temas.
- **Fonte efetiva**: `FontFace.family` devolve `IBM Plex Sans` sem aspas nos
  dois motores; o `src` não existe no objeto `FontFace`, então a sonda o lê
  da regra `@font-face` correspondente via CSSOM (`document.styleSheets`,
  inclusive `@import`), com fallback de parse do `cssText`; a regra vem junto
  em `fontes.regrasFonte`.

## 2. Tabela fiel × porte por tema

Em cada lado, claro e escuro produziram os mesmos valores; as quatro colunas
abaixo repetem o valor do respectivo tema/lado, sem combinar lados.

### 2.1 Fontes e `FontFace`

| Propriedade | Fiel claro | Porte claro | Fiel escuro | Porte escuro | Veredito factual |
|---|---|---|---|---|---|
| `document.fonts.status` | `loaded` | `loaded` | `loaded` | `loaded` | iguais |
| consulta | `400 11px "IBM Plex Sans"` | `400 11px "IBM Plex Sans"` | `400 11px "IBM Plex Sans"` | `400 11px "IBM Plex Sans"` | iguais |
| `document.fonts.check(consulta)` | `true` | `true` | `true` | `true` | iguais |
| `FontFace` efetivo — família | `IBM Plex Sans` | `IBM Plex Sans` | `IBM Plex Sans` | `IBM Plex Sans` | iguais |
| `FontFace` efetivo — peso | `400` | `400` | `400` | `400` | iguais |
| `FontFace` efetivo — estilo | `normal` | `normal` | `normal` | `normal` | iguais |
| `FontFace` efetivo — status | `loaded` | `loaded` | `loaded` | `loaded` | iguais |
| `FontFace` efetivo — `src` | `url("fonts/IBMPlexSans-Regular.woff2") format("woff2")` | `url("./IBMPlexSans-Regular-BiEB_oxT.woff2") format("woff2")` | igual ao fiel claro | igual ao porte claro | **diferente textual** (URL); bytes do WOFF2 iguais |
| faces `IBM Plex Sans` declaradas | `400 loaded`, `500 loaded`, `600 loaded` | `400 loaded`, `500 loaded`, `600 loaded` | idem | idem | iguais (3 carregadas) |
| `fontes.totalDeclaradas` / `regrasFonte` | `27` | `28` | `27` | `28` | diferente fora do span: porte tem `IBM Plex Mono` 600 extra (face do shim pré-mono WebKit); não afeta a face efetiva |

Hash SHA-256 do arquivo da face 400 (`IBMPlexSans-Regular.woff2`):
`ba711a3085ff9f27440b6b9c4550cfc47c97bf36591d5da958b975bb3add8c1a` —
idêntico em `/Volumes/Hd 1tb/summa-slices/f1-ref153-base/ref153/src/fonts/`,
`casca-real/src/fonts/` e `dist/assets/IBMPlexSans-Regular-BiEB_oxT.woff2`
(cópia Vite do porte).

### 2.2 Computados do `span` ("Ou digite no navegador do celular:")

| Propriedade | Fiel claro | Porte claro | Fiel escuro | Porte escuro | Veredito factual |
|---|---|---|---|---|---|
| `font-family` | `"IBM Plex Sans", system-ui, -apple-system, sans-serif` | `IBM Plex Sans, system-ui, -apple-system, sans-serif` | igual ao fiel claro | igual ao porte claro | **diferente textual** (aspas na 1ª família no Chromium; sem aspas no WebKit); igual normalizando aspas |
| `font-size` | `11px` | `11px` | `11px` | `11px` | iguais |
| `font-weight` | `400` | `400` | `400` | `400` | iguais |
| `line-height` | `15.95px` | `15.95px` | `15.95px` | `15.95px` | iguais |
| `padding-top` | `0px` | `0px` | `0px` | `0px` | iguais |
| `padding-right` | `0px` | `0px` | `0px` | `0px` | iguais |
| `padding-bottom` | `0px` | `0px` | `0px` | `0px` | iguais |
| `padding-left` | `0px` | `0px` | `0px` | `0px` | iguais |
| `margin-top` | `0px` | `0px` | `0px` | `0px` | iguais |
| `margin-right` | `0px` | `0px` | `0px` | `0px` | iguais |
| `margin-bottom` | `0px` | `0px` | `0px` | `0px` | iguais |
| `margin-left` | `0px` | `0px` | `0px` | `0px` | iguais |
| `border-top-width` | `0px` | `0px` | `0px` | `0px` | iguais |
| `border-right-width` | `0px` | `0px` | `0px` | `0px` | iguais |
| `border-bottom-width` | `0px` | `0px` | `0px` | `0px` | iguais |
| `border-left-width` | `0px` | `0px` | `0px` | `0px` | iguais |
| `vertical-align` | `baseline` | `baseline` | `baseline` | `baseline` | iguais |
| `display` | `inline` | `inline` | `inline` | `inline` | iguais |

### 2.3 Computados do pai `p.phone-address` (`#phone-address-row`)

| Propriedade | Fiel claro | Porte claro | Fiel escuro | Porte escuro | Veredito factual |
|---|---|---|---|---|---|
| `font-family` | `"IBM Plex Sans", system-ui, -apple-system, sans-serif` | `IBM Plex Sans, system-ui, -apple-system, sans-serif` | igual ao fiel claro | igual ao porte claro | **diferente textual** (aspas na 1ª família no Chromium; sem aspas no WebKit); igual normalizando aspas |
| `font-size` | `11px` | `11px` | `11px` | `11px` | iguais |
| `font-weight` | `400` | `400` | `400` | `400` | iguais |
| `line-height` | `15.95px` | `15.95px` | `15.95px` | `15.95px` | iguais |
| `padding-top` | `0px` | `0px` | `0px` | `0px` | iguais |
| `padding-right` | `0px` | `0px` | `0px` | `0px` | iguais |
| `padding-bottom` | `0px` | `0px` | `0px` | `0px` | iguais |
| `padding-left` | `0px` | `0px` | `0px` | `0px` | iguais |
| `margin-top` | `0px` | `0px` | `0px` | `0px` | iguais |
| `margin-right` | `0px` | `0px` | `0px` | `0px` | iguais |
| `margin-bottom` | `0px` | `0px` | `0px` | `0px` | iguais |
| `margin-left` | `0px` | `0px` | `0px` | `0px` | iguais |
| `border-top-width` | `0px` | `0px` | `0px` | `0px` | iguais |
| `border-right-width` | `0px` | `0px` | `0px` | `0px` | iguais |
| `border-bottom-width` | `0px` | `0px` | `0px` | `0px` | iguais |
| `border-left-width` | `0px` | `0px` | `0px` | `0px` | iguais |
| `vertical-align` | `baseline` | `baseline` | `baseline` | `baseline` | iguais |
| `display` | `block` | `block` | `block` | `block` | iguais |

### 2.4 Retângulos (`getClientRects` do span e caixa do pai)

Valores fracionários arredondados a 4 casas pela sonda; arredondados a
inteiro com `Math.round` como no despejo estrutural.

| Medida | Fiel claro | Porte claro | Fiel escuro | Porte escuro | Veredito factual |
|---|---|---|---|---|---|
| `span.getBoundingClientRect()` (caixa) | `[831, 440.4297, 167.9922, 14.5]` | `[831, 441.8032, 167.992, 14.2999]` | idem fiel claro | idem porte claro | diferentes: dx=0, dy=+1.3735, dw=-0.0002, dh=-0.2001 |
| `span.getClientRects()` | `[[831, 440.4297, 167.9922, 14.5]]` (1 retângulo) | `[[831, 441.8032, 167.992, 14.2999]]` (1 retângulo) | idem | idem | diferentes nos mesmos deltas; 1 retângulo = caixa nos dois lados |
| `span.caixaArredondada` | `[831, 440, 168, 15]` | `[831, 442, 168, 14]` | `[831, 440, 168, 15]` | `[831, 442, 168, 14]` | diferentes: dx=0, dy=+2, dw=0, dh=-1 |
| `span.rectsArredondados` | `[[831, 440, 168, 15]]` | `[[831, 442, 168, 14]]` | `[[831, 440, 168, 15]]` | `[[831, 442, 168, 14]]` | diferentes: dy=+2, dh=-1 |
| `pai.getBoundingClientRect()` (caixa) | `[831, 439.9297, 302, 51.8359]` | `[831, 440.9844, 302, 51.8125]` | idem fiel claro | idem porte claro | diferentes: dx=0, dy=+1.0547, dw=0, dh=-0.0234 |
| `pai.caixaArredondada` | `[831, 440, 302, 52]` | `[831, 441, 302, 52]` | `[831, 440, 302, 52]` | `[831, 441, 302, 52]` | diferentes: dx=0, dy=+1, dw=0, dh=0 |

## 3. Veredito factual por propriedade (resumo)

- **Fonte efetiva do span**: igual nos dois lados e temas. `document.fonts.check('400 11px "IBM Plex Sans"')` = `true` nos dois; `document.fonts.status` = `loaded` nos dois; a face efetiva é `IBM Plex Sans` peso `400` estilo `normal` status `loaded` nos dois; os três pesos Plex Sans (400/500/600) estão `loaded` nos dois. O `src` textual difere porque o porte é monte Vite com URL relativa hashed (`./IBMPlexSans-Regular-BiEB_oxT.woff2`) e o fiel é `fonts/IBMPlexSans-Regular.woff2`; o WOFF2 por trás tem o mesmo SHA-256 nos dois (e no fonte do repo). O porte declara 1 regra `@font-face` extra (`IBM Plex Mono` 600, correção WebKit do shim pré-mono), fora da face do span.
- **Computados do span e do pai**: iguais em `font-size` (`11px`), `font-weight` (`400`), `line-height` (`15.95px`), todos os `padding-*`/`margin-*`/`border-*-width` (`0px`), `vertical-align` (`baseline`) e `display` (`inline` no span, `block` no pai). `font-family` é a mesma pilha (`"IBM Plex Sans", system-ui, -apple-system, sans-serif`); a string computada difere só nas aspas da primeira família (Chromium serializa `"IBM Plex Sans"`, WebKit serializa `IBM Plex Sans`).
- **Geometria**: `getClientRects()` do span devolve 1 retângulo, igual à própria caixa, nos dois motores e temas. Largura/x praticamente iguais (x=`831`; largura bruta difere 0,0002 px; arredondada `168` nos dois). A diferença é vertical/inline: altura bruta do span `14.5` (fiel) × `14.2999` (porte), diferença `-0.2001 px`; topo bruto `440.4297` × `441.8032` (`+1.3735 px`); arredondado `top=440,h=15` × `top=442,h=14` (`dy=+2`, `dh=-1`). O pai `.phone-address` mantém x=`831`, largura=`302`; topo bruto `439.9297` × `440.9844` (`+1.0547 px`; arredondado `440` × `441`, `dy=+1`) e altura bruta `51.8359` × `51.8125` (`-0.0234 px`; arredondada `52` nos dois).
- **Leitura/proposta (não é decisão de aceite)**: não há diferença de fonte de texto nem de CSS computado que explique o residual por troca de fonte: a mesma face 400 do IBM Plex Sans está carregada, `check=true`, `font-size`/`line-height`/`vertical-align`/`padding`/`margin`/`border` computados são idênticos. O residual de caixa do span (`[831,440,168,15]` × `[831,442,168,14]`, `dy=2`, `dh=-1`) e o deslocamento do pai (`dy=+1`) vêm da métrica/arredondamento da caixa inline do motor (Chromium/Electron × WebKit/WKWebView) com a mesma fonte e o mesmo `line-height: 15.95px`. Proposta: não alterar produto/CSS para esse residual — mesma fonte e mesmos computados; se o aceite exigir retângulo inline idêntico, isso não é alcançável por fonte/CSS de produto (o registro anterior do par estrutural já tentou `line-height:15px` sem mover o retângulo no WKWebView) e deve ser tratado como diferença de motor.

## 4. Testes e saídas

- **Vermelho real (allowlist)**: removido `"phonesonda"` de `MODOS_PROVA` em
  `src-tauri/src/janela.rs` e rodado o teste novo:

```text
$ node --test tests/casca-phone-sonda-fonte.test.mjs
✖ allowlist e despacho: phonesonda entra em MODOS_PROVA e só o modo exato chama a sonda
AssertionError [ERR_ASSERTION]: lado_prova_de aceita phonesonda
    actual: false,
    expected: true,
    operator: '=='
ℹ tests 6
ℹ pass 5
ℹ fail 1
```

- **Verde**: modo recolocado; testes da fatia e vizinhos (depois do ajuste
  de timeout do filho para 60 s e da reexecução fina):

```text
$ node --test tests/casca-phone-sonda-fonte.test.mjs
✔ allowlist e despacho: phonesonda entra em MODOS_PROVA e só o modo exato chama a sonda
✔ sonda de fonte é extraível do shim com marcadores nomeados
✔ medição ao vivo: check, FontFace carregado com src, computados do span e do pai e retângulos
✔ medição falha nomeada quando o span do rótulo some do pai
✔ fora de prova a sonda não roda: shim real com casca_lado_prova vazio ou desconhecido
✔ roteiros fiel e porte da sonda usam a guarda de isolamento e o mesmo estado do par
ℹ tests 6
ℹ pass 6
ℹ fail 0
```

- **Fiação + vizinhos** (lista em bash, reexecutada após o ajuste de timeout):

```text
$ bash -c 'node --test tests/casca-phone-sonda-fonte.test.mjs tests/casca-b11-phone.test.mjs tests/casca-estrutural.test.mjs'
ℹ tests 34
ℹ suites 0
ℹ pass 34
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 6461.530333
```

- **`npm test` inteiro (rodado em bash)**:

```text
$ bash -c 'npm test'
ℹ tests 986
ℹ suites 9
ℹ pass 983
ℹ fail 0
ℹ cancelled 0
ℹ skipped 3
ℹ todo 0
ℹ duration_ms 285571.400041
```

- **`check` e fidelidade**:

```text
$ npm run check
check: sintaxe ok em 385 arquivos.
$ npm run verify:fidelidade
verify:fidelidade: ok — 673 arquivos conferem com desk/src v1.5.3 (nenhum byte divergiu).
```

(`check` deu 385 arquivos na reexecução final após entrar o comparador; na
primeira passagem, antes dele, 384.)

- **Rust (allowlist/MODOS_PROVA)** pela trava (`CARGO_HOME`/`CARGO_TARGET_DIR`
  compartilhados, offline):

```text
$ ../comum/pesado.sh cargo test --manifest-path src-tauri/Cargo.toml --lib test_costuras_inertes::
Finished `test` profile [unoptimized + debuginfo] target(s) in 6m 48s
running 10 tests
test test_costuras_inertes::lado_prova_sem_env_e_vazio_e_so_os_modos_conhecidos_passam ... ok
test test_costuras_inertes::modos_prova_nao_tem_repetidos ... ok
...
test result: ok. 10 passed; 0 failed; 0 ignored; 0 measured; 346 filtered out; finished in 0.00s
```

- **Medições ao vivo** (saídas dos roteiros; JSONs completos em
  `capturas-phone-sonda-fonte/`):

```text
[fiel-claro] sonda: check=true face={"family":"IBM Plex Sans","weight":"400","style":"normal","status":"loaded","src":"url(\"fonts/IBMPlexSans-Regular.woff2\") format(\"woff2\")"} span=[831,440.4297,167.9922,14.5] pai=[831,439.9297,302,51.8359]
[fiel-escuro] sonda: check=true face={"family":"IBM Plex Sans","weight":"400","style":"normal","status":"loaded","src":"url(\"fonts/IBMPlexSans-Regular.woff2\") format(\"woff2\")"} span=[831,440.4297,167.9922,14.5] pai=[831,439.9297,302,51.8359]
[tauri-claro] sonda: check=true face={"family":"IBM Plex Sans","weight":"400","style":"normal","status":"loaded","src":"url(\"./IBMPlexSans-Regular-BiEB_oxT.woff2\") format(\"woff2\")"} span=[831,441.8032,167.992,14.2999] pai=[831,440.9844,302,51.8125]
[tauri-escuro] sonda: check=true face={"family":"IBM Plex Sans","weight":"400","style":"normal","status":"loaded","src":"url(\"./IBMPlexSans-Regular-BiEB_oxT.woff2\") format(\"woff2\")"} span=[831,441.8032,167.992,14.2999] pai=[831,440.9844,302,51.8125]
```

- **Comparador**: `node scripts/comparar-phone-sonda-fonte.mjs` → exit 0,
  `capturas-phone-sonda-fonte/comparacao.txt` (vereditos linha a linha;
  `font-family` textual DIFERENTES por aspas, todo o resto dos computados
  IGUAIS, `src` DIFERENTES por URL, geometrias DIFERENTES com os deltas
  acima).
- **Fora de prova**: teste comportamental executa o shim real em processo
  Node filho com `casca_lado_prova` devolvendo `""` e `"desconhecido"`:
  `sondaDispatch` registra o modo, nenhum `sondaPhoneFonte`, nenhum
  `casca_ggb_guardados_gravar` com `sonda-phone-fonte`, nenhum
  `casca_phone_start`.
- **Casca gerada**: `node scripts/gerar-shim-casca.mjs` 1ª passagem
  `sha256-s9gsH2uJGIa/mopNbUTEvQbIttvY+PGNzmKkkkSwW2g=` →
  `sha256-EEO4apDR1HUnYIagQB525h9MczFSwpet9rF7FIod2CE=` (3 ocorrências);
  2ª passagem `gerar-shim-casca: shim inalterado
  (sha256-EEO4apDR1HUnYIagQB525h9MczFSwpet9rF7FIod2CE=)`.
- **Build**: `./scripts/build-macos-assinado.sh` (trava interna, sem
  aninhamento): `Finished 2 bundles at: Summa.app (25.71 MiB)`,
  `Summa_0.1.0_aarch64.dmg (11.48 MiB)`, log
  `/tmp/phone-sonda-fonte-build.log`; binário md5
  `583268524a4ec356f1aa06ef14cc7940`.

## 5. Lacunas

- Medição única por lado/tema (sem repetições estatísticas); claro e escuro
  foram idênticos byte a byte nos dois lados, então não há dispersão
  observável entre temas, mas não há teste de repetibilidade entre execuções.
- Só macOS: fiel 1.5.3/Electron (Chromium) × porte Tauri/WKWebView. Não medido
  em WebView2 (Windows) nem WebKitGTK (Linux).
- `FontFace` não expõe `src` na API; o `src` veio do CSSOM da regra
  `@font-face` correspondente (same-origin, com fallback de `cssText`). O
  arquivo WOFF2 servido pelo `asset:`/protocolo interno do porte não foi
  capturado por HTTP; a igualdade de bytes foi conferida pelo SHA-256 do
  asset Vite em `dist/assets` contra o fonte da fiel e do repo.
- Estado medido: popover aberto no estado `waiting` com QR, após assentar
  (`opacity 1`, sem transform), nos dois temas. Não medido nos estados
  `received`/`stopped`/`expired`/`error`, com seletor de rede visível
  (`isolated`), nem com zoom/escala de acessibilidade.
- Não foi medido o `src` efetivamente carregado pelo WebKit via rede/`PerformanceResourceTiming`;
  a face carregada foi provada por `document.fonts` (`status=loaded`) +
  `document.fonts.check(...)` = `true` + regra CSS correspondente.
- O `font-family` computado difere na serialização de aspas (Chromium ×
  WebKit); normalizando aspas a pilha é igual. Não há diferença funcional
  observada, mas a comparação textual crua registra `DIFERENTES`.
- `cargo test` rodado só no módulo `test_costuras_inertes::` (10 testes,
  inclui allowlist/lista de `MODOS_PROVA`); suíte Rust inteira fica para o CI.
- Não medido com leitor de tela/menu ou com o título/foco do popover; a sonda
  cobre só os valores pedidos do span e do pai.
