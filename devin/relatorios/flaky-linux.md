# Testes instáveis — Linux (Tarefa 4)

- **Status:** entregue (10/10 rodadas concluídas)
- **Branch base:** `summa-nativo/fase-1` @ `fd7790e5`
- **Branch de trabalho:** `devin/flaky-linux`
- **Ambiente:** Ubuntu 22.04 (Linux x86_64), Node `v24.22.3`, npm `10.8.3`, Bun `1.4.2`, Rust `1.100.0`, Bend `9e8d7b79`
- **Pré-preparo (fora das 10 rodadas):** `npm ci`, `npm run build` (gera `dist/` exigido por `generate_context!` no `cargo test`) e compilação prévia `cargo test --no-run --locked --release --features tauri/custom-protocol`.

## O que foi feito

Execução consecutiva, 10 vezes seguidas, da suíte de testes do porte em `summa-nativo/tauri/`:

1. `npm test` (`node --test tests/*.test.mjs`)
2. `npm run check` (`verificar-sintaxe.mjs` + `guarda-sementes.mjs`)
3. `npm run verify:fidelidade`
4. `npm run test:parity`
5. `REQUIRE_BEND=1 npm run test:proof`
6. `npm run test:tear` (200 corridas determinísticas do modelo lateral)
7. `cargo test --locked --release --features tauri/custom-protocol` (em `src-tauri/`, com `HOME`, `XDG_CONFIG_HOME` e `XDG_DATA_HOME` temporários e isolados por rodada, sem `SUMMA_NATIVO_CASCA_DIR`, igual ao CI)

## O que foi comprovado

- **10/10 rodadas verdes (0 falhas, 0 testes instáveis observados no Linux).**
- **Volume executado:** `2.199` testes Node × 10 = `21.990` execuções; `566` testes Rust × 10 = `5.660` execuções; `200` corridas `tear` × 10 = `2.000` corridas; além de 10 execuções de `check`, `verify:fidelidade` (673 arquivos), `test:parity` (3 verificadores) e `test:proof` (77 módulos vendored, 75 artefatos, `ALL PROOFS CHECK`).
- **Tempo total (10 rodadas):** `2.865,65 s` (~47 min 46 s); média `286,56 s`/rodada (mín `278,17 s`, máx `302,43 s`).

### Tempos por etapa (10 rodadas)

| Etapa | Aprovação | Mínimo | Média | Máximo | Contagem por rodada |
|---|---|---|---|---|---|
| `npm test` | 10/10 | 194,86 s | 201,03 s | 214,11 s | 2199 pass, 0 fail, 5 skipped (de 2204) |
| `npm run check` | 10/10 | 0,83 s | 0,94 s | 1,04 s | ok |
| `npm run verify:fidelidade` | 10/10 | 0,18 s | 0,21 s | 0,27 s | 673 arquivos ok |
| `npm run test:parity` | 10/10 | 0,38 s | 0,46 s | 0,56 s | 3 verificadores ok |
| `REQUIRE_BEND=1 npm run test:proof` | 10/10 | 19,54 s | 22,12 s | 25,62 s | `ALL PROOFS CHECK` (77 módulos, 75 artefatos) |
| `npm run test:tear` | 10/10 | 55,78 s | 56,08 s | 57,36 s | 200/200 passed, 0 failed (2400 passos) |
| `cargo test --locked --release --features tauri/custom-protocol` | 10/10 | 5,25 s | 5,70 s | 6,69 s | 566 passed, 0 failed, 2 ignored (de 568) |

### Resultado por rodada

| Rodada | Resultado | Duração | `npm test` | `check` | `verify:fidelidade` | `test:parity` | `test:proof` | `test:tear` | `cargo test` |
|---|---|---|---|---|---|---|---|---|---|
| 1 | PASS | 278,17 s | PASS (194,86 s) | PASS (0,87 s) | PASS (0,18 s) | PASS (0,38 s) | PASS (20,41 s) | PASS (56,06 s) | PASS (5,40 s) |
| 2 | PASS | 287,70 s | PASS (203,05 s) | PASS (0,87 s) | PASS (0,25 s) | PASS (0,47 s) | PASS (21,87 s) | PASS (55,92 s) | PASS (5,25 s) |
| 3 | PASS | 291,70 s | PASS (202,92 s) | PASS (1,04 s) | PASS (0,23 s) | PASS (0,46 s) | PASS (25,62 s) | PASS (55,91 s) | PASS (5,51 s) |
| 4 | PASS | 286,46 s | PASS (201,06 s) | PASS (0,96 s) | PASS (0,27 s) | PASS (0,50 s) | PASS (21,22 s) | PASS (56,18 s) | PASS (6,24 s) |
| 5 | PASS | 287,86 s | PASS (199,45 s) | PASS (1,00 s) | PASS (0,22 s) | PASS (0,44 s) | PASS (25,06 s) | PASS (55,80 s) | PASS (5,86 s) |
| 6 | PASS | 285,95 s | PASS (199,93 s) | PASS (0,83 s) | PASS (0,19 s) | PASS (0,47 s) | PASS (20,45 s) | PASS (57,36 s) | PASS (6,69 s) |
| 7 | PASS | 280,21 s | PASS (197,41 s) | PASS (0,99 s) | PASS (0,20 s) | PASS (0,56 s) | PASS (19,54 s) | PASS (55,96 s) | PASS (5,52 s) |
| 8 | PASS | 302,43 s | PASS (214,11 s) | PASS (1,00 s) | PASS (0,19 s) | PASS (0,47 s) | PASS (25,42 s) | PASS (55,78 s) | PASS (5,43 s) |
| 9 | PASS | 283,00 s | PASS (198,80 s) | PASS (0,90 s) | PASS (0,18 s) | PASS (0,39 s) | PASS (20,98 s) | PASS (55,93 s) | PASS (5,79 s) |
| 10 | PASS | 282,17 s | PASS (198,73 s) | PASS (0,93 s) | PASS (0,21 s) | PASS (0,45 s) | PASS (20,61 s) | PASS (55,90 s) | PASS (5,32 s) |

## Testes que falharam alguma vez

Nenhum (0 falhas nas 10 rodadas).

## O que ficou aberto / fora desta execução

- **5 testes pulados (`# SKIP`) no `npm test` em todas as rodadas (comportamento esperado sem pré-condições opcionais):**
  - 3 testes de armazenamento WebView específicos de macOS (`identificador bate com o vetor independente do sha256`, `apagarArmazenamentoWebview apaga só a pasta do identificador (macOS)`, `encerrarCapturaIsolada apaga o armazenamento e devolve o resumo`).
  - `B16 dos dois lados: mesmo fluxo na loja e no host da 1.5.3` (pula quando não há cópia local da 1.5.3 em `/tmp/summa-nativo-ref/desk`).
  - `E2E: binário copia a 1.5.3 sintética para Summa Nativo e os shims leem da cópia` (pula sem o binário release do app construído; o CI roda após o build com `E2E_MIGRACAO_EXIGIR=1`).
- **2 testes ignorados (`ignored`) no `cargo test` em todas as rodadas:**
  - `cofre::chaveiro::testes::gravar_cria_colecao_padrao_ausente` (exige sessão Secret Service isolada sem coleção padrão).
  - `cofre::testes_cofre::cofre_real_grava_substitui_le_apaga` (toca o cofre real do sistema; exige `SUMMA_TESTE_COFRE_REAL=1`).
- **Fora do escopo desta sessão:** provas GUI/bundle (`test:janela`, `test:atualizador`, `provar-pdf-escala.mjs`) e as execuções 10× em Windows e macOS (sessões próprias).
