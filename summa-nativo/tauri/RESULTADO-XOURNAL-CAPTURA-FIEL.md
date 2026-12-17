# Resultado — xournal-captura-fiel (Conferir disponível no porte + helper fiel no ref153)

- Data: 2026-12-17 (America/Sao_Paulo).
- Worktree/branch/base: `/Volumes/Hd 1tb/summa-slices/barra-titulo-fiel`, `t3/xournal-captura-fiel`,
  base `t3/xournal-disponivel-fiel` `8dc2a33a` (nada mesclado).
- Pedido: `/Volumes/Hd 1tb/summa-slices/orq5/pedido-xournal-captura-fiel.md` + `summa-nativo/REGRAS.md` +
  `/Volumes/Hd 1tb/summa-slices/orq3/regras-comuns.md`.
  Skills lidas: `principle-fix-root-causes`, `principle-test-behavior-not-implementation`, `deslop`.
- Sem subagentes, sem stash, sem push, sem trailer, sem build do app, sem abrir app/fiel, sem rede real;
  nenhum dado real tocado. Fiel lida só em leitura em `~/Developer/summa/desk`.
- `summa-nativo/tauri/node_modules` continua symlink da fase-1; `package.json`/lock intocados.

## 1. O que "funciona" significa na fiel (arquivo:linha)

- `desk/src/boot-host.mts:236` — `captureHelper()` procura `path.join(bootDeskDir,'..','visual-check','windows')`
  e `path.join(installRoot(),'visual-check','windows')` com `fs.existsSync`.
- `desk/src/boot-host.mts:239` — `windowCaptureAvailable()` =
  `(testMode && !!LEARNING_DESK_CAPTURE_FIXTURE) || win32 || (darwin && !!captureHelper())`.
  No macOS a fiel só exige a **existência do helper**; não há checagem de permissão de Gravação de Tela.
- `desk/src/boot-host.mts:244-245` — `captureAvailable()` = `windowCaptureAvailable() || ambitusLinked()`.
- `desk/src/state.mjs:276` — `conferirEnabled()` = `S.captureOk && !S.busy`.
- `desk/src/state.mjs:290-291` — `applyCaptureAvailability` faz `S.captureOk = !!data?.captureAvailable`.
- `desk/src/state.mjs:308-316` — `updateCheckButton()` liga `el.disabled = !conferirEnabled()` e o
  `title` de disponível/indisponível.
- Equivalente do porte: a captura nativa compilada em `src-tauri/src/conferir.rs`
  (`captura_nativa_compilada()` = `cfg!(any(target_os = "macos", target_os = "windows"))`, ScreenCaptureKit
  no macOS / PrintWindow no Windows) faz o papel do helper da fiel. Nenhuma checagem de permissão foi
  inventada.

## 2. O que mudou

1. `summa-nativo/tauri/src-tauri/src/conferir.rs`
   - Removida a busca por `visual-check/windows` no porte feita em `6b2b17db`
     (`raizes_helper_visual_check` e `helper_visual_check_em`).
   - `captura_nativa_compilada()` (`:103-105`) e `capturar_disponivel_em(plataforma, fixture, captura_nativa)`
     (`:115-129`) mantêm a decisão pura: fixture `"0"`/`"1"` força os dois estados; Windows sempre pode;
     macOS segue a captura nativa compilada; Linux não.
   - `capturar_disponivel_de(fixture)` (`:142-146`) passa a plataforma e `captura_nativa_compilada()` à
     decisão pura; `SUMMA_NATIVO_CAPTURA_FIXTURE` e `capturar_disponivel()` preservados.
   - Testes Rust: `decisao_pura_segue_a_regra_da_fiel` (`:930`), `captura_nativa_do_ambiente_segue_a_plataforma`
     (`:954`), `fixture_forca_o_estado_anunciado` (`:965`); removido o teste do helper no porte.
2. `summa-nativo/tauri/tests/casca-b11-conferir-disponibilidade.test.mjs`
   - Fiação atualizada para `cfg!(any(target_os = "macos", target_os = "windows"))` e
     `"macos" => captura_nativa`, sem busca de helper; texto de plataforma preservado.
3. `summa-nativo/tauri/tests/casca-fix-pastas-fixture.test.mjs`
   - Fiação de `capturar_disponivel_em(plataforma, fixture, captura_nativa)` atualizada; teste do G4
     (`SUMMA_NATIVO_CAPTURA_FIXTURE: '0'`) preservado.
4. `summa-nativo/tauri/scripts/provar-tauri-xournal-e2e.mjs`
   - Removida a semente `SUMMA_NATIVO_CAPTURA_FIXTURE: '1'` adicionada em `6b2b17db` (não é mais necessária:
     o porte no macOS anuncia disponível pela captura nativa, como a fiel com helper).
5. `summa-nativo/tauri/scripts/preparar-fiel-cdp.mjs` (script de montagem da cópia isolada da 1.5.3)
   - `grep copia-completa`/`ref153` no projeto só encontrava `ESTADO.md` (descrição da marca) e
     `par-checkbox-real.sh` (checagem da marca); o único script que monta a cópia isolada da fiel é
     `preparar-fiel-cdp.mjs`, que passou a gravar também a marca `.copia-completa` e a levar o helper.
   - `sincronizarHelperVisualCheck` (`:106-135`) copia o helper fiel para
     `<destino>/../visual-check/windows` (o lugar que `captureHelper` procura: `deskDir/../visual-check/windows`,
     o mesmo pai de `installRoot()` sem `install-source.json`), preserva os bytes, garante permissão de
     execução (`0755`), registra o sha256 em `visual-check/windows.sha256` e confere o hash do destino
     contra a origem; é idempotente (segunda passada não reescreve binário nem registro).
   - `resolverHelperFiel` (`:82-97`): usa `--helper <arquivo>` ou, sem ele, o irmão
     `visual-check/windows` da origem ou `~/Developer/summa/visual-check/windows`; helper explícito ausente
     falha com o caminho recebido.
   - `principal` (`:142-174`): se o Electron já está instalado no destino, não roda `npm ci`/`install.js`
     de novo; marca `.copia-completa` ao fim.
   - Teste novo `summa-nativo/tauri/tests/preparar-fiel-cdp-helper.test.mjs` (`:24`, `:79`): cópia em
     diretório temporário com sha256 igual, permissão de execução, idempotência, restauração de helper
     divergente, registro ausente regravado, erro de helper ausente e resolução do irmão da origem.
6. `casca-real/shim-boot.mjs`, `casca-real/conferir-shim.mjs`, `casca-real/src/`, `casca.html`,
   `ESTADO.md`, `PARIDADE.md`, `scripts/estado-travado/`, `testes-janela/` intocados.

## 3. Como rodar a montagem do ref153 (a orquestradora roda depois)

O ref153 real **não foi tocado nesta fatia** (teste só em diretório temporário). Para aplicar o helper
fiel ao ref153 existente (idempotente; como o destino já tem `node_modules/electron`, o script não
recopia a árvore nem roda `npm ci`):

```sh
cd /Volumes/Hd 1tb/summa-slices/barra-titulo-fiel/summa-nativo/tauri
node scripts/preparar-fiel-cdp.mjs \
  --origem "$HOME/Developer/summa/desk" \
  --destino "$HOME/Library/Caches/summa-nativo/ref153" \
  --helper "$HOME/Developer/summa/visual-check/windows"
```

(Se `--helper` for omitido, o script procura o irmão `visual-check/windows` da origem e depois
`~/Developer/summa/visual-check/windows`.) O resultado esperado em `~/Library/Caches/summa-nativo/`:
`visual-check/windows` com os mesmos bytes/permissão do binário fiel, `visual-check/windows.sha256`
com o sha256 e `ref153/.copia-completa`. No macOS, com o helper no pai do ref153, `captureHelper()` da
fiel passa a achá-lo e o `#check` fica disponível como no `.dmg` 1.5.3.

## 4. Vermelho e verde reais (teste da montagem do ref153)

- **Vermelho (antes de implementar no script, teste novo já escrito)** — log
  `/private/var/folders/fm/lz1skly97bd4xw55p7hr9ytr0000gn/T/opencode/xournal-captura-fiel-ref153-vermelho.log`:
  `node --test tests/preparar-fiel-cdp-helper.test.mjs` saiu 1 com
  `SyntaxError: The requested module '../scripts/preparar-fiel-cdp.mjs' does not provide an export named 'marcarCopiaCompleta'`;
  `tests 1`, `pass 0`, `fail 1`.
- **Verde (depois de implementar)** — log
  `/private/var/folders/fm/lz1skly97bd4xw55p7hr9ytr0000gn/T/opencode/xournal-captura-fiel-ref153-verde.log`:
  `node --test tests/preparar-fiel-cdp-helper.test.mjs tests/casca-b11-conferir-disponibilidade.test.mjs tests/casca-fix-pastas-fixture.test.mjs`
  saiu 0: `tests 9`, `pass 9`, `fail 0`, `cancelled 0`, `skipped 0`, `todo 0`.
- Prova extra em diretório temporário (apagado, `temp_apagado=sim`) copiando o binário fiel real
  `~/Developer/summa/visual-check/windows`: sha256 de origem e destino
  `76bd21d3288e71ae202bce44c647cf28f5917dcc2c818700b0175c5d76604ce1`, 94072 bytes, modo `-rwxr-xr-x`,
  `windows.sha256` e `.copia-completa` criados; segunda execução imprimiu
  `helper visual-check/windows conferido` (idempotente). O ref153 real não foi executado.

## 5. Gates finais

- `cargo test --manifest-path src-tauri/Cargo.toml conferir` pela trava `../comum/pesado.sh`, com
  `CARGO_HOME=/Volumes/Hd 1tb/summa-slices/cargo-home` e
  `CARGO_TARGET_DIR=$HOME/Library/Caches/summa-nativo/target-tauri`:
  log `/private/var/folders/fm/lz1skly97bd4xw55p7hr9ytr0000gn/T/opencode/xournal-captura-fiel-cargo-conferir.log`;
  saída 0: `10 passed; 0 failed; 0 ignored; 0 measured; 347 filtered out` (inclui
  `decisao_pura_segue_a_regra_da_fiel`, `captura_nativa_do_ambiente_segue_a_plataforma`,
  `fixture_forca_o_estado_anunciado`); `src/main.rs`: `0 passed; 0 failed`.
  Depois: `../comum/pesado.sh rm -rf "$HOME/Library/Caches/summa-nativo/target-tauri/debug"` (rc 0,
  `debug_apagado=sim`).
- `bash -c 'npm test'` (em `summa-nativo/tauri`, symlink de `node_modules` preservado):
  log `/private/var/folders/fm/lz1skly97bd4xw55p7hr9ytr0000gn/T/opencode/xournal-captura-fiel-npm-test.log`;
  saída 0: `tests 1059`, `suites 9`, `pass 1056`, `fail 0`, `cancelled 0`, `skipped 3`, `todo 0`.
- `npm run check`: log
  `/private/var/folders/fm/lz1skly97bd4xw55p7hr9ytr0000gn/T/opencode/xournal-captura-fiel-check.log`;
  saída 0: `check: sintaxe ok em 404 arquivos.`
- `npm run verify:fidelidade`: log
  `/private/var/folders/fm/lz1skly97bd4xw55p7hr9ytr0000gn/T/opencode/xournal-captura-fiel-fidelidade.log`;
  saída 0: `verify:fidelidade: ok — 673 arquivos conferem com desk/src v1.5.3 (nenhum byte divergiu).`
- Gerador de `casca.html` 2×: **não rodado** — shim/casca-real/casca.html não mudaram; a segunda
  passagem "shim inalterado" não se aplica.
- Carga/disco: antes do cargo `uptime` load 1 min 4.44 (< 7), `/` com 43.777.180 KiB livres
  (≥ 14.648.438 KiB); ao fim load 3.21, `/` com 42.551.316 KiB livres.

## 6. Lacunas

- **Recaptura do par do Plano nos dois temas não rodada** (proibido build/abrir app nesta fatia): a
  orquestradora precisa rodar a montagem do ref153 acima, reconstruir o `.app` do porte e repetir
  `capturar-par-plano-checkbox.mjs` para confirmar que os dois lados agora mostram o `#check`
  disponível (título `Anexar a captura do Xournal++ à mensagem (⌘⇧C)` / cor habilitada) nos dois temas.
- **Ref153 real intocado**: a cópia do helper no SSD fica para a orquestradora executar o comando da
  seção 3; nesta fatia só foi provado em diretório temporário.
- **Outros roteiros que semeiam `SUMMA_NATIVO_CAPTURA_FIXTURE: '0'` porque o ref153 não tinha helper**
  (`scripts/provar-tauri-opencode-estrutural.mjs:116-121`, `provar-tauri-opencode-popover-rolagem.mjs:106`,
  `provar-tauri-opencode-catalogo.mjs:65`, `provar-tauri-g4.mjs:140`) podem precisar de revisão/recaptura
  depois que o ref153 ganhar o helper (o teste de `fix-pastas-fixture` exige o `'0'` do G4); não foram
  tocados para não ampliar esta fatia.
- Campo Windows/Linux exercitado só pela decisão pura (não há build nativo desses SOs aqui); no macOS o
  teste de ambiente real prova `capturar_disponivel_de(None) == true`.
