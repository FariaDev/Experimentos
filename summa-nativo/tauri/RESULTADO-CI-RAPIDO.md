# CI mais rápido (ci-rapido)

Branch `t3/ci-rapido`, base `4a23ddf` (fase-1 com paleta-caixa,
comparador-caixa, recaptura-config-final e livros-corrigir-blocos).
Pedido do Duet (15/12 16:32 BRT): medir os últimos ~6 runs (branch e
fase-1) separando fila × execução e por passo/SO; aplicar no workflow
(a) concurrency por branch com cancel-in-progress só em `t3/*` (nunca
fase-1), (b) cache Rust/cargo e node_modules, (c) atalho leve na fase-1
quando o SHA exato já tem run verde nos 3 SOs em `t3/*`; provar
antes/depois em runs reais; nada que pule teste de código novo, sem
reduzir cobertura nem SO.

## Medição ANTES (gh api runs/jobs/steps)

Runs analisados (horários UTC): 5 da fase-1 e 5 de branches `t3/*`.

| run | ref | SHA | total | fila max job | macos | windows | linux |
|---|---|---|---|---|---|---|---|
| 49630399263 | fase-1 | 9358a8a | 589 s | 7 s | 580 s | 495 s | 299 s |
| 49626746438 | fase-1 | 3b9cdd4 | 806 s | 3 s | 801 s | 472 s | 391 s |
| 49622756124 | fase-1 | 8c8b230 | 1516 s | **306 s** | 1209 s | 840 s | 573 s |
| 49600408336 | fase-1 | a598bad | 920 s | 4 s | 915 s | 647 s | 411 s |
| 49594691468 | fase-1 | ceb6e1e | 829 s | 5 s | 823 s | 553 s | 548 s |
| 49630693606 | t3/livros-corrigir-blocos | 4a23ddf | 816 s | 6 s | 767 s | 811 s | 564 s |
| 49623056242 | t3/comparador-caixa | f882599 | 1030 s | 22 s | 1006 s | 696 s | 657 s |
| 49614246905 | t3/paleta-caixa | 8c8b230 | 1523 s | 5 s | 1516 s | 375 s | 373 s |
| 49612590791 | t3/webkit-controls-css | f52f07e | 947 s | 3 s | 943 s | 755 s | 440 s |
| 49615932316 | t3/retomada-legado-restante | 07b976c | 897 s | 29 s | 868 s | 718 s | 867 s |

### Onde está o gargalo

1. **Build nativo é o gargalo absoluto**, quase sempre no caminho
   crítico do macOS (e às vezes Windows/Linux):
   - `Build macOS assinado (.app + .dmg)`: 271 s (quente) a 947 s
     (frio); mediana ~470 s.
   - `Build Windows (NSIS + MSI)`: 119–499 s; mediana ~300 s.
   - `Build Linux (deb + AppImage + rpm)`: 107–411 s; mediana ~250 s.
   - `cargo test completo (Rust, perfil release)`: 155–233 s no macOS
     (mediana ~200 s), 35–68 s Windows, 19–30 s Linux.
   - Testes npm: 17–35 s por SO; tear/Bend/paridade: ~15–30 s cada.
2. **Fila quase sempre ~3–7 s**, EXCETO quando há runs demais
   concorrendo: no run 49622756124 o job macOS esperou **306 s** e
   ainda pegou build frio (769 s), fechando 1516 s — exatamente na
   janela em que o mesmo SHA `8c8b230` também rodava na branch
   `t3/paleta-caixa` (49614246905, 1523 s) e a branch
   `t3/notificacoes-instalador-win` empilhava 8 runs seguidos sem
   cancelamento (49613000071..49632948014). O run 49614246905 também
   pegou build macOS frio (947 s) na mesma janela.
3. **Cache existente é por branch e estourava a cota**: o cache
   `Cache do target Rust` (actions/cache) só restaura no mesmo ref
   (default do repo é `main`); o run de branch nova (49630693606,
   t3/livros) registrou `Cache not found` mesmo com o mesmo
   `Cargo.lock`. Com 6 refs ativas havia **49 caches / 11,61 GB**
   (cota GitHub 10 GB): cada branch efêmera salvava ~2,2 GB (target
   Rust + cache npm do setup-node). A evicção LRU derrubou o cache da
   fase-1 no run 49622756124 (`Cache not found` no macOS → build 769 s);
   no run 49630399263 o mesmo ref restaurou o cache e o build macOS
   caiu para 271 s.
4. **Todo merge `--ff-only` rodava a suíte inteira duas vezes**: uma na
   branch `t3/*` e outra na fase-1 com o MESMO SHA (ex.: 8c8b230 em
   49614246905 e 49622756124). As duas corridas concorrentes pioraram
   fila e taxa de cache.

## Mudanças no workflow (`.github/workflows/summa-nativo-tauri-builds.yml`)

- **Concurrency**: grupo por workflow+ref para `refs/heads/t3/*` com
  `cancel-in-progress: true`; para todas as outras refs (em especial
  `summa-nativo/fase-1`) o grupo inclui `github.run_id` e
  `cancel-in-progress: false`, então **nenhum run da fase-1 é
  cancelado** (nem enfileirado em grupo que substitua run anterior).
- **Cache Rust/cargo**: troca do `actions/cache` do target por
  `Swatinem/rust-cache@v2` (workspaces
  `summa-nativo/tauri/src-tauri -> target`, registry/git do cargo +
  target por SO/plataforma; `cache-bin: false`). `save-if` restrito à
  fase-1 e à branch de prova `t3/ci-rapido` para não recriar o
  estouro de cota com branches efêmeras (restauração continua
  disponível para qualquer cache já existente no próprio ref).
- **Cache node_modules**: `actions/cache/restore@v4` por SO/chave do
  `package-lock.json`; com hit e `@tauri-apps/api/core.js` presente o
  `npm ci` é pulado; `actions/cache/save@v4` só na fase-1 e em
  `t3/ci-rapido`. O cache npm implícito do `setup-node` foi removido
  para não duplicar ~116 MB por SO/branch (o `npm ci` tem só 45
  pacotes, ~3 s).
- **Atalho seguro na fase-1** (`confirmar-verificado-em-t3`): job leve
  em Ubuntu. Em push para `summa-nativo/fase-1`, consulta via `gh api`
  (permissão `actions: read`) runs do próprio workflow no SHA exato,
  em branch `t3/*`, concluídos com sucesso, e exige os 3 jobs
  `instaladores (macos|windows|linux)` com `conclusion: success` no
  mesmo run (run de atalho não tem esses jobs e não passa). Só com
  essa prova positiva o job emite `pular=true` e a matriz
  `instaladores` (os 3 SOs, todos os testes) é pulada; sem prova, a
  matriz roda inteira como hoje. Nas demais refs/eventos o job apenas
  emite `pular=false` (~3 s) e a matriz roda normal — nenhum teste de
  código novo é pulado.
- Também removidos 34 caches antigos (8,2 GB) de refs já mescladas
  (`t3/comparador-caixa`, `t3/recaptura-config-final`,
  `t3/livros-corrigir-blocos`, `t3/retomada-legado-restante`) para
  voltar a cota de 11,61 GB para 3,61 GB (fase-1 + notificacoes).

## Prova (em andamento)

- **Concurrency (run A)**: run `49636250813` (SHA `69b390d`, push
  inicial) tinha a matriz `instaladores` em execução desde 20:10:49Z;
  o push seguinte nesta branch (RESULTADO inicial, SHA `b347472`)
  cancelou o run A (conclusão `cancelled`; job macOS `cancelled` em
  20:11:20Z). O run B `49636372646` só começou depois disso.
- **Run B `49636372646` (b347472)**: a matriz falhou no passo
  `Testes npm` (macOS/Linux) na guarda real
  `varredura real: run: dos workflows não executa o app direto`
  (`tests/guardas-ci.test.mjs:962`): o endpoint do `gh api` citava
  `.../workflows/summa-nativo-tauri-builds.yml` e a regex da guarda
  casa a substring `summa-nativo-tauri` em linha de `run:`. Corrigido
  no commit seguinte: consulta `actions/runs?head_sha=...` e filtra
  `select(.path | endswith("tauri-builds.yml"))` (sem citar o nome do
  binário); a guarda local passa 27/27 e `check` 335 / fidelidade 673.
  O `node_modules` cache chegou a ser salvo no run B (etapa 9).
- **Run C `49637937312` (ab1686a, correção da guarda)**: **verde 3
  SOs**, suíte completa, primeiro run bem-sucedido no ref
  `t3/ci-rapido`. Números (por job, gh api): total 920 s; fila
  linux/windows 3 s, macos 16 s; **macOS 881 s** (build 463 s +
  cargo test 209 s + testes npm 33 s + save Rust 30 s);
  **Windows 743 s** (build 380 s + cargo test 47 s + npm 25 s);
  **Linux 538 s** (build 318 s + deps 33 s + cargo test 23 s + npm
  19 s). O cache de `node_modules` foi restaurado do run B
  (npm ci pulado, ~1 s); o cache Rust do Swatinem **não existia no
  ref** (run B falhou antes do build) → build frio como esperado,
  mais ~23–25 s de download/restauração do Swatinem e 12–34 s de
  post-save por SO. Comparado aos runs frios de branch antes
  (816–1030 s; mediana ~897 s), o run C frio fica na mesma faixa —
  **sem ganho prometido em branch nova**, como Duet pediu para
  medir e declarar.
- **Run D `49642138919` (cd00d9b, cache quente no mesmo ref)**:
  **verde 3 SOs**, total 870 s (fila 2/2/3 s). Swatinem full match nos
  3 SOs (`Restored from cache key ... full match: true`); node_modules
  restaurado; post-save do Rust pulado (0 s, cache-hit exato).
  - Linux **383 s** (vs 538 s no C; build 153 s vs 318 s).
  - Windows **641 s** (vs 743 s; build 300 s vs 380 s).
  - macOS **860 s** (vs 881 s; cargo release `Finished` em 2m50 vs
    5m26 e 90 vs 350 crates compilados no log, cargo test 182 vs
    209 s; o passo de build/bundle total ficou 489 vs 463 s por
    variação do runner/bundle — os 4 runs estavam concorrendo na
    janela — então o total do macOS caiu só 21 s).
  Leitura honesta: o cache quente no mesmo ref corta de forma clara
  Linux (−29%) e Windows (−14%); no macOS o compile do Rust caiu
  muito mas o runner/bundle desta janela absorveu parte; runs
  concorrentes deixam o wall time ruidoso. Mais importante: sem o
  atalho da fase-1, todo ff-only ainda pagava uma suíte inteira fria
  em `t3/*` (e outra na fase-1): é aí que está o ganho estrutural.
- **Run E `49646153138` (1b0991f, branch NOVA `t3/ci-rapido-nova`
  criada com o workflow novo; primeiro run de uma `t3/*` nova)**:
  **verde 3 SOs**, total 728 s (fila 2/2/4 s); Linux 615 s (build
  391 s), Windows 705 s (build 396 s), macOS 717 s (build 391 s +
  cargo test 141 s). `node_modules` **miss** (`npm ci` 11 s) e cache
  Rust **miss** (build frio) — confirma que branch `t3/*` nova NÃO
  herda cache da fase-1 nem de outras branches. O total ficou abaixo
  dos runs frios antigos (816–1030 s) por variação normal dos
  runners, **não** por cache; nenhum ganho de cache é prometido para
  branch nova. A branch `t3/ci-rapido-nova` é só de prova (não
  mesclar).
- **Escopo honesto do cache (Duet 17:25)**: o cache do Actions é
  lido por branch; só a branch padrão do repo é compartilhada entre
  branches. `main`/branch padrão **não foram tocadas**. Logo, uma
  `t3/*` nova **não** lê o cache da fase-1: continua fria no primeiro
  run; o ganho do cache vale para runs repetidos no mesmo ref
  (fase-1 em runs completos após um primeiro verde; pushes
  sucessivos na mesma branch). O primeiro run de uma `t3/*` nova
  depois desta mudança será medido no run E (branch nova apontando
  para o SHA do run D) e relatado sem prometer ganho inexistente.
- **Limpeza de caches**: os 34 caches apagados eram **só** deste
  repositório (`FariaDev/Experimentos`), refs `t3/*` já mescladas
  nesta janela; nenhum cache de outro repositório foi tocado e a
  branch padrão/`main` não foi alterada.
