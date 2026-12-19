# RESULTADO — correções de shim do Tutor real: `#check` no desligado e `.code-lang`

Branch `t3/tutor-real-correcoes-shim`, worktree `tutor-real-correcoes-shim`, base `c0b4dfdb`. Sem subagentes, sem captura, sem Mac suite, sem `pkill`, sem `npm install`; `casca-real/src`, Rust/app, vendorizado, allowlist, `MODULO.txt`, guarda, updater, CSP, critérios, tolerâncias, workflow e `PARIDADE` intocados (`[~]` continua, item 10 aberto); dados reais intocados.

## SHA / CI

- **Código/CI:** `80868685d0143fee3e391b80025cf5339aaa5a32` — run [`50495333179`](https://github.com/FariaDev/Experimentos/actions/runs/50495333179) (`summa-nativo-tauri-builds`), `headSha` conferido `80868685d0143fee3e391b80025cf5339aaa5a32`, `conclusion: success`, 9/9 jobs verdes (confirmar SHA; checagem rápida macos/linux/windows; testes macos/linux/windows; notificação Linux; dois monitores Linux), sem instaladores/Mac suite. Este relatório vai em commit próprio `[skip ci]`.
- **Arquivos (9):** `casca-real/config-metodos.mjs`, `casca-real/shim-boot.mjs`, `scripts/gerar-line-height-normal.mjs`, `casca-real/line-height-normal-gerado.mjs` (gerado), `casca.html` (gerado), 4 testes (`casca-b10`, `casca-config`, `casca-r12-followup`, `gerar-line-height-normal`). `verify:fidelidade` 673 prova `casca-real/src` intocado.

## Correções (fiel 1.5.3 citada)

1. **`#check` no tutor desligado.** Fiel `captureAvailable() = windowCaptureAvailable() || ambitusLinked()` (`desk/src/boot-host.mts:239,244`), `initialData` com `captureAvailable: captureAvailable()` (`desk/course-state-host.cjs:267`), `get-config` idem (`desk/src/boot-ipc-host.mts:107`) e `onLinkChange` publica `captureAvailabilityPayload()` (`desk/main.cjs:231`), sem depender do tutor ligado. O renderer fiel (vendorizado) deriva título (`check.hint.default`), `disabled=false` e cor de `captureAvailable` (`desk/src/state.mjs:309-317`; `composer.css:262`). Removido `fatos.ligado &&`/`tutorLigado() &&`/`tutor &&` de `config-metodos.mjs:410-413` e `shim-boot.mjs:708,1787,5431,5435,5529` (initialData legado, link Ambitus, init/evento/log e `getConfig`).
2. **`.code-lang`.** Fiel `.message{line-height:1.6}` (`desk/src/tutor/tutor-chat.css:146`) e `.code-lang` só fixa `font-size:var(--fs-2xs)=11px` (`:230`), dentro de `.codeblock>.code-head` no `.message.body` (`desk/src/markdown.mjs:277-281`; `desk/src/generated/talkview.core.js:424-428`; `desk/src/chat/chat-stream-view.mjs:49-58`). `SELETORES_NAO_EMITIR_PROVADOS` do gerador exclui `.code-lang` (prova no mapa); CSS gerado 367→366 regras, diff exato: `removed: [".code-lang{line-height:14.5px}"]`, `added: []`; demais overrides preservados (controles `#ctx-meter`, `.img-wrap .img-copy`, `.chat-head .session-title`, Sobre 17/17 e >250 regras seguem verdes). `.code-lang` herda 1.6 (caixa 18 px como a fiel).

## Diff do app (sem casca.html; gerados resumidos; -U1)

```diff
diff --git a/summa-nativo/tauri/casca-real/config-metodos.mjs b/summa-nativo/tauri/casca-real/config-metodos.mjs
index c1f99f75..fbba1149 100644
--- a/summa-nativo/tauri/casca-real/config-metodos.mjs
+++ b/summa-nativo/tauri/casca-real/config-metodos.mjs
@@ -409,5 +409,6 @@ export function criarMetodosConfig(deps) {
       pdfDraft: null, pdfModel: modeloPdfSalvo(estado), messages: [], cards: [], pending: null, resume: null, review: [],
-      /* Tela inteira do tutor: sem tutor ligado o Conferir nasce
-         indisponível na fiel, mesmo com a captura do SO disponível. */
-      captureAvailable: fatos.ligado && (deps.capturarAtiva() || deps.ambitusLigado?.() === true),
+      /* Fiel `captureAvailable() = windowCaptureAvailable() || ambitusLinked()`
+         (`desk/src/boot-host.mts:239,244`; initialData em
+         `desk/course-state-host.cjs:267`): independente do tutor ligado. */
+      captureAvailable: deps.capturarAtiva() || deps.ambitusLigado?.() === true,
       windowCaptureAvailable: deps.capturarAtiva(), ambitusLinked: deps.ambitusLigado?.() === true,
diff --git a/summa-nativo/tauri/casca-real/shim-boot.mjs b/summa-nativo/tauri/casca-real/shim-boot.mjs
index d20d58b4..31c59c42 100644
--- a/summa-nativo/tauri/casca-real/shim-boot.mjs
+++ b/summa-nativo/tauri/casca-real/shim-boot.mjs
@@ -703,7 +703,5 @@ async function dadosIniciais(estadoSalvo, pdfPartida = null, fatosTutor = {ligad
     // Rust (o helper visual-check da 1.5.3) e a ponte Ambitus entra pelo
-    // `linked()` do broker — a mesma soma da fiel (`windowCap || linked`).
-    // Tela inteira do tutor: sem tutor ligado o Conferir nasce
-    // indisponível na fiel (não há quem receba a captura), mesmo com a
-    // captura do SO disponível.
-    captureAvailable: tutor && (configCasca?.capturarDisponivel === true || ponteAmbitus.linked()),
+    // `linked()` do broker — a mesma soma da fiel (`windowCap || linked`,
+    // boot-host.mts:239,244), independente do tutor ligado/desligado.
+    captureAvailable: configCasca?.capturarDisponivel === true || ponteAmbitus.linked(),
     windowCaptureAvailable: configCasca?.capturarDisponivel === true,
@@ -1786,3 +1784,3 @@ const ponteAmbitus = criarPonteAmbitus({
     dispararOuvintes('onCaptureAvailability', {
-      captureAvailable: tutorLigado() && (janela || conectado), windowCaptureAvailable: janela, ambitusLinked: conectado,
+      captureAvailable: janela || conectado, windowCaptureAvailable: janela, ambitusLinked: conectado,
     });
@@ -5428,5 +5426,7 @@ const deskReal = {
          aqui com o valor real da config e o link corrente da ponte; cada
-         virada do link republica o mesmo payload (a `aoMudarLink` da ponte). */
+         virada do link republica o mesmo payload (a `aoMudarLink` da ponte).
+         Fiel: `captureAvailable() = windowCaptureAvailable() || ambitusLinked()`
+         (`desk/src/boot-host.mts:239,244`), independente do tutor ligado. */
       dispararOuvintes('onCaptureAvailability', {
-        captureAvailable: tutorLigado() && (!!configCasca?.capturarDisponivel || ponteAmbitus.linked()),
+        captureAvailable: !!configCasca?.capturarDisponivel || ponteAmbitus.linked(),
         windowCaptureAvailable: !!configCasca?.capturarDisponivel,
@@ -5434,3 +5434,3 @@ const deskReal = {
       });
-      registrarReal('onCaptureAvailability', `captureAvailable=${tutorLigado() && (!!configCasca?.capturarDisponivel || ponteAmbitus.linked())} ambitusLinked=${ponteAmbitus.linked()}`);
+      registrarReal('onCaptureAvailability', `captureAvailable=${!!configCasca?.capturarDisponivel || ponteAmbitus.linked()} ambitusLinked=${ponteAmbitus.linked()}`);
       /* O `scheduleUpdateCheck` fiel: com o env do harness ligado, o boot
@@ -5528,3 +5528,3 @@ const deskReal = {
       visibleCourses: (Array.isArray(dados.courses) ? dados.courses : []).filter((/** @type {any} */ curso) => curso?.id !== ID_LIVRE),
-      captureAvailable: tutorLigado() && (configCasca?.capturarDisponivel === true || ponteAmbitus.linked()),
+      captureAvailable: configCasca?.capturarDisponivel === true || ponteAmbitus.linked(),
       windowCaptureAvailable: configCasca?.capturarDisponivel === true,
diff --git a/summa-nativo/tauri/scripts/gerar-line-height-normal.mjs b/summa-nativo/tauri/scripts/gerar-line-height-normal.mjs
index 5eaa774a..f5e57c9c 100644
--- a/summa-nativo/tauri/scripts/gerar-line-height-normal.mjs
+++ b/summa-nativo/tauri/scripts/gerar-line-height-normal.mjs
@@ -46,2 +46,3 @@ const SELETORES_NAO_EMITIR_PROVADOS = new Map([
   ['.mesa-bkp .mesa-bkp-check', 'herda line-height:1.5 de #mesa-backup-panel .mesa-bkp-check (study-tools.css:51; diálogo #mesa-backup-panel em backup-panel.mjs:43)'],
+  ['.code-lang', 'herda line-height:1.6 de .message (desk/src/tutor/tutor-chat.css:146; .code-lang :230 só fixa font-size:var(--fs-2xs)=11px; .codeblock>.code-head dentro de .message.body em markdown.mjs:277-281/talkview.core.js:424-428)'],
 ]);
```

- **`casca-real/line-height-normal-gerado.mjs` (gerado):** única mudança é a remoção de `.code-lang{line-height:14.5px}` (367→366 regras; `added: []`; `casca-real/src` intocado).
- **Testes:** `casca-config.test.mjs` (+24, casos tutor off/on × janela/Ambitus), `casca-r12-followup.test.mjs` (boot desligado: `captureAvailable:true`, evento/log/`getConfig` true), `casca-b10.test.mjs` (idem init), `gerar-line-height-normal.test.mjs` (+16, `.code-lang` fora + controles).

## Testes vermelho → verde

- **Vermelho (antes do shim/gerador):** `node --test tests/casca-config.test.mjs tests/casca-r12-followup.test.mjs tests/casca-b10.test.mjs tests/gerar-line-height-normal.test.mjs` → `tests 70 / pass 66 / fail 4` (`exit=1`):
  - `AssertionError: fatos={"ligado":false,"binario":""} janela=true ambitus=false` — actual `{captureAvailable:false, windowCaptureAvailable:true, ambitusLinked:false}` × expected `{captureAvailable:true, ...}`;
  - boot desligado (r12) e init (b10): `actual: false` × `expected: true` em `dados.captureAvailable`/`capturas`;
  - `.code-lang`: `actual: '.code-lang{line-height:14.5px}'` × `expected: ''`.
- **Verde (depois):** os 4 + `casca-sobre-line-height-normal.test.mjs` → `tests 74 / pass 74 / fail 0` (`exit=0`).

## casca.html (gerador 2×, hash estável)

- 1ª: `gerar-shim-casca: CSP sha256-n5NvOif0F+hNwpGi0CHFVRZ427PY3qQgpMNSpT8SSu4= -> sha256-+BvWZ6ptGx9ZlWjJpL/f7YK4A8rqBbTXAbdHAs1+z4k= (3 ocorrências)`; `shasum -a 256 casca.html` `bef1b945d9f52d1b5ae2ef7cddac2b6e39c8c04b1bc3e1febca15aaf3df77c0b`.
- 2ª: `gerar-shim-casca: shim inalterado (sha256-+BvWZ6ptGx9ZlWjJpL/f7YK4A8rqBbTXAbdHAs1+z4k=)`; mesmo `bef1b945...`.
- `gerar-line-height-normal.mjs`: `regenerado (366 regras em 37 arquivos)`; 2ª `node scripts/gerar-shim-casca.mjs` deixa inalterado.

## Gates (summa-nativo/tauri)

- `git diff --check`: exit 0.
- `npm run check`: `check: sintaxe ok em 684 arquivos.`; `guarda-sementes: ok — ... 57 entrada(s) na allowlist conferem; 199 declarações no módulo travado.`
- `npm run verify:fidelidade`: `ok — 673 arquivos conferem com desk/src v1.5.3 (nenhum byte divergiu).`
- `npm test`: `tests 2046 / suites 9 / pass 2043 / fail 0 / cancelled 0 / skipped 3 / todo 0` (`duration_ms 84793.44`, exit 0).
- `npm run test:tear`: `PASS test lateral-entrega (tests/tear-lateral.tear.ts) — 200/200 passed, 0 failed (2400 steps)`.
- Sem captura/Mac suite por pedido; sem Rust (cargo test não se aplica).

## DECISÃO / lacunas (fora do escopo; não corrigidos)

1. **Bolha `contain-intrinsic-size:auto 160px`** (`tutor-chat.css:155,187-196`): fiel mediu 68 px e WebKit reservou 160 px (8 CAIXA/tema em mesa/sessão) — aprendizado não determinístico do `content-visibility` (`RESULTADO-TUTOR-MESA-CORRECAO.md:90-100,291-298`); decisão do Duet pendente.
2. **Chip `#sidechat-engine` −2 px mais estreito no porte** (fiel `[494,56,66,17]` × porte `[494,56,64,17]`; 1 CAIXA/tema em lado): causado pelo `letter-spacing:-0.25px` obsoleto em `shim-boot.mjs` (pós-`aplicarFonteMonoPeso600`), tratado em `tutor-chip-sidechat`.
3. **`conv-preview` `display`** (`conversations-dividers.css:46`; `desk/src/course-conversations.mjs:194`): caixa igual; só serializa `flow-root` (Blink) × `-webkit-box` (WebKit) — 2 ESTILO/tema, classe serialização como `oklab`.
4. **KaTeX/MathML + `oklab`**: 71–76 MathML oculto/tema + 1 `oklab` do botão do composer (D1/D3 Duet 19/12; `PARIDADE.md:241-242`; `RESULTADO-PROVA-OKLAB.md:79,107,125`).
5. Item 10 segue `[~]`, sem flip de `PARIDADE`; nenhuma correção pediu Rust/app/probe novo; nenhuma linha nova de log (só a expressão existente do `onCaptureAvailability` deixou de usar `tutorLigado()`).
