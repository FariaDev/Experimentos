# Resultado — fix-pastas-fixture (só fixture de captura)

- Data: 2026-12-15 (America/Sao_Paulo), agente da fatia `fix-pastas-2` (Muse Ember), sozinho, sem subagentes.
- Worktree/branch/base: `/Volumes/Hd 1tb/summa-slices/fix-pastas-2`, `t3/fix-pastas-2`, base `3ef1ca2`.
- Pedido: `/Volumes/Hd 1tb/summa-slices/orq3/pedido-fix-pastas-2.md` + `regras-comuns.md` + `summa-nativo/REGRAS.md`.
  Skills pstack lidas: fix-root-causes, test-behavior-not-implementation, blast-radius, boundary-discipline, prove-it-works, deslop.
- Commit local de código (sem push, sem trailer): `a85df8f61b21113b7bb824091637afef583e46e5`
  ("summa-nativo: costura SUMMA_NATIVO_CAPTURA_FIXTURE no Conferir e semente 0 no harness G4 (fix-pastas-fixture)").
  Este RESULTADO vai no commit seguinte, só de documento, na mesma branch — o hash final é o `git log -1` da branch.
  Sem trailer conforme o pedido da fatia (o pedido e `regras-comuns.md` vencem a linha Co-Authored-By do `REGRAS.md` da fase 0).

## O que foi reaplicado

1. `summa-nativo/tauri/src-tauri/src/conferir.rs`
   - `capturar_disponivel()` agora delega a
     `capturar_disponivel_de(std::env::var("SUMMA_NATIVO_CAPTURA_FIXTURE").ok().as_deref())`.
   - `capturar_disponivel_de(fixture)`: `"0"` força indisponível, `"1"` força disponível, qualquer
     outro valor ou `None` vale a plataforma (`cfg!(any(target_os = "macos", target_os = "windows"))`).
     Espelha a `LEARNING_DESK_CAPTURE_FIXTURE` da fiel (`casca-real/src/boot-host.mts:239`).
     Sem a env, o comportamento de produto é idêntico ao anterior.
   - Teste comportamental novo `fixture_forca_o_estado_anunciado` cobrindo `"0"`, `"1"`, `"sim"` e
     ausente (`None`), sem mexer no ambiente global dos outros testes.
   - `disponivel_no_macos_e_no_windows` ajustado para `capturar_disponivel_de(None)` (hermético à env ambiente).
2. `summa-nativo/tauri/scripts/provar-tauri-g4.mjs`
   - O lançamento isolado (`lancarAppIsolado` + `ambienteIsolado` de `scripts/isolamento-captura.mjs`)
     semeia `SUMMA_NATIVO_CAPTURA_FIXTURE: '0'` no ambiente do filho, depois de `...envExtras`
     (o `'0'` vence extras do chamador): a fiel anuncia captura indisponível nesta semente
     (sem helper `visual-check` na árvore dela), e o porte passa a anunciar o mesmo estado.
3. `summa-nativo/tauri/tests/casca-fix-pastas-fixture.test.mjs` (novo)
   - Cinco testes de fiação: delegação à env, mapeamento `"0"`/`"1"`/plataforma, cobertura do teste
     Rust, semente `'0'` do harness via `lancarAppIsolado`, e guarda da decisão do Duet
     (provedores sem `INTEGRACOES_SEM_SERVE`).
   - Limite honesto (declarado no cabeçalho do teste): o Node só confere a fiação; a prova de
     comportamento é o teste Rust no `cargo test`.

## O que ficou de fora (decisão do Duet)

- O stub `ready` de provedores sem serve **não** foi trazido: `casca-real/provedores-shim.mjs`
  intocado (login segue recusando nomeado com `unreachable`; o item de provedores continua
  pendente do serve real). Nada de `INTEGRACOES_SEM_SERVE`.
- `casca.html` intocado (sem mudança no shim, sem rodar o gerador).
  `casca-real/src` intocado. `ESTADO.md` e `PARIDADE.md` intocados.
  Conferido no `git status`/`git diff --stat` final: só os três arquivos de código/teste da fatia
  mais este RESULTADO.

## Raios (quem mais lê a disponibilidade)

- Fato único de segurança: todo anúncio passa por `conferir::capturar_disponivel()` —
  `conferir.rs` (`montar_status`/`aplicar` do atalho global) e `lib.rs` (config de boot e menu) —
  então delegar ali muda todos os anúncios de uma vez, e só com a env semeada.
- Prova (passo 4 do blast-radius — código real rodando): `cargo test conferir` verde abaixo,
  com `fixture_forca_o_estado_anunciado` e `disponivel_no_macos_e_no_windows` ok.
- Limpeza já verificada: o teste adjacente `casca-b11-conferir-disponibilidade` segue verde
  (o `cfg!` de plataforma continua no fallback de `_de(None)`).

## Testes vermelho/verde reais

### Vermelho (antes da implementação)

- `node --test tests/casca-fix-pastas-fixture.test.mjs` → saída 1:
  `tests 5, pass 1, fail 4` (só a guarda de provedores passava). Log: `/tmp/fix-pastas-node-vermelho.log`.
- Primeira tentativa de `cargo test` com `HOME` temporário falhou antes de compilar:
  `rustup could not choose a version of cargo` (o shim do rustup perde o toolchain sem o `HOME` real).
  Corrigido preservando `RUSTUP_HOME=$HOME/.rustup` no ambiente interno; a trava `pesado.sh`
  continuou rodando com o `HOME` real (espaço de trava único). Log: `/tmp/fix-pastas-cargo.log`.

### Verde (depois)

- `node --test tests/casca-fix-pastas-fixture.test.mjs` → saída 0: `tests 5, pass 5, fail 0`.
- Adjacentes (`casca-b11-conferir-disponibilidade`, `casca-conferir`, `casca-b11-menus-conferir`):
  22 testes, 21 passam; 1 falha ambiental pré-existente em `casca-b11-menus-conferir.test.mjs` —
  `ERR_MODULE_NOT_FOUND: Cannot find package '@tauri-apps/api'` importado de
  `casca-real/shim-boot.mjs` após o fim dos testes do arquivo (os 3 testes próprios passam).
  A worktree nova não tem `node_modules` (sem `npm install`; o CI instala) e nenhum arquivo
  dessa cadeia foi tocado pela fatia. Logs: `/tmp/fix-pastas-node-verde.log`, `/tmp/fix-pastas-menus.log`.
- Rust comportamental (pela trava, um por vez, `nice`):
  `CARGO_HOME="/Volumes/Hd 1tb/summa-slices/cargo-home" CARGO_TARGET_DIR="$HOME/Library/Caches/summa-nativo/target-tauri" ../comum/pesado.sh env HOME=<temporário> RUSTUP_HOME="$HOME/.rustup" ... cargo test --manifest-path src-tauri/Cargo.toml conferir`
  → saída 0: `test result: ok. 9 passed; 0 failed; 325 filtered out`, incluindo
  `fixture_forca_o_estado_anunciado ... ok` e `disponivel_no_macos_e_no_windows ... ok`.
  Log: `/tmp/fix-pastas-cargo2.log`.
- `npm run check` → saída 0: `check: sintaxe ok em 330 arquivos.`
- `npm run verify:fidelidade` → saída 0: `ok — 673 arquivos conferem com desk/src v1.5.3`.
- Carga/disco antes dos builds: `uptime` load 1 min 2.29 (< 8); `df -k /` 45.131.016 KiB livres (≥ 28.311.896).

## Lacunas e pendências declaradas

- Recaptura isolada do par `config-pastas` (claro/escuro): **não rodada** — pendência declarada
  para o merge/CI. O `.app` em cache (`casca-b6-prova`, 15/12 05:41) é anterior à costura, então
  fotografar agora mediria o binário velho; a recaptura válida exige rebuild assinado com a
  costura. Com a fixture, o aviso de captura deve zerar; provedores sem serve devem continuar
  divergindo (sem stub, pela decisão do Duet) — nada disso foi medido nesta fatia.
- `casca-b11-menus-conferir` vermelho só pelo `node_modules` ausente (acima); verde esperado no CI.
- O `cfg!` de plataforma é exercitado só no SO corrente deste Mac (macOS); o ramo Windows
  compila pelo mesmo `cfg!` e o CI cobre os dois SOs.
- Nenhum lançamento de app/fiel foi feito nesta fatia (só testes e gates); nenhum dado real tocado.

## Disco no fim

- `df -k /` (15/12 07:44 -03): 45.071.200 KiB disponíveis de 239.362.496 (23% usado) — acima do mínimo 28.311.896 KiB.
- Árvore limpa ao fim (commit local de código + este RESULTADO, sem push).
