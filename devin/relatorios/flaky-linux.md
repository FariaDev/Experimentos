# Testes instáveis — Linux (Tarefa 4)

- **Status:** parcial (1/10 rodadas concluídas; rodadas 2–10 em andamento)
- **Branch base:** `summa-nativo/fase-1` @ `fd7790e5`
- **Branch de trabalho:** `devin/flaky-linux`
- **Ambiente:** Ubuntu 22.04 (Linux x86_64), Node `v24.22.3`, npm `10.8.3`, Bun `1.4.2`, Rust `1.100.0`, Bend `9e8d7b79`
- **Suíte executada por rodada (em `summa-nativo/tauri/`):**
  1. `npm test` (`node --test tests/*.test.mjs`)
  2. `npm run check` (`verificar-sintaxe.mjs` + `guarda-sementes.mjs`)
  3. `npm run verify:fidelidade`
  4. `npm run test:parity`
  5. `REQUIRE_BEND=1 npm run test:proof`
  6. `npm run test:tear` (200 corridas)
  7. `cargo test --locked --release --features tauri/custom-protocol` (em `src-tauri/`, com `HOME`/`XDG_*` isolados por rodada)

## Resumo por rodada

| Rodada | Resultado | Duração | `npm test` | `check` | `verify:fidelidade` | `test:parity` | `test:proof` | `test:tear` | `cargo test` |
|---|---|---|---|---|---|---|---|---|---|
| 1 | PASS | 278,17 s | PASS (2199/2204, 5 skipped, 194,86 s) | PASS (0,87 s) | PASS (0,18 s) | PASS (0,38 s) | PASS (20,41 s) | PASS (200/200, 56,06 s) | PASS (569 pass, 2 ignored, 5,40 s) |

## Testes que falharam alguma vez

Nenhum até a rodada 1.
