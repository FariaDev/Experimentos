# Testes instáveis — Linux (Tarefa 4)

- **Status:** parcial (5/10 rodadas concluídas; rodadas 6–10 em andamento)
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
| 2 | PASS | 287,70 s | PASS (2199/2204, 5 skipped, 203,05 s) | PASS (0,87 s) | PASS (0,25 s) | PASS (0,47 s) | PASS (21,87 s) | PASS (200/200, 55,92 s) | PASS (569 pass, 2 ignored, 5,25 s) |
| 3 | PASS | 291,70 s | PASS (2199/2204, 5 skipped, 202,92 s) | PASS (1,04 s) | PASS (0,23 s) | PASS (0,46 s) | PASS (25,62 s) | PASS (200/200, 55,91 s) | PASS (569 pass, 2 ignored, 5,51 s) |
| 4 | PASS | 286,46 s | PASS (2199/2204, 5 skipped, 201,06 s) | PASS (0,96 s) | PASS (0,27 s) | PASS (0,50 s) | PASS (21,22 s) | PASS (200/200, 56,18 s) | PASS (569 pass, 2 ignored, 6,24 s) |
| 5 | PASS | 287,86 s | PASS (2199/2204, 5 skipped, 199,45 s) | PASS (1,00 s) | PASS (0,22 s) | PASS (0,44 s) | PASS (25,06 s) | PASS (200/200, 55,80 s) | PASS (569 pass, 2 ignored, 5,86 s) |

## Testes que falharam alguma vez

Nenhum até a rodada 5.
