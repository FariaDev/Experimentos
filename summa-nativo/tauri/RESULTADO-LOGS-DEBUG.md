# RESULTADO — logs do porte só com `SUMMA_NATIVO_DEBUG=1`

Branch: `t3/logs-debug-fiel` (criada de `origin/summa-nativo/fase-1` = `5d3c37ef`;
atualizada com merge de `origin/summa-nativo/fase-1` = `0af18ce6`, sem tocar na fase-1).
Worktree: `/Volumes/Hd 1tb/summa-slices/pre-linha-sessao`. Sem merge em `summa-nativo/fase-1`.

## 1. Lista da 1.5.3 (o que ela grava em `desk.log` sem debug)

A 1.5.3 (`~/Developer/summa`, versão 1.5.3) **não tem gate de debug** para o
`desk.log`: `createDeskLog` (`desk/desk-log.cjs:20-38`) grava sempre que
chamado; não há leitura de `SUMMA_NATIVO_DEBUG` nem equivalente nesse caminho.
Portanto **todas** as chamadas abaixo são incondicionais quanto a debug
(algumas são condicionais ao evento/erro/branch, nunca a uma flag de debug).

Formato da linha da 1.5.3: `{ts, level, area, msg, ...campos}` (`desk/src/log-entry.mjs`),
com rotação em 256 KB. `desk-log.cjs:34` (`appendFileSync`) e
`desk/updater-core.cjs:36` (`appendFileSync`) são os dois únicos pontos de
escrita no arquivo.

### Escritores/entrada

- `desk/desk-log.cjs:20-34` — `createDeskLog` → `appendFileSync` (sem debug).
- `desk/updater-core.cjs:32-36` — `appendLog` do worker/updater → `appendFileSync` (sem debug).
- `desk/src/boot-ipc-host.mts:89` — canal `desk-log` do renderer →
  `appendLog('renderer', line, {level:'error'})` (sem debug).
- `desk/src/boot-host.mts:78` — `createDeskLog({logFile, logText})` (sem debug).
- `desk/preload.cjs:546` — `logError: line => invoke('desk-log', line)` (sem debug).
- `desk/src/state.mjs:659-661` — `deskLogError` / `error` / `unhandledrejection` → `window.desk.logError` (sem debug).
- `desk/src/markdown.mjs:104` — `window.desk.logError` (sem debug).
- `desk/src/course-conversations.mjs:142` — `window.desk.logError` (sem debug).

### Chamadas diretas a `appendLog(` (todas sem debug)

- `desk/card-session.cjs:174`
- `desk/chat-export-host.cjs:39`
- `desk/course-state-host.cjs:87,110,215`
- `desk/desk-guards-host.cjs:31`
- `desk/desk-log.cjs:22,34` (gravador)
- `desk/free-host.cjs:72,74,89,90`
- `desk/free-promotion-host.cjs:146,147,150,151,170`
- `desk/geogebra-host.cjs:116,149,154,178,191,224,231,241,294,437`
- `desk/main.cjs:161,162,165,170,182,211,231,250,288`
- `desk/opencode-host.cjs:186,193,203,207,242,283,295`
- `desk/opencode-providers-host.cjs:54`
- `desk/opencode-tutor-host.cjs:107`
- `desk/phone-host.cjs:181,219,240`
- `desk/scripts/update-cli.mjs:47`
- `desk/sidechat-host.cjs:49,96,100,101`
- `desk/src/boot-host.mts:76,78,81,85,86,87,91,92,102,367`
- `desk/src/boot-ipc-host.mts:89,145,149`
- `desk/tutor-bridge-host.cjs:79,89,105,136`
- `desk/tutor-prompt-host.cjs:196`
- `desk/tutor-session-ipc.cjs:98,106`
- `desk/update-host.cjs:136,225,239,246,247,270,303,318,324,328,390,394`
- `desk/update-lock-refusal.cjs:25`
- `desk/updater-worker.cjs:212`
- `desk/updater.cjs:225,458`

### Chamadas via callback `log(...)` (também sem debug)

Hosts recebem `log`/`appendLog` do main e gravam no mesmo arquivo; todas as
chamadas abaixo também são incondicionais quanto a debug:

- `desk/window-display-host.cjs:54,57`
- `desk/windows-shortcut.cjs:53,78`
- `desk/opencode-install-host.cjs:59`
- `desk/mini-mode-host.cjs:174,203`
- `desk/legacy-bundle.cjs:79`
- `desk/executable-host.cjs:44`
- `desk/ggb-board.cjs:134`
- `desk/ggb-cache.cjs:26`
- `desk/notebook-leftovers.cjs:167`
- `desk/ambitus-bridge-wiring.cjs:56,140,162,166`
- `desk/ambitus-bridge-host.cjs:321,359,362,410,431,463,465`
- `desk/installed-app-redirect.cjs:144,145`
- `desk/png-flatten.cjs:176`
- `desk/courses.cjs:49,241,243`
- `desk/free-promotion.cjs:239,243,307,311,334,348`
- `desk/free-boot-recovery.cjs:22,23,26,30`
- `desk/switch-alias-cleanup.cjs:58,60`
- `desk/review-proposal-host.cjs:101,102,184`
- `desk/updater-npm-ci.cjs:114,123,164`
- `desk/updater.cjs:130,138,165,199,201,244,251,267,279,303,308,311,319,325,330,331,337,348,359,361,371,375,379,386,391,404,406,409,410,439`
- `desk/updater-worker.cjs:74,76`
- `desk/scripts/update-cli.mjs:120`

Nenhuma dessas linhas é condicional a debug.

## 2. Inventário do porte (fase-1) e decisão por linha

Caminhos que chegam ao `desk.log` no porte:

| Origem | Mensagem/forma | Contrapartida na 1.5.3? | Decisão |
|---|---|---|---|
| `casca-real/shim-boot.mjs:122-127` `registrarChamada` | `SUMMA_CASCA STUB desk.<nome> ...` via `registrar_log` | não (prefixo/forma de diagnóstico do porte) | só com `SUMMA_NATIVO_DEBUG=1` |
| `casca-real/shim-boot.mjs:127-135` `registrarReal` | `SUMMA_CASCA REAL desk.<nome> ...` via `registrar_log` (inclui `restauroSessao` com caminho de sessão quando a fatia entrar) | não | só com `SUMMA_NATIVO_DEBUG=1` |
| `casca-real/shim-boot.mjs:4717-4719` `logError` | `SUMMA_CASCA_ERRO <linha>` via `registrar_log` | sim: `desk/src/boot-ipc-host.mts:89` → `appendLog('renderer', line, {level:'error'})` | mantida sem debug; Rust grava `area:"renderer"`, `level:"error"`, `msg` sem prefixo (e o shim passa a cortar em 4000, como `MAX_LOG_MSG`/`deskLogError` da 1.5.3) |
| `casca-real/shim-boot.mjs:7278` sonda acessível | `SUMMA_CASCA REAL desk.sondaAcessMac ...` via `registrar_log` direto | não (sonda do porte) | só com debug |
| `casca-real/shim-boot.mjs:9150` espelho | `SUMMA_CASCA REAL desk.espelho*` via `registrar_log` direto | não | já só roda com `config.debug` e ainda passa pelo gate Rust |
| `src/calco-electron.js:73-74` `logError` | mensagem crua via `registrar_log` | sim: mesmo canal `desk-log` da 1.5.3 | mantida sem debug como `renderer/error` |
| `src/main.js:159` | `SUMMA_TESTE_ESTADO ...` | não (espelho de teste) | só com debug (já condicional a `config.debug`; gate Rust também) |
| `src/main.js:211` | `SUMMA_ATUALIZADOR ...` | não (harness do atualizador) | só com debug; `updater-teste/executar.mjs` já liga `SUMMA_NATIVO_DEBUG=1` |
| `src/leitor.js:129,330,332` | `window.desk.logError(...)` | sim (erro do renderer), mas já condicionado a `window.__SUMMA_DEBUG__` | já só com debug no chamador |
| `casca-real/src/state.mjs:659-661`, `markdown.mjs:104`, `course-conversations.mjs:142` | `window.desk.logError(...)` (cópia fiel) | sim: `desk-log` → `renderer/error` | mantida sem debug via `logError` do shim |
| `src-tauri/src/migracao.rs:356-369` `registrar_no_log` | linhas `[migracao] ...` direto no `desk.log` da cópia | não (só o porte tem migração) | só com debug (`desklog::debug_ligado()`) |
| `src-tauri/src/lib.rs:1069-1094` `registrar_log` | recebe tudo acima; `eprintln!` + `desklog::anexar` | misto | gate único em `desklog::registrar_mensagem` |

`desklog::anexar` não tem outro chamador de produção além de `registrar_log`
(o teste unitário chama direto). `casca_abrir_log` grava
`desk-legivel.log` (o "Ver o log" fiel também escreve o legível), não
`desk.log`.

### Gate e stderr

- Flag única: `desklog::debug_ligado()` (`src-tauri/src/desklog.rs:16-18`)
  lê `SUMMA_NATIVO_DEBUG == "1"`; é a mesma usada em `ConfigInicial.debug`
  (`lib.rs:302` via `desklog::debug_ligado()`) e `ConfigCasca.debug`
  (`lib.rs:473` via `desklog::debug_ligado()`), que o renderer transforma em
  `window.__SUMMA_DEBUG__` (`src/main.js:41`).
- Gate único do `registrar_log`: `desklog::registrar_mensagem`
  (`desklog.rs:97-121`) chamado por `registrar_log` (`lib.rs:1074-1084`).
  Sem debug: `SUMMA_CASCA REAL/STUB`, `SUMMA_TESTE_ESTADO`,
  `SUMMA_ATUALIZADOR` não gravam `desk.log` nem stderr; `SUMMA_CASCA_ERRO`
  (e erro cru do renderer) grava só `desk.log` como `renderer/error`.
  Com debug: tudo grava `desk.log` e stderr (`[summa-nativo-tauri] ...`).
- Stderr de diagnóstico do Rust: macro `diag!` (`lib.rs:7-17`) usada em
  `lib.rs`, `desklog.rs`, `abrir_so.rs`, `ambitus.rs`, `barra_titulo.rs`,
  `conferir/mundo.rs`, `estudo.rs`, `ggb_pack.rs`, `janela.rs`,
  `material_pdf.rs`, `menu.rs`, `midia.rs`, `notificacao.rs`,
  `notificacao_linux.rs`, `phone.rs`, `vista.rs` — só sai com
  `SUMMA_NATIVO_DEBUG=1`.
- Exceções deixadas de propósito: `[atualizador]` em `lib.rs:1521,1535,1553,1587,1637`
  (não mexer em atualizador; harness do atualizador lê essas linhas e já liga
  debug), `lib.rs:227` (erro fatal de migração com diálogo nativo, não é
  diagnóstico), `conferir.rs:747,753,759` (teste `#[ignore]` de Windows,
  saída de teste), `conferir/mundo.rs:121` (já atrás de
  `SUMMA_NATIVO_CONFERIR_TRACE=1`).
- Nota para o bloco 5 (GGB / `aparencia.rs`): `src-tauri/src/aparencia.rs`
  ainda não está nesta fase-1 (vem das fatias salvar/boot-cor-icone-fiel).
  Quando entrar, os `eprintln!` de diagnóstico de `aparencia.rs` devem virar
  `diag!(...)` (ou `if desklog::debug_ligado() { eprintln!(...) }`), a mesma
  regra do gate único; só ficam fora os que espelham algo que a 1.5.3
  imprime.
- `restauroSessao`: não existe em `origin/summa-nativo/fase-1` (está em
  `t3/restauro-sessao-fiel`, commit `ab642378`, não mergeado nesta fatia).
  Como o gate é no `registrar_log`/`registrarReal`, quando a fatia entrar o
  caminho de sessão já sai gated sem mudança adicional.

## 3. Testes

- `src-tauri/src/desklog.rs` (`mod testes_desklog`):
  - `sem_debug_registrar_real_sem_contrapartida_nao_grava_desk_log_nem_stderr`
  - `com_debug_registrar_real_grava_desk_log_e_stderr`
  - `linha_do_renderer_da_153_continua_sem_debug_com_area_e_nivel_fieis`
  - `diagnostico_do_porte_sem_prefixo_tambem_so_sai_com_debug`
  - fake nomeado `StderrFake` para o stderr injetado.
- `tests/isolamento-captura.test.mjs`: novo teste do default
  `SUMMA_NATIVO_DEBUG=1` do `ambienteIsolado` e do silêncio explícito `0`.

## 4. Harness

- `testes-janela/executar.mjs:203` já ligava `SUMMA_NATIVO_DEBUG=1`.
- `updater-teste/executar.mjs:133` já ligava `SUMMA_NATIVO_DEBUG=1`.
- `scripts/isolamento-captura.mjs` (`ambienteIsolado`, ~:263) agora liga
  `SUMMA_NATIVO_DEBUG=1` por padrão (extra pode pedir `'0'`), cobrindo os
  roteiros de prova/captura que usam o módulo único e leem stderr/`desk.log`
  (`provar-tauri-*`, `capturar-*`, `provar-pdf-escala`, etc.).
- `tests/migracao-pasta-e2e.test.mjs` usa `ambienteIsolado` e herda o debug;
  asserções inalteradas.

## 5. Gates

- Gerador do shim 2×: ok (`node scripts/gerar-shim-casca.mjs`; 2ª execução
  "shim inalterado").
- `npm run check`: ok (461 arquivos, guarda-sementes 62 allowlist).
- `npm test`: ok (1271 testes: 1268 pass, 3 skipped, 0 fail).
- `npm run verify:fidelidade`: ok (673 arquivos).
- `cargo check --lib`: ok.
- `cargo test --lib testes_desklog`: ok (7 passaram, 0 falharam; 368 filtrados).

## 6. Run CI

- Run `50153584128` em `https://github.com/FariaDev/Experimentos/actions/runs/50153584128`
  (`summa-nativo-tauri-builds`, push de `t3/logs-debug-fiel`, SHA `b77c6a4a9890a3e3611603778ca80e6f0b1c960d`):
  **success** — checagem rápida (macos/windows/linux), instaladores
  (macos/windows/linux), dois monitores Linux, notificação Linux e demais
  jobs concluídos com sucesso. Observado com `gh run watch 50153584128 --exit-status`.
- Diff de app code: `/Volumes/Hd 1tb/summa-slices/orq5/diff-logs-debug.diff`
  (21 arquivos, 319 inserções / 112 remoções; sem o `RESULTADO`).

## Prova de captura com e sem debug

Data: 17/12/2026. Worktree `/Volumes/Hd 1tb/summa-slices/pre-linha-sessao`,
branch `t3/logs-debug-fiel`, topo `08c1775f`. Build do `.app` pela trava
`comum/pesado.sh` (`tauri build --config '{"bundle":{"macOS":{"signingIdentity":"Learning Canvas Code Signing"}}}' --bundles app`),
cópia própria em `~/Library/Caches/summa-nativo/logs-debug-prova/Summa.app`
(md5 do binário `b35f5ef9b72a18315b6fe9edfafba9ff`). Isolamento em todo
lançamento por `scripts/isolamento-captura.mjs`; PDF sintético e semente
`Estudo (B.1)`; `casca-real/src` intocado; nenhum `npm install`.

Antes/depois: retrato dos dados reais (manifesto `caminho|tamanho|mtime`
de `Application Support/Mesa de Estudos`, `Application Support/Summa` e
`runtimePath` real) = `3283 arquivos`, md5
`fb01309e3adbaa7cf196527edd9c8046` → `fb01309e3adbaa7cf196527edd9c8046`
(idêntico). `pmset -g assertions | grep UserIsActive` e `uptime` lidos antes
da prova; o porte foi lançado com `SUMMA_NATIVO_DEBUG:'1'` e
`SUMMA_NATIVO_DEBUG:'0'` no `extra` de `ambienteIsolado`.

### Capturas e resultado ligado × desligado

Pasta: [`capturas-logs-debug/`](capturas-logs-debug/) (PNG + despejo JSON
dos dois lados em cada estado, relatórios `diff-*.txt` e `pixel-*.json`).
Par PDF: `pdf700` (impressa 700 → física 710, claro, 1100×700 lógica,
2200×1400 px). Par do tutor: mesa do tutor com um turno da resposta
travada de `capturas-tutor-mesa-correcao/resposta-markdown.md` (claro,
1190×763 lógica, 2380×1526 px), sem hover/cursor piscando.

| Par | Lado | Linhas on / off | Diff estrutural on×off | Pixels diferentes on×off | PNG on×off |
|---|---|---:|---:|---:|---|
| PDF `pdf700` claro | fiel 1.5.3 | 1284 / 1284 | **0 falhas** (`diff-pdf700-fiel.txt`) | **0** / 3 080 000 (`pixel-pdf700-fiel.json`) | md5 idêntico `75b614f199db2b41cc6dc93a99555044` |
| PDF `pdf700` claro | porte Tauri | 1284 / 1284 | **0 falhas** (`diff-pdf700-porte.txt`) | **0** / 3 080 000 (`pixel-pdf700-porte.json`) | md5 idêntico `e8592738904bf888ca015a46ad9f9dd3` |
| tutor mesa claro | fiel 1.5.3 | 316 / 316 | **0 falhas** (`diff-tutor-fiel.txt`) | **0** / 3 631 880 (`pixel-tutor-fiel.json`) | md5 idêntico `178c667670cc09713101ddbe46ed874b` |
| tutor mesa claro | porte Tauri | 318 / 318 | **0 falhas** (`diff-tutor-porte.txt`) | **0** / 3 631 880 (`pixel-tutor-porte.json`) | md5 idêntico `be3674c18b37c32c46e5b106f4ad7c8d` |

- **Diff estrutural:** `scripts/estrutural-comparar.mjs` (tolerância de
  caixa 1 px; mesmo texto/quebras/estilos) entre `on-*` e `off-*` do mesmo
  lado: 0 falhas e 0 avisos nos quatro confrontos. (O comparador foi
  alimentado com metadado técnico `prova-debug` porque aqui se comparam
  dois estados do mesmo lado, não um par fiel×porte.)
- **Pintura:** comparação pixel a pixel exata dos PNGs (mesmas dimensões):
  **0 pixels diferentes** nos quatro confrontos; os arquivos são
  byte-idênticos (md5 iguais acima).
- **Logs:** com `SUMMA_NATIVO_DEBUG=1` o porte gravou `SUMMA_CASCA` no
  stderr/desk.log (157 linhas no PDF, 46 no tutor); com
  `SUMMA_NATIVO_DEBUG=0` gravou **0 linhas** `SUMMA_CASCA` nos dois casos,
  sem mudar a tela.
- No primeiro recorte do tutor no porte houve 158 pixels de diferença no
  cursor piscando do composer (caret de 4×46 px em x1642–1645,
  y1140–1187); o recorte foi refeito com o foco do composer tirado (clique
  em área neutra + ponteiro fora) e deu 0 pixel, como os demais.

### Decisão

**0 diferença estrutural e mesma pintura** com debug ligado e desligado
nos dois pares → o padrão `SUMMA_NATIVO_DEBUG=1` em `ambienteIsolado`
(`scripts/isolamento-captura.mjs:265`) fica como está; nenhum código do
app foi alterado e os roteiros de captura/prova que leem stderr/desk.log
seguem usando o padrão do módulo. Nada a reverter.

### Gates (topo + esta prova)

- `npm run check`: ok (`sintaxe ok em 468 arquivos`; `guarda-sementes` ok,
  62 allowlist, 148 declarações no módulo travado).
- `npm test`: ok (`tests 1313`, `pass 1310`, `fail 0`, `skipped 3`,
  `duration_ms 44964`).
- `npm run verify:fidelidade`: ok — 673 arquivos conferem com `desk/src`
  v1.5.3.
