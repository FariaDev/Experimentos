# Resultado — xournal-B1 (captura nativa fiel sem credencial; harness-only)

- Data: 19/12/2026 (America/Sao_Paulo). Worktree `/Volumes/Hd 1tb/summa-slices/xournal-B1`, branch `t3/xournal-B1`, base `549851c1c6e10956695cdb0097ceee1a78a0c67f`.
- Pedido: `/Volumes/Hd 1tb/summa-slices/orq5/pedido-xournal-B1.md` + `comum-regras.md`. Bloco B1 aprovado pelo Duet: harness-only, sem credencial, sem build Rust, sem tocar Xournal/app/shim/Rust/`casca-real/src`/PARIDADE/allowlist/guarda/critérios/workflow (diff de app: vazio). B' não rodado; fiel só lida em `~/Developer/summa` (nada escrito lá).
- Commit de código/testes/evidências: `b88af8278923f053162302fb1ba043607d5cb95f`. Este RESULTADO vai no commit seguinte; HEAD final e CI 3 SOs no `headSha` são conferidos e informados no fechamento.

## 1. Regra da fiel provada (1.5.3 arquivo:linha)

- `desk/src/boot-host.mts:236` — `captureHelper()` procura `path.join(bootDeskDir,'..','visual-check','windows')` e `installRoot()/visual-check/windows`; `:239` — `windowCaptureAvailable()` = `(testMode && !!LEARNING_DESK_CAPTURE_FIXTURE) || win32 || (darwin && !!captureHelper())`: no macOS a regra exige só a existência do helper, sem fixture; `:244-245` — `captureAvailable() = windowCaptureAvailable() || ambitusLinked()`; payload em `desk/src/boot-ipc-host.mts:107`.
- `desk/src/state.mjs:276` — `conferirEnabled() = S.captureOk && !S.busy`; `:290-291,522` — `S.captureOk = !!data.captureAvailable`; `:308-316` — `updateCheckButton()` liga `el.disabled` e `el.title`; `desk/src/locales/pt-BR.json:465` — título `Anexar a captura do Xournal++ à mensagem ({shortcut})` (medido).
- `desk/main.cjs:384-393` — `listWindowsMac({helper: captureHelper(), screenStatus, execFile})`; `:395-397` — `screencapture -x -o -l<window.id>` → PNG → dataURL.
- `desk/src/chat/chat-conferir.mjs:52` — clique chama `window.desk.captureReady()`; `desk/src/capture-name.mjs:6-11` — "Xournal++" → `xournal.png`; `desk/src/chat/chat-attachments.mjs:95-105` — bandeja `#attachments`.

## 2. Ref153 montado com o helper real

```sh
cd /Volumes/Hd 1tb/summa-slices/xournal-B1/summa-nativo/tauri
node scripts/preparar-fiel-cdp.mjs \
  --origem /Volumes/Hd 1tb/summa-slices/f1-ref153-base/ref153 \
  --destino /Volumes/Hd 1tb/summa-slices/f1-ref153-base/ref153
```

- Saída: `destino já tem node_modules/electron`; `helper visual-check/windows copiado: sha256 76bd21d3288e71ae202bce44c647cf28f5917dcc2c818700b0175c5d76604ce1`; `Electron já instalado`; `{ok:true,...}`.
- Verificado: `/Volumes/Hd 1tb/summa-slices/f1-ref153-base/visual-check/windows` 94072 B, modo `-rwxr-xr-x`, sha256 igual ao da origem `~/Developer/summa/visual-check/windows` (`76bd21d3…4ce1`); `windows.sha256` e `ref153/.copia-completa` gravados; `ref153/main.cjs` = `v1.5.3:desk/main.cjs` (`6c3f673f…`), sem `install-source.json`. Helper real executado só em leitura fora da prova: `{"permission":true}`.

## 3. O que mudou (só harness/testes)

1. `summa-nativo/tauri/scripts/provar-fiel-xournal-e2e.mjs`
   - **Fixture removida**: sem `DESK_TEST`, `LEARNING_DESK_CAPTURE_FIXTURE`, `FIXTURE_CAPTURA`/`captura-prova.json` nem escrita de dataURL; o app roda no modo real (TEST_MODE=false), lista pelo helper e captura com `screencapture -l`.
   - **Modo `--so-captura`** (sem credencial): exige `--saida`, recusa `--copia`/`--modelo`; exige o helper real em `ref153/../visual-check/windows` (erro nomeado se ausente); HOME/XDG/TMPDIR da base isolada (sem XDG da cópia do login), PATH restrito (`/usr/bin:/bin:/usr/sbin:/sbin`), `opencodePath:''` no config, sem `LEARNING_DESK_OPENCODE`; pula `modeloGratisDaCopia`, `connect`/`settings` e prompt/Enviar/resposta; para no `#check` habilitado + chip `xournal.png` e fotografa o viewport.
   - **Fluxo `--copia` preservado para B'**: `modeloGratisDaCopia(copia, {imagem: true})` continua antes de `atual = await subir()`, `escolherModeloGratis` e envio/resposta seguem após `if (!soCaptura)`; `raizesDaProva()` só inclui XDG da cópia com `--copia`; imports mortos (`mkdtempSync`, `readFileSync`, `rmSync`) removidos.
2. `summa-nativo/tauri/tests/xournal-b1-captura-fiel.test.mjs` (novo, 2 testes): ausência dos marcadores de fixture, uso do helper real/`preparar-fiel-cdp.mjs`/`screencapture`, flag `--so-captura`, recusas de `--copia`/`--modelo`, e portão de modelo/connect/XDG da cópia/prompt sob `if (!soCaptura)`.
3. Evidências sintéticas em `summa-nativo/tauri/capturas-xournal-b1/`: `fiel-{claro,escuro}-{xournal,inicial,chip}.png`, `fiel-{claro,escuro}-resumo.txt`, `fiel-{claro,escuro}.log`.
4. Sem mudança em `casca.html` (gerador não se aplica), `casca-real/src`, shim, Rust/`src-tauri`, PARIDADE/ESTADO, allowlist/guarda/critérios/workflow; item 14 segue `[~]`.

## 4. Vermelho → verde (harness)

- **Vermelho** (teste novo contra o script antigo, scratchpad `logs/red-test.log`): `node --test tests/xournal-b1-captura-fiel.test.mjs` → `rc=1`, `tests 2, pass 0, fail 2`; falhas: `provar-fiel-xournal-e2e: fixture removida (LEARNING_DESK_CAPTURE_FIXTURE não aparece)` e `o modo sem credencial é a flag --so-captura`.
- **Verde** (depois do ajuste, scratchpad `logs/alvo-final.log`): `node --test tests/xournal-b1-captura-fiel.test.mjs tests/modelo-gratis-ao-vivo.test.mjs tests/casca-xournal-e2e-sonda.test.mjs tests/preparar-fiel-cdp-helper.test.mjs` → `rc=0`, `tests 20, pass 20, fail 0` (inclui as varreduras de `modelo-gratis-ao-vivo` e `casca-xournal-e2e-sonda`).
- Guardas de CLI: `--so-captura --copia ...` e `--so-captura --modelo a/b ...` falham nomeados (`--so-captura não aceita ...`) e não criam a pasta `--saida`.

## 5. Prova real B1 (sem credencial, sintética, isolada)

```sh
node scripts/provar-fiel-xournal-e2e.mjs --so-captura --tema claro \
  --saida "$PWD/capturas-xournal-b1" --base "<scratchpad>/iso-xournal-b1-claro"
node scripts/provar-fiel-xournal-e2e.mjs --so-captura --tema escuro \
  --saida "$PWD/capturas-xournal-b1" --base "<scratchpad>/iso-xournal-b1-escuro"
```

- Saída clara (`rc=0`, ~13 s; `logs/prova-claro.log`) e escura (`rc=0`, ~5 s; `logs/prova-escuro.log`):
  - `xournal isolado pid=...`; `helper real /Volumes/Hd 1tb/summa-slices/f1-ref153-base/visual-check/windows presente=sim (sem fixture de captura)`.
  - `#check antes do clique: Anexar a captura do Xournal++ à mensagem (⌘⇧C)` — habilitado com o título de disponível.
  - `chip visivel=sim texto="×"` (miniatura com `img.alt` casando `xournal.png` na bandeja).
  - `modo --so-captura (claro|escuro): sem --copia/connect/settings/prompt; chip xournal.png e #check habilitado provados`; `fechado: Electron encerrado e nenhum serve da base vivo`; `[provar-fiel-xournal-e2e] fim sem erro`.
  - `fiel-{claro,escuro}.log`: `codigo=0 sinal=null`; único erro de tutor: `pi-connect: err.opencode.notFound` (`opencode-serve-owner.cjs:194`) — OpenCode não descoberto/executado, nenhuma credencial lida.
- Capturas abertas e conferidas: `fiel-{claro,escuro}-xournal.png` mostra `caderno-sintetico.xopp - Xournal++` com `QUATERNIAO 7429`; `fiel-{claro,escuro}-chip.png` mostra a fiel em `Estudo (B.1)` (claro e escuro) com a miniatura do Xournal++ na bandeja, toast `Captura do Xournal++ anexada — escreva e envie.`, o botão `Conferir` no composer e o painel `O tutor não atendeu. O OpenCode não está instalado.`. Sintético/isolado: sem dado real, `opencode.db`, `auth.json` ou token.
- Isolamento: HOME/TMPDIR/XDG/`--user-data-dir` sob a base temporária da prova; Xournal++ com perfil GTK vazio + `.xopp` de `scripts/xournal-sintetico.mjs`; limpeza encerrou só os PIDs lançados (Xournal 90816/92658 e Electron; `kill -0` confirma ausentes; sem `pkill`/`killall`).

## 6. Gates finais (worktree; logs no scratchpad da sessão)

- `git diff --check`: `rc=0` (sem saída).
- `npm run check`: `rc=0` — `check: sintaxe ok em 681 arquivos.`; `guarda-sementes: ok — ... 57 entrada(s) na allowlist conferem; 196 declarações no módulo travado.`
- `npm run verify:fidelidade`: `rc=0` — `verify:fidelidade: ok — 673 arquivos conferem com desk/src v1.5.3 (nenhum byte divergiu).`
- `npm run test:tear`: `rc=0` — `PASS test lateral-entrega (tests/tear-lateral.tear.ts) — 200/200 passed, 0 failed (2400 steps)`.
- `npm test` (final): `rc=0` — `tests 2025, suites 9, pass 2022, fail 0, cancelled 0, skipped 3, todo 0`.
- Diff do app (sem `casca.html`): **vazio** — só `scripts/provar-fiel-xournal-e2e.mjs`, `tests/xournal-b1-captura-fiel.test.mjs`, `capturas-xournal-b1/*` e este relatório.

## 7. Lacunas

- B' (sonda de credencial na cópia isolada + e2e completo com `--modelo` grátis) não foi rodado, conforme o bloco; o caminho `--copia` preservado não foi re-executado (só varredura textual dos testes existentes) — precisa de cópia isolada do login e modelo grátis+imagem.
- Prova nativa só no macOS (helper + `screencapture -l`); Windows/Linux seguem pela decisão pura e CI, não exercitados nesta fatia.
- Helper materializado no pai da base compartilhada em `/Volumes/Hd 1tb/summa-slices/f1-ref153-base/visual-check/` (fora do repo, autorizado no pedido); bases temporárias da prova ficaram no scratchpad da sessão (nada apagado fora da worktree).
- `#check` habilitado segue a regra fiel de existência do helper (sem pré-checagem de TCC); nesta máquina a permissão de tela existia (`permission:true` no helper e `screencapture -l` funcionou), sem bloqueio a relatar.
- Nenhuma alteração em `PARIDADE.md`/`ESTADO.md`; item 14 continua `[~]` até aceite do Duet.
