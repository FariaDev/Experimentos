# Resultado — suíte do Mac no CI (`suite-mac-ci`)

Data: 17/12/2026. Worktree `/Volumes/Hd 1tb/summa-slices/navegacao-residual`,
branch `t3/suite-mac-ci` (base `origin/summa-nativo/fase-1` em `93fc7629`).
Sem push, sem trailer, sem abrir o app no Mac.

## O que foi feito

- `.github/workflows/summa-nativo-tauri-builds.yml`: **só** um bloco de job
  novo (`suite-mac`, `runs-on: macos-15`, mesmo runner de `instaladores (macos)`),
  todo em linhas `+`; nenhum job, passo, matriz, gatilho, env ou permissão
  existente foi alterado.
- `summa-nativo/tauri/testes-janela/executar.mjs`: `SUMMA_TESTE_CI=1` pula
  com motivo explícito os casos marcados com `exigeAcessibilidade`; sem a
  variável (local) todos rodam com os mesmos critérios e tolerâncias.
- `summa-nativo/tauri/testes-janela/ci.mjs` + `tests/testes-janela-ci.test.mjs`:
  regra pura do pulo e teste de comportamento.
- `summa-nativo/tauri/testes-janela/README.md`: documenta a variável e a
  lista de casos pulados no CI.

O job builda o bundle normal de novo (não reaproveita o artefato de
`instaladores (macos)` porque isso exigiria alterar aquele job). Os builds
de teste do atualizador usam chaves geradas no próprio job em
`$RUNNER_TEMP`, overlay temporário com a pubkey gerada e o endpoint
loopback `127.0.0.1:18765` de hoje; nenhum secret é usado.

## Diff do workflow (colado)

```diff
diff --git a/.github/workflows/summa-nativo-tauri-builds.yml b/.github/workflows/summa-nativo-tauri-builds.yml
index b9e6e4a2..ffe04ac0 100644
--- a/.github/workflows/summa-nativo-tauri-builds.yml
+++ b/.github/workflows/summa-nativo-tauri-builds.yml
@@ -542,3 +542,143 @@ jobs:
           name: capturas-ci-${{ matrix.label }}
           path: summa-nativo/tauri/capturas-ci/*.png
           if-no-files-found: warn
+
+  # Fatia suite-mac-ci: roda no CI a parte da suíte local do Mac que não
+  # depende do Mac físico do Lucas — gerador do shim (2ª passagem
+  # inalterada), build macOS assinado ad-hoc, test:janela no bundle
+  # recém-gerado (casos que exigem Acessibilidade pulados com
+  # SUMMA_TESTE_CI=1 e motivo explícito) e test:atualizador com chaves
+  # de teste geradas no job (nunca secret) e endpoint só loopback. Ficam
+  # locais: retrato de dados reais, TV/2 monitores, 1.5.3 instalada/ref153
+  # e permissões de Acessibilidade. Só adiciona este job; nada dos
+  # existentes muda.
+  suite-mac:
+    name: suite-mac
+    runs-on: macos-15
+    timeout-minutes: 90
+    env:
+      CARGO_TARGET_DIR: ${{ github.workspace }}/summa-nativo/tauri/src-tauri/target
+      APPLE_SIGNING_IDENTITY: "-"
+    steps:
+      - uses: actions/checkout@v4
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
+          key: ${{ runner.os }}-tauri-suite-mac
+          cache-bin: "false"
+          save-if: ${{ github.ref == 'refs/heads/summa-nativo/fase-1' || github.ref == 'refs/heads/t3/ci-rapido' }}
+
+      - name: Restaurar cache de node_modules
+        id: node-modules-cache
+        uses: actions/cache/restore@v4
+        with:
+          path: summa-nativo/tauri/node_modules
+          key: ${{ runner.os }}-node-modules-${{ hashFiles('summa-nativo/tauri/package-lock.json') }}
+
+      - name: npm ci
+        working-directory: summa-nativo/tauri
+        shell: bash
+        env:
+          NODE_MODULES_CACHE_HIT: ${{ steps.node-modules-cache.outputs.cache-hit }}
+        run: |
+          if [ "$NODE_MODULES_CACHE_HIT" = "true" ] && [ -f node_modules/@tauri-apps/api/core.js ]; then
+            echo "node_modules restaurado do cache (npm ci pulado)"
+            exit 0
+          fi
+          npm ci
+          if [ ! -f node_modules/@tauri-apps/api/core.js ]; then
+            echo "npm ci incompleto: @tauri-apps/api/core.js ausente; reinstalando"
+            rm -rf node_modules
+            npm ci
+          fi
+          test -f node_modules/@tauri-apps/api/core.js
+
+      - name: Salvar cache de node_modules
+        if: steps.node-modules-cache.outputs.cache-hit != 'true' && (github.ref == 'refs/heads/summa-nativo/fase-1' || github.ref == 'refs/heads/t3/ci-rapido')
+        uses: actions/cache/save@v4
+        with:
+          path: summa-nativo/tauri/node_modules
+          key: ${{ steps.node-modules-cache.outputs.cache-primary-key }}
+
+      - name: Copiar pdfjs e gerar shim (2ª passagem inalterada)
+        working-directory: summa-nativo/tauri
+        shell: bash
+        run: |
+          set -euo pipefail
+          npm run copiar-pdfjs
+          node scripts/gerar-shim-casca.mjs
+          segunda=$(node scripts/gerar-shim-casca.mjs)
+          echo "$segunda"
+          case "$segunda" in
+            *"shim inalterado"*) ;;
+            *) echo "erro: segunda passagem do gerador sem 'shim inalterado': $segunda" >&2; exit 1 ;;
+          esac
+
+      - name: Build macOS assinado ad-hoc (.app + .dmg)
+        working-directory: summa-nativo/tauri
+        run: ./scripts/build-macos-assinado.sh
+
+      - name: Testes de janela (test:janela no bundle recem-gerado)
+        working-directory: summa-nativo/tauri
+        shell: bash
+        env:
+          SUMMA_TESTE_CI: "1"
+        run: |
+          set -euo pipefail
+          mkdir -p "$RUNNER_TEMP/suite-mac/app" "$RUNNER_TEMP/suite-mac/janela"
+          APPN="$(node -e 'console.log(JSON.parse(require("fs").readFileSync("src-tauri/tauri.conf.json","utf8")).productName)').app"
+          cp -Rp "$CARGO_TARGET_DIR/release/bundle/macos/$APPN" "$RUNNER_TEMP/suite-mac/app/"
+          BIN="$RUNNER_TEMP/suite-mac/app/$APPN/Contents/MacOS/summa-nativo-tauri"
+          test -x "$BIN"
+          export SUMMA_TESTE_BIN="$BIN"
+          export SUMMA_TESTE_SAIDA="$RUNNER_TEMP/suite-mac/janela"
+          npm run test:janela 2>&1 | tee "$RUNNER_TEMP/suite-mac/test-janela.log"
+
+      - name: Artefato saida do test:janela (desk.log e capturas)
+        if: always()
+        uses: actions/upload-artifact@v4
+        with:
+          name: suite-mac-test-janela
+          path: |
+            ${{ runner.temp }}/suite-mac/janela/
+            ${{ runner.temp }}/suite-mac/test-janela.log
+          if-no-files-found: warn
+
+      - name: Builds de teste do atualizador (chaves geradas no job)
+        working-directory: summa-nativo/tauri
+        shell: bash
+        run: |
+          set -euo pipefail
+          WORK="$RUNNER_TEMP/suite-mac/updater-work"
+          KEYS="$RUNNER_TEMP/suite-mac/updater-chaves"
+          OVERLAY="$RUNNER_TEMP/suite-mac/tauri.updater-teste-ci.conf.json"
+          rm -rf "$WORK" "$KEYS"
+          mkdir -p "$WORK" "$KEYS"
+          ./node_modules/.bin/tauri signer generate --ci -w "$KEYS/atualizador-teste.key" -p ""
+          node -e 'const fs=require("fs"); const [origem,pub,destino]=process.argv.slice(1); const cfg=JSON.parse(fs.readFileSync(origem,"utf8")); cfg.plugins.updater.pubkey=fs.readFileSync(pub,"utf8").trim(); fs.writeFileSync(destino, JSON.stringify(cfg,null,2)+"\n");' src-tauri/tauri.updater-teste.conf.json "$KEYS/atualizador-teste.key.pub" "$OVERLAY"
+          export TAURI_SIGNING_PRIVATE_KEY="$KEYS/atualizador-teste.key"
+          unset TAURI_SIGNING_PRIVATE_KEY_PASSWORD || true
+          APPN="$(node -e 'console.log(JSON.parse(require("fs").readFileSync("src-tauri/tauri.conf.json","utf8")).productName)').app"
+          ./node_modules/.bin/tauri build --features atualizador-teste --config "$OVERLAY" --bundles app
+          cp -Rp "$CARGO_TARGET_DIR/release/bundle/macos/$APPN" "$WORK/pacote-0.1.0.app"
+          ./node_modules/.bin/tauri build --features atualizador-teste --config "$OVERLAY" --config src-tauri/tauri.updater-teste-0.1.1.conf.json --bundles app
+          cp "$CARGO_TARGET_DIR/release/bundle/macos/$APPN.tar.gz" "$WORK/pacote-0.1.1.app.tar.gz"
+          cp "$CARGO_TARGET_DIR/release/bundle/macos/$APPN.tar.gz.sig" "$WORK/pacote-0.1.1.app.tar.gz.sig"
+
+      - name: Testes do atualizador (endpoint loopback local)
+        working-directory: summa-nativo/tauri
+        shell: bash
+        run: |
+          set -euo pipefail
+          export SUMMA_ATUALIZADOR_WORK="$RUNNER_TEMP/suite-mac/updater-work"
+          npm run test:atualizador 2>&1 | tee "$RUNNER_TEMP/suite-mac/test-atualizador.log"
```

## Passo local × CI × motivo

| Passo local (`orq3/suite-mac.sh` / suíte do Mac) | No job `suite-mac` | Motivo |
|---|---|---|
| `npm ci` se faltar `node_modules` | `npm ci` com cache de `node_modules` (mesmo padrão de `instaladores`) | runner limpo |
| `npm run copiar-pdfjs` | sim | pré-requisito do build e do `test:janela` |
| `node scripts/gerar-shim-casca.mjs` | sim, duas vezes; a 2ª precisa conter `shim inalterado` (senão sai ≠0) | prova a idempotência do gerador; `casca.html` continua só pelo gerador |
| `./scripts/build-macos-assinado.sh` | sim, com `APPLE_SIGNING_IDENTITY: "-"` no job | assinatura ad-hoc, sem certificado pago nem secret; gera `.app` + `.dmg` |
| cópia do `.app` para pasta temporária + conferência do bundle deste build | copia o `.app` recém-gerado para `$RUNNER_TEMP/suite-mac/app` antes dos builds do atualizador e aponta `SUMMA_TESTE_BIN` para ele | o runner já é SSD e a cópia congela o bundle normal antes de os builds do atualizador reutilizarem `target/release/bundle/macos`; não há `target` compartilhado com outro agente no CI |
| `npm run test:janela` com `SUMMA_TESTE_SAIDA` e `SUMMA_TESTE_BIN` | sim, com `SUMMA_TESTE_CI=1`, `SUMMA_TESTE_SAIDA=$RUNNER_TEMP/suite-mac/janela` e saída em `test-janela.log` | casos que exigem Acessibilidade pulados com motivo; demais critérios/tolerâncias iguais; artefato `suite-mac-test-janela` publica a pasta de saída (com `desk.log` de cada caso e PNGs) e o log do `test:janela` |
| `npm run test:atualizador` | sim: chaves de teste com `tauri signer generate --ci` em `$RUNNER_TEMP`, overlay temporário com a pubkey gerada e endpoint `http://127.0.0.1:18765/summa-nativo-teste/latest.json`, builds 0.1.0 e 0.1.1 com `--features atualizador-teste`, artefatos em `$RUNNER_TEMP/suite-mac/updater-work`, depois `npm run test:atualizador` | chaves de teste geradas no job, nunca secret; endpoint só local/loopback como hoje; overlay versionado não é alterado |
| retrato de dados reais (antes/depois) e conferência `reais` | fora do job | só faz sentido no Mac do Lucas; no CI os testes usam pastas isoladas/sintéticas e não há dados reais para fotografar |
| TV / 2 monitores | fora do job | depende do ambiente físico do Lucas |
| casos que precisem da 1.5.3 instalada / `ref153` | fora do job | dependem da instalação/cópia local; nenhum caso atual do `test:janela` depende disso (usa fixtures/estado travado/shim) |
| permissão de Acessibilidade do macOS | fora do job | CI não tem a permissão; os casos do `test:janela` que dependem dela ficam pulados com `SUMMA_TESTE_CI=1` |

## Casos pulados no CI (`SUMMA_TESTE_CI=1`)

Motivo único: usam `gestos.swift` (eventos CGEvent de clique/tecla) e
exigem permissão de Acessibilidade do macOS. Sem `SUMMA_TESTE_CI=1`
(local) continuam obrigatórios e com os mesmos critérios.

| Caso | Motivo do pulo no CI |
|---|---|
| `primeira-abertura` | usa `gestos.swift` (CGEvent) e exige permissão de Acessibilidade do macOS |
| `configuracoes` | usa `gestos.swift` (CGEvent) e exige permissão de Acessibilidade do macOS |
| `modelo-recusado` | usa `gestos.swift` (CGEvent) e exige permissão de Acessibilidade do macOS |
| `conta-recusada` | usa `gestos.swift` (CGEvent) e exige permissão de Acessibilidade do macOS |
| `erro-generico` | usa `gestos.swift` (CGEvent) e exige permissão de Acessibilidade do macOS |
| `compactacao-falha` | usa `gestos.swift` (CGEvent) e exige permissão de Acessibilidade do macOS |

Os demais casos do `test:janela` rodam no CI sem afrouxamento:
`boot-eventos`, `primeira-pagina`, `salto-impressa-700`, `busca-contador`,
`chat-formulas`, `geogebra-carregado`, `tema-claro`, `casca-livre`,
`casca-curso`, `boot-sem-regravar`, `tema-escuro`.

## Gates (bash, nesta worktree)

- `npm test`: `tests 1151`, `pass 1148`, `fail 0`, `cancelled 0`, `skipped 3`, `duration_ms 42686.898458`.
- `npm run check`: `check: sintaxe ok em 431 arquivos.` e `guarda-sementes: ok — nenhuma semente fora de scripts/semente-estado-travado.mjs nem de scripts/estado-travado/MODULO.txt; 62 entrada(s) na allowlist conferem; 148 declarações no módulo travado.`
- `npm run verify:fidelidade`: `verify:fidelidade: ok — 673 arquivos conferem com desk/src v1.5.3 (nenhum byte divergiu).`
- `node --test tests/testes-janela-ci.test.mjs`: 1/1 pass.
- YAML do workflow parseado (Ruby Psych): jobs `confirmar-verificado-em-t3`, `instaladores`, `suite-mac`; `suite-mac` com 13 passos.

## Lacunas

- O job **só roda no CI**; não foi executado neste Mac e o push/run fica com a orquestradora. Não houve build local nem abertura do app.
- `test:janela` no runner `macos-15` ainda não foi observado de verdade: depende de sessão gráfica, `screencapture` e Swift disponíveis no runner. `geogebra-carregado` continua dependendo de rede na 1ª abertura (critério não mudou; se o runner bloquear, falha honesta, não skip).
- A cópia do bundle normal no CI não repete a checagem de `mtime` (`bundle_deste_build`) do `suite-mac.sh`; a garantia é o build fresco no mesmo job, copiado antes dos builds do atualizador (que sobrescrevem `target/release/bundle/macos`).
- O job faz três builds release (normal + atualizador 0.1.0 + atualizador 0.1.1); `timeout-minutes: 90` é uma estimativa, não medida em CI ainda.
- `test:janela` e `test:atualizador` não foram rodados localmente (regra de não abrir o app no Mac); a prova de execução deles será o primeiro run do job.
- Push pendente (feito pela orquestradora).
