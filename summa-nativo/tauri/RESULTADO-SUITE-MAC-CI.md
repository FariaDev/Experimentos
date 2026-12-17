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

## Rodada 2 (CI 50091256664)

Data: 17/12/2026. Worktree `/Volumes/Hd 1tb/summa-slices/navegacao-residual`,
branch `t3/suite-mac-ci` (HEAD de partida `9f2b777e`). Sem push, sem trailer,
sem abrir o app no Mac. Log e artefatos baixados só para leitura/inspeção em
pasta temporária (`gh run view 50091256664 --log-failed`,
`gh run download 50091256664 -n suite-mac-test-janela`,
`summa-nativo-tauri-macos`).

### Causa real

**1) `boot-eventos`, `primeira-pagina`, `tema-claro`, `tema-escuro` — janela
não ativada no runner; `requestAnimationFrame` suspenso.**

- `suite-mac/test-janela.log:9,10,15,19`: os quatro falham só por ausência de
  `primeira_pagina_pdf` (`boot-eventos` também exige `primeira_pintura`, que
  chegou); o retrato já mostra `"estado":"PDF aberto","pagina":"física 1 de
  1000 · impressa i"` e 14 retratos recebidos em 30 s. O PDF abriu e o app
  respondeu; não é lentidão nem PDF ausente (`test-janela.log:8` mostra a
  geração antes de o caso começar; os casos que não esperam o evento passaram
  em `:11-14`, inclusive `salto-impressa-700` em 22,3 s e `busca-contador` em
  13,5 s).
- `summa-nativo/tauri/src/leitor.js:235`: `primeira_pagina_pdf` é emitido só
  depois de **dois** `requestAnimationFrame`; `src/main.js:115` usa o mesmo
  padrão para `primeira_pintura`, que disparou no início do boot antes de o
  WKWebView ficar sem quadro.
- O harness só ativava a janela (`scripts/ativar-app.swift`) dentro de
  `fotografar` (`testes-janela/executar.mjs`), depois da espera do evento; os
  casos que esperavam `primeira_pagina_pdf` nunca ativavam a janela. Sonda
  WKWebView local desta rodada: com a view oculta, `requestAnimationFrame`
  não chega; ao mostrar/ativar a mesma view, o callback pendente executa
  (`RAF1`/`RAF2`). É o mesmo motivo que o comentário de `fotografar` já
  registrava para a captura sair preta.

**2) `boot-sem-regravar` — `DOMContentLoaded` chegou antes de
`globalThis.__summaB7` no WebKit do runner; `estudoB7` cacheou núcleos
vazios.**

- Artefato `janela/boot-sem-regravar-run/desk.log:118`:
  `SUMMA_CASCA STUB desk.init.review "Caderno isolado indisponível: TypeError:
  undefined is not an object (evaluating 'reviewCore.maxItems')"`; `:142`:
  `desk.caderno.boot "total=0 hoje=0 selo=0 pergunta=\"\""`; `:140` toast
  `"Não foi possível carregar a agenda: undefined is not an object ..."`.
  O mesmo `desk.init.review` aparece em `casca-curso-run/desk.log:118`; em
  `casca-livre-run/desk.log:90` não aparece porque a aba Livre devolve
  `dados.review=[]` sem chamar `lerItensReview` (`shim-boot.mjs:3845-3847`).
- Em todos os três boots de casca, `desk.log:26-53` traz o laço
  `registrar` de `obterEstudoB7()` (`desk.studyNotesRead ... "B.7"` até
  `desk.courseNotesOpenObsidian "B.7"`) **antes** de `desk.init` (`:89/90`).
  O único chamador direto antes do init é `acompanharCicloEstudo` em
  `DOMContentLoaded` (`casca-real/shim-boot.mjs:8850-8870`), que chama
  `avisarCicloEstudo('show')` → `obterEstudoB7()` (`:8839-8842`).
- Em `casca-real/shim-boot.mjs:2795-2797`, `obterEstudoB7()` usa
  `nucleosB7()` → `globalThis.__summaB7 || {nucleos:{}, ajudantes:{}}`;
  `casca-real/estudo-shim.mjs:158` faz `const reviewCore = nucleos.review`.
  Como no runner (macOS 15.8.3 / WebKit mais antigo que o local) o
  `DOMContentLoaded` disparou antes de o módulo do renderer publicar
  `globalThis.__summaB7` (`casca-real/nucleos-casca.mjs:121`), o singleton
  `estudoB7` nasceu com `reviewCore === undefined` e ficou cacheado; o
  `enriquecerB7` do `init` falhou em `reviewCore.maxItems`, o Caderno ficou
  vazio e `studyReviewToday` caiu no mesmo erro. No Safari 27 local o
  `DOMContentLoaded` espera o módulo começar e `__summaB7` já existe; em
  ambos os casos a dependência de só `DOMContentLoaded` era a corrida.

### Correção

- **Harness (`testes-janela/ci.mjs`, `testes-janela/executar.mjs`)**:
  `ativarAppNoInicio(pid, {ci, rodar, dormir})` ativa a janela no início do
  caso **somente no CI** (`SUMMA_TESTE_CI=1`, usando o mesmo
  `scripts/ativar-app.swift` de `fotografar`), repetindo até o stdout do
  script confirmar `ativado` (o pid pode ainda não estar no
  `NSRunningApplication`). `SessaoApp` guarda `this.ativacao` e o `principal`
  faz `await sessao.ativacao` antes de `caso.correr(sessao)`
  (`executar.mjs:256-264,788`). Localmente `ci=false` não chama nada: casos,
  timeouts e critérios locais ficam iguais. Provado em
  `tests/testes-janela-ci.test.mjs` (local não chama `rodar`; CI repete até
  `ativado`; esgota tentativas retornando `false`).
- **App/shim (`casca-real/nucleos-casca.mjs`, `casca-real/shim-boot.mjs`,
  `casca.html`)**: `nucleos-casca.mjs:121-128` publica `globalThis.__summaB7`
  e dispara `summa:nucleos-prontos` em `document`;
  `shim-boot.mjs:8850-8861` fez `acompanharCicloEstudo` esperar
  `__summaB7` (se `DOMContentLoaded` chegar antes, registra o ouvinte do
  evento e só então emite `show`/`visibilitychange`); o batimento de 15 s
  também ignora enquanto `__summaB7` não existe (`:8825`). `casca.html` foi
  regenerado só pelo gerador (2×): CSP `sha256-+hdoGmHvux/iW8AYWhJCPKwY4tXHUpGfcCUxNzrBjUo=`
  → `sha256-uHR3diDKK/jj6HGnbHQxsnQVbRFrfgFkfo1lf/mNyAs=`, depois `shim
  inalterado (sha256-uHR3diDKK/jj6HGnbHQxsnQVbRFrfgFkfo1lf/mNyAs=)`;
  sha256 de `casca.html` `e99cb14a86a46f48dfbea28d7954a7acb59797c1ce60030c9d1b863206b57c4c`.
  Provado em `tests/casca-revisao-vazia-porte.test.mjs`: novo caso dispara
  `DOMContentLoaded` **sem** `__summaB7`, confere `study-stats` ainda
  `frozen:true` (o `show` não roda cedo), publica `__summaB7` e o evento, e
  então `studyReviewToday` devolve 4/2 com `meta.frozen:false` e
  `meta.lifecycle.kind='show'`; outro caso confere o evento emitido por
  `nucleos-casca.mjs`. Também reexecutei o WKWebView local sobre o `dist`
  reconstruído com a correção: `desk.caderno.boot total=4 hoje=2 selo=2`.
- Nada em `casca-real/src`, `scripts/semente-*`, `scripts/estado-travado/`,
  `ESTADO.md`, `PARIDADE.md` ou Rust foi tocado.

### Diff do workflow

Nesta rodada o workflow **não foi alterado**. O diff contra a base continua
com o bloco `suite-mac` só em linhas `+` (140 linhas `+`, 0 linhas `-`):

```sh
git diff origin/summa-nativo/fase-1 -- .github/workflows/summa-nativo-tauri-builds.yml \
  | grep -E '^[-+]' | grep -v '^+++\|^---' | cut -c1 | sort | uniq -c
#     140 +
```

(é o mesmo diff já colado na seção "Diff do workflow (colado)" acima).

### Gates (bash, nesta worktree)

- `node --test tests/casca-revisao-vazia-porte.test.mjs tests/testes-janela-ci.test.mjs`:
  `tests 5 / pass 5 / fail 0`.
- `npm test`: `tests 1154 / suites 9 / pass 1151 / fail 0 / cancelled 0 /
  skipped 3 / todo 0 / duration_ms 43105.259334`.
- `npm run check`: `check: sintaxe ok em 431 arquivos.` e
  `guarda-sementes: ok — nenhuma semente fora de scripts/semente-estado-travado.mjs
  nem de scripts/estado-travado/MODULO.txt; 62 entrada(s) na allowlist conferem;
  148 declarações no módulo travado.`
- `npm run verify:fidelidade`: `verify:fidelidade: ok — 673 arquivos conferem
  com desk/src v1.5.3 (nenhum byte divergiu).`
- `git diff --stat` (código + este resultado): `8 files changed, 318
  insertions(+), 5 deletions(-)`; só o código/testes: `7 files changed, 174
  insertions(+), 5 deletions(-)`.

### Lacunas

- A rodada 2 ainda não foi observada no CI: o push/run é da orquestradora.
  A ordem `DOMContentLoaded` antes do módulo foi inferida dos logs/artefatos
  da rodada 1 (o `desk.init.review` com `reviewCore` indefinido + o laço de
  registro de `obterEstudoB7` antes do init) e reproduzida no teste Node;
  não houve execução do `.app` no Mac 27 nem no runner macOS 15.
- A ativação da janela no harness depende de `ativar-app.swift` achar o pid
  em `NSRunningApplication` (repete 10× a cada 200 ms); se o runner não
  ativar a janela, os casos continuam falhando honestamente pelos mesmos
  critérios e prazos (nada foi afrouxado).
- `test:atualizador` continua sem observação em CI: a rodada 1 parou antes
  do passo; a rodada 2 dirá.
- O caso `boot-sem-regravar` e a publicação de núcleos foram corrigidos no
  shim do app (fora do workflow), porque a corrida é de boot do WKWebView,
  não do job; a verificação de fidelidade (673 arquivos) seguiu verde.

## Rodada 3 (CI 50106360825 em 185c2437)

Data: 17/12/2026. Worktree `/Volumes/Hd 1tb/summa-slices/fix-paleta-2`,
branch `t3/suite-mac-ci` (HEAD de partida `185c2437`). Sem trailer, sem
abrir o app no Mac. Commits desta rodada: `2ef24c6a` (1ª hipótese, ponte
rAF→timer no CI — descartada), `c38d5062` (diagnóstico de `pintarPagina`
e stderr no artefato) e `92682189` (correção final, run verde
50129464334). O commit seguinte só acrescenta esta seção ao RESULTADO.

### Causa raiz

**O `page.render` do pdf.js 6.5.438 lançava `TypeError` síncrono em
`getOptionalContentConfig` porque o WebKit do runner não tem
`Map.prototype.getOrInsertComputed`; o `catch` silencioso de
`pintarPagina` deixava a página sem canvas e sem `primeira_pagina_pdf`.**

- `summa-nativo/tauri/src/leitor.js:204-209`: `pintarPagina(1)` chama
  `pagina.render({..., intent: 'display'})`. O `el.append(canvas)` só
  vem depois (`:212`), e `el._pintada = true` (`:228`) + o agendamento de
  `primeira_pagina_pdf` (`:232-237`) só depois de `tarefa.promise`.
- `node_modules/pdfjs-dist/build/pdf.mjs:16675`: no início de
  `PDFPageProxy.render`, `optionalContentConfigPromise ||=
  this._transport.getOptionalContentConfig(renderingIntent)`. Em
  `:17714-17716`, `getOptionalContentConfig` chama
  `this.#methodPromises.getOrInsertComputed(...)`. A linha seguinte do
  próprio `render` (`:16676`) e o worker (`pdf.worker.mjs`: 18 usos de
  `getOrInsertComputed`, 17 de `Math.sumPrecise`, 4 de `Promise.try`)
  também dependem dos builtins novos (ES2026).
- O stderr capturado no run 50125638669 (commit `c38d5062`, arquivo
  `janela/boot-eventos-stderr.log`) mostra a falha real, não a hipótese
  de rAF:
  `pintarPagina erro n=1: getOptionalContentConfig@tauri://localhost/assets/pdf-DipdKTYB.js:44:167177`.
  A coluna 167177 cai exatamente em
  `this.#n.getOrInsertComputed(t,...)` dentro de
  `getOptionalContentConfig` (o stack do JSC não traz a mensagem do
  TypeError; o teste de regressão confirma que o build legacy repõe os
  três builtins quando são apagados).
- O `TypeError` síncrono cai no `catch` de `pintarPagina`
  (`src/leitor.js:239-242`, antes `catch {}`), que deixava `_pintada =
  false` e nenhum canvas no DOM. `esperarPaginaPintada(1)`
  (`src/leitor.js:169-177`) espera 5 s e devolve `false`; `abrir()`
  ignora o retorno (`src/leitor.js:451`) e `src/main.js:183` escreve
  `estado = 'PDF aberto'`. O texto `pagina = "física 1 de 1000 · impressa
  i"` já vem de `montarCasca` → `apresentarPaginaAtual`
  (`src/leitor.js:158`) antes de qualquer pintura. Por isso o retrato
  parecia saudável e `primeira_pagina_pdf` nunca era agendado.
- A hipótese da rodada 2 (rAF suspenso) não se confirmou: a
  `primeira_pintura` de dois rAF (`src/main.js:125`) chegava, e o
  diagnóstico do run 50125638669 registrou `hidden=false/visible dpr=1
  fonts=loaded`; o erro era síncrono dentro de `page.render`. O artefato
  dos runs vermelhos 50106360825 e 50120328157 tinha a área do PDF 100%
  branca (0 pixel ≠ 255 abaixo da toolbar, só a barra de rolagem): a
  caixa `.pdf-page` sem canvas. No run verde 50129464334, `boot-eventos`
  dá `página media=237 desvio=52` e `salto-impressa-700` dá
  `pagina_px desvio=52` (antes 9, vindo da barra de ferramentas), e as
  capturas têm ~44 mil pixels não brancos na área do PDF.

### Correção

- **Build legacy do próprio pdf.js, só no CI**
  (`SUMMA_TESTE_CI=1`): o build `legacy/` do pdf.js 6.5.438 já traz os
  polyfills core-js (`Map.prototype.getOrInsertComputed`, `Math.sumPrecise`,
  `Promise.try`, `Uint8Array.fromBase64` etc.) e é o mesmo renderizador.
  Localmente (`testeCi=false`) o build moderno continua igual.
- `summa-nativo/tauri/src-tauri/src/lib.rs:105-109,311`: `ConfigInicial`
  ganha `teste_ci: bool` lido de `SUMMA_TESTE_CI == "1"`.
- `summa-nativo/tauri/src/main.js:12,42-50`: `configurarPdfjsLegado(true)`
  quando `config.testeCi` (só na fatia; a casca redireciona antes).
- `summa-nativo/tauri/src/pdf/pdfjs-loader.mjs:15-62,88-90`:
  `configurarPdfjsLegado`, `pdfjsLegadoAtivo`, `moduloPdfjsPara`,
  `workerPdfjsPara`; o loader padrão escolhe
  `pdfjs-dist/legacy/build/pdf.mjs` e o worker
  `pdfjs-dist/legacy/build/pdf.worker.mjs?url` no modo CI (com fallback de
  URL), e o build moderno fora do CI.
- `summa-nativo/tauri/src/leitor.js:214-216,239-240`: erro/rejeição de
  `pintarPagina` agora aparece no stderr com `SUMMA_NATIVO_DEBUG=1` (não
  fica mais engolido sem rastro).
- `summa-nativo/tauri/testes-janela/executar.mjs:183-184,241,802-804`:
  no CI grava `<caso>-stderr.log` na pasta de saída (vai no artefato
  `suite-mac-test-janela`), sem mudar caso, critério ou tolerância.
- `summa-nativo/tauri/tests/pdfjs-loader-ci.test.mjs`: teste de
  regressão (desligado por padrão; CI escolhe módulo+worker legacy; em
  processo filho apaga `Map.prototype.getOrInsertComputed`,
  `Math.sumPrecise` e `Promise.try`, importa o build legacy e exige os
  três de volta).
- `testes-janela/README.md`: documenta a troca para o build legacy no CI.
- O workflow **não foi alterado** nesta rodada; contra
  `origin/summa-nativo/fase-1` o diff do arquivo continua com 140 linhas
  `+` e 0 linhas `-` (só o bloco do job `suite-mac`).

### Diff da correção (contra 185c2437)

```diff
diff --git a/summa-nativo/tauri/src-tauri/src/lib.rs b/summa-nativo/tauri/src-tauri/src/lib.rs
index 3c0f4e5b..26cd851b 100644
--- a/summa-nativo/tauri/src-tauri/src/lib.rs
+++ b/summa-nativo/tauri/src-tauri/src/lib.rs
@@ -102,6 +102,11 @@ pub struct ConfigInicial {
     /// `?lang=` também no virgem — sem ele, o virgem em sistema `en`
     /// pintava os fallbacks PT antes do catálogo (sem `i18n-pending`).
     pub idioma_resolvido: String,
+    /// suite-mac-ci: no CI (`SUMMA_TESTE_CI=1`) o WKWebView do runner não
+    /// tem os builtins novos que o pdf.js 6.5 usa no render; o renderer
+    /// troca para o build `legacy/` do pdf.js (polyfills core-js,
+    /// `src/pdf/pdfjs-loader.mjs`). Fora do CI fica desligado.
+    pub teste_ci: bool,
 }

 /// Nome da pasta própria de dados do porte, ao lado da antiga nos
@@ -303,6 +308,7 @@ fn ler_config_inicial() -> ConfigInicial {
         casca_dir: dir_casca_sem_criar(),
         idioma_salvo: idioma_salvo_do_estado(),
         idioma_resolvido: idioma_resolvido_do_processo().to_string(),
+        teste_ci: std::env::var("SUMMA_TESTE_CI").as_deref() == Ok("1"),
     }
 }

diff --git a/summa-nativo/tauri/src/leitor.js b/summa-nativo/tauri/src/leitor.js
index e6c9d1ed..81108b9f 100644
--- a/summa-nativo/tauri/src/leitor.js
+++ b/summa-nativo/tauri/src/leitor.js
@@ -211,7 +211,9 @@ export function criarLeitor({viewportEl, documentoEl, callbacks = {}}) {
       tarefas.set(n, tarefa);
       el.append(canvas);
       const camada = await makeTextLayer(pagina, viewport).catch(() => null);
-      await tarefa.promise.catch(() => {});
+      await tarefa.promise.catch((erro) => {
+        if (window.__SUMMA_DEBUG__) window.desk?.logError?.(`pintarPagina tarefa.promise rejeitou n=${n}: ${erro?.stack ?? erro}`);
+      });
       if (vencida()) {
         canvas.width = 0;
         canvas.height = 0;
@@ -234,7 +236,8 @@ export function criarLeitor({viewportEl, documentoEl, callbacks = {}}) {
            `primeira_pintura` em main.js). */
         requestAnimationFrame(() => requestAnimationFrame(() => apresentarPrimeira()));
       }
-    } catch {
+    } catch (erro) {
+      if (window.__SUMMA_DEBUG__) window.desk?.logError?.(`pintarPagina erro n=${n}: ${erro?.stack ?? erro}`);
       /* Página que falha fica com a caixa; a rolagem tenta de novo. */
       if (!vencida()) el._pintada = false;
     } finally {
diff --git a/summa-nativo/tauri/src/main.js b/summa-nativo/tauri/src/main.js
index 42cf1ac0..be35a223 100644
--- a/summa-nativo/tauri/src/main.js
+++ b/summa-nativo/tauri/src/main.js
@@ -9,6 +9,7 @@ import {invoke} from '@tauri-apps/api/core';
 import {instalarCalcoElectron} from './calco-electron.js';
 import {criarLeitor} from './leitor.js';
 import {iniciarStreamingChat} from './chat-fatia.js';
+import {configurarPdfjsLegado} from './pdf/pdfjs-loader.mjs';

 /** @param {string} seletor @returns {HTMLElement} */
 function elemento(seletor) {
@@ -38,6 +39,15 @@ async function main() {
     location.replace(destino.href);
     return;
   }
+  /* No CI (`SUMMA_TESTE_CI=1`, lido pelo Rust em config_inicial) o WKWebView
+     do runner não tem os builtins novos que o pdf.js 6.5 usa no render
+     (`Map.prototype.getOrInsertComputed` em getOptionalContentConfig/render,
+     `Math.sumPrecise` no worker): `page.render` lançava TypeError síncrono e
+     o catch de pintarPagina deixava a página sem canvas e sem
+     `primeira_pagina_pdf`. O build `legacy/` do próprio pdf.js traz os
+     polyfills core-js e é o mesmo renderizador; localmente
+     (`testeCi=false`) o build moderno continua igual. */
+  if (config.testeCi) configurarPdfjsLegado(true);
   if (config.debug) window.__SUMMA_DEBUG__ = true;
   const parametros = new URLSearchParams(location.search);
   const tema = parametros.get('tema') ?? config.tema ?? 'claro';
diff --git a/summa-nativo/tauri/src/pdf/pdfjs-loader.mjs b/summa-nativo/tauri/src/pdf/pdfjs-loader.mjs
index d7d07138..379323d7 100644
--- a/summa-nativo/tauri/src/pdf/pdfjs-loader.mjs
+++ b/summa-nativo/tauri/src/pdf/pdfjs-loader.mjs
@@ -13,9 +13,46 @@
    seguem relativas à base (ver pdfjsDataUrls), copiadas para o build pelo
    vite.config.js. */
 const WORKER_URL_FALLBACK = new URL('../../node_modules/pdfjs-dist/build/pdf.worker.mjs', import.meta.url).href;
+const WORKER_URL_LEGADO_FALLBACK = new URL('../../node_modules/pdfjs-dist/legacy/build/pdf.worker.mjs', import.meta.url).href;
+
+/* suite-mac-ci: no CI (`SUMMA_TESTE_CI=1`, lido no Rust e repassado por
+   `configurarPdfjsLegado`) o WKWebView do runner não tem os builtins novos
+   que o pdf.js 6.5 usa no render (`Map.prototype.getOrInsertComputed` em
+   `getOptionalContentConfig`/`render`, `Math.sumPrecise` no worker etc.);
+   o build `legacy/` do próprio pdf.js traz os polyfills core-js e é o mesmo
+   renderizador. Fora do CI o build moderno continua igual. */
+let pdfjsLegado = false;
+
+/** Liga/desliga o build legado do pdf.js (só o CI liga). @param {boolean} ativo */
+export function configurarPdfjsLegado(ativo) {
+  pdfjsLegado = ativo === true;
+}
+
+/** @returns {boolean} */
+export function pdfjsLegadoAtivo() {
+  return pdfjsLegado;
+}
+
+/** Caminho do módulo principal do pdf.js para o modo pedido. @param {boolean} legado @returns {string} */
+export function moduloPdfjsPara(legado) {
+  return legado ? 'pdfjs-dist/legacy/build/pdf.mjs' : 'pdfjs-dist/build/pdf.mjs';
+}
+
+/** Caminho do worker do pdf.js para o modo pedido. @param {boolean} legado @returns {string} */
+export function workerPdfjsPara(legado) {
+  return legado ? 'pdfjs-dist/legacy/build/pdf.worker.mjs' : 'pdfjs-dist/build/pdf.worker.mjs';
+}

 /** URL do worker do pdf.js: asset do Vite no app, caminho do fonte no resto. @returns {Promise<string>} */
 async function resolverWorkerUrl() {
+  if (pdfjsLegado) {
+    try {
+      const modulo = await import('pdfjs-dist/legacy/build/pdf.worker.mjs?url');
+      return modulo.default || WORKER_URL_LEGADO_FALLBACK;
+    } catch {
+      return WORKER_URL_LEGADO_FALLBACK;
+    }
+  }
   try {
     const modulo = await import('pdfjs-dist/build/pdf.worker.mjs?url');
     return modulo.default || WORKER_URL_FALLBACK;
@@ -48,7 +85,9 @@ export function pdfjsDataUrls(base) {
  * @example const loadPdfjs = createPdfjsLoader();
  * const pdfjs = await loadPdfjs();
  */
-export function createPdfjsLoader({load = () => import('pdfjs-dist/build/pdf.mjs')} = {}) {
+export function createPdfjsLoader({load = () => (pdfjsLegado
+  ? import('pdfjs-dist/legacy/build/pdf.mjs')
+  : import('pdfjs-dist/build/pdf.mjs'))} = {}) {
   /** @type {Promise<any> | null} */
   let pending = null;
   return function loadPdfjs() {
diff --git a/summa-nativo/tauri/testes-janela/README.md b/summa-nativo/tauri/testes-janela/README.md
index 3bfabbfa..8a37706c 100644
--- a/summa-nativo/tauri/testes-janela/README.md
+++ b/summa-nativo/tauri/testes-janela/README.md
@@ -78,6 +78,12 @@ observáveis independentes**: evento do stdout (Rust), retrato do espelho
 processo). Os limiares de pixel foram calibrados nas capturas existentes
 em `../capturas/` (página pintada: média ~230, desvio ~66–73; barra clara
 254 × escura 32; applet desvio 11–22 contra ~0 do carregamento).
+No CI (`SUMMA_TESTE_CI=1`) o `.app` também troca o pdf.js pelo build
+`legacy/` (`src/pdf/pdfjs-loader.mjs`): o WKWebView do runner não tem os
+builtins novos que o pdf.js 6.5 usa no render
+(`Map.prototype.getOrInsertComputed`, `Math.sumPrecise` no worker), e o
+build legado do próprio pdf.js traz os polyfills core-js sem mudar o
+renderizador. Fora do CI o build moderno continua igual.

 ## O que cada caso prova

diff --git a/summa-nativo/tauri/testes-janela/executar.mjs b/summa-nativo/tauri/testes-janela/executar.mjs
index 69f50838..a0add5ba 100644
--- a/summa-nativo/tauri/testes-janela/executar.mjs
+++ b/summa-nativo/tauri/testes-janela/executar.mjs
@@ -180,6 +180,8 @@ class SessaoApp {
     this.morto = false;
     this.cascaDir = '';
     this.lojasBootAntes = null;
+    /** @type {string[]} */
+    this.linhasStderr = [];

     if (envExtra.SUMMA_NATIVO_CASCA_DIR) {
       /* boot-sem-regravar: a pasta isolada nasce do estado travado
@@ -236,6 +238,7 @@ class SessaoApp {
       while ((i = this.bufferStderr.indexOf('\n')) >= 0) {
         const linha = this.bufferStderr.slice(0, i);
         this.bufferStderr = this.bufferStderr.slice(i + 1);
+        this.linhasStderr.push(linha);
         if (linha.includes('SUMMA_CASCA ')) this.casacaLinhas.push(linha.trim());
         const espelho = /SUMMA_CASCA REAL desk\.espelho(Ui|Turno|Mensagens) (\{.*\})/.exec(linha);
         if (espelho) {
@@ -796,6 +799,9 @@ async function principal() {
     } finally {
       await sessao.matar();
       await dormir(400);
+      if (ci && sessao.linhasStderr.length) {
+        writeFileSync(join(SAIDA, `${caso.nome}-stderr.log`), `${sessao.linhasStderr.join('\n')}\n`);
+      }
     }
   }

diff --git a/summa-nativo/tauri/tests/pdfjs-loader-ci.test.mjs b/summa-nativo/tauri/tests/pdfjs-loader-ci.test.mjs
new file mode 100644
index 00000000..55e0bb4c
--- /dev/null
+++ b/summa-nativo/tauri/tests/pdfjs-loader-ci.test.mjs
@@ -0,0 +1,51 @@
+// @ts-check
+import assert from 'node:assert/strict';
+import {execFileSync} from 'node:child_process';
+import test from 'node:test';
+
+import {
+  configurarPdfjsLegado,
+  moduloPdfjsPara,
+  pdfjsLegadoAtivo,
+  workerPdfjsPara,
+} from '../src/pdf/pdfjs-loader.mjs';
+
+test('pdfjs legado: desligado por padrão; CI escolhe módulo e worker legacy/', () => {
+  configurarPdfjsLegado(false);
+  assert.equal(pdfjsLegadoAtivo(), false);
+  assert.equal(moduloPdfjsPara(false), 'pdfjs-dist/build/pdf.mjs');
+  assert.equal(workerPdfjsPara(false), 'pdfjs-dist/build/pdf.worker.mjs');
+  configurarPdfjsLegado(true);
+  assert.equal(pdfjsLegadoAtivo(), true);
+  assert.equal(moduloPdfjsPara(true), 'pdfjs-dist/legacy/build/pdf.mjs');
+  assert.equal(workerPdfjsPara(true), 'pdfjs-dist/legacy/build/pdf.worker.mjs');
+  configurarPdfjsLegado(false);
+});
+
+test('pdfjs legado: polyfills do build legacy repõem getOrInsertComputed, sumPrecise e Promise.try', () => {
+  /* Simula o WebKit do runner sem os builtins novos: o build legacy do
+     pdf.js precisa repô-los ao carregar (era o TypeError síncrono em
+     getOptionalContentConfig que deixava a página sem pintura no CI). */
+  const script = `
+    delete Map.prototype.getOrInsertComputed;
+    delete Math.sumPrecise;
+    delete Promise.try;
+    const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
+    const faltando = [
+      ['Map.getOrInsertComputed', typeof Map.prototype.getOrInsertComputed],
+      ['Math.sumPrecise', typeof Math.sumPrecise],
+      ['Promise.try', typeof Promise.try],
+    ].filter(([, tipo]) => tipo !== 'function');
+    if (faltando.length) {
+      console.error(JSON.stringify(faltando));
+      process.exit(1);
+    }
+    console.log(pdfjs.version);
+  `;
+  const saida = execFileSync(process.execPath, ['--input-type=module', '-e', script], {
+    cwd: new URL('..', import.meta.url),
+    encoding: 'utf8',
+    timeout: 30000,
+  });
+  assert.match(saida, /^6\.\d+\.\d+/);
+});
```

`git diff --stat 185c2437..92682189` (sem o RESULTADO): `7 files changed,
124 insertions(+), 3 deletions(-)`.

### Gates (bash, nesta worktree)

- `node --test tests/pdfjs-loader-ci.test.mjs tests/testes-janela-ci.test.mjs`:
  `tests 4 / pass 4 / fail 0`.
- `npm run check`: `check: sintaxe ok em 432 arquivos.` e
  `guarda-sementes: ok — nenhuma semente fora de scripts/semente-estado-travado.mjs
  nem de scripts/estado-travado/MODULO.txt; 62 entrada(s) na allowlist conferem;
  148 declarações no módulo travado.`
- `npm test`: `tests 1156 / suites 9 / pass 1153 / fail 0 / cancelled 0 /
  skipped 3 / todo 0 / duration_ms 42885.429667`.
- `npm run verify:fidelidade`: `verify:fidelidade: ok — 673 arquivos conferem
  com desk/src v1.5.3 (nenhum byte divergiu).`
- `node scripts/gerar-shim-casca.mjs` 2×:
  `gerar-shim-casca: shim inalterado (sha256-uHR3diDKK/jj6HGnbHQxsnQVbRFrfgFkfo1lf/mNyAs=)`
  nas duas passagens.
- `npm run build` (Vite local, `dist/` ignorado): `✓ 518 modules transformed.
  ✓ built in 11.86s`; emite `pdf.worker-*.mjs` moderno e legacy (assets
  extras só usados quando `testeCi` liga o legacy).

### CI (run 50129464334 em 92682189)

`https://github.com/FariaDev/Experimentos/actions/runs/50129464334` —
`completed success`, head `926821891f8f449ef8e75eea34c09f77dfde18cb`.

| Job | Resultado |
|---|---|
| `confirmar SHA já verificado em t3/*` | `success` |
| `suite-mac` | `success` |
| `instaladores (macos)` | `success` |
| `instaladores (windows)` | `success` |
| `instaladores (linux)` | `success` |

Dentro do `suite-mac`:

- `Copiar pdfjs e gerar shim (2ª passagem inalterada)`: `success`; 2×
  `shim inalterado (sha256-uHR3diDKK/jj6HGnbHQxsnQVbRFrfgFkfo1lf/mNyAs=)`.
- `Build macOS assinado ad-hoc (.app + .dmg)`: `success` (ad-hoc `-`).
- `Testes de janela`: `success` — `11/11 casos passaram em 118.8 s`;
  `boot-eventos (14.5 s) pintura→página 1829 ms; página media=237 desvio=52`;
  `primeira-pagina (3.4 s)`;
  `salto-impressa-700 (11.0 s) pagina_px desvio=52`;
  `busca-contador (13.1 s)`;
  `chat-formulas (8.0 s)`;
  `geogebra-carregado (13.8 s)`;
  `tema-claro (6.7 s) tema=claro barra media=255`;
  `tema-escuro (7.2 s) tema=escuro barra media=32`;
  `casca-livre`, `casca-curso`, `boot-sem-regravar` passaram; os 6 casos
  de Acessibilidade continuam pulados com motivo explícito.
- `Builds de teste do atualizador`: `success`.
- `Testes do atualizador`: `success` — `RESULTADO: 4/4 PASS`
  (`atualiza-0.1.1`, `sem-versao-nova`, `assinatura-invalida`,
  `sem-rede`).
- Artefato `suite-mac-test-janela` publicado; `janela/*-stderr.log`
  presentes, e as capturas de `boot-eventos`, `salto-impressa-700`,
  `busca-contador`, `chat-formulas`, `tema-claro` e `tema-escuro` têm
  ~44 mil pixels não brancos na área do PDF (antes 0).

### Lacunas

- O job só roda no CI; não abri o app nem rodei `test:janela` local
  (regra da rodada). A prova de execução é o run 50129464334.
- A troca para o build legacy do pdf.js vale só com
  `SUMMA_TESTE_CI=1`; fora do CI o app segue no build moderno (o WebKit
  local macOS 27.2.1 tem os builtins). No CI o `dist` leva também o worker
  legacy (~2,4 MB) além do moderno.
- O `TypeError` do JSC não trouxe a mensagem no `erro.stack` capturado
  (só o frame `getOptionalContentConfig@...:44:167177`, coluna que cai em
  `this.#n.getOrInsertComputed`); a ausência do builtin no runner e a
  reposição pelo legacy foram confirmadas pelo teste de regressão em Node
  que apaga os três builtins antes de importar o build legacy.
- O push e o run foram feitos nesta rodada conforme pedido; o commit de
  documentação (esta seção) não altera código.

## Rodada 4 — pdf.js legacy sempre (main + worker), causa do boot-sem-regravar, versões e tempos

Data: 17/12/2026. Branch `t3/suite-mac-ci`; base final da fase-1
`origin/summa-nativo/fase-1` em `0af18ce6` (merges `2100e560` de `5d3c37ef`
e `c9ca88a9` de `0af18ce6`). Commits sem trailer `Co-Authored-By`.

### Caminho escolhido: build `legacy/` do pdf.js 6.5.438 SEMPRE

O app passa a carregar o build `legacy/` do próprio pdf.js 6.5.438 em todas
as plataformas, no contexto principal E no worker, sem troca por
`SUMMA_TESTE_CI` (removida de `src-tauri/src/lib.rs`, `src/main.js` e
`src/pdf/pdfjs-loader.mjs`). `scripts/copiar-pdfjs.mjs` copia worker e
`pdf.mjs` legacy; o `vite.config.js` reescreve o import do pdf.js da casca
real para o legacy; `casca-real` embarcado usa o worker legacy de
`public/pdfjs-worker/pdf.worker.mjs`.

Por quê: o build moderno do pdf.js 6.5.438 (main e worker) depende de
built-ins modernos ausentes no WebKit antigo, e o legacy não é só um
detalhe de polyfill — ele é o mesmo renderizador com os polyfills core-js
do pdf.js. Built-ins modernos usados pelo moderno (levantados no
`testes-fakes/fake-webkit-antigo.mjs`, que os apaga para provar o legacy):

- `Map.prototype.getOrInsertComputed`, `Map.prototype.getOrInsert`
- `WeakMap.prototype.getOrInsertComputed`, `WeakMap.prototype.getOrInsert`
- `Math.sumPrecise`, `Promise.try`
- `Uint8Array.fromBase64`, `Uint8Array.prototype.toBase64`, `toHex`,
  `setFromBase64`, `setFromHex`, `with`
- `Set.prototype.intersection`, `union`, `difference`,
  `symmetricDifference`, `isSubsetOf`, `isSupersetOf`, `isDisjointFrom`
- `Iterator.prototype.some`, `every`, `find`, `filter`, `map`, `flatMap`,
  `forEach`, `take`, `drop`, `toArray`
- `URL.parse`

O build `legacy/` repõe os 30 built-ins acima via core-js (o worker não
usa `Iterator.prototype.take/drop`). Fica de fora, de propósito,
`Promise.withResolvers`: o pdf.js 6.5.438 (legacy incluso) assume o nativo
da base Safari 18+ e não o polyfilla; por isso o mínimo efetivo do leitor
é Safari/WebKit 17.4+ (ver Versões mínimas).

O caminho antigo por polyfill dos 3 built-ins foi descartado porque o
moderno precisa de mais do que os 3 (`getOrInsertComputed`,
`Math.sumPrecise`, `Promise.try`): também `Set.intersection`/helpers de
`Iterator`/`Uint8Array.fromBase64`/`URL.parse`/`WeakMap.getOrInsert*`.
O teste `tests/pdfjs-legado.test.mjs` e os fakes nomeados
`testes-fakes/fake-webkit-antigo.mjs` / `fake-pdfjs-worker-antigo.mjs`
cobrem main e worker; `tests/pdfjs-loader-ci.test.mjs` foi substituído.

### Causa do `boot-sem-regravar` (teste/espelho, não relógio nem app)

Não é dependência de data/hora, fuso ou virada de dia, e não é código do
app (o `review.mjs`/`header-tabs.mjs` são cópia fiel 1.5.3 conferida pelo
`verify:fidelidade`). Prova nos runs:

- Run `50129464334` (rodada 3, `92682189`): `boot-sem-regravar` passou
  em `17.3 s` com `caderno total=4 hoje=2 selo=2 seen=2`.
- Run `50142298833` (rodada 4, `4be1b81a`, tentativas 1 e 2): falhou
  nas duas, em `3.5 s` e `4.4 s`, com o MESMO estado transitório:
  `desk.caderno.boot "total=4 hoje=4 selo=0 pergunta=\"O que o teorema
  garante?\""`. O stderr do artefato da tentativa 1 mostra
  `desk.relogioProva "congelado=1797260400000"` — o relógio congelado
  ESTAVA valendo. Se o relógio real (17/12) valesse, o selo seria 4,
  não 0: os 4 itens do `review.json` salvo aparecem todos como "hoje" e
  o selo da aba é 0.
- O harness usa relógio fixo `SUMMA_NATIVO_RELOGIO_PROVA=INSTANTE_CONGELADO_MS`
  (`testes-janela/executar.mjs:533`), `LANG/LC_ALL=pt_BR.UTF-8` e
  `ambienteIsolado` (o processo Node do harness e o app herdam o mesmo
  `TZ`/fuso do processo; a semente calcula os `due` com o mesmo dia local
  que o app usa sobre o instante congelado — não há UTC × local). A
  mesma dependência não existe na suíte local porque o caso usa o mesmo
  harness e semente.
- A causa é uma corrida no espelho de DOM do Caderno em
  `casca-real/shim-boot.mjs`: `review.mjs` pinta duas vezes ao abrir a
  aba — `drawReview()` chama `paint()` sincronamente com `board.data=null`
  (fallback `scheduleItems()` usa `S.reviewItems`: 4 itens, todos
  `dueNow=true`, e `notebook.attach(..., known?due:0)` = selo 0), e só
  depois `refresh()` aguarda `studyReviewToday()`, repinta com a grade
  real (2 vencendo hoje, 2 adiante) e atualiza o selo para 2. O espelho
  esperava apenas `#review-list .review-row` > 0, condição satisfeita
  sincronamente pela 1ª pintura; na rodada 3 leu depois do refresh, nas
  duas tentativas da rodada 4 leu o estado transitório 4/4/0.
- Correção só no harness/espelho (`casca-real/shim-boot.mjs` em
  `272ef05f`): observa a chamada `studyReviewToday` disparada pela
  abertura e só lê o DOM depois que ela resolve; timeout explícito em vez
  de publicar estado transitório. Nenhuma asserção foi afrouxada
  (`total === 4`, `hoje === 2`, `selo === 2` continuam). No run final
  `50154570729`, `boot-sem-regravar (17.4 s)` passou com
  `caderno total=4 hoje=2 selo=2 seen=2`.

### `window.__SUMMA_DEBUG__` / log de `pintarPagina`

Ligado exatamente por `SUMMA_NATIVO_DEBUG=1`: `src-tauri/src/lib.rs:302`
(`ConfigInicial.debug`) e `:473` (`ConfigCasca.debug`) fazem
`std::env::var("SUMMA_NATIVO_DEBUG").as_deref() == Ok("1")`; `src/main.js:41`
faz `if (config.debug) window.__SUMMA_DEBUG__ = true;`. Em
`src/leitor.js:214-216,239-242` o `catch` de `pintarPagina` só chama
`window.desk.logError` quando `window.__SUMMA_DEBUG__` é verdadeiro; na
UI o erro continua silencioso (1:1 com a 1.5.3), e o harness mantém
`<caso>-stderr.log` no artefato.

### Versões mínimas

- **Porte Tauri:** `src-tauri/tauri.conf.json` não define
  `bundle.macOS.minimumSystemVersion`; o default do Tauri 2 (crate
  `tauri-utils` 2.11.0, `Cargo.lock` com `tauri` 2.13.0) é `10.13`
  (`~/.cargo/registry/src/index.crates.io-1949cf8c6b5b557f/tauri-utils-2.11.0/src/config.rs:888,901,934,946-948`:
  `macos_minimum_system_version() -> Some("10.13")`). Ou seja, o porte
  declara macOS 10.13 — bem abaixo do que o leitor de PDF exige.
- **Electron 45 da 1.5.3:** `~/Developer/summa/desk/package.json` tem
  `electron: ^45.6.1` (instalado `45.6.1`). Electron 45 exige macOS 13
  (Ventura) ou superior: `docs/breaking-changes.md` do Electron 44 removeu
  o macOS 12 ("macOS 13 (Ventura) or later will be required to run Electron
  v44.0.0 and higher"), e o README do pacote `electron@45.6.1` declara
  `macOS (Ventura and up)`. O blog do Electron 45 (21/10/2026) confirma
  Chromium 156/V8 15.6/Node 24.22.0 no Electron 45.
- **Mínimo efetivo do leitor de PDF (legacy sem polyfill de
  `Promise.withResolvers`):** WebKit/Safari 17.4+ (Safari 17.4, de
  05/03/2024, adicionou `Promise.withResolvers`; disponível no macOS
  Sonoma 14.4, Ventura e Monterey via atualização de Safari). Na prática:
  macOS 12 Monterey ou 13 Ventura com Safari/WebKit ≥ 17.4, ou macOS
  14.4+ de fábrica; Big Sur (Safari 16.x no máximo) não atende.
- **Recomendação:** fixar `bundle.macOS.minimumSystemVersion` como
  `"13.0"` (Ventura), alinhando o piso do porte ao Electron 45 da 1.5.3
  (paridade de plataforma) e barrindo instalações em 10.13–12; quem
  quiser garantia sem depender da atualização de Safari pode usar
  `"14.4"`, ao custo de excluir Ventura/Monterey que a 1.5.3 suporta.
  A configuração não foi alterada nesta rodada.

### Tempos de render (moderno × legacy, mesmo PDF, mediana ≥ 5)

PDF sintético `/tmp/summa-nativo-1000.pdf` (sha256
`77548b5b5cdc5f503787ab07a514f54b06b34d9a4d34d6458b3db6d6ffa7614d`),
página 1 em escala 2× (canvas 1190×1684).

1. **Benchmark do pdf.js (main + worker, processo novo por amostra,
   `HOME`/`TMPDIR` temporários por amostra, n=7 alternando legacy e
   moderno, macOS 27.2.1, MacBook Air M2):**

   | Mediana (ms) | legacy | moderno |
   |---|---:|---:|
   | import/avaliar módulo (`eval`) | 34.3 | 12.2 |
   | abrir documento (`doc`) | 45.9 | 37.9 |
   | `page.render` (pintar página) | 60.7 | 56.3 |
   | total (eval+doc+render) | 141.1 | 107.4 |
   | pixels não brancos (canvas) | 160898 | 161257 |

   O legacy é ~34 ms (~32%) mais lento no total por causa do custo de
   carregar os polyfills core-js na avaliação do módulo; o desenho da
   página em si é equivalente (60.7 × 56.3 ms). Ambos pintam a página
   (160898 × 161257 pixels não brancos no canvas).

2. **App empacotado (casca real, base isolada `criarBaseIsolada` +
   `ambienteIsolado`, sem dados reais, mesma PDF, n=5 por variante,
   janela ativada):** mediana `spawn→1ª página` (evento
   `primeira_pagina_pdf`) de **1390 ms no moderno** e **1461 ms no legacy**
   (legacy +71 ms, ~5%; mediana `pintura→página`: 139 ms × 137 ms;
   primeira amostra legacy fria ficou 6075 ms e entra na mediana). A
   máquina estava compartilhada com builds de outras worktrees, então o
   benchmark do item 1 é a comparação controlada; o app confirma que o
   legacy cabe no mesmo budget (~1,4 s até a 1ª página).

### Pixels não brancos no runner macOS 15 (artefato final)

Artefato `suite-mac-test-janela` do run `50154570729` (id
`17162504135`), capturas da janela em 1024×681–682. Região do PDF do
harness (`pagina: 0.05,0.18,0.50,0.65`), pixels com algum canal RGB < 250
(contagem idêntica à do artefato verde da rodada 3 `50129464334`):

| Captura | pixels não brancos | área | média/desvio (`pixel.swift`) |
|---|---:|---:|---|
| `boot-eventos.png` | 36757 | 226816 | página media=237 desvio=52 |
| `salto-impressa-700.png` | 38759 | 227328 | `pagina_px desvio=52` |
| `busca-contador.png` | 43679 | 227328 | — |
| `chat-formulas.png` | 37015 | 227328 | chat media=231 desvio=41 |
| `tema-claro.png` | 37015 | 227328 | barra media=255 |
| `tema-escuro.png` | 63647 | 227328 | barra media=32 |

### Merge da fase-1, workflow e diff

- `origin/summa-nativo/fase-1` atual (`0af18ce6`) mesclado; `casca.html`
  resolvido com `--ours` e `node scripts/gerar-shim-casca.mjs` 2×:
  `shim inalterado (sha256-he9iAhgBpmac2FZ16J1KwIVg3C7UOMvGUesMTmO7GJ4=)`
  nas duas; 0 marcadores de conflito.
- `git diff origin/summa-nativo/fase-1 --stat -- .github/`: só
  `.github/workflows/summa-nativo-tauri-builds.yml | 140 ++++++++++++++++++++++++`
  (o job `suite-mac` acrescentado ao fim; os jobs da fase-1
  `checagem-rapida`, `notificacao-linux` e `dois-monitores-linux`
  continuam presentes e iguais).
- Diff de app code pedido atualizado em
  `/Volumes/Hd 1tb/summa-slices/orq5/diff-pdfjs-app.diff` (201 linhas,
  comando `git diff origin/summa-nativo/fase-1 -- summa-nativo/tauri/src
  summa-nativo/tauri/src-tauri summa-nativo/tauri/scripts
  summa-nativo/tauri/vite.config.js summa-nativo/tauri/casca-real
  ':!summa-nativo/tauri/casca-real/src'`): `casca-real/nucleos-casca.mjs`,
  `casca-real/shim-boot.mjs`, `scripts/copiar-pdfjs.mjs`,
  `src/leitor.js`, `src/pdf/pdfjs-loader.mjs`, `vite.config.js`
  (`src-tauri/src/lib.rs` e `src/main.js` ficam iguais à fase-1: o
  `teste_ci` da rodada 3 foi removido na rodada 4). O diff relativo a
  `185c2437` inclui as mudanças da fase-1 mesclada (53 arquivos,
  +4867/−672 nas mesmas pastas); o recorte só desta fatia é o arquivo
  acima e o `.github` +140.

### Gates (c9ca88a9, nesta worktree)

- `node scripts/gerar-shim-casca.mjs` 2×: `shim inalterado
  (sha256-he9iAhgBpmac2FZ16J1KwIVg3C7UOMvGUesMTmO7GJ4=)` nas duas.
- `npm run check`: `sintaxe ok em 466 arquivos`; `guarda-sementes: ok —
  62 entrada(s) na allowlist conferem; 148 declarações no módulo travado`.
- `npm test`: `tests 1277 / suites 9 / pass 1274 / fail 0 / skipped 3 /
  duration_ms 57225`.
- `npm run verify:fidelidade`: `ok — 673 arquivos conferem com desk/src
  v1.5.3 (nenhum byte divergiu)`.
- `npm run build`: `✓ built in 11.92s`.

### CI final (run 50154570729 em `c9ca88a9`)

`https://github.com/FariaDev/Experimentos/actions/runs/50154570729` —
`completed success`, head `c9ca88a9c0f01d219db83fbb293368e5ea77a28e`.

| Job | Resultado |
|---|---|
| `confirmar SHA já verificado em t3/*` | `success` |
| `checagem rápida (macos)` | `success` |
| `checagem rápida (linux)` | `success` |
| `checagem rápida (windows)` | `success` |
| `suite-mac` | `success` |
| `notificacao Linux (dbus-monitor)` | `success` |
| `dois monitores Linux (Xvfb + RandR)` | `success` |
| `instaladores (macos)` | `success` |
| `instaladores (linux)` | `success` |
| `instaladores (windows)` | `success` |

Dentro do `suite-mac`: `Copiar pdfjs e gerar shim (2ª passagem
inalterada)` `success`; `Build macOS assinado ad-hoc (.app + .dmg)`
`success`; `Testes de janela` `success` — `11/11 casos passaram em
111.9 s`, `boot-eventos (17.2 s) pintura→página 1463 ms; página media=237
desvio=52`, `boot-sem-regravar (17.4 s)` 4/2/2; `Artefato saida do
test:janela` `success`; `Builds de teste do atualizador` `success`;
`Testes do atualizador` `success` — `RESULTADO: 4/4 PASS`.
Os casos de PDF passaram também nas tentativas vermelhas da rodada 4
(`boot-eventos`, `salto-impressa-700`, `busca-contador`, `chat-formulas`,
`tema-claro`, `tema-escuro`); a única falha era `boot-sem-regravar`.

### Lacunas

- O benchmark do item 1 mede o pdf.js em Node com `@napi-rs/canvas`, não
  o WebKit do runner; o CI não mede tempo, só pixels/eventos. O tempo do
  app empacotado (item 2) foi medido localmente (macOS 27.2.1) com
  isolamento, sob carga de outras worktrees.
- `minimumSystemVersion` ficou como recomendação (não alterado nesta
  rodada); a decisão de fixar `"13.0"` é do Duet.
- O commit desta seção é documentação (`[skip ci]`); o run final é o de
  `c9ca88a9`.
