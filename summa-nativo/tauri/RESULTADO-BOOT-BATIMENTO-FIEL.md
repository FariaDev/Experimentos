# RESULTADO — batimento e ciclo de vida como a fiel (boot-batimento-fiel)

17/12/2026. Worktree `/Volumes/Hd 1tb/summa-slices/boot-sem-regravar`, branch
`t3/boot-batimento-fiel`, base `f3921b13`. Pedido:
`/Volumes/Hd 1tb/summa-slices/orq5/pedido-boot-batimento-fiel.md`.

## 1. Fiel (`~/Developer/summa/desk`, só leitura)

### `meta.seen`

- **Formato do id**: `services.cjs:157` (batimento) e `:158` (lifecycle) mandam
  `crypto.randomUUID()` (UUID v4, 36 caracteres). Em `statistics.cjs:263`,
  `idOf` = `textOf(value, MAX_ID)`; `MAX_ID = 120` (`:52`) — `slice(0, 120)`
  sem `trim`. A leitura normaliza `seen` por `map(idOf).filter(Boolean).slice(-MAX_SEEN)`
  (`:228`).
- **Teto**: `MAX_SEEN = 4000` (`statistics.cjs:49`); `addSeen` (`:265-268`)
  ignora id vazio, faz `push` e corta para os últimos 4000. `writeStore`
  (`statistics.cjs:241-255`) só reduz para 2000 se o arquivo ainda passar de
  4 MiB depois da poda de prompts.
- **Quando grava**: `recordLifecycle` (`:483-499`) faz `addSeen(store, id)` em
  `:496` e `writeStore` em `:497` (o `show` do boot entra aqui). `recordActivity`
  (`:345-396`) faz `addSeen` em `:393` e grava em `:394` sempre que o batimento
  chega com sessão rodando (`services.cjs:157` → `followCourse` → `recordActivity`);
  também em `:367` no caminho de recusa retroativa. `isDuplicate` (`:261-263`)
  devolve cedo e não grava id repetido.

### Ciclo de vida (arquivo:linha)

- `main.cjs:184` — `win.on('hide')` e `win.on('minimize')` → `studyServices.lifecycle('hide')`.
- `main.cjs:195` — `win.on('show')` e `win.on('restore')` → `studyServices.lifecycle('show')`.
- `main.cjs:292` — `powerMonitor.on('suspend')` → `systemAwake = false; lifecycle('suspend')`.
- `main.cjs:293` — `powerMonitor.on('resume')` → `systemAwake = true; lifecycle('resume')`.
- `main.cjs:451` — `before-quit` → `studyServices.lifecycle('freeze')`.
- `services.cjs:158` → `statistics.cjs:483-499`: `recordLifecycle` só aceita
  `freeze|suspend|resume|hide|show` (`:487-488`); move `beats`, grava
  `meta.lifecycle = {kind, at}`, `claimBoot` e `frozen` (`suspend/freeze` true,
  `resume/show` false).
- `main.cjs:301` — batimento de 15 s (janela visível, sistema acordado, idle < 120 s).

## 2. Equivalente Tauri 2 (projeto usa Rust `on_window_event` + `escutarEventoTauri`)

O Tauri 2.13 não tem `WindowEvent` de mostrar/esconder/minimizar/restaurar:
`tauri-2.13.0/src/app.rs:111-170` só tem `Resized`, `Moved`, `CloseRequested`,
`Destroyed`, `Focused(bool)`, `ScaleFactorChanged`, `DragDrop`, `ThemeChanged`
(e `Suspended`/`Resumed` são `#[cfg(mobile)]`; `TauriEvent.WINDOW_SUSPENDED/RESUMED`
em `@tauri-apps/api/event.d.ts` dizem "Other platforms: never emitted").
Mapeamento feito:

- `hide`/`minimize` e `show`/`restore`: `document.visibilitychange` (já existente,
  cobre o WebView) + `src-tauri/src/lib.rs:526-535,1738-1746`:
  `WindowEvent::Focused|Resized` consulta `janela.is_minimized()`; transição
  `false→true` emite `casca-estudo-ciclo` `{kind:"hide"}` para `principal`,
  `true→false` emite `{kind:"show"}` (fiel: minimizar→hide, restaurar→show).
  O shim assina `casca-estudo-ciclo` em `shim-boot.mjs:8794-8796`.
- `show` do boot: `shim-boot.mjs:8800` (janela visível no boot), como antes.
- `powerMonitor` suspend/resume: o Tauri só expõe `tauri://suspended`/`tauri://resumed`
  (mobile; no desktop nunca emite). Os dois canais foram ligados em
  `shim-boot.mjs:8797-8798`; no desktop ficam sem produtor (lacuna registrada).
- `before-quit` freeze: `CloseRequested`/`RunEvent::ExitRequested` já emitem
  `casca-save-flush` no Rust; `shim-boot.mjs:3830-3834` chama
  `avisarCicloEstudo('freeze')` e espera essa gravação (dentro do teto de 3 s)
  antes de `casca_fechar_janela`.

## 3. O que mudou

- `casca-real/estudo-shim.mjs`:
  - `adicionarSeenStats` (`:1680-1685`): porta de `addSeen` + `idOf` (UUID/até
    120, teto 4000), usada em `registrarCicloVidaStats` (`:1700`) e em
    `registrarAtividadeStats` quando `timer.running` (`:1733-1736`), o mesmo
    ponto em que `services.beat` chama `recordActivity`. Leitura de `meta.seen`
    agora corta em 120 (`:1334`, antes 200).
- `casca-real/shim-boot.mjs`:
  - ciclo de vida unificado em `avisarCicloEstudo` (`:8784-8803`) com
    deduplicação de eventos consecutivos iguais (evita gravar duas vezes quando
    `visibilitychange` e o evento Tauri descrevem o mesmo gesto): boot visível,
    `visibilitychange`, `casca-estudo-ciclo` (Rust), `tauri://suspended`/
    `tauri://resumed`.
  - `descarregarEFechar` (`:3826-3837`) grava `freeze` antes de fechar.
- `src-tauri/src/lib.rs`: `JANELA_MINIMIZADA` + `ciclo_minimizada` (`:526-535`),
  emissão `casca-estudo-ciclo` no `on_window_event` da principal (`:1738-1746`)
  e teste unitário `test_ciclo_minimizada` (`:2098-2108`).
- `tests/casca-boot-sem-regravar.test.mjs`: `mascararVolateis` agora preserva o
  tamanho de `meta.seen`; novos testes comportamentais (UUID/teto 4000 no show
  e no batimento contra a fiel; sequência show/hide/show/suspend/resume/freeze
  em bytes contra a fiel; shim-boot com `visibilitychange`, eventos Tauri e
  freeze antes de `casca_fechar_janela`).
- `tests/casca-estudo.test.mjs:897`: o teste de corte de `seen` usava
  `studyStatsEvent({kind:'activity'})` só para normalizar; com o `addSeen` fiel
  o batimento acrescenta um UUID e desloca a janela. Passou a usar
  `studyStatsControl({action:'pause'})` (grava normalizado sem `addSeen`, como
  `control` fiel), mantendo a asserção `v500..v4499`.
- `casca.html`: regenerado só pelo gerador (`sha256 5503516c20fcaab41a6a297bb9643bc920a04da086924625460029dad69de4b0`).

## 4. Vermelho / verde (saídas reais)

Comando: `node --test tests/casca-boot-sem-regravar.test.mjs`.

**Vermelho (antes das correções, saída em
`capturas-boot-batimento-fiel/vermelho.txt`), exit 1:**

```
✖ boot plano-congelado: porte não regrava review-schedule e grava study-stats como a fiel (14.302ms)
✔ batimento sem sessão rodando e janela escondida não regrava study-stats (como a fiel) (1.135ms)
✖ meta.seen: show do boot e batimento acrescentam UUID no teto de 4000 (como a fiel) (8.338958ms)
✔ ciclo de vida: show/hide/suspend/resume/freeze gravam bytes iguais aos da fiel (3.574041ms)
✖ shim-boot: visibilitychange, eventos Tauri de janela/suspensão e freeze no fechar gravam study-stats (4777.224334ms)
ℹ tests 5
ℹ pass 2
ℹ fail 3
```

O que o vermelho pegou: o batimento do porte não acrescentava o UUID em
`meta.seen` (fiel ficava com 2 ids após show+batimento, porte com 1; o teste
antigo de bytes também passou a acusar a diferença); `shim-boot` não tinha o
canal Tauri `casca-estudo-ciclo` nem `tauri://suspended`/`resumed` nem `freeze`
no fechamento (`AssertionError: Rust emite o ciclo de janela pelo canal Tauri`).

**Verde (depois, saída em `capturas-boot-batimento-fiel/verde.txt`), exit 0:**

```
✔ boot plano-congelado: porte não regrava review-schedule e grava study-stats como a fiel (35.124291ms)
✔ batimento sem sessão rodando e janela escondida não regrava study-stats (como a fiel) (1.447291ms)
✔ meta.seen: show do boot e batimento acrescentam UUID no teto de 4000 (como a fiel) (7.551667ms)
✔ ciclo de vida: show/hide/suspend/resume/freeze gravam bytes iguais aos da fiel (3.166667ms)
✔ shim-boot: visibilitychange, eventos Tauri de janela/suspensão e freeze no fechar gravam study-stats (1194.132792ms)
ℹ tests 5
ℹ suites 0
ℹ pass 5
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
```

## 5. Gates

- **`npm test`** inteiro em bash (`capturas-boot-batimento-fiel/npm-test.txt`),
  exit 0: `tests 1040 / suites 9 / pass 1037 / fail 0 / cancelled 0 / skipped 3 /
  todo 0`, `duration_ms 176372.66525` (inclui a compilação Rust em paralelo).
- **`npm run check`** (`check.txt`), exit 0:
  `check: sintaxe ok em 402 arquivos.`
- **`npm run verify:fidelidade`** (`fidelidade.txt`), exit 0:
  `verify:fidelidade: ok — 673 arquivos conferem com desk/src v1.5.3 (nenhum byte divergiu).`
- **Gerador 2×** (`gerador-1.txt`/`gerador-2.txt`), exit 0:
  1ª `gerar-shim-casca: CSP sha256-i92OyqFHRjC6hPh0A6CfhK2Za2h5WxSnI9JUdhNjHD8= -> sha256-yofZ33csw9WGvneNbbCneMIjauknvfENESqEcENioKA= (3 ocorrências)`;
  2ª `gerar-shim-casca: shim inalterado (sha256-yofZ33csw9WGvneNbbCneMIjauknvfENESqEcENioKA=)`.
- **Rust pela trava** (`rust-test-saida.txt`), exit 0:
  `running 1 test` / `test test_ciclo_minimizada::minimizar_e_restaurar_viram_hide_e_show_como_na_fiel ... ok` /
  `test result: ok. 1 passed; 0 failed; 0 ignored; 0 measured; 356 filtered out`.
- Sem build do app, sem abrir app/fiel, sem rede, sem dados reais, sem push.

## 6. Lacunas

- **Desktop sem equivalente Tauri para `powerMonitor` suspend/resume**: os
  canais `tauri://suspended`/`tauri://resumed` só são emitidos em Android/iOS
  (Tauri 2.13); no macOS/Windows/Linux `suspend`/`resume` não é registrado no
  porte. Não foi inventado evento por cima de `powerMonitor`.
- **Sem equivalente Tauri para `hide`/`show` de janela**: o Tauri 2.13 não tem
  evento de esconder/mostrar; `visibilitychange` cobre o gesto no WebView e o
  boot visível cobre o `show` inicial. Se o WebKit não mudar
  `document.visibilityState` em algum gesto (ex.: Cmd+H no macOS), o lifecycle
  correspondente não é registrado.
- **Minimizar/restaurar** é detectado por `is_minimized()` em
  `Focused`/`Resized`; a lógica pura está testada (`ciclo_minimizada`), mas a
  emissão real do `on_window_event` não foi exercitada com app aberto (fora do
  pedido). Em troca de foco sem minimizar nada é emitido (a fiel também ignora
  `focus`/`blur`).
- Deduplicação de ciclos consecutivos iguais no shim (`cicloEstudo`) evita
  gravação dupla quando `visibilitychange` e `casca-estudo-ciclo` descrevem o
  mesmo gesto; dois eventos físicos iguais seguidos sem evento oposto não
  geram duas gravações (a fiel geraria, mas não há produtor para isso aqui).
- O `freeze` no fechamento respeita o teto de 3 s do flush: se o renderer
  travar, a saída forçada não grava `freeze`.
- `meta.seen` do porte não tem deduplicação por id vindo de fora porque o shim
  gera o UUID internamente (o host fiel gera e passa em `services.cjs:157-158`);
  o caminho de recusa retroativa de `recordActivity` (`statistics.cjs:363-370`)
  também não está portado (pré-existente).
- A fatia passou de ~150 linhas somando testes e `casca.html` gerado
  (implementação: ~77 linhas em 3 arquivos; testes: ~146 linhas; gerado: ~58
  linhas de diff).
- `casca-real/src`, `ESTADO.md`, `PARIDADE.md`, `scripts/semente-*`,
  `scripts/guarda-sementes*`, `testes-janela/` e `PROPOSTA-SUITE-BOOT.diff`
  não foram tocados.
