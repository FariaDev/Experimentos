# Resultado — ggb-cache-fiel (17/12/2026)

Worktree `/Volumes/Hd 1tb/summa-slices/restauro-curso-fiel`, branch
`t3/ggb-cache-fiel`, base `t3/restauro-sessao-fiel` `ab642378` (cadeia de
estado; nada mesclado). Sem subagentes, sem stash, sem push, sem trailer,
sem build, sem app/fiel, sem rede, sem dados reais. `casca-real/src`,
`casca-real/tutor-mcp-shim.mjs`, `casca-real/loja-tutor.mjs`,
`ESTADO.md`, `PARIDADE.md` e `src-tauri/src/cadernos*.rs` intocados.

## Fiel: `ggbCache` (`runtime/ggb/<id>.b64`)

- `desk/ggb-cache.cjs:10` `MAX_GGB_CHARS=400000`.
- `desk/ggb-cache.cjs:20` `written=new Map()`; `:35` `remember(id,value)` só
  anota em `written` e `clear()` faz `written.clear()` — **só memória**; o
  arquivo em disco continua legível por `read(id)`.
- `desk/src/boot-host.mts:76` cria o cache em `path.join(runtime,'ggb')`.
- `:130-131` no boot: `state.ggbBase64 = state.ggbBase64 || ggbCache.read(courseId)`
  e `ggbCache.remember(courseId, typeof state.ggbBase64==='string'?state.ggbBase64:'')`.
- `desk/course-state-host.cjs:21-27` `persist(id,value)`:
  - `!id` sai; valor vazio só apaga o arquivo se `written.has(id)` e então
    `written.delete(id)` (erro de `rmSync` engolido);
  - valor não vazio igual a `written.get(id)` não regrava;
  - senão `mkdirSync(dir,{recursive:true})` + `writeFileSync(file,value)` cru e
    `written.set(id,value)`; falha loga `'ggb'` `cache do applet não gravado: ...`.
- `desk/course-state-host.cjs:28-34` `read(id)`: lê `<id>.b64` em utf8, `trim()`,
  só aceita não vazio, `length<=400000` e `/^[A-Za-z0-9+/=\r\n]+$/`; qualquer
  erro/arquivo ausente/fora do formato devolve `''`.
- Quem grava: `course-state-host.cjs:93` no `persist()` da matéria viva
  (`ggbCache.persist(live.courseId, typeof live.state.ggbBase64==='string'?live.state.ggbBase64:'')`);
  `:131` em `captureGgbSnapshotTarget().save(data)` quando o alvo não é mais a
  matéria viva (`ggbCache.persist(courseId,data)`); `free-promotion-host.cjs:167`
  após a promoção (`ggbCache.persist(courseId, courseState.ggbBase64)`).
- Quem lê: `boot-host.mts:130`; `course-state-host.cjs:159-160` no
  `applyCourse(id)`: `ggbSaved = ggbCache.read(id) || saved.ggbBase64 || ''` e
  `ggbCache.remember(id, ggbSaved)` — vale para o restauro (`afterRestore`,
  `main.cjs:273-279`, chama `applyCourse(target)`) e para a troca normal de
  matéria (`boot-ipc-host.mts:93` `switch-course`: `persist(); applyCourse(id); persist()`).
- `main.cjs:278` `afterRestore` faz `pdfDisk.clear(); ggbCache.clear(); lastPersist='';
  applyCourse(target); return initialData();` — `clear()` só limpa a memória
  antes de `applyCourse` reler o disco e `remember` de novo.
- Confinamento na fiel: só `path.join(dir, `${id}.b64`)` — não valida id (um
  id com `../` sairia de `runtime/ggb`). No porte o id é validado no shim e nos
  comandos Rust.

## O que mudou no porte

- `summa-nativo/tauri/src-tauri/src/ggb_cache.rs` (novo, registrado em
  `src-tauri/src/lib.rs`): comandos `casca_ggb_cache_ler`, `casca_ggb_cache_gravar`
  e `casca_ggb_cache_apagar` em `<casca>/ggb/<id>.b64` (usam `crate::dir_casca()`,
  fixo no runtime). Id seguro `[A-Za-z0-9][A-Za-z0-9._-]{0,127}` sem `..`;
  id fora do formato devolve `Err` com `recebido id {id:?}; esperado id ...`.
  `ler` reproduz o `read` fiel (`trim`, base64 com `\r\n`, teto 400000, ausente/
  inválido/ilegível → `""`); `gravar` cria `ggb/` e escreve o valor cru; `apagar`
  tolera ausente (como `rmSync({force:true})`).
- `summa-nativo/tauri/src-tauri/src/ggb_cache_testes.rs` (novo): 2 testes Rust
  (ida/volta, formato/teto, id inseguro recusado sem criar nada fora de `ggb/`).
- `summa-nativo/tauri/casca-real/ggb-cache.mjs` (novo): `criarCacheGgb` espelha
  `ggb-cache.cjs` sobre `invoke` (`persist`, `read`, `remember`, `clear`),
  com `written` local, dedupe de gravação, apagar só quando `written.has(id)`,
  log `cache do applet não gravado: ...` e validação do id no shim (defesa em
  profundidade; o Rust reconfere).
- `summa-nativo/tauri/casca-real/shim-boot.mjs`:
  - instancia `ggbCache`; `gravarEstadoDaMesa` (o equivalente central do
    `persist` fiel) grava o cache da matéria viva;
  - boot (`init`): `state.ggbBase64 || ggbCache.read(curso)` + `remember`
    (`boot-host.mts:130-131`), espelhando no cache um `ggbBase64` salvo do
    topo que divirja do arquivo (esquema do porte);
  - restauro (`recarregarAposRestaurar`): `ggbCache.clear()` antes de aplicar
    o alvo (`main.cjs:278`); na matéria lê `ggbCache.read(alvo)`, passa para
    `aplicarCursoDoRestauroFiel` (novo 4º parâmetro `ggbDoCache`;
    `ggbDoCache || saved.ggbBase64 || ''`) e faz `remember(alvo, ggbSalvo)`;
  - troca de matéria: `config-metodos.mjs` chama `deps.aoAplicarCurso(id)`
    após `aplicarEstado`; o shim aplica `aplicarGgbDoCursoNoEstado(id)` (lê
    `ggbCache.read(id) || saved.ggbBase64 || ''`, `remember`, atualiza
    `ggbBase64`/`courseId`/`activeCourseId`) e persiste; `aplicarPatchEstado`
    persiste o cache da matéria anterior antes do patch (o `persist()` antes
    do `switch-course` fiel), sem gravar o cache da matéria nova com o estado
    ainda antigo. Na ida para a Livre o cache da matéria é persistido antes
    do retrato (`trocarCursoLivre`, `criarSessao`/`hidratarSessao`); na volta
    a matéria relê o cache (`read(id) || salvo.ggbBase64` na mesma matéria,
    `aplicarGgbDoCursoNoEstado` na matéria diferente);
  - promoção: `gravarDesk` pré-commit não grava cache (não é o estado vivo da
    matéria nova); `adotarPromocao` lê cache/`courseState.ggbBase64`, define
    `ggbBase64` e persiste no cache da matéria promovida.
- `summa-nativo/tauri/scripts/gerar-shim-casca.mjs`: embute `ggb-cache.mjs` e
  remove o import; `casca.html` regenerado.

## Vermelho → verde

- **Vermelho antes do produto** (`node --test tests/casca-ggb-cache-fiel.test.mjs`;
  log `/private/var/folders/fm/lz1skly97bd4xw55p7hr9ytr0000gn/T/opencode/ggb-cache-vermelho.log`):
  exit 1; `ℹ tests 5`, `ℹ pass 0`, `ℹ fail 5`, `ℹ skipped 0`. Falhas reais:
  restauro devolveu `'U0FMVk8='` (saved) em vez do desenho só no cache
  `'R0dCQ0FDSEU='`; boot devolveu `''` em vez de `'REVTQkhP'`; os 3 testes do
  módulo falharam com `ERR_MODULE_NOT_FOUND` para `casca-real/ggb-cache.mjs`.
- **Verde do novo** (`ggb-cache-verde1.log`): exit 0; `ℹ tests 5`, `ℹ pass 5`,
  `ℹ fail 0`, `ℹ skipped 0` (restauro pelo cache; boot/save/troca por matéria;
  `remember`/`clear`/apagar como a fiel; id inseguro recusado com recebido e
  esperado; falha de gravação logada sem marcar escrito).
- **Verde vizinhos** (`ggb-cache-vizinhos1.log`): 17 arquivos (restauro sessão/
  curso/estado/layout, restaurar-curso, ggb, biblioteca-boot, load/save estado
  fiel, b11-fatia4, notas-args, r10, r9-quadro, r11-notecard,
  primeiro-curso-pdf, config) → exit 0; `ℹ tests 133`, `ℹ pass 133`, `ℹ fail 0`,
  `ℹ skipped 0`, `ℹ duration_ms 3499.368459`.
- **Rust** pela trava (`CARGO_HOME=/Volumes/Hd 1tb/summa-slices/cargo-home`,
  `CARGO_TARGET_DIR=$HOME/Library/Caches/summa-nativo/target-tauri`,
  `../comum/pesado.sh cargo test --offline --release --manifest-path
  src-tauri/Cargo.toml --lib ggb_cache`; log `ggb-cache-cargo.log`):
  `running 2 tests`; `test result: ok. 2 passed; 0 failed; 0 ignored; 0 measured;
  356 filtered out; finished in 0.18s` (release compilado em 6m42s; 11 warnings
  pré-existentes do crate, nenhum de `ggb_cache`). Os 2 testes Rust cobrem
  `trim`/base64/teto/ausente e id inseguro recusado com recebido e
  esperado; a validação de id também tem vermelho Node no teste 4 acima.

## Gates (árvore final)

- `npm test` inteiro em bash (`ggb-cache-npm-test.log`): exit 0;
  `ℹ tests 1050`, `ℹ suites 9`, `ℹ pass 1047`, `ℹ fail 0`, `ℹ cancelled 0`,
  `ℹ skipped 3`, `ℹ todo 0`, `ℹ duration_ms 78513.002042`.
- `npm run check` (`ggb-cache-check.log`): `check: sintaxe ok em 401 arquivos.`
- `npm run verify:fidelidade` (`ggb-cache-fidelidade.log`):
  `verify:fidelidade: ok — 673 arquivos conferem com desk/src v1.5.3 (nenhum byte divergiu).`
- Gerador 2× após a última edição do shim
  (`node scripts/gerar-shim-casca.mjs`; logs `ggb-cache-gerador1.log` e
  `ggb-cache-gerador2.log`):
  - 1ª passagem: `CSP sha256-X7Gelu3KYD1L6D7+lqTG+P+eOhHR+GpysrraDqUG4LI= ->
    sha256-yweV3/tkkpMQfx98n/Gj1NVlfa9hXbcVHV367Mk+qqk= (3 ocorrências)`;
  - 2ª passagem: `gerar-shim-casca: shim inalterado
    (sha256-yweV3/tkkpMQfx98n/Gj1NVlfa9hXbcVHV367Mk+qqk=)`;
  - `shasum -a 256 casca.html` =
    `9e05b6eafd93ec88c7ddce7fa08f5ecd6d2efb2b8fde01df7b5ac680d633cc32`.
- Rust: 2/2 verdes pela trava (acima). Sem build, sem app/fiel, sem rede, sem
  dados reais do Lucas; o HD externo stallou por alguns minutos no meio da
  fatia (processos em `U`), mas os comandos concluíram depois sem perda.

## Lacunas / observações

- **Formato do id**: a fiel aceita qualquer id truthy em `path.join` (inclusive
  `../`); o porte restringe a `[A-Za-z0-9][A-Za-z0-9._-]{0,127}` sem `..` no
  shim e no Rust, como pedido. Matéria real com id fora desse formato continua
  salvando `ggbBase64` no estado, mas o cache em disco é recusado/logado (não
  derruba o save).
- **`estado.json` do porte**: o porte mantém `ggbBase64` no topo do estado
  (esquema existente; a fiel tira do `desk.json`), então o cache é espelho em
  `<casca>/ggb/<id>.b64`; no boot o topo salvo vence o cache como na linha 130
  fiel e é espelhado para o arquivo se divergir. No restauro/troca o cache lê
  primeiro (`read || saved`), como as linhas 159-160 fiéis.
- **`captureGgbSnapshotTarget` atrasado**: a fiel tem `key` do alvo e grava no
  cache da matéria de origem se a captura chegar depois da troca
  (`course-state-host.cjs:131`); o `ggb-quadro.mjs` do porte não tem essa
  chave/captura atrasada por matéria — o snapshot que chega grava no estado
  vivo corrente pelo `gravarSnapshotPersistido` (mesmo limite anterior à
  fatia), agora também no cache da matéria viva.
- **`resetRestored()` na troca normal de matéria** continua só no restauro
  (matéria e Livre), como já registrado em `RESULTADO-RESTAURO-SESSAO-FIEL.md`;
  esta fatia passou a ler o cache da matéria nova na troca, mas não mudou o
  reset do quadro fora do restauro.
- **Falha de escrita do cache** é só logada (`ggbCache` / `cache do applet não
  gravado: ...`), sem derrubar o save, como o `try/catch` da fiel.
- **Rust vermelho**: o vermelho registrado para os comportamentos é o do teste
  Node (5/5 falhas antes do produto); os testes Rust novos foram escritos junto
  com os comandos e rodados verdes sob a trava (não houve execução vermelha
  separada do `cargo test`).

## Progresso datado

- 17/12/2026 03:55 BRT — leitura das regras, da fiel (`ggb-cache.cjs`,
  `boot-host.mts`, `course-state-host.cjs`, `main.cjs`, `free-promotion-host.cjs`,
  `boot-ipc-host.mts`) e do porte (`shim-boot.mjs`, `estado-shim.mjs`,
  `config-metodos.mjs`, `ggb-quadro.mjs`, `livre-materiais.mjs`); teste novo
  escrito e vermelho rodado (`tests 5`, `pass 0`, `fail 5`).
- 17/12/2026 04:25 BRT — implementação JS (`ggb-cache.mjs`, `shim-boot.mjs`,
  `estado-shim.mjs`, `config-metodos.mjs`), comandos Rust e testes; verde do
  novo (`tests 5`, `pass 5`), vizinhos (`tests 133`, `pass 133`), gerador 2×.
- 17/12/2026 04:37 BRT — `npm test` inteiro (`tests 1050`, `pass 1047`,
  `fail 0`, `skipped 3`), `check` (401 arquivos), `verify:fidelidade` (673),
  Rust pela trava (`2 passed`, `0 failed`, `356 filtered out`), relatório e
  commit local (sem push). Disco `/` ao fim: `df -k /` 33.607.732 KiB livres
  (~32 GiB; `df -h` 33Gi avail no início da fatia).
